# Games: the contract

Every game on `/games` is built to this page. Read it whole before writing a line, then read your own brief in `docs/games/<id>.md`. `AGENTS.md` and the style rules in `.cursor/rules/*.mdc` still bind (the worldbuilding rule above all).

The worked example is **Samhan Arena** (`src/lib/games/arena/`): a `meta.ts`, a `game.ts`, a data file, nothing else. The smallest example is the cast studio (`src/lib/games/studio/`). Read both.

## How we are building: playable first

The author's instruction: a playable version of every game first, at about a tenth of where it is going, then passes that deepen it. So an MVP is:

- **one** arena or level (Kangrim's Journey is the only game that will grow more levels, and it also starts with one);
- the core loop, start to finish, with a way to win and a way to lose (or an ending tally, where the brief says a game has no loss);
- keyboard and mouse on a desktop, thumbs on a phone, upright and on its side;
- every word in English and Korean;
- the basis note: what is record, what is legend, what we invented.

Do not build menus of modes, unlock trees, save slots, cut-scenes or a second level. Do make the one loop feel good: weight, timing, sound, a camera that shows what matters. Your brief lists what comes later so you can leave room for it; do not build it now.

## The fifteen games, on four shelves

The author set the names, the genre label on each card and the shelves. They are already written into each game's `meta.ts`; do not rename a game, move it or change its genre.

| Shelf | Game | Genre label | Folder |
|---|---|---|---|
| **Fighters** · 대전 | Samhan Arena · 삼한 겨루기 | 3D Fighter | `arena` (built) |
| | Samhan Brawl · 삼한 난투 | 2D Fighter | `brawl` |
| **Open World** · 열린 세계 | Yushin's Sword · 유신의 검 | Open World · Land | `sword` (built; plays at `/stage/walk`) |
| | Chunchu's Ship · 춘추의 배 | Open World · Sea | `ship` |
| | Haemosu's Chariot · 해모수의 오룡거 | Open World · Air | `chariot` |
| **Other** · 기타 | Kangrim's Journey · 강림의 길 | 2D Platformer | `kangrim` |
| | Haewonmek's Mission · 해원맥의 소임 | Seek & Find | `mission` |
| | Hallakgungi's Flower Fields · 할락궁이의 꽃밭 | Farming Sim | `flowers` |
| | Jumong's Escape · 주몽의 탈출 | Endless Runner | `jumong` |
| | Yeon's Revolt · 연개소문의 정변 | Slasher | `revolt` |
| | Ansi Fortress · 안시성 | Tower Defense | `ansi` |
| | Pavilion of the Gods · 신들의 정자 | Simulated MMO | `pavilion` |
| **Real Games** · 전통 놀이 | Yutnori · 윷놀이 (with Yeon Soryu) | Board Game | `yut` |
| | Baduk · 바둑 (with Li Shimin) | Board Game | `baduk` |
| | Gyuku · 격구 (with the Hwarang) | Sport · Polo | `gyuku` |

**The open world is one game in three mediums.** Land, sea and air are the same kind of play in different places: you go where you like, the camera pulls back from your shoulder to the whole country, a map of named places takes you to any of them at once, and there are things to find and people to meet, with one errand that can be won or lost. The shell puts a **Land · Sea · Air** switch in the top bar of all three (`ui/WorldSwitch.svelte`, driven by `category: 'open'` and `medium` in the meta), so a player steps from one to the next without going back to the hub. If you build the sea or the air, play Yushin's Sword first (`/stage/walk`) and match how it handles: the far zoom, the round minimap that opens a full map, the instant jumps, the free pointer.

## Where things live

```
src/lib/games/
  catalog.ts          the hub's list: every ./<id>/meta.ts, found by a glob (never edited)
  core/               types (the contract), run (the loop), input, camera, audio, labels
  ui/GameShell.svelte the frame every game plays in
  world/kit.ts        sky, sun, ground, painted textures, a seeded random stream
  world/fx.ts         ink, sparks, petals, dust, rings, camera shake
  world/site.ts       stand a game on one of the 3D stage's sites
  world/props.ts      lend any stage-kit model to a game as a prop
  cast/               the hall of dress as moving figures: actor, moves (stances and clips), kits
  combat/             close combat on flat ground (fighter) and a mind for it (ai)
  <id>/               ONE GAME: meta.ts, game.ts, and whatever else it needs
static/games/<id>/    a game's own files, if it has any
docs/games/<id>.md    the brief
```

**You write only in `src/lib/games/<id>/` and `static/games/<id>/`.** Nothing else: not the core, not the cast, not the stage, not `package.json`, not another game. That is what lets thirteen games be built at once. If shared code is wrong or missing something, ask (see "Asking for a change" below).

No new packages and no downloads. Everything on screen is built in code from what the repo already has. (The author approves each outside file by name and size; that is not yours to arrange.)

## A game in two files

`meta.ts` is what the hub and the title card show. It must not import three.js or your game code except through `load`, so the hub stays light. **Yours already exists**, with the name, genre, shelf, blurb, basis note, icon and colour filled in: add `controls`, `touch` and `load`, improve the blurb and the basis note as you learn the game (keep every claim of record true), and leave the name, genre and shelf alone.

```ts
import type { GameMeta } from '../core/types';

const meta: GameMeta = {
	id: 'yut',                       // the folder name and the address: /games/yut
	en: 'Yutnori',
	ko: '윷놀이',
	blurb: { en: 'One sentence for the card.', ko: '카드에 실릴 한 문장.' },
	genre: { en: 'Board Game', ko: '판놀이' },          // the label on the card: set by the author
	category: 'real',                // the shelf: fighters, open, other, real
	with: { en: 'with Yeon Soryu', ko: '연소류와 함께' },  // real games: who you play with
	// medium: { en: 'Sea', ko: '바다' },               // open-world games: land, sea or air
	basis: { kind: 'mixed', en: 'What is record, legend and invention here.', ko: '…' },
	icon: 'casino',                  // a Material Symbols name
	tint: '#c99424',
	status: 'soon',                  // 'ready' in your last commit, when the checklist below is true
	order: 130,
	realm: 'living',                 // 'heaven' sits on white, 'dead' on black
	controls: [
		{ keys: 'W A S D', touch: { en: 'Left thumb', ko: '왼손 엄지' }, en: 'move', ko: '이동' },
		{ keys: 'Space', touch: { en: 'Throw', ko: '던지기' }, en: 'throw the sticks', ko: '윷 던지기' },
		{ keys: 'M', touch: null, en: 'the map', ko: '지도' }          // touch: null = a phone has no such control
	],
	touch: { stick: true, look: true, buttons: [{ id: 'a', en: 'Throw', ko: '던지기' }] },
	load: () => import('./game')
};
export default meta;
```

`game.ts` exports `start(ctx)`, which builds the scene and returns a handle:

```ts
import { L, type GameContext, type GameHandle } from '../core/types';

export function start(ctx: GameContext): GameHandle {      // may be async
	const { scene, camera, input, hud, sound } = ctx;
	// build the world, add it to `scene`
	return {
		update(dt, t) { /* one frame: read input, step the rules, move things, place the camera, set the HUD */ },
		act(id, arg) { /* a HUD button or a menu choice */ },
		debug: () => ({ /* phase, scores, positions: what a check needs to read */ }),
		dispose() { /* free everything you made */ }
	};
}
```

While `status` is `'soon'` the hub shows your card as "Being built" and the game opens only at `/games/<id>?preview=1`. That is how you land work on `main` early without showing anyone a half-built game.

## What the shell does, so you do not

`GameShell` and `core/run.ts` own: the canvas and renderer (ACES tone mapping, soft shadows), the loop (`dt` is capped at 1/20 s; nothing runs while paused), resizing, the pause key (Esc or P) and pause card, the title card (your blurb, basis note and controls, with **Begin**), the result card (**Again**, **All games**), sound on and off, quality (Low, Medium, High), full screen, the thumb stick and buttons on a phone, and tidying the scene when the game ends or restarts.

So a game **never**: calls `requestAnimationFrame`; listens to the window or the canvas itself; sizes the canvas; draws its own title, pause or result screens; hides or locks the pointer (`requestPointerLock` and `cursor: none` are banned in every game: the cursor is always on screen).

**Again** runs `dispose()` and then `start(ctx)` afresh, so `start` must build everything from nothing each time and `dispose` must free it all.

## The context

| | |
|---|---|
| `ctx.scene`, `ctx.camera`, `ctx.renderer` | Yours for the length of the game. The camera starts at 55° and 0.1–4000 m. |
| `ctx.input` | Below. |
| `ctx.hud` | Below. `hud.set(patch)`, `hud.toast(text)`, `hud.banner(text)`. |
| `ctx.labels` | Words pinned to things in the world: `labels.add(object or point, text, { lift, kind, color, life, far })`, `labels.pop(point, '12', colour)` for a number that floats up. Kinds: `name`, `hit`, `mark`, `say`. |
| `ctx.overlay` | An element over the canvas and under the shell's chrome, for what the HUD cannot say (a minimap, a score sheet, a hand of pieces). It lets clicks through; give your own element `pointer-events: auto` to take them. Emptied when the game stops. |
| `ctx.sound` | `sound.play(name, power)` with `tick select step jump land swing hit heavy block clash arrow splash coin good bad win lose drum gong stone wood bell`; `sound.tone(hz, seconds, gain, wave, slide)` for anything else; `sound.music(id)` plays a character's or kingdom's motif from `src/lib/leitmotifs.ts` once. No sound files. |
| `ctx.t(en, ko)`, `ctx.lang()` | The reader's language. For HUD text pass both with `L(en, ko)` and the shell picks. |
| `ctx.save.get(key, fallback)`, `.set(key, value)` | Small things kept between visits (a best time), under your game's own name. |
| `ctx.view()` | `{ w, h, aspect, touch, coarse }`: CSS pixels, and who is driving. `coarse` is true on a phone or tablet from the first frame: lay out for fingers by it. `touch` turns true only once a finger has landed on the canvas, which is after the title card. A tall screen is `aspect < 1`. |
| `ctx.quality()` | `'low' | 'medium' | 'high'`: thin a crowd, shorten a view, drop a shadow map. |
| `ctx.params` | The address's options as strings (`?who=yushin`). `go=1` skips the title card; use your own for checks (`?level=hard`). |
| `ctx.end({ won, title, text, score })` | The game is over. `won` is `true`, `false`, or `null` where nobody loses. The shell shows the card; `update` keeps being called so the scene can settle. |

### Input

One input for keys, mouse, fingers and a gamepad. Read it in `update`; never add listeners.

- `input.move`: the stick, `x` right and `y` forward, each −1..1. W A S D, the arrows, the left thumb, a gamepad stick.
- Four buttons, `a b c d`: `input.pressed('a')` (this frame only), `held`, `released`. Keys alone: Space/J = a, K/F = b, L/E = c, Shift/I/Q = d. On a phone they are the buttons you name in `meta.touch.buttons`, in an arc at the right thumb with `a` nearest. If you want one of those keys for something else (J for a second action, say), read it with `input.keyPressed('KeyJ')` and do not also treat it as its button.
- With `meta.touch.stick` set, a touch that lands on the left 45% of the screen is the stick, not a tap. A game that needs taps across the whole screen sets no stick.
- `input.player(1)` and `input.player(2)` split one keyboard for two (W A S D + F G H R, and the arrows + , . / M). Offer two players only where there is a keyboard.
- `input.look` (`dx`, `dy`): pixels dragged since the last frame, for a camera. Mouse drag, or a drag on the right half of a phone when `meta.touch.look` is true.
- `input.zoom`: multiply a camera distance by it. Wheel and pinch.
- `input.taps`: clicks and taps on the scene this frame (a drag is not a tap), each with `ndc`; `input.ray(camera, tap.ndc)` gives a `THREE.Raycaster` for picking. `input.pointer` is where the cursor is now (`ndc`, `down`, `over`).
- `input.key('KeyM')`, `input.keyPressed('KeyM')` for a key of your own. Use `code` names, so the Hangul layout works. Whatever a key does, a phone needs a button, a tap or a HUD action that does the same.
- `input.start`: Enter, or Start on a gamepad.

`core/camera.ts` has the camera most games want: `makeOrbit(camera, { dist, min, max, pitch, low, high, lift, lag, blocked, floor })`, then each frame `orbit.update(dt, point, input)` reads the drag, the wheel and the pinch for you. `orbit.jump(point, yaw, pitch, dist)` cuts straight to a place. `stickToWorld(move.x, move.y, orbit.yaw)` turns the stick into a direction on the ground as the camera sees it. Samhan Arena shows a camera driven by hand instead (pass `null` for the input).

### The HUD

Set state; the shell draws it. All text is `L(en, ko)`.

```ts
hud.set({
	title: L('Round 2', '2회전'), sub: L('41 s', '41초'),           // top centre
	lines: [{ label: L('Souls', '혼'), value: '3 / 5' }],            // a small table, top left
	bars: [{ id: 'me', label: L('Kim Yushin', '김유신'), value: 70, max: 100, color: '#1f4c9e',
	         side: 'left', sub: { value: 30, max: 100 }, pips: 1 }],  // health, guard, rounds won
	prompt: { key: 'E', text: L('Speak', '말 걸기') },                // bottom centre: what a key does here
	talk: { name: L('Samsin', '삼신'), role: L('Grandmother of births', '삼신할머니'), line: L('…', '…') },
	actions: [{ id: 'map', label: L('Places', '장소'), key: 'M' }],   // buttons along the bottom → act('map')
	menu: { id: 'who', title: L('Choose', '고르세요'), dock: 'bottom', cancel: true,
	        options: [{ id: 'yushin', label: L('Kim Yushin', '김유신'), note: L('Silla', '신라'), tint: '#1f4c9e' }] }
});
hud.banner(L('Begin!', '시작!'));        // large, for a moment
hud.toast(L('A wrong soul', '엉뚱한 혼'));  // small, fades
```

A menu choice arrives as `act(menu.id, option.id)`; Esc on a menu with `cancel: true`, or its close button (there for fingers), arrives as `act(menu.id, null)`. Close a menu with `hud.set({ menu: null })`. An action's `key` is only printed on the button: read the key yourself with `input.keyPressed`. The clock does not stop for a menu; hold your own rules while one is open if you need to.

**Where the shell puts things, so you can leave room.** The title and the line under it (`sub`) are top left on every screen; on a phone both are cut short with an ellipsis if long, so keep them brief. Bars and lines sit under them; a toast under those. `talk`, `prompt` and `actions` are one stack at the foot of the screen, in that order from the top, and never lie on one another. When the thumb buttons are up the stack keeps clear of them: on a phone held upright it stands just above them and the speaker's box goes up under the bars; on a phone held sideways it lies along the foot between the two thumbs. So `actions` and thumb buttons can be used together. Key hints are not printed on a phone. All of the shell's cards are dark in both of the site's themes; if you draw your own in `ctx.overlay`, give your text its own colour and check the light theme (`document.documentElement.dataset.theme = 'light'`). The site's light theme takes every text shadow away, but not inside a game (`main[data-game]`), so a dark edge you give your words is kept in both themes.

## The shared kit

**Light and ground** (`world/kit.ts`). `daylight(ctx, look, { shadow, fog })` gives a sky, a sun with shadows and fill light in one call; looks are `day dawn golden night heaven dead flower`. Call `sun.follow(point)` each frame so the shadow stays round the player. `groundDisc(radius, kind)` and `groundPlane(w, d, kind)` are floors with painted grain (`earth grass stone sand snow white black water boards`). `painted(size, draw, repeat)` makes a texture from a canvas. `rng(seed)` is a repeatable random stream: lay a level out from a seed and it is the same every time (a rules file with no three.js in it imports it from `core/rng` instead). `disposeTree(root)` frees a whole branch.

**Effects** (`world/fx.ts`). `makeFx(scene)`: `ink`, `sparks`, `petals`, `dust`, `motes`, `pool`, `ring`, and `jolt(amount)` with `shake(camera)` after you place the camera. Call `fx.update(dt)` each frame.

**A stage site as the place** (`world/site.ts`). `await loadSite(ctx, 'ansi', { year: 645, light: 'day' })` stands the game on the same model the 3D page shows, with `height(x, z)` and `water(x, z)` to walk on and `tick(t, dt, camera)` each frame. Sites: `moon sabi pyongyang ansi daeya chek wirye mugun daming asuka yodong geumgwan buyeo jolbon threerealms flowerfield underworld skypalace threefold paektu`. A site is large and takes a few seconds to raise; use one when the place is the point (Ansi, the Pavilion, the isles of heaven), and a small arena of your own when it is not. The site's labels and views (`site.site.labels`, `site.site.views`) are ready-made named places.

**Stage models as props** (`world/props.ts`). `stageProp((b) => { … })` hands you the stage's `Builder`; anything in `src/lib/stage/build/kit.ts` (`box`, `at`, gates, walls, towers, halls) draws into it, and you get the group back in the stage's materials. Use the stage's and the walk's models wherever one exists (halls, ramparts, gates, boats in `stage/build/boats.ts`, the relic weapons, crowns and helms in `stage/build/relic*.ts`) before modelling anything new. Read them; copy a private function's shapes into your folder if it is not exported, and say so in your report so it can be shared properly.

**The cast** (`cast/actor.ts`). `makeActor('yushin')` gives the hall of dress's Yushin on his feet: his colours, his headband, the Treasure Sword in his hand. Every figure in the hall has an id (the list is `castAll()`; see them at `/games/studio?who=all`). Among them: `yushin chunchu bidam gwanchang munmu sunduk munhee sadaham gyebek euija gesomun gwanggeto bojang yeongnyu taizong xue-rengui gaozong haemosu jumong yuhwa habek daeso geumwa daebyul sobyul samsin yumla ibiga bari kangrim haewonmek hallakgungi saradoryeong dragonking gukmu`, and plain ranks for crowds: `silla-soldier goguryeo-infantry goguryeo-guard goguryeo-cavalry tang-mingguang silla-commoner silla-lady goguryeo-noble baekje-official`. For anyone else, `makeActor({ kind: 'guard', robe: '#8f2a26', height: 1.72 })` makes a plain figure (`kind`: guard, official, lady, queen, monk, servant).

- Each frame: `actor.update(dt, { speed, air, swim, talk, look, kick, bow, land })`. The legs step to `speed` (metres a second) by themselves. Move `actor.root` yourself; figures face +Z, so `root.rotation.y = Math.atan2(dx, dz)` turns one to walk along `(dx, dz)`.
- `actor.stance(name)`: `ready guard level aim sit kneel ride down carry hail`, or `null` for arms swinging free.
- `actor.play(name, { speed, onDone })`: `slash1 slash2 thrust heavy sweep kick shoot throw toss place cast hit blockhit stagger fall rise dodge cheer bow pick point swingLow`. A stance or a clip can also be a `Pose` or `Clip` object of your own (see `cast/moves.ts` for the channels); try numbers live in the studio with `__studio.set({...})`.
- `actor.sockets` (`hand off head back hip`) to hang things on; `actor.tip()` and `actor.fist()` in world space; `actor.trail(true, colour)`; `actor.flash(colour)`; `actor.ink(k)` turns the figure to ink, 0 whole and 1 gone (body, hair and cloth fade; the hat, the weapon and anything on the back go at 0.4, since they wear the hall's shared metals). What you hang on a socket yourself is yours to hide and to free.
- `actor.dispose()` takes the figure out of the scene and frees everything `makeActor` made for it, the hat and the weapon included. Call it for every actor in your `dispose`; nothing else is needed.
- A seated or mounted figure is updated with `speed: 0`, or its legs go back to walking. `cheer` and the other arm moves play over a `sit` or `ride` stance without standing the figure up.
- Options: `{ weapon: 'hand' | 'hip' | 'none', arm: { kind, make }, seed, crowd: true, scale }`. `crowd: true` shares materials: use it for anyone who never flashes or fades. Sixty figures is a comfortable crowd on a desktop; fewer on Low.

The body under the clothes is the walk's jointed figure for now, and the clothed hall body replaces it later behind the same `Actor`. So do not reach inside an actor; if it cannot do something you need, ask.

**Close combat** (`combat/fighter.ts`, `combat/ai.ts`). `makeFighter(spec, actor, team)` is a state machine: free, attack, guard, dodge, hit, stagger, down, out. Feed each fighter an `Intent` (`mx mz light heavy guard dodge`) from a pad or from `makeDuelAi(level).think(dt, me, foe)`, call `fighter.update(dt, arena)`, and `separate(a, b)` to keep bodies apart. Blows are judged by reach and arc, never mesh contact. `LIGHT_SWORD`, `HEAVY_SWORD`, `LIGHT_POLE`, `HEAVY_POLE` are ready move lists; the Arena's `roster.ts` shows a full fighter. Use this for anything with blades on the ground (Yeon's Revolt, the siege's wall fights).

**Games on a table** (`world/tabletop.ts`, from Yutnori). `makeTable(spots, { y, reach })` answers "which place did that tap mean?" for a board of marked places (stations, the 361 points of a baduk board, squares): `pick(ray, among?)`, `light(marks)` for rings and dots, `hover(id)`, `choose(id, colour)`, `raise(id, height)` for a piece standing on a place, `place(id, out, lift)`, `update(dt)`. `fitShot(points, { fov, w, h, yaw, pitch, around, top, foot, side })` in `core/camera.ts` gives the nearest shot that holds a set of points inside the frame the HUD leaves, on any shape of screen: ask it again in `resize`. Yutnori (`yut/game.ts`) shows both, and seated figures that cheer.

**Games played across the screen** (`world/sideon.ts`, from Kangrim's Journey). The play plane is z = 0, x runs along the level, the camera stands off on +z. `makeSideCamera` follows with a lead and takes the wheel and a pinch; `backdropLayer` hangs painted sheets at depth so near and far slide apart; `buildTiles` turns a tile grid into ground, cut faces and planks; `buildHinterland` rolls land away behind; `faceAlong` turns a figure to face along the level; `makeBlob` is a shadow under the feet; `makeRibbon` a bright band through points (a cord, a trail). `kangrim/physics.ts` is a tested run, jump and swing body for a tile grid, if you need one.

**A horse and rider** are in `src/lib/games/jumong/horse.ts` (`makeHorse`, gaits from a speed, `mount(actor)`, `riderPose`, `rein`), with a stable to look at it: `/games/jumong?preview=1&stable=1`. It moves to `mount/horse.ts`; import it from wherever it is when you start. **Flight** is in `chariot/` (`air.ts` is the tested flight model). **One against many** on foot (who may press, a ring for the rest, waves that arrive together) is in `revolt/rules.ts`.

**Not built yet**, so write your own in your folder: ships and water you sail on, towers and waves for a siege, anything grown or planted. If you write something another game will plainly need, keep it in one file with none of your game's rules in it and name it in your report; it gets lifted into the shared kit after you land.

## Rules every game keeps

1. **The pointer is free.** Never locked, never hidden. Looking is a drag.
2. **A wide zoom, and instant travel.** Any game with a place to roam lets the wheel and a pinch pull back from close behind the player to a view of the whole place, and has a list of named places that takes you there at once (an `actions` button and the M key opening a `menu` of places is enough; `orbit.jump` cuts the camera).
3. **Desktop and phone.** Everything playable with a keyboard and mouse, and with thumbs alone: the stick, at most four buttons, taps. Check 375 × 812 upright and 812 × 375 on its side. The shell's own chrome takes the top edge; a HUD of yours must not sit under it or under the thumb buttons.
4. **Both languages.** No string reaches the screen in one language only. Names of people, places and things come from `worlds/king-for-all/wiki/entries` and the wiki data, spelled as the chronicle spells them (Yeon Gesomun, Gyebek, Chunchu, Hallakgungi).
5. **Say what is real.** `meta.basis` is the note on the card: what the record says (and which record), what is legend, what we invented. If you are not sure something is recorded, do not call it record. Your brief gives the facts to start from.
6. **Recognisable by dress.** Everyone is known from far off by their clothes alone: use the hall's figures, never recolour a named person. Heaven sits on white, the Dead on black, the Living and the Founder gods in colour.
7. **Violence in ink.** Blows land as ink, sparks and petals; the fallen fade into ink (`actor.ink`). No blood, no bodies left lying, no wounds.
8. **Nothing from behind the Intimate toggle.** Games are the part of the site anyone can be shown.
9. **Hannim never appears**, is never named as a character and is never playable; nor is any other Class S figure a playable fighter. The musok gods are told at full strength, never as jokes.
10. **Musok is never a leftover**, and Buddhism and musok are both living faiths through the wars.

## Done, for an MVP

- [ ] `/games/<id>` opens from the hub; the title card shows the blurb, the basis note, and controls for a keyboard and for a phone.
- [ ] The loop plays from the first frame to `ctx.end(...)` with a win and with a loss (or the tally your brief names). **Again** starts it clean, three times running, with no leftovers and no growth in memory you can see.
- [ ] Keyboard and mouse; thumbs alone at 375 × 812 and at 812 × 375.
- [ ] English and Korean, every string.
- [ ] Wide zoom and instant travel where the game roams (rule 2).
- [ ] `debug()` returns the state a check needs. The console is clean: no errors, no warnings of yours.
- [ ] Rules that are not pictures have tests in `src/lib/games/<id>/*.test.ts` (moves on a board, scoring, a wave table, level physics). Keep the rules in a file with no three.js in it so they can be tested.
- [ ] 60 frames a second at Medium on a desktop; nothing allocated per frame in a hot loop that could be kept; everything you made is freed in `dispose`.
- [ ] `pnpm check`: 0 errors (six old warnings elsewhere are known). `pnpm test`: green.
- [ ] `status: 'ready'` in the last commit.

## Checking in the preview

Your brief names a dev-server configuration (`game-<id>`, its own port). Start it with the preview tool, never with a shell command. In a fresh worktree run `pnpm install` first.

The preview pane is often hidden, and a hidden page gets no animation frames. Open the game as

```
/games/<id>?preview=1&go=1&nopause=1&tick=timer
```

`go=1` skips the title card, `nopause=1` stops it pausing when hidden, `tick=timer` drives the loop from a timer. Then, from the page's console:

**Sound is off on the dev server.** Many sessions test at once and the author hears every pane, so under `pnpm dev` every game (and the walk) starts silent. The speaker in the top bar turns it on for that tab only; `&sound=1` in the address turns it on from the start. Players are not affected: on the site sound starts on and the speaker's setting is kept on the device. Leave sound off unless you are checking a sound, and turn it off again when you are done.

- `__game.handle.debug()`: your own state. `__game.hud`: what the HUD holds. `__game.ctx`: the context.
- `__game.step(120)`: run 120 frames by hand, at once.
- Keys: `window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }))` and the matching `keyup`.
- Thumb buttons: `__game.runner.input.setButton('a', true)` then `false`.
- A menu choice or an action: `__game.runner.act('who', 'yushin')`.

Play it properly too: screenshots at desktop size and at both phone sizes (set the size with the resize tool, and put it back to the desktop preset after), and read the console. Look at the screenshots: a game that passes its checks and looks wrong is not done.

What the first five builders learned, which will save you an hour:

- **The frame counter in the pane lies.** The pane gives about 15 animation frames a second whatever is drawn. Measure what a frame costs instead: time `__game.step(1, 1/60)` followed by `renderer.getContext().finish()` in a loop of a few hundred. Under 8 ms at Medium at desktop size is comfortable.
- **Pose a screenshot.** Frames keep running between your tool calls. Hold the game still with `const h = __game.handle, u = h.update.bind(h); h.update = () => {};`, then `h.update = u; __game.step(120); h.update = () => {};` to advance exactly 120 frames and hold again. Keep a stepping loop under about a thousand frames a call.
- **A phone on its side with thumbs.** The resize tool only makes a touch device under 768 wide, so load the page at the mobile preset first (the shell decides on thumbs when it mounts), then resize to 812 × 375 without reloading. Drive thumbs and the stick with `PointerEvent`s of `pointerType: 'touch'` on `.thumb` buttons and on the canvas.
- **Play it with a script, not only by hand.** A small bot that reads `handle.debug()` and presses keys through the page plays a whole game in a second or two and finds stalls, dead ends and balance that screenshots never show. Several games take `?auto=1` or `?pilot=1` for this; give yours one.
- **Leaks.** Read `renderer.info.memory.geometries` and `.textures` at the end of four games in a row (press Again three times). The numbers after the second game must not grow.
- **A file saved under `src/` reloads the page**, and so does `pnpm check` in this worktree. Keep scratch files out of `src/`, and expect to start the game again after a check.

## Landing work

One branch, `main`, as `AGENTS.md` says. You work in your own worktree on your own branch.

1. Before each commit: `git merge main` (other games land there all day; your folders are your own, so it merges clean).
2. `pnpm check` must be clean. Commit only your game's folders.
3. After each commit: `git -C /Users/heewon/Documents/GitHub/kingdom merge --ff-only <your branch>`.
   - Refused because `main` moved: merge `main` into your branch again and repeat.
   - Refused because of uncommitted changes in the main checkout: that is another session's work. Wait and try again later. Never force, never stash, never commit it.
4. Never push. Never `git stash` (the stash is shared by every worktree).

Land early and often with `status: 'soon'`: the first commit can be an empty scene behind the card that is already there.

## Asking for a change

Shared code has one owner, the session that started you. If the core, the cast, the combat or the shell is wrong, or lacks something two games would want, send that session one short message saying what you need and why, and carry on with something else meanwhile; the change lands on `main` and you pick it up at your next merge. Do not work round a shared bug inside your folder without saying so.

## Your report

When the checklist is true, end with a report, results first:

1. The commit, and that `main` has it.
2. What plays: the loop in three or four lines, and the win and loss.
3. Proof: what you checked and how (sizes, both languages, the tests).
4. What is thin or stubbed, plainly.
5. The next ten things you would do to this game, in order: this becomes its first improvement pass.
6. Anything you wrote that should be shared, and anything shared you had to work round.
7. When you started and when you finished (run `date` at both ends), for the author's timings.
