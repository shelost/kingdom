---
title: Baekje tiles and bricks
korean: 백제의 기와와 전돌
eyebrow: Every known kind, where it was dug, and what in each model is record, reading or invention
order: 40
---

Heewon asked (2026-12-12) for a 3D model of every known kind of Baekje tile. They stand in the relic hall's **Baekje tiles** row (`src/lib/stage/build/baekjeTiles.ts`, category `tiles`), on the wiki as **Baekje Tiles and Bricks** (`baekjetiles` in `src/lib/culture.ts`), and are built by `scripts/blender/baekje-*.py` and `oeri-bricks.py` on the kit `baekjetile.py`, with the pictures drawn by `baekje_tile_art.py` (manifest `scripts/blender/manifest/props-baekje-tiles.json`). The 2D crest motifs in `static/motifs/` are drawn from the same tiles: use the same Korean names and romanisations.

**Why it matters.** Baekje is the kingdom of the soft lotus. Archaeologists date a Baekje site by its end-tile; the stamps on its tiles name the wards of Sabi; Baekje's tile-makers (瓦博士) roofed Japan's first temple (Nihon Shoki, Sushun 1, 588). It is a native thing to teach (see the note "Native Korea first"): the coin-pattern end-tile is found nowhere but Baekje.

## Status words

**RECORD** a dug piece with published finds or measures. **READING** our reconstruction: a size the sources do not give, a picture drawn after photographs rather than traced, the edge a fragment lost. **INVENTION** ours outright. Every moulded picture in these models is drawn by us after the type: the layout is record, the strokes are reading.

## End-tiles (수막새)

| Model | Kind | Find | Date | Size | Status |
|---|---|---|---|---|---|
| Hanseong | 전문 수막새 (錢文, *jeonmun*, coin pattern): a cross of doubled lines, a coin in each field | Pungnap-toseong, Mongchon-toseong, Seokchon-dong (Seoul); the only Hanseong end-tile sites | 4th c.–475 | ~15 cm | kind RECORD (Baekje only); diameter, drawing READING |
| Hanseong | 수면문 수막새 (獸面文, *sumyeonmun*, beast face) | Pungnap-toseong, 2008; compared with Eastern Jin | 4th–5th c. | ~14.5 cm | kind RECORD; the face READING |
| Hanseong | early 연화문 (*yeonhwamun*): petals in outline inside the quartering cross | Pungnap, Mongchon (3 pieces, 1987–88) | 5th c. | ~14 cm | kind RECORD; petal count READING |
| Ungjin | 원형돌기식 (round knob at the tip), 삼각돌기식 (small raised point), 판단첨형식 (pointed, willow leaf) | Gongsanseong; Daetongsa site (Banjuk-dong, 13 types); Seohyeolsa | 475–538 | 14–15 cm | typology RECORD (Jo Won-chang 2009); sizes READING |
| Sabi | round knob; 삼각반전형 (point lifted); 능선 (ridged); 복판 (split); 파문 (whorl) | Jeongnimsa, Gwanbuk-ri, Gunsu-ri, Busosanseong, Busosan temple (the lifted point a 7th-c. repair tile), Wangheungsa (D 14.5 cm) | 538–660 | 14–15.5 cm | kinds RECORD; each piece's numbers READING |
| Iksan | Mireuksa six-petal, with its round tile | Mireuksa, mireuk 5916 | early 7th c. | **14 cm, 39.4 cm long** | RECORD (seed count READING) |
| Iksan | Mireuksa seven-seed, sprouts in the petals, vermilion traces | Mireuksa, mireuk 9760 | 7th c. | **13 cm** | RECORD (petal count READING) |
| Iksan | 꽃술자엽형 (stamens round the pod, a child-leaf in each petal) | Wanggung-ri and Mireuksa only | 3rd quarter 7th c. | ~14.5 cm | kind RECORD; size READING |
| Iksan | bead-ringed (연주문) late type | Wanggung-ri, Mireuksa | late 7th c., perhaps after 660 | ~15 cm | READING (date debated; Silla and Tang fashion) |
| Iksan | 녹유연목와 (green-glazed rafter tile), nail hole | Mireuksa | 7th c. | ~13 cm | kind RECORD; size READING |

Not modelled: the plain (무문), plant (초화문) and geometric Hanseong types and the 卍 tiles (no form to draw from); the Daetongsa types one by one.

## The eight Oe-ri bricks (부여 외리 문양전 일괄, Treasure 343)

RECORD: a temple site at Oe-ri, Gyuam-myeon, Buyeo, dug March 1937; about 150 pieces, 42 whole; eight kinds designated together on 21 January 1963; **National Museum of Korea** (not Buyeo, as an older note here had it); early 7th century. About 29 cm square, 4 cm thick (the landscape 29.6 × 28.8 cm in the encyclopedia; 29.3 × 29.1 × 4.5 cm, NMK 본13972, in the Smithsonian loan record). A square notch at each corner for fitting (not cut in the models). Names differ by source; the hall uses the first, with the other in brackets.

| Hall id | Name | What is on it |
|---|---|---|
| `sansumunjeon` | 산경문전 (산수문전), landscape | water and rocks, three ranks of triple-peaked hills with pines, clouds, a hall with two chimi, a walking monk |
| `sansubonghwangmunjeon` | 산수봉황문전 (봉황산경문전) | a phoenix with spread wings on the central peak; a hall; a flagpole support |
| `sansugwihyeongmunjeon` | 산수귀형문전 (귀형산경문전) | the ghost on a rock rising from waves; waves above |
| `yeonhwagwihyeongmunjeon` | 연화귀형문전 (연대귀문전, 귀형문전) | the frontal ghost on a lotus pedestal: big head, fangs, mane, ringed belt with pendants |
| `banryongmunjeon` | 반룡문전 (蟠龍文塼) | a coiled dragon in a great ring of pearls |
| `bonghwangmunjeon` | 봉황문전 (鳳凰文塼) | a rooster-like phoenix in profile in a ring of pearls |
| `yeonhwamunjeon` | 연화문전 (蓮花文塼) | pod with saw-tooth stamens, ten petals with leaves between, a honeysuckle in each; bead band between two lines; a quarter-flower in each corner (four bricks make one flower) |
| `waunmunjeon` | 와운문전 (渦雲文塼, 연화와운문전) | a small eight-petal lotus in a heavy ring, eight whorled clouds; the same border and corners |

READING in all eight: every stroke; the plain frame of the four landscape and ghost bricks; the quarter-rings of pearls in the dragon and phoenix corners (from the earlier code version); the relief's height; the chips.

## The Gongju tomb bricks

- **Muryeong's tomb** (525): more than 28 kinds of brick; lotus or honeysuckle-lotus on the short faces; lotus in a diagonal lattice, or the plain lattice, on the long faces; two ends in the upright course make one lotus; courses laid flat with an upright course between (Encyclopedia of Korean Culture E0022822). RECORD. The brick's size (33 × 16 × 4.5 cm) is READING: no measured figure was found online. Model `muryeong-bricks`.
- **Coin-pattern brick** (전문전), of which Songsan-ri tomb 6 is built and part of Muryeong's sealing wall: RECORD; coins per face READING.
- **梁官瓦爲師矣**, cut with a point on a brick from the blocking of **Songsan-ri tomb 6**, not Muryeong's tomb (Korean Wikipedia has it wrong); reading disputed. RECORD.
- **…士壬辰年作** (512), incised on a sealing brick of Muryeong's tomb, its front lost. RECORD.
- **中方, 大方**, moulded in relief on vault bricks of tomb 6 and Muryeong's; the same from the Jeongdong-ri kiln, Buyeo (E0077875). RECORD. Model `gongju-inscribed-bricks`. The characters are set in a modern face: READING.

## Stamped tiles (인각와)

RECORD (E0077858): one to six characters or signs in a round or square frame, stamped on the back of flat and round tiles; eight kinds; most from Gwanbuk-ri (276) and Busosanseong (269); also Wanggung-ri and Mireuksa. Round stamps 3.3–4 cm. Modelled: 上部甲瓦, 前部乙瓦 (round, four characters: ward and grade), 丁巳, 己丑 (round, two: years; 己丑 = 629), 首府 (square), 午 + 斯 (two stamps to a tile). READING: the fragments' outlines, the hand. Model `baekje-stamped-tiles`.

## Plain tiles, ghost faces, chimi

- **암키와, 수키와**: both the lipped (미구기와) and tapered (토수기와) round tile are Baekje; cloth print inside; cord and lattice paddles at Hanseong, lines or smoothed at Sabi. RECORD for the kinds; sizes READING (flat 42 cm, round 33 × 16 cm). Model `baekje-roof-tiles`.
- **Ghost-face square rafter tile** (귀면 부연와) and **ghost-face honeysuckle eave tile** (귀면인동당초문 암막새, Jeseoksa and Mireuksa; Shim Sang-yuk 2005, the first patterned Baekje 암막새): kinds RECORD; faces and sizes READING. Earlier Baekje flat tiles end plain. Model `baekje-ghost-tiles`.
- **Chimi** (치미): Busosan temple site 91.4 × 73.7 × 56.1 cm (Buyeo National Museum, buy 1085), arch underneath, stepped body, lotus medallion on the end; Mireuksa 99 × 94.8 × 58.4 cm (mireuk 4949), two halves, holes along the feathers; Wangheungsa 123 cm high, 74 cm, a pair dug 2013–14, the oldest known, a lotus end-tile set into the band. Measures RECORD; the profiles READING (drawn after photographs); the arch is not cut. Wanggung-ri and Jeseoksa chimi are fragments with no size published: not modelled.

## Not found

Hanseong diameters (양종현 2008 has them, not online); the Muryeong brick's size; any Baekje ghost-face tile's size; sizes of Jeongnimsa's square bricks and Gunsu-ri's box bricks (not modelled). The next agent with the excavation reports should replace the READING numbers above and in `baekjeTiles.ts`.

## INVENTION

None in the models. In the chronicle the Tile Masters under Manamun make them (see the note "Royal guilds").
