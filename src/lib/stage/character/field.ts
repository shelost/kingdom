import * as THREE from 'three';

/**
 * Sculpting in signed distance. A form is a function that says how far a point is from its
 * surface (negative inside); soft unions blend forms like clay, and `sculpt` skins the result
 * with a mesh whose normals come straight from the field, so it shades as smoothly as the maths.
 * Metres throughout.
 */

export type V3 = [number, number, number];
export type Field = (x: number, y: number, z: number) => number;

/* ------------------------------------------------------------------ blending */

/** Soft union: the two forms melt together over a distance `k`. */
export function smin(a: number, b: number, k: number): number {
	const h = Math.max(k - Math.abs(a - b), 0) / k;
	return Math.min(a, b) - h * h * k * 0.25;
}

/** Soft intersection, and with a negated second form a soft carve. */
export function smax(a: number, b: number, k: number): number {
	const h = Math.max(k - Math.abs(a - b), 0) / k;
	return Math.max(a, b) + h * h * k * 0.25;
}

/* ------------------------------------------------------------------ primitives */

export function sphere(x: number, y: number, z: number, cx: number, cy: number, cz: number, r: number): number {
	const dx = x - cx;
	const dy = y - cy;
	const dz = z - cz;
	return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
}

/** A good-enough distance to an ellipsoid (exact on the surface, a close bound near it). */
export function ellipsoid(x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): number {
	const px = (x - cx) / rx;
	const py = (y - cy) / ry;
	const pz = (z - cz) / rz;
	const k0 = Math.sqrt(px * px + py * py + pz * pz);
	const qx = px / rx;
	const qy = py / ry;
	const qz = pz / rz;
	const k1 = Math.sqrt(qx * qx + qy * qy + qz * qz);
	return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry, rz);
}

/** A capsule from a to b whose radius runs from `ra` to `rb`. */
export function cone(
	x: number,
	y: number,
	z: number,
	ax: number,
	ay: number,
	az: number,
	bx: number,
	by: number,
	bz: number,
	ra: number,
	rb: number
): number {
	const ex = bx - ax;
	const ey = by - ay;
	const ez = bz - az;
	const px = x - ax;
	const py = y - ay;
	const pz = z - az;
	const ll = ex * ex + ey * ey + ez * ez;
	let t = ll > 1e-12 ? (px * ex + py * ey + pz * ez) / ll : 0;
	t = t < 0 ? 0 : t > 1 ? 1 : t;
	const dx = px - ex * t;
	const dy = py - ey * t;
	const dz = pz - ez * t;
	return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t);
}

export function capsule(x: number, y: number, z: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number): number {
	return cone(x, y, z, ax, ay, az, bx, by, bz, r, r);
}

/** A box with rounded edges, centred at c with half-sizes h. */
export function roundBox(x: number, y: number, z: number, cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, r: number): number {
	const qx = Math.abs(x - cx) - hx + r;
	const qy = Math.abs(y - cy) - hy + r;
	const qz = Math.abs(z - cz) - hz + r;
	const ox = Math.max(qx, 0);
	const oy = Math.max(qy, 0);
	const oz = Math.max(qz, 0);
	return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - r;
}

/** A ring in the plane through c whose normal is the y axis. */
export function torusY(x: number, y: number, z: number, cx: number, cy: number, cz: number, R: number, r: number): number {
	const dx = x - cx;
	const dz = z - cz;
	const q = Math.sqrt(dx * dx + dz * dz) - R;
	const dy = y - cy;
	return Math.sqrt(q * q + dy * dy) - r;
}

/** Rotate a field's frame: returns a function taking world points into the rotated, re-centred frame. */
export function frame(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): (x: number, y: number, z: number, out: V3) => V3 {
	const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).invert().elements;
	return (x, y, z, out) => {
		const px = x - cx;
		const py = y - cy;
		const pz = z - cz;
		out[0] = m[0] * px + m[4] * py + m[8] * pz;
		out[1] = m[1] * px + m[5] * py + m[9] * pz;
		out[2] = m[2] * px + m[6] * py + m[10] * pz;
		return out;
	};
}

/* ------------------------------------------------------------------ cheap smooth noise */

function hash3(i: number, j: number, k: number): number {
	let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0;
	h = (h ^ (h >>> 13)) * 1274126177;
	h = h ^ (h >>> 16);
	return ((h >>> 0) % 65536) / 65536;
}

/** Value noise in 0..1, smooth, for wrinkles and strand wobble. */
export function noise3(x: number, y: number, z: number): number {
	const i = Math.floor(x);
	const j = Math.floor(y);
	const k = Math.floor(z);
	const fx = x - i;
	const fy = y - j;
	const fz = z - k;
	const u = fx * fx * (3 - 2 * fx);
	const v = fy * fy * (3 - 2 * fy);
	const w = fz * fz * (3 - 2 * fz);
	const a = hash3(i, j, k);
	const b = hash3(i + 1, j, k);
	const c = hash3(i, j + 1, k);
	const d = hash3(i + 1, j + 1, k);
	const e = hash3(i, j, k + 1);
	const f = hash3(i + 1, j, k + 1);
	const g = hash3(i, j + 1, k + 1);
	const h = hash3(i + 1, j + 1, k + 1);
	const x0 = a + (b - a) * u;
	const x1 = c + (d - c) * u;
	const x2 = e + (f - e) * u;
	const x3 = g + (h - g) * u;
	const y0 = x0 + (x1 - x0) * v;
	const y1 = x2 + (x3 - x2) * v;
	return y0 + (y1 - y0) * w;
}

/* ------------------------------------------------------------------ skinning the field */

export type Sculpt = { position: Float32Array; normal: Float32Array; index: Uint32Array };

export type SculptOpts = {
	min: V3;
	max: V3;
	/** Grid step: features smaller than about two cells are lost. */
	cell: number;
	/** A finer field to take the normals from (strand grooves, weave) while the mesh follows `f`. */
	normals?: Field;
};

/**
 * Mesh the zero surface of a field by surface nets: one vertex per grid cell the surface crosses,
 * quads across every crossed grid edge, then each vertex slid onto the true surface. Only blocks
 * near the surface are sampled finely.
 */
export function sculpt(f: Field, o: SculptOpts): Sculpt {
	const { min, cell } = o;
	const nx = Math.max(2, Math.ceil((o.max[0] - min[0]) / cell) + 1);
	const ny = Math.max(2, Math.ceil((o.max[1] - min[1]) / cell) + 1);
	const nz = Math.max(2, Math.ceil((o.max[2] - min[2]) / cell) + 1);
	const val = new Float32Array(nx * ny * nz);
	const B = 4;
	// a block is skipped when its centre is further from the surface than its own reach, with slack
	// for fields that stretch distance (warps, soft blends)
	const far = cell * 6.5;
	for (let bz = 0; bz < nz; bz += B) {
		const z1 = Math.min(nz, bz + B);
		const mz = min[2] + ((bz + z1 - 1) / 2) * cell;
		for (let by = 0; by < ny; by += B) {
			const y1 = Math.min(ny, by + B);
			const my = min[1] + ((by + y1 - 1) / 2) * cell;
			for (let bx = 0; bx < nx; bx += B) {
				const x1 = Math.min(nx, bx + B);
				const mx = min[0] + ((bx + x1 - 1) / 2) * cell;
				const d = f(mx, my, mz);
				const skip = Math.abs(d) > far;
				for (let k = bz; k < z1; k++) {
					for (let j = by; j < y1; j++) {
						let at = bx + nx * (j + ny * k);
						for (let i = bx; i < x1; i++, at++) val[at] = skip ? d : f(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
					}
				}
			}
		}
	}

	const cx = nx - 1;
	const cy = ny - 1;
	const cellVert = new Int32Array(cx * cy * (nz - 1)).fill(-1);
	const pos: number[] = [];
	const corner = new Float32Array(8);
	// the 12 edges of a cell as corner pairs; corner bit 0 is +x, bit 1 +y, bit 2 +z
	const EDGES = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
	for (let k = 0; k < nz - 1; k++) {
		for (let j = 0; j < ny - 1; j++) {
			for (let i = 0; i < nx - 1; i++) {
				const base = i + nx * (j + ny * k);
				let mask = 0;
				for (let c = 0; c < 8; c++) {
					const v = val[base + (c & 1) + nx * (((c >> 1) & 1) + ny * ((c >> 2) & 1))];
					corner[c] = v;
					if (v < 0) mask |= 1 << c;
				}
				if (mask === 0 || mask === 255) continue;
				let sx = 0;
				let sy = 0;
				let sz = 0;
				let n = 0;
				for (let e = 0; e < 24; e += 2) {
					const a = EDGES[e];
					const b = EDGES[e + 1];
					const va = corner[a];
					const vb = corner[b];
					if (va < 0 === vb < 0) continue;
					const t = va / (va - vb);
					sx += (a & 1) + ((b & 1) - (a & 1)) * t;
					sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
					sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t;
					n++;
				}
				cellVert[i + cx * (j + cy * k)] = pos.length / 3;
				pos.push(min[0] + (i + sx / n) * cell, min[1] + (j + sy / n) * cell, min[2] + (k + sz / n) * cell);
			}
		}
	}

	const idx: number[] = [];
	const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
		if (a < 0 || b < 0 || c < 0 || d < 0) return;
		if (flip) idx.push(a, c, b, a, d, c);
		else idx.push(a, b, c, a, c, d);
	};
	const cv = (i: number, j: number, k: number) => cellVert[i + cx * (j + cy * k)];
	for (let k = 0; k < nz; k++) {
		for (let j = 0; j < ny; j++) {
			for (let i = 0; i < nx; i++) {
				const v0 = val[i + nx * (j + ny * k)];
				// an edge along +x, shared by the four cells around it in y and z
				if (i < nx - 1 && j > 0 && k > 0 && j < ny - 1 && k < nz - 1) {
					const v1 = val[i + 1 + nx * (j + ny * k)];
					if (v0 < 0 !== v1 < 0) quad(cv(i, j - 1, k - 1), cv(i, j, k - 1), cv(i, j, k), cv(i, j - 1, k), v0 >= 0);
				}
				if (j < ny - 1 && i > 0 && k > 0 && i < nx - 1 && k < nz - 1) {
					const v1 = val[i + nx * (j + 1 + ny * k)];
					if (v0 < 0 !== v1 < 0) quad(cv(i - 1, j, k - 1), cv(i - 1, j, k), cv(i, j, k), cv(i, j, k - 1), v0 >= 0);
				}
				if (k < nz - 1 && i > 0 && j > 0 && i < nx - 1 && j < ny - 1) {
					const v1 = val[i + nx * (j + ny * (k + 1))];
					if (v0 < 0 !== v1 < 0) quad(cv(i - 1, j - 1, k), cv(i, j - 1, k), cv(i, j, k), cv(i - 1, j, k), v0 >= 0);
				}
			}
		}
	}

	// slide each vertex onto the surface along the field's slope, then read the normal there
	const position = new Float32Array(pos);
	const normal = new Float32Array(pos.length);
	const h = cell * 0.4;
	const nf = o.normals ?? f;
	const hn = o.normals ? cell * 0.22 : h;
	for (let v = 0; v < position.length; v += 3) {
		let x = position[v];
		let y = position[v + 1];
		let z = position[v + 2];
		for (let it = 0; it < 2; it++) {
			const a = f(x + h, y - h, z - h);
			const b = f(x - h, y - h, z + h);
			const c = f(x - h, y + h, z - h);
			const d = f(x + h, y + h, z + h);
			const gx = a - b - c + d;
			const gy = -a - b + c + d;
			const gz = -a + b - c + d;
			const gl = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
			// the four samples average to the field at the centre, to first order
			let step = (a + b + c + d) / 4;
			step = Math.max(-cell, Math.min(cell, step * ((4 * h) / gl)));
			x -= (gx / gl) * step;
			y -= (gy / gl) * step;
			z -= (gz / gl) * step;
		}
		position[v] = x;
		position[v + 1] = y;
		position[v + 2] = z;
		const a = nf(x + hn, y - hn, z - hn);
		const b = nf(x - hn, y - hn, z + hn);
		const c = nf(x - hn, y + hn, z - hn);
		const d = nf(x + hn, y + hn, z + hn);
		const gx = a - b - c + d;
		const gy = -a - b + c + d;
		const gz = -a + b - c + d;
		const gl = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
		normal[v] = gx / gl;
		normal[v + 1] = gy / gl;
		normal[v + 2] = gz / gl;
	}
	return { position, normal, index: new Uint32Array(idx) };
}

/**
 * How buried each vertex is: the field sampled a few steps out along the normal. Open skin reads 0,
 * a crease (nostril, ear bowl, between fingers) toward 1.
 */
export function creases(s: Sculpt, f: Field, reach: number): Float32Array {
	const n = s.position.length / 3;
	const out = new Float32Array(n);
	for (let i = 0; i < n; i++) {
		const x = s.position[i * 3];
		const y = s.position[i * 3 + 1];
		const z = s.position[i * 3 + 2];
		const nx = s.normal[i * 3];
		const ny = s.normal[i * 3 + 1];
		const nz = s.normal[i * 3 + 2];
		let occ = 0;
		let w = 0.5;
		for (let k = 1; k <= 4; k++) {
			const d = (reach * k) / 4;
			occ += w * Math.max(0, d - f(x + nx * d, y + ny * d, z + nz * d)) / d;
			w *= 0.6;
		}
		out[i] = Math.min(1, occ * 1.15);
	}
	return out;
}

/** The sculpt as a geometry, with room for the attributes the rig and the shader read. */
export function sculptGeometry(s: Sculpt): THREE.BufferGeometry {
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(s.position, 3));
	g.setAttribute('normal', new THREE.BufferAttribute(s.normal, 3));
	g.setIndex(new THREE.BufferAttribute(s.index, 1));
	return g;
}
