# Yutnori · 윷놀이, with Yeon Soryu (`yut`)

Shelf: Real Games · genre label "Board Game" · folder `src/lib/games/yut/` · dev server `game-yut` (port 5184) · realm `living` · open at `/games/yut?preview=1`

## What it is

The stick game played at the New Year: four sticks thrown, four pieces a side raced round a board of twenty-nine stations. You are Yeon Gesomun, at home, and across the mat sits Yeon Soryu, the old friend of the house who has scolded and teased him since he was a boy.

## The MVP

The whole game, once, properly. Yut is rules, and the rules are small, so "a tenth" here means one setting, one opponent and no extras, with nothing missing from the rules.

- **Throws.** Four sticks, each landing flat or round side up; the flat side comes up about six times in ten. One flat is do (도, 1 step), two gae (개, 2), three geol (걸, 3), four yut (윷, 4), none mo (모, 5). Yut and mo give another throw; throws are banked and spent one at a time, in any order.
- **The board.** Twenty stations round the edge and nine on the two diagonals, centre included. A piece that lands exactly on a corner or on the centre takes the short road from there.
- **Pieces.** Four mal each. Landing on your own piece stacks them, and they travel as one. Landing on the other side's sends theirs home to start and earns another throw. A piece is home when it passes the starting station.
- **Winning.** First to bring all four home.
- **Play.** You against Soryu, or two people passing one device (it is turn-based, so this works on a phone too). Soryu plays plainly but sensibly: take a piece if he can, go home if he can, stack when safe, take the short road, otherwise run the lead piece.
- The sticks are thrown in the air and tumble (hand-written motion is fine: decide the result first, then land them on it). The pieces are two colours of counter.

`rules.ts` holds everything above with no three.js in it, and `rules.test.ts` covers the road a piece takes from each station for each throw (corners, centre, the way home), stacking, taking, extra throws and the win.

## Controls

- Throw: Space, or the **Throw** button.
- Move: click or tap one of your pieces, then one of the lit stations it can reach. If more than one throw is banked, a row of HUD actions chooses which to spend.
- Look: drag to circle the mat, wheel or pinch to come close or stand back. A **Board** action looks straight down.

## People and place

A mat in a courtyard of the Yeon house in Pyongyang, first month of the year: Goguryeo's red-brown tile and dark timber (`stageProp`, and the builders in `src/lib/stage/build/pyongyang.ts`).

- You: `makeActor('gesomun', { weapon: 'none' })`, seated (`sit`). He is at home: the five blades are off.
- **Yeon Soryu** (`dosuryu` in `worlds/king-for-all/wiki/entries`; read the whole entry). The hall of dress has no figure for him yet. Look at his portrait, `static/ch_dosuryu.png`, and make a plain figure to match with `makeActor({ kind: 'official', robe, trim, height, beard, grey })`. Say in your report that the hall lacks him.
- **His voice** is the point of playing with him: "familiar, scolding, teasing; he has held Gesomun by the scruff since boyhood and talks like it" (반말 to Gesomun). A line when he takes a piece, when he is taken, on a mo, at the end. Goguryeo speaks the old words (folk, kin, oath, foe); Gesomun says Goguryeo, never Goryeo. Keep the lines few, and list every one in your report as a draft for the author.

Throw with the `toss` clip and set pieces with `place`.

## Basis: mixed

- Record: the Chinese histories' accounts of Baekje (the Book of Sui and the History of the Northern Dynasties) list a stick-dice game, jeopo (저포 樗蒲), among its pastimes. Whether that game was yut as played now is not known.
- Later reading, not record: that the five throws are named for Buyeo's animal offices, and that the board is a chart of the stars.
- Ours: the rules are the game as it is played today; that these two played it is invention. Yeon Soryu is the chronicle's character, built on a name: the Nihon Shoki says that after 642 Gesomun made a kinsman, Dosuryu, chief minister. Check that before you put it on the card, and leave it off if you cannot.

## Reuse

`makeActor` and the `sit`, `toss`, `place` moves; `daylight(ctx, 'day')`; `groundPlane` for the yard; `sound.play('wood')`, `'stone'`, `'good'`; `sound.music('gesomun')` if it exists.

Write the board's picking (a ray from a tap to the nearest station, lit targets, a hover ring) in `board.ts` with no yut rules in it: Baduk will use it.

## Later

Back-do and other house rules as options; teams of two; other opponents and settings (a Silla yard, a Baekje hall); the sticks on real physics; a harder Soryu.

## Watch for

- The road home: a piece on a diagonal must come out the right way; this is where yut engines go wrong. Test it.
- A phone held upright: the board must fill the width, with the banked throws and the Throw button clear of it.
