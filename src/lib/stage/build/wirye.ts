import { fbm, noise, smoothstep, distanceToPath, chaikin, resample, type P2, type Bounds } from './geo';
import { at, box, hall, gate, court, rampart, stoneWall, gateOnWall, type Cloth } from './kit';
import { bump, type Ground } from './terrain';
import { lerp, mountainField, pick, contourRing, riverStrip, gridTown, startSite, assemble, bankCover, scatterTrees, scatterCover } from './common';
import { munru, wallBanners, bastions, outwardOf, hamlet } from './fortress';
import { reach } from './life';
import { Folk } from './people';
import type { BuildOptions, SiteBuild, View } from './types';

/*
 * The Han Fortress (한성), the seat on the Han that three kingdoms held in turn.
 *
 * - Baekje's Wirye (to 475): the oval earthen city on the flat bank (Pungnap) and the fort on the
 *   hill (Mongchon), with the chronicle board's tan wall, red two-tier gate and yellow banners.
 * - Goguryeo's Hanseong (475–552): Jangsu burns the river city; Goguryeo holds the hill fort
 *   (its pottery is found there) under red banners, and rings the ridge across the river with
 *   the Achasan redoubts.
 * - Silla's (from 553): blue banners on the hill fort, and Jinheung's tour stele on the northern peak.
 */

const PLAIN = 14;
const WATER = 6;
const BED = -2;
const WALL_H = 6;

/*
 * Real surroundings (survey, 2026-12-09; metres from a point between the two forts, x east, z south):
 * Pungnap is a long oval on the flat south bank, about 1.6 km north–south, its west wall at the
 * river (lost in the flood of 1925); Mongchon is a low hill ring 700 m to its south across the
 * Seongnae stream. The Han comes down from Paldang past Amsa, bends south-west at Gwangnaru and,
 * before the works of 1971, split round Jamsil island: the wider Songpa arm ran south past the
 * forts (Seokchon lake is what is left of it), the Sincheon arm north. Across the river Achasan,
 * Yongmasan and Mangusan make one ridge; Namhansan walls the south-east, Geomdansan stands over
 * Hanam to the east, Daemosan and Guryongsan to the south-west, Gwanaksan and Cheonggyesan far
 * to the south, and Bukhansan's granite 18 km to the north-west.
 */

/** The Han, Paldang to Dongjak, by the old Songpa arm. */
const HAN: P2[] = [
	[14230, -180],
	[10400, -2200],
	[7000, -6000],
	[3900, -5750],
	[2300, -5300],
	[1000, -4650],
	[100, -3300],
	[-460, -2210],
	[-900, -1000],
	[-1320, 300],
	[-1260, 1550],
	[-1800, 2050],
	[-2900, 1950],
	[-4000, 1000],
	[-4700, -150],
	[-7300, -1400],
	[-9250, -200],
	[-12000, 1600],
	[-16000, 600]
];
const HAN_HALF = 280;
/** The Sincheon arm north of Jamsil island, the Han's main bed since 1971. */
const SINCHEON: P2[] = [
	[-900, -1000],
	[-1670, -380],
	[-2290, 130],
	[-3300, 200],
	[-4700, -150]
];
const SINCHEON_HALF = 150;
/** The Seongnae stream, down from Namhansan between the two forts. */
const SEONGNAE: P2[] = [
	[2400, 3000],
	[1500, 1900],
	[950, 900],
	[700, 250],
	[300, 40],
	[-500, -150],
	[-1000, -260]
];
const SEONGNAE_HALF = 9;
const STREAMS: { path: P2[]; half: number }[] = [
	{ path: HAN, half: HAN_HALF },
	{ path: SINCHEON, half: SINCHEON_HALF },
	{ path: SEONGNAE, half: SEONGNAE_HALF }
];
/** Mongchon, the hill fort: the middle of its low hill. */
const BLUFF = { x: 45, z: 640 };
/** Pungnap, the oval earthen city on the south bank: centre, half-width, half-length, turn (long axis NNE). */
const CITY = { x: -90, z: -940, rx: 270, rz: 800, rot: 0.36 };
/** The Seokchon stepped stone tombs, south of the Songpa arm. */
const TOMBS: { x: number; z: number; w: number; tiers: number }[] = [
	{ x: -1380, z: 2510, w: 50, tiers: 3 },
	{ x: -1260, z: 2600, w: 30, tiers: 3 },
	{ x: -1470, z: 2390, w: 22, tiers: 2 }
];

const mountains = mountainField(
	[
		// across the river: Achasan, Yongmasan and Mangusan, one ridge north–south, and the spur at Gwangnaru
		{ x: -1350, z: -4700, rx: 800, rz: 1500, h: 230, seed: 1.4 },
		{ x: -2050, z: -5300, rx: 700, rz: 900, h: 270, seed: 1.9 },
		{ x: -500, z: -7400, rx: 900, rz: 1200, h: 220, seed: 2.3 },
		{ x: -1050, z: -3350, rx: 380, rz: 900, h: 150, seed: 2.7 },
		// the south bank to the east: the Godeok hills, Ilja-san, Iseong
		{ x: 2500, z: -4150, rx: 700, rz: 480, h: 70, seed: 3.1 },
		{ x: 2950, z: -600, rx: 320, rz: 1500, h: 110, seed: 3.5 },
		{ x: 5800, z: -100, rx: 1000, rz: 900, h: 190, seed: 3.9 },
		// Geomdansan over Hanam, and the Namhansan wall to the south-east
		{ x: 11600, z: 800, rx: 2300, rz: 2100, h: 560, seed: 4.2 },
		{ x: 5400, z: 5000, rx: 2300, rz: 2400, h: 430, seed: 4.6 },
		{ x: 7600, z: 2600, rx: 1800, rz: 1300, h: 330, seed: 4.9 },
		{ x: 6800, z: 8800, rx: 2600, rz: 2200, h: 380, seed: 5.2 },
		// south and south-west: Daemosan and Guryongsan, Cheonggyesan, Gwanaksan
		{ x: -4200, z: 5900, rx: 1800, rz: 900, h: 260, seed: 5.6 },
		{ x: -6600, z: 11400, rx: 2800, rz: 2600, h: 560, seed: 6.1 },
		{ x: -13600, z: 8900, rx: 3200, rz: 2600, h: 560, seed: 6.5 },
		// across the river to the west, the hills the later Seoul sits in: Namsan, Inwangsan and Bugaksan
		{ x: -11400, z: -2900, rx: 900, rz: 700, h: 220, seed: 6.9 },
		{ x: -13300, z: -7000, rx: 1600, rz: 1300, h: 290, seed: 7.2 },
		// Bukhansan, Baegundae and the ridge down to Bibong
		{ x: -12500, z: -14600, rx: 2400, rz: 2400, h: 700, seed: 7.7 },
		{ x: -14000, z: -11600, rx: 1800, rz: 1800, h: 480, seed: 7.9 },
		// Bulamsan and Suraksan to the north, and the mountains up the Han past Deokso
		{ x: -2600, z: -17000, rx: 2000, rz: 3400, h: 520, seed: 8.1 },
		{ x: 12500, z: -8500, rx: 3000, rz: 2600, h: 560, seed: 8.6 }
	],
	{ horizon: { x: 0, z: 0, r: 17000, h: 300 } }
);

/** Mongchon's low hill: about 30 m over the flat, with the knoll its outer wall runs over to the north-east. */
function bluff(x: number, z: number): number {
	const f = bump(x, z, BLUFF.x, BLUFF.z, 420, 500);
	const k = bump(x, z, BLUFF.x + 300, BLUFF.z - 280, 200, 160);
	const w = 0.86 + 0.28 * fbm(x / 110, z / 110, 3);
	return ((f > 0 ? Math.pow(f, 0.6) * 32 : 0) + k * 14) * w;
}

/** Distance past the nearest bank: below zero in the water. */
function water(x: number, z: number): number {
	let d = Infinity;
	for (const s of STREAMS) d = Math.min(d, distanceToPath(s.path, x, z) - s.half);
	return d;
}
const han = (x: number, z: number) => water(x, z) + HAN_HALF;

/** Signed distance-ish measure: below 1 inside the oval city. */
function cityAt(x: number, z: number): number {
	const c = Math.cos(CITY.rot);
	const s = Math.sin(CITY.rot);
	const lx = (x - CITY.x) * c + (z - CITY.z) * s;
	const lz = -(x - CITY.x) * s + (z - CITY.z) * c;
	return Math.hypot(lx / CITY.rx, lz / CITY.rz);
}

function makeGround(): Ground {
	const height = (x: number, z: number) => {
		let y = PLAIN + fbm(x / 400, z / 400) * 1.4 + mountains(x, z) + bluff(x, z);
		const d = water(x, z);
		if (d < 120) y = Math.min(y, lerp(BED, PLAIN + 40, smoothstep(-40, 110, d)));
		return y;
	};
	const fields = ['#9cb35b', '#a8b862', '#93ac55', '#b4bb68', '#c2bf73'];
	const color = (x: number, z: number, y: number, slope: number): string => {
		const n = noise(x / 37, z / 37);
		if (water(x, z) < 26 && y < PLAIN - 1) return y < WATER ? '#8a8468' : '#d8cba2';
		const rise = mountains(x, z) + bluff(x, z);
		if (slope > 0.5) return pick(['#9a7f62', '#a98d6b', '#8c745a'], (n + 1) / 2);
		if (rise > 8 && bluff(x, z) < 1) return pick(['#55703c', '#617a43', '#4d6838', '#6b844b'], (n + 1) / 2);
		if (bluff(x, z) > 8) return n > 0 ? '#7f9c4e' : '#8aa656';
		if (cityAt(x, z) < 0.95) return n > 0.2 ? '#aaa679' : '#a19f70';
		if (slope < 0.06) {
			const cx = Math.floor((x + 13) / 52);
			const cz = Math.floor((z - 7) / 32);
			return pick(fields, Math.abs(Math.sin(cx * 12.9898 + cz * 78.233) * 43758.5453) % 1);
		}
		return n > 0 ? '#8aa858' : '#809f51';
	};
	const cover = (x: number, z: number, _y: number, slope: number): number => {
		const rise = mountains(x, z);
		if (rise < 8 || slope > 0.5) return 0;
		return smoothstep(8, 40, rise);
	};
	return { height, color, cover };
}

const NEAR: Bounds = { minX: -2400, maxX: 2400, minZ: -5600, maxZ: 3000 };

const BAEKJE_END = 475;
const SILLA_FROM = 553;

/** The Achasan redoubts (보루): small stone rings along the ridge north of the river, Goguryeo's. */
const REDOUBTS: P2[] = [
	[-1180, -4250],
	[-1300, -4650],
	[-1240, -5050],
	[-1900, -5250]
];
/** Bibong on Bukhansan, where Jinheung set his stele. */
const STELE: P2 = [-14270, -11170];

function redoubt(b: Parameters<typeof stoneWall>[0], g: Ground, x: number, z: number, r: number, cloth: Cloth): void {
	const ring: P2[] = [];
	for (let i = 0; i < 20; i++) {
		const a = (i / 20) * Math.PI * 2;
		ring.push([x + Math.cos(a) * r, z + Math.sin(a) * r * 0.8]);
	}
	const out = outwardOf(ring);
	stoneWall(b, ring, g.height, { h: 3.2, t: 2.6, closed: true, outward: out, gaps: [{ at: ring[5], half: 2.2 }], step: 3 });
	wallBanners(b, ring, g.height, cloth, 14, { h: 3.2, closed: true, outward: out });
	const y = g.height(x, z);
	hall(b, at(x, y, z), { bays: [3, 3.4, 3], depth: [3, 3], colH: 2.8, base: 0.4, roof: { tile: 'tileRed' } });
}

export function buildWirye(opts: BuildOptions): SiteBuild {
	const g = makeGround();
	const s = startSite('wirye', g, { near: NEAR, cell: 10, far: 22000, farCell: 110, center: [0, 0], seed: 18, palette: { redTiles: true, lit: opts.light === 'night' } });
	const { b, forest, town, cover, labels, rand } = s;

	for (const st of STREAMS) riverStrip(b, st.path, st.half * 2 + (st.half > 50 ? 60 : 10), WATER);

	// Mongchon: a rammed-earth wall along the slopes of its low hill, the red gate facing Pungnap and the river
	const ring = contourRing(g.height, BLUFF.x, BLUFF.z, PLAIN + 11, 700, 112);
	const out = outwardOf(ring);
	const south = ring.reduce((best, p) => (p[1] < best[1] ? p : best), ring[0]);
	const west = ring.reduce((best, p) => (p[0] < best[0] ? p : best), ring[0]);
	stoneWall(b, ring, g.height, { h: WALL_H, t: 4.4, closed: true, outward: out, gaps: [{ at: south, half: 13 }, { at: west, half: 7 }], step: 4, mat: 'earth' });
	bastions(b, ring, g.height, 90, { h: WALL_H, closed: true, outward: out, size: 7, mat: 'earth', lookout: 2, t: 4.4, skip: (x, z) => Math.hypot(x - south[0], z - south[1]) < 34 || Math.hypot(x - west[0], z - west[1]) < 16 });
	const nearGate = (x: number, z: number) => Math.hypot(x - south[0], z - south[1]) < 18;
	b.setEra(undefined, BAEKJE_END);
	wallBanners(b, ring, g.height, 'yellow', 26, { h: WALL_H, closed: true, outward: out, skip: nearGate });
	b.setEra(BAEKJE_END, SILLA_FROM);
	wallBanners(b, ring, g.height, 'wallRed', 26, { h: WALL_H, closed: true, outward: out, skip: nearGate });
	b.setEra(SILLA_FROM);
	wallBanners(b, ring, g.height, 'blue', 26, { h: WALL_H, closed: true, outward: out, skip: nearGate });
	b.setEra();
	const rot = gateOnWall(ring, south, { closed: true, outward: out }).rot;
	const gy = g.height(south[0], south[1]) - 0.6;
	const main = munru(b, at(south[0], gy, south[1], rot), {
		block: { w: 26, d: 11, h: WALL_H + 1.6, arch: 5, stone: 'courses' },
		storeys: 2,
		red: true,
		bays: [3.6, 4.2, 4.6, 4.2, 3.6],
		depth: [3.4, 3.4],
		colH: 4
	});
	munru(b, at(west[0], g.height(west[0], west[1]) - 0.4, west[1], gateOnWall(ring, west, { closed: true, outward: out }).rot), { block: { w: 14, d: 9, h: WALL_H + 0.6, arch: 3.6, stone: 'courses' }, bays: [3, 3.4, 3], depth: [2.8, 2.8], colH: 3.2 });
	const top = g.height(BLUFF.x, BLUFF.z);
	const yard = (x: number, z: number) => g.height(x, z) + 0.02;
	hall(b, at(BLUFF.x, yard(BLUFF.x, BLUFF.z - 30), BLUFF.z - 30), { bays: [3.6, 4, 4.4, 4, 3.6], depth: [3.4, 3.6, 3.4], colH: 4.2, base: 1.1, steps: ['s'], roof: { chimi: true } });
	for (const [dx, dz, r] of [
		[-60, 10, Math.PI / 2],
		[60, 0, -Math.PI / 2],
		[0, 50, Math.PI]
	] as [number, number, number][]) {
		const x = BLUFF.x + dx;
		const z = BLUFF.z + dz;
		hall(b, at(x, yard(x, z), z, r), { bays: [3.2, 3.6, 3.2], depth: [3, 3], colH: 3.4, base: 1.2, roof: { chimi: true } });
	}
	b.lampPost(south[0] - Math.sin(rot) * 14 + 6, yard(south[0], south[1] - 14), south[1] - Math.cos(rot) * 14);
	b.lampPost(south[0] - Math.sin(rot) * 14 - 6, yard(south[0], south[1] - 14), south[1] - Math.cos(rot) * 14);
	labels.push({ id: 'fort', en: 'The hill fort', ko: '몽촌토성', at: [BLUFF.x, top + 40, BLUFF.z], status: 'excavated', note: 'Mongchon: an earthen ring of about 2.3 km along the slopes of a low hill, 700 m south of Pungnap on the same bank. Its tan wall face here follows the board' });
	labels.push({ id: 'gate', en: 'North gate', ko: '북문', at: [south[0], gy + main.ridge + 6, south[1]], status: 'fictional', note: 'Mongchon’s north gate is excavated, with a 10 m road inside it and cart ruts running out through it; the red two-tier gate on it is the chronicle board’s' });

	// the oval earthen city on the river flat, its four gates and the royal compound
	const oval: P2[] = [];
	for (let i = 0; i < 64; i++) {
		const a = (i / 64) * Math.PI * 2;
		const lx = Math.cos(a) * CITY.rx;
		const lz = Math.sin(a) * CITY.rz;
		const c = Math.cos(CITY.rot);
		const sn = Math.sin(CITY.rot);
		oval.push([CITY.x + lx * c - lz * sn, CITY.z + lx * sn + lz * c]);
	}
	const gateIdx = [0, 16, 32, 48];
	const cityGates = gateIdx.map((i) => oval[i]);
	rampart(
		b,
		oval,
		[
			[-22, 0.2],
			[-8, 9],
			[0, 11],
			[8, 9],
			[24, 0.2]
		],
		g.height,
		{ closed: true, gaps: cityGates.map((at) => ({ at, half: 10 })), step: 8, slope: 'rampart', top: 'path' }
	);
	b.setEra(undefined, BAEKJE_END);
	for (const [x, z] of cityGates) {
		gate(b, at(x, g.height(x, z), z, Math.atan2(x - CITY.x, z - CITY.z)), [3.4, 4, 3.4], [3, 3], 3.8, { base: 0.4, roof: { chimi: true } });
	}
	court(b, CITY.x + 80, CITY.z - 20, 150, 110, PLAIN + 0.3, { gate: 's', pave: 'gravel' });
	const royal = hall(b, at(CITY.x + 80, PLAIN + 0.3, CITY.z - 34), { bays: [4, 4.4, 4.8, 4.4, 4], depth: [3.8, 4.2, 3.8], colH: 5, base: 1.4, tiers: 2, steps: ['s'], roof: { chimi: true } });
	hall(b, at(CITY.x - 160, PLAIN + 0.3, CITY.z + 10), { bays: [3.6, 4, 3.6], depth: [3.6, 3.6], colH: 4, base: 1, roof: { kind: 'pyramid', h: 4.2 } });
	labels.push({ id: 'city', en: 'River-flat city', ko: '풍납토성', at: [CITY.x, PLAIN + 40, CITY.z], status: 'excavated', note: 'A long rammed-earth oval of 3.5 km on the flat bank, its walls 43 m thick at the foot; the west wall at the river went in the flood of 1925. The halls inside are placed', era: { to: BAEKJE_END } });
	labels.push({ id: 'royal', en: 'Royal hall', ko: '왕궁', at: [CITY.x + 80, PLAIN + royal.ridge + 8, CITY.z - 34], status: 'placed', era: { to: BAEKJE_END } });
	b.setEra(BAEKJE_END);
	{
		const y = PLAIN + 0.3;
		box(b, 'stone', at(CITY.x + 80, y, CITY.z - 34), 0, 0.5, 0, 30, 1, 20, { bevel: 0.12 });
		for (let i = 0; i < 6; i++) box(b, 'dark', at(CITY.x + 80, y + 1, CITY.z - 34), -11 + i * 4.4, 0.9 + (i % 3) * 0.4, 7, 0.5, 1.8 + (i % 3) * 0.8, 0.5);
		labels.push({ id: 'city-burnt', en: 'The burnt city', ko: '풍납토성 터', at: [CITY.x, PLAIN + 40, CITY.z], status: 'excavated', note: 'Jangsu took and burned the river-flat city in 475; only the ring and a village remain', era: { from: BAEKJE_END } });
	}
	b.setEra();
	const ovalClear = (x: number, z: number, pad: number) => distanceToPath(oval, x, z, true) > pad;
	gridTown(
		town,
		g.height,
		rand,
		{ minX: CITY.x - 540, maxX: CITY.x + 540, minZ: CITY.z - 850, maxZ: CITY.z + 850 },
		90,
		(x, z) => cityAt(x, z) < 0.9 && ovalClear(x, z, 26) && !(Math.abs(x - CITY.x - 80) < 90 && Math.abs(z - CITY.z + 20) < 70) && Math.hypot(x - CITY.x + 160, z - CITY.z - 10) > 30,
		{ density: 0.4, thatch: 0.8 }
	);

	b.setEra(BAEKJE_END, SILLA_FROM);
	for (const [x, z] of REDOUBTS) redoubt(b, g, x, z, 26, 'wallRed');
	labels.push({ id: 'achasan', en: 'Achasan redoubts', ko: '아차산 보루', at: [REDOUBTS[1][0], g.height(REDOUBTS[1][0], REDOUBTS[1][1]) + 30, REDOUBTS[1][1]], status: 'excavated', note: 'Goguryeo’s small stone forts on the ridge across the Han, excavated with their barracks and iron', era: { from: BAEKJE_END, to: SILLA_FROM } });
	b.setEra(SILLA_FROM);
	{
		const [sx, sz] = STELE;
		const y = g.height(sx, sz);
		box(b, 'stone', at(sx, y, sz), 0, 0.3, 0, 3.4, 0.6, 1.6, { bevel: 0.1 });
		box(b, 'courses', at(sx, y + 0.6, sz), 0, 0.85, 0, 0.9, 1.7, 0.22);
		labels.push({ id: 'stele', en: 'Jinheung’s stele', ko: '북한산 진흥왕 순수비', at: [sx, y + 30, sz], status: 'standing', note: 'Set on the peak when the king toured his new land on the Han, around 555; the stone stands in the National Museum now', era: { from: SILLA_FROM } });
	}
	b.setEra();

	// the villages of the board, along both banks, and willows at the water
	const bankOk = (x: number, z: number) => han(x, z) > HAN_HALF + 60 && bluff(x, z) < 4 && mountains(x, z) < 10 && cityAt(x, z) > 1.15;
	hamlet(town, forest, g, rand, { x: 700, z: -1000, r: 150, n: 30, thatch: 0.5, ok: bankOk });
	hamlet(town, forest, g, rand, { x: 950, z: 250, r: 130, n: 24, thatch: 0.6, ok: bankOk });
	hamlet(town, forest, g, rand, { x: 300, z: 1500, r: 140, n: 26, thatch: 0.6, ok: bankOk });
	hamlet(town, forest, g, rand, { x: -1750, z: 2650, r: 120, n: 18, thatch: 0.7, ok: bankOk });
	hamlet(town, forest, g, rand, { x: 1150, z: -3900, r: 130, n: 22, thatch: 0.6, ok: bankOk });
	hamlet(town, forest, g, rand, { x: -900, z: -2750, r: 140, n: 26, thatch: 0.55, ok: bankOk });
	for (const [x, z] of resample(chaikin(HAN, 2, false), 22, false)) {
		for (const side of [1, -1]) {
			if (rand() > 0.55) continue;
			const px = x + side * (HAN_HALF + 34 + rand() * 30);
			const pz = z + (rand() - 0.5) * 30;
			if (han(px, pz) < HAN_HALF + 26 || bluff(px, pz) > 6 || cityAt(px, pz) < 1.1) continue;
			forest.add('willow', px, g.height(px, pz), pz, 8 + rand() * 4);
		}
	}
	const offWall = (x: number, z: number) => distanceToPath(ring, x, z, true) > 12;
	scatterTrees(forest, g, NEAR, 24000, rand, (x, z) => mountains(x, z) > 8 && offWall(x, z) && water(x, z) > 20, (r) => (r > 0.55 ? 'pine' : r > 0.2 ? 'broad' : 'zelkova'), [8, 14]);
	// copses and lines of trees on the farmed flats between the river and the hills, in clumps
	scatterTrees(forest, g, NEAR, 5000, rand, (x, z) => noise(x / 340, z / 340) > 0.32 && mountains(x, z) < 8 && bluff(x, z) < 2 && water(x, z) > 40 && cityAt(x, z) > 1.2 && offWall(x, z), (r) => (r > 0.6 ? 'zelkova' : r > 0.25 ? 'broad' : 'pine'), [8, 14]);
	// a few old trees on Mongchon's slopes, outside the wall
	scatterTrees(forest, g, { minX: BLUFF.x - 460, maxX: BLUFF.x + 560, minZ: BLUFF.z - 560, maxZ: BLUFF.z + 520 }, 900, rand, (x, z) => bluff(x, z) > 3 && bluff(x, z) < 10 && offWall(x, z) && water(x, z) > 20, (r) => (r > 0.5 ? 'zelkova' : 'pine'), [9, 15]);
	for (const st of [HAN, SINCHEON]) bankCover(cover, g, st, WATER, rand, { from: (st === HAN ? HAN_HALF : SINCHEON_HALF) - 20, to: (st === HAN ? HAN_HALF : SINCHEON_HALF) + 50, step: 5, grass: (x, z) => bluff(x, z) < 4 });
	scatterCover(cover, g, { minX: BLUFF.x - 450, maxX: BLUFF.x + 450, minZ: BLUFF.z - 450, maxZ: BLUFF.z + 450 }, 14000, rand, (x, z) => offWall(x, z) && bluff(x, z) > 18, 1);
	scatterCover(cover, g, { minX: -1600, maxX: 1600, minZ: -2000, maxZ: 2000 }, 22000, rand, (x, z) => bankOk(x, z) || (cityAt(x, z) < 0.9 && ovalClear(x, z, 26)), 1);

	// the Seokchon stepped stone tombs of the Baekje kings, south of the Songpa arm
	for (const t of TOMBS) {
		const y = g.height(t.x, t.z) - 0.4;
		for (let i = 0; i < t.tiers; i++) {
			const w = t.w * (1 - i * 0.24);
			box(b, 'stone', at(t.x, y, t.z, 0.2), 0, i * 1.5 + 0.8, 0, w, 1.6, w * 0.96, { bevel: 0.2 });
		}
	}
	labels.push({ id: 'tombs', en: 'Seokchon tombs', ko: '석촌동 고분군', at: [TOMBS[0].x, g.height(TOMBS[0].x, TOMBS[0].z) + 30, TOMBS[0].z], status: 'excavated', note: 'Stepped stone tombs like Goguryeo’s; the largest, 50 m a side in three tiers, is often given to Geunchogo' });

	labels.push({ id: 'han', en: 'Han River', ko: '한강', at: [-800, WATER + 10, -1650], status: 'survey' });
	labels.push({ id: 'jamsil', en: 'Jamsil island', ko: '잠실', at: [-2700, PLAIN + 12, 950], status: 'survey', note: 'An island between the Songpa and Sincheon arms of the Han until the arm by the forts was filled in 1971; Seokchon lake is what is left of it' });
	labels.push({ id: 'achasan', en: 'Achasan', ko: '아차산', at: [-1300, g.height(-1300, -4700) + 40, -4700], status: 'survey', note: 'The ridge across the river from the two forts, 287 m' });
	labels.push({ id: 'namhansan', en: 'Namhansan', ko: '남한산', at: [5300, g.height(5300, 5000) + 60, 5000], status: 'survey', note: 'The mountain wall to the south-east, about 500 m' });
	labels.push({ id: 'bukhansan', en: 'Bukhansan', ko: '북한산', at: [-12500, g.height(-12500, -14600) + 80, -14600], status: 'survey', note: 'The granite peaks 18 km to the north-west, 836 m' });

	const views: View[] = [
		{ id: 'board', en: 'Board view', ko: '그림 시점', pos: [south[0] - 300, PLAIN + 22, south[1] - 230], target: [south[0], gy + 12, south[1]], fov: 42 },
		{ id: 'gate', en: 'North gate', ko: '북문', pos: [south[0] + 30, g.height(south[0] + 30, south[1] - 70) + 4, south[1] - 70], target: [south[0], gy + 10, south[1]], fov: 46 },
		{ id: 'city', en: 'Earthen city', ko: '풍납토성', pos: [400, 260, 1100], target: [CITY.x, PLAIN, CITY.z], fov: 42 },
		{ id: 'fort', en: 'Fort yard', ko: '성 안', pos: [BLUFF.x + 120, top + 40, BLUFF.z + 90], target: [BLUFF.x, top, BLUFF.z - 20], fov: 46 },
		{ id: 'achasan', en: 'From Achasan', ko: '아차산에서', pos: [-1100, g.height(-1100, -3300) + 30, -3300], target: [0, PLAIN, -100], fov: 46 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [0, 4600, -500], target: [0, 0, -800], fov: 40 }
	];

	const folk = new Folk('baekje', g.height, 18);
	folk.wall(ring, WALL_H - 1, 30, { closed: true, outward: out, t: 4.4, skip: (x, z) => Math.hypot(x - south[0], z - south[1]) < 18 });
	folk.gate(south[0], south[1], rot, { half: 6, out: 6 });
	folk.audience(BLUFF.x, BLUFF.z - 30, 0, { y: yard(BLUFF.x, BLUFF.z - 30), near: 10, far: 30, n: 3 });
	folk.knot(['cavalry', 'cavalry', 'rider'], south[0] - 40, south[1] - 90, 20, 6);
	for (const [x, z] of REDOUBTS) folk.knot(['guard', 'archer'], x, z, 10, 3);
	folk.knot(['hwarang', 'hwarang', 'guard'], BLUFF.x + 30, BLUFF.z + 20, 14, 5, { y: yard(BLUFF.x + 30, BLUFF.z + 20) });

	return assemble({
		...s,
		year: opts.year,
		life: {
			kingdom: 'baekje',
			walk: [
				[south[0], south[1] - 200],
				[south[0], south[1] - 40],
				south,
				[BLUFF.x, BLUFF.z - 10]
			],
			door: [BLUFF.x, BLUFF.z - 30],
			river: reach(HAN, 0, 40, 2000),
			bank: HAN_HALF + 20,
			waterY: WATER + 0.3,
			height: g.height,
			seed: 18,
			people: 22,
			boats: 4,
			boat: 1,
			folk
		},
		mist: {
			height: g.height,
			box: { minX: -8000, maxX: 8000, minZ: -8000, maxZ: 6000 },
			layers: [
				{ y: WATER + 1.4, opacity: 0.34 },
				{ y: PLAIN + 3, opacity: 0.16 },
				{ y: PLAIN + 14, opacity: 0.07 }
			]
		},
		views,
		center: [0, -400],
		radius: 2400,
		haze: '#d6d2d8'
	});
}
