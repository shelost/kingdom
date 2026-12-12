import { fbm, noise, smoothstep, chaikin, type P2, type Bounds } from './geo';
import { ribbon } from './kit';
import { type Ground } from './terrain';
import { lerp, mountainField, pick, riverStrip, startSite, assemble, scatterTrees, scatterCover } from './common';
import { Folk } from './people';
import { placeGlb } from '../glbSwap';
import type { BuildOptions, Label, SiteBuild, View } from './types';

/**
 * A Mahan sodo (蘇塗) of the 3rd century, set on the plain near Iksan after the Yeongdeung-dong rings: a low
 * rise ringed by three ditches, the great pole hung with bells and a drum, bird poles, the Heaven Lord's
 * gear and the offerings; outside the ditches, the village of earth houses entered from the roof. A
 * fugitive comes in across the ditches; the men chasing him stop at the outer one.
 *
 * RECORD: Records of the Three Kingdoms 30 (the separate town, the great tree, bells and drum, the
 * fugitives not returned; the Heaven Lord; houses like grave mounds with the door on top; beads as
 * treasure). READING: Lee Jong-cheol (2023) on Yeongdeung-dong and Seoktaek-ri as sodo. INVENTION: the
 * ring's size (outer ditch 38 m across), the pole's height, the village and its plan.
 */

const NEAR: Bounds = { minX: -420, maxX: 420, minZ: -420, maxZ: 420 };
/** The rise's top, where the glb's origin stands. */
const TOP = 6.5;
const PLAIN = TOP - 1.5;
/** Keep these the same as DITCHES and VILLAGE in mahan-sodo.py (the village at Blender (62, -8)). */
const DITCHES = [11, 15, 19];
const DITCH_HALF = 0.8;
const DITCH_DEPTH = 0.8;
const VILLAGE: P2 = [62, 8];

const mountains = mountainField([
	{ x: 60, z: -520, rx: 500, rz: 200, h: 120, seed: 2.7 },
	{ x: -520, z: 100, rx: 220, rz: 420, h: 90, seed: 5.1 }
]);
const streamX = (z: number) => -95 + 22 * Math.sin(z / 110);
const STREAM: P2[] = Array.from({ length: 11 }, (_, i) => {
	const z = -500 + i * 100;
	return [streamX(z), z] as P2;
});

/** The village's ground: flat at the plain within its yard. */
const villageOut = (x: number, z: number) => Math.max(Math.abs(x - VILLAGE[0] - 9) - 22, Math.abs(z - VILLAGE[1] - 1) - 18, 0);

function height(x: number, z: number): number {
	const r = Math.hypot(x, z);
	let y = lerp(TOP, PLAIN, smoothstep(22, 30, r));
	for (const d of DITCHES) {
		const t = Math.abs(r - d) / DITCH_HALF;
		if (t < 1) y -= DITCH_DEPTH * (0.5 + 0.5 * Math.cos(t * Math.PI));
	}
	const quiet = smoothstep(32, 60, r) * smoothstep(0, 16, villageOut(x, z));
	y += quiet * (fbm(x / 90, z / 90, 4) * 1.6 + mountains(x, z));
	const ds = Math.abs(x - streamX(z));
	if (ds < 14) y = lerp(PLAIN - 1.8, y, smoothstep(5, 14, ds));
	return y;
}

function makeGround(): Ground {
	const color = (x: number, z: number, y: number, slope: number): string => {
		const k = (noise(x / 6, z / 6) + 1) / 2;
		const r = Math.hypot(x, z);
		if (DITCHES.some((d) => Math.abs(r - d) < DITCH_HALF)) return pick(['#5a4430', '#4e3b2a'], k);
		if (r < 20) return pick(['#7d7048', '#867a50', '#76693f'], k); // the sanctuary's grass, trodden
		if (villageOut(x, z) < 1) return pick(['#7a654a', '#6f5c42', '#84704f'], k);
		if (Math.abs(x - streamX(z)) < 7) return '#6d6a55';
		if (slope > 0.5) return pick(['#6c604a', '#5e5442'], k);
		if (y < PLAIN + 3) {
			// paddies and dry fields on the plain
			const strip = Math.floor((x + 1000) / 26 + Math.floor((z + 1000) / 34)) % 3;
			return strip === 0 ? pick(['#8a9150', '#7f8848'], k) : strip === 1 ? pick(['#9b9a5c', '#a3a062'], k) : pick(['#6f7a44', '#76814a'], k);
		}
		return pick(['#56603a', '#4b5634', '#5e6340'], k);
	};
	const cover = (x: number, z: number, y: number): number => {
		if (Math.hypot(x, z) < 32 || villageOut(x, z) < 6) return 0;
		return y > PLAIN + 6 ? 0.7 : 0.25;
	};
	return { height, color, cover };
}

export function buildSodo(_opts: BuildOptions): SiteBuild {
	const g = makeGround();
	const s = startSite('sodo', g, { near: NEAR, cell: 1.5, far: 16000, farCell: 80, center: [20, 0], seed: 280 });
	const { root, b, forest, cover, rand } = s;
	const labels: Label[] = s.labels;

	placeGlb(root, '/models/sites/mahan-sodo.glb', 0, TOP, 0);

	labels.push({ id: 'pole', en: 'The great tree', ko: '큰 나무', at: [0, TOP + 10, 0], status: 'recorded', size: 12, note: 'Records of the Three Kingdoms 30: “Each country has a separate town, called a sodo. They set up a great tree, hang bells and a drum on it, and serve the spirits.” A pit where a great tree stood lies inside the rings at Iksan Yeongdeung-dong. The height, the crossbar and how the bells hang are ours', noteKo: '“별읍이 있어 소도라 한다. 큰 나무를 세우고 방울과 북을 매달아 귀신을 섬긴다.” 높이와 매단 모양은 창작' });
	labels.push({ id: 'ditches', en: 'The rings of ditches', ko: '환호', at: [DITCHES[2], TOP + 2.5, 0], status: 'excavated', size: 9, note: 'Rings of ditches round a central pit at Yeongdeung-dong (2nd–3rd c.) and a ditched ring with a post at its middle at Hongseong Seoktaek-ri, read as sodo by Lee Jong-cheol (2023). Their diameters are not known to us; these three, the outer 38 m across, are ours. There is no wall and no gate: the ditch is the line' });
	labels.push({ id: 'refuge', en: 'Not given back', ko: '돌려보내지 않는다', at: [-DITCHES[2] - 4, PLAIN + 4, 12], status: 'recorded', size: 8, note: '“All who flee into it are not returned, and so they are fond of thieving” (諸亡逃至其中 皆不還之). The Chinese writer complains of it; the chronicle reads it as the first limit on a chief' });
	labels.push({ id: 'birds', en: 'Bird poles', ko: '새 장대', at: [4, TOP + 5, -3.5], status: 'placed', size: 6, note: 'Wooden birds were found at Gwangju Sinchang-dong and Nonsan Majeon-ri; their sizes and how they were set up are not known. The forked pole with a bird at each tip follows the Daejeon bronze, a reading' });
	labels.push({ id: 'gear', en: 'The Heaven Lord’s gear', ko: '천군의 의기', at: [2.4, TOP + 2, 2.2], status: 'excavated', size: 6, note: 'An eight-bell rattle (14.3 cm, Yesan Deoksan), pole-top bells (14.9 cm), a fine-line mirror (14.6 cm, Hwasun Daegok-ri); a ten-string instrument (77.2 × 28.2 cm), lacquered vessels and a willow drum from the Sinchang-dong wetland; bird-shaped vessels; bead strings, “for they value beads, not gold.” By the 3rd century the bronzes would be heirlooms; laying them out here is ours' });
	labels.push({ id: 'sherds', en: 'Pots broken in the ditch', ko: '깨뜨린 토기', at: [DITCHES[0], TOP + 1.5, -3], status: 'placed', size: 5, note: 'Smashed pots in the ditch fill, read as a rite of breaking (Lee 2023)' });
	labels.push({ id: 'village', en: 'Houses like grave mounds', ko: '무덤 같은 집', at: [VILLAGE[0] + 6, PLAIN + 5, VILLAGE[1]], status: 'recorded', size: 9, note: '“They make thatched earth houses shaped like grave mounds, with the door at the top” (Records of the Three Kingdoms 30). How big, and how many, is ours' });

	/* the way from the village to the rise, the field paths */
	const way = chaikin([[VILLAGE[0] - 4, VILLAGE[1]], [44, 6], [30, 3], [21, 1], [8, 0]] as P2[], 2, false);
	b.push('path', ribbon(way, 1.6, (x, z) => height(x, z) + 0.06));
	riverStrip(b, STREAM, 12, PLAIN - 1.2);

	/* trees: a few big zelkovas and pines on the plain's edges, the hills wooded; none inside the rings */
	const nearWay = (x: number, z: number) => way.some(([px, pz]) => Math.abs(px - x) < 5 && Math.abs(pz - z) < 5);
	const clear = (x: number, z: number) => Math.hypot(x, z) < 30 || villageOut(x, z) < 8 || nearWay(x, z) || Math.abs(x - streamX(z)) < 9;
	scatterTrees(forest, g, NEAR, 3600, rand, (x, z) => !clear(x, z) && height(x, z) > PLAIN + 6, (r) => (r > 0.45 ? 'pine' : 'broad'), [9, 15]);
	scatterTrees(forest, g, NEAR, 90, rand, (x, z) => !clear(x, z) && height(x, z) < PLAIN + 3 && rand() < 0.4, (r) => (r > 0.5 ? 'zelkova' : 'willow'), [10, 16]);
	scatterCover(cover, g, NEAR, 4000, rand, (x, z) => !clear(x, z), 1);

	/* the people: the rite at the pole, the fugitive crossing the ditches, the chief's men stopped outside */
	const folk = new Folk('baekje', height, 280);
	folk.knot(['woman'], 2.2, 3.4, 0.1, 1, { face: [2.4, 2.2] });
	folk.knot(['man', 'woman', 'man', 'woman', 'man'], 0, 0, 4.2, 5, { face: [0, 0] });
	folk.walk(['man'], chaikin([[-34, 16], [-22, 10], [-15, 7], [-8, 4], [-4, 2]] as P2[], 2, false), 1, { lane: 0.2, speed: 0.5 });
	folk.knot(['guard', 'guard', 'guard'], -DITCHES[2] - 3.5, 9, 2.2, 3, { face: [0, 0] });
	folk.knot(['man', 'woman', 'woman'], VILLAGE[0] + 3, VILLAGE[1] - 4, 3, 3);
	folk.knot(['woman', 'man'], VILLAGE[0] + 15, VILLAGE[1] + 6, 2, 2);
	folk.walk(['woman', 'man'], way, 3, { lane: 0.6, speed: 0.4 });

	const views: View[] = [
		{ id: 'aerial', en: 'Over the sodo', ko: '전경', pos: [46, TOP + 30, 54], target: [8, TOP, 0], fov: 44 },
		{ id: 'pole', en: 'At the foot of the great tree', ko: '큰 나무 아래', pos: [6.5, TOP + 1.7, 7], target: [0, TOP + 5, 0], fov: 56 },
		{ id: 'gear', en: 'The Heaven Lord’s mat', ko: '천군의 자리', pos: [4.2, TOP + 1.5, 4.6], target: [2.2, TOP + 0.1, 2.2], fov: 42 },
		{ id: 'ditch', en: 'At the outer ditch', ko: '바깥 도랑', pos: [-27, PLAIN + 1.7, 14], target: [0, TOP + 2, 0], fov: 50 },
		{ id: 'village', en: 'The village of mounds', ko: '마을', pos: [48, PLAIN + 3, 26], target: [VILLAGE[0] + 6, PLAIN, VILLAGE[1]], fov: 50 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [20, TOP + 110, 2], target: [20, TOP, 0], fov: 46 }
	];

	return assemble({
		...s,
		labels,
		views,
		center: [20, 0],
		radius: 70,
		haze: '#d8d6c6',
		water: { color: '#5a6c5e', roughness: 0.25 },
		wardrobe: { dress: 'baekje', x: 30, z: -30, y: height(30, -30), note: 'Mahan dress: the record has hemp and silk, leather shoes, and beads sewn on clothes or hung from the ears and neck; Baekje dress stands in' },
		life: { kingdom: 'baekje', people: 0, height, folk, seed: 280, river: STREAM, bank: 10, waterY: PLAIN - 1.2, boats: 0 }
	});
}
