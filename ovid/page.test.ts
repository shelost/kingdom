import { describe, expect, it } from 'vitest';
import { readPage, writePage } from './page.ts';
import { openWorld, worldDir } from './world.ts';
import { readYaml } from './yaml.ts';

const PAGE = `---
name: Wren
korean: 굴뚝새
born: -57
aliases: [Wren, "the 3rd, of the harbor"]   # short ones too
card: { power: 40 }
hidden: { weight: 2, shelf: crew }
---

Keeps the harbor count.

## Nature

Quiet. Counts twice.

Trusts ropes.

### 한국어

말이 없다.

<!-- a note to whoever edits -->
## Offices

- Harbor clerk (서기), [[the-count|The Count]], 57 BC to 12
- Keeper (지기), from 12. Unpaid.

## Timeline

- 57 BC: Born in a boat.
- 12 (The lamp tower): Lights the lamp.
- Nobody knows when: leaves.

## What she carries / 지닌 것

- A rope.
- A book for [[tobin]].

# Behind the scenes

## Drawing

### Never

- a hat

## Rules

- She never runs. CANON.
`;

describe('a page file', () => {
	const { record, behind } = readPage('wren', PAGE);

	it('fills the profile', () => {
		expect(record).toEqual({
			id: 'wren',
			name: 'Wren',
			korean: '굴뚝새',
			born: -57,
			aliases: ['Wren', 'the 3rd, of the harbor'],
			tagline: 'Keeps the harbor count.',
			nature: 'Quiet. Counts twice.\n\nTrusts ropes.',
			natureKo: '말이 없다.',
			career: [
				{ title: 'Harbor clerk', korean: '서기', org: 'the-count', from: -57, to: 12 },
				{ title: 'Keeper', korean: '지기', from: 12, note: 'Unpaid.' }
			],
			events: [
				{ year: -57, label: 'Born in a boat.' },
				{ year: 12, where: 'The lamp tower', label: 'Lights the lamp.' },
				{ label: 'Nobody knows when: leaves.' }
			],
			sections: [{ title: 'What she carries', titleKo: '지닌 것', text: '- A rope.\n- A book for [[tobin]].' }],
			drawing: { never: ['a hat'] },
			weight: 2,
			meta: { power: 40, shelf: 'crew' }
		});
		expect(behind).toEqual({ Rules: '- She never runs. CANON.' });
	});

	it('comes back the same after being written', () => {
		expect(readPage('wren', writePage({ record, behind }))).toEqual({ record, behind });
	});

	it('keeps among its facts what a section cannot hold exactly', () => {
		const odd = { id: 'x', name: 'X', events: [{ label: '12: not a year' }], nature: '# loud' };
		const text = writePage({ record: odd });
		expect(text).not.toContain('## Timeline');
		expect(readPage('x', text).record).toEqual(odd);
	});

	it('says where a mistake is', () => {
		expect(() => readPage('x', '---\nname: X\nname: Y\n---\n')).toThrow('x.md, facts: line 3: “name” is written twice');
		expect(() => readPage('x', '---\nname: X\n---\n## Offices\n\n- Clerk\n')).toThrow(/x\.md, “Offices”: “Clerk” is not written like/);
		expect(() => readPage('x', 'name: X')).toThrow(/between two “---” lines/);
		expect(() => readYaml('a: &b 1')).toThrow(/needs quotes/);
	});

	it('never sends a reader what is behind the scenes', () => {
		const w = openWorld(worldDir('king-for-all'));
		const shown = JSON.stringify(w.get('wiki/entries'));
		for (const key of ['"drawing"', '"meta"', '"_notes"', '"behind"']) expect(shown).not.toContain(key);
	});

	it('keeps a name that is not shown behind the scenes, and where a name comes from', () => {
		const names = [
			{ name: 'Wren', korean: '렌', sinoKorean: '초료', kind: 'name', truth: 'record' },
			{ name: 'The Old Bird', kind: 'epithet', hidden: true }
		];
		const etymology = { en: 'From the bird.', ko: '새에서 온 이름.', truth: 'reading', source: 'A book', sourceKo: '어느 책' };
		const md = writePage({ record: { id: 'wren', name: 'Wren', names, etymology } });
		expect(md.indexOf('The Old Bird')).toBeGreaterThan(md.indexOf('# Behind the scenes'));
		expect(readPage('wren', md).record).toMatchObject({ names, etymology });
	});
});
