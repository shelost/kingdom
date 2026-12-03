import { describe, expect, it } from 'vitest';
import { PEOPLE, CONCEPTS } from '$lib/people';
import { LEITMOTIFS } from '$lib/leitmotifs';
import { GODS } from './gods';
import { SAYINGS } from './sayings';
import { COURTS, EMOTE_TIME, emote, greet, greetable, inPavilion, jump, makePilot, makeWorld, move, onBridge, plan, stepWorld, tally, walkable, WATER, type Ground, type World } from './crowd';

/** The islet's shape, as the stage raises it: a flat top round the pavilion, falling to the pool at about 52 m. */
const mound: Ground = { height: (x, z) => 15.5 - Math.max(0, Math.hypot(x, z) - 25) * 0.42 };

const world = (seed = 7, court: 'living' | 'dead' | 'flower' = 'living') => makeWorld({ seed, ground: mound, court });
const meOf = (w: World) => w.people.find((p) => p.id === 'me')!;
const run = (w: World, seconds: number, each?: () => void) => {
	for (let i = 0; i < seconds * 30; i++) {
		each?.();
		stepWorld(w, 1 / 30);
	}
};

describe('the gods at the meeting', () => {
	it('names and lines are the ones people.ts gives', () => {
		const all = [...PEOPLE, ...CONCEPTS];
		for (const g of GODS) {
			const p = all.find((x) => x.id === g.person);
			expect(p, g.person).toBeTruthy();
			expect(g.name.en).toBe(p!.name);
			expect(g.name.ko).toBe(p!.korean);
			expect([p!.quote, p!.firstLine?.en]).toContain(g.line.en);
			expect(g.line.ko.length).toBeGreaterThan(0);
			if (g.motif) expect(LEITMOTIFS[g.motif], g.motif).toBeTruthy();
		}
	});

	it('every court comes, in the brief’s numbers, and Hannim is not among them', () => {
		const by = (c: string) => GODS.filter((g) => g.court === c).map((g) => g.id);
		expect(by('living')).toEqual(expect.arrayContaining(['sobyul', 'ibiga', 'haemosu', 'samsin', 'yuhwa', 'habek', 'dragonking', 'jeonggyeon', 'sulmun', 'pungudosa', 'beongae', 'byeorak', 'hwadeok', 'rabbitking']));
		expect(by('dead')).toEqual(expect.arrayContaining(['daebyul', 'yumla', 'bari', 'gusamsin', 'kangrim', 'haewonmek', 'taripa', 'hyuniong']));
		expect(by('flower')).toEqual(expect.arrayContaining(['hallakgungi', 'saradoryeong']));
		expect(new Set(GODS.map((g) => g.id)).size).toBe(GODS.length);
		const words = [...GODS.flatMap((g) => [g.name, g.role, g.line]), ...SAYINGS.map((s) => s.line)].flatMap((t) => [t.en, t.ko]).join(' ');
		expect(words).not.toMatch(/Hannim|Hananim|한님|하나님|Hwanin|환인/);
	});

	it('stand on dry land, apart, kin beside kin', () => {
		const w = world();
		for (const g of w.gods) {
			expect(walkable(mound, g.x, g.z), g.id).toBe(true);
			for (const o of w.gods) if (o !== g) expect(Math.hypot(o.x - g.x, o.z - g.z), `${g.id}–${o.id}`).toBeGreaterThan(1.2);
			const kin = w.gods.filter((o) => o.god.kin === g.god.kin && o !== g);
			for (const o of kin) expect(Math.hypot(o.x - g.x, o.z - g.z)).toBeLessThan(5);
		}
		// the Dragon King by the Rabbit King, Habek by his daughters, Samsin by hers
		const at = (id: string) => w.gods.find((g) => g.id === id)!;
		expect(at('dragonking').god.kin).toBe(at('rabbitking').god.kin);
		expect(['yuhwa', 'hwahye', 'wihye'].every((d) => at(d).god.kin === at('habek').god.kin)).toBe(true);
		expect(['narim', 'hyulle', 'golhwa'].every((d) => at(d).god.kin === at('samsin').god.kin)).toBe(true);
	});
});

describe('the islet', () => {
	it('keeps everyone off the water and out of the pavilion, and lets them onto the bridge', () => {
		expect(walkable(mound, 30, 0)).toBe(true);
		expect(walkable(mound, 0, 0)).toBe(false);
		expect(inPavilion(0, 8)).toBe(true);
		expect(walkable(mound, 0, 70)).toBe(false);
		expect(mound.height(0, 56) < WATER).toBe(true);
		expect(walkable(mound, 0, 56)).toBe(false);
		expect(onBridge(120, 0.5)).toBe(true);
		expect(walkable(mound, 120, 0.5)).toBe(true);
		expect(walkable(mound, 120, 3)).toBe(false);
	});

	it('finds ways round the pavilion and round every knot of gods, never through them', () => {
		const w = world();
		const pts = [
			[30, 0],
			[-30, 2],
			[0, -40],
			[5, 42],
			[-36, -20],
			[120, 0]
		];
		for (const [ax, az] of pts)
			for (const [bx, bz] of pts) {
				if (ax === bx && az === bz) continue;
				const way = plan(w, ax, az, bx, bz);
				expect(way.length).toBeGreaterThan(0);
				let x = ax;
				let z = az;
				for (const p of way) {
					for (let k = 0; k <= 30; k++) {
						const px = x + ((p.x - x) * k) / 30;
						const pz = z + ((p.z - z) * k) / 30;
						expect(inPavilion(px, pz), `${ax},${az} → ${bx},${bz} at ${px.toFixed(1)},${pz.toFixed(1)}`).toBe(false);
						expect(walkable(mound, px, pz)).toBe(true);
						for (const g of w.gods) expect(Math.hypot(g.x - px, g.z - pz), g.id).toBeGreaterThan(0.75);
					}
					x = p.x;
					z = p.z;
				}
				expect(Math.hypot(x - bx, z - bz)).toBeLessThan(0.01);
			}
	});

	it('a walker pushed at the water stops at the edge', () => {
		const w = world();
		const me = meOf(w);
		for (let i = 0; i < 600; i++) move(w, me, 4, 0.3, 1 / 30);
		expect(walkable(mound, me.x, me.z)).toBe(true);
		for (let i = 0; i < 600; i++) move(w, me, -4, 0, 1 / 30);
		expect(walkable(mound, me.x, me.z)).toBe(true);
		expect(inPavilion(me.x, me.z)).toBe(false);
	});
});

describe('the servants', () => {
	it('go about for ten minutes and never set foot on water, in the pavilion or inside a god', () => {
		const w = world(3);
		const seen = new Set<string>();
		const bad: string[] = [];
		run(w, 600, () => {
			for (const p of w.people) {
				if (!p.mind) continue;
				if (!walkable(mound, p.x, p.z)) bad.push(`${p.id} off land at ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
				for (const g of w.gods) if (Math.hypot(g.x - p.x, g.z - p.z) < 0.6) bad.push(`${p.id} in ${g.id}`);
				seen.add(p.doing);
			}
			w.events.length = 0;
		});
		expect(bad.slice(0, 5)).toEqual([]);
		expect([...seen]).toEqual(expect.arrayContaining(['walk', 'sit', 'chat', 'bow', 'stand']));
	});

	it('go somewhere: each crosses the islet in ten minutes', () => {
		const w = world(5);
		const from = new Map(w.people.map((p) => [p.id, { x: p.x, z: p.z }]));
		const far = new Map<string, number>();
		run(w, 600, () => {
			for (const p of w.people) {
				const f = from.get(p.id)!;
				far.set(p.id, Math.max(far.get(p.id) ?? 0, Math.hypot(p.x - f.x, p.z - f.z)));
			}
			w.events.length = 0;
		});
		for (const p of w.people) if (p.mind) expect(far.get(p.id), p.id).toBeGreaterThan(20);
	});

	it('answer a wave and a bow in kind, and an answer is never answered', () => {
		const w = world(11);
		const me = meOf(w);
		// stand two servants beside you, at rest
		const [a, b] = w.people.filter((p) => p.mind).slice(0, 2);
		for (const [s, dx] of [
			[a, 2],
			[b, -2]
		] as const) {
			s.x = me.x + dx;
			s.z = me.z;
			s.doing = 'stand';
			s.left = 30;
			s.mind!.cool = 0;
			s.mind!.goal = null;
			s.mind!.path = [];
		}
		w.events.length = 0;
		emote(w, me, 'hail');
		run(w, 2);
		const answers = w.events.filter((e) => e.kind === 'emote' && e.answer && e.emote === 'hail').map((e) => (e as { who: string }).who);
		expect(answers).toEqual(expect.arrayContaining([a.id, b.id]));
		// no answer drew an answer: every answer is to the one wave
		expect(w.events.filter((e) => e.kind === 'emote' && e.answer).length).toBeLessThanOrEqual(w.people.length - 1);
		// and a bow, once they are free again
		run(w, 8);
		for (const s of [a, b]) {
			s.x = me.x + (s === a ? 2 : -2);
			s.z = me.z;
			s.doing = 'stand';
			s.left = 30;
			s.mind!.cool = 0;
			s.mind!.answer = null;
		}
		w.events.length = 0;
		me.yaw = Math.PI; // away from every god
		emote(w, me, 'bow');
		run(w, 2);
		expect(w.events.filter((e) => e.kind === 'emote' && e.answer && e.emote === 'bow').length).toBeGreaterThan(0);
	});

	it('say a few words now and then, never the same line twice running', () => {
		const w = world(2);
		const said: string[] = [];
		run(w, 300, () => {
			for (const e of w.events) if (e.kind === 'say') said.push(e.line.en);
			w.events.length = 0;
		});
		expect(said.length).toBeGreaterThan(10);
		for (let i = 1; i < said.length; i++) expect(said[i]).not.toBe(said[i - 1]);
	});
});

describe('greetings', () => {
	it('are kept once given, and a bow first makes one warm', () => {
		const w = world();
		const me = meOf(w);
		const g = w.gods.find((x) => x.id === 'haemosu')!;
		const spot = w.spots.find((s) => s.id === 'god:haemosu')!;
		jump(w, me, { id: 'x', name: { en: '', ko: '' }, x: spot.x, z: spot.z, yaw: spot.face });
		expect(greetable(w, me)?.id).toBe('haemosu');
		expect(greet(w, me, g)).toEqual({ first: true, warm: false });
		expect(greet(w, me, g)).toEqual({ first: false, warm: false });
		expect(tally(w, me)).toMatchObject({ greeted: 1, warm: 0 });
		// bow to Ibiga, then greet: warm
		const s2 = w.spots.find((s) => s.id === 'god:ibiga')!;
		jump(w, me, { id: 'y', name: { en: '', ko: '' }, x: s2.x, z: s2.z, yaw: s2.face });
		emote(w, me, 'bow');
		run(w, EMOTE_TIME.bow + 0.2);
		const ibiga = greetable(w, me)!;
		expect(ibiga.id).toBe('ibiga');
		expect(greet(w, me, ibiga)).toEqual({ first: true, warm: true });
		expect(tally(w, me)).toMatchObject({ greeted: 2, warm: 1 });
		// the god turns to you
		run(w, 2);
		const want = Math.atan2(me.x - ibiga.x, me.z - ibiga.z);
		expect(Math.abs(Math.atan2(Math.sin(ibiga.yaw - want), Math.cos(ibiga.yaw - want)))).toBeLessThan(0.15);
	});

	it('a visitor who walks to each god in turn greets all thirty, bowing first, in a few minutes', () => {
		for (const court of ['living', 'dead', 'flower'] as const) {
			const w = world(9, court);
			const me = meOf(w);
			const pilot = makePilot();
			let t = 0;
			let dry = true;
			while (tally(w, me).greeted < w.gods.length && t < 900) {
				const m = pilot(w, me);
				move(w, me, m.vx, m.vz, 1 / 30);
				if (m.act === 'bow') emote(w, me, 'bow');
				else if (m.act === 'greet' && m.god) greet(w, me, m.god);
				stepWorld(w, 1 / 30);
				w.events.length = 0;
				t += 1 / 30;
				dry &&= walkable(mound, me.x, me.z);
			}
			expect(dry).toBe(true);
			const n = tally(w, me);
			expect(n.greeted, court).toBe(30);
			expect(n.warm).toBe(30);
			expect(t).toBeLessThan(600);
		}
	});

	it('the courts dress their servants by the realms: colour, a black ground, and the Field’s children', () => {
		expect(COURTS.dead.robe).toMatch(/^#1[0-9a-f]{5}$/i);
		expect(COURTS.flower.kid).toBe(true);
		expect(COURTS.living.kid).toBe(false);
		const w = world(1, 'flower');
		expect(meOf(w).kid).toBe(true);
	});
});
