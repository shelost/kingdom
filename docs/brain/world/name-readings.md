---
title: Names in Mandarin and Old Turkic
korean: 중국어·옛 튀르크어 이름
eyebrow: How a Chinese or Turkic name sounds, and how it was written on the stones
order: 23
---

**CANON** (Heewon, 2026-12-17): wiki profiles for Chinese-named people also show how the name **sounds in Mandarin**, and Turkic people also show the **Old Turkic** form. Each reading has three layers, in this order: native script, Latin transcription, the sound spelled in Hangul. Example Heewon gave: 契苾何力 / Qibi Heli / 치비허리, and in Old Turkic 𐰚𐱅𐰋𐱅⁚𐰃𐰠𐱅𐰋𐰼 / Kitbit Eltäbär / 키트비트 엘테베르.

## Where it lives

- **Mandarin:** `chinese` on `Person` in `worlds/king-for-all/wiki/entries` (type `SpokenName`). It shows as the "Mandarin" row under the name on the wiki profile, and searches by Latin (with or without tone marks) and Hangul. Banner names have a `title` layer: 白虎 / Bái Hǔ / 바이후 beside Xue Rengui, 赤龍 beside the Red Dragon, and so on. Heewon's Hangul spelling follows the sound (쉬에런구이), not the official Korean rule (쉐런구이).
- **Old Turkic:** a row in the wiki's **Names** section, in the usual names format (`src/lib/personNames.ts`, see [names and their layers](names-and-their-layers.md)): kind `alias`, label "In Old Turkic", `origin: 'turkic'`, runes in `native`, Latin in `name`, Hangul in `korean`, `truth: 'reading'`. Heewon asked for it there on 2026-12-17, modelled on Kim Yongsu's entry. The Latin and Hangul forms and the runes are also aliases, so search finds them.

## Rules

- **READING, not record.** Mandarin is today's standard sound, not what a Tang man said (the story's Tang court speaks Cantonese; see [languages](languages.md)). The Old Turkic forms are a reconstruction from the Chinese spelling: no stone names Qibi Heli or Ashina She'er. Each Turkic row carries the "A scholar's reading" seal and a note that it is Heewon's reconstruction, not checked against a Turkologist.
- **Runes are stored in reading order** (the Unicode order, first letter first) and shown right to left (`dir="rtl"` on the row's `native` span), as on the Orkhon stones. Heewon's first paste had them reversed; the stored form is the corrected one. Word divider: ⁚ (U+205A).
- The runes need a font with the Old Turkic block (Noto Sans Old Turkic). macOS has it; other devices may show boxes until the font is bundled.
- **글필하력.** Heewon wrote the White Dragon as 글필하력 (the 契 = 글 reading). The profile still names him 계필하력; 글필하력 is a search alias.

## Who has one

The Tang cast (the Four Dragons, the Four Beasts, Taizong, Gaozong, Wu Zetian, Wei Zheng, Chu Suiliang, Lady Liu), Zhang Tong, Sima Yi, Gongsun Yuan, Wang Qi, Zhang Liang and the four Daoist Lords. Turkic: the Red Dragon and the White Dragon. Ashina Simo, when he joins the cast, gets one too.
