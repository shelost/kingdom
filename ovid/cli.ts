#!/usr/bin/env node
/**
 * Worlds, from the command line.
 *
 *   node ovid/cli.ts list
 *   node ovid/cli.ts new <id> "<Name>"          an empty world to fill in
 *   node ovid/cli.ts check [id]                 is it sound?
 *   node ovid/cli.ts tidy <id>                 rewrite its files in the one house format
 *   node ovid/cli.ts export <id> [file]         the whole world in one file
 *   node ovid/cli.ts import <file> [new-id]     that file back into worlds/
 *
 * Open another world with `OVID_WORLD=<id> pnpm dev`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_WORLD, WORLDS_DIR, readJson, worldDir } from './world.ts';
import { FORMAT, listFiles, okId, pack, unpack, write } from './pack.ts';
import { check } from './check.ts';

const [command, a, b] = process.argv.slice(2);
const stop = (why: string): never => {
	console.error(why);
	process.exit(1);
};

function report(id: string) {
	const { errors, loose, pages, places } = check(worldDir(id));
	console.log(`${id}: ${pages} pages, ${places} places${loose.length ? `, ${loose.length} links with no page yet` : ''}`);
	if (process.argv.includes('--loose')) loose.forEach((l) => console.log(`  ${l}`));
	if (errors.length) stop(errors.map((e) => `  ${e}`).join('\n'));
}

switch (command) {
	case 'list':
		for (const e of fs.readdirSync(WORLDS_DIR, { withFileTypes: true }))
			if (e.isDirectory()) console.log(`${e.name}\t${readJson(path.join(WORLDS_DIR, e.name, 'world.json')).name}`);
		break;
	case 'check':
		report(a && !a.startsWith('--') ? a : DEFAULT_WORLD);
		break;
	case 'tidy':
		for (const rel of listFiles(worldDir(a))) {
			const file = path.join(worldDir(a), rel);
			const now = fs.readFileSync(file, 'utf8');
			const next = rel.endsWith('.json') ? write(JSON.parse(now)) : now;
			if (next !== now) fs.writeFileSync(file, next);
		}
		break;
	case 'new':
		if (!okId(a)) stop('An id is lower-case letters, digits and dashes.');
		unpack({ ovid: FORMAT, world: { ovid: FORMAT, id: a, name: b || a, languages: ['en'] }, files: {} }, worldDir(a));
		console.log(`worlds/${a} is ready. Add pages under wiki/entries/<shelf>/<id>.json.`);
		break;
	case 'export': {
		if (!okId(a) || !fs.existsSync(worldDir(a))) stop(`No world called "${a}".`);
		const file = b ?? `${a}.ovid.json`;
		fs.writeFileSync(file, JSON.stringify(pack(worldDir(a))));
		console.log(`${file}: ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
		break;
	}
	case 'import': {
		const bundle = readJson(a);
		if (b) bundle.world.id = b;
		const id = bundle.world?.id;
		if (!okId(id)) stop('An id is lower-case letters, digits and dashes.');
		unpack(bundle, worldDir(id));
		report(id);
		break;
	}
	default:
		console.log(fs.readFileSync(import.meta.filename, 'utf8').match(/\/\*\*\n([\s\S]*?)\*\//)![1].replace(/^ \* ?/gm, ''));
}
