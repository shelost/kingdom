---
title: Buildings modelled in Blender, rendered on the web
korean: 블렌더로 짓고 웹에서 그리기
eyebrow: The pilot hall, why it exists, and how a building goes from a Blender script to the stage
order: 3
---

**Why.** On 2026-12-11 Heewon asked why our 3D looks simple and cartoonish beside an offline Blender render (Sutro Baths, made by another model). The answer we reached together: most of our scenes build their models in code out of boxes, cylinders and cones (128 source files did on that day, against 4 that load a glTF). Threlte can render far more than that; what limits the look is how the models are made. **The split** we are trying: Blender makes the models (real shapes, bevels, curved roofs, texture), bakes the costly shading into textures, and exports a glTF; Threlte only renders and keeps the interaction.

**What cannot come across.** An offline render spends seconds to minutes a frame on path tracing. A live scene in a phone browser has about 16 ms. Baking closes much of that gap for buildings (soft occlusion in every crevice, worn edges, grime), not all of it: no true reflections or bounce light that moves with the sun.

## The pilot (2026-12-11)

- **Page:** `/stage/pilot` (`?item=hall|gate|ship|sword`, `&view=both|code|blender|close`): each piece twice at the same size, left as the stage builds it in code, right the Blender one. Four pieces so far: Anhak palace's main hall, Ansi's east gate (a stage), the Goguryeo warship (a vehicle), King Muryeong's sword (a relic).
- **Shared helpers:** `scripts/blender/bkit.py` (geometry per material, procedural materials, bake, Draco export). The hall script predates it and keeps its own copy.
- **Scripts:** `goguryeo-hall.py`, `ansi-gate.py`, `goguryeo-ship.py`, `muryeong-sword.py` in `scripts/blender/`, each run headless, e.g.:
  `/Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/goguryeo-hall.py -- static/models/buildings/goguryeo-hall.glb [--preview <png>] [--quick]`.
  `--quick` skips the bake and only renders three preview angles, for checking shape fast.
- **Output:** `static/models/{buildings,stages,vehicles,relics}/*.glb`, Draco geometry (decoder in `static/draco/`), textures inside as WebP. Sizes on 2026-12-11: hall 5.3 MB, gate 1.8 MB, ship 1.0 MB, sword 1.2 MB.
- **Bake:** each material's procedural colour (noise, grain, stains, worn edges) is baked to a picture and multiplied by baked ambient occlusion. The web material is then one texture and a roughness value. The first Cycles run on a machine compiles the Metal kernels and takes minutes.

## Record, reading, invention in the pilot

- **RECORD:** Anhak palace's halls stood on stone platforms; red-brown tiles, lotus roof-end tiles and a chimi about 2.1 m tall were dug up there. Goguryeo tomb murals (Ssangyeongchong, Anak no. 3) draw red columns, bracket sets of one step, and inverted-V struts (人字形 화반) between columns. The pilot shows all of these.
- **READING:** the rise of the eave corners and the fanned corner rafters follow later Korean practice; for Goguryeo they are a reading.
- **INVENTION:** the hall's exact proportions (taken from the code-built hall), the green-blue paint on the brackets, the ringed rafter ends, the 띠살 lattice doors.

## Open questions

- Whether this look or the painted house style wins for buildings (see [[painted-look-after-rodin]]). Baked textures can be painted instead of realistic; that is a choice still to make.
- File size: the pilot is one hall. A site of hundreds needs cheap far versions and the detailed model only up close.

## Weight and speed

- A baked model is **heavier to download** than a code-built one (code ships a few kB of script; the hall glb is 5.3 MB) and **heavier to draw** (the hall is about 400k triangles against 5k). One hall on a desktop is no trouble; a site of hundreds would be. The answer is levels of detail: the code-built piece, or a decimated bake, far away, and the full model only near the camera.
- It is **lighter on the CPU at load**: nothing to generate, the browser decodes and uploads.
- The models are static files, so they can leave the app's deploy for R2 the way the stills do (`scripts/r2.mjs` takes `R2_BUCKET`, so a second bucket for models needs its own public URL, and the script must learn to send `model/gltf-binary` for `.glb`; today it labels every upload PNG or JPEG). Done 2026-12-11: see the models bucket below.

## The map (checked 2026-12-11)

A subagent tried Blender on the Samhan map's terrain (`scripts/blender/map-terrain.py`, uncommitted prototype output in the session's scratchpad). Finding: the map shades its relief live in `reliefPaint` (`src/lib/worldRelief.ts`) with a one-sun, per-cell hillshade, so ridges cast no shadows and valleys get no sky occlusion. A bake adds both, but the same light layer can be computed in a node bake script (horizon occlusion plus a soft cast shadow, about 60 lines of array maths), with no Blender in the loop. Bake only a greyscale light layer and multiply it over the live colour, so seasons and themes keep working. Blender earns its place on the map only for sculpted landmark patches (Taebek's crater, fortress mountains, gorges), erosion, painted-look experiments, and offline stills. Useful references: Daniel Huffman's Blender relief method and "Towards less Blender-y relief"; BlenderGIS (GPL-3); Poly Haven and ambientCG textures (CC0).

## The map's ground from Blender (2026-12-19)

**CANON** (Heewon, 2026-12-19: one Blender-made map instead of the shape-built one; every lens baked, every view). The 3D map's land (Cosmos, World, Ecumene, Samhan) is drawn from Blender meshes: `static/models/map/ground/<lens>-<frame>.glb`, one per lens (Flat, Soft, Mid, High, Hard) and per frame's vertical scale, 20 in all, 0.2–0.4 MB each with Draco, 5 MB together. Only the one in view is fetched.

- **How to rebake.** With the dev server up, open `/map/bake-ground` (`?lens=high` for one lens): the page computes the relief exactly as the map does (`reliefFor` + `morphGeometry`; it needs a canvas, so it runs in the browser) and posts the raw grids to `scripts/.cache/map-ground/`. Then `node scripts/bake-map-ground.mjs` runs `scripts/blender/map-ground.py` on them and writes the glbs and `index.json`.
- **What Blender does.** It builds the mesh with every attribute the ground shader reads (the Pangaea shape for Beginning, both UV sets, sheet points, the land shelf), dissolves flat ground (sea floors, plains) into fewer faces with coasts, rims and the Pangaea folds held as seams, and exports. Dissolve removes vertices and never moves one, so every kept vertex stands exactly where the live field puts it: names, gods, forts and figures still stand on the browser's field and still touch the ground. The meshes are lighter than the browser's own grid (33–57k vertices against 68k).
- **Never stale.** `index.json` keeps the relief key each mesh was baked from; the map uses a mesh only while that key is the key of the field it computes. Change the relief code (or the coast, the DEM, the lens) and the map quietly builds its own mesh until the next bake. Terrain off (a flat field) always uses the live mesh. The rim walls, the sea and the close detail patches are still built live.
- **What the bake does not yet add.** The look is the same as the live mesh by design. Blender's real gain on the land, per the 2026-12-11 finding above, is light: cast shadows and sky occlusion baked into a layer multiplied over the live paint. That is the next step if the land should look more modelled.

## Blender models on the map (2026-12-12)

**CANON** (Heewon, 2026-12-11: "bring elements like that over here to the map as well, as detailed as we can"). The map's signs are now Blender's where a model exists, and the code-built sign stands only until the file arrives (or for good, if it never does).

- **Light copies, not the hall's files.** A hall shows one model alone (40-180k triangles, a picture per material). The map shows dozens at once, each a few hundred pixels at most. `scripts/blender/map-lod.py` takes any baked glb and makes the map's copy: meshes joined, thinned (Decimate), unwrapped once, and the full model's colour baked onto it (Cycles, selected to active), so one mesh, one WebP, one draw call. A ship comes out at about 9k triangles and 230-310 KB against 26-50k and 0.9-1.5 MB. `node scripts/map-lod-jobs.mjs <jobs.json> [ships|sites|tombs] [--only id,id] [--preview dir]` writes the job list, `Blender -b --python scripts/blender/map-lod.py -- --jobs <jobs.json>` runs it; the copies live in `static/models/map/`.
- **Ships** (`RouteShips.svelte`): Baekje, Silla, Goguryeo and Tang sail as their hall models. `--tint '^sail'` keeps the sails as a second mesh baked to grey, so each ship still takes its sender's colour. Yamato has no baked model yet and keeps the code ship.
- **Forts** (`MapForts.svelte`): `scripts/blender/map-fort.py` is a model made for the map, a mountain fort (산성) in place of the toy square castle: about 11k triangles, 570 KB, drawn instanced (one instanced mesh per baked surface). The flag still comes from code, on the model's pole; `FLAG` in MapForts.svelte must match the height the script prints.
- **Tombs** (`MapTombs.svelte`): seen close (64 px across or more) a code tomb gives way to its Blender site. All 39 are baked: 10-20k triangles and 120-430 KB each, 10 MB together, fetched only when on screen and close, two at a time. The sites' mounds are baked raised 1.3 times and the map's code tombs 1.8 times, so the map stretches a site the rest of the way and the swap does not jump.
- **A site's ground is kept only round the tomb.** The wiki's site is a whole park; on the map the land between is the map's. `keepDiscs()` in `map-lod-jobs.mjs` gives the discs a tomb proper stands on (each mound, the stele, a walled precinct, a companion tomb); the ground is laid again as an even grid over those discs and fades out a few metres beyond them. The fade is in the model, as the alpha of a vertex colour (`COLOR_0`), so the map's material needs no shader of its own, only `transparent`. Where a site's own ground stops before the fade does (a walled precinct, a small park), the last few cells fade toward the gap instead, so no site ends in a stepped edge. Standing things are kept where the ground still mostly shows; a pine goes or stays whole (trunk decides, crown follows). Two lessons: Decimate flattens mounds on a big ground mesh (the bake then paints them black), so the ground is re-gridded by ray casting and never decimated; and the triangle budget is shared by the 0.7th power of each surface's size, or a wood of pines starves the stele and the shrine.
- **Landmarks in the miniature cities** (`MapMinis.svelte`, `minis.ts`): a piece with a `glb` takes its Blender copy in place of the code model, fitted to the same height and footing. Cheomseongdae and the Jeongnimsa pagoda have theirs (4k triangles, about 105 KB each, `static/models/map/sites/`).
- **What a god rides** (`CosmosGods.svelte`, 2026-12-14): Haemosu's Five-Dragon Chariot and Bari's Soul Dragon Boat are the vehicle hall's models in light copies (`node scripts/map-lod-jobs.mjs <jobs.json> gods`: 10k triangles, about 420 KB each, `static/models/map/gods/`). The copy is hung on the god's own figure after the figure is measured, so the god's height, name and click box do not change. It is drawn solid, just before the figure, so the god shows behind the breastwork and in front of the car's back.
- **Rule for the next model:** build or bake at full detail for the hall, then run `map-lod.py` for the map; never load a hall file on the map. A sign that must take a colour per instance (sails, flags) is kept as its own mesh (`--tint`) or left in code.
- **Winding matters.** `map-fort.py` winds every face outward by hand. Its blocks have no undersides, and Blender's "recalculate normals" turns some open blocks inside out; the bake then paints them black. Cycles previews hide this (it shades both sides), the browser does not.
- **Two-sided cloth is cut on one diagonal.** A sail or a flag is two sheets in one place, front and back, which `vkit.part_apart` moves 3 mm apart. Built as quads (`grid_surface` twice), Blender cuts the front and the back on opposite diagonals; where the cloth twists (a bellied sail's upper corners, a waving flag) one sheet then stands through the other and the bake paints rows of black blocks there. `sheet()` in `ayuta-ship.py` lays both sides as triangles on the same diagonal, and the blocks are gone. The other ships' battened sails show the same fault as small specks at the batten ends. And `bkit.lathe` always closes its last ring with a disc: an open canopy (a parasol) lathed with it is sealed underneath and bakes dark from below; build it as a sheet of rings instead.

## Tomb sites (second use of the pipeline)

`scripts/blender/tomb-sites.py` bakes a whole site per tomb from `scripts/dump-tombs.mjs`'s spec (the TOMBS shapes), `tomb-textures.py` makes the shared textures with numpy inside Blender (tileable FFT noise, Voronoi, normal maps), and the glbs carry **geometry only**: a mesh per surface, UVs in metres over the tile size, ambient occlusion by ray casting into a vertex colour, Draco. The browser dresses them (`src/lib/stage/build/tombSites.ts`). The tile sizes in the script and the loader must match. A tomb takes about a minute to bake, with previews; `--only id1,id2` for a few, `--quick` to skip export.

## Sites cut into a hillside (2026-12-12)

The first is Gukdong Daehyeol (`/stage?site=suhyeol`). A cave, a crag, an overhang can't be made from the stage's heightfield, and a Blender ground laid over the stage's ground fights it at the seam. The way that works:

- **One slope, two copies.** Near the site the stage's ground is an exact plane (`hill` in `src/lib/stage/build/suhyeol.ts`, its noise faded to nothing within 55 m of the caves). The Blender script (`scripts/blender/suhyeol-cave.py`) uses the same plane. **Keep the two the same**, or the patch's edge floats or sinks.
- **A patch per feature.** The script builds a 90 m square of that slope as a closed solid, shapes the crag and the terrace into it, cuts the hollows out with booleans, voxel-remeshes it, roughens it (big noise, then ledges along the bedding), and lets the relief die away toward the edge. The edge stays exactly on the plane. It deletes what can never show (the walls and the underside) and thins the patch to about 100k triangles.
- **The stage's ground sinks under it** (`Ground.sink`, the hook the Taebek caldera uses). It sinks below the caves' floors, so the cave's inside never meets the stage's ground.
- **Things stand on the patch's own heights.** `--heights` writes the patch's top surface on a 2 m grid into `suhyeol-patches.json`, with the floor, the mouth and the way out. The builder places paths, torches and people with them. The cave floors are flat at the recorded floor height.
- **What gave trouble.** A crag function that never reaches zero away from its knoll leaves a long step (a stray rock band) across the slope. A heightfield flat-topped mesa reads as a table: use a dome and warp its outline with noise. Smooth the remeshed faces, or the rock looks like crumpled paper.
- **No square clearing.** Seen from above, a patch shows as a square if the woods stop at its edge or its soil is lighter than the stage's floor. Let trees and cover run onto the patch's outer soil, at the patch's heights (`scatterTrees` with a Ground whose `height` is the patch sampler), keeping off anything steep; and bake the patch's soil as dark as the stage's own ground colours.

## Working yards on the stage (2026-12-12)

The iron works, the Gaya kiln yard, the Silla post station and the Goguryeo farmstead (`/stage?site=ironworks`, `kiln`, `yeok`, `farmstead`) are each **one yard glb of objects only, no ground** (`scripts/blender/silla-ironworks.py`, `gaya-kiln.py`, `silla-post-station.py`, `goguryeo-farmstead.py`), its origin on the yard's ground. The stage's ground is flat (or, for the kiln, an exact plane at 17°, `plane` in `kiln.ts` = `gz` in the script) inside the yard's box and noise only fades in outside it, so nothing floats. Separate models the yard needs are placed beside it, never copied into it: the Goguryeo house, well and bugyeong, the ox-cart, and `goguryeo-ox.py` (the ox-cart's ox alone: it runs `ox-cart.py` unchanged and keeps only the ox's parts) and `post-horse.glb` (`gaema-horse.py --bare`). Smoke is `smokes()` in `ironworks.ts`: grey balls that rise and swell on a loop. Every yard script's docstring marks RECORD / READING / INVENTION; the post station is almost all invention, because no Silla station has been dug.

## House props: the Daily life row (2026-12-12)

The hearth, the table and the workshop (catalogue sections 3, 4, 5 and 7) are Blender props in `static/models/props/`, manifest `scripts/blender/manifest/props-house.json`, shown in the relic hall's **Daily life** row (`src/lib/stage/build/dailyLife.ts`).
- **No code version.** Each exhibit is a faint box of the model's true bounds until the glb arrives (`prop(id)`); the hall measures and places the box. When a model is rebaked, update its line in `BOUNDS` from the glb (accessor min and max).
- **`housekit.py`** is the shared kit for these props (thrown pots, siru, cauldron, clay, bronze, gilt, lacquer, stone) and **forces Cycles onto the CPU**. With many Blender bakes running at once, Metal renders hang in `Session::wait()` at 0% CPU; the CPU is slower but finishes.
- **What gave trouble.** `edge_mask` and `timber(wear=…)` take a distance in metres: on a thin haft a wear of 0.03 paints the whole thing pale. Keep wear below the part's radius. A baked normal map on small props shows diagonal seams; most props bake colour and AO only. Colour that depends on the normal (a polished face, a patinated back) belongs in two parts, not a normal test in the shader.
- **Who owns what.** The well with its sweep is the stage builder's (`static/models/stages/goguryeo-well.glb`); the row shows it at 1 : 6.

## The models bucket (made 2026-12-11)

- R2 bucket `kingforall-models` (Eastern North America), public dev URL `https://pub-3d25971ceb7b4ec7b2567f7c0768e21f.r2.dev`, CORS GET/HEAD from any origin, max age a day.
- Keys mirror the repo: `static/models/people/lady.glb` is `models/people/lady.glb` in the bucket. `node scripts/r2.mjs models [subfolder]` uploads with `model/gltf-binary` and a day's cache (files keep their names, so not immutable).
- The same R2 keys as the stills bucket upload here; Heewon makes the token, agents never handle it.
- Code loads models through `modelUrl()` (`src/lib/stage/modelUrl.ts`). Unset `VITE_MODELS_BASE` = local `static/models`; set it to the public URL only after the upload. The pilot uses it; the other `/models/` paths move over as each one is uploaded.
- The r2.dev URL is rate-limited; a custom domain is the production step.

## Wiring the baked models into stages and halls (2026-12-12)

Every builder writes a manifest (`scripts/blender/manifest/*.json`) saying which code object its glb stands for. The ways they go in, so the next model needs no guessing:

- **One piece in place of a code group:** `swapGlb(group, path)` (`src/lib/stage/glbSwap.ts`). The code group shows until the file arrives and stays if it never does. Helmets swap inside `helmet()` by the code helmet's name (`HELM_GLB` in `relicHelms.ts`), so the relic hall and the figures that wear them both get the model.
- **A building set down:** `placeGlb(parent, path, x, y, z, { yaw, era })`. Its group is there at once, so the stage's era layers find it.
- **A site's whole ground** (Wolseong, Sabi): `groundGlb(root, codeGround, path, { hides, eras })`. The code ground keeps its sampler (the walk's physics and everything placed on it read it) and is hidden when the glb is in. The stage keeps its own water (its material, and `water()` for wading); the glb's water nodes are hidden. The stage finds era layers once, when it is assembled, so `eras` makes a group per range up front and each dated node of the glb moves into it on arrival. Pieces the glb paints or builds in itself (the crest walk, the stone moat's wall, Gungnamji's island) are built into their own `Builder` and hidden with the ground.
- **A long line or many houses** (Ansi's walls, bastions, thatched houses and storehouses): `glbLine`, `glbHouses` (`src/lib/stage/glbWall.ts`). The code version is cut into square cells and stays as the far version; within a few hundred metres a cell shows the Blender pieces instead, instanced. A site's whole wall at full detail would be millions of triangles, so the near swap is not optional.
- **A hall's inside:** `HallSpec.setting` (a glb from `hall-setting.py`) lays the kit's bays, posts, frieze, swags, floor and ceiling round whatever floor the sort needs (`src/lib/stage/hallSetting.ts`). Only the attire hall has its kit baked so far.
- **Something with no code version** (the ox-cart, the Goguryeo well): an exhibit or a `placeGlb`. In a hall, give the group an unseen box of the model's size, because the hall measures the piece when it builds and the glb comes later.
