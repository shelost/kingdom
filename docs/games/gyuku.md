# Gyuku · 격구, with the Hwarang (`gyuku`)

Shelf: Real Games · genre label "Sport · Polo" · folder `src/lib/games/gyuku/` · dev server `game-gyuku` (port 5196) · realm `living` · open at `/games/gyuku?preview=1`

## What it is

Polo. Riders with long-handled sticks (jangsi) drive a wooden ball through the other side's goal posts (the gumun). Two bands of hwarang play it on the field below the palace, and you ride with one of them.

## The MVP

One match: two riders a side, to three goals or four minutes.

- **Riding.** A horse has weight: it gathers speed, turns wide at a gallop and tight at a walk, and must be reined in to stop. Spend the time here; a rider that handles well is the whole game.
- **The stroke.** Swing the stick on the side the ball is on (`swingLow`). Timing and the horse's speed set how far the ball goes; the horse's heading sets where.
- **The ball** rolls and bounces on the grass, slows, and comes off the boards at the field's edge. Hand-written physics is right for this.
- **The others.** Your one teammate and the two opponents ride by simple rules: whoever on a side is nearest the ball goes to it, the other holds a place between the ball and their own goal or ahead for a pass; a rider strikes toward the goal when they reach the ball. Riders shoulder each other off the line but do not fall.
- A goal resets everyone to the centre. Most goals at the whistle wins; level at the whistle is a draw.

`match.ts` (no three.js) holds the ball, the scoring and the riders' choices; test the bounce off the boards, a goal counted only between the posts, and that the same inputs give the same match.

## Controls

- Ride: W spurs on, S reins in, A and D turn; or the left thumb. Stroke: Space or J; **Strike**. A short burst of speed: Shift; **Spur**.
- Look: the camera rides behind and above and keeps the ball in view; drag to look about; wheel or pinch from the saddle up to the whole field. A **Places** action (M) jumps the view to either goal or the centre.

## People and place

A grass field below Wolseong with boards round it, goal posts at each end, banners, a stand with a few watchers. Both sides are hwarang, young riders of Silla in the feathered cap (the jougwan), and the two bands must be plain to tell apart from the far end of the field by their dress alone: give each band its own colour of coat and sash (find Silla's colours in the hall and in `src/lib/cardTheme.ts`). The hall has hwarang to draw on (`sadaham`, `gwanchang`); for the riders, plain figures in each band's dress are right. The watchers can be `silla-lady`, `silla-noble`, `silla-commoner`.

**The horse** is `src/lib/games/mount/horse.ts` if it exists when you start (lifted from Jumong's Escape). If it does not, look at `src/lib/games/jumong/horse.ts` and say in your report what you needed that it lacks.

## Basis: mixed

- Record: polo was played at the Tang court from the seventh century on; Balhae's envoys played it in Japan in 822; in Goryeo it was a court and army sport.
- Ours: no record puts the game in Silla. Hwarang at polo in Surabol are invention.

## Reuse

`makeActor` with the `ride` stance and `swingLow`; `daylight`; `groundPlane('grass')`; `stageProp` for the stand, the posts and a wall of Wolseong behind; `makeFx` (dust, a ring on a hard stroke); `sound.play('wood')`, `'drum'`, `'gong'`.

## Later

Three and four a side; periods and changes of end; fouls; stamina; named hwarang and their bands; a cup; two players on one device.

## Watch for

- Which side of the horse the ball is on, and whether it is in reach, must be obvious: a mark on the ball when it can be struck.
- The computer's riders must not all chase the ball in a knot.
- On a phone held upright the field is long and the screen narrow: turn the camera to look down the field's length.
