import * as THREE from 'three';
import { fbm, noise, smoothstep, chaikin, type P2, type Bounds } from './geo';
import { ribbon } from './kit';
import { type Ground } from './terrain';
import { lerp, mountainField, pick, riverStrip, startSite, assemble, scatterTrees, scatterCover } from './common';
import { Folk } from './people';
import { placeGlb } from '../glbSwap';
import type { BuildOptions, Label, SiteBuild, View } from './types';

/*
 * A Silla iron works (제철 공방) on the flat by the Hyeongsan River, north-west of Wolseong, in the 6th
 * century: the yard of scripts/blender/silla-ironworks.py set down on the stage, with the settlement, its
 * tombs, the fields and the river round it.
 *
 * RECORD (excavation, Gyeongju Hwangseong-dong, eleven campaigns): the works lay to the south-west of
 * the settlement and the tombs to the north-east; at least 28 melting furnaces, 21 smithies, 8 refining
 * hearths and 7 steelmaking furnaces. Melting furnace no. 3: 55 cm across inside, axe-heads cast in
 * two-part moulds. Miryang Sachon: round smelting furnaces about 1.2 m across with stepped tapping pits.
 * Records of the Three Kingdoms 30, of the Byeonjin: "the country makes iron, and Han, Ye and Wa all come
 * to take it; in trade they use iron as the Chinese use coin."
 *
 * READING: hand-worked skin bellows, trench kilns for the charcoal, open thatched sheds over the furnaces.
 * INVENTION: the layout, the village and its houses, where the river runs, the roads, the people.
 */

const NEAR: Bounds = { minX: -600, maxX: 600, minZ: -600, maxZ: 600 };
/** The Hyeongsan River: flowing north past the works, west of the yard. */
const riverX = (z: number) => -190 + 0.18 * z + 18 * Math.sin(z / 140);
const RIVER_HALF = 55;
const RIVER: P2[] = Array.from({ length: 17 }, (_, i) => {
	const z = -1200 + i * 150;
	return [riverX(z), z] as P2;
});
/** The tombs of the settlement, north-east of it, as at Hwangseong-dong: x, z, radius, height. */
const MOUNDS: [number, number, number, number][] = [
	[230, -250, 14, 4.5], [262, -214, 10, 3.2], [205, -205, 8, 2.6], [292, -262, 18, 5.5], [250, -300, 11, 3.5],
	[318, -214, 9, 3], [190, -262, 7, 2.2], [282, -168, 8, 2.6], [338, -300, 13, 4.2]
];
/** The settlement: pit houses and thatched halls north-east of the works. */
const VILLAGE = { x: 110, z: -110 };

const mountains = mountainField([
	// Songhwasan across the river, the hills behind Bukcheon, and the far ridge of Tohamsan to the east
	{ x: -720, z: -200, rx: 420, rz: 700, h: 240, seed: 3.3 },
	{ x: 400, z: -900, rx: 700, rz: 300, h: 220, seed: 1.1 },
	{ x: 1100, z: 300, rx: 300, rz: 900, h: 420, seed: 5.2 }
]);

function mound(x: number, z: number): number {
	let h = 0;
	for (const [mx, mz, r, mh] of MOUNDS) {
		const d = Math.hypot(x - mx, z - mz) / r;
		if (d < 1) h = Math.max(h, mh * Math.cos((d * Math.PI) / 2) ** 1.4);
	}
	return h;
}

function height(x: number, z: number): number {
	const yard = Math.hypot(x, z * 1.2);
	let y = 4 + fbm(x / 160, z / 160, 3) * 1.6 * smoothstep(20, 60, yard) + mountains(x, z) + mound(x, z);
	const dr = x - riverX(z);
	if (Math.abs(dr) < RIVER_HALF + 40) y = lerp(-2, y, smoothstep(RIVER_HALF - 6, RIVER_HALF + 40, Math.abs(dr)));
	return y;
}

function makeGround(): Ground {
	const color = (x: number, z: number, y: number, slope: number): string => {
		const n = noise(x / 9, z / 9);
		const yard = Math.hypot(x + 1, z * 1.25);
		const dr = Math.abs(x - riverX(z));
		// the yard: beaten earth gone black with charcoal and hammer-scale near the furnaces
		if (yard < 26) return yard < 14 ? pick(['#3a3229', '#2f2a25', '#45392c'], (n + 1) / 2) : pick(['#5a4a36', '#4d4030', '#625039'], (n + 1) / 2);
		if (dr < RIVER_HALF + 6) return n > 0 ? '#8f866e' : '#7c745f';
		if (dr < RIVER_HALF + 30) return pick(['#9c937a', '#a89d80'], (n + 1) / 2);
		if (mound(x, z) > 0.2) return pick(['#6d7a45', '#7a8450'], (n + 1) / 2);
		if (slope > 0.6) return pick(['#6f6a5c', '#7c766a'], (n + 1) / 2);
		// the fields of the flat after the harvest: stubble and turned earth in strips
		const strip = Math.floor((x * 0.8 + z * 0.6) / 18) % 3;
		return pick(strip === 0 ? ['#8a7448', '#957d4e'] : strip === 1 ? ['#a08a58', '#ab9460'] : ['#6e5c3e', '#7a6644'], (n + 1) / 2);
	};
	const cover = (x: number, z: number, y: number, slope: number): number => {
		if (Math.hypot(x, z) < 40 || Math.abs(x - riverX(z)) < RIVER_HALF + 20) return 0;
		return mountains(x, z) > 6 ? 0.8 : 0.25;
	};
	return { height, color, cover };
}

/** Smoke over the furnaces and the kiln: grey balls that rise, swell and thin, on a loop. */
export function smokes(points: [number, number, number, number][]): { mesh: THREE.InstancedMesh; tick(t: number): void } {
	const PUFFS = 9;
	const geo = new THREE.IcosahedronGeometry(1, 1);
	const mat = new THREE.MeshLambertMaterial({ color: '#8d8a86', transparent: true, opacity: 0.32, depthWrite: false });
	mat.userData.owned = true;
	const mesh = new THREE.InstancedMesh(geo, mat, points.length * PUFFS);
	mesh.name = 'smoke';
	const m = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const v = new THREE.Vector3();
	const s = new THREE.Vector3();
	const tick = (t: number) => {
		let k = 0;
		points.forEach(([x, y, z, size], i) => {
			for (let p = 0; p < PUFFS; p++) {
				const u = (t * 0.07 + p / PUFFS + i * 0.37) % 1;
				const r = size * (0.35 + u * 2.2);
				// the breeze leans the column east and a little south
				m.compose(v.set(x + u * u * 9 + Math.sin(u * 7 + i) * 0.6, y + u * 16 * size, z + u * 3), q, s.set(r, r * 0.8, r));
				mesh.setMatrixAt(k++, m);
			}
		});
		mesh.instanceMatrix.needsUpdate = true;
	};
	tick(0);
	mesh.computeBoundingSphere();
	return { mesh, tick };
}

export function buildIronworks(_opts: BuildOptions): SiteBuild {
	const g = makeGround();
	const s = startSite('ironworks', g, { near: NEAR, cell: 3, far: 16000, farCell: 90, center: [20, -40], seed: 487 });
	const { root, b, forest, town, cover, rand } = s;
	const labels: Label[] = s.labels;
	const Y = height(0, 0);

	/* the yard, as one Blender model; its origin is the middle of the yard on the ground */
	placeGlb(root, '/models/sites/silla-ironworks.glb', 0, Y, 0);
	// stage z is Blender's -y: the furnace row lies at z = -1.5, the shed's open side to the south (+z)
	labels.push({
		id: 'furnaces',
		en: 'The smelting furnaces',
		ko: '제련로',
		at: [-4.8, Y + 7, -1.5],
		status: 'recorded',
		size: 10,
		note: 'Round clay furnaces about 1.2 m across inside, each with an oval tapping pit stepping down on its south side (Miryang Sachon, 6th–7th c.). Ore and charcoal go in at the top; slag is let out at the arch. The stack’s height (1.9 m), the shed and the bellows are a reading',
		noteKo: '안지름 약 1.2m의 둥근 점토 제련로와 남쪽의 계단식 배재구(밀양 사촌). 노의 높이와 덧집, 풀무는 추정'
	});
	labels.push({
		id: 'melting',
		en: 'The melting furnace and the axe moulds',
		ko: '용해로와 도끼 거푸집',
		at: [2.4, Y + 4, -1.5],
		status: 'recorded',
		size: 6,
		note: 'Hwangseong-dong melting furnace no. 3: 55 cm across inside, its wall 8–10 cm of straw-tempered clay. Cast-iron axe-heads were poured here into two-part clay moulds with a core'
	});
	labels.push({
		id: 'forge',
		en: 'The smithies',
		ko: '단야 공방',
		at: [7.5, Y + 5, -0.5],
		status: 'recorded',
		size: 8,
		note: 'Forging hearths are round or oval pits with a bowl of slag in the floor and hammer-scale round them (Hwangseong-dong had at least 21 smithies). Hammers, tongs and anvils come from Silla and Gaya tombs; the anvil in a stump and the trough are ours'
	});
	labels.push({
		id: 'ingots',
		en: 'Iron ingots (덩이쇠)',
		ko: '덩이쇠',
		at: [1, Y + 4, 6],
		status: 'recorded',
		size: 5,
		note: 'Waisted iron plates, 21–25 cm long, tied in bundles (forty at Tangeumdae). Record, Records of the Three Kingdoms 30: Han, Ye and Wa all came for the iron of the south, “and in trade they use iron as the Chinese use coin”'
	});
	labels.push({
		id: 'slag',
		en: 'The slag heap',
		ko: '쇠똥 무더기',
		at: [-4, Y + 5, 8.5],
		status: 'recorded',
		size: 10,
		note: 'Slag, furnace wall and broken tuyeres thrown out together; at Sachon the waste lies up to 2.45 m deep. The broken clay pipes are the straight tuyeres, 13–18 cm across, that carried the bellows’ air'
	});
	labels.push({
		id: 'kiln',
		en: 'The charcoal kiln',
		ko: '숯가마',
		at: [-2, Y + 4, -9.5],
		status: 'placed',
		size: 9,
		note: 'A long trench kiln with stoke holes along one side, the kind dug across the south from about 250 CE. Here it is a reading: the yard needs many times its ore’s weight in charcoal'
	});
	labels.push({ id: 'ore', en: 'The ore floor', ko: '광석', at: [-12, Y + 3, 3], status: 'placed', size: 6, note: 'Ore broken to a fist’s size before it goes in. Where Hwangseong-dong had its ore from is argued (the Dalcheon mine at Ulsan is the usual answer)' });

	/* smoke and glow: two smelting furnaces, the melting furnace, two hearths, two kiln holes */
	const smoke = smokes([
		[-7, Y + 2.2, -1.5, 0.8],
		[-2.6, Y + 2.2, -1.5, 0.8],
		[2.4, Y + 1.4, -1.5, 0.5],
		[6.6, Y + 2.6, -3.6, 0.4],
		[6.6, Y + 2.6, 3.4, 0.4],
		[-3.5, Y + 0.8, -8.4, 0.55],
		[0.5, Y + 0.8, -8.4, 0.55]
	]);
	root.add(smoke.mesh);

	/* the roads: to the settlement, and down to the ford where the ore and the charcoal come in */
	const toVillage = chaikin([[14, -2], [40, -30], [70, -70], [VILLAGE.x - 10, VILLAGE.z + 10]] as P2[], 2, false);
	const toRiver = chaikin([[-16, 2], [-60, 10], [-100, 6], [riverX(0) + RIVER_HALF + 6, 0]] as P2[], 2, false);
	for (const path of [toVillage, toRiver]) b.push('path', ribbon(path, 3, (x, z) => height(x, z) + 0.1));

	/* the river, the fields, the settlement and its tombs */
	riverStrip(b, RIVER, RIVER_HALF * 2 + 8, 0);
	labels.push({ id: 'river', en: 'The Hyeongsan River', ko: '형산강', at: [riverX(-60), 8, -60], status: 'standing', size: 50, note: 'The river of Gyeongju, flowing north to the sea at Pohang. The works stood on its east bank' });
	for (let k = 0; k < 40; k++) {
		const a = rand() * Math.PI * 2;
		const r = 8 + rand() * 46;
		const x = VILLAGE.x + Math.cos(a) * r * 1.3;
		const z = VILLAGE.z + Math.sin(a) * r;
		if (mound(x, z) > 0) continue;
		town.add(x, height(x, z), z, (rand() - 0.5) * 0.5, 6 + rand() * 3, 4.5 + rand() * 2, 3.5, true);
	}
	labels.push({ id: 'village', en: 'The settlement', ko: '황성동 마을', at: [VILLAGE.x, 16, VILLAGE.z], status: 'recorded', size: 50, note: 'Hwangseong-dong: the settlement north-east of the works, its houses and their number here ours' });
	labels.push({ id: 'tombs', en: 'The tombs', ko: '고분군', at: [262, 16, -240], status: 'recorded', size: 60, note: 'The cemetery north-east of the settlement (record); the mounds here stand for it' });

	/* trees: willows by the river, pines on the hills, a few zelkovas in the village */
	const yardClear = (x: number, z: number) => Math.hypot(x, z) < 45;
	scatterTrees(forest, g, NEAR, 2600, rand, (x, z) => mountains(x, z) > 8 && !yardClear(x, z), (r) => (r > 0.35 ? 'pine' : 'broad'), [9, 15]);
	scatterTrees(forest, g, NEAR, 500, rand, (x, z) => Math.abs(Math.abs(x - riverX(z)) - RIVER_HALF - 12) < 10, () => 'willow', [8, 12]);
	scatterTrees(forest, g, { minX: VILLAGE.x - 80, maxX: VILLAGE.x + 80, minZ: VILLAGE.z - 70, maxZ: VILLAGE.z + 70 }, 60, rand, (x, z) => mound(x, z) === 0, () => 'zelkova', [12, 18]);
	scatterCover(cover, g, NEAR, 5000, rand, (x, z) => !yardClear(x, z) && Math.abs(x - riverX(z)) > RIVER_HALF + 4, 1);

	/* the people: the furnace crew at the bellows, smiths at the anvils, carriers on the roads */
	const folk = new Folk('silla', (x, z) => height(x, z), 487);
	for (const fx of [-7, -2.6]) {
		folk.knot(['man', 'man'], fx, -4.3, 0.9, 2, { face: [fx, -1.5] });
		folk.knot(['man'], fx + 0.5, 2.6, 0.2, 1, { face: [fx, 1.4] });
	}
	folk.knot(['man'], 2.4, -4, 0.3, 1, { face: [2.4, -1.5] });
	folk.knot(['man', 'man'], 2.4, 1.2, 1.2, 2, { face: [2.4, 0.8] });
	for (const sz of [-3.2, 3.8]) {
		folk.knot(['man'], 8.8, sz, 0.2, 1, { face: [7.9, sz] });
		folk.knot(['man'], 6.6, sz - 1.2, 0.2, 1, { face: [6.6, sz - 0.6] });
	}
	folk.knot(['man', 'man', 'woman'], -12, 3.4, 1.8, 3, { face: [-12, 3] });
	folk.knot(['man', 'woman'], -11.5, -6.5, 1.6, 2, { face: [-11.5, -5] });
	folk.knot(['official', 'man'], 1, 8.2, 1.4, 2, { face: [1, 6] });
	folk.walk(['man', 'man', 'woman'], toRiver, 9, { lane: 0.8, speed: 0.5 });
	folk.walk(['man', 'woman', 'man'], toVillage, 10, { lane: 0.8, speed: 0.5 });
	folk.knot(['woman', 'man', 'woman', 'man'], VILLAGE.x, VILLAGE.z + 20, 16, 14);

	const views: View[] = [
		{ id: 'aerial', en: 'Over the works and the river', ko: '전경', pos: [90, 60, 120], target: [0, 2, -10], fov: 44 },
		{ id: 'yard', en: 'In the yard', ko: '공방 마당', pos: [9, Y + 2.2, 16], target: [-3, Y + 1.2, -2], fov: 54 },
		{ id: 'furnaces', en: 'At the furnaces', ko: '제련로', pos: [-1, Y + 1.8, 6.5], target: [-5, Y + 1.2, -1.5], fov: 50 },
		{ id: 'forge', en: 'At the anvil', ko: '모루', pos: [12, Y + 1.8, 1], target: [7.5, Y + 0.8, -0.5], fov: 50 },
		{ id: 'settlement', en: 'The works, the settlement and the tombs', ko: '마을과 고분', pos: [-80, 70, 90], target: [140, 0, -150], fov: 46 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [0, 240, 1], target: [0, 0, 0], fov: 46 }
	];

	const site = assemble({
		...s,
		labels,
		views,
		center: [10, -20],
		radius: 120,
		haze: '#d9d0bd',
		water: { color: '#55706a', roughness: 0.25 },
		wardrobe: { dress: 'silla', x: 22, z: 18, y: height(22, 18), note: 'Silla working dress: hemp jackets and trousers, the sleeves tied back; the overseer in his cap' },
		life: { kingdom: 'silla', people: 0, height, folk, seed: 487, river: RIVER, bank: RIVER_HALF + 10, waterY: 0, boats: 2 }
	});
	// the furnaces and hearths glow; the stage parks its few real lights on them
	site.lamps.push([-7, Y + 2.4, -1.5], [-2.6, Y + 2.4, -1.5], [2.4, Y + 1.5, -1.5], [6.6, Y + 0.6, -3.6], [6.6, Y + 0.6, 3.4]);
	const tick = site.tick.bind(site);
	site.tick = (t, dt) => {
		tick(t, dt);
		smoke.tick(t);
	};
	return site;
}
