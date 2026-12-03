import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Mats } from './mats';

/**
 * A jointed figure in Silla court dress of 651: the round-collared robe, black gauze cap and
 * leather belt taken up from Tang in 649, with the robe colour set by rank as the dress law of 520
 * has it (purple, crimson, blue, yellow). The head is sculpted from a sphere (brow, sockets, nose, lips, jaw), the body
 * and sleeves are lofted through elliptical sections, and everything hangs on a skeleton of groups
 * moved by a small procedural animator: no clips, so every pose blends with every other.
 */

export type Dress = {
	kind: 'official' | 'guard' | 'lady' | 'queen' | 'monk' | 'servant';
	robe: string;
	/** Trim at collar and cuffs. */
	trim?: string;
	height?: number;
	beard?: boolean;
	grey?: boolean;
	/** Carries the ivory tablet of a True Bone in office (650). */
	tablet?: boolean;
	spear?: boolean;
	skin?: string;
	/** `false` leaves the head bare of the kind's own cap or helmet, for a figure that wears something else. */
	hat?: boolean;
	/** Tint of the lamellar plates on a guard; iron grey if unset. */
	armour?: string;
	/** Where the robe's hem hangs, in metres below the hips (negative); by kind if unset: the ankle, or the thigh on a guard. */
	hem?: number;
	/** A skirt of another colour below a jacket; the robe's colour if unset. */
	skirt?: string;
	/** Trousers of another colour; the robe's colour if unset. */
	legs?: string;
};

/** The animator's own numbers, each an angle in radians but `bob` (metres). `hipL`/`armL` are the side at -x. */
export type FigurePose = { hipL: number; hipR: number; kneeL: number; kneeR: number; armL: number; armR: number; elbL: number; elbR: number; bob: number; pitch: number; headX: number; roll: number; twist: number };

/** The skeleton, for anything that poses the figure beyond walking (the games' fighters and riders). */
export type FigureJoints = {
	body: THREE.Group;
	hips: THREE.Group;
	spine: THREE.Group;
	neck: THREE.Group;
	head: THREE.Group;
	/** [0] at -x, [1] at +x; the figure faces +z, so [0] is its right arm. */
	arms: { shoulder: THREE.Group; elbow: THREE.Group }[];
	legs: { hip: THREE.Group; knee: THREE.Group; ankle: THREE.Group }[];
};

export type Figure = {
	root: THREE.Group;
	height: number;
	/** Drive the pose. `look` turns the head by that yaw (radians, relative to the body).
	 *  `speed` in m/s along the facing; `air` >0 rising, <0 falling, 0 on the ground. */
	animate(
		dt: number,
		s: {
			speed: number;
			air: number;
			swim?: boolean;
			kick?: number;
			bow?: number;
			talk?: boolean;
			land?: number;
			look?: number;
			/** Hold these parts of the pose instead of what walking would give; the robe follows the legs as ever. */
			over?: Partial<FigurePose>;
			/** How fast the pose is reached (per second); 14 on the ground if unset. */
			rate?: number;
		}
	): void;
	joints: FigureJoints;
	dispose(): void;
};

const skinTones = ['#e0b48c', '#d6a67e', '#e6bf9b', '#dcae88'];

/* ------------------------------------------------------------------ geometry helpers */

const cache = new Map<string, THREE.BufferGeometry>();
/** Shapes depend only on build and dress, so every figure of a kind shares them. */
const cached = (key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry => {
	let g = cache.get(key);
	if (!g) {
		g = make();
		cache.set(key, g);
	}
	return g;
};

function tint<T extends THREE.BufferGeometry>(g: T, r = 1, gr = r, b = r): T {
	const n = g.attributes.position.count;
	const c = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) {
		c[i * 3] = r;
		c[i * 3 + 1] = gr;
		c[i * 3 + 2] = b;
	}
	g.setAttribute('color', new THREE.BufferAttribute(c, 3));
	return g;
}

const M = new THREE.Matrix4();
function put<T extends THREE.BufferGeometry>(g: T, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): T {
	M.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
	g.applyMatrix4(M);
	return g;
}

function join(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
	const flat = list.map((g) => {
		const n = g.index ? g.toNonIndexed() : g;
		if (!n.attributes.color) tint(n);
		for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') n.deleteAttribute(k);
		return n;
	});
	return mergeGeometries(flat) ?? flat[0];
}

/** Make the two edges of a wrapped grid share one normal, so no seam shows. */
function weld(g: THREE.BufferGeometry, row: number, rows: number) {
	const n = g.attributes.normal as THREE.BufferAttribute;
	for (let j = 0; j < rows; j++) {
		const a = j * row;
		const b = a + row - 1;
		const x = n.getX(a) + n.getX(b);
		const y = n.getY(a) + n.getY(b);
		const z = n.getZ(a) + n.getZ(b);
		const l = Math.hypot(x, y, z) || 1;
		n.setXYZ(a, x / l, y / l, z / l);
		n.setXYZ(b, x / l, y / l, z / l);
	}
}

/** [height, half-width, half-depth, x offset, z offset] */
type Sec = [number, number, number, number?, number?];

/** A smooth skin through elliptical sections stacked along y. The seam runs down the back. */
function loft(secs: Sec[], segs = 20, cap: 'none' | 'start' | 'end' | 'both' = 'none'): THREE.BufferGeometry {
	const row = segs + 1;
	const pos: number[] = [];
	const uv: number[] = [];
	const idx: number[] = [];
	const up = secs[secs.length - 1][0] > secs[0][0];
	let len = 0;
	for (let j = 0; j < secs.length; j++) {
		const [y, rx, rz, ox = 0, oz = 0] = secs[j];
		if (j > 0) len += Math.hypot(y - secs[j - 1][0], rx - secs[j - 1][1]);
		for (let i = 0; i <= segs; i++) {
			const a = (i / segs) * Math.PI * 2 + Math.PI;
			pos.push(ox + Math.sin(a) * rx, y, oz + Math.cos(a) * rz);
			uv.push(i / segs, len);
		}
		if (j < secs.length - 1)
			for (let i = 0; i < segs; i++) {
				const p = j * row + i;
				const q = p + row;
				if (up) idx.push(p, p + 1, q, p + 1, q + 1, q);
				else idx.push(p, q, p + 1, p + 1, q, q + 1);
			}
	}
	const fan = (j: number, faceUp: boolean) => {
		const [y, , , ox = 0, oz = 0] = secs[j];
		const c = pos.length / 3;
		pos.push(ox, y, oz);
		uv.push(0.5, 0);
		for (let i = 0; i < segs; i++) {
			const p = j * row + i;
			if (faceUp) idx.push(c, p, p + 1);
			else idx.push(c, p + 1, p);
		}
	};
	if (cap === 'start' || cap === 'both') fan(0, !up);
	if (cap === 'end' || cap === 'both') fan(secs.length - 1, up);
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setIndex(idx);
	g.computeVertexNormals();
	weld(g, row, secs.length);
	return g;
}

/* ------------------------------------------------------------------ the head */

const HEAD = { a: 0.088, b: 0.125, c: 0.098, cy: 0.105 };
type Face = { jaw: number; nose: number; cheek: number; brow: number; lips: [number, number, number]; lash: number };
const facesM: Omit<Face, 'lips' | 'lash'>[] = [
	{ jaw: 0.22, nose: 1, cheek: 1, brow: 1 },
	{ jaw: 0.16, nose: 1.12, cheek: 0.8, brow: 1.2 },
	{ jaw: 0.28, nose: 0.9, cheek: 1.25, brow: 0.9 },
	{ jaw: 0.2, nose: 1.05, cheek: 1.1, brow: 1.1 }
];
const faceOf = (female: boolean, v: number): Face => {
	const f = facesM[v % 4];
	return female
		? { jaw: f.jaw + 0.1, nose: f.nose * 0.82, cheek: f.cheek * 1.05, brow: 0.45, lips: [0.8, 0.36, 0.36], lash: 0.22 }
		: { ...f, lips: [0.76, 0.44, 0.4], lash: 0.5 };
};
const G = (du: number, dv: number, su: number, sv: number) => Math.exp(-(du * du) / (su * su) - (dv * dv) / (sv * sv));

/**
 * A point on the head for a direction: `u` the angle round from straight ahead, `v` height from
 * -1 at the chin to 1 at the crown. `lift` raises the surface (hair), and leaves the face smooth.
 */
function surf(f: Face, u: number, v: number, lift = 0, out = new THREE.Vector3()): THREE.Vector3 {
	const au = Math.abs(u);
	let r = 1 + lift;
	if (lift === 0) {
		r += f.nose * (0.2 * G(au, v + 0.36, 0.1, 0.11) + 0.075 * G(au, v + 0.14, 0.085, 0.2) + 0.04 * G(au - 0.125, v + 0.42, 0.055, 0.055));
		r += 0.04 * f.brow * G(au - 0.34, v - 0.2, 0.3, 0.075);
		r -= 0.085 * G(au - 0.38, v - 0.02, 0.2, 0.11);
		r += 0.04 * f.cheek * G(au - 0.62, v + 0.25, 0.28, 0.2);
		r += 0.045 * G(au, v + 0.575, 0.3, 0.045) + 0.04 * G(au, v + 0.69, 0.24, 0.05) - 0.04 * G(au, v + 0.632, 0.42, 0.024);
		r += 0.05 * G(au, v + 0.93, 0.3, 0.13) - 0.018 * G(au, v + 0.79, 0.25, 0.045);
		r -= 0.02 * G(au - 1.05, v - 0.2, 0.3, 0.3);
	}
	const s = Math.sqrt(Math.max(0, 1 - v * v));
	const x = Math.sin(u) * s;
	const z = Math.cos(u) * s;
	const t = Math.max(0, Math.min(1, (-0.2 - v) / 0.8));
	const tx = 1 - f.jaw * t * t * (3 - 2 * t);
	const tz = z < 0 ? 1 - 0.3 * t : 1;
	return out.set(x * HEAD.a * tx * r, HEAD.cy + v * HEAD.b * r, z * HEAD.c * tz * r * (z > 0 ? 0.95 : 1.04));
}

/** A sphere grid with its columns crowded toward the face, where the detail is. */
function headGrid(w: number, h: number, each: (u: number, v: number, i: number, p: THREE.BufferAttribute) => void): THREE.SphereGeometry {
	const g = new THREE.SphereGeometry(1, w, h);
	const p = g.attributes.position as THREE.BufferAttribute;
	for (let i = 0; i < p.count; i++) {
		const phi = Math.atan2(p.getX(i), p.getZ(i));
		const col = i % (w + 1);
		// the seam column sits at the back: keep both copies on the same line
		const u = col === 0 || col === w ? Math.sign(phi || 1) * Math.PI : phi - 0.6 * Math.sin(phi);
		each(u, Math.max(-1, Math.min(1, p.getY(i))), i, p);
	}
	return g;
}

const eyeAt = (f: Face) => {
	const e = surf(f, 0.38, 0.02);
	return { x: e.x * 0.97, y: e.y, z: e.z - 0.0115 };
};
const EYE_R = 0.0185;
const LID_R = 0.021;

function headGeo(female: boolean, variant: number): THREE.BufferGeometry {
	return cached(`head${female}${variant % 4}`, () => {
		const f = faceOf(female, variant);
		const W = 64;
		const H = 48;
		const v3 = new THREE.Vector3();
		const col = new Float32Array((W + 1) * (H + 1) * 3);
		const g = headGrid(W, H, (u, v, i, p) => {
			surf(f, u, v, 0, v3);
			p.setXYZ(i, v3.x, v3.y, v3.z);
			const au = Math.abs(u);
			let r = 1;
			let gr = 1;
			let b = 1;
			const blush = 0.5 * G(au - 0.62, v + 0.3, 0.26, 0.16);
			gr -= 0.1 * blush;
			b -= 0.12 * blush;
			const shade = 1 - 0.16 * G(au - 0.38, v - 0.02, 0.2, 0.11) - 0.45 * G(au - 0.1, v + 0.455, 0.035, 0.03);
			const lip = Math.min(1, 1.4 * (G(au, v + 0.585, 0.3, 0.042) + G(au, v + 0.685, 0.25, 0.045)));
			r += (f.lips[0] - r) * lip;
			gr += (f.lips[1] - gr) * lip;
			b += (f.lips[2] - b) * lip;
			const crease = 1 - 0.8 * G(au, v + 0.632, 0.4, 0.02);
			col[i * 3] = r * shade * crease;
			col[i * 3 + 1] = gr * shade * crease;
			col[i * 3 + 2] = b * shade * crease;
		});
		g.setAttribute('color', new THREE.BufferAttribute(col, 3));
		g.computeVertexNormals();
		weld(g, W + 1, H + 1);
		const parts: THREE.BufferGeometry[] = [g];
		const e = eyeAt(f);
		for (const s of [-1, 1]) {
			const ear = surf(f, s * 1.6, -0.15);
			parts.push(put(new THREE.TorusGeometry(0.017, 0.0065, 6, 14), ear.x + s * 0.004, ear.y, ear.z - 0.004, 0, s * (Math.PI / 2 - 0.4), 0, 1, 1.45, 1));
			parts.push(put(new THREE.SphereGeometry(0.015, 10, 8), ear.x, ear.y, ear.z - 0.004, 0, s * (Math.PI / 2 - 0.4), 0, 1, 1.4, 0.3));
			// the lower lid
			parts.push(tint(put(new THREE.SphereGeometry(LID_R, 14, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), s * e.x, e.y, e.z, 0.42), 0.9, 0.87, 0.86));
		}
		return join(parts);
	});
}

const hairline: [number, number][] = [[0, 0.62], [0.6, 0.6], [0.9, 0.42], [1.15, 0.22], [1.3, 0], [1.42, 0], [1.5, 0.1], [1.95, 0.08], [2.1, -0.55], [3.2, -0.62]];
const hairAt = (au: number) => {
	for (let i = 1; i < hairline.length; i++)
		if (au <= hairline[i][0]) {
			const [a0, v0] = hairline[i - 1];
			const [a1, v1] = hairline[i];
			return v0 + ((v1 - v0) * (au - a0)) / (a1 - a0);
		}
	return -0.62;
};

/** Everything that grows: the scalp, brows, moustache and beard, and how the hair is dressed. */
function hairGeo(d: Dress, female: boolean, variant: number): THREE.BufferGeometry {
	return cached(`hair${d.kind}${!!d.beard}${variant % 4}`, () => {
		const f = faceOf(female, variant);
		const parts: THREE.BufferGeometry[] = [];
		if (d.kind !== 'monk') {
			// the scalp: a shell over the skull whose lower edge is drawn up to the hairline
			const W = 56;
			const H = 36;
			const v3 = new THREE.Vector3();
			const g = headGrid(W, H, (u, v, i, p) => {
				const edge = hairAt(Math.abs(u));
				const under = edge - v;
				surf(f, u, Math.max(v, edge), under > 0 ? 0.008 : Math.min(0.055, 0.008 + (v - edge) * 0.5), v3);
				p.setXYZ(i, v3.x, v3.y, v3.z);
			});
			g.computeVertexNormals();
			weld(g, W + 1, H + 1);
			parts.push(g);
		}
		const line = (pts: [number, number][], s: number, r: number, lift: number) => {
			const curve = new THREE.CatmullRomCurve3(pts.map(([u, v]) => surf(f, s * u, v).add(new THREE.Vector3(0, 0, lift))));
			return new THREE.TubeGeometry(curve, 8, r, 5);
		};
		for (const s of [-1, 1]) {
			parts.push(line([[0.15, 0.19], [0.34, 0.215], [0.52, 0.205], [0.64, 0.17]], s, female ? 0.0022 : 0.0034, 0.002));
			if (d.beard && !female) parts.push(line([[0.04, -0.5], [0.22, -0.52], [0.42, -0.58], [0.54, -0.7]], s, 0.0034, 0.003));
		}
		if (d.beard && !female) {
			const chin = surf(f, 0, -0.95);
			parts.push(put(new THREE.SphereGeometry(0.02, 10, 8), 0, chin.y - (d.grey ? 0.034 : 0.016), chin.z - 0.008, 0.2, 0, 0, 0.6, d.grey ? 2.6 : 1.3, 0.5));
		}
		if (female) {
			// hair dressed high in a knot with two side loops
			parts.push(put(new THREE.SphereGeometry(0.066, 16, 12), 0, 0.262, -0.03, 0, 0, 0, 1.15, 0.8, 0.95));
			for (const s of [-1, 1]) parts.push(put(new THREE.SphereGeometry(0.042, 12, 10), s * 0.07, 0.235, -0.04));
		} else if (d.kind === 'servant') {
			parts.push(put(new THREE.SphereGeometry(0.033, 12, 10), 0, 0.258, -0.012, 0, 0, 0, 1, 1.15, 1));
			parts.push(new THREE.CylinderGeometry(0.022, 0.03, 0.03, 10).translate(0, 0.232, -0.012));
		}
		return join(parts);
	});
}

/** What is worn on the head, by material: [black cloth or iron, gilt]. */
function hatGeo(kind: Dress['kind']): [THREE.BufferGeometry | null, THREE.BufferGeometry | null] {
	if (kind === 'official') {
		// the black gauze cap: a low crown in front and a taller knot-cover behind
		const cap = cached('hat-official', () =>
			join([
				loft([[0.17, 0.088, 0.097, 0, -0.006], [0.178, 0.09, 0.099, 0, -0.006], [0.205, 0.088, 0.097, 0, -0.006], [0.235, 0.076, 0.086, 0, -0.006], [0.251, 0.045, 0.052, 0, -0.006]], 24, 'end'),
				loft([[0.2, 0.062, 0.036, 0, -0.052], [0.272, 0.064, 0.037, 0, -0.058], [0.298, 0.052, 0.03, 0, -0.058], [0.306, 0.022, 0.013, 0, -0.058]], 18, 'end'),
				new THREE.BoxGeometry(0.15, 0.01, 0.01).translate(0, 0.21, -0.02)
			])
		);
		return [cap, null];
	}
	if (kind === 'guard') {
		// a riveted iron helmet with a neck guard and a spike
		const helm = cached('hat-guard', () =>
			join([
				loft([[0.15, 0.092, 0.106], [0.2, 0.09, 0.104], [0.245, 0.07, 0.082], [0.27, 0.035, 0.04], [0.284, 0.012, 0.012]], 20, 'end'),
				new THREE.TorusGeometry(0.098, 0.006, 6, 24).rotateX(Math.PI / 2).translate(0, 0.152, 0),
				put(new THREE.CylinderGeometry(0.094, 0.13, 0.11, 16, 1, true, Math.PI * 0.5, Math.PI), 0, 0.098, 0, 0, 0, 0, 1, 1, 1.15),
				new THREE.ConeGeometry(0.012, 0.07, 6).translate(0, 0.315, 0)
			])
		);
		return [helm, null];
	}
	if (kind === 'queen') {
		const g = cached('hat-queen', () => {
			const parts: THREE.BufferGeometry[] = [put(new THREE.CylinderGeometry(0.08, 0.079, 0.024, 28, 1, true), 0, 0.192, -0.004, 0, 0, 0, 1, 1, 1.14)];
			for (let i = -2; i <= 2; i++) parts.push(put(new THREE.ConeGeometry(0.011, 0.065, 4), Math.sin(i * 0.42) * 0.08, 0.234, Math.cos(i * 0.42) * 0.091 - 0.004));
			return join(parts);
		});
		return [null, g];
	}
	if (kind === 'lady') return [null, cached('hat-lady', () => new THREE.CylinderGeometry(0.0035, 0.0035, 0.2, 6).rotateZ(Math.PI / 2).translate(0, 0.262, -0.03))];
	return [null, null];
}

function eyesGeo(ex: number): THREE.BufferGeometry {
	return cached(`eyes${ex.toFixed(4)}`, () => {
		const parts: THREE.BufferGeometry[] = [];
		for (const s of [-1, 1]) {
			const white = tint(new THREE.SphereGeometry(EYE_R, 16, 8, 0, Math.PI * 2, 0.52, Math.PI - 0.52), 0.93, 0.91, 0.87);
			const iris = new THREE.SphereGeometry(EYE_R, 16, 5, 0, Math.PI * 2, 0, 0.52);
			const p = iris.attributes.position;
			const c = new Float32Array(p.count * 3);
			for (let i = 0; i < p.count; i++) {
				const th = Math.acos(Math.min(1, p.getY(i) / EYE_R));
				const k = th < 0.22 ? 0 : th > 0.5 ? 0.35 : 1;
				c[i * 3] = 0.2 * k + 0.01;
				c[i * 3 + 1] = 0.11 * k + 0.01;
				c[i * 3 + 2] = 0.055 * k + 0.01;
			}
			iris.setAttribute('color', new THREE.BufferAttribute(c, 3));
			for (const g of [white, iris]) parts.push(put(g, s * ex, 0, 0, Math.PI / 2, 0, 0));
		}
		return join(parts);
	});
}

function lidsGeo(ex: number, lash: number): THREE.BufferGeometry {
	return cached(`lids${ex.toFixed(4)}${lash}`, () => {
		const parts: THREE.BufferGeometry[] = [];
		for (const s of [-1, 1]) {
			const g = new THREE.SphereGeometry(LID_R, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2);
			const p = g.attributes.position;
			const c = new Float32Array(p.count * 3);
			// the rim is the lash line
			for (let i = 0; i < p.count; i++) c.fill(p.getY(i) < LID_R * 0.1 ? lash : 0.92, i * 3, i * 3 + 3);
			g.setAttribute('color', new THREE.BufferAttribute(c, 3));
			parts.push(g.translate(s * ex, 0, 0));
		}
		return join(parts);
	});
}

function handGeo(): THREE.BufferGeometry {
	return cached('hand', () => {
		const parts: THREE.BufferGeometry[] = [
			new THREE.CylinderGeometry(0.021, 0.024, 0.04, 10).translate(0, -0.012, 0),
			put(new THREE.SphereGeometry(0.04, 12, 10), 0, -0.058, 0, 0, 0, 0, 0.82, 1.1, 0.4)
		];
		for (let i = 0; i < 4; i++) parts.push(put(new THREE.CapsuleGeometry(0.0082, i === 0 || i === 3 ? 0.036 : 0.046, 3, 6), (i - 1.5) * 0.0165, -0.118, 0.01, -0.35, 0, (i - 1.5) * -0.05));
		parts.push(put(new THREE.CapsuleGeometry(0.0095, 0.03, 3, 6), 0.036, -0.066, 0.012, -0.3, 0, 0.7));
		return join(parts);
	});
}

/* ------------------------------------------------------------------ cloth and iron */

let woven: { silk: THREE.Texture; hemp: THREE.Texture; scale: THREE.Texture; lamellar: THREE.Material; eye: THREE.Material; dark: THREE.Material } | null = null;
function shared() {
	if (woven) return woven;
	const mk = (size: number, rx: number, ry: number, draw: (c: CanvasRenderingContext2D, s: number) => void) => {
		const cv = document.createElement('canvas');
		cv.width = cv.height = size;
		draw(cv.getContext('2d')!, size);
		const t = new THREE.CanvasTexture(cv);
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.repeat.set(rx, ry);
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = 4;
		return t;
	};
	const weave = (c: CanvasRenderingContext2D, s: number, a: number) => {
		c.fillStyle = '#f6f6f6';
		c.fillRect(0, 0, s, s);
		for (let i = 0; i < s; i += 2) {
			c.fillStyle = `rgba(0,0,0,${a * (0.5 + 0.5 * Math.sin(i * 12.9898) ** 2)})`;
			c.fillRect(0, i, s, 1);
			c.fillRect(i, 0, 1, s);
		}
	};
	// figured silk: pearl roundels round a rosette, the pattern that came down the Silk Road
	const silk = mk(256, 5, 5, (c, s) => {
		weave(c, s, 0.045);
		const roundel = (x: number, y: number) => {
			c.strokeStyle = 'rgba(40,20,0,0.13)';
			c.fillStyle = 'rgba(40,20,0,0.13)';
			c.lineWidth = 2;
			c.beginPath();
			c.arc(x, y, 50, 0, 7);
			c.stroke();
			c.beginPath();
			c.arc(x, y, 34, 0, 7);
			c.stroke();
			for (let i = 0; i < 16; i++) {
				c.beginPath();
				c.arc(x + Math.cos((i * Math.PI) / 8) * 42, y + Math.sin((i * Math.PI) / 8) * 42, 4.2, 0, 7);
				c.fill();
			}
			for (let i = 0; i < 8; i++) {
				c.beginPath();
				c.ellipse(x + Math.cos((i * Math.PI) / 4) * 15, y + Math.sin((i * Math.PI) / 4) * 15, 11, 5, (i * Math.PI) / 4, 0, 7);
				c.fill();
			}
		};
		roundel(s / 2, s / 2);
		for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s]]) roundel(x, y);
	});
	const hemp = mk(128, 12, 12, (c, s) => weave(c, s, 0.16));
	const scale = mk(64, 22, 13, (c, s) => {
		c.fillStyle = '#2c2c2e';
		c.fillRect(0, 0, s, s);
		const g = c.createLinearGradient(0, 0, 0, s);
		g.addColorStop(0, '#f2f2f2');
		g.addColorStop(1, '#8e8e90');
		c.fillStyle = g;
		c.beginPath();
		c.roundRect(4, 3, s - 8, s - 5, 10);
		c.fill();
		c.fillStyle = '#3a2a22';
		for (const x of [22, 42]) c.fillRect(x - 2, 10, 4, 4);
	});
	woven = {
		silk,
		hemp,
		scale,
		lamellar: new THREE.MeshStandardMaterial({ color: '#8f9296', metalness: 0.75, roughness: 0.42, map: scale, bumpMap: scale, bumpScale: 1.2, side: THREE.DoubleSide }),
		eye: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16 }),
		dark: new THREE.MeshStandardMaterial({ color: '#1a1816', roughness: 0.5 })
	};
	// worn by every figure on the page, whichever world it stands in: a world that patches its
	// materials (the stage's rising) takes its own copy of these and leaves them as they are
	for (const m of [woven.lamellar, woven.eye, woven.dark]) m.userData.shared = true;
	return woven;
}

/* ------------------------------------------------------------------ the figure */

export function makeFigure(mats: Mats, d: Dress, seed = 1): Figure {
	const H = d.height ?? 1.72;
	const k = H / 1.72;
	const sh = shared();
	const own: (THREE.Material | THREE.BufferGeometry)[] = [];
	const keep = <T extends THREE.Material | THREE.BufferGeometry>(x: T): T => {
		own.push(x);
		return x;
	};
	const long = d.kind !== 'guard';
	const female = d.kind === 'lady' || d.kind === 'queen';
	const fine = d.kind === 'official' || female;
	const robeMat = keep(
		new THREE.MeshPhysicalMaterial({
			color: d.robe,
			map: fine ? sh.silk : sh.hemp,
			roughness: fine ? 0.5 : 0.85,
			sheen: fine ? 1 : 0.2,
			sheenRoughness: 0.4,
			sheenColor: new THREE.Color(d.robe).lerp(new THREE.Color('#ffffff'), 0.45),
			side: THREE.DoubleSide
		})
	);
	const dyed = (color: string) => {
		const m = keep(robeMat.clone());
		m.color.set(color);
		m.sheenColor.set(color).lerp(new THREE.Color('#ffffff'), 0.45);
		return m;
	};
	const skirtMat = d.skirt ? dyed(d.skirt) : robeMat;
	const legMat = d.legs ? dyed(d.legs) : robeMat;
	const trimMat = keep(new THREE.MeshStandardMaterial({ color: d.trim ?? '#efe9da', roughness: 0.7 }));
	const skinMat = keep(
		new THREE.MeshPhysicalMaterial({ color: d.skin ?? skinTones[seed % 4], vertexColors: true, roughness: 0.52, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ff9c80') })
	);
	const hairMat = keep(new THREE.MeshStandardMaterial({ color: d.grey ? '#8d8b88' : '#15110e', roughness: 0.42 }));
	const darkMat = sh.dark;

	const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Mesh => {
		const o = new THREE.Mesh(g, m);
		o.position.set(x, y, z);
		o.castShadow = true;
		o.receiveShadow = true;
		parent.add(o);
		return o;
	};
	const joint = (parent: THREE.Object3D, x: number, y: number, z: number): THREE.Group => {
		const g = new THREE.Group();
		g.position.set(x, y, z);
		parent.add(g);
		return g;
	};

	const root = new THREE.Group();
	const body = joint(root, 0, 0, 0);
	body.scale.setScalar(k);
	const hips = joint(body, 0, 0.94, 0);
	const bw = female ? 0.9 : d.kind === 'guard' ? 1.05 : 1;
	const build = female ? 'f' : d.kind === 'guard' ? 'g' : 'm';

	/* ---------------------------------------------------------- legs */

	const legs: { hip: THREE.Group; knee: THREE.Group; ankle: THREE.Group }[] = [];
	const thighGeo = cached('thigh', () => loft([[0.03, 0.078, 0.082], [-0.1, 0.082, 0.086], [-0.3, 0.07, 0.074], [-0.47, 0.058, 0.06]], 14));
	const shinGeo = cached('shin', () => loft([[0.03, 0.056, 0.058], [-0.1, 0.06, 0.064, 0, -0.006], [-0.26, 0.048, 0.05], [-0.36, 0.042, 0.046], [-0.42, 0.044, 0.05, 0, 0.004]], 14, 'start'));
	// a soft boot with an upturned toe
	const footGeo = cached('foot', () =>
		loft([[-0.062, 0.018, 0.02, 0, 0.05], [-0.048, 0.038, 0.036, 0, 0.044], [0, 0.044, 0.046, 0, 0.034], [0.08, 0.047, 0.032, 0, 0.048], [0.15, 0.043, 0.023, 0, 0.057], [0.192, 0.03, 0.017, 0, 0.05], [0.208, 0.01, 0.008, 0, 0.038]], 14, 'both').rotateX(Math.PI / 2)
	);
	for (const s of [-1, 1]) {
		const hip = joint(hips, s * 0.095 * bw, 0, 0);
		mesh(thighGeo, legMat, hip);
		const knee = joint(hip, 0, -0.46, 0);
		mesh(shinGeo, darkMat, knee);
		const ankle = joint(knee, 0, -0.4, 0);
		mesh(footGeo, darkMat, ankle);
		legs.push({ hip, knee, ankle });
	}

	/* ---------------------------------------------------------- robe */

	const hem = d.hem ?? (long ? (female ? -0.9 : -0.8) : -0.36);
	const rings = 12;
	const segs = 28;
	const row = segs + 1;
	const flare = female ? 0.35 : 0.28;
	const skirtGeo = keep(new THREE.BufferGeometry());
	const skirtPos = new Float32Array((rings + 1) * row * 3);
	const skirtRest = new Float32Array(skirtPos.length);
	const skirtUv = new Float32Array((rings + 1) * row * 2);
	const skirtIdx: number[] = [];
	for (let j = 0; j <= rings; j++) {
		const t = j / rings;
		const r = 0.166 * bw + (flare - 0.166 * bw) * Math.pow(t, 0.8);
		for (let i = 0; i <= segs; i++) {
			const a = (i / segs) * Math.PI * 2 + Math.PI;
			const o = (j * row + i) * 3;
			// pleats that deepen toward the hem
			const fold = 1 + (0.035 * Math.sin(a * 9 + seed) + 0.02 * Math.sin(a * 17 + seed * 3)) * t;
			skirtRest[o] = Math.sin(a) * r * fold;
			skirtRest[o + 1] = 0.08 + (hem - 0.08) * t;
			skirtRest[o + 2] = Math.cos(a) * r * 0.82 * fold;
			skirtUv[(j * row + i) * 2] = i / segs;
			skirtUv[(j * row + i) * 2 + 1] = t * (0.08 - hem);
			if (j < rings && i < segs) {
				const p = j * row + i;
				skirtIdx.push(p, p + row, p + 1, p + 1, p + row, p + row + 1);
			}
		}
	}
	skirtPos.set(skirtRest);
	skirtGeo.setAttribute('position', new THREE.BufferAttribute(skirtPos, 3));
	skirtGeo.setAttribute('uv', new THREE.BufferAttribute(skirtUv, 2));
	skirtGeo.setIndex(skirtIdx);
	skirtGeo.computeVertexNormals();
	weld(skirtGeo, row, rings + 1);
	const skirt = new THREE.Mesh(skirtGeo, skirtMat);
	skirt.castShadow = true;
	skirt.receiveShadow = true;
	hips.add(skirt);

	const spine = joint(hips, 0, 0.06, 0);
	const torsoSecs = (grow = 0): Sec[] =>
		(
			[
				[-0.05, 0.17, 0.138],
				[0.04, 0.17, 0.136],
				[0.14, 0.176, 0.141, 0, 0.004],
				[0.26, 0.188, 0.142, 0, 0.006],
				[0.36, 0.2, 0.134, 0, 0.002],
				[0.425, 0.192, 0.122],
				[0.462, 0.15, 0.1],
				[0.488, 0.095, 0.078],
				[0.506, 0.062, 0.06]
			] as Sec[]
		).map(([y, rx, rz, ox, oz]) => [y, rx * bw + grow, rz * (female ? 0.94 : 1) + grow, ox, oz]);
	if (d.kind === 'guard') {
		// lamellar: small iron plates laced in rows over the body, with a skirt of the same
		const armour = cached('armour', () =>
			join([loft(torsoSecs(0.012).slice(0, 6), 24), loft([[0.0, 0.19, 0.15], [-0.14, 0.215, 0.17], [-0.36, 0.265, 0.21]], 24), loft(torsoSecs(0.004).slice(5), 24, 'end')])
		);
		const plates = d.armour ? keep(Object.assign((sh.lamellar as THREE.MeshStandardMaterial).clone(), { color: new THREE.Color(d.armour) })) : sh.lamellar;
		mesh(armour, plates, spine);
	} else {
		mesh(cached(`torso${build}`, () => loft(torsoSecs(), 26, 'end')), robeMat, spine);
		// a black leather belt with gilt plaques, straps hanging at the hips
		mesh(cached(`belt${build}`, () => loft([[0.012, 0.175 * bw, 0.141], [0.02, 0.178 * bw, 0.144], [0.06, 0.178 * bw, 0.144], [0.068, 0.175 * bw, 0.141]], 26)), darkMat, spine);
		if (d.kind === 'official' || d.kind === 'queen') {
			mesh(
				cached(`plaques${build}`, () => {
					const parts: THREE.BufferGeometry[] = [];
					for (let i = -3; i <= 3; i++) {
						const a = i * 0.3;
						parts.push(put(new THREE.BoxGeometry(0.03, 0.032, 0.008), Math.sin(a) * 0.18 * bw, 0.04, Math.cos(a) * 0.146, 0, a, 0));
					}
					for (const s of [-1, 1]) parts.push(put(new THREE.BoxGeometry(0.016, 0.2, 0.006), Math.sin(s * 1.05) * 0.182 * bw, -0.07, Math.cos(s * 1.05) * 0.15, 0, s * 1.05, 0));
					return join(parts);
				}),
				mats.gilt,
				spine
			);
		}
	}
	// the round collar, lying lower at the throat
	mesh(cached('collar', () => new THREE.TorusGeometry(0.07, 0.017, 8, 24).rotateX(Math.PI / 2 - 0.2).translate(0, 0.492, 0.006)), d.kind === 'guard' ? robeMat : trimMat, spine);
	if (d.tablet) mesh(cached('tablet', () => put(new THREE.BoxGeometry(0.042, 0.24, 0.008), 0.075, 0.13, 0.148, -0.03, 0, -0.2)), mats.ivory, spine);

	/* ---------------------------------------------------------- arms */

	const arms: { shoulder: THREE.Group; elbow: THREE.Group }[] = [];
	const wide = d.kind === 'guard' || d.kind === 'servant' ? 0.062 : female ? 0.13 : 0.105;
	const upperGeo = cached('upper', () => loft([[0.04, 0.02, 0.03], [0.022, 0.048, 0.058], [-0.01, 0.06, 0.068], [-0.12, 0.066, 0.07], [-0.3, 0.064, 0.068]], 14, 'start'));
	// the sleeve widens to the cuff and hangs: with the forearm raised, the pouch falls below the wrist
	const sleeveGeo = cached(`sleeve${wide}`, () => {
		const drop = (wide - 0.06) * 0.95;
		return loft([[0.03, 0.062, 0.066], [-0.05, 0.066, 0.072, 0, -drop * 0.15], [-0.15, 0.068, 0.06 + (wide - 0.06) * 0.7, 0, -drop * 0.55], [-0.25, 0.066, wide, 0, -drop], [-0.272, 0.062, wide * 0.97, 0, -drop], [-0.262, 0.056, wide * 0.9, 0, -drop]], 16);
	});
	for (const s of [-1, 1]) {
		const shoulder = joint(spine, s * 0.176 * bw, 0.395, 0);
		mesh(upperGeo, robeMat, shoulder);
		const elbow = joint(shoulder, 0, -0.29, 0);
		elbow.rotation.order = 'YXZ';
		mesh(sleeveGeo, robeMat, elbow);
		const hand = mesh(handGeo(), skinMat, elbow, 0, -0.262, 0);
		hand.scale.x = -s;
		hand.rotation.y = s * 1.2;
		arms.push({ shoulder, elbow });
	}

	/* ---------------------------------------------------------- head */

	const neck = joint(spine, 0, 0.5, 0);
	mesh(cached('neck', () => tint(loft([[-0.03, 0.05, 0.05], [0.03, 0.045, 0.047], [0.1, 0.05, 0.052, 0, -0.006]], 14))), skinMat, neck);
	const head = joint(neck, 0, 0.052, 0);
	const face = faceOf(female, seed);
	mesh(headGeo(female, seed), skinMat, head);
	mesh(hairGeo(d, female, seed), hairMat, head);
	const eye = eyeAt(face);
	const eyes = mesh(eyesGeo(eye.x), sh.eye, head, 0, eye.y, eye.z);
	eyes.castShadow = false;
	const lids = mesh(lidsGeo(eye.x, face.lash), skinMat, head, 0, eye.y, eye.z);
	lids.castShadow = false;
	const [hatCloth, hatGilt] = d.hat === false ? [null, null] : hatGeo(d.kind);
	if (hatCloth) mesh(hatCloth, d.kind === 'guard' ? mats.iron : darkMat, head);
	if (hatGilt) mesh(hatGilt, mats.gilt, head);
	let ties: THREE.Mesh | null = null;
	if (d.kind === 'official' && d.hat !== false) {
		// the two tails of the cap, hanging at the nape
		ties = mesh(cached('ties', () => join([-1, 1].map((s) => new THREE.BoxGeometry(0.028, 0.2, 0.003, 1, 4, 1).translate(s * 0.03, -0.1, 0)))), darkMat, head, 0, 0.2, -0.097);
	}

	let spearObj: THREE.Object3D | null = null;
	if (d.spear) {
		spearObj = joint(arms[1].elbow, 0, -0.3, 0.02);
		mesh(keep(new THREE.CylinderGeometry(0.014, 0.016, 2.5, 8)), mats.wood, spearObj, 0, 0.35, 0);
		mesh(keep(new THREE.ConeGeometry(0.03, 0.3, 4)), mats.iron, spearObj, 0, 1.75, 0);
	}

	/* ---------------------------------------------------------- animation */

	let phase = seed * 1.7;
	let breath = seed;
	let squash = 0;
	let drag = 0;
	let blink = 1 + ((seed * 0.37) % 3);
	let shut = 0;
	let glance = 0;
	let glanceAt = 0;
	let glanceIn = 1;
	let headYaw = 0;
	const pose: FigurePose = { hipL: 0, hipR: 0, kneeL: 0, kneeR: 0, armL: 0, armR: 0, elbL: 0, elbR: 0, bob: 0, pitch: 0, headX: 0, roll: 0, twist: 0 };
	const to = (cur: number, want: number, rate: number, dt: number) => cur + (want - cur) * Math.min(1, rate * dt);
	const LID_OPEN = -0.4;
	const LID_SHUT = 0.46;

	const animate: Figure['animate'] = (dt, s) => {
		const sp = Math.abs(s.speed);
		const run = Math.min(1, sp / 5.4);
		// past a run the stride lengthens and the legs reach further, as a sprinter bounds, instead of
		// the same stride turning over ever faster; at a run or slower nothing changes
		const bound = Math.max(0, sp - 5.4);
		const stride = 0.66 + run * 0.75 + bound * 0.13;
		phase += (sp / stride) * dt * Math.PI;
		breath += dt;
		const moving = Math.min(1, sp / 0.6);
		const amp = (0.34 + run * 0.5 + Math.min(0.3, bound * 0.04)) * moving;
		const sw = Math.sin(phase);
		const cw = Math.cos(phase);
		const want: FigurePose = { hipL: 0, hipR: 0, kneeL: 0, kneeR: 0, armL: 0, armR: 0, elbL: -0.12, elbR: -0.12, bob: 0, pitch: 0, headX: 0, roll: 0, twist: 0 };
		if (s.swim) {
			want.pitch = 1.05;
			want.hipL = Math.sin(breath * 5) * 0.35;
			want.hipR = -want.hipL;
			want.armL = -2.4 + Math.sin(breath * 2.4) * 0.7;
			want.armR = -2.4 - Math.sin(breath * 2.4) * 0.7;
			want.headX = -0.7;
		} else if (s.air !== 0) {
			const up = s.air > 0;
			want.hipL = up ? -0.75 : -0.2;
			want.hipR = up ? 0.2 : -0.35;
			want.kneeL = up ? 1.25 : 0.4;
			want.kneeR = up ? 0.55 : 0.6;
			want.armL = up ? -1.1 : -0.5;
			want.armR = up ? -0.7 : -0.9;
			want.elbL = want.elbR = -0.5;
			want.pitch = up ? 0.1 : -0.04;
		} else {
			want.hipL = sw * amp;
			want.hipR = -sw * amp;
			want.kneeL = Math.max(0, -cw) * amp * 1.5 + run * 0.12;
			want.kneeR = Math.max(0, cw) * amp * 1.5 + run * 0.12;
			want.armL = -sw * amp * (0.55 + run * 0.6);
			want.armR = sw * amp * (0.55 + run * 0.6);
			want.elbL = want.elbR = -0.14 - run * 1.0;
			// the body drops twice a stride, and the pelvis rolls and turns with the leading leg
			want.bob = -Math.abs(sw) * 0.035 * moving * (1 + run);
			want.pitch = run * 0.16;
			want.roll = cw * 0.04 * moving * (1 + run * 0.5);
			want.twist = -sw * amp * 0.22;
			if (moving < 0.2) {
				// standing: hands folded into the sleeves at the belt, as a courtier waits
				const fold = long && !d.spear ? 1 : 0;
				want.armL = -0.08 * fold;
				want.armR = -0.08 * fold;
				want.elbL = want.elbR = -1.38 * fold - 0.1;
				want.roll = Math.sin(breath * 0.23 + seed) * 0.018;
			}
		}
		if (s.kick && s.kick > 0) {
			want.hipR = -1.25 * Math.sin(s.kick * Math.PI);
			want.kneeR = 0.5 * (1 - s.kick);
			want.armL = -0.8;
			want.pitch = -0.1;
		}
		if (s.bow && s.bow > 0) {
			const e = Math.sin(Math.min(1, s.bow) * Math.PI);
			want.pitch = 0.75 * e;
			want.armL = want.armR = -0.6;
			want.elbL = want.elbR = -1.3;
			want.headX = 0.25 * e;
		}
		if (s.talk) {
			want.armR = -0.5 + Math.sin(breath * 3.1) * 0.18;
			want.elbR = -1.25 + Math.sin(breath * 2.3) * 0.25;
			want.headX = Math.sin(breath * 2.1) * 0.05;
		}
		if (s.over) Object.assign(want, s.over);
		const rate = s.rate ?? (s.air !== 0 ? 9 : 14);
		for (const key of Object.keys(pose) as (keyof FigurePose)[]) pose[key] = to(pose[key], want[key], rate, dt);

		if (s.land && s.land > 0) squash = Math.min(0.22, s.land * 0.02);
		squash = to(squash, 0, 9, dt);
		drag = to(drag, Math.min(sp, 7), 5, dt);

		legs[0].hip.rotation.x = pose.hipL;
		legs[1].hip.rotation.x = pose.hipR;
		legs[0].knee.rotation.x = pose.kneeL;
		legs[1].knee.rotation.x = pose.kneeR;
		// feet stay near level on the ground and trail toe-down behind
		const flat = s.air !== 0 || s.swim ? 0.3 : 0.8;
		legs[0].ankle.rotation.x = Math.max(-0.5, Math.min(0.9, -(pose.hipL + pose.kneeL) * flat + (s.swim ? 0.8 : 0)));
		legs[1].ankle.rotation.x = Math.max(-0.5, Math.min(0.9, -(pose.hipR + pose.kneeR) * flat + (s.swim ? 0.8 : 0)));
		arms[0].shoulder.rotation.x = pose.armL;
		arms[1].shoulder.rotation.x = d.spear ? -0.35 : pose.armR;
		arms[0].shoulder.rotation.z = -0.1 - run * 0.08;
		arms[1].shoulder.rotation.z = 0.1 + run * 0.08;
		arms[0].elbow.rotation.x = pose.elbL;
		arms[1].elbow.rotation.x = d.spear ? -1.2 : pose.elbR;
		const foldL = Math.max(0, Math.min(1, (-pose.elbL - 0.9) * 2.2)) * (run < 0.1 ? 1 : 0);
		const foldR = d.spear ? 0 : Math.max(0, Math.min(1, (-pose.elbR - 0.9) * 2.2)) * (run < 0.1 ? 1 : 0);
		arms[0].elbow.rotation.y = foldL * 1.2;
		arms[1].elbow.rotation.y = -foldR * 1.2;
		if (spearObj) spearObj.rotation.x = 1.55;
		hips.position.y = 0.94 + pose.bob - squash * 0.9;
		hips.rotation.z = pose.roll;
		hips.rotation.y = pose.twist;
		spine.rotation.x = pose.pitch + Math.sin(breath * 1.3) * 0.012;
		spine.rotation.y = -pose.twist * 1.7;
		spine.rotation.z = -pose.roll * 1.3;
		spine.scale.set(1, 1 + Math.sin(breath * 1.3) * 0.008, 1 + Math.sin(breath * 1.3) * 0.015);
		body.rotation.x = s.swim ? pose.pitch * 0.6 : 0;

		// the head: turn to whoever is near, or look idly about; nod with the stride
		const idle = Math.sin(breath * 0.37 + seed) * 0.14 * (1 - moving);
		headYaw = to(headYaw, s.look !== undefined ? Math.max(-1, Math.min(1, s.look)) : idle, 4, dt);
		neck.rotation.y = headYaw * 0.4 + pose.twist * 0.7;
		head.rotation.y = headYaw * 0.6;
		head.rotation.x = pose.headX - pose.pitch * 0.5 + Math.abs(cw) * 0.02 * moving;
		head.rotation.z = Math.sin(breath * 0.29 + seed * 2) * 0.03 * (1 - moving);

		// eyes: a blink every few seconds, and small glances
		blink -= dt;
		if (blink < 0) {
			shut = 1;
			blink = 1.8 + ((breath * 7.31 + seed) % 4.2);
		}
		shut = Math.max(0, shut - dt * 6.5);
		const closed = s.bow && s.bow > 0 ? 0.6 : Math.sin(Math.min(1, shut) * Math.PI);
		glanceIn -= dt;
		if (glanceIn < 0) {
			glanceAt = (((breath * 3.7 + seed) % 1) - 0.5) * 0.22;
			glanceIn = 0.8 + ((breath * 5.3) % 2.4);
		}
		glance = to(glance, glanceAt, 18, dt);
		eyes.rotation.x = glance - closed * 0.1;
		lids.rotation.x = LID_OPEN + (LID_SHUT - LID_OPEN) * closed + glance * 0.6;

		if (ties) ties.rotation.x = 0.16 + run * 0.9 + Math.sin(breath * 5) * 0.08 * (0.3 + run);

		// the robe hangs off the thighs: each half of the hem follows its leg, and the whole trails at speed
		const p = skirtGeo.attributes.position as THREE.BufferAttribute;
		for (let j = 1; j <= rings; j++) {
			const t = j / rings;
			for (let i = 0; i <= segs; i++) {
				const o = (j * row + i) * 3;
				const x0 = skirtRest[o];
				const side = 0.5 + 0.5 * Math.tanh(x0 / 0.06);
				const hip = pose.hipL * (1 - side) + pose.hipR * side;
				const dropY = -skirtRest[o + 1];
				const push = -Math.sin(hip) * dropY * 0.92;
				const front = skirtRest[o + 2] > 0 ? 1 : 0.55;
				const a = (i / segs) * 6.2832;
				skirtPos[o] = x0 * (1 + Math.sin(breath * 3.1 + a * 3) * 0.012 * t * (0.4 + run));
				skirtPos[o + 2] = skirtRest[o + 2] + push * front * Math.pow(t, 0.7) - drag * 0.016 * t * t + Math.sin(breath * 4 + a * 5) * 0.007 * t * (0.3 + run);
				skirtPos[o + 1] = skirtRest[o + 1] + Math.abs(push) * 0.12 * t + drag * 0.004 * t;
			}
		}
		p.needsUpdate = true;
		skirtGeo.computeVertexNormals();
		weld(skirtGeo, row, rings + 1);
	};

	return {
		root,
		height: H,
		animate,
		joints: { body, hips, spine, neck, head, arms, legs },
		dispose() {
			for (const o of own) o.dispose();
		}
	};
}
