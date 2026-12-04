/**
 * Miniatures of the real cities and holy places for the 3D map: Surabol's crescent palace
 * and nine-storey pagoda, Sabi under Busosan, Jangan's walls on the Taedong, the General's
 * Tomb at Gungnae, Ansi on its ridges, the tumuli of Goryeong climbing their hill, the
 * altar on Manisan, the dolmens, the shrines of the three mountains, and more.
 *
 * Each site is a handful of pieces at their surveyed places (heritage-register and survey
 * coordinates where the thing still stands or has been dug). Two scales, like a diorama:
 * the plan is spread a few times its true size, so the pieces of one city stand apart,
 * and every building is drawn larger again, so a pagoda can be found on a map that shows
 * a whole kingdom. Walls, ramparts and ponds lie on the ground at the plan's scale, every
 * vertex on the relief; buildings stand whole at their point.
 *
 * Every piece says how sure we are of it (`status`): `standing` survives, `excavated` is
 * known from the dig, `recorded` is placed from the annals, `legend` is the story's, and
 * `placed` is the chronicle's own guess at what stood there. Built with the stage's kit
 * (its roofs, pagodas and Cheomseongdae), then flattened to one vertex-coloured mesh per
 * piece, so a whole city is a few draw calls. The map loads this file only when it is
 * zoomed in on the peninsula.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chaikin, resample, rng, type P2 } from './geo';
import { Builder, at, box, cheomseongdae, cylinder, roof, stonePagoda, woodPagoda, type Mat, type Palette, type RoofTile } from './kit';

export type MiniStatus = 'standing' | 'excavated' | 'recorded' | 'legend' | 'placed';
export type LonLat = [number, number];
export type MiniEra = { from?: number; to?: number };

export type MiniPiece = {
	/** Where it stands, lon/lat. */
	at: LonLat;
	/**
	 * `model`: built whole at the model scale and stood on the ground at its point.
	 * `ground`: laid on the land: its plan (metres from `at`, x east, z south) at the
	 * site's spread, its heights at the model scale, each vertex on the relief.
	 */
	lay: 'model' | 'ground';
	/** Compass bearing the front faces; 180, south, unless set. */
	face?: number;
	era?: MiniEra;
	status: MiniStatus;
	/** Times the site's model scale: small things (an altar, a dolmen) are drawn larger to be found. */
	scale?: number;
	what: string;
	/** Wiki entry for this piece, where it has its own; else the site's. */
	wiki?: string;
	make: (b: Builder) => void;
};

export type MiniSite = {
	id: string;
	en: string;
	ko: string;
	/** Wiki entry a click opens. */
	wiki?: string;
	/** The site's middle, lon/lat. */
	at: LonLat;
	/** How many times its true size the plan is spread. */
	spread?: number;
	/** World size of one model metre, in true metres (the model scale). */
	model?: number;
	pieces: MiniPiece[];
};

export const MINI_SPREAD = 6;
export const MINI_MODEL = 40;

export function inEra(e: MiniEra | undefined, year: number): boolean {
	if (!e) return true;
	if (e.from != null && year < e.from) return false;
	if (e.to != null && year >= e.to) return false;
	return true;
}

/* ------------------------------------------------------------------ plan helpers */

/** Lon/lat → metres from `o`: x east, z south. */
function metres(o: LonLat, p: LonLat): P2 {
	return [(p[0] - o[0]) * 111320 * Math.cos((o[1] * Math.PI) / 180), -(p[1] - o[1]) * 110574];
}

/** A path given in lon/lat, as metres from the piece's point. */
const route = (o: LonLat, pts: LonLat[]): P2[] => pts.map((p) => metres(o, p));

/** An oval of `rx` by `rz` metres, turned `deg` clockwise, wobbled a little so it reads as built on real ground. */
function oval(rx: number, rz: number, deg = 0, wobble = 0.06, seed = 1, n = 28): P2[] {
	const r = rng(seed);
	const t = (deg * Math.PI) / 180;
	const out: P2[] = [];
	for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2;
		const k = 1 + (r() - 0.5) * 2 * wobble;
		const x = Math.cos(a) * rx * k;
		const z = Math.sin(a) * rz * k;
		out.push([x * Math.cos(t) - z * Math.sin(t), x * Math.sin(t) + z * Math.cos(t)]);
	}
	return chaikin(out, 2, true);
}

/* ------------------------------------------------------------------ ground pieces */

type Profile = [number, number][];
/** Rammed earth (토성): a broad grassy bank. [outward offset, height], plan metres and model metres. */
const EARTH = (t: number, h: number): Profile => [
	[-t, -4],
	[-t * 0.55, h * 0.72],
	[-t * 0.15, h],
	[t * 0.15, h],
	[t * 0.55, h * 0.72],
	[t, -4]
];
/** Dressed stone (석성): battered faces and a parapet on the outer edge. */
const STONE = (t: number, h: number): Profile => [
	[-t * 0.5, -4],
	[-t * 0.4, h],
	[t * 0.28, h],
	[t * 0.28, h * 1.22],
	[t * 0.5, h * 1.22],
	[t * 0.5, -4]
];

/**
 * Plan metres per model metre for the piece being built (the site's model scale over its spread), so a
 * wall's thickness is drawn at the model scale like its height: a bold line round the city, not a hair.
 */
let thick = 1;

/** A bank or wall lofted along a plan path, its cross-section `profile` (offsets in model metres). */
function loft(b: Builder, mat: Mat, path: P2[], profile: Profile, closed: boolean, step = 18): void {
	const pts = resample(path, step, closed);
	profile = profile.map(([o, h]) => [o * thick, h]);
	if (pts.length < 2) return;
	const n = pts.length;
	const rows: THREE.Vector3[][] = profile.map(() => []);
	for (let i = 0; i < n; i++) {
		const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
		const c = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
		const tx = c[0] - a[0];
		const tz = c[1] - a[1];
		const l = Math.hypot(tx, tz) || 1;
		const nx = tz / l;
		const nz = -tx / l;
		profile.forEach(([off, h], k) => rows[k].push(new THREE.Vector3(pts[i][0] + nx * off, h, pts[i][1] + nz * off)));
	}
	const pos: number[] = [];
	const tri = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3) => pos.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
	const quad = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3, s: THREE.Vector3) => {
		tri(p, q, r);
		tri(p, r, s);
	};
	const last = closed ? n : n - 1;
	for (let k = 0; k < profile.length - 1; k++)
		for (let i = 0; i < last; i++) {
			const j = (i + 1) % n;
			quad(rows[k][i], rows[k][j], rows[k + 1][j], rows[k + 1][i]);
		}
	if (!closed)
		for (const i of [0, n - 1])
			for (let k = 1; k < profile.length - 1; k++) tri(rows[0][i], rows[k][i], rows[k + 1][i]);
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.computeVertexNormals();
	b.push(mat, g);
}

/** Still water inside an outline, a little over the ground, with a stone lip. */
function pond(b: Builder, outline: P2[]): void {
	const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
	const g = new THREE.ShapeGeometry(shape, 1);
	g.rotateX(-Math.PI / 2);
	g.translate(0, 0.8, 0);
	b.push('water', g);
	loft(b, 'stone', outline, [
		[-2.6, -2],
		[-2, 1.2],
		[2, 1.2],
		[2.6, -2]
	], true, 12);
}

/** A low island or mound laid on the ground (in a pond, on a wall's line): plan metres across, model metres high. */
function hummock(b: Builder, x: number, z: number, r: number, h: number, mat: Mat = 'lawn'): void {
	const g = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
	g.scale(r, h, r);
	g.translate(x, -1, z);
	b.push(mat, g);
}

/* ------------------------------------------------------------------ model pieces */

const FOLIAGE = { pine: '#2e5a3c', broad: '#4c7a3a', willow: '#86a34c', zelkova: '#557a35' };

/** A timber hall on a stone platform, read from afar by its red columns and its swept roof. */
function hallLite(
	b: Builder,
	m: THREE.Matrix4,
	o: { w: number; d: number; h?: number; base?: number; tile?: RoofTile; kind?: 'hipgable' | 'hip' | 'pyramid'; wall?: Mat; roofH?: number }
): number {
	const base = o.base ?? 1.4;
	const h = o.h ?? Math.max(4.2, o.d * 0.3);
	box(b, 'stone', m, 0, (base - 5) / 2, 0, o.w + 3.4, base + 5, o.d + 3.4);
	box(b, o.wall ?? 'plaster', m, 0, base + h / 2, 0, o.w - 0.8, h, o.d - 0.8);
	const bays = Math.max(2, Math.round(o.w / 4.6));
	const deep = Math.max(1, Math.round(o.d / 4.6));
	const col = Math.min(1.1, Math.max(0.6, o.w * 0.03));
	for (let i = 0; i <= bays; i++) for (const s of [1, -1]) box(b, 'timber', m, -o.w / 2 + (o.w * i) / bays, base + h / 2, (s * o.d) / 2, col, h, col);
	for (let j = 1; j < deep; j++) for (const s of [1, -1]) box(b, 'timber', m, (s * o.w) / 2, base + h / 2, -o.d / 2 + (o.d * j) / deep, col, h, col);
	box(b, 'door', m, 0, base + h * 0.44, o.d / 2 - 0.3, o.w * 0.55, h * 0.74, 0.3);
	box(b, 'green', m, 0, base + h + 0.45, 0, o.w + 0.6, 0.9, o.d + 0.6);
	const y0 = base + h + 0.9;
	const rh = o.roofH ?? o.d * 0.42 + 1.2;
	roof(b, m, { kind: o.kind ?? 'hipgable', w: o.w, d: o.d, over: Math.max(1.6, o.d * 0.24), y0, h: rh, tile: o.tile, chimi: o.kind !== 'pyramid' });
	return y0 + rh;
}

/** A gate tower on a stone block with a dark passage through it. */
function gateTower(b: Builder, m: THREE.Matrix4, w = 16, tile?: RoofTile): void {
	box(b, 'wallStone', m, 0, 3, 0, w + 6, 12, 11);
	box(b, 'dark', m, 0, 2.6, 0, 4.2, 5.4, 11.4);
	hallLite(b, m.clone().multiply(at(0, 9, 0)), { w, d: 7, h: 3.6, base: 0.2, tile });
}

/** A tiled or thatched house: walls and a ridged roof, no more. */
function house(b: Builder, m: THREE.Matrix4, x: number, z: number, w: number, d: number, rot: number, tile: Mat = 'tile'): void {
	const hm = m.clone().multiply(at(x, 0, z, rot));
	box(b, 'plaster', hm, 0, 0.4, 0, w, 4.4, d);
	const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1);
	g.rotateZ(Math.PI / 2);
	g.rotateX(Math.PI / 6);
	g.scale(w + 1.6, 3.2, (d + 2.2) * 0.58);
	b.push(tile, g, hm.clone().multiply(at(0, 3.6, 0)));
}

/** A block of houses in rows, a lane between each, for the towns. */
function houses(b: Builder, m: THREE.Matrix4, cols: number, rows: number, seed: number, tile: Mat = 'tile', pitch = 15): void {
	const r = rng(seed);
	for (let i = 0; i < cols; i++)
		for (let j = 0; j < rows; j++) {
			if (r() < 0.12) continue;
			const x = (i - (cols - 1) / 2) * pitch + (r() - 0.5) * 3;
			const z = (j - (rows - 1) / 2) * pitch + (r() - 0.5) * 3;
			house(b, m, x, z, 8 + r() * 4, 5 + r() * 2, r() < 0.15 ? Math.PI / 2 : 0, r() < 0.2 ? 'thatch' : tile);
		}
}

function trunk(b: Builder, m: THREE.Matrix4, x: number, z: number, h: number): void {
	cylinder(b, 'bark', m, x, h / 2, z, h * 0.05, h * 0.08, h, 6);
}

function pine(b: Builder, m: THREE.Matrix4, x: number, z: number, h: number): void {
	trunk(b, m, x, z, h * 0.5);
	for (const [y, r] of [
		[0.55, 0.34],
		[0.78, 0.24]
	]) {
		const g = new THREE.ConeGeometry(h * r, h * 0.42, 7);
		g.translate(x, h * y, z);
		b.pushColored('cloud', g.applyMatrix4(m), FOLIAGE.pine);
	}
}

function broadTree(b: Builder, m: THREE.Matrix4, x: number, z: number, h: number, color = FOLIAGE.broad): void {
	trunk(b, m, x, z, h * 0.55);
	const g = new THREE.IcosahedronGeometry(h * 0.36, 1);
	g.scale(1, 0.78, 1);
	g.translate(x, h * 0.66, z);
	b.pushColored('cloud', g.applyMatrix4(m), color);
}

/** A ring of trees round a point, pines and broadleaves. */
function grove(b: Builder, m: THREE.Matrix4, n: number, radius: number, seed: number, h = 16, kind: 'pine' | 'mixed' | 'broad' = 'mixed'): void {
	const r = rng(seed);
	for (let i = 0; i < n; i++) {
		const a = r() * Math.PI * 2;
		const d = Math.sqrt(r()) * radius;
		const x = Math.cos(a) * d;
		const z = Math.sin(a) * d;
		const hh = h * (0.75 + r() * 0.5);
		if (kind === 'pine' || (kind === 'mixed' && r() < 0.5)) pine(b, m, x, z, hh);
		else broadTree(b, m, x, z, hh, r() < 0.3 ? FOLIAGE.zelkova : FOLIAGE.broad);
	}
}

/** A round grass mound over a tomb. */
function tumulus(b: Builder, m: THREE.Matrix4, x: number, z: number, r: number, h: number): void {
	const g = new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2);
	g.scale(r, h, r);
	g.translate(x, -0.8, z);
	b.push('lawn', g, m);
}

/** A stepped stone tomb (적석총), the General's Tomb type: square tiers of dressed granite. */
function stepTomb(b: Builder, m: THREE.Matrix4, side: number, tiers: number, tierH: number, mat: Mat = 'courses', buttress = false): number {
	let y = 0;
	let s = side;
	box(b, mat, m, 0, -2, 0, side + 2, 4, side + 2);
	for (let i = 0; i < tiers; i++) {
		box(b, mat, m, 0, y + tierH / 2, 0, s, tierH, s);
		y += tierH;
		s *= 1 - 0.55 / tiers;
	}
	if (buttress)
		for (let k = 0; k < 4; k++)
			for (const t of [-0.33, 0, 0.33]) {
				const bm = m.clone().multiply(at(0, 0, 0, (k * Math.PI) / 2));
				box(b, 'rock', bm, t * side, 2.6, side / 2 + 1.6, 3.4, 5.2, 2.4, { rot: 0.15 });
			}
	return y;
}

/** A tall standing stone (the stele, the yearning stone): a rough tapering block. */
function standingStone(b: Builder, m: THREE.Matrix4, h: number, w: number, d: number, mat: Mat = 'rock'): void {
	const g = new THREE.CylinderGeometry(w * 0.42, w * 0.56, h, 4, 3);
	g.rotateY(Math.PI / 4);
	g.scale(1, 1, d / w);
	const p = g.getAttribute('position');
	const r = rng(Math.round(h * 100));
	for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.92 + r() * 0.16), p.getY(i), p.getZ(i) * (0.92 + r() * 0.16));
	g.translate(0, h / 2 - 0.4, 0);
	b.push(mat, g, m);
}

/** A table dolmen (탁자식 고인돌): two slabs on edge and a capstone across them. */
function dolmen(b: Builder, m: THREE.Matrix4, w = 7, d = 5.5, h = 2.6): void {
	for (const s of [1, -1]) box(b, 'rock', m, (s * w) / 4, h / 2 - 0.3, 0, 0.8, h + 0.6, d * 0.7, { rot: s * 0.05 });
	const g = new THREE.CylinderGeometry(w * 0.52, w * 0.56, 1.1, 7, 1);
	g.scale(1, 1, d / w);
	g.translate(0, h + 0.4, 0);
	b.push('rock', g, m);
}

/** A cairn of piled stones (돌탑) at a shrine. */
function cairn(b: Builder, m: THREE.Matrix4, x: number, z: number, h: number): void {
	const g = new THREE.ConeGeometry(h * 0.45, h, 7, 2);
	g.translate(x, h / 2 - 0.2, z);
	b.push('rock', g, m);
}

/**
 * A village shrine (당): a one-room shrine, a great sacred tree girt with a straw rope and
 * hung with the five colours, and a cairn. Musok's own place, on every sacred mountain.
 */
function shrine(b: Builder, m: THREE.Matrix4, tile: RoofTile = 'tile'): void {
	hallLite(b, m.clone().multiply(at(-5, 0, 2)), { w: 5, d: 4, h: 3, base: 0.8, tile, kind: 'hip' });
	const tm = m.clone().multiply(at(6, 0, 0));
	trunk(b, tm, 0, 0, 12);
	const g = new THREE.IcosahedronGeometry(8, 1);
	g.scale(1.2, 0.85, 1.2);
	g.translate(0, 13, 0);
	b.pushColored('cloud', g.applyMatrix4(tm), FOLIAGE.zelkova);
	const rope = new THREE.TorusGeometry(1.15, 0.22, 4, 12);
	rope.rotateX(Math.PI / 2);
	rope.translate(0, 3.2, 0);
	b.push('thatch', rope, tm);
	const silks = ['#2f5fb3', '#f4f1ea', '#d2412e', '#e2b532', '#2a2a2e'];
	silks.forEach((c, i) => {
		const a = (i / silks.length) * Math.PI * 2;
		const s = new THREE.BoxGeometry(0.7, 2.6, 0.08);
		s.rotateY(-a);
		s.translate(Math.cos(a) * 1.3, 1.9, Math.sin(a) * 1.3);
		b.pushColored('cloud', s.applyMatrix4(tm), c);
	});
	cairn(b, m, -4, -6, 3.4);
}

/** A rocky knoll or cliff: a heaped block of rock, its faces broken. */
function crag(b: Builder, m: THREE.Matrix4, w: number, h: number, d: number, seed: number, mat: Mat = 'rock'): void {
	const g = new THREE.IcosahedronGeometry(1, 1);
	const p = g.getAttribute('position');
	const r = rng(seed);
	for (let i = 0; i < p.count; i++) {
		const y = p.getY(i);
		const k = 0.85 + r() * 0.3;
		p.setXYZ(i, p.getX(i) * k * (y < 0 ? 1.1 : 1), Math.max(-0.3, y) * (0.9 + r() * 0.2), p.getZ(i) * k);
	}
	g.computeVertexNormals();
	g.scale(w / 2, h, d / 2);
	g.translate(0, h * 0.25, 0);
	b.push(mat, g, m);
}

/** Dabotap, Bulguksa's ornate pagoda: a square stair base, pillars, and octagonal railed tiers. */
function dabotap(b: Builder, m: THREE.Matrix4): void {
	box(b, 'courses', m, 0, 0.8, 0, 7.4, 1.6, 7.4);
	for (const [x, z] of [
		[-2.4, -2.4],
		[2.4, -2.4],
		[-2.4, 2.4],
		[2.4, 2.4],
		[0, 0]
	])
		box(b, 'courses', m, x, 2.6, z, 0.8, 2, 0.8);
	box(b, 'courses', m, 0, 3.8, 0, 6.6, 0.45, 6.6);
	let y = 4.1;
	for (const [r, h] of [
		[2.6, 1.6],
		[2.1, 1.4],
		[1.6, 1.2]
	]) {
		cylinder(b, 'courses', m, 0, y + h / 2, 0, r * 0.75, r * 0.8, h, 8);
		cylinder(b, 'courses', m, 0, y + h + 0.15, 0, r * 1.05, r, 0.3, 8);
		y += h + 0.3;
	}
	cylinder(b, 'courses', m, 0, y + 0.5, 0, 1.4, 0.9, 1, 8);
	cylinder(b, 'courses', m, 0, y + 1.9, 0, 0.12, 0.22, 2.6, 6);
}

/** The brick pagoda of Bunhwangsa: dark stone cut like bricks, stepped eaves, a lion at each corner. */
function brickPagoda(b: Builder, m: THREE.Matrix4): void {
	box(b, 'courses', m, 0, 0.5, 0, 13, 1, 13);
	let y = 1;
	let w = 7;
	for (let i = 0; i < 3; i++) {
		const h = i === 0 ? 3.4 : 1.6;
		box(b, 'brick', m, 0, y + h / 2, 0, w, h, w);
		y += h;
		for (let k = 0; k < 3; k++) box(b, 'brick', m, 0, y + 0.18 + k * 0.36, 0, w + 1.2 - k * 0.5, 0.36, w + 1.2 - k * 0.5);
		y += 1.1;
		w *= 0.86;
	}
	box(b, 'dark', m, 0, 2.6, 3.52, 1, 1.6, 0.1);
	for (const [x, z] of [
		[-5.6, -5.6],
		[5.6, -5.6],
		[-5.6, 5.6],
		[5.6, 5.6]
	])
		box(b, 'stone', m, x, 1.8, z, 1, 1.6, 1.6);
}

/** Chamseongdan: a round lower terrace and a square altar on it, stairs up the east. */
function altar(b: Builder, m: THREE.Matrix4): void {
	cylinder(b, 'courses', m, 0, 0.4, 0, 4.4, 4.6, 3.2, 20);
	box(b, 'courses', m, 0, 2.6, 0, 6.6, 1.6, 6.6);
	box(b, 'paving', m, 0, 3.45, 0, 6.2, 0.1, 6.2);
	for (let i = 0; i < 5; i++) box(b, 'stone', m, 5.2 - i * 0.5, 0.3 + i * 0.5, 0, 0.5, 0.6 + i * 1, 1.8);
}

/** Daewangam: rocks out in the sea round a square of water, a slab lying in it. */
function seaTomb(b: Builder, m: THREE.Matrix4): void {
	const r = rng(681);
	for (let i = 0; i < 9; i++) {
		const a = (i / 9) * Math.PI * 2 + r() * 0.3;
		const d = 11 + r() * 6;
		crag(b, m.clone().multiply(at(Math.cos(a) * d, -1, Math.sin(a) * d)), 8 + r() * 6, 3 + r() * 4, 7 + r() * 5, 30 + i);
	}
	box(b, 'water', m, 0, 0.2, 0, 10, 0.2, 10);
	box(b, 'stone', m, 0, 0.5, 0, 3.6, 0.6, 2.4);
}

/** A flat-topped mountain ringed with cliffs (Onyeosan). */
function mesa(b: Builder, m: THREE.Matrix4, w: number, d: number, h: number): void {
	const r = rng(37);
	const n = 22;
	const ring = (k: number, y: number) =>
		Array.from({ length: n }, (_, i) => {
			const a = (i / n) * Math.PI * 2;
			const j = 1 + (r() - 0.5) * 0.12;
			return new THREE.Vector3((Math.cos(a) * w * k * j) / 2, y, (Math.sin(a) * d * k * j) / 2);
		});
	const rings = [ring(1.25, -h * 0.15), ring(1.04, h * 0.35), ring(1.0, h * 0.97), ring(0.97, h)];
	const pos: number[] = [];
	for (let k = 0; k < rings.length - 1; k++)
		for (let i = 0; i < n; i++) {
			const a = rings[k][i];
			const c = rings[k][(i + 1) % n];
			const e = rings[k + 1][(i + 1) % n];
			const f = rings[k + 1][i];
			pos.push(a.x, a.y, a.z, c.x, c.y, c.z, e.x, e.y, e.z, a.x, a.y, a.z, e.x, e.y, e.z, f.x, f.y, f.z);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.computeVertexNormals();
	b.push('rock', g, m);
	const top = new THREE.CircleGeometry(1, n);
	top.rotateX(-Math.PI / 2);
	top.scale((w * 0.98) / 2, 1, (d * 0.98) / 2);
	top.translate(0, h + 0.05, 0);
	b.pushColored('cloud', top.applyMatrix4(m), '#6f8f4c');
}

/** Tents of a besieging camp. */
function camp(b: Builder, m: THREE.Matrix4, n: number, seed: number): void {
	const r = rng(seed);
	for (let i = 0; i < n; i++) {
		const g = new THREE.ConeGeometry(3 + r() * 1.5, 4 + r() * 1.5, 6);
		g.translate((r() - 0.5) * 70, 2, (r() - 0.5) * 40);
		b.pushColored('cloud', g.applyMatrix4(m), r() < 0.25 ? '#c0392b' : '#e9e2d0');
	}
}

/* ------------------------------------------------------------------ the sites */

const ID = new THREE.Matrix4();
/** Onyeosan is drawn at a tenth of the model scale: the relief already raises the mountain, the model only crowns it with its cliffs. */
const MESA = 0.1;
const M = (x = 0, z = 0, rot = 0) => at(x, 0, z, rot);

/** Halls round a court, facing south: the palace of a capital. */
function palace(b: Builder, tile: RoofTile = 'tile', big = 32): void {
	hallLite(b, M(0, -10), { w: big, d: big * 0.52, base: 2.6, tile });
	hallLite(b, M(-big * 0.95, 4), { w: big * 0.5, d: big * 0.3, tile });
	hallLite(b, M(big * 0.95, 4), { w: big * 0.5, d: big * 0.3, tile });
	hallLite(b, M(0, big * 0.95), { w: big * 0.45, d: big * 0.24, h: 3.6, tile });
	box(b, 'paving', ID, 0, 0.1, 10, big * 1.3, 0.4, big * 0.7);
}


export const MINI_SITES: MiniSite[] = [
	{
		id: 'surabol',
		en: 'Surabol',
		ko: '서라벌',
		wiki: 'surabol',
		at: [129.224, 35.835],
		pieces: [
			{
				at: [129.2247, 35.8303],
				lay: 'ground',
				status: 'excavated',
				era: { from: 101 },
				what: 'Wolseong, the crescent earthen palace-fortress on the Namcheon (Samguk Sagi: built 101)',
				make: (b) =>
					loft(
						b,
						'rampart',
						chaikin(
							[
								[-440, 40],
								[-330, -70],
								[-140, -140],
								[90, -145],
								[300, -90],
								[440, 20],
								[300, 60],
								[80, 85],
								[-150, 80],
								[-330, 75]
							],
							2,
							true
						),
						EARTH(9, 7),
						true
					)
			},
			{
				at: [129.2245, 35.8306],
				lay: 'model',
				status: 'placed',
				era: { from: 101, to: 935 },
				what: 'The halls inside Wolseong; the dig has found their platforms, their shapes are ours',
				make: (b) => palace(b, 'tile', 16)
			},
			{
				at: [129.219, 35.8347],
				lay: 'model',
				status: 'standing',
				scale: 2,
				era: { from: 640 },
				what: 'Cheomseongdae, the star-watching tower, from Queen Seondeok’s reign',
				make: (b) => cheomseongdae(b, ID)
			},
			{
				at: [129.2185, 35.8328],
				lay: 'model',
				status: 'standing',
				what: 'Gyerim, the rooster forest where the gold casket of Kim Alji was found (legend)',
				make: (b) => grove(b, ID, 11, 34, 65, 18, 'broad')
			},
			{
				at: [129.2117, 35.8384],
				lay: 'model',
				status: 'standing',
				era: { from: 350 },
				scale: 0.5,
				what: 'Daereungwon: the royal mounds of the Maripgan kings, Hwangnamdaechong’s double mound among them',
				make: (b) => {
					tumulus(b, ID, -20, 0, 40, 22);
					tumulus(b, ID, 22, -12, 40, 21);
					tumulus(b, ID, -90, -50, 26, 14);
					tumulus(b, ID, 80, 60, 30, 15);
					tumulus(b, ID, -70, 70, 24, 12);
					tumulus(b, ID, 110, -40, 20, 10);
					tumulus(b, ID, 10, 95, 18, 9);
				}
			},
			{
				at: [129.2343, 35.8365],
				lay: 'model',
				status: 'excavated',
				era: { from: 566, to: 1238 },
				what: 'Hwangnyongsa, Yellow Dragon Temple: its gate and golden hall (the dig keeps their platforms)',
				make: (b) => {
					hallLite(b, M(0, -60), { w: 48, d: 26, base: 2.6, roofH: 13 });
					hallLite(b, M(0, 55), { w: 22, d: 10, h: 4 });
				}
			},
			{
				at: [129.2343, 35.8365],
				lay: 'model',
				status: 'excavated',
				era: { from: 645, to: 1238 },
				what: 'Hwangnyongsa’s nine-storey wooden pagoda, about 80 m, raised in 645 and burnt by the Mongols in 1238',
				make: (b) => woodPagoda(b, ID, 16, 9, 7.4)
			},
			{
				at: [129.2335, 35.84],
				lay: 'model',
				status: 'standing',
				scale: 1.6,
				era: { from: 634 },
				what: 'Bunhwangsa’s pagoda of stone cut like brick (634); three of its storeys stand',
				make: (b) => brickPagoda(b, ID)
			},
			{
				at: [129.2268, 35.8348],
				lay: 'ground',
				status: 'excavated',
				era: { from: 674 },
				what: 'Wolji, the palace pond Munmu dug in 674, with its three islands',
				make: (b) => {
					pond(b, oval(105, 95, 10, 0.18, 674));
					hummock(b, -20, -10, 22, 5);
					hummock(b, 30, 20, 14, 4);
					hummock(b, 15, -40, 10, 3);
				}
			},
			{
				at: [129.2253, 35.8352],
				lay: 'model',
				status: 'excavated',
				era: { from: 679, to: 935 },
				what: 'The halls on Wolji’s west bank (679)',
				make: (b) => {
					hallLite(b, M(0, 0, Math.PI / 2), { w: 18, d: 10, base: 1.8 });
					hallLite(b, M(0, 34, Math.PI / 2), { w: 10, d: 7, h: 3.4 });
				}
			},
			...(
				[
					[129.2175, 35.8432, 1],
					[129.2255, 35.8445, 2],
					[129.2125, 35.8312, 3],
					[129.2315, 35.8462, 4]
				] as const
			).map(
				([lon, lat, s]): MiniPiece => ({
					at: [lon, lat],
					lay: 'model',
					status: 'placed',
					era: { from: 469, to: 1000 },
					what: 'The town on its grid of wards (469: the wards are named)',
					make: (b) => houses(b, ID, 5, 4, s * 11)
				})
			),
			{
				at: [129.2386, 35.8325],
				lay: 'model',
				status: 'placed',
				scale: 1.1,
				what: 'Narim (Nangsan), first of the three mountains of the great rites (Samguk Sagi); the shrine is ours',
				make: (b) => shrine(b, ID)
			},
			{
				at: [129.2395, 35.8335],
				lay: 'model',
				status: 'standing',
				era: { from: 647 },
				what: 'Queen Seondeok’s tomb on Nangsan’s summit (647)',
				make: (b) => tumulus(b, ID, 0, 0, 13, 7)
			}
		]
	},
	{
		id: 'sabi',
		en: 'Sabi',
		ko: '사비',
		wiki: 'sabi',
		at: [126.913, 36.28],
		pieces: [
			{
				at: [126.915, 36.2885],
				lay: 'ground',
				status: 'excavated',
				era: { from: 538 },
				what: 'Busosanseong, the earthen fortress round Busosan above the river',
				make: (b) => loft(b, 'rampart', oval(330, 220, -15, 0.1, 538), EARTH(9, 6), true)
			},
			{
				at: [126.9102, 36.2918],
				lay: 'model',
				status: 'standing',
				scale: 0.5,
				what: 'Nakhwaam, Falling Flowers Rock: the cliff over the Baengma where the court women leapt in 660 (legend)',
				make: (b) => crag(b, ID, 46, 24, 30, 660)
			},
			{
				at: [126.9145, 36.284],
				lay: 'model',
				status: 'excavated',
				era: { from: 538, to: 660 },
				what: 'The palace at Gwanbuk-ri under the hill: a great hall platform and a square lotus pond are dug; the rest is ours',
				make: (b) => {
					palace(b, 'tile', 22);
					box(b, 'water', ID, 34, 0.6, 30, 14, 0.4, 14);
				}
			},
			{
				at: [126.9135, 36.2788],
				lay: 'model',
				status: 'standing',
				scale: 2.6,
				era: { from: 600 },
				what: 'Jeongnimsa’s five-storey stone pagoda, the one building of Sabi still standing',
				make: (b) => stonePagoda(b, ID, 5, 2.4, 2.2)
			},
			{
				at: [126.9135, 36.2788],
				lay: 'model',
				status: 'excavated',
				era: { from: 538, to: 660 },
				what: 'Jeongnimsa’s golden hall and gate',
				make: (b) => {
					hallLite(b, M(0, -34), { w: 20, d: 12 });
					hallLite(b, M(0, 30), { w: 12, d: 6, h: 3.4 });
				}
			},
			{
				at: [126.912, 36.2684],
				lay: 'ground',
				status: 'recorded',
				era: { from: 634 },
				what: 'Gungnamji, the pond south of the palace with an island like the immortals’ mountain (Samguk Sagi, 634)',
				make: (b) => {
					pond(b, oval(120, 90, 0, 0.12, 634));
					hummock(b, 0, 0, 26, 5);
				}
			},
			{
				at: [126.912, 36.2684],
				lay: 'model',
				status: 'placed',
				era: { from: 634 },
				what: 'Willows round Gungnamji',
				make: (b) => {
					const r = rng(634);
					for (let i = 0; i < 9; i++) {
						const a = (i / 9) * Math.PI * 2;
						broadTree(b, ID, Math.cos(a) * 42 + r() * 4, Math.sin(a) * 32, 12, FOLIAGE.willow);
					}
				}
			},
			...(
				[
					[126.9095, 36.2812, 1],
					[126.9205, 36.2808, 2],
					[126.916, 36.2752, 3],
					[126.9085, 36.2745, 4]
				] as const
			).map(
				([lon, lat, s]): MiniPiece => ({
					at: [lon, lat],
					lay: 'model',
					status: 'placed',
					era: { from: 538, to: 660 },
					what: 'The town of five quarters',
					make: (b) => houses(b, ID, 5, 4, 100 + s * 7)
				})
			),
			{
				at: [126.9185, 36.2925],
				lay: 'ground',
				status: 'excavated',
				era: { from: 538 },
				what: 'Naseong, the outer earthen wall on the city’s east',
				make: (b) =>
					loft(
						b,
						'rampart',
						route(
							[126.9185, 36.2925],
							[
								[126.9185, 36.2925],
								[126.926, 36.2905],
								[126.9325, 36.2845],
								[126.9335, 36.276],
								[126.9295, 36.2675],
								[126.9245, 36.262]
							]
						),
						EARTH(6, 4),
						false
					)
			}
		]
	},
	{
		id: 'ungjin',
		en: 'Ungjin',
		ko: '웅진',
		wiki: 'ungjin',
		at: [127.12, 36.4635],
		pieces: [
			{
				at: [127.1257, 36.4646],
				lay: 'ground',
				status: 'standing',
				era: { from: 475 },
				what: 'Gongsanseong on its hill over the Geum',
				make: (b) => loft(b, 'wallStone', oval(400, 170, -8, 0.12, 475), STONE(6, 5), true)
			},
			{
				at: [127.125, 36.4648],
				lay: 'model',
				status: 'placed',
				era: { from: 475, to: 538 },
				what: 'The king’s halls inside Gongsanseong',
				make: (b) => {
					hallLite(b, M(-20, 0), { w: 26, d: 13, base: 2 });
					hallLite(b, M(30, 12), { w: 14, d: 8 });
				}
			},
			{
				at: [127.1123, 36.4614],
				lay: 'model',
				status: 'standing',
				era: { from: 501 },
				what: 'The Songsan-ri tombs; King Muryeong’s brick tomb (525) among them',
				make: (b) => {
					for (const [x, z, r] of [
						[0, 0, 11],
						[30, -12, 10],
						[-28, 14, 9],
						[16, 30, 9],
						[-12, -34, 8],
						[48, 20, 8],
						[-50, -8, 8]
					])
						tumulus(b, ID, x, z, r, r * 0.45);
				}
			}
		]
	},
	{
		id: 'wirye',
		en: 'Wiryeseong',
		ko: '위례성',
		wiki: 'wirye',
		at: [127.116, 37.522],
		pieces: [
			{
				at: [127.1205, 37.5285],
				lay: 'ground',
				status: 'excavated',
				what: 'Pungnap: an oval of rammed earth on the flat bank of the Han, some 3.5 km round',
				make: (b) => loft(b, 'rampart', oval(260, 720, 20, 0.05, 18), EARTH(12, 8), true)
			},
			{
				at: [127.1205, 37.5282],
				lay: 'model',
				status: 'placed',
				era: { to: 475 },
				what: 'Baekje’s halls inside Pungnap',
				make: (b) => {
					hallLite(b, M(0, -12, -0.35), { w: 26, d: 13, base: 2 });
					houses(b, M(-10, 60, -0.35), 4, 3, 18);
				}
			},
			{
				at: [127.121, 37.5205],
				lay: 'ground',
				status: 'excavated',
				what: 'Mongchon, the earthen fort on the hills south-east of Pungnap',
				make: (b) => loft(b, 'rampart', oval(330, 240, 30, 0.14, 2), EARTH(8, 5), true)
			},
			{
				at: [127.103, 37.5025],
				lay: 'model',
				status: 'excavated',
				era: { from: 300 },
				scale: 0.5,
				what: 'Seokchon-dong: Baekje’s stepped stone tombs, like Goguryeo’s',
				make: (b) => {
					stepTomb(b, ID, 50, 3, 1.6);
					stepTomb(b, M(70, 30), 26, 3, 1.2);
				}
			}
		]
	},
	{
		id: 'pyongyang',
		en: 'Pyongyang',
		ko: '평양',
		wiki: 'pyongyang',
		at: [125.746, 39.031],
		spread: 2.6,
		pieces: [
			{
				at: [125.746, 39.031],
				lay: 'ground',
				status: 'excavated',
				era: { from: 586 },
				what: 'Jangan Fortress’s long circuit, from Moranbong down the Taedong to where the Botong joins it',
				make: (b) =>
					loft(
						b,
						'wallStone',
						chaikin(
							route(
								[125.746, 39.031],
								[
									[125.7625, 39.0535],
									[125.7655, 39.0445],
									[125.758, 39.0355],
									[125.747, 39.0245],
									[125.7355, 39.0145],
									[125.7245, 39.009],
									[125.721, 39.0165],
									[125.7275, 39.0285],
									[125.7385, 39.0395],
									[125.7515, 39.0505]
								]
							),
							2,
							true
						),
						STONE(9, 6),
						true
					)
			},
			{
				at: [125.746, 39.031],
				lay: 'ground',
				status: 'excavated',
				era: { from: 586 },
				what: 'The wall between the inner and the middle city',
				make: (b) =>
					loft(
						b,
						'wallStone',
						route(
							[125.746, 39.031],
							[
								[125.7322, 39.0345],
								[125.7415, 39.0315],
								[125.7525, 39.0295]
							]
						),
						STONE(7, 4),
						false
					)
			},
			{
				at: [125.7605, 39.048],
				lay: 'ground',
				status: 'excavated',
				era: { from: 586 },
				what: 'The north citadel on Moranbong',
				make: (b) => loft(b, 'wallStone', oval(240, 170, 25, 0.12, 586), STONE(7, 5), true)
			},
			{
				at: [125.7445, 39.0385],
				lay: 'model',
				status: 'placed',
				era: { from: 586, to: 668 },
				what: 'The palace in the inner city; its plan is ours',
				make: (b) => palace(b, 'tileRed', 22)
			},
			{
				at: [125.7555, 39.0318],
				lay: 'model',
				status: 'placed',
				face: 120,
				era: { from: 586 },
				what: 'A gate on the river side, where the Taedong Gate stands now',
				make: (b) => gateTower(b, ID, 16, 'tileRed')
			},
			...(
				[
					[125.733, 39.0185, 1],
					[125.7405, 39.0235, 2],
					[125.7285, 39.0135, 3]
				] as const
			).map(
				([lon, lat, s]): MiniPiece => ({
					at: [lon, lat],
					lay: 'model',
					status: 'excavated',
					era: { from: 586, to: 668 },
					what: 'The outer city, laid out on a street grid',
					make: (b) => houses(b, ID, 5, 5, 200 + s * 9, 'tileRed')
				})
			),
			{
				at: [125.81, 39.07],
				lay: 'ground',
				status: 'excavated',
				era: { from: 427 },
				what: 'Anhak Palace: a square of rammed earth, 622 m a side, Goguryeo’s seat after 427',
				make: (b) =>
					loft(
						b,
						'rampart',
						[
							[-311, -311],
							[311, -311],
							[311, 311],
							[-311, 311]
						].map(([x, z]) => [x * 0.98 + z * 0.17, z * 0.98 - x * 0.17] as P2),
						EARTH(8, 5),
						true
					)
			},
			{
				at: [125.81, 39.0705],
				lay: 'model',
				status: 'excavated',
				era: { from: 427, to: 586 },
				scale: 0.6,
				what: 'Its halls on one line north to south, as the dig found them',
				make: (b) => {
					hallLite(b, M(0, 30), { w: 40, d: 18, base: 2.6, tile: 'tileRed' });
					hallLite(b, M(0, -40), { w: 34, d: 15, base: 2, tile: 'tileRed' });
					hallLite(b, M(0, 100), { w: 22, d: 9, tile: 'tileRed' });
					hallLite(b, M(-60, -20), { w: 18, d: 9, tile: 'tileRed' });
					hallLite(b, M(60, -20), { w: 18, d: 9, tile: 'tileRed' });
				}
			},
			{
				at: [125.827, 39.0885],
				lay: 'ground',
				status: 'excavated',
				era: { from: 400 },
				what: 'Daeseongsan, the mountain fortress behind the palace',
				make: (b) => loft(b, 'wallStone', oval(720, 520, -20, 0.14, 427), STONE(9, 5), true)
			},
			{
				at: [125.735, 38.999],
				wiki: 'nakrang',
				lay: 'ground',
				status: 'excavated',
				era: { from: -108, to: 313 },
				what: 'The Han commandery’s earthen city on the south bank (Toseong-ri)',
				make: (b) =>
					loft(
						b,
						'rampart',
						[
							[-350, -280],
							[330, -300],
							[360, 260],
							[-320, 290]
						],
						EARTH(7, 4),
						true
					)
			},
			{
				at: [125.735, 38.9995],
				wiki: 'nakrang',
				lay: 'model',
				status: 'placed',
				era: { from: -108, to: 313 },
				what: 'The commandery hall and the houses round it',
				make: (b) => {
					hallLite(b, M(0, -10), { w: 26, d: 14, base: 2, kind: 'hip' });
					houses(b, M(-60, 50), 4, 3, 7);
					houses(b, M(70, 40), 3, 3, 8);
				}
			},
			{
				at: [125.742, 38.9925],
				wiki: 'nakrang',
				lay: 'model',
				status: 'excavated',
				era: { from: -50 },
				what: 'The Nakrang tombs, square mounds over wooden chambers',
				make: (b) => {
					for (const [x, z, s] of [
						[0, 0, 26],
						[44, 18, 20],
						[-40, 24, 18],
						[18, -40, 16]
					])
						box(b, 'lawn', ID, x, 1.5, z, s, 7, s, { rot: 0.1 });
				}
			}
		]
	},
	{
		id: 'gungnae',
		en: 'Gungnae',
		ko: '국내성',
		wiki: 'gungnae',
		at: [126.18, 41.148],
		spread: 4,
		pieces: [
			{
				at: [126.1835, 41.1385],
				lay: 'ground',
				status: 'standing',
				era: { from: 3 },
				what: 'Gungnae’s square of stone walls by the Tonggou, still standing in the town of Ji’an',
				make: (b) =>
					loft(
						b,
						'wallStone',
						[
							[-350, -360],
							[355, -330],
							[340, 350],
							[-345, 340]
						].map(([x, z]) => [x * 0.985 - z * 0.17, z * 0.985 + x * 0.17] as P2),
						STONE(8, 6),
						true
					)
			},
			{
				at: [126.1835, 41.1388],
				lay: 'model',
				status: 'placed',
				era: { from: 3, to: 668 },
				what: 'The palace inside the walls',
				make: (b) => {
					palace(b, 'tileRed', 18);
					houses(b, M(-42, 44), 3, 3, 31, 'tileRed');
					houses(b, M(42, 44), 3, 3, 32, 'tileRed');
				}
			},
			{
				at: [126.208, 41.1569],
				lay: 'model',
				status: 'standing',
				scale: 0.8,
				era: { from: 420 },
				what: 'The General’s Tomb: seven tiers of granite, 31 m a side, great stones leaning on its faces',
				make: (b) => {
					const top = stepTomb(b, ID, 31.6, 7, 1.75, 'courses', true);
					box(b, 'dark', ID, 0, top - 2.2, 7.3, 2, 1.8, 0.4);
				}
			},
			{
				at: [126.205, 41.148],
				lay: 'model',
				status: 'standing',
				scale: 1.8,
				era: { from: 414 },
				what: 'The stele of King Gwanggeto (414), 6.4 m of rough stone, its four faces cut with his deeds',
				make: (b) => standingStone(b, ID, 6.4, 1.9, 1.5, 'brick')
			},
			{
				at: [126.204, 41.144],
				lay: 'model',
				status: 'standing',
				scale: 0.45,
				era: { from: 412 },
				what: 'Taewangneung, the great stepped tomb now fallen to a heap, held to be Gwanggeto’s',
				make: (b) => stepTomb(b, ID, 62, 5, 2.4, 'rock')
			},
			{
				at: [126.196, 41.1445],
				lay: 'model',
				status: 'standing',
				era: { from: 100 },
				what: 'Stone cairn tombs of the Donggou plain, thousands of them',
				make: (b) => {
					const r = rng(41);
					for (let i = 0; i < 12; i++) stepTomb(b, M((r() - 0.5) * 160, (r() - 0.5) * 110), 8 + r() * 8, 2 + Math.floor(r() * 2), 1.3, 'rock');
				}
			},
			{
				at: [126.147, 41.162],
				wiki: 'hwando',
				lay: 'ground',
				status: 'excavated',
				era: { from: 3 },
				what: 'Hwando (Wandu Mountain Fortress): a stone wall round a bowl of hills, open to the river at the south',
				make: (b) => loft(b, 'wallStone', oval(720, 560, 10, 0.16, 209), STONE(8, 5), true)
			},
			{
				at: [126.1475, 41.1605],
				wiki: 'hwando',
				lay: 'model',
				status: 'excavated',
				era: { from: 198, to: 427 },
				what: 'The palace terraces in the bowl',
				make: (b) => {
					hallLite(b, M(0, -16), { w: 30, d: 14, base: 3, tile: 'tileRed' });
					hallLite(b, M(-36, 14), { w: 16, d: 8, tile: 'tileRed' });
					hallLite(b, M(36, 14), { w: 16, d: 8, tile: 'tileRed' });
				}
			}
		]
	},
	{
		id: 'jolbon',
		en: 'Jolbon',
		ko: '졸본',
		wiki: 'jolbon',
		at: [125.4142, 41.3268],
		pieces: [
			{
				at: [125.4142, 41.3268],
				lay: 'model',
				status: 'standing',
				scale: MESA,
				what: 'Onyeosan: a flat-topped mountain ringed by cliffs above the Hun river, the usual site of Jolbon',
				make: (b) => mesa(b, ID, 340, 1000, 120)
			},
			{
				at: [125.4142, 41.3268],
				lay: 'model',
				status: 'legend',
				era: { from: -37, to: 427 },
				what: 'Jumong’s palace on the mesa',
				make: (b) => {
					const top = 120 * MESA;
					hallLite(b, at(0, top, 20), { w: 26, d: 13, base: 1.6, tile: 'tileRed' });
					hallLite(b, at(-26, top, 60), { w: 14, d: 8, tile: 'tileRed' });
				}
			}
		]
	},
	{
		id: 'ansi',
		en: 'Ansi Fortress',
		ko: '안시성',
		wiki: 'ansi',
		at: [122.784, 40.805],
		pieces: [
			{
				at: [122.784, 40.805],
				lay: 'ground',
				status: 'placed',
				what: 'Stone walls along a horseshoe of ridges round a valley, the usual reading of Ansi (Yingchengzi)',
				make: (b) =>
					loft(
						b,
						'wallStone',
						chaikin(
							[
								[120, 330],
								[-160, 300],
								[-420, 120],
								[-470, -160],
								[-260, -400],
								[60, -440],
								[360, -280],
								[460, 20],
								[330, 280]
							],
							2,
							false
						),
						STONE(9, 6),
						false
					)
			},
			{
				at: [122.7867, 40.8023],
				lay: 'model',
				status: 'placed',
				what: 'The gate where the valley opens',
				make: (b) => gateTower(b, ID, 14, 'tileRed')
			},
			{
				at: [122.783, 40.806],
				lay: 'model',
				status: 'placed',
				what: 'The commander’s hall in the valley',
				make: (b) => {
					hallLite(b, M(0, 0), { w: 22, d: 11, tile: 'tileRed' });
					houses(b, M(0, 24), 4, 2, 645, 'tileRed');
				}
			},
			{
				at: [122.7905, 40.799],
				lay: 'model',
				status: 'recorded',
				scale: 0.25,
				era: { from: 645, to: 646 },
				what: 'The Tang siege mound, raised against the south-east wall for sixty days in 645, then taken by the defenders (Old Book of Tang)',
				make: (b) => hummock(b, 0, 0, 110, 46, 'earth')
			},
			{
				at: [122.794, 40.7955],
				lay: 'model',
				status: 'recorded',
				era: { from: 645, to: 646 },
				what: 'Taizong’s camp before the walls, summer to autumn 645',
				make: (b) => camp(b, ID, 22, 645)
			}
		]
	},
	{
		id: 'yodong',
		en: 'Yodong Fortress',
		ko: '요동성',
		wiki: 'yodong',
		at: [123.1857, 41.2446],
		pieces: [
			{
				at: [123.1857, 41.2446],
				lay: 'ground',
				status: 'recorded',
				what: 'The walled city on the Taizi, where Liaoyang stands',
				make: (b) =>
					loft(
						b,
						'wallStone',
						[
							[-520, -470],
							[520, -470],
							[520, 470],
							[-520, 470]
						],
						STONE(9, 7),
						true
					)
			},
			{
				at: [123.1857, 41.2405],
				lay: 'model',
				status: 'placed',
				what: 'Its south gate',
				make: (b) => gateTower(b, ID, 18, 'tileRed')
			},
			{
				at: [123.1857, 41.2452],
				lay: 'model',
				status: 'placed',
				what: 'Halls and houses inside the walls',
				make: (b) => {
					palace(b, 'tileRed', 18);
					houses(b, M(-50, 50), 3, 3, 71, 'tileRed');
					houses(b, M(50, 50), 3, 3, 72, 'tileRed');
				}
			}
		]
	},
	{
		id: 'daeya',
		en: 'Daeya Fortress',
		ko: '대야성',
		wiki: 'daeya',
		at: [128.1565, 35.5802],
		pieces: [
			{
				at: [128.1565, 35.5802],
				lay: 'ground',
				status: 'recorded',
				what: 'A stone ring on the hill above the Hwanggang (the hill at Hapcheon)',
				make: (b) => loft(b, 'wallStone', oval(250, 170, 20, 0.12, 642), STONE(7, 5), true)
			},
			{
				at: [128.1565, 35.5787],
				lay: 'model',
				status: 'placed',
				what: 'Its south gate',
				make: (b) => gateTower(b, ID, 12)
			},
			{
				at: [128.1565, 35.5806],
				lay: 'model',
				status: 'placed',
				what: 'The commander’s hall',
				make: (b) => {
					hallLite(b, M(0, 0), { w: 20, d: 10 });
					hallLite(b, M(30, 20), { w: 12, d: 7 });
				}
			}
		]
	},
	{
		id: 'geumgwan',
		en: 'Geumgwan Gaya',
		ko: '금관가야',
		wiki: 'geumgwan',
		at: [128.8765, 35.235],
		pieces: [
			{
				at: [128.8771, 35.2386],
				lay: 'model',
				status: 'standing',
				what: 'Gujibong, Turtle Peak, where Suro and his brothers came down as six golden eggs (legend); a dolmen sits on its top',
				make: (b) => {
					tumulus(b, ID, 0, 0, 18, 9);
					crag(b, M(0, 17), 10, 5, 8, 42);
					dolmen(b, at(0, 8.2, -2), 6, 4.6, 2);
				}
			},
			{
				at: [128.8728, 35.2367],
				lay: 'model',
				status: 'excavated',
				era: { from: 100 },
				what: 'Daeseong-dong: the royal tombs of Geumgwan Gaya along a low ridge',
				make: (b) => {
					for (let i = 0; i < 6; i++) tumulus(b, ID, i * 26 - 65, Math.sin(i) * 8, 10 - i * 0.6, 4.5);
				}
			},
			{
				at: [128.878, 35.2318],
				lay: 'model',
				status: 'legend',
				what: 'King Suro’s tomb, a great round mound (its walls and gate are later)',
				make: (b) => tumulus(b, ID, 0, 0, 22, 6)
			},
			{
				at: [128.8805, 35.2292],
				lay: 'model',
				status: 'placed',
				era: { from: 42, to: 532 },
				what: 'The palace by the bay',
				make: (b) => {
					hallLite(b, M(0, 0), { w: 24, d: 12, base: 2 });
					hallLite(b, M(-30, 22), { w: 12, d: 7 });
					houses(b, M(40, 50), 4, 3, 43);
				}
			}
		]
	},
	{
		id: 'daegaya',
		en: 'Daegaya',
		ko: '대가야',
		wiki: 'daegaya',
		at: [128.2665, 35.7265],
		pieces: [
			...Array.from(
				{ length: 9 },
				(_, i): MiniPiece => ({
					at: [128.2668 - i * 0.0007, 35.7232 + i * 0.0009],
					lay: 'model',
					status: 'standing',
					era: { from: 400 },
					what: 'The Jisan-dong tumuli, the kings of Daegaya climbing the ridge one above the next',
					scale: 0.4,
					make: (b) => tumulus(b, ID, 0, 0, 24 - i * 1.4, 10 - i * 0.6)
				})
			),
			{
				at: [128.272, 35.7238],
				lay: 'model',
				status: 'placed',
				era: { from: 42, to: 562 },
				what: 'The palace under the ridge',
				make: (b) => {
					hallLite(b, M(0, 0), { w: 22, d: 11, base: 2 });
					houses(b, M(10, 40), 4, 3, 44);
				}
			}
		]
	},
	{
		id: 'mireuksa',
		en: 'Mireuksa',
		ko: '미륵사',
		at: [127.0335, 35.9927],
		pieces: [
			{
				at: [127.0335, 35.9927],
				lay: 'model',
				status: 'standing',
				era: { from: 639 },
				what: 'Mireuksa, King Mu’s temple of three courts (639): its two stone pagodas, the west one standing since Baekje, the east one rebuilt',
				make: (b) => {
					for (const x of [-62, 62]) stonePagoda(b, M(x, 0), 9, 4.2, 3.2);
				}
			},
			{
				at: [127.0335, 35.9927],
				lay: 'model',
				status: 'excavated',
				era: { from: 639, to: 1600 },
				what: 'The wooden pagoda in the middle court and the three golden halls, known from their platforms',
				make: (b) => {
					woodPagoda(b, ID, 12, 7, 6);
					for (const x of [-62, 62]) hallLite(b, M(x, -40), { w: 18, d: 11 });
					hallLite(b, M(0, -48), { w: 26, d: 14, base: 2 });
					hallLite(b, M(0, 50), { w: 16, d: 7, h: 3.4 });
				}
			}
		]
	},
	{
		id: 'bulguksa',
		en: 'Bulguksa',
		ko: '불국사',
		at: [129.332, 35.79],
		pieces: [
			{
				at: [129.332, 35.79],
				lay: 'model',
				status: 'standing',
				era: { from: 751 },
				what: 'Bulguksa (751): the stone terraces and the bridges of blue and white cloud, Dabotap and Seokgatap before the hall',
				make: (b) => {
					box(b, 'courses', ID, 0, 2, 4, 110, 8, 12);
					for (const x of [-20, 20]) for (let i = 0; i < 6; i++) box(b, 'stone', ID, x, 1 + i * 1.2, 12 + i * 1.6, 6, 2.4, 1.6);
					box(b, 'lawn', ID, 0, 1.5, -40, 110, 7, 80);
					hallLite(b, at(0, 5, -54), { w: 26, d: 14, base: 1.4 });
					hallLite(b, at(0, 5, -2), { w: 18, d: 8, h: 3.4 });
					dabotap(b, at(-13, 5, -30));
					stonePagoda(b, at(13, 5, -30), 3, 2.6, 3.4);
					grove(b, M(0, 30), 10, 60, 751, 14, 'pine');
				}
			}
		]
	},
	{
		id: 'munmu',
		en: 'Gameunsa and the Great King’s Rock',
		ko: '감은사 · 대왕암',
		wiki: 'munmu',
		at: [129.473, 35.74],
		spread: 3,
		pieces: [
			{
				at: [129.4613, 35.7425],
				lay: 'model',
				status: 'standing',
				scale: 1.4,
				era: { from: 682 },
				what: 'Gameunsa’s twin three-storey pagodas (682), 13 m of stone each',
				make: (b) => {
					for (const x of [-20, 20]) stonePagoda(b, M(x, 0), 3, 4.4, 4.6);
					box(b, 'courses', ID, 0, 0.4, -24, 26, 1.6, 15);
				}
			},
			{
				at: [129.4613, 35.7425],
				lay: 'model',
				status: 'excavated',
				era: { from: 682, to: 1500 },
				what: 'Gameunsa’s golden hall, a channel under its floor for the sea dragon to come in by',
				make: (b) => hallLite(b, M(0, -24), { w: 20, d: 11 })
			},
			{
				at: [129.4852, 35.7381],
				lay: 'model',
				status: 'standing',
				scale: 1.6,
				what: 'Daewangam, where Munmu asked to be laid in the sea and became its dragon (recorded 681; the tomb in the rocks is legend)',
				make: (b) => seaTomb(b, ID)
			}
		]
	},
	{
		id: 'chamseongdan',
		en: 'Star Altar',
		ko: '참성단',
		at: [126.4281, 37.6158],
		pieces: [
			{
				at: [126.4281, 37.6158],
				lay: 'model',
				status: 'legend',
				scale: 2,
				what: 'Chamseongdan on Manisan, the altar Dangun raised to Heaven (legend; the stones stand, rebuilt since)',
				make: (b) => {
					altar(b, ID);
					cairn(b, ID, 9, 7, 2.4);
				}
			}
		]
	},
	{
		id: 'ganghwa_dolmen',
		en: 'Ganghwa Dolmen',
		ko: '강화 고인돌',
		at: [126.4419, 37.7745],
		pieces: [
			{
				at: [126.4419, 37.7745],
				lay: 'model',
				status: 'standing',
				scale: 2.4,
				what: 'The table dolmen of Bugeun-ri, a bronze-age tomb: a 50-tonne capstone on two slabs',
				make: (b) => dolmen(b, ID, 7.1, 5.5, 2.6)
			}
		]
	},
	{
		id: 'gochang_dolmens',
		en: 'Gochang Dolmens',
		ko: '고창 고인돌',
		at: [126.643, 35.4436],
		pieces: [
			{
				at: [126.643, 35.4436],
				lay: 'model',
				status: 'standing',
				scale: 1.8,
				what: 'The dolmen field of Gochang, hundreds along the foot of one hill',
				make: (b) => {
					const r = rng(1000);
					for (let i = 0; i < 14; i++) {
						const x = i * 9 - 60 + (r() - 0.5) * 4;
						const z = Math.sin(i * 0.7) * 10 + (r() - 0.5) * 8;
						if (r() < 0.6) {
							const g = new THREE.CylinderGeometry(2.4, 2.8, 1.3, 7, 1);
							g.scale(1, 1, 0.7);
							g.translate(x, 0.9, z);
							b.push('rock', g);
						} else dolmen(b, M(x, z, r()), 4.4, 3.4, 1.6);
					}
				}
			}
		]
	},
	{
		id: 'golhwa',
		en: 'Mt. Golhwa',
		ko: '골화',
		wiki: 'golhwa',
		at: [128.943, 35.958],
		pieces: [
			{
				at: [128.943, 35.958],
				lay: 'model',
				status: 'placed',
				scale: 1.3,
				what: 'Golhwa, one of the three mountains of the great rites (Samguk Sagi); the shrine is ours',
				make: (b) => shrine(b, ID)
			}
		]
	},
	{
		id: 'hyulle',
		en: 'Mt. Hyullé',
		ko: '혈례',
		wiki: 'hyulle',
		at: [128.78, 35.68],
		pieces: [
			{
				at: [128.78, 35.68],
				lay: 'model',
				status: 'placed',
				scale: 1.3,
				what: 'Hyeollye, the third mountain of the great rites; its place near Cheongdo is the least sure, the shrine ours',
				make: (b) => shrine(b, ID)
			}
		]
	},
	{
		id: 'jirisan',
		en: 'Heavenly King Peak',
		ko: '천왕봉',
		at: [127.7306, 35.3369],
		pieces: [
			{
				at: [127.7306, 35.3369],
				lay: 'model',
				status: 'recorded',
				scale: 1.3,
				what: 'The Holy Mother’s shrine on Jirisan’s summit (recorded from Goryeo on; older in the story)',
				make: (b) => {
					shrine(b, ID);
					cairn(b, ID, 8, 8, 4);
				}
			}
		]
	},
	{
		id: 'tamla',
		en: 'Tamla',
		ko: '탐라',
		wiki: 'samseonghyeol',
		at: [126.528, 33.508],
		pieces: [
			{
				at: [126.5293, 33.5047],
				lay: 'model',
				status: 'standing',
				scale: 1.8,
				what: 'Samseonghyeol: the three holes in the ground the first men of Tamla rose from (legend), in a ring of old pines',
				make: (b) => {
					box(b, 'earth', ID, 0, -0.2, 0, 18, 0.6, 18);
					for (const [x, z] of [
						[-3.4, 2],
						[3.4, 2],
						[0, -3.6]
					])
						cylinder(b, 'dark', ID, x, 0.12, z, 0.9, 0.9, 0.3, 10);
					grove(b, ID, 12, 22, 3, 16, 'pine');
				}
			},
			{
				at: [126.5205, 33.5132],
				lay: 'model',
				status: 'placed',
				what: 'The island seat on the north shore: thatched halls inside a wall of black lava stone',
				make: (b) => {
					hallLite(b, M(0, 0), { w: 18, d: 9, tile: 'thatch' });
					house(b, M(-26, 18), 0, 0, 10, 6, 0, 'thatch');
					house(b, M(26, 18), 0, 0, 10, 6, 0, 'thatch');
					houses(b, M(0, 60), 4, 3, 33, 'thatch');
				}
			}
		]
	},
	{
		id: 'yearning_stone',
		en: 'Yearning Stone',
		ko: '망부석',
		wiki: 'yearning_stone',
		at: [129.326, 35.659],
		pieces: [
			{
				at: [129.326, 35.659],
				lay: 'model',
				status: 'standing',
				scale: 2,
				what: 'Mangbuseok on Chisullyeong: Pak Jesang’s wife watched the sea for him here until she was stone (legend)',
				make: (b) => {
					crag(b, ID, 10, 4, 8, 418);
					standingStone(b, at(0, 3, 0), 5.5, 2, 1.6);
				}
			}
		]
	}
];

/* ------------------------------------------------------------------ building */

/** Flat colours, multiplied into the kit's baked contact shading. */
const COLOR: Record<Mat, string> = {
	tile: '#59636d',
	tileRed: '#8e4b39',
	thatch: '#b69c5f',
	bark: '#6b4a36',
	ridge: '#3d454d',
	timber: '#a8362a',
	green: '#3b8a78',
	bracket: '#2f7a7c',
	plaster: '#f1eadc',
	wallRed: '#a8402f',
	door: '#6d3326',
	stone: '#d2cab8',
	wallStone: '#b8b1a1',
	courses: '#cfc2a3',
	paving: '#c4bcaa',
	gravel: '#cfc7b4',
	path: '#c9b98f',
	lawn: '#6f9a4c',
	rampart: '#8da264',
	earth: '#a07d55',
	wood: '#7b4b2c',
	soffit: '#3a6e6a',
	water: '#4a8bb4',
	brick: '#6e6a66',
	rock: '#8e8a82',
	gold: '#e0b041',
	dark: '#2b2a2e',
	cloud: '#ffffff',
	blue: '#2f5fb3',
	yellow: '#e2b532',
	orange: '#e07b2c',
	vermilion: '#d2412e',
	purple: '#7a3fa0',
	white: '#f4f1ea',
	burgundy: '#7a2032'
};

/** One piece, built and flattened: its geometry in model metres (x east, z south). */
export type MiniMesh = { piece: MiniPiece; geometry: THREE.BufferGeometry };

const SUN = new THREE.Vector3(-1, 1.6, -1).normalize().toArray();
const NAMED = new Proxy({}, { get: (_t, k) => ({ name: String(k) }) }) as Record<Mat, THREE.Material>;
const STUB = { mats: NAMED, flag: (m: Mat) => NAMED[m] } as unknown as Palette;

/** Every bucket the builder made, its colour baked in, merged into one geometry with position, normal and colour. */
function flatten(b: Builder): THREE.BufferGeometry | null {
	const group = b.build(STUB);
	const parts: THREE.BufferGeometry[] = [];
	const c = new THREE.Color();
	group.traverse((o) => {
		const mesh = o as THREE.Mesh;
		if (!mesh.isMesh) return;
		const g = mesh.geometry;
		c.set(COLOR[(mesh.material as THREE.Material).name as Mat] ?? '#ff00ff');
		const col = g.getAttribute('color') as THREE.BufferAttribute | undefined;
		const nrm = g.getAttribute('normal') as THREE.BufferAttribute;
		const n = g.getAttribute('position').count;
		const out = new Float32Array(n * 3);
		for (let i = 0; i < n; i++) {
			/* a soft light from the north-west, high, as the map's hillshade has it, baked in so a mound reads as round from straight above */
			const lit = 0.7 + 0.36 * Math.max(0, nrm.getX(i) * SUN[0] + nrm.getY(i) * SUN[1] + nrm.getZ(i) * SUN[2]);
			out[i * 3] = (col ? col.getX(i) : 1) * c.r * lit;
			out[i * 3 + 1] = (col ? col.getY(i) : 1) * c.g * lit;
			out[i * 3 + 2] = (col ? col.getZ(i) : 1) * c.b * lit;
		}
		g.setAttribute('color', new THREE.BufferAttribute(out, 3));
		g.deleteAttribute('uv');
		parts.push(g);
	});
	if (!parts.length) return null;
	const merged = mergeGeometries(parts, false);
	parts.forEach((g) => g.dispose());
	merged?.computeBoundingBox();
	return merged;
}

/** One piece of a site, built and flattened; null if it made nothing. */
export function buildPiece(site: MiniSite, piece: MiniPiece): THREE.BufferGeometry | null {
	const b = new Builder();
	thick = (site.model ?? MINI_MODEL) / (site.spread ?? MINI_SPREAD);
	try {
		piece.make(b);
	} finally {
		thick = 1;
	}
	return flatten(b);
}

/** Build every piece of a site, one geometry each. */
export function buildMini(site: MiniSite): MiniMesh[] {
	const out: MiniMesh[] = [];
	for (const piece of site.pieces) {
		const geometry = buildPiece(site, piece);
		if (geometry) out.push({ piece, geometry });
	}
	return out;
}

/** How sure we are, in the reader's words (the stage's own labels where they match). */
export const MINI_STATUS: Record<MiniStatus, { en: string; ko: string }> = {
	standing: { en: 'Still standing', ko: '현존' },
	excavated: { en: 'Excavated', ko: '발굴' },
	recorded: { en: 'In the annals; site placed', ko: '기록' },
	legend: { en: 'Legend', ko: '전설' },
	placed: { en: 'Placed by us', ko: '추정' }
};
