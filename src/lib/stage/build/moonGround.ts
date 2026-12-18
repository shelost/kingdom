import planJson from '../data/wolseong.json';
import { COURTS, KITCHEN, POND, grounds, type Plot } from '../../walk/layout';
import { Region, fbm, noise, smoothstep, distanceToPath, chaikin, nearestOnPath, blob, boundsOf, type P2, type Bounds } from './geo';
import { bump, type Ground } from './terrain';
import { lerp, mountainField, pick } from './common';

/**
 * The ground of Wolseong: one land for the stage's diorama and for the walk. The crescent rampart,
 * its gates, the pit moats and the later stone moat, the Southern Stream, Wolji and its islands, the
 * tombs and the hills round the basin all come from the survey; the courts inside the crescent are
 * levelled where the shared layout puts them. Nothing here draws: it is the shape and the colour.
 */

export type Tomb = { name: string | null; at: P2; rx: number; rz: number; angle: number; outline: P2[] };
export type WolseongPlan = {
	interior: P2[];
	crest: P2[];
	zones: P2[][];
	moats: P2[][];
	stoneMoat: P2[];
	wolji: { outer: P2[]; islands: P2[][]; largeIsland: { at: P2; area: number } };
	donggung: P2[];
	gyerim: P2[];
	cheomseongdae: P2;
	woljeonggyo: { at: P2; length: number; width: number; angle: number };
	namcheon: P2[];
	hwangnyongsa: { site: P2[]; at: P2 };
	bunhwangsa: P2;
	tombs: Tomb[];
};

export const plan = planJson as unknown as WolseongPlan;

/* ------------------------------------------------------------------ levels (metres) */

export const INNER = 6.5;
export const CREST = 11;
export const RIVER_BED = -3.5;
export const RIVER_WATER = -2.2;
export const MOAT_WATER = -0.9;
export const STONE_MOAT_WATER = -1;
export const POND_BED = -2.8;
export const POND_WATER = -1.3;
export const DECK = 3.4;
/** The year the pond and the stone moat take over from the meadow and the pit moats. */
export const POND_YEAR = 680;
/** Court floors inside the crescent. */
export const COURT_Y = INNER + 0.12;
/** Half the width of the stream's water sheet: past the waterline, so the sheet runs in under both banks. */
export const RIVER_HALF = 28;

/* ------------------------------------------------------------------ fixed plan pieces */

export const crest = new Region(plan.crest);
export const interior = new Region(plan.interior);
export const river = plan.namcheon;
const riverBox = boundsOf(river);
export const moats = plan.moats.map((m) => new Region(m));
export const stoneMoat = new Region(plan.stoneMoat);
export const wolji = new Region(plan.wolji.outer);
const largeIsland = blob(plan.wolji.largeIsland.at[0], plan.wolji.largeIsland.at[1], Math.sqrt(plan.wolji.largeIsland.area / Math.PI), 77, 16, 0.28);
export const islands = [...plan.wolji.islands, largeIsland].map((p) => new Region(p));
export const donggung = new Region(plan.donggung);
export const gyerim = new Region(plan.gyerim);
export const tombs = plan.tombs.map((t) => {
	const r = Math.max(t.rx, t.rz);
	const dia = 2 * Math.min(t.rx, t.rz);
	return { ...t, r, h: Math.min(23, Math.max(2.2, dia * 0.27)) };
});
const crestRing: P2[] = [...plan.crest, plan.crest[0]];

export const bridge = (() => {
	const w = plan.woljeonggyo;
	const u: P2 = [Math.cos(w.angle), Math.sin(w.angle)];
	const half = w.length / 2;
	const north: P2 = [w.at[0] + u[0] * half, w.at[1] + u[1] * half];
	const south: P2 = [w.at[0] - u[0] * half, w.at[1] - u[1] * half];
	return { at: w.at, u, half, north, south, angle: w.angle };
})();

/** Where the rampart is cut for a gate. West and east are excavated gate sites; the river gate is placed. */
export const GATES: { id: 'west' | 'south' | 'east'; at: P2; yaw: number }[] = (
	[
		['west', -445, 128],
		['south', bridge.north[0], bridge.north[1]],
		['east', 300, -200]
	] as const
).map(([id, x, z]) => {
	const n = nearestOnPath(crestRing, x, z);
	// face outward: the side of the wall line away from the middle of the crescent
	let yaw = Math.atan2(Math.cos(n.angle + Math.PI / 2), Math.sin(n.angle + Math.PI / 2));
	const ox = Math.sin(yaw);
	const oz = Math.cos(yaw);
	if (crest.signed(n.p[0] + ox * 6, n.p[1] + oz * 6) > 0) yaw += Math.PI;
	return { id, at: n.p, yaw };
});

export const mountains = mountainField([
	{ x: 700, z: 4300, rx: 2300, rz: 3100, h: 430, seed: 1.3 },
	{ x: -3400, z: 300, rx: 1100, rz: 1300, h: 360, seed: 2.7 },
	{ x: -300, z: -3700, rx: 900, rz: 700, h: 150, seed: 4.1 },
	{ x: 3500, z: -500, rx: 1200, rz: 1500, h: 250, seed: 5.9 },
	{ x: 8200, z: 1400, rx: 3200, rz: 4200, h: 720, seed: 7.2 },
	{ x: -7600, z: -1200, rx: 2600, rz: 3600, h: 560, seed: 8.8 },
	{ x: 1200, z: -7400, rx: 4200, rz: 2200, h: 420, seed: 9.4 }
]);

/** The ground walked at close range: the crescent, its moats, the grove, the tower, Wolji and the stream below. */
export const CORE: Bounds = { minX: -700, maxX: 700, minZ: -560, maxZ: 520 };
/** Metres between the core's ground posts. */
export const CORE_CELL = 2.5;
/** The country round it: the wards, the temples, the tombs, the near hills. */
export const NEAR: Bounds = { minX: -1400, maxX: 1400, minZ: -1300, maxZ: 950 };
/** Metres between the country's ground posts. */
export const NEAR_CELL = 6;
/** How far a walker may go: the near country, short of its edge so the grass round him never runs off it. */
export const ROAM: Bounds = { minX: NEAR.minX + 40, maxX: NEAR.maxX - 40, minZ: NEAR.minZ + 40, maxZ: NEAR.maxZ - 40 };

/* ------------------------------------------------------------------ shapes in the land */

/** The wooded mounds heaped up east and north of Wolji from the spoil of the pond (0..~1). */
export function woljiHills(x: number, z: number): number {
	return Math.min(1.2, bump(x, z, 488, -400, 40, 78) * 0.8 + bump(x, z, 470, -500, 62, 34) + bump(x, z, 392, -505, 70, 26) * 0.75 + bump(x, z, 318, -500, 34, 22) * 0.5);
}

export function tombLift(x: number, z: number): number {
	let y = 0;
	for (const t of tombs) {
		if (Math.abs(x - t.at[0]) > t.r || Math.abs(z - t.at[1]) > t.r) continue;
		const dx = x - t.at[0];
		const dz = z - t.at[1];
		const c = Math.cos(t.angle);
		const s = Math.sin(t.angle);
		const u = (dx * c + dz * s) / t.rx;
		const v = (-dx * s + dz * c) / t.rz;
		const q = u * u + v * v;
		if (q < 1) y = Math.max(y, t.h * Math.pow(1 - q, 0.62));
	}
	return y;
}

export function riverDistance(x: number, z: number): number {
	if (x < riverBox.minX - 90 || x > riverBox.maxX + 90 || z < riverBox.minZ - 90 || z > riverBox.maxZ + 90) return Infinity;
	return distanceToPath(river, x, z);
}

/** Bridge-local coordinates: u along the deck (north +), v across. */
function bridgeLocal(x: number, z: number, at: P2, angle: number): [number, number] {
	const dx = x - at[0];
	const dz = z - at[1];
	const c = Math.cos(angle);
	const s = Math.sin(angle);
	return [dx * c + dz * s, -dx * s + dz * c];
}

let spineCache: P2[] | null = null;

/** A walk through the middle of the crescent from the west gate to the east gate. */
export function spine(): P2[] {
	if (spineCache) return spineCache;
	const pts: P2[] = [];
	const west = GATES[0].at;
	pts.push([west[0] + 18, west[1]]);
	for (let x = -400; x <= 500; x += 20) {
		let lo = Infinity;
		let hi = -Infinity;
		for (let z = -240; z <= 260; z += 3) {
			if (interior.signed(x, z) > 16) {
				lo = Math.min(lo, z);
				hi = Math.max(hi, z);
			}
		}
		if (lo < hi) pts.push([x, (lo + hi) / 2]);
	}
	return (spineCache = chaikin(pts, 3, false));
}

/* ------------------------------------------------------------------ the palace's own ground */

/** A levelled rectangle the land is cut or filled to: a court, a yard. */
export type Flat = { x: number; z: number; w: number; d: number; y: number; yaw?: number; bare?: boolean };
/** A trodden way: bare earth along a line, `w` metres wide. */
export type Lane = { pts: P2[]; w: number };

export type PalaceGrounds = {
	main: P2[];
	courts: Plot[];
	yard: Plot;
	offices: Plot[];
	flats: Flat[];
	lanes: Lane[];
	/** Every plot something stands on, for keeping trees and stones off them. */
	taken: { x: number; z: number; w: number; d: number }[];
};

let groundsCache: PalaceGrounds | null = null;

/** Where the courts, the yard and the ways between them lie: the same answer for every view. */
export function palaceGrounds(): PalaceGrounds {
	if (groundsCache) return groundsCache;
	const main = spine();
	const { yard, offices } = grounds(main, (x, z) => interior.signed(x, z));
	const flats: Flat[] = [];
	const lanes: Lane[] = [{ pts: [GATES[0].at, ...main, GATES[2].at], w: 6 }];
	for (const c of [...COURTS, ...offices]) {
		flats.push({ x: c.x, z: c.z, w: c.w, d: c.d, y: COURT_Y });
		const g: P2 = [c.x, c.z + c.d / 2 + 1];
		lanes.push({ pts: [g, nearestOnPath(main, g[0], g[1]).p], w: 3.6 });
	}
	flats.push({ x: KITCHEN.x, z: KITCHEN.z, w: KITCHEN.w, d: KITCHEN.d, y: COURT_Y });
	flats.push({ x: POND.x, z: POND.z - 3, w: POND.w, d: POND.d + 14, y: COURT_Y });
	flats.push({ x: yard.x, z: yard.z, w: yard.w, d: yard.d, y: COURT_Y - 0.05 });
	for (const gt of GATES) flats.push({ x: gt.at[0], z: gt.at[1], w: 15, d: 13, y: INNER + 0.05, yaw: gt.yaw });
	lanes.push({ pts: [GATES[1].at, nearestOnPath(main, GATES[1].at[0], GATES[1].at[1]).p], w: 5 });
	lanes.push({ pts: [[KITCHEN.x, KITCHEN.z + KITCHEN.d / 2], nearestOnPath(main, KITCHEN.x, KITCHEN.z + 40).p], w: 3 });
	const taken = [...COURTS, KITCHEN, POND, yard, ...offices];
	return (groundsCache = { main, courts: COURTS, yard, offices, flats, lanes, taken });
}

function inFlat(f: Flat, x: number, z: number): number {
	const c = Math.cos(f.yaw ?? 0);
	const s = Math.sin(f.yaw ?? 0);
	const dx = x - f.x;
	const dz = z - f.z;
	const lx = Math.abs(dx * c - dz * s) - f.w / 2;
	const lz = Math.abs(dx * s + dz * c) - f.d / 2;
	return Math.max(lx, lz);
}

/* ------------------------------------------------------------------ city wards and precincts */

export const GRID = { x0: 888 - 70, z0: -641 - 70, pitch: 140, road: 7 };

export function cityAt(x: number, z: number): boolean {
	if (x > -1350 && x < 1300 && z > -1250 && z < -60) return true;
	if (x > -1350 && x < -470 && z > -60 && z < 170) return true;
	return false;
}

export function roadAt(x: number, z: number): boolean {
	const fx = (((x - GRID.x0) % GRID.pitch) + GRID.pitch) % GRID.pitch;
	const fz = (((z - GRID.z0) % GRID.pitch) + GRID.pitch) % GRID.pitch;
	return fx < GRID.road || fx > GRID.pitch - GRID.road || fz < GRID.road || fz > GRID.pitch - GRID.road;
}

export const TEMPLE = { x: plan.hwangnyongsa.at[0], z: plan.hwangnyongsa.at[1], w: 200, d: 190 };
export const BUNHWANG = { x: plan.bunhwangsa[0], z: plan.bunhwangsa[1] };
/** The hwarang drill yard across the Southern Stream: placed, not excavated. */
export const YARD = { x: -120, z: 470, w: 96, d: 64 };
/** The East Market's ward (동시): in the annals under 509, its site unknown. This block of the grid is our reading. */
export const MARKET = { x: 608, z: -221, w: 126, d: 126 };
/**
 * Its floor, made level. The ward's own ground runs -0.32..0.23, and the ground that was baked before
 * the ward was levelled (static/models/scenes/wolseong-ground.glb) reaches 0.22 round it: the floor
 * stands just over both, so the market's own floor sheet (`marketFloor` in moonMarket.ts) covers the
 * baked ground everywhere. Once the ground is baked again from this file, the sheet can go.
 */
export const MARKET_Y = 0.3;
/** Metres past the ward's edge that stay level with its floor. */
export const MARKET_APRON = 3;
/** The ward's block in `GRID`: centre (888 + 140 i, -641 + 140 j). */
export const MARKET_CELL = { i: -2, j: 3 };
/** Metres outside the ward's edge; negative inside. */
export function marketDist(x: number, z: number): number {
	return Math.max(Math.abs(x - MARKET.x) - MARKET.w / 2, Math.abs(z - MARKET.z) - MARKET.d / 2);
}

/** Ground kept clear of town houses: the palace, the pond, the grove, the tower, the temples, the tombs, the stream. */
export function reserved(x: number, z: number, pad: number): boolean {
	if (crest.near(x, z, 70 + pad) && crest.signed(x, z) > -(58 + pad)) return true;
	if (donggung.near(x, z, pad + 12) && (donggung.contains(x, z) || donggung.edgeDistance(x, z) < pad + 12)) return true;
	if (gyerim.near(x, z, pad + 12) && (gyerim.contains(x, z) || gyerim.edgeDistance(x, z) < pad + 12)) return true;
	if (Math.hypot(x - plan.cheomseongdae[0], z - plan.cheomseongdae[1]) < 45 + pad) return true;
	if (Math.abs(x - TEMPLE.x) < TEMPLE.w / 2 + 25 + pad && Math.abs(z - TEMPLE.z) < TEMPLE.d / 2 + 40 + pad) return true;
	if (Math.abs(x - BUNHWANG.x) < 70 + pad && Math.abs(z - BUNHWANG.z) < 70 + pad) return true;
	if (Math.abs(x - YARD.x) < YARD.w / 2 + 16 + pad && Math.abs(z - YARD.z) < YARD.d / 2 + 16 + pad) return true;
	for (const t of tombs) {
		if (Math.abs(x - t.at[0]) < t.r + 14 + pad && Math.abs(z - t.at[1]) < t.r + 14 + pad) return true;
	}
	if (riverDistance(x, z) < 64 + pad) return true;
	return false;
}

/* ------------------------------------------------------------------ the ground */

export type MoonGround = Ground & {
	/** The open country without the works of men: fields and hills. */
	plain(x: number, z: number): number;
	/** 0..1: how much grass grows at a point (none on water, courts, ways and roads). */
	grow(x: number, z: number, y: number, slope: number): number;
};

/** The open country without the works of men: fields and hills. */
export function plainAt(x: number, z: number): number {
	return fbm(x / 380 + 3.1, z / 380 - 1.7) * 1.1 + fbm(x / 90, z / 90, 2) * 0.18 + mountains(x, z);
}

/** The top of one of the pond's islands at a point, or -Infinity off them. */
export function islandAt(x: number, z: number): number {
	for (const isl of islands) {
		if (isl.near(x, z, 1) && isl.contains(x, z)) return 0.7 + Math.min(4, isl.edgeDistance(x, z) * 0.35);
	}
	return -Infinity;
}

/** The meadow that lay where the pond would be dug: the land as it runs on either side of the hollow. */
export function meadowAt(x: number, z: number): number {
	return plainAt(x, z) + woljiHills(x, z) * 10 + 0.05;
}

/**
 * Ground for every era at once: the pond's hollow and its spoil-heaps stay, so the land never
 * rebuilds with the year. What changes lies over it: a meadow across the hollow until the pond is
 * dug, then the islands that stand in the water (`lidAt`, and the site draws both as turf).
 */
export function makeMoonGround(): MoonGround {
	const { flats, lanes } = palaceGrounds();
	const plain = plainAt;

	const height = (x: number, z: number) => {
		let y = plain(x, z) + tombLift(x, z) + woljiHills(x, z) * 10;

		if (crest.near(x, z, 44)) {
			const sd = crest.signed(x, z);
			if (sd > -40) {
				const outside = y;
				const plateau = INNER + fbm(x / 60, z / 60, 2) * 0.3;
				// a level walk along the top of the wall, then the two slopes
				const wall = sd >= 15 ? plateau : sd >= 0 ? lerp(CREST, plateau, smoothstep(1.6, 15, sd)) : lerp(CREST, outside, smoothstep(1.6, 36, -sd));
				let g = 0;
				for (const gt of GATES) {
					const dd = Math.hypot(x - gt.at[0], z - gt.at[1]);
					if (dd < 26) g = Math.max(g, 1 - smoothstep(6, 15, dd));
				}
				const pass = sd >= 0 ? plateau : lerp(plateau, outside, smoothstep(0, 34, -sd));
				y = lerp(wall, pass, g);
			}
		}

		// pit moats and the later stone moat share the hollow; the water mesh picks the year
		for (const m of moats) {
			if (!m.near(x, z, 1) || !m.contains(x, z)) continue;
			y = lerp(y, -2.0, smoothstep(0, 5, m.edgeDistance(x, z)));
		}
		if (stoneMoat.near(x, z, 1) && stoneMoat.contains(x, z)) y = -2.3;

		const dr = riverDistance(x, z);
		if (dr < 70) y = Math.min(y, lerp(RIVER_BED, 14, smoothstep(17, 62, dr)));

		if (wolji.near(x, z, 1) && wolji.contains(x, z)) y = POND_BED;

		for (const end of [1, -1]) {
			const [u, v] = bridgeLocal(x, z, bridge.at, bridge.angle);
			const du = Math.abs(u - end * (bridge.half + 2));
			const f = (1 - smoothstep(7, 15, Math.abs(v))) * (1 - smoothstep(8, 18, du));
			if (f > 0) y = lerp(y, DECK - 0.4, f);
		}

		// the courts, the yard and the gate floors are cut level
		if (crest.near(x, z, 12)) {
			for (const f of flats) {
				const d = inFlat(f, x, z);
				if (d < 4) y += (f.y - y) * (1 - smoothstep(0, 4, d));
			}
		}
		// the market ward is made level, like the courts, and 3 m past its edge, so the gate steps and
		// the lamps outside stand on the same floor; the blend lies on the road round it
		const md = marketDist(x, z);
		if (md < MARKET_APRON + 6) y += (MARKET_Y - y) * (1 - smoothstep(MARKET_APRON, MARKET_APRON + 6, md));
		return y;
	};

	const inMoat = (x: number, z: number) => moats.some((m) => m.near(x, z, 1) && m.contains(x, z));
	const inWalls = (x: number, z: number) => crest.near(x, z, 30);
	/** Metres to the edge of the nearest trodden way; negative on it. */
	const laneDist = (x: number, z: number): number => {
		let best = Infinity;
		for (const l of lanes) best = Math.min(best, distanceToPath(l.pts, x, z) - l.w / 2);
		return best;
	};
	const onCourt = (x: number, z: number): boolean => {
		for (const f of flats) if (!f.bare && inFlat(f, x, z) < 1) return true;
		return false;
	};
	const tombHere = (x: number, z: number) => tombLift(x, z) > 0.4;
	const fields = ['#8fb05a', '#97b55f', '#8aac56', '#9db962', '#a3b968'];

	const color = (x: number, z: number, y: number, slope: number): string => {
		const n = noise(x / 37, z / 37);
		const mtn = mountains(x, z);
		if (mtn > 6) {
			if (slope > 0.5) return '#7f7b69';
			return mtn > 160 ? pick(['#4b6a3b', '#567644', '#3f5f35'], (n + 1) / 2) : pick(['#56773f', '#4f703c', '#61814a'], (n + 1) / 2);
		}
		const dr = riverDistance(x, z);
		if (dr < 34 && y < RIVER_WATER + 0.9) return y < RIVER_WATER ? '#8f876c' : '#c9bf9a';
		if (wolji.near(x, z, 1) && wolji.contains(x, z) && y < 0) return '#56645a';
		if (inWalls(x, z)) {
			const sd = crest.signed(x, z);
			if (sd > -38) {
				if (sd > -6) {
					if (onCourt(x, z)) return '#c2ae84';
					if (laneDist(x, z) < 0) return '#bda67a';
				}
				if (slope > 0.1) return n > 0 ? '#76964a' : '#6f8f45';
				return n > 0.2 ? '#93b65d' : '#8aaf57';
			}
		}
		if (inMoat(x, z)) return y < MOAT_WATER + 0.3 ? '#55654f' : '#6f8f45';
		if (tombHere(x, z)) return n > 0 ? '#91b05c' : '#89a956';
		if (gyerim.near(x, z, 2) && gyerim.contains(x, z)) return '#5f7d45';
		if (marketDist(x, z) < 0) return '#c2ae84';
		if (cityAt(x, z) && !reserved(x, z, 0)) {
			if (roadAt(x, z)) return '#c8b68e';
			return n > 0.3 ? '#a3a676' : '#97a86a';
		}
		if (dr < 70) return '#7fa253';
		if (slope < 0.06 && y < 3 && Math.hypot(x - 60, z + 40) > 760) {
			const cx = Math.floor((x + 13) / 52);
			const cz = Math.floor((z - 7) / 34);
			const h = Math.abs(Math.sin(cx * 12.9898 + cz * 78.233) * 43758.5453) % 1;
			return pick(fields, h);
		}
		return n > 0 ? '#86a858' : '#7c9f51';
	};

	const cover = (x: number, z: number, _y: number, slope: number): number => {
		const mtn = mountains(x, z);
		if (mtn > 6) return slope > 0.55 ? 0.2 : smoothstep(6, 40, mtn);
		if (gyerim.near(x, z, 2) && gyerim.contains(x, z)) return 0.8;
		return 0;
	};

	const grow = (x: number, z: number, y: number, _slope: number): number => {
		const dr = riverDistance(x, z);
		if (dr < 34 && y < RIVER_WATER + 0.9) return 0;
		if (inMoat(x, z) && y < MOAT_WATER + 0.3) return 0;
		if (stoneMoat.near(x, z, 2) && stoneMoat.contains(x, z)) return 0;
		// the pond, its banks and the halls beside it
		if (donggung.near(x, z, 6) && (donggung.contains(x, z) || donggung.edgeDistance(x, z) < 6)) return 0;
		if (Math.hypot(x - plan.cheomseongdae[0], z - plan.cheomseongdae[1]) < 12) return 0;
		if (Math.abs(x - YARD.x) < YARD.w / 2 + 1 && Math.abs(z - YARD.z) < YARD.d / 2 + 1) return 0;
		if (marketDist(x, z) < 1) return 0;
		// the temples' paved precincts
		if (Math.abs(x - TEMPLE.x) < TEMPLE.w / 2 + 4 && Math.abs(z - TEMPLE.z) < TEMPLE.d / 2 + 4) return 0;
		if (Math.abs(x - BUNHWANG.x) < 56 && Math.abs(z - (BUNHWANG.z - 8)) < 52) return 0;
		if (inWalls(x, z) && crest.signed(x, z) > -6) {
			if (onCourt(x, z)) return 0;
			const ld = laneDist(x, z);
			if (ld < 0) return 0;
			if (ld < 1.2) return ld / 1.2;
		}
		if (gyerim.near(x, z, 2) && gyerim.contains(x, z)) return 0.5;
		if (cityAt(x, z) && !reserved(x, z, 0)) return roadAt(x, z) ? 0 : 0.6;
		return 1;
	};

	return { height, color, cover, plain, grow, aux: grow };
}

/** The same ground let down under the core's finer tile, so the two never fight. */
export function sunkUnder(g: Ground, box: Bounds, cell: number, drop = 3): Ground {
	return {
		...g,
		sink(x, z) {
			if (x <= box.minX || x >= box.maxX || z <= box.minZ || z >= box.maxZ) return 0;
			const inside = Math.min(x - box.minX, box.maxX - x, z - box.minZ, box.maxZ - z);
			return drop * smoothstep(0, cell * 1.5, inside);
		}
	};
}

/**
 * Water at a point in a given year, or -Infinity on dry land: the stream, the pit moats until the
 * stone moat replaces them, and Wolji once it is dug.
 */
export function waterAt(x: number, z: number, year: number): number {
	if (year < POND_YEAR) {
		for (const m of moats) if (m.near(x, z, 0) && m.contains(x, z)) return MOAT_WATER;
	} else {
		if (stoneMoat.near(x, z, 0) && stoneMoat.contains(x, z)) return STONE_MOAT_WATER;
		if (wolji.near(x, z, 0) && wolji.contains(x, z)) return POND_WATER;
	}
	if (riverDistance(x, z) < RIVER_HALF) return RIVER_WATER;
	return -Infinity;
}

/** How far past the pond's outline its meadow runs, to cover the bank the ground cuts there. */
export const MEADOW_REACH = 8;

/**
 * What lies over the land at a point in a given year, as a height to stand at (-Infinity where
 * nothing does): the meadow across the pond's hollow before it is dug, the islands after.
 */
export function lidAt(x: number, z: number, year: number): number {
	if (!wolji.near(x, z, MEADOW_REACH)) return -Infinity;
	if (year >= POND_YEAR) return islandAt(x, z);
	return wolji.contains(x, z) || wolji.edgeDistance(x, z) < MEADOW_REACH ? meadowAt(x, z) : -Infinity;
}
