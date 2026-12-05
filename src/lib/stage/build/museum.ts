import * as THREE from 'three';
import { at, court, hall, pavedCourt, stoneLantern, type HallSpec } from './kit';
import { startSite, assemble } from './common';
import type { BuildOptions, SiteBuild, View } from './types';

/*
 * The museum: the Halls' home. A walled court in the manner of a palace or a hyanggyo, its gate on
 * the south, a paved yard, and a hall on each of the other sides, one for each of the stage's halls
 * of things to look at. Each hall carries its name on a lacquered signboard (현판) under the eaves;
 * a click on a hall, or on its name, opens it.
 *
 * Everything here is the chronicle's invention: no museum of these things stands anywhere. The
 * buildings are the stage's kit halls, dark tiles over red columns on dressed-stone platforms.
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
	spec: HallSpec;
};

const ROOF = { kind: 'hipgable' as const, h: 3.2 };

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
		spec: { bays: [3.8, 4.4, 5.2, 4.4, 3.8], depth: [3.4, 4, 3.4], colH: 4.8, base: 1.4, tiers: 2, front: 'doors', back: 'red', sides: 'red', steps: ['s'], roof: { ...ROOF, h: 3.8 } }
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
		spec: { bays: [3.6, 4.2, 4.6, 4.2, 3.6], depth: [3.2, 3.6, 3.2], colH: 4.2, base: 1, front: 'doors', back: 'red', sides: 'red', steps: ['s'], roof: ROOF }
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
		spec: { bays: [3.6, 4.2, 4.6, 4.2, 3.6], depth: [3.2, 3.6, 3.2], colH: 4.2, base: 1, front: 'doors', back: 'red', sides: 'red', steps: ['s'], roof: ROOF }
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
		spec: { bays: [3.4, 4, 3.4], depth: [3, 3.4, 3], colH: 3.8, base: 0.8, front: 'doors', back: 'red', sides: 'red', steps: ['s'], roof: ROOF }
	}
];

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
	for (const w of WINGS) {
		const m = at(w.x, 0, w.z, w.rot);
		const r = hall(b, m, w.spec);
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
	s.root.add(boards);
	labels.push({ id: 'gate', en: 'Gate', ko: '정문', at: [0, 6.5, 35], status: 'fictional', note: 'The way in, from the south' });

	const views: View[] = [
		{ id: 'court', en: 'The court', ko: '마당', pos: [0, 30, 66], target: [0, 2, -4], fov: 42 },
		{ id: 'gate', en: 'From the gate', ko: '정문에서', pos: [0, 4.5, 40], target: [0, 4, -10], fov: 50 },
		{ id: 'relics', en: 'I · Relics', ko: '유물관', pos: [0, 6, 2], target: [0, 5, -24], fov: 46 },
		{ id: 'flowers', en: 'II · Flowers', ko: '꽃관', pos: [-2, 6, -2], target: [22, 5, -2], fov: 46 },
		{ id: 'objects', en: 'III · Objects', ko: '기물관', pos: [2, 6, -2], target: [-22, 5, -2], fov: 46 },
		{ id: 'characters', en: 'IV · Characters', ko: '인물관', pos: [6, 6, 2], target: [13, 4, 21], fov: 46 },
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
