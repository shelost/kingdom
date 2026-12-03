import { describe, expect, it } from 'vitest';
import { done, fill, give, newEvents, newField, tick, work } from './beds';
import { BARI, BEDS, GATE_ID, NONE, PLACES, RUIN, RUIN_ID, SHORE, SPRING, SPRING_ID, START, front, settle, targetAt } from './layout';
import { WORK, plan, walkTo } from './pilot';

/** Play a whole day with the pilot and no picture: walk, work, give. */
function day(seed: number) {
	const f = newField(9, seed);
	const pos = { ...START };
	const face = { x: 0, z: -1 };
	const ev = newEvents();
	const dt = 1 / 30;
	let t = 0;
	let busy = 0;
	while (!done(f) && t < 900) {
		tick(f, dt, ev);
		t += dt;
		if (busy > 0) {
			busy -= dt;
			continue;
		}
		const { id, seed: s } = plan(f, pos);
		if (id === NONE) continue;
		if (!walkTo(pos, face, id, dt)) continue;
		if (id === SPRING_ID) fill(f);
		else if (id === GATE_ID) give(f);
		else work(f, id, s);
		busy = WORK;
	}
	return { f, t };
}

describe('the pilot', () => {
	it('finishes the field’s day in a few minutes and wastes nothing', () => {
		for (const seed of [1, 2, 3, 11, 42]) {
			const { f, t } = day(seed);
			expect(done(f)).toBe(true);
			expect(f.wasted).toBe(0);
			expect(t).toBeGreaterThan(40);
			expect(t).toBeLessThan(240);
		}
	});
});

describe('the field', () => {
	it('knows the place before a walker', () => {
		// south of the near middle bed, facing north
		const b = BEDS[7];
		expect(front(b.x, b.z + 2, 0, -1)).toBe(7);
		// facing away from it
		expect(front(b.x, b.z + 2, 0, 1)).toBe(NONE);
		expect(front(SPRING.x + SPRING.r + 0.6, SPRING.z, -1, 0)).toBe(SPRING_ID);
		expect(front(BARI.x - 1.2, BARI.z, 1, 0)).toBe(GATE_ID);
		expect(front(RUIN.x, RUIN.z + RUIN.d / 2 + 0.6, 0, -1)).toBe(RUIN_ID);
	});

	it('knows which place a tap meant', () => {
		BEDS.forEach((b, i) => expect(targetAt(b.x + 1, b.z - 1)).toBe(i));
		expect(targetAt(SPRING.x, SPRING.z)).toBe(SPRING_ID);
		expect(targetAt(BARI.x, BARI.z)).toBe(GATE_ID);
		expect(targetAt(RUIN.x, RUIN.z)).toBe(RUIN_ID);
		// the path between two beds is no place
		expect(targetAt((BEDS[0].x + BEDS[1].x) / 2, BEDS[0].z)).toBe(NONE);
	});

	it('keeps a walker out of the spring and on the island', () => {
		const p = settle({ x: SPRING.x + 0.2, z: SPRING.z });
		expect(Math.hypot(p.x - SPRING.x, p.z - SPRING.z)).toBeGreaterThanOrEqual(SPRING.r);
		const q = settle({ x: 80, z: 0 });
		expect(Math.hypot(q.x, q.z)).toBeLessThanOrEqual(SHORE + 1e-9);
		const r = settle({ x: RUIN.x, z: RUIN.z });
		expect(Math.abs(r.z - RUIN.z) > RUIN.d / 2 || Math.abs(r.x - RUIN.x) > RUIN.w / 2).toBe(true);
	});

	it('stands every named place where Work reaches what is there', () => {
		const want: Record<string, number> = { beds: 7, spring: SPRING_ID, gate: GATE_ID, ruin: RUIN_ID };
		for (const p of PLACES) expect(front(p.at.x, p.at.z, -Math.sin(p.yaw), -Math.cos(p.yaw))).toBe(want[p.id]);
	});

	it('walks round the spring to a bed behind it', () => {
		const pos = { x: SPRING.x - SPRING.r - 1, z: SPRING.z };
		const face = { x: 1, z: 0 };
		let arrived = false;
		for (let n = 0; n < 900 && !arrived; n++) arrived = walkTo(pos, face, 3, 1 / 30);
		expect(arrived).toBe(true);
	});
});
