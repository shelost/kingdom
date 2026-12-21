import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireDev } from '$lib/server/jsonStore';
import { CONCEPT_ART, CONCEPT_BUCKET } from '$lib/concept';
import { checkTask, clipFile, loggedTasks, logTask, sendTask } from '$lib/server/klingApi';
import fs from 'node:fs';

/**
 * Send to Kling, from the Kling packet (dev only; it spends Kling credits).
 * POST { ids (start, end?), prompt, seconds 3–45, resolution '480p' | '1080p', slug } → the new task,
 *   written to ~/Downloads/kling-packets/tasks.jsonl at once.
 * GET ?task=<id>&slug=<packet slug> → its status; once done the clip is saved beside the packet.
 * GET ?slug=<packet slug> → the latest task sent from that packet, checked (the panel resumes it).
 * GET ?all=1 → every logged task not yet saved, checked, so finished clips land in Downloads.
 */
const byId = new Map(CONCEPT_ART.map((a) => [a.id, a]));

export const POST: RequestHandler = async ({ request }) => {
	requireDev('Send to Kling');
	const b = (await request.json()) as { ids?: unknown; prompt?: unknown; seconds?: unknown; resolution?: unknown; slug?: unknown };
	const ids = Array.isArray(b.ids) ? b.ids.filter((x): x is string => typeof x === 'string') : [];
	if (!ids.length || ids.length > 2) error(400, 'Pick one start frame, or a start and an end frame');
	const frames = ids.map((id) => byId.get(id));
	if (frames.some((a) => !a?.file)) error(400, 'Every frame must be a concept picture saved in the bucket');
	const prompt = typeof b.prompt === 'string' ? b.prompt.trim() : '';
	if (!prompt) error(400, 'The prompt is empty');
	const seconds = typeof b.seconds === 'number' && Number.isInteger(b.seconds) && b.seconds >= 3 && b.seconds <= 45 ? b.seconds : 10;
	const resolution = b.resolution === '1080p' ? '1080p' : '480p';
	const [first, last] = frames.map((a) => `${CONCEPT_BUCKET}/${a!.file}`);
	const task = await sendTask({ first, last, prompt, seconds, resolution });
	const slug = typeof b.slug === 'string' && /^[\w-]+$/.test(b.slug) ? b.slug : ids[0];
	logTask({ id: task.id, slug, start: ids[0], end: ids[1], seconds, resolution, sent: new Date().toISOString() });
	return json(task);
};

export const GET: RequestHandler = async ({ url }) => {
	requireDev('Send to Kling');
	if (url.searchParams.has('all')) {
		const open = loggedTasks().filter((t) => !fs.existsSync(clipFile(t.slug, t.id)));
		return json(await Promise.all(open.map((t) => checkTask(t.id, t.slug).then((r) => ({ ...t, ...r })).catch((e) => ({ ...t, status: 'unknown', message: String(e?.body?.message ?? e) })))));
	}
	const task = url.searchParams.get('task');
	const slug = url.searchParams.get('slug') ?? '';
	if (!task && /^[\w-]+$/.test(slug)) {
		const last = loggedTasks().filter((t) => t.slug === slug).at(-1);
		return json(last ? await checkTask(last.id, slug) : null);
	}
	if (!task || !/^[\w-]+$/.test(task) || !/^[\w-]+$/.test(slug)) error(400, 'task and slug are needed');
	return json(await checkTask(task, slug));
};
