import { fbm, noise, smoothstep, chaikin, type P2, type Bounds } from './geo';
import { at, box, cylinder, hall, ribbon, stoneLantern, type Builder } from './kit';
import { type Ground } from './terrain';
import { lerp, mountainField, pick, startSite, assemble, scatterTrees, scatterCover } from './common';
import { banners } from './fortress';
import { Folk } from './people';
import { duelSquare, pell, target, weaponRack, woodenHorse } from './taehak';
import type { BuildOptions, Label, SiteBuild, View } from './types';

/*
 * The Hwarang Yard (화랑 연무장), at the east foot of Namsan, Gyeongju, in the 610s–640s.
 *
 * Record: the hwarang and their bands (화랑도) from Jinheung's reign; that they "went out among the
 * mountains and rivers" to train, and Kim Yushin praying alone in a cave of the Middle Peak at
 * seventeen (Samguk Sagi). Seochulji, the pond on Namsan's east foot where a letter came out of the
 * water to King Soji in 488 (Samguk Yusa), is the pond beside the yard; it is still there.
 *
 * Placed: no training ground of the hwarang has been found or recorded. The chronicle puts it on the
 * flat at the east foot of Namsan, between Seochulji and the hill, where the Hwarang Educational
 * Institute (화랑교육원, 62 Saenamsan-gil, opened 1973 to teach young people in the hwarang's name)
 * stands now. The plan follows that institute in outline, as the Tehak follows the Minjok Leadership
 * Academy: the halls up the slope against the hill, the open field in front of them, the archery
 * range along the south. The buildings, the painted wall, the timber gate, the tally board and the
 * dueling square are ours.
 */

const NEAR: Bounds = { minX: -560, maxX: 560, minZ: -560, maxZ: 560 };
const Y0 = 6;
/** The yard: packed earth, long north–south, the dueling square in its middle. */
const YARD = { x: 0, z: 0, w: 110, d: 150 };
/** The pads the halls stand on, up the slope to the west. */
const PADS = {
	hall: { x: -118, z: 0, w: 46, d: 34, y: 14 },
	north: { x: -92, z: -70, w: 22, d: 46, y: 11 },
	south: { x: -92, z: 70, w: 22, d: 46, y: 11 },
	archery: { x: 20, z: 112, w: 20, d: 16, y: Y0 }
};
const BUTTS = { x: 165, z: 112 };
/** Seochulji, the old pond, north-east of the yard. */
const POND = { x: 120, z: -120, rx: 34, rz: 24 };

const mountains = mountainField([
	// Namsan to the west, its ridge running north–south; Nangsan and the plain to the east
	{ x: -620, z: 0, rx: 420, rz: 900, h: 300, seed: 1.3 },
	{ x: -420, z: -380, rx: 220, rz: 260, h: 120, seed: 2.2 },
	{ x: 700, z: -700, rx: 300, rz: 300, h: 50, seed: 3.6 }
]);

const inBox = (x: number, z: number, b: { x: number; z: number; w: number; d: number }, m = 0) => Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m;
const pondD = (x: number, z: number) => Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz);

function height(x: number, z: number): number {
	/* the plain, then Namsan's foot rising to the west */
	let y = Y0 + fbm(x / 120, z / 120, 3) * 0.6 + Math.max(0, -x - 70) * 0.16 + mountains(x, z) * smoothstep(120, 420, Math.hypot(x + 60, z));
	if (pondD(x, z) < 1.25) y = lerp(Y0 - 1.6, y, smoothstep(0.85, 1.25, pondD(x, z)));
	for (const p of Object.values(PADS)) if (inBox(x, z, p, 10)) y = lerp(p.y, y, smoothstep(0, 10, Math.max(Math.abs(x - p.x) - p.w / 2, Math.abs(z - p.z) - p.d / 2, 0)));
	if (inBox(x, z, YARD, 12)) y = lerp(Y0, y, smoothstep(0, 12, Math.max(Math.abs(x - YARD.x) - YARD.w / 2, Math.abs(z - YARD.z) - YARD.d / 2, 0)));
	return y;
}

function makeGround(): Ground {
	const color = (x: number, z: number, y: number, slope: number): string => {
		const n = noise(x / 15, z / 15);
		if (inBox(x, z, YARD)) return n > 0.1 ? '#b8a27e' : '#ad9772';
		if (pondD(x, z) < 1.05) return '#6f7f6a';
		if (slope > 0.6) return pick(['#8a8577', '#958f80'], (n + 1) / 2);
		if (y > 26) return pick(['#45633b', '#4d6c40', '#3f5d36'], (n + 1) / 2);
		return pick(['#6f9448', '#789c50', '#678c44'], (n + 1) / 2);
	};
	const cover = (x: number, z: number, y: number, slope: number): number => {
		if (inBox(x, z, YARD, 8) || pondD(x, z) < 1.2 || slope > 0.7) return 0;
		for (const p of Object.values(PADS)) if (inBox(x, z, p, 4)) return 0;
		return smoothstep(8, 40, y) * 0.8 + 0.15;
	};
	return { height, color, cover };
}

/** The painted wall down the yard's west side: plaster on a stone footing, a band of painted figures, a tiled coping. */
function paintedWall(b: Builder, x: number, z0: number, z1: number): void {
	const len = z1 - z0;
	const zc = (z0 + z1) / 2;
	box(b, 'courses', at(x, Y0, zc), 0, 0.5, 0, 1.6, 1, len);
	box(b, 'white', at(x, Y0, zc), 0, 2.4, 0, 1.0, 2.8, len);
	/* the painted band: horsemen and archers in the hwarang's colours, panel by panel */
	const COLS = ['vermilion', 'burgundy', 'gold', 'wallRed'] as const;
	for (let i = 0; i < Math.floor(len / 6); i++) box(b, COLS[i % COLS.length], at(x + 0.52, Y0, z0 + 3 + i * 6), 0, 2.6, 0, 0.06, 1.3, 4.2);
	box(b, 'dark', at(x, Y0, zc), 0, 3.95, 0, 1.8, 0.3, len + 0.6);
}

/** The tally board: two columns of 108 notches, one for each band, painted on boards under a little roof. */
function tallyBoard(b: Builder, x: number, z: number): void {
	const m = at(x, Y0, z, Math.PI / 2);
	box(b, 'wood', m, -3.2, 2, 0, 0.3, 4, 0.3);
	box(b, 'wood', m, 3.2, 2, 0, 0.3, 4, 0.3);
	box(b, 'white', m, 0, 2.4, 0.05, 6.2, 2.6, 0.12);
	for (let side = 0; side < 2; side++)
		for (let i = 0; i < 27; i++) box(b, side ? 'vermilion' : 'dark', m, (side ? 0.4 : -3) + (i % 9) * 0.3, 1.5 + Math.floor(i / 9) * 0.8, 0.13, 0.08, 0.6, 0.02);
	box(b, 'dark', m, 0, 4.1, 0, 7.2, 0.25, 1.2);
}

/** The timber gate on the east, toward the town: two posts, a lintel, a red-painted crossbar and leaves left open. */
function timberGate(b: Builder, x: number, z: number): number {
	const m = at(x, Y0, z, Math.PI / 2);
	for (const dx of [-3.4, 3.4]) box(b, 'wood', m, dx, 2.9, 0, 0.6, 5.8, 0.6);
	box(b, 'wood', m, 0, 5.9, 0, 9.4, 0.5, 0.7);
	box(b, 'wallRed', m, 0, 5.1, 0, 6.6, 0.3, 0.4);
	box(b, 'dark', m, 0, 6.5, 0, 10.4, 0.4, 2.2);
	for (const dx of [-1, 1]) box(b, 'wood', at(x + 1.6, Y0, z + dx * 4.6, Math.PI / 2 + dx * 1.2), 0, 2.2, 0, 3.2, 4.2, 0.18);
	return 6.7;
}

export function buildHwarang(_opts: BuildOptions): SiteBuild {
	const g = makeGround();
	const s = startSite('hwarang', g, { near: NEAR, cell: 3, far: 16000, farCell: 90, center: [0, 0], seed: 576 });
	const { b, forest, town, cover, rand } = s;
	const labels: Label[] = s.labels;
	const H = g.height;

	/* the yard and its furniture */
	duelSquare(b, YARD.x, Y0, YARD.z);
	labels.push({ id: 'duel', en: 'The dueling square', ko: '비무대', at: [YARD.x, Y0 + 12, YARD.z], status: 'fictional', size: 30, note: 'Leave the square and you have lost. The count of bouts between the bands is kept here' });
	for (let i = 0; i < 8; i++) pell(b, YARD.x - 40 + (i % 4) * 8, Y0, YARD.z - 58 + Math.floor(i / 4) * 8);
	for (let i = 0; i < 3; i++) woodenHorse(b, YARD.x + 22 + i * 7, Y0, YARD.z - 56, 0);
	for (let i = 0; i < 3; i++) weaponRack(b, YARD.x - 47, Y0, YARD.z + 30 + i * 8, Math.PI / 2);
	paintedWall(b, YARD.x - YARD.w / 2 - 3, YARD.z - YARD.d / 2 + 6, YARD.z + YARD.d / 2 - 6);
	labels.push({ id: 'wall', en: 'The painted wall', ko: '벽화 담', at: [YARD.x - YARD.w / 2 - 3, Y0 + 9, YARD.z - 30], status: 'fictional', size: 30, note: 'Horsemen and archers in the bands’ colours, painted panel by panel down the yard' });
	tallyBoard(b, YARD.x - YARD.w / 2 + 1, YARD.z + 40);
	labels.push({ id: 'tally', en: 'The tally board', ko: '셈판', at: [YARD.x - YARD.w / 2 + 1, Y0 + 8, YARD.z + 40], status: 'fictional', size: 22, note: 'One notch for each bout: 108 to 108, until Radiance makes it blood' });

	/* the timber gate on the east and the road from the town */
	const gx = YARD.x + YARD.w / 2 + 6;
	const gh = timberGate(b, gx, YARD.z);
	labels.push({ id: 'gate', en: 'Hwarang Gate', ko: '화랑 연무장 문', at: [gx, Y0 + gh + 5, YARD.z], status: 'fictional', size: 26, note: 'Biryun walks Bidam this far and no further. Chunchu asks three times not to be walked' });
	const road: P2[] = chaikin([[gx + 2, YARD.z], [180, 10], [320, 60], [520, 90]], 2, false);
	b.push('path', ribbon(road, 7, (x, z) => H(x, z) + 0.1));
	/* a low fence of posts and rails round the rest of the yard */
	for (const [x0, z0, x1, z1] of [
		[YARD.x - YARD.w / 2 - 3, YARD.z - YARD.d / 2 - 3, gx, YARD.z - YARD.d / 2 - 3],
		[YARD.x - YARD.w / 2 - 3, YARD.z + YARD.d / 2 + 3, gx, YARD.z + YARD.d / 2 + 3]
	]) {
		const n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / 4);
		for (let i = 0; i <= n; i++) box(b, 'wood', at(x0 + ((x1 - x0) * i) / n, Y0, z0 + ((z1 - z0) * i) / n), 0, 0.7, 0, 0.25, 1.4, 0.25);
		const len = Math.hypot(x1 - x0, z1 - z0);
		box(b, 'wood', at((x0 + x1) / 2, Y0, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0)), 0, 1.15, 0, 0.12, 0.14, len);
	}

	/* the halls up the slope */
	const ROOF = { chimi: true, tint: '#4f565e' };
	const hp = PADS.hall;
	const main = hall(b, at(hp.x, hp.y, hp.z, Math.PI / 2), { bays: [3.8, 4.4, 5, 4.4, 3.8], depth: [3.8, 4.2, 3.8], colH: 4.6, base: 1.2, front: 'doors', back: 'wall', sides: 'wall', steps: ['e'], roof: ROOF });
	box(b, 'courses', at(hp.x + hp.w / 2 + 1, Y0, hp.z), 0, (hp.y - Y0) / 2, 0, 2, hp.y - Y0, hp.d, { bevel: 0.1 });
	for (let k = 0; k < 8; k++) box(b, 'stone', at(hp.x + hp.w / 2 + 2 + (7 - k) * 0.9, Y0 + (k + 0.5) * ((hp.y - Y0) / 8), hp.z), 0, 0, 0, 0.9, (hp.y - Y0) / 8, 8);
	banners(b, [[hp.x + hp.w / 2 - 2, hp.y, hp.z - 9], [hp.x + hp.w / 2 - 2, hp.y, hp.z + 9]], 'wallRed', 7);
	labels.push({ id: 'hall', en: 'Hall of the Flower Youths', ko: '화랑관', at: [hp.x, hp.y + main.ridge + 6, hp.z], status: 'fictional', size: 30, note: 'Where the Hwarang Educational Institute has its Hwarang Hall. The bands’ leaders swear here, and the gukseon sits at the head' });
	for (const p of [PADS.north, PADS.south]) {
		hall(b, at(p.x, p.y, p.z), { bays: Array(8).fill(3.4), depth: [3.2, 3.2], colH: 3.4, base: 0.6, front: 'doors', back: 'wall', sides: 'wall', roof: { chimi: false, tint: '#5a6068' } });
	}
	labels.push({ id: 'lodges', en: 'The bands’ lodgings', ko: '숙소', at: [PADS.north.x, PADS.north.y + 12, PADS.north.z], status: 'fictional', size: 24, note: 'Long halls for the bands that come in from the hills to train' });
	for (let z = -50; z <= 50; z += 20) stoneLantern(b, hp.x + hp.w / 2 + 12, Y0, z);

	/* the archery range along the south */
	const ar = PADS.archery;
	hall(b, at(ar.x, ar.y, ar.z, -Math.PI / 2), { bays: [3.6, 4.2, 3.6], depth: [3.4, 3.4], colH: 3.6, base: 0.9, front: 'open', back: 'wall', sides: 'open', rail: true, roof: { ...ROOF, kind: 'hipgable' } });
	for (let i = 0; i < 3; i++) target(b, BUTTS.x, Y0, BUTTS.z - 7 + i * 7, -Math.PI / 2);
	box(b, 'earth', at(BUTTS.x + 5, Y0, BUTTS.z), 0, 2, 0, 3, 4, 28);
	labels.push({ id: 'archery', en: 'Archery range', ko: '활터', at: [ar.x, Y0 + 11, ar.z], status: 'fictional', size: 24, note: 'Three boards at 145 m, the distance Korean archers still shoot; the institute teaches gukgung today' });

	/* Seochulji */
	b.push('water', ribbon(chaikin([[POND.x - POND.rx * 0.9, POND.z], [POND.x + POND.rx * 0.9, POND.z]], 1, false), POND.rz * 1.7, () => Y0 - 0.6));
	labels.push({ id: 'seochulji', en: 'Seochulji', ko: '서출지', at: [POND.x, Y0 + 8, POND.z], status: 'standing', size: 26, note: 'The pond where a letter rose out of the water to King Soji in 488 and saved his life (Samguk Yusa). Still there, at the east foot of Namsan' });
	for (let i = 0; i < 14; i++) {
		const a = (i / 14) * Math.PI * 2;
		forest.add(i % 3 ? 'broad' : 'pine', POND.x + Math.cos(a) * POND.rx * 1.25, Y0, POND.z + Math.sin(a) * POND.rz * 1.3, 9 + rand() * 4);
	}

	/* Namsan's pines; the village on the plain to the east */
	const busy = (x: number, z: number) => inBox(x, z, { x: -10, z: 0, w: 300, d: 260 }) || pondD(x, z) < 1.4 || Math.abs(z - BUTTS.z) < 14;
	scatterTrees(forest, g, NEAR, 6000, rand, (x, z) => !busy(x, z) && x < 260, (r) => (r > 0.25 ? 'pine' : 'broad'), [8, 15]);
	scatterCover(cover, g, NEAR, 14000, rand, (x, z) => !busy(x, z), 1);
	for (let k = 0; k < 50; k++) {
		const x = 260 + rand() * 220;
		const z = -150 + rand() * 340;
		town.add(x, H(x, z), z, (rand() - 0.5) * 0.3, 8 + rand() * 4, 6 + rand() * 2, 4.5, rand() > 0.4);
	}

	/* the bands: a bout on the square, a knot at the posts, riders at the wooden horses, a line at the range */
	const folk = new Folk('silla', H, 576);
	folk.knot(['man', 'man'], YARD.x, YARD.z, 6, 4, { y: Y0 + 1.4 });
	folk.knot(['man', 'man', 'man', 'man', 'man'], YARD.x, YARD.z + 22, 18, 4, { y: Y0 });
	folk.knot(['man', 'man', 'man'], YARD.x - 28, YARD.z - 54, 10, 6, { y: Y0 });
	folk.knot(['man', 'man', 'official'], ar.x + 8, ar.z, 6, 4, { y: Y0 });
	folk.walk(['man', 'man'], road, 5, { y: (x, z) => H(x, z) + 0.1 });
	folk.gate(gx, YARD.z, Math.PI / 2, { half: 5, out: 8 });

	const views: View[] = [
		{ id: 'aerial', en: 'Over the yard', ko: '전경', pos: [230, 140, 220], target: [-20, 8, 0], fov: 44 },
		{ id: 'gate', en: 'In at the gate', ko: '연무장 문', pos: [gx + 30, Y0 + 6, YARD.z + 4], target: [YARD.x, Y0 + 3, YARD.z], fov: 46 },
		{ id: 'duel', en: 'The dueling square', ko: '비무대', pos: [YARD.x + 30, Y0 + 14, YARD.z + 40], target: [YARD.x, Y0 + 2, YARD.z], fov: 42 },
		{ id: 'hall', en: 'From the hall steps', ko: '화랑관', pos: [hp.x + hp.w / 2, hp.y + 6, hp.z], target: [YARD.x + 40, Y0, YARD.z], fov: 50 },
		{ id: 'pond', en: 'Seochulji', ko: '서출지', pos: [POND.x + 40, Y0 + 14, POND.z + 40], target: [POND.x, Y0, POND.z], fov: 44 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [0, 700, 10], target: [0, 0, 0], fov: 46 }
	];

	return assemble({
		...s,
		labels,
		views,
		center: [0, 0],
		radius: 300,
		haze: '#d9e0e0',
		mist: { height: H, box: { minX: -1500, maxX: 1500, minZ: -1500, maxZ: 1500 }, layers: [{ y: 2, opacity: 0.1 }] },
		wardrobe: { dress: 'silla', x: YARD.x + 30, z: YARD.z + 40, y: Y0, note: 'Silla dress: the hwarang in their bands’ colours, the nangdo in white' },
		life: { kingdom: 'silla', people: 10, walk: road, height: (x, z) => H(x, z) + 0.1, folk, seed: 576 }
	});
}
