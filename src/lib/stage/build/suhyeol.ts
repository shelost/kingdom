import * as THREE from 'three';
import { fbm, noise, smoothstep, chaikin, type P2, type Bounds } from './geo';
import { ribbon } from './kit';
import { type Ground } from './terrain';
import { lerp, mountainField, pick, riverStrip, startSite, assemble, scatterTrees, scatterCover } from './common';
import { Folk } from './people';
import { placeGlb } from '../glbSwap';
import PATCHES from './suhyeol-patches.json';
import type { BuildOptions, Label, SiteBuild, View } from './types';

/*
 * Gukdong Daehyeol (국동대혈, 國東大穴), the great caves east of Gungnae, on the night of the Dongmaeng.
 *
 * RECORD, Records of the Three Kingdoms 30: "East of the country is a great cave called Suhyeol. In the
 * tenth month, at the great gathering of the realm, they welcome the god Su and return to the east of
 * the capital to sacrifice to him, and set a wooden su on the god's seat." The Hanyuan, quoting the
 * Weilüe, has the sacrifice "on the water" (水上).
 *
 * MEASURED (Ji'an County survey, May 1983): two caves above Shangjiefang village, 17 km east of Ji'an,
 * the Yalu about 400 m to the south. The lower cave 25 m wide, 10 high, 20 deep, its mouth to the
 * south-east over a terrace of about 600 m² that ends at a cliff. Tongcheondong up the path to the west,
 * 20 m wide, 6 high, 16 deep, its mouth at 216° and a second opening through to the north-east, a natural
 * stone platform about 2 m square inside. No finds; which cave was the Suhyeol is argued.
 *
 * The caves, their crags and terraces are Blender patches (scripts/blender/suhyeol-cave.py): each meets
 * this ground at its edge, where both follow `hill`; the ground sinks under them, and their heights
 * (suhyeol-patches.json, written by the same script) carry the paths, torches and people.
 *
 * INVENTION: the heights above the river, the lean of the slope, the path, the village, the riverside
 * seat, the litter and the torches. READING: the wooden su as a carved woman (the Book of Zhou's wooden
 * image of the god of Buyeo, read as Yuhwa), the sacrifice at the river's edge.
 */

type Patch = { cx: number; cz: number; half: number; step: number; n: number; floor: number; mouth: number[]; out: number[]; h: number[] };
const LOWER = PATCHES.lower as Patch;
const UPPER = PATCHES.upper as Patch;

const NEAR: Bounds = { minX: -700, maxX: 700, minZ: -600, maxZ: 800 };

/** The slope the Blender patches were cut from; keep it the same as `hill` in suhyeol-cave.py. */
const foot = (x: number, z: number) => 270 - z - 0.35 * x;
const hill = (x: number, z: number) => 3 + 0.31 * Math.max(0, foot(x, z));
/** The Yalu: flowing south-west past the caves, its middle line and half its width. */
const riverZ = (x: number) => 440 - 0.3 * x;
const RIVER_HALF = 110;
const RIVER: P2[] = Array.from({ length: 17 }, (_, i) => {
	const x = -1200 + i * 150;
	return [x, riverZ(x) + 14 * Math.sin(i * 0.9)] as P2;
});

const mountains = mountainField([
	// the ridges behind the caves, and the hills of the south bank (Manpo, across the river)
	{ x: -260, z: -620, rx: 520, rz: 300, h: 260, seed: 1.7 },
	{ x: 420, z: -520, rx: 420, rz: 260, h: 200, seed: 2.9 },
	{ x: 200, z: 1100, rx: 700, rz: 300, h: 260, seed: 4.1 }
]);

const inPatch = (p: Patch, x: number, z: number) => Math.max(Math.abs(x - p.cx), Math.abs(z - p.cz));
/** How far from either cave patch, for fading the noise out so the ground there is exactly `hill`. */
const nearCaves = (x: number, z: number) => Math.min(inPatch(LOWER, x, z), inPatch(UPPER, x, z));

function height(x: number, z: number): number {
	const s = foot(x, z);
	const quiet = smoothstep(55, 150, nearCaves(x, z));
	let y = hill(x, z) + quiet * (fbm(x / 90, z / 90, 4) * 5 * smoothstep(0, 60, s) + mountains(x, z) * smoothstep(80, 400, s));
	// the flood plain: fields and the village between the foot of the hill and the river
	if (s < 0) y = 3 + fbm(x / 70, z / 70, 3) * 0.5;
	// the Yalu's bed and its far bank rising into the hills of the south
	const dr = z - riverZ(x);
	if (Math.abs(dr) < RIVER_HALF + 24) y = lerp(-3, y, smoothstep(RIVER_HALF - 4, RIVER_HALF + 24, Math.abs(dr)));
	if (dr > RIVER_HALF + 24) y = 3 + (dr - RIVER_HALF - 24) * 0.22 + fbm(x / 80, z / 80, 4) * 6 + mountains(x, z) * smoothstep(150, 500, dr);
	return y;
}

/** The Blender ground where a patch lies, else the stage's. */
function patchHeight(p: Patch, x: number, z: number): number | null {
	const u = (x - (p.cx - p.half)) / p.step;
	const v = (z - (p.cz - p.half)) / p.step;
	if (u < 0 || v < 0 || u > p.n - 1 || v > p.n - 1) return null;
	const i = Math.min(p.n - 2, Math.floor(u));
	const j = Math.min(p.n - 2, Math.floor(v));
	const fu = u - i;
	const fv = v - j;
	const h = (a: number, b: number) => p.h[b * p.n + a] / 10;
	return lerp(lerp(h(i, j), h(i + 1, j), fu), lerp(h(i, j + 1), h(i + 1, j + 1), fu), fv);
}

/** Where things stand: on the patches near the caves, on the ground elsewhere. */
function stand(x: number, z: number): number {
	return patchHeight(LOWER, x, z) ?? patchHeight(UPPER, x, z) ?? height(x, z);
}

function makeGround(): Ground {
	const color = (x: number, z: number, y: number, slope: number): string => {
		const n = noise(x / 13, z / 13);
		const s = foot(x, z);
		const dr = Math.abs(z - riverZ(x));
		if (dr < RIVER_HALF + 8) return n > 0 ? '#8d8268' : '#7d735c';
		if (s < 0 && dr < RIVER_HALF + 40) return pick(['#9a8f74', '#a69a7c'], (n + 1) / 2);
		if (s < 0) return pick(['#a58f5c', '#9a8452', '#8a7a4c', '#6f7a48'], (n + 1) / 2);
		if (slope > 0.75) return pick(['#77746a', '#85817a'], (n + 1) / 2);
		// the forest floor in the tenth month: oak leaves down, the pines still green above
		return pick(['#5c4527', '#6a5030', '#4f4a2c', '#5d5532'], (n + 1) / 2);
	};
	const cover = (x: number, z: number, y: number, slope: number): number => {
		if (foot(x, z) < 8 || slope > 0.9 || nearCaves(x, z) < 50) return 0;
		return 0.55 + 0.4 * smoothstep(20, 200, foot(x, z));
	};
	// under each patch the ground drops out of sight, below the caves' floors
	const sink = (x: number, z: number): number => {
		let s = 0;
		for (const p of [LOWER, UPPER]) {
			const e = inPatch(p, x, z);
			if (e >= p.half - 1) continue;
			const h = height(x, z);
			s = Math.max(s, (h - (Math.min(h, p.floor) - 4)) * smoothstep(p.half - 1, p.half - 7, e));
		}
		return s;
	};
	return { height, color, cover, sink };
}

/** The procession's way: Tongcheondong, round the crag to the lower terrace, then down to the river. */
const WAY_UP: P2[] = [
	[-97, -66], [-86, -56], [-72, -50], [-62, -38], [-54, -22], [-44, -6], [-32, 8], [-18, 15], [-4, 16]
];
const WAY_DOWN: P2[] = [
	[8, 8], [20, -1], [34, 12], [44, 32], [36, 58], [30, 84], [46, 108], [62, 128], [56, 160], [48, 190], [64, 214], [78, 238], [72, 262], [76, 280]
];
/** The god's seat by the water, and the litter halfway down. */
const SEAT = { x: 80, z: 292, yaw: Math.PI * 0.75 };

/** The flames on the torches: little cones that breathe, and the stage's lamps parked on them. */
function flames(points: [number, number, number][]): { mesh: THREE.InstancedMesh; tick(t: number): void } {
	const geo = new THREE.ConeGeometry(0.16, 0.62, 7, 1, true);
	geo.translate(0, 0.28, 0);
	const mat = new THREE.MeshBasicMaterial({ color: '#ffb04a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
	mat.userData.owned = true;
	const mesh = new THREE.InstancedMesh(geo, mat, points.length);
	mesh.name = 'flames';
	const m = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const v = new THREE.Vector3();
	const s = new THREE.Vector3();
	const tick = (t: number) => {
		points.forEach(([x, y, z], i) => {
			const k = 0.85 + 0.2 * Math.sin(t * 9 + i * 1.7) + 0.1 * Math.sin(t * 23 + i);
			m.compose(v.set(x, y, z), q, s.set(1, k, 1));
			mesh.setMatrixAt(i, m);
		});
		mesh.instanceMatrix.needsUpdate = true;
	};
	tick(0);
	mesh.computeBoundingSphere();
	return { mesh, tick };
}

export function buildSuhyeol(_opts: BuildOptions): SiteBuild {
	const g = makeGround();
	const s = startSite('suhyeol', g, { near: NEAR, cell: 3, far: 16000, farCell: 90, center: [0, 120], seed: 1983 });
	const { root, b, forest, town, cover, rand } = s;
	const labels: Label[] = s.labels;

	/* the caves */
	placeGlb(root, '/models/sites/suhyeol-lower.glb', LOWER.cx, 0, LOWER.cz);
	placeGlb(root, '/models/sites/suhyeol-upper.glb', UPPER.cx, 0, UPPER.cz);
	const [lx, lz] = LOWER.mouth;
	const [ux, uz] = UPPER.mouth;
	const [lox, loz] = LOWER.out;
	const [uox, uoz] = UPPER.out;
	labels.push({
		id: 'cave',
		en: 'The great cave',
		ko: '국동대혈',
		at: [lx - lox * 8, LOWER.floor + 16, lz - loz * 8],
		status: 'standing',
		size: 24,
		note: 'Measured in 1983: 25 m wide, 10 m high, 20 m deep, the mouth to the south-east over the Yalu. Most take it for the Suhyeol (隧穴), the cave of the god Su; no find has proved it',
		noteKo: '1983년 실측 너비 25m, 높이 10m, 깊이 20m. 입구는 동남쪽 압록강을 향한다. 흔히 수혈(隧穴)로 보지만 유물로 확인되지는 않았다'
	});
	labels.push({
		id: 'terrace',
		en: 'The terrace',
		ko: '동굴 앞 평대',
		at: [lx + lox * 10, LOWER.floor + 4, lz + loz * 10],
		status: 'standing',
		size: 16,
		note: 'About 30 by 20 m in front of the mouth, ending at a cliff (survey of 1983). Here the god is fetched out and the procession forms'
	});
	labels.push({
		id: 'tongcheon',
		en: 'Tongcheondong',
		ko: '통천동',
		at: [ux - uox * 6, UPPER.floor + 12, uz - uoz * 6],
		status: 'standing',
		size: 20,
		note: 'The cave that goes through to the sky: 20 m wide, 6 m high, 16 m deep, its mouth at 216° and a second opening to the north-east. Some hold this was the Suhyeol',
		noteKo: '하늘로 통하는 굴. 너비 20m, 높이 6m, 깊이 16m, 입구는 남서(216°), 북동으로 또 하나의 구멍이 뚫려 있다'
	});
	labels.push({
		id: 'stone',
		en: 'The stone seat in the cave',
		ko: '굴 안의 돌 대',
		at: [ux - uox * 8.5 - uoz * 5, UPPER.floor + 3, uz - uoz * 8.5 + uox * 5],
		status: 'standing',
		size: 6,
		note: 'A natural stone platform about 2 m square in the south-east of Tongcheondong (measured). That the wooden su stood on it the rest of the year is a reading'
	});

	/* the way down, its torches */
	const up = chaikin(WAY_UP, 2, false);
	const down = chaikin(WAY_DOWN, 2, false);
	for (const path of [up, down]) b.push('path', ribbon(path, 2.6, (x, z) => stand(x, z) + 0.12));
	labels.push({ id: 'way', en: 'The procession’s way', ko: '맞이 길', at: [40, stand(40, 60) + 10, 60], status: 'placed', size: 40, note: 'Down from the caves to the Yalu, about 400 m. The path today climbs some 300 m from the road; this line is ours' });
	const torches: [number, number, number][] = [];
	const lineTorches = (path: P2[], every: number) => {
		let acc = 0;
		let side = 1;
		for (let i = 1; i < path.length; i++) {
			const [x0, z0] = path[i - 1];
			const [x1, z1] = path[i];
			const len = Math.hypot(x1 - x0, z1 - z0);
			acc += len;
			if (acc < every) continue;
			acc = 0;
			side = -side;
			const nx = -(z1 - z0) / len;
			const nz = (x1 - x0) / len;
			const x = x1 + nx * side * 2.1;
			const z = z1 + nz * side * 2.1;
			torches.push([x, stand(x, z), z]);
		}
	};
	lineTorches(up, 14);
	lineTorches(down, 14);
	// round the terrace, at the mouth, and into the cave
	for (const [f, la] of [[2, -13], [2, 13], [16, -13], [16, 13], [-3, -6], [-3, 6], [-10, -4], [-10, 4]]) {
		const x = lx + lox * f + loz * la;
		const z = lz + loz * f - lox * la;
		torches.push([x, f < 0 ? LOWER.floor : stand(x, z), z]);
	}
	for (const [f, la] of [[3, -6], [3, 6], [-3, -4], [-3, 4]]) {
		const x = ux + uox * f + uoz * la;
		const z = uz + uoz * f - uox * la;
		torches.push([x, f < 0 ? UPPER.floor : stand(x, z), z]);
	}
	// a ring round the god's seat by the water
	for (let i = 0; i < 10; i++) {
		const a = (i / 10) * Math.PI * 2;
		const x = SEAT.x + Math.cos(a) * 11;
		const z = SEAT.z + Math.sin(a) * 11;
		torches.push([x, stand(x, z), z]);
	}
	for (const [x, y, z] of torches) placeGlb(root, '/models/sites/dongmaeng-torch.glb', x, y, z, { yaw: rand() * 6.28 });
	const fire = flames(torches.map(([x, y, z]) => [x, y + 2.62, z] as [number, number, number]));
	root.add(fire.mesh);

	/* the god's seat by the river, the offerings, the wooden su */
	const sy = stand(SEAT.x, SEAT.z);
	placeGlb(root, '/models/sites/dongmaeng-seat.glb', SEAT.x, sy, SEAT.z, { yaw: SEAT.yaw });
	const fx = Math.sin(SEAT.yaw);
	const fz = Math.cos(SEAT.yaw);
	placeGlb(root, '/models/sites/dongmaeng-table.glb', SEAT.x + fx * 4.6, stand(SEAT.x + fx * 4.6, SEAT.z + fz * 4.6), SEAT.z + fz * 4.6, { yaw: SEAT.yaw });
	labels.push({
		id: 'seat',
		en: 'The god’s seat (神坐)',
		ko: '신좌',
		at: [SEAT.x, sy + 7, SEAT.z],
		status: 'recorded',
		size: 14,
		note: 'The record: they “set a wooden su on the god’s seat”, east of the capital; the Weilüe says on the water. Where and of what the seat was is ours: an earth platform faced with river stones, a mat, a white awning',
		noteKo: '기록: “목수(木隧)를 신좌에 둔다.” 《위략》은 물가라 한다. 자리의 모습은 창작'
	});
	labels.push({
		id: 'offering',
		en: 'The offerings',
		ko: '제물',
		at: [SEAT.x + fx * 5, sy + 3, SEAT.z + fz * 5],
		status: 'placed',
		size: 6,
		note: 'Wine in four-lugged black jars, millet cakes in a steamer, grain, and the pig: the Samguk Sagi tells of the sacrificial pig (郊豕) running off and being chased (Yuri 19 and 21)'
	});

	// the litter halfway down, the wooden su riding in it toward the river
	const LIT = down[Math.floor(down.length * 0.42)];
	const LIT2 = down[Math.floor(down.length * 0.42) + 1];
	const litYaw = Math.atan2(LIT2[0] - LIT[0], LIT2[1] - LIT[1]) - Math.PI / 2;
	const ly = stand(LIT[0], LIT[1]);
	placeGlb(root, '/models/sites/dongmaeng-litter.glb', LIT[0], ly, LIT[1], { yaw: litYaw });
	placeGlb(root, '/models/sites/dongmaeng-su.glb', LIT[0], ly + 1.47, LIT[1], { yaw: litYaw + Math.PI / 2 });
	labels.push({
		id: 'su',
		en: 'The wooden su (木隧)',
		ko: '목수',
		at: [LIT[0], ly + 6, LIT[1]],
		status: 'recorded',
		size: 8,
		note: 'Recorded, but not what it was. Read here as a carved woman, after the Book of Zhou’s wooden image of the god of Buyeo (Yuhwa); others read a sheaf of grain on a post, or a sacred pole. The litter is ours',
		noteKo: '기록에는 있으나 모습은 모른다. 《주서》의 나무 여인상(부여신, 유화)을 따라 여인상으로 읽었다. 곡식 다발, 신간으로 보는 견해도 있다'
	});

	/* the Yalu, the fields and Shangjiefang's houses on the flat */
	riverStrip(b, RIVER, RIVER_HALF * 2 + 10, 0);
	labels.push({ id: 'yalu', en: 'The Yalu', ko: '압록강', at: [180, 8, riverZ(180)], status: 'standing', size: 80, note: 'About 400 m below the caves. Across it, the hills of Manpo' });
	for (let k = 0; k < 26; k++) {
		const x = -330 + rand() * 230;
		const z = 300 + rand() * 40 - 0.32 * (x + 200);
		if (foot(x, z) > -4 || Math.abs(z - riverZ(x)) < RIVER_HALF + 30) continue;
		town.add(x, height(x, z), z, -0.33 + (rand() - 0.5) * 0.3, 7 + rand() * 3, 5 + rand() * 2, 4, true);
	}
	labels.push({ id: 'village', en: 'Shangjiefang', ko: '상해방촌', at: [-230, 14, 330], status: 'placed', size: 60, note: 'The village at the foot of the caves today (上解放村), 17 km east of Ji’an. Goguryeo’s houses here are ours' });

	/* the woods: oak gone to rust and pine, thick on the slope, none on the crags or the path */
	const nearWay = (x: number, z: number) => {
		for (const path of [up, down]) for (const [px, pz] of path) if (Math.abs(px - x) < 7 && Math.abs(pz - z) < 7) return true;
		return false;
	};
	// the woods run on over the patches' outer soil, so no square clearing shows round the caves; trees
	// there stand on the patch's own heights, and keep off the crags, the terraces and anything steep
	const onPatch: Ground = { ...g, height: stand };
	const steep = (x: number, z: number) => Math.abs(stand(x + 2, z) - stand(x - 2, z)) + Math.abs(stand(x, z + 2) - stand(x, z - 2)) > 3.2;
	const clear = (x: number, z: number) => nearCaves(x, z) < 31 || (nearCaves(x, z) < 47 && steep(x, z)) || nearWay(x, z) || Math.hypot(x - SEAT.x, z - SEAT.z) < 30;
	scatterTrees(forest, onPatch, NEAR, 7000, rand, (x, z) => foot(x, z) > 6 && !clear(x, z), (r) => (r > 0.4 ? 'broad' : r > 0.12 ? 'pine' : 'maple'), [9, 16]);
	scatterTrees(forest, g, { minX: -700, maxX: 700, minZ: 560, maxZ: 800 }, 1500, rand, (x, z) => z - riverZ(x) > RIVER_HALF + 40, (r) => (r > 0.5 ? 'broad' : 'pine'), [9, 15]);
	scatterCover(cover, onPatch, NEAR, 9000, rand, (x, z) => !clear(x, z) && Math.abs(z - riverZ(x)) > RIVER_HALF + 6, 1);

	/* the people: the procession on the way, the gathering at the water, the bearers, the shaman at the mouth */
	const folk = new Folk('goguryeo', stand, 1983);
	folk.walk(['man', 'woman', 'man', 'official', 'woman'], down, 46, { lane: 0.9, speed: 0.5 });
	folk.walk(['man', 'woman', 'official'], up, 10, { lane: 0.8, speed: 0.45 });
	for (const [dx, dz] of [[-2.1, -0.6], [-2.1, 0.6], [2.1, -0.6], [2.1, 0.6]]) {
		const c = Math.cos(litYaw);
		const sn = Math.sin(litYaw);
		folk.stand('man', LIT[0] + dx * c + dz * sn, LIT[1] - dx * sn + dz * c, litYaw + Math.PI / 2);
	}
	folk.knot(['lady'], lx + lox * 5, lz + loz * 5, 1, 1, { y: LOWER.floor });
	folk.knot(['official', 'official', 'guard'], lx + lox * 9, lz + loz * 9, 5, 3, { y: LOWER.floor });
	folk.audience(SEAT.x, SEAT.z, SEAT.yaw, { gap: 8, near: 12, far: 40, n: 8, who: 'man' });
	folk.knot(['man', 'woman', 'woman', 'man', 'man', 'woman'], SEAT.x + fx * 30, SEAT.z + fz * 30, 14, 26);
	folk.knot(['official', 'noble', 'official'], SEAT.x + fx * 9, SEAT.z + fz * 9, 3, 3);

	const views: View[] = [
		{ id: 'aerial', en: 'Over the caves and the river', ko: '전경', pos: [260, 230, 420], target: [10, 60, 60], fov: 44 },
		{ id: 'terrace', en: 'On the terrace', ko: '동굴 앞', pos: [lx + lox * 17, LOWER.floor + 3, lz + loz * 17], target: [lx - lox * 6, LOWER.floor + 4, lz - loz * 6], fov: 52 },
		{ id: 'inside', en: 'From inside the cave', ko: '굴 안에서', pos: [lx - lox * 15, LOWER.floor + 2, lz - loz * 15], target: [lx + lox * 30, LOWER.floor - 6, lz + loz * 30], fov: 58 },
		{ id: 'tongcheon', en: 'Tongcheondong', ko: '통천동', pos: [ux + uox * 15, UPPER.floor + 5, uz + uoz * 15], target: [ux, UPPER.floor + 2, uz], fov: 50 },
		{ id: 'way', en: 'The way down', ko: '맞이 길', pos: [90, 70, 150], target: [30, 40, 60], fov: 46 },
		{ id: 'seat', en: 'The god’s seat by the water', ko: '물가의 신좌', pos: [SEAT.x + fx * 22, sy + 6, SEAT.z + fz * 22], target: [SEAT.x, sy + 1.5, SEAT.z], fov: 44 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [0, 900, 160], target: [0, 0, 150], fov: 46 }
	];

	const site = assemble({
		...s,
		labels,
		views,
		center: [20, 140],
		radius: 340,
		haze: '#d8d2c4',
		water: { color: '#4f6b6a', roughness: 0.25 },
		mist: { height: g.height, box: { minX: -1500, maxX: 1500, minZ: -1200, maxZ: 1800 }, layers: [{ y: 6, opacity: 0.16 }] },
		wardrobe: { dress: 'goguryeo', x: SEAT.x + fx * 34, z: SEAT.z + fz * 34 + 20, y: stand(SEAT.x + fx * 34, SEAT.z + fz * 34 + 20), note: 'Goguryeo dress at the Dongmaeng: the officials in their feathered caps, the people in white' },
		life: { kingdom: 'goguryeo', people: 0, height: stand, folk, seed: 1983, river: RIVER, bank: RIVER_HALF + 14, waterY: 0, boats: 3 }
	});
	// the torches light the night; the stage parks its few real lights on them
	site.lamps.push(...torches.map(([x, y, z]) => [x, y + 2.8, z] as [number, number, number]));
	const tick = site.tick.bind(site);
	site.tick = (t, dt) => {
		tick(t, dt);
		fire.tick(t);
	};
	return site;
}
