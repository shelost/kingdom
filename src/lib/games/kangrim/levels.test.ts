import { describe, expect, it } from 'vitest';
import { drawLevel, parseLevel } from './level';
import { HEARTS, makeSim, stepSim } from './sim';
import { makePilot } from './pilot';
import { LEVELS, ROAD_ORDER } from './levels';
import { KANGRIM_ROAD } from '$lib/kangrimRoad';
import { LOOKS, WORLDS } from './lands';

describe('the road west', () => {
	it('has a level for every stop, in the order of the road', () => {
		expect(ROAD_ORDER).toEqual(KANGRIM_ROAD.map((s) => s.id));
		for (const id of ROAD_ORDER) {
			expect(LEVELS[id]?.stop).toBe(id);
			expect(WORLDS[id], `a world for ${id}`).toBeTruthy();
			for (const s of LEVELS[id].sections) expect(LOOKS[s.look], `look ${s.look} in ${id}`).toBeTruthy();
		}
	});

	for (const id of ROAD_ORDER) {
		it(`${id}: a hand that looks ahead reaches the gate with every heart`, () => {
			const level = parseLevel(LEVELS[id]);
			const s = makeSim(level);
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
			expect(s.hearts, where).toBe(HEARTS);
			expect(s.cakes).toBe(0);
		});
	}
});
