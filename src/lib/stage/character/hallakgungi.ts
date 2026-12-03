import * as THREE from 'three';
import { CEL, brushTexture, celMaterial, celSync, inkMaterial, type CelOpts, type Tones } from './cel';
import { FACE_ALBEDO, FACE_PARS, faceUniforms, paintFace } from './face';
import { sculptGeometry, type V3 } from './field';
import { backLock, bandTails, headband, knotWisps, strandPaths, templeStrands } from './hairdo';
import { HEAD, sculptHair, sculptHead } from './head';
import { sculptArmL, sculptArmR, sculptShoe, sculptSock } from './limbs';
import { BASKET, basket, flowers, leaves, strap, strapTuft } from './props';
import { DRESS, collarBand, collarWhite, innerRobe, innerSleeve, phiAtX, robeBody, robePoint, rolledCuff, sashKnot, sashLoop, sashTail, sleeve, trouser, waistCord } from './robe';
import { merge, thinned } from './sheet';
import { Springs, type SpringSpec } from './spring';

/**
 * Hallakgungi, the Gardener of the Western Flower Field, as a rigged figure.
 *
 * He follows the chronicle's sheet (/ch_gardener.png): always young, an oval Korean face with
 * black eyes and a sly closed-mouth smile, black hair in a small topknot under a black cloth
 * headband with loose strands at the temples; a sage-green po over a white collar, a dark teal
 * collar band and sash, red wildflowers at his right sleeve on a straw sling. Drawn, never
 * photoreal.
 *
 * Figure space: metres, the floor at y = 0, he faces +z, his left is +x.
 */

/** The sheet's own colours, read off the painting. */
export const PALETTE = {
	skin: { hi: '#f9cfa8', lit: '#e99b63', shade: '#d6723a', deep: '#8a4520' },
	hair: { hi: '#4f4031', lit: '#15110e', shade: '#0a0807', deep: '#040303' },
	band: { hi: '#26313f', lit: '#151518', shade: '#0b0b0d', deep: '#050506' },
	robe: { hi: '#a6ad84', lit: '#869163', shade: '#666730', deep: '#40431a' },
	teal: { hi: '#2a5e72', lit: '#173e4b', shade: '#0f292d', deep: '#071714' },
	inner: { hi: '#1f4a55', lit: '#102f36', shade: '#081a1e', deep: '#030b0d' },
	cord: { hi: '#2b3a3c', lit: '#111c1d', shade: '#080f10', deep: '#020506' },
	white: { hi: '#f8f8fa', lit: '#e8e8ec', shade: '#a9b0bd', deep: '#727c8c' },
	cream: { hi: '#ece4da', lit: '#e0c9ae', shade: '#cfb08a', deep: '#a3845e' },
	flower: { hi: '#f4743e', lit: '#e3411b', shade: '#a4290f', deep: '#55180a' },
	leaf: { hi: '#90904a', lit: '#6d6a2e', shade: '#40431a', deep: '#1d210c' },
	straw: { hi: '#d9aa5c', lit: '#a9813d', shade: '#6c5321', deep: '#34270e' }
} satisfies Record<string, Tones>;

const INK = {
	skin: '#5c2512',
	hair: '#050403',
	band: '#040405',
	robe: '#272b11',
	teal: '#030a0b',
	white: '#5b626c',
	cream: '#6e5238',
	straw: '#2d200b'
};

/** Where the head's own space sits in the figure: its origin is the eye line. */
const HEAD_AT: V3 = [0, 1.536, 0];
const HY = HEAD_AT[1];

/** How he holds himself beyond standing easy. A director sets these; `tick` eases the body toward them. */
export type Stance = {
	/** Radians the body bends forward above the waist. */
	lean: number;
	/** Radians the head drops beyond what following the camera gives. */
	nod: number;
	/** 0…1: the left arm lifted off his side and held out toward `reachAt`. */
	reach: number;
	/** Where the held-out hand goes, in the world. */
	reachAt: THREE.Vector3;
};

export type Figure = {
	group: THREE.Group;
	/** Points worth framing, in figure space. */
	marks: { eyes: V3; chest: V3; flowers: V3; top: number };
	stance: Stance;
	/** Put something in his left hand: it rides the hand, at the fingers. */
	hold(thing: THREE.Object3D): void;
	/** Forget the momentum of everything that swings, after he has been moved somewhere else at a cut. */
	settle(): void;
	/** Seconds since the build, the frame time, and how much wind is blowing (0..1). */
	tick(t: number, dt: number, wind: number): void;
	/** Where the camera is, in the world, so his eyes can find it. */
	watch(camera: THREE.Vector3): void;
	dispose(): void;
};

/* ------------------------------------------------------------------ the skeleton */

type BoneSpec = { name: string; parent: string | null; at: V3 };

/** The sash knot in space, and where the tails' joints lie down the front of the skirt. */
const KNOT = robePoint(phiAtX(DRESS.knot.x, DRESS.knot.y), DRESS.knot.y, 0.012, [0, 0, 0]);
const onSkirt = (x: number, y: number): V3 => robePoint(phiAtX(x, y, true), y, 0.012, [0, 0, 0], true);
const TAIL_A = { x0: -0.034, x1: -0.056, end: 0.37 };
const TAIL_B = { x0: -0.004, x1: -0.006, end: 0.44 };
const tailJoint = (t: { x0: number; x1: number }, y: number) => onSkirt(t.x0 + (t.x1 - t.x0) * Math.pow((DRESS.knot.y - y) / 0.75, 0.8), y);

const STRAND_L = strandPaths(1)[0];
const STRAND_R = strandPaths(-1)[0];
const inFigure = (p: V3): V3 => [p[0] + HEAD_AT[0], p[1] + HEAD_AT[1], p[2] + HEAD_AT[2]];

const BONES: BoneSpec[] = [
	{ name: 'root', parent: null, at: [0, 0, 0] },
	{ name: 'hips', parent: 'root', at: [0, 0.95, 0] },
	{ name: 'spine', parent: 'hips', at: [0, 1.08, -0.01] },
	{ name: 'chest', parent: 'spine', at: [0, 1.22, -0.015] },
	{ name: 'neck', parent: 'chest', at: [0, HY - 0.168, -0.036] },
	{ name: 'head', parent: 'neck', at: [0, HY + HEAD.pivot[1], HEAD.pivot[2]] },
	// arms
	{ name: 'shoulderL', parent: 'chest', at: [0.07, 1.33, -0.02] },
	{ name: 'upperArmL', parent: 'shoulderL', at: DRESS.armL[0] },
	{ name: 'foreArmL', parent: 'upperArmL', at: DRESS.armL[1] },
	{ name: 'handL', parent: 'foreArmL', at: DRESS.armL[2] },
	{ name: 'shoulderR', parent: 'chest', at: [-0.07, 1.33, -0.02] },
	{ name: 'upperArmR', parent: 'shoulderR', at: DRESS.armR[0] },
	{ name: 'foreArmR', parent: 'upperArmR', at: DRESS.armR[1] },
	{ name: 'handR', parent: 'foreArmR', at: DRESS.armR[2] },
	// legs
	{ name: 'upperLegL', parent: 'hips', at: [0.088, 0.92, 0] },
	{ name: 'lowerLegL', parent: 'upperLegL', at: [0.092, 0.5, 0.006] },
	{ name: 'footL', parent: 'lowerLegL', at: [DRESS.feet[1].x, 0.09, DRESS.feet[1].z] },
	{ name: 'upperLegR', parent: 'hips', at: [-0.088, 0.92, 0] },
	{ name: 'lowerLegR', parent: 'upperLegR', at: [-0.094, 0.5, 0.0] },
	{ name: 'footR', parent: 'lowerLegR', at: [DRESS.feet[0].x, 0.09, DRESS.feet[0].z] },
	// cloth that swings
	{ name: 'skirt', parent: 'hips', at: [0, 1.0, 0] },
	{ name: 'sleeveL', parent: 'upperArmL', at: [0.19, 1.2, -0.018] },
	{ name: 'sleeveR', parent: 'upperArmR', at: [-0.19, 1.2, -0.018] },
	{ name: 'bow', parent: 'spine', at: KNOT },
	{ name: 'tailA1', parent: 'bow', at: tailJoint(TAIL_A, 1.115) },
	{ name: 'tailA2', parent: 'tailA1', at: tailJoint(TAIL_A, 0.9) },
	{ name: 'tailA3', parent: 'tailA2', at: tailJoint(TAIL_A, 0.66) },
	{ name: 'tailB1', parent: 'bow', at: tailJoint(TAIL_B, 1.115) },
	{ name: 'tailB2', parent: 'tailB1', at: tailJoint(TAIL_B, 0.91) },
	{ name: 'tailB3', parent: 'tailB2', at: tailJoint(TAIL_B, 0.69) },
	// the basket hangs from the shoulder
	{ name: 'basket', parent: 'chest', at: [-0.116, 1.337, -0.022] },
	// hair and the band's ends
	{ name: 'lock1', parent: 'head', at: [-0.02, HY + 0.012, -0.098] },
	{ name: 'lock2', parent: 'lock1', at: [-0.068, HY - 0.1, -0.083] },
	{ name: 'lock3', parent: 'lock2', at: [-0.102, HY - 0.2, -0.106] },
	{ name: 'strandL1', parent: 'head', at: inFigure(STRAND_L[0]) },
	{ name: 'strandL2', parent: 'strandL1', at: inFigure(STRAND_L[2]) },
	{ name: 'strandR1', parent: 'head', at: inFigure(STRAND_R[0]) },
	{ name: 'strandR2', parent: 'strandR1', at: inFigure(STRAND_R[2]) },
	{ name: 'bandTail', parent: 'head', at: [0, HY + HEAD.band.back - 0.01, -0.118] }
];

/** Where each swinging bone's far end is, in figure space. */
const TIPS: Record<string, V3> = {
	skirt: [0, DRESS.hem, 0],
	sleeveL: [0.224, 1.02, -0.02],
	sleeveR: [-0.224, 1.02, -0.016],
	bow: [KNOT[0] + 0.12, KNOT[1] - 0.04, KNOT[2] + 0.01],
	tailA1: tailJoint(TAIL_A, 0.9),
	tailA2: tailJoint(TAIL_A, 0.66),
	tailA3: tailJoint(TAIL_A, TAIL_A.end),
	tailB1: tailJoint(TAIL_B, 0.91),
	tailB2: tailJoint(TAIL_B, 0.69),
	tailB3: tailJoint(TAIL_B, TAIL_B.end),
	basket: BASKET.rim,
	lock1: [-0.068, HY - 0.1, -0.083],
	lock2: [-0.102, HY - 0.2, -0.106],
	lock3: [-0.112, HY - 0.325, -0.12],
	strandL1: inFigure(STRAND_L[2]),
	strandL2: inFigure(STRAND_L[STRAND_L.length - 1]),
	strandR1: inFigure(STRAND_R[2]),
	strandR2: inFigure(STRAND_R[STRAND_R.length - 1]),
	bandTail: [-0.01, HY - 0.1, -0.105]
};

/** How each swinging bone behaves: return, drag, weight, sail. */
const SWING: Record<string, [number, number, number, number]> = {
	skirt: [3.2, 0.55, 0, 0.5],
	sleeveL: [2.0, 0.5, 0.25, 0.5],
	sleeveR: [2.4, 0.55, 0.25, 0.35],
	bow: [2.4, 0.5, 0.1, 0.3],
	tailA1: [1.3, 0.42, 0.35, 0.32],
	tailA2: [1.0, 0.4, 0.4, 0.34],
	tailA3: [0.8, 0.38, 0.45, 0.36],
	tailB1: [1.3, 0.42, 0.35, 0.3],
	tailB2: [1.0, 0.4, 0.4, 0.32],
	tailB3: [0.8, 0.38, 0.45, 0.34],
	basket: [2.6, 0.5, 0.5, 0.12],
	lock1: [1.6, 0.45, 0.25, 0.3],
	lock2: [1.2, 0.42, 0.3, 0.34],
	lock3: [0.9, 0.4, 0.35, 0.38],
	strandL1: [0.9, 0.36, 0.3, 0.34],
	strandL2: [0.7, 0.34, 0.34, 0.4],
	strandR1: [0.9, 0.36, 0.3, 0.3],
	strandR2: [0.7, 0.34, 0.34, 0.36],
	bandTail: [0.9, 0.38, 0.3, 0.42]
};

type Rig = {
	skeleton: THREE.Skeleton;
	bones: Record<string, THREE.Bone>;
	index: Record<string, number>;
	root: THREE.Bone;
};

function buildRig(): Rig {
	const bones: Record<string, THREE.Bone> = {};
	const index: Record<string, number> = {};
	const list: THREE.Bone[] = [];
	const world: Record<string, V3> = {};
	for (const spec of BONES) {
		const b = new THREE.Bone();
		b.name = spec.name;
		const p = spec.parent ? world[spec.parent] : ([0, 0, 0] as V3);
		b.position.set(spec.at[0] - p[0], spec.at[1] - p[1], spec.at[2] - p[2]);
		world[spec.name] = spec.at;
		if (spec.parent) bones[spec.parent].add(b);
		bones[spec.name] = b;
		index[spec.name] = list.length;
		list.push(b);
	}
	const root = bones.root;
	root.updateMatrixWorld(true);
	return { skeleton: new THREE.Skeleton(list), bones, index, root };
}

/** Bone weights for a point of the bind pose: `[bone, weight]` pairs, the heaviest four kept. */
type Weigh = (x: number, y: number, z: number) => [string, number][];

function skin(g: THREE.BufferGeometry, rig: Rig, weigh: Weigh): THREE.BufferGeometry {
	const pos = g.getAttribute('position');
	const n = pos.count;
	const si = new Uint16Array(n * 4);
	const sw = new Float32Array(n * 4);
	for (let i = 0; i < n; i++) {
		const list = weigh(pos.getX(i), pos.getY(i), pos.getZ(i))
			.filter((w) => w[1] > 1e-4)
			.sort((a, b) => b[1] - a[1])
			.slice(0, 4);
		let sum = 0;
		for (const w of list) sum += w[1];
		list.forEach((w, k) => {
			si[i * 4 + k] = rig.index[w[0]];
			sw[i * 4 + k] = w[1] / (sum || 1);
		});
		if (!list.length) sw[i * 4] = 1;
	}
	g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
	g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
	return g;
}

const ramp = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const all =
	(bone: string): Weigh =>
	() => [[bone, 1]];

/** Bones strung down a hanging thing: each takes over from the one above at its own height. */
function hang(parent: string, links: [string, number][], soft = 0.03): Weigh {
	return (_x, y) => {
		const past = links.map(([, at]) => 1 - ramp(y, at - soft, at + soft));
		const out: [string, number][] = [[parent, 1 - past[0]]];
		links.forEach(([name], i) => out.push([name, past[i] - (past[i + 1] ?? 0)]));
		return out;
	};
}

/** Head and neck: the head turns as one piece, the neck shares the turn with the chest below it. */
const weighHead: Weigh = (_x, y, z) => {
	const ly = y - HY;
	// the jaw and chin belong to the head though the neck behind them, at the same height, does not
	const jaw = ramp(z, 0.0, 0.035) * ramp(ly, -0.135, -0.112);
	const head = Math.max(ramp(ly, -0.14, -0.08), jaw);
	const chest = 1 - ramp(ly, -0.215, -0.15);
	return [
		['head', head],
		['neck', Math.max(0, 1 - head - chest)],
		['chest', chest]
	];
};

/** The po: chest, waist and hips, and below the hips the swing of the skirt. */
const weighRobe: Weigh = (_x, y) => {
	const chest = ramp(y, 1.14, 1.29);
	const spine = ramp(y, 1.0, 1.1) * (1 - chest);
	const hips = 1 - ramp(y, 1.0, 1.1);
	const skirt = 0.92 * ramp(1.0 - y, 0, 0.5);
	return [
		['chest', chest],
		['spine', spine],
		['hips', hips * (1 - skirt)],
		['skirt', hips * skirt]
	];
};

const weighSleeve =
	(s: 'L' | 'R'): Weigh =>
	(_x, y) => {
		const arm = 1 - ramp(y, 1.235, 1.305);
		const cuff = 0.85 * ramp(1.2 - y, 0, 0.18);
		return [
			['chest', 1 - arm],
			[`upperArm${s}`, arm * (1 - cuff)],
			[`sleeve${s}`, arm * cuff]
		];
	};

const weighArm =
	(s: 'L' | 'R', elbow: number, wrist: number): Weigh =>
	(_x, y) => {
		const upper = ramp(y, elbow - 0.03, elbow + 0.03);
		const hand = 1 - ramp(y, wrist - 0.022, wrist + 0.022);
		return [
			[`upperArm${s}`, upper],
			[`foreArm${s}`, Math.max(0, 1 - upper - hand)],
			[`hand${s}`, hand]
		];
	};

const weighCollar: Weigh = (_x, y) => {
	const neck = 0.3 * ramp(y, 1.38, 1.42);
	return [
		['chest', 1 - neck],
		['neck', neck]
	];
};

const weighLeg =
	(s: 'L' | 'R'): Weigh =>
	(_x, y) => {
		const upper = ramp(y, 0.46, 0.54);
		const foot = 0.6 * (1 - ramp(y, 0.11, 0.17));
		return [
			[`upperLeg${s}`, upper],
			[`lowerLeg${s}`, Math.max(0, 1 - upper - foot)],
			[`foot${s}`, foot]
		];
	};

const weighFoot =
	(s: 'L' | 'R'): Weigh =>
	(_x, y) => {
		const shin = ramp(y, 0.1, 0.18);
		return [
			[`foot${s}`, 1 - shin],
			[`lowerLeg${s}`, shin]
		];
	};

/** The sling follows the chest above and the basket below. */
const weighStrap: Weigh = (_x, y) => {
	const low = 1 - ramp(y, 1.0, 1.15);
	return [
		['basket', low],
		['chest', 1 - low]
	];
};

/* ------------------------------------------------------------------ the figure */

export function hallakgungi(): Figure {
	const group = new THREE.Group();
	group.name = 'hallakgungi';
	const rig = buildRig();
	group.add(rig.root);

	const brush = brushTexture();
	const paint = paintFace();
	const owned: { dispose(): void }[] = [brush, paint];
	const head = new THREE.Vector3(...HEAD_AT);
	const face = faceUniforms(paint, head);

	const cel = (tones: Tones, o: Partial<CelOpts> = {}) => celMaterial({ ...tones, brush, ...o });
	const skinLook: Partial<CelOpts> = {
		brushScale: 9,
		brushAmt: 0.04,
		edge: 0.035,
		soft: 0.018,
		turn: [0.02, -0.62, 0.86],
		hiAmt: 0.45,
		glow: '#e2552a',
		glowAmt: 0.4,
		rim: '#ffe6c8',
		rimAmt: 0.45,
		crease: 0.75
	};
	const clothLook: Partial<CelOpts> = { uv: true, brushScale: [5.5, 3], brushAmt: 0.16, edge: 0.4, turn: [0.1, -0.5, 0.82], hiAmt: 0.5, crease: 0.9 };
	const mats = {
		face: cel(PALETTE.skin, { ...skinLook, extra: { uniforms: face, pars: FACE_PARS, albedo: FACE_ALBEDO } }),
		skin: cel(PALETTE.skin, skinLook),
		hair: cel(PALETTE.hair, { brushScale: 16, brushAmt: 0.22, edge: 0.45, turn: [0.42, -0.5, 0.9], hiAmt: 0.42, rim: '#6f5a44', rimAmt: 0.4 }),
		band: cel(PALETTE.band, { ...clothLook, brushScale: [9, 14], brushAmt: 0.2, turn: [0.3, -0.5, 0.88], hiAmt: 0.34, rim: '#3d5166', rimAmt: 0.4 }),
		robe: cel(PALETTE.robe, { ...clothLook, rim: '#eef0d6', rimAmt: 0.42 }),
		teal: cel(PALETTE.teal, { ...clothLook, brushScale: [7, 4], brushAmt: 0.2, turn: [0.16, -0.5, 0.86], hiAmt: 0.4, rim: '#4a7f93', rimAmt: 0.4 }),
		inner: cel(PALETTE.inner, { ...clothLook, brushScale: [8, 6], hiAmt: 0.3, rim: '#2b5a66', rimAmt: 0.25 }),
		cord: cel(PALETTE.cord, { ...clothLook, brushScale: [30, 40], hiAmt: 0.3, rim: '#3d5558', rimAmt: 0.3 }),
		white: cel(PALETTE.white, { ...clothLook, brushScale: [8, 5], brushAmt: 0.08, edge: 0.3, turn: [0.06, -0.55, 0.7], hiAmt: 0.7, rim: '#ffffff', rimAmt: 0.5 }),
		cream: cel(PALETTE.cream, { ...clothLook, brushScale: [6, 4], brushAmt: 0.1, turn: [0.08, -0.52, 0.72], hiAmt: 0.6, rim: '#fff8ee', rimAmt: 0.45 }),
		sock: cel(PALETTE.cream, { brushScale: 10, brushAmt: 0.08, edge: 0.25, turn: [0.08, -0.52, 0.74], hiAmt: 0.6, rim: '#fff8ee', rimAmt: 0.4 }),
		shoe: cel(PALETTE.straw, { brushScale: 14, brushAmt: 0.2, edge: 0.4, turn: [0.12, -0.5, 0.78], hiAmt: 0.5, rim: '#f0cf8c', rimAmt: 0.4 }),
		straw: cel(PALETTE.straw, { ...clothLook, brushScale: [16, 10], brushAmt: 0.22, turn: [0.12, -0.5, 0.78], rim: '#f0cf8c', rimAmt: 0.4 }),
		flower: cel(PALETTE.flower, { ...clothLook, brushScale: [22, 22], brushAmt: 0.2, edge: 0.5, turn: [0.0, -0.6, 0.62], hiAmt: 0.6, rim: '#ffb07a', rimAmt: 0.35, side: THREE.DoubleSide, inner: 0.62 }),
		leaf: cel(PALETTE.leaf, { ...clothLook, brushScale: [20, 14], brushAmt: 0.2, edge: 0.5, turn: [0.05, -0.55, 0.75], hiAmt: 0.45, rim: '#b9b96a', rimAmt: 0.3, side: THREE.DoubleSide, inner: 0.6 })
	};
	const inks = {
		skin: inkMaterial(INK.skin, 0.85),
		hair: inkMaterial(INK.hair, 1),
		band: inkMaterial(INK.band, 0.8),
		robe: inkMaterial(INK.robe, 1.15),
		teal: inkMaterial(INK.teal, 0.9),
		white: inkMaterial(INK.white, 0.7),
		cream: inkMaterial(INK.cream, 0.85),
		straw: inkMaterial(INK.straw, 0.9)
	};

	/** A skinned part and its outline. */
	const part = (name: string, g: THREE.BufferGeometry, mat: THREE.Material, ink: THREE.Material | null): THREE.SkinnedMesh => {
		const mesh = new THREE.SkinnedMesh(g, mat);
		mesh.name = name;
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		mesh.frustumCulled = false;
		mesh.bind(rig.skeleton, new THREE.Matrix4());
		group.add(mesh);
		if (ink) {
			const line = new THREE.SkinnedMesh(g, ink);
			line.name = `${name}-ink`;
			line.frustumCulled = false;
			line.bind(rig.skeleton, new THREE.Matrix4());
			group.add(line);
		}
		return mesh;
	};

	type Carved = { position: Float32Array; normal: Float32Array; index: Uint32Array; shade: Float32Array };
	/** A sculpt as a geometry, hung on the rig. `at` moves a sculpt made in head space to where the head is. */
	const carved = (s: Carved, weigh: Weigh, at?: V3) => {
		const g = sculptGeometry(s);
		g.setAttribute('shade', new THREE.BufferAttribute(s.shade, 1));
		if (at) g.translate(...at);
		return skin(g, rig, weigh);
	};
	/** A piece of cloth, hung on the rig. */
	const hung = (g: THREE.BufferGeometry, weigh: Weigh, at?: V3) => {
		if (at) g.translate(...at);
		return skin(g, rig, weigh);
	};

	/* ---------------------------------------------------------------- head */

	const headMesh = part('head', carved(sculptHead(), weighHead, HEAD_AT), mats.face, inks.skin);
	celSync(headMesh);
	const lockWeigh = hang('head', [
		['lock1', HY - 0.005],
		['lock2', HY - 0.1],
		['lock3', HY - 0.2]
	]);
	const strandWeigh = (s: 'L' | 'R') =>
		hang('head', [
			[`strand${s}1`, HY + 0.03],
			[`strand${s}2`, HY - 0.07]
		]);
	part(
		'hair',
		merge([
			carved(sculptHair(), all('head'), HEAD_AT),
			hung(thinned(knotWisps()), all('head'), HEAD_AT),
			hung(thinned(backLock(), 0.5), lockWeigh, HEAD_AT),
			hung(thinned(templeStrands(1)), strandWeigh('L'), HEAD_AT),
			hung(thinned(templeStrands(-1)), strandWeigh('R'), HEAD_AT)
		]),
		mats.hair,
		inks.hair
	);
	part('band', merge([hung(headband(), all('head'), HEAD_AT), hung(bandTails(), hang('head', [['bandTail', HY + HEAD.band.back - 0.025]], 0.02), HEAD_AT)]), mats.band, inks.band);

	/* ---------------------------------------------------------------- dress */

	part('robe', merge([hung(robeBody(), weighRobe), hung(sleeve(1), weighSleeve('L')), hung(sleeve(-1), weighSleeve('R'))]), mats.robe, inks.robe);
	const tailWeigh = (n: 'A' | 'B') =>
		hang('bow', [
			[`tail${n}1`, 1.115],
			[`tail${n}2`, n === 'A' ? 0.9 : 0.91],
			[`tail${n}3`, n === 'A' ? 0.66 : 0.69]
		]);
	part(
		'sash',
		merge([
			hung(collarBand(), weighCollar),
			hung(sashKnot(), all('bow')),
			hung(sashLoop(), all('bow')),
			hung(sashTail(TAIL_B.x0, TAIL_B.x1, TAIL_B.end, 0.008, 2.6), tailWeigh('B')),
			hung(sashTail(TAIL_A.x0, TAIL_A.x1, TAIL_A.end, 0.015, 1.2), tailWeigh('A'))
		]),
		mats.teal,
		inks.teal
	);
	part('collar', hung(collarWhite(), weighCollar), mats.white, inks.white);
	part('inner', hung(innerRobe(), all('chest')), mats.inner, inks.teal);
	part(
		'cord',
		hung(waistCord(), () => [
			['spine', 0.5],
			['hips', 0.5]
		]),
		mats.cord,
		inks.teal
	);
	const weighInnerSleeve: Weigh = (_x, y) => {
		const upper = ramp(y, DRESS.armL[1][1] - 0.035, DRESS.armL[1][1] + 0.035);
		return [
			['upperArmL', upper],
			['foreArmL', 1 - upper]
		];
	};
	part('linen', merge([hung(innerSleeve(), weighInnerSleeve), hung(rolledCuff(), all('upperArmR')), hung(trouser(0), weighLeg('R')), hung(trouser(1), weighLeg('L'))]), mats.cream, inks.cream);

	/* ---------------------------------------------------------------- limbs */

	part('arms', merge([carved(sculptArmR(), weighArm('R', DRESS.armR[1][1], DRESS.armR[2][1])), carved(sculptArmL(), weighArm('L', DRESS.armL[1][1], DRESS.armL[2][1]))]), mats.skin, inks.skin);
	part('socks', merge([carved(sculptSock(0), weighFoot('R')), carved(sculptSock(1), weighFoot('L'))]), mats.sock, inks.cream);
	part('shoes', merge([carved(sculptShoe(0), all('footR')), carved(sculptShoe(1), all('footL'))]), mats.shoe, inks.straw);

	/* ---------------------------------------------------------------- what he carries */

	part('straw', merge([hung(basket(), all('basket')), hung(strap(), weighStrap), hung(strapTuft(), all('chest'))]), mats.straw, inks.straw);
	const bloom = flowers();
	part('flowers', hung(bloom.petals, all('basket')), mats.flower, null);
	part('leaves', merge([hung(leaves(), all('basket')), hung(bloom.eyes, all('basket'))]), mats.leaf, null);

	/* ---------------------------------------------------------------- life */

	rig.root.updateMatrixWorld(true);
	const springs = new Springs(
		BONES.filter((b) => SWING[b.name]).map((b): SpringSpec => {
			const tip = TIPS[b.name];
			const [stiff, drag, weight, sail] = SWING[b.name];
			return { bone: rig.bones[b.name], tip: new THREE.Vector3(tip[0] - b.at[0], tip[1] - b.at[1], tip[2] - b.at[2]), stiff, drag, weight, sail };
		})
	);

	const eye = new THREE.Vector3();
	const cam = new THREE.Vector3(0.4, 1.5, 3);
	const air = new THREE.Vector3();
	const stance: Stance = { lean: 0, nod: 0, reach: 0, reachAt: new THREE.Vector3(0.3, 1.2, 0.6) };
	// the arm as one line from the shoulder joint to the wrist, as it hangs
	const ARM_REST = new THREE.Vector3(DRESS.armL[2][0] - DRESS.armL[0][0], DRESS.armL[2][1] - DRESS.armL[0][1], DRESS.armL[2][2] - DRESS.armL[0][2]).normalize();
	const aim = new THREE.Vector3();
	const want = new THREE.Quaternion();
	const still = new THREE.Quaternion();
	const inv = new THREE.Matrix4();
	const grip = new THREE.Group();
	grip.position.set(DRESS.armL[3][0] - DRESS.armL[2][0] - 0.014, DRESS.armL[3][1] - DRESS.armL[2][1] - 0.004, DRESS.armL[3][2] - DRESS.armL[2][2] + 0.012);
	rig.bones.handL.add(grip);
	const gripWorld = new THREE.Quaternion();
	let lean = 0;
	let nod = 0;
	let reach = 0;
	let blinkAt = 2.2;
	let blink = 0;
	let yaw = 0.2;
	let pitch = 0;
	let settled = false;

	return {
		group,
		marks: { eyes: [0, HY, 0.09], chest: [0, 1.2, 0.1], flowers: BASKET.rim, top: HY + HEAD.knot[1] + 0.035 },
		stance,
		hold(thing) {
			grip.add(thing);
		},
		settle() {
			lean = stance.lean;
			nod = stance.nod;
			reach = stance.reach;
			settled = false;
		},
		watch(camera) {
			cam.copy(camera);
		},
		tick(t, dt, wind) {
			CEL.time.value = t;
			const b = rig.bones;
			// breathing, and the small shifts of someone standing easy
			const breath = Math.sin(t * 1.25);
			const ease = 1 - Math.exp(-dt * 3.2);
			lean += (stance.lean - lean) * ease;
			nod += (stance.nod - nod) * ease;
			reach += (stance.reach - reach) * ease;
			b.chest.rotation.set(breath * 0.012 - 0.008 + lean * 0.45, Math.sin(t * 0.29 + 1) * 0.018, Math.sin(t * 0.41) * 0.008);
			b.spine.rotation.set(lean * 0.55, Math.sin(t * 0.23) * 0.012, Math.sin(t * 0.37 + 2) * 0.008);
			b.shoulderL.rotation.z = breath * 0.008;
			b.shoulderR.rotation.z = -breath * 0.008;
			b.upperArmR.rotation.set(Math.sin(t * 0.5) * 0.02 - lean * 0.5, 0, Math.sin(t * 0.33 + 1) * 0.012);
			// the arms hang plumb from a body that leans, unless one is held out
			still.setFromEuler(new THREE.Euler(Math.sin(t * 0.47 + 2) * 0.018 - lean * 0.6, 0, Math.sin(t * 0.3) * 0.01));
			if (reach > 0.002) {
				b.upperArmL.quaternion.copy(still);
				b.shoulderL.updateWorldMatrix(true, false);
				inv.copy(b.shoulderL.matrixWorld).invert();
				aim.copy(stance.reachAt).applyMatrix4(inv).sub(b.upperArmL.position).normalize();
				// a hand held out trembles a little: he is holding something up to be looked at
				aim.x += Math.sin(t * 1.7) * 0.012;
				aim.y += Math.sin(t * 2.3 + 1) * 0.01;
				want.setFromUnitVectors(ARM_REST, aim.normalize());
				b.upperArmL.quaternion.slerp(want, reach);
				b.foreArmL.rotation.set(0, 0, 0);
			} else {
				b.upperArmL.quaternion.copy(still);
			}
			b.foreArmR.rotation.x = Math.sin(t * 0.61 + 0.5) * 0.02;
			b.handR.rotation.x = Math.sin(t * 0.7 + 1.5) * 0.03;

			// his head turns part of the way toward whoever is looking, his eyes the rest
			group.updateWorldMatrix(true, false);
			eye.copy(cam);
			group.worldToLocal(eye);
			const dx = eye.x;
			const dy = eye.y - HY;
			const dz = eye.z;
			const flat = Math.hypot(dx, dz) || 1;
			const front = Math.max(0, dz / flat);
			const wantYaw = 0.16 + THREE.MathUtils.clamp(Math.atan2(dx, Math.max(0.2, dz)) * 0.5, -0.42, 0.42) * front;
			const wantPitch = THREE.MathUtils.clamp(-Math.atan2(dy, flat) * 0.35, -0.16, 0.2);
			const k = 1 - Math.exp(-dt * 2.2);
			yaw += (wantYaw - yaw) * k;
			pitch += (wantPitch - pitch) * k;
			b.neck.rotation.set(pitch * 0.35 + nod * 0.4, yaw * 0.32 + Math.sin(t * 0.31) * 0.012, -0.012);
			b.head.rotation.set(pitch * 0.65 + nod * 0.6 + Math.sin(t * 0.43 + 1.2) * 0.018 - 0.015, yaw * 0.68 + Math.sin(t * 0.31) * 0.035, -0.04 + Math.sin(t * 0.37 + 0.6) * 0.012);

			rig.root.updateMatrixWorld(true);
			// whatever he holds stays upright in the world, whichever way the hand has turned
			if (grip.children.length) {
				b.handL.getWorldQuaternion(gripWorld);
				grip.quaternion.copy(gripWorld.invert());
				grip.updateMatrixWorld(true);
			}
			if (!settled) {
				springs.settle();
				settled = true;
			}
			// the air: a steady draught, gusts when the wind is on
			const gust = 0.5 + 0.5 * Math.sin(t * 0.9 + 1.3 * Math.sin(t * 0.37));
			const blow = 0.1 + wind * (0.35 + 0.65 * gust);
			air.set(-0.86, 0.05, 0.3 + 0.3 * Math.sin(t * 0.21)).multiplyScalar(blow);
			springs.update(dt, air, t);

			// the eyes find the camera, within what a glance allows
			eye.copy(cam);
			b.head.worldToLocal(eye);
			// (the head bone sits at the neck's pivot, the eyes that far above it)
			const up = eye.y + HEAD.pivot[1];
			const dist = Math.max(0.2, Math.hypot(eye.x, up, eye.z));
			const gx = THREE.MathUtils.clamp((eye.x / dist) * 0.0098, -0.0044, 0.0044);
			const gy = THREE.MathUtils.clamp((up / dist) * 0.0065, -0.002, 0.0023);
			const g = face.uGaze.value;
			const ke = 1 - Math.exp(-dt * 6);
			g.x += (gx - g.x) * ke;
			g.y += (gy - g.y) * ke;

			// blinks: quick, uneven, now and then a double
			if (t > blinkAt) {
				blink = 0.0001;
				blinkAt = t + 2.2 + Math.random() * 3.6 - (Math.random() < 0.18 ? 2 : 0);
			}
			if (blink > 0) {
				blink += dt / 0.16;
				if (blink >= 1) blink = 0;
			}
			face.uBlink.value = blink > 0 ? Math.sin(Math.min(1, blink) * Math.PI) : 0;
		},
		dispose() {
			for (const o of owned) o.dispose();
			rig.skeleton.dispose();
		}
	};
}
