import * as THREE from 'three';
import { CEL, brushTexture, celMaterial, celSync, inkMaterial, type CelOpts, type Tones } from './cel';
import { EYE_ALBEDO, EYE_PARS, FACE_ALBEDO, FACE_PARS, faceUniforms, paintFace } from './face';
import { sculptGeometry, type V3 } from './field';
import { backLock, fringe, bandTails, headband, knotWisps, strandPaths, templeStrands } from './hairdo';
import { HEAD, sculptHair } from './head';
import { sculptShoe, sculptSock } from './limbs';
import { BASKET, basket, leaves, strap, strapTuft } from './props';
import { disposeFlowers, flowerBunch, flowerStepper } from '../build/flowerModels';
import type { WindField } from '../build/flowerKit';
import { EYES, JOINTS, SHAPES, buildRig, headGeometry, skinGeometry, type Rig } from './rig';
import { DRESS, collarBand, collarWhite, daenim, innerRobe, innerSleeve, phiAtX, robeBody, robePoint, rolledCuff, sashKnot, sashLoop, sashTail, seopEdge, sleeve, trouser, waistCord } from './robe';
import { merge, thinned } from './sheet';
import { Hangings, Ring, body, type Body, type LinkSpec } from './hang';

/**
 * Hallakgungi, the Gardener of the Western Flower Field, as a rigged figure.
 *
 * He follows the chronicle's sheet (/ch_gardener.png): always young, an oval Korean face with
 * black eyes and a sly closed-mouth smile, black hair in a small topknot under a black cloth
 * headband with loose strands at the temples; a sage-green po over a white collar, a dark teal
 * collar band and goreum, dark trousers bound at the ankle, and at his right sleeve a straw basket on
 * a straw sling holding the flowers of the Western Field (flowerModels.ts, shared with the halls). Drawn, never photoreal.
 *
 * He is about fifteen: 1.60 m and 45 kg. Under the clothes is a fitted body (rig.ts) on a standard
 * 67-bone skeleton with jointed fingers; the head, the hair and every piece of cloth are made here
 * and bound to that skeleton as he stands. Cloth, hair and the basket hang from bones of their own
 * that swing on springs.
 *
 * Figure space: metres, the floor at y = 0, he faces +z, his left is +x.
 */

/** The sheet's own colours, read off the painting. */
export const PALETTE = {
	skin: { hi: '#fdebd8', lit: '#f6cfab', shade: '#e2a47c', deep: '#a8684a' },
	hair: { hi: '#4f4031', lit: '#15110e', shade: '#0a0807', deep: '#040303' },
	band: { hi: '#26313f', lit: '#151518', shade: '#0b0b0d', deep: '#050506' },
	robe: { hi: '#a6ad84', lit: '#869163', shade: '#666730', deep: '#40431a' },
	teal: { hi: '#2a5e72', lit: '#173e4b', shade: '#0f292d', deep: '#071714' },
	slate: { hi: '#6f6a64', lit: '#48443f', shade: '#2c2926', deep: '#151312' },
	inner: { hi: '#1f4a55', lit: '#102f36', shade: '#081a1e', deep: '#030b0d' },
	cord: { hi: '#2b3a3c', lit: '#111c1d', shade: '#080f10', deep: '#020506' },
	white: { hi: '#f8f8fa', lit: '#e8e8ec', shade: '#a9b0bd', deep: '#727c8c' },
	cream: { hi: '#ece4da', lit: '#e0c9ae', shade: '#cfb08a', deep: '#a3845e' },
	flower: { hi: '#f4743e', lit: '#e3411b', shade: '#a4290f', deep: '#55180a' },
	leaf: { hi: '#90904a', lit: '#6d6a2e', shade: '#40431a', deep: '#1d210c' },
	straw: { hi: '#d9aa5c', lit: '#a9813d', shade: '#6c5321', deep: '#34270e' }
} satisfies Record<string, Tones>;

const INK = {
	skin: '#7a4630',
	hair: '#050403',
	band: '#040405',
	robe: '#272b11',
	teal: '#030a0b',
	slate: '#0b0c0e',
	white: '#5b626c',
	cream: '#6e5238',
	straw: '#2d200b'
};

/** Where the head's own space sits in the figure: its origin is the eye line. */
const HEAD_AT: V3 = [0, 1.476, 0];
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
	/** The skeleton, for whoever animates him: bones by name, the T-pose and the stand, turns in figure space. */
	rig: Rig;
	/**
	 * Whether he moves himself: breathing, shifting, turning to look, reaching. Turn it off to pose
	 * the bones or play a clip on them; whatever hangs still swings, and he still blinks and looks.
	 */
	alive: boolean;
	/** Points worth framing, in figure space. */
	marks: { eyes: V3; chest: V3; flowers: V3; top: number };
	stance: Stance;
	/** What the face can do: MakeHuman's expression units by name (`mouth-open`, `eyebrows-left-up`, …). */
	expressions: string[];
	/**
	 * Set one of them, 0 (at rest) to 1 (fully). He keeps blinking and keeps his own small smile under
	 * whatever is set; the amounts add.
	 */
	express(name: string, amount: number): void;
	/** Put something in his left hand: it rides the hand, at the fingers. */
	hold(thing: THREE.Object3D): void;
	/** Forget the momentum of everything that swings, after he has been moved somewhere else at a cut. */
	settle(): void;
	/** How far, in metres, anything that hangs is inside a body it should keep out of (0 when nothing is): for checking. */
	inside(): number;
	/** Seconds since the build, the frame time, and how much wind is blowing (0..1). */
	tick(t: number, dt: number, wind: number): void;
	/** Where the camera is, in the world, so his eyes can find it. */
	watch(camera: THREE.Vector3): void;
	dispose(): void;
};

/* ------------------------------------------------------------------ the skeleton */

type BoneSpec = { name: string; parent: string; at: V3 };

/** The goreum's knot in space, and where the tails' joints lie down the front of the skirt. */
const KNOT = robePoint(phiAtX(DRESS.knot.x, DRESS.knot.y), DRESS.knot.y, 0.012, [0, 0, 0]);
const onSkirt = (x: number, y: number): V3 => robePoint(phiAtX(x, y, true), y, 0.012, [0, 0, 0], true);
const TAIL_A = { x0: -0.042, x1: -0.066, end: 0.42 };
const TAIL_B = { x0: -0.004, x1: 0.002, end: 0.5 };
const TAIL_Y = [DRESS.knot.y - 0.022, 0.9, 0.68];
const tailJoint = (t: { x0: number; x1: number }, y: number) => onSkirt(t.x0 + (t.x1 - t.x0) * Math.pow((DRESS.knot.y - y) / 0.75, 0.8), y);

const STRAND_L = strandPaths(1)[0];
const STRAND_R = strandPaths(-1)[0];
const inFigure = (p: V3): V3 => [p[0] + HEAD_AT[0], p[1] + HEAD_AT[1], p[2] + HEAD_AT[2]];

/**
 * Bones added to the body's own: square to the figure as he stands, each at the root of something
 * that hangs. `face` is where the head nods from; the eyes are aimed from it.
 */
const EXTRA: BoneSpec[] = [
	{ name: 'face', parent: 'Head', at: [0, HY + HEAD.pivot[1], HEAD.pivot[2]] },
	// cloth that swings (the skirt's own bones are made below, a ring of them)
	{ name: 'sleeveL', parent: 'upperarm_l', at: [0.19, 1.165, -0.02] },
	{ name: 'sleeveR', parent: 'upperarm_r', at: [-0.19, 1.165, -0.02] },
	{ name: 'bow', parent: 'spine_02', at: KNOT },
	{ name: 'tailA1', parent: 'bow', at: tailJoint(TAIL_A, TAIL_Y[0]) },
	{ name: 'tailA2', parent: 'tailA1', at: tailJoint(TAIL_A, TAIL_Y[1]) },
	{ name: 'tailA3', parent: 'tailA2', at: tailJoint(TAIL_A, TAIL_Y[2]) },
	{ name: 'tailB1', parent: 'bow', at: tailJoint(TAIL_B, TAIL_Y[0]) },
	{ name: 'tailB2', parent: 'tailB1', at: tailJoint(TAIL_B, TAIL_Y[1] + 0.01) },
	{ name: 'tailB3', parent: 'tailB2', at: tailJoint(TAIL_B, TAIL_Y[2] + 0.03) },
	// the basket hangs from the shoulder
	{ name: 'basket', parent: 'spine_03', at: [-0.116, 1.306, -0.022] },
	// hair and the band's ends
	{ name: 'lock1', parent: 'Head', at: [-0.02, HY + 0.012, -0.098] },
	{ name: 'lock2', parent: 'lock1', at: [-0.068, HY - 0.1, -0.092] },
	{ name: 'lock3', parent: 'lock2', at: [-0.1, HY - 0.2, -0.128] },
	{ name: 'strandL1', parent: 'Head', at: inFigure(STRAND_L[0]) },
	{ name: 'strandL2', parent: 'strandL1', at: inFigure(STRAND_L[2]) },
	{ name: 'strandR1', parent: 'Head', at: inFigure(STRAND_R[0]) },
	{ name: 'strandR2', parent: 'strandR1', at: inFigure(STRAND_R[2]) },
	{ name: 'bandTail', parent: 'Head', at: [0, HY + HEAD.band.back - 0.01, -0.118] }
];

/**
 * The skirt of the po hangs as a ring of columns, each a chain of four bones from the hips to the
 * hem, so a knee can push the cloth in front of it out without the rest following.
 */
const SKIRT = {
	columns: 18,
	rows: [0.99, 0.82, 0.65, 0.47, DRESS.hem],
	// return, drag, weight, sail for each bone down a column
	swing: [
		[3.6, 0.55, 0.2, 0.05],
		[2.8, 0.52, 0.3, 0.06],
		[2.2, 0.5, 0.4, 0.07],
		[1.8, 0.48, 0.5, 0.08]
	] as [number, number, number, number][]
};
const skirtBone = (k: number, j: number) => `skirt${(k + SKIRT.columns) % SKIRT.columns}_${j}`;
const skirtAt = (k: number, j: number): V3 => robePoint(((k + 0.5) / SKIRT.columns) * Math.PI * 2 - Math.PI, SKIRT.rows[j], 0, [0, 0, 0], true);
const SKIRT_ANGLE = Array.from({ length: SKIRT.columns }, (_, k) => {
	const p = skirtAt(k, 0);
	return Math.atan2(p[0], p[2]);
});
for (let k = 0; k < SKIRT.columns; k++)
	for (let j = 0; j < SKIRT.rows.length - 1; j++) EXTRA.push({ name: skirtBone(k, j), parent: j ? skirtBone(k, j - 1) : 'pelvis', at: skirtAt(k, j) });

/** Where each swinging bone's far end is, in figure space. */
const TIPS: Record<string, V3> = {
	sleeveL: [0.218, 0.97, -0.02],
	sleeveR: [-0.218, 0.97, -0.016],
	bow: [KNOT[0] + 0.12, KNOT[1] - 0.04, KNOT[2] + 0.01],
	tailA1: tailJoint(TAIL_A, TAIL_Y[1]),
	tailA2: tailJoint(TAIL_A, TAIL_Y[2]),
	tailA3: tailJoint(TAIL_A, TAIL_A.end),
	tailB1: tailJoint(TAIL_B, TAIL_Y[1] + 0.01),
	tailB2: tailJoint(TAIL_B, TAIL_Y[2] + 0.03),
	tailB3: tailJoint(TAIL_B, TAIL_B.end),
	basket: BASKET.rim,
	lock1: [-0.068, HY - 0.1, -0.092],
	lock2: [-0.1, HY - 0.2, -0.128],
	lock3: [-0.112, HY - 0.325, -0.132],
	strandL1: inFigure(STRAND_L[2]),
	strandL2: inFigure(STRAND_L[STRAND_L.length - 1]),
	strandR1: inFigure(STRAND_R[2]),
	strandR2: inFigure(STRAND_R[STRAND_R.length - 1]),
	bandTail: [-0.01, HY - 0.1, -0.105]
};

/** How each swinging bone behaves: return, drag, weight, sail. */
const SWING: Record<string, [number, number, number, number]> = {
	sleeveL: [2.2, 0.5, 0.25, 0.3],
	sleeveR: [2.6, 0.55, 0.25, 0.22],
	bow: [2.6, 0.5, 0.1, 0.16],
	// the goreum's tails are long and heavy for their width: they hang, and the wind only stirs them
	tailA1: [2.2, 0.5, 0.6, 0.11],
	tailA2: [1.8, 0.48, 0.65, 0.13],
	tailA3: [1.5, 0.46, 0.7, 0.15],
	tailB1: [2.2, 0.5, 0.6, 0.1],
	tailB2: [1.8, 0.48, 0.65, 0.12],
	tailB3: [1.5, 0.46, 0.7, 0.14],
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
for (let k = 0; k < SKIRT.columns; k++)
	for (let j = 0; j < SKIRT.rows.length - 1; j++) {
		TIPS[skirtBone(k, j)] = skirtAt(k, j + 1);
		SWING[skirtBone(k, j)] = SKIRT.swing[j];
	}

/** Bone weights for a point of the bind pose: `[bone, weight]` pairs, the heaviest four kept. */
type Weigh = (x: number, y: number, z: number) => [string, number][];

function skin(g: THREE.BufferGeometry, rig: Rig, weigh: Weigh): THREE.BufferGeometry {
	const pos = g.getAttribute('position');
	const n = pos.count;
	const si = new Uint16Array(n * 4);
	const sw = new Float32Array(n * 4);
	for (let i = 0; i < n; i++) {
		// a bone named twice gets the sum
		const named = new Map<string, number>();
		for (const [bone, w] of weigh(pos.getX(i), pos.getY(i), pos.getZ(i))) named.set(bone, (named.get(bone) ?? 0) + w);
		const list = [...named]
			.filter((w) => w[1] > 1e-4)
			.sort((a, b) => b[1] - a[1])
			.slice(0, 4);
		let sum = 0;
		for (const w of list) sum += w[1];
		list.forEach((w, k) => {
			if (rig.index[w[0]] === undefined) throw new Error(`no bone ${w[0]}`);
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

const rigJoint = (name: string): V3 => JOINTS[name];
/** The lids were cut for a smaller eye: closing them fully takes a little more than the shape gives. */
const SHUT = 1.12;
const SHAPE_AT: Record<string, number> = Object.fromEntries(SHAPES.map((n, i) => [n, i]));
const KNEE = [JOINTS.calf_r[1], JOINTS.calf_l[1]];

/**
 * The po. Above the tie it follows the spine joint by joint, and over each shoulder the collarbone
 * and the upper arm; below the hips it hangs as a skirt, on a ring of columns the legs push out
 * of their way.
 */
const weighRobe: Weigh = (x, y, z) => {
	const a = ramp(y, 0.88, 0.98);
	const b = ramp(y, 0.98, 1.09);
	const c = ramp(y, 1.09, 1.2);
	const out: [string, number][] = [];
	const side = x >= 0 ? '_l' : '_r';
	const ax = Math.abs(x);
	const clav = c * 0.55 * ramp(ax, 0.05, 0.14) * ramp(y, 1.2, 1.27);
	const arm = c * 0.45 * ramp(ax, 0.135, 0.185) * ramp(y, 1.18, 1.25);
	out.push([`clavicle${side}`, clav], [`upperarm${side}`, arm], ['spine_03', c - clav - arm], ['spine_02', b * (1 - c)], ['spine_01', a * (1 - b)]);
	const hips = 1 - a;
	// the two columns of the skirt this point hangs between
	const n = SKIRT.columns;
	const th = Math.atan2(x, z);
	let k = n - 1;
	for (let i = 0; i < n; i++) if (SKIRT_ANGLE[i] <= th) k = i;
	let span = SKIRT_ANGLE[(k + 1) % n] - SKIRT_ANGLE[k];
	if (span <= 0) span += Math.PI * 2;
	let off = th - SKIRT_ANGLE[k];
	if (off < 0) off += Math.PI * 2;
	const u = Math.min(1, off / span);
	// and how far down them: each bone takes over from the one above at its own height
	const rows = SKIRT.rows.length - 1;
	const past = (j: number) => (j < rows ? 1 - ramp(y, SKIRT.rows[j] - 0.05, SKIRT.rows[j] + 0.05) : 0);
	out.push(['pelvis', hips * (1 - past(0))]);
	for (let j = 0; j < rows; j++) {
		const w = hips * (past(j) - past(j + 1));
		out.push([skirtBone(k, j), w * (1 - u)], [skirtBone(k + 1, j), w * u]);
	}
	return out;
};

const weighSleeve =
	(s: 'L' | 'R'): Weigh =>
	(_x, y) => {
		const x = s === 'L' ? '_l' : '_r';
		const arm = 1 - ramp(y, 1.205, 1.28);
		const cuff = 0.85 * ramp(1.165 - y, 0, 0.18);
		return [
			['spine_03', (1 - arm) * 0.5],
			[`clavicle${x}`, (1 - arm) * 0.5],
			[`upperarm${x}`, arm * (1 - cuff)],
			[`sleeve${s}`, arm * cuff]
		];
	};

const weighCollar: Weigh = (_x, y) => {
	const neck = 0.3 * ramp(y, 1.315, 1.355);
	return [
		['spine_03', 1 - neck],
		['neck_01', neck]
	];
};


const weighLeg =
	(i: number): Weigh =>
	(_x, y) => {
		const x = i === 0 ? '_r' : '_l';
		const upper = ramp(y, KNEE[i] - 0.045, KNEE[i] + 0.045);
		const foot = 0.3 * (1 - ramp(y, 0.11, 0.17));
		return [
			[`thigh${x}`, upper],
			[`calf${x}`, Math.max(0, 1 - upper - foot)],
			[`foot${x}`, foot]
		];
	};

/** Sock and shoe: the shin above, the foot, and the toes forward of the ball, which bend when he walks. */
const weighFoot =
	(i: number, shinFrom: number): Weigh =>
	(x, y, z) => {
		const s = i === 0 ? '_r' : '_l';
		const a = rigJoint(`foot${s}`);
		const b = rigJoint(`ball${s}`);
		const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
		const along = ((x - a[0]) * (b[0] - a[0]) + (z - a[2]) * (b[2] - a[2])) / len;
		const shin = ramp(y, shinFrom, shinFrom + 0.08);
		const toes = (1 - shin) * ramp(along, len - 0.02, len + 0.03);
		return [
			[`calf${s}`, shin],
			[`foot${s}`, 1 - shin - toes],
			[`ball${s}`, toes]
		];
	};

/** The sling follows the chest above and the basket below. */
const weighStrap: Weigh = (_x, y) => {
	const low = 1 - ramp(y, 1.0, 1.15);
	return [
		['basket', low],
		['spine_03', 1 - low]
	];
};

/* ------------------------------------------------------------------ the figure */

export function hallakgungi(): Figure {
	const group = new THREE.Group();
	group.name = 'hallakgungi';
	const rig = buildRig();
	// where the collarbone lies as he stands, for aiming an arm from a body that has leaned
	const CLAV_L = rig.bones.clavicle_l.matrixWorld.clone();
	for (const b of EXTRA) rig.add(b.name, b.parent, b.at);
	const standing = rig.standing();
	group.add(rig.root);

	const brush = brushTexture();
	const paint = paintFace();
	const owned: { dispose(): void }[] = [brush, paint];
	const head = new THREE.Vector3(...HEAD_AT);
	const face = faceUniforms(paint, head);
	const eyes = { uEyeL: { value: new THREE.Vector3(...EYES.eye_l.at) }, uEyeR: { value: new THREE.Vector3(...EYES.eye_r.at) }, uEyeRadius: { value: EYES.eye_l.radius }, uShut: { value: new THREE.Vector2() }, uLid: { value: new THREE.Color(PALETTE.skin.shade) } };

	const cel = (tones: Tones, o: Partial<CelOpts> = {}) => celMaterial({ ...tones, brush, ...o });
	const skinLook: Partial<CelOpts> = {
		brushScale: 9,
		brushAmt: 0.04,
		edge: 0.02,
		soft: 0.4,
		turn: [0.1, -0.6, 0.9],
		hiAmt: 0.35,
		glow: '#ee8a62',
		glowAmt: 0.22,
		rim: '#ffe6c8',
		rimAmt: 0.45,
		crease: 0.75
	};
	const clothLook: Partial<CelOpts> = { uv: true, brushScale: [5.5, 3], brushAmt: 0.16, edge: 0.4, turn: [0.1, -0.5, 0.82], hiAmt: 0.5, crease: 0.9 };
	const mats = {
		face: cel(PALETTE.skin, { ...skinLook, extra: { uniforms: face, pars: FACE_PARS, albedo: FACE_ALBEDO } }),
		eye: cel(PALETTE.white, { brushAmt: 0, edge: 0.02, soft: 0.2, turn: [-0.2, -0.8, 2], hiAmt: 0, extra: { uniforms: eyes, pars: EYE_PARS, albedo: EYE_ALBEDO } }),
		teeth: cel(PALETTE.white, { brushAmt: 0, edge: 0.02, soft: 0.2, turn: [0.0, -0.6, 0.9], hiAmt: 0.2 }),
		// (it lies in the dark of the mouth: lit as brightly as the face it reads as a second lip)
		tongue: cel({ hi: '#8a3a3a', lit: '#7a3032', shade: '#572022', deep: '#381214' }, { brushAmt: 0, edge: 0.02, soft: 0.2, hiAmt: 0 }),
		lash: cel({ hi: '#2a1d16', lit: '#1d1410', shade: '#140d0a', deep: '#0c0806' }, { brushAmt: 0, edge: 0.02, soft: 0.1, side: THREE.DoubleSide, inner: 1 }),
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
		slate: cel(PALETTE.slate, { ...clothLook, brushScale: [6, 4], brushAmt: 0.14, turn: [0.1, -0.5, 0.8], hiAmt: 0.4, rim: '#9a948c', rimAmt: 0.35 }),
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
		slate: inkMaterial(INK.slate, 0.95),
		white: inkMaterial(INK.white, 0.7),
		cream: inkMaterial(INK.cream, 0.85),
		straw: inkMaterial(INK.straw, 0.9)
	};

	/** A skinned part and its outline. */
	const part = (name: string, g: THREE.BufferGeometry, mat: THREE.Material, ink: THREE.Material | null, skeleton = standing): THREE.SkinnedMesh => {
		const mesh = new THREE.SkinnedMesh(g, mat);
		mesh.name = name;
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		mesh.frustumCulled = false;
		mesh.bind(skeleton, new THREE.Matrix4());
		group.add(mesh);
		if (ink) {
			const line = new THREE.SkinnedMesh(g, ink);
			line.name = `${name}-ink`;
			line.frustumCulled = false;
			line.bind(skeleton, new THREE.Matrix4());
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

	const lockWeigh = hang('Head', [
		['lock1', HY - 0.005],
		['lock2', HY - 0.1],
		['lock3', HY - 0.2]
	]);
	const strandWeigh = (s: 'L' | 'R') =>
		hang('Head', [
			[`strand${s}1`, HY + 0.03],
			[`strand${s}2`, HY - 0.07]
		]);
	part(
		'hair',
		merge([
			carved(sculptHair(), all('Head'), HEAD_AT),
			hung(thinned(knotWisps()), all('Head'), HEAD_AT),
			hung(thinned(backLock(), 0.5), lockWeigh, HEAD_AT),
			hung(thinned(fringe(), 0.5), all('Head'), HEAD_AT),
			hung(thinned(templeStrands(1)), strandWeigh('L'), HEAD_AT),
			hung(thinned(templeStrands(-1)), strandWeigh('R'), HEAD_AT)
		]),
		mats.hair,
		inks.hair
	);
	part('band', merge([hung(headband(), all('Head'), HEAD_AT), hung(bandTails(), hang('Head', [['bandTail', HY + HEAD.band.back - 0.025]], 0.02), HEAD_AT)]), mats.band, inks.band);

	/* ---------------------------------------------------------------- dress */

	part('robe', merge([hung(robeBody(), weighRobe), hung(seopEdge(), weighRobe), hung(sleeve(1), weighSleeve('L')), hung(sleeve(-1), weighSleeve('R'))]), mats.robe, inks.robe);
	const weighBound =
		(i: number): Weigh =>
		() => [
			[i === 0 ? 'calf_r' : 'calf_l', 0.85],
			[i === 0 ? 'foot_r' : 'foot_l', 0.15]
		];
	const tailWeigh = (n: 'A' | 'B') =>
		hang('bow', [
			[`tail${n}1`, TAIL_Y[0]],
			[`tail${n}2`, TAIL_Y[1] + (n === 'A' ? 0 : 0.01)],
			[`tail${n}3`, TAIL_Y[2] + (n === 'A' ? 0 : 0.03)]
		]);
	part(
		'goreum',
		merge([
			hung(collarBand(), weighCollar),
			hung(sashKnot(), all('bow')),
			hung(sashLoop(), all('bow')),
			hung(sashTail(TAIL_B.x0, TAIL_B.x1, TAIL_B.end, 0.008, 2.6), tailWeigh('B')),
			hung(sashTail(TAIL_A.x0, TAIL_A.x1, TAIL_A.end, 0.015, 1.2), tailWeigh('A')),
			hung(daenim(0), weighBound(0)),
			hung(daenim(1), weighBound(1))
		]),
		mats.teal,
		inks.teal
	);
	part('collar', hung(collarWhite(), weighCollar), mats.white, inks.white);
	part('inner', hung(innerRobe(), all('spine_03')), mats.inner, inks.teal);
	part('cord', hung(waistCord(), weighRobe), mats.cord, inks.teal);
	const ELBOW_L = DRESS.armL[1][1];
	const weighInnerSleeve: Weigh = (_x, y) => {
		const upper = ramp(y, ELBOW_L - 0.035, ELBOW_L + 0.035);
		return [
			['upperarm_l', upper],
			['lowerarm_l', 1 - upper]
		];
	};
	part('linen', merge([hung(innerSleeve(), weighInnerSleeve), hung(rolledCuff(), all('upperarm_r'))]), mats.cream, inks.cream);
	part('baji', merge([hung(trouser(0), weighLeg(0)), hung(trouser(1), weighLeg(1))]), mats.slate, inks.slate);

	/* ---------------------------------------------------------------- limbs */

	// the arms and hands are the fitted body's own, bound in its T-pose; they arrive a moment after the rest
	const fitted = rig.fitted();
	let gone = false;
	void skinGeometry().then((g) => {
		if (!g) return;
		if (gone) g.dispose();
		else part('arms', g, mats.skin, inks.skin, fitted);
	});
	// so does the head: skin, eyes, teeth, tongue and lashes, every one carrying the face's expressions
	/** How much of each expression is on, in the order of `SHAPES`: every part of the head reads this one list. */
	const influences = SHAPES.map(() => 0);
	const asked = SHAPES.map(() => 0);
	void headGeometry().then((h) => {
		if (!h) return;
		if (gone) {
			for (const g of Object.values(h)) g.dispose();
			return;
		}
		const look = { skin: mats.face, eye: mats.eye, teeth: mats.teeth, tongue: mats.tongue, lash: mats.lash };
		for (const name of Object.keys(h) as (keyof typeof h)[]) {
			// MakeHuman's stand-in teeth are a plain block; until real ones are fitted the mouth opens on its own dark
			if (name === 'teeth') {
				h[name].dispose();
				continue;
			}
			const mesh = part(name === 'skin' ? 'head' : name, h[name], look[name], name === 'skin' ? inks.skin : null, fitted);
			if (name === 'skin') celSync(mesh);
			if (name === 'lash' || name === 'eye') mesh.castShadow = false;
		}
		group.traverse((o) => {
			const m = o as THREE.SkinnedMesh;
			if (m.isSkinnedMesh && m.geometry.morphAttributes.position) m.morphTargetInfluences = influences;
		});
	});
	part('socks', merge([carved(sculptSock(0), weighFoot(0, 0.1)), carved(sculptSock(1), weighFoot(1, 0.1))]), mats.sock, inks.cream);
	part('shoes', merge([carved(sculptShoe(0), weighFoot(0, 0.2)), carved(sculptShoe(1), weighFoot(1, 0.2))]), mats.shoe, inks.straw);

	/* ---------------------------------------------------------------- what he carries */

	part('straw', merge([hung(basket(), all('basket')), hung(strap(), weighStrap), hung(strapTuft(), all('spine_03'))]), mats.straw, inks.straw);
	part('leaves', hung(leaves(), all('basket')), mats.leaf, null);
	// the flowers of the Western Field, one of each, the same models the hall of flowers stands
	const bunch = flowerBunch(BASKET.radius * 0.85, 0.42);
	{
		const basketBone = rig.bones.basket;
		const up = new THREE.Vector3(...BASKET.up);
		// the foot of the bunch near the basket's floor, in the bone's frame (it is square to the figure)
		const foot = new THREE.Vector3(...BASKET.rim).addScaledVector(up, -BASKET.depth * 0.8);
		const at = basketBone.getWorldPosition(new THREE.Vector3());
		bunch.position.copy(foot).sub(at);
		bunch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
		basketBone.add(bunch);
		owned.push({ dispose: () => disposeFlowers(bunch) });
	}
	const stepFlowers = flowerStepper(bunch);
	const flowerAir: WindField = { dir: new THREE.Vector3(-0.86, 0, 0.3).normalize(), speed: 1.2, k: 0 };

	/* ---------------------------------------------------------------- life */

	rig.pose('stand');
	// The body, as what cloth and hair may not pass through: rounded rods that ride the bones. The
	// trunk is wider than it is deep, so it is rods laid across; the legs carry the trousers' fullness.
	const B = rig.bones;
	const J = (n: string) => JOINTS[n] as THREE.Vector3Tuple;
	const bar = (bone: string, half: number, y: number, z: number, r: number) => body(B[bone], [-half, y, z], r, B[bone], [half, y, z], r);
	const hips = bar('pelvis', 0.065, 0.88, -0.008, 0.1);
	const waist = bar('spine_02', 0.05, 1.06, 0, 0.092);
	const chest = bar('spine_03', 0.075, 1.2, -0.004, 0.1);
	const shoulders = bar('spine_03', 0.14, 1.265, -0.02, 0.052);
	const neck = body(B.neck_01, [0, 1.31, -0.03], 0.046, B.Head, [0, HY - 0.07, -0.02], 0.046);
	// (the skull and its hair: the hair stands about 1.5 cm off a cranium 6.8 cm in half width)
	const skullBall = body(B.Head, [0, HY + 0.02, -0.01], 0.086);
	const leg = (x: '_l' | '_r') => [body(B[`thigh${x}`], J(`thigh${x}`), 0.084, B[`calf${x}`], J(`calf${x}`), 0.094), body(B[`calf${x}`], J(`calf${x}`), 0.094, B[`foot${x}`], J(`foot${x}`), 0.052)];
	const arm = (x: '_l' | '_r') => [
		body(B[`upperarm${x}`], J(`upperarm${x}`), 0.044, B[`lowerarm${x}`], J(`lowerarm${x}`), 0.04),
		body(B[`lowerarm${x}`], J(`lowerarm${x}`), 0.04, B[`hand${x}`], J(`hand${x}`), 0.034),
		body(B[`hand${x}`], J(`hand${x}`), 0.036, B[`hand${x}`], J(`middle_01${x}`), 0.036)
	];
	const legL = leg('_l');
	const legR = leg('_r');
	const armL = arm('_l');
	const armR = arm('_r');
	const basketBall = body(B.basket, [BASKET.rim[0] - BASKET.up[0] * 0.05, BASKET.rim[1] - BASKET.up[1] * 0.05, BASKET.rim[2] - BASKET.up[2] * 0.05], BASKET.radius);
	for (const c of [...armL, ...armR, basketBall]) c.outer = true;
	const legs = [...legL, ...legR];
	const trunk = [hips, waist, chest];
	/** Which bodies each hanging thing keeps out of, and how much room it leaves: this is what makes the layers. */
	const KEEP: [RegExp, Body[], number][] = [
		[/^basket$/, [hips, waist, ...legR, armR[1], armR[2]], BASKET.radius],
		[/^skirt/, [...legs, armL[1], armL[2], armR[1], armR[2]], 0.03],
		[/^sleeveL$/, [...trunk, ...legL], 0.016],
		[/^sleeveR$/, [...trunk, ...legR, basketBall], 0.016],
		[/^(bow|tail)/, [...trunk, ...legs, basketBall], 0.014],
		[/^lock/, [skullBall, neck, shoulders, chest], 0.016],
		[/^strand/, [skullBall, neck, shoulders], 0.005],
		[/^bandTail$/, [skullBall, neck, shoulders], 0.008]
	];
	// the skirt as a sheet, for what hangs over it
	const skirtRing = new Ring(group);
	// the skirt first, then what lies over it or against it
	const order = (n: string) => (n.startsWith('skirt') ? 0 : 1);
	const specs = EXTRA.filter((b) => SWING[b.name])
		.sort((a, b) => order(a.name) - order(b.name))
		.map((b): LinkSpec => {
			const tip = TIPS[b.name];
			const [stiff, drag, weight, sail] = SWING[b.name];
			const keep = KEEP.find((k) => k[0].test(b.name));
			return {
				bone: rig.bones[b.name],
				tip: new THREE.Vector3(tip[0] - b.at[0], tip[1] - b.at[1], tip[2] - b.at[2]),
				stiff,
				drag,
				weight,
				sail,
				keepOut: keep?.[1],
				room: keep?.[2],
				outFrom: /^(skirt|tail)/.test(b.name) ? group : undefined,
				over: /^tail/.test(b.name) ? { ring: skirtRing, by: 0.012 } : b.name === 'basket' ? { ring: skirtRing, by: BASKET.radius } : undefined
			};
		});
	const seams: [THREE.Bone, THREE.Bone][] = [];
	for (let k = 0; k < SKIRT.columns; k++) for (let j = 0; j < SKIRT.rows.length - 1; j++) seams.push([B[skirtBone(k, j)], B[skirtBone(k + 1, j)]]);
	const springs = new Hangings(specs, seams);
	// the ring reads the same points the skirt's links move: the top of each column, then each bone's end
	const tops = Array.from({ length: SKIRT.columns }, (_, k) => new THREE.Vector3(...skirtAt(k, 0)));
	const placeTops = () => {
		for (let k = 0; k < SKIRT.columns; k++) tops[k].copy(B[skirtBone(k, 0)].position).applyMatrix4(B.pelvis.matrixWorld);
	};
	for (let k = 0; k < SKIRT.columns; k++) skirtRing.add([tops[k], ...springs.points(SKIRT.rows.slice(1).map((_, j) => B[skirtBone(k, j)]))]);
	placeTops();
	springs.lay([skirtRing]);

	const eye = new THREE.Vector3();
	const cam = new THREE.Vector3(0.4, 1.5, 3);
	const air = new THREE.Vector3();
	const stance: Stance = { lean: 0, nod: 0, reach: 0, reachAt: new THREE.Vector3(0.3, 1.2, 0.6) };
	// the arm as one line from the shoulder joint to the wrist, as it hangs
	const SHOULDER = new THREE.Vector3(...DRESS.armL[0]);
	const ARM_REST = new THREE.Vector3(...DRESS.armL[2]).sub(SHOULDER).normalize();
	const aim = new THREE.Vector3();
	const want = new THREE.Quaternion();
	const still = new THREE.Quaternion();
	const turned = new THREE.Euler();
	const inv = new THREE.Matrix4();
	// what he holds lies in the curl of the fingers, under the knuckles
	const grip = new THREE.Group();
	grip.position.set(DRESS.armL[3][0] - 0.016, DRESS.armL[3][1] - 0.012, DRESS.armL[3][2] + 0.012);
	rig.bones.hand_l.worldToLocal(grip.position);
	rig.bones.hand_l.add(grip);
	const gripWorld = new THREE.Quaternion();
	let lean = 0;
	let nod = 0;
	let reach = 0;
	let blinkAt = 2.2;
	let blink = 0;
	let yaw = 0.2;
	let pitch = 0;
	let settled = false;
	const gaze = new THREE.Vector2();

	const figure: Figure = {
		group,
		rig,
		alive: true,
		marks: { eyes: [0, HY, 0.09], chest: [0, 1.19, 0.1], flowers: BASKET.rim, top: HY + HEAD.knot[1] + 0.035 },
		stance,
		expressions: SHAPES,
		express(name, amount) {
			if (SHAPE_AT[name] === undefined) throw new Error(`no expression ${name}`);
			asked[SHAPE_AT[name]] = amount;
		},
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
			if (figure.alive) {
				// breathing, and the small shifts of someone standing easy: the weight a little to one side,
				// the shoulders answering the other way
				const breath = Math.sin(t * 1.25);
				const ease = 1 - Math.exp(-dt * 3.2);
				lean += (stance.lean - lean) * ease;
				nod += (stance.nod - nod) * ease;
				reach += (stance.reach - reach) * ease;
				rig.turn('spine_01', lean * 0.4, Math.sin(t * 0.23) * 0.012, 0.02 + Math.sin(t * 0.37 + 2) * 0.008);
				rig.turn('spine_02', lean * 0.3 + breath * 0.004, 0, -0.012);
				rig.turn('spine_03', breath * 0.01 - 0.008 + lean * 0.3, Math.sin(t * 0.29 + 1) * 0.018, -0.022 + Math.sin(t * 0.41) * 0.008);
				rig.turn('clavicle_l', 0, 0, breath * 0.012);
				rig.turn('clavicle_r', 0, 0, -breath * 0.012);
				rig.turn('upperarm_r', Math.sin(t * 0.5) * 0.02 - lean * 0.5, 0, Math.sin(t * 0.33 + 1) * 0.012);
				// the arms hang plumb from a body that leans, unless one is held out
				still.setFromEuler(turned.set(Math.sin(t * 0.47 + 2) * 0.018 - lean * 0.6, 0, Math.sin(t * 0.3) * 0.01));
				if (reach > 0.002) {
					// where the hand is wanted, as the collarbone sees it, carried back to how he stands
					rig.turnQ('upperarm_l', still);
					b.clavicle_l.updateWorldMatrix(true, false);
					inv.copy(group.matrixWorld).invert();
					aim.copy(stance.reachAt).applyMatrix4(inv);
					inv.copy(b.clavicle_l.matrixWorld).invert().premultiply(CLAV_L).multiply(group.matrixWorld);
					aim.applyMatrix4(inv).sub(SHOULDER).normalize();
					// a hand held out trembles a little: he is holding something up to be looked at
					aim.x += Math.sin(t * 1.7) * 0.012;
					aim.y += Math.sin(t * 2.3 + 1) * 0.01;
					want.setFromUnitVectors(ARM_REST, aim.normalize());
					rig.turnQ('upperarm_l', still.slerp(want, reach));
					// the elbow straightens as the arm goes out
					rig.turn('lowerarm_l', -0.1 * reach, 0, 0);
				} else {
					rig.turnQ('upperarm_l', still);
					rig.turn('lowerarm_l', Math.sin(t * 0.52 + 1.1) * 0.015, 0, 0);
				}
				rig.turn('lowerarm_r', Math.sin(t * 0.61 + 0.5) * 0.02, 0, 0);
				rig.turn('hand_r', Math.sin(t * 0.7 + 1.5) * 0.03, 0, 0);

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
				rig.turn('neck_01', pitch * 0.35 + nod * 0.4, yaw * 0.32 + Math.sin(t * 0.31) * 0.012, -0.012);
				rig.turn('Head', pitch * 0.65 + nod * 0.6 + Math.sin(t * 0.43 + 1.2) * 0.018 - 0.015, yaw * 0.68 + Math.sin(t * 0.31) * 0.035, -0.04 + Math.sin(t * 0.37 + 0.6) * 0.012);
			}
			rig.solve();

			rig.root.updateMatrixWorld(true);
			// whatever he holds stays upright in the world, whichever way the hand has turned
			if (grip.children.length) {
				b.hand_l.getWorldQuaternion(gripWorld);
				grip.quaternion.copy(gripWorld.invert());
				grip.updateMatrixWorld(true);
			}
			if (!settled) {
				springs.settle();
				settled = true;
			}
			// the air: a steady draught, gusts when the wind is on
			const gust = 0.5 + 0.5 * Math.sin(t * 0.9 + 1.3 * Math.sin(t * 0.37));
			const blow = 0.08 + wind * (0.25 + 0.3 * gust);
			// one direction always; only its strength swells
			air.set(-0.86, 0.05, 0.3).multiplyScalar(blow);
			placeTops();
			springs.update(dt, air, t);
			flowerAir.k = 0.15 + 0.85 * wind;
			stepFlowers(t, dt, flowerAir, false);

			// the eyes find the camera, within what a glance allows
			eye.copy(cam);
			b.face.worldToLocal(eye);
			// (the face bone sits at the neck's pivot, the eyes that far above it)
			const up = eye.y + HEAD.pivot[1];
			const dist = Math.max(0.2, Math.hypot(eye.x, up, eye.z));
			// (as angles: how far the eyes turn to his left, and up)
			const gx = THREE.MathUtils.clamp(Math.asin(eye.x / dist) * 0.8, -0.42, 0.42);
			const gy = THREE.MathUtils.clamp(Math.asin(up / dist) * 0.7, -0.2, 0.22);
			const ke = 1 - Math.exp(-dt * 6);
			gaze.x += (gx - gaze.x) * ke;
			gaze.y += (gy - gaze.y) * ke;
			rig.turn('eye_l', -gaze.y, gaze.x, 0);
			rig.turn('eye_r', -gaze.y, gaze.x, 0);
			b.eye_l.updateMatrixWorld(true);
			b.eye_r.updateMatrixWorld(true);

			// blinks: quick, uneven, now and then a double
			if (t > blinkAt) {
				blink = 0.0001;
				blinkAt = t + 2.2 + Math.random() * 3.6 - (Math.random() < 0.18 ? 2 : 0);
			}
			if (blink > 0) {
				blink += dt / 0.16;
				if (blink >= 1) blink = 0;
			}
			const shut = blink > 0 ? Math.sin(Math.min(1, blink) * Math.PI) : 0;
			// his own face under whatever is asked of it: a small closed smile, the lids when he blinks
			for (let i = 0; i < influences.length; i++) influences[i] = asked[i];
			influences[SHAPE_AT['mouth-corner-puller']] += 0.3;
			influences[SHAPE_AT['eye-left-closure']] = Math.min(1, influences[SHAPE_AT['eye-left-closure']] + shut) * SHUT;
			influences[SHAPE_AT['eye-right-closure']] = Math.min(1, influences[SHAPE_AT['eye-right-closure']] + shut) * SHUT;
			eyes.uShut.value.set(influences[SHAPE_AT['eye-left-closure']] / SHUT, influences[SHAPE_AT['eye-right-closure']] / SHUT);
		},
		inside: () => springs.worst(),
		dispose() {
			gone = true;
			for (const o of owned) o.dispose();
			rig.dispose();
		}
	};
	return figure;
}
