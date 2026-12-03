import { describe, expect, it } from 'vitest';
import { DEFENCE, FRONTS, LAST_WAVE, SLUMP_WAVE, START_SUPPLIES, WAVES, advise, makeSiege, obey, reach, type Siege, type SiegeOpts } from './rules';
import { ansiPlace, landHeight } from './place';

const place = ansiPlace();
const layout = place.layout;

/** Run a siege to its end. A fair player spends by the advisor before each wave; an idle one places nothing. */
function play(fair: boolean, o: SiegeOpts = {}): { s: Siege; worst: number[]; waves: number } {
	const s = makeSiege(layout, { seed: 11, ...o });
	const worst: number[] = [];
	let waves = 0;
	for (let i = 0; i < 2_000_000 && s.phase !== 'won' && s.phase !== 'lost'; i++) {
		if (s.phase === 'ready') {
			if (fair) for (let order = advise(s); order && obey(s, order); order = advise(s));
			s.next();
			waves++;
			worst[s.wave] = 100;
		}
		s.tick();
		const ph = s.phase as string;
		if (ph === 'wave' || ph === 'lost') worst[s.wave] = Math.min(worst[s.wave], ...FRONTS.map((f) => s.health[f]));
		s.events.length = 0;
	}
	return { s, worst, waves };
}

const digest = (s: Siege) => JSON.stringify([s.phase, s.wave, s.time.toFixed(3), s.clock.toFixed(3), s.kills, s.supplies, s.health, s.posts.map((p) => [p.kind, p.level, p.shots])]);

describe('the place', () => {
	it('puts the gate and the mound where the stage raised them', () => {
		expect(place.gate.x).toBeCloseTo(540.3, 0);
		expect(place.gate.z).toBeCloseTo(-155, 0);
		expect(place.mound.wall[0]).toBeCloseTo(382.7, 0);
		expect(place.mound.wall[1]).toBeCloseTo(397, 0);
		expect(landHeight(place.gate.x, place.gate.z)).toBeGreaterThan(60);
	});

	it('marks about fourteen posts on the wall walk, and one high post on the mound', () => {
		const wall = layout.posts.filter((p) => !p.high);
		expect(wall.length).toBeGreaterThanOrEqual(12);
		expect(wall.length).toBeLessThanOrEqual(16);
		expect(layout.posts.filter((p) => p.high && p.opens === SLUMP_WAVE).length).toBe(1);
		for (const p of place.spots) expect(p.y).toBeGreaterThan(landHeight(p.x, p.z) - 0.5);
	});

	it('lets every stretch be reached from at least three of its posts', () => {
		for (const f of FRONTS) {
			const ok = layout.posts.filter((p) => p.front === f && Math.max(...(['archer', 'crossbow', 'stone', 'fire'] as const).map((k) => reach(layout, p, k))) >= 0.5);
			expect(ok.length, f).toBeGreaterThanOrEqual(3);
		}
	});
});

describe('the siege', () => {
	it('runs the same way from the same inputs', () => {
		expect(digest(play(true).s)).toBe(digest(play(true).s));
		expect(digest(play(false, { wave: 3 }).s)).toBe(digest(play(false, { wave: 3 }).s));
	});

	it('is held to the end by a fair player with the supplies each wave brings', () => {
		const { s, worst, waves } = play(true);
		expect(s.phase).toBe('won');
		expect(waves).toBe(LAST_WAVE);
		for (let w = 1; w <= LAST_WAVE; w++) expect(worst[w], `wave ${w}`).toBeGreaterThan(0);
	});

	it('loses every wave when nothing is placed', () => {
		for (let w = 1; w <= LAST_WAVE; w++) {
			const s = makeSiege(layout, { seed: 3, wave: w });
			s.next();
			for (let i = 0; i < 200_000 && s.phase === 'wave'; i++) {
				s.tick();
				s.events.length = 0;
			}
			expect(s.phase, `wave ${w}`).toBe('lost');
		}
	});

	it('charges for a post, raises it once, and gives half back when cleared', () => {
		const s = makeSiege(layout);
		expect(s.supplies).toBe(START_SUPPLIES);
		expect(s.build(0, 'archer')).toBe(true);
		expect(s.build(0, 'crossbow')).toBe(false);
		expect(s.raise(0)).toBe(true);
		expect(s.raise(0)).toBe(false);
		const spent = DEFENCE.archer.cost + DEFENCE.archer.raise;
		expect(s.supplies).toBe(START_SUPPLIES - spent);
		expect(s.clear(0)).toBe(true);
		expect(s.supplies).toBe(START_SUPPLIES - spent + Math.floor(spent / 2));
	});

	it('opens the mound with the sixth wave, its high post already manned', () => {
		const s = makeSiege(layout, { wave: SLUMP_WAVE });
		const high = s.posts.find((p) => p.high)!;
		expect(high.open).toBe(false);
		s.next();
		expect(s.events.map((e) => e.e)).toContain('slump');
		expect(high.open && high.kind).toBe('archer');
		expect(makeSiege(layout, { wave: SLUMP_WAVE + 1 }).posts.find((p) => p.high)!.kind).toBe('archer');
		const before = makeSiege(layout, { wave: SLUMP_WAVE - 1 });
		expect(before.posts.find((p) => p.high)!.open).toBe(false);
		expect(before.build(high.id, 'archer')).toBe(false);
		before.next();
		while (before.phase === 'wave') before.tick();
		const kinds = before.events.map((e) => e.e);
		expect(kinds).not.toContain('slump');
		expect(WAVES[SLUMP_WAVE - 1].some((g) => g.front === 'mound')).toBe(true);
	});
});
