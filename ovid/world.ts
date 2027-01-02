/**
 * Reads a world folder.
 *
 * A world is plain files (see `worlds/README.md`): the app holds no facts of its own, it asks for
 * them by path. The same reader serves the site (`vite-plugin-world.ts` turns each path into the
 * module `$world/<path>`), the scripts, and export and import (`ovid/cli.ts`).
 *
 *   wiki/entries            every wiki page, in the world's order
 *   wiki/entries/<shelf>    one shelf of them
 *   wiki/by/<key>           one of the page settings (`meta.<key>`), as { id: value }
 *   wiki/detail             the long prose of the profile shelves, as { id: { arc, nature, … } }
 *   wiki/names, wiki/given  the rows of every name a page goes by; a ruler's own given name
 *   wiki/drawing            what a picture of each must keep
 *   map/places              every place record, in map order
 *   map/battles             every battle's map
 *   <file>[/<key>…]         a JSON file, or a value inside it: wiki/config/nations
 *
 * `_notes` (why a value is what it is) is for whoever edits the file and never reaches the app.
 */
import fs from 'node:fs';
import path from 'node:path';
import { readPage } from './page.ts';

export const WORLDS_DIR = path.resolve(import.meta.dirname, '../worlds');
export const DEFAULT_WORLD = 'king-for-all';

/** The world this build shows. */
export const activeWorld = () => process.env.OVID_WORLD || DEFAULT_WORLD;
export const worldDir = (id = activeWorld()): string => path.join(WORLDS_DIR, id);

/** Folders whose files are one record each. */
const COLLECTIONS: Record<string, string> = { 'wiki/entries': 'wiki/order.json', 'map/places': 'map/order.json', 'map/battles': 'map/battles.json' };

/** Profile prose the browser fetches only when a profile opens. */
export const DETAIL_FIELDS = new Set([
	'arc', 'arcKo', 'nature', 'natureKo', 'voice', 'lifeArc', 'quote', 'events', 'firstLine', 'lastLine',
	'character', 'turns', 'object', 'ideologyNote', 'sections'
]);
/** The shelves whose prose waits: everything that opens as a profile panel. */
export const DETAIL_SHELVES = new Set(['characters', 'gods', 'peoples', 'organizations', 'groups', 'clans', 'nations', 'concepts']);

/** Parts of a page that are asked for by name (`wiki/names`), so a card never carries them. */
const APART = ['names', 'given', 'etymology', 'drawing'];

// A world's JSON is whatever its files say; each reader names the shape it expects.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Json = any;
export type WorldRecord = { id: string; meta?: Record<string, Json>; wiki?: { meta?: Record<string, Json> } } & Record<string, Json>;
type Filed = { shelf: string; record: WorldRecord };
type Options = { lite?: boolean };

export const readJson = (file: string): Json => JSON.parse(fs.readFileSync(file, 'utf8'));

/** Drop every `_notes`. */
export function withoutNotes(v: Json): Json {
	if (Array.isArray(v)) return v.map(withoutNotes);
	if (!v || typeof v !== 'object') return v;
	const out: Record<string, Json> = {};
	for (const [k, x] of Object.entries(v)) if (k !== '_notes') out[k] = withoutNotes(x);
	return out;
}

/** One record: a page as Markdown (`ovid/page.ts`), or any record as JSON. */
export const readRecord = (file: string): WorldRecord =>
	file.endsWith('.md') ? readPage(path.basename(file, '.md'), fs.readFileSync(file, 'utf8')).record : readJson(file);

/** One opened world. `file` paths are relative to its folder; `reload` forgets what was read. */
export function openWorld(dir: string) {
	const files = new Map<string, Json>();
	const lists = new Map<string, Filed[]>();

	const json = (rel: string): Json => {
		if (!files.has(rel)) {
			const p = path.join(dir, rel);
			files.set(rel, fs.existsSync(p) ? withoutNotes(readJson(p)) : undefined);
		}
		return files.get(rel);
	};

	/** Every record of a collection, in the world's order; what the order file leaves out follows, by id. */
	const collection = (rel: string): Filed[] => {
		const read = lists.get(rel);
		if (read) return read;
		const at = path.join(dir, rel);
		const found: Filed[] = [];
		const walk = (d: string, shelf: string) => {
			if (!fs.existsSync(d)) return;
			for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
				if (e.isDirectory()) walk(path.join(d, e.name), shelf ? `${shelf}/${e.name}` : e.name);
				else if (/\.(md|json)$/.test(e.name)) found.push({ shelf, record: withoutNotes(readRecord(path.join(d, e.name))) });
			}
		};
		walk(at, '');
		const order = new Map(((json(COLLECTIONS[rel]) ?? []) as string[]).map((id, i) => [id, i]));
		const rank = (r: Filed) => order.get(r.record.id) ?? Infinity;
		found.sort((a, b) => (rank(a) === rank(b) ? (a.record.id < b.record.id ? -1 : 1) : rank(a) - rank(b)));
		lists.set(rel, found);
		return found;
	};

	/** A page as the app sees it: its settings travel apart, in `wiki/by/<key>`. */
	const page = (record: WorldRecord): Record<string, Json> => {
		const { meta: _meta, ...rest } = record;
		for (const k of APART) delete rest[k];
		return { ...rest, aliases: rest.aliases ?? [] };
	};

	const apart = (key: string) =>
		Object.fromEntries(collection('wiki/entries').flatMap(({ record }) => (record[key] === undefined ? [] : [[record.id, record[key]]])));

	const by = (key: string) => {
		const out: Record<string, Json> = {};
		const add = (id: string, meta?: Record<string, Json>) => {
			if (meta?.[key] !== undefined) out[id] = meta[key];
		};
		for (const { record } of collection('wiki/entries')) add(record.id, record.meta);
		for (const { record } of collection('map/places')) add(record.id, record.wiki?.meta);
		return out;
	};

	const detail = () => {
		const out: Record<string, Record<string, Json>> = {};
		for (const { shelf, record } of collection('wiki/entries')) {
			if (!DETAIL_SHELVES.has(shelf)) continue;
			const fields = Object.entries(record).filter(([k]) => DETAIL_FIELDS.has(k));
			if (fields.length) out[record.id] = Object.fromEntries(fields);
		}
		return out;
	};

	const entries = (shelf?: string, { lite = false }: Options = {}) =>
		collection('wiki/entries')
			.filter((e) => !shelf || e.shelf === shelf)
			.map((e) => {
				const p = page(e.record);
				if (!lite || !DETAIL_SHELVES.has(e.shelf)) return p;
				return Object.fromEntries(Object.entries(p).filter(([k]) => !DETAIL_FIELDS.has(k)));
			});

	return {
		dir,
		json,
		entries,
		by,
		detail,
		places: () =>
			collection('map/places').map(({ record: { wiki, ...rest } }) => {
				const place: Record<string, Json> = { ...rest, aliases: rest.aliases ?? [] };
				if (!wiki) return place;
				const { meta: _meta, ...adds } = wiki;
				return Object.keys(adds).length ? { ...place, wiki: adds } : place;
			}),
		/** The value at a `$world/…` path; undefined when this world has none. */
		get(spec: string, options: Options = {}): Json {
			const parts = spec.split('/').filter(Boolean);
			const at = parts.join('/');
			if (at === 'wiki/entries') return entries(undefined, options);
			if (at.startsWith('wiki/entries/')) return entries(parts.slice(2).join('/'), options);
			if (at.startsWith('wiki/by/')) return by(parts[2]);
			if (at === 'wiki/detail') return options.lite ? detail() : {};
			if (parts[0] === 'wiki' && parts.length === 2 && APART.includes(parts[1])) return apart(parts[1]);
			if (at === 'map/places') return this.places();
			if (at === 'map/battles') return collection(at).map((b) => b.record);
			for (let n = parts.length; n > 0; n--) {
				const rel = parts.slice(0, n).join('/') + '.json';
				if (!fs.existsSync(path.join(dir, rel))) continue;
				return parts.slice(n).reduce((v: Json, k) => v?.[k], json(rel));
			}
			return undefined;
		},
		reload() {
			files.clear();
			lists.clear();
		}
	};
}
