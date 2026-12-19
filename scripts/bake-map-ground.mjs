#!/usr/bin/env node
/**
 * The 3D map's ground, baked in Blender: one GLB per lens (Flat, Soft, Mid, High, Hard) and per frame's
 * vertical scale (cosmos, world, sphere, samhan), at static/models/map/ground/<lens>-<frame>.glb.
 *
 * 1. With the dev server running, open http://localhost:5173/map/bake-ground (add ?lens=high for one
 *    lens). The page computes the relief exactly as the map does (it needs a canvas, so it runs in the
 *    browser) and leaves the raw grids in scripts/.cache/map-ground/.
 * 2. `node scripts/bake-map-ground.mjs` hands every grid there to Blender (scripts/blender/map-ground.py),
 *    which builds the mesh, dissolves its flat ground into fewer faces, and writes a Draco GLB.
 *    BLENDER=/path/to/blender names Blender if it is not in the usual place. Name grids to bake only those:
 *    `node scripts/bake-map-ground.mjs high-cosmos high-world`.
 * 3. It writes static/models/map/ground/index.json: for each mesh, the relief key it was baked from and a hash
 *    of the file. The map draws a baked mesh only while its key is the key of the relief it computes
 *    itself, so a change to the relief code falls back to the live mesh until the next bake.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = resolve(new URL('..', import.meta.url).pathname);
const RAW = join(root, 'scripts/.cache/map-ground');
const OUT = join(root, 'static/models/map/ground');
const named = process.argv.slice(2);
const jobs = existsSync(RAW)
	? readdirSync(RAW)
			.filter((f) => f.endsWith('.json'))
			.map((f) => f.slice(0, -5))
			.filter((n) => !named.length || named.includes(n))
			.sort()
	: [];
if (!jobs.length) {
	console.error('No grids in scripts/.cache/map-ground: open /map/bake-ground on the dev server first.');
	process.exit(1);
}
const blender =
	process.env.BLENDER ??
	['/Applications/Blender.app/Contents/MacOS/Blender', '/usr/bin/blender', '/usr/local/bin/blender', '/snap/bin/blender'].find((p) => existsSync(p));
if (!blender) {
	console.error('No Blender found: set BLENDER=/path/to/blender.');
	process.exit(1);
}
mkdirSync(OUT, { recursive: true });
const py = join(root, 'scripts/blender/map-ground.py');
const r = spawnSync(blender, ['--background', '--factory-startup', '--python', py, '--', RAW, OUT, ...jobs], { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status ?? 1);

const indexPath = join(OUT, 'index.json');
const index = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf8')) : {};
for (const name of jobs) {
	const glb = join(OUT, `${name}.glb`);
	if (!existsSync(glb)) continue;
	const head = JSON.parse(readFileSync(join(RAW, `${name}.json`), 'utf8'));
	index[name] = { key: head.key, v: createHash('sha1').update(readFileSync(glb)).digest('hex').slice(0, 10) };
}
const sorted = Object.fromEntries(Object.entries(index).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(indexPath, JSON.stringify(sorted, null, '\t') + '\n');
console.log(`static/models/map/ground/index.json: ${Object.keys(sorted).length} meshes`);
