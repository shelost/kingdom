import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireDev } from '$lib/server/jsonStore';
import { CONCEPT_ART } from '$lib/concept';
import { clipFile } from '$lib/server/klingApi';

/**
 * Hang a finished Kling take on the concept still it started from (dev only), so the wall plays it
 * on hover and in the viewer. POST { id, task, slug }: the clip saved beside the packet goes through
 * scripts/concept-video.mjs (web copy, upload to the `kingforall-video` bucket as
 * `<id>-kling-<task>.mp4`, `video` set on the entry). The clip it replaces stays in the bucket.
 */
const run = promisify(execFile);

export const POST: RequestHandler = async ({ request }) => {
	requireDev('Hanging a Kling clip');
	const b = (await request.json()) as { id?: unknown; task?: unknown; slug?: unknown };
	const id = typeof b.id === 'string' ? b.id : '';
	const task = typeof b.task === 'string' ? b.task : '';
	const slug = typeof b.slug === 'string' ? b.slug : '';
	if (![id, task, slug].every((x) => /^[\w-]{1,120}$/.test(x))) error(400, 'id, task and slug are needed');
	if (!CONCEPT_ART.some((a) => a.id === id)) error(404, `No concept picture ${id}`);
	const file = clipFile(slug, task);
	if (!fs.existsSync(file)) error(404, 'The finished clip is not saved yet');
	const name = `${id}-kling-${task.slice(-12)}`;
	const script = path.resolve('scripts/concept-video.mjs');
	try {
		const { stdout } = await run('node', [script, '--save', '--as', id, '--name', name, file], { timeout: 300_000 });
		if (!/^SAVED/m.test(stdout)) error(502, stdout.trim() || 'The clip was not saved');
	} catch (e) {
		if ((e as { status?: number }).status) throw e;
		error(500, `Could not hang the clip: ${(e as Error).message}`);
	}
	return json({ video: `${name}.mp4` });
};
