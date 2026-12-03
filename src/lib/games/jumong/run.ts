/**
 * Jumong's Escape: the rules of the ride, with no pictures in them.
 *
 * A road of three lanes runs 1,500 m from the palace gate of Buyeo to the river. The horse keeps its
 * own pace, which climbs; the rider chooses a lane, jumps, and shoots behind. Things lie across the
 * road in rows: some must be jumped (a fallen tree, a stream), some ridden round (a rock, a cart).
 * Behind ride Deso's horsemen, and `gap` is the metres between them and Jumong: a stumble gives
 * metres away, clean riding wins them back slowly, an arrow throws the chase back at once.
 *
 * Everything here is plain numbers so it can be tested: `makeCourse(seed)` lays the road out the
 * same way every time, `step` moves the ride on by one frame, and `pilot` is a sure rider who shows
 * the road can always be passed. The pictures are in `game.ts`.
 */

/** Lanes across the road: -1 is the rider's left, 0 the middle, 1 the right. */
export type Lane = -1 | 0 | 1;
export const LANES: readonly Lane[] = [-1, 0, 1];

export const RUN = {
	/** Metres of road from the palace gate to the river bank. */
	length: 1500,
	/** The horse's own pace in metres a second: at the gate, and in full flight. */
	paceStart: 13,
	paceEnd: 20,
	/** The share of the road over which the pace climbs. */
	paceOver: 0.82,
	/** Seconds to cross one lane. */
	laneTime: 0.17,
	/** A jump: the speed the horse leaves the ground at, and what pulls it down. 0.72 s in the air, 1.37 m at the top. */
	jumpV: 7.6,
	gravity: 21,
	/** A jump asked for this long before the hooves come down is taken as they land. */
	jumpBuffer: 0.14,
	/** A stumble: the share of pace lost, the seconds to win it back, and the seconds in which nothing else can trip the horse. */
	stumbleSlow: 0.45,
	stumbleMend: 1.5,
	stumbleSafe: 0.85,
	/** The chase, in metres between Jumong and the first rider behind him. */
	gapStart: 32,
	gapMax: 40,
	/** What a stumble gives away, and how many metres a second the chase takes up (or loses) what it is owed. */
	stumbleCost: 8,
	closeRate: 16,
	/** What clean riding wins back each second. */
	open: 0.5,
	/** Under the first a rider draws level; over the second he is shaken off again. */
	levelAt: 9,
	levelOff: 12,
	/** How far back an arrow carries, and what a hit is worth: on the pack, and on a rider who has drawn level. */
	bowshot: 24,
	shotFar: 8,
	shotLevel: 16,
	/** Seconds to turn in the saddle, draw and loose; and the arrow's speed. */
	drawTime: 0.34,
	arrowSpeed: 70,
	arrowsStart: 2,
	arrowsMax: 5,
	/** How near along the road a thing must be to be gathered, and how high a jump gathers what hangs over a log. */
	reach: 1.5,
	reachHigh: 0.3
} as const;

/** Seconds a jump lasts, and metres it rises. */
export const AIR_TIME = (2 * RUN.jumpV) / RUN.gravity;
export const JUMP_TOP = (RUN.jumpV * RUN.jumpV) / (2 * RUN.gravity);

/* ------------------------------------------------------------------ the road */

export type StretchId = 'road' | 'plain' | 'pines' | 'bank';
export type Stretch = { id: StretchId; from: number; to: number };

/** The country the road crosses: out of the palace, over the plain, through the pines, down to the water. */
export const STRETCHES: readonly Stretch[] = [
	{ id: 'road', from: 0, to: 270 },
	{ id: 'plain', from: 270, to: 790 },
	{ id: 'pines', from: 790, to: 1330 },
	{ id: 'bank', from: 1330, to: RUN.length }
];

export function stretchAt(d: number): Stretch {
	for (const s of STRETCHES) if (d < s.to) return s;
	return STRETCHES[STRETCHES.length - 1];
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** The horse's pace at a point on the road: slow to gather, quickest to climb in the middle, level by the pines. */
export function paceAt(d: number): number {
	const u = clamp(d / (RUN.length * RUN.paceOver), 0, 1);
	return RUN.paceStart + (RUN.paceEnd - RUN.paceStart) * u * u * (3 - 2 * u);
}

export type ObstacleKind = 'log' | 'stream' | 'rock' | 'cart';

/**
 * How each kind is met. `half` is the road it closes either side of its middle, the horse's own
 * length counted in; `clear` is how high the hooves must be to pass over it, and what cannot be
 * jumped has none.
 */
export const KINDS: Record<ObstacleKind, { half: number; clear: number }> = {
	log: { half: 1.2, clear: 0.6 },
	stream: { half: 2.2, clear: 0.2 },
	rock: { half: 1.25, clear: Infinity },
	cart: { half: 1.5, clear: Infinity }
};

export type Obstacle = {
	id: number;
	kind: ObstacleKind;
	/** Metres along the road to its middle. */
	d: number;
	lanes: Lane[];
	half: number;
	clear: number;
	/** A number from the seed, 0..1, for the picture to vary by: the same every ride. */
	v: number;
};

/** What a lane of a row asks: nothing, a jump, or another lane. */
export const OPEN = 0;
export const JUMP = 1;
export const SHUT = 2;
export type Way = 0 | 1 | 2;

export type Row = {
	d: number;
	/** By lane, left to right. */
	way: [Way, Way, Way];
	items: Obstacle[];
	/** The furthest any of its things reaches along the road. */
	half: number;
};

export type PickupKind = 'grain' | 'quiver';
export type Pickup = {
	id: number;
	kind: PickupKind;
	d: number;
	lane: Lane;
	/** Hung in the air over something to be jumped: gathered only by a horse that is off the ground. */
	high: boolean;
	/** For the picture: which of the five grains, or nothing. */
	v: number;
};

export type Course = {
	seed: number;
	length: number;
	rows: Row[];
	obstacles: Obstacle[];
	pickups: Pickup[];
	grains: number;
	quivers: number;
};

/** The same repeatable stream as `world/kit.ts`, kept here so the rules need no three.js. */
function rng(seed: number): () => number {
	let a = seed >>> 0 || 1;
	return () => {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

type Pattern = 'one' | 'two' | 'bar' | 'brook' | 'half' | 'gate' | 'step';

/** What lies across the road in each stretch, by weight. The hard ones come only once the rider has met the easy ones. */
const TABLE: Record<StretchId, [Pattern, number][]> = {
	road: [
		['one', 45],
		['bar', 22],
		['half', 23],
		['two', 10]
	],
	plain: [
		['one', 18],
		['two', 24],
		['brook', 20],
		['bar', 10],
		['half', 12],
		['step', 16]
	],
	pines: [
		['bar', 20],
		['half', 14],
		['two', 20],
		['gate', 18],
		['step', 16],
		['brook', 6],
		['one', 6]
	],
	bank: [
		['one', 30],
		['two', 30],
		['bar', 20],
		['half', 20]
	]
};

/** Seconds of riding between one row and the next, at the pace of the place: long at the gate, short by the pines. */
export function beatAt(d: number): number {
	return 1.85 - 0.62 * clamp(d / RUN.length, 0, 1);
}

/** The shortest a beat is ever cut to: time to see a row, cross two lanes and gather for a jump. */
export const MIN_BEAT = 1.12;
/** No row lies nearer the gate than this, or nearer the river. */
export const FIRST_ROW = 70;
export const LAST_CLEAR = 75;

/** Lay the road out from a seed: the same rows, grain and quivers every time. 37 is the game's own (the year the kingdom is founded, BC). */
export function makeCourse(seed = 37): Course {
	const r = rng(seed);
	const rows: Row[] = [];
	const obstacles: Obstacle[] = [];
	const pickups: Pickup[] = [];
	const pick = <T>(list: readonly T[]): T => list[Math.floor(r() * list.length)];
	const others = (l: Lane): Lane[] => LANES.filter((x) => x !== l);
	/** A lane near the one the rider is in: mostly the next one over, sometimes the far side once the road is known. */
	const shift = (from: Lane, u: number): Lane => {
		const k = r();
		if (k < 0.28) return from;
		if (k < 0.86 || u < 0.3) return from === 0 ? (r() < 0.5 ? -1 : 1) : 0;
		return from === 0 ? (r() < 0.5 ? -1 : 1) : (-from as Lane);
	};

	let d: number = FIRST_ROW;
	/** The lane a sure rider is in after the row before. */
	let at: Lane = 0;
	let last: Pattern | '' = '';
	let before: Pattern | '' = '';
	let n = 0;
	const quiverMarks = [215, 470, 735, 990, 1245];
	let nextQuiver = 0;
	let quiverD = -99;
	let quiverLane: Lane = 0;
	let prevD = 0;

	while (d < RUN.length - LAST_CLEAR) {
		const u = d / RUN.length;
		const st = stretchAt(d).id;
		// the first three rows teach one thing each: ride round, jump, choose
		let pattern: Pattern;
		if (n === 0) pattern = 'one';
		else if (n === 1) pattern = 'bar';
		else if (n === 2) pattern = 'half';
		else {
			const table = TABLE[st].filter(([p]) => !(p === last && p === before) && !(p === 'brook' && last === 'brook'));
			let k = r() * table.reduce((a, [, w]) => a + w, 0);
			pattern = table[table.length - 1][0];
			for (const [p, w] of table) {
				k -= w;
				if (k < 0) {
					pattern = p;
					break;
				}
			}
		}
		const tall: ObstacleKind = st === 'road' ? 'cart' : 'rock';
		const way: [Way, Way, Way] = [OPEN, OPEN, OPEN];
		const items: Obstacle[] = [];
		const put = (kind: ObstacleKind, lanes: Lane[]) => {
			const o: Obstacle = { id: obstacles.length, kind, d, lanes, half: KINDS[kind].half, clear: KINDS[kind].clear, v: r() };
			obstacles.push(o);
			items.push(o);
			for (const l of lanes) way[l + 1] = KINDS[kind].clear === Infinity ? SHUT : JUMP;
		};
		if (pattern === 'one') {
			put(tall, [n === 0 || r() < 0.62 ? at : pick(others(at))]);
		} else if (pattern === 'two') {
			for (const l of others(shift(at, u))) put(tall, [l]);
		} else if (pattern === 'bar') {
			put('log', [-1, 0, 1]);
		} else if (pattern === 'brook') {
			put('stream', [-1, 0, 1]);
		} else if (pattern === 'half') {
			// a tree down across two lanes: under the rider more often than not, so there is a choice to make
			const free: Lane = at === 0 ? (r() < 0.5 ? -1 : 1) : r() < 0.62 ? (-at as Lane) : at;
			put('log', free === -1 ? [0, 1] : [-1, 0]);
		} else if (pattern === 'gate') {
			// rocks either side and a tree down in the only way through
			const through = shift(at, u);
			for (const l of others(through)) put('rock', [l]);
			put('log', [through]);
		} else {
			// a rock in one lane and a tree down across the other two
			const shut: Lane = r() < 0.6 ? at : pick(others(at));
			put('rock', [shut]);
			const rest = others(shut);
			// the log is one trunk: across two lanes that touch, or two short ones either side of the middle rock
			if (shut === 0) for (const l of rest) put('log', [l]);
			else put('log', rest);
		}
		const row: Row = { d, way, items, half: Math.max(...items.map((o) => o.half)) };
		rows.push(row);

		// where a sure rider goes: the nearest lane that can be passed, an open one before a jump
		const to = choose(row, at);
		// grain leads up to the row along that lane, and hangs over what must be jumped there
		const jumped = way[to + 1] === JUMP;
		if (r() < 0.86) {
			const count = 3 + Math.floor(r() * 3);
			const lead = jumped ? row.half + 3.4 : 5.5;
			for (let k = count - 1; k >= 0; k--) {
				const gd = d - lead - k * 3.3;
				// not inside the row before, and not on top of a quiver
				if (gd > prevD + 5 && !(to === quiverLane && Math.abs(gd - quiverD) < 3)) pickups.push({ id: 0, kind: 'grain', d: gd, lane: to, high: false, v: 0 });
			}
			if (jumped) for (const off of [-2.4, 0, 2.4]) pickups.push({ id: 0, kind: 'grain', d: d + off, lane: to, high: true, v: 0 });
		}

		// on to the next row
		prevD = d + row.half;
		const beat = Math.max(MIN_BEAT, beatAt(d) + (r() - 0.5) * 0.3);
		const next = d + paceAt(d) * beat;
		// a quiver lies half way to the next row, a lane off the easy line: an arrow costs a swerve
		if (nextQuiver < quiverMarks.length && next > quiverMarks[nextQuiver]) {
			quiverLane = pick(others(to));
			quiverD = (d + row.half + next) / 2;
			pickups.push({ id: 0, kind: 'quiver', d: quiverD, lane: quiverLane, high: false, v: 0 });
			nextQuiver++;
		}
		before = last;
		last = pattern;
		at = to;
		d = next;
		n++;
	}

	pickups.sort((a, b) => a.d - b.d);
	let grains = 0;
	let quivers = 0;
	pickups.forEach((p, i) => {
		p.id = i;
		if (p.kind === 'grain') p.v = grains++ % 5;
		else quivers++;
	});
	return { seed, length: RUN.length, rows, obstacles, pickups, grains, quivers };
}

/** The lane to take a row in, coming from `from`: the nearest that can be passed, an open one before a jump at the same distance. */
export function choose(row: Row, from: Lane): Lane {
	let best: Lane = from;
	let cost = Infinity;
	for (const l of LANES) {
		const w = row.way[l + 1];
		if (w === SHUT) continue;
		// a lane over costs more than a jump where the rider already is: a jump loses no ground
		const c = Math.abs(l - from) * 2 + (w === JUMP ? 1 : 0) + (l === 0 ? 0 : 0.1);
		if (c < cost) {
			cost = c;
			best = l;
		}
	}
	return best;
}

/** The first row a horse at `d` has still to pass, or -1 when the road ahead is clear. */
export function rowAhead(c: Course, d: number, from = 0): number {
	for (let i = Math.max(0, from); i < c.rows.length; i++) if (c.rows[i].d + c.rows[i].half > d) return i;
	return -1;
}

/* ------------------------------------------------------------------ a horse on the road */

/** A horse on the road, Jumong's or one of those behind: its lane, where it is across the road, and its jump. */
export type Body = {
	/** The lane being ridden to. */
	lane: Lane;
	/** Where the horse is across the road, in lanes: -1 to 1. */
	x: number;
	/** Hooves above the road, in metres, and how fast they are rising. */
	y: number;
	vy: number;
	air: boolean;
	/** Seconds a jump that was asked for is still wanted. */
	jumpAsk: number;
};

export type RunInput = { left?: boolean; right?: boolean; jump?: boolean; shoot?: boolean };

export type RunEvent =
	| { type: 'lane'; lane: Lane }
	| { type: 'jump' }
	| { type: 'land'; fell: number }
	| { type: 'stumble'; obstacle: Obstacle }
	| { type: 'grain'; pickup: Pickup }
	| { type: 'quiver'; pickup: Pickup; gained: number }
	| { type: 'dry' }
	| { type: 'far' }
	| { type: 'draw' }
	| { type: 'loose'; level: boolean }
	| { type: 'hit'; level: boolean; gain: number }
	| { type: 'level' }
	| { type: 'shaken' }
	| { type: 'caught' }
	| { type: 'bank' };

export function makeBody(lane: Lane = 0): Body {
	return { lane, x: lane, y: 0, vy: 0, air: false, jumpAsk: 0 };
}

/** What `ride` reports: the horse left the ground this frame, or came down (both, when a jump was waiting on the landing). */
export const LEFT_GROUND = 1;
export const LANDED = 2;

/** Steer and jump: one frame of where the horse is across the road and above it. Returns `LEFT_GROUND`, `LANDED`, both or neither. */
export function ride(b: Body, input: RunInput, dt: number): number {
	if (input.left && b.lane > -1) b.lane = (b.lane - 1) as Lane;
	if (input.right && b.lane < 1) b.lane = (b.lane + 1) as Lane;
	const reach = dt / RUN.laneTime;
	b.x += clamp(b.lane - b.x, -reach, reach);
	let what = 0;
	if (input.jump) b.jumpAsk = RUN.jumpBuffer;
	if (b.air) {
		b.vy -= RUN.gravity * dt;
		b.y += b.vy * dt;
		if (b.y <= 0) {
			b.y = 0;
			b.vy = 0;
			b.air = false;
			what |= LANDED;
		}
	}
	if (b.jumpAsk > 0) {
		if (!b.air) {
			b.vy = RUN.jumpV;
			b.air = true;
			b.jumpAsk = 0;
			what |= LEFT_GROUND;
		} else b.jumpAsk -= dt;
	}
	return what;
}

/* ------------------------------------------------------------------ the ride */

export type Phase = 'ride' | 'caught' | 'bank';

export type RunState = Body & {
	phase: Phase;
	/** Seconds ridden. */
	t: number;
	/** Metres along the road, and metres a second. */
	d: number;
	speed: number;
	/** Share of the pace lost to a stumble, easing back to none. */
	slow: number;
	/** Seconds left in which nothing more can trip the horse. */
	safe: number;
	/** Metres between Jumong and the first rider behind. */
	gap: number;
	/** Metres the chase has still to take up (below zero) or give back (above). */
	owed: number;
	/** A rider has drawn level. */
	level: boolean;
	arrows: number;
	/** Seconds until the arrow on the string is loosed, and until the one in the air lands. */
	draw: number;
	flight: number;
	/** Whether the arrow in the air was loosed at a rider who had drawn level. */
	atLevel: boolean;
	grains: number;
	quivers: number;
	stumbles: number;
	hits: number;
	/** The nearest the riders ever came. */
	nearest: number;
	/** Which obstacles have been struck or passed through, and which things gathered. */
	spent: Uint8Array;
	taken: Uint8Array;
	nextOb: number;
	nextPick: number;
};

export function makeRun(c: Course): RunState {
	return {
		...makeBody(0),
		phase: 'ride',
		t: 0,
		d: 0,
		speed: paceAt(0),
		slow: 0,
		safe: 0,
		gap: RUN.gapStart,
		owed: 0,
		level: false,
		arrows: RUN.arrowsStart,
		draw: 0,
		flight: 0,
		atLevel: false,
		grains: 0,
		quivers: 0,
		stumbles: 0,
		hits: 0,
		nearest: RUN.gapStart,
		spent: new Uint8Array(c.obstacles.length),
		taken: new Uint8Array(c.pickups.length),
		nextOb: 0,
		nextPick: 0
	};
}

/** The lane a horse is in for what it meets: the one it is nearest. */
export const laneOf = (x: number): Lane => (x < -0.5 ? -1 : x > 0.5 ? 1 : 0);

/**
 * One frame of the ride. What happened is pushed onto `ev` for the pictures and the sound.
 * Nothing moves once the ride is over (caught, or at the bank): the ending is played by the game.
 */
export function step(s: RunState, c: Course, input: RunInput, dt: number, ev: RunEvent[]): void {
	if (s.phase !== 'ride') return;
	s.t += dt;

	const lane0 = s.lane;
	const did = ride(s, input, dt);
	if (s.lane !== lane0) ev.push({ type: 'lane', lane: s.lane });
	if (did & LANDED) ev.push({ type: 'land', fell: RUN.jumpV });
	if (did & LEFT_GROUND) ev.push({ type: 'jump' });

	// the pace: the horse's own, less what a stumble took
	s.slow = Math.max(0, s.slow - (RUN.stumbleSlow / RUN.stumbleMend) * dt);
	s.safe = Math.max(0, s.safe - dt);
	s.speed = paceAt(s.d) * (1 - s.slow);
	const d0 = s.d;
	s.d += s.speed * dt;
	const lane = laneOf(s.x);

	// what lies across the road
	while (s.nextOb < c.obstacles.length && c.obstacles[s.nextOb].d + c.obstacles[s.nextOb].half < d0) s.nextOb++;
	for (let i = s.nextOb; i < c.obstacles.length; i++) {
		const o = c.obstacles[i];
		if (o.d - o.half > s.d) break;
		if (s.spent[i] || o.d + o.half < d0) continue;
		if (!o.lanes.includes(lane) || s.y >= o.clear) continue;
		s.spent[i] = 1;
		// still reeling from the last one: the horse goes through this one too, at no further cost
		if (s.safe > 0) continue;
		s.slow = RUN.stumbleSlow;
		s.safe = RUN.stumbleSafe;
		s.owed -= RUN.stumbleCost;
		s.stumbles++;
		ev.push({ type: 'stumble', obstacle: o });
	}

	// what lies along it
	while (s.nextPick < c.pickups.length && c.pickups[s.nextPick].d + RUN.reach < d0) s.nextPick++;
	for (let i = s.nextPick; i < c.pickups.length; i++) {
		const p = c.pickups[i];
		if (p.d - RUN.reach > s.d) break;
		if (s.taken[i] || p.lane !== lane) continue;
		if (p.high && s.y < RUN.reachHigh) continue;
		s.taken[i] = 1;
		if (p.kind === 'grain') {
			s.grains++;
			ev.push({ type: 'grain', pickup: p });
		} else {
			const gained = s.arrows < RUN.arrowsMax ? 1 : 0;
			s.arrows += gained;
			s.quivers++;
			ev.push({ type: 'quiver', pickup: p, gained });
		}
	}

	// the shot behind: turn, draw, loose; the arrow takes a moment to arrive
	if (input.shoot && s.draw <= 0 && s.flight <= 0) {
		if (s.arrows <= 0) ev.push({ type: 'dry' });
		else if (s.gap > RUN.bowshot) ev.push({ type: 'far' });
		else {
			s.arrows--;
			s.draw = RUN.drawTime;
			ev.push({ type: 'draw' });
		}
	}
	if (s.draw > 0) {
		s.draw -= dt;
		if (s.draw <= 0) {
			s.draw = 0;
			s.flight = Math.max(0.08, s.gap / RUN.arrowSpeed);
			s.atLevel = s.level;
			ev.push({ type: 'loose', level: s.level });
		}
	} else if (s.flight > 0) {
		s.flight -= dt;
		if (s.flight <= 0) {
			s.flight = 0;
			const gain = s.atLevel ? RUN.shotLevel : RUN.shotFar;
			s.owed += gain;
			s.hits++;
			ev.push({ type: 'hit', level: s.atLevel, gain });
		}
	}

	// the chase: what is owed is paid at a gallop; clean riding opens the lead slowly
	if (s.owed !== 0) {
		const pay = clamp(s.owed, -RUN.closeRate * dt, RUN.closeRate * dt);
		s.gap += pay;
		s.owed -= pay;
	}
	if (s.slow <= 0) s.gap += RUN.open * dt;
	if (s.gap > RUN.gapMax) s.gap = RUN.gapMax;
	if (s.gap < s.nearest) s.nearest = Math.max(0, s.gap);

	if (s.gap <= 0) {
		s.gap = 0;
		s.owed = 0;
		s.phase = 'caught';
		ev.push({ type: 'caught' });
		return;
	}
	if (!s.level && s.gap < RUN.levelAt) {
		s.level = true;
		ev.push({ type: 'level' });
	} else if (s.level && s.gap > RUN.levelOff) {
		s.level = false;
		ev.push({ type: 'shaken' });
	}
	if (s.d >= c.length) {
		s.d = c.length;
		s.phase = 'bank';
		ev.push({ type: 'bank' });
	}
}

/* ------------------------------------------------------------------ a sure rider */

/**
 * What a sure rider does this frame: take the nearest lane that can be passed, and jump so that the
 * top of the leap is over the thing. It proves the road can be ridden (the tests ride every seed
 * with it), it steers the riders behind, and `?auto=1` lets it ride for a check.
 *
 * `sight` is how many metres of road the rider can see: with one second's worth, the road is still
 * passable, which is the promise the game makes about warning.
 */
export function pilot(c: Course, d: number, b: Body, speed: number, sight = Infinity, out: RunInput = {}, from = 0): RunInput {
	out.left = out.right = out.jump = out.shoot = false;
	const i = rowAhead(c, d, from);
	if (i < 0) return out;
	const row = c.rows[i];
	const dist = row.d - d;
	if (dist > sight) return out;
	const to = choose(row, b.lane);
	if (to < b.lane) out.left = true;
	else if (to > b.lane) out.right = true;
	else if (row.way[to + 1] === JUMP && !b.air && b.jumpAsk <= 0 && dist <= speed * AIR_TIME * 0.5 && dist > -row.half) out.jump = true;
	return out;
}
