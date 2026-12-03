import { describe, expect, it } from 'vitest';
import {
	AGES,
	BURN,
	GATE,
	LIGHT,
	NAMES,
	PEOPLE,
	PLACES,
	ROUTES,
	SOLIDS,
	SQUARE,
	along,
	answers,
	bandOf,
	begin,
	call,
	callable,
	lineOf,
	makeTown,
	nameFor,
	open,
	pass,
	routeLength,
	slide,
	tally,
	tick,
	type Person
} from './town';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

/** Distance from a point to a segment. */
function toSegment(px: number, pz: number, a: [number, number], b: [number, number]): number {
	const dx = b[0] - a[0];
	const dz = b[1] - a[1];
	const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
	return Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t));
}
const toRoutes = (x: number, z: number) => Math.min(...ROUTES.flatMap((r) => r.map((a, k) => toSegment(x, z, a, r[(k + 1) % r.length]))));

describe('the warrant', () => {
	it('has five lines with five trades and five names, every age inside a look', () => {
		for (const seed of SEEDS) {
			const { warrant } = makeTown(seed);
			expect(warrant).toHaveLength(NAMES);
			expect(new Set(warrant.map((l) => l.trade)).size).toBe(NAMES);
			expect(new Set(warrant.map((l) => l.name.en)).size).toBe(NAMES);
			expect(new Set(warrant.map((l) => l.name.ko)).size).toBe(NAMES);
			for (const l of warrant) {
				const [lo, hi] = AGES[bandOf(l.age)];
				expect(l.age).toBeGreaterThanOrEqual(lo);
				expect(l.age).toBeLessThanOrEqual(hi);
			}
		}
	});

	it('means exactly one person in the square on every line', () => {
		for (const seed of SEEDS) {
			const town = makeTown(seed);
			for (const l of town.warrant) {
				const who = town.people.filter((p) => answers(p, l));
				expect(who.map((p) => p.id)).toEqual([l.target]);
			}
		}
	});

	it('comes for the grown and the old, never a child', () => {
		for (const seed of SEEDS) for (const l of makeTown(seed).warrant) expect(bandOf(l.age)).not.toBe('child');
	});

	it('has look-alikes for every line: the same trade at another age', () => {
		for (const seed of SEEDS) {
			const town = makeTown(seed);
			for (const l of town.warrant) {
				const same = town.people.filter((p) => p.trade === l.trade && p.id !== l.target);
				expect(same.length).toBeGreaterThanOrEqual(1);
				expect(same.every((p) => p.band !== bandOf(l.age))).toBe(true);
				// the other grown look is always among them: a grey potter beside a young one
				const other = bandOf(l.age) === 'old' ? 'grown' : 'old';
				expect(same.some((p) => p.band === other)).toBe(true);
			}
		}
	});

	it('keeps the brief’s look-alikes: three fishers, one a boy; potters of more than one age', () => {
		for (const seed of SEEDS) {
			const { people } = makeTown(seed);
			const fishers = people.filter((p) => p.trade === 'fisher');
			expect(fishers).toHaveLength(3);
			expect(fishers.filter((p) => p.band === 'child')).toHaveLength(1);
			const potters = people.filter((p) => p.trade === 'potter');
			expect(new Set(potters.map((p) => p.band)).size).toBeGreaterThanOrEqual(2);
		}
	});

	it('reads the eldest first', () => {
		for (const seed of SEEDS.slice(0, 50)) {
			const ages = makeTown(seed).warrant.map((l) => l.age);
			expect([...ages].sort((a, b) => b - a)).toEqual(ages);
		}
	});

	it('is the same for the same seed and differs between seeds', () => {
		expect(makeTown(42)).toEqual(makeTown(42));
		const names = new Set(SEEDS.slice(0, 20).map((s) => makeTown(s).warrant.map((l) => l.name.en).join()));
		expect(names.size).toBeGreaterThan(15);
	});
});

describe('the square', () => {
	it('holds forty people, every one inside the walls and clear of the stalls, the well and the shrine', () => {
		for (const seed of SEEDS.slice(0, 80)) {
			const { people } = makeTown(seed);
			expect(people).toHaveLength(PEOPLE);
			for (const p of people) {
				expect(p.x).toBeGreaterThan(SQUARE.x0 + 0.4);
				expect(p.x).toBeLessThan(SQUARE.x1 - 0.4);
				expect(p.z).toBeGreaterThan(SQUARE.z0 + 0.4);
				expect(p.z).toBeLessThan(SQUARE.z1 - 0.4);
				for (const c of SOLIDS) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r + 0.3);
			}
		}
	});

	it('has a seller at every stall and a monk before the shrine', () => {
		for (const seed of SEEDS.slice(0, 80)) {
			const { people } = makeTown(seed);
			const stall = people.filter((p) => p.mode === 'stall');
			expect(new Set(stall.map((p) => p.trade))).toEqual(new Set(['potter', 'weaver', 'fisher', 'farmer', 'smith', 'monk']));
			expect(stall.every((p) => p.band !== 'child')).toBe(true);
		}
	});

	it('keeps the rounds clear of every solid, and those who stand clear of the rounds', () => {
		for (const r of ROUTES)
			for (let k = 0; k < r.length; k++) {
				const a = r[k];
				const b = r[(k + 1) % r.length];
				for (let t = 0; t <= 1; t += 0.05) {
					const x = a[0] + (b[0] - a[0]) * t;
					const z = a[1] + (b[1] - a[1]) * t;
					for (const c of SOLIDS) expect(Math.hypot(x - c.x, z - c.z)).toBeGreaterThan(c.r + 0.6);
				}
			}
		for (const seed of SEEDS.slice(0, 80)) {
			const still = makeTown(seed).people.filter((p: Person) => p.mode !== 'walk');
			// a child at play goes round a circle of 1.3 m
			for (const p of still) expect(toRoutes(p.x, p.z)).toBeGreaterThan(p.mode === 'play' ? 1.9 : 0.9);
		}
	});

	it('walks a round from end to end and back to the start', () => {
		for (let i = 0; i < ROUTES.length; i++) {
			const total = routeLength(i);
			const a = along(i, 0);
			const b = along(i, total);
			expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-6);
			const c = along(i, -0.5);
			const d = along(i, total - 0.5);
			expect(Math.hypot(c.x - d.x, c.z - d.z)).toBeLessThan(1e-6);
		}
	});

	it('slides a body out of the well and keeps it in the square, but lets it through the gate', () => {
		const out = slide(0.2, 1, 0.4);
		expect(Math.hypot(out.x, out.z - 1)).toBeCloseTo(1.65, 5);
		expect(slide(40, 0, 0.4).x).toBeCloseTo(SQUARE.x1 - 0.4, 5);
		expect(slide(-30, 10, 0.4).x).toBeCloseTo(SQUARE.x0 + 0.4, 5);
		const g = slide(-28, 0.5, 0.4);
		expect(g.x).toBeCloseTo(-28, 5);
		expect(Math.abs(g.z)).toBeLessThan(GATE.half);
	});

	it('has every place of the Places menu on open ground', () => {
		for (const p of PLACES) {
			const s = slide(p.x, p.z, 0.4);
			expect(Math.hypot(s.x - p.x, s.z - p.z)).toBeLessThan(1e-9);
		}
	});
});

describe('the rite', () => {
	const town = makeTown(7);
	const line = town.warrant[0];
	const target = line.target;
	const twin = town.people.find((p) => p.trade === line.trade && p.id !== target)!;
	const stranger = town.people.find((p) => p.trade === 'none')!;

	it('reads the name of the look-alike’s own trade over a look-alike, and it does not take', () => {
		const m = begin();
		expect(nameFor(town, m, twin.id)).toBe(0);
		const r = call(town, m, twin.id)!;
		expect(r).toEqual({ line: 0, right: false });
		expect(m.time).toBe(LIGHT - BURN);
		expect(m.wrong).toBe(1);
		expect(m.refused).toEqual([twin.id]);
		// they turned away: the rite cannot be read over them again
		expect(callable(town, m, twin.id)).toBe(false);
		expect(call(town, m, twin.id)).toBeNull();
		expect(m.time).toBe(LIGHT - BURN);
	});

	it('takes on the one the line means, who then follows', () => {
		const m = begin();
		expect(call(town, m, target)).toEqual({ line: 0, right: true });
		expect(m.following).toEqual([0]);
		expect(m.time).toBe(LIGHT);
		expect(callable(town, m, target)).toBe(false);
		expect(open(town, m)).not.toContain(0);
		expect(lineOf(town, target)).toBe(0);
	});

	it('burns the warrant for a stranger too', () => {
		const m = begin();
		expect(call(town, m, stranger.id)?.right).toBe(false);
		expect(m.time).toBe(LIGHT - BURN);
	});

	it('wins when all five are through the gate, and only then', () => {
		const m = begin();
		town.warrant.forEach((l) => expect(call(town, m, l.target)?.right).toBe(true));
		expect(open(town, m)).toEqual([]);
		// with no name left open, nobody can be called
		expect(callable(town, m, stranger.id)).toBe(false);
		for (let i = 0; i < NAMES - 1; i++) pass(town, m, m.following[0]);
		expect(m.over).toBeNull();
		expect(pass(town, m, 99)).toBe(false);
		pass(town, m, m.following[0]);
		expect(m.over).toBe('won');
		expect(tally(m)).toEqual({ left: LIGHT, wrong: 0, through: NAMES });
	});

	it('loses when the light goes, and a burn can end it', () => {
		const m = begin(5);
		tick(m, 4.5);
		expect(m.over).toBeNull();
		tick(m, 1);
		expect(m.over).toBe('lost');
		expect(m.time).toBe(0);
		const n = begin(8);
		call(town, n, stranger.id);
		expect(n.over).toBe('lost');
		expect(n.time).toBe(0);
	});

	it('stops the clock once it is over', () => {
		const m = begin();
		town.warrant.forEach((l) => call(town, m, l.target));
		while (m.following.length) pass(town, m, m.following[0]);
		const left = m.time;
		tick(m, 30);
		expect(m.time).toBe(left);
		expect(call(town, m, stranger.id)).toBeNull();
	});
});
