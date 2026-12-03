import * as THREE from 'three';
import type { Pose } from '../cast/moves';

/**
 * A horse anyone can ride. The small, sturdy horse of the chronicle's riders (`stage/build/people.ts`,
 * the Muyongchong hunters and the armoured riders of Anak No. 3): a big head on a thick neck, a deep
 * barrel, short clean legs. It stands, walks, trots and gallops by itself from a speed, the way an
 * `Actor` walks from one; it leaps, rears and stumbles when told; and it has a seat for a rider.
 *
 *   const horse = makeHorse({ coat: 'bay', tack: { cloth: '#8a1a16' } });
 *   scene.add(horse.root);                        // faces +z, hooves at the root's y
 *   horse.mount(actor, actor.sockets.off);        // sit an actor, reins to that hand
 *   each frame:  horse.update(dt, { speed });  actor.stance(horse.riderPose(pose));  actor.update(dt, {});
 *
 * Nothing here knows about any game: no lanes, no rules. Move `root` yourself.
 *
 * How it moves. Each leg is two bones and a hoof (shoulder and knee, or hip and hock), placed each
 * frame from where its hoof should be: on the ground and going back under the body while it carries
 * weight, lifted and brought forward while it swings. The four legs share one stride clock and
 * differ only in when they land, which is all a gait is: the walk lands them one at a time, the trot
 * in diagonal pairs, the gallop hind, hind, fore, fore and then all four off the ground, gathered.
 */

export type Gait = 'stand' | 'walk' | 'trot' | 'gallop';

/** A coat: the body's colour, the legs, mane and tail (the "points"), and any white. */
export type Coat = {
	body: string;
	/** Lower legs and muzzle; the body's colour if unset. */
	points?: string;
	mane?: string;
	/** A paler underside. */
	belly?: string;
	/** A dark line down the spine: the mark of a dun. */
	stripe?: boolean;
	/** A white stripe down the face. */
	blaze?: boolean;
	/** White socks: how many legs, counted fore left, fore right, hind left, hind right. */
	socks?: number;
	hoof?: string;
};

export const COATS = {
	/** Red-brown with black legs, mane and tail. */
	bay: { body: '#7a4326', points: '#17120f', mane: '#14100d', belly: '#8a5230' },
	/** Nearly black with a brown bloom: Jumong's. */
	darkBay: { body: '#3a2218', points: '#0f0c0a', mane: '#0c0a09', belly: '#4a2c1e', blaze: true, socks: 1 },
	chestnut: { body: '#9a5226', points: '#8a4520', mane: '#b06a34', belly: '#a85e2e', blaze: true, socks: 2 },
	/** Sand-yellow with a dark stripe down the back: the wild colour of the steppe horse. */
	dun: { body: '#b8955c', points: '#2a1f16', mane: '#241a12', belly: '#cdb07a', stripe: true },
	grey: { body: '#b9b6ae', points: '#6d6a66', mane: '#e4e1d8', belly: '#cfccc4' },
	white: { body: '#e9e5da', points: '#c9c4b8', mane: '#f4f1e8', belly: '#f1ede2', hoof: '#6a5a48' },
	black: { body: '#1b1715', points: '#0c0a09', mane: '#0a0908', belly: '#241e1b' },
	/** Gold with a pale mane. */
	palomino: { body: '#c99a52', points: '#b98a46', mane: '#efe2c0', belly: '#d8ad68', socks: 2, blaze: true }
} satisfies Record<string, Coat>;

export type CoatName = keyof typeof COATS;

/** What the horse wears. Leave `tack` null for a bare horse. */
export type Tack = {
	/** The saddle cloth. */
	cloth: string;
	/** The band along the cloth's edge. */
	trim?: string;
	leather?: string;
	/** A pad saddle, as riders sat before the rigid saddle (the default), or one with a high pommel and cantle. */
	saddle?: 'pad' | 'tree';
	/** Stirrups: none before the fourth century. */
	stirrups?: boolean;
};

export type HorseOpts = {
	coat?: CoatName | Coat;
	tack?: Tack | null;
	/** 1 is 1.34 m at the withers. */
	scale?: number;
	/** Varies the stride and the idle. */
	seed?: number;
};

export type HorseState = {
	/** Metres a second along the facing: the gait follows it. */
	speed?: number;
	/** 0..1 through a leap while the hooves are off the ground; leave unset on the ground. Move `root` up yourself. */
	jump?: number | null;
	/** -1..1 into a turn (positive to the horse's left): the body rolls and the head leads. */
	lean?: number;
	/** 0..1 up on the hind legs. */
	rear?: number;
	/** 0..1 through a stumble: the forehand goes down and comes back. */
	stumble?: number;
	/** -1..1 the neck carried lower or higher than the gait would. */
	head?: number;
	/** Hold the stride at this point, 0..1, instead of running the clock: for a still, or to keep two horses in step. */
	at?: number | null;
};

export type Horse = {
	root: THREE.Group;
	/** Height at the withers, in metres. */
	height: number;
	/** Where a rider sits: the top of the saddle, moving with the back. */
	seat: THREE.Group;
	readonly gait: Gait;
	/** Where in the stride the horse is, 0..1, and strides a second. */
	readonly phase: number;
	readonly stride: number;
	update(dt: number, s?: HorseState): void;
	/** Sit a rider: anything with a `root` standing on its own feet and a height (an `Actor`). `reins` is the hand that holds them. */
	mount(rider: { root: THREE.Object3D; height: number }, reins?: THREE.Object3D | null): void;
	dismount(): void;
	/** Give the reins to a hand, or (null) drop them on the neck: for a rider who needs both hands. */
	rein(hand: THREE.Object3D | null): void;
	/** How a rider sits this frame, as a pose for `actor.stance()`: legs round the barrel, the seat rising with the gait. Arms are left to the caller. */
	riderPose(out?: Pose): Pose;
	/** Called as each hoof comes down: 0 fore left, 1 fore right, 2 hind left, 3 hind right. For dust and sound. */
	onStep: ((leg: number) => void) | null;
	/** Where a hoof is, in the world. */
	hoof(leg: number, out?: THREE.Vector3): THREE.Vector3;
	/** Turn to ink: 0 is whole, 1 is gone. */
	ink(k: number): void;
	dispose(): void;
};

/* ------------------------------------------------------------------ measures (metres, standing) */

const WITHERS = 1.34;
/** The middle of the barrel: everything on the body is placed from here. */
const CY = 1.0;
/** The fetlock's height when the hoof is flat on the ground. */
const FET = 0.13;
const FORE = { x: 0.17, y: 0.0, z: 0.4, a: 0.58, b: 0.29, foot: 0.4, bend: 1, stiff: 1 };
const HIND = { x: 0.16, y: 0.02, z: -0.5, a: 0.525, b: 0.39, foot: -0.62, bend: -1, stiff: 0.5 };
const NECK = { y: 0.12, z: 0.5, len: 0.6 };
const SEAT = { y: 0.3, z: -0.03 };
/** The rider's hip joint above the soles, as a share of standing height (the walk figure's 0.94 of 1.72). */
const HIP = 0.94 / 1.72;

type GaitSpec = { off: [number, number, number, number]; duty: number; lift: number };
/** When each hoof lands, as a share of the stride: fore left, fore right, hind left, hind right. */
const GAITS: Record<Exclude<Gait, 'stand'>, GaitSpec> = {
	walk: { off: [0.25, 0.75, 0, 0.5], duty: 0.62, lift: 0.07 },
	trot: { off: [0.5, 0, 0, 0.5], duty: 0.42, lift: 0.13 },
	gallop: { off: [0.36, 0.48, 0, 0.1], duty: 0.24, lift: 0.3 }
};
const WALK_TO_TROT = 2.4;
const TROT_TO_GALLOP = 6;
/** The furthest a hoof travels under the body while it carries weight. */
const REACH = 1.02;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (k: number) => {
	const t = clamp(k, 0, 1);
	return t * t * (3 - 2 * t);
};
const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ shapes */

/** A closed skin through rings of points: each ring `segs` points round, joined to the next. The ends are closed with a fan. */
function skin(rings: number[][], segs: number, capStart = true, capEnd = true): THREE.BufferGeometry {
	const pos: number[] = [];
	const idx: number[] = [];
	for (const r of rings) pos.push(...r);
	for (let j = 0; j < rings.length - 1; j++) {
		for (let i = 0; i < segs; i++) {
			const a = j * segs + i;
			const b = j * segs + ((i + 1) % segs);
			idx.push(a, a + segs, b, b, a + segs, b + segs);
		}
	}
	const fan = (j: number, flip: boolean) => {
		const r = rings[j];
		let x = 0;
		let y = 0;
		let z = 0;
		for (let i = 0; i < segs; i++) {
			x += r[i * 3];
			y += r[i * 3 + 1];
			z += r[i * 3 + 2];
		}
		const c = pos.length / 3;
		pos.push(x / segs, y / segs, z / segs);
		for (let i = 0; i < segs; i++) {
			const a = j * segs + i;
			const b = j * segs + ((i + 1) % segs);
			if (flip) idx.push(c, b, a);
			else idx.push(c, a, b);
		}
	};
	if (capStart) fan(0, true);
	if (capEnd) fan(rings.length - 1, false);
	// face outward whichever way the rings were given: a closed skin with its faces out has a positive volume
	let vol = 0;
	for (let i = 0; i < idx.length; i += 3) {
		const a = idx[i] * 3;
		const b = idx[i + 1] * 3;
		const c = idx[i + 2] * 3;
		vol += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
	}
	if (vol < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}

/** [y, half-width (x), half-depth (z), z offset, x offset] */
type SecY = [number, number, number, number?, number?];
/** A limb: ovals stacked along y. */
function loftY(secs: SecY[], segs = 10, capStart = true, capEnd = true): THREE.BufferGeometry {
	return skin(
		secs.map(([y, rx, rz, oz = 0, ox = 0]) => {
			const ring: number[] = [];
			for (let i = 0; i < segs; i++) {
				const a = (i / segs) * TAU;
				ring.push(ox + Math.sin(a) * rx, y, oz + Math.cos(a) * rz);
			}
			return ring;
		}),
		segs,
		capStart,
		capEnd
	);
}

/** [z, middle height, half-height, half-width, how much the top is drawn in to a ridge] */
type SecZ = [number, number, number, number, number?];
/** A trunk: ovals stacked along z, a little narrower toward the spine as a horse is. */
function loftZ(secs: SecZ[], segs = 16, capStart = true, capEnd = true): THREE.BufferGeometry {
	return skin(
		secs.map(([z, cy, ry, rx, ridge = 0]) => {
			const ring: number[] = [];
			for (let i = 0; i < segs; i++) {
				const a = (i / segs) * TAU;
				const up = Math.max(0, Math.cos(a));
				ring.push(Math.sin(a) * rx * (1 - ridge * up * up), cy + Math.cos(a) * ry, z);
			}
			return ring;
		}),
		segs,
		capStart,
		capEnd
	);
}

/** Give every point a colour of its own. */
function paint(g: THREE.BufferGeometry, at: (x: number, y: number, z: number, out: THREE.Color) => void): THREE.BufferGeometry {
	const p = g.attributes.position;
	const c = new Float32Array(p.count * 3);
	const col = new THREE.Color();
	for (let i = 0; i < p.count; i++) {
		at(p.getX(i), p.getY(i), p.getZ(i), col);
		c[i * 3] = col.r;
		c[i * 3 + 1] = col.g;
		c[i * 3 + 2] = col.b;
	}
	g.setAttribute('color', new THREE.BufferAttribute(c, 3));
	return g;
}

const BARREL: SecZ[] = [
	[0.72, 1.01, 0.085, 0.07],
	[0.65, 1.015, 0.205, 0.16],
	[0.52, 1.03, 0.285, 0.225, 0.1],
	[0.34, 1.035, 0.305, 0.25, 0.28],
	[0.14, 0.995, 0.29, 0.278, 0.16],
	[-0.06, 0.99, 0.285, 0.292, 0.08],
	[-0.26, 1.015, 0.272, 0.288, 0.08],
	[-0.44, 1.058, 0.268, 0.278, 0.1],
	[-0.6, 1.06, 0.238, 0.25, 0.08],
	[-0.72, 1.025, 0.175, 0.18],
	[-0.79, 0.995, 0.07, 0.075]
];

/** The neck, from inside the chest to the poll: [along it, half-width, half-depth, set forward]. */
const NECK_SECS: SecY[] = [
	[-0.14, 0.15, 0.25, 0.03],
	[0.0, 0.14, 0.228, 0.02],
	[0.14, 0.12, 0.186, 0.0],
	[0.28, 0.105, 0.156, -0.012],
	[0.42, 0.092, 0.13, -0.012],
	[0.54, 0.082, 0.112, 0.0],
	[0.63, 0.066, 0.086, 0.012]
];

/** The neck at a point along it: its half-width, and where the crest (the top line the mane grows from) is. */
function crestAt(y: number): { rx: number; z: number } {
	let i = 0;
	while (i < NECK_SECS.length - 2 && y > NECK_SECS[i + 1][0]) i++;
	const a = NECK_SECS[i];
	const b = NECK_SECS[i + 1];
	const k = clamp((y - a[0]) / (b[0] - a[0]), 0, 1);
	return { rx: lerp(a[1], b[1], k), z: lerp((a[3] ?? 0) - a[2], (b[3] ?? 0) - b[2], k) };
}

/** The barrel's oval at a point along the body: its middle height, half-height and half-width. */
function barrelAt(z: number, out: { cy: number; ry: number; rx: number }): { cy: number; ry: number; rx: number } {
	let i = 0;
	while (i < BARREL.length - 2 && z < BARREL[i + 1][0]) i++;
	const a = BARREL[i];
	const b = BARREL[i + 1];
	const k = clamp((a[0] - z) / (a[0] - b[0]), 0, 1);
	out.cy = lerp(a[1], b[1], k);
	out.ry = lerp(a[2], b[2], k);
	out.rx = lerp(a[3], b[3], k);
	return out;
}

/** A band of cloth or leather lying on the barrel: from angle `a0` to `a1` round it (0 at the spine), between two points along it, standing `off` proud of the hide. */
function wrap(z0: number, z1: number, a0: number, a1: number, off: number, cols = 14, rows = 6): THREE.BufferGeometry {
	const pos: number[] = [];
	const idx: number[] = [];
	const sec = { cy: 0, ry: 0, rx: 0 };
	for (let j = 0; j <= rows; j++) {
		const z = lerp(z0, z1, j / rows);
		barrelAt(z, sec);
		for (let i = 0; i <= cols; i++) {
			const a = lerp(a0, a1, i / cols);
			pos.push(Math.sin(a) * (sec.rx + off), sec.cy + Math.cos(a) * (sec.ry + off) - CY, z);
			if (j < rows && i < cols) {
				const p = j * (cols + 1) + i;
				idx.push(p, p + 1, p + cols + 1, p + 1, p + cols + 2, p + cols + 1);
			}
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}

/**
 * A lock of the mane, hanging from its root: it leaves the crest sideways, rounds the neck (`out` is
 * how far out the neck's side is) and falls. `side` is which side it falls to; 0 hangs straight (a forelock).
 */
function lock(len: number, wide: number, out: number, side: number): THREE.BufferGeometry {
	const x = side * out;
	return loftY(
		[
			[0, 0.012, wide * 0.6, 0, 0],
			[-len * 0.08, 0.012, wide * 0.85, 0, x * 0.5],
			[-len * 0.2, 0.012, wide, 0, x * 0.8],
			[-len * 0.42, 0.011, wide, 0, x],
			[-len * 0.72, 0.009, wide * 0.72, 0, x],
			[-len, 0.004, wide * 0.14, 0, x * 0.96]
		],
		6
	);
}

/* ------------------------------------------------------------------ the horse */

type Leg = {
	spec: typeof FORE;
	side: number;
	shoulder: THREE.Group;
	knee: THREE.Group;
	hoof: THREE.Group;
	/** Where the fetlock is this frame, in the root's own space. */
	fz: number;
	fy: number;
	down: boolean;
};

const INK = new THREE.Color('#0b0a0e');

export function makeHorse(o: HorseOpts = {}): Horse {
	const coat: Coat = typeof o.coat === 'string' ? COATS[o.coat] : (o.coat ?? COATS.bay);
	const seed = o.seed ?? 1;
	const scale = o.scale ?? 1;
	const own: (THREE.Material | THREE.BufferGeometry)[] = [];
	const keep = <T extends THREE.Material | THREE.BufferGeometry>(x: T): T => {
		own.push(x);
		return x;
	};

	const cBody = new THREE.Color(coat.body);
	const cPoints = new THREE.Color(coat.points ?? coat.body);
	const cBelly = new THREE.Color(coat.belly ?? coat.body);
	const cWhite = new THREE.Color('#ece7dc');
	const cDark = cBody.clone().multiplyScalar(0.45);
	const hide = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }));
	const hair = keep(new THREE.MeshStandardMaterial({ color: coat.mane ?? coat.points ?? '#16110e', roughness: 0.55, side: THREE.DoubleSide }));
	const horn = keep(new THREE.MeshStandardMaterial({ color: coat.hoof ?? '#191512', roughness: 0.5 }));
	const eye = keep(new THREE.MeshStandardMaterial({ color: '#0a0706', roughness: 0.15 }));
	const faded: { mat: THREE.MeshStandardMaterial; color: THREE.Color }[] = [];
	for (const m of [hide, hair, horn, eye]) faded.push({ mat: m, color: m.color.clone() });

	const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, shadow = true): THREE.Mesh => {
		const x = new THREE.Mesh(keep(g), m);
		x.castShadow = shadow;
		x.receiveShadow = true;
		parent.add(x);
		return x;
	};
	const group = (parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Group => {
		const g = new THREE.Group();
		g.position.set(x, y, z);
		parent.add(g);
		return g;
	};

	const root = new THREE.Group();
	root.name = 'horse';
	root.scale.setScalar(scale);
	/** The trunk: it rises, falls, pitches and rolls with the stride, and everything hangs on it. */
	const body = group(root, 0, CY, 0);

	/* ---------------------------------------------------------- trunk */

	const barrel = loftZ(BARREL, 18).translate(0, -CY, 0);
	paint(barrel, (x, y, _z, c) => {
		// paler under the belly, darker along the top, a dun's stripe down the spine
		const under = smooth((-y - 0.08) / 0.2);
		c.copy(cBody).lerp(cBelly, under * 0.8);
		if (coat.stripe && Math.abs(x) < 0.035 && y > 0.18) c.lerp(cPoints, 0.75);
	});
	mesh(barrel, hide, body);

	/* ---------------------------------------------------------- neck and head */

	const neck = group(body, 0, NECK.y, NECK.z);
	const neckGeo = loftY(NECK_SECS, 12);
	paint(neckGeo, (_x, _y, _z, c) => c.copy(cBody));
	mesh(neckGeo, hide, neck);

	const head = group(neck, 0, NECK.len, 0.02);
	const headGeo = loftZ(
		[
			[-0.075, -0.035, 0.08, 0.058],
			[-0.02, -0.045, 0.125, 0.086],
			[0.07, -0.05, 0.14, 0.098, 0.12],
			[0.17, -0.046, 0.118, 0.092, 0.2],
			[0.27, -0.046, 0.093, 0.074, 0.2],
			[0.37, -0.05, 0.075, 0.06, 0.1],
			[0.45, -0.055, 0.071, 0.063],
			[0.51, -0.06, 0.048, 0.046]
		],
		12
	);
	paint(headGeo, (x, y, z, c) => {
		c.copy(cBody).lerp(cPoints, smooth((z - 0.3) / 0.16) * 0.85);
		if (coat.blaze && Math.abs(x) < 0.026 + z * 0.02 && y > -0.02 && z > 0.02 && z < 0.44) c.copy(cWhite);
	});
	mesh(headGeo, hide, head);
	for (const s of [-1, 1]) {
		mesh(new THREE.SphereGeometry(0.02, 10, 8).translate(s * 0.083, 0.0, 0.15), eye, head, false);
		mesh(new THREE.SphereGeometry(0.014, 8, 6).scale(0.6, 0.8, 1).translate(s * 0.036, -0.03, 0.49), eye, head, false);
	}
	const earGeo = keep(paint(new THREE.ConeGeometry(0.034, 0.12, 6).scale(1, 1, 0.55).translate(0, 0.06, 0), (_x, y, _z, c) => c.copy(cBody).lerp(cDark, smooth(y / 0.12))));
	const ears = [-1, 1].map((s) => {
		const e = group(head, s * 0.05, 0.075, -0.015);
		e.rotation.z = -s * 0.28;
		const m = new THREE.Mesh(earGeo, hide);
		m.castShadow = true;
		e.add(m);
		return e;
	});

	// the mane: locks along the crest falling to either side, thick as a steppe horse's is, and one between the ears
	const MANE = 13;
	const lockGeo = [keep(lock(0.3, 0.052, 0.1, 1)), keep(lock(0.3, 0.052, 0.1, -1))];
	const mane: THREE.Group[] = [];
	for (let i = 0; i < MANE; i++) {
		const y = lerp(0.03, 0.6, i / (MANE - 1));
		const at = crestAt(y);
		const g = group(neck, 0, y, at.z + 0.012);
		const m = new THREE.Mesh(lockGeo[i % 2], hair);
		m.castShadow = true;
		// let out to the neck's width here, and no two locks the same length
		m.scale.set((at.rx + 0.014) / 0.1, 0.78 + 0.34 * Math.sin(i * 1.7 + seed) ** 2, 1);
		g.add(m);
		mane.push(g);
	}
	const forelock = group(head, 0, 0.078, 0.01);
	{
		const m = new THREE.Mesh(keep(lock(0.2, 0.034, 0, 0)), hair);
		m.rotation.y = Math.PI / 2;
		forelock.add(m);
	}

	/* ---------------------------------------------------------- legs */

	const legs: Leg[] = [];
	const makeLeg = (spec: typeof FORE, side: number, index: number): Leg => {
		const fore = spec === FORE;
		const sock = (coat.socks ?? 0) > index;
		const shoulder = group(body, side * spec.x, spec.y, spec.z);
		// shoulder and forearm down to the knee; or the thigh, with the stifle forward of it, down to the hock
		const upper = fore
			? loftY(
					[
						[0.08, 0.085, 0.14, 0.0, -side * 0.03],
						[-0.1, 0.092, 0.135, 0.012, -side * 0.02],
						[-0.25, 0.082, 0.116, 0.014, -side * 0.005],
						[-0.36, 0.064, 0.086, 0.008],
						[-0.47, 0.048, 0.057, 0.002],
						[-0.535, 0.045, 0.05],
						[-0.585, 0.05, 0.056],
						[-0.625, 0.041, 0.046]
					],
					10
				)
			: loftY(
					[
						[0.14, 0.09, 0.14, 0.01, 0],
						[0.02, 0.118, 0.2, 0.03, side * 0.028],
						[-0.12, 0.116, 0.196, 0.06, side * 0.03],
						[-0.24, 0.092, 0.14, 0.066, side * 0.016],
						[-0.34, 0.066, 0.094, 0.04, side * 0.004],
						[-0.43, 0.05, 0.066, 0.012],
						[-0.5, 0.047, 0.06, -0.004],
						[-0.54, 0.051, 0.065, -0.01],
						[-0.585, 0.041, 0.048, 0.0]
					],
					10
				);
		// the coat darkens to the points above the knee or hock
		paint(upper, (_x, y, _z, c) => c.copy(cBody).lerp(cPoints, smooth((-spec.a * 0.7 - y) / (spec.a * 0.2))));
		mesh(upper, hide, shoulder);
		const knee = group(shoulder, 0, -spec.a, 0);
		const cannon = loftY(
			[
				[0.03, 0.042, 0.048],
				[-0.05, 0.034, 0.04],
				[-spec.b + 0.06, 0.032, 0.038],
				[-spec.b, 0.042, 0.047],
				[-spec.b - 0.03, 0.032, 0.036]
			],
			8
		);
		paint(cannon, (_x, y, _z, c) => c.copy(sock && y < -spec.b * 0.35 ? cWhite : cPoints));
		mesh(cannon, hide, knee);
		const hoof = group(knee, 0, -spec.b, 0);
		const pastern = loftY(
			[
				[0.01, 0.032, 0.036, 0.0],
				[-0.05, 0.033, 0.037, 0.028],
				[-0.085, 0.04, 0.044, 0.045]
			],
			8
		);
		paint(pastern, (_x, _y, _z, c) => c.copy(sock ? cWhite : cPoints));
		mesh(pastern, hide, hoof);
		mesh(
			loftY(
				[
					[-0.068, 0.043, 0.049, 0.046],
					[-FET, 0.057, 0.068, 0.06]
				],
				8
			),
			horn,
			hoof
		);
		return { spec, side, shoulder, knee, hoof, fz: spec.foot, fy: FET, down: true };
	};
	legs.push(makeLeg(FORE, 1, 0), makeLeg(FORE, -1, 1), makeLeg(HIND, 1, 2), makeLeg(HIND, -1, 3));

	/* ---------------------------------------------------------- tail */

	const tail: THREE.Group[] = [];
	{
		let parent: THREE.Object3D = body;
		const lens = [0.14, 0.2, 0.22, 0.22, 0.2];
		// half-widths where the links meet, so the hair runs on from one to the next
		const wide = [0.04, 0.066, 0.092, 0.098, 0.078, 0.01];
		for (let i = 0; i < lens.length; i++) {
			const g: THREE.Group = group(parent, 0, i === 0 ? 0.2 : -lens[i - 1], i === 0 ? -0.75 : 0);
			const a = wide[i];
			const b = wide[i + 1];
			const m = new THREE.Mesh(
				keep(
					loftY(
						[
							[0.03, a * 0.96, a * 0.7],
							[0, a, a * 0.72],
							[-lens[i] * 0.5, (a + b) * 0.52, (a + b) * 0.37],
							[-lens[i], b, b * 0.72],
							[-lens[i] - 0.03, b * 0.9, b * 0.6]
						],
						8
					)
				),
				hair
			);
			m.castShadow = true;
			g.add(m);
			tail.push(g);
			parent = g;
		}
	}

	/* ---------------------------------------------------------- what it wears */

	const seat = group(body, 0, SEAT.y, SEAT.z);
	const bit = [group(head, 0.062, -0.085, 0.4), group(head, -0.062, -0.085, 0.4)];
	let reins: THREE.Mesh | null = null;
	let reinPos: Float32Array | null = null;
	const REIN_PTS = 6;
	if (o.tack) {
		const t = o.tack;
		const leather = keep(new THREE.MeshStandardMaterial({ color: t.leather ?? '#2e1c12', roughness: 0.7, side: THREE.DoubleSide }));
		const clothMat = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
		const metal = keep(new THREE.MeshStandardMaterial({ color: '#c9a44a', roughness: 0.35, metalness: 0.9 }));
		for (const m of [leather, clothMat, metal]) faded.push({ mat: m, color: m.color.clone() });
		const cCloth = new THREE.Color(t.cloth);
		const cTrim = new THREE.Color(t.trim ?? '#d9b45a');
		// the saddle cloth, with a band of trim along its edges
		const cloth = wrap(0.3, -0.36, -1.72, 1.72, 0.014, 18, 8);
		paint(cloth, (x, y, z, c) => {
			const edge = z > 0.25 || z < -0.31 || (Math.abs(x) > 0.2 && y < -0.045);
			c.copy(edge ? cTrim : cCloth);
		});
		mesh(cloth, clothMat, body);
		// girth, breast strap and crupper
		mesh(wrap(0.21, 0.15, -Math.PI, Math.PI, 0.02, 24, 1), leather, body, false);
		const strap = (points: [number, number, number][], wide: number) => {
			const pos: number[] = [];
			const idx: number[] = [];
			points.forEach(([x, y, z], i) => {
				pos.push(x, y + wide / 2, z, x, y - wide / 2, z);
				if (i < points.length - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
			});
			const g = new THREE.BufferGeometry();
			g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
			g.setIndex(idx);
			g.computeVertexNormals();
			return g;
		};
		const sec = { cy: 0, ry: 0, rx: 0 };
		const round = (y: number, from: number, to: number, n: number, sign: number): [number, number, number][] => {
			const out: [number, number, number][] = [];
			for (let i = 0; i <= n; i++) {
				const z = lerp(from, to, i / n);
				barrelAt(z, sec);
				const k = clamp((y + CY - sec.cy) / sec.ry, -0.98, 0.98);
				out.push([sign * (sec.rx * Math.sqrt(1 - k * k) + 0.016), y, z]);
			}
			return out;
		};
		for (const s of [-1, 1]) {
			// round the chest from the saddle, and back round the quarters under the tail
			mesh(strap([...round(0.06, 0.26, 0.7, 9, s), [0, 0.06, 0.735]], 0.035), leather, body, false);
			mesh(strap([...round(0.1, -0.34, -0.76, 9, s), [0, 0.1, -0.8]], 0.03), leather, body, false);
			for (const z of [0.42, 0.6]) {
				barrelAt(z, sec);
				const k = clamp((0.06 + CY - sec.cy) / sec.ry, -0.98, 0.98);
				mesh(new THREE.SphereGeometry(0.02, 8, 6).scale(0.5, 1, 1).translate(s * (sec.rx * Math.sqrt(1 - k * k) + 0.022), 0.06, z), metal, body, false);
			}
		}
		// the saddle: two soft rolls on a pad, or a rigid tree with a high pommel and cantle
		const arch = t.saddle === 'tree' ? 0.12 : 0.045;
		barrelAt(SEAT.z, sec);
		const top = sec.cy + sec.ry - CY;
		const pad = loftZ(
			[
				[0.24, top + 0.02, 0.03, 0.1],
				[0.2, top + 0.03 + arch * 0.5, 0.035 + arch * 0.5, 0.17],
				[0.1, top + 0.03, 0.03, 0.21],
				[-0.04, top + 0.025, 0.028, 0.215],
				[-0.18, top + 0.035, 0.03, 0.21],
				[-0.27, top + 0.04 + arch * 0.55, 0.035 + arch * 0.55, 0.18],
				[-0.31, top + 0.03, 0.03, 0.11]
			],
			12
		);
		mesh(pad, leather, body);
		if (t.stirrups) {
			for (const s of [-1, 1]) {
				mesh(new THREE.BoxGeometry(0.012, 0.44, 0.03).translate(s * 0.3, top - 0.2, 0.06), leather, body, false);
				mesh(new THREE.TorusGeometry(0.055, 0.009, 6, 14).rotateY(Math.PI / 2).translate(s * 0.31, top - 0.46, 0.06), metal, body, false);
			}
		}
		// the bridle: noseband, browband, cheek straps, and a ring at each corner of the mouth
		mesh(new THREE.TorusGeometry(0.073, 0.008, 5, 16).scale(0.86, 1.1, 1).translate(0, -0.052, 0.36), leather, head, false);
		mesh(new THREE.TorusGeometry(0.1, 0.007, 5, 16, Math.PI).translate(0, -0.03, 0.035), leather, head, false);
		for (const s of [-1, 1]) {
			const cheek = new THREE.Mesh(keep(new THREE.BoxGeometry(0.006, 0.02, 0.36)), leather);
			cheek.position.set(s * 0.086, -0.06, 0.21);
			cheek.rotation.x = 0.1;
			cheek.rotation.y = -s * 0.1;
			head.add(cheek);
			mesh(new THREE.TorusGeometry(0.022, 0.005, 5, 12).rotateY(Math.PI / 2).translate(s * 0.066, -0.085, 0.4), metal, head, false);
		}
		// the reins: one line a side from the bit to the rider's hand, drawn fresh each frame
		reinPos = new Float32Array(2 * REIN_PTS * 3 * 3);
		const rg = keep(new THREE.BufferGeometry());
		rg.setAttribute('position', new THREE.BufferAttribute(reinPos, 3));
		const ri: number[] = [];
		for (let s = 0; s < 2; s++) {
			for (let i = 0; i < REIN_PTS - 1; i++) {
				for (let k = 0; k < 3; k++) {
					const a = (s * REIN_PTS + i) * 3 + k;
					const b = (s * REIN_PTS + i) * 3 + ((k + 1) % 3);
					ri.push(a, a + 3, b, b, a + 3, b + 3);
				}
			}
		}
		rg.setIndex(ri);
		reins = new THREE.Mesh(rg, leather);
		reins.frustumCulled = false;
		root.add(reins);
	}

	/* ---------------------------------------------------------- the stride */

	let gait: Gait = 'stand';
	let phase = (seed * 0.37) % 1;
	let freq = 0;
	let moving = 0;
	let breath = seed * 2.1;
	const off = [...GAITS.walk.off];
	let duty = GAITS.walk.duty;
	let lift = GAITS.walk.lift;
	let gallop = 0;
	let trot = 0;
	let jumpW = 0;
	let jumpK = 0;
	let pitch = 0;
	let bob = 0;
	let roll = 0;
	let neckAt = 0.7;
	let headAt = 0.95;
	let earAt = 0.2;
	let stream = 0;
	let swish = 0;
	let rider: { root: THREE.Object3D; height: number } | null = null;
	let reinHand: THREE.Object3D | null = null;
	let stride = 0;
	const ik = { u: 0, j: 0 };
	const v1 = new THREE.Vector3();
	const v2 = new THREE.Vector3();
	const v3 = new THREE.Vector3();
	const inv = new THREE.Matrix4();

	/** Two bones in the plane the horse runs in: the pivot at the origin, the target at (ty, tz). `bend` 1 folds the joint forward (a knee), -1 back (a hock). */
	const solve = (a: number, b: number, ty: number, tz: number, bend: number) => {
		const r = clamp(Math.hypot(ty, tz), Math.abs(a - b) + 0.03, a + b - 0.0015);
		const dir = Math.atan2(-tz, -ty);
		const A = Math.acos(clamp((a * a + r * r - b * b) / (2 * a * r), -1, 1));
		const K = Math.acos(clamp((a * a + b * b - r * r) / (2 * a * b), -1, 1));
		ik.u = dir - bend * A;
		ik.j = bend * (Math.PI - K);
	};

	/** Turn a lap of the stride clock the short way round. */
	const toward = (cur: number, want: number, k: number) => {
		let d = want - cur;
		d -= Math.round(d);
		return (cur + d * k + 1) % 1;
	};

	const horse: Horse = {
		root,
		height: WITHERS * scale,
		seat,
		get gait() {
			return gait;
		},
		get phase() {
			return phase;
		},
		get stride() {
			return freq;
		},
		onStep: null,
		update(dt, s = {}) {
			const speed = Math.abs(s.speed ?? 0) / scale;
			breath += dt;
			const want: Gait = speed < 0.12 ? 'stand' : speed < WALK_TO_TROT ? 'walk' : speed < TROT_TO_GALLOP ? 'trot' : 'gallop';
			// a little give at the thresholds, so a horse held at one does not flicker between gaits
			if (want !== gait) {
				const edge = gait === 'walk' && want === 'trot' ? WALK_TO_TROT + 0.2 : gait === 'trot' && want === 'walk' ? WALK_TO_TROT - 0.2 : gait === 'trot' && want === 'gallop' ? TROT_TO_GALLOP + 0.4 : gait === 'gallop' && want === 'trot' ? TROT_TO_GALLOP - 0.5 : -1;
				if (edge < 0 || (want === 'gallop' || (want === 'trot' && gait === 'walk') ? speed > edge : speed < edge) || want === 'stand' || gait === 'stand') gait = want;
			}
			const g = GAITS[gait === 'stand' ? 'walk' : gait];
			const ease = Math.min(1, dt * 7);
			for (let i = 0; i < 4; i++) off[i] = toward(off[i], g.off[i], ease);
			lift = lerp(lift, g.lift, ease);
			gallop = lerp(gallop, gait === 'gallop' ? 1 : 0, Math.min(1, dt * 5));
			trot = lerp(trot, gait === 'trot' ? 1 : 0, Math.min(1, dt * 5));
			moving = lerp(moving, gait === 'stand' ? 0 : 1, Math.min(1, dt * 8));

			// strides a second, and how far a hoof travels under the body while it carries
			const f = gait === 'stand' ? 0 : gait === 'walk' ? 0.55 + 0.32 * speed : gait === 'trot' ? 1.08 + 0.11 * speed : Math.min(2.9, 1.75 + 0.052 * speed);
			freq = lerp(freq, f, Math.min(1, dt * 6));
			phase = s.at != null ? ((s.at % 1) + 1) % 1 : (phase + freq * dt) % 1;
			const dutyWant = freq > 0.01 && speed > 0.01 ? Math.min(g.duty, (REACH * freq) / speed) : g.duty;
			duty = lerp(duty, dutyWant, ease);
			stride = freq > 0.01 ? Math.min(REACH, (speed * duty) / freq) : 0;

			/* ---- the trunk: it rocks at the gallop, bounces at the trot, and barely stirs at the walk */
			const jumping = s.jump != null;
			jumpW = lerp(jumpW, jumping ? 1 : 0, Math.min(1, dt * (jumping ? 22 : 11)));
			if (jumping) jumpK = clamp(s.jump!, 0, 1);
			const rear = clamp(s.rear ?? 0, 0, 1);
			const trip = Math.sin(clamp(s.stumble ?? 0, 0, 1) * Math.PI);
			const a2 = phase * TAU;
			let wantPitch = gallop * 0.07 * Math.sin(a2 - 1.9) * moving;
			let wantBob = gallop * (-0.045 + 0.04 * Math.sin(a2 - 3.45)) + trot * (-0.02 + 0.028 * Math.abs(Math.sin(a2))) + (1 - gallop - trot) * moving * 0.008 * Math.cos(a2 * 2);
			wantBob *= moving;
			// off the ground: up at the forehand leaving, level over the top, down at the forehand to land
			wantPitch = lerp(wantPitch, -0.3 * Math.cos(jumpK * Math.PI) - 0.04, jumpW);
			wantBob = lerp(wantBob, 0.02, jumpW);
			wantPitch += trip * 0.3 - rear * 0.82;
			wantBob += -trip * 0.1 - rear * 0.06;
			pitch = lerp(pitch, wantPitch, Math.min(1, dt * 16));
			bob = lerp(bob, wantBob, Math.min(1, dt * 16));
			roll = lerp(roll, clamp(s.lean ?? 0, -1, 1) * 0.16, Math.min(1, dt * 9));
			body.rotation.set(pitch, 0, roll);
			const cp = Math.cos(pitch);
			const sp = Math.sin(pitch);
			// a rearing horse turns about its hips, not its middle
			const hy = HIND.y;
			const hz = HIND.z;
			const ry = rear > 0 ? hy - (hy * cp - hz * sp) : 0;
			const rz = rear > 0 ? hz - (hy * sp + hz * cp) : 0;
			body.position.set(-roll * 0.25, CY + bob + ry, rz);

			/* ---- the legs */
			for (let i = 0; i < 4; i++) {
				const L = legs[i];
				const sp0 = L.spec;
				const fore = i < 2;
				const p = (phase - off[i] + 1) % 1;
				const carrying = p < duty;
				// on the ground, going back under the body; or lifted and coming forward
				let tz: number;
				let ty: number;
				let fold = 0;
				let stance = 0;
				if (carrying) {
					const k = p / duty;
					tz = sp0.foot + stride * (0.5 - k);
					ty = FET;
					stance = 1;
					// the heel comes down first and the toe leaves last
					fold = (k > 0.75 ? (k - 0.75) * 4 * 0.45 : k < 0.12 ? -(0.12 - k) * 8 * 0.18 : 0) * Math.min(1, stride * 2.5);
				} else {
					const k = (p - duty) / (1 - duty);
					tz = sp0.foot + stride * (-0.5 + smooth(k));
					const arc = Math.sin(Math.PI * Math.pow(k, fore ? 0.8 : 0.95));
					ty = FET + lift * arc * (fore ? 1 : 0.75) * Math.min(1, 0.35 + stride * 1.4);
					fold = arc * (0.7 + gallop * 0.75);
				}
				// standing still the hooves go home
				tz = lerp(sp0.foot, tz, moving);
				ty = lerp(FET, ty, moving);
				fold *= moving;
				if (!carrying) stance = 1 - moving;
				// the pivot: where the body has carried the shoulder or hip to
				const py0 = body.position.y + sp0.y * cp - sp0.z * sp;
				const pz0 = body.position.z + sp0.y * sp + sp0.z * cp;
				if (jumpW > 0.001) {
					// off the ground: forelegs folded tight under the chest, then reaching for the landing; hind legs thrust back, then gathered
					const k = jumpK;
					let jz: number;
					let jy: number;
					if (fore) {
						const reachOut = smooth((k - 0.62) / 0.38);
						jz = pz0 + lerp(0.16, 0.36, reachOut) - (1 - smooth(k / 0.14)) * 0.1;
						jy = py0 - lerp(0.46, 0.86, reachOut) - (1 - smooth(k / 0.12)) * 0.3;
					} else {
						const push = 1 - smooth(k / 0.3);
						const land = smooth((k - 0.72) / 0.28);
						jz = pz0 + lerp(lerp(-0.02, -0.4, push), 0.2, land);
						jy = py0 - lerp(lerp(0.55, 0.9, push), 0.8, land);
					}
					tz = lerp(tz, jz, jumpW);
					ty = lerp(ty, jy, jumpW);
					fold = lerp(fold, fore ? 1.1 * (1 - smooth((k - 0.7) / 0.3)) : 0.9 * Math.sin(k * Math.PI), jumpW);
					stance *= 1 - jumpW;
				}
				if (rear > 0 && fore) {
					// up on the hind legs: the forelegs paw the air
					const paw = Math.sin(breath * 7 + i * Math.PI);
					tz = lerp(tz, pz0 + 0.3 + 0.1 * paw, rear);
					ty = lerp(ty, py0 - 0.5 + 0.1 * Math.cos(breath * 7 + i * Math.PI), rear);
					fold = lerp(fold, 0.9, rear);
					stance *= 1 - rear;
				}
				// the shoulder slides along the ribs with the leg, and gives under the weight so a carrying leg stays straight
				const slideZ = clamp((tz - pz0) * 0.27, -0.13, 0.13);
				const R = sp0.a + sp0.b;
				const dz = tz - (pz0 + slideZ);
				const h = py0 - ty;
				const slideY = clamp(Math.sqrt(Math.max(0, R * R - dz * dz)) - h, -0.04, 0.1) * stance * sp0.stiff;
				L.shoulder.position.set(L.side * sp0.x, sp0.y + slideY * cp + slideZ * sp, sp0.z + slideZ * cp - slideY * sp);
				solve(sp0.a, sp0.b, ty - (py0 + slideY), dz, sp0.bend);
				L.shoulder.rotation.x = ik.u - pitch;
				L.knee.rotation.x = ik.j;
				// the hoof lies flat while it carries, and folds back as it lifts
				L.hoof.rotation.x = -(ik.u + ik.j) * (stance > 0.5 ? 1 : 0.35) + fold;
				// stand a little square: hooves out under the corners
				L.shoulder.rotation.z = L.side * (0.02 + (1 - moving) * 0.015);
				const down = carrying && moving > 0.5 && jumpW < 0.5 && !(rear > 0.3 && fore);
				if (down && !L.down && horse.onStep) horse.onStep(i);
				L.down = down;
				L.fz = tz;
				L.fy = ty;
			}

			/* ---- neck, head and ears */
			const nod = (1 - gallop - trot) * moving * 0.07 * Math.cos(a2 * 2 + 0.6) + gallop * 0.085 * Math.sin(a2 - 1.7);
			const carry = clamp(s.head ?? 0, -1, 1);
			const wantNeck = lerp(lerp(0.7, 0.84, moving), 0.97, gallop) - trot * 0.08 + nod - carry * 0.3 + trip * 0.55 - rear * 0.25 + lerp(0, 0.1 * Math.cos(jumpK * Math.PI) + 0.12, jumpW) + Math.sin(breath * 0.31 + seed) * 0.03 * (1 - moving);
			const wantHead = lerp(lerp(0.95, 0.86, moving), 0.56, gallop) + trot * 0.08 - nod * 0.5 + trip * 0.3 + rear * 0.3;
			neckAt = lerp(neckAt, wantNeck, Math.min(1, dt * 10));
			headAt = lerp(headAt, wantHead, Math.min(1, dt * 10));
			neck.rotation.set(neckAt - pitch * 0.55, roll * 1.6, 0);
			head.rotation.set(headAt - neck.rotation.x - pitch, roll * 1.2, 0);
			// ears forward and listening at rest, laid back in a hard gallop, and flicking now and then
			const flick = Math.max(0, Math.sin(breath * 1.7 + seed * 3) - 0.9) * 6 * (1 - gallop);
			earAt = lerp(earAt, lerp(0.25, -0.75, gallop) - trip * 0.4 - rear * 0.5, Math.min(1, dt * 6));
			ears[0].rotation.x = earAt - flick;
			ears[1].rotation.x = earAt - Math.max(0, Math.sin(breath * 1.3 + seed) - 0.9) * 6 * (1 - gallop);

			/* ---- mane and tail: they hang at rest and stream with the speed */
			stream = lerp(stream, clamp(speed / 11, 0, 1), Math.min(1, dt * 4));
			const air = stream * (0.75 + 0.25 * Math.sin(breath * 9));
			for (let i = 0; i < mane.length; i++) {
				const m = mane[i];
				const wave = Math.sin(breath * (9 + gallop * 6) - i * 0.9) * (0.02 + stream * 0.2) + Math.sin(a2 - i * 0.5) * 0.14 * gallop;
				// straight down whatever the neck is doing, then back and up with the wind
				m.rotation.x = -neck.rotation.x - pitch + air * (1.1 + 0.25 * Math.sin(i * 2.3)) + wave;
				m.rotation.z = (i % 2 ? 1 : -1) * stream * (0.12 + 0.1 * Math.sin(breath * 7 - i));
			}
			forelock.rotation.x = -headAt + stream * 1.9 + Math.sin(breath * 11) * 0.12 * stream;
			swish = lerp(swish, Math.max(0, Math.sin(breath * 0.9 + seed * 5) - 0.7) * 3.3 * (1 - stream), Math.min(1, dt * 5));
			for (let i = 0; i < tail.length; i++) {
				const t = tail[i];
				const rest = [0.62, -0.38, -0.15, -0.06, -0.03][i];
				const fly = [1.18, 0.12, -0.1, -0.2, -0.2][i];
				const wave = Math.sin(breath * (5 + stream * 9) - i * 1.1) * (0.02 + stream * 0.17) * (i ? 1 : 0.4) + Math.sin(a2 - i * 0.7) * 0.1 * gallop;
				t.rotation.x = lerp(rest, fly, stream) + wave - (i === 0 ? pitch : 0) + (i === 0 ? rear * 0.5 : 0);
				t.rotation.z = Math.sin(breath * 3.3 - i * 0.8) * swish * (i ? 0.28 : 0.12) + Math.sin(breath * 7.3 - i) * 0.05 * stream;
			}

			/* ---- the rider's seat, and the reins to the hand */
			// the rider keeps upright while the back rocks under the saddle
			seat.rotation.x = -pitch * (0.75 - rear * 0.25);
			if (reins && reinPos) {
				{
					// to the hand that holds them, or lying knotted on the neck in front of the saddle
					root.updateWorldMatrix(true, true);
					inv.copy(root.matrixWorld).invert();
					if (reinHand) reinHand.getWorldPosition(v1).applyMatrix4(inv);
					else body.localToWorld(v1.set(0, 0.37, 0.3)).applyMatrix4(inv);
					for (let sIdx = 0; sIdx < 2; sIdx++) {
						bit[sIdx].getWorldPosition(v2).applyMatrix4(inv);
						for (let i = 0; i < REIN_PTS; i++) {
							const k = i / (REIN_PTS - 1);
							v3.copy(v2).lerp(v1, k);
							// slack that hangs, and lies out along the neck so it does not cut through it
							v3.y -= Math.sin(k * Math.PI) * 0.06;
							v3.x += (sIdx === 0 ? 1 : -1) * Math.sin(k * Math.PI) * 0.07;
							const o3 = (sIdx * REIN_PTS + i) * 9;
							for (let c = 0; c < 3; c++) {
								const a = (c / 3) * TAU;
								reinPos[o3 + c * 3] = v3.x + Math.cos(a) * 0.006;
								reinPos[o3 + c * 3 + 1] = v3.y + Math.sin(a) * 0.006;
								reinPos[o3 + c * 3 + 2] = v3.z;
							}
						}
					}
					reins.geometry.attributes.position.needsUpdate = true;
				}
			}
		},
		mount(r, hand = null) {
			rider = r;
			reinHand = hand;
			seat.add(r.root);
			// the rider's own root is at the soles: lift the hips onto the saddle
			r.root.position.set(0, -(r.height / scale) * HIP + 0.05, 0);
			r.root.rotation.set(0, 0, 0);
			r.root.scale.setScalar(1 / scale);
		},
		dismount() {
			if (rider) {
				seat.remove(rider.root);
				rider.root.scale.setScalar(1);
			}
			rider = null;
			reinHand = null;
		},
		rein(hand) {
			reinHand = hand;
		},
		riderPose(out = {}) {
			// sitting deep at a stand and a walk; rising to the trot; forward and out of the saddle at the gallop
			const a2 = phase * TAU;
			const up = gallop * (0.05 + 0.02 * Math.sin(a2 - 0.3)) + trot * 0.035 * Math.abs(Math.sin(a2)) * moving;
			// the knee is bent enough that the shin hangs down the horse's side and does not stick out from it
			out.hipW = out.hipO = -1.15 + gallop * 0.1 - jumpW * 0.1;
			out.kneeW = out.kneeO = 1.25 + gallop * 0.16;
			out.splay = 0.4;
			out.bob = up + jumpW * 0.05;
			out.pitch = 0.06 + gallop * 0.4 + trot * 0.08 + gallop * 0.05 * Math.sin(a2 - 1.9) + jumpW * (0.14 - 0.42 * jumpK);
			out.headX = -(gallop * 0.3 + jumpW * 0.05);
			return out;
		},
		hoof(leg, out = new THREE.Vector3()) {
			const L = legs[leg];
			return root.localToWorld(out.set(L.side * L.spec.x, L.fy - FET, L.fz));
		},
		ink(k) {
			const inked = clamp(k, 0, 1);
			const dark = Math.min(1, inked * 1.7);
			const alpha = 1 - Math.max(0, (inked - 0.35) / 0.65);
			for (const f of faded) {
				f.mat.color.copy(f.color).lerp(INK, dark);
				f.mat.transparent = inked > 0;
				f.mat.opacity = alpha;
				f.mat.depthWrite = alpha > 0.5;
			}
		},
		dispose() {
			horse.dismount();
			root.removeFromParent();
			for (const x of own) x.dispose();
		}
	};
	horse.update(0, {});
	return horse;
}
