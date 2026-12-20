import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireDev } from '$lib/server/jsonStore';
import type { KlingBeat, KlingRatio } from '$lib/kling';

/**
 * Kling packets for the concept wall's Animate button (`/images?tab=concept`).
 * POST { ids, seconds?, ratio? } builds a packet; add { save: true, prompt, keep } to write it to
 * ~/Downloads/kling-packets/. Dev only: it reads the wiki notes from disk. Sending to Kling is api/kling/send.
 */
const RATIOS: KlingRatio[] = ['16:9', '9:16', '1:1'];

export const POST: RequestHandler = async ({ request }) => {
	requireDev('Kling packets');
	// Loaded only here: the packet reads the visual canon from disk when it loads, which a build's
	// route analysis cannot do (it broke every production build from 087925f4 to 0cabc1a9).
	const { buildPacket, savePacket } = await import('$lib/server/klingPacket');
	const body = (await request.json()) as { ids?: unknown; seconds?: unknown; ratio?: unknown; save?: unknown; prompt?: unknown; keep?: unknown; storyboard?: unknown };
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
	// The storyboard as edited on the page: only the text of each panel may change.
	const edits = Array.isArray(body.storyboard) ? (body.storyboard as unknown[]) : [];
	const board: KlingBeat[] = packet.storyboard.map((b, i) => {
		const t = (edits[i] as { text?: unknown } | undefined)?.text;
		return typeof t === 'string' && t.trim() ? { ...b, text: t.trim().slice(0, 300) } : b;
	});
	const saved = await savePacket(packet, prompt, keep, board);
	return json({ ...packet, saved });
};
