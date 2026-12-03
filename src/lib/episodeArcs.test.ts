import { describe, expect, it } from 'vitest';
import story from '$lib/data/story.json';
import { EPISODE_ARC_EFFECTS, effectsOnPerson } from './episodeArcs';

describe('episode arc effects', () => {
	const titles = new Set((story as { entries: { title: string }[] }[]).flatMap((c) => c.entries.map((e) => e.title)));

	it('keys are real episode titles', () => {
		for (const t of Object.keys(EPISODE_ARC_EFFECTS)) expect(titles.has(t), t).toBe(true);
	});

	it('every effect has both languages and no person repeats within an episode', () => {
		for (const [t, list] of Object.entries(EPISODE_ARC_EFFECTS)) {
			expect(new Set(list.map((x) => x.person)).size, t).toBe(list.length);
			for (const x of list) expect(x.effect && x.effectKo && x.before && x.after, `${t}/${x.person}`).toBeTruthy();
		}
	});

	it('Yushin is changed by the whole Bidam winter', () => {
		expect(effectsOnPerson('yushin').map((x) => x.episode)).toEqual(['Seung', 'Jeon', 'Gyul', 'Queen Jinduk']);
	});
});
