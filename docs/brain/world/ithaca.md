---
title: Ithaca, life size
eyebrow: /ithaca, a real town to fly over and walk through; not part of the Samhan world
order: 41
---

**What it is (CANON, Heewon, 2026-12-11: "create a page called /ithaca so we can navigate it").** A 1:1 model of Ithaca, New York, 11.5 km by 12 km: Cornell, Collegetown, downtown, the gorges, the south end of Cayuga Lake and the country south-west past Seven Mile Drive. It is not myth and not Korea. It sits in this app because the app is where Heewon's 3D work is shown. It has no link from the nav and is marked `noindex`.

**Where it comes from.** The model is built in a separate repo, `~/Documents/GitHub/ithaca` (a Blender file and the scripts that make it). `scripts/export_web.py` there bakes a web-sized copy into `static/ithaca/` here (about 77 MB): `python export_web.py <kingdom>/static/ithaca`. The page is `src/routes/ithaca/+page.svelte`; the engine is `src/lib/ithaca/world.ts` (plain three.js, no Threlte).

**What is measured and what is a reading.**
- RECORD: the ground (USGS 3DEP, 1 m), its colour (New York State aerial photographs, spring, leaf off), building outlines (OpenStreetMap, plus 526 found in the lidar where the map has none), roof heights and shapes and every tree's place and height (USGS lidar, 2020), water and bridges (OpenStreetMap), the sun's angles (computed for 21 June).
- INVENTION: wall colours, the window pattern and its lit windows at night, tree shapes (two stock trees in summer leaf), bridge decks and rails, McGraw Tower's proportions (its 173 ft height is the published figure).

**Detail by distance from what matters.** Cornell with Hasbrouck, and the Seven Mile Drive neighbourhood, get the finest ground (4 m), photographs (about 0.5 m a pixel) and roofs (2 m). The rest of the city is coarser, the country coarser again. The page fetches photographs and buildings nearest first, and holds only so many full photographs at once.

**No one's house is named.** The page can be public, so the pin in that neighbourhood is called "Seven Mile Drive" and stands on the road. Keep it so; do not add a "Home" pin or an address to the page or its data.

**Moving.** Fly (drag, turn, zoom, W A S D) and Walk (eye height 1.7 m on the ground, mouse look). A walker is stopped by building walls and slides along them (a 1 m mask of where roofs stand, filled as each tile's buildings arrive, so a tile still loading does not stop anyone), and crosses the gorges on the bridge decks. A place button that names a building sets the walker down at the nearest open ground, facing it. Trees and water stop no one.
