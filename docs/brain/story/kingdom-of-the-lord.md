---
title: Kingdom of the Lord
korean: 여호와의 나라
eyebrow: Whose names they are, and what is ours
order: 21
---

**CANON** (Heewon, 2026-12-24): “let’s use the original hebrew or greek etc names for each character with a small subtitle for the modern english name. so Petros instead of peter.”

**How it is kept**

- One list holds every name: `src/lib/kings/names.ts`. The story page, the shelf and the board of kings all read it. Add a person there first, then write them.
- The small English shows at the first mention in a passage. `SHOW_ENGLISH` in that file changes it for every page at once.
- **CANON** (Heewon, 2026-12-24): “isnt david prnounced dawid? check romanizations.” So Hebrew names follow the sounds of the time of the kings, not modern Hebrew: w and never v (Dawid, Hawwa), and hard b, k and p (Izebel, Baruk, Yosep), because the soft v, kh and f came in after the exile. ק is q (Tsadoq). The vowels are the medieval pointing, because nothing older has them all. No scholarly marks.
- People from elsewhere go by their own records, so Babylon’s king is Nabu-kudurri-usur.
- `scripts/check-kings-names.mjs` checks the Hebrew against the Leningrad Codex, and each spelling against that rule.

**Defaults chosen while drafting, for Heewon to change**

- Only people change. Places and the books of the Bible keep their English names, and God stays “the LORD”.
- Korean text keeps the names of the Korean Bible (개역개정).
- Quotations are the King James Version, word for word, with only the names put back.

**INVENTION**

- The frame: Yehoyakin telling the story to a guard in his cell in Babylon. The imprisonment and the release are RECORD (2 Kings 24–25, the ration tablets). The telling is ours.
- Ahushunu, the guard, and everything he says. The name is a real Babylonian one.
- The sides on the board, and where each one sits. The verdict on each king is the text’s own.

**Where it shows.** `src/lib/outlines/kings.ts`, `src/lib/kingsBooks.ts`, `src/lib/kings/board.ts` and `/kingdom-of-the-lord`.
