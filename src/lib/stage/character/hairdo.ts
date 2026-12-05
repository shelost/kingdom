import * as THREE from 'three';
import { noise3, type V3 } from './field';
import { HEAD, hairMass, headSkin, skull } from './head';
import { curve, lerp, merge, patch, shell, spline, tube } from './sheet';

/**
 * What sits on and hangs from the head, in head space: the black cloth band tied at the back, the
 * loose strands at the temples, the long lock down behind his right shoulder, the stray hairs of
 * the topknot.
 */

const AXIS_Z = -0.006;

/** How far out the head's surface (skin or hair) is at a bearing and a height: marched in from outside. */
function radiusAt(theta: number, y: number): number {
	const sx = Math.sin(theta);
	const cz = Math.cos(theta);
	let r = 0.17;
	for (let i = 0; i < 60; i++) {
		const x = sx * r;
		const z = AXIS_Z + cz * r;
		const d = Math.min(headSkin(x, y, z), hairMass(x, y, z));
		if (d < 0.00015) break;
		r -= d * 0.85;
	}
	return r;
}

/** The band: flat black cloth round the head, low on the brow, a little lower still at the back. */
export function headband(): THREE.BufferGeometry {
	const B = HEAD.band;
	const s = patch(220, 10, true, (u, v, out) => {
		const th = u * Math.PI * 2;
		const back = 0.5 - 0.5 * Math.cos(th);
		const mid = lerp(B.front, B.back, back);
		const half = B.half * lerp(1, 0.86, back);
		// cloth, not a hoop: its edges wander a little and it wrinkles where it is pulled
		const wander = 0.0011 * Math.sin(th * 5 + 0.7) + 0.0008 * Math.sin(th * 11 + 2.1);
		const y = mid + (0.5 - v) * 2 * half + wander * (v < 0.5 ? 1 : 0.6);
		// (one girth from edge to edge, taken at its middle: a tied band does not follow every swell of the hair)
		const r = radiusAt(th, mid) + 0.0014 + 0.001 * noise3(th * 7 + 1, y * 70, 2.2) + 0.0006 * Math.sin(v * Math.PI * 3 + th * 9);
		out[0] = Math.sin(th) * r;
		out[1] = y;
		out[2] = AXIS_Z + Math.cos(th) * r;
	});
	return shell(s, { thick: 0.0016, flip: true, inner: 0.5, uvAt: [0.4, 0.1] });
}

/** Where the band is knotted, at the back of the head. */
const KNOT: V3 = (() => {
	const y = HEAD.band.back - 0.002;
	return [0, y, AXIS_Z - radiusAt(Math.PI, y) - 0.006];
})();

/** The knot and the band's two ends hanging from it. */
export function bandTails(): THREE.BufferGeometry {
	const list: THREE.BufferGeometry[] = [];
	const knot = tube(
		14,
		9,
		(v, c, r) => {
			const h = 1 - 2 * v;
			c[0] = KNOT[0];
			c[1] = KNOT[1] + h * 0.0105;
			c[2] = KNOT[2];
			const w = Math.sqrt(Math.max(0, 1 - h * h * 0.9));
			r[0] = 0.013 * w;
			r[1] = 0.0075 * w;
		},
		[1, 0, 0]
	);
	list.push(shell(knot, { capStart: true, capEnd: true }));
	const tail = (side: number, len: number, seed: number) => {
		const path: V3[] = [
			[side * 0.006, KNOT[1] - 0.004, KNOT[2] - 0.002],
			[side * 0.02, KNOT[1] - len * 0.3, KNOT[2] + 0.004],
			[side * 0.031, KNOT[1] - len * 0.65, KNOT[2] + 0.009],
			[side * 0.04, KNOT[1] - len, KNOT[2] + 0.014]
		];
		const c: V3 = [0, 0, 0];
		const s = patch(5, 22, false, (u, v, out) => {
			spline(path, v, c);
			const w = (u - 0.5) * lerp(0.016, 0.026, Math.min(1, v * 3)) * (1 + 0.1 * Math.sin(v * 6 + seed));
			out[0] = c[0] + w * Math.cos(0.5 * side + v * 0.8 * side);
			out[1] = c[1] + 0.004 * (u - 0.5) * side;
			out[2] = c[2] + w * Math.sin(0.5 * side + v * 0.8 * side) - 0.002 * Math.sin(v * 11 + seed);
		});
		list.push(shell(s, { thick: 0.0014, inner: 0.4, uvAt: [seed, 0.6] }));
	};
	tail(-1, 0.17, 1.3);
	tail(1, 0.135, 2.9);
	return merge(list);
}

/** A lock of hair along a path: flat, tapering, combed. `wide` and `deep` are its half sizes at the root. */
function lock(path: V3[], wide: number, deep: number, taper: (v: number) => number, nu: number, nv: number, seed: number): THREE.BufferGeometry {
	const c: V3 = [0, 0, 0];
	const s = tube(
		nu,
		nv,
		(v, cc, r) => {
			spline(path, v, cc);
			const k = taper(v);
			r[0] = wide * k;
			r[1] = deep * k;
		},
		// the wide way lies along the head or the back, square to the line out from the body
		(v) => {
			spline(path, v, c);
			const l = Math.hypot(c[0], c[2] + 0.03) || 1;
			return [(c[2] + 0.03) / l, 0, -c[0] / l];
		},
		(a, v) => 1 + 0.1 * Math.sin(5 * a + v * 4 + seed) + 0.05 * Math.sin(11 * a + seed * 2)
	);
	return shell(s, { capStart: true, capEnd: true, uvAt: [seed, 0.2] });
}

/** The long lock: out from under the band at the back, behind his right ear and down over the shoulder blade. */
export function backLock(): THREE.BufferGeometry {
	const path: V3[] = [
		[-0.02, 0.012, -0.098],
		[-0.045, -0.05, -0.093],
		[-0.068, -0.1, -0.092],
		[-0.085, -0.15, -0.108],
		[-0.1, -0.2, -0.128],
		[-0.108, -0.26, -0.134],
		[-0.112, -0.325, -0.132]
	];
	const taper = curve([0, 0.12, 0.55, 0.85, 1], [0.7, 1, 0.86, 0.5, 0.08]);
	return lock(path, 0.019, 0.0095, taper, 14, 40, 0.7);
}

/** The front of the head at (x, y), stood off by `off`: where a lock that lies on the brow runs. */
function onBrow(x: number, y: number, off: number): V3 {
	let lo = 0;
	let hi = 0.16;
	for (let i = 0; i < 24; i++) {
		const mid = (lo + hi) / 2;
		if (skull(x, y, mid) < off) lo = mid;
		else hi = mid;
	}
	return [x, y, lo];
}

/**
 * The fringe: hair too short for the knot, parted in the middle and fallen out from under the band
 * across the brow to each temple. Uneven: his left side is the fuller.
 */
export function fringe(): THREE.BufferGeometry {
	const list: THREE.BufferGeometry[] = [];
	const taper = curve([0, 0.15, 0.6, 1], [0.75, 1, 0.7, 0.06]);
	const one = (pts: [number, number][], wide: number, off: number, seed: number) => {
		const path = pts.map(([x, y], i) => onBrow(x, y, off + 0.0015 * i));
		list.push(lock(path, wide, 0.0026, taper, 8, 22, seed));
	};
	for (const s of [1, -1]) {
		const k = s > 0 ? 1 : 0.86;
		// from the parting, over the end of the brow
		one([[s * 0.01, 0.066], [s * 0.026, 0.05 ], [s * 0.046, 0.034 * k], [s * 0.06, 0.016 * k]], 0.0062 * k, 0.004, 1.3 + s);
		// outside it, down in front of the temple
		one([[s * 0.036, 0.064], [s * 0.052, 0.044], [s * 0.064, 0.02 * k], [s * 0.069, -0.012 * k]], 0.0055 * k, 0.0045, 2.1 + s);
		// a thin one between them
		one([[s * 0.024, 0.066], [s * 0.04, 0.05], [s * 0.054, 0.036 * k]], 0.003, 0.0062, 3.4 + s);
	}
	return merge(list);
}

/** The strand paths at one temple (`side` +1 his left), root to tip. */
export function strandPaths(side: number): V3[][] {
	const s = side;
	// his right side hangs closer to the cheek, his left is blown a little clear of it and falls longer
	const out = s > 0 ? 0.004 : 0;
	const far = s > 0 ? 1 : 0.8;
	return [
		// the long one, in front of the ear and down toward the jaw
		[
			[s * 0.066, 0.068, 0.04],
			[s * (0.076 + out), -0.004 * far, 0.052],
			[s * (0.08 + out), -0.045 * far, 0.049],
			[s * (0.083 + out * 2), -0.085 * far, 0.044],
			[s * (0.086 + out * 2), -0.118 * far, 0.041]
		],
		// beside the eye, to the cheek
		[
			[s * 0.058, 0.045, 0.06],
			[s * (0.0625 + out), 0.006, 0.0675],
			[s * (0.0615 + out), -0.028 * far, 0.0665],
			[s * (0.06 + out * 2), -0.058 * far, 0.064]
		],
		// behind the ear, to the neck
		[
			[s * 0.072, 0.066, 0.016],
			[s * (0.087 + out), 0.004, 0.02],
			[s * (0.096 + out * 2), -0.04 * far, 0.014],
			[s * (0.1 + out * 3), -0.088 * far, 0.011]
		],
		// a short one over the brow's end
		[
			[s * 0.05, 0.046, 0.071],
			[s * (0.0555 + out), 0.016, 0.078],
			[s * (0.056 + out), -0.01, 0.0785]
		]
	];
}

/** The loose strands at one temple, as thin tapering hairs. */
export function templeStrands(side: number): THREE.BufferGeometry {
	const list: THREE.BufferGeometry[] = [];
	const thick = [0.0015, 0.0016, 0.0012, 0.0012];
	strandPaths(side).forEach((path, i) => {
		// two a side: one in front of the ear, one behind it. (The others crossed the brow and the cheek like a comb's teeth.)
		if (i !== 0 && i !== 2) return;
		const s = tube(
			6,
			Math.max(10, path.length * 6),
			(v, c, r) => {
				spline(path, v, c);
				r[0] = thick[i] * (1 - 0.72 * v) * 1.15;
				r[1] = thick[i] * (1 - 0.72 * v);
			},
			[0, 0, 1]
		);
		list.push(shell(s, { capStart: true, capEnd: true, uvAt: [i * 1.1, side] }));
	});
	return merge(list);
}

/** Stray hairs standing out of the topknot and off the crown. */
export function knotWisps(): THREE.BufferGeometry {
	const list: THREE.BufferGeometry[] = [];
	const K = HEAD.knot;
	const wisps: [V3, V3, number][] = [
		[[0.004, 0.012, 0.004], [0.3, 0.9, 0.5], 0.04],
		[[-0.008, 0.014, -0.004], [-0.5, 0.85, 0.2], 0.034],
		[[0.01, 0.01, -0.01], [0.7, 0.6, -0.3], 0.03],
		[[-0.004, 0.012, -0.012], [-0.2, 0.75, -0.7], 0.038],
		[[0.0, 0.016, 0.0], [0.05, 1, 0.1], 0.03],
		[[-0.012, 0.006, 0.008], [-0.8, 0.45, 0.5], 0.026],
		[[0.012, 0.004, 0.01], [0.75, 0.4, 0.6], 0.03],
		[[0.002, 0.002, 0.018], [0.1, 0.5, 0.95], 0.036],
		[[-0.006, -0.002, 0.016], [-0.35, 0.35, 0.9], 0.03]
	];
	wisps.forEach(([from, dir, len], i) => {
		const l = Math.hypot(dir[0], dir[1], dir[2]);
		const d: V3 = [dir[0] / l, dir[1] / l, dir[2] / l];
		const s = tube(
			5,
			8,
			(v, c, r) => {
				c[0] = K[0] + from[0] + d[0] * len * v + 0.008 * v * v * Math.sin(i * 2.1);
				c[1] = K[1] + from[1] + d[1] * len * v - 0.01 * v * v;
				c[2] = K[2] + from[2] + d[2] * len * v + 0.008 * v * v * Math.cos(i * 1.7);
				r[0] = 0.0023 * (1 - 0.8 * v);
				r[1] = 0.0015 * (1 - 0.8 * v);
			},
			[d[2], 0.1, -d[0]]
		);
		list.push(shell(s, { capStart: true, capEnd: true, uvAt: [i * 0.7, 0.9] }));
	});
	return merge(list);
}
