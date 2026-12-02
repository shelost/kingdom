import { cone, creases, ellipsoid, sculpt, smax, smin, sphere, type Field, type Sculpt, type V3 } from './field';
import { DRESS } from './robe';

/**
 * Hands, forearms and feet as soft volumes. A hand is built once, in its own space (wrist at the
 * origin, fingers along +y, thumb side +x, the back of the hand +z), and set on each wrist.
 */

type Seg = { a: V3; b: V3; ra: number; rb: number };

/** A finger as three bones: where it starts, how long each is, how thick, how it leans and curls. */
function finger(x: number, y: number, len: [number, number, number], r: number, splay: number, curl: [number, number, number]): Seg[] {
	const out: Seg[] = [];
	let p: V3 = [x, y, 0.001];
	let bend = 0;
	const rs = [r, r * 0.9, r * 0.8, r * 0.7];
	for (let i = 0; i < 3; i++) {
		bend += curl[i];
		const q: V3 = [p[0] + Math.sin(splay) * Math.cos(bend) * len[i], p[1] + Math.cos(splay) * Math.cos(bend) * len[i], p[2] - Math.sin(bend) * len[i]];
		out.push({ a: p, b: q, ra: rs[i], rb: rs[i + 1] });
		p = q;
	}
	return out;
}

function thumb(): Seg[] {
	const out: Seg[] = [];
	let p: V3 = [0.03, 0.02, -0.008];
	const dirs: V3[] = [
		[0.74, 0.6, -0.3],
		[0.5, 0.82, -0.28],
		[0.3, 0.92, -0.26]
	];
	const len = [0.04, 0.031, 0.026];
	const rs = [0.0128, 0.0102, 0.0088, 0.0068];
	for (let i = 0; i < 3; i++) {
		const d = dirs[i];
		const l = Math.hypot(d[0], d[1], d[2]);
		const q: V3 = [p[0] + (d[0] / l) * len[i], p[1] + (d[1] / l) * len[i], p[2] + (d[2] / l) * len[i]];
		out.push({ a: p, b: q, ra: rs[i], rb: rs[i + 1] });
		p = q;
	}
	return out;
}

// a hand at rest: the fingers curl a little more toward the little finger
const FINGERS: Seg[][] = [
	finger(0.0272, 0.09, [0.041, 0.025, 0.021], 0.0088, 0.07, [0.32, 0.5, 0.3]),
	finger(0.0085, 0.096, [0.045, 0.028, 0.022], 0.009, 0, [0.42, 0.6, 0.36]),
	finger(-0.0105, 0.092, [0.042, 0.026, 0.021], 0.0086, -0.05, [0.5, 0.68, 0.4]),
	finger(-0.0272, 0.082, [0.033, 0.02, 0.018], 0.0075, -0.12, [0.56, 0.72, 0.46]),
	thumb()
];

const seg = (x: number, y: number, z: number, s: Seg) => cone(x, y, z, s.a[0], s.a[1], s.a[2], s.b[0], s.b[1], s.b[2], s.ra, s.rb);

/** The hand in its own space. */
export function hand(x: number, y: number, z: number): number {
	// palm: broad and flat, a touch hollow inside, with the pads at the thumb and the outer edge
	let d = ellipsoid(x, y, z, 0, 0.05, 0.0005, 0.04, 0.05, 0.0138);
	d = smin(d, ellipsoid(x, y, z, 0.021, 0.035, -0.007, 0.018, 0.028, 0.0125), 0.012);
	d = smin(d, ellipsoid(x, y, z, -0.026, 0.038, -0.004, 0.0125, 0.032, 0.0115), 0.012);
	// the row of knuckles
	d = smin(d, cone(x, y, z, 0.0275, 0.088, 0.003, -0.0275, 0.081, 0.003, 0.0098, 0.0086), 0.01);
	d = smax(d, -ellipsoid(x, y, z, 0.002, 0.052, -0.021, 0.022, 0.03, 0.009), 0.01);
	// each finger keeps a groove to its neighbour
	for (let f = 0; f < FINGERS.length; f++) {
		const bones = FINGERS[f];
		let fd = seg(x, y, z, bones[0]);
		fd = smin(fd, seg(x, y, z, bones[1]), 0.0025);
		fd = smin(fd, seg(x, y, z, bones[2]), 0.0025);
		d = smin(d, fd, f === 4 ? 0.012 : 0.0055);
	}
	// the wrist: wider than it is deep
	d = smin(d, cone(x, y, z * 1.32, 0, 0.018, 0, 0, -0.07, 0, 0.0265, 0.029), 0.016);
	return d;
}

type Frame = { o: V3; x: V3; y: V3; z: V3 };

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
	const l = Math.hypot(a[0], a[1], a[2]) || 1;
	return [a[0] / l, a[1] / l, a[2] / l];
};

/** The hand's frame on an arm: fingers run on from the wrist, `back` is where the back of the hand looks. */
function handFrame(arm: V3[], back: V3): Frame {
	const y = norm(sub(arm[3], arm[2]));
	const z = norm(sub(back, [y[0] * dot(back, y), y[1] * dot(back, y), y[2] * dot(back, y)]));
	// the thumb side: for his right hand that is toward the body, for his left the same, mirrored
	const x = cross(y, z);
	return { o: arm[2], x, y, z };
}

/**
 * Both hands hang with their backs to the front and their thumbs toward the body. The hand above
 * is a left hand, so the right one is its mirror: the thumb axis turned round.
 */
const FRAME_L = handFrame(DRESS.armL, [0.42, 0.06, 0.9]);
const FRAME_R = (() => {
	const f = handFrame(DRESS.armR, [-0.34, 0.06, 0.94]);
	return { ...f, x: [-f.x[0], -f.x[1], -f.x[2]] as V3 };
})();

/** One arm, from `from` (0 shoulder, 1 elbow) down to the fingertips. */
function armField(arm: V3[], f: Frame, upper: boolean): Field {
	const [s, e, w] = arm;
	return (x, y, z) => {
		let d = cone(x, y, z, e[0], e[1], e[2], w[0], w[1], w[2], 0.0385, 0.027);
		if (upper) d = smin(d, cone(x, y, z, s[0], s[1], s[2], e[0], e[1], e[2], 0.046, 0.0385), 0.02);
		const px = x - f.o[0];
		const py = y - f.o[1];
		const pz = z - f.o[2];
		const ly = px * f.y[0] + py * f.y[1] + pz * f.y[2];
		if (ly > -0.09) {
			const lx = px * f.x[0] + py * f.x[1] + pz * f.x[2];
			const lz = px * f.z[0] + py * f.z[1] + pz * f.z[2];
			d = smin(d, hand(lx, ly, lz), 0.012);
		}
		return d;
	};
}

export type LimbMesh = Sculpt & { shade: Float32Array };

function box(points: V3[], pad: number): { min: V3; max: V3 } {
	const min: V3 = [Infinity, Infinity, Infinity];
	const max: V3 = [-Infinity, -Infinity, -Infinity];
	for (const p of points) {
		for (let k = 0; k < 3; k++) {
			min[k] = Math.min(min[k], p[k] - pad);
			max[k] = Math.max(max[k], p[k] + pad);
		}
	}
	return { min, max };
}

/** His right arm: bare from above the elbow to the fingers. */
export function sculptArmR(cell = 0.0023): LimbMesh {
	const arm = DRESS.armR;
	const f = armField(arm, FRAME_R, true);
	const top: V3 = [lerp3(arm[0], arm[1], 0.62)[0], lerp3(arm[0], arm[1], 0.62)[1], lerp3(arm[0], arm[1], 0.62)[2]];
	const cut: Field = (x, y, z) => Math.max(f(x, y, z), y - top[1]);
	const b = box([top, arm[1], arm[2], arm[3], arm[4]], 0.075);
	const s = sculpt(cut, { ...b, cell });
	return { ...s, shade: creases(s, cut, 0.009) };
}

/** His left hand and wrist: the rest of the arm is inside the sleeve. */
export function sculptArmL(cell = 0.0023): LimbMesh {
	const arm = DRESS.armL;
	const f = armField(arm, FRAME_L, false);
	const top = lerp3(arm[1], arm[2], 0.45);
	const cut: Field = (x, y, z) => Math.max(f(x, y, z), y - top[1]);
	const b = box([top, arm[2], arm[3], arm[4]], 0.075);
	const s = sculpt(cut, { ...b, cell });
	return { ...s, shade: creases(s, cut, 0.009) };
}

function lerp3(a: V3, b: V3, t: number): V3 {
	return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/* ------------------------------------------------------------------ feet */

/** A foot's own space: x to its outer side, y up from the floor, z toward the toes. */
function footSpace(i: number): (x: number, y: number, z: number, out: V3) => V3 {
	const f = DRESS.feet[i];
	const c = Math.cos(f.turn);
	const s = Math.sin(f.turn);
	return (x, y, z, out) => {
		const px = x - f.x;
		const pz = z - f.z;
		out[0] = px * c - pz * s;
		out[1] = y;
		out[2] = px * s + pz * c;
		return out;
	};
}

/** The foot in its sock: a soft wedge with the padded sock's upturned toe. */
function sock(x: number, y: number, z: number): number {
	let d = sphere(x, y, z, 0, 0.047, -0.046, 0.034);
	d = smin(d, ellipsoid(x, y, z, 0, 0.047, 0.03, 0.039, 0.034, 0.088), 0.03);
	d = smin(d, ellipsoid(x, y, z, 0.003, 0.036, 0.112, 0.042, 0.023, 0.052), 0.03);
	d = smin(d, sphere(x, y, z, 0.002, 0.047, 0.166, 0.0105), 0.02);
	d = smin(d, cone(x, y, z, 0, 0.07, -0.03, 0, 0.22, -0.034, 0.036, 0.042), 0.03);
	return d;
}

/** The straw shoe: a woven sole, a low rim, a cap over the toes and a counter behind the heel. */
function shoe(x: number, y: number, z: number): number {
	const sole = ellipsoid(x, y, z, 0.001, 0.009, 0.05, 0.05, 0.0105, 0.134);
	const rim = 0.03 + 0.034 * step(0.07, 0.13, z) + 0.024 * step(-0.03, -0.065, z);
	const upper = smax(sock(x, y, z) - 0.0048, y - rim, 0.005);
	return Math.max(smin(sole, upper, 0.006), -y);
}

const step = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

export function sculptSock(i: number, cell = 0.003): LimbMesh {
	const to = footSpace(i);
	const q: V3 = [0, 0, 0];
	const f: Field = (x, y, z) => {
		to(x, y, z, q);
		return Math.max(sock(q[0], q[1], q[2]), q[1] - 0.2, 0.012 - q[1]);
	};
	const p = DRESS.feet[i];
	const s = sculpt(f, { min: [p.x - 0.2, 0, p.z - 0.2], max: [p.x + 0.2, 0.22, p.z + 0.24], cell });
	return { ...s, shade: creases(s, f, 0.01) };
}

export function sculptShoe(i: number, cell = 0.003): LimbMesh {
	const to = footSpace(i);
	const q: V3 = [0, 0, 0];
	const f: Field = (x, y, z) => {
		to(x, y, z, q);
		return shoe(q[0], q[1], q[2]);
	};
	// the weave: cords across the sole and the cap
	const weave: Field = (x, y, z) => {
		to(x, y, z, q);
		return shoe(q[0], q[1], q[2]) - 0.0007 * Math.sin(q[2] * 520) * Math.cos(q[0] * 240 + q[1] * 300);
	};
	const p = DRESS.feet[i];
	const s = sculpt(f, { min: [p.x - 0.2, -0.004, p.z - 0.2], max: [p.x + 0.2, 0.1, p.z + 0.24], cell, normals: weave });
	return { ...s, shade: creases(s, f, 0.008) };
}
