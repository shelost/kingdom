---
title: The Gods shelf
korean: 신 서가
eyebrow: Musok gods only, in four views
order: 22
---

**CANON** (Heewon, 2026-12-19)

The wiki's Gods shelf holds the musok pantheon and nothing else. Buddhist, Daoist and Christian figures (anything `isForeignGod` in `src/lib/wiki.ts` marks) stay in the wiki, under All and in search, but never on the Gods shelf. The shelf is our Olympus; a foreign figure on it would read as one more god of the same court. `onShelf(p, 'god')` in `wiki.ts` is the one test, used by the filters, the shelf counts and the kingdom chips.

The shelf has four views (the switch beside the count):

- **Portraits** and **ID cards**, the grids it always had.
- **Domains**: a flat drawing of the 3D Cosmos map. Hanul's cloud court sits on top (Hannim in the middle, the Heaven–Earth King and his Elemental Warriors on the left, Hwanung and his Elemental Sages on the right, as on the 3D map). Below it the Land of the Dead (west, left) and the Land of the Living (east, right) overlap in the lens that is the Western Flower Field. Each god stands where it keeps, with one word for its domain. The Land of the Living is split in two (CANON, Heewon 2026-12-19): **Nature** above (the sky, rivers and seas, mountains, fields and gates) and **Nation** below, the founder gods (Dangun, Jumong, Hyukgose, Alyoung, the three of Tamla), ringed in gold. `FOUNDER_IDS` in `godMaps.ts` says who is Nation; the Family view rings them gold too. Mountain gods (those `GOD_DOMAIN` in `worlds/king-for-all/wiki/entries` marks `mountain`) wear a small green peak at the lower-right corner of their portrait, in both views (Heewon, 2026-12-19).
- **Family**: rough generations, oldest at the top, with lines for birth, for making (dashed gold: Hannim made the Heaven–Earth King, Hwanung made the sages, the sages made Ibiga, the warriors made Haemosu) and for marriage. Gods who belong together stand together (Heewon, 2026-12-19): named bands are framed with their name (`FAMILY_GROUPS` in `godMaps.ts`: the three patron lords, the warriors, the sages, the Three Mountain Goddesses, the kings of Gaya, the three of Tamla and others), and brothers and sisters of the same parents, and married pairs, are never split.
- The three patron lords, Sobyul (Nature), Daebyul (the Dead) and Dangun (Nation), wear a second gold ring in both views and head their part of the Domains map (see [Four realms](../world/four-realms.md)).

**CANON** (Heewon, 2027-01-02: "remove side panel"): no explainer panel beside the shelf, on this or any other wiki shelf. Domains and Family say what it said; the text of the old panel is in git history (`src/lib/wikiExplainers.ts`).

Both drawn views keep every god in place and fade the ones the filters drop, so the shape of the pantheon never changes under a search.

**INVENTION**: the generation numbers are a reading aid, not a doctrine. A god's generation and domain word live in `src/lib/godMaps.ts` (`GENERATION_OF`, `GOD_DOMAIN_WORD`); a new god with parents falls a row below them, one without falls in the last row, until someone places it by hand. The lines themselves come from each profile's `family` in `worlds/king-for-all/wiki/entries` (roles Father, Mother, Son, Daughter, Maker, Creation, Husband, Wife).
