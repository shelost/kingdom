#!/usr/bin/env node
/**
 * Bakes the close relief in tiles: static/terrain/<i>_<j>.bin = Int16 metres over each tile of
 * MAP_TERRAIN_TILES (src/lib/mapTerrain.ts), n × n row-major from the tile's north-west corner,
 * edges shared with the neighbours, from zoom-10 terrain tiles (~120 m pixels). Each vertex is
 * un-projected through the border map's fit, so it sits under the same coastline as the other bakes.
 *
 * Each vertex averages a 3 × 3 block across its cell and leans only a little toward the block's
 * top (PEAK), so a range keeps its true width: the older bakes leaned half way to the maximum,
 * which filled the valleys and made every range stand wider than it is.
 *
 * Tiles with no ground above the sea are skipped (the fine bake covers them). index.json lists the
 * baked tiles as "i_j".
 *
 *   node scripts/bake-map-terrain-tiles.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { elevationSync, preloadTiles, unproject, unprojectNear } from './lib/terrarium.mjs';
import { MAP_TERRAIN_TILES } from '../src/lib/mapTerrain.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'static/terrain');
const ZOOM = 10;
const PEAK = 0.15;
const T = MAP_TERRAIN_TILES;

fs.mkdirSync(OUT, { recursive: true });
/* the window's lon/lat reach, with a margin, so every tap finds its tile */
const corners = [
	unproject(T.x, T.y),
	unproject(T.x + T.cols * T.tile, T.y),
	unproject(T.x, T.y + T.rows * T.tile),
	unproject(T.x + T.cols * T.tile, T.y + T.rows * T.tile)
];
const lons = corners.map((c) => c.lon);
const lats = corners.map((c) => c.lat);
const count = await preloadTiles(ZOOM, Math.min(...lons) - 0.3, Math.max(...lons) + 0.3, Math.min(...lats) - 0.3, Math.max(...lats) + 0.3);
console.log(`${count} terrain tiles ready`);

/* lon/lat on a third-step lattice over the whole window, warm-started row by row */
const SUB = 3;
const gw = T.cols * (T.n - 1) * SUB + 1;
const gh = T.rows * (T.n - 1) * SUB + 1;
const sub = T.step / SUB;
const glon = new Float64Array(gw);
const glat = new Float64Array(gw);
let rowStart = unproject(T.x, T.y);
const baked = [];
const tilesRow = Array.from({ length: T.cols }, () => null);
let bytes = 0;

/** Elevations of one lattice row. */
function latticeRow(j) {
	const y = T.y + j * sub;
	rowStart = unprojectNear(T.x, y, rowStart);
	let g = rowStart;
	const out = new Float32Array(gw);
	for (let i = 0; i < gw; i++) {
		g = i === 0 ? g : unprojectNear(T.x + i * sub, y, g);
		glon[i] = g.lon;
		glat[i] = g.lat;
		out[i] = elevationSync(g.lon, g.lat, ZOOM);
	}
	return out;
}

/* walk the window one tile-row at a time, keeping the lattice rows a tile-row needs */
let cache = new Map();
const rowAt = (j) => {
	let r = cache.get(j);
	if (!r) {
		r = latticeRow(j);
		cache.set(j, r);
	}
	return r;
};
for (let tj = 0; tj < T.rows; tj++) {
	const tiles = Array.from({ length: T.cols }, () => new Int16Array(T.n * T.n));
	const top = Array.from({ length: T.cols }, () => -Infinity);
	for (let vj = 0; vj < T.n; vj++) {
		const cj = (tj * (T.n - 1) + vj) * SUB;
		const rows = [-1, 0, 1].map((d) => rowAt(Math.max(0, Math.min(gh - 1, cj + d))));
		for (let ti = 0; ti < T.cols; ti++) {
			for (let vi = 0; vi < T.n; vi++) {
				const ci = (ti * (T.n - 1) + vi) * SUB;
				let sum = 0;
				let max = -Infinity;
				for (const r of rows)
					for (const d of [-1, 0, 1]) {
						const v = r[Math.max(0, Math.min(gw - 1, ci + d))];
						sum += v;
						if (v > max) max = v;
					}
				const mean = sum / 9;
				const m = mean + (max - mean) * PEAK;
				tiles[ti][vj * T.n + vi] = Math.round(Math.max(-32000, Math.min(32000, m)));
				if (m > top[ti]) top[ti] = m;
			}
		}
		/* drop lattice rows this tile-row no longer needs */
		for (const k of cache.keys()) if (k < cj - 1) cache.delete(k);
	}
	for (let ti = 0; ti < T.cols; ti++) {
		if (top[ti] <= 1) continue;
		const name = `${ti}_${tj}`;
		fs.writeFileSync(path.join(OUT, `${name}.bin`), Buffer.from(tiles[ti].buffer));
		bytes += tiles[ti].byteLength;
		baked.push(name);
	}
	console.log(`tile row ${tj + 1}/${T.rows}: ${baked.length} tiles so far`);
}
void tilesRow;
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ n: T.n, tile: T.tile, step: T.step, tiles: baked }));
console.log(`${baked.length} tiles, ${(bytes / 1048576).toFixed(1)} MB`);
