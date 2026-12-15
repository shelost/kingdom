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

## Grades and removals

CANON (how we work), set 2026-12-14. Heewon grades the concept pictures on the page itself, in local dev: right-click a picture (or hold a finger on it) for a menu that grades it 1 to 5 or takes it off the page. Keys 1 to 5 grade, 0 clears.

- The grade is the `grade` field of the entry in `src/lib/data/concept.json`; a removed picture keeps its entry with `hidden: true` and keeps its file. The page saves through `POST /api/concept` (`{ id, grade | hidden }`), which works only in dev.
- **Agents: read the grades before prompting.** A 5 is the look to aim for; pair it with `docs/brain/art/image-preferences.md`. Treat `hidden` as a no. Never delete a hidden entry or its file; Heewon can undo a removal.
- The first 5s (2026-12-14): Yushin in the cave as starlight hits his sword, the Nakrang princess before the drum in a ring of fire, Sunduk in golden grass at sunset, the Silla cavalry at Maeso in 675. A fifth, Yushin releasing the burning kite (Midjourney job `8d6e6cc7-0850-47b6-939f-46e696f713bb`, image 3), is graded 5 by Heewon but is not on the page yet: its file has not been downloaded.
