/**
 * Heewon's edits to the pictures on `/images`, for both tabs: a five-star grade, a removal, a new
 * place in the story (year, age, sub-era, and `rank` for the order among pictures of one place),
 * and new labels (title, subject, episode, people, nations, themes). They live in one overlay,
 * `src/lib/data/picture-edits.json`, keyed by `editKey` and laid over what concept.json and the
 * chronicle say. A field set to `null` clears the base value.
 *
 * The overlay is the truth for anything it names: an agent reading a picture's grade or place reads
 * concept.json (or the still's slot) and then this file. It is written by `/api/pictures`: to disk
 * in dev, and as a commit to the repo on the live site (see `src/lib/server/repoFiles.ts`).
 */
import type { ConceptArt } from '$lib/concept';

export type Stars = 1 | 2 | 3 | 4 | 5;

/** The blend modes a colour layer may use (CSS `mix-blend-mode`). */
export const BLENDS = [
	'normal',
	'multiply',
	'screen',
	'overlay',
	'darken',
	'lighten',
	'color-dodge',
	'color-burn',
	'hard-light',
	'soft-light',
	'difference',
	'exclusion',
	'hue',
	'saturation',
	'color',
	'luminosity'
] as const;
export type Blend = (typeof BLENDS)[number];

/**
 * One colour laid over a picture, in its own layer: a hex colour, an opacity from 0 to 100 and a
 * blend mode. Layers stack in order, the first nearest the picture. `off` keeps a layer but hides it.
 */
export type Layer = { color: string; opacity: number; blend: Blend; off?: boolean };

export type PictureEdit = {
	grade?: Stars | null;
	hidden?: boolean | null;
	year?: number | null;
	era?: string | null;
	sub?: string | null;
	/** The order among pictures of one place and year: lower first. Base pictures rank by their place in the list. */
	rank?: number | null;
	title?: string | null;
	ko?: string | null;
	subject?: string | null;
	episode?: string | null;
	people?: string[] | null;
	nations?: string[] | null;
	themes?: string[] | null;
	/** The last note Heewon gave about the picture in words, kept for the next agent. */
	note?: string | null;
	/** Colour layers over the picture, nearest first. */
	layers?: Layer[] | null;
};

export type PictureEditStore = { updatedAt: string; edits: Record<string, PictureEdit> };

export const EMPTY_PICTURE_EDITS: PictureEditStore = { updatedAt: '', edits: {} };

const TEXT = ['title', 'ko', 'subject', 'episode', 'era', 'sub', 'note'] as const;
const LISTS = ['people', 'nations', 'themes'] as const;
export const EDIT_FIELDS = ['grade', 'hidden', 'year', 'rank', ...TEXT, ...LISTS, 'layers'] as const;
export type EditField = (typeof EDIT_FIELDS)[number];

const id = (s: unknown) => typeof s === 'string' && /^[\w-]{1,80}$/.test(s);

/** Keep only fields of the right shape; anything else from a request or a file is dropped. */
export function cleanEdit(raw: unknown): PictureEdit {
	if (!raw || typeof raw !== 'object') return {};
	const r = raw as Record<string, unknown>;
	const out: PictureEdit = {};
	if ('grade' in r) {
		const g = r.grade;
		if (g === null) out.grade = null;
		else if (Number.isInteger(g) && (g as number) >= 1 && (g as number) <= 5) out.grade = g as Stars;
	}
	if ('hidden' in r && (r.hidden === null || typeof r.hidden === 'boolean')) out.hidden = r.hidden as boolean | null;
	for (const k of ['year', 'rank'] as const) {
		if (!(k in r)) continue;
		const v = r[k];
		if (v === null) out[k] = null;
		else if (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e7) out[k] = k === 'year' ? Math.round(v) : v;
	}
	for (const k of TEXT) {
		if (!(k in r)) continue;
		const v = r[k];
		if (v === null) out[k] = null;
		else if (typeof v === 'string' && v.trim() && v.length <= (k === 'note' ? 1200 : 300)) out[k] = v.trim();
	}
	for (const k of LISTS) {
		if (!(k in r)) continue;
		const v = r[k];
		if (v === null) out[k] = null;
		else if (Array.isArray(v)) out[k] = [...new Set(v.filter(id) as string[])].slice(0, 24);
	}
	if ('layers' in r) {
		const v = r.layers;
		if (v === null) out.layers = null;
		else if (Array.isArray(v)) {
			const layers = v.map(cleanLayer).filter((l): l is Layer => !!l).slice(0, 12);
			out.layers = layers.length ? layers : null;
		}
	}
	return out;
}

/** One layer of the right shape, or null. */
export function cleanLayer(raw: unknown): Layer | null {
	if (!raw || typeof raw !== 'object') return null;
	const r = raw as Record<string, unknown>;
	const color = typeof r.color === 'string' && /^#[0-9a-f]{6}$/i.test(r.color) ? r.color.toLowerCase() : null;
	if (!color) return null;
	const o = typeof r.opacity === 'number' && Number.isFinite(r.opacity) ? Math.round(Math.max(0, Math.min(100, r.opacity))) : 50;
	const blend = (BLENDS as readonly string[]).includes(r.blend as string) ? (r.blend as Blend) : 'normal';
	const layer: Layer = { color, opacity: o, blend };
	if (r.off === true) layer.off = true;
	return layer;
}

export function cleanEditStore(raw: unknown): PictureEditStore {
	const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<PictureEditStore>;
	const edits: Record<string, PictureEdit> = {};
	for (const [key, value] of Object.entries(r.edits ?? {})) {
		const e = cleanEdit(value);
		if (key.length <= 600 && Object.keys(e).length) edits[key] = e;
	}
	return { updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : '', edits };
}

/** `a` with the edit laid over it. `null` clears a field; `people` also sets the main `person`. */
export function applyEdit<T extends ConceptArt>(a: T, e: PictureEdit | undefined): T {
	if (!e) return a;
	const out = { ...a } as Record<string, unknown>;
	for (const [k, v] of Object.entries(e)) {
		if (k === 'note') continue;
		if (v === null) delete out[k];
		else out[k] = v;
	}
	if ('people' in e) {
		if (e.people?.length) out.person = e.people[0];
		else delete out.person;
	}
	if (e.hidden === null) delete out.hidden;
	return out as T;
}

/** Two edits as one, the later winning field by field. Fields equal to the base are dropped by the caller. */
export const mergeEdit = (a: PictureEdit | undefined, b: PictureEdit): PictureEdit => ({ ...(a ?? {}), ...b });
