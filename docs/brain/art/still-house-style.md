---
title: The house style for stills
korean: 그림의 결
eyebrow: Heewon's chosen look, carried in words, never in pictures
order: 1
---

**Major inspiration (CANON, Heewon, 2026-12-11).** Biyam (@sjhsh352) on X is named on `/inspo` beside sloth_0326 as a major inspiration; both are described in [Korean comics as inspiration](korean-comic-inspiration.md).

**CANON** (chosen by Heewon, 2026-12-03 and 2026-12-04). The look of the chronicle's stills comes from a set of sixteen reference pictures that Heewon collected. It is now the house default: `HEEWON_STYLE` in `src/lib/promptHouse.ts`.

## What the look is

- **Line:** clean anime line with a slightly heavier outer contour. The costume is drawn plate by plate and cord by cord.
- **Shading:** two or three crisp cel tones with a soft light gradient over them; patterns printed flat on the cloth.
- **One grade per picture:** teal, violet-magenta, blood red, amber dusk, cold blue-white. The skin goes into the grade too.
- **Light:** one strong source, usually behind or beside the figure; rim light, bloom, lens flare.
- **Finish:** heavy film grain, red–cyan fringing, soft diffusion, vignette.
- **Depth:** a dark blurred foreground shape at the lens; fog or bokeh behind; particles in the air.
- **Moments:** quiet ones, mostly after the action.
- **History is researched:** lamellar with visible lacing, lettered round shields, feather caps, gold crowns, ring-pommel swords.

The full set, what each picture teaches, and the rules are in `docs/style/biyam.md`.

## Rules that never bend

- **The reference files stay local.** `static/biyam/` is gitignored and vercelignored: the repo is public and `static/` is served. Never commit or deploy them.
- **Words carry the style, not the pictures.** Never attach those files to an image generator and never run image-to-image on them.
- **Never put the artist's name in a prompt.**
- After editing `HEEWON_STYLE`, rebuild `src/lib/data/image-prompt-house.json`.

## Korean arms are worn Korean

The hwando (ring-pommel sword) **hangs from the belt on two straps, edge down**. The Japanese katana is pushed through the sash, edge up. Every Korean figure slings it; none tucks it. A figure that tucks the sword is wrong.

## Other image rules

The still rules live in `.cursor/rules/chronicle-image-style.mdc`. Starred images are never overwritten (see [Closed until their episode](../story/closed-until-their-episode.md)). Heat is gated: explicit material sits behind the Intimate toggle, and the default experience stays something you could show anyone.
