import * as THREE from 'three';

/**
 * The siege's own things, built from boxes and turned wood: the far soldiers, the ram, the tower,
 * ladders, the engines on the wall and what they throw. The repo has no siege models yet, so these are
 * ours. Each is one merged geometry painted by vertex colour, so a crowd of them is one draw call.
 */

type Part = [THREE.BufferGeometry, THREE.ColorRepresentation];
const M = new THREE.Matrix4();
const E = new THREE.Euler();

function shape(g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): THREE.BufferGeometry {
	if (rx || ry || rz) g.applyMatrix4(M.makeRotationFromEuler(E.set(rx, ry, rz)));
	return g.translate(x, y, z);
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => shape(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
const cyl = (rt: number, rb: number, h: number, x: number, y: number, z: number, seg = 8, rx = 0, ry = 0, rz = 0) =>
	shape(new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z, rx, ry, rz);
const ball = (r: number, x: number, y: number, z: number, seg = 8, sy = 1) => shape(new THREE.SphereGeometry(r, seg, Math.max(4, seg >> 1)).scale(1, sy, 1), x, y, z);

/** Merge painted parts into one geometry with a colour per vertex. */
export function merge(parts: Part[]): THREE.BufferGeometry {
	let n = 0;
	const flat = parts.map(([g, c]) => {
		const f = g.index ? g.toNonIndexed() : g;
		if (f !== g) g.dispose();
		n += f.attributes.position.count;
		return [f, new THREE.Color(c)] as const;
	});
	const pos = new Float32Array(n * 3);
	const nor = new Float32Array(n * 3);
	const col = new Float32Array(n * 3);
	let o = 0;
	for (const [f, c] of flat) {
		const k = f.attributes.position.count;
		if (!f.attributes.normal) f.computeVertexNormals();
		pos.set(f.attributes.position.array as Float32Array, o * 3);
		nor.set(f.attributes.normal.array as Float32Array, o * 3);
		for (let i = 0; i < k; i++) {
			col[(o + i) * 3] = c.r;
			col[(o + i) * 3 + 1] = c.g;
			col[(o + i) * 3 + 2] = c.b;
		}
		o += k;
		f.dispose();
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
	g.setAttribute('color', new THREE.BufferAttribute(col, 3));
	g.computeBoundingSphere();
	return g;
}

/* ------------------------------------------------------------------ the two armies' colours */

/** Tang: the bright lamellar of the mingguang coat, an amber round shield, a spear with a red tassel. */
export const TANG = {
	plate: '#d6a446',
	skirt: '#a8321e',
	trousers: '#5a2a1c',
	helm: '#c9ccd2',
	tassel: '#c0281c',
	mirror: '#f1efe6',
	shield: '#b45309',
	boss: '#f1c76a',
	spear: '#6b4a2c',
	blade: '#d5d9de',
	flag: '#c98a2b'
};
/** Goguryeo: red coats under black lamellae, red plumes, the horn bow. */
export const GOG = { coat: '#8f2a26', plate: '#2b2930', trim: '#c22a22', trousers: '#1f1d22', helm: '#34323a', plume: '#c22a22', bow: '#4a2e1c', quiver: '#6a3a22' };
const SKIN = '#d8b08c';
const BOOT = '#1f1814';
const WOOD = '#6b4a2c';
const DARK = '#3e2c1c';
const HIDE = '#7d6a4f';
const IRON = '#3d3d42';

/** A soldier seen from afar (feet at the origin, facing +z): one draw call for a whole army. */
export function soldierGeometry(side: 'tang' | 'gog'): THREE.BufferGeometry {
	const t = side === 'tang';
	const body = t ? TANG.plate : GOG.plate;
	const parts: Part[] = [
		[box(0.14, 0.8, 0.17, 0.1, 0.44, 0), t ? TANG.trousers : GOG.trousers],
		[box(0.14, 0.8, 0.17, -0.1, 0.44, 0), t ? TANG.trousers : GOG.trousers],
		[box(0.15, 0.1, 0.27, 0.1, 0.05, 0.04), BOOT],
		[box(0.15, 0.1, 0.27, -0.1, 0.05, 0.04), BOOT],
		[cyl(0.22, 0.31, 0.48, 0, 0.84, 0, 10), t ? TANG.skirt : GOG.coat],
		[cyl(0.25, 0.21, 0.5, 0, 1.31, 0, 10), body],
		[cyl(0.226, 0.226, 0.07, 0, 1.07, 0, 10), t ? '#7a2a1a' : GOG.trim],
		[box(0.13, 0.52, 0.14, 0.31, 1.3, 0, 0, 0, 0.14), body],
		[box(0.13, 0.52, 0.14, -0.31, 1.3, 0, 0, 0, -0.14), body],
		[cyl(0.06, 0.07, 0.1, 0, 1.6, 0, 6), SKIN],
		[ball(0.11, 0, 1.7, 0.01, 8), SKIN]
	];
	if (t) {
		parts.push(
			[cyl(0.05, 0.16, 0.22, 0, 1.82, 0, 8), TANG.helm],
			[ball(0.05, 0, 1.95, 0, 6), TANG.tassel],
			[cyl(0.075, 0.075, 0.03, 0.1, 1.38, 0.24, 10, Math.PI / 2), TANG.mirror],
			[cyl(0.075, 0.075, 0.03, -0.1, 1.38, 0.24, 10, Math.PI / 2), TANG.mirror],
			[cyl(0.37, 0.37, 0.05, 0.42, 1.15, 0.12, 14, Math.PI / 2), TANG.shield],
			[cyl(0.1, 0.1, 0.08, 0.42, 1.15, 0.15, 8, Math.PI / 2), TANG.boss],
			[cyl(0.02, 0.02, 2.5, -0.36, 1.2, 0.08, 5), TANG.spear],
			[cyl(0, 0.04, 0.26, -0.36, 2.58, 0.08, 5), TANG.blade],
			[ball(0.055, -0.36, 2.42, 0.08, 6), TANG.tassel]
		);
	} else {
		const bow = new THREE.TorusGeometry(0.62, 0.018, 4, 12, 2.2);
		bow.rotateZ(-1.1);
		parts.push(
			[ball(0.14, 0, 1.75, 0, 8, 0.9), GOG.helm],
			[box(0.03, 0.24, 0.03, 0, 1.98, -0.02), GOG.plume],
			[box(0.28, 0.06, 0.06, 0, 1.69, 0.12), GOG.helm],
			[shape(bow, 0.06, 1.2, 0.16), GOG.bow],
			[cyl(0.07, 0.06, 0.62, 0.12, 1.26, -0.22, 6, 0.15), GOG.quiver]
		);
	}
	return merge(parts);
}

/** A ram under a hide roof on four wheels, the iron-headed log toward +z. */
export function ramGeometry(): THREE.BufferGeometry {
	const parts: Part[] = [[box(2.4, 0.24, 6, 0, 0.75, 0), WOOD]];
	for (const x of [-1.32, 1.32]) for (const z of [-2, 2]) parts.push([cyl(0.55, 0.55, 0.26, x, 0.55, z, 10, 0, 0, Math.PI / 2), DARK]);
	for (const x of [-1.05, 1.05]) for (const z of [-2.8, 0, 2.8]) parts.push([box(0.16, 1.9, 0.16, x, 1.75, z), WOOD]);
	parts.push([box(1.75, 0.12, 6.4, -0.62, 2.85, 0, 0, 0, 0.72), HIDE], [box(1.75, 0.12, 6.4, 0.62, 2.85, 0, 0, 0, -0.72), HIDE]);
	parts.push([box(0.2, 0.2, 6.6, 0, 3.45, 0), WOOD]);
	parts.push([cyl(0.26, 0.26, 6.8, 0, 1.55, 0.7, 10, Math.PI / 2), '#5c4128'], [cyl(0.32, 0.36, 0.7, 0, 1.55, 4.3, 10, Math.PI / 2), IRON]);
	return merge(parts);
}

/** A siege tower: three floors behind hide, a fighting top, big wheels, Tang's banner. */
export function towerGeometry(): THREE.BufferGeometry {
	const parts: Part[] = [];
	for (const x of [-1.9, 1.9]) for (const z of [-1.9, 1.9]) parts.push([box(0.32, 11.4, 0.32, x * 0.92, 5.9, z * 0.92, z * -0.012, 0, x * 0.012), WOOD]);
	for (const y of [0.6, 4, 7.6, 11]) parts.push([box(4.1, 0.22, 4.1, 0, y, 0), DARK]);
	parts.push([box(3.9, 10, 0.1, 0, 5.6, 1.95), HIDE], [box(0.1, 10, 3.9, 1.95, 5.6, 0), HIDE], [box(0.1, 10, 3.9, -1.95, 5.6, 0), HIDE]);
	for (const y of [2.2, 5.8, 9.4]) parts.push([box(4, 0.16, 0.14, 0, y, 2.02), DARK]);
	for (const [x, z, w, d] of [
		[0, 1.95, 4.1, 0.14],
		[0, -1.95, 4.1, 0.14],
		[1.95, 0, 0.14, 4.1],
		[-1.95, 0, 0.14, 4.1]
	])
		parts.push([box(w, 1.1, d, x, 11.6, z), WOOD]);
	for (const x of [-2.1, 2.1]) for (const z of [-1.4, 1.4]) parts.push([cyl(0.8, 0.8, 0.3, x, 0.8, z, 12, 0, 0, Math.PI / 2), DARK]);
	parts.push([box(3.2, 0.14, 2.6, 0, 11.2, 3.2, -1.2), WOOD]);
	parts.push([cyl(0.06, 0.06, 4, 1.6, 13.6, -1.6, 5), DARK], [box(1.6, 1, 0.04, 2.42, 15, -1.6), TANG.flag], [box(1.6, 0.14, 0.05, 2.42, 14.45, -1.6), TANG.tassel]);
	return merge(parts);
}

/** A scaling ladder, 1 m long up +y (stretched to fit). */
export function ladderGeometry(): THREE.BufferGeometry {
	const parts: Part[] = [[box(0.06, 1, 0.06, -0.24, 0.5, 0), WOOD]];
	parts.push([box(0.06, 1, 0.06, 0.24, 0.5, 0), WOOD]);
	for (let k = 1; k < 8; k++) parts.push([box(0.48, 0.03, 0.035, 0, k / 8, 0), '#8a6a44']);
	return merge(parts);
}

/** The traction stone-thrower's frame (the arm is apart so it can swing), facing +z. */
export function throwerGeometry(): { frame: THREE.BufferGeometry; arm: THREE.BufferGeometry; pivot: number } {
	const parts: Part[] = [];
	for (const x of [-0.85, 0.85]) {
		parts.push([box(0.2, 0.2, 2.8, x, 0.12, 0), WOOD]);
		parts.push([box(0.18, 3.1, 0.18, x, 1.55, -0.62, 0.38), WOOD], [box(0.18, 3.1, 0.18, x, 1.55, 0.62, -0.38), WOOD]);
	}
	parts.push([box(1.9, 0.18, 0.18, 0, 0.12, 1.2), WOOD], [box(1.9, 0.18, 0.18, 0, 0.12, -1.2), WOOD], [cyl(0.09, 0.09, 1.9, 0, 3, 0, 6, 0, 0, Math.PI / 2), IRON]);
	parts.push([ball(0.3, 0.5, 0.35, 1.1, 6), '#9a948a'], [ball(0.26, -0.45, 0.3, 1.25, 6), '#8a847a']);
	const arm = merge([
		[box(0.16, 0.16, 6.2, 0, 0, -1.4), '#5c4128'],
		[box(0.5, 0.5, 0.5, 0, 0, -4.4), '#7a6a52'],
		[cyl(0.015, 0.015, 1.6, 0.3, -0.8, 1.5, 4), '#c9b99a'],
		[cyl(0.015, 0.015, 1.6, -0.3, -0.8, 1.5, 4), '#c9b99a']
	]);
	return { frame: merge(parts), arm, pivot: 3 };
}

/** A bed crossbow on its frame, shooting along +z. */
export function crossbowGeometry(): THREE.BufferGeometry {
	const bow = new THREE.TorusGeometry(1.35, 0.06, 5, 14, 2.1);
	bow.rotateZ(-1.05);
	bow.rotateX(-Math.PI / 2);
	bow.rotateY(Math.PI / 2);
	const parts: Part[] = [[box(0.34, 0.24, 2.6, 0, 1.05, 0), WOOD]];
	for (const x of [-0.6, 0.6]) for (const z of [-0.9, 0.9]) parts.push([box(0.14, 1, 0.14, x, 0.5, z), DARK]);
	parts.push([box(1.4, 0.12, 0.14, 0, 0.6, -0.9), DARK], [box(1.4, 0.12, 0.14, 0, 0.6, 0.9), DARK]);
	parts.push([shape(bow, 0, 1.1, -0.3), '#3a2a1e'], [box(2.5, 0.02, 0.02, 0, 1.12, -0.5), '#e8dfc8']);
	parts.push([cyl(0.04, 0.04, 1.9, 0, 1.22, 0.2, 5, Math.PI / 2), '#8a6a44'], [cyl(0, 0.07, 0.3, 0, 1.22, 1.3, 6, Math.PI / 2), IRON]);
	return merge(parts);
}

/** A bronze brazier and its stack of oil pots. */
export function brazierGeometry(): THREE.BufferGeometry {
	const parts: Part[] = [[cyl(0.5, 0.34, 0.45, 0, 0.75, 0, 12), '#7a5a2a']];
	for (let k = 0; k < 3; k++) {
		const a = (k / 3) * Math.PI * 2;
		parts.push([box(0.06, 0.6, 0.06, Math.cos(a) * 0.32, 0.3, Math.sin(a) * 0.32), '#4a3a22']);
	}
	parts.push([cyl(0.44, 0.44, 0.04, 0, 0.95, 0, 12), '#ff7a2a']);
	for (const [x, z] of [
		[0.8, 0.1],
		[0.95, 0.45],
		[0.7, -0.35],
		[1.05, -0.05]
	])
		parts.push([ball(0.2, x, 0.2, z, 8, 1.1), '#8b5a3a'], [cyl(0.06, 0.08, 0.08, x, 0.43, z, 6), '#6b4228']);
	return merge(parts);
}

/** A sharpened stake for the defenders' line on the mound. */
export function stakeGeometry(): THREE.BufferGeometry {
	return merge([
		[cyl(0.12, 0.14, 2.2, 0, 1.1, 0, 6), '#6e5134'],
		[cyl(0, 0.12, 0.4, 0, 2.4, 0, 6), '#8a6a44']
	]);
}

/** A Tang standard: a pole with an amber flag edged in red. */
export function bannerGeometry(): THREE.BufferGeometry {
	return merge([
		[cyl(0.07, 0.08, 7, 0, 3.5, 0, 6), DARK],
		[box(0.04, 2.6, 1.7, 0, 5.6, 0.9), TANG.flag],
		[box(0.05, 0.2, 1.74, 0, 4.25, 0.9), TANG.tassel],
		[box(0.05, 2.64, 0.16, 0, 5.6, 1.8), TANG.tassel],
		[ball(0.14, 0, 7.1, 0, 6), '#e8c26a']
	]);
}

/** What flies: an arrow, a bolt (both along +z), a stone, a pot of fire. */
export function shotGeometries(): Record<'archer' | 'crossbow' | 'stone' | 'fire', THREE.BufferGeometry> {
	return {
		archer: merge([
			[box(0.025, 0.025, 0.85, 0, 0, 0), '#3a2a1e'],
			[box(0.012, 0.09, 0.16, 0, 0, -0.36), '#e8e2cf']
		]),
		crossbow: merge([
			[box(0.06, 0.06, 1.7, 0, 0, 0), '#4a3424'],
			[cyl(0, 0.07, 0.24, 0, 0, 0.95, 5, Math.PI / 2), IRON],
			[box(0.02, 0.16, 0.26, 0, 0, -0.72), '#e8e2cf']
		]),
		stone: merge([[new THREE.IcosahedronGeometry(0.42, 0), '#8f897e']]),
		fire: merge([
			[ball(0.26, 0, 0, 0, 8, 1.1), '#8b5a3a'],
			[ball(0.16, 0, 0.26, 0, 6), '#ff8a2a']
		])
	};
}
