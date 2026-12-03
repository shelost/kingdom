import { rng } from '../core/rng';

/**
 * Gyuku (격구), the rules: the field and its boards, the ball, the horses' paces, the stroke, and how
 * the riders the computer holds choose where to go. No three.js here, so a test can run a whole match.
 *
 * The field runs along z. The Blue band (side 0) attacks the goal at +z, the Red band (side 1) the
 * goal at -z. A heading `yaw` faces (sin yaw, cos yaw), as a figure turned by `root.rotation.y = yaw`
 * does, and the horse's right, the off side where the stick is carried, is (-cos yaw, sin yaw).
 * A turn of +1 is to the right, which lowers the yaw.
 */

export const FIELD = {
	/** Half the length: the goal lines are at z = ±halfL. */
	halfL: 50,
	/** Half the width: the side boards stand at x = ±halfW. */
	halfW: 32,
	/** Three gumun stand on each goal line, centred at these x; a goal is a ball between one gate's posts, at ±goalHalf. */
	gates: [-16, 0, 16],
	goalHalf: 2.5,
	postR: 0.14,
	/** The boards' height, for the picture. */
	board: 0.55
} as const;

export const BALL_R = 0.07;
const GRAVITY = 9.8;
/** Rolling on grass: a steady drag and one that grows with the pace. */
const ROLL = 1.15;
const ROLL_K = 0.24;

export const HORSE = {
	/** Metres a second at a full gallop, and in a burst (Spur). */
	top: 15,
	burst: 20,
	burstTime: 1.6,
	burstCost: 0.34,
	/** Reserve for bursts regained each second (of 1). */
	refill: 0.1,
	accel: 5.6,
	burstAccel: 10,
	/** Reined in hard. */
	brake: 10,
	/** Let alone, a horse slows only slowly: it must be reined in to stop. */
	drift: 0.35,
	/** Eased back to a slower pace. */
	ease: 1.2,
	back: -1.4,
	/** The sideways pull a horse can hold in a turn (m/s²), and the fastest it turns (rad/s): wide at the gallop, tight at the walk. */
	grip: 18,
	spin: 2.7,
	/** Two circles along the body, for riding into one another and into the ball. */
	body: 0.58,
	bodyR: 0.56
} as const;

export const STROKE = {
	/** The whole swing, and when in it the head meets the ball (seconds). */
	dur: 0.5,
	contact: 0.25,
	/** Reach, in the horse's frame: `f` forward of the girth, `s` out to the side the stick swings on. */
	fMin: -0.5,
	fMax: 2.4,
	sMin: 0.45,
	sMax: 2.3,
	yMax: 0.75,
	/** Where a stroke is sweetest. */
	f0: 0.9,
	s0: 1.2,
	max: 40,
	/** How far a stroke can be angled off the heading: by the reins for a player, the same for the computer. */
	angle: 0.4
} as const;

/**
 * The whirl (invention: no source describes it): hold Strike and the stick goes round over the head; let go
 * and it comes down harder the longer it went round, but wilder. A tap is a plain stroke.
 */
export const WHIRL = {
	/** Seconds to a full whirl. */
	full: 1.1,
	/** Below this much of a whirl a stroke is plain. */
	min: 0.2,
	/** Extra power at a full whirl (×), and how much wilder it goes. */
	power: 0.75,
	wild: 1.2
} as const;

export const MATCH = {
	/** First to this many goals wins. */
	goals: 3,
	/** Seconds of play; the clock stands while the riders line up after a goal. */
	time: 240,
	/** The line-up before the ball is thrown in, and the pause after a goal. */
	ready: 2.2,
	goalPause: 3.2
} as const;

export type Side = 0 | 1;
export type Role = 'ball' | 'back' | 'ahead';
export type Phase = 'ready' | 'play' | 'goal' | 'over';

/** One rider's hands this frame. `go` -1..1 reins in or spurs on; `turn` -1..1, + to the right; `spur` and `strike` are presses. */
export type Ride = {
	go: number;
	turn: number;
	spur: boolean;
	strike: boolean;
	/** Strike still held down: the stick whirls until it is let go. */
	hold?: boolean;
	/** Radians to angle a stroke off the horse's heading (+ to the left); taken from `turn` if unset. */
	aim?: number;
};

export type Rider = {
	id: number;
	side: Side;
	/** Ridden by the computer. */
	ai: boolean;
	x: number;
	z: number;
	yaw: number;
	/** Metres a second along the heading; below 0 backing. */
	speed: number;
	/** Radians a second, + to the right. */
	turn: number;
	/** The ground the horse covers: it follows the heading a little late, so a horse has weight in a turn. */
	vx: number;
	vz: number;
	/** 0..1 kept for bursts; seconds of burst left. */
	reserve: number;
	burst: number;
	/** Seconds into a swing, or -1; the side it swings on (1 off, -1 near), and whether it has met the ball yet. */
	swing: number;
	swingSide: 1 | -1;
	swingDone: boolean;
	/** 0..1 of a whirl wound up, or -1; the whirl the swing under way was let go at. */
	wind: number;
	whirl: number;
	aim: number;
	role: Role;
	/** Seconds since a shove, for the picture. */
	shoved: number;
	/** The hands, kept so a frame allocates nothing. */
	ride: Ride;
};

export type Ball = { x: number; y: number; z: number; vx: number; vy: number; vz: number };

export type Match = {
	seed: number;
	rand: () => number;
	riders: Rider[];
	ball: Ball;
	score: [number, number];
	/** Seconds of play left. */
	clock: number;
	phase: Phase;
	/** Seconds left of the line-up or the pause after a goal. */
	timer: number;
	/** The rider the player holds, or -1 when the computer rides them all. */
	you: number;
	lastHit: number;
	/** A goal has decided it: the match ends when the pause after it does. */
	decided: boolean;
	winner: Side | null;
	t: number;
};

export type MatchEvent =
	| { kind: 'whistle' }
	| { kind: 'spur'; rider: number }
	| { kind: 'whirl'; rider: number }
	| { kind: 'swing'; rider: number; side: 1 | -1; whirl: number }
	| { kind: 'hit'; rider: number; power: number; q: number; side: 1 | -1; whirl: number }
	| { kind: 'miss'; rider: number }
	| { kind: 'board'; speed: number }
	| { kind: 'post'; speed: number }
	| { kind: 'bump'; a: number; b: number; force: number }
	| { kind: 'goal'; side: Side; rider: number }
	| { kind: 'over'; winner: Side | null };

/** Where the ball sits beside a rider: forward of the girth, out to the side, which side, how far, and whether a swing meets it, and how well. */
export type Reach = { f: number; s: number; side: 1 | -1; d: number; ok: boolean; q: number };

/* ------------------------------------------------------------------ helpers */

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export function wrap(a: number): number {
	while (a > Math.PI) a -= Math.PI * 2;
	while (a < -Math.PI) a += Math.PI * 2;
	return a;
}
const SUB = 1 / 120;

/** Where each rider lines up, by side and place in the side: the first is nearest the ball. */
const LINE: [number, number][][] = [
	[
		[-3, -8],
		[7, -24]
	],
	[
		[3, 8],
		[-7, 24]
	]
];

/* ------------------------------------------------------------------ a match */

export function makeMatch(seed = 1, o: { you?: number } = {}): Match {
	const you = o.you ?? 0;
	const riders: Rider[] = [];
	for (let i = 0; i < 4; i++) {
		riders.push({
			id: i,
			side: (i < 2 ? 0 : 1) as Side,
			ai: i !== you,
			x: 0,
			z: 0,
			yaw: 0,
			speed: 0,
			turn: 0,
			vx: 0,
			vz: 0,
			reserve: 1,
			burst: 0,
			swing: -1,
			swingSide: 1,
			swingDone: true,
			wind: -1,
			whirl: 0,
			aim: 0,
			role: i % 2 === 0 ? 'ball' : 'back',
			shoved: 9,
			ride: { go: 0, turn: 0, spur: false, strike: false }
		});
	}
	const m: Match = {
		seed,
		rand: rng(seed * 7919 + 13),
		riders,
		ball: { x: 0, y: BALL_R, z: 0, vx: 0, vy: 0, vz: 0 },
		score: [0, 0],
		clock: MATCH.time,
		phase: 'ready',
		timer: MATCH.ready,
		you,
		lastHit: -1,
		decided: false,
		winner: null,
		t: 0
	};
	lineUp(m);
	return m;
}

/** Everyone back to the centre, the ball still between the two sides. */
export function lineUp(m: Match): void {
	for (const r of m.riders) {
		const [x, z] = LINE[r.side][r.id % 2];
		r.x = x;
		r.z = z;
		r.yaw = r.side === 0 ? 0 : Math.PI;
		r.speed = r.turn = r.vx = r.vz = r.burst = 0;
		r.swing = -1;
		r.swingDone = true;
		r.wind = -1;
		r.whirl = 0;
		r.role = r.id % 2 === 0 ? 'ball' : 'back';
	}
	const b = m.ball;
	b.x = b.z = b.vx = b.vy = b.vz = 0;
	b.y = BALL_R;
}

/** The ball is bowled in between the two lines, a little differently each time. */
function throwIn(m: Match): void {
	const b = m.ball;
	b.vx = (m.rand() - 0.5) * 3.2;
	b.vz = (m.rand() - 0.5) * 1.6;
	b.vy = 1.6;
}

function finish(m: Match, ev: MatchEvent[]): void {
	m.phase = 'over';
	m.winner = m.score[0] > m.score[1] ? 0 : m.score[1] > m.score[0] ? 1 : null;
	ev.push({ kind: 'over', winner: m.winner });
}

/* ------------------------------------------------------------------ one step */

/**
 * Run the match on by `dt` seconds. `you` is the player's hands (ignored when `m.you` is -1); the
 * computer rides the rest. What happened is pushed onto `ev`.
 */
export function step(m: Match, dt: number, you: Ride | null, ev: MatchEvent[]): void {
	m.t += dt;
	if (m.phase === 'ready') {
		m.timer -= dt;
		if (m.timer <= 0) {
			m.phase = 'play';
			throwIn(m);
			ev.push({ kind: 'whistle' });
		}
	} else if (m.phase === 'play') {
		m.clock = Math.max(0, m.clock - dt);
		if (m.clock <= 0) finish(m, ev);
	} else if (m.phase === 'goal') {
		m.timer -= dt;
		if (m.timer <= 0) {
			if (m.decided) finish(m, ev);
			else {
				lineUp(m);
				m.phase = 'ready';
				m.timer = MATCH.ready;
			}
		}
	}

	roles(m);
	for (const r of m.riders) {
		// the player's hands, the computer's, or none (a rider left standing, for a check)
		const c = r.id === m.you ? (you ?? still(r.ride)) : r.ai ? think(m, r.id, r.ride) : still(r.ride);
		if (c !== r.ride) {
			r.ride.go = c.go;
			r.ride.turn = c.turn;
			r.ride.spur = c.spur;
			r.ride.strike = c.strike;
			r.ride.hold = c.hold;
			r.ride.aim = c.aim;
		}
		if (m.phase === 'ready') continue;
		if (c.spur && r.burst <= 0 && r.reserve >= HORSE.burstCost && r.speed > -0.3) {
			r.burst = HORSE.burstTime;
			r.reserve -= HORSE.burstCost;
			ev.push({ kind: 'spur', rider: r.id });
		}
		r.aim = c.aim ?? -clamp(c.turn, -1, 1) * STROKE.angle;
		// Strike starts the stick round; let go and it comes down (a tap comes down at once)
		if (c.strike && r.swing < 0 && r.wind < 0) {
			r.wind = 0;
			if (c.hold) ev.push({ kind: 'whirl', rider: r.id });
		} else if (r.wind >= 0 && c.hold) r.wind = Math.min(1, r.wind + dt / WHIRL.full);
		if (r.wind >= 0 && !c.hold) {
			r.whirl = r.wind < WHIRL.min ? 0 : (r.wind - WHIRL.min) / (1 - WHIRL.min);
			r.wind = -1;
			reachAt(m, r.id, STROKE.contact, scratch);
			r.swingSide = scratch.d < 9 ? scratch.side : 1;
			r.swing = 0;
			r.swingDone = false;
			ev.push({ kind: 'swing', rider: r.id, side: r.swingSide, whirl: r.whirl });
		}
	}

	const n = Math.max(1, Math.ceil(dt / SUB - 1e-9));
	const h = dt / n;
	for (let k = 0; k < n; k++) {
		for (const r of m.riders) ride(m, r, r.ride, h);
		shoulder(m, h, ev);
		for (const r of m.riders) swingOn(m, r, h, ev);
		hooves(m);
		roll(m, h, ev);
	}
}

function still(out: Ride): Ride {
	out.go = out.turn = 0;
	out.spur = out.strike = out.hold = false;
	out.aim = undefined;
	return out;
}

/* ------------------------------------------------------------------ the horses */

function ride(m: Match, r: Rider, c: Ride, h: number): void {
	r.shoved += h;
	if (m.phase === 'ready') {
		r.speed = r.turn = r.vx = r.vz = 0;
		return;
	}
	r.reserve = Math.min(1, r.reserve + HORSE.refill * h);
	if (r.burst > 0) r.burst = Math.max(0, r.burst - h);
	const go = clamp(c.go, -1, 1);
	let s = r.speed;
	if (r.burst > 0 && go >= 0) s = Math.min(HORSE.burst, s + HORSE.burstAccel * h);
	else if (go > 0.02) {
		const want = HORSE.top * go;
		s = s < want ? Math.min(want, s + HORSE.accel * h * (1 - (0.45 * Math.max(0, s)) / HORSE.top)) : Math.max(want, s - HORSE.ease * h);
	} else if (go < -0.02) {
		if (s > 0.25) s = Math.max(0, s - HORSE.brake * -go * h);
		else if (go < -0.5) s = Math.max(HORSE.back, s - 1.5 * h);
		else s = Math.min(0, s + 2 * h);
	} else s = s > 0 ? Math.max(0, s - HORSE.drift * h) : Math.min(0, s + 2 * h);
	// above the gallop after a burst, it comes back down
	if (r.burst <= 0 && s > HORSE.top) s = Math.max(HORSE.top, s - 1.5 * h);
	// a hard turn at the gallop costs pace
	const turnIn = clamp(c.turn, -1, 1);
	if (s > 7 && Math.abs(turnIn) > 0.5) s -= 0.9 * (Math.abs(turnIn) - 0.5) * h;
	r.speed = s;
	const v = Math.abs(s);
	const most = Math.min(HORSE.spin, HORSE.grip / Math.max(v, 0.5)) * (s < 0 ? 0.6 : 1);
	r.turn += (turnIn * most - r.turn) * (1 - Math.exp(-h * 7));
	r.yaw = wrap(r.yaw - r.turn * h);
	const fx = Math.sin(r.yaw);
	const fz = Math.cos(r.yaw);
	const k = 1 - Math.exp(-h * 6);
	r.vx += (fx * s - r.vx) * k;
	r.vz += (fz * s - r.vz) * k;
	r.x += r.vx * h;
	r.z += r.vz * h;
	// the boards: a horse will not ride through them, and slows if it is pressed into them
	const lx = FIELD.halfW - 1.1;
	const lz = FIELD.halfL - 1.4;
	if (Math.abs(r.x) > lx) {
		const n = Math.sign(r.x);
		r.x = n * lx;
		if (r.vx * n > 0) r.vx = 0;
		stall(r, fx * n, h);
	}
	if (Math.abs(r.z) > lz) {
		const n = Math.sign(r.z);
		r.z = n * lz;
		if (r.vz * n > 0) r.vz = 0;
		stall(r, fz * n, h);
	}
}

function stall(r: Rider, into: number, h: number): void {
	if (into > 0.2 && r.speed > 0) r.speed = Math.max(0, r.speed - (r.speed * 5 + 4) * into * h);
}

/** Riders shoulder one another off the line: bodies are pushed apart and their pace across the push is shared. */
function shoulder(m: Match, h: number, ev: MatchEvent[]): void {
	const rs = m.riders;
	const min = HORSE.bodyR * 2;
	for (let i = 0; i < rs.length; i++) {
		for (let j = i + 1; j < rs.length; j++) {
			const a = rs[i];
			const b = rs[j];
			if (Math.abs(a.x - b.x) > 4 || Math.abs(a.z - b.z) > 4) continue;
			const afx = Math.sin(a.yaw) * HORSE.body;
			const afz = Math.cos(a.yaw) * HORSE.body;
			const bfx = Math.sin(b.yaw) * HORSE.body;
			const bfz = Math.cos(b.yaw) * HORSE.body;
			let hit = 0;
			for (let p = -1; p <= 1; p += 2) {
				for (let q = -1; q <= 1; q += 2) {
					const dx = b.x + bfx * q - (a.x + afx * p);
					const dz = b.z + bfz * q - (a.z + afz * p);
					const d = Math.hypot(dx, dz);
					if (d >= min) continue;
					const nx = d > 1e-6 ? dx / d : 1;
					const nz = d > 1e-6 ? dz / d : 0;
					const push = (min - d) / 2;
					a.x -= nx * push;
					a.z -= nz * push;
					b.x += nx * push;
					b.z += nz * push;
					const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
					if (vn < 0) {
						const j2 = -vn * 0.55;
						a.vx -= nx * j2;
						a.vz -= nz * j2;
						b.vx += nx * j2;
						b.vz += nz * j2;
						hit = Math.max(hit, -vn);
					}
				}
			}
			if (hit > 2.5 && a.shoved > 0.6 && b.shoved > 0.6) {
				a.shoved = b.shoved = 0;
				ev.push({ kind: 'bump', a: a.id, b: b.id, force: hit });
			}
		}
	}
	void h;
}

/* ------------------------------------------------------------------ the stroke */

const quality = (f: number, s: number) => clamp(1 - Math.hypot((f - STROKE.f0) / 1.6, (s - STROKE.s0) / 1.2), 0.15, 1);
const scratch: Reach = { f: 0, s: 0, side: 1, d: 0, ok: false, q: 0 };

/**
 * Where the ball will sit beside rider `i` in `lead` seconds if both go on as they are going: what the
 * mark on the ball shows (a swing begun now meets the ball at `STROKE.contact`), and what the computer
 * riders strike by.
 */
export function reachAt(m: Match, i: number, lead: number, out: Reach): Reach {
	const r = m.riders[i];
	const b = m.ball;
	const sp = Math.hypot(b.vx, b.vz);
	let bx = b.x;
	let bz = b.z;
	if (sp > 0.01 && lead > 0) {
		const run = Math.max(0, Math.min(sp * lead - 0.5 * (ROLL + ROLL_K * sp) * lead * lead, (sp * sp) / (2 * (ROLL + ROLL_K * sp))));
		bx += (b.vx / sp) * run;
		bz += (b.vz / sp) * run;
	}
	const air = b.y > BALL_R + 0.01 || b.vy > 0;
	const by = air ? Math.max(BALL_R, b.y + b.vy * lead - 0.5 * GRAVITY * lead * lead) : BALL_R;
	const fx = Math.sin(r.yaw);
	const fz = Math.cos(r.yaw);
	const dx = bx - (r.x + r.vx * lead);
	const dz = bz - (r.z + r.vz * lead);
	const f = dx * fx + dz * fz;
	const sr = -dx * fz + dz * fx;
	out.f = f;
	out.s = Math.abs(sr);
	out.side = sr >= 0 ? 1 : -1;
	out.d = Math.hypot(dx, dz);
	out.ok = by <= STROKE.yMax && f >= STROKE.fMin && f <= STROKE.fMax && out.s >= STROKE.sMin && out.s <= STROKE.sMax;
	out.q = out.ok ? quality(f, out.s) : 0;
	return out;
}

function swingOn(m: Match, r: Rider, h: number, ev: MatchEvent[]): void {
	if (r.swing < 0) return;
	r.swing += h;
	if (!r.swingDone && r.swing >= STROKE.contact) {
		r.swingDone = true;
		contact(m, r, ev);
	}
	if (r.swing >= STROKE.dur) r.swing = -1;
}

/** The head of the stick comes down: the ball goes where the horse is heading, as far as the timing and the pace send it. */
function contact(m: Match, r: Rider, ev: MatchEvent[]): void {
	if (m.phase !== 'play') return;
	const b = m.ball;
	const fx = Math.sin(r.yaw);
	const fz = Math.cos(r.yaw);
	const dx = b.x - r.x;
	const dz = b.z - r.z;
	const f = dx * fx + dz * fz;
	const s = (-dx * fz + dz * fx) * r.swingSide;
	if (b.y > STROKE.yMax || f < STROKE.fMin || f > STROKE.fMax || s < STROKE.sMin || s > STROKE.sMax) {
		ev.push({ kind: 'miss', rider: r.id });
		return;
	}
	const q = quality(f, s);
	const power = Math.min(STROKE.max, (5 + 10 * q + 1.15 * Math.max(0, r.speed)) * (1 + WHIRL.power * r.whirl));
	// a ball met early is pulled across the horse's line; one met late goes out to the side it was on; a whirl goes wilder
	const ang = r.yaw + r.aim + r.swingSide * (f - STROKE.f0) * 0.14 + (m.rand() - 0.5) * ((1 - q) * 0.24 + r.whirl * 0.12 * WHIRL.wild);
	b.vx = Math.sin(ang) * power;
	b.vz = Math.cos(ang) * power;
	b.vy = 0.6 + 2.6 * q;
	b.y = Math.max(b.y, BALL_R + 0.001);
	m.lastHit = r.id;
	ev.push({ kind: 'hit', rider: r.id, power, q, side: r.swingSide, whirl: r.whirl });
}

/* ------------------------------------------------------------------ the ball */

/** A horse that runs into the ball pushes it on: hooves, not the stick. */
function hooves(m: Match): void {
	const b = m.ball;
	if (b.y > 0.45) return;
	const min = HORSE.bodyR * 0.8 + BALL_R;
	for (const r of m.riders) {
		if (Math.abs(b.x - r.x) > 2 || Math.abs(b.z - r.z) > 2) continue;
		const fx = Math.sin(r.yaw) * HORSE.body;
		const fz = Math.cos(r.yaw) * HORSE.body;
		for (let p = -1; p <= 1; p += 2) {
			const cx = r.x + fx * p;
			const cz = r.z + fz * p;
			const dx = b.x - cx;
			const dz = b.z - cz;
			const d = Math.hypot(dx, dz);
			if (d >= min || d < 1e-6) continue;
			const nx = dx / d;
			const nz = dz / d;
			b.x = cx + nx * min;
			b.z = cz + nz * min;
			const vn = (b.vx - r.vx) * nx + (b.vz - r.vz) * nz;
			if (vn < 0) {
				b.vx -= nx * vn * 1.3;
				b.vz -= nz * vn * 1.3;
			}
		}
	}
}

/** Which gate's posts `x` falls between, or -1. */
export function gateAt(x: number): number {
	for (let g = 0; g < FIELD.gates.length; g++) if (Math.abs(x - FIELD.gates[g]) < FIELD.goalHalf) return g;
	return -1;
}

/** Every post on both goal lines: [x, z]. */
export const POSTS: readonly (readonly [number, number])[] = [FIELD.halfL, -FIELD.halfL].flatMap((z) =>
	FIELD.gates.flatMap((g) => [[g - FIELD.goalHalf, z] as const, [g + FIELD.goalHalf, z] as const])
);

/** The gate to drive at: the one most open from where the ball is, counting the riders in the way. */
export function gateFor(m: Match, side: Side, bx: number, bz: number): number {
	const gz = side === 0 ? FIELD.halfL : -FIELD.halfL;
	let best = 0;
	let bestCost = Infinity;
	for (const g of FIELD.gates) {
		let cost = Math.abs(g - bx) * 0.6;
		const len = Math.hypot(g - bx, gz - bz) || 1;
		for (const o of m.riders) {
			if (o.side === side) continue;
			// a rider of theirs near the line from the ball to the gate
			const t = clamp(((o.x - bx) * (g - bx) + (o.z - bz) * (gz - bz)) / (len * len), 0, 1);
			const off = Math.hypot(bx + (g - bx) * t - o.x, bz + (gz - bz) * t - o.z);
			if (off < 6) cost += (6 - off) * 2.5;
		}
		if (cost < bestCost) {
			bestCost = cost;
			best = g;
		}
	}
	return best;
}

function roll(m: Match, h: number, ev: MatchEvent[]): void {
	const b = m.ball;
	if (b.y > BALL_R + 1e-4 || b.vy > 0) {
		b.vy -= GRAVITY * h;
		b.x += b.vx * h;
		b.y += b.vy * h;
		b.z += b.vz * h;
		if (b.y <= BALL_R) {
			b.y = BALL_R;
			if (b.vy < -1.2) {
				b.vy = -b.vy * 0.42;
				b.vx *= 0.88;
				b.vz *= 0.88;
			} else b.vy = 0;
		}
	} else {
		const sp = Math.hypot(b.vx, b.vz);
		if (sp > 0) {
			const k = Math.max(0, sp - (ROLL + ROLL_K * sp) * h) / sp;
			b.vx *= k;
			b.vz *= k;
		}
		b.x += b.vx * h;
		b.z += b.vz * h;
	}

	// the side boards
	const wx = FIELD.halfW - BALL_R;
	if (Math.abs(b.x) > wx) {
		const n = Math.sign(b.x);
		b.x = n * wx;
		if (b.vx * n > 0) {
			const speed = Math.abs(b.vx);
			b.vx = -b.vx * 0.72;
			b.vz *= 0.9;
			if (speed > 1.5) ev.push({ kind: 'board', speed });
		}
	}
	// the end boards, from each post out to the corner
	const wz = FIELD.halfL - BALL_R;
	if (Math.abs(b.z) > wz && gateAt(b.x) < 0 && Math.abs(b.z) < FIELD.halfL + 1) {
		const n = Math.sign(b.z);
		if (b.vz * n > 0) {
			b.z = n * wz;
			const speed = Math.abs(b.vz);
			b.vz = -b.vz * 0.72;
			b.vx *= 0.9;
			if (speed > 1.5) ev.push({ kind: 'board', speed });
		}
	}
	// the posts
	const min = FIELD.postR + BALL_R;
	for (let p = 0; p < POSTS.length; p++) {
		const px = POSTS[p][0];
		const pz = POSTS[p][1];
		const dx = b.x - px;
		const dz = b.z - pz;
		if (Math.abs(dx) > min || Math.abs(dz) > min) continue;
		const d = Math.hypot(dx, dz);
		if (d >= min || d < 1e-6) continue;
		const nx = dx / d;
		const nz = dz / d;
		b.x = px + nx * min;
		b.z = pz + nz * min;
		const vn = b.vx * nx + b.vz * nz;
		if (vn < 0) {
			b.vx -= nx * vn * 1.55;
			b.vz -= nz * vn * 1.55;
			if (-vn > 1) ev.push({ kind: 'post', speed: -vn });
		}
	}
	// between the posts and over the line: a goal
	if (m.phase === 'play' && gateAt(b.x) >= 0 && Math.abs(b.z) > FIELD.halfL) {
		const side: Side = b.z > 0 ? 0 : 1;
		m.score[side]++;
		m.phase = 'goal';
		m.timer = MATCH.goalPause;
		if (m.score[side] >= MATCH.goals) m.decided = true;
		ev.push({ kind: 'goal', side, rider: m.lastHit });
	}
	// a ball gone out behind a goal stops there
	if (Math.abs(b.z) > FIELD.halfL + 14) {
		b.z = Math.sign(b.z) * (FIELD.halfL + 14);
		b.vx = b.vz = 0;
	}
}

/* ------------------------------------------------------------------ the riders the computer holds */

/** The ball, about `lead` seconds on. */
function ahead(b: Ball, lead: number, out: { x: number; z: number }): void {
	const sp = Math.hypot(b.vx, b.vz);
	out.x = b.x;
	out.z = b.z;
	if (sp > 0.05) {
		const run = Math.max(0, Math.min(sp * lead - 0.5 * (ROLL + ROLL_K * sp) * lead * lead, (sp * sp) / (2 * (ROLL + ROLL_K * sp))));
		out.x += (b.vx / sp) * run;
		out.z += (b.vz / sp) * run;
	}
	out.x = clamp(out.x, -FIELD.halfW + 0.5, FIELD.halfW - 0.5);
	out.z = clamp(out.z, -FIELD.halfL - 2, FIELD.halfL + 2);
}

/** How far a rider is from the ball, counting a ride round it if they are on its wrong side. */
function cost(r: Rider, b: Ball): number {
	const d = Math.hypot(b.x - r.x, b.z - r.z);
	const att = r.side === 0 ? 1 : -1;
	const wrong = (r.z - b.z) * att > 2 ? 8 : 0;
	return d + wrong - (r.role === 'ball' ? 5 : 0);
}

const best: [number, number] = [0, 0];
const bestId: [number, number] = [0, 0];

/** On each side the rider nearest the ball goes to it; the other rides ahead for a pass if their side will reach it first, else falls back. */
function roles(m: Match): void {
	for (let s = 0; s < 2; s++) {
		best[s] = Infinity;
		bestId[s] = -1;
		for (const r of m.riders) {
			if (r.side !== s) continue;
			const c = cost(r, m.ball);
			if (c < best[s]) {
				best[s] = c;
				bestId[s] = r.id;
			}
		}
	}
	for (const r of m.riders) {
		if (r.id === bestId[r.side]) r.role = 'ball';
		else r.role = best[r.side] + 3 < best[1 - r.side] ? 'ahead' : 'back';
	}
}

const near = { x: 0, z: 0 };

/** Turn toward a point; the error left, in radians. */
function steer(r: Rider, tx: number, tz: number, out: Ride): number {
	const err = wrap(Math.atan2(tx - r.x, tz - r.z) - r.yaw);
	out.turn = clamp(-err * 2.4, -1, 1);
	return err;
}

/** What a rider the computer holds does this frame. */
export function think(m: Match, i: number, out: Ride): Ride {
	const r = m.riders[i];
	out.go = 0;
	out.turn = 0;
	out.spur = false;
	out.strike = false;
	out.hold = false;
	out.aim = undefined;
	if (m.phase === 'ready') return out;
	if (m.phase !== 'play') {
		// the ball is dead: ease to a walk and come about toward the middle
		steer(r, r.x * 0.5, 0, out);
		out.go = r.speed > 2.5 ? -0.5 : 0.15;
		return out;
	}
	const b = m.ball;
	const att = r.side === 0 ? FIELD.halfL : -FIELD.halfL;
	const d = Math.hypot(b.x - r.x, b.z - r.z);
	ahead(b, Math.min(0.9, d / 14), near);
	const gate = gateFor(m, r.side, near.x, near.z);
	if (r.role === 'ball') chase(r, near.x, near.z, gate, att, out);
	else hold(m, r, near.x, near.z, att, out);
	if (r.swing >= 0) return out;
	// strike whatever comes into reach, so long as it does not go toward our own goal
	reachAt(m, i, STROKE.contact, scratch);
	const toGoal = Math.atan2(gate - b.x, att - b.z);
	const aim = clamp(wrap(toGoal - r.yaw), -STROKE.angle, STROKE.angle);
	const forward = Math.cos(r.yaw + aim) * Math.sign(att) > -0.25;
	const ready = scratch.ok && scratch.q > 0.3 && forward;
	if (r.wind >= 0) {
		// whirling: hold on until the ball comes into reach, or give it up once it is well away
		out.hold = !ready && !(r.wind >= 1 && scratch.d > 10);
		out.aim = aim;
		return out;
	}
	if (ready) {
		out.strike = true;
		out.aim = aim;
	} else if (r.role === 'ball' && forward && r.speed > 7 && scratch.d > 4 && scratch.d < 14) {
		// the ball a stride or two off on a good line: wind up the whirl on the way in
		reachAt(m, i, 0.75, scratch);
		if (scratch.ok) {
			out.strike = true;
			out.hold = true;
			out.aim = aim;
		}
	}
	return out;
}

/** Ride in behind the ball along its line to the goal, so the stroke sends it there; round it if we are on its wrong side. */
function chase(r: Rider, bx: number, bz: number, gate: number, att: number, out: Ride): void {
	let gx = gate - bx;
	let gz = att - bz;
	const gl = Math.hypot(gx, gz) || 1;
	gx /= gl;
	gz /= gl;
	const rx = -gz;
	const rz = gx;
	// strike from the off side where there is room for the horse, else from the near side
	let px = bx - gx * STROKE.f0 - rx * STROKE.s0;
	let pz = bz - gz * STROKE.f0 - rz * STROKE.s0;
	if (Math.abs(px) > FIELD.halfW - 1.6 || Math.abs(pz) > FIELD.halfL - 1.6) {
		px = bx - gx * STROKE.f0 + rx * STROKE.s0;
		pz = bz - gz * STROKE.f0 + rz * STROKE.s0;
	}
	const along = (r.x - bx) * gx + (r.z - bz) * gz;
	const across = (r.x - bx) * rx + (r.z - bz) * rz;
	let tx: number;
	let tz: number;
	if (along < -1.5) {
		const back = clamp(-along * 0.4, 0, 8);
		tx = px - gx * back;
		tz = pz - gz * back;
	} else {
		const s = across >= 0 ? 1 : -1;
		tx = bx - gx * 8 + rx * 5 * s;
		tz = bz - gz * 8 + rz * 5 * s;
	}
	tx = clamp(tx, -FIELD.halfW + 2, FIELD.halfW - 2);
	tz = clamp(tz, -FIELD.halfL + 2, FIELD.halfL - 2);
	const err = steer(r, tx, tz, out);
	const dBall = Math.hypot(bx - r.x, bz - r.z);
	out.go = 1;
	if (Math.abs(err) > 1.1 && r.speed > 6) out.go = -0.5;
	else if (dBall < 9 && along < 0) out.go = 0.72;
	out.spur = dBall > 22 && Math.abs(err) < 0.3 && r.reserve > 0.55;
}

/** Hold a place: between the ball and our goal, or up the field and wide of our chaser for a pass. */
function hold(m: Match, r: Rider, bx: number, bz: number, att: number, out: Ride): void {
	let hx: number;
	let hz: number;
	if (r.role === 'back') {
		hx = clamp(bx * 0.45, -14, 14);
		hz = bz + (-att - bz) * 0.45;
	} else {
		let mateX = bx;
		for (const o of m.riders) if (o.side === r.side && o.id !== r.id) mateX = o.x;
		const wide = mateX > bx ? -1 : 1;
		hx = clamp(bx + wide * 11, -FIELD.halfW + 6, FIELD.halfW - 6);
		hz = clamp(bz + (att - bz) * 0.4, -FIELD.halfL + 10, FIELD.halfL - 10);
	}
	const d = Math.hypot(hx - r.x, hz - r.z);
	if (d > 5) {
		const err = steer(r, hx, hz, out);
		out.go = Math.abs(err) > 1.3 && r.speed > 5 ? -0.4 : clamp(d / 16, 0.3, 1);
	} else {
		steer(r, bx, bz, out);
		out.go = r.speed > 1.8 ? -0.6 : 0.12;
	}
}
