# Motion between pages

CANON (how we work). Heewon asked on 2026-12-14 for the whole app to feel animated, with things that move from page to page instead of one page replacing another.

- **Shared things travel.** `src/lib/pageFlip.ts` (GSAP Flip, called from `src/routes/+layout.svelte`) notes what is on screen before a page is left and moves each thing the next page also shows from where it was. Two elements are the same thing when they carry the same `data-flip="key"`, or are pictures of the same file. To make a new pair travel, give both the same `data-flip`; nothing else is needed.
- **The title flies out of the link that was pressed**, and the rest of the page rises a piece at a time.
- **Opt out** with `data-no-flip` (never travels) or `data-no-rise` (never rises). A page whose `main` is one canvas is left alone.
- **Never transform the page's wrapper.** A transform there re-anchors every fixed panel inside it; only single elements move.
- **Presses and pops** are in `src/app.scss`: anything pressable gives under the press (`scale`, not `transform`), dialogs and opened details pop in. They sit in `:where()`, so a component's own motion always wins.
- All of it is off when the reader's Animated setting is off, with reduced motion, and inside games.

## The wiki entry is quiet

**CANON** (Heewon, 2026-12-16: "more elegant and simple and smooth"). The wiki entry panel keeps its content and layout but draws as little as it can:

- No boxes around sections, the facts table or the looks; no rules under headings or the name. Space separates sections (about 2.9rem).
- Chips and pills are soft fills with no outline; hover changes the fill only, nothing jumps.
- Labels are in sentence case, never small capitals.
- The top bar gets its hairline only once the entry has scrolled under it. A new entry fades up 6px over 320ms (none under reduced motion).

## The wiki's portrait cards are small lit stages

**CANON** (Heewon, 2027-01-02: "make the wiki cards slightly more visually interesting especially on hover"; the design is Claude's).

- **At rest** one soft light falls behind the head and the corners go a little darker, in the card's own colour. Nothing moves by itself.
- **Under the pointer, or with the keyboard's focus,** the light wakes and leans toward the hand, the figure steps forward from its feet (7%), and the person's name stands behind them in hanja, in Stele. It takes under half a second and can be left at any moment.
- Hanja names of one to five characters only. An entry with no hanja has the light and the step.
- A finger gets the same answer while it presses; nothing stays behind after a tap. With reduced motion the light and the name show without moving.
- Only the card under the hand is touched, and only `transform` and `opacity` change. One listener serves the page (`src/lib/cardLight.ts`); the drawing is in `src/routes/wiki/+page.svelte`.
