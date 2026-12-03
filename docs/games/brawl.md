# Samhan Brawl · 삼한 난투 (`brawl`)

Shelf: Fighters · genre label "2D Fighter" · folder `src/lib/games/brawl/` · dev server `game-brawl` (port 5189) · realm `living` · open at `/games/brawl?preview=1`

## What it is

Samhan Arena's two-dimensional sibling: a platform fighter seen from the side. Nobody has a health bar. Every blow adds to a fighter's damage, the more damage the further the next blow throws them, and a fighter thrown off the stage loses a life.

## The MVP

One stage, four fighters, two on stage at a time.

- **The stage: the wall walk.** The top of a mountain fortress wall at dusk: one long main floor with a drop at each end, two wooden hoardings above it that can be jumped up through and dropped down from, and a beacon tower's ledge higher still. Fall or fly past the edge of the screen and a life is gone.
- **Moving:** run, a jump and a second jump in the air, a fast fall, dropping through a hoarding.
- **Fighting**, on the same four buttons everywhere: a quick string (`a`); a strong blow aimed with the stick, side, up or down (`b`); the fighter's own special (`c`); a guard that wears down while held (`d`). An up-and-special is the way back to the stage.
- **Damage and knock-back:** each blow has a base throw and a growth; the throw is `base + growth × damage`. Tune so that a strong blow kills at the edge near 100 and in the middle near 150.
- **Three lives each.** Last one standing wins.
- **Four fighters**, each with a clear part to play:
  - `yushin`: the all-rounder; his special is a rising cut that is also his way back.
  - `gyebek`: slow and heavy; his special is a blow that cannot be knocked out of.
  - `gesomun`: throws a blade that flies across the stage and returns.
  - `jumong`: light and quick; shoots an arrow that arcs.
- You against the computer, or two people at one keyboard (`input.player(1)`, `input.player(2)`). The computer only needs to chase, strike in range, guard sometimes and try to get back to the stage.

`rules.ts` (no three.js) holds the physics and the knock-back; test the formula, that a thrown fighter crossing the edge loses a life, the pass-through platforms, and that the same inputs give the same bout.

## Controls

Move A and D. Jump is **up** (W, or the stick pushed up), so the four buttons stay for fighting. Drop through a hoarding with down. `a` J/Space quick, `b` K strong, `c` L special, `d` Shift guard. On a phone: left thumb to move and jump, four buttons at the right thumb. The camera frames both fighters and pulls back as they part; wheel or pinch sets how close it likes to sit.

## People and place

The hall's figures (`makeActor`), seen from the side and turned a little toward the camera so the dress reads. Recognisable by clothes at the size of a thumb: check the four against each other at the far zoom. The wall can be built with `stageProp` from the stage's rampart and tower builders (`src/lib/stage/build/kit.ts`, `fortress.ts`).

## Basis: invention

None of this happened, and most of these people lived centuries apart (Jumong in the first century BC, the other three in the seventh AD). Dress and arms are the chronicle's. Say so on the card.

## Reuse

`makeActor` with the clips `slash1 slash2 thrust heavy sweep kick shoot throw hit blockhit fall rise dodge cheer`; `makeFx` (ink, sparks, ring on a launch, jolt); `daylight(ctx, 'golden')`; the Arena's `roster.ts` (`src/lib/games/arena/roster.ts`) for tints, motifs and each fighter's character. If `src/lib/games/world/sideon.ts` exists when you start, stand on it; if it does not, look at `src/lib/games/kangrim/sideon.ts` and say in your report what you needed that it lacks.

This game does **not** use `combat/fighter.ts`: that is ground combat in three dimensions. The Brawl has its own rules.

## Later

Up to four on stage; more fighters and stages; items; ledge grabs; dodges and rolls; team play; a training room with the numbers showing.

## Watch for

- Readability at speed: a launch needs a ring, a trail and a moment's freeze so the eye keeps up.
- The edges: a fighter off screen needs a marker pointing to them.
- Two at one keyboard is only offered where there is a keyboard (as the Arena does).
