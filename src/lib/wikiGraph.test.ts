import { describe, expect, it } from 'vitest';
import raw from '$lib/data/wiki-graph.json';
import { PROFILES } from '$lib/people';
import { indexGraph, nearest, type RawGraph } from './wikiGraph';

const g = indexGraph(raw as unknown as RawGraph);
const ids = (id: string, max?: number) => nearest(g, id, max)!.near.map((n) => n.node.id);

describe('the entries nearest to one', () => {
	it('finds some for every entry in the wiki, never itself and never a bond', () => {
		for (const p of PROFILES.filter((p) => !p.retired)) {
			const n = nearest(g, p.id);
			expect(n?.near.length, p.id).toBeGreaterThan(0);
			expect(n!.near.length).toBeLessThanOrEqual(8);
			expect(new Set(n!.near.map((x) => x.node.id)).size).toBe(n!.near.length);
			expect(n!.near.some((x) => x.node.id === p.id || x.node.shelf === 'bonds'), p.id).toBe(false);
		}
	});

	it('puts kin and bonds before people who only share an episode', () => {
		const near = nearest(g, 'gotaso')!.near;
		expect(['family', 'between']).toContain(near[0].kind);
		expect(ids('gotaso')).toContain('chunchu');
	});

	it('leads a bond with its two people', () => {
		for (const [bond, people] of g.bonds) if (people.length === 2) expect(ids(g.nodes[bond].id).slice(0, 2).sort()).toEqual(people.map((i) => g.nodes[i].id).sort());
	});
});
