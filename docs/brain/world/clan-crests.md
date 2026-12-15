---
title: Crests of every house
korean: 모든 가문의 문장
eyebrow: One simple roundel for each of the twenty houses in the chronicle, drawn from the seventh century and not from the modern clan crests
order: 43
---

**Asked by Heewon, 2026-12-14:** the Baekje crests go into the story and the wiki, a bit simpler, and every other clan gets one too. Clans that still exist get a design that is accurate to the Three Kingdoms, because modern clan crests are recent and would be wrong in the seventh century. Heewon's reference was a page of modern Korean clan crests (Gimhae Kim, Jeonju Yi, Miryang Bak, Gyeongju Choi and others): bold black-and-white roundels on the Japanese mon model.

## Labels

- **Every crest is INVENTION.** No house of the Three Kingdoms is known to have had a crest. Teach none of this as history. The wiki calls it "the chronicle's crest".
- **What each motif follows is RECORD, LEGEND or READING**, said in the table below and in each house's `crestNote` in `people.ts`.
- **The modern crests are recent.** Modern Korean clan crests are widely said online to date from the early 1900s and to follow Japanese *kamon* (the claim comes from forum posts, not from a study, and the other view in the same threads is that some are older). Nothing here uses them. Gyeongju Kim, Lee, Choi and the rest are drawn from Silla objects and the village names of the founding legend instead; Gimhae Kim from Gaya; Go and Yeon from Goguryeo.
- **Mark a surviving surname as living.** Kim, Lee, Choi, Jeong, Son, Bae, Seol, Go, Yeon, Buyeo and several of the Baekje eight survive today. Gwishil has no Korean lineage.

## The roundel (`scripts/clan-mon.mjs` → `static/crests/clans/<slug>.svg` + `.png`, 640 px)

The simpler cousin of the great crests in [`baekje-clan-crests.md`](baekje-clan-crests.md). One bold motif on a field in one metal colour, a thin rim, a ring of the house's characters from Stele (`scripts/baekje-clan-glyphs.json`), and a faint samtaegeuk (삼태극) ground. No curls, no sheared strokes, no seal or banner. The samtaegeuk stays the chronicle's own device (LEGEND / INVENTION; see the other note). `static/crests/clans/sheet.png` shows all twenty. The great Baekje crests stay in `static/crests/baekje-clans/`; the eight Baekje clan profiles show them too, as a "Great crest" row under the simple crest (`greatCrest` in `people.ts`).

## The twenty

| House | Motif | Follows | Field / metal |
|---|---|---|---|
| Satek 沙宅 | censer phoenix | Phoenix on the Gilt-bronze Incense Burner, Neungsan-ri (RECORD) | purple / gold |
| Yunbi 燕比 | swallow | 燕 is a swallow (RECORD of the character) | sea green / silver |
| Jinmo 眞牟 | lotus | Sabi end-tiles (RECORD) | scarlet / gold |
| Mokli 木刕 | silver cap-flower | 은화관식; Samguk Sagi gives it to officials of the 6th rank and up (RECORD) | pine green / cream |
| Hae 解 | flame sun | 解 read as 해, sun (READING, not settled) | deep blue / gold |
| Bek 苩 | coin | Songsan-ri wuzhu bricks, Muryeong's land deed (RECORD) | yellow / ink |
| Guk 國 | chimi | Busosan chimi (RECORD) | yellow / cinnabar |
| Ahn 安 | guardian-face tile | Baekje face tiles (RECORD of the tiles; Ahn is INVENTION) | ochre / indigo |
| Buyeo 扶餘 | Seven-Branched Sword | Isonokami Shrine sword, Baekje's gift to Wa (RECORD) | black / gold, after the king's cap |
| Gwishil 鬼室 | hill-fort wall and beacon | Mountain forts and 봉수 (RECORD of the types; the house's use is INVENTION) | earth brown / pale gold |
| Surabol Kim 金 | gold crown | Silla crowns, Hwangnam-daechong, Cheonmachong (RECORD) | crimson / gold, after the king's red |
| Surabol Lee 李 | Mount Yang over the Alcheon | Alchun Yangsan-chon (LEGEND, Samguk Yusa) | ivory / indigo |
| Surabol Choi 崔 | tiger's face | Silla zodiac guardians (RECORD); Alchun's tiger is the chronicle's | ivory / tiger brown |
| Surabol Jeong 鄭 | bundle of wooden slips | 목간 from Anapji and Hamanseong (RECORD); Bonpi-bu's register is the chronicle's reading | ivory / crimson |
| Surabol Son 孫 | great tree | Daesu-chon, 大樹村 (LEGEND) | ivory / forest green |
| Surabol Bae 裵 | gold mountain and wall | Gumsan Gari-chon, 金山 (LEGEND) | ivory / teal grey |
| Surabol Seol 薛 | long-necked jar, one smoke | Silla stoneware; Myeonghwalsan Goya-chon; the six hearths are the chronicle's | ivory / plum |
| Geumgwan Kim 金官 | twin fish over an iron ingot | Gaya iron ingots (RECORD, found by the hundred). The twin fish is the old sign of Gimhae, but nobody can date it to Suro's time (READING) | iron grey / silver |
| Go 高 | sun and three-legged crow | Goguryeo tomb murals (RECORD) | blue / silver |
| Yeon 淵 | crow in a ring-pommel | Hwandu daedo (RECORD); the crow-stamped blades are the chronicle's | salt white / ink |

**Ivory for the six village houses** is Silla's court white (see [court colours](court-colours.md)). The six are told apart by the colour of the motif.

## Where they show

- **Wiki.** `crest` on each `clan-*` entry in `src/lib/people.ts`, plus `crestNote` and `crestNoteKo` (the "Crest" row in the clan infobox, which says what the crest follows and that it is invented). A member's profile (Minister Satek, Yushin) shows the crests of their houses under their portrait, after any organisation seals, up to three.
- **Story.** Each house has a "House" card (`kind: 'term'`, `tab: 'clan'`, `image` the crest) at the point it enters the story: the Eight Great Clans (Buyeo, then the eight) in *Eight Great Clans*; the six village houses on the ridge in *Park Hyukgosé*; Gyeongju Kim in *Alji*; Geumgwan Kim in *Suro*; Yeon in *Jumong* at Tabal's hall and Go where he takes the name; Gwishil in *King Pungjang*.

## Weakest drawings

The tiger is friendlier than it should be. The three-legged crow reads small. The twin fish are plain. Redraw from photographs if they matter.
