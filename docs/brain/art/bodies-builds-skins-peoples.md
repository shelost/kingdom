---
title: Builds, skins and other peoples
korean: 체형, 피부, 민족
eyebrow: What bodies the halls can stand a figure on, and what is ours in them
order: 7
---

**CANON** (Heewon, 2026-12-06): "also add models for different ethnicities, mainly indian persian. different korean skin tones from dark to average to light. also different body types and levels of fitness. current is average skinny fit (with pecs) very fit, large etc. same with women skinny curvy mom build etc."

All of it is **INVENTION** on a present-day model (MakeHuman, CC0). No record says how built, how tall or what colour the people of the Three Kingdoms were. The hall of bodies (`/stage?site=bodies`) shows every one bare; any figure in the hall of dress can take them through `build`, `skin` and `people` on its outfit.

## Builds

| Build | Man | Woman | How it is made |
|---|---|---|---|
| `slight` (skinny) | yes | yes | MakeHuman's own shape: low weight, low muscle |
| `average` | yes | yes | the body as made |
| `fit` | yes | yes | six tenths of the way to `heroic` |
| `heroic` (very fit) | yes | yes | MakeHuman's own shape: muscle near its most |
| `mighty` | yes | (not shown) | `heroic` carried half as far again |
| `curvy` | | yes | MakeHuman's own shape: breast measure 0.85, ideal proportions |
| `mother` | | yes | MakeHuman's own shape: about forty, heavier and softer, the breast fuller and lower |
| `soft` | yes | yes | four tenths of the way to `stout` |
| `large`, `stout` | yes | yes | MakeHuman's heaviest, carried past it |
| `elder`, `youth` | yes | yes | MakeHuman's age |

**Rule:** a build is always MakeHuman's own change of the whole body, never girths let out by hand. MakeHuman's muscle and weight are straight blends between its least, middle and most, so a build between two of its shapes needs no new shape in the file: the loader goes part of the way (`BLENDS` in `src/lib/stage/build/attireBody.ts`). A shape of its own is added to `scripts/blender/make-hall-human.py` (`BUILDS`) only when the measures differ in kind, as the mother's does (age, firmness, proportion). Each shape costs about 180 KB in a body file every hall loads.

**Why muscle is shaded:** the skin is a flat cel, and from the front a fit man and a heroic one were the same silhouette. The trunk now takes a second shade where a drawing would put one: under a surface that faces down, and in the hollows between muscles, found by smoothing the trunk and marking where the skin lies under the smoothed one (`hollows` in `attireBody.ts`, read by `skinMaterial` in `bodyFace.ts`). It is kept off the face, the arms and the legs, where it made smudges, off the base of the neck, where it made a collar, and nearly off the back, where it made a slab between the shoulder blades. A woman's is drawn at half strength.

## Korean skins

`KOREAN_SKIN` in `src/lib/stage/build/bodyHall.ts`: fair `#f5e8da`, average `#eed8bf`, tanned `#dfc09d`, sun-dark `#c79f79`. These are paint, and each lands warmer and deeper in a hall: the stage's grade takes about a quarter of the blue (see [the character model bar](character-model-bar.md)). The average is the concept art's flat peach and stays the default. Use the others to say how a person lives: fair for those kept indoors, dark for soldiers, sailors, divers and farmers.

## Other peoples

**CANON** (Heewon, 2026-12-07): "add Turks, who look somewhere between korean and european with slightly larger noses etc. remember this is the gokturks who lived in mongolia, not modern turks. also southeast asians. basically one for each member of the ten tribes except the chinese koreans and japanese basically look the same. make the westerners slightly more pink."

**Rule:** every one of the story's ten peoples (`src/lib/peopleMarks.ts`) has a body and a face. **Samhan, Hwa and Wa share one**; the other seven each have their own: a **Turk** (the Göktürks of the Mongolian steppe, never present-day Turkey), a **Tibetan**, a man of the **Southern Seas**, an **Indian**, an **Arab**, a **Persian** and a **Westerner** (Fulin). They stand in that order in the hall, from the nearest neighbour to the far west.

- **RECORD** (of a legend): the Samguk Yusa brings Heo Hwangok, queen of Geumgwan Gaya, by sea from Ayuta. That Ayuta is in India is later tradition and disputed.
- **RECORD**: glass and metalwork from the far west lie in Silla's royal tombs; the stone guardians of Gwaereung (late 8th century) have the faces of men from the west.
- **Legend**: the Persian epic Kushnama sends Prince Abtin to refuge in "Basila", which some read as Silla.
- **RECORD**: the Tang called the Eastern Roman empire Fulin (拂菻); the mural of guest envoys in the tomb of the Tang prince Li Xian (706) shows three foreign envoys, generally read as an Eastern Roman, a man of Silla and a man of a north-eastern people. No Westerner is in the cast yet.
- The cast has the first two: `heohwangok` and `persian-envoy` in `worlds/king-for-all/wiki/entries`. Neither is dressed on these bodies yet.

**How they are made (INVENTION):** MakeHuman has three broad measures of a people and no more (it names them Asian, Caucasian and African). Each people is a mix of those that we chose, with a face table of its own in place of the Korean one (`PEOPLES` in the Blender script): Indian is half Caucasian and a quarter each of the others, with a straight full-tipped nose, full lips and large eyes; Persian is nine tenths Caucasian, with a long high curved nose, a brow over deep-set eyes, a strong chin and a long head (장두형); the Westerner is wholly Caucasian, with the long head, a long straight nose, a heavy brow and a long chin. Each is kept in the man's and the woman's file as one more shape, so any height and any build go with it.

**The other four are blends of those three at load** (`PEOPLE_MIX` in `src/lib/stage/build/attireBody.ts`), so they add nothing to the files: the Turk is four tenths of the way to the Westerner; the Arab is seven tenths Persian and a quarter Indian; the man of the southern seas is four tenths of the way to the Indian; the Tibetan fifteen hundredths toward the Westerner. What tells them apart is mostly their own cut of nose (`CUTS`) and their own drawing (`PEOPLE_DRAWN` in `bodyFace.ts`). **The Turk stands between a Korean and a Westerner**: a nose a little larger and straighter, a heavier brow, a single lid, a wind-browned skin.

**Rule:** a people's drawn face is measured on that people's own body, not on the Korean one (`rawAt` sets it; `faceOf` reads it), and is drawn and cut its own way (`FaceLook.people`, and the people's own `Cut`): see [The drawn profile, cuts of eye and face](drawn-profile-eyes-faces.md), which also lists the peoples suggested next from the Sui and Tang envoy paintings. One middle skin each (`PEOPLE_SKIN`), of a wide range; the Westerner's is pinker than any Korean one, and the Westerner alone has a brow and an iris of another colour (`PEOPLE_LOOK`). Judge the pink on the real hall page: the stage's warm grade takes a quarter of the blue.

**Marks, and what they rest on** (2026-12-07, after Heewon's "the different races need to be more disintctie. look online for more resources if necssary"):

- **Tibetan, the red face (赭面)**: RECORD, read about and not seen. Later accounts say Princess Wencheng disliked the red-painted faces and Songtsen Gampo stopped the custom for a time; coffin boards from Guolimu (Qinghai) show red marks on men's and women's faces, perhaps of the Azha inside the empire. The pattern of patches is ours.
- **Southern Seas, dark skin**: RECORD. Old Book of Tang, ch. 197, end of the account of Linyi: south of Linyi all have curly hair and dark bodies and are called Kunlun. Scholars doubt how well it fits. Curly hair is not drawn (no hair is).
- **Arab, dark bearded man and fair woman**: UNCHECKED. A line remembered from the Old Book of Tang's account of Dashi (ch. 198); a search on 2026-12-07 did not find it. Open the text before leaning on it.
- **Turk**: long hair is RECORD at second hand (a gold belt buckle from Kazakhstan; Chinese sources as reported). The drooping moustache, broad face and narrowed eye are ours.
- **Indian** brow mark and moustache, **Persian** and **Westerner** beards: ours.

**Not checked against sources:** what the hall's notes say of the Göktürks, Tubo, Dashi and the southern seas was written from general knowledge on 2026-12-07 and is marked record there; open the Old Book of Tang and the Orkhon inscriptions before leaning on any of it.

## What these are not

- Not measurements of any people. Three measures cannot make a South or a West Asian body, still less a steppe, a Tibetan or a southern one; these are approximations to cut clothes on, and should be called that wherever they are shown.
- The peoples' drawing has not been set beside the art of any of them. Ajanta's wall paintings, the Sasanian reliefs and silver, and the Tang envoy paintings are where to check it.
- There are no children, elders-by-people faces, hair or beards of their own yet: one man and one woman each.
- Against the character model bar these are the same procedural cel bodies as the rest: the grammar of the concept art, not its hand.
