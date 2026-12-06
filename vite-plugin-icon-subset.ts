/**
 * The icon font, cut down to the icons the app draws.
 *
 * Material Symbols whole is a 2.4 MB download, and until it lands every icon shows as its
 * name in plain letters. Google Fonts will serve only the glyphs asked for (`icon_names=`),
 * which for this app is about a tenth of the whole. This plugin finds the names among the
 * official ones (`scripts/material-symbols-names.txt`): what a `material-symbols` span holds,
 * every quoted word in a file that draws icons, every quoted word on a line that speaks of an
 * icon, and every quoted two-word name in a file that does. That takes in some ordinary words
 * that are never drawn, which costs little. The service answers with the whole font when asked
 * for more than a few hundred names, so the scan cannot simply take every word.
 *
 * A name the scan cannot see (put together at run time, or kept far from the word "icon")
 * shows as plain letters in a production build: list it in ALWAYS.
 *
 * `virtual:icon-names` is the comma list for the font URL. In dev it is empty, and the root
 * layout asks for the whole font, so an icon added while writing shows at once.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const ID = 'virtual:icon-names';
const VIRTUAL = '\0icon-names';

/** Icons whose names the scan cannot see. */
const ALWAYS: string[] = [];

/** Files too large to be worth reading whose icons, if any, are named elsewhere too. */
const SKIP = /node_modules|\.test\.ts$/;

function* walk(dir: string): Generator<string> {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const file = path.join(dir, entry.name);
		if (SKIP.test(file)) continue;
		if (entry.isDirectory()) yield* walk(file);
		else if (/\.(svelte|ts|js|json|html)$/.test(entry.name)) yield file;
	}
}

export function iconNamesIn(root: string): string[] {
	const official = new Set(fs.readFileSync(path.join(root, 'scripts/material-symbols-names.txt'), 'utf8').split('\n').filter(Boolean));
	const found = new Set<string>(ALWAYS.filter((n) => official.has(n)));
	const add = (name: string) => official.has(name) && found.add(name);
	const quoted = /['"`]([a-z0-9][a-z0-9_]*)['"`]/g;
	for (const file of walk(path.join(root, 'src'))) {
		const text = fs.readFileSync(file, 'utf8');
		const draws = text.includes('material-symbols');
		if (!draws && !/icon|glyph/i.test(text)) continue;
		// what a symbol span holds: the name itself, or the names an expression chooses between
		for (const m of text.matchAll(/material-symbols[^>]*>\s*([^<]*)</g)) for (const w of m[1].matchAll(/[a-z0-9][a-z0-9_]*/g)) add(w[0]);
		// a component that draws icons often keeps their names in a table of its own
		if (draws) for (const m of text.matchAll(quoted)) add(m[1]);
		for (const line of text.split('\n')) {
			const named = /icon|glyph|symbol/i.test(line);
			// elsewhere: a quoted word on a line that speaks of icons, or a two-word name, which is rarely anything else
			for (const m of line.matchAll(quoted)) if (named || (m[1].includes('_') && !file.endsWith('.json'))) add(m[1]);
		}
	}
	return [...found].sort();
}

export function iconSubset(): Plugin {
	let command: 'build' | 'serve' = 'serve';
	let root = process.cwd();
	let names: string | null = null;
	return {
		name: 'kingdom:icon-subset',
		configResolved(config) {
			command = config.command;
			root = config.root;
		},
		resolveId: (id) => (id === ID ? VIRTUAL : undefined),
		load(id) {
			if (id !== VIRTUAL) return;
			if (command === 'serve') return `export default '';`;
			names ??= iconNamesIn(root).join(',');
			return `export default ${JSON.stringify(names)};`;
		}
	};
}
