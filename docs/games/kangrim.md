# Kangrim's Journey · 강림의 길 (`kangrim`)

Shelf: Other · genre label "2D Platformer" · folder `src/lib/games/kangrim/` · dev server `game-kangrim` (port 5188) · realm `living` · open at `/games/kangrim?preview=1`

## What it is

A side-scrolling platformer. Kangrim, a magistrate's officer, is sent to fetch the judge of the dead, and to reach him he walks west across every land there is. This is the one game that will have many levels: one for each stop of his road (`KANGRIM_ROAD` in `src/lib/kangrimRoad.ts`, seventeen of them, from the Three Hans to the Yunchu Gate).

## The MVP

The first level only, **The Three Hans**, two to three minutes long, with everything a platformer needs to feel right.

- **Movement:** run with a little build-up and slide, a jump whose height follows how long the button is held, a moment's grace after leaving a ledge and a jump pressed just before landing still counts. This is the game; spend time on it.
- **The red cord:** his reaper's cord flicks out a short way ahead. It binds a road ghost (a small restless spirit; bound, it becomes a knot of red thread and then motes) and it catches hooks to swing across a gap.
- **Things on the road:** road money (노잣돈) to gather; rice cakes (시루떡) his wife packed, three of them, each given to a hungry guardian who then lets him by or lifts him somewhere; pits and water; moving ferry rafts; a mountain pass with falling stones.
- Three lives' worth of hearts, checkpoints at stone markers, and a gate at the west end: through it is the win. Out of hearts is the loss.
- **Levels are data.** A level is a file of rows of characters (ground, platform, coin, ghost, guardian, hook, checkpoint, gate) plus a backdrop name; `levels/samhan.ts` is the first. The engine reads any such file, so the sixteen to come are level design, not code.

`physics.ts` (no three.js) holds movement and collision against the tile grid; test the jump arc, ledge grace, one-way platforms and that the level can be finished (a scripted run of inputs reaches the gate).

## Controls

- Run: A and D or the arrows; left thumb. Jump: Space or W; **Jump**. Cord: J or K; **Cord**. Give a rice cake: E near a guardian; **Give**.
- The camera follows with a little lead in the direction he runs. Wheel or pinch pulls back to see a long stretch of the level; a **Road** action (M) shows the seventeen stops with the first lit, and from it he can return to any checkpoint he has reached.

## People and place

`makeActor('kangrim')` seen from the side, in the hall's dress with the red cord. The Three Hans are the living world in full colour: thatched roofs, rice terraces, a river, pines, a mountain pass, the sea behind. Three layers of distance moving at different speeds give the depth. Later levels reach the Dead, which sits on black; not yet.

Read the `kangrim` and `haewonmek` entries in `worlds/king-for-all/wiki/entries` and the captions in `kangrimRoad.ts` for the tone: grave, dry, a man doing a hard errand. The road ghosts are not comic monsters.

## Basis: legend

The *Chasa bonpuri* (차사본풀이), a shaman epic of Jeju: Kangrim, the magistrate's man, is ordered to bring King Yumla from the land of the dead; his wife gives him rice cake and road money; he gives the cake to those he meets and is shown the way; he binds Yumla with the red cord, and in the end becomes the reaper who fetches the dead. The lands he crosses going west are the chronicle's own map of the world.

## Reuse

`makeActor` (its `air` state for jumps, `throw` for the cord, `bow` for a gift); `daylight`; `painted` for backdrops; `makeFx` (dust on landing, motes for a bound ghost, petals at the gate); `sound.play('jump')`, `'land'`, `'coin'`, `'good'`; `sound.music('kangrim')` if it exists.

**The side-on kit.** Write `sideon.ts` with none of Kangrim's rules in it: the camera that follows along a plane, layers of backdrop that slide by depth, and a builder that turns a tile grid into ground and platforms with the right faces. Samhan Brawl will stand on it.

## Later

The other sixteen levels, each land with its own rule (air, earth, fire, water, the twelve passes, the three rivers, the fork, Mujangsung's spring, the pond he must leap into); Haewonmek as a second player; a world map between levels; boss guardians.

## Watch for

- Feel before content. A short level that controls beautifully beats a long one that floats.
- A 3D figure seen side-on must still read: turn him a little toward the camera, keep the cord bright, and give him a clear shadow under his feet so landings can be judged.
- Phones on their side are the natural shape; upright must still work (pull the camera back).
