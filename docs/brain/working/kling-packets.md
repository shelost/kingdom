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

**Nothing calls Kling or spends its credits.** Sending jobs from the site would need a Kling API key on the server, which no one has set, and it would spend money; per [Routes that spend the keys](routes-that-spend-keys.md), it waits for Heewon's yes. If it comes: the key lives only in the server's environment (never the repo or the page), the route stays dev-only, and it submits the 480p draft first.

The 3D stage figures are not attached yet: there are no rendered stills of them to send.
