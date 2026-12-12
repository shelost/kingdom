import { fbm, noise, smoothstep, chaikin, type P2, type Bounds } from './geo';
import { ribbon } from './kit';
import { type Ground } from './terrain';
import { mountainField, pick, startSite, assemble, scatterTrees, scatterCover } from './common';
import { Folk } from './people';
import { placeGlb } from '../glbSwap';
import { smokes } from './ironworks';
import type { BuildOptions, Label, SiteBuild, View } from './types';

/*
 * A Goguryeo farmstead on the Anak plain of Hwanghae in the 4th century, its yard after the household
 * scenes painted in Anak Tomb no. 3 (357): scripts/blender/goguryeo-farmstead.py for the kitchen, the
 * meat store, the sheds, the byre, the stable, the mill and the fence; the house, the well and the raised
 * store are their own models (goguryeo-house.py, goguryeo-well.py, goguryeo-bugyeong.py); the ox, the
 * horses and the ox-cart are the vehicle builders'.
 *
 * RECORD: the murals' kitchen, meat store, carriage shed, well, mill, byre and stable; the Records of
 * the Three Kingdoms on the bugyeong, "each house has its own small store". READING: the treadle pestle,
 * the sideways flue. INVENTION: every size and the plan (the murals draw at the scale of rank), the
 * thatch, the fields and the people at work.
 */

const NEAR: Bounds = { minX: -500, maxX: 500, minZ: -500, maxZ: 500 };
/** The lane south from the gate to the road across the plain. */
const LANE: P2[] = chaikin([[0, 12.5], [2, 30], [-4, 60], [6, 110], [0, 160]] as P2[], 2, false);
const yardOut = (x: number, z: number) => Math.max(Math.abs(x) - 18.5, Math.abs(z) - 13.5, 0);

const mountains = mountainField([
	// the low hills that ring the Anak plain, far off; Guwolsan to the west
	{ x: -900, z: -300, rx: 380, rz: 600, h: 320, seed: 2.6 },
	{ x: 300, z: -800, rx: 700, rz: 250, h: 160, seed: 4.8 },
	{ x: 800, z: 500, rx: 300, rz: 400, h: 120, seed: 7.1 }
]);

function height(x: number, z: number): number {
	const quiet = smoothstep(2, 40, yardOut(x, z));
	return 5 + quiet * (fbm(x / 140, z / 140, 3) * 1.4 + mountains(x, z));
}

function makeGround(): Ground {
	const color = (x: number, z: number, y: number, slope: number): string => {
		const n = noise(x / 7, z / 7);
		// the yard: beaten earth, darker by the byre and the stable
		if (yardOut(x, z) < 0.5 && Math.abs(x) < 17.5 && Math.abs(z) < 12.5) return x > 9 ? pick(['#5a4a36', '#4f4230'], (n + 1) / 2) : pick(['#7c6a4e', '#857154', '#74624a'], (n + 1) / 2);
		if (slope > 0.5) return pick(['#6a6452', '#777060'], (n + 1) / 2);
		if (yardOut(x, z) < 6) return pick(['#6f7a45', '#7a824c'], (n + 1) / 2);
		// millet and bean fields after harvest, in long strips, and the garden by the house
		const strip = Math.floor((z + 500) / 16) % 4;
		return pick(
			strip === 0 ? ['#a08a56', '#ab955e'] : strip === 1 ? ['#8a7444', '#937c4a'] : strip === 2 ? ['#76804a', '#808a52'] : ['#6e5a3c', '#786342'],
			(n + 1) / 2
		);
	};
	const cover = (x: number, z: number, y: number, slope: number): number => (yardOut(x, z) < 3 ? 0 : mountains(x, z) > 8 ? 0.7 : 0.15);
	return { height, color, cover };
}

export function buildFarmstead(_opts: BuildOptions): SiteBuild {
	const g = makeGround();
	const s = startSite('farmstead', g, { near: NEAR, cell: 3, far: 16000, farCell: 90, center: [0, 10], seed: 357 });
	const { root, b, forest, town, cover, rand } = s;
	const labels: Label[] = s.labels;
	const Y = height(0, 0);
	// Blender (bx, by) stands at stage (bx, -by); every model's front is Blender's -y, the stage's +z (south)
	placeGlb(root, '/models/sites/goguryeo-farmstead.glb', 0, Y, 0);
	placeGlb(root, '/models/stages/goguryeo-house.glb', 0, Y, -7);
	placeGlb(root, '/models/stages/goguryeo-well.glb', -3, Y, 5);
	placeGlb(root, '/models/stages/goguryeo-bugyeong.glb', 7.5, Y, -8.5);
	placeGlb(root, '/models/vehicles/ox-cart.glb', 8, Y, -3.5, { yaw: 0.15 });
	// the house prop builder's pieces (static/models/props, true size): jars by the kitchen, querns by the
	// mill, a woman's loom before the house, the iron tools racked in the carriage shed
	placeGlb(root, '/models/props/storage-jars.glb', -7.6, Y, -4.2, { yaw: Math.PI / 2 });
	placeGlb(root, '/models/props/querns.glb', -7.2, Y, 8.6, { yaw: 0.3 });
	placeGlb(root, '/models/props/loom.glb', 4.6, Y, -2.6, { yaw: -0.2 });
	placeGlb(root, '/models/props/farm-tools.glb', 15.4, Y, -5.4, { yaw: -Math.PI / 2 });
	for (const z of [0, 1.8, 3.6]) placeGlb(root, '/models/sites/goguryeo-ox.glb', 12.7, Y, z, { yaw: Math.PI / 2 });
	for (const z of [8.1, 9.9]) placeGlb(root, '/models/sites/post-horse.glb', 12.8, Y, z, { yaw: Math.PI / 2 });

	labels.push({
		id: 'kitchen',
		en: 'The kitchen',
		ko: '부엌',
		at: [-11, Y + 5, -6.5],
		status: 'recorded',
		size: 6,
		note: 'Anak Tomb no. 3: one woman at a great steamer on the cauldron, one feeding the fire, one setting out dishes. The flue run sideways to a chimney is the murals’ and the ondol’s way; the building’s size is ours',
		noteKo: '안악3호분 벽화: 시루 앞의 여인, 아궁이에 불을 지피는 여인, 상을 차리는 여인'
	});
	labels.push({ id: 'meat', en: 'The meat store', ko: '고깃간', at: [-11, Y + 4.4, 0], status: 'recorded', size: 5, note: 'In the mural the carcasses of a roe deer, a pig and a dog hang from hooks on a beam' });
	labels.push({ id: 'cart', en: 'The carriage shed and the ox-cart', ko: '차고', at: [12, Y + 5, -6], status: 'recorded', size: 7, note: 'The mural’s shed holds ox-carts; here one stands yoked in the yard and the other bay is empty' });
	labels.push({ id: 'byre', en: 'The byre', ko: '외양간', at: [13, Y + 4.4, 1.2], status: 'recorded', size: 6, note: 'Three cattle at a trough in the mural, black, yellow and brindled, with red horns and nose rings; here all three are the yellow native ox' });
	labels.push({ id: 'stable', en: 'The stable', ko: '마구간', at: [13, Y + 4.4, 9], status: 'recorded', size: 5, note: 'Horses of several coats at their trough, their manes finely drawn (mural); how many is not clear' });
	labels.push({ id: 'mill', en: 'The mill', ko: '방앗간', at: [-10.5, Y + 4.2, 7.5], status: 'recorded', size: 5, note: 'A woman treads the pestle while another winnows. Read here as the treadle pestle (디딜방아), as most do; some see a hand pestle' });
	labels.push({ id: 'well', en: 'The well', ko: '우물', at: [-3, Y + 4.5, 5], status: 'recorded', size: 5, note: 'A square curb of crossed timbers and a sweep with a counterweight, water jars of many shapes and troughs round it (mural)' });
	labels.push({ id: 'loom', en: 'The loom', ko: '베틀', at: [4.6, Y + 2.2, -2.6], status: 'placed', size: 4, note: 'A backstrap loom with its spindle and whorls, from the house prop builder. Cloth was tax and money: Book of Sui 81 has a Goguryeo household paying five bolts a year' });
	labels.push({ id: 'querns', en: 'Querns', ko: '갈돌과 맷돌', at: [-7.2, Y + 1.8, 8.6], status: 'placed', size: 4, note: 'A saddle quern and a rotary quern; the rotary quern this early is a reading' });
	labels.push({ id: 'bugyeong', en: 'The bugyeong', ko: '부경', at: [7.5, Y + 6, -8.5], status: 'recorded', size: 5, note: 'Records of the Three Kingdoms 30: Goguryeo had no great granaries; “each house has its own small store, called bugyeong (桴京)”. Its form here, raised on posts, is a reading' });
	labels.push({ id: 'house', en: 'The house', ko: '살림집', at: [0, Y + 7, -7], status: 'placed', size: 8, note: 'Thatched, its walls of clay on posts, the L-shaped flue of the ondol (쪽구들) along two walls from the hearth; the noble of Anak no. 3 had tile, a farm thatch' });

	/* smoke from the kitchen chimney and the house's */
	const smoke = smokes([
		[-8.15, Y + 3.7, -7.8, 0.35],
		[5.05, Y + 3.1, -7.9, 0.3]
	]);
	root.add(smoke.mesh);

	/* the lane, the neighbours' farms, the trees */
	b.push('path', ribbon(LANE, 2.6, (x, z) => height(x, z) + 0.08));
	for (let k = 0; k < 18; k++) {
		const a = rand() * Math.PI * 2;
		const r = 120 + rand() * 260;
		const x = Math.cos(a) * r;
		const z = Math.sin(a) * r;
		if (Math.abs(x) < 30 && z > 0) continue;
		town.add(x, height(x, z), z, (rand() - 0.5) * 0.6, 7 + rand() * 2, 4.5 + rand(), 3.6, true);
	}
	const keep = (x: number, z: number) => yardOut(x, z) < 6 || LANE.some(([px, pz]) => Math.abs(px - x) < 5 && Math.abs(pz - z) < 5);
	scatterTrees(forest, g, NEAR, 2400, rand, (x, z) => mountains(x, z) > 10 && !keep(x, z), (r) => (r > 0.4 ? 'pine' : 'broad'), [9, 15]);
	for (const [x, z, k] of [[-22, -10, 'zelkova'], [21, -14, 'broad'], [-24, 14, 'willow'], [-6, -18, 'broad']] as [number, number, 'zelkova' | 'broad' | 'willow'][])
		forest.add(k, x, height(x, z), z, 12 + rand() * 5);
	scatterCover(cover, g, NEAR, 3000, rand, (x, z) => !keep(x, z), 1);

	/* the household at work */
	const folk = new Folk('goguryeo', height, 357);
	folk.knot(['woman'], -11.6, -6.1, 0.1, 1, { face: [-11.6, -7.1] });
	folk.knot(['woman'], -12.4, -6.0, 0.1, 1, { face: [-11.6, -6.6] });
	folk.knot(['woman'], -10.0, -5.9, 0.1, 1, { face: [-10, -6.7] });
	folk.knot(['woman'], -8.8, 7.3, 0.1, 1, { face: [-10.5, 7.3] });
	folk.knot(['woman'], -10.9, 8.7, 0.1, 1, { face: [-10.9, 7.6] });
	folk.knot(['man'], -10.4, 1.4, 0.1, 1, { face: [-10.4, 0.6] });
	folk.knot(['man'], 9.4, -0.2, 0.1, 1, { face: [8, -1] });
	folk.knot(['woman', 'man'], -2, 6.4, 1.2, 2, { face: [-3, 5] });
	folk.knot(['noble', 'lady'], 0, -3.6, 1.2, 2, { face: [0, 4] });
	folk.knot(['woman'], 3.6, -2.2, 0.1, 1, { face: [4.6, -2.6] });
	folk.knot(['woman'], -7.2, 9.5, 0.1, 1, { face: [-7.2, 8.6] });
	folk.walk(['man', 'woman', 'man'], LANE, 5, { lane: 0.6, speed: 0.45 });

	const views: View[] = [
		{ id: 'aerial', en: 'Over the farmstead', ko: '전경', pos: [36, Y + 26, 40], target: [0, Y, 0], fov: 44 },
		{ id: 'yard', en: 'In the yard', ko: '마당', pos: [3, Y + 1.7, 10], target: [-4, Y + 1.5, -4], fov: 56 },
		{ id: 'kitchen', en: 'The kitchen', ko: '부엌', pos: [-9.5, Y + 1.7, -2.2], target: [-11.4, Y + 1.0, -6.8], fov: 50 },
		{ id: 'byre', en: 'The byre and the stable', ko: '외양간', pos: [6, Y + 1.8, 4], target: [13, Y + 1, 3], fov: 52 },
		{ id: 'mill', en: 'The mill and the well', ko: '방앗간과 우물', pos: [-4.5, Y + 1.7, 11], target: [-9.5, Y + 0.8, 7], fov: 50 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [0, Y + 80, 2], target: [0, Y, 1], fov: 46 }
	];

	const site = assemble({
		...s,
		labels,
		views,
		center: [0, 2],
		radius: 60,
		haze: '#d9d4c2',
		wardrobe: { dress: 'goguryeo', x: 6, z: 22, y: height(6, 22), note: 'Goguryeo at home: the women of the kitchen in long jackets over pleated skirts, the men in jackets and wide trousers' },
		life: { kingdom: 'goguryeo', people: 0, height, folk, seed: 357 }
	});
	const tick = site.tick.bind(site);
	site.tick = (t, dt) => {
		tick(t, dt);
		smoke.tick(t);
	};
	return site;
}
