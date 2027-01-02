/**
 * The guide's library: passages of text and the search that ranks them against a question.
 *
 * Nothing here knows which world it serves. `askSources.ts` fills the shelves; this file cuts
 * markdown into passages, folds English and Korean into search words, and ranks by BM25.
 */

import { foldRoman } from '$lib/romanFold';

/** One thing the guide can read: a wiki entry, a section of a note, a scene, a quoted record. */
export type Passage = {
	id: string;
	/** Which shelf it stands on (`SHELVES` in askSources). */
	shelf: string;
	title: string;
	/** What the model reads. */
	text: string;
	/** The same in Korean, when the source keeps both; read instead of `text` for a Korean answer. */
	textKo?: string;
	/** Words to find it by that are not printed: other names, the title in another language. */
	find?: string;
	/** Where a reader can open it on the site. */
	href?: string;
	/** Passages cut from one source share this, so one long note cannot fill the briefing. */
	parent?: string;
	/** Wiki entry this passage is about. */
	entry?: string;
	/** Episode this passage belongs to. */
	episode?: string;
	/** Of little use for a bare name (a melody, a date): it comes only when the question is about it. */
	quiet?: boolean;
};

export type Hit<T> = { item: T; score: number };

/* ——— Words ——— */

const STOP = new Set(
	`a an the and or but of in on at to for from with by about into as is are was were be been being do does did done has have had
	what who whom whose where when why how which that this these those it its he she they them his her their him i you your me my we our us
	can could would should will shall may might must not no yes if then than so just very really tell explain please describe show give
	there here also any some all more most much many between happen happened happens actually called named say said does
	누구 누구야 누구인가 누구인지 누군가 무엇 무엇인가 무슨 뭐 뭐야 뭔가 어떤 어떻게 어디 어디서 언제 왜 몇 얼마나 대해 대하여 대한 관해 설명 설명해 설명해줘 알려줘 알려 말해줘
	그리고 그런데 하지만 이것 그것 저것 일이 일은 있나 있었나 있는가 있었는가 인가 인가요 입니까 인지 실제로 정말 좀 요`
		.split(/\s+/)
		.filter(Boolean)
);

/** Particles and endings that hang off a Korean noun, longest first. */
const JOSA =
	/(으로부터|이라는|에게서|으로서|으로는|에서는|이라고|이었나|이었는가|인가요|입니까|에서|에게|께서|까지|부터|으로|처럼|보다|이란|라는|라고|하고|이나|인가|이다|였다|들은|들이|들을|들의|은|는|이|가|을|를|에|의|와|과|도|만|로|란|야|랑)$/;
/** The particles sure enough to leave a one-syllable noun behind (칼은 → 칼; but 가야 stays 가야). */
const SURE = new Set(['은', '는', '을', '를', '의', '에']);

const HANGUL = /[가-힣]/;
const HAN = /[\u3400-\u9fff]/;

function stemKo(word: string): string {
	const m = word.match(JOSA);
	if (!m) return word;
	const rest = word.slice(0, -m[0].length);
	if (rest.length >= 2) return rest;
	return rest.length === 1 && SURE.has(m[0]) ? rest : word;
}

/** Everyday verbs whose past tense a stem cannot reach. */
const PAST: Record<string, string> = {
	ate: 'eat', eaten: 'eat', wore: 'wear', worn: 'wear', fought: 'fight', held: 'hold', drew: 'draw', drawn: 'draw', sang: 'sing', sung: 'sing',
	wrote: 'write', written: 'write', rode: 'ride', ridden: 'ride', built: 'build', spoke: 'speak', spoken: 'speak', ended: 'end', ending: 'end',
	dying: 'die', died: 'die', dead: 'die', death: 'die', killed: 'kill', married: 'marry', marriage: 'marry', clothes: 'cloth', clothing: 'cloth', backwards: 'reverse', backward: 'reverse'
};

function stemEn(word: string): string {
	if (PAST[word]) return PAST[word];
	let w = word;
	if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
	if (w.length > 4 && /(ss|x|ch|sh)es$/.test(w)) w = w.slice(0, -2);
	else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) w = w.slice(0, -1);
	if (w.length > 6 && w.endsWith('ing')) w = w.slice(0, -3);
	else if (w.length > 5 && w.endsWith('ed')) w = w.slice(0, -2);
	return w;
}

export function foldText(s: string): string {
	return s.normalize('NFKC').toLowerCase().replace(/['’]s\b/g, '').replace(/['’‘`]/g, '');
}

const RUNS = /[a-z0-9]+|[가-힣]+|[\u3400-\u9fff]+/g;

/**
 * Text as search words. Latin words are stemmed and folded to one romanization; a Korean word
 * gives its noun and its syllable pairs, so 황산벌에서 finds 황산 and 황산벌; a hanja run gives pairs.
 */
export function words(text: string, keepStops = false): string[] {
	const out: string[] = [];
	for (const [run] of foldText(text).matchAll(RUNS)) {
		if (HANGUL.test(run)) {
			if (!keepStops && STOP.has(run)) continue;
			const noun = stemKo(run);
			if (!keepStops && STOP.has(noun)) continue;
			if (noun.length !== 2) out.push(noun);
			for (let i = 0; i + 2 <= noun.length; i++) out.push(noun.slice(i, i + 2));
		} else if (HAN.test(run)) {
			if (run.length === 1) out.push(run);
			for (let i = 0; i + 2 <= run.length; i++) out.push(run.slice(i, i + 2));
		} else {
			if (!keepStops && STOP.has(run)) continue;
			if (run.length < 2 && !/\d/.test(run)) continue;
			out.push(foldRoman(stemEn(run)));
		}
	}
	return out;
}

/* ——— Ranking ——— */

const K1 = 1.2;
const B = 0.6;
/** A word in the title or the hidden names counts as this many in the body. */
const TITLE = 4;

export type Weighted = ReadonlyMap<string, number>;

/** Search words with weights: the newest question counts in full, what came before it in part. */
export function weigh(parts: { text: string; weight: number }[]): Map<string, number> {
	const out = new Map<string, number>();
	for (const { text, weight } of parts)
		for (const w of words(text)) out.set(w, Math.max(out.get(w) ?? 0, weight));
	return out;
}

/** BM25 over anything that can be read as a title and a body. */
export class Shelf<T> {
	private readonly postings = new Map<string, number[]>();
	private readonly length: Float32Array;
	private readonly mean: number;

	constructor(
		readonly items: readonly T[],
		read: (item: T) => { title: string; body: string }
	) {
		this.length = new Float32Array(items.length);
		let total = 0;
		items.forEach((item, i) => {
			const { title, body } = read(item);
			const counts = new Map<string, number>();
			let n = 0;
			for (const w of words(body)) {
				counts.set(w, (counts.get(w) ?? 0) + 1);
				n++;
			}
			for (const w of new Set(words(title))) counts.set(w, (counts.get(w) ?? 0) + TITLE);
			this.length[i] = n;
			total += n;
			/* Postings are flat [item, count, item, count…] lists. */
			for (const [w, c] of counts) {
				const list = this.postings.get(w);
				if (list) list.push(i, c);
				else this.postings.set(w, [i, c]);
			}
		});
		this.mean = total / Math.max(1, items.length);
	}

	/** How telling a word is on this shelf: high for a name, near zero for a word on every page. */
	idf(word: string): number {
		const n = (this.postings.get(word)?.length ?? 0) / 2;
		return n ? Math.log(1 + (this.items.length - n + 0.5) / (n + 0.5)) : 0;
	}

	/** Every item that shares a word with the query, best first. `boost` lifts items known to matter. */
	search(query: Weighted, boost?: (item: T) => number): Hit<T>[] {
		const score = new Float64Array(this.items.length);
		const seen = new Float64Array(this.items.length);
		let whole = 0;
		for (const [word, weight] of query) {
			const list = this.postings.get(word);
			if (!list) continue;
			const idf = this.idf(word) * weight;
			whole += idf;
			for (let p = 0; p < list.length; p += 2) {
				const i = list[p];
				const tf = list[p + 1];
				score[i] += (idf * tf * (K1 + 1)) / (tf + K1 * (1 - B + (B * this.length[i]) / this.mean));
				seen[i] += idf;
			}
		}
		const hits: Hit<T>[] = [];
		this.items.forEach((item, i) => {
			const extra = boost?.(item) ?? 0;
			if (!score[i] && !extra) return;
			/* An item that answers the whole question beats one that repeats a single word of it. */
			hits.push({ item, score: score[i] * (0.4 + 0.6 * (seen[i] / (whole || 1))) + extra });
		});
		return hits.sort((a, b) => b.score - a.score);
	}
}

/**
 * The best hits within limits: no more than `each` from one parent, nothing far below the first,
 * and nothing under a share of `top`, the best score of the whole search. A weak passage costs
 * money and misleads.
 */
export function pick(hits: Hit<Passage>[], max: number, { each = 2, near = 0.5, top = 0 } = {}): Passage[] {
	const taken = new Map<string, number>();
	const out: Passage[] = [];
	const least = Math.max((hits[0]?.score ?? 0) * near, top * 0.24);
	for (const { item, score } of hits) {
		if (out.length >= max || score < least) break;
		const parent = item.parent ?? item.id;
		const n = taken.get(parent) ?? 0;
		if (n >= each) continue;
		taken.set(parent, n + 1);
		out.push(item);
	}
	return out;
}

/* ——— Names ——— */

/** One letter added, dropped, changed, or two swapped. */
function oneOff(a: string, b: string): boolean {
	if (Math.abs(a.length - b.length) > 1) return false;
	let i = 0;
	while (i < a.length && a[i] === b[i]) i++;
	const x = a.slice(i);
	const y = b.slice(i);
	return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

/**
 * Finds named entries in a question. English names match whole words; Korean ones match the front
 * of a word, since particles follow the noun (유신과 → 유신).
 */
export class Names {
	/** Name → who bears it, each with how strong the claim is (0 is the strongest). */
	private readonly byName = new Map<string, Map<string, number>>();
	private longest = 1;

	add(name: string, id: string, claim = 0) {
		const key = Names.key(name);
		if (key.length < 2) return;
		const ids = this.byName.get(key) ?? new Map<string, number>();
		this.byName.set(key, ids);
		ids.set(id, Math.min(claim, ids.get(id) ?? Infinity));
		this.longest = Math.max(this.longest, key.split(' ').length);
	}

	has(name: string): boolean {
		return this.byName.has(Names.key(name));
	}

	private static key(name: string): string {
		return [...foldText(name).matchAll(RUNS)].map(([r]) => (/[a-z]/.test(r) ? foldRoman(r) : r)).join(' ');
	}

	/** The name a reader meant: "onjos" for Onjo's, or a longer name with one slip in it. */
	private meant(run: string, telling: (word: string) => number): string | undefined {
		if (!/^[a-z]{5,}$/.test(run) || this.byName.has(run) || telling(run) > 0) return undefined;
		if (run.endsWith('s') && this.byName.has(run.slice(0, -1))) return run.slice(0, -1);
		/* Of two names as near, the one written more often is the one more likely meant. */
		return [...this.byName.keys()]
			.filter((k) => k.length >= 5 && k[0] === run[0] && /^[a-z]+$/.test(k) && telling(k) > 0 && oneOff(k, run))
			.sort((a, b) => telling(a) - telling(b))[0];
	}

	/** Entries named in the text, longest name first at each spot. `telling` is a word's weight on the shelves: one at zero may be a slip. */
	find(text: string, telling: (word: string) => number = () => 1): { id: string; name: string }[] {
		const runs = [...foldText(text).matchAll(RUNS)].map(([r]) => {
			const key = /[a-z]/.test(r) ? foldRoman(r) : r;
			return this.meant(key, telling) ?? key;
		});
		const out: { id: string; name: string }[] = [];
		const take = (key: string) => {
			const ids = [...(this.byName.get(key) ?? [])];
			const best = Math.min(...ids.map(([, claim]) => claim));
			for (const [id] of ids.filter(([, claim]) => claim === best).slice(0, 2)) if (!out.some((o) => o.id === id)) out.push({ id, name: key });
		};
		for (let i = 0; i < runs.length; ) {
			let used = 0;
			for (let n = Math.min(this.longest, runs.length - i); n > 0 && !used; n--) {
				const slice = runs.slice(i, i + n);
				const key = slice.join(' ');
				if (this.byName.has(key) && !(n === 1 && STOP.has(key))) {
					take(key);
					used = n;
				} else if (HANGUL.test(slice[n - 1])) {
					const head = slice.slice(0, -1);
					const last = slice[n - 1];
					for (let len = last.length - 1; len >= 2; len--) {
						const short = [...head, last.slice(0, len)].join(' ');
						if (!this.byName.has(short)) continue;
						take(short);
						used = n;
						break;
					}
				}
			}
			i += used || 1;
		}
		return out;
	}
}

/* ——— Markdown into passages ——— */

const MAX_PASSAGE = 1700;

/** A markdown file cut at its headings, long sections cut again between paragraphs. */
export function cutMarkdown(md: string): { heading: string; text: string }[] {
	const out: { heading: string; text: string }[] = [];
	const trail: string[] = [];
	let buf: string[] = [];
	const flush = () => {
		const text = buf.join('\n').replace(/\n{3,}/g, '\n\n').trim();
		buf = [];
		if (!text) return;
		const heading = trail.filter(Boolean).join(' › ');
		for (const part of cutLong(text)) out.push({ heading, text: part });
	};
	let fenced = false;
	for (const line of md.replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
		if (/^```/.test(line)) fenced = !fenced;
		const h = fenced ? null : line.match(/^(#{1,4})\s+(.+)$/);
		if (!h) {
			buf.push(line);
			continue;
		}
		flush();
		/* The file's own title is the passage's title already. */
		const depth = h[1].length;
		trail.length = Math.max(0, depth - 1);
		trail[depth - 1] = depth === 1 ? '' : h[2].trim();
	}
	flush();
	return out;
}

function cutLong(text: string): string[] {
	if (text.length <= MAX_PASSAGE) return [text];
	const out: string[] = [];
	let cur = '';
	/* A table's rows and a list's lines may be split; a sentence may not. */
	for (const part of text.split(/\n/)) {
		if (cur && cur.length + part.length + 1 > MAX_PASSAGE) {
			out.push(cur.trim());
			cur = '';
		}
		cur += `${part}\n`;
	}
	if (cur.trim()) out.push(cur.trim());
	return out;
}
