import { describe, expect, it } from 'vitest';
import { drawLevel, parseLevel } from './level';
import { CAKES, makeSim, stepSim, type Grade } from './sim';
import { makePilot } from './pilot';
import { LEVELS, ROAD_ORDER } from './levels';
import { KANGRIM_ROAD } from '$lib/kangrimRoad';
import { CHAPTERS } from './road';
import { LOOKS, WORLDS } from './lands';

describe('the road west', () => {
	it('has a level for every stop, in the order of the road', () => {
		const named = new Set(KANGRIM_ROAD.map((s) => s.id));
		// the road's names, with the Infinite Pond (a crossing the road file does not list) standing between the parts
		expect(ROAD_ORDER.filter((id) => id !== 'pond1').sort()).toEqual(KANGRIM_ROAD.map((s) => s.id).filter((id) => id !== 'ocean').sort());
		expect(CHAPTERS.map((c) => c.id)).toEqual(ROAD_ORDER);
		for (const c of CHAPTERS) expect(LEVELS[c.id]?.mode ?? 'level', c.id).toBe(c.kind);
		expect(named.size).toBeGreaterThan(0);
		for (const id of ROAD_ORDER) {
			expect(LEVELS[id]?.stop).toBe(id);
			expect(WORLDS[id], `a world for ${id}`).toBeTruthy();
			for (const s of LEVELS[id].sections) expect(LOOKS[s.look], `look ${s.look} in ${id}`).toBeTruthy();
		}
	});

	// on the hard road, so the easy one is easier still
	const grade: Grade = 'hard';
	for (const id of ROAD_ORDER.filter((i) => LEVELS[i].mode !== 'dive')) {
		it(`${id}: a hand that looks ahead reaches the gate with every heart, on the hard road`, () => {
			const level = parseLevel(LEVELS[id]);
			const s = makeSim(level, grade);
			const pilot = makePilot();
			const log: string[] = [];
			let last = '';
			for (let n = 0; n < 120 * 400 && s.phase !== 'won' && s.phase !== 'lost'; n++) {
				stepSim(s, pilot.next(s));
				s.events.length = 0;
				if (pilot.plan !== last) {
					last = pilot.plan;
					log.push(`${s.t.toFixed(1)}s x=${s.body.x.toFixed(1)} y=${s.body.y.toFixed(1)} ${last}`);
				}
				if (pilot.stuck > 45) break;
			}
			const x0 = Math.max(0, Math.floor(s.body.x) - 30);
			const map = drawLevel(level, s.body)
				.split('\n')
				.map((r) => r.slice(x0, x0 + 60))
				.join('\n');
			const where = `stopped at x=${s.body.x.toFixed(1)} y=${s.body.y.toFixed(1)} after ${s.t.toFixed(1)}s, phase ${s.phase}, hearts ${s.hearts}\n${log.slice(-10).join('\n')}\n${map}`;
			expect(s.phase, where).toBe('won');
			expect(s.hearts, where).toBe(s.maxHearts);
			if (!s.boss) expect(s.cakes).toBe(CAKES - level.guardians.length);
		});
	}

	it('the Infinite Pond is a crossing: no keepers, no ghosts, no stones, a pool to jump into', () => {
		for (const id of ROAD_ORDER.filter((i) => LEVELS[i].mode === 'dive')) {
			const level = parseLevel(LEVELS[id]);
			expect(level.guardians.length + level.ghosts.length + level.droppers.length + level.hooks.length, id).toBe(0);
			expect(level.wet.some(Boolean) || level.file.sections.some((sec) => sec.rows.some((r) => r.includes('~'))), id).toBe(true);
		}
	});
});
