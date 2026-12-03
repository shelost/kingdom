/**
 * The rules of the Western Flower Field (서천꽃밭), with no three.js in them: a bed's stages, its
 * growth and its needs, the water jar, the basket, and Bari's request. `game.ts` draws what these say.
 *
 * A bed goes through its work in order: till it, sow it, water it, weed it as it grows, and gather
 * the bloom. A flower grows only while its soil holds water and no weeds stand in the row. One
 * watering holds half the growing, so a flower wants water twice; left dry it droops and waits, and
 * it never dies. A bloom left on the stalk too long drops its petals: that bloom is wasted, and the
 * bed goes back to bare earth to be tilled again.
 *
 * Bari asks for the five flowers that bring a person back, one of each, and takes them only in their
 * order: bone, flesh, blood, breath, soul (the Igong bonpuri's five; `src/lib/flowers.ts`).
 */
import { FLOWER_DEFS, type FlowerDef } from '$lib/flowers';
import { rng } from '../core/rng';

/** The five that raise the dead, in the order they are laid on the body. */
export const FIVE = ['bone', 'flesh', 'blood', 'breath', 'soul'] as const;
export type Seed = (typeof FIVE)[number];

/** Each seed's entry in the wiki's flower list: its names, colour and nature, used as written. */
export const FLOWER = Object.fromEntries(
	FIVE.map((id) => {
		const def = FLOWER_DEFS.find((f) => f.id === id);
		if (!def) throw new Error(`flowers: no FLOWER_DEFS entry for ${id}`);
		return [id, def];
	})
) as Record<Seed, FlowerDef>;

/** Seconds of watered, weeded growing from seed to bloom. */
export const GROW = 30;
/** Seconds of growing one watering holds: half, so a flower wants water twice. */
export const SOAK = GROW / 2;
/** Seconds a bloom keeps on the stalk before its petals drop. */
export const HOLD = 50;
/** Beds' worth of water the jar holds. */
export const JAR = 3;
/** The weeds come up once in a growing, somewhere in this span of it. */
export const WEEDS: readonly [number, number] = [0.22, 0.78];

export type Stage = 'wild' | 'tilled' | 'growing' | 'bloom';
/** What a bed wants next: the one thing the Work button does there. */
export type Need = 'till' | 'sow' | 'water' | 'weed' | 'wait' | 'gather';

export type Bed = {
	stage: Stage;
	seed: Seed | null;
	/** 0 at sowing, 1 in bloom. */
	growth: number;
	/** Seconds of growing the soil still holds; 0 is dry. */
	water: number;
	weeds: boolean;
	/** Where in the growing the weeds come up, and whether they have come yet. */
	weedAt: number;
	weedsCame: boolean;
	/** Seconds in bloom. */
	age: number;
	/** Times watered in this growing. */
	waterings: number;
	/** Worked before: bare earth now, not the first grass. For the picture only. */
	fallow: boolean;
};

export type Field = {
	beds: Bed[];
	/** Beds' worth of water in the jar. */
	jar: number;
	/** Blooms gathered and not yet given. */
	basket: Seed[];
	/** How many of the five Bari has, in order. */
	given: number;
	/** Blooms that dropped on the stalk. */
	wasted: number;
	gathered: number;
	rand: () => number;
};

export const newBed = (): Bed => ({
	stage: 'wild',
	seed: null,
	growth: 0,
	water: 0,
	weeds: false,
	weedAt: 0.5,
	weedsCame: false,
	age: 0,
	waterings: 0,
	fallow: false
});

export function newField(beds = 9, seed = 1): Field {
	return { beds: Array.from({ length: beds }, newBed), jar: JAR, basket: [], given: 0, wasted: 0, gathered: 0, rand: rng(seed) };
}

export function need(b: Bed): Need {
	switch (b.stage) {
		case 'wild':
			return 'till';
		case 'tilled':
			return 'sow';
		case 'bloom':
			return 'gather';
		case 'growing':
			if (b.weeds) return 'weed';
			return b.water > 0 ? 'wait' : 'water';
	}
}

/** Back to bare earth after a gathering or a drop. */
function clear(b: Bed): void {
	Object.assign(b, newBed(), { fallow: true });
}

/** What a press of Work did: the job done, or why nothing was. */
export type Did = 'till' | 'sow' | 'water' | 'weed' | 'gather' | 'dry-jar' | 'growing';

/** Do the next thing bed `i` needs. `seed` is what to sow if it wants sowing. */
export function work(f: Field, i: number, seed: Seed): Did {
	const b = f.beds[i];
	switch (need(b)) {
		case 'till':
			b.stage = 'tilled';
			b.fallow = true;
			return 'till';
		case 'sow':
			b.stage = 'growing';
			b.seed = seed;
			b.growth = 0;
			b.water = 0;
			b.weeds = false;
			b.weedsCame = false;
			b.weedAt = WEEDS[0] + f.rand() * (WEEDS[1] - WEEDS[0]);
			b.waterings = 0;
			return 'sow';
		case 'water':
			if (f.jar <= 0) return 'dry-jar';
			f.jar--;
			b.water = SOAK;
			b.waterings++;
			return 'water';
		case 'weed':
			b.weeds = false;
			return 'weed';
		case 'gather':
			f.basket.push(b.seed!);
			f.gathered++;
			clear(b);
			return 'gather';
		case 'wait':
			return 'growing';
	}
}

/** One of the children waters a dry bed: no jar needed. True if the bed wanted it. */
export function childWater(f: Field, i: number): boolean {
	const b = f.beds[i];
	if (need(b) !== 'water') return false;
	b.water = SOAK;
	b.waterings++;
	return true;
}

/** Fill the jar at the spring. True if it was not already full. */
export function fill(f: Field): boolean {
	const was = f.jar;
	f.jar = JAR;
	return was < JAR;
}

/** What happened in a tick, by bed index. Reused from tick to tick: read it before the next. */
export type Events = { bloomed: number[]; dropped: number[]; weeds: number[]; dried: number[] };
export const newEvents = (): Events => ({ bloomed: [], dropped: [], weeds: [], dried: [] });

const EPS = 1e-9;

/** Let `dt` seconds pass in every bed. */
export function tick(f: Field, dt: number, ev: Events = newEvents()): Events {
	ev.bloomed.length = ev.dropped.length = ev.weeds.length = ev.dried.length = 0;
	f.beds.forEach((b, i) => {
		if (b.stage === 'growing') {
			if (b.weeds || b.water <= 0) return;
			let d = Math.min(dt, b.water, (1 - b.growth) * GROW);
			if (!b.weedsCame) d = Math.min(d, Math.max(0, (b.weedAt - b.growth) * GROW));
			b.growth += d / GROW;
			b.water -= d;
			if (!b.weedsCame && b.growth >= b.weedAt - EPS) {
				b.weeds = true;
				b.weedsCame = true;
				ev.weeds.push(i);
			}
			if (b.growth >= 1 - EPS) {
				b.stage = 'bloom';
				b.growth = 1;
				b.water = 0;
				b.weeds = false;
				b.age = 0;
				ev.bloomed.push(i);
			} else if (b.water <= EPS) {
				b.water = 0;
				ev.dried.push(i);
			}
		} else if (b.stage === 'bloom') {
			b.age += dt;
			if (b.age >= HOLD) {
				f.wasted++;
				clear(b);
				ev.dropped.push(i);
			}
		}
	});
	return ev;
}

/* ------------------------------------------------------------------ Bari's request */

/** The flower Bari needs next, or null when she has all five. */
export const wantNext = (f: Field): Seed | null => FIVE[f.given] ?? null;

export const done = (f: Field): boolean => f.given >= FIVE.length;

/**
 * Bari takes from the basket every bloom that comes next in the order, and nothing out of it: a soul
 * flower waits in the basket until the breath has been given. Returns what she took.
 */
export function give(f: Field): Seed[] {
	const took: Seed[] = [];
	for (;;) {
		const want = wantNext(f);
		const at = want ? f.basket.indexOf(want) : -1;
		if (at < 0) break;
		f.basket.splice(at, 1);
		f.given++;
		took.push(want!);
	}
	return took;
}

/**
 * The flowers still to be grown, in order: those Bari has not been given, less those already in the
 * basket or in a bed.
 */
export function wanted(f: Field): Seed[] {
	const have = new Map<Seed, number>();
	const count = (s: Seed | null) => s && have.set(s, (have.get(s) ?? 0) + 1);
	f.basket.forEach(count);
	for (const b of f.beds) if (b.stage === 'growing' || b.stage === 'bloom') count(b.seed);
	const out: Seed[] = [];
	for (const s of FIVE.slice(f.given)) {
		const n = have.get(s) ?? 0;
		if (n > 0) have.set(s, n - 1);
		else out.push(s);
	}
	return out;
}

/** How the time reads on the card: 3:07. */
export const clock = (seconds: number): string => {
	const s = Math.max(0, Math.round(seconds));
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
