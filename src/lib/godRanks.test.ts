import { describe, expect, it } from 'vitest';
import { PROFILES } from '$lib/people';
import { isForeignGod } from '$lib/wiki';
import { CARDED_IDS, TIER_GRADES, godCardOf } from '$lib/godRanks';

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
});
