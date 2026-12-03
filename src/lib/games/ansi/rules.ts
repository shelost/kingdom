import { rng } from '../core/rng';

/**
 * The siege of Ansi as numbers: who comes, by which road, what the posts on the wall cost and do,
 * and how a wave is held or lost. No three.js here: the tests run it, and so does the `?auto=1` bot.
 *
 * Record (the Tang histories, the Zizhi Tongjian, and the Samguk Sagi after them): the siege of 645,
 * Tang's rams and stone-throwers, the mound raised against the south-east corner that slumped onto the
 * wall and was taken by the defenders, the withdrawal as the cold came. Ours: the posts, the kinds of
 * defender, the ladders and the tower, every number below, and the eight waves.
 */

export type Front = 'gate' | 'east' | 'mound';
export const FRONTS: readonly Front[] = ['gate', 'east', 'mound'];
export type Kind = 'archer' | 'crossbow' | 'stone' | 'fire';
export const KINDS: readonly Kind[] = ['archer', 'crossbow', 'stone', 'fire'];
export type FoeKind = 'foot' | 'ram' | 'tower';
export type P2 = [number, number];

/** A marked place on the wall walk. `opens` is the wave it can first be used in; `free` is manned at no cost. */
export type PostSpot = { front: Front; x: number; z: number; high?: boolean; opens?: number; free?: Kind };
/** A road from where a column forms up to the foot of its stretch; `slots` are where the foot soldiers end, `engine` where a ram or tower does. */
export type RoadSpec = { pts: P2[]; slots: P2[]; engine: P2 };
export type Layout = { posts: PostSpot[]; roads: Record<Front, RoadSpec> };

/* ------------------------------------------------------------------ the defenders */

export type Level = { range: number; min: number; dmg: number; reload: number; splash: number; pierce: number; burn: number; patch: number };
const lv = (o: Partial<Level>): Level => ({ range: 60, min: 0, dmg: 0, reload: 1, splash: 0, pierce: 0, burn: 0, patch: 0, ...o });

export const DEFENCE: Record<Kind, { cost: number; raise: number; levels: readonly [Level, Level] }> = {
	/** Quick and light: any target in reach, the nearest the wall first. */
	archer: { cost: 40, raise: 35, levels: [lv({ range: 58, dmg: 7, reload: 0.8 }), lv({ range: 64, dmg: 10, reload: 0.62 })] },
	/** Slow and long: the bolt goes on through the rank behind. */
	crossbow: { cost: 60, raise: 50, levels: [lv({ range: 95, dmg: 26, reload: 2.6, pierce: 2 }), lv({ range: 105, dmg: 34, reload: 2.1, pierce: 3 })] },
	/** A stone on an arc: everyone where it lands, and the answer to a ram or a tower. */
	stone: { cost: 80, raise: 70, levels: [lv({ range: 90, min: 20, dmg: 34, reload: 4.4, splash: 6 }), lv({ range: 96, min: 20, dmg: 46, reload: 3.4, splash: 7.5 })] },
	/** Pots of burning oil dropped at the foot of the wall: ladders burn and must be raised again. */
	fire: { cost: 50, raise: 45, levels: [lv({ range: 26, reload: 3.6, burn: 10, patch: 5 }), lv({ range: 28, reload: 2.8, burn: 15, patch: 6 })] }
};
/** The mound's high post sees farther. */
export const HIGH = 1.3;
/** Seconds a shot is in the air over a distance. */
export function flight(kind: Kind, d: number): number {
	if (kind === 'archer') return 0.3 + d / 70;
	if (kind === 'crossbow') return 0.15 + d / 120;
	if (kind === 'stone') return 1 + d / 55;
	return 0.45 + d / 40;
}

/* ------------------------------------------------------------------ the attackers */

export const FOES: Record<FoeKind, { hp: number; speed: number; wear: number; climb: number }> = {
	/** Foot with ladders: they raise one at the wall, then wear the stretch while they stand. */
	foot: { hp: 36, speed: 3.4, wear: 0.8, climb: 2.5 },
	/** The ram is for the gate; it strikes every few seconds. */
	ram: { hp: 380, speed: 1.8, wear: 2.6, climb: 0 },
	/** The tower walks up to the east wall late in the siege. */
	tower: { hp: 740, speed: 1.4, wear: 3.2, climb: 0 }
};
/** What each shot does to each attacker: arrows glance off a roofed ram, stones break it. */
export const ARMOUR: Record<FoeKind, Record<Kind, number>> = {
	foot: { archer: 1, crossbow: 1, stone: 1, fire: 1 },
	ram: { archer: 0.2, crossbow: 0.4, stone: 3, fire: 1.2 },
	tower: { archer: 0.15, crossbow: 0.35, stone: 3, fire: 1.5 }
};
export const hpOf = (k: FoeKind, wave: number) => Math.round(FOES[k].hp * (1 + 0.12 * (wave - 1)));

export type Group = { front: Front; kind: FoeKind; n: number; at: number; every?: number };

/** The eight waves. The mound's road opens with the sixth; snow comes with the eighth. */
export const WAVES: readonly (readonly Group[])[] = [
	[{ front: 'east', kind: 'foot', n: 8, at: 0, every: 1.6 }],
	[
		{ front: 'gate', kind: 'foot', n: 6, at: 0, every: 1.6 },
		{ front: 'east', kind: 'foot', n: 9, at: 5, every: 1.4 }
	],
	[
		{ front: 'gate', kind: 'ram', n: 1, at: 0 },
		{ front: 'gate', kind: 'foot', n: 6, at: 4, every: 1.5 },
		{ front: 'east', kind: 'foot', n: 10, at: 8, every: 1.3 }
	],
	[
		{ front: 'east', kind: 'foot', n: 10, at: 0, every: 1 },
		{ front: 'east', kind: 'foot', n: 10, at: 22, every: 1 },
		{ front: 'gate', kind: 'foot', n: 8, at: 8, every: 1.4 }
	],
	[
		{ front: 'gate', kind: 'ram', n: 2, at: 0, every: 14 },
		{ front: 'gate', kind: 'foot', n: 10, at: 6, every: 1.3 },
		{ front: 'east', kind: 'foot', n: 14, at: 3, every: 1.2 }
	],
	[
		{ front: 'mound', kind: 'foot', n: 18, at: 4, every: 1.2 },
		{ front: 'gate', kind: 'ram', n: 1, at: 0 },
		{ front: 'gate', kind: 'foot', n: 6, at: 8, every: 1.5 },
		{ front: 'east', kind: 'foot', n: 10, at: 12, every: 1.3 }
	],
	[
		{ front: 'east', kind: 'tower', n: 1, at: 0 },
		{ front: 'east', kind: 'foot', n: 14, at: 10, every: 1.2 },
		{ front: 'gate', kind: 'ram', n: 2, at: 6, every: 16 },
		{ front: 'gate', kind: 'foot', n: 10, at: 10, every: 1.3 },
		{ front: 'mound', kind: 'foot', n: 16, at: 4, every: 1.1 }
	],
	[
		{ front: 'gate', kind: 'ram', n: 2, at: 0, every: 14 },
		{ front: 'gate', kind: 'foot', n: 14, at: 6, every: 1.1 },
		{ front: 'east', kind: 'tower', n: 1, at: 0 },
		{ front: 'east', kind: 'foot', n: 16, at: 10, every: 1.1 },
		{ front: 'mound', kind: 'foot', n: 22, at: 4, every: 1 }
	]
];
export const LAST_WAVE = WAVES.length;
export const SLUMP_WAVE = 6;
export const SNOW_WAVE = 8;

/* ------------------------------------------------------------------ supplies and the wall */

export const START_SUPPLIES = 160;
/** What comes in after each wave is beaten (by the wave's number). */
export const BOUNTY = [0, 70, 80, 100, 110, 130, 150, 170, 0];
/** Each stretch is patched by this much between waves: palisades in the breaches. */
export const REPAIR = 25;
/** Seconds a fire pot burns; seconds between a ram's blows. */
export const PATCH_TIME = 3.5;
export const BLOW_EVERY = 2.5;
/** Metres before the end of its road where a column fans out to its places at the wall. */
export const SPREAD = 40;
/** The climb up the mound slows them; so does the snow. */
export const MOUND_PACE = 0.75;
export const SNOW_PACE = 0.85;
/** One step of the siege, in seconds. */
export const STEP = 1 / 30;

/* ------------------------------------------------------------------ the siege */

export type FoeState = 'walk' | 'raise' | 'wall' | 'dead';
export type Foe = {
	id: number;
	kind: FoeKind;
	front: Front;
	wave: number;
	hp: number;
	max: number;
	/** Damage already in the air toward it. */
	doom: number;
	/** Metres along its own way: the road, then a straight line to its place at the wall. */
	s: number;
	spread: number;
	len: number;
	sx: number;
	sz: number;
	tx: number;
	tz: number;
	x: number;
	z: number;
	yaw: number;
	state: FoeState;
	/** Seconds in this state (raising a ladder, between a ram's blows). */
	t: number;
	/** Seconds of fire left on it. */
	burn: number;
	slot: number;
};

export type Post = {
	id: number;
	front: Front;
	x: number;
	z: number;
	high: boolean;
	opens: number;
	open: boolean;
	kind: Kind | null;
	level: 0 | 1 | 2;
	spent: number;
	free: boolean;
	cool: number;
	/** Which way it last shot, and seconds since. */
	yaw: number;
	fired: number;
	shots: number;
};

export type Shot = { id: number; kind: Kind; level: number; post: number; fx: number; fz: number; tx: number; tz: number; t: number; dur: number; target: number; dmg: number };
export type Patch = { id: number; x: number; z: number; r: number; t: number; dps: number };
export type Phase = 'ready' | 'wave' | 'won' | 'lost';

export type SiegeEvent =
	| { e: 'wave'; wave: number }
	| { e: 'beaten'; wave: number; bounty: number }
	| { e: 'won' }
	| { e: 'lost'; front: Front }
	| { e: 'slump' }
	| { e: 'snow' }
	| { e: 'spawn'; id: number; kind: FoeKind; front: Front }
	| { e: 'shot'; id: number; kind: Kind; post: number }
	| { e: 'land'; kind: Kind; x: number; z: number; hit: boolean }
	| { e: 'hurt'; id: number; x: number; z: number; by: Kind }
	| { e: 'die'; id: number; kind: FoeKind; front: Front; x: number; z: number; by: Kind }
	| { e: 'ladder'; id: number; front: Front; x: number; z: number }
	| { e: 'burnt'; id: number; x: number; z: number }
	| { e: 'blow'; id: number; front: Front; x: number; z: number }
	| { e: 'build' | 'raise' | 'clear'; post: number; kind: Kind };

export type Siege = {
	readonly layout: Layout;
	readonly phase: Phase;
	/** The wave under way, or the last one beaten. */
	readonly wave: number;
	/** Seconds into this wave, and into the whole siege. */
	readonly time: number;
	readonly clock: number;
	readonly supplies: number;
	readonly kills: number;
	readonly slumped: boolean;
	readonly snow: boolean;
	/** The front that gave way, when lost. */
	readonly broke: Front | null;
	readonly health: Record<Front, number>;
	readonly foes: Foe[];
	readonly posts: Post[];
	readonly shots: Shot[];
	readonly patches: Patch[];
	/** What happened since the reader last emptied this. */
	readonly events: SiegeEvent[];
	/** Call the next wave. */
	next(): boolean;
	build(post: number, kind: Kind): boolean;
	raise(post: number): boolean;
	clear(post: number): boolean;
	/** Run the siege on by `dt` seconds of play, in fixed steps. */
	advance(dt: number): void;
	tick(): void;
	/** Where an attacker is when `s` metres along its way. */
	at(f: Foe, s: number, out: { x: number; z: number }): void;
	/** The groups of the wave to come (or the one under way). */
	coming(): readonly Group[];
};

export type SiegeOpts = {
	seed?: number;
	/** Begin before this wave (1–8), with the supplies a siege would have by then. */
	wave?: number;
	supplies?: number;
};

type Road = { pts: P2[]; cum: number[]; len: number; slots: P2[]; engine: P2 };

function roadOf(spec: RoadSpec): Road {
	const cum = [0];
	for (let i = 1; i < spec.pts.length; i++) cum.push(cum[i - 1] + Math.hypot(spec.pts[i][0] - spec.pts[i - 1][0], spec.pts[i][1] - spec.pts[i - 1][1]));
	return { pts: spec.pts, cum, len: cum[cum.length - 1], slots: spec.slots, engine: spec.engine };
}

function roadAt(r: Road, s: number, out: { x: number; z: number }): void {
	const n = r.pts.length;
	if (s <= 0) {
		out.x = r.pts[0][0];
		out.z = r.pts[0][1];
		return;
	}
	for (let i = 1; i < n; i++) {
		if (s <= r.cum[i] || i === n - 1) {
			const a = r.pts[i - 1];
			const b = r.pts[i];
			const l = r.cum[i] - r.cum[i - 1] || 1;
			const k = Math.min(1, (s - r.cum[i - 1]) / l);
			out.x = a[0] + (b[0] - a[0]) * k;
			out.z = a[1] + (b[1] - a[1]) * k;
			return;
		}
	}
}

export function makeSiege(layout: Layout, o: SiegeOpts = {}): Siege {
	const rand = rng(o.seed ?? 645);
	const roads: Record<Front, Road> = { gate: roadOf(layout.roads.gate), east: roadOf(layout.roads.east), mound: roadOf(layout.roads.mound) };
	const startWave = Math.max(1, Math.min(LAST_WAVE, Math.round(o.wave ?? 1)));
	let supplies = o.supplies ?? START_SUPPLIES + BOUNTY.slice(1, startWave).reduce((a, b) => a + b, 0);
	let phase: Phase = 'ready';
	let wave = startWave - 1;
	let time = 0;
	let clock = 0;
	let kills = 0;
	let slumped = false;
	let snow = false;
	let broke: Front | null = null;
	let ids = 0;
	let acc = 0;
	const health: Record<Front, number> = { gate: 100, east: 100, mound: 100 };
	const foes: Foe[] = [];
	const shots: Shot[] = [];
	const spare: Shot[] = [];
	const patches: Patch[] = [];
	const events: SiegeEvent[] = [];
	let queue: { g: Group; done: number }[] = [];
	const tmp = { x: 0, z: 0 };

	const posts: Post[] = layout.posts.map((p, id) => ({
		id,
		front: p.front,
		x: p.x,
		z: p.z,
		high: !!p.high,
		opens: p.opens ?? 1,
		open: (p.opens ?? 1) <= 1,
		kind: null,
		level: 0,
		spent: 0,
		free: false,
		cool: 0,
		yaw: 0,
		fired: 99,
		shots: 0
	}));

	const at = (f: Foe, s: number, out: { x: number; z: number }) => {
		if (s < f.spread) {
			roadAt(roads[f.front], s, out);
			return;
		}
		const k = f.len > f.spread ? Math.min(1, (s - f.spread) / (f.len - f.spread)) : 1;
		out.x = f.sx + (f.tx - f.sx) * k;
		out.z = f.sz + (f.tz - f.sz) * k;
	};

	const spawn = (g: Group) => {
		const r = roads[g.front];
		const foot = g.kind === 'foot';
		const slot = foot ? Math.floor(rand() * r.slots.length) : -1;
		const [tx, tz] = foot ? r.slots[slot] : r.engine;
		const spread = foot ? Math.max(0, r.len - SPREAD) : r.len;
		roadAt(r, spread, tmp);
		const hp = hpOf(g.kind, wave);
		const f: Foe = {
			id: ++ids,
			kind: g.kind,
			front: g.front,
			wave,
			hp,
			max: hp,
			doom: 0,
			s: foot ? rand() * 3 : 0,
			spread,
			len: spread + Math.hypot(tx - tmp.x, tz - tmp.z),
			sx: tmp.x,
			sz: tmp.z,
			tx,
			tz,
			x: r.pts[0][0],
			z: r.pts[0][1],
			yaw: 0,
			state: 'walk',
			t: 0,
			burn: 0,
			slot
		};
		at(f, f.s, f);
		const b = r.pts[1];
		f.yaw = Math.atan2(b[0] - f.x, b[1] - f.z);
		foes.push(f);
		events.push({ e: 'spawn', id: f.id, kind: f.kind, front: f.front });
	};

	const level = (p: Post) => DEFENCE[p.kind!].levels[p.level === 2 ? 1 : 0];
	const reachOf = (p: Post) => level(p).range * (p.high ? HIGH : 1);
	const pace = (f: Foe) => FOES[f.kind].speed * (snow ? SNOW_PACE : 1) * (f.front === 'mound' ? MOUND_PACE : 1);

	const hurt = (f: Foe, dmg: number, by: Kind) => {
		if (f.state === 'dead' || dmg <= 0) return;
		f.hp -= dmg;
		if (f.hp <= 0) {
			f.state = 'dead';
			kills++;
			events.push({ e: 'die', id: f.id, kind: f.kind, front: f.front, x: f.x, z: f.z, by });
		} else events.push({ e: 'hurt', id: f.id, x: f.x, z: f.z, by });
	};

	const knot = (f: Foe, r: number) => {
		let n = 0;
		for (const g of foes) if (g.state !== 'dead' && (g.x - f.x) ** 2 + (g.z - f.z) ** 2 < r * r) n++;
		return n;
	};

	const choose = (p: Post): Foe | null => {
		const L = level(p);
		const r = reachOf(p);
		let best: Foe | null = null;
		let score = Infinity;
		for (const f of foes) {
			if (f.state === 'dead') continue;
			const d2 = (f.x - p.x) ** 2 + (f.z - p.z) ** 2;
			if (d2 > r * r || d2 < L.min * L.min) continue;
			let sc = f.len - f.s;
			if (p.kind === 'archer' || p.kind === 'crossbow') {
				if (f.hp - f.doom <= 0) continue;
				if (f.kind !== 'foot') sc += 1000;
			} else if (p.kind === 'stone') {
				if (f.kind === 'foot') sc += 1000 - knot(f, L.splash) * 60;
			} else {
				// fire: ladders at the foot first, then those about to reach it, then an engine at the wall
				if (f.kind === 'foot') {
					if (f.state === 'walk') {
						if (f.len - f.s > 14) continue;
						sc += 100;
					}
				} else if (f.state === 'walk') continue;
				else sc += 50;
			}
			if (sc < score || (sc === score && best && f.id < best.id)) {
				score = sc;
				best = f;
			}
		}
		return best;
	};

	const fire = (p: Post, f: Foe) => {
		const L = level(p);
		const kind = p.kind!;
		let tx = f.x;
		let tz = f.z;
		let dur = flight(kind, Math.hypot(tx - p.x, tz - p.z));
		if (kind === 'stone' && f.state === 'walk') {
			// lead a walking target by the time the stone is in the air
			at(f, Math.min(f.len, f.s + pace(f) * dur), tmp);
			tx = tmp.x;
			tz = tmp.z;
			dur = flight(kind, Math.hypot(tx - p.x, tz - p.z));
		}
		const sh = spare.pop() ?? ({} as Shot);
		sh.id = ++ids;
		sh.kind = kind;
		sh.level = p.level;
		sh.post = p.id;
		sh.fx = p.x;
		sh.fz = p.z;
		sh.tx = tx;
		sh.tz = tz;
		sh.t = 0;
		sh.dur = dur;
		sh.target = f.id;
		sh.dmg = L.dmg;
		shots.push(sh);
		if (kind === 'archer' || kind === 'crossbow') f.doom += L.dmg * ARMOUR[f.kind][kind];
		p.yaw = Math.atan2(tx - p.x, tz - p.z);
		p.fired = 0;
		p.shots++;
		events.push({ e: 'shot', id: sh.id, kind, post: p.id });
	};

	const find = (id: number) => {
		for (const f of foes) if (f.id === id) return f;
		return null;
	};

	const land = (sh: Shot) => {
		const L = DEFENCE[sh.kind].levels[sh.level === 2 ? 1 : 0];
		if (sh.kind === 'archer' || sh.kind === 'crossbow') {
			const f = find(sh.target);
			const alive = !!f && f.state !== 'dead';
			if (f && alive) {
				const dmg = sh.dmg * ARMOUR[f.kind][sh.kind];
				f.doom = Math.max(0, f.doom - dmg);
				hurt(f, dmg, sh.kind);
			}
			const x = f ? f.x : sh.tx;
			const z = f ? f.z : sh.tz;
			if (sh.kind === 'crossbow' && L.pierce > 0) {
				// on through the rank behind
				let ux = x - sh.fx;
				let uz = z - sh.fz;
				const l = Math.hypot(ux, uz) || 1;
				ux /= l;
				uz /= l;
				let left = L.pierce;
				for (const g of foes) {
					if (!left) break;
					if (g.state === 'dead' || g.id === sh.target) continue;
					const u = (g.x - x) * ux + (g.z - z) * uz;
					const v = Math.abs(-(g.x - x) * uz + (g.z - z) * ux);
					if (u > -1 && u < 14 && v < 1.6) {
						hurt(g, sh.dmg * 0.7 * ARMOUR[g.kind].crossbow, 'crossbow');
						left--;
					}
				}
			}
			events.push({ e: 'land', kind: sh.kind, x, z, hit: alive });
		} else if (sh.kind === 'stone') {
			let hit = false;
			for (const g of foes) {
				if (g.state === 'dead') continue;
				const d = Math.hypot(g.x - sh.tx, g.z - sh.tz);
				const r = L.splash + (g.kind === 'foot' ? 0 : 2.5);
				if (d > r) continue;
				hit = true;
				hurt(g, sh.dmg * (1 - (0.5 * d) / r) * ARMOUR[g.kind].stone, 'stone');
			}
			events.push({ e: 'land', kind: 'stone', x: sh.tx, z: sh.tz, hit });
		} else {
			patches.push({ id: ++ids, x: sh.tx, z: sh.tz, r: L.patch, t: PATCH_TIME, dps: L.burn });
			events.push({ e: 'land', kind: 'fire', x: sh.tx, z: sh.tz, hit: true });
		}
	};

	const slump = () => {
		slumped = true;
		for (const p of posts) {
			if (p.opens > SLUMP_WAVE || p.open) continue;
			p.open = true;
			const spot = layout.posts[p.id];
			if (spot.free && !p.kind) {
				p.kind = spot.free;
				p.level = 1;
				p.free = true;
				p.cool = 1;
			}
		}
		health.mound = 100;
	};

	const recycle = () => {
		while (shots.length) spare.push(shots.pop()!);
		patches.length = 0;
	};

	const beaten = () => {
		const bounty = BOUNTY[wave] ?? 0;
		supplies += bounty;
		for (const fr of FRONTS) health[fr] = Math.min(100, health[fr] + REPAIR);
		recycle();
		if (wave >= LAST_WAVE) {
			phase = 'won';
			events.push({ e: 'won' });
		} else {
			phase = 'ready';
			events.push({ e: 'beaten', wave, bounty });
		}
	};

	const tick = () => {
		if (phase !== 'wave') return;
		time += STEP;
		clock += STEP;
		for (const q of queue) {
			while (q.done < q.g.n && time >= q.g.at + q.done * (q.g.every ?? 0)) {
				spawn(q.g);
				q.done++;
			}
		}
		for (const f of foes) {
			if (f.state === 'dead') continue;
			if (f.burn > 0) f.burn -= STEP;
			if (f.state === 'walk') {
				const px = f.x;
				const pz = f.z;
				f.s = Math.min(f.len, f.s + pace(f) * STEP);
				at(f, f.s, f);
				if (Math.abs(f.x - px) + Math.abs(f.z - pz) > 1e-6) f.yaw = Math.atan2(f.x - px, f.z - pz);
				if (f.s >= f.len) {
					f.state = f.kind === 'foot' ? 'raise' : 'wall';
					f.t = 0;
				}
			} else if (f.state === 'raise') {
				if (f.burn <= 0) f.t += STEP;
				if (f.t >= FOES.foot.climb) {
					f.state = 'wall';
					f.t = 0;
					events.push({ e: 'ladder', id: f.id, front: f.front, x: f.x, z: f.z });
				}
			} else {
				const wear = FOES[f.kind].wear;
				if (f.kind === 'ram') {
					f.t += STEP;
					if (f.t >= BLOW_EVERY) {
						f.t -= BLOW_EVERY;
						health[f.front] -= wear * BLOW_EVERY;
						events.push({ e: 'blow', id: f.id, front: f.front, x: f.x, z: f.z });
					}
				} else health[f.front] -= wear * STEP;
			}
		}
		for (let i = patches.length - 1; i >= 0; i--) {
			const p = patches[i];
			p.t -= STEP;
			for (const f of foes) {
				if (f.state === 'dead') continue;
				if (Math.hypot(f.x - p.x, f.z - p.z) > p.r + (f.kind === 'foot' ? 0 : 2.5)) continue;
				if (f.kind === 'foot' && f.state === 'wall') {
					f.state = 'raise';
					f.t = 0;
					events.push({ e: 'burnt', id: f.id, x: f.x, z: f.z });
				}
				f.burn = 0.5;
				hurt(f, p.dps * STEP * ARMOUR[f.kind].fire, 'fire');
			}
			if (p.t <= 0) patches.splice(i, 1);
		}
		for (const p of posts) {
			if (!p.kind || !p.open) continue;
			p.fired += STEP;
			p.cool -= STEP;
			if (p.cool > 0) continue;
			const f = choose(p);
			if (!f) {
				p.cool = 0.2;
				continue;
			}
			fire(p, f);
			p.cool = level(p).reload;
		}
		for (let i = shots.length - 1; i >= 0; i--) {
			const sh = shots[i];
			sh.t += STEP;
			if (sh.t < sh.dur) continue;
			land(sh);
			shots[i] = shots[shots.length - 1];
			shots.pop();
			spare.push(sh);
		}
		let n = 0;
		for (const f of foes) if (f.state !== 'dead') foes[n++] = f;
		foes.length = n;
		for (const fr of FRONTS) {
			if (health[fr] > 0) continue;
			health[fr] = 0;
			broke = fr;
			phase = 'lost';
			recycle();
			events.push({ e: 'lost', front: fr });
			return;
		}
		if (!foes.length && queue.every((q) => q.done >= q.g.n)) beaten();
	};

	const siege: Siege = {
		layout,
		get phase() {
			return phase;
		},
		get wave() {
			return wave;
		},
		get time() {
			return time;
		},
		get clock() {
			return clock;
		},
		get supplies() {
			return supplies;
		},
		get kills() {
			return kills;
		},
		get slumped() {
			return slumped;
		},
		get snow() {
			return snow;
		},
		get broke() {
			return broke;
		},
		health,
		foes,
		posts,
		shots,
		patches,
		events,
		next() {
			if (phase !== 'ready' || wave >= LAST_WAVE) return false;
			wave++;
			phase = 'wave';
			time = 0;
			queue = WAVES[wave - 1].map((g) => ({ g, done: 0 }));
			if (wave >= SLUMP_WAVE && !slumped) {
				slump();
				events.push({ e: 'slump' });
			}
			if (wave >= SNOW_WAVE && !snow) {
				snow = true;
				events.push({ e: 'snow' });
			}
			events.push({ e: 'wave', wave });
			return true;
		},
		build(id, kind) {
			const p = posts[id];
			if (!p || !p.open || p.kind || phase === 'won' || phase === 'lost') return false;
			const cost = DEFENCE[kind].cost;
			if (supplies < cost) return false;
			supplies -= cost;
			p.kind = kind;
			p.level = 1;
			p.spent = cost;
			p.free = false;
			p.cool = 0.4;
			events.push({ e: 'build', post: id, kind });
			return true;
		},
		raise(id) {
			const p = posts[id];
			if (!p || !p.kind || p.level !== 1 || phase === 'won' || phase === 'lost') return false;
			const cost = DEFENCE[p.kind].raise;
			if (supplies < cost) return false;
			supplies -= cost;
			p.level = 2;
			p.spent += cost;
			events.push({ e: 'raise', post: id, kind: p.kind });
			return true;
		},
		clear(id) {
			const p = posts[id];
			if (!p || !p.kind || phase === 'won' || phase === 'lost') return false;
			const kind = p.kind;
			supplies += Math.floor(p.spent / 2);
			p.kind = null;
			p.level = 0;
			p.spent = 0;
			p.free = false;
			events.push({ e: 'clear', post: id, kind });
			return true;
		},
		advance(dt) {
			acc = Math.min(acc + dt, STEP * 12);
			while (acc >= STEP) {
				acc -= STEP;
				tick();
			}
		},
		tick,
		at,
		coming() {
			const w = phase === 'wave' ? wave : wave + 1;
			return WAVES[Math.min(LAST_WAVE, Math.max(1, w)) - 1];
		}
	};
	if (wave >= SLUMP_WAVE) slump();
	return siege;
}

/* ------------------------------------------------------------------ a fair player */

/** How hard a post hits, roughly, for weighing one front against another. */
export function strength(kind: Kind, lvl: 1 | 2, high = false): number {
	const L = DEFENCE[kind].levels[lvl - 1];
	const r = high ? HIGH : 1;
	if (kind === 'archer') return (L.dmg / L.reload) * r;
	if (kind === 'crossbow') return (L.dmg / L.reload) * (1 + L.pierce * 0.4) * r;
	if (kind === 'stone') return (L.dmg / L.reload) * 2.2 * r;
	return ((L.burn * PATCH_TIME) / L.reload) * 1.6 * r;
}

/** The share of a front's places a post of this kind covers. */
export function reach(layout: Layout, p: PostSpot, kind: Kind): number {
	const road = layout.roads[p.front];
	const L = DEFENCE[kind].levels[0];
	const r = L.range * (p.high ? HIGH : 1);
	const pts = [...road.slots, road.engine];
	let n = 0;
	for (const [x, z] of pts) {
		const d = Math.hypot(x - p.x, z - p.z);
		if (d <= r && d >= L.min) n++;
	}
	return n / pts.length;
}

export type Order = { post: number; act: 'build' | 'raise'; kind: Kind };

/** The order of kinds a careful defender puts on a stretch. */
const MIX: Record<Front, Kind[]> = {
	gate: ['archer', 'crossbow', 'fire', 'archer', 'crossbow'],
	east: ['archer', 'crossbow', 'fire', 'archer', 'crossbow'],
	mound: ['crossbow', 'archer', 'crossbow', 'archer', 'stone']
};

/**
 * What a fair player would do next with the supplies in hand, or null to wait. It reads the wave to
 * come (as the HUD shows it), backs the stretch most in need, answers engines with a stone-thrower,
 * and puts each kind only where it reaches. The tests and the `?auto=1` bot both play by it.
 */
export function advise(s: Siege): Order | null {
	if (s.phase === 'won' || s.phase === 'lost') return null;
	const w = s.phase === 'wave' ? s.wave : s.wave + 1;
	if (w > LAST_WAVE) return null;
	const need: Record<Front, number> = { gate: 0, east: 0, mound: 0 };
	const engines: Record<Front, number> = { gate: 0, east: 0, mound: 0 };
	for (const g of WAVES[w - 1]) {
		need[g.front] += g.n * hpOf(g.kind, w) * (g.kind === 'foot' ? 1 : 0.6);
		if (g.kind !== 'foot') engines[g.front] += g.n;
	}
	const power: Record<Front, number> = { gate: 0, east: 0, mound: 0 };
	for (const p of s.posts) if (p.kind && p.open) power[p.front] += strength(p.kind, p.level === 2 ? 2 : 1, p.high);
	const fronts = FRONTS.filter((f) => need[f] > 0).sort((a, b) => need[b] / (1 + power[b]) - need[a] / (1 + power[a]));
	const f = fronts[0];
	if (!f) return null;
	const mine = s.posts.filter((p) => p.front === f && p.open);
	const has = (k: Kind) => mine.filter((p) => p.kind === k).length;
	const free = mine.filter((p) => !p.kind);
	const spotOf = (p: Post) => s.layout.posts[p.id];
	let want: Kind | null = null;
	if (engines[f] > 0 && has('stone') < Math.min(2, engines[f])) want = 'stone';
	else {
		const built = mine.filter((p) => p.kind && !p.free).length;
		want = MIX[f][built % MIX[f].length];
	}
	if (free.length) {
		// the free post that reaches farthest for this kind; failing that, any kind that reaches from any post
		let best: Post | null = null;
		let cover = 0.45;
		for (const p of free) {
			const c = reach(s.layout, spotOf(p), want);
			if (c > cover) {
				cover = c;
				best = p;
			}
		}
		if (!best) {
			for (const k of ['crossbow', 'stone', 'archer'] as Kind[]) {
				for (const p of free) {
					const c = reach(s.layout, spotOf(p), k);
					if (c > cover) {
						cover = c;
						best = p;
						want = k;
					}
				}
				if (best) break;
			}
		}
		if (best) return s.supplies >= DEFENCE[want].cost ? { post: best.id, act: 'build', kind: want } : null;
	}
	// every useful post is manned: raise the one that gains most for its cost
	let up: Post | null = null;
	let gain = 0;
	for (const p of mine) {
		if (!p.kind || p.level !== 1) continue;
		const g = (strength(p.kind, 2, p.high) - strength(p.kind, 1, p.high)) / DEFENCE[p.kind].raise;
		if (g > gain) {
			gain = g;
			up = p;
		}
	}
	if (up && s.supplies >= DEFENCE[up.kind!].raise) return { post: up.id, act: 'raise', kind: up.kind! };
	return null;
}

/** Carry out an order; true if it took. */
export function obey(s: Siege, o: Order): boolean {
	return o.act === 'build' ? s.build(o.post, o.kind) : s.raise(o.post);
}
