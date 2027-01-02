#!/usr/bin/env node
/**
 * Build Stele, the chronicle's face for Korean hanja (docs/brain/art/stele-font.md).
 *
 *   pnpm stele-font    build every hanja the site uses (glyphs already drawn with this recipe are reused)
 *   node scripts/stele-font/add.mjs    draw only the hanja Stele lacks, into one more file (under a minute)
 *
 * 1. Collect every hanja in src/ and count how often each appears.
 * 2. Draw each one in headless Chrome with glyphs.html (the recipe lives there) and trace its outline.
 * 3. Pack the outlines into WOFF files under static/fonts/stele/, one for the most used characters
 *    and the rest in code-point slices, so a page loads only the slices its text needs.
 * 4. Write src/lib/styles/stele-font.css with one @font-face per slice.
 * 5. Do the same for the other eight weights (Thin 100 to Black 900) under static/fonts/stele/weights/, as the
 *    family "Stele Stroke" in src/lib/styles/stele-weights.css, and write one whole TTF per weight to
 *    scripts/.cache/stele-font/download/ for installing in design tools. Bold (700) is the face the site
 *    uses as "Stele".
 *
 * Needs Google Chrome (set CHROME to its path if it is not in /Applications) and the network:
 * the four source faces load from Google Fonts inside the browser, and only Stele's outlines are kept.
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildTTF, toWOFF } from './sfnt.mjs';
import { writeText } from './text.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const OUT_DIR = join(ROOT, 'static', 'fonts', 'stele');
const CSS = join(ROOT, 'src', 'lib', 'styles', 'stele-font.css');
const CACHE_DIR = join(ROOT, 'scripts', '.cache', 'stele-font');
const PAGE = join(HERE, 'glyphs.html');
export const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const CORE = 600; // most-used characters, in the first file every page with hanja loads
const SLICE = 450; // the rest, by code point
const BATCH = 60; // characters per Chrome run (each is drawn at all nine weights)
export const MAIN = 700; // Stele as first drawn: the face the site uses everywhere, exactly as it was
export const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900];
const LABELS = { 100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' };
const WEIGHT_DIR = join(OUT_DIR, 'weights');
const WEIGHT_CSS = join(ROOT, 'src', 'lib', 'styles', 'stele-weights.css');
const DOWNLOAD_DIR = join(ROOT, 'scripts', '.cache', 'stele-font', 'download');
const PARALLEL = 4;

const HAN = /[㐀-䶿一-鿿豈-﫿]/g;

function collect() {
	const count = new Map();
	const walk = (dir) => {
		for (const name of readdirSync(dir)) {
			const p = join(dir, name);
			if (statSync(p).isDirectory()) walk(p);
			else if (/\.(ts|js|svelte|json|md|scss)$/.test(name) && !p.endsWith('stele-font.css'))
				for (const ch of readFileSync(p, 'utf8').match(HAN) ?? []) count.set(ch, (count.get(ch) ?? 0) + 1);
		}
	};
	walk(join(ROOT, 'src'));
	return count;
}

function chrome(chars) {
	const url = pathToFileURL(PAGE).href + '?chars=' + encodeURIComponent(chars.join(''));
	const args = ['--headless=new', '--disable-gpu', '--virtual-time-budget=900000', '--dump-dom', url];
	return new Promise((resolve, reject) => {
		const p = spawn(CHROME, args, { stdio: ['ignore', 'pipe', 'ignore'] });
		let out = '';
		p.stdout.on('data', (d) => (out += d));
		p.on('error', reject);
		p.on('close', () => {
			const m = out.match(/<pre id="out">([\s\S]*?)<\/pre>/);
			const text = m?.[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
			if (!text) return reject(new Error('Chrome returned no outlines for ' + chars.join('')));
			resolve(JSON.parse(text));
		});
	});
}

/** One Chrome run, retried when it comes back empty (a font slow to arrive), then split in half. */
async function drawBatch(batch) {
	for (let i = 0; i < 2; i++) {
		try {
			return await chrome(batch);
		} catch {
			/* try again */
		}
	}
	if (batch.length === 1) return { [batch[0]]: null };
	const mid = batch.length >> 1;
	return { ...(await drawBatch(batch.slice(0, mid))), ...(await drawBatch(batch.slice(mid))) };
}

export async function draw(chars, cache) {
	const todo = chars.filter((c) => !(c in cache));
	const batches = [];
	for (let i = 0; i < todo.length; i += BATCH) batches.push(todo.slice(i, i + BATCH));
	let done = 0;
	const worker = async () => {
		while (batches.length) {
			const batch = batches.shift();
			Object.assign(cache, await drawBatch(batch));
			done += batch.length;
			process.stdout.write(`\r  drawn ${done} of ${todo.length}`);
		}
	};
	await Promise.all(Array.from({ length: PARALLEL }, worker));
	if (todo.length) process.stdout.write('\n');
}

export const range = (codes) => {
	// Collapse sorted code points into CSS unicode-range parts.
	const parts = [];
	for (let i = 0; i < codes.length; ) {
		let j = i;
		while (j + 1 < codes.length && codes[j + 1] === codes[j] + 1) j++;
		const hex = (c) => c.toString(16).toUpperCase();
		parts.push(j > i ? `U+${hex(codes[i])}-${hex(codes[j])}` : `U+${hex(codes[i])}`);
		i = j + 1;
	}
	return parts.join(', ');
};

export const NAMES = {
	0:
		'Copyright 2026 King for All 삼한왕검. Drawn from Stick (Copyright 2020 The Stick Project Authors), ' +
		'Shippori Antique B1 (Copyright 2020 The Shippori Antique Project Authors), ' +
		'Kiwi Maru (Copyright 2020 The Kiwi Maru Project Authors) and ' +
		'Chiron GoRound TC (Copyright 2025 The Chiron GoRound TC Project Authors).',
	1: 'Stele',
	2: 'Regular',
	3: 'Stele Regular 1.000',
	4: 'Stele',
	5: 'Version 1.000',
	6: 'Stele-Regular',
	13: 'This Font Software is licensed under the SIL Open Font License, Version 1.1. This license is available with a FAQ at: https://openfontlicense.org',
	14: 'https://openfontlicense.org'
};

/** Name table for one weight of the downloadable family: Regular and Bold are plain styles, the rest get their own family. */
export function namesFor(w) {
	const label = LABELS[w], plain = w === 400 || w === 700;
	const names = { ...NAMES, 1: plain ? 'Stele' : `Stele ${label}`, 2: plain ? label : 'Regular', 3: `Stele ${label} 1.000`, 4: `Stele ${label}`, 6: `Stele-${label}` };
	if (!plain) { names[16] = 'Stele'; names[17] = label; }
	return names;
}

async function main() {
	const recipe = createHash('sha1').update(readFileSync(PAGE)).digest('hex').slice(0, 10);
	mkdirSync(CACHE_DIR, { recursive: true });
	const cacheFile = join(CACHE_DIR, `glyphs-${recipe}.json`);
	const cache = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};
	for (const f of readdirSync(CACHE_DIR)) if (f.startsWith('glyphs-') && join(CACHE_DIR, f) !== cacheFile) rmSync(join(CACHE_DIR, f));

	const count = collect();
	const chars = [...count.keys()];
	console.log(`Stele: ${chars.length} hanja in src/, recipe ${recipe}, ${Object.keys(cache).length} cached`);
	await draw(chars, cache);
	writeFileSync(cacheFile, JSON.stringify(cache));

	const drawn = chars.filter((c) => cache[c]?.[MAIN]?.length);
	const missing = chars.filter((c) => !cache[c]?.[MAIN]?.length);
	const byUse = [...drawn].sort((a, b) => count.get(b) - count.get(a));
	const core = byUse.slice(0, CORE);
	const rest = byUse.slice(CORE).sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
	const slices = [core];
	for (let i = 0; i < rest.length; i += SLICE) slices.push(rest.slice(i, i + SLICE));

	rmSync(OUT_DIR, { recursive: true, force: true }); // text/ too: writeText() below makes it again
	mkdirSync(OUT_DIR, { recursive: true });
	const faces = [];
	let total = 0;
	slices.forEach((slice, i) => {
		const glyphs = new Map(slice.map((c) => [c.codePointAt(0), cache[c][MAIN]]));
		const woff = toWOFF(buildTTF({ glyphs, names: NAMES }));
		const hash = createHash('sha1').update(woff).digest('hex').slice(0, 8);
		const file = `stele-${i}.${hash}.woff`;
		writeFileSync(join(OUT_DIR, file), woff);
		total += woff.length;
		const codes = [...glyphs.keys()].sort((a, b) => a - b);
		faces.push(
			`@font-face {\n\tfont-family: 'Stele';\n\tsrc: url('/fonts/stele/${file}') format('woff');\n` +
				`\tfont-weight: 100 900;\n\tfont-display: swap;\n\tunicode-range: ${range(codes)};\n}`
		);
		console.log(`  ${file}: ${slice.length} glyphs, ${(woff.length / 1024).toFixed(0)} KB`);
	});
	writeFileSync(join(OUT_DIR, 'OFL.txt'), readFileSync(join(HERE, 'OFL.txt')));
	mkdirSync(dirname(CSS), { recursive: true });
	writeFileSync(
		CSS,
		`/* Stele: the chronicle's face for Korean hanja. Generated by scripts/stele-font/build.mjs; do not edit.\n` +
			`   ${drawn.length} glyphs in ${slices.length} files; a page loads only the files its characters need.\n` +
			`   Licence: SIL Open Font License 1.1 (static/fonts/stele/OFL.txt). */\n\n` +
			faces.join('\n\n') +
			'\n'
	);
	console.log(`Wrote ${slices.length} files, ${(total / 1024).toFixed(0)} KB in all, and ${relative(ROOT, CSS)}`);

	// The nine weights: slices for the web, and one whole TTF each to install.
	rmSync(WEIGHT_DIR, { recursive: true, force: true });
	rmSync(DOWNLOAD_DIR, { recursive: true, force: true });
	mkdirSync(WEIGHT_DIR, { recursive: true });
	mkdirSync(DOWNLOAD_DIR, { recursive: true });
	const stroke = [];
	for (const w of WEIGHTS) {
		const have = (c) => cache[c]?.[w]?.length;
		const whole = new Map(drawn.filter(have).map((c) => [c.codePointAt(0), cache[c][w]]));
		writeFileSync(join(DOWNLOAD_DIR, `Stele-${LABELS[w]}.ttf`), buildTTF({ glyphs: whole, names: namesFor(w), weight: w, bold: w === 700 }));
		let kb = 0;
		slices.forEach((slice, i) => {
			const cut = slice.filter(have);
			if (!cut.length) return;
			const glyphs = new Map(cut.map((c) => [c.codePointAt(0), cache[c][w]]));
			let url;
			if (w === MAIN) url = `/fonts/stele/${faces[i].match(/stele-\d+\.[0-9a-f]+\.woff/)[0]}`;
			else {
				const woff = toWOFF(buildTTF({ glyphs, names: namesFor(w), weight: w }));
				const file = `stele-${w}-${i}.${createHash('sha1').update(woff).digest('hex').slice(0, 8)}.woff`;
				writeFileSync(join(WEIGHT_DIR, file), woff);
				kb += woff.length;
				url = `/fonts/stele/weights/${file}`;
			}
			const codes = [...glyphs.keys()].sort((a, b) => a - b);
			stroke.push(`@font-face {\n\tfont-family: 'Stele Stroke';\n\tsrc: url('${url}') format('woff');\n\tfont-weight: ${w};\n\tfont-display: swap;\n\tunicode-range: ${range(codes)};\n}`);
		});
		console.log(`  ${w} ${LABELS[w]}: ${whole.size} glyphs${w === MAIN ? ' (the site face)' : `, ${(kb / 1024).toFixed(0)} KB of slices`}`);
	}
	writeFileSync(
		WEIGHT_CSS,
		`/* Stele Stroke: Stele in nine weights, Thin 100 to Black 900. Generated by scripts/stele-font/build.mjs; do not edit.\n` +
			`   700 is the same face the site uses as "Stele". Loaded by the /font page only.\n` +
			`   Licence: SIL Open Font License 1.1 (static/fonts/stele/OFL.txt). */\n\n` +
			stroke.join('\n\n') +
			'\n'
	);
	console.log(`Wrote ${relative(ROOT, WEIGHT_CSS)} and ${WEIGHTS.length} whole fonts in ${relative(ROOT, DOWNLOAD_DIR)}`);
	writeText();
	if (missing.length) console.log(`No source face has these ${missing.length}, so they fall back: ${missing.join('')}`);

}

if (process.argv[1] === fileURLToPath(import.meta.url))
	main().catch((e) => {
		console.error(e);
		process.exit(1);
	});
