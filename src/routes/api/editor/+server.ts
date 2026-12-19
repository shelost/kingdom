import { json, error } from '@sveltejs/kit';
import { dev } from '$app/environment';
import type { RequestHandler } from './$types';
import { EDITOR_COOKIE, isEditor, keyMatches } from '$lib/server/editor';
import { canWriteRepo } from '$lib/server/repoFiles';
import { hasPictureBlob } from '$lib/server/pictureEditsBlob';

const canSave = () => canWriteRepo() || hasPictureBlob();
import { rateLimiter } from '$lib/server/rateLimit';

/** Whether this browser may edit, and whether this server can keep an edit. */
export const GET: RequestHandler = ({ cookies }) => json({ editor: isEditor(cookies), canSave: canSave() });

const tries = rateLimiter(8);

/** Give the editor key once; it is kept as an http-only cookie for a year. */
export const POST: RequestHandler = async (event) => {
	if (tries(event.getClientAddress())) error(429, 'Too many tries');
	const body = (await event.request.json().catch(() => ({}))) as { key?: unknown };
	const key = typeof body.key === 'string' ? body.key : '';
	if (!keyMatches(key)) error(403, 'That is not the key');
	event.cookies.set(EDITOR_COOKIE, key.trim(), {
		path: '/',
		httpOnly: true,
		secure: !dev,
		sameSite: 'strict',
		maxAge: 60 * 60 * 24 * 365
	});
	return json({ editor: true, canSave: canSave() });
};

export const DELETE: RequestHandler = ({ cookies }) => {
	cookies.delete(EDITOR_COOKIE, { path: '/' });
	return json({ editor: dev });
};
