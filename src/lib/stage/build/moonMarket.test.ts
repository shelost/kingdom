import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Builder, Forest, Town, type KitSolid, type Palette } from './kit';
import { CORE, ROAM, GRID, MARKET, MARKET_APRON, MARKET_Y, MARKET_CELL, cityAt, reserved, roadAt, marketDist, makeMoonGround } from './moonGround';
import { SHED, COMPOUND, marketPlan, marketLabels, eastMarket } from './moonMarket';

const X = MARKET.x;
const Z = MARKET.z;
const HW = MARKET.w / 2;
const HD = MARKET.d / 2;

describe('the East Market ward: where it lies', () => {
	it('is one block of the city grid', () => {
		expect(X).toBe(888 + 140 * MARKET_CELL.i);
		expect(Z).toBe(-641 + 140 * MARKET_CELL.j);
		expect(X).toBe(GRID.x0 + MARKET_CELL.i * GRID.pitch + GRID.pitch / 2);
		expect(Z).toBe(GRID.z0 + MARKET_CELL.j * GRID.pitch + GRID.pitch / 2);
		expect(MARKET.w).toBe(GRID.pitch - 2 * GRID.road);
		expect(MARKET.d).toBe(GRID.pitch - 2 * GRID.road);
	});

	it('is inside the fine ground and the ground a walker may roam', () => {
		for (const box of [CORE, ROAM]) {
			expect(X - HW).toBeGreaterThan(box.minX);
			expect(X + HW).toBeLessThan(box.maxX);
			expect(Z - HD).toBeGreaterThan(box.minZ);
			expect(Z + HD).toBeLessThan(box.maxZ);
		}
	});

	it('is city ground that no palace, temple, tomb or stream has taken, and no painted road crosses it', () => {
		for (let i = 0; i < 9; i++) {
			for (let j = 0; j < 9; j++) {
				const x = X - HW + (MARKET.w * i) / 8;
				const z = Z - HD + (MARKET.d * j) / 8;
				expect(cityAt(x, z)).toBe(true);
				expect(reserved(x, z, 10)).toBe(false);
			}
		}
		for (let i = 1; i < 8; i++) {
			for (let j = 1; j < 8; j++) expect(roadAt(X - HW + (MARKET.w * i) / 8, Z - HD + (MARKET.d * j) / 8)).toBe(false);
		}
	});
});

describe('the East Market ward: its ground', () => {
	const g = makeMoonGround();

	it('is cut level', () => {
		for (let x = X - HW + 1.5; x < X + HW; x += 3) {
			for (let z = Z - HD + 1.5; z < Z + HD; z += 3) expect(Math.abs(g.height(x, z) - MARKET_Y)).toBeLessThan(0.01);
		}
	});

	it('meets the roads round it without a kerb', () => {
		// rays outward from the edge on all four sides, sampled every metre, 12 m out
		let worst = 0;
		for (let t = -HW; t <= HW; t += 4.5) {
			const rays: [number, number, number, number][] = [
				[X + t, Z + HD, 0, 1],
				[X + t, Z - HD, 0, -1],
				[X + HW, Z + t, 1, 0],
				[X - HW, Z + t, -1, 0]
			];
			for (const [x0, z0, dx, dz] of rays) {
				let prev = g.height(x0, z0);
				for (let d = 1; d <= 12; d++) {
					const y = g.height(x0 + dx * d, z0 + dz * d);
					worst = Math.max(worst, Math.abs(y - prev));
					prev = y;
				}
			}
		}
		expect(worst).toBeLessThan(0.2);
	});

	it('is bare earth where no grass grows', () => {
		expect(g.color(X, Z, MARKET_Y, 0)).toBe('#c2ae84');
		expect(g.grow(X, Z, MARKET_Y, 0)).toBe(0);
		expect(marketDist(X, Z)).toBeLessThan(0);
	});
});

describe('the East Market ward: its plan', () => {
	const plan = marketPlan();

	it('has eighteen sheds of ten trades, four of them the shops of 490', () => {
		expect(plan.sheds).toHaveLength(18);
		expect(new Set(plan.sheds.map((s) => s.trade)).size).toBe(10);
		const early = plan.sheds.filter((s) => s.from === 490);
		expect(early.map((s) => s.trade).sort()).toEqual(['grain', 'hemp', 'salt', 'stoneware']);
		for (const s of plan.sheds) expect([490, 509]).toContain(s.from);
	});

	it('keeps every shed inside the wall, off both streets and out of the office compound', () => {
		for (const s of plan.sheds) {
			const u0 = s.u - SHED.w / 2;
			const u1 = s.u + SHED.w / 2;
			const v0 = s.v - SHED.d / 2;
			const v1 = s.v + SHED.d / 2;
			expect(Math.max(Math.abs(u0), Math.abs(u1), Math.abs(v0), Math.abs(v1))).toBeLessThan(58);
			// the main street, |u| < 5, runs from the cross street to the great gate
			expect(u0 > 5 || u1 < -5).toBe(true);
			// the cross street, |v| < 4, runs wall to wall
			expect(v0 > 4 || v1 < -4).toBe(true);
			// the compound
			expect(u0 > COMPOUND.half || u1 < -COMPOUND.half || v0 > COMPOUND.south).toBe(true);
		}
	});

	it('lets no two sheds overlap, awnings included', () => {
		const rect = (s: (typeof plan.sheds)[number]) => {
			const front = Math.abs(s.rot) < 1 ? 1 : -1;
			const a = s.v - front * (SHED.d / 2);
			const c = s.v + front * (SHED.d / 2 + 2);
			return { u0: s.u - SHED.w / 2, u1: s.u + SHED.w / 2, v0: Math.min(a, c), v1: Math.max(a, c) };
		};
		for (let i = 0; i < plan.sheds.length; i++) {
			for (let j = i + 1; j < plan.sheds.length; j++) {
				const a = rect(plan.sheds[i]);
				const c = rect(plan.sheds[j]);
				expect(a.u1 <= c.u0 || c.u1 <= a.u0 || a.v1 <= c.v0 || c.v1 <= a.v0).toBe(true);
			}
		}
	});

	it('gives the stall by the main street the best wares on each inner shed', () => {
		for (const s of plan.sheds) {
			if (Math.abs(s.u) !== 17) {
				expect(s.hero).toBeUndefined();
				continue;
			}
			// bays run along local +x, which is world +x at rot 0 and world -x at rot PI
			const dir = Math.abs(s.rot) < 1 ? 1 : -1;
			const heroU = s.u + dir * (s.hero! - 2) * 4;
			expect(Math.abs(heroU)).toBe(9);
		}
	});

	it('has three gates wide enough to walk, on the wall line', () => {
		expect(plan.gates).toHaveLength(3);
		for (const gt of plan.gates) {
			expect(gt.half).toBeGreaterThanOrEqual(2.4);
			expect(Math.max(Math.abs(gt.u), Math.abs(gt.v))).toBe(plan.wall);
		}
		expect(plan.wall).toBeLessThan(HW);
	});

	it('has eight mat pitches, each with its row trade and year', () => {
		expect(plan.mats).toHaveLength(8);
		for (const m of plan.mats) {
			const shed = plan.sheds.find((s) => s.v === m.v && Math.sign(s.u) === Math.sign(m.u) && Math.abs(s.u) === 17)!;
			expect(m.trade).toBe(shed.trade);
			expect(m.from).toBe(shed.from);
		}
	});

	it('lays the pedlars’ pitches along the cross street, off both streets and clear of every shed', () => {
		expect(plan.pitches.length).toBeGreaterThanOrEqual(6);
		// a pitch lies long side to the cross street: 1.8 m along u, 1.2 m along v
		for (const m of plan.pitches) {
			const u0 = m.u - 0.9;
			const u1 = m.u + 0.9;
			const v0 = m.v - 0.6;
			const v1 = m.v + 0.6;
			expect(Math.max(Math.abs(u0), Math.abs(u1), Math.abs(v0), Math.abs(v1))).toBeLessThan(58);
			expect(v0 > 4 || v1 < -4).toBe(true);
			expect(u0 > 5 || u1 < -5).toBe(true);
			expect(u0 > COMPOUND.half || u1 < -COMPOUND.half || v0 > COMPOUND.south).toBe(true);
			for (const s of plan.sheds) {
				const front = Math.abs(s.rot) < 1 ? 1 : -1;
				const a = s.v - front * (SHED.d / 2 + 1);
				const c = s.v + front * (SHED.d / 2 + 2);
				expect(u1 <= s.u - SHED.w / 2 || u0 >= s.u + SHED.w / 2 || v1 <= Math.min(a, c) || v0 >= Math.max(a, c)).toBe(true);
			}
			// a pedlar sells what the shops of her year sell, or odds and ends
			if (m.from === 490) expect(['hemp', 'stoneware', 'grain', 'salt', 'sundries']).toContain(m.trade);
		}
	});
});

describe('the East Market ward: its labels', () => {
	const labels = marketLabels(MARKET_Y, 9);

	it('are bilingual, with a note in both tongues', () => {
		expect(labels.map((l) => l.id)).toEqual(['east-market', 'sisa', 'dongsijeon', 'market-scale', 'market-post']);
		for (const l of labels) {
			expect(l.en.length).toBeGreaterThan(0);
			expect(l.ko.length).toBeGreaterThan(0);
			expect(l.note?.length).toBeGreaterThan(0);
			expect(l.noteKo?.length).toBeGreaterThan(0);
			// plain prose: no em dash
			expect(`${l.note}${l.noteKo}`).not.toMatch(/—/);
		}
	});

	it('are all marked as our reconstruction of a recorded thing', () => {
		for (const l of labels) expect(l.status).toBe('placed');
	});

	it('are dated by the record', () => {
		const by = Object.fromEntries(labels.map((l) => [l.id, l]));
		expect(by['market-post'].era?.from).toBe(631);
		expect(by.sisa.era).toEqual({ from: 490, to: 509 });
		expect(by['east-market'].era?.from).toBe(509);
		expect(by.dongsijeon.era?.from).toBe(509);
	});

	it('name no coin', () => {
		for (const l of labels) expect(`${l.id} ${l.en} ${l.ko}`).not.toMatch(/coin|wuzhu|kaiyuan|동전/i);
	});
});

describe('the East Market ward: built', () => {
	/** The ward built headless, with the walk listening on all three builders. */
	function build() {
		const g = makeMoonGround();
		const b = new Builder();
		const town = new Town();
		const forest = new Forest();
		const solids: { from: 'kit' | 'town' | 'forest'; s: KitSolid }[] = [];
		b.solid = (s) => solids.push({ from: 'kit', s });
		town.solid = (s) => solids.push({ from: 'town', s });
		forest.solid = (s) => solids.push({ from: 'forest', s });
		const palette = { houses: new THREE.MeshStandardMaterial({ vertexColors: true }) } as unknown as Palette;
		const labels: Parameters<typeof eastMarket>[5] = [];
		const root = new THREE.Group();
		const made = eastMarket(b, g, palette, town, forest, labels, root);
		return { g, b, town, forest, solids, labels, root, made };
	}
	const built = build();
	const plan = marketPlan();
	/** Where the people of a band stand: the translation of each figure's matrix. */
	const standing = (folk: unknown): [number, number][] => (folk as { slots: { m: THREE.Matrix4 }[] }).slots.map((sl) => [sl.m.elements[12], sl.m.elements[14]]);
	const near = (pts: [number, number][], x: number, z: number) => pts.some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.3);
	const matSeller = (m: { u: number; v: number }): [number, number] => [X + m.u - (m.u < 0 ? 1 : -1), Z + m.v];

	it('puts every part in the layer of 490 or of 509, but for the two lamps by the road', () => {
		const undated = built.solids.filter((x) => !x.s.era);
		// the roadside lamps stand in every year, post and light together
		expect(undated).toHaveLength(2);
		for (const x of undated) {
			expect(x.from).toBe('kit');
			expect(Math.abs(x.s.x - X)).toBeCloseTo(7, 6);
			expect(x.s.z).toBeCloseTo(Z + 66, 6);
		}
		expect(built.b.lamps).toHaveLength(2);
		const dated = built.solids.filter((x) => x.s.era);
		expect(dated.length).toBeGreaterThan(200);
		for (const x of dated) {
			expect([490, 509]).toContain(x.s.era!.from);
			expect(x.s.era!.to).toBeUndefined();
		}
		// the trees are the shops' and the storehouses the walled ward's
		for (const x of built.solids.filter((x) => x.from === 'forest')) expect(x.s.era?.from).toBe(490);
		for (const x of built.solids.filter((x) => x.from === 'town')) expect(x.s.era?.from).toBe(509);
		// the wall is the ward's of 509: nothing of 490 stands on its line
		for (const x of dated) {
			if (x.s.era!.from === 490) expect(Math.max(Math.abs(x.s.x - X), Math.abs(x.s.z - Z))).toBeLessThan(plan.wall - 1);
		}
	});

	it('leaves the three builders on their shared base', () => {
		expect(built.b.eraNow).toBeNull();
		const n = built.solids.length;
		built.town.put('thatch', X + 200, 0, Z, 0, 8, 6, 4);
		built.forest.add('pine', X + 200, 0, Z + 20, 8);
		expect(built.solids).toHaveLength(n + 2);
		expect(built.solids[n].s.era).toBeNull();
		expect(built.solids[n + 1].s.era).toBeNull();
	});

	it('hands back its crowds by year: the shops, the walled market, the storyteller’s day', () => {
		expect(built.made.bands.map((x) => x.era)).toEqual([{ from: 490 }, { from: 509 }, { from: 651, to: 654 }]);
		for (const band of built.made.bands) expect(band.folk.count).toBeGreaterThan(0);
		expect(built.made.y).toBe(MARKET_Y);
		expect(built.made.ridge).toBeGreaterThan(6);
		expect(built.made.views.map((v) => v.id)).toEqual(['market', 'market-street']);
		expect(built.labels.map((l) => l.id)).toEqual(['east-market', 'sisa', 'dongsijeon', 'market-scale', 'market-post']);
	});

	it('stands no seller by a mat that is not laid yet', () => {
		const [first, second] = built.made.bands.map((x) => standing(x.folk));
		for (const m of plan.mats) {
			const [sx, sz] = matSeller(m);
			expect(near(first, sx, sz), `490 band at mat ${m.u},${m.v}`).toBe(m.from === 490);
			expect(near(second, sx, sz), `509 band at mat ${m.u},${m.v}`).toBe(m.from === 509);
		}
		for (const m of plan.pitches) {
			const sz = Z + m.v + (m.v > 0 ? 1.2 : -1.2);
			expect(near(first, X + m.u, sz)).toBe(m.from === 490);
			expect(near(second, X + m.u, sz)).toBe(m.from === 509);
		}
	});

	it('adds its wares in two dated groups and a floor sheet that waits for the baked ground', () => {
		const goods = built.root.children.filter((o) => o.name === 'goods');
		expect(goods.map((o) => o.userData.era)).toEqual([{ from: 490 }, { from: 509 }]);
		const floor = built.made.floor;
		expect(built.root.children).toContain(floor);
		// hidden until a baked ground takes the code ground's place; never a thing to walk into
		expect(floor.visible).toBe(false);
		expect(floor.name).toMatch(/^ground/);
		expect(floor.userData.era).toBeUndefined();
		const pos = floor.geometry.getAttribute('position');
		let level = 0;
		for (let i = 0; i < pos.count; i++) {
			const x = pos.getX(i);
			const z = pos.getZ(i);
			const md = marketDist(x, z);
			if (md <= MARKET_APRON) {
				expect(pos.getY(i)).toBeCloseTo(MARKET_Y, 6);
				level++;
			} else if (md <= MARKET_APRON + 6) expect(pos.getY(i)).toBeCloseTo(built.g.height(x, z), 6);
			// the skirt at the rim goes under the ground
			else expect(pos.getY(i)).toBeLessThan(built.g.height(x, z) - 0.9);
		}
		expect(level).toBeGreaterThan(400);
	});
});
