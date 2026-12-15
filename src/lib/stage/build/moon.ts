import * as THREE from 'three';
import { placeGlb, groundGlb, loadGlb } from '../glbSwap';
import { townHouses } from './houses';
import { WOLSEONG_PLAN } from '../data/wolseong-plan';
import { buildPalace, type PlanItem } from '../../walk/palace';
import { fieldOf, makeLand } from '../../walk/land';
import type { Solid } from '../../walk/physics';
import { reach } from './life';
import { Folk } from './people';
import { Fleet } from './boats';
import { rng, noise, distanceToPath, chaikin, resample, frames, nearestOnPath, centroid, type P2, type Bounds } from './geo';
import { type KitSolid, Builder, palette, at, box, hall, gate, tower, corridor, cloister, court, woodPagoda, stonePagoda, stoneWall, flat, skirt, ribbon, Forest, Town, type Palette } from './kit';
import { nearGround, farGround, type Ground, type GridInfo, type Sampler } from './terrain';
import { Footprints, assemble, bankCover, contourRing, scatterTrees, scatterCover, townBlock } from './common';
import { munru, archBridge, wallTorches, bastions, outwardOf, banners } from './fortress';
import { Cover, patchRise } from './nature';
import { blendColor, eraActive, weight, type BuildOptions, type EraRange, type Label, type LightPreset, type SiteBuild, type View } from './types';
import {
	plan,
	INNER,
	CREST,
	RIVER_BED,
	RIVER_WATER,
	RIVER_HALF,
	MOAT_WATER,
	STONE_MOAT_WATER,
	POND_BED,
	POND_WATER,
	POND_YEAR,
	MEADOW_REACH,
	meadowAt,
	islandAt,
	DECK,
	CORE,
	CORE_CELL,
	NEAR,
	NEAR_CELL,
	ROAM,
	crest,
	interior,
	river,
	moats,
	wolji,
	islands,
	tombs,
	bridge,
	GATES,
	mountains,
	woljiHills,
	tombLift,
	riverDistance,
	spine,
	palaceGrounds,
	GRID,
	cityAt,
	TEMPLE,
	BUNHWANG,
	YARD,
	MARKET_CELL,
	reserved,
	makeMoonGround,
	sunkUnder,
	type MoonGround
} from './moonGround';
import { eastMarket } from './moonMarket';

/**
 * Wolseong, the Moon Palace: one world for the stage and for the walk. The land is `moonGround`; the
 * palace inside the crescent is the walk's own model (`walk/palace`: its halls with their rooms, its
 * court walls, people and finds); everything round it is built here: Wolji and the halls on its bank,
 * the temples, the wards, the bridges, the fortress on the hill, each in the years it stood. The stage
 * looks down on all of it and the walk goes through it on foot.
 */

const iljeong = (() => {
	const n = nearestOnPath(river, 300, 128);
	return { at: n.p, angle: n.angle + Math.PI / 2, half: 30 };
})();

const HWARANG_YEAR = 576;
/** The baked ground (scripts/blender/wolseong-ground.py), in the stage's own metres. */
const GROUND_GLB = '/models/scenes/wolseong-ground.glb';

/** Materials some build of this site has given the rise to, so that a later build does not give it twice. */
const risen = new WeakSet<THREE.Material>();

/* ------------------------------------------------------------------ turf laid over the land */

/**
 * A sheet of the ground's own turf: the colours the ground would have there and its texture run in
 * metres, so that under the ground's material it cannot be told from the land beside it.
 */
function turfGeometry(g: Ground, pos: number[], index: number[]): THREE.BufferGeometry {
	const n = pos.length / 3;
	const uv = new Float32Array(n * 2);
	const col = new Float32Array(n * 3);
	const c = new THREE.Color();
	for (let i = 0; i < n; i++) {
		const x = pos[i * 3];
		const z = pos[i * 3 + 2];
		uv[i * 2] = x;
		uv[i * 2 + 1] = z;
		c.set(g.color(x, z, Math.max(pos[i * 3 + 1], 0.05), 0));
		col.set([c.r, c.g, c.b], i * 3);
	}
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
	geo.setAttribute('cover', new THREE.BufferAttribute(new Float32Array(n), 1));
	geo.setIndex(index);
	geo.computeVertexNormals();
	return geo;
}

/** The meadow across the pond's hollow: level with the land round it, its rim tucked under the ground. */
function meadowSheet(g: Ground): THREE.BufferGeometry {
	const step = 2.5;
	const pad = MEADOW_REACH + step;
	const x0 = Math.floor((wolji.box.minX - pad) / step) * step;
	const z0 = Math.floor((wolji.box.minZ - pad) / step) * step;
	const nx = Math.ceil((wolji.box.maxX + pad - x0) / step);
	const nz = Math.ceil((wolji.box.maxZ + pad - z0) / step);
	const pos: number[] = [];
	const on: boolean[] = [];
	for (let j = 0; j <= nz; j++) {
		for (let i = 0; i <= nx; i++) {
			const x = x0 + i * step;
			const z = z0 + j * step;
			const lies = wolji.contains(x, z) || wolji.edgeDistance(x, z) < MEADOW_REACH;
			pos.push(x, meadowAt(x, z) - (lies ? 0 : 0.8), z);
			on.push(lies);
		}
	}
	const index: number[] = [];
	const row = nx + 1;
	for (let j = 0; j < nz; j++) {
		for (let i = 0; i < nx; i++) {
			const a = j * row + i;
			if (!on[a] && !on[a + 1] && !on[a + row] && !on[a + row + 1]) continue;
			index.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
		}
	}
	return turfGeometry(g, pos, index);
}

/** An island's turf as rings drawn in from its shore, so the cap meets its stone revetment exactly. */
function islandCap(g: Ground, pts: P2[]): THREE.BufferGeometry {
	const shore = resample(pts, 2, true);
	const [cx, cz] = centroid(pts);
	const rings = [1, 0.9, 0.78, 0.62, 0.44, 0.24];
	const n = shore.length;
	const pos: number[] = [];
	const top = (x: number, z: number) => {
		const y = islandAt(x, z);
		return Number.isFinite(y) ? y : 0.7;
	};
	for (const t of rings) {
		for (const [x, z] of shore) {
			const px = cx + (x - cx) * t;
			const pz = cz + (z - cz) * t;
			pos.push(px, t === 1 ? 0.7 : top(px, pz), pz);
		}
	}
	pos.push(cx, top(cx, cz), cz);
	const index: number[] = [];
	for (let r = 0; r < rings.length - 1; r++) {
		for (let i = 0; i < n; i++) {
			const a = r * n + i;
			const b = r * n + ((i + 1) % n);
			index.push(a, b, a + n, b, b + n, a + n);
		}
	}
	const last = (rings.length - 1) * n;
	for (let i = 0; i < n; i++) index.push(last + i, last + ((i + 1) % n), rings.length * n);
	// whichever way the survey walks the shore, the turf faces the sky
	const [ax, az, bx, bz, kx, kz] = [pos[0], pos[2], pos[3], pos[5], pos[n * 3], pos[n * 3 + 2]];
	if ((bz - az) * (kx - ax) - (bx - ax) * (kz - az) < 0) {
		for (let k = 0; k < index.length; k += 3) [index[k + 1], index[k + 2]] = [index[k + 2], index[k + 1]];
	}
	return turfGeometry(g, pos, index);
}

/** Packed-earth drill yard: butts and targets at the north end, an archers' pavilion at the south, racks and silk banners down the sides. */
function hwarangYard(b: Builder, g: MoonGround, labels: Label[]): number {
	const y = g.height(YARD.x, YARD.z) + 0.1;
	const hw = YARD.w / 2;
	const hd = YARD.d / 2;
	box(b, 'earth', at(YARD.x, y, YARD.z), 0, -0.7, 0, YARD.w, 1.6, YARD.d);
	box(b, 'path', at(YARD.x, y, YARD.z), 0, 0.03, 0, 3, 0.06, YARD.d - 10);
	// three butts with painted targets, facing south down the range
	for (const dx of [-24, 0, 24]) {
		const tz = YARD.z - hd + 6;
		box(b, 'earth', at(YARD.x + dx, y, tz - 2.2), 0, 1.2, 0, 7, 2.4, 3);
		for (const sx of [-1.4, 1.4]) box(b, 'wood', at(YARD.x + dx + sx, y, tz), 0, 1.1, 0, 0.16, 2.2, 0.16);
		box(b, 'plaster', at(YARD.x + dx, y + 1.5, tz), 0, 0, 0.04, 2.4, 1.6, 0.08);
		box(b, 'wallRed', at(YARD.x + dx, y + 1.5, tz), 0, 0, 0.1, 1.2, 0.8, 0.04);
		box(b, 'dark', at(YARD.x + dx, y + 1.5, tz), 0, 0, 0.13, 0.4, 0.3, 0.03);
	}
	const pav = hall(b, at(YARD.x, y, YARD.z + hd - 6), { bays: [3.2, 3.8, 3.2], depth: [3.4], colH: 3.4, base: 0.7, front: 'open', back: 'open', sides: 'open', steps: ['n'], roof: { kind: 'hip' } });
	// weapon racks with spears and bows, and silk banners in the hwarang colours down both long sides
	for (const sx of [1, -1]) {
		const rx = YARD.x + sx * (hw - 3);
		for (const rz of [YARD.z - 10, YARD.z + 10]) {
			for (const dz of [-1.6, 1.6]) box(b, 'wood', at(rx, y, rz + dz), 0, 0.8, 0, 0.14, 1.6, 0.14);
			box(b, 'wood', at(rx, y + 1.4, rz), 0, 0, 0, 0.12, 0.12, 3.4);
			for (let k = -1.2; k <= 1.21; k += 0.6) box(b, 'dark', at(rx + sx * 0.2, y, rz + k), 0, 1.3, 0, 0.05, 2.6, 0.05);
		}
		const cloths = ['blue', 'yellow', 'vermilion', 'purple', 'white'] as const;
		cloths.forEach((cloth, i) => {
			const bz = YARD.z - hd + 10 + (i * (YARD.d - 20)) / (cloths.length - 1);
			banners(b, [[YARD.x + sx * (hw + 2), y, bz]], cloth, 6.5, sx > 0 ? Math.PI : 0);
		});
	}
	b.lampPost(YARD.x - 8, y, YARD.z + hd + 3);
	b.lampPost(YARD.x + 8, y, YARD.z + hd + 3);
	labels.push({
		id: 'hwarang-yard',
		en: 'Hwarang yard',
		ko: '화랑 연무장',
		at: [YARD.x, y + pav.ridge + 6, YARD.z],
		status: 'fictional',
		note: 'Where the hwarang shot and drilled near the palace. The records keep the bows and the songs, not the yard',
		noteKo: '화랑이 궁 가까이에서 활을 쏘고 몸을 닦던 곳. 기록에 남은 것은 활과 노래이고, 마당은 지어낸 것이다',
		era: { from: HWARANG_YEAR }
	});
	return y;
}

/** Town wards stay put; density is the middle-era look so the street never rebuilds with the year. */
function city(g: MoonGround, town: Town, forest: Forest): void {
	const rand = rng(680);
	const density = 0.82;
	const tileShare = 0.75;
	const size = GRID.pitch - GRID.road;
	for (let i = -16; i < 4; i++) {
		for (let j = -5; j < 6; j++) {
			const bx = GRID.x0 + i * GRID.pitch + GRID.pitch / 2;
			const bz = GRID.z0 + j * GRID.pitch + GRID.pitch / 2;
			const market = i === MARKET_CELL.i && j === MARKET_CELL.j;
			// the market's block is ordinary houses until the shops open in 490
			if (market) {
				town.setEra(undefined, 490);
				forest.setEra(undefined, 490);
			}
			townBlock(town, g.height, rand, bx, bz, size, size, 0, (x, z) => cityAt(x, z) && !reserved(x, z, 10), {
				density,
				thatch: 1 - tileShare,
				forest,
				plot: [15, 38]
			});
			if (market) {
				town.setEra();
				forest.setEra();
			}
		}
	}
	// hamlets south of the river
	for (let k = 0; k < 260; k++) {
		const x = -950 + rand() * 1700;
		const z = 160 + rand() * 650;
		const y = g.height(x, z);
		if (y > 4 || riverDistance(x, z) < 80 || mountains(x, z) > 2) continue;
		if (noise(x / 160, z / 160) < 0.1) continue;
		town.add(x, y, z, (rand() - 0.5) * 0.4, 10 + rand() * 3, 6 + rand(), 4.2, rand() > tileShare * 0.7);
		if (rand() > 0.5) forest.add('broad', x + 10, g.height(x + 10, z - 8), z - 8, 8 + rand() * 4);
	}
}

/* ------------------------------------------------------------------ palace interior */

type Slot = { id: string; x: number; z: number; w: number; d: number };

/** Shared with the walk, so both show the same palace. */
const SLOTS: Slot[] = WOLSEONG_PLAN;

function fits(s: { x: number; z: number; w: number; d: number }, inset: number): boolean {
	const pts: P2[] = [
		[s.x - s.w / 2, s.z - s.d / 2],
		[s.x + s.w / 2, s.z - s.d / 2],
		[s.x + s.w / 2, s.z + s.d / 2],
		[s.x - s.w / 2, s.z + s.d / 2],
		[s.x, s.z - s.d / 2],
		[s.x, s.z + s.d / 2],
		[s.x - s.w / 2, s.z],
		[s.x + s.w / 2, s.z]
	];
	return pts.every(([x, z]) => interior.signed(x, z) >= inset);
}

/** Height a court should sit at, and the lowest ground under it. */
function courtLevel(g: Ground, s: { x: number; z: number; w: number; d: number }): { y: number; low: number } {
	let hi = -Infinity;
	let lo = Infinity;
	for (let i = 0; i <= 4; i++) {
		for (let j = 0; j <= 4; j++) {
			const y = g.height(s.x - s.w / 2 + (s.w * i) / 4, s.z - s.d / 2 + (s.d * j) / 4);
			hi = Math.max(hi, y);
			lo = Math.min(lo, y);
		}
	}
	return { y: hi + 0.15, low: lo };
}

const bays = (n: number, w: number, mid = w) => Array.from({ length: n }, (_, i) => (i === Math.floor(n / 2) ? mid : w));

/**
 * The halls of other years. The palace of 651 inside the crescent is the walk's own model; what stood
 * on its plots before, and what was raised on them after, is built here and rises or sinks with the year.
 */
function eraHalls(b: Builder, g: Ground, taken: Footprints, labels: Label[]): void {
	const slot = (id: string) => SLOTS.find((s) => s.id === id)!;
	for (const s of SLOTS) {
		if (!fits(s, 3)) console.warn('[stage] slot outside the rampart', s.id);
		taken.add(s.x, s.z, s.w, s.d);
	}
	for (const t of palaceGrounds().taken) taken.add(t.x, t.z, t.w, t.d);

	// Namdang until 651, when Jowonjeon takes the plot
	{
		const s = slot('jowon');
		const { y, low } = courtLevel(g, s);
		b.setEra(undefined, 651);
		court(b, s.x, s.z, s.w * 0.7, s.d * 0.7, y, { plinth: low, pave: 'gravel' });
		const nam = hall(b, at(s.x, y, s.z - 8), { bays: bays(7, 3.6, 4.2), depth: [3.4, 4, 3.4], colH: 4.6, base: 1, roof: { chimi: true } });
		labels.push({ id: 'namdang', en: 'Namdang', ko: '남당', at: [s.x, y + nam.ridge + 3, s.z - 8], status: 'placed', note: 'Council hall of the early kings; site unknown', noteKo: '초기 왕들이 정사를 보던 전각. 자리는 알 수 없다', era: { to: 651 } });
		b.setEra();
	}

	// Gangmujeon from 677, where the scribes' court stood
	{
		const s = slot('gangmu');
		b.setEra(677);
		const { y, low } = courtLevel(g, s);
		court(b, s.x, s.z, s.w, s.d, y, { plinth: low, pave: 'gravel', gateBays: [3, 3.8, 3] });
		const gm = hall(b, at(s.x, y, s.z - s.d / 2 + 12), { bays: bays(7, 3.6, 4), depth: [3.2, 3.8, 3.2], colH: 4.4, base: 1.4, roof: { chimi: true } });
		for (let k = 0; k < 3; k++) box(b, 'wood', at(s.x - 18 + k * 18, y, s.z + s.d / 2 - 10), 0, 1.1, 0, 2.4, 2.2, 0.3);
		labels.push({ id: 'gangmu', en: 'Gangmujeon', ko: '강무전', at: [s.x, y + gm.ridge + 3, s.z - s.d / 2 + 12], status: 'recorded', note: 'King Munmu watched archery at its south gate (677)', noteKo: '677년 문무왕이 이 전각 남문에서 활쏘기를 보았다', era: { from: 677 } });
		b.setEra();
	}

	// Sungnyejeon from 698, where an office court stood
	{
		const s = slot('sungnye');
		b.setEra(698);
		const { y, low } = courtLevel(g, s);
		court(b, s.x, s.z, s.w, s.d, y, { plinth: low, pave: 'paving', gateBays: [3, 3.8, 3] });
		const sh = hall(b, at(s.x, y, s.z - s.d / 2 + 13), { bays: bays(7, 3.4, 4), depth: [3, 3.6, 3], colH: 4.4, base: 1.4, roof: { chimi: true } });
		for (const sx of [1, -1]) hall(b, at(s.x + sx * 24, y, s.z + 10, sx > 0 ? -Math.PI / 2 : Math.PI / 2), { bays: bays(4, 3.2), depth: [3, 2.8], colH: 3.4, base: 0.7 });
		labels.push({ id: 'sungnye', en: 'Sungnyejeon', ko: '숭례전', at: [s.x, y + sh.ridge + 3, s.z - s.d / 2 + 13], status: 'recorded', note: 'Envoys received here (698)', noteKo: '698년 이곳에서 사신을 맞았다', era: { from: 698 } });
		b.setEra();
	}
}

/* ------------------------------------------------------------------ the walk along the crest */

/** The trodden ways inside the walls are in the ground's own colour; only the walk along the top of the rampart is laid on it. */
function crestWalk(b: Builder, g: Ground): void {
	const pts = resample(resample(chaikin(plan.crest, 2, true), 6, true), 3, false);
	let run: P2[] = [];
	const flush = () => {
		if (run.length > 1) b.push('path', ribbon(run, 2.6, (x, z) => g.height(x, z) + 0.09));
		run = [];
	};
	for (const q of pts) {
		// a gatehouse stands across it at each gate
		if (GATES.some((gt) => Math.hypot(q[0] - gt.at[0], q[1] - gt.at[1]) < 9)) flush();
		else run.push(q);
	}
	flush();
}

/* ------------------------------------------------------------------ moats */

function moatWork(b: Builder, labels: Label[], ground: Builder): void {
	b.setEra(undefined, POND_YEAR);
	for (const m of plan.moats) b.push('water', flat(m, MOAT_WATER));
	b.setEra(POND_YEAR);
	// the stone moat's wall is in the baked ground too: this one shows only until it arrives
	ground.setEra(POND_YEAR);
	ground.push('courses', skirt(plan.stoneMoat, -2.3, 0.35));
	ground.setEra();
	b.push('water', flat(plan.stoneMoat, STONE_MOAT_WATER));
	const stone = centroid(plan.stoneMoat);
	labels.push({ id: 'stone-moat', en: 'Stone moat', ko: '석축해자', at: [stone[0], 7, stone[1]], status: 'excavated', note: 'Dressed-stone moat that replaced the ponds', noteKo: '못 해자를 메우고 다듬은 돌로 쌓은 해자', era: { from: POND_YEAR } });
	b.setEra();
}

/* ------------------------------------------------------------------ river and bridges */

function riverWater(b: Builder): void {
	const path = resample(chaikin(river, 2, false), 8, false);
	// wider than the waterline, so the sheet runs in under both banks
	b.push('water', ribbon(path, RIVER_HALF * 2, () => RIVER_WATER));
}

function pier(b: Builder, x: number, z: number, rot: number, len: number, w: number, y0: number, y1: number): void {
	const shape = new THREE.Shape();
	const pts: P2[] = [
		[-len / 2, 0],
		[-len / 2 + w * 0.9, -w / 2],
		[len / 2 - w * 0.9, -w / 2],
		[len / 2, 0],
		[len / 2 - w * 0.9, w / 2],
		[-len / 2 + w * 0.9, w / 2]
	];
	shape.moveTo(pts[0][0], pts[0][1]);
	for (const [px, pz] of pts.slice(1)) shape.lineTo(px, pz);
	shape.closePath();
	const geo = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false });
	geo.rotateX(-Math.PI / 2);
	const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
	for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.5);
	b.push('courses', geo, at(x, y0, z, rot));
}

function woljeonggyo(b: Builder, labels: Label[]): void {
	const { at: c, angle, half } = bridge;
	const rot = -angle;
	const m = at(c[0], 0, c[1], rot);
	const L = half * 2 - 8;
	for (const u of [-21, -7, 7, 21]) {
		const px = c[0] + Math.cos(angle) * u;
		const pz = c[1] + Math.sin(angle) * u;
		pier(b, px, pz, rot + Math.PI / 2, 13, 2.6, RIVER_BED - 0.4, DECK - 0.9);
	}
	box(b, 'wood', m, 0, DECK - 0.55, 0, L, 0.7, 9.6);
	box(b, 'stone', m, 0, DECK - 0.12, 0, L, 0.24, 9);
	corridor(b, [c[0] - Math.cos(angle) * (L / 2), c[1] - Math.sin(angle) * (L / 2)], [c[0] + Math.cos(angle) * (L / 2), c[1] + Math.sin(angle) * (L / 2)], DECK, {
		width: 7.6,
		colH: 3.6,
		bay: 3.4,
		base: 0.2
	});
	for (const sz of [1, -1]) {
		box(b, 'timber', m, 0, DECK + 1.05, sz * 4.3, L, 0.14, 0.14);
		box(b, 'timber', m, 0, DECK + 0.5, sz * 4.3, L, 0.1, 0.1);
		for (let u = -L / 2 + 5; u < L / 2; u += 10.2) {
			const v = sz * 3.2;
			b.lamps.push([c[0] + Math.cos(angle) * u - Math.sin(angle) * v, DECK + 3, c[1] + Math.sin(angle) * u + Math.cos(angle) * v]);
		}
	}
	for (const end of [1, -1]) {
		const u = end * (half + 2);
		const px = c[0] + Math.cos(angle) * u;
		const pz = c[1] + Math.sin(angle) * u;
		const gm = at(px, DECK - 0.4, pz, rot + (end > 0 ? Math.PI / 2 : -Math.PI / 2));
		box(b, 'courses', gm, 0, -2.2, 0, 13, 4.6, 16);
		tower(
			b,
			gm,
			{ bays: [3.4, 4.2, 3.4], depth: [3, 3], colH: 4, base: 0.4, front: 'open', back: 'open', sides: 'wall', steps: [], gateLine: 1 },
			{ bays: [3.4, 4.2, 3.4], depth: [3, 3], colH: 2.9, front: 'windows', back: 'windows', sides: 'wall', roof: { chimi: true } }
		);
	}
	labels.push({ id: 'woljeonggyo', en: 'Woljeonggyo', ko: '월정교', at: [c[0], DECK + 18, c[1]], status: 'excavated', note: 'Covered bridge of 760; piers excavated, rebuilt 2018', noteKo: '760년의 누다리. 교각이 발굴되어 2018년에 복원했다', era: { from: 760 } });
}

function iljeonggyo(b: Builder, labels: Label[]): void {
	const { at: c, angle, half } = iljeong;
	const rot = -angle;
	const m = at(c[0], 0, c[1], rot);
	const deck = 1.6;
	for (const u of [-18, -6, 6, 18]) {
		pier(b, c[0] + Math.cos(angle) * u, c[1] + Math.sin(angle) * u, rot + Math.PI / 2, 10, 2.2, RIVER_BED - 0.4, deck - 0.6);
	}
	box(b, 'wood', m, 0, deck - 0.3, 0, half * 2 + 10, 0.5, 6);
	for (const sz of [1, -1]) box(b, 'timber', m, 0, deck + 0.85, sz * 2.9, half * 2 + 10, 0.12, 0.12);
	labels.push({ id: 'iljeonggyo', en: 'Iljeonggyo', ko: '일정교', at: [c[0], 10, c[1]], status: 'excavated', note: 'Second bridge of 760; only the piers survive, deck drawn plain', noteKo: '760년의 둘째 다리. 교각만 남아 상판은 꾸밈없이 그렸다', era: { from: 760 } });
}

/* ------------------------------------------------------------------ the Ghost Bridge */

/** 귀교: Samguk Yusa puts it on the north ditch of Sinwonsa; drawn here on Namcheon west of the crescent. */
const GHOST = (() => {
	const n = nearestOnPath(river, -850, 330);
	return { at: n.p, angle: n.angle + Math.PI / 2 };
})();

function ghostBridge(b: Builder, g: Ground, forest: Forest, labels: Label[], rand: () => number): void {
	const { at: c, angle } = GHOST;
	const ux = Math.cos(angle);
	const uz = Math.sin(angle);
	const L = 11 + 13 + 11 + 3.6 * 2 + 7 * 2;
	const ground = (d: number) => g.height(c[0] + ux * d, c[1] + uz * d);
	const deck = 5.2;
	const reach = archBridge(b, at(c[0], 0, c[1], -angle), {
		spans: [11, 13, 11],
		pier: 3.6,
		width: 7.4,
		bed: RIVER_BED - 0.6,
		spring: RIVER_WATER - 0.2,
		deck,
		ends: [ground(-L / 2 - 3), ground(L / 2 + 3)],
		abut: 7
	});
	// the north end: a lamp at each side of the steps, and a two-storey pavilion on a stone platform beside them
	const north = uz < 0 ? 1 : -1;
	const [px, pz] = [-uz, ux];
	for (const side of [1, -1]) {
		const d = north * (reach + 2);
		b.lampPost(c[0] + ux * d + px * side * 5, ground(d), c[1] + uz * d + pz * side * 5);
	}
	const vx = c[0] + ux * north * (reach + 14) + px * 18;
	const vz = c[1] + uz * north * (reach + 14) + pz * 18;
	const vy = g.height(vx, vz);
	const face = Math.atan2(c[0] - vx, c[1] - vz);
	box(b, 'courses', at(vx, vy - 1, vz, face), 0, 2, 0, 15, 4, 13);
	const pav = tower(
		b,
		at(vx, vy + 3, vz, face),
		{ bays: [3, 3.6, 3], depth: [3, 3], colH: 3.2, base: 0.3, front: 'windows', back: 'wall', sides: 'wall' },
		{ bays: [3, 3.6, 3], depth: [3, 3], colH: 2.8, front: 'open', back: 'open', sides: 'open', rail: true, roof: { chimi: true } }
	);
	// red maples and pines on both banks
	for (let k = 0; k < 26; k++) {
		const end = rand() > 0.5 ? 1 : -1;
		const d = end * (reach + 6 + rand() * 40);
		const off = (rand() > 0.5 ? 1 : -1) * (9 + rand() * 34);
		const x = c[0] + ux * d + px * off;
		const z = c[1] + uz * d + pz * off;
		if (riverDistance(x, z) < 34 || Math.hypot(x - vx, z - vz) < 12) continue;
		forest.add(rand() > 0.35 ? 'maple' : 'pine', x, g.height(x, z), z, 6 + rand() * 5);
	}
	labels.push({
		id: 'ghost-bridge',
		en: 'Ghost Bridge',
		ko: '귀교',
		at: [c[0], deck + pav.ridge + 4, c[1]],
		status: 'recorded',
		note: 'Samguk Yusa: Bihyung’s goblins lay the stones in one night, in Jinpyeong’s reign; the spot is placed',
		noteKo: '삼국유사: 진평왕 때 비형랑의 도깨비들이 하룻밤에 돌을 놓았다. 자리는 추정이다',
		era: { from: 612 }
	});
}

/* ------------------------------------------------------------------ Myeonghwalseong */

/** Radiance Fortress (명활성) on the hill east of the capital, facing Wolseong across the field. */
const MYEONGHWAL: P2 = [3500, -500];
const RADIANCE_TILE: Bounds = { minX: 2500, maxX: 4500, minZ: -1600, maxZ: 600 };
const RADIANCE_WALL = 6;

function radiance(b: Builder, g: Ground, forest: Forest, cover: Cover, labels: Label[], rand: () => number): { gate: P2; rot: number; y: number; ridge: number } {
	let top: P2 = MYEONGHWAL;
	let hy = -Infinity;
	for (let x = MYEONGHWAL[0] - 600; x <= MYEONGHWAL[0] + 600; x += 20) {
		for (let z = MYEONGHWAL[1] - 700; z <= MYEONGHWAL[1] + 700; z += 20) {
			const y = g.height(x, z);
			if (y > hy) {
				hy = y;
				top = [x, z];
			}
		}
	}
	const ring = contourRing(g.height, top[0], top[1], hy - 42, 900, 120);
	const out = outwardOf(ring);
	const gate = ring.reduce((best, p) => (p[0] < best[0] ? p : best), ring[0]);
	const rot = Math.atan2(gate[0] - top[0], gate[1] - top[1]);
	const nearGate = (x: number, z: number, r: number) => Math.hypot(x - gate[0], z - gate[1]) < r;
	stoneWall(b, ring, g.height, { h: RADIANCE_WALL, t: 4.5, closed: true, outward: out, gaps: [{ at: gate, half: 11 }], step: 5 });
	bastions(b, ring, g.height, 130, { h: RADIANCE_WALL, closed: true, outward: out, t: 4.5, size: 7, lookout: 2, skip: (x, z) => nearGate(x, z, 30) });
	wallTorches(b, ring, g.height, 20, { h: RADIANCE_WALL, closed: true, outward: out, t: 4.5, skip: (x, z) => nearGate(x, z, 14) });

	const y = g.height(gate[0], gate[1]) - 0.5;
	const gm = at(gate[0], y, gate[1], rot);
	const res = munru(b, gm, {
		block: { w: 22, d: 10, h: RADIANCE_WALL + 1.2, arch: 4.6, stone: 'courses' },
		storeys: 2,
		lattice: true,
		bays: [3.2, 3.8, 4.2, 3.8, 3.2],
		depth: [3, 3],
		colH: 3.6
	});
	const [fx, fz] = [Math.sin(rot), Math.cos(rot)];
	const [rx, rz] = [Math.cos(rot), -Math.sin(rot)];
	for (const side of [1, -1]) {
		for (const depth of [4.2, -4.2]) b.lamps.push([gate[0] + rx * side * 10 + fx * depth, y + res.base + 2.2, gate[1] + rz * side * 10 + fz * depth]);
	}

	// barracks and a hall round the summit
	hall(b, at(top[0], hy - 0.4, top[1], rot), { bays: [3.4, 3.8, 4.2, 3.8, 3.4], depth: [3.2, 3.4, 3.2], colH: 3.8, base: 1, roof: { chimi: true } });
	for (let k = 0; k < 4; k++) {
		const a = rot + Math.PI / 2 + (k - 1.5) * 0.5;
		const x = top[0] + Math.sin(a) * 60;
		const z = top[1] + Math.cos(a) * 60;
		hall(b, at(x, g.height(x, z) - 0.3, z, a + Math.PI), { bays: Array(5).fill(3), depth: [3, 3], colH: 3, base: 0.6 });
	}

	// the road up from the field, a cleared slope below the gate, forest everywhere else
	const road = resample(
		chaikin(
			[
				[gate[0] + fx * 4, gate[1] + fz * 4],
				[gate[0] + fx * 120 + rx * 30, gate[1] + fz * 120 + rz * 30],
				[gate[0] + fx * 300 - rx * 40, gate[1] + fz * 300 - rz * 40],
				[gate[0] + fx * 700, gate[1] + fz * 700]
			],
			2,
			false
		),
		4,
		false
	);
	b.push('path', ribbon(road, 5, (x, z) => g.height(x, z) + 0.12));
	const glacis = (x: number, z: number) => {
		const dx = x - gate[0];
		const dz = z - gate[1];
		const along = dx * fx + dz * fz;
		return along > 0 && along < 170 && Math.abs(dx * rx + dz * rz) < 140;
	};
	const wallGap = (x: number, z: number) => distanceToPath(ring, x, z, true) > 12;
	scatterTrees(forest, g, RADIANCE_TILE, 9000, rand, (x, z) => mountains(x, z) > 8 && wallGap(x, z) && !glacis(x, z) && distanceToPath(road, x, z) > 6, (r) => (r > 0.45 ? 'pine' : 'broad'), [9, 16]);
	const coverBox: Bounds = { minX: gate[0] - 260, maxX: gate[0] + 260, minZ: gate[1] - 260, maxZ: gate[1] + 260 };
	scatterCover(cover, g, coverBox, 14000, rand, (x, z) => glacis(x, z) && wallGap(x, z) && distanceToPath(road, x, z) > 3, 1.1);
	for (let k = 0; k < 160; k++) {
		const x = coverBox.minX + rand() * 520;
		const z = coverBox.minZ + rand() * 520;
		if (!glacis(x, z) || !wallGap(x, z)) continue;
		cover.add(rand() > 0.6 ? 'shrub' : 'rock', x, g.height(x, z), z, 1 + rand() * 2.2);
	}

	labels.push({
		id: 'radiance',
		en: 'Radiance Fortress',
		ko: '명활성',
		at: [gate[0], y + res.ridge + 8, gate[1]],
		status: 'excavated',
		note: 'Mountain fortress east of the capital (405; stone wall of the 550s). Bidam’s camp in 647',
		noteKo: '서울 동쪽의 산성(405년, 돌성은 550년대). 647년 비담이 진을 쳤다'
	});
	return { gate, rot, y, ridge: res.ridge };
}

/* ------------------------------------------------------------------ Wolji and the East Palace */

function woljiWorks(b: Builder, g: Ground, forest: Forest, labels: Label[], rand: () => number): void {
	const outer = plan.wolji.outer;
	b.push('courses', skirt(outer, POND_BED - 0.2, 0.45));
	b.push('water', flat(outer, POND_WATER));
	// the islands and their trees come with the pond
	forest.setEra(POND_YEAR);
	for (const isl of islands) {
		b.push('courses', skirt(isl.pts, POND_BED - 0.2, 0.75));
		const c = centroid(isl.pts);
		const r = Math.sqrt(Math.abs(isl.box.maxX - isl.box.minX) * Math.abs(isl.box.maxZ - isl.box.minZ)) / 2;
		const n = Math.max(2, Math.round(r / 3));
		for (let k = 0; k < n; k++) {
			const a = rand() * Math.PI * 2;
			const d = rand() * r * 0.55;
			const x = c[0] + Math.cos(a) * d;
			const z = c[1] + Math.sin(a) * d;
			if (isl.contains(x, z)) forest.add(rand() > 0.4 ? 'pine' : 'broad', x, islandAt(x, z), z, 6 + rand() * 5);
		}
	}
	forest.setEra();
	// shore stones along the east and north banks
	const shore = resample(outer, 5, true);
	const rock = new THREE.IcosahedronGeometry(1, 0);
	for (const [x, z] of shore) {
		if (x < 330 || rand() > 0.55) continue;
		const s = 0.6 + rand() * 1.1;
		b.push('rock', rock.clone(), at(x, 0.3, z, rand() * 6, s));
	}
	rock.dispose();

	// three waterside halls on the west bank (restored on excavated footings)
	const west = outer.filter(([x]) => x < 306);
	const zs = west.map(([, z]) => z);
	const z0 = Math.min(...zs);
	const z1 = Math.max(...zs);
	const shoreX = (z: number) => {
		let best = Infinity;
		for (let i = 0; i < outer.length; i++) {
			const a = outer[i];
			const c = outer[(i + 1) % outer.length];
			if ((a[1] - z) * (c[1] - z) > 0) continue;
			const t = c[1] === a[1] ? 0 : (z - a[1]) / (c[1] - a[1]);
			const x = a[0] + (c[0] - a[0]) * t;
			if (x < best) best = x;
		}
		return best;
	};
	const pavilions = [
		{ f: 0.22, bays: [3, 3.4, 3.4, 3.4, 3], depth: [2.8, 3, 2.8] },
		{ f: 0.5, bays: [3.2, 3.6, 3.8, 3.6, 3.2], depth: [3, 3.2, 3.2, 3] },
		{ f: 0.78, bays: [3, 3.4, 3], depth: [2.8, 2.8, 2.8] }
	];
	const palaceX = 228;
	const palaceZ = (z0 + z1) / 2 + 4;
	for (const p of pavilions) {
		const z = z0 + (z1 - z0) * p.f;
		const sx = shoreX(z);
		const x = sx + 2;
		box(b, 'courses', at(x, 0, z), 0, (POND_BED - 0.2 + 0.4) / 2, 0, 18, Math.abs(POND_BED - 0.2 - 0.4), 22);
		const res = hall(b, at(x, 0.4, z, Math.PI / 2), { bays: p.bays, depth: p.depth, colH: 3.8, base: 0.6, front: 'open', back: 'doors', sides: 'open', rail: true, steps: ['n'], roof: { chimi: true } });
		corridor(b, [palaceX + 47, z], [x - res.d / 2 - 2.5, z], 0.4, { width: 4.6, colH: 3.2, wall: 0 });
	}
	cloister(b, palaceX, palaceZ, 90, 84, 0.4, { gate: { bays: [3.4, 4.2, 3.4], depth: [3, 3], colH: 4 }, width: 5, colH: 3.4 });
	const main = hall(b, at(palaceX, 0.55, palaceZ - 14), { bays: bays(7, 3.8, 4.4), depth: [3.4, 4.2, 4.2, 3.4], colH: 5, base: 1.6, steps: ['s', 'e', 'w'], roof: { chimi: true } });
	hall(b, at(palaceX, 0.55, palaceZ + 20), { bays: bays(5, 3.4), depth: [3, 3], colH: 3.8, base: 0.8, front: 'open', back: 'open' });
	for (const [x, z] of [
		[330, -276],
		[396, -278]
	] as P2[]) {
		const y = 0.4;
		court(b, x, z, 52, 30, y, { gate: 's', pave: 'gravel' });
		hall(b, at(x, y, z - 4), { bays: bays(5, 3.2), depth: [3, 3], colH: 3.6, base: 0.8 });
	}
	labels.push({ id: 'wolji', en: 'Wolji', ko: '월지', at: [374, 8, -400], status: 'survey', note: 'Pond dug 674; three islands, hills to the east and north', noteKo: '674년에 판 못. 섬 셋, 동쪽과 북쪽에 쌓은 산', era: { from: 680 } });
	labels.push({ id: 'donggung', en: 'West-bank halls', ko: '월지 서편 전각', at: [palaceX, main.ridge + 4, palaceZ - 14], status: 'excavated', note: "Excavated halls of 679, long called Donggung; since 2025 read as the king's, with the crown prince's palace east of the pond", noteKo: '679년의 전각 터. 오래 동궁이라 불렀으나 2025년부터 왕의 공간으로 보고, 태자의 동궁은 못 동쪽으로 본다', era: { from: 680 } });
	labels.push({ id: 'imhae', en: 'Imhaejeon', ko: '임해전', at: [shoreX(z0 + (z1 - z0) * 0.5) + 2, 16, z0 + (z1 - z0) * 0.5], status: 'recorded', note: 'Banquet hall on the shore', noteKo: '못가의 잔치 전각', era: { from: 680 } });

	for (let k = 0; k < 900; k++) {
		const x = 300 + rand() * 240;
		const z = -570 + rand() * 280;
		if (wolji.contains(x, z) || wolji.edgeDistance(x, z) < 4) continue;
		if (woljiHills(x, z) < 0.08) continue;
		forest.add(rand() > 0.35 ? 'pine' : 'broad', x, g.height(x, z), z, 8 + rand() * 6);
	}
}

/* ------------------------------------------------------------------ temples and monuments */

function hwangnyongsa(b: Builder, g: Ground, labels: Label[], root: THREE.Group): void {
	const { x, z, w, d } = TEMPLE;
	const y = g.height(x, z) + 0.3;
	b.setEra(569);
	cloister(b, x, z, w, d, y, { gate: { bays: [3.6, 4.4, 4.4, 4.4, 3.6], depth: [3.4, 3.4], colH: 4.6, twoStorey: true }, width: 5.6, colH: 3.8 });
	// the central golden hall and the pagoda are Blender's (scripts/blender/hwangnyongsa-*.py), true size, front to +z
	placeGlb(root, '/models/sites/hwangnyongsa-hall.glb', x, y, z - 40, { era: { from: 569 } });
	const main = { ridge: 17.8 };
	for (const sx of [1, -1]) hall(b, at(x + sx * 52, y, z - 40), { bays: bays(7, 3.8, 4.2), depth: [3.6, 4, 3.6], colH: 5, base: 1.4, roof: { chimi: true } });
	hall(b, at(x, y, z - d / 2 + 14), { bays: bays(9, 4), depth: [3.6, 4, 3.6], colH: 4.8, base: 1.1 });
	gate(b, at(x, y, z + d / 2 + 34), [3.4, 4, 3.4], [3, 3], 4.2, { roof: { chimi: true } });
	labels.push({ id: 'hwangnyongsa', en: 'Hwangnyongsa', ko: '황룡사', at: [x, y + main.ridge + 6, z - 40], status: 'excavated', note: 'One pagoda, three golden halls', noteKo: '탑 하나에 금당 셋', era: { from: 569 } });
	b.setEra(645);
	placeGlb(root, '/models/sites/hwangnyongsa-pagoda.glb', x, y - 1.2, z + 18, { era: { from: 645 } });
	const top = 80;
	labels.push({ id: 'hwangnyong-pagoda', en: 'Nine-storey pagoda', ko: '구층목탑', at: [x, y + top + 6, z + 18], status: 'excavated', note: 'Raised 645 on a 22 m base, about 80 m tall', noteKo: '645년 한 변 22m의 기단 위에 세웠다. 높이 약 80m', era: { from: 645 } });
	b.setEra();
}

function bunhwangsa(b: Builder, g: Ground, labels: Label[], root: THREE.Group): void {
	const { x, z } = BUNHWANG;
	const y = g.height(x, z) + 0.3;
	cloister(b, x, z - 8, 104, 96, y, { width: 4.8, colH: 3.4 });
	// the pagoda, its rubble platform and its four lions are Blender's (scripts/blender/bunhwangsa-pagoda.py)
	placeGlb(root, '/models/sites/bunhwangsa-pagoda.glb', x, y, z + 6, { era: { from: 634 } });
	const top = 14.9;
	hall(b, at(x, y, z - 34), { bays: bays(7, 3.6, 4), depth: [3.4, 3.8, 3.4], colH: 4.6, base: 1.2, roof: { chimi: true } });
	for (const sx of [1, -1]) hall(b, at(x + sx * 32, y, z - 22, sx > 0 ? -Math.PI / 2 : Math.PI / 2), { bays: bays(5, 3.4), depth: [3.2, 3.2], colH: 4, base: 1 });
	labels.push({ id: 'bunhwangsa', en: 'Bunhwangsa', ko: '분황사', at: [x, y + top + 6, z + 6], status: 'standing', note: 'Brick-cut stone pagoda of 634; three storeys stand, the rest is a guess', noteKo: '634년의 모전석탑. 세 층이 남았고 그 위는 추정이다', era: { from: 634 } });
}

/* ------------------------------------------------------------------ trees */

function plant(g: MoonGround, forest: Forest): void {
	// the grove, the rampart and the palace grounds are planted by the palace itself; this is the country beyond
	const rand = rng(91 + 680);

	// willows on the river banks
	const bank = resample(chaikin(river, 2, false), 15, false);
	const bf = frames(bank, false);
	bank.forEach(([x, z], i) => {
		for (const side of [1, -1]) {
			if (rand() > 0.5) continue;
			const off = 34 + rand() * 10;
			const px = x + bf[i].n[0] * side * off;
			const pz = z + bf[i].n[1] * side * off;
			const y = g.height(px, pz);
			if (y < -0.4) continue;
			if (crest.near(px, pz, 4) && crest.signed(px, pz) > -20) continue;
			if (Math.hypot(px - bridge.at[0], pz - bridge.at[1]) < bridge.half + 14) continue;
			forest.add(rand() > 0.3 ? 'willow' : 'broad', px, y, pz, 8 + rand() * 4);
		}
	});

	// pines around the royal tombs
	for (const t of tombs) {
		const n = Math.round(t.r / 5);
		for (let k = 0; k < n; k++) {
			if (rand() > 0.35) continue;
			const a = rand() * Math.PI * 2;
			const r = t.r + 6 + rand() * 10;
			const x = t.at[0] + Math.cos(a) * r;
			const z = t.at[1] + Math.sin(a) * r;
			if (tombLift(x, z) > 0.3) continue;
			forest.add('pine', x, g.height(x, z), z, 9 + rand() * 6);
		}
	}

	// village groves out in the fields
	for (let k = 0; k < 180; k++) {
		const x = -1350 + rand() * 2750;
		const z = -1250 + rand() * 2100;
		if (reserved(x, z, 0) || mountains(x, z) > 3) continue;
		if (cityAt(x, z)) continue;
		const n = 3 + Math.floor(rand() * 6);
		for (let j = 0; j < n; j++) {
			const px = x + (rand() - 0.5) * 34;
			const pz = z + (rand() - 0.5) * 34;
			forest.add(rand() > 0.5 ? 'broad' : 'zelkova', px, g.height(px, pz), pz, 8 + rand() * 6);
		}
	}

	// the edges of the near tile get the lower slopes of the hills
	for (let k = 0; k < 2200; k++) {
		const x = -1400 + rand() * 2800;
		const z = -1300 + rand() * 2250;
		const m = mountains(x, z);
		if (m < 4) continue;
		forest.add(rand() > 0.45 ? 'pine' : 'broad', x, g.height(x, z), z, 9 + rand() * 6);
	}
}

/* ------------------------------------------------------------------ ground cover */

function meadow(g: MoonGround, cover: Cover, taken: Footprints): void {
	const rand = rng(301 + 680);
	const lane = spine();
	const open = (x: number, z: number, pad: number) => !taken.inside(x, z, pad) && distanceToPath(lane, x, z) > 4.5;
	const tuft = (x: number, z: number, s: number) => {
		cover.add(rand() > 0.86 ? 'flowers' : 'grass', x, g.height(x, z) - 0.05, z, s * (0.9 + rand() * 0.8));
	};

	// lawns inside the walls, shrubs down the rampart
	const cb = crest.box;
	for (let k = 0; k < 48000; k++) {
		const x = cb.minX - 40 + rand() * (cb.maxX - cb.minX + 80);
		const z = cb.minZ - 40 + rand() * (cb.maxZ - cb.minZ + 80);
		const sd = crest.signed(x, z);
		if (sd < -30 || riverDistance(x, z) < 32 || !open(x, z, 1.5)) continue;
		if (sd < 14 && rand() > 0.88) cover.add('shrub', x, g.height(x, z) - 0.2, z, 1.2 + rand() * 1.4);
		else tuft(x, z, 1);
	}

	// reeds at the waterline, stones on the bed, grass up the banks
	bankCover(cover, g, river, RIVER_WATER, rand, {
		from: 22,
		to: 48,
		skip: (x, z) => Math.hypot(x - bridge.at[0], z - bridge.at[1]) < bridge.half + 10,
		grass: (x, z) => open(x, z, 1)
	});

	// Wolji banks and islands (the pond itself rises with the year)
	for (const [x, z] of resample(wolji.pts, 2.5, true)) {
		for (let k = 0; k < 3; k++) {
			const a = rand() * Math.PI * 2;
			const r = 2 + rand() * 24;
			const px = x + Math.cos(a) * r;
			const pz = z + Math.sin(a) * r;
			if (!wolji.contains(px, pz) && open(px, pz, 1)) tuft(px, pz, 1);
		}
	}
	const wb = wolji.box;
	for (let k = 0; k < 4000; k++) {
		const x = wb.minX + rand() * (wb.maxX - wb.minX);
		const z = wb.minZ + rand() * (wb.maxZ - wb.minZ);
		if (!wolji.contains(x, z)) continue;
		// the islands keep their tufts for themselves: they are not there in every year, and tufts are
		if (islands.some((r) => r.near(x, z, 1) && r.contains(x, z))) continue;
		if (wolji.edgeDistance(x, z) < 3.5 && rand() > 0.4) cover.add('reed', x, POND_WATER - 0.4, z, 1.3 + rand() * 0.8);
	}

	// moats: reeds in the hollows (both eras share the cut)
	for (const m of moats) {
		const mb = m.box;
		for (let k = 0; k < 500; k++) {
			const x = mb.minX + rand() * (mb.maxX - mb.minX);
			const z = mb.minZ + rand() * (mb.maxZ - mb.minZ);
			if (!m.contains(x, z)) continue;
			cover.add('reed', x, g.height(x, z) - 0.1, z, 1.2 + rand() * 0.8);
		}
	}

	// the tumuli wear a thin lawn with a few wildflowers
	for (const t of tombs) {
		const n = Math.min(260, Math.round(t.r * t.r * 0.12));
		for (let k = 0; k < n; k++) {
			const a = rand() * Math.PI * 2;
			const r = Math.sqrt(rand()) * t.r * 1.1;
			tuft(t.at[0] + Math.cos(a) * r, t.at[1] + Math.sin(a) * r, 1.1);
		}
	}
}

/* ------------------------------------------------------------------ views */

function views(): View[] {
	const jw = SLOTS[0];
	const ch = plan.cheomseongdae;
	const bc = bridge.at;
	return [
		{ id: 'board', en: 'Board view', ko: '그림 시점', pos: [-650, 150, 380], target: [140, 0, -50], fov: 42 },
		{ id: 'court', en: 'Audience court', ko: '조원전 뜰', pos: [jw.x - 30, INNER + 26, jw.z + 120], target: [jw.x, INNER + 6, jw.z - 20], fov: 42 },
		{ id: 'bridge', en: 'Woljeonggyo', ko: '월정교', pos: [bc[0] + 110, 18, bc[1] + 58], target: [bc[0], 4, bc[1]], fov: 40, era: { from: 760 } },
		{ id: 'wolji', en: 'Wolji', ko: '월지', pos: [236, 92, -236], target: [372, -1, -404], fov: 46, era: { from: 680 } },
		{ id: 'tower', en: 'Cheomseongdae', ko: '첨성대', pos: [ch[0] + 24, 3, ch[1] + 34], target: [ch[0], 7, ch[1]], fov: 45, era: { from: 647 } },
		{ id: 'temple', en: 'Hwangnyongsa', ko: '황룡사', pos: [TEMPLE.x - 260, 90, TEMPLE.z + 300], target: [TEMPLE.x, 30, TEMPLE.z], fov: 40, era: { from: 569 } },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [60, 1700, 80], target: [60, 0, 60], fov: 40 }
	];
}

/* ------------------------------------------------------------------ build */

/** The light the lawn stands in at each hour, in the grass shader's own terms: sun, then sky. */
const GRASS_LIGHT: Record<LightPreset, [string, string]> = {
	dawn: ['#b08a6a', '#3e4354'],
	day: ['#c9c2b0', '#4a5262'],
	golden: ['#c8935a', '#48423e'],
	night: ['#1c2438', '#0c0f18']
};

/** How much darker the walk's turf is than the stage's plain ground grain, as a factor on the ground's colour. */
const TURF_LIFT = 1.58;

/** Palace landmarks that the stage has always known by another id. */
const LABEL_ID: Record<string, string> = { inner: 'naejeon', moat: 'moats' };

export function buildMoon(opts: BuildOptions): SiteBuild {
	const p: Palette = palette({ lit: opts.light === 'night' });
	const g = makeMoonGround();
	const root = new THREE.Group();
	root.name = 'wolseong';
	const labels: Label[] = [];
	const b = new Builder();
	const forest = new Forest();
	const town = new Town();
	const taken = new Footprints();
	const rand = rng(17 + 680);

	// the ground twice over: fine posts where a man walks among the halls, coarser ones out to the wards and the hills
	const core = nearGround(p, g, CORE, CORE_CELL);
	const sunk = sunkUnder(g, CORE, NEAR_CELL);
	const near = nearGround(p, sunk, NEAR, NEAR_CELL);
	const coreAt = core.userData.sample as Sampler;
	const nearAt = near.userData.sample as Sampler;
	const ground: Sampler = (x, z) => (x > CORE.minX && x < CORE.maxX && z > CORE.minZ && z < CORE.maxZ ? coreAt(x, z) : nearAt(x, z));
	b.ground = ground;
	root.add(core, near);
	// the far country keeps no count of its grass
	const coarse: Ground = { ...g, aux: undefined };
	root.add(nearGround(p, coarse, RADIANCE_TILE, 8));
	root.add(farGround(p, coarse, [NEAR, RADIANCE_TILE], 20000, 110, 0, 600));
	const cover = new Cover();

	// the palace inside the crescent: the walk's own model, standing on this ground
	const land = makeLand({ ground, fine: fieldOf(core.userData.grid as GridInfo), far: fieldOf(near.userData.grid as GridInfo, sunk.sink), bounds: ROAM, year: opts.year });
	const walk = buildPalace({ land, year: opts.year });
	root.add(walk.group);
	{
		// the turf at a walker's feet lies over the ground's own colours, seven metres to the tile
		const turf = walk.mats.ground;
		for (const t of [turf.map, turf.normalMap]) t?.repeat.set(1 / 7, 1 / 7);
		p.ground.map = turf.map;
		p.ground.normalMap = turf.normalMap;
		// the stage's light is set for a ground near white under its colours; the turf is darker, so the diorama makes it up
		if (!opts.walk) p.ground.color.setScalar(TURF_LIFT);
	}

	// built to be walked: everything the kit raises from here on is also something to walk into
	const kitSolids: { solid: Solid; era: EraRange }[] = [];
	const kitPlan: { item: PlanItem; era: EraRange | null }[] = [];
	if (opts.walk) {
		const take = (k: KitSolid) => {
			if (k.x < ROAM.minX - 20 || k.x > ROAM.maxX + 20 || k.z < ROAM.minZ - 20 || k.z > ROAM.maxZ + 20) return;
			const gy = ground(k.x, k.z);
			const wide = k.kind === 'box' && Math.min(k.w, k.d) >= 2.4;
			// what a walker can meet: whatever stands on the ground, and the decks and floors above it
			if (k.y1 < gy + 0.06 || Math.max(k.w, k.d) < 0.1 || (k.y0 > gy + 3.2 && !wide)) return;
			const solid = k.kind === 'cyl' ? walk.world.cyl(k.x, k.z, k.w / 2, k.y0, k.y1) : walk.world.box(k.x, k.z, k.w, k.d, k.y0, k.y1, k.yaw);
			if (k.era) kitSolids.push({ solid, era: k.era });
			// and the larger of them go on the map
			if (k.kind === 'box' && Math.min(k.w, k.d) >= 4 && Math.max(k.w, k.d) < 260 && k.y1 - k.y0 >= 0.3 && k.y1 > gy + 0.3 && k.y1 < gy + 9) {
				const item: PlanItem = { x: k.x, z: k.z, w: k.w, d: k.d, yaw: k.yaw, hall: k.y1 - gy > 2 };
				kitPlan.push({ item, era: k.era });
			}
		};
		b.solid = take;
		forest.solid = take;
		town.solid = take;
		// on foot the capital is all around: draw it ward by ward and plainly where it is far off,
		// and let the trees past a few hundred metres be lumps without trunks or shadows of their own
		town.cell = 400;
		forest.speck = 420;
	}

	// what the baked ground (scripts/blender/wolseong-ground.py) paints or builds in itself: shown only until it arrives
	const groundCode = new Builder();
	riverWater(b);
	eraHalls(b, g, taken, labels);
	crestWalk(groundCode, g);
	moatWork(b, labels, groundCode);

	{
		// until the pond is dug a meadow lies over its hollow, and once it is dug the islands stand in
		// the water: both are the ground's own turf, so neither shows a seam against the land
		const turf = (geo: THREE.BufferGeometry) => {
			const mesh = new THREE.Mesh(geo, p.ground);
			mesh.receiveShadow = true;
			return mesh;
		};
		const lid = new THREE.Group();
		lid.name = 'wolji-meadow';
		lid.userData.era = { to: POND_YEAR };
		lid.add(turf(meadowSheet(g)));
		const isles = new THREE.Group();
		isles.name = 'wolji-islands';
		isles.userData.era = { from: POND_YEAR };
		for (const isl of islands) isles.add(turf(islandCap(g, isl.pts)));
		root.add(lid, isles);
		const groundExtras = groundCode.build(p);
		root.add(groundExtras);
		// the stage's own water stays (its material, and the walk's wading); the glb's dated banks, walls and islands go in by era
		groundGlb(root, core, GROUND_GLB, { hides: [lid, isles, groundExtras], eras: [{ to: POND_YEAR }, { from: POND_YEAR }] });
	}
	b.setEra(760);
	woljeonggyo(b, labels);
	iljeonggyo(b, labels);
	b.setEra(POND_YEAR);
	woljiWorks(b, g, forest, labels, rand);
	b.setEra(647);
	{
		// the tower itself is the palace's; this is the swept ground round its foot
		const [cx, cz] = plan.cheomseongdae;
		box(b, 'path', at(cx, g.height(cx, cz), cz), 0, 0.05, 0, 22, 0.1, 22);
	}
	b.setEra(612);
	ghostBridge(b, g, forest, labels, rand);
	b.setEra();
	const fort = radiance(b, g, forest, cover, labels, rand);
	hwangnyongsa(b, g, labels, root);
	b.setEra(634);
	bunhwangsa(b, g, labels, root);
	b.setEra(HWARANG_YEAR);
	const yardY = hwarangYard(b, g, labels);
	b.setEra();
	city(g, town, forest);
	plant(g, forest);
	// after the city and the trees: the market draws from the town's and the forest's own dice, and
	// built last it leaves every other house's shade and every other tree's turn as they were
	const market = eastMarket(b, g, p, town, forest, labels, root);
	// the baked ground was made before the ward was levelled, so where it stands in for the code
	// ground the market lays its own floor over it (see `marketFloor`)
	void loadGlb(GROUND_GLB).then((scene) => {
		market.floor.visible = scene !== null;
	});

	// the palace's own places, in the years they can be pointed at
	for (const lm of walk.landmarks) labels.push({ id: LABEL_ID[lm.id] ?? lm.id, en: lm.en, ko: lm.ko, at: lm.at, status: lm.basis, note: lm.note.en, noteKo: lm.note.ko, era: lm.years });
	{
		// from 680 the storehouse goes by the name the Samguk Yusa gives the treasury
		const store = walk.landmarks.find((l) => l.id === 'store')!;
		labels.push({ id: 'cheonjon', en: 'Cheonjongo', ko: '천존고', at: store.at, status: 'recorded', note: 'Treasury of the flute and the zither', noteKo: '만파식적과 거문고를 간직한 보고', era: { from: 680 } });
	}
	labels.push({ id: 'wolseong', en: 'Wolseong', ko: '월성', at: [40, CREST + 26, -40], status: 'survey', note: 'Crescent rampart; outline from survey', noteKo: '초승달 꼴의 토성. 윤곽은 측량을 따랐다' });
	const rv = nearestOnPath(river, 150, 30).p;
	labels.push({
		id: 'namcheon',
		en: 'Southern Stream',
		ko: '남천',
		at: [rv[0], 6, rv[1]],
		status: 'survey',
		note: 'The south moat of the crescent. A stream, not a great river.',
		noteKo: '월성 남쪽을 해자처럼 두른 내. 큰 강이 아니라 시내다.'
	});

	meadow(g, cover, taken);

	const [fx, fz] = [Math.sin(fort.rot), Math.cos(fort.rot)];
	const eye: P2 = [fort.gate[0] + fx * 120, fort.gate[1] + fz * 120];
	const gh = GHOST;
	const ux = Math.cos(gh.angle);
	const uz = Math.sin(gh.angle);
	const south = uz < 0 ? -1 : 1;
	const gx = gh.at[0] + ux * south * 40 - uz * 62;
	const gz = gh.at[1] + uz * south * 40 + ux * 62;
	const extra: View[] = [
		{ id: 'radiance', en: 'Radiance Fortress', ko: '명활성', pos: [eye[0], g.height(eye[0], eye[1]) + 3, eye[1]], target: [fort.gate[0], fort.y + fort.ridge * 0.6, fort.gate[1]], fov: 42 },
		{ id: 'ghost', en: 'Ghost Bridge', ko: '귀교', pos: [gx, g.height(gx, gz) + 3, gz], target: [gh.at[0] - ux * south * 20, 4.5, gh.at[1] - uz * south * 20], fov: 50, era: { from: 612 } },
		{ id: 'hwarang', en: 'Hwarang yard', ko: '화랑 연무장', pos: [YARD.x + 70, yardY + 22, YARD.z + 80], target: [YARD.x, yardY + 2, YARD.z - 6], fov: 44, era: { from: HWARANG_YEAR } },
		...market.views
	];

	// the court and the gate guards are the palace's own people; the crowd here is the country round it
	const folk = new Folk('silla', g.height, 101);
	folk.circuit(TEMPLE.x, TEMPLE.z + 18, 20, 8, { y: g.height(TEMPLE.x, TEMPLE.z) + 0.3 });
	folk.circuit(BUNHWANG.x, BUNHWANG.z + 6, 9, 4, { y: g.height(BUNHWANG.x, BUNHWANG.z) + 0.3 });
	folk.knot(['hwarang', 'hwarang', 'archer', 'hwarang'], YARD.x, YARD.z + 12, 10, 6, { y: yardY, face: [YARD.x, YARD.z - YARD.d / 2] });
	folk.knot(['hwarang', 'guard', 'hwarang'], YARD.x - 26, YARD.z - 4, 8, 4, { y: yardY });
	const fleet = new Fleet(POND_WATER + 0.05, 'silla', 101);
	// the wards' houses are Blender's up close (scripts/blender/silla-house.py); the town's own blocks stand in far off
	root.add(townHouses(town, p));
	const [wx, wz] = centroid(plan.wolji.outer);
	fleet.moor('skiff', wx, wz, 0.7);

	const site = assemble({
		p,
		root,
		b,
		forest,
		town,
		cover,
		year: opts.year,
		mist: {
			height: g.height,
			box: { minX: -5000, maxX: 5000, minZ: -5000, maxZ: 5000 },
			layers: [
				{ y: 1.4, opacity: 0.22 },
				{ y: 4, opacity: 0.12 }
			]
		},
		labels,
		views: [...views(), ...extra],
		wardrobe: {
			dress: 'silla',
			x: plan.cheomseongdae[0] + 22,
			z: plan.cheomseongdae[1] + 6,
			note: 'Commoners in undyed white with a dark band at collar, cuffs and hem; rank in the official’s robe colour'
		},
		center: [0, -60],
		radius: 900,
		haze: '#cdd9de',
		water: { color: '#7eae98', roughness: 0.18, metalness: 0.03, minSpan: 500 },
		life: {
			bands: market.bands,
			kingdom: 'silla',
			walk: spine(),
			river: reach(river, 80, 40, 480),
			bank: 32,
			waterY: RIVER_WATER + 0.15,
			height: g.height,
			seed: 101,
			people: 22,
			boats: 3,
			boat: 0.48,
			folk,
			fleet
		}
	});

	/* ---- the palace joins the site: its rise, its years, its lamps, its hour */

	// it comes up out of the ground with everything else. The palace's own materials are patched as
	// they are; one that is shared with other worlds on the page (a figure's armour, or anything an
	// earlier build of this site already patched) is left alone and this build wears its own copy
	const patched = new Set<THREE.Material>();
	const copies = new Map<THREE.Material, THREE.Material>();
	const rising = (m: THREE.Material): THREE.Material => {
		if ((m as THREE.ShaderMaterial).isShaderMaterial || patched.has(m)) return m;
		if (m.userData.shared || risen.has(m)) {
			let copy = copies.get(m);
			if (!copy) {
				copy = m.clone();
				patchRise(copy, p.rise);
				patched.add(copy);
				copies.set(m, copy);
			}
			return copy;
		}
		patchRise(m, p.rise);
		patched.add(m);
		risen.add(m);
		return m;
	};
	walk.group.traverse((o) => {
		const mesh = o as THREE.Mesh;
		if (!mesh.material) return;
		mesh.material = Array.isArray(mesh.material) ? mesh.material.map(rising) : rising(mesh.material);
	});
	if (!opts.walk) {
		// the diorama is lit brighter and seen from far off: lift the leaves to sit with its own trees
		walk.group.traverse((o) => {
			const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
			if (o.parent?.name === 'flora' && m && !Array.isArray(m) && m.alphaTest > 0) m.color.setRGB(1.55, 1.7, 1.35);
		});
	}

	const kitLamps = site.lamps.length;
	const sunCol = new THREE.Color();
	const ambCol = new THREE.Color();
	const eyeAt = new THREE.Vector3(0, 400, 0);
	const syncYear = (year: number) => {
		walk.setYear(year);
		for (const k of kitSolids) k.solid.on = eraActive(k.era, year);
		for (const k of kitPlan) k.item.gone = !!k.era && !eraActive(k.era, year);
		// the same array the scene parks its lights by, so the palace's flames are lit too
		site.lamps.length = kitLamps;
		for (const l of walk.lamps) site.lamps.push([l.x, l.y, l.z]);
	};
	walk.plan.push(...kitPlan.map((k) => k.item));
	syncYear(site.year);

	const base = { setYear: site.setYear, tick: site.tick, view: site.view, setLight: site.setLight, dispose: site.dispose };
	site.walk = walk;
	site.setYear = (year) => {
		base.setYear(year);
		syncYear(year);
	};
	site.view = (camera, detail) => {
		eyeAt.copy(camera);
		base.view?.(camera, detail);
	};
	site.setLight = (mix) => {
		base.setLight(mix);
		walk.setNight(weight(mix, 'night'));
		walk.setGrassLight(
			blendColor(mix, (id) => GRASS_LIGHT[id][0], sunCol),
			blendColor(mix, (id) => GRASS_LIGHT[id][1], ambCol)
		);
	};
	site.tick = (t, dt) => {
		base.tick(t, dt);
		// the lawn waits for the land
		walk.grass.mesh.visible = p.rise.uRise.value >= 1 && (!!opts.walk || eyeAt.y - land.height(eyeAt.x, eyeAt.z) < 90);
		// a walker's own game drives the palace, with him in it; here it only has to live
		if (!opts.walk) walk.tick(t, Math.max(0, Math.min(0.1, dt)), eyeAt);
	};
	site.dispose = () => {
		for (const copy of copies.values()) copy.dispose();
		walk.dispose();
		base.dispose();
	};
	return site;
}
