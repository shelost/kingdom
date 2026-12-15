---
title: Town houses and trees come from Blender
korean: 마을 집과 나무
eyebrow: What a ward's house may wear, and where the models stand in
order: 40
---

**Rule.** The stage's towns and forests keep their code layout (where every house and tree stands), but near the camera the things themselves are Blender's: seven trees (`scripts/blender/scene-trees.py`) and two town houses (`scripts/blender/silla-house.py`). Far off, the town's plain blocks and the trees' few leaf cards stand in. A simple build keeps the code shapes.

**Why the house looks as it does.**

- RECORD: Samguk Sagi, Miscellaneous Treatises (屋舍). Silla's house rules by bone rank limit a room's length and breadth (24 cheok for a true-bone, 15 for a commoner) and forbid Tang tiles, flying eaves, carved ridge ornaments, and gold, silver or five-colour paint below the royal house.
- RECORD: Samguk Yusa, Heongang's reign: within the capital "not one thatched house" stood, and eaves touched eaves.
- So a ward's tiled house has **no bracket sets, no chimi and bare timber**. Red lacquer, brackets and chimi belong to the palace and the temples. Thatch is for the villages outside the walls and for the early years.
- INVENTION: the three-bay plan, the timber sizes, the colours. Sabi's wards borrow the same two houses until Baekje has its own.

**Where it shows.** `townHouses(town, p)` in `src/lib/stage/build/houses.ts` (Wolseong and Sabi call it); `Forest.build` in `src/lib/stage/build/kit.ts`. Both are listed in `scripts/blender/manifest/scenes.json`.
