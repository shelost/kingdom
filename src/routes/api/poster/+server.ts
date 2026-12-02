import { json, error } from '@sveltejs/kit';
import path from 'node:path';
import type { RequestHandler } from './$types';
import catalogFile from '$lib/data/poster-catalog.json';
import { picksFile, requireDev } from '$lib/server/jsonStore';

const picks = picksFile(path.resolve('src/lib/data/poster-picks.json'));
const catalog = catalogFile as Record<string, string[]>;

/** POST { id, file } — that alternate becomes the arc or chapter poster. */
export const POST: RequestHandler = async ({ request }) => {
	requireDev('Poster picks');
	const body = (await request.json()) as { id?: unknown; file?: unknown };
	const id = typeof body.id === 'string' ? body.id : '';
	const file = typeof body.file === 'string' ? body.file : '';
	if (!catalog[id]?.includes(file)) error(400, 'Unknown poster');
	await picks.set(id, file);
	return json({ ok: true, id, file });
};
