import { fbm, noise, smoothstep, chaikin, type P2, type Bounds } from './geo';
import { ribbon, flat } from './kit';
import { type Ground } from './terrain';
import { lerp, mountainField, pick, startSite, assemble, scatterTrees, scatterCover } from './common';
import { Folk } from './people';
import { placeGlb } from '../glbSwap';
import { smokes } from './ironworks';
import type { BuildOptions, Label, SiteBuild, View } from './types';

/**
 * The harbour of Geumgwan Gaya at Bonghwang-dong, Gimhae, in the 5th century: a stone-faced bank on the
 * old bay, a timber landing stage running out over the mud on posts, raised warehouses in a row, iron,
 * jars, cloth and grain on the quay, a Wa ship and a Gaya one at the stage, another hull taking the
 * ground on the mudflat; the earthen rampart, the shell midden and the ironworkers' smoke on the hill.
 *
 * RECORD: Records of the Three Kingdoms 30 (iron from Byeonjin to Han, Ye, Wa and the commanderies;
 * markets pay in iron). MEASURED: Bonghwang-dong's docking works, revetment stones, raised buildings in
 * rows, a landing stage on plank footings (2002), camphor and cedar ship timbers, the shell midden
 * (130 x 30 m, 6-7 m high), the rampart (about 1.5 km round), ironworking. READING: the bay came up to
 * the hill; the timbers are from a Wa-built ship; flat hulls took the ground at low water. INVENTION:
 * every size, the plan and the tide. The ships are the vehicle builder's: the Yamato hull for the Wa
 * ship, and the Silla hull standing in for a Gaya one, since none of Gaya's has been found.
 */

const NEAR: Bounds = { minX: -520, maxX: 520, minZ: -560, maxZ: 480 };
/** The bank's top over mid-tide water; keep it the same as BANK in gaya-harbour.py. */
const BANK = 2.0;
/** The landing stage's deck, over the water. */
const DECK = BANK - 0.5;
const STAGE_LEN = 36;
/** The revetted bank runs from x -48 to 48 along z = 0; the sea is to +z. */
const REV = 48;

/** The mud below the stage, as `mud` in the script (stage y). */
const channel = (z: number) => -0.3 - Math.min(2.2, Math.max(0, z - 1.2) * 0.09);

const mountains = mountainField([
	// Bunsan behind the town, the hills round the bay
	{ x: -80, z: -620, rx: 420, rz: 240, h: 210, seed: 3.1 },
	{ x: 520, z: -300, rx: 260, rz: 300, h: 150, seed: 5.3 },
	{ x: -560, z: 60, rx: 260, rz: 280, h: 120, seed: 7.7 },
	{ x: 260, z: 900, rx: 700, rz: 200, h: 140, seed: 9.9 }
]);

/** Bonghwang hill and its rampart. */
const HILL: P2 = [-40, -250];
const RAMPART_R = 205;
/** The shell midden on the hill's south-west flank. */
const MIDDEN: P2 = [-150, -150];
const SMITHY: P2 = [70, -95];

function seabed(x: number, z: number): number {
	// the channel by the stage, the bay deepening to the south, the mudflat to the east standing above mid-tide
	const deep = channel(z) - Math.max(0, z - 60) * 0.015;
	const flat = 0.95 - Math.max(0, z - 1.2) * 0.02 - Math.max(0, z - 60) * 0.02;
	const east = smoothstep(14, 30, x) * (1 - smoothstep(110, 150, x));
	return lerp(deep, flat, east) + fbm(x / 30, z / 30, 3) * 0.12 * smoothstep(4, 20, z);
}

function land(x: number, z: number): number {
	const hd = Math.hypot(x - HILL[0], (z - HILL[1]) * 1.2);
	let y = BANK + Math.max(0, -z - 20) * 0.03 + Math.max(0, 1 - hd / 190) ** 1.6 * 34;
	y += smoothstep(30, 90, -z) * fbm(x / 90, z / 90, 4) * 3;
	// the rampart: an earthen bank 3 m high, open where the road goes up from the harbour
	const rd = Math.abs(Math.hypot(x - HILL[0], z - HILL[1]) - RAMPART_R);
	const gate = Math.abs(x - 2) < 8 && z > HILL[1] ? smoothstep(8, 4, Math.abs(x - 2)) : 0;
	y += Math.max(0, 1 - (rd / 7) ** 2) * 3 * (1 - gate);
	// the shell midden: a long whitish mound
	const md = Math.hypot((x - MIDDEN[0]) / 65, (z - MIDDEN[1]) / 15);
	y += Math.max(0, 1 - md * md) * 6.5;
	y += mountains(x, z) * smoothstep(120, 300, Math.hypot(x, z));
	return y;
}

/** Where the yard is flat at the bank's top, exactly the plane the glb was built on. */
const yardOut = (x: number, z: number) => Math.max(Math.abs(x) - REV, -z - 24, 0);

function height(x: number, z: number): number {
	const quiet = smoothstep(0, 30, yardOut(x, z));
	const top = lerp(BANK, land(x, z), quiet);
	if (z <= 0) return top;
	// seaward of z = 0: along the revetment the bank drops sheer to the mud (the stone face is in the glb);
	// beyond its ends, a natural slope down to the mud
	const ends = smoothstep(REV - 2, REV + 8, Math.abs(x));
	const under = seabed(x, Math.max(z, 1.3));
	const natural = lerp(top, seabed(x, z), smoothstep(0, 14, z));
	return lerp(under, natural, ends);
}

/** The ground a figure stands on: the deck over the water, the ramp down to it, else the ground. */
function stand(x: number, z: number): number {
	if (Math.abs(x) < 1.5 && z > -0.4 && z < STAGE_LEN + 0.2) return z < 3.6 ? lerp(BANK, DECK, Math.max(0, z) / 3.6) : DECK;
	return height(x, z);
}

function makeGround(): Ground {
	const color = (x: number, z: number, y: number, slope: number): string => {
		const n = noise(x / 7, z / 7);
		const k = (n + 1) / 2;
		if (z > 0.8 && y < 0.8) return pick(['#5a5244', '#4e473b', '#625849'], k); // mud
		if (z > 0 && y < BANK - 0.3) return pick(['#6d6350', '#7a6f5a'], k);
		const md = Math.hypot((x - MIDDEN[0]) / 65, (z - MIDDEN[1]) / 15);
		if (md < 1) return pick(['#b9b29e', '#a8a08a', '#c6bfaa'], k); // shell
		if (yardOut(x, z) < 1) return pick(['#7d6c52', '#73644c', '#86745a'], k); // the quay's trodden earth
		const rd = Math.abs(Math.hypot(x - HILL[0], z - HILL[1]) - RAMPART_R);
		if (rd < 6) return pick(['#6e6447', '#7a6e4e'], k);
		if (slope > 0.6) return pick(['#6c604a', '#5e5442'], k);
		if (y < 8) return pick(['#7f8650', '#717a46', '#8a8c58'], k);
		return pick(['#56603a', '#4b5634', '#5e6340'], k);
	};
	const cover = (x: number, z: number, y: number): number => {
		if (z > -2 || yardOut(x, z) < 8) return 0;
		return y > 12 ? 0.7 : 0.4;
	};
	return { height, color, cover };
}

export function buildHarbour(_opts: BuildOptions): SiteBuild {
	const g = makeGround();
	const s = startSite('harbour', g, { near: NEAR, cell: 2, far: 16000, farCell: 80, center: [0, 0], seed: 450 });
	const { root, b, forest, town, cover, rand } = s;
	const labels: Label[] = s.labels;

	placeGlb(root, '/models/sites/gaya-harbour.glb', 0, BANK, 0);

	/* the ships: a Wa ship and a Gaya one at the stage, afloat; another hull on the mudflat */
	// the money builder's pan balance with Daho-ri's bronze ring weights, on the weighing mat
	placeGlb(root, '/models/props/balance-and-weights.glb', 0.8, BANK + 0.02, -4.6, { yaw: 0.4 });
	// a Byeonhan trader's string of wuzhu (as at Daho-ri) and the tally and tags for checking cargo
	placeGlb(root, '/models/props/wuzhu-coins.glb', 1.35, BANK + 0.02, -4.25, { yaw: -0.3 });
	placeGlb(root, '/models/props/tally-and-tags.glb', 0.2, BANK + 0.02, -4.3, { yaw: 0.2 });
	placeGlb(root, '/models/vehicles/yamato-ship.glb', -3.3, 0, 21);
	placeGlb(root, '/models/vehicles/silla-ship.glb', 4.4, 0, 22);
	const BEACH: P2 = [44, 14];
	const beached = placeGlb(root, '/models/vehicles/silla-ship.glb', BEACH[0], seabed(BEACH[0], BEACH[1]) + 0.95, BEACH[1], { yaw: 0.35 });
	beached.rotation.z = 0.06;

	labels.push({ id: 'stage', en: 'The landing stage', ko: '접안시설', at: [0, DECK + 4, 14], status: 'excavated', size: 12, note: 'Bonghwang-dong’s docking works: the landing stage dug in 2002 beside the Haeban stream stood its posts on wooden planks laid as footings. Its length, its post spacing and the water at it are not known; this one, 36 m on posts every 2 m, is ours', noteKo: '봉황동 접안시설: 2002년 조사된 선착장은 판재를 초반으로 깔고 기둥을 세웠다. 길이와 간격은 미상, 여기의 36m는 창작' });
	labels.push({ id: 'revetment', en: 'The stone-faced bank', ko: '호안석축', at: [-22, BANK + 3, 0.5], status: 'excavated', size: 9, note: 'Revetment stones along the old shore are among Bonghwang-dong’s finds. The height of the bank and its batter are ours' });
	labels.push({ id: 'stores', en: 'The warehouses', ko: '고상창고', at: [-19, BANK + 7, -13], status: 'excavated', size: 10, note: 'Raised buildings stood in rows at Bonghwang-dong, as at Jinhae Yongwon, read as Golden Gaya’s outer port. Their use as trade stores is a reading; four by four metres on nine posts, floors 1.5 m up, is ours' });
	labels.push({ id: 'iron', en: 'Iron ingots for Wa', ko: '덩이쇠', at: [-4.5, BANK + 2.5, -3], status: 'recorded', size: 7, note: 'Records of the Three Kingdoms 30: “the country produces iron; Han, Ye and Wa all come to take it; in all their markets they buy with iron, as China uses coin.” Flat ingots waisted at the middle are found by the hundred in Gimhae and Busan tombs; Nihon Shoki has forty given to a Wa envoy' });
	labels.push({ id: 'jars', en: 'Jars and cloth', ko: '항아리와 베', at: [4, BANK + 2.5, -2.5], status: 'placed', size: 6, note: 'Gaya stoneware is found across Japan; what the jars held on a ship is not recorded. The hemp bolts are cloth as a means of payment, as the tax in cloth records' });
	labels.push({ id: 'grain', en: 'Grain in straw bags', ko: '곡식 섬', at: [8.6, BANK + 2.5, -4], status: 'placed', size: 5, note: 'One seok to a bag, as the 6th-century Haman Seongsan Sanseong tags count grain (mostly barnyard millet) sent in by place and person' });
	labels.push({ id: 'weighing', en: 'Weighing', ko: '저울', at: [0.8, BANK + 2, -4.6], status: 'excavated', size: 4, note: 'Weighing on a pan balance: bronze ring weights from Daho-ri and iron weights from Neukdo are dug, but no steelyard of the period in Korea' });
	labels.push({ id: 'wa', en: 'A Wa ship', ko: '왜의 배', at: [-3.3, 6, 21], status: 'placed', size: 8, note: 'A camphor hull plank and a Japanese cedar fitting from Bonghwang-dong are read as from a ship built in Japan (Lee and Kim 2015). The hull is the stage’s Yamato ship, 15 m' });
	labels.push({ id: 'gaya', en: 'A Gaya ship', ko: '가야의 배', at: [4.4, 7, 22], status: 'fictional', size: 8, note: 'No Gaya ship has been found. The Silla hull stands in for one: flat-bottomed, planked in stepped strakes' });
	labels.push({ id: 'beached', en: 'On the mud at low water', ko: '갯벌에 앉은 배', at: [BEACH[0], 5, BEACH[1]], status: 'placed', size: 8, note: 'A flat hull can take the ground on the mudflat as the tide falls and float off on the flood; a reading from the hulls’ form' });
	labels.push({ id: 'rampart', en: 'The rampart', ko: '봉황토성', at: [2, land(2, HILL[1] + RAMPART_R) + 6, HILL[1] + RAMPART_R], status: 'excavated', size: 10, note: 'An earthen rampart about 1.5 km round encloses Bonghwang hill; its line here is drawn freely' });
	labels.push({ id: 'midden', en: 'The shell midden', ko: '회현리 패총', at: [MIDDEN[0], land(MIDDEN[0], MIDDEN[1]) + 6, MIDDEN[1]], status: 'excavated', size: 10, note: 'The Hoehyeon-ri midden, 130 by 30 m and 6–7 m high, dug since 1907. It held carbonized rice and a coin of Wang Mang (huoquan, 14 CE)' });
	labels.push({ id: 'smithy', en: 'The ironworkers', ko: '제철 유구', at: [SMITHY[0], land(SMITHY[0], SMITHY[1]) + 8, SMITHY[1]], status: 'excavated', size: 8, note: 'Tuyeres and slag show iron worked on the site (2024)' });

	/* the hill town: pit houses and raised stores inside the rampart, the smithy's smoke */
	const inRamp = (x: number, z: number) => Math.hypot(x - HILL[0], z - HILL[1]) < RAMPART_R - 12;
	let placed = 0;
	for (let i = 0; i < 600 && placed < 70; i++) {
		const x = HILL[0] + (rand() - 0.5) * RAMPART_R * 2;
		const z = HILL[1] + (rand() - 0.5) * RAMPART_R * 2;
		if (!inRamp(x, z) || Math.hypot(x - HILL[0], z - HILL[1]) < 50 || Math.abs(x - 2) < 10) continue;
		const y = height(x, z);
		if (Math.abs(height(x + 4, z) - height(x - 4, z)) > 3) continue;
		town.add(x, y, z, (rand() - 0.5) * 0.6, 5 + rand() * 2.5, 4 + rand() * 2, 3.2, true);
		placed++;
	}
	const smoke = smokes([
		[SMITHY[0], land(SMITHY[0], SMITHY[1]) + 2, SMITHY[1], 0.6],
		[SMITHY[0] + 6, land(SMITHY[0] + 6, SMITHY[1] + 3) + 2, SMITHY[1] + 3, 0.45]
	]);
	root.add(smoke.mesh);

	/* the road up from the stage, between the stores, through the rampart */
	const road = chaikin([[0, -1], [1, -10], [2, -24], [3, -45], [2, -80], [0, HILL[1] + RAMPART_R - 20], [-10, -120]] as P2[], 2, false);
	b.push('path', ribbon(road, 3.2, (x, z) => height(x, z) + 0.08));
	// the bay: one sheet at mid-tide level, the bank and the mudflat's ground hiding its landward edge
	b.push('water', flat([[-9000, 0.6], [9000, 0.6], [9000, 9000], [-9000, 9000]] as P2[], 0));
	const quay = chaikin([[-46, -2.5], [0, -2.2], [46, -2.6]] as P2[], 1, false);
	b.push('path', ribbon(quay, 4.5, (x, z) => height(x, z) + 0.06));

	/* the trees: pine on the hills, willows along the shore beyond the quay */
	const nearRoad = (x: number, z: number) => road.some(([px, pz]) => Math.abs(px - x) < 7 && Math.abs(pz - z) < 7);
	const clear = (x: number, z: number) => yardOut(x, z) < 14 || nearRoad(x, z) || z > -3;
	scatterTrees(forest, g, NEAR, 4200, rand, (x, z) => !clear(x, z) && !inRamp(x, z) && height(x, z) > 8, (r) => (r > 0.4 ? 'pine' : 'broad'), [9, 15]);
	scatterTrees(forest, g, NEAR, 260, rand, (x, z) => !clear(x, z) && inRamp(x, z) && rand() < 0.3, (r) => (r > 0.5 ? 'zelkova' : 'broad'), [9, 14]);
	scatterTrees(forest, g, NEAR, 200, rand, (x, z) => Math.abs(x) > REV + 6 && z > -14 && z < 2 && height(x, z) > 1, () => 'willow', [7, 10]);
	scatterCover(cover, g, NEAR, 5000, rand, (x, z) => !clear(x, z), 1);

	/* the people: porters on the stage and the quay, the weighing, a smith's knot, a crew aboard */
	const folk = new Folk('gaya', stand, 450);
	const carry: P2[] = [[0, 34], [0, 20], [0, 6], [0, 1], [-1, -3], [-4, -6], [-12, -8], [-19, -10]];
	folk.walk(['man', 'man', 'man', 'woman'], carry, 7, { lane: 0.5, speed: 0.4 });
	folk.walk(['man', 'man'], chaikin([[0, 30], [0, 4], [2, -2], [11, -8], [19, -9]] as P2[], 1, false), 3, { lane: 0.4, speed: 0.4 });
	folk.knot(['man', 'official', 'man'], 0.8, -3.6, 1.3, 3, { face: [0.8, -4.6] });
	folk.knot(['man', 'man'], -4.5, -1.6, 0.8, 2, { face: [-4.5, -3] });
	folk.knot(['woman', 'woman'], -7.4, -1.8, 0.6, 2, { face: [-7.4, -3] });
	folk.knot(['man', 'man', 'man'], 0, 26, 0.9, 3, { face: [4, 22] });
	folk.knot(['man', 'man'], BEACH[0] - 4, BEACH[1] - 3, 1.5, 2, { face: [BEACH[0], BEACH[1]] });
	folk.walk(['man', 'woman', 'man'], road, 8, { lane: 1, speed: 0.45 });

	const views: View[] = [
		{ id: 'aerial', en: 'Over the harbour', ko: '전경', pos: [58, 30, 70], target: [0, 1, 6], fov: 44 },
		{ id: 'stage', en: 'On the landing stage', ko: '선착장', pos: [0.4, DECK + 1.65, 33], target: [0, BANK + 1, 0], fov: 56 },
		{ id: 'quay', en: 'The cargo on the quay', ko: '부두의 짐', pos: [6, BANK + 2.2, 6], target: [-3, BANK + 0.5, -3], fov: 52 },
		{ id: 'bay', en: 'From the bay', ko: '바다에서', pos: [-30, 6, 90], target: [0, 3, -8], fov: 44 },
		{ id: 'hill', en: 'The hill and the rampart', ko: '봉황대와 토성', pos: [220, 120, 160], target: [-40, 10, -120], fov: 44 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [0, 140, 2], target: [0, 0, 0], fov: 46 }
	];

	const BAY: P2[] = Array.from({ length: 13 }, (_, i) => [-600 + i * 100, 230 + 40 * Math.sin(i)] as P2);
	const site = assemble({
		...s,
		labels,
		views,
		center: [0, 0],
		radius: 110,
		haze: '#d5d6cd',
		water: { color: '#56685f', roughness: 0.18 },
		wardrobe: { dress: 'gaya', x: 32, z: -7, y: BANK, note: 'Gaya working dress: hemp jacket and trousers, the hair bound up' },
		life: { kingdom: 'gaya', people: 0, height: stand, folk, seed: 450, river: BAY, bank: 40, waterY: 0, boats: 3 }
	});
	const tick = site.tick.bind(site);
	site.tick = (t, dt) => {
		tick(t, dt);
		smoke.tick(t);
	};
	return site;
}
