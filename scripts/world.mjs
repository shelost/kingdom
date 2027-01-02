/**
 * The open world, for scripts: its wiki pages, places and settings, read straight from
 * `worlds/<id>` (`OVID_WORLD`, else the default). A script never reads the app's source for a fact.
 */
import fs from 'node:fs';
import path from 'node:path';
import { canonOf } from '../ovid/canon.ts';
import { write } from '../ovid/pack.ts';
import { openWorld, worldDir } from '../ovid/world.ts';

export const DIR = worldDir();
export const world = openWorld(DIR);

/** Write one JSON file of the world, in the house form. `map/baked/rivers`, no ending. */
export const save = (rel, value) => fs.writeFileSync(path.join(DIR, `${rel}.json`), write(value));

/** Every wiki page, in the world's order, without its page settings. */
export const PAGES = world.get('wiki/entries');
export const PAGE = new Map(PAGES.map((p) => [p.id, p]));
export const PLACES = world.get('map/places');
export const NATIONS = world.get('wiki/config/nations') ?? {};

const hue = world.get('wiki/by/hue') ?? {};
/** A page's own colours: its accent (and second accent), else its hue. */
export const huesOf = (id) => {
	const p = PAGE.get(id);
	return p?.color ? [p.color, p.colorSecondary].filter(Boolean) : hue[id] ? [hue[id]] : [];
};

/** Every sword on its own. A page that gathers several blades lists each under `meta.blades`. */
const blades = world.get('wiki/by/blades') ?? {};
export const SWORDS = PAGES.filter((p) => p.entity === 'sword').flatMap((p) => blades[p.id] ?? [p]);
export const SWORD_LOOK = world.get('look/props/sword') ?? {};

/** What every picture must keep: the shared kits, and each page's own `## Drawing`. */
export const CANON = canonOf(world.get('look/canon'), { pages: world.get('wiki/drawing'), places: world.get('map/drawing') }, PAGES, PLACES);

/** Every file of the world, as paths: pages are Markdown, tables are JSON. */
export const files = () =>
	fs
		.readdirSync(DIR, { recursive: true, withFileTypes: true })
		.filter((e) => e.isFile() && /\.(json|md)$/.test(e.name))
		.map((e) => path.join(e.parentPath, e.name));
