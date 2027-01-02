import { describe, expect, it } from 'vitest';
import { mend, spoken, writtenSoFar } from './guideMotion';
import type { GuideSegment } from './guideTypes';

const answer: GuideSegment[] = [
	{ kind: 'text', text: 'Lady **Yuhwa** is his [grandmother](/wiki?id=yuhwa).' },
	{ kind: 'widget', widget: { type: 'kin', a: 'onjo', b: 'yuhwa' } },
	{ kind: 'text', text: 'She raised Jumong.' }
];

describe('an answer written at an even hand', () => {
	it('never shows half a mark of markdown', () => {
		for (let i = 0; i <= spoken(answer); i++) {
			const first = writtenSoFar(answer, i)[0];
			if (first?.kind !== 'text') continue;
			expect((first.text.split('**').length - 1) % 2, first.text).toBe(0);
			expect(first.text, first.text).not.toMatch(/\[[^\]]*$|\]\([^)]*$/);
		}
	});

	it('brings a card only when the words before it are written', () => {
		const before = (answer[0] as { text: string }).text.length;
		expect(writtenSoFar(answer, before)).toHaveLength(1);
		expect(writtenSoFar(answer, before + 1)).toHaveLength(2);
		expect(writtenSoFar(answer, spoken(answer))).toEqual(answer);
	});

	it('mends a cut in Korean too', () => expect(mend('**유화**는 온조의 [할머')).toBe('**유화**는 온조의 할머'));
});
