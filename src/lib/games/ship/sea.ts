/**
 * Chunchu's Ship: how the small boat sails, how the patrols see and hunt it, and the errand home.
 * There is no three.js here: `game.ts` draws what this decides, and `sea.test.ts` sails it without a
 * canvas.
 *
 * x is east and z is south, so north is -z and up on the chart. A heading (`yaw`) of 0 looks along
 * +z and a larger yaw turns toward +x: forward is (sin yaw, cos yaw). A turn to the right makes the
 * yaw smaller, as in the chariot's `air.ts`.
 *
 * What the player sees is what is checked: each patrol's cone of sight is a fan of rays, each cut
 * short by land and fog, and the boat is seen only inside the triangles of that fan. `game.ts` draws
 * the same array on the water and on the chart.
 */

export type P = { x: number; z: number };
export type Words = { en: string; ko: string };

/* ------------------------------------------------------------------ the numbers */

/** The wind blows from the north-west toward the south-east, all crossing long. */
export const WIND = {
	/** The heading it blows toward. */
	to: Math.PI / 4
};

export const SAIL = {
	/** Metres a second from the oars alone, and what a full sail adds on the best point of sailing. */
	oar: 2.2,
	full: 10,
	/** Seconds to let the whole sail out, or take it all in. */
	travel: 1.3,
	/** How quickly the speed answers the sail and the wind, per second. */
	answer: 0.55,
	/** Radians a second of turn at full helm under way, and the share of it left with no way on. */
	turn: 0.62,
	still: 0.4,
	/** How quickly the steering oar follows the hand, per second. */
	helm: 3.5,
	/** The water the small boat draws: anything shallower is rock to her. */
	draft: 0.6,
	/** Faster than this onto rock, and a plank goes. */
	hard: 3.2
};

export const SIGHT = {
	/** Half the angle of a patrol's cone. */
	half: 0.55,
	rays: 15,
	/** How far a patrol sees the small boat with her sail taken in, and with all of it out. */
	bare: 150,
	full: 420,
	/** In fog a ship sees no farther than this. */
	blind: 40,
	/** Seconds inside a cone before the lookout is sure. */
	notice: 1.25,
	/** Land higher than this hides what is behind it. */
	wall: 1.5,
	/** Metres between the samples along a ray. */
	step: 5
};

export const HUNT = {
	/** Metres a second: rowing a beat, closing on the great ship, searching, in the burst of a chase, and after it. */
	beat: 4.6,
	closing: 2.4,
	search: 6.5,
	burst: 13.6,
	chase: 9.2,
	/** Seconds the burst of a chase lasts. */
	burstFor: 7,
	/** Radians a second of turn on a beat and in a chase: slower than the small boat. */
	turn: 0.3,
	turnChase: 0.34,
	/** Seconds out of sight before a chase becomes a search, and how long the search goes on. */
	lose: 5.5,
	searchFor: 12,
	/** A ram: how near the bow must come, and the shove it gives, in metres a second. */
	ram: 6.5,
	shove: 9,
	/** Grapples: alongside this near for this long, and the boat is taken. */
	hook: 16,
	hold: 2.2,
	/** The water a warship draws: the reefs the small boat clears are rock to it. */
	draft: 1.5,
	/** Half a warship's length: where its bow is. */
	bow: 11,
	/** The first minute, while the patrols crowd the great ship. */
	crowd: 60
};

export const HULL = {
	planks: 3,
	/** Seconds after a ram or a grounding in which nothing else can take a plank. */
	grace: 2.5
};

/* ------------------------------------------------------------------ the sea */

/** The chart's edge, where the boat is turned back: the open sea to the west, the coast to the east. */
export const EDGE = { x0: -1650, x1: 1700, z0: -1300, z1: 1300 };

/** The great ship, at anchor where the patrols found it. */
export const SHIP: P = { x: -1200, z: 120 };
/** The harbour under Danghang: reach it and the crossing is made. */
export const HARBOUR: P = { x: 1600, z: 150 };
/** The small boat, cast off from the great ship's lee, heading east. */
export const START = { x: SHIP.x + 110, z: SHIP.z + 15, yaw: Math.PI / 2 };

export type Isle = { x: number; z: number; rx: number; rz: number; rot: number; h: number; s: number };

/** Islands: centre, half-axes, turn, height of the hill in metres, and a seed for the coastline. */
export const ISLES: Isle[] = [
	{ x: 620, z: -180, rx: 230, rz: 160, rot: 0.4, h: 78, s: 1.1 }, // Dukmul
	{ x: -760, z: 420, rx: 150, rz: 105, rot: -0.3, h: 46, s: 2.3 },
	{ x: -260, z: -200, rx: 175, rz: 125, rot: 0.8, h: 58, s: 3.7 },
	{ x: 120, z: 380, rx: 120, rz: 165, rot: 0.2, h: 52, s: 4.2 },
	{ x: 60, z: -760, rx: 210, rz: 120, rot: -0.2, h: 62, s: 5.9 },
	{ x: -180, z: 960, rx: 190, rz: 120, rot: 0.5, h: 40, s: 0.4 },
	{ x: 1000, z: 700, rx: 150, rz: 100, rot: 0.3, h: 44, s: 2.9 }, // the fishers' isle
	{ x: -560, z: -40, rx: 26, rz: 20, rot: 0, h: 22, s: 1.7 }, // the Dragon King's rock
	{ x: 330, z: -420, rx: 70, rz: 55, rot: 0, h: 30, s: 6.1 },
	{ x: 1080, z: -620, rx: 120, rz: 80, rot: 0.6, h: 40, s: 3.3 },
	{ x: -1150, z: -700, rx: 140, rz: 90, rot: 0.9, h: 38, s: 4.8 },
	{ x: -1250, z: 800, rx: 120, rz: 90, rot: -0.6, h: 34, s: 5.2 }
];
export const DUKMUL = ISLES[0];
export const ROCK = ISLES[7];
export const FISHERS = ISLES[6];

/** Shoals: flat at a fathom and a half under, deep enough for the small boat and too shallow for a warship, with rocks that break the surface. */
export type Reef = Isle & { rocks: [number, number, number][] };
export const REEFS: Reef[] = [
	{
		x: 380, z: 170, rx: 190, rz: 95, rot: -0.5, h: 30, s: 2.2,
		rocks: [[290, 228, 6], [350, 88, 5], [442, 232, 6], [470, 96, 5], [526, 196, 5], [240, 120, 4]]
	},
	{ x: -20, z: 650, rx: 70, rz: 50, rot: 0.3, h: 14, s: 0.9, rocks: [[-44, 636, 5], [12, 664, 4]] }
];
/** The level of a shoal's flat. */
export const SHOAL = -1.0;

/** Fog banks: where they lie and how wide. */
export const FOGS: { x: number; z: number; r: number }[] = [
	{ x: -680, z: -460, r: 270 },
	{ x: 300, z: 560, r: 210 },
	{ x: 760, z: -640, r: 190 },
	{ x: -330, z: 720, r: 170 },
	{ x: 1080, z: 330, r: 150 }
];

/** Where the coast of Silla runs, x by z: a bay opens at the harbour. */
export const coastX = (z: number): number =>
	1390 + 70 * Math.sin(z / 210 + 0.6) + 40 * Math.sin(z / 90 + 2.1) + 230 * Math.exp(-(((z - HARBOUR.z) / 120) ** 2));

/** The fortress hill north of the bay, and the beacon's hill behind the harbour. */
export const FORT: P = { x: 1760, z: -70 };
export const BEACON: P = { x: 1790, z: 170 };

const SEABED = -9;
const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** One island's ground at a point, or the seabed past its skirt. */
function isleAt(i: Isle, x: number, z: number): number {
	const dx = x - i.x;
	const dz = z - i.z;
	const c = Math.cos(i.rot);
	const s = Math.sin(i.rot);
	const u = (dx * c - dz * s) / i.rx;
	const v = (dx * s + dz * c) / i.rz;
	const d2 = u * u + v * v;
	if (d2 > 2.4) return SEABED;
	const a = Math.atan2(v, u);
	const w = 1 + 0.13 * Math.sin(3 * a + i.s) + 0.07 * Math.sin(5 * a + 2 * i.s) + 0.035 * Math.sin(11 * a + 3 * i.s);
	const d = Math.sqrt(d2) / w;
	if (d >= 1) return SEABED;
	const k = 1 - d * d;
	const rough = k > 0.25 ? i.h * 0.06 * Math.sin(x / 23 + i.s) * Math.sin(z / 19 - i.s) * (k - 0.25) : 0;
	return (i.h - SEABED) * k * k + SEABED + rough;
}

/** The ground (or seabed) at a point, from the shapes themselves: slow, used once to fill the grid. */
export function ground(x: number, z: number): number {
	let e = SEABED;
	for (const i of ISLES) {
		const v = isleAt(i, x, z);
		if (v > e) e = v;
	}
	for (const r of REEFS) {
		const v = isleAt(r, x, z);
		if (v > SEABED) e = Math.max(e, Math.min(v, SHOAL));
		for (const [rx, rz, rr] of r.rocks) {
			const d = Math.hypot(x - rx, z - rz);
			if (d < rr * 2) e = Math.max(e, 1.1 - (d / rr) * 1.6);
		}
	}
	// the coast of Silla: a shelf, a shore, then the hills
	const d = x - coastX(z);
	if (d > -110) {
		let c = d * 0.11;
		if (d > 0) {
			c += 44 * smooth(d / 520) * (0.55 + 0.45 * Math.sin(z / 230 + 1.3)) + 2.4 * Math.sin(x / 41) * Math.sin(z / 37) * smooth(d / 60);
			const fort = Math.hypot(x - FORT.x, z - FORT.z);
			if (fort < 200) c += 26 * (1 - smooth(fort / 200));
			const fire = Math.hypot(x - BEACON.x, z - BEACON.z);
			if (fire < 150) c += 22 * (1 - smooth(fire / 150));
		}
		e = Math.max(e, Math.min(c, 120));
	}
	return e;
}

/* ------------------------------------------------------------------ the grid every check reads */

/** The ground sampled every `cell` metres over the whole chart and the coast behind it. */
export const GRID = { x0: -1750, z0: -1450, x1: 2350, z1: 1450, cell: 5, nx: 0, nz: 0 };
GRID.nx = Math.round((GRID.x1 - GRID.x0) / GRID.cell) + 1;
GRID.nz = Math.round((GRID.z1 - GRID.z0) / GRID.cell) + 1;

let cells: Float32Array | null = null;

/** The ground grid, filled the first time it is asked for (and then kept: the sea never changes). */
export function heights(): Float32Array {
	if (cells) return cells;
	const { nx, nz, x0, z0, cell } = GRID;
	const out = new Float32Array(nx * nz);
	for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) out[j * nx + i] = ground(x0 + i * cell, z0 + j * cell);
	cells = out;
	return out;
}

/** The ground at a point, to the nearest cell: what sight and the hulls feel. */
export function elev(x: number, z: number): number {
	const h = cells ?? heights();
	let i = Math.round((x - GRID.x0) / GRID.cell);
	let j = Math.round((z - GRID.z0) / GRID.cell);
	if (i < 0) i = 0;
	else if (i >= GRID.nx) i = GRID.nx - 1;
	if (j < 0) j = 0;
	else if (j >= GRID.nz) j = GRID.nz - 1;
	return h[j * GRID.nx + i];
}

/** The ground between the cells, smooth: for the meshes and for where a shore slopes. */
export function elevAt(x: number, z: number): number {
	const h = cells ?? heights();
	const fx = Math.min(Math.max((x - GRID.x0) / GRID.cell, 0), GRID.nx - 1.001);
	const fz = Math.min(Math.max((z - GRID.z0) / GRID.cell, 0), GRID.nz - 1.001);
	const i = Math.floor(fx);
	const j = Math.floor(fz);
	const u = fx - i;
	const v = fz - j;
	const a = h[j * GRID.nx + i];
	const b = h[j * GRID.nx + i + 1];
	const c = h[(j + 1) * GRID.nx + i];
	const d = h[(j + 1) * GRID.nx + i + 1];
	return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

/** Which fog bank a point lies in, or -1. */
export function fogAt(x: number, z: number): number {
	for (let i = 0; i < FOGS.length; i++) {
		const f = FOGS[i];
		const dx = x - f.x;
		const dz = z - f.z;
		if (dx * dx + dz * dz < f.r * f.r) return i;
	}
	return -1;
}

/* ------------------------------------------------------------------ places */

export type Place = {
	id: string;
	name: Words;
	/** The journal's line, once it has been reached. */
	note: Words;
	/** What it stands on: the record, a legend or a living custom, or ours. */
	basis: 'record' | 'legend' | 'ours';
	x: number;
	z: number;
	/** How near counts as reached. */
	r: number;
	/** Where a jump sets the boat down, and which way she then heads. */
	arrive: { x: number; z: number; yaw: number };
	tint: string;
};

export const PLACES: Place[] = [
	{
		id: 'ship',
		name: { en: 'The Great Ship', ko: '큰 배' },
		note: {
			en: 'The embassy ship home from Tang. On Gunhae sits on her deck in Chunchu’s high cap and robes, so the patrols will look at him.',
			ko: '당에서 돌아오던 사신의 배. 온군해가 춘추의 높은 관과 옷을 입고 갑판에 앉아, 순라선의 눈을 자신에게 끕니다.'
		},
		basis: 'record',
		x: SHIP.x,
		z: SHIP.z,
		r: 140,
		arrive: { x: START.x, z: START.z, yaw: START.yaw },
		tint: '#2a5fb8'
	},
	{
		id: 'rock',
		name: { en: 'The Dragon King’s Rock', ko: '용왕바위' },
		note: {
			en: 'Fishers tie strips of cloth here and pour wine for the Dragon King, so the sea will give their boats back.',
			ko: '어부들이 천 조각을 매고 용왕께 술을 올려, 바다가 배를 돌려보내 주기를 빕니다.'
		},
		basis: 'legend',
		x: ROCK.x,
		z: ROCK.z + 55,
		r: 75,
		arrive: { x: ROCK.x + 20, z: ROCK.z + 90, yaw: Math.PI / 2 },
		tint: '#0f8c9c'
	},
	{
		id: 'grey',
		name: { en: 'The Grey Bank', ko: '잿빛 안개' },
		note: {
			en: 'Fog lies here most days. A patrol that rows into it is as blind as you are.',
			ko: '이곳엔 거의 날마다 안개가 깔립니다. 안으로 들어온 순라선도 당신만큼 앞을 못 봅니다.'
		},
		basis: 'ours',
		x: FOGS[0].x,
		z: FOGS[0].z,
		r: FOGS[0].r * 0.6,
		arrive: { x: FOGS[0].x, z: FOGS[0].z, yaw: Math.PI / 2 },
		tint: '#7d8a96'
	},
	{
		id: 'wreck',
		name: { en: 'The Old Wreck', ko: '옛 난파선' },
		note: {
			en: 'The ribs of a ship that did not come home. The shoal took her, not the patrols.',
			ko: '돌아오지 못한 배의 뼈대. 순라선이 아니라 여울이 삼켰습니다.'
		},
		basis: 'ours',
		x: -20,
		z: 590,
		r: 70,
		arrive: { x: -20, z: 540, yaw: Math.PI / 2 },
		tint: '#8a6a44'
	},
	{
		id: 'teeth',
		name: { en: 'The Teeth', ko: '이빨여' },
		note: {
			en: 'A shoal with rocks for teeth. The small boat floats over it; a warship would tear her bottom out.',
			ko: '바위가 이빨처럼 솟은 여울. 작은 배는 떠서 넘지만, 전선은 바닥이 찢깁니다.'
		},
		basis: 'ours',
		x: 380,
		z: 160,
		r: 80,
		arrive: { x: 300, z: 160, yaw: Math.PI / 2 },
		tint: '#c98a2e'
	},
	{
		id: 'dukmul',
		name: { en: 'Dukmul Island', ko: '덕물도' },
		note: {
			en: 'A small island off the Han estuary, in the record. Twelve years on, a Silla prince will meet a Tang fleet here.',
			ko: '한강 어귀 앞의 작은 섬으로, 기록에 나옵니다. 열두 해 뒤 신라의 왕자가 이곳에서 당의 함대를 맞습니다.'
		},
		basis: 'record',
		x: 640,
		z: 40,
		r: 90,
		arrive: { x: 600, z: 70, yaw: Math.PI / 2 },
		tint: '#4e8f3a'
	},
	{
		id: 'cove',
		name: { en: 'Fishers’ Cove', ko: '어부들의 포구' },
		note: {
			en: 'Thatch, nets drying on poles, skiffs drawn up on the shingle. Nobody here asks a man in a wet robe who he is.',
			ko: '초가와 장대에 널린 그물, 자갈밭에 끌어올린 거룻배. 젖은 옷의 사내에게 누구냐고 묻는 이가 없습니다.'
		},
		basis: 'ours',
		x: 960,
		z: 580,
		r: 80,
		arrive: { x: 930, z: 540, yaw: Math.PI / 2 },
		tint: '#b5652a'
	},
	{
		id: 'harbour',
		name: { en: 'Danghang', ko: '당항성' },
		note: {
			en: 'Silla’s harbour on the western sea, and its road to Tang. The beacon on the hill is lit for the envoy.',
			ko: '서해에 난 신라의 항구이자 당으로 가는 길. 언덕 위 봉화가 사신을 위해 타오릅니다.'
		},
		basis: 'record',
		x: HARBOUR.x,
		z: HARBOUR.z,
		r: 70,
		arrive: { x: HARBOUR.x - 40, z: HARBOUR.z, yaw: Math.PI / 2 },
		tint: '#c33a1a'
	}
];
export const HOME = PLACES.length - 1;

/* ------------------------------------------------------------------ the patrols' beats */

/** Each loop of open water a patrol rows, waypoint to waypoint. */
export const ROUTES: P[][] = [
	// round the middle isle: across the way east, twice a lap
	[{ x: -470, z: -430 }, { x: -30, z: -430 }, { x: -10, z: 70 }, { x: -470, z: 150 }],
	// the south
	[{ x: -1000, z: 640 }, { x: -430, z: 560 }, { x: -20, z: 820 }, { x: -560, z: 900 }],
	// the north
	[{ x: -800, z: -900 }, { x: 250, z: -1080 }, { x: 700, z: -960 }, { x: -200, z: -1000 }],
	// Dukmul's strait, up and down
	[{ x: 940, z: -380 }, { x: 950, z: 470 }],
	// the mouth of the bay
	[{ x: 1170, z: -120 }, { x: 1270, z: 430 }, { x: 1110, z: 520 }, { x: 1090, z: 20 }]
];

/** The three that crowd the great ship come in from these bearings; the other two are already on their beats. */
const CROWD_FROM: [number, number][] = [
	[0, -1],
	[-0.5, 1],
	[-1, -0.1]
];

/* ------------------------------------------------------------------ state */

export type PatrolState = 'crowd' | 'beat' | 'chase' | 'search';

export type Patrol = {
	x: number;
	z: number;
	yaw: number;
	speed: number;
	state: PatrolState;
	route: number;
	wp: number;
	/** Where it closes on the great ship from, in the first minute. */
	from: P;
	/** 0..1: how sure its lookout is that the small boat is there. */
	alert: number;
	/** Seconds of burst left in a chase. */
	burst: number;
	/** Where the boat was last seen, and seconds since. */
	lastX: number;
	lastZ: number;
	lost: number;
	/** Seconds of searching left. */
	look: number;
	/** 0..1: grappling hooks taking hold. */
	grip: number;
	/** How far it sees now. */
	range: number;
	/** The fan of sight: the end of each ray, x then z. */
	fan: Float32Array;
	/** The small boat is inside the fan this moment. */
	sees: boolean;
};

export type Boat = {
	x: number;
	z: number;
	yaw: number;
	speed: number;
	/** -1..1: the steering oar, right positive. */
	helm: number;
	/** 0..1: how much sail is out. */
	sail: number;
	planks: number;
	/** Seconds in which no plank can be lost. */
	grace: number;
	/** A shove from a ram, in metres a second, dying away. */
	pushX: number;
	pushZ: number;
	/** In a fog bank, which one, or -1. */
	fog: number;
};

/** What one step did, for `game.ts` to show and sound. */
export type Did = {
	/** The first minute is over: the patrols leave the great ship. */
	spread: boolean;
	/** A place reached, by index, or -1. */
	place: number;
	/** A patrol that has just made the boat out and turned to chase, or -1. */
	spotted: number;
	/** A patrol that has just lost her, or -1. */
	lost: number;
	/** A patrol that rammed her, or -1. */
	ram: number;
	/** She struck rock. */
	rock: boolean;
	/** A plank went. */
	plank: boolean;
	/** She is touching ground. */
	aground: boolean;
	/** She came to the chart's edge. */
	edge: boolean;
	/** She slipped into fog, or out of it. */
	fogIn: boolean;
	fogOut: boolean;
};

export type Result = '' | 'won' | 'sunk' | 'taken';

export type Sea = {
	boat: Boat;
	patrols: Patrol[];
	/** Seconds since she cast off. */
	clock: number;
	/** The first minute, then the open sea. */
	phase: 'crowd' | 'open';
	/** Places reached on this crossing. */
	reached: boolean[];
	result: Result;
	/** Any patrol sees her now; any is chasing; the surest lookout; the strongest grapple. */
	seen: boolean;
	hunted: boolean;
	watch: number;
	grip: number;
	/** The pilot's next waypoint, for `pilot`. */
	wp: number;
	did: Did;
};

export type Stick = {
	/** -1..1, right positive. */
	steer: number;
	/** -1..1: take the sail in, or let it out. */
	sail: number;
};

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
/** An angle brought into -π..π. */
export const wrap = (a: number): number => {
	a = (a + Math.PI) % (Math.PI * 2);
	if (a < 0) a += Math.PI * 2;
	return a - Math.PI;
};
/** The shortest turn from heading `a` to heading `b`. */
export const turnTo = (a: number, b: number): number => wrap(b - a);
/** The heading from one point toward another. */
export const toward = (x: number, z: number, tx: number, tz: number): number => Math.atan2(tx - x, tz - z);

export function clearDid(d: Did): void {
	d.spread = d.rock = d.plank = d.aground = d.edge = d.fogIn = d.fogOut = false;
	d.place = d.spotted = d.lost = d.ram = -1;
}

export function makeSea(): Sea {
	heights();
	const patrols: Patrol[] = [];
	const add = (x: number, z: number, yaw: number, state: PatrolState, route: number, wp: number, from: P): void => {
		patrols.push({ x, z, yaw, speed: state === 'crowd' ? HUNT.closing : HUNT.beat, state, route, wp, from, alert: 0, burst: 0, lastX: 0, lastZ: 0, lost: 0, look: 0, grip: 0, range: SIGHT.full, fan: new Float32Array(SIGHT.rays * 2), sees: false });
	};
	CROWD_FROM.forEach(([dx, dz], i) => {
		const l = Math.hypot(dx, dz);
		const x = SHIP.x + (dx / l) * 330;
		const z = SHIP.z + (dz / l) * 330;
		add(x, z, toward(x, z, SHIP.x, SHIP.z), 'crowd', [0, 1, 2][i], 0, { x, z });
	});
	add(ROUTES[3][0].x, ROUTES[3][0].z, toward(ROUTES[3][0].x, ROUTES[3][0].z, ROUTES[3][1].x, ROUTES[3][1].z), 'beat', 3, 1, ROUTES[3][0]);
	add(ROUTES[4][1].x, ROUTES[4][1].z, toward(ROUTES[4][1].x, ROUTES[4][1].z, ROUTES[4][2].x, ROUTES[4][2].z), 'beat', 4, 2, ROUTES[4][1]);
	const sea: Sea = {
		boat: { x: START.x, z: START.z, yaw: START.yaw, speed: SAIL.oar, helm: 0, sail: 0.35, planks: HULL.planks, grace: 0, pushX: 0, pushZ: 0, fog: -1 },
		patrols,
		clock: 0,
		phase: 'crowd',
		reached: PLACES.map((p) => p.id === 'ship'),
		result: '',
		seen: false,
		hunted: false,
		watch: 0,
		grip: 0,
		wp: 0,
		did: { spread: false, place: -1, spotted: -1, lost: -1, ram: -1, rock: false, plank: false, aground: false, edge: false, fogIn: false, fogOut: false }
	};
	for (const p of patrols) fan(sea, p);
	return sea;
}

/* ------------------------------------------------------------------ sailing */

/**
 * How much of a full sail's speed the wind gives on a heading: all of it across the wind, a little
 * less running before it, less still close to it, and a third head to wind. Never nothing.
 */
export function polar(yaw: number): number {
	const c = Math.cos(turnTo(WIND.to, yaw));
	return c >= 0 ? 1 - 0.22 * c * c : 1 - 0.66 * c * c;
}

/** What the boat would make through the water on a heading with so much sail out. */
export const speedFor = (yaw: number, sail: number): number => SAIL.oar + sail * SAIL.full * polar(yaw);

/** How far a patrol sees the boat with so much sail out. */
export const rangeFor = (sail: number): number => SIGHT.bare + (SIGHT.full - SIGHT.bare) * clamp(sail, 0, 1);

/** Which way is uphill under a point, as a unit vector (zero on the flat). */
function uphill(x: number, z: number, out: P): P {
	const gx = elevAt(x + 3, z) - elevAt(x - 3, z);
	const gz = elevAt(x, z + 3) - elevAt(x, z - 3);
	const l = Math.hypot(gx, gz) || 1;
	out.x = gx / l;
	out.z = gz / l;
	return out;
}

const UP: P = { x: 0, z: 0 };

function losePlank(sea: Sea): void {
	const b = sea.boat;
	b.planks -= 1;
	b.grace = HULL.grace;
	sea.did.plank = true;
	if (b.planks <= 0) {
		b.planks = 0;
		sea.result = 'sunk';
	}
}

/** One step of the crossing: the boat, then every patrol, then what came of it. */
export function step(sea: Sea, stick: Stick, dt: number): void {
	const b = sea.boat;
	const d = sea.did;
	if (sea.result !== '') {
		// over: she drifts to a stop with the sail in
		b.sail = Math.max(0, b.sail - dt);
		b.speed *= Math.exp(-dt * 0.8);
		return;
	}
	sea.clock += dt;
	b.grace = Math.max(0, b.grace - dt);

	// the sail, the helm, the way on her
	b.sail = clamp(b.sail + (clamp(stick.sail, -1, 1) * dt) / SAIL.travel, 0, 1);
	b.helm += (clamp(stick.steer, -1, 1) - b.helm) * Math.min(1, dt * SAIL.helm);
	const way = Math.min(1, Math.max(0, b.speed) / 6);
	b.yaw = wrap(b.yaw - b.helm * SAIL.turn * (SAIL.still + (1 - SAIL.still) * way) * dt);
	const want = speedFor(b.yaw, b.sail) * (1 - 0.12 * Math.abs(b.helm));
	b.speed += (want - b.speed) * (1 - Math.exp(-dt * SAIL.answer));

	let nx = b.x + (Math.sin(b.yaw) * b.speed + b.pushX) * dt;
	let nz = b.z + (Math.cos(b.yaw) * b.speed + b.pushZ) * dt;
	const fade = Math.exp(-dt * 2.4);
	b.pushX *= fade;
	b.pushZ *= fade;

	// the chart's edge: turned back toward the middle of the sea
	if (nx < EDGE.x0 || nx > EDGE.x1 || nz < EDGE.z0 || nz > EDGE.z1) {
		nx = clamp(nx, EDGE.x0, EDGE.x1);
		nz = clamp(nz, EDGE.z0, EDGE.z1);
		b.yaw = wrap(b.yaw + clamp(turnTo(b.yaw, toward(nx, nz, 0, 0)), -1, 1) * dt * 1.5);
		d.edge = true;
	}

	// rock: the bow and the middle feel the ground
	const bx = nx + Math.sin(b.yaw) * 2.6;
	const bz = nz + Math.cos(b.yaw) * 2.6;
	if (elev(bx, bz) > -SAIL.draft || elev(nx, nz) > -SAIL.draft) {
		d.aground = true;
		if (b.speed > SAIL.hard && b.grace <= 0) {
			d.rock = true;
			losePlank(sea);
		}
		// she stops, and the swell sets her off the rock, downhill
		uphill(bx, bz, UP);
		nx = b.x - UP.x * 1.5;
		nz = b.z - UP.z * 1.5;
		if (elev(nx, nz) > -SAIL.draft) {
			nx = b.x;
			nz = b.z;
		}
		b.speed = Math.min(b.speed, 0) - 0.4;
		b.pushX = b.pushZ = 0;
	}
	b.x = nx;
	b.z = nz;
	const fog = fogAt(b.x, b.z);
	if (fog !== b.fog) {
		if (fog >= 0 && b.fog < 0) d.fogIn = true;
		if (fog < 0 && b.fog >= 0) d.fogOut = true;
		b.fog = fog;
	}

	// the first minute ends: the great ship is taken, and the patrols go back to their beats
	if (sea.phase === 'crowd' && sea.clock >= HUNT.crowd) {
		sea.phase = 'open';
		d.spread = true;
		for (const p of sea.patrols) {
			if (p.state !== 'crowd') continue;
			p.state = 'beat';
			p.wp = nearestWp(p);
		}
	}

	sea.seen = false;
	sea.hunted = false;
	sea.watch = 0;
	sea.grip = 0;
	sea.patrols.forEach((p, i) => {
		patrolStep(sea, p, i, dt);
		if (p.sees) sea.seen = true;
		if (p.state === 'chase') sea.hunted = true;
		sea.watch = Math.max(sea.watch, p.state === 'chase' ? 1 : p.alert);
		sea.grip = Math.max(sea.grip, p.grip);
	});
	if (sea.result !== '') return;

	PLACES.forEach((pl, i) => {
		if (sea.reached[i]) return;
		if (Math.hypot(b.x - pl.x, b.z - pl.z) < pl.r) {
			sea.reached[i] = true;
			d.place = i;
		}
	});
	if (sea.reached[HOME]) sea.result = 'won';
}

/* ------------------------------------------------------------------ the patrols */

function nearestWp(p: Patrol): number {
	const r = ROUTES[p.route];
	let best = 0;
	let near = Infinity;
	r.forEach((w, i) => {
		const dd = Math.hypot(w.x - p.x, w.z - p.z);
		if (dd < near) {
			near = dd;
			best = i;
		}
	});
	return best;
}

/** Too shallow for a warship along a heading, `far` metres out (three soundings). */
function shoal(x: number, z: number, yaw: number, far: number): boolean {
	const sx = Math.sin(yaw);
	const sz = Math.cos(yaw);
	for (let k = 1; k <= 3; k++) if (elev(x + sx * far * (k / 3), z + sz * far * (k / 3)) > -HUNT.draft - 0.3) return true;
	return false;
}

/** How far a warship could row along a heading before the water shoals, up to `far`. */
function clearFor(x: number, z: number, yaw: number, far: number): number {
	const sx = Math.sin(yaw);
	const sz = Math.cos(yaw);
	for (let t = 8; t <= far; t += 8) if (elev(x + sx * t, z + sz * t) > -HUNT.draft - 0.3) return t;
	return far;
}

/** Draw the patrol's fan: each ray goes out to its range, and stops at land, or at fog past `blind`. */
export function fan(sea: Sea, p: Patrol): void {
	const range = p.state === 'crowd' ? Math.min(rangeFor(sea.boat.sail), Math.max(30, Math.hypot(SHIP.x - p.x, SHIP.z - p.z))) : rangeFor(sea.boat.sail);
	p.range = range;
	const n = SIGHT.rays;
	for (let k = 0; k < n; k++) {
		const a = p.yaw - SIGHT.half + (2 * SIGHT.half * k) / (n - 1);
		const sx = Math.sin(a);
		const sz = Math.cos(a);
		let t = SIGHT.step;
		let end = range;
		for (; t <= range; t += SIGHT.step) {
			const x = p.x + sx * t;
			const z = p.z + sz * t;
			if (elev(x, z) > SIGHT.wall || (t > SIGHT.blind && fogAt(x, z) >= 0)) {
				end = Math.max(0, t - SIGHT.step * 0.5);
				break;
			}
		}
		p.fan[k * 2] = p.x + sx * end;
		p.fan[k * 2 + 1] = p.z + sz * end;
	}
}

/** Is a point inside a patrol's fan: the very triangles drawn on the water. */
export function inFan(p: Patrol, x: number, z: number): boolean {
	const dx = x - p.x;
	const dz = z - p.z;
	const dist = Math.hypot(dx, dz);
	if (dist > p.range + 1 || dist < 0.001) return dist < 0.001;
	const rel = turnTo(p.yaw, Math.atan2(dx, dz));
	if (Math.abs(rel) > SIGHT.half) return false;
	const n = SIGHT.rays;
	let k = Math.floor(((rel + SIGHT.half) / (2 * SIGHT.half)) * (n - 1));
	if (k > n - 2) k = n - 2;
	if (k < 0) k = 0;
	// the point is between rays k and k+1: inside if it is on the patrol's side of the chord between their ends
	const ax = p.fan[k * 2];
	const az = p.fan[k * 2 + 1];
	const bx = p.fan[k * 2 + 2];
	const bz = p.fan[k * 2 + 3];
	const side = (bx - ax) * (z - az) - (bz - az) * (x - ax);
	const home = (bx - ax) * (p.z - az) - (bz - az) * (p.x - ax);
	return side === 0 || side * home > 0;
}

/** Can a patrol see the boat now: in its fan, and not hidden in fog beyond arm's length. */
export function sees(p: Patrol, b: Boat): boolean {
	if (!inFan(p, b.x, b.z)) return false;
	if (b.fog >= 0 && Math.hypot(b.x - p.x, b.z - p.z) > SIGHT.blind) return false;
	return true;
}

function patrolStep(sea: Sea, p: Patrol, i: number, dt: number): void {
	const b = sea.boat;
	const d = sea.did;
	let tx = p.x;
	let tz = p.z;
	let speed = HUNT.beat;
	let rate = HUNT.turn;
	switch (p.state) {
		case 'crowd': {
			// close on the great ship from its bearing, and stop a cable off
			const dx = p.from.x - SHIP.x;
			const dz = p.from.z - SHIP.z;
			const l = Math.hypot(dx, dz) || 1;
			tx = SHIP.x + (dx / l) * 75;
			tz = SHIP.z + (dz / l) * 75;
			const left = Math.hypot(tx - p.x, tz - p.z);
			speed = left < 12 ? 0 : HUNT.closing;
			if (left < 12) {
				tx = SHIP.x;
				tz = SHIP.z;
			}
			break;
		}
		case 'beat': {
			const r = ROUTES[p.route];
			let w = r[p.wp];
			if (Math.hypot(w.x - p.x, w.z - p.z) < 28) {
				p.wp = (p.wp + 1) % r.length;
				w = r[p.wp];
			}
			tx = w.x;
			tz = w.z;
			if (p.alert > 0) {
				// the lookout has half a sight of something: she slows and turns to look
				tx = p.lastX;
				tz = p.lastZ;
				speed = HUNT.beat * 0.6;
			}
			break;
		}
		case 'chase': {
			tx = p.lost > 0 ? p.lastX : b.x + Math.sin(b.yaw) * b.speed * 1.5;
			tz = p.lost > 0 ? p.lastZ : b.z + Math.cos(b.yaw) * b.speed * 1.5;
			speed = p.burst > 0 ? HUNT.burst : HUNT.chase;
			p.burst = Math.max(0, p.burst - dt);
			rate = HUNT.turnChase;
			break;
		}
		case 'search': {
			tx = p.lastX;
			tz = p.lastZ;
			speed = HUNT.search;
			if (Math.hypot(tx - p.x, tz - p.z) < 40) {
				// cast about where she was last seen
				tx = p.x + Math.sin(p.yaw + 0.9) * 50;
				tz = p.z + Math.cos(p.yaw + 0.9) * 50;
				speed = 3;
			}
			p.look -= dt;
			if (p.look <= 0) {
				p.state = 'beat';
				p.wp = nearestWp(p);
				p.alert = 0;
			}
			break;
		}
	}

	// steer, feeling ahead for shoal water
	let want = Math.hypot(tx - p.x, tz - p.z) > 1 ? toward(p.x, p.z, tx, tz) : p.yaw;
	const ahead = 30 + p.speed * 3;
	if (p.speed > 0.5 && shoal(p.x, p.z, p.yaw, ahead)) {
		const l = clearFor(p.x, p.z, p.yaw + 0.7, ahead * 1.5);
		const r = clearFor(p.x, p.z, p.yaw - 0.7, ahead * 1.5);
		want = p.yaw + (l >= r ? 1.2 : -1.2);
	}
	p.yaw = wrap(p.yaw + clamp(turnTo(p.yaw, want), -rate * dt, rate * dt));
	p.speed += (speed - p.speed) * (1 - Math.exp(-dt * 0.7));
	const nx = p.x + Math.sin(p.yaw) * p.speed * dt;
	const nz = p.z + Math.cos(p.yaw) * p.speed * dt;
	if (elev(nx + Math.sin(p.yaw) * HUNT.bow * 0.6, nz + Math.cos(p.yaw) * HUNT.bow * 0.6) > -HUNT.draft) {
		// she would ground: back water and come round
		p.speed = Math.min(p.speed, 0.5);
		p.yaw = wrap(p.yaw + rate * dt * 1.5);
	} else {
		p.x = nx;
		p.z = nz;
	}

	// her lookout
	fan(sea, p);
	p.sees = sees(p, b);
	if (p.sees) {
		p.lastX = b.x;
		p.lastZ = b.z;
		p.lost = 0;
		if (p.state !== 'chase') {
			p.alert += dt / SIGHT.notice;
			if (p.alert >= 1) {
				p.alert = 1;
				p.state = 'chase';
				p.burst = HUNT.burstFor;
				d.spotted = i;
			}
		}
	} else {
		p.lost += dt;
		if (p.state === 'chase') {
			if (p.lost > HUNT.lose) {
				p.state = 'search';
				p.look = HUNT.searchFor;
				d.lost = i;
			}
		} else p.alert = Math.max(0, p.alert - dt * 0.45);
	}

	// a ram, from the bow
	const bowX = p.x + Math.sin(p.yaw) * HUNT.bow;
	const bowZ = p.z + Math.cos(p.yaw) * HUNT.bow;
	if (Math.hypot(b.x - bowX, b.z - bowZ) < HUNT.ram && p.speed > 3 && b.grace <= 0) {
		d.ram = i;
		const ax = b.x - p.x;
		const az = b.z - p.z;
		const l = Math.hypot(ax, az) || 1;
		b.pushX += (Math.sin(p.yaw) * 0.5 + (ax / l) * 0.85) * HUNT.shove;
		b.pushZ += (Math.cos(p.yaw) * 0.5 + (az / l) * 0.85) * HUNT.shove;
		p.speed *= 0.3;
		losePlank(sea);
	}
	// no closer than her side: the small boat is pushed clear of the hull
	const mid = Math.hypot(b.x - p.x, b.z - p.z);
	if (mid < 6) {
		const l = mid || 1;
		b.x = p.x + ((b.x - p.x) / l) * 6;
		b.z = p.z + ((b.z - p.z) / l) * 6;
	}
	// hooks, alongside
	if (mid < HUNT.hook && (p.state === 'chase' || p.alert > 0)) p.grip += dt / HUNT.hold;
	else p.grip = Math.max(0, p.grip - dt * 0.6);
	if (p.grip >= 1 && sea.result === '') {
		p.grip = 1;
		sea.result = 'taken';
	}
}

/* ------------------------------------------------------------------ jumps */

export type JumpRefusal = 'ok' | 'unknown' | 'seen' | 'over';

/** Set the boat down at a place reached on this crossing, unless a patrol has her in sight. */
export function jump(sea: Sea, i: number): JumpRefusal {
	if (sea.result !== '') return 'over';
	if (!sea.reached[i] || i === HOME) return 'unknown';
	if (sea.seen || sea.hunted) return 'seen';
	const a = PLACES[i].arrive;
	const b = sea.boat;
	b.x = a.x;
	b.z = a.z;
	b.yaw = a.yaw;
	b.speed = SAIL.oar;
	b.helm = 0;
	b.pushX = b.pushZ = 0;
	b.fog = fogAt(b.x, b.z);
	for (const p of sea.patrols) {
		fan(sea, p);
		p.sees = sees(p, b);
	}
	return 'ok';
}

/** Put the boat back beside the great ship, for the card after a loss. */
export function setBack(sea: Sea): void {
	const b = sea.boat;
	b.x = START.x;
	b.z = START.z;
	b.yaw = START.yaw;
	b.speed = 0;
	b.helm = 0;
	b.pushX = b.pushZ = 0;
	b.fog = fogAt(b.x, b.z);
}

/* ------------------------------------------------------------------ the pilot */

/** The pilot's line home: round the south of the middle isle, over the Teeth, under Dukmul, into the bay. */
export const LINE: P[] = [
	{ x: -900, z: 150 },
	{ x: -420, z: 165 },
	{ x: 30, z: 150 },
	{ x: 380, z: 150 },
	{ x: 800, z: 110 },
	{ x: 1150, z: 140 },
	{ x: 1450, z: 150 },
	{ x: HARBOUR.x, z: HARBOUR.z }
];

/**
 * A hand that sails by itself, for the tests and `?auto=1`: along the line home with a little sail
 * while a patrol is near and not hunting her, all of it when one is, running from the nearest hunter
 * and bearing off from shoal water.
 */
export function pilot(sea: Sea, stick: Stick): void {
	const b = sea.boat;
	while (sea.wp < LINE.length - 1 && Math.hypot(LINE[sea.wp].x - b.x, LINE[sea.wp].z - b.z) < 50) sea.wp++;
	const w = LINE[sea.wp];
	let vx = w.x - b.x;
	let vz = w.z - b.z;
	const l = Math.hypot(vx, vz) || 1;
	vx /= l;
	vz /= l;
	let near = Infinity;
	let hunter: Patrol | null = null;
	let close = false;
	for (const p of sea.patrols) {
		const dd = Math.hypot(p.x - b.x, p.z - b.z);
		if (p.state === 'chase' && dd < near) {
			near = dd;
			hunter = p;
		}
		if (dd < 520) close = true;
	}
	if (hunter && near < 330) {
		const ax = (b.x - hunter.x) / near;
		const az = (b.z - hunter.z) / near;
		const k = 1.6 * (1 - near / 330) + 0.4;
		vx += ax * k;
		vz += az * k;
	}
	let want = Math.atan2(vx, vz);
	// shoal ahead: bear off to the clearer side
	const look = 20 + b.speed * 2.5;
	for (let t = 8; t <= look; t += 6) {
		if (elev(b.x + Math.sin(want) * t, b.z + Math.cos(want) * t) > -SAIL.draft - 0.2) {
			let best = want;
			for (const off of [0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7]) {
				let ok = true;
				for (let s = 8; s <= look; s += 6) if (elev(b.x + Math.sin(want + off) * s, b.z + Math.cos(want + off) * s) > -SAIL.draft - 0.2) ok = false;
				if (ok) {
					best = want + off;
					break;
				}
			}
			want = best;
			break;
		}
	}
	stick.steer = clamp(-turnTo(b.yaw, want) * 2.2, -1, 1);
	const sail = hunter ? 1 : close ? 0.3 : 1;
	stick.sail = clamp((sail - b.sail) * 4, -1, 1);
}
