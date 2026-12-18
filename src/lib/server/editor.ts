import { error, type Cookies } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Who may change the site's data from a page (grades, places and labels on `/images`). In dev,
 * anyone at the keyboard. On the live site, only a browser that has given the editor key: the
 * key is `EDIT_KEY` in Vercel's settings, typed once on the page, and kept as a cookie the page's
 * own script cannot read.
 */
export const EDITOR_COOKIE = 'kfa-editor';

const digest = (s: string) => createHash('sha256').update(s).digest();

export function keyMatches(given: string): boolean {
	const want = env.EDIT_KEY?.trim();
	if (!want || !given) return false;
	return timingSafeEqual(digest(given.trim()), digest(want));
}

export function isEditor(cookies: Cookies): boolean {
	if (dev) return true;
	return keyMatches(cookies.get(EDITOR_COOKIE) ?? '');
}

export function requireEditor(cookies: Cookies): void {
	if (!isEditor(cookies)) error(403, 'Only the editor can change this');
}
