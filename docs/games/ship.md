# Chunchu's Ship · 춘추의 배 (`ship`)

Shelf: Open World · genre label "Open World · Sea" · folder `src/lib/games/ship/` · dev server `game-ship` (port 5191) · realm `living` · open at `/games/ship?preview=1`

## What it is

The open world, by sea. In 648 Kim Chunchu is coming home from Tang with the alliance in his sleeve when Goguryeo patrol ships find his party. His attendant On Gunhae puts on Chunchu's high cap and robes and sits in the great ship; Chunchu leaves in a small boat. You sail the small boat, anywhere on that sea.

It is the same game as Yushin's Sword (land, `/stage/walk`) and Haemosu's Chariot (air) in another medium, and the shell's **Land · Sea · Air** switch joins the three. Play the walk first and match how it handles.

## The MVP

One sea, a few kilometres across: open water, a scatter of islands and reefs, banks of fog, and the Silla coast along the east side with its harbour and beacon.

- **The boat** has a steering oar and a sail. More sail is more speed and more to be seen by; less sail is slow and low. The wind blows from one quarter and matters simply: fastest across it, slow into it, never a dead stop, and an arrow on the HUD always shows where it is from.
- **The patrols.** Goguryeo warships under oars row their beats between the islands, each with a cone of sight drawn on the water. In a cone for more than a breath and that ship comes for you: faster than you in a burst, slower to turn. A ram or a rock takes one of the hull's three planks.
- **Hiding.** Inside a fog bank you cannot be seen, and you cannot see far. Islands break a line of sight.
- **The world to find.** Islands, coves, a fishing village, the wreck of an older ship: named places that go into a journal when you first reach them, each with a line about what is known of this sea. Reached places can be jumped to.
- **The errand: home.** For the first minute the patrols crowd the great ship behind you (a timer on the HUD in On Gunhae's name); when it runs out they spread to search. Bring the boat to the beacon on the Silla shore and that is the win, with the time and the planks left as the tally. The hull gone, or grappled and held, is the loss: you are put back beside the great ship to try again. The game does not show what happens aboard the great ship; the card says it.
- **The map.** A round minimap in a corner (`ctx.overlay`) that opens a chart of the whole sea with the patrols you have seen. Choosing a reached place puts the boat there at once, except while a patrol has you in sight. Wheel or pinch pulls the camera from the stern up to the whole sea.

`sea.ts` (no three.js) holds the sailing arithmetic, sight and chase; test speed by angle to the wind, that fog and islands block sight, and that the seeded crossing can be made.

## Controls

- Steer: A and D, or the left thumb. Sail: W lets it out, S takes it in; **Sail +** and **Sail −**.
- Map: M or the minimap; a **Places** action. Drag looks about; wheel or pinch zooms.

## People and place

`makeActor('chunchu')` at the steering oar, without the high cap: he gave it away. Read the `chunchu` and `ongunhae` entries in `worlds/king-for-all/wiki/entries`. The boats are the stage's own (`src/lib/stage/build/boats.ts`: `skiff`, `silla`, `goguryeo`); the hull, mast and oar shapes are in `buildBoat` there. If you need a boat as a single group to steer, ask for it to be exported, or copy the shapes into your folder and say so in your report. The sea is a wide plane with moving normals, a low sun, far islands; dusk suits it (`golden`).

## Basis: record and invention

Record: Samguk Sagi, Silla annals, second year of Queen Jindeok (648): on the way home from Tang, Chunchu met Goguryeo patrol soldiers at sea. On Gunhae, of his party, put on a high cap and great robes and sat up in the ship; the patrol took him for Chunchu and killed him. Chunchu came through in a small boat. The queen grieved and raised On Gunhae in rank after his death.

Ours: the wind, the fog, the islands, the places to find and the routes. On Gunhae's death is told on the card, not shown and not played.

## Reuse

`makeActor`; `makeOrbit` for the far zoom and `orbit.jump`; `daylight(ctx, 'golden')`; `painted` for water; `makeFx` (spray, a ring on a ram, jolt); `sound.play('splash')`, `'wood'`, `'drum'` for the patrols' oar beat; `sound.music('chunchu')` if it exists.

## Later

Harbours to land at and people to meet there; the outward voyage to Tang; storms and night; the Tang fleet of 660 as another errand; passing straight from sea to land and air without a load.

## Watch for

- The sight cones are the game: what is drawn must be what is checked, and they must read from the far zoom.
- Sailing must be kind. If the player has to fight the wind, the wind is wrong.
- The tone of the card. A man dies in the player's place so that this boat can leave. Say it once, plainly.
