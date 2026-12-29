# Character rules

One file per character, named by the character's id in `worlds/king-for-all/wiki/entries` (`gyebek.md`, `yushin.md`). Each says what must always hold when that character is written or drawn: weapon and how it is held, fighting style, steed, armour, dress and colours, marks, what changes by year, and what never appears.

**Read a character's file before you write a scene with them or prompt a picture of them.**

## Two parts

1. **Everything above `## Also holds` is built**, by `scripts/character-rules.mjs`, from lore already set in the repo: `src/lib/data/visual-canon.json` (look, dress, manner, carry, fighting, horse, eras, never), `src/lib/swords.ts` (the named blades) and `worlds/king-for-all/wiki/entries` (name, kingdom, the `blade` line, the colour). Do not edit it by hand. Change the fact at its source, then run:

   ```
   node scripts/character-rules.mjs
   ```

   `node scripts/character-rules.mjs --check` fails if any file is out of date.

2. **`## Also holds` is hand-written** and is kept when the file is rebuilt. Put here a rule the sources above do not hold: something Heewon said, a fact an episode fixed, a contrast with another character. One rule per line, and say where it comes from (an episode, a brain note, or "Heewon" and the date). Mark it CANON, RECORD or INVENTION as `docs/brain/index.md` asks.

## Only what the lore supports

Nothing here is guessed. A character with no weapon in the lore has no Weapon section; a character the lore says nothing about has no file. If you need a rule that is not written, ask Heewon, then write it down.

Stills still take their facts from `scripts/visual-canon.mjs`; these files are the same facts laid out per person, for reading.
