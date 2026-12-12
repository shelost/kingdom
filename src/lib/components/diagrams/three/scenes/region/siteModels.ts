/**
 * The little models that stand on a regional map's sites, one unit tall, their base at the origin.
 * Plain primitives in a few shared materials: a temple reads as columns under a pediment, a church
 * as a gable and a steeple, a chip as a green square with gold traces. They are signs, not scale.
 */
import {
	BoxGeometry,
	ConeGeometry,
	CylinderGeometry,
	Group,
	Mesh,
	MeshStandardMaterial,
	SphereGeometry,
	TorusGeometry,
	type BufferGeometry,
	type Material
} from 'three';
import type { SiteModel } from '$lib/regionMaps/types';

const mats = new Map<string, MeshStandardMaterial>();
export function mat(color: string, opts: { metal?: number; rough?: number; emissive?: string; glow?: number; opacity?: number } = {}): MeshStandardMaterial {
	const key = `${color}|${opts.metal ?? 0}|${opts.rough ?? 0.7}|${opts.emissive ?? ''}|${opts.glow ?? 0}|${opts.opacity ?? 1}`;
	let m = mats.get(key);
	if (!m) {
		m = new MeshStandardMaterial({
			color,
			metalness: opts.metal ?? 0,
			roughness: opts.rough ?? 0.7,
			emissive: opts.emissive ?? '#000000',
			emissiveIntensity: opts.glow ?? 0,
			transparent: (opts.opacity ?? 1) < 1,
			opacity: opts.opacity ?? 1,
			depthWrite: (opts.opacity ?? 1) >= 1
		});
		mats.set(key, m);
	}
	return m;
}

const geos = new Map<string, BufferGeometry>();
function geo(key: string, make: () => BufferGeometry): BufferGeometry {
	let g = geos.get(key);
	if (!g) geos.set(key, (g = make()));
	return g;
}
const box = (w: number, h: number, d: number) => geo(`b${w},${h},${d}`, () => new BoxGeometry(w, h, d));
const cyl = (rt: number, rb: number, h: number, n = 10) => geo(`c${rt},${rb},${h},${n}`, () => new CylinderGeometry(rt, rb, h, n));
const cone = (r: number, h: number, n = 10) => geo(`k${r},${h},${n}`, () => new ConeGeometry(r, h, n));
const ball = (r: number) => geo(`s${r}`, () => new SphereGeometry(r, 14, 10));
/** A triangular prism along x, one long, its ridge up: y from -0.25 to 0.5, z ±0.433. */
const prism = () => geo('prism', () => new CylinderGeometry(0.5, 0.5, 1, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2));
const halfBall = (r: number) => geo(`h${r}`, () => new SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2));

function add(g: Group, geom: BufferGeometry, m: Material, x: number, y: number, z: number, ry = 0, rz = 0, rx = 0) {
	const mesh = new Mesh(geom, m);
	mesh.position.set(x, y, z);
	mesh.rotation.set(rx, ry, rz);
	mesh.castShadow = true;
	g.add(mesh);
	return mesh;
}

const MARBLE = '#f3eee2';
const STONE = '#cbbfa8';
const GOLD = '#e0b54a';
const DARK = '#2b2622';
const EARTH = '#8c6a45';
const GLASS = '#9fc3dd';

/** A Greek temple: stylobate, a ring of columns, a pitched roof. */
function temple(g: Group, tint: string, wide = 1) {
	const w = 0.9 * wide;
	const d = 0.6 * wide;
	add(g, box(w + 0.12, 0.08, d + 0.12), mat(STONE), 0, 0.04, 0);
	add(g, box(w, 0.06, d), mat(MARBLE), 0, 0.11, 0);
	const col = cyl(0.035, 0.04, 0.42, 8);
	const m = mat(MARBLE);
	for (let i = 0; i < 6; i++) {
		const x = -w / 2 + 0.06 + (i * (w - 0.12)) / 5;
		add(g, col, m, x, 0.35, d / 2 - 0.06);
		add(g, col, m, x, 0.35, -d / 2 + 0.06);
	}
	add(g, box(w + 0.04, 0.07, d + 0.04), mat(MARBLE), 0, 0.6, 0);
	const roof = add(g, prism(), mat(tint), 0, 0.64 + 0.25 * 0.2 * wide / 0.75, 0);
	roof.scale.set(w + 0.06, (0.2 * wide) / 0.75, (d + 0.06) / 0.866);
}

function church(g: Group, tint: string) {
	add(g, box(0.42, 0.42, 0.8), mat('#f7f4ee'), 0, 0.21, 0.1);
	const roof = add(g, prism(), mat(tint), 0, 0.42 + 0.25 * 0.3 / 0.75, 0.1, Math.PI / 2);
	roof.scale.set(0.84, 0.3 / 0.75, 0.48 / 0.866);
	add(g, box(0.24, 0.62, 0.24), mat('#f7f4ee'), 0, 0.31, -0.35);
	add(g, cone(0.17, 0.5, 4), mat(tint), 0, 0.87, -0.35, Math.PI / 4);
	add(g, box(0.02, 0.16, 0.02), mat(GOLD, { metal: 0.6, rough: 0.3 }), 0, 1.18, -0.35);
	add(g, box(0.1, 0.02, 0.02), mat(GOLD, { metal: 0.6, rough: 0.3 }), 0, 1.2, -0.35);
}

function walledCity(g: Group, tint: string, big: boolean) {
	const r = big ? 0.62 : 0.46;
	add(g, cyl(r * 0.8, r, big ? 0.28 : 0.2, 14), mat(EARTH), 0, big ? 0.14 : 0.1, 0);
	const wall = add(g, geo(`wall${r}`, () => new TorusGeometry(r * 0.82, 0.035, 5, 24)), mat(STONE), 0, big ? 0.3 : 0.22, 0, 0, 0, Math.PI / 2);
	wall.scale.z = 2.2;
	const house = box(0.12, 0.12, 0.12);
	const hm = mat('#efe6d4');
	const roofM = mat(tint);
	const n = big ? 9 : 5;
	for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2 + 0.4;
		const rr = r * (0.25 + ((i * 37) % 10) / 22);
		add(g, house, hm, Math.cos(a) * rr, (big ? 0.34 : 0.26), Math.sin(a) * rr, a);
		add(g, cone(0.1, 0.07, 4), roofM, Math.cos(a) * rr, (big ? 0.435 : 0.355), Math.sin(a) * rr, a + Math.PI / 4);
	}
	if (big) {
		const t = new Group();
		temple(t, tint, 0.55);
		t.position.y = 0.28;
		g.add(t);
	}
}

/** Fills the group with the model for `kind`, tinted. */
export function buildModel(kind: SiteModel, tint: string): Group {
	const g = new Group();
	switch (kind) {
		case 'temple':
			temple(g, tint);
			break;
		case 'oracle':
			temple(g, tint, 0.85);
			add(g, cyl(0.07, 0.09, 0.18, 8), mat(STONE), 0, 0.09, 0.55);
			add(g, cone(0.07, 0.22, 8), mat('#ffb347', { emissive: '#ff8a1e', glow: 1.6 }), 0, 0.29, 0.55);
			break;
		case 'peak':
			add(g, cone(0.5, 0.9, 7), mat('#a2927e'), 0, 0.45, 0);
			add(g, cone(0.2, 0.36, 7), mat('#f6f4f0'), 0, 0.72, 0);
			add(g, geo('halo', () => new TorusGeometry(0.22, 0.022, 6, 28)), mat(GOLD, { emissive: GOLD, glow: 1.2, metal: 0.5 }), 0, 1.08, 0, 0, 0, Math.PI / 2.4);
			break;
		case 'cave':
			add(g, halfBall(0.5), mat('#8d7b66'), 0, 0, 0);
			add(g, geo('mouth', () => new CylinderGeometry(0.2, 0.2, 0.1, 16, 1, false, 0, Math.PI)), mat(DARK), 0, 0, 0.44, 0, 0, Math.PI / 2).rotation.set(Math.PI / 2, Math.PI / 2, 0);
			break;
		case 'theatre': {
			for (let i = 0; i < 4; i++) {
				const step = add(g, geo(`seat${i}`, () => new CylinderGeometry(0.62 - i * 0.12, 0.62 - i * 0.12, 0.08, 20, 1, false, 0, Math.PI)), mat(i % 2 ? STONE : MARBLE), 0, 0.04 + i * 0.08, 0);
				step.rotation.y = Math.PI / 2;
			}
			add(g, box(0.5, 0.02, 0.2), mat('#d9c9a0'), 0, 0.01, 0.35);
			add(g, cyl(0.03, 0.03, 0.5, 6), mat(MARBLE), 0.3, 0.25, 0.42);
			add(g, cyl(0.03, 0.03, 0.5, 6), mat(MARBLE), -0.3, 0.25, 0.42);
			break;
		}
		case 'polis':
			walledCity(g, tint, false);
			break;
		case 'capital':
			walledCity(g, tint, true);
			break;
		case 'battle': {
			const blade = box(0.05, 0.9, 0.015);
			const bm = mat('#d9dde2', { metal: 0.8, rough: 0.25 });
			const hm = mat(tint);
			for (const s of [1, -1]) {
				const sw = new Group();
				add(sw, blade, bm, 0, 0.45, 0);
				add(sw, box(0.24, 0.04, 0.05), hm, 0, 0.08, 0);
				add(sw, cyl(0.025, 0.025, 0.14, 6), hm, 0, 0, 0);
				sw.position.y = 0.15;
				sw.rotation.z = s * 0.55;
				g.add(sw);
			}
			add(g, cyl(0.28, 0.32, 0.06, 12), mat('#6b5a45'), 0, 0.03, 0);
			break;
		}
		case 'obelisk':
			add(g, box(0.3, 0.06, 0.3), mat(STONE), 0, 0.03, 0);
			add(g, cyl(0.06, 0.1, 1, 4), mat(MARBLE), 0, 0.56, 0, Math.PI / 4);
			add(g, cone(0.07, 0.12, 4), mat(MARBLE), 0, 1.12, 0, Math.PI / 4);
			break;
		case 'dome':
			add(g, box(0.9, 0.3, 0.45), mat(MARBLE), 0, 0.15, 0);
			add(g, cyl(0.2, 0.22, 0.2, 16), mat(MARBLE), 0, 0.4, 0);
			add(g, halfBall(0.22), mat('#f7f6f2'), 0, 0.5, 0);
			add(g, cyl(0.02, 0.02, 0.12, 6), mat(MARBLE), 0, 0.78, 0);
			add(g, ball(0.03), mat(GOLD, { metal: 0.7, rough: 0.3 }), 0, 0.86, 0);
			break;
		case 'statue':
			add(g, box(0.34, 0.3, 0.34), mat(STONE), 0, 0.15, 0);
			add(g, cyl(0.07, 0.12, 0.5, 10), mat('#6fae9b', { metal: 0.4 }), 0, 0.55, 0);
			add(g, ball(0.06), mat('#6fae9b', { metal: 0.4 }), 0, 0.86, 0);
			add(g, cyl(0.02, 0.02, 0.24, 6), mat('#6fae9b', { metal: 0.4 }), 0.08, 0.9, 0, 0, -0.25);
			add(g, cone(0.04, 0.08, 8), mat('#ffcf5a', { emissive: '#ffb21e', glow: 1.6 }), 0.11, 1.05, 0);
			break;
		case 'temple-lds':
			add(g, box(0.6, 0.45, 0.4), mat('#e9e4da'), 0, 0.225, 0);
			for (const x of [-0.22, 0, 0.22]) {
				add(g, box(0.12, 0.35, 0.12), mat('#e9e4da'), x, 0.62, 0);
				add(g, cone(0.07, 0.3, 4), mat('#e9e4da'), x, 0.94, 0, Math.PI / 4);
			}
			add(g, ball(0.03), mat(GOLD, { metal: 0.8, rough: 0.25 }), 0, 1.11, 0);
			break;
		case 'mound':
			add(g, cyl(0.32, 0.6, 0.36, 4), mat('#7d8f4a'), 0, 0.18, 0, Math.PI / 4);
			add(g, box(0.18, 0.1, 0.18), mat('#8a6b45'), 0, 0.41, 0);
			break;
		case 'butte':
			add(g, cyl(0.34, 0.52, 0.62, 9), mat('#b5603f'), 0, 0.31, 0);
			add(g, cyl(0.3, 0.34, 0.08, 9), mat('#c97a52'), 0, 0.66, 0);
			for (let i = 0; i < 9; i++) {
				const a = (i / 9) * Math.PI * 2;
				add(g, box(0.02, 0.5, 0.02), mat('#8e4630'), Math.cos(a) * 0.43, 0.3, Math.sin(a) * 0.43, -a, 0, 0);
			}
			break;
		case 'wheel': {
			add(g, cyl(0.6, 0.6, 0.02, 24), mat('#b8b19f'), 0, 0.01, 0);
			const ring = add(g, geo('wring', () => new TorusGeometry(0.55, 0.05, 5, 28)), mat('#e6e1d4'), 0, 0.04, 0, 0, 0, Math.PI / 2);
			ring.scale.z = 0.6;
			for (let i = 0; i < 12; i++) add(g, box(0.55, 0.04, 0.04), mat('#e6e1d4'), Math.cos((i / 12) * Math.PI * 2) * 0.28, 0.04, Math.sin((i / 12) * Math.PI * 2) * 0.28, -(i / 12) * Math.PI * 2);
			add(g, cyl(0.12, 0.14, 0.14, 8), mat('#e6e1d4'), 0, 0.07, 0);
			break;
		}
		case 'pueblo': {
			const m = mat('#c89a6a');
			add(g, box(0.9, 0.22, 0.6), m, 0, 0.11, 0);
			add(g, box(0.62, 0.2, 0.44), m, -0.1, 0.32, -0.04);
			add(g, box(0.34, 0.2, 0.3), m, -0.18, 0.52, -0.06);
			const door = mat(DARK);
			for (const x of [-0.3, 0, 0.3]) add(g, box(0.07, 0.1, 0.01), door, x, 0.08, 0.305);
			add(g, box(0.02, 0.5, 0.02), mat('#7a5a3a'), 0.3, 0.45, 0.1, 0, 0.2);
			break;
		}
		case 'rocket':
			add(g, cyl(0.07, 0.07, 0.8, 12), mat('#f4f4f4'), 0, 0.5, 0);
			add(g, cone(0.07, 0.2, 12), mat('#f4f4f4'), 0, 1.0, 0);
			for (const s of [1, -1]) add(g, cyl(0.04, 0.04, 0.5, 8), mat('#e9e9e9'), s * 0.11, 0.35, 0);
			add(g, box(0.36, 1.0, 0.06), mat('#c0392b', { metal: 0.3 }), 0, 0.5, -0.22);
			add(g, cone(0.12, 0.2, 10), mat('#ffb347', { emissive: '#ff7a1e', glow: 1.4 }), 0, 0.02, 0, 0, Math.PI);
			break;
		case 'city': {
			const m = mat(GLASS, { metal: 0.5, rough: 0.25 });
			const hs = [0.9, 0.62, 0.48, 0.74, 0.4];
			hs.forEach((h, i) => add(g, box(0.16, h, 0.16), m, ((i % 3) - 1) * 0.22, h / 2, (Math.floor(i / 3) - 0.5) * 0.24));
			break;
		}
		case 'hq':
			add(g, box(0.34, 1.0, 0.34), mat(GLASS, { metal: 0.55, rough: 0.2 }), 0, 0.5, 0);
			add(g, box(0.36, 0.12, 0.36), mat(tint, { emissive: tint, glow: 0.6 }), 0, 1.06, 0);
			add(g, box(0.7, 0.18, 0.5), mat('#dfe6ea'), 0, 0.09, 0.1);
			break;
		case 'university': {
			/* a collegiate hall: a long brick range, a clock tower over its gate, a green quad before it */
			add(g, box(1.0, 0.06, 0.8), mat('#5f8f4a', { rough: 0.9 }), 0, 0.03, 0.15);
			add(g, box(0.9, 0.32, 0.22), mat('#a0533c', { rough: 0.8 }), 0, 0.22, -0.18);
			add(g, prism(), mat('#4a4f57'), 0, 0.44, -0.18);
			g.children[g.children.length - 1].scale.set(0.9, 0.14, 0.24);
			add(g, box(0.2, 0.8, 0.2), mat('#b56a4e', { rough: 0.8 }), 0, 0.46, -0.06);
			add(g, cone(0.17, 0.3, 4), mat(tint, { emissive: tint, glow: 0.35 }), 0, 1.01, -0.06, Math.PI / 4);
			add(g, cyl(0.06, 0.06, 0.02, 16), mat('#f4efe2', { emissive: '#fff6d8', glow: 0.5 }), 0, 0.68, 0.045, 0, 0, Math.PI / 2);
			break;
		}
		case 'chip': {
			add(g, box(0.8, 0.08, 0.8), mat('#1f5d3a', { rough: 0.5 }), 0, 0.04, 0);
			add(g, box(0.36, 0.1, 0.36), mat('#202428', { metal: 0.6, rough: 0.3 }), 0, 0.13, 0);
			const pin = box(0.04, 0.03, 0.16);
			const pm = mat(GOLD, { metal: 0.9, rough: 0.25, emissive: GOLD, glow: 0.3 });
			for (let i = 0; i < 4; i++)
				for (const s of [1, -1]) {
					add(g, pin, pm, -0.12 + i * 0.08, 0.09, s * 0.27);
					add(g, pin, pm, s * 0.27, 0.09, -0.12 + i * 0.08, Math.PI / 2);
				}
			add(g, box(0.18, 0.62, 0.18), mat(GLASS, { metal: 0.5, rough: 0.2 }), 0.26, 0.4, -0.26);
			break;
		}
		case 'bank':
			add(g, box(0.8, 0.08, 0.5), mat(STONE), 0, 0.04, 0);
			for (let i = 0; i < 5; i++) add(g, cyl(0.035, 0.04, 0.42, 8), mat(MARBLE), -0.3 + i * 0.15, 0.29, 0.2);
			add(g, box(0.72, 0.42, 0.3), mat('#ece6d8'), 0, 0.29, -0.05);
			add(g, box(0.82, 0.08, 0.52), mat(MARBLE), 0, 0.54, 0);
			add(g, geo('coin', () => new CylinderGeometry(0.2, 0.2, 0.05, 24)), mat(GOLD, { metal: 0.9, rough: 0.2, emissive: GOLD, glow: 0.35 }), 0, 0.88, 0, 0, 0, Math.PI / 2);
			break;
		case 'film':
			add(g, box(0.44, 0.3, 0.22), mat('#2a2a2e', { metal: 0.4 }), 0, 0.45, 0);
			for (const x of [-0.12, 0.14]) add(g, geo('reel', () => new CylinderGeometry(0.15, 0.15, 0.05, 18)), mat('#3a3a40', { metal: 0.5 }), x, 0.76, 0, 0, 0, Math.PI / 2);
			add(g, cyl(0.07, 0.09, 0.14, 12), mat('#1a1a1e'), 0.29, 0.45, 0, 0, Math.PI / 2);
			for (const a of [0, 2.1, 4.2]) add(g, cyl(0.015, 0.015, 0.4, 5), mat('#5a5a60'), Math.cos(a) * 0.12, 0.15, Math.sin(a) * 0.12, 0, Math.cos(a) * 0.3);
			add(g, geo('star', () => new ConeGeometry(0.12, 0.03, 5)), mat(GOLD, { metal: 0.8, emissive: GOLD, glow: 0.4 }), 0, 0.015, 0.35);
			break;
		case 'field': {
			add(g, box(0.9, 0.03, 0.9), mat('#d8b94a'), 0, 0.015, 0);
			for (let i = 0; i < 6; i++) add(g, box(0.9, 0.035, 0.04), mat('#8fae3c'), 0, 0.02, -0.38 + i * 0.15);
			add(g, cyl(0.12, 0.12, 0.62, 12), mat('#c9ccd0', { metal: 0.6, rough: 0.35 }), 0.22, 0.31, -0.2);
			add(g, halfBall(0.12), mat('#c9ccd0', { metal: 0.6, rough: 0.35 }), 0.22, 0.62, -0.2);
			add(g, box(0.24, 0.2, 0.18), mat('#b23a2a'), -0.15, 0.1, 0.15);
			break;
		}
		case 'oil': {
			const m = mat('#2c2c2c', { metal: 0.5, rough: 0.4 });
			add(g, box(0.5, 0.05, 0.2), m, 0, 0.025, 0);
			add(g, box(0.05, 0.38, 0.05), m, 0, 0.21, 0);
			const beam = add(g, box(0.62, 0.05, 0.06), mat('#d9a21f', { metal: 0.3 }), 0, 0.42, 0);
			beam.rotation.z = 0.18;
			add(g, box(0.1, 0.16, 0.08), m, -0.3, 0.4, 0);
			for (const s of [1, -1]) add(g, cyl(0.012, 0.03, 1.0, 4), m, 0.4 + s * 0.07, 0.5, -0.25, 0, s * -0.07);
			add(g, box(0.18, 0.02, 0.02), m, 0.4, 0.75, -0.25);
			break;
		}
		case 'mine':
			add(g, cone(0.5, 0.35, 8), mat('#4a4038'), 0, 0.175, 0);
			for (const s of [1, -1]) add(g, box(0.04, 0.72, 0.04), mat('#7a2e22'), s * 0.12, 0.5, 0, 0, s * -0.12);
			add(g, geo('wheel', () => new TorusGeometry(0.1, 0.02, 5, 16)), mat('#7a2e22'), 0, 0.86, 0);
			break;
		case 'port': {
			const m = mat('#d24f2a', { metal: 0.3 });
			for (const s of [1, -1]) add(g, box(0.04, 0.7, 0.04), m, 0, 0.35, s * 0.15);
			add(g, box(0.9, 0.05, 0.08), m, 0.15, 0.72, 0);
			const colors = ['#2f6fb0', '#c0392b', '#2f9e5b', '#e0a43a'];
			for (let i = 0; i < 6; i++) add(g, box(0.18, 0.08, 0.08), mat(colors[i % 4]), -0.32 + (i % 3) * 0.2, 0.04 + Math.floor(i / 3) * 0.08, 0.32);
			break;
		}
		case 'factory': {
			const m = mat('#b9b3aa');
			add(g, box(0.8, 0.26, 0.5), m, 0, 0.13, 0);
			for (let i = 0; i < 4; i++) {
				const r = add(g, prism(), mat('#8c867c'), -0.3 + i * 0.2, 0.26 + 0.25 * 0.16 / 0.75, 0, Math.PI / 2);
				r.scale.set(0.5, 0.16 / 0.75, 0.18 / 0.866);
			}
			add(g, cyl(0.05, 0.07, 0.8, 8), mat('#8a4a38'), 0.32, 0.4, -0.18);
			break;
		}
		case 'rushmore': {
			const rock = mat('#a9a39b');
			add(g, cyl(0.55, 0.75, 0.55, 7), rock, 0, 0.275, 0);
			add(g, box(1.2, 0.55, 0.4), rock, 0, 0.5, -0.05);
			const face = mat('#d7d2c9');
			[-0.42, -0.15, 0.12, 0.4].forEach((x, i) => {
				const h = add(g, ball(0.13), face, x, 0.62 + (i === 1 ? 0.05 : 0), 0.17);
				h.scale.set(0.85, 1.15, 0.7);
				add(g, box(0.03, 0.05, 0.03), mat('#8f8a82'), x, 0.6, 0.27);
			});
			break;
		}
	}
	return g;
}

/**
 * A god: a robed figure with a gold halo, in its own colour. The Olympians and the American
 * founders alike; what tells them apart is the colour, the name and the card.
 */
export function buildFigure(color: string, suit = false): Group {
	const g = new Group();
	/* a god stands on the ground, on a low gold plinth, as a statue in its own temple */
	add(g, cyl(0.3, 0.34, 0.1, 20), mat(GOLD, { metal: 0.75, rough: 0.3, emissive: GOLD, glow: 0.25 }), 0, 0.05, 0);
	const body = new Group();
	body.position.y = 0.1;
	g.add(body);
	const robe = mat(color, { rough: 0.55, emissive: color, glow: 0.15 });
	if (suit) {
		add(body, cyl(0.16, 0.2, 0.62, 12), robe, 0, 0.31, 0);
		add(body, box(0.06, 0.3, 0.02), mat('#f4f1ea'), 0, 0.48, 0.17);
	} else {
		add(body, cone(0.3, 0.8, 14), robe, 0, 0.4, 0);
		add(body, cyl(0.12, 0.16, 0.3, 12), robe, 0, 0.72, 0);
	}
	add(body, ball(0.12), mat('#f1c9a5'), 0, 0.96, 0);
	const halo = add(body, geo('ghalo', () => new TorusGeometry(0.2, 0.018, 6, 32)), mat('#f2c14e', { emissive: '#f2c14e', glow: 1.4, metal: 0.6 }), 0, 1.02, -0.06);
	halo.rotation.x = -0.15;
	return g;
}

/** Models that float over their site, as holy places do on the Samhan map. */
export const FLOATING: ReadonlySet<SiteModel> = new Set(['temple', 'oracle', 'peak', 'cave', 'theatre', 'church', 'temple-lds', 'mound', 'butte', 'wheel', 'pueblo', 'obelisk', 'statue']);
