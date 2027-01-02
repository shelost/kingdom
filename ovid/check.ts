/** Is a world sound? `errors` stop it from opening; `loose` are links that lead nowhere yet. */
import path from 'node:path';
import fs from 'node:fs';
import { okId, listFiles, problems, pack } from './pack.ts';
import { readFile, readJson, shapeOf, withoutNotes, type Json } from './world.ts';

/** Fields of a page that name other pages. */
const LINKS = ['between', 'owners', 'madeBy', 'groups', 'clans'] as const;
const LINK = ['clan', 'organization'] as const;
const LINK_ROWS = ['family', 'relationships'] as const;

export function check(dir: string): { errors: string[]; loose: string[]; pages: number; places: number } {
	const errors: string[] = [];
	const loose: string[] = [];
	if (!fs.existsSync(path.join(dir, 'world.json'))) return { errors: [`${dir}: no world.json`], loose, pages: 0, places: 0 };
	errors.push(...problems(pack(dir)));

	const home = new Map<string, string>();
	const pages: [string, Json][] = [];
	const places: string[] = [];
	for (const rel of listFiles(dir)) {
		const kind = rel.startsWith('wiki/entries/') ? 'page' : rel.startsWith('map/places/') ? 'place' : null;
		if (!kind) continue;
		let record: Json;
		try {
			record = withoutNotes(readFile(path.join(dir, rel), shapeOf(rel)).record);
		} catch (e) {
			errors.push((e as Error).message);
			continue;
		}
		const id = record?.id;
		const own = path.posix.basename(rel).replace(/\.(md|json)$/, '');
		if (id !== own) errors.push(`${rel}: its id should be "${own}".`);
		const other = home.get(id);
		if (other) (other.startsWith(rel.split('/')[0]) ? errors : loose).push(`${rel}: the id "${id}" is already ${other}.`);
		home.set(id, rel);
		if (!record?.name) errors.push(`${rel}: it has no name.`);
		if (kind === 'page') pages.push([rel, record]);
		else {
			places.push(id);
			if (typeof record.x !== 'number' || typeof record.y !== 'number') errors.push(`${rel}: a place needs x and y.`);
		}
	}

	const known = (id: string) => home.has(id);
	for (const [rel, p] of pages) {
		const to = [
			...LINKS.flatMap((k) => (Array.isArray(p[k]) ? p[k] : [])),
			...LINK.flatMap((k) => (typeof p[k] === 'string' ? [p[k]] : [])),
			...LINK_ROWS.flatMap((k) => (Array.isArray(p[k]) ? p[k].map((r: Json) => r?.id) : []))
		].filter((id): id is string => typeof id === 'string');
		for (const id of new Set(to)) if (!known(id)) loose.push(`${rel}: links to "${id}", which has no page.`);
	}
	// An order may also name pages the app makes from other parts (battles, places), so a stranger there is no fault.
	for (const [file, of] of [['wiki/order.json', 'page'], ['map/order.json', 'place']]) {
		const at = path.join(dir, file);
		if (!fs.existsSync(at)) continue;
		const order: string[] = withoutNotes(readJson(at));
		if (new Set(order).size !== order.length) errors.push(`${file}: a ${of} is listed twice.`);
	}
	return { errors, loose, pages: pages.length, places: places.length };
}

export { okId };
