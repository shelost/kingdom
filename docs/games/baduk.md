# Baduk · 바둑, with Li Shimin (`baduk`)

Shelf: Real Games · genre label "Board Game" · folder `src/lib/games/baduk/` · dev server `game-baduk` (port 5195) · realm `living` · open at `/games/baduk?preview=1`

## What it is

A game of Go against the emperor. In 648 Kim Chunchu is in Chang'an to ask Tang for an army. The emperor Li Shimin, who wrote poems about this game, sets a board between them.

## The MVP

A nine-line board, the full rules, and an opponent worth playing.

- **Rules** (`rules.ts`, no three.js): stones are placed on the crossings in turn; a group with no liberties is taken; a stone may not be placed where it would have no liberty unless it takes something; a position may not be repeated at once (ko); two passes end the game. Count by area (stones on the board plus empty points a side wholly surrounds), with 5.5 to White for moving second. Stones that are dead must be taken before passing: say so in the help.
- **The emperor** plays by search: Monte Carlo tree search over random play-outs, a few hundred to a few thousand a move, spread over frames or in a Worker of your own so the scene never freezes. He passes when there is nothing left to gain. Three strengths by how long he thinks; you take Black.
- **The room.** A low table, a thick board, two bowls. Li Shimin sits across it (`makeActor('taizong')`, `sit`), you see Chunchu's shoulder and hand at the near side (`makeActor('chunchu')`). A stone is set down with the `place` move and a click of stone on wood. He takes a moment over a hard move.
- **A few words.** He may say a line when he takes stones, when he is taken, and at the end. Keep them few, in his voice (read `taizong` in `worlds/king-for-all/wiki/entries`: the chronicle calls him the Second Emperor), and list them in your report as drafts for the author.
- The count at the end is the result: win or loss by so many points, shown on the board (each side's area tinted).

`rules.test.ts`: capture, the suicide rule, ko, passing, and the count on a few finished boards.

## Controls

- Place: click a crossing. On a phone: tap to show the stone, tap it again to set it (a mis-tap must not lose a game).
- **Pass** and **Resign** actions. A **Board** action looks straight down; drag and wheel or pinch otherwise circle the table from across the room to close over the stones.

## People and place

The Tang court is the richest room in the chronicle: gold, vermilion, green glaze. A corner of it is enough. The stage's Daming palace builders (`src/lib/stage/build/daming.ts`, `tang.ts`) and `stageProp` can lend a screen, pillars and a lattice. Both men are in the hall's dress.

## Basis: mixed

- Record: Chunchu went to Tang in 648 and was received by the emperor Taizong (Samguk Sagi; the Old Book of Tang). Two poems on Go under Taizong's name are kept in the *Complete Tang Poems*. Go was played in the Three Kingdoms: the Samguk Sagi tells of the monk Dorim winning the trust of Baekje's King Gaero over the board.
- Ours: that these two played, and everything said over the board.

## Reuse

`makeActor` (`sit`, `place`, `talk`); `daylight` with warm tweaks for an interior; `painted` for the board's grain and lines; `sound.play('stone')`, `'wood'`; `sound.music('taizong')` if it exists. If `src/lib/games/world/tabletop.ts` exists when you start, use its picking; if not, look at `src/lib/games/yut/board.ts`.

## Later

Thirteen and nineteen lines; handicap stones as the difficulty; a strong network opponent (a CC0 KataGo net, which is a download the author must approve first); territory shown as you play; a record of the game to step back through.

## Watch for

- The count is where home-made Go programs are wrong. Test it on boards you have counted by hand.
- The search must never block a frame for long: budget a few milliseconds a frame, or use a Worker.
- Stones on a nine-line board on a phone held upright: the board should fill the width in the Board view.
