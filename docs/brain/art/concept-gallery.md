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

Moved to [image-preferences.md](image-preferences.md) on 2026-12-14, at Heewon's word: it is a working note for whoever makes pictures, not something for the gallery page.

Titles in `concept.json` use the house names from `src/lib/people.ts` (Sunduk, Euija, Gyebek, the White River, the Second Emperor), whatever the Midjourney prompt called them.
