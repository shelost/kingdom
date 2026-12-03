/**
 * Samhan Brawl, the rules: two fighters on the wall walk, every blow, every fall. No three.js, no
 * clock but its own, no dice: the same presses give the same bout, and a test can play one whole.
 *
 * The heart of it is one line. A blow throws its victim at
 *
 *     ( base + growth × damage ) ÷ weight      metres a second,
 *
 * where `damage` is what the victim has taken, this blow included. So the first blows shove and the
 * late ones send a man over the edge of the world. Nobody has a life bar: a life is lost only by
 * leaving the screen.
 *
 * `stepBout` moves everything on by `STEP` seconds. The game calls it at a fixed rate and draws
 * between steps; what happened on the way (a hit, a fall, an arrow loosed) is left in `bout.events`
 * for the game to turn into ink, sparks and sound.
 */

import { BLAST, PLATS, RETURNS, STARTS, TOE, WALK } from './stage';
import { SHOTS, SPECS, type FighterId, type Move, type MoveId, type Spec, type Strike } from './fighters';

export const STEP = 1 / 120;

/* ------------------------------------------------------------------ measures */

/** Half a fighter's width, and his height. */
export const HALF = 0.36;
export const TALL = 1.75;
/** How close two can stand. */
const BODY = 0.72;
const PUSH = 5;

/** A throw wears off at this many metres a second, each second. */
export const KB_DECAY = 16;
/** Seconds a blow leaves its victim helpless: a little, and more the harder he is thrown. */
const STUN_BASE = 0.2;
const STUN_PER = 0.02;
/** Under this throw a man on his feet is shoved, not lifted. */
const SHOVE = 12;
/** Over this, the game draws the ring and the trail. */
export const LAUNCH = 15;
/** Both stop dead for a moment when a blow lands. */
const LAG_BASE = 0.035;
const LAG_PER_DMG = 0.005;
const LAG_PER_THROW = 0.0016;
const LAG_MOST = 0.16;

// starting, stopping and turning on the stones take the time they did when the run was slower
// (it is 1.6 times quicker now), so a stop slides only as much further as the run is faster
const GROUND_ACCEL = 128;
const GROUND_STOP = 96;
const GROUND_TURN = 192;
const AIR_ACCEL = 36;
const AIR_DRAG = 5;
const GRIP = 22;
const FALL_MORE = 1.12;
const FAST = 1.45;
/** Up let go before the feet leave the stones makes a short hop. */
const SHORT_HOP = 0.66;
/** A tumbling man may fall faster than one in command of himself. */
const TUMBLE_FALL = 34;
const BOUNCE_AT = 13;

/** Seconds a press is remembered, so a button pressed a moment early still counts. */
const BUFFER = 0.16;
/** A jump waits this long, so that up-and-strike is a rising blow and not a jump. */
const JUMP_BUFFER = 0.12;
const SQUAT = 0.045;
const DROP_SQUAT = 0.05;
const DROP_TIME = 0.28;
/** How far below the lip of the walk a foot still finds it. */
const LIP = 0.6;
const LAND_LAG = 0.08;

/** The guard: a full one lasts this many seconds held, and a blow costs its damage times `GUARD_COST`. */
const GUARD_DRAIN = 1 / 4.5;
const GUARD_REGEN = 1 / 7;
const GUARD_COST = 0.022;
const GUARD_NEED = 0.06;
const BROKEN = 1.5;
const GUARD_AFTER = 0.4;

const DOWN = 0.38;
const RISE = 0.3;
const AWAY = 1.1;
const SAFE_RETURN = 2.4;
const SAFE_STRIKE = 0.2;
export const READY = 1.6;
export const LIVES = 3;

/* ------------------------------------------------------------------ what there is */

/** What a player (or the computer) is asking for on one step. */
export type Pad = {
	/** The stick: x right, y up, each −1..1. */
	x: number;
	y: number;
	/** True on the step the button went down. */
	a: boolean;
	b: boolean;
	c: boolean;
	/** True for as long as guard is held. */
	d: boolean;
};

export const IDLE: Readonly<Pad> = { x: 0, y: 0, a: false, b: false, c: false, d: false };

export type State = 'free' | 'attack' | 'flinch' | 'tumble' | 'down' | 'rise' | 'guard' | 'broken' | 'dead' | 'out';

export type Fighter = {
	slot: 0 | 1;
	id: FighterId;
	spec: Spec;
	/** The feet. */
	x: number;
	y: number;
	/** Where they were a step ago, for the picture to draw between. */
	px: number;
	py: number;
	vx: number;
	vy: number;
	face: 1 | -1;
	grounded: boolean;
	/** Which of `PLATS` is underfoot, or −1. */
	on: number;
	/** Jumps left in the air. */
	jumps: number;
	/** The way back is spent until the feet touch something, or a blow lands on him. */
	riseUsed: boolean;
	state: State;
	/** Seconds in this state, and what that was a step ago. */
	t: number;
	t0: number;
	move: MoveId | null;
	/** This blow has landed (or been stopped) already. */
	struck: boolean;
	airMove: boolean;
	/** The freeze of a blow landing. */
	lag: number;
	stun: number;
	/** No attack or guard for this long (a landing, a guard let go). */
	busy: number;
	/** 0..1. */
	guard: number;
	/** Nothing touches him for this long. */
	safe: number;
	damage: number;
	lives: number;
	/** Falling through boards for this long. */
	drop: number;
	fast: boolean;
	upHeld: boolean;
	downHeld: boolean;
	jumpBuf: number;
	dropBuf: number;
	/** The button waiting to come out: 0 none, 1 quick, 2 strong, 3 special. */
	want: 0 | 1 | 2 | 3;
	wantT: number;
	/** For the card at the end. */
	kos: number;
	falls: number;
	dealt: number;
};

export type Shot = {
	live: boolean;
	kind: 'blade' | 'arrow';
	by: 0 | 1;
	x: number;
	y: number;
	px: number;
	py: number;
	vx: number;
	vy: number;
	t: number;
	/** The blade has turned for home. */
	back: boolean;
	speed: number;
	hitOut: boolean;
	hitBack: boolean;
};

export type Ev =
	| { k: 'go' }
	| { k: 'jump'; who: number; air: boolean }
	| { k: 'land'; who: number; hard: boolean }
	| { k: 'swing'; who: number; move: MoveId }
	| { k: 'rise'; who: number }
	| { k: 'loose'; who: number; shot: number }
	| { k: 'catch'; who: number }
	| { k: 'stick'; x: number; y: number }
	| { k: 'hit'; who: number; by: number; x: number; y: number; dmg: number; speed: number; dx: number; dy: number; how: 'shove' | 'throw' | 'armour'; shot: boolean }
	| { k: 'block'; who: number; by: number; x: number; y: number }
	| { k: 'break'; who: number }
	| { k: 'bounce'; who: number; x: number; y: number }
	| { k: 'ko'; who: number; x: number; y: number; side: 'left' | 'right' | 'top' | 'bottom'; lives: number }
	| { k: 'back'; who: number }
	| { k: 'over'; who: number };

export type Bout = {
	phase: 'ready' | 'fight' | 'over';
	/** In 'ready', seconds until the start. In 'over', seconds since the end. */
	clock: number;
	/** Seconds of fighting. */
	time: number;
	steps: number;
	f: [Fighter, Fighter];
	shots: Shot[];
	/** What happened since the game last emptied this. */
	events: Ev[];
	winner: -1 | 0 | 1;
};

/* ------------------------------------------------------------------ the formula */

/** How fast a blow throws its victim, in metres a second. `damage` includes the blow itself. */
export function throwSpeed(base: number, growth: number, damage: number, weight = 1): number {
	return (base + growth * damage) / weight;
}

/** How long the victim cannot act. */
export function stunFor(speed: number): number {
	return STUN_BASE + STUN_PER * speed;
}

/* ------------------------------------------------------------------ making a bout */

function makeFighter(slot: 0 | 1, id: FighterId, lives: number): Fighter {
	const x = STARTS[slot];
	return {
		slot,
		id,
		spec: SPECS[id],
		x,
		y: WALK.y,
		px: x,
		py: WALK.y,
		vx: 0,
		vy: 0,
		face: slot === 0 ? 1 : -1,
		grounded: true,
		on: 0,
		jumps: 1,
		riseUsed: false,
		state: 'free',
		t: 0,
		t0: 0,
		move: null,
		struck: false,
		airMove: false,
		lag: 0,
		stun: 0,
		busy: 0,
		guard: 1,
		safe: 0,
		damage: 0,
		lives,
		drop: 0,
		fast: false,
		upHeld: false,
		downHeld: false,
		jumpBuf: 0,
		dropBuf: 0,
		want: 0,
		wantT: 0,
		kos: 0,
		falls: 0,
		dealt: 0
	};
}

const makeShot = (by: 0 | 1): Shot => ({ live: false, kind: 'arrow', by, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, t: 0, back: false, speed: 0, hitOut: false, hitBack: false });

/** How many things each fighter may have in the air at once. */
export const SHOTS_EACH = 3;

export function makeBout(ids: readonly [FighterId, FighterId], o: { lives?: number; ready?: number } = {}): Bout {
	const lives = o.lives ?? LIVES;
	const shots: Shot[] = [];
	for (let i = 0; i < SHOTS_EACH * 2; i++) shots.push(makeShot(i < SHOTS_EACH ? 0 : 1));
	return {
		phase: 'ready',
		clock: o.ready ?? READY,
		time: 0,
		steps: 0,
		f: [makeFighter(0, ids[0], lives), makeFighter(1, ids[1], lives)],
		shots,
		events: [],
		winner: -1
	};
}

/* ------------------------------------------------------------------ small things */

const approach = (v: number, to: number, by: number): number => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));
const dead = (x: number): number => (Math.abs(x) < 0.2 ? 0 : x);

/** Can a blow land on him at all just now? */
export function open(f: Fighter): boolean {
	return f.safe <= 0 && f.state !== 'dead' && f.state !== 'out' && f.state !== 'down' && f.state !== 'rise';
}

/** Is he over the walk, or out past its ends? */
export function overWalk(x: number): boolean {
	return x >= WALK.x0 - TOE && x <= WALK.x1 + TOE;
}

/** The blade Yeon Gesomun has out, if he has. */
export function bladeOut(b: Bout, slot: number): Shot | null {
	for (const sh of b.shots) if (sh.live && sh.by === slot && sh.kind === 'blade') return sh;
	return null;
}

function spare(b: Bout, slot: number): Shot | null {
	for (const sh of b.shots) if (!sh.live && sh.by === slot) return sh;
	return null;
}

/** Does a circle touch his body? */
function touches(cx: number, cy: number, r: number, v: Fighter): boolean {
	const nx = Math.max(v.x - HALF, Math.min(cx, v.x + HALF));
	const ny = Math.max(v.y, Math.min(cy, v.y + TALL));
	const dx = cx - nx;
	const dy = cy - ny;
	return dx * dx + dy * dy <= r * r;
}

/* ------------------------------------------------------------------ one step */

export function stepBout(b: Bout, pads: readonly [Readonly<Pad>, Readonly<Pad>]): void {
	b.steps++;
	if (b.phase === 'ready') {
		b.clock -= STEP;
		if (b.clock <= 0) {
			b.phase = 'fight';
			b.clock = 0;
			b.events.push({ k: 'go' });
		}
	} else if (b.phase === 'fight') b.time += STEP;
	else b.clock += STEP;

	const live = b.phase === 'fight';
	for (const f of b.f) {
		f.px = f.x;
		f.py = f.y;
	}
	stepFighter(b, b.f[0], live ? pads[0] : IDLE);
	stepFighter(b, b.f[1], live ? pads[1] : IDLE);
	stepShots(b);
	clash(b);
	shoulder(b);
	edges(b);
}

function stepFighter(b: Bout, f: Fighter, pad: Readonly<Pad>): void {
	if (f.state === 'out') return;
	if (f.state === 'dead') {
		f.t += STEP;
		if (f.t >= AWAY && b.phase !== 'over') comeBack(b, f);
		return;
	}
	const s = f.spec;

	// the stick's edges, and the buttons, are read even through a freeze, so nothing pressed is lost
	const up = pad.y > (f.upHeld ? 0.35 : 0.6);
	const down = pad.y < -(f.downHeld ? 0.35 : 0.6);
	const upEdge = up && !f.upHeld;
	const downEdge = down && !f.downHeld;
	f.upHeld = up;
	f.downHeld = down;
	if (upEdge) f.jumpBuf = JUMP_BUFFER;
	if (downEdge) f.dropBuf = JUMP_BUFFER;
	if (pad.a) ((f.want = 1), (f.wantT = BUFFER));
	else if (pad.b) ((f.want = 2), (f.wantT = BUFFER));
	else if (pad.c) ((f.want = 3), (f.wantT = BUFFER));

	if (f.lag > 0) {
		f.lag -= STEP;
		return;
	}

	f.t0 = f.t;
	f.t += STEP;
	if (f.safe > 0) f.safe -= STEP;
	if (f.busy > 0) f.busy -= STEP;
	if (f.drop > 0) f.drop -= STEP;
	if (f.state !== 'guard' && f.state !== 'broken' && f.guard < 1) f.guard = Math.min(1, f.guard + GUARD_REGEN * STEP);

	const px = dead(pad.x);

	switch (f.state) {
		case 'free': {
			if (px !== 0) f.face = px > 0 ? 1 : -1;
			if (f.grounded) {
				if (pad.d && f.guard > GUARD_NEED && f.busy <= 0) {
					f.state = 'guard';
					f.t = 0;
					f.stun = 0;
					f.want = 0;
					f.vx = approach(f.vx, 0, GROUND_STOP * STEP);
					break;
				}
				const want = px * s.run;
				const rate = want === 0 ? GROUND_STOP : want * f.vx < 0 ? GROUND_TURN : GROUND_ACCEL;
				f.vx = approach(f.vx, want, rate * STEP);
			} else {
				drift(f, px, 1);
				// down, in the air: fall like a stone
				if (downEdge && f.vy < 4 && !f.fast) {
					f.fast = true;
					f.vy = Math.min(f.vy, -s.fall * 0.8);
				}
			}
			if (f.wantT > 0 && f.busy <= 0 && begin(b, f, pad)) break;
			if (f.busy <= 0 && f.jumpBuf > 0 && f.jumpBuf <= JUMP_BUFFER - SQUAT) jump(b, f, px);
			if (f.grounded && f.busy <= 0 && f.dropBuf > 0 && f.dropBuf <= JUMP_BUFFER - DROP_SQUAT && f.downHeld && !PLATS[f.on].solid) {
				f.drop = DROP_TIME;
				f.grounded = false;
				f.on = -1;
				f.vy = -3;
				f.dropBuf = 0;
			}
			break;
		}
		case 'attack': {
			const m = s.moves[f.move as MoveId];
			if (m.lunge && f.grounded && f.t0 <= m.lunge.at && m.lunge.at < f.t) f.vx = f.face * m.lunge.vx;
			if (m.rise && f.t0 <= m.rise.at && m.rise.at < f.t) {
				f.vy = m.rise.vy;
				f.vx = f.face * m.rise.vx + px * m.rise.steer;
				f.grounded = false;
				f.on = -1;
				f.riseUsed = true;
				f.airMove = true;
				f.fast = false;
							b.events.push({ k: 'rise', who: f.slot });
			}
			if (m.shot && f.t0 <= m.shot.at && m.shot.at < f.t) loose(b, f, m.shot.kind, pad);
			if (f.grounded) f.vx = approach(f.vx, 0, GRIP * STEP);
			else drift(f, px, 0.6);
			if (m.next && m.cancel !== undefined && f.want === 1 && f.wantT > 0 && f.t >= m.cancel) {
				start(b, f, m.next, pad);
				break;
			}
			if (f.t >= m.total) {
				f.state = 'free';
				f.t = 0;
				f.move = null;
			}
			break;
		}
		case 'flinch': {
			if (f.grounded) f.vx = approach(f.vx, 0, GRIP * STEP);
			f.stun -= STEP;
			if (f.stun <= 0) ((f.state = 'free'), (f.t = 0));
			break;
		}
		case 'tumble': {
			f.vx = approach(f.vx, 0, KB_DECAY * STEP);
			f.stun -= STEP;
			if (f.stun <= 0 && !f.grounded) ((f.state = 'free'), (f.t = 0));
			break;
		}
		case 'down': {
			f.vx = approach(f.vx, 0, GRIP * STEP);
			if (!f.grounded) ((f.state = 'free'), (f.t = 0), (f.busy = 0.2));
			else if (f.t >= DOWN) ((f.state = 'rise'), (f.t = 0));
			break;
		}
		case 'rise': {
			f.vx = approach(f.vx, 0, GRIP * STEP);
			if (!f.grounded || f.t >= RISE) ((f.state = 'free'), (f.t = 0));
			break;
		}
		case 'guard': {
			f.vx = approach(f.vx, 0, GRIP * STEP);
			f.guard -= GUARD_DRAIN * STEP;
			if (f.stun > 0) f.stun -= STEP;
			if (f.guard <= 0) {
				shatter(b, f);
				break;
			}
			if (!f.grounded) ((f.state = 'free'), (f.t = 0));
			else if (f.stun <= 0 && f.t > 0.1) {
				if (!pad.d) ((f.state = 'free'), (f.t = 0), (f.busy = 0.05));
				// a jump is a way out of a guard
				else if (f.jumpBuf > 0 && f.jumpBuf <= JUMP_BUFFER - SQUAT) ((f.state = 'free'), (f.t = 0), jump(b, f, px));
			}
			break;
		}
		case 'broken': {
			if (f.grounded) f.vx = approach(f.vx, 0, GRIP * STEP);
			f.stun -= STEP;
			if (f.stun <= 0) ((f.state = 'free'), (f.t = 0), (f.guard = GUARD_AFTER));
			break;
		}
	}

	if (f.wantT > 0) f.wantT -= STEP;
	if (f.jumpBuf > 0) f.jumpBuf -= STEP;
	if (f.dropBuf > 0) f.dropBuf -= STEP;

	body(b, f, px);
}

/** Steering in the air. Faster than his own air speed (a throw, a lunge) he is only slowed by the air. */
function drift(f: Fighter, px: number, share: number): void {
	const want = px * f.spec.air;
	if (px === 0 || (want * f.vx > 0 && Math.abs(f.vx) > Math.abs(want))) f.vx = approach(f.vx, want, AIR_DRAG * STEP);
	else f.vx = approach(f.vx, want, AIR_ACCEL * share * STEP);
}

function jump(b: Bout, f: Fighter, px: number): boolean {
	const s = f.spec;
	if (f.grounded) {
		f.vy = f.upHeld ? s.jump : s.jump * SHORT_HOP;
		f.grounded = false;
		f.on = -1;
		b.events.push({ k: 'jump', who: f.slot, air: false });
	} else if (f.jumps > 0) {
		f.jumps--;
		f.vy = s.jump2;
		// the second jump can turn him round in the air
		if (px !== 0 && !(px * f.vx > 0 && Math.abs(f.vx) > s.air)) f.vx = px * s.air;
		b.events.push({ k: 'jump', who: f.slot, air: true });
	} else return false;
	f.fast = false;
	f.jumpBuf = 0;
	return true;
}

/** A buffered press comes out as a blow, by where the stick is and whether the feet are down. */
function begin(b: Bout, f: Fighter, pad: Readonly<Pad>): boolean {
	const up = pad.y > 0.5;
	const down = pad.y < -0.5;
	let id: MoveId;
	if (f.want === 1) id = f.grounded ? 'q1' : 'airq';
	else if (f.want === 2) id = up ? 'up' : down ? (f.grounded ? 'down' : 'spike') : 'side';
	else id = up ? 'rise' : 'special';
	const m: Move = f.spec.moves[id];
	f.want = 0;
	f.wantT = 0;
	if (m.rise && f.riseUsed) return false;
	if (m.shot) {
		// one blade out at a time: a second press calls it home early
		const out = m.shot.kind === 'blade' ? bladeOut(b, f.slot) : null;
		if (out) {
			if (!out.back) ((out.back = true), (out.speed = 4));
			return false;
		}
		if (!spare(b, f.slot)) return false;
	}
	start(b, f, id, pad);
	return true;
}

function start(b: Bout, f: Fighter, id: MoveId, pad: Readonly<Pad>): void {
	const px = dead(pad.x);
	if (px !== 0) f.face = px > 0 ? 1 : -1;
	f.state = 'attack';
	f.t = 0;
	f.t0 = 0;
	f.move = id;
	f.struck = false;
	f.airMove = !f.grounded;
	f.want = 0;
	f.wantT = 0;
	// up-and-strike is a blow, not a jump; down-and-strike is a blow, not a drop
	if (pad.y > 0.5) f.jumpBuf = 0;
	if (pad.y < -0.5) f.dropBuf = 0;
	// striking gives up what grace a fall had left him
	if (f.safe > SAFE_STRIKE) f.safe = SAFE_STRIKE;
	b.events.push({ k: 'swing', who: f.slot, move: id });
}

function loose(b: Bout, f: Fighter, kind: 'blade' | 'arrow', pad: Readonly<Pad>): void {
	const sh = spare(b, f.slot);
	if (!sh) return;
	sh.live = true;
	sh.kind = kind;
	sh.t = 0;
	sh.back = false;
	sh.hitOut = false;
	sh.hitBack = false;
	sh.x = sh.px = f.x + f.face * 0.7;
	sh.y = sh.py = f.y + 1.2;
	if (kind === 'blade') {
		sh.speed = SHOTS.blade.speed;
		sh.vx = f.face * sh.speed;
		sh.vy = 0;
	} else {
		// the stick aims it: up for a high arc, down (in the air) to shoot at the ground
		const deg = pad.y > 0.5 ? 40 : pad.y < -0.5 && !f.grounded ? -32 : 9;
		const rad = (deg * Math.PI) / 180;
		sh.speed = SHOTS.arrow.speed;
		sh.vx = f.face * Math.cos(rad) * sh.speed;
		sh.vy = Math.sin(rad) * sh.speed;
	}
	b.events.push({ k: 'loose', who: f.slot, shot: b.shots.indexOf(sh) });
}

function shatter(b: Bout, f: Fighter): void {
	f.state = 'broken';
	f.t = 0;
	f.stun = BROKEN;
	f.guard = 0;
	f.move = null;
	b.events.push({ k: 'break', who: f.slot });
}

/* ------------------------------------------------------------------ the body against the wall */

function body(b: Bout, f: Fighter, px: number): void {
	const s = f.spec;

	if (!f.grounded) {
		f.vy -= s.gravity * (f.vy > 0 ? 1 : FALL_MORE) * STEP;
		const cap = f.state === 'tumble' ? TUMBLE_FALL : f.fast ? s.fall * FAST : s.fall;
		if (f.vy < -cap) f.vy = -cap;
	}

	let nx = f.x + f.vx * STEP;
	let ny = f.y + f.vy * STEP;

	if (f.grounded) {
		const p = PLATS[f.on];
		ny = p.y;
		if (nx < p.x0 - TOE || nx > p.x1 + TOE) {
			f.grounded = false;
			f.on = -1;
		}
	} else {
		// coming down onto something
		if (f.vy <= 0) {
			let hit = -1;
			for (let i = 0; i < PLATS.length; i++) {
				const p = PLATS[i];
				if (f.y < p.y - 1e-6 || ny > p.y) continue;
				if (nx < p.x0 - TOE || nx > p.x1 + TOE) continue;
				if (!p.solid && (f.drop > 0 || (f.downHeld && f.state !== 'tumble' && f.state !== 'flinch'))) continue;
				if (hit < 0 || p.y > PLATS[hit].y) hit = i;
			}
			if (hit >= 0) {
				const fell = f.vy;
				f.x = nx;
				f.y = PLATS[hit].y;
				touchDown(b, f, hit, fell);
				return;
			}
		}
		// the stone under the walk: its end faces
		if (ny < WALK.y && nx > WALK.x0 - HALF && nx < WALK.x1 + HALF) {
			const left = f.x < (WALK.x0 + WALK.x1) / 2;
			const inward = left ? 1 : -1;
			const reaching = (f.state === 'free' || f.state === 'attack') && (px * inward > 0 || f.vx * inward > 0.5);
			if (reaching && ny > WALK.y - LIP && f.vy > -16) {
				// a foot on the lip is enough: up he comes
				f.x = left ? WALK.x0 - TOE + 0.04 : WALK.x1 + TOE - 0.04;
				f.y = WALK.y;
				f.vx = 0;
				touchDown(b, f, 0, Math.min(f.vy, 0));
				return;
			}
			nx = left ? WALK.x0 - HALF : WALK.x1 + HALF;
			if (f.state === 'tumble' && Math.abs(f.vx) > 6) {
				f.vx = -f.vx * 0.45;
				b.events.push({ k: 'bounce', who: f.slot, x: left ? WALK.x0 : WALK.x1, y: ny + 0.9 });
			} else f.vx = 0;
		}
	}
	f.x = nx;
	f.y = ny;
}

function touchDown(b: Bout, f: Fighter, on: number, fell: number): void {
	f.grounded = true;
	f.on = on;
	f.vy = 0;
	f.jumps = 1;
	f.riseUsed = false;
	f.fast = false;
	if (f.state === 'tumble') {
		if (fell < -BOUNCE_AT) {
			// too hard to stop: off the stones and up again
			f.grounded = false;
			f.on = -1;
			f.vy = -fell * 0.42;
			f.vx *= 0.72;
			b.events.push({ k: 'bounce', who: f.slot, x: f.x, y: f.y });
		} else if (f.stun <= 0.12) {
			f.state = 'free';
			f.t = 0;
			f.busy = 0.16;
			b.events.push({ k: 'land', who: f.slot, hard: true });
		} else {
			f.state = 'down';
			f.t = 0;
			f.stun = 0;
			f.safe = Math.max(f.safe, DOWN + RISE + 0.14);
			b.events.push({ k: 'land', who: f.slot, hard: true });
		}
		return;
	}
	if (f.state === 'attack' && f.airMove) {
		f.state = 'free';
		f.t = 0;
		f.move = null;
		f.busy = LAND_LAG;
	}
	b.events.push({ k: 'land', who: f.slot, hard: fell < -18 });
}

/* ------------------------------------------------------------------ blows */

/** The blow lands: damage, then the throw. `dir` is which way it sends him, +1 right. */
function strike(b: Bout, v: Fighter, by: Fighter, dmg: number, base: number, growth: number, angle: number, dir: number, cx: number, cy: number, shot: boolean): void {
	const x = Math.max(v.x - HALF, Math.min(cx, v.x + HALF));
	const y = Math.max(v.y, Math.min(cy, v.y + TALL));

	if (v.state === 'guard') {
		v.guard -= dmg * GUARD_COST;
		const lag = Math.min(LAG_MOST, LAG_BASE + dmg * LAG_PER_DMG) * 0.7;
		v.lag = lag;
		if (!shot) by.lag = lag;
		if (v.guard <= 0) {
			shatter(b, v);
			return;
		}
		v.vx = dir * (2 + dmg * 0.22);
		v.stun = 0.07 + dmg * 0.008;
		if (!shot) by.vx -= dir * 2;
		b.events.push({ k: 'block', who: v.slot, by: by.slot, x, y });
		return;
	}

	v.damage += dmg;
	by.dealt += dmg;
	const speed = throwSpeed(base, growth, v.damage, v.spec.weight);
	const rad = (angle * Math.PI) / 180;
	let dx = Math.cos(rad) * dir;
	let dy = Math.sin(rad);

	const vm = v.state === 'attack' && v.move ? v.spec.moves[v.move] : null;
	if (vm?.armour && v.t >= vm.armour[0] && v.t <= vm.armour[1]) {
		// it hurts, and he does not move
		const lag = Math.min(LAG_MOST, LAG_BASE + dmg * LAG_PER_DMG);
		v.lag = lag;
		if (!shot) by.lag = lag;
		b.events.push({ k: 'hit', who: v.slot, by: by.slot, x, y, dmg, speed: 0, dx, dy, how: 'armour', shot });
		return;
	}

	const shove = v.grounded && speed < SHOVE && angle < 60 && angle >= 0;
	const lag = Math.min(LAG_MOST, LAG_BASE + dmg * LAG_PER_DMG + (shove ? 0 : speed * LAG_PER_THROW));
	v.lag = lag;
	if (!shot) by.lag = lag;

	v.t = 0;
	v.move = null;
	v.want = 0;
	v.wantT = 0;
	v.jumpBuf = 0;
	v.dropBuf = 0;
	v.fast = false;
	v.riseUsed = false;
	v.drop = 0;
	v.stun = stunFor(speed);
	if (dir !== 0) v.face = dir > 0 ? -1 : 1;
	if (shove) {
		v.state = 'flinch';
		v.vx = dx * speed;
		v.vy = 0;
	} else {
		// driven into the stones, he comes up off them
		if (v.grounded && dy < 0) dy = -dy * 0.8;
		v.vx = dx * speed;
		v.vy = dy * speed;
		if (v.grounded && v.vy < 5) v.vy = 5;
		v.state = 'tumble';
		v.grounded = false;
		v.on = -1;
		const n = Math.hypot(v.vx, v.vy) || 1;
		dx = v.vx / n;
		dy = v.vy / n;
	}
	b.events.push({ k: 'hit', who: v.slot, by: by.slot, x, y, dmg, speed, dx, dy, how: shove ? 'shove' : 'throw', shot });
}

/** Which of his strikes, if any, is on the other man this step. */
function reach(a: Fighter, v: Fighter): Strike | null {
	if (a.state !== 'attack' || a.lag > 0 || a.struck || !a.move || !open(v)) return null;
	const m = a.spec.moves[a.move];
	for (const st of m.strikes) {
		if (a.t < st.from || a.t0 > st.to) continue;
		if (touches(a.x + a.face * st.x, a.y + st.y, st.r, v)) return st;
	}
	return null;
}

function deliver(b: Bout, a: Fighter, v: Fighter, st: Strike): void {
	a.struck = true;
	// away from the striker; a man standing inside him goes the way the striker faces
	const gap = v.x - a.x;
	const dir = Math.abs(gap) < 0.25 ? a.face : gap > 0 ? 1 : -1;
	strike(b, v, a, st.dmg, st.base, st.growth, st.angle, dir, a.x + a.face * st.x, a.y + st.y, false);
}

/** Both are looked at before either is struck, so two blows can land at once. */
function clash(b: Bout): void {
	const [p, q] = b.f;
	const i = reach(p, q);
	const j = reach(q, p);
	if (i) deliver(b, p, q, i);
	if (j) deliver(b, q, p, j);
}

/* ------------------------------------------------------------------ things in the air */

function stepShots(b: Bout): void {
	for (const sh of b.shots) {
		if (!sh.live) continue;
		sh.px = sh.x;
		sh.py = sh.y;
		sh.t += STEP;
		const owner = b.f[sh.by];
		const K = SHOTS[sh.kind];
		if (sh.kind === 'blade') {
			if (owner.state === 'dead' || owner.state === 'out' || sh.t > K.life) {
				sh.live = false;
				continue;
			}
			if (!sh.back) {
				sh.speed -= K.slow * STEP;
				if (sh.speed <= 2) {
					sh.back = true;
					sh.speed = 2;
				} else sh.x += Math.sign(sh.vx) * sh.speed * STEP;
			}
			if (sh.back) {
				const dx = owner.x - sh.x;
				const dy = owner.y + 1.15 - sh.y;
				const d = Math.hypot(dx, dy);
				if (d < 0.8) {
					sh.live = false;
					b.events.push({ k: 'catch', who: sh.by });
					continue;
				}
				sh.speed = Math.min(K.home, sh.speed + 70 * STEP);
				sh.vx = (dx / d) * sh.speed;
				sh.vy = (dy / d) * sh.speed;
				sh.x += sh.vx * STEP;
				sh.y += sh.vy * STEP;
			}
		} else {
			sh.vy -= SHOTS.arrow.gravity * STEP;
			sh.x += sh.vx * STEP;
			sh.y += sh.vy * STEP;
			// the stone stops it; boards do not
			if (sh.y <= WALK.y && sh.x > WALK.x0 && sh.x < WALK.x1) {
				sh.live = false;
				b.events.push({ k: 'stick', x: sh.py >= WALK.y ? sh.x : sh.x < 0 ? WALK.x0 : WALK.x1, y: Math.min(WALK.y, sh.py) });
				continue;
			}
			if (sh.t > K.life || sh.x < BLAST.left || sh.x > BLAST.right || sh.y < BLAST.bottom) {
				sh.live = false;
				continue;
			}
		}
		const v = b.f[1 - sh.by];
		if (!open(v)) continue;
		if (sh.kind === 'blade' && (sh.back ? sh.hitBack : sh.hitOut)) continue;
		if (!touches(sh.x, sh.y, K.r, v)) continue;
		const dir = sh.vx >= 0 ? 1 : -1;
		const dmg = sh.back ? K.back : K.dmg;
		if (sh.kind === 'blade') {
			if (sh.back) sh.hitBack = true;
			else sh.hitOut = true;
		} else sh.live = false;
		strike(b, v, owner, dmg, K.base, K.growth, K.angle, dir, sh.x, sh.y, true);
	}
}

/* ------------------------------------------------------------------ shoulders, and the edge of the world */

function upright(f: Fighter): boolean {
	return f.grounded && (f.state === 'free' || f.state === 'attack' || f.state === 'guard' || f.state === 'flinch' || f.state === 'broken');
}

/** Two on the same stones do not stand in one another. */
function shoulder(b: Bout): void {
	const [p, q] = b.f;
	if (p.on !== q.on || !upright(p) || !upright(q)) return;
	const d = q.x - p.x;
	const gap = BODY - Math.abs(d);
	if (gap <= 0) return;
	const dir = d > 0 ? 1 : d < 0 ? -1 : 1;
	const push = Math.min(gap * 0.5, PUSH * STEP);
	p.x -= dir * push;
	q.x += dir * push;
}

function past(f: Fighter): 'left' | 'right' | 'top' | 'bottom' | null {
	if (f.state === 'dead' || f.state === 'out') return null;
	if (f.x < BLAST.left) return 'left';
	if (f.x > BLAST.right) return 'right';
	if (f.y < BLAST.bottom) return 'bottom';
	if (f.y > BLAST.top) return 'top';
	return null;
}

function edges(b: Bout): void {
	const [p, q] = b.f;
	if (b.phase === 'over') {
		// the bout is settled: whoever is left is not lost to a last stray throw
		for (const f of b.f) if (past(f)) comeBack(b, f);
		return;
	}
	let sp = past(p);
	let sq = past(q);
	if (!sp && !sq) return;
	// both gone on one step, each on his last life: the worse hurt is the one who loses
	if (sp && sq && p.lives === 1 && q.lives === 1) {
		if (p.damage > q.damage) sq = null;
		else sp = null;
		comeBack(b, sp ? q : p);
	}
	if (sp) gone(b, p, q, sp);
	if (sq && (b.phase as Bout['phase']) !== 'over') gone(b, q, p, sq);
}

function gone(b: Bout, f: Fighter, other: Fighter, side: 'left' | 'right' | 'top' | 'bottom'): void {
	f.lives -= 1;
	f.falls += 1;
	other.kos += 1;
	b.events.push({
		k: 'ko',
		who: f.slot,
		x: Math.max(BLAST.left, Math.min(BLAST.right, f.x)),
		y: Math.max(BLAST.bottom, Math.min(BLAST.top, f.y)),
		side,
		lives: f.lives
	});
	f.vx = 0;
	f.vy = 0;
	f.move = null;
	f.lag = 0;
	f.stun = 0;
	f.want = 0;
	f.grounded = false;
	f.on = -1;
	if (f.lives <= 0) {
		f.state = 'out';
		b.phase = 'over';
		b.clock = 0;
		b.winner = other.slot;
		b.events.push({ k: 'over', who: other.slot });
	} else {
		f.state = 'dead';
		f.t = 0;
	}
}

function comeBack(b: Bout, f: Fighter): void {
	const at = RETURNS[f.slot];
	f.x = f.px = at.x;
	f.y = f.py = at.y;
	f.vx = 0;
	f.vy = 0;
	f.face = f.slot === 0 ? 1 : -1;
	f.state = 'free';
	f.t = 0;
	f.damage = 0;
	f.guard = 1;
	f.safe = SAFE_RETURN;
	f.jumps = 1;
	f.riseUsed = false;
	f.grounded = false;
	f.on = -1;
	f.busy = 0;
	f.drop = 0;
	f.fast = false;
	b.events.push({ k: 'back', who: f.slot });
}

/* ------------------------------------------------------------------ for tests and the debug panel */

/** Everything that matters about a bout, as plain numbers: two bouts that agree here are the same bout. */
export function snapshot(b: Bout): string {
	const r = (n: number) => Math.round(n * 1e6) / 1e6;
	return JSON.stringify({
		phase: b.phase,
		steps: b.steps,
		winner: b.winner,
		f: b.f.map((f) => [f.state, f.move, r(f.x), r(f.y), r(f.vx), r(f.vy), f.face, f.damage, f.lives, r(f.guard), f.grounded, f.on]),
		shots: b.shots.filter((s) => s.live).map((s) => [s.kind, s.by, r(s.x), r(s.y), s.back])
	});
}
