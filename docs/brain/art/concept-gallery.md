---
title: The concept gallery
korean: 콘셉트 아트
eyebrow: Midjourney studies Heewon starred, kept apart from the stills
order: 20
---

**CANON** (Heewon, 2026-12-14): the app has a section called **concept**, at `/concept`, for concept art made in Midjourney. It holds the images Heewon stars there.

## What it is, and is not

- Studies toward characters and scenes. They are **not** the chronicle's stills: nothing in the gallery feeds an episode, the wiki or `visual-canon.json`, and the still house style does not bind it.
- The page credits Midjourney on every piece.

## Where things live

- The list: `src/lib/data/concept.json`, an array read through `src/lib/concept.ts` (the type is there).
- The files: `static/concept/<id>.jpg` (or `.webp`, `.png`), long edge 2048 px at most. `static/concept/README.md` repeats this.
- An entry with a `url` and no `file` is shown from that public URL; once the file is saved, set `file` and keep `url` as the source.
- Heewon keeps the list of starred images (URL, title, character or scene) in `kingdom-concept-starred.md` in the kingdom Duet channel; it is turned into `concept.json` entries by hand or by an agent.

## What the likes have in common

Read off the 42 kingdom images Heewon had liked in Midjourney on 2026-12-14 (Queen Sunduk seven times, Kim Yushin six). This is a **reading of the picks, not a rule Heewon stated**, except that Heewon asked on that day for it to be used in future generations. The page shows the first six lines (`CONCEPT_LIKES` in `src/lib/concept.ts`).

- A person in a quiet, loaded moment (kneeling, praying, glancing back, unmasking someone), not an empty place or an object.
- One strong light the eye goes to: a low sun, the moon, a light shaft, a lantern, a glowing blade.
- A small figure in a wide frame, with a lot of sky, mist or darkness.
- Cold teal or night blue against a red or gold costume, or warm gold backlight with red.
- Clean anime shading with haze, snow or embers and film grain; rougher painted stills are welcome too.
- A relic reveal works when it is darkest, lit by the relic's own light.
- Not liked: relics or buildings that look like 3D renders, letterboxed frames, collages, empty landscapes.

Titles in `concept.json` use the house names from `src/lib/people.ts` (Sunduk, Euija, Gyebek, the White River, the Second Emperor), whatever the Midjourney prompt called them.
