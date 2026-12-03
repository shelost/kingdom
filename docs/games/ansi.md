# Ansi Fortress · 안시성 (`ansi`)

Shelf: Other · genre label "Tower Defense" · folder `src/lib/games/ansi/` · dev server `game-ansi` (port 5190) · realm `living` · open at `/games/ansi?preview=1`

## What it is

The siege of 645, as a defence game on the stage's own model of the fortress. Tang comes at the wall in waves; you place the defenders and hold until the cold comes.

## The MVP

**Defend**, one siege, eight waves, on the real site: `await loadSite(ctx, 'ansi', { year: 645 })`.

- **Where they come from.** Three roads, laid along the ground the site already has (read `src/lib/stage/build/ansi.ts` for the camp, the approach, the gate and the mound; the site's `labels` and `views` name the places): the road to the gate, the ladders at the east wall, and the great mound at the south-east corner.
- **Who comes.** Foot soldiers with ladders; a ram for the gate; a siege tower late on. They walk the roads on the land's own height and, reaching the wall, wear down that stretch.
- **What you place**, on marked posts along the wall walk (about fourteen), paid for with supplies that come with each wave beaten:
  - archers: quick, light, any target;
  - crossbows: slow, long, go through a rank;
  - stone-throwers: an area, the answer to a ram or a tower;
  - fire pots: burn ladders at the foot of the wall.
  A post can be raised one level, or cleared for half its cost.
- **The mound.** In the sixth wave the mound, sixty days in the building, slumps against the wall. The defenders rush it: it becomes a high post of yours, and Tang's road up it becomes the hardest of the three. This is the turn of the siege and it is in the record.
- **The cold.** In the eighth wave snow begins. Hold the wall to the end of it and Tang breaks camp: that is the win. The gate or a stretch of wall worn to nothing is the loss.
- Start, pause between waves to place and raise (a **Next wave** action), a fast-forward toggle.

`siege.ts` (no three.js) holds the wave table, costs, ranges and damage; test that every wave can be beaten with the supplies a fair player has, and that none can be beaten with nothing placed.

## Controls

- Look: drag to turn, wheel or pinch from one post up close to the whole fortress and camp in one view. A **Places** action (M) jumps to the gate, the east wall, the mound, the Tang camp and the summit.
- Place: click or tap a post, then choose from the menu that opens (what to put there, raise, clear).
- Next wave: Space or the action. Fast-forward: F or the action.

## People and place

Goguryeo defenders in red and black (`goguryeo-infantry`, `goguryeo-guard`); Tang in bright lamellar (`tang-mingguang`). Sixty or so figures on the roads at most: `makeActor(…, { crowd: true })`, and fewer on Low. Arrows, bolts and stones are instanced meshes on arcs. The commander of Ansi is never named on screen as fact (see the basis).

## Basis: mixed

- Record (the Old and New Books of Tang, the Zizhi Tongjian, and the Samguk Sagi after them): in 645 the Tang emperor Taizong besieged Ansi for about three months; his army raised an earthen mound against the south-east corner over sixty days; it collapsed onto the wall and the defenders took it and held it; with the cold coming and supplies short he withdrew, and left silk in salute to the fortress's commander.
- Not in the record: the commander's name. The histories do not give it; "Yang Manchun" appears only in much later writing. Say this on the card.
- Ours: the posts, the kinds of defender and their numbers, the eight waves. The fortress's position is itself a placed site (see its entry in `src/lib/stage/sites.ts`).

## Reuse

`loadSite` and its `height`; `makeOrbit` with a far `max` (800 m or more) and `orbit.jump`; `makeActor` crowds; `makeFx` (dust, sparks, ink for the fallen, who fade); `daylight` then the site's own light; snow as a point cloud; `sound.play('arrow')`, `'heavy'`, `'drum'`, `'gong'`; a minimap in `ctx.overlay` is welcome.

## Later

**Attack**: play Tang against a clock (the author asked for both sides; Defend comes first); sorties from the gate with `combat/fighter.ts`; cavalry; night raids; the emperor in view on his hill; more sieges on other sites (`yodong`, `daeya`).

## Watch for

- The site takes a few seconds to raise and is large. Raise it once; do not rebuild on **Again** if you can keep it (but `dispose` must still free it).
- Height: always take a figure's `y` from `site.height(x, z)`, and put posts on the wall walk's real top.
- On a phone a post is a small thing to tap: make the tap target generous and show a ring on the chosen post.
