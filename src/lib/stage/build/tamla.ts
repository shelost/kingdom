import { fbm, noise, smoothstep, chaikin, type P2, type Bounds } from './geo';
import { ribbon, flat } from './kit';
import { type Ground } from './terrain';
import { lerp, mountainField, pick, startSite, assemble, scatterTrees, scatterCover } from './common';
import { Folk } from './people';
import { placeGlb } from '../glbSwap';
import { smokes } from './ironworks';
import type { BuildOptions, Label, SiteBuild, View } from './types';

/**
 * A Tamla shore village of the 2nd–3rd century after Samyang-dong, on Jeju's north shore: round pit houses
 * in rings round their yards, raised stores, a well, cattle and pigs in pens, a boat drawn up for the
 * crossing to the Han markets, nets drying, dolmens apart to the south; the black lava shore, the fields
 * without walls, Halla behind.
 *
 * RECORD: Records of the Three Kingdoms 30 on Juho (shaved heads, leather tops and nothing below, cattle
 * and pigs, boats to trade with the Han). MEASURED: Samyang-dong (236 round houses, raised stores, glass
 * beads, graves apart), Yongdam-dong, the Sanjihang coins. LATER and left out: the stone-walled houses,
 * the field walls, the teu raft, the divers, the stone grandfathers, the oranges. INVENTION: sizes and plan.
 */

const NEAR: Bounds = { minX: -460, maxX: 460, minZ: -420, maxZ: 520 };
const Y0 = 1.6;
/** Keep the same as SHORE_Y and GROUPS in tamla-village.py (stage z = -Blender y). */
const SHORE = 34;
const GROUPS: [number, number][] = [
	[-18, -4],
	[6, -10],
	[16, 12]
];

const mountains = mountainField([
	// Halla, its long slope rising south; a few oreum (side cones) on the way up
	{ x: 0, z: 9000, rx: 9000, rz: 8500, h: 1900, seed: 1.9 },
	{ x: -380, z: 420, rx: 90, rz: 90, h: 70, seed: 3.3 },
	{ x: 300, z: 600, rx: 120, rz: 110, h: 90, seed: 4.4 },
	{ x: 120, z: 380, rx: 60, rz: 60, h: 40, seed: 6.1 }
]);

const yardOut = (x: number, z: number) => Math.max(Math.abs(x + 1) - 34, Math.abs(z - 4) - 44, 0);

function height(x: number, z: number): number {
	const quiet = smoothstep(0, 30, yardOut(x, z));
	let y = Y0 + quiet * (fbm(x / 80, z / 80, 4) * 2 + Math.max(0, z - 50) * 0.03 + mountains(x, z));
	// the shore: the ground falls to a black lava beach and the sea to the north
	const shoreZ = -SHORE - 3 - 8 * Math.sin(x / 70) * smoothstep(30, 60, Math.abs(x));
	const d = shoreZ - z;
	if (d > 0) y = lerp(y, -2.2 - d * 0.02, smoothstep(0, 16, d));
	return y;
}

function makeGround(): Ground {
	const color = (x: number, z: number, y: number, slope: number): string => {
		const k = (noise(x / 6, z / 6) + 1) / 2;
		if (y < 1.0) return pick(['#26231f', '#33302a', '#1e1c19'], k); // the lava shore
		if (yardOut(x, z) < 1) {
			if (GROUPS.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 6)) return pick(['#6a5640', '#74604a'], k);
			return pick(['#5d5a3a', '#666240', '#56553a'], k);
		}
		if (slope > 0.5) return pick(['#3e3a32', '#4a463c'], k);
		if (z > 50 && y < 60) {
			// fields without walls: barley, millet, beans
			const strip = Math.floor((x + 1000) / 22 + Math.floor((z + 1000) / 30)) % 3;
			return strip === 0 ? pick(['#8f8a52', '#9a9558'], k) : strip === 1 ? pick(['#74793f', '#7c8246'], k) : pick(['#5e4a34', '#66503a'], k);
		}
		return pick(['#55603a', '#4c5634', '#5f6640'], k);
	};
	const cover = (x: number, z: number, y: number): number => {
		if (yardOut(x, z) < 6 || y < 1.4) return 0;
		return y > 60 ? 0.7 : 0.45;
	};
	return { height, color, cover };
}

export function buildTamla(_opts: BuildOptions): SiteBuild {
	const g = makeGround();
	const s = startSite('tamla', g, { near: NEAR, cell: 2, far: 18000, farCell: 90, center: [0, 0], seed: 250 });
	const { root, b, forest, cover, rand } = s;
	const labels: Label[] = s.labels;

	placeGlb(root, '/models/sites/tamla-village.glb', 0, Y0, 0);
	// a string of wuzhu by the boat for the Han markets: wuzhu are dug at Sanji harbour, Jeju (the money builder's prop)
	placeGlb(root, '/models/props/wuzhu-coins.glb', -4.3, Y0 + 0.02, -30.2, { yaw: 0.5 });
	// the cattle in their pen (Blender (-8, -20) is stage (-8, 20))
	for (const [x, z, yaw] of [
		[-10.5, 19, 0.4],
		[-6, 21.5, 2.6],
		[-8, 17.8, -1.2]
	])
		placeGlb(root, '/models/sites/goguryeo-ox.glb', x, Y0, z, { yaw });

	labels.push({ id: 'houses', en: 'Round houses round a yard', ko: '둥근 움집', at: [GROUPS[0][0], Y0 + 6, GROUPS[0][1]], status: 'excavated', size: 10, note: 'Samyang-dong: 236 round pit houses over 18,363 m², from the 10th century BCE to the 2nd century CE, standing in groups round small yards. Their size at Jeju is not known to us; these, about 5 m across under thatch to the ground, are ours', noteKo: '삼양동: 둥근 움집 236기, 기원전 10세기~기원후 2세기. 지름은 미상, 여기의 5m는 창작' });
	labels.push({ id: 'stores', en: 'Raised stores', ko: '고상창고', at: [-2.5, Y0 + 5, 5.2], status: 'excavated', size: 7, note: 'Raised-post storehouses at Samyang-dong and Yongdam-dong. Three by three metres, floors 1.2 m up, is ours' });
	labels.push({ id: 'cattle', en: 'Cattle and pigs', ko: '소와 돼지', at: [0, Y0 + 4, 22], status: 'recorded', size: 8, note: 'Records of the Three Kingdoms 30: “they raise cattle and pigs well.” The pigs are black; the cattle here are the mainland’s yellow ox. Horse bones come from Jongdal-ri (about 100 BCE–100 CE), but the record names no horses, and the great horse ranches are Mongol (1276)' });
	labels.push({ id: 'boat', en: 'A boat for the Han markets', ko: '한의 시장으로 가는 배', at: [-6, Y0 + 3, -SHORE + 3], status: 'recorded', size: 8, note: '“They go back and forth by boat, and trade in the markets of the Han” (Records of the Three Kingdoms 30). Han wuzhu and eleven Wang Mang coins came up at Sanjihang. What the boat was like is not known: a dugout with a plank along each side is ours. Not the teu raft, which is first written of in 1530' });
	labels.push({ id: 'nets', en: 'Nets and sinkers', ko: '그물과 그물추', at: [9, Y0 + 3.5, -SHORE + 6], status: 'placed', size: 6, note: 'Stone net sinkers, spindle whorls and shell middens of abalone and turban shell with deer and boar bone are the shore’s finds. The divers of later Jeju are first written of in 1629' });
	labels.push({ id: 'dolmens', en: 'Dolmens, apart', ko: '고인돌', at: [2, Y0 + 3, 44], status: 'excavated', size: 8, note: 'Samyang-dong kept its graves apart from the houses. Jeju’s dolmens are low, of black basalt, the capstone on a ring of standing stones' });
	labels.push({ id: 'people', en: 'Shaved heads, leather tops', ko: '깎은 머리, 가죽 윗옷', at: [GROUPS[1][0], Y0 + 4, GROUPS[1][1]], status: 'recorded', size: 6, note: 'Records of the Three Kingdoms 30 on Juho: “they are small, and shave their heads like the Xianbei; they wear leather, a top and nothing below.” The figures here wear the stage’s Tamla dress, not yet this' });
	labels.push({ id: 'halla', en: 'Halla', ko: '한라산', at: [0, 500, 3000], status: 'survey', size: 20, note: 'The island’s mountain, 1,950 m, rising behind every Tamla village' });

	/* smoke from the yards' hearths */
	const smoke = smokes(GROUPS.map(([x, z]) => [x, Y0 + 0.6, z, 0.35] as [number, number, number, number]));
	root.add(smoke.mesh);

	/* paths: between the yards, down to the shore, up to the fields and the graves */
	const lane = chaikin([[-6, -SHORE + 4], [-8, -18], [-18, -4], [-4, 2], [6, -10], [8, 2], [16, 12], [6, 30], [2, 44], [0, 70]] as P2[], 2, false);
	b.push('path', ribbon(lane, 1.5, (x, z) => height(x, z) + 0.05));
	// the sea to the north: one sheet at sea level, the shore's ground hiding its landward edge
	b.push('water', flat([[-9000, -30], [9000, -30], [9000, -9000], [-9000, -9000]] as P2[], 0));

	/* trees: few; scrub and low broadleaf on the lava, pines up the slope */
	const nearLane = (x: number, z: number) => lane.some(([px, pz]) => Math.abs(px - x) < 4 && Math.abs(pz - z) < 4);
	const clear = (x: number, z: number) => yardOut(x, z) < 10 || nearLane(x, z) || height(x, z) < 1.6;
	scatterTrees(forest, g, NEAR, 1800, rand, (x, z) => !clear(x, z) && (z < 40 || height(x, z) > 50), (r) => (r > 0.6 ? 'pine' : 'broad'), [6, 10]);
	scatterCover(cover, g, NEAR, 5000, rand, (x, z) => !clear(x, z), 1);

	/* the people */
	const folk = new Folk('tamla', height, 250);
	for (const [gx, gz] of GROUPS) folk.knot(['woman', 'man', 'woman'], gx, gz, 2.6, 3, { face: [gx, gz] });
	folk.knot(['man', 'man'], -6, -SHORE + 6, 2, 2, { face: [-6, -SHORE + 3] });
	folk.knot(['woman', 'woman'], 9, -SHORE + 8, 1.5, 2, { face: [9, -SHORE + 6] });
	folk.knot(['man'], 10, 26.5, 0.2, 1, { face: [10, 24] });
	folk.walk(['woman', 'man', 'woman', 'man'], lane, 6, { lane: 0.5, speed: 0.4 });

	const views: View[] = [
		{ id: 'aerial', en: 'Over the village', ko: '전경', pos: [50, 34, -70], target: [0, Y0, 4], fov: 44 },
		{ id: 'yard', en: 'In a yard', ko: '마당', pos: [-12, Y0 + 1.7, -8], target: [-20, Y0 + 1.4, -2], fov: 56 },
		{ id: 'shore', en: 'The boat on the shore', ko: '바닷가의 배', pos: [4, Y0 + 2, -24], target: [-6, Y0 + 0.5, -32], fov: 50 },
		{ id: 'sea', en: 'From the sea, Halla behind', ko: '바다에서, 한라산', pos: [-20, 6, -140], target: [0, 40, 400], fov: 44 },
		{ id: 'pens', en: 'The pens', ko: '우리', pos: [2, Y0 + 2.2, 14], target: [0, Y0 + 0.4, 23], fov: 52 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [0, 140, 4], target: [0, 0, 4], fov: 46 }
	];

	const SEA: P2[] = Array.from({ length: 11 }, (_, i) => [-500 + i * 100, -SHORE - 120] as P2);
	const site = assemble({
		...s,
		labels,
		views,
		center: [0, 4],
		radius: 80,
		haze: '#d3d8d8',
		water: { color: '#3f5f66', roughness: 0.15 },
		wardrobe: { dress: 'tamla', x: 46, z: 8, y: height(46, 8), note: 'Tamla dress as the stage draws it. The record has shaved heads and leather: a top and nothing below' },
		life: { kingdom: 'tamla', people: 0, height, folk, seed: 250, river: SEA, bank: 60, waterY: 0, boats: 2 }
	});
	const tick = site.tick.bind(site);
	site.tick = (t, dt) => {
		tick(t, dt);
		smoke.tick(t);
	};
	return site;
}
