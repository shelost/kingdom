---
title: Kling packets
korean: 클링 꾸러미
eyebrow: From a concept picture to a Kling job, with its references and the wiki behind it
order: 23
---

**Written by Claude on 2026-12-20 at Heewon's request** ("select images from the concept tab to start kling animation workflows … auto attach any relevant reference images such as the characters locations etc along with other critical information naturally sourced from the wiki md files"). The recipe is the one that made the good 30-second Haemosu and Yuhwa draft in the Kling thread, after 李岳's Kling 4.5 guide. The defaults below are Claude's until Heewon changes them.

## How it is used

On `/images?tab=concept` in local dev, **Animate** turns the wall into a picker: the first picture clicked is the start frame (S), a second is the end frame (E). **Kling packet** opens the packet:

- the start (and end) frame;
- the references found for it, each one a toggle: every person's visual-canon boards (`/ch_*`, hair ornaments, objects), their two best-graded concept portraits, place boards, and the kit the canon attaches (kingdom hanbok charts, crowns, flags, swords);
- the facts from each person's and place's wiki note (tagline, realm, what they carry, temperament, the hand rules) and the weapon lines of `docs/characters/<id>.md`, with the full visual-canon block;
- the prompt, editable, with a count against Kling's ~2,500 characters.

**Copy prompt** copies it; **Save to Downloads** writes `~/Downloads/kling-packets/<picture>-<date>/`: the pictures numbered in upload order, `prompt.txt` and `packet.md`. Upload those to Kling by hand.

## The prompt recipe

One start frame at the video ratio with every character already in it (the packet warns when the picture is off the ratio, since Kling crops); a cast line per person from their canon; a setting at dusk turning to moonlight with the landmark as the anchor; a timed shot list in four acts, each with a named camera move (chosen by the picture's themes: war, gods, love), Act 3 the slow-motion turn; a sound section; the house style; the canon's "never" lines; a 480p draft before the 1080p take. The act lines are a scaffold: write the real action over them.

## Where it lives

`src/lib/server/klingPacket.ts` builds and saves; `src/routes/api/kling/+server.ts` serves it (dev only, `requireDev`: it reads the notes from disk); `src/lib/components/KlingPanel.svelte` is the panel; `src/lib/kling.ts` holds the types. People come from a picture's `person` and `people`; places are found by name in its title and subject (realms only in a picture of the gods).

## Not done, on purpose

**Send to Kling (CANON, Heewon said yes, 2026-12-20).** The packet's Send to Kling button sends the start frame (and end frame, if picked) and the prompt to Kling 4.5 Preview's image-to-video API, and spends Kling credits, so it asks first, every time, naming the length and quality. It is dev only (`/api/kling/send`, `$lib/server/klingApi.ts`). The key is `KLING_API_KEY` in `.env.local`, sent as a Bearer token from the server; it never reaches the page or the repo (`KLING_API_BASE` and `KLING_MODEL` may override the Singapore endpoint and `kling-4.5-preview`). Quality defaults to the 480p draft; 1080p is a choice. Only the two frames go to Kling: that endpoint takes no reference boards, so the character and place boards still go up by hand when wanted. The panel polls every 10 s; a finished clip plays in the panel and is saved to `~/Downloads/kling-packets/<slug>/kling-<task>.mp4`, since Kling clears its own link after 30 days. API shape read from kling.ai/document-api on 2026-12-20 (RECORD).

The 3D stage figures are not attached yet: there are no rendered stills of them to send.

## Storyboard first, few cuts (2026-12-20)

**CANON** (Heewon, 2026-12-20, "Add both", after dogukanbuilds' 42-second Kling fight drawn first as 72 manga panels):

- **Storyboard before credits.** Every packet breaks the four-act shot list into 36 to 72 one-line panels (36 up to 15 s, 72 at 30 s), two long connected shots per act, each panel with its time, shot size and line. Heewon fixes the take there while it is still words. The panels are for review only: they are never sent to Kling, and Save writes them, as edited, to `storyboard.md` beside the packet. The painted concept still stays the start frame. The lines are a scaffold built from the picture's title, cast, place, theme moves and sound (`storyboard()` in `$lib/server/klingPacket.ts`); they are meant to be rewritten.
- **Drawn panels cost money and wait for a yes.** Drawing the panels as pictures (Midjourney or another generator) would spend credits, so it is not done; ask Heewon first, with the cost.
- **"Long connected shots with few cuts."** stands in every Kling prompt. In that post it took the cuts from 59 to 22.

## Start from the wall, hang on the still (2026-12-20)

**CANON** (Heewon, 2026-12-20: the Kling takes so far "are bad, they also do not start with a concept still like i want them to"; asked for a right-click button that starts a Kling animation, "maybe via kling api key"):

- **A Kling take always starts on a concept still Heewon picked.** Right-click a concept picture on `/images?tab=concept` (dev, localhost) and choose **Start a Kling animation**: it opens that picture's Kling packet with the picture as the start frame (`first_frame`), the storyboard and the few-cuts prompt. Nothing is sent until Heewon presses Send to Kling and confirms; each confirmed press is the go-ahead for that one clip and spends credits. 480p draft is the default; 1080p only once a draft is liked. No agent sends a take on its own.
- **Hang on the still.** When the take is done (saved beside the packet in `~/Downloads/kling-packets/`), the panel offers Hang on the still: `/api/kling/hang` runs `scripts/concept-video.mjs --save --as <id> --name <id>-kling-<task>` (web copy into the `kingforall-video` bucket, `video` set on the entry), so the wall plays it on hover and in the viewer. The take keeps its own file name, so a liked clip it replaces stays in the bucket; the panel asks before replacing one.
- **The key** is `KLING_API_KEY` in the worktree's (or main checkout's) `.env.local`, read only on the server; restart the dev server after adding it. **RECORD** (2026-12-21): the key is in the `eager-easley-3b2656` worktree's `.env.local` (added 2026-12-20 23:39), and only there; the 5173 server runs from that worktree. A free status call (`GET /tasks?task_ids=…`) answers with it, so it works. Copy it into any other checkout that serves the wall.

## Where the takes go (2026-12-21)

**RECORD** (found 2026-12-21, when Heewon asked where the sent takes went): no clip had ever reached `~/Downloads/kling-packets/`.

- **API takes never show on klingai.com.** The API is Kling's developer account; its tasks are not in the website's library. Look in `~/Downloads/kling-packets/`, never on the site.
- **Kling's API cannot list past tasks**: a task is found only by its id (`GET /tasks?task_ids=`). Until 2026-12-21 the id lived only in the open panel, and the clip was saved only while the panel kept polling, so a take whose panel was closed or reloaded before Kling finished was lost to us (its clip may still sit at Kling for 30 days, but without the id it cannot be fetched).
- **Now every send is written down at once** in `~/Downloads/kling-packets/tasks.jsonl` (id, packet slug, start and end frame, length, quality, time). Opening the packet of a picture again picks its latest take back up and saves it when done, and `GET /api/kling/send?all=1` (dev) checks every logged take not yet saved and saves the finished ones.
