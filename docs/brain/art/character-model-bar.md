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

- **The plain MakeHuman head and body are sound.** What wrecked the face was stacking many targets at strength and scaling the head by different amounts on different axes. Touch the targets lightly and scale evenly. Larger eyes come from MakeHuman's own eye-size shape and, past that, from growing the whole eye evenly about the eyeball (ball, lids and lashes together, the same in every direction; see the drawn faces below), never from scaling the sockets or the head on one axis.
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
- **Faces are drawn, not likenesses** (Heewon, 2026-12-06, twice: first that the faces should look "more like the hallakgungi style larger eyes more defined anime style features", then, of the first try, "too uncanny valley. i want it to be sort of anime webtoon style with pixar disney influences", "while keeping the fundamental model"). INVENTION: the look is ours, no record of any face. The first try failed for one reason worth keeping: drawn lines laid over a realistic head. A true-to-life nose, lips and sockets under the hall's light, with hard brows and a lip line painted on top and real eyeballs showing white all round a small iris, reads as a likeness gone wrong. A drawn face needs the head itself made simple, and it is made in three layers, all needed. *Shape*, in `make-hall-human.py` (`FACE`): nineteen of MakeHuman's own face measures, none a scale of the head: a younger head (`head-age-decr` 0.5: more skull over a smaller face), a short narrow chin, a small nose and mouth, thinner lips, eyes larger, more open and lifted at the outer corner. Only the size of the eyes is carried past MakeHuman's limit (a shape key stops at 1 unless its slider is widened). *Simplifying*, in the loader (`drawnRaw` in `attireBody.ts`, `softenFace` in `bodyFace.ts`): the front of the head is blurred as a field of depths, the face is moved 0.7 of the way to that smooth surface and takes 0.92 of its normals (the lids keep their place but are lit as the smooth surface, so no bag or socket shows), and then everything about each eye, ball, lids and lashes, is grown about the ball's middle by one measure in every direction (`EYE_GROW`: 1.28 the man, 1.32 the woman, 1.3 and 1.34 the children), the growth dying away into cheek and brow. This is the trick of anime models in games (face normals taken from a simple surface) done at load, so any MakeHuman body gets it without tuning. *Paint*, in `bodyFace.ts`: the head is measured from straight ahead (the opening of each eye, the nose, the line where the lips meet), and one stroke of brow, a heavy upper lash line with its flick, the lid fold, a mouth of one line with a wash of colour, a small shadow under the nose and blush are drawn in that view on a second skin over the front of the head, so they ride the skin in any pose and at any height. The eyes are pictures on the eyeballs: a large dark iris, a little high in the opening so the upper lid cuts it, glowing along its lower edge, one round catchlight; their material is lit half by itself, since a modelled ball in a socket goes grey in its own shade and that is the stare of a doll. The dressed figures of the hall of dress wear the same faces (`bodyPosed` with `face: true`), brows in the colour of the hair (pale hair a shade greyer, or white brows vanish); the paint is a separate mesh added after the figure is fused, drawn after the solid things and before veils, so gauze still falls over it. Only the comic-pack bodies keep a blank mannequin's face. What it is not: the skin is lit like the hall, not cel-shaded as the Hallakgungi sculpt is (`cel.ts`); every man has one face and every woman one, with no character's own features yet; the hair is still the hall's simple cap; nothing moves. It is a stylized MakeHuman head, below the sculpt of Hallakgungi in style.
- **Build is MakeHuman's, never girths of ours** (Heewon, 2026-12-06, yes to "Replace the hall's own builds (heroic, stout, elder) with MakeHuman's weight and muscle"). CANON for the builder. `make-hall-human.py` makes the man and the woman again as `heroic`, `large`, `stout`, `slight`, `elder`, `youth` (and the woman `curvy`) with MakeHuman's own muscle, weight and age (`BUILDS` in the script holds the numbers), and keeps each in the file as one shape key with that body's joints and stature. The loader (`rawAt(base, t, build)`) adds the build's shape to the height blend and uses no girth of ours on top. Three things the next agent would otherwise have to find: MakeHuman's heaviest body is solid, not round, so `stout` and `large` are carried past it (`carry` 1.7 and 1.3: MakeHuman's own change from the plain body, applied further in the same direction); each build is held at the middle height only, so on another height its change is scaled with the body's stature, close to MakeHuman's own body at that height and build but not exactly it (the exact one would need three shapes a build); and the shape keys carry points only, the loader working out normals again for any blended body (`normalsOf`), which keeps the two grown files near 2.1 and 2.6 MB. Youth and elder stand shorter in MakeHuman (1.45 m and 1.61 m for the man), and a figure's place between shortest and tallest is counted from its build's own stature. The old girth tables (`BUILDS` in `attireBody.ts`) remain only for what has no baked shape: a man asked for the full figure, a grown body standing in for a child, the Quaternius pack (`HERO_BUILDS`, which undo a comic-book hero and must not be used on MakeHuman). The children have no builds.
- **Still to do:** Poses are held still: nothing in the halls moves on this skeleton yet. Faces are one to a kind of body: a character's own features (Gesomun's scowl, an elder's lines) are not drawn yet.

## Every figure is an icon

The figure must also be recognisable from far away by its clothes alone (see [Every wardrobe readable from far away](../dress/iconic-wardrobes.md)).
