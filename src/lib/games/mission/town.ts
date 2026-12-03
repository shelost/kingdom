import { rng } from '../core/rng';

/**
 * Haewonmek's Mission, the rules: who is in the market square at dusk, the warrant of names, and
 * the judging of a call. No three.js here, so the rules can be tested.
 *
 * A person shows two things from far off: their age (a child's size; a grown body upright; an old
 * one stooped and grey) and their trade (what they carry, or the stall they stand at). A warrant line
 * gives a name, an age and a trade, and exactly one person in the square answers to it. Every trade
 * on the warrant has look-alikes: the same trade at another age.
 */

export type Text = { en: string; ko: string };
export type Trade = 'potter' | 'fisher' | 'smith' | 'weaver' | 'farmer' | 'monk' | 'none';
export type Work = Exclude<Trade, 'none'>;
export type Band = 'child' | 'grown' | 'old';
export type Sex = 'm' | 'f';
/** What someone is doing when the reaper comes: minding a stall, walking a round, talking, sitting, praying at the shrine, playing. */
export type Mode = 'stall' | 'walk' | 'talk' | 'sit' | 'pray' | 'play';

export const WORK: Work[] = ['potter', 'fisher', 'smith', 'weaver', 'farmer', 'monk'];

export const TRADE: Record<Work, Text> = {
	potter: { en: 'potter', ko: '옹기장이' },
	fisher: { en: 'fisher', ko: '어부' },
	smith: { en: 'smith', ko: '대장장이' },
	weaver: { en: 'weaver', ko: '길쌈꾼' },
	farmer: { en: 'farmer', ko: '농부' },
	monk: { en: 'monk', ko: '스님' }
};

/** The ages each look covers. A warrant's age always falls inside one of them, never between. */
export const AGES: Record<Band, [number, number]> = { child: [6, 12], grown: [19, 47], old: [58, 79] };

export function bandOf(age: number): Band {
	return age <= 13 ? 'child' : age < 55 ? 'grown' : 'old';
}

/* ------------------------------------------------------------------ the place */

export type Circle = { x: number; z: number; r: number };
export type Stall = { trade: Exclude<Work, 'monk'>; x: number; z: number; /** the way the seller faces */ yaw: number };

/** The open square, inside its walls. West is −x: the gate, and the low sun. */
export const SQUARE = { x0: -26, x1: 26, z0: -19, z1: 19 };
/** The opening in the west wall. */
export const GATE = { x: -26, z: 0, half: 2.3 };
/** Stand here with souls behind you and they go on through the gate. */
export const ROAD: Circle = { x: -23.2, z: 0, r: 3.6 };
/** Where Kangrim waits, outside the gate, and where the souls walk to. */
export const KANGRIM = { x: -30.2, z: 1.3 };
export const BEYOND = { x: -36, z: 0 };
export const WELL: Circle = { x: 0, z: 1, r: 1.25 };
export const TREE: Circle = { x: 20.5, z: -2, r: 1.3 };
export const CAIRN: Circle = { x: 21, z: 2.2, r: 0.95 };
/** Stalls face the lanes: the north row looks south (+z), the south row north. */
export const STALLS: Stall[] = [
	{ trade: 'potter', x: -13, z: -14, yaw: 0 },
	{ trade: 'weaver', x: 0, z: -15, yaw: 0 },
	{ trade: 'fisher', x: 13, z: -14, yaw: 0 },
	{ trade: 'farmer', x: -12, z: 14, yaw: Math.PI },
	{ trade: 'smith', x: 12, z: 14, yaw: Math.PI }
];
/** The potters' jars behind their stall, and the smith's forge behind his. */
export const JARS: Circle = { x: -13, z: -16.6, r: 1.3 };
export const FORGE: Circle = { x: 12, z: 16.6, r: 1.2 };

/** Everything a walker cannot pass through, as circles: the well, each stall as two, the tree, the cairn, the jars, the forge. */
export const SOLIDS: Circle[] = [
	WELL,
	...STALLS.flatMap((s) => [
		{ x: s.x - 0.9, z: s.z, r: 1.15 },
		{ x: s.x + 0.9, z: s.z, r: 1.15 }
	]),
	TREE,
	CAIRN,
	JARS,
	FORGE
];

export type Place = { id: string; name: Text; x: number; z: number; /** the way to face on arriving */ yaw: number };

/** The Places menu: where the reaper can step to at once. */
export const PLACES: Place[] = [
	{ id: 'gate', name: { en: 'The west gate', ko: '서문' }, x: -21.5, z: 0, yaw: Math.PI / 2 },
	{ id: 'well', name: { en: 'The well', ko: '우물' }, x: -3.2, z: -2.4, yaw: Math.PI / 2 },
	{ id: 'north', name: { en: 'The north stalls', ko: '북쪽 가게' }, x: -6, z: -9.6, yaw: Math.PI / 2 },
	{ id: 'south', name: { en: 'The south stalls', ko: '남쪽 가게' }, x: -6, z: 9.6, yaw: Math.PI / 2 },
	{ id: 'shrine', name: { en: 'The shrine', ko: '서낭당' }, x: 15.5, z: 0, yaw: Math.PI / 2 }
];

/** Rounds that walkers keep, closed loops through the lanes. */
export const ROUTES: [number, number][][] = [
	[
		[-20, -8],
		[-6, -9.4],
		[6, -9.4],
		[17, -8],
		[17, 7.5],
		[6, 9.4],
		[-6, 9.4],
		[-20, 8]
	],
	[
		[-5, -4.5],
		[5, -4.5],
		[5.5, 5.5],
		[-5.5, 5.5]
	],
	[
		[-22, -10.6],
		[-3, -11],
		[-3, -6],
		[-20, -5.5]
	],
	[
		[3, 6.5],
		[20, 6],
		[20, 11],
		[3, 11.4]
	],
	[
		[10.5, -4.5],
		[16.3, -5.5],
		[16.3, 5.5],
		[10.5, 4.5]
	],
	[
		[-20.5, 4.2],
		[-8, 4.6],
		[-8, 11],
		[-20.5, 11]
	]
];

/** Pairs standing in talk: the middle of the pair, and the line they stand along. */
const TALK: [number, number, number][] = [
	[-16.5, -2.2, 0.3],
	[-10.5, 1.8, 1.2],
	[8.2, -2.4, 0.6],
	[12.6, 1.8, -0.4],
	[-17.5, 15.3, 0.1],
	[3.8, 15.6, 0.9],
	[-4.6, -15.8, 0.2],
	[6.6, -16.2, 0]
];
/** Children going round and round a spot. */
const PLAY: [number, number][] = [
	[-1, 13.2],
	[8, -12.6],
	[-20.5, -15]
];

const len = (a: [number, number], b: [number, number]) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function routeLength(i: number): number {
	const r = ROUTES[i];
	let s = 0;
	for (let k = 0; k < r.length; k++) s += len(r[k], r[(k + 1) % r.length]);
	return s;
}

/** A point `u` metres along a round (it wraps), and the way a walker going forward faces there. */
export function along(i: number, u: number, out = { x: 0, z: 0, yaw: 0 }): { x: number; z: number; yaw: number } {
	const r = ROUTES[i];
	const total = routeLength(i);
	let d = ((u % total) + total) % total;
	for (let k = 0; k < r.length; k++) {
		const a = r[k];
		const b = r[(k + 1) % r.length];
		const l = len(a, b);
		if (d <= l || k === r.length - 1) {
			const t = l > 0 ? Math.min(1, d / l) : 0;
			out.x = a[0] + (b[0] - a[0]) * t;
			out.z = a[1] + (b[1] - a[1]) * t;
			out.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
			return out;
		}
		d -= l;
	}
	return out;
}

/** Push a body of radius `r` out of every solid and keep it inside the square; the gate is open. */
export function slide(x: number, z: number, r: number, out = { x: 0, z: 0 }): { x: number; z: number } {
	for (const c of SOLIDS) {
		const dx = x - c.x;
		const dz = z - c.z;
		const d = Math.hypot(dx, dz);
		const min = c.r + r;
		if (d < min && d > 1e-6) {
			x = c.x + (dx / d) * min;
			z = c.z + (dz / d) * min;
		} else if (d <= 1e-6) x = c.x + min;
	}
	const inGate = Math.abs(z) < GATE.half - r;
	x = Math.min(SQUARE.x1 - r, Math.max(inGate ? BEYOND.x : SQUARE.x0 + r, x));
	if (x < SQUARE.x0 + r) z = Math.max(-(GATE.half - r), Math.min(GATE.half - r, z));
	else z = Math.min(SQUARE.z1 - r, Math.max(SQUARE.z0 + r, z));
	out.x = x;
	out.z = z;
	return out;
}

/* ------------------------------------------------------------------ the people */

export type Person = {
	id: number;
	trade: Trade;
	band: Band;
	sex: Sex;
	age: number;
	mode: Mode;
	/** Where they stand, or where a walker starts. */
	x: number;
	z: number;
	yaw: number;
	/** A walker's round (−1 for none), how far along it they start, and which way they go round. */
	route: number;
	u: number;
	dir: 1 | -1;
	/** Metres a second on their round (or round their spot, for a child at play). */
	speed: number;
	/** Which of the town's cloths they wear. */
	cloth: number;
	/** For the face and the gait. */
	seed: number;
};

export type Line = { name: Text; age: number; trade: Work; sex: Sex; /** the one person it means */ target: number };

export type Town = { seed: number; people: Person[]; warrant: Line[] };

/** How many of each trade are in the square. */
export const COUNT: Record<Work, number> = { potter: 3, fisher: 3, smith: 2, weaver: 3, farmer: 4, monk: 2 };
/** Everyone, tradespeople and townsfolk. */
export const PEOPLE = 40;
/** Lines on a warrant. */
export const NAMES = 5;
/** Cloths in the town's palette (`folk.ts` holds the colours). */
export const CLOTHS = 8;

/** Plain commoners' names of the game's own making; none is a person of the chronicle. */
const MEN: Text[] = [
	{ en: 'Dolsoe', ko: '돌쇠' },
	{ en: 'Madangsoe', ko: '마당쇠' },
	{ en: 'Bau', ko: '바우' },
	{ en: 'Deokbo', ko: '덕보' },
	{ en: 'Chilbok', ko: '칠복' },
	{ en: 'Manseok', ko: '만석' },
	{ en: 'Gapdol', ko: '갑돌' },
	{ en: 'Pansoe', ko: '판쇠' },
	{ en: 'Bonggu', ko: '봉구' },
	{ en: 'Samdol', ko: '삼돌' },
	{ en: 'Makdong', ko: '막동' },
	{ en: 'Keundol', ko: '큰돌' }
];
const WOMEN: Text[] = [
	{ en: 'Boksun', ko: '복순' },
	{ en: 'Kkeutsun', ko: '끝순' },
	{ en: 'Eonnyeon', ko: '언년' },
	{ en: 'Gopdan', ko: '곱단' },
	{ en: 'Samwol', ko: '삼월' },
	{ en: 'Okbun', ko: '옥분' },
	{ en: 'Sundeok', ko: '순덕' },
	{ en: 'Jeomsun', ko: '점순' },
	{ en: 'Makrye', ko: '막례' },
	{ en: 'Gannan', ko: '간난' }
];
/** Monks go by the names they took. */
const MONKS: Text[] = [
	{ en: 'Hyegak', ko: '혜각' },
	{ en: 'Doseong', ko: '도성' },
	{ en: 'Jeonggak', ko: '정각' }
];

function shuffle<T>(a: T[], r: () => number): T[] {
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(r() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

const ageIn = (band: Band, r: () => number) => {
	const [lo, hi] = AGES[band];
	return lo + Math.floor(r() * (hi - lo + 1));
};

/** Who stands where: a stall's seller in front of it, facing the lane. */
function stallSpot(s: Stall): { x: number; z: number } {
	return { x: s.x + (s.trade === 'potter' || s.trade === 'smith' ? 0.6 : -0.4), z: s.z + Math.cos(s.yaw) * 1.75 };
}

/**
 * The square for one dusk, laid out from a seed: forty people, and a warrant of five lines, each of
 * which exactly one of them answers. The same seed gives the same square.
 */
export function makeTown(seed: number): Town {
	const r = rng(seed * 7919 + 17);
	const onWarrant = shuffle([...WORK], r).slice(0, NAMES);
	const want = new Map<Work, Band>();
	// the warrant comes for the grown and the old; the children in the square are only ever look-alikes
	for (const t of onWarrant) want.set(t, r() < 0.5 ? 'old' : 'grown');

	type Seed = { trade: Trade; band: Band; sex: Sex };
	const seeds: Seed[] = [];
	const sexOf = (t: Trade): Sex => {
		const pm = t === 'monk' || t === 'smith' || t === 'fisher' ? 1 : t === 'potter' ? 0.8 : t === 'weaver' ? 0.15 : 0.5;
		return r() < pm ? 'm' : 'f';
	};
	for (const t of WORK) {
		const n = COUNT[t];
		const target = want.get(t);
		const bands: Band[] = [];
		if (target) {
			bands.push(target);
			// the first look-alike is the other grown look; the fishers always have their boy
			bands.push(target === 'old' ? 'grown' : 'old');
			if (t === 'fisher') bands.push('child');
			while (bands.length < n) bands.push(r() < 0.35 ? 'child' : target === 'old' ? 'grown' : 'old');
		} else {
			if (t === 'fisher') bands.push('child');
			bands.push('old', 'grown');
			while (bands.length < n) bands.push(r() < 0.2 ? 'child' : r() < 0.5 ? 'old' : 'grown');
		}
		for (const band of bands.slice(0, n)) seeds.push({ trade: t, band, sex: sexOf(t) });
	}
	const folkBands: Band[] = [];
	const nFolk = PEOPLE - seeds.length;
	for (let i = 0; i < nFolk; i++) folkBands.push(i < 6 ? 'child' : i < 13 ? 'old' : 'grown');
	for (const band of folkBands) seeds.push({ trade: 'none', band, sex: r() < 0.5 ? 'm' : 'f' });

	const people: Person[] = seeds.map((s, id) => ({
		id,
		trade: s.trade,
		band: s.band,
		sex: s.sex,
		age: ageIn(s.band, r),
		mode: 'walk',
		x: 0,
		z: 0,
		yaw: 0,
		route: -1,
		u: 0,
		dir: 1,
		speed: 0,
		cloth: Math.floor(r() * CLOTHS),
		seed: 1 + Math.floor(r() * 100000)
	}));

	/* ---- what each is doing, and where */
	const pace = (p: Person) => (p.band === 'child' ? 1.5 + r() * 0.4 : p.band === 'old' ? 0.62 + r() * 0.16 : 1.1 + r() * 0.3);
	const walkers: Person[] = [];
	// each stall has one seller of its trade, never a child; the rest of the trade walk with their wares
	for (const s of STALLS) {
		const can = people.filter((p) => p.trade === s.trade && p.band !== 'child');
		const seller = can[Math.floor(r() * can.length)];
		const at = stallSpot(s);
		Object.assign(seller, { mode: 'stall', x: at.x, z: at.z, yaw: s.yaw });
	}
	// one monk stands before the shrine's tree on his way past (two faiths, one square); the other walks
	const monks = people.filter((p) => p.trade === 'monk');
	const mx = TREE.x - 1.5;
	const mz = TREE.z - 2.6;
	Object.assign(monks[0], { mode: 'stall', x: mx, z: mz, yaw: Math.atan2(TREE.x - mx, TREE.z - mz) });
	for (const p of people) if (p.trade !== 'none' && p.mode !== 'stall') walkers.push(p);

	const folk = shuffle(
		people.filter((p) => p.trade === 'none'),
		r
	);
	const old = folk.filter((p) => p.band === 'old');
	const kids = folk.filter((p) => p.band === 'child');
	const grown = folk.filter((p) => p.band === 'grown');
	// two elders sit by the well and one prays at the cairn; the rest go about slowly or talk
	const rim = [2.3, 3.9];
	old.slice(0, 2).forEach((p, i) => {
		const a = rim[i] + (r() - 0.5) * 0.3;
		// their backs to the well's rim, looking out at the market
		Object.assign(p, { mode: 'sit', x: WELL.x + Math.cos(a) * 2.15, z: WELL.z + Math.sin(a) * 2.15, yaw: Math.atan2(Math.cos(a), Math.sin(a)) });
	});
	Object.assign(old[2], { mode: 'pray', x: CAIRN.x - 1.75, z: CAIRN.z + 0.2, yaw: Math.PI / 2, sex: 'f' });
	// children: three at play round their spots, the rest running the rounds
	kids.slice(0, PLAY.length).forEach((p, i) => {
		const [x, z] = PLAY[i];
		Object.assign(p, { mode: 'play', x, z, u: r() * Math.PI * 2, speed: 1.6 + r() * 0.5, dir: r() < 0.5 ? 1 : -1 });
	});
	// four pairs in talk, grown folk and elders mixed; the rest walk the rounds
	const talkers = shuffle([...grown, ...old.slice(3)], r);
	const pairs = Math.min(4, TALK.length, Math.floor(talkers.length / 2));
	const spots = shuffle([...TALK], r);
	for (let i = 0; i < pairs; i++) {
		const [cx, cz, a] = spots[i];
		const dx = Math.cos(a) * 0.62;
		const dz = Math.sin(a) * 0.62;
		const p = talkers[i * 2];
		const q = talkers[i * 2 + 1];
		Object.assign(p, { mode: 'talk', x: cx - dx, z: cz - dz, yaw: Math.atan2(dx, dz) });
		Object.assign(q, { mode: 'talk', x: cx + dx, z: cz + dz, yaw: Math.atan2(-dx, -dz) });
	}
	for (const p of folk) if (p.mode === 'walk') walkers.push(p);

	// walkers spread round the rounds so no two start on one spot
	const perRoute = ROUTES.map(() => [] as Person[]);
	shuffle(walkers, r).forEach((p, i) => perRoute[i % ROUTES.length].push(p));
	perRoute.forEach((list, ri) => {
		const total = routeLength(ri);
		list.forEach((p, k) => {
			p.route = ri;
			p.u = ((k + 0.25 + r() * 0.5) / list.length) * total;
			p.dir = r() < 0.5 ? 1 : -1;
			p.speed = pace(p);
			const at = along(ri, p.u);
			p.x = at.x;
			p.z = at.z;
			p.yaw = p.dir > 0 ? at.yaw : at.yaw + Math.PI;
		});
	});

	/* ---- the warrant */
	const used = new Set<string>();
	const pickName = (pool: Text[]) => {
		const free = pool.filter((n) => !used.has(n.en));
		const n = free[Math.floor(r() * free.length)];
		used.add(n.en);
		return n;
	};
	const warrant: Line[] = onWarrant.map((t) => {
		const band = want.get(t)!;
		const p = people.find((q) => q.trade === t && q.band === band)!;
		const name = pickName(t === 'monk' ? MONKS : p.sex === 'm' ? MEN : WOMEN);
		return { name, age: p.age, trade: t, sex: p.sex, target: p.id };
	});
	// the warrant reads in the order the souls are due: the eldest first
	warrant.sort((a, b) => b.age - a.age);
	return { seed, people, warrant };
}

/** Does this person answer to this line? Trade, and an age that looks the same. */
export function answers(p: Person, l: Line): boolean {
	return p.trade === l.trade && p.band === bandOf(l.age);
}

/* ------------------------------------------------------------------ the mission */

/** Seconds of light at the start. */
export const LIGHT = 120;
/** A name read over the wrong person burns this much of the warrant, in seconds of light. */
export const BURN = 10;
/** Seconds the rite takes: the warrant opened, the name said three times, the cord. */
export const CALL = 2.4;
/** How near the reaper stands to call someone, in metres. */
export const REACH = 2.5;

export type Mission = {
	time: number;
	wrong: number;
	/** Warrant lines called and following, in the order they were called. */
	following: number[];
	/** Warrant lines through the gate. */
	through: number[];
	/** People a wrong name was read over: they turned away, and cannot be called again. */
	refused: number[];
	over: 'won' | 'lost' | null;
};

export function begin(time = LIGHT): Mission {
	return { time, wrong: 0, following: [], through: [], refused: [], over: null };
}

/** The warrant line this person is, or −1. */
export function lineOf(town: Town, id: number): number {
	return town.warrant.findIndex((l) => l.target === id);
}

/** Lines not yet called. */
export function open(town: Town, m: Mission): number[] {
	const out: number[] = [];
	for (let i = 0; i < town.warrant.length; i++) if (!m.following.includes(i) && !m.through.includes(i)) out.push(i);
	return out;
}

/** Can the rite be read over this person now? */
export function callable(town: Town, m: Mission, id: number): boolean {
	if (m.over || m.refused.includes(id)) return false;
	const line = lineOf(town, id);
	if (line >= 0 && (m.following.includes(line) || m.through.includes(line))) return false;
	return open(town, m).length > 0;
}

/**
 * The name a call over this person would say: the open line of their own trade if there is one
 * (so a look-alike hears the name meant for the other), else the first open line.
 */
export function nameFor(town: Town, m: Mission, id: number): number {
	const left = open(town, m);
	const p = town.people[id];
	return left.find((i) => town.warrant[i].trade === p.trade) ?? left[0] ?? -1;
}

/** The rite is done over someone. Right: they follow. Wrong: the warrant burns and they turn away. */
export function call(town: Town, m: Mission, id: number): { line: number; right: boolean } | null {
	if (!callable(town, m, id)) return null;
	const said = nameFor(town, m, id);
	const line = lineOf(town, id);
	if (line >= 0 && line === said) {
		m.following.push(line);
		return { line, right: true };
	}
	m.wrong++;
	m.refused.push(id);
	m.time = Math.max(0, m.time - BURN);
	if (m.time <= 0) m.over = 'lost';
	return { line: said, right: false };
}

/** A called soul goes through the gate. All of them through is the win. */
export function pass(town: Town, m: Mission, line: number): boolean {
	const i = m.following.indexOf(line);
	if (i < 0 || m.over) return false;
	m.following.splice(i, 1);
	m.through.push(line);
	if (m.through.length === town.warrant.length) m.over = 'won';
	return true;
}

/** The light goes on failing. */
export function tick(m: Mission, dt: number): void {
	if (m.over) return;
	m.time = Math.max(0, m.time - dt);
	if (m.time <= 0) m.over = 'lost';
}

/** What the result card says: seconds of light left, and wrong names read. */
export function tally(m: Mission): { left: number; wrong: number; through: number } {
	return { left: Math.ceil(m.time), wrong: m.wrong, through: m.through.length };
}
