---
title: Crests of the Eight Great Clans
korean: 대성팔족의 문장
eyebrow: Baekje's tile motifs and the meanings of the clan names, made into crests and banners no Baekje house ever bore
order: 42
---

**Asked by Heewon, 2026-12-12:** flat versions of the main motifs of Baekje tiles, so each of the eight great clans can have a crest and a flag.

## Three layers, three labels

- **The clans are RECORD.** Book of Sui 81 (Baekje): 大姓有八族，沙氏、燕氏、刕氏、解氏、貞氏、國氏、木氏、苩氏. The Tongdian (185) and Northern History give the same eight as 沙、燕、劦、解、眞、國、木、苩. The record's characters vary (刕/劦, 貞/眞).
- **The motifs are RECORD.** Each is drawn after a named tile or brick (the table below). They are traced from museum photographs of the pieces and simplified to one colour. They are not clip-art, but they are also not measured drawings.
- **The crests and banners are INVENTION.** No Baekje clan heraldry is known. Nothing says a great house had a sign, a colour or a banner. Never teach these as history. On a wiki page, call them "the chronicle's crest".

## How the story's eight map to the record

| Story | Record | Note |
|---|---|---|
| Satek 沙宅 | 沙 | The full surname is 沙宅 in the Nihon Shoki and 砂宅 on the Sataek Jijeok stele (654) |
| Yunbi 燕比 | 燕 | |
| Mokli 木刕 | 木 and 刕/劦 | The record lists 木 and 刕 as two houses. 木刕 also appears as one compound surname (木刕滿致 in the Nihon Shoki). The story merges the two into one house |
| Hae 解 | 解 | |
| Jinmo 眞牟 | 眞 / 貞 | The two-character 眞牟 is a reading. The house's seat at Yeongi follows a Jin donor on the Buddhist stele of 673 (see [inner divisions](map-districts.md)) |
| Baek 苩 | 苩 | |
| Guk 國 | 國 | |
| Ahn 安 | none | **INVENTION**, to fill the seat left by merging 木 and 刕 (see `clan-ahn` in `people.ts`) |

## The motifs (`static/motifs/baekje/`, SVG + 1024 px PNG)

| File | After |
|---|---|
| `lotus-sabi` | End-tiles of the Sabi palace and Busosan, the type with a round knob at each petal tip (판단원형돌기식) |
| `lotus-ridged` | End-tiles with a raised ridge down each petal (판단융기식), Ungjin–Sabi |
| `lotus-ungjin` | Pointed-petal end-tiles (판단첨형), Gongju |
| `lotus-hanseong` | Quartered end-tiles (구획선) from Pungnap-toseong |
| `oeri-lotus`, `cloud-scroll`, `oeri-phoenix`, `oeri-dragon`, `oeri-monster`, `oeri-monster-rocks`, `oeri-landscape` | The Oe-ri patterned tiles (부여 외리 문양전 일괄, Treasure, National Museum of Korea), early 7th c.: 연화문전, 와운문전, 봉황문전, 반룡문전, 연대귀문전, 산수귀문전, 산수문전 |
| `ghost-face` | The Oe-ri monster's head on a ridge-end tile outline |
| `muryeong-lotus` | The lotus and lattice bricks of King Muryeong's tomb (the lotus and lattice are laid by place in the wall; the panel layout is ours) |
| `muryeong-coin` | The wuzhu coin pattern. Strictly from the bricks of **Songsan-ri Tomb 6**, next to Muryeong's; Muryeong's own tomb had real wuzhu coins on the land deed (錢一萬文) |
| `chimi` | The Baekje chimi from Busosan and the Wangheungsa site |

The eighth Oe-ri tile, the landscape with a phoenix (산수봉황문전), is not drawn separately: it is the cloud scrolls and phoenix over the landscape.

**Uncertain:** the Hanseong quartered lotus and the ghost-face tile are the loosest readings. Baekje ghost-face ridge tiles are few, and most known ghost-face tiles are Silla. The 五銖 characters on the coin are simplified strokes.

## Simplified motifs (`static/motifs/baekje/simple/`, SVG + 512 px PNG)

**Asked by Heewon, 2026-12-13:** simpler motifs for the crests, more of them, and some drawn from what the clan names mean.

Heraldic cuts: a few bold shapes that still read at 32 px. Two kinds:

- **Cut down from a tile** (the drawing is INVENTION; what it follows is RECORD): `lotus` (Sabi lotus), `cloud`, `phoenix`, `peaks` (Oe-ri landscape), `dragon`, `coin`, `chimi`, `face` (the guardian).
- **Drawn from the character.** The make-up and dictionary sense of each character are RECORD (Shuowen, the classics). Reading a clan name through them is INVENTION, and the 解 = 해 reading is a guess:

| Motif | Character | What it rests on |
|---|---|---|
| `sand-house` | 沙宅 | 沙 sand (Shuowen: stones scattered by water) + 宅 dwelling |
| `swallow` | 燕 | 燕 is a swallow; the character draws one |
| `tree` | 木 | 木 is a tree |
| `three-blades` | 刕 / 劦 | 刕 is three 刀 knives; 劦 three 力, joined strength (Shuowen 同力也) |
| `sun` | 解 | **READING:** 解 as a spelling of native 해, sun, as in 解慕漱 Haemosu. Common, not settled |
| `horns` | 解 | Shuowen 判也, 从刀判牛角: a knife cutting the horn from an ox |
| `barley` | 牟 | 牟 for barley in 來牟 (Book of Songs, 思文). The 牟 of Jinmo is itself a reading (above) |
| `grass` | 苩 | 苩 is 艹 grass over 白 white |
| `walls-axe` | 國 | 囗 walls round 或, a dagger-axe 戈 guarding 口 a town (Shuowen 或: 从口从戈以守一) |
| `roof-woman` | 安 | 女 a woman under 宀 a roof (Shuowen 安, 靜也). Ahn itself is INVENTION |

## The crests and banners (`static/crests/baekje-clans/`)

- `<clan>-crest` is a round end-tile: field, a metal rim, a bead ring (연주문), the house's simplified motif. `<clan>-crest-alt` is the same with the house's other motif, offered in case Heewon prefers it.
- `<clan>-banner` is a tall swallowtail banner (600 × 1700): the crest at the head, the name down the middle in **Stele** ([the stele face](../art/stele-font.md)), the Hangul beneath. Stele has no Hangul, so the Hangul is Noto Sans KR ExtraBold with its corners rounded by a filter to sit with Stele.
- `sheet.png` shows every simplified motif, then per house the crest, the banner, the name alone as vertical hanja and Hangul columns in ink, and the alternate crest. The detailed tile motifs have their own sheet, `static/motifs/baekje/sheet.png`.

| House | Crest | Other | Field / metal | Why |
|---|---|---|---|---|
| Satek | phoenix | house on the sand | purple / gold | The queen's house and the Prime Minister's chair, in Sabi: the royal bird, purple for the first rank |
| Yunbi | **swallow** (燕) | cloud scrolls | sea green / silver | 燕 is the swallow: a harbour house, quick between berths |
| Jinmo | lotus | barley (牟) | scarlet / gold | The prestige house, tied to the Buddhist stele at Yeongi; the second rank's colour |
| Mokli | **tree** (木) | three blades (刕) | pine green / cream | Timber of the hills that build the eastern ships |
| Hae | **sun** (解 = 해) | coiled dragon | deep blue / gold | The oldest name, the Buyeo 解 and Haemosu's line. The metal went from silver to gold for the sun |
| Bek | coin | grass on white (苩) | ochre / dark brown | Seated at Ungjin, where Muryeong lies with coins and a deed for ten thousand cash |
| Guk | chimi | walls and axe (國) | black / gold | The finial on every hall of state, for the house that ends in 655 |
| Ahn | guardian face | under the roof (安) | earth red / bronze | Peace kept at Hanbat on the road to the Charcoal Pass |

Bold = the crest now comes from the name, not a tile. All of it is INVENTION (CANON only once Heewon approves it).

## Where it lives

- `scripts/baekje-clan-crests.mjs` draws everything. Motifs and crests go through resvg; the banners and the clan sheet go through headless Chrome, which loads Stele from `static/fonts/stele/` and Noto Sans KR from Google Fonts. The banner SVGs point at `/fonts/stele/`, so they letter correctly only on the site; use the PNGs elsewhere. Each motif is plain paths in `currentColor`; incised lines are cut with a mask, so a motif stays one colour on any ground.
- The eight clan entries in `src/lib/people.ts` carry `crest: '/crests/baekje-clans/<clan>-crest.png'`; the wiki shows it on the clan's page and card.
