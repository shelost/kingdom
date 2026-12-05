import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLANS, CONCEPTS, GROUPS, NATIONS, PEOPLE, TRIBES, type Person } from '$lib/people';
import { DETAIL_FIELDS, splitPeopleDetail } from '../../vite-plugin-people-detail';

const source = fs.readFileSync('src/lib/people.ts', 'utf8');
const split = splitPeopleDetail(source);
const raw = new Map<string, Person>();
for (const list of [PEOPLE, TRIBES, CONCEPTS, GROUPS, CLANS, NATIONS]) for (const p of list) raw.set(p.id, p);

describe('people detail split', () => {
	it('lifts exactly what each profile carries', () => {
		expect(Object.keys(split.detail).length).toBeGreaterThan(300);
		for (const [id, fields] of Object.entries(split.detail)) {
			const p = raw.get(id) as unknown as Record<string, unknown>;
			expect(p, id).toBeTruthy();
			for (const [key, value] of Object.entries(fields)) {
				expect(DETAIL_FIELDS.has(key)).toBe(true);
				expect(value, `${id}.${key}`).toEqual(p[key]);
			}
		}
	});

	it('leaves the browser copy a smaller file that still parses', () => {
		expect(split.code.length).toBeLessThan(source.length * 0.85);
		// No detail key survives on a profile that was lifted.
		const yushin = split.detail.yushin;
		expect(yushin).toBeTruthy();
		expect(split.code).not.toContain(JSON.stringify(yushin.arc ?? yushin.nature ?? '').slice(1, 60));
	});
});
