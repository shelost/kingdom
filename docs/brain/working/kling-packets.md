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
