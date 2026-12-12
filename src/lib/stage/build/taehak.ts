import * as THREE from 'three';
import { fbm, noise, smoothstep, distanceToPath, chaikin, type P2, type Bounds } from './geo';
import { at, box, child, cylinder, hall, tower, storeyed, court, ribbon, stoneWall, gateOnWall, roof, pavedCourt, stoneLantern, drumPavilion, type Builder } from './kit';
import { type Ground } from './terrain';
import { lerp, mountainField, pick, startSite, assemble, scatterTrees, scatterCover } from './common';
import { munru, wallBanners, banners, bastions, outwardOf } from './fortress';
import { Folk } from './people';
import type { BuildOptions, SiteBuild, View } from './types';

/*
 * The Tehak (태학, 太學), Goguryeo's Grand Academy, on its walled hillside above Pyongyang.
 *
 * The record gives only the founding: King Sosurim sets up the Taehak in 372 to teach the sons of the
 * nobility (Samguk Sagi). Where it stood and what it looked like are not known. The chronicle's board
 * (/pl_taehak.png) walls it on a wooded hill like a fortress: grey dressed stone, red block towers,
 * dark-tiled red halls.
 *
 * The plan is the Korean Minjok Leadership Academy (민족사관고등학교) at the foot of Deokgo-san in
 * Hoengseong, laid out almost building for building from its survey points, and turned into a
 * Goguryeo academy:
 *   운동장 track and pitch      → the training ground: a yard of packed earth, a dueling square in the middle
 *   다산관 / 충무관 twin halls   → the Hall of Numbers and the Hall of Histories, facing the ground over a stream
 *   덕고관 12-storey dormitory   → the Deokgo Lodge, a six-storey timber tower of rooms
 *   민족교육관 (99-bay hanok)    → the Hall of the Ancestors, three courts of music, letters and rites
 *   체육관 gym                   → the Martial Hall, for sword and hand-fighting
 *   국궁장 사천정 archery range   → the same: a pavilion and targets at 145 m
 *   baseball field by the gate  → a gyeokgu (polo) ground
 *   tennis courts               → sand rings for ssireum
 *   futsal pitch                → a chuk-guk (kickball) yard
 *   golf range                  → the stables of the riding school
 *   teachers' housing           → masters' houses on the slope
 * Everything about the buildings themselves is invented.
 */

const NEAR: Bounds = { minX: -700, maxX: 900, minZ: -800, maxZ: 800 };

/** The training ground: a yard of packed earth, the long axis north–south, the dueling square in its middle. */
const GROUND = { x: 0, z: 0 };

type Pad = { id: string; x: number; z: number; w: number; d: number; y: number };

/** Every level the campus is cut or built up to, after the survey's building points (field at the origin). */
const PADS: Pad[] = [
	{ id: 'ground', x: 0, z: 0, w: 108, d: 196, y: 12 },
	{ id: 'polo', x: 34, z: -176, w: 128, d: 68, y: 6 },
	{ id: 'halls', x: 158, z: 4, w: 54, d: 188, y: 23 },
	{ id: 'ancestors', x: 156, z: 196, w: 96, d: 76, y: 31 },
	{ id: 'lodge', x: 292, z: 172, w: 64, d: 56, y: 42 },
	{ id: 'martial', x: -121, z: 194, w: 76, d: 56, y: 15 },
	{ id: 'archery', x: -95, z: 70, w: 26, d: 22, y: 9 },
	{ id: 'butts', x: -95, z: -75, w: 30, d: 14, y: 6 },
	{ id: 'stables', x: -190, z: 62, w: 56, d: 40, y: 6 },
	{ id: 'ssireum', x: 262, z: 66, w: 70, d: 52, y: 33 },
	{ id: 'kickball', x: 350, z: 236, w: 42, d: 30, y: 46 },
	{ id: 'tongues', x: 226, z: -128, w: 46, d: 34, y: 17 },
	{ id: 'forge', x: 30, z: 250, w: 46, d: 34, y: 25 },
	{ id: 'kitchen', x: 344, z: 132, w: 34, d: 26, y: 40 }
];
const PAD = Object.fromEntries(PADS.map((p) => [p.id, p])) as Record<string, Pad>;

/** The stream that runs north down the valley between the training ground and the twin halls. */
const STREAM: P2[] = chaikin(
	[
		[104, 420],
		[100, 280],
		[92, 160],
		[98, 60],
		[94, -40],
		[86, -130],
		[70, -230],
		[40, -340],
		[-20, -520]
	],
	2,
	false
);

/** The academy's wall, round the ridges of the bowl the campus sits in. */
const WALL: P2[] = chaikin(
	[
		[-300, -250],
		[-60, -300],
		[150, -270],
		[330, -190],
		[420, 20],
		[430, 250],
		[330, 330],
		[120, 330],
		[-80, 300],
		[-250, 250],
		[-310, 60]
	],
	1,
	true
);

const mountains = mountainField([
	// Deokgo-san behind, to the south-east; lower ridges round the other sides; the valley opens north-west
	{ x: 700, z: 700, rx: 1100, rz: 900, h: 300, seed: 1.3 },
	{ x: 1000, z: -300, rx: 800, rz: 1100, h: 220, seed: 2.2 },
	{ x: -300, z: 900, rx: 1000, rz: 600, h: 200, seed: 3.1 },
	{ x: -900, z: 200, rx: 600, rz: 900, h: 150, seed: 4.4 },
	{ x: 300, z: -1100, rx: 900, rz: 500, h: 170, seed: 5.7 },
	{ x: 2400, z: 2000, rx: 2200, rz: 1800, h: 640, seed: 6.2 }
]);

/** The hillside before anything is cut into it: rising to the south-east, falling to the north-west. */
function nat(x: number, z: number): number {
	const slope = 12 + 0.075 * x + 0.055 * z;
	return slope + fbm(x / 160, z / 160, 3) * 2.2 + mountains(x, z) * smoothstep(250, 600, Math.hypot(x - 60, z - 20));
}

/** 0 outside a pad, 1 on it, with a short steep shoulder where retaining walls stand. */
function padK(p: Pad, x: number, z: number, shoulder = 5): number {
	const dx = Math.abs(x - p.x) - p.w / 2;
	const dz = Math.abs(z - p.z) - p.d / 2;
	const out = Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
	return 1 - smoothstep(0, shoulder, out);
}

const streamDist = (x: number, z: number) => distanceToPath(STREAM, x, z);

function height(x: number, z: number): number {
	let y = nat(x, z);
	for (const p of PADS) {
		const k = padK(p, x, z);
		if (k > 0) y = lerp(y, p.y, k);
	}
	const ds = streamDist(x, z);
	if (ds < 16) {
		// the bed follows the valley down; banks of dressed stone near the bridges
		const bed = nat(x, z) * 0.5 + 6 - 2.4;
		y = lerp(Math.min(y, bed), y, smoothstep(3, 16, ds));
	}
	return y;
}

function makeGround(): Ground {
	const color = (x: number, z: number, y: number, slope: number): string => {
		const n = noise(x / 19, z / 19);
		if (streamDist(x, z) < 5) return n > 0 ? '#8d8a76' : '#a09a82';
		const g = PAD.ground;
		if (padK(g, x, z, 0.5) > 0.5) return n > 0.2 ? '#bda983' : '#b29e79';
		if (padK(PAD.polo, x, z, 0.5) > 0.5) return n > 0 ? '#8eae5a' : '#86a654';
		for (const id of ['ssireum', 'kickball', 'butts']) if (padK(PAD[id], x, z, 0.5) > 0.5) return n > 0 ? '#d8c69e' : '#cdbb92';
		if (PADS.some((p) => padK(p, x, z, 0.5) > 0.5)) return n > 0.1 ? '#a8a184' : '#9e977b';
		if (slope > 0.6) return pick(['#77746a', '#857f72', '#6b675e'], (n + 1) / 2);
		if (y > 90) return pick(['#41603a', '#4b6b3f', '#3d5b35', '#557545'], (n + 1) / 2);
		return pick(['#5f8a45', '#6a944b', '#57803f', '#76a052'], (n + 1) / 2);
	};
	const cover = (x: number, z: number, y: number, slope: number): number => {
		if (PADS.some((p) => padK(p, x, z, 8) > 0.02) || streamDist(x, z) < 10 || slope > 0.7) return 0;
		return smoothstep(10, 60, y) * 0.8 + 0.15;
	};
	return { height, color, cover };
}

/* ------------------------------------------------------------------ parts */

/**
 * Dressed-stone faces round a pad, Goguryeo-style courses: a retaining wall where the pad stands
 * proud of the slope, a cut face where it is sunk into it, and a low kerb along the top.
 */
function padWalls(b: Builder, p: Pad): void {
	const seg = 8;
	const edges: [number, number, number, number, number][] = [];
	for (const s of [-1, 1]) {
		for (let t = -p.w / 2 + seg / 2; t < p.w / 2; t += seg) edges.push([p.x + t, p.z + (s * p.d) / 2, 0, s, Math.min(seg, p.w / 2 - t + seg / 2)]);
		for (let t = -p.d / 2 + seg / 2; t < p.d / 2; t += seg) edges.push([p.x + (s * p.w) / 2, p.z + t, Math.PI / 2, s, Math.min(seg, p.d / 2 - t + seg / 2)]);
	}
	for (const [x, z, rot, s, len] of edges) {
		const ox = rot === 0 ? 0 : s * 3;
		const oz = rot === 0 ? s * 3 : 0;
		const out = nat(x + ox * 2, z + oz * 2);
		const low = Math.min(out, p.y) - 1.2;
		const high = Math.max(out, p.y) + 0.45;
		const h = high - low;
		if (h < 1.9) {
			box(b, 'stone', at(x, p.y, z, rot), 0, 0.18, 0, len + 0.05, 0.36, 0.7);
			continue;
		}
		// battered: the wall leans back into the ground it holds, as Goguryeo walls do
		box(b, 'courses', at(x + ox * 0.15, low, z + oz * 0.15, rot), 0, h / 2, 0, len + 0.05, h, 1.6, { bevel: 0.12 });
	}
}

/** A red block tower on the wall (the board's corner keeps): a dressed base, red plastered walls, a dark hip roof. */
function redTower(b: Builder, x: number, y: number, z: number, rot: number, s = 1): number {
	const m = at(x, y, z, rot);
	box(b, 'wallStone', m, 0, 4 * s, 0, 12 * s, 8 * s, 12 * s, { bevel: 0.2 });
	box(b, 'wallRed', m, 0, 8 * s + 3.4 * s, 0, 10 * s, 6.8 * s, 10 * s);
	for (const [dx, dz] of [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	])
		box(b, 'timber', m, dx * 4.9 * s, 8 * s + 3.4 * s, dz * 4.9 * s, 0.5, 6.8 * s, 0.5);
	for (const f of [-1, 1]) for (const k of [-1, 0, 1]) box(b, 'dark', m, k * 2.8 * s, 8 * s + 4.2 * s, f * 5.02 * s, 1.1 * s, 1.5 * s, 0.1);
	box(b, 'timber', m, 0, 8 * s + 6.95 * s, 0, 10.6 * s, 0.4, 10.6 * s);
	roof(b, m, { kind: 'hip', w: 10 * s, d: 10 * s, over: 1.6 * s, y0: 8 * s + 7.1 * s, h: 3.6 * s, chimi: true });
	return 8 * s + 7.1 * s + 3.6 * s;
}

/** Dark grey tiles with a slate-blue cast, between the board's black roofs and the academy's blue glaze. */
const ROOF = { chimi: true, tint: '#4a5866' };
const ROOF_PLAIN = { chimi: false, tint: '#4a5866' };

/**
 * One of the twin halls that face the training ground (after 다산관 and 충무관): a two-storey centre
 * block with a gabled porch and steps down to the yard, a long wing either side. Faces west.
 */
function twinHall(b: Builder, x: number, y: number, z: number): number {
	const m = at(x, y, z, -Math.PI / 2);
	box(b, 'courses', m, 0, 0.9, -1, 76, 1.8, 22, { bevel: 0.2 });
	const mid = tower(
		b,
		child(m, 0, 1.8, 0),
		{ bays: [4.2, 4.6, 5.2, 4.6, 4.2], depth: [4.2, 4.6, 4.2], colH: 5, base: 0.6, front: 'windows', back: 'red', sides: 'red', steps: ['s'] },
		{ bays: [3.8, 4.2, 4.6, 4.2, 3.8], depth: [3.8, 4.2, 3.8], colH: 4.2, front: 'windows', back: 'red', sides: 'red', roof: { ...ROOF, h: 4.6 } }
	);
	// the porch on the axis, gable to the yard
	hall(b, child(m, 0, 1.8, 9.4), { bays: [3.6, 5, 3.6], depth: [3.4], colH: 4.6, base: 0.5, front: 'open', back: 'open', sides: 'open', steps: ['s'], roof: { ...ROOF, kind: 'hipgable', h: 2.6 } });
	for (const s of [-1, 1]) {
		storeyed(
			b,
			child(m, s * 25, 1.8, -1.2),
			{ bays: Array(6).fill(3.8), depth: [3.6, 4, 3.6], colH: 4.4, base: 0.5, front: 'windows', back: 'red', sides: 'red' },
			[{ bays: Array(6).fill(3.6), depth: [3.4, 3.6, 3.4], colH: 3.8, front: 'windows', back: 'red', sides: 'red', roof: ROOF }]
		);
		// a little pavilion roof over each wing's end, as the twin halls have
		hall(b, child(m, s * 37.5, 1.8, 2), { bays: [3.4, 3.4], depth: [3.4, 3.4], colH: 4.4, base: 0.5, front: 'windows', back: 'red', sides: 'red', roof: { ...ROOF, kind: 'hipgable', h: 3 } });
	}
	// the broad stair down from the porch to the hall yard
	for (let i = 0; i < 4; i++) box(b, 'stone', m, 0, 0.2 + i * 0.4, 13.6 + (3 - i) * 0.9, 11 - i * 0.6, 0.4, 0.9);
	return 1.8 + mid.ridge;
}

/** A target board (과녁): white face, a red heart, dark edge, on two legs, leaning back a little. */
export function target(b: Builder, x: number, y: number, z: number, rot: number): void {
	const m = at(x, y, z, rot);
	box(b, 'wood', m, -0.8, 0.9, 0.3, 0.14, 1.8, 0.14);
	box(b, 'wood', m, 0.8, 0.9, 0.3, 0.14, 1.8, 0.14);
	const face = m.clone().multiply(new THREE.Matrix4().makeRotationX(-0.16));
	box(b, 'white', face, 0, 1.75, 0, 2, 2.7, 0.14);
	box(b, 'dark', face, 0, 1.75, -0.02, 2.2, 2.9, 0.1);
	box(b, 'vermilion', face, 0, 1.75, 0.09, 0.66, 0.9, 0.04);
	box(b, 'dark', face, 0, 2.95, 0.09, 2, 0.24, 0.04);
}

/** A straw-wrapped cutting post (짚 기둥) for sword practice. */
export function pell(b: Builder, x: number, y: number, z: number): void {
	cylinder(b, 'wood', at(x, y, z), 0, 0.9, 0, 0.12, 0.14, 1.8, 7);
	cylinder(b, 'thatch', at(x, y, z), 0, 1.15, 0, 0.22, 0.24, 1.1, 8);
}

/** A wooden horse on a frame (목마), for learning to vault into the saddle in armour. */
export function woodenHorse(b: Builder, x: number, y: number, z: number, rot: number): void {
	const m = at(x, y, z, rot);
	for (const [dx, dz] of [
		[-0.9, -0.3],
		[0.9, -0.3],
		[-0.9, 0.3],
		[0.9, 0.3]
	])
		box(b, 'wood', m, dx, 0.6, dz, 0.14, 1.2, 0.14);
	box(b, 'wood', m, 0, 1.3, 0, 2.2, 0.36, 0.5);
	box(b, 'burgundy', m, 0.1, 1.52, 0, 0.7, 0.1, 0.62);
	box(b, 'wood', m, 1.15, 1.6, 0, 0.3, 0.8, 0.26);
}

/** A rack of spears and glaives. */
export function weaponRack(b: Builder, x: number, y: number, z: number, rot: number): void {
	const m = at(x, y, z, rot);
	box(b, 'wood', m, -1.6, 0.6, 0, 0.12, 1.2, 0.12);
	box(b, 'wood', m, 1.6, 0.6, 0, 0.12, 1.2, 0.12);
	box(b, 'wood', m, 0, 1.15, 0, 3.4, 0.1, 0.16);
	for (let i = 0; i < 7; i++) {
		const px = -1.35 + i * 0.45;
		box(b, 'wood', m, px, 1.6, 0.05, 0.05, 3.2, 0.05);
		box(b, 'stone', m, px, 3.28, 0.05, 0.08, 0.3, 0.02);
	}
}

/**
 * The dueling square (비무대): a raised square of pale stone flags in a grid, battered sides, a flight of
 * steps on each side and a tall stone post with a red pennant at every corner. Out of the square is out of the fight.
 */
export function duelSquare(b: Builder, x: number, y: number, z: number): void {
	const side = 30;
	const h = 1.4;
	// the plinth, a little wider at the foot
	box(b, 'courses', at(x, y, z), 0, h / 2 - 0.2, 0, side + 1.6, h + 0.4, side + 1.6, { bevel: 0.1 });
	box(b, 'stone', at(x, y, z), 0, h - 0.06, 0, side + 0.6, 0.16, side + 0.6, { bevel: 0.04 });
	// the flags: a grid of slabs with thin joints between
	const n = 10;
	const cell = side / n;
	for (let i = 0; i < n; i++)
		for (let j = 0; j < n; j++) box(b, 'paving', at(x - side / 2 + (i + 0.5) * cell, y + h, z - side / 2 + (j + 0.5) * cell), 0, 0.06, 0, cell - 0.08, 0.12, cell - 0.08);
	// steps up the middle of each side
	for (const r of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
		const cx = x + Math.sin(r) * (side / 2 + 1.6);
		const cz = z + Math.cos(r) * (side / 2 + 1.6);
		for (let k = 0; k < 3; k++) {
			const out = 1.4 - k * 0.55;
			box(b, 'stone', at(cx + Math.sin(r) * out, y, cz + Math.cos(r) * out, r), 0, (k + 1) * (h / 4) - 0.1, 0, 5, 0.3, 0.6);
		}
	}
	// a post at each corner, capped in bronze, its pennant red
	for (const [dx, dz] of [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	]) {
		const px = x + (dx * side) / 2;
		const pz = z + (dz * side) / 2;
		box(b, 'stone', at(px, y + h, pz), 0, 2.6, 0, 1.1, 5.2, 1.1, { bevel: 0.08 });
		box(b, 'stone', at(px, y + h, pz), 0, 5.35, 0, 1.5, 0.3, 1.5, { bevel: 0.06 });
		cylinder(b, 'gold', at(px, y + h + 5.5, pz), 0, 0.35, 0, 0.32, 0.1, 0.7, 8);
		banners(b, [[px, y + h + 5.5, pz]], 'wallRed', 3);
	}
}

export function buildTaehak(_opts: BuildOptions): SiteBuild {
	const g = makeGround();
	const s = startSite('taehak', g, { near: NEAR, cell: 3, far: 16000, farCell: 90, center: [80, 40], seed: 372 });
	const { b, forest, town, cover, labels, rand } = s;
	const H = g.height;

	for (const p of PADS) padWalls(b, p);

	/* ------------------------------------------------ the stream and its bridges */
	b.push('water', ribbon(STREAM, 4.2, (x, z) => H(x, z) + 0.45));
	for (let k = 0; k < 900; k++) {
		const t = rand();
		const i = Math.min(STREAM.length - 2, Math.floor(t * (STREAM.length - 1)));
		const [x0, z0] = STREAM[i];
		const [x1, z1] = STREAM[i + 1];
		const f = rand();
		const side = (rand() - 0.5) * 12;
		const dx = x1 - x0;
		const dz = z1 - z0;
		const L = Math.hypot(dx, dz) || 1;
		const x = x0 + dx * f - (dz / L) * side;
		const z = z0 + dz * f + (dx / L) * side;
		cover.add('rock', x, H(x, z) - 0.2, z, 0.5 + rand() * 1.2);
	}
	const hallsY = PAD.halls.y;
	for (const bz of [-40, 49]) {
		// stone slab bridges from the ground's terrace to the hall yard, as both halls have one in front
		const x0 = GROUND.x + PAD.ground.w / 2 - 1;
		const x1 = PAD.halls.x - PAD.halls.w / 2 + 1;
		const L = x1 - x0;
		const steps = 10;
		for (let i = 0; i < steps; i++) {
			const t = (i + 0.5) / steps;
			const y = lerp(PAD.ground.y, hallsY, t);
			box(b, 'stone', at(x0 + L * t, y, bz), 0, -0.25, 0, L / steps + 0.05, 0.5, 7);
			for (const sz of [-1, 1]) box(b, 'stone', at(x0 + L * t, y, bz + sz * 3.4), 0, 0.45, 0, L / steps + 0.05, 0.9, 0.35);
		}
		for (const sz of [-1, 1]) {
			const x = (x0 + x1) / 2;
			const by = (PAD.ground.y + hallsY) / 2;
			box(b, 'courses', at(x, H(x, bz) - 1, bz + sz * 2), 0, (by - H(x, bz)) / 2 + 0.5, 0, 2.4, by - H(x, bz) + 1, 2.4);
		}
		stoneLantern(b, x1 + 4, hallsY, bz - 5);
		stoneLantern(b, x1 + 4, hallsY, bz + 5);
	}

	/* ------------------------------------------------ the training ground */
	// no running track: a plain yard of packed earth, cutting posts and wooden horses at its north end,
	// a lance run down the west side, and in the middle the dueling square
	const gy = PAD.ground.y;
	for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) pell(b, GROUND.x - 18 + j * 4, gy, GROUND.z - 72 + i * 4);
	for (let i = 0; i < 4; i++) woodenHorse(b, GROUND.x + 16, gy, GROUND.z - 72 + i * 5, Math.PI / 2);
	for (let i = 0; i < 3; i++) weaponRack(b, GROUND.x - 34, gy, GROUND.z - 60 + i * 8, Math.PI / 2);
	// lance rings on posts down the west side, for riding at full gallop
	const laneX = GROUND.x - 40;
	const lance: P2[] = [
		[laneX - 3, GROUND.z - 86],
		[laneX - 3, GROUND.z + 86]
	];
	b.push('earth', ribbon(lance, 6, () => gy + 0.05));
	for (let i = 0; i < 8; i++) {
		const z = GROUND.z - 70 + i * 20;
		box(b, 'wood', at(laneX, gy, z), 0, 1.4, 0, 0.14, 2.8, 0.14);
		box(b, 'wood', at(laneX, gy, z), -0.4, 2.7, 0, 0.8, 0.08, 0.08);
		cylinder(b, 'gold', at(laneX - 0.8, gy + 2.5, z), 0, 0, 0, 0.12, 0.12, 0.05, 10);
	}
	duelSquare(b, GROUND.x + 2, gy, GROUND.z + 10);
	drumPavilion(b, GROUND.x + 24, gy, GROUND.z + 62);
	labels.push({
		id: 'ground',
		en: 'Training ground',
		ko: '연무장',
		at: [GROUND.x, gy + 14, GROUND.z - 60],
		size: 110,
		status: 'fictional',
		note: 'Where the academy has its track and pitch: a yard of packed earth with cutting posts, wooden horses and a lance run'
	});
	labels.push({
		id: 'duel',
		en: 'The dueling square',
		ko: '비무대',
		at: [GROUND.x + 2, gy + 12, GROUND.z + 10],
		size: 60,
		status: 'fictional',
		note: 'A raised square of stone flags, 30 m a side, with a stone post at each corner: students fight here before the masters, and whoever leaves the square has lost'
	});

	// the commanders' terrace on the east bank, stepped seats under a pavilion (the track's grandstand)
	const stand = { x: GROUND.x + 62, z: GROUND.z + 4 };
	for (let i = 0; i < 6; i++) box(b, 'stone', at(stand.x + i * 1.4, gy + i * 0.5, stand.z), 0, 0.25, 0, 1.4, 0.5 + i * 0.001, 64);
	const jang = hall(b, at(stand.x + 10, gy + 3, stand.z, -Math.PI / 2), { bays: [3.6, 4.4, 3.6], depth: [3.4, 3.4], colH: 4, base: 0.6, front: 'open', back: 'red', sides: 'open', rail: true, roof: ROOF });
	box(b, 'courses', at(stand.x + 10, gy, stand.z), 0, 1.5, 0, 13, 3, 9);
	banners(b, [[stand.x + 4, gy + 3, stand.z - 9], [stand.x + 4, gy + 3, stand.z + 9]], 'wallRed', 7);
	labels.push({ id: 'jangdae', en: 'Commanders’ terrace', ko: '장대', at: [stand.x + 10, gy + 3 + jang.ridge + 5, stand.z], status: 'fictional', note: 'Where the grandstand is: tiered stone seats and the pavilion the drill is called from' });

	/* ------------------------------------------------ the twin halls */
	const numbers = twinHall(b, PAD.halls.x + 4, hallsY, -40);
	twinHall(b, PAD.halls.x + 4, hallsY, 49);
	labels.push({
		id: 'numbers',
		en: 'Hall of Numbers',
		ko: '산학당',
		at: [PAD.halls.x + 4, hallsY + numbers + 5, -40],
		status: 'fictional',
		note: 'Where Dasan Hall stands. Reckoning, the calendar, the stars and medicine; each master keeps his own room and the students go to him'
	});
	labels.push({
		id: 'histories',
		en: 'Hall of Histories',
		ko: '경사당',
		at: [PAD.halls.x + 4, hallsY + numbers + 5, 49],
		status: 'fictional',
		note: 'Where Chungmu Hall stands. The classics and the histories, argued round the table; the book store fills the ground floor'
	});
	// the yard between them and the stream: flags, a lantern line
	pavedCourt(b, PAD.halls.x - 12, 4, 22, 160, hallsY, { axis: 0, lanterns: false, field: 'paving' });
	for (let z = -72; z <= 80; z += 19) stoneLantern(b, PAD.halls.x - 22, hallsY, z);

	/* ------------------------------------------------ the Hall of the Ancestors: three courts (99-bay) */
	const an = PAD.ancestors;
	for (const [k, dx] of [-31, 0, 31].entries()) {
		const cx = an.x + dx;
		court(b, cx, an.z, 30, 60, an.y, { gate: 'n', gateBays: [2.8, 3.4, 2.8], wallH: 2.6, pave: 'gravel' });
		hall(b, at(cx, an.y, an.z + 16, Math.PI), { bays: [3.4, 3.8, 3.4, 3.8, 3.4], depth: [3.2, 3.4, 3.2], colH: 3.8, base: 1, front: 'doors', back: 'red', sides: 'red', steps: ['s'], roof: k === 1 ? ROOF : ROOF_PLAIN });
		for (const sx of [-1, 1]) hall(b, at(cx + sx * 9.5, an.y, an.z - 4, sx * (Math.PI / 2)), { bays: [3.2, 3.2, 3.2, 3.2], depth: [2.8, 2.8], colH: 3.2, base: 0.6, front: 'doors', back: 'red', sides: 'red', roof: ROOF_PLAIN });
	}
	labels.push({
		id: 'ancestors',
		en: 'Hall of the Ancestors',
		ko: '조묘당',
		at: [an.x, an.y + 16, an.z],
		size: 50,
		status: 'fictional',
		note: 'Where the ninety-nine-bay hanok stands: three courts for letters, music (the geomungo is Goguryeo’s own) and the rites of the founder Jumong'
	});

	/* ------------------------------------------------ the Deokgo Lodge: the tower of rooms */
	const lo = PAD.lodge;
	box(b, 'courses', at(lo.x, lo.y, lo.z), 0, 1.6, 0, 40, 3.2, 26, { bevel: 0.2 });
	const lodge = storeyed(
		b,
		at(lo.x, lo.y + 3.2, lo.z, -Math.PI / 2),
		{ bays: Array(7).fill(3.8), depth: [3.6, 4, 3.6], colH: 4, base: 0.6, front: 'windows', back: 'red', sides: 'red', steps: ['s'] },
		[0.94, 0.88, 0.82, 0.76, 0.7].map((k) => ({
			bays: Array(7).fill(3.8 * k),
			depth: [3.6 * k, 4 * k, 3.6 * k],
			colH: 3.4,
			front: 'windows' as const,
			back: 'red' as const,
			sides: 'red' as const,
			roof: { ...ROOF, h: 5 }
		}))
	);
	labels.push({
		id: 'lodge',
		en: 'Deokgo Lodge',
		ko: '덕고관',
		at: [lo.x, lo.y + 3.2 + lodge.ridge + 6, lo.z],
		status: 'fictional',
		note: 'Where the twelve-storey dormitory stands, here six storeys of timber: the students sleep three to a room, the masters on every floor, and the refectory at the top looks at both sunrise and sunset'
	});
	hall(b, at(PAD.kitchen.x, PAD.kitchen.y, PAD.kitchen.z, -Math.PI / 2), { bays: [3.4, 3.4, 3.4, 3.4], depth: [3, 3], colH: 3.2, base: 0.5, front: 'doors', back: 'red', sides: 'red', roof: ROOF_PLAIN });
	town.add(PAD.kitchen.x + 9, PAD.kitchen.y, PAD.kitchen.z + 8, 0, 1, 1, 1);
	// the kickball yard beside the lodge
	const kb = PAD.kickball;
	for (const sx of [-1, 1]) {
		box(b, 'wood', at(kb.x + sx * 17, kb.y, kb.z), 0, 2.4, -1.6, 0.18, 4.8, 0.18);
		box(b, 'wood', at(kb.x + sx * 17, kb.y, kb.z), 0, 2.4, 1.6, 0.18, 4.8, 0.18);
		box(b, 'wallRed', at(kb.x + sx * 17, kb.y, kb.z), 0, 4.6, 0, 0.06, 0.4, 3.2);
	}
	labels.push({ id: 'kickball', en: 'Kickball yard', ko: '축국장', at: [kb.x, kb.y + 8, kb.z], status: 'fictional', note: 'Where the futsal pitch is: chuk-guk, a feather-stuffed ball kept off the ground' });

	/* ------------------------------------------------ the Martial Hall */
	const mh = PAD.martial;
	const martial = hall(b, at(mh.x, mh.y, mh.z + 4, Math.PI), {
		bays: [4.4, 4.6, 4.8, 5, 4.8, 4.6, 4.4],
		depth: [4.4, 5.2, 5.2, 4.4],
		colH: 7,
		base: 1.2,
		tiers: 2,
		front: 'doors',
		back: 'red',
		sides: 'red',
		steps: ['s'],
		roof: ROOF
	});
	banners(b, [[mh.x - 22, mh.y, mh.z - 18], [mh.x + 22, mh.y, mh.z - 18]], 'wallRed', 9);
	labels.push({ id: 'martial', en: 'Martial Hall', ko: '무예당', at: [mh.x, mh.y + martial.ridge + 6, mh.z], status: 'fictional', note: 'Where the gymnasium stands: sword, spear and hand-fighting at dawn, and the whole academy gathered for the king’s days' });

	/* ------------------------------------------------ the archery range (사천정) */
	const ar = PAD.archery;
	const sachun = hall(b, at(ar.x, ar.y, ar.z + 2, Math.PI), { bays: [3.6, 4.2, 3.6], depth: [3.4, 3.4], colH: 3.6, base: 0.9, front: 'open', back: 'red', sides: 'open', rail: true, roof: { ...ROOF, kind: 'hipgable' } });
	for (let i = 0; i < 3; i++) target(b, PAD.butts.x - 7 + i * 7, PAD.butts.y, PAD.butts.z, 0);
	box(b, 'earth', at(PAD.butts.x, PAD.butts.y, PAD.butts.z - 5), 0, 2, 0, 28, 4, 3);
	for (const dx of [-4, 4]) banners(b, [[ar.x + dx, ar.y, ar.z - 8]], 'yellow', 4.2);
	labels.push({
		id: 'archery',
		en: 'Sacheonjeong',
		ko: '사천정',
		at: [ar.x, ar.y + sachun.ridge + 5, ar.z],
		status: 'fictional',
		note: 'The academy’s archery pavilion keeps its name, 思天亭. Three boards at 145 m, the distance Korean archers still shoot'
	});

	/* ------------------------------------------------ the polo ground by the gate */
	const po = PAD.polo;
	for (const sx of [-1, 1]) {
		const x = po.x + sx * (po.w / 2 - 6);
		for (const dz of [-3, 3]) box(b, 'wallRed', at(x, po.y, po.z + dz), 0, 2.2, 0, 0.3, 4.4, 0.3);
		box(b, 'wallRed', at(x, po.y, po.z), 0, 4.3, 0, 0.3, 0.3, 6.3);
	}
	labels.push({ id: 'polo', en: 'Gyeokgu ground', ko: '격구장', at: [po.x, po.y + 9, po.z], status: 'fictional', note: 'Where the ball field by the gate is: mounted polo, played with long sticks, the riding school’s game' });

	/* ------------------------------------------------ the stables */
	const st = PAD.stables;
	for (const dz of [-11, 11]) {
		hall(b, at(st.x, st.y, st.z + dz, dz > 0 ? Math.PI : 0), { bays: Array(8).fill(3.4), depth: [3.2, 2.4], colH: 2.8, base: 0.3, front: 'open', back: 'wall', sides: 'wall', roof: { ...ROOF_PLAIN, tile: 'thatch' } });
	}
	stoneWall(b, [[st.x - 28, st.z - 20], [st.x + 28, st.z - 20], [st.x + 28, st.z + 20], [st.x - 28, st.z + 20]], H, { h: 1.4, t: 0.7, closed: true, step: 3, mat: 'rock', parapet: false, gaps: [{ at: [st.x + 28, st.z], half: 3 }] });
	labels.push({ id: 'stables', en: 'Stables', ko: '마구간', at: [st.x, st.y + 8, st.z], status: 'fictional', note: 'Where the golf range is: the riding school’s horses, for the armoured cavalry the sons will lead' });

	/* ------------------------------------------------ ssireum rings, the hall of tongues, the forge */
	const ss = PAD.ssireum;
	for (let i = 0; i < 3; i++) {
		for (let j = 0; j < 3; j++) {
			const x = ss.x - 22 + i * 22;
			const z = ss.z - 16 + j * 16;
			cylinder(b, 'paving', at(x, ss.y, z), 0, 0.12, 0, 6, 6.2, 0.24, 24);
			cylinder(b, 'stone', at(x, ss.y, z), 0, 0.16, 0, 6.4, 6.4, 0.12, 24);
		}
	}
	labels.push({ id: 'ssireum', en: 'Ssireum rings', ko: '씨름터', at: [ss.x, ss.y + 7, ss.z], status: 'fictional', note: 'Nine sand rings, one for each of the academy’s tennis courts' });
	const tg = PAD.tongues;
	hall(b, at(tg.x, tg.y, tg.z, -Math.PI / 2), { bays: [3.6, 4, 4.4, 4, 3.6], depth: [3.6, 3.8, 3.6], colH: 4.2, base: 1, front: 'windows', back: 'red', sides: 'red', steps: ['s'], roof: ROOF });
	labels.push({ id: 'tongues', en: 'Hall of Tongues', ko: '역어당', at: [tg.x, tg.y + 14, tg.z], status: 'fictional', note: 'Where the English hall stands: the written Chinese of the classics, and the tongues of Tang, Silla and the steppe' });
	const fo = PAD.forge;
	hall(b, at(fo.x, fo.y, fo.z, Math.PI), { bays: [3.6, 3.6, 3.6, 3.6], depth: [3.4, 3.4], colH: 3.6, base: 0.6, front: 'open', back: 'red', sides: 'red', roof: ROOF_PLAIN });
	box(b, 'courses', at(fo.x + 10, fo.y, fo.z - 6), 0, 0.8, 0, 2.4, 1.6, 2.4);
	labels.push({ id: 'forge', en: 'Workshops', ko: '공방', at: [fo.x, fo.y + 12, fo.z], status: 'fictional', note: 'Where the creative hall stands: bows glued, arrows fletched, armour scales laced' });

	/* ------------------------------------------------ masters' houses on the slope */
	for (let k = 0; k < 26; k++) {
		const x = 190 + rand() * 150;
		const z = 250 + rand() * 70;
		if (PADS.some((p) => padK(p, x, z, 10) > 0.01) || streamDist(x, z) < 14) continue;
		town.add(x, H(x, z), z, -Math.PI / 2 + (rand() - 0.5) * 0.3, 9 + rand() * 3, 6 + rand() * 2, 5);
	}
	labels.push({ id: 'masters', en: 'Masters’ houses', ko: '교수 사택', at: [270, H(270, 290) + 14, 290], status: 'fictional', note: 'Where the teachers’ housing is, under the wall' });

	/* ------------------------------------------------ the wall, its red towers and the gate */
	const out = outwardOf(WALL);
	const WALL_H = 7;
	const gateAt = gateOnWall(WALL, [-180, -280], { closed: true, outward: out });
	stoneWall(b, WALL, H, { h: WALL_H, t: 4.5, closed: true, outward: out, gaps: [{ at: gateAt.at, half: 9 }], step: 4 });
	bastions(b, WALL, H, 80, { h: WALL_H, closed: true, outward: out, size: 7, t: 4.5, skip: (x, z) => Math.hypot(x - gateAt.at[0], z - gateAt.at[1]) < 30 });
	wallBanners(b, WALL, H, 'wallRed', 48, { h: WALL_H, closed: true, outward: out, skip: (x, z) => Math.hypot(x - gateAt.at[0], z - gateAt.at[1]) < 20 });
	const corners: P2[] = [
		[420, 20],
		[330, 330],
		[-250, 250],
		[150, -270]
	];
	for (const c of corners) {
		let best = WALL[0];
		for (const p of WALL) if (Math.hypot(p[0] - c[0], p[1] - c[1]) < Math.hypot(best[0] - c[0], best[1] - c[1])) best = p;
		redTower(b, best[0], H(best[0], best[1]) + WALL_H - 1, best[1], Math.atan2(best[0] - 60, best[1] - 20));
	}
	const gy0 = H(gateAt.at[0], gateAt.at[1]) - 0.6;
	const main = munru(b, at(gateAt.at[0], gy0, gateAt.at[1], gateAt.rot), { block: { w: 26, d: 12, h: WALL_H + 2, arch: 4.6 }, storeys: 2, red: true, bays: [3.6, 4.2, 4.6, 4.2, 3.6], depth: [3.4, 3.6, 3.4], colH: 4 });
	labels.push({ id: 'gate', en: 'Gate of the Tehak', ko: '태학문', at: [gateAt.at[0], gy0 + main.ridge + 6, gateAt.at[1]], status: 'fictional', note: 'The board’s red two-storey gate on the wall; the valley road comes up to it from the north-west' });
	labels.push({ id: 'wall', en: 'Academy wall', ko: '태학 성벽', at: [420, H(420, 120) + 20, 120], status: 'fictional', note: 'Dressed grey stone round the rim of the bowl, red block towers at the corners, after the chronicle’s board' });

	/* ------------------------------------------------ roads */
	const roads: P2[][] = [
		// up the valley to the gate, then in along the polo ground to the training ground
		chaikin([[-460, -560], [-330, -420], [gateAt.at[0] - 30, gateAt.at[1] - 40], gateAt.at, [-120, -220], [-40, -150], [-10, -110]], 2, false),
		// along the west of the stream to the bridges, then up past the halls to the ancestors and the lodge
		chaikin([[-10, -110], [70, -110], [124, -96], [140, -86]], 2, false),
		chaikin([[183, -92], [200, -60], [200, 60], [196, 120], [205, 150], [240, 150], [262, 150]], 2, false),
		// round the west of the ground to the archery pavilion, the stables and the martial hall
		chaikin([[-60, -110], [-70, -40], [-75, 60], [-80, 140], [-110, 160]], 2, false),
		chaikin([[-75, 60], [-140, 62], [-160, 62]], 1, false),
		chaikin([[-80, 140], [-20, 180], [10, 230]], 1, false),
		chaikin([[262, 150], [300, 120], [330, 140]], 1, false),
		chaikin([[200, 60], [228, 66]], 1, false),
		chaikin([[200, -60], [210, -110]], 1, false)
	];
	for (const r of roads) b.push('path', ribbon(r, 5, (x, z) => H(x, z) + 0.1));
	// avenue trees along the roads, as the academy's are planted
	for (const r of roads) {
		for (let i = 1; i < r.length - 1; i += 3) {
			const [x0, z0] = r[i - 1];
			const [x1, z1] = r[i + 1];
			const dx = x1 - x0;
			const dz = z1 - z0;
			const L = Math.hypot(dx, dz) || 1;
			for (const side of [-1, 1]) {
				const x = r[i][0] - (dz / L) * side * 5;
				const z = r[i][1] + (dx / L) * side * 5;
				if (PADS.some((p) => padK(p, x, z, 1) > 0.5)) continue;
				forest.add(rand() > 0.5 ? 'zelkova' : 'pine', x, H(x, z), z, 7 + rand() * 3);
			}
		}
	}

	/* ------------------------------------------------ woods and grass */
	const inWall = (x: number, z: number) => distanceToPath(WALL, x, z, true) > 8;
	const clear = (x: number, z: number) => !PADS.some((p) => padK(p, x, z, 10) > 0.01) && streamDist(x, z) > 9 && roads.every((r) => distanceToPath(r, x, z) > 6) && inWall(x, z);
	scatterTrees(forest, g, NEAR, 9000, rand, clear, (r) => (r > 0.4 ? 'pine' : r > 0.06 ? 'broad' : 'maple'), [8, 15]);
	scatterCover(cover, g, { minX: -320, maxX: 440, minZ: -320, maxZ: 340 }, 26000, rand, (x, z) => !PADS.some((p) => padK(p, x, z, 2) > 0.3) && streamDist(x, z) > 4, 1);
	for (const [x, z] of [
		[40, 118],
		[130, -110],
		[240, 110],
		[-150, 140],
		[70, 160]
	] as P2[])
		forest.add('zelkova', x, H(x, z), z, 13);

	/* ------------------------------------------------ people: riders down the lance run, archers, students */
	const folk = new Folk('goguryeo', H, 372);
	folk.walk(['cavalry', 'rider'], lance, 3, { speed: 5, y: () => PAD.ground.y + 0.06 });
	folk.walk(['noble', 'man'], roads[1], 6, { y: (x, z) => H(x, z) + 0.1 });
	folk.row('archer', [ar.x - 5, ar.z - 4], [ar.x + 5, ar.z - 4], 4, Math.PI, { y: ar.y + 0.9 });
	folk.knot(['noble', 'noble', 'official'], PAD.halls.x - 14, -40, 7, 6, { y: hallsY });
	folk.knot(['noble', 'monk', 'noble'], PAD.halls.x - 14, 49, 7, 5, { y: hallsY });
	folk.knot(['guard', 'noble', 'noble'], GROUND.x - 10, GROUND.z - 64, 8, 8, { y: gy });
	folk.knot(['noble', 'noble'], GROUND.x + 2, GROUND.z + 10, 4, 4, { y: gy + 1.4 });
	folk.knot(['noble', 'official', 'noble', 'noble'], GROUND.x + 2, GROUND.z + 34, 10, 5, { y: gy });
	folk.gate(gateAt.at[0], gateAt.at[1], gateAt.rot, { half: 6, out: 8 });

	const hx = PAD.halls.x;
	const views: View[] = [
		{ id: 'board', en: 'Board view', ko: '그림 시점', pos: [-560, 300, 640], target: [80, 20, 20], fov: 36 },
		{ id: 'aerial', en: 'Over the campus', ko: '전경', pos: [-160, 150, -330], target: [110, 20, 60], fov: 46 },
		{ id: 'ground', en: 'Across the ground', ko: '연무장 건너', pos: [-120, gy + 46, 150], target: [hx, hallsY + 4, 10], fov: 46 },
		{ id: 'duel', en: 'The dueling square', ko: '비무대', pos: [GROUND.x - 34, gy + 16, GROUND.z + 52], target: [GROUND.x + 2, gy + 2, GROUND.z + 10], fov: 42 },
		{ id: 'halls', en: 'The twin halls', ko: '두 강당', pos: [hx - 70, hallsY + 9, -96], target: [hx, hallsY + 9, 4], fov: 40 },
		{ id: 'lodge', en: 'Deokgo Lodge', ko: '덕고관', pos: [lo.x - 80, lo.y + 22, lo.z - 50], target: [lo.x, lo.y + 18, lo.z], fov: 42 },
		{ id: 'ancestors', en: 'Hall of the Ancestors', ko: '조묘당', pos: [an.x - 20, an.y + 34, an.z - 80], target: [an.x, an.y + 2, an.z], fov: 42 },
		{ id: 'archery', en: 'The archery range', ko: '사천정', pos: [ar.x + 14, ar.y + 4, ar.z + 16], target: [PAD.butts.x, PAD.butts.y + 2, PAD.butts.z], fov: 30 },
		{ id: 'gate', en: 'The gate', ko: '태학문', pos: [gateAt.at[0] - 90, H(gateAt.at[0] - 90, gateAt.at[1] - 80) + 12, gateAt.at[1] - 80], target: [gateAt.at[0], gy0 + 10, gateAt.at[1]], fov: 42 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [60, 900, 120], target: [60, 0, 20], fov: 46 }
	];

	return assemble({
		...s,
		views,
		center: [60, 20],
		radius: 520,
		haze: '#d6e2e4',
		mist: { height: H, box: { minX: -2000, maxX: 2000, minZ: -2000, maxZ: 2000 }, layers: [{ y: 2, opacity: 0.12 }] },
		wardrobe: { dress: 'goguryeo', x: PAD.halls.x - 16, z: 4, y: hallsY, note: 'Goguryeo dress: the sons of the nobility in their feather caps' },
		life: {
			kingdom: 'goguryeo',
			people: 10,
			walk: roads[0],
			height: (x, z) => H(x, z) + 0.1,
			folk,
			seed: 372
		}
	});
}
