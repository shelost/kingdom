/**
 * Side-on movement: a body that runs, leaps, lands and swings against a grid of tiles. No three.js
 * and no rules of any one game: a level hands over a grid and its moving platforms, a game hands over
 * what the player is pressing, and `stepBody` moves the body one fixed step.
 *
 * Metres and seconds. `x` runs east (right on the screen), `y` runs up. A tile is one metre; the body's
 * `x, y` is the middle of its feet.
 *
 * What makes it pleasant is all here, so it can be tuned in one place and tested without a screen:
 *   a run that gathers        quick to a run, then slowly up to a sprint while the stick stays down
 *   a jump as long as the press   let go early and the rise is cut short
 *   grace at a ledge          for a moment after the ground is gone a jump still counts
 *   grace before landing      a jump pressed just too soon is kept and used on touching down
 *   grace at a corner         a toe that catches a ledge steps up; a head that clips one slides round
 */

/* ------------------------------------------------------------------ the numbers */

export type Tuning = {
	/** Metres a second the legs reach at once, and the sprint they gather to if the run is kept up. */
	run: number;
	sprint: number;
	/** Metres a second, each second: starting off, gathering to the sprint, stopping, and turning on the heel. */
	accel: number;
	gather: number;
	decel: number;
	turn: number;
	airAccel: number;
	airDecel: number;
	airTurn: number;
	/** The speed a jump leaves the ground at. */
	jump: number;
	/** Gravity while rising, while falling, and the share of it felt near the top of a held jump. */
	gravityUp: number;
	gravityDown: number;
	apexSpeed: number;
	apexGravity: number;
	/** Letting go of the button while rising faster than this drops the rise to it. */
	cut: number;
	maxFall: number;
	/** Seconds a jump still counts after the ledge is gone, and seconds a press is kept before landing. */
	coyote: number;
	buffer: number;
	/** A ledge this far above the feet is stepped onto; a ceiling corner this far in is slid round. */
	ledge: number;
	corner: number;
	/** On the cord: gravity, how hard the stick pumps the swing, the lift a leap off it gives, and the rope's shortest and longest reach. */
	ropeGravity: number;
	ropePump: number;
	ropeLeap: number;
	ropeMin: number;
	ropeMax: number;
	/** How far the rope is drawn in after it catches, and how fast. */
	ropeReel: number;
	ropeReelSpeed: number;
};

/**
 * How much quicker than first tuned. Speeds are multiplied by it and pulls (gravity, starting,
 * stopping, turning, the swing's pump) by its square, so every jump and swing keeps its shape and
 * reach and only takes less time: the road's gaps ask what they asked. The forgiving windows
 * (coyote, buffer) stay in seconds, as they are for the hand, not the body.
 */
const PACE = 1.6;
const PULL = PACE * PACE;

export const TUNING: Tuning = {
	run: 6.4 * PACE,
	sprint: 8.2 * PACE,
	accel: 34 * PULL,
	gather: 2.6 * PULL,
	decel: 30 * PULL,
	turn: 62 * PULL,
	airAccel: 26 * PULL,
	airDecel: 5 * PULL,
	airTurn: 38 * PULL,
	jump: 14.6 * PACE,
	gravityUp: 33 * PULL,
	gravityDown: 52 * PULL,
	apexSpeed: 2.2 * PACE,
	apexGravity: 0.55,
	cut: 5.2 * PACE,
	maxFall: 23 * PACE,
	coyote: 0.11,
	buffer: 0.13,
	ledge: 0.36,
	corner: 0.28,
	ropeGravity: 30 * PULL,
	ropePump: 7 * PULL,
	ropeLeap: 4.2 * PACE,
	ropeMin: 2.2,
	ropeMax: 5.6,
	ropeReel: 0.9,
	ropeReelSpeed: 2.4 * PACE
};

/** The fixed step everything is moved by: games gather frame time and spend it in these. */
export const STEP = 1 / 120;

/* ------------------------------------------------------------------ the ground */

export const EMPTY = 0;
/** Earth and rock: solid from every side. */
export const SOLID = 1;
/** A plank: stood on from above, passed through from below and from the side. */
export const PLANK = 2;

/** Tiles by column and row, row 0 at the bottom. Beyond the two ends is wall; below the bottom is a fall. */
export type Grid = { w: number; h: number; cells: Uint8Array };

export function makeGrid(w: number, h: number): Grid {
	return { w, h, cells: new Uint8Array(w * h) };
}

export function tileAt(g: Grid, cx: number, cy: number): number {
	if (cx < 0 || cx >= g.w) return SOLID;
	if (cy < 0 || cy >= g.h) return EMPTY;
	return g.cells[cy * g.w + cx];
}

export function setTile(g: Grid, cx: number, cy: number, t: number): void {
	if (cx >= 0 && cx < g.w && cy >= 0 && cy < g.h) g.cells[cy * g.w + cx] = t;
}

/**
 * A raft, a lift, a cloud: a slab that moves and is stood on from above only. `x` is its middle and
 * `y` its top. Whoever moves it writes `px, py` (where it was a step ago) before changing `x, y`.
 */
export type Platform = { x: number; y: number; w: number; px: number; py: number; on: boolean };

export function makePlatform(x: number, y: number, w: number): Platform {
	return { x, y, w, px: x, py: y, on: true };
}

export type World = { grid: Grid; platforms: Platform[] };

/* ------------------------------------------------------------------ the body */

export type Rope = { hx: number; hy: number; len: number; want: number };

export type Body = {
	x: number;
	y: number;
	vx: number;
	vy: number;
	/** The speed of the raft it last left, kept until it lands: a hop on a raft comes down on the raft. */
	cvx: number;
	/** Half its width, and its height. */
	hw: number;
	h: number;
	/** The way it faces: 1 east, -1 west. */
	face: 1 | -1;
	grounded: boolean;
	/** The platform under its feet, or -1. */
	on: number;
	coyote: number;
	buffer: number;
	/** Rising from a jump the button is still shaping. */
	jumping: boolean;
	/** Seconds planks are fallen through. */
	drop: number;
	/** Seconds the stick and buttons are not heard (struck, thrown back). */
	stun: number;
	rope: Rope | null;
	/** How high the hand that holds the cord is above the feet. */
	grip: number;
	/** Seconds since the feet last left the ground. */
	air: number;
	/* what happened in the last step, for sound and dust */
	jumped: boolean;
	/** Metres a second the feet met the ground at, on the step they landed. */
	landed: number;
	bumped: boolean;
	/** Let go of the cord by leaping. */
	leapt: boolean;
};

export function makeBody(x: number, y: number, hw = 0.3, h = 1.7): Body {
	return { x, y, vx: 0, vy: 0, cvx: 0, hw, h, face: -1, grounded: false, on: -1, coyote: 0, buffer: 0, jumping: false, drop: 0, stun: 0, rope: null, grip: 1.45, air: 0, jumped: false, landed: 0, bumped: false, leapt: false };
}

/** What is being pressed, as the body hears it. `jump` is true on the step the button goes down only. */
export type Pad = { x: number; jump: boolean; jumpHeld: boolean; down: boolean };

export const NO_PAD: Pad = { x: 0, jump: false, jumpHeld: false, down: false };

const EPS = 1e-4;
const SIDES = [-1, 1];

const approach = (v: number, to: number, by: number) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));

function solidBetween(g: Grid, cx: number, y0: number, y1: number): boolean {
	const a = Math.floor(y0 + EPS);
	const b = Math.floor(y1 - EPS);
	for (let cy = a; cy <= b; cy++) if (tileAt(g, cx, cy) === SOLID) return true;
	return false;
}

/** Is there room for the body with its feet at `(x, y)`? */
export function fits(g: Grid, x: number, y: number, hw: number, h: number): boolean {
	const c0 = Math.floor(x - hw + EPS);
	const c1 = Math.floor(x + hw - EPS);
	for (let cx = c0; cx <= c1; cx++) if (solidBetween(g, cx, y, y + h)) return false;
	return true;
}

/** Slide along x, stopping at a wall. A wall no higher than a toe-catch is stepped onto instead. */
function moveX(b: Body, dx: number, w: World, t: Tuning): boolean {
	if (dx === 0) return false;
	b.x += dx;
	const g = w.grid;
	const cx = dx > 0 ? Math.floor(b.x + b.hw) : Math.floor(b.x - b.hw);
	if (!solidBetween(g, cx, b.y, b.y + b.h)) return false;
	// the wall's top, if it is one a foot could clear
	const top = Math.floor(b.y + EPS) + 1;
	if (top - b.y <= t.ledge && tileAt(g, cx, top) !== SOLID && fits(g, b.x, top, b.hw, b.h)) {
		b.y = top;
		if (b.vy < 0) b.vy = 0;
		return false;
	}
	b.x = dx > 0 ? cx - b.hw - EPS : cx + 1 + b.hw + EPS;
	return true;
}

/** Fall or rise along y. Returns the speed of a landing, or 0. */
function moveY(b: Body, dy: number, w: World, t: Tuning): number {
	const g = w.grid;
	const before = b.y;
	b.y += dy;
	const c0 = Math.floor(b.x - b.hw + EPS);
	const c1 = Math.floor(b.x + b.hw - EPS);
	if (dy <= 0) {
		const cy = Math.floor(b.y);
		let top = -Infinity;
		let on = -1;
		for (let cx = c0; cx <= c1; cx++) {
			const tile = tileAt(g, cx, cy);
			if (tile === SOLID || (tile === PLANK && b.drop <= 0 && before >= cy + 1 - 1e-3)) top = cy + 1;
		}
		// a walker steps up onto a deck that lies a toe-catch above the ground; anyone else must come down onto it
		const reach = b.grounded ? t.ledge : 1e-3;
		for (let i = 0; i < w.platforms.length; i++) {
			const p = w.platforms[i];
			if (!p.on) continue;
			if (b.x + b.hw <= p.x - p.w / 2 || b.x - b.hw >= p.x + p.w / 2) continue;
			// above it a step ago (wherever it then was), at or under its top now
			if (before + reach >= Math.min(p.y, p.py) && b.y <= p.y && p.y > top) {
				top = p.y;
				on = i;
			}
		}
		if (top > -Infinity && b.y <= top) {
			const speed = -b.vy;
			b.y = top;
			b.vy = 0;
			b.on = on;
			return Math.max(speed, 1e-3);
		}
		return 0;
	}
	const cy = Math.floor(b.y + b.h);
	let hit = false;
	for (let cx = c0; cx <= c1; cx++) if (tileAt(g, cx, cy) === SOLID) hit = true;
	if (hit) {
		// a head that only clips a corner slides round it
		for (let n = 0.07; n <= t.corner + 1e-6; n += 0.07) {
			for (const side of SIDES) {
				if (fits(g, b.x + side * n, b.y, b.hw, b.h)) {
					b.x += side * n;
					return 0;
				}
			}
		}
		b.y = cy - b.h - EPS;
		b.vy = 0;
		b.jumping = false;
		b.bumped = true;
	}
	return 0;
}

/** Catch the cord on a hook at `(hx, hy)`: the body hangs from its grip and swings. */
export function attach(b: Body, hx: number, hy: number, t: Tuning = TUNING): void {
	const d = Math.hypot(b.x - hx, b.y + b.grip - hy);
	const len = Math.max(t.ropeMin, Math.min(t.ropeMax, d));
	b.rope = { hx, hy, len, want: Math.max(t.ropeMin, len - t.ropeReel) };
	b.jumping = false;
	b.grounded = false;
	b.on = -1;
	b.coyote = 0;
	b.buffer = 0;
	b.vx += b.cvx;
	b.cvx = 0;
}

export function release(b: Body): void {
	b.rope = null;
}

/** Move the body one fixed step. Platforms must already have been moved for this step. */
export function stepBody(b: Body, pad: Pad, w: World, t: Tuning = TUNING, dt: number = STEP): void {
	b.jumped = false;
	b.landed = 0;
	b.bumped = false;
	b.leapt = false;
	const was = b.grounded;
	if (b.stun > 0) {
		b.stun -= dt;
		pad = NO_PAD;
	}
	if (b.drop > 0) b.drop -= dt;
	b.coyote -= dt;
	b.buffer -= dt;
	if (pad.jump) b.buffer = t.buffer;

	// carried by what it stands on
	const rode = b.on;
	let carryX = 0;
	let carryY = 0;
	if (b.on >= 0) {
		const p = w.platforms[b.on];
		if (!p || !p.on) {
			b.on = -1;
			b.grounded = false;
		} else {
			carryX = (p.x - p.px) / dt;
			carryY = (p.y - p.py) / dt;
			moveX(b, p.x - p.px, w, t);
			b.y = p.y;
		}
	}

	const want = Math.max(-1, Math.min(1, pad.x));
	if (Math.abs(want) > 0.1) b.face = want > 0 ? 1 : -1;

	if (b.rope) {
		swing(b, pad, want, w, t, dt);
		return;
	}

	/* ---- along the ground or through the air */
	const ground = b.grounded;
	if (Math.abs(want) < 0.1) b.vx = approach(b.vx, 0, (ground ? t.decel : t.airDecel) * dt);
	else if (b.vx * want < 0) b.vx = approach(b.vx, want * t.run, (ground ? t.turn : t.airTurn) * dt);
	else {
		const speed = Math.abs(b.vx);
		const run = t.run * Math.abs(want);
		const top = t.sprint * Math.abs(want);
		if (speed < run) b.vx = approach(b.vx, Math.sign(want) * run, (ground ? t.accel : t.airAccel) * dt);
		else if (speed > top + 1e-6) b.vx = approach(b.vx, Math.sign(want) * top, (ground ? t.decel : t.airDecel) * dt);
		else if (ground) b.vx = approach(b.vx, Math.sign(want) * top, t.gather * dt);
	}

	/* ---- the jump */
	if (pad.down && pad.jump && ground && b.on < 0 && standsOnPlankOnly(b, w.grid)) {
		// down and jump on a plank: fall through it
		b.drop = 0.22;
		b.buffer = 0;
		b.grounded = false;
	} else if (b.buffer > 0 && (ground || b.coyote > 0)) {
		b.vy = t.jump + Math.max(0, carryY);
		b.jumping = true;
		b.jumped = true;
		b.buffer = 0;
		b.coyote = 0;
		b.grounded = false;
		b.on = -1;
	}

	/* ---- gravity */
	if (b.jumping && !pad.jumpHeld && b.vy > t.cut) {
		b.vy = t.cut;
		b.jumping = false;
	}
	if (b.vy <= 0) b.jumping = false;
	let g = b.vy > 0 ? t.gravityUp : t.gravityDown;
	if (!b.grounded && pad.jumpHeld && Math.abs(b.vy) < t.apexSpeed) g *= t.apexGravity;
	b.vy = Math.max(-t.maxFall, b.vy - g * dt);

	// what carried it gives its speed on parting
	if (rode >= 0 && b.on !== rode) b.cvx = carryX;
	if (moveX(b, (b.vx + (b.on < 0 ? b.cvx : 0)) * dt, w, t)) b.vx = b.cvx = 0;
	const hit = moveY(b, b.vy * dt, w, t);
	settle(b, was, hit, t, dt);
	if (b.grounded) b.cvx = 0;
	else if (rode >= 0 && !b.jumped) b.cvx = carryX;
}

function standsOnPlankOnly(b: Body, g: Grid): boolean {
	const cy = Math.floor(b.y - 0.5);
	const c0 = Math.floor(b.x - b.hw + EPS);
	const c1 = Math.floor(b.x + b.hw - EPS);
	let plank = false;
	for (let cx = c0; cx <= c1; cx++) {
		const tile = tileAt(g, cx, cy);
		if (tile === SOLID) return false;
		if (tile === PLANK) plank = true;
	}
	return plank;
}

/** After the move: on the ground or off it, and what that starts. */
function settle(b: Body, was: boolean, hit: number, t: Tuning, dt: number): void {
	if (hit > 0) {
		b.grounded = true;
		if (!was) b.landed = hit;
		b.air = 0;
	} else {
		if (was && !b.jumped && b.drop <= 0) b.coyote = t.coyote;
		b.grounded = false;
		b.on = -1;
		b.air += dt;
	}
}

/** Hanging from the cord: a pendulum the stick can pump, let go of by a leap. */
function swing(b: Body, pad: Pad, want: number, w: World, t: Tuning, dt: number): void {
	const r = b.rope!;
	if (b.buffer > 0) {
		// leap off: keep the swing's speed and add a little lift
		b.rope = null;
		b.buffer = 0;
		b.vy = Math.max(b.vy, 0) + t.ropeLeap;
		b.vx *= 1.06;
		b.leapt = true;
		b.jumping = false;
		return;
	}
	r.len = approach(r.len, r.want, t.ropeReelSpeed * dt);
	b.vy -= t.ropeGravity * dt;
	// the stick pushes along the swing
	let nx = b.x - r.hx;
	let ny = b.y + b.grip - r.hy;
	let d = Math.hypot(nx, ny) || 1e-6;
	nx /= d;
	ny /= d;
	if (Math.abs(want) > 0.1 && ny < 0) {
		b.vx += -ny * want * t.ropePump * dt;
		b.vy += nx * want * t.ropePump * dt;
	}
	const wasGround = b.grounded;
	if (moveX(b, b.vx * dt, w, t)) b.vx = 0;
	const hit = moveY(b, b.vy * dt, w, t);
	// the rope is a length, not a rod: taut it holds, slack it does nothing
	nx = b.x - r.hx;
	ny = b.y + b.grip - r.hy;
	d = Math.hypot(nx, ny) || 1e-6;
	if (d > r.len) {
		nx /= d;
		ny /= d;
		const tx = r.hx + nx * r.len;
		const ty = r.hy + ny * r.len - b.grip;
		if (fits(w.grid, tx, ty, b.hw, b.h)) {
			b.x = tx;
			b.y = ty;
		}
		const out = b.vx * nx + b.vy * ny;
		if (out > 0) {
			b.vx -= out * nx;
			b.vy -= out * ny;
		}
	}
	if (hit > 0) {
		// feet on the ground: the cord comes free
		b.rope = null;
		b.grounded = true;
		b.landed = wasGround ? 0 : hit;
		b.air = 0;
	} else {
		b.grounded = false;
		b.on = -1;
		b.air += dt;
	}
}

/** The top of whatever would be stood on at or under `(x, y)`: earth, a plank or a platform. -Infinity over a drop. For shadows and for aim. */
export function floorBelow(w: World, x: number, y: number): number {
	let top = -Infinity;
	for (let i = 0; i < w.platforms.length; i++) {
		const p = w.platforms[i];
		if (p.on && Math.abs(x - p.x) <= p.w / 2 && p.y <= y + 0.05 && p.y > top) top = p.y;
	}
	const cx = Math.floor(x);
	if (cx < 0 || cx >= w.grid.w) return top;
	for (let cy = Math.min(w.grid.h - 1, Math.floor(y + 0.05) - 1); cy >= 0; cy--) {
		if (cy + 1 <= top) break;
		if (w.grid.cells[cy * w.grid.w + cx] !== EMPTY) return cy + 1;
	}
	return top;
}

/* ------------------------------------------------------------------ measures, for level design and tests */

/** How high a jump rises with the button held `hold` seconds, on flat ground. */
export function jumpHeight(hold: number, t: Tuning = TUNING): number {
	const w: World = { grid: flatGrid(8, 40, 1), platforms: [] };
	const b = makeBody(4, 1);
	b.grounded = true;
	let top = 0;
	for (let i = 0; i < 600; i++) {
		const s = i * STEP;
		stepBody(b, { x: 0, jump: i === 0, jumpHeld: s < hold, down: false }, w, t);
		top = Math.max(top, b.y - 1);
		if (i > 2 && b.grounded) break;
	}
	return top;
}

/** How far a held jump carries along flat ground, taken at `speed` metres a second. */
export function jumpLength(speed: number, t: Tuning = TUNING): number {
	const w: World = { grid: flatGrid(80, 40, 1), platforms: [] };
	const b = makeBody(4, 1);
	b.grounded = true;
	b.vx = speed;
	const from = b.x;
	for (let i = 0; i < 600; i++) {
		stepBody(b, { x: 1, jump: i === 0, jumpHeld: true, down: false }, w, t);
		if (i > 2 && b.grounded) break;
	}
	return b.x - from;
}

/** A grid with `floor` rows of earth along the bottom. */
export function flatGrid(w: number, h: number, floor: number): Grid {
	const g = makeGrid(w, h);
	for (let cy = 0; cy < floor; cy++) for (let cx = 0; cx < w; cx++) setTile(g, cx, cy, SOLID);
	return g;
}
