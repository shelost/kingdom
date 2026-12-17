---
title: The culture shelf
korean: 문화 서가
eyebrow: How the wiki files a way of living, an object or an idea, and how it says where each came from
order: 10
---

**CANON** (Heewon, 2026-12-07). Objects, Concepts and Culture are **one tab**, Culture. The wiki and the 3D halls are meant to cross-pollinate: a kind of thing has one entry, and its particular pieces live inside that entry as 3D examples.

## One origin, no "shared"

- Every entry is labelled by **where it comes from**: Korean, Chinese or Japanese. There is no "shared" label.
- When the line is not clean, the entry says so in its `nature`, but the label still names one origin.
  - **Gorikal is Korean.** The plain iron ring pommel was Han China's too, but the hwandu daedo as a sword type is the peninsula's.
  - **The jian and the futou are Chinese.**
- **Flags.** Korea shows the **musok crest** (`/crest_musok.svg`), China the **Tang flag**, Japan the **Yamato flag**.
- **A breadcrumb narrows the origin**, for example:
  - **Korean › Northern** for the Buyeo–Goguryeo line, such as white clothes, the warm floor and the maek bow.
  - **Korean › Southern** for the Samhan of the south, such as tattoos, the sodo and the bound head.
  - **Korean › Silla, › Baekje, › Goguryeo, › Gaya or › Buyeo** where the thing belongs to one kingdom.
- The data is `origin` and `region` on the entry (`src/lib/culture.ts`, `samhanCulture.ts`).
  - Objects take their origin from their kingdom.
  - A few kingdomless concepts are named in `ORIGIN_OF_ID` in `src/lib/wiki.ts`.
  - The breadcrumb is built by `cultureOriginTag`.

## The sections

The tab is split into these sections:
- Hair & body
- Dress
- Arms
- Callings
- Rites
- Myths
- Sacred ground
- Customs
- House & table
- Music
- Relics
- Beliefs
- Games
- Ideas
- Eras
- Figures
- Slogans

A thing goes where it **is**, not where it is used:
- **Callings** are kinds of person: the gaema musa (an armoured rider, not a weapon), the cheongun (the Heaven Lord, the priest), the sinji, the mudang.
- **Founders born of eggs** is a myth, not a rite.
- **Dolmens, the sodo and the bird pole** are sacred ground, not rites.

## Named pieces live inside their kind

- Named blades are not shelf cards. Each one is a 3D example inside its kind:
  - Gorikal holds every Samhan ring-pommel sword.
  - The Tang generals' weapons sit under Dao, Jian, Qiang, Ji, and Staff and Mace.
- The blades keep their own pages, and an example card opens them.
- A blade with no hall piece of its own shows the plain Gorikal of the tombs until one is made. Its note says so.
- **Yeon Gesomun's five crow blades are one entry**, `sword-gesomun`, "The Five Crow Blades".
  - The four others stay in `SWORD_DEFS` for the image prompts.
  - Their ids resolve to the one entry.

## Fact or fiction, mythical or historical

**CANON** (Heewon, 2026-12-07). Every thing on the shelf carries a two-part truth tag, shown as **Truth** on its page and under each example card:
- **Fact** means it is in the record (the histories, the bonpuri) or out of the ground. **Fiction** means the chronicle made it, or made it someone's.
- **Mythical** means it belongs to the gods, the realms and the founders' wonders. **Historical** means it belongs to the human world.
- Examples:
  - **Fact › Mythical:** Haemosu's crow cap, dragon sword and five-dragon chariot (recorded, as myth); Yushin's treasure sword (the record says starlight came down into it).
  - **Fiction › Historical:** Gyebek's sword (the sword is King Muryeong's, really excavated; that it was Gyebek's is ours); Bupmin's three-ring sword (a real Gyeongju form, given to him by us).
  - **Fact › Historical:** the excavated Gorikal, the Seven-Branched Sword, the Five Crow Blades (身佩五刀).
  - **Fiction › Mythical:** Haewonmek's sword, Kangrim's death blade, the Gȧap.
- The data is `TRUTH_OF_ID` and the shelf rules in `src/lib/truth.ts`.

## Who carries what

- **Munmu has no sword of his own.** He keeps the three-ring sword he carried as the prince Bupmin (`sword-bupmin`; the old id `sword-munmu` opens it). The sea-dragon sword is gone from the wiki and the hall.
- **Bupmin's sword is the three-ring kind (삼루), not the three-leaf (삼엽).** The three-leaf ring is reserved for another character (Heewon, 2026-12-07); do not give it to Bupmin or Munmu.
- **Seongchung and Heungsu carry no swords.** They are ministers.

## The model leads

- On a culture page whose thing the halls have built (`HALL_MODEL` in `src/lib/hallModels.ts`), the **3D model is the header**: it turns on hover like a card, and a drag turns it and tilts the camera (never pans).
- The page's stills (its board, its pommel, its object plate) go to the **gallery** below.

## The halls and the wiki open each other

**CANON** (Heewon, 2026-12-07). A piece brought forward in a 3D hall brings up its wiki profile from the right; a wiki page whose thing is built shows that model.
- The link is `wikiIdForExhibit` in `src/lib/hallWiki.ts`: a person's figure opens the person; a model opens the most particular page that names it (a relic or named blade before the kind), else the page that shows it among its examples.
- **Every hall piece needs a wiki home, and every culture entry that is a thing needs a piece.** When you add one, add the other and the line in `HALL_MODEL`.
- **A rite or custom is shown by the thing at its centre** (INVENTION of form, RECORD of the practice): the cauldron for kugatachi, the ox's hoof for the Buyeo war omen, the mirror, jewel and sword for the Descent, the ōnusa for harae, hemp and spindle for Gabae, the pressing stone for the bound head, the rope and ten-foot pole for the Rope Youths, Seodong's song written out for hyangga.
- **Ideas, phrases, slogans, eras and beliefs get no model.** Nor do customs with no object (the levirate, the son-in-law's house, kneeling on one leg).
- The three-leaf ring sword (`three-leaf-sword`) stands in the hall with **no owner**; its bearer is reserved.
- Tombs, the pagoda and the bugyeong are **scale models**, and say so in their names.

## How the hall's things are made

**CANON** (Heewon, 2026-12-07, a sweep of the objects).
- **Each material answers the light and the wind in its own way.** Gold and gilt are hammered sheet with spangles that tremble; iron is forged and pitted; bronze is cast; wood has grain; leather has pores; stone is grained and never a flat white; silk is woven, sheens at a glancing angle, and **moves in the wind wherever it hangs free**. A new piece takes its material from `RelicMats` (or `silkMaterial`, `stoneMat`, `woodMat`), not a flat colour.
- **Silk flops.** A silk cap cannot stand: the dokkaebi cap and every bokbalgun rise, fold over and hang, like a Phrygian cap (`flopGeo` in `attireHats.ts`).
- **Light has no edge.** A glow is a soft halo that fades to nothing and turns to face the viewer (`halo` and `aura` in `bladeKit.ts`), never stacked shells or cones.
- **Two states of one thing.** A piece that was dug up or handed down is shown **as it survives** and, beside it, **as it was made**: the Seven-Branched Sword rusted with a bare tang and the sword new; the Old Joseon bronzes green and as cast (bronze is gold-coloured when new). The twin's id ends `-found` or `-asmade`, is made by `twin()` in `crownHall.ts`, and opens the same wiki page. RECORD for the form; the as-made colour is how the metal looks fresh.
- **Geunchogo's crown** (INVENTION of form on a RECORD line, 烏羅冠 飾以金花): a tall black gauze point in a gilt openwork collar, a gold flame at each side, a crest behind. It is his icon; keep the silhouette.
- **The Baekje gilt hood** follows the excavated caps (Suchon-ri, Bujang-ri, Ipjeom-ri): round from the side, pointed from the front, a riveted ridge band, an ornament front and back, the tube and cup behind.
- **Models of tombs and buildings carry their structure**: courses of stone, kerb stones, haniwa, a cut quarter to show what is inside.
