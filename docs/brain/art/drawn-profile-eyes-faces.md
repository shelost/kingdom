---
title: The drawn profile, cuts of eye and face
korean: 옆얼굴, 눈매, 얼굴형
eyebrow: How a hall figure's face is cut from the side, and how one face is told from the next
order: 8
---

**CANON** (Heewon, 2026-12-07, of the faces after [the concept art](character-model-bar.md)): "the default side profile still needs work, still too uncanny valley, look at the rodin model side profile for reference, also the attached goku and midoriya faces for slight but not too much inspiration. the other tribes faces also need to be more distint, persians with much larger noses (visible from the front too via the strokes), deeper eye sockets, double eyelids, etc. currently they just like the same as everyone else. add a few generic different eye and face types, starting with the hallakgungi fox style eyes (flatter bottom and more curved top edge). we need pixar level style friendly animated anime webtoon style images." And the same day: "include westerners / europeans. for persians and europeans exaggerate the nose and face 장두형 a bit more while remaining sensible. suggest others from the sui tang tribute envoy paintings". And, of a Persian seen from behind the shoulder on the hall page: "add Turks, who look somewhere between korean and european with slightly larger noses etc. remember this is the gokturks who lived in mongolia, not modern turks. also southeast asians. basically one for each member of the ten tribes except the chinese koreans and japanese basically look the same. make the westerners slightly more pink. also fix the side profiles in the images above".

Everything here is **INVENTION**: a drawing's shorthand, and no record of any face.

## The profile is cut, not kept

**What failed:** the face was melted smooth and the modelled nose alone was kept. From the side that left a flat mask: a lumpy nose that inked itself into blots, no lips, a weak chin, and eyes so enlarged that they stood on the head's outline in front of the nose's bridge.

**Rule:** melt the whole face, the nose with it, and then cut a drawing's profile into it (`Cut`, `CUTS`, `drawnRaw` in `src/lib/stage/build/attireBody.ts`):

- **The nose is a wedge**: one ridge from between the eyes out to a point, two flat sides, a short plane back under the tip. The Korean one is small, scooped and a little upturned.
- **A little of the lips and the chin** is put back on the face's middle line, so the outline reads nose, lips, chin.
- **The eyes are set back as they are grown.** Growing an eye about its middle pushes it out of the head; it is moved back by all it grew forward and a little more. The bridge between the eyes stays.
- **The outline inks the whole nose and the middle line of the lips.** Only the corners of the mouth, the underside of the nose off its ridge, and what is inside the mouth and nostrils are left out. On a high-nosed face the socket walls and the fold from nose to mouth are left out too, and never the nose: left out, a Persian's nose had no edge at all from behind the shoulder.
- **The ridge begins above the eyes**, at the brow. Begun at the eyes' level, the far brow showed over it from the side.
- **Nothing about an eye is painted near the face's middle line** (`off` in `paintFace`): paint laid from the front is smeared across a steep nose and shows from the side as a patch. A socket's shade is one small crescent between lid and brow, and a brow that stands clear of its eye is a separate bar, so no skin shows as a hole between them.

Lengths in a `Cut` are in the distance between the eyes, so the cut holds at any height.

## Cuts of eye

`EyeType` in `bodyFace.ts`: **fox** (Hallakgungi's: long and narrow, the lower edge nearly straight, the upper an arch, the outer corner lifted), **round**, **sleepy**, **hawk**. A figure takes one with `eyeCut` on its outfit (`eyes` on a bare body). Hallakgungi has the fox's.

**How:** a cut is the plain eye with its lids set otherwise. Each lid is turned about the eyeball's middle, toward the eye's level or away, and the opening is rolled so the outer corner lifts or drops. Turned so, the lids stay on the ball; the paint rides them, and the iris is fitted to what shows. Add a cut as one line of three numbers (`EYE_TYPES`).

## Cuts of face

`FaceType` in `attireBody.ts`: **round**, **long**, **square**, **sharp**: the head's outline from the front. Each is MakeHuman's own shape of the head and chin (`FACE_TYPES` in `scripts/blender/make-hall-human.py`), kept in the man's and the woman's file as a shape that moves the head alone, and never a scale of the whole head on one axis. A figure takes one with `face` on its outfit. The face's paint is measured on the head of that cut.

## Other peoples must be told at a glance

See [Builds, skins and other peoples](bodies-builds-skins-peoples.md) for who they are and why. Their faces:

- **Persian**: a large hooked nose whose tip hangs, eyes set deep under a brow that stands clear of them, a fold in the lid, and a long head (장두형).
- **Westerner**: the long head again, a long straight nose standing high from the brow, deep-set eyes, a brown brow and a grey-blue eye.
- **Indian**: a straight full nose of middle height, a fuller lip, the eye lined all round.
- **Arab**: between the Persian and the Indian: a high curved nose, less hung; deep-set, lined eyes with a fold.
- **Turk** (Göktürk): between a Korean and a Westerner: a nose a little larger and straighter, a heavier brow sitting on the eye, a single lid.
- **Tibetan**: a nose of middle height, the Korean eye, a ruddy sun-dark skin.
- **Southern Seas**: a low broad nose, a full lip, a fold in the lid, a brown skin.

**Rule:** a high nose shows from the front as a drawing shows it: the shaded plane of its far side, a thin line down that side from the brow, the wing's curve, the line under the tip and the other nostril. The line down a steep side is drawn thin, because it is as wide again seen from beside. A deep socket is one flat shade under the brow.

**Nose and long head are carried a little past life for the Persian and the Westerner** (Heewon's word, above), and no further: the long head is in the back of the skull and the cut of the face, MakeHuman's own measures.

## More peoples, from the envoy paintings

**RECORD**: three pictures show foreign envoys of these centuries. The *Gathering of Kings* (王會圖), a scroll credited to Yan Liben and going back to a Liang painting of tribute envoys; what survives of its entries includes the Hephthalites (滑), Persia, Baekje, Kucha, Wa, Goguryeo, Silla and Dangchang. The mural of guest envoys in the tomb of the Tang prince Li Xian (706), whose three envoys scholars generally read as an Eastern Roman, a man of Silla in a feathered cap, and a man of a north-eastern people. And the Afrasiab mural at Samarkand, where two men in feathered caps with ring-pommel swords are read as envoys from Korea among Sogdians, Turks and Chinese.

Built since, at Heewon's word: the **Turks** and the **Tibetans**; the **Wa** share the Samhan face. Still suggested, in the order the story needs them (none is built; each would be a blend of the three shapes and a cut of ours): **Malgal** (Mohe), who fight beside Goguryeo; **Sogdians**, the merchants of the Silk Road; **Kucha and Khotan**, the oasis kingdoms the Buddha's teaching came through; and the **Hephthalites**. None of these is one of the story's ten peoples, so each needs the author's word first. The scrolls were not looked at for this note, only writing about them: open them before drawing any of these.

## What it is not

A procedural cel face on a MakeHuman head. It has a readable profile and several faces now; it does not have the hand of the concept art or the sculpt of the Rodin Hallakgungi, and must not be presented as meeting [the bar for characters](character-model-bar.md). Hair, beards and a character's own features are still not drawn; the peoples have one man and one woman each and no children, and four of the seven are blends of the other three with a nose and a drawing of their own.
