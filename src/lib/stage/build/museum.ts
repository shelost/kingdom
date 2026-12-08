import * as THREE from 'three';
import { at, box, court, cylinder, pavedCourt, roof, stoneLantern, type Builder } from './kit';
import { flowerModel, type FlowerId } from './flowerModels';
import { crownMaterials, sillaCrown } from './crownModels';
import { seat } from './hallGrounds';
import { surfaceKit } from './relicSurface';
import { startSite, assemble } from './common';
import type { BuildOptions, SiteBuild, View } from './types';

/*
 * The museum: the Halls' home. A walled court in the manner of a palace or a hyanggyo, its gate on
 * the south, a paved yard, and a hall on each of the other sides, one for each of the stage's halls
 * of things to look at. Each hall carries its name on a lacquered signboard (현판) under the eaves;
 * a click on a hall, or on its name, opens it.
 *
 * Everything here is the chronicle's invention: no museum of these things stands anywhere. The
 * buildings are modern, in the manner of the Blue House (청와대): white marble walls and square
 * columns on a marble stylobate, under broad hip-and-gable roofs of blue-glazed tile. Each shows
 * outside what it holds: gold crowns before the relics, a glasshouse in a garden for the flowers,
 * armour stands before the objects, dressed mannequins before the characters.
 */

/** One hall of the museum: which stage site it opens, where it stands and how it is built. */
type Wing = {
	site: string;
	en: string;
	ko: string;
	/** Roman numeral on the board, as a museum numbers its galleries. */
	no: string;
	note: string;
	x: number;
	z: number;
	/** Which way its front faces: the yard. */
	rot: number;
	/** Its walls' footprint (front width, depth) and height, metres. */
	w: number;
	d: number;
	h: number;
	/** What stands before it, and whether its walls are glass. */
	theme: 'relics' | 'flowers' | 'objects' | 'characters' | 'vehicles';
};

const WINGS: Wing[] = [
	{
		site: 'crowns',
		en: 'Relics',
		ko: '유물',
		no: 'I',
		note: 'Crowns, caps, helmets, gold work, ritual bronze, arms and things of daily life, each at true size',
		x: 0,
		z: -24,
		rot: 0,
		w: 22,
		d: 11,
		h: 6,
		theme: 'relics'
	},
	{
		site: 'flowers',
		en: 'Flowers',
		ko: '꽃',
		no: 'II',
		note: 'The flowers of the Western Field, one of each, from the song of Hallakgungi',
		x: 22,
		z: -2,
		rot: -Math.PI / 2,
		w: 20,
		d: 10,
		h: 5.4,
		theme: 'flowers'
	},
	{
		site: 'attire',
		en: 'Objects',
		ko: '기물',
		no: 'III',
		note: 'Dress and armour on mannequins at true height, by nation and by character',
		x: -22,
		z: -2,
		rot: Math.PI / 2,
		w: 20,
		d: 10,
		h: 5.4,
		theme: 'objects'
	},
	{
		site: 'hallakgungi',
		en: 'Characters',
		ko: '인물',
		no: 'IV',
		note: 'The chronicle’s characters as figures that move: Hallakgungi first',
		x: 13,
		z: 21,
		rot: Math.PI,
		w: 12,
		d: 9,
		h: 5,
		theme: 'characters'
	},
	{
		site: 'vehicles',
		en: 'Vehicles',
		ko: '탈것',
		no: 'V',
		note: 'The gods’ chariot and dragon boat, and every kingdom’s ships, at true size',
		x: -13,
		z: 21,
		rot: Math.PI,
		w: 12,
		d: 9,
		h: 5,
		theme: 'vehicles'
	}
];

const GLASS = new THREE.MeshStandardMaterial({ color: '#cfe4ee', roughness: 0.05, metalness: 0.25, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
GLASS.userData.owned = true;

/** A mesh placed by a wing's own frame. */
function placed(parent: THREE.Group, m: THREE.Matrix4, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number): THREE.Mesh {
	const mesh = new THREE.Mesh(geo, mat);
	mesh.applyMatrix4(m.clone().multiply(at(x, y, z)));
	parent.add(mesh);
	return mesh;
}

/**
 * A wing in the Blue House manner: a white stylobate with steps to the front, white walls with a portico
 * of square columns before the doors (glass all round for the glasshouse), a white lintel band, and a
 * hip-and-gable roof glazed blue. Returns its outer size and heights, as the kit's halls do.
 */
function modernWing(b: Builder, m: THREE.Matrix4, w: Wing, extra: THREE.Group): { w: number; d: number; top: number; ridge: number } {
	const { w: W, d: D, h: H } = w;
	const base = 0.9;
	const glass = w.theme === 'flowers';
	box(b, 'plaster', m, 0, base / 2, 0, W + 4, base, D + 5, { bevel: 0.06 });
	for (let i = 0; i < 4; i++) box(b, 'plaster', m, 0, (i + 0.5) * (base / 4), D / 2 + 2.5 + (4 - i) * 0.4, 7, base / 4, 0.4);
	const y0 = base;
	const T = 0.4;
	if (glass) {
		// a glasshouse: slim white piers and glass between them on every side
		const n = Math.round(W / 2.5);
		for (let i = 0; i <= n; i++) {
			const x = -W / 2 + (i * W) / n;
			for (const z of [-D / 2, D / 2]) box(b, 'white', m, x, y0 + H / 2, z, 0.35, H, 0.35);
			if (i < n) for (const z of [-D / 2, D / 2]) if (!(z > 0 && Math.abs(x + W / n / 2) < 1.4)) placed(extra, m, new THREE.BoxGeometry(W / n - 0.35, H - 0.3, 0.04), GLASS, x + W / n / 2, y0 + H / 2, z);
		}
		const k = Math.round(D / 2.5);
		for (let i = 0; i <= k; i++) {
			const z = -D / 2 + (i * D) / k;
			for (const x of [-W / 2, W / 2]) box(b, 'white', m, x, y0 + H / 2, z, 0.35, H, 0.35);
			if (i < k) for (const x of [-W / 2, W / 2]) placed(extra, m, new THREE.BoxGeometry(0.04, H - 0.3, D / k - 0.35), GLASS, x, y0 + H / 2, z + D / k / 2);
		}
		// green inside: a planted bed the length of the house
		box(b, 'lawn', m, 0, y0 + 0.25, 0, W - 2, 0.5, D - 2.4);
	} else {
		box(b, 'plaster', m, 0, y0 + H / 2, -D / 2 + T / 2, W, H, T);
		for (const s of [-1, 1]) box(b, 'plaster', m, (s * (W - T)) / 2, y0 + H / 2, 0, T, H, D);
		// the front wall, its doors of dark glass in the middle
		const door = 3.2;
		const side = (W - door) / 2;
		for (const s of [-1, 1]) box(b, 'plaster', m, s * (door / 2 + side / 2), y0 + H / 2, D / 2 - T / 2, side, H, T);
		box(b, 'dark', m, 0, y0 + 1.6, D / 2 - T / 2, door, 3.2, T * 0.6);
		box(b, 'plaster', m, 0, y0 + 3.2 + (H - 3.2) / 2, D / 2 - T / 2, door, H - 3.2, T);
		// tall windows down the front
		for (const s of [-1, 1]) for (let i = 0; i < 2; i++) box(b, 'dark', m, s * (door / 2 + 1.4 + i * 2.6), y0 + H * 0.5, D / 2 + 0.01, 1.1, H * 0.62, 0.06);
	}
	// the portico: square marble columns before the front, carrying the eaves
	const cols = Math.max(4, Math.round(W / 3.4));
	for (let i = 0; i <= cols; i++) box(b, 'white', m, -W / 2 + (i * W) / cols, y0 + H / 2, D / 2 + 1.6, 0.6, H, 0.6, { bevel: 0.04 });
	// a white lintel band all round, the roof on it
	box(b, 'plaster', m, 0, y0 + H + 0.3, 0.8, W + 0.8, 0.6, D + 2.4);
	const top = y0 + H + 0.6;
	const rh = THREE.MathUtils.clamp(Math.min(W, D) * 0.32, 3, 5);
	roof(b, m, { kind: 'hipgable', w: W + 1.4, d: D + 3, over: 1.4, y0: top, h: rh, tint: '#2d66c4' });
	return { w: W + 4, d: D + 5, top, ridge: top + rh };
}

/** What stands before a wing, in its own frame (front is +z): its things, at a glance. */
function dressWing(b: Builder, m: THREE.Matrix4, w: Wing, extra: THREE.Group, forest: { add(kind: 'pine' | 'cherry' | 'maple' | 'willow' | 'zelkova', x: number, y: number, z: number, h: number): void }): void {
	const front = w.d / 2 + 5.5;
	const world = (x: number, z: number) => new THREE.Vector3(x, 0, z).applyMatrix4(m);
	const plinth = (x: number, z: number, s = 1.4, h = 1) => {
		box(b, 'plaster', m, x, h / 2, z, s, h, s, { bevel: 0.04 });
		return h;
	};
	if (w.theme === 'relics') {
		// two great gold crowns of Silla on marble plinths: the hall's own Cheonmachong crown, five times true size
		const gold = crownMaterials(surfaceKit());
		for (const s of [-1, 1]) {
			const x = s * 5.2;
			const y = plinth(x, front, 2, 1.3);
			const crown = sillaCrown(gold);
			crown.scale.multiplyScalar(5);
			crown.rotation.y = -s * 0.4;
			const stood = new THREE.Group();
			stood.add(seat(crown, x, y + 0.04, front));
			// a dark head form under the band, as in the hall, so the crown is worn and its pendants hang clear
			const shoulder = crown.position.y - 0.115;
			cylinder(b, 'dark', m, x, (y + shoulder) / 2, front, 0.41, 0.5, shoulder - y, 28);
			cylinder(b, 'dark', m, x, shoulder + 0.07, front, 0.26, 0.41, 0.14, 28);
			stood.applyMatrix4(m);
			extra.add(stood);
		}
	} else if (w.theme === 'flowers') {
		// beds of the Field's flowers either side of the steps, cherries and pines round the glasshouse
		const ids: FlowerId[] = ['bone', 'flesh', 'blood', 'breath', 'soul', 'laugh', 'flame', 'rich', 'kind', 'life'];
		for (const s of [-1, 1]) {
			box(b, 'stone', m, s * 6, 0.15, front, 5, 0.3, 3);
			box(b, 'earth', m, s * 6, 0.31, front, 4.6, 0.04, 2.6);
			for (let i = 0; i < 5; i++) {
				const f = flowerModel(ids[(i + (s > 0 ? 5 : 0)) % ids.length], 1.6);
				f.applyMatrix4(m.clone().multiply(at(s * 6 - 1.8 + i * 0.9, 0.33, front + (i % 2 ? 0.5 : -0.5))));
				extra.add(f);
			}
		}
		for (const [x, z, k] of [
			[-w.w / 2 - 3, -w.d / 2, 'pine'],
			[w.w / 2 + 3, -w.d / 2, 'pine'],
			[-w.w / 2 - 3, w.d / 2, 'cherry'],
			[w.w / 2 + 3, w.d / 2, 'cherry'],
			[-w.w / 2 + 2, -w.d / 2 - 4, 'maple'],
			[w.w / 2 - 2, -w.d / 2 - 4, 'maple'],
			[0, -w.d / 2 - 5, 'pine']
		] as [number, number, 'pine' | 'cherry' | 'maple'][]) {
			const p = world(x, z);
			forest.add(k, p.x, 0, p.z, k === 'pine' ? 9 : 6);
		}
	} else if (w.theme === 'objects') {
		// two suits of lamellar armour on stands, as the hall shows them
		for (const s of [-1, 1]) {
			const x = s * 5;
			const y = plinth(x, front, 1.3, 0.5);
			cylinder(b, 'dark', m, x, y + 0.75, front, 0.28, 0.45, 1.5, 12);
			for (let i = 0; i < 4; i++) cylinder(b, 'gold', m, x, y + 0.3 + i * 0.32, front, 0.4 - i * 0.03, 0.42 - i * 0.03, 0.05, 12);
			cylinder(b, 'dark', m, x, y + 1.62, front, 0.38, 0.3, 0.25, 12);
			b.push('gold', new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), m.clone().multiply(at(x, y + 1.85, front)));
			box(b, 'gold', m, x, y + 2.15, front, 0.04, 0.45, 0.04);
		}
	} else if (w.theme === 'vehicles') {
		// a flat-bottomed boat on two timber chocks before the door, its mast stepped, as a boat shed shows one
		const y = plinth(0, front, 6.4, 0.4);
		for (const x of [-1.6, 1.6]) box(b, 'dark', m, x, y + 0.2, front, 0.3, 0.4, 1.4);
		const hull = m.clone().multiply(at(0, y + 0.75, front));
		b.push('wood', new THREE.CylinderGeometry(0.75, 0.75, 5.6, 16, 1, false, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).scale(1, 0.75, 1), hull);
		box(b, 'wood', m, 0, y + 0.78, front, 5.2, 0.06, 1.4);
		cylinder(b, 'dark', m, 0.4, y + 2.8, front, 0.06, 0.07, 4, 8);
		box(b, 'plaster', m, 0.4, y + 3, front, 0.05, 2.6, 1.8);
	} else {
		// mannequins in each kingdom's dress before the door: blue Silla, red Goguryeo, gold Baekje, purple Gaya
		const robes = ['blue', 'vermilion', 'yellow', 'purple'] as const;
		robes.forEach((c, i) => {
			const x = -3.9 + i * 2.6;
			const y = plinth(x, front, 1.1, 0.45);
			cylinder(b, c, m, x, y + 0.65, front, 0.2, 0.42, 1.3, 16);
			cylinder(b, c, m, x, y + 1.45, front, 0.18, 0.22, 0.4, 12);
			box(b, c, m, x, y + 1.32, front, 0.95, 0.12, 0.18);
			b.push('plaster', new THREE.SphereGeometry(0.14, 12, 8), m.clone().multiply(at(x, y + 1.82, front)));
			box(b, 'dark', m, x, y + 2, front, 0.3, 0.12, 0.3);
		});
	}
}

/** A signboard: gold letters on black lacquer in a red-and-green painted frame, as on a palace hall. */
function signboard(ko: string, no: string): THREE.Mesh {
	const W = 1024;
	const H = 384;
	const canvas = document.createElement('canvas');
	canvas.width = W;
	canvas.height = H;
	const c = canvas.getContext('2d')!;
	// the frame: dancheong bands
	c.fillStyle = '#7a1f1a';
	c.fillRect(0, 0, W, H);
	c.fillStyle = '#2f6b4f';
	c.fillRect(18, 18, W - 36, H - 36);
	c.fillStyle = '#d9b44a';
	c.fillRect(34, 34, W - 68, H - 68);
	c.fillStyle = '#141414';
	c.fillRect(42, 42, W - 84, H - 84);
	c.fillStyle = '#e8c766';
	c.textAlign = 'center';
	c.textBaseline = 'middle';
	c.font = `600 ${ko.length > 2 ? 170 : 200}px "Noto Serif KR", "Nanum Myeongjo", serif`;
	c.fillText(ko + '관', W / 2 + 40, H / 2 + 8);
	c.font = '500 64px "Noto Serif", Georgia, serif';
	c.fillText(no, 130, H / 2 + 4);
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.05, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25 });
	mat.userData.owned = true;
	tex.userData.owned = true;
	const mesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 0.12), [
		new THREE.MeshStandardMaterial({ color: '#7a1f1a' }),
		new THREE.MeshStandardMaterial({ color: '#7a1f1a' }),
		new THREE.MeshStandardMaterial({ color: '#7a1f1a' }),
		new THREE.MeshStandardMaterial({ color: '#7a1f1a' }),
		mat,
		new THREE.MeshStandardMaterial({ color: '#7a1f1a' })
	]);
	for (const m of mesh.material as THREE.Material[]) m.userData.owned = true;
	mesh.castShadow = true;
	return mesh;
}

export function buildMuseum(_opts: BuildOptions): SiteBuild {
	const g = {
		height: () => 0,
		color: (x: number, z: number) => (Math.abs(x) < 34 && Math.abs(z) < 34 ? '#cfc6b4' : '#9fae86'),
		cover: () => 0
	};
	const s = startSite('museum', g, {
		near: { minX: -80, maxX: 80, minZ: -80, maxZ: 80 },
		cell: 2,
		far: 600,
		farCell: 20,
		center: [0, 0],
		seed: 1909
	});
	const { b, labels } = s;

	// the wall and the gate, the paved yard and its lanterns
	court(b, 0, 0, 68, 70, 0, { gate: 's', gateBays: [3, 3.8, 3], wallH: 2.6 });
	pavedCourt(b, 0, 0, 30, 36, 0.05, { axis: 3.2, lanterns: false, field: 'paving' });
	for (const [x, z] of [
		[-8, 10],
		[8, 10],
		[-8, -12],
		[8, -12]
	])
		stoneLantern(b, x, 0.05, z, 1.1);

	// the halls, each with its board, and a door the click goes through
	const boards = new THREE.Group();
	boards.name = 'museum-boards';
	const doors: { box: THREE.Box3; site: string }[] = [];
	const extra = new THREE.Group();
	extra.name = 'museum-glass';
	for (const w of WINGS) {
		const m = at(w.x, 0, w.z, w.rot);
		const r = modernWing(b, m, w, extra);
		dressWing(b, m, w, extra, s.forest);
		// the board hangs centred under the front eaves, tipped out a little
		const board = signboard(w.ko, w.no);
		const front = new THREE.Vector3(0, r.top + 0.75, r.d / 2 + 0.35).applyMatrix4(m);
		board.position.copy(front);
		board.rotation.set(-0.12, w.rot, 0, 'YXZ');
		boards.add(board);
		// what a click on the hall hits: its footprint up to the ridge
		const corners = [
			[-r.w / 2, -r.d / 2],
			[r.w / 2, -r.d / 2],
			[r.w / 2, r.d / 2],
			[-r.w / 2, r.d / 2]
		].map(([x, z]) => new THREE.Vector3(x, 0, z).applyMatrix4(m));
		const box = new THREE.Box3().setFromPoints(corners);
		box.max.y = r.ridge;
		box.expandByScalar(0.6);
		doors.push({ box, site: w.site });
		labels.push({
			id: `hall-${w.site}`,
			en: `${w.no}. ${w.en}`,
			ko: `${w.ko}관`,
			at: [front.x, r.ridge + 2.2, front.z],
			status: 'fictional',
			note: w.note,
			go: w.site
		});
	}
	s.root.add(boards, extra);
	labels.push({ id: 'gate', en: 'Gate', ko: '정문', at: [0, 6.5, 35], status: 'fictional', note: 'The way in, from the south' });

	const views: View[] = [
		{ id: 'court', en: 'The court', ko: '마당', pos: [0, 30, 66], target: [0, 2, -4], fov: 42 },
		{ id: 'gate', en: 'From the gate', ko: '정문에서', pos: [0, 4.5, 40], target: [0, 4, -10], fov: 50 },
		{ id: 'relics', en: 'I · Relics', ko: '유물관', pos: [0, 6, 2], target: [0, 5, -24], fov: 46 },
		{ id: 'flowers', en: 'II · Flowers', ko: '꽃관', pos: [-2, 6, -2], target: [22, 5, -2], fov: 46 },
		{ id: 'objects', en: 'III · Objects', ko: '기물관', pos: [2, 6, -2], target: [-22, 5, -2], fov: 46 },
		{ id: 'characters', en: 'IV · Characters', ko: '인물관', pos: [6, 6, 2], target: [13, 4, 21], fov: 46 },
		{ id: 'vehicles', en: 'V · Vehicles', ko: '탈것관', pos: [-6, 6, 2], target: [-13, 4, 21], fov: 46 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [0, 120, 4], target: [0, 0, 0], fov: 42 }
	];

	const site = assemble({
		...s,
		views,
		center: [0, 0],
		radius: 46,
		haze: '#dfe4e2',
		realm: {
			top: '#cfe0ec',
			bottom: '#eef0ea',
			fog: '#e3e7e3',
			fogNear: 120,
			fogFar: 520,
			sun: '#fff3df',
			sunI: 2.2,
			hemi: '#f4f1ea',
			ground: '#8d8a78',
			hemiI: 0.45,
			env: 0.7,
			exposure: 0.95,
			bloom: 0.05,
			light: 'day'
		}
	});
	const ray = new THREE.Ray();
	const hitAt = new THREE.Vector3();
	site.doors = (caster) => {
		ray.copy(caster.ray);
		let best: { site: string; d: number } | null = null;
		for (const d of doors) {
			if (!ray.intersectBox(d.box, hitAt)) continue;
			const dist = hitAt.distanceTo(ray.origin);
			if (!best || dist < best.d) best = { site: d.site, d: dist };
		}
		return best?.site ?? null;
	};
	return site;
}
