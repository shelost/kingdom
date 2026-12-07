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

## What has been tried (Hallakgungi, 2026-12-04 to 12-06)

Read this before building a figure. Each attempt is still on the stage at `/stage?site=hallakgungi` or in the scripts under `scripts/blender/`.

| Attempt | What it was | How it failed |
|---|---|---|
| Coded figure | The comic-pack man warped to a boy, hanbok cut in code, a painted face | A mannequin, not a character |
| MakeHuman boy, restyled | About 35 face targets pushed hard, the head scaled unevenly, the eye sockets enlarged 30% | "Face and jawline completely deformed": egg head, crowded features |
| The sculpt, rigged whole | Heewon's image-to-3D sculpt, 22 bones, automatic weights | The best look, but the robe is fused to the body: an arm raised tears it, a kneel turns it to spikes; eyes sculpted shut, no fingers |
| The sculpt cut into layers | The shell cut by colour into robe, trousers, boots, over a MakeHuman body in white underwear | Keeps the look; torn wherever the basket or the arms hid the cloth |
| Clothes shrink-wrapped onto MakeHuman | The body's own surface cast outward onto the sculpt | "A disaster": lumpy cloth, a bulky figure |
| Tailored | Each garment a clean grid round the A-posed MakeHuman body, weights from the body under it | Deforms cleanly in every move; flat cloth, stockier than the sculpt, below it in style |

What that leaves as rules:

- **The plain MakeHuman head and body are sound.** What wrecked the face was stacking many targets at strength and scaling the head by different amounts on different axes. Touch the targets lightly and scale evenly. Larger eyes come from MakeHuman's own eye-size shape (see the drawn face below), never from scaling the sockets or the head.
- **Hair, headband and every layer of dress are separate items on top of the body** (Heewon, twice). Never one fused mesh, and never cloth made by pushing the body's skin outward.
- **A garment takes its weights from the body under it**, and an inner layer copies the outer layer's weights where they overlap, or the two part at the knee.
- **Ease makes or breaks the silhouette.** The tailored build looked stocky because of two centimetres of ease, not because of the body.
- **A scan or an image-to-3D model of a dressed figure is always one shell** with nothing under the cloth. It can be a guide to the look, not a source of garments.
- **Tools looked at and set aside:** Mixamo (rigs cannot be passed on), AccuRIG and Character Creator (Windows only; licence unclear for a web app), UniRig (needs an NVIDIA card), Hunyuan3D (its licence excludes South Korea), Ready Player Me (closed). Tripo and Rodin rig and split models on Heewon's own accounts; neither gives a body under the clothes.
- **Clips:** Quaternius's Universal Animation Library (CC0) retargets onto the MakeHuman game skeleton (`src/lib/stage/character/sculptClips.ts`).

## The base body

Heewon is willing to build on an open or CC0 base human. Looked at on 2026-12-06:

- **MakeHuman, through MPFB in Blender** (CC0 body and core assets; installed on this machine). One mesh for every person, shaped by parameters (sex, age, build, face), about 14,000 vertices, real hands, eyes, teeth and expression shapes, and a game skeleton with the same bone names the hall of dress already uses. **The hall of dress stands on it since 2026-12-06** (`static/models/mh/`, made by `scripts/blender/make-hall-human.py`, not downloaded). It has no skin painting without its CC0 skin pack, which is a download, so the hall paints one even tone and linen underclothes itself.
- **Quaternius Universal Base Characters** (CC0): what the hall of dress stood on before. Light, but drawn as a comic-book hero, with no face rig. Still loads with `loadBodies('/models/ubc/')`, and its build tables are kept beside the new ones.
- **Blender Studio human base meshes** (CC0): good sculpting bases, no rig.
- **MetaHuman**: the highest quality and free to use outside Unreal since 2025, but heavy, with no Blender route of its own, and it needs Heewon's Epic account.
- **Ready Player Me** closed in January 2026. **Character Creator** is Windows only. **Mixamo** rigs cannot be passed on.

The style rule above still decides: a better base is only better if the figure keeps the sculpt's look.

What the move to MakeHuman settled, so the next agent does not have to find it again (CANON for the hall's builder, `attireBody.ts`):

- **The body is set back so the skull sits where the hats are.** Every hat, crown, helmet and headband in the hall is placed for a head whose middle is at z -0.005. MakeHuman's head stands about 5 cm further forward, so the whole body is moved back to meet the hats, not the hats moved to the body.
- **The head is MakeHuman's own size, and what is worn on it is sized to the head** (Heewon, 2026-12-06: height must be "real makehuman adjustments not just linear scaling"). The hats were cut for a head 16.6 cm wide and the head was once shrunk to 0.9 to meet them. Now the head is left alone and every cap, crown, helmet, headband and knot of hair goes on in one group scaled by `BodyShape.headK` from the crown down: the head's width where a band goes round it, against the width the hats were made for. A child's head is about 1.3 of that against its body, a 2 m man's about 1.0. Never scale a head on one axis: that is what deformed Hallakgungi's face.
- **Height is MakeHuman's, never a scaled copy** (CANON). `static/models/mh/` holds four bodies: man, woman, boy, girl. Each file carries MakeHuman's shortest and tallest of the same body as two shape keys and the joints of all three skeletons. MakeHuman's height measure is linear between shortest, middle and tallest, so the loader blends mesh and joints to the figure's height (`rawAt`), brings that body to 1.72 m to cut the clothes, and the finished figure is set to its true height: the body that results is MakeHuman's at that height. Statures in metres (shortest / middle / tallest): man 1.28 / 1.63 / 2.33, woman 1.15 / 1.50 / 2.21, boy 0.97 / 1.32 / 1.89, girl 0.87 / 1.23 / 1.79. Past either end there is no more of the measure and the figure is only made larger (Mujangsung at 2.5 m).
- **A child stands on the boy's or the girl's body** (MakeHuman age ten), with no build of ours on top. `build: 'child'` picks it. Hallakgungi at 1.26 m and Kim Alji at 1.02 m are the two in the hall; Alji is the ten-year-old's body near its shortest, since MakeHuman's younger ages were not made.
- **The whole skeleton poses, not only the arms.** `BodyPose.turns` turns any of the 53 bones in order by angles in the model's space, and the baked body is stood back on the floor. The hall of bodies (`/stage?site=bodies`, `bodyHall.ts`) shows the four bodies bare, at their heights, in eight poses and in our builds; look there before changing the body code.
- **The bare bodies have a drawn face** (Heewon, 2026-12-06: the faces in the hall of bodies should look "more like the hallakgungi style larger eyes more defined anime style features"). INVENTION: the look is the chronicle's, no record of any face. It is made in two layers, and both are needed. *Shape*, in `make-hall-human.py` (`FACE`): sixteen of MakeHuman's own face measures, all at or under their full strength but one, and none a scale of the head: eyes larger, more open and lifted at the outer corner, the bags under them filled, a smaller nose and mouth, thinner lips with the corners just raised, a narrower chin, an oval head. The one carried past MakeHuman's limit is the size of the eyes (1.5 for the man and the children, 2 for the woman; at 1 the eye is only a fifth larger than life and still reads as a real eye). A shape key stops at 1 unless its slider is widened, which is why three earlier tries at 1.35 and 2 changed nothing. *Paint*, in `bodyFace.ts`: the head is measured from straight ahead as a field of depths (the opening of each eye, the nose, the line where the lips meet), and brows, the upper lash line with its flick, the lid fold, lips, blush and the irises are drawn in that view and laid on a second skin over the front of the head, so they ride the skin in any pose and at any height. Nothing is placed by a table of numbers; a new body gets its paint without tuning. The eyeballs take a painted iris the same way. What it is not: it is lit like the hall, not cel-shaded, it has no hair, and it does not move; it is a painted MakeHuman head, below the sculpt of Hallakgungi in style. The dressed figures keep their blank mannequin faces.
- **Build is MakeHuman's, never girths of ours** (Heewon, 2026-12-06, yes to "Replace the hall's own builds (heroic, stout, elder) with MakeHuman's weight and muscle"). CANON for the builder. `make-hall-human.py` makes the man and the woman again as `heroic`, `large`, `stout`, `slight`, `elder`, `youth` (and the woman `curvy`) with MakeHuman's own muscle, weight and age (`BUILDS` in the script holds the numbers), and keeps each in the file as one shape key with that body's joints and stature. The loader (`rawAt(base, t, build)`) adds the build's shape to the height blend and uses no girth of ours on top. Three things the next agent would otherwise have to find: MakeHuman's heaviest body is solid, not round, so `stout` and `large` are carried past it (`carry` 1.7 and 1.3: MakeHuman's own change from the plain body, applied further in the same direction); each build is held at the middle height only, so on another height its change is scaled with the body's stature, close to MakeHuman's own body at that height and build but not exactly it (the exact one would need three shapes a build); and the shape keys carry points only, the loader working out normals again for any blended body (`normalsOf`), which keeps the two grown files near 2.1 and 2.6 MB. Youth and elder stand shorter in MakeHuman (1.45 m and 1.61 m for the man), and a figure's place between shortest and tallest is counted from its build's own stature. The old girth tables (`BUILDS` in `attireBody.ts`) remain only for what has no baked shape: a man asked for the full figure, a grown body standing in for a child, the Quaternius pack (`HERO_BUILDS`, which undo a comic-book hero and must not be used on MakeHuman). The children have no builds.
- **Still to do:** Poses are held still: nothing in the halls moves on this skeleton yet. The faces of the dressed figures are blank on purpose (mannequins).

## Every figure is an icon

The figure must also be recognisable from far away by its clothes alone (see [Every wardrobe readable from far away](../dress/iconic-wardrobes.md)).
