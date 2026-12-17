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
