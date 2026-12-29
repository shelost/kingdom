# Haemosu's Chariot · 해모수의 오룡거 (`chariot`)

Shelf: Open World · genre label "Open World · Air" · folder `src/lib/games/chariot/` · dev server `game-chariot` (port 5186) · realm `heaven` · open at `/games/chariot?preview=1`

## What it is

The open world, by air. The sun god Haemosu flies his chariot of five dragons wherever he likes among the isles of heaven. It is the same game as Yushin's Sword (land, `/stage/walk`) and Chunchu's Ship (sea) in a third medium, and the shell's **Land · Sea · Air** switch joins the three. Play the walk first and match how it handles.

Flying is in three dimensions, like the all-range parts of Star Fox: nose up and down, bank left and right, fast and slow, a roll.

## The MVP

One sky: the stage's own Sky Palace (`await loadSite(ctx, 'skypalace', { year: 600 })`), its cloud isles, bridges and palaces, with free flight all through it.

- **Flying.** The chariot always moves forward. The stick banks and turns it, and lifts or drops the nose; it levels itself gently when the stick is let go. A boost for a few seconds on a meter that refills; a brake to slow for a tight turn; a roll that tips the car on its side through a gap and shrugs off one strike. Flying low over an isle or under a bridge must feel fast and safe to try.
- **The world to find.** The isles are named places (the site's `labels` and `views`: Haemosu's own palace with the chariot's yard, Ibiga's, Samsin's, the star terrace, the tower). Flying through the ring of light that hangs over each one "finds" it; found places fill a journal on the HUD and become places you can jump to.
- **The errand: the Sun's Round.** A course of rings of light strung between the isles, started by flying through the first gold ring at Haemosu's gate. Each ring adds time; thunderheads drift across the course and throw lightning on a beat you can read, and touching one costs the chariot's light. Sun-bolts fired ahead burn a hole through a thunderhead. All the rings before the time runs out is the win; the time gone, or the light gone, is the loss, and you are set back at the gate to fly on or try again. Nothing here is an enemy with a name.
- **The map.** A round minimap in a corner (`ctx.overlay`) that opens the whole sky as a chart of the isles; choosing a found place puts the chariot there at once. Wheel or pinch pulls the camera from close behind the car to the whole archipelago.

`air.ts` (no three.js) holds the flight arithmetic and the round's rings and clock; test turn and climb limits, the ring test, and that the seeded round can be flown in time.

## Controls

- Fly: W A S D, the arrows or the left thumb (up on the stick is nose down, as in a flying game; offer **Invert** as a HUD action and remember it with `ctx.save`).
- Sun-bolt: Space or J; **Bolt**. Boost: Shift; **Boost**. Brake: S held with K, or **Brake**. Roll: L or E; **Roll**.
- Map: M or the minimap; a **Places** action. Drag looks about; wheel or pinch zooms.

## People and place

`makeActor('haemosu')` stands in the car with the reins. The chronicle fixes the chariot (see `haemosu` in `worlds/king-for-all/wiki/entries`): a **gold sun-chariot with two spoked wheels, an open floor, a curved rail and a yoke, drawn by five dragons, jade, azure, crimson, gold and white**. The same vehicle forever. The stage's first sketch of it is `dragonChariot` in `src/lib/stage/build/realms.ts` (all gold, bodies made of spheres); build the real one here in `chariot.ts`: five long bodies that swim through the air in a wave, heads with horns and whiskers, each its own colour, traces to the yoke. This model goes back to the stage afterwards, so keep it free of game rules.

Heaven sits on white: white cloud, pale gold light (`daylight(ctx, 'heaven')`, then the site's own). The palace the site calls the Sky Lord's stands on its isle as a place; nobody is seen there and nothing is said of who keeps it.

## Basis: legend

Yi Gyubo's *Lay of King Dongmyeong* (동명왕편, 1193), quoting an older history now lost, has Haemosu come down from heaven in a chariot of five dragons, with a hundred attendants on white swans. The isles of heaven as built here, the rings and the storm are ours.

## Reuse

`loadSite` (`skypalace`) with its `height`, `labels` and `views`; `makeOrbit` for the far zoom and `orbit.jump`; `makeActor`; `makeFx` (motes for the rings, sparks for a strike, jolt); `painted` for cloud; `sound.tone` for bolts and wind, `sound.play('bell')` for a ring; `sound.music('haemosu')` if the motif exists.

## Later

The descent to the living world and the pool at Ungsim; the contest with Habek (he turns carp, deer, pheasant; Haemosu answers as otter, wolf and hawk); the swan attendants as wingmen; other skies (Taebek's crater lake, the three realms from above); passing straight from air to land and sea without a load.

## Watch for

- Depth: the player must be able to judge where the chariot is against a ring. A marker on the ring's plane, rings that brighten when lined up, and a shadow on the cloud below all help.
- Never trap the player: flying into an isle slides the chariot along it and costs a little light; flying off the edge of the sky turns it gently back.
- Five dragon bodies are many segments. Use instancing or one tube each; hold 60 frames a second with the site drawn.
- A tall phone screen is narrow: pull the camera back so the car and the next ring are both in view.
