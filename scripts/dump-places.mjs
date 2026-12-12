/**
 * Write every place (id, names, kind, side, city, blurb) as JSON, for the photo and source research.
 *   node scripts/dump-places.mjs [out.json]
 */
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(new URL('..', import.meta.url).pathname);
const dir = mkdtempSync(join(root, 'node_modules', '.places-'));
const out = join(dir, 'dump.mjs');
await build({
	stdin: {
		contents: `import { PLACES } from '$lib/places';
export default Object.values(PLACES).map((p) => ({ id: p.id, name: p.name, korean: p.korean, hanja: p.hanja, kind: p.kind, side: p.side, cityId: p.cityId, founded: p.founded, fell: p.fell, blurb: p.blurb, aliases: p.aliases }));`,
		resolveDir: root,
		loader: 'ts'
	},
	bundle: true,
	format: 'esm',
	platform: 'node',
	alias: { $lib: join(root, 'src/lib') },
	external: ['three', 'three/*'],
	outfile: out,
	logLevel: 'error'
});
const json = JSON.stringify((await import(pathToFileURL(out).href)).default, null, 1);
rmSync(dir, { recursive: true, force: true });
if (process.argv[2]) writeFileSync(process.argv[2], json);
else process.stdout.write(json);
