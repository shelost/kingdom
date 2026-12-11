/**
 * The Economic layer's resources as features of the landscape (Heewon, 2026-12-10: "not hexagons, but
 * features on the landscape"): an iron outcrop on its mountain with iron bars standing out of it, a gold
 * outcrop with its ingots and nuggets, a copper bed with oxhide ingots, a herd on its pasture, a hemp
 * field, a climbing kiln, a quarry, an orange grove. Each is built once, in a unit about one wide that
 * stands on y = 0 (its foot sunk a little so it grows out of the slope), as up to three merged,
 * vertex-coloured geometries: `rock` (rough stone), `metal` (shiny: bars, ingots, nuggets) and `soft`
 * (wood, cloth, leaf, hide). The scene scales and places them.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { ResourceKind } from '$lib/economy';

export type Feature = {
	rock: THREE.BufferGeometry | null;
	metal: THREE.BufferGeometry | null;
	soft: THREE.BufferGeometry | null;
	/** Points that glitter (gold's nuggets), in the feature's own units. */
	sparks: [number, number, number][];
};

/* ------------------------------------------------------------------ small tools */

function rng(seed: number) {
	let s = seed >>> 0 || 1;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const col = (hex: string) => new THREE.Color(hex);
const mixHex = (a: string, b: string, t: number) => '#' + col(a).lerp(col(b), t).getHexString();

/** A geometry as flat-shaded, uv-less triangles, one colour per face drawn from `pick`. */
function faceted(g: THREE.BufferGeometry, pick: (nx: number, ny: number, nz: number, face: number) => THREE.Color): THREE.BufferGeometry {
	const out = g.index ? g.toNonIndexed() : g;
	if (out !== g) g.dispose();
	out.deleteAttribute('uv');
	out.computeVertexNormals();
	const n = out.getAttribute('position').count;
	const nrm = out.getAttribute('normal');
	const c = new Float32Array(n * 3);
	for (let f = 0; f < n; f += 3) {
		const k = pick(nrm.getX(f), nrm.getY(f), nrm.getZ(f), f / 3);
		for (let v = 0; v < 3; v++) c.set([k.r, k.g, k.b], (f + v) * 3);
	}
	out.setAttribute('color', new THREE.BufferAttribute(c, 3));
	return out;
}

/** A smooth geometry with one colour all over. */
function painted(g: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
	const out = g.index ? g.toNonIndexed() : g;
	if (out !== g) g.dispose();
	out.deleteAttribute('uv');
	const n = out.getAttribute('position').count;
	const k = col(hex);
	const c = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) c.set([k.r, k.g, k.b], i * 3);
	out.setAttribute('color', new THREE.BufferAttribute(c, 3));
	return out;
}

const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry | null => {
	if (!parts.length) return null;
	const g = mergeGeometries(parts, false);
	parts.forEach((p) => p.dispose());
	return g;
};

/** `geo` carried to `at`, turned about y by `ry`, tilted about z by `rz` first. */
function put(g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, rz = 0): THREE.BufferGeometry {
	if (rz) g.rotateZ(rz);
	if (ry) g.rotateY(ry);
	g.translate(x, y, z);
	return g;
}

/** A bar or post standing along `dir` from `from`, its middle half its length out. */
function along(g: THREE.BufferGeometry, from: THREE.Vector3, dir: THREE.Vector3, len: number, spin = 0): THREE.BufferGeometry {
	g.rotateY(spin);
	g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
	const mid = from.clone().addScaledVector(dir.clone().normalize(), len / 2);
	g.translate(mid.x, mid.y, mid.z);
	return g;
}

/**
 * A rough rock: an icosahedron pulled about by noise, squat, each face its own shade of `base`, the
 * upward faces lighter, a few streaked with `vein`.
 */
function rock(r: number, x: number, z: number, seed: number, base: string, vein: string, o: { squash?: number; veined?: number; y?: number; lift?: number } = {}): THREE.BufferGeometry {
	const rnd = rng(seed);
	const g = new THREE.IcosahedronGeometry(r, 1);
	const p = g.getAttribute('position');
	for (let i = 0; i < p.count; i++) {
		const k = 0.82 + rnd() * 0.36;
		p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
	}
	g.scale(1, o.squash ?? 0.72, 1);
	g.rotateY(rnd() * 6.28);
	g.translate(x, o.y ?? r * 0.45, z);
	const b = col(base);
	const v = col(vein);
	const veined = o.veined ?? 0.25;
	const lit = o.lift ?? 0.35;
	return faceted(g, (_nx, ny) => {
		const base2 = b.clone().multiplyScalar(0.78 + rnd() * 0.3 + Math.max(0, ny) * lit);
		return rnd() < veined ? base2.lerp(v, 0.55 + rnd() * 0.3) : base2;
	});
}

/** A rounded bar, its long side along y, standing out of `from` along `dir`. */
function bar(len: number, w: number, h: number, from: THREE.Vector3, dir: THREE.Vector3, hex: string, spin = 0): THREE.BufferGeometry {
	const g = new RoundedBoxGeometry(w, len, h, 2, Math.min(w, h) * 0.28);
	return painted(along(g, from, dir, len, spin), hex);
}

/** A flat ingot lying at (x, y, z): a trapezoid slab, wider at the foot, its top face lit. */
function ingot(x: number, y: number, z: number, ry: number, hex: string, w = 0.5, d = 0.26, h = 0.1): THREE.BufferGeometry {
	const g = new THREE.CylinderGeometry(0.5, 0.66, h, 4, 1);
	g.rotateY(Math.PI / 4);
	g.scale(w * 1.2, 1, d * 1.4);
	g.rotateY(ry);
	g.translate(x, y + h / 2, z);
	const base = col(hex);
	return faceted(g, (_nx, ny) => base.clone().multiplyScalar(0.8 + Math.max(0, ny) * 0.4));
}

/** A small crowd of workers: a robe, a head, a hat. Plain white hemp for the commoners. */
function folk(x: number, z: number, robe: string, ry = 0, s = 1): THREE.BufferGeometry[] {
	const out: THREE.BufferGeometry[] = [];
	out.push(painted(put(new THREE.CylinderGeometry(0.045 * s, 0.07 * s, 0.2 * s, 7), x, 0.1 * s, z), robe));
	out.push(painted(put(new THREE.SphereGeometry(0.05 * s, 8, 6), x, 0.24 * s, z), '#e4bf98'));
	out.push(painted(put(new THREE.ConeGeometry(0.075 * s, 0.05 * s, 8), x, 0.3 * s, z, ry), '#2e2a26'));
	return out;
}

/* ------------------------------------------------------------------ the features */

const STEEL = '#9aa5b0';
const IRON = '#59616b';
const RUST = '#93502e';

function iron(): Feature {
	/*
	 * One iron mine, the same everywhere, built like a toy in a town-builder game (Heewon, 2026-12-10:
	 * "standardize them like a video game", after Trade Nations): a big rounded slate mound, chunky
	 * six-sided ore crystals of blued steel breaking out of it, a timbered mine mouth, and a neat
	 * three-two-one stack of large ingots at its foot. Few pieces, each big, so it reads at a glance.
	 */
	const rocks: THREE.BufferGeometry[] = [];
	const metal: THREE.BufferGeometry[] = [];
	const soft: THREE.BufferGeometry[] = [];
	const mound: [number, number, number, number][] = [
		[-0.12, -0.05, 0.62, 3],
		[0.42, -0.2, 0.42, 7],
		[-0.5, 0.18, 0.38, 11]
	];
	for (const [x, z, r, sd] of mound) rocks.push(rock(r, x, z, sd, '#6d7680', '#8a96a2', { veined: 0.15, squash: 0.68, y: r * 0.22, lift: 0.5 }));
	/* the ore: chunky hexagonal crystals of blued steel, a light top face on each */
	const rnd = rng(41);
	const crystals: [number, number, number, number, number][] = [
		[0.0, 0.0, 0.62, 0.15, 0.0],
		[0.2, 0.12, 0.46, 0.12, 0.5],
		[-0.22, 0.1, 0.42, 0.11, -0.45],
		[0.36, -0.16, 0.36, 0.1, 0.7],
		[-0.06, -0.26, 0.34, 0.1, -0.2]
	];
	for (const [x, z, len, w, lean] of crystals) {
		const g = new THREE.CylinderGeometry(w * 0.7, w, len, 6, 1);
		g.translate(0, len / 2, 0);
		g.rotateZ(lean * 0.6);
		g.rotateX(lean * 0.3);
		g.rotateY(rnd() * 6.28);
		g.translate(x, 0.28, z);
		metal.push(faceted(g, (_nx, ny) => (ny > 0.6 ? col('#c6d2de') : col(mixHex('#3f4c5a', '#6c7c8c', rnd())))));
	}
	/* the mine mouth: two timber posts and a lintel round a dark opening, on the mound's near side */
	const mouth: [number, number, number] = [-0.42, 0.0, 0.42];
	soft.push(painted(put(new THREE.BoxGeometry(0.26, 0.26, 0.06), mouth[0], 0.13, mouth[2] + 0.02), '#1b1712'));
	for (const dx of [-0.16, 0.16]) soft.push(painted(put(new THREE.BoxGeometry(0.06, 0.34, 0.06), mouth[0] + dx, 0.17, mouth[2] + 0.06), '#8a5a32'));
	soft.push(painted(put(new THREE.BoxGeometry(0.42, 0.07, 0.08), mouth[0], 0.36, mouth[2] + 0.06), '#a06a3a'));
	/* the ingot stack, 3, 2, 1, big and bright */
	let level = 0;
	for (const n of [3, 2, 1]) {
		for (let i = 0; i < n; i++) metal.push(ingot(0.42 + (i - (n - 1) / 2) * 0.3, level * 0.12, 0.62, 0, level === 2 ? '#d4dde6' : '#9eabb8', 0.27, 0.3, 0.12));
		level++;
	}
	return { rock: merged(rocks), metal: merged(metal), soft: merged(soft), sparks: [] };
}

const GOLD = '#f0bb3a';
function gold(): Feature {
	const rocks: THREE.BufferGeometry[] = [];
	const metal: THREE.BufferGeometry[] = [];
	const soft: THREE.BufferGeometry[] = [];
	const sparks: [number, number, number][] = [];
	/* pale quartz rock shot with gold */
	const cluster: [number, number, number, number][] = [
		[-0.2, 0.0, 0.5, 5],
		[0.28, -0.18, 0.4, 9],
		[0.05, 0.3, 0.32, 15],
		[-0.52, -0.2, 0.26, 21],
		[0.55, 0.2, 0.26, 25]
	];
	for (const [x, z, r, s] of cluster) rocks.push(rock(r, x, z, s, '#d8cfae', '#e6a928', { veined: 0.5, squash: 0.75, y: r * 0.3, lift: 0.45 }));
	/* nuggets and short bars of gold wedged out of the seams */
	const rnd = rng(77);
	const heart = new THREE.Vector3(0, 0.28, 0);
	for (let i = 0; i < 8; i++) {
		const a = (i / 8) * Math.PI * 2 + rnd() * 0.6;
		const tilt = 0.4 + rnd() * 0.8;
		const dir = new THREE.Vector3(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a));
		const from = heart.clone().add(new THREE.Vector3(Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14));
		metal.push(bar(0.38 + rnd() * 0.22, 0.14, 0.1, from, dir, mixHex(GOLD, '#ffe08a', rnd() * 0.5), rnd() * 3));
		const tip = from.clone().addScaledVector(dir, 0.5);
		sparks.push([tip.x, tip.y, tip.z]);
	}
	for (let i = 0; i < 9; i++) {
		const a = rnd() * Math.PI * 2;
		const d = 0.45 + rnd() * 0.45;
		const n = new THREE.IcosahedronGeometry(0.05 + rnd() * 0.05, 0);
		n.scale(1.2, 0.8, 1);
		metal.push(faceted(put(n, Math.cos(a) * d, 0.06, Math.sin(a) * d, rnd() * 6), (_x, ny) => col(GOLD).multiplyScalar(0.85 + Math.max(0, ny) * 0.4)));
		if (i % 3 === 0) sparks.push([Math.cos(a) * d, 0.16, Math.sin(a) * d]);
	}
	/* the ingot pyramid at the foot: 4, 3, 1 */
	let level = 0;
	for (const n of [4, 3, 1]) {
		for (let i = 0; i < n; i++) metal.push(ingot((i - (n - 1) / 2) * 0.27, level * 0.1, 0.88, 0, mixHex(GOLD, '#ffe9a8', level * 0.25), 0.24, 0.3, 0.1));
		level++;
	}
	sparks.push([0, 0.34, 0.88], [-0.3, 0.12, 0.88], [0.3, 0.12, 0.88]);
	soft.push(...folk(-0.7, 0.55, '#efe9dc', 0.3, 1.1), ...folk(0.72, 0.62, '#e7d9b8', -0.4, 1.0));
	return { rock: merged(rocks), metal: merged(metal), soft: merged(soft), sparks };
}

function bronze(): Feature {
	const rocks: THREE.BufferGeometry[] = [];
	const metal: THREE.BufferGeometry[] = [];
	const soft: THREE.BufferGeometry[] = [];
	/* a copper bed: brown rock bloomed green with patina */
	const cluster: [number, number, number, number][] = [
		[-0.2, 0.0, 0.46, 33],
		[0.3, -0.16, 0.38, 37],
		[0.04, 0.3, 0.3, 39],
		[-0.5, -0.24, 0.26, 43]
	];
	for (const [x, z, r, s] of cluster) rocks.push(rock(r, x, z, s, '#7a5a40', '#3f9a7c', { veined: 0.45, squash: 0.78, y: r * 0.3 }));
	const rnd = rng(53);
	const heart = new THREE.Vector3(0, 0.26, 0);
	for (let i = 0; i < 6; i++) {
		const a = (i / 6) * Math.PI * 2 + rnd() * 0.5;
		const tilt = 0.35 + rnd() * 0.6;
		const dir = new THREE.Vector3(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a));
		const from = heart.clone().add(new THREE.Vector3(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12));
		metal.push(bar(0.4 + rnd() * 0.25, 0.1, 0.09, from, dir, mixHex('#c4743a', '#e8a066', rnd() * 0.5), rnd() * 3));
	}
	/* oxhide ingots (the old copper shape: a slab with a lug at each corner), stacked; a pale bar of tin */
	for (let k = 0; k < 3; k++) {
		const y = k * 0.1;
		const hex = k === 2 ? '#dd9a58' : '#b8703a';
		const ry = k * 0.45;
		metal.push(ingot(0.05, y, 0.85, ry, hex, 0.6, 0.4, 0.1));
		for (const [dx, dz] of [
			[-0.27, -0.17],
			[0.27, -0.17],
			[-0.27, 0.17],
			[0.27, 0.17]
		]) {
			const c = Math.cos(ry);
			const s = Math.sin(ry);
			metal.push(painted(put(new RoundedBoxGeometry(0.1, 0.1, 0.1, 1, 0.03), 0.05 + dx * c + dz * s, y + 0.05, 0.85 - dx * s + dz * c), hex));
		}
	}
	metal.push(ingot(0.62, 0, 0.55, 0.4, '#cfd3d6', 0.44, 0.14, 0.09));
	soft.push(...folk(-0.6, 0.6, '#efe9dc', 0.5, 1.1));
	return { rock: merged(rocks), metal: merged(metal), soft: merged(soft), sparks: [] };
}

/** One horse, standing or grazing, nose toward +x: barrel, neck, head, mane, tail, four legs. */
function horse(x: number, z: number, ry: number, coat: string, mane: string, graze: boolean, s = 1): THREE.BufferGeometry[] {
	const out: THREE.BufferGeometry[] = [];
	const part = (g: THREE.BufferGeometry, hex: string) => painted(put(g, 0, 0, 0), hex);
	const group: THREE.BufferGeometry[] = [];
	const body = new THREE.SphereGeometry(0.3, 10, 8);
	body.scale(1.15, 0.62, 0.58);
	body.translate(0, 0.37, 0);
	group.push(part(body, coat));
	for (const [lx, lz] of [
		[-0.22, -0.09],
		[-0.22, 0.09],
		[0.22, -0.09],
		[0.22, 0.09]
	]) {
		const leg = new THREE.CylinderGeometry(0.03, 0.022, 0.3, 5);
		leg.translate(lx, 0.15, lz);
		group.push(part(leg, mane));
	}
	const neck = new THREE.CylinderGeometry(0.075, 0.1, 0.34, 7);
	neck.rotateZ(graze ? -2.3 : -0.75);
	neck.translate(graze ? 0.43 : 0.36, graze ? 0.26 : 0.58, 0);
	group.push(part(neck, coat));
	const head = new THREE.BoxGeometry(0.22, 0.1, 0.1);
	head.rotateZ(graze ? -1.2 : -0.35);
	head.translate(graze ? 0.55 : 0.55, graze ? 0.1 : 0.76, 0);
	group.push(part(head, coat));
	const crest = new THREE.BoxGeometry(0.05, 0.2, 0.03);
	crest.rotateZ(graze ? -2.3 : -0.75);
	crest.translate(graze ? 0.38 : 0.3, graze ? 0.31 : 0.66, 0);
	group.push(part(crest, mane));
	const tail = new THREE.CylinderGeometry(0.03, 0.01, 0.3, 5);
	tail.rotateZ(0.5);
	tail.translate(-0.4, 0.3, 0);
	group.push(part(tail, mane));
	const m = mergeGeometries(group, false)!;
	group.forEach((g) => g.dispose());
	m.scale(s, s, s);
	m.rotateY(ry);
	m.translate(x, 0, z);
	out.push(m);
	return out;
}

function horses(): Feature {
	const soft: THREE.BufferGeometry[] = [];
	const rnd = rng(9);
	const coats: [string, string][] = [
		['#8a5a3c', '#2c1c12'],
		['#c9a070', '#e9dcc0'],
		['#4a3226', '#1a120c'],
		['#b9b4a8', '#6e6a60'],
		['#7a4a2c', '#241810']
	];
	const spots: [number, number, boolean][] = [
		[-0.45, -0.2, false],
		[0.25, -0.5, true],
		[0.5, 0.2, false],
		[-0.2, 0.5, true],
		[-0.7, 0.35, false]
	];
	spots.forEach(([x, z, graze], i) => soft.push(...horse(x, z, rnd() * 6.28, coats[i % coats.length][0], coats[i % coats.length][1], graze, 0.82)));
	/* tufts of grass about them */
	for (let i = 0; i < 16; i++) {
		const a = rnd() * 6.28;
		const d = 0.3 + rnd() * 0.85;
		soft.push(painted(put(new THREE.ConeGeometry(0.05, 0.13, 4), Math.cos(a) * d, 0.06, Math.sin(a) * d), rnd() < 0.5 ? '#6f9a3c' : '#9ab94e'));
	}
	/* a plank paddock rail on one side */
	for (let i = 0; i < 4; i++) soft.push(painted(put(new THREE.BoxGeometry(0.05, 0.24, 0.05), -0.9 + i * 0.5, 0.12, -0.85), '#6b4a2e'));
	soft.push(painted(put(new THREE.BoxGeometry(1.6, 0.04, 0.04), -0.15, 0.2, -0.85), '#8a6440'));
	return { rock: null, metal: null, soft: merged(soft), sparks: [] };
}

function furs(): Feature {
	const soft: THREE.BufferGeometry[] = [];
	const wood = '#6b4a2e';
	/* a drying frame, and pelts hung from it: sable, fox, marten */
	for (const x of [-0.7, 0.7]) {
		soft.push(painted(put(new THREE.CylinderGeometry(0.03, 0.04, 0.9, 6), x, 0.45, 0, 0, x > 0 ? -0.12 : 0.12), wood));
	}
	soft.push(painted(put(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 6).rotateZ(Math.PI / 2), 0, 0.82, 0), wood));
	const pelts: [number, string][] = [
		[-0.5, '#3a2618'],
		[-0.25, '#c8742c'],
		[0, '#5a4030'],
		[0.25, '#e8e2d4'],
		[0.5, '#2c1c12']
	];
	for (const [x, c] of pelts) {
		const p = new THREE.SphereGeometry(0.16, 8, 6);
		p.scale(0.55, 1.5, 0.12);
		p.translate(x, 0.55, 0.02);
		soft.push(painted(p, c));
		const tail = new THREE.ConeGeometry(0.04, 0.22, 5);
		tail.rotateX(Math.PI);
		tail.translate(x, 0.24, 0.02);
		soft.push(painted(tail, c));
	}
	/* a heap of pelts on the ground */
	for (let k = 0; k < 4; k++) {
		const p = new THREE.SphereGeometry(0.4, 10, 6);
		p.scale(1, 0.14, 0.62);
		p.rotateY(k * 0.5);
		p.translate(0.05, 0.05 + k * 0.08, 0.65);
		soft.push(painted(p, ['#5a3c28', '#7a5236', '#3e2a1c', '#a0703c'][k]));
	}
	soft.push(...folk(-0.55, 0.55, '#d8cfbd', 0.3, 1.1));
	return { rock: null, metal: null, soft: merged(soft), sparks: [] };
}

function hemp(): Feature {
	const soft: THREE.BufferGeometry[] = [];
	const rnd = rng(23);
	/* rows of tall hemp, green going to gold at the top */
	for (let row = 0; row < 6; row++)
		for (let i = 0; i < 9; i++) {
			const x = -0.8 + i * 0.2 + (rnd() - 0.5) * 0.04;
			const z = -0.7 + row * 0.22;
			const h = 0.55 + rnd() * 0.25;
			soft.push(painted(put(new THREE.CylinderGeometry(0.012, 0.018, h, 4), x, h / 2, z), mixHex('#5f8a38', '#9ab248', rnd())));
			soft.push(painted(put(new THREE.ConeGeometry(0.05, 0.16, 5), x, h + 0.04, z), '#7ea044'));
		}
	/* bolts of undyed hemp cloth on a rack, and a loom's beam */
	for (let k = 0; k < 3; k++) soft.push(painted(put(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 12).rotateZ(Math.PI / 2), 0.1 + k * 0.05, 0.12 + k * 0.2 - (k > 1 ? 0.1 : 0), 0.98), k === 1 ? '#d9cca8' : '#ece3cc'));
	for (const x of [-0.18, 0.4]) soft.push(painted(put(new THREE.BoxGeometry(0.04, 0.5, 0.04), x, 0.25, 0.98), '#6b4a2e'));
	soft.push(...folk(-0.55, 0.9, '#f1ecdf', 0.3, 1.1));
	return { rock: null, metal: null, soft: merged(soft), sparks: [] };
}

function kiln(): Feature {
	const rocks: THREE.BufferGeometry[] = [];
	const soft: THREE.BufferGeometry[] = [];
	/* a climbing kiln (deungyo): chambers stepping up a slope, each a clay vault, a chimney at the top */
	const brick = '#a8583a';
	for (let i = 0; i < 4; i++) {
		const r = 0.36 - i * 0.03;
		const v = new THREE.SphereGeometry(r, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
		v.scale(1.5, 0.9, 1);
		v.translate(-0.7 + i * 0.5, 0.1 + i * 0.12, -0.1);
		rocks.push(faceted(v, (_x, ny) => col(brick).multiplyScalar(0.8 + Math.max(0, ny) * 0.3)));
		const fire = new THREE.CircleGeometry(0.08, 8);
		fire.translate(-0.7 + i * 0.5 + 0.08, 0.14 + i * 0.12, 0.2);
		soft.push(painted(fire, '#2a1a12'));
	}
	soft.push(painted(put(new THREE.CylinderGeometry(0.09, 0.12, 0.55, 8), 1.0, 0.55, -0.1), '#7a4a30'));
	soft.push(painted(put(new THREE.BoxGeometry(0.3, 0.05, 0.3), 1.0, 0.85, -0.1), '#3a2a22'));
	/* jars and tiles to cool */
	const ware = '#8d9298';
	for (const [x, z, s] of [
		[-0.5, 0.65, 1],
		[-0.15, 0.78, 0.8],
		[0.2, 0.62, 0.95],
		[0.5, 0.8, 0.8]
	] as const) {
		const j = new THREE.SphereGeometry(0.15 * s, 10, 8);
		j.scale(1, 1.15, 1);
		j.translate(x, 0.16 * s, z);
		soft.push(painted(j, ware));
		soft.push(painted(put(new THREE.CylinderGeometry(0.07 * s, 0.09 * s, 0.1 * s, 8), x, 0.36 * s, z), ware));
	}
	for (let k = 0; k < 5; k++) soft.push(painted(put(new THREE.BoxGeometry(0.42, 0.04, 0.26), 0.85, 0.02 + k * 0.045, 0.72, 0.1 * k), '#454a52'));
	soft.push(...folk(0.2, 0.2, '#e4d8bf', 0.2, 1.1));
	return { rock: merged(rocks), metal: null, soft: merged(soft), sparks: [] };
}

function quarry(): Feature {
	const rocks: THREE.BufferGeometry[] = [];
	const g = '#b9bec4';
	/* granite cut in steps: the quarry face, blocks, a split boulder, a slab on rollers */
	for (const [x, y, z, w, h, d, ry] of [
		[-0.3, 0.17, -0.1, 0.9, 0.34, 0.6, 0.1],
		[-0.15, 0.5, -0.12, 0.6, 0.32, 0.5, 0.2],
		[0.0, 0.82, -0.15, 0.34, 0.3, 0.34, 0.3],
		[0.55, 0.12, 0.2, 0.45, 0.24, 0.32, 0.6],
		[0.3, 0.1, 0.7, 0.36, 0.2, 0.28, 0.25],
		[-0.55, 0.1, 0.62, 0.4, 0.2, 0.3, 0.9]
	] as const) {
		const b = new RoundedBoxGeometry(w, h, d, 2, 0.04);
		b.rotateY(ry);
		b.translate(x, y, z);
		rocks.push(faceted(b, (_nx, ny) => col(g).multiplyScalar(0.82 + Math.max(0, ny) * 0.3)));
	}
	rocks.push(rock(0.26, 0.62, -0.35, 61, '#9ba0a8', '#6e737b', { veined: 0.2 }));
	const soft: THREE.BufferGeometry[] = [];
	for (let i = 0; i < 3; i++) soft.push(painted(put(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8).rotateZ(Math.PI / 2), -0.1 + i * 0.01, 0.04, 0.4 + i * 0.12, 0.1), '#7a5232'));
	soft.push(...folk(-0.7, 0.35, '#efe9dc', 0.3, 1.1), ...folk(0.8, 0.6, '#d8cfbd', -0.3, 1.0));
	return { rock: merged(rocks), metal: null, soft: merged(soft), sparks: [] };
}

function orchard(): Feature {
	const soft: THREE.BufferGeometry[] = [];
	const rnd = rng(31);
	for (const [x, z] of [
		[-0.5, -0.2],
		[0.1, -0.4],
		[0.6, -0.05],
		[-0.15, 0.3],
		[0.4, 0.55]
	]) {
		soft.push(painted(put(new THREE.CylinderGeometry(0.03, 0.045, 0.3, 6), x, 0.15, z), '#6b4a36'));
		const crown = new THREE.IcosahedronGeometry(0.3, 1);
		crown.scale(1, 0.85, 1);
		soft.push(painted(put(crown, x, 0.5, z), '#3f7f3a'));
		for (let k = 0; k < 7; k++) {
			const a = rnd() * 6.28;
			const t = rnd() * 1.2 - 0.3;
			soft.push(painted(put(new THREE.SphereGeometry(0.05, 7, 5), x + Math.cos(a) * 0.27 * Math.cos(t), 0.5 + Math.sin(t) * 0.25, z + Math.sin(a) * 0.27 * Math.cos(t)), '#f08a1c'));
		}
	}
	soft.push(painted(put(new THREE.CylinderGeometry(0.2, 0.15, 0.14, 12), -0.7, 0.07, 0.6), '#a8814a'));
	for (let k = 0; k < 5; k++) soft.push(painted(put(new THREE.SphereGeometry(0.06, 7, 5), -0.7 + (rnd() - 0.5) * 0.18, 0.17 + rnd() * 0.04, 0.6 + (rnd() - 0.5) * 0.18), '#f08a1c'));
	return { rock: null, metal: null, soft: merged(soft), sparks: [] };
}

/** The log pile and felling camp that stand in the middle of a hub's woods (the woods themselves are trees laid by the scene). */
function logcamp(): Feature {
	const soft: THREE.BufferGeometry[] = [];
	const bark = '#7a5232';
	for (const [z, y] of [
		[-0.14, 0.1],
		[0.14, 0.1],
		[0, 0.28]
	])
		soft.push(painted(put(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 9).rotateZ(Math.PI / 2), 0, y, z + 0.5), bark));
	for (const [z, y] of [
		[-0.14, 0.1],
		[0.14, 0.1],
		[0, 0.28]
	])
		soft.push(painted(put(new THREE.CircleGeometry(0.085, 9).rotateY(Math.PI / 2), 0.405, y, z + 0.5), '#dcb988'));
	/* a hut and a felled trunk */
	soft.push(painted(put(new THREE.BoxGeometry(0.34, 0.2, 0.26), -0.5, 0.1, 0.55), '#a8814a'));
	soft.push(painted(put(new THREE.ConeGeometry(0.28, 0.16, 4).rotateY(Math.PI / 4), -0.5, 0.28, 0.55), '#b69c5f'));
	soft.push(painted(put(new THREE.CylinderGeometry(0.07, 0.09, 1.0, 8).rotateZ(Math.PI / 2), 0.1, 0.07, 0.95, 0.2), bark));
	soft.push(...folk(0.35, 0.3, '#efe9dc', 0.3, 1.1), ...folk(-0.2, 0.9, '#d8cfbd', 0.6, 1.0));
	return { rock: null, metal: null, soft: merged(soft), sparks: [] };
}

const BUILDERS: Record<ResourceKind, () => Feature> = {
	iron,
	gold,
	bronze,
	timber: logcamp,
	horse: horses,
	fur: furs,
	hemp,
	clay: kiln,
	stone: quarry,
	citrus: orchard
};

/** The feature for a resource, built fresh (the caller owns and disposes its geometries). */
export function buildFeature(kind: ResourceKind): Feature {
	return BUILDERS[kind]();
}

/** Trees for a hub's woods: a pine (three tiers on a trunk) and a broadleaf (three crowns), white-crowned so an instance colour tints them. */
export function woodTrees(): { pine: THREE.BufferGeometry; leaf: THREE.BufferGeometry } {
	const trunk = '#5a4636';
	const pine = merged([
		painted(new THREE.CylinderGeometry(0.05, 0.07, 0.22, 5).translate(0, 0.11, 0), trunk),
		painted(new THREE.ConeGeometry(0.36, 0.46, 7).translate(0, 0.38, 0), '#ffffff'),
		painted(new THREE.ConeGeometry(0.29, 0.4, 7).translate(0, 0.62, 0), '#ffffff'),
		painted(new THREE.ConeGeometry(0.2, 0.34, 7).translate(0, 0.84, 0), '#ffffff')
	])!;
	const leaf = merged([
		painted(new THREE.CylinderGeometry(0.05, 0.07, 0.3, 5).translate(0, 0.15, 0), trunk),
		painted(new THREE.IcosahedronGeometry(0.3, 0).translate(0, 0.52, 0), '#ffffff'),
		painted(new THREE.IcosahedronGeometry(0.22, 0).translate(0.2, 0.42, 0.08), '#ffffff'),
		painted(new THREE.IcosahedronGeometry(0.22, 0).translate(-0.17, 0.44, -0.1), '#ffffff')
	])!;
	return { pine, leaf };
}
