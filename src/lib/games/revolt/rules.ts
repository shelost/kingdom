/**
 * Yeon's Revolt: the rules that are not pictures. Nothing here draws, so every line can be tested:
 * the edge of the review ground, the three ranks and where they stand, who may press him and who
 * waits their turn, whom a cut is turned toward, the meter of the Five Crows and the path the five
 * blades fly, and the one blow he will not strike.
 *
 * Angles are bearings on the ground: 0 looks along +z, a quarter turn looks along +x, the same way
 * round as a fighter's `yaw` in `combat/fighter.ts`.
 */

const TAU = Math.PI * 2;
export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
/** A bearing folded into 0..2π. */
const turn = (a: number): number => ((a % TAU) + TAU) % TAU;

/* ------------------------------------------------------------------ the ground */

export type Spot = { x: number; z: number };

/** The review ground: a rectangle with rounded corners, the gate to the north (-z), the awnings to the south. */
export const FIELD = { hx: 15, hz: 10.5, corner: 5 } as const;
/**
 * The same ground a long pace in from its edge. One walking on makes for him, or for the nearest
 * point of this when he stands on the very edge, so that it always comes to stand on the ground.
 */
export const INNER = { hx: FIELD.hx - 1.4, hz: FIELD.hz - 1.4, corner: FIELD.corner - 1.4 } as const;

/** The altar's round stone at the west edge, and the Gukmu standing at its front, looking over the field. */
export const ALTAR = { x: -15.2, z: 0, r: 2.1 } as const;
export const GUKMU = { x: -14, z: 0, yaw: Math.PI / 2 } as const;

/** How far outside the ground a point is; 0 or less when it stands on it. */
export function offField(x: number, z: number, f: { hx: number; hz: number; corner: number } = FIELD): number {
	const ix = f.hx - f.corner;
	const iz = f.hz - f.corner;
	const dx = x - Math.max(-ix, Math.min(ix, x));
	const dz = z - Math.max(-iz, Math.min(iz, z));
	return Math.hypot(dx, dz) - f.corner;
}

/** Keep a point on the review ground. Changes `p`. */
export function keepOnField(p: Spot, f: { hx: number; hz: number; corner: number } = FIELD): void {
	const ix = f.hx - f.corner;
	const iz = f.hz - f.corner;
	const cx = Math.max(-ix, Math.min(ix, p.x));
	const cz = Math.max(-iz, Math.min(iz, p.z));
	const dx = p.x - cx;
	const dz = p.z - cz;
	const d = Math.hypot(dx, dz);
	if (d > f.corner) {
		p.x = cx + (dx / d) * f.corner;
		p.z = cz + (dz / d) * f.corner;
	}
}

/** Nobody stands on the altar's stone. Changes `p`. */
export function keepOffAltar(p: Spot, pad = 0): void {
	const dx = p.x - ALTAR.x;
	const dz = p.z - ALTAR.z;
	const d = Math.hypot(dx, dz);
	const r = ALTAR.r + pad;
	if (d >= r) return;
	if (d < 1e-4) {
		p.x = ALTAR.x + r;
		return;
	}
	p.x = ALTAR.x + (dx / d) * r;
	p.z = ALTAR.z + (dz / d) * r;
}

/**
 * A step that would run into the altar's stone is bent round it. `mx, mz` is where a guard means to
 * go; the answer, written into `out`, has the same length and passes the stone on the side the
 * guard is already nearer. Without this, one whose way to him lay straight through the altar would
 * stand pushing at the stone.
 */
export function roundAltar(x: number, z: number, mx: number, mz: number, out: Spot, pad = 0.9): Spot {
	out.x = mx;
	out.z = mz;
	const l = Math.hypot(mx, mz);
	if (l < 1e-4) return out;
	const ux = mx / l;
	const uz = mz / l;
	const cx = ALTAR.x - x;
	const cz = ALTAR.z - z;
	const dist = Math.hypot(cx, cz);
	const r = ALTAR.r + pad;
	// behind it, far from it, or passing clear of it
	if (cx * ux + cz * uz <= 0 || dist > r + 2.5) return out;
	const lat = cx * uz - cz * ux;
	if (Math.abs(lat) >= r) return out;
	// along the stone's edge, away from the side its middle lies on
	const nx = cx / (dist || 1);
	const nz = cz / (dist || 1);
	const s = lat > 0 ? -1 : 1;
	const tx = nz * s;
	const tz = -nx * s;
	const w = Math.max(0, Math.min(1, 1 - (dist - r) / 2.5));
	const bx = ux + (tx - ux) * w;
	const bz = uz + (tz - uz) * w;
	const bl = Math.hypot(bx, bz) || 1;
	out.x = (bx / bl) * l;
	out.z = (bz / bl) * l;
	return out;
}

/* ------------------------------------------------------------------ the ranks */

export type GuardKind = 'spear' | 'sword';

export type Seat = {
	kind: GuardKind;
	/** One in each rank is a captain: stronger, and with a quicker mind. */
	captain: boolean;
	/** Where it stands before it comes: drawn up on the ground's north end, or off the ground at the gate, the flanks or the awnings. */
	post: Spot;
};

export type Rank = {
	seats: Seat[];
	/**
	 * The first rank stands drawn up before the gate, on the ground, from the first frame. The others
	 * rise out of ink at their posts off the ground when their turn comes, and until one of them
	 * steps on to the ground it is ink still: it cannot be struck, and it cannot strike.
	 */
	posted: boolean;
};

const seat = (kind: GuardKind, x: number, z: number, captain = false): Seat => ({ kind, captain, post: { x, z } });

/** Four, then six, then eight. */
export const RANKS: Rank[] = [
	{
		// the gate's own watch, drawn up across the ground's north end, two each side of the paved way
		posted: true,
		seats: [seat('spear', -5.6, -8.9), seat('sword', -2.7, -9.3), seat('sword', 2.7, -9.3, true), seat('spear', 5.6, -8.9)]
	},
	{
		// from both flanks at once
		posted: false,
		seats: [seat('sword', 19.4, -5), seat('spear', 19.8, 0, true), seat('sword', 19.4, 5), seat('spear', -19.4, -7.5), seat('sword', -19.8, -4.6), seat('spear', -19.4, 6.2)]
	},
	{
		// from every side: the escort at the awnings, the gate again, and one on each flank
		posted: false,
		seats: [
			seat('spear', -9, 14.6),
			seat('sword', -3, 14.9),
			seat('spear', 3, 14.9, true),
			seat('sword', 9, 14.6),
			seat('spear', -4.2, -14.4),
			seat('spear', 4.2, -14.4),
			seat('sword', 19.6, 2.5),
			seat('sword', -19.6, -6)
		]
	}
];

export type Numbers = { health: number; power: number; speed: number; guard: number };

/** Yeon Gesomun himself. */
export const YEON: Numbers = { health: 150, power: 1, speed: 1.3, guard: 110 };
/** The share of his strength that comes back in the silence after a rank has fallen. */
export const BREATH = 0.25;

/** A foot soldier falls to one whole string of his cuts; a guardsman with a spear needs a cut more. */
const GUARD: Record<GuardKind, Numbers> = {
	spear: { health: 38, power: 0.85, speed: 0.84, guard: 60 },
	sword: { health: 28, power: 0.8, speed: 0.92, guard: 50 }
};

/** What one guard is made of. A captain has more than twice the life and strikes as hard as any duelist. */
export function guardNumbers(kind: GuardKind, captain: boolean): Numbers {
	const n = GUARD[kind];
	if (!captain) return n;
	return { health: Math.round(n.health * 2.2), power: 1, speed: n.speed * 1.12, guard: Math.round(n.guard * 1.6) };
}

/* ------------------------------------------------------------------ how a rank comes on */

/**
 * A rank rises at its posts off the ground and closes on him from wherever it stood. It comes on
 * together: the farthest runs and each of the others goes as much slower as it has less ground to
 * cover, so the ring draws tight all round him at once, and nobody strikes until it has. If he goes
 * at one of them first, that one stops and fights, and the rest run in.
 *
 * `jog` and `slow` are shares of a guard's own walk; the rest are metres and seconds.
 */
export const MARCH = { jog: 1.9, slow: 0.3, ring: 5.2, slack: 2, far: 9, meet: 4.2, form: 7, close: 3, clear: 11, out: 4.4 } as const;

/** The review drum on its frame, east of the ground: nobody rises inside it. */
export const DRUM = { x: 18.4, z: -7.2, r: 1.7 } as const;

const edge: Spot = { x: 0, z: 0 };

/** The point `MARCH.out` metres outside the ground's edge on a bearing from its middle. Written into `out`. */
function edgePost(bearing: number, out: Spot): Spot {
	const px = Math.sin(bearing) * 60;
	const pz = Math.cos(bearing) * 60;
	edge.x = px;
	edge.z = pz;
	keepOnField(edge);
	const l = Math.hypot(px - edge.x, pz - edge.z) || 1;
	out.x = edge.x + ((px - edge.x) / l) * MARCH.out;
	out.z = edge.z + ((pz - edge.z) / l) * MARCH.out;
	return out;
}

/**
 * Where a guard rises. It is its seat's post, unless he stands within `MARCH.clear` of it: nobody
 * rises at his elbow. Then the post is walked round the edge of the ground, away from him, to the
 * first place far enough off that is clear of the altar and the drum.
 */
export function postFor(post: Spot, him: Spot, out: Spot = { x: 0, z: 0 }): Spot {
	out.x = post.x;
	out.z = post.z;
	if (Math.hypot(post.x - him.x, post.z - him.z) >= MARCH.clear) return out;
	const a0 = Math.atan2(post.x, post.z);
	const side = wrap(a0 - Math.atan2(him.x, him.z)) >= 0 ? 1 : -1;
	for (let k = 1; k <= 31; k++) {
		edgePost(a0 + side * k * 0.2, out);
		if (Math.hypot(out.x - him.x, out.z - him.z) < MARCH.clear) continue;
		if (Math.hypot(out.x - ALTAR.x, out.z - ALTAR.z) < ALTAR.r + 2.6) continue;
		if (Math.hypot(out.x - DRUM.x, out.z - DRUM.z) < DRUM.r) continue;
		return out;
	}
	out.x = post.x;
	out.z = post.z;
	return out;
}

/** The pace of one closing on him before the rank has formed. Nobody comes nearer than the ring. */
export function closePace(dist: number, farthest: number): number {
	const left = dist - MARCH.ring;
	if (left <= 0) return 0;
	const most = farthest - MARCH.ring;
	if (most <= left) return MARCH.jog;
	return Math.max(MARCH.slow, (MARCH.jog * left) / most);
}

/** The pace of one still coming once the rank presses: no more holding back, and the far ones run in. */
export const marchPace = (dist: number): number => (dist > MARCH.far ? MARCH.jog : 1);

/**
 * Has the rank formed? The `farthest` of those still standing is this many metres from him, the
 * `nearest` this many, and it was called `seconds` ago. It has, once the last of them has come up
 * to the ring, or it has waited long enough, or he has gone at it himself.
 */
export function rankFormed(farthest: number, seconds: number, nearest: number): boolean {
	return farthest <= MARCH.ring + MARCH.slack || seconds >= MARCH.form || nearest < MARCH.close;
}

/* ------------------------------------------------------------------ who presses, and who waits */

export type PressFoe = {
	id: number;
	/** Metres from him. */
	dist: number;
	/** On its feet: not thrown down, rising or still walking on. One that is only struck keeps its place at him. */
	ready: boolean;
	captain?: boolean;
};

export type PressOpts = {
	/** How many may be at him at once. */
	max: number;
	/** Seconds between one of them beginning a blow and another beginning one. */
	gap: number;
	/** A turn at him lasts between these seconds. */
	turn: [number, number];
	/** After its turn, or after being struck off him, it waits at least this long before another. */
	rest: number;
};

export const PRESS: PressOpts = { max: 3, gap: 0.55, turn: [3.2, 5.5], rest: 1.6 };

/**
 * Each rank presses harder than the last, and never more than three at once: the gate's watch comes
 * two at a time, the flanks three, and the last rank three who follow one blow with another sooner.
 */
export function pressFor(rank: number): PressOpts {
	if (rank <= 0) return { ...PRESS, max: 2, gap: 0.8 };
	if (rank === 1) return PRESS;
	return { ...PRESS, gap: 0.42, rest: 1.2 };
}

export type Press = {
	/** Step the turns. `foes` is every guard of the rank still standing; one that is missing is forgotten. */
	update(dt: number, foes: readonly PressFoe[]): void;
	/** True while this one has a place at him. */
	pressing(id: number): boolean;
	/** One with a place asks to begin a blow. Refused if another began one a moment ago, so they never all strike at once. */
	strike(id: number): boolean;
	/** How many have a place now. */
	readonly count: number;
	/** Seconds since the last blow was allowed to begin. */
	readonly quiet: number;
	reset(): void;
};

type Place = { pressing: boolean; since: number; turn: number; rest: number; waited: number; seen: number };

/**
 * No more than `max` are at him at once; the rest circle and wait. A place is lost by being thrown
 * down, or when the turn runs out, and goes to whoever has waited longest and stands nearest. One
 * he is only cutting at keeps its place: while he is busy with it the others with a place come at
 * his sides, which is why a crowd cannot be stood still against. That is the whole of what makes
 * it fair to fight.
 */
export function makePress(o: PressOpts = PRESS, random: () => number = Math.random): Press {
	const places = new Map<number, Place>();
	let now = 0;
	let lastStrike = -Infinity;
	let lastBy = -1;
	let gen = 0;
	let n = 0;

	return {
		update(dt, foes) {
			now += dt;
			gen++;
			let ready = 0;
			for (const f of foes) {
				let p = places.get(f.id);
				if (!p) {
					p = { pressing: false, since: 0, turn: 0, rest: 0, waited: 0, seen: gen };
					places.set(f.id, p);
				}
				p.seen = gen;
				if (f.ready) ready++;
				if (p.pressing) {
					p.since += dt;
					if (!f.ready || p.since >= p.turn) {
						p.pressing = false;
						p.rest = o.rest;
						p.waited = 0;
					}
				} else {
					p.waited += dt;
					p.rest = Math.max(0, p.rest - dt);
				}
			}
			n = 0;
			for (const [id, p] of places) {
				if (p.seen !== gen) places.delete(id);
				else if (p.pressing) n++;
			}
			// when no more are left than may press, nobody is made to rest
			const few = ready <= o.max;
			while (n < o.max) {
				let best: PressFoe | null = null;
				let bestScore = -Infinity;
				for (const f of foes) {
					const p = places.get(f.id)!;
					if (p.pressing || !f.ready || (p.rest > 0 && !few)) continue;
					const score = p.waited - f.dist * 0.4 + (f.captain ? 0.75 : 0);
					if (score > bestScore) {
						bestScore = score;
						best = f;
					}
				}
				if (!best) break;
				const p = places.get(best.id)!;
				p.pressing = true;
				p.since = 0;
				p.turn = o.turn[0] + (o.turn[1] - o.turn[0]) * random();
				n++;
			}
		},
		pressing: (id) => places.get(id)?.pressing ?? false,
		strike(id) {
			if (!places.get(id)?.pressing) return false;
			// its own string of blows runs on; another's must wait for the gap
			if (lastBy !== id && now - lastStrike < o.gap) return false;
			lastStrike = now;
			lastBy = id;
			return true;
		},
		get count() {
			return n;
		},
		get quiet() {
			return now - lastStrike;
		},
		reset() {
			places.clear();
			now = 0;
			lastStrike = -Infinity;
			lastBy = -1;
			n = 0;
		}
	};
}

const order: number[] = [];

/**
 * Where those who wait should stand: spread evenly round him, each kept in the order it already
 * stands in so no two cross, and `lead` radians ahead of its place so the ring keeps turning.
 * `angles` are their bearings from him now; the answer is written into `out`, index for index.
 */
export function ringAngles(angles: readonly number[], lead = 0, out: number[] = []): number[] {
	const n = angles.length;
	out.length = n;
	if (n === 0) return out;
	order.length = n;
	for (let i = 0; i < n; i++) order[i] = i;
	// a handful at most: an insertion sort, and nothing made
	for (let i = 1; i < n; i++) {
		const k = order[i];
		const a = turn(angles[k]);
		let j = i - 1;
		while (j >= 0 && turn(angles[order[j]]) > a) {
			order[j + 1] = order[j];
			j--;
		}
		order[j + 1] = k;
	}
	const step = TAU / n;
	// the turn of the whole ring that moves them least
	let s = 0;
	let c = 0;
	for (let k = 0; k < n; k++) {
		const d = angles[order[k]] - k * step;
		s += Math.sin(d);
		c += Math.cos(d);
	}
	const base = Math.atan2(s, c);
	for (let k = 0; k < n; k++) out[order[k]] = wrap(base + k * step + lead);
	return out;
}

/** How far out the `k`th of those who wait stands: two rings, so they do not read as a drawn circle. */
export const ringRadius = (k: number): number => 4.5 + (k % 2) * 0.9;

/* ------------------------------------------------------------------ whom a cut goes to */

export type Aim = { x: number; z: number; yaw: number };

/**
 * His blows go to whoever he faces, and the player aims by moving: the nearest foe in front of
 * where the stick points, or of where he faces when the stick is at rest. `sticky` is the index
 * of the one he was turned to last; it is kept unless another is clearly better. Returns an index
 * into `foes`, or -1 when nobody is near enough to turn to.
 */
export function chooseTarget(me: Aim, stickX: number, stickZ: number, foes: readonly Spot[], sticky = -1, range = 5.4): number {
	const pushed = Math.hypot(stickX, stickZ) > 0.25;
	const aim = pushed ? Math.atan2(stickX, stickZ) : me.yaw;
	let best = -1;
	let bestScore = Infinity;
	for (let i = 0; i < foes.length; i++) {
		const dx = foes[i].x - me.x;
		const dz = foes[i].z - me.z;
		const d = Math.hypot(dx, dz);
		if (d > range) continue;
		const off = Math.abs(wrap(Math.atan2(dx, dz) - aim));
		// one behind the aim is turned to only when it is at his very back
		if (off > 2 && d > 1.7) continue;
		// a radian off the aim counts as much as two metres and more of ground
		const score = d + off * 2.3 - (i === sticky ? 0.7 : 0);
		if (score < bestScore) {
			bestScore = score;
			best = i;
		}
	}
	return best;
}

/** The fighter kit's test for a blow reaching a body: inside its reach and inside the cut's arc. */
export function wouldReach(px: number, pz: number, yaw: number, reach: number, arc: number, tx: number, tz: number): boolean {
	const dx = tx - px;
	const dz = tz - pz;
	const d = Math.hypot(dx, dz);
	if (d > reach + 0.32) return false;
	if (d > 0.4 && Math.abs(wrap(Math.atan2(dx, dz) - yaw)) > arc) return false;
	return true;
}

/* ------------------------------------------------------------------ the meter */

export type BlowKind = 'cut' | 'third' | 'heavy' | 'turned' | 'blocked';

/** What each kind of blow he lands puts into the meter. Fifteen or so cuts fill it. */
export const GAIN: Record<BlowKind, number> = { cut: 6, third: 9, heavy: 12, turned: 10, blocked: 2 };

export type Meter = {
	readonly value: number;
	readonly max: number;
	readonly full: boolean;
	/** One pip for each of the five blades, lit as the meter fills. */
	readonly pips: number;
	gain(kind: BlowKind): void;
	/** Empty it for the Five Crows. False, and nothing spent, unless it was full. */
	spend(): boolean;
	reset(): void;
};

export function makeMeter(max = 100): Meter {
	let value = 0;
	return {
		get value() {
			return value;
		},
		max,
		get full() {
			return value >= max;
		},
		get pips() {
			return Math.min(5, Math.floor((value / max) * 5 + 1e-9));
		},
		gain(kind) {
			value = Math.min(max, value + GAIN[kind]);
		},
		spend() {
			if (value < max) return false;
			value = 0;
			return true;
		},
		reset() {
			value = 0;
		}
	};
}

/* ------------------------------------------------------------------ the Five Crows */

/**
 * The five blades leave him together, a fifth of a turn apart, fly out to the ring, sweep a fifth
 * of the circle each so that between them the whole ring is cut, and come home. Seconds for each
 * part, the ring's reach in metres, and what it does to whoever stands inside.
 */
export const FIVE = { wind: 0.18, out: 0.2, sweep: 0.38, home: 0.28, radius: 4.4, dmg: 30 } as const;
export const FIVE_TOTAL = FIVE.wind + FIVE.out + FIVE.sweep + FIVE.home;
const FIFTH = TAU / 5;

export type CrowAt = {
	/** Bearing from him. */
	angle: number;
	/** How far out, 0 at his body and 1 on the ring. */
	k: number;
	/** How much of its sweep it has made, 0..1. */
	swept: number;
};

const ease = (k: number) => k * k * (3 - 2 * k);

/**
 * Where blade `i` (0..4) is `t` seconds after the throw. `yaw` is where he faced when he threw.
 * `limit` is how much of its sweep this blade may make (1 unless something it will not cut stands
 * in its fifth of the ring: see `crowLimit`).
 */
export function crowAt(i: number, t: number, yaw: number, limit = 1, out: CrowAt = { angle: 0, k: 0, swept: 0 }): CrowAt {
	const start = yaw + i * FIFTH;
	const tOut = t - FIVE.wind;
	const tSweep = tOut - FIVE.out;
	const tHome = tSweep - FIVE.sweep;
	const swept = Math.min(limit, Math.max(0, Math.min(1, tSweep / FIVE.sweep)));
	out.swept = swept;
	out.angle = start + swept * FIFTH;
	if (tOut <= 0) out.k = 0;
	else if (tSweep <= 0) out.k = 1 - Math.pow(1 - tOut / FIVE.out, 2);
	else if (tHome <= 0) out.k = 1;
	else out.k = 1 - ease(Math.min(1, tHome / FIVE.home));
	return out;
}

export type CrowHit = { blade: number; at: number };
const hit0: CrowHit = { blade: 0, at: 0 };

/** Which of the five sweeps past a bearing, and how far through its sweep (0..1) it is when it does. */
export function crowFor(bearing: number, yaw: number, out: CrowHit = { blade: 0, at: 0 }): CrowHit {
	const rel = turn(bearing - yaw) / FIFTH;
	out.blade = Math.min(4, Math.floor(rel));
	out.at = Math.min(0.999999, rel - out.blade);
	return out;
}

/**
 * The turn of the throw. The five leave as he faces, unless the Gukmu stands inside the ring: then
 * they are turned, by a tenth of a turn at most, so that she falls in the middle of one blade's
 * fifth and no blade leaves him along her bearing.
 */
export function crowYaw(yaw: number, bearing: number): number {
	return yaw + (crowFor(bearing, yaw, hit0).at - 0.5) * FIFTH;
}

/** Seconds after the throw at which the ring reaches someone standing on a bearing. */
export function crowStrikeTime(bearing: number, yaw: number): number {
	return FIVE.wind + FIVE.out + crowFor(bearing, yaw, hit0).at * FIVE.sweep;
}

/**
 * The Gukmu stands inside the ring: the blade that would sweep past her stops short of her and
 * hangs there. Returns how much of its sweep that blade may make; the other four are not touched.
 * `width` is how far short of her it stops, as a bearing seen from him.
 */
export function crowLimit(blade: number, yaw: number, bearing: number, width = 0.3): number {
	const hit = crowFor(bearing, yaw, hit0);
	const half = width / FIFTH;
	// her edge may lie in the fifth before the one her middle is in
	if (hit.blade === blade) return Math.max(0, hit.at - half);
	if ((hit.blade + 4) % 5 === blade && hit.at < half) return Math.max(0, 1 + hit.at - half);
	return 1;
}

/** Whether the ring reaches someone at all: inside its radius, and not past where its blade was stopped. */
export function crowReaches(dist: number, bearing: number, yaw: number, limits: readonly number[]): boolean {
	if (dist > FIVE.radius) return false;
	const hit = crowFor(bearing, yaw, hit0);
	const limit = limits[hit.blade];
	return limit >= 1 || hit.at < limit;
}

/* ------------------------------------------------------------------ the day */

/** Seconds of ink and silence after a rank has fallen, before the next comes. */
export const SILENCE = 3.4;

export type Phase = 'open' | 'fight' | 'silence' | 'gate' | 'fallen' | 'done';
