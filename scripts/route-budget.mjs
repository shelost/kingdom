#!/usr/bin/env node
/**
 * How much JavaScript each page needs before it can show.
 *
 * Reads the client build (`npx vite build` writes it even where the Vercel adapter
 * step fails) and adds up, for every route, the chunks it imports statically: the
 * code a visitor must download and run before the page appears. Lazy chunks
 * (`import()`) are left out; they arrive after.
 *
 *   node scripts/route-budget.mjs            the table, with the change since the baseline
 *   node scripts/route-budget.mjs --write    save this build as the baseline
 *   node scripts/route-budget.mjs --check    exit 1 if a route grew past its baseline (+5% and 10 KB)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CLIENT = path.join(ROOT, '.svelte-kit/output/client');
const MANIFEST = path.join(CLIENT, '.vite/manifest.json');
const APP = path.join(ROOT, '.svelte-kit/generated/client-optimized/app.js');
const BASELINE = path.join(ROOT, 'scripts/route-budget.json');
const SLACK = 1.05;
const SLACK_KB = 10;

if (!fs.existsSync(MANIFEST) || !fs.existsSync(APP)) {
	console.error('No client build found. Run `npx vite build` first.');
	process.exit(2);
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const app = fs.readFileSync(APP, 'utf8');
const node = (n) => `.svelte-kit/generated/client-optimized/nodes/${n}.js`;

/** route id → the layout and page nodes it renders. */
const routes = new Map();
for (const [, route, list] of app.matchAll(/"(\/[^"]*)": \[([^\]]*)\]/g)) {
	routes.set(route, [...list.matchAll(/\d+/g)].map((m) => Number(m[0])));
}

const gzCache = new Map();
function gz(file) {
	if (!gzCache.has(file)) gzCache.set(file, zlib.gzipSync(fs.readFileSync(path.join(CLIENT, file)), { level: 6 }).length);
	return gzCache.get(file);
}

/** Every chunk reached by static imports from `keys`. */
function closure(keys) {
	const seen = new Set();
	const todo = [...keys];
	while (todo.length) {
		const key = todo.pop();
		if (seen.has(key) || !manifest[key]) continue;
		seen.add(key);
		todo.push(...(manifest[key].imports ?? []));
	}
	return seen;
}

function weigh(keys) {
	let raw = 0;
	let zipped = 0;
	const css = new Set();
	for (const key of keys) {
		const chunk = manifest[key];
		raw += fs.statSync(path.join(CLIENT, chunk.file)).size;
		zipped += gz(chunk.file);
		for (const sheet of chunk.css ?? []) css.add(sheet);
	}
	let cssZipped = 0;
	for (const sheet of css) cssZipped += gz(sheet);
	return { raw, gz: zipped, css: cssZipped, sheets: css.size };
}

// Every node is marked as an entry; the app starts from the ones that are not nodes.
const start = Object.keys(manifest).filter((k) => manifest[k].isEntry && !k.includes('/nodes/'));
const shell = closure([...start, node(0)]);
const kb = (n) => Math.round(n / 1024);

const rows = [];
for (const [route, nodes] of routes) {
	const keys = closure([...start, node(0), ...nodes.map(node)]);
	const size = weigh(keys);
	const top = [...keys]
		.filter((k) => !shell.has(k))
		.map((k) => ({ name: manifest[k].name ?? path.basename(manifest[k].file), raw: fs.statSync(path.join(CLIENT, manifest[k].file)).size }))
		.sort((a, b) => b.raw - a.raw)
		.slice(0, 3)
		.map((x) => `${x.name} ${kb(x.raw)}`);
	rows.push({ route, js: kb(size.gz), raw: kb(size.raw), css: kb(size.css), sheets: size.sheets, files: keys.size, top });
}
rows.sort((a, b) => b.js - a.js || a.route.localeCompare(b.route));

const args = new Set(process.argv.slice(2));
const now = Object.fromEntries(rows.map((r) => [r.route, r.js]));

if (args.has('--write')) {
	fs.writeFileSync(BASELINE, JSON.stringify(now, null, '\t') + '\n');
	console.log(`Baseline saved: ${path.relative(ROOT, BASELINE)} (${rows.length} routes)`);
	process.exit(0);
}

const baseline = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {};
const shellSize = weigh(shell);
console.log(`Every page: ${kb(shellSize.gz)} KB gzipped JS (${kb(shellSize.raw)} KB raw), ${kb(shellSize.css)} KB CSS\n`);
console.log(`${'route'.padEnd(22)} ${'gz KB'.padStart(6)} ${'change'.padStart(7)} ${'raw KB'.padStart(7)} ${'css'.padStart(4)}  largest chunks (raw KB)`);

const grown = [];
for (const r of rows) {
	const was = baseline[r.route];
	const delta = was == null ? 'new' : r.js === was ? '' : `${r.js > was ? '+' : ''}${r.js - was}`;
	if (was != null && r.js > was * SLACK && r.js - was > SLACK_KB) grown.push(`${r.route}: ${was} → ${r.js} KB`);
	console.log(`${r.route.padEnd(22)} ${String(r.js).padStart(6)} ${delta.padStart(7)} ${String(r.raw).padStart(7)} ${String(r.css).padStart(4)}  ${r.top.join(', ')}`);
}

if (args.has('--check') && grown.length) {
	console.error(`\nRoutes heavier than the baseline:\n  ${grown.join('\n  ')}\nIf the growth is meant, run with --write.`);
	process.exit(1);
}
