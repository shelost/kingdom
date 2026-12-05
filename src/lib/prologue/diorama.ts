/**
 * The prologue as a row of paper dioramas in real space. Every set is cut paper:
 * torn sheets with thickness standing one behind another, flat cut-outs from the
 * shadow-box kit propped up among them, and folded-paper dolls for the people.
 * One key light casts real shadows; the camera flies from set to set through fog.
 */
import * as THREE from 'three';
import { chariot, flames, smoke, tiger } from '$lib/film/paper/actors';
import { birch, hall, pine, town } from '$lib/film/paper/kit';
import { texture } from './art';
import { COAST, EMOTIONS, OLD_CAPITAL, PAEKTU, REALMS, lerp, ramp, type Emotion, type RealmId, type Timeline } from './script';
import { createGlRenderer, releaseGlRenderer, SCENE_SHADOWS } from '$lib/three/renderer';

type Pt = [number, number];
type V = [number, number, number];
type Shot = { set: string; from: V; to: V; look: V; lookTo?: V; fov?: number };
type Tick = { t: number; k: number; local: number; id: string; prog: (id: string) => number };
type SetDef = { group: THREE.Group; sky: string; fog: number; key: string; power: number; fill: number; update?: (c: Tick) => void };

const GAP = 110;
const TRANS = 1.5;

function rng(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let x = Math.imul(a ^ (a >>> 15), 1 | a);
		x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
		return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
	};
}

/* ── paper ──────────────────────────────────────────────────────── */

let bump: THREE.CanvasTexture | null = null;
function fibre(): THREE.CanvasTexture {
	if (bump) return bump;
	const c = document.createElement('canvas');
	c.width = c.height = 256;
	const g = c.getContext('2d')!;
	g.fillStyle = '#808080';
	g.fillRect(0, 0, 256, 256);
	const r = rng(7);
	for (let i = 0; i < 5000; i++) {
		const v = 110 + r() * 40;
		g.fillStyle = `rgb(${v},${v},${v})`;
		g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
	}
	g.lineWidth = 1;
	for (let i = 0; i < 500; i++) {
		const x = r() * 256;
		const y = r() * 256;
		const a = r() * 6.3;
		const v = r() < 0.5 ? 70 : 190;
		g.strokeStyle = `rgba(${v},${v},${v},0.5)`;
		g.beginPath();
		g.moveTo(x, y);
		g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
		g.stroke();
	}
	bump = new THREE.CanvasTexture(c);
	bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
	bump.repeat.set(0.25, 0.25);
	return bump;
}

const mats = new Map<string, THREE.MeshStandardMaterial>();
function paper(color: string, flat = false): THREE.MeshStandardMaterial {
	const key = `${color}:${flat}`;
	let m = mats.get(key);
	if (!m) {
		m = new THREE.MeshStandardMaterial({ color, roughness: 0.96, metalness: 0, bumpMap: fibre(), bumpScale: 0.9, flatShading: flat, side: THREE.DoubleSide });
		mats.set(key, m);
	}
	return m;
}

function tint(hex: string, k: number): string {
	return `#${new THREE.Color(hex).lerp(new THREE.Color('#fff6e4'), k).getHexString()}`;
}

/** A sheet of paper with thickness, cut to `pts`; its torn edge shows a paler core. */
function sheet(pts: Pt[], color: string, z: number, thick = 0.4): THREE.Mesh {
	const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
	const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
	const mesh = new THREE.Mesh(geo, [paper(color), paper(tint(color, 0.45))]);
	mesh.position.z = z;
	mesh.castShadow = mesh.receiveShadow = true;
	return mesh;
}

function ridge(seed: number, w: number, y: number, amp: number, freq = 1, floor = -8): Pt[] {
	const r = rng(seed);
	const ph = [r() * 6, r() * 6, r() * 6];
	const pts: Pt[] = [];
	for (let x = -w / 2; x <= w / 2; x += 0.7) {
		const n = Math.sin(x * 0.11 * freq + ph[0]) * 0.6 + Math.sin(x * 0.27 * freq + ph[1]) * 0.3 + Math.sin(x * 0.63 * freq + ph[2]) * 0.1;
		pts.push([x, y + n * amp + (r() - 0.5) * 0.16]);
	}
	pts.push([w / 2, floor], [-w / 2, floor]);
	return pts;
}

function mount(seed: number, list: { x: number; h: number; w: number }[], base: number, w = 80, floor = -8): Pt[] {
	const r = rng(seed);
	const pts: Pt[] = [];
	for (let x = -w / 2; x <= w / 2; x += 0.6) {
		let y = 0;
		for (const p of list) y = Math.max(y, p.h * Math.max(0, 1 - Math.abs(x - p.x) / p.w) ** 1.25);
		pts.push([x, base + y + (r() - 0.5) * 0.3 + Math.sin(x * 0.5) * 0.25]);
	}
	pts.push([w / 2, floor], [-w / 2, floor]);
	return pts;
}

function bank(seed: number, w: number, y: number, puff: number): Pt[] {
	const r = rng(seed);
	const pts: Pt[] = [[-w / 2, y - 6]];
	let x = -w / 2;
	while (x < w / 2) {
		const rad = puff * (0.6 + r() * 0.8);
		for (let a = Math.PI; a >= 0; a -= 0.35) pts.push([x + rad + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.8]);
		x += rad * 1.7;
	}
	pts.push([w / 2, y - 6]);
	return pts;
}

type Draw = (g: CanvasRenderingContext2D, t: number, k: number) => void;

/** A flat cut-out standing on its foot, drawn with the 2D kit; `live` ones are redrawn each frame. */
function card(pw: number, ph: number, tall: number, draw: Draw, live = false): THREE.Mesh {
	const c = document.createElement('canvas');
	c.width = pw;
	c.height = ph;
	const g = c.getContext('2d')!;
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	const geo = new THREE.PlaneGeometry((tall * pw) / ph, tall);
	geo.translate(0, tall / 2, 0);
	const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 }));
	mesh.castShadow = mesh.receiveShadow = true;
	mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
	const paint = (t: number, k: number) => {
		g.clearRect(0, 0, pw, ph);
		draw(g, t, k);
		tex.needsUpdate = true;
	};
	paint(0, 0);
	if (live) mesh.userData.paint = paint;
	return mesh;
}

function glow(r: number, color: string, power = 1): THREE.Mesh {
	const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), fog: false }));
	return m;
}

/** Specks that fall (or rise, with a negative speed) through a box, each a pure function of time. */
function flurry(n: number, color: string, size: number, box: V, seed: number, speed: number, sway = 1) {
	const r = rng(seed);
	const base = new Float32Array(n * 4);
	for (let i = 0; i < n; i++) base.set([(r() - 0.5) * box[0], r() * box[1], (r() - 0.5) * box[2], r() * 6.3], i * 4);
	const pos = new Float32Array(n * 3);
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	const points = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false }));
	points.frustumCulled = false;
	const update = (t: number) => {
		for (let i = 0; i < n; i++) {
			const ph = base[i * 4 + 3];
			const y = (((base[i * 4 + 1] - t * speed * (0.7 + (ph % 1) * 0.6)) % box[1]) + box[1]) % box[1];
			pos[i * 3] = base[i * 4] + Math.sin(t * 0.8 + ph) * sway;
			pos[i * 3 + 1] = y;
			pos[i * 3 + 2] = base[i * 4 + 2] + Math.cos(t * 0.6 + ph * 2) * sway * 0.6;
		}
		geo.attributes.position.needsUpdate = true;
	};
	update(0);
	return { points, update };
}

/* ── dolls ──────────────────────────────────────────────────────── */

type Look = {
	robe: string;
	trim?: string;
	sleeves?: string;
	hair?: 'knot' | 'updo' | 'loose' | 'helm' | 'child';
	crown?: 'silla' | 'baekje' | 'feather';
	beard?: boolean;
	skirt?: boolean;
	swords?: number;
	sword?: boolean;
	torch?: boolean;
	cup?: boolean;
	beads?: boolean;
};

const GOLD = new THREE.MeshStandardMaterial({ color: '#f0c860', roughness: 0.38, metalness: 0.35, emissive: '#5a3c08', emissiveIntensity: 0.6, side: THREE.DoubleSide });
const STEEL = new THREE.MeshStandardMaterial({ color: '#c9ced6', roughness: 0.35, metalness: 0.5, emissive: '#20242a' });
const SKIN = '#f1dcc2';
const INK = '#15110f';

function part(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
	const m = new THREE.Mesh(geo, mat);
	m.position.set(x, y, z);
	m.castShadow = true;
	m.receiveShadow = true;
	return m;
}

/** The 出-shaped upright of a Silla crown, in flat sheet gold: a stem and three tiers of branches that turn up. */
function upright(h: number): THREE.Group {
	const g = new THREE.Group();
	const w = h * 0.09;
	const d = h * 0.014;
	g.add(part(new THREE.BoxGeometry(w, h, d), GOLD, 0, h / 2, 0));
	for (const tier of [0.3, 0.55, 0.8]) {
		g.add(part(new THREE.BoxGeometry(h * 0.5, w * 0.8, d), GOLD, 0, h * tier, 0));
		for (const side of [-1, 1]) g.add(part(new THREE.BoxGeometry(w * 0.8, h * 0.16, d), GOLD, side * h * 0.25, h * tier + h * 0.08, 0));
	}
	return g;
}

function sillaCrown(r: number, h: number): THREE.Group {
	const g = new THREE.Group();
	g.add(part(new THREE.CylinderGeometry(r, r, h * 0.16, 28, 1, true), GOLD));
	const jade = new THREE.MeshStandardMaterial({ color: '#7fc79a', roughness: 0.3, emissive: '#1c4a30', emissiveIntensity: 0.5 });
	for (const a of [0, 1.75, -1.75]) {
		const up = upright(h);
		up.position.y = h * 0.06;
		for (const [x, y] of [[0, 0.45], [-0.25, 0.5], [0.25, 0.5], [-0.25, 0.75], [0.25, 0.75], [0, 1.04]] as Pt[]) {
			const bead = part(new THREE.SphereGeometry(h * 0.035, 8, 6), jade, x * h, y * h, h * 0.04);
			bead.scale.set(0.7, 1.3, 0.7);
			up.add(bead);
		}
		const hold = new THREE.Group();
		hold.add(up);
		hold.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
		hold.rotation.y = a;
		g.add(hold);
	}
	return g;
}

/** A folded-paper figure about 5.2 tall: a faceted cone of robe, sleeves that swing from the shoulder, a head with a face. */
function doll(look: Look, s = 1): THREE.Group {
	const g = new THREE.Group();
	const robe = paper(look.robe, true);
	const trim = paper(look.trim ?? tint(look.robe, 0.5), true);
	const dark = paper(INK, true);
	g.add(part(new THREE.ConeGeometry(look.skirt ? 1.75 : 1.3, 3.5, 9, 1, true), robe, 0, 1.75, 0));
	g.add(part(new THREE.CylinderGeometry(0.5, 0.82, 1.5, 9), robe, 0, 3.15, 0));
	g.add(part(new THREE.CylinderGeometry(0.84, 0.86, 0.26, 9), trim, 0, 2.62, 0));
	g.add(part(new THREE.ConeGeometry(0.56, 0.5, 9, 1, true), trim, 0, 3.92, 0));
	const arms: THREE.Group[] = [];
	for (const side of [-1, 1]) {
		const arm = new THREE.Group();
		const sleeve = part(new THREE.ConeGeometry(0.46, 1.9, 7, 1, true), paper(look.sleeves ?? look.robe, true), 0, -0.95, 0);
		sleeve.rotation.x = Math.PI;
		arm.add(sleeve, part(new THREE.SphereGeometry(0.17, 8, 6), paper(SKIN), 0, -1.95, 0));
		arm.position.set(side * 0.62, 3.75, 0);
		arm.rotation.z = side * 0.32;
		arms.push(arm);
		g.add(arm);
	}
	const head = new THREE.Group();
	head.position.y = 4.55;
	head.add(part(new THREE.IcosahedronGeometry(0.62, 2), paper(SKIN)));
	for (const side of [-1, 1]) head.add(part(new THREE.SphereGeometry(0.065, 8, 6), dark, side * 0.22, 0.04, 0.56));
	const hair = look.hair ?? 'knot';
	if (hair === 'helm') {
		head.add(part(new THREE.SphereGeometry(0.7, 12, 8, 0, 6.3, 0, 1.5), STEEL, 0, 0.06, 0));
		head.add(part(new THREE.ConeGeometry(0.1, 0.7, 6), paper(look.trim ?? '#c8302c', true), 0, 1, 0));
		head.add(part(new THREE.CylinderGeometry(0.72, 0.8, 0.5, 12, 1, true), STEEL, 0, -0.2, -0.12));
	} else {
		head.add(part(new THREE.SphereGeometry(0.67, 12, 8, 0, 6.3, 0, hair === 'loose' ? 1.75 : 1.45), dark, 0, 0.03, -0.05));
		if (hair === 'knot') head.add(part(new THREE.CylinderGeometry(0.16, 0.2, 0.42, 8), dark, 0, 0.78, -0.05));
		if (hair === 'updo') head.add(part(new THREE.SphereGeometry(0.42, 10, 8), dark, 0, 0.62, -0.25));
		if (hair === 'loose') head.add(part(new THREE.ConeGeometry(0.62, 1.5, 9, 1, true), dark, 0, -0.55, -0.2));
	}
	if (look.beard) {
		const beard = part(new THREE.SphereGeometry(0.5, 10, 8, 0, 6.3, 1.7, 1.2), dark, 0, -0.08, 0.16);
		head.add(beard);
	}
	if (look.crown === 'silla') {
		const c = sillaCrown(0.62, 1.15);
		c.position.y = 0.36;
		head.add(c);
	} else if (look.crown === 'baekje') {
		head.add(part(new THREE.CylinderGeometry(0.5, 0.6, 0.5, 10, 1, true), dark, 0, 0.6, 0));
		for (const side of [-1, 1]) {
			const flame = part(new THREE.ConeGeometry(0.2, 0.9, 4), GOLD, side * 0.5, 0.95, 0);
			flame.rotation.z = -side * 0.5;
			flame.scale.z = 0.15;
			head.add(flame);
		}
	} else if (look.crown === 'feather') {
		for (const side of [-1, 1]) {
			const f = part(new THREE.ConeGeometry(0.07, 1.1, 4), paper('#f4efe2', true), side * 0.3, 1.15, 0);
			f.rotation.z = -side * 0.35;
			head.add(f);
		}
	}
	g.add(head);
	if (look.swords) {
		for (let i = 0; i < look.swords; i++) {
			const a = (i - (look.swords - 1) / 2) * 0.42;
			const blade = part(new THREE.BoxGeometry(0.12, 3.4, 0.04), STEEL, Math.sin(a) * 1.5, 3.6 + Math.cos(a) * 1.2, -0.7);
			blade.rotation.z = -a;
			g.add(blade, part(new THREE.TorusGeometry(0.16, 0.05, 6, 12), GOLD, Math.sin(a) * 3.3, 3.6 + Math.cos(a) * 3, -0.7));
		}
	}
	if (look.sword) {
		const blade = part(new THREE.BoxGeometry(0.1, 2.6, 0.04), STEEL, 0, -3.1, 0.1);
		arms[1].add(blade, part(new THREE.BoxGeometry(0.5, 0.08, 0.1), GOLD, 0, -1.9, 0.1));
	}
	if (look.torch) {
		arms[1].add(part(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6), paper('#3a2516'), 0, -2.3, 0));
		const fire = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 6), new THREE.MeshBasicMaterial({ color: '#ffb23c' }));
		fire.position.y = -3.3;
		fire.rotation.x = Math.PI;
		fire.userData.fire = true;
		const lamp = new THREE.PointLight('#ff9a3a', 30, 18, 1.6);
		lamp.position.y = -3.3;
		arms[1].add(fire, lamp);
		arms[1].rotation.z = 2.5;
	}
	if (look.cup) {
		arms[1].add(part(new THREE.CylinderGeometry(0.22, 0.1, 0.3, 10), GOLD, 0, -2.15, 0));
		arms[1].rotation.z = 2.3;
	}
	if (look.beads) {
		const beads = part(new THREE.TorusGeometry(0.34, 0.07, 6, 18), paper('#e0c060'), 0, -2.2, 0);
		beads.rotation.x = 1.3;
		arms[0].add(beads);
	}
	g.scale.setScalar(s);
	g.userData = { arms, head, phase: Math.random() * 6 };
	return g;
}

/** Breathing, a slow turn of the head, sleeves that move with it. */
function breathe(d: THREE.Object3D, t: number, lift = 0): void {
	const { arms, head, phase } = d.userData as { arms: THREE.Group[]; head: THREE.Group; phase: number };
	head.rotation.y = Math.sin(t * 0.5 + phase) * 0.22;
	head.rotation.x = Math.sin(t * 0.7 + phase) * 0.04;
	d.scale.y = d.scale.x * (1 + Math.sin(t * 1.5 + phase) * 0.012);
	arms.forEach((arm, i) => {
		const side = i ? 1 : -1;
		arm.rotation.x = Math.sin(t * 0.9 + phase + i) * 0.07;
		if (lift) arm.rotation.z = side * (0.32 + lift * 2.3);
	});
}

const CAST: Record<string, Look> = {
	sunduk: { robe: '#b3202a', trim: '#2e5fb5', skirt: true, hair: 'updo', crown: 'silla' },
	yushin: { robe: '#2a5fb8', trim: '#6d3f8f', hair: 'knot', beard: true, sword: true },
	chunchu: { robe: '#d8258c', trim: '#2a2a30', hair: 'loose', crown: 'feather' },
	gumil: { robe: '#6b5d4c', sleeves: '#d9b13a', trim: '#3a3026', hair: 'knot', torch: true },
	euija: { robe: '#a8261c', trim: '#e0b040', hair: 'knot', crown: 'baekje', cup: true, beard: true },
	gyebek: { robe: '#2b2b33', trim: '#c9a227', hair: 'helm', sword: true, beard: true },
	gesomun: { robe: '#17130f', trim: '#c30000', hair: 'knot', beard: true, swords: 5 },
	bidam: { robe: '#efe9dc', trim: '#6d3fb0', sleeves: '#6d3fb0', hair: 'knot', beads: true, sword: true }
};
const SEVEN = ['sunduk', 'chunchu', 'gumil', 'euija', 'gyebek', 'gesomun', 'bidam'];

const WALK_GEO = new THREE.ConeGeometry(0.42, 1.25, 6, 1, true);
const HEAD_GEO = new THREE.SphereGeometry(0.22, 8, 6);
/** One of a crowd: a cone and a head. */
function walker(color: string, pack = false): THREE.Group {
	const g = new THREE.Group();
	g.add(part(WALK_GEO, paper(color, true), 0, 0.62, 0), part(HEAD_GEO, paper(SKIN), 0, 1.4, 0), part(new THREE.SphereGeometry(0.2, 6, 4, 0, 6.3, 0, 1.6), paper(INK), 0, 1.45, 0));
	if (pack) g.add(part(new THREE.BoxGeometry(0.42, 0.42, 0.3), paper('#8a6a48', true), 0, 0.95, -0.36));
	return g;
}

/* ── the sets ───────────────────────────────────────────────────── */

function backdrop(top: string, bottom: string, w = 190, h = 90, z = -26): THREE.Mesh {
	const c = document.createElement('canvas');
	c.width = 4;
	c.height = 256;
	const g = c.getContext('2d')!;
	const grad = g.createLinearGradient(0, 0, 0, 256);
	grad.addColorStop(0, top);
	grad.addColorStop(1, bottom);
	g.fillStyle = grad;
	g.fillRect(0, 0, 4, 256);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
	m.position.set(0, h / 2 - 14, z);
	return m;
}

function tigers(): SetDef {
	const g = new THREE.Group();
	g.add(backdrop('#070b1c', '#27345e'));
	const moon = glow(7.5, '#fff0c8', 1.25);
	moon.position.set(7, 17, -20);
	g.add(moon);
	const lamp = new THREE.PointLight('#ffe6b0', 500, 90, 1.4);
	lamp.position.set(7, 17, -8);
	g.add(lamp);
	g.add(sheet(mount(11, [{ x: -22, h: 15, w: 14 }, { x: 22, h: 19, w: 16 }, { x: 2, h: 8, w: 20 }], 0), '#2b3760', -14));
	g.add(sheet(ridge(12, 90, 5, 3.4), '#1d2746', -8));
	g.add(sheet([[-11, -8], [-10, 3], [-8, 6.5], [-5, 7.8], [0, 8.2], [6, 8], [9.5, 8.6], [11, 7.2], [10, 4], [12, -8]], '#111830', 0, 1.2));
	g.add(sheet(ridge(14, 90, 1.5, 1.6, 1.4), '#0a0f20', 6));
	const cat = card(700, 760, 13.4, (c, t) => {
		const bowl = tiger(c, 330, 700, 1.3, t, { coat: '#b8672a', stripe: '#120c08', eye: '#f2d27a', grain: null });
		smoke(c, bowl[0], bowl[1], t, '#dfe3ec', 330);
	}, true);
	cat.position.set(0.5, 7.3, 0.8);
	g.add(cat);
	const tree = card(420, 620, 13, (c) => {
		c.fillStyle = '#0c1226';
		c.beginPath();
		pine(c, 220, 610, 560, 33, -0.25);
		c.fill();
	});
	tree.position.set(-8.5, 5.5, -0.6);
	g.add(tree);
	const stars = flurry(160, '#fff6dc', 0.3, [120, 44, 2], 5, 0, 0.05);
	stars.points.position.set(0, 4, -24);
	g.add(stars.points);
	return { group: g, sky: '#0b1126', fog: 0.012, key: '#bcd0ff', power: 1.5, fill: 0.5, update: ({ t }) => cat.userData.paint(t, 0) };
}

function heaven(): SetDef {
	const g = new THREE.Group();
	g.add(backdrop('#5fa0e0', '#ffe6b4'));
	const sun = glow(9, '#fffbe6', 1.6);
	sun.position.set(-4, 30, -22);
	g.add(sun);
	const clouds: { m: THREE.Mesh; side: number; y: number }[] = [];
	const tones = ['#ffffff', '#fdf1dc', '#ffffff', '#f9e3c2', '#ffffff', '#f6d6ac'];
	for (let i = 0; i < 6; i++) {
		const side = i % 2 ? 1 : -1;
		const y = 26 - i * 3.6;
		const m = sheet(bank(40 + i, 70, 0, 2.6 + (i % 3)), tones[i], -12 + i * 4.2, 0.5);
		m.position.x = side * 16;
		m.position.y = y;
		clouds.push({ m, side, y });
		g.add(m);
	}
	g.add(sheet(mount(51, [{ x: 0, h: 13, w: 13 }, { x: -24, h: 6, w: 12 }, { x: 25, h: 7, w: 12 }], -5), '#f4f6fb', -2, 0.8));
	g.add(sheet(mount(52, [{ x: -12, h: 6, w: 12 }, { x: 14, h: 7, w: 13 }], -5), '#dfe6f2', 4, 0.6));
	const car = card(520, 420, 7.5, (c, t) => chariot(c, 260, 250, 1.05, t, ['#3e79e4', '#c8302c', '#e8c34a', '#f4efe2', '#2a2a2e']), true);
	g.add(car);
	const rider = doll({ robe: '#f6f1e4', trim: '#e0b040', hair: 'knot' }, 0.62);
	g.add(rider);
	const shaft = new THREE.Mesh(
		new THREE.CylinderGeometry(1.2, 7, 46, 24, 1, true),
		new THREE.MeshBasicMaterial({ color: '#fff3c0', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
	);
	shaft.position.set(3, 27, 1);
	shaft.rotation.z = -0.2;
	g.add(shaft);
	const motes = flurry(140, '#fff2b8', 0.22, [50, 40, 26], 9, 0.8, 1.2);
	g.add(motes.points);
	return {
		group: g,
		sky: '#bcd6ee',
		fog: 0.006,
		key: '#fff1cf',
		power: 2.6,
		fill: 1.3,
		update: ({ t, k }) => {
			const fall = ramp(k, 0.05, 0.95);
			const x = lerp(9, 0.2, fall) + Math.sin(t * 0.9) * 0.4;
			const y = lerp(34, 9.2, fall);
			car.position.set(x, y - 2.2, 1.2);
			car.rotation.z = -0.12 * (1 - fall) + Math.sin(t * 1.3) * 0.02;
			rider.position.set(x + 0.2, y - 0.4, 1.5);
			breathe(rider, t);
			car.userData.paint(t, k);
			for (const c of clouds) c.m.position.x = c.side * (16 + ramp(k, 0, 0.8) * 22) + Math.sin(t * 0.2 + c.y) * 0.8;
			motes.update(t);
		}
	};
}

function love(): SetDef {
	const g = new THREE.Group();
	g.add(backdrop('#3a2a52', '#f0a47c'));
	const moon = glow(6, '#ffe2b0', 1.3);
	moon.position.set(-9, 15, -20);
	g.add(moon);
	g.add(sheet(mount(61, [{ x: -20, h: 9, w: 16 }, { x: 18, h: 12, w: 18 }], 1), '#7b5a86', -12));
	g.add(sheet(ridge(62, 90, 2.4, 1.6), '#59406c', -5));
	g.add(sheet(ridge(63, 90, 0.2, 0.7, 0.6), '#3b2a4f', 0, 3));
	g.add(sheet(ridge(64, 90, -1.2, 0.9, 1.3), '#22172f', 7));
	const tree = card(560, 760, 17, (c) => {
		c.fillStyle = '#f6efe2';
		c.beginPath();
		birch(c, 280, 750, 700, 81);
		c.fill();
	});
	tree.position.set(1, 0.2, -1.5);
	g.add(tree);
	const man = doll({ robe: '#f6f1e4', trim: '#e0b040', hair: 'knot' });
	const woman = doll({ robe: '#c94f4a', trim: '#f0d9a0', skirt: true, hair: 'updo' });
	const child = doll({ robe: '#e8c34a', trim: '#c8302c', hair: 'child' }, 0.5);
	g.add(man, woman, child);
	const petals = flurry(180, '#ffe3d0', 0.3, [46, 22, 16], 13, 1.4, 1.6);
	g.add(petals.points);
	return {
		group: g,
		sky: '#a86f78',
		fog: 0.011,
		key: '#ffd3a6',
		power: 2.2,
		fill: 0.8,
		update: ({ t, k }) => {
			const near = ramp(k, 0, 0.5);
			man.position.set(lerp(-10, -1.5, near), 0.3 + Math.abs(Math.sin(t * 5)) * 0.12 * (1 - near), 1.6);
			woman.position.set(lerp(10, 1.5, near), 0.3 + Math.abs(Math.sin(t * 5 + 1)) * 0.12 * (1 - near), 1.6);
			man.rotation.y = 1.1;
			woman.rotation.y = -1.1;
			breathe(man, t);
			breathe(woman, t);
			const born = ramp(k, 0.58, 0.8);
			child.visible = born > 0.01;
			child.scale.setScalar(0.5 * born);
			child.position.set(0, 0.3, 2.6);
			if (child.visible) breathe(child, t, ramp(k, 0.8, 0.95) * 0.9);
			petals.update(t);
		}
	};
}

function wanggum(): SetDef {
	const g = new THREE.Group();
	g.add(backdrop('#f6b25c', '#fde8b4'));
	const sun = glow(8, '#fff6d8', 1.7);
	g.add(sun);
	g.add(sheet(mount(71, [{ x: -24, h: 12, w: 16 }, { x: 24, h: 13, w: 16 }], 0), '#c98b4e', -14));
	g.add(sheet(mount(72, [{ x: 0, h: 15, w: 11 }], 0), '#8f5a34', -5, 1.4));
	const tiers: { m: THREE.Group; x: number; z: number }[] = [];
	[4, 0.2, -3.2].forEach((y, row) => {
		g.add(sheet(ridge(73 + row, 90, y, 0.5, 0.5), ['#6b4129', '#4f2e1e', '#331c13'][row], 1 + row * 5, 4));
		for (let i = 0; i < 9 + row * 2; i++) {
			const x = (i - (8 + row * 2) / 2) * (3.4 - row * 0.3);
			if (Math.abs(x) < 2.6 && row === 0) continue;
			const w = walker(['#f4efe2', '#d9c6a0', '#b9c7d6'][(i + row) % 3]);
			w.position.set(x, y + 0.5, 3 + row * 5);
			w.scale.setScalar(1.25);
			tiers.push({ m: w, x, z: row });
			g.add(w);
		}
	});
	const king = doll({ robe: '#f6f1e4', trim: '#c8302c', hair: 'knot', crown: 'feather', beard: true }, 1.05);
	king.position.set(0, 14.6, -3.6);
	g.add(king);
	const flags = ['#2a2a2e', '#3e79e4', '#e8c34a', '#f4efe2', '#c8302c'].map((color, i) => {
		const pole = new THREE.Group();
		pole.add(part(new THREE.CylinderGeometry(0.07, 0.07, 9, 6), paper('#2a1a10'), 0, 4.5, 0));
		const cloth = part(new THREE.PlaneGeometry(2.6, 1.6, 6, 1), paper(color), 1.4, 8, 0);
		pole.add(cloth);
		pole.position.set((i - 2) * 6.5, i === 2 ? 5 : 3.6 - Math.abs(i - 2) * 0.6, -2 + Math.abs(i - 2) * 1.5);
		g.add(pole);
		return cloth;
	});
	return {
		group: g,
		sky: '#f3c98a',
		fog: 0.008,
		key: '#ffe0a8',
		power: 2.8,
		fill: 1.1,
		update: ({ t, k }) => {
			sun.position.set(0, lerp(6, 21, ramp(k, 0, 0.9)), -22);
			breathe(king, t, ramp(k, 0.3, 0.7));
			for (const w of tiers) w.m.rotation.x = (0.5 + 0.5 * Math.sin(t * 1.6 - w.z * 0.9 + Math.abs(w.x) * 0.15)) * 0.95 * ramp(k, 0.15, 0.4);
			flags.forEach((f, i) => (f.rotation.y = Math.sin(t * 2.2 + i) * 0.35));
		}
	};
}

function invasion(): SetDef {
	const g = new THREE.Group();
	g.add(backdrop('#1a0606', '#d2401e'));
	const fire = new THREE.PointLight('#ff6a2a', 900, 90, 1.5);
	fire.position.set(22, 9, -4);
	g.add(fire);
	g.add(sheet(mount(81, [{ x: -18, h: 14, w: 20 }, { x: 14, h: 8, w: 16 }], 0), '#5c1a12', -14));
	g.add(sheet(ridge(82, 100, 0, 0.9, 0.5), '#2a0d0a', 0, 6));
	g.add(sheet(ridge(83, 100, -1.6, 1.2, 1.3), '#120605', 9));
	const fort = card(700, 520, 14, (c, t) => {
		c.fillStyle = '#1a0907';
		c.beginPath();
		town(c, 60, 500, 580, 190, 91);
		hall(c, 350, 320, 260, 150, 2);
		c.fill();
		c.fillStyle = '#ff9a3a';
		flames(c, 120, 330, 460, 250, t, 17, 1);
	}, true);
	fort.position.set(24, 0, -5);
	g.add(fort);
	const army: THREE.Group[] = [];
	const spear = new THREE.CylinderGeometry(0.035, 0.035, 3.6, 5);
	for (let i = 0; i < 54; i++) {
		const s = walker(i % 9 === 0 ? '#5a1410' : '#1c1414');
		s.scale.setScalar(1.7);
		const pole = part(spear, paper('#0c0808'), 0.3, 1.4, 0);
		pole.rotation.z = -0.35;
		s.add(pole);
		if (i % 9 === 0) s.add(part(new THREE.PlaneGeometry(1.1, 0.7), paper('#d8281c'), 1.3, 2.9, 0));
		s.userData.slot = [-30 + (i % 18) * 2.3, Math.floor(i / 18) * 2.4 + 0.6];
		army.push(s);
		g.add(s);
	}
	const embers = flurry(260, '#ffae52', 0.24, [70, 26, 26], 21, -3.2, 1.4);
	g.add(embers.points);
	return {
		group: g,
		sky: '#5e1a10',
		fog: 0.012,
		key: '#ff9a6a',
		power: 1.9,
		fill: 0.35,
		update: ({ t, k }) => {
			for (const s of army) {
				const [x, z] = s.userData.slot as Pt;
				s.position.set(x + k * 16, 0.2 + Math.abs(Math.sin(t * 6 + x)) * 0.16, z);
				s.rotation.z = -0.1;
			}
			fire.intensity = 800 + Math.sin(t * 13) * 160 + Math.sin(t * 7.3) * 120;
			fort.userData.paint(t, k);
			embers.update(t);
		}
	};
}

function refugees(): SetDef {
	const g = new THREE.Group();
	g.add(backdrop('#1f2a44', '#8fa0bd'));
	const ground = new THREE.Mesh(new THREE.CircleGeometry(80, 64), paper('#e9eef6'));
	ground.rotation.x = -Math.PI / 2;
	ground.receiveShadow = true;
	g.add(ground);
	g.add(sheet(mount(101, [{ x: -26, h: 10, w: 18 }, { x: 22, h: 12, w: 20 }], 0), '#aab6cc', -22));
	const ruin = card(600, 420, 9, (c, t) => {
		c.fillStyle = '#2a2530';
		c.beginPath();
		town(c, 40, 410, 520, 150, 93);
		c.fill();
		c.fillStyle = '#ff8a3a';
		flames(c, 120, 280, 360, 200, t, 23, 1);
	}, true);
	ruin.position.set(0, 0, -6);
	g.add(ruin);
	const glowLamp = new THREE.PointLight('#ff7a3a', 300, 50, 1.6);
	glowLamp.position.set(0, 5, -3);
	g.add(glowLamp);
	const folk: { m: THREE.Group; a: number; d: number; sp: number }[] = [];
	const r = rng(31);
	const roads = [-2.7, -2.0, -0.5, 0.35, 1.2, 2.0, 2.7];
	for (let i = 0; i < 70; i++) {
		const m = walker(['#e8e2d0', '#8aa0b8', '#c9a46a', '#6f7a8e'][i % 4], i % 3 === 0);
		m.scale.setScalar(1.15);
		folk.push({ m, a: roads[i % roads.length] + (r() - 0.5) * 0.16, d: r(), sp: 0.8 + r() * 0.4 });
		g.add(m);
	}
	const snow = flurry(300, '#ffffff', 0.22, [80, 40, 60], 33, 2.4, 1.8);
	g.add(snow.points);
	return {
		group: g,
		sky: '#7c8aa8',
		fog: 0.008,
		key: '#dfe8ff',
		power: 2,
		fill: 1,
		update: ({ t, k }) => {
			for (const f of folk) {
				const d = 3 + ((f.d + k * 0.55 * f.sp) % 1) * 38;
				const x = Math.sin(f.a) * d;
				const z = Math.cos(f.a) * d * 0.8 - 2;
				f.m.position.set(x, Math.abs(Math.sin(t * 6 + d)) * 0.1, z);
				f.m.rotation.y = f.a;
				f.m.rotation.x = 0.16;
			}
			ruin.userData.paint(t, k);
			snow.update(t);
		}
	};
}

const MX = (x: number) => (x - 34) * 0.62;
const MZ = (y: number) => (y - 48) * 0.62;

function flat(pts: Pt[], color: string, y: number, thick: number): THREE.Mesh {
	const m = sheet(pts.map(([x, z]) => [MX(x), -MZ(z)] as Pt), color, 0, thick);
	m.rotation.x = -Math.PI / 2;
	m.position.set(0, y, 0);
	return m;
}

function peninsula(): SetDef {
	const g = new THREE.Group();
	const sea = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), paper('#16294a'));
	sea.rotation.x = -Math.PI / 2;
	sea.position.y = -0.4;
	sea.receiveShadow = true;
	g.add(sea);
	// the mainland beyond the northern rivers, and the islands to the east
	g.add(flat([[-40, -30], [100, -30], [100, 4], [58, 8], [54, 2], [46, 6], [38, 4], [30, 10], [20, 14], [12, 22], [2, 20], [-40, 30]], '#3a3f52', 0, 0.5));
	g.add(flat([[74, 78], [84, 70], [96, 58], [100, 66], [90, 82], [78, 90]], '#3a3f52', 0, 0.5));
	g.add(flat(COAST, '#e9dfc8', 0, 0.9));
	const realms = (Object.keys(REALMS) as RealmId[]).map((id) => {
		const R = REALMS[id];
		const block = flat(R.shape, R.color, 0.9, 1.1);
		g.add(block);
		const [cx, cz] = [MX(R.capital[0]), MZ(R.capital[1])];
		const palace = card(360, 260, 4.2, (c) => {
			c.fillStyle = '#1c1512';
			c.beginPath();
			hall(c, 180, 250, 250, 170, 2);
			c.fill();
		});
		palace.position.set(cx, 2, cz);
		g.add(palace);
		const founders: THREE.Group[] = [];
		const n = { goguryeo: 5, silla: 6, baekje: 10 }[id];
		for (let i = 0; i < n; i++) {
			const w = walker(i % 2 ? '#f4efe2' : tint(R.color, 0.55));
			founders.push(w);
			g.add(w);
		}
		const lamp = new THREE.PointLight(R.color, 0, 26, 1.6);
		lamp.position.set(cx, 6, cz + 2);
		g.add(lamp);
		return { id, block, palace, founders, lamp, cx, cz, n };
	});
	const r = rng(77);
	for (let i = 0; i < 30; i++) {
		const mx = 22 + r() * 32;
		const my = 6 + r() * 78;
		if (mx < 30 + (my > 50 ? 12 : 0) && my > 30) continue;
		const h = 1 + r() * 2.2;
		const peak = part(new THREE.ConeGeometry(0.8 + r(), h, 5), paper(my < 20 ? '#f4f6fb' : '#b9ae96', true), MX(mx), 2 + h / 2, MZ(my));
		peak.userData.base = 2 + h / 2;
		g.add(peak);
	}
	const white = part(new THREE.ConeGeometry(2, 4.2, 6), paper('#ffffff', true), MX(PAEKTU[0]), 4, MZ(PAEKTU[1]));
	g.add(white);
	const ruin = glow(1.3, '#ff7a3a', 1.4);
	ruin.rotation.x = -Math.PI / 2;
	ruin.position.set(MX(OLD_CAPITAL[0]), 2.06, MZ(OLD_CAPITAL[1]));
	g.add(ruin);
	return {
		group: g,
		sky: '#0d1830',
		fog: 0.0045,
		key: '#ffe9c4',
		power: 2.6,
		fill: 0.7,
		update: ({ t, prog, id }) => {
			for (const R of realms) {
				const p = prog(R.id);
				const up = ramp(p, 0.08, 0.4);
				R.block.scale.z = 0.02 + up * 0.98;
				R.palace.scale.setScalar(Math.max(0.001, ramp(p, 0.42, 0.7)));
				R.lamp.intensity = id === R.id ? 260 * up : id === 'century' ? 120 + Math.sin(t * 2 + R.cx) * 50 : 60 * up;
				R.founders.forEach((w, i) => {
					const a = (i / R.n) * 6.283 + t * 0.25;
					const d = lerp(7, 2.4, ramp(p, 0.2, 0.75));
					w.visible = p > 0.12;
					w.position.set(R.cx + Math.cos(a) * d, 2 + Math.abs(Math.sin(t * 5 + i)) * 0.12, R.cz + Math.sin(a) * d * 0.8);
				});
			}
			ruin.scale.setScalar(1 + Math.sin(t * 5) * 0.2);
		}
	};
}

function generation(): SetDef {
	const g = new THREE.Group();
	g.add(backdrop('#04060f', '#232c4a'));
	const star = glow(4.2, '#fff4cc', 1.8);
	g.add(star);
	const lamp = new THREE.PointLight('#ffe6a0', 700, 100, 1.4);
	g.add(lamp);
	g.add(sheet(mount(111, [{ x: -24, h: 8, w: 18 }, { x: 24, h: 9, w: 18 }], 1), '#2c3550', -14));
	g.add(sheet(ridge(112, 100, 2.2, 0.8, 0.5), '#131a2e', -1, 5));
	g.add(sheet(ridge(113, 100, -0.6, 1.1, 1.2), '#070a14', 8));
	const seven = SEVEN.map((id, i) => {
		const d = doll(CAST[id], 0.95);
		d.rotation.y = (3 - i) * -0.12;
		g.add(d);
		return d;
	});
	const stars = flurry(220, '#fff6dc', 0.28, [140, 50, 2], 15, 0, 0.04);
	stars.points.position.set(0, 2, -24);
	g.add(stars.points);
	return {
		group: g,
		sky: '#0a1022',
		fog: 0.011,
		key: '#aebfe8',
		power: 1.3,
		fill: 0.45,
		update: ({ t, prog }) => {
			const p = prog('generation');
			const y = lerp(4, 17, ramp(p, 0, 1));
			star.position.set(0, y, -18);
			lamp.position.set(0, y, -9);
			seven.forEach((d, i) => {
				const up = ramp(p, 0.04 + i * 0.09, 0.26 + i * 0.09);
				d.position.set((i - 3) * 3.5, 2.5 - (1 - up) * 6.5, 1.6);
				breathe(d, t);
			});
		}
	};
}

function feeling(e: Emotion): SetDef {
	const g = new THREE.Group();
	g.add(backdrop('#050506', `#${new THREE.Color(e.color).multiplyScalar(0.28).getHexString()}`));
	const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), paper('#1c1613'));
	floor.rotation.x = -Math.PI / 2;
	floor.receiveShadow = true;
	g.add(floor);
	const loader = new THREE.TextureLoader();
	const wood = paper('#1a100a');
	e.stills.slice(0, 4).forEach((id, j) => {
		const tex = loader.load(texture(id));
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.anisotropy = 8;
		const fold = new THREE.Group();
		const frame = part(new THREE.BoxGeometry(9.9, 5.6, 0.18), wood, 0, 0, -0.12);
		const leaf = new THREE.Mesh(
			new THREE.PlaneGeometry(9.4, 5.1),
			new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.8 })
		);
		leaf.receiveShadow = true;
		fold.add(frame, leaf);
		for (const side of [-1, 1]) fold.add(part(new THREE.BoxGeometry(0.24, 1.6, 0.2), wood, side * 4.2, -3.5, -0.1));
		fold.position.set((j - 1.5) * 9.7, 6.6, -5.5 + (j % 2 ? 1 : 0));
		fold.rotation.y = (j % 2 ? -1 : 1) * 0.22;
		g.add(fold);
	});
	const lead = doll(CAST[e.person], 1.1);
	lead.position.set(-1.6, 0, 0.4);
	lead.rotation.y = 0.25;
	g.add(lead);
	let second: THREE.Group | null = null;
	if (e.id === 'love') {
		second = doll(CAST.yushin, 1.18);
		second.position.set(2.4, 0, -0.8);
		second.rotation.y = 2.4;
		lead.rotation.y = -0.5;
		g.add(second);
	}
	const lamp = new THREE.PointLight(e.color, 420, 46, 1.5);
	lamp.position.set(-5, 8, 7);
	g.add(lamp);
	const fx = {
		love: flurry(160, '#ffc2cc', 0.26, [40, 18, 20], 41, 1.3, 1.6),
		revenge: flurry(180, '#ff7a32', 0.2, [40, 18, 20], 42, -2.4, 1.2),
		betrayal: flurry(220, '#ffb24a', 0.22, [40, 18, 20], 43, -3.4, 1.5),
		greed: flurry(160, '#ffd98a', 0.2, [40, 18, 20], 44, -0.5, 0.8),
		loyalty: flurry(320, '#c8d6e6', 0.12, [40, 18, 20], 45, 16, 0.1),
		pride: flurry(240, '#ffffff', 0.2, [40, 18, 20], 46, 2.2, 1.8),
		rage: flurry(240, '#d7b8ff', 0.2, [40, 18, 20], 47, -4.5, 2.2)
	}[e.id];
	g.add(fx.points);
	return {
		group: g,
		sky: '#060506',
		fog: 0.013,
		key: tint(e.color, 0.72),
		power: 2.1,
		fill: 0.3,
		update: ({ t, k }) => {
			breathe(lead, t, e.id === 'greed' || e.id === 'betrayal' ? 0 : ramp(k, 0.3, 0.5) * (e.id === 'rage' || e.id === 'pride' ? 0.8 : 0.12));
			if (second) breathe(second, t);
			lamp.intensity = 420 + (e.id === 'betrayal' || e.id === 'rage' ? Math.sin(t * 11) * 120 : Math.sin(t * 1.2) * 40);
			fx.update(t);
			lead.traverse((o) => {
				if (o.userData.fire) o.scale.set(1 + Math.sin(t * 17) * 0.2, 1 + Math.sin(t * 13) * 0.3, 1);
			});
		}
	};
}

function crown(): SetDef {
	const g = new THREE.Group();
	g.add(backdrop('#020203', '#1c1408'));
	const sun = glow(6, '#fff0c0', 1.5);
	sun.position.set(0, 7, -22);
	g.add(sun);
	const c = sillaCrown(1.5, 3.2);
	c.scale.setScalar(1.5);
	g.add(c);
	const lamp = new THREE.PointLight('#ffdf9a', 300, 60, 1.4);
	lamp.position.set(4, 10, 9);
	g.add(lamp);
	g.add(sheet(mount(121, [{ x: -20, h: 5, w: 16 }, { x: 0, h: 3, w: 14 }, { x: 22, h: 6, w: 16 }], -2), '#15100a', -8));
	g.add(sheet(ridge(122, 100, -1.5, 1, 1), '#0a0705', 2, 3));
	const stars = flurry(260, '#ffe9b0', 0.2, [70, 34, 30], 51, -0.5, 0.7);
	g.add(stars.points);
	return {
		group: g,
		sky: '#060403',
		fog: 0.012,
		key: '#ffe2a6',
		power: 2.4,
		fill: 0.35,
		update: ({ t, prog }) => {
			const p = prog('crown');
			c.position.set(0, lerp(15, 5.6, ramp(p, 0, 0.75)) + Math.sin(t * 0.9) * 0.15, 0);
			c.rotation.y = t * 0.35;
			sun.scale.setScalar(0.4 + ramp(p, 0.2, 1) * 0.9 + prog('title') * 0.5);
			stars.update(t);
		}
	};
}

/* ── the camera ─────────────────────────────────────────────────── */

const GO: Pt = [MX(REALMS.goguryeo.capital[0]), MZ(REALMS.goguryeo.capital[1])];
const SI: Pt = [MX(REALMS.silla.capital[0]), MZ(REALMS.silla.capital[1])];
const BA: Pt = [MX(REALMS.baekje.capital[0]), MZ(REALMS.baekje.capital[1])];

const SHOTS: Record<string, Shot> = {
	tigers: { set: 'tigers', from: [2.5, 12.2, 12], to: [-7, 9, 34], look: [3, 12.5, 0], lookTo: [1, 10.5, 0], fov: 34 },
	heaven: { set: 'heaven', from: [13, 38, 18], to: [-5, 12, 26], look: [9, 33, 0], lookTo: [0.5, 9.5, 0], fov: 40 },
	love: { set: 'love', from: [-13, 3.4, 24], to: [3, 4.6, 14], look: [0, 5.5, 0], lookTo: [0, 3.6, 1], fov: 36 },
	wanggum: { set: 'wanggum', from: [-5, 1.4, 30], to: [3, 13, 27], look: [0, 6, 0], lookTo: [0, 15.5, -3], fov: 40 },
	invasion: { set: 'invasion', from: [-24, 2.6, 9], to: [-2, 4.4, 15], look: [-10, 3.4, 2], lookTo: [22, 5, -4], fov: 44 },
	refugees: { set: 'refugees', from: [0, 3.2, 26], to: [0, 46, 14], look: [0, 3, -4], lookTo: [0, 0, 4], fov: 42 },
	goguryeo: { set: 'map', from: [GO[0] + 16, 22, GO[1] + 26], to: [GO[0] - 6, 9, GO[1] + 15], look: [GO[0], 1, GO[1] - 2], fov: 40 },
	silla: { set: 'map', from: [SI[0] - 14, 15, SI[1] + 20], to: [SI[0] + 7, 8, SI[1] + 14], look: [SI[0], 2, SI[1]], fov: 40 },
	baekje: { set: 'map', from: [BA[0] + 14, 15, BA[1] + 20], to: [BA[0] - 8, 8, BA[1] + 14], look: [BA[0], 2, BA[1]], fov: 40 },
	samhan: { set: 'map', from: [0, 30, 44], to: [0, 62, 30], look: [0, 0, 6], lookTo: [0, 0, 3], fov: 42 },
	century: { set: 'map', from: [-30, 30, 40], to: [26, 26, 44], look: [0, 0, 4], fov: 42 },
	generation: { set: 'generation', from: [-15, 6.6, 9], to: [12, 7.4, 13], look: [-8, 6.6, 1], lookTo: [6, 7, 1], fov: 38 },
	every: { set: 'generation', from: [10, 7.4, 16], to: [0, 6, 30], look: [0, 7, 0], lookTo: [0, 9, 0], fov: 40 },
	heard: { set: 'generation', from: [0, 6, 30], to: [0, 12, 36], look: [0, 9, 0], lookTo: [0, 15, -10], fov: 40 },
	crown: { set: 'crown', from: [0, 3, 30], to: [0, 7.4, 15], look: [0, 10, 0], lookTo: [0, 7.6, 0], fov: 36 },
	title: { set: 'crown', from: [0, 7.4, 15], to: [5, 7.4, 18], look: [0, 7.6, 0], lookTo: [0, 5.2, 0], fov: 36 }
};
for (const e of EMOTIONS) SHOTS[`feel-${e.id}`] = { set: `feel-${e.id}`, from: [-7, 5.2, 8], to: [7, 6.6, 20], look: [-1.6, 5, 0], lookTo: [2.5, 6.2, -5], fov: 40 };

export type Diorama = { frame: (i: number, k: number, local: number, t: number) => void; resize: (w: number, h: number) => void; dispose: () => void };

export function buildDiorama(canvas: HTMLCanvasElement, tl: Timeline): Diorama {
	const renderer = createGlRenderer(canvas, { alpha: false });
	renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = SCENE_SHADOWS;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.05;
	renderer.outputColorSpace = THREE.SRGBColorSpace;

	const scene = new THREE.Scene();
	const fog = new THREE.FogExp2('#000000', 0.012);
	scene.fog = fog;
	scene.background = fog.color;
	const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.5, 600);
	const hemi = new THREE.HemisphereLight('#ffffff', '#3a2c20', 0.6);
	scene.add(hemi);
	const key = new THREE.DirectionalLight('#ffffff', 2);
	key.castShadow = true;
	key.shadow.mapSize.set(2048, 2048);
	key.shadow.bias = -0.0006;
	key.shadow.normalBias = 0.05;
	const sc = key.shadow.camera;
	sc.left = sc.bottom = -48;
	sc.right = sc.top = 48;
	sc.near = 1;
	sc.far = 160;
	sc.updateProjectionMatrix();
	scene.add(key, key.target);

	const builders: Record<string, () => SetDef> = { tigers, heaven, love, wanggum, invasion, refugees, map: peninsula, generation, crown };
	for (const e of EMOTIONS) builders[`feel-${e.id}`] = () => feeling(e);
	/** Sets in the order the tale first needs them, each `GAP` further along the row; built when first shown. */
	const order = [...new Set(tl.beats.map((b) => SHOTS[b.id]?.set).filter(Boolean))];
	const built = new Map<string, SetDef>();
	const originOf = (name: string) => order.indexOf(name) * GAP;
	function setOf(name: string): SetDef {
		let s = built.get(name);
		if (!s) {
			s = builders[name]();
			s.group.position.x = originOf(name);
			s.group.traverse((o) => (o.frustumCulled = false));
			scene.add(s.group);
			built.set(name, s);
		}
		return s;
	}

	// fetch the screens' stills now, so each is already cached when its set is cut
	for (const e of EMOTIONS) for (const id of e.stills.slice(0, 4)) new Image().src = texture(id);

	const ease = (k: number) => k * k * (3 - 2 * k);
	const a = new THREE.Vector3();
	const b = new THREE.Vector3();
	function pose(i: number, k: number, pos: THREE.Vector3, look: THREE.Vector3): number {
		const shot = SHOTS[tl.beats[i].id];
		const ox = originOf(shot.set);
		const e = ease(k);
		const to = shot.lookTo ?? shot.look;
		pos.set(ox + lerp(shot.from[0], shot.to[0], e), lerp(shot.from[1], shot.to[1], e), lerp(shot.from[2], shot.to[2], e));
		look.set(ox + lerp(shot.look[0], to[0], e), lerp(shot.look[1], to[1], e), lerp(shot.look[2], to[2], e));
		return shot.fov ?? 40;
	}

	const p0 = new THREE.Vector3();
	const l0 = new THREE.Vector3();
	const skyNow = new THREE.Color();
	const skyPrev = new THREE.Color();
	const keyNow = new THREE.Color();

	function frame(i: number, k: number, local: number, t: number): void {
		const beat = tl.beats[i];
		const shot = SHOTS[beat.id];
		if (!shot) return;
		const cur = setOf(shot.set);
		const prevShot = i > 0 ? SHOTS[tl.beats[i - 1].id] : null;
		const blend = prevShot ? ramp(local, 0, prevShot.set === shot.set ? 1.1 : TRANS) : 1;
		const prev = prevShot && blend < 1 ? setOf(prevShot.set) : null;
		// the set after this one is cut ahead of time, so the flight into it never stalls
		const nextShot = tl.beats[i + 1] && SHOTS[tl.beats[i + 1].id];
		if (nextShot && k > 0.4) setOf(nextShot.set);
		for (const s of built.values()) s.group.visible = s === cur || s === prev;

		const prog = (id: string) => {
			const j = tl.beats.findIndex((x) => x.id === id);
			return j < 0 ? 1 : j < i ? 1 : j > i ? 0 : k;
		};
		cur.update?.({ t, k, local, id: beat.id, prog });
		if (prev && prev !== cur) prev.update?.({ t, k: 1, local: tl.beats[i - 1].dur, id: tl.beats[i - 1].id, prog });

		let fov = pose(i, k, a, b);
		let density = cur.fog;
		skyNow.set(cur.sky);
		keyNow.set(cur.key);
		let power = cur.power;
		let fill = cur.fill;
		if (prevShot && blend < 1) {
			const was = setOf(prevShot.set);
			const f0 = pose(i - 1, 1, p0, l0);
			a.lerpVectors(p0, a, blend);
			b.lerpVectors(l0, b, blend);
			fov = lerp(f0, fov, blend);
			if (was !== cur) {
				// mid-flight between sets the fog closes right in: a dive through cloud
				const thick = Math.sin(blend * Math.PI);
				density = lerp(was.fog, cur.fog, blend) + thick * 0.03;
				skyNow.copy(skyPrev.set(was.sky).lerp(skyNow, blend));
				keyNow.lerp(skyPrev.set(was.key), 1 - blend);
				power = lerp(was.power, cur.power, blend);
				fill = lerp(was.fill, cur.fill, blend);
			}
		}
		a.x += Math.sin(t * 0.7) * 0.08 + Math.sin(t * 1.9) * 0.03;
		a.y += Math.sin(t * 0.9 + 1) * 0.06;
		if (beat.id === 'invasion') {
			a.x += Math.sin(t * 31) * 0.05;
			a.y += Math.sin(t * 27) * 0.05;
		}
		camera.position.copy(a);
		camera.fov = fov;
		camera.lookAt(b);
		camera.updateProjectionMatrix();

		fog.density = density;
		fog.color.copy(skyNow);
		key.color.copy(keyNow);
		key.intensity = power;
		hemi.intensity = fill;
		hemi.color.copy(skyNow).lerp(keyNow, 0.5);
		const ox = originOf(shot.set);
		const flatMap = shot.set === 'map' || shot.set === 'refugees';
		key.target.position.set(ox, 0, flatMap ? 6 : 0);
		key.position.set(ox + (flatMap ? -30 : -16), flatMap ? 42 : 34, flatMap ? 34 : 26);
		renderer.render(scene, camera);
	}

	return {
		frame,
		resize(w, h) {
			renderer.setSize(w, h, false);
			camera.aspect = w / h;
			// a tall screen keeps the width of the shot rather than cropping to its middle
			camera.zoom = Math.min(1, (w / h) / 1.5);
			camera.updateProjectionMatrix();
		},
		dispose() {
			scene.traverse((o) => {
				const m = o as THREE.Mesh;
				m.geometry?.dispose?.();
				for (const mat of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
					(mat as THREE.MeshStandardMaterial).map?.dispose?.();
					mat.dispose();
				}
			});
			mats.clear();
			bump?.dispose();
			bump = null;
			renderer.dispose();
			releaseGlRenderer(renderer);
		}
	};
}

