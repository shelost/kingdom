import { describe, expect, it } from 'vitest';
import { reached, wallYears, yearParts } from '$lib/wallYear';

describe('the year beside the wall', () => {
	it('keeps the last year of its own age for an undated picture', () => {
		expect(
			wallYears([
				{ age: 'descent', year: -59 },
				{ age: 'descent' },
				{ age: 'tribes' },
				{ age: 'tribes', year: 32 },
				{ age: 'tribes' }
			])
		).toEqual([-59, -59, 32, 32, 32]);
	});

	it('shows no year where there is none to show', () => {
		expect(wallYears([{ age: 'folk' }, { age: 'unplaced', year: 65 }, { age: 'unplaced' }])).toEqual([null, 65, null]);
	});

	it('finds the picture at the reading line', () => {
		const tops = [0, 0, 0, 200, 260, 260, 500];
		expect([-40, 0, 199, 260, 9999].map((y) => reached(tops, y))).toEqual([0, 2, 2, 5, 6]);
		expect(reached([], 100)).toBe(0);
	});

	it('writes BC, the first century and the rest in both languages', () => {
		expect(yearParts(-59, false)).toEqual({ value: 59, suffix: ' BC' });
		expect(yearParts(32, false)).toEqual({ value: 32, prefix: 'AD ' });
		expect(yearParts(632, false)).toEqual({ value: 632, prefix: undefined });
		expect(yearParts(-59, true)).toEqual({ value: 59, prefix: '기원전 ', suffix: '년' });
		expect(yearParts(632, true)).toEqual({ value: 632, prefix: undefined, suffix: '년' });
	});
});
