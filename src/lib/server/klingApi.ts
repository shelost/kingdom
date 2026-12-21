import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { env } from '$env/dynamic/private';
import { error } from '@sveltejs/kit';

/**
 * Kling's own API, for the Kling packet's "Send to Kling" (dev only). Every task spends Kling
 * credits, so the page asks before each send. The key is the server's `KLING_API_KEY`
 * (`.env.local`), sent as a Bearer token; it never reaches the page.
 *
 * Image to video on Kling 4.5 Preview (docs read 2026-12-20, kling.ai/document-api):
 *   POST {base}/image-to-video/kling-4.5-preview
 *     { contents: [{type:'prompt',text}, {type:'first_frame',url}, {type:'last_frame',url}?],
 *       settings: { duration: 3–45, resolution: '480p' (Draft Mode) | '1080p' }, options: { watermark_info: { enabled: false } } }
 *   GET  {base}/tasks?task_ids=<id>  → data[0].status (submitted, processing, succeeded, failed),
 *     .message (why it failed), .outputs[0].url (the video; Kling clears it after 30 days)
 * Only the start and end frames go to Kling; the character and place boards stay for upload by hand.
 */
const BASE = () => (env.KLING_API_BASE?.trim() || 'https://api-singapore.klingai.com').replace(/\/$/, '');
const MODEL = () => env.KLING_MODEL?.trim() || 'kling-4.5-preview';

function key(): string {
	const k = env.KLING_API_KEY?.trim();
	if (!k) error(503, 'No Kling key on this server. Put KLING_API_KEY=… in .env.local and restart the dev server.');
	return k;
}

async function call(pathname: string, init?: RequestInit): Promise<any> {
	const res = await fetch(`${BASE()}${pathname}`, {
		...init,
		headers: { 'content-type': 'application/json', authorization: `Bearer ${key()}`, ...(init?.headers ?? {}) }
	});
	const body = await res.json().catch(() => null);
	if (!res.ok || (body && body.code !== 0)) error(res.ok ? 502 : res.status, `Kling: ${body?.message ?? res.statusText}`);
	return body.data;
}

export type KlingTask = { id: string; status: 'submitted' | 'processing' | 'succeeded' | 'failed'; message?: string; url?: string; file?: string };

export async function sendTask(o: { first: string; last?: string; prompt: string; seconds: number; resolution: '480p' | '1080p' }): Promise<KlingTask> {
	const contents: object[] = [
		{ type: 'prompt', text: o.prompt },
		{ type: 'first_frame', url: o.first }
	];
	if (o.last) contents.push({ type: 'last_frame', url: o.last });
	const data = await call(`/image-to-video/${MODEL()}`, {
		method: 'POST',
		body: JSON.stringify({ contents, settings: { duration: o.seconds, resolution: o.resolution }, options: { watermark_info: { enabled: false } } })
	});
	return { id: String(data.id), status: data.status };
}

/** Where a finished clip is kept: beside the packet, since Kling's own link lasts 30 days. */
export const clipFile = (slug: string, id: string) => path.join(os.homedir(), 'Downloads', 'kling-packets', slug, `kling-${id}.mp4`);

/**
 * Every task sent is written down here at once, so a clip is never lost when the panel is closed
 * before Kling finishes: Kling's API has no list of past tasks (a task is found only by its id),
 * and API tasks never show in the Kling website's library.
 */
export const TASK_LOG = path.join(os.homedir(), 'Downloads', 'kling-packets', 'tasks.jsonl');

export type LoggedTask = { id: string; slug: string; start: string; end?: string; seconds: number; resolution: string; sent: string };

export function logTask(t: LoggedTask) {
	fs.mkdirSync(path.dirname(TASK_LOG), { recursive: true });
	fs.appendFileSync(TASK_LOG, JSON.stringify(t) + '\n');
}

export function loggedTasks(): LoggedTask[] {
	if (!fs.existsSync(TASK_LOG)) return [];
	return fs
		.readFileSync(TASK_LOG, 'utf8')
		.split('\n')
		.filter(Boolean)
		.flatMap((l) => {
			try {
				return [JSON.parse(l) as LoggedTask];
			} catch {
				return [];
			}
		});
}

export async function checkTask(id: string, slug: string): Promise<KlingTask> {
	const data = await call(`/tasks?task_ids=${encodeURIComponent(id)}`);
	const t = Array.isArray(data) ? data[0] : data;
	if (!t) error(404, `Kling has no task ${id}`);
	const out: KlingTask = { id, status: t.status, message: t.message || undefined, url: t.outputs?.[0]?.url };
	if (out.status === 'succeeded' && out.url) {
		const file = clipFile(slug, id);
		if (!fs.existsSync(file)) {
			const res = await fetch(out.url);
			if (res.ok) {
				fs.mkdirSync(path.dirname(file), { recursive: true });
				fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
			}
		}
		if (fs.existsSync(file)) out.file = file;
	}
	return out;
}
