import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The smith's kit for helmets and armour: plate with real thickness, rivet heads, cords and rolled
 * rims as geometry, so a helm is built of its parts the way the thing itself was (upright strips
 * riveted edge over edge, lamellae laced in rows) and reads as metal close to, not as a painted bowl.
 */

/** Half the helmet's width at the brow, and half its depth: a head is longer than it is wide. */
export const RX = 0.099;
export const RZ = RX * 1.17;

/** A point on the helmet's oval: `a` radians round from the front (+z) toward +x, at `k` of the brow's radius, `d` metres outside it. */
export function onOval(a: number, k: number, y: number, d = 0): THREE.Vector3 {
	const sx = Math.sin(a);
	const cz = Math.cos(a);
	const nx = sx / RX;
	const nz = cz / RZ;
	const l = Math.hypot(nx, nz) || 1;
	return new THREE.Vector3(sx * RX * k + (nx / l) * d, y, cz * RZ * k + (nz / l) * d);
}

type Fn = (u: number, v: number) => THREE.Vector3;
type SheetOpts = {
	/** The sheet meets itself along u: no walls there, and no seam in the light. */
	closeU?: boolean;
	/** UV repeats across and along. */
	uv?: [number, number];
	/** Which way the worked face looks, at a point: by default out from the helmet's axis. */
	facing?: THREE.Vector3 | ((p: THREE.Vector3) => THREE.Vector3);
};

const _n = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

/** Positions and smooth normals of a grid over (u, v), turned so its face looks the way it should. */
function grid(fn: Fn, nu: number, nv: number, o: SheetOpts): { pos: Float32Array; nor: Float32Array; flip: boolean } {
	const W = nu + 1;
	const pos = new Float32Array(W * (nv + 1) * 3);
	const P: THREE.Vector3[] = [];
	for (let j = 0; j <= nv; j++)
		for (let i = 0; i <= nu; i++) {
			const p = fn(i / nu, j / nv);
			P.push(p);
			pos.set([p.x, p.y, p.z], (j * W + i) * 3);
		}
	const nor = new Float32Array(pos.length);
	const at = (i: number, j: number) => P[j * W + i];
	for (let j = 0; j <= nv; j++)
		for (let i = 0; i <= nu; i++) {
			const i0 = o.closeU ? (i - 1 + nu) % nu : Math.max(0, i - 1);
			const i1 = o.closeU ? (i + 1) % nu : Math.min(nu, i + 1);
			_a.subVectors(at(i1, j), at(i0, j));
			_b.subVectors(at(i, Math.min(nv, j + 1)), at(i, Math.max(0, j - 1)));
			_n.crossVectors(_a, _b);
			if (_n.lengthSq() < 1e-16) _n.set(0, 1, 0);
			_n.normalize();
			nor.set([_n.x, _n.y, _n.z], (j * W + i) * 3);
		}
	// the face looks where it is told to
	const mid = at(nu >> 1, nv >> 1);
	const want = typeof o.facing === 'function' ? o.facing(mid) : (o.facing ?? new THREE.Vector3(mid.x, 0.02, mid.z));
	const k = (((nv >> 1) * W + (nu >> 1)) * 3) | 0;
	const flip = nor[k] * want.x + nor[k + 1] * want.y + nor[k + 2] * want.z < 0;
	if (flip) for (let i = 0; i < nor.length; i++) nor[i] = -nor[i];
	return { pos, nor, flip };
}

/** A thin sheet with no thickness: one face over a (u, v) grid. */
export function sheet(fn: Fn, nu: number, nv: number, o: SheetOpts = {}): THREE.BufferGeometry {
	const { pos, nor, flip } = grid(fn, nu, nv, o);
	const W = nu + 1;
	const uv = new Float32Array(W * (nv + 1) * 2);
	const [su, sv] = o.uv ?? [1, 1];
	for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) uv.set([(i / nu) * su, (j / nv) * sv], (j * W + i) * 2);
	const idx: number[] = [];
	for (let j = 0; j < nv; j++)
		for (let i = 0; i < nu; i++) {
			const a = j * W + i;
			if (flip) idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1);
			else idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
	g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	g.setIndex(idx);
	return g;
}

/**
 * Plate: the same sheet with thickness. A worked face, a back `th` behind it, and a wall round every
 * open edge, so an edge seen side-on is metal and not a line.
 */
export function plate(fn: Fn, nu: number, nv: number, th: number, o: SheetOpts = {}): THREE.BufferGeometry {
	const { pos, nor, flip } = grid(fn, nu, nv, o);
	const W = nu + 1;
	const N = W * (nv + 1);
	const [su, sv] = o.uv ?? [1, 1];
	const P: number[] = [];
	const Nn: number[] = [];
	const U: number[] = [];
	const I: number[] = [];
	// front, then back
	for (let side = 0; side < 2; side++)
		for (let k = 0; k < N; k++) {
			const s = side ? -1 : 1;
			const d = side ? th : 0;
			P.push(pos[k * 3] - nor[k * 3] * d, pos[k * 3 + 1] - nor[k * 3 + 1] * d, pos[k * 3 + 2] - nor[k * 3 + 2] * d);
			Nn.push(nor[k * 3] * s, nor[k * 3 + 1] * s, nor[k * 3 + 2] * s);
			U.push(((k % W) / nu) * su, (Math.floor(k / W) / nv) * sv);
		}
	const quad = (a: number, b: number, c: number, d: number, rev: boolean) => {
		if (rev) I.push(a, c, b, b, c, d);
		else I.push(a, b, c, b, d, c);
	};
	for (let j = 0; j < nv; j++)
		for (let i = 0; i < nu; i++) {
			const a = j * W + i;
			quad(a, a + 1, a + W, a + W + 1, flip);
			quad(N + a, N + a + 1, N + a + W, N + a + W + 1, !flip);
		}
	// walls: each edge's own corners, so the edge is crisp
	const wall = (ring: number[]) => {
		const base = P.length / 3;
		for (let side = 0; side < 2; side++)
			for (const k of ring) {
				const q = (side ? N + k : k) * 3;
				P.push(P[q], P[q + 1], P[q + 2]);
				Nn.push(0, 0, 0);
				U.push(U[k * 2], U[k * 2 + 1]);
			}
		const n = ring.length;
		for (let i = 0; i < n - 1; i++) I.push(base + i, base + n + i, base + i + 1, base + i + 1, base + n + i, base + n + i + 1);
		return [base, n] as const;
	};
	const walls: (readonly [number, number])[] = [];
	const row = (j: number) => Array.from({ length: W }, (_, i) => j * W + i);
	const col = (i: number) => Array.from({ length: nv + 1 }, (_, j) => j * W + i);
	walls.push(wall(row(0)), wall(row(nv)));
	if (!o.closeU) walls.push(wall(col(0)), wall(col(nu)));
	// a wall's normal: square to the edge and to the plate's own normal
	for (const [base, n] of walls) {
		for (let i = 0; i < n; i++) {
			const p0 = (base + Math.max(0, i - 1)) * 3;
			const p1 = (base + Math.min(n - 1, i + 1)) * 3;
			const b0 = (base + n + i) * 3;
			const f0 = (base + i) * 3;
			_a.set(P[p1] - P[p0], P[p1 + 1] - P[p0 + 1], P[p1 + 2] - P[p0 + 2]);
			_b.set(P[b0] - P[f0], P[b0 + 1] - P[f0 + 1], P[b0 + 2] - P[f0 + 2]);
			_n.crossVectors(_a, _b).normalize();
			for (const q of [f0, b0]) {
				Nn[q] = _n.x;
				Nn[q + 1] = _n.y;
				Nn[q + 2] = _n.z;
			}
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
	g.setIndex(I);
	// the walls were wound without knowing which way is out: turn each to face away from the plate's middle
	fixWalls(g, walls);
	return g;
}

function fixWalls(g: THREE.BufferGeometry, walls: (readonly [number, number])[]): void {
	const pos = g.attributes.position as THREE.BufferAttribute;
	const nor = g.attributes.normal as THREE.BufferAttribute;
	const idx = g.index!;
	g.computeBoundingBox();
	const c = g.boundingBox!.getCenter(new THREE.Vector3());
	let at = 0;
	// the walls' triangles follow the two faces' in the index, in the order the walls were made
	const first = walls.length ? walls[0][0] : pos.count;
	for (let i = 0; i < idx.count; i += 3) if (idx.getX(i) >= first && !at) at = i;
	for (const [base, n] of walls) {
		const tris = (n - 1) * 6;
		// which way does this wall face, on the whole?
		let dot = 0;
		for (let i = 0; i < n; i++) {
			_a.fromBufferAttribute(pos, base + i).sub(c);
			_n.fromBufferAttribute(nor, base + i);
			dot += _a.dot(_n);
		}
		if (dot < 0) for (let i = 0; i < n * 2; i++) nor.setXYZ(base + i, -nor.getX(base + i), -nor.getY(base + i), -nor.getZ(base + i));
		// wind each triangle to agree with its normal
		for (let t = at; t < at + tris; t += 3) {
			const i0 = idx.getX(t);
			const i1 = idx.getX(t + 1);
			const i2 = idx.getX(t + 2);
			_a.fromBufferAttribute(pos, i1).sub(_b.fromBufferAttribute(pos, i0));
			const e2 = new THREE.Vector3().fromBufferAttribute(pos, i2).sub(_b);
			_a.cross(e2);
			_n.fromBufferAttribute(nor, i0);
			if (_a.dot(_n) < 0) {
				idx.setX(t + 1, i2);
				idx.setX(t + 2, i1);
			}
		}
		at += tris;
	}
}

const DOME = (() => {
	// a low rivet head: the top of a sphere, six sides
	const g = new THREE.SphereGeometry(1, 6, 2, 0, Math.PI * 2, 0, Math.PI * 0.5);
	return g;
})();
const BALL = new THREE.SphereGeometry(1, 8, 6);
const BOX = new THREE.BoxGeometry(1, 1, 1);

export type Spot = { p: THREE.Vector3; n: THREE.Vector3; up?: THREE.Vector3; s?: [number, number, number] };

/** One small shape stamped at many places, its local y along each place's normal: rivets, bosses, stitches. */
export function stamp(kind: 'dome' | 'ball' | 'box', spots: Spot[], size: [number, number, number]): THREE.BufferGeometry | null {
	if (!spots.length) return null;
	const src = kind === 'dome' ? DOME : kind === 'ball' ? BALL : BOX;
	const m = new THREE.Matrix4();
	const x = new THREE.Vector3();
	const z = new THREE.Vector3();
	const list: THREE.BufferGeometry[] = [];
	for (const sp of spots) {
		const y = sp.n;
		z.copy(sp.up ?? (Math.abs(y.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0)));
		x.crossVectors(z, y).normalize();
		z.crossVectors(x, y).normalize();
		const s = sp.s ?? size;
		m.makeBasis(x.clone().multiplyScalar(s[0]), y.clone().multiplyScalar(s[1]), z.clone().multiplyScalar(s[2]));
		m.setPosition(sp.p);
		const g = src.clone();
		g.applyMatrix4(m);
		list.push(g);
	}
	const out = mergeGeometries(list, false);
	for (const g of list) g.dispose();
	return out;
}

/** Points and outward normals along a line drawn on a surface: where rivets go. */
export function along(fn: Fn, u0: number, v0: number, u1: number, v1: number, count: number, facing?: THREE.Vector3): Spot[] {
	const out: Spot[] = [];
	const e = 0.01;
	for (let i = 0; i < count; i++) {
		const t = count === 1 ? 0.5 : i / (count - 1);
		const u = u0 + (u1 - u0) * t;
		const v = v0 + (v1 - v0) * t;
		const p = fn(u, v);
		_a.subVectors(fn(Math.min(1, u + e), v), fn(Math.max(0, u - e), v));
		_b.subVectors(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e)));
		const n = new THREE.Vector3().crossVectors(_a, _b).normalize();
		const want = facing ?? _n.set(p.x, 0.02, p.z);
		if (n.dot(want) < 0) n.negate();
		out.push({ p, n });
	}
	return out;
}

/** The edge of a (u, v) surface as one loop of points, for a rolled rim. `sides` picks which edges: left, top, right, bottom. */
export function border(fn: Fn, n: number, sides: ('u0' | 'v1' | 'u1' | 'v0')[] = ['u0', 'v1', 'u1']): THREE.Vector3[] {
	const out: THREE.Vector3[] = [];
	for (const s of sides)
		for (let i = 0; i <= n; i++) {
			const t = i / n;
			const p = s === 'u0' ? fn(0, t) : s === 'v1' ? fn(t, 1) : s === 'u1' ? fn(1, 1 - t) : fn(1 - t, 0);
			if (!out.length || out[out.length - 1].distanceToSquared(p) > 1e-10) out.push(p);
		}
	return out;
}

/** A round rod along a line of points: a rolled rim, a cord, a rib. It keeps the points as given (no smoothing past them). */
export function rod(points: THREE.Vector3[], r: number | ((t: number) => number), o: { radial?: number; closed?: boolean; flat?: number; face?: THREE.Vector3 } = {}): THREE.BufferGeometry {
	const radial = o.radial ?? 6;
	const n = points.length;
	const pos: number[] = [];
	const nor: number[] = [];
	const uv: number[] = [];
	const idx: number[] = [];
	const t = new THREE.Vector3();
	const side = new THREE.Vector3();
	const up = new THREE.Vector3();
	let prevSide: THREE.Vector3 | null = null;
	for (let j = 0; j < n; j++) {
		const a = points[o.closed ? (j - 1 + n) % n : Math.max(0, j - 1)];
		const b = points[o.closed ? (j + 1) % n : Math.min(n - 1, j + 1)];
		t.subVectors(b, a).normalize();
		// carry the frame along the line so the rod does not twist
		if (prevSide) side.copy(prevSide).addScaledVector(t, -prevSide.dot(t));
		else side.crossVectors(t, o.face ?? (Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)));
		if (side.lengthSq() < 1e-12) side.set(1, 0, 0);
		side.normalize();
		up.crossVectors(t, side).normalize();
		prevSide = side.clone();
		const rr = typeof r === 'number' ? r : r(j / (n - 1));
		for (let i = 0; i <= radial; i++) {
			const ang = (i / radial) * Math.PI * 2;
			const cx = Math.cos(ang);
			const sy = Math.sin(ang) * (o.flat ?? 1);
			const nx = side.x * cx + up.x * sy;
			const ny = side.y * cx + up.y * sy;
			const nz = side.z * cx + up.z * sy;
			pos.push(points[j].x + nx * rr, points[j].y + ny * rr, points[j].z + nz * rr);
			const l = Math.hypot(nx, ny, nz) || 1;
			nor.push(nx / l, ny / l, nz / l);
			uv.push(i / radial, j / (n - 1));
		}
	}
	const W = radial + 1;
	const rows = o.closed ? n : n - 1;
	for (let j = 0; j < rows; j++) {
		const j1 = (j + 1) % n;
		for (let i = 0; i < radial; i++) {
			const a = j * W + i;
			const b = j1 * W + i;
			idx.push(a, b, a + 1, a + 1, b, b + 1);
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setIndex(idx);
	return g;
}

/** A turned piece (a finial, a socket, a boss) from a profile of [radius, height] pairs, stood at a place and tilted along `axis`. */
export function turned(profile: [number, number][], o: { at?: THREE.Vector3; axis?: THREE.Vector3; seg?: number; squash?: number } = {}): THREE.BufferGeometry {
	const g = new THREE.LatheGeometry(
		profile.map(([r, y]) => new THREE.Vector2(Math.max(1e-4, r), y)),
		o.seg ?? 20
	);
	if (o.squash) g.scale(1, 1, o.squash);
	if (o.axis) g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), o.axis.clone().normalize()));
	if (o.at) g.translate(o.at.x, o.at.y, o.at.z);
	return g;
}

/** Gather geometry by material and hand back one mesh for each. */
export class Forge {
	private by = new Map<THREE.Material, THREE.BufferGeometry[]>();
	add(mat: THREE.Material, geo: THREE.BufferGeometry | null | undefined): void {
		if (!geo) return;
		if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
		if (!geo.attributes.normal) geo.computeVertexNormals();
		for (const name of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'sway'].includes(name)) geo.deleteAttribute(name);
		const list = this.by.get(mat);
		if (list) list.push(geo);
		else this.by.set(mat, [geo]);
	}
	build(name: string): THREE.Group {
		const out = new THREE.Group();
		out.name = name;
		for (const [mat, list] of this.by) {
			// what sways and what does not are merged alike: the still parts carry a zero sway
			const sways = list.some((g) => g.attributes.sway);
			for (const g of list) {
				if (sways && !g.attributes.sway) g.setAttribute('sway', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
				if (!g.index) {
					const n = g.attributes.position.count;
					g.setIndex(Array.from({ length: n }, (_, i) => i));
				}
			}
			const merged = mergeGeometries(list, false);
			for (const g of list) g.dispose();
			if (!merged) continue;
			const mesh = new THREE.Mesh(merged, mat);
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			out.add(mesh);
		}
		this.by.clear();
		return out;
	}
}
