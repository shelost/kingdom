import * as THREE from 'three';
import { Batch, xf, type Mats } from './mats';
import type { Solid, World } from './physics';

/**
 * A timber hall built to be walked through: stone platform and steps, swelling columns on round
 * base stones, tie beams, bracket arms, purlins, rafters, a board soffit and a ridged tile roof with
 * lotus end tiles. Local frame: origin at the platform's foot, +z is the front, +x to the right.
 *
 * What each element stands on is in `evidence.ts`; in short the parts follow excavated Silla stone
 * and tile work and the timbers recovered from Wolji, and the assembly follows the period convention.
 */

export type Face = 'open' | 'wall' | 'window' | 'door';
export type Rank = 'royal' | 'office' | 'plain';
export type Side = 's' | 'n' | 'e' | 'w';

export type HallSpec = {
	bays: number[];
	depth: number[];
	colH: number;
	base: number;
	roof?: 'hipgable' | 'hip' | 'gable';
	rank?: Rank;
	/** One face for the whole side, or one per bay. `s` is the front. */
	faces?: Partial<Record<Side, Face | Face[]>>;
	steps?: Side[];
	/** Owl-tail finials on the ridge. */
	chimi?: boolean;
	thatch?: boolean;
};

export type Door = {
	/** World position of the middle of the doorway, at the floor. */
	x: number;
	y: number;
	z: number;
	leaves: [THREE.Object3D, THREE.Object3D];
	solid: Solid;
	open: boolean;
	/** 0 shut, 1 open: eased toward `open` every frame. */
	swing: number;
};

export type HallOut = {
	group: THREE.Group;
	doors: Door[];
	w: number;
	d: number;
	/** World height of the floor and the ridge. */
	floor: number;
	ridge: number;
	/** Eave corners in world space, where the wind bells hang. */
	corners: THREE.Vector3[];
	/** A local floor point as world x, z. */
	place(lx: number, lz: number): [number, number];
	yaw: number;
};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const SIDE_YAW: Record<Side, number> = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };

function centres(spans: number[]): number[] {
	const total = spans.reduce((a, b) => a + b, 0);
	const out = [-total / 2];
	for (const s of spans) out.push(out[out.length - 1] + s);
	return out;
}

/** Reverse the winding of a geometry that was mirrored, so its faces still point out. */
function flip(g: THREE.BufferGeometry): void {
	if (g.index) {
		const a = g.index;
		for (let i = 0; i < a.count; i += 3) {
			const t = a.getX(i + 1);
			a.setX(i + 1, a.getX(i + 2));
			a.setX(i + 2, t);
		}
		return;
	}
	for (const attr of Object.values(g.attributes)) {
		const arr = attr.array as Float32Array;
		const n = attr.itemSize;
		for (let i = 0; i < attr.count; i += 3) {
			for (let c = 0; c < n; c++) {
				const t = arr[(i + 1) * n + c];
				arr[(i + 1) * n + c] = arr[(i + 2) * n + c];
				arr[(i + 2) * n + c] = t;
			}
		}
	}
}

/** Accumulates raw triangles for one material, so a roof is three geometries and not ten thousand. */
class Tris {
	pos: number[] = [];
	uv: number[] = [];
	idx: number[] = [];
	vert(p: THREE.Vector3, u: number, v: number): number {
		this.pos.push(p.x, p.y, p.z);
		this.uv.push(u, v);
		return this.pos.length / 3 - 1;
	}
	quad(a: number, b: number, c: number, d: number): void {
		this.idx.push(a, b, c, a, c, d);
	}
	geometry(): THREE.BufferGeometry | null {
		if (!this.idx.length) return null;
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
		g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
		g.setIndex(this.idx);
		g.computeVertexNormals();
		return g;
	}
}

export function buildHall(mats: Mats, world: World, x: number, y: number, z: number, yaw: number, spec: HallSpec, name = 'hall'): HallOut {
	const rank = spec.rank ?? 'office';
	const royal = rank === 'royal';
	const kind = spec.roof ?? (royal ? 'hipgable' : 'hip');
	const b = new Batch();
	b.base = xf(x, y, z, yaw);
	const cos = Math.cos(yaw);
	const sin = Math.sin(yaw);
	const place = (lx: number, lz: number): [number, number] => [x + lx * cos + lz * sin, z - lx * sin + lz * cos];
	const solidBox = (lx: number, lz: number, w: number, d: number, y0: number, y1: number, localYaw = 0, thin = false) => {
		const [wx, wz] = place(lx, lz);
		return world.box(wx, wz, w, d, y + y0, y + y1, yaw + localYaw, thin);
	};

	const xs = centres(spec.bays);
	const zs = centres(spec.depth);
	const nb = spec.bays.length;
	const nd = spec.depth.length;
	const W = xs[nb] - xs[0];
	const D = zs[nd] - zs[0];
	const H = spec.colH;
	const base = spec.base;
	const top = base + H;
	const R = Math.max(0.17, Math.min(0.34, H * 0.052));
	const apron = royal ? 1.7 : rank === 'office' ? 1.2 : 0.9;

	/* ---------------------------------------------------------- platform and steps */

	const pw = W + apron * 2;
	const pd = D + apron * 2;
	b.box('courses', pw, base - 0.14, pd, xf(0, 0, 0), 1.1);
	b.box('granite', pw + 0.16, 0.14, pd + 0.16, xf(0, base - 0.14, 0), 1.6);
	b.box('brick', W + 0.4, 0.02, D + 0.4, xf(0, base, 0), 1.2);
	if (royal) {
		// corner and intermediate post stones of a framed platform
		for (const sx of [-1, 1]) {
			for (const sz of [-1, 1]) b.box('granite', 0.34, base - 0.14, 0.34, xf((sx * pw) / 2, 0, (sz * pd) / 2), 1.6);
		}
		for (let i = 1; i < nb; i++) for (const sz of [-1, 1]) b.box('granite', 0.22, base - 0.14, 0.1, xf(xs[i], 0, (sz * (pd + 0.06)) / 2), 1.6);
	}
	solidBox(0, 0, pw + 0.16, pd + 0.16, -3, base + 0.02);

	for (const side of spec.steps ?? ['s']) {
		const a = SIDE_YAW[side];
		const along = side === 's' || side === 'n';
		const edge = (along ? pd : pw) / 2 + 0.08;
		const spans = along ? spec.bays : spec.depth;
		const sw = Math.min(spans[Math.floor(spans.length / 2)] + (royal ? 1.4 : 0.4), (along ? W : D) - 0.4);
		const n = Math.max(1, Math.ceil(base / 0.19));
		const rise = base / n;
		const run = 0.36;
		const m = xf(0, 0, 0, a);
		for (let i = 1; i < n; i++) {
			const depth = (n - i) * run;
			const lz = edge + depth / 2;
			b.box('granite', sw, i * rise, depth, m.clone().multiply(xf(0, 0, lz)), 1.6);
			solidBox(Math.sin(a) * lz, Math.cos(a) * lz, sw, depth, -3, i * rise, a);
		}
		// cheek stones down both sides
		for (const sx of [-1, 1]) {
			const p0 = V((sx * (sw + 0.3)) / 2, base + 0.05, edge).applyMatrix4(m);
			const p1 = V((sx * (sw + 0.3)) / 2, 0.12, edge + (n - 1) * run + 0.2).applyMatrix4(m);
			b.bar('granite', p0, p1, 0.3, 0.22);
		}
	}

	/* ---------------------------------------------------------- columns */

	const ring = (i: number, j: number) => i === 0 || i === nb || j === 0 || j === nd;
	const inner = (i: number, j: number) => nd >= 3 && nb >= 4 && (i === 1 || i === nb - 1 || j === 1 || j === nd - 1) && i >= 1 && i <= nb - 1 && j >= 1 && j <= nd - 1;
	const profile = [0, 0.33, 0.66, 1].map((t) => new THREE.Vector2(R * (t === 0 ? 0.93 : t < 0.5 ? 1 : t < 0.9 ? 0.9 : 0.8), t * H));
	for (let i = 0; i <= nb; i++) {
		for (let j = 0; j <= nd; j++) {
			if (!ring(i, j) && !inner(i, j)) continue;
			const cx = xs[i];
			const cz = zs[j];
			const g = new THREE.LatheGeometry(profile, 12);
			const uv = g.attributes.uv;
			for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getY(k) * H) / 1.6, uv.getX(k) * 3);
			b.add(royal ? 'timber' : 'timberDark', g, xf(cx, base, cz));
			b.box('granite', R * 3.6, 0.07, R * 3.6, xf(cx, base, cz), 1.6);
			b.cyl('granite', R * 1.55, R * 1.3, 0.09, xf(cx, base + 0.07, cz), 14);
			b.box('bracket', R * 2.3, 0.2, R * 2.3, xf(cx, top, cz));
			const [wx, wz] = place(cx, cz);
			world.cyl(wx, wz, R * 1.05, y + base, y + top);
		}
	}

	/* ---------------------------------------------------------- tie beams, brackets, purlins */

	const braH = rank === 'plain' ? 0.2 : royal ? 0.78 : 0.5;
	const yP = top + braH;
	const beamMat = royal ? 'band' : 'timberDark';
	const perimeter: [THREE.Vector3, THREE.Vector3, number][] = [];
	for (let i = 0; i < nb; i++) {
		for (const j of [0, nd]) perimeter.push([V(xs[i], 0, zs[j]), V(xs[i + 1], 0, zs[j]), j === 0 ? -1 : 1]);
	}
	for (let j = 0; j < nd; j++) {
		for (const i of [0, nb]) perimeter.push([V(xs[i], 0, zs[j]), V(xs[i], 0, zs[j + 1]), i === 0 ? -2 : 2]);
	}
	for (const [p, q] of perimeter) {
		b.bar(beamMat, V(p.x, top - 0.16, p.z), V(q.x, top - 0.16, q.z), 0.2, 0.3, false, royal ? 0.9 : 0);
		if (rank !== 'plain') {
			// the inverted-V strut between columns, as on the Goguryeo murals and at Horyu-ji
			const mid = p.clone().add(q).multiplyScalar(0.5);
			const span = p.distanceTo(q);
			for (const s of [-1, 1]) {
				const foot = mid.clone().lerp(s < 0 ? p : q, Math.min(0.42, 0.75 / span) * 2);
				b.bar('bracket', V(foot.x, top + 0.03, foot.z), V(mid.x, yP - 0.2, mid.z), 0.1, 0.12);
			}
			b.box('bracket', 0.22, 0.14, 0.22, xf(mid.x, yP - 0.3, mid.z));
		}
	}
	if (rank !== 'plain') {
		for (let i = 0; i <= nb; i++) {
			for (let j = 0; j <= nd; j++) {
				if (!ring(i, j)) continue;
				const cx = xs[i];
				const cz = zs[j];
				const outX = i === 0 ? -1 : i === nb ? 1 : 0;
				const outZ = j === 0 ? -1 : j === nd ? 1 : 0;
				const tiers = royal ? 2 : 1;
				for (let t = 0; t < tiers; t++) {
					const yy = top + 0.2 + t * 0.3;
					const reach = 0.55 + t * 0.32;
					// arms along the wall line
					if (outZ !== 0) {
						b.box('bracket', reach * 2, 0.17, 0.17, xf(cx, yy, cz));
						for (const s of [-1, 1]) b.box('bracket', 0.2, 0.12, 0.2, xf(cx + s * (reach - 0.1), yy + 0.17, cz));
					}
					if (outX !== 0) {
						b.box('bracket', 0.17, 0.17, reach * 2, xf(cx, yy, cz));
						for (const s of [-1, 1]) b.box('bracket', 0.2, 0.12, 0.2, xf(cx, yy + 0.17, cz + s * (reach - 0.1)));
					}
					// arms out toward the eave
					if (outZ !== 0) {
						b.box('bracket', 0.17, 0.17, reach + 0.3, xf(cx, yy, cz + outZ * (reach / 2)));
						b.box('bracket', 0.2, 0.12, 0.2, xf(cx, yy + 0.17, cz + outZ * (reach + 0.05)));
					}
					if (outX !== 0) {
						b.box('bracket', reach + 0.3, 0.17, 0.17, xf(cx + outX * (reach / 2), yy, cz));
						b.box('bracket', 0.2, 0.12, 0.2, xf(cx + outX * (reach + 0.05), yy + 0.17, cz));
					}
				}
			}
		}
	}
	// wall purlin, and for a royal hall the eave purlin carried on the bracket arms
	const purlin = (off: number, r: number) => {
		const hx = W / 2 + off;
		const hz = D / 2 + off;
		const c = [V(-hx, yP, -hz), V(hx, yP, -hz), V(hx, yP, hz), V(-hx, yP, hz)];
		for (let k = 0; k < 4; k++) b.bar(royal ? 'timber' : 'timberDark', c[k], c[(k + 1) % 4], r * 2, r * 2, true);
	};
	purlin(0, 0.14);
	if (royal) purlin(0.92, 0.12);

	/* ---------------------------------------------------------- roof shape */

	const over = royal ? 2.5 : rank === 'office' ? 1.8 : 1.3;
	const gable = kind === 'gable';
	const ex = W / 2 + (gable ? 0.95 : over);
	const ez = D / 2 + over;
	const pitch = spec.thatch ? 0.8 : royal ? 0.66 : 0.6;
	const f = (d: number) => pitch * (0.7 * d + (0.3 * d * d) / ez);
	const y0 = yP + 0.3 - f(over);
	const dg = Math.min(ez * 0.72, over + spec.bays[0] * (royal ? 1 : 0.8));
	const xg = ex - dg;
	const lift = royal ? 0.85 : rank === 'office' ? 0.5 : 0.25;
	const roofY = (px: number, pz: number): number => {
		const ax = Math.abs(px);
		const az = Math.abs(pz);
		const dz = ez - az;
		const dx = ex - ax;
		let d: number;
		if (gable) d = dz;
		else if (kind === 'hip') d = Math.min(dz, dx);
		else d = ax <= xg ? dz : Math.min(dz, dx);
		const up = gable ? 0.25 * lift * Math.pow(ax / ex, 3) : lift * Math.pow(ax / ex, 3) * Math.pow(az / ez, 3);
		return y0 + f(Math.max(0, d)) + up;
	};
	const yR = y0 + f(ez);
	const xr = gable ? ex : kind === 'hip' ? Math.max(0.6, ex - ez) : xg;

	/* ---------------------------------------------------------- tile rows, soffit, end tiles */

	const tile = new Tris();
	const pan = new Tris();
	const board = new Tris();
	const ends = new Tris();
	const pitchW = spec.thatch ? 0.6 : 0.33;
	const rT = 0.088;
	const eaveLine: THREE.Vector3[][] = [];

	/** One row of tile from the eave up the slope. `c` is the unit direction across the row. */
	const row = (pts: THREE.Vector3[], c: THREE.Vector3, out: THREE.Vector3) => {
		const n = pts.length;
		const normals: THREE.Vector3[] = [];
		for (let k = 0; k < n; k++) {
			const t = pts[Math.min(n - 1, k + 1)].clone().sub(pts[Math.max(0, k - 1)]).normalize();
			const nn = new THREE.Vector3().crossVectors(t, c).normalize();
			if (nn.y < 0) nn.negate();
			normals.push(nn);
		}
		let run = 0;
		const ia: number[] = [];
		const ib: number[] = [];
		const sa: number[] = [];
		const sb: number[] = [];
		const ring: number[][] = [];
		for (let k = 0; k < n; k++) {
			if (k > 0) run += pts[k].distanceTo(pts[k - 1]);
			const p = pts[k];
			const half = c.clone().multiplyScalar(pitchW / 2);
			ia.push(pan.vert(p.clone().sub(half), 0, run));
			ib.push(pan.vert(p.clone().add(half), 1, run));
			const under = p.clone().addScaledVector(normals[k], -0.11);
			sa.push(board.vert(under.clone().sub(half), under.x / 1.5 + under.z / 1.5, run / 1.5));
			sb.push(board.vert(under.clone().add(half), under.x / 1.5 + under.z / 1.5 + pitchW / 1.5, run / 1.5));
			if (!spec.thatch) {
				const r: number[] = [];
				for (let a = 0; a <= 4; a++) {
					const ang = (a / 4) * Math.PI;
					const q = p.clone().addScaledVector(c, Math.cos(ang) * rT).addScaledVector(normals[k], Math.sin(ang) * rT * 0.95);
					r.push(tile.vert(q, a / 4, run / 1.6));
				}
				ring.push(r);
			}
		}
		for (let k = 0; k + 1 < n; k++) {
			pan.quad(ia[k], ib[k], ib[k + 1], ia[k + 1]);
			board.quad(sa[k], sb[k], sb[k + 1], sa[k + 1]);
			if (!spec.thatch) for (let a = 0; a < 4; a++) tile.quad(ring[k][a], ring[k][a + 1], ring[k + 1][a + 1], ring[k + 1][a]);
		}
		if (!spec.thatch) {
			// the round lotus end tile closing the row at the eave
			const centre = pts[0].clone().addScaledVector(normals[0], rT * 0.35).addScaledVector(out, 0.015);
			const up = new THREE.Vector3(0, 1, 0);
			const i0 = ends.vert(centre, 0.5, 0.5);
			const rr = rT * 1.28;
			const rim: number[] = [];
			for (let a = 0; a <= 10; a++) {
				const ang = (a / 10) * Math.PI * 2;
				rim.push(ends.vert(centre.clone().addScaledVector(c, Math.cos(ang) * rr).addScaledVector(up, Math.sin(ang) * rr), 0.5 + Math.cos(ang) * 0.5, 0.5 + Math.sin(ang) * 0.5));
			}
			// wind so the disc faces outward
			const flip = new THREE.Vector3().crossVectors(c, up).dot(out) < 0;
			for (let a = 0; a < 10; a++) ends.idx.push(i0, flip ? rim[a + 1] : rim[a], flip ? rim[a] : rim[a + 1]);
		}
	};

	const sample = (from: THREE.Vector2, to: THREE.Vector2): THREE.Vector3[] => {
		const len = from.distanceTo(to);
		const n = Math.max(1, Math.ceil(len / 1.25));
		const pts: THREE.Vector3[] = [];
		for (let k = 0; k <= n; k++) {
			const px = from.x + ((to.x - from.x) * k) / n;
			const pz = from.y + ((to.y - from.y) * k) / n;
			pts.push(V(px, roofY(px, pz), pz));
		}
		return pts;
	};

	for (const sz of [-1, 1]) {
		const line: THREE.Vector3[] = [];
		const count = Math.max(2, Math.round((2 * ex) / pitchW));
		for (let k = 0; k < count; k++) {
			const px = -ex + ((k + 0.5) * 2 * ex) / count;
			const ax = Math.abs(px);
			const hipHere = !gable && (kind === 'hip' || ax > xg);
			const topZ = hipHere ? Math.max(0, ez - (ex - ax)) : 0;
			if (ez - topZ < 0.12) continue;
			const pts = sample(new THREE.Vector2(px, sz * ez), new THREE.Vector2(px, sz * topZ));
			row(pts, V(1, 0, 0), V(0, 0, sz));
			line.push(pts[0]);
		}
		eaveLine.push(line);
	}
	if (!gable) {
		for (const sx of [-1, 1]) {
			const line: THREE.Vector3[] = [];
			const count = Math.max(2, Math.round((2 * ez) / pitchW));
			for (let k = 0; k < count; k++) {
				const pz = -ez + ((k + 0.5) * 2 * ez) / count;
				const az = Math.abs(pz);
				let topX = ex - (ez - az);
				if (kind === 'hipgable') topX = Math.max(topX, xg);
				topX = Math.max(0, topX);
				if (ex - topX < 0.12) continue;
				const pts = sample(new THREE.Vector2(sx * ex, pz), new THREE.Vector2(sx * topX, pz));
				row(pts, V(0, 0, 1), V(sx, 0, 0));
				line.push(pts[0]);
			}
			eaveLine.push(line);
		}
	}
	const put = (mat: Parameters<Batch['add']>[0], t: Tris) => {
		const g = t.geometry();
		if (g) b.add(mat, g);
	};
	put(spec.thatch ? 'straw' : 'tilePan', pan);
	put('tile', tile);
	put('board', board);
	put('lotus', ends);

	// the eave board under the tile ends
	for (const line of eaveLine) {
		for (let k = 0; k + 1 < line.length; k += 2) {
			const p = line[k];
			const q = line[Math.min(line.length - 1, k + 2)];
			b.bar(royal ? 'timber' : 'timberDark', V(p.x, p.y - 0.13, p.z), V(q.x, q.y - 0.13, q.z), 0.1, 0.1);
		}
	}

	/* ---------------------------------------------------------- rafters */

	const rr = royal ? 0.075 : 0.06;
	const rafterMat = royal ? 'timber' : 'timberDark';
	const gap = royal ? 0.42 : 0.5;
	const rafter = (from: THREE.Vector2, to: THREE.Vector2) => {
		const len = from.distanceTo(to);
		const n = len > 3.2 ? 2 : 1;
		let prev: THREE.Vector3 | null = null;
		for (let k = 0; k <= n; k++) {
			const px = from.x + ((to.x - from.x) * k) / n;
			const pz = from.y + ((to.y - from.y) * k) / n;
			const p = V(px, roofY(px, pz) - 0.2, pz);
			if (prev) b.bar(rafterMat, prev, p, rr * 2, rr * 2, true);
			prev = p;
		}
	};
	for (const sz of [-1, 1]) {
		for (let px = -ex + 0.35; px <= ex - 0.35; px += gap) {
			const ax = Math.abs(px);
			const hipHere = !gable && (kind === 'hip' || ax > xg);
			const topZ = hipHere ? Math.max(0, ez - (ex - ax)) : 0;
			if (ez - topZ < 0.5) continue;
			rafter(new THREE.Vector2(px, sz * (ez - 0.1)), new THREE.Vector2(px, sz * topZ));
		}
	}
	if (!gable) {
		for (const sx of [-1, 1]) {
			for (let pz = -ez + 0.35; pz <= ez - 0.35; pz += gap) {
				let topX = ex - (ez - Math.abs(pz));
				if (kind === 'hipgable') topX = Math.max(topX, xg);
				topX = Math.max(0, topX);
				if (ex - topX < 0.5) continue;
				rafter(new THREE.Vector2(sx * (ex - 0.1), pz), new THREE.Vector2(sx * topX, pz));
			}
		}
	}

	/* ---------------------------------------------------------- ridges, hips, finials */

	const ridgeBar = (pts: THREE.Vector3[], w: number, h: number) => {
		for (let k = 0; k + 1 < pts.length; k++) {
			b.bar('tile', pts[k], pts[k + 1], w, h);
			b.bar('tile', pts[k].clone().setY(pts[k].y + h / 2), pts[k + 1].clone().setY(pts[k + 1].y + h / 2), w * 0.55, w * 0.55, true);
		}
	};
	const rh = royal ? 0.5 : 0.34;
	const corners: THREE.Vector3[] = [];
	if (!spec.thatch) {
		ridgeBar([V(-xr, yR + rh / 2, 0), V(xr, yR + rh / 2, 0)], royal ? 0.4 : 0.3, rh);
		for (const sx of [-1, 1]) {
			for (const sz of [-1, 1]) {
				if (gable) {
					// bargeboards under the verge
					const pts = sample(new THREE.Vector2(sx * (ex - 0.06), sz * ez), new THREE.Vector2(sx * (ex - 0.06), 0)).map((p) => p.setY(p.y - 0.18));
					for (let k = 0; k + 1 < pts.length; k++) b.bar('timberDark', pts[k], pts[k + 1], 0.07, 0.32);
					const top2 = sample(new THREE.Vector2(sx * (ex - 0.12), sz * ez), new THREE.Vector2(sx * (ex - 0.12), 0)).map((p) => p.setY(p.y + 0.12));
					ridgeBar(top2, 0.24, 0.2);
					continue;
				}
				const pts: THREE.Vector3[] = [];
				if (kind === 'hip') {
					for (let k = 0; k <= 6; k++) {
						const s = k / 6;
						const px = sx * (xr + s * (ex - xr));
						const pz = sz * s * ez;
						pts.push(V(px, roofY(px, pz) + 0.15, pz));
					}
				} else {
					for (let k = 0; k <= 3; k++) {
						const pz = (sz * (ez - dg) * k) / 3;
						pts.push(V(sx * xg, roofY(sx * (xg - 0.02), pz) + 0.15, pz));
					}
					for (let k = 1; k <= 4; k++) {
						const s = k / 4;
						const px = sx * (xg + s * dg);
						const pz = sz * (ez - dg + s * dg);
						pts.push(V(px, roofY(px, pz) + 0.15, pz));
					}
				}
				ridgeBar(pts, royal ? 0.3 : 0.24, royal ? 0.3 : 0.22);
				// the hip rafter from the corner column out to the eave corner
				const tip = V(sx * (ex - 0.05), roofY(sx * ex, sz * ez) - 0.24, sz * (ez - 0.05));
				b.bar(rafterMat, V((sx * W) / 2, yP + 0.05, (sz * D) / 2), tip, 0.2, 0.26);
				corners.push(tip.clone().applyMatrix4(b.base));
			}
			if (kind === 'hipgable') {
				// the gable: a boarded triangle set back under the tile, with bargeboards and a hanging fish
				const gx = sx * (xg - 0.22);
				const yb = y0 + f(dg) + 0.02;
				const tri = new THREE.BufferGeometry();
				const hz = ez - dg;
				tri.setAttribute('position', new THREE.Float32BufferAttribute([gx, yb, -hz, gx, yb, hz, gx, yR - 0.05, 0], 3));
				tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, (2 * hz) / 1.5, 0, hz / 1.5, (yR - yb) / 1.5], 2));
				tri.setIndex(sx > 0 ? [0, 2, 1] : [0, 1, 2]);
				tri.computeVertexNormals();
				b.add('plaster', tri);
				for (const sz of [-1, 1]) b.bar('timber', V(gx + sx * 0.05, yb + 0.1, sz * hz), V(gx + sx * 0.05, yR - 0.1, 0), 0.08, 0.3);
				b.box('bracket', 0.07, 0.75, 0.3, xf(gx + sx * 0.1, yR - 1.05, 0));
				b.box('gilt', 0.08, 0.14, 0.14, xf(gx + sx * 0.12, yR - 0.62, 0));
			}
			if (spec.chimi ?? royal) {
				// the owl-tail finial, after the Hwangnyongsa chimi
				const s = royal ? 1 : 0.62;
				const shape = new THREE.Shape();
				shape.moveTo(-0.5, 0);
				shape.lineTo(0.42, 0);
				shape.bezierCurveTo(0.74, 0.5, 0.62, 1.25, -0.18, 1.62);
				shape.bezierCurveTo(0.1, 1.2, 0.02, 0.72, -0.5, 0.42);
				shape.closePath();
				const g = new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 8 });
				g.translate(0, 0, -0.17);
				g.scale(sx * s, s, s);
				if (sx < 0) flip(g);
				b.add('tile', g, xf(sx * (xr - 0.42 * s), yR + rh * 0.6, 0));
				// the ribbed fins down its back
				for (let k = 0; k < 4; k++) b.box('tile', 0.05 * s, 0.34 * s, 0.4 * s, xf(sx * (xr - (0.02 - k * 0.07) * s), yR + rh * 0.6 + (0.25 + k * 0.3) * s, 0, 0, 0, sx * 0.5));
			}
		}
	} else {
		// a thatch ridge roll tied with straw rope
		b.bar('straw', V(-xr, yR + 0.1, 0), V(xr, yR + 0.1, 0), 0.5, 0.5, true);
	}
	if (gable) {
		// boarded gable ends above the end walls
		for (const sx of [-1, 1]) {
			const gx = (sx * W) / 2;
			const tri = new THREE.BufferGeometry();
			const yb = yP;
			tri.setAttribute('position', new THREE.Float32BufferAttribute([gx, yb, -D / 2, gx, yb, D / 2, gx, roofY(gx, 0) - 0.2, 0], 3));
			tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, D / 1.5, 0, D / 3, 1], 2));
			tri.setIndex(sx > 0 ? [0, 2, 1] : [0, 1, 2]);
			tri.computeVertexNormals();
			b.add(spec.thatch ? 'earth' : 'plaster', tri);
		}
	}

	/* ---------------------------------------------------------- roof frame seen from inside */

	for (let i = gable ? 0 : 1; i <= (gable ? nb : nb - 1); i++) {
		const bx = xs[i];
		if (Math.abs(bx) > xr + 0.5 && !gable) continue;
		b.bar(rafterMat, V(bx, yP - 0.05, -D / 2), V(bx, yP - 0.05, D / 2), 0.3, 0.42);
		const yMid = (yP + yR) / 2;
		const half = D / 4;
		b.bar(rafterMat, V(bx, yMid, -half), V(bx, yMid, half), 0.24, 0.3);
		for (const s of [-1, 1]) b.box(rafterMat, 0.22, yMid - yP - 0.15, 0.22, xf(bx, yP + 0.15, s * half));
		b.box(rafterMat, 0.22, Math.max(0.1, yR - yMid - 0.5), 0.22, xf(bx, yMid + 0.15, 0));
	}
	b.bar(rafterMat, V(-xr, yR - 0.42, 0), V(xr, yR - 0.42, 0), 0.26, 0.26, true);

	/* ---------------------------------------------------------- walls, windows, doors */

	const doors: Door[] = [];
	const doorGroup = new THREE.Group();
	// the leaves swing in code even where a Blender model stands in for the hall (palace.ts, hallGlb.ts)
	doorGroup.name = 'doors';
	const wallTop = top - 0.31;
	const faceOf = (side: Side, k: number, n: number): Face => {
		const f0 = spec.faces?.[side];
		if (!f0) return 'wall';
		if (typeof f0 === 'string') return f0;
		return f0[Math.min(k, n - 1)] ?? 'wall';
	};
	const panel = (side: Side, k: number, n: number, p: THREE.Vector3, q: THREE.Vector3) => {
		const face = faceOf(side, k, n);
		if (face === 'open') return;
		const L = p.distanceTo(q) - R * 1.6;
		const mid = p.clone().add(q).multiplyScalar(0.5);
		const a = SIDE_YAW[side];
		const m = xf(mid.x, base, mid.z, a);
		const hgt = wallTop - base;
		const frame = royal ? 'timber' : 'timberDark';
		b.box(frame, L, 0.2, 0.2, m.clone().multiply(xf(0, 0, 0)));
		if (face === 'wall') {
			b.box('plaster', L, hgt - 0.2, 0.12, m.clone().multiply(xf(0, 0.2, 0)), 1.8);
			b.box(frame, L, 0.14, 0.17, m.clone().multiply(xf(0, hgt * 0.56, 0)));
			if (L > 3) b.box(frame, 0.14, hgt - 0.2, 0.17, m.clone().multiply(xf(0, 0.2, 0)));
			solidBox(mid.x, mid.z, L + R * 1.6, 0.2, base, wallTop, a, true);
		} else if (face === 'window') {
			const sill = 0.95;
			const head = Math.min(hgt - 0.5, 2.5);
			b.box('plaster', L, sill - 0.2, 0.12, m.clone().multiply(xf(0, 0.2, 0)), 1.8);
			b.box(frame, L, 0.12, 0.2, m.clone().multiply(xf(0, sill, 0)));
			b.box(frame, L, 0.12, 0.2, m.clone().multiply(xf(0, head, 0)));
			b.box('plaster', L, hgt - head - 0.12, 0.12, m.clone().multiply(xf(0, head + 0.12, 0)), 1.8);
			// upright bars: light and air, no paper
			const nBar = Math.max(3, Math.round(L / 0.16));
			for (let i = 0; i < nBar; i++) b.box('timberDark', 0.045, head - sill - 0.12, 0.045, m.clone().multiply(xf(-L / 2 + ((i + 0.5) * L) / nBar, sill + 0.12, 0, Math.PI / 4)));
			solidBox(mid.x, mid.z, L + R * 1.6, 0.2, base, wallTop, a, true);
		} else {
			const dh = Math.min(hgt - 0.35, royal ? 3.1 : 2.4);
			const dw = Math.min(L - 0.36, royal ? 3.2 : 2.2);
			const jamb = (L - dw) / 2;
			for (const s of [-1, 1]) {
				b.box(frame, 0.18, dh + 0.2, 0.22, m.clone().multiply(xf(s * (dw / 2 + 0.09), 0, 0)));
				if (jamb > 0.3) {
					b.box('plaster', jamb - 0.18, hgt - 0.2, 0.12, m.clone().multiply(xf(s * (dw / 2 + 0.18 + (jamb - 0.18) / 2), 0.2, 0)), 1.8);
					const off = s * (dw / 2 + jamb / 2);
					solidBox(mid.x + Math.cos(a) * off, mid.z - Math.sin(a) * off, jamb, 0.2, base, wallTop, a, true);
				}
			}
			b.box(frame, dw + 0.36, 0.2, 0.22, m.clone().multiply(xf(0, dh, 0)));
			if (hgt - dh - 0.2 > 0.1) b.box('plaster', dw + 0.36, hgt - dh - 0.2, 0.12, m.clone().multiply(xf(0, dh + 0.2, 0)), 1.8);
			solidBox(mid.x, mid.z, dw + 0.36, 0.2, base + dh, wallTop, a, true);
			// two plank leaves on pivots; they swing inward
			const g = new THREE.Group();
			g.position.set(mid.x, base + 0.04, mid.z);
			g.rotation.y = a;
			const leaves: THREE.Object3D[] = [];
			for (const s of [-1, 1]) {
				const pivot = new THREE.Group();
				pivot.position.x = (s * dw) / 2;
				const geo = new THREE.BoxGeometry(dw / 2 - 0.01, dh - 0.05, 0.07);
				geo.translate((-s * dw) / 4, (dh - 0.05) / 2, 0);
				const leaf = new THREE.Mesh(geo, mats.door);
				leaf.castShadow = leaf.receiveShadow = true;
				const pull = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 6, 14), mats.bronze);
				pull.position.set(-s * (dw / 2 - 0.16), dh * 0.45, 0.06);
				const boss = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mats.gilt);
				boss.position.set(-s * (dw / 2 - 0.16), dh * 0.45 + 0.07, 0.05);
				pivot.add(leaf, pull, boss);
				g.add(pivot);
				leaves.push(pivot);
			}
			doorGroup.add(g);
			const [wx, wz] = place(mid.x, mid.z);
			doors.push({ x: wx, y: y + base, z: wz, leaves: leaves as [THREE.Object3D, THREE.Object3D], solid: solidBox(mid.x, mid.z, dw, 0.16, base, base + dh, a, true), open: false, swing: 0 });
		}
	};
	for (let i = 0; i < nb; i++) {
		panel('s', i, nb, V(xs[i], 0, zs[nd]), V(xs[i + 1], 0, zs[nd]));
		panel('n', nb - 1 - i, nb, V(xs[i], 0, zs[0]), V(xs[i + 1], 0, zs[0]));
	}
	for (let j = 0; j < nd; j++) {
		panel('e', nd - 1 - j, nd, V(xs[nb], 0, zs[j]), V(xs[nb], 0, zs[j + 1]));
		panel('w', j, nd, V(xs[0], 0, zs[j]), V(xs[0], 0, zs[j + 1]));
	}

	const group = b.build(mats, name);
	doorGroup.applyMatrix4(xf(x, y, z, yaw));
	group.add(doorGroup);
	return { group, doors, w: W, d: D, floor: y + base + 0.02, ridge: y + yR + rh, corners, place, yaw };
}

/** Ease a door toward open or shut; its solid lets go as soon as it starts to move. */
export function swingDoor(d: Door, dt: number): void {
	const want = d.open ? 1 : 0;
	if (d.swing === want) return;
	d.swing += Math.sign(want - d.swing) * Math.min(Math.abs(want - d.swing), dt * 1.8);
	const e = d.swing * d.swing * (3 - 2 * d.swing);
	d.leaves[0].rotation.y = e * 1.75;
	d.leaves[1].rotation.y = -e * 1.75;
	d.solid.on = d.swing < 0.25;
}
