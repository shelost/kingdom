/**
 * Yut, whole: the board, the roads across it, the sticks, the pieces, and a plain opponent.
 * Nothing in this file draws anything (no three.js), so every rule here is under test in
 * `rules.test.ts`.
 *
 * The board has twenty-nine stations, numbered here as a piece meets them:
 *
 *      10 ─── 9 ─── 8 ─── 7 ─── 6 ─── 5         0   chammeogi (참먹이): where pieces set out and come home
 *       │ ╲                         ╱ │         5   mo (모): the first corner
 *      11   25                   20   4        10   dwitmo (뒷모): the second corner
 *       │      ╲               ╱      │        15   jjimo (찌모): the third corner
 *      12        26         21        3        22   bang (방): the centre
 *       │           ╲     ╱           │
 *       │             22              │      1–19   round the edge, against the clock
 *       │           ╱     ╲           │     20–21   from mo in to the centre, 23–24 on out to jjimo
 *      13        23         27        2     25–26   from dwitmo in to the centre, 27–28 on out to chammeogi
 *       │      ╱               ╲      │
 *      14   24                   28   1
 *       │ ╱                         ╲ │
 *      15 ─── 16 ── 17 ── 18 ── 19 ── 0
 *
 * The roads. A piece goes round the edge unless it STOPS on mo, dwitmo or the centre: from there
 * its next move takes the short road in. A piece that only passes over one of the three keeps to
 * the road it was on. So where a piece stands is all that needs remembering, but for one thing: a
 * piece crossing the centre goes straight on, and which way is straight depends on the arm it came
 * down. `step` is told where the piece came from for that reason.
 *
 * Home. A piece is home once it has gone past chammeogi. Stopping on it is not enough.
 */

export const STATIONS = 29;
/** Not yet on the board. */
export const WAITING = -1;
/** Past chammeogi and off the board for good. */
export const HOME = 29;

export const CHAM = 0;
export const MO = 5;
export const DWITMO = 10;
export const JJIMO = 15;
export const BANG = 22;

export const PIECES = 4;

export type Side = 0 | 1;
/** How far a throw carries a piece: do 1, gae 2, geol 3, yut 4, mo 5. */
export type Steps = 1 | 2 | 3 | 4 | 5;

export const THROW_NAMES: Record<Steps, { id: string; en: string; ko: string }> = {
	1: { id: 'do', en: 'Do', ko: '도' },
	2: { id: 'gae', en: 'Gae', ko: '개' },
	3: { id: 'geol', en: 'Geol', ko: '걸' },
	4: { id: 'yut', en: 'Yut', ko: '윷' },
	5: { id: 'mo', en: 'Mo', ko: '모' }
};

/** The chance that one stick lands flat side up: "about six times in ten". */
export const FLAT_CHANCE = 0.6;

/** House rules. The defaults are the game as it is most often written down. */
export type Rules = {
	/**
	 * Taking a piece earns another throw. When the throw that took it was a yut or a mo, which has
	 * already earned one, most written rules give no second; some houses give both. False is the
	 * written rule.
	 */
	stackBonus: boolean;
};
export const RULES: Rules = { stackBonus: false };

/* ------------------------------------------------------------------ the roads */

/** Round the edge and along each arm: the station after this one when nothing turns the piece. */
const ONWARD: number[] = (() => {
	const next: number[] = [];
	for (let i = 1; i <= 18; i++) next[i] = i + 1;
	next[19] = CHAM;
	next[20] = 21;
	next[21] = BANG;
	next[23] = 24;
	next[24] = JJIMO;
	next[25] = 26;
	next[26] = BANG;
	next[27] = 28;
	next[28] = CHAM;
	return next;
})();

/**
 * One step along the road.
 * `at` is where the piece is; `setOut` is true for the first step of a move (the piece stopped
 * here last time, so a corner or the centre turns it in); `from` is the station it stepped off to
 * get here, which only the centre asks about.
 */
export function step(at: number, setOut: boolean, from: number = WAITING): number {
	if (at === HOME) return HOME;
	if (at === WAITING) return 1;
	if (at === CHAM) return HOME;
	if (at === MO) return setOut ? 20 : 6;
	if (at === DWITMO) return setOut ? 25 : 11;
	// stopped on the centre, or crossing it from dwitmo's arm: out to chammeogi. Crossing from mo's arm: straight on to jjimo.
	if (at === BANG) return setOut || from !== 21 ? 27 : 23;
	return ONWARD[at];
}

/**
 * The stations a piece passes, in order, moving `steps` from `from`. The last is where it stops.
 * The road ends at HOME as soon as the piece goes past chammeogi, however many steps were left.
 */
export function road(from: number, steps: number): number[] {
	const out: number[] = [];
	let at = from;
	let prev = WAITING;
	for (let i = 0; i < steps && at !== HOME; i++) {
		const next = step(at, i === 0, prev);
		prev = at;
		at = next;
		out.push(at);
	}
	return out;
}

/** Where a move of `steps` from `from` stops. */
export function land(from: number, steps: number): number {
	const r = road(from, steps);
	return r.length ? r[r.length - 1] : from;
}

/** Steps still needed to get home from a station, by the road a piece standing there would take. */
export function stepsHome(from: number): number {
	if (from === HOME) return 0;
	let n = 0;
	let at = from;
	let prev = WAITING;
	while (at !== HOME) {
		const next = step(at, n === 0, prev);
		prev = at;
		at = next;
		n++;
	}
	return n;
}

/* ------------------------------------------------------------------ the sticks */

export type Cast = {
	/** Each stick: true if it landed flat side up. */
	flats: [boolean, boolean, boolean, boolean];
	steps: Steps;
};

/** One flat is do, two gae, three geol, four yut, and none at all is mo. */
export function stepsFor(flats: number): Steps {
	return (flats === 0 ? 5 : flats) as Steps;
}

/** Throw the four sticks. `rand` gives numbers in 0..1 (pass a seeded stream to replay a game). */
export function cast(rand: () => number = Math.random): Cast {
	const flats = [0, 0, 0, 0].map(() => rand() < FLAT_CHANCE) as Cast['flats'];
	return { flats, steps: stepsFor(flats.filter(Boolean).length) };
}

/** Four sticks that show a given throw, with the flat ones chosen by `rand`: for a set-up position or a test. */
export function castOf(steps: Steps, rand: () => number = Math.random): Cast {
	const n = steps === 5 ? 0 : steps;
	const order = [0, 1, 2, 3].map((i) => ({ i, k: rand() })).sort((a, b) => a.k - b.k);
	const flats = [false, false, false, false] as Cast['flats'];
	for (let k = 0; k < n; k++) flats[order[k].i] = true;
	return { flats, steps };
}

/** How likely each throw is, from the chance of one flat. */
export function odds(p: number = FLAT_CHANCE): Record<Steps, number> {
	const q = 1 - p;
	return { 1: 4 * p * q ** 3, 2: 6 * p ** 2 * q ** 2, 3: 4 * p ** 3 * q, 4: p ** 4, 5: q ** 4 };
}

/* ------------------------------------------------------------------ a game */

export type Phase = 'throw' | 'move' | 'over';

export type State = {
	/** Where each side's four pieces are: WAITING, a station, or HOME. */
	pos: [number[], number[]];
	turn: Side;
	phase: Phase;
	/** Throws made and not yet spent, in the order they fell. */
	bank: Steps[];
	/** Throws the side to play may still make before it must move. */
	throws: number;
	winner: Side | null;
	/** Counted for the tally at the end. */
	stats: [Tally, Tally];
};

export type Tally = { throws: number; taken: number; yuts: number; mos: number };

export type Move = {
	/** Which banked throw to spend. */
	steps: Steps;
	/** WAITING to bring a new piece on, or the station the piece (or stack) stands on. */
	from: number;
};

export type Outcome = {
	side: Side;
	move: Move;
	/** The pieces that moved: one, or a stack. */
	pieces: number[];
	/** Every station passed, the last being where they stopped (HOME if they went out). */
	path: number[];
	to: number;
	/** The other side's pieces sent back to wait. */
	took: number[];
	/** Landed on its own side and joined them. */
	joined: boolean;
	home: boolean;
	/** This move earned another throw. */
	again: boolean;
	won: boolean;
};

const tally = (): Tally => ({ throws: 0, taken: 0, yuts: 0, mos: 0 });

export function newGame(first: Side = 0): State {
	return {
		pos: [Array(PIECES).fill(WAITING), Array(PIECES).fill(WAITING)],
		turn: first,
		phase: 'throw',
		bank: [],
		throws: 1,
		winner: null,
		stats: [tally(), tally()]
	};
}

export function clone(s: State): State {
	return {
		pos: [[...s.pos[0]], [...s.pos[1]]],
		turn: s.turn,
		phase: s.phase,
		bank: [...s.bank],
		throws: s.throws,
		winner: s.winner,
		stats: [{ ...s.stats[0] }, { ...s.stats[1] }]
	};
}

export const other = (side: Side): Side => (side === 0 ? 1 : 0);

/** The pieces of a side on a station (a stack if more than one). For WAITING: every piece not yet on. */
export function piecesAt(s: State, side: Side, at: number): number[] {
	const out: number[] = [];
	s.pos[side].forEach((p, i) => {
		if (p === at) out.push(i);
	});
	return out;
}

/** How many of a side's pieces are home. */
export function homeCount(s: State, side: Side): number {
	return s.pos[side].filter((p) => p === HOME).length;
}

/**
 * What a side can pick up and move: one waiting piece (they come on one at a time), and each
 * station it stands on (a stack moves as one).
 */
export function units(s: State, side: Side): { from: number; pieces: number[] }[] {
	const out: { from: number; pieces: number[] }[] = [];
	const waiting = piecesAt(s, side, WAITING);
	if (waiting.length) out.push({ from: WAITING, pieces: [waiting[0]] });
	const seen = new Set<number>();
	for (const p of s.pos[side]) {
		if (p < 0 || p === HOME || seen.has(p)) continue;
		seen.add(p);
		out.push({ from: p, pieces: piecesAt(s, side, p) });
	}
	return out;
}

/** The state after the side to play throws `steps`. A yut or a mo earns another throw. */
export function afterThrow(s: State, steps: Steps): State {
	if (s.phase !== 'throw' || s.throws < 1) throw new Error('yut: no throw is owed');
	const n = clone(s);
	const t = n.stats[n.turn];
	t.throws++;
	if (steps === 4) t.yuts++;
	if (steps === 5) t.mos++;
	n.bank.push(steps);
	n.throws--;
	if (steps >= 4) n.throws++;
	n.phase = n.throws > 0 ? 'throw' : 'move';
	return n;
}

/** Every move the side to play may make now: each banked throw (once per value) on each unit. */
export function movesFor(s: State): Move[] {
	if (s.phase !== 'move') return [];
	const out: Move[] = [];
	const values = [...new Set(s.bank)].sort((a, b) => a - b);
	for (const u of units(s, s.turn)) for (const steps of values) out.push({ steps, from: u.from });
	return out;
}

/** What a move would do, without making it. */
export function preview(s: State, m: Move, rules: Rules = RULES): Outcome {
	const side = s.turn;
	const foe = other(side);
	const pieces = m.from === WAITING ? piecesAt(s, side, WAITING).slice(0, 1) : piecesAt(s, side, m.from);
	const path = road(m.from, m.steps);
	const to = path.length ? path[path.length - 1] : m.from;
	const home = to === HOME;
	const took = home ? [] : piecesAt(s, foe, to);
	const joined = !home && piecesAt(s, side, to).length > 0;
	const again = took.length > 0 && (rules.stackBonus || m.steps < 4);
	const won = home && homeCount(s, side) + pieces.length === PIECES;
	return { side, move: m, pieces, path, to, took, joined, home, again, won };
}

/** Make a move: spend the throw, carry the piece or stack, take what it lands on, and pass the turn when nothing is left. */
export function afterMove(s: State, m: Move, rules: Rules = RULES): { state: State; outcome: Outcome } {
	if (s.phase !== 'move') throw new Error('yut: not the time to move');
	const spend = s.bank.indexOf(m.steps);
	if (spend < 0) throw new Error(`yut: no ${m.steps} in the bank`);
	const outcome = preview(s, m, rules);
	if (!outcome.pieces.length) throw new Error(`yut: nothing to move from ${m.from}`);
	const n = clone(s);
	const side = n.turn;
	const foe = other(side);
	n.bank.splice(spend, 1);
	for (const i of outcome.pieces) n.pos[side][i] = outcome.to;
	for (const i of outcome.took) n.pos[foe][i] = WAITING;
	n.stats[side].taken += outcome.took.length;
	if (outcome.again) n.throws++;
	if (outcome.won) {
		n.phase = 'over';
		n.winner = side;
		n.bank = [];
		n.throws = 0;
	} else if (n.throws > 0) n.phase = 'throw';
	else if (n.bank.length) n.phase = 'move';
	else {
		n.turn = foe;
		n.phase = 'throw';
		n.throws = 1;
	}
	return { state: n, outcome };
}

/* ------------------------------------------------------------------ a plain opponent */

/** Can any of `side`'s pieces reach `station` with a single throw? */
export function threatened(s: State, side: Side, station: number): boolean {
	if (station < 0 || station === HOME) return false;
	for (const u of units(s, side)) {
		for (let k = 1; k <= 5; k++) if (land(u.from, k) === station) return true;
	}
	return false;
}

/**
 * How a plain, sensible player ranks a move, best first: take a piece; go home; join its own
 * where the other side cannot reach; stop on a corner or the centre for the short road;
 * otherwise run whichever piece is furthest along.
 */
export function weigh(s: State, m: Move, rules: Rules = RULES): number {
	const o = preview(s, m, rules);
	const foe = other(s.turn);
	const n = o.pieces.length;
	const before = stepsHome(m.from === WAITING ? WAITING : m.from);
	const after = o.home ? 0 : stepsHome(o.to);
	let score = 0;
	if (o.took.length) score += 10000 + o.took.length * 500 + (o.again ? 200 : 0);
	else if (o.home) score += 8000 + n * 400;
	else if (o.joined && !threatened(s, foe, o.to)) score += 6000;
	else if (o.to === BANG || o.to === MO || o.to === DWITMO) score += 4000 + (o.to === BANG ? 300 : 0);
	// the lead piece first, and the further it gets the better
	score += (30 - before) * 20 + (before - after) * 4 * n;
	// all else equal, do not stop where the other side can land
	if (!o.home && threatened(s, foe, o.to)) score -= 30 * n;
	return score;
}

/** The move the plain opponent makes. Ties fall to the earliest in `movesFor`, so it never needs a random number. */
export function choose(s: State, rules: Rules = RULES): Move | null {
	let best: Move | null = null;
	let top = -Infinity;
	for (const m of movesFor(s)) {
		const w = weigh(s, m, rules);
		if (w > top) {
			top = w;
			best = m;
		}
	}
	return best;
}
