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
- All strokes in a character keep one weight (see Nine weights for the weights themselves).
- Corners and stroke ends are rounded. Characters with many strokes are rounded less, so their small spaces stay open.
- The edge is lightly worn.

## Where it shows

The variable `--stele` in `src/app.scss` is `'Stele', 'Noto Serif KR', serif`. Stele holds only hanja, so Hangul and Latin in the same line fall through to Noto Serif KR. It is used for:

- record quotes from Korean books and stones (`RecordQuote`, through `--record-face` on `RecordOriginal`), and the Imsin oath stone;
- part and division titles;
- hanja on person cards from the Samhan, god cards, term cards and hanja name glosses.

The page `/font` shows it: a specimen, a tester, the four sources side by side and every character.

**Tang and Yamato keep their own faces.** Chinese and Japanese records, and Tang and Yamato person cards, stay in the printed face (Noto Serif KR). The brush faces (Yuji Boku, LXGW WenKai) stay where they are.

## Nine weights

**CANON** (Heewon, 2026-12-12: "a lot more font stroke options, from very thin to very bold"). Stele comes in nine weights, Thin 100 to Black 900, as the family **Stele Stroke**.

- **Bold (700) is Stele as first drawn**, and it is the face the site still sets as `Stele` everywhere. Nothing on the site changed when the weights were added. The components that already ask for `font-weight` 500 to 900 on `--stele` get the same single face as before; to move one onto a real weight, give it `font-family: 'Stele Stroke', 'Noto Serif KR'` and the weight you want.
- The lighter weights (100 to 600) are drawn from the thin cuts of the rounded source fonts (Chiron GoRound TC runs 200 to 900; Kiwi Maru has 300 to 500) and the heavier ones (800, 900) from the heavy ones, plus a push on the edge. A weight is **not** the Bold outline with its edge moved in or out: that was tried first and it left blobs where strokes meet. Stick and Shippori Antique B1 have one weight each, so only Bold, ExtraBold and Black use them.
- The ink steps are even: against Bold, about 0.30, 0.40, 0.50, 0.59, 0.71, 0.84, then 1.00, 1.17, 1.29 (median over a sample of 40 characters).
- Busy characters are pushed out less in the heaviest weights, so 鬱 and 龍 keep their small spaces. In Black they are nearly full. That is the limit of the weight.
- Bold's outlines differ from the first build by under 2% in ink (the variable Chiron instance draws a hair differently), and it now includes the 27 hanja added to the story since.
- `/font` shows all nine. The page loads `src/lib/styles/stele-weights.css`, which no other page does.
- **Downloads:** `pnpm stele-font` also writes one whole TTF per weight to `scripts/.cache/stele-font/download/` (not committed), named `Stele-Thin.ttf` through `Stele-Black.ttf`, for installing in design tools. Hanja only.

## How it is made

`pnpm stele-font` (in `scripts/stele-font/`) rebuilds it. Run it after adding new hanja to the story; until then, new characters show in Noto Serif KR.

- The build averages four open fonts for Bold: Stick, Shippori Antique B1, Kiwi Maru and Chiron GoRound TC. Each character is first stretched to fill its square. The other weights average only the fonts that have that weight.
- The build then rounds the corners and wears the edge, and traces the outlines.
- It writes WOFF files to `static/fonts/stele/`, plus `src/lib/styles/stele-font.css`; the eight other weights go to `static/fonts/stele/weights/` with `src/lib/styles/stele-weights.css`. A full run draws every character nine times and takes about four minutes.
- The recipe lives at the top of `glyphs.html`.

The output is under the SIL Open Font License, like its four sources (`static/fonts/stele/OFL.txt`). A page loads only the files that hold its characters.
