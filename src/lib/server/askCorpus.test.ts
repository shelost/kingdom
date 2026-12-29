import { beforeAll, describe, expect, it } from 'vitest';
import { match } from '../../params/guide';
import { openLibrary, retrieveAsk, storyContents } from './askCorpus';
import { readSources } from './askSources';

const titles = (q: string) => {
	const f = retrieveAsk(q, '/');
	return [...f.entries, ...f.notes, ...f.scenes, ...f.records].map((p) => p.title).join('\n');
};

describe('what the guide finds', () => {
	beforeAll(() => openLibrary(false));

	it('reads the notes, not only the cast list', () => {
		expect(titles('Why do the common people wear white?')).toMatch(/White Clothes[\s\S]*white for the common/);
		expect(titles("What was Guhae's final order?")).toContain("Guhae's final order");
	});

	it('understands a Korean question, particles and given names included', () => {
		expect(retrieveAsk('유신과 비담은 몇 촌인가', '/').named).toEqual(['yushin', 'bidam']);
		expect(retrieveAsk('바리는 누구인가', '/').entries[0].entry).toBe('bari');
	});

	it('leans on the last question when this one only points at it', () => {
		expect(retrieveAsk('What about her daughters?', '/', { earlier: 'Who is Bari?' }).named).toContain('bari');
		expect(retrieveAsk('How are Bari and Mir tied together?', '/').named).toEqual(['bari', 'mir']);
	});

	it('lists every episode for the table of contents', () => {
		expect(storyContents().split('\n').length).toBeGreaterThan(3);
	});
});

describe('what the guide keeps back', () => {
	const open = readSources(false).passages;
	const all = readSources(true).passages;

	it('leaves the workshop out of a deployed build, and only there', () => {
		expect(all.length).toBeGreaterThan(open.length);
		const kept = /^(note:(working\/|story\/what-the-story-believes)|doc:(story-review|games))/;
		expect(open.filter((p) => kept.test(p.id)).map((p) => p.id)).toEqual([]);
		expect(all.some((p) => kept.test(p.id))).toBe(true);
	});

	it('gives every passage words, and every address one of our own', () => {
		for (const p of all) {
			expect(p.text.trim(), p.id).not.toBe('');
			if (p.href) expect(p.href, p.id).toMatch(/^\/(?!\/)/);
		}
	});
});

describe('the guide’s page', () => {
	it('answers at her name and at the names she had before, and nowhere else', () => {
		expect([match('bari'), match('momal'), match('wiki')]).toEqual([true, true, false]);
	});
});
