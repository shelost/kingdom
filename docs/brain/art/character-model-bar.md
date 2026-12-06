---
title: The bar for 3D characters
korean: 3D 인물의 기준
eyebrow: Pixar and GTA level, style judged against the sculpt
order: 2
---

**CANON** (Heewon, 2026-12-05, about Hallakgungi). Characters are to be modelled and rigged at "Pixar and GTA level". The body, the clothes and the items are **separate meshes**, with proper textures and a real rig, because each figure will be reused in many animations, helpers and infographic screens.

## Style first

Heewon called a build with clothes shrink-wrapped onto the sculpt "a disaster", and likes the sculpt's own style best. He prefers a rougher model with the right look (the layered "white underwear" sculpt) over a clean one that looks wrong.

- **Judge any candidate against the original sculpt, side by side.**
- **Keep earlier versions visible on the stage** rather than replacing them.
- **Do not present a procedural build as meeting the bar.** Say what it is.
- When showing work on a figure, show the figure: a few shots of the latest state (front, three-quarter, profile, full figure), not a text report that says it looks better.

## Where the pipeline stands

As of 2026-12-05, code-built garments (`scripts/blender/tailor-human.py`) give clean deformation but not the sculpt's look. The route to both is an A-pose, basket-free regeneration in the image-to-3D tool plus its auto-rigging, which needs Heewon's own account. Stills have the same limit: see [Painting stills from a session](../working/painting-stills.md).

## The base body

Heewon is willing to build on an open or CC0 base human. Looked at on 2026-12-06:

- **MakeHuman, through MPFB in Blender** (CC0 body and core assets; installed on this machine). One mesh for every person, shaped by parameters (sex, age, build, face), about 14,000 vertices, real hands, eyes, teeth and expression shapes, and a game skeleton with the same bone names the hall of dress already uses. A trial showed the hall's costumes cut onto it with almost no change (`loadBodies('/models/mh-trial/')`; the bodies are made by a Blender script, not downloaded). It has no skin painting without its CC0 skin pack, which is a download.
- **Quaternius Universal Base Characters** (CC0): what the hall of dress stands on now. Light, but drawn as a comic-book hero, with no face rig.
- **Blender Studio human base meshes** (CC0): good sculpting bases, no rig.
- **MetaHuman**: the highest quality and free to use outside Unreal since 2025, but heavy, with no Blender route of its own, and it needs Heewon's Epic account.
- **Ready Player Me** closed in January 2026. **Character Creator** is Windows only. **Mixamo** rigs cannot be passed on.

The style rule above still decides: a better base is only better if the figure keeps the sculpt's look.

## Every figure is an icon

The figure must also be recognisable from far away by its clothes alone (see [Every wardrobe readable from far away](../dress/iconic-wardrobes.md)).
