import { describe, expect, it } from 'vitest';
import { PLACES } from '$lib/places';
import { byId } from '$lib/people';
import { MINI_SITES, MINI_SPREAD, buildMini } from './minis';

describe('map miniatures', () => {
	it('every site builds finite geometry, and not too much of it', { timeout: 30_000 }, () => {
		const counts: Record<string, string> = {};
		for (const site of MINI_SITES) {
			const t0 = performance.now();
			const built = buildMini(site);
			const ms = performance.now() - t0;
			expect(built.length, site.id).toBe(site.pieces.length);
			let verts = 0;
			for (const { geometry } of built) {
				const p = geometry.getAttribute('position').array as Float32Array;
				expect(p.every(Number.isFinite), site.id).toBe(true);
				expect(geometry.getAttribute('color'), site.id).toBeTruthy();
				verts += p.length / 3;
				geometry.dispose();
			}
			counts[site.id] = `${verts} verts, ${ms.toFixed(0)} ms`;
			expect(verts, site.id).toBeLessThan(250_000);
		}
		if (process.env.MINIS_LOG) process.stderr.write(JSON.stringify(counts, null, 1) + "\n");
	});

	it('every link opens a wiki entry', () => {
		const links = MINI_SITES.flatMap((s) => [s.wiki, ...s.pieces.map((p) => p.wiki)]).filter((w): w is string => !!w);
		for (const w of links) expect(w in PLACES || byId.has(w), w).toBe(true);
	});

	it('the spread pieces of one site never land on another site', () => {
		/* each piece where the map draws it: its site's middle plus its true offset times the spread, in km */
		const km = (lon: number, lat: number): [number, number] => [lon * 111.32 * Math.cos((37 * Math.PI) / 180), lat * 110.57];
		const spots = MINI_SITES.map((s) => {
			const c = km(...s.at);
			const k = s.spread ?? MINI_SPREAD;
			return s.pieces.map((p) => {
				const q = km(...p.at);
				return [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k];
			});
		});
		for (let i = 0; i < spots.length; i++)
			for (let j = i + 1; j < spots.length; j++)
				for (const a of spots[i])
					for (const b of spots[j]) expect(Math.hypot(a[0] - b[0], a[1] - b[1]), `${MINI_SITES[i].id} / ${MINI_SITES[j].id}`).toBeGreaterThan(2.5);
	});

	it('ids are unique and every piece says how sure it is', () => {
		expect(new Set(MINI_SITES.map((s) => s.id)).size).toBe(MINI_SITES.length);
		for (const s of MINI_SITES) for (const p of s.pieces) expect(p.what.length, s.id).toBeGreaterThan(8);
	});
});
