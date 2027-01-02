---
title: YHWH, the Bible stories
korean: 야훼, 성경 이야기
eyebrow: Whose names they are, and what is ours
order: 21
---

**CANON** (Heewon, 2026-12-24): “let’s use the original hebrew or greek etc names for each character with a small subtitle for the modern english name. so Petros instead of peter.”

**CANON** (Heewon, 2026-12-29): “rename the stories to … YHWH for the bible ones.” “in the yhwh saga add daniel (which also includes the prophets). also like in the arc article in the gallery repo convert all names to the original pronunciations.”

**CANON** (Heewon, 2027-01-01): “yhwh stories go “Judges of YHWH” “Kingdom of YHWH” (main one) “Prophets of YHWH” “Son of YHWH” “Apostles of YHWH””.

| Story | Was | Outline | Korean (ours to suggest) |
|---|---|---|---|
| **Judges of YHWH** | Judges | `judges` | 야훼의 사사들 |
| **Kingdom of YHWH**, the main one | Kingdom of the Lord, with Lord and Shepherd inside it | `kingdom` | 야훼의 나라 |
| **Prophets of YHWH** | Daniyel | `prophets` | 야훼의 선지자들 |
| **Son of YHWH** | new, a short outline with no episodes | `son` | 야훼의 아들 |
| **Apostles of YHWH** | new, a short outline with no episodes | `apostles` | 야훼의 사도들 |

Old addresses redirect: `/stories/kings`, `/stories/lord-and-shepherd`, `/stories/daniel` and `/kingdom-of-yhwh`. An outline with `sketch: true` says on its page and its card that it is only a short outline.

**Kingdom of YHWH is two books joined** (reading of Heewon’s list, 2027-01-01). The cell and In the Beginning come first, then Dawid’s seven parts, then Shelomo. All 101 episodes are there. The Mule moved into The Last Fire, so that Dawid’s last days run in order, and Abishag no longer tells the coronation that The Mule tells. You Are the Man (a flashback in Wisdom) still repeats The Evening, Uriya and The Lamb.

**How it is kept**

- One list holds every name: `src/lib/kings/names.ts`. The story pages, the shelf and the board of kings all read it. Add a name there first, then write it. A story that uses a name two people share gives its own English in `originalNames` (Prophets of YHWH has `{ Hoshea: 'Hosea' }`).
- The small English shows at the first mention in a passage. `SHOW_ENGLISH` in that file changes it for every page at once.
- **CANON** (Heewon, 2026-12-24): “isnt david prnounced dawid? check romanizations.” So Hebrew names follow the sounds of the time of the kings, not modern Hebrew: w and never v (Dawid, Hawwa), and hard b, k and p (Izebel, Baruk, Yosep), because the soft v, kh and f came in after the exile. ק is q (Tsadoq). The vowels are the medieval pointing, because nothing older has them all. No scholarly marks.
- People from elsewhere go by their own records, so Babylon’s king is Nabu-kudurri-usur.
- Places, peoples and the books of the Bible follow the same rule (Mitsrayim, Pelishtim, Bereshit). Foreign places take the Hebrew name too, because that is what the people telling the story called them.
- “The LORD” is YHWH, with no vowels guessed.
- In Son and Apostles, Galileans go by Hebrew or Aramaic names (Yeshua, Yohanan, Miryam) and everyone who used a Greek or Latin one by that (Petros, Paulos, Pilatus). Where one name is two people, `originalNames` and `koreanNames` on the outline say who this is.
- Story titles stay English, and so do words that aren’t names: the Exodus, Passover, the Nile, the Babylonian Chronicle.
- `scripts/check-kings-names.mjs` checks the Hebrew against the Leningrad Codex, and each spelling against that rule.

**Defaults chosen while drafting, for Heewon to change**

- Korean text keeps the names of the Korean Bible (개역개정).
- Quotations are the King James Version, word for word, with only the names put back.

**INVENTION**

- The frame: Yehoyakin telling the story to a guard in his cell in Babel. The imprisonment and the release are RECORD (2 Kings 24–25, the ration tablets). The telling is ours.
- Ahushunu, the guard, and everything he says. The name is a real Babylonian one.
- The sides on the board, and where each one sits. The verdict on each king is the text’s own.
- In Prophets of YHWH, the box of scrolls. RECORD: he “understood by books” from Yirmeyahu (Daniel 9:2). Ours: that he collected the other prophets too, the order they reach him in, and that the box went home.
- No scene is told twice. Amos, Yona, most of Yirmeyahu, and Yeshayahu 7 and 36–39 belong to Kingdom of YHWH; Prophets of YHWH has the rest of the prophets.

**Where it shows.** `src/lib/outlines/{judges,kingdom,prophets,son,apostles}.ts`, `src/lib/kingsBooks.ts`, `src/lib/kings/board.ts` and `/kingdom-of-yhwh`.
