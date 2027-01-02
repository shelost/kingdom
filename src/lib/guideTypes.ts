/**
 * The guide's answer format, shared by the server (`/api/ask` trace, `/api/guide/refs`)
 * and the client widgets. The model writes markdown with fenced ```widget blocks of
 * JSON; `parseGuide` splits a (possibly still streaming) answer into prose and widgets.
 */

/** Which layer a fact belongs to: the historical record, this chronicle's invention, or both. */
export type GuideLayer = 'record' | 'chronicle' | 'both';

export type GuidePersonRef = {
	id: string;
	name: string;
	korean?: string;
	hanja?: string;
	kingdom: string;
	kingdomKo?: string;
	color: string;
	avatar?: string | null;
	life?: string;
	title?: string;
	tagline?: string;
	/** Birth or death year is the chronicle's, not the record's. */
	invented?: boolean;
};

export type GuideEpisodeRef = {
	id: string;
	queryId: string;
	title: string;
	subtitle?: string;
	year: string;
	logline?: { en: string; ko: string };
	cover?: string;
};

export type GuideStill = { id: string; src: string; alt: string; episode: string; episodeTitle: string };

/** One page she read. `url` is an address on this site, or an outside one. */
export type GuideSource = { label: string; url?: string; layer: GuideLayer };

/** What she is doing now, one line at a time while the reader waits. */
export type GuideStep = { en: string; ko: string };

/** How two people are related on our wiki's family tree. Lines run from the common ancestor down. */
export type GuideKin = {
	a: string;
	b: string;
	chon: number | null;
	en: string;
	ko: string;
	married?: boolean;
	ancestor?: string;
	toA?: string[];
	toB?: string[];
};

/** One person's immediate family on our wiki's tree. */
export type GuideFamily = {
	person: string;
	parents: string[];
	spouses: string[];
	siblings: string[];
	children: string[];
};

export type GuideRefs = {
	people: Record<string, GuidePersonRef>;
	episodes: Record<string, GuideEpisodeRef>;
	stills: Record<string, GuideStill[]>;
	/** Keyed by `kinKey(a, b)`. */
	kin: Record<string, GuideKin>;
	family: Record<string, GuideFamily>;
};

export function kinKey(a: string, b: string): string {
	return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export type GuideTrace = GuideRefs & {
	/** Server time spent gathering the briefing. */
	ms: number;
	steps: GuideStep[];
	sources: GuideSource[];
};

export type GuideWidget =
	| {
			type: 'split';
			topic?: string;
			record?: string[];
			chronicle?: string[];
			recordSources?: string[];
			episodes?: string[];
			verdict?: string;
	  }
	| { type: 'people'; ids: string[]; note?: string }
	| { type: 'relation'; a: string; b: string; label: string; layer?: GuideLayer }
	| { type: 'timeline'; title?: string; events: { year: number; label: string; layer?: GuideLayer }[] }
	| { type: 'quote'; source: string; hanja?: string; ko?: string; en?: string }
	| { type: 'episodes'; ids: string[] }
	| { type: 'gallery'; person: string }
	/** A widget from the book itself (diagram, record, term, map, card…), by its `storyWidgetId`. */
	| { type: 'story'; id: string; note?: string }
	| { type: 'kin'; a: string; b: string }
	| { type: 'family'; person: string };

export type GuideSegment =
	| { kind: 'text'; text: string }
	| { kind: 'widget'; widget: GuideWidget }
	/** A widget block that has started streaming but has not closed yet. */
	| { kind: 'pending'; type?: string };

const FENCE = /```widget[^\n]*\n([\s\S]*?)(?:```|$)/g;

function asStrings(v: unknown, max = 12): string[] {
	return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()).slice(0, max) : [];
}

/** Episode ids as the model may write them (`?ep=gi`, `ep=gi`, `gi`) → `gi`. */
function asEpisodes(v: unknown, max: number): string[] {
	return asStrings(v, max).map((s) => s.trim().replace(/^\??ep=/, ''));
}

/** A lone "Follow-up questions:" line the model sometimes writes above the followups block. */
const FOLLOW_HEAD = /^\s*(\*\*)?\s*(follow[- ]?up( questions)?|next questions|이어서 물어보기|다음 질문)\s*:?\s*(\*\*)?\s*:?\s*$/i;

function asLayer(v: unknown): GuideLayer | undefined {
	return v === 'record' || v === 'chronicle' || v === 'both' ? v : undefined;
}

/** Validate one widget object; anything malformed is dropped rather than half-drawn. */
function toWidget(raw: unknown): GuideWidget | 'followups' | null {
	if (!raw || typeof raw !== 'object') return null;
	const o = raw as Record<string, unknown>;
	switch (o.type) {
		case 'followups':
			return 'followups';
		case 'split':
			return {
				type: 'split',
				topic: typeof o.topic === 'string' ? o.topic : undefined,
				record: asStrings(o.record),
				chronicle: asStrings(o.chronicle),
				recordSources: asStrings(o.recordSources, 6),
				episodes: asEpisodes(o.episodes, 4),
				verdict: typeof o.verdict === 'string' ? o.verdict : undefined
			};
		case 'people': {
			const ids = asStrings(o.ids, 4);
			return ids.length ? { type: 'people', ids, note: typeof o.note === 'string' ? o.note : undefined } : null;
		}
		case 'relation':
			return typeof o.a === 'string' && typeof o.b === 'string'
				? { type: 'relation', a: o.a, b: o.b, label: typeof o.label === 'string' ? o.label : '', layer: asLayer(o.layer) }
				: null;
		case 'timeline': {
			const events = (Array.isArray(o.events) ? o.events : [])
				.map((e) => e as Record<string, unknown>)
				.filter((e) => typeof e?.year === 'number' && typeof e.label === 'string')
				.map((e) => ({ year: e.year as number, label: e.label as string, layer: asLayer(e.layer) }))
				.slice(0, 10);
			return events.length
				? { type: 'timeline', title: typeof o.title === 'string' ? o.title : undefined, events }
				: null;
		}
		case 'quote':
			return typeof o.source === 'string' && (o.hanja || o.ko || o.en)
				? {
						type: 'quote',
						source: o.source,
						hanja: typeof o.hanja === 'string' ? o.hanja : undefined,
						ko: typeof o.ko === 'string' ? o.ko : undefined,
						en: typeof o.en === 'string' ? o.en : undefined
					}
				: null;
		case 'episodes': {
			const ids = asEpisodes(o.ids, 4);
			return ids.length ? { type: 'episodes', ids } : null;
		}
		case 'gallery':
			return typeof o.person === 'string' ? { type: 'gallery', person: o.person } : null;
		case 'family':
			return typeof o.person === 'string' ? { type: 'family', person: o.person } : null;
		case 'kin':
			return typeof o.a === 'string' && typeof o.b === 'string' && o.a !== o.b
				? { type: 'kin', a: o.a, b: o.b }
				: null;
		case 'story':
			return typeof o.id === 'string'
				? { type: 'story', id: o.id, note: typeof o.note === 'string' ? o.note : undefined }
				: null;
		default:
			return null;
	}
}

/** Where a card starts when the model left off the fence, or used another: with the fence or the word "widget" before it. */
const BARE =
	/(?:```[ \t]*\w*[ \t]*\n?\s*|(?<![\w`])widget[ \t]*\n\s*)?\{\s*"type"\s*:\s*"(split|people|relation|timeline|quote|episodes|gallery|family|kin|story|followups)"/g;

/** The last characters of a streaming answer that may turn out to be a card: a fence, or `{"type":"…`. */
const OPENING = /(?:```\w*\s*)?\{\s*(?:"(?:t(?:y(?:p(?:e(?:"(?:\s*:?\s*|\s*:\s*"\w*))?)?)?)?)?)?$|```\w*\s*$/;

/** The index just past the object that opens at `from`, or -1 while it is unfinished. */
function objectEnd(s: string, from: number): number {
	let depth = 0;
	let quoted = false;
	for (let i = from; i < s.length; i++) {
		const c = s[i];
		if (quoted) {
			if (c === '\\') i++;
			else if (c === '"') quoted = false;
		} else if (c === '"') quoted = true;
		else if (c === '{' || c === '[') depth++;
		else if ((c === '}' || c === ']') && --depth === 0) return i + 1;
	}
	return -1;
}

/**
 * Follow-ups the model wrote as plain lines: a last paragraph of two to four lines, every one a
 * question. While the answer streams the last line may still be on its way.
 */
function trailingQuestions(text: string, live: boolean): { prose: string; asked: string[] } {
	const at = text.trimEnd().lastIndexOf('\n\n');
	const lines = text
		.slice(at + 1)
		.split('\n')
		.map((l) => l.replace(/^\s*(?:[-*•]|\d[.)])\s+/, '').trim())
		.filter(Boolean);
	const whole = live ? lines.slice(0, -1) : lines;
	const all = lines.length >= 2 && lines.length <= 4 && whole.every((l) => /[?？]$/.test(l) && l.length <= 140);
	return all ? { prose: text.slice(0, Math.max(0, at)), asked: lines } : { prose: text, asked: [] };
}

/** Split an answer into prose and widgets, and pull out its follow-up questions. */
export function parseGuide(content: string, live = false): { segments: GuideSegment[]; followups: string[] } {
	const segments: GuideSegment[] = [];
	let followups: string[] = [];
	const pushProse = (text: string) => {
		const kept = text
			.split('\n')
			.filter((line) => !FOLLOW_HEAD.test(line))
			.join('\n');
		if (kept.trim()) segments.push({ kind: 'text', text: kept });
	};
	const pushCard = (json: string) => {
		try {
			const raw = JSON.parse(json) as Record<string, unknown>;
			const w = toWidget(raw);
			if (w === 'followups') followups = asStrings(raw.items, 4);
			else if (w) segments.push({ kind: 'widget', widget: w });
		} catch {
			/* malformed block: drop it */
		}
	};
	const pushPending = (type?: string) => {
		if (live && type !== 'followups') segments.push({ kind: 'pending', type });
	};
	/** Prose that may still hold cards the model wrote straight into it. */
	const pushText = (text: string, atEnd: boolean) => {
		let from = 0;
		for (const m of text.matchAll(BARE)) {
			if (m.index < from) continue;
			pushProse(text.slice(from, m.index));
			const open = m.index + m[0].indexOf('{');
			const end = objectEnd(text, open);
			if (end < 0) return pushPending(m[1]);
			pushCard(text.slice(open, end));
			from = end + (m[0].startsWith('```') ? (text.slice(end).match(/^\s*```/)?.[0].length ?? 0) : 0);
		}
		const rest = text.slice(from);
		const partial = live && atEnd ? rest.match(OPENING) : null;
		if (!partial) return pushProse(rest);
		pushProse(rest.slice(0, partial.index));
		pushPending();
	};
	let last = 0;
	for (const m of content.matchAll(FENCE)) {
		pushText(content.slice(last, m.index), false);
		last = m.index + m[0].length;
		if (m[0].endsWith('```')) pushCard(m[1].trim());
		else pushPending(m[1].match(/"type"\s*:\s*"(\w+)"/)?.[1]);
	}
	pushText(content.slice(last), true);
	const end = segments.at(-1);
	if (!followups.length && end?.kind === 'text') {
		const { prose, asked } = trailingQuestions(end.text, live);
		if (asked.length) {
			followups = asked;
			if (prose.trim()) segments[segments.length - 1] = { kind: 'text', text: prose };
			else segments.pop();
		}
	}
	return { segments, followups };
}

/** The answer as plain text for copying: prose kept, widget JSON dropped. */
export function guidePlain(content: string): string {
	return parseGuide(content)
		.segments.flatMap((s) => (s.kind === 'text' ? [s.text.trim()] : []))
		.join('\n\n')
		.replace(/\n{3,}/g, '\n\n');
}
