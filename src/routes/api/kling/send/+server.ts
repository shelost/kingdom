import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireDev } from '$lib/server/jsonStore';
import { CONCEPT_ART, CONCEPT_BUCKET } from '$lib/concept';
import { checkTask, sendTask } from '$lib/server/klingApi';

/**
 * Send to Kling, from the Kling packet (dev only; it spends Kling credits).
 * POST { ids (start, end?), prompt, seconds 3–45, resolution '480p' | '1080p' } → the new task.
 * GET ?task=<id>&slug=<packet slug> → its status; once done the clip is saved beside the packet.
 */
const byId = new Map(CONCEPT_ART.map((a) => [a.id, a]));

export const POST: RequestHandler = async ({ request }) => {
	requireDev('Send to Kling');
	const b = (await request.json()) as { ids?: unknown; prompt?: unknown; seconds?: unknown; resolution?: unknown };
	const ids = Array.isArray(b.ids) ? b.ids.filter((x): x is string => typeof x === 'string') : [];
	if (!ids.length || ids.length > 2) error(400, 'Pick one start frame, or a start and an end frame');
	const frames = ids.map((id) => byId.get(id));
	if (frames.some((a) => !a?.file)) error(400, 'Every frame must be a concept picture saved in the bucket');
	const prompt = typeof b.prompt === 'string' ? b.prompt.trim() : '';
	if (!prompt) error(400, 'The prompt is empty');
	const seconds = typeof b.seconds === 'number' && Number.isInteger(b.seconds) && b.seconds >= 3 && b.seconds <= 45 ? b.seconds : 10;
	const resolution = b.resolution === '1080p' ? '1080p' : '480p';
	const [first, last] = frames.map((a) => `${CONCEPT_BUCKET}/${a!.file}`);
	return json(await sendTask({ first, last, prompt, seconds, resolution }));
};

export const GET: RequestHandler = async ({ url }) => {
	requireDev('Send to Kling');
	const task = url.searchParams.get('task');
	const slug = url.searchParams.get('slug') ?? '';
	if (!task || !/^[\w-]+$/.test(task) || !/^[\w-]+$/.test(slug)) error(400, 'task and slug are needed');
	return json(await checkTask(task, slug));
};
