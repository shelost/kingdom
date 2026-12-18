import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import * as THREE from 'three';
import { Builder, at, type KitSolid, type Palette } from './kit';
import { GOODS, TRADES, STALL, Goods, stallSpots, stallShed, matPitch, rowSign, panBalance, clerkDesk, type GoodId, type Trade } from './marketGoods';

const ids = Object.keys(GOODS) as GoodId[];
const trades = Object.keys(TRADES) as Trade[];

/** The palette a Goods build needs: the one vertex-coloured material. */
const palette = { houses: new THREE.MeshStandardMaterial({ vertexColors: true }) } as unknown as Palette;

function meshes(group: THREE.Object3D): THREE.InstancedMesh[] {
	const out: THREE.InstancedMesh[] = [];
	group.traverse((o) => {
		if ((o as THREE.InstancedMesh).isInstancedMesh) out.push(o as THREE.InstancedMesh);
	});
	return out;
}

function triangles(group: THREE.Object3D): number {
	let n = 0;
	for (const m of meshes(group)) n += (m.geometry.getAttribute('position').count / 3) * m.count;
	return n;
}

describe('market goods', () => {
	it('names every ware in both languages and says what it rests on', () => {
		// the spec's 26 less the steelyard: none has been dug from these years (docs/brain/world/money-and-trade.md)
		expect(ids.length).toBe(25);
		expect(ids).not.toContain('steelyard');
		for (const id of ids) {
			const g = GOODS[id];
			expect(g.en, id).toBeTruthy();
			expect(g.ko, id).toBeTruthy();
			expect(g.ko, id).toMatch(/[가-힣]/);
			expect(['record', 'reading', 'invention'], id).toContain(g.basis);
		}
	});

	it('shows no coin, and no fish or sack the age did not have', () => {
		const banned = /coin|wuzhu|kaiyuan|동전|엽전|pollock|명태|anchov|멸치|가마니|paper|종이/i;
		for (const id of ids) {
			expect(id).not.toMatch(banned);
			expect(GOODS[id].en).not.toMatch(banned);
			expect(GOODS[id].ko).not.toMatch(banned);
		}
	});

	it('lists a glb only when the file is there and a manifest names it', () => {
		const dir = 'scripts/blender/manifest';
		const named = fs
			.readdirSync(dir)
			.filter((f) => /^props-.*\.json$/.test(f))
			.flatMap((f) => (JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8')) as { glb: string; triangles?: number }[]).map((e) => e));
		for (const id of ids) {
			const glb = GOODS[id].glb;
			if (!glb) continue;
			expect(glb.startsWith('/models/props/'), id).toBe(true);
			expect(fs.existsSync('static' + glb), glb).toBe(true);
			const entry = named.find((e) => e.glb === glb);
			expect(entry, `${glb} in a props manifest`).toBeTruthy();
			expect(GOODS[id].glbTriangles, id).toBe(entry?.triangles);
		}
	});

	it('builds every ware at true size, on the ground, cheap enough to instance', () => {
		let total = 0;
		for (const id of ids) {
			const geo = GOODS[id].code();
			expect(geo.index, id).toBeNull();
			const pos = geo.getAttribute('position');
			for (const name of ['position', 'normal', 'color']) {
				expect(geo.getAttribute(name), `${id} ${name}`).toBeTruthy();
				expect(geo.getAttribute(name).count, `${id} ${name}`).toBe(pos.count);
			}
			expect(Object.keys(geo.attributes).sort(), id).toEqual(['color', 'normal', 'position']);
			const arr = pos.array as Float32Array;
			expect(arr.every((v) => Number.isFinite(v)), id).toBe(true);
			geo.computeBoundingBox();
			const box = geo.boundingBox as THREE.Box3;
			expect(box.min.y, id).toBeGreaterThanOrEqual(-0.001);
			expect(box.min.y, id).toBeLessThan(0.001);
			const size = box.getSize(new THREE.Vector3());
			const longest = Math.max(size.x, size.y, size.z);
			expect(Math.abs(longest - GOODS[id].size) / GOODS[id].size, `${id} longest ${longest.toFixed(3)}`).toBeLessThan(0.1);
			const tris = pos.count / 3;
			expect(tris, `${id} triangles`).toBeLessThanOrEqual(360);
			total += tris;
		}
		expect(total).toBeLessThan(4000);
	});

	it('turns every face of a turned pot outward', () => {
		// the houses material draws front faces only: a pot wound the wrong way would vanish
		for (const id of ['cup', 'neckJar', 'bigJar', 'lacquerBowl'] as GoodId[]) {
			const geo = GOODS[id].code();
			const pos = geo.getAttribute('position');
			const nor = geo.getAttribute('normal');
			const a = new THREE.Vector3();
			const b = new THREE.Vector3();
			const c = new THREE.Vector3();
			let out = 0;
			let inn = 0;
			for (let i = 0; i < pos.count; i += 3) {
				a.fromBufferAttribute(pos, i);
				b.fromBufferAttribute(pos, i + 1);
				c.fromBufferAttribute(pos, i + 2);
				const n = b.clone().sub(a).cross(c.clone().sub(a));
				// the mouth disc and the slits are flat faces, not the turned wall
				if (Math.abs(n.y) > Math.hypot(n.x, n.z) * 6) continue;
				const mid = a.clone().add(b).add(c).divideScalar(3);
				const radial = n.x * mid.x + n.z * mid.z;
				if (radial > 0) out++;
				else if (radial < 0) inn++;
				// the stored normal agrees with the face
				const sn = new THREE.Vector3().fromBufferAttribute(nor, i);
				expect(sn.dot(n), `${id} normal at ${i}`).toBeGreaterThanOrEqual(0);
			}
			expect(out, id).toBeGreaterThan(20);
			expect(inn, `${id} inward faces`).toBe(0);
		}
	});

	it('gives every trade a name in both languages and an awning that is not purple', () => {
		expect(trades.length).toBe(10);
		for (const t of trades) {
			expect(TRADES[t].en, t).toBeTruthy();
			expect(TRADES[t].ko, t).toMatch(/[가-힣]/);
			const hsl = { h: 0, s: 0, l: 0 };
			new THREE.Color(TRADES[t].awning).getHSL(hsl);
			expect(hsl.h > 0.72 && hsl.h < 0.9 && hsl.s > 0.25, `${t} awning`).toBe(false);
		}
	});
});

describe('stall spots', () => {
	it('sets five stalls along the shed, seller behind the table and buyer in front', () => {
		const spots = stallSpots({ trade: 'grain', x: 0, z: 0, y: 0, rot: 0 });
		expect(spots.map((s) => Math.round(s.x * 1000) / 1000)).toEqual([-8, -4, 0, 4, 8]);
		spots.forEach((s, i) => {
			expect(s.bay).toBe(i);
			expect(s.trade).toBe('grain');
			expect(s.yaw).toBe(0);
			expect(s.seller[1]).toBeLessThan(s.z);
			expect(s.buyer[1]).toBeGreaterThan(s.z);
			expect(s.z - s.seller[1]).toBeCloseTo(0.8, 6);
			expect(s.buyer[1] - s.z).toBeCloseTo(2.2, 6);
			expect(s.seller[0]).toBeCloseTo(s.x, 6);
			// the seller is inside the shed, the buyer under the awning
			expect(Math.abs(s.seller[1])).toBeLessThan(STALL.depth / 2);
			expect(s.buyer[1]).toBeGreaterThan(STALL.depth / 2);
			expect(s.buyer[1]).toBeLessThan(STALL.depth / 2 + STALL.awning);
		});
	});

	it('flips with the shed', () => {
		const spots = stallSpots({ trade: 'salt', x: 0, z: 0, y: 0, rot: Math.PI });
		expect(spots.map((s) => Math.round(s.x * 1000) / 1000)).toEqual([8, 4, 0, -4, -8]);
		for (const s of spots) {
			expect(s.z).toBeLessThan(0);
			expect(s.seller[1]).toBeGreaterThan(s.z);
			expect(s.buyer[1]).toBeLessThan(s.z);
		}
	});

	it('follows the shed where it stands and takes a bay count', () => {
		const spots = stallSpots({ trade: 'iron', x: 100, z: -50, y: 0, rot: Math.PI / 2, bays: 3 });
		expect(spots.length).toBe(3);
		// a shed turned a quarter faces east
		for (const s of spots) {
			expect(s.x).toBeGreaterThan(100);
			expect(s.buyer[0]).toBeGreaterThan(s.x);
			expect(s.seller[0]).toBeLessThan(s.x);
		}
		expect(spots[0].z).toBeCloseTo(-46, 6);
		expect(spots[2].z).toBeCloseTo(-54, 6);
	});
});

describe('stalls', () => {
	/** One shed of every trade in a row, as the ward lays them, with the walk listening. */
	function ward() {
		const b = new Builder();
		const solids: KitSolid[] = [];
		b.solid = (s) => solids.push(s);
		b.setEra(509);
		const goods = new Goods({ from: 509 });
		const per = new Map<Trade, number>();
		trades.forEach((trade, i) => {
			const before = goods.count;
			const res = stallShed(b, goods, { trade, x: i * 30, z: 0, y: -0.1, rot: i % 2 ? Math.PI : 0, hero: trade === 'iron' ? 4 : undefined });
			expect(res.w, trade).toBe(20);
			expect(res.d, trade).toBeCloseTo(STALL.depth, 6);
			per.set(trade, goods.count - before);
		});
		return { b, solids, goods, per };
	}

	it('lays wares on every stall of every trade', () => {
		const { goods, per, solids, b } = ward();
		for (const trade of trades) expect(per.get(trade), trade).toBeGreaterThanOrEqual(5 * 2);
		// every solid carries the layer's years, and none is a paper-thin slab the walker could step on
		const tables = solids.filter((s) => s.kind === 'box' && Math.abs(s.w - 3.2) < 1e-6 && Math.abs(s.d - 0.9) < 1e-6);
		expect(tables.length).toBe(50);
		for (const s of tables) {
			expect(s.y0).toBeCloseTo(-0.1, 6);
			expect(s.y1 - s.y0).toBeCloseTo(STALL.table, 6);
			expect(s.era).toEqual({ from: 509, to: undefined });
		}
		// the big jars, the bale stacks and the saddle trestles stop the walker
		expect(solids.filter((s) => s.kind === 'cyl' && Math.abs(s.w - 0.7) < 1e-6).length).toBe(5);
		expect(solids.filter((s) => s.kind === 'box' && Math.abs(s.w - 1.3) < 1e-6).length).toBe(5);
		expect(solids.filter((s) => s.kind === 'box' && Math.abs(s.w - 0.5) < 1e-6 && Math.abs(s.d - 0.65) < 1e-6).length).toBe(10);
		expect(b.eraNow).toEqual({ from: 509, to: undefined });
		expect(b.solid).toBeTypeOf('function');
	});

	it('builds one instanced mesh per ware, on an inner group that owns the lod', () => {
		const { goods } = ward();
		const group = goods.build(palette);
		expect(group.name).toBe('goods');
		expect(group.userData.era).toEqual({ from: 509 });
		expect(group.userData.lod).toBeUndefined();
		expect(group.children.length).toBe(1);
		const near = group.children[0];
		expect(near.name).toBe('goods-near');
		const list = meshes(group);
		expect(list.reduce((n, m) => n + m.count, 0)).toBe(goods.count);
		for (const m of list) {
			const id = m.name.replace('goods-', '') as GoodId;
			expect(GOODS[id], m.name).toBeTruthy();
			expect(m.material).toBe(palette.houses);
			expect(m.castShadow, id).toBe(!!GOODS[id].shadow);
			expect(m.geometry.userData.keep, id).toBe(true);
			expect(m.instanceColor, id).toBeTruthy();
		}
		const lod = near.userData.lod as (c: THREE.Vector3, d: number) => void;
		lod(new THREE.Vector3(135, 2, 0), 1);
		expect(near.visible).toBe(true);
		lod(new THREE.Vector3(135, 2, 600), 1);
		expect(near.visible).toBe(false);
		expect(group.visible).toBe(true);
	});

	it('keeps the whole ward near its budget: eighteen sheds, eight mats, eighteen signs', () => {
		const b = new Builder();
		const goods = new Goods({ from: 509 });
		const two: Trade[] = ['hemp', 'stoneware', 'grain', 'salt', 'silk', 'lacquer', 'fish', 'iron'];
		for (const trade of trades) {
			const n = two.includes(trade) ? 2 : 1;
			for (let i = 0; i < n; i++) {
				stallShed(b, goods, { trade, x: 0, z: 0, y: 0, rot: 0, hero: i === 0 ? 4 : undefined });
				rowSign(b, goods, 0, 0, 0, trade);
			}
		}
		for (const trade of two) matPitch(b, goods, 0, 0, 0, 0, trade);
		const group = goods.build(palette);
		// the spec's target is about 45,000; no kind of ware passes 600
		const tris = triangles(group);
		console.info(`market goods: ${goods.count} wares, ${tris} triangles`);
		expect(tris).toBeLessThan(52000);
		for (const m of meshes(group)) expect(m.count, m.name).toBeLessThanOrEqual(600);
		expect(goods.count).toBeLessThan(1000);
	});

	it('keeps the iron row to tools first and few ingots, two on the hero stall', () => {
		const b = new Builder();
		const goods = new Goods({ from: 509 });
		stallShed(b, goods, { trade: 'iron', x: 0, z: 0, y: 0, rot: Math.PI, hero: 4 });
		const group = goods.build(palette);
		const count = (id: GoodId) => meshes(group).find((m) => m.name === `goods-${id}`)?.count ?? 0;
		expect(count('tools')).toBe(10);
		expect(count('ingots')).toBe(4);
	});

	it('makes the west-end bay of the sundries row the persimmon stall', () => {
		const b = new Builder();
		const goods = new Goods({ from: 509 });
		stallShed(b, goods, { trade: 'sundries', x: 0, z: 0, y: 0, rot: 0 });
		const group = goods.build(palette);
		const mesh = meshes(group).find((m) => m.name === 'goods-persimmons')!;
		expect(mesh.count).toBe(6 + 4 * 2);
		const m = new THREE.Matrix4();
		let west = 0;
		for (let i = 0; i < mesh.count; i++) {
			mesh.getMatrixAt(i, m);
			if (m.elements[12] < -6) west++;
			// hung under the lintel, clear of a walker's head
			expect(m.elements[13]).toBeGreaterThan(1.7);
		}
		expect(west).toBe(6);
	});

	it('sets mats, signs, the balance and desks for every trade without touching the era', () => {
		const b = new Builder();
		const solids: KitSolid[] = [];
		b.solid = (s) => solids.push(s);
		b.setEra(490);
		const goods = new Goods({ from: 490 });
		for (const [i, trade] of trades.entries()) {
			const n = goods.count;
			matPitch(b, goods, i * 3, 0, 10, 0, trade);
			expect(goods.count, `${trade} mat`).toBeGreaterThan(n + 1);
			const k = goods.count;
			rowSign(b, goods, i * 3, 0, 20, trade);
			expect(goods.count, `${trade} sign`).toBeGreaterThan(k);
		}
		// a mat stops no one; each sign is one thin post
		expect(solids.length).toBe(10);
		solids.length = 0;
		panBalance(b, goods, at(50, 0.18, 0));
		expect(solids.length).toBe(1);
		expect(solids[0].y0).toBeCloseTo(0.18, 6);
		clerkDesk(b, goods, at(60, 0.63, 0, Math.PI / 2));
		expect(solids.length).toBe(2);
		expect(solids[1].y1 - solids[1].y0).toBeGreaterThan(0.38);
		expect(b.eraNow).toEqual({ from: 490, to: undefined });
		// the signs carry the ware itself, raised where a walker sees it over the crowd
		const group = goods.build(palette);
		const m = new THREE.Matrix4();
		let high = 0;
		for (const mesh of meshes(group)) {
			for (let i = 0; i < mesh.count; i++) {
				mesh.getMatrixAt(i, m);
				if (Math.abs(m.elements[14] - 20) < 0.01 && m.elements[13] > 1.9) high++;
			}
		}
		expect(high).toBeGreaterThanOrEqual(10);
	});
});
