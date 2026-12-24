import { describe, expect, it } from 'vitest';
import { FACTION_MARKS } from './factionMarks';
import { BONDS, FACTIONS, MARKS, ORDER, activeIn, stopIn } from './factions';

const ids = FACTIONS.map((f) => f.id);

describe('Breaking factions', () => {
	it('lists every faction once, each with an emblem', () => {
		expect([...ORDER].sort()).toEqual([...ids].sort());
		expect(Object.keys(FACTION_MARKS).sort()).toEqual([...ids].sort());
	});

	it('places every faction on the graph, in years when it exists', () => {
		for (const f of FACTIONS) {
			expect(f.stops[f.home], f.id).toBeDefined();
			for (const s of f.stops) {
				expect(activeIn(f, s.year), `${f.id} ${s.year}`).toBe(true);
				for (const v of [s.x, s.y]) expect(v >= 0 && v <= 100, `${f.id} ${s.year}`).toBe(true);
			}
		}
	});

	it('moves a faction to its latest stop as the years pass', () => {
		const throne = FACTIONS.find((f) => f.id === 'throne')!;
		expect(stopIn(throne, 1896).with?.en).toBe('Russia');
		expect(stopIn(throne, 1910)).toBe(throne.stops.at(-1));
		expect(stopIn(throne, null)).toBe(throne.stops[throne.home]);
	});

	it('names only factions that exist', () => {
		for (const b of BONDS) expect(ids).toEqual(expect.arrayContaining([b.a, b.b]));
		for (const m of MARKS) expect(ids).toContain(m.faction);
	});
});
