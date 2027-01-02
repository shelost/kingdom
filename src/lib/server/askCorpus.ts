/**
 * The guide's search: one question against every shelf in `askSources.ts`, ranked together.
 * Live outside records (Wikipedia, Namu, the Samguk databases) sit in askRecords.ts.
 */

import { byId } from '$lib/people';
import { Names, Shelf, foldText, pick, weigh, words, type Hit, type Passage, type Weighted } from '$lib/server/askLibrary';
import { entryNameList, readSources, type Episode } from '$lib/server/askSources';

type Library = {
	names: Names;
	/** What each entry is called in every language, to carry a question across them. */
	called: Map<string, string>;
	shelf: Shelf<Passage>;
	episodes: Episode[];
	episodeShelf: Shelf<Episode>;
	byQuery: Map<string, Episode>;
};

const fold = (s: string) => foldText(s).replace(/\s+/g, ' ').trim();

/** Names that are also plain English words: beside another name they count only when written as a name. */
const PLAIN = new Set('ansi bra cham chun clay furs gap gaps go god gold gut hemp iron ji jian lamp lord oi polo rome seed sky sou tang wa won'.split(' '));
const asName = (name: string, text: string) => new RegExp(`\\S\\s+["“‘']?${name[0].toUpperCase()}${name.slice(1)}\\b`).test(text);

function build(workshop?: boolean): Library {
	const { passages, episodes } = readSources(workshop);
	const names = new Names();
	const called = new Map<string, string>();
	const given = new Map<string, Set<string>>();
	for (const { id, names: list, korean, name, claim } of entryNameList()) {
		for (const n of list) names.add(n, id, claim + (n === name || n === korean ? 0 : 1));
		called.set(id, [name, korean ?? ''].join(' '));
		/* 김유신 is asked about as 유신. */
		if (korean && /^[가-힣]{3}$/.test(korean) && byId.get(id)?.entity === undefined) {
			const short = korean.slice(1);
			given.set(short, (given.get(short) ?? new Set()).add(id));
		}
	}
	for (const [short, ids] of given) if (ids.size === 1 && !names.has(short)) names.add(short, [...ids][0]);

	const byQuery = new Map<string, Episode>();
	for (const e of episodes)
		for (const key of [e.queryId, e.id, fold(e.title), e.subtitle && fold(e.subtitle)]) if (key && !byQuery.has(key)) byQuery.set(key, e);

	return {
		names,
		called,
		shelf: new Shelf(passages, (p) => ({ title: `${p.title} ${p.find ?? ''}`, body: `${p.text} ${p.textKo ?? ''}` })),
		episodes,
		episodeShelf: new Shelf(episodes, (e) => ({ title: e.find, body: e.card })),
		byQuery
	};
}

let library: Library | null = null;

function corpus(): Library {
	library ??= build();
	return library;
}

/** Read the shelves again, with or without the workshop (tests, and checking what a reader gets). */
export function openLibrary(workshop: boolean): void {
	library = build(workshop);
}

/** An episode by its `?ep=` value, its entry id, or its title. */
export function findEpisode(id: string): Episode | undefined {
	const { byQuery } = corpus();
	return byQuery.get(id) ?? byQuery.get(fold(id));
}

/** The table of contents: every episode in reading order, under its arc. */
export function storyContents(): string {
	const arcs = new Map<string, string[]>();
	for (const e of corpus().episodes) arcs.set(e.arc, [...(arcs.get(e.arc) ?? []), `${e.title} (${e.year})`]);
	return [...arcs].map(([arc, list]) => `- ${arc}: ${list.join(', ')}`).join('\n');
}

export type Focus = { personId?: string; episode?: Episode; path: string };

export function pageFocus(page: string): Focus {
	let path = '';
	try {
		const u = new URL(page, 'http://local.invalid');
		const id = u.searchParams.get('id');
		const ep = u.searchParams.get('ep');
		/* The path goes into the model's prompt. Only the two parameters we read go with it, so a
		   crafted link cannot carry instructions in its query. */
		const kept = new URLSearchParams();
		if (ep) kept.set('ep', ep.slice(0, 80));
		if (id) kept.set('id', id.slice(0, 80));
		path = `${u.pathname.slice(0, 120)}${kept.size ? `?${kept}` : ''}`;
		return { personId: id && byId.has(id) ? id : undefined, episode: ep ? findEpisode(ep) : undefined, path };
	} catch {
		return { path };
	}
}

/** Pronouns and pointers: the question leans on the page or on what was asked before. */
const LEANS = /\b(he|she|him|her|his|hers|they|them|their|it|its|this|that|these|those|here|both)\b|이 (인물|사람|장면|에피소드|이야기|페이지)|그는|그녀|그의|그가|여기|이거|이건|둘/i;

export type AskQuery = {
	words: Weighted;
	/** The same without the names: what is being asked about them. */
	rest: Weighted;
	/** Entries the question names, first named first. */
	named: string[];
};

/** The question as search words, with the names in it said in both languages. */
export function readQuestion(latest: string, earlier = ''): AskQuery {
	const { names, called, shelf } = corpus();
	const telling = (w: string) => shelf.idf(w);
	const leans = LEANS.test(latest) || words(latest).length < 2;
	const found = names.find(latest, telling);
	const before = leans ? names.find(earlier, telling).filter((b) => !found.some((f) => f.id === b.id)) : [];
	const spread = [...found, ...before].slice(0, 6).map((f) => called.get(f.id) ?? '').join(' ');
	const query = weigh([
		{ text: leans ? earlier : '', weight: 0.3 },
		{ text: spread, weight: 0.6 },
		{ text: latest, weight: 1 }
	]);
	const nameWords = new Set(words(`${spread} ${found.map((f) => f.name).join(' ')}`, true));
	const rest = new Map([...query].filter(([w]) => !nameWords.has(w)));
	const all = [...found, ...before];
	const named = all.filter((f) => !PLAIN.has(f.name.replace(/^the /, '')) || words(latest).length < 2 || asName(f.name, `${latest} ${earlier}`)).map((f) => f.id);
	return { words: query, rest, named };
}

export type AskFindings = {
	/** Wiki entries, best first. */
	entries: Passage[];
	/** Notes, documents and the site's own lists. */
	notes: Passage[];
	scenes: Passage[];
	records: Passage[];
	episodes: Episode[];
	focus: Focus;
	/** Entries the question named, for the live lookups and the family tree. */
	named: string[];
};

type Limits = { entries: number; notes: number; scenes: number; records: number; episodes: number };
const FIRST: Limits = { entries: 5, notes: 5, scenes: 5, records: 4, episodes: 3 };
/** A follow-up look brings less, since the first briefing is still in front of the model. */
const AGAIN: Limits = { entries: 3, notes: 4, scenes: 3, records: 2, episodes: 1 };

export function retrieveAsk(latest: string, page: string, { earlier = '', again = false } = {}): AskFindings {
	const lib = corpus();
	const max = again ? AGAIN : FIRST;
	const focus = again ? { path: '' } : pageFocus(page);
	const q = readQuestion(latest, earlier);
	const leansOnPage = !again && (LEANS.test(latest) || !q.named.length);

	const plain = lib.shelf.search(q.words);
	const top = plain[0]?.score ?? 0;
	/* A named entry is wanted whatever the words score; earlier names are wanted more. */
	const rank = new Map(q.named.map((id, i) => [id, 1.1 - i * 0.08]));
	if (focus.personId && leansOnPage && !rank.has(focus.personId)) rank.set(focus.personId, 0.9);
	const lift = (p: Passage): number => {
		let s = 0;
		const wanted = p.entry ? rank.get(p.entry) : undefined;
		if (wanted && p.id.startsWith('wiki:')) s += Math.max(top, 8) * wanted;
		if (focus.episode && p.episode === focus.episode.id && leansOnPage) s += Math.max(top, 8) * 0.3;
		return s;
	};
	const hits = rank.size || focus.episode ? lib.shelf.search(q.words, lift) : plain;
	const on = (test: (p: Passage) => boolean): Hit<Passage>[] => hits.filter((h) => test(h.item));

	/* Each kind is held to the best passage of the whole search, so a shelf with nothing to say stays shut. */
	const entries = pick(on((p) => p.id.startsWith('wiki:')), max.entries, { each: 1, top });
	const notes = pick(on((p) => p.shelf === 'note' && !(p.quiet && q.named.length)), max.notes, { each: 3, top });
	if (q.named.length && q.rest.size) {
		/* The names in a question outweigh the rest of it, so the rest is asked once on its own: the
		   note that explains the matter, and the long pages on how someone looks, dresses and fights. */
		const matter = lib.shelf.search(q.rest);
		const extra = [
			...pick(matter.filter((h) => h.item.id.startsWith('look:') && rank.has(h.item.entry!)), 2, { near: 0.6, top: matter[0]?.score }),
			...pick(matter.filter((h) => h.item.shelf === 'note'), 2, { near: 0.7, top: (matter[0]?.score ?? 0) * 2.5 })
		];
		notes.unshift(...extra.filter((p) => !notes.includes(p)));
		notes.length = Math.min(notes.length, max.notes + 1);
	}
	const scenes = pick(on((p) => p.shelf === 'script'), max.scenes, { each: 2, top });
	const records = pick(on((p) => p.shelf === 'record'), max.records, { each: 1, top });

	const cast = new Set(q.named);
	const told = new Map<string, number>();
	scenes.forEach((s, i) => s.episode && told.set(s.episode, Math.max(told.get(s.episode) ?? 0, 6 - i)));
	const epHits = lib.episodeShelf.search(q.words, (e) => (told.get(e.id) ?? 0) + (focus.episode?.id === e.id ? 40 : 0) + (e.cast.some((c) => cast.has(c)) ? 1 : 0));
	const episodes = epHits.filter((h) => h.score >= (epHits[0]?.score ?? 0) * 0.45).slice(0, max.episodes).map((h) => h.item);

	return { entries, notes, scenes, records, episodes, focus, named: q.named };
}

export function searchHints(ids: string[]): { korean: string; english: string; hanja?: string }[] {
	return ids.slice(0, 2).map((id) => {
		const p = byId.get(id);
		return { korean: p?.korean || p?.name || id, english: p?.name || id, hanja: p?.hanja };
	});
}
