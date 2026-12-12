---
title: Stele, the face for Korean hanja
korean: 비석체
eyebrow: Square, round-cornered, older than kaishu; Tang and Yamato write differently
order: 4
---

**CANON** (Heewon, 2026-12-11). Hanja written by Koreans are set in **Stele**, a face we made for the chronicle. Heewon chose its look step by step and named it.

## Why

Korean, Tang and Yamato writing all use hanja, and in a common printed face they look the same. Stele gives the Samhan their own hand, the way their own dress and crowns do. It looks back to the **Gwanggaeto stele** (414): square characters that fill their boxes, older than regular script (kaishu) but not seal script, with even strokes and corners worn round by the chisel and the weather.

- The Gwanggaeto stele and its square hand are **RECORD** (the stone at Ji'an, Jilin).
- Stele the font is **INVENTION**: a modern face in the spirit of that hand. It is not a tracing of the stone.

## What it looks like

- Every character fills a square, so a line of hanja reads like a row of Hangul blocks.
- All strokes have one weight.
- Corners and stroke ends are rounded. Characters with many strokes are rounded less, so their small spaces stay open.
- The edge is lightly worn.

## Where it shows

The variable `--stele` in `src/app.scss` is `'Stele', 'Noto Serif KR', serif`. Stele holds only hanja, so Hangul and Latin in the same line fall through to Noto Serif KR. It is used for:

- record quotes from Korean books and stones (`RecordQuote`, through `--record-face` on `RecordOriginal`), and the Imsin oath stone;
- part and division titles;
- hanja on person cards from the Samhan, god cards, term cards and hanja name glosses.

The page `/font` shows it: a specimen, a tester, the four sources side by side and every character.

**Tang and Yamato keep their own faces.** Chinese and Japanese records, and Tang and Yamato person cards, stay in the printed face (Noto Serif KR). The brush faces (Yuji Boku, LXGW WenKai) stay where they are.

## How it is made

`pnpm stele-font` (in `scripts/stele-font/`) rebuilds it. Run it after adding new hanja to the story; until then, new characters show in Noto Serif KR.

- The build averages four open fonts: Stick, Shippori Antique B1, Kiwi Maru and Chiron GoRound TC. Each character is first stretched to fill its square.
- The build then rounds the corners and wears the edge, and traces the outlines.
- It writes WOFF files to `static/fonts/stele/`, plus `src/lib/styles/stele-font.css`.
- The recipe lives at the top of `glyphs.html`.

The output is under the SIL Open Font License, like its four sources (`static/fonts/stele/OFL.txt`). A page loads only the files that hold its characters.
