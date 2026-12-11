/**
 * The notable tombs (`src/lib/tombs.ts`), each a small model of its own kind, built in metres from
 * the surveys: Goguryeo's stepped stone pyramids with their leaning buttress stones, the square and
 * round earth mounds, Silla's double mound, the zodiac kerb and railing round Kim Yushin's tomb, the
 * turtle under Muyeol's stele, the ridges of Gaya mounds, the keyholes of the south-west, the dolmens
 * and Munmu's rock in the sea.
 *
 * Like the forts they are signs: each is drawn far larger than life, but in its own proportions, so a
 * stepped pyramid never reads as a mound or a keyhole as a hill. Heights are raised by `RAISE`, since
 * a real mound is a low thing seen from the air.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Mound, Tomb, TombShape } from '$lib/tombs';

/** How much higher than life a tomb stands, so its shape reads from above. */
export const RAISE = 1.8;

const GRASS = '#6f8c48';
const GRASS_DARK = '#58733a';
const GRANITE = '#c9c1af';
const GRANITE_DARK = '#a79f8e';
const RUBBLE = '#9c968b';
const BOULDER = '#8e897f';
const PANEL = '#b9b4a6';
const WATER = '#3d6f88';

/** A cheap hash of a position, -1…1: the same point always gets the same grain. */
function grain(x: number, y: number, z: number): number {
	const n = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
	return (n - Math.floor(n)) * 2 - 1;
}

/**
 * One colour per part, as vertex colours, so a whole tomb is one mesh. A real tomb is never one flat colour:
 * every vertex takes a little grain (grass mottles, stone weathers) and the foot darkens a touch where the
 * ground shades it. `smooth`: a curved part (a mound, a shell) keeps its rounded normals; the rest are cut flat, as stone is.
 */
function paint(g: THREE.BufferGeometry, hex: string | ((y: number) => string), smooth = false, tex = smooth ? 0.11 : 0.075): THREE.BufferGeometry {
	if (smooth && g.index) g.computeVertexNormals();
	const out = g.index ? g.toNonIndexed() : g;
	if (out !== g) g.dispose();
	out.deleteAttribute('uv');
	if (!smooth || !out.getAttribute('normal')) out.computeVertexNormals();
	const p = out.getAttribute('position');
	const col = new Float32Array(p.count * 3);
	const c = new THREE.Color();
	const fixed = typeof hex === 'string' ? c.set(hex).clone() : null;
	for (let i = 0; i < p.count; i++) {
		const k = fixed ?? c.set((hex as (y: number) => string)(p.getY(i)));
		const x = p.getX(i);
		const y = p.getY(i);
		const z = p.getZ(i);
		/* coarse grain plus a fine one, so patches and speckle both show */
		const n = grain(Math.round(x * 0.35), Math.round(y * 0.35), Math.round(z * 0.35)) * 0.6 + grain(x, y, z) * 0.4;
		const shade = (1 + n * tex) * (0.9 + 0.1 * Math.min(1, Math.max(0, y) / 1.5));
		col.set([Math.min(1, k.r * shade), Math.min(1, k.g * shade), Math.min(1, k.b * shade)], i * 3);
	}
	out.setAttribute('color', new THREE.BufferAttribute(col, 3));
	return out;
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) => {
	const g = new THREE.BoxGeometry(w, h, d);
	g.rotateX(rx);
	g.rotateZ(rz);
	g.rotateY(ry);
	g.translate(x, y, z);
	return g;
};
/** A rough stone: a squashed, jittered icosahedron. */
function stone(w: number, h: number, d: number, x: number, y: number, z: number, seed: number) {
	const g = new THREE.IcosahedronGeometry(0.5, 0);
	const p = g.getAttribute('position');
	let s = seed * 7919 + 13;
	const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
	for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.8 + rnd() * 0.4), p.getY(i) * (0.8 + rnd() * 0.4), p.getZ(i) * (0.8 + rnd() * 0.4));
	g.scale(w, h, d);
	g.rotateY(rnd() * Math.PI);
	g.translate(x, y, z);
	return g;
}
/** A round earth mound: a low dome, its foot a little darker. */
function mound([x, z, d, h]: Mound): THREE.BufferGeometry {
	const R = d / 2;
	const pts: THREE.Vector2[] = [];
	for (let i = 0; i <= 10; i++) {
		const r = R * (1 - i / 10);
		pts.push(new THREE.Vector2(Math.max(r, 0.001), h * Math.pow(1 - (r / R) ** 2, 0.62)));
	}
	const g = new THREE.LatheGeometry(pts, 32);
	g.translate(x, 0, z);
	return paint(g, (y) => (y < h * 0.18 ? GRASS_DARK : GRASS), true);
}
/** A seeded random walk of 0…1, so the same tomb always grows the same trees and drops the same stones. */
const seeded = (seed: number) => {
	let s = seed * 7919 + 13;
	return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
};
/** A Korean red pine (소나무): a leaning trunk and three tiers of dark needles. Drawn a little larger than life to read. */
function pine(x: number, z: number, h: number, seed: number): THREE.BufferGeometry[] {
	const r = seeded(seed);
	const lean = (r() - 0.5) * 0.18;
	const trunk = new THREE.CylinderGeometry(h * 0.025, h * 0.04, h * 0.7, 5);
	trunk.translate(0, h * 0.35, 0);
	trunk.rotateZ(lean);
	trunk.translate(x, 0, z);
	const out = [paint(trunk, '#7a4b34')];
	for (let i = 0; i < 3; i++) {
		const w = h * (0.34 - i * 0.08) * (0.9 + r() * 0.2);
		const crown = new THREE.ConeGeometry(w, h * 0.3, 6);
		crown.scale(1, 0.55, 1);
		crown.translate(x + lean * h * (0.35 + i * 0.12) + (r() - 0.5) * h * 0.06, h * (0.52 + i * 0.17), z + (r() - 0.5) * h * 0.06);
		out.push(paint(crown, i % 2 ? '#3f5a37' : '#35502f', true, 0.16));
	}
	return out;
}
/** A scatter of pines over a disc, kept off the mounds. */
function grove(n: number, radius: number, mounds: Mound[], seed: number): THREE.BufferGeometry[] {
	const r = seeded(seed);
	const out: THREE.BufferGeometry[] = [];
	for (let tries = 0, made = 0; made < n && tries < n * 30; tries++) {
		const a = r() * Math.PI * 2;
		const d = Math.sqrt(r()) * radius;
		const x = Math.cos(a) * d;
		const z = Math.sin(a) * d;
		if (mounds.some(([mx, mz, md]) => Math.hypot(x - mx, z - mz) < md / 2 + 3)) continue;
		out.push(...pine(x, z, 8 + r() * 6, made + seed));
		made++;
	}
	return out;
}
/** A stone offering table (혼유석) between two stone lanterns, the furniture a kept tomb has in front of its mound (south). */
function offering(x: number, z: number): THREE.BufferGeometry[] {
	const out = [paint(box(4.2, 0.5, 2.8, x, 0.25, z), GRANITE_DARK), paint(box(3.6, 0.5, 2.2, x, 0.75, z), GRANITE)];
	for (const dx of [-4.6, 4.6]) out.push(paint(box(0.9, 2.4, 0.9, x + dx, 1.2, z), GRANITE), paint(box(1.7, 0.9, 1.7, x + dx, 2.85, z), GRANITE_DARK), paint(box(2.2, 0.4, 2.2, x + dx, 3.5, z), GRANITE));
	return out;
}
/** The great snake of the Five Tombs: a tube winding between the mounds and over a tall one, its head raised. Larger than life. */
function serpent(mounds: Mound[]): THREE.BufferGeometry[] {
	const order = [...mounds].sort((a, b) => a[0] - b[0]);
	const pts: THREE.Vector3[] = [];
	order.forEach(([x, z, d, h], i) => {
		const side = i % 2 ? 1 : -1;
		pts.push(new THREE.Vector3(x - d * 0.3, 0.9, z + side * d * 0.62), new THREE.Vector3(x + d * 0.1, h > 6 ? h * 0.7 : 1.1, z - side * d * 0.2), new THREE.Vector3(x + d * 0.4, 0.9, z - side * d * 0.62));
	});
	const last = order[order.length - 1];
	const lx = last[0] + last[2] * 0.75;
	const lz = last[1];
	pts.push(new THREE.Vector3(lx, 1.2, lz), new THREE.Vector3(lx + 3, 3.4, lz));
	const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), 96, 1.3, 7, false);
	const head = new THREE.SphereGeometry(1.9, 10, 8);
	head.scale(1.5, 0.9, 1);
	head.translate(lx + 3.8, 3.7, lz);
	const eye = (dz: number) => paint(new THREE.SphereGeometry(0.35, 5, 4).translate(lx + 4.4, 4.2, lz + dz), '#c0382b');
	return [paint(tube, '#4c5b34', true, 0.14), paint(head, '#3d4a2a', true), eye(0.9), eye(-0.9)];
}

/** A square frustum: base side `s0`, top side `s1`, height `h`, its foot at `y0`. */
function frustum(s0: number, s1: number, h: number, y0: number, hex: string, x = 0, z = 0): THREE.BufferGeometry {
	const g = new THREE.CylinderGeometry(s1 / Math.SQRT2, s0 / Math.SQRT2, h, 4, 1);
	g.rotateY(Math.PI / 4);
	g.translate(x, y0 + h / 2, z);
	return paint(g, hex);
}

/** A hexahedron from its four foot corners and four top corners (each counter-clockwise from above). */
function hexa(bottom: [number, number, number][], top: [number, number, number][], hex: string): THREE.BufferGeometry {
	const v = [...bottom, ...top];
	const quads = [
		[0, 3, 2, 1],
		[4, 5, 6, 7],
		[0, 1, 5, 4],
		[1, 2, 6, 5],
		[2, 3, 7, 6],
		[3, 0, 4, 7]
	];
	const pos: number[] = [];
	for (const [a, b, c, d] of quads) for (const i of [a, b, c, a, c, d]) pos.push(...v[i]);
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	return paint(g, hex);
}

/** A keyhole's outline: the round part behind (north, −z), the square front (south, +z), origin mid-length. */
function keyholeOutline(length: number, d: number, front: number, grow = 0): THREE.Vector2[] {
	const R = d / 2 + grow;
	const zc = -length / 2 + d / 2;
	const zf = length / 2 + grow;
	const W = front / 2 + grow;
	const pts: THREE.Vector2[] = [];
	const a0 = (40 * Math.PI) / 180;
	for (let i = 0; i <= 24; i++) {
		const a = a0 + (i / 24) * (Math.PI * 2 - 2 * a0);
		pts.push(new THREE.Vector2(R * Math.sin(a), zc + R * Math.cos(a)));
	}
	pts.push(new THREE.Vector2(-W, zf), new THREE.Vector2(W, zf));
	return pts;
}
function flat(outline: THREE.Vector2[], y: number, hex: string): THREE.BufferGeometry {
	/* drawn in x/−y, then laid down so +y on the shape becomes +z on the ground */
	const shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(p.x, -p.y)));
	const g = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false });
	g.rotateX(-Math.PI / 2);
	g.translate(0, y - 0.6, 0);
	return paint(g, hex);
}

function stepped(s: Extract<TombShape, { kind: 'stepped' }>): THREE.BufferGeometry[] {
	const parts: THREE.BufferGeometry[] = [];
	const dressed = s.stone === 'dressed';
	const topRatio = s.tiers > 3 ? 0.46 : 0.7;
	/* the bottom step the tallest, the rest even */
	const unit = s.h / (s.tiers + 0.5);
	let y = 0;
	for (let i = 0; i < s.tiers; i++) {
		const th = i === 0 ? unit * 1.5 : unit;
		const side = s.side * (1 - (i / Math.max(1, s.tiers - 1)) * (1 - topRatio));
		const hex = dressed ? (i % 2 ? GRANITE : GRANITE_DARK) : i % 2 ? RUBBLE : '#8f897e';
		if (dressed) {
			parts.push(paint(box(side, th, side, 0, y + th / 2, 0), hex));
			/* the courses: thin shadow lines between the layers of cut blocks */
			const layers = Math.max(2, Math.round(th / 0.9));
			for (let c = 1; c < layers; c++) parts.push(paint(box(side * 1.006, th * 0.045, side * 1.006, 0, y + (th * c) / layers, 0), '#7c7568', false, 0.04));
		} else {
			/* a slumped step: its top drawn in, its corners worn */
			const g = new THREE.CylinderGeometry((side * 0.88) / Math.SQRT2, side / Math.SQRT2, th, 4, 1);
			g.rotateY(Math.PI / 4);
			g.translate(0, y + th / 2, 0);
			parts.push(paint(g, hex));
		}
		y += th;
	}
	if (!dressed && s.tiers > 3) {
		const cap = new THREE.SphereGeometry(s.side * topRatio * 0.45, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
		cap.scale(1, 0.35, 1);
		cap.translate(0, y, 0);
		parts.push(paint(cap, RUBBLE));
	}
	/* a dressed pyramid has a capstone slab; a ruined one has dropped stones all round its foot */
	if (dressed) parts.push(paint(box(s.side * topRatio * 0.92, unit * 0.14, s.side * topRatio * 0.92, 0, y + unit * 0.07, 0), GRANITE));
	else {
		const rr = seeded(Math.round(s.side));
		for (let i = 0; i < Math.round(s.side / 2.2); i++) {
			const a = rr() * Math.PI * 2;
			const d = s.side * (0.56 + rr() * 0.28);
			parts.push(paint(stone(1.6 + rr() * 2.2, 1 + rr() * 1.2, 1.4 + rr() * 2, Math.cos(a) * d, 0.5, Math.sin(a) * d, i + 70), rr() > 0.5 ? BOULDER : '#857f75'));
		}
	}
	/* the burial chamber's mouth on the fifth step, south face */
	if (s.chamber) {
		const i = Math.min(4, s.tiers - 1);
		const side = s.side * (1 - (i / (s.tiers - 1)) * (1 - topRatio));
		const yc = unit * 1.5 + unit * (i - 1) + unit * 0.5;
		parts.push(paint(box(side * 0.18, unit * 0.7, 0.6, 0, yc, side / 2 + 0.1), '#2a2622'));
	}
	/* great uncut stones leaning on each face, three a side, to hold the steps in */
	if (s.buttress)
		for (let f = 0; f < 4; f++) {
			const ry = (f * Math.PI) / 2;
			for (const t of [-0.32, 0, 0.32]) {
				const lx = t * s.side;
				const lz = s.side / 2 + s.side * 0.035;
				const x = Math.cos(ry) * lx + Math.sin(ry) * lz;
				const z = -Math.sin(ry) * lx + Math.cos(ry) * lz;
				const w = s.side * 0.12;
				const hh = s.side * 0.15;
				const g = stone(w, hh, s.side * 0.06, 0, hh * 0.42, 0, f * 3 + t * 10 + 5);
				g.rotateX(-0.28);
				g.rotateY(ry);
				g.translate(x, 0, z);
				parts.push(paint(g, dressed ? BOULDER : '#857f75'));
			}
		}
	/* a stele of rough stone a little way off (the Gwanggaeto Stele), drawn larger than life to read */
	if (s.stele) {
		const [sx, sz] = s.stele;
		parts.push(paint(box(4.5, 16, 4, sx, 8, sz, 0.3), '#7d776c'));
		parts.push(paint(box(7, 1, 6.5, sx, 0.5, sz, 0.3), '#9a9488'));
	}
	/* the small companion tomb: two steps and a capstone */
	if (s.companion) {
		const [cx, cz] = s.companion;
		parts.push(paint(box(9, 1.6, 9, cx, 0.8, cz), GRANITE_DARK));
		parts.push(paint(box(6.5, 1.4, 6.5, cx, 2.3, cz), GRANITE));
		parts.push(paint(stone(6, 1.4, 5.5, cx, 3.6, cz, 3), BOULDER));
	}
	return parts;
}

function square(s: Extract<TombShape, { kind: 'square' }>): THREE.BufferGeometry[] {
	const parts: THREE.BufferGeometry[] = [];
	let y0 = 0;
	if (s.kerb) {
		parts.push(frustum(s.side * 1.12, s.side * 1.08, 1.6, 0, GRANITE_DARK));
		parts.push(frustum(s.side * 1.04, s.side * 1.02, 1.2, 1.6, GRANITE));
		y0 = 2.8;
	}
	const g = new THREE.CylinderGeometry((s.side * s.top) / Math.SQRT2, s.side / Math.SQRT2, s.h - y0 * 0.4, 4, 1);
	g.rotateY(Math.PI / 4);
	g.translate(0, y0 + (s.h - y0 * 0.4) / 2, 0);
	parts.push(paint(g, (y) => (y < y0 + 1 ? GRASS_DARK : GRASS)));
	/* the painted tombs: a stone-lined way down to the chamber door on the south, its lintel in vermilion */
	if (s.passage) {
		const len = s.side * 0.36;
		const zf = s.side / 2 + len / 2 - 1.5;
		parts.push(paint(box(3.6, 0.25, len, 0, 0.12, zf), '#8a8272'));
		for (const sx of [-1.8, 1.8]) parts.push(paint(box(1.1, 2.6, len, sx, 1.3, zf), GRANITE_DARK));
		parts.push(paint(box(2.6, 2.1, 0.5, 0, 1.05, zf + len / 2 - 0.2), '#26221f'));
		if (s.mural) {
			parts.push(paint(box(4, 0.4, 0.7, 0, 2.75, zf + len / 2 - 0.2), '#a8402e'));
			for (const sx of [-1.2, 0, 1.2]) parts.push(paint(box(0.5, 0.5, 0.3, sx, 2.1, zf + len / 2 + 0.15), sx ? '#3f7a58' : '#d7a93a'));
		}
	}
	return parts;
}

function round(s: Extract<TombShape, { kind: 'round' }>): THREE.BufferGeometry[] {
	const parts: THREE.BufferGeometry[] = [];
	/* a ridge under a Gaya line: a long low back of hill the mounds sit along */
	if (s.ridge)
		for (const [x, z, d, h] of s.mounds) {
			const g = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
			g.scale(d * 1.05, h * 0.9, d * 0.85);
			g.translate(x, -h * 0.25, z);
			parts.push(paint(g, (y) => (y < 0.5 ? '#6a7a48' : '#738a4c'), true));
		}
	s.mounds.forEach((m, mi) => {
		const [x, z, d, h] = m;
		const lift = s.ridge ? h * 0.45 : 0;
		const g = mound([x, z, d, h]);
		g.translate(0, lift, 0);
		parts.push(g);
		/* the kerbs belong to the first mound, the one the tomb is named for */
		if (mi !== 0 || !s.kerb) return;
		const R = d / 2;
		if (s.kerb === 'natural' || s.kerb === 'two-tier') {
			const n = Math.round(R * 2.2);
			for (let i = 0; i < n; i++) {
				const a = (i / n) * Math.PI * 2;
				parts.push(paint(stone(1.7, 1.2, 1.4, x + Math.cos(a) * R, 0.45, z + Math.sin(a) * R, i), BOULDER));
				if (s.kerb === 'two-tier') parts.push(paint(stone(1.5, 1, 1.3, x + Math.cos(a + 0.08) * (R - 0.8), 1.3, z + Math.sin(a + 0.08) * (R - 0.8), i + 50), '#9a958a'));
			}
		}
		if (s.kerb === 'zodiac') {
			/* a band of dressed stone, the twelve animal panels standing proud of it, a step of flags outside */
			const band = new THREE.CylinderGeometry(R, R, 2.2, 36, 1, true);
			band.translate(x, 1.1, z);
			parts.push(paint(band, PANEL));
			const step = new THREE.CylinderGeometry(R + 2.2, R + 2.4, 0.5, 36);
			step.translate(x, 0.25, z);
			parts.push(paint(step, '#a8a395'));
			for (let i = 0; i < 12; i++) {
				const a = (i / 12) * Math.PI * 2;
				parts.push(paint(box(2.6, 1.9, 0.5, x + Math.cos(a) * (R + 0.2), 1.1, z + Math.sin(a) * (R + 0.2), -a + Math.PI / 2), '#8f8a7d'));
			}
		}
		if (s.rail) {
			const Rr = R + 4.5;
			for (let i = 0; i < 24; i++) {
				const a = (i / 24) * Math.PI * 2;
				parts.push(paint(box(0.7, 2.6, 0.7, x + Math.cos(a) * Rr, 1.3, z + Math.sin(a) * Rr), GRANITE));
			}
			for (const yy of [1.2, 2.2]) {
				const t = new THREE.TorusGeometry(Rr, 0.25, 4, 48);
				t.rotateX(Math.PI / 2);
				t.translate(x, yy, z);
				parts.push(paint(t, GRANITE));
			}
		}
	});
	/* the turtle that carries the stele, head raised, with the dragon capstone on its back (Muyeol's lost its stone between) */
	if (s.stele) {
		const [sx, sz] = s.stele;
		/* drawn larger than life to read, but never larger than its own mound allows (Gyebaek's grave is 9 m) */
		const k = Math.min(2, Math.max(...s.mounds.map((m) => m[2])) / 18);
		const shell = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
		shell.scale(1.9 * k, 1.1 * k, 2.6 * k);
		shell.translate(sx, 0.3, sz);
		parts.push(paint(shell, '#76726a', true));
		parts.push(paint(box(4.6 * k, 0.6, 6 * k, sx, 0.3, sz), '#8c877c'));
		const head = new THREE.SphereGeometry(0.75 * k, 10, 8);
		head.scale(1, 0.9, 1.4);
		head.translate(sx, 1.2 * k, sz + 2.9 * k);
		parts.push(paint(head, '#76726a', true));
		/* the capstone: a slab with a rounded top of twined dragons */
		parts.push(paint(box(2.4 * k, 1.1 * k, 0.9 * k, sx, 1.1 * k + 0.55 * k, sz), '#6e6a62'));
		const crown = new THREE.CylinderGeometry(1.2 * k, 1.2 * k, 0.9 * k, 16, 1, false, 0, Math.PI);
		crown.rotateX(Math.PI / 2);
		crown.rotateZ(Math.PI / 2);
		crown.rotateY(Math.PI / 2);
		crown.translate(sx, 1.65 * k + 0.0, sz);
		parts.push(paint(crown, '#6a665e'));
	}
	/* Muryeong's opened passage: a brick mouth in the mound's south foot */
	if (s.door) {
		const [, , d, h] = s.mounds[0];
		parts.push(paint(box(4.2, 3.6, 5, 0, 1.8, d / 2 - 1.2), '#8b5e46'));
		parts.push(paint(box(2, 2.4, 5.2, 0, 1.2, d / 2 - 1.1), '#2a2220'));
		const arch = new THREE.CylinderGeometry(2.1, 2.1, 5, 12, 1, false, 0, Math.PI);
		arch.rotateZ(Math.PI / 2);
		arch.rotateX(Math.PI / 2);
		arch.rotateY(0);
		arch.translate(0, 3.6, d / 2 - 1.2);
		parts.push(paint(arch, '#9a6a50'));
		void h;
	}
	const ext = Math.max(...s.mounds.map(([x, z, d]) => Math.max(Math.abs(x), Math.abs(z)) + d / 2));
	if (s.trees) parts.push(...grove(s.trees, ext * 1.1 + 8, s.mounds, s.mounds.length * 5 + 3));
	if (s.serpent) parts.push(...serpent(s.mounds));
	if (s.table) {
		const [tx, tz, td] = s.mounds[0];
		parts.push(...offering(tx, tz + td / 2 + 6));
	}
	/* Suro's walled precinct with its red spirit gate */
	if (s.wall) {
		const W = s.wall;
		for (const [w, d, x, z] of [
			[W, 1, 0, -W / 2],
			[1, W, -W / 2, 0],
			[1, W, W / 2, 0],
			[W * 0.4, 1, -W * 0.3, W / 2],
			[W * 0.4, 1, W * 0.3, W / 2]
		])
			parts.push(paint(box(w, 2.2, d, x, 1.1, z), '#b0a48e'));
		for (const sx of [-4, 4]) parts.push(paint(box(0.7, 7, 0.7, sx, 3.5, W / 2), '#a8322a'));
		parts.push(paint(box(9.5, 0.6, 0.6, 0, 6.6, W / 2), '#a8322a'));
		const lawn = new THREE.BoxGeometry(W, 0.3, W);
		lawn.translate(0, 0.15, 0);
		parts.push(paint(lawn, '#7d9654'));
	}
	return parts;
}

function gourd(s: Extract<TombShape, { kind: 'gourd' }>): THREE.BufferGeometry[] {
	const off = (s.length - s.width) / 2;
	/* the king's mound to the south, the queen's to the north, standing a little higher */
	const parts = [mound([0, off, s.width, s.h * 0.97]), mound([0, -off, s.width, s.h])];
	for (const m of s.others ?? []) parts.push(mound(m));
	return parts;
}

function keyhole(s: Extract<TombShape, { kind: 'keyhole' }>): THREE.BufferGeometry[] {
	const parts: THREE.BufferGeometry[] = [];
	/* the moats, outermost first: a bank of grass, then water, then the next bank */
	for (let m = s.moats; m >= 1; m--) {
		const gap = s.length * 0.045;
		parts.push(flat(keyholeOutline(s.length, s.d, s.front, gap * (m * 2)), 0.2 + (s.moats - m) * 0.02, '#7a9452'));
		parts.push(flat(keyholeOutline(s.length, s.d, s.front, gap * (m * 2 - 1)), 0.3 + (s.moats - m) * 0.02, WATER));
	}
	const R = s.d / 2;
	const zc = -s.length / 2 + R;
	const zf = s.length / 2;
	const neck = R * Math.sin((40 * Math.PI) / 180);
	const zn = zc + R * Math.cos((40 * Math.PI) / 180);
	const T = s.tiers;
	for (let i = 0; i < T; i++) {
		const f0 = 1 - i * 0.2;
		const f1 = T === 1 ? 0.62 : 1 - (i + 1) * 0.2 + 0.06;
		const y0 = (s.h / T) * i;
		const y1 = (s.h / T) * (i + 1);
		const hex = i % 2 ? GRASS : '#68853f';
		/* the round part */
		const c = new THREE.CylinderGeometry(R * f1, R * f0, y1 - y0, 28, 1);
		c.translate(0, (y0 + y1) / 2, zc);
		parts.push(paint(c, hex, true));
		/* the front: from the neck to the front edge, a little lower than the round part */
		const fy0 = y0 * 0.95;
		const fy1 = y1 * 0.95;
		const zFront0 = zf - (zf - zn) * (1 - f0) * 0.5;
		const zFront1 = zf - (zf - zn) * (1 - f1) * 0.5;
		const W0 = (s.front / 2) * f0;
		const W1 = (s.front / 2) * f1;
		parts.push(
			hexa(
				[
					[-neck * f0, fy0, zc],
					[-W0, fy0, zFront0],
					[W0, fy0, zFront0],
					[neck * f0, fy0, zc]
				],
				[
					[-neck * f1, fy1, zc],
					[-W1, fy1, zFront1],
					[W1, fy1, zFront1],
					[neck * f1, fy1, zc]
				],
				hex
			)
		);
	}
	const cap = new THREE.SphereGeometry(R * (T === 1 ? 0.62 : 1 - T * 0.2 + 0.06), 24, 6, 0, Math.PI * 2, 0, Math.PI / 2);
	cap.scale(1, 0.18, 1);
	cap.translate(0, s.h, zc);
	parts.push(paint(cap, GRASS, true));
	return parts;
}

function dolmens(s: Extract<TombShape, { kind: 'dolmen' }>): THREE.BufferGeometry[] {
	const parts: THREE.BufferGeometry[] = [];
	let seed = s.n * 31 + 7;
	const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
	for (let i = 0; i < s.n; i++) {
		const big = i === 0 ? 1 : 0.55 + rnd() * 0.35;
		/* the southern kind stands along the hill's foot in a line; the northern scattered */
		const x = i === 0 ? 0 : s.style === 'board' ? (rnd() - 0.5) * s.spread : (rnd() - 0.5) * s.spread;
		const z = i === 0 ? 0 : s.style === 'board' ? (rnd() - 0.5) * s.spread * 0.22 + Math.sin(x / 30) * 8 : (rnd() - 0.5) * s.spread;
		const ry = rnd() * Math.PI;
		const cw = 6.5 * big;
		const cd = 5.2 * big;
		if (s.style === 'table') {
			/* two side slabs under one great cap; the ends long fallen open */
			for (const sx of [-1, 1]) {
				const g = box(0.6 * big, 2.2 * big, cd * 0.75, sx * cw * 0.28, 1.1 * big, 0);
				g.rotateY(ry);
				g.translate(x, 0, z);
				parts.push(paint(g, '#8d877b'));
			}
			const cap = stone(cw, 1.1 * big, cd, 0, 2.2 * big + 0.5 * big, 0, i + 3);
			cap.rotateY(ry);
			cap.translate(x, 0, z);
			parts.push(paint(cap, '#7c776d'));
		} else {
			for (let j = 0; j < 4; j++) {
				const a = (j / 4) * Math.PI * 2 + 0.6;
				const g = stone(1.2 * big, 1 * big, 1.2 * big, Math.cos(a) * cw * 0.3, 0.45 * big, Math.sin(a) * cd * 0.3, i * 4 + j);
				g.rotateY(ry);
				g.translate(x, 0, z);
				parts.push(paint(g, '#8d877b'));
			}
			const cap = stone(cw * 0.9, 1.8 * big, cd * 0.9, 0, 1.7 * big, 0, i + 77);
			cap.rotateY(ry);
			cap.translate(x, 0, z);
			parts.push(paint(cap, '#7c776d'));
		}
	}
	/* the ground they stand on, cleared grass */
	const lawn = new THREE.CylinderGeometry(s.spread * 0.62, s.spread * 0.66, 0.4, 24);
	lawn.scale(1, 1, s.style === 'board' ? 0.45 : 1);
	lawn.translate(0, 0.2, 0);
	parts.push(paint(lawn, '#7d9654'));
	return parts;
}

function searock(s: Extract<TombShape, { kind: 'searock' }>): THREE.BufferGeometry[] {
	const parts: THREE.BufferGeometry[] = [];
	const R = s.d / 2;
	/* a ring of jagged rocks, broken by four channels in a cross */
	for (let i = 0; i < 20; i++) {
		const a = (i / 20) * Math.PI * 2;
		const nearChannel = Math.min(...[0, 1, 2, 3].map((q) => Math.abs(((a - (q * Math.PI) / 2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI)));
		if (nearChannel > Math.PI - 0.22) continue;
		const r = R * (0.74 + ((i * 37) % 10) / 50);
		const hh = 2.4 + ((i * 53) % 5) * 0.6;
		parts.push(paint(stone(7.5, hh, 6.5, Math.cos(a) * r, hh * 0.3, Math.sin(a) * r, i + 101), i % 3 ? '#6f6b64' : '#7e7a72'));
	}
	/* the pool in the middle, and the great slab lying under its water */
	parts.push(paint(box(R * 0.5, 0.6, R * 0.32, 0, 0.1, 0, 0.1), '#4d4a44'));
	const pool = new THREE.CylinderGeometry(R * 0.62, R * 0.62, 0.4, 20);
	pool.translate(0, 0.5, 0);
	parts.push(paint(pool, '#4f8aa0'));
	/* the white water breaking round it */
	const surf = new THREE.TorusGeometry(R * 1.0, 0.6, 3, 40);
	surf.rotateX(Math.PI / 2);
	surf.translate(0, 0.4, 0);
	parts.push(paint(surf, '#d8e4e6'));
	return parts;
}

/** The tomb's own size in metres: what the sign's scale is measured by (its outliers stand outside it). */
export function footprint(s: TombShape): number {
	switch (s.kind) {
		case 'stepped':
			return s.side * 1.15;
		case 'square':
			return s.side * (s.kerb ? 1.12 : 1);
		case 'round': {
			let m = 0;
			for (const [x, z, d] of s.mounds) m = Math.max(m, Math.abs(x) + d / 2, Math.abs(z) + d / 2);
			return Math.max(m * 2, s.wall ?? 0);
		}
		case 'gourd':
			return s.length;
		case 'keyhole':
			return s.length * (1 + s.moats * 0.18);
		case 'dolmen':
			return s.spread * 1.2;
		case 'searock':
			return s.d * 1.1;
	}
}

/** One merged, vertex-coloured mesh for a tomb, in metres, its foot at y = 0. */
export function buildTomb(t: Tomb): THREE.BufferGeometry {
	const s = t.shape;
	const parts =
		s.kind === 'stepped'
			? stepped(s)
			: s.kind === 'square'
				? square(s)
				: s.kind === 'round'
					? round(s)
					: s.kind === 'gourd'
						? gourd(s)
						: s.kind === 'keyhole'
							? keyhole(s)
							: s.kind === 'dolmen'
								? dolmens(s)
								: searock(s);
	const g = mergeGeometries(parts)!;
	parts.forEach((p) => p.dispose());
	return g;
}
