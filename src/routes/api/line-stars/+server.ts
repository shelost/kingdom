import { json, error } from '@sveltejs/kit';
import path from 'node:path';
import type { RequestHandler } from './$types';
import { cleanLineStore, EMPTY_LINE_STORE } from '$lib/lineStars';
import { readJson, requireDev, serial, writeJson } from '$lib/server/jsonStore';

const FILE = path.resolve('src/lib/data/line-stars.json');
const read = () => readJson(FILE, cleanLineStore, () => ({ ...EMPTY_LINE_STORE, lines: [] }));
const run = serial();

export const GET: RequestHandler = async () => json({ store: await read() });

export const POST: RequestHandler = async ({ request }) => {
	requireDev('Line stars');
	const body = (await request.json()) as { line?: unknown; starred?: unknown };
	const [line] = cleanLineStore({ lines: [body.line] }).lines;
	const starred = body.starred;
	if (!line || typeof starred !== 'boolean') error(400, 'Expected { line, starred }');
	const store = await run(async () => {
		const rest = (await read()).lines.filter((l) => l.id !== line.id);
		const next = cleanLineStore({ updatedAt: new Date().toISOString(), lines: starred ? [...rest, line] : rest });
		await writeJson(FILE, next);
		return next;
	});
	return json({ ok: true, store });
};
