---
title: The wonders of the Sagi and the Yusa
korean: 삼국사기·삼국유사의 이적
eyebrow: Which marvels are record, which later legend, which ours
order: 12
---

The unification wars are told on two registers (see `AGENTS.md`): armies on earth, and the realms above and below answering. The marvels below are how the second register enters the war chapters. Every one carries its label, and the chronicle must keep it. Heewon asked (2026-12-09) for more of them throughout the story.

## The wonders, and what each one is

| Wonder | Where in the story | Label |
|---|---|---|
| Omens of Baekje's fall: the earth-imp's cry, the tortoise inscription, weeping trees, the river turned red | *The Fall* (Part 7) | **RECORD**: Samguk Sagi and Samguk Yusa. The tortoise line is quoted verbatim. |
| Su Dingfang fishes a dragon out of the White River from a riverside rock | *Buyeo Euija* (Part 9), the Sabi scene | **RECORD** for the rock and the fish-dragon (Yusa, which says he knelt on a riverside rock and fished an *eoryong*; the kneeling marks are the rock, Yongam). **LEGEND** for the white-horse bait, the iron hook and the diviner, and the name Joryongdae (釣龍臺, Dragon-Fishing Terrace); those are later folklore. |
| Prince Munsa goes down the wall by rope and surrenders early | same scene | **RECORD** (Sagi and Chinese histories: he told Yung the king and crown prince had fled and his uncle had crowned himself). |
| Munsa weeps at the dead dragon | same scene | **INVENTION.** |
| Gyebek, on his deepest dive, sees the dragon of the White River | *Buyeo Euija*, the 632 flashback | **INVENTION.** It makes an ironic pair with Euija's staged paper-kite dragon of 641 (also the chronicle's own staging), where Gyebek says only what is true. |
| The blood-weeping statues of Jumong and Yuhwa in Pyongyang, the last winter | *Yeon Namsan* (Part 10) | **INVENTION.** No source found. It was in a pasted AI summary; searches did not confirm it. Do not teach it as the Sagi's. |
| Myeongnang's silk temple and the Munduru rite that sinks the Tang fleet | *Xue Rengui* (Part 11) | **RECORD** (Samguk Yusa: the rite, the coloured-silk temple and the grass images of the five directions; Sacheonwangsa is then built in stone). The sinking is the Yusa's claim; the Sagi has the seventy grain ships. The chronicle shows both and does not choose. |
| Munmu as the East Sea dragon | Out of the story since 2026-12-24 (it stops while Munmu is alive); kept in `src/lib/data/archive/king-of-samhan-681-692.json` | **RECORD**: his will, quoted verbatim from the Sagi. |
| The floating mountain, the bamboo, the dragon's black jade belt, the flute Manpasikjeok | Out of the story, kept in the same file | **RECORD** (Samguk Yusa). The hollow channel under Gameunsa's floor is **RECORD** from the dig. That Munmu is *the dragon who speaks* is the Yusa's own reading ("my father the dragon, Yushin the heavenly god"). |

## How to apply

- Scene text may be playful about a wonder, but the narrator stays honest: where a wonder is legend or invention, the line says so (the Sabi scene's closing paragraph is the model: the Western record has the rock and the fish, the horse comes later).
- `quote` blocks stay verbatim. A wonder that has no verbatim source never goes into a `quote`.
- Munsa's cast entry in `src/lib/people.ts` keeps the record (rope, early surrender) in `arc` and marks the dragon scene as invention.
