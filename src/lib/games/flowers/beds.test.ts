import { describe, expect, it } from 'vitest';
import { FLOWER_DEFS } from '$lib/flowers';
import {
	FIVE,
	FLOWER,
	GROW,
	HOLD,
	JAR,
	SOAK,
	childWater,
	clock,
	done,
	fill,
	give,
	need,
	newEvents,
	newField,
	tick,
	wanted,
	wantNext,
	work,
	type Field
} from './beds';

/** Run the clock in small steps, as frames would. */
function pass(f: Field, seconds: number, step = 1 / 30) {
	const ev = newEvents();
	const seen = { bloomed: 0, dropped: 0, weeds: 0, dried: 0 };
	for (let t = 0; t < seconds - 1e-9; t += step) {
		tick(f, Math.min(step, seconds - t), ev);
		seen.bloomed += ev.bloomed.length;
		seen.dropped += ev.dropped.length;
		seen.weeds += ev.weeds.length;
		seen.dried += ev.dried.length;
	}
	return seen;
}

/** Tend bed 0 promptly until it blooms; count the waterings and the weedings. */
function tendToBloom(f: Field) {
	const b = f.beds[0];
	let waterings = 0;
	let weedings = 0;
	for (let n = 0; n < 2000 && b.stage !== 'bloom'; n++) {
		const k = need(b);
		if (k === 'water') {
			expect(work(f, 0, 'bone')).toBe('water');
			waterings++;
			fill(f);
		} else if (k === 'weed') {
			expect(work(f, 0, 'bone')).toBe('weed');
			weedings++;
		} else pass(f, 0.5);
	}
	return { waterings, weedings };
}

describe('the five flowers', () => {
	it('are the five of the Igong bonpuri, as the wiki has them, in their order', () => {
		expect(FIVE).toEqual(['bone', 'flesh', 'blood', 'breath', 'soul']);
		const orders = FIVE.map((s) => FLOWER[s].order!);
		for (let i = 1; i < orders.length; i++) expect(orders[i]).toBeGreaterThan(orders[i - 1]);
		for (const s of FIVE) {
			expect(FLOWER[s].kind).toBe('revive');
			expect(FLOWER_DEFS).toContain(FLOWER[s]);
		}
		expect(FLOWER.bone.name).toBe('Bone-Hone');
		expect(FLOWER.soul.korean).toBe('혼살이꽃');
		// the organ bloom of some Igong Maji tellings is not among them
		expect(FIVE).not.toContain('organ' as never);
	});
});

describe('a bed', () => {
	it('goes through its work in order: till, sow, water, weed, gather', () => {
		const f = newField(1, 3);
		const b = f.beds[0];
		expect(need(b)).toBe('till');
		expect(work(f, 0, 'flesh')).toBe('till');
		expect(need(b)).toBe('sow');
		expect(work(f, 0, 'flesh')).toBe('sow');
		expect(b.seed).toBe('flesh');
		expect(need(b)).toBe('water');
		const { waterings, weedings } = tendToBloom(f);
		expect(waterings).toBe(2);
		expect(weedings).toBe(1);
		expect(need(b)).toBe('gather');
		expect(work(f, 0, 'bone')).toBe('gather');
		expect(f.basket).toEqual(['flesh']);
		expect(need(b)).toBe('till');
		expect(b.fallow).toBe(true);
	});

	it('takes about half a minute of tended growing from seed to bloom', () => {
		const f = newField(1, 9);
		work(f, 0, 'bone');
		work(f, 0, 'bone');
		let t = 0;
		const ev = newEvents();
		while (f.beds[0].stage !== 'bloom' && t < 600) {
			const k = need(f.beds[0]);
			if (k === 'water' || k === 'weed') {
				work(f, 0, 'bone');
				fill(f);
			}
			tick(f, 0.05, ev);
			t += 0.05;
		}
		expect(t).toBeGreaterThan(GROW - 0.2);
		expect(t).toBeLessThan(GROW + 0.5);
	});

	it('wants water twice in every growing, wherever its weeds come', () => {
		for (let seed = 1; seed <= 30; seed++) {
			const f = newField(1, seed);
			work(f, 0, 'blood');
			work(f, 0, 'blood');
			expect(tendToBloom(f).waterings).toBe(2);
			expect(f.beds[0].waterings).toBe(2);
		}
	});

	it('left dry, droops and waits: it never grows and never dies', () => {
		const f = newField(1, 4);
		work(f, 0, 'soul');
		work(f, 0, 'soul');
		work(f, 0, 'soul'); // water once
		const seen = pass(f, SOAK + 5);
		const b = f.beds[0];
		const at = b.growth;
		expect(need(b) === 'water' || need(b) === 'weed').toBe(true);
		if (need(b) === 'weed') work(f, 0, 'soul');
		const g = b.growth;
		const later = pass(f, 1000);
		expect(b.stage).toBe('growing');
		expect(b.growth).toBe(g);
		expect(b.growth).toBeGreaterThanOrEqual(at);
		expect(later.dropped + seen.dropped).toBe(0);
		expect(f.wasted).toBe(0);
	});

	it('stops growing while weeds stand in it', () => {
		const f = newField(1, 5);
		work(f, 0, 'breath');
		work(f, 0, 'breath');
		const b = f.beds[0];
		b.weedAt = 0.3; // before the first water runs out
		work(f, 0, 'breath');
		const seen = pass(f, b.weedAt * GROW + 0.2);
		expect(seen.weeds).toBe(1);
		expect(b.weeds).toBe(true);
		expect(need(b)).toBe('weed');
		const g = b.growth;
		const water = b.water;
		pass(f, 20);
		expect(b.growth).toBe(g);
		expect(b.water).toBe(water);
		work(f, 0, 'breath');
		pass(f, 1);
		expect(b.growth).toBeGreaterThan(g);
	});

	it('drops a bloom left too long: wasted, and back to bare earth', () => {
		const f = newField(1, 6);
		work(f, 0, 'bone');
		work(f, 0, 'bone');
		tendToBloom(f);
		const seen = pass(f, HOLD - 1);
		expect(seen.dropped).toBe(0);
		expect(need(f.beds[0])).toBe('gather');
		const more = pass(f, 2);
		expect(more.dropped).toBe(1);
		expect(f.wasted).toBe(1);
		expect(f.beds[0].stage).toBe('wild');
		expect(f.basket).toEqual([]);
	});

	it('does nothing while it grows', () => {
		const f = newField(1, 2);
		work(f, 0, 'bone');
		work(f, 0, 'bone');
		work(f, 0, 'bone');
		expect(need(f.beds[0])).toBe('wait');
		expect(work(f, 0, 'bone')).toBe('growing');
	});
});

describe('the jar and the children', () => {
	it('holds three beds of water, and the spring fills it', () => {
		const f = newField(4, 1);
		for (let i = 0; i < 4; i++) {
			work(f, i, 'bone');
			work(f, i, 'bone');
		}
		expect(f.jar).toBe(JAR);
		expect(work(f, 0, 'bone')).toBe('water');
		expect(work(f, 1, 'bone')).toBe('water');
		expect(work(f, 2, 'bone')).toBe('water');
		expect(f.jar).toBe(0);
		expect(work(f, 3, 'bone')).toBe('dry-jar');
		expect(need(f.beds[3])).toBe('water');
		expect(fill(f)).toBe(true);
		expect(fill(f)).toBe(false);
		expect(work(f, 3, 'bone')).toBe('water');
	});

	it('a child waters only a bed that is dry, and needs no jar', () => {
		const f = newField(2, 1);
		f.jar = 0;
		expect(childWater(f, 0)).toBe(false); // wild
		work(f, 0, 'bone');
		work(f, 0, 'bone');
		expect(childWater(f, 0)).toBe(true);
		expect(f.beds[0].water).toBe(SOAK);
		expect(childWater(f, 0)).toBe(false); // already wet
		expect(f.jar).toBe(0);
	});
});

describe('Bari’s request', () => {
	it('is filled only in order', () => {
		const f = newField(1, 1);
		expect(wantNext(f)).toBe('bone');
		f.basket.push('soul', 'flesh');
		expect(give(f)).toEqual([]);
		expect(f.given).toBe(0);
		expect(f.basket).toEqual(['soul', 'flesh']);
		f.basket.push('bone');
		expect(give(f)).toEqual(['bone', 'flesh']);
		expect(f.basket).toEqual(['soul']);
		expect(wantNext(f)).toBe('blood');
		f.basket.push('breath');
		expect(give(f)).toEqual([]);
		f.basket.push('blood');
		expect(give(f)).toEqual(['blood', 'breath', 'soul']);
		expect(done(f)).toBe(true);
		expect(wantNext(f)).toBe(null);
		expect(f.basket).toEqual([]);
	});

	it('takes one of each: a second bone stays in the basket', () => {
		const f = newField(1, 1);
		f.basket.push('bone', 'bone');
		expect(give(f)).toEqual(['bone']);
		expect(f.basket).toEqual(['bone']);
	});

	it('knows what is still to be grown', () => {
		const f = newField(3, 1);
		expect(wanted(f)).toEqual([...FIVE]);
		work(f, 0, 'bone');
		work(f, 0, 'blood');
		expect(wanted(f)).toEqual(['bone', 'flesh', 'breath', 'soul']);
		f.basket.push('flesh');
		expect(wanted(f)).toEqual(['bone', 'breath', 'soul']);
		f.basket.push('bone');
		give(f);
		expect(f.given).toBe(2);
		expect(wanted(f)).toEqual(['breath', 'soul']);
	});
});

describe('the card', () => {
	it('reads the time as minutes and seconds', () => {
		expect(clock(0)).toBe('0:00');
		expect(clock(65.4)).toBe('1:05');
		expect(clock(600)).toBe('10:00');
	});
});
