---
title: Heads of hair, seventh-century East Asia
korean: 머리 모양
eyebrow: Which hair belongs to whom, the sign each nation is known by, what each rests on, and how hair is built, lit and moved
order: 10
---

**CANON** (Heewon, 2026-12-07): "add a section for hairstyles as well, men and women, use the wiki culture entries for reference help. mizura, sangtu, faji, etc. do more research on the hairstyles that wouldve been found throughout 7th century east asia. then add these models as thumbnails for our wiki entries too. in the wiki 3d model thumbnails stopping hover should make the model rotate back to its original position, not just stop where it is"

And the same day, of the first busts: "can we make the hair textures much more actually hair like, studio quality? many should have widow's peaks. the chinese faji seems a bit exaggerated, i think the key difference with the koeran sangtu is that the top part of the knotted hair is larger and there is a hairpin through horizontally. also include the binyeo for korean women. more overall research on 7th century east asian hairstyles"

And later that day, of the second busts: "research more real hair techniques in 3d. needs to feel more like real hair. studio quality. many of the hair is not even attached, like the queue or the mohe hairstyles. separate in the hall by nation. it should respond naturally to the wind. the hairpins are even in the wrong places. we need more instantly recognizable unique characteristics per nation. what did tang and asuka do differently that samhan did not? for example the northern barbarians generally had bald hairstyles with braids for the men. also isn't the looped hair more of a chinese japanese thing rather than korean? what would a consort or emperor hairstyle have looked like in the mid 7th century? for example korean sangtu is generally held together by a white cloth headband and the chinese knot be a bit more elaborate pattern decorative thing with a pin"

## The sign of each nation

**Rule (CANON from the words above; the forms are ours):** every nation's hair has one thing a reader knows it by from across a courtyard, and no other nation is given it.

| Nation | Men | Women and children | Never |
|---|---|---|---|
| **Samhan** 삼한 | A tall bare topknot, **bound at its foot with a strip of white cloth**, its ends left short (`knotTie` on an outfit changes the colour) | A braid for a boy or a girl; a wife's braid wound round the head, or a knot on the nape with a binyeo through it | Rings and loops; a covered knot |
| **Tang** 당 | A fuller knot, **never tied with cloth**: under a small patterned crown with a pin through crown and knot, or hidden under the black futou | Children in twin knots and twin loops tied with red; ladies in high knots and standing rings; a consort's rank in gold flower plaques | A bare knot in public |
| **Yamato** 왜 | A **loop bound at each ear** (mizura), or the knot under a small lacquered cap | Hair let down the back; the tail turned up in a hook | |
| **The north** 북방 | **Shaven**: a crown shaved with one braid behind (Malgal), temple locks on a shaven head (Khitan). The Turks are the exception: unshaven, a curtain of long plaits | | A knot on the crown |

- The white binding is **INVENTION** as a fact of the seventh century: no record gives the cloth a colour. It is the author's rule, and it agrees with white being the Samhan people's own cloth.
- "Looped hair is Chinese and Japanese": studies of the Goguryeo murals do name ringed hair (고리 튼 머리) and a twin knot (쌍상투) there, read about and not looked at. The chronicle still keeps rings, loops and twin knots for Tang and Yamato heads, so a ring says "not Samhan". That is a choice for legibility, not a claim about the murals.
- "The north shaved and braided": **RECORD** for the Wuhuan (Tongdian 196: 髡頭) and, centuries later, the Khitan and the Jurchen. The Turks at Afrasiab (about 650) are unshaven with long plaits. The Malgal's hair in the seventh century was not found.
- **An emperor's and a consort's head, mid-seventh century:** an emperor in daily dress shows no hair, the knot under the futou (so the hall's Taizong, after the painting of him receiving the Tibetan envoy: remembered, not confirmed by search); for the rites, the mian crown pinned through the knot. A consort wears the high knot under gold flower plaques counted by rank, with a wing-shaped plate at each temple (**RECORD**: Old Book of Tang's treatise on dress; the crown of Empress Xiao of Sui). The empress's twelve flower trees are not modelled.

## Where it lives

- **The forms** are the hall of dress's own: `Hair` in `src/lib/stage/build/attire.ts`. Any dressed figure takes one with `hair` on its outfit. Hair is a separate thing set on the head, as [every layer is](character-model-bar.md).
- **The surface and the pieces** are in `src/lib/stage/build/attireHair.ts`: the strand pictures, the material and its light, the cap of hair with its hairline, and the pieces every style is made of (`knot`, `rope`, `tress`, `blow`).
- **The rows** are in the hall of bodies (`HAIRS` in `bodyHall.ts`): twenty-five busts in four categories by nation, `hairSamhan` 삼한, `hairTang` 당, `hairYamato` 왜, `hairNorth` 북방, each in a plain white collar, ids `hair-<style>-<man|woman|boy|girl>` (three court heads have their own: `hair-futou-man`, `hair-consort-woman`, `hair-kanmuri-man`, and wear the hall of crowns' futou and flower pins and the hall of dress's Asuka cap). `hairBust` dresses a figure and `bustOf` cuts it, so a bust is a dressed figure with what lies under the cut taken off.
- **The wiki** shows the same busts: the six Culture entries on hair (`sangtu`, `braidedhair`, `faji`, `binyeo`, `mizura`, `byeonbal` in `src/lib/culture.ts`) take one as their card's picture (`src/lib/hallModels.ts`) and list the rest as `examples`.

## The styles, and what each rests on

| Style (`Hair`) | Whose | Standing |
|---|---|---|
| `topknot` 상투 | Samhan men | **RECORD**: Records of the Three Kingdoms 30 (魁頭露紒); Goguryeo murals. A Tang man's knot (髻) is the same on the crown but kept covered. The white cloth that binds it is **INVENTION** (see the signs above) |
| `ji` 髻 | Chinese men | **CANON** for how it is told from the sangtu: "the top part of the knotted hair is larger and there is a hairpin through horizontally" (Heewon). Read about: a Tang man knotted his hair on the crown and covered it with the futou; men and women both used the pin (簪), the two-pronged 釵 was a woman's. Which way the pin lay was searched for and not found. The small crown (小冠) over the knot is remembered from the Northern and Southern courts, unchecked; its form (black lacquer, a gilt fret band, a ridge, a boss) is **INVENTION** |
| `horns` 總角, `rings` 雙丫髻 | a Tang boy, a Tang girl | Read about: China's children wore twin knots (總角) and girls and maids twin loops; studies of the Goguryeo murals name a twin knot too. Keeping both for Tang is the chronicle's choice. The loops' form is **INVENTION** |
| `loose` | a mourner, a shaman, a man shorn of his topknot | **INVENTION** (the phrase 被髮 is the Chinese writers') |
| `none` 삭발 | Buddhist monks | **RECORD** |
| `mizura` 美豆良 | Yamato men | **RECORD**: Kojiki, haniwa, the Shotoku portrait |
| `plaits` 辮髮 | the Turks (unshaven) | **RECORD**, read about: the Turkic envoys of the Afrasiab mural at Samarkand (about 650) are known by three or five long plaits, often gathered at the ends; a study of Göktürk-period finds gives the men one braid or several. The form is ours (five plaits) |
| `queue` | the Malgal and the north-east | Unchecked (the Old Book of Tang is remembered as saying the Malgal plait their hair); the shaven crown is **INVENTION** |
| `kun` 髡髮 | the Khitan | **RECORD** for later centuries (Liao tomb murals), and for the Wuhuan long before (Tongdian 196: 髡頭); carried to the seventh-century Khitan it is **INVENTION** |
| `wound` 얹은머리 | Silla's women, and ordinary wives in the murals | **RECORD**: Book of Sui (婦人辮髮繞頭 以雜綵及珠爲飾) |
| `coil` | an unmarried girl of Baekje | **RECORD**: Zhou Shu |
| `braid` 땋은머리 | a girl, and a boy before his topknot | Read about: the murals keep let-down hair for girls and children. A boy's braid is later Korea's custom carried back: **INVENTION** |
| `nape` 쪽머리, `locks` 푼기명머리 | Goguryeo women | Read about: named among eight kinds of women's hair in a study of the murals. The forms are **INVENTION** from the names and descriptions |
| `updo` 올린머리 | a wife | Read about: a married woman of the Three Kingdoms most often wore a high knot on the crown, as a man wore his topknot. This form is the hall's |
| the **binyeo** 비녀 (on `nape` and `updo`) | Korean women | **CANON** that Korean women wear it (Heewon). Read about: rod pins (簪) are among the hair ornaments of the Three Kingdoms (Kim Moonja, 2001: combs, rod pins, two-pronged pins, dangling pins); Muryeong's queen had a gold ornament pin. The long bud-headed binyeo through a jjok is late Joseon's look, carried back: **INVENTION** |
| `chignon` 雙環望仙髻 | Tang ladies; Goguryeo's noblewomen wore ringed hair too (고리 튼 머리) | Read about |
| `high` 高髻 | Tang court ladies | **RECORD**: tomb murals and figurines. Kept modest: early Tang hair was still fairly plain and grew taller through the century (read about) |
| `flip` 半翻髻 | the early Tang court | Read about; the form is **INVENTION** from descriptions, kept modest |
| `sickle` | an Asuka noblewoman | One general account only. Check against the Takamatsuzuka murals (about 700) before a character wears it |
| `loose` on a Yamato lady 垂髮 | Yamato women | Remembered from the Nihon Shoki, not checked: tied up by order in 682, let down the back again in 686 |
| the knot under the **lacquered cap** | a late Asuka courtier | Read about: the men of the Takamatsuzuka walls; the cap ordered in Tenmu's eleventh year (682) |

**Rule that a reader can use:** raised hair is a wife's and let-down hair a girl's; a Samhan man's knot is bare and tied in white and a Tang man's is covered; a Wa man is known by the loops at his ears and a northerner by a shaven head. These tell a people or a standing across a courtyard, which is what the chronicle uses hair for.

**Also read, and not yet used:** Silla and later Balhae sent human hair to the Tang court as tribute, and it went into the false hair of the tall knots (a 2024 paper on hair in Tang north-east Asia). In Yamato, an edict of Tenmu's reign (682, Nihon Shoki, as reported) told men and women to tie the hair up, which ends the mizura's age: a late seventh-century Yamato courtier wears a knot under a cap. A reverse-coiled knot (反綰髻) is also given for the early Tang.

**Not looked at for this note:** the murals themselves (Goguryeo, Tang, Takamatsuzuka) and the histories' own text for the steppe and the Malgal. Only writing about them was read. Open them before fixing a named character's hair on any of the unchecked rows.

## Hair must read as hair

**Rule:** on every piece of hair, **V runs along the strands and U across them, in metres**. The strand picture, its relief and the two highlights that lie across the strands all follow from that one rule, so a piece of hair only says which way it is combed (`comb` in `attireHair.ts`: `round` for a knot wound about itself or a ring, `down` for a turn of a braid or a lock).

- **The cap** (`hairCap`) follows the skull's own slope, closes in a low dome over the crown, and comes down onto the skin at its edge, where the hair **thins out in single strands** (a second set of coordinates, `uv1`, counts the distance from the hairline; `fuse` keeps it for this one material).
- **The hairline** (`Hairline`): a **widow's peak** is the usual one for a grown head (Heewon: "many should have widow's peaks"); a child's is `round`; `straight` is the old cut edge. It runs back at the temples, down to a sideburn's point before the ear and round to the nape. Set it with `hairline` on an outfit.
- **Parted hair** (women's knots, the mizura, loose hair) lies from a furrow down the middle to either side and back, and the back of the head is a panel of its own running straight to the knot. Hair for a topknot is combed straight up from the hairline.
- **The light is hair's own.** A hair shines along a cone about its own length, not about the surface it lies on, so the highlight is a band across the strands. There are two (`HAIR_LIGHT`): a narrow white one off the hair's surface, moved toward the tip, and a broad one in the hair's own colour, moved toward the root; each lock moves both a little, which breaks the bands up. This is Kajiya and Kay's model (1989) with Scheuermann's two shifted highlights (ATI, 2004), what game hair has been built on since. The surface's ordinary shine is all but put out. It needs a directional light: every hall, the lab and the wiki cards have one.
- **A knot is hair twisted into a rope and wound** (`knot`): the winding shows on its outline. A plain ball reads as a ball.
- **A braid** is turns that lean one way and then the other (`tress`), not a string of beads, and **it grows from the scalp**: its path starts on the head where the hair is gathered, runs down the back of the head and the neck, and lies on what is worn (`lie` and `braidDown` in `attire.ts`). The same holds for a lock before the ear and for the Khitan's temple plaits.
- **A pin goes through the middle of the knot it holds**, from side to side (`pin` takes the knot's centre): a binyeo through the jjok on the nape itself, a jade pin through the Chinese crown and knot.
- **The hairline goes up over the ear** and down behind it: the ears show. The nape's hair ends at the height of the ear lobe; lower than that it stood off the neck as a bowl.
- **What a comb never catches** is there on every head that is not shaved: a lock before each ear, and short hairs at the nape when the rest is drawn up. Loose hair is a mass with lock on lock over it, each ending where it will.
- **Hair moves in the hall's wind** (`blow`, and `sway` on `tress` and `rope`): what hangs travels more the further from its root, a braid about 2 cm at its end at full gust; knots and the cap stay still. The material is the hall's wind material (`windify`).
- **Black hair is a warm black**, never blue, and one grey picture serves every colour of hair.

**What failed first:** a plain black material: hair read as a rubber cap, the hairline was a cut edge, and nothing told a knot from a ball. **What failed second:** braids and plaits hung in the air behind the neck from no root; pins stood beside their knots; and the stretched shine of a metal (one anisotropic highlight) made hair look lacquered.

## A bust as a small picture

**Rule:** a wiki card frames a hair bust **from the collar up**, and lets the shoulders run off the sides (`BUST_COLLAR`; `piece` in `src/lib/three/exhibitThumb.ts`). Framed whole, on its socle, the head was a few pixels in a tall card. A head whose style is behind (a knot on the nape, a braid) is turned three-quarters from behind for the card (`HAIR_BEHIND`).

**What failed first:** a mesh wholly under the bust's cut was hidden, not removed, and a hidden mesh still counts in the bounds: the card framed the whole standing figure. `bustOf` now takes such meshes off.

A bust needs the bodies' files, so the card waits for them (`ready` in `exhibitThumb.ts`) before its first drawing.

## A card's model turns back when the hover ends

**Rule (Heewon's word, above):** on every wiki card with a 3D model, the piece turns while the card is hovered or focused, and when that ends it **turns back to where it rested**, by the shorter way round, and settles (`leave` in `src/lib/components/ModelThumb.svelte`). It never stops wherever the turn had got to. A reader who asks for reduced motion gets no turning at all.

## What it is not

Hair here is a combed surface, not single hairs: a strand picture and relief on a cap, with wound knots, plaits and a few cards of loose hair. That is how games build hair, and it stops well short of a film groom: there are no hair cards layered by the hundred, no strands that cast shadows on each other, no light passing through the edge of the hair, and the wind is a lean and a shiver, not hair that swings and settles with the head's own movement. A braid is still a row of leaning beads when seen close. The hair is lit as hair while the face under it is drawn in ink, and the two looks have not been reconciled. It reads as hair across a hall and in a card; it must not be presented as meeting [the bar for characters](character-model-bar.md).
