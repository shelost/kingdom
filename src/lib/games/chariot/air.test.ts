import { describe, expect, it } from 'vitest';
import { BOLT, CLOCK_CAP, FLY, LIGHT, clearDid, committed, fire, fly, makeAir, makeStick, pilot, setDown, step, tend, tilt, turnTo, type Air, type Sky, type Stick } from './air';
import {
	BEAT,
	BRIDGES,
	CEIL,
	CENTRE,
	CLOUD,
	COURSE,
	EDGE,
	ISLES,
	OVER,
	PLACES,
	START_TIME,
	STORMS,
	UNDER,
	aimAt,
	bridgeBetween,
	bridgeHit,
	crossing,
	deckPoint,
	deckY,
	roughGround,
	roughSolid,
	stormAt,
	stormBeat,
	through,
	type Hoop
} from './sky';

const DT = 1 / 60;
/** Open sky, with nothing under it. */
const open: Sky = { ground: () => 0 };
/** The isles as plain shapes, with each court as one block. */
const rough: Sky = { ground: roughSolid };
/** High over the middle of the sky, clear of every deck. */
const HIGH = { x: -300, y: 520, z: -60, yaw: 0 };

const at = (over: Partial<Stick> = {}): Stick => ({ ...makeStick(), ...over });

/** Fly for some seconds with one hand on the reins; `each` sees every step. */
function run(a: Air, s: Stick, seconds: number, sky: Sky = open, each?: (a: Air) => void): void {
	for (let i = 0, n = Math.round(seconds / DT); i < n; i++) {
		fly(a, s, DT, sky);
		each?.(a);
	}
}

/** The radius of the circle a settled turn draws. */
function circle(s: Stick): number {
	const a = makeAir(HIGH);
	run(a, s, 3);
	let lo = Infinity;
	let hi = -Infinity;
	run(a, { ...s, boost: false }, 0);
	const yaw0 = a.yaw;
	for (let i = 0; i < 4000 && Math.abs(a.yaw - yaw0) < Math.PI * 2; i++) {
		a.boost = 1;
		fly(a, s, DT, open);
		lo = Math.min(lo, a.x);
		hi = Math.max(hi, a.x);
	}
	return (hi - lo) / 2;
}

describe('flight', () => {
	it('holds a level line with the reins slack', () => {
		const a = makeAir(HIGH);
		run(a, at(), 6);
		expect(Math.abs(a.y - HIGH.y)).toBeLessThan(0.5);
		expect(Math.abs(a.pitch)).toBeLessThan(0.01);
		expect(Math.abs(a.bank)).toBeLessThan(0.01);
		expect(a.speed).toBeCloseTo(FLY.cruise, 0);
		// it always moves forward: +z at a heading of 0
		expect(a.z - HIGH.z).toBeGreaterThan(FLY.cruise * 5.5);
		expect(Math.abs(a.x - HIGH.x)).toBeLessThan(0.5);
	});

	it('leans into a turn to the stick’s side, and levels itself when let go', () => {
		const a = makeAir(HIGH);
		run(a, at({ x: 1 }), 3);
		expect(a.bank).toBeGreaterThan(FLY.bank * 0.97);
		expect(a.bank).toBeLessThan(FLY.bank * 1.03);
		expect(a.turn).toBeCloseTo(FLY.turn, 1);
		// the right hand is -x when the heading is +z
		expect(a.yaw).toBeLessThan(0);
		expect(a.x).toBeLessThan(HIGH.x);
		run(a, at(), 2.5);
		expect(Math.abs(a.bank)).toBeLessThan(0.02);
		expect(Math.abs(a.turn)).toBeLessThan(0.02);
		const left = makeAir(HIGH);
		run(left, at({ x: -1 }), 3);
		expect(left.yaw).toBeGreaterThan(0);
		expect(left.x).toBeGreaterThan(HIGH.x);
	});

	it('has weight: the lean takes a moment to come, and does not swing past', () => {
		const a = makeAir(HIGH);
		fly(a, at({ x: 1 }), DT, open);
		expect(a.bank).toBeLessThan(FLY.bank * 0.05);
		let t90 = 0;
		let most = 0;
		for (let t = DT; t < 3; t += DT) {
			fly(a, at({ x: 1 }), DT, open);
			if (!t90 && a.bank > FLY.bank * 0.9) t90 = t;
			most = Math.max(most, a.bank);
		}
		expect(t90).toBeGreaterThan(0.2);
		expect(t90).toBeLessThan(0.8);
		expect(most).toBeLessThan(FLY.bank * 1.06);
	});

	it('keeps to its turning limits: tighter reined in, wider at a gallop', () => {
		const a = makeAir(HIGH);
		let most = 0;
		for (const s of [at({ x: 1 }), at({ x: -1, brake: true }), at({ x: 1, boost: true }), at({ x: -1, y: 1 })]) run(a, s, 4, open, () => (most = Math.max(most, Math.abs(a.turn))));
		expect(most).toBeLessThan(FLY.turn * FLY.tight * 1.03);

		const cruise = circle(at({ x: 1 }));
		expect(cruise).toBeGreaterThan((FLY.cruise / FLY.turn) * 0.9);
		expect(cruise).toBeLessThan((FLY.cruise / FLY.turn) * 1.1);
		expect(circle(at({ x: 1, brake: true }))).toBeLessThan(cruise * 0.4);
		expect(circle(at({ x: 1, boost: true }))).toBeGreaterThan(cruise * 2);
	});

	it('keeps to its climbing limits, and a climb costs pace where a dive gives it', () => {
		const up = makeAir(HIGH);
		let steepest = 0;
		let fastest = 0;
		let before = up.y;
		run(up, at({ y: 1 }), 3, open, (a) => {
			steepest = Math.max(steepest, a.pitch);
			fastest = Math.max(fastest, (a.y - before) / DT);
			before = a.y;
		});
		expect(steepest).toBeLessThan(FLY.up * 1.04);
		expect(up.pitch).toBeCloseTo(FLY.up, 1);
		expect(fastest).toBeLessThan(FLY.cruise * Math.sin(FLY.up * 1.04));
		expect(up.speed).toBeLessThan(FLY.cruise - 5);

		const down = makeAir(HIGH);
		let lowest = 0;
		run(down, at({ y: -1 }), 3, open, (a) => (lowest = Math.min(lowest, a.pitch)));
		expect(lowest).toBeGreaterThanOrEqual(-FLY.down);
		expect(down.pitch).toBeCloseTo(-FLY.down, 1);
		expect(down.speed).toBeGreaterThan(FLY.cruise + 5);

		// let go, and the nose comes back to the level
		run(up, at(), 2.5);
		expect(Math.abs(up.pitch)).toBeLessThan(0.02);
	});

	it('will not climb out of the sky, nor sink into the cloud', () => {
		const up = makeAir(HIGH);
		let top = 0;
		run(up, at({ y: 1 }), 40, open, (a) => (top = Math.max(top, a.y)));
		expect(top).toBeLessThanOrEqual(CEIL);
		expect(top).toBeGreaterThan(CEIL - 60);

		const down = makeAir(HIGH);
		let low = Infinity;
		run(down, at({ y: -1 }), 30, open, (a) => (low = Math.min(low, a.y)));
		expect(low).toBeGreaterThanOrEqual(CLOUD + FLY.floor);
		expect(down.y).toBeLessThan(CLOUD + 30);
	});

	it('is turned gently back at the edge of the sky, and never trapped there', () => {
		for (const boost of [false, true]) {
			const a = makeAir({ x: CENTRE.x + EDGE - 200, y: 500, z: CENTRE.z, yaw: Math.PI / 2 });
			let far = 0;
			let turned = false;
			run(a, at({ boost }), 150, open, () => {
				far = Math.max(far, Math.hypot(a.x - CENTRE.x, a.z - CENTRE.z));
				turned ||= a.did.turned;
			});
			expect(turned).toBe(true);
			expect(far).toBeGreaterThan(EDGE);
			expect(far).toBeLessThan(EDGE + 520);
		}
		// held hard away from home, it still comes back
		const a = makeAir({ x: CENTRE.x, y: 500, z: CENTRE.z + EDGE - 100, yaw: 0 });
		let far = 0;
		run(a, at({ x: 1, boost: true }), 60, open, () => (far = Math.max(far, Math.hypot(a.x - CENTRE.x, a.z - CENTRE.z))));
		expect(far).toBeLessThan(EDGE + 700);
	});

	it('gallops on a meter that empties and refills, and slows for the brake', () => {
		const a = makeAir(HIGH);
		run(a, at({ boost: true }), 2);
		expect(a.boosting).toBe(true);
		expect(a.speed).toBeGreaterThan(FLY.fast - 4);
		run(a, at({ boost: true }), FLY.boostFor - 2 + 0.1);
		expect(a.boost).toBe(0);
		expect(a.boosting).toBe(false);
		run(a, at({ boost: true }), 4);
		expect(a.speed).toBeLessThan(FLY.cruise + 3);
		// let go, and after a pause it fills
		run(a, at(), FLY.boostRest + FLY.boostFill + 0.2);
		expect(a.boost).toBe(1);
		run(a, at({ brake: true }), 3);
		expect(a.speed).toBeLessThan(FLY.slow + 2);
		// the brake holds the team in even when the gallop is asked for
		run(a, at({ brake: true, boost: true }), 1);
		expect(a.boosting).toBe(false);
	});

	it('rolls once round with a step to the side, and cannot roll again at once', () => {
		const a = makeAir(HIGH);
		run(a, at(), 1);
		const x0 = a.x;
		fly(a, at({ roll: true, x: 0 }), DT, open);
		expect(a.roll).toBeGreaterThan(0);
		expect(a.shield).toBe(true);
		expect(a.did.rolled).toBe(true);
		let widest = 0;
		let t = DT;
		while (a.roll > 0 && t < 2) {
			fly(a, at(), DT, open);
			widest = Math.max(widest, Math.abs(tilt(a)));
			t += DT;
		}
		expect(t).toBeGreaterThan(FLY.rollFor - 0.05);
		expect(t).toBeLessThan(FLY.rollFor + 0.05);
		expect(widest).toBeGreaterThan(Math.PI * 1.9);
		expect(a.shield).toBe(false);
		// level, with the heading at 0, a roll to the right steps toward -x
		expect(x0 - a.x).toBeGreaterThan(9);
		expect(x0 - a.x).toBeLessThan(15);
		fly(a, at({ roll: true }), DT, open);
		expect(a.roll).toBe(0);
		run(a, at(), FLY.rollRest);
		fly(a, at({ roll: true, x: -1 }), DT, open);
		expect(a.roll).toBeGreaterThan(0);
		expect(a.rollDir).toBe(-1);
	});
});

describe('rock, roof and deck', () => {
	it('flies low over an isle with the reins slack and touches nothing', () => {
		for (const id of ['star', 'haemosu', 'high', 'tower'] as const) {
			const isle = ISLES[id];
			const a = makeAir({ x: isle.x - isle.r - 120, y: isle.top + 12, z: isle.court.z + 6, yaw: Math.PI / 2 });
			let least = Infinity;
			run(a, at(), (isle.r * 2 + 240) / FLY.cruise, rough, () => {
				least = Math.min(least, a.y - roughSolid(a.x, a.z));
			});
			expect(a.x).toBeGreaterThan(isle.x + isle.r);
			// at most a lip is ridden over; nothing is struck, and no light is lost
			expect(least).toBeGreaterThan(FLY.body - 1.4);
			expect(a.did.walled).toBe(false);
			expect(a.did.scraped).toBe(0);
			expect(a.light).toBe(LIGHT.full);
		}
	});

	it('slides along a cliff it is flown into, loses a little light, and is never trapped', () => {
		for (const stick of [at(), at({ y: -1 }), at({ y: -1, boost: true }), at({ x: 0.4, y: -1 })]) {
			for (const id of ['star', 'ibiga', 'high'] as const) {
				const isle = ISLES[id];
				const a = makeAir({ x: isle.x - isle.r - 60, y: 200, z: isle.z + 20, yaw: Math.PI / 2 });
				let deepest = 0;
				let stuck = 0;
				let longest = 0;
				run(a, stick, 25, rough, () => {
					const sink = roughSolid(a.x, a.z) + FLY.body - a.y;
					deepest = Math.max(deepest, sink);
					stuck = a.did.walled ? stuck + DT : 0;
					longest = Math.max(longest, stuck);
					a.did.walled = false;
				});
				// it may rub the rock, but it is never inside it for long, and it gets away
				expect(longest).toBeLessThan(4);
				expect(Math.hypot(a.x - (isle.x - isle.r - 60), a.z - isle.z - 20)).toBeGreaterThan(150);
				expect(a.light).toBeGreaterThanOrEqual(LIGHT.least);
				expect(deepest).toBeLessThan(40);
			}
		}
	});

	it('costs light to hit a wall, and the light comes back outside the round', () => {
		// low and close at the wall of Little Star's court, too late to climb it
		const court = ISLES.star.court;
		const a = makeAir({ x: court.x - court.hw - 22, y: ISLES.star.top + 10, z: court.z + 20, yaw: Math.PI / 2 });
		let lost = 0;
		let least = LIGHT.full;
		for (let i = 0; i < 240; i++) {
			const px = a.x;
			const py = a.y;
			const pz = a.z;
			fly(a, at({ y: -1 }), DT, rough);
			tend(a, DT, px, py, pz, rough);
			lost += a.did.scraped;
			a.did.scraped = 0;
			least = Math.min(least, a.light);
		}
		expect(lost).toBeGreaterThanOrEqual(LIGHT.wall);
		expect(least).toBeLessThanOrEqual(LIGHT.full - LIGHT.wall);
		setDown(a, HIGH);
		for (let i = 0; i < 60 * 14; i++) step(a, at(), DT, open);
		expect(a.light).toBe(LIGHT.full);
	});

	it('goes over a deck from above and under it from below', () => {
		const b = bridgeBetween('star', 'haemosu');
		for (const lift of [3, 1, -1, -3, -8, 9]) {
			const mid = deckPoint(b, 0.5, -90);
			// across the deck at its middle, level
			const a = makeAir({ x: mid.x, y: deckY(b, 0.5) + lift, z: mid.z, yaw: Math.atan2(-b.uz, b.ux) });
			let touched = false;
			run(a, at(), 3.2, open, () => {
				if (bridgeHit(a.x, a.y, a.z, FLY.body - 0.8)) touched = true;
			});
			const end = deckPoint(b, 0.5, 0);
			expect(Math.hypot(a.x - mid.x, a.z - mid.z)).toBeGreaterThan(150);
			if (lift > 0) expect(a.y).toBeGreaterThan(end.y);
			else expect(a.y).toBeLessThan(end.y);
			if (Math.abs(lift) > 7.5) expect(touched).toBe(false);
		}
	});

	it('flies the length of a deck from under it without being held', () => {
		const b = bridgeBetween('samsin', 'ibiga');
		const from = deckPoint(b, 0.1);
		const a = makeAir({ x: from.x, y: from.y - 9, z: from.z, yaw: Math.atan2(b.ux, b.uz) });
		run(a, at({ y: 0.5 }), (b.len * 0.8) / FLY.cruise, open);
		expect(Math.hypot(a.x - from.x, a.z - from.z)).toBeGreaterThan(b.len * 0.6);
	});
});

describe('rings of light', () => {
	const h: Hoop = { x: 100, y: 300, z: -50, nx: 0, nz: 1, r: 20 };

	it('counts a pass through the ring either way', () => {
		expect(through(h, 100, 300, -60, 100, 300, -40)).toBe(true);
		expect(through(h, 100, 300, -40, 100, 300, -60)).toBe(true);
		expect(through(h, 112, 312, -51, 113, 313, -49)).toBe(true);
	});

	it('does not count a pass beside it, short of it, or along its plane', () => {
		expect(through(h, 121, 300, -60, 121, 300, -40)).toBe(false);
		expect(through(h, 100, 321, -60, 100, 321, -40)).toBe(false);
		expect(through(h, 116, 316, -60, 116, 316, -40)).toBe(false);
		expect(through(h, 100, 300, -80, 100, 300, -60)).toBe(false);
		expect(through(h, 90, 300, -50, 110, 300, -50)).toBe(false);
	});

	it('widens by its pad, and says how wide a pass was', () => {
		expect(through(h, 122, 300, -60, 122, 300, -40, 3)).toBe(true);
		expect(crossing(h, 106, 308, -60, 106, 308, -40)).toBeCloseTo(10, 5);
		expect(crossing(h, 100, 300, -80, 100, 300, -60)).toBe(-1);
	});

	it('tells where the nose is pointing on the ring’s plane', () => {
		const out = { d: 0, off: 0, x: 0, y: 0, z: 0 };
		expect(aimAt(h, 100, 300, -150, 0, 0, 1, out)).not.toBeNull();
		expect(out.d).toBeCloseTo(100, 5);
		expect(out.off).toBeCloseTo(0, 5);
		aimAt(h, 100, 300, -150, 0.1, 0, Math.sqrt(0.99), out);
		expect(out.off).toBeGreaterThan(9);
		expect(aimAt(h, 100, 300, -150, 0, 0, -1, out)).toBeNull();
		expect(aimAt(h, 100, 300, -150, 1, 0, 0, out)).toBeNull();
	});
});

describe('the sky as laid out', () => {
	it('joins the isles with ten decks that land on rock', () => {
		expect(BRIDGES).toHaveLength(10);
		for (const b of BRIDGES) {
			for (const t of [0, 1]) {
				const p = deckPoint(b, t);
				expect(roughGround(p.x, p.z)).toBeGreaterThan(p.y - 4);
			}
			const mid = deckPoint(b, 0.5);
			expect(roughGround(mid.x, mid.z)).toBeLessThan(CLOUD);
			expect(mid.y).toBeGreaterThan(CLOUD + 60);
		}
	});

	it('hangs every ring of the round in clear air', () => {
		const rings = COURSE.rings;
		expect(rings.length).toBeGreaterThanOrEqual(16);
		expect(rings[rings.length - 1]).toBe(rings[0]);
		rings.forEach((r, i) => {
			// the rim clears rock and roof
			for (const side of [-1, 0, 1]) {
				const x = r.x - r.nz * r.r * side;
				const z = r.z + r.nx * r.r * side;
				expect(roughSolid(x, z), `ring ${i}`).toBeLessThan(r.y - r.r * (side === 0 ? 1 : 0.5) + 0.01);
			}
			expect(r.y - r.r, `ring ${i}`).toBeGreaterThan(CLOUD + FLY.floor + FLY.body);
			expect(r.y + r.r).toBeLessThan(CEIL - 100);
			// and no deck cuts through it
			for (let k = -1; k <= 1; k += 0.25) {
				for (let v = -1; v <= 1; v += 0.25) {
					if (k * k + v * v > 1) continue;
					expect(bridgeHit(r.x - r.nz * r.r * k, r.y + r.r * v, r.z + r.nx * r.r * k, 1), `ring ${i}`).toBeNull();
				}
			}
		});
	});

	it('strings the rings a fair flight apart, with turns the car can make', () => {
		const rings = COURSE.rings;
		for (let i = 1; i < rings.length; i++) {
			const p = rings[i - 1];
			const r = rings[i];
			const leg = Math.hypot(r.x - p.x, r.y - p.y, r.z - p.z);
			expect(leg, `leg ${i}`).toBeGreaterThan(120);
			expect(leg, `leg ${i}`).toBeLessThan(280);
			// no leg is steeper than the car climbs or dives
			const slope = Math.atan2(r.y - p.y, Math.hypot(r.x - p.x, r.z - p.z));
			expect(slope, `leg ${i}`).toBeLessThan(FLY.up * 0.6);
			expect(slope, `leg ${i}`).toBeGreaterThan(-FLY.down * 0.6);
			// the time a ring gives covers its leg at an easy pace
			expect(COURSE.bonus[i], `leg ${i}`).toBeGreaterThanOrEqual(leg / FLY.cruise);
			if (i < rings.length - 1) {
				const n = rings[i + 1];
				const turn = Math.abs(turnTo(Math.atan2(r.x - p.x, r.z - p.z), Math.atan2(n.x - r.x, n.z - r.z)));
				expect(turn, `turn at ${i}`).toBeLessThan(1.25);
			}
		}
		expect(COURSE.bonus[0]).toBe(START_TIME);
	});

	it('takes the round under two decks and over two', () => {
		const deckAt = (r: Hoop): number => {
			for (const b of BRIDGES) {
				const along = (r.x - b.ax) * b.ux + (r.z - b.az) * b.uz;
				const side = Math.abs((r.x - b.ax) * b.uz - (r.z - b.az) * b.ux);
				if (along > 0 && along < b.len && side < 3) return deckY(b, along / b.len);
			}
			return NaN;
		};
		for (const i of UNDER) expect(COURSE.rings[i].y + COURSE.rings[i].r, `ring ${i}`).toBeLessThan(deckAt(COURSE.rings[i]) - 4);
		for (const i of OVER) expect(COURSE.rings[i].y - COURSE.rings[i].r, `ring ${i}`).toBeGreaterThan(deckAt(COURSE.rings[i]) + 4);
	});

	it('sets a ring of light over every place but home, in clear air, and a clear place to arrive', () => {
		expect(PLACES.filter((p) => !p.hoop).map((p) => p.id)).toEqual(['gate']);
		expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
		for (const p of PLACES) {
			expect(p.name.en && p.name.ko && p.note.en && p.note.ko, p.id).toBeTruthy();
			const land = p.arrive;
			expect(roughSolid(land.x, land.z), p.id).toBeLessThan(land.y - 12);
			expect(bridgeHit(land.x, land.y, land.z, 8), p.id).toBeNull();
			const h = p.hoop;
			if (!h) continue;
			// a ring may stand on the ground like an arch, but the way through its middle is clear
			for (const side of [-1, 0, 1]) expect(roughSolid(h.x - h.nz * h.r * side, h.z + h.nx * h.r * side), p.id).toBeLessThan(h.y - h.r * (side === 0 ? 0.8 : 0.5));
			for (let k = -1; k <= 1; k += 0.25) expect(bridgeHit(h.x - h.nz * h.r * k, h.y, h.z + h.nx * h.r * k, 1), p.id).toBeNull();
			// a jump sets the car down flying at the ring
			const out = { d: 0, off: 0, x: 0, y: 0, z: 0 };
			expect(aimAt(h, land.x, land.y, land.z, Math.sin(land.yaw), 0, Math.cos(land.yaw), out), p.id).not.toBeNull();
			expect(out.off, p.id).toBeLessThan(h.r);
		}
	});

	it('keeps the thunderheads off the gate and off every place, and strikes on a beat', () => {
		const p = { x: 0, y: 0, z: 0 };
		const gate = COURSE.rings[0];
		for (const s of STORMS) {
			for (let t = 0; t < s.period; t += 0.25) {
				stormAt(s, t, p);
				expect(Math.hypot(p.x - gate.x, p.y - gate.y, p.z - gate.z)).toBeGreaterThan(s.reach + 120);
				for (const pl of PLACES) if (pl.hoop) expect(Math.hypot(p.x - pl.hoop.x, p.y - pl.hoop.y, p.z - pl.hoop.z), pl.id).toBeGreaterThan(s.reach + pl.hoop.r);
				expect(p.y - s.reach).toBeGreaterThan(CLOUD);
			}
			// one strike a beat, and the charge shows before it
			const b = { charge: 0, strike: false, id: 0 };
			let strikes = 0;
			let was = false;
			let warned = 0;
			for (let t = 0; t < BEAT * 10; t += 1 / 120) {
				stormBeat(s, t, b);
				if (b.strike && !was) {
					strikes++;
					if (t > 1) expect(warned).toBeGreaterThan(0.9);
				}
				warned = b.strike ? 0 : Math.max(warned, b.charge);
				was = b.strike;
			}
			expect(strikes).toBeGreaterThanOrEqual(10);
			expect(strikes).toBeLessThanOrEqual(11);
		}
	});
});

/** Carry the car straight through a hoop along its way, tending the rules as it goes. */
function pass(a: Air, h: Hoop, sky: Sky = open): void {
	const from = { x: h.x - h.nx * 30, y: h.y, z: h.z - h.nz * 30 };
	a.x = from.x;
	a.y = from.y;
	a.z = from.z;
	for (let i = 0; i < 12; i++) {
		const px = a.x;
		const py = a.y;
		const pz = a.z;
		a.x += h.nx * 5;
		a.z += h.nz * 5;
		tend(a, DT, px, py, pz, sky);
	}
}

describe('the Sun’s Round', () => {
	it('begins at the gold ring and puts the first time on the clock', () => {
		const a = makeAir(HIGH);
		expect(a.on).toBe(false);
		pass(a, COURSE.rings[0]);
		expect(a.on).toBe(true);
		expect(a.did.began).toBe(true);
		expect(a.next).toBe(1);
		expect(a.time).toBeGreaterThan(START_TIME - 1);
		expect(a.time).toBeLessThanOrEqual(START_TIME);
	});

	it('takes the rings only in their order, and each adds its seconds up to the cap', () => {
		const a = makeAir(HIGH);
		pass(a, COURSE.rings[0]);
		pass(a, COURSE.rings[2]);
		expect(a.next).toBe(1);
		const had = a.time;
		clearDid(a.did);
		pass(a, COURSE.rings[1]);
		expect(a.next).toBe(2);
		expect(a.did.ring).toBe(1);
		expect(a.did.gave).toBe(COURSE.bonus[1]);
		expect(a.time).toBeGreaterThan(had + COURSE.bonus[1] - 0.5);
		for (let i = 2; i < 9; i++) pass(a, COURSE.rings[i]);
		expect(a.time).toBeLessThanOrEqual(CLOCK_CAP);
	});

	it('says when the next ring was passed wide', () => {
		const a = makeAir(HIGH);
		pass(a, COURSE.rings[0]);
		clearDid(a.did);
		const r = COURSE.rings[1];
		pass(a, { ...r, y: r.y + r.r * 2 });
		expect(a.next).toBe(1);
		expect(a.did.missed).toBe(true);
	});

	it('is won by flying every ring and coming home through the gold one', () => {
		const a = makeAir(HIGH);
		for (const r of COURSE.rings) pass(a, r);
		expect(a.result).toBe('won');
		expect(a.on).toBe(false);
		// and once it is over, the gold ring does not begin another
		pass(a, COURSE.rings[0]);
		expect(a.on).toBe(false);
	});

	it('is lost when the time is gone, once a ring of it has been taken', () => {
		const a = makeAir(HIGH);
		pass(a, COURSE.rings[0]);
		pass(a, COURSE.rings[1]);
		expect(committed(a)).toBe(true);
		const had = a.time;
		// a hand that only circles
		setDown(a, HIGH);
		let t = 0;
		while (a.result === '' && t < 120) {
			step(a, at({ x: 1 }), DT, open);
			t += DT;
		}
		expect(a.result).toBe('late');
		expect(a.on).toBe(false);
		expect(t).toBeGreaterThan(had - 1);
		expect(t).toBeLessThan(had + 1);
	});

	it('lapses without a loss when the gold ring was passed and no ring taken', () => {
		const a = makeAir(HIGH);
		pass(a, COURSE.rings[0]);
		expect(a.on).toBe(true);
		expect(committed(a)).toBe(false);
		setDown(a, HIGH);
		let t = 0;
		let lapsed = false;
		while (a.on && t < 120) {
			clearDid(a.did);
			step(a, at({ x: 1 }), DT, open);
			lapsed = lapsed || a.did.lapsed;
			t += DT;
		}
		expect(lapsed).toBe(true);
		expect(a.result).toBe('');
		expect(a.next).toBe(0);
		expect(t).toBeGreaterThan(START_TIME - 1);
		expect(t).toBeLessThan(START_TIME + 1);
		// and the gold ring begins it again
		pass(a, COURSE.rings[0]);
		expect(a.on).toBe(true);
		expect(a.next).toBe(1);
	});

	it('is lost when the light is gone, but outside the round the light never goes out', () => {
		const p = { x: 0, y: 0, z: 0 };
		const sit = (a: Air, seconds: number): void => {
			for (let t = 0; t < seconds && a.result === ''; t += DT) {
				stormAt(STORMS[0], a.clock + DT, p);
				a.x = p.x + STORMS[0].r + 6;
				a.y = p.y;
				a.z = p.z;
				a.time = 30;
				tend(a, DT, a.x, a.y, a.z, open);
			}
		};
		const free = makeAir(HIGH);
		sit(free, BEAT * 8);
		expect(free.result).toBe('');
		expect(free.light).toBeGreaterThanOrEqual(LIGHT.least);
		expect(free.light).toBeLessThan(LIGHT.full);

		// begun but not taken up, it still cannot go out
		const armed = makeAir(HIGH);
		pass(armed, COURSE.rings[0]);
		sit(armed, BEAT * 8);
		expect(armed.result).toBe('');
		expect(armed.light).toBeGreaterThanOrEqual(LIGHT.least);

		const a = makeAir(HIGH);
		pass(a, COURSE.rings[0]);
		pass(a, COURSE.rings[1]);
		sit(a, BEAT * 8);
		expect(a.result).toBe('dark');
		expect(a.light).toBe(0);
		// four strikes put the light out, no sooner
		expect(Math.ceil(LIGHT.full / LIGHT.strike)).toBe(4);
		expect(a.flown).toBeGreaterThan(BEAT * 2.5);
	});

	it('lets a roll shrug off one strike', () => {
		const p = { x: 0, y: 0, z: 0 };
		const b = { charge: 0, strike: false, id: 0 };
		const a = makeAir(HIGH);
		// wait beside the thunderhead for the moment before it strikes
		let t = 0;
		for (; t < BEAT * 2; t += DT) {
			stormBeat(STORMS[0], a.clock + DT, b);
			if (b.strike && a.clock > 0.5) break;
			a.clock += DT;
		}
		stormAt(STORMS[0], a.clock + DT, p);
		a.x = p.x + STORMS[0].r + 6;
		a.y = p.y;
		a.z = p.z;
		a.shield = true;
		tend(a, DT, a.x, a.y, a.z, open);
		expect(a.did.shrugged).toBe(0);
		expect(a.did.struck).toBe(-1);
		expect(a.shield).toBe(false);
		expect(a.light).toBe(LIGHT.full);
		// the same strike does not land twice
		tend(a, DT, a.x, a.y, a.z, open);
		expect(a.light).toBe(LIGHT.full);
	});

	it('burns a thunderhead open with a sun-bolt, and then it does no harm', () => {
		const p = { x: 0, y: 0, z: 0 };
		const a = makeAir(HIGH);
		stormAt(STORMS[2], 0, p);
		setDown(a, { x: p.x, y: p.y, z: p.z - 260, yaw: 0 });
		expect(fire(a)).toBe(true);
		expect(fire(a)).toBe(false);
		let t = 0;
		while (a.did.burned < 0 && t < 3) {
			tend(a, DT, a.x, a.y, a.z, open);
			t += DT;
		}
		expect(a.did.burned).toBe(2);
		expect(t).toBeLessThan(1.2);
		expect(a.holes[2]).toBeGreaterThan(BOLT.hole - 0.1);
		// fly into it while the hole is open: nothing is lost
		for (let k = 0; k < 60 * (BOLT.hole - 1.5); k++) {
			stormAt(STORMS[2], a.clock + DT, p);
			a.x = p.x;
			a.y = p.y;
			a.z = p.z;
			tend(a, DT, a.x, a.y, a.z, open);
		}
		expect(a.light).toBe(LIGHT.full);
		// the hole closes, and the cloud bites again
		clearDid(a.did);
		for (let k = 0; k < 60 * 2; k++) {
			stormAt(STORMS[2], a.clock + DT, p);
			a.x = p.x;
			a.y = p.y;
			a.z = p.z;
			tend(a, DT, a.x, a.y, a.z, open);
		}
		expect(a.did.clouded).toBe(2);
		expect(a.light).toBeLessThan(LIGHT.full);
		// a bolt that meets nothing is spent at the end of its reach
		const b = makeAir(HIGH);
		fire(b);
		for (let k = 0; k < 60 * 2; k++) tend(b, DT, b.x, b.y, b.z, open);
		expect(b.bolts.every((x) => !x.live)).toBe(true);
		expect(b.bolts[0].end).toBe(3);
	});

	it('finds a place when its ring of light is flown through, and knows home from the start', () => {
		const a = makeAir(HIGH);
		expect(PLACES.map((p, i) => (a.found[i] ? p.id : '')).filter(Boolean)).toEqual(['gate']);
		const i = PLACES.findIndex((p) => p.id === 'tower');
		pass(a, PLACES[i].hoop!);
		expect(a.found[i]).toBe(true);
		expect(a.did.place).toBe(i);
		expect(a.found.filter(Boolean)).toHaveLength(2);
	});
});

/** Fly the round with the hand in `pilot`, from the place a jump home sets the car down. */
function flyRound(gallop: boolean): { a: Air; seconds: number; least: number; began: number } {
	const a = makeAir(PLACES[0].arrive);
	const s = makeStick();
	let seconds = 0;
	let least = Infinity;
	let began = -1;
	while (a.result === '' && seconds < 400) {
		pilot(a, s, gallop);
		step(a, s, DT, rough);
		seconds += DT;
		if (a.on) {
			if (began < 0) began = seconds;
			least = Math.min(least, a.time);
		}
	}
	return { a, seconds, least, began };
}

describe('the round as laid out', () => {
	it('can be flown in time at an easy pace, without the gallop', () => {
		const { a, least, began } = flyRound(false);
		expect(began).toBeGreaterThan(0);
		expect(began).toBeLessThan(8);
		expect(a.result).toBe('won');
		expect(a.next).toBe(COURSE.rings.length);
		// with time in hand at the worst of it, and light left
		expect(least).toBeGreaterThan(6);
		expect(a.light).toBeGreaterThan(LIGHT.strike);
	});

	it('is flown faster at a gallop', () => {
		const easy = flyRound(false);
		const fast = flyRound(true);
		expect(fast.a.result).toBe('won');
		expect(fast.a.flown).toBeLessThan(easy.a.flown);
	});

	it('is lost by a hand that takes its first ring and then flies straight on', () => {
		const a = makeAir(PLACES[0].arrive);
		const s = makeStick();
		let t = 0;
		while (!committed(a) && t < 30) {
			pilot(a, s);
			step(a, s, DT, rough);
			t += DT;
		}
		expect(committed(a)).toBe(true);
		while (a.result === '' && t < 200) {
			step(a, at(), DT, rough);
			t += DT;
		}
		expect(a.result).toBe('late');
	});

	it('costs nothing to a hand that only passes the gold ring and flies straight on', () => {
		const a = makeAir(PLACES[0].arrive);
		const s = makeStick();
		let t = 0;
		while (!a.on && t < 20) {
			pilot(a, s);
			step(a, s, DT, rough);
			t += DT;
		}
		expect(a.on).toBe(true);
		// straight on over the palace, and up out of the way of the next ring
		while (a.on && t < 200) {
			step(a, at({ y: 0.5 }), DT, rough);
			t += DT;
		}
		expect(a.on).toBe(false);
		expect(a.result).toBe('');
	});
});
