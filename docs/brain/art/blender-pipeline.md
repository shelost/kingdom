---
title: Buildings modelled in Blender, rendered on the web
korean: 블렌더로 짓고 웹에서 그리기
eyebrow: The pilot hall, why it exists, and how a building goes from a Blender script to the stage
order: 3
---

**Why.** On 2026-12-11 Heewon asked why our 3D looks simple and cartoonish beside an offline Blender render (Sutro Baths, made by another model). The answer we reached together: most of our scenes build their models in code out of boxes, cylinders and cones (128 source files did on that day, against 4 that load a glTF). Threlte can render far more than that; what limits the look is how the models are made. **The split** we are trying: Blender makes the models (real shapes, bevels, curved roofs, texture), bakes the costly shading into textures, and exports a glTF; Threlte only renders and keeps the interaction.

**What cannot come across.** An offline render spends seconds to minutes a frame on path tracing. A live scene in a phone browser has about 16 ms. Baking closes much of that gap for buildings (soft occlusion in every crevice, worn edges, grime), not all of it: no true reflections or bounce light that moves with the sun.

## The pilot (2026-12-11)

- **Page:** `/stage/pilot`, the main hall of Anhak palace twice at the same size: left the hall `hall(...)` builds in code for `pyongyang.ts`, right the Blender one.
- **Script:** `scripts/blender/goguryeo-hall.py`, run headless:
  `/Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/goguryeo-hall.py -- static/models/buildings/goguryeo-hall.glb [--preview <png>] [--quick]`.
  `--quick` skips the bake and only renders three preview angles, for checking shape fast.
- **Output:** `static/models/buildings/goguryeo-hall.glb`, textures inside as WebP.
- **Bake:** each material's procedural colour (noise, grain, stains, worn edges) is baked to a picture and multiplied by baked ambient occlusion. The web material is then one texture and a roughness value. The first Cycles run on a machine compiles the Metal kernels and takes minutes.

## Record, reading, invention in the pilot

- **RECORD:** Anhak palace's halls stood on stone platforms; red-brown tiles, lotus roof-end tiles and a chimi about 2.1 m tall were dug up there. Goguryeo tomb murals (Ssangyeongchong, Anak no. 3) draw red columns, bracket sets of one step, and inverted-V struts (人字形 화반) between columns. The pilot shows all of these.
- **READING:** the rise of the eave corners and the fanned corner rafters follow later Korean practice; for Goguryeo they are a reading.
- **INVENTION:** the hall's exact proportions (taken from the code-built hall), the green-blue paint on the brackets, the ringed rafter ends, the 띠살 lattice doors.

## Open questions

- Whether this look or the painted house style wins for buildings (see [[painted-look-after-rodin]]). Baked textures can be painted instead of realistic; that is a choice still to make.
- File size: the pilot is one hall. A site of hundreds needs cheap far versions and the detailed model only up close.
