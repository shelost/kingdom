---
title: Heads of hair, seventh-century East Asia
korean: 머리 모양
eyebrow: Which hair belongs to whom, what each rests on, and how the busts show it in the hall and the wiki
order: 10
---

**CANON** (Heewon, 2026-12-07): "add a section for hairstyles as well, men and women, use the wiki culture entries for reference help. mizura, sangtu, faji, etc. do more research on the hairstyles that wouldve been found throughout 7th century east asia. then add these models as thumbnails for our wiki entries too. in the wiki 3d model thumbnails stopping hover should make the model rotate back to its original position, not just stop where it is"

And the same day, of the first busts: "can we make the hair textures much more actually hair like, studio quality? many should have widow's peaks. the chinese faji seems a bit exaggerated, i think the key difference with the koeran sangtu is that the top part of the knotted hair is larger and there is a hairpin through horizontally. also include the binyeo for korean women. more overall research on 7th century east asian hairstyles"

## Where it lives

- **The forms** are the hall of dress's own: `Hair` in `src/lib/stage/build/attire.ts`. Any dressed figure takes one with `hair` on its outfit. Hair is a separate thing set on the head, as [every layer is](character-model-bar.md).
- **The surface and the cap** are in `src/lib/stage/build/attireHair.ts`: the strand pictures, the material, the cap of hair with its hairline.
- **The row** is in the hall of bodies (`HAIRS` in `bodyHall.ts`, category `hair`, 머리): nineteen busts, each in a plain white collar, ids `hair-<style>-<man|woman|boy|girl>`. `hairBust` dresses a figure and `bustOf` cuts it, so a bust is a dressed figure with what lies under the cut taken off.
- **The wiki** shows the same busts: the five Culture entries on hair (`sangtu`, `braidedhair`, `faji`, `binyeo`, `mizura` in `src/lib/culture.ts`) take one as their card's picture (`src/lib/hallModels.ts`) and list the rest as `examples`.

## The styles, and what each rests on

| Style (`Hair`) | Whose | Standing |
|---|---|---|
| `topknot` 상투 | Samhan men | **RECORD**: Records of the Three Kingdoms 30 (魁頭露紒); Goguryeo murals. A Tang man's knot (髻) is the same on the crown but kept covered |
| `ji` 髻 | Chinese men | **CANON** for how it is told from the sangtu: "the top part of the knotted hair is larger and there is a hairpin through horizontally" (Heewon). Read about: a Tang man knotted his hair on the crown and covered it with the futou; men and women both used the pin (簪), the two-pronged 釵 was a woman's. Which way the pin lay was searched for and not found |
| `horns` 쌍상투 | a boy | Read about: studies of the Goguryeo murals name a twin knot; China's children wore it (總角). Giving it to Samhan boys in general is **INVENTION** |
| `loose` | a mourner, a shaman, a man shorn of his topknot | **INVENTION** (the phrase 被髮 is the Chinese writers') |
| `none` 삭발 | Buddhist monks | **RECORD** |
| `mizura` 美豆良 | Yamato men | **RECORD**: Kojiki, haniwa, the Shotoku portrait |
| `plaits` 辮髮 | the Turks | **RECORD**, read about: the Turkic envoys of the Afrasiab mural at Samarkand (about 650) are known by three or five long plaits, often gathered at the ends; a study of Göktürk-period finds gives the men one braid or several. The form is ours (five plaits) |
| `queue` | the Malgal and the north-east | Unchecked (the Old Book of Tang is remembered as saying the Malgal plait their hair); the shaven crown is **INVENTION** |
| `kun` 髡髮 | the Khitan | **RECORD** for later centuries (Liao tomb murals); carried back to the seventh it is **INVENTION** |
| `wound` 얹은머리 | Silla's women, and ordinary wives in the murals | **RECORD**: Book of Sui (婦人辮髮繞頭 以雜綵及珠爲飾) |
| `coil` | an unmarried girl of Baekje | **RECORD**: Zhou Shu |
| `braid` 땋은머리 | a girl | Read about: the murals keep let-down hair for girls and children |
| `nape` 쪽머리, `locks` 푼기명머리 | Goguryeo women | Read about: named among eight kinds of women's hair in a study of the murals. The forms are **INVENTION** from the names and descriptions |
| `updo` 올린머리 | a wife | Read about: a married woman of the Three Kingdoms most often wore a high knot on the crown, as a man wore his topknot. This form is the hall's |
| the **binyeo** 비녀 (on `nape` and `updo`) | Korean women | **CANON** that Korean women wear it (Heewon). Read about: rod pins (簪) are among the hair ornaments of the Three Kingdoms (Kim Moonja, 2001: combs, rod pins, two-pronged pins, dangling pins); Muryeong's queen had a gold ornament pin. The long bud-headed binyeo through a jjok is late Joseon's look, carried back: **INVENTION** |
| `chignon` 雙環望仙髻 | Tang ladies; Goguryeo's noblewomen wore ringed hair too (고리 튼 머리) | Read about |
| `high` 高髻 | Tang court ladies | **RECORD**: tomb murals and figurines. Kept modest: early Tang hair was still fairly plain and grew taller through the century (read about) |
| `flip` 半翻髻 | the early Tang court | Read about; the form is **INVENTION** from descriptions, kept modest |
| `sickle` | an Asuka noblewoman | One general account only. Check against the Takamatsuzuka murals (about 700) before a character wears it |

**Rule that a reader can use:** raised hair is a wife's and let-down hair a girl's; a Samhan man's knot is bare and a Tang man's is covered; a Wa man is known by the loops at his ears. These three tell a people or a standing across a courtyard, which is what the chronicle uses hair for.

**Also read, and not yet used:** Silla and later Balhae sent human hair to the Tang court as tribute, and it went into the false hair of the tall knots (a 2024 paper on hair in Tang north-east Asia). In Yamato, an edict of Tenmu's reign (682, Nihon Shoki, as reported) told men and women to tie the hair up, which ends the mizura's age: a late seventh-century Yamato courtier wears a knot under a cap. A reverse-coiled knot (反綰髻) is also given for the early Tang.

**Not looked at for this note:** the murals themselves (Goguryeo, Tang, Takamatsuzuka) and the histories' own text for the steppe and the Malgal. Only writing about them was read. Open them before fixing a named character's hair on any of the unchecked rows.

## Hair must read as hair

**Rule:** on every piece of hair, **V runs along the strands and U across them, in metres**. The strand picture, its relief and the highlight stretched across the strands all follow from that one rule, so a piece of hair only says which way it is combed (`comb` in `attireHair.ts`: `round` for a knot wound about itself or a ring, `down` for a turn of a braid or a lock).

- **The cap** (`hairCap`) follows the skull's own slope, closes in a low dome over the crown, and comes down onto the skin at its edge, where the hair **thins out in single strands** (a second set of coordinates, `uv1`, counts the distance from the hairline; `fuse` keeps it for this one material).
- **The hairline** (`Hairline`): a **widow's peak** is the usual one for a grown head (Heewon: "many should have widow's peaks"); a child's is `round`; `straight` is the old cut edge. It runs back at the temples, down to a sideburn's point before the ear and round to the nape. Set it with `hairline` on an outfit.
- **Parted hair** (women's knots, the mizura, loose hair) lies from a furrow down the middle to either side and back, and the back of the head is a panel of its own running straight to the knot. Hair for a topknot is combed straight up from the hairline.
- **A braid** is turns that lean one way and then the other (`plait`), not a string of beads.
- **Black hair is a warm black**, never blue, and one grey picture serves every colour of hair.

**What failed first:** a plain black material. Hair read as a rubber cap, the hairline was a cut edge, and nothing told a knot from a ball.

## A bust as a small picture

**Rule:** a wiki card frames a hair bust **from the collar up**, and lets the shoulders run off the sides (`BUST_COLLAR`; `piece` in `src/lib/three/exhibitThumb.ts`). Framed whole, on its socle, the head was a few pixels in a tall card. A head whose style is behind (a knot on the nape, a braid) is turned three-quarters from behind for the card (`HAIR_BEHIND`).

**What failed first:** a mesh wholly under the bust's cut was hidden, not removed, and a hidden mesh still counts in the bounds: the card framed the whole standing figure. `bustOf` now takes such meshes off.

A bust needs the bodies' files, so the card waits for them (`ready` in `exhibitThumb.ts`) before its first drawing.

## A card's model turns back when the hover ends

**Rule (Heewon's word, above):** on every wiki card with a 3D model, the piece turns while the card is hovered or focused, and when that ends it **turns back to where it rested**, by the shorter way round, and settles (`leave` in `src/lib/components/ModelThumb.svelte`). It never stops wherever the turn had got to. A reader who asks for reduced motion gets no turning at all.

## What it is not

Hair here is a combed surface, not single hairs: a strand picture and relief on a cap and its knots. It has no flyaway hairs, no loose locks at the temples, no ears showing through, and the knots are still balls and rings under their strands. It is lit as hair while the face under it is drawn in ink, and the two looks have not been reconciled. Loose hair is the weakest: a single sheet. It reads as hair across a hall and in a card; it is not a groom from a film studio, and must not be presented as meeting [the bar for characters](character-model-bar.md).
