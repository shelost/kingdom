import { rng } from '../core/rng';
import type { Text } from '../core/types';
import { GODS, type CourtId, type God } from './gods';
import { SAYINGS } from './sayings';
import { makeNav, type Nav } from './nav';

/**
 * The meeting's rules: the islet, the courts, where the gods stand, and the servants' minds (where each
 * is going, what they do when they get there, how they answer a bow or a wave). No three.js: the game
 * draws what this file decides, and the tests run it with no renderer.
 *
 * Everyone on the islet is a `Person` in `world.people`, the player too. A person with a `mind` is
 * moved by `stepWorld`; a person without one is moved from outside (`move`, `emote`, `greet`): today
 * that is the one at the keyboard, and when the games go online it is every real visitor, fed from the
 * network into the same calls. Nothing here asks which of them is "the player".
 */

const T = (en: string, ko: string): Text => ({ en, ko });
const deg = (d: number) => (d * Math.PI) / 180;

/* ------------------------------------------------------------------ the place */

/** The surface of the pool round the islet (the stage's `threerealms`). */
export const WATER = 4;
/** Nothing walks farther than this from the pavilion, but on the bridge. */
const ISLET_R = 62;
/** The plank bridge to the living bank: along z = 0, its deck's top, and how far from the middle a walker keeps. */
export const BRIDGE = { x0: 44, x1: 324, half: 1.45, deck: 6.43 };
/** Stone lanterns at the pavilion's corners. */
export const LANTERNS: readonly (readonly [number, number])[] = [
	[-12, -12],
	[12, -12],
	[-12, 12],
	[12, 12]
];
const LAMP_R = 0.7;
const GOD_R = 0.55;
const BODY_R = 0.32;

/** The land: the site's own height (the game passes the stage's; a test passes a mound). */
export type Ground = { height(x: number, z: number): number };

/** The pavilion's stone platform and its four flights of steps. */
export function inPavilion(x: number, z: number): boolean {
	const ax = Math.abs(x);
	const az = Math.abs(z);
	return (ax < 6.7 && az < 6.7) || (ax < 2.5 && az < 8.6) || (az < 2.5 && ax < 8.6);
}

export function onBridge(x: number, z: number): boolean {
	return x > BRIDGE.x0 && x < BRIDGE.x1 && Math.abs(z) < BRIDGE.half;
}

/** Dry ground a person may stand on: the islet above the water, or the bridge. */
export function walkable(ground: Ground, x: number, z: number): boolean {
	if (onBridge(x, z)) return true;
	if (inPavilion(x, z)) return false;
	if (x * x + z * z > ISLET_R * ISLET_R) return false;
	return ground.height(x, z) > WATER + 0.45;
}

/** What the feet stand on. */
export function floorAt(ground: Ground, x: number, z: number): number {
	const h = ground.height(x, z);
	return onBridge(x, z) ? Math.max(h, BRIDGE.deck) : h;
}

/* ------------------------------------------------------------------ the courts */

export type Court = {
	id: CourtId;
	name: Text;
	bank: Text;
	servant: Text;
	/** The name over a servant's head. */
	colour: string;
	/** Where their bank is, round the islet (radians: x = r cos, z = r sin). */
	angle: number;
	/** A servant's dress: the Living in colour, the Dead on a black ground, the Flower Field its own. */
	robe: string;
	trim: string;
	legs: string;
	/** The Flower Field's beds are tended by children who died before fifteen. */
	kid: boolean;
};

export const COURTS: Record<CourtId, Court> = {
	living: { id: 'living', name: T('The Living', '이승'), bank: T('The Living’s bank', '이승 쪽 물가'), servant: T('Servant of the Living', '이승의 시종'), colour: '#54dca8', angle: deg(6), robe: '#2c8a68', trim: '#f2c14e', legs: '#e8dfc9', kid: false },
	dead: { id: 'dead', name: T('The Dead', '저승'), bank: T('The Dead’s bank', '저승 쪽 물가'), servant: T('Servant of the Dead', '저승의 시종'), colour: '#d6d9e2', angle: deg(240), robe: '#141418', trim: '#ebe6da', legs: '#26262c', kid: false },
	flower: { id: 'flower', name: T('The Flower Field', '서천꽃밭'), bank: T('The Flower Field’s bank', '꽃밭 쪽 물가'), servant: T('Child of the Flower Field', '꽃밭의 아이'), colour: '#ff9fcb', angle: deg(130), robe: '#e08db3', trim: '#79ae5f', legs: '#f4e8ec', kid: true }
};
export const COURT_IDS: CourtId[] = ['living', 'dead', 'flower'];

/** Where each knot of kin stands: round the islet (degrees) and out from the pavilion (metres). */
const KNOTS: Record<string, { a: number; r: number }> = {
	sea: { a: -56, r: 31 },
	samsin: { a: -33, r: 27 },
	mothers: { a: -11, r: 29 },
	throne: { a: 15, r: 25 },
	habek: { a: 39, r: 27 },
	furies: { a: 62, r: 30 },
	field: { a: 132, r: 27 },
	river: { a: 202, r: 32 },
	reapers: { a: 222, r: 28 },
	rulers: { a: 243, r: 25 },
	road: { a: 266, r: 28 }
};

/** The servants: names of the old kind, which nobody records. Ours. */
export const SERVANTS: { name: Text; court: CourtId; woman: boolean }[] = [
	{ name: T('Dolsoe', '돌쇠'), court: 'living', woman: false },
	{ name: T('Samwol', '삼월이'), court: 'living', woman: true },
	{ name: T('Makdong', '막동이'), court: 'living', woman: false },
	{ name: T('Boksun', '복순이'), court: 'living', woman: true },
	{ name: T('Chilseong', '칠성이'), court: 'dead', woman: false },
	{ name: T('Eonnyeon', '언년이'), court: 'dead', woman: true },
	{ name: T('Sudong', '수동이'), court: 'dead', woman: false },
	{ name: T('Kkeutsun', '끝순이'), court: 'dead', woman: true },
	{ name: T('Kkotbun', '꽃분이'), court: 'flower', woman: true },
	{ name: T('Dallae', '달래'), court: 'flower', woman: true },
	{ name: T('Bonggu', '봉구'), court: 'flower', woman: false },
	{ name: T('Yeoni', '연이'), court: 'flower', woman: true }
];

/* ------------------------------------------------------------------ who is here */

export type Emote = 'bow' | 'sit' | 'hail';
export type Doing = 'walk' | 'stand' | 'chat' | Emote;

/** How long a bow and a wave take, in seconds. */
export const EMOTE_TIME: Record<Emote, number> = { bow: 1.5, hail: 1.6, sit: Infinity };

export type Spot = {
	id: string;
	kind: 'god' | 'seat' | 'knot' | 'steps' | 'bridge';
	x: number;
	z: number;
	/** Which way to face on arrival (a figure's yaw: `atan2(dx, dz)`). */
	face: number;
	god?: string;
	court?: CourtId;
};

type Plan = { x: number; z: number }[];

export type Mind = {
	goal: Spot | null;
	/** Where in the goal to stand (a knot has three places). */
	slot: { x: number; z: number; face: number } | null;
	path: Plan;
	/** What to do once there, in order: [doing, seconds]. */
	then: [Doing, number][];
	answer: { kind: Emote; at: number; x: number; z: number } | null;
	/** Seconds until this one answers anyone again. */
	cool: number;
	/** Seconds until this one says something. */
	say: number;
	/** Seconds without getting nearer the next point, the nearest yet, and how many fresh starts. */
	stuck: number;
	best: number;
	tries: number;
	visited: string[];
};

export type Person = {
	id: string;
	name: Text;
	court: CourtId;
	kid: boolean;
	woman: boolean;
	x: number;
	z: number;
	y: number;
	/** A figure's yaw: it faces +z at 0. */
	yaw: number;
	/** Metres a second this frame. */
	speed: number;
	doing: Doing;
	/** Seconds left of what they are doing. */
	left: number;
	/** The gods this one has greeted, in order, and those greeted after a bow. */
	greeted: string[];
	warm: string[];
	/** The last bow: to which god, if any, and when. */
	bowed: { god: string | null; t: number } | null;
	mind: Mind | null;
};

export type GodSpot = {
	id: string;
	god: God;
	x: number;
	z: number;
	y: number;
	/** Which way they face among their kin, and which way now. */
	home: number;
	yaw: number;
	/** Who they have turned to, until when, and whether they were bowed to first. */
	attend: { who: string; until: number; warm: boolean } | null;
	/** Speaking among their kin now. */
	talking: boolean;
};

export type WorldEvent =
	| { kind: 'emote'; t: number; who: string; emote: Emote; answer: boolean; god: string | null }
	| { kind: 'say'; t: number; who: string; line: Text }
	| { kind: 'greet'; t: number; who: string; god: string; first: boolean; warm: boolean };

export type Place = { id: string; name: Text; x: number; z: number; yaw: number };

export type World = {
	t: number;
	ground: Ground;
	rand: () => number;
	people: Person[];
	gods: GodSpot[];
	spots: Spot[];
	places: Place[];
	/** What happened since the game last read it: emotes, words, greetings. The game empties it. */
	events: WorldEvent[];
	/** Lines said lately, so the same few are not heard twice running. */
	heard: number[];
	/** Who is held by whom: seats and bridge places taken, knot places filled. */
	taken: Map<string, string>;
	kin: Map<string, { members: GodSpot[]; speaker: number; next: number }>;
	/** The ways across the islet, round the pavilion, the lanterns and every knot of gods. */
	nav: Nav;
};

export const REACH = 3.1;
/** How far a bow or a wave is seen and answered. */
export const HEAR = 8;
export const SPEED = { walk: 2.9, run: 7.4, bot: 1.3, hurry: 2.2 };

const polar = (a: number, r: number) => ({ x: Math.cos(deg(a)) * r, z: Math.sin(deg(a)) * r });
/** A figure's yaw to look from (x, z) toward (tx, tz). */
export const yawTo = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/* ------------------------------------------------------------------ laying out the meeting */

/** Each god in their knot of kin: an open arc whose mouth faces the pavilion, everyone turned in. */
export function layGods(ground: Ground): GodSpot[] {
	const out: GodSpot[] = [];
	const kins = [...new Set(GODS.map((g) => g.kin))];
	for (const kin of kins) {
		const members = GODS.filter((g) => g.kin === kin);
		const k = KNOTS[kin];
		const n = members.length;
		const c = polar(k.a, k.r);
		const ring = 0.85 + 0.3 * n;
		const spread = n === 1 ? 0 : n === 2 ? 100 : n === 3 ? 140 : 165;
		// they look at a point a little in from the knot's middle, toward the pavilion
		const f = polar(k.a, k.r - 1.3);
		members.forEach((god, i) => {
			const a = n === 1 ? k.a : k.a + (i / (n - 1) - 0.5) * spread;
			const x = c.x + Math.cos(deg(a)) * ring;
			const z = c.z + Math.sin(deg(a)) * ring;
			const home = yawTo(x, z, f.x, f.z);
			out.push({ id: god.id, god, x, z, y: ground.height(x, z), home, yaw: home, attend: null, talking: false });
		});
	}
	return out;
}

/** Where the servants go: before each god, seats by the water, places to gather, the pavilion's steps, the bridge. */
function laySpots(ground: Ground, gods: GodSpot[]): Spot[] {
	const spots: Spot[] = [];
	for (const g of gods) {
		// in front of the god, toward the mouth of their knot, clear of their kin
		const k = KNOTS[g.god.kin];
		const f = polar(k.a, k.r - 1.3);
		const d = Math.hypot(f.x - g.x, f.z - g.z) || 1;
		let x = g.x + ((f.x - g.x) / d) * 1.7;
		let z = g.z + ((f.z - g.z) / d) * 1.7;
		for (let pass = 0; pass < 3; pass++)
			for (const o of gods) {
				if (o === g) continue;
				const dx = x - o.x;
				const dz = z - o.z;
				const dd = Math.hypot(dx, dz);
				if (dd < 1.05 && dd > 1e-6) {
					x = o.x + (dx / dd) * 1.05;
					z = o.z + (dz / dd) * 1.05;
				}
			}
		spots.push({ id: `god:${g.id}`, kind: 'god', x, z, face: yawTo(x, z, g.x, g.z), god: g.id, court: g.god.court });
	}
	// seats along the water, clear of the bridge and of the gods
	for (let a = 0; a < 360; a += 11) {
		if (Math.abs(wrap(deg(a))) < deg(9)) continue;
		let r = 30;
		while (r < ISLET_R && ground.height(Math.cos(deg(a)) * r, Math.sin(deg(a)) * r) > WATER + 1.1) r += 0.5;
		r -= 1.2;
		const { x, z } = polar(a, r);
		if (!walkable(ground, x, z)) continue;
		if (gods.some((g) => Math.hypot(g.x - x, g.z - z) < 4)) continue;
		spots.push({ id: `seat:${a}`, kind: 'seat', x, z, face: yawTo(0, 0, x, z) });
	}
	// places to stand together, between the gods and the water
	for (const a of [-30, 25, 88, 108, 160, 184, 214, 290, 316]) {
		const { x, z } = polar(a, 40);
		if (walkable(ground, x, z)) spots.push({ id: `knot:${a}`, kind: 'knot', x, z, face: 0 });
	}
	// the foot of each flight of steps, facing up them
	for (const [x, z] of [
		[0, 10],
		[0, -10],
		[10, 0],
		[-10, 0]
	])
		spots.push({ id: `steps:${x},${z}`, kind: 'steps', x, z, face: yawTo(x, z, 0, 0) });
	// along the bridge, looking out over the pool
	for (const [x, z, face] of [
		[92, -0.7, Math.PI],
		[118, 0.7, 0],
		[150, -0.7, Math.PI]
	])
		spots.push({ id: `bridge:${x}`, kind: 'bridge', x, z, face });
	return spots;
}

/** The places the map jumps to. */
function layPlaces(): Place[] {
	const bank = (id: CourtId, a: number) => {
		const { x, z } = polar(a, 37);
		return { id, name: COURTS[id].bank, x, z, yaw: yawTo(x, z, 0, 0) };
	};
	return [{ id: 'pavilion', name: T('The pavilion', '정자'), x: 0, z: 12.5, yaw: Math.PI }, bank('living', 4), bank('dead', 240), bank('flower', 128)];
}

export type WorldOpts = { seed: number; ground: Ground; court: CourtId; servants?: number };

export function makeWorld(o: WorldOpts): World {
	const rand = rng(o.seed);
	const gods = layGods(o.ground);
	const spots = laySpots(o.ground, gods);
	const places = layPlaces();
	const nav = makeNav(
		(x, z) => walkable(o.ground, x, z) && !gods.some((g) => (g.x - x) ** 2 + (g.z - z) ** 2 < 1.1 * 1.1) && !LANTERNS.some(([lx, lz]) => (lx - x) ** 2 + (lz - z) ** 2 < 1.3 * 1.3),
		ISLET_R + 1,
		1
	);
	const w: World = { t: 0, ground: o.ground, rand, people: [], gods, spots, places, events: [], heard: [], taken: new Map(), kin: new Map(), nav };
	for (const g of gods) {
		const k = w.kin.get(g.god.kin);
		if (k) k.members.push(g);
		else w.kin.set(g.god.kin, { members: [g], speaker: 0, next: rand() * 4 });
	}
	// the one at the keyboard, on their own court's bank
	const home = places.find((p) => p.id === o.court)!;
	w.people.push(person('me', { en: 'You', ko: '나' }, o.court, false, home.x, home.z, home.yaw, null, o.ground));
	// the servants, already about their business
	const list = SERVANTS.slice(0, o.servants ?? SERVANTS.length);
	list.forEach((s, i) => {
		const free = spots.filter((sp) => (sp.kind === 'knot' ? knotRoom(w, sp) > 0 : sp.kind !== 'god' && sp.kind !== 'bridge' && !w.taken.has(sp.id)));
		const sp = free[Math.floor(rand() * free.length)];
		const p = person(`s${i}`, s.name, s.court, s.woman, sp.x, sp.z, sp.face, mind(rand), o.ground);
		w.people.push(p);
		arrive(w, p, sp, true);
	});
	return w;
}

function mind(rand: () => number): Mind {
	return { goal: null, slot: null, path: [], then: [], answer: null, cool: 0, say: 6 + rand() * 40, stuck: 0, best: Infinity, tries: 0, visited: [] };
}

function person(id: string, name: Text, court: CourtId, woman: boolean, x: number, z: number, yaw: number, m: Mind | null, ground: Ground): Person {
	return { id, name, court, kid: COURTS[court].kid, woman, x, z, y: floorAt(ground, x, z), yaw, speed: 0, doing: 'stand', left: Infinity, greeted: [], warm: [], bowed: null, mind: m };
}

/* ------------------------------------------------------------------ moving */

/** Step a person by a velocity: round the gods and the lanterns, never onto the water or into the pavilion. */
export function move(w: World, p: Person, vx: number, vz: number, dt: number): void {
	const sp = Math.hypot(vx, vz);
	if (sp < 1e-4 || dt <= 0) {
		p.speed = 0;
		// someone moved from outside stops walking when let go; a servant's mind says when it stops
		if (p.doing === 'walk' && !p.mind) {
			p.doing = 'stand';
			p.left = Infinity;
		}
		return;
	}
	let nx = p.x + vx * dt;
	let nz = p.z + vz * dt;
	// out of anyone standing still: the gods, and the lanterns
	for (const g of w.gods) {
		const dx = nx - g.x;
		const dz = nz - g.z;
		const d2 = dx * dx + dz * dz;
		const r = GOD_R + BODY_R;
		if (d2 < r * r) {
			const d = Math.sqrt(d2) || 1e-3;
			nx = g.x + (dx / d) * r;
			nz = g.z + (dz / d) * r;
		}
	}
	for (const [lx, lz] of LANTERNS) {
		const dx = nx - lx;
		const dz = nz - lz;
		const d2 = dx * dx + dz * dz;
		const r = LAMP_R + BODY_R;
		if (d2 < r * r) {
			const d = Math.sqrt(d2) || 1e-3;
			nx = lx + (dx / d) * r;
			nz = lz + (dz / d) * r;
		}
	}
	if (!walkable(w.ground, nx, nz)) {
		// slide along the edge
		if (walkable(w.ground, nx, p.z)) nz = p.z;
		else if (walkable(w.ground, p.x, nz)) nx = p.x;
		else {
			p.speed = 0;
			return;
		}
	}
	const moved = Math.hypot(nx - p.x, nz - p.z);
	p.x = nx;
	p.z = nz;
	p.y = floorAt(w.ground, nx, nz);
	p.speed = moved / dt;
	// turn toward where they are going, quickly but not at once
	const want = Math.atan2(vx, vz);
	p.yaw += wrap(want - p.yaw) * Math.min(1, dt * 12);
	if (p.doing !== 'walk') {
		p.doing = 'walk';
		p.left = Infinity;
	}
}

/** The way from one point to another across the islet, and along the bridge past the grid's edge. */
export function plan(w: World, ax: number, az: number, bx: number, bz: number): Plan {
	const edge = ISLET_R - 4;
	const aOut = onBridge(ax, az) && ax > edge;
	const bOut = onBridge(bx, bz) && bx > edge;
	if (aOut && bOut) return [{ x: bx, z: bz }];
	if (aOut) return [{ x: edge, z: 0 }, ...w.nav.path(edge, 0, bx, bz)];
	if (bOut) return [...w.nav.path(ax, az, edge, 0), { x: bx, z: bz }];
	return w.nav.path(ax, az, bx, bz);
}

/** A walker's direction toward a point a distance `d` away, turned aside for whoever stands in the way. */
export function steer(w: World, p: Person, vx: number, vz: number, d: number, out: { x: number; z: number }): { x: number; z: number } {
	const avoid = (ox: number, oz: number, range: number) => {
		const ax = ox - p.x;
		const az = oz - p.z;
		const ad = Math.hypot(ax, az);
		if (ad > range || ad < 1e-4 || ad > d + 0.5) return;
		const ahead = (ax * vx + az * vz) / ad;
		if (ahead < 0.3) return;
		// to the side away from them
		const side = ax * vz - az * vx > 0 ? -1 : 1;
		const k = (1 - ad / range) * 1.4 * ahead;
		const px = -vz * side;
		const pz = vx * side;
		vx += px * k;
		vz += pz * k;
	};
	for (const g of w.gods) avoid(g.x, g.z, 1.6);
	for (const q of w.people) if (q !== p) avoid(q.x, q.z, 1.1);
	for (const [lx, lz] of LANTERNS) avoid(lx, lz, 1.7);
	const l = Math.hypot(vx, vz) || 1;
	out.x = vx / l;
	out.z = vz / l;
	return out;
}
const dir = { x: 0, z: 0 };

/* ------------------------------------------------------------------ bows, waves, greetings */

/** The god a greeting (or a bow) from here would reach: the nearest within reach, before them. */
export function greetable(w: World, p: Person, reach = REACH): GodSpot | null {
	let best: GodSpot | null = null;
	let bestD = Infinity;
	const fx = Math.sin(p.yaw);
	const fz = Math.cos(p.yaw);
	for (const g of w.gods) {
		const dx = g.x - p.x;
		const dz = g.z - p.z;
		const d = Math.hypot(dx, dz);
		if (d > reach) continue;
		// before them, or so close it does not matter
		const ahead = (dx * fx + dz * fz) / (d || 1);
		if (ahead < -0.1 && d > 1.4) continue;
		const score = d * (1.6 - ahead);
		if (score < bestD) {
			bestD = score;
			best = g;
		}
	}
	return best;
}

/**
 * Bow, sit or wave. A bow near a god is to that god. Any other bow, wave or sit is to whoever is about,
 * and the free servants near answer in kind; an answer is never answered, and what a servant does as
 * part of a visit (bowing at the steps, sitting by the water) is not addressed to anyone.
 */
export function emote(w: World, p: Person, kind: Emote, how: 'social' | 'answer' | 'routine' = 'social'): void {
	if (kind === 'sit' && p.doing === 'sit') return;
	const answer = how === 'answer';
	const seated = p.doing === 'sit' && kind !== 'sit';
	const god = kind === 'bow' && !answer ? greetable(w, p, REACH + 0.6) : null;
	if (!seated) {
		p.doing = kind;
		p.left = p.mind && kind === 'sit' ? 7 + w.rand() * 6 : EMOTE_TIME[kind];
		p.speed = 0;
	}
	if (kind === 'bow') p.bowed = { god: god?.id ?? null, t: w.t };
	if (god) p.yaw = yawTo(p.x, p.z, god.x, god.z);
	w.events.push({ kind: 'emote', t: w.t, who: p.id, emote: kind, answer, god: god?.id ?? null });
	if (how !== 'social' || god) return;
	// whoever is free and near answers in kind
	for (const q of w.people) {
		const m = q.mind;
		if (q === p || !m || m.answer || m.cool > 0) continue;
		const d = Math.hypot(q.x - p.x, q.z - p.z);
		if (d > (kind === 'sit' ? 5 : HEAR)) continue;
		if (q.doing === 'bow' || q.doing === 'hail') continue;
		if (kind === 'sit' && q.doing === 'sit') continue;
		if (w.rand() > 0.85) continue;
		m.answer = { kind, at: w.t + 0.35 + w.rand() * 0.8, x: p.x, z: p.z };
	}
}

/** Get up from sitting. */
export function rise(p: Person): void {
	if (p.doing === 'sit') {
		p.doing = 'stand';
		p.left = Infinity;
	}
}

/** Greet a god. Kept once given; a bow to them just before makes it warm. */
export function greet(w: World, p: Person, g: GodSpot): { first: boolean; warm: boolean } {
	const first = !p.greeted.includes(g.id);
	const warm = !!p.bowed && p.bowed.god === g.id && w.t - p.bowed.t < 8;
	if (first) {
		p.greeted.push(g.id);
		if (warm) p.warm.push(g.id);
	}
	rise(p);
	p.yaw = yawTo(p.x, p.z, g.x, g.z);
	g.attend = { who: p.id, until: w.t + 8, warm };
	w.events.push({ kind: 'greet', t: w.t, who: p.id, god: g.id, first, warm });
	return { first, warm };
}

export function tally(w: World, p: Person): { greeted: number; total: number; warm: number } {
	return { greeted: p.greeted.length, total: w.gods.length, warm: p.warm.length };
}

/* ------------------------------------------------------------------ the servants' minds */

function choose(w: World, p: Person): Spot | null {
	const r = w.rand();
	const m = p.mind!;
	const free = (s: Spot) => !w.taken.has(s.id) && s.id !== m.goal?.id;
	let pool: Spot[];
	if (r < 0.36) pool = w.spots.filter((s) => s.kind === 'god' && s.court === p.court && !m.visited.includes(s.id));
	else if (r < 0.48) pool = w.spots.filter((s) => s.kind === 'god' && s.court !== p.court);
	else if (r < 0.64) pool = w.spots.filter((s) => s.kind === 'seat' && free(s));
	else if (r < 0.84) pool = w.spots.filter((s) => s.kind === 'knot' && knotRoom(w, s) > 0);
	else if (r < 0.92) pool = w.spots.filter((s) => s.kind === 'steps' && free(s));
	else pool = w.spots.filter((s) => s.kind === 'bridge' && free(s));
	if (!pool.length) pool = w.spots.filter((s) => s.kind === 'knot' && knotRoom(w, s) > 0);
	if (!pool.length) return null;
	// nearer places are likelier, so a servant does not cross the islet every time
	let pick = pool[0];
	let best = Infinity;
	for (const s of pool) {
		const score = Math.hypot(s.x - p.x, s.z - p.z) * (0.4 + w.rand());
		if (score < best) {
			best = score;
			pick = s;
		}
	}
	return pick;
}

function knotRoom(w: World, s: Spot): number {
	let n = 0;
	for (let i = 0; i < 3; i++) if (!w.taken.has(`${s.id}#${i}`)) n++;
	return n;
}

function release(w: World, p: Person): void {
	for (const [k, v] of w.taken) if (v === p.id) w.taken.delete(k);
}

/** Take a spot: hold a seat or a knot's place, and plan the way there. */
function head(w: World, p: Person, s: Spot): void {
	const m = p.mind!;
	release(w, p);
	m.goal = s;
	m.stuck = 0;
	if (s.kind === 'knot') {
		let i = 0;
		while (i < 3 && w.taken.has(`${s.id}#${i}`)) i++;
		w.taken.set(`${s.id}#${i}`, p.id);
		const a = (i / 3) * Math.PI * 2 + 0.4;
		const x = s.x + Math.cos(a) * 1.05;
		const z = s.z + Math.sin(a) * 1.05;
		m.slot = { x, z, face: yawTo(x, z, s.x, s.z) };
	} else {
		if (s.kind !== 'god') w.taken.set(s.id, p.id);
		m.slot = { x: s.x, z: s.z, face: s.face };
	}
	m.path = plan(w, p.x, p.z, m.slot.x, m.slot.z);
	m.stuck = 0;
	m.best = Infinity;
	m.tries = 0;
	p.doing = 'walk';
	p.left = Infinity;
}

/** Arrived: what each kind of place is for. */
function arrive(w: World, p: Person, s: Spot, placed = false): void {
	const m = p.mind!;
	if (placed) {
		head(w, p, s);
		p.x = m.slot!.x;
		p.z = m.slot!.z;
		p.y = floorAt(w.ground, p.x, p.z);
		m.path = [];
	}
	p.yaw = m.slot?.face ?? s.face;
	const r = w.rand();
	m.then =
		s.kind === 'god'
			? [
					['bow', EMOTE_TIME.bow],
					['stand', 2 + r * 3]
				]
			: s.kind === 'seat'
				? [['sit', 10 + r * 14]]
				: s.kind === 'knot'
					? [['chat', 8 + r * 10]]
					: s.kind === 'steps'
						? [
								['bow', EMOTE_TIME.bow],
								['stand', 1.5 + r * 2]
							]
						: [['stand', 5 + r * 6]];
	if (placed && s.kind === 'god') m.then = [['stand', 1 + r * 3]];
	if (s.kind === 'god') {
		m.visited.push(s.id);
		if (m.visited.length > 4) m.visited.shift();
	}
	next(w, p);
}

/** Start the next thing in the list, or choose somewhere new. */
function next(w: World, p: Person): void {
	const m = p.mind!;
	const step = m.then.shift();
	if (!step) {
		const s = choose(w, p);
		if (s) head(w, p, s);
		else {
			p.doing = 'stand';
			p.left = 2;
		}
		return;
	}
	const [doing, time] = step;
	if (doing === 'bow' || doing === 'hail' || doing === 'sit') {
		emote(w, p, doing, 'routine');
		p.left = time;
	} else {
		p.doing = doing;
		p.left = time;
	}
}

function think(w: World, p: Person, dt: number): void {
	const m = p.mind!;
	m.cool -= dt;
	m.say -= dt;
	if (m.say <= 0) {
		m.say = 28 + w.rand() * 40;
		say(w, p);
	}
	// an answer to a bow, a wave or a sit, owed to someone near
	if (m.answer && w.t >= m.answer.at) {
		const a = m.answer;
		m.answer = null;
		m.cool = 4 + w.rand() * 3;
		if (a.kind === 'sit') {
			// sit down here a while, then choose somewhere new
			release(w, p);
			m.goal = null;
			m.slot = null;
			m.path = [];
			m.then = [];
			p.yaw = yawTo(p.x, p.z, a.x, a.z);
			emote(w, p, 'sit', 'answer');
			return;
		}
		// a seated servant answers from where they sit; anyone else turns first, and walks on after
		if (p.doing !== 'sit') p.yaw = yawTo(p.x, p.z, a.x, a.z);
		emote(w, p, a.kind, 'answer');
		return;
	}
	if (p.doing !== 'walk') {
		p.speed = 0;
		p.left -= dt;
		if (p.left <= 0) {
			if (m.goal && m.slot && m.path.length && p.doing !== 'sit' && p.doing !== 'chat') {
				// an answer interrupted the walk: go on
				p.doing = 'walk';
				p.left = Infinity;
				m.best = Infinity;
				m.stuck = 0;
			} else next(w, p);
		}
		return;
	}
	// walking
	const wp = m.path[0];
	if (!wp) {
		if (m.goal) arrive(w, p, m.goal);
		else next(w, p);
		return;
	}
	const dx = wp.x - p.x;
	const dz = wp.z - p.z;
	const d = Math.hypot(dx, dz);
	const last = m.path.length === 1;
	if (d < (last ? 0.25 : 0.9)) {
		m.path.shift();
		m.best = Infinity;
		m.stuck = 0;
		if (!m.path.length && m.goal) arrive(w, p, m.goal);
		return;
	}
	// blocked (someone stands on the spot, or a crowd in the way): find the way again, then give up on it
	if (d < m.best - 0.2) {
		m.best = d;
		m.stuck = 0;
	} else if ((m.stuck += dt) > 3) {
		m.stuck = 0;
		m.best = Infinity;
		if (++m.tries > 2 || !m.slot) {
			release(w, p);
			m.goal = null;
			m.path = [];
			m.then = [];
			p.doing = 'stand';
			p.left = 0.5 + w.rand();
			return;
		}
		m.path = plan(w, p.x, p.z, m.slot.x, m.slot.z);
		return;
	}
	// step round whoever stands in the way
	steer(w, p, dx / d, dz / d, d, dir);
	const speed = last && d < 1.5 ? SPEED.bot * Math.max(0.35, d / 1.5) : SPEED.bot;
	move(w, p, dir.x * speed, dir.z * speed, dt);
	// now and then, passing someone, a wave
	if (m.cool <= 0 && w.rand() < dt * 0.12) {
		for (const q of w.people) {
			if (q === p || Math.hypot(q.x - p.x, q.z - p.z) > 3.5 || q.doing === 'walk') continue;
			m.cool = 8;
			p.yaw = yawTo(p.x, p.z, q.x, q.z);
			emote(w, p, 'hail');
			break;
		}
	}
}

function say(w: World, p: Person): void {
	const pool: number[] = [];
	SAYINGS.forEach((s, i) => {
		if ((!s.court || s.court === p.court) && !w.heard.includes(i)) pool.push(i);
	});
	if (!pool.length) return;
	const i = pool[Math.floor(w.rand() * pool.length)];
	w.heard.push(i);
	if (w.heard.length > 6) w.heard.shift();
	w.events.push({ kind: 'say', t: w.t, who: p.id, line: SAYINGS[i].line });
}

/* ------------------------------------------------------------------ one step of the meeting */

export function stepWorld(w: World, dt: number): void {
	w.t += dt;
	for (const p of w.people) {
		if (p.mind) think(w, p, dt);
		else if (p.doing === 'bow' || p.doing === 'hail') {
			p.left -= dt;
			if (p.left <= 0) {
				p.doing = 'stand';
				p.left = Infinity;
			}
		}
	}
	// nobody stands inside anybody: servants give way, and those moved from outside are never pushed
	const ps = w.people;
	for (let i = 0; i < ps.length; i++)
		for (let j = i + 1; j < ps.length; j++) {
			const a = ps[i];
			const b = ps[j];
			const dx = b.x - a.x;
			const dz = b.z - a.z;
			const d2 = dx * dx + dz * dz;
			const r = BODY_R * 2 * (a.kid || b.kid ? 0.85 : 1);
			if (d2 >= r * r || d2 < 1e-8) continue;
			const d = Math.sqrt(d2);
			const push = r - d;
			const ka = !a.mind ? 0 : !b.mind ? 1 : 0.5;
			nudge(w, a, (-dx / d) * push * ka, (-dz / d) * push * ka);
			nudge(w, b, (dx / d) * push * (1 - ka), (dz / d) * push * (1 - ka));
		}
	// the gods: turn to whoever greeted them, then back to their kin; take turns speaking among kin
	for (const g of w.gods) {
		if (g.attend && w.t > g.attend.until) g.attend = null;
		let want = g.home;
		if (g.attend) {
			const who = w.people.find((p) => p.id === g.attend!.who);
			if (who) want = yawTo(g.x, g.z, who.x, who.z);
		}
		g.yaw += wrap(want - g.yaw) * Math.min(1, dt * 3);
	}
	for (const k of w.kin.values()) {
		if (w.t >= k.next) {
			k.speaker = Math.floor(w.rand() * k.members.length);
			k.next = w.t + 3 + w.rand() * 5;
		}
		for (let i = 0; i < k.members.length; i++) {
			const g = k.members[i];
			g.talking = !g.attend && k.members.length > 1 && i === k.speaker;
		}
	}
}

/** Given way to someone: a small push, never into a god, a lantern or the water. */
function nudge(w: World, p: Person, dx: number, dz: number): void {
	if (dx === 0 && dz === 0) return;
	const nx = p.x + dx;
	const nz = p.z + dz;
	if (!walkable(w.ground, nx, nz)) return;
	const rg = GOD_R + BODY_R;
	for (const g of w.gods) if ((g.x - nx) ** 2 + (g.z - nz) ** 2 < rg * rg) return;
	const rl = LAMP_R + BODY_R;
	for (const [lx, lz] of LANTERNS) if ((lx - nx) ** 2 + (lz - nz) ** 2 < rl * rl) return;
	p.x = nx;
	p.z = nz;
	p.y = floorAt(w.ground, nx, nz);
}

/** Jump a person to a named place. */
export function jump(w: World, p: Person, place: Place): void {
	p.x = place.x;
	p.z = place.z;
	p.y = floorAt(w.ground, p.x, p.z);
	p.yaw = place.yaw;
	p.speed = 0;
	rise(p);
	p.doing = 'stand';
	p.left = Infinity;
}

/* ------------------------------------------------------------------ a visitor who greets everyone */

export type PilotMove = { vx: number; vz: number; act: 'bow' | 'greet' | null; god: GodSpot | null };

/**
 * Walks to each god not yet greeted, nearest first, bows, waits out the bow and greets: the tests'
 * visitor and the game's `?auto=1`. It only answers with a velocity and a deed, which the caller
 * feeds to `move`, `emote` and `greet` like any other input.
 */
export function makePilot(): (w: World, p: Person) => PilotMove {
	let target: GodSpot | null = null;
	let path: Plan = [];
	let bowed = -1;
	let stuck = 0;
	let last = { x: 0, z: 0 };
	const out: PilotMove = { vx: 0, vz: 0, act: null, god: null };
	const still = (act: PilotMove['act'] = null) => {
		out.vx = 0;
		out.vz = 0;
		out.act = act;
		out.god = target;
		return out;
	};
	return (w, p) => {
		if (!target || p.greeted.includes(target.id)) {
			target = null;
			let best = Infinity;
			for (const g of w.gods) {
				if (p.greeted.includes(g.id)) continue;
				const d = Math.hypot(g.x - p.x, g.z - p.z);
				if (d < best) {
					best = d;
					target = g;
				}
			}
			if (!target) return still();
			const s = w.spots.find((x) => x.id === `god:${target!.id}`)!;
			path = plan(w, p.x, p.z, s.x, s.z);
			bowed = -1;
		}
		const wp = path[0];
		if (wp) {
			const dx = wp.x - p.x;
			const dz = wp.z - p.z;
			const d = Math.hypot(dx, dz);
			if (d < (path.length === 1 ? 0.3 : 0.9)) {
				path.shift();
				return still();
			}
			// held up by a crowd: find the way again
			if (Math.hypot(p.x - last.x, p.z - last.z) < 0.01) stuck++;
			else stuck = 0;
			last = { x: p.x, z: p.z };
			if (stuck > 90) {
				stuck = 0;
				const s = w.spots.find((x) => x.id === `god:${target!.id}`)!;
				path = plan(w, p.x, p.z, s.x, s.z);
			}
			steer(w, p, dx / d, dz / d, d, dir);
			out.vx = dir.x * SPEED.walk;
			out.vz = dir.z * SPEED.walk;
			out.act = null;
			out.god = target;
			return out;
		}
		// there: face them, bow, wait for the bow to end, greet
		p.yaw = yawTo(p.x, p.z, target.x, target.z);
		if (bowed < 0) {
			bowed = w.t;
			return still('bow');
		}
		if (w.t - bowed < EMOTE_TIME.bow + 0.1) return still();
		return still('greet');
	};
}
