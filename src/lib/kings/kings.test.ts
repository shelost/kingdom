import { describe, expect, it } from 'vitest';
import { kingdom } from '../outlines/kingdom';
import { episodeCount, OUTLINES } from '../outlines';
import { sagaBySlug } from '../stories';
import { STORY_LORE } from '../outlines/lore';
import { KINGS_VOLUMES, KINGS_PARTS } from '../kingsBooks';
import { PROPHETS, RULERS, SIDES, VERDICTS, spread, type Realm } from './board';
import { KINGS_NAMES, markNames, namesIn, originalName, splitNames } from './names';

const YHWH = OUTLINES.filter((o) => o.shelf === 'YHWH');

describe('Kingdom of YHWH names', () => {
	it('lists each name once', () => {
		expect(new Set(KINGS_NAMES.map((n) => n.name)).size).toBe(KINGS_NAMES.length);
	});

	it('puts the small English on the first mention of a passage only', () => {
		const [first] = markNames('Shelomo asked, and Shelomo was given.');
		expect(first).toMatchObject({ text: 'Shelomo', small: true });
		expect(markNames('Shelomo asked, and Shelomo was given.').filter((p) => p.small)).toHaveLength(1);
		expect(markNames('Shelomo again.', ['Shelomo first.']).some((p) => p.small)).toBe(false);
	});

	it('keeps the text whole, possessives and all', () => {
		const line = 'Nabot’s vineyard, Bat-Sheba’s son and Ya’aqob’s well.';
		expect(splitNames(line).map((p) => p.text).join('')).toBe(line);
		expect(splitNames(line).filter((p) => p.who).map((p) => p.who?.en)).toEqual(['Naboth', 'Bathsheba', 'Jacob']);
	});

	it('takes a story’s own English for a name two people share', () => {
		expect(splitNames('Hoshea', { Hoshea: 'Hosea' })).toMatchObject([{ text: 'Hoshea', who: { en: 'Hosea' } }]);
		expect(splitNames('Hoshea').some((p) => p.who)).toBe(false);
	});

	it('finds the names in a text', () => {
		expect(namesIn('Dawid in Yerushalayim, and Dawid again').map((n) => n.name)).toEqual(['Dawid', 'Yerushalayim']);
	});

	it.each(YHWH.map((o) => [o.slug, o] as const))('%s never slips back into an English name', (slug, o) => {
		const all = JSON.stringify([
			{ ...o, title: '', altTitles: [], images: o.images.map((i) => i.caption), places: o.places.map((p) => [p.name, p.note]) },
			STORY_LORE[slug]
		]).replace(/https?:[^"]+/g, '');
		const english = KINGS_NAMES.filter((n) => n.en !== n.name && /^[A-Z][a-z]+$/.test(n.en)).map((n) => n.en);
		const slips = english.filter((en) => !originalName(en) && new RegExp(`\\b${en}\\b`).test(all));
		// words that aren’t the name of a book or a place where these stories use them
		const allowed = ['Exodus', 'Judges', 'Kings'];
		expect(slips.filter((s) => !allowed.includes(s))).toEqual([]);
	});
});

describe('YHWH', () => {
	it('is Heewon’s five stories, in order, with Kingdom as the main one', () => {
		expect(YHWH.map((o) => o.title)).toEqual(['Judges of YHWH', 'Kingdom of YHWH', 'Prophets of YHWH', 'Son of YHWH', 'Apostles of YHWH']);
		expect(sagaBySlug('yhwh')?.main).toBe('kingdom');
	});

	it('kept every episode when Lord and Shepherd joined Kingdom', () => {
		expect(episodeCount(kingdom)).toBe(74 + 27);
	});

	it.each(YHWH.map((o) => [o.slug, o] as const))('%s: nothing that heads a list is there twice', (_, o) => {
		for (const list of [
			o.altTitles.map((t) => t.title),
			o.cast.map((c) => c.name),
			o.bonds.map((b) => b.a + b.b),
			o.quotes.map((q) => q.text),
			o.parts.map((p) => p.id),
			o.arcs.map((a) => a.who),
			o.themes.map((t) => t.title),
			(o.legends ?? []).map((l) => l.name),
			(o.concepts ?? []).map((l) => l.name),
			o.plants.map((p) => p.plant),
			o.timeline.map((t) => t.year + t.text),
			o.sources.map((t) => t.title),
			o.research.map((t) => t.title),
			o.places.map((p) => p.name),
			o.contested,
			o.invented,
			o.production.map((t) => t.title)
		])
			expect(new Set(list).size, list.join(' | ')).toBe(list.length);
	});

	it('marks the stories that are only a short outline', () => {
		for (const o of YHWH) expect(!!o.sketch).toBe(episodeCount(o) === 0);
	});
});

describe('YHWH cast and stills', () => {
	it.each(YHWH.map((o) => [o.slug, o] as const))('%s: the lore and the stills still find the people and episodes they belong to', (slug, o) => {
		const cast = o.cast.map((c) => c.name);
		const titles = o.parts.flatMap((p) => p.episodes.map((e) => e.title));
		const lore = STORY_LORE[slug];
		for (const n of [...Object.keys(lore?.creeds ?? {}), ...Object.keys(lore?.sobriquets ?? {})]) expect(cast, n).toContain(n);
		for (const s of o.images) if (s.episode) expect(titles, s.episode).toContain(s.episode);
		expect(new Set(titles).size).toBe(titles.length);
	});
});

describe('Kingdom of YHWH shelf', () => {
	it('has twelve books, with the episodes of the outline in order', () => {
		expect(KINGS_VOLUMES).toHaveLength(12);
		const leaves = KINGS_PARTS.flatMap((p) => p.arcs.flatMap((a) => a.volumes.flatMap((v) => v.leaves)));
		const episodes = kingdom.parts.flatMap((p) => p.episodes);
		expect(leaves.map((l) => [l.title, l.ko, l.year, l.hook])).toEqual(episodes.map((e) => [e.title, e.ko, e.year, e.hook]));
	});
});

describe('Kings and sides', () => {
	it('has forty rulers, each on a side, with a name in the list', () => {
		expect(RULERS).toHaveLength(40);
		for (const r of RULERS) {
			expect(originalName(r.name), r.name).toBeDefined();
			expect(SIDES.some((s) => s.id === r.side)).toBe(true);
			expect(VERDICTS.some((v) => v.id === r.verdict)).toBe(true);
			expect(r.from).toBeGreaterThanOrEqual(r.to);
		}
		for (const n of [...SIDES.flatMap((s) => s.people), ...PROPHETS.map((p) => p.name)]) expect(originalName(n), n).toBeDefined();
	});

	it('leaves no gap between one reign and the next', () => {
		for (const realm of ['israel', 'judah'] as Realm[]) {
			const line = RULERS.filter((r) => r.realm === realm).sort((a, b) => b.from - a.from || b.to - a.to);
			line.slice(1).forEach((r, i) => expect(r.from, r.id).toBe(line[i]!.to));
		}
	});

	it('spreads labels so none overlap and the order holds', () => {
		const out = spread([10, 12, 13, 80, 81], 20);
		out.slice(1).forEach((v, i) => expect(v - out[i]!).toBeGreaterThanOrEqual(20 - 1e-9));
		expect(out[3]).toBeGreaterThan(out[2]!);
	});
});
