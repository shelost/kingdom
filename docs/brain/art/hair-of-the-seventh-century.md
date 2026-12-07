---
title: Heads of hair, seventh-century East Asia
korean: 머리 모양
eyebrow: Which hair belongs to whom, what each rests on, and how the busts show it in the hall and the wiki
order: 10
---

**CANON** (Heewon, 2026-12-07): "add a section for hairstyles as well, men and women, use the wiki culture entries for reference help. mizura, sangtu, faji, etc. do more research on the hairstyles that wouldve been found throughout 7th century east asia. then add these models as thumbnails for our wiki entries too. in the wiki 3d model thumbnails stopping hover should make the model rotate back to its original position, not just stop where it is"

## Where it lives

- **The forms** are the hall of dress's own: `Hair` in `src/lib/stage/build/attire.ts`. Any dressed figure takes one with `hair` on its outfit. Hair is a separate thing set on the head, as [every layer is](character-model-bar.md).
- **The row** is in the hall of bodies (`HAIRS` in `bodyHall.ts`, category `hair`, 머리): eighteen busts, each in a plain white collar, ids `hair-<style>-<man|woman|boy|girl>`. `hairBust` dresses a figure and `bustOf` cuts it, so a bust is a dressed figure with what lies under the cut taken off.
- **The wiki** shows the same busts: the four Culture entries on hair (`sangtu`, `braidedhair`, `faji`, `mizura` in `src/lib/culture.ts`) take one as their card's picture (`src/lib/hallModels.ts`) and list the rest as `examples`.

## The styles, and what each rests on

| Style (`Hair`) | Whose | Standing |
|---|---|---|
| `topknot` 상투 | Samhan men | **RECORD**: Records of the Three Kingdoms 30 (魁頭露紒); Goguryeo murals. A Tang man's knot (髻) is the same on the crown but kept covered |
| `horns` 쌍상투 | a boy | Read about: studies of the Goguryeo murals name a twin knot; China's children wore it (總角). Giving it to Samhan boys in general is **INVENTION** |
| `loose` | a mourner, a shaman, a man shorn of his topknot | **INVENTION** (the phrase 被髮 is the Chinese writers') |
| `none` 삭발 | Buddhist monks | **RECORD** |
| `mizura` 美豆良 | Yamato men | **RECORD**: Kojiki, haniwa, the Shotoku portrait |
| `plaits` 辮髮 | the Turks and the steppe | Unchecked: remembered from the Chinese histories, and writing about the sources says the Turks wore the hair long. The form is **INVENTION** |
| `queue` | the Malgal and the north-east | Unchecked (the Old Book of Tang is remembered as saying the Malgal plait their hair); the shaven crown is **INVENTION** |
| `kun` 髡髮 | the Khitan | **RECORD** for later centuries (Liao tomb murals); carried back to the seventh it is **INVENTION** |
| `wound` 얹은머리 | Silla's women, and ordinary wives in the murals | **RECORD**: Book of Sui (婦人辮髮繞頭 以雜綵及珠爲飾) |
| `coil` | an unmarried girl of Baekje | **RECORD**: Zhou Shu |
| `braid` 땋은머리 | a girl | Read about: the murals keep let-down hair for girls and children |
| `nape` 쪽머리, `locks` 푼기명머리 | Goguryeo women | Read about: named among eight kinds of women's hair in a study of the murals. The forms are **INVENTION** from the names and descriptions |
| `updo` 올린머리 | a wife | The hall's plain form: **INVENTION** |
| `chignon` 雙環望仙髻 | Tang ladies; Goguryeo's noblewomen wore ringed hair too (고리 튼 머리) | Read about |
| `high` 高髻 | Tang court ladies | **RECORD**: tomb murals and figurines |
| `flip` 半翻髻 | the early Tang court | Read about; the form is **INVENTION** from descriptions |
| `sickle` | an Asuka noblewoman | One general account only. Check against the Takamatsuzuka murals (about 700) before a character wears it |

**Rule that a reader can use:** raised hair is a wife's and let-down hair a girl's; a Samhan man's knot is bare and a Tang man's is covered; a Wa man is known by the loops at his ears. These three tell a people or a standing across a courtyard, which is what the chronicle uses hair for.

**Not looked at for this note:** the murals themselves (Goguryeo, Tang, Takamatsuzuka) and the histories' own text for the steppe and the Malgal. Only writing about them was read. Open them before fixing a named character's hair on any of the unchecked rows.

## A bust as a small picture

**Rule:** a wiki card frames a hair bust **from the collar up**, and lets the shoulders run off the sides (`BUST_COLLAR`; `piece` in `src/lib/three/exhibitThumb.ts`). Framed whole, on its socle, the head was a few pixels in a tall card.

**What failed first:** a mesh wholly under the bust's cut was hidden, not removed, and a hidden mesh still counts in the bounds: the card framed the whole standing figure. `bustOf` now takes such meshes off.

A bust needs the bodies' files, so the card waits for them (`ready` in `exhibitThumb.ts`) before its first drawing.

## A card's model turns back when the hover ends

**Rule (Heewon's word, above):** on every wiki card with a 3D model, the piece turns while the card is hovered or focused, and when that ends it **turns back to where it rested**, by the shorter way round, and settles (`leave` in `src/lib/components/ModelThumb.svelte`). It never stops wherever the turn had got to. A reader who asks for reduced motion gets no turning at all.

## What it is not

Hair here is a cap and its knots, modelled plainly and lit black: no strands, no parting, no painted sheen, and it is not drawn in ink as the face is. It tells one style from another at a glance and no more, and must not be presented as meeting [the bar for characters](character-model-bar.md). Loose hair is the weakest: a single sheet.
