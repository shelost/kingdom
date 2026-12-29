---
title: YHWH, the Bible stories
korean: 야훼, 성경 이야기
eyebrow: Whose names they are, and what is ours
order: 21
---

**CANON** (Heewon, 2026-12-24): “let’s use the original hebrew or greek etc names for each character with a small subtitle for the modern english name. so Petros instead of peter.”

**CANON** (Heewon, 2026-12-29): “rename the stories to … YHWH for the bible ones.” “in the yhwh saga add daniel (which also includes the prophets). also like in the arc article in the gallery repo convert all names to the original pronunciations.”

YHWH is four stories: Judges, Lord and Shepherd, Kingdom of the Lord, and Daniyel. Each keeps its own title.

**How it is kept**

- One list holds every name: `src/lib/kings/names.ts`. The story pages, the shelf and the board of kings all read it. Add a name there first, then write it. A story that uses a name two people share gives its own English in `originalNames` (Daniyel has `{ Hoshea: 'Hosea' }`).
- The small English shows at the first mention in a passage. `SHOW_ENGLISH` in that file changes it for every page at once.
- **CANON** (Heewon, 2026-12-24): “isnt david prnounced dawid? check romanizations.” So Hebrew names follow the sounds of the time of the kings, not modern Hebrew: w and never v (Dawid, Hawwa), and hard b, k and p (Izebel, Baruk, Yosep), because the soft v, kh and f came in after the exile. ק is q (Tsadoq). The vowels are the medieval pointing, because nothing older has them all. No scholarly marks.
- People from elsewhere go by their own records, so Babylon’s king is Nabu-kudurri-usur.
- Places, peoples and the books of the Bible follow the same rule (Mitsrayim, Pelishtim, Bereshit). Foreign places take the Hebrew name too, because that is what the people telling the story called them.
- “The LORD” is YHWH, with no vowels guessed.
- Story titles stay English, and so do words that aren’t names: the Exodus, Passover, the Nile, the Babylonian Chronicle.
- `scripts/check-kings-names.mjs` checks the Hebrew against the Leningrad Codex, and each spelling against that rule.

**Defaults chosen while drafting, for Heewon to change**

- Korean text keeps the names of the Korean Bible (개역개정).
- Quotations are the King James Version, word for word, with only the names put back.

**INVENTION**

- The frame: Yehoyakin telling the story to a guard in his cell in Babel. The imprisonment and the release are RECORD (2 Kings 24–25, the ration tablets). The telling is ours.
- Ahushunu, the guard, and everything he says. The name is a real Babylonian one.
- The sides on the board, and where each one sits. The verdict on each king is the text’s own.
- In Daniyel, the box of scrolls. RECORD: he “understood by books” from Yirmeyahu (Daniel 9:2). Ours: that he collected the other prophets too, the order they reach him in, and that the box went home.
- No scene is told twice. Amos, Yona, most of Yirmeyahu, and Yeshayahu 7 and 36–39 belong to Kingdom of the Lord; Daniyel has the rest of the prophets.

**Where it shows.** `src/lib/outlines/{judges,lord-and-shepherd,kings,daniel}.ts`, `src/lib/kingsBooks.ts`, `src/lib/kings/board.ts` and `/kingdom-of-the-lord`.
