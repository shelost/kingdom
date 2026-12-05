import * as THREE from 'three';
import { noise3, type V3 } from './field';
import { JOINTS } from './rig';
import { clamp01, curve, ease, lerp, merge, patch, patchNormals, shell, spline, tube, type Patch, type ShellOpts } from './sheet';

/**
 * Hallakgungi's dress as cloth, cut for the fitted body (rig.ts): the sage-green po (포) with its
 * wide half sleeves; the dark teal git (깃) crossing left over right, the right-hand closing (우임)
 * of all later hanbok, with the white dongjeong (동정) sewn along its neck edge; the dark inner robe
 * at the throat; the outer front panel's free edge (겉섶) running from the tie to the hem; the thin
 * waist cord (세조대); the goreum (고름) tied the Korean way, one loop and two tails; the cream
 * inner sleeve; and the baji (바지), full in the leg and bound at the ankle with daenim (대님).
 * Figure space: metres, floor at y = 0, he faces +z, his left is +x.
 *
 * Everything hangs on one surface, the robe: a tube round the body whose width, depth and centre
 * change with height. A bearing `phi` runs round it (0 the front, +π/2 his left).
 */

/** Heights and places the rest of the figure needs. */
const arm = (x: '_l' | '_r'): V3[] => [JOINTS[`upperarm${x}`], JOINTS[`lowerarm${x}`], JOINTS[`hand${x}`], JOINTS[`middle_01${x}`], JOINTS[`middle_tip${x}`]];
/** A foot's own space starts under the instep: a little ahead of the ankle, along the way the foot points. */
const foot = (x: '_l' | '_r') => {
	const a = JOINTS[`foot${x}`];
	const b = JOINTS[`ball${x}`];
	const turn = Math.atan2(b[0] - a[0], b[2] - a[2]);
	return { x: a[0] + 0.03 * Math.sin(turn), z: a[2] + 0.03 * Math.cos(turn), turn };
};

export const DRESS = {
	hem: 0.3,
	cord: 1.075,
	/** The goreum's knot: where it lies across the front, and its height. */
	knot: { x: -0.024, y: 1.128 },
	/** The V of the collar. */
	v: { x: 0.004, y: 1.25 },
	/** Arm joints as he stands, from the fitted body: shoulder, elbow, wrist, knuckles, fingertips. */
	armR: arm('_r'),
	armL: arm('_l'),
	/** Where each leg stands, and the way the foot points: his right, then his left. */
	feet: [foot('_r'), foot('_l')],
	/** The ankles, where the trousers are bound. */
	ankles: [JOINTS.foot_r, JOINTS.foot_l]
};

/* ------------------------------------------------------------------ the robe's surface */

// height, half width, depth to the front, depth to the back, centre z
const KEYS: [number, number, number, number, number][] = [
	[0.28, 0.238, 0.205, 0.192, 0.008],
	[0.5, 0.216, 0.184, 0.172, 0.006],
	[0.7, 0.194, 0.162, 0.15, 0.004],
	[0.9, 0.172, 0.14, 0.128, 0.002],
	[1.02, 0.146, 0.116, 0.108, 0],
	[1.075, 0.132, 0.104, 0.096, -0.002],
	[1.13, 0.146, 0.11, 0.1, -0.004],
	[1.2, 0.168, 0.114, 0.104, -0.008],
	[1.244, 0.181, 0.108, 0.102, -0.012],
	// the shoulders: a boy's, nearly level from the neck out to the point of the shoulder
	[1.268, 0.185, 0.098, 0.098, -0.016],
	[1.286, 0.17, 0.088, 0.092, -0.02],
	[1.3, 0.138, 0.078, 0.084, -0.024],
	[1.312, 0.104, 0.068, 0.074, -0.028],
	[1.322, 0.076, 0.06, 0.064, -0.03],
	[1.334, 0.06, 0.054, 0.057, -0.032],
	[1.38, 0.053, 0.049, 0.052, -0.034]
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
	const top = DRESS.cord + 0.007;
	if (y >= top) return 0;
	return 0.004 + 0.074 * Math.pow(clamp01((top - y) / 0.66), 1.1);
}

/** The folds, as a share of the radius: the skirt's pleats, the gathers under the cord, drapes on the chest. */
export function robeFold(phi: number, y: number): number {
	// a few broad folds and some lesser ones between them: cloth hanging from a tie, not a pleated skirt
	let f = foldDepth(y) * (pleat(7 * phi + 1.3 + 0.9 * Math.sin(2 * phi + 0.4)) * 0.66 + pleat(13 * phi + 4 + 1.1 * Math.sin(3 * phi + 1)) * 0.34);
	const bite = Math.exp(-(((y - DRESS.cord) / 0.034) ** 2));
	f += 0.011 * bite * Math.sin(31 * phi + 1.2 * Math.sin(4 * phi));
	const chest = ease(1.09, 1.18, y) * (1 - ease(1.25, 1.3, y));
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
const ARC_TOP = 1.38;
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
const NECK_L: PY[] = [[Math.PI, 1.355], [2.3, 1.352], [1.55, 1.34], [phiAtX(0.045, 1.325), 1.325], ...run(0.045, 1.325, DRESS.v.x, DRESS.v.y, 5)];
const EDGE_L: PY[] = [[Math.PI, 1.311], [2.3, 1.307], [1.62, 1.289], [phiAtX(0.09, 1.272), 1.272], ...run(0.09, 1.272, 0.064, 1.222, 5)];
const TO_KNOT_IN: PY[] = run(DRESS.v.x, DRESS.v.y, DRESS.knot.x - 0.02, DRESS.knot.y + 0.012, 3);
const TO_KNOT_OUT: PY[] = run(0.064, 1.222, DRESS.knot.x + 0.04, DRESS.knot.y + 0.004, 3);

const mirror = (list: PY[]): PY[] => list.map(([p, y]) => [2 * Math.PI - p, y]);

// one band: from the knot up his left side, round the nape, down his right side to the V and under
const BAND_IN: PY[] = [...[...NECK_L, ...TO_KNOT_IN].reverse(), ...mirror(NECK_L).slice(1), [2 * Math.PI + phiAtX(0.016, 1.228), 1.228]];
const BAND_OUT: PY[] = [...[...EDGE_L, ...TO_KNOT_OUT].reverse(), ...mirror(EDGE_L).slice(1), [2 * Math.PI + phiAtX(-0.014, 1.16), 1.16]];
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
		[0.085, 1.302],
		[0.13, 1.292],
		[0.172, 1.28],
		[0.214, 1.205],
		[0.254, 1.105],
		[0.29, 0.99]
	];
	const UNDER: [number, number][] = [
		[0.06, 1.235],
		[0.09, 1.19],
		[0.116, 1.135],
		[0.132, 1.076],
		[0.14, 1.014],
		[0.144, 0.954]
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
		const top = 1.288 + 0.04 * Math.pow(clamp01(Math.abs(phi - 0.02) / 0.8), 1.25);
		const y = lerp(top, 1.205, v);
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
		const width = lerp(0.026, 0.04, ease(0, 0.09, drop)) + 0.006 * clamp01(drop / 0.7);
		const x = lerp(x0, x1, Math.pow(v, 0.8)) + w * width + 0.006 * Math.sin(drop * 7 + seed);
		const phi = phiAtX(x, y, true);
		// a long fold or two running down the ribbon
		const wave = 0.0045 * Math.sin(w * 7 + drop * 5 + seed * 2.3) * ease(0.02, 0.2, drop) + 0.01 * (1 - ease(0, 0.08, drop));
		robePoint(phi, y, lift + wave, out, true);
	});
	return cloth(s, { thick: 0.0022, inner: 0.35, uvAt: [seed * 1.9, 0.5] });
}

/**
 * The outer front panel's free edge (겉섶): the left front lies over the right, and its edge shows
 * as one line from the tie down to the hem, a little to his right of the middle. It is a strip laid
 * on the skirt, proud of it along that edge and dying into it on the other side.
 */
export function seopEdge(): THREE.BufferGeometry {
	const top = DRESS.knot.y - 0.02;
	const s = patch(9, 80, false, (u, v, out) => {
		const y = lerp(top, DRESS.hem + 0.004, v);
		const edge = lerp(DRESS.knot.x - 0.006, -0.07, Math.pow(v, 0.9));
		const x = edge + u * 0.06;
		robePoint(phiAtX(x, y), y, lerp(0.0034, 0.0003, ease(0, 1, u)) * ease(0, 0.06, v), out);
	});
	return cloth(s, { thick: 0.0012, uvAt: [2.2, 0.6] });
}

/**
 * The cream inner sleeve on his left arm: the jeogori's, coming out of the po's half sleeve and
 * falling loose to the wrist.
 */
export function innerSleeve(): THREE.BufferGeometry {
	const arm = DRESS.armL;
	const path: V3[] = [
		[lerp(arm[0][0], arm[1][0], 0.5), lerp(arm[0][1], arm[1][1], 0.5), lerp(arm[0][2], arm[1][2], 0.5)],
		[arm[1][0] + 0.004, arm[1][1], arm[1][2] - 0.004],
		[lerp(arm[1][0], arm[2][0], 0.5) + 0.004, lerp(arm[1][1], arm[2][1], 0.5), lerp(arm[1][2], arm[2][2], 0.5)],
		[arm[2][0], arm[2][1] + 0.012, arm[2][2] + 0.002]
	];
	const r = curve([0, 0.35, 0.7, 1], [0.046, 0.053, 0.05, 0.038]);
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
			at(lerp(0.76, 0.97, v), c);
			const fat = 0.044 + 0.007 * Math.sin(Math.PI * v) + 0.002 * Math.sin(v * 19);
			r[0] = fat;
			r[1] = fat;
		},
		[-1, 0, 0]
	);
	return shell(s, { thick: 0.004, inner: 0.6, uvAt: [7.7, 0.3] });
}

const LEGS = [
	[JOINTS.thigh_r, JOINTS.calf_r, JOINTS.foot_r],
	[JOINTS.thigh_l, JOINTS.calf_l, JOINTS.foot_l]
];
/** The leg's own line at a height: hip to knee to ankle. */
function legAt(i: number, y: number, out: V3): V3 {
	const [h, k, a] = LEGS[i];
	const [p, q] = y > k[1] ? [h, k] : [k, a];
	const t = (p[1] - y) / (p[1] - q[1]);
	out[0] = lerp(p[0], q[0], t);
	out[1] = y;
	out[2] = lerp(p[2], q[2], t);
	return out;
}
/** How high the trousers are bound. */
const BOUND = 0.05;

/** One leg of the baji: full, and gathered in where the daenim binds it above the ankle. `i` is 0 for his right. */
export function trouser(i: number): THREE.BufferGeometry {
	const low = DRESS.ankles[i][1] + BOUND - 0.004;
	const r = curve([0, 0.45, 0.72, 0.92, 1], [0.098, 0.093, 0.088, 0.058, 0.046]);
	const s = tube(
		44,
		34,
		(v, c, rr) => {
			legAt(i, lerp(0.6, low, v), c);
			c[2] += 0.004;
			rr[0] = r(v);
			rr[1] = r(v) * 1.06;
		},
		[1, 0, 0],
		// the fullness falls in folds onto the binding
		(a, v) => 1 + 0.06 * ease(0.4, 0.86, v) * (1 - ease(0.9, 1, v)) * Math.sin(7 * a + i * 2) + 0.03 * Math.sin(v * 30 + 3 * Math.sin(a + i)) * ease(0.3, 0.7, v) * (1 - ease(0.9, 1, v))
	);
	return shell(s, { thick: 0.0025, inner: 0.6, uvAt: [8.3 + i, 0.9] });
}

/** The daenim: a flat tie bound twice round the trouser leg above the ankle, knotted on the outer side, its two ends hanging. */
export function daenim(i: number): THREE.BufferGeometry {
	const side = i === 0 ? -1 : 1;
	const y0 = DRESS.ankles[i][1] + BOUND;
	const c0 = legAt(i, y0, [0, 0, 0]);
	c0[2] += 0.004;
	const band = tube(
		28,
		10,
		(v, c, rr) => {
			c[0] = c0[0];
			c[1] = y0 + lerp(0.013, -0.013, v);
			c[2] = c0[2];
			const swell = 0.0492 + 0.0022 * Math.sin(Math.PI * v) + 0.0008 * Math.sin(v * Math.PI * 4);
			rr[0] = swell;
			rr[1] = swell * 1.06;
		},
		[1, 0, 0]
	);
	const list = [shell(band, { thick: 0.002, uvAt: [9.4 + i, 0.2] })];
	// the knot and two short ends, on the outside of the leg and a little forward
	const kx = c0[0] + side * 0.05;
	const kz = c0[2] + 0.02;
	const knot = tube(
		12,
		8,
		(v, c, rr) => {
			const h = 1 - 2 * v;
			c[0] = kx;
			c[1] = y0 + h * 0.009;
			c[2] = kz;
			const w = Math.sqrt(Math.max(0, 1 - h * h * 0.9));
			rr[0] = 0.008 * w;
			rr[1] = 0.0065 * w;
		},
		[0, 0, 1]
	);
	list.push(shell(knot, { capStart: true, capEnd: true, uvAt: [9.9 + i, 0.6] }));
	for (const [dz, len] of [
		[0.012, 0.05],
		[-0.008, 0.038]
	]) {
		const end = patch(4, 10, false, (u, v, out) => {
			out[0] = kx + side * (0.004 + 0.012 * v * v);
			out[1] = y0 - 0.004 - len * v;
			out[2] = kz + dz * v + (u - 0.5) * lerp(0.011, 0.016, v);
		});
		list.push(shell(end, { thick: 0.0014, flip: side < 0, inner: 0.4, uvAt: [9.1 + i + dz, 0.8] }));
	}
	return merge(list);
}

/** Every piece of one colour as one geometry. */
export const join = merge;
