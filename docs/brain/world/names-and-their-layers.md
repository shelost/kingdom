---
title: Many names, and what -bu and -jong are
korean: 이름의 여러 겹
eyebrow: Every person has a Names table; honorific suffixes are not names
order: 16
---

**CANON** (Heewon, 2026-12-16): people in the Samhan go by several names at once, and each wiki profile shows them all in a **Names** table: what kind of name it is, what it means, who gave it, which layer of the language it comes from (native, native put into hanja by meaning or by sound, Chinese-style, Buddhist, Confucian, royal, title, epithet) and whether it is record, legend, a scholar's reading, or ours. The rows live in `src/lib/personNames.ts`; people without hand-written rows get a table built from `worlds/king-for-all/wiki/entries` (name, birth name, stages).

## -bu and -jong are suffixes, not names

**RECORD** (Samguk Sagi): 6th-century Silla men are written with an honorific suffix, 夫 (-bu) or 宗 (-jong), often both ways for the same man: 異斯夫 / 苔宗, 居柒夫 / 荒宗, 彡麥宗 / 深麥夫. The two characters spell one native suffix (some reconstruct it as -maro or -bo; a reading). The name is the part before it, and the 宗 forms show it was a native word: 苔 is moss, 荒 is rough.

**CANON**: the story drops the suffix from 6th-century names whose root has two or more syllables:

| Was | Now | Record forms kept as aliases |
|---|---|---|
| Suulbu 수을부 | Suul 수을 | 首乙夫, Sukheuljong 肅訖宗 |
| Isabu 이사부 | Isa 이사 | 異斯夫, Taejong 苔宗 |
| Geochilbu 거칠부 | Geochil 거칠 | 居柒夫, Hwangjong 荒宗 |
| Noribu 노리부 | Nori 노리 | Nojong 奴宗 |
| Sumekbu (Jinheung) | Sumek 심맥 | 彡麥宗, 深麥夫 |

Kept as they are: **Ipjong** (the root is one syllable), and **Imjong, Suljong, Yumjong, Wonjong**, because by the 7th century the suffix had fused into the name (the record writes 述宗公, with 公 added on top). Entry ids (`isabu`, `geochilbu`, `sukhuljong`, `noribu`) did not change, so old links still work. In Korean text, mind the particles when a name now ends in a consonant: 수을이, 거칠은, 심맥과.

## Yongsu, the man with a thousand names

**CANON** (Heewon, 2026-12-16), in the order he gets them:

1. **Kim Yongsu 金龍樹**: Buddhist, Nāgārjuna. Jinji's sutra name for his son, brought by the palace maid. RECORD (Samguk Yusa, "some say Yongsu").
2. **Kogasi 코가시**: native, "nose-thorn". The lane's name for him, said to be for his nose. The native form is a scholars' reading of 鼻荊; that the children used it is INVENTION.
3. **Bihyung 鼻荊**: the same word put into hanja by meaning. Jinpyung writes it down in 594 so the palace never hears "Yongsu". RECORD name (Samguk Yusa, 鼻荊郞); the reason is INVENTION.
4. **Kim Yongchun 金龍春**: Confucian, taken by himself in 602 after reading the Spring and Autumn Annals to Chunmyung on the Ghost Bridge, longing for a world without bone rank. He names Chunchu out of the same book ("I said I was saving it"). RECORD name; the reason is INVENTION.
5. **Kkotgassi 꽃갓이**: "flower child", what Dohwa really whispered at his birth: even from a rotten seed, bloom. The midwife heard Kogasi. Kangrim reads it out of the register of the dead in 654. INVENTION, and a late reveal: the wiki hides the row until the reader asks.
6. **The Ghost Child 귀자** (legend), **the Madman of Surabol**, and **Chunmyungbu 천명부**: a pun on 千名 "a thousand names" and 天明 + 夫 "Chunmyung's husband". Chunmyung coins it on the Ghost Bridge. INVENTION.

## Groups list their members by name

**CANON** (Heewon, 2026-12-16): founding circles show every member's name in a "Members by name" table (`GROUP_NAMES` in `personNames.ts`), with the source for each.

- **Nine Headmen of Gaya** (九干): all nine names and Suro's later renaming are in the Garakgukgi (Samguk Yusa). RECORD (legend in a record). The old note that "the annal never writes who they were" was wrong.
- **Six Kings of Gaya**: only Suro (Garakgukgi) and Ijinasi 伊珍阿豉 (Samguk Sagi, geography of Goryeong; aliases 內珍朱智, 惱窒朱日) have early sources. Aro, Malro, Byeokro and Goro come from clan genealogies or later lists: tagged **Late tradition**, never taught as record.
- **Six Elders of Silla**: names, peaks, departments and clans from the Samguk Yusa; the Samguk Sagi names none of the chiefs and swaps Choi and Jeong between Saryang and Bonpi.
- **Ten Attendants of Baekje**: only Ogan 烏干 and Maryeo 馬黎 are named. Eureum and Haeru, Onjo's Right Ministers, are listed but marked as not of the ten.
- **Jumong's Companions** (new group): Oi, Mari, Hyupbo out of Buyeo; Jaesa, Mugol, Mukgeo at Motun valley, with the surnames he gave them (Samguk Sagi).
- **Five Chieftains of Goguryeo**: the five departments by their Chinese-record names; no source names their chiefs at the founding.

Royal houses lead every clan list (`compareWikiEntries`), and the royal Kim house is **Silla Kim** (신라 김씨); "Surabol Kim" stays as an alias and in period dialogue.

## How the Names section looks

**CANON** (Heewon, 2026-12-16), drawn by `NameList.svelte`:

- The name is the largest thing: romanized in the title serif, hanja in Stele, Hangul in Jua (Stele draws no Hangul; Jua is its stand-in, round and even). Tang and Yamato hanja stay in the printed face.
- Three groups: **Names** (birth, childhood, chosen, religious, other), **Titles** (reign, posthumous, temple, rank), **Epithets**. Each kind has its own colour and icon.
- Origin shows as an icon: the musok crest for Korean, the Buddhist and Confucian crests for those faiths, a Stele character for the rest (字 hanja, 音 hanja for sound, 漢 Chinese, 和 Japanese, 突 Turkic).
- Truth is a seal by the name: 記 solid red for the record, outlines for 傳 legend, 解 reading, 後 late tradition, 創 ours.
- Foreign names give their own reading (Naka no Ōe, なかのおおえ) and the Korean reading of the hanja (중대형). A title such as Naka no Ōe is listed as a title, not a name.
- Origin, source and notes open on a tap; by default a row shows only the name, its reading and a few words of meaning.
