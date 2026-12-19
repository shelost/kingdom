import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import bundled from '$lib/data/picture-edits.json';
import { cleanEdit, cleanEditStore, type PictureEditStore } from '$lib/pictureEdits';
import { isEditor, requireEditor } from '$lib/server/editor';
import { readRepoText, writeRepoFiles } from '$lib/server/repoFiles';
import { dev } from '$app/environment';
import { hasPictureBlob, readOverlay, withOverlay, writeOverlay } from '$lib/server/pictureEditsBlob';

/**
 * The picture edits of `/images` (see `$lib/pictureEdits`). GET gives the latest: for the editor,
 * read from the repo itself, so a change made a minute ago shows before the build that carries it;
 * for everyone else, the copy this build was made with. POST sets or clears the edits of some
 * pictures, in one write: to disk in dev; on the live site into the Vercel Blob store, laid over the
 * build's copy (see `$lib/server/pictureEditsBlob`), or, without one, a commit.
 */
const FILE = 'src/lib/data/picture-edits.json';

const parse = (text: string | null): PictureEditStore => {
	try {
		return cleanEditStore(text ? JSON.parse(text) : {});
	} catch {
		return cleanEditStore({});
	}
};

export const GET: RequestHandler = async ({ cookies, setHeaders }) => {
	setHeaders({ 'cache-control': 'no-store' });
	if (!dev && hasPictureBlob()) return json({ store: withOverlay(cleanEditStore(bundled), await readOverlay()) });
	if (!isEditor(cookies)) return json({ store: cleanEditStore(bundled) });
	const text = await readRepoText(FILE);
	return json({ store: text == null ? cleanEditStore(bundled) : parse(text) });
};

export const POST: RequestHandler = async ({ request, cookies }) => {
	requireEditor(cookies);
	const body = (await request.json().catch(() => null)) as { set?: Record<string, unknown> } | null;
	const set = body?.set;
	if (!set || typeof set !== 'object' || Array.isArray(set)) error(400, 'Expected { set: { key: edit | null } }');
	const keys = Object.keys(set);
	if (!keys.length || keys.length > 500) error(400, 'Between 1 and 500 pictures at a time');
	if (!dev && hasPictureBlob()) {
		const overlay = await writeOverlay(set);
		return json({ ok: true, store: withOverlay(cleanEditStore(bundled), overlay) });
	}
	let store: PictureEditStore = cleanEditStore({});
	await writeRepoFiles(
		[FILE],
		(cur) => {
			store = parse(cur[FILE]);
			for (const key of keys) {
				const e = set[key] == null ? {} : cleanEdit(set[key]);
				if (Object.keys(e).length) store.edits[key] = e;
				else delete store.edits[key];
			}
			store.updatedAt = new Date().toISOString();
			return { [FILE]: JSON.stringify(store, null, '\t') + '\n' };
		},
		`Images: ${keys.length === 1 ? 'an edit' : `${keys.length} edits`} to pictures, made on the page`
	);
	return json({ ok: true, store });
};
