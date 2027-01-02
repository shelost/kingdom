---
title: Rules for every character
korean: 인물마다 규칙
eyebrow: What always holds for one person, in their own file
order: 20
---

**CANON** (Heewon, 2026-12-16)

Every character has rules, like a small `CLAUDE.md` for that one person: what must always hold when they are written or drawn. Weapon, how they hold it, fighting style, steed, armour and colours, marks, what never appears. Read them before writing or drawing anyone: `node scripts/wiki-notes.mjs <id>`.

Heewon's examples, which the files carry: Gyebek holds his sword backwards (reverse grip) and it is single-edged; his horse is the black Gomanari. Yushin holds the treasure sword upright (the Fish sword of his house, which became the treasure sword when the stars blessed it in the cave); his horse is always white.

## Why

An agent writing a fight or prompting a picture used to have to find these facts across the visual canon, the sword list and the cast file, and often guessed. One file per person makes them icons that stay the same in every scene (see [Every wardrobe readable from far away](../dress/iconic-wardrobes.md)).

## How it is kept

- The rules stand in the person's own file, under `# Behind the scenes` (see [One file for every wiki entry](wiki-vault.md)). `## Drawing` has the facts a picture needs, one `### ` to each; `scripts/visual-canon.mjs` reads them from there.
- A lasting thing Heewon says about one character goes under `## Rules`, with the date.
- Never write a rule the lore does not support. A character with no weapon in the lore has none in the file.

## Open

Yushin's first horse, Hanbyul (until 612), is a dark bay in its episode's still and a dark chestnut in the visual canon, against "always white". Heewon has not yet settled it.
