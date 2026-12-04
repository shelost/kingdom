#!/usr/bin/env node
/**
 * Bakes the close relief: static/map-terrain-fine.bin = Int16 metres over MAP_TERRAIN_FINE
 * (src/lib/mapTerrain.ts), nx × ny, row-major from the north-west corner: the peninsula,
 * Jeju, Tsushima and Ulleung at one sample per half sheet unit (~700 m), from zoom-10
 * terrain tiles (~120 m pixels). Same method as bake-map-terrain.mjs: each vertex is
 * un-projected through the border map's fit, so it sits under the same coastline.
 *
 *   node scripts/bake-map-terrain-fine.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { elevation, unproject } from './lib/terrarium.mjs';
import { MAP_TERRAIN_FINE } from '../src/lib/mapTerrain.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'static/map-terrain-fine.bin');
const ZOOM = 10;
/** Each vertex samples a 3 × 3 block across its cell. */
const TAPS = [-1 / 3, 0, 1 / 3];
/** Half mean, half max of the block, so summits keep their height. */
const PEAK = 0.5;

const { x, y, w, h, nx, ny } = MAP_TERRAIN_FINE;
const cell = w / (nx - 1);
const out = new Int16Array(nx * ny);
let lo = Infinity;
let hi = -Infinity;
async function vertex(sx, sy) {
	const all = await Promise.all(
		TAPS.flatMap((dy) =>
			TAPS.map((dx) => {
				const geo = unproject(sx + dx * cell, sy + dy * cell);
				return elevation(geo.lon, geo.lat, ZOOM);
			})
		)
	);
	const mean = all.reduce((s, m) => s + m, 0) / all.length;
	return mean + (Math.max(...all) - mean) * PEAK;
}
export async function bake() {
	for (let j = 0; j < ny; j++) {
		const row = [];
		for (let i = 0; i < nx; i++) row.push(vertex(x + (i / (nx - 1)) * w, y + (j / (ny - 1)) * h));
		(await Promise.all(row)).forEach((m, i) => {
			out[j * nx + i] = Math.round(Math.max(-32000, Math.min(32000, m)));
			lo = Math.min(lo, m);
			hi = Math.max(hi, m);
		});
		if (j % 100 === 0) console.log(`row ${j}/${ny}`);
	}
	fs.writeFileSync(OUT, Buffer.from(out.buffer));
	console.log(`map-terrain-fine.bin: ${nx}×${ny}  z${ZOOM}  ${Math.round(lo)}…${Math.round(hi)} m  ${(out.byteLength / 1024).toFixed(0)} KB`);
}
if (import.meta.url === `file://${process.argv[1]}`) await bake();
