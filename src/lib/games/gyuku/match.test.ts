import { describe, expect, it } from 'vitest';
import { BALL_R, FIELD, HORSE, MATCH, STROKE, makeMatch, reachAt, step, wrap, type Match, type MatchEvent, type Reach, type Ride } from './match';

const DT = 1 / 60;
const idle = (): Ride => ({ go: 0, turn: 0, spur: false, strike: false });

/** A match past its line-up, with the riders the computer holds parked out of the way. */
function inPlay(seed = 1): Match {
	const m = makeMatch(seed, { you: 0 });
	m.phase = 'play';
	m.timer = 0;
	for (const r of m.riders) {
		r.ai = false;
		r.z = r.id === 0 ? 0 : 40 + r.id * 4;
		r.x = r.id === 0 ? 0 : -20;
	}
	m.you = 0;
	return m;
}

/** Run with the given hands for every rider (no computer riders), for `secs`. */
function run(m: Match, secs: number, hands: (m: Match) => Ride = () => idle(), ev: MatchEvent[] = []): MatchEvent[] {
	// nobody but rider 0 is ridden: park the others by giving them idle hands through `you`
	for (const r of m.riders) r.ai = false;
	const frames = Math.round(secs / DT);
	for (let i = 0; i < frames; i++) {
		const h = hands(m);
		// the rules ride `you` with these hands and the rest by the computer: hold the rest still
		for (const r of m.riders) if (r.id !== m.you) r.speed = r.vx = r.vz = 0;
		step(m, DT, h, ev);
	}
	return ev;
}

function ballAt(m: Match, x: number, z: number, vx = 0, vz = 0) {
	Object.assign(m.ball, { x, y: BALL_R, z, vx, vy: 0, vz });
}

describe('the ball', () => {
	it('rolls, slows and stops on the grass', () => {
		const m = inPlay();
		ballAt(m, 0, -30, 0, 12);
		run(m, 1);
		const z1 = m.ball.z;
		expect(m.ball.vz).toBeLessThan(12);
		expect(m.ball.vz).toBeGreaterThan(0);
		run(m, 12);
		expect(m.ball.vz).toBe(0);
		expect(m.ball.z).toBeGreaterThan(z1);
		expect(m.ball.z - -30).toBeLessThan(40);
	});

	it('comes off the side boards, slower, and stays inside them', () => {
		const m = inPlay();
		ballAt(m, FIELD.halfW - 3, -10, 14, 2);
		const ev = run(m, 0.5);
		expect(m.ball.vx).toBeLessThan(0);
		expect(Math.abs(m.ball.vx)).toBeLessThan(14 * 0.65);
		expect(m.ball.x).toBeLessThanOrEqual(FIELD.halfW - BALL_R);
		expect(ev.some((e) => e.kind === 'board')).toBe(true);
	});

	it('comes off the end boards wide of the posts, and no goal is given', () => {
		const m = inPlay();
		ballAt(m, FIELD.goalHalf + 3, FIELD.halfL - 4, 0, 15);
		const ev = run(m, 1);
		expect(m.ball.vz).toBeLessThan(0);
		expect(m.score).toEqual([0, 0]);
		expect(ev.some((e) => e.kind === 'goal')).toBe(false);
	});

	it('counts a goal only between the posts', () => {
		const m = inPlay();
		ballAt(m, 1.5, FIELD.halfL - 4, 0, 12);
		const ev = run(m, 1);
		expect(m.score).toEqual([1, 0]);
		expect(m.phase).toBe('goal');
		expect(ev.filter((e) => e.kind === 'goal')).toHaveLength(1);

		const other = inPlay();
		ballAt(other, -2, -FIELD.halfL + 5, 0, -12);
		run(other, 1);
		expect(other.score).toEqual([0, 1]);

		const wide = inPlay();
		ballAt(wide, FIELD.goalHalf + 0.6, FIELD.halfL - 5, 0, 12);
		run(wide, 1);
		expect(wide.score).toEqual([0, 0]);
	});

	it('glances off a post', () => {
		const m = inPlay();
		ballAt(m, FIELD.goalHalf + 0.05, FIELD.halfL - 5, 0, 10);
		const ev = run(m, 1);
		expect(ev.some((e) => e.kind === 'post')).toBe(true);
		expect(m.ball.vz).toBeLessThan(0);
		expect(m.score).toEqual([0, 0]);
	});
});

describe('the horse', () => {
	it('gathers speed when spurred on, and keeps going when let alone', () => {
		const m = inPlay();
		run(m, 1, () => ({ go: 1, turn: 0, spur: false, strike: false }));
		const after = m.riders[0].speed;
		expect(after).toBeGreaterThan(3);
		expect(after).toBeLessThan(HORSE.top);
		run(m, 1.5, () => ({ go: 1, turn: 0, spur: false, strike: false }));
		const full = m.riders[0].speed;
		run(m, 1, idle);
		// let go of, a galloping horse is still going a second later
		expect(m.riders[0].speed).toBeGreaterThan(full - 1);
	});

	it('must be reined in to stop', () => {
		const m = inPlay();
		m.riders[0].z = -50;
		run(m, 4, () => ({ go: 1, turn: 0, spur: false, strike: false }));
		run(m, 2, () => ({ go: -1, turn: 0, spur: false, strike: false }));
		expect(m.riders[0].speed).toBeLessThanOrEqual(0);
	});

	it('turns tight at a walk and wide at a gallop', () => {
		const radius = (go: number) => {
			const m = inPlay();
			const r = m.riders[0];
			r.z = 0;
			r.speed = HORSE.top * go;
			const hands = () => ({ go, turn: 1, spur: false, strike: false });
			run(m, 0.5, hands);
			const v = Math.hypot(r.vx, r.vz);
			return v / Math.abs(r.turn);
		};
		const walk = radius(0.18);
		const gallop = radius(1);
		expect(walk).toBeLessThan(2);
		expect(gallop).toBeGreaterThan(7);
	});

	it('bursts on a spur, and the reserve is spent', () => {
		const m = inPlay();
		m.riders[0].z = -50;
		m.riders[0].speed = HORSE.top - 1;
		const ev: MatchEvent[] = [];
		let first = true;
		run(m, 1, () => {
			const h = { go: 1, turn: 0, spur: first, strike: false };
			first = false;
			return h;
		}, ev);
		expect(ev.some((e) => e.kind === 'spur')).toBe(true);
		expect(m.riders[0].speed).toBeGreaterThan(HORSE.top);
		expect(m.riders[0].reserve).toBeLessThan(1);
	});

	it('will not ride through the boards', () => {
		const m = inPlay();
		m.riders[0].yaw = -Math.PI / 2; // facing -x
		run(m, 12, () => ({ go: 1, turn: 0, spur: false, strike: false }));
		expect(m.riders[0].x).toBeGreaterThanOrEqual(-FIELD.halfW);
		expect(m.riders[0].speed).toBeLessThan(2);
	});

	it('shoulders another off the line without passing through it', () => {
		const m = inPlay();
		const a = m.riders[0];
		const b = m.riders[2];
		a.x = -1.5;
		a.z = 0;
		a.yaw = 0.5;
		b.x = 1.5;
		b.z = 0;
		b.yaw = -0.5;
		a.speed = b.speed = 8;
		const ev: MatchEvent[] = [];
		for (let i = 0; i < 60; i++) {
			// both ride on, into each other
			step(m, DT, { go: 0.8, turn: 0, spur: false, strike: false }, ev);
			b.speed = 8;
			for (const r of [m.riders[1], m.riders[3]]) r.speed = r.vx = r.vz = 0;
			const d = Math.hypot(a.x - b.x, a.z - b.z);
			expect(d).toBeGreaterThan(HORSE.bodyR * 1.6);
		}
		expect(ev.some((e) => e.kind === 'bump')).toBe(true);
	});
});

describe('the stroke', () => {
	const setUp = (speed: number) => {
		const m = inPlay();
		const r = m.riders[0];
		r.x = 0;
		r.z = -FIELD.halfL + 6;
		r.yaw = 0;
		r.speed = speed;
		r.vz = speed;
		// the ball where it will sit sweetest on the off side when the stick comes down
		ballAt(m, -STROKE.s0, r.z + STROKE.f0 + speed * STROKE.contact);
		return m;
	};

	it('sends the ball along the heading, further at a gallop than a walk', () => {
		const far = (speed: number) => {
			const m = setUp(speed);
			const reach = reachAt(m, 0, STROKE.contact, {} as Reach);
			expect(reach.ok).toBe(true);
			expect(reach.side).toBe(1);
			let pressed = false;
			const ev = run(m, 0.6, () => {
				const h = { go: speed / HORSE.top, turn: 0, spur: false, strike: !pressed };
				pressed = true;
				return h;
			});
			const hit = ev.find((e) => e.kind === 'hit');
			expect(hit).toBeTruthy();
			expect(Math.abs(m.ball.vx)).toBeLessThan(Math.abs(m.ball.vz) * 0.4);
			expect(m.ball.vz).toBeGreaterThan(0);
			run(m, 10, () => ({ go: -1, turn: 0, spur: false, strike: false }));
			return m.ball.z;
		};
		const walk = far(2);
		const gallop = far(10.5);
		expect(gallop).toBeGreaterThan(walk + 15);
	});

	it('swings on the side the ball is on', () => {
		const m = setUp(6);
		m.ball.x = STROKE.s0; // the near side
		const ev = run(m, 0.6, (mm) => ({ go: 0.55, turn: 0, spur: false, strike: mm.t < 0.02 }));
		const swing = ev.find((e) => e.kind === 'swing');
		expect(swing && swing.kind === 'swing' && swing.side).toBe(-1);
		expect(ev.some((e) => e.kind === 'hit')).toBe(true);
	});

	it('misses a ball out of reach', () => {
		const m = setUp(6);
		m.ball.x = -6;
		const ev = run(m, 0.6, (mm) => ({ go: 0.55, turn: 0, spur: false, strike: mm.t < 0.02 }));
		expect(ev.some((e) => e.kind === 'miss')).toBe(true);
		expect(ev.some((e) => e.kind === 'hit')).toBe(false);
		expect(Math.hypot(m.ball.vx, m.ball.vz)).toBe(0);
	});

	it('angles the stroke with the reins', () => {
		const dir = (turn: number) => {
			const m = setUp(8);
			run(m, 0.6, (mm) => ({ go: 0.7, turn, spur: false, strike: mm.t < 0.02 }));
			return Math.atan2(m.ball.vx, m.ball.vz);
		};
		// a turn to the right sends it right (toward -x, a lower yaw)
		expect(dir(1)).toBeLessThan(dir(0) - 0.15);
		expect(dir(-1)).toBeGreaterThan(dir(0) + 0.15);
	});
});

describe('the match', () => {
	it('resets everyone to the centre after a goal', () => {
		const m = makeMatch(3, { you: -1 });
		m.phase = 'play';
		ballAt(m, 0, FIELD.halfL - 2, 0, 10);
		const ev: MatchEvent[] = [];
		for (let i = 0; i < 60; i++) step(m, DT, null, ev);
		expect(m.phase).toBe('goal');
		for (let i = 0; i < (MATCH.goalPause + 0.5) * 60; i++) step(m, DT, null, ev);
		expect(m.phase).toBe('ready');
		expect(m.ball.x).toBe(0);
		expect(m.ball.z).toBe(0);
		expect(m.riders[0].z).toBeLessThan(0);
		expect(m.riders[2].z).toBeGreaterThan(0);
	});

	it('sends one rider a side to the ball, not all four in a knot', () => {
		const m = makeMatch(5, { you: -1 });
		const ev: MatchEvent[] = [];
		let apart = 0;
		let frames = 0;
		for (let i = 0; i < 60 * 60; i++) {
			step(m, DT, null, ev);
			if (m.phase !== 'play') continue;
			for (const s of [0, 1]) expect(m.riders.filter((r) => r.side === s && r.role === 'ball')).toHaveLength(1);
			// the riders not on the ball keep their distance from it
			const others = m.riders.filter((r) => r.role !== 'ball');
			if (others.every((r) => Math.hypot(r.x - m.ball.x, r.z - m.ball.z) > 6)) apart++;
			frames++;
		}
		expect(apart / frames).toBeGreaterThan(0.6);
	});

	it('plays to a result when the computer rides all four', () => {
		const m = makeMatch(11, { you: -1 });
		const ev: MatchEvent[] = [];
		for (let i = 0; i < (MATCH.time + 60) * 60 && m.phase !== 'over'; i++) step(m, DT, null, ev);
		expect(m.phase).toBe('over');
		expect(ev.filter((e) => e.kind === 'hit').length).toBeGreaterThan(10);
		expect(m.score[0] + m.score[1]).toBeGreaterThan(0);
		const over = ev.find((e) => e.kind === 'over');
		expect(over).toBeTruthy();
		if (m.score[0] === m.score[1]) expect(m.winner).toBe(null);
		else expect(m.winner).toBe(m.score[0] > m.score[1] ? 0 : 1);
	});

	it('ends at the whistle: most goals wins, level is a draw', () => {
		const m = inPlay();
		m.clock = 0.5;
		m.score = [1, 1];
		const ev = run(m, 1);
		expect(m.phase).toBe('over');
		expect(m.winner).toBe(null);
		expect(ev.find((e) => e.kind === 'over')).toEqual({ kind: 'over', winner: null });

		const won = inPlay();
		won.clock = 0.2;
		won.score = [2, 1];
		run(won, 0.5);
		expect(won.winner).toBe(0);
	});

	it('ends when a side reaches three goals', () => {
		const m = inPlay();
		m.score = [2, 0];
		ballAt(m, 0, FIELD.halfL - 2, 0, 10);
		run(m, 1);
		expect(m.score).toEqual([3, 0]);
		run(m, MATCH.goalPause + 0.2);
		expect(m.phase).toBe('over');
		expect(m.winner).toBe(0);
	});

	it('gives the same match for the same seed and the same hands', () => {
		const play = (seed: number) => {
			const m = makeMatch(seed, { you: 0 });
			const ev: MatchEvent[] = [];
			for (let i = 0; i < 60 * 40; i++) {
				const t = i * DT;
				step(m, DT, { go: Math.sin(t * 0.7) > -0.3 ? 1 : -0.5, turn: Math.sin(t * 1.3), spur: i % 300 === 0, strike: i % 45 === 0 }, ev);
			}
			return JSON.stringify({ r: m.riders, b: m.ball, s: m.score, c: m.clock, n: ev.length });
		};
		expect(play(7)).toBe(play(7));
		expect(play(7)).not.toBe(play(8));
	});

	it('keeps headings wrapped', () => {
		expect(wrap(Math.PI * 3)).toBeCloseTo(Math.PI);
		expect(wrap(-Math.PI * 2.5)).toBeCloseTo(-Math.PI / 2);
	});
});
