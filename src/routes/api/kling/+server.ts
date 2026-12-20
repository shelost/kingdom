import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireDev } from '$lib/server/jsonStore';
import { buildPacket, savePacket, type KlingRatio } from '$lib/server/klingPacket';

/**
 * Kling packets for the concept wall's Animate button (`/images?tab=concept`).
 * POST { ids, seconds?, ratio? } builds a packet; add { save: true, prompt, keep } to write it to
 * ~/Downloads/kling-packets/. Dev only: it reads the wiki notes from disk. Sending to Kling is api/kling/send.
 */
const RATIOS: KlingRatio[] = ['16:9', '9:16', '1:1'];

export const POST: RequestHandler = async ({ request }) => {
	requireDev('Kling packets');
	const body = (await request.json()) as { ids?: unknown; seconds?: unknown; ratio?: unknown; save?: unknown; prompt?: unknown; keep?: unknown };
	const ids = Array.isArray(body.ids) ? body.ids.filter((x): x is string => typeof x === 'string') : [];
	if (!ids.length || ids.length > 2) error(400, 'Pick one start frame, or a start and an end frame');
	const seconds = typeof body.seconds === 'number' && [5, 10, 15, 30].includes(body.seconds) ? body.seconds : undefined;
	const ratio = RATIOS.includes(body.ratio as KlingRatio) ? (body.ratio as KlingRatio) : undefined;
	let packet;
	try {
		packet = buildPacket(ids, { seconds, ratio });
	} catch (e) {
		error(404, (e as Error).message);
	}
	if (!body.save) return json(packet);
	const prompt = typeof body.prompt === 'string' && body.prompt.trim() ? body.prompt : packet.prompt;
	const keep = Array.isArray(body.keep) ? body.keep.filter((x): x is string => typeof x === 'string') : packet.refs.map((r) => r.src);
	const saved = await savePacket(packet, prompt, keep);
	return json({ ...packet, saved });
};
