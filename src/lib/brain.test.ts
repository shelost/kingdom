import { describe, expect, it } from 'vitest';
import { buildBrain, linkNotes, linkedNoteId, searchBrain, splitHeader } from './brain';
import { BRAIN_FILES } from './brainSource';

const FILES = {
	'/docs/brain/index.md': '---\ntitle: The brain\n---\nIntro.',
	'/docs/brain/dress/b.md': '---\ntitle: Second\norder: 2\n---\nBlack for the dead.',
	'/docs/brain/dress/a.md': '---\ntitle: First: with a colon\nkorean: 첫째\norder: 1\n---\nWhite for the sky.',
	'/docs/brain/zebra/z.md': 'No header at all.'
};

describe('the brain', () => {
	it('reads a header, keeping colons in the value, and tolerates a missing one', () => {
		expect(splitHeader('---\ntitle: A: b\n---\nbody').header.title).toBe('A: b');
		expect(splitHeader('just text')).toEqual({ header: {}, body: 'just text' });
	});

	it('files notes under folders in their order, and keeps the index as the intro', () => {
		const brain = buildBrain(FILES);
		expect(brain.intro?.title).toBe('The brain');
		expect(brain.folders.map((f) => f.label)).toEqual(['Dress', 'Zebra']);
		expect(brain.folders[0].korean).toBe('복식');
		expect(brain.folders[0].notes.map((n) => n.id)).toEqual(['dress/a', 'dress/b']);
		expect(brain.folders[1].notes[0].title).toBe('z');
		expect(brain.notes).toHaveLength(3);
	});

	it('puts the named folders in their set order and the rest after them', () => {
		const brain = buildBrain({
			'/docs/brain/zebra/z.md': 'z',
			'/docs/brain/working/w.md': 'w',
			'/docs/brain/dress/d.md': 'd',
			'/docs/brain/world/o.md': 'o'
		});
		expect(brain.folders.map((f) => f.id)).toEqual(['world', 'dress', 'working', 'zebra']);
	});

	it('searches every word, title matches first', () => {
		const brain = buildBrain(FILES);
		expect(searchBrain(brain, 'sky white').map((n) => n.id)).toEqual(['dress/a']);
		expect(searchBrain(brain, 'second dead').map((n) => n.id)).toEqual(['dress/b']);
		expect(searchBrain(brain, 'black').map((n) => n.id)).toEqual(['dress/b']);
		expect(searchBrain(brain, '   ')).toEqual([]);
	});

	it('resolves links between notes and leaves others alone', () => {
		expect(linkedNoteId('dress', 'a.md')).toBe('dress/a');
		expect(linkedNoteId('dress', '../zebra/z.md#x')).toBe('zebra/z');
		const known = new Set(['dress/a']);
		const html = '<a href="a.md">a</a> <a href="gone.md">g</a> <a href="https://x.org/y.md">x</a>';
		expect(linkNotes(html, 'dress', known, (id) => `?note=${id}`)).toBe(
			'<a href="?note=dress/a">a</a> <a href="gone.md">g</a> <a href="https://x.org/y.md">x</a>'
		);
	});
});

describe('the real notes in docs/brain', () => {
	const brain = buildBrain(BRAIN_FILES);

	it('has an introduction and at least one note', () => {
		expect(brain.intro?.body.length).toBeGreaterThan(100);
		expect(brain.notes.length).toBeGreaterThan(0);
	});

	it('gives every note a title and a body, and no two the same id', () => {
		for (const n of brain.notes) {
			expect(n.title.trim(), n.id).not.toBe('');
			expect(n.body.length, n.id).toBeGreaterThan(40);
		}
		expect(new Set(brain.notes.map((n) => n.id)).size).toBe(brain.notes.length);
	});

	it('only links to notes that exist', () => {
		const known = new Set(brain.notes.map((n) => n.id));
		for (const n of [...brain.notes, ...(brain.intro ? [brain.intro] : [])]) {
			for (const [, target] of n.body.matchAll(/\]\(([^)\s:]+\.md[^)]*)\)/g)) {
				const id = linkedNoteId(n.folder, target);
				expect(id && known.has(id), `${n.id} → ${target}`).toBe(true);
			}
		}
	});
});
