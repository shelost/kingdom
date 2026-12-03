import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Haemosu's chariot of five dragons (오룡거) as a model, with none of any game's rules in it: a gold
 * car on two spoked wheels, a curved rail with scrolled ends, a pole and a yoke, and five dragons
 * (jade, azure, crimson, gold, white) swimming ahead of it in harness.
 *
 * The car stands at the origin with its floor at y = 0 and faces +z; the dragons are ahead of it.
 * Everything is in metres at life size: scale `root` to make it grander. Call `update` each frame
 * with how it is moving and the bodies swim, lean into the turn, and stretch out at a gallop.
 * With no speed given the team idles, which is how it would stand in a yard.
 *
 * It needs only three.js, so the stage can take it as it is.
 */

export type DragonLook = { id: string; en: string; ko: string; body: string; belly: string; mane: string; horn: string; whisker: string; eye: string };

/** The team in harness order, from the car's left hand to its right. */
export const DRAGONS: DragonLook[] = [
	{ id: 'jade', en: 'Jade dragon', ko: '옥룡', body: '#2c9460', belly: '#e2cd86', mane: '#155c3a', horn: '#efe2b4', whisker: '#bfe3c4', eye: '#ffe27a' },
	{ id: 'azure', en: 'Azure dragon', ko: '청룡', body: '#2b72d4', belly: '#e6d7a2', mane: '#14479a', horn: '#eee4c0', whisker: '#bcd9f6', eye: '#ffe27a' },
	{ id: 'crimson', en: 'Crimson dragon', ko: '적룡', body: '#cf2e29', belly: '#eec98a', mane: '#861411', horn: '#f0dfae', whisker: '#f6c9a8', eye: '#ffe27a' },
	{ id: 'gold', en: 'Gold dragon', ko: '황룡', body: '#e8ac22', belly: '#fff0c0', mane: '#bd720c', horn: '#fff3cf', whisker: '#fff0c0', eye: '#ff7a3a' },
	{ id: 'white', en: 'White dragon', ko: '백룡', body: '#f4f1e8', belly: '#ffffff', mane: '#c6cedb', horn: '#e9dcbd', whisker: '#ffffff', eye: '#8ecbff' }
];

export type Drive = {
	/** Metres a second through the air: sets the pace of the swimming. */
	speed: number;
	/** How hard it is turning, -1 to 1, right positive: the team leans into the turn. */
	turn: number;
	/** How hard it is climbing, -1 to 1. */
	climb: number;
	/** The gallop, 0 to 1: the team stretches out. */
	surge: number;
	/** How bright the gold burns, 0 to 1. */
	shine: number;
};

export type ChariotOptions = {
	/** Rings along each body and sides round it. Fewer is cheaper. */
	segments?: number;
	sides?: number;
	shadows?: boolean;
};

export type Chariot = {
	root: THREE.Group;
	/** The car alone. Its floor is at y = 0. */
	car: THREE.Group;
	/** Where the driver stands: put a figure in it, facing +z. */
	seat: THREE.Group;
	/** Where the driver's hands are, in the car's own space. Move them and the reins follow. */
	hands: [THREE.Vector3, THREE.Vector3];
	/** Each dragon's head, in harness order. */
	heads: THREE.Group[];
	/** From the back of the car to the farthest nose, and from side to side, in metres at life size. */
	length: number;
	width: number;
	update(dt: number, drive?: Partial<Drive>): void;
	dispose(): void;
};

/* ------------------------------------------------------------------ small builders */

type P3 = [number, number, number];
const UP = new THREE.Vector3(0, 1, 0);
const v3 = (p: P3): THREE.Vector3 => new THREE.Vector3(p[0], p[1], p[2]);

function paint(g: THREE.BufferGeometry, color: string): THREE.BufferGeometry {
	const c = new THREE.Color(color);
	const n = g.attributes.position.count;
	const a = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) {
		a[i * 3] = c.r;
		a[i * 3 + 1] = c.g;
		a[i * 3 + 2] = c.b;
	}
	g.setAttribute('color', new THREE.BufferAttribute(a, 3));
	return g;
}

/** A tapered bar from a to b. `squash` flattens it across its length. */
function rod(a: P3, b: P3, r0: number, r1: number, color: string, seg = 6, squash = 1): THREE.BufferGeometry {
	const dir = v3(b).sub(v3(a));
	const g = new THREE.CylinderGeometry(r1, r0, dir.length(), seg, 1);
	g.scale(1, 1, squash);
	g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
	g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
	return paint(g, color);
}

/** A spike from its base to its tip. */
function spike(base: P3, tip: P3, r: number, color: string, seg = 5, squash = 1): THREE.BufferGeometry {
	const dir = v3(tip).sub(v3(base));
	const len = dir.length();
	const g = new THREE.ConeGeometry(r, len, seg, 1);
	g.translate(0, len / 2, 0);
	g.scale(1, 1, squash);
	g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
	g.translate(base[0], base[1], base[2]);
	return paint(g, color);
}

function ball(at: P3, r: number, color: string, scale: P3 = [1, 1, 1], w = 10, h = 7): THREE.BufferGeometry {
	const g = new THREE.SphereGeometry(r, w, h);
	g.scale(scale[0], scale[1], scale[2]);
	g.translate(at[0], at[1], at[2]);
	return paint(g, color);
}

function merged(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
	const g = mergeGeometries(parts, false);
	for (const p of parts) p.dispose();
	if (!g) throw new Error('chariot: parts did not merge');
	return g;
}

const GOLD = '#f2bf45';
const DEEP = '#c48d24';
const CRIMSON = '#a8261f';

/* ------------------------------------------------------------------ the car */

/** How far round from the prow the rail runs on each side; it is open behind. */
const RAIL = 0.7 * Math.PI;
/** Where on the yoke each dragon's ring hangs, by its place in the row (-2 to 2). */
const yokeY = (lane: number): number => 0.5 + 0.045 * lane * lane;
const yokeZ = (lane: number): number => 4.58 - 0.11 * lane * lane;
const LANE = 1.2;

function carGeometry(): THREE.BufferGeometry {
	const parts: THREE.BufferGeometry[] = [];
	// the floor: round, and open behind where the driver steps up
	const floor = new THREE.CylinderGeometry(1.04, 0.98, 0.12, 28);
	floor.scale(1, 1, 0.95);
	floor.translate(0, -0.06, 0);
	parts.push(paint(floor, DEEP));
	// the rail: a shell round the prow and the sides, flaring toward the top
	const shell = new THREE.CylinderGeometry(1.2, 1.02, 1, 30, 1, true, -RAIL, RAIL * 2);
	shell.scale(1, 1, 0.95);
	shell.translate(0, 0.5, 0);
	parts.push(paint(shell, GOLD));
	// its top rail, a band at its foot, and the scrolls at its two ends
	for (const [y, r, tube, color] of [
		[1, 1.2, 0.065, GOLD],
		[0.06, 1.035, 0.05, DEEP],
		[0.74, 1.155, 0.028, DEEP]
	] as [number, number, number, string][]) {
		const band = new THREE.TorusGeometry(r, tube, 6, 32, RAIL * 2);
		band.rotateX(Math.PI / 2);
		band.rotateY(RAIL - Math.PI / 2);
		band.scale(1, 1, 0.95);
		band.translate(0, y, 0);
		parts.push(paint(band, color));
	}
	for (const s of [1, -1]) {
		const x = s * Math.sin(RAIL) * 1.2;
		const z = Math.cos(RAIL) * 1.2 * 0.95;
		const scroll = new THREE.TorusGeometry(0.17, 0.05, 6, 18);
		scroll.rotateY(s * RAIL);
		scroll.translate(x, 1.15, z - 0.03);
		parts.push(paint(scroll, GOLD));
		parts.push(ball([x, 1.15, z - 0.03], 0.075, GOLD));
		// the upright the rail ends on
		parts.push(rod([x * 0.86, 0, z], [x, 1, z], 0.05, 0.045, DEEP));
	}
	// the sun on the prow: a gold disc with a crimson heart, and rays
	const disc = new THREE.CylinderGeometry(0.36, 0.36, 0.07, 24);
	disc.rotateX(Math.PI / 2);
	disc.translate(0, 0.52, 1.075);
	parts.push(paint(disc, GOLD));
	const heart = new THREE.CylinderGeometry(0.2, 0.2, 0.1, 20);
	heart.rotateX(Math.PI / 2);
	heart.translate(0, 0.52, 1.08);
	parts.push(paint(heart, CRIMSON));
	for (let i = 0; i < 12; i++) {
		const a = (i / 12) * Math.PI * 2;
		const far = i % 2 ? 0.52 : 0.6;
		parts.push(spike([Math.cos(a) * 0.35, 0.52 + Math.sin(a) * 0.35, 1.06], [Math.cos(a) * far, 0.52 + Math.sin(a) * far, 1.0], 0.055, GOLD, 4, 0.5));
	}
	// the axle, the frame under the floor, the pole
	parts.push(rod([-1.56, -0.12, 0], [1.56, -0.12, 0], 0.07, 0.07, DEEP, 8));
	for (const s of [1, -1]) parts.push(rod([s * 0.6, -0.14, -0.85], [s * 0.42, -0.14, 0.95], 0.05, 0.05, DEEP, 5));
	parts.push(rod([0, -0.1, 0.8], [0, yokeY(0), yokeZ(0)], 0.085, 0.055, GOLD, 8));
	// the yoke: a bow across the pole's end, its tips swept back and up, with a ring for each dragon
	const bow = new THREE.CatmullRomCurve3([-2.3, -2, -1, 0, 1, 2, 2.3].map((lane) => new THREE.Vector3(lane * LANE, yokeY(lane), yokeZ(lane))));
	parts.push(paint(new THREE.TubeGeometry(bow, 28, 0.075, 6, false), GOLD));
	for (const s of [1, -1]) parts.push(ball([s * 2.3 * LANE, yokeY(2.3), yokeZ(2.3)], 0.13, GOLD));
	for (let lane = -2; lane <= 2; lane++) {
		const ring = new THREE.TorusGeometry(0.11, 0.03, 5, 14);
		ring.rotateY(Math.PI / 2);
		ring.translate(lane * LANE, yokeY(lane), yokeZ(lane) + 0.14);
		parts.push(paint(ring, DEEP));
	}
	return merged(parts);
}

function wheelGeometry(): THREE.BufferGeometry {
	const parts: THREE.BufferGeometry[] = [];
	const rim = new THREE.TorusGeometry(1, 0.075, 8, 36);
	rim.rotateY(Math.PI / 2);
	parts.push(paint(rim, GOLD));
	const nave = new THREE.TorusGeometry(0.38, 0.035, 5, 20);
	nave.rotateY(Math.PI / 2);
	parts.push(paint(nave, DEEP));
	for (let i = 0; i < 12; i++) {
		const a = (i / 12) * Math.PI * 2;
		parts.push(rod([0, Math.cos(a) * 0.15, Math.sin(a) * 0.15], [0, Math.cos(a) * 0.97, Math.sin(a) * 0.97], 0.048, 0.03, GOLD, 5));
	}
	const hub = new THREE.CylinderGeometry(0.17, 0.17, 0.36, 12);
	hub.rotateZ(Math.PI / 2);
	parts.push(paint(hub, DEEP));
	for (const s of [1, -1]) parts.push(spike([s * 0.18, 0, 0], [s * 0.36, 0, 0], 0.11, GOLD, 8));
	return merged(parts);
}

/* ------------------------------------------------------------------ a dragon */

/** Life size: a body's length along its line, its girth at the chest, and how much bigger than its neck the head is. */
const LENGTH = 13.5;
const GIRTH = 0.56;
const HEAD = 1.45;
/** How many waves a body holds, and how far they swing it sideways and up and down. */
const WAVES = 1.55;
const SWING_X = 0.9;
const SWING_Y = 0.62;
/** Where along the body (0 at the head, 1 at the tail) the collar and the legs are. */
const COLLAR = 0.13;
const LEGS = [0.2, 0.56];

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** A body's radius, from the neck (0) to the tail's tip (1). */
function girth(u: number): number {
	return GIRTH * (0.8 + 0.2 * smooth(u / 0.12)) * (1 - 0.93 * Math.pow(u, 2.4));
}

function headGeometry(d: DragonLook): THREE.BufferGeometry {
	const p: THREE.BufferGeometry[] = [];
	// skull, snout and nose
	p.push(ball([0, 0.02, 0], 0.36, d.body, [1, 0.86, 1.25], 12, 8));
	p.push(rod([0, -0.05, 0.22], [0, -0.06, 1.2], 0.3, 0.17, d.body, 10, 0.78));
	p.push(ball([0, -0.03, 1.22], 0.19, d.body, [1.05, 0.8, 1]));
	for (const s of [1, -1]) {
		p.push(ball([s * 0.1, 0.07, 1.33], 0.06, d.mane, [1, 1, 1], 6, 5));
		// brow, ear, cheek fin
		p.push(ball([s * 0.2, 0.25, 0.3], 0.13, d.mane, [1, 0.45, 1.6], 8, 5));
		p.push(spike([s * 0.32, 0.12, -0.08], [s * 0.66, 0.28, -0.46], 0.11, d.body, 5, 0.4));
		p.push(spike([s * 0.3, -0.1, 0.02], [s * 0.6, -0.24, -0.78], 0.15, d.mane, 5, 0.35));
		// fangs
		p.push(spike([s * 0.1, -0.13, 1.08], [s * 0.1, -0.29, 1.1], 0.035, '#fffbe8', 4));
		p.push(spike([s * 0.17, -0.14, 0.82], [s * 0.17, -0.26, 0.83], 0.03, '#fffbe8', 4));
		// antler: a beam swept up and back, with two tines
		const foot: P3 = [s * 0.17, 0.27, -0.05];
		const top: P3 = [s * 0.44, 1.0, -0.7];
		const at = (k: number): P3 => [foot[0] + (top[0] - foot[0]) * k, foot[1] + (top[1] - foot[1]) * k, foot[2] + (top[2] - foot[2]) * k];
		p.push(rod(foot, top, 0.06, 0.03, d.horn, 5));
		p.push(spike(top, [top[0] + s * 0.06, top[1] + 0.26, top[2] - 0.2], 0.03, d.horn, 4));
		const fork = at(0.48);
		p.push(spike(fork, [fork[0] + s * 0.1, fork[1] + 0.42, fork[2] + 0.24], 0.04, d.horn, 4));
		const fork2 = at(0.78);
		p.push(spike(fork2, [fork2[0] + s * 0.18, fork2[1] + 0.2, fork2[2] - 0.3], 0.032, d.horn, 4));
		// a long whisker from beside the nose, out and back
		const curve = new THREE.CatmullRomCurve3([v3([s * 0.2, -0.02, 1.12]), v3([s * 0.62, 0.12, 1.22]), v3([s * 0.98, 0.06, 0.62]), v3([s * 1.18, -0.22, -0.2]), v3([s * 1.02, -0.08, -0.95])]);
		p.push(paint(new THREE.TubeGeometry(curve, 16, 0.028, 4, false), d.whisker));
	}
	// the lower jaw, a little open, the tongue, and the beard under the chin
	p.push(rod([0, -0.26, 0.12], [0, -0.43, 1.08], 0.22, 0.1, d.belly, 8, 0.5));
	p.push(rod([0, -0.24, 0.3], [0, -0.31, 0.96], 0.075, 0.04, '#b3262a', 5, 0.4));
	p.push(spike([0, -0.4, 0.36], [0, -0.82, -0.08], 0.11, d.mane, 5, 0.5));
	// the mane: flames swept back from the crown and the sides of the head
	for (let i = 0; i < 9; i++) {
		const a = -0.35 + (i / 8) * (Math.PI + 0.7);
		const cx = Math.cos(a);
		const sy = Math.sin(a);
		const long = 0.95 + (i % 2 ? 0.3 : 0) + (i === 4 ? 0.25 : 0);
		p.push(spike([cx * 0.27, 0.02 + sy * 0.24, -0.22], [cx * 0.6, 0.1 + sy * 0.52, -0.22 - long], 0.14, d.mane, 5, 0.42));
	}
	for (let i = 0; i < 6; i++) {
		const a = 0.1 + (i / 5) * (Math.PI - 0.2);
		p.push(spike([Math.cos(a) * 0.3, 0.05 + Math.sin(a) * 0.26, -0.02], [Math.cos(a) * 0.5, 0.12 + Math.sin(a) * 0.46, -0.72], 0.11, d.body, 5, 0.4));
	}
	return merged(p);
}

function eyeGeometry(d: DragonLook): THREE.BufferGeometry {
	return merged([1, -1].map((s) => ball([s * 0.25, 0.13, 0.36], 0.078, d.eye, [0.8, 1, 1.1], 8, 6)));
}

/** A leg hanging from the origin: thigh back, shin forward, three claws. Tinted by its dragon's colour. */
function legGeometry(): THREE.BufferGeometry {
	const p: THREE.BufferGeometry[] = [];
	p.push(rod([0, 0.05, 0], [0, -0.56, -0.22], 0.2, 0.13, '#d8d8d8', 6));
	p.push(rod([0, -0.56, -0.22], [0, -0.98, 0.1], 0.125, 0.085, '#d8d8d8', 6));
	p.push(ball([0, -1.0, 0.12], 0.11, '#d8d8d8', [1.2, 0.8, 1.2], 6, 5));
	for (const x of [-0.13, 0, 0.13]) p.push(spike([x * 0.7, -1.02, 0.16], [x * 1.5, -1.2, 0.46], 0.042, '#ffffff', 4));
	p.push(spike([0, -0.98, 0.04], [0, -1.16, -0.16], 0.04, '#ffffff', 4));
	return merged(p);
}

let scales: THREE.Texture | null = null;
let scalesUsed = 0;

/** Scales as a tile: rows of half discs, each row half a scale along from the last, darker at the edge. */
function scaleTexture(): THREE.Texture | null {
	if (typeof document === 'undefined') return null;
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d');
	if (!g) return null;
	g.fillStyle = '#ffffff';
	g.fillRect(0, 0, 128, 128);
	for (let row = -1; row < 4; row++) {
		for (let col = -1; col < 4; col++) {
			const x = col * 32 + (row % 2 ? 16 : 0) + 16;
			const y = row * 32 + 8;
			const shade = g.createRadialGradient(x, y - 2, 3, x, y + 2, 22);
			shade.addColorStop(0, 'rgba(255,255,255,0)');
			shade.addColorStop(0.7, 'rgba(0,0,0,0.08)');
			shade.addColorStop(1, 'rgba(0,0,0,0.36)');
			g.fillStyle = shade;
			g.beginPath();
			g.arc(x, y, 21, 0, Math.PI);
			g.fill();
			g.strokeStyle = 'rgba(0,0,0,0.26)';
			g.lineWidth = 1.5;
			g.beginPath();
			g.arc(x, y, 20, 0.08, Math.PI - 0.08);
			g.stroke();
		}
	}
	const t = new THREE.CanvasTexture(c);
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	return t;
}

type Beast = {
	look: DragonLook;
	lane: number;
	/** Spine points, and the frame (side, up, forward) at each. */
	pts: Float32Array;
	side: Float32Array;
	up: Float32Array;
	fwd: Float32Array;
	pos: THREE.BufferAttribute;
	nor: THREE.BufferAttribute;
	mesh: THREE.Mesh;
	head: THREE.Group;
	/** The turn and the climb as this dragon has taken them up so far, and how quickly it does. */
	turn: number;
	climb: number;
	quick: number;
	phase: number;
	reach: number;
};

/* ------------------------------------------------------------------ the whole */

const M4 = new THREE.Matrix4();
const C = new THREE.Color();

function basis(m: THREE.Matrix4, ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, px: number, py: number, pz: number, sa = 1, sb = 1, sc = 1): THREE.Matrix4 {
	const e = m.elements;
	e[0] = ax * sa;
	e[1] = ay * sa;
	e[2] = az * sa;
	e[3] = 0;
	e[4] = bx * sb;
	e[5] = by * sb;
	e[6] = bz * sb;
	e[7] = 0;
	e[8] = cx * sc;
	e[9] = cy * sc;
	e[10] = cz * sc;
	e[11] = 0;
	e[12] = px;
	e[13] = py;
	e[14] = pz;
	e[15] = 1;
	return m;
}

/** A cord from a to b: a unit bar stretched between them. */
function cord(m: THREE.Matrix4, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number): THREE.Matrix4 {
	const dx = bx - ax;
	const dy = by - ay;
	const dz = bz - az;
	const len = Math.hypot(dx, dy, dz) || 1e-6;
	// any side at right angles to the cord: across the world's up unless the cord is upright
	let sx = dz;
	let sz = -dx;
	const sl = Math.hypot(sx, sz);
	if (sl < 1e-5) {
		sx = 1;
		sz = 0;
	} else {
		sx /= sl;
		sz /= sl;
	}
	// the third axis is side x cord
	const ux = dx / len;
	const uy = dy / len;
	const uz = dz / len;
	const tx = -sz * uy;
	const ty = sz * ux - sx * uz;
	const tz = sx * uy;
	return basis(m, sx, 0, sz, dx, dy, dz, tx, ty, tz, ax, ay, az, r, 1, r);
}

export function makeChariot(o: ChariotOptions = {}): Chariot {
	const N = Math.max(12, Math.round(o.segments ?? 34));
	const M = Math.max(5, Math.round(o.sides ?? 8));
	const shadows = o.shadows ?? true;
	const root = new THREE.Group();
	root.name = 'chariot';
	const disposables: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(x: T): T => {
		disposables.push(x);
		return x;
	};

	if (!scales) scales = scaleTexture();
	scalesUsed++;

	/* ---- materials */
	const gold = keep(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.88, roughness: 0.3, emissive: '#8a5c0a', emissiveIntensity: 0.5, side: THREE.DoubleSide }));
	const hide = keep(new THREE.MeshStandardMaterial({ vertexColors: true, map: scales, metalness: 0.12, roughness: 0.52 }));
	const skull = keep(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.08, roughness: 0.6 }));
	const eyes = keep(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
	const tinted = keep(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.1, roughness: 0.58 }));
	const crest = keep(new THREE.MeshStandardMaterial({ metalness: 0.1, roughness: 0.6 }));
	const brass = keep(new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.85, roughness: 0.35, emissive: '#8a5c0a', emissiveIntensity: 0.4 }));
	const silk = keep(new THREE.MeshStandardMaterial({ color: '#fff0b8', emissive: '#d9a326', emissiveIntensity: 0.55, roughness: 0.7, side: THREE.DoubleSide }));

	/* ---- the car */
	const car = new THREE.Group();
	car.name = 'car';
	root.add(car);
	const body = new THREE.Mesh(keep(carGeometry()), gold);
	body.castShadow = shadows;
	car.add(body);
	const wheelGeo = keep(wheelGeometry());
	const wheels = [1, -1].map((s) => {
		const w = new THREE.Mesh(wheelGeo, gold);
		w.position.set(s * 1.4, -0.12, 0);
		w.castShadow = shadows;
		car.add(w);
		return w;
	});
	const seat = new THREE.Group();
	seat.name = 'seat';
	seat.position.set(0, 0, -0.12);
	car.add(seat);
	const hands: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(0.24, 1.16, 0.38), new THREE.Vector3(-0.24, 1.16, 0.38)];

	/* ---- ribbons from the rail's two ends */
	const RIB = 16;
	const ribbons = [1, -1].map((s, k) => {
		const pos = new THREE.BufferAttribute(new Float32Array((RIB + 1) * 2 * 3), 3);
		pos.setUsage(THREE.DynamicDrawUsage);
		const idx: number[] = [];
		for (let i = 0; i < RIB; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
		const g = keep(new THREE.BufferGeometry());
		g.setAttribute('position', pos);
		g.setIndex(idx);
		const mesh = new THREE.Mesh(g, silk);
		mesh.frustumCulled = false;
		car.add(mesh);
		return { s, k, pos, g, x: s * Math.sin(RAIL) * 1.2, z: Math.cos(RAIL) * 1.14 - 0.1 };
	});

	/* ---- the team */
	const team = new THREE.Group();
	team.name = 'team';
	root.add(team);
	const VERT = (N + 1) * (M + 1);
	const index: number[] = [];
	for (let j = 0; j < N; j++) {
		for (let m = 0; m < M; m++) {
			const a = j * (M + 1) + m;
			const b = a + M + 1;
			// j runs from the head back, m round the body; outward faces turn this way
			index.push(a, b, a + 1, a + 1, b, b + 1);
		}
	}
	const beasts: Beast[] = DRAGONS.map((look, k) => {
		const lane = 2 - k;
		const body3 = new THREE.Color(look.body);
		const belly3 = new THREE.Color(look.belly);
		const mane3 = new THREE.Color(look.mane);
		const col = new Float32Array(VERT * 3);
		const uv = new Float32Array(VERT * 2);
		for (let j = 0; j <= N; j++) {
			const u = j / N;
			for (let m = 0; m <= M; m++) {
				const a = (m / M) * Math.PI * 2;
				const i = j * (M + 1) + m;
				// tan plates along the belly, the mane's colour along the back and at the tail's tip
				C.copy(body3).lerp(belly3, smooth((-Math.sin(a) - 0.25) / 0.45));
				C.lerp(mane3, Math.max(smooth((Math.sin(a) - 0.72) / 0.28) * 0.55, smooth((u - 0.9) / 0.1) * 0.8));
				col[i * 3] = C.r;
				col[i * 3 + 1] = C.g;
				col[i * 3 + 2] = C.b;
				uv[i * 2] = (m / M) * 4;
				uv[i * 2 + 1] = (1 - u) * 19;
			}
		}
		const pos = new THREE.BufferAttribute(new Float32Array(VERT * 3), 3);
		const nor = new THREE.BufferAttribute(new Float32Array(VERT * 3), 3);
		pos.setUsage(THREE.DynamicDrawUsage);
		nor.setUsage(THREE.DynamicDrawUsage);
		const g = keep(new THREE.BufferGeometry());
		g.setAttribute('position', pos);
		g.setAttribute('normal', nor);
		g.setAttribute('color', new THREE.BufferAttribute(col, 3));
		g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
		g.setIndex(index);
		const mesh = new THREE.Mesh(g, hide);
		mesh.frustumCulled = false;
		mesh.castShadow = shadows;
		team.add(mesh);

		const head = new THREE.Group();
		head.name = `head-${look.id}`;
		const skin = new THREE.Mesh(keep(headGeometry(look)), skull);
		skin.castShadow = shadows;
		skin.frustumCulled = false;
		const gaze = new THREE.Mesh(keep(eyeGeometry(look)), eyes);
		gaze.frustumCulled = false;
		head.add(skin, gaze);
		head.scale.setScalar(HEAD);
		team.add(head);

		return {
			look,
			lane,
			pts: new Float32Array((N + 1) * 3),
			side: new Float32Array((N + 1) * 3),
			up: new Float32Array((N + 1) * 3),
			fwd: new Float32Array((N + 1) * 3),
			pos,
			nor,
			mesh,
			head,
			turn: 0,
			climb: 0,
			quick: 3 + Math.abs(lane) * 0.5 + (k % 2) * 0.4,
			phase: k * 1.37,
			reach: 1 + (k % 2 ? -0.05 : 0.04)
		};
	});

	/* ---- what is hung on the bodies: spines along the back, legs, collars */
	const SPINES = Math.floor((N - 5) / 2) + 1;
	const spineGeo = keep(new THREE.ConeGeometry(0.5, 1, 4, 1));
	spineGeo.translate(0, 0.5, 0);
	const spines = new THREE.InstancedMesh(spineGeo, crest, SPINES * beasts.length);
	const legs = new THREE.InstancedMesh(keep(legGeometry()), tinted, LEGS.length * 2 * beasts.length);
	const collarGeo = keep(new THREE.TorusGeometry(1, 0.1, 6, 18));
	const collars = new THREE.InstancedMesh(collarGeo, brass, beasts.length);
	const cordGeo = keep(new THREE.CylinderGeometry(1, 1, 1, 5, 1));
	cordGeo.translate(0, 0.5, 0);
	const cords = new THREE.InstancedMesh(cordGeo, brass, beasts.length + 2);
	for (const im of [spines, legs, collars, cords]) {
		im.frustumCulled = false;
		im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
		team.add(im);
	}
	spines.castShadow = legs.castShadow = shadows;
	beasts.forEach((b, k) => {
		for (let i = 0; i < SPINES; i++) spines.setColorAt(k * SPINES + i, C.set(b.look.mane));
		for (let i = 0; i < LEGS.length * 2; i++) legs.setColorAt(k * LEGS.length * 2 + i, C.set(b.look.body));
	});
	if (spines.instanceColor) spines.instanceColor.needsUpdate = true;
	if (legs.instanceColor) legs.instanceColor.needsUpdate = true;

	let time = 0;
	let swim = 0;
	let spin = 0;
	let surge = 0;

	/** One dragon's spine at this moment: from the head (0) back to the tail (N). */
	function line(b: Beast): void {
		const lane = b.lane;
		const wide = Math.abs(lane);
		// the head leads out in front and to its own side; the tail trails by the yoke
		const hx = lane * 3.2;
		const hy = 1.7 - wide * 0.5 + (wide === 1 ? 0.3 : 0);
		const hz = 5.4 + (LENGTH + 0.8 - wide * 1.1) * b.reach + surge * 1.6;
		const tx = lane * LANE;
		const ty = yokeY(lane) + 0.15;
		const tz = yokeZ(lane) + 0.9 + wide * 0.15;
		const calm = 1 - 0.38 * surge;
		for (let j = 0; j <= N; j++) {
			const u = j / N;
			const lead = Math.pow(1 - u, 1.5);
			const env = (0.2 + 0.8 * Math.min(1, u / 0.3)) * (1 + 0.45 * u) * calm;
			const p = swim * (1 + (b.reach - 1) * 2) - u * WAVES * Math.PI * 2 + b.phase;
			const i = j * 3;
			b.pts[i] = hx + (tx - hx) * u * u + Math.sin(p) * SWING_X * env + Math.sin(time * 0.7 + b.phase * 1.7) * 0.3 * lead - b.turn * 4.6 * lead;
			b.pts[i + 1] = hy + (ty - hy) * u + Math.sin(p + 1.35) * SWING_Y * env + Math.sin(time * 0.9 + b.phase * 2.3) * 0.22 * lead + b.climb * 3 * lead;
			b.pts[i + 2] = hz + (tz - hz) * u;
		}
	}

	/** The frame at each spine point, and the skin over it. */
	function skin(b: Beast): void {
		const P = b.pts;
		const pa = b.pos.array as Float32Array;
		const na = b.nor.array as Float32Array;
		for (let j = 0; j <= N; j++) {
			const a = Math.max(0, j - 1) * 3;
			const c = Math.min(N, j + 1) * 3;
			// forward is toward the head
			let fx = P[a] - P[c];
			let fy = P[a + 1] - P[c + 1];
			let fz = P[a + 2] - P[c + 2];
			const fl = Math.hypot(fx, fy, fz) || 1;
			fx /= fl;
			fy /= fl;
			fz /= fl;
			// side = up x forward, up = forward x side
			let sx = fz;
			let sz = -fx;
			const sl = Math.hypot(sx, sz) || 1;
			sx /= sl;
			sz /= sl;
			const ux = fy * sz;
			const uy = fz * sx - fx * sz;
			const uz = -fy * sx;
			const i = j * 3;
			b.fwd[i] = fx;
			b.fwd[i + 1] = fy;
			b.fwd[i + 2] = fz;
			b.side[i] = sx;
			b.side[i + 1] = 0;
			b.side[i + 2] = sz;
			b.up[i] = ux;
			b.up[i + 1] = uy;
			b.up[i + 2] = uz;
			const r = girth(j / N);
			for (let m = 0; m <= M; m++) {
				const ang = (m / M) * Math.PI * 2;
				const ca = Math.cos(ang);
				const sa = Math.sin(ang);
				const v = (j * (M + 1) + m) * 3;
				const nx = ca * sx + sa * ux;
				const ny = sa * uy;
				const nz = ca * sz + sa * uz;
				pa[v] = P[i] + nx * r;
				pa[v + 1] = P[i + 1] + ny * r * 1.08;
				pa[v + 2] = P[i + 2] + nz * r;
				na[v] = nx;
				na[v + 1] = ny;
				na[v + 2] = nz;
			}
		}
		b.pos.needsUpdate = true;
		b.nor.needsUpdate = true;
	}

	function dress(b: Beast, k: number): void {
		const P = b.pts;
		// the head rides the first point, looking along the neck, and nods a little
		basis(M4, b.side[0], b.side[1], b.side[2], b.up[0], b.up[1], b.up[2], b.fwd[0], b.fwd[1], b.fwd[2], 0, 0, 0);
		b.head.quaternion.setFromRotationMatrix(M4);
		b.head.position.set(P[0] + b.fwd[0] * 0.25, P[1] + b.fwd[1] * 0.25, P[2] + b.fwd[2] * 0.25);
		b.head.rotateX(Math.sin(swim * 0.9 + b.phase) * 0.07 - b.climb * 0.18);
		b.head.rotateY(-b.turn * 0.28);

		// spines down the back: tall behind the head, and a tuft at the tail
		for (let s = 0; s < SPINES; s++) {
			const j = 2 + s * 2;
			const i = j * 3;
			const u = j / N;
			const r = girth(u);
			const tall = GIRTH * (0.95 - 0.45 * u) * (u < 0.14 ? 1.5 : 1) * (s % 2 ? 0.8 : 1) * (u > 0.88 ? 2.1 : 1);
			const lean = u > 0.88 ? 1.15 : 0.62;
			const cl = Math.cos(lean);
			const sn = Math.sin(lean);
			// the spike's own up leans back along the body
			const yx = b.up[i] * cl - b.fwd[i] * sn;
			const yy = b.up[i + 1] * cl - b.fwd[i + 1] * sn;
			const yz = b.up[i + 2] * cl - b.fwd[i + 2] * sn;
			const zx = b.fwd[i] * cl + b.up[i] * sn;
			const zy = b.fwd[i + 1] * cl + b.up[i + 1] * sn;
			const zz = b.fwd[i + 2] * cl + b.up[i + 2] * sn;
			const lift = r * 0.86;
			basis(M4, b.side[i], b.side[i + 1], b.side[i + 2], yx, yy, yz, zx, zy, zz, P[i] + b.up[i] * lift, P[i + 1] + b.up[i + 1] * lift, P[i + 2] + b.up[i + 2] * lift, r * 0.5, tall, r * 1.15);
			spines.setMatrixAt(k * SPINES + s, M4);
		}

		// legs: swept back and paddling, splayed out from the body
		for (let q = 0; q < LEGS.length; q++) {
			const u = LEGS[q];
			const j = Math.round(u * N);
			const i = j * 3;
			const r = girth(u);
			for (let h = 0; h < 2; h++) {
				const s = h ? -1 : 1;
				const swing = 0.55 + 0.42 * Math.sin(swim * 1.1 + b.phase + q * 2.2 + h * Math.PI) - surge * 0.3;
				const splay = s * 0.62;
				const ca = Math.cos(swing);
				const sa = Math.sin(swing);
				const cb = Math.cos(splay);
				const sb = Math.sin(splay);
				// the body's frame, swung about its side and then splayed about its length
				const S0 = b.side[i];
				const S2 = b.side[i + 2];
				const U0 = b.up[i];
				const U1 = b.up[i + 1];
				const U2 = b.up[i + 2];
				const T0 = b.fwd[i];
				const T1 = b.fwd[i + 1];
				const T2 = b.fwd[i + 2];
				const ax = S0 * cb + U0 * sb;
				const ay = U1 * sb;
				const az = S2 * cb + U2 * sb;
				const wx = U0 * cb - S0 * sb;
				const wy = U1 * cb;
				const wz = U2 * cb - S2 * sb;
				const bx = wx * ca + T0 * sa;
				const by = wy * ca + T1 * sa;
				const bz = wz * ca + T2 * sa;
				const cx = T0 * ca - wx * sa;
				const cy = T1 * ca - wy * sa;
				const cz = T2 * ca - wz * sa;
				const size = q === 0 ? 1 : 0.9;
				basis(M4, ax, ay, az, bx, by, bz, cx, cy, cz, P[i] + S0 * s * r * 0.72 - U0 * r * 0.45, P[i + 1] - U1 * r * 0.45, P[i + 2] + S2 * s * r * 0.72 - U2 * r * 0.45, size, size, size);
				legs.setMatrixAt((k * LEGS.length + q) * 2 + h, M4);
			}
		}

		// the collar, and the trace from the yoke to it
		const j = Math.round(COLLAR * N);
		const i = j * 3;
		const r = girth(COLLAR) * 1.07;
		basis(M4, b.side[i], b.side[i + 1], b.side[i + 2], b.up[i], b.up[i + 1], b.up[i + 2], b.fwd[i], b.fwd[i + 1], b.fwd[i + 2], P[i], P[i + 1], P[i + 2], r, r * 1.08, r);
		collars.setMatrixAt(k, M4);
		cords.setMatrixAt(k, cord(M4, b.lane * LANE, yokeY(b.lane), yokeZ(b.lane) + 0.2, P[i] - b.up[i] * r, P[i + 1] - b.up[i + 1] * r, P[i + 2] - b.up[i + 2] * r, 0.03));
	}

	function streamers(): void {
		for (const rb of ribbons) {
			const a = rb.pos.array as Float32Array;
			for (let i = 0; i <= RIB; i++) {
				const t = i / RIB;
				const back = t * (4.6 + surge * 1.4);
				const p = time * 7 - i * 0.62 + rb.k * 2.1;
				const x = rb.x + rb.s * t * 0.5 + Math.sin(p) * 0.2 * t;
				const y = 1.15 + Math.sin(p * 0.83 + 1) * 0.26 * t + t * 0.5;
				const z = rb.z - back;
				// the ribbon turns over on itself as it streams
				const turn = p * 0.5;
				const w = 0.16 * (1 - t * 0.55);
				const wx = Math.sin(turn) * w;
				const wy = Math.cos(turn) * w;
				a[i * 6] = x - wx;
				a[i * 6 + 1] = y - wy;
				a[i * 6 + 2] = z;
				a[i * 6 + 3] = x + wx;
				a[i * 6 + 4] = y + wy;
				a[i * 6 + 5] = z;
			}
			rb.pos.needsUpdate = true;
			rb.g.computeVertexNormals();
		}
	}

	function update(dt: number, d: Partial<Drive> = {}): void {
		const speed = d.speed ?? 0;
		const turn = Math.max(-1, Math.min(1, d.turn ?? 0));
		const climb = Math.max(-1, Math.min(1, d.climb ?? 0));
		const pace = Math.min(2.2, speed / 58);
		surge += ((d.surge ?? 0) - surge) * Math.min(1, dt * 4);
		time += dt;
		swim += dt * (1.5 + pace * 2.5 + surge * 1.8);
		spin += dt * (0.5 + speed * 0.06);
		for (const w of wheels) w.rotation.x = spin;
		gold.emissiveIntensity = 0.22 + 0.5 * (d.shine ?? 0.6);
		beasts.forEach((b, k) => {
			const take = Math.min(1, dt * b.quick);
			b.turn += (turn - b.turn) * take;
			b.climb += (climb - b.climb) * take;
			line(b);
			skin(b);
			dress(b, k);
		});
		// the reins: from each hand to the ring on its own side of the pole
		for (let h = 0; h < 2; h++) {
			const lane = h ? -1 : 1;
			cords.setMatrixAt(beasts.length + h, cord(M4, hands[h].x, hands[h].y, hands[h].z, lane * LANE, yokeY(lane) + 0.1, yokeZ(lane) + 0.1, 0.022));
		}
		spines.instanceMatrix.needsUpdate = true;
		legs.instanceMatrix.needsUpdate = true;
		collars.instanceMatrix.needsUpdate = true;
		cords.instanceMatrix.needsUpdate = true;
		streamers();
	}

	update(0);

	return {
		root,
		car,
		seat,
		hands,
		heads: beasts.map((b) => b.head),
		length: 5.4 + LENGTH + 0.8 + HEAD * 1.4 + 1.2,
		width: 2 * (2 * 3.2 + SWING_X),
		update,
		dispose() {
			root.removeFromParent();
			for (const im of [spines, legs, collars, cords]) im.dispose();
			for (const x of disposables) x.dispose();
			scalesUsed--;
			if (scalesUsed <= 0 && scales) {
				scales.dispose();
				scales = null;
				scalesUsed = 0;
			}
		}
	};
}
