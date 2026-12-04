import type { Text } from '../core/types';
import type { Dress } from '$lib/walk/figure';
import { EMPTY, PLANK, SOLID, makeGrid, setTile, tileAt, type Grid, type Tuning } from './physics';

/**
 * A level is a file of rows of characters. This reads one into a grid and lists of things; it knows
 * nothing of how they are drawn. The next land on Kangrim's road is a new file in `levels/`, not new
 * code here.
 *
 * A level is written in sections, in the order he walks them. Each section is drawn as a map, west on
 * the left, every row the same length:
 *
 *   ' '  air                       '#'  earth or rock              '='  a plank (stood on, passed through)
 *   '~'  water: a fall             'o'  road money                 'g'  a road ghost
 *   'h'  a hook for the cord       'c'  a cairn (checkpoint)       'S'  where he starts
 *   'E'  the gate at the end       'G'  a guardian                 'B'  the guardian's barrier
 *   'L'  the guardian's lift at rest, and 'l' in the same column where it stops
 *   'r'  a raft, on the water under it                            'v'  stones fall from here
 *   'm'  a float: a raft over a drop instead of water (a cloud, a lotus leaf, a slab), bank to bank
 *   'W'  the warden of a fight: where the boss of a `fight` level stands
 *   'T' 'H' 'P' 'F'  things only drawn: the land's tree, its house, its post, its fence (see `lands.ts`)
 *
 * The marks of the lands' own ways, each used where its land asks for it:
 *   'R'  a rider who charges down the road at him (the steppe)     'k'  a foot soldier on patrol: jump on him, or strike
 *   'x'  a low hurdle across the road, a blow to touch              'X'  a tall one
 *   'a'  a skin of air for the thin air of the plateau              'f'  a fire vent in the ground that flares by turns
 *   'i'  a ledge of mud brick that gives way under him, and is there again later
 *   'Z'  a seat under the bodhi tree: sit still there, and the lotus leaves ('*') of that stretch come up to stand on
 *   'u'  a palm-leaf sutra: for a while no ghost can touch him, and those that try are bound
 *
 * Things that stand (cairns, guardians, the gate, the start, drawn things) rest on the first ground under their mark.
 */

export type Section = {
	id: string;
	name: Text;
	/** How this stretch is dressed: the drawing side reads it, the rules do not. */
	look: string;
	rows: string[];
};

export type GuardianSpec = {
	id: string;
	name: Text;
	/** What it keeps. */
	role: Text;
	/** What it says hungry, and fed. */
	asks: Text;
	thanks: Text;
	/** How it is dressed: a plain figure (`dress`), or one of the hall's named figures (`cast`, an id the cast knows). */
	dress?: Dress;
	cast?: string;
	/** What its barrier looks like: a wattle gate, a palisade, a frontier pass, stone, or a gate of the dead. */
	gate?: 'wicker' | 'palisade' | 'pass' | 'stone' | 'spirit';
};

/** How a stop is played: a run of platforms, a gallop on horseback, a duel, or a dive with nothing to do. */
export type Mode = 'level' | 'ride' | 'fight' | 'dive';

/** What he carries in a land that gives him a weapon: a strike ahead, or a shot (`sim.ts`). */
export type Weapon = 'dagger' | 'crossbow' | 'bow' | 'sling';

/** The one he fights in a `fight` level. */
export type BossSpec = { name: Text; role: Text; hp: number; cast?: string; dress?: Dress; scale?: number };

export type LevelFile = {
	id: string;
	/** The stop on the road this level is (`KANGRIM_ROAD` in `src/lib/kangrimRoad.ts`). */
	stop: string;
	name: Text;
	/** The painted distance behind it. */
	backdrop: string;
	/** The way he walks: -1 west (leftward), 1 east. */
	heading: -1 | 1;
	/** How it is played; a run of platforms if unset. */
	mode?: Mode;
	/** Whom he fights, where the level's `mode` is `fight`: stands at the `W`. */
	boss?: BossSpec;
	/** The width of every raft, in metres (a boat that carries him over a sea); `RAFT_WIDTH` if unset. */
	raftW?: number;
	/** How fast the rafts drift, in metres a second; the default if unset. */
	raftSpeed?: number;
	/** A weapon of the land, his from the start of it. */
	weapon?: Weapon;
	/** The air is thin: his breath runs down, and slows him, unless he finds skins of air (`a`). */
	thin?: boolean;
	/** How high the view stands over him, as a share of the screen; low (or under zero) sets the ground high on the screen. */
	eye?: number;
	/** In the order he walks them. */
	sections: Section[];
	/** In the order he meets them. */
	guardians: GuardianSpec[];
	/** What the result card says when he is out by the gate. */
	ending: { title: Text; text: Text };
	tuning?: Partial<Tuning>;
};

export type Point = { x: number; y: number };

export type GhostSpot = Point & { min: number; max: number };
export type RaftSpot = Point & { min: number; max: number; w: number; float?: boolean };
export type Checkpoint = Point & { section: number };
export type GuardianSpot = Point & {
	spec: GuardianSpec;
	/** Tiles shut until it is fed, as `[cx, cy]`. */
	barrier: [number, number][];
	/** A platform it sends up once fed. */
	lift: { x: number; y0: number; y1: number; w: number } | null;
};
export type Prop = Point & { kind: string };
export type FoeSpot = Point & { kind: 'rider' | 'soldier'; min: number; max: number };
export type Hurdle = Point & { tall: boolean };
export type Span = { id: string; name: Text; look: string; x0: number; x1: number };

export type Level = {
	file: LevelFile;
	w: number;
	h: number;
	/** The ground as it is with every barrier shut. A game copies it before changing it. */
	grid: Grid;
	/** 1 where a tile is water. */
	wet: Uint8Array;
	start: Point;
	gate: Point;
	coins: Point[];
	ghosts: GhostSpot[];
	hooks: Point[];
	checkpoints: Checkpoint[];
	guardians: GuardianSpot[];
	rafts: RaftSpot[];
	droppers: Point[];
	/** Where the boss of a fight stands. */
	boss: Point | null;
	foes: FoeSpot[];
	hurdles: Hurdle[];
	airs: Point[];
	/** Fire vents, at the ground they open in. */
	vents: Point[];
	/** Ledges that give way, as `[cx, cy]`: planks in the grid until they go. */
	crumbles: [number, number][];
	/** Seats of meditation, and the lotus leaves each brings up (`[cx, cy]`, empty in the grid until then). */
	seats: (Point & { lotus: [number, number][] })[];
	sutras: Point[];
	props: Prop[];
	/** The sections as stretches of the map, west to east. */
	spans: Span[];
};

const PROPS: Record<string, string> = { T: 'pine', H: 'house', P: 'post', F: 'fence' };
const KNOWN = new Set([' ', '.', '#', '=', '~', 'o', 'g', 'h', 'c', 'S', 'E', 'G', 'B', 'L', 'l', 'r', 'm', 'v', 'W', 'R', 'k', 'x', 'X', 'a', 'f', 'i', 'Z', '*', 'u', ...Object.keys(PROPS)]);

export const RAFT_WIDTH = 3;
export const LIFT_WIDTH = 3;
/** How far the deck of a raft or a lift stands above the row it rests in, and how far the water lies below its brim. */
export const RAFT_RISE = 0.12;
export const WATER_DIP = 0.2;
/** How high over the ground a road ghost hangs. */
export const GHOST_FLOAT = 0.95;

export function isWet(l: Level, cx: number, cy: number): boolean {
	return cx >= 0 && cx < l.w && cy >= 0 && cy < l.h && l.wet[cy * l.w + cx] === 1;
}

/** Read a level file. Throws, naming the section and row, if the drawing is not a clean rectangle or uses an unknown mark. */
export function parseLevel(file: LevelFile): Level {
	if (!file.sections.length) throw new Error(`level ${file.id}: no sections`);
	const h = Math.max(...file.sections.map((s) => s.rows.length));
	// sections are listed as walked; the map runs west to east
	const order = file.heading < 0 ? [...file.sections].reverse() : [...file.sections];
	const rows: string[] = Array.from({ length: h }, () => '');
	const spans: Span[] = [];
	for (const s of order) {
		const width = s.rows[0]?.length ?? 0;
		if (!width) throw new Error(`level ${file.id}: section ${s.id} is empty`);
		s.rows.forEach((row, i) => {
			if (row.length !== width) throw new Error(`level ${file.id}: section ${s.id}, row ${i + 1} is ${row.length} wide, the first is ${width}`);
			for (const ch of row) if (!KNOWN.has(ch)) throw new Error(`level ${file.id}: section ${s.id}, row ${i + 1}: unknown mark "${ch}"`);
		});
		const pad = h - s.rows.length;
		const x0 = rows[0].length;
		for (let i = 0; i < h; i++) rows[i] += i < pad ? ' '.repeat(width) : s.rows[i - pad];
		spans.push({ id: s.id, name: s.name, look: s.look, x0, x1: x0 + width });
	}
	const w = rows[0].length;
	const grid = makeGrid(w, h);
	const wet = new Uint8Array(w * h);
	const at = (cx: number, cy: number) => (cx < 0 || cx >= w || cy < 0 || cy >= h ? ' ' : rows[h - 1 - cy][cx]);

	for (let cy = 0; cy < h; cy++) {
		for (let cx = 0; cx < w; cx++) {
			const ch = at(cx, cy);
			if (ch === '#' || ch === 'B') setTile(grid, cx, cy, SOLID);
			else if (ch === '=' || ch === 'i') setTile(grid, cx, cy, PLANK);
			else if (ch === '~') wet[cy * w + cx] = 1;
		}
	}
	/** The top of the first ground at or under a cell. */
	const rest = (cx: number, cy: number) => {
		let y = cy;
		while (y > 0 && tileAt(grid, cx, y - 1) === EMPTY) y--;
		return y;
	};
	const sectionAt = (x: number) => {
		const i = spans.findIndex((s) => x >= s.x0 && x < s.x1);
		// counted in the order walked
		return file.heading < 0 ? spans.length - 1 - i : i;
	};

	const level: Level = { file, w, h, grid, wet, start: { x: 2, y: 2 }, gate: { x: w - 2, y: 2 }, coins: [], ghosts: [], hooks: [], checkpoints: [], guardians: [], rafts: [], droppers: [], boss: null, foes: [], hurdles: [], airs: [], vents: [], crumbles: [], seats: [], sutras: [], props: [], spans };
	const lotus: [number, number][] = [];
	const barriers: [number, number][] = [];
	const lifts: { cx: number; y0: number; y1: number }[] = [];
	let starts = 0;
	let gates = 0;

	for (let cy = 0; cy < h; cy++) {
		for (let cx = 0; cx < w; cx++) {
			const ch = at(cx, cy);
			const x = cx + 0.5;
			switch (ch) {
				case 'o':
					level.coins.push({ x, y: cy + 0.5 });
					break;
				case 'h':
					level.hooks.push({ x, y: cy + 0.5 });
					break;
				case 'v':
					level.droppers.push({ x, y: cy + 0.5 });
					break;
				case 'W':
					level.boss = { x, y: rest(cx, cy) };
					break;
				case 'R':
				case 'k': {
					// a soldier walks his stretch of ground, four tiles either way and never off its edge; a rider comes on down the whole road
					const y = rest(cx, cy);
					const firm = (c: number) => tileAt(grid, c, y - 1) !== EMPTY && tileAt(grid, c, y) === EMPTY && !isWetCell(c, y - 1);
					let min = cx;
					let max = cx;
					if (ch === 'k') {
						while (cx - min < 4 && firm(min - 1)) min--;
						while (max - cx < 4 && firm(max + 1)) max++;
					}
					level.foes.push({ x, y, kind: ch === 'R' ? 'rider' : 'soldier', min: min + 0.5, max: max + 0.5 });
					break;
				}
				case 'x':
				case 'X':
					level.hurdles.push({ x, y: rest(cx, cy), tall: ch === 'X' });
					break;
				case 'a':
					level.airs.push({ x, y: cy + 0.5 });
					break;
				case 'u':
					level.sutras.push({ x, y: cy + 0.5 });
					break;
				case 'f':
					level.vents.push({ x, y: rest(cx, cy) });
					break;
				case 'i':
					level.crumbles.push([cx, cy]);
					break;
				case 'Z':
					level.seats.push({ x, y: rest(cx, cy), lotus: [] });
					break;
				case '*':
					lotus.push([cx, cy]);
					break;
				case 'S':
					level.start = { x, y: rest(cx, cy) };
					starts++;
					break;
				case 'E':
					level.gate = { x, y: rest(cx, cy) };
					gates++;
					break;
				case 'c':
					level.checkpoints.push({ x, y: rest(cx, cy), section: sectionAt(cx) });
					break;
				case 'G':
					level.guardians.push({ x, y: rest(cx, cy), spec: file.guardians[0], barrier: [], lift: null });
					break;
				case 'B':
					barriers.push([cx, cy]);
					break;
				case 'L': {
					let top = cy;
					for (let y = cy + 1; y < h; y++) if (at(cx, y) === 'l') top = y;
					if (top === cy) throw new Error(`level ${file.id}: the lift at column ${cx} has no stop (an "l" above it)`);
					// its deck stands a little proud of the ground at both ends, so it is stepped onto and off
				lifts.push({ cx, y0: rest(cx, cy) + RAFT_RISE, y1: top + RAFT_RISE });
					break;
				}
				case 'g': {
					// it drifts over the ground it was set above, as far as four tiles either way and never through a wall.
					// It keeps two tiles back from any drop or wall: a man who lands on its ground has a breath before it reaches him.
					const over = (c: number) => {
						const floor = rest(c, cy);
						return tileAt(grid, c, cy) === EMPTY && floor > 0 && floor >= cy - 3 && !isWetCell(c, floor);
					};
					const roomy = (c: number, d: number) => over(c) && over(c + d) && over(c + 2 * d);
					let min = cx;
					let max = cx;
					while (cx - min < 4 && roomy(min - 1, -1)) min--;
					while (max - cx < 4 && roomy(max + 1, 1)) max++;
					level.ghosts.push({ x, y: cy + GHOST_FLOAT, min: min + 0.5, max: max + 0.5 });
					break;
				}
				case 'r': {
					// it drifts over the water under it, bank to bank
					const afloat = (c: number) => at(c, cy - 1) === '~' && tileAt(grid, c, cy) !== SOLID;
					if (!afloat(cx)) throw new Error(`level ${file.id}: the raft at column ${cx} has no water under it`);
					let min = cx;
					let max = cx;
					while (afloat(min - 1)) min--;
					while (afloat(max + 1)) max++;
					const rw = file.raftW ?? RAFT_WIDTH;
					const half = rw / 2;
					level.rafts.push({ x, y: cy + RAFT_RISE, min: Math.min(x, min + half), max: Math.max(x, max + 1 - half), w: rw });
					break;
				}
				case 'm': {
					// it drifts over the drop under it, from one edge of ground to the other
					const open = (c: number) => c >= 0 && c < w && tileAt(grid, c, cy) === EMPTY && tileAt(grid, c, cy - 1) !== SOLID && tileAt(grid, c, cy - 2) !== SOLID;
					if (!open(cx)) throw new Error(`level ${file.id}: the float at column ${cx} has ground under it`);
					let min = cx;
					let max = cx;
					while (open(min - 1)) min--;
					while (open(max + 1)) max++;
					const half = RAFT_WIDTH / 2;
					level.rafts.push({ x, y: cy + RAFT_RISE, min: Math.min(x, min + half), max: Math.max(x, max + 1 - half), w: RAFT_WIDTH, float: true });
					break;
				}
				default:
					if (PROPS[ch]) level.props.push({ kind: PROPS[ch], x, y: rest(cx, cy) });
			}
		}
	}
	function isWetCell(cx: number, cy: number): boolean {
		return cx >= 0 && cx < w && cy >= 0 && cy < h && wet[cy * w + cx] === 1;
	}

	if (!!file.boss !== !!level.boss) throw new Error(`level ${file.id}: a boss and a "W" go together`);
	if (starts !== 1) throw new Error(`level ${file.id}: ${starts} starts (one "S" is needed)`);
	if (gates !== 1) throw new Error(`level ${file.id}: ${gates} gates (one "E" is needed)`);

	// everything met along the way is counted in the order walked
	const along = (a: Point, b: Point) => (a.x - b.x) * file.heading;
	level.checkpoints.sort(along);
	level.guardians.sort(along);
	level.ghosts.sort(along);
	level.hooks.sort(along);
	level.rafts.sort(along);
	level.foes.sort(along);
	level.seats.sort(along);
	if (lotus.length && !level.seats.length) throw new Error(`level ${file.id}: lotus leaves and no seat to bring them up`);
	// each leaf comes up for the seat behind it, the last he passes before reaching it
	for (const [cx, cy] of lotus) {
		let pick = level.seats[0];
		for (const st of level.seats) if ((cx + 0.5 - st.x) * file.heading >= 0) pick = st;
		pick.lotus.push([cx, cy]);
	}
	if (level.guardians.length !== file.guardians.length) throw new Error(`level ${file.id}: ${level.guardians.length} guardians drawn, ${file.guardians.length} named`);
	level.guardians.forEach((g, i) => (g.spec = file.guardians[i]));
	const nearest = (x: number) => {
		let best = level.guardians[0];
		for (const g of level.guardians) if (Math.abs(g.x - x) < Math.abs(best.x - x)) best = g;
		return best;
	};
	if ((barriers.length || lifts.length) && !level.guardians.length) throw new Error(`level ${file.id}: a barrier or a lift, and no guardian to keep it`);
	for (const cell of barriers) nearest(cell[0] + 0.5).barrier.push(cell);
	for (const l of lifts) nearest(l.cx + 0.5).lift = { x: l.cx + 0.5, y0: l.y0, y1: l.y1, w: LIFT_WIDTH };
	return level;
}

/** The section a place is in, counted in the order walked. */
export function sectionOf(l: Level, x: number): number {
	const i = l.spans.findIndex((s) => x >= s.x0 && x < s.x1);
	const k = i < 0 ? (x < 0 ? 0 : l.spans.length - 1) : i;
	return l.file.heading < 0 ? l.spans.length - 1 - k : k;
}

/** The map as text again, for a test's failure message or a look in the console. */
export function drawLevel(l: Level, mark?: Point): string {
	const out: string[] = [];
	for (let cy = l.h - 1; cy >= 0; cy--) {
		let row = '';
		for (let cx = 0; cx < l.w; cx++) {
			const t = tileAt(l.grid, cx, cy);
			let ch = t === SOLID ? '#' : t === PLANK ? '=' : isWet(l, cx, cy) ? '~' : ' ';
			if (mark && Math.floor(mark.x) === cx && Math.floor(mark.y) === cy) ch = '@';
			row += ch;
		}
		out.push(row);
	}
	return out.join('\n');
}
