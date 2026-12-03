import { describe, expect, it } from 'vitest';
import {
	AIR_TIME,
	FIRST_ROW,
	JUMP,
	JUMP_TOP,
	KINDS,
	LANES,
	LAST_CLEAR,
	MIN_BEAT,
	OPEN,
	RUN,
	SHUT,
	STRETCHES,
	choose,
	laneOf,
	makeBody,
	makeCourse,
	makeRun,
	paceAt,
	pilot,
	ride,
	step,
	stretchAt,
	type Course,
	type Lane,
	type Obstacle,
	type RunEvent,
	type RunInput,
	type RunState
} from './run';

const SEEDS = [37, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597, 2584, 4181, 6765];

/** A road with nothing on it but what a test puts there. */
function bare(obstacles: Obstacle[] = [], pickups: Course['pickups'] = []): Course {
	return { seed: 0, length: RUN.length, rows: [], obstacles, pickups, grains: pickups.filter((p) => p.kind === 'grain').length, quivers: pickups.filter((p) => p.kind === 'quiver').length };
}
const thing = (kind: Obstacle['kind'], d: number, lanes: Lane[], id = 0): Obstacle => ({ id, kind, d, lanes, half: KINDS[kind].half, clear: KINDS[kind].clear, v: 0 });

/** Ride for a while with a rider who decides each frame. Returns everything that happened. */
function rideFor(s: RunState, c: Course, seconds: number, dt: number, decide: (s: RunState, t: number) => RunInput = () => ({})): RunEvent[] {
	const all: RunEvent[] = [];
	for (let t = 0; t < seconds - 1e-9 && s.phase === 'ride'; t += dt) step(s, c, decide(s, t), dt, all);
	return all;
}

/** Let the sure rider take the whole road. */
function rideWithPilot(c: Course, dt: number, sightSeconds = Infinity) {
	const s = makeRun(c);
	const ev: RunEvent[] = [];
	const input: RunInput = {};
	let frames = 0;
	while (s.phase === 'ride' && frames < 60 * 400) {
		pilot(c, s.d, s, s.speed, sightSeconds * s.speed, input);
		step(s, c, input, dt, ev);
		frames++;
	}
	return { s, ev };
}

describe('the road', () => {
	it('is the same every time for a seed, and different for another', () => {
		expect(makeCourse(37)).toEqual(makeCourse(37));
		expect(makeCourse(37).rows.map((r) => r.d)).not.toEqual(makeCourse(38).rows.map((r) => r.d));
	});

	it('runs from the gate to the river in four stretches with no hole between them', () => {
		expect(STRETCHES[0].from).toBe(0);
		expect(STRETCHES[STRETCHES.length - 1].to).toBe(RUN.length);
		for (let i = 1; i < STRETCHES.length; i++) expect(STRETCHES[i].from).toBe(STRETCHES[i - 1].to);
		expect(stretchAt(0).id).toBe('road');
		expect(stretchAt(RUN.length - 1).id).toBe('bank');
		expect(stretchAt(RUN.length + 50).id).toBe('bank');
	});

	it('quickens from the gate to full flight and never slows', () => {
		expect(paceAt(0)).toBe(RUN.paceStart);
		expect(paceAt(RUN.length)).toBe(RUN.paceEnd);
		for (let d = 10; d <= RUN.length; d += 10) expect(paceAt(d)).toBeGreaterThanOrEqual(paceAt(d - 10));
	});

	for (const seed of SEEDS) {
		it(`seed ${seed}: every row can be passed, and there is time to answer it`, () => {
			const c = makeCourse(seed);
			expect(c.rows.length).toBeGreaterThan(40);
			expect(c.rows[0].d).toBeGreaterThanOrEqual(FIRST_ROW);
			expect(c.rows[c.rows.length - 1].d).toBeLessThanOrEqual(RUN.length - LAST_CLEAR);
			for (let i = 0; i < c.rows.length; i++) {
				const row = c.rows[i];
				// one lane at least is open or can be jumped
				expect(row.way.some((w) => w !== SHUT)).toBe(true);
				// what the row says of each lane is what lies in it
				for (const l of LANES) {
					const here = row.items.filter((o) => o.lanes.includes(l));
					expect(here.length).toBeLessThanOrEqual(1);
					const want = here.length === 0 ? OPEN : here[0].clear === Infinity ? SHUT : JUMP;
					expect(row.way[l + 1]).toBe(want);
				}
				if (i > 0) {
					// at least a beat of riding since the row before, at the pace of the place
					const seconds = (row.d - c.rows[i - 1].d) / paceAt(row.d);
					expect(seconds).toBeGreaterThanOrEqual(MIN_BEAT * 0.93);
					// time to cross the whole road and still gather for a jump
					expect(seconds).toBeGreaterThan(2 * RUN.laneTime + AIR_TIME / 2 + 0.3);
				}
			}
			// the obstacles are in road order, as `step` reads them
			for (let i = 1; i < c.obstacles.length; i++) expect(c.obstacles[i].d).toBeGreaterThanOrEqual(c.obstacles[i - 1].d);
			for (let i = 1; i < c.pickups.length; i++) expect(c.pickups[i].d).toBeGreaterThanOrEqual(c.pickups[i - 1].d);
		});
	}

	it('lays grain and quivers where a horse can be, never inside what closes a lane', () => {
		for (const seed of SEEDS) {
			const c = makeCourse(seed);
			expect(c.grains).toBeGreaterThan(80);
			expect(c.quivers).toBe(5);
			for (const p of c.pickups) {
				expect(p.d).toBeGreaterThan(0);
				expect(p.d).toBeLessThan(RUN.length);
				for (const o of c.obstacles) {
					if (!o.lanes.includes(p.lane) || Math.abs(o.d - p.d) > o.half) continue;
					// only what hangs over a jump may share road with an obstacle, and never with one that cannot be jumped
					expect(p.high).toBe(true);
					expect(o.clear).toBeLessThan(Infinity);
				}
			}
		}
	});

	it('picks the nearest lane that can be passed', () => {
		const row = { d: 100, way: [SHUT, JUMP, OPEN] as [0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2], items: [], half: 1 };
		expect(choose(row, 1)).toBe(1);
		expect(choose(row, 0)).toBe(0);
		expect(choose(row, -1)).toBe(0);
		expect(choose({ ...row, way: [OPEN, SHUT, SHUT] }, 1)).toBe(-1);
	});
});

describe('a horse on the road', () => {
	it('crosses a lane in the time the rules give, and stops at the edge of the road', () => {
		const b = makeBody(0);
		ride(b, { right: true }, 1 / 60);
		expect(b.lane).toBe(1);
		let t = 1 / 60;
		while (b.x < 1 && t < 1) {
			ride(b, {}, 1 / 60);
			t += 1 / 60;
		}
		expect(t).toBeGreaterThan(RUN.laneTime - 0.02);
		expect(t).toBeLessThan(RUN.laneTime + 0.04);
		ride(b, { right: true }, 1 / 60);
		expect(b.lane).toBe(1);
		expect(laneOf(0.49)).toBe(0);
		expect(laneOf(0.51)).toBe(1);
		expect(laneOf(-0.51)).toBe(-1);
	});

	it('jumps as high and as long as the rules say', () => {
		const b = makeBody(0);
		const dt = 1 / 240;
		ride(b, { jump: true }, dt);
		let t = dt;
		let top = 0;
		while (b.air && t < 2) {
			ride(b, {}, dt);
			top = Math.max(top, b.y);
			t += dt;
		}
		expect(t).toBeCloseTo(AIR_TIME, 1);
		expect(top).toBeCloseTo(JUMP_TOP, 1);
		expect(AIR_TIME).toBeGreaterThan(0.6);
		expect(JUMP_TOP).toBeGreaterThan(KINDS.log.clear * 1.5);
	});

	it('takes a jump asked for just before landing, and not one asked for long before', () => {
		const dt = 1 / 120;
		const air = (askAt: number) => {
			const b = makeBody(0);
			ride(b, { jump: true }, dt);
			let jumps = 1;
			for (let t = dt; t < 2; t += dt) {
				const ask = Math.abs(t - askAt) < dt / 2;
				if (ride(b, { jump: ask }, dt) & 1) jumps++;
			}
			return jumps;
		};
		expect(air(AIR_TIME - RUN.jumpBuffer * 0.5)).toBe(2);
		expect(air(AIR_TIME * 0.4)).toBe(1);
	});
});

describe('what lies across the road', () => {
	const dt = 1 / 120;
	/** Ride at a log 60 m out and jump when its middle is `before` metres ahead. */
	const jumpAt = (kind: Obstacle['kind'], before: number, startD = 0) => {
		const c = bare([thing(kind, startD + 60, [-1, 0, 1])]);
		const s = makeRun(c);
		s.d = startD;
		let asked = false;
		rideFor(s, c, 6, dt, (st) => {
			if (!asked && startD + 60 - st.d <= before) {
				asked = true;
				return { jump: true };
			}
			return {};
		});
		return s.stumbles;
	};

	it('a fallen tree is cleared by a jump begun in good time, at the slowest pace and the fastest', () => {
		for (const startD of [0, RUN.length - 200]) {
			const v = paceAt(startD + 60);
			expect(jumpAt('log', v * AIR_TIME * 0.5, startD)).toBe(0);
			// too early comes down on it; too late runs into it; no jump at all runs into it
			expect(jumpAt('log', v * AIR_TIME + 3, startD)).toBe(1);
			expect(jumpAt('log', 0.4, startD)).toBe(1);
			expect(jumpAt('log', -100, startD)).toBe(1);
		}
	});

	it('leaves a third of a second to time the jump at any pace', () => {
		for (const startD of [0, 600, RUN.length - 200]) {
			for (const kind of ['log', 'stream'] as const) {
				const v = paceAt(startD + 60);
				let clear = 0;
				const stepM = 0.1;
				for (let before = 0; before < v * AIR_TIME + 4; before += stepM) if (jumpAt(kind, before, startD) === 0) clear += stepM;
				expect(clear / v).toBeGreaterThan(0.3);
			}
		}
	});

	it('a stream must be leapt, a rock and a cart cannot be', () => {
		expect(jumpAt('stream', paceAt(60) * AIR_TIME * 0.5)).toBe(0);
		expect(jumpAt('stream', -100)).toBe(1);
		expect(jumpAt('rock', paceAt(60) * AIR_TIME * 0.5)).toBe(1);
		expect(jumpAt('cart', paceAt(60) * AIR_TIME * 0.5)).toBe(1);
	});

	it('is passed in another lane', () => {
		const c = bare([thing('rock', 60, [0])]);
		const s = makeRun(c);
		rideFor(s, c, 6, dt, (st) => (st.d > 30 && st.lane === 0 ? { left: true } : {}));
		expect(s.stumbles).toBe(0);
		const t = makeRun(c);
		rideFor(t, c, 6, dt);
		expect(t.stumbles).toBe(1);
	});

	it('trips the horse once, slows it, and lets it through whatever comes in the same breath', () => {
		const c = bare([thing('rock', 60, [0], 0), thing('rock', 63, [0], 1)]);
		const s = makeRun(c);
		const ev = rideFor(s, c, 8, dt);
		expect(ev.filter((e) => e.type === 'stumble').length).toBe(1);
		expect(s.stumbles).toBe(1);
		// the pace comes back
		expect(s.slow).toBe(0);
		const slowest = makeRun(c);
		let low = Infinity;
		for (let i = 0; i < 8 / dt; i++) {
			step(slowest, c, {}, dt, []);
			low = Math.min(low, slowest.speed / paceAt(slowest.d));
		}
		expect(low).toBeCloseTo(1 - RUN.stumbleSlow, 1);
	});
});

describe('the chase', () => {
	const dt = 1 / 120;

	it('clean riding opens the lead slowly, up to a limit', () => {
		const c = bare();
		const s = makeRun(c);
		rideFor(s, c, 10, dt);
		expect(s.gap).toBeCloseTo(RUN.gapStart + RUN.open * 10, 1);
		rideFor(s, c, 60, dt);
		expect(s.gap).toBe(RUN.gapMax);
	});

	it('a stumble gives away its metres, and no more', () => {
		const c = bare([thing('rock', 40, [0])]);
		const s = makeRun(c);
		const seconds = 8;
		rideFor(s, c, seconds, dt);
		expect(s.stumbles).toBe(1);
		// the lead does not open while the horse is finding its feet
		const opened = RUN.open * (seconds - RUN.stumbleMend);
		expect(s.gap).toBeCloseTo(RUN.gapStart - RUN.stumbleCost + opened, 0);
		expect(s.owed).toBe(0);
	});

	it('the riders take up what a stumble gave them at a gallop, not at once', () => {
		const c = bare([thing('rock', 40, [0])]);
		const s = makeRun(c);
		const ev: RunEvent[] = [];
		while (!ev.some((e) => e.type === 'stumble')) step(s, c, {}, dt, ev);
		const g0 = s.gap;
		step(s, c, {}, dt, ev);
		expect(g0 - s.gap).toBeLessThan(RUN.closeRate * dt * 1.01);
		expect(s.owed).toBeLessThan(0);
	});

	it('stumble after stumble from the gate and he is caught, in as many as the lead allows', () => {
		const c = bare(Array.from({ length: 10 }, (_, i) => thing('rock', 40 + i * 22, [0], i)));
		const s = makeRun(c);
		const ev = rideFor(s, c, 40, dt);
		const fewest = Math.ceil(RUN.gapStart / RUN.stumbleCost);
		expect(s.stumbles).toBeGreaterThanOrEqual(fewest);
		expect(s.stumbles).toBeLessThanOrEqual(fewest + 1);
		expect(s.phase).toBe('caught');
		expect(s.gap).toBe(0);
		expect(ev[ev.length - 1].type).toBe('caught');
		// and nothing moves after
		const d = s.d;
		step(s, c, { jump: true }, dt, ev);
		expect(s.d).toBe(d);
	});

	it('a rider draws level when the lead is nearly gone, and is shaken off by clean riding', () => {
		const c = bare([thing('rock', 40, [0], 0)]);
		const s = makeRun(c);
		s.gap = RUN.levelAt + RUN.stumbleCost - 3;
		const ev = rideFor(s, c, 6, dt);
		expect(s.stumbles).toBe(1);
		const level = ev.findIndex((e) => e.type === 'level');
		expect(level).toBeGreaterThan(-1);
		expect(s.nearest).toBeLessThan(RUN.levelAt);
		expect(s.nearest).toBeGreaterThan(0);
		const more = rideFor(s, c, 20, dt);
		expect(more.some((e) => e.type === 'shaken')).toBe(true);
		expect(s.level).toBe(false);
		expect(s.gap).toBeGreaterThan(RUN.levelOff);
	});

	it('an arrow at the pack throws the chase back; at a rider who has drawn level, further', () => {
		const c = bare();
		const far = makeRun(c);
		far.gap = RUN.bowshot - 4;
		const ev = rideFor(far, c, 1.5, dt, (_s, t) => ({ shoot: t === 0 }));
		expect(ev.map((e) => e.type).filter((t) => t === 'draw' || t === 'loose' || t === 'hit')).toEqual(['draw', 'loose', 'hit']);
		expect(far.arrows).toBe(RUN.arrowsStart - 1);
		expect(far.hits).toBe(1);
		expect(far.gap).toBeCloseTo(RUN.bowshot - 4 + RUN.shotFar + RUN.open * 1.5, 0);

		const near = makeRun(c);
		near.gap = RUN.levelAt - 3;
		const ev2 = rideFor(near, c, 2.5, dt, (_s, t) => ({ shoot: Math.abs(t - 0.1) < dt / 2 }));
		const hit = ev2.find((e) => e.type === 'hit');
		expect(hit && hit.type === 'hit' && hit.level).toBe(true);
		expect(near.gap).toBeCloseTo(RUN.levelAt - 3 + RUN.shotLevel + RUN.open * 2.5, 0);
		expect(ev2.some((e) => e.type === 'shaken')).toBe(true);
	});

	it('no arrow is spent on riders out of bowshot, and none is loosed from an empty quiver', () => {
		const c = bare();
		const s = makeRun(c);
		s.gap = RUN.bowshot + 5;
		const ev = rideFor(s, c, 0.5, dt, (_s, t) => ({ shoot: t === 0 }));
		expect(ev.some((e) => e.type === 'far')).toBe(true);
		expect(s.arrows).toBe(RUN.arrowsStart);
		const e = makeRun(c);
		e.gap = 10;
		e.arrows = 0;
		const ev2 = rideFor(e, c, 0.5, dt, (_s, t) => ({ shoot: t === 0 }));
		expect(ev2.some((x) => x.type === 'dry')).toBe(true);
		expect(ev2.some((x) => x.type === 'draw')).toBe(false);
	});

	it('one arrow is on the string at a time', () => {
		const c = bare();
		const s = makeRun(c);
		s.gap = 12;
		s.arrows = 5;
		const ev = rideFor(s, c, RUN.drawTime * 0.9, dt, () => ({ shoot: true }));
		expect(ev.filter((e) => e.type === 'draw').length).toBe(1);
		expect(s.arrows).toBe(4);
	});
});

describe('what lies along the road', () => {
	const dt = 1 / 120;
	it('grain is gathered in its lane, and what hangs over a log only in the air', () => {
		const c = bare(
			[],
			[
				{ id: 0, kind: 'grain', d: 30, lane: 0, high: false, v: 0 },
				{ id: 1, kind: 'grain', d: 40, lane: 1, high: false, v: 1 },
				{ id: 2, kind: 'grain', d: 50, lane: 0, high: true, v: 2 }
			]
		);
		const s = makeRun(c);
		rideFor(s, c, 5, dt);
		expect(s.grains).toBe(1);
		const j = makeRun(c);
		rideFor(j, c, 5, dt, (st) => ({ jump: st.d > 46 && st.d < 47 }));
		expect(j.grains).toBe(2);
	});

	it('a quiver is one arrow more, to a full quiver and no further', () => {
		const picks = [0, 1, 2, 3, 4].map((i) => ({ id: i, kind: 'quiver' as const, d: 30 + i * 12, lane: 0 as Lane, high: false, v: 0 }));
		const c = bare([], picks);
		const s = makeRun(c);
		const ev = rideFor(s, c, 8, dt);
		expect(s.quivers).toBe(5);
		expect(s.arrows).toBe(RUN.arrowsMax);
		const gains = ev.filter((e) => e.type === 'quiver').map((e) => (e.type === 'quiver' ? e.gained : 0));
		expect(gains).toEqual([1, 1, 1, 0, 0]);
	});
});

describe('the whole ride', () => {
	for (const seed of SEEDS) {
		it(`seed ${seed}: a sure rider reaches the river without a stumble, at any frame rate`, () => {
			const c = makeCourse(seed);
			for (const dt of [1 / 144, 1 / 60, 1 / 30, 1 / 20]) {
				const { s } = rideWithPilot(c, dt);
				expect(s.stumbles, `dt ${dt}`).toBe(0);
				expect(s.phase).toBe('bank');
				expect(s.gap).toBe(RUN.gapMax);
			}
		});

		it(`seed ${seed}: a rider who sees only one second of road ahead still reaches it clean`, () => {
			const c = makeCourse(seed);
			for (const dt of [1 / 60, 1 / 20]) {
				const { s } = rideWithPilot(c, dt, 1);
				expect(s.stumbles, `dt ${dt}`).toBe(0);
				expect(s.phase).toBe('bank');
			}
		});
	}

	it('takes about ninety seconds', () => {
		const { s } = rideWithPilot(makeCourse(37), 1 / 60);
		expect(s.t).toBeGreaterThan(80);
		expect(s.t).toBeLessThan(100);
	});

	it('a sure rider gathers most of the grain, and a rider who does nothing is caught on the road', () => {
		const c = makeCourse(37);
		const { s } = rideWithPilot(c, 1 / 60);
		expect(s.grains).toBeGreaterThan(c.grains * 0.9);
		const idle = makeRun(c);
		rideFor(idle, c, 200, 1 / 60);
		expect(idle.phase).toBe('caught');
		expect(idle.d).toBeLessThan(RUN.length);
	});

	it('the game’s own road asks for every skill: riding round, the jump, and both at once', () => {
		const c = makeCourse(37);
		const kinds = new Set(c.obstacles.map((o) => o.kind));
		expect([...kinds].sort()).toEqual(['cart', 'log', 'rock', 'stream']);
		// a row with no open lane and one lane to jump in
		expect(c.rows.some((r) => r.way.filter((w) => w === SHUT).length === 2 && r.way.includes(JUMP))).toBe(true);
		expect(c.rows.some((r) => r.way.every((w) => w === JUMP))).toBe(true);
	});
});
