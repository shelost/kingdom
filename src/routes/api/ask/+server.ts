import { error } from '@sveltejs/kit';
import { FALL_THROUGH, providers, type Provider } from '$lib/server/llm';
import { rateLimiter } from '$lib/server/rateLimit';
import { fromAnotherSite } from '$lib/server/guard';
import { askFind, askLive, askSystem } from '$lib/server/askContext';
import { buildTrace } from '$lib/server/askTrace';
import type { RequestHandler } from './$types';
type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

/* The route is public and bills the server's key, so cap what one visitor can send and get back. */
const MAX_MESSAGES = 24;
const MAX_CHARS = 4000;
/** The whole conversation sent upstream; the oldest turns go first. */
const MAX_HISTORY_CHARS = 12_000;
/** An answer's length. Momal's longest (prose and a widget or two) run to about half this. */
const MAX_ANSWER_TOKENS = 1500;
/** The page address: enough for any real one, and no room for a prompt of its own. */
const MAX_PAGE_CHARS = 300;
/** What the local search reads of the question. */
const MAX_SEARCH_CHARS = 600;
const tooMany = rateLimiter(12);

const SSE = {
	'content-type': 'text/event-stream; charset=utf-8',
	'cache-control': 'no-cache, no-transform',
	connection: 'keep-alive'
};

const encoder = new TextEncoder();

/** One frame of Momal's stream: `{trace}`, `{text}` or `{error}`, then `[DONE]`. */
function frame(data: object | '[DONE]'): Uint8Array {
	return encoder.encode(`data: ${data === '[DONE]' ? data : JSON.stringify(data)}\n\n`);
}

/** First provider that accepts the request, falling through on auth / quota errors. */
async function openUpstream(
	list: Provider[],
	messages: ChatMessage[],
	signal: AbortSignal
): Promise<{ body: ReadableStream<Uint8Array> } | { error: string }> {
	const failures: string[] = [];
	for (const p of list) {
		const res = await fetch(p.url, {
			method: 'POST',
			headers: { authorization: `Bearer ${p.key}`, 'content-type': 'application/json' },
			signal,
			body: JSON.stringify({ model: p.model, messages, temperature: 0.2, stream: true, max_tokens: MAX_ANSWER_TOKENS })
		});
		if (res.ok && res.body) return { body: res.body };
		failures.push(`${p.name} ${res.status}`);
		if (!FALL_THROUGH.includes(res.status)) break;
	}
	return { error: `Ask failed. ${failures.join(' · ')}` };
}

/** OpenAI/OpenRouter SSE deltas → `{text}` frames on our stream. */
async function pumpOpenai(
	upstream: ReadableStream<Uint8Array>,
	controller: ReadableStreamDefaultController<Uint8Array>,
	signal: AbortSignal
) {
	const decoder = new TextDecoder();
	const reader = upstream.getReader();
	const abort = () => void reader.cancel();
	signal.addEventListener('abort', abort, { once: true });
	let buf = '';
	try {
		while (true) {
			const { value, done } = await reader.read();
			if (done) break;
			buf += decoder.decode(value, { stream: true });
			const frames = buf.split('\n\n');
			buf = frames.pop() ?? '';
			for (const raw of frames) {
				const line = raw.split('\n').find((row) => row.startsWith('data:'));
				const payload = line?.slice(5).trim();
				if (!payload || payload === '[DONE]') continue;
				try {
					const json = JSON.parse(payload) as { choices?: { delta?: { content?: string } }[] };
					const text = json.choices?.[0]?.delta?.content;
					if (typeof text === 'string' && text) controller.enqueue(frame({ text }));
				} catch {
					/* wait for a complete JSON frame */
				}
			}
		}
	} finally {
		signal.removeEventListener('abort', abort);
	}
}

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	if (fromAnotherSite(request)) error(403, 'Momal answers on this site only');
	/* A form posted from elsewhere can carry JSON as text/plain; our own page always says what it sends. */
	if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) error(415, 'Expected JSON');
	if (tooMany(getClientAddress())) error(429, 'Too many questions at once — give Momal a moment');
	const body = (await request.json().catch(() => null)) as {
		messages?: { role?: string; content?: string }[];
		page?: string;
		lang?: string;
	} | null;
	if (!body || typeof body !== 'object') error(400, 'Expected messages');
	const messages = (Array.isArray(body.messages) ? body.messages : []).filter(
		(m): m is { role: 'user' | 'assistant'; content: string } =>
			(m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && !!m.content.trim()
	);
	if (!messages.length) error(400, 'Expected messages');
	if (messages.length > MAX_MESSAGES) messages.splice(0, messages.length - MAX_MESSAGES);
	if (messages.some((m) => m.content.length > MAX_CHARS)) error(413, `Keep each message under ${MAX_CHARS} characters`);
	let total = messages.reduce((n, m) => n + m.content.length, 0);
	while (messages.length > 1 && total > MAX_HISTORY_CHARS) total -= messages.shift()!.content.length;

	const list = providers();
	if (!list.length) error(503, 'Set OPENAI_API_KEY or OPENROUTER_API_KEY');

	const where = typeof body.page === 'string' ? body.page.slice(0, MAX_PAGE_CHARS) : '';
	const lang = body.lang === 'ko' ? 'Korean' : 'English';
	const asked = messages
		.filter((m) => m.role === 'user')
		.slice(-3)
		.map((m) => m.content)
		.join('\n')
		.slice(-MAX_SEARCH_CHARS);
	const signal = request.signal;
	const t0 = Date.now();
	const found = askFind(asked, where);

	const stream = new ReadableStream<Uint8Array>({
		async start(controller) {
			const close = () => {
				try {
					controller.close();
				} catch {
					/* already closed */
				}
			};
			try {
				controller.enqueue(frame({ trace: buildTrace(found, null, Date.now() - t0) }));
				const live = await askLive(found);
				if (signal.aborted) return close();
				controller.enqueue(frame({ trace: buildTrace(found, live, Date.now() - t0) }));

				const upstream = await openUpstream(
					list,
					[{ role: 'system', content: askSystem(found, live, lang) }, ...messages],
					signal
				);
				if ('error' in upstream) controller.enqueue(frame({ error: upstream.error }));
				else await pumpOpenai(upstream.body, controller, signal);
				if (!signal.aborted) controller.enqueue(frame('[DONE]'));
			} catch (e) {
				if (!signal.aborted) controller.enqueue(frame({ error: e instanceof Error ? e.message : 'Ask failed' }));
			}
			close();
		}
	});
	return new Response(stream, { headers: SSE });
};
