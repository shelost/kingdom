---
title: Crests of every house
korean: 모든 가문의 문장
eyebrow: A crest for each of the twenty houses in the chronicle: the Eight Great Clans in roundels, the other twelve plain white with the frame of their land
order: 43
---

**Asked by Heewon, 2026-12-14:** the Baekje crests go into the story and the wiki, a bit simpler, and every other clan gets one too. Clans that still exist get a design that is accurate to the Three Kingdoms, because modern clan crests are recent and would be wrong in the seventh century. Heewon's reference was a page of modern Korean clan crests (Gimhae Kim, Jeonju Yi, Miryang Bak, Gyeongju Choi and others): bold black-and-white roundels on the Japanese mon model.

**Revised by Heewon, 2026-12-14, later the same day:** still base them somewhat on the real clan crests. Surabol Kim takes the general shape of the modern Gyeongju Kim crest, and Gimhae (Geumgwan) Kim that of the modern Gimhae Kim crest. The houses outside the Eight Great Clans are less fancy, mostly simple white. Each nation has its own characteristic frame, Goguryeo's a pentagon like a shield. The motifs inside stay drawn from the seventh century.

## The frames by land (the twelve houses outside the Eight)

White (`#f6f1e4`) field, one colour, no ring of characters and no samtaegeuk; a thick outer rim and a thin inner line. The Eight Great Clans keep the dark roundel with the deformed ring of their name.

- **Silla (Surabol Kim and the six village houses): a four-lobed cloud cross.** After the general shape of the modern Gyeongju Kim crest (a cross of four cloud lobes round a roundel; checked against the [family seal on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gyeongju_Kim_clan_family_seal.svg), not copied). Kim alone carries a small gold tree (出) in each lobe, after the crown. INVENTION as an emblem; the shape is borrowed from a modern crest.
  - **The six village houses draw their device the way modern crests do** (asked 2026-12-14): a solid disc in the house colour with the emblem cut out in white, flat and symmetrical, one detail put back in colour. Lee: three peaks over three bands of water. Choi: a tiger's face with the 王 on its brow (the tiger's forehead mark of folk art). Jeong: wooden slips fanned and tied with one cord. Son: a round-crowned tree on its ground. Bae: two peaks with a sun between and a wall at the foot. Seol: a long-necked jar with one thread of smoke. Kim keeps the gold crown, drawn as before.
- **Gaya (Geumgwan Kim): a scalloped sun disc**, twin fish round a flower. After the general shape of the modern Gimhae Kim crest ([Commons](https://commons.wikimedia.org/wiki/File:Gimhae_Kim_clan_family_seal.svg)): a scalloped halo, two facing fish-dragons, a wheel. Ours has plain fish and a flower, and keeps the iron ingot.
- **Goguryeo (Go, Yeon): a pentagon shield**, flat top, point below. INVENTION; a sign for the land.
- **Baekje outside the Eight (Buyeo, Gwishil): a plain round.**

If a new house is added, give it the frame of its land.

## Labels

- **Every crest is INVENTION.** No house of the Three Kingdoms is known to have had a crest. Teach none of this as history. The wiki calls it "the chronicle's crest".
- **What each motif follows is RECORD, LEGEND or READING**, said in the table below and in each house's `crestNote` in `worlds/king-for-all/wiki/entries`.
- **The modern crests are recent.** Modern Korean clan crests are widely said online to date from the early 1900s and to follow Japanese *kamon* (the claim comes from forum posts, not from a study, and the other view in the same threads is that some are older). Only the outline of two of them (Gyeongju Kim and Gimhae Kim) is borrowed, by Heewon's choice; their emblems and the other houses' are drawn from Silla objects and the village names of the founding legend, from Gaya, and from Goguryeo.
- **Mark a surviving surname as living.** Kim, Lee, Choi, Jeong, Son, Bae, Seol, Go, Yeon, Buyeo and several of the Baekje eight survive today. Gwishil has no Korean lineage.

## The roundel (`scripts/clan-mon.mjs` → `static/crests/clans/<slug>.svg` + `.png`, 640 px)

The eight Baekje roundels, and the simpler cousin of the great crests in [`baekje-clan-crests.md`](baekje-clan-crests.md). The eight Great Clans: one bold motif on a dark field in one metal colour, a thin rim, a ring of the house's characters from Stele (`scripts/baekje-clan-glyphs.json`), and a faint samtaegeuk (삼태극) ground. No curls, no sheared strokes, no seal or banner. The samtaegeuk stays the chronicle's own device (LEGEND / INVENTION; see the other note). `static/crests/clans/sheet.png` shows all twenty. The great Baekje crests stay in `static/crests/baekje-clans/`; the eight Baekje clan profiles show them too, as a "Great crest" row under the simple crest (`greatCrest` in `worlds/king-for-all/wiki/entries`).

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
| Buyeo 扶餘 | Seven-Branched Sword | Isonokami Shrine sword, Baekje's gift to Wa (RECORD) | white / black, round frame |
| Gwishil 鬼室 | hill-fort wall and beacon | Mountain forts and 봉수 (RECORD of the types; the house's use is INVENTION) | white / earth brown, round frame |
| Surabol Kim 金 | gold crown | Silla crowns, Hwangnam-daechong, Cheonmachong (RECORD) | white / crimson (gold tree in the lobes) |
| Surabol Lee 李 | Mount Yang over the Alcheon | Alchun Yangsan-chon (LEGEND, Samguk Yusa) | white / indigo |
| Surabol Choi 崔 | tiger's face | Silla zodiac guardians (RECORD); Alchun's tiger is the chronicle's | white / tiger brown |
| Surabol Jeong 鄭 | bundle of wooden slips | 목간 from Anapji and Hamanseong (RECORD); Bonpi-bu's register is the chronicle's reading | white / crimson |
| Surabol Son 孫 | great tree | Daesu-chon, 大樹村 (LEGEND) | white / forest green |
| Surabol Bae 裵 | gold mountain and wall | Gumsan Gari-chon, 金山 (LEGEND) | white / teal grey |
| Surabol Seol 薛 | long-necked jar, one smoke | Silla stoneware; Myeonghwalsan Goya-chon; the six hearths are the chronicle's | white / plum |
| Geumgwan Kim 金官 | twin fish over an iron ingot | Gaya iron ingots (RECORD, found by the hundred). The twin fish is the old sign of Gimhae, but nobody can date it to Suro's time (READING) | white / charcoal, scalloped disc |
| Go 高 | sun and three-legged crow | Goguryeo tomb murals (RECORD) | white / blue, pentagon shield |
| Yeon 淵 | crow in a ring-pommel | Hwandu daedo (RECORD); the crow-stamped blades are the chronicle's | white / ink, pentagon shield |

**Ivory for the six village houses** is Silla's court white (see [court colours](court-colours.md)). The six are told apart by the colour of the motif.

## Where they show

- **Wiki.** `crest` on each `clan-*` entry in `worlds/king-for-all/wiki/entries`, plus `crestNote` and `crestNoteKo` (the "Crest" row in the clan infobox, which says what the crest follows and that it is invented). A member's profile (Minister Satek, Yushin) shows the crests of their houses under their portrait, after any organisation seals, up to three.
- **Story.** Each house has a "House" card (`kind: 'term'`, `tab: 'clan'`, `image` the crest) at the point it enters the story: the Eight Great Clans (Buyeo, then the eight) in *Eight Great Clans*; the six village houses on the ridge in *Park Hyukgosé*; Gyeongju Kim in *Alji*; Geumgwan Kim in *Suro*; Yeon in *Jumong* at Tabal's hall and Go where he takes the name; Gwishil in *King Pungjang*.

## Weakest drawings

The tiger is friendlier than it should be. The three-legged crow reads small. The twin fish are plain. Redraw from photographs if they matter.
