import { EMPTY, SOLID, STEP, TUNING, attach, makeBody, makePlatform, release, setTile, stepBody, tileAt, type Body, type Grid, type Pad, type Platform, type Tuning, type World } from './physics';
import { WATER_DIP, isWet, sectionOf, type GhostSpot, type Level, type RaftSpot } from './level';

/**
 * Kangrim's rules, with no three.js: hearts and rice cakes, the cord, road ghosts, guardians, rafts,
 * falling stones, cairns and the gate. `game.ts` draws what this holds and plays what it tells
 * (`events`); the tests and the pilot run it with no screen at all.
 *
 * Everything in a `Sim` is plain data, so one can be copied (`cloneSim`) and run ahead to see what a
 * press would lead to.
 */

export const HEARTS = 3;
export const CAKES = 3;

/** What the player is pressing this frame. `jump`, `cord` and `give` are true on the frame they go down only. */
export type Input = { x: number; jump: boolean; jumpHeld: boolean; down: boolean; cord: boolean; give: boolean };

export const IDLE: Input = { x: 0, jump: false, jumpHeld: false, down: false, cord: false, give: false };

export type Phase = 'play' | 'fallen' | 'won' | 'lost';

export type Ghost = { x: number; y: number; spot: GhostSpot; dir: 1 | -1; state: 'drift' | 'bound' | 'gone'; t: number };
export type Stone = { x: number; y: number; vy: number };
export type Dropper = { x: number; y: number; clock: number; warned: boolean };
/** A guardian's hunger, and the stretch of road (`x0` to `x1`) from which a gift reaches it: beside it, and on to whatever it keeps shut. */
export type Keeper = { state: 'hungry' | 'eating' | 'fed'; t: number; x0: number; x1: number };
/** A boat that carries him over a sea (`raftSpeed` set on the level) waits at the quay until he is aboard: `hold`. */
export type Raft = { platform: number; spot: RaftSpot; dir: 1 | -1; pause: number; hold: boolean };
/** The one he fights: a stomp that sends a wave along the ground, rocks from above, then a moment on his knees when the cord can reach him. */
export type Boss = {
	x: number;
	y: number;
	hp: number;
	max: number;
	state: 'wait' | 'wind' | 'quake' | 'rocks' | 'dazed' | 'hit' | 'down';
	t: number;
	/** Rounds he has been through: he gets harder as it grows. */
	round: number;
	/** Shock waves along the ground; one with `wait` above zero has not started yet. */
	waves: { x: number; dir: 1 | -1; wait: number }[];
	rocks: { x: number; clock: number; warned: boolean }[];
};
export type Lift = { platform: number; keeper: number; y0: number; y1: number; state: 'away' | 'rest' | 'up' | 'top' | 'down'; t: number };

export type EventKind =
	| 'jump'
	| 'land'
	| 'leap'
	| 'bump'
	| 'coin'
	| 'cord'
	| 'bind'
	| 'hook'
	| 'loose'
	| 'hurt'
	| 'splash'
	| 'pit'
	| 'respawn'
	| 'cairn'
	| 'give'
	| 'open'
	| 'lift'
	| 'warn'
	| 'crack'
	| 'wind'
	| 'quake'
	| 'smite'
	| 'win'
	| 'lose';

export type SimEvent = { kind: EventKind; x: number; y: number; n: number };

export type Sim = {
	level: Level;
	tune: Tuning;
	world: World;
	t: number;
	phase: Phase;
	phaseT: number;
	/** Lost to the water or a drop, not to a blow: there is no body left on the road to show. */
	sunk: boolean;
	body: Body;
	/** Where the body was a step ago, to draw between steps. */
	lastX: number;
	lastY: number;
	hearts: number;
	coins: number;
	cakes: number;
	bound: number;
	taken: Uint8Array;
	reached: boolean[];
	/** The cairn he comes back to: -1 is the start. */
	checkpoint: number;
	invuln: number;
	/** The cord in the air on a lash: seconds since it was thrown, and which way. */
	lash: { t: number; dir: 1 | -1; struck?: boolean } | null;
	cordWait: number;
	/** The hook the cord holds, or -1. */
	hook: number;
	ghosts: Ghost[];
	stones: Stone[];
	droppers: Dropper[];
	keepers: Keeper[];
	rafts: Raft[];
	lifts: Lift[];
	boss: Boss | null;
	/** A hungry guardian within reach of a gift, or -1; a hook the cord would catch now, or -1. */
	nearKeeper: number;
	nearHook: number;
	events: SimEvent[];
	/** Frame time not yet spent, and presses not yet heard. */
	acc: number;
	pend: { jump: boolean; cord: boolean; give: boolean };
};

/* ------------------------------------------------------------------ numbers */

/** How far ahead of him the cord binds. */
export const LASH_REACH = 4;
const LASH_FROM = 0.03;
const LASH_TO = 0.2;
const LASH_LEN = 0.3;
const CORD_WAIT = 0.32;
const GIVE_REACH = 2.7;
const EAT = 1.25;
const RAFT_SPEED = 2.1;
const RAFT_PAUSE = 0.7;
const LIFT_UP = 3.4;
const LIFT_DOWN = 4.2;
const STONE_EVERY = 2.6;
const STONE_WARN = 0.75;
const STONE_R = 0.42;
const GHOST_R = 0.42;
const GHOST_DRIFT = 1.3;
const GHOST_CHASE = 1.8;
const FALLEN = 0.9;
const BOSS_WAIT = 1.1;
const BOSS_WIND = 0.95;
const BOSS_ROCKS = 2.3;
const BOSS_DAZE = 3.4;
const BOSS_HIT = 0.9;
const BOSS_R = 1.25;
const WAVE_SPEED = 8.5;
const WAVE_H = 0.95;

/* ------------------------------------------------------------------ making one */

export function makeSim(level: Level): Sim {
	const tune: Tuning = { ...TUNING, ...level.file.tuning };
	const grid: Grid = { w: level.grid.w, h: level.grid.h, cells: level.grid.cells.slice() };
	const platforms: Platform[] = [];
	const rafts: Raft[] = level.rafts.map((spot, i) => {
		platforms.push(makePlatform(spot.x, spot.y, spot.w));
		return { platform: platforms.length - 1, spot, dir: i % 2 ? 1 : -1, pause: 0, hold: !!level.file.raftSpeed && !spot.float };
	});
	const lifts: Lift[] = [];
	level.guardians.forEach((g, i) => {
		if (!g.lift) return;
		const p = makePlatform(g.lift.x, g.lift.y0, g.lift.w);
		p.on = false;
		platforms.push(p);
		lifts.push({ platform: platforms.length - 1, keeper: i, y0: g.lift.y0, y1: g.lift.y1, state: 'away', t: 0 });
	});
	const body = makeBody(level.start.x, level.start.y);
	body.face = level.file.heading;
	body.grounded = true;
	return {
		level,
		tune,
		world: { grid, platforms },
		t: 0,
		phase: 'play',
		phaseT: 0,
		sunk: false,
		body,
		lastX: body.x,
		lastY: body.y,
		hearts: HEARTS,
		coins: 0,
		cakes: CAKES,
		bound: 0,
		taken: new Uint8Array(level.coins.length),
		reached: level.checkpoints.map(() => false),
		checkpoint: -1,
		invuln: 0,
		lash: null,
		cordWait: 0,
		hook: -1,
		ghosts: level.ghosts.map((spot, i) => ({ x: spot.x, y: spot.y, spot, dir: i % 2 ? 1 : -1, state: 'drift', t: i * 1.7 })),
		stones: [],
		droppers: level.droppers.map((d, i) => ({ x: d.x, y: d.y, clock: STONE_WARN + 0.4 + ((i * 0.97) % STONE_EVERY), warned: false })),
		keepers: level.guardians.map((g) => {
			// within reach of a gift: beside the guardian, and all the way to the gate or the lift it keeps
			let x0 = g.x - GIVE_REACH;
			let x1 = g.x + GIVE_REACH;
			for (const [cx] of g.barrier) {
				x0 = Math.min(x0, cx - 0.6);
				x1 = Math.max(x1, cx + 1.6);
			}
			if (g.lift) {
				x0 = Math.min(x0, g.lift.x - g.lift.w / 2 - 0.6);
				x1 = Math.max(x1, g.lift.x + g.lift.w / 2 + 0.6);
			}
			return { state: 'hungry', t: 0, x0, x1 };
		}),
		rafts,
		lifts,
		boss: level.boss && level.file.boss ? { x: level.boss.x, y: level.boss.y, hp: level.file.boss.hp, max: level.file.boss.hp, state: 'wait', t: 0, round: 0, waves: [], rocks: [] } : null,
		nearKeeper: -1,
		nearHook: -1,
		events: [],
		acc: 0,
		pend: { jump: false, cord: false, give: false }
	};
}

/** A copy that can be run ahead without touching the first. The level itself is shared. */
export function cloneSim(s: Sim): Sim {
	const b = s.body;
	return {
		...s,
		world: { grid: { w: s.world.grid.w, h: s.world.grid.h, cells: s.world.grid.cells.slice() }, platforms: s.world.platforms.map((p) => ({ ...p })) },
		body: { ...b, rope: b.rope ? { ...b.rope } : null },
		taken: s.taken.slice(),
		reached: s.reached.slice(),
		lash: s.lash ? { ...s.lash } : null,
		ghosts: s.ghosts.map((g) => ({ ...g })),
		stones: s.stones.map((o) => ({ ...o })),
		droppers: s.droppers.map((d) => ({ ...d })),
		keepers: s.keepers.map((k) => ({ ...k })),
		rafts: s.rafts.map((r) => ({ ...r })),
		lifts: s.lifts.map((l) => ({ ...l })),
		boss: s.boss ? { ...s.boss, waves: s.boss.waves.map((w) => ({ ...w })), rocks: s.boss.rocks.map((r) => ({ ...r })) } : null,
		events: [],
		pend: { ...s.pend }
	};
}

/* ------------------------------------------------------------------ one frame, one step */

/** Spend a frame's time in fixed steps. A press is heard by the first step taken, however late that is. */
/** One step's input, written over each step: nothing is made in the loop. */
const SUB: Input = { x: 0, jump: false, jumpHeld: false, down: false, cord: false, give: false };
/** What his legs are told once the level is over: the walk out through the gate, then stillness. */
const OVER: Pad = { x: 0, jump: false, jumpHeld: false, down: false };

export function advance(s: Sim, input: Input, dt: number): void {
	s.pend.jump ||= input.jump;
	s.pend.cord ||= input.cord;
	s.pend.give ||= input.give;
	s.acc = Math.min(s.acc + dt, STEP * 8);
	while (s.acc >= STEP) {
		s.acc -= STEP;
		SUB.x = input.x;
		SUB.jumpHeld = input.jumpHeld;
		SUB.down = input.down;
		SUB.jump = s.pend.jump;
		SUB.cord = s.pend.cord;
		SUB.give = s.pend.give;
		stepSim(s, SUB);
		s.pend.jump = s.pend.cord = s.pend.give = false;
	}
}

const say = (s: Sim, kind: EventKind, x: number, y: number, n = 0) => s.events.push({ kind, x, y, n });

/** Where he comes back to after a fall. */
export function respawnPoint(s: Sim): { x: number; y: number } {
	return s.checkpoint >= 0 ? s.level.checkpoints[s.checkpoint] : s.level.start;
}

/** Set him down at the start (-1) or at a cairn he has reached: the Road's instant travel. */
export function travelTo(s: Sim, checkpoint: number): boolean {
	if (s.phase !== 'play') return false;
	if (checkpoint >= 0 && !s.reached[checkpoint]) return false;
	s.checkpoint = checkpoint;
	place(s, 1);
	say(s, 'respawn', s.body.x, s.body.y);
	return true;
}

function place(s: Sim, invuln: number): void {
	const at = respawnPoint(s);
	const b = s.body;
	b.x = at.x;
	b.y = at.y;
	b.vx = b.vy = b.cvx = 0;
	b.rope = null;
	b.on = -1;
	b.grounded = true;
	b.jumping = false;
	b.stun = 0;
	b.buffer = b.coyote = 0;
	b.face = s.level.file.heading;
	s.lastX = b.x;
	s.lastY = b.y;
	s.hook = -1;
	s.lash = null;
	s.invuln = invuln;
}

/** The hook the cord would catch if thrown now, or -1: above the hand, within the rope's reach, not behind him. */
export function hookInReach(s: Sim): number {
	const b = s.body;
	if (b.grounded || b.rope) return -1;
	const gy = b.y + b.grip;
	let best = -1;
	let bestD = s.tune.ropeMax;
	for (let i = 0; i < s.level.hooks.length; i++) {
		const h = s.level.hooks[i];
		const dx = h.x - b.x;
		const dy = h.y - gy;
		if (dy < 0.6 || dx * b.face < -1.2) continue;
		const d = Math.hypot(dx, dy);
		if (d <= bestD) {
			bestD = d;
			best = i;
		}
	}
	return best;
}

function hurt(s: Sim, fromX: number): void {
	if (s.invuln > 0 || s.phase !== 'play') return;
	const b = s.body;
	s.hearts--;
	s.invuln = 1.5;
	b.stun = 0.28;
	b.rope = null;
	s.hook = -1;
	b.jumping = false;
	b.vx = (b.x >= fromX ? 1 : -1) * 6.5;
	b.vy = 8.5;
	b.grounded = false;
	b.on = -1;
	say(s, 'hurt', b.x, b.y + 1);
	if (s.hearts <= 0) lose(s);
}

function lose(s: Sim): void {
	s.phase = 'lost';
	s.phaseT = 0;
	say(s, 'lose', s.body.x, s.body.y);
}

function fall(s: Sim, kind: 'splash' | 'pit'): void {
	if (s.phase !== 'play') return;
	s.hearts--;
	s.body.rope = null;
	s.hook = -1;
	say(s, kind, s.body.x, s.body.y);
	if (s.hearts <= 0) {
		s.sunk = true;
		lose(s);
	} else {
		s.phase = 'fallen';
		s.phaseT = 0;
	}
}

/** One fixed step of the whole level. */
export function stepSim(s: Sim, input: Input): void {
	const dt = STEP;
	const { level, body: b, world } = s;
	s.t += dt;
	s.phaseT += dt;
	if (s.invuln > 0) s.invuln -= dt;
	if (s.cordWait > 0) s.cordWait -= dt;

	/* ---- rafts and lifts move first, so whoever rides them is carried this step */
	for (const r of s.rafts) {
		const p = world.platforms[r.platform];
		p.px = p.x;
		p.py = p.y;
		if (r.hold) {
			if (b.on !== r.platform) continue;
			r.hold = false;
		}
		if (r.pause > 0) {
			r.pause -= dt;
			continue;
		}
		p.x += r.dir * (level.file.raftSpeed ?? RAFT_SPEED) * dt;
		if (p.x <= r.spot.min) {
			p.x = r.spot.min;
			r.dir = 1;
			r.pause = RAFT_PAUSE;
		} else if (p.x >= r.spot.max) {
			p.x = r.spot.max;
			r.dir = -1;
			r.pause = RAFT_PAUSE;
		}
	}
	for (const l of s.lifts) {
		const p = world.platforms[l.platform];
		p.px = p.x;
		p.py = p.y;
		l.t += dt;
		const riding = b.on === l.platform && s.phase === 'play';
		if (l.state === 'rest') {
			if (!riding) l.t = 0;
			else if (l.t > 0.35) {
				l.state = 'up';
				say(s, 'lift', p.x, p.y, l.keeper);
			}
		} else if (l.state === 'up') {
			p.y = Math.min(l.y1, p.y + LIFT_UP * dt);
			if (p.y >= l.y1) {
				l.state = 'top';
				l.t = 0;
			}
		} else if (l.state === 'top') {
			if (riding) l.t = Math.min(l.t, 0.6);
			if (l.t > 1.8) l.state = 'down';
		} else if (l.state === 'down') {
			p.y = Math.max(l.y0, p.y - LIFT_DOWN * dt);
			if (p.y <= l.y0) {
				l.state = 'rest';
				l.t = 0;
			}
		}
	}

	/* ---- guardians eat, then do what they do */
	for (let i = 0; i < s.keepers.length; i++) {
		const k = s.keepers[i];
		if (k.state !== 'eating') continue;
		k.t += dt;
		if (k.t < EAT) continue;
		k.state = 'fed';
		const g = level.guardians[i];
		for (const [cx, cy] of g.barrier) setTile(world.grid, cx, cy, EMPTY);
		if (g.barrier.length) say(s, 'open', g.x, g.y, i);
		for (const l of s.lifts) {
			if (l.keeper !== i) continue;
			world.platforms[l.platform].on = true;
			l.state = 'rest';
			l.t = 0;
			say(s, 'lift', g.lift!.x, g.lift!.y0, i);
		}
	}

	if (s.phase === 'fallen') {
		if (s.phaseT >= FALLEN) {
			place(s, 1.4);
			s.phase = 'play';
			s.phaseT = 0;
			say(s, 'respawn', b.x, b.y);
		}
		stepWorld(s, dt);
		return;
	}
	if (s.sunk) {
		stepWorld(s, dt);
		return;
	}

	/* ---- what is asked of him */
	let pad: Pad = input;
	if (s.phase === 'won' || s.phase === 'lost') {
		OVER.x = s.phase === 'won' && s.phaseT < 1.1 ? level.file.heading * 0.55 : 0;
		pad = OVER;
	}

	if (s.phase === 'play' && b.stun <= 0) {
		// a gift to a hungry guardian
		if (input.give && s.nearKeeper >= 0 && b.grounded && s.cakes > 0) {
			const k = s.keepers[s.nearKeeper];
			const g = level.guardians[s.nearKeeper];
			k.state = 'eating';
			k.t = 0;
			s.cakes--;
			b.stun = 0.95;
			b.face = g.x >= b.x ? 1 : -1;
			say(s, 'give', g.x, g.y, s.nearKeeper);
		}
		// the cord: let go of a hook, catch one, or lash out ahead
		if (input.cord) {
			if (b.rope) {
				release(b);
				s.hook = -1;
				s.cordWait = CORD_WAIT;
				say(s, 'loose', b.x, b.y + b.grip);
			} else if (s.cordWait <= 0) {
				const lashed = ghostAhead(s);
				const hook = lashed ? -1 : hookInReach(s);
				s.cordWait = CORD_WAIT;
				if (hook >= 0) {
					const h = level.hooks[hook];
					attach(b, h.x, h.y, s.tune);
					s.hook = hook;
					s.lash = null;
					say(s, 'hook', h.x, h.y, hook);
				} else {
					s.lash = { t: 0, dir: b.face };
					say(s, 'cord', b.x, b.y + 1.2, b.face);
				}
			}
		}
	}

	s.lastX = b.x;
	s.lastY = b.y;
	const roped = !!b.rope;
	stepBody(b, pad, world, s.tune, dt);
	if (b.jumped) say(s, 'jump', b.x, b.y);
	if (b.leapt) say(s, 'leap', b.x, b.y);
	if (b.landed > 0) say(s, 'land', b.x, b.y, b.landed);
	if (b.bumped) say(s, 'bump', b.x, b.y + b.h);
	if (roped && !b.rope) s.hook = -1;

	/* ---- the lash binds what it reaches */
	if (s.lash) {
		s.lash.t += dt;
		if (s.lash.t >= LASH_FROM && s.lash.t <= LASH_TO) {
			for (const g of s.ghosts) {
				if (g.state !== 'drift' || !inLash(b, s.lash.dir, g)) continue;
				g.state = 'bound';
				g.t = 0;
				s.bound++;
				say(s, 'bind', g.x, g.y);
			}
		}
		const bs = s.boss;
		if (bs && bs.state === 'dazed' && !s.lash.struck && s.lash.t >= LASH_FROM) {
			const ahead = (bs.x - b.x) * s.lash.dir;
			if (ahead > -0.5 && ahead < LASH_REACH + BOSS_R && b.y < bs.y + 2.6) {
				s.lash.struck = true;
				bs.hp--;
				bs.t = 0;
				bs.waves.length = 0;
				say(s, 'smite', bs.x, bs.y + 1.8, bs.hp);
				if (bs.hp <= 0) {
					bs.state = 'down';
					s.phase = 'won';
					s.phaseT = 0;
					say(s, 'win', bs.x, bs.y);
				} else bs.state = 'hit';
			}
		}
		if (s.lash.t > LASH_LEN) s.lash = null;
	}

	stepWorld(s, dt);
	if (s.phase !== 'play') return;

	/* ---- road money, cairns, the water, the gate */
	for (let i = 0; i < level.coins.length; i++) {
		if (s.taken[i]) continue;
		const c = level.coins[i];
		if (Math.abs(c.x - b.x) < b.hw + 0.42 && c.y > b.y - 0.42 && c.y < b.y + b.h + 0.42) {
			s.taken[i] = 1;
			s.coins++;
			say(s, 'coin', c.x, c.y, i);
		}
	}
	for (let i = 0; i < level.checkpoints.length; i++) {
		const c = level.checkpoints[i];
		if (Math.abs(c.x - b.x) > 1.2 || b.y < c.y - 0.6 || b.y > c.y + 3) continue;
		if (!s.reached[i]) {
			s.reached[i] = true;
			if (s.hearts < HEARTS) s.hearts++;
			say(s, 'cairn', c.x, c.y, i);
		}
		if (i > s.checkpoint) s.checkpoint = i;
	}
	const cx = Math.floor(b.x);
	const cy = Math.floor(b.y + 0.35);
	if (isWet(level, cx, cy) && !waterline(level, cx, cy, b.y)) fall(s, 'splash');
	else if (b.y < -2.5) fall(s, 'pit');
	if (s.phase === 'play' && level.file.mode !== 'fight' && (b.x - level.gate.x) * level.file.heading >= 0 && Math.abs(b.y - level.gate.y) < 2.5) {
		s.phase = 'won';
		s.phaseT = 0;
		say(s, 'win', b.x, b.y);
	}

	/* ---- what is within reach now, for the prompt and the glint on a hook */
	s.nearKeeper = -1;
	for (let i = 0; i < level.guardians.length; i++) {
		const g = level.guardians[i];
		const k = s.keepers[i];
		if (k.state === 'hungry' && b.x > k.x0 && b.x < k.x1 && Math.abs(g.y - b.y) < 2.2) s.nearKeeper = i;
	}
	s.nearHook = hookInReach(s);
}

/** In the top row of a pool the water lies a little under the brim: feet above it are still dry. */
function waterline(level: Level, cx: number, cy: number, y: number): boolean {
	return !isWet(level, cx, cy + 1) && y > cy + 1 - WATER_DIP - 0.45;
}

function inLash(b: Body, dir: 1 | -1, g: { x: number; y: number }): boolean {
	const ahead = (g.x - b.x) * dir;
	return ahead > -0.5 && ahead < LASH_REACH + GHOST_R && g.y > b.y - 0.3 && g.y < b.y + b.h + 0.9;
}

/** A ghost the lash would reach if thrown now. */
export function ghostAhead(s: Sim): boolean {
	for (const g of s.ghosts) if (g.state === 'drift' && inLash(s.body, s.body.face, g)) return true;
	return false;
}

/** Ghosts drift, stones fall: the parts of the world that are not him. */
function stepWorld(s: Sim, dt: number): void {
	const { level, body: b, world } = s;
	const live = s.phase === 'play';

	for (const g of s.ghosts) {
		g.t += dt;
		if (g.state === 'gone') continue;
		if (g.state === 'bound') {
			if (g.t > 1.15) g.state = 'gone';
			continue;
		}
		// it drifts its stretch of road, and leans toward a living man who comes near
		const dx = b.x - g.x;
		const sees = live && Math.abs(dx) < 5.5 && Math.abs(b.y + 0.9 - g.y) < 2.4 && b.x > g.spot.min - 1 && b.x < g.spot.max + 1;
		if (sees && Math.abs(dx) > 0.2) g.dir = dx > 0 ? 1 : -1;
		g.x += g.dir * (sees ? GHOST_CHASE : GHOST_DRIFT) * dt;
		if (g.x <= g.spot.min) {
			g.x = g.spot.min;
			if (!sees) g.dir = 1;
		} else if (g.x >= g.spot.max) {
			g.x = g.spot.max;
			if (!sees) g.dir = -1;
		}
		g.y = g.spot.y + Math.sin(g.t * 2.1) * 0.16;
		if (live && Math.abs(g.x - b.x) < b.hw + GHOST_R * 0.8 && g.y > b.y - GHOST_R * 0.8 && g.y < b.y + b.h + GHOST_R * 0.8) hurt(s, g.x);
	}

	if (s.boss) stepBoss(s, dt);

	for (const d of s.droppers) {
		// stones fall only where someone is near to mind them
		if (Math.abs(d.x - b.x) > 30) continue;
		d.clock -= dt;
		if (!d.warned && d.clock <= STONE_WARN) {
			d.warned = true;
			say(s, 'warn', d.x, d.y);
		}
		if (d.clock <= 0) {
			d.clock += STONE_EVERY;
			d.warned = false;
			s.stones.push({ x: d.x, y: d.y, vy: 0 });
		}
	}
	for (let i = s.stones.length - 1; i >= 0; i--) {
		const o = s.stones[i];
		o.vy = Math.max(-17, o.vy - 30 * dt);
		o.y += o.vy * dt;
		const struck = live && s.invuln <= 0 && Math.abs(o.x - b.x) < b.hw + STONE_R * 0.85 && o.y > b.y - STONE_R && o.y < b.y + b.h + STONE_R * 0.6;
		if (struck) hurt(s, o.x + (b.x >= o.x ? -0.01 : 0.01));
		if (struck || tileAt(world.grid, Math.floor(o.x), Math.floor(o.y - STONE_R)) === SOLID || o.y < -3) {
			if (o.y > -3) say(s, 'crack', o.x, o.y);
			s.stones.splice(i, 1);
		}
	}
}

/** The duel: wait, wind up, stomp (a wave along the ground), now and then rocks from above, then kneel where the cord reaches. */
function stepBoss(s: Sim, dt: number): void {
	const bs = s.boss!;
	const b = s.body;
	const live = s.phase === 'play';
	bs.t += dt;
	switch (bs.state) {
		case 'wait':
			if (live && bs.t >= BOSS_WAIT) {
				bs.state = 'wind';
				bs.t = 0;
				say(s, 'wind', bs.x, bs.y + 2);
			}
			break;
		case 'wind':
			if (bs.t >= BOSS_WIND) {
				const dir: 1 | -1 = b.x >= bs.x ? 1 : -1;
				bs.waves.push({ x: bs.x + dir * 1.3, dir, wait: 0 });
				// harder as it goes: a second wave close behind the first, then a third
				if (bs.round >= 1) bs.waves.push({ x: bs.x + dir * 1.3, dir, wait: 0.8 });
				if (bs.round >= 3) bs.waves.push({ x: bs.x + dir * 1.3, dir, wait: 1.6 });
				bs.state = 'quake';
				bs.t = 0;
				say(s, 'quake', bs.x, bs.y);
			}
			break;
		case 'quake':
			if (bs.waves.length === 0 && bs.t >= 0.5) {
				bs.round++;
				bs.t = 0;
				if (bs.round % 2 === 0) {
					// rocks come down where he stands, and either side
					for (const [i, off] of [0, -2.4, 2.6].entries()) bs.rocks.push({ x: Math.max(3, Math.min(s.level.w - 3, b.x + off)), clock: 1.0 + i * 0.45, warned: false });
					bs.state = 'rocks';
				} else bs.state = 'dazed';
			}
			break;
		case 'rocks':
			if (bs.t >= BOSS_ROCKS) {
				bs.state = 'dazed';
				bs.t = 0;
			}
			break;
		case 'dazed':
			if (bs.t >= BOSS_DAZE) {
				bs.state = 'wait';
				bs.t = 0;
			}
			break;
		case 'hit':
			if (bs.t >= BOSS_HIT) {
				bs.state = 'wait';
				bs.t = 0;
			}
			break;
	}
	for (let i = bs.waves.length - 1; i >= 0; i--) {
		const w = bs.waves[i];
		if (w.wait > 0) {
			w.wait -= dt;
			continue;
		}
		w.x += w.dir * WAVE_SPEED * dt;
		if (live && s.invuln <= 0 && Math.abs(w.x - b.x) < 0.55 && b.y < bs.y + WAVE_H) hurt(s, w.x - w.dir);
		if (w.x < 1.5 || w.x > s.level.w - 1.5) bs.waves.splice(i, 1);
	}
	for (let i = bs.rocks.length - 1; i >= 0; i--) {
		const r = bs.rocks[i];
		r.clock -= dt;
		if (!r.warned && r.clock <= STONE_WARN) {
			r.warned = true;
			say(s, 'warn', r.x, bs.y + 9);
		}
		if (r.clock <= 0) {
			s.stones.push({ x: r.x, y: bs.y + 10, vy: 0 });
			bs.rocks.splice(i, 1);
		}
	}
	// a body in his way is a blow, until he kneels
	if (live && (bs.state === 'wait' || bs.state === 'wind' || bs.state === 'quake' || bs.state === 'rocks') && Math.abs(b.x - bs.x) < BOSS_R && b.y < bs.y + 3) hurt(s, bs.x);
}

/** The section he is in, counted in the order walked. */
export function sectionNow(s: Sim): number {
	return sectionOf(s.level, s.body.x);
}

/** How far along the level he is, 0 at the start and 1 at the gate. */
export function progress(s: Sim): number {
	const { start, gate } = s.level;
	return Math.max(0, Math.min(1, (s.body.x - start.x) / (gate.x - start.x)));
}
