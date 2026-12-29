# Haewonmek's Mission · 해원맥의 소임 (`mission`)

Shelf: Other · genre label "Seek & Find" (the author left the genre open; this is a proposal) · folder `src/lib/games/mission/` · dev server `game-mission` (port 5192) · realm `living` · open at `/games/mission?preview=1`

## What it is

The grim reapers' game: finding the right people quickly. The reaper Haewonmek comes to a market town at dusk with the red warrant: names, each with an age and a trade. Bring those souls, and only those, to the road before the light goes.

## The MVP

One town square, one warrant of five names, two minutes.

- **The square** holds about forty people going about the end of a market day: walking between stalls, standing in talk, carrying things. Each has an age you can see (height, grey hair, a beard, a stoop, a child's size) and a trade you can see (what they carry or stand beside: a potter's jars, a fisher's net, a smith's hammer, a weaver's cloth, a farmer's hoe, a monk's staff).
- **The warrant** is on the HUD: five lines such as "Dolsoe, 61, potter". It gives no picture. The town has look-alikes: two potters, one grey; three fishers, one a boy.
- **Calling.** Stand by someone and call them (`a`). The chronicle's rite is: open the warrant, say the name three times, then the cut of the soul cord (read `kangrim` and `haewonmek` in `worlds/king-for-all/wiki/entries`). So a call takes a moment: the name is said three times while a ring closes. If they are on the warrant they bow, go pale and follow you. If not, the warrant burns a little: ten seconds gone, and that person turns away. Nobody screams and nobody runs: a death here is quiet.
- **The road.** Lead those you have called to the gate on the west side. All five through the gate before the time ends is the win; the light failing first is the loss. The tally is the time left and the wrong calls.
- Haewonmek runs (`d`) and the crowd parts a little for him.

`town.ts` (no three.js) holds who is in the square, the warrant and the judging; test that every warrant has exactly one match per line and that look-alikes exist.

## Controls

- Move: W A S D or left thumb. Call: Space or J (hold); **Call**. Run: Shift; **Run**.
- Look: drag; wheel or pinch from his shoulder up to the whole square from above (from there the trades can be read off the stalls). A **Places** action (M) jumps to the well, the stalls, the shrine and the gate.

## People and place

You are `makeActor('haewonmek')`. The reapers come from the Land of the Dead, which sits on black: he is the darkest figure in the square, and that is how the player always finds himself. Kangrim, who has his own game, may stand waiting at the gate.

A Silla market town, the living world in colour, in low gold light (`golden`). Townsfolk are plain figures: `makeActor({ kind, robe, height, beard, grey }, { crowd: true, seed })`, with a carried thing on `sockets.hand` or a stall beside them. The called go pale (their own materials, so not `crowd` once called: swap the figure, or make the five up front).

The worldbuilding rule: "Kangrim and Haewonmek are what a death looks like when it will not close." Grave and gentle. Names on the warrant are plain commoners' names of your own making (list them in your report); none is a person of the chronicle.

## Basis: legend

In the *Chasa bonpuri* the reapers carry a red warrant (적패지) with the names of those whose time has come, and fetch them. The town, the names, the trades and the two minutes are ours.

## Reuse

`makeActor` crowds and the `bow`, `point`, `carry` moves; `makeOrbit` with `orbit.jump`; `daylight(ctx, 'golden')`; `makeFx` (motes for a called soul); `stageProp` for the gate, a wall, the stalls' roofs; `sound.play('bell')`, `'good'`, `'bad'`.

## Later

Kangrim as a second reaper on one device (together, or racing); longer warrants; souls who hide or bargain; other towns (a Baekje port, a Goguryeo fortress town).

## Watch for

- The trades must be readable at a glance from mid zoom, and the ages too. If the player has to walk up to everyone, it is a walking game.
- Forty walking figures: keep them cheap (`crowd: true`, simple paths, no physics between them).
- The warrant on a phone: five lines must fit upright without covering the square.
