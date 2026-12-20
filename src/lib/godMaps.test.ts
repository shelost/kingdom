import { describe, expect, it } from 'vitest';
import { PROFILES } from '$lib/people';
import { onShelf } from '$lib/wiki';
import { domainLayout, familyEdges, familyLayout, unknownGodMapIds } from '$lib/godMaps';

const gods = PROFILES.filter((p) => onShelf(p, 'god'));

describe('god maps', () => {
	it('the Gods shelf is Musok only', () => {
		const ids = new Set(gods.map((p) => p.id));
		for (const id of ['buddha', 'jadeemperor', 'jesus', 'godfather']) expect(ids.has(id)).toBe(false);
		expect(ids.has('hwanin')).toBe(true);
	});

	it('names only gods that exist', () => {
		expect(unknownGodMapIds()).toEqual([]);
	});

	it('places every god once on the domains map', () => {
		const { nodes } = domainLayout(gods);
		expect(nodes.map((n) => n.id).sort()).toEqual(gods.map((p) => p.id).sort());
	});

	it('draws the makings: the sages made Ibiga, the warriors made Haemosu, Hwanung made the sages', () => {
		const made = familyEdges(gods).filter((e) => e.kind === 'made').map((e) => `${e.from}>${e.to}`);
		for (const s of ['pungbaek', 'usa', 'unsa']) {
			expect(made).toContain(`${s}>ibiga`);
			expect(made).toContain(`hwanung>${s}`);
		}
		for (const w of ['hwadeok', 'beongae', 'byeorak']) expect(made).toContain(`${w}>haemosu`);
	});

	it('puts every child below its parents', () => {
		const { nodes, edges } = familyLayout(gods);
		const gen = new Map(nodes.map((n) => [n.id, n.gen]));
		for (const e of edges) if (e.kind !== 'married') expect(gen.get(e.from)!, `${e.from}>${e.to}`).toBeLessThan(gen.get(e.to)!);
	});
});
