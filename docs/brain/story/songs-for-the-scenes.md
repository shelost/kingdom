---
title: Songs for the scenes
korean: 장면의 노래
eyebrow: Original numbers that take the place of the temp tracks
order: 21
---

**CANON** (Heewon, 2026-12-23 and 2026-12-24). The chronicle gets musical numbers with blocking and leitmotifs. The real songs on `/scenes` are temp tracks: they show the feel, and our own songs replace them. Every song is offered as a few different choruses with sheet music. No sketch uses a synthetic voice.

**INVENTION, draft.** Everything on `/songs` was written by Claude and waits for Heewon's pick: the words, the tunes, and the order of the scenes that come next. Nothing there is canon until Heewon chooses it.

**Rules for a new one**

- Take the feel of the temp song, never its melody or its words.
- Start from the character's leitmotif in `src/lib/leitmotifs.ts`.
- One set of words, three tunes that differ as tunes, not only in tempo.
- Keep to `ages-in-romance.md`: no love song for anyone under 18, or whose age the story never says.

**How it is made.** `scripts/songs/tunes.py` holds every tune as text. `sketch.py` plays it with sampled instruments, `score.py` engraves it for wide pages and phones and writes `src/lib/data/songs.json`, and `check.py` compares the finished sheet with the finished recording, note for note. The words shown on the page, the reasons and the suggested pick are in `src/lib/songs.ts`.
