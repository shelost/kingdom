import { json, error } from '@sveltejs/kit';
import path from 'node:path';
import type { RequestHandler } from './$types';
import { cleanStarStore, EMPTY_STAR_STORE } from '$lib/imageStars';
import { readJson, requireDev, serial, writeJson } from '$lib/server/jsonStore';

const FILE = path.resolve('src/lib/data/image-stars.json');
const read = () => readJson(FILE, cleanStarStore, () => ({ ...EMPTY_STAR_STORE, stars: [] }));
const run = serial();

export const GET: RequestHandler = async () => json({ store: await read() });

export const POST: RequestHandler = async ({ request }) => {
	requireDev('Stars');
	const body = (await request.json()) as { key?: unknown; starred?: unknown };
	const key = typeof body.key === 'string' ? body.key.trim() : '';
	const starred = body.starred;
	if (!key || typeof starred !== 'boolean') error(400, 'Expected { key, starred }');
	const store = await run(async () => {
		const set = new Set((await read()).stars);
		if (starred) set.add(key);
		else set.delete(key);
		const next = cleanStarStore({ updatedAt: new Date().toISOString(), stars: [...set] });
		await writeJson(FILE, next);
		return next;
	});
	return json({ ok: true, store });
};
