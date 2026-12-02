import * as THREE from 'three';
import type { V3 } from './field';
import { phiAtX, robePoint } from './robe';
import { curve, ease, merge, patch, patchNormals, shell, spline, tube } from './sheet';

/**
 * What he carries: a straw basket of red wildflowers on a straw-rope sling over his right
 * shoulder, the flowers heaped so high they spill over his sleeve.
 */

function rand(seed: number): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const norm = (a: V3): V3 => {
	const l = Math.hypot(a[0], a[1], a[2]) || 1;
	return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The basket: where its mouth is, which way the mouth looks, and the two directions across it. */
export const BASKET = (() => {
	const rim: V3 = [-0.262, 0.985, 0.15];
	const up = norm([-0.26, 1, 0.28]);
	// across the mouth: toward the body, and back
	const d = dot([1, 0, 0], up);
	const u = norm([1 - up[0] * d, -up[1] * d, -up[2] * d]);
	const w = cross(up, u);
	return { rim, up, u, w, radius: 0.095, depth: 0.106 };
})();

/** A point of the basket: `a` round the mouth (0 toward the body), `r` out from the axis, `h` down from the rim. */
function basketPoint(a: number, r: number, h: number, out: V3): V3 {
	const { rim, up, u, w } = BASKET;
	const c = Math.cos(a) * r;
	const s = Math.sin(a) * r;
	out[0] = rim[0] + u[0] * c + w[0] * s - up[0] * h;
	out[1] = rim[1] + u[1] * c + w[1] * s - up[1] * h;
	out[2] = rim[2] + u[2] * c + w[2] * s - up[2] * h;
	return out;
}

/** The basket's shell: coiled straw, a rolled rim, a rounded bottom. */
export function basket(): THREE.BufferGeometry {
	const R = BASKET.radius;
	const rAt = curve([0, 0.07, 0.16, 0.7, 0.88, 1], [R - 0.004, R + 0.004, R, 0.076, 0.058, 0.014]);
	const hAt = curve([0, 0.07, 0.16, 0.7, 0.88, 1], [0.004, 0, 0.012, 0.086, 0.102, BASKET.depth]);
	const s = patch(168, 46, true, (uu, v, out) => {
		const a = uu * Math.PI * 2;
		const row = Math.floor(v * 20);
		// coils round and round, stakes woven over and under them
		const weave = 0.0016 * Math.sin(a * 28 + (row % 2) * Math.PI) * ease(0.1, 0.2, v) * (1 - ease(0.9, 1, v)) + 0.0014 * Math.abs(Math.sin(Math.PI * v * 20));
		basketPoint(a, rAt(v) + weave, hAt(v), out);
	});
	const n = patchNormals(s);
	const k = (10 * s.nu) * 3;
	const flip = n[k] * BASKET.u[0] + n[k + 1] * BASKET.u[1] + n[k + 2] * BASKET.u[2] < 0;
	return shell(s, { thick: 0.005, flip, inner: 0.7, capEnd: true, uvAt: [0.2, 0.2] });
}

/** The sling: straw rope from the basket up the chest, over his right shoulder, down his back and round under the arm. */
export function strap(): THREE.BufferGeometry {
	const p = (x: number, y: number, lift = 0.0075) => robePoint(phiAtX(x, y), y, lift, [0, 0, 0]);
	const q = (phi: number, y: number, lift = 0.0075) => robePoint(phi, y, lift, [0, 0, 0]);
	const path: V3[] = [
		basketPoint(-0.75, BASKET.radius * 0.93, 0.012, [0, 0, 0]),
		p(-0.122, 1.05, 0.014),
		p(-0.126, 1.13, 0.01),
		p(-0.128, 1.21),
		p(-0.124, 1.28),
		q(-Math.PI / 2 + 0.5, 1.333),
		q(-Math.PI / 2, 1.3365),
		q(-Math.PI / 2 - 0.55, 1.33),
		q(-2.5, 1.27),
		q(-2.42, 1.18),
		q(-2.25, 1.08),
		q(-1.95, 0.99, 0.01),
		q(-1.62, 0.955, 0.014),
		basketPoint(0.95, BASKET.radius * 0.93, 0.012, [0, 0, 0])
	];
	const s = tube(
		10,
		260,
		(v, c, r) => {
			spline(path, v, c);
			r[0] = 0.0058;
			r[1] = 0.0058;
		},
		[0.3, 0.2, 1],
		// two strands twisted together
		(a, v) => 1 + 0.24 * Math.sin(2 * a + v * 150)
	);
	return shell(s, { capStart: true, capEnd: true, uvAt: [0.6, 0.1] });
}

/** The frayed straw ends where the sling is knotted on the shoulder. */
export function strapTuft(): THREE.BufferGeometry {
	const base = robePoint(-Math.PI / 2 + 0.1, 1.3365, 0.009, [0, 0, 0]);
	const r = rand(41);
	const list: THREE.BufferGeometry[] = [];
	for (let i = 0; i < 9; i++) {
		const dir = norm([-0.5 + (r() - 0.5) * 1.3, 0.75 + r() * 0.5, (r() - 0.5) * 1.4]);
		const len = 0.022 + r() * 0.03;
		const bend = (r() - 0.5) * 0.02;
		const s = tube(
			5,
			6,
			(v, c, rr) => {
				c[0] = base[0] + dir[0] * len * v + bend * v * v;
				c[1] = base[1] + dir[1] * len * v - 0.012 * v * v;
				c[2] = base[2] + dir[2] * len * v;
				rr[0] = rr[1] = 0.0021 * (1 - 0.75 * v);
			},
			[0.2, 0.1, 1]
		);
		list.push(shell(s, { capEnd: true, uvAt: [i * 0.37, 0.3] }));
	}
	return merge(list);
}

type Bloom = { at: V3; face: V3; size: number; petals: number; turn: number };

function blooms(): Bloom[] {
	const { rim, up, u, w } = BASKET;
	const r = rand(2024);
	const out: Bloom[] = [];
	const centre: V3 = [rim[0] + up[0] * 0.012, rim[1] + up[1] * 0.012, rim[2] + up[2] * 0.012];
	const add = (a: number, e: number, reach: number, size: number) => {
		const ce = Math.cos(e);
		const d: V3 = [(u[0] * Math.cos(a) + w[0] * Math.sin(a)) * ce + up[0] * Math.sin(e), (u[1] * Math.cos(a) + w[1] * Math.sin(a)) * ce + up[1] * Math.sin(e), (u[2] * Math.cos(a) + w[2] * Math.sin(a)) * ce + up[2] * Math.sin(e)];
		const face = norm([d[0] + up[0] * 0.25 + (r() - 0.5) * 0.5, d[1] + up[1] * 0.25 + (r() - 0.5) * 0.5, d[2] + up[2] * 0.25 + 0.2 + (r() - 0.5) * 0.5]);
		out.push({ at: [centre[0] + d[0] * reach, centre[1] + d[1] * reach, centre[2] + d[2] * reach], face, size, petals: 5 + Math.floor(r() * 3), turn: r() * 6.28 });
	};
	// the heap over the mouth
	for (let i = 0; i < 40; i++) add(r() * Math.PI * 2, 0.12 + Math.pow(r(), 0.8) * 1.4, 0.085 + r() * 0.045, 0.03 + r() * 0.014);
	// the ones that hang over the rim on the outer side and the front
	for (let i = 0; i < 16; i++) add(Math.PI + (r() - 0.5) * 2.6, -0.5 + r() * 0.6, 0.105 + r() * 0.03, 0.027 + r() * 0.012);
	// a few climbing the sleeve behind the heap
	for (let i = 0; i < 9; i++) add(1.2 + r() * 1.6, 0.5 + r() * 0.7, 0.13 + r() * 0.035, 0.026 + r() * 0.012);
	return out;
}

function basis(n: V3): [V3, V3] {
	const a: V3 = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
	const t1 = norm(cross(a, n));
	return [t1, cross(n, t1)];
}

/** The flowers: cupped petals round a dark eye. Returns the petals and the eyes apart, for two paints. */
export function flowers(): { petals: THREE.BufferGeometry; eyes: THREE.BufferGeometry } {
	const r = rand(77);
	const petals: THREE.BufferGeometry[] = [];
	const eyes: THREE.BufferGeometry[] = [];
	for (const b of blooms()) {
		const [t1, t2] = basis(b.face);
		const n = b.face;
		for (let k = 0; k < b.petals; k++) {
			const al = b.turn + (k / b.petals) * Math.PI * 2 + (r() - 0.5) * 0.3;
			const rho: V3 = [t1[0] * Math.cos(al) + t2[0] * Math.sin(al), t1[1] * Math.cos(al) + t2[1] * Math.sin(al), t1[2] * Math.cos(al) + t2[2] * Math.sin(al)];
			const sig: V3 = [-t1[0] * Math.sin(al) + t2[0] * Math.cos(al), -t1[1] * Math.sin(al) + t2[1] * Math.cos(al), -t1[2] * Math.sin(al) + t2[2] * Math.cos(al)];
			const L = b.size * (0.85 + r() * 0.35);
			const W = L * (0.36 + r() * 0.12);
			const tilt = 0.25 + r() * 0.5;
			const curl = (r() - 0.35) * 0.9;
			const dark = r() * 0.42;
			const s = patch(5, 6, false, (uu, v, out) => {
				const bb = uu * 2 - 1;
				const wide = W * Math.pow(Math.sin(Math.PI * Math.pow(v * 0.92 + 0.04, 0.72)), 0.8);
				const along = 0.004 + v * L * Math.cos(tilt);
				const lift = v * L * Math.sin(tilt) + curl * L * v * v * 0.5 - 0.22 * W * bb * bb * v + 0.0018 * Math.sin(bb * 5 + k) * v;
				out[0] = b.at[0] + rho[0] * along + sig[0] * bb * wide + n[0] * lift;
				out[1] = b.at[1] + rho[1] * along + sig[1] * bb * wide + n[1] * lift;
				out[2] = b.at[2] + rho[2] * along + sig[2] * bb * wide + n[2] * lift;
			});
			const pn = patchNormals(s);
			const m = (3 * s.nu + 2) * 3;
			const flip = pn[m] * n[0] + pn[m + 1] * n[1] + pn[m + 2] * n[2] < 0;
			petals.push(shell(s, { flip, shade: (_u, v) => dark + 0.5 * (1 - ease(0, 0.35, v)), uvAt: [r() * 4, r() * 4] }));
		}
		// the eye
		const e = patch(8, 4, true, (uu, v, out) => {
			const a = uu * Math.PI * 2;
			const rr = b.size * 0.2 * Math.cos(v * 1.45);
			const h = b.size * 0.14 * Math.sin(v * 1.45) + 0.002;
			out[0] = b.at[0] + (t1[0] * Math.cos(a) + t2[0] * Math.sin(a)) * rr + n[0] * h;
			out[1] = b.at[1] + (t1[1] * Math.cos(a) + t2[1] * Math.sin(a)) * rr + n[1] * h;
			out[2] = b.at[2] + (t1[2] * Math.cos(a) + t2[2] * Math.sin(a)) * rr + n[2] * h;
		});
		const en = patchNormals(e);
		eyes.push(shell(e, { flip: en[0] * t1[0] + en[1] * t1[1] + en[2] * t1[2] < 0, capEnd: true }));
	}
	return { petals: merge(petals), eyes: merge(eyes) };
}

/** Leaves: a fringe hanging over the rim, and blades standing among the flowers. */
export function leaves(): THREE.BufferGeometry {
	const { up, u, w } = BASKET;
	const r = rand(5150);
	const list: THREE.BufferGeometry[] = [];
	const leaf = (base: V3, dir: V3, len: number, wide: number, droop: number) => {
		const side = norm(cross(dir, [0, 1, 0.001]));
		const top = cross(side, dir);
		const s = patch(4, 7, false, (uu, v, out) => {
			const bb = uu * 2 - 1;
			const half = wide * Math.pow(Math.sin(Math.PI * Math.pow(v * 0.94 + 0.03, 0.6)), 0.7);
			const fall = -droop * len * v * v;
			const fold = -0.3 * half * bb * bb;
			out[0] = base[0] + dir[0] * len * v + side[0] * bb * half + top[0] * fold;
			out[1] = base[1] + dir[1] * len * v + side[1] * bb * half + top[1] * fold + fall;
			out[2] = base[2] + dir[2] * len * v + side[2] * bb * half + top[2] * fold;
		});
		const pn = patchNormals(s);
		const m = (3 * s.nu + 1) * 3;
		const flip = pn[m] * top[0] + pn[m + 1] * top[1] + pn[m + 2] * top[2] < 0;
		const dark = r() * 0.5;
		list.push(shell(s, { flip, shade: () => dark, uvAt: [r() * 4, r() * 4] }));
	};
	// the fringe
	for (let i = 0; i < 54; i++) {
		const a = Math.PI + (r() - 0.5) * 4.6;
		const base = basketPoint(a, BASKET.radius * (0.86 + r() * 0.1), -0.004 - r() * 0.02, [0, 0, 0]);
		const out: V3 = [u[0] * Math.cos(a) + w[0] * Math.sin(a), u[1] * Math.cos(a) + w[1] * Math.sin(a), u[2] * Math.cos(a) + w[2] * Math.sin(a)];
		const dir = norm([out[0] + (r() - 0.5) * 0.7, out[1] + 0.1 + r() * 0.5, out[2] + (r() - 0.5) * 0.7]);
		leaf(base, dir, 0.055 + r() * 0.06, 0.009 + r() * 0.008, 0.55 + r() * 0.8);
	}
	// blades among the blooms
	for (let i = 0; i < 26; i++) {
		const a = r() * Math.PI * 2;
		const rr = BASKET.radius * Math.sqrt(r()) * 0.8;
		const base = basketPoint(a, rr, -0.01, [0, 0, 0]);
		const dir = norm([up[0] + (r() - 0.5) * 1.1, up[1] + (r() - 0.5) * 0.5, up[2] + (r() - 0.5) * 1.1]);
		leaf(base, dir, 0.09 + r() * 0.07, 0.008 + r() * 0.007, 0.15 + r() * 0.5);
	}
	return merge(list);
}
