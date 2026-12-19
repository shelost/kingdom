import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { BlobPreconditionFailedError, get, put } from '@vercel/blob';
import { cleanEdit, type PictureEdit, type PictureEditStore } from '$lib/pictureEdits';

/**
 * Where the live site keeps the picture edits of `/images` (grades, names, order, colour layers):
 * one private file in the Vercel Blob store `kingforall-picture-edits` (Heewon, 2026-12-19: "Yes,
 * use Blob"). A deployed build has no disk of its own, so a change made on kingforall.com goes here
 * and is laid over the build's `src/lib/data/picture-edits.json`. Each entry is a picture's whole
 * edit record, or `null` where the editor cleared it. `scripts/pull-picture-edits.mjs` brings the
 * live edits back into the repo.
 *
 * Needs `BLOB_READ_WRITE_TOKEN`, which Vercel set when the store was linked to the project.
 */
const PATH = 'picture-edits.json';
export type Overlay = { updatedAt: string; edits: Record<string, PictureEdit | null> };

const token = () => env.BLOB_READ_WRITE_TOKEN?.trim() || '';
export const hasPictureBlob = () => !!token();

async function read(): Promise<{ overlay: Overlay; etag: string | null }> {
	const res = await get(PATH, { access: 'private', useCache: false, token: token() });
	if (!res || !res.stream) return { overlay: { updatedAt: '', edits: {} }, etag: null };
	const raw = JSON.parse(await new Response(res.stream).text()) as Partial<Overlay>;
	const edits: Record<string, PictureEdit | null> = {};
	for (const [k, v] of Object.entries(raw.edits ?? {})) edits[k] = v == null ? null : cleanEdit(v);
	// a compressed answer carries a weak ETag (W/"…"); the store matches writes against the strong one
	return { overlay: { updatedAt: raw.updatedAt ?? '', edits }, etag: res.blob.etag.replace(/^W\//, '') };
}

export async function readOverlay(): Promise<Overlay> {
	try {
		return (await read()).overlay;
	} catch (err) {
		console.error('readOverlay', err);
		error(502, 'Could not read the saved edits');
	}
}

/** The build's store with the live edits laid over it. */
export function withOverlay(store: PictureEditStore, overlay: Overlay): PictureEditStore {
	const edits = { ...store.edits };
	for (const [k, e] of Object.entries(overlay.edits)) {
		if (e && Object.keys(e).length) edits[k] = e;
		else delete edits[k];
	}
	return { updatedAt: overlay.updatedAt > store.updatedAt ? overlay.updatedAt : store.updatedAt, edits };
}

/** Set (or clear, with `null`) some pictures' edits, against the file as it stands now. */
export async function writeOverlay(set: Record<string, unknown>): Promise<Overlay> {
	let last = '';
	for (let attempt = 0; attempt < 6; attempt++) {
		if (attempt) await new Promise((r) => setTimeout(r, 150 * 2 ** attempt));
		const { overlay, etag } = await read();
		for (const [k, v] of Object.entries(set)) {
			const e = v == null ? {} : cleanEdit(v);
			overlay.edits[k] = Object.keys(e).length ? e : null;
		}
		overlay.updatedAt = new Date().toISOString();
		try {
			await put(PATH, JSON.stringify(overlay), {
				access: 'private',
				token: token(),
				contentType: 'application/json',
				cacheControlMaxAge: 60,
				addRandomSuffix: false,
				...(etag ? { ifMatch: etag } : { allowOverwrite: false })
			});
			return overlay;
		} catch (err) {
			// another save landed in between (or the file was made meanwhile): read again
			const raced = err instanceof BlobPreconditionFailedError || /already exists/i.test(String(err));
			last = `${(err as Error)?.name}: ${(err as Error)?.message} (etag ${etag})`;
			console.warn('writeOverlay retry', attempt, last);
			if (!raced) {
				console.error('writeOverlay', err);
				error(502, 'Could not save the edits');
			}
		}
	}
	error(409, `Too many saves at once; try again (${last})`);
}
