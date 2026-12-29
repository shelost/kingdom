# Yeon's Revolt · 연개소문의 정변 (`revolt`)

Shelf: Other · genre label "Slasher" · folder `src/lib/games/revolt/` · dev server `game-revolt` (port 5187) · realm `living` · open at `/games/revolt?preview=1`

## What it is

A slasher, in ink. In 642 Yeon Gesomun, who wears five swords, learns the court means to kill him, calls a review of his troops outside the capital, and strikes first.

## The MVP

One ground: the review field south of the fortress, banquet awnings on one side, a gate on the other. Three waves of the king's guards come at him; when the third falls the gate is open and the game ends.

- Gesomun fights with `combat/fighter.ts`: a string of three cuts, a heavy blow that breaks a guard, a guard, a slip aside. Give him his own numbers in a `FighterSpec` (start from the Arena's `gesomun` in `arena/roster.ts`).
- **Five Crows.** Blows landed fill a meter. When it is full the next heavy throws all five blades out in a ring and calls them back: it strikes everyone near. This is the one new move; write it as a move of your own on top of the fighter (an area check and five blades flying out and home).
- **The guards** come four, then six, then eight, with spears and swords. No more than three press him at once; the rest circle and wait their turn, which is what makes a crowd fight fair. Use `makeDuelAi('easy')` for most and `'normal'` for a captain in each wave.
- **The Gukmu**, Goguryeo's State Shaman, stands at the altar at the field's edge. He does not cut her. A blow that would reach her stops by itself: the blade checks, he is open for a beat, and a line says so. Do not make her a fail state or a target; this is his rule, and the player feels it as his.
- His health at nothing is the loss. The fallen fade into ink (`actor.ink`); nothing lies on the ground.
- **What is not played.** The record says he killed the ministers at the banquet and then the king. The player fights armed guards only. The result card says in plain words what the record says followed (below).

## Controls

As Samhan Arena: move W A S D or left thumb; cut J/Space; heavy K/F; guard L/E; slip Shift. The camera follows behind him and can be dragged; wheel or pinch from his shoulder back to the whole field. A **Places** action (M) jumps the view between the awnings, the altar and the gate.

## People and place

`makeActor('gesomun')`: the hall's figure, five blades. Guards: `goguryeo-guard` and `goguryeo-infantry`. `gukmu` at the altar. The field is Goguryeo: red-brown tile, dark timber, the three-legged crow on the banners; `stageProp` and the Pyongyang site's builders (`src/lib/stage/build/pyongyang.ts`) have the gate and walls. Gesomun's lines use the old words (folk, kin, oath, foe); he says Goguryeo, never Goryeo.

## Basis: mixed

- Record (Samguk Sagi, annals of King Yeongnyu for 642 and the biography of Gesomun; the Tang histories agree): the ministers and the king plotted to kill him; he heard, mustered his troops as if for a review, laid a banquet south of the fortress, invited the ministers and killed them, more than a hundred; then went to the palace, killed the king, set the king's nephew on the throne (King Bojang) and took the office of mangniji himself. The same biography says he wore five swords.
- Ours: the fight with the guards as played, the sparing of the Gukmu, and the prayer at Jumong's cavern that the chronicle sets after it.

Check the names against `worlds/king-for-all/wiki/entries` (`gesomun`, `yeongnyu`, `bojang`, `gukmu`).

## Reuse

`combat/fighter.ts`, `combat/ai.ts`, `separate`; `makeFx` (ink, sparks, pool, ring, jolt); `makeActor` and its `trail`, `flash`, `ink`; `daylight(ctx, 'golden')` suits the hour; `sound.music('gesomun')` if it exists.

## Later

The palace as a second ground; throwing single blades and calling them back; guard types (shields, archers); a rank at the end; the cavern as a quiet last scene.

## Watch for

- Eight fighters each need their own materials to flash and fade: fine. Do not use `crowd: true` for them.
- Target choice: his blows go to whoever he faces. Turn him toward the nearest foe in front of the stick's direction, softly, so the player aims by moving.
- Tone. This is a massacre in the record. Keep it grave: no jokes, no score for kills, ink and silence when a wave ends.
