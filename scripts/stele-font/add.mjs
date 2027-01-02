#!/usr/bin/env node
/**
 * Give Stele the hanja it lacks, without drawing the rest again.
 *
 *   node scripts/stele-font/add.mjs
 *
 * Finds every hanja in src/ and in the notes readers can open (docs/brain, docs/wiki, docs/characters) that no
 * file of Stele holds, draws those at all nine weights, and adds them as one more file per weight. What is already
 * drawn stays byte for byte as it was. A later `pnpm stele-font` folds them back into the usual files.
 * Needs the same browser as build.mjs (CHROME), unless the glyph cache already holds them.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHROME, MAIN, NAMES, WEIGHTS, draw, namesFor, range } from './build.mjs';
import { buildTTF, toWOFF } from './sfnt.mjs';
import { writeText } from './text.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const OUT = join(ROOT, 'static/fonts/stele');
const CSS = join(ROOT, 'src/lib/styles/stele-font.css');
const WEIGHT_CSS = join(ROOT, 'src/lib/styles/stele-weights.css');
const HAN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

let css = readFileSync(CSS, 'utf8');
const held = new Set();
for (const [, list] of css.matchAll(/unicode-range: ([^;]+);/g))
	for (const part of list.split(', ')) {
		const [a, b = a] = part.slice(2).split('-').map((h) => parseInt(h, 16));
		for (let c = a; c <= b; c++) held.add(c);
	}

const want = new Set();
const walk = (dir) => {
	for (const name of readdirSync(dir)) {
		const p = join(dir, name);
		if (statSync(p).isDirectory()) walk(p);
		else if (/\.(ts|js|svelte|json|md|scss)$/.test(name)) for (const ch of readFileSync(p, 'utf8').match(HAN) ?? []) if (!held.has(ch.codePointAt(0))) want.add(ch);
	}
};
for (const dir of ['src', 'docs/brain', 'docs/wiki', 'docs/characters']) walk(join(ROOT, dir));
if (!want.size) {
	console.log('Stele holds every hanja already.');
	process.exit(0);
}

const recipe = createHash('sha1').update(readFileSync(join(HERE, 'glyphs.html'))).digest('hex').slice(0, 10);
const cacheDir = join(ROOT, 'scripts/.cache/stele-font');
const cacheFile = join(cacheDir, `glyphs-${recipe}.json`);
mkdirSync(cacheDir, { recursive: true });
const cache = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};
if (!existsSync(CHROME) && [...want].some((c) => !(c in cache))) {
	console.error(`No browser at ${CHROME} to draw with: set CHROME to one. Not drawn: ${[...want].join('')}`);
	process.exit(1);
}
await draw([...want], cache);
writeFileSync(cacheFile, JSON.stringify(cache));

const chars = [...want].filter((c) => cache[c]?.[MAIN]?.length).sort();
if (!chars.length) {
	console.log(`No source face has these, so they keep the printed face: ${[...want].join('')}`);
	process.exit(0);
}
const n = [...css.matchAll(/stele-(\d+)\./g)].reduce((m, [, i]) => Math.max(m, +i), -1) + 1;
const codes = chars.map((c) => c.codePointAt(0));
const face = (family, url, weight) =>
	`@font-face {\n\tfont-family: '${family}';\n\tsrc: url('${url}') format('woff');\n\tfont-weight: ${weight};\n\tfont-display: swap;\n\tunicode-range: ${range(codes)};\n}`;

let weights = readFileSync(WEIGHT_CSS, 'utf8').trimEnd();
for (const w of WEIGHTS) {
	const glyphs = new Map(chars.map((c) => [c.codePointAt(0), cache[c][w]]));
	const woff = toWOFF(buildTTF({ glyphs, names: w === MAIN ? NAMES : namesFor(w), weight: w === MAIN ? undefined : w }));
	const hash = createHash('sha1').update(woff).digest('hex').slice(0, 8);
	const file = w === MAIN ? `stele-${n}.${hash}.woff` : `weights/stele-${w}-${n}.${hash}.woff`;
	writeFileSync(join(OUT, file), woff);
	weights += '\n\n' + face('Stele Stroke', `/fonts/stele/${file}`, w);
	if (w === MAIN) css = css.trimEnd() + '\n\n' + face('Stele', `/fonts/stele/${file}`, '100 900') + '\n';
}
writeFileSync(CSS, css.replace(/\d+ glyphs in \d+ files/, `${held.size + chars.length} glyphs in ${n + 1} files`));
writeFileSync(WEIGHT_CSS, weights + '\n');
writeText();
console.log(`Added ${chars.length} hanja as file ${n}: ${chars.join('')}`);
const none = [...want].filter((c) => !cache[c]?.[MAIN]?.length);
if (none.length) console.log(`No source face has these, so they keep the printed face: ${none.join('')}`);
