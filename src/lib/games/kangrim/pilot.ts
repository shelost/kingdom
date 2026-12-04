import { IDLE, LASH_REACH, cloneSim, foeInRange, ghostAhead, stepSim, type Input, type Sim } from './sim';

/**
 * A hand that plays a level by looking ahead. At each choice it copies the whole `Sim`, tries a few
 * things on the copy (run on, wait, a jump of this length after that run-up, the cord at a ghost, a
 * swing from a hook), and does the one that gets furthest without losing a heart.
 *
 * It is how the tests know a level can be finished, for this level and for every one to come, and it
 * can be watched in the game (`?pilot=1`). It knows nothing of any one level.
 */

export type Pilot = {
	/** What it presses for the next fixed step. */
	next(s: Sim): Input;
	/** What it last chose, for a log. */
	readonly plan: string;
	/** Seconds of game time since it last gained ground. */
	readonly stuck: number;
};

/** A way of playing for a while: what to press on step `k`, or null when it is done. */
type Ctl = (s: Sim, k: number) => Input | null;
type Option = { name: string; make: () => Ctl };

const LIMIT = 460;

export function makePilot(): Pilot {
	const out: Input = { x: 0, jump: false, jumpHeld: false, down: false, cord: false, give: false, strike: false };
	const press = (x: number, jump = false, held = false, cord = false, give = false, strike = false): Input => {
		out.x = x;
		out.jump = jump;
		out.jumpHeld = held;
		out.down = false;
		out.cord = cord;
		out.give = give;
		out.strike = strike;
		return out;
	};
	const way = (s: Sim) => s.level.file.heading;

	/* ---- the things it knows how to do */
	/** A hungry guardian within reach of a gift: whatever he is doing, he stops for that. */
	const owes = (s: Sim) => s.nearKeeper >= 0 && s.cakes > 0 && s.body.grounded;
	const run = (n: number): Option => ({ name: `run ${n}`, make: () => (s, k) => (k < n && !(k > 0 && owes(s)) ? press(way(s)) : null) });
	const wait = (n: number): Option => ({ name: `wait ${n}`, make: () => (_s, k) => (k < n ? press(0) : null) });
	const back = (n: number): Option => ({ name: `back ${n}`, make: () => (s, k) => (k < n ? press(-way(s)) : null) });
	const lash = (n: number, walk: boolean): Option => ({ name: `lash${walk ? '' : ' standing'}`, make: () => (s, k) => (k === 0 ? press(walk ? way(s) : 0, false, false, true) : k < n ? press(walk ? way(s) : 0) : null) });
	const shoot = (n: number, walk: boolean): Option => ({ name: `shoot${walk ? '' : ' standing'}`, make: () => (s, k) => (k === 0 ? press(walk ? way(s) : 0, false, false, false, false, true) : k < n ? press(walk ? way(s) : 0) : null) });
	/** A seat of meditation: walk onto it, then let go and be still until the lotus is up. */
	const sit: Option = { name: 'sit', make: () => (s, k) => (k < 200 && !s.seats.every((c) => c.lit) ? press(0) : null) };
	const toSeat = (x: number): Option => ({
		name: 'to the seat',
		make: () => (s, k) => {
			const d = x - s.body.x;
			if (Math.abs(d) < 0.3 || k > 500) return null;
			return press(Math.sign(d) * (Math.abs(d) < 1.5 ? 0.35 : 1));
		}
	});
	const give: Option = { name: 'give', make: () => (_s, k) => (k === 0 ? press(0, false, false, false, true) : k < 175 ? press(0) : null) };
	const jump = (runup: number, hold: number): Option => ({
		name: `jump after ${runup}, held ${hold}`,
		make: () => (s, k) => {
			if (k < runup) return press(way(s));
			if (k === runup) return press(way(s), true, true);
			if (k > runup + 3 && s.body.grounded) return null;
			return press(way(s), false, k - runup < hold);
		}
	});
	const swing = (runup: number, throwAt: number, past: number): Option => ({
		name: `swing after ${runup}, cord at ${throwAt}, off ${past} past`,
		make: () => {
			let threw = false;
			let leapt = false;
			let hook = 0;
			return (s, k) => {
				const b = s.body;
				if (k < runup) return press(way(s));
				if (k === runup) return press(way(s), true, true);
				if (b.rope) {
					hook = b.rope.hx;
					if (!leapt && (b.x - hook) * way(s) > past && b.vy > -0.5) {
						leapt = true;
						return press(way(s), true, true);
					}
					return press(way(s), false, true);
				}
				if (!threw && k - runup >= throwAt && s.nearHook >= 0) {
					threw = true;
					return press(way(s), false, true, true);
				}
				if (k > runup + 3 && b.grounded) return null;
				return press(way(s), false, true);
			};
		}
	});

	/** A duel: keep clear, jump each wave as it comes, step out from under rocks, and when he kneels, close in and lash. */
	const fight = (s: Sim): Input => {
		const bs = s.boss!;
		const b = s.body;
		const side = b.x >= bs.x ? 1 : -1;
		const dx = Math.abs(b.x - bs.x);
		for (const w of bs.waves) {
			const d = (b.x - w.x) * w.dir;
			if (w.wait <= 0 && d > 0.3 && d < 2.8 && b.grounded) return press(0, true, true);
		}
		if (!b.grounded && bs.waves.some((w) => w.wait <= 0 && (b.x - w.x) * w.dir > -0.5 && (b.x - w.x) * w.dir < 5)) return press(0, false, true);
		const under = (x: number) => Math.abs(x - b.x) < 1.7;
		const out = bs.rocks.find((r) => r.clock < 1.2 && under(r.x)) ?? s.stones.find((o) => under(o.x));
		if (out) {
			const away = b.x >= out.x ? 1 : -1;
			return press(b.x + away * 1.2 > s.level.w - 4 || b.x + away * 1.2 < bs.x + 3 ? -away : away);
		}
		if (bs.state === 'dazed') {
			if (dx > LASH_REACH - 0.4) return press(-side);
			return press(0, false, false, true);
		}
		if (dx < 6.5) return press(side);
		if (dx > 9.5) return press(-side);
		return press(0);
	};

	const RUNS = [run(120), run(60), run(30), run(12)];
	const JUMPS: Option[] = [];
	for (const r of [0, 6, 14, 24, 40, 60]) for (const h of [60, 20, 10, 3]) JUMPS.push(jump(r, h));
	const SWINGS: Option[] = [];
	for (const r of [0, 6, 14, 24, 40]) for (const c of [12, 22, 32, 44]) for (const p of [0.2, 1.1, 2, 2.9]) SWINGS.push(swing(r, c, p));

	/** Has he gone by a guardian still hungry, with a rice cake in hand? The road is shut ahead of him until he goes back. */
	const passed = (s: Sim) => {
		if (s.cakes <= 0) return false;
		for (let i = 0; i < s.keepers.length; i++) if (s.keepers[i].state === 'hungry' && (s.level.guardians[i].x - s.body.x) * way(s) < -1.4) return true;
		return false;
	};

	/** Play an option on a copy. How far it gets him, or -Infinity if it costs a heart, leaves him where he cannot stand, or walks him past a guardian unfed. */
	const worth = (s: Sim, o: Option): number => {
		const c = cloneSim(s);
		const ctl = o.make();
		const hearts = c.hearts;
		let k = 0;
		for (; k < LIMIT; k++) {
			const inp = ctl(c, k);
			if (!inp) break;
			stepSim(c, inp);
			c.events.length = 0;
			if (c.phase === 'won') return 1e6 - k;
			if (c.hearts < hearts || c.phase !== 'play') return -Infinity;
		}
		if (k >= LIMIT) return -Infinity;
		const gain = (c.body.x - s.body.x) * way(s);
		if (gain > 0 && passed(c)) return -Infinity;
		// could he stop here and stand?
		for (let i = 0; i < 170; i++) {
			stepSim(c, IDLE);
			c.events.length = 0;
			if (c.phase === 'won') return 1e6 - k;
			if (c.hearts < hearts || c.phase !== 'play') return -Infinity;
			if (i > 24 && c.body.grounded && Math.abs(c.body.vx) < 0.3) return gain;
		}
		return -Infinity;
	};

	const best = (s: Sim, list: Option[], floor: number, from: { o: Option | null; gain: number }) => {
		for (const o of list) {
			const g = worth(s, o);
			if (g > from.gain && g > floor) {
				from.o = o;
				from.gain = g;
			}
		}
		return from;
	};

	const choose = (s: Sim): Option => {
		const b = s.body;
		if (b.rope) return swing(0, 0, 1.5);
		if (!b.grounded) return wait(3);
		if (owes(s)) return give;
		if (passed(s)) return back(24);
		// a seat not yet sat out, close ahead on this ground: sit it out before anything
		const seat = s.level.seats.findIndex((st, i) => !s.seats[i].lit && Math.abs(st.y - b.y) < 1 && (st.x - b.x) * way(s) > -0.8 && (st.x - b.x) * way(s) < 10);
		if (seat >= 0) {
			const st = s.level.seats[seat];
			return Math.abs(st.x - b.x) < 0.45 && Math.abs(b.vx) < 0.5 ? sit : toSeat(st.x);
		}
		const pick = { o: null as Option | null, gain: -Infinity };
		if (ghostAhead(s)) best(s, [lash(24, true), lash(30, false)], -1, pick);
		if (foeInRange(s)) best(s, [shoot(20, false), shoot(40, true)], -1, pick);
		best(s, RUNS, 0.3, pick);
		if (pick.gain >= 3) return pick.o!;
		best(s, JUMPS, 0.3, pick);
		if (pick.gain < 3 && s.level.hooks.some((h) => (h.x - b.x) * way(s) > -1 && (h.x - b.x) * way(s) < 16)) best(s, SWINGS, 0.3, pick);
		if (pick.o) return pick.o;
		// nothing gains ground: bide, and if even that is not safe, give way
		if (worth(s, wait(12)) > -Infinity) return wait(12);
		best(s, [back(30), back(70), jump(0, 60), jump(0, 10)], -Infinity, pick);
		return pick.o ?? wait(6);
	};

	let ctl: Ctl | null = null;
	let k = 0;
	let plan = '';
	let far = -Infinity;
	let farAt = 0;
	let seen = 0;
	return {
		next(s) {
			seen = s.t;
			if (s.boss) {
				farAt = s.t;
				return s.phase === 'play' ? fight(s) : press(0);
			}
			const along = s.body.x * way(s);
			if (along > far + 0.5) {
				far = along;
				farAt = s.t;
			}
			if (s.phase !== 'play') {
				ctl = null;
				return press(0);
			}
			if (ctl) {
				const inp = ctl(s, k++);
				if (inp) return inp;
			}
			const o = choose(s);
			plan = o.name;
			ctl = o.make();
			k = 0;
			return ctl(s, k++) ?? press(0);
		},
		get plan() {
			return plan;
		},
		get stuck() {
			return seen - farAt;
		}
	};
}
