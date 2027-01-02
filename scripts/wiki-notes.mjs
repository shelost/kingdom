#!/usr/bin/env node
/**
 * Everything the world holds about one entry, and the graph of them all.
 *
 *   node scripts/wiki-notes.mjs gyebek hwangsan   print each one: its facts and dates, how to draw and
 *                                                 fight them, its rules, every link, its episodes
 *   node scripts/wiki-notes.mjs                   write src/lib/data/wiki-graph.json (/wiki/graph)
 *   node scripts/wiki-notes.mjs --check           exit 1 if the graph is out of date
 *
 * An entry is one file, `worlds/<id>/wiki/entries/<shelf>/<id>.md` (or `map/places/<id>.md`); edit
 * that. This only gathers, and never writes to it. The gathering is `src/lib/server/wikiNotes.ts`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const ROOT = path.resolve(import.meta.dirname, '..');
const GRAPH = path.join(ROOT, 'src/lib/data/wiki-graph.json');
const ids = process.argv.slice(2).filter((a) => !a.startsWith('--'));

const server = await createServer({ root: ROOT, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
let exitCode = 0;
try {
	const { openNotes, rulesOf } = await server.ssrLoadModule('/src/lib/server/wikiNotes.ts');
	const notes = openNotes(true);
	for (const id of ids) {
		const text = notes.noteOf(id);
		if (!text) {
			console.error(`No entry "${id}".`);
			exitCode = 1;
		} else console.log([text.trimEnd(), rulesOf(id)].filter(Boolean).join('\n\n'));
	}
	if (!ids.length) {
		const graph = notes.graph();
		const text = JSON.stringify(graph) + '\n';
		const stale = !fs.existsSync(GRAPH) || fs.readFileSync(GRAPH, 'utf8') !== text;
		if (stale && process.argv.includes('--check')) {
			console.error('The wiki graph is out of date. Run: node scripts/wiki-notes.mjs');
			exitCode = 1;
		} else if (stale) fs.writeFileSync(GRAPH, text);
		console.log(`${graph.nodes.length} entries, ${graph.links.length} links${stale ? '' : '; nothing changed'}.`);
	}
} finally {
	await server.close();
}
process.exit(exitCode);
