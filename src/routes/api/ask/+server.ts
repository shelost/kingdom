import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { FALL_THROUGH, providers, type Provider } from '$lib/server/llm';
import { rateLimiter } from '$lib/server/rateLimit';
import { fromAnotherSite } from '$lib/server/guard';
import { LOOK_UP, askAgain, askFind, askLive, askSystem } from '$lib/server/askContext';
import { buildTrace, lookedFurther } from '$lib/server/askTrace';
import { GUIDE } from '$lib/guide';
import type { RequestHandler } from './$types';

type ToolCall = { id: string; type: 'function'; function: { name: string; arguments: string } };
type ChatMessage =
	| { role: 'system' | 'user'; content: string }
	| { role: 'assistant'; content: string | null; tool_calls?: ToolCall[] }
	| { role: 'tool'; tool_call_id: string; content: string };

/* The route is public and bills the server's key, so cap what one visitor can send and get back. */
const MAX_MESSAGES = 24;
const MAX_CHARS = 4000;
/** The whole conversation sent upstream; the oldest turns go first. */
const MAX_HISTORY_CHARS = 12_000;
/** An answer's length, with the little thinking before it. The longest answers run to about a quarter of this. */
const MAX_ANSWER_TOKENS = 3000;
/** Half the price of gpt-4.1, and it thinks before its first word. OPENROUTER_GUIDE_MODEL overrides it. */
const GUIDE_MODEL = 'openai/gpt-6.1-terra';
/** The page address: enough for any real one, and no room for a prompt of its own. */
const MAX_PAGE_CHARS = 300;
/** What the local search reads of the question. */
const MAX_SEARCH_CHARS = 600;
/** How many times the guide may search again before she has to answer. Each is one more paid call. */
const MAX_LOOKS = 2;
/** Outside records are a bonus: the answer does not wait longer than this for them. */
const LIVE_WAIT_MS = 4000;
const tooMany = rateLimiter(12);

const SSE = {
	'content-type': 'text/event-stream; charset=utf-8',
	'cache-control': 'no-cache, no-transform',
	connection: 'keep-alive'
};

const encoder = new TextEncoder();

/** One frame of the guide's stream: `{trace}`, `{text}` or `{error}`, then `[DONE]`. */
function frame(data: object | '[DONE]'): Uint8Array {
	return encoder.encode(`data: ${data === '[DONE]' ? data : JSON.stringify(data)}\n\n`);
}

type Opened = { body: ReadableStream<Uint8Array>; provider: Provider } | { error: string };

/** First provider that accepts the request, falling through on auth / quota errors. */
async function openUpstream(list: Provider[], messages: ChatMessage[], mayLook: boolean, signal: AbortSignal): Promise<Opened> {
	const failures: string[] = [];
	for (const p of list) {
		const res = await fetch(p.url, {
			method: 'POST',
			headers: { authorization: `Bearer ${p.key}`, 'content-type': 'application/json' },
			signal,
			body: JSON.stringify({
				model: p.model,
				messages,
				temperature: 0.2,
				stream: true,
				stream_options: { include_usage: true },
				max_tokens: MAX_ANSWER_TOKENS,
				/* OpenRouter's own fields: a little thought first, and what the answer cost. */
				...(p.name === 'OpenRouter' ? { reasoning: { effort: 'low' }, usage: { include: true } } : {}),
				tools: [LOOK_UP],
				tool_choice: mayLook ? 'auto' : 'none'
			})
		});
		if (res.ok && res.body) return { body: res.body, provider: p };
		failures.push(`${p.name} ${res.status}`);
		if (!FALL_THROUGH.includes(res.status)) break;
	}
	return { error: `Ask failed. ${failures.join(' · ')}` };
}

type Usage = { cost?: number; prompt_tokens?: number; completion_tokens?: number; prompt_tokens_details?: { cached_tokens?: number } };
type Delta = { content?: string | null; tool_calls?: { index: number; id?: string; function?: { name?: string; arguments?: string } }[] };

/** OpenAI/OpenRouter SSE deltas → `{text}` frames on our stream. Returns the searches the model asked for. */
async function pumpOpenai(
	upstream: ReadableStream<Uint8Array>,
	controller: ReadableStreamDefaultController<Uint8Array>,
	signal: AbortSignal
): Promise<{ calls: ToolCall[]; said: string; usage?: Usage }> {
	const decoder = new TextDecoder();
	const reader = upstream.getReader();
	const abort = () => void reader.cancel();
	signal.addEventListener('abort', abort, { once: true });
	const calls: ToolCall[] = [];
	let said = '';
	let usage: Usage | undefined;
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
					const json = JSON.parse(payload) as { choices?: { delta?: Delta }[]; usage?: Usage | null };
					if (json.usage) usage = json.usage;
					const delta = json.choices?.[0]?.delta;
					if (typeof delta?.content === 'string' && delta.content) {
						said += delta.content;
						controller.enqueue(frame({ text: delta.content }));
					}
					for (const c of delta?.tool_calls ?? []) {
						const call = (calls[c.index] ??= { id: '', type: 'function', function: { name: '', arguments: '' } });
						if (c.id) call.id = c.id;
						if (c.function?.name) call.function.name = c.function.name;
						call.function.arguments += c.function?.arguments ?? '';
					}
				} catch {
					/* wait for a complete JSON frame */
				}
			}
		}
	} finally {
		signal.removeEventListener('abort', abort);
	}
	return { calls: calls.filter((c) => c?.id), said, usage };
}

/** The searches in one call's arguments; anything malformed is no search. */
function queriesOf(call: ToolCall): string[] {
	try {
		const { queries } = JSON.parse(call.function.arguments) as { queries?: unknown };
		return (Array.isArray(queries) ? queries : [])
			.filter((q): q is string => typeof q === 'string' && !!q.trim())
			.slice(0, 3)
			.map((q) => q.slice(0, 200));
	} catch {
		return [];
	}
}

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	if (fromAnotherSite(request)) error(403, `${GUIDE.name.en} answers on this site only`);
	/* A form posted from elsewhere can carry JSON as text/plain; our own page always says what it sends. */
	if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) error(415, 'Expected JSON');
	if (tooMany(getClientAddress())) error(429, `Too many questions at once. Give ${GUIDE.name.en} a moment.`);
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

	const list = providers({ openrouter: env.OPENROUTER_GUIDE_MODEL?.trim() || GUIDE_MODEL });
	if (!list.length) {
		console.error('The guide has no key: set OPENAI_API_KEY or OPENROUTER_API_KEY');
		error(503, body.lang === 'ko' ? `${GUIDE.name.ko}는 아직 대답할 수 없어요.` : `${GUIDE.name.en} can't answer yet.`);
	}

	const where = typeof body.page === 'string' ? body.page.slice(0, MAX_PAGE_CHARS) : '';
	const lang = body.lang === 'ko' ? 'Korean' : 'English';
	const questions = messages.filter((m) => m.role === 'user').map((m) => m.content);
	const latest = (questions.pop() ?? '').slice(0, MAX_SEARCH_CHARS);
	const earlier = questions.slice(-2).join('\n').slice(-MAX_SEARCH_CHARS);
	const signal = request.signal;
	const t0 = Date.now();
	const found = askFind(latest, earlier, where);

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
				let trace = buildTrace(found, [], Date.now() - t0, lang === 'Korean');
				controller.enqueue(frame({ trace }));
				const live = await Promise.race([askLive(found), new Promise<[]>((r) => setTimeout(() => r([]), LIVE_WAIT_MS))]);
				if (signal.aborted) return close();
				if (live.length) controller.enqueue(frame({ trace: (trace = buildTrace(found, live, Date.now() - t0, lang === 'Korean')) }));

				const talk: ChatMessage[] = [{ role: 'system', content: askSystem(found, live, lang) }, ...messages];
				const seen = new Set([...found.entries, ...found.notes, ...found.scenes, ...found.records].map((p) => p.id));
				let use = list;
				for (let looks = 0; looks <= MAX_LOOKS; looks++) {
					const upstream = await openUpstream(use, talk, looks < MAX_LOOKS, signal);
					if ('error' in upstream) {
						controller.enqueue(frame({ error: upstream.error }));
						break;
					}
					use = [upstream.provider, ...list.filter((p) => p !== upstream.provider)];
					const { calls, said, usage } = await pumpOpenai(upstream.body, controller, signal);
					/* Counts only, never the question: what an answer costs. */
					console.info(
						JSON.stringify({
							ask: upstream.provider.model,
							look: looks,
							in: usage?.prompt_tokens,
							cached: usage?.prompt_tokens_details?.cached_tokens,
							out: usage?.completion_tokens,
							cost: usage?.cost,
							ms: Date.now() - t0
						})
					);
					if (!calls.length || signal.aborted) break;
					talk.push({ role: 'assistant', content: said || null, tool_calls: calls });
					for (const call of calls) {
						const queries = queriesOf(call);
						const more = askAgain(queries, seen, lang, found.named);
						talk.push({ role: 'tool', tool_call_id: call.id, content: more.text });
						trace = lookedFurther(trace, queries, more.passages, lang === 'Korean');
					}
					controller.enqueue(frame({ trace }));
				}
				if (!signal.aborted) controller.enqueue(frame('[DONE]'));
			} catch (e) {
				if (!signal.aborted) controller.enqueue(frame({ error: e instanceof Error ? e.message : 'Ask failed' }));
			}
			close();
		}
	});
	return new Response(stream, { headers: SSE });
};
