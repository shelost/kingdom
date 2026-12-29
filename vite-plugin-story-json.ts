import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { world } from './vite-plugin-world.ts';
import { chronicleHmrSkipArmed } from './src/lib/server/chronicleHmr.ts';

const STORY = path.resolve('src/lib/data/story.json');
const PEOPLE = path.resolve('src/lib/data/image-people.json');
const INVENTORY = path.resolve('src/lib/tempArtInventory.ts');
const SCENES = path.resolve('src/lib/scenes.ts');
const VIRTUAL = '\0compact-story-json';
/**
 * The chronicle in three parts, so a page pays only for what it shows: `index` (chapters and
 * episodes without their stills or script, ~30 KB), `images` (every entry's stills) and `blocks`
 * (every entry's script). The two heavy parts are arrays aligned with the index, chapter by entry.
 */
const PARTS = ['index', 'images', 'blocks'] as const;
type Part = (typeof PARTS)[number];
const PART_ID = (part: Part) => `virtual:story/${part}`;
const PART_VIRTUAL = (part: Part) => `\0story-part-${part}`;
const FACTS_ID = 'virtual:story/facts';
const FACTS_VIRTUAL = '\0story-facts';
const FACTS_SOURCE = 'src/lib/storyFacts.build.ts';
/**
 * The script one episode at a time, for the reader: `virtual:story/script` is a table of loaders
 * aligned with the index (`null` where an entry has no script), each fetching
 * `virtual:story/entry/<chapter>/<entry>`. A reader on one episode downloads that episode.
 */
const SCRIPT_ID = 'virtual:story/script';
const SCRIPT_VIRTUAL = '\0story-script';
const ENTRY_ID = 'virtual:story/entry/';
const ENTRY_VIRTUAL = '\0story-entry/';
/** One widget of each kind, for the pages that show specimens (`$lib/widgetSpecimens`). */
const SPECIMENS_ID = 'virtual:story/specimens';
const SPECIMENS_VIRTUAL = '\0story-specimens';

/** What `storyFacts.build.ts` reaches of SvelteKit, for the one run at build time. */
const APP_SHIMS: Record<string, string> = {
	'$app/environment': 'export const browser = false, dev = false, building = true, version = "";',
	'$app/paths': 'export const base = "", assets = ""; export const resolve = (p) => p, asset = (p) => p;'
};

/**
 * Run `storyFacts.build.ts` once in Node and return the facts as a module.
 * Its imports are compiled by a small Vite of their own: this plugin for the
 * script, Svelte for the `.svelte.ts` runes, and shims for `$app/*`.
 */
async function bakeFacts(root: string): Promise<{ facts: string; specimens: string }> {
	const { runnerImport } = await import('vite');
	const { svelte } = await import('@sveltejs/vite-plugin-svelte');
	const shim = '\0story-facts-shim:';
	const { module } = await runnerImport<{ computeStoryFacts: () => unknown; computeWidgetSpecimens: () => unknown }>(path.join(root, FACTS_SOURCE), {
		root,
		configFile: false,
		logLevel: 'warn',
		resolve: { alias: { $lib: path.join(root, 'src/lib') } },
		plugins: [
			{
				// The facts are what this run makes: modules here read them only lazily, so a stub breaks the loop.
				name: 'story-facts-app-shims',
				enforce: 'pre',
				resolveId: (id) => (id in APP_SHIMS || id === FACTS_ID ? shim + id : undefined),
				load: (id) =>
					id === shim + FACTS_ID ? 'export default {};' : id.startsWith(shim) ? APP_SHIMS[id.slice(shim.length)] : undefined
			},
			compactStoryJson(),
			world(),
			svelte({ configFile: false, compilerOptions: { runes: true } })
		]
	});
	return {
		facts: `export default ${JSON.stringify(module.computeStoryFacts())}`,
		specimens: `export default ${JSON.stringify(module.computeWidgetSpecimens())}`
	};
}

/** Same heuristic as `isNsfwCueImage` — bake flags when stripping prompts. */
const NSFW_HINT =
	/skin-forward|close hungry kiss|passionate kiss|robe (off|slipping|open on the chest)|bare (shoulder|chest|back|buttock|ass|thigh)|mouths almost touching|mouth at .{0,40}throat|wet (white )?jeogori|openly sexual|overwhelmed with (lust|desire)|grabbing .{0,80}(ass|hip|buttock)/i;

function isChroniclePersist(file: string): boolean {
	const n = path.normalize(file);
	return (
		n === path.normalize(STORY) ||
		n === path.normalize(PEOPLE) ||
		n === path.normalize(INVENTORY) ||
		n === path.normalize(SCENES)
	);
}

/**
 * Runtime chronicle never needs Midjourney prompts (~16MB) or generation refs.
 * Strip them always so Vite SSR `fetchModule` stays under the 60s transport
 * timeout. /grade loads prompts from disk via its `+page.server.ts`.
 */
function slimStoryForClient(data: unknown): unknown {
	const walk = (node: unknown): unknown => {
		if (Array.isArray(node)) return node.map(walk);
		if (!node || typeof node !== 'object') return node;
		const src = node as Record<string, unknown>;
		const out: Record<string, unknown> = {};
		for (const [k, v] of Object.entries(src)) {
			if (k === 'prompt' || k === 'refs' || k === 'canon') continue;
			out[k] = walk(v);
		}
		if (typeof src.id === 'string' && ('ratio' in src || 'tempImage' in src || 'at' in src)) {
			if (!out.nsfw) {
				const blob = `${typeof src.prompt === 'string' ? src.prompt : ''} ${typeof src.alt === 'string' ? src.alt : ''}`;
				if (NSFW_HINT.test(blob)) out.nsfw = true;
			}
		}
		return out;
	};
	return walk(data);
}

/**
 * story.json is a multi‑MB pretty-printed chronicle. Vite’s default JSON
 * transform inlines a sourcemap of the whole file, which makes
 * `fetchModule` / HMR time out. Serve a slim object literal from a virtual
 * id so the JSON plugin never wraps it a second time.
 */
export function compactStoryJson(): Plugin {
	let cachedCode: string | null = null;
	let cachedParts: Record<Part, string> | null = null;
	/** Every entry's script, chapter by entry, behind the per-episode modules. */
	let cachedBlocks: unknown[][] | null = null;
	let cachedMtime = 0;

	function slim(): unknown {
		return slimStoryForClient(JSON.parse(fs.readFileSync(STORY, 'utf8')));
	}

	function build(): string {
		// Object literal, not a JSON.parse(string) — half the payload, faster SSR.
		return `export default ${JSON.stringify(slim())}`;
	}

	function buildParts(): Record<Part, string> {
		const chapters = slim() as { entries: Record<string, unknown>[] }[];
		const pick = (key: 'images' | 'blocks') => chapters.map((ch) => ch.entries.map((en) => en[key] ?? []));
		const images = pick('images');
		const blocks = pick('blocks');
		const index = chapters.map((ch) => ({
			...ch,
			entries: ch.entries.map((en) => {
				const { images: _i, blocks: _b, ...rest } = en;
				return rest;
			})
		}));
		const code = (v: unknown) => `export default ${JSON.stringify(v)}`;
		cachedBlocks = blocks;
		return { index: code(index), images: code(images), blocks: code(blocks) };
	}

	/** Build the parts when story.json has changed since they were last built. */
	function freshParts(): Record<Part, string> {
		const mtime = fs.statSync(STORY).mtimeMs;
		if (!cachedParts || cachedMtime !== mtime) {
			cachedParts = buildParts();
			cachedCode = null;
			cachedMtime = mtime;
		}
		return cachedParts;
	}

	const EMPTY_MAP = { version: 3, sources: [], names: [], mappings: '' };
	let command: 'build' | 'serve' = 'serve';
	let root = process.cwd();
	let baked: Promise<{ facts: string; specimens: string }> | null = null;

	return {
		name: 'compact-story-json',
		enforce: 'pre',
		configResolved(config) {
			command = config.command;
			root = config.root;
		},
		resolveId(source, importer) {
			if (source === FACTS_ID) return FACTS_VIRTUAL;
			if (source === SPECIMENS_ID) return SPECIMENS_VIRTUAL;
			if (source === SCRIPT_ID) return SCRIPT_VIRTUAL;
			if (source.startsWith(ENTRY_ID)) return ENTRY_VIRTUAL + source.slice(ENTRY_ID.length);
			for (const part of PARTS) if (source === PART_ID(part)) return PART_VIRTUAL(part);
			const bare = source.split('?')[0];
			if (!bare.endsWith('story.json')) return;
			const resolved = importer
				? path.resolve(path.dirname(importer.split('?')[0]), bare)
				: path.resolve(bare);
			if (path.normalize(resolved) === path.normalize(STORY)) return VIRTUAL;
			if (bare.replaceAll('\\', '/').endsWith('src/lib/data/story.json')) return VIRTUAL;
		},
		async load(id) {
			if (id === FACTS_VIRTUAL) {
				// Dev computes from the live script, so edits show at once; the build bakes once for client and server.
				if (command === 'serve') {
					return `import { computeStoryFacts } from '/${FACTS_SOURCE}';\nexport default computeStoryFacts();`;
				}
				baked ??= bakeFacts(root);
				return { code: (await baked).facts, map: EMPTY_MAP };
			}
			if (id === SPECIMENS_VIRTUAL) {
				if (command === 'serve') {
					return `import { computeWidgetSpecimens } from '/${FACTS_SOURCE}';\nexport default computeWidgetSpecimens();`;
				}
				baked ??= bakeFacts(root);
				return { code: (await baked).specimens, map: EMPTY_MAP };
			}
			if (id === SCRIPT_VIRTUAL) {
				freshParts();
				const rows = (cachedBlocks as unknown[][][]).map(
					(chapter, i) =>
						`[${chapter.map((blocks, j) => (blocks.length ? `() => import('${ENTRY_ID}${i}/${j}')` : 'null')).join(',')}]`
				);
				return { code: `export default [${rows.join(',\n')}]`, map: EMPTY_MAP };
			}
			if (id.startsWith(ENTRY_VIRTUAL)) {
				freshParts();
				const [i, j] = id.slice(ENTRY_VIRTUAL.length).split('/').map(Number);
				return { code: `export default ${JSON.stringify((cachedBlocks as unknown[][][])[i]?.[j] ?? [])}`, map: EMPTY_MAP };
			}
			const part = PARTS.find((p) => id === PART_VIRTUAL(p));
			if (part) return { code: freshParts()[part], map: EMPTY_MAP };
			if (id !== VIRTUAL) return;
			const mtime = fs.statSync(STORY).mtimeMs;
			if (cachedCode && cachedMtime === mtime) {
				return {
					code: cachedCode,
					map: { version: 3, sources: [], names: [], mappings: '' }
				};
			}
			cachedCode = build();
			cachedParts = null;
			cachedMtime = mtime;
			return {
				code: cachedCode,
				// Empty map: Vite otherwise inlines sourcesContent of the whole
				// chronicle and HMR fetchModule times out.
				map: { version: 3, sources: [], names: [], mappings: '' }
			};
		},
		handleHotUpdate({ file, server }) {
			/* The virtual module is never the watched file, so it must be invalidated
			   by hand on every write or the next page load serves the old chronicle. */
			const isStory = path.normalize(file) === path.normalize(STORY);
			const mods = isStory
				? [
						...[VIRTUAL, SCRIPT_VIRTUAL, ...PARTS.map(PART_VIRTUAL)].map((id) => server.moduleGraph.getModuleById(id)),
						...[...server.moduleGraph.idToModuleMap].filter(([id]) => id.startsWith(ENTRY_VIRTUAL)).map(([, m]) => m)
					].filter((m) => !!m)
				: [];
			if (isStory) {
				cachedCode = null;
				cachedParts = null;
				cachedMtime = 0;
				for (const m of mods) server.moduleGraph.invalidateModule(m);
			}
			/* Edit-mode saves already patched client state. Pushing the update
			   remounts the page and jumps to top. */
			if (isChroniclePersist(file) && chronicleHmrSkipArmed()) return [];
			if (mods.length) return mods.flatMap((m) => [...m.importers]);
		}
	};
}
