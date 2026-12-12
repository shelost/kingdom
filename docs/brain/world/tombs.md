---
title: The tombs of the ancestors
korean: 조상의 무덤
eyebrow: Who lies there, and how sure we are
order: 17
---

**CANON** (Heewon, 2026-12-11). Tombs are a story theme before they are a map feature: the Samhan keep their dead close, and a tomb is where blood and land meet (see [Blood, ancestry and land](../story/blood-ancestry-land.md), "The ancestors' tombs"). Only Korean peoples' tombs are on the map and in the wiki: Goguryeo, Baekje and Mahan, Silla, Gaya and the old age of the dolmens. Yamato and Tang tombs were removed.

## Four marks on every tomb

Every tomb says whose it is, and how sure we are (`ident` in `src/lib/tombText.ts`; the colours and words in `IDENT`, `src/lib/tombs.ts`). The wiki card shows the mark, the first name buried and, for a king or queen, the regnal number.

| Mark | Korean | Means | Examples |
|---|---|---|---|
| **Confirmed** | 확인 | A known figure, named by an inscription or by the histories with nothing against it | Muryeong (epitaph), Muyeol (the stele head), Seondeok, Munmu's rock |
| **Speculation** | 추정 | A known figure, but the naming is the scholars' or tradition's | Janggunchong as Jangsu's, Seokchon-dong 3 as Geunchogo's, Yushin's tomb, the Gyeongju tombs Joseon named |
| **Legend** | 전승 | Only the old stories say who lies there | Oneung (Hyukgose), Suro, Heo Hwang-ok, Dongmyeong, Gyebaek's grave |
| **Unknown** | 미상 | A real tomb of someone nobody can name | The Gaya tumuli, the Gungnae painted tombs, the crown tombs, the dolmens |

Do not let a flattering guess pass as confirmed. When a tomb's naming is Joseon's, say so on the page.

## The five-part tomb of Hyukgose

**LEGEND** (Samguk Sagi, Samguk Yusa): Hyukgose ruled sixty-one years, then rose into the sky. Seven days later his body fell in five pieces. The people meant to bury them in one grave, but a great serpent drove them off, so the pieces lie in five tombs, and the place is also called the Serpent Tomb (蛇陵, Sareung). Alyoung died with him. Tradition gives the five mounds to Hyukgose, Alyoung and the kings Namhae, Yuri and Pasa. **RECORD:** the five mounds stand at Gyeongju, never dug, with the founder's shrine Sungdeokjeon beside them. **READING:** which mound is whose. **INVENTION:** the serpent drawn on the model, larger than life.

## Real sites, kept real

- **Gungnae** has some seven thousand tombs; the kings' are stone pyramids (the General's Tomb, the Great King's Tomb, the Cheonchu Tomb with its tiles "a thousand autumns, ten thousand years"). The painted tombs (Dancing Tomb, Wrestling Tomb) are earth mounds over stone chambers, 5th century, World Heritage 2004.
- **Gyeongju's crown tombs** (Noseo-ri: Geumgwanchong, Seobongchong) are round mounds of river stones over a wooden coffin, no door. The gold crown, belt and rings are the dead dressed as a shaman-king. The Phoenix Tomb's name is Sweden's (瑞典) plus the phoenix (鳳). A sword in the Gold Crown Tomb reads "Isaji, king", a name no chronicle gives.
- **The Gaya Tumuli** (World Heritage 2023) are ridges of round mounds on hilltops: Daeseong-dong (Golden Gaya), Jisan-dong and Malisan (Daegaya), Songhak-dong (Sogaya, with a keyhole), Gyo-dong (Bihwa) and Okjeon (Dara). The kings' names are lost.
- **Heo Hwang-ok's** mound at Gimhae is a walled precinct rebuilt under Joseon; the stone pagoda beside it is said to have come with her ship (LEGEND). The Gimhae Kim and Heo clans still trace themselves to her and Suro.

## Texture on the models

Real tombs are not flat colours, so each model has grain: grass mottled, stone weathered, the foot shaded. Dressed pyramids have courses and a capstone; ruined ones have dropped stones round the foot. Kept royal tombs have pines, and the stone offering table (혼유석) between two lanterns. Painted tombs have the stone-lined way to the door, its lintel in vermilion. The measures stay the surveys'; the grain, the trees and their count are INVENTION.

## Tomb sites baked in Blender

The wiki's tomb cards show each tomb as a **site**, not a lone mound: the ground, the kerb, the stele on its turtle, the offering table, the gate, a hall, the pines and the path in. They are made headless in Blender by `scripts/blender/tomb-sites.py` (textures by `tomb-textures.py`, both procedural, run from `pnpm`-free Blender), one Draco glb per tomb in `static/models/tombs/`. Each glb holds geometry only, with the baked occlusion in a vertex colour; `src/lib/stage/build/tombSites.ts` paints it from one shared set of textures in `static/models/tombs/tex` (grass, soil, granite, rubble, brick, bark, needle, wood, tile, water), so forty tombs cost one texture load. On the map the lighter code-built tomb is the sign from afar; seen close it gives way to a light copy of its site (`static/models/map/tombs/`, made by `scripts/blender/map-lod.py`), its ground kept only round the mounds, the stele and any walled precinct and faded out beyond them, so the site never paints over the map's land (2026-12-12, see [the Blender pipeline](../art/blender-pipeline.md)).

- **RECORD:** the measures of the tomb itself (mound size, tiers, kerb, chamber).
- **READING:** which kerbs, rails and stele a tomb had where the survey is thin.
- **INVENTION:** the ground, trees and their count, the gate, hall and path, the lantern and table placing, the weathering. The textures are painted by code, not photographed.

**Muryeong's tomb is shown cut open.** It is much more than a door: the mound is about 20 m across and 7.7 m high over a brick chamber 4.2 m long, 2.72 m wide and 3.14 m high under a barrel vault, entered from the south by a passage 2.9 m long and about 1.04 m wide, with five lamp niches, a stone guardian beast and two epitaph stones in the passage, a drain, and two coffins of Japanese umbrella pine side by side. The model cuts the mound along its length so the vault, the passage and the king's coffin show; the queen's coffin lies on the cut-away side. READING: the coffins' places and the brick thickness. INVENTION: the grass, pines and the few gold pieces laid out.

## The hall of tombs (added 2026-12-12)

**CANON** (Heewon, 2026-12-12: "a new hall where we can see all the tombs, set outside like the vehicles one"). `/stage?site=tombs`, hall VI: every tomb of `TOMBS` at true size on one open lawn under the sky, no building, so a dolmen stands against a king's mound and a stone pyramid. Rows by kingdom (Goguryeo; Baekje with Mahan; Silla; Gaya; the dolmens of Old Joseon) or by kind.

- Code: `src/lib/stage/build/tombHall.ts`. It uses `buildHall` with `open: true` (no building, no water, a lawn to the horizon) and the mount `'ground'` (no stand; the piece stands on its own ground and does not lift or turn when picked, and nothing dims).
- Each tomb is its baked site (`tombSites.ts`, `loadSite`); until it arrives, the code-built mound of `tombModels.ts` stands in at true size. The rows are laid out by each site's baked extent (`EXTENT`, read from the glbs' bounds): re-measure if `tomb-sites.py` is baked again with other ground sizes.
- The rows lie 400 m apart because the great precincts (Daereungwon, Muyeol's, the Gaya ridges) run to some 380 m. The hall loads all 39 sites (about 28 MB); that is its known cost.
- RECORD, READING and INVENTION are the tombs' own (above): the lawn, the pines round it and the stone lanterns at its head are INVENTION.
