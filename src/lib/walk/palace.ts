import * as THREE from 'three';
import { instanceGlb, placeGlb, swapGlb } from '$lib/stage/glbSwap';
import { distanceToPath, nearestOnPath, resample, chaikin, rng, type P2 } from '../stage/build/geo';
import { eraActive, type EraRange } from '../stage/build/types';
import { palaceGrounds, waterAt } from '../stage/build/moonGround';
import { Batch, xf, makeMats, type Mats, type MatKey } from './mats';
import { World, Cloth, type Ball, type Solid } from './physics';
import { buildHall, swingDoor, type Door, type HallOut, type HallSpec } from './hall';
import { hallGlbId, hallGlbPath } from './hallGlb';
import { buildGrass, GATES, INNER, COURT_Y, SURVEY, tombs, interior, gyerim, crest, type Grass, type Land } from './land';
import { makeFigure, type Dress, type Figure } from './figure';
import { COURTS, GUARDHOUSE, KITCHEN, POND, WALL_H, officeHalls, placed, wallRuns, wallSection, type Plot } from './layout';
import { buildFlora, wind, type Plant } from './flora';
import { relicModel, RELICS, type Basis } from './relics';

/**
 * The palace inside the crescent, at the scale of a man walking through it: halls with their rooms
 * and furniture, court walls, gates, people, the things found here. It stands on the stage's ground
 * and is the same model in both views: the stage shows it from above, the walk goes inside. What is
 * fixed by evidence is the ground: rampart, gates, moats, stream. The halls on it are named in the
 * annals but not yet found, so their places and plans are ours, and every landmark says which is which.
 *
 * It is built for every year at once. The people belong to the first month of 651; a hall that rises
 * or goes later sits in a group of its own that the site raises and sinks with the year.
 */

export type Line = { en: string; ko: string };

export type Npc = {
	id: string;
	en: string;
	ko: string;
	role: Line;
	fig: Figure;
	x: number;
	y: number;
	z: number;
	yaw: number;
	lines: Line[];
	/** A loop to walk, for servants and guards on their rounds. */
	path?: P2[];
	u?: number;
	speed?: number;
	/** The length of that loop, once measured. */
	len?: number;
	/** Where the walker finds them. */
	spot?: Spot;
	/** Not here in the year now showing. */
	gone?: boolean;
};

/** `gone`: not here in the year now showing. */
export type Spot =
	| { kind: 'relic'; x: number; y: number; z: number; r: number; relic: string; gone?: boolean }
	| { kind: 'door'; x: number; y: number; z: number; r: number; door: Door; gone?: boolean }
	| { kind: 'npc'; x: number; y: number; z: number; r: number; npc: Npc; gone?: boolean };

export type Landmark = {
	id: string;
	en: string;
	ko: string;
	at: [number, number, number];
	basis: Basis;
	note: Line;
	/** The years it is there to be pointed at, where those are fewer than its building's. */
	era?: EraRange;
	/** Every year it can be pointed at: its building's years, narrowed by its own. Unset for always. */
	years?: EraRange;
	gone?: boolean;
};

export type Banner = { cloth: Cloth; mesh: THREE.Mesh };
export type Bell = { pivot: THREE.Object3D; phase: number; at: THREE.Vector3; /** How far it hangs off true this frame. */ swing: number };
/** A footprint for the map: a court or a hall as centre, size and turn. */
export type PlanItem = { x: number; z: number; w: number; d: number; yaw: number; hall: boolean; gone?: boolean };

/** Whoever the people turn to: the walker, the one he is speaking with, how deep he is bowing. */
export type Company = { x: number; z: number; speaking: Npc | null; bow: number };

export type Palace = {
	group: THREE.Group;
	mats: Mats;
	land: Land;
	world: World;
	grass: Grass;
	/** The doors, flames, bells and banners of the year now showing. */
	doors: Door[];
	lamps: THREE.Vector3[];
	bells: Bell[];
	banners: Banner[];
	/** Every year's finds, people and places; `gone` marks what is not there now. */
	spots: Spot[];
	npcs: Npc[];
	landmarks: Landmark[];
	/** Footprints for the map: courts and halls as centre, size and turn. */
	plan: PlanItem[];
	ball: Ball;
	ballMesh: THREE.Mesh;
	start: { x: number; z: number; yaw: number };
	/** The year the grounds are showing. */
	readonly year: number;
	/** Show another year: what is not standing then lets the walker through, and its people are away. */
	setYear(year: number): void;
	/** Lamplight behind the door lattice, 0 by day to 1 at night. */
	setNight(k: number): void;
	/** The light the grass stands in. */
	setGrassLight(sun: THREE.Color, amb: THREE.Color): void;
	/**
	 * One frame of the grounds' own life: wind in the leaves, the banners and the bells, ripples on the
	 * pond, the servants on their rounds. `eye` is whoever is looking (the walker, or the stage's camera);
	 * `company` is the walker, where there is one, so the court turns to him.
	 */
	tick(t: number, dt: number, eye: { x: number; y: number; z: number }, company?: Company | null): void;
	dispose(): void;
};

/** What stands in some years only, with everything that must come and go with it. */
type EraSet = {
	range: EraRange | null;
	group: THREE.Group;
	props: Batch;
	/** The court walls in code, and where each Blender wall bay goes (scripts/blender/wolseong-wall.py). */
	walls: Batch;
	wallBays: THREE.Matrix4[];
	solids: Solid[];
	doors: Door[];
	spots: Spot[];
	npcs: Npc[];
	landmarks: Landmark[];
	plan: PlanItem[];
	lamps: THREE.Vector3[];
	bells: Bell[];
	banners: Banner[];
};

const Y = COURT_Y;
/** The length of one Blender court-wall bay. */
const WALL_BAY = 3;
/** Inside a hall's door leaves, which stay code-built. */
const underDoors = (o: THREE.Object3D): boolean => {
	for (let p = o.parent; p; p = p.parent) if (p.name === 'doors') return true;
	return false;
};
const L = (en: string, ko: string): Line => ({ en, ko });

export function buildPalace(host: { land: Land; year: number }): Palace {
	const mats = makeMats();
	const group = new THREE.Group();
	group.name = 'palace';
	const rand = rng(651);
	const land = host.land;

	/* ---------------------------------------------------------- where things stand */

	// the courts, the yard and the ways between them are cut into the stage's ground; both views read them there
	const { main, yard, offices, lanes, taken } = palaceGrounds();
	const courts: Plot[] = COURTS;
	const kitchen = KITCHEN;
	const pond = POND;

	const world = new World(land.height, land.water);
	const grass = buildGrass(land);
	// in a holder of its own: the stage's Nature switch shows and hides the holder, the site the blades
	const lawn = new THREE.Group();
	lawn.name = 'lawn';
	lawn.userData.layer = 'nature';
	lawn.add(grass.mesh);
	group.add(lawn);

	/* ---------------------------------------------------------- the years */

	const sets: EraSet[] = [];
	const newSet = (range: EraRange | null, name: string): EraSet => {
		let g = group;
		if (range) {
			// the site finds this group by its years and raises or sinks it
			g = new THREE.Group();
			g.name = name;
			g.userData.era = range;
			group.add(g);
		}
		const s: EraSet = { range, group: g, props: new Batch(), walls: new Batch(), wallBays: [], solids: [], doors: [], spots: [], npcs: [], landmarks: [], plan: [], lamps: [], bells: [], banners: [] };
		sets.push(s);
		return s;
	};
	const base = newSet(null, 'palace');
	// everyone met here belongs to the first years of the 650s, whatever hall they stand in
	const folk = newSet({ from: 651, to: 654 }, 'people');
	let cur = base;
	const claimed = new Set<Solid>();
	/** Build what belongs to some years only: its meshes, its solids, its doors and finds come and go together. */
	const during = (range: EraRange, name: string, fn: () => void) => {
		const prev = cur;
		cur = newSet(range, name);
		const mark = world.solids.length;
		fn();
		for (let i = mark; i < world.solids.length; i++) if (!claimed.has(world.solids[i])) cur.solids.push(world.solids[i]);
		cur = prev;
	};

	const disposables: { dispose(): void }[] = [];

	const hall = (x: number, y: number, z: number, yaw: number, spec: HallSpec, name: string): HallOut => {
		const h = buildHall(mats, world, x, y, z, yaw, spec, name);
		cur.group.add(h.group);
		// the Blender hall at the same measures (scripts/blender/wolseong-halls.py); the code hall keeps its
		// solids, its door leaves (which swing in the model's doorways) and its place on the map
		const id = hallGlbId(name, spec);
		if (id)
			swapGlb(h.group, hallGlbPath(id), {
				replaces: (o) => (o as THREE.Mesh).isMesh === true && !underDoors(o),
				done: (m) => {
					m.position.set(x, y, z);
					m.rotation.y = yaw;
				}
			});
		for (const d of h.doors) {
			cur.doors.push(d);
			cur.spots.push({ kind: 'door', x: d.x, y: d.y, z: d.z, r: 2.6, door: d });
		}
		const apron = spec.rank === 'royal' ? 1.7 : spec.rank === 'plain' ? 0.9 : 1.2;
		cur.plan.push({ x, z, w: h.w + apron * 2, d: h.d + apron * 2, yaw, hall: true });
		return h;
	};

	/* ---------------------------------------------------------- props */

	/** A hall from the shared layout, by name. */
	const raise = (name: string): HallOut => {
		const h = placed(name);
		return hall(h.x, Y, h.z, h.yaw, h.spec, name);
	};

	const solid = (x: number, z: number, w: number, d: number, y0: number, y1: number, yaw = 0) => world.box(x, z, w, d, y0, y1, yaw);

	/** A wall with a stone foot, plastered face and tile coping. */
	const wall = (a: P2, b: P2, y: number, h = WALL_H) => {
		const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
		if (len < 0.3) return;
		const yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
		const m = xf((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, yaw);
		for (const p of wallSection(h)) cur.walls.box(p.mat, len + p.over, p.h, p.t, m.clone().multiply(xf(0, p.y, 0)), p.mat === 'courses' ? 1.1 : p.mat === 'plaster' ? 1.8 : 0.6);
		// the Blender bays: 3 m each, stretched a little so whole bays fill the run
		const n = Math.max(1, Math.round(len / WALL_BAY));
		for (let k = 0; k < n; k++) {
			const t = (k + 0.5) / n;
			cur.wallBays.push(xf(a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t, yaw).multiply(new THREE.Matrix4().makeScale(len / n / WALL_BAY, h / WALL_H, 1)));
		}
		solid((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, len, 0.62, y - 2, y + h + 0.26, yaw);
	};
	/** The wall round a court, and the court on the map. */
	const enclose = (c: Plot, y: number) => {
		for (const [a, b] of wallRuns(c)) wall(a, b, y);
		cur.plan.push({ x: c.x, z: c.z, w: c.w, d: c.d, yaw: 0, hall: false });
	};
	const lampStand = (x: number, y: number, z: number, h = 1.1) => {
		cur.props.cyl('bronze', 0.12, 0.03, 0.06, xf(x, y, z), 10);
		cur.props.cyl('bronze', 0.018, 0.018, h, xf(x, y + 0.06, z), 6);
		cur.props.cyl('bronze', 0.05, 0.09, 0.05, xf(x, y + h + 0.06, z), 10);
		cur.props.add('flame', new THREE.SphereGeometry(0.035, 8, 6).scale(1, 1.7, 1), xf(x, y + h + 0.16, z));
		cur.lamps.push(new THREE.Vector3(x, y + h + 0.3, z));
		world.cyl(x, z, 0.12, y, y + h);
	};
	const brazier = (x: number, y: number, z: number) => {
		for (let k = 0; k < 3; k++) cur.props.bar('iron', new THREE.Vector3(x + Math.cos(k * 2.1) * 0.3, y, z + Math.sin(k * 2.1) * 0.3), new THREE.Vector3(x + Math.cos(k * 2.1) * 0.16, y + 0.8, z + Math.sin(k * 2.1) * 0.16), 0.04);
		cur.props.cyl('iron', 0.2, 0.34, 0.26, xf(x, y + 0.78, z), 12);
		cur.props.add('flame', new THREE.SphereGeometry(0.2, 8, 6).scale(1, 0.8, 1), xf(x, y + 1.08, z));
		cur.lamps.push(new THREE.Vector3(x, y + 1.6, z));
		world.cyl(x, z, 0.34, y, y + 1.05);
	};
	const table = (x: number, y: number, z: number, w: number, d: number, h: number, yaw = 0, mat: MatKey = 'lacquer') => {
		const m = xf(x, y, z, yaw);
		cur.props.box(mat, w, 0.05, d, m.clone().multiply(xf(0, h - 0.05, 0)));
		for (const sx of [-1, 1]) for (const sz of [-1, 1]) cur.props.box(mat, 0.06, h - 0.05, 0.06, m.clone().multiply(xf(sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06))));
		solid(x, z, w, d, y, y + h, yaw);
	};
	const jarProfile = [
		[0.16, 0],
		[0.3, 0.22],
		[0.34, 0.5],
		[0.26, 0.74],
		[0.17, 0.82],
		[0.2, 0.9]
	].map(([r, yy]) => new THREE.Vector2(r, yy));
	const bigJar = (x: number, y: number, z: number, s = 1, mat: MatKey = 'stoneware') => {
		cur.props.add(mat, new THREE.LatheGeometry(jarProfile, 14).scale(s, s, s), xf(x, y, z));
		world.cyl(x, z, 0.32 * s, y, y + 0.9 * s);
	};
	const relic = (id: string, x: number, y: number, z: number, yaw = 0, r = 2.2, scale = 1) => {
		const m = relicModel(id, mats);
		m.position.set(x, y, z);
		m.rotation.y = yaw;
		m.scale.setScalar(scale);
		cur.group.add(m);
		cur.spots.push({ kind: 'relic', x, y, z, r, relic: id });
	};
	const person = (id: string, en: string, ko: string, role: Line, dress: Dress, x: number, y: number, z: number, yaw: number, lines: Line[], path?: P2[]): Npc => {
		const fig = makeFigure(mats, dress, folk.npcs.length + 3);
		fig.root.position.set(x, y, z);
		fig.root.rotation.y = yaw;
		folk.group.add(fig.root);
		disposables.push(fig);
		const n: Npc = { id, en, ko, role, fig, x, y, z, yaw, lines, path, u: 0, speed: 1.1 + rand() * 0.3 };
		folk.npcs.push(n);
		if (!path) {
			const s = world.cyl(x, z, 0.3, y, y + 1.7);
			folk.solids.push(s);
			claimed.add(s);
		}
		n.spot = { kind: 'npc', x, y, z, r: 2.6, npc: n };
		folk.spots.push(n.spot);
		return n;
	};
	const banner = (x: number, y: number, z: number, mat: MatKey, h = 6) => {
		cur.props.cyl('wood', 0.07, 0.05, h, xf(x, y, z), 8);
		cur.props.add('gilt', new THREE.SphereGeometry(0.09, 8, 6), xf(x, y + h + 0.05, z));
		world.cyl(x, z, 0.1, y, y + h);
		const cloth = new Cloth([x + 0.06, y + h - 0.2, z], 1.1, 3.4);
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(cloth.pos, 3));
		const uv = new Float32Array(cloth.nx * cloth.ny * 2);
		const idx: number[] = [];
		for (let j = 0; j < cloth.ny; j++) {
			for (let i = 0; i < cloth.nx; i++) {
				uv[(j * cloth.nx + i) * 2] = i / (cloth.nx - 1);
				uv[(j * cloth.nx + i) * 2 + 1] = j / (cloth.ny - 1);
				if (i + 1 < cloth.nx && j + 1 < cloth.ny) {
					const p = j * cloth.nx + i;
					idx.push(p, p + cloth.nx, p + 1, p + 1, p + cloth.nx, p + cloth.nx + 1);
				}
			}
		}
		g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
		g.setIndex(idx);
		g.computeVertexNormals();
		const mesh = new THREE.Mesh(g, mats[mat]);
		mesh.castShadow = true;
		mesh.frustumCulled = false;
		cur.group.add(mesh);
		disposables.push(g);
		cur.banners.push({ cloth, mesh });
	};
	const windBells = (h: HallOut) => {
		for (const c of h.corners) {
			const pivot = new THREE.Group();
			pivot.position.copy(c).y -= 0.12;
			const bellMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.055, 0.1, 10, 1, true), mats.bronze);
			bellMesh.position.y = -0.14;
			const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.04, 3), mats.bronze);
			leaf.position.y = -0.3;
			const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.3, 4), mats.iron);
			cord.position.y = -0.15;
			pivot.add(bellMesh, leaf, cord);
			cur.group.add(pivot);
			disposables.push(bellMesh.geometry, leaf.geometry, cord.geometry);
			cur.bells.push({ pivot, phase: rand() * 6, at: c.clone(), swing: 0 });
		}
	};

	/* ---------------------------------------------------------- Jowonjeon, the audience hall */

	// the hall of the New Year audience of 651; the stage keeps the older Namdang on this plot until then
	during({ from: 651 }, 'jowon-court', () => {
		const c = courts[0];
		enclose(c, Y);
		const gate = raise('jowon-gate');
		const main9 = raise('jowonjeon');
		const hz = placed('jowonjeon').z;
		windBells(main9);
		windBells(gate);
		for (const sx of [-1, 1]) raise(`jowon-side${sx}`);
		// the paved way from the gate to the steps, and what stands along it
		const z0 = hz + 9 + 1.7 + 4.2;
		const z1 = c.z + c.d / 2 - 5;
		cur.props.box('brick', 5.4, 0.05, z1 - z0, xf(c.x, Y, (z0 + z1) / 2), 1.2);
		for (const sx of [-1, 1]) {
			brazier(c.x + sx * 7, Y, z0 + 2);
			banner(c.x + sx * 9, Y, z1 - 6, sx > 0 ? 'silkBlue' : 'silkPurple');
			banner(c.x + sx * 14, Y, z1 - 6, sx > 0 ? 'silkRed' : 'silkYellow');
		}
		relic('bear', c.x - 22, Y, z1 - 6, 0, 3);
		// the court drum on its stand
		const dx = c.x + 20;
		const dz = z0 + 6;
		for (const s of [-1, 1]) cur.props.box('timber', 0.16, 1.9, 0.16, xf(dx + s * 0.75, Y, dz));
		cur.props.box('timber', 1.9, 0.14, 0.2, xf(dx, Y + 1.9, dz));
		cur.props.add('timber', new THREE.CylinderGeometry(0.6, 0.6, 0.7, 20).rotateX(Math.PI / 2), xf(dx, Y + 1.15, dz));
		cur.props.add('hemp', new THREE.CircleGeometry(0.58, 20), xf(dx, Y + 1.15, dz + 0.36));
		solid(dx, dz, 1.7, 0.8, Y, Y + 2);

		// inside: the dais, the seat, the screen behind it
		const f = main9.floor;
		const [tx, tz] = main9.place(0, -5.6);
		cur.props.box('lacquer', 5.6, 0.36, 3.6, xf(tx, f, tz));
		cur.props.box('lacquer', 6.4, 0.18, 4.4, xf(tx, f, tz));
		solid(tx, tz, 6.4, 4.4, f - 1, f + 0.18);
		solid(tx, tz, 5.6, 3.6, f - 1, f + 0.36);
		cur.props.box('lacquer', 1.5, 0.5, 1.0, xf(tx, f + 0.36, tz - 0.3));
		cur.props.box('silkRed', 1.3, 0.08, 0.85, xf(tx, f + 0.86, tz - 0.3));
		cur.props.box('lacquer', 1.6, 1.0, 0.1, xf(tx, f + 0.86, tz - 0.85));
		for (const s of [-1, 1]) cur.props.box('gilt', 0.1, 0.1, 0.1, xf(tx + s * 0.75, f + 1.86, tz - 0.85));
		for (let k = -3; k <= 3; k++) cur.props.box(k % 2 ? 'silkYellow' : 'silkWhite', 0.82, 2.4, 0.04, xf(tx + k * 0.84, f + 0.36, tz - 1.5 + Math.abs(k % 2) * 0.12, (k % 2) * 0.12));
		solid(tx, tz - 1.5, 6, 0.2, f, f + 2.8);
		for (const s of [-1, 1]) {
			lampStand(tx + s * 3.6, f, tz + 1.2, 1.5);
			lampStand(tx + s * 9, f, tz + 5, 1.5);
			brazier(tx + s * 2.2, f, tz + 5.4);
		}
		cur.spots.push({ kind: 'relic', x: tx, y: f, z: tz + 2.6, r: 2.4, relic: 'throne' });
		person(
			'jindeok',
			'Queen Jindeok',
			'진덕왕',
			L('Queen of Silla, 647–654', '신라 왕, 647–654'),
			{ kind: 'queen', robe: '#b0263a', trim: '#f0e3c0', height: 1.8 },
			tx,
			f + 0.36,
			tz + 0.7,
			0,
			[
				L('General. You are early. I had thought to find you at the ball yard, not at my door.', '장군. 일찍 오셨소. 축국 마당에 있을 줄 알았더니 내 문 앞이구려.'),
				L('They will bow to me at the New Year as Chang’an bows. A new rite in a borrowed coat. Your brother-in-law says it suits us. You may tell me the truth.', '새해 첫날 저들이 장안의 예법대로 내게 절할 것이오. 빌려 입은 옷에 새 의식이라. 그대 매부는 우리에게 어울린다 하오. 그대는 바른대로 말해 주시오.'),
				L('Go and look at the hall, then. Chunchu argued for every beam of it, and you held the border while he argued.', '가서 전각을 둘러보시오. 들보 하나하나 춘추가 우겨서 세운 것이오. 그가 우기는 동안 변경은 그대가 지켰고.')
			]
		);
		cur.landmarks.push({
			id: 'jowon',
			en: 'Jowonjeon',
			ko: '조원전',
			at: [c.x, main9.ridge + 3, hz],
			basis: 'recorded',
			note: L(
				'The annals: on the first day of 651 the queen sat in Jowonjeon and received the New Year greetings of all officials. The hall is recorded; its site inside the crescent has not been found, so the plan, size and place here are ours.',
				'사기: 651년 정월 초하루 왕이 조원전에 나와 백관의 하례를 받았다. 전각은 기록에 있으나 터는 찾지 못했다. 여기의 자리와 크기, 평면은 추정이다.'
			)
		});

		// the court waits in rank order: purple, crimson, blue, yellow
		const ranks: [string, string, string, string][] = [
			['#7d1f6b', 'Daeachan', '대아찬', 'purple'],
			['#a3262e', 'Geupchan', '급찬', 'crimson'],
			['#2a4f96', 'Daenama', '대나마', 'blue'],
			['#c79a2c', 'Daesa', '대사', 'yellow']
		];
		ranks.forEach(([robe, en, ko], i) => {
			for (const sx of [-1, 1]) {
				if (i > 1 && sx < 0) return;
				person(
					`rank${i}${sx}`,
					en,
					ko,
					L(`Official in ${ranks[i][3]}`, '관원'),
					{ kind: 'official', robe, beard: i < 2, grey: i === 0 && sx > 0 },
					c.x + sx * (5.5 + i * 0.2),
					Y,
					z0 + 10 + i * 3.4,
					sx > 0 ? -Math.PI / 2 : Math.PI / 2,
					[
						[
							L('Purple for the first five ranks, by King Beopheung’s law. A hundred and thirty years and nobody has dared change the dye.', '법흥왕의 법으로 다섯째 관등까지는 자색이오. 백삼십 년 동안 물감 하나 바꾼 이가 없소.'),
							L('Crimson, and the ivory tablet with it. I stand behind the purple and in front of everyone else.', '비색에 아홀이오. 자색 뒤에, 그리고 나머지 모두의 앞에 서지요.'),
							L('Blue. I carry the tablets the crimson men sign.', '청색이오. 비색 어른들이 서명한 목간을 나르는 자리지요.'),
							L('Yellow, General. We are the ones who know where everything is kept.', '황색입니다, 장군. 물건이 어디 있는지 아는 건 저희뿐이지요.')
						][i]
					]
				);
			}
		});
		person(
			'bupmin',
			'Bupmin',
			'법민',
			L('Chunchu’s eldest son, twenty-five', '춘추의 맏아들, 스물다섯'),
			{ kind: 'official', robe: '#7d1f6b', height: 1.76, tablet: true },
			c.x - 12,
			Y,
			z1 - 14,
			Math.PI / 2,
			[
				L('Uncle. I counted the steps of the Tang hall when I was in Chang’an. Ours has fewer and I like it better.', '숙부님. 장안에서 그 전각의 계단을 세어 봤습니다. 우리 것이 적은데, 저는 이쪽이 낫습니다.'),
				L('Father is at the ball yard pretending he is not waiting for you.', '아버님은 축국 마당에 계십니다. 숙부님을 기다리는 게 아닌 척하면서요.')
			]
		);
	});

	/* ---------------------------------------------------------- the inner palace */

	{
		const c = courts[1];
		enclose(c, Y);
		raise('inner-gate');
		const h = raise('naejeon');
		const hz = placed('naejeon').z;
		windBells(h);
		raise('inner-side');
		const f = h.floor;
		// a low sleeping platform, a screen, the zither on its stand, a small altar
		const [bx, bz] = h.place(-8.5, -2.6);
		cur.props.box('wood', 2.4, 0.4, 3.2, xf(bx, f, bz));
		cur.props.box('silkBlue', 2.2, 0.08, 3.0, xf(bx, f + 0.4, bz));
		cur.props.box('silkWhite', 0.5, 0.14, 1.2, xf(bx, f + 0.48, bz - 1.1));
		solid(bx, bz, 2.4, 3.2, f - 1, f + 0.48);
		const [zx, zz] = h.place(0, -3.2);
		table(zx, f, zz, 1.7, 0.5, 0.3);
		relic('zither', zx, f + 0.3, zz, 0, 2.2);
		const [ax, az] = h.place(8.6, -3.4);
		table(ax, f, az, 1.2, 0.7, 0.85);
		relic('buddha', ax, f + 0.85, az, 0, 2.4);
		lampStand(ax - 1, f, az + 0.3);
		lampStand(bx + 1.8, f, bz - 1);
		const [jx, jz] = h.place(4.5, 2.6);
		table(jx, f, jz, 1.3, 0.6, 0.6, 0, 'wood');
		relic('jar', jx, f + 0.6, jz, 0, 2);
		const [mx, mz] = h.place(-2.5, 1.5);
		person(
			'munhee',
			'Munhee',
			'문희',
			L('Chunchu’s wife, Yushin’s sister', '춘추의 아내, 유신의 누이'),
			{ kind: 'lady', robe: '#2f6b72', trim: '#e9c9c0', height: 1.62 },
			mx,
			f,
			mz,
			0.4,
			[
				L('Iron to a New Year audience again, brother. The queen will think we are at war. We are, I know.', '오라버니, 새해 하례에 또 갑옷이에요. 왕께서 전쟁이 난 줄 아시겠어요. 났지요, 알아요.'),
				L('You still tell people you tore that tie by accident. Twenty-five years, and I have never once seen you look sorry.', '아직도 그 옷고름을 실수로 밟았다고 하시지요. 스물다섯 해 동안 미안한 얼굴은 한 번도 못 봤어요.'),
				L('Take the ball away from my husband before he hurts his knee.', '무릎 다치기 전에 그이한테서 공 좀 빼앗으세요.')
			]
		);
		cur.landmarks.push({
			id: 'inner',
			en: 'Inner palace',
			ko: '내전',
			at: [c.x, h.ridge + 2.5, hz],
			basis: 'placed',
			note: L('The living quarters must have stood near the audience hall, but nothing of them has been identified. Building, rooms and furniture are ours; the objects in it are real types.', '거처는 정전 가까이 있었겠으나 확인된 것이 없다. 건물과 방, 가구는 추정이고, 놓인 물건은 실제 유물의 형식이다.')
		});
	}

	/* ---------------------------------------------------------- the scribes' office */

	// Gangmujeon rises on this plot in 677; until then it holds the office of scribes
	during({ to: 677 }, 'scribes-court', () => {
		const c = courts[2];
		enclose(c, Y);
		raise('scribes-gate');
		const h = raise('scribes');
		const hz = placed('scribes').z;
		const f = h.floor;
		for (let i = 0; i < 4; i++) {
			const [dx, dz] = h.place(-9.5 + i * 6.3, -0.8);
			table(dx, f, dz, 1.6, 0.7, 0.34, 0, 'wood');
			if (i === 0) relic('mokgan', dx - 0.2, f + 0.34, dz, 0.2, 2);
			if (i === 1) relic('inkstone', dx + 0.3, f + 0.34, dz, 0, 2);
			if (i === 3) relic('tou', dx, f + 0.34, dz, 0, 2);
			if (i === 2) lampStand(dx + 1.2, f, dz - 0.8, 0.8);
		}
		// shelves of bundled tablets along the back wall
		for (let i = 0; i < 5; i++) {
			const [sx, sz] = h.place(-11 + i * 5.5, -3.1);
			for (let s = 0; s < 4; s++) cur.props.box('wood', 2.4, 0.04, 0.4, xf(sx, f + 0.3 + s * 0.45, sz));
			for (const e of [-1, 1]) cur.props.box('wood', 0.05, 1.75, 0.4, xf(sx + e * 1.2, f, sz));
			for (let s = 0; s < 3; s++) for (let k = 0; k < 6; k++) if ((s + k + i) % 3) cur.props.box('wood', 0.26, 0.1 + ((k * 7) % 3) * 0.04, 0.3, xf(sx - 0.95 + k * 0.38, f + 0.34 + s * 0.45, sz), 0.4);
			solid(sx, sz, 2.4, 0.4, f, f + 1.75);
		}
		const [px, pz] = h.place(3.2, 0.4);
		person('scribe', 'Scribe', '서생', L('Clerk of the fourth colour', '황색 옷의 서리'), { kind: 'official', robe: '#c79a2c' }, px, f, pz, Math.PI, [
			L('Mind the ink, General. We write on pine. When a slip is wrong we shave it and write again, and the shavings go in the moat.', '먹 조심하십시오, 장군. 소나무 쪽에 씁니다. 틀리면 깎아 내고 다시 쓰고, 깎은 밥은 해자에 버리지요.'),
			L('Tallies of the six districts, levies from the villages, who brought what to which storehouse. Someone will dig all this up one day and think we were dull.', '여섯 부의 장부, 마을의 부역, 누가 어느 창고에 무엇을 들였는지. 언젠가 누가 이걸 파내 보고 우리가 따분했다고 하겠지요.')
		]);
		cur.landmarks.push({
			id: 'scribes',
			en: 'Scribes’ office',
			ko: '관청',
			at: [c.x, h.ridge + 2.5, hz],
			basis: 'excavated',
			note: L(
				'The plan is real: a building twelve bays by two, 28 m by 7.1 m, among seventeen found in the middle of the crescent with more than fifty inkstones. But those footings belong to the 8th century and later. The office of 651 under them is not yet read, so this is a real plan a century early.',
				'평면은 실제다. 정면 12칸, 측면 2칸, 28m×7.1m. 월성 한가운데서 찾은 건물 열일곱 동 가운데 하나로, 벼루가 쉰 점 넘게 함께 나왔다. 다만 그 터는 8세기 이후의 것이다. 그 아래 651년의 관청은 아직 읽지 못했으니, 한 세기 이른 자리에 놓은 실제 평면이다.'
			)
		});
	});

	/* ---------------------------------------------------------- the storehouse */

	{
		const c = courts[3];
		enclose(c, Y);
		raise('store-gate');
		const h = raise('storehouse');
		const hz = placed('storehouse').z;
		const f = h.floor;
		const put = (id: string, lx: number, lz: number, yaw = 0, hgt = 0.7) => {
			const [x, z] = h.place(lx, lz);
			table(x, f, z, 1.2, 0.6, hgt, yaw, 'wood');
			relic(id, x, f + hgt, z, yaw, 1.9);
		};
		put('sword', -3.2, -2.4);
		put('boat', 0, -2.5);
		put('face', 3.2, -2.4);
		put('tile', 3.6, 0.6, Math.PI / 2);
		const [sx, sz] = h.place(-4.4, 0.6);
		relic('shield', sx, f, sz, Math.PI / 2, 2);
		for (let k = 0; k < 4; k++) {
			const [jx, jz] = h.place(-3.6 + k * 0.8, 2.3);
			bigJar(jx, f, jz, 0.8 + (k % 2) * 0.15);
		}
		const [lx, lz] = h.place(1.2, 1.6);
		lampStand(lx, f, lz);
		cur.landmarks.push({
			id: 'store',
			en: 'Storehouse',
			ko: '창고',
			at: [c.x, h.ridge + 2.5, hz],
			// from 680 the stage calls it by the name the annals give the treasury
			era: { to: 680 },
			basis: 'placed',
			note: L('The Samguk Yusa names a palace treasury, Cheonjongo, in 682; where it stood is unknown and this one is ours. The pieces inside are excavated: the shield and boat from this moat, the tiles from the palace and Yeongmyosa.', '삼국유사에 682년 천존고라는 궁중 창고가 나오나 자리는 모른다. 이 창고는 추정이다. 안의 물건은 발굴품이다. 방패와 배는 이 해자에서, 기와는 궁과 영묘사에서 나왔다.')
		});
	}

	/* ---------------------------------------------------------- kitchen yard and well */

	{
		const k = kitchen;
		const h = raise('kitchen');
		const f = h.floor;
		const [sx, sz] = h.place(-2.4, -2);
		cur.props.box('earth', 2.6, 0.75, 1.3, xf(sx, f, sz), 0.9);
		cur.props.box('black', 0.5, 0.4, 0.06, xf(sx - 0.6, f + 0.05, sz + 0.66));
		for (const o of [-0.6, 0.6]) {
			cur.props.cyl('iron', 0.3, 0.36, 0.16, xf(sx + o, f + 0.72, sz), 14);
			cur.props.cyl('wood', 0.37, 0.37, 0.04, xf(sx + o, f + 0.88, sz), 14);
		}
		cur.props.cyl('earth', 0.14, 0.12, 1.6, xf(sx + 1.5, f, sz - 0.3), 8);
		solid(sx, sz, 2.6, 1.3, f, f + 0.9);
		cur.lamps.push(new THREE.Vector3(sx - 0.6, f + 0.5, sz + 1));
		cur.spots.push({ kind: 'relic', x: sx, y: f, z: sz + 1.2, r: 2, relic: 'stove' });
		for (let i = 0; i < 6; i++) bigJar(k.x + 6 + (i % 3) * 0.95, Y, k.z - 9 + Math.floor(i / 3) * 1.0, 0.9 + (i % 2) * 0.2, i % 2 ? 'clay' : 'stoneware');
		// the well: a stone shaft under a square timber curb
		const wx = k.x + 8;
		const wz = k.z + 5;
		cur.props.cyl('courses', 0.95, 0.95, 0.5, xf(wx, Y, wz), 16, true);
		cur.props.cyl('black', 0.8, 0.8, 0.02, xf(wx, Y + 0.12, wz), 16);
		for (let s = 0; s < 4; s++) cur.props.box('timberDark', 2.3, 0.2, 0.22, xf(wx + Math.cos((s * Math.PI) / 2) * 1.02, Y + 0.5, wz + Math.sin((s * Math.PI) / 2) * 1.02, (s * Math.PI) / 2 + Math.PI / 2));
		world.cyl(wx, wz, 1.1, Y, Y + 0.7);
		cur.props.cyl('wood', 0.16, 0.13, 0.26, xf(wx + 1.5, Y, wz + 0.4), 10);
		cur.spots.push({ kind: 'relic', x: wx, y: Y, z: wz + 1.6, r: 2.2, relic: 'well' });
		const round: P2[] = [
			[k.x - 4, k.z + 2],
			[wx - 1.6, wz + 0.5],
			[k.x + 4, k.z - 6],
			[k.x - 4, k.z - 2]
		];
		person('cook', 'Kitchen maid', '부엌 시녀', L('Palace servant', '궁의 시녀'), { kind: 'servant', robe: '#d9d2bf', trim: '#5a5245', height: 1.58 }, round[0][0], Y, round[0][1], 0, [L('Rice for three hundred by noon, my lord, and the well rope has frozen twice already.', '정오까지 삼백 명분 밥입니다, 나리. 두레박 줄이 벌써 두 번 얼었어요.')], round);
		cur.landmarks.push({ id: 'kitchen', en: 'Kitchen and well', ko: '부엌과 우물', at: [k.x, Y + 8, k.z], basis: 'placed', note: L('Placed. The hearth, cauldrons, jars and stone-lined well follow excavated Silla examples; their spot in the palace does not.', '자리는 추정. 부뚜막과 솥, 독, 돌우물은 신라 유적에서 나온 형식을 따랐다.') });
	}

	/* ---------------------------------------------------------- Ongmunji */

	{
		// the pond where frogs gathered in the winter of 636: a stone-kerbed pool and a small open pavilion
		const rx = 15;
		const rz = 10;
		cur.props.add('courses', new THREE.CylinderGeometry(1, 1, 0.5, 40, 1, true).scale(rx + 0.5, 1, rz + 0.5), xf(pond.x, Y - 0.05, pond.z + 2));
		cur.props.add('courses', new THREE.RingGeometry(0.955, 1.04, 40).rotateX(-Math.PI / 2).scale(rx + 0.5, 1, rz + 0.5), xf(pond.x, Y + 0.2, pond.z + 2));
		cur.props.add('earth', new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(rx, 1, rz), xf(pond.x, Y - 0.28, pond.z + 2));
		const water = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(rx, 1, rz), mats.water);
		water.position.set(pond.x, Y + 0.06, pond.z + 2);
		cur.group.add(water);
		disposables.push(water.geometry);
		for (let i = 0; i < 40; i++) {
			const a = (i / 40) * Math.PI * 2;
			world.cyl(pond.x + Math.cos(a) * (rx + 0.5), pond.z + 2 + Math.sin(a) * (rz + 0.5), 1.2, Y - 1, Y + 0.24);
		}
		raise('ongmun-pavilion');
		cur.landmarks.push({ id: 'ongmun', en: 'Ongmunji', ko: '옥문지', at: [pond.x, Y + 8, pond.z], era: { from: 632 }, basis: 'recorded', note: L('In the winter of 636 frogs gathered at this pond and Queen Seondeok read it as an ambush in the west. The annals put the pond west of the palace; where exactly is not known, so this spot is ours.', '636년 겨울 이 못에 개구리가 모여들자 선덕왕은 서쪽의 매복을 읽어 냈다. 기록은 궁 서쪽이라 했을 뿐, 정확한 자리는 모른다. 이 자리는 추정이다.') });
	}

	/* ---------------------------------------------------------- lesser offices */

	offices.forEach((c, i) => {
		const court = () => {
			enclose(c, Y);
			for (const h of officeHalls(c, i)) hall(h.x, Y, h.z, h.yaw, h.spec, h.name);
		};
		// Sungnyejeon takes the third plot in 698
		if (i === 2) during({ to: 698 }, 'office-court2', court);
		else court();
	});
	if (offices.length) {
		const o = offices[Math.floor(offices.length / 2)];
		cur.landmarks.push({ id: 'offices', en: 'Offices', ko: '관아', at: [o.x, Y + 12, o.z], basis: 'placed', note: L('The plateau was crowded with walled office courts; the dig in the middle of the crescent shows how dense. These particular courts are placed to fill the ground, not found.', '성 안은 담장 두른 관아로 빽빽했다. 한가운데 발굴이 그 밀도를 보여 준다. 여기 놓인 낱낱의 관아는 자리를 채운 추정이다.') });
	}

	/* ---------------------------------------------------------- gates in the rampart */

	for (const gt of GATES) {
		const y = INNER + 0.05;
		const east = gt.id === 'east';
		const h = hall(
			gt.at[0],
			y,
			gt.at[1],
			gt.yaw,
			{
				bays: east ? [4.4] : [3.4, 4.4, 3.4],
				depth: [3, 3],
				colH: 4.2,
				base: 0.4,
				rank: 'office',
				roof: 'hipgable',
				chimi: true,
				faces: { s: east ? 'door' : ['wall', 'door', 'wall'], n: 'open', e: 'wall', w: 'wall' },
				steps: []
			},
			`gate-${gt.id}`
		);
		// the gatehouse is Blender's (scripts/blender/wolseong-gate.py, the west model serves the river gate too);
		// the code hall keeps its solids, doors and place on the map, and shows until the glb arrives
		swapGlb(h.group, `/models/scenes/wolseong-gate-${east ? 'east' : 'west'}.glb`, {
			done: (m) => {
				m.position.set(gt.at[0], y, gt.at[1]);
				m.rotation.y = gt.yaw;
			}
		});
		const ox = Math.sin(gt.yaw);
		const oz = Math.cos(gt.yaw);
		for (const s of [-1, 1]) {
			brazier(gt.at[0] - ox * 5 + oz * s * 3.2, land.height(gt.at[0] - ox * 5, gt.at[1] - oz * 5), gt.at[1] - oz * 5 - ox * s * 3.2);
			person(`guard-${gt.id}${s}`, 'Gate guard', '문지기', L('Soldier of the palace guard', '시위부 군사'), { kind: 'guard', robe: '#2a3d6a', spear: true, height: 1.74 }, gt.at[0] - ox * 3.4 + oz * s * 4.6, land.height(gt.at[0] - ox * 3.4 + oz * s * 4.6, gt.at[1] - oz * 3.4 - ox * s * 4.6), gt.at[1] - oz * 3.4 - ox * s * 4.6, gt.yaw + Math.PI, [
				s > 0
					? L('The gate is yours, General. Mind the slope; the wall is older than anyone’s grandfather.', '문은 장군의 것입니다. 비탈 조심하십시오. 이 성은 누구의 할아버지보다도 오래됐습니다.')
					: L('Nothing moves on the moat but ducks and whatever the scribes throw in.', '해자에는 오리하고, 서생들이 버리는 것 말고는 움직이는 게 없습니다.')
			]);
		}
		const info: Record<string, [string, string, Basis, Line]> = {
			west: ['West gate', '서문', 'excavated', L('A gate site was found in the west wall, with the sacrifice in the footing beside it. The timber gatehouse over it is ours.', '서성벽에서 문터가 확인됐고, 그 곁 기초에서 인신공희가 나왔다. 위의 문루는 추정이다.')],
			south: ['River gate', '남문', 'placed', L('Placed. A way down to the stream must have existed on this side; where is not known.', '추정. 남천으로 내려가는 길이 이쪽에 있었겠으나 자리는 모른다.')],
			east: ['East gate', '동문', 'excavated', L('Dug in 1979: one bay across and two deep, as built here, with a moat outside. The roof is ours.', '1979년 발굴. 정면 한 칸, 측면 두 칸이며 여기도 그렇게 지었다. 밖에 해자가 있었다. 지붕은 추정이다.')]
		};
		const [en, ko, basis, note] = info[gt.id];
		cur.landmarks.push({ id: `gate-${gt.id}`, en, ko, at: [gt.at[0], h.ridge + 2, gt.at[1]], basis, note });
	}
	{
		// just inside the west gate: the guard house, and the stone that marks what lies under the wall
		const w = GATES[0];
		const ix = -Math.sin(w.yaw);
		const iz = -Math.cos(w.yaw);
		const gx = w.at[0] + ix * 26 + iz * 22;
		const gz = w.at[1] + iz * 26 - ix * 22;
		const gy = land.height(gx, gz);
		const h = hall(gx, gy, gz, w.yaw + Math.PI, GUARDHOUSE, 'guardhouse');
		const [rx, rz] = h.place(-3.2, -2.2);
		table(rx, h.floor, rz, 1.2, 0.5, 0.7, h.yaw, 'wood');
		const [lx, lz] = h.place(2.6, -1.6);
		lampStand(lx, h.floor, lz);
		const mx = w.at[0] + ix * 13 - iz * 12;
		const mz = w.at[1] + iz * 13 + ix * 12;
		relic('sacrifice', mx, land.height(mx, mz), mz, 0.4, 2.6);
		cur.landmarks.push({
			id: 'rampart',
			en: 'The rampart',
			ko: '성벽',
			at: [w.at[0] + ix * 4, INNER + 12, w.at[1] + iz * 40],
			basis: 'survey',
			note: L(
				'The crescent is real and its outline here is surveyed: about 890 m east to west and 260 m north to south. Excavation of the west wall dates the building to the mid-4th to early 5th century.',
				'초승달 모양은 실제이고 윤곽은 측량을 따랐다. 동서 약 890m, 남북 약 260m. 서성벽 발굴로 축조 시기는 4세기 중엽에서 5세기 초로 밝혀졌다.'
			)
		});
	}

	/* ---------------------------------------------------------- the ball yard */

	const ball: Ball = { x: yard.x + 2, y: Y + 0.4, z: yard.z + 1, vx: 0, vy: 0, vz: 0, r: 0.11, spin: 0, rest: false };
	const ballMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 2), new THREE.MeshStandardMaterial({ color: '#b98a56', roughness: 0.9, flatShading: true }));
	ballMesh.castShadow = true;
	cur.group.add(ballMesh);
	{
		for (const sx of [-1, 1]) for (const sz of [-1, 1]) cur.props.box('wood', 0.12, 1, 0.12, xf(yard.x + sx * (yard.w / 2 - 0.5), Y, yard.z + sz * (yard.d / 2 - 0.5)));
		banner(yard.x - yard.w / 2 - 1, Y, yard.z - 4, 'silkBlue', 5);
		banner(yard.x + yard.w / 2 + 1, Y, yard.z + 4, 'silkWhite', 5);
		person(
			'chunchu',
			'Kim Chunchu',
			'김춘추',
			L('Ichan of Silla, forty-eight', '신라의 이찬, 마흔여덟'),
			{ kind: 'official', robe: '#8d1c6c', trim: '#f2ead8', beard: true, tablet: true, height: 1.74 },
			yard.x - 4,
			Y - 0.05,
			yard.z - 2,
			Math.PI / 3,
			[
				L('There you are, brother. Kick it. I have tied my robe twice this time, so tread where you like.', '오셨습니까, 형님. 차 보시지요. 이번에는 옷고름을 두 번 묶어 뒀으니 마음껏 밟으십시오.'),
				L('Baekje has forty of our forts and I came home from Chang’an with a hat. I know what you think of the hat. A fleet comes with it.', '백제가 우리 성 마흔을 가져갔는데 저는 장안에서 모자 하나를 들고 왔지요. 형님이 그 모자를 어찌 보시는지 압니다. 그 모자에는 수군이 딸려 옵니다.'),
				L('Walk the wall before you go in. You have kept it for us these thirty years. Look at what you kept.', '들어가시기 전에 성벽을 한 바퀴 도십시오. 형님이 서른 해를 지킨 것입니다. 눈으로 한번 보셔야지요.')
			]
		);
		for (const s of [-1, 1]) {
			person(`hwarang${s}`, 'Hwarang', '화랑', L('Flower youth', '화랑'), { kind: 'official', robe: s > 0 ? '#2a4f96' : '#c79a2c', height: 1.66, skin: '#e8c4a0' }, yard.x + 6 + s * 2, Y - 0.05, yard.z + s * 5, -Math.PI / 2 + s * 0.4, [
				s > 0 ? L('You told us a ball is a battlefield you can carry, General. The Ichan says you just like to win.', '공은 들고 다니는 싸움터라 하셨지요, 장군. 이찬께서는 장군이 그냥 이기는 걸 좋아하신답니다.') : L('Keep it off the ground, General! Feet, knees, shoulders. Not the hands.', '땅에 떨어뜨리지 마십시오, 장군! 발, 무릎, 어깨로. 손은 안 됩니다.')
			]);
		}
		cur.spots.push({ kind: 'relic', x: yard.x + yard.w / 2 - 2, y: Y, z: yard.z - yard.d / 2 + 2, r: 2.4, relic: 'ball' });
		cur.props.box('wood', 0.5, 0.35, 0.5, xf(yard.x + yard.w / 2 - 2, Y - 0.05, yard.z - yard.d / 2 + 2));
		cur.landmarks.push({ id: 'yard', en: 'Ball yard', ko: '축국 마당', at: [yard.x, Y + 8, yard.z], basis: 'recorded', note: L('The game is recorded: Yushin and Chunchu played chukguk, and the torn robe tie made a marriage. That was in front of Yushin’s house, about 626. A yard inside the palace is our invention.', '놀이는 기록에 있다. 유신과 춘추가 축국을 했고, 뜯긴 옷고름이 혼인이 됐다. 그것은 626년쯤 유신의 집 앞이었다. 궁 안의 마당은 창작이다.') });
	}

	/* ---------------------------------------------------------- beyond the wall */

	// Cheomseongdae: 27 courses of dressed granite on a square base, a window to the south, a square frame on top
	during({ from: 647 }, 'cheomseongdae', () => {
		const [cx, cz] = SURVEY.cheomseongdae;
		const y = land.height(cx, cz);
		// the Blender tower (scripts/blender/cheomseongdae.py): true size, window to +z (south), origin on the ground at its centre
		placeGlb(cur.group, '/models/sites/cheomseongdae.glb', cx, y, cz);
		world.cyl(cx, cz, 2.55, y, y + 9);
		cur.landmarks.push({ id: 'cheomseongdae', en: 'Cheomseongdae', ko: '첨성대', at: [cx, y + 12, cz], basis: 'standing', note: L('Still standing where it was built in Queen Seondeok’s reign (632–647): 27 courses, about 9.2 m, a window facing south. Four years old in 651.', '선덕왕 때(632–647) 세운 자리에 지금도 서 있다. 27단, 높이 약 9.2m, 남쪽으로 창이 났다. 651년에는 지은 지 네댓 해.') });
	});

	{
		const gc = gyerim.pts.reduce((a, p) => [a[0] + p[0] / gyerim.pts.length, a[1] + p[1] / gyerim.pts.length], [0, 0]);
		cur.landmarks.push({ id: 'gyerim', en: 'Gyerim', ko: '계림', at: [gc[0], 22, gc[1]], basis: 'survey', note: L('The grove where the gold box holding Kim Alji was found, in the story of Chunchu’s own clan. The wood is real and still there.', '김알지가 든 금궤를 찾았다는 숲. 춘추의 집안이 시작된 이야기다. 숲은 실제이고 지금도 있다.') });
		const m0 = nearestOnPath(resample(chaikin(crest.pts, 1, true), 8, true), 40, -260).p;
		cur.landmarks.push({ id: 'moat', en: 'Pond moats', ko: '해자', at: [m0[0], 8, m0[1] - 30], era: { to: 680 }, basis: 'excavated', note: L('In 651 the north foot of the wall is a chain of dug ponds, in use from the 4th to the 7th century. The stone-lined moats tourists see came after unification. Tablets, figurines, a shield and a model boat lay in this mud.', '651년 성벽 북쪽 기슭은 땅을 파서 만든 못이 줄지어 있었다. 4세기에서 7세기까지 썼다. 돌로 쌓은 해자는 통일 뒤의 것이다. 목간과 토우, 방패, 배 모형이 이 뻘에 있었다.') });
		cur.landmarks.push({ id: 'tumuli', en: 'Royal tumuli', ko: '대릉원', at: [tombs[0].at[0], 30, tombs[0].at[1]], basis: 'survey', note: L('The mounded tombs of the 4th to 6th centuries, placed from survey. The gold crowns are already under them in 651 and nobody alive has seen one.', '4–6세기의 돌무지덧널무덤. 위치는 측량을 따랐다. 금관은 651년에 이미 그 아래 묻혀 있어, 살아 있는 누구도 본 적이 없다.') });
	}

	/* ---------------------------------------------------------- servants on the walk */

	{
		const loop = resample(main, 14, false).filter(([x]) => x > -380 && x < 330);
		const there = loop.map(([x, z]) => [x, z + 1.6] as P2);
		const back = [...loop].reverse().map(([x, z]) => [x, z - 1.6] as P2);
		const round = [...there, ...back];
		const walkers: [Dress, Line][] = [
			[{ kind: 'servant', robe: '#d9d2bf', trim: '#5a5245' }, L('Charcoal for the queen’s braziers, my lord.', '왕의 화로에 넣을 숯입니다, 나리.')],
			[{ kind: 'official', robe: '#2a4f96' }, L('Tablets for the Ministry of War. They want the count of spears again.', '병부로 가는 목간입니다. 창 수를 또 세라 하십니다.')],
			[{ kind: 'monk', robe: '#6b5a48', trim: '#8a7a66' }, L('From Hwangnyongsa, General. The pagoda has nine storeys for nine enemies. I notice we still have all nine.', '황룡사에서 왔습니다, 장군. 탑이 아홉 층인 것은 아홉 적 때문인데, 보아하니 아홉이 다 그대로군요.')],
			[{ kind: 'lady', robe: '#8a5a9a', trim: '#e9c9c0', height: 1.6 }, L('Lady Munhee asks whether you have eaten.', '문희 마님께서 진지는 드셨는지 물으십니다.')]
		];
		walkers.forEach(([dress, line], i) => {
			const n = person(`walker${i}`, ['Servant', 'Clerk', 'Monk', 'Court lady'][i], ['하인', '서리', '승려', '궁녀'][i], L('On the main walk', '큰길에서'), dress, round[0][0], Y, round[0][1], 0, [line], round);
			n.u = (i / walkers.length) * 0.97;
		});
	}

	/* ---------------------------------------------------------- trees */

	{
		const spots2: { x: number; y: number; z: number; s: number; pine: boolean }[] = [];
		// wet in some year: the pit moats, the stone moat that follows them, the pond, the stream
		const everWet = (x: number, z: number) => waterAt(x, z, 600) > -100 || waterAt(x, z, 700) > -100;
		const free = (x: number, z: number, pad: number) => !taken.some((t) => Math.abs(x - t.x) < t.w / 2 + pad && Math.abs(z - t.z) < t.d / 2 + pad) && !lanes.some((l) => distanceToPath(l.pts, x, z) < l.w / 2 + 2) && !GATES.some((g) => Math.hypot(x - g.at[0], z - g.at[1]) < 22);
		const ib = interior.box;
		for (let k = 0; k < 1400 && spots2.length < 190; k++) {
			const x = ib.minX + rand() * (ib.maxX - ib.minX);
			const z = ib.minZ + rand() * (ib.maxZ - ib.minZ);
			if (interior.signed(x, z) < 4 || !free(x, z, 4)) continue;
			spots2.push({ x, y: land.height(x, z), z, s: 0.8 + rand() * 0.7, pine: rand() > 0.55 });
		}
		const gb = gyerim.box;
		for (let k = 0; k < 900 && spots2.length < 400; k++) {
			const x = gb.minX + rand() * (gb.maxX - gb.minX);
			const z = gb.minZ + rand() * (gb.maxZ - gb.minZ);
			if (!gyerim.contains(x, z)) continue;
			spots2.push({ x, y: land.height(x, z), z, s: 1 + rand() * 0.9, pine: false });
		}
		for (let k = 0; k < 2600 && spots2.length < 640; k++) {
			const x = -690 + rand() * 1380;
			const z = -510 + rand() * 980;
			const sd = crest.signed(x, z);
			if (sd > -3 || sd < -34 || everWet(x, z) || land.height(x, z) < -0.5 || !free(x, z, 0)) continue;
			spots2.push({ x, y: land.height(x, z), z, s: 0.8 + rand() * 0.8, pine: rand() > 0.35 });
		}
		for (const t of spots2) world.cyl(t.x, t.z, 0.3 * t.s, t.y - 1, t.y + 4 * t.s);
		// undergrowth at the feet of the trees, and field stones on the banks and in the open ground
		const shrubs: Plant[] = [];
		const rocks: Plant[] = [];
		const dry = (x: number, z: number) => !everWet(x, z) && land.height(x, z) > -0.4;
		for (const t of spots2) {
			const n = rand() < 0.5 ? 1 : rand() < 0.5 ? 2 : 0;
			for (let i = 0; i < n; i++) {
				const a = rand() * 6.28;
				const d = (1.6 + rand() * 3.4) * t.s;
				const x = t.x + Math.cos(a) * d;
				const z = t.z + Math.sin(a) * d;
				if (dry(x, z) && free(x, z, 1.5)) shrubs.push({ x, y: land.height(x, z), z, s: 0.7 + rand() * 0.9 });
			}
		}
		for (let k = 0; k < 2400 && rocks.length < 260; k++) {
			const x = -690 + rand() * 1380;
			const z = -510 + rand() * 980;
			const sd = crest.signed(x, z);
			if ((sd > 2 && interior.signed(x, z) < 6) || sd < -60 || !dry(x, z) || !free(x, z, 2)) continue;
			const s = 0.25 + rand() * rand() * 1.1;
			rocks.push({ x, y: land.height(x, z), z, s });
			if (s > 0.6) world.cyl(x, z, s * 0.75, land.height(x, z) - 1, land.height(x, z) + s * 0.34);
		}
		const flora = buildFlora(mats, spots2, shrubs, rocks);
		disposables.push(flora);
		flora.group.userData.layer = 'nature';
		cur.group.add(flora.group);
	}

	for (const set of sets) {
		set.group.add(set.props.build(mats, set.range ? `${set.group.name}:props` : 'props'));
		if (!set.wallBays.length) continue;
		const code = set.walls.build(mats, set.range ? `${set.group.name}:walls` : 'walls');
		set.group.add(code);
		instanceGlb(set.group, '/models/scenes/wolseong-court-wall.glb', set.wallBays, { code });
	}

	/* ---------------------------------------------------------- the year */

	const doors: Door[] = [];
	const lamps: THREE.Vector3[] = [];
	const bells: Bell[] = [];
	const banners: Banner[] = [];
	const spots = sets.flatMap((s) => s.spots);
	const npcs = sets.flatMap((s) => s.npcs);
	const landmarks = sets.flatMap((s) => s.landmarks);
	const plan = sets.flatMap((s) => s.plan);
	for (const set of sets) {
		for (const lm of set.landmarks) {
			const from = Math.max(set.range?.from ?? -Infinity, lm.era?.from ?? -Infinity);
			const to = Math.min(set.range?.to ?? Infinity, lm.era?.to ?? Infinity);
			if (from > -Infinity || to < Infinity) lm.years = { ...(from > -Infinity ? { from } : {}), ...(to < Infinity ? { to } : {}) };
		}
	}
	let year = NaN;

	const setYear = (next: number) => {
		if (next === year) return;
		year = next;
		land.year = next;
		doors.length = lamps.length = bells.length = banners.length = 0;
		for (const set of sets) {
			const on = !set.range || eraActive(set.range, next);
			for (const sd of set.solids) sd.on = on;
			// a door's own bar stands only while the door is shut
			for (const d of set.doors) d.solid.on = on && d.swing < 0.25;
			for (const sp of set.spots) sp.gone = !on;
			for (const n of set.npcs) {
				n.gone = !on;
				if (!on) n.fig.root.visible = false;
			}
			for (const lm of set.landmarks) lm.gone = !on || (!!lm.era && !eraActive(lm.era, next));
			for (const it of set.plan) it.gone = !on;
			if (!on) continue;
			doors.push(...set.doors);
			lamps.push(...set.lamps);
			bells.push(...set.bells);
			banners.push(...set.banners);
		}
		// the ball lies in the yard only while there is someone to play
		ballMesh.visible = eraActive(folk.range!, next);
	};
	setYear(host.year);

	/* ---------------------------------------------------------- the grounds' own life */

	const doorMat = mats.door as THREE.MeshStandardMaterial;
	doorMat.emissiveMap = doorMat.map;
	doorMat.emissive.set('#000000');
	const sunCol = new THREE.Color(1, 1, 1);
	const ambCol = new THREE.Color(0.3, 0.3, 0.3);

	for (const n of npcs) {
		if (!n.path) continue;
		let l = 0;
		for (let i = 0; i < n.path.length; i++) l += Math.hypot(n.path[(i + 1) % n.path.length][0] - n.path[i][0], n.path[(i + 1) % n.path.length][1] - n.path[i][1]);
		n.len = l;
	}

	const stepPerson = (n: Npc, dt: number, eye: { x: number; y: number; z: number }, who: Company | null) => {
		// with a walker in the grounds the court minds him; without one it only has to be seen
		const dx = (who ? who.x : eye.x) - n.x;
		const dz = (who ? who.z : eye.z) - n.z;
		const d = Math.hypot(dx, dz);
		const seen = who ? d < 90 : Math.hypot(eye.x - n.x, eye.y - n.y, eye.z - n.z) < 220;
		n.fig.root.visible = seen;
		if (!seen && !n.path) return;
		let speed = 0;
		const speaking = !!who && who.speaking === n;
		if (n.path && !speaking && (!who || d > 1.6)) {
			const total = n.len!;
			n.u = ((n.u ?? 0) + (n.speed! * dt) / total) % 1;
			let want = n.u * total;
			const p = n.path;
			for (let i = 0; i < p.length; i++) {
				const a = p[i];
				const b = p[(i + 1) % p.length];
				const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
				if (want <= l) {
					n.x = a[0] + ((b[0] - a[0]) * want) / l;
					n.z = a[1] + ((b[1] - a[1]) * want) / l;
					n.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
					break;
				}
				want -= l;
			}
			n.y = land.height(n.x, n.z);
			speed = n.speed!;
			if (n.spot) {
				n.spot.x = n.x;
				n.spot.y = n.y;
				n.spot.z = n.z;
			}
		}
		if (!seen) return;
		const r = n.fig.root;
		r.position.set(n.x, n.y, n.z);
		let yaw = n.yaw;
		// a courtier turns to whoever comes close
		if (who && d < 4.5 && (speed === 0 || speaking)) yaw = Math.atan2(dx, dz);
		let dy = yaw - r.rotation.y;
		dy = Math.atan2(Math.sin(dy), Math.cos(dy));
		r.rotation.y += dy * Math.min(1, dt * (speed ? 8 : 3));
		// and the head follows before the feet do
		let look: number | undefined;
		if (who && d < 9) {
			look = Math.atan2(dx, dz) - r.rotation.y;
			look = Math.atan2(Math.sin(look), Math.cos(look));
			if (Math.abs(look) > 1.5) look = undefined;
		}
		if (d < 70 || !who) n.fig.animate(dt, { speed, air: 0, talk: speaking, bow: speaking && who!.bow > 0 ? who!.bow * 0.6 : 0, look });
	};

	const s0 = nearestOnPath(main, GATES[0].at[0] + 34, GATES[0].at[1]).p;
	return {
		group,
		mats,
		land,
		world,
		grass,
		doors,
		lamps,
		bells,
		banners,
		spots,
		npcs,
		landmarks,
		plan,
		ball,
		ballMesh,
		start: { x: s0[0], z: s0[1], yaw: Math.PI / 2 },
		get year() {
			return year;
		},
		setYear,
		setNight(k) {
			doorMat.emissive.set('#ffb468').multiplyScalar(Math.max(0, Math.min(1, k)) * 0.85);
		},
		setGrassLight(sun, amb) {
			sunCol.copy(sun);
			ambCol.copy(amb);
		},
		tick(t, dt, eye, company = null) {
			wind.value = t;
			mats.ripple.offset.set(t * 0.012, t * 0.02);
			const wx = 1.6 + Math.sin(t * 0.23) * 0.9;
			const wz = 0.7 + Math.cos(t * 0.31) * 0.6;
			for (const b of banners) {
				if (Math.hypot(b.cloth.origin[0] - eye.x, b.cloth.origin[1] - eye.y, b.cloth.origin[2] - eye.z) > 260) continue;
				b.cloth.step(dt, t, wx, wz);
				b.mesh.geometry.attributes.position.needsUpdate = true;
				b.mesh.geometry.computeVertexNormals();
			}
			for (const b of bells) {
				b.swing = Math.sin(t * 2.2 + b.phase) * 0.22 + Math.sin(t * 5.1 + b.phase * 2) * 0.08;
				b.pivot.rotation.set(b.swing, 0, b.swing * 0.6);
			}
			for (const d of doors) swingDoor(d, dt);
			for (const n of npcs) if (!n.gone) stepPerson(n, dt, eye, company);
			// the lawn follows whoever is in it; from the air the painted ground is enough
			const cx = company ? company.x : eye.x;
			const cz = company ? company.z : eye.z;
			grass.update(cx, cz, t, sunCol, ambCol);
		},
		dispose() {
			land.dispose();
			grass.dispose();
			for (const d of disposables) d.dispose();
			group.traverse((o) => {
				const mm = o as THREE.Mesh;
				if (mm.isMesh && mm.geometry) mm.geometry.dispose();
			});
			(ballMesh.material as THREE.Material).dispose();
			mats.dispose();
		}
	};
}

export { RELICS };
