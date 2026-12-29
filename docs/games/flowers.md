# Hallakgungi's Flower Fields · 할락궁이의 꽃밭 (`flowers`)

Shelf: Other · genre label "Farming Sim" (the author left the genre open; this is a proposal) · folder `src/lib/games/flowers/` · dev server `game-flowers` (port 5193) · realm `flower` · open at `/games/flowers?preview=1`

## What it is

A farming game in the Western Flower Field, where the flowers that raise the dead grow in the same rows as the flower that ends a family. You are Hallakgungi, the boy who keeps them.

## The MVP

One field of nine beds, one request, no way to lose.

- **A bed** goes through its work in order: till it, sow it, water it, weed it as it grows, and gather the bloom. A flower takes about half a minute from seed and wants water twice; left dry it droops and waits, it does not die.
- **Five flowers to grow** at first, the ones that bring a person back, which must be given in their order: Bone-Hone (뼈살이꽃), Flesh-Refresh (살살이꽃), Blood-Flood (피살이꽃), Breath-Undeath (숨살이꽃), Soul-Whole (혼살이꽃). Names, colours and natures are in `src/lib/flowers.ts` (`FLOWER_DEFS`); use them as written.
- **Water** comes from the spring at the field's edge, carried in a jar that holds three beds' worth.
- **The request.** Bari waits at the gate: she has walked the western road for the flowers that will raise her parents. She asks for the five, one of each. Bring them to her in order and the field's day is done: that is the ending, with the time it took and the blooms wasted as the tally.
- The children who died before fifteen tend the beds here until they go on: three or four small figures who walk the rows and now and then water a bed for you. They are gentle company, not a mechanic to manage.

`beds.ts` (no three.js) holds a bed's stages, growth and needs; test the stages, that a dry bed waits, and that the request can only be filled in order.

## Controls

- Walk: W A S D or left thumb. Work the bed in front: Space or J; **Work** (it does the next thing the bed needs). Choose the seed: K cycles; **Seed**. Fill the jar at the spring: the same Work button there.
- A tap on a bed walks him there and works it.
- Look: drag; wheel or pinch from his shoulder up to the whole field. A **Places** action (M) jumps to the beds, the spring and the gate.

## People and place

`makeActor('hallakgungi')`: a boy, younger than the grown twins. `bari` at the gate. Children as plain small figures (`scale` about 0.7). The place is a long island in the Ocean of Life (see `flowerfield` in `src/lib/stage/sites.ts` and its builder in `src/lib/stage/build/realms.ts`): use `daylight(ctx, 'flower')` and build the nine beds as your own small scene with the sea beyond; the stage's flower models and colours are in `realms.ts` and `attireProps.ts`.

Each flower must be known by its colour and shape from across the field, as each person is by their dress.

## Basis: legend

The *Igong bonpuri* (이공본풀이), a shaman epic of Jeju: Hallakgungi becomes the Flower Warden of the Western Flower Field; with its flowers he brings his mother back to life and brings ruin on the house that killed her. In the Princess Bari epic she fetches the life-flowers and the medicinal water for her parents. The nine beds, the growing times and the day's request are ours.

## Reuse

`makeActor` with `pick`, `place`, `carry`, `bow`; `daylight(ctx, 'flower')`; `groundPlane('grass')` and `painted`; `makeFx` (petals on gathering, motes); `sound.play('good')`, `'splash'`, `'bell'`.

## Later

The curse blooms (laugh, cry, fight, flame, ruin) and the rule that ruin must be grown too; Samsin's Life Flower, one bloom for one person; the three waters; more beds and seasons; requests from the other courts; the whole island as the site (`loadSite(ctx, 'flowerfield', …)`).

## Watch for

- This is the quiet game. No timer on screen while playing, no fail state, soft sound. The pleasure is rows coming into bloom.
- The work must be legible: a bed shows by its look what it needs next (dry soil, a seed mound, a dark wet patch, weeds, a bud, a bloom), with a small mark over it from far zoom.
- Bari and the dead children: plain and tender, never cute. Read the `bari` entry in `worlds/king-for-all/wiki/entries` before writing her a line; list any line you write as a draft for the author.
