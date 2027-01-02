import { describe, expect, it } from 'vitest';
import { iconNamesIn } from '../../vite-plugin-icon-subset';
import { WIKI_BOOKS } from './wikiBooks';

/* A build loads only the icons the scan finds. One it misses shows on the live site as its name in
   plain letters, and looks fine in dev: that is how the Culture shelf came to read FESTIVAL. */
describe('icon subset', () => {
	it('holds the icon of every wiki shelf', () => {
		const names = new Set(iconNamesIn(process.cwd()));
		expect(WIKI_BOOKS.filter((b) => !names.has(b.icon)).map((b) => `${b.id}: ${b.icon}`)).toEqual([]);
	});
});
