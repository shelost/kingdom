#!/usr/bin/env node
/**
 * Bakes the detail relief: static/map-terrain-detail.bin = Int16 metres over each box of
 * MAP_TERRAIN_DETAIL (src/lib/mapTerrain.ts), one box after another, each nx × ny row-major
 * from its north-west corner, ~125 m a sample from zoom-12 terrain tiles (~30 m pixels).
 * Same method as the other bakes: each vertex is un-projected through the border map's fit.
 *
 *   node scripts/bake-map-terrain-detail.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { elevation, unproject } from './lib/terrarium.mjs';
import { MAP_TERRAIN_DETAIL } from '../src/lib/mapTerrain.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'static/map-terrain-detail.bin');
const ZOOM = 12;
/** Each vertex samples a 3 × 3 block across its cell. */
const TAPS = [-1 / 3, 0, 1 / 3];
/** A third of the way from the block's mean to its max: summits and crater rims keep their height. */
const PEAK = 0.35;

export async function bake() {
	const out = new Int16Array(MAP_TERRAIN_DETAIL.length);
	for (const b of MAP_TERRAIN_DETAIL.boxes) {
		const cell = b.w / (b.nx - 1);
		let lo = Infinity;
		let hi = -Infinity;
		for (let j = 0; j < b.ny; j++) {
			const row = [];
			for (let i = 0; i < b.nx; i++) {
				const sx = b.x + i * cell;
				const sy = b.y + j * cell;
				row.push(
					Promise.all(
						TAPS.flatMap((dy) =>
							TAPS.map((dx) => {
								const geo = unproject(sx + dx * cell, sy + dy * cell);
								return elevation(geo.lon, geo.lat, ZOOM);
							})
						)
					).then((all) => {
						const mean = all.reduce((s, m) => s + m, 0) / all.length;
						return mean + (Math.max(...all) - mean) * PEAK;
					})
				);
			}
			(await Promise.all(row)).forEach((m, i) => {
				out[b.offset + j * b.nx + i] = Math.round(Math.max(-32000, Math.min(32000, m)));
				lo = Math.min(lo, m);
				hi = Math.max(hi, m);
			});
		}
		console.log(`${b.id}: ${b.nx}×${b.ny}  ${Math.round(lo)}…${Math.round(hi)} m`);
	}
	fs.writeFileSync(OUT, Buffer.from(out.buffer));
	console.log(`map-terrain-detail.bin: ${(out.byteLength / 1024).toFixed(0)} KB`);
}
if (import.meta.url === `file://${process.argv[1]}`) await bake();
