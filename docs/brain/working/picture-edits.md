---
title: Where picture edits are kept
korean: 그림 편집 저장
eyebrow: Grades, names, order and colour layers made on /images, on localhost and on the live site
order: 11
---

The edits made on `/images` (grades, names, tags, drag order, colour layers) are stored in two places. CANON (Heewon, 2026-12-19: "Yes, use Blob").

- **On localhost** they are written to `src/lib/data/picture-edits.json` and committed like any other change.
- **On the live site** (kingforall.com, `?edit=true`) they are written to one private file, `picture-edits.json`, in the Vercel Blob store `kingforall-picture-edits` on the `kingforall` project. `GET /api/pictures` lays that file over the build's copy of the JSON, so a live edit shows at once and survives every deploy. The code is `src/lib/server/pictureEditsBlob.ts`.
- **To bring the live edits into the repo**, run `node scripts/pull-picture-edits.mjs` and commit the JSON.

Why: a Vercel build has no disk of its own, and the site had no GitHub token, so before 2026-12-19 every edit made on the live site was refused and lost (Heewon's grades, renames and reorders from those days are gone). The browser also keeps each edit (`kfa:picture-edits:unsaved` in local storage) until the server has taken it, so an edit is never lost to a failed save again.
