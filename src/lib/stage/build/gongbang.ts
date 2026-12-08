import { fbm, noise, smoothstep, distanceToPath, chaikin, type P2, type Bounds } from './geo';
import { at, box, cylinder, hall, court, ribbon, stoneWall, gateOnWall, pavedCourt, stoneLantern, woodPagoda, stonePagoda, type Builder, type Mat } from './kit';
import { type Ground } from './terrain';
import { lerp, mountainField, pick, startSite, assemble, scatterTrees, scatterCover } from './common';
import { banners, outwardOf, munru } from './fortress';
import { Folk } from './people';
import type { BuildOptions, Label, SiteBuild, View } from './types';

/*
 * The Royal Guilds of Baekje (궁중공방), the workshop quarter of Sabi under Busosan, in the 650s.
 *
 * Record: Baekje’s offices in the Zhou Shu include departments of wood (木部), blades (刀部), silk (綢部)
 * and works (司空部); the Nihon Shoki names Baekje temple carpenters, a master founder, tile masters and a
 * painter sent to Yamato in 588; at Gwanbuk-ri and Neungsan-ri in Buyeo the digs found workshop pits, a
 * casting tank (where the incense burner lay) and kilns. Invention: one walled quarter for the six
 * guilds, its plan, every building in it, and the guildmasters named on the labels.
 *
 * The plan: a south gate on the river road, an avenue north to the Overseer’s Hall at the foot of the
 * hill, three guild yards on each side of the avenue, each walled with its gate on the avenue and its
 * master’s hall at the back, and the Guild Quay on the river to the west, where the gifts are loaded.
 */

const NEAR: Bounds = { minX: -520, maxX: 520, minZ: -520, maxZ: 520 };
const Y0 = 8;
const AVENUE_X = 0;
const ROOF = { chimi: true, tint: '#5a6068' };
const ROOF_PLAIN = { chimi: false, tint: '#5a6068' };

/** The river along the west side, running south. */
const RIVER: P2[] = chaikin(
	[
		[-330, -700],
		[-300, -400],
		[-270, -150],
		[-275, 100],
		[-300, 350],
		[-360, 700]
	],
	2,
	false
);

/** The quarter's wall: a low rampart round the yards, the gate on the south. */
const WALL: P2[] = [
	[-200, -170],
	[200, -170],
	[200, 210],
	[-200, 210]
];

const mountains = mountainField([
	// Busosan behind, to the north; lower hills to the east
	{ x: 0, z: -520, rx: 420, rz: 260, h: 95, seed: 1.7 },
	{ x: 420, z: -300, rx: 300, rz: 300, h: 60, seed: 2.9 },
	{ x: 700, z: 400, rx: 500, rz: 500, h: 80, seed: 3.3 },
	{ x: -1200, z: 0, rx: 600, rz: 1400, h: 140, seed: 4.1 }
]);

const riverDist = (x: number, z: number) => distanceToPath(RIVER, x, z);

function height(x: number, z: number): number {
	let y = Y0 + fbm(x / 140, z / 140, 3) * 0.8 + mountains(x, z) * smoothstep(160, 420, Math.hypot(x, z - 20));
	const dr = riverDist(x, z);
	if (dr < 60) y = lerp(0.2, y, smoothstep(18, 60, dr));
	// the quarter is levelled
	if (Math.abs(x) < 215 && z > -185 && z < 225) y = lerp(y, Y0, 1 - smoothstep(0, 1, Math.max(Math.abs(x) - 205, -185 - z + 10, z - 215, 0) / 10));
	return y;
}

function makeGround(): Ground {
	const color = (x: number, z: number, y: number, slope: number): string => {
		const n = noise(x / 17, z / 17);
		if (riverDist(x, z) < 22) return n > 0 ? '#8a8a74' : '#9b977f';
		if (Math.abs(x) < 200 && z > -170 && z < 210) return n > 0.15 ? '#a99f86' : '#a0967c';
		if (slope > 0.6) return pick(['#7a766b', '#857f72'], (n + 1) / 2);
		if (y > 40) return pick(['#45633b', '#4d6c40', '#3f5d36'], (n + 1) / 2);
		return pick(['#6a9048', '#749a4e', '#628a43'], (n + 1) / 2);
	};
	const cover = (x: number, z: number, y: number, slope: number): number => {
		if ((Math.abs(x) < 215 && z > -185 && z < 225) || riverDist(x, z) < 30 || slope > 0.7) return 0;
		return smoothstep(10, 50, y) * 0.8 + 0.15;
	};
	return { height, color, cover };
}

/* ------------------------------------------------------------------ the guild yards */

type Yard = { id: string; en: string; ko: string; master: string; x: number; z: number; side: -1 | 1 };

const YARDS: Yard[] = [
	{ id: 'sword', en: 'The Sword Guild', ko: '도부', master: 'Gwangmo', x: -100, z: -95, side: -1 },
	{ id: 'founders', en: 'The Founders’ Guild', ko: '노반', master: 'Baek Yeonsu', x: -100, z: -5, side: -1 },
	{ id: 'tile', en: 'The Tile Masters', ko: '와박사', master: 'Manamun', x: -100, z: 85, side: -1 },
	{ id: 'builders', en: 'The Builders’ Guild', ko: '사공부', master: 'Abiji', x: 100, z: -95, side: 1 },
	{ id: 'silk', en: 'The Silk Guild', ko: '주부', master: 'Mojin', x: 100, z: -5, side: 1 },
	{ id: 'painters', en: 'The Painters’ Guild', ko: '화부', master: 'Insa', x: 100, z: 85, side: 1 }
];
const YW = 84;
const YD = 74;

/** Local frame of a yard: u runs from its gate (on the avenue) to its back wall; v across. */
function yardPoint(y: Yard, u: number, v: number): [number, number] {
	return [y.x - y.side * (YW / 2) + y.side * u, y.z + v];
}

function shed(b: Builder, x: number, z: number, rot: number, bays: number, colH = 3.4): number {
	return hall(b, at(x, Y0, z, rot), { bays: Array(bays).fill(3.4), depth: [3.2, 3.2], colH, base: 0.4, front: 'open', back: 'wall', sides: 'open', roof: ROOF_PLAIN }).ridge;
}

function chimney(b: Builder, x: number, z: number, h = 9): void {
	box(b, 'brick', at(x, Y0, z), 0, h / 2, 0, 1.6, h, 1.6, { bevel: 0.08 });
	box(b, 'dark', at(x, Y0, z), 0, h + 0.2, 0, 1.3, 0.4, 1.3);
}

function swordYard(b: Builder, y: Yard): void {
	// two long forge sheds facing each other, their chimneys over the hearths, anvils and quench troughs in front
	for (const v of [-20, 20]) {
		const [x, z] = yardPoint(y, 40, v);
		shed(b, x, z, v < 0 ? 0 : Math.PI, 5);
		for (const k of [-2, 0, 2]) {
			const cx = x + k * 3.4;
			chimney(b, cx, z - Math.sign(v) * 1.8, 12);
			box(b, 'brick', at(cx, Y0, z), 0, 0.6, 0, 1.8, 1.2, 1.4);
			box(b, 'dark', at(cx, Y0, z - Math.sign(v) * 4.5), 0, 0.45, 0, 0.5, 0.9, 0.35);
			box(b, 'water', at(cx + 1.4, Y0, z - Math.sign(v) * 5), 0, 0.55, 0, 1.6, 0.05, 0.6);
			box(b, 'wood', at(cx + 1.4, Y0, z - Math.sign(v) * 5), 0, 0.27, 0, 1.8, 0.55, 0.8);
		}
	}
	// charcoal in heaps, and racks of finished blades by the master's hall
	for (let i = 0; i < 6; i++) {
		const [x, z] = yardPoint(y, 14 + (i % 3) * 6, (i < 3 ? -1 : 1) * 8);
		cylinder(b, 'dark', at(x, Y0, z), 0, 0.45, 0, 0.2, 1.0, 0.9, 9);
	}
	for (let i = 0; i < 4; i++) {
		const [x, z] = yardPoint(y, 62, -9 + i * 6);
		box(b, 'wood', at(x, Y0, z), 0, 1.0, 0, 0.12, 2, 3);
		for (let k = 0; k < 6; k++) box(b, 'stone', at(x, Y0, z), 0.12, 1.1, -1.2 + k * 0.48, 0.03, 1.6, 0.05);
	}
}

function foundersYard(b: Builder, y: Yard): void {
	// the casting pit, sunk and timbered; a furnace with its bellows shed; a great bell in its frame
	const [px, pz] = yardPoint(y, 30, -10);
	box(b, 'dark', at(px, Y0, pz), 0, -0.6, 0, 10, 1.3, 7);
	box(b, 'wood', at(px, Y0, pz), 0, 0.15, 0, 10.6, 0.3, 0.4, { rot: 0 });
	for (const s of [-1, 1]) box(b, 'wood', at(px, Y0, pz + s * 3.5), 0, 0.15, 0, 10.6, 0.3, 0.4);
	box(b, 'water', at(px - 2, Y0, pz), 0, -0.2, 0, 4, 0.05, 4);
	const [fx, fz] = yardPoint(y, 30, 14);
	cylinder(b, 'brick', at(fx, Y0, fz), 0, 2.4, 0, 1.4, 2.2, 4.8, 14);
	cylinder(b, 'dark', at(fx, Y0, fz), 0, 4.9, 0, 0.9, 1.1, 0.4, 14);
	shed(b, fx + y.side * 7, fz + 2, Math.PI / 2, 2, 3);
	// the bell: a frame of two posts and a beam, a bronze bell, and the pagoda finial dish (노반) beside it
	const [bx, bz] = yardPoint(y, 48, 2);
	for (const s of [-1, 1]) box(b, 'timber', at(bx, Y0, bz + s * 2.6), 0, 3, 0, 0.5, 6, 0.5);
	box(b, 'timber', at(bx, Y0, bz), 0, 6, 0, 0.6, 0.6, 6.2);
	cylinder(b, 'gold', at(bx, Y0, bz), 0, 3.6, 0, 1.1, 1.5, 3, 20);
	cylinder(b, 'gold', at(bx, Y0, bz), 0, 5.25, 0, 0.5, 0.9, 0.5, 16);
	const [dx, dz] = yardPoint(y, 48, 14);
	box(b, 'stone', at(dx, Y0, dz), 0, 0.4, 0, 2.4, 0.8, 2.4);
	cylinder(b, 'gold', at(dx, Y0, dz), 0, 0.95, 0, 1.2, 0.8, 0.3, 18);
	for (let k = 0; k < 4; k++) cylinder(b, 'gold', at(dx, Y0, dz), 0, 1.3 + k * 0.55, 0, 0.55 - k * 0.07, 0.55 - k * 0.07, 0.18, 14);
}

function tileYard(b: Builder, y: Yard): void {
	// a climbing kiln (등요) up a ramp of earth: chambers stepping up, a firebox at the foot, a flue at the top
	const [kx, kz] = yardPoint(y, 30, -16);
	for (let i = 0; i < 7; i++) {
		const step = i * 0.9;
		box(b, 'earth', at(kx + y.side * (i * 3.4 - 10), Y0, kz), 0, step / 2, 0, 3.5, step + 0.01, 6);
		cylinder(b, 'brick', at(kx + y.side * (i * 3.4 - 10), Y0 + step, kz), 0, 0.9, 0, 2.6, 2.8, 1.8, 12);
	}
	chimney(b, kx + y.side * 14, kz, 6 + 6 * 0.9);
	// tiles and patterned bricks drying in stacks, the moulds on a bench
	for (let r = 0; r < 4; r++) {
		for (let c = 0; c < 5; c++) {
			const [x, z] = yardPoint(y, 16 + c * 7, 8 + r * 5);
			box(b, r % 2 ? 'tile' : 'brick', at(x, Y0, z), 0, 0.5, 0, 2.6, 1, 1.4);
			box(b, 'wood', at(x, Y0, z), 0, 1.05, 0, 2.9, 0.1, 1.7);
		}
	}
}

function buildersYard(b: Builder, y: Yard): void {
	// a wooden pagoda going up in its scaffolding: three storeys framed, the poles standing round it
	const [px, pz] = yardPoint(y, 34, -6);
	const h = woodPagoda(b, at(px, Y0, pz), 9, 3, 5.2);
	for (let i = -2; i <= 2; i++)
		for (const s of [-1, 1]) {
			cylinder(b, 'wood', at(px + i * 2.6, Y0, pz + s * 7.5), 0, (h + 6) / 2, 0, 0.13, 0.15, h + 6, 6);
			cylinder(b, 'wood', at(px + s * 7.5, Y0, pz + i * 2.6), 0, (h + 6) / 2, 0, 0.13, 0.15, h + 6, 6);
		}
	for (let k = 1; k <= 4; k++) {
		const ly = (k * (h + 6)) / 5;
		for (const s of [-1, 1]) {
			box(b, 'wood', at(px, Y0, pz + s * 7.5), 0, ly, 0, 15.5, 0.14, 0.14);
			box(b, 'wood', at(px + s * 7.5, Y0, pz), 0, ly, 0, 0.14, 0.14, 15.5);
		}
	}
	// a stone pagoda model at the master's door, and timber laid up to season
	const [sx, sz] = yardPoint(y, 62, 14);
	stonePagoda(b, at(sx, Y0, sz), 5, 2.4, 0.9);
	for (let r = 0; r < 3; r++)
		for (let c = 0; c < 6; c++) {
			const [x, z] = yardPoint(y, 14 + r * 1.1, 14 + c * 0.9);
			box(b, 'wood', at(x, Y0, z), 0, 0.4 + r * 0.01, 0, 0.8, 0.8, 0.8, { rot: 0 });
		}
	for (let c = 0; c < 8; c++) {
		const [x, z] = yardPoint(y, 20, 10 + c * 0.9);
		box(b, 'wood', at(x, Y0 + 0.8, z), 0, 0.4, 0, 12, 0.7, 0.7);
	}
}

function silkYard(b: Builder, y: Yard): void {
	// dye vats in rows, each its colour: the ranks’ purple, crimson and blue, and safflower and gardenia
	const dyes: Mat[] = ['purple', 'vermilion', 'blue', 'yellow', 'burgundy', 'orange'];
	for (let r = 0; r < 2; r++)
		for (let c = 0; c < 6; c++) {
			const [x, z] = yardPoint(y, 16 + c * 4.2, -20 + r * 5);
			cylinder(b, 'wood', at(x, Y0, z), 0, 0.55, 0, 1.1, 1.0, 1.1, 14);
			cylinder(b, dyes[(c + r * 2) % dyes.length], at(x, Y0, z), 0, 1.08, 0, 0.98, 0.98, 0.05, 14);
		}
	// drying racks: posts and rails, long lengths of dyed silk hung over them
	for (let r = 0; r < 3; r++) {
		const [x0, z0] = yardPoint(y, 18, 2 + r * 7);
		const [x1] = yardPoint(y, 48, 0);
		const mid = (x0 + x1) / 2;
		const len = Math.abs(x1 - x0);
		for (const xx of [x0, mid, x1]) box(b, 'wood', at(xx, Y0, z0), 0, 1.8, 0, 0.16, 3.6, 0.16);
		box(b, 'wood', at(mid, Y0, z0), 0, 3.55, 0, len, 0.1, 0.1);
		for (let k = 0; k < 7; k++) {
			const cx = Math.min(x0, x1) + 1.6 + k * ((len - 3.2) / 6);
			box(b, dyes[(k + r) % dyes.length], at(cx, Y0, z0), 0, 2.45, 0, 1.9, 2.2, 0.04);
		}
	}
	// the weaving hall: a long shed of looms
	const [wx, wz] = yardPoint(y, 40, 27);
	shed(b, wx, wz, Math.PI, 5, 3);
}

function paintersYard(b: Builder, y: Yard): void {
	// an open pavilion of painting tables, banners and screens drying, a lacquer store
	const [px, pz] = yardPoint(y, 30, -6);
	hall(b, at(px, Y0, pz, Math.PI / 2), { bays: [3.6, 4.2, 3.6], depth: [3.4, 3.4], colH: 3.8, base: 0.6, front: 'open', back: 'open', sides: 'open', roof: ROOF });
	for (let i = 0; i < 3; i++) box(b, 'wood', at(px, Y0 + 0.6, pz - 3.8 + i * 3.8), 0, 0.8, 0, 2.6, 0.1, 1.4);
	const paints: Mat[] = ['white', 'blue', 'vermilion', 'yellow', 'white', 'green'];
	for (let k = 0; k < 6; k++) {
		const [x, z] = yardPoint(y, 14 + k * 4.5, 16);
		box(b, 'wood', at(x, Y0, z), 0, 1.4, 0, 0.1, 2.8, 0.1);
		box(b, paints[k], at(x, Y0, z), 0, 1.7, 0.06, 2.6, 2.2, 0.04);
	}
	const [lx, lz] = yardPoint(y, 50, 20);
	shed(b, lx, lz, Math.PI, 2, 2.8);
}

/* ------------------------------------------------------------------ the site */

export function buildGongbang(_opts: BuildOptions): SiteBuild {
	const g = makeGround();
	const s = startSite('gongbang', g, { near: NEAR, cell: 3, far: 16000, farCell: 90, center: [0, 20], seed: 588 });
	const { b, forest, town, cover, rand } = s;
	const labels: Label[] = s.labels;
	const H = g.height;

	/* the river and its quay */
	b.push('water', ribbon(RIVER, 46, () => 0.9));
	const quay = { x: -238, z: 40 };
	box(b, 'stone', at(quay.x, 0, quay.z), 0, (Y0 + 0.2) / 2, 0, 24, Y0 + 0.2, 70, { bevel: 0.2 });
	for (let i = 0; i < 9; i++) {
		const z = quay.z - 28 + i * 7;
		box(b, 'wood', at(quay.x - 3 + (rand() - 0.5) * 6, Y0 + 0.2, z), 0, 0.6, 0, 1.4, 1.2, 1.4);
		if (i % 3 === 0) box(b, 'dark', at(quay.x + 5, Y0 + 0.2, z), 0, 0.5, 0, 1, 1, 1);
	}
	shed(b, quay.x + 4, quay.z + 18, Math.PI / 2, 4, 3.2);
	labels.push({ id: 'quay', en: 'The Guild Quay', ko: '공방 나루', at: [quay.x, Y0 + 14, quay.z], status: 'fictional', size: 50, note: 'Where the gifts are crated and loaded: swords for Wa, a founder and tile masters for Asuka-dera, a builder for Silla’s great pagoda' });

	/* the wall and the south gate */
	const out = outwardOf(WALL);
	const gateAt = gateOnWall(WALL, [AVENUE_X, 210], { closed: true, outward: out });
	stoneWall(b, WALL, H, { h: 4.5, t: 3, closed: true, outward: out, gaps: [{ at: gateAt.at, half: 8 }], step: 4 });
	const main = munru(b, at(gateAt.at[0], Y0 - 0.4, gateAt.at[1], gateAt.rot), { block: { w: 20, d: 10, h: 5.6, arch: 4 }, storeys: 1, red: true, bays: [3.4, 4.2, 3.4], depth: [3.2, 3.2], colH: 3.8 });
	labels.push({ id: 'gate', en: 'Gate of the Royal Guilds', ko: '공방문', at: [gateAt.at[0], Y0 + main.ridge + 5, gateAt.at[1]], status: 'fictional', note: 'The one way in from the river road. The guards are the king’s, not any clan’s' });

	/* the avenue and the Overseer’s Hall */
	b.push('paving', ribbon([[AVENUE_X, 205], [AVENUE_X, -120]], 12, () => Y0 + 0.08));
	for (let z = -110; z <= 190; z += 24) {
		stoneLantern(b, AVENUE_X - 8, Y0, z);
		stoneLantern(b, AVENUE_X + 8, Y0, z);
	}
	pavedCourt(b, AVENUE_X, -128, 60, 34, Y0 + 0.3, { axis: 4, lanterns: true });
	const ov = hall(b, at(AVENUE_X, Y0 + 1.2, -152), { bays: [4.2, 4.6, 5.4, 4.6, 4.2], depth: [4, 4.4, 4], colH: 5, base: 1.6, front: 'doors', back: 'wall', sides: 'wall', steps: ['s'], roof: ROOF });
	box(b, 'courses', at(AVENUE_X, Y0, -152), 0, 0.6, 0, 30, 1.2, 18);
	banners(b, [[AVENUE_X - 16, Y0, -136], [AVENUE_X + 16, Y0, -136]], 'yellow', 8);
	labels.push({
		id: 'overseer',
		en: 'The Overseer’s Hall',
		ko: '공방청',
		at: [AVENUE_X, Y0 + ov.ridge + 6, -152],
		status: 'fictional',
		size: 30,
		note: 'Where the crown keeps the guilds’ books. A prince of the Buyeo house sits here, not a clan elder: the guilds are the one estate the king does not share with the Eight Clans'
	});

	/* the six yards */
	const makers: Record<string, (b: Builder, y: Yard) => void> = { sword: swordYard, founders: foundersYard, tile: tileYard, builders: buildersYard, silk: silkYard, painters: paintersYard };
	const notes: Record<string, string> = {
		sword: 'Guildmaster Gwangmo. Forges, anvils and quench troughs; the Seven-Branched Sword and Gyebek’s Phoenix blade are this guild’s',
		founders: 'Guildmaster Baek Yeonsu, grandson of Baek Maesun. A casting pit, a furnace and a bell in its frame; the incense burner is this guild’s',
		tile: 'Guildmaster Manamun. A climbing kiln up its ramp, tiles and patterned bricks drying; the landscape and coiled-dragon bricks are this guild’s',
		builders: 'Guildmaster Abiji. A wooden pagoda going up in scaffolding; Hwangnyong’s nine storeys and the Mireuksa stone pagoda are this guild’s',
		silk: 'Guildmistress Mojin. Dye vats in the rank colours, silk drying on the racks, a hall of looms',
		painters: 'Guildmaster Insa. Painting tables, banners and screens drying, a lacquer store'
	};
	for (const y of YARDS) {
		court(b, y.x, y.z, YW, YD, Y0, { gate: y.side < 0 ? 'e' : 'w', wallH: 2.6, pave: false });
		// the master's hall across the back of the yard
		const [mx, mz] = yardPoint(y, YW - 12, 0);
		const mh = hall(b, at(mx, Y0, mz, y.side < 0 ? Math.PI / 2 : -Math.PI / 2), { bays: [3.6, 4.2, 4.6, 4.2, 3.6], depth: [3.4, 3.6], colH: 4, base: 0.8, front: 'doors', back: 'wall', sides: 'wall', steps: [y.side < 0 ? 'e' : 'w'], roof: ROOF });
		makers[y.id](b, y);
		const [lx, lz] = yardPoint(y, YW / 2, 0);
		labels.push({ id: y.id, en: y.en, ko: y.ko, at: [lx, Y0 + Math.max(mh.ridge, 12) + 8, lz], status: 'fictional', size: 45, note: notes[y.id] });
		banners(b, [yardPoint(y, 2, -6), yardPoint(y, 2, 6)].map(([x, z]) => [x, Y0, z] as [number, number, number]), 'burgundy', 6);
	}

	/* the workers' houses outside the wall, east, and the town road */
	for (let k = 0; k < 60; k++) {
		const x = 230 + rand() * 160;
		const z = -150 + rand() * 360;
		if (riverDist(x, z) < 40) continue;
		town.add(x, H(x, z), z, (rand() - 0.5) * 0.3, 8 + rand() * 4, 6 + rand() * 2, 4.5, rand() > 0.4);
	}
	const road: P2[] = chaikin([[-250, 230], [-120, 236], [AVENUE_X, 232], [AVENUE_X, 214]], 2, false);
	b.push('path', ribbon(road, 7, (x, z) => H(x, z) + 0.1));
	const quayRoad: P2[] = chaikin([[-200, 40], [-225, 40]], 1, false);
	b.push('path', ribbon(quayRoad, 6, (x, z) => H(x, z) + 0.1));

	/* woods on Busosan and the hills; grass */
	const inside = (x: number, z: number) => Math.abs(x) < 230 && z > -200 && z < 245;
	scatterTrees(forest, g, NEAR, 7000, rand, (x, z) => !inside(x, z) && riverDist(x, z) > 30 && !(x > 220 && x < 400 && z > -160 && z < 220), (r) => (r > 0.35 ? 'pine' : 'broad'), [8, 15]);
	scatterCover(cover, g, NEAR, 16000, rand, (x, z) => !inside(x, z) && riverDist(x, z) > 24, 1);
	for (const [x, z] of [[-30, 150], [30, 120], [-30, 30], [30, -60]] as P2[]) forest.add('zelkova', x, Y0, z, 12);

	/* people: smiths, carriers on the avenue, a party at the quay */
	const folk = new Folk('baekje', H, 588);
	folk.walk(['man', 'man', 'official'], [[AVENUE_X - 3, 200], [AVENUE_X - 3, -110]], 10, { y: () => Y0 + 0.1 });
	folk.walk(['man', 'man'], road, 5, { y: (x, z) => H(x, z) + 0.1 });
	for (const y of YARDS) {
		const [x, z] = yardPoint(y, 26, 0);
		folk.knot(['man', 'man', 'woman', 'man'], x, z, 8, 5, { y: Y0 });
	}
	folk.knot(['official', 'man', 'man', 'guard'], quay.x + 2, quay.z, 8, 6, { y: Y0 + 0.2 });
	folk.knot(['noble', 'official', 'official'], AVENUE_X, -128, 6, 4, { y: Y0 + 0.3 });
	folk.gate(gateAt.at[0], gateAt.at[1], gateAt.rot, { half: 6, out: 8 });

	const sw = YARDS[0];
	const [swx, swz] = yardPoint(sw, 40, 0);
	const bl = YARDS[3];
	const [blx, blz] = yardPoint(bl, 34, -6);
	const views: View[] = [
		{ id: 'aerial', en: 'Over the guilds', ko: '전경', pos: [-170, 115, 240], target: [0, 8, -20], fov: 44 },
		{ id: 'avenue', en: 'Up the avenue', ko: '공방 거리', pos: [AVENUE_X, Y0 + 9, 200], target: [AVENUE_X, Y0 + 8, -150], fov: 46 },
		{ id: 'sword', en: 'The Sword Guild', ko: '도부', pos: [swx + 40, Y0 + 22, swz + 46], target: [swx, Y0 + 3, swz], fov: 40 },
		{ id: 'builders', en: 'The pagoda in scaffolding', ko: '사공부', pos: [blx - 34, Y0 + 14, blz + 40], target: [blx, Y0 + 12, blz], fov: 42 },
		{ id: 'quay', en: 'The Guild Quay', ko: '공방 나루', pos: [quay.x - 60, Y0 + 18, quay.z + 70], target: [quay.x, Y0, quay.z], fov: 40 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [0, 700, 30], target: [0, 0, 20], fov: 46 }
	];

	return assemble({
		...s,
		labels,
		views,
		center: [0, 20],
		radius: 330,
		haze: '#d8e0e2',
		mist: { height: H, box: { minX: -1500, maxX: 1500, minZ: -1500, maxZ: 1500 }, layers: [{ y: 2, opacity: 0.12 }] },
		wardrobe: { dress: 'baekje', x: AVENUE_X + 20, z: -120, y: Y0 + 0.3, note: 'Baekje dress: guildmasters, smiths and the crown’s clerks' },
		life: { kingdom: 'baekje', people: 10, walk: road, height: (x, z) => H(x, z) + 0.1, folk, seed: 588 }
	});
}
