/**
 * The four who fight on the wall, as numbers: how each runs and jumps, and every blow they have.
 * No three.js here. The rules read the timings and the reach; the figures read which clip to play
 * and how fast, so the picture and the hit stay the same thing.
 *
 * A blow's place is given facing right, from the fighter's feet: `x` forward, `y` up, `r` its radius.
 * `angle` is degrees above the horizon, away from the striker. Times are seconds from the press.
 */

export type FighterId = 'yushin' | 'gyebek' | 'gesomun' | 'jumong';

export const ROSTER: readonly FighterId[] = ['yushin', 'gyebek', 'gesomun', 'jumong'];

export type MoveId = 'q1' | 'q2' | 'q3' | 'airq' | 'side' | 'up' | 'down' | 'spike' | 'special' | 'rise';

export type Strike = {
	from: number;
	to: number;
	x: number;
	y: number;
	r: number;
	dmg: number;
	/** The throw at no damage at all, in metres a second. */
	base: number;
	/** What each point of damage adds to it. */
	growth: number;
	angle: number;
};

export type Move = {
	/** Seconds until the fighter is free again. */
	total: number;
	strikes: Strike[];
	/** The quick string: from `cancel` on, another press goes on to `next`. */
	cancel?: number;
	next?: MoveId;
	/** A step into the blow. */
	lunge?: { at: number; vx: number };
	/** The way back: thrown upward at `at`. Once in each time off the ground. */
	rise?: { at: number; vy: number; vx: number; steer: number };
	/** Between these two times a blow hurts but does not move him. */
	armour?: [number, number];
	/** Something let fly at this time. */
	shot?: { at: number; kind: 'blade' | 'arrow' };
	/** Which of the cast's clips shows it (or one of this game's own), and how fast it plays. */
	clip: string;
	rate: number;
	/** A strong blow: the blade leaves a trail, and the sound is the heavy one. */
	strong?: boolean;
};

export type Spec = {
	id: FighterId;
	en: string;
	ko: string;
	/** One line under the name when choosing. */
	note: { en: string; ko: string };
	/** The colour of this fighter's plate, trail and marker. */
	tint: string;
	/** The site's leitmotif for the bout, if this one is the player. */
	motif: string;
	/** A heavier fighter is thrown less far. Yushin is 1. */
	weight: number;
	run: number;
	air: number;
	jump: number;
	jump2: number;
	gravity: number;
	/** The fastest he falls. */
	fall: number;
	moves: Record<MoveId, Move>;
};

/* ------------------------------------------------------------------ the tuning the whole game hangs on */

/**
 * The strong blow to the side, on the all-rounder. With the wear in `rules.ts` (`KB_DECAY`) these
 * two put its kill near 100 at the edge of the walk and near 150 in the middle of it; the tests hold
 * them there.
 */
export const BASE = 3.3;
export const GROWTH = 0.205;

const s = (from: number, to: number, x: number, y: number, r: number, dmg: number, base: number, growth: number, angle: number): Strike => ({ from, to, x, y, r, dmg, base, growth, angle });

/* ------------------------------------------------------------------ the swordsmen share a shape */

type Tune = {
	/** Longer arms and blade. */
	reach: number;
	/** Slower hands: every time is multiplied by this. */
	slow: number;
	/** Harder blows. */
	dmg: number;
	/** How much further the strong blows throw. */
	power: number;
};

/** The blows a man with a sword has, bent to the man. */
function sword(t: Tune): Omit<Record<MoveId, Move>, 'special' | 'rise'> {
	const k = t.slow;
	const d = (n: number) => Math.round(n * t.dmg);
	const R = t.reach;
	return {
		q1: { total: 0.24 * k, cancel: 0.13 * k, next: 'q2', lunge: { at: 0.02, vx: 2.4 }, clip: 'slash1', rate: 1.72 / k, strikes: [s(0.07 * k, 0.14 * k, 0.95 * R, 1.1, 0.62, d(3), 3.4, 0.012, 18)] },
		q2: { total: 0.26 * k, cancel: 0.14 * k, next: 'q3', lunge: { at: 0.02, vx: 2.4 }, clip: 'slash2', rate: 1.62 / k, strikes: [s(0.07 * k, 0.14 * k, 1.0 * R, 1.15, 0.66, d(3), 3.4, 0.012, 18)] },
		q3: { total: 0.36 * k, lunge: { at: 0.03, vx: 5 }, clip: 'thrust', rate: 1.3 / k, strikes: [s(0.1 * k, 0.19 * k, 1.2 * R, 1.05, 0.7, d(5), 9.5, 0.085 * t.power, 34)] },
		airq: { total: 0.32 * k, clip: 'slash1', rate: 1.35 / k, strikes: [s(0.06 * k, 0.22 * k, 0.8 * R, 0.95, 0.78, d(6), 7.5, 0.07 * t.power, 42)] },
		side: { total: 0.52 * k, strong: true, lunge: { at: 0.16 * k, vx: 3.2 }, clip: 'heavy', rate: 1.5 / k, strikes: [s(0.24 * k, 0.34 * k, 1.3 * R, 1.05, 0.85, d(14), BASE, GROWTH * t.power, 38)] },
		up: { total: 0.46 * k, strong: true, clip: 'upcut', rate: 1 / k, strikes: [s(0.15 * k, 0.27 * k, 0.3 * R, 2.1, 0.95, d(12), BASE * 0.95, GROWTH * 1.08 * t.power, 86)] },
		down: {
			total: 0.48 * k,
			strong: true,
			clip: 'reap',
			rate: 1 / k,
			strikes: [s(0.15 * k, 0.25 * k, 1.05 * R, 0.4, 0.7, d(10), 8.5, 0.11 * t.power, 24), s(0.19 * k, 0.29 * k, -0.95 * R, 0.4, 0.7, d(10), 8.5, 0.11 * t.power, 24)]
		},
		spike: { total: 0.5 * k, strong: true, clip: 'spike', rate: 1 / k, strikes: [s(0.2 * k, 0.31 * k, 0.45 * R, -0.15, 0.85, d(12), 9, 0.1 * t.power, -72)] }
	};
}

/* ------------------------------------------------------------------ the four */

const yushinRise: Move = {
	total: 0.6,
	strong: true,
	rise: { at: 0.05, vy: 19.5, vx: 3.5, steer: 2.5 },
	clip: 'risecut',
	rate: 1,
	strikes: [s(0.05, 0.38, 0.55, 1.5, 0.95, 9, 11, 0.095, 76)]
};

export const SPECS: Record<FighterId, Spec> = {
	yushin: {
		id: 'yushin',
		en: 'Kim Yushin',
		ko: '김유신',
		note: { en: 'The all-rounder. His special is a rising cut, and his way back.', ko: '고루 갖춘 장수. 특기는 솟구쳐 베기, 돌아오는 길이기도 합니다.' },
		tint: '#8fbcff',
		motif: 'yushin',
		weight: 1,
		run: 12.2,
		air: 6.6,
		jump: 17,
		jump2: 15.5,
		gravity: 40,
		fall: 22,
		moves: { ...sword({ reach: 1, slow: 1, dmg: 1, power: 1 }), special: yushinRise, rise: yushinRise }
	},
	gyebek: {
		id: 'gyebek',
		en: 'Gyebek',
		ko: '계백',
		note: { en: 'Slow and heavy. His special is a blow nothing can knock him out of.', ko: '느리고 무겁습니다. 특기는 맞아도 꺾이지 않는 일격.' },
		tint: '#ff9a7a',
		motif: 'gyebek',
		weight: 1.24,
		run: 10.2,
		air: 5.6,
		jump: 17.8,
		jump2: 15,
		gravity: 44,
		fall: 25,
		moves: {
			...sword({ reach: 1.08, slow: 1.18, dmg: 1.2, power: 1.06 }),
			special: {
				total: 0.86,
				strong: true,
				armour: [0.08, 0.56],
				lunge: { at: 0.34, vx: 4.5 },
				clip: 'heavy',
				rate: 0.91,
				strikes: [s(0.45, 0.56, 1.45, 1.0, 1.0, 22, BASE * 1.2, GROWTH * 1.12, 40)]
			},
			rise: {
				total: 0.66,
				strong: true,
				rise: { at: 0.12, vy: 17.6, vx: 4.5, steer: 2 },
				clip: 'risecut',
				rate: 0.9,
				strikes: [s(0.12, 0.42, 0.6, 1.3, 1.0, 10, 10, 0.1, 62)]
			}
		}
	},
	gesomun: {
		id: 'gesomun',
		en: 'Yeon Gesomun',
		ko: '연개소문',
		note: { en: 'Five swords. His special throws one across the wall, and it comes back.', ko: '칼 다섯 자루. 특기로 한 자루를 성벽 끝까지 던지고, 칼은 돌아옵니다.' },
		tint: '#ff5a4d',
		motif: 'gesomun',
		weight: 1.03,
		run: 11.7,
		air: 6.4,
		jump: 17,
		jump2: 15.2,
		gravity: 40,
		fall: 22,
		moves: {
			...sword({ reach: 1.05, slow: 1.04, dmg: 1, power: 0.97 }),
			special: { total: 0.46, shot: { at: 0.2, kind: 'blade' }, clip: 'throw', rate: 1.09, strikes: [] },
			rise: {
				total: 0.6,
				strong: true,
				rise: { at: 0.08, vy: 18.8, vx: 3, steer: 3 },
				clip: 'whirl',
				rate: 1,
				strikes: [s(0.08, 0.45, 0, 1.0, 1.15, 8, 10, 0.09, 80)]
			}
		}
	},
	jumong: {
		id: 'jumong',
		en: 'Jumong',
		ko: '주몽',
		note: { en: 'Light and quick, and thrown far. His special is an arrow that arcs.', ko: '가볍고 빠르지만 멀리 날아갑니다. 특기는 휘어 떨어지는 화살.' },
		tint: '#ffd27a',
		motif: 'jumong',
		weight: 0.84,
		run: 14.2,
		air: 7.6,
		jump: 17.6,
		jump2: 16.5,
		gravity: 37,
		fall: 20,
		moves: {
			// no sword: the feet, and the horn bow swung like a staff
			q1: { total: 0.22, cancel: 0.12, next: 'q2', lunge: { at: 0.02, vx: 2.6 }, clip: 'kick', rate: 1.82, strikes: [s(0.06, 0.13, 0.9, 0.95, 0.6, 3, 3.4, 0.012, 18)] },
			q2: { total: 0.24, cancel: 0.13, next: 'q3', lunge: { at: 0.02, vx: 2.6 }, clip: 'bowcut', rate: 1.7, strikes: [s(0.06, 0.13, 0.95, 1.15, 0.64, 3, 3.4, 0.012, 18)] },
			q3: { total: 0.32, lunge: { at: 0.03, vx: 5.5 }, clip: 'kick', rate: 1.25, strikes: [s(0.09, 0.18, 1.05, 1.0, 0.68, 4, 9.5, 0.08, 34)] },
			airq: { total: 0.28, clip: 'kick', rate: 1.45, strikes: [s(0.05, 0.2, 0.75, 0.8, 0.75, 5, 7.5, 0.065, 42)] },
			side: { total: 0.46, strong: true, lunge: { at: 0.14, vx: 3.6 }, clip: 'bowsmash', rate: 1, strikes: [s(0.2, 0.3, 1.2, 1.05, 0.8, 11, BASE * 0.96, GROWTH * 0.9, 38)] },
			up: { total: 0.4, strong: true, clip: 'bowup', rate: 1, strikes: [s(0.13, 0.24, 0.3, 2.05, 0.9, 10, BASE * 0.95, GROWTH * 1.0, 86)] },
			down: {
				total: 0.42,
				strong: true,
				clip: 'reap',
				rate: 1.14,
				strikes: [s(0.13, 0.22, 1.0, 0.4, 0.68, 9, 8.5, 0.1, 24), s(0.17, 0.26, -0.9, 0.4, 0.68, 9, 8.5, 0.1, 24)]
			},
			spike: { total: 0.44, strong: true, clip: 'stomp', rate: 1, strikes: [s(0.16, 0.28, 0.3, -0.2, 0.8, 10, 9, 0.095, -72)] },
			special: { total: 0.5, shot: { at: 0.27, kind: 'arrow' }, clip: 'shoot', rate: 1.2, strikes: [] },
			rise: {
				total: 0.5,
				rise: { at: 0.04, vy: 21.5, vx: 4.5, steer: 3.5 },
				clip: 'vault',
				rate: 1,
				strikes: [s(0.04, 0.3, 0.4, 1.4, 0.8, 5, 8, 0.07, 70)]
			}
		}
	}
};

/** What a thing let fly does when it lands. */
export const SHOTS = {
	/** Yeon Gesomun's blade: out along the wall, then home to his hand. It strikes once each way. */
	blade: { r: 0.55, dmg: 6, back: 5, base: 6, growth: 0.05, angle: 30, speed: 21, slow: 27, home: 23, life: 3.2 },
	/** Jumong's arrow: fast, and it falls. */
	arrow: { r: 0.3, dmg: 7, back: 0, base: 5.5, growth: 0.055, angle: 26, speed: 25, slow: 0, home: 0, life: 3, gravity: 20 }
} as const;
