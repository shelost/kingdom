import { fbm, noise, smoothstep, type P2, type Bounds } from './geo';
import { ribbon } from './kit';
import { type Ground } from './terrain';
import { lerp, mountainField, pick, riverStrip, startSite, assemble, scatterTrees, scatterCover } from './common';
import { Folk } from './people';
import { placeGlb } from '../glbSwap';
import type { BuildOptions, Label, SiteBuild, View } from './types';

/*
 * A Silla post station (우역, 郵驛) on an official road in the hills west of the capital, in the 6th
 * century: the compound of scripts/blender/silla-post-station.py, its horses, the road and the valley.
 *
 * RECORD, Samguk Sagi 3, King Soji 9 (487): "for the first time post stations were set up in the four
 * directions, and the office in charge was ordered to repair the official roads." King Jinpyeong 6 (584):
 * the Seungbu, the office of carriages and horses. Munmu 8 (668): the king halts at Yokdol station near
 * Chungju and is feasted there.
 * UNKNOWN: no Silla station has been dug or identified; how many horses one kept is not recorded.
 * MEASURED, later: a road of late Silla to Goryeo at Daegu Bongmu-dong, 3–5.2 m wide, its ruts 2 m apart.
 * INVENTION: the compound and everything in it, the valley, the village, the people.
 */

const NEAR: Bounds = { minX: -550, maxX: 550, minZ: -550, maxZ: 550 };
/** The road: along the valley floor, east to the capital, west over the pass. */
const roadZ = (x: number) => 17 + 0.04 * x + 9 * Math.sin(x / 130) * smoothstep(40, 160, Math.abs(x));
const ROAD: P2[] = Array.from({ length: 45 }, (_, i) => {
	const x = -550 + i * 25;
	return [x, roadZ(x)] as P2;
});
/** The stream below the road. */
const streamZ = (x: number) => 70 + 18 * Math.sin(x / 110 + 0.6);
const STREAM: P2[] = Array.from({ length: 15 }, (_, i) => {
	const x = -700 + i * 100;
	return [x, streamZ(x)] as P2;
});

const mountains = mountainField([
	{ x: 0, z: -330, rx: 600, rz: 220, h: 190, seed: 1.9 },
	{ x: -60, z: 420, rx: 620, rz: 230, h: 170, seed: 3.7 },
	{ x: -640, z: 40, rx: 220, rz: 300, h: 210, seed: 5.3 }
]);

const inCompound = (x: number, z: number) => Math.max(Math.abs(x) - 17, Math.abs(z) - 15, 0);

function height(x: number, z: number): number {
	const quiet = smoothstep(4, 50, inCompound(x, z));
	let y = 6 + quiet * (fbm(x / 90, z / 90, 4) * 2.4 + mountains(x, z));
	// the road is cut level across the slope
	const dr = Math.abs(z - roadZ(x));
	if (dr < 6) y = lerp(6 + quiet * mountains(x, roadZ(x)) * 0.6, y, smoothstep(2.6, 6, dr));
	const ds = Math.abs(z - streamZ(x));
	if (ds < 16) y = lerp(2.5, y, smoothstep(5, 16, ds));
	return y;
}

function makeGround(): Ground {
	const color = (x: number, z: number, y: number, slope: number): string => {
		const n = noise(x / 8, z / 8);
		if (inCompound(x, z) < 0.5 && Math.abs(x) < 15.5 && Math.abs(z) < 13) return pick(['#6f5b42', '#7a644a', '#655238'], (n + 1) / 2);
		if (Math.abs(z - streamZ(x)) < 7) return n > 0 ? '#867b63' : '#776d58';
		if (slope > 0.6) return pick(['#6c6352', '#7a705e'], (n + 1) / 2);
		if (y < 12) {
			// paddies and dry fields on the valley floor after the harvest
			const strip = Math.floor((x + 400) / 22) % 3;
			return pick(strip === 0 ? ['#8e7c4e', '#9a8656'] : strip === 1 ? ['#a59060', '#ae9866'] : ['#76804a', '#818a50'], (n + 1) / 2);
		}
		return pick(['#59613d', '#4f5837', '#636943'], (n + 1) / 2);
	};
	const cover = (x: number, z: number, y: number, slope: number): number => {
		if (inCompound(x, z) < 4 || Math.abs(z - roadZ(x)) < 4) return 0;
		return y > 12 ? 0.7 : 0.3;
	};
	return { height, color, cover };
}

export function buildYeok(_opts: BuildOptions): SiteBuild {
	const g = makeGround();
	const s = startSite('yeok', g, { near: NEAR, cell: 3, far: 16000, farCell: 90, center: [0, 10], seed: 487 });
	const { root, b, forest, town, cover, rand } = s;
	const labels: Label[] = s.labels;
	const Y = height(0, 0);
	// Blender (bx, by) stands at stage (bx, -by)
	placeGlb(root, '/models/sites/silla-post-station.glb', 0, Y, 0);

	/* the horses: four in their stalls (two are out on the road), one saddled in the yard */
	const SX = 10.5;
	for (const by of [-3, -1, 3, 5]) placeGlb(root, '/models/sites/post-horse.glb', SX - 0.3, Y, -by, { yaw: Math.PI / 2 });
	placeGlb(root, '/models/sites/post-horse.glb', 4.5, Y, 4.5, { yaw: Math.PI * 0.95 });

	labels.push({
		id: 'station',
		en: 'The station hall',
		ko: '역사',
		at: [-3, Y + 7.5, -6],
		status: 'placed',
		size: 9,
		note: 'Record: in 487 King Soji “for the first time set up post stations in the four directions” and had the official roads repaired. No Silla station has been dug, so this hall, its three bays and its thatch are ours',
		noteKo: '기록: 487년 소지 마립간이 처음으로 사방에 우역을 두고 관도를 수리하게 했다. 신라 역사(驛舍)는 발굴된 바 없어 이 건물은 창작'
	});
	labels.push({ id: 'stable', en: 'The stable', ko: '마구간', at: [10.5, Y + 5, -2], status: 'placed', size: 8, note: 'How many horses a Silla station kept is not recorded; six stalls here. From 584 the Seungbu, the office of carriages and horses, had charge of them (record)' });
	labels.push({ id: 'tablets', en: 'The clerk’s tablets', ko: '목간', at: [-0.4, Y + 2.2, -3], status: 'recorded', size: 3, note: 'Silla wrote its tags and orders on wooden slips about 20 cm long (the 6th-century tablets of Haman Seongsan Sanseong). The mapae, the horse tally of the courier, is Joseon (1414) and is not shown' });
	labels.push({ id: 'drum', en: 'The drum', ko: '북', at: [3.2, Y + 3, 10.9], status: 'placed', size: 3, note: 'Struck when a courier is sighted, to ready the next horse. Ours' });
	labels.push({ id: 'store', en: 'The fodder store', ko: '창고', at: [-11, Y + 6, -7.5], status: 'placed', size: 5, note: 'Raised on posts against damp and rats, as the bugyeong of the north and the raised stores of the south were (record of the form; this one ours)' });
	labels.push({ id: 'road', en: 'The official road', ko: '관도', at: [-60, Y + 8, roadZ(-60)], status: 'recorded', size: 30, note: 'Record: the roads were ordered repaired in 487. Its width (4 m) and the 2 m cart gauge follow a later Silla road dug at Daegu Bongmu-dong' });

	/* the road with its ruts, and the lane in through the gate */
	b.push('path', ribbon(ROAD, 4.2, (x, z) => height(x, z) + 0.08));
	for (const off of [-1, 1]) b.push('path', ribbon(ROAD.map(([x, z]) => [x, z + off] as P2), 0.35, (x, z) => height(x, z) + 0.11));
	b.push('path', ribbon([[0, 12.4], [0, 15]] as P2[], 3.4, (x, z) => height(x, z) + 0.09));
	riverStrip(b, STREAM, 10, 2.2);

	/* a hamlet down the road, the station's people and its fields */
	for (let k = 0; k < 14; k++) {
		const x = -120 + rand() * 60;
		const z = roadZ(x) + 14 + rand() * 30;
		if (Math.abs(z - streamZ(x)) < 12) continue;
		town.add(x, height(x, z), z, (rand() - 0.5) * 0.4, 6 + rand() * 2, 4.5 + rand() * 1.5, 3.4, true);
	}
	labels.push({ id: 'hamlet', en: 'The station’s hamlet', ko: '역촌', at: [-90, Y + 12, roadZ(-90) + 28], status: 'placed', size: 30, note: 'Later stations had households bound to serve them (Goryeo); in Silla this is unrecorded. Ours' });

	/* trees: pine and oak on the hills, a zelkova at the gate, willows on the stream */
	const keep = (x: number, z: number) => inCompound(x, z) < 6 || Math.abs(z - roadZ(x)) < 6;
	scatterTrees(forest, g, NEAR, 5600, rand, (x, z) => height(x, z) > 14 && !keep(x, z), (r) => (r > 0.4 ? 'pine' : 'broad'), [9, 15]);
	scatterTrees(forest, g, NEAR, 240, rand, (x, z) => Math.abs(Math.abs(z - streamZ(x)) - 7) < 3, () => 'willow', [7, 11]);
	forest.add('zelkova', 13, height(13, 21.5), 21.5, 10);
	scatterCover(cover, g, NEAR, 5000, rand, (x, z) => !keep(x, z), 1);

	/* the people: a courier riding in, another riding out, the grooms, the clerk, travellers on the road */
	const folk = new Folk('silla', height, 487);
	folk.walk(['rider'], ROAD.slice(14, 23), 1, { lane: 0, speed: 1.6 });
	folk.walk(['rider'], [...ROAD.slice(22, 34)].reverse(), 1, { lane: 0, speed: 1.4 });
	folk.walk(['man', 'woman', 'man', 'man'], ROAD, 12, { lane: 1.2, speed: 0.5 });
	folk.knot(['man'], 5.4, 5.6, 0.2, 1, { face: [4.5, 4.5] });
	folk.knot(['man', 'man'], 8.2, -1, 1.5, 2, { face: [10.5, -1] });
	folk.knot(['official'], -0.4, -3.4, 0.1, 1, { face: [-0.4, -2.7], y: Y + 0.45 });
	folk.knot(['official', 'man'], 0.5, -0.5, 1.2, 2, { face: [-3, -6] });
	folk.knot(['woman'], -9, 7.2, 0.2, 1, { face: [-9, 6] });

	const views: View[] = [
		{ id: 'aerial', en: 'Over the station and the road', ko: '전경', pos: [55, Y + 38, 70], target: [0, Y, 0], fov: 44 },
		{ id: 'gate', en: 'At the gate', ko: '문 앞', pos: [-3, Y + 1.7, 24], target: [0, Y + 2, 2], fov: 52 },
		{ id: 'yard', en: 'In the yard', ko: '마당', pos: [-4, Y + 1.7, 6], target: [10, Y + 1.2, -1], fov: 54 },
		{ id: 'hall', en: 'The hall and the clerk', ko: '역사', pos: [2, Y + 1.8, 2.5], target: [-3, Y + 2, -6], fov: 50 },
		{ id: 'valley', en: 'The road through the valley', ko: '길과 골짜기', pos: [-220, 70, 140], target: [0, 8, 10], fov: 44 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [0, Y + 90, 4], target: [0, Y, 3], fov: 46 }
	];

	return assemble({
		...s,
		labels,
		views,
		center: [0, 10],
		radius: 120,
		haze: '#d8d2c2',
		water: { color: '#56706a', roughness: 0.25 },
		wardrobe: { dress: 'silla', x: -44, z: -4, y: height(-44, -4), note: 'Silla on the road: the courier in a riding jacket and trousers, the clerk in his cap of office' },
		life: { kingdom: 'silla', people: 0, height, folk, seed: 487 }
	});
}
