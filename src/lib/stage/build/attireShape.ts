import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Geometry for dressed figures (metres; a figure faces +Z and stands on y = 0): surfaces lofted
 * through elliptical sections for bodies and garments, bands that lie on them, tubes that follow a
 * bent arm, and the fusing of a finished figure into one mesh per material.
 */

/** A horizontal section: half-width, half-depth, and where its centre sits. */
export type R2 = { rx: number; rz: number; cx?: number; cz?: number };
export type Sec = R2 & { y: number };

/** The same section let out by `ex` at the sides and `ez` front and back. */
export const grow = (b: R2, ex: number, ez = ex): R2 => ({ ...b, rx: b.rx + ex, rz: b.rz + ez });

export type LoftOpts = {
	seg?: number;
	/** Angles covered, radians from straight ahead (0 is the front, ±π the back seam). */
	arc?: [number, number];
	/** Pleats: how many, and how deep at each point down the piece (0 top, 1 hem), as a fraction of the radius. */
	pleat?: { n: number; depth: (t: number) => number };
	/** Texture repeats round and down; `metres` lays the cloth's own weave at true size. */
	uv?: { u: number; v: number } | 'metres';
	/** Wind travel in metres at each point down the piece. */
	sway?: (t: number) => number;
	/** `drape` only: the height between sections, metres. */
	step?: number;
};

/** A surface lofted through elliptical sections, top to bottom. */
export function loft(secs: Sec[], mat: THREE.Material, o: LoftOpts = {}): THREE.Mesh {
	const seg = o.seg ?? 56;
	const [a0, a1] = o.arc ?? [-Math.PI, Math.PI];
	const rows = secs.length - 1;
	const pos: number[] = [];
	const uv: number[] = [];
	const sway: number[] = [];
	const idx: number[] = [];
	for (let j = 0; j <= rows; j++) {
		const s = secs[j];
		const t = j / rows;
		const depth = o.pleat ? o.pleat.depth(t) : 0;
		const amp = o.sway ? o.sway(t) : 0;
		for (let i = 0; i <= seg; i++) {
			const a = a0 + ((a1 - a0) * i) / seg;
			const m = o.pleat ? 1 + depth * (0.5 + 0.5 * Math.cos(o.pleat.n * a)) : 1;
			pos.push((s.cx ?? 0) + s.rx * m * Math.sin(a), s.y, (s.cz ?? 0) + s.rz * m * Math.cos(a));
			if (o.uv === 'metres' || !o.uv) uv.push(a * (s.rx + s.rz) * 0.5, s.y);
			else uv.push(((a - a0) / (a1 - a0)) * o.uv.u, (1 - t) * o.uv.v);
			sway.push(amp, 0, 0);
		}
	}
	for (let j = 0; j < rows; j++) {
		for (let i = 0; i < seg; i++) {
			const a = j * (seg + 1) + i;
			const b = a + seg + 1;
			idx.push(a, b, a + 1, a + 1, b, b + 1);
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	if (o.sway) g.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	const mesh = new THREE.Mesh(g, mat);
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	return mesh;
}

/** The heights a piece is cut at, top to bottom. */
const cutsAt = (yTop: number, yBot: number, step = 0.03): number[] => {
	const n = Math.max(2, Math.ceil((yTop - yBot) / step));
	return Array.from({ length: n + 1 }, (_, i) => yTop + ((yBot - yTop) * i) / n);
};

/** A garment cut to a radius function, sampled every three centimetres. */
export function drape(R: (y: number) => R2, yTop: number, yBot: number, mat: THREE.Material, o: LoftOpts = {}): THREE.Mesh {
	return loft(
		cutsAt(yTop, yBot, o.step).map((y) => ({ y, ...R(y) })),
		mat,
		o
	);
}

/**
 * A garment as it is really made: straight from each section to the next. A band or a facing laid on
 * this, rather than on the curve the garment was cut from, lies on the cloth everywhere, where one laid
 * on the curve would sink under it between sections at the turn of a shoulder.
 * `pieces` are the (top, foot, step) of each `drape` the garment was made with, top to bottom.
 */
export function asCut(R: (y: number) => R2, pieces: [number, number, number?][]): (y: number) => R2 {
	const secs: Sec[] = [];
	for (const [top, foot, step] of pieces) {
		if (top - foot < 1e-6) continue;
		for (const y of cutsAt(top, foot, step)) if (!secs.length || y < secs[secs.length - 1].y - 1e-6) secs.push({ y, ...R(y) });
	}
	if (secs.length < 2) return R;
	return (y) => {
		if (y >= secs[0].y || y <= secs[secs.length - 1].y) return R(y);
		let lo = 0;
		let hi = secs.length - 1;
		while (hi - lo > 1) {
			const mid = (lo + hi) >> 1;
			if (secs[mid].y >= y) lo = mid;
			else hi = mid;
		}
		const a = secs[lo];
		const b = secs[hi];
		const k = (a.y - y) / (a.y - b.y);
		return { rx: a.rx + (b.rx - a.rx) * k, rz: a.rz + (b.rz - a.rz) * k, cx: (a.cx ?? 0) + ((b.cx ?? 0) - (a.cx ?? 0)) * k, cz: (a.cz ?? 0) + ((b.cz ?? 0) - (a.cz ?? 0)) * k };
	};
}

/**
 * A band of cloth or metal lying on a garment: its path is given as (height, angle) points. The band is
 * cut across its width as well as along it and every point of it lies on the garment, so a broad band
 * follows the breast it crosses instead of bridging it as a flat strip.
 */
export function band(R: (y: number) => R2, path: [number, number][], width: number, mat: THREE.Material, lift = 0.004): THREE.Mesh {
	const curve = new THREE.SplineCurve(path.map(([y, a]) => new THREE.Vector2(a, y)));
	const N = Math.max(16, path.length * 10);
	const C = Math.min(5, Math.max(1, Math.ceil(width / 0.015)));
	const at = (y: number, a: number, off: number): THREE.Vector3 => {
		const r = R(y);
		return new THREE.Vector3((r.cx ?? 0) + (r.rx + off) * Math.sin(a), y, (r.cz ?? 0) + (r.rz + off) * Math.cos(a));
	};
	const pos: number[] = [];
	const uv: number[] = [];
	const idx: number[] = [];
	let run = 0;
	let prev: THREE.Vector3 | null = null;
	for (let i = 0; i <= N; i++) {
		const p = curve.getPoint(i / N);
		const q = curve.getPoint(Math.min(1, i / N + 0.01));
		const q0 = curve.getPoint(Math.max(0, i / N - 0.01));
		const P = at(p.y, p.x, lift);
		const T = at(q.y, q.x, lift).sub(at(q0.y, q0.x, lift)).normalize();
		const Nrm = at(p.y, p.x, lift + 0.02).sub(P).normalize();
		const B = new THREE.Vector3().crossVectors(T, Nrm).normalize();
		if (prev) run += P.distanceTo(prev);
		prev = P;
		for (let c = 0; c <= C; c++) {
			const s = -1 + (2 * c) / C;
			// across the band, then back down onto the garment at that height and bearing
			const x = P.x + B.x * s * width * 0.5;
			const y = P.y + B.y * s * width * 0.5;
			const z = P.z + B.z * s * width * 0.5;
			const r = R(y);
			const Q = at(y, Math.atan2((x - (r.cx ?? 0)) / (r.rx + lift), (z - (r.cz ?? 0)) / (r.rz + lift)), lift);
			pos.push(Q.x, Q.y, Q.z);
			uv.push(s * 0.5 * width, run);
		}
		if (i < N)
			for (let c = 0; c < C; c++) {
				const a = i * (C + 1) + c;
				const b = a + C + 1;
				idx.push(a, a + 1, b, b, a + 1, b + 1);
			}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setIndex(idx);
	g.computeVertexNormals();
	const mesh = new THREE.Mesh(g, mat);
	mesh.castShadow = true;
	return mesh;
}

/**
 * An arm as a path: shoulder to elbow to wrist, the elbow rounded. `t` runs 0 at the shoulder to 1 at
 * the wrist, and on past the wrist along the line of the forearm, for sleeves cut longer than the arm.
 */
export type ArmPath = {
	at(t: number): THREE.Vector3;
	tan(t: number): THREE.Vector3;
	/** Across the plane the arm bends in: where a sleeve's thickness lies. */
	side: THREE.Vector3;
	/** Away from the inside of the bend, square to the arm: behind the upper arm, below a raised forearm. */
	out(t: number): THREE.Vector3;
	length: number;
	elbow: number;
	shoulder: THREE.Vector3;
	wrist: THREE.Vector3;
};

export function armPath(S: THREE.Vector3, E: THREE.Vector3, W: THREE.Vector3): ArmPath {
	const up = S.distanceTo(E);
	const fore = E.distanceTo(W);
	const length = up + fore;
	const kE = up / length;
	const ROUND = 0.085;
	const fwd = W.clone().sub(E).normalize();
	const straight = (t: number): THREE.Vector3 => {
		if (t <= kE) return S.clone().lerp(E, t / kE);
		if (t <= 1) return E.clone().lerp(W, (t - kE) / (1 - kE));
		return W.clone().addScaledVector(fwd, (t - 1) * length);
	};
	const at = (t: number): THREE.Vector3 => {
		if (Math.abs(t - kE) >= ROUND) return straight(t);
		const a = straight(kE - ROUND);
		const b = straight(kE + ROUND);
		const k = (t - (kE - ROUND)) / (ROUND * 2);
		// a quadratic through the corner
		return a
			.multiplyScalar((1 - k) * (1 - k))
			.addScaledVector(E, 2 * k * (1 - k))
			.addScaledVector(b, k * k);
	};
	const tan = (t: number): THREE.Vector3 => at(t + 0.01).sub(at(t - 0.01)).normalize();
	const side = new THREE.Vector3().crossVectors(E.clone().sub(S), W.clone().sub(E));
	if (side.lengthSq() < 1e-8) side.set(S.x >= 0 ? -1 : 1, 0, 0);
	side.normalize();
	const out = (t: number): THREE.Vector3 => new THREE.Vector3().crossVectors(tan(t), side).normalize();
	return { at, tan, side, out, length, elbow: kE, shoulder: S.clone(), wrist: W.clone() };
}

export type TubeOpts = {
	/** How far the arm lies inside the top of the tube. A sleeve deeper than this hangs its extra depth away from the arm. */
	hang?: number;
	sway?: number;
	uv?: { u: number; v: number };
	seg?: number;
	radial?: number;
	/** Pleats round the tube, as a fraction of its radius. */
	pleat?: { n: number; depth: number };
};

/**
 * A tube along an arm, from `t0` to `t1`. `a` is its half-thickness across the bend and `b` its
 * half-depth in the plane of the bend; a sleeve deeper than the arm hangs behind the upper arm and
 * below the forearm, as cloth does.
 */
export function armTube(path: ArmPath, t0: number, t1: number, a: (t: number) => number, b: (t: number) => number, mat: THREE.Material, o: TubeOpts = {}): THREE.Mesh {
	const N = o.seg ?? 22;
	const RAD = o.radial ?? 24;
	const pos: number[] = [];
	const uv: number[] = [];
	const sway: number[] = [];
	const idx: number[] = [];
	for (let j = 0; j <= N; j++) {
		const t = t0 + ((t1 - t0) * j) / N;
		const c = path.at(t);
		const n = path.out(t);
		const hb = b(t);
		const ha = a(t);
		c.addScaledVector(n, Math.max(0, hb - (o.hang ?? hb)));
		for (let i = 0; i <= RAD; i++) {
			const ph = (i / RAD) * Math.PI * 2;
			const m = o.pleat ? 1 + o.pleat.depth * (0.5 + 0.5 * Math.cos(o.pleat.n * ph)) * Math.min(1, Math.max(0, t) * 2) : 1;
			const sn = Math.sin(ph) * hb * m;
			const cs = Math.cos(ph) * ha * m;
			pos.push(c.x + n.x * sn + path.side.x * cs, c.y + n.y * sn + path.side.y * cs, c.z + n.z * sn + path.side.z * cs);
			if (o.uv) uv.push((i / RAD) * o.uv.u, (1 - j / N) * o.uv.v);
			else uv.push(ph * (ha + hb) * 0.5, t * path.length);
			// the hanging side of a sleeve moves more than the side on the arm
			sway.push((o.sway ?? 0) * t * t * (0.6 + 0.4 * Math.max(0, Math.sin(ph))), 0, 0);
		}
	}
	for (let j = 0; j < N; j++) {
		for (let i = 0; i < RAD; i++) {
			const p = j * (RAD + 1) + i;
			const q = p + RAD + 1;
			idx.push(p, q, p + 1, p + 1, q, q + 1);
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	if (o.sway) g.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	const mesh = new THREE.Mesh(g, mat);
	mesh.castShadow = true;
	return mesh;
}

/** A smooth lump: an ellipsoid set at a place, optionally turned. */
export function lump(mat: THREE.Material, rx: number, ry: number, rz: number, x: number, y: number, z: number, rot?: [number, number, number]): THREE.Mesh {
	const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 11), mat);
	mesh.scale.set(rx, ry, rz);
	mesh.position.set(x, y, z);
	if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
	mesh.castShadow = true;
	return mesh;
}

/**
 * Fuse a built figure into one mesh per material. A lamellar coat is some sixty rows and a hall holds
 * sixty figures; drawn row by row that is thousands of draws a frame, and twice that with shadows.
 * Geometry with no wind keeps a zero `sway`, which the wind shader leaves where it is.
 */
export function fuse(group: THREE.Object3D): THREE.Group {
	group.updateMatrixWorld(true);
	const by = new Map<THREE.Material, THREE.BufferGeometry[]>();
	// instanced beads and spangles keep their own draw (one geometry stands for many), and so does a mesh coloured by its vertices
	const keep: THREE.Object3D[] = [];
	const kept = (o: THREE.Object3D): boolean => {
		for (let p: THREE.Object3D | null = o.parent; p; p = p.parent) if (keep.includes(p)) return true;
		return false;
	};
	group.traverseVisible((o) => {
		if (o === group || kept(o)) return;
		const mesh = o as THREE.Mesh;
		if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Line).isLine || (o as THREE.Points).isPoints || (mesh.isMesh && (Array.isArray(mesh.material) || (mesh.material as THREE.MeshStandardMaterial).vertexColors))) {
			keep.push(o);
			return;
		}
		if (!mesh.isMesh) return;
		const src = mesh.geometry;
		const interleaved = Object.values(src.attributes).some((a) => (a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute);
		// shared corners stay shared: an indexed mesh runs the vertex shader once per corner, not once per triangle
		const geo = interleaved ? src.toNonIndexed() : src.clone();
		if (!geo.index) {
			const n = geo.attributes.position.count;
			const idx = new Uint32Array(n);
			for (let i = 0; i < n; i++) idx[i] = i;
			geo.setIndex(new THREE.BufferAttribute(idx, 1));
		}
		geo.applyMatrix4(mesh.matrixWorld);
		const count = geo.attributes.position.count;
		if (!geo.attributes.normal) geo.computeVertexNormals();
		if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
		if (!geo.attributes.sway) geo.setAttribute('sway', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
		// cel-painted skin also keeps where its second shade falls (`hollows` in attireBody.ts)
		const cel = !!(mesh.material as THREE.Material).userData.flat;
		if (cel && !geo.attributes.celUnder) geo.setAttribute('celUnder', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
		// the cap of hair keeps how far each point is from its hairline, where the hair thins out (`hairCap` in attireHair.ts)
		const frays = !!(mesh.material as THREE.Material).userData.hairEdge;
		if (frays && !geo.attributes.uv1) geo.setAttribute('uv1', new THREE.Float32BufferAttribute(new Float32Array(count * 2).fill(1), 2));
		for (const name of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'sway'].includes(name) && !(cel && name === 'celUnder') && !(frays && name === 'uv1')) geo.deleteAttribute(name);
		geo.morphAttributes = {};
		geo.clearGroups();
		const mat = mesh.material as THREE.Material;
		const list = by.get(mat);
		if (list) list.push(geo);
		else by.set(mat, [geo]);
	});
	const out = new THREE.Group();
	for (const [mat, list] of by) {
		const merged = mergeGeometries(list, false);
		for (const g of list) g.dispose();
		if (!merged) continue;
		const mesh = new THREE.Mesh(merged, mat);
		mesh.castShadow = true;
		// cel-painted skin takes no cast shadow (skinMaterial in bodyFace.ts)
		mesh.receiveShadow = !mat.userData.flat;
		out.add(mesh);
	}
	for (const o of keep) {
		o.matrixWorld.decompose(o.position, o.quaternion, o.scale);
		out.add(o);
	}
	return out;
}
