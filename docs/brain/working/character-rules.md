---
title: A rules file for every character
korean: 인물마다 규칙
eyebrow: What always holds for one person, in one file
order: 20
---

**CANON** (Heewon, 2026-12-16)

Every character has a rules file at `docs/characters/<id>.md`, like a small `CLAUDE.md` for that one person. It says what must always hold when they are written or drawn: weapon, how they hold it, fighting style, steed, armour and colours, marks, what never appears. Read it before writing or drawing them.

Heewon's examples, which the files now carry: Gyebek holds his sword backwards (reverse grip) and it is single-edged; his horse is the black Gomanari. Yushin holds the treasure sword upright (the Fish sword of his house, which became the treasure sword when the stars blessed it in the cave); his horse is always white.

## Why

An agent writing a fight or prompting a picture used to have to find these facts across the visual canon, the sword list and the cast file, and often guessed. One file per person makes them icons that stay the same in every scene (see [Every wardrobe readable from far away](../dress/iconic-wardrobes.md)).

## How it is kept

- The upper part of each file is built by `scripts/character-rules.mjs` from `src/lib/data/visual-canon.json`, `src/lib/swords.ts` and `worlds/king-for-all/wiki/entries`. Change the source, then run the script. Never write a rule the lore does not support.
- The part under `## Also holds` is hand-written and survives a rebuild. A lasting thing Heewon says about one character goes there, with the date.
- `docs/characters/README.md` has the details.

## Open

Yushin's first horse, Hanbyul (until 612), is a dark bay in its episode's still and a dark chestnut in the visual canon, against "always white". Heewon has not yet settled it.
