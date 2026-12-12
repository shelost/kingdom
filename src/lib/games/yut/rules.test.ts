import { describe, expect, it } from 'vitest';
import {
	BANG,
	CHAM,
	DWITMO,
	FLAT_CHANCE,
	HOME,
	JJIMO,
	MO,
	PIECES,
	STATIONS,
	WAITING,
	afterMove,
	afterThrow,
	cast,
	castOf,
	choose,
	homeCount,
	land,
	movesFor,
	newGame,
	odds,
	piecesAt,
	preview,
	road,
	stepsFor,
	stepsHome,
	threatened,
	units,
	weigh,
	type Side,
	type State,
	type Steps
} from './rules';

const H = HOME;

/**
 * Where a piece stops from every station for every throw, written out by hand from the board (not
 * from the code): do, gae, geol, yut, mo. This is the table yut engines get wrong.
 */
const LANDS: Record<number, [number, number, number, number, number]> = {
	[WAITING]: [1, 2, 3, 4, 5],
	// stopped on chammeogi after the round: any throw takes it out
	0: [H, H, H, H, H],
	// the first side
	1: [2, 3, 4, 5, 6],
	2: [3, 4, 5, 6, 7],
	3: [4, 5, 6, 7, 8],
	4: [5, 6, 7, 8, 9],
	// mo: the short road in
	5: [20, 21, 22, 23, 24],
	// the second side
	6: [7, 8, 9, 10, 11],
	7: [8, 9, 10, 11, 12],
	8: [9, 10, 11, 12, 13],
	9: [10, 11, 12, 13, 14],
	// dwitmo: the short road in, through the centre and out to chammeogi
	10: [25, 26, 22, 27, 28],
	// the third side
	11: [12, 13, 14, 15, 16],
	12: [13, 14, 15, 16, 17],
	13: [14, 15, 16, 17, 18],
	14: [15, 16, 17, 18, 19],
	// jjimo: no short road from the third corner
	15: [16, 17, 18, 19, 0],
	// the last side, and home
	16: [17, 18, 19, 0, H],
	17: [18, 19, 0, H, H],
	18: [19, 0, H, H, H],
	19: [0, H, H, H, H],
	// mo's arm: over the centre and straight on to jjimo
	20: [21, 22, 23, 24, 15],
	21: [22, 23, 24, 15, 16],
	// stopped on the centre: out to chammeogi
	22: [27, 28, 0, H, H],
	23: [24, 15, 16, 17, 18],
	24: [15, 16, 17, 18, 19],
	// dwitmo's arm: over the centre and straight on to chammeogi
	25: [26, 22, 27, 28, 0],
	26: [22, 27, 28, 0, H],
	27: [28, 0, H, H, H],
	28: [0, H, H, H, H]
};

/** A small repeatable random stream for the tests. */
function stream(seed: number): () => number {
	let a = seed >>> 0 || 1;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** A position set down by hand: where each side's pieces stand, whose turn, and what is banked. */
function position(mine: number[], theirs: number[], bank: Steps[] = [], turn: Side = 0): State {
	const s = newGame(turn);
	const fill = (list: number[]) => [...list, ...Array(PIECES).fill(WAITING)].slice(0, PIECES);
	s.pos[turn] = fill(mine);
	s.pos[turn === 0 ? 1 : 0] = fill(theirs);
	s.bank = [...bank];
	s.throws = bank.length ? 0 : 1;
	s.phase = bank.length ? 'move' : 'throw';
	return s;
}

describe('the roads', () => {
	it('has a row in the table for every place a piece can stand', () => {
		expect(Object.keys(LANDS)).toHaveLength(STATIONS + 1);
	});

	it('stops in the right place from every station for every throw', () => {
		for (const [from, row] of Object.entries(LANDS)) {
			for (let steps = 1; steps <= 5; steps++) {
				expect(land(Number(from), steps), `from ${from} by ${steps}`).toBe(row[steps - 1]);
			}
		}
	});

	it('passes the stations between in order', () => {
		for (const from of Object.keys(LANDS).map(Number)) {
			for (let steps = 1; steps <= 5; steps++) {
				// each longer road begins with the shorter one: a piece never jumps
				const long = road(from, steps);
				const short = road(from, steps - 1);
				expect(long.slice(0, short.length)).toEqual(short);
			}
		}
		expect(road(WAITING, 5)).toEqual([1, 2, 3, 4, 5]);
		expect(road(18, 3)).toEqual([19, 0, H]);
	});

	it('keeps to the edge when it only passes a corner', () => {
		expect(road(4, 3)).toEqual([5, 6, 7]);
		expect(road(3, 5)).toEqual([4, 5, 6, 7, 8]);
		expect(road(9, 2)).toEqual([10, 11]);
		expect(road(8, 5)).toEqual([9, 10, 11, 12, 13]);
		expect(road(14, 3)).toEqual([15, 16, 17]);
	});

	it('turns in from a corner it stopped on', () => {
		expect(road(MO, 3)).toEqual([20, 21, BANG]);
		expect(road(DWITMO, 3)).toEqual([25, 26, BANG]);
		// the third corner has no road in: the arm that meets it is the way out of the centre
		expect(road(JJIMO, 2)).toEqual([16, 17]);
	});

	it('goes straight over the centre, each arm its own way', () => {
		expect(road(MO, 5)).toEqual([20, 21, BANG, 23, 24]);
		expect(road(20, 5)).toEqual([21, BANG, 23, 24, JJIMO]);
		expect(road(21, 2)).toEqual([BANG, 23]);
		expect(road(DWITMO, 5)).toEqual([25, 26, BANG, 27, 28]);
		expect(road(25, 5)).toEqual([26, BANG, 27, 28, CHAM]);
		expect(road(26, 2)).toEqual([BANG, 27]);
	});

	it('turns for home from the centre when it stopped there, whichever arm it came down', () => {
		expect(land(21, 1)).toBe(BANG);
		expect(land(26, 1)).toBe(BANG);
		expect(road(BANG, 3)).toEqual([27, 28, CHAM]);
		expect(road(BANG, 4)).toEqual([27, 28, CHAM, H]);
	});

	it('comes out of mo’s arm by jjimo and the last side', () => {
		expect(road(23, 5)).toEqual([24, JJIMO, 16, 17, 18]);
		expect(road(24, 5)).toEqual([JJIMO, 16, 17, 18, 19]);
	});

	it('is home only once past chammeogi', () => {
		expect(land(19, 1)).toBe(CHAM);
		expect(land(28, 1)).toBe(CHAM);
		expect(land(19, 2)).toBe(H);
		expect(land(28, 2)).toBe(H);
		// the road ends at home: a mo from next door does not run on
		expect(road(19, 5)).toEqual([CHAM, H]);
		expect(road(CHAM, 5)).toEqual([H]);
		expect(road(H, 3)).toEqual([]);
	});

	it('counts the steps home by each road', () => {
		expect(stepsHome(WAITING)).toBe(21);
		expect(stepsHome(1)).toBe(20);
		expect(stepsHome(MO)).toBe(12);
		expect(stepsHome(DWITMO)).toBe(7);
		expect(stepsHome(JJIMO)).toBe(6);
		expect(stepsHome(BANG)).toBe(4);
		expect(stepsHome(20)).toBe(11);
		expect(stepsHome(25)).toBe(6);
		expect(stepsHome(CHAM)).toBe(1);
		expect(stepsHome(H)).toBe(0);
	});

	it('gets home soonest by mo and the centre, and latest all the way round', () => {
		// mo, geol to the centre, geol to chammeogi, and one more to go out
		let at = WAITING;
		for (const k of [5, 3, 3, 1]) at = land(at, k);
		expect(at).toBe(H);
		// stepping over both corners and never stopping on one: twenty to reach chammeogi, one more to leave
		at = WAITING;
		let walked = 0;
		for (const k of [2, 2, 2, 2, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1]) {
			at = land(at, k);
			walked += k;
		}
		expect(at).toBe(CHAM);
		expect(walked).toBe(20);
		expect(land(at, 1)).toBe(H);
		// single steps all the way cannot do it: the fifth stops on mo and turns in
		at = WAITING;
		for (let i = 0; i < 6; i++) at = land(at, 1);
		expect(at).toBe(20);
	});
});

describe('the sticks', () => {
	it('names the throw by the flat sides showing', () => {
		expect([0, 1, 2, 3, 4].map(stepsFor)).toEqual([5, 1, 2, 3, 4]);
	});

	it('reads a throw off four sticks', () => {
		expect(cast(() => 0).steps).toBe(4);
		expect(cast(() => 0.99).steps).toBe(5);
		const seq = [0.1, 0.9, 0.9, 0.9];
		let i = 0;
		const one = cast(() => seq[i++]);
		expect(one.flats).toEqual([true, false, false, false]);
		expect(one.steps).toBe(1);
	});

	it('lays out four sticks for a throw asked for', () => {
		const rand = stream(7);
		for (const steps of [1, 2, 3, 4, 5] as Steps[]) {
			const c = castOf(steps, rand);
			expect(c.steps).toBe(steps);
			expect(stepsFor(c.flats.filter(Boolean).length)).toBe(steps);
		}
	});

	it('falls flat about six times in ten, which sets the odds', () => {
		expect(FLAT_CHANCE).toBeCloseTo(0.6);
		const o = odds();
		expect(o[1] + o[2] + o[3] + o[4] + o[5]).toBeCloseTo(1, 10);
		expect(o[1]).toBeCloseTo(0.1536, 4);
		expect(o[2]).toBeCloseTo(0.3456, 4);
		expect(o[3]).toBeCloseTo(0.3456, 4);
		expect(o[4]).toBeCloseTo(0.1296, 4);
		expect(o[5]).toBeCloseTo(0.0256, 4);
		// and a long run of throws comes out near them
		const rand = stream(642);
		const seen = [0, 0, 0, 0, 0, 0];
		const N = 40000;
		for (let i = 0; i < N; i++) seen[cast(rand).steps]++;
		for (const k of [1, 2, 3, 4, 5] as Steps[]) expect(Math.abs(seen[k] / N - o[k])).toBeLessThan(0.01);
	});
});

describe('a turn', () => {
	it('begins with one throw owed and nothing banked', () => {
		const s = newGame();
		expect(s.turn).toBe(0);
		expect(s.phase).toBe('throw');
		expect(s.throws).toBe(1);
		expect(movesFor(s)).toEqual([]);
		expect(units(s, 0)).toEqual([{ from: WAITING, pieces: [0] }]);
	});

	it('moves after a do, gae or geol', () => {
		for (const k of [1, 2, 3] as Steps[]) {
			const s = afterThrow(newGame(), k);
			expect(s.phase).toBe('move');
			expect(s.bank).toEqual([k]);
			expect(s.throws).toBe(0);
		}
	});

	it('throws again after a yut or a mo, and banks them all', () => {
		let s = afterThrow(newGame(), 4);
		expect(s.phase).toBe('throw');
		expect(s.throws).toBe(1);
		s = afterThrow(s, 5);
		expect(s.phase).toBe('throw');
		s = afterThrow(s, 2);
		expect(s.phase).toBe('move');
		expect(s.bank).toEqual([4, 5, 2]);
		expect(s.stats[0]).toMatchObject({ throws: 3, yuts: 1, mos: 1 });
	});

	it('spends banked throws one at a time, in any order, then passes the mat', () => {
		let s = afterThrow(afterThrow(afterThrow(newGame(), 4), 5), 2);
		// the gae first, though it fell last
		s = afterMove(s, { steps: 2, from: WAITING }).state;
		expect(s.pos[0]).toEqual([2, WAITING, WAITING, WAITING]);
		expect(s.bank).toEqual([4, 5]);
		expect(s.turn).toBe(0);
		expect(s.phase).toBe('move');
		s = afterMove(s, { steps: 5, from: 2 }).state;
		expect(s.pos[0][0]).toBe(7);
		s = afterMove(s, { steps: 4, from: WAITING }).state;
		expect(s.pos[0]).toEqual([7, 4, WAITING, WAITING]);
		expect(s.bank).toEqual([]);
		expect(s.turn).toBe(1);
		expect(s.phase).toBe('throw');
		expect(s.throws).toBe(1);
	});

	it('offers each banked throw on each piece or stack, and one waiting piece', () => {
		const s = position([3, 3, 9], [], [1, 3, 3]);
		expect(movesFor(s)).toEqual([
			{ steps: 1, from: WAITING },
			{ steps: 3, from: WAITING },
			{ steps: 1, from: 3 },
			{ steps: 3, from: 3 },
			{ steps: 1, from: 9 },
			{ steps: 3, from: 9 }
		]);
	});

	it('refuses a move out of turn or a throw that is not banked', () => {
		expect(() => afterMove(newGame(), { steps: 1, from: WAITING })).toThrow();
		expect(() => afterMove(position([4], [], [2]), { steps: 3, from: 4 })).toThrow();
		expect(() => afterMove(position([4], [], [2]), { steps: 2, from: 9 })).toThrow();
		expect(() => afterThrow(position([4], [], [2]), 1)).toThrow();
	});
});

describe('pieces', () => {
	it('stacks on its own and travels as one', () => {
		let s = position([3], [], [3]);
		const first = afterMove(s, { steps: 3, from: WAITING });
		expect(first.outcome.joined).toBe(true);
		expect(first.outcome.pieces).toEqual([1]);
		s = first.state;
		expect(piecesAt(s, 0, 3)).toEqual([0, 1]);
		// the other side throws and moves away
		s = afterMove(afterThrow(s, 1), { steps: 1, from: WAITING }).state;
		s = afterThrow(s, 2);
		expect(units(s, 0)).toEqual([
			{ from: WAITING, pieces: [2] },
			{ from: 3, pieces: [0, 1] }
		]);
		const both = afterMove(s, { steps: 2, from: 3 });
		expect(both.outcome.pieces).toEqual([0, 1]);
		expect(both.outcome.path).toEqual([4, MO]);
		expect(both.state.pos[0]).toEqual([MO, MO, WAITING, WAITING]);
	});

	it('takes what it lands on, sends it back to wait, and throws again', () => {
		const s = position([2], [5, 9], [3]);
		const { state, outcome } = afterMove(s, { steps: 3, from: 2 });
		expect(outcome.took).toEqual([0]);
		expect(outcome.again).toBe(true);
		expect(state.pos[1]).toEqual([WAITING, 9, WAITING, WAITING]);
		expect(state.pos[0][0]).toBe(MO);
		expect(state.turn).toBe(0);
		expect(state.phase).toBe('throw');
		expect(state.throws).toBe(1);
		expect(state.stats[0].taken).toBe(1);
	});

	it('takes a whole stack at once', () => {
		const s = position([2], [5, 5, 5], [3]);
		const { state, outcome } = afterMove(s, { steps: 3, from: 2 });
		expect(outcome.took).toEqual([0, 1, 2]);
		expect(state.pos[1]).toEqual([WAITING, WAITING, WAITING, WAITING]);
		expect(state.stats[0].taken).toBe(3);
	});

	it('does not take what it only passes', () => {
		const s = position([2], [3, 4], [3]);
		const { state, outcome } = afterMove(s, { steps: 3, from: 2 });
		expect(outcome.took).toEqual([]);
		expect(outcome.again).toBe(false);
		expect(state.pos[1].slice(0, 2)).toEqual([3, 4]);
		expect(state.turn).toBe(1);
	});

	it('keeps the rest of the bank when a take earns a throw', () => {
		const s = position([2], [4], [2, 3]);
		let { state } = afterMove(s, { steps: 2, from: 2 });
		expect(state.phase).toBe('throw');
		expect(state.bank).toEqual([3]);
		state = afterThrow(state, 1);
		expect(state.phase).toBe('move');
		expect(state.bank).toEqual([3, 1]);
		expect(state.turn).toBe(0);
	});

	it('earns one more throw, not two, for a take made with a yut or a mo', () => {
		let s = afterThrow(position([1], [5]), 4);
		expect(s.throws).toBe(1);
		s = afterThrow(s, 2);
		const yut = afterMove(s, { steps: 4, from: 1 });
		expect(yut.outcome.took).toEqual([0]);
		expect(yut.outcome.again).toBe(false);
		expect(yut.state.phase).toBe('move');
		expect(yut.state.throws).toBe(0);
		// some houses give both: the rule can be switched
		const house = afterMove(s, { steps: 4, from: 1 }, { stackBonus: true });
		expect(house.outcome.again).toBe(true);
		expect(house.state.phase).toBe('throw');
		// a take with the gae from the same bank earns its throw either way
		const gae = afterMove(position([3], [5], [4, 2]), { steps: 2, from: 3 });
		expect(gae.outcome.again).toBe(true);
	});

	it('takes a piece standing on chammeogi, and leaves the ones still waiting alone', () => {
		const s = position([19], [CHAM], [1]);
		const { state, outcome } = afterMove(s, { steps: 1, from: 19 });
		expect(outcome.took).toEqual([0]);
		expect(state.pos[1]).toEqual([WAITING, WAITING, WAITING, WAITING]);
		expect(state.pos[0][0]).toBe(CHAM);
	});

	it('stops on chammeogi without being home, and any throw then takes it out', () => {
		let s = position([19, H, H, H], [], [1]);
		const stop = afterMove(s, { steps: 1, from: 19 });
		expect(stop.outcome.home).toBe(false);
		expect(stop.outcome.won).toBe(false);
		expect(homeCount(stop.state, 0)).toBe(3);
		s = position([CHAM, H, H, H], [], [1]);
		const out = afterMove(s, { steps: 1, from: CHAM });
		expect(out.outcome.home).toBe(true);
		expect(out.outcome.won).toBe(true);
	});

	it('goes home as a stack and counts every piece', () => {
		const s = position([28, 28, H], [], [2]);
		const { state, outcome } = afterMove(s, { steps: 2, from: 28 });
		expect(outcome.pieces).toEqual([0, 1]);
		expect(outcome.path).toEqual([CHAM, H]);
		expect(homeCount(state, 0)).toBe(3);
		expect(outcome.won).toBe(false);
		expect(state.turn).toBe(1);
	});

	it('wins with the fourth piece home, and the game stops there', () => {
		const s = position([27, H, H, H], [3], [5, 2]);
		const { state, outcome } = afterMove(s, { steps: 5, from: 27 });
		expect(outcome.won).toBe(true);
		expect(state.phase).toBe('over');
		expect(state.winner).toBe(0);
		expect(state.bank).toEqual([]);
		expect(movesFor(state)).toEqual([]);
		expect(() => afterThrow(state, 1)).toThrow();
	});

	it('says what a move would do without making it', () => {
		const s = position([2], [5], [3]);
		const o = preview(s, { steps: 3, from: 2 });
		expect(o).toMatchObject({ side: 0, to: MO, took: [0], joined: false, home: false, again: true, won: false });
		expect(s.pos[1][0]).toBe(5);
	});
});

describe('the plain opponent', () => {
	it('knows what the other side can reach', () => {
		const s = position([2], [20]);
		expect(threatened(s, 0, 5)).toBe(true);
		expect(threatened(s, 0, 8)).toBe(false);
		// a waiting piece reaches the first five stations
		expect(threatened(s, 0, 1)).toBe(true);
		// from mo's arm the centre is two away, and jjimo five
		expect(threatened(s, 1, BANG)).toBe(true);
		expect(threatened(s, 1, JJIMO)).toBe(true);
		expect(threatened(s, 1, 27)).toBe(false);
	});

	it('takes a piece before anything else', () => {
		// the gae would go home; the geol takes
		const s = position([28, 6], [9], [2, 3]);
		expect(choose(s)).toEqual({ steps: 3, from: 6 });
	});

	it('goes home when there is nothing to take', () => {
		const s = position([27, 6], [], [3]);
		expect(choose(s)).toEqual({ steps: 3, from: 27 });
	});

	it('joins its own where it cannot be reached, and not where it can', () => {
		// 12 is out of reach of a piece on 14 and of the ones waiting
		const safe = position([9, 12], [14], [3]);
		expect(choose(safe)).toEqual({ steps: 3, from: 9 });
		// with the other side two behind, joining there is no better than running
		const risky = position([9, 12], [11], [3]);
		const join = weigh(risky, { steps: 3, from: 9 });
		expect(join).toBeLessThan(weigh(safe, { steps: 3, from: 9 }));
		expect(join).toBeLessThan(4000);
	});

	it('stops on a corner or the centre for the short road', () => {
		expect(choose(position([2, 14], [], [3]))).toEqual({ steps: 3, from: 2 });
		expect(choose(position([7, 14], [], [3]))).toEqual({ steps: 3, from: 7 });
		expect(choose(position([20, 14], [], [2]))).toEqual({ steps: 2, from: 20 });
	});

	it('otherwise runs the piece furthest along', () => {
		const s = position([7, 12], [], [1]);
		expect(choose(s)).toEqual({ steps: 1, from: 12 });
		// a piece on the last arm is ahead of one on the last side
		expect(choose(position([17, 27], [], [1]))).toEqual({ steps: 1, from: 27 });
	});

	it('has no move to offer when it is not time to move', () => {
		expect(choose(newGame())).toBeNull();
	});

	it('plays whole games against itself to an end, and never breaks the board', () => {
		const wins = [0, 0];
		let longest = 0;
		for (let game = 0; game < 300; game++) {
			const rand = stream(1000 + game);
			let s = newGame((game % 2) as Side);
			let plies = 0;
			while (s.phase !== 'over') {
				if (++plies > 5000) throw new Error(`game ${game} did not end`);
				if (s.phase === 'throw') {
					expect(s.throws).toBeGreaterThan(0);
					s = afterThrow(s, cast(rand).steps);
				} else {
					expect(s.bank.length).toBeGreaterThan(0);
					expect(s.throws).toBe(0);
					const m = choose(s)!;
					expect(m).not.toBeNull();
					s = afterMove(s, m).state;
				}
				// a station never holds both sides, and every piece is somewhere a piece can be
				const held = new Map<number, Side>();
				for (const side of [0, 1] as Side[]) {
					expect(s.pos[side]).toHaveLength(PIECES);
					for (const p of s.pos[side]) {
						expect(p === WAITING || p === H || (p >= 0 && p < STATIONS)).toBe(true);
						if (p < 0 || p === H) continue;
						expect(held.get(p) ?? side).toBe(side);
						held.set(p, side);
					}
				}
			}
			expect(homeCount(s, s.winner!)).toBe(PIECES);
			wins[s.winner!]++;
			longest = Math.max(longest, plies);
		}
		// neither seat wins them all
		expect(wins[0]).toBeGreaterThan(60);
		expect(wins[1]).toBeGreaterThan(60);
		expect(longest).toBeLessThan(2000);
	}, 30_000); // 300 whole games with an assertion per ply: 5 s is too tight for a busy machine or CI
});
