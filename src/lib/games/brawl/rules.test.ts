import { describe, expect, it } from 'vitest';
import { BASE, GROWTH, ROSTER, SPECS, type FighterId } from './fighters';
import { IDLE, READY, STEP, makeBout, snapshot, stepBout, throwSpeed, type Bout, type Pad } from './rules';
import { botPad, makeBot } from './bot';
import { PLATS, RETURNS } from './stage';

const pad = (o: Partial<Pad> = {}): Pad => ({ ...IDLE, ...o });

/** A bout already under way: no count-in. */
function fight(a: FighterId = 'yushin', b: FighterId = 'yushin'): Bout {
	const bout = makeBout([a, b], { ready: 0 });
	stepBout(bout, [IDLE, IDLE]);
	return bout;
}

/** Step `seconds`, each side's pad chosen by the step number. */
function run(b: Bout, seconds: number, p: (i: number) => Partial<Pad> = () => ({}), q: (i: number) => Partial<Pad> = () => ({})): void {
	const n = Math.round(seconds / STEP);
	for (let i = 0; i < n; i++) stepBout(b, [pad(p(i)), pad(q(i))]);
}

/** Does the side-strong (or the special) from `att` kill `vic` standing at `x` with `damage` taken? The victim tries to get back. */
function dies(att: FighterId, vic: FighterId, x: number, damage: number, button: 'b' | 'c' = 'b', aim = 0): boolean {
	const b = fight(att, vic);
	const [a, v] = b.f;
	v.x = x;
	v.damage = damage;
	a.x = x - 1.25;
	a.face = 1;
	const bot = makeBot(1, 1, 1, true);
	for (let i = 0; i < 120 * 9; i++) {
		stepBout(b, [pad({ y: aim, [button]: i === 0 }), botPad(bot, b)]);
		if (v.lives < 3) return true;
		if (i > 240 && v.grounded && v.state === 'free') return false;
	}
	return false;
}

/** The least damage, in steps of two, at which that blow kills. */
function killAt(att: FighterId, vic: FighterId, x: number, button: 'b' | 'c' = 'b', aim = 0): number {
	for (let d = 0; d <= 400; d += 2) if (dies(att, vic, x, d, button, aim)) return d;
	return Infinity;
}

describe('the throw', () => {
	it('is base plus growth times damage, over weight', () => {
		expect(throwSpeed(4, 0.2, 0)).toBe(4);
		expect(throwSpeed(4, 0.2, 100)).toBeCloseTo(24, 9);
		expect(throwSpeed(4, 0.2, 100, 2)).toBeCloseTo(12, 9);
	});

	it('grows with what he has taken, so the same blow sends a hurt man further', () => {
		const far = (damage: number) => {
			const b = fight();
			const [a, v] = b.f;
			v.x = 0;
			a.x = -1.25;
			v.damage = damage;
			const from = v.x;
			run(b, 1.5, (i) => ({ b: i === 0 }));
			return Math.abs(v.x - from);
		};
		const near = far(10);
		const mid = far(60);
		const late = far(110);
		expect(mid).toBeGreaterThan(near);
		expect(late).toBeGreaterThan(mid * 1.4);
	});

	it('kills from the edge of the walk near 100, and from the middle near 150', () => {
		const edge = killAt('yushin', 'yushin', 10.8);
		const mid = killAt('yushin', 'yushin', 0);
		expect(edge).toBeGreaterThanOrEqual(90);
		expect(edge).toBeLessThanOrEqual(110);
		expect(mid).toBeGreaterThanOrEqual(138);
		expect(mid).toBeLessThanOrEqual(165);
	});

	it('throws the light man further and the heavy man less', () => {
		expect(killAt('yushin', 'jumong', 0)).toBeLessThan(killAt('yushin', 'yushin', 0));
		expect(killAt('yushin', 'gyebek', 0)).toBeGreaterThan(killAt('yushin', 'yushin', 0));
		expect(SPECS.gyebek.weight).toBeGreaterThan(SPECS.jumong.weight);
		expect(BASE).toBeGreaterThan(0);
		expect(GROWTH).toBeGreaterThan(0);
	});
});

describe('a life', () => {
	it('is lost by the one thrown past the edge, who comes back from above with nothing taken', () => {
		const b = fight();
		const [a, v] = b.f;
		v.x = 10.5;
		a.x = 9.25;
		a.face = 1;
		v.damage = 220;
		let ko = false;
		for (let i = 0; i < 120 * 6 && !ko; i++) {
			stepBout(b, [pad({ b: i === 0 }), IDLE]);
			ko = b.events.some((e) => e.k === 'ko' && e.who === 1);
		}
		expect(ko).toBe(true);
		expect(v.lives).toBe(2);
		expect(a.lives).toBe(3);
		expect(a.kos).toBe(1);
		run(b, 1.3);
		expect(v.state).not.toBe('dead');
		expect(v.damage).toBe(0);
		expect(v.x).toBe(RETURNS[1].x);
		expect(v.safe).toBeGreaterThan(0);
	});

	it('runs out after three, and the bout is the other man’s', () => {
		const b = makeBout(['gyebek', 'jumong'], { ready: 0, lives: 1 });
		stepBout(b, [IDLE, IDLE]);
		b.f[1].x = 30;
		stepBout(b, [IDLE, IDLE]);
		expect(b.phase).toBe('over');
		expect(b.winner).toBe(0);
		expect(b.f[1].state).toBe('out');
	});

	it('is not taken by a fall off the bottom of the screen that a rising cut could have saved, if the cut is used', () => {
		const b = fight('yushin', 'yushin');
		const v = b.f[0];
		v.x = 13.5;
		v.y = -2;
		v.grounded = false;
		v.on = -1;
		v.jumps = 0;
		// back toward the walk until he stands on it (held on, he would run the length of it and off the far end)
		run(b, 3, (i) => ({ x: v.grounded ? 0 : -1, y: i < 12 ? 1 : 0, c: i === 0 }));
		expect(v.lives).toBe(3);
		expect(v.grounded).toBe(true);
	});
});

describe('the boards', () => {
	it('are jumped up through from below and stood on', () => {
		const b = fight();
		const f = b.f[0];
		f.x = -6;
		b.f[1].x = 6;
		run(b, 1.4, (i) => ({ y: i < 30 ? 1 : 0 }));
		expect(f.grounded).toBe(true);
		expect(f.y).toBe(PLATS[1].y);
	});

	it('are dropped through with down, and the stone walk is not', () => {
		const b = fight();
		const f = b.f[0];
		f.x = -6;
		b.f[1].x = 6;
		run(b, 1.4, (i) => ({ y: i < 30 ? 1 : 0 }));
		run(b, 1.2, () => ({ y: -1 }));
		expect(f.grounded).toBe(true);
		expect(f.y).toBe(0);
		run(b, 1, () => ({ y: -1 }));
		expect(f.y).toBe(0);
	});

	it('let up-and-strike be a rising blow, not a jump', () => {
		const b = fight();
		const f = b.f[0];
		f.x = -6;
		run(b, 0.05, (i) => ({ y: 1, b: i === 1 }));
		expect(f.move).toBe('up');
		run(b, 0.6, () => ({ y: 1 }));
		expect(f.y).toBe(0);
	});
});

describe('the guard', () => {
	it('takes a blow without damage, and wears down while held until it breaks', () => {
		const b = fight();
		const [a, v] = b.f;
		a.x = -1;
		v.x = 0.2;
		run(b, 0.2, () => ({}), () => ({ d: true }));
		expect(v.state).toBe('guard');
		run(b, 0.6, (i) => ({ b: i === 0 }), () => ({ d: true }));
		expect(v.damage).toBe(0);
		expect(b.events.some((e) => e.k === 'block')).toBe(true);
		run(b, 6, () => ({}), () => ({ d: true }));
		expect(b.events.some((e) => e.k === 'break' && e.who === 1)).toBe(true);
	});
});

describe('the specials', () => {
	it('Gyebek’s great blow is not knocked out of: he takes the damage and does not move', () => {
		const b = fight('yushin', 'gyebek');
		const [a, g] = b.f;
		a.x = -1;
		g.x = 0.3;
		g.face = -1;
		run(b, 0.1, () => ({}), (i) => ({ c: i === 0 }));
		run(b, 0.4, (i) => ({ a: i === 0 }));
		expect(g.damage).toBeGreaterThan(0);
		expect(g.move).toBe('special');
		expect(g.state).toBe('attack');
	});

	it('Yeon Gesomun’s blade flies out and comes home to his hand', () => {
		const b = fight('gesomun', 'yushin');
		b.f[1].x = 10;
		run(b, 0.3, (i) => ({ c: i === 0 }));
		const blade = b.shots.find((s) => s.live && s.kind === 'blade');
		expect(blade).toBeTruthy();
		let far = 0;
		for (let i = 0; i < 400 && blade?.live; i++) {
			stepBout(b, [IDLE, IDLE]);
			far = Math.max(far, blade.x - b.f[0].x);
		}
		expect(far).toBeGreaterThan(6);
		expect(blade?.live).toBe(false);
		expect(b.events.some((e) => e.k === 'catch')).toBe(true);
	});

	it('Jumong’s arrow arcs: it rises a little, then falls', () => {
		const b = fight('jumong', 'yushin');
		b.f[1].x = 10.9;
		run(b, 0.27, (i) => ({ c: i === 0 }));
		run(b, 0.03);
		const arrow = b.shots.find((s) => s.live && s.kind === 'arrow');
		expect(arrow).toBeTruthy();
		const y0 = arrow?.y ?? 0;
		let top = y0;
		for (let i = 0; i < 120 && arrow?.live; i++) {
			stepBout(b, [IDLE, IDLE]);
			top = Math.max(top, arrow.y);
		}
		expect(top).toBeGreaterThan(y0);
		expect(arrow?.vy).toBeLessThan(0);
	});
});

describe('a whole bout', () => {
	function botBout(p: FighterId, q: FighterId, seed: number, minutes = 8): Bout {
		const b = makeBout([p, q]);
		const x = makeBot(0, seed, 0.75);
		const y = makeBot(1, seed, 0.75);
		const n = Math.round((minutes * 60 + READY) / STEP);
		for (let i = 0; i < n && b.phase !== 'over'; i++) {
			stepBout(b, [{ ...botPad(x, b) }, { ...botPad(y, b) }]);
			b.events.length = 0;
		}
		return b;
	}

	it('is the same bout every time for the same presses', () => {
		const one = botBout('yushin', 'gesomun', 7, 1.5);
		const two = botBout('yushin', 'gesomun', 7, 1.5);
		expect(snapshot(two)).toBe(snapshot(one));
		expect(one.f[0].damage + one.f[1].damage + one.f[0].falls + one.f[1].falls).toBeGreaterThan(0);
	});

	it('comes to an end between any two of the computer’s fighters', () => {
		for (const p of ROSTER)
			for (const q of ROSTER) {
				const b = botBout(p, q, 3);
				expect(b.phase, `${p} against ${q}`).toBe('over');
				expect(b.f[b.winner as 0 | 1].lives).toBeGreaterThan(0);
			}
	});
});
