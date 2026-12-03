import { BLACK, EMPTY, Go, NONE, PASS, other, type Stone } from './rules';

/**
 * How the emperor reads the board: Monte Carlo tree search. From the position in front of him he
 * plays thousands of quick games to the end at random (never filling his own eyes, taking a chain
 * left in atari, saving one of his own), counts each, and grows a tree of the moves that win most.
 * RAVE lets one random game speak for every move it played on the way ("all moves as first"),
 * which on a small board makes a few thousand games enough to play sensibly.
 *
 * The tree lives in flat typed arrays made once, so a search makes nothing for the collector, and
 * it runs in slices (`run(ms, cap)`) so the game can spend a few milliseconds of each frame on it.
 * No three.js here.
 */

/** Equivalent experience each move starts with: ten games at evens, before any are played. */
const PRIOR_N = 10;
/** A leaf grows children once it has been through this many real games. */
const GROW_AT = 3;
/** The RAVE schedule: how many visits before a move's own games outweigh what RAVE says of it. */
const RAVE_K = 600;
/** A little curiosity, so a move that began badly is tried again now and then. */
const EXPLORE = 0.08;

export type Ranked = { move: number; visits: number; rate: number };

/** What he decided, and why: a move, or a pass for a reason. */
export type Choice = { move: number; why: 'move' | 'wins' | 'nothing' | 'settled' | 'hopeless'; rate: number; hard: boolean };

export class Mind {
	readonly n: number;
	private readonly rand: () => number;
	// the edges of the tree: one move from a node, its games and wins, its RAVE games and wins, and the node it leads to
	private readonly eMove: Int16Array;
	private readonly eN: Float32Array;
	private readonly eW: Float32Array;
	private readonly eRN: Float32Array;
	private readonly eRW: Float32Array;
	private readonly eChild: Int32Array;
	// the nodes: where each one's edges begin and how many there are
	private readonly nFirst: Int32Array;
	private readonly nCount: Int32Array;
	private edges = 0;
	private nodes = 0;
	private readonly base: Go;
	private readonly work: Go;
	/** Games played in this search. */
	playouts = 0;
	// scratch for one game
	private readonly pathEdge: Int32Array;
	private readonly pathNode: Int32Array;
	private readonly seq: Int32Array;
	private readonly first: Int8Array;
	private readonly empties: Int32Array;
	private readonly where: Int32Array;
	private readonly maxLen: number;

	constructor(n = 9, rand: () => number = Math.random, o: { edges?: number } = {}) {
		this.n = n;
		this.rand = rand;
		const cap = o.edges ?? 300_000;
		this.eMove = new Int16Array(cap);
		this.eN = new Float32Array(cap);
		this.eW = new Float32Array(cap);
		this.eRN = new Float32Array(cap);
		this.eRW = new Float32Array(cap);
		this.eChild = new Int32Array(cap);
		const nodeCap = Math.ceil(cap / 4) + 2;
		this.nFirst = new Int32Array(nodeCap);
		this.nCount = new Int32Array(nodeCap);
		this.base = new Go(n);
		this.work = new Go(n);
		this.maxLen = n * n * 3;
		this.pathEdge = new Int32Array(this.maxLen + 8);
		this.pathNode = new Int32Array(this.maxLen + 8);
		this.seq = new Int32Array(this.maxLen + 8);
		this.first = new Int8Array(this.base.cells.length);
		this.empties = new Int32Array(n * n);
		this.where = new Int32Array(this.base.cells.length);
	}

	/** Forget the last search and begin one from this position, for the side to move in it. */
	begin(pos: Go): void {
		this.base.copyFrom(pos);
		this.edges = 0;
		this.nodes = 0;
		this.playouts = 0;
		this.work.copyFrom(pos);
		this.grow(this.work, false);
	}

	/** The side the search plays for. */
	get side(): Stone {
		return this.base.turn;
	}

	/**
	 * Play games for up to `ms` milliseconds, or until `cap` games have been played in all.
	 * True when the cap is reached (or there is nothing to search).
	 */
	run(ms: number, cap: number): boolean {
		if (this.nCount[0] === 0) return true;
		const until = now() + ms;
		while (this.playouts < cap) {
			// a few games between looks at the clock
			for (let k = 0; k < 4 && this.playouts < cap; k++) this.once();
			if (now() >= until) break;
		}
		return this.playouts >= cap;
	}

	/** The moves from the root, most played first. */
	ranked(): Ranked[] {
		const out: Ranked[] = [];
		const a = this.nFirst[0];
		for (let e = a; e < a + this.nCount[0]; e++) out.push({ move: this.eMove[e], visits: this.eN[e] - PRIOR_N, rate: this.eW[e] / this.eN[e] });
		out.sort((x, y) => y.visits - x.visits);
		return out;
	}

	/* -------------------------------------------------------------- one game */

	private once(): void {
		const g = this.work;
		g.copyFrom(this.base);
		let node = 0;
		let depth = 0;
		let len = 0;
		// down the tree
		while (!g.over && depth < this.maxLen) {
			const e = this.pick(node);
			this.pathNode[depth] = node;
			this.pathEdge[depth++] = e;
			const m = this.eMove[e];
			g.play(m);
			this.seq[len++] = m;
			const child = this.eChild[e];
			if (child >= 0) {
				node = child;
				continue;
			}
			if (!g.over && this.eN[e] - PRIOR_N >= GROW_AT) {
				const made = this.grow(g, true);
				if (made >= 0) this.eChild[e] = made;
			}
			break;
		}
		// then at random to the end
		len = this.rollout(g, len);
		const { margin } = g.count();
		const winner: Stone = margin > 0 ? BLACK : other(BLACK);
		const start = this.base.turn;
		// back up: each edge's games and wins, and RAVE for every edge whose move its side played later in this game
		const first = this.first;
		first.fill(0);
		for (let k = len - 1; k >= 0; k--) {
			const colour = k % 2 === 0 ? start : other(start);
			const m = this.seq[k];
			if (m >= 0) first[m] = colour;
			if (k >= depth) continue;
			const win = winner === colour ? 1 : 0;
			const e = this.pathEdge[k];
			this.eN[e] += 1;
			this.eW[e] += win;
			const nd = this.pathNode[k];
			const a = this.nFirst[nd];
			const b = a + this.nCount[nd];
			for (let f = a; f < b; f++) {
				const mv = this.eMove[f];
				if (mv >= 0 && first[mv] === colour) {
					this.eRN[f] += 1;
					this.eRW[f] += win;
				}
			}
		}
		this.playouts++;
	}

	/** The edge to follow from a node: its own rate and its RAVE rate, blended, with a little curiosity. */
	private pick(node: number): number {
		const a = this.nFirst[node];
		const b = a + this.nCount[node];
		let total = 0;
		for (let e = a; e < b; e++) total += this.eN[e];
		const logN = Math.log(total + 1);
		let best = a;
		let bestV = -Infinity;
		for (let e = a; e < b; e++) {
			const n = this.eN[e];
			const q = this.eW[e] / n;
			const rn = this.eRN[e];
			const rq = rn > 0 ? this.eRW[e] / rn : q;
			const beta = Math.sqrt(RAVE_K / (3 * n + RAVE_K));
			const v = (1 - beta) * q + beta * rq + EXPLORE * Math.sqrt(logN / n);
			if (v > bestV) {
				bestV = v;
				best = e;
			}
		}
		return best;
	}

	/**
	 * Give the position its moves as a new node. Each starts with a prior: a take or an escape from
	 * atari is liked, putting oneself in atari is not, and the first line is poor early on.
	 * Returns the node, or -1 when the store is full.
	 */
	private grow(g: Go, inTree: boolean): number {
		const node = this.nodes;
		if (node >= this.nCount.length) return -1;
		const room = this.eMove.length - this.edges;
		const me = g.turn;
		const n = this.n;
		const start = this.edges;
		let count = 0;
		const early = g.moves < (n * n) / 4;
		const lastX = g.last >= 0 ? g.x(g.last) : -9;
		const lastY = g.last >= 0 ? g.y(g.last) : -9;
		for (let k = 0; k < g.points.length; k++) {
			const p = g.points[k];
			if (g.cells[p] !== EMPTY || g.isEye(p, me) || g.check(p) !== 'ok') continue;
			if (count >= room) return -1;
			const e = start + count++;
			const wins = this.prior(g, p, me, early, lastX, lastY);
			this.eMove[e] = p;
			this.eN[e] = PRIOR_N;
			this.eW[e] = wins;
			this.eRN[e] = 0;
			this.eRW[e] = 0;
			this.eChild[e] = -1;
		}
		// with nothing to play, or the other side just passed, a pass is a move here too (but never at the root:
		// whether he passes there is decided outside the search)
		if (inTree && (count === 0 || g.passes === 1)) {
			if (count >= room) return -1;
			const e = start + count++;
			this.eMove[e] = PASS;
			this.eN[e] = PRIOR_N;
			this.eW[e] = PRIOR_N / 2;
			this.eRN[e] = 0;
			this.eRW[e] = 0;
			this.eChild[e] = -1;
		}
		if (!inTree && count === 0) {
			this.nFirst[node] = start;
			this.nCount[node] = 0;
			this.nodes++;
			return node;
		}
		this.nFirst[node] = start;
		this.nCount[node] = count;
		this.edges += count;
		this.nodes++;
		return node;
	}

	/** Wins out of PRIOR_N that a move starts with. */
	private prior(g: Go, p: number, me: Stone, early: boolean, lastX: number, lastY: number): number {
		const c = g.cells;
		const w = g.w;
		const foe = other(me);
		let wins = PRIOR_N / 2;
		let saves = false;
		let takes = false;
		for (let k = 0; k < 4; k++) {
			const q = k === 0 ? p + 1 : k === 1 ? p - 1 : k === 2 ? p + w : p - w;
			const v = c[q];
			if (v === foe && g.liberties(q, 2) === 1) takes = true;
			else if (v === me && g.liberties(q, 2) === 1) saves = true;
		}
		if (takes) wins += 3;
		else {
			// does it leave itself with one liberty?
			c[p] = me;
			const libs = g.liberties(p, 2);
			c[p] = EMPTY;
			if (libs <= 1) wins -= 4;
			else if (saves) wins += 2;
		}
		const x = g.x(p);
		const y = g.y(p);
		const line = Math.min(x, y, this.n - 1 - x, this.n - 1 - y);
		if (early) {
			if (line === 0) wins -= 2.5;
			else if (line === 1) wins -= 0.8;
			else if (line === 2 || line === 3) wins += 0.6;
		} else if (line === 0) wins -= 0.6;
		if (Math.abs(x - lastX) <= 1 && Math.abs(y - lastY) <= 1) wins += 0.7;
		return Math.max(0.2, Math.min(PRIOR_N - 0.2, wins));
	}

	/** Play the game out: random moves that fill no eye of one's own, but a chain in atari is taken or saved first. */
	private rollout(g: Go, len: number): number {
		const E = this.empties;
		const W = this.where;
		let ne = 0;
		for (let k = 0; k < g.points.length; k++) {
			const p = g.points[k];
			if (g.cells[p] === EMPTY) {
				W[p] = ne;
				E[ne++] = p;
			}
		}
		const cap = this.base.moves + this.maxLen;
		const rand = this.rand;
		while (!g.over && g.moves < cap && len < this.seq.length) {
			const me = g.turn;
			let played = NONE;
			// the last move: take what it left in atari, or save what of ours it put there
			if (g.last >= 0 && rand() < 0.85) {
				const t = this.tactic(g, me);
				if (t >= 0 && g.play(t)) played = t;
			}
			if (played === NONE && ne > 0) {
				const r = (rand() * ne) | 0;
				for (let k = 0; k < ne; k++) {
					let j = r + k;
					if (j >= ne) j -= ne;
					const p = E[j];
					if (g.isEye(p, me)) continue;
					if (g.play(p)) {
						played = p;
						break;
					}
				}
			}
			if (played === NONE) {
				g.play(PASS);
				this.seq[len++] = PASS;
				continue;
			}
			this.seq[len++] = played;
			// keep the list of empty points: the one played leaves it, the stones taken join it
			const j = W[played];
			const lastP = E[--ne];
			E[j] = lastP;
			W[lastP] = j;
			for (let t = 0; t < g.tookCount; t++) {
				const p = g.took[t];
				W[p] = ne;
				E[ne++] = p;
			}
		}
		return len;
	}

	/** A move the last one asks for: the liberty of its chain if that chain has only one, else the liberty of one of ours it put in atari. */
	private tactic(g: Go, me: Stone): number {
		const last = g.last;
		const c = g.cells;
		if (c[last] !== EMPTY && g.liberties(last, 2) === 1) {
			const lib = g.lastLiberty;
			if (!g.isEye(lib, me)) return lib;
		}
		const w = g.w;
		for (let k = 0; k < 4; k++) {
			const q = k === 0 ? last + 1 : k === 1 ? last - 1 : k === 2 ? last + w : last - w;
			if (c[q] === me && g.liberties(q, 2) === 1) {
				const lib = g.lastLiberty;
				// only if running there gives it room
				let open = 0;
				if (c[lib + 1] === EMPTY) open++;
				if (c[lib - 1] === EMPTY) open++;
				if (c[lib + w] === EMPTY) open++;
				if (c[lib - w] === EMPTY) open++;
				if (open >= 2) return lib;
			}
		}
		return NONE;
	}
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/* ------------------------------------------------------------------ the emperor's decision */

/**
 * Whether to pass without searching at all: the other side has passed, and the count as it stands
 * gives him the game. Passing ends it there.
 */
export function passWins(pos: Go): boolean {
	return pos.passes === 1 && pos.count().winner === pos.turn;
}

/**
 * The move he makes when his search is done. He passes when there is nothing left to play, when he
 * has won and the board is settled, or when the game is lost and the other side has passed (or the
 * board is nearly full). `hard` marks a choice between near-equal moves in a close game: he takes a
 * moment over it.
 */
export function decide(pos: Go, mind: Mind): Choice {
	if (passWins(pos)) return { move: PASS, why: 'wins', rate: 1, hard: false };
	const ranked = mind.ranked();
	if (!ranked.length) return { move: PASS, why: 'nothing', rate: 0, hard: false };
	const best = ranked[0];
	const second = ranked[1];
	const late = pos.moves > pos.n * pos.n * 0.7;
	if (best.rate > 0.93 && pos.settled()) return { move: PASS, why: 'settled', rate: best.rate, hard: false };
	if (best.rate < 0.06 && (pos.passes === 1 || late)) return { move: PASS, why: 'hopeless', rate: best.rate, hard: false };
	const hard = !!second && best.rate > 0.25 && best.rate < 0.75 && second.visits > best.visits * 0.55;
	return { move: best.move, why: 'move', rate: best.rate, hard };
}
