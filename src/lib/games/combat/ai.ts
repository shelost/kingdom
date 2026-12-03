import { idle, type Fighter, type Intent } from './fighter';

/**
 * A mind for a fighter the player does not hold. It sees what a person would see (the other's
 * wind-up, never the button) and answers after a human delay, so a blow can always be landed on it
 * and a guard can always be broken. Three levels change how quick and how sure it is, not its rules.
 */

export type AiLevel = 'easy' | 'normal' | 'hard';

type Temper = {
	/** Seconds before it answers a blow it has seen begin. */
	react: number;
	block: number;
	/** Of the blocks, how many are timed to turn the blow. */
	parry: number;
	/** How often it slips a heavy blow instead. */
	slip: number;
	/** Blows begun per second when in reach. */
	press: number;
	combo: number;
	heavy: number;
	/** How surely it strikes someone who is open. */
	punish: number;
	pace: number;
};

const TEMPER: Record<AiLevel, Temper> = {
	easy: { react: 0.36, block: 0.3, parry: 0, slip: 0.12, press: 0.6, combo: 1.4, heavy: 0.12, punish: 0.4, pace: 0.75 },
	normal: { react: 0.24, block: 0.55, parry: 0.1, slip: 0.3, press: 1.0, combo: 2.2, heavy: 0.2, punish: 0.75, pace: 0.9 },
	hard: { react: 0.15, block: 0.8, parry: 0.3, slip: 0.5, press: 1.5, combo: 3, heavy: 0.24, punish: 0.95, pace: 1 }
};

export type Ai = {
	/** What it wants to do this frame. */
	think(dt: number, me: Fighter, foe: Fighter): Intent;
	reset(): void;
};

export function makeDuelAi(level: AiLevel = 'normal', random: () => number = Math.random): Ai {
	const T = TEMPER[level];
	const out = idle();
	let seen: unknown = null;
	let answerIn = -1;
	let answer: 'guard' | 'slip' | 'none' = 'none';
	let guardFor = 0;
	let wait = 0.6 + random() * 0.6;
	let follow = 0;
	let side = random() < 0.5 ? 1 : -1;
	let sideFor = 1.5;
	let backFor = 0;

	return {
		reset() {
			seen = null;
			answerIn = -1;
			guardFor = 0;
			wait = 0.5 + random() * 0.7;
			follow = 0;
			backFor = 0;
		},
		think(dt, me, foe) {
			out.mx = out.mz = 0;
			out.light = out.heavy = out.dodge = false;
			out.guard = false;
			if (!me.alive || !foe.alive || me.state === 'won') return out;

			const dx = foe.pos.x - me.pos.x;
			const dz = foe.pos.z - me.pos.z;
			const dist = Math.hypot(dx, dz) || 1e-3;
			const nx = dx / dist;
			const nz = dz / dist;
			const reach = me.actor.reach + 0.2;
			const free = me.state === 'free' || me.state === 'guard';

			/* ---- see a blow begin, and decide (once) how to meet it */
			const coming = foe.move;
			if (coming && coming !== seen && dist < foe.actor.reach + 1.6) {
				seen = coming;
				const r = random();
				if (coming.heavy && r < T.slip) answer = 'slip';
				else if (r < T.block) answer = 'guard';
				else answer = 'none';
				// a turned blow is a guard raised late on purpose
				const late = answer === 'guard' && !coming.heavy && random() < T.parry ? Math.max(0, coming.start - 0.08) : T.react * (0.8 + random() * 0.4);
				answerIn = late;
			}
			if (!coming) seen = null;
			if (answerIn >= 0) {
				answerIn -= dt;
				if (answerIn < 0 && free) {
					if (answer === 'guard') guardFor = 0.5;
					else if (answer === 'slip') {
						out.dodge = true;
						// out of the line, to one side and a little back
						out.mx = -nz * side - nx * 0.4;
						out.mz = nx * side - nz * 0.4;
						return out;
					}
				}
			}
			if (guardFor > 0) {
				guardFor -= dt;
				// hold while the blow is still coming
				if (coming) guardFor = Math.max(guardFor, 0.12);
				out.guard = true;
				return out;
			}

			/* ---- carry on a string of blows already begun */
			if (me.state === 'attack') {
				const m = me.move;
				if (follow > 0 && m?.cancel !== undefined && me.time >= m.cancel - 0.06) {
					out.light = true;
					follow--;
				}
				return out;
			}
			if (!free) return out;

			/* ---- when the guard is nearly gone, give ground */
			if (me.guard < me.spec.guard * 0.22 && backFor <= 0) backFor = 0.9;
			if (backFor > 0) {
				backFor -= dt;
				out.mx = -nx * 0.9 - nz * side * 0.4;
				out.mz = -nz * 0.9 + nx * side * 0.4;
				return out;
			}

			/* ---- strike the one who is open */
			const open = foe.state === 'stagger' || foe.state === 'hit' || (foe.state === 'attack' && foe.move != null && foe.time > foe.move.end);
			wait -= dt;
			if (dist <= reach) {
				if (open && random() < T.punish * dt * 12) {
					if (foe.state === 'stagger' && random() < 0.6) out.heavy = true;
					else {
						out.light = true;
						follow = Math.round(T.combo);
					}
					wait = 0.5 / T.press + random() * 0.5;
					return out;
				}
				if (wait <= 0 && !foe.safe) {
					if (random() < T.heavy) out.heavy = true;
					else {
						out.light = true;
						follow = Math.max(0, Math.round(T.combo - 1 + (random() - 0.5) * 1.6));
					}
					wait = 0.7 / T.press + random() * (1.1 / T.press);
					return out;
				}
			}

			/* ---- footwork: close to reach, then circle just inside it */
			sideFor -= dt;
			if (sideFor <= 0) {
				side = random() < 0.5 ? 1 : -1;
				sideFor = 1 + random() * 1.8;
			}
			let along = 0;
			if (dist > reach * 0.95) along = 1;
			else if (dist < reach * 0.74) along = -0.7;
			const around = dist < reach * 1.6 ? 0.55 : 0.15;
			out.mx = (nx * along - nz * side * around) * T.pace;
			out.mz = (nz * along + nx * side * around) * T.pace;
			return out;
		}
	};
}
