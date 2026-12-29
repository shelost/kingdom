/**
 * A world as one file.
 *
 * `pack` turns a world folder into a bundle, `unpack` writes a bundle back out as a folder, and the
 * two undo each other exactly. A bundle is JSON: `{ ovid, world, files: { path: contents } }`, so
 * anyone can open it, and an import never runs anything it carries. Pictures are not inside: pages
 * point at them, and `world.site` says where a path like `/ch_x.png` lives.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Json } from './world.ts';

export const FORMAT = 1;
export type Bundle = { ovid: number; world: Json; files: Record<string, Json> };

/** Folder and file names a world may use: plain words, so no path can leave the folder. */
const NAME = /^[\p{L}\p{N}][\p{L}\p{N}_.-]*$/u;
const okPath = (rel: string) => {
	const parts = rel.split('/');
	return parts.length <= 6 && parts.every((p) => NAME.test(p) && !p.includes('..')) && /\.(json|md)$/.test(rel);
};
export const okId = (id: unknown): id is string => typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,62}$/.test(id);

/** How a world's JSON is written: tabs, with a point or a range (up to four numbers) on one line. */
export const write = (value: Json) =>
	JSON.stringify(value, null, '\t').replace(/\[\s*(-?[\d.e+-]+(?:,\s+-?[\d.e+-]+){0,3})\s*\]/g, (_, list: string) => `[${list.split(/,\s+/).join(', ')}]`) + '\n';

/** Every file of a world folder, by path from its root. */
export function listFiles(dir: string): string[] {
	return fs
		.readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((e) => e.isFile() && !e.name.startsWith('.'))
		.map((e) => path.relative(dir, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
		.sort();
}

export function pack(dir: string): Bundle {
	const files: Record<string, Json> = {};
	for (const rel of listFiles(dir)) {
		if (!okPath(rel)) throw new Error(`${rel}: a world holds .json and .md files only`);
		const text = fs.readFileSync(path.join(dir, rel), 'utf8');
		files[rel] = rel.endsWith('.json') ? JSON.parse(text) : text;
	}
	const { 'world.json': world, ...rest } = files;
	if (!world) throw new Error(`${dir}: no world.json`);
	return { ovid: FORMAT, world, files: rest };
}

/** What stops a bundle from being opened, in words; empty when it is sound. */
export function problems(bundle: Json): string[] {
	if (!bundle || typeof bundle !== 'object' || Array.isArray(bundle)) return ['This is not a world file.'];
	const out: string[] = [];
	if (bundle.ovid !== FORMAT) out.push(`This file is format ${bundle.ovid}; this app reads format ${FORMAT}.`);
	if (!okId(bundle.world?.id)) out.push('world.id must be lower-case letters, digits and dashes.');
	if (!bundle.files || typeof bundle.files !== 'object') out.push('The file has no `files`.');
	else for (const rel of Object.keys(bundle.files)) if (!okPath(rel)) out.push(`${rel}: not a path a world may hold.`);
	return out;
}

/** Write a bundle into `dir`, which must not exist yet. */
export function unpack(bundle: Json, dir: string) {
	const bad = problems(bundle);
	if (bad.length) throw new Error(bad.join('\n'));
	if (fs.existsSync(dir)) throw new Error(`${dir} is already there. Give the import another id.`);
	for (const [rel, value] of Object.entries({ ...(bundle as Bundle).files, 'world.json': bundle.world })) {
		const file = path.join(dir, rel);
		fs.mkdirSync(path.dirname(file), { recursive: true });
		fs.writeFileSync(file, rel.endsWith('.json') ? write(value) : String(value));
	}
}
