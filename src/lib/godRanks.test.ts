import { describe, expect, it } from 'vitest';
import { PROFILES } from '$lib/people';
import { isForeignGod } from '$lib/wiki';
import { CARDED_IDS, GOD_DEPARTMENTS, JOINED, TIER_GRADES, godCardOf } from '$lib/godRanks';
import { qrMatrix } from '$lib/qr';

describe('god ranks', () => {
	const musok = PROFILES.filter((p) => p.godTier && p.godTier !== 'S' && !isForeignGod(p));

	it('gives every Musok god below Hannim a card', () => {
		expect(musok.filter((p) => !godCardOf(p)).map((p) => p.id)).toEqual([]);
	});

	it('keeps each grade inside its class tier', () => {
		for (const p of musok) {
			const tier = p.godTier as keyof typeof TIER_GRADES;
			expect(TIER_GRADES[tier], p.id).toContain(godCardOf(p)!.grade);
		}
	});

	it('names only real entries, and never Hannim', () => {
		const ids = new Set(PROFILES.map((p) => p.id));
		expect(CARDED_IDS.filter((id) => !ids.has(id))).toEqual([]);
		expect(godCardOf({ id: 'hwanin' })).toBeNull();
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
