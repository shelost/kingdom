/**
 * Write the job list for `scripts/blender/map-lod.py`: the light copies the map draws of the Blender models.
 *   node scripts/map-lod-jobs.mjs <jobs.json> [ships|sites|gods|tombs] [--only id,id] [--preview <dir>]
 *   /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/map-lod.py -- --jobs <jobs.json>
 *
 * Ships: static/models/vehicles/<kind>-ship.glb -> static/models/map/ships/<kind>.glb (sails apart, for the sender's colour).
 * Sites: static/models/sites/<id>.glb -> static/models/map/sites/<id>.glb (the landmarks the map's miniature cities hold).
 * Gods: static/models/vehicles/<id>.glb -> static/models/map/gods/<id>.glb (what a god rides on the Mythical layer: Haemosu's chariot, Bari's boat).
 * Tombs: static/models/tombs/<id>.glb (the wiki's whole site) -> static/models/map/tombs/<id>.glb: the ground kept
 * round the mounds only and faded out beyond (`keepDiscs`), painted from the shared tiles in static/models/tombs/tex.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const [out, what] = process.argv.slice(2);
const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const only = arg('--only')?.split(',');
const preview = arg('--preview');
if (!out) throw new Error('usage: node scripts/map-lod-jobs.mjs <jobs.json> [ships|sites|gods|tombs] [--only id,id] [--preview dir]');

/** How far from its middle a site is cut at all, in metres: the tomb's own extent and a margin. */
const siteReach = (fp) => fp * 0.65 + 3;
/**
 * The discs of ground a tomb proper stands on, [x, y, radius] in the site's own metres (x east, y north;
 * the shapes' z runs south). The site's ground is kept round these and fades out a few metres beyond, and
 * what stands farther off (a gate, a far pine) is left out: on the map the land between is the map's.
 */
function keepDiscs(s, fp) {
	const out = [];
	if (s.kind === 'round') {
		for (const [x, z, d] of s.mounds) out.push([x, -z, d / 2]);
		if (Array.isArray(s.stele)) out.push([s.stele[0], -s.stele[1], 4]);
		if (s.wall) out.push([0, 0, s.wall / 2]);
	} else if (s.kind === 'gourd') {
		out.push([0, 0, s.length / 2]);
		for (const [x, z, d] of s.others ?? []) out.push([x, -z, d / 2]);
	} else if (s.kind === 'stepped') {
		out.push([0, 0, s.side * 0.72]);
		if (s.stele) out.push([s.stele[0], -s.stele[1], 4]);
		if (s.companion) out.push([s.companion[0], -s.companion[1], s.side * 0.22]);
	} else out.push([0, 0, fp / 2]);
	return out.map((d) => d.map((v) => +v.toFixed(2)));
}

const jobs = [];
if (!what || what === 'ships')
	for (const kind of ['baekje', 'silla', 'goguryeo', 'tang']) {
		if (only && !only.includes(kind)) continue;
		jobs.push({ in: `static/models/vehicles/${kind}-ship.glb`, out: `static/models/map/ships/${kind}.glb`, tris: 9000, tex: 1024, tint: '^sail', ...(preview ? { preview: join(preview, `ship-${kind}.png`) } : {}) });
	}
if (!what || what === 'sites')
	for (const id of ['cheomseongdae', 'jeongnimsa-pagoda']) {
		if (only && !only.includes(id)) continue;
		jobs.push({ in: `static/models/sites/${id}.glb`, out: `static/models/map/sites/${id}.glb`, tris: 4000, tex: 512, cage: 0.03, ...(preview ? { preview: join(preview, `site-${id}.png`) } : {}) });
	}
if (!what || what === 'gods')
	for (const id of ['five-dragon-chariot', 'banya-yongseon']) {
		if (only && !only.includes(id)) continue;
		jobs.push({ in: `static/models/vehicles/${id}.glb`, out: `static/models/map/gods/${id}.glb`, tris: 10000, tex: 1024, cage: 0.03, ...(preview ? { preview: join(preview, `god-${id}.png`) } : {}) });
	}
if (!what || what === 'tombs') {
	const dir = mkdtempSync(join(tmpdir(), 'tombs-'));
	const spec = join(dir, 'spec.json');
	execFileSync('node', [join(root, 'scripts/dump-tombs.mjs'), spec], { cwd: root, stdio: 'inherit' });
	for (const t of JSON.parse(readFileSync(spec, 'utf8'))) {
		if (only && !only.includes(t.id)) continue;
		const src = `static/models/tombs/${t.id}.glb`;
		if (!existsSync(join(root, src))) continue;
		const keep = keepDiscs(t.shape, t.fp);
		const big = Math.max(...keep.map((d) => d[2]));
		const m0 = 3 + 0.2 * big;
		const m1 = m0 + 4 + 0.3 * big;
		// the cut holds every kept disc and its fade (a tomb's far companions stand outside its own footprint)
		const clip = Math.max(siteReach(t.fp), ...keep.map(([x, y, r]) => Math.hypot(x, y) + r + m1));
		jobs.push({ in: src, out: `static/models/map/tombs/${t.id}.glb`, tris: 20000, tex: 1024, surfaces: 'static/models/tombs/tex', clip: +clip.toFixed(2), keep, fade: [+m0.toFixed(2), +m1.toFixed(2)], cage: 0.8, ...(preview ? { preview: join(preview, `tomb-${t.id}.png`) } : {}) });
	}
	rmSync(dir, { recursive: true, force: true });
}
writeFileSync(out, JSON.stringify(jobs, null, 1));
console.log(`${jobs.length} jobs -> ${out}`);
