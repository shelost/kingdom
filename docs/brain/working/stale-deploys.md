---
title: Returning readers after a deploy
korean: 배포 뒤 다시 온 독자
eyebrow: Why new pictures and styles once came back missing, and what keeps them loading
order: 24
---

Vercel's skew protection ties a browser to one deploy with the `__vdpl` cookie, so a tab left open keeps getting the files it was built with. The cookie is renewed only by a request the browser marks as a document (`Sec-Fetch-Dest: document`).

A page that the service worker fetches is not marked that way. Until 2027-01-01 every reader who had the worker kept the cookie of the deploy they first met: after the next deploy they got the new page with the old deploy's files. Anything new in that deploy (a picture, a stylesheet, a code file) came back 404: an unstyled Images page, broken pictures on a story page. The same files opened fine on their own, which made it look like a fault of one browser.

Three things hold it now:

- **Navigation preload** in `src/service-worker.ts`: the browser makes the page request itself, so the cookie is renewed on every visit. Never go back to a bare `fetch(request)` for pages.
- **A second try without the cookie** when a file of ours is missing, which asks the live deploy.
- **A short script in `src/app.html`**, for browsers that still run the older worker. They cannot fetch the new one, because that request is tied to the old deploy as well. When the page's code or styles fail to load, it drops the worker and loads the page again, once in ten minutes at most. The second load carries `?fresh=` and is tidied away at once: a plain reload comes back 304 (unchanged), and a 304 does not renew the cookie.

## Checking a live page

A page seen right after a push in a browser that never visited proves little. Look in one that had the site open before the push too. Vercel's observability shows the fault plainly: 404s with `skewProtection: active` and an older `deploymentId`.
