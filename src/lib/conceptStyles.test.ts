import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONCEPT_ART, CONCEPT_STYLES, conceptFileHref, conceptSrc } from '$lib/concept';

describe('concept pictures', () => {
	it('carry only styles the page can filter by', () => {
		const known = new Set(CONCEPT_STYLES.map((s) => s.id));
		for (const a of CONCEPT_ART) for (const s of a.styles ?? []) expect(known.has(s), `${a.id}: ${s}`).toBe(true);
	});
	it('kept on the site itself have their file, and are served and saved from it', () => {
		for (const a of CONCEPT_ART.filter((x) => x.local && !x.file)) {
			expect(fs.existsSync(`static${a.local}`), a.id).toBe(true);
			expect(conceptSrc(a)).toBe(a.local);
			expect(conceptFileHref(a)).toBe(a.local);
		}
	});
});
