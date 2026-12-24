import { describe, expect, it } from 'vitest';
import { kings } from '../outlines/kings';
import { STORY_LORE } from '../outlines/lore';
import { KINGS_VOLUMES, KINGS_PARTS } from '../kingsBooks';
import { PROPHETS, RULERS, SIDES, VERDICTS, spread, type Realm } from './board';
import { KINGS_NAMES, markNames, originalName, splitNames } from './names';

describe('Kingdom of the Lord names', () => {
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

	it('the story never slips back into an English name', () => {
		const all = JSON.stringify([kings, STORY_LORE.kings]);
		const english = KINGS_NAMES.filter((n) => n.en !== n.name && /^[A-Z][a-z]+$/.test(n.en)).map((n) => n.en);
		const slips = english.filter((en) => !originalName(en) && new RegExp(`\\b${en}\\b`).test(all));
		// the books keep their English titles, and two lines speak of an English form as a word
		const allowed = ['Joshua', 'Ruth', 'Jonah', 'Isaiah', 'Jeremiah', 'Ezekiel', 'Shishak', 'Nebuchadnezzar'];
		expect(slips.filter((s) => !allowed.includes(s))).toEqual([]);
	});
});

describe('Kingdom of the Lord cast and stills', () => {
	it('the lore and the stills still find the people and episodes they belong to', () => {
		const cast = kings.cast.map((c) => c.name);
		const titles = kings.parts.flatMap((p) => p.episodes.map((e) => e.title));
		for (const n of [...Object.keys(STORY_LORE.kings?.creeds ?? {}), ...Object.keys(STORY_LORE.kings?.sobriquets ?? {})]) expect(cast, n).toContain(n);
		for (const s of kings.images) if (s.episode) expect(titles, s.episode).toContain(s.episode);
	});
});

describe('Kingdom of the Lord shelf', () => {
	it('has a book for every part, with the same episodes', () => {
		expect(KINGS_VOLUMES).toHaveLength(kings.parts.length);
		const leaves = KINGS_PARTS.flatMap((p) => p.arcs.flatMap((a) => a.volumes.flatMap((v) => v.leaves)));
		const episodes = kings.parts.flatMap((p) => p.episodes);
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
