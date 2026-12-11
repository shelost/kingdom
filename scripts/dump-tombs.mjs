/**
 * Write the tombs' specs (id, names, kingdom, shape) as JSON, for `scripts/blender/tomb-sites.py`.
 *   node scripts/dump-tombs.mjs [out.json]      (default: stdout)
 * `src/lib/tombs.ts` is the source; this only bundles it with esbuild so Node can read the TypeScript.
 */
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(new URL('..', import.meta.url).pathname);
// inside the repo, so the bundle finds `three` in node_modules
const dir = mkdtempSync(join(root, 'node_modules', '.tombs-'));
const out = join(dir, 'dump.mjs');
await build({
	stdin: {
		contents: `import { TOMBS } from '$lib/tombs';
import { TOMB_TEXT } from '$lib/tombText';
import { footprint } from '$lib/stage/build/tombModels';
export default TOMBS.map((t) => ({ id: t.id, en: t.en, ko: t.ko, hanja: t.hanja, side: t.side, from: t.from, shape: t.shape, fp: footprint(t.shape), ident: TOMB_TEXT[t.id]?.ident }));`,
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
const json = JSON.stringify((await import(pathToFileURL(out).href)).default);
rmSync(dir, { recursive: true, force: true });
if (process.argv[2]) writeFileSync(process.argv[2], json);
else process.stdout.write(json);
