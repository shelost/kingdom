# Remaking King for All's 3D in Blender: the common brief

You are one of four builders working at once, each in its own cloud session on a fresh clone of
github.com/shelost/kingdom (branch main). You run on Linux, not the author's Mac.

The project is "King for All 삼한왕검", a mythology for Korea set in the Three Kingdoms (read AGENTS.md
first, then docs/brain/index.md and docs/brain/art/blender-pipeline.md). Most of its 3D is built in code
out of boxes and cylinders (src/lib/stage/build/*.ts). The author compared four pieces modelled in Blender
against their code versions (the /stage/pilot page) and judged the Blender ones much better.
The author now wants **all the 3D stages and objects remade in Blender**, with priority on:
1. **Historical accuracy.** Model from the real record: excavated objects, tomb murals, surviving buildings and
   foundations. Check static/research/ (indexed in src/lib/data/research-images.json),
   the entry's own file (node scripts/wiki-notes.mjs <id>), worlds/king-for-all/look/canon.json, docs/brain/, and the web (WebSearch; museum and encyclopedia pages:
   National Museum of Korea, Gyeongju and Gongju National Museums, encykorea.aks.ac.kr, Cultural Heritage
   Administration). Mark every model's docstring RECORD / READING / INVENTION as the existing scripts do.
2. **Accurate physically based materials and textures**: real metal vs dielectric, plausible roughness,
   real surface (dressed stone joints, wood grain, tile glaze, gilt wear, lacquer, iron), all baked.
3. **Performance not much worse than today.** Budgets per model: relic or prop ≤ 40k triangles and ≤ 1.5 MB;
   vehicle ≤ 60k and ≤ 2 MB; a building ≤ 150k and ≤ 3 MB. Textures 1024–2048 WebP. Draco on.
   Repeated pieces (tiles, columns of one kind) are better as one mesh than many objects.

## How the pipeline works (read these files)
- **First, install Blender 5.3 for Linux** (official tarball from download.blender.org/release/, x64, into ~/blender;
  run it with `~/blender/blender -b ...`; you may need `apt-get install -y libxi6 libxkbcommon0 libsm6 libgl1 libxrender1`
  or similar for headless). This is the one program you may install. If no 5.3 build exists, use the newest 5.x and say so.
- Headless: `~/blender/blender -b --python scripts/blender/<x>.py -- <out.glb> [--preview <png>] [--quick]`.
- `scripts/blender/bkit.py`: geometry gathered per material (part/box/cyl/lathe/sweep/extrude_profile/grid_surface),
  procedural Cycles materials (make/noise/ramp/edge_mask/height_grime), then `finish()` bevels, UV-unwraps,
  bakes colour × ambient occlusion per material, and exports Draco glTF with WebP textures.
  `--quick` skips the bake and renders three preview angles fast: use it to iterate on shape.
- Worked examples: scripts/blender/goguryeo-hall.py, ansi-gate.py, goguryeo-ship.py, muryeong-sword.py.
- A full bake takes minutes . Run Blender in the
  background for full bakes; run only one Blender process of your own at a time.
- LOOK at every preview PNG you render (Read it) and fix what is wrong before baking. Compare against the
  code version and the historical references. Iterate until it is clearly better than the code version.

## Rules
- Write only your own files: `scripts/blender/<id>.py`, `static/models/<category>/<id>.glb`, your manifest
  `scripts/blender/manifest/<category>.json`, and a few small preview JPEGs (≤ 300 KB each) under
  `scripts/blender/previews/<category>/`. Do NOT edit anything under src/, the pilot page, other builders'
  files, AGENTS.md, or the brain. The lead session (on the author's Mac) integrates.
- **Git:** work on a branch named `blender-<category>`. Commit as you finish each model (so nothing is lost if you
  stop), push the branch, and open one pull request to main titled "Blender <category>: ..." with your report and
  the preview list in its description. When the task is done, merge that PR into main on GitHub yourself (a normal merge; the author's standing rule), never force-push.
- Only builder 1 may edit `scripts/blender/bkit.py`, and only by adding backward-compatible options.
- Besides Blender, do not download or install add-ons or programs. You may view reference pictures from museum,
  Wikimedia or encyclopedia pages to understand an object; keep any you fetch under /tmp/refs/ and never commit them.
- Scratch files and full-size previews go under /tmp/<your-category>/.
- Keep names, dates and facts consistent with src/lib/people.ts and the brain. The style canon is
  .cursor/rules/*.mdc (especially worldbuilding.mdc and chronicle-image-style.mdc).

## The manifest you deliver
`scripts/blender/manifest/<category>.json`, a JSON array, one entry per model you finished:
{ "id", "title", "glb": "/models/<category>/<id>.glb", "script", "triangles", "kb",
  "code": { "import": "<module under $lib/... and the function>", "call": "<the TypeScript expression that
  builds the code version today, exactly as the stage or hall calls it>" },
  "where": "<which stage or hall shows it, the file and the spot, and how the glb should replace it:
  position, rotation, scale, which code object it stands in for>",
  "up": "glTF is Y-up; say how the model is oriented and where its origin sits",
  "camera": { "both": [x,y,z], "target": [x,y,z] } (a good view of the model alone, in metres, origin-centred),
  "record": "...", "reading": "...", "invention": "...",
  "preview": "scripts/blender/previews/<category>/<id>.jpg" }

## Drafts already on main
An earlier run of these builders on the author's Mac was cut off. Its unchecked drafts are committed on main
(scripts/blender/*.py and some glbs, see below for yours). Read them, judge them, keep what is good, fix what is
not, and finish them; you need not start over.

## Report back
Finish with a short report (in the PR description too): the models done (with sizes and triangle counts), the preview paths, what is
still weak, and what you would do next. Do the most iconic, most-seen pieces first; it is fine not to finish
everything in your category: quality over count.
