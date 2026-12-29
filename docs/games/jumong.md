# Jumong's Escape · 주몽의 탈출 (`jumong`)

Shelf: Other · genre label "Endless Runner" · folder `src/lib/games/jumong/` · dev server `game-jumong` (port 5185) · realm `living` · open at `/games/jumong?preview=1`

## What it is

A runner. Jumong rides south out of Buyeo with Prince Deso's horsemen behind him, and the road ends at a river with no bridge.

## The MVP

One ride of about ninety seconds, from the palace road to the river.

- **The road** runs into the screen in three lanes. Jumong gallops by himself and the pace climbs. Things come at him: fallen trees to jump, rocks and carts to ride round, a stream to leap. The layout comes from `rng(seed)`, so the ride is the same each time and can be learned.
- **The chase.** A meter shows the gap to the riders behind. A stumble (hitting something) costs speed and closes the gap; clean riding opens it again, slowly. When the gap is nearly gone a rider draws level in the next lane.
- **The shot.** Jumong turns in the saddle and shoots behind him, the way the hunters do on the tomb walls. A hit on a rider who has drawn level throws the chase back. Arrows are few; quivers lie on the road.
- **The five grains** his mother sent lie along the road too: they are the score.
- **The river.** At the end of the road the water is in front and the riders behind. He calls to the river, fish and turtles rise into a bridge, he crosses, it sinks behind him. That is the win; it plays by itself for a few seconds. Caught before the river is the loss.

`run.ts` holds the lane, jump, gap and obstacle rules without three.js; test the gap arithmetic and that the seeded course is always passable.

## Controls

- Lanes: A and D or the arrows; on a phone, tap the left or right side of the screen (or flick the stick).
- Jump: Space or W; **Jump** button.
- Shoot behind: K or F; **Shoot** button.
- The camera sits behind and above the horse. Wheel or pinch pulls it back to see more road.

## People and place

`makeActor('jumong')` with his crow-bow (dark recurve, red grip, red ribbons at the tips). Pursuers are Buyeo riders in white (`buyeo-white` is Buyeo dress in the hall; Buyeo wears white) led by `daeso`, whom the chronicle spells **Deso**. Read the `jumong`, `daeso`, `oi`, `mari`, `hyupbo`, `yuhwa` and `geumwa` entries in `worlds/king-for-all/wiki/entries`: in the chronicle's telling the three friends split from Jumong in the pines before the river and he crosses alone. So the ride can open with four horses and end with one.

The land is Buyeo: a wide northern plain, pine woods, then the river. No mountains of the south.

## Basis: mixed (a legend that is in the record)

- Record: the Gwanggaeto stele (414) says the founder fled south from Buyeo and, at the Eomni river, called on the water as son of Heaven and grandson of the river god, and reeds and turtles made him a bridge. The Samguk Sagi (1145) tells the same flight with three companions, Oi, Mari and Hyupbo, pursuing horsemen, and fish and turtles.
- Ours: the lanes, the things on the road, the grains to gather and the shots behind.

## Reuse

`makeActor` with the `ride` stance and the `shoot` clip; `daylight`; `groundPlane`; `makeFx` (dust under the hooves, motes at the river); `sound.play('arrow')`, `'jump'`, `'land'`, `'splash'`; `sound.music('jumong')` if `src/lib/leitmotifs.ts` has it.

**The horse.** There is no horse to ride yet. Build one in `horse.ts`: body, neck, head, four two-jointed legs, mane and tail, with stand, walk, trot and gallop cycles driven by a speed, and a seat for a rider. Take the look from the chronicle's own small, sturdy horse in `src/lib/stage/build/people.ts` (`riderParts`). Keep every rule of this game out of that file: Gyuku will ride the same horse.

## Later

Ducking under branches; the three friends as riders beside you who peel away; weather; night; an endless mode after the river; a duel with Deso at the bank.

## Watch for

- Speed must read: ground texture streaming past, dust, a camera that shakes a little at the gallop, trees close to the road.
- Fairness: every obstacle must be seen at least a second before it arrives, at the fastest pace, on a phone.
