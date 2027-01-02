import { describe, expect, it } from 'vitest';
import { PROFILES } from '$lib/people';
import { readLines } from '$lib/wikiRaw';
import { forReaders, wikiSource } from './wikiSource';

describe('an entry’s raw file', () => {
	it('is there for every entry, without the parts for its makers', () => {
		for (const p of PROFILES.filter((p) => !p.retired)) {
			const file = wikiSource(p.id);
			expect(file, p.id).toBeTruthy();
			expect(file!.text, p.id).not.toMatch(/^(## (Rules|With others|Drawing and fighting rules|How it always looks)|# Behind the scenes|hidden:)/m);
		}
		expect(wikiSource('gesomun')!.path).toBe('worlds/king-for-all/wiki/entries/characters/gesomun.md');
		expect(wikiSource('gesomun')!.keptBack).toBeGreaterThan(1);
		expect(wikiSource('gesomun', true)!.text).toContain('# Behind the scenes');
		expect(wikiSource('event-hwangsanbeol')!.path).toBe('worlds/king-for-all/wiki/events/battles/hwangsanbeol.md');
		expect(wikiSource('../../package')).toBeUndefined();
	});

	it('leaves out what a page file marks as hidden, and counts it', () => {
		const raw = '---\nname: Bidam\nhidden:\n  weight: 2\n  poses: [a]\nkingdom: silla\n---\n\n## Nature\n\nProud.\n\n# Behind the scenes\n\n## Drawing\n\nsecret\n\n## Notes\n\nsecret\n';
		expect(forReaders(raw)).toEqual({ text: '---\nname: Bidam\nkingdom: silla\n---\n\n## Nature\n\nProud.\n', keptBack: 3 });
		expect(forReaders('---\nhidden: { weight: 2 }\nname: X\n---\n\nA line.\n')).toEqual({ text: '---\nname: X\n---\n\nA line.\n', keptBack: 1 });
	});

	it('is shown letter for letter', () => {
		for (const id of ['gesomun', 'yushin', 'rel-yushin-munhee', 'silla']) {
			const text = wikiSource(id)?.text;
			if (text) expect(readLines(text).map((l) => l.pieces.map((p) => p.text).join('')).join('\n') + '\n').toBe(text);
		}
	});
});
