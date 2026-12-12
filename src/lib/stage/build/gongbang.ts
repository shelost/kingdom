import { fbm, noise, smoothstep, distanceToPath, chaikin, type P2, type Bounds } from './geo';
import { at, box, cylinder, hall, court, ribbon, stoneWall, gateOnWall, pavedCourt, stoneLantern, woodPagoda, stonePagoda, type Builder, type Mat } from './kit';
import { type Ground } from './terrain';
import { lerp, mountainField, pick, startSite, assemble, scatterTrees, scatterCover } from './common';
import { banners, outwardOf, munru } from './fortress';
import { Folk } from './people';
import type { BuildOptions, Label, SiteBuild, View } from './types';

/*
 * The Royal Guilds of Baekje (궁중공방), inside the walled palace of Iksan (Wanggung-ri), in the 650s.
 *
 * Record (excavation, Wanggung-ri, Iksan; the Buyeo National Research Institute of Cultural Heritage):
 * a rectangle of stone palace wall about 240 m east to west and 490 m north to south (the east wall
 * 492.8 m, the west 490.3, the south 234.1, the north 241.4), its southern half cut into terraces
 * stepping up northward with stone retaining walls, a great hall on the top terrace (its platform like
 * Gwanbuk-ri's at Sabi), a garden of strange rocks and running water across the northern third (some
 * 39,100 m²), and along the west wall a long building (29.6 by 4.5 m), a stone drain and the workshops,
 * where gold, glass and bronze were worked. The five-storey stone pagoda stands on the axis in the
 * southern half; whether it is late Baekje or early Unified Silla is argued. King Mu's second palace,
 * and Mireuksa beside it, are record; the Gwanseeum Eunghyeongi (觀世音應驗記) says Mu moved his seat
 * to Jimo-milji (Iksan).
 *
 * Record also: Baekje's offices in the Zhou Shu include departments of wood (木部), blades (刀部), silk
 * (綢部) and works (司空部); the Nihon Shoki names Baekje temple carpenters, a master founder, tile
 * masters and a painter sent to Yamato in 588.
 *
 * Invention: that the workshops are the six Royal Guilds, each in its walled yard down the west wall;
 * their plans and every building in them; the guildmasters named on the labels; and that Euija keeps
 * Iksan as his own refuge from the clans of Sabi.
 */

const NEAR: Bounds = { minX: -560, maxX: 560, minZ: -560, maxZ: 560 };
const Y0 = 8;
/** The palace's axis: the terraces, the hall and the pagoda; the guild lane runs inside the west wall. */
const AXIS_X = 40;
const LANE_X = -30;
const ROOF = { chimi: true, tint: '#5a6068' };
const ROOF_PLAIN = { chimi: false, tint: '#5a6068' };

/** The palace wall, as dug: 240 by 490 m, the gate on the south. */
const WX = 120;
const WZ = 245;
const WALL: P2[] = [
	[-WX, -WZ],
	[WX, -WZ],
	[WX, WZ],
	[-WX, WZ]
];
/** The terraces of the southern half, south to north: where each begins (z) and how high it stands. */
const TERRACES: [number, number][] = [
	[WZ, 0],
	[185, 1.4],
	[125, 2.8],
	[65, 4.2]
];
const TERRACE_END = -10;
const onTerraces = (x: number, z: number) => x > LANE_X + 6 && z < WZ && z > TERRACE_END;
function terraceAt(z: number): number {
	let h = 0;
	for (const [from, up] of TERRACES) if (z < from) h = up;
	return h;
}

const mountains = mountainField([
	// Mireuksan far off to the north, the low Iksan hills round about; the rest is rice plain
	{ x: -700, z: -1800, rx: 900, rz: 700, h: 160, seed: 1.7 },
	{ x: 600, z: -500, rx: 300, rz: 260, h: 26, seed: 2.9 },
	{ x: -650, z: 300, rx: 280, rz: 340, h: 22, seed: 3.3 },
	{ x: 900, z: 900, rx: 600, rz: 500, h: 40, seed: 4.1 }
]);

const inWall = (x: number, z: number) => Math.abs(x) < WX + 12 && Math.abs(z) < WZ + 12;

function height(x: number, z: number): number {
	/* a low rise on the plain, the palace on its top */
	let y = Y0 - 2 + 2 * (1 - smoothstep(200, 520, Math.hypot(x, z * 0.6))) + fbm(x / 140, z / 140, 3) * 0.6 + mountains(x, z) * smoothstep(300, 700, Math.hypot(x, z));
	if (inWall(x, z)) {
		const e = Math.max(Math.abs(x) - WX, Math.abs(z) - WZ, 0) / 12;
		y = lerp(Y0 + (onTerraces(x, z) ? terraceAt(z) : 0), y, smoothstep(0, 1, e));
	}
	return y;
}

function makeGround(): Ground {
	const color = (x: number, z: number, y: number, slope: number): string => {
		const n = noise(x / 17, z / 17);
		if (Math.abs(x) < WX && Math.abs(z) < WZ) return n > 0.15 ? '#a99f86' : '#a0967c';
		if (slope > 0.6) return pick(['#7a766b', '#857f72'], (n + 1) / 2);
		if (y > 30) return pick(['#45633b', '#4d6c40', '#3f5d36'], (n + 1) / 2);
		/* the Iksan plain: rice paddies in their banks */
		const paddy = Math.abs(Math.sin(x / 23) * Math.sin(z / 17)) > 0.12;
		return paddy ? pick(['#7ea04e', '#86a855', '#78984a'], (n + 1) / 2) : '#8a7e5c';
	};
	const cover = (x: number, z: number, y: number, slope: number): number => {
		if (inWall(x, z) || slope > 0.7) return 0;
		return smoothstep(14, 40, y) * 0.8 + 0.1;
	};
	return { height, color, cover };
}

/* ------------------------------------------------------------------ the guild yards */

type Yard = { id: string; en: string; ko: string; master: string; x: number; z: number; side: -1 | 1 };

/* the six yards in a column down the west wall, where the dig found the workshops; each gate opens east on the guild lane */
const YW = 84;
const YD = 62;
const YX = -WX + YW / 2 + 2;
const YARDS: Yard[] = [
	{ id: 'sword', en: 'The Sword Guild', ko: '도부', master: 'Gwangmo', x: YX, z: 205, side: -1 },
	{ id: 'founders', en: 'The Founders’ Guild', ko: '노반', master: 'Baek Yeonsu', x: YX, z: 139, side: -1 },
	{ id: 'tile', en: 'The Tile Masters', ko: '와박사', master: 'Manamun', x: YX, z: 73, side: -1 },
	{ id: 'builders', en: 'The Builders’ Guild', ko: '사공부', master: 'Abiji', x: YX, z: 7, side: -1 },
	{ id: 'silk', en: 'The Silk Guild', ko: '주부', master: 'Mojin', x: YX, z: -59, side: -1 },
	{ id: 'painters', en: 'The Painters’ Guild', ko: '화부', master: 'Insa', x: YX, z: -125, side: -1 }
];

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
	const s = startSite('gongbang', g, { near: NEAR, cell: 3, far: 16000, farCell: 90, center: [0, 0], seed: 588 });
	const { b, forest, town, cover, rand } = s;
	const labels: Label[] = s.labels;
	const H = g.height;

	/* the palace wall and the south gate */
	const out = outwardOf(WALL);
	const gateAt = gateOnWall(WALL, [AXIS_X, WZ], { closed: true, outward: out });
	stoneWall(b, WALL, H, { h: 4.5, t: 3, closed: true, outward: out, gaps: [{ at: gateAt.at, half: 8 }], step: 4 });
	const main = munru(b, at(gateAt.at[0], Y0 - 0.4, gateAt.at[1], gateAt.rot), { block: { w: 20, d: 10, h: 5.6, arch: 4 }, storeys: 1, red: true, bays: [3.4, 4.2, 3.4], depth: [3.2, 3.2], colH: 3.8 });
	labels.push({ id: 'gate', en: 'South Gate of Wanggung', ko: '왕궁 남문', at: [gateAt.at[0], Y0 + main.ridge + 5, gateAt.at[1]], status: 'excavated', note: 'The palace wall is dug: about 240 by 490 m of stone. The gatehouse on it is ours. The guards are the king’s, not any clan’s' });

	/* the terraces: stone retaining walls across the southern half, steps on the axis */
	const tw0 = LANE_X + 6;
	for (const [from, up] of TERRACES.slice(1)) {
		const w = WX - tw0;
		box(b, 'courses', at(tw0 + w / 2, Y0, from), 0, up / 2 + 0.2, 0, w, up + 0.4, 1.6, { bevel: 0.1 });
		for (let k = 0; k < 5; k++) box(b, 'stone', at(AXIS_X, Y0 + up - 1.4 + (k + 1) * 0.28, from + 1 + (4 - k) * 0.7), 0, 0.14, 0, 9, 0.28, 0.7);
	}
	labels.push({ id: 'terraces', en: 'The four terraces', ko: '석축 대지', at: [WX - 18, Y0 + 9, 125], status: 'excavated', size: 30, note: 'The southern half is cut into terraces stepping up northward, held by stone retaining walls (excavated)' });
	b.push('paving', ribbon([[AXIS_X, WZ - 4], [AXIS_X, 40]], 10, (x, z) => H(x, z) + 0.08));

	/* the five-storey stone pagoda on the axis */
	const pz = 165;
	const ph = stonePagoda(b, at(AXIS_X, Y0 + terraceAt(pz), pz), 5, 3.2, 1.7);
	labels.push({ id: 'pagoda', en: 'Five-storey stone pagoda', ko: '왕궁리 오층석탑', at: [AXIS_X, Y0 + terraceAt(pz) + ph + 5, pz], status: 'standing', size: 30, note: 'Still standing, 8.5 m, national treasure. Its date is argued: late Baekje, or early Unified Silla over the palace ruins. The chronicle puts it up under Mu' });

	/* the great hall on the top terrace: the Overseer's Hall */
	const hz = 25;
	const hy = Y0 + terraceAt(hz);
	pavedCourt(b, AXIS_X, hz + 26, 60, 26, hy + 0.3, { axis: 4, lanterns: true });
	box(b, 'courses', at(AXIS_X, hy, hz), 0, 0.7, 0, 38, 1.4, 22);
	const ov = hall(b, at(AXIS_X, hy + 1.4, hz), { bays: [4.2, 4.6, 5, 5.4, 5, 4.6, 4.2], depth: [4, 4.4, 4.4, 4], colH: 5.2, base: 0.4, front: 'doors', back: 'wall', sides: 'wall', steps: ['s'], roof: ROOF });
	banners(b, [[AXIS_X - 20, hy, hz + 16], [AXIS_X + 20, hy, hz + 16]], 'yellow', 8);
	labels.push({
		id: 'overseer',
		en: 'The Overseer’s Hall',
		ko: '공방청',
		at: [AXIS_X, hy + ov.ridge + 6, hz],
		status: 'excavated',
		size: 30,
		note: 'On the great hall platform of the top terrace (excavated; its plan matches Gwanbuk-ri’s at Sabi). That it is where the crown keeps the guilds’ books, under a prince of the Buyeo house and not a clan elder, is the chronicle’s'
	});
	/* the kitchen and the long building, as dug */
	hall(b, at(AXIS_X + 52, Y0 + terraceAt(60), 60, -Math.PI / 2), { bays: [3.4, 3.6, 3.4], depth: [3.2, 3.2], colH: 3.6, base: 0.5, front: 'doors', back: 'wall', sides: 'wall', roof: ROOF_PLAIN });
	labels.push({ id: 'kitchen', en: 'Palace kitchen', ko: '부엌 건물터', at: [AXIS_X + 52, Y0 + 14, 60], status: 'excavated', size: 22, note: 'A kitchen building found in 2015, its hearths and storage jars (excavated)' });
	hall(b, at(-WX + 5, Y0, -190, Math.PI / 2), { bays: Array(8).fill(3.7), depth: [2.2, 2.2], colH: 3.4, base: 0.4, front: 'open', back: 'wall', sides: 'wall', roof: ROOF_PLAIN });

	/* the guild lane inside the west wall, and the stone drain beside it */
	b.push('path', ribbon([[LANE_X, WZ - 4], [LANE_X, -170]], 7, (x, z) => H(x, z) + 0.08));
	b.push('water', ribbon([[LANE_X - 5, WZ - 6], [LANE_X - 5, -170]], 1.4, (x, z) => H(x, z) + 0.05));
	b.push('paving', ribbon([[LANE_X, WZ - 6], [AXIS_X - 6, WZ - 6]], 6, (x, z) => H(x, z) + 0.08));
	for (let z = -160; z <= 220; z += 30) stoneLantern(b, LANE_X + 5, Y0, z);
	labels.push({ id: 'drain', en: 'The workshop drain', ko: '공방 배수로', at: [LANE_X - 5, Y0 + 6, -150], status: 'excavated', size: 22, note: 'A stone drain 1.5 m wide runs by the west wall where the workshops stood (excavated)' });

	/* the six yards */
	const makers: Record<string, (b: Builder, y: Yard) => void> = { sword: swordYard, founders: foundersYard, tile: tileYard, builders: buildersYard, silk: silkYard, painters: paintersYard };
	const notes: Record<string, string> = {
		sword: 'Guildmaster Gwangmo. Forges, anvils and quench troughs; the Seven-Branched Sword and Gyebek’s Phoenix blade are this guild’s',
		founders: 'Guildmaster Baek Yeonsu, grandson of Baek Maesun. A casting pit, a furnace and a bell in its frame; the incense burner is this guild’s. Crucibles for gold and glass were dug on this side of the palace',
		tile: 'Guildmaster Manamun. A climbing kiln up its ramp, tiles and patterned bricks drying; the landscape and coiled-dragon bricks are this guild’s',
		builders: 'Guildmaster Abiji. A wooden pagoda going up in scaffolding; Hwangnyong’s nine storeys and the Mireuksa stone pagoda are this guild’s',
		silk: 'Guildmistress Mojin. Dye vats in the rank colours, silk drying on the racks, a hall of looms',
		painters: 'Guildmaster Insa. Painting tables, banners and screens drying, a lacquer store'
	};
	for (const y of YARDS) {
		court(b, y.x, y.z, YW, YD, Y0, { gate: 'e', wallH: 2.6, pave: false });
		const [mx, mz] = yardPoint(y, YW - 12, 0);
		const mh = hall(b, at(mx, Y0, mz, Math.PI / 2), { bays: [3.6, 4.2, 4.6, 4.2, 3.6], depth: [3.4, 3.6], colH: 4, base: 0.8, front: 'doors', back: 'wall', sides: 'wall', steps: ['e'], roof: ROOF });
		makers[y.id](b, y);
		const [lx, lz] = yardPoint(y, YW / 2, 0);
		labels.push({ id: y.id, en: y.en, ko: y.ko, at: [lx, Y0 + Math.max(mh.ridge, 12) + 8, lz], status: 'fictional', size: 45, note: notes[y.id] });
		banners(b, [yardPoint(y, 2, -6), yardPoint(y, 2, 6)].map(([x, z]) => [x, Y0, z] as [number, number, number]), 'burgundy', 6);
	}

	/* the rear garden: strange rocks set by running water, a pond, pines (the northern third) */
	const gz0 = -WZ + 10;
	const gz1 = TERRACE_END - 8;
	const brook: P2[] = chaikin([[WX - 20, gz1], [70, -60], [20, -110], [60, -160], [10, -200], [-60, -225]], 2, false);
	b.push('water', ribbon(brook, 3.2, (x, z) => H(x, z) + 0.06));
	box(b, 'water', at(30, Y0, -170), 0, 0.06, 0, 46, 0.1, 30);
	for (let i = 0; i < 70; i++) {
		const x = -20 + rand() * (WX - 30);
		const z = gz0 + rand() * (gz1 - gz0);
		if (Math.abs(x - 30) < 26 && Math.abs(z + 170) < 18) continue;
		const r = 0.6 + rand() * 1.6;
		box(b, 'stone', at(x, Y0, z, rand() * 3), 0, r * 0.7, 0, r * 1.2, r * (1.2 + rand()), r, { bevel: 0.25 });
	}
	for (let i = 0; i < 28; i++) forest.add(rand() > 0.3 ? 'pine' : 'broad', -20 + rand() * (WX - 30), Y0, gz0 + rand() * (gz1 - gz0), 9 + rand() * 5);
	labels.push({ id: 'garden', en: 'The rear garden', ko: '후원', at: [40, Y0 + 12, -140], status: 'excavated', size: 40, note: 'A third of the palace: strange rocks set along channels of running water, a garden for looking at (excavated, some 39,100 m²). In the chronicle it is where Euija goes to be away from Sabi' });

	/* the people outside: a village on the plain, the road south toward Sabi */
	for (let k = 0; k < 60; k++) {
		const x = 160 + rand() * 220;
		const z = 60 + rand() * 300;
		town.add(x, H(x, z), z, (rand() - 0.5) * 0.3, 8 + rand() * 4, 6 + rand() * 2, 4.5, rand() > 0.4);
	}
	const road: P2[] = chaikin([[AXIS_X, WZ + 6], [AXIS_X + 10, 330], [120, 480], [220, 620]], 2, false);
	b.push('path', ribbon(road, 7, (x, z) => H(x, z) + 0.1));

	const inside = (x: number, z: number) => Math.abs(x) < WX + 25 && Math.abs(z) < WZ + 25;
	scatterTrees(forest, g, NEAR, 4000, rand, (x, z) => !inside(x, z) && H(x, z) > 14, (r) => (r > 0.35 ? 'pine' : 'broad'), [8, 15]);
	scatterCover(cover, g, NEAR, 12000, rand, (x, z) => !inside(x, z), 1);
	for (const [x, z] of [[AXIS_X - 14, 200], [AXIS_X + 14, 140], [AXIS_X + 30, 90]] as P2[]) forest.add('zelkova', x, H(x, z), z, 12);

	/* people: smiths and carriers down the lane, clerks before the hall */
	const folk = new Folk('baekje', H, 588);
	folk.walk(['man', 'man', 'official'], [[LANE_X, 230], [LANE_X, -160]], 10, { y: () => Y0 + 0.1 });
	folk.walk(['man', 'man'], road, 5, { y: (x, z) => H(x, z) + 0.1 });
	for (const y of YARDS) {
		const [x, z] = yardPoint(y, 26, 0);
		folk.knot(['man', 'man', 'woman', 'man'], x, z, 8, 5, { y: Y0 });
	}
	folk.knot(['noble', 'official', 'official'], AXIS_X, hz + 26, 6, 4, { y: hy + 0.3 });
	folk.gate(gateAt.at[0], gateAt.at[1], gateAt.rot, { half: 6, out: 8 });

	const sw = YARDS[0];
	const [swx, swz] = yardPoint(sw, 40, 0);
	const bl = YARDS[3];
	const [blx, blz] = yardPoint(bl, 34, -6);
	const views: View[] = [
		{ id: 'aerial', en: 'Over Wanggung', ko: '전경', pos: [330, 220, 420], target: [0, 8, 0], fov: 44 },
		{ id: 'axis', en: 'Up the terraces', ko: '석축', pos: [AXIS_X, Y0 + 9, WZ + 30], target: [AXIS_X, Y0 + 8, 0], fov: 46 },
		{ id: 'lane', en: 'Down the guild lane', ko: '공방 길', pos: [LANE_X + 4, Y0 + 10, 240], target: [LANE_X, Y0 + 4, -100], fov: 46 },
		{ id: 'sword', en: 'The Sword Guild', ko: '도부', pos: [swx + 46, Y0 + 22, swz + 40], target: [swx, Y0 + 3, swz], fov: 40 },
		{ id: 'builders', en: 'The pagoda in scaffolding', ko: '사공부', pos: [blx + 40, Y0 + 14, blz + 34], target: [blx, Y0 + 12, blz], fov: 42 },
		{ id: 'garden', en: 'The rear garden', ko: '후원', pos: [110, Y0 + 20, -60], target: [30, Y0, -170], fov: 44 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [0, 900, 10], target: [0, 0, 0], fov: 46 }
	];

	return assemble({
		...s,
		labels,
		views,
		center: [0, 0],
		radius: 360,
		haze: '#d8e0e2',
		mist: { height: H, box: { minX: -1500, maxX: 1500, minZ: -1500, maxZ: 1500 }, layers: [{ y: 2, opacity: 0.12 }] },
		wardrobe: { dress: 'baekje', x: AXIS_X + 24, z: hz + 26, y: hy + 0.3, note: 'Baekje dress: guildmasters, smiths and the crown’s clerks' },
		life: { kingdom: 'baekje', people: 10, walk: road, height: (x, z) => H(x, z) + 0.1, folk, seed: 588 }
	});
}
