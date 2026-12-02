import * as THREE from 'three';
import { fbm, noise, smoothstep, type Bounds } from './geo';
import { at, type Builder } from './kit';
import { type Ground } from './terrain';
import { mountainField, startSite, assemble, scatterTrees } from './common';
import { snowColor, cloudSea } from './fortress';
import type { BuildOptions, SiteBuild, View } from './types';

/*
 * Mt. Pektu (백두산). A volcanic massif, not a lone cone: Heaven Lake in an oval
 * caldera, a jagged rim of peaks (the north rim highest), and a ring of lesser
 * mountains on the plateau around it. One sandalwood stands on the south rim —
 * the 신단수, where the sky chariot comes down. The `fall` camera and the chariot
 * share one line: the car sits partway from `FALL_POS` toward the tree, so a film
 * dolly along that view rushes the lens past the chariot and down onto the rim.
 * The chariot is heaven's car for this descent — open, gold and white — and not
 * the five-dragon car on Haemosu's isle.
 */

const RIM = 470;
/** Lake surface, well below the rim so the inner wall reads. */
const LAKE = RIM - 62;
const CRATER = 210;
const CLOUD = 250;
/** South rim, where the sandalwood stands. +z is south. */
const TREE_X = 28;
const TREE_Z = CRATER * 0.92 + 18;

/**
 * The dive. The film's fall shot uses these numbers.
 * The camera sits well south of the cone and only a little above the line of
 * sight, so the upper frame is sky and the white head is the thing ahead.
 * The chariot is close to the lens (CHARIOT_T). A film dolly must stay under
 * that fraction or the lens flies through the car.
 */
const FALL_POS: [number, number, number] = [36, 760, 1480];
const FALL_TARGET: [number, number, number] = [TREE_X, RIM + 18, TREE_Z];
const CHARIOT_T = 0.2;
const CHARIOT_SCALE = 7;

const NEAR: Bounds = { minX: -1500, maxX: 1500, minZ: -1400, maxZ: 1500 };

/** Named rim peaks. Angle 0 faces south (+z); π is the high north rim. */
const RIM_PEAKS = [
	{ a: Math.PI, h: 120, w: 0.38 },
	{ a: Math.PI + 0.7, h: 72, w: 0.3 },
	{ a: Math.PI - 0.85, h: 84, w: 0.32 },
	{ a: 1.15, h: 58, w: 0.36 },
	{ a: -1.25, h: 64, w: 0.34 },
	{ a: 0.25, h: 36, w: 0.46 }
];

/** Lesser mountains on the plateau. Paektu is the highest, not the only one. */
const SATELLITES = [
	{ x: 560, z: 1080, r: 420, h: 440 },
	{ x: -520, z: 960, r: 400, h: 420 },
	{ x: 140, z: -980, r: 460, h: 460 },
	{ x: 1100, z: 280, r: 520, h: 400 },
	{ x: -1240, z: -180, r: 640, h: 410 },
	{ x: 280, z: -1500, r: 700, h: 430 },
	{ x: -700, z: 1400, r: 560, h: 360 },
	{ x: 1700, z: -700, r: 480, h: 280 },
	{ x: -1800, z: 900, r: 520, h: 270 },
	{ x: 200, z: 2100, r: 800, h: 300 },
	{ x: -200, z: -2200, r: 860, h: 320 }
];

const ranges = mountainField([
	{ x: -4200, z: -2600, rx: 1600, rz: 1300, h: 280, seed: 2.2 },
	{ x: 4500, z: -1600, rx: 1500, rz: 1400, h: 250, seed: 3.4 },
	{ x: -3600, z: 3400, rx: 1600, rz: 1200, h: 200, seed: 4.6 },
	{ x: 3900, z: 3800, rx: 1700, rz: 1400, h: 220, seed: 5.8 },
	{ x: 200, z: -4800, rx: 2200, rz: 1100, h: 240, seed: 6.1 },
	{ x: -900, z: 4600, rx: 1400, rz: 900, h: 180, seed: 7.4 }
]);

/** Oval distance: the caldera is longer north–south than east–west. */
function oval(x: number, z: number): number {
	return Math.hypot(x / 0.78, z);
}

function rimAt(a: number): number {
	let h = RIM;
	for (const p of RIM_PEAKS) {
		const d = Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a));
		h += p.h * Math.exp(-(d * d) / (p.w * p.w));
	}
	return h;
}

function satellites(x: number, z: number): number {
	let y = 0;
	for (const c of SATELLITES) {
		const d = Math.hypot((x - c.x) / c.r, (z - c.z) / c.r);
		if (d >= 1) continue;
		const f = 1 - d;
		y = Math.max(y, c.h * f * f * (3 - 2 * f));
	}
	return y;
}

function massif(x: number, z: number): number {
	const d = oval(x, z);
	const n = fbm(x / 220, z / 220, 4);
	const rim = rimAt(Math.atan2(x, z));
	if (d <= CRATER) {
		const t = d / CRATER;
		const floor = LAKE - 22;
		return floor + (rim - floor) * Math.pow(t, 1.35) + n * 2.2 * t;
	}
	const u = Math.min(1, (d - CRATER) / 1600);
	const flank = rim * Math.pow(1 - u, 1.05);
	const shoulder = d < CRATER + 90 ? 0 : satellites(x, z);
	return Math.max(flank, shoulder) + n * 10 * smoothstep(0.05, 0.45, u);
}

function makeGround(): Ground {
	const height = (x: number, z: number) => {
		const base = 90 * (1 - smoothstep(500, 3400, Math.hypot(x, z)));
		return base + ranges(x, z) * 0.55 + massif(x, z);
	};
	const color = (x: number, z: number, y: number, slope: number): string => {
		const d = oval(x, z);
		const n = noise(x / 23, z / 23);
		if (d < CRATER * 0.9 && y < LAKE + 1.5) return n > 0 ? '#16384a' : '#0e2c3c';
		if (d < CRATER + 22 && slope > 0.25) return n > 0 ? '#6a675f' : '#514e48';
		if (y > 400) return n > 0 ? '#f7f9fc' : '#e6ebf1';
		if (y > 330) return n > 0.2 ? '#d5dbd4' : '#b7c0b4';
		if (slope > 0.55) return n > 0 ? '#6e6a62' : '#5c5954';
		if (y > CLOUD) return n > 0 ? '#3d5344' : '#2c4034';
		return snowColor(slope, n);
	};
	const cover = (x: number, z: number, y: number, slope: number): number => {
		const d = oval(x, z);
		if (d < CRATER + 30 || slope > 0.72 || y > 390) return 0;
		return y > CLOUD - 10 ? 0.4 : 0.16;
	};
	return { height, color, cover };
}

function mix3(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
	return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Local +z points along the dive, nose down toward the sandalwood. */
function diveMatrix(from: [number, number, number], to: [number, number, number], scale: number): THREE.Matrix4 {
	const dx = to[0] - from[0];
	const dy = to[1] - from[1];
	const dz = to[2] - from[2];
	const horiz = Math.hypot(dx, dz) || 1;
	const yaw = Math.atan2(dx, dz);
	const pitch = Math.atan2(-dy, horiz);
	const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
	return new THREE.Matrix4().compose(new THREE.Vector3(from[0], from[1], from[2]), q, new THREE.Vector3(scale, scale, scale));
}

function put(b: Builder, mat: 'gold' | 'white' | 'wood' | 'dark' | 'cloud' | 'stone' | 'green' | 'lawn', geo: THREE.BufferGeometry, local: THREE.Matrix4, world: THREE.Matrix4): void {
	b.push(mat, geo, world.clone().multiply(local));
}

/** Open sky chariot on the dive line. Built facing +z, then aimed down the fall. */
function skyChariot(b: Builder, world: THREE.Matrix4): void {
	const bed = new THREE.BoxGeometry(6.2, 0.45, 11);
	put(b, 'gold', bed, at(0, 0, 0), world);
	put(b, 'wood', new THREE.BoxGeometry(5.2, 0.18, 9.4), at(0, 0.28, -0.2), world);
	// rails
	for (const x of [-2.7, 2.7]) {
		put(b, 'gold', new THREE.BoxGeometry(0.18, 0.7, 10.2), at(x, 0.7, 0), world);
	}
	put(b, 'gold', new THREE.BoxGeometry(5.6, 0.7, 0.18), at(0, 0.7, -5.2), world);
	// canopy: four posts and a pale roof, open at the front
	for (const [x, z] of [[-2.2, -3.2], [2.2, -3.2], [-2.2, 1.2], [2.2, 1.2]] as [number, number][]) {
		put(b, 'gold', new THREE.BoxGeometry(0.16, 3.1, 0.16), at(x, 2.1, z), world);
	}
	put(b, 'white', new THREE.BoxGeometry(5.4, 0.16, 5.6), at(0, 3.7, -1), world);
	// the man, at the back of the car where the chase camera sees him: gold cloak, pale head
	put(b, 'gold', new THREE.BoxGeometry(1.15, 2.2, 0.55), at(0, 1.8, -4.4), world);
	put(b, 'white', new THREE.SphereGeometry(0.42, 10, 8), at(0, 3.15, -4.35), world);
	put(b, 'gold', new THREE.BoxGeometry(0.28, 1.15, 0.28), at(-0.9, 2, -4.1), world);
	put(b, 'gold', new THREE.BoxGeometry(0.28, 1.15, 0.28), at(0.9, 2, -4.1), world);
	for (const x of [-3.15, 3.15]) {
		for (const z of [-3.1, 3.2]) {
			const wheel = new THREE.CylinderGeometry(1.35, 1.35, 0.22, 14);
			wheel.rotateZ(Math.PI / 2);
			put(b, 'dark', wheel, at(x, -0.15, z), world);
		}
	}
}

/** The 신단수: a sandalwood, dark fissured trunk and a dense evergreen crown. Not a birch. */
function sandalwood(b: Builder, x: number, y: number, z: number): void {
	const h = 16;
	put(b, 'wood', new THREE.CylinderGeometry(0.55, 0.95, h * 0.62, 8), at(x, y + h * 0.31, z), new THREE.Matrix4());
	const upper = new THREE.CylinderGeometry(0.28, 0.48, h * 0.42, 7);
	upper.rotateZ(0.12);
	put(b, 'dark', upper, at(x + 0.15, y + h * 0.58, z - 0.1), new THREE.Matrix4());
	for (const [dx, dy, dz, lean] of [
		[1.6, 0.48, 0.4, -0.7],
		[-1.5, 0.52, -0.3, 0.65],
		[0.3, 0.62, 1.4, 0.4]
	] as const) {
		const limb = new THREE.CylinderGeometry(0.12, 0.22, 4.2, 6);
		limb.rotateZ(lean);
		put(b, 'wood', limb, at(x + dx * 0.45, y + h * dy, z + dz * 0.45), new THREE.Matrix4());
	}
	put(b, 'green', new THREE.IcosahedronGeometry(5.4, 1), at(x, y + h * 0.78, z), new THREE.Matrix4());
	put(b, 'lawn', new THREE.IcosahedronGeometry(3.6, 1), at(x + 2.2, y + h * 0.7, z + 1.1), new THREE.Matrix4());
	put(b, 'green', new THREE.IcosahedronGeometry(3.1, 1), at(x - 2.0, y + h * 0.74, z - 1.3), new THREE.Matrix4());
	put(b, 'lawn', new THREE.IcosahedronGeometry(2.4, 0), at(x + 0.4, y + h * 0.92, z - 0.6), new THREE.Matrix4());
	put(b, 'green', new THREE.IcosahedronGeometry(2.2, 0), at(x - 0.8, y + h * 0.6, z + 1.8), new THREE.Matrix4());
	// stones at the roots
	for (let i = 0; i < 8; i++) {
		const a = (i / 8) * Math.PI * 2;
		put(b, 'stone', new THREE.BoxGeometry(0.7, 0.45, 0.55), at(x + Math.cos(a) * 3.2, y + 0.2, z + Math.sin(a) * 3.2, a), new THREE.Matrix4());
	}
	// the man, arrived: gold cloak at the tree, facing the lake
	put(b, 'gold', new THREE.BoxGeometry(0.55, 1.15, 0.32), at(x + 1.4, y + 0.85, z + 1.6), new THREE.Matrix4());
	put(b, 'white', new THREE.SphereGeometry(0.18, 8, 6), at(x + 1.4, y + 1.55, z + 1.6), new THREE.Matrix4());
}

export function buildPaektu(_opts: BuildOptions): SiteBuild {
	const g = makeGround();
	const s = startSite('paektu', g, { near: NEAR, cell: 8, far: 18000, farCell: 85, center: [0, 40], seed: 73, palette: { snow: 0.9 } });
	const { p, root, b, forest, cover, labels, rand } = s;

	const lake = new THREE.CircleGeometry(CRATER * 0.7, 64);
	lake.rotateX(-Math.PI / 2);
	b.push('water', lake, at(0, LAKE, 0));

	const by = g.height(TREE_X, TREE_Z);
	sandalwood(b, TREE_X, by, TREE_Z);

	const chariotAt = mix3(FALL_POS, FALL_TARGET, CHARIOT_T);
	skyChariot(b, diveMatrix(chariotAt, FALL_TARGET, CHARIOT_SCALE));

	// cloud banks off the dive line, up in the sky, so the fall reads as a tunnel
	for (let i = 0; i < 8; i++) {
		const t = 0.28 + (i % 4) * 0.08;
		const side = i < 4 ? -1 : 1;
		const p3 = mix3(FALL_POS, FALL_TARGET, t);
		const puff = new THREE.SphereGeometry(28 + (i % 3) * 16, 8, 6);
		b.push('cloud', puff, at(p3[0] + side * (180 + (i % 3) * 40), p3[1] + 80, p3[2]));
	}

	scatterTrees(
		forest,
		g,
		NEAR,
		4200,
		rand,
		(x, z) => {
			const d = Math.hypot(x, z);
			const y = g.height(x, z);
			return d > CRATER + 50 && y > CLOUD - 20 && y < RIM - 130;
		},
		() => 'pine',
		[7, 13]
	);
	for (let k = 0; k < 2400; k++) {
		const x = -900 + rand() * 1800;
		const z = -800 + rand() * 1700;
		const d = Math.hypot(x, z);
		if (d < CRATER + 30) continue;
		const y = g.height(x, z);
		if (y < CLOUD || y > RIM - 20) continue;
		const steep = Math.abs(g.height(x + 3, z) - y) + Math.abs(g.height(x, z + 3) - y);
		if (steep < 1.2 && rand() > 0.4) continue;
		cover.add(steep > 2.4 ? 'rock' : 'shrub', x, y - 0.2, z, steep > 2.4 ? 1.4 + rand() * 2 : 0.6 + rand());
	}

	root.add(cloudSea(p, rand, { cx: 0, cz: 40, r0: 280, r1: 8000, y: CLOUD, height: g.height, puffs: 140, open: (x, z) => smoothstep(CLOUD + 30, CLOUD + 140, g.height(x, z)) }));

	labels.push({ id: 'birch', en: 'The sandalwood', ko: '신단수', at: [TREE_X, by + 14, TREE_Z], status: 'fictional', note: 'The sandalwood on the south rim, where the chariot comes down' });
	labels.push({ id: 'lake', en: 'Heaven Lake', ko: '천지', at: [0, LAKE + 4, 0], status: 'placed', note: 'The blue crater lake, oval, walled by the rim peaks' });
	labels.push({ id: 'head', en: 'The white head', ko: '백두', at: [0, RIM + 70, -CRATER], status: 'placed', note: 'The high north rim. Lesser mountains stand around the plateau' });

	const views: View[] = [
		{ id: 'fall', en: 'The fall', ko: '하강', pos: FALL_POS, target: FALL_TARGET, fov: 34 },
		{ id: 'rim', en: 'The sandalwood', ko: '신단수', pos: [TREE_X, by + 4, TREE_Z + 26], target: [TREE_X, by + 8, TREE_Z - 4], fov: 38 },
		{ id: 'lake', en: 'Heaven Lake', ko: '천지', pos: [-40, LAKE + 8, -36], target: [TREE_X, by + 8, TREE_Z], fov: 46 },
		{ id: 'below', en: 'From the clouds', ko: '구름 아래', pos: [80, CLOUD + 40, 720], target: [0, RIM, 0], fov: 42 },
		{ id: 'board', en: 'The white head', ko: '백두산', pos: [640, RIM + 180, 860], target: [0, RIM - 20, 20], fov: 40 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [0, 1600, 80], target: [0, 0, 40], fov: 38 }
	];

	return assemble({
		...s,
		mist: {
			height: g.height,
			box: { minX: -2800, maxX: 2800, minZ: -2800, maxZ: 2800 },
			layers: [
				{ y: CLOUD - 8, opacity: 0.42 },
				{ y: CLOUD + 22, opacity: 0.16 }
			]
		},
		views,
		center: [0, 80],
		radius: 640,
		haze: '#d5e0ea',
		water: { color: '#0e5f86', roughness: 0.12, metalness: 0.42 },
		weather: { snow: true }
	});
}
