import * as THREE from 'three';
import { Builder, Forest, Town, at, box, cylinder, beam, hall, fence, painted, type Palette } from './kit';
import { banners } from './fortress';
import { Folk } from './people';
import { type P2 } from './geo';
import type { EraRange, Label, View } from './types';
import { MARKET, MARKET_APRON, MARKET_Y, type MoonGround } from './moonGround';
import { Goods, stallShed, stallSpots, matPitch, rowSign, panBalance, clerkDesk, type ShedSpec, type Trade } from './marketGoods';

/**
 * The East Market (동시 東市) of Seorabeol.
 *
 * RECORD (Samguk Sagi): shops (시사) first open in the capital in 490; the East Market is set up in
 * 509; its office, the Dongsijeon, is entered under 508 with ten men; the rebel Chilsuk is beheaded
 * in the market in 631. READING: the ward east of Wolseong, a ward wall like the one dug ward, rows
 * by trade, post-built thatched sheds, the office keeping scale and measure. INVENTION: the gates,
 * the hall, the drum, the awnings and their colours, and every person in it. No coin is shown:
 * Silla struck none.
 *
 * Local frame: u = x - MARKET.x (east +), v = z - MARKET.z (south +). Halls face local +z, so
 * rot 0 faces south, PI north, -PI/2 west, +PI/2 east.
 */

export type MarketShed = { trade: Trade; u: number; v: number; rot: number; from: 490 | 509; hero?: number };
export type MarketPlan = {
	/** The ward wall's centre line, metres from the ward's centre on every side. */
	wall: number;
	/** `half`: half the gap left in the wall's centre line. */
	gates: { id: 's' | 'w' | 'e'; u: number; v: number; rot: number; half: number }[];
	sheds: MarketShed[];
	/** A mat at each inner shed's street end. */
	mats: { u: number; v: number; trade: Trade; from: 490 | 509 }[];
	/** Mats on open ground along the cross street, away from the rows: the pedlars who have no stall. */
	pitches: { u: number; v: number; trade: Trade; from: 490 | 509 }[];
};

/** A shed's footprint: five stalls of 4 m, 3.2 m deep. */
export const SHED = { w: 20, d: 3.2 };
/** The Dongsijeon's compound against the north wall: |u| < 21, v < -26. */
export const COMPOUND = { half: 21, south: -26 };

/** How far from the cross street's middle line the open-ground pitches lie, on either side. */
const PITCH_V = 6.2;

/** West rows and east rows, from the cross street south: [trade, v, rot]. */
const WEST: [Trade, number, number][] = [
	['hemp', 11, 0],
	['stoneware', 23, Math.PI],
	['silk', 35, 0],
	['lacquer', 47, Math.PI]
];
const EAST: [Trade, number, number][] = [
	['grain', 11, 0],
	['salt', 23, Math.PI],
	['fish', 35, 0],
	['iron', 47, Math.PI]
];

/** The ward's layout as plain numbers: what the test reads and what `eastMarket` builds from. */
export function marketPlan(): MarketPlan {
	const sheds: MarketShed[] = [];
	for (const [side, rows] of [
		[-1, WEST],
		[1, EAST]
	] as const) {
		for (const [trade, v, rot] of rows) {
			// the shops of 490 are the two lanes next to the cross street, one shed of each trade
			const early = v < 30;
			// bays run along the shed's local +x: the bay nearest the main street carries the best wares
			const hero = side < 0 === (rot === 0) ? 4 : 0;
			sheds.push({ trade, u: side * 17, v, rot, from: early ? 490 : 509, hero });
			sheds.push({ trade, u: side * 41, v, rot, from: 509 });
		}
	}
	sheds.push({ trade: 'horse', u: -41, v: -13, rot: 0, from: 509 });
	sheds.push({ trade: 'sundries', u: 41, v: -13, rot: 0, from: 509 });

	const mats: MarketPlan['mats'] = [];
	for (const [side, rows] of [
		[-1, WEST],
		[1, EAST]
	] as const) {
		for (const [trade, v] of rows) mats.push({ u: side * 5.4, v, trade, from: v < 30 ? 490 : 509 });
	}

	// both edges of the cross street, from the first shops on: the south edge behind the two rows
	// nearest the street, the north edge on the open ground by the well
	const pitches: MarketPlan['pitches'] = [
		{ u: -22, v: PITCH_V, trade: 'hemp', from: 490 },
		{ u: -12, v: PITCH_V, trade: 'stoneware', from: 490 },
		{ u: 12, v: PITCH_V, trade: 'grain', from: 490 },
		{ u: 22, v: PITCH_V, trade: 'salt', from: 490 },
		{ u: -17, v: -PITCH_V, trade: 'stoneware', from: 490 },
		{ u: -8.5, v: -PITCH_V, trade: 'sundries', from: 490 },
		{ u: 8.5, v: -PITCH_V, trade: 'grain', from: 490 },
		{ u: 22, v: -PITCH_V, trade: 'sundries', from: 490 }
	];

	return {
		wall: 61.5,
		gates: [
			{ id: 's', u: 0, v: 61.5, rot: 0, half: 5.2 },
			{ id: 'w', u: -61.5, v: 0, rot: -Math.PI / 2, half: 2.4 },
			{ id: 'e', u: 61.5, v: 0, rot: Math.PI / 2, half: 2.4 }
		],
		sheds,
		mats,
		pitches
	};
}

/** The ward's five tags. Every one is `placed`: a recorded thing whose spot and form are ours. */
export function marketLabels(y: number, officeRidge: number): Label[] {
	const X = MARKET.x;
	const Z = MARKET.z;
	return [
		{
			id: 'east-market',
			en: 'East Market',
			ko: '동시',
			// over the rows, clear of the three tags in the square to the north
			at: [X, y + 16, Z + 30],
			status: 'placed',
			era: { from: 509 },
			size: 70,
			note: 'Samguk Sagi: the East Market is set up in 509; its office, the Dongsijeon, is entered the year before. Where it stood is not known and nothing of it has been dug. This ward east of Wolseong is our reading; the wall, the sheds, the awnings and the drum are invented',
			noteKo: '삼국사기: 509년에 동시를 두었고, 관청 동시전은 그 전해에 두었다고 적었다. 자리는 전하지 않고 발굴된 것도 없다. 월성 동쪽의 이 방은 우리의 추정이며, 담과 가게와 차일과 북은 지어낸 것이다'
		},
		{
			id: 'sisa',
			en: 'Market shops',
			// with its hanja: bare 시사 reads first as "current affairs"
			ko: '시사(市肆)',
			at: [X, y + 12, Z + 15],
			status: 'placed',
			era: { from: 490, to: 509 },
			size: 50,
			note: 'Samguk Sagi, 490: shops first opened in the capital to pass the goods of the four quarters. No record places them. They stand here on the reading that the East Market of 509 grew from them; another reading sets them beside Wolseong',
			noteKo: '삼국사기 490년: 서울에 처음 시사를 열어 사방의 물화를 통하게 했다. 자리는 전하지 않는다. 509년의 동시가 여기서 비롯했다는 풀이를 따라 이곳에 두었고, 월성 곁이었다는 풀이도 있다'
		},
		{
			id: 'dongsijeon',
			en: 'Dongsijeon',
			ko: '동시전',
			at: [X, y + officeRidge + 3, Z - 50],
			status: 'placed',
			era: { from: 509 },
			note: 'The market office. The Samguk Sagi’s book of offices (Jikgwanji) has it set up in Jijeung’s ninth year, 508: two overseers (gam), two daesa, two scribes and four clerks. What they did is inferred from Tang and Japanese law; the hall is ours',
			noteKo: '직관지에 지증왕 9년(508)에 두었다고 적힌 시장 관청. 감 둘, 대사 둘, 서생 둘, 사 넷. 맡은 일은 당과 일본의 법에서 미루어 본 것이고, 건물은 우리가 지었다'
		},
		{
			id: 'market-scale',
			en: 'Scale and measures',
			// 되·말, the two measures: bare 말 beside the horse-gear row reads as "horse"
			ko: '저울과 되·말',
			at: [X - 13, y + 7, Z - 17],
			status: 'placed',
			era: { from: 509 },
			note: 'Silla weights have been dug up at Busan, Daegu and Gyeongju, most of them later than these years; no scale beam has. Cloth and grain were the money: Silla struck no coin',
			noteKo: '신라의 저울추는 부산, 대구, 경주에서 나왔으나 대부분 이보다 뒤의 것이고, 저울대는 나오지 않았다. 값은 베와 곡식으로 치렀다. 신라는 돈을 찍지 않았다'
		},
		{
			id: 'market-post',
			en: 'Punishment ground',
			ko: '형장',
			at: [X + 16, y + 5, Z - 11],
			status: 'placed',
			era: { from: 631 },
			note: 'Samguk Sagi, 631: the rebel Chilsuk is beheaded in the East Market. The spot within it is ours',
			noteKo: '삼국사기 631년: 반란을 꾀한 칠숙을 동시에서 베었다. 시장 안 어디였는지는 우리가 정했다'
		}
	];
}

export type MarketBuild = {
	y: number;
	ridge: number;
	bands: { era: EraRange; folk: Folk }[];
	views: View[];
	/** The ward's own floor sheet, hidden: the site shows it once a baked ground stands in for the code ground. */
	floor: THREE.Mesh;
};

/** Raw earth and unpainted wood for the ward's gates: nothing here is the state's red. */
const GATE_PAINT = { timber: '#8a5a3a', green: '#6b5a3c', bracket: '#7a5a3c' };
/** Post radius of the two one-bay pavilions: the kit's default for a 3.6 m bay is a palace column, wider than the men inside. */
const PAVILION_POST = 0.16;
/** The gate floors: a 0.15 m stylobate under its 0.03 m cap. */
const GATE_FLOOR = 0.18;

/** How far past the ward's rectangle the levelled ground runs back into the country (the apron and its ease). */
const FLOOR_REACH = MARKET_APRON + 6;
/** Trodden earth as the baked ground paints it (EARTH in scripts/blender/wolseong-ground.py), so the floor and the road round it read as one. */
const FLOOR_EARTH = '#9c8c6e';

/**
 * The ward's trodden earth as a sheet of its own, at the code ground's heights. Wolseong's baked
 * ground (static/models/scenes/wolseong-ground.glb) was made before the market was levelled: where
 * it stands in for the code ground it shows turf here, on a thinned mesh that strays up to 0.2 m
 * from the stage's posts. `MARKET_Y` stands over that ground, so this sheet lies above it across
 * the ward, its apron and the ease down to the road, and a skirt at its rim closes it to the ground.
 * It is built hidden; the site shows it only when a baked ground has taken the code ground's place.
 * It can go once the ground is baked again from moonGround.ts with the ward as trodden earth.
 */
function marketFloor(g: MoonGround): THREE.Mesh {
	// posts: every metre across the ease (and one more for the skirt), every 6 m across the level floor
	const axis = (c: number, half: number): number[] => {
		const flat = half + MARKET_APRON;
		const out: number[] = [];
		for (let d = -(half + FLOOR_REACH + 1); d < -flat; d += 1) out.push(c + d);
		const n = Math.ceil((flat * 2) / 6);
		for (let i = 0; i <= n; i++) out.push(c - flat + (flat * 2 * i) / n);
		for (let d = flat + 1; d <= half + FLOOR_REACH + 1; d += 1) out.push(c + d);
		return out;
	};
	const xs = axis(MARKET.x, MARKET.w / 2);
	const zs = axis(MARKET.z, MARKET.d / 2);
	const nx = xs.length;
	const nz = zs.length;
	const pos = new Float32Array(nx * nz * 3);
	for (let j = 0; j < nz; j++) {
		for (let i = 0; i < nx; i++) pos.set([xs[i], g.height(xs[i], zs[j]), zs[j]], (j * nx + i) * 3);
	}
	const index: number[] = [];
	for (let j = 0; j < nz - 1; j++) {
		for (let i = 0; i < nx - 1; i++) {
			const a = j * nx + i;
			const d = a + nx;
			index.push(a, d, a + 1, a + 1, d, d + 1);
		}
	}
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	geo.setIndex(index);
	geo.computeVertexNormals();
	// the rim is the skirt: a metre out and, once the ground's own normals are taken, a metre down,
	// under the ground it meets
	for (let j = 0; j < nz; j++) {
		for (let i = 0; i < nx; i++) {
			if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) pos[(j * nx + i) * 3 + 1] -= 1;
		}
	}
	const mat = new THREE.MeshStandardMaterial({ color: FLOOR_EARTH, roughness: 0.95, metalness: 0 });
	mat.name = 'market-floor';
	const mesh = new THREE.Mesh(geo, mat);
	// the walk reads the ground from its sampler: a name that starts with "ground" keeps this sheet out of its solids
	mesh.name = 'ground-market';
	mesh.receiveShadow = true;
	mesh.visible = false;
	return mesh;
}

/**
 * Build the ward into `b`, `town` and `forest`, push its labels, add its wares and its floor to
 * `root`, and hand back its crowds and views. Leaves all three builders on their shared base.
 */
export function eastMarket(b: Builder, g: MoonGround, p: Palette, town: Town, forest: Forest, labels: Label[], root: THREE.Group): MarketBuild {
	const X = MARKET.x;
	const Z = MARKET.z;
	const Y = MARKET_Y;
	const W = (u: number, v: number): P2 => [X + u, Z + v];
	const plan = marketPlan();
	const early = new Goods({ from: 490 });
	const late = new Goods({ from: 509 });
	const goodsOf = (from: 490 | 509) => (from === 490 ? early : late);

	const specOf = (s: MarketShed): ShedSpec => ({ trade: s.trade, x: X + s.u, z: Z + s.v, y: Y, rot: s.rot, hero: s.hero });
	/** The pole at a shed's street end, a step out from its front corner and clear of the awnings. */
	const signAt = (s: MarketShed): P2 => {
		const inward = s.u < 0 ? 1 : -1;
		const front = Math.abs(s.rot) < 1 ? 1 : -1;
		return W(s.u + inward * (SHED.w / 2 + 0.7), s.v + front * 2.6);
	};
	const shedsOf = (from: 490 | 509): void => {
		for (const s of plan.sheds) {
			if (s.from !== from) continue;
			stallShed(b, goodsOf(from), specOf(s));
			const [sx, sz] = signAt(s);
			rowSign(b, goodsOf(from), sx, Y, sz, s.trade);
		}
		for (const m of plan.mats) {
			if (m.from === from) matPitch(b, goodsOf(from), X + m.u, Y, Z + m.v, 0, m.trade);
		}
		// the pitches lie long side to the cross street
		for (const m of plan.pitches) {
			if (m.from === from) matPitch(b, goodsOf(from), X + m.u, Y, Z + m.v, Math.PI / 2, m.trade);
		}
	};
	/** Small parts that a walker should pass through: built with the footprint report switched off. */
	const soft = (fn: () => void): void => {
		const s = b.solid;
		b.solid = null;
		try {
			fn();
		} finally {
			b.solid = s;
		}
	};

	/* ---------------------------------------------------------------- every year */

	// two lamps by the road where the main street leaves it. The kit's lamp glow is not dated, so
	// these stand in every year, post and light together, and no glow hangs over bare ground.
	for (const u of [-7, 7]) b.lampPost(X + u, g.height(X + u, Z + 66), Z + 66);

	/* ---------------------------------------------------------------- 490: the shops (시사) */

	b.setEra(490);
	// the well: a stone ring with dark water a hand below the lip
	cylinder(b, 'stone', at(X - 23, Y, Z - 9), 0, 0.3, 0, 0.9, 0.95, 0.6, 10);
	b.push('dark', new THREE.CircleGeometry(0.7, 10).rotateX(-Math.PI / 2), at(X - 23, Y + 0.61, Z - 9));
	shedsOf(490);
	// shade: the great tree by the well, clear of the rows, and one in each far corner of the open ground
	forest.setEra(490);
	forest.add('zelkova', X - 24, Y, Z - 20, 13);
	forest.add('zelkova', X - 52, Y, Z - 32, 11);
	forest.add('zelkova', X + 53, Y, Z - 30, 10);
	forest.setEra();

	/* ---------------------------------------------------------------- 509: the walled ward (동시) */

	b.setEra(509);

	// the ward wall (방장): earth under a tile coping. The north and south runs own the corners and
	// the side runs butt into them, so no two faces lie in one plane.
	const R = plan.wall;
	const gap = (id: 's' | 'w' | 'e') => plan.gates.find((gt) => gt.id === id)!.half;
	const butt = 0.36;
	painted(b, { plaster: '#cbb58a' }, () => {
		const run = (a: P2, c: P2) => fence(b, [a, c], () => Y, 2.4, 0.7);
		run(W(-R, -R), W(R, -R));
		run(W(-R, R), W(-gap('s'), R));
		run(W(gap('s'), R), W(R, R));
		run(W(-R, -R + butt), W(-R, -gap('w')));
		run(W(-R, gap('w')), W(-R, R - butt));
		run(W(R, -R + butt), W(R, -gap('e')));
		run(W(R, gap('e')), W(R, R - butt));
	});

	// the drain outside the wall, drawn flat. It runs under the three gate floors; a stone slab
	// lies at the foot of each gate's outer steps.
	soft(() => {
		const D = 62.6;
		for (const s of [1, -1]) {
			box(b, 'dark', at(X, Y, Z + s * D), 0, 0, 0, 2 * D + 0.8, 0.12, 0.8);
			box(b, 'dark', at(X + s * D, Y, Z), 0, 0, 0, 0.8, 0.12, 2 * D - 0.8);
		}
		box(b, 'stone', at(X, Y, Z + 66.4), 0, 0.02, 0, 4.0, 0.12, 1.4);
		box(b, 'stone', at(X - 66.4, Y, Z), 0, 0.02, 0, 1.4, 0.12, 3.6);
		box(b, 'stone', at(X + 66.4, Y, Z), 0, 0.02, 0, 1.4, 0.12, 3.6);
	});

	// the gates: open halls a walker passes through, their leaves folded back against the side walls
	const marketGate = (u: number, v: number, rot: number, great: boolean): void => {
		const m = at(X + u, Y, Z + v, rot);
		const bays = great ? [2.8, 3.6, 2.8] : [3.6];
		const w = bays.reduce((a, c) => a + c, 0);
		painted(b, GATE_PAINT, () => {
			hall(b, m, {
				bays,
				depth: [2.4, 2.4],
				colH: great ? 3.1 : 3.0,
				base: 0.15,
				front: 'open',
				back: 'open',
				sides: 'wall',
				steps: ['s', 'n'],
				roof: { kind: great ? 'hipgable' : 'gable', chimi: false, h: great ? 2.2 : 1.8 }
			});
			for (const s of [1, -1]) box(b, 'timber', m, s * (w / 2 - 0.25), 0.33 + 1.3, 0, 0.12, 2.6, 2.0);
		});
	};
	for (const gt of plan.gates) marketGate(gt.u, gt.v, gt.rot, gt.id === 's');

	// the Dongsijeon: a fenced compound against the north wall, a hall and two wings round a yard
	const C = COMPOUND.half;
	const S = COMPOUND.south;
	fence(b, [W(-C, -R), W(-C, S)], () => Y, 1.8, 0.55);
	fence(b, [W(C, -R), W(C, S)], () => Y, 1.8, 0.55);
	fence(b, [W(-C + 0.29, S), W(-2.4, S)], () => Y, 1.8, 0.55);
	fence(b, [W(2.4, S), W(C - 0.29, S)], () => Y, 1.8, 0.55);
	marketGate(0, S, 0, false);
	// the state's building, in the state's red and white, and the tallest roof in the ward
	const office = hall(b, at(X, Y, Z - 50), {
		bays: [3, 3, 3.4, 3, 3],
		depth: [3.2, 3.2],
		colH: 3.4,
		base: 0.6,
		front: 'open',
		back: 'wall',
		sides: 'wall',
		steps: ['s'],
		roof: { kind: 'hipgable', chimi: false }
	});
	const hallFloor = Y + 0.63;
	const wingFloor = Y + 0.33;
	const wing = (side: 1 | -1): THREE.Matrix4 => {
		// the west wing looks east across the yard, the east wing west
		const m = at(X + side * 14, Y, Z - 38, (-side * Math.PI) / 2);
		hall(b, m, { bays: [3, 3, 3], depth: [3], colH: 2.8, base: 0.3, front: 'open', back: 'wall', sides: 'wall', steps: [], roof: { kind: 'gable', chimi: false } });
		return m;
	};
	const westWing = wing(-1);
	wing(1);
	// two desks under the hall's eaves, two in the scribes' wing
	for (const s of [1, -1]) clerkDesk(b, late, at(X + s * 3.2, hallFloor, Z - 48.6));
	const SCRIBES: P2[] = [W(14, -41), W(14, -35)];
	for (const [sx, sz] of SCRIBES) clerkDesk(b, late, at(sx, wingFloor, sz, -Math.PI / 2));
	// the measures' wing: the standard measures in a row, and grain to prove them with
	const inWest = (lx: number, lz: number, rot = 0) => westWing.clone().multiply(at(lx, 0.33, lz, rot));
	for (const lx of [-3.6, -2.8, -2.0, -1.2]) late.put('measure', inWest(lx, -0.5));
	late.put('bale', inWest(2.4, -0.6, 0.2));
	late.put('bale', inWest(3.4, -0.5, -0.15));

	// the drum (북집): one bay, lower than the office. The drum hangs in a frame, its face down the street.
	hall(b, at(X, Y, Z - 13), { bays: [3.6], depth: [3.6], colH: 3.2, r: PAVILION_POST, base: 0.3, front: 'open', back: 'open', sides: 'open', steps: [], roof: { kind: 'pyramid', chimi: false, h: 2.2 } });
	{
		const m = at(X, Y, Z - 13);
		const barrel = new THREE.CylinderGeometry(0.55, 0.55, 1.0, 16, 1, true).rotateX(Math.PI / 2).applyMatrix4(at(X, Y + 1.75, Z - 13));
		b.pushColored('plaster', barrel, '#7a2430');
		for (const s of [1, -1]) {
			const skin = new THREE.CircleGeometry(0.55, 16);
			if (s < 0) skin.rotateY(Math.PI);
			skin.applyMatrix4(at(X, Y + 1.75, Z - 13 + s * 0.5));
			b.pushColored('plaster', skin, '#e9e2cf');
		}
		const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
		beam(b, 'wood', m, v3(-0.68, 0.33, 0), v3(-0.68, 2.5, 0), 0.12);
		beam(b, 'wood', m, v3(0.68, 0.33, 0), v3(0.68, 2.5, 0), 0.12);
		beam(b, 'wood', m, v3(-0.8, 2.45, 0), v3(0.8, 2.45, 0), 0.12);
		beam(b, 'wood', m, v3(-0.8, 0.4, 0), v3(0.8, 0.4, 0), 0.14);
		b.solid?.({ kind: 'box', x: X, z: Z - 13, w: 1.5, d: 1.1, yaw: 0, y0: Y + 0.33, y1: Y + 2.5, era: b.eraNow });
	}

	// the weighing pavilion: the office's pan balance, where a disputed bolt or bale is settled
	hall(b, at(X - 13, Y, Z - 17), { bays: [3.6], depth: [3.6], colH: 2.6, r: PAVILION_POST, base: 0.15, front: 'open', back: 'open', sides: 'open', steps: [], roof: { kind: 'pyramid', chimi: false, h: 1.6 } });
	panBalance(b, late, at(X - 13, Y + GATE_FLOOR, Z - 17));

	// the notice board: a blank board under a little roof. No writing is shown.
	{
		const m = at(X + 10, Y, Z - 22);
		box(b, 'wood', m, -1.3, 1.1, 0, 0.12, 2.2, 0.12);
		box(b, 'wood', m, 1.3, 1.1, 0, 0.12, 2.2, 0.12);
		box(b, 'white', m, 0, 1.4, 0.04, 2.4, 1.4, 0.06);
		soft(() => box(b, 'dark', m, 0, 2.25, 0, 2.9, 0.1, 0.5));
	}

	// the punishment ground: a post on a patch of gravel
	box(b, 'gravel', at(X + 16, Y, Z - 11), 0, 0.02, 0, 6, 0.12, 6);
	cylinder(b, 'wood', at(X + 16, Y, Z - 11), 0, 1.1, 0, 0.09, 0.11, 2.2, 6);

	// the crate a storyteller stands on
	box(b, 'wood', at(X + 29, Y, Z - 8), 0, 0.3, 0, 0.6, 0.6, 0.6);

	// the horse yard: two tether rails, a trough and hay. The rails stand empty.
	for (const v of [-40, -50]) {
		for (let u = -54; u <= -40; u += 2) cylinder(b, 'wood', at(X + u, Y, Z + v), 0, 0.6, 0, 0.07, 0.08, 1.2, 6);
		beam(b, 'wood', at(X, Y, Z + v), new THREE.Vector3(-54.2, 1.1, 0), new THREE.Vector3(-39.8, 1.1, 0), 0.09);
		b.solid?.({ kind: 'box', x: X - 47, z: Z + v, w: 14.4, d: 0.12, yaw: 0, y0: Y + 0.7, y1: Y + 1.16, era: b.eraNow });
	}
	{
		const m = at(X - 32, Y, Z - 45);
		box(b, 'wood', m, 0, 0.3, 0, 2.6, 0.08, 0.7);
		box(b, 'wood', m, 0, 0.5, 0.33, 2.6, 0.4, 0.06);
		box(b, 'wood', m, 0, 0.5, -0.33, 2.6, 0.4, 0.06);
		box(b, 'wood', m, 1.1, 0.25, 0, 0.12, 0.5, 0.7);
		box(b, 'wood', m, -1.1, 0.25, 0, 0.12, 0.5, 0.7);
	}
	for (const [u, v] of [
		[-30, -54],
		[-33, -56],
		[-28, -57],
		[-36, -57.5],
		[-38.5, -55.5],
		[-26.5, -52.5],
		[-27, -34],
		[-29.5, -32.5],
		[-31.5, -35]
	]) {
		cylinder(b, 'thatch', at(X + u, Y, Z + v), 0, 0.55, 0, 0, 0.9, 1.1, 8);
	}
	// what the pack horses brought, set down along the north wall, and water jars by the west wall
	// (two rows of bales lying along the wall, and a third laid in the hollow between them)
	for (let i = 0; i < 8; i++) {
		late.put('bale', at(X - 56 + i * 0.9, Y, Z - 60.55, i % 3 === 0 ? 0.05 : -0.03));
		late.put('bale', at(X - 56 + i * 0.9, Y, Z - 60.03, i % 3 === 1 ? 0.06 : -0.02));
		if (i < 6) late.put('bale', at(X - 55.55 + i * 0.9, Y + 0.41, Z - 60.29, 0.02));
	}
	b.solid?.({ kind: 'box', x: X - 52.85, z: Z - 60.3, w: 7.2, d: 1.0, yaw: 0, y0: Y, y1: Y + 0.9, era: b.eraNow });

	// the store yard: three raised storehouses, jars and bales
	town.setEra(509);
	for (const u of [32, 42, 52]) town.put('store', X + u, Y, Z - 50, 0, 7, 5.5, 7);
	town.put('jars', X + 30, Y, Z - 38, 0.3, 2.6, 1.6, 1.3);
	town.put('jars', X + 38, Y, Z - 36, 0.3, 2.6, 1.6, 1.3);
	town.put('jars', X - 58.6, Y, Z - 36, Math.PI / 2, 2.6, 1.6, 1.3);
	town.put('jars', X - 58.6, Y, Z - 55, Math.PI / 2, 2.6, 1.6, 1.3);
	town.setEra();
	for (let i = 0; i < 6; i++) late.put('bale', at(X + 46 + (i % 3) * 3, Y, Z - 38 + (i < 3 ? 0 : 0.6), i < 3 ? 0 : 0.1));

	shedsOf(509);

	// lantern posts at the office gate and the middle of the street. They carry no light: a kit lamp
	// burns in every year, and these four stand on ground that is bare before 509.
	for (const [u, v] of [
		[-6, -22],
		[6, -22],
		[-5.6, 29],
		[5.6, 29]
	]) {
		box(b, 'stone', at(X + u, Y, Z + v), 0, 0.9, 0, 0.32, 1.8, 0.32);
		soft(() => {
			box(b, 'dark', at(X + u, Y, Z + v), 0, 2.31, 0, 0.5, 0.06, 0.5);
			b.pushColored('plaster', new THREE.BoxGeometry(0.36, 0.46, 0.36).applyMatrix4(at(X + u, Y + 2.05, Z + v)), '#e6d6a8');
		});
	}
	banners(
		b,
		[-6.5, 6.5].map((u): [number, number, number] => [X + u, g.height(X + u, Z + 64.5), Z + 64.5]),
		'blue'
	);

	b.setEra();
	town.setEra();
	forest.setEra();

	const floor = marketFloor(g);
	root.add(floor, early.build(p), late.build(p));

	/* ---------------------------------------------------------------- people */

	const shedSpots = (s: MarketShed) => stallSpots(specOf(s));
	/** A seller at every mat laid in the year `from`: nobody sits by a mat that is not there yet. */
	const matSellers = (folk: Folk, from: 490 | 509): void => {
		for (const m of plan.mats) {
			if (m.from !== from) continue;
			// each mat's seller stands on the shed side of it, looking over her wares at the street
			const side = m.u < 0 ? 1 : -1;
			folk.stand('woman', X + m.u - side * 1.0, Z + m.v, (side * Math.PI) / 2);
		}
		for (const m of plan.pitches) {
			if (m.from !== from) continue;
			// a pedlar stands behind her mat and looks over it at the cross street
			const away = m.v > 0 ? 1 : -1;
			folk.stand('woman', X + m.u, Z + m.v + away * 1.2, away > 0 ? Math.PI : 0);
		}
	};

	// the shops of 490 and after
	const first = new Folk('silla', g.height, 490);
	{
		let k = 0;
		for (const s of plan.sheds) {
			if (s.from !== 490) continue;
			const spots = shedSpots(s);
			for (const bay of [0, 2, 4]) {
				const sp = spots[bay];
				first.stand(k % 4 === 3 ? 'man' : 'woman', sp.seller[0], sp.seller[1], sp.yaw);
				k++;
			}
			const mid = spots[2];
			first.knot(['woman', 'man', 'woman'], mid.buyer[0], mid.buyer[1], 1.2, 3, { face: [mid.x, mid.z] });
		}
		matSellers(first, 490);
		first.walk(['man', 'woman', 'woman', 'man'], [W(0, 56), W(0, 6)], 6, { lane: 3 });
	}

	// the market of 509 and after
	const second = new Folk('silla', g.height, 509);
	{
		let n = 0;
		for (const s of plan.sheds) {
			if (s.from !== 509) continue;
			const spots = shedSpots(s);
			// READING: the New Book of Tang has Silla's markets all women buying and selling (8th to 9th century)
			const seller = s.trade === 'iron' || s.trade === 'horse' ? 'man' : 'woman';
			for (const bay of [0, 2, 4]) {
				const sp = spots[bay];
				second.stand(seller, sp.seller[0], sp.seller[1], sp.yaw);
			}
			// the sundries row's knot keeps to bay 3, clear of the storyteller's crowd of 651
			const sp = spots[s.trade === 'sundries' ? 3 : n % 2 === 0 ? 1 : 3];
			const fine = s.trade === 'silk' || s.trade === 'lacquer';
			second.knot(fine ? ['lady', 'woman', 'lady'] : ['woman', 'man', 'woman'], sp.buyer[0], sp.buyer[1], 1.2, 3, { face: [sp.x, sp.z] });
			n++;
		}
		matSellers(second, 509);

		// the Dongsijeon's ten men, the recorded count. Blue for the two overseers (ranks 10 to 11), yellow below.
		const BLUE = '#2f5fa8';
		const YELLOW = '#d1a43a';
		for (const s of [1, -1]) second.stand('official', X + s * 3, Z - 46.3, 0, { y: hallFloor, cloth: BLUE });
		// the two daesa stand behind the balance and look south over it, clear of the weights table and the measures
		for (const s of [1, -1]) second.stand('official', X - 13 + s * 0.65, Z - 17 - 0.95, -s * 0.2, { y: Y + GATE_FLOOR, cloth: YELLOW });
		for (const [sx, sz] of SCRIBES) second.stand('official', sx + 0.7, sz, -Math.PI / 2, { y: wingFloor, cloth: YELLOW });
		second.stand('official', X + 9.3, Z - 20.5, Math.PI, { cloth: YELLOW });
		second.stand('official', X + 10.9, Z - 20.3, Math.PI, { cloth: YELLOW });
		second.stand('official', X + 3.6, Z - 21, 0, { cloth: YELLOW });
		second.stand('official', X - 3.5, Z - 1.5, 0.6, { cloth: YELLOW });

		second.gate(X, Z + 61.5, 0, { half: 5.5, out: 5 });

		// through the great gate: its floor stands a step above the street
		const floorY = (x: number, z: number) => (Math.abs(x - X) < 5.7 && Math.abs(z - (Z + 61.5)) < 3.5 ? Y + GATE_FLOOR : Math.abs(z - Z) < R ? Y : g.height(x, z));
		// kept to the middle bay, clear of the gate's posts
		second.walk(['man', 'woman', 'woman', 'man'], [W(0, 68), W(0, 6)], 8, { lane: 1.4, y: floorY });
		second.walk(['woman', 'man', 'woman'], [W(-58, 0), W(58, 0)], 6);
		for (const s of [1, -1]) {
			for (const v of [17, 41]) second.walk(['woman', 'woman', 'man'], [W(s * 8, v), W(s * 52, v)], 3, { lane: 1.2 });
		}
	}

	// INVENTION, from the chronicle's scene of 651: a storyteller on a crate, his crowd, and Munhee
	// at the persimmon stall beside them
	const story = new Folk('silla', g.height, 651);
	{
		const crate = W(29, -8);
		const crowd = W(27, -12.5);
		story.stand('man', crate[0], crate[1], Math.atan2(crowd[0] - crate[0], crowd[1] - crate[1]), { y: Y + 0.6 });
		story.knot(['man', 'woman', 'man', 'woman'], crowd[0], crowd[1], 2.6, 8, { face: crate });
		const persimmons = shedSpots(plan.sheds.find((s) => s.trade === 'sundries')!)[0];
		story.stand('lady', persimmons.buyer[0], persimmons.buyer[1], Math.PI, { cloth: '#e07fa8' });
	}

	labels.push(...marketLabels(Y, office.ridge));

	return {
		y: Y,
		ridge: office.ridge,
		bands: [
			{ era: { from: 490 }, folk: first },
			{ era: { from: 509 }, folk: second },
			{ era: { from: 651, to: 654 }, folk: story }
		],
		floor,
		views: [
			{ id: 'market', en: 'East Market', ko: '동시', pos: [X - 95, Y + 70, Z + 150], target: [X, Y + 2, Z - 5], fov: 44, era: { from: 490 } },
			{ id: 'market-street', en: 'Market street', ko: '시장 길', pos: [X, Y + 2.2, Z + 55], target: [X, Y + 4, Z - 13], fov: 55, era: { from: 509 } }
		]
	};
}
