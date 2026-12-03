/**
 * Go on a board of n lines: stones, chains and their liberties, taking, the rule against suicide,
 * ko, passing, and the count. No three.js here: the tests run it, and so does the emperor's search.
 *
 * The board keeps a frame of edge cells round it, so every point has four neighbours and the hot
 * loops never check bounds: the point at column x, row y (both from 0, row 0 the far side, the
 * emperor's) is cell (y + 1) · (n + 2) + x + 1.
 *
 * The count is by area, as China counts and as the Tang court would have (Tromp–Taylor): every stone
 * on the board, and every empty point that reaches stones of one colour only. A stone is never
 * judged dead: what is dead must be taken off before both pass. White has 5.5 for moving second.
 */

export const EMPTY = 0;
export const BLACK = 1;
export const WHITE = 2;
export const EDGE = 3;
export type Stone = typeof BLACK | typeof WHITE;

/** A pass, as a move. */
export const PASS = -1;
/** No point at all: no ko, no last move. */
export const NONE = -2;
/** What White is given for moving second. Half a point, so a game is never drawn. */
export const KOMI = 5.5;

export const other = (c: Stone): Stone => (c === BLACK ? WHITE : BLACK);

/** Why a point cannot be played, or `ok`. */
export type Verdict = 'ok' | 'occupied' | 'ko' | 'suicide' | 'over';

export type Count = {
	black: number;
	white: number;
	komi: number;
	/** Black's area less White's and the komi: above 0 Black has the game. */
	margin: number;
	winner: Stone;
};

/* ------------------------------------------------------------------ scratch shared by every board */

// JavaScript runs one thing at a time, so one set of marks and one stack serve every board
let seen = new Int32Array(0);
let libSeen = new Int32Array(0);
let stack = new Int32Array(0);
let region = new Int32Array(0);
let gen = 0;
const room = (size: number) => {
	if (seen.length >= size) return;
	seen = new Int32Array(size);
	libSeen = new Int32Array(size);
	stack = new Int32Array(size);
	region = new Int32Array(size);
	gen = 0;
};
const nextGen = () => {
	if (++gen > 0x3fffffff) {
		seen.fill(0);
		libSeen.fill(0);
		gen = 1;
	}
	return gen;
};

/* ------------------------------------------------------------------ the board */

export class Go {
	readonly n: number;
	/** Cells along a row, the frame included. */
	readonly w: number;
	readonly cells: Uint8Array;
	/** Every point on the board, as cells, in reading order from the far left corner. */
	readonly points: Int32Array;
	turn: Stone = BLACK;
	/** The cell the side to move may not play, for ko; NONE when there is none. */
	ko = NONE;
	/** Passes in a row. Two end the game. */
	passes = 0;
	/** Moves made, passes included. */
	moves = 0;
	/** The last move: a cell, PASS, or NONE before the first. */
	last = NONE;
	/** Stones each side has taken: `taken[BLACK]`, `taken[WHITE]`. */
	readonly taken = [0, 0, 0];
	over = false;
	/** The cells the last move took, `took[0 .. tookCount]`. */
	readonly took: Int32Array;
	tookCount = 0;
	/** After `liberties`: the last liberty it found (the only one, when it counted one). */
	lastLiberty = NONE;

	constructor(n = 9) {
		this.n = n;
		this.w = n + 2;
		const size = this.w * this.w;
		room(size);
		this.cells = new Uint8Array(size).fill(EDGE);
		this.points = new Int32Array(n * n);
		this.took = new Int32Array(n * n);
		let k = 0;
		for (let y = 0; y < n; y++)
			for (let x = 0; x < n; x++) {
				const i = this.at(x, y);
				this.cells[i] = EMPTY;
				this.points[k++] = i;
			}
	}

	/**
	 * A board drawn in text, for tests and checks: one string a row from the far side, `X` black,
	 * `O` white, `.` or `+` empty; spaces are ignored.
	 */
	static from(rows: string[], turn: Stone = BLACK): Go {
		const lines = rows.map((r) => r.replace(/\s+/g, ''));
		const g = new Go(lines.length);
		lines.forEach((row, y) => {
			for (let x = 0; x < g.n; x++) {
				const ch = row[x];
				g.cells[g.at(x, y)] = ch === 'X' ? BLACK : ch === 'O' ? WHITE : EMPTY;
			}
		});
		g.turn = turn;
		return g;
	}

	at(x: number, y: number): number {
		return (y + 1) * this.w + x + 1;
	}
	x(i: number): number {
		return (i % this.w) - 1;
	}
	y(i: number): number {
		return Math.floor(i / this.w) - 1;
	}
	get(x: number, y: number): number {
		return this.cells[this.at(x, y)];
	}

	clone(): Go {
		const g = new Go(this.n);
		g.copyFrom(this);
		return g;
	}

	copyFrom(g: Go): void {
		this.cells.set(g.cells);
		this.turn = g.turn;
		this.ko = g.ko;
		this.passes = g.passes;
		this.moves = g.moves;
		this.last = g.last;
		this.taken[1] = g.taken[1];
		this.taken[2] = g.taken[2];
		this.over = g.over;
		this.tookCount = 0;
	}

	/** Does the chain at `i` have a liberty? Stops at the first it finds. */
	hasLiberty(i: number): boolean {
		const c = this.cells;
		const col = c[i];
		const w = this.w;
		const g = nextGen();
		let sp = 0;
		stack[sp++] = i;
		seen[i] = g;
		while (sp) {
			const p = stack[--sp];
			let q = p + 1;
			let v = c[q];
			if (v === EMPTY) return true;
			if (v === col && seen[q] !== g) {
				seen[q] = g;
				stack[sp++] = q;
			}
			q = p - 1;
			v = c[q];
			if (v === EMPTY) return true;
			if (v === col && seen[q] !== g) {
				seen[q] = g;
				stack[sp++] = q;
			}
			q = p + w;
			v = c[q];
			if (v === EMPTY) return true;
			if (v === col && seen[q] !== g) {
				seen[q] = g;
				stack[sp++] = q;
			}
			q = p - w;
			v = c[q];
			if (v === EMPTY) return true;
			if (v === col && seen[q] !== g) {
				seen[q] = g;
				stack[sp++] = q;
			}
		}
		return false;
	}

	/** The liberties of the chain at `i`, counted up to `limit`. The last one found is kept in `lastLiberty`. */
	liberties(i: number, limit = 1 << 20): number {
		const c = this.cells;
		const col = c[i];
		const w = this.w;
		const g = nextGen();
		let sp = 0;
		let libs = 0;
		stack[sp++] = i;
		seen[i] = g;
		this.lastLiberty = NONE;
		while (sp) {
			const p = stack[--sp];
			for (let k = 0; k < 4; k++) {
				const q = k === 0 ? p + 1 : k === 1 ? p - 1 : k === 2 ? p + w : p - w;
				const v = c[q];
				if (v === EMPTY) {
					if (libSeen[q] !== g) {
						libSeen[q] = g;
						this.lastLiberty = q;
						if (++libs >= limit) return libs;
					}
				} else if (v === col && seen[q] !== g) {
					seen[q] = g;
					stack[sp++] = q;
				}
			}
		}
		return libs;
	}

	/** The stones of the chain at `i`. */
	chain(i: number): number[] {
		const c = this.cells;
		const col = c[i];
		const out: number[] = [];
		if (col !== BLACK && col !== WHITE) return out;
		const g = nextGen();
		let sp = 0;
		stack[sp++] = i;
		seen[i] = g;
		while (sp) {
			const p = stack[--sp];
			out.push(p);
			for (const d of [1, -1, this.w, -this.w]) {
				const q = p + d;
				if (c[q] === col && seen[q] !== g) {
					seen[q] = g;
					stack[sp++] = q;
				}
			}
		}
		return out;
	}

	/** Take the chain at `i` off the board, noting each cell in `took`. */
	private remove(i: number): number {
		const c = this.cells;
		const col = c[i];
		const w = this.w;
		let sp = 0;
		let count = 0;
		stack[sp++] = i;
		c[i] = EMPTY;
		while (sp) {
			const p = stack[--sp];
			this.took[this.tookCount++] = p;
			count++;
			if (c[p + 1] === col) {
				c[p + 1] = EMPTY;
				stack[sp++] = p + 1;
			}
			if (c[p - 1] === col) {
				c[p - 1] = EMPTY;
				stack[sp++] = p - 1;
			}
			if (c[p + w] === col) {
				c[p + w] = EMPTY;
				stack[sp++] = p + w;
			}
			if (c[p - w] === col) {
				c[p - w] = EMPTY;
				stack[sp++] = p - w;
			}
		}
		return count;
	}

	/** May the side to move play here, and if not, why not. Changes nothing. */
	check(i: number): Verdict {
		if (this.over) return 'over';
		if (i === PASS) return 'ok';
		const c = this.cells;
		if (c[i] !== EMPTY) return 'occupied';
		if (i === this.ko) return 'ko';
		const w = this.w;
		if (c[i + 1] === EMPTY || c[i - 1] === EMPTY || c[i + w] === EMPTY || c[i - w] === EMPTY) return 'ok';
		const me = this.turn;
		const foe = other(me);
		c[i] = me;
		let ok = false;
		for (let k = 0; k < 4 && !ok; k++) {
			const q = k === 0 ? i + 1 : k === 1 ? i - 1 : k === 2 ? i + w : i - w;
			if (c[q] === foe && !this.hasLiberty(q)) ok = true;
		}
		if (!ok) ok = this.hasLiberty(i);
		c[i] = EMPTY;
		return ok ? 'ok' : 'suicide';
	}

	/**
	 * Play for the side to move: a cell, or PASS. False if the move is not allowed, and then nothing
	 * has changed. What it took is in `took[0 .. tookCount]`.
	 */
	play(i: number): boolean {
		if (this.over) return false;
		this.tookCount = 0;
		if (i === PASS) {
			this.passes++;
			this.ko = NONE;
			this.last = PASS;
			this.turn = other(this.turn);
			this.moves++;
			if (this.passes >= 2) this.over = true;
			return true;
		}
		const c = this.cells;
		if (c[i] !== EMPTY || i === this.ko) return false;
		const w = this.w;
		const me = this.turn;
		const foe = other(me);
		c[i] = me;
		let took = 0;
		let koAt = NONE;
		for (let k = 0; k < 4; k++) {
			const q = k === 0 ? i + 1 : k === 1 ? i - 1 : k === 2 ? i + w : i - w;
			if (c[q] === foe && !this.hasLiberty(q)) {
				took += this.remove(q);
				koAt = q;
			}
		}
		if (took === 0 && !this.hasLiberty(i)) {
			c[i] = EMPTY;
			return false;
		}
		// ko: one stone taken, by a lone stone whose one liberty is now the point it took
		this.ko = NONE;
		if (took === 1) {
			let lone = true;
			let libs = 0;
			for (let k = 0; k < 4; k++) {
				const v = c[k === 0 ? i + 1 : k === 1 ? i - 1 : k === 2 ? i + w : i - w];
				if (v === me) lone = false;
				else if (v === EMPTY) libs++;
			}
			if (lone && libs === 1) this.ko = koAt;
		}
		this.taken[me] += took;
		this.passes = 0;
		this.turn = foe;
		this.moves++;
		this.last = i;
		return true;
	}

	/**
	 * An eye of `col`'s: an empty point whose four neighbours are all `col` (or the edge), with at
	 * most one diagonal held by the other side (none, on the edge). Filling one's own eye is never
	 * worth it, so neither the search nor its random games do.
	 */
	isEye(i: number, col: Stone): boolean {
		const c = this.cells;
		if (c[i] !== EMPTY) return false;
		const w = this.w;
		let v = c[i + 1];
		if (v !== col && v !== EDGE) return false;
		v = c[i - 1];
		if (v !== col && v !== EDGE) return false;
		v = c[i + w];
		if (v !== col && v !== EDGE) return false;
		v = c[i - w];
		if (v !== col && v !== EDGE) return false;
		const foe = other(col);
		let foes = 0;
		let edge = 0;
		for (let k = 0; k < 4; k++) {
			const d = c[k === 0 ? i + w + 1 : k === 1 ? i + w - 1 : k === 2 ? i - w + 1 : i - w - 1];
			if (d === EDGE) edge = 1;
			else if (d === foe) foes++;
		}
		return edge ? foes === 0 : foes < 2;
	}

	/**
	 * The count by area: each side's stones, and the empty points that reach that side's stones and
	 * no others. `owner`, if given (one entry a cell), is filled with who holds each point: BLACK,
	 * WHITE, or EMPTY for a point that is no one's.
	 */
	area(owner?: Uint8Array): { black: number; white: number } {
		const c = this.cells;
		const w = this.w;
		const g = nextGen();
		let black = 0;
		let white = 0;
		for (let k = 0; k < this.points.length; k++) {
			const p = this.points[k];
			const v = c[p];
			if (v === BLACK) {
				black++;
				if (owner) owner[p] = BLACK;
				continue;
			}
			if (v === WHITE) {
				white++;
				if (owner) owner[p] = WHITE;
				continue;
			}
			if (seen[p] === g) continue;
			// a region of empty points, and the colours it reaches
			let sp = 0;
			let size = 0;
			let reach = 0;
			stack[sp++] = p;
			seen[p] = g;
			while (sp) {
				const q = stack[--sp];
				region[size++] = q;
				for (let d = 0; d < 4; d++) {
					const r = d === 0 ? q + 1 : d === 1 ? q - 1 : d === 2 ? q + w : q - w;
					const u = c[r];
					if (u === EMPTY) {
						if (seen[r] !== g) {
							seen[r] = g;
							stack[sp++] = r;
						}
					} else if (u !== EDGE) reach |= u;
				}
			}
			const to = reach === BLACK ? BLACK : reach === WHITE ? WHITE : EMPTY;
			if (to === BLACK) black += size;
			else if (to === WHITE) white += size;
			if (owner) for (let r = 0; r < size; r++) owner[region[r]] = to;
		}
		return { black, white };
	}

	/** The count as it stands, and who it gives the game to. */
	count(komi = KOMI): Count {
		const { black, white } = this.area();
		const margin = black - white - komi;
		return { black, white, komi, margin, winner: margin > 0 ? BLACK : WHITE };
	}

	/** Every empty point belongs to one side: nothing is left to fill or to fight over. */
	settled(): boolean {
		const owner = new Uint8Array(this.cells.length);
		this.area(owner);
		for (let k = 0; k < this.points.length; k++) {
			const p = this.points[k];
			if (this.cells[p] === EMPTY && owner[p] === EMPTY) return false;
		}
		return true;
	}

	/** The board as text, in the form `from` reads. */
	toString(): string {
		const rows: string[] = [];
		for (let y = 0; y < this.n; y++) {
			let s = '';
			for (let x = 0; x < this.n; x++) {
				const v = this.get(x, y);
				s += v === BLACK ? 'X' : v === WHITE ? 'O' : '.';
			}
			rows.push(s);
		}
		return rows.join('\n');
	}
}

/**
 * The name of a point as Go players write it: columns A to T leaving out I, rows counted from
 * Black's side (the near side here), so the far left corner of a nine-line board is A9.
 */
export function pointName(g: Go, i: number): string {
	if (i === PASS) return 'pass';
	if (i < 0) return '';
	const letters = 'ABCDEFGHJKLMNOPQRST';
	return `${letters[g.x(i)]}${g.n - g.y(i)}`;
}
