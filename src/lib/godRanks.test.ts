import { describe, expect, it } from 'vitest';
import { PROFILES } from '$lib/people';
import { isForeignGod } from '$lib/wiki';
import { CARDED_IDS, GOD_DEPARTMENTS, JOINED, godCardOf, tierOfGrade } from '$lib/godRanks';
import { qrMatrix } from '$lib/qr';

describe('god ranks', () => {
	const musok = PROFILES.filter((p) => p.godTier && !isForeignGod(p));

	it('gives every Musok god a card', () => {
		expect(musok.filter((p) => !godCardOf(p)).map((p) => p.id)).toEqual([]);
	});

	it('grades the gods as the chronicle says', () => {
		const g = (id: string) => godCardOf({ id })!.grade;
		for (const id of ['hwanin', 'hwanung', 'dangun']) expect(g(id)).toBe('S');
		for (const id of ['yumla', 'samsin', 'yongnyeo']) expect(g(id)).toBe(2);
		for (const id of ['haemosu', 'ibiga', 'bari']) expect(g(id)).toBe(3);
		for (const id of ['byeorak', 'beongae', 'hwadeok', 'pungbaek', 'usa', 'unsa', 'mujangsung']) expect(g(id)).toBe(4);
		for (const id of ['rabbitking', 'dragonking']) expect(g(id)).toBe(5);
		for (const id of ['kangrim', 'haewonmek', 'taripa', 'hyuniong']) expect(g(id)).toBe(6);
		for (const id of ['habek', 'jeonggyeon', 'ungnyeo', 'narim', 'hyulle', 'golhwa']) expect(g(id)).toBe(7);
		for (const id of ['jumong', 'hyukgose', 'go_tamla']) expect(g(id)).toBe(9);
		expect(['S', 1, 2, 4, 7, 9].map((x) => tierOfGrade(x as never))).toEqual(['S', 'I', 'II', 'III', 'IV', 'demigod']);
	});

	it('joins Haewonmek long before Yumla, and Samsin before her daughters', () => {
		const at = (id: string) => JOINED.indexOf(id);
		expect(at('haewonmek')).toBeLessThan(at('yumla'));
		expect(at('samsin')).toBeLessThan(at('narim'));
		expect(at('narim')).toBeLessThan(at('hyulle'));
		expect(at('hyulle')).toBeLessThan(at('golhwa'));
	});

	it('names only real entries', () => {
		const ids = new Set(PROFILES.map((p) => p.id));
		expect(CARDED_IDS.filter((id) => !ids.has(id))).toEqual([]);
		expect(godCardOf({ id: 'hwanin' })!.number).toBe('0001');
	});

	it('numbers the staff by order of joining', () => {
		expect(godCardOf({ id: 'hwanung' })!.number).toBe('0002');
		expect(godCardOf({ id: 'heavenearthking' })!.number).toBe('0003');
		const numbers = CARDED_IDS.map((id) => godCardOf({ id })!.number);
		expect(new Set(numbers).size).toBe(numbers.length);
		expect(numbers).not.toContain('0000');
		expect(JOINED[0]).toBe('hwanin');
	});

	it('uses the plain realm names', () => {
		expect(Object.values(GOD_DEPARTMENTS).map((d) => d.en)).toEqual(['Heaven', 'Garden', 'Life Realm', 'Death Realm']);
	});

	it('draws a QR code with finder patterns', () => {
		const m = qrMatrix('https://www.kingforall.com/wiki?id=kangrim');
		expect(m.length).toBe(m[0].length);
		expect(m[0].slice(0, 7).every(Boolean)).toBe(true);
		expect(m[3][3]).toBe(true);
		expect(m[m.length - 4][3]).toBe(true);
	});
});
