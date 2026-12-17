---
title: Stage plates for stills
korean: 무대를 밑그림으로
eyebrow: The 3D room is the block-out; the still is painted over it
order: 8
---

**CANON** (Heewon, 2026-12-14). A still of a place that exists on the 3D stage takes that model as its room, the way a webtoon artist blocks a street in SketchUp and paints the people over it.

## What a plate is

On `/stage`, frame the camera and press **Save background plate** (the architecture icon beside Save still). The file is `plate-{site}-{view}.png`, 2:1.

It is the empty set: the crowd and any myth figures are gone, boats stay, labels are not in the picture. The look is **Plate** (배경판): flat colour, a hard ink edge, no bloom, no grain, no vignette. That look is also in the Look menu, so the frame can be checked before saving.

The plate is a construction drawing. It is not the finished still.

## How a still uses it

1. **Paint over it.** Attach the plate as the location ref. The people are painted in the house style in front of it. The architecture is redrawn in that same line, keeping the plate’s roofs, walls, ground and perspective. Do not paste the 3D render into the chronicle, and do not ask the generator to copy its shading.
2. **One room, several cameras.** A sequence starts from one plate, then closer views of the same model. The named cameras on the site are the cuts. The building does not get reinvented between frames.
3. **Leave the render only when the people are not the picture.** A wide where the figures are small, or a culture scene whose subject is the yard, may keep a Plate (or Ink) capture as the background and put painted figures in front. A face, a duel, or anything skin-forward is painted. The stage’s little crowd is not a likeness.

Halls of objects (crowns, dress, swords, the museum) are catalogs. They are not backgrounds.

A place that also has a painted board (`pl_*.png`, `rm_*.png`) keeps that board until a plate of the same place replaces it. The plate wins where the two disagree about a roof or a gate, because the stage is the room we can walk.

## Where it is

- The look: `plate` in `src/lib/stage/post.ts`.
- The shot: `capture(width, { plate: true })` in `GroundsScene.svelte`. People and myth hide for that one frame and come back.
- The button: `/stage`, beside Save still.
