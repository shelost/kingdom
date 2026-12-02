import { json, error } from '@sveltejs/kit';
import path from 'node:path';
import type { RequestHandler } from './$types';
import { VOLUMES, normalizeHex } from '$lib/books';
import { picksFile, requireDev } from '$lib/server/jsonStore';

const picks = picksFile(path.resolve('src/lib/data/spine-picks.json'));
const ids = new Set(VOLUMES.map((v) => v.id));

/** POST { id, hex } — cloth colour for that volume’s spine on /books. */
export const POST: RequestHandler = async ({ request }) => {
	requireDev('Spine picks');
	const body = (await request.json()) as { id?: unknown; hex?: unknown };
	const id = typeof body.id === 'string' ? body.id : '';
	const hex = typeof body.hex === 'string' ? normalizeHex(body.hex) : null;
	if (!ids.has(id)) error(400, 'Unknown volume');
	if (!hex) error(400, 'Expected a hex colour');
	await picks.set(id, hex);
	return json({ ok: true, id, hex });
};
