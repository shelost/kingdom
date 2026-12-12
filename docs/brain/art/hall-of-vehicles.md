---
title: The hall of vehicles
korean: 탈것관
eyebrow: Ships and the gods' cars at true size, on cradles
order: 12
---

**CANON** (Heewon, 2026-12-08). Large things get a hall of their own, Hall V of the museum (`src/lib/stage/build/vehicleHall.ts`): Haemosu's Five-Dragon Chariot (moved there from the relic hall), Bari's Banya Yongseon, and every kingdom's ships.

- **True size, side by side.** The size gap is the lesson. A 35 m Tang tower ship stands next to a 15 m Yamato boat whose rail comes to a rower's knee, and that gap is the White River in 663.
- **The ships are the fleets' own models** (`boats.ts`, `boatModel`), so a ship in the hall is the ship on the sea. Their sizes and colours come from visual-canon.json → ships, and that is **CANON**: the white-and-red Yamato hull and the red Ayuta sail (Samguk Yusa gives it a red sail and a red flag, **RECORD**). The Ayuta ship itself is an Indian ship of the first century (**CANON**, 2026-12-12; what is record and what is ours is in `docs/brain/world/ships.md`).
- **Samhan hulls are flat-bottomed**, with no keel and the ends cut square. **RECORD**: every excavated Korean hull, from the 8th-century Yeongheungdo wreck to the Goryeo cargo ships.
- **The Banya Yongseon's form is INVENTION** on a **RECORD** image: the dragon ship of wisdom painted on temple walls (Tongdosa) and sung in the rites for the dead.
- **How the hall holds them.** The `dock` mount sizes its stand to the piece and sets it on timber cradles. The hall's walls rise to clear the tallest mast.

## Each where it belongs (added 2026-12-12)

**CANON** (Heewon, 2026-12-12). Each vehicle stands where it really goes: **ships on the water, the gods' sky cars in the sky, horses and carts on the ground.**

- **The hall is a river, not a building.** `HallSpec.river` gives the banks; there is no shell.
- **Ships** (mount `dock`) float in their rows, waterline on the water, heaving a little. Bari's Banya Yongseon is a boat, so it floats too.
- **What goes on land** (mount `ground`: the gaema now, the ox-cart when its glb lands) leaves the river rows. It stands in one line along the near bank, where the visitor stands (`toBank` in `hall.ts`). A row left empty is dropped.
- **What rides the air** gets a high `seat`. Haemosu's chariot rides 11 m over the water on a small cloud (`onCloud` in `vehicleHall.ts`, an **INVENTION** of the stage after the clouds gods ride in musok painting). Its click box covers only where it flies.
- **The water is Blender's.** `scripts/blender/water-normals.py` takes Blender's Ocean (an FFT wind-wave field that repeats exactly) and writes a seamless 24 m tile of wave slopes: red and green are the slope, blue is the crests. It goes to `static/models/halls/water-normal.webp`. `riverWater.ts` lays that tile twice at two sizes, drifting two ways. It shades sand and weed in the shallows and deep green-blue in the channel, and mirrors the sky by Fresnel. Keep anything you need out of the alpha channel: a lossy WebP throws away the colour wherever alpha is 0.
