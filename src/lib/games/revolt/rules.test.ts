import { describe, expect, it } from 'vitest';
import {
	ALTAR,
	DRUM,
	FIELD,
	FIVE,
	FIVE_TOTAL,
	GAIN,
	GUKMU,
	INNER,
	MARCH,
	PRESS,
	RANKS,
	YEON,
	chooseTarget,
	closePace,
	crowAt,
	crowFor,
	crowLimit,
	crowReaches,
	crowStrikeTime,
	crowYaw,
	guardNumbers,
	keepOffAltar,
	keepOnField,
	makeMeter,
	makePress,
	marchPace,
	offField,
	postFor,
	pressFor,
	rankFormed,
	ringAngles,
	roundAltar,
	ringRadius,
	wouldReach,
	wrap,
	type PressFoe
} from './rules';

const TAU = Math.PI * 2;
const FIFTH = TAU / 5;

/** A random stream that is the same every run. */
function stream(seed = 7): () => number {
	let a = seed;
	return () => {
		a = (a * 1664525 + 1013904223) % 4294967296;
		return a / 4294967296;
	};
}

describe('the ranks', () => {
	it('come as four, then six, then eight', () => {
		expect(RANKS.map((r) => r.seats.length)).toEqual([4, 6, 8]);
	});

	it('have one captain each', () => {
		for (const r of RANKS) expect(r.seats.filter((s) => s.captain).length).toBe(1);
	});

	it('carry both spears and swords in every rank', () => {
		for (const r of RANKS) {
			expect(r.seats.some((s) => s.kind === 'spear')).toBe(true);
			expect(r.seats.some((s) => s.kind === 'sword')).toBe(true);
		}
	});

	it('stand the first drawn up on the ground and raise the others off it, all clear of the altar', () => {
		expect(RANKS.map((r) => r.posted)).toEqual([true, false, false]);
		for (const r of RANKS) {
			for (const s of r.seats) {
				if (r.posted) {
					// on the ground's north end, far from where he begins
					expect(offField(s.post.x, s.post.z)).toBeLessThan(-0.6);
					expect(s.post.z).toBeLessThan(-8);
				} else expect(offField(s.post.x, s.post.z)).toBeGreaterThan(3);
				expect(Math.hypot(s.post.x - ALTAR.x, s.post.z - ALTAR.z)).toBeGreaterThan(ALTAR.r + 2);
			}
		}
	});

	it('make a captain stronger than the ones he leads, and nobody stronger than Yeon', () => {
		for (const kind of ['spear', 'sword'] as const) {
			const plain = guardNumbers(kind, false);
			const cap = guardNumbers(kind, true);
			expect(cap.health).toBeGreaterThan(plain.health * 1.5);
			expect(cap.power).toBeGreaterThan(plain.power);
			expect(cap.health).toBeLessThan(YEON.health);
		}
	});
});

describe('how a rank comes on', () => {
	it('closes together: the farthest runs, the nearer go slower, and all reach the ring at once', () => {
		const start = [26, 19, 12, 8];
		const d = [...start];
		const dt = 0.05;
		let t = 0;
		const arrived: number[] = [0, 0, 0, 0];
		while (d.some((x) => x > MARCH.ring + 0.05) && t < 30) {
			const far = Math.max(...d);
			for (let i = 0; i < d.length; i++) {
				// a walk of three metres a second
				d[i] = Math.max(MARCH.ring, d[i] - closePace(d[i], far) * 3 * dt);
				if (!arrived[i] && d[i] <= MARCH.ring + 0.6) arrived[i] = t;
			}
			t += dt;
		}
		expect(t).toBeLessThan(6);
		// nobody is at the ring much before the last one
		expect(Math.max(...arrived) - Math.min(...arrived)).toBeLessThan(1.6);
	});

	it('runs the farthest, never stops one that still has ground to cover, and holds everyone at the ring', () => {
		expect(closePace(24, 24)).toBe(MARCH.jog);
		expect(closePace(MARCH.ring + 0.5, 30)).toBe(MARCH.slow);
		expect(closePace(MARCH.ring, 30)).toBe(0);
		expect(closePace(2, 30)).toBe(0);
		for (let x = 6; x < 30; x += 1.5) {
			expect(closePace(x, 30)).toBeGreaterThanOrEqual(MARCH.slow);
			expect(closePace(x, 30)).toBeLessThanOrEqual(MARCH.jog);
			expect(closePace(x + 1.5, 30)).toBeGreaterThanOrEqual(closePace(x, 30));
		}
	});

	it('runs in from far off once the rank presses', () => {
		expect(marchPace(MARCH.far + 6)).toBe(MARCH.jog);
		expect(marchPace(MARCH.far - 1)).toBe(1);
		expect(MARCH.jog).toBeGreaterThan(1);
	});

	it('has formed when the last of it has come up to the ring', () => {
		expect(rankFormed(22, 0.5, 14)).toBe(false);
		expect(rankFormed(MARCH.ring + MARCH.slack + 1, 3, MARCH.ring)).toBe(false);
		expect(rankFormed(MARCH.ring + MARCH.slack, 3, MARCH.ring)).toBe(true);
		// nobody left standing: there is nothing to wait for
		expect(rankFormed(0, 0, 99)).toBe(true);
	});

	it('always has ground to step on to, even when he stands on the very edge', () => {
		const rand = stream(5);
		for (let n = 0; n < 300; n++) {
			// he is anywhere on the ground, the edge included
			const him = { x: (rand() * 2 - 1) * 40, z: (rand() * 2 - 1) * 40 };
			keepOnField(him);
			const goal = { ...him };
			keepOnField(goal, INNER);
			// where it makes for is well inside the line, and within a blow of him
			expect(offField(goal.x, goal.z)).toBeLessThan(-1.3);
			expect(Math.hypot(goal.x - him.x, goal.z - him.z)).toBeLessThan(1.5);
		}
	});

	it('rises at its own posts when he is far from them', () => {
		for (const r of RANKS) {
			if (r.posted) continue;
			for (const s of r.seats) {
				const him = { x: -s.post.x * 0.4, z: -s.post.z * 0.4 };
				expect(postFor(s.post, him)).toEqual(s.post);
			}
		}
	});

	it('never rises at his elbow: a post he stands near is moved round the edge, away from him', () => {
		const rand = stream(11);
		for (let n = 0; n < 400; n++) {
			// anywhere he can stand
			const him = { x: (rand() * 2 - 1) * FIELD.hx, z: (rand() * 2 - 1) * FIELD.hz };
			keepOnField(him);
			for (const r of RANKS) {
				if (r.posted) continue;
				for (const s of r.seats) {
					const p = postFor(s.post, him);
					expect(Math.hypot(p.x - him.x, p.z - him.z)).toBeGreaterThanOrEqual(MARCH.clear - 1e-6);
					// still off the ground, this side of the wall and the awnings, and not in the altar or the drum
					expect(offField(p.x, p.z)).toBeGreaterThan(3);
					expect(offField(p.x, p.z)).toBeLessThan(5.2);
					expect(Math.hypot(p.x - ALTAR.x, p.z - ALTAR.z)).toBeGreaterThan(ALTAR.r + 2);
					expect(Math.hypot(p.x - DRUM.x, p.z - DRUM.z)).toBeGreaterThan(1);
				}
			}
		}
	});

	it('presses at once if he goes at it, and in any case after a few breaths', () => {
		expect(rankFormed(20, 0.4, MARCH.close - 0.1)).toBe(true);
		expect(rankFormed(20, MARCH.form, 15)).toBe(true);
		expect(rankFormed(20, MARCH.form - 0.1, 15)).toBe(false);
		// one he goes out to meet stops to fight before he is close enough to cut it down walking
		expect(MARCH.meet).toBeGreaterThan(MARCH.close);
		expect(MARCH.ring).toBeGreaterThan(MARCH.meet);
	});
});

describe('the ground', () => {
	it('leaves a point on the ground where it is', () => {
		const p = { x: 3, z: -4 };
		keepOnField(p);
		expect(p).toEqual({ x: 3, z: -4 });
		expect(offField(3, -4)).toBeLessThan(0);
	});

	it('brings a point back to the edge, straight sides and round corners alike', () => {
		const side = { x: 40, z: 2 };
		keepOnField(side);
		expect(side.x).toBeCloseTo(FIELD.hx);
		expect(side.z).toBeCloseTo(2);

		const corner = { x: 40, z: 40 };
		keepOnField(corner);
		expect(offField(corner.x, corner.z)).toBeCloseTo(0);
		// the corner is round: it is cut inside the square one
		expect(corner.x).toBeLessThan(FIELD.hx);
		expect(corner.z).toBeLessThan(FIELD.hz);
	});

	it('keeps everybody off the altar stone', () => {
		const p = { x: ALTAR.x + 0.5, z: 0.2 };
		keepOffAltar(p);
		expect(Math.hypot(p.x - ALTAR.x, p.z - ALTAR.z)).toBeCloseTo(ALTAR.r);
		const far = { x: 0, z: 0 };
		keepOffAltar(far);
		expect(far).toEqual({ x: 0, z: 0 });
		const dead = { x: ALTAR.x, z: ALTAR.z };
		keepOffAltar(dead, 0.4);
		expect(Math.hypot(dead.x - ALTAR.x, dead.z - ALTAR.z)).toBeCloseTo(ALTAR.r + 0.4);
	});

	it('bends a step that would run into the altar round it, and leaves every other step alone', () => {
		const out = { x: 0, z: 0 };
		// walking away from it, far from it, or passing well clear
		expect(roundAltar(ALTAR.x + 4, 0, 1, 0, out)).toEqual({ x: 1, z: 0 });
		expect(roundAltar(ALTAR.x + 12, 0, -1, 0, out)).toEqual({ x: -1, z: 0 });
		expect(roundAltar(ALTAR.x - 4, 6, 1, 0, out)).toEqual({ x: 1, z: 0 });
		// the length of the step is kept
		roundAltar(ALTAR.x - 3.2, 0.4, 0.8, 0, out);
		expect(Math.hypot(out.x, out.z)).toBeCloseTo(0.8, 6);
		expect(out.z).toBeGreaterThan(0);
	});

	it('lets a guard whose way to him lies straight through the altar walk round it', () => {
		for (const [fromZ, toZ] of [
			[0, 0],
			[0.3, -0.2],
			[-1.5, 1.2],
			[2, -2]
		]) {
			const p = { x: ALTAR.x - 4.5, z: fromZ };
			const goal = { x: ALTAR.x + 5.5, z: toZ };
			const step = { x: 0, z: 0 };
			let n = 0;
			while (Math.hypot(goal.x - p.x, goal.z - p.z) > 0.3 && n < 600) {
				const d = Math.hypot(goal.x - p.x, goal.z - p.z);
				roundAltar(p.x, p.z, (goal.x - p.x) / d, (goal.z - p.z) / d, step);
				p.x += step.x * 0.05;
				p.z += step.z * 0.05;
				keepOffAltar(p, 0.45);
				expect(Math.hypot(p.x - ALTAR.x, p.z - ALTAR.z)).toBeGreaterThanOrEqual(ALTAR.r + 0.45 - 1e-6);
				n++;
			}
			// ten metres in a straight line is 200 such steps: round the stone is not much more
			expect(n).toBeLessThan(330);
		}
	});

	it('stands the Gukmu on the stone, looking over the field', () => {
		expect(Math.hypot(GUKMU.x - ALTAR.x, GUKMU.z - ALTAR.z)).toBeLessThan(ALTAR.r);
		// a quarter turn looks along +x, into the ground
		expect(Math.sin(GUKMU.yaw)).toBeCloseTo(1);
	});
});

describe('who presses', () => {
	const eight = (): PressFoe[] => Array.from({ length: 8 }, (_, id) => ({ id, dist: 3 + (id % 3), ready: true }));

	it('presses harder rank by rank, and never with more than three', () => {
		const each = RANKS.map((_, i) => pressFor(i));
		expect(each.map((o) => o.max)).toEqual([2, 3, 3]);
		for (let i = 1; i < each.length; i++) expect(each[i].gap).toBeLessThanOrEqual(each[i - 1].gap);
		for (const o of each) {
			expect(o.max).toBeLessThanOrEqual(3);
			expect(o.gap).toBeGreaterThan(0.3);
			const press = makePress(o, stream(3));
			const foes = eight();
			for (let i = 0; i < 2000; i++) {
				press.update(0.016, foes);
				expect(press.count).toBeLessThanOrEqual(o.max);
			}
		}
	});

	it('never lets more than three at him, and fills the three at once', () => {
		const press = makePress(PRESS, stream());
		const foes = eight();
		press.update(0.016, foes);
		expect(press.count).toBe(3);
		for (let i = 0; i < 4000; i++) {
			press.update(0.016, foes);
			expect(press.count).toBeLessThanOrEqual(PRESS.max);
			expect(foes.filter((f) => press.pressing(f.id)).length).toBe(press.count);
		}
	});

	it('gives every one of them a turn', () => {
		const press = makePress(PRESS, stream(3));
		const foes = eight();
		const had = new Set<number>();
		for (let i = 0; i < 3000; i++) {
			press.update(0.02, foes);
			for (const f of foes) if (press.pressing(f.id)) had.add(f.id);
		}
		expect(had.size).toBe(8);
	});

	it('sends the nearest first, and a captain before his men', () => {
		const press = makePress(PRESS, stream());
		const foes: PressFoe[] = [
			{ id: 0, dist: 9, ready: true },
			{ id: 1, dist: 2, ready: true },
			{ id: 2, dist: 8, ready: true },
			{ id: 3, dist: 3, ready: true },
			{ id: 4, dist: 4, ready: true, captain: true },
			{ id: 5, dist: 3.9, ready: true }
		];
		press.update(0.016, foes);
		expect(foes.filter((f) => press.pressing(f.id)).map((f) => f.id)).toEqual([1, 3, 4]);
	});

	it('takes the place of one who is thrown down and gives it to another', () => {
		const press = makePress(PRESS, stream());
		const foes = eight();
		press.update(0.016, foes);
		const first = foes.find((f) => press.pressing(f.id))!;
		first.ready = false;
		press.update(0.016, foes);
		expect(press.pressing(first.id)).toBe(false);
		expect(press.count).toBe(3);
		// back on its feet, it still waits out a rest before it may press again
		first.ready = true;
		const others = foes.filter((f) => f.id !== first.id && press.pressing(f.id));
		for (const o of others) o.ready = false;
		press.update(0.016, foes);
		expect(press.pressing(first.id)).toBe(false);
	});

	it('does not let two begin a blow in the same breath', () => {
		const press = makePress(PRESS, stream());
		const foes = eight();
		press.update(0.016, foes);
		const [a, b] = foes.filter((f) => press.pressing(f.id));
		const waiting = foes.find((f) => !press.pressing(f.id))!;
		expect(press.strike(waiting.id)).toBe(false);
		expect(press.strike(a.id)).toBe(true);
		expect(press.strike(b.id)).toBe(false);
		// its own string of cuts runs on
		expect(press.strike(a.id)).toBe(true);
		press.update(PRESS.gap + 0.01, foes);
		expect(press.quiet).toBeGreaterThan(PRESS.gap);
		expect(press.strike(b.id)).toBe(true);
	});

	it('rests nobody when three or fewer are left', () => {
		const press = makePress(PRESS, stream());
		const foes: PressFoe[] = [
			{ id: 4, dist: 2, ready: true },
			{ id: 9, dist: 5, ready: true }
		];
		for (let i = 0; i < 1500; i++) {
			press.update(0.02, foes);
			expect(press.pressing(4)).toBe(true);
			expect(press.pressing(9)).toBe(true);
		}
	});

	it('forgets the fallen', () => {
		const press = makePress(PRESS, stream());
		const foes = eight();
		press.update(0.016, foes);
		const gone = foes.find((f) => press.pressing(f.id))!;
		const left = foes.filter((f) => f !== gone);
		press.update(0.016, left);
		expect(press.pressing(gone.id)).toBe(false);
		expect(press.count).toBe(3);
		press.reset();
		expect(press.count).toBe(0);
	});
});

describe('those who wait', () => {
	it('stand evenly round him', () => {
		const rand = stream(11);
		for (let n = 1; n <= 6; n++) {
			const angles = Array.from({ length: n }, () => (rand() - 0.5) * TAU);
			const out = ringAngles(angles);
			const sorted = [...out].map((a) => ((a % TAU) + TAU) % TAU).sort((a, b) => a - b);
			for (let i = 0; i < n; i++) {
				const gap = i + 1 < n ? sorted[i + 1] - sorted[i] : sorted[0] + TAU - sorted[i];
				expect(gap).toBeCloseTo(TAU / n, 6);
			}
		}
	});

	it('keep the order they stand in, so no two cross', () => {
		const angles = [2.9, 0.2, -2.0, 1.1];
		const out = ringAngles(angles);
		// going round from the first, the others come in the same order before and after
		const round = (list: number[]) =>
			list
				.map((a, i) => ({ i, a: (((a - list[1]) % TAU) + TAU) % TAU }))
				.sort((p, q) => p.a - q.a)
				.map((p) => p.i);
		expect(round(out)).toEqual(round(angles));
	});

	it('leave a ring that is already even where it is, and walk it round by the lead', () => {
		const even = [0.3, 0.3 + TAU / 3, 0.3 + (2 * TAU) / 3];
		const still = ringAngles(even);
		const led = ringAngles(even, 0.25);
		for (let i = 0; i < 3; i++) {
			expect(wrap(still[i] - even[i])).toBeCloseTo(0, 6);
			expect(wrap(led[i] - even[i])).toBeCloseTo(0.25, 6);
		}
		expect(ringAngles([])).toEqual([]);
	});

	it('stand in two rings', () => {
		expect(ringRadius(0)).not.toBe(ringRadius(1));
		expect(ringRadius(0)).toBe(ringRadius(2));
		// outside his reach and the reach of the ring of blades' edge is not required, but outside a sword's
		expect(ringRadius(0)).toBeGreaterThan(3);
	});
});

describe('whom a cut goes to', () => {
	const me = { x: 0, z: 0, yaw: 0 };
	const ahead = { x: 0, z: 3 };
	const right = { x: 2, z: 0 };
	const behind = { x: 0, z: -1.5 };

	it('is the one he faces when the stick is at rest', () => {
		expect(chooseTarget(me, 0, 0, [ahead, right, behind])).toBe(0);
	});

	it('is the one the stick points at', () => {
		expect(chooseTarget(me, 1, 0, [ahead, right, behind])).toBe(1);
		expect(chooseTarget(me, 0, -1, [ahead, right, behind])).toBe(2);
	});

	it('is nobody when none is near, or the only one is far behind the aim', () => {
		expect(chooseTarget(me, 0, 0, [{ x: 0, z: 7 }])).toBe(-1);
		expect(chooseTarget(me, 0, 1, [{ x: 0, z: -4 }])).toBe(-1);
		expect(chooseTarget(me, 0, 0, [])).toBe(-1);
	});

	it('stays on the one it had unless another is clearly better', () => {
		const pair = [
			{ x: 0.5, z: 3 },
			{ x: -0.5, z: 3 }
		];
		expect(chooseTarget(me, 0, 0, pair, 0)).toBe(0);
		expect(chooseTarget(me, 0, 0, pair, 1)).toBe(1);
		// much nearer and dead ahead: it changes
		expect(chooseTarget(me, 0, 0, [{ x: 1.5, z: 4 }, { x: 0, z: 1.2 }], 0)).toBe(1);
	});
});

describe('the blow he will not strike', () => {
	it('reaches as the fighter kit reaches: inside the weapon and inside the arc', () => {
		expect(wouldReach(0, 0, 0, 1.25, 1.05, 0, 1.5)).toBe(true);
		expect(wouldReach(0, 0, 0, 1.25, 1.05, 0, 1.6)).toBe(false);
		expect(wouldReach(0, 0, 0, 1.25, 1.05, 1.2, 0)).toBe(false);
		// body to body, the arc does not matter
		expect(wouldReach(0, 0, 0, 1.25, 1.05, 0, -0.3)).toBe(true);
	});

	it('would reach the Gukmu from the edge of her stone, and not from two paces off', () => {
		const edge = ALTAR.x + ALTAR.r + 0.5;
		expect(wouldReach(edge, 0, -Math.PI / 2, 1.25, 1.05, GUKMU.x, GUKMU.z)).toBe(true);
		expect(wouldReach(edge + 1.6, 0, -Math.PI / 2, 1.25, 1.05, GUKMU.x, GUKMU.z)).toBe(false);
		// with his back to her, a cut goes the other way
		expect(wouldReach(edge, 0, Math.PI / 2, 1.25, 1.05, GUKMU.x, GUKMU.z)).toBe(false);
	});
});

describe('the meter', () => {
	it('fills with blows landed and is spent whole', () => {
		const m = makeMeter();
		expect(m.spend()).toBe(false);
		let cuts = 0;
		while (!m.full) {
			m.gain('cut');
			cuts++;
		}
		expect(cuts).toBe(Math.ceil(100 / GAIN.cut));
		expect(m.value).toBe(100);
		m.gain('heavy');
		expect(m.value).toBe(100);
		expect(m.spend()).toBe(true);
		expect(m.value).toBe(0);
		expect(m.full).toBe(false);
	});

	it('lights one pip for each fifth', () => {
		const m = makeMeter(100);
		expect(m.pips).toBe(0);
		for (let i = 0; i < 4; i++) m.gain('cut');
		// 24 of 100
		expect(m.pips).toBe(1);
		for (let i = 0; i < 3; i++) m.gain('cut');
		// 42
		expect(m.pips).toBe(2);
		while (!m.full) m.gain('heavy');
		expect(m.pips).toBe(5);
		m.reset();
		expect(m.pips).toBe(0);
	});

	it('pays more for the harder blows', () => {
		expect(GAIN.third).toBeGreaterThan(GAIN.cut);
		expect(GAIN.heavy).toBeGreaterThan(GAIN.third);
		expect(GAIN.blocked).toBeLessThan(GAIN.cut);
	});
});

describe('the Five Crows', () => {
	it('leave together a fifth of a turn apart, sweep a fifth each and come home', () => {
		const yaw = 0.7;
		for (let i = 0; i < 5; i++) {
			const start = crowAt(i, 0, yaw);
			expect(start.k).toBe(0);
			expect(wrap(start.angle - (yaw + i * FIFTH))).toBeCloseTo(0);

			const out = crowAt(i, FIVE.wind + FIVE.out, yaw);
			expect(out.k).toBeCloseTo(1);
			expect(out.swept).toBeCloseTo(0);

			const swept = crowAt(i, FIVE.wind + FIVE.out + FIVE.sweep, yaw);
			expect(swept.k).toBeCloseTo(1);
			expect(swept.swept).toBeCloseTo(1);
			expect(wrap(swept.angle - (yaw + (i + 1) * FIFTH))).toBeCloseTo(0);

			const home = crowAt(i, FIVE_TOTAL, yaw);
			expect(home.k).toBeCloseTo(0);
		}
	});

	it('cut the whole ring between them: every bearing has one blade and one moment', () => {
		const yaw = -1.3;
		const rand = stream(5);
		for (let n = 0; n < 200; n++) {
			const bearing = (rand() - 0.5) * TAU * 3;
			const { blade, at } = crowFor(bearing, yaw);
			expect(blade).toBeGreaterThanOrEqual(0);
			expect(blade).toBeLessThanOrEqual(4);
			expect(at).toBeGreaterThanOrEqual(0);
			expect(at).toBeLessThan(1);
			// that blade, at that moment, is on that bearing
			const t = crowStrikeTime(bearing, yaw);
			const c = crowAt(blade, t, yaw);
			expect(c.k).toBeCloseTo(1);
			expect(wrap(c.angle - bearing)).toBeCloseTo(0, 5);
			expect(t).toBeGreaterThanOrEqual(FIVE.wind + FIVE.out);
			expect(t).toBeLessThanOrEqual(FIVE.wind + FIVE.out + FIVE.sweep);
		}
	});

	it('strike everyone inside the ring and nobody past it', () => {
		const whole = [1, 1, 1, 1, 1];
		expect(crowReaches(FIVE.radius - 0.1, 2.2, 0, whole)).toBe(true);
		expect(crowReaches(0.3, -1, 0, whole)).toBe(true);
		expect(crowReaches(FIVE.radius + 0.1, 2.2, 0, whole)).toBe(false);
	});

	it('stop the one blade that would pass the Gukmu, short of her, and leave the other four', () => {
		const yaw = 0.4;
		const bearing = yaw + 2.6 * FIFTH;
		const limits = [0, 1, 2, 3, 4].map((i) => crowLimit(i, yaw, bearing));
		expect(limits[0]).toBe(1);
		expect(limits[1]).toBe(1);
		expect(limits[3]).toBe(1);
		expect(limits[4]).toBe(1);
		expect(limits[2]).toBeGreaterThan(0);
		expect(limits[2]).toBeLessThan(0.6);
		// the stopped blade hangs short of her
		const hung = crowAt(2, FIVE_TOTAL - FIVE.home, yaw, limits[2]);
		expect(wrap(bearing - hung.angle)).toBeGreaterThan(0.25);
		// whoever stands before the place it stopped is struck; whoever stands past it is spared
		expect(crowReaches(3, yaw + 2.1 * FIFTH, yaw, limits)).toBe(true);
		expect(crowReaches(3, yaw + 2.9 * FIFTH, yaw, limits)).toBe(false);
		expect(crowReaches(3, yaw + 3.5 * FIFTH, yaw, limits)).toBe(true);
	});

	it('are turned so that she stands in the middle of one blade\'s fifth, by a tenth of a turn at most', () => {
		const rand = stream(31);
		for (let n = 0; n < 200; n++) {
			const yaw = (rand() - 0.5) * TAU;
			const bearing = (rand() - 0.5) * TAU;
			const thrown = crowYaw(yaw, bearing);
			expect(Math.abs(wrap(thrown - yaw))).toBeLessThanOrEqual(FIFTH / 2 + 1e-9);
			expect(crowFor(bearing, thrown).at).toBeCloseTo(0.5, 6);
		}
	});

	it('never reach her, wherever he stands and whichever way he faces', () => {
		const rand = stream(23);
		for (let n = 0; n < 300; n++) {
			const bearing = (rand() - 0.5) * TAU;
			const yaw = crowYaw((rand() - 0.5) * TAU, bearing);
			const limits = [0, 1, 2, 3, 4].map((i) => crowLimit(i, yaw, bearing));
			expect(limits.filter((l) => l < 1).length).toBe(1);
			expect(crowReaches(1 + rand() * 3, bearing, yaw, limits)).toBe(false);
			// no blade is ever on her bearing or within a hand of it, going out, sweeping or coming home
			for (let i = 0; i < 5; i++) {
				for (let s = 0; s <= 20; s++) {
					const c = crowAt(i, (s / 20) * FIVE_TOTAL, yaw, limits[i]);
					expect(Math.abs(wrap(c.angle - bearing))).toBeGreaterThan(0.29);
				}
			}
		}
	});

	it('stop the blade before hers too when she stands at the very start of a fifth', () => {
		const yaw = 0;
		const bearing = 3 * FIFTH + 0.05;
		expect(crowLimit(3, yaw, bearing)).toBe(0);
		const before = crowLimit(2, yaw, bearing);
		expect(before).toBeLessThan(1);
		expect(before).toBeGreaterThan(0.7);
		expect(crowLimit(1, yaw, bearing)).toBe(1);
	});
});
