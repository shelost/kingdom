---
title: The languages of the world
korean: 세계의 말
eyebrow: Every people gets three layers, what they really spoke, what the story gives their mouths, and what is spoken today
order: 22
---

**CANON** (Heewon, 2026-12-13: "add a languages category and profiles to the wiki and brain to account for the richness of the world, both the historically accurate language and the language we are choosing for our own purposes here"). The wiki has a **Languages** shelf, one profile per tongue (`src/lib/languages.ts`), and each profile keeps three layers apart. The reader must never mistake the second for the first.

## The three layers

1. **Real** (RECORD where a source exists, and otherwise "unknown"): what scholars say the people spoke. For most of the Samhan this is almost nothing: names, titles, place-name glosses.
2. **The story's mouth** (CANON when Heewon chose it, **PROPOSED** until he agrees): the living tongue or dialect we give them, so a reader hears who is speaking. See [Regions today, mouths in the story](../story/regional-mouths.md). This layer is **INVENTION** by design and the wiki says so.
3. **Modern equivalent** (RECORD): the nearest living language or dialect, and where, so a reader can look up or listen to it.

Each profile also says how well the tongue is known (**attested**, **fragments** or **unknown**) and whether the mouth is CANON or PROPOSED. A profile marked PROPOSED is our suggestion; do not use it as a rule until Heewon agrees.

## What Heewon decided (2026-12-13)

| People | Real tongue | The story's mouth |
|---|---|---|
| **Baekje** | Unknown; Koreanic (disputed) | **Chungcheong** (already CANON, 2026-12-12; see [Baekje talks slow and sideways](../story/baekje-talks-sideways.md)) |
| **Silla** | Old Korean from 668; before that, names only | **Gyeongsang** (Gyeongju) |
| **Goguryeo** | Unknown; Koreanic, Japonic or its own | **The north**: Pyeongan for the late court, Hamgyeong for the marches |
| **Tang** | Middle Chinese (Chang'an) | **Cantonese**, "probably the latter" over Xi'an |
| **Malgal** | Unknown; Tungusic assumed | **Manchu** |
| **Khitan** | Para-Mongolic (extinct sister of Mongolian) | **Mongolian** |
| **The Turks** | Old Turkic (the Orkhon stones) | **Turkic** |
| **Tamla (Jeju)** | The old Tamna tongue is unknown | **Jejueo** |
| **Gaya** | Unknown; probably near Silla | Gyeongnam harbour speech (the regional note's reading) |

Where Heewon named a dialect and I added the reason (Gyeongsang for the pitch accent, Cantonese for the final stops), the reason is mine, from secondary sources. The decision is his.

### The Tang is Cantonese: say it honestly

Cantonese is not a descendant of Tang Chang'an speech. It is a southern cousin that kept more of Middle Chinese than the north did (the final stops -p, -t, -k and a richer tone system), and many Tang poems rhyme better in it than in Mandarin. Xi'an speech, the court's own ground, has lost those finals. The Sino-Korean readings (일 il, 국 guk, 십 sip) keep the Tang-era finals too, which is why Korean readers hear Cantonese as "Tang-sounding". The wiki says all of this. If Heewon prefers Xi'an, only the Tang profile and the Tang voices change. It supersedes the Xi'an line of the regional table for the Tang court; the Shandong ports and Yingzhou remain as written there.

## Proposed, not yet agreed (PROPOSED)

These are my suggestions, labelled so in the wiki. None binds until Heewon says so.

- **Buyeo, Jolbon and the Ye** (Okjeo, Dongye): the north's speech at its oldest; Dongye in the Gangwon manner, Okjeo in Hamgyeong.
- **Xianbei:** Mongolian-sounding, by the Para-Mongolic hypothesis, which rests on very sparse evidence.
- **Yamato:** Asuka in the Nara/Kansai manner and Tsukushi in Kyushu speech, both from the regional note.
- **Emishi:** Ainu is a possibility, not a finding; their speech is unknown.
- **Hayato and Kumaso:** Satsuma and Kumamoto speech; nothing was found on what they really spoke.
- **Tibet:** Lhasa Tibetan with the old spelling. **Cheonchuk:** Sanskrit for the learned register, an Indo-Aryan vernacular for the street. **Persia:** Persian for the court, Sogdian for the caravans. **The Daesik:** Hejazi Arabic for talk, Quranic Arabic for scripture. **Bulim:** Greek. **The southern seas:** Old Malay, with Khmer and Cham.

## The registers inside a tongue

[Native words and borrowed ones](native-words-and-borrowed-ones.md) holds the other axis: in Korean, **native** words are the Anglo-Saxon layer, **Sinic** words (about 57% of the dictionary, by my reading of the estimates) the Latin layer, **Sanskrit** the Greek layer. A language profile says which layer a people reaches for. The Tang's own voice is covered by [The Tang and the Turks](tang-and-the-turks.md), the Gaya's names by [Gaya names](gaya-names.md), and the peninsula's dialect map by [The Koreanic dialects](koreanic-dialects.md).

## Rules

- **Words are given as the record gives them.** Where a form is a reconstruction (Old Japanese vowels, Middle Chinese tones, Khitan), the wiki says so. Never present a reconstructed sound as heard.
- **No spelled dialect** in the story for the Samhan peoples without Heewon's say (the rule from the regional note holds). The mouth is carried in rhythm and in what is said first.
- **The three Samhan kingdoms' "real" line** must keep the scholarly dispute open: Koreanic, Japonic, its own. The wiki does not pick.
- **Never claim a modern region descends from an old people.** The wiki says the story gives them that manner; it never says the Silla spoke like Gyeongsang.
- **Starred and sourced:** every profile's facts are secondary-source (Wikipedia and the papers it cites, found 2026-12-13) or from general history. None was read in a primary text. Check the original before quoting.

## Where it shows

`src/lib/languages.ts` (the profiles, built into `PROFILES`), `src/lib/wiki.ts` (the Languages kind and its shelves), `src/lib/components/WikiDetail.svelte` (the Language block), and the wiki at `/wiki?kind=language`.
