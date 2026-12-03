import { describe, expect, it } from 'vitest';
import { rng } from '../core/rng';
import { BLACK, EMPTY, Go, KOMI, PASS, WHITE, pointName } from './rules';
import { Mind, decide, passWins } from './search';

const at = (g: Go, x: number, y: number) => g.at(x, y);

describe('taking', () => {
	it('takes a lone stone with its last liberty', () => {
		const g = Go.from(['.....', '..X..', '.XO..', '..X..', '.....']);
		expect(g.play(at(g, 3, 2))).toBe(true);
		expect(g.get(2, 2)).toBe(EMPTY);
		expect(g.taken[BLACK]).toBe(1);
		expect(g.tookCount).toBe(1);
		expect(g.took[0]).toBe(at(g, 2, 2));
	});

	it('takes in the corner and along the edge', () => {
		const g = Go.from(['OX...', '.....', '.....', '.....', '.....']);
		g.play(at(g, 0, 1));
		expect(g.get(0, 0)).toBe(EMPTY);
		const e = Go.from(['XOO..', '.XX..', '.....', '.....', '.....']);
		expect(e.liberties(at(e, 1, 0))).toBe(1);
		e.play(at(e, 3, 0));
		expect(e.get(1, 0)).toBe(EMPTY);
		expect(e.get(2, 0)).toBe(EMPTY);
		expect(e.taken[BLACK]).toBe(2);
	});

	it('takes a whole chain at once, and only the chain with no liberty', () => {
		const g = Go.from(['.XOO.', '.XOX.', '..X..', '.....', '.O...']);
		// the white chain of three has one liberty left, at (4,0)
		expect(g.liberties(at(g, 2, 0))).toBe(1);
		g.play(at(g, 4, 0));
		expect(g.get(2, 0)).toBe(EMPTY);
		expect(g.get(3, 0)).toBe(EMPTY);
		expect(g.get(2, 1)).toBe(EMPTY);
		expect(g.get(1, 4)).toBe(WHITE);
		expect(g.taken[BLACK]).toBe(3);
	});

	it('counts liberties once each, however many stones touch them', () => {
		const g = Go.from(['.....', '.XX..', '.XX..', '.....', '.....']);
		expect(g.liberties(at(g, 1, 1))).toBe(8);
		expect(g.liberties(at(g, 1, 1), 3)).toBe(3);
	});
});

describe('no suicide', () => {
	it('will not let a stone be placed with no liberty', () => {
		const g = Go.from(['.X...', 'X.X..', '.X...', '.....', '.....'], WHITE);
		expect(g.check(at(g, 1, 1))).toBe('suicide');
		expect(g.play(at(g, 1, 1))).toBe(false);
		expect(g.get(1, 1)).toBe(EMPTY);
		expect(g.turn).toBe(WHITE);
		expect(g.moves).toBe(0);
	});

	it('will not let a chain fill its own last liberty', () => {
		const g = Go.from(['XXX..', 'XO.X.', 'XXX..', '.....', '.....'], WHITE);
		expect(g.check(at(g, 2, 1))).toBe('suicide');
		expect(g.play(at(g, 2, 1))).toBe(false);
	});

	it('allows a move with no liberty of its own when it takes', () => {
		const g = Go.from(['.XO..', 'XO.O.', '.XO..', '.....', '.....']);
		expect(g.check(at(g, 2, 1))).toBe('ok');
		expect(g.play(at(g, 2, 1))).toBe(true);
		expect(g.get(1, 1)).toBe(EMPTY);
		expect(g.get(2, 1)).toBe(BLACK);
	});

	it('will not play on a stone', () => {
		const g = Go.from(['X....', '.....', '.....', '.....', '.....']);
		expect(g.check(at(g, 0, 0))).toBe('occupied');
		expect(g.play(at(g, 0, 0))).toBe(false);
	});
});

describe('ko', () => {
	const ko = () => Go.from(['.XO..', 'XO.O.', '.XO..', '.....', '.....']);

	it('forbids taking straight back', () => {
		const g = ko();
		g.play(at(g, 2, 1)); // Black takes at the ko
		expect(g.ko).toBe(at(g, 1, 1));
		expect(g.check(at(g, 1, 1))).toBe('ko');
		expect(g.play(at(g, 1, 1))).toBe(false);
		expect(g.get(1, 1)).toBe(EMPTY);
	});

	it('allows taking back after a move elsewhere', () => {
		const g = ko();
		g.play(at(g, 2, 1));
		g.play(at(g, 4, 4)); // White plays a threat
		expect(g.ko).toBe(-2);
		g.play(at(g, 4, 3)); // Black answers
		expect(g.check(at(g, 1, 1))).toBe('ok');
		expect(g.play(at(g, 1, 1))).toBe(true);
		expect(g.get(2, 1)).toBe(EMPTY);
		// and now Black may not take straight back
		expect(g.ko).toBe(at(g, 2, 1));
		expect(g.check(at(g, 2, 1))).toBe('ko');
	});

	it('is lifted by a pass', () => {
		const g = ko();
		g.play(at(g, 2, 1));
		g.play(PASS);
		g.play(PASS);
		expect(g.over).toBe(true);
		const h = ko();
		h.play(at(h, 2, 1));
		h.play(PASS);
		expect(h.ko).toBe(-2);
	});

	it('is not ko when more than one stone is taken', () => {
		// White's two stones at (1,0),(2,0) have one liberty at (3,0); Black takes them both
		const g = Go.from(['XOO.X', '.XXOX', '..XO.', '...X.', '.....']);
		expect(g.play(at(g, 3, 0))).toBe(true);
		expect(g.taken[BLACK]).toBe(2);
		expect(g.ko).toBe(-2);
	});
});

describe('passing and the end', () => {
	it('ends on two passes in a row, and a move between resets the count', () => {
		const g = new Go(9);
		g.play(PASS);
		expect(g.passes).toBe(1);
		expect(g.over).toBe(false);
		g.play(at(g, 4, 4));
		expect(g.passes).toBe(0);
		g.play(PASS);
		g.play(PASS);
		expect(g.over).toBe(true);
		expect(g.play(at(g, 0, 0))).toBe(false);
		expect(g.check(at(g, 0, 0))).toBe('over');
	});

	it('alternates the turn through passes', () => {
		const g = new Go(9);
		expect(g.turn).toBe(BLACK);
		g.play(PASS);
		expect(g.turn).toBe(WHITE);
		g.play(at(g, 2, 2));
		expect(g.turn).toBe(BLACK);
		expect(g.last).toBe(at(g, 2, 2));
	});
});

describe('the count, by area', () => {
	it('a wall down the middle: 45 to 36, Black by 3.5', () => {
		const rows = Array.from({ length: 9 }, () => '....XO...');
		const c = Go.from(rows).count();
		expect(c.black).toBe(45);
		expect(c.white).toBe(36);
		expect(c.margin).toBeCloseTo(45 - 36 - KOMI);
		expect(c.winner).toBe(BLACK);
	});

	it('a gap between two walls belongs to no one: White by the komi', () => {
		const rows = Array.from({ length: 9 }, () => '...X.O...');
		const g = Go.from(rows);
		const c = g.count();
		expect(c.black).toBe(36);
		expect(c.white).toBe(36);
		expect(c.margin).toBeCloseTo(-5.5);
		expect(c.winner).toBe(WHITE);
		expect(g.settled()).toBe(false);
	});

	it('a stone left in the other side’s ground counts as alive, and spoils that ground', () => {
		const rows = Array.from({ length: 9 }, () => '....XO...');
		rows[1] = '.O..XO...';
		const c = Go.from(rows).count();
		expect(c.black).toBe(9);
		expect(c.white).toBe(37);
	});

	it('an empty board is no one’s', () => {
		const c = new Go(9).count();
		expect(c.black).toBe(0);
		expect(c.white).toBe(0);
		expect(c.winner).toBe(WHITE);
	});

	it('a finished nine-line game, counted by hand: 26 to 55', () => {
		const g = Go.from([
			'...XO....',
			'...XO....',
			'..XXOO...',
			'..XOO....',
			'.XXO.....',
			'.XOO.....',
			'XXO......',
			'.XO......',
			'.XO......'
		]);
		const owner = new Uint8Array(g.cells.length);
		const { black, white } = g.area(owner);
		expect(black).toBe(26);
		expect(white).toBe(55);
		expect(g.count().margin).toBeCloseTo(26 - 55 - 5.5);
		expect(owner[at(g, 0, 7)]).toBe(BLACK);
		expect(owner[at(g, 8, 8)]).toBe(WHITE);
		expect(g.settled()).toBe(true);
	});

	it('a seven-line game with nine neutral points, counted by hand: 20 to 20', () => {
		const g = Go.from(['..X.O..', '..X.O..', '.XX.OO.', 'XX...OO', '.XX.O..', '..X.O..', '..X.O..']);
		const owner = new Uint8Array(g.cells.length);
		const { black, white } = g.area(owner);
		expect(black).toBe(20);
		expect(white).toBe(20);
		let neutral = 0;
		for (const p of g.points) if (g.cells[p] === EMPTY && owner[p] === EMPTY) neutral++;
		expect(neutral).toBe(9);
		expect(g.count().winner).toBe(WHITE);
	});

	it('eyes inside a living group are its own', () => {
		const g = Go.from(['.X.X.O...', 'XXXXXO...', 'OOOOOO...', '.........', '.........', '.........', '.........', '.........', '.........']);
		const { black, white } = g.area();
		// Black: 7 stones and 2 eyes; White: 8 stones and the 63 empty points below and to the right;
		// the point between them at (4,0) touches both and is no one's
		expect(black).toBe(9);
		expect(white).toBe(8 + 63);
	});
});

describe('names of points', () => {
	it('reads as players write them, rows counted from the near side', () => {
		const g = new Go(9);
		expect(pointName(g, at(g, 0, 0))).toBe('A9');
		expect(pointName(g, at(g, 8, 8))).toBe('J1');
		expect(pointName(g, at(g, 4, 4))).toBe('E5');
		expect(pointName(g, PASS)).toBe('pass');
	});
});

describe('the emperor’s search', () => {
	it('finds a legal move on an empty board within its cap', () => {
		const g = new Go(9);
		const mind = new Mind(9, rng(3));
		mind.begin(g);
		expect(mind.run(10_000, 200)).toBe(true);
		expect(mind.playouts).toBe(200);
		const best = mind.ranked()[0];
		expect(g.check(best.move)).toBe('ok');
	});

	it('takes a chain in atari that would otherwise run', () => {
		// White's three stones have one liberty, at (5,3); if White runs there it has three
		const g = Go.from([
			'.........',
			'.........',
			'..XXX....',
			'.XOOO....',
			'..XXX....',
			'.........',
			'.........',
			'.........',
			'.........'
		]);
		expect(g.liberties(at(g, 2, 3))).toBe(1);
		// Black is ahead whatever it does, so it takes a few thousand games to be sure the take matters
		for (const seed of [5, 6, 7]) {
			const mind = new Mind(9, rng(seed));
			mind.begin(g);
			mind.run(10_000, 3000);
			expect(mind.ranked()[0].move).toBe(at(g, 5, 3));
		}
	});

	it('never offers to fill one of its own eyes', () => {
		const g = Go.from(['.X.X.O...', 'XXXXXO...', 'OOOOOO...', '.........', '.........', '.........', '.........', '.........', '.........']);
		const mind = new Mind(9, rng(7));
		mind.begin(g);
		mind.run(10_000, 50);
		const moves = new Set(mind.ranked().map((r) => r.move));
		expect(moves.has(at(g, 0, 0))).toBe(false);
		expect(moves.has(at(g, 2, 0))).toBe(false);
	});

	it('passes to end a game the count already gives him', () => {
		const rows = Array.from({ length: 9 }, () => '...XO....');
		const g = Go.from(rows, BLACK);
		g.play(PASS); // Black passes; White is ahead by the count
		expect(passWins(g)).toBe(true);
		const mind = new Mind(9, rng(9));
		mind.begin(g);
		expect(decide(g, mind).move).toBe(PASS);
	});

	it('plays on when the count as it stands would lose', () => {
		const rows = Array.from({ length: 9 }, () => '.....XO..');
		const g = Go.from(rows, BLACK);
		g.play(PASS);
		expect(passWins(g)).toBe(false);
	});

	it('stops when its time is up, whatever the cap', () => {
		const g = new Go(9);
		const mind = new Mind(9, rng(11));
		mind.begin(g);
		const t0 = performance.now();
		mind.run(15, 1_000_000);
		expect(performance.now() - t0).toBeLessThan(120);
		expect(mind.playouts).toBeGreaterThan(0);
	});

	it('beats a player who plays at random', () => {
		const rand = rng(21);
		const mind = new Mind(9, rand);
		let wins = 0;
		for (let game = 0; game < 2; game++) {
			const g = new Go(9);
			let guard = 0;
			while (!g.over && guard++ < 400) {
				if (g.turn === BLACK) {
					// random, but never into its own eye, and a pass only when nothing is left
					const options = [...g.points].filter((p) => g.cells[p] === EMPTY && !g.isEye(p, BLACK) && g.check(p) === 'ok');
					g.play(options.length ? options[Math.floor(rand() * options.length)] : PASS);
				} else {
					mind.begin(g);
					mind.run(10_000, 300);
					g.play(decide(g, mind).move);
				}
			}
			if (g.count().winner === WHITE) wins++;
		}
		expect(wins).toBe(2);
	});
});
