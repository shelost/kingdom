import { describe, expect, it } from 'vitest';
import NAME_ORIGINS from '$lib/data/name-origins.json';
import { EPITHETS, MAX_EPITHETS, epithetsOf } from '$lib/epithets';
import { byId, PROFILES } from '$lib/people';
import { GROUP_NAMES, ORIGIN_TRUTH, PERSON_NAMES, namesOf, setNameOrigins, type NameEtymology } from '$lib/personNames';

const ORIGINS = NAME_ORIGINS as Record<string, NameEtymology>;
setNameOrigins(ORIGINS);

describe('epithets on a profile', () => {
	it('shows two at most, and never one twice', () => {
		for (const p of PROFILES) {
			const shown = epithetsOf(p).map((r) => r.name);
			expect(shown.length, p.id).toBeLessThanOrEqual(MAX_EPITHETS);
			expect(new Set(shown).size, p.id).toBe(shown.length);
			if (!GROUP_NAMES[p.id]) expect(namesOf(p).filter((r) => r.kind === 'epithet').length, p.id).toBeLessThanOrEqual(MAX_EPITHETS);
		}
	});
	it('belongs to entries that exist', () => {
		for (const id of [...Object.keys(EPITHETS), ...Object.keys(PERSON_NAMES)]) expect(byId.has(id), id).toBe(true);
	});
});

describe('Japanese names', () => {
	it('are spelled in Hangul as they sound in Japanese', () => {
		for (const [id, rows] of Object.entries(PERSON_NAMES))
			for (const r of rows) {
				const kana = /[ぁ-ヿ]/.test(r.native ?? '');
				if (kana) expect(r.sinoKorean, `${id}: ${r.name}`).toBeTruthy();
				if (r.sinoKorean) expect(r.korean, `${id}: ${r.name}`).not.toBe(r.sinoKorean);
			}
	});
});

describe('name origins', () => {
	it('each is a line in both languages, with a truth, on an entry that exists', () => {
		for (const [id, o] of Object.entries(ORIGINS)) {
			expect(byId.has(id), id).toBe(true);
			expect(o.en && o.ko, id).toBeTruthy();
			expect(ORIGIN_TRUTH[o.truth], `${id}: ${o.truth}`).toBeTruthy();
			expect(o.ko, id).toMatch(/[가-힣]/);
			expect(o.en, id).not.toMatch(/[가-힣]/);
			expect(o.en.length, id).toBeLessThanOrEqual(190);
			/* Record, legend and a scholar's reading name their source. */
			if (['record', 'legend', 'reading', 'late'].includes(o.truth)) expect(o.source && o.sourceKo, id).toBeTruthy();
		}
	});
	it('reaches the first name on the profile', () => {
		for (const id of Object.keys(ORIGINS)) expect(namesOf(byId.get(id)!).filter((r) => r.etymology).length, id).toBe(1);
	});
});
