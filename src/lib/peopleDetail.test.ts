import { describe, expect, it } from 'vitest';
import { PROFILES, type Person } from '$lib/people';
import { DETAIL_FIELDS, openWorld, worldDir } from '../../ovid/world';

const world = openWorld(worldDir());
const detail = world.get('wiki/detail', { lite: true }) as Record<string, Record<string, unknown>>;
const whole = world.get('wiki/entries') as Person[];
const lite = world.get('wiki/entries', { lite: true }) as Record<string, unknown>[];
const pages = new Map(PROFILES.map((p) => [p.id, p as unknown as Record<string, unknown>]));

describe('the profile prose the browser waits for', () => {
	it('lifts exactly what each page carries', () => {
		expect(Object.keys(detail).length).toBeGreaterThan(0);
		for (const [id, fields] of Object.entries(detail)) {
			const p = pages.get(id);
			expect(p, id).toBeTruthy();
			for (const [key, value] of Object.entries(fields)) {
				expect(DETAIL_FIELDS.has(key)).toBe(true);
				expect(value, `${id}.${key}`).toEqual(p![key]);
			}
		}
	});

	it('leaves the browser every page, without the lifted prose', () => {
		expect(lite.map((p) => p.id)).toEqual(whole.map((p) => p.id));
		for (const p of lite) for (const key of Object.keys(detail[p.id as string] ?? {})) expect(p, `${p.id}.${key}`).not.toHaveProperty(key);
		expect(JSON.stringify(lite).length).toBeLessThan(JSON.stringify(whole).length * 0.85);
	});
});
