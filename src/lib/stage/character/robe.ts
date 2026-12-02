import * as THREE from 'three';
import { noise3, type V3 } from './field';
import { clamp01, curve, ease, lerp, merge, patch, patchNormals, shell, spline, tube, type Patch, type ShellOpts } from './sheet';

/**
 * Hallakgungi's dress as cloth: the sage-green po with its wide half sleeves, the dark teal collar
 * band crossing left over right with a white collar strip sewn on it, the dark inner robe at the
 * throat, the waist cord, the sash bow with its two long tails, the cream inner sleeve and the
 * trousers. Figure space: metres, floor at y = 0, he faces +z, his left is +x.
 *
 * Everything hangs on one surface, the robe: a tube round the body whose width, depth and centre
 * change with height. A bearing `phi` runs round it (0 the front, +π/2 his left).
 */

/** Heights and places the rest of the figure needs. */
export const DRESS = {
	hem: 0.3,
	cord: 1.083,
	/** The sash knot: its bearing on the robe and its height. */
	knot: { x: -0.022, y: 1.137 },
	/** The V of the collar. */
	v: { x: 0.004, y: 1.278 },
	/** Arm joints in the pose he is modelled in: shoulder, elbow, wrist, knuckles, fingertips. */
	armR: [
		[-0.15, 1.285, -0.017],
		[-0.24, 1.0, -0.03],
		[-0.246, 0.718, 0.022],
		[-0.24, 0.634, 0.044],
		[-0.226, 0.572, 0.062]
	] as V3[],
	armL: [
		[0.15, 1.285, -0.017],
		[0.242, 1.0, -0.04],
		[0.272, 0.73, 0.012],
		[0.27, 0.646, 0.036],
		[0.262, 0.584, 0.054]
	] as V3[],
	/** Where each leg stands: ankle, and the way the foot points. */
	feet: [
		{ x: -0.098, z: -0.012, turn: -0.27 },
		{ x: 0.094, z: 0.01, turn: 0.2 }
	]
};

/* ------------------------------------------------------------------ the robe's surface */

// height, half width, depth to the front, depth to the back, centre z
const KEYS: [number, number, number, number, number][] = [
	[0.28, 0.252, 0.215, 0.2, 0.01],
	[0.5, 0.228, 0.192, 0.178, 0.008],
	[0.7, 0.205, 0.168, 0.155, 0.006],
	[0.9, 0.18, 0.143, 0.13, 0.004],
	[1.03, 0.146, 0.114, 0.104, 0.002],
	[1.083, 0.13, 0.1, 0.09, 0],
	[1.14, 0.146, 0.11, 0.097, -0.004],
	[1.22, 0.172, 0.116, 0.103, -0.01],
	[1.275, 0.18, 0.11, 0.1, -0.014],
	[1.303, 0.17, 0.1, 0.096, -0.018],
	[1.325, 0.136, 0.088, 0.088, -0.022],
	[1.345, 0.1, 0.076, 0.078, -0.026],
	[1.37, 0.07, 0.064, 0.066, -0.03],
	[1.395, 0.057, 0.056, 0.058, -0.033],
	[1.44, 0.052, 0.05, 0.053, -0.034]
];
const KY = KEYS.map((k) => k[0]);
const RX = curve(
	KY,
	KEYS.map((k) => k[1])
);
const RF = curve(
	KY,
	KEYS.map((k) => k[2])
);
const RB = curve(
	KY,
	KEYS.map((k) => k[3])
);
const CZ = curve(
	KY,
	KEYS.map((k) => k[4])
);

/** The robe's radius at a bearing and a height, before any fold. */
export function robeBase(phi: number, y: number): number {
	const s = Math.abs(Math.sin(phi));
	const c = Math.cos(phi);
	const rz = lerp(RB(y), RF(y), ease(-0.35, 0.35, c));
	const n = 2.3;
	return 1 / Math.pow(Math.pow(s / RX(y), n) + Math.pow(Math.abs(c) / rz, n), 1 / n);
}

const pleat = (x: number) => {
	const s = Math.sin(x);
	return Math.sign(s) * Math.pow(Math.abs(s), 0.72);
};

/** How deep the skirt's folds are at a height, as a share of the radius. */
function foldDepth(y: number): number {
	if (y >= 1.09) return 0;
	return 0.004 + 0.078 * Math.pow(clamp01((1.09 - y) / 0.66), 1.1);
}

/** The folds, as a share of the radius: the skirt's pleats, the gathers under the cord, drapes on the chest. */
export function robeFold(phi: number, y: number): number {
	let f = foldDepth(y) * (pleat(9 * phi + 1.3 + 0.9 * Math.sin(2 * phi + 0.4)) * 0.6 + pleat(15 * phi + 4 + 1.1 * Math.sin(3 * phi + 1)) * 0.4);
	const bite = Math.exp(-(((y - DRESS.cord) / 0.034) ** 2));
	f += 0.011 * bite * Math.sin(31 * phi + 1.2 * Math.sin(4 * phi));
	const chest = ease(1.1, 1.19, y) * (1 - ease(1.3, 1.36, y));
	f += 0.016 * chest * (noise3(phi * 2.1 + 7, y * 8, 3.3) - 0.5) * 2;
	return f;
}

/**
 * A point of the robe: at a bearing and height, lifted off the cloth by `lift`. `over` rides the
 * crests of the folds instead of following them, for things that hang in front of the skirt.
 */
export function robePoint(phi: number, y: number, lift: number, out: V3, over = false): V3 {
	const base = robeBase(phi, y);
	const r = base * (1 + (over ? foldDepth(y) * 0.8 : robeFold(phi, y))) + lift;
	out[0] = Math.sin(phi) * r;
	out[1] = y;
	out[2] = CZ(y) + Math.cos(phi) * r;
	return out;
}

/** The bearing at which the front of the robe is `x` to his left, at a height. */
export function phiAtX(x: number, y: number, over = false): number {
	let phi = 0;
	for (let i = 0; i < 6; i++) {
		const r = robeBase(phi, y) * (1 + (over ? foldDepth(y) * 0.8 : 0));
		phi = Math.asin(Math.max(-0.999, Math.min(0.999, x / r)));
	}
	return phi;
}

// arc length down the robe's profile, so rows crowd where it turns (the shoulders) and spread down the skirt
const ARC_N = 700;
const ARC_TOP = 1.44;
const ARC_BOTTOM = 0.27;
const ARC = new Float32Array(ARC_N + 1);
{
	const dy = (ARC_TOP - ARC_BOTTOM) / ARC_N;
	for (let i = 1; i <= ARC_N; i++) {
		const y0 = ARC_TOP - (i - 1) * dy;
		const y1 = ARC_TOP - i * dy;
		ARC[i] = ARC[i - 1] + Math.hypot(dy, RX(y0) - RX(y1));
	}
}
const arcAt = (y: number) => {
	const f = clamp01((ARC_TOP - y) / (ARC_TOP - ARC_BOTTOM)) * ARC_N;
	const i = Math.min(ARC_N - 1, Math.floor(f));
	return ARC[i] + (ARC[i + 1] - ARC[i]) * (f - i);
};
const yAtArc = (s: number) => {
	let lo = 0;
	let hi = ARC_N;
	while (hi - lo > 1) {
		const mid = (lo + hi) >> 1;
		if (ARC[mid] <= s) lo = mid;
		else hi = mid;
	}
	const t = ARC[hi] > ARC[lo] ? (s - ARC[lo]) / (ARC[hi] - ARC[lo]) : 0;
	return ARC_TOP - ((lo + t) / ARC_N) * (ARC_TOP - ARC_BOTTOM);
};

/* ------------------------------------------------------------------ the collar's line */

type PY = [number, number];

/** A straight run in the front view, as stations on the robe: from (xa, ya) to (xb, yb), the first left out. */
function run(xa: number, ya: number, xb: number, yb: number, n: number): PY[] {
	const out: PY[] = [];
	for (let i = 1; i <= n; i++) {
		const t = i / n;
		const y = lerp(ya, yb, t);
		out.push([phiAtX(lerp(xa, xb, t), y), y]);
	}
	return out;
}

// The collar's neck edge and its outer edge down his left side, from the nape to the knot. The
// right side mirrors it as far as the V, then tucks under.
const NECK_L: PY[] = [[Math.PI, 1.42], [2.3, 1.418], [1.55, 1.407], [phiAtX(0.047, 1.392), 1.392], ...run(0.047, 1.392, DRESS.v.x, DRESS.v.y, 5)];
const EDGE_L: PY[] = [[Math.PI, 1.374], [2.3, 1.37], [1.62, 1.352], [phiAtX(0.094, 1.336), 1.336], ...run(0.094, 1.336, 0.064, 1.252, 5)];
const TO_KNOT_IN: PY[] = run(DRESS.v.x, DRESS.v.y, DRESS.knot.x - 0.02, DRESS.knot.y + 0.012, 3);
const TO_KNOT_OUT: PY[] = run(0.064, 1.252, DRESS.knot.x + 0.04, DRESS.knot.y + 0.004, 3);

const mirror = (list: PY[]): PY[] => list.map(([p, y]) => [2 * Math.PI - p, y]);

// one band: from the knot up his left side, round the nape, down his right side to the V and under
const BAND_IN: PY[] = [...[...NECK_L, ...TO_KNOT_IN].reverse(), ...mirror(NECK_L).slice(1), [2 * Math.PI + phiAtX(0.016, 1.256), 1.256]];
const BAND_OUT: PY[] = [...[...EDGE_L, ...TO_KNOT_OUT].reverse(), ...mirror(EDGE_L).slice(1), [2 * Math.PI + phiAtX(-0.014, 1.184), 1.184]];
/** Station numbers along the band: the left V, the nape, the right V. */
const AT_V_L = TO_KNOT_IN.length;
const AT_NAPE = AT_V_L + NECK_L.length - 1;
const AT_V_R = AT_NAPE + NECK_L.length - 1;
const BAND_N = BAND_IN.length - 1;

// the neckline as a height for each bearing, read off the collar's neck edge
const NECK_PHI: number[] = [];
const NECK_Y: number[] = [];
{
	const o: PY = [0, 0];
	const from = AT_V_L / BAND_N;
	const to = AT_NAPE / BAND_N;
	for (let i = 0; i <= 90; i++) {
		spline(BAND_IN, lerp(from, to, i / 90), o);
		if (NECK_PHI.length && o[0] <= NECK_PHI[NECK_PHI.length - 1] + 1e-5) continue;
		NECK_PHI.push(o[0]);
		NECK_Y.push(o[1]);
	}
}
const neckCurve = curve(NECK_PHI, NECK_Y);

/** The height of the robe's neck edge at a bearing: high round the nape, plunging to the V in front. */
export function neckline(phi: number): number {
	let p = phi % (2 * Math.PI);
	if (p > Math.PI) p -= 2 * Math.PI;
	if (p < -Math.PI) p += 2 * Math.PI;
	return neckCurve(Math.abs(p));
}

/* ------------------------------------------------------------------ helpers */

/** Whether a patch's du × dv points toward the body's axis, so the shell must be turned to face out. */
function facesIn(s: Patch, ref?: (x: number, y: number, z: number) => V3): boolean {
	const n = patchNormals(s);
	let dot = 0;
	for (let j = 0; j < s.nv; j += Math.max(1, s.nv >> 3)) {
		for (let i = 0; i < s.nu; i += Math.max(1, s.nu >> 2)) {
			const k = (j * s.nu + i) * 3;
			const r = ref ? ref(s.p[k], s.p[k + 1], s.p[k + 2]) : ([s.p[k], 0, s.p[k + 2] - CZ(s.p[k + 1])] as V3);
			dot += n[k] * r[0] + n[k + 1] * r[1] + n[k + 2] * r[2];
		}
	}
	return dot < 0;
}

const cloth = (s: Patch, o: ShellOpts, ref?: (x: number, y: number, z: number) => V3) => shell(s, { ...o, flip: facesIn(s, ref) });

/* ------------------------------------------------------------------ the pieces */

/** The po itself: shoulders to hem, open at the neck along the collar's line. */
export function robeBody(): THREE.BufferGeometry {
	const s = patch(300, 108, true, (u, v, out) => {
		const phi = (u - 0.5) * Math.PI * 2;
		const top = neckline(phi) - 0.007;
		// the hem dips where a fold swings out
		const hem = DRESS.hem - 0.13 * robeFold(phi, DRESS.hem);
		const y = yAtArc(lerp(arcAt(top), arcAt(hem), v));
		robePoint(phi, y, 0, out);
	});
	return shell(s, { thick: 0.003, flip: true, inner: 0.62 });
}

/**
 * One sleeve: cut straight from the body, so the shoulder's slope runs on into its top edge without
 * a seam, and it hangs off the arm as a wide flat panel to a loose cuff at the elbow. `side` is +1
 * for his left. It is swept between two lines of the front view: the top edge, out along the arm,
 * and the under edge, down the side of the body.
 */
export function sleeve(side: number): THREE.BufferGeometry {
	// [x, y] for his left; the first two stations lie inside the robe, so the sleeve grows out of the shoulder
	const TOP: [number, number][] = [
		[0.09, 1.345],
		[0.135, 1.32],
		[0.172, 1.298],
		[0.215, 1.212],
		[0.258, 1.125],
		[0.3, 1.04]
	];
	const UNDER: [number, number][] = [
		[0.06, 1.27],
		[0.09, 1.22],
		[0.118, 1.16],
		[0.134, 1.1],
		[0.142, 1.045],
		[0.146, 0.998]
	];
	const deep = curve([0, 0.3, 0.7, 1], [0.064, 0.076, 0.074, 0.066]);
	const o: [number, number] = [0, 0];
	const i: [number, number] = [0, 0];
	// a flattened ring: the front and back of the sleeve are nearly flat, its top edge a soft fold
	const flat = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), 0.8);
	const s = patch(84, 46, true, (u, v, out) => {
		const a = u * Math.PI * 2;
		spline(TOP, v, o);
		spline(UNDER, v, i);
		const cx = (o[0] + i[0]) / 2;
		const cy = (o[1] + i[1]) / 2;
		const ax = (o[0] - i[0]) / 2;
		const ay = (o[1] - i[1]) / 2;
		// long folds from the shoulder to the cuff, deeper on the hanging side
		const hang = 0.5 - 0.5 * Math.cos(a);
		const fold = 1 + ease(0.3, 1, v) * (0.035 + 0.04 * hang) * (0.6 * Math.sin(4 * a + 0.7 + side) + 0.4 * Math.sin(7 * a + 2.1 - side));
		const ca = flat(Math.cos(a)) * fold;
		const sa = flat(Math.sin(a)) * fold;
		// the cuff's edge wanders with the folds
		const wander = ease(0.6, 1, v) * 0.012 * Math.sin(3 * a + 1.3 * side);
		out[0] = side * (cx + ax * ca);
		out[1] = cy + ay * ca - wander;
		out[2] = lerp(-0.02, -0.016, v) + (side > 0 ? -0.006 : 0) * v + deep(v) * sa;
	});
	return cloth(s, { thick: 0.003, inner: 0.66, uvAt: [side > 0 ? 3.1 : 5.3, 0.4] }, (x) => [x, 0, 0]);
}

/** The lift of the collar band along its run: his left side lies over the right where they cross. */
const bandLift = (t: number) => lerp(0.004, 0.001, ease(AT_NAPE - 1.5, AT_NAPE + 1.5, t * BAND_N));

function bandStrip(t0: number, t1: number, w0: number, w1: number, lift: number, nv: number, o: ShellOpts): THREE.BufferGeometry {
	const a: PY = [0, 0];
	const b: PY = [0, 0];
	const s = patch(6, nv, false, (u, v, out) => {
		const t = lerp(t0, t1, v);
		spline(BAND_IN, t, a);
		spline(BAND_OUT, t, b);
		const w = lerp(w0, w1, u);
		robePoint(lerp(a[0], b[0], w), lerp(a[1], b[1], w), bandLift(t) + lift, out);
	});
	return cloth(s, o);
}

/** The dark teal collar band, all the way round. */
export function collarBand(): THREE.BufferGeometry {
	return bandStrip(0, 1, -0.02, 1, 0, 150, { thick: 0.0014, uvAt: [1.7, 0.2] });
}

/** The white strip sewn along the collar's neck edge: it stops square where the collar crosses. */
export function collarWhite(): THREE.BufferGeometry {
	return bandStrip((AT_V_L - 0.25) / BAND_N, (AT_V_R + 0.6) / BAND_N, -0.035, 0.56, 0.0014, 130, { thick: 0.0012, uvAt: [0.3, 2.2] });
}

/** The dark inner robe, seen in the V between the collars: it sits just under the po and hugs the base of the neck. */
export function innerRobe(): THREE.BufferGeometry {
	const s = patch(48, 14, false, (u, v, out) => {
		const phi = lerp(-1.5, 1.5, u);
		// its own neck is higher and closer than the po's: a dark wedge shows inside the collar
		const top = 1.34 + 0.058 * Math.pow(clamp01(Math.abs(phi - 0.02) / 0.8), 1.25);
		const y = lerp(top, 1.235, v);
		robePoint(phi, y, -0.0075, out);
	});
	return cloth(s, { thick: 0.002, uvAt: [4.4, 1.1] });
}

/** The thin dark cord round the waist. */
export function waistCord(): THREE.BufferGeometry {
	const s = tube(
		10,
		180,
		(v, c, r) => {
			const phi = v * Math.PI * 2;
			robePoint(phi, DRESS.cord - 0.004 * Math.cos(phi) + 0.003 * Math.sin(3 * phi), 0.0015, c);
			r[0] = 0.0052;
			r[1] = 0.0056;
		},
		[0, 1, 0]
	);
	return shell(s, { uvAt: [0.9, 3.3] });
}

/** The knot's place in space, and the directions along the robe there: to his left, up, outward. */
function knotFrame(): { k: V3; e1: V3; e3: V3 } {
	const phi = phiAtX(DRESS.knot.x, DRESS.knot.y);
	const k = robePoint(phi, DRESS.knot.y, 0.012, [0, 0, 0]);
	return { k, e1: [Math.cos(phi), 0, -Math.sin(phi)], e3: [Math.sin(phi), 0, Math.cos(phi)] };
}

/** The sash's knot: a small tight wrap. */
export function sashKnot(): THREE.BufferGeometry {
	const { k, e1 } = knotFrame();
	const s = tube(
		20,
		15,
		(v, c, r) => {
			const h = 1 - 2 * v;
			c[0] = k[0];
			c[1] = k[1] + h * 0.025;
			c[2] = k[2];
			const w = Math.sqrt(Math.max(0, 1 - h * h * 0.92));
			r[0] = 0.021 * w;
			r[1] = 0.0145 * w;
		},
		e1
	);
	return shell(s, { capStart: true, capEnd: true, uvAt: [2.6, 0.7] });
}

/** The bow's one big loop, out to his left and drooping. */
export function sashLoop(): THREE.BufferGeometry {
	const { k, e1, e3 } = knotFrame();
	// along the robe, off the robe, ribbon width
	const line: V3[] = [
		[0.004, 0.012, 0.026],
		[0.04, 0.03, 0.05],
		[0.088, 0.038, 0.064],
		[0.122, 0.03, 0.062],
		[0.137, 0.016, 0.056],
		[0.126, 0.004, 0.056],
		[0.09, 0.0, 0.058],
		[0.045, 0.002, 0.046],
		[0.004, 0.004, 0.024]
	];
	const q: V3 = [0, 0, 0];
	const s = patch(7, 54, false, (u, v, out) => {
		spline(line, v, q);
		const along = q[0];
		const off = q[1] + 0.005 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
		const up = (0.5 - u) * q[2] - 0.3 * along - 0.5 * along * along + 0.006 * Math.sin(v * 9 + u * 3);
		out[0] = k[0] + e1[0] * along + e3[0] * off;
		out[1] = k[1] + up + 0.004;
		out[2] = k[2] + e1[2] * along + e3[2] * off;
	});
	// the outside of the loop faces away from the body on its front run
	const n = patchNormals(s);
	const at = (12 * s.nu + 3) * 3;
	const flip = n[at] * e3[0] + n[at + 2] * e3[2] < 0;
	return shell(s, { thick: 0.0022, flip, inner: 0.3, uvAt: [3.9, 0.1] });
}

/**
 * One of the sash's two tails, hanging from the knot down the front of the skirt. `x0`/`x1` are
 * where its middle starts and ends, `end` the height it reaches, `lift` how far off the skirt it rides.
 */
export function sashTail(x0: number, x1: number, end: number, lift: number, seed: number): THREE.BufferGeometry {
	const top = DRESS.knot.y - 0.012;
	const s = patch(9, 70, false, (u, v, out) => {
		const w = u - 0.5;
		const cut = end + 0.03 * w * (seed > 1 ? -1 : 1);
		const y = lerp(top, cut, v);
		const drop = top - y;
		const width = lerp(0.028, 0.047, ease(0, 0.09, drop)) + 0.009 * clamp01(drop / 0.7);
		const x = lerp(x0, x1, Math.pow(v, 0.8)) + w * width + 0.006 * Math.sin(drop * 7 + seed);
		const phi = phiAtX(x, y, true);
		// a long fold or two running down the ribbon
		const wave = 0.0045 * Math.sin(w * 7 + drop * 5 + seed * 2.3) * ease(0.02, 0.2, drop) + 0.01 * (1 - ease(0, 0.08, drop));
		robePoint(phi, y, lift + wave, out, true);
	});
	return cloth(s, { thick: 0.0022, inner: 0.35, uvAt: [seed * 1.9, 0.5] });
}

/**
 * The cream inner sleeve on his left arm: it comes out of the green sleeve and falls loose to the
 * wrist, hiding most of the hand.
 */
export function innerSleeve(): THREE.BufferGeometry {
	const arm = DRESS.armL;
	const path: V3[] = [
		[lerp(arm[0][0], arm[1][0], 0.55), lerp(arm[0][1], arm[1][1], 0.55), lerp(arm[0][2], arm[1][2], 0.55)],
		[arm[1][0] + 0.008, arm[1][1], arm[1][2] - 0.004],
		[lerp(arm[1][0], arm[2][0], 0.5) + 0.006, lerp(arm[1][1], arm[2][1], 0.5), lerp(arm[1][2], arm[2][2], 0.5)],
		[arm[2][0], arm[2][1] - 0.035, arm[2][2] + 0.004]
	];
	const r = curve([0, 0.35, 0.7, 1], [0.05, 0.062, 0.06, 0.04]);
	const s = tube(
		48,
		40,
		(v, c, rr) => {
			spline(path, v, c);
			rr[0] = r(v);
			rr[1] = r(v) * 1.05;
		},
		[1, 0, 0],
		// creases round the elbow and a few long folds
		(a, v) => 1 + 0.07 * Math.sin(5 * a + 1) * ease(0.1, 0.6, v) + 0.035 * Math.sin(v * 26 + 2 * Math.sin(a)) * (1 - ease(0.75, 1, v))
	);
	return shell(s, { thick: 0.0025, inner: 0.6, uvAt: [6.1, 1.4] });
}

/** The rolled cuff of the inner sleeve on his right arm, pushed up above the elbow. */
export function rolledCuff(): THREE.BufferGeometry {
	const arm = DRESS.armR;
	const at = (t: number, o: V3) => {
		o[0] = lerp(arm[0][0], arm[1][0], t);
		o[1] = lerp(arm[0][1], arm[1][1], t);
		o[2] = lerp(arm[0][2], arm[1][2], t);
		return o;
	};
	const s = tube(
		32,
		12,
		(v, c, r) => {
			at(lerp(0.78, 0.99, v), c);
			const fat = 0.05 + 0.007 * Math.sin(Math.PI * v) + 0.002 * Math.sin(v * 19);
			r[0] = fat;
			r[1] = fat;
		},
		[-1, 0, 0]
	);
	return shell(s, { thick: 0.004, inner: 0.6, uvAt: [7.7, 0.3] });
}

/** One trouser leg: full, gathered in at the ankle. `i` is 0 for his right. */
export function trouser(i: number): THREE.BufferGeometry {
	const f = DRESS.feet[i];
	const r = curve([0, 0.45, 0.72, 0.93, 1], [0.1, 0.094, 0.088, 0.054, 0.05]);
	const s = tube(
		44,
		34,
		(v, c, rr) => {
			const y = lerp(0.6, 0.118, v);
			c[0] = f.x * lerp(0.92, 1, v);
			c[1] = y;
			c[2] = f.z * v + 0.004;
			rr[0] = r(v);
			rr[1] = r(v) * 1.06;
		},
		[1, 0, 0],
		(a, v) => 1 + 0.055 * ease(0.4, 0.9, v) * Math.sin(8 * a + i * 2) + 0.03 * Math.sin(v * 30 + 3 * Math.sin(a + i)) * ease(0.3, 0.7, v) * (1 - ease(0.9, 1, v))
	);
	return shell(s, { thick: 0.0025, inner: 0.6, uvAt: [8.3 + i, 0.9] });
}

/** Every piece of one colour as one geometry. */
export const join = merge;
