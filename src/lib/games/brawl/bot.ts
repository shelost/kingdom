/**
 * The computer's hands. It reads the bout the way a player reads the screen and answers with the
 * same pad a player has, so it can do nothing a person could not. No three.js, and its only dice
 * are seeded: the same seed plays the same bout.
 *
 * What it knows: the way back comes first; a blow coming in can be guarded; a man on a board is
 * reached by jumping up through it; the quick string opens, the strong blow finishes; and a man
 * hanging off the end of the wall is waited for at the lip.
 */

import { rng } from '../core/rng';
import { PLATS, WALK } from './stage';
import { STEP, bladeOut, overWalk, type Bout, type Fighter, type Pad } from './rules';

export type Bot = {
	slot: 0 | 1;
	/** 0 is a novice, 1 is sharp. */
	skill: number;
	/** Only ever finds the way back: for the tests that ask where a blow kills. */
	only: boolean;
	rnd: () => number;
	pad: Pad;
	think: number;
	x: number;
	/** Hold up for this long; below zero is how long it has been let go. */
	upFor: number;
	downFor: number;
	guardFor: number;
	press: 0 | 1 | 2 | 3;
	aim: -1 | 0 | 1;
	aimFor: number;
	/** Quick presses still to come, and the wait before the next. */
	string: number;
	stringT: number;
};

export function makeBot(slot: 0 | 1, seed: number, skill = 0.6, only = false): Bot {
	return {
		slot,
		skill: Math.max(0, Math.min(1, skill)),
		only,
		rnd: rng(seed * 7919 + slot * 104729 + 17),
		pad: { x: 0, y: 0, a: false, b: false, c: false, d: false },
		think: 0.2,
		x: 0,
		upFor: -1,
		downFor: 0,
		guardFor: 0,
		press: 0,
		aim: 0,
		aimFor: 0,
		string: 0,
		stringT: 0
	};
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** The pad for this step. Call it once for every `stepBout`. */
export function botPad(bot: Bot, b: Bout): Pad {
	const pad = bot.pad;
	const me = b.f[bot.slot];
	const foe = b.f[1 - bot.slot];
	pad.x = 0;
	pad.y = 0;
	pad.a = pad.b = pad.c = pad.d = false;
	if (b.phase !== 'fight' || me.state === 'dead' || me.state === 'out') {
		bot.x = 0;
		bot.press = 0;
		bot.string = 0;
		bot.guardFor = 0;
		bot.downFor = 0;
		bot.aimFor = 0;
		if (bot.upFor > 0) bot.upFor = 0;
		bot.upFor -= STEP;
		return pad;
	}

	// out past the end of the wall: nothing else matters, and it is looked at every step
	if (!me.grounded && !overWalk(me.x)) {
		wayBack(bot, me, pad);
		return pad;
	}

	bot.think -= STEP;
	if (bot.think <= 0) {
		bot.think = (0.24 - 0.13 * bot.skill) * (0.7 + bot.rnd() * 0.6);
		if (bot.only) bot.x = 0;
		else decide(bot, b, me, foe);
	}

	pad.x = bot.x;
	bot.upFor -= STEP;
	if (bot.guardFor > 0) {
		bot.guardFor -= STEP;
		pad.d = true;
		pad.x = 0;
	}
	if (bot.upFor > 0) pad.y = 1;
	else if (bot.downFor > 0) {
		bot.downFor -= STEP;
		pad.y = -1;
	}
	if (bot.aimFor > 0) {
		bot.aimFor -= STEP;
		pad.y = bot.aim;
	}
	if (bot.press) {
		if (bot.press === 1) pad.a = true;
		else if (bot.press === 2) pad.b = true;
		else pad.c = true;
		bot.press = 0;
	} else if (bot.string > 0) {
		bot.stringT -= STEP;
		if (bot.stringT <= 0) {
			pad.a = true;
			bot.string--;
			bot.stringT = 0.15 + bot.rnd() * 0.05;
		}
	}
	return pad;
}

/** Toward the wall; the jump when he starts to sink, the rising blow when there is nothing else left. */
function wayBack(bot: Bot, me: Fighter, pad: Pad): void {
	const toward = me.x < 0 ? 1 : -1;
	pad.x = toward;
	bot.x = toward;
	bot.guardFor = 0;
	bot.string = 0;
	bot.press = 0;
	bot.aimFor = 0;
	bot.downFor = 0;
	bot.upFor -= STEP;
	if (bot.upFor > 0) {
		pad.y = 1;
		return;
	}
	if (me.state !== 'free' || me.lag > 0) return;
	// the stick has to come back to the middle before it can be pushed up again
	if (bot.upFor > -0.035) return;
	if (me.vy > -3 && me.y > -0.5) return;
	const s = me.spec;
	const up = s.moves.rise.rise;
	const height = up ? (up.vy * up.vy) / (2 * s.gravity) : 0;
	if (me.jumps > 0) {
		if (me.y < 0.6) {
			bot.upFor = 0.2;
			pad.y = 1;
		}
		return;
	}
	if (!me.riseUsed && me.y < Math.min(-0.6, 2.2 - height)) {
		pad.y = 1;
		pad.c = true;
		bot.upFor = 0.1;
	}
}

/** Is a blow of his about to reach me? */
function threat(b: Bout, me: Fighter, foe: Fighter): boolean {
	const dx = me.x - foe.x;
	if (foe.state === 'attack' && foe.move && !foe.struck) {
		const m = foe.spec.moves[foe.move];
		let last = 0;
		for (const st of m.strikes) last = Math.max(last, st.to);
		if (foe.t <= last && dx * foe.face > -0.4 && Math.abs(dx) < 2.9 && Math.abs(me.y - foe.y) < 1.8) return true;
	}
	for (const sh of b.shots) {
		if (!sh.live || sh.by === me.slot) continue;
		const gap = me.x - sh.x;
		if (gap * sh.vx > 0 && Math.abs(gap) < 3.2 && Math.abs(sh.y - (me.y + 1)) < 1.3) return true;
	}
	return false;
}

function hit(bot: Bot, button: 1 | 2 | 3, face: number, aim: -1 | 0 | 1): void {
	bot.press = button;
	bot.x = face;
	bot.aim = aim;
	bot.aimFor = aim ? 0.1 : 0;
	bot.string = 0;
}

function hop(bot: Bot): void {
	if (bot.upFor < -0.035) bot.upFor = 0.24;
}

function decide(bot: Bot, b: Bout, me: Fighter, foe: Fighter): void {
	const r = bot.rnd;
	const k = bot.skill;
	const dx = foe.x - me.x;
	const adx = Math.abs(dx);
	const dy = foe.y - me.y;
	const dir = dx >= 0 ? 1 : -1;
	bot.x = 0;

	if (me.state === 'guard') {
		// hold it while the blow is still coming, then let go
		if (!threat(b, me, foe)) bot.guardFor = Math.min(bot.guardFor, 0.03);
		return;
	}

	// a slip now and then, more for a novice
	if (r() > 0.76 + 0.24 * k) return;

	const away = foe.state === 'dead' || foe.state === 'out';
	if (away || foe.safe > 0.35) {
		// nobody to hit: take the middle of the walk, or keep clear of one who cannot be hurt yet
		if (me.grounded && !PLATS[me.on].solid) {
			bot.downFor = 0.2;
			return;
		}
		const to = away ? 0 : clamp(foe.x - dir * 6.5, WALK.x0 + 2.5, WALK.x1 - 2.5);
		if (Math.abs(to - me.x) > 0.9) bot.x = to > me.x ? 1 : -1;
		return;
	}

	if (me.grounded && threat(b, me, foe) && r() < 0.18 + 0.6 * k) {
		// Gyebek sometimes answers a blow with the one that cannot be stopped
		if (me.id === 'gyebek' && adx < 2.3 && foe.state === 'attack' && r() < 0.3) hit(bot, 3, dir, 0);
		else bot.guardFor = 0.22 + r() * 0.3;
		return;
	}

	// he is out past the end of the wall: wait for him at the lip
	if (!foe.grounded && !overWalk(foe.x)) {
		const post = foe.x < 0 ? WALK.x0 + 1.1 : WALK.x1 - 1.1;
		if (me.grounded && !PLATS[me.on].solid) {
			bot.downFor = 0.2;
			bot.x = post > me.x ? 1 : -1;
			return;
		}
		if (Math.abs(post - me.x) > 0.7) {
			bot.x = post > me.x ? 1 : -1;
			return;
		}
		const out = foe.x < 0 ? -1 : 1;
		if (adx < 2.4 && dy > -1.3 && dy < 1.7) hit(bot, 2, out, r() < 0.35 ? -1 : 0);
		else if (me.id === 'jumong' && adx < 13 && dy > -3 && r() < 0.4) hit(bot, 3, out, dy > 2.5 ? 1 : 0);
		else if (me.id === 'gesomun' && adx < 9 && Math.abs(dy) < 1.2 && !bladeOut(b, me.slot) && r() < 0.4) hit(bot, 3, out, 0);
		else bot.x = out * 0.01;
		return;
	}

	// his guard is broken: the hardest thing there is
	if (foe.state === 'broken' && me.grounded && Math.abs(dy) < 1) {
		if (adx > 1.5) bot.x = dir;
		else hit(bot, me.id === 'gyebek' ? 3 : 2, dir, 0);
		return;
	}

	// he is above me
	if (dy > 1.3) {
		if (me.grounded && !foe.grounded && adx < 1.1 && dy < 3.3) {
			hit(bot, me.id === 'yushin' && r() < 0.4 ? 3 : 2, dir, 1);
			return;
		}
		if (!me.grounded) {
			bot.x = adx > 0.5 ? dir : 0;
			if (me.vy < 0 && me.jumps > 0 && adx < 3 && dy > 1.5) hop(bot);
			return;
		}
		if (adx > 2.6) bot.x = dir;
		else {
			// under his board: up through it
			hop(bot);
			bot.x = adx > 0.5 ? dir : 0;
		}
		return;
	}

	// he is below me
	if (dy < -1.3 && me.grounded) {
		if (!PLATS[me.on].solid && adx < 3.5) {
			bot.downFor = 0.2;
			bot.x = adx > 0.6 ? dir : 0;
		} else bot.x = dir;
		return;
	}

	if (!me.grounded) {
		bot.x = adx > 0.5 ? dir : 0;
		if (adx < 0.9 && dy < -0.5 && dy > -2.4 && r() < 0.5) hit(bot, 2, dir, -1);
		else if (adx < 1.5 && Math.abs(dy) < 1.3) hit(bot, 1, dir, 0);
		return;
	}

	if (adx > 1.75) {
		// what can be done from here
		if (me.id === 'jumong' && adx > 4.5 && r() < 0.3) {
			hit(bot, 3, dir, adx > 11 ? 1 : 0);
			return;
		}
		if (me.id === 'gesomun' && adx > 3 && adx < 9.5 && Math.abs(dy) < 1 && !bladeOut(b, me.slot) && r() < 0.3) {
			hit(bot, 3, dir, 0);
			return;
		}
		bot.x = dir;
		// never run off the end of the walk
		if (me.on === 0 && ((dir > 0 && me.x > WALK.x1 - 0.7) || (dir < 0 && me.x < WALK.x0 + 0.7))) bot.x = 0;
		// come in over the top now and then
		if (adx < 5 && adx > 2.6 && r() < 0.07) hop(bot);
		return;
	}

	// in reach
	const roll = r();
	const strong = foe.damage > 75 ? 0.32 : 0.12;
	if (roll < strong) hit(bot, 2, dir, 0);
	else if (roll < strong + 0.1) hit(bot, 2, dir, -1);
	else if (roll < strong + 0.18 && (me.id === 'yushin' || me.id === 'gyebek')) hit(bot, 3, dir, 0);
	else if (roll < 0.92) {
		hit(bot, 1, dir, 0);
		bot.string = 2;
		bot.stringT = 0.16;
	} else bot.guardFor = 0.25;
}
