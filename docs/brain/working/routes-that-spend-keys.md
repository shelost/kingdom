---
title: Routes that spend the keys
korean: 열쇠를 쓰는 길
eyebrow: What Bari and the voice may be asked for, and by whom
order: 11
---

**Written by Claude on 2026-12-12 after a security read of every `/api` route, ahead of the public launch; the limits are Claude's until Heewon changes them.** Two routes are open to anyone and bill the server's OpenAI key: `/api/ask` (Bari, the guide) and `/api/tts` (the voice). Everything else under `/api` either reads fixed data or writes to disk in local dev only.

## The rules

- **Every write route refuses on a deployed build.** It checks `dev` itself, or goes through `requireDev` (`$lib/server/jsonStore.ts`) or `editSlots` (`$lib/server/storyFile.ts`). A new write route does the same before it reads the request. The same goes for a page that reads files only a checkout has: `/grade` answers 404 when deployed.
- **A key-spending route answers our own pages only.** `fromAnotherSite` (`$lib/server/guard.ts`) turns away a request a browser marks as coming from another website, so nobody can spend the key through their visitors with an `<audio>` tag or a form. `/api/ask` also wants `content-type: application/json`.
- **Cap what goes in and what comes out.** `/api/ask`: 24 messages, 4,000 characters each, 12,000 in all (the oldest go first), an answer of 1,500 tokens, 12 questions a minute from one address. One question is one paid call, and up to two more when Bari searches again before answering; each call's token counts (never the question) go to the server log. `/api/tts`: 1,000 characters a line, 30 new clips a minute from one address.
- **Nothing from the address bar goes into a prompt as it stands.** Bari is told which page the reader is on. `pageFocus` (`$lib/server/askCorpus.ts`) keeps the path and the two parameters it reads (`ep`, `id`) and drops the rest, so a crafted link cannot carry instructions.
- **What a model writes is not ours.** A question, a link or an outside record (Wikipedia, Namuwiki) can steer it. Bari's answers go through `modelMarkdown` (`$lib/askMarkdown.ts`): raw HTML is shown as text and links go only to the web or to our own pages. `askMarkdown` is for text we wrote (these notes, the document) and keeps its HTML. Never put model text through `askMarkdown`.
- **A proxy passes one kind of file.** `/api/cover-file` exists so the book mesh can use a cover as a texture (the bucket sends no CORS header). It passes `posters/alts/<id>/<file>` and nothing else. A cover that is in the repo but not on the bucket is sent on to its own address on the site, since a deployed build has no `static/` folder to read from. On 2026-12-12 all 22 covers under `static/posters/alts/` were missing from the bucket and answered 404 on the live site until this was added.

## What the code cannot do

The limits are counted in memory, and a serverless host runs many copies of the server, each with its own count. They slow one visitor down; they do not bound the month's bill. That bound has to be set outside the code:

- a monthly budget on the OpenAI project the key belongs to;
- a rate rule in the Vercel Firewall on `/api/ask` and `/api/tts`.

## Left open

- `/api/tts` will say any line of up to 1,000 characters in any of its voices. Holding it to the chronicle's own lines needs the server to rebuild the exact text the page sends (it is read off the page, several lines joined), which was not done.
- `/og/…` draws a card for any address under `/og/site/…`, each a fresh render. The share-cards session was working in those files on 2026-12-12; the fix (404 for `site` with an id) is theirs to land.
