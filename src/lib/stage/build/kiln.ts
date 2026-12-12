import { fbm, noise, smoothstep, chaikin, type P2, type Bounds } from './geo';
import { ribbon } from './kit';
import { type Ground } from './terrain';
import { lerp, mountainField, pick, riverStrip, startSite, assemble, scatterTrees, scatterCover } from './common';
import { Folk } from './people';
import { placeGlb } from '../glbSwap';
import { smokes } from './ironworks';
import type { BuildOptions, Label, SiteBuild, View } from './types';

/*
 * A Gaya potters' yard on a hillside above a stream to the Nam River, in Ara Gaya (Haman), about 400: the
 * yard of scripts/blender/gaya-kiln.py, two tunnel kilns climbing the slope, set down on the stage's hill.
 *
 * RECORD (excavation): Changnyeong Yeocho-ri A, a tunnel kiln 13.0 m long, 1.6 m wide and 1.2 m high, its
 * floor about 18°, the ash dump starting 5 m below the firebox and spreading 25 x 10 m; a potter's anvil,
 * kiln stands, jars, steamers, stemmed cups and lids. Haman Myosa-ri: at least five kilns cut into the
 * weathered shale, kiln 2 about 16 m with its dump, probably linked to the Nakdong by water. Jincheon
 * Samnyong-ri: kilns and workshop pit-houses side by side.
 *
 * The Blender yard sits on the plane y = Y0 - SLOPE * z (17°, uphill to the north, -z); the ground here
 * follows that plane round the yard and eases into the hills beyond it.
 *
 * READING: reduction firing to blue-grey stoneware; pots coiled, beaten and finished on a turntable.
 * INVENTION: the yard's plan, the shelters, the workshop's size, the racks, the woodpiles, the clay pit,
 * the stream and the landing, the people.
 */

const NEAR: Bounds = { minX: -500, maxX: 500, minZ: -500, maxZ: 500 };
const SLOPE = Math.tan((17 * Math.PI) / 180);
const Y0 = 22;
/** The slope the Blender yard was built on; keep it the same as `gz` in gaya-kiln.py. */
const plane = (z: number) => Y0 - SLOPE * z;
/** The valley floor below the hill, and the stream running east toward the Nam. */
const FLOOR = 2;
const streamZ = (x: number) => 112 + 14 * Math.sin(x / 90);
const STREAM_HALF = 9;
const STREAM: P2[] = Array.from({ length: 15 }, (_, i) => {
	const x = -700 + i * 100;
	return [x, streamZ(x)] as P2;
});
const LANDING: P2 = [26, streamZ(26) - STREAM_HALF - 4];

const mountains = mountainField([
	// the hill the kilns are cut into rises to a ridge behind them; the hills across the stream
	{ x: -40, z: -360, rx: 420, rz: 220, h: 150, seed: 2.2 },
	{ x: 380, z: -200, rx: 260, rz: 260, h: 110, seed: 4.4 },
	{ x: 0, z: 520, rx: 600, rz: 220, h: 160, seed: 6.6 }
]);

/** A smooth max, so the hill meets the valley floor in a curve. */
const smax = (a: number, b: number, k: number) => {
	const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (a - b)) / k));
	return lerp(b, a, h) + k * h * (1 - h) * 0.5;
};
/** How far outside the yard's box, where the ground must be the plane exactly. */
const outYard = (x: number, z: number) => Math.max(Math.abs(x + 1) - 22, Math.abs(z - 2) - 20, 0);

function height(x: number, z: number): number {
	const quiet = smoothstep(2, 40, outYard(x, z));
	const behind = Math.max(0, -z - 30);
	let y = smax(plane(z) + quiet * (fbm(x / 70, z / 70, 4) * 3 + behind * 0.12), FLOOR + fbm(x / 120, z / 120, 3) * 0.8, 10);
	y += quiet * mountains(x, z);
	const ds = z - streamZ(x);
	if (Math.abs(ds) < STREAM_HALF + 12) y = lerp(-1.5, y, smoothstep(STREAM_HALF - 2, STREAM_HALF + 12, Math.abs(ds)));
	if (ds > STREAM_HALF + 12) y = FLOOR + (ds - STREAM_HALF - 12) * 0.05 + mountains(x, z) + fbm(x / 80, z / 80, 3) * 2;
	return y;
}

function makeGround(): Ground {
	const color = (x: number, z: number, y: number, slope: number): string => {
		const n = noise(x / 8, z / 8);
		const ds = Math.abs(z - streamZ(x));
		// the yard: trodden red-brown shale soil, ash-grey under the dump and round the stoke pads
		if (outYard(x, z) < 1) {
			if (Math.hypot(x - 1.5, (z - 10) * 1.6) < 9) return pick(['#4a4642', '#3e3b38'], (n + 1) / 2);
			return pick(['#7a5a40', '#6c5038', '#835f42'], (n + 1) / 2);
		}
		if (ds < STREAM_HALF + 3) return n > 0 ? '#857a62' : '#766c57';
		if (y < FLOOR + 1.5) return pick(['#7f8a4c', '#8f8f52', '#6f7d46'], (n + 1) / 2);
		if (slope > 0.7) return pick(['#7a6a55', '#6c5e4c'], (n + 1) / 2);
		return pick(['#56603a', '#4b5634', '#5e6340'], (n + 1) / 2);
	};
	const cover = (x: number, z: number, y: number, slope: number): number => {
		if (outYard(x, z) < 6 || Math.abs(z - streamZ(x)) < STREAM_HALF + 4) return 0;
		return y > FLOOR + 3 ? 0.7 : 0.35;
	};
	return { height, color, cover };
}

export function buildKiln(_opts: BuildOptions): SiteBuild {
	const g = makeGround();
	const s = startSite('kiln', g, { near: NEAR, cell: 2, far: 16000, farCell: 80, center: [0, 20], seed: 400 });
	const { root, b, forest, cover, rand } = s;
	const labels: Label[] = s.labels;
	// Blender (bx, by, bz) stands at stage (bx, Y0 + bz, -by)
	const at = (bx: number, by: number, up = 0): [number, number, number] => [bx, plane(-by) + up, -by];

	placeGlb(root, '/models/sites/gaya-kiln.glb', 0, Y0, 0);
	labels.push({
		id: 'kiln',
		en: 'The firing kiln',
		ko: '가마',
		at: at(0, 6, 3.5),
		status: 'recorded',
		size: 12,
		note: 'A tunnel kiln climbing the hill: Yeocho-ri A is 13 m long, 1.6 m wide, 1.2 m high inside, its floor about 18°, with no steps and a sharp drop at the firebox. The pots stand on the sloping floor; the fire is fed at the low end and draws up the chamber to the flue',
		noteKo: '언덕을 오르는 굴가마. 창녕 여초리 A호: 길이 13m, 너비 1.6m, 높이 1.2m, 바닥 경사 약 18°'
	});
	labels.push({
		id: 'cold',
		en: 'The cooled kiln, unloaded',
		ko: '식은 가마',
		at: at(6.5, -1.5, 2.5),
		status: 'placed',
		size: 8,
		note: 'Its load set out on the stoke pad: long-necked jars on tall stands, stemmed cups with windows cut in their feet, big jars. Fired hard and blue-grey, the kiln’s ash run green on the shoulders. Wasters go to the dump'
	});
	labels.push({
		id: 'ash',
		en: 'The ash and waster dump',
		ko: '회구부',
		at: at(1.5, -9.5, 2),
		status: 'recorded',
		size: 10,
		note: 'At Yeocho-ri the dump begins about 5 m below the firebox and spreads 25 by 10 m: ash, kiln wall and broken, warped and cracked pots. Archaeologists date the kilns by it'
	});
	labels.push({
		id: 'workshop',
		en: 'The workshop',
		ko: '공방',
		at: at(-8.5, -4, 5),
		status: 'placed',
		size: 8,
		note: 'A pit house with its roof to the ground, as the workshops beside the kilns at Jincheon Samnyong-ri (their count is record; this size is ours). Under the lean-to, the turntable on which a coiled and beaten pot is finished'
	});
	labels.push({ id: 'racks', en: 'Green ware drying', ko: '말리는 그릇', at: at(-8.5, 4, 2.5), status: 'placed', size: 5, note: 'Pots coiled, beaten with anvil and paddle and left to dry before the firing. Yeocho-ri yielded a potter’s clay anvil' });
	labels.push({ id: 'clay', en: 'The clay pit', ko: '흙 거르는 구덩이', at: at(-10.5, -10, 2), status: 'placed', size: 5, note: 'Clay soaked and settled to take out the grit, then trodden. Ours' });
	labels.push({ id: 'wood', en: 'Pine for the next firing', ko: '땔나무', at: at(-8.5, 4.4, 2.5), status: 'placed', size: 5, note: 'A firing burns for days and takes stacks of pine; the hills round the kilns were cut back for it' });

	/* smoke from the flue and the stoke hole, the firebox's glow */
	const flue = at(0, 12.2, 1.1);
	const smoke = smokes([
		[flue[0], flue[1], flue[2], 0.6],
		[0, Y0 + 0.9, -0.2, 0.3]
	]);
	root.add(smoke.mesh);

	/* the way down to the landing on the stream */
	const way = chaikin([[3, 4], [8, 18], [6, 40], [16, 62], [22, 84], LANDING] as P2[], 2, false);
	b.push('path', ribbon(way, 2.2, (x, z) => height(x, z) + 0.1));
	riverStrip(b, STREAM, STREAM_HALF * 2 + 4, 0);
	labels.push({ id: 'landing', en: 'The landing', ko: '나루', at: [LANDING[0], FLOOR + 6, LANDING[1]], status: 'placed', size: 12, note: 'Down to the stream and so to the Nam and the Nakdong, by which the jars went out. Myosa-ri’s link to the river by water is the excavators’ reading; this landing is ours' });

	/* the trees: pine and oak on the hill, cut back round the yard; willows on the stream */
	const nearWay = (x: number, z: number) => way.some(([px, pz]) => Math.abs(px - x) < 6 && Math.abs(pz - z) < 6);
	const clear = (x: number, z: number) => outYard(x, z) < 10 || nearWay(x, z);
	scatterTrees(forest, g, NEAR, 5200, rand, (x, z) => z < streamZ(x) - STREAM_HALF - 30 && height(x, z) > FLOOR + 4 && !clear(x, z), (r) => (r > 0.45 ? 'pine' : 'broad'), [9, 15]);
	scatterTrees(forest, g, NEAR, 1600, rand, (x, z) => z > streamZ(x) + STREAM_HALF + 40 && height(x, z) > FLOOR + 6, (r) => (r > 0.4 ? 'pine' : 'broad'), [9, 14]);
	scatterTrees(forest, g, NEAR, 260, rand, (x, z) => Math.abs(Math.abs(z - streamZ(x)) - STREAM_HALF - 6) < 5, () => 'willow', [7, 11]);
	scatterCover(cover, g, NEAR, 6000, rand, (x, z) => !clear(x, z) && Math.abs(z - streamZ(x)) > STREAM_HALF + 3, 1);

	/* the people: stokers at the firing kiln, a potter at the wheel, sorters at the cold kiln, carriers */
	const folk = new Folk('gaya', height, 400);
	folk.knot(['man', 'man'], 0, 2.2, 0.8, 2, { face: [0, 0], y: Y0 });
	folk.knot(['man'], -2.2, 1.0, 0.2, 1, { face: [-3.2, 1.2], y: Y0 });
	folk.knot(['man'], -3.9 - 0.55, 5 - 0.1, 0.1, 1, { face: [-3.9, 5] });
	folk.knot(['woman', 'man', 'woman'], 6.5, 1.6, 1.4, 3, { face: [6.5, 2.4], y: Y0 });
	folk.knot(['woman', 'man'], -8.5, -1.4, 1.2, 2, { face: [-8.5, 0] });
	folk.knot(['man'], -9.2, 10.4, 0.4, 1, { face: [-10.5, 10] });
	folk.walk(['man', 'woman', 'man'], way, 8, { lane: 0.7, speed: 0.45 });
	folk.knot(['man', 'man', 'woman'], LANDING[0] - 4, LANDING[1] - 3, 4, 4);

	const views: View[] = [
		{ id: 'aerial', en: 'Over the kilns', ko: '전경', pos: [46, Y0 + 26, 52], target: [0, Y0 + 1, 0], fov: 44 },
		{ id: 'stoke', en: 'At the stoke hole', ko: '아궁이', pos: [3.5, Y0 + 1.7, 6.5], target: [0, Y0 + 0.6, -0.5], fov: 52 },
		{ id: 'workshop', en: 'The potter at the turntable', ko: '물레', pos: [-1.5, plane(7) + 1.8, 8.5], target: [-5, plane(4) + 0.6, 4], fov: 50 },
		{ id: 'slope', en: 'Up the kilns', ko: '가마 위로', pos: [14, plane(-2) + 3, 2], target: [2, plane(-10) + 1, -10], fov: 48 },
		{ id: 'valley', en: 'The hill and the stream', ko: '언덕과 냇물', pos: [140, 50, 200], target: [0, Y0, 10], fov: 44 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [0, Y0 + 120, 4], target: [0, Y0, 3], fov: 46 }
	];

	const site = assemble({
		...s,
		labels,
		views,
		center: [0, 20],
		radius: 90,
		haze: '#d6d3c2',
		water: { color: '#4d6660', roughness: 0.2 },
		wardrobe: { dress: 'gaya', x: 34, z: 24, y: height(34, 24), note: 'Gaya working dress: hemp jacket and trousers, the hair bound up' },
		life: { kingdom: 'gaya', people: 0, height, folk, seed: 400, river: STREAM, bank: STREAM_HALF + 4, waterY: 0, boats: 1 }
	});
	site.lamps.push([0, Y0 + 0.4, 0.4]);
	const tick = site.tick.bind(site);
	site.tick = (t, dt) => {
		tick(t, dt);
		smoke.tick(t);
	};
	return site;
}
