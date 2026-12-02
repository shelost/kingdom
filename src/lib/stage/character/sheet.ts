import * as THREE from 'three';
import type { V3 } from './field';

/**
 * Cloth, cord and hair as sheets: a grid of points swept by a function, given thickness so its
 * edges read as cloth and not as paper, and carrying the uv the brush strokes follow (v runs
 * along the fall of the cloth). Metres throughout.
 */

/* ------------------------------------------------------------------ curves */

/** A smooth curve through keys that never overshoots them (monotone cubic). `xs` must ascend. */
export function curve(xs: number[], ys: number[]): (x: number) => number {
	const n = xs.length;
	const d: number[] = [];
	for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
	const m = new Array<number>(n).fill(0);
	m[0] = d[0];
	m[n - 1] = d[n - 2];
	for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
	return (x) => {
		if (x <= xs[0]) return ys[0];
		if (x >= xs[n - 1]) return ys[n - 1];
		let k = 0;
		while (x > xs[k + 1]) k++;
		const h = xs[k + 1] - xs[k];
		const t = (x - xs[k]) / h;
		const t2 = t * t;
		const t3 = t2 * t;
		return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * h * m[k] + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * h * m[k + 1];
	};
}

/** A smooth path through points (Catmull-Rom), `t` from 0 to 1 over the whole run. Any number of components. */
export function spline<T extends number[]>(pts: readonly T[], t: number, out: T): T {
	const n = pts.length - 1;
	const f = Math.min(Math.max(t, 0), 1) * n;
	const i = Math.min(n - 1, Math.floor(f));
	const u = f - i;
	const p0 = pts[Math.max(0, i - 1)];
	const p1 = pts[i];
	const p2 = pts[i + 1];
	const p3 = pts[Math.min(n, i + 2)];
	const u2 = u * u;
	const u3 = u2 * u;
	for (let k = 0; k < p1.length; k++) {
		out[k] = 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3);
	}
	return out;
}

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (a: number, b: number, x: number) => {
	const t = clamp01((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------ patches */

/** A grid of points: `nu` across (or around, when closed) by `nv` along. */
export type Patch = { nu: number; nv: number; closed: boolean; p: Float32Array };

/** Sweep a patch: `u` runs 0..1 across (0 up to but not reaching 1 when closed), `v` 0..1 along. */
export function patch(nu: number, nv: number, closed: boolean, at: (u: number, v: number, out: V3) => void): Patch {
	const p = new Float32Array(nu * nv * 3);
	const o: V3 = [0, 0, 0];
	for (let j = 0; j < nv; j++) {
		for (let i = 0; i < nu; i++) {
			at(closed ? i / nu : i / (nu - 1), j / (nv - 1), o);
			p[(j * nu + i) * 3] = o[0];
			p[(j * nu + i) * 3 + 1] = o[1];
			p[(j * nu + i) * 3 + 2] = o[2];
		}
	}
	return { nu, nv, closed, p };
}

/** Smooth normals of a patch: along du × dv, or the other way when `flip`. */
export function patchNormals(s: Patch, flip = false): Float32Array {
	const { nu, nv, closed, p } = s;
	const n = new Float32Array(nu * nv * 3);
	const sign = flip ? -1 : 1;
	for (let j = 0; j < nv; j++) {
		const j0 = Math.max(0, j - 1);
		const j1 = Math.min(nv - 1, j + 1);
		for (let i = 0; i < nu; i++) {
			const i0 = closed ? (i - 1 + nu) % nu : Math.max(0, i - 1);
			const i1 = closed ? (i + 1) % nu : Math.min(nu - 1, i + 1);
			const a = (j * nu + i0) * 3;
			const b = (j * nu + i1) * 3;
			const c = (j0 * nu + i) * 3;
			const d = (j1 * nu + i) * 3;
			const ux = p[b] - p[a];
			const uy = p[b + 1] - p[a + 1];
			const uz = p[b + 2] - p[a + 2];
			const vx = p[d] - p[c];
			const vy = p[d + 1] - p[c + 1];
			const vz = p[d + 2] - p[c + 2];
			let x = uy * vz - uz * vy;
			let y = uz * vx - ux * vz;
			let z = ux * vy - uy * vx;
			const l = Math.hypot(x, y, z) || 1;
			x = (x / l) * sign;
			y = (y / l) * sign;
			z = (z / l) * sign;
			const o = (j * nu + i) * 3;
			n[o] = x;
			n[o + 1] = y;
			n[o + 2] = z;
		}
	}
	return n;
}

export type ShellOpts = {
	/** Cloth thickness; 0 leaves a single sheet (draw it double sided). */
	thick?: number | ((u: number, v: number) => number);
	/** The patch's du × dv points inward: turn it. */
	flip?: boolean;
	/** The `shade` attribute on the outer face: how far a point is pushed toward shade. */
	shade?: (u: number, v: number) => number;
	/** The `shade` attribute of the inside face. */
	inner?: number;
	/** Where this piece's strokes start in the brush texture, so neighbours do not repeat. */
	uvAt?: [number, number];
	/** Close the two ends of a tube with a flat cap. */
	capStart?: boolean;
	capEnd?: boolean;
};

/**
 * A patch as cloth: its outer face, an inner face a thickness below, and a rim joining them along
 * every open border. Attributes: position, normal, uv (metres along the sheet), shade.
 */
export function shell(s: Patch, o: ShellOpts = {}): THREE.BufferGeometry {
	const { nu, nv, closed, p } = s;
	const N = patchNormals(s, o.flip);
	const pos: number[] = [];
	const nor: number[] = [];
	const uv: number[] = [];
	const shade: number[] = [];
	const idx: number[] = [];
	const U = (i: number) => (closed ? i / nu : i / (nu - 1));
	const V = (j: number) => j / (nv - 1);

	// the sheet's size, so strokes keep their scale on every piece
	let su = 0;
	let sv = 0;
	const rows = [0, nv >> 1, nv - 1];
	for (const j of rows) {
		let l = 0;
		for (let i = 0; i < (closed ? nu : nu - 1); i++) {
			const a = (j * nu + i) * 3;
			const b = (j * nu + ((i + 1) % nu)) * 3;
			l += Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]);
		}
		su += l / rows.length;
	}
	const cols = [0, nu >> 1, nu - 1];
	for (const i of cols) {
		let l = 0;
		for (let j = 0; j < nv - 1; j++) {
			const a = (j * nu + i) * 3;
			const b = ((j + 1) * nu + i) * 3;
			l += Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]);
		}
		sv += l / cols.length;
	}
	const u0 = o.uvAt?.[0] ?? 0;
	const v0 = o.uvAt?.[1] ?? 0;
	const thickAt = (i: number, j: number) => (typeof o.thick === 'function' ? o.thick(U(i), V(j)) : (o.thick ?? 0));
	const solid = o.thick !== undefined && o.thick !== 0;

	const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number, a: number, b: number, sh: number) => {
		pos.push(x, y, z);
		nor.push(nx, ny, nz);
		uv.push(a, b);
		shade.push(sh);
		return pos.length / 3 - 1;
	};

	// outer face (and the seam column of a closed tube, so the strokes do not smear across it)
	const cu = closed ? nu + 1 : nu;
	const outer: number[] = [];
	const inner: number[] = [];
	for (let j = 0; j < nv; j++) {
		for (let c = 0; c < cu; c++) {
			const i = c % nu;
			const k = (j * nu + i) * 3;
			const uu = closed ? c / nu : U(i);
			outer.push(push(p[k], p[k + 1], p[k + 2], N[k], N[k + 1], N[k + 2], u0 + uu * su, v0 + V(j) * sv, o.shade ? o.shade(U(i), V(j)) : 0));
		}
	}
	if (solid) {
		for (let j = 0; j < nv; j++) {
			for (let c = 0; c < cu; c++) {
				const i = c % nu;
				const k = (j * nu + i) * 3;
				const t = thickAt(i, j);
				const uu = closed ? c / nu : U(i);
				inner.push(push(p[k] - N[k] * t, p[k + 1] - N[k + 1] * t, p[k + 2] - N[k + 2] * t, -N[k], -N[k + 1], -N[k + 2], u0 + 0.37 + uu * su, v0 + 0.21 + V(j) * sv, o.inner ?? 0.45));
			}
		}
	}
	const flip = !!o.flip;
	for (let j = 0; j < nv - 1; j++) {
		for (let c = 0; c < cu - 1; c++) {
			const a = j * cu + c;
			const b = a + 1;
			const d = a + cu;
			const e = d + 1;
			if (flip) idx.push(outer[a], outer[e], outer[b], outer[a], outer[d], outer[e]);
			else idx.push(outer[a], outer[b], outer[e], outer[a], outer[e], outer[d]);
			if (solid) {
				if (flip) idx.push(inner[a], inner[b], inner[e], inner[a], inner[e], inner[d]);
				else idx.push(inner[a], inner[e], inner[b], inner[a], inner[d], inner[e]);
			}
		}
	}

	// rims along the open borders: a strip from the outer face to the inner, facing out of the sheet
	const rim = (cells: [number, number][], out: (k: number) => V3) => {
		const top: number[] = [];
		const bot: number[] = [];
		cells.forEach(([i, j], k) => {
			const q = (j * nu + i) * 3;
			const t = thickAt(i, j);
			const d = out(k);
			const a = u0 + 0.63 + (k / Math.max(1, cells.length - 1)) * (cells.length > nu ? su : sv);
			top.push(push(p[q], p[q + 1], p[q + 2], d[0], d[1], d[2], a, v0, 0.2));
			bot.push(push(p[q] - N[q] * t, p[q + 1] - N[q + 1] * t, p[q + 2] - N[q + 2] * t, d[0], d[1], d[2], a, v0 + t, 0.2));
		});
		// wind the strip so that it faces the way its normals point
		let turn = false;
		for (let k = 0; k < cells.length - 1; k++) {
			const A = top[k] * 3;
			const B = top[k + 1] * 3;
			const C = bot[k] * 3;
			const ex = pos[B] - pos[A];
			const ey = pos[B + 1] - pos[A + 1];
			const ez = pos[B + 2] - pos[A + 2];
			const fx = pos[C] - pos[A];
			const fy = pos[C + 1] - pos[A + 1];
			const fz = pos[C + 2] - pos[A + 2];
			const gx = ey * fz - ez * fy;
			const gy = ez * fx - ex * fz;
			const gz = ex * fy - ey * fx;
			const dot = gx * nor[A] + gy * nor[A + 1] + gz * nor[A + 2];
			if (Math.abs(dot) > 1e-12) {
				turn = dot < 0;
				break;
			}
		}
		for (let k = 0; k < cells.length - 1; k++) {
			if (turn) idx.push(top[k], bot[k], top[k + 1], top[k + 1], bot[k], bot[k + 1]);
			else idx.push(top[k], top[k + 1], bot[k], top[k + 1], bot[k + 1], bot[k]);
		}
	};
	// the direction out of the sheet at a border cell: along the grid, made square to the normal
	const outward = (i: number, j: number, di: number, dj: number): V3 => {
		const i2 = closed ? (i - di + nu) % nu : Math.min(nu - 1, Math.max(0, i - di));
		const j2 = Math.min(nv - 1, Math.max(0, j - dj));
		const a = (j * nu + i) * 3;
		const b = (j2 * nu + i2) * 3;
		let x = p[a] - p[b];
		let y = p[a + 1] - p[b + 1];
		let z = p[a + 2] - p[b + 2];
		const dn = x * N[a] + y * N[a + 1] + z * N[a + 2];
		x -= N[a] * dn;
		y -= N[a + 1] * dn;
		z -= N[a + 2] * dn;
		const l = Math.hypot(x, y, z) || 1;
		return [x / l, y / l, z / l];
	};
	if (solid) {
		const span = closed ? nu + 1 : nu;
		if (!o.capStart) {
			const cells: [number, number][] = [];
			for (let c = 0; c < span; c++) cells.push([c % nu, 0]);
			rim(cells, (k) => outward(cells[k][0], 0, 0, -1));
		}
		if (!o.capEnd) {
			const cells: [number, number][] = [];
			for (let c = 0; c < span; c++) cells.push([c % nu, nv - 1]);
			rim(cells, (k) => outward(cells[k][0], nv - 1, 0, 1));
		}
		if (!closed) {
			const left: [number, number][] = [];
			const right: [number, number][] = [];
			for (let j = 0; j < nv; j++) {
				left.push([0, j]);
				right.push([nu - 1, j]);
			}
			rim(left, (k) => outward(0, left[k][1], -1, 0));
			rim(right, (k) => outward(nu - 1, right[k][1], 1, 0));
		}
	}

	// flat caps on a tube's ends
	const cap = (j: number, dj: number) => {
		let cx = 0;
		let cy = 0;
		let cz = 0;
		for (let i = 0; i < nu; i++) {
			const q = (j * nu + i) * 3;
			cx += p[q] / nu;
			cy += p[q + 1] / nu;
			cz += p[q + 2] / nu;
		}
		const jn = j - dj;
		let ax = 0;
		let ay = 0;
		let az = 0;
		for (let i = 0; i < nu; i++) {
			const q = (j * nu + i) * 3;
			const r = (jn * nu + i) * 3;
			ax += p[q] - p[r];
			ay += p[q + 1] - p[r + 1];
			az += p[q + 2] - p[r + 2];
		}
		const al = Math.hypot(ax, ay, az) || 1;
		ax /= al;
		ay /= al;
		az /= al;
		const centre = push(cx, cy, cz, ax, ay, az, u0, v0, 0.2);
		const ring: number[] = [];
		for (let i = 0; i < nu; i++) {
			const q = (j * nu + i) * 3;
			ring.push(push(p[q], p[q + 1], p[q + 2], ax, ay, az, u0 + p[q] - cx, v0 + p[q + 2] - cz, 0.2));
		}
		// wind to face along the axis
		const A = ring[0] * 3;
		const B = ring[1] * 3;
		const ex = pos[A] - cx;
		const ey = pos[A + 1] - cy;
		const ez = pos[A + 2] - cz;
		const fx = pos[B] - cx;
		const fy = pos[B + 1] - cy;
		const fz = pos[B + 2] - cz;
		const dot = (ey * fz - ez * fy) * ax + (ez * fx - ex * fz) * ay + (ex * fy - ey * fx) * az;
		for (let i = 0; i < nu; i++) {
			const a = ring[i];
			const b = ring[(i + 1) % nu];
			if (dot > 0) idx.push(centre, a, b);
			else idx.push(centre, b, a);
		}
	};
	if (closed && o.capStart) cap(0, -1);
	if (closed && o.capEnd) cap(nv - 1, 1);

	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
	g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
	g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
	g.setAttribute('shade', new THREE.BufferAttribute(new Float32Array(shade), 1));
	g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
	return g;
}

/**
 * A tube swept along a path: `at` gives the centre and the two radii at `v`; `ref` is the way the
 * first radius points (made square to the path). The patch's du × dv points outward.
 */
export function tube(nu: number, nv: number, at: (v: number, c: V3, r: [number, number]) => void, ref: V3 | ((v: number) => V3), shape?: (a: number, v: number) => number): Patch {
	const c: V3 = [0, 0, 0];
	const c0: V3 = [0, 0, 0];
	const c1: V3 = [0, 0, 0];
	const r: [number, number] = [0, 0];
	const r0: [number, number] = [0, 0];
	const frames: number[] = [];
	for (let j = 0; j < nv; j++) {
		const v = j / (nv - 1);
		const e = 0.5 / (nv - 1);
		at(Math.max(0, v - e), c0, r0);
		at(Math.min(1, v + e), c1, r0);
		at(v, c, r);
		let tx = c1[0] - c0[0];
		let ty = c1[1] - c0[1];
		let tz = c1[2] - c0[2];
		const tl = Math.hypot(tx, ty, tz) || 1;
		tx /= tl;
		ty /= tl;
		tz /= tl;
		const rf = typeof ref === 'function' ? ref(v) : ref;
		const d = rf[0] * tx + rf[1] * ty + rf[2] * tz;
		let nx = rf[0] - tx * d;
		let ny = rf[1] - ty * d;
		let nz = rf[2] - tz * d;
		const nl = Math.hypot(nx, ny, nz) || 1;
		nx /= nl;
		ny /= nl;
		nz /= nl;
		frames.push(c[0], c[1], c[2], nx, ny, nz, ty * nz - tz * ny, tz * nx - tx * nz, tx * ny - ty * nx, r[0], r[1]);
	}
	return patch(nu, nv, true, (u, v, out) => {
		const j = Math.round(v * (nv - 1)) * 11;
		const a = u * Math.PI * 2;
		const k = shape ? shape(a, v) : 1;
		const ca = Math.cos(a) * frames[j + 9] * k;
		const sa = Math.sin(a) * frames[j + 10] * k;
		out[0] = frames[j] + frames[j + 3] * ca + frames[j + 6] * sa;
		out[1] = frames[j + 1] + frames[j + 4] * ca + frames[j + 7] * sa;
		out[2] = frames[j + 2] + frames[j + 5] * ca + frames[j + 8] * sa;
	});
}

/* ------------------------------------------------------------------ joining */

const ATTRS: [string, number][] = [
	['position', 3],
	['normal', 3],
	['uv', 2],
	['shade', 1],
	['thin', 1],
	['skinIndex', 4],
	['skinWeight', 4]
];

/** Mark a piece as too fine for a full outline: `by` is how much of the ink's width it gives up (1 is all of it). */
export function thinned(g: THREE.BufferGeometry, by = 1): THREE.BufferGeometry {
	g.setAttribute('thin', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(by), 1));
	return g;
}

/** Several pieces as one geometry. Attributes a piece lacks are filled with zeros. */
export function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
	let nv = 0;
	let ni = 0;
	for (const g of list) {
		nv += g.getAttribute('position').count;
		ni += g.index ? g.index.count : g.getAttribute('position').count;
	}
	const out = new THREE.BufferGeometry();
	const index = new Uint32Array(ni);
	for (const [name, size] of ATTRS) {
		if (!list.some((g) => g.getAttribute(name))) continue;
		const arr = name === 'skinIndex' ? new Uint16Array(nv * size) : new Float32Array(nv * size);
		let at = 0;
		for (const g of list) {
			const a = g.getAttribute(name);
			const n = g.getAttribute('position').count;
			if (a) arr.set(a.array as ArrayLike<number>, at * size);
			at += n;
		}
		out.setAttribute(name, new THREE.BufferAttribute(arr, size));
	}
	let v = 0;
	let k = 0;
	for (const g of list) {
		const n = g.getAttribute('position').count;
		if (g.index) for (let i = 0; i < g.index.count; i++) index[k++] = g.index.getX(i) + v;
		else for (let i = 0; i < n; i++) index[k++] = i + v;
		v += n;
	}
	out.setIndex(new THREE.BufferAttribute(index, 1));
	for (const g of list) g.dispose();
	return out;
}
