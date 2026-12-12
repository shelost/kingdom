/**
 * The wares, stalls and instruments of Silla's East Market (동시 東市).
 *
 * RECORD: the market (509), its office (508) and the goods themselves: iron ingots, cloth, grain
 * by the bale, salt, dried fish, stoneware, lacquer, horse gear, weights, wooden tablets.
 * READING: that they stood on stalls in rows by trade, in thatched post sheds.
 * INVENTION: the awnings and their colours, the signs, and how each stall is laid out.
 *
 * No coin is here, of any kind: Silla struck none. Cloth, grain and iron pay for everything.
 */
import * as THREE from 'three';
import { Builder, at, box, cylinder, beam, hall, painted, type Palette, type HallResult } from './kit';
import { simpleBuild } from './detail';
import { loadGlb } from '../glbSwap';
import type { EraRange } from './types';
import type { P2 } from './geo';

export type Trade = 'hemp' | 'stoneware' | 'grain' | 'salt' | 'silk' | 'lacquer' | 'fish' | 'iron' | 'horse' | 'sundries';
export type Basis = 'record' | 'reading' | 'invention';

/** The ten trades. The awning colours are invention; none is purple, the True Bone rank colour. */
export const TRADES: Record<Trade, { en: string; ko: string; awning: string }> = {
	hemp: { en: 'Hemp and ramie', ko: '베·모시', awning: '#e6dfcb' },
	stoneware: { en: 'Stoneware', ko: '토기', awning: '#c9772e' },
	grain: { en: 'Grain', ko: '곡식', awning: '#d9b13a' },
	salt: { en: 'Salt', ko: '소금', awning: '#8fb0cf' },
	silk: { en: 'Silk', ko: '비단', awning: '#a3313c' },
	lacquer: { en: 'Lacquer', ko: '칠기', awning: '#4a2c1a' },
	fish: { en: 'Dried fish', ko: '건어', awning: '#2f5fa8' },
	iron: { en: 'Iron', ko: '쇠', awning: '#7a2430' },
	horse: { en: 'Horse gear', ko: '마구', awning: '#35806c' },
	sundries: { en: 'Sundries', ko: '잡화', awning: '#b99a5f' }
};

/** One stall: bay width, shed depth, post height, table top and awning depth, in metres. */
export const STALL = { bay: 4, depth: 3.2, colH: 2.5, table: 0.78, awning: 2.0 } as const;

export type ShedSpec = {
	trade: Trade;
	x: number;
	z: number;
	y: number;
	rot: number;
	/** Stalls in the shed; 5 if unset. */
	bays?: number;
	/** The bay whose wares may become baked glbs. */
	hero?: number;
};
export type StallSpot = { trade: Trade; bay: number; x: number; z: number; yaw: number; seller: P2; buyer: P2 };

/** Local z of the table's centre, of the seller and of the buyer, from the shed's middle line. */
const TABLE_Z = 0.85;
const SELLER_Z = TABLE_Z - 0.8;
const BUYER_Z = TABLE_Z + 2.2;

/**
 * Pure. Bays in order along the shed's local +x. `x, z`: the table's centre. `yaw`: the way the
 * stall faces (a Folk yaw, 0 = south). `seller`: 0.8 m behind the table. `buyer`: 2.2 m in front of it.
 */
export function stallSpots(s: ShedSpec): StallSpot[] {
	const n = s.bays ?? 5;
	const cos = Math.cos(s.rot);
	const sin = Math.sin(s.rot);
	const w = (lx: number, lz: number): P2 => [s.x + lx * cos + lz * sin, s.z - lx * sin + lz * cos];
	const out: StallSpot[] = [];
	for (let bay = 0; bay < n; bay++) {
		const cx = (bay - (n - 1) / 2) * STALL.bay;
		const [x, z] = w(cx, TABLE_Z);
		out.push({ trade: s.trade, bay, x, z, yaw: s.rot, seller: w(cx, SELLER_Z), buyer: w(cx, BUYER_Z) });
	}
	return out;
}

/* ------------------------------------------------------------------ small geometry kit */

type V3 = [number, number, number];

/** Flatten, drop the uv and bake one flat colour. */
function paint(g: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
	const flat = g.index ? g.toNonIndexed() : g;
	if (flat !== g) g.dispose();
	for (const name of Object.keys(flat.attributes)) {
		if (name !== 'position' && name !== 'normal') flat.deleteAttribute(name);
	}
	if (!flat.getAttribute('normal')) flat.computeVertexNormals();
	const c = new THREE.Color(hex);
	const n = flat.getAttribute('position').count;
	const arr = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
	flat.setAttribute('color', new THREE.BufferAttribute(arr, 3));
	return flat;
}

/** Join painted parts into one non-indexed geometry and stand it on y = 0. */
function join(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
	let n = 0;
	for (const p of parts) n += p.getAttribute('position').count;
	const pos = new Float32Array(n * 3);
	const nor = new Float32Array(n * 3);
	const col = new Float32Array(n * 3);
	let o = 0;
	for (const p of parts) {
		pos.set(p.getAttribute('position').array as Float32Array, o);
		nor.set(p.getAttribute('normal').array as Float32Array, o);
		col.set(p.getAttribute('color').array as Float32Array, o);
		o += p.getAttribute('position').count * 3;
		p.dispose();
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
	g.setAttribute('color', new THREE.BufferAttribute(col, 3));
	g.computeBoundingBox();
	const low = g.boundingBox!.min.y;
	if (Math.abs(low) > 1e-6) g.translate(0, -low, 0);
	g.computeBoundingBox();
	g.computeBoundingSphere();
	return g;
}

/** A box centred at (x, y, z), turned `ry` about the upright. */
function bx(w: number, h: number, d: number, x: number, y: number, z: number, hex: string, ry = 0): THREE.BufferGeometry {
	const g = new THREE.BoxGeometry(w, h, d);
	if (ry) g.rotateY(ry);
	g.translate(x, y, z);
	return paint(g, hex);
}

/** A cylinder centred at (x, y, z), upright or lying along x or z. */
function cy(rTop: number, rBot: number, h: number, seg: number, x: number, y: number, z: number, hex: string, axis: 'x' | 'y' | 'z' = 'y', open = false): THREE.BufferGeometry {
	const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open);
	if (axis === 'x') g.rotateZ(-Math.PI / 2);
	if (axis === 'z') g.rotateX(Math.PI / 2);
	g.translate(x, y, z);
	return paint(g, hex);
}

/**
 * A turned pot: `profile` is [radius, height] pairs from the foot up. The faces are wound so the
 * outside is the front: the houses material draws one side only.
 */
function lathe(profile: [number, number][], seg: number, hex: string): THREE.BufferGeometry {
	const g = paint(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg), hex);
	const pos = g.getAttribute('position');
	const nor = g.getAttribute('normal');
	const col = g.getAttribute('color');
	const a = new THREE.Vector3();
	const b = new THREE.Vector3();
	const c = new THREE.Vector3();
	for (let i = 0; i < pos.count; i += 3) {
		a.fromBufferAttribute(pos, i);
		b.fromBufferAttribute(pos, i + 1);
		c.fromBufferAttribute(pos, i + 2);
		const mx = (a.x + b.x + c.x) / 3;
		const mz = (a.z + b.z + c.z) / 3;
		const n = b.clone().sub(a).cross(c.clone().sub(a));
		if (n.x * mx + n.z * mz >= 0) continue;
		// swap the last two corners of an inward face
		for (const attr of [pos, nor, col]) {
			const x = attr.getX(i + 1);
			const y = attr.getY(i + 1);
			const z = attr.getZ(i + 1);
			attr.setXYZ(i + 1, attr.getX(i + 2), attr.getY(i + 2), attr.getZ(i + 2));
			attr.setXYZ(i + 2, x, y, z);
		}
	}
	// normals point out and up the profile's slope, whichever way three wound it
	for (let i = 0; i < nor.count; i++) {
		if (nor.getX(i) * pos.getX(i) + nor.getZ(i) * pos.getZ(i) < 0) nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i));
	}
	return g;
}

/** A flat disc that faces up: the dark mouth of a pot, a basket or a tub. */
function disc(r: number, seg: number, x: number, y: number, z: number, hex: string): THREE.BufferGeometry {
	const g = new THREE.CircleGeometry(r, seg);
	g.rotateX(-Math.PI / 2);
	g.translate(x, y, z);
	return paint(g, hex);
}

/** A squashed ball. */
function ball(rx: number, ry: number, rz: number, x: number, y: number, z: number, hex: string, ws = 6, hs = 4): THREE.BufferGeometry {
	const g = new THREE.SphereGeometry(1, ws, hs);
	g.scale(rx, ry, rz);
	g.translate(x, y, z);
	return paint(g, hex);
}

const rodA = new THREE.Vector3();
const rodB = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const SIDE = new THREE.Vector3(1, 0, 0);

/** A thin rod between two points, `t` wide and `t2` thick: cords, straps, handles. */
function rod(a: V3, c: V3, t: number, hex: string, t2 = t): THREE.BufferGeometry {
	rodA.set(...a);
	rodB.set(...c);
	const g = new THREE.BoxGeometry(t, t2, rodA.distanceTo(rodB));
	const upright = Math.abs(rodB.x - rodA.x) + Math.abs(rodB.z - rodA.z) < 1e-4;
	const look = new THREE.Matrix4().lookAt(rodA, rodB, upright ? SIDE : UP);
	look.setPosition((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2);
	g.applyMatrix4(look);
	return paint(g, hex);
}

/** A flat outline in plan (x, z), `h` thick, with its foot at `y`. */
function slab(outline: [number, number][], h: number, y: number, hex: string): THREE.BufferGeometry {
	const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
	const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, steps: 1 });
	g.rotateX(-Math.PI / 2);
	g.translate(0, y, 0);
	return paint(g, hex);
}

/* ------------------------------------------------------------------ the wares */

const IRON = '#3a3836';
const TIE = '#d9d0b8';
const STRAW = '#c9b68e';
const ROPE = '#8f7a4e';
const WOOD = '#7a5a3c';
const STONEWARE = '#6f7273';
const GILT = '#d1a43a';
const LEATHER = '#5a3a22';
/** White and greys take the instance tint. */
const WHITE = '#ffffff';
const SHADE = '#b4b4b4';

/** One tied stack of ten waisted plates, `len` long, lying along x at depth `z`. */
function ingotStack(len: number, h: number, z: number): THREE.BufferGeometry[] {
	const end = len * 0.14;
	const waist = len * 0.075;
	const l = len / 2;
	const k = len * 0.2;
	const outline = (sx: number, sz: number): [number, number][] => [
		[-l * sx, z - end * sz],
		[-k * sx, z - waist * sz],
		[k * sx, z - waist * sz],
		[l * sx, z - end * sz],
		[l * sx, z + end * sz],
		[k * sx, z + waist * sz],
		[-k * sx, z + waist * sz],
		[-l * sx, z + end * sz]
	];
	// the upper plates sit a hair inside the lower, so the stack reads as leaves and not a block
	const out = [slab(outline(1, 1), h * 0.5, 0, IRON), slab(outline(0.985, 0.93), h * 0.5, h * 0.5, '#48443f')];
	for (const s of [-1, 1]) out.push(bx(len * 0.035, h + 0.006, waist * 2 + 0.012, s * len * 0.13, h / 2, z, TIE));
	return out;
}

/** 덩이쇠: three tied stacks of ten, 36, 25 and 15 cm, large at the back, small in front. */
function ingots(): THREE.BufferGeometry {
	return join([...ingotStack(0.36, 0.05, -0.095), ...ingotStack(0.25, 0.04, 0.012), ...ingotStack(0.15, 0.03, 0.088)]);
}

/** A sickle, an axe head and a ploughshare on a board. */
function tools(): THREE.BufferGeometry {
	const y = 0.02;
	return join([
		bx(0.5, 0.02, 0.3, 0, 0.01, 0, '#9a7a52'),
		// sickle: a handle and a blade bent in two
		rod([-0.22, y + 0.012, 0.1], [-0.1, y + 0.012, 0.06], 0.022, WOOD),
		rod([-0.1, y + 0.01, 0.06], [-0.07, y + 0.01, -0.04], 0.03, IRON, 0.008),
		rod([-0.07, y + 0.01, -0.04], [-0.16, y + 0.01, -0.11], 0.026, IRON, 0.008),
		// axe head: a thick poll and a thin, wide edge
		bx(0.07, 0.035, 0.06, 0.02, y + 0.018, 0.04, IRON),
		bx(0.03, 0.02, 0.1, 0.07, y + 0.01, 0.04, '#4a4846'),
		// ploughshare: a flat pointed leaf
		slab(
			[
				[0.17, -0.12],
				[0.22, -0.02],
				[0.215, 0.1],
				[0.125, 0.1],
				[0.12, -0.02]
			],
			0.018,
			y,
			IRON
		)
	]);
}

/** 베 한 필: a folded bolt with one tie. Tinted hemp or ramie. */
function bolt(): THREE.BufferGeometry {
	return join([bx(0.45, 0.1, 0.3, 0, 0.05, 0, WHITE), bx(0.03, 0.104, 0.306, 0.02, 0.052, 0, SHADE)]);
}

/** A roll of silk lying along x. Tinted. */
function silkRoll(): THREE.BufferGeometry {
	return join([cy(0.07, 0.07, 0.5, 8, 0, 0.07, 0, WHITE, 'x'), cy(0.024, 0.024, 0.506, 4, 0, 0.07, 0, '#8a8a8a', 'x')]);
}

/** 섬: a straw bale lying along x, bound with two ropes. */
function bale(): THREE.BufferGeometry {
	return join([cy(0.24, 0.24, 0.8, 8, 0, 0.25, 0, STRAW, 'x'), cy(0.25, 0.25, 0.05, 8, -0.2, 0.25, 0, ROPE, 'x', true), cy(0.25, 0.25, 0.05, 8, 0.2, 0.25, 0, ROPE, 'x', true)]);
}

/** 말: an open wooden measure. */
function measure(): THREE.BufferGeometry {
	const c = '#7a432c';
	return join([
		bx(0.33, 0.02, 0.33, 0, 0.01, 0, '#5a3020'),
		bx(0.33, 0.2, 0.02, 0, 0.1, 0.155, c),
		bx(0.33, 0.2, 0.02, 0, 0.1, -0.155, c),
		bx(0.02, 0.2, 0.29, 0.155, 0.1, 0, c),
		bx(0.02, 0.2, 0.29, -0.155, 0.1, 0, c)
	]);
}

/** A poured heap. Tinted rice, barley, millet or salt. */
function heap(): THREE.BufferGeometry {
	const g = new THREE.ConeGeometry(0.3, 0.18, 10, 1, true);
	g.translate(0, 0.09, 0);
	return join([paint(g, WHITE)]);
}

/** A straw-bound tub heaped with salt. */
function saltTub(): THREE.BufferGeometry {
	const salt = new THREE.ConeGeometry(0.22, 0.12, 8, 1, true);
	salt.translate(0, 0.36, 0);
	return join([cy(0.22, 0.24, 0.3, 8, 0, 0.15, 0, STRAW, 'y', true), cy(0.236, 0.242, 0.025, 8, 0, 0.08, 0, ROPE, 'y', true), cy(0.226, 0.232, 0.025, 8, 0, 0.22, 0, ROPE, 'y', true), paint(salt, '#f4f1ea')]);
}

/** A rod of five dried fish, hung by the head. The rod is the top. */
function fishString(): THREE.BufferGeometry {
	const parts = [bx(0.9, 0.018, 0.018, 0, 0, 0, WOOD)];
	for (let i = 0; i < 5; i++) {
		const x = -0.36 + i * 0.18;
		const len = 0.11 + (i % 2) * 0.012;
		parts.push(ball(0.04, len, 0.012, x, -0.03 - len, 0, '#8a8f8a', 4, 2));
		const tail = new THREE.ConeGeometry(0.034, 0.06, 3, 1, true);
		tail.scale(1, 1, 0.3);
		tail.translate(x, -0.03 - len * 2 - 0.02, 0);
		parts.push(paint(tail, '#767b77'));
	}
	return join(parts);
}

/** 돔배기: a slab of salted shark, skin along one edge. */
function sharkSlab(): THREE.BufferGeometry {
	return join([bx(0.3, 0.05, 0.11, 0, 0.025, 0.005, '#c9b7a0'), bx(0.3, 0.052, 0.012, 0, 0.026, -0.054, '#6b6f73')]);
}

/** 고배: a cup on a short foot cut with four slits. */
function cup(): THREE.BufferGeometry {
	const parts = [
		lathe(
			[
				[0.046, 0],
				[0.022, 0.055],
				[0.022, 0.066],
				[0.058, 0.1],
				[0.064, 0.14]
			],
			6,
			STONEWARE
		),
		disc(0.052, 6, 0, 0.128, 0, '#3f4243')
	];
	for (let k = 0; k < 4; k++) {
		const slit = new THREE.PlaneGeometry(0.011, 0.03);
		slit.rotateX(-0.4);
		slit.translate(0, 0.03, 0.0345);
		slit.rotateY((k * Math.PI) / 2 + Math.PI / 4);
		parts.push(paint(slit, '#1e2021'));
	}
	return join(parts);
}

/** 장경호: a round body under a long flaring neck. */
function neckJar(): THREE.BufferGeometry {
	return join([
		lathe(
			[
				[0.05, 0],
				[0.11, 0.05],
				[0.125, 0.11],
				[0.1, 0.17],
				[0.05, 0.21],
				[0.046, 0.27],
				[0.072, 0.35]
			],
			8,
			STONEWARE
		),
		disc(0.062, 8, 0, 0.338, 0, '#3f4243')
	]);
}

/** A big storage jar that stands on the ground. */
function bigJar(): THREE.BufferGeometry {
	return join([
		lathe(
			[
				[0.16, 0],
				[0.3, 0.18],
				[0.35, 0.42],
				[0.3, 0.62],
				[0.19, 0.72],
				[0.21, 0.8]
			],
			12,
			'#5f6263'
		),
		disc(0.195, 12, 0, 0.775, 0, '#2c2e2f')
	]);
}

/** 시루: an open steamer with two lugs. */
function steamer(): THREE.BufferGeometry {
	return join([
		cy(0.17, 0.13, 0.3, 10, 0, 0.15, 0, STONEWARE, 'y', true),
		disc(0.16, 10, 0, 0.27, 0, '#3f4243'),
		bx(0.05, 0.03, 0.05, 0.185, 0.2, 0, '#5b5e5f'),
		bx(0.05, 0.03, 0.05, -0.185, 0.2, 0, '#5b5e5f')
	]);
}

/** A black lacquer box with a red band under the lid. */
function lacquerBox(): THREE.BufferGeometry {
	return join([bx(0.3, 0.12, 0.2, 0, 0.06, 0, '#231f1b'), bx(0.304, 0.02, 0.204, 0, 0.085, 0, '#7a1f18')]);
}

/** A lacquer bowl. Tinted black or red. */
function lacquerBowl(): THREE.BufferGeometry {
	return join([
		lathe(
			[
				[0.045, 0],
				[0.05, 0.008],
				[0.084, 0.045],
				[0.09, 0.07]
			],
			6,
			WHITE
		),
		disc(0.076, 6, 0, 0.06, 0, SHADE)
	]);
}

/** A saddle on its trestle: two arched bows with gilt edges, a seat and flaps. Front is +z. */
function saddle(): THREE.BufferGeometry {
	const parts = [bx(0.1, 0.06, 0.62, 0, 0.72, 0, WOOD)];
	for (const sx of [-1, 1]) {
		for (const sz of [-1, 1]) parts.push(rod([sx * 0.2, 0, sz * 0.27], [sx * 0.04, 0.72, sz * 0.25], 0.045, WOOD));
		parts.push(rod([sx * 0.15, 0.78, 0], [sx * 0.24, 0.52, 0], 0.34, LEATHER, 0.02));
	}
	parts.push(bx(0.32, 0.05, 0.42, 0, 0.775, 0, LEATHER));
	for (const [z, r, lean] of [
		[0.21, 0.15, 0.12],
		[-0.21, 0.17, -0.3]
	] as const) {
		const bow = new THREE.TorusGeometry(r, 0.03, 4, 8, Math.PI);
		bow.scale(1, 1, 1.4);
		bow.rotateX(lean);
		bow.translate(0, 0.78, z);
		parts.push(paint(bow, LEATHER));
		const edge = new THREE.TorusGeometry(r + 0.022, 0.012, 4, 8, Math.PI);
		edge.rotateX(lean);
		edge.translate(0, 0.78, z + Math.sign(z) * 0.03);
		parts.push(paint(edge, GILT));
	}
	return join(parts);
}

/** A pair of stirrups on their straps, hung from a peg. The peg is the top. */
function stirrups(): THREE.BufferGeometry {
	const parts = [bx(0.26, 0.016, 0.016, 0, 0, 0, WOOD)];
	for (const sx of [-1, 1]) {
		const x = sx * 0.085;
		parts.push(rod([x, 0, 0], [x, -0.3, 0], 0.006, LEATHER, 0.024));
		const ring = new THREE.TorusGeometry(0.058, 0.012, 4, 8);
		ring.scale(1, 1.15, 1);
		ring.translate(x, -0.366, 0);
		parts.push(paint(ring, '#8a6a2e'));
		parts.push(bx(0.1, 0.012, 0.04, x, -0.43, 0, '#8a6a2e'));
	}
	return join(parts);
}

/** Three horse bells and two heart pendants (행엽) on a rod. The rod is the top. */
function bells(): THREE.BufferGeometry {
	const parts = [bx(0.5, 0.014, 0.014, 0, 0, 0, WOOD)];
	for (const x of [-0.2, 0, 0.2]) {
		parts.push(rod([x, 0, 0], [x, -0.05, 0], 0.006, LEATHER));
		parts.push(ball(0.036, 0.04, 0.036, x, -0.085, 0, GILT, 5, 3));
	}
	const heart = new THREE.Shape(
		(
			[
				[0, -0.05],
				[0.042, -0.005],
				[0.038, 0.028],
				[0.02, 0.04],
				[0, 0.026],
				[-0.02, 0.04],
				[-0.038, 0.028],
				[-0.042, -0.005]
			] as [number, number][]
		).map(([x, y]) => new THREE.Vector2(x, y))
	);
	for (const x of [-0.1, 0.1]) {
		const g = new THREE.ExtrudeGeometry(heart, { depth: 0.008, bevelEnabled: false, steps: 1 });
		g.translate(x, -0.046, -0.004);
		parts.push(paint(g, GILT));
	}
	return join(parts);
}

/** 목간: six wooden tablets tied in a bundle. */
function tablets(): THREE.BufferGeometry {
	const parts: THREE.BufferGeometry[] = [];
	for (let i = 0; i < 6; i++) {
		const row = Math.floor(i / 3);
		parts.push(bx(0.2, 0.02, 0.03, ((i * 7) % 5) * 0.002 - 0.004, 0.01 + row * 0.021, (i % 3) * 0.032 - 0.032, i % 2 ? '#cdb58a' : '#c2a97c'));
	}
	parts.push(bx(0.012, 0.046, 0.1, 0.03, 0.023, 0, ROPE));
	return join(parts);
}

/** An open basket. */
function basket(): THREE.BufferGeometry {
	return join([cy(0.2, 0.15, 0.18, 10, 0, 0.09, 0, '#b08d57', 'y', true), cy(0.206, 0.206, 0.02, 10, 0, 0.17, 0, '#8f6f3f', 'y', true), disc(0.19, 10, 0, 0.15, 0, '#5e4a2c')]);
}

/** 짚신: a pair of straw shoes. */
function shoes(): THREE.BufferGeometry {
	const parts: THREE.BufferGeometry[] = [];
	for (const sx of [-1, 1]) {
		const x = sx * 0.06;
		const ry = sx * 0.12;
		parts.push(bx(0.085, 0.025, 0.25, x, 0.0125, 0, '#c9b074', ry));
		parts.push(bx(0.085, 0.04, 0.05, x + Math.sin(ry) * 0.1, 0.035, Math.cos(ry) * 0.1, '#b79c5e', ry));
		parts.push(rod([x - 0.04, 0.03, -0.06], [x + 0.04, 0.03, -0.06], 0.012, ROPE));
	}
	return join(parts);
}

/** 숯: a tied bundle of charcoal sticks. */
function charcoal(): THREE.BufferGeometry {
	const parts: THREE.BufferGeometry[] = [];
	const spots: [number, number][] = [
		[0.036, -0.07],
		[0.036, 0],
		[0.036, 0.07],
		[0.098, -0.035],
		[0.098, 0.035]
	];
	spots.forEach(([y, z], i) => parts.push(cy(0.035, 0.035, 0.4 - (i % 2) * 0.03, 5, (i % 2) * 0.008, y, z, i % 2 ? '#2a2826' : '#34312e', 'x')));
	parts.push(bx(0.03, 0.14, 0.22, 0.02, 0.068, 0, ROPE));
	return join(parts);
}

/** 곶감: eight dried persimmons on a cord. The cord's loop is the top. */
function persimmons(): THREE.BufferGeometry {
	const parts = [rod([0, 0, 0], [0, -0.45, 0], 0.006, ROPE)];
	for (let i = 0; i < 8; i++) parts.push(ball(0.034, 0.024, 0.034, i % 2 ? 0.014 : -0.014, -0.04 - i * 0.056, 0, i % 3 ? '#d9772a' : '#c9661f', 5, 2));
	return join(parts);
}

/** 멍석: a straw mat with bound ends. */
function mat(): THREE.BufferGeometry {
	return join([bx(1.2, 0.02, 1.74, 0, 0.01, 0, '#c9b074'), bx(1.2, 0.022, 0.03, 0, 0.011, 0.885, '#a88f58'), bx(1.2, 0.022, 0.03, 0, 0.011, -0.885, '#a88f58')]);
}

export type GoodId =
	| 'ingots'
	| 'tools'
	| 'bolt'
	| 'silkRoll'
	| 'bale'
	| 'measure'
	| 'heap'
	| 'saltTub'
	| 'fishString'
	| 'sharkSlab'
	| 'cup'
	| 'neckJar'
	| 'bigJar'
	| 'steamer'
	| 'lacquerBox'
	| 'lacquerBowl'
	| 'saddle'
	| 'stirrups'
	| 'bells'
	| 'tablets'
	| 'basket'
	| 'shoes'
	| 'charcoal'
	| 'persimmons'
	| 'mat';

export type GoodSpec = {
	en: string;
	ko: string;
	basis: Basis;
	/** One merged, non-indexed geometry with position, normal and color; true size; origin on the ground; front +z. */
	code: () => THREE.BufferGeometry;
	/** Longest side in metres. */
	size: number;
	/** Only a file that exists under static/models/props and is named in scripts/blender/manifest/props-*.json. */
	glb?: string;
	glbTriangles?: number;
	/** The form is baked white and takes its colour from the instance. */
	tint?: boolean;
	shadow?: boolean;
};

/**
 * Every ware of the market. `basis` is what the object's form rests on: `record` for a thing dug up
 * or written down in this shape, `reading` for a recorded thing whose shape here is inferred,
 * `invention` for ours. It says nothing of the stall: no record describes one, so that any of
 * these stood for sale in the East Market is a reading for all of them.
 */
export const GOODS: Record<GoodId, GoodSpec> = {
	// RECORD: the form, from tombs to the early 500s. In use after that, a reading
	ingots: { en: 'Iron ingots', ko: '덩이쇠', basis: 'record', code: ingots, size: 0.36, glb: '/models/props/byeonjin-iron-ingots.glb', glbTriangles: 13752 },
	// RECORD: ox ploughing is ordered in 502
	tools: { en: 'Iron tools', ko: '쇠 연장', basis: 'record', code: tools, size: 0.5 },
	// RECORD: cloth as payment; ten 심 to the bolt until 665
	bolt: { en: 'Bolt of cloth', ko: '베 한 필', basis: 'record', code: bolt, size: 0.45, tint: true },
	// silk is RECORD; the roll is a READING
	silkRoll: { en: 'Silk', ko: '비단', basis: 'reading', code: silkRoll, size: 0.5, tint: true },
	// the unit (섬) is RECORD; the straw container is a READING
	bale: { en: 'Straw bale', ko: '섬', basis: 'reading', code: bale, size: 0.8, shadow: true },
	measure: { en: 'Measure', ko: '말', basis: 'reading', code: measure, size: 0.33 },
	// the grains are RECORD (the Haman tablets); the heap is ours
	heap: { en: 'Heap', ko: '더미', basis: 'invention', code: heap, size: 0.6, tint: true },
	saltTub: { en: 'Salt tub', ko: '소금', basis: 'reading', code: saltTub, size: 0.48 },
	// the kinds of fish are RECORD (remains in jars at the Seobongchong and the Gyeongsan tombs); dried on a string is a READING
	fishString: { en: 'Dried fish', ko: '건어', basis: 'reading', code: fishString, size: 0.9 },
	sharkSlab: { en: 'Salted shark', ko: '돔배기', basis: 'reading', code: sharkSlab, size: 0.3 },
	cup: { en: 'Mounted cup', ko: '고배', basis: 'record', code: cup, size: 0.14 },
	neckJar: { en: 'Long-necked jar', ko: '장경호', basis: 'record', code: neckJar, size: 0.35 },
	bigJar: { en: 'Storage jar', ko: '큰 항아리', basis: 'record', code: bigJar, size: 0.8, shadow: true },
	steamer: { en: 'Steamer', ko: '시루', basis: 'record', code: steamer, size: 0.42 },
	// lacquer ware is RECORD; this box and bowl are READINGS of it
	lacquerBox: { en: 'Lacquer box', ko: '칠기 함', basis: 'reading', code: lacquerBox, size: 0.3 },
	lacquerBowl: { en: 'Lacquer bowl', ko: '칠기 그릇', basis: 'reading', code: lacquerBowl, size: 0.18, tint: true },
	// RECORD: the forms come from tombs down to the mid 6th century
	saddle: { en: 'Saddle', ko: '안장', basis: 'record', code: saddle, size: 1.0, shadow: true },
	stirrups: { en: 'Stirrups', ko: '등자', basis: 'record', code: stirrups, size: 0.44 },
	bells: { en: 'Horse bells and pendants', ko: '말방울·말띠드리개', basis: 'record', code: bells, size: 0.5 },
	// RECORD: tablets dug at Haman and in Wolseong's moat. As a tag on a bale or a bolt, a reading
	tablets: { en: 'Wooden tablets', ko: '목간', basis: 'record', code: tablets, size: 0.2 },
	basket: { en: 'Basket', ko: '바구니', basis: 'reading', code: basket, size: 0.41 },
	shoes: { en: 'Straw shoes', ko: '짚신', basis: 'reading', code: shoes, size: 0.26 },
	charcoal: { en: 'Charcoal', ko: '숯', basis: 'reading', code: charcoal, size: 0.4 },
	// from the story's market scene of 651
	persimmons: { en: 'Dried persimmons', ko: '곶감', basis: 'invention', code: persimmons, size: 0.47 },
	mat: { en: 'Straw mat', ko: '멍석', basis: 'invention', code: mat, size: 1.8 }
};

/** Prototypes shared by every build of the site. `disposeTree` leaves anything marked `keep` alone. */
const kept = new Map<GoodId, THREE.BufferGeometry>();

function keptGood(id: GoodId): THREE.BufferGeometry {
	let g = kept.get(id);
	if (!g) {
		g = GOODS[id].code();
		if (!g.boundingBox) g.computeBoundingBox();
		g.userData.keep = true;
		kept.set(id, g);
	}
	return g;
}

/** How tall a ware stands; a hung ware hangs this far below its peg. */
function tall(id: GoodId): number {
	return keptGood(id).boundingBox!.max.y;
}

/** What a simple build keeps: the big shapes that make the rows read as a market. */
const SIMPLE_KEEP: ReadonlySet<GoodId> = new Set<GoodId>(['bale', 'bolt', 'bigJar', 'ingots', 'mat']);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

type GoodItem = { m: THREE.Matrix4; c: THREE.Color; hero: boolean };

/** Collects the wares of one era and builds them as one instanced mesh per kind. */
export class Goods {
	private items = new Map<GoodId, GoodItem[]>();
	private era: EraRange;

	constructor(era: EraRange) {
		this.era = { ...era };
	}

	put(id: GoodId, m: THREE.Matrix4, o: { color?: string; hero?: boolean } = {}): void {
		if (simpleBuild() && !SIMPLE_KEEP.has(id)) return;
		let list = this.items.get(id);
		if (!list) this.items.set(id, (list = []));
		// a tinted ware takes its colour whole; the rest vary by a few percent so a row is not one stamp
		const c = o.color ? new THREE.Color(o.color) : new THREE.Color().setScalar(GOODS[id].tint ? 1 : 0.94 + (((list.length * 7919) % 13) / 12) * 0.12);
		list.push({ m: m.clone(), c, hero: !!o.hero && !!GOODS[id].glb });
	}

	get count(): number {
		let n = 0;
		for (const l of this.items.values()) n += l.length;
		return n;
	}

	build(p: Palette): THREE.Group {
		const group = new THREE.Group();
		group.name = 'goods';
		group.userData.era = { ...this.era };
		// the lod sits on an inner group: the era layer owns `visible` on the outer one
		const near = new THREE.Group();
		near.name = 'goods-near';
		group.add(near);

		let cx = 0;
		let cz = 0;
		let n = 0;
		for (const list of this.items.values()) {
			for (const { m } of list) {
				cx += m.elements[12];
				cz += m.elements[14];
				n++;
			}
		}
		if (n) {
			cx /= n;
			cz /= n;
		}
		near.userData.lod = (camera: THREE.Vector3, detail: number) => {
			near.visible = Math.hypot(camera.x - cx, camera.z - cz) < 260 * detail;
		};

		for (const [id, list] of this.items) {
			if (!list.length) continue;
			const spec = GOODS[id];
			const mesh = new THREE.InstancedMesh(keptGood(id), p.houses, list.length);
			mesh.name = `goods-${id}`;
			list.forEach(({ m, c }, i) => {
				mesh.setMatrixAt(i, m);
				mesh.setColorAt(i, c);
			});
			mesh.instanceMatrix.needsUpdate = true;
			if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
			mesh.castShadow = !!spec.shadow;
			mesh.receiveShadow = true;
			mesh.computeBoundingSphere();
			near.add(mesh);

			const glb = spec.glb;
			const heroes: number[] = [];
			list.forEach((it, i) => {
				if (it.hero) heroes.push(i);
			});
			if (!glb || !heroes.length) continue;
			// the baked model stands in for the first few hero wares once it has loaded; without it the code wares stay
			void loadGlb(glb).then((scene) => {
				if (!scene || !group.parent) return;
				const k = Math.max(1, Math.min(4, Math.floor(30000 / (spec.glbTriangles ?? 30000))));
				const take = heroes.slice(0, k);
				scene.updateMatrixWorld(true);
				const inv = new THREE.Matrix4().copy(scene.matrixWorld).invert();
				scene.traverse((o) => {
					const src = o as THREE.Mesh;
					if (!src.isMesh) return;
					const geo = src.geometry.clone();
					// a clone shares userData, and the glb's own geometry is marked `keep`
					geo.userData = {};
					geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, src.matrixWorld));
					const baked = new THREE.InstancedMesh(geo, src.material, take.length);
					baked.name = `goods-${id}-glb`;
					take.forEach((slot, i) => baked.setMatrixAt(i, list[slot].m));
					baked.instanceMatrix.needsUpdate = true;
					baked.castShadow = false;
					baked.receiveShadow = true;
					baked.computeBoundingSphere();
					near.add(baked);
				});
				for (const slot of take) mesh.setMatrixAt(slot, ZERO);
				mesh.instanceMatrix.needsUpdate = true;
			});
		}
		return group;
	}
}

/* ------------------------------------------------------------------ stalls */

const HEMP = '#d9d0b8';
const RAMIE = '#f1ede3';
/** Madder, indigo, gardenia yellow and raw silk. No purple: it is the True Bone rank colour. */
const SILKS = ['#a3313c', '#2f5fa8', '#d1a43a', '#e9dfc0'];
/** Rice, barley, millet. */
const GRAINS = ['#efe6c8', '#d6b56a', '#c9a23a'];
const SALT = '#f4f1ea';
const LACQUERS = ['#231f1b', '#7a1f18'];

/** A fixed scatter in -1..1, so a stall is laid the same way on every build. */
function wob(i: number, k: number): number {
	const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
	return (s - Math.floor(s)) * 2 - 1;
}

/** Draw without reporting footprints to the walk. */
function quiet(b: Builder, fn: () => void): void {
	const s = b.solid;
	b.solid = null;
	try {
		fn();
	} finally {
		b.solid = s;
	}
}

/** Report one footprint to the walk: `w` by `d` at local (x, z) of `m`, from the floor up to `h`. */
function solidAt(b: Builder, m: THREE.Matrix4, kind: 'box' | 'cyl', x: number, z: number, w: number, d: number, h: number): void {
	if (!b.solid) return;
	const e = m.clone().multiply(at(x, 0, z)).elements;
	b.solid({ kind, x: e[12], z: e[14], w, d, yaw: kind === 'cyl' ? 0 : Math.atan2(-e[2], e[0]), y0: e[13], y1: e[13] + h, era: b.eraNow });
}

/** Local placement under `m`: position, turn about the upright, scale. */
function L(m: THREE.Matrix4, x: number, y: number, z: number, ry = 0, scale = 1): THREE.Matrix4 {
	return m.clone().multiply(at(x, y, z, ry, scale));
}

const TOP = STALL.table;
/** Table edges, local z: the lane side and the seller's side. */
const FRONT = TABLE_Z + 0.25;
const BACK = TABLE_Z - 0.22;
/** Where hung wares hang: under the front lintel, in front of the table. */
const HANG_Y = 2.3;
const HANG_Z = 1.5;

/** A ware hung with its top at height `y`. */
function hang(goods: Goods, id: GoodId, m: THREE.Matrix4, x: number, y: number, z: number, ry = 0, scale = 1): void {
	goods.put(id, L(m, x, y - tall(id) * scale, z, ry, scale));
}

/** The wares of one stall. `cx` is the bay's centre along the shed. */
function wares(b: Builder, goods: Goods, m: THREE.Matrix4, trade: Trade, bay: number, cx: number, hero: boolean): void {
	const j = (k: number, amp: number) => wob(bay * 17 + cx, k) * amp;
	// no hand scale hangs at any stall: no steelyard has been dug from these years in Korea
	// (docs/brain/world/money-and-trade.md). Weighing is the office's pan balance, in its pavilion.
	switch (trade) {
		case 'hemp': {
			// three stacks of three bolts in front: two of hemp, one of ramie
			[-1, 0, 1].forEach((k, i) => {
				const color = i === (bay + 1) % 3 ? RAMIE : HEMP;
				for (let l = 0; l < 3; l++) goods.put('bolt', L(m, cx + k * 0.95 + j(i * 3 + l, 0.02), TOP + l * 0.105, FRONT - 0.08, j(i * 5 + l, 0.08)), { color });
			});
			goods.put('bolt', L(m, cx - 0.6, TOP, BACK - 0.02, 0.2 + j(20, 0.1)), { color: HEMP });
			goods.put('bolt', L(m, cx + 0.45, TOP, BACK - 0.02, -0.15 + j(21, 0.1)), { color: bay % 2 ? RAMIE : HEMP });
			goods.put('tablets', L(m, cx + 1.3, TOP, BACK + 0.05, 0.4));
			break;
		}
		case 'stoneware': {
			const cups = 8 + (bay % 3);
			for (let i = 0; i < cups; i++) goods.put('cup', L(m, cx - 1.35 + (i * 2.7) / (cups - 1), TOP, FRONT + j(i, 0.03), j(i + 30, 1.5)));
			const jars = 3 + (bay % 2);
			for (let i = 0; i < jars; i++) goods.put('neckJar', L(m, cx - 1.0 + i * 0.62, TOP, BACK + j(i + 40, 0.03), j(i + 50, 1.5)));
			if (bay % 2 === 0) goods.put('steamer', L(m, cx + 1.3, TOP, BACK + 0.08, j(60, 1)));
			goods.put('bigJar', L(m, cx + 1.85, 0, 2.15, j(61, 1.5)));
			solidAt(b, m, 'cyl', cx + 1.85, 2.15, 0.7, 0.7, 0.8);
			break;
		}
		case 'grain': {
			// four bales beside the table: two down, one in the groove, one stood on end
			const gx = cx + 1.9;
			goods.put('bale', L(m, gx, 0, 2.0, j(1, 0.04)));
			goods.put('bale', L(m, gx, 0, 2.5, j(2, 0.04)));
			goods.put('bale', L(m, gx + j(3, 0.03), 0.43, 2.25, j(4, 0.05)));
			goods.put('bale', m.clone().multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(gx - 0.42, 0.4, 2.25)));
			goods.put('tablets', L(m, gx, 0.93, 2.25, 0.5));
			solidAt(b, m, 'box', gx - 0.15, 2.25, 1.3, 1.0, 0.9);
			goods.put('measure', L(m, cx - 1.05, TOP, TABLE_Z, j(5, 0.1)));
			goods.put('measure', L(m, cx - 0.5, TOP, TABLE_Z + 0.05, j(6, 0.1)));
			goods.put('heap', L(m, cx + 0.35, TOP, TABLE_Z), { color: GRAINS[bay % 3] });
			goods.put('heap', L(m, cx + 1.05, TOP, TABLE_Z), { color: GRAINS[(bay + 1) % 3] });
			break;
		}
		case 'salt': {
			for (let i = 0; i < 3; i++) goods.put('saltTub', L(m, cx - 1.15 + i * 0.62, TOP, TABLE_Z + j(i, 0.04), j(i + 9, 1.5)));
			goods.put('heap', L(m, cx + 1.0, TOP, TABLE_Z), { color: SALT });
			break;
		}
		case 'silk': {
			// eight rolls in four colours: four pairs side by side
			for (let i = 0; i < 4; i++) {
				const x = cx - 1.14 + i * 0.76;
				goods.put('silkRoll', L(m, x, TOP, FRONT - 0.02, j(i, 0.12)), { color: SILKS[(i + bay) % 4] });
				goods.put('silkRoll', L(m, x + j(i + 4, 0.04), TOP, FRONT - 0.18, j(i + 8, 0.12)), { color: SILKS[(i + bay + 1) % 4] });
			}
			break;
		}
		case 'lacquer': {
			for (let i = 0; i < 5; i++) goods.put('lacquerBowl', L(m, cx - 1.2 + i * 0.6, TOP, FRONT + j(i, 0.03)), { color: LACQUERS[(i + bay) % 2] });
			for (let i = 0; i < 3; i++) goods.put('lacquerBox', L(m, cx - 0.8 + i * 0.8, TOP, BACK, j(i + 7, 0.15)));
			break;
		}
		case 'fish': {
			for (let i = 0; i < 5; i++) hang(goods, 'fishString', m, cx - 1.5 + i * 0.75, HANG_Y - (i % 2) * 0.08, HANG_Z - (i % 2) * 0.12, j(i, 0.08));
			goods.put('sharkSlab', L(m, cx - 0.9, TOP, TABLE_Z + 0.1, j(6, 0.3)));
			goods.put('sharkSlab', L(m, cx - 0.4, TOP, TABLE_Z, j(7, 0.3)));
			goods.put('basket', L(m, cx + 0.8, TOP, TABLE_Z));
			break;
		}
		case 'iron': {
			// tools first; the ingots are few, and a reading after the early 500s
			goods.put('tools', L(m, cx - 0.9, TOP, TABLE_Z + 0.05, j(1, 0.1)));
			goods.put('tools', L(m, cx - 0.2, TOP, TABLE_Z + 0.05, j(2, 0.1)));
			if (bay % 2 === 0 || hero) goods.put('ingots', L(m, cx + 0.6, TOP, FRONT - 0.04, j(3, 0.08)), { hero });
			if (hero) goods.put('ingots', L(m, cx + 1.2, TOP, FRONT - 0.04, j(4, 0.08)), { hero });
			break;
		}
		case 'horse': {
			for (const sx of [-1, 1]) {
				goods.put('saddle', L(m, cx + sx * 1.0, 0, 2.2, sx * 0.25));
				solidAt(b, m, 'box', cx + sx * 1.0, 2.2, 0.5, 0.65, 0.95);
				hang(goods, 'stirrups', m, cx + sx * 0.45, HANG_Y, HANG_Z);
			}
			for (let i = 0; i < 3; i++) hang(goods, 'bells', m, cx - 1.4 + i * 1.4, HANG_Y + 0.1, HANG_Z - 0.15);
			break;
		}
		case 'sundries': {
			if (bay === 0) {
				// the persimmon stall of the story's 651
				for (let i = 0; i < 6; i++) hang(goods, 'persimmons', m, cx - 1.25 + i * 0.5, HANG_Y - (i % 2) * 0.06, HANG_Z);
				goods.put('basket', L(m, cx, TOP, TABLE_Z));
				break;
			}
			for (let i = 0; i < 4; i++) {
				goods.put('basket', L(m, cx - 1.2 + i * 0.5, TOP, BACK + 0.1 + j(i, 0.03)));
				goods.put('shoes', L(m, cx - 1.2 + i * 0.4, TOP, FRONT - 0.02, j(i + 5, 0.3)));
			}
			goods.put('charcoal', L(m, cx + 1.1, TOP, TABLE_Z, 0.3));
			hang(goods, 'persimmons', m, cx + 1.3, HANG_Y, HANG_Z);
			hang(goods, 'persimmons', m, cx + 1.55, HANG_Y - 0.05, HANG_Z);
			break;
		}
	}
}

/** Raw wood and earth: every part of a shed but its thatch lands on the one plaster bucket. */
const SHED_PAINT = { timber: '#7a5a3c', plaster: '#cdbb94', green: '#6b4e33', bracket: '#6b4e33', stone: '#8f8371', ridge: '#a8894f', soffit: '#8a6b45', wood: '#7a5a3c' };

/**
 * A thatched post shed of stalls: tables, awnings and the trade's wares. Builds into `b`'s current
 * era; the caller passes the Goods of the same era. READING: post-built and thatched, a row to a
 * trade. INVENTION: the cloth awnings and their colours.
 */
export function stallShed(b: Builder, goods: Goods, s: ShedSpec): HallResult {
	const m = at(s.x, s.y, s.z, s.rot);
	const n = s.bays ?? 5;
	return painted(b, SHED_PAINT, () => {
		const res = hall(b, m, {
			bays: Array<number>(n).fill(STALL.bay),
			depth: [STALL.depth],
			colH: STALL.colH,
			r: 0.11,
			base: 0,
			bracket: 0.2,
			front: 'open',
			back: 'wall',
			sides: 'wall',
			steps: [],
			roof: { kind: 'gable', tile: 'thatch', chimi: false, h: 1.5, over: 1.0 }
		});
		const awning = TRADES[s.trade].awning;
		const front = STALL.depth / 2;
		for (let bay = 0; bay < n; bay++) {
			const cx = (bay - (n - 1) / 2) * STALL.bay;
			quiet(b, () => {
				// the table on two trestles; the walk gets one footprint for it, from the floor up
				box(b, 'wood', m, cx, TOP - 0.03, TABLE_Z, 3.2, 0.06, 0.9);
				for (const sx of [-1, 1]) box(b, 'wood', m, cx + sx * 1.25, (TOP - 0.06) / 2, TABLE_Z, 0.08, TOP - 0.06, 0.7);
				// two thin poles carry the awning's lane edge
				for (const sx of [-1, 1]) cylinder(b, 'wood', m, cx + sx * 1.7, 1.05, front + STALL.awning - 0.05, 0.04, 0.04, 2.1, 6);
			});
			solidAt(b, m, 'box', cx, TABLE_Z, 3.2, 0.9, TOP);
			// a cloth awning, 2.65 m up at the posts and 2.1 m at the lane
			const cloth = new THREE.BoxGeometry(3.7, 0.04, 2.05);
			cloth.rotateX(Math.atan2(0.55, STALL.awning));
			cloth.translate(cx, 2.375, front + STALL.awning / 2);
			cloth.applyMatrix4(m);
			b.pushColored('plaster', cloth, awning);
			wares(b, goods, m, s.trade, bay, cx, s.hero === bay);
		}
		return res;
	});
}

/** A straw mat on open ground with small heaps of the trade's wares. INVENTION. */
export function matPitch(b: Builder, goods: Goods, x: number, y: number, z: number, rot: number, trade: Trade): void {
	// nothing here is kit geometry or stops the walker; `b` is in the signature for the caller's era
	void b;
	const m = at(x, y, z, rot);
	const t = 0.02;
	goods.put('mat', m);
	switch (trade) {
		case 'hemp':
			goods.put('bolt', L(m, -0.2, t, -0.4, 0.2), { color: HEMP });
			goods.put('bolt', L(m, -0.18, t + 0.105, -0.4, 0.1), { color: HEMP });
			goods.put('bolt', L(m, 0.15, t, 0.25, -0.3), { color: RAMIE });
			break;
		case 'stoneware':
			for (let i = 0; i < 4; i++) goods.put('cup', L(m, -0.3 + i * 0.2, t, 0.45 + (i % 2) * 0.12));
			goods.put('neckJar', L(m, 0.2, t, -0.35));
			goods.put('neckJar', L(m, -0.2, t, -0.2));
			break;
		case 'grain':
			goods.put('heap', L(m, -0.15, t, -0.4), { color: GRAINS[1] });
			goods.put('heap', L(m, 0.15, t, 0.2), { color: GRAINS[2] });
			goods.put('measure', L(m, -0.3, t, 0.6, 0.3));
			break;
		case 'salt':
			goods.put('saltTub', L(m, -0.2, t, -0.4));
			goods.put('heap', L(m, 0.1, t, 0.3, 0, 0.8), { color: SALT });
			break;
		case 'silk':
			for (let i = 0; i < 3; i++) goods.put('silkRoll', L(m, 0, t, -0.4 + i * 0.3, 0.1 * i), { color: SILKS[i] });
			break;
		case 'lacquer':
			goods.put('lacquerBox', L(m, -0.1, t, -0.4, 0.2));
			goods.put('lacquerBowl', L(m, 0.2, t, 0.1), { color: LACQUERS[0] });
			goods.put('lacquerBowl', L(m, -0.2, t, 0.35), { color: LACQUERS[1] });
			break;
		case 'fish':
			goods.put('basket', L(m, -0.2, t, -0.4));
			goods.put('sharkSlab', L(m, 0.1, t, 0.15, 0.4));
			goods.put('sharkSlab', L(m, -0.15, t, 0.45, -0.2));
			break;
		case 'iron':
			goods.put('tools', L(m, 0, t, -0.3, 0.1));
			goods.put('tools', L(m, 0.05, t, 0.35, -0.15));
			break;
		case 'horse':
			goods.put('basket', L(m, 0, t, -0.3));
			break;
		case 'sundries':
			goods.put('basket', L(m, -0.2, t, -0.4));
			goods.put('shoes', L(m, 0.2, t, 0.1, 0.3));
			goods.put('shoes', L(m, -0.2, t, 0.4, -0.2));
			goods.put('charcoal', L(m, 0.15, t, -0.1, 1.2));
			break;
	}
}

/**
 * A 3.2 m pole that carries the trade's ware instead of writing: the ware itself, about twice its
 * size, set on a board or hung from a crossbar. INVENTION.
 */
export function rowSign(b: Builder, goods: Goods, x: number, y: number, z: number, trade: Trade): void {
	const m = at(x, y, z);
	const shelf = (h: number) =>
		quiet(b, () => {
			cylinder(b, 'wood', m, 0, h / 2, 0, 0.055, 0.07, h, 6);
			box(b, 'wood', m, 0, h + 0.025, 0, 1.0, 0.05, 0.6);
		});
	const bar = () =>
		quiet(b, () => {
			cylinder(b, 'wood', m, 0, 1.6, 0, 0.055, 0.07, 3.2, 6);
			box(b, 'wood', m, 0, 3.05, 0, 1.5, 0.07, 0.07);
		});
	const on = (id: GoodId, h: number, scale: number, color?: string, ry = 0) => goods.put(id, L(m, 0, h + 0.05, 0, ry, scale), { color });
	const under = (id: GoodId, dx: number, scale: number) => goods.put(id, L(m, dx, 3.02 - tall(id) * scale, 0, 0, scale));
	painted(b, { wood: '#7a5a3c' }, () => {
		switch (trade) {
			case 'hemp':
				shelf(2.75);
				on('bolt', 2.75, 2, HEMP);
				on('bolt', 2.96, 2, RAMIE, 0.1);
				break;
			case 'stoneware':
				shelf(2.5);
				on('neckJar', 2.5, 2);
				break;
			case 'grain':
				shelf(2.6);
				on('bale', 2.6, 1.15);
				break;
			case 'salt':
				shelf(2.55);
				on('saltTub', 2.55, 1.5);
				break;
			case 'silk':
				shelf(2.7);
				on('silkRoll', 2.7, 2, SILKS[0], 0.5);
				on('silkRoll', 2.7, 2, SILKS[1], -0.6);
				break;
			case 'lacquer':
				shelf(2.7);
				on('lacquerBox', 2.7, 2.6);
				break;
			case 'fish':
				bar();
				under('fishString', 0, 1.6);
				break;
			case 'iron':
				shelf(2.9);
				on('ingots', 2.9, 2.4);
				break;
			case 'horse':
				bar();
				under('stirrups', 0, 2.2);
				break;
			case 'sundries':
				bar();
				under('persimmons', -0.5, 1.6);
				under('persimmons', 0.5, 1.6);
				under('basket', 0, 1.2);
				break;
		}
	});
	solidAt(b, m, 'cyl', 0, 0, 0.16, 0.16, 2.4);
}

/**
 * The office's pan balance (천평칭) on its frame, with a weights table and measures. `m` is the floor
 * it stands on. RECORD: Silla weights have been dug up, most of them later than these years.
 * READING: the balance's type; no beam has been found. Only the table stops the walker.
 */
export function panBalance(b: Builder, goods: Goods, m: THREE.Matrix4): void {
	const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
	quiet(b, () => {
		for (const sx of [-1, 1]) box(b, 'wood', m, sx * 1.1, 1.1, 0, 0.12, 2.2, 0.12);
		box(b, 'wood', m, 0, 2.26, 0, 2.5, 0.12, 0.14);
		beam(b, 'wood', m, v(0, 2.2, 0), v(0, 1.78, 0), 0.02);
		box(b, 'gold', m, 0, 1.76, 0, 1.6, 0.03, 0.03);
		for (const sx of [-1, 1]) {
			const px = sx * 0.76;
			b.push('gold', new THREE.CylinderGeometry(0.28, 0.28, 0.03, 8), L(m, px, 0.95, 0));
			for (let k = 0; k < 3; k++) {
				const a = (k * Math.PI * 2) / 3 + 0.5;
				beam(b, 'wood', m, v(px, 1.75, 0), v(px + Math.cos(a) * 0.26, 0.96, Math.sin(a) * 0.26), 0.012);
			}
		}
		// the table and its six weights, each twice the one before
		box(b, 'wood', m, 0, 0.385, 1.0, 1.4, 0.03, 0.7);
		for (const sx of [-1, 1]) box(b, 'wood', m, sx * 0.62, 0.185, 1.0, 0.06, 0.37, 0.62);
		for (let k = 0; k < 6; k++) {
			const r = 0.024 * Math.pow(2, k / 3);
			cylinder(b, 'dark', m, -0.5 + k * 0.17 + r, 0.4 + r * 0.6, 1.0, r * 0.9, r, r * 1.2, 6);
		}
	});
	solidAt(b, m, 'box', 0, 1.0, 1.4, 0.7, 0.4);
	goods.put('measure', L(m, -1.25, 0, 1.15, 0.2));
	goods.put('measure', L(m, 1.2, 0, 1.2, -0.3));
}

/** A low writing desk with tablet bundles. The office's men are RECORD; the desk is INVENTION. */
export function clerkDesk(b: Builder, goods: Goods, m: THREE.Matrix4): void {
	const h = 0.42;
	quiet(b, () => {
		box(b, 'wood', m, 0, h - 0.015, 0, 0.95, 0.03, 0.4);
		for (const sx of [-1, 1]) box(b, 'wood', m, sx * 0.42, (h - 0.03) / 2, 0, 0.04, h - 0.03, 0.36);
	});
	solidAt(b, m, 'box', 0, 0, 0.95, 0.4, h);
	goods.put('tablets', L(m, -0.22, h, 0.02, 0.3));
	goods.put('tablets', L(m, 0.2, h, -0.03, -0.5));
}
