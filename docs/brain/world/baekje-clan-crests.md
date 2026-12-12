---
title: Crests of the Eight Great Clans
korean: 대성팔족의 문장
eyebrow: Baekje's own tile motifs, drawn flat, made into crests and banners no Baekje house ever bore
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

## The crests and banners (`static/crests/baekje-clans/`)

Every crest is a round end-tile: field, a metal rim, a ring of beads (연주문, as on the Oe-ri roundels), the motif. Every banner is a 3:4 panel with a beaded border and corner leaves, like an Oe-ri tile. One motif and one field colour per house; the field colours borrow the Baekje court's rank colours where they fit.

| House | Motif | Field | Why |
|---|---|---|---|
| Satek | phoenix | purple | The queen's house and the Prime Minister's chair, seated in Sabi: the royal bird, purple for the first rank |
| Yunbi | cloud scrolls | sea green | Harbour arithmetic: eight eddies round a still centre |
| Jinmo | Sabi lotus | scarlet | The prestige house, tied to the Buddhist stele at Yeongi: the lotus, the second rank's colour |
| Mokli | landscape | pine green | 木, timber: wooded peaks, the hills that build the eastern ships |
| Hae | coiled dragon | deep blue | Coast salt and fleets, and the oldest name (the Buyeo 解): the dragon of the waters |
| Baek | wuzhu coin | ochre | Seated at Ungjin, where Muryeong lies with coins and a deed for ten thousand cash |
| Guk | chimi | black | 國, the state: the finial on every hall of state, for the house that ends in 655 |
| Ahn | monster on rocks | earth red | 安, peace, kept at Hanbat on the road to the Charcoal Pass: the guardian on the rocks |

All of it is INVENTION (CANON only once Heewon approves it).

## Where it lives

- `scripts/baekje-clan-crests.mjs` draws everything (motifs, crests, banners, `sheet.svg`/`.png`). Change a colour or a motif there and run it again. Each motif is plain paths in `currentColor`; incised lines are cut with a mask, so a motif stays one colour on any ground.
- The eight clan entries in `src/lib/people.ts` carry `crest: '/crests/baekje-clans/<clan>-crest.png'`; the wiki shows it on the clan's page and card.
