/**
 * What the guide's answer cards draw from: compact cards for people, episodes and
 * stills, plus the list of what she read, built from the real retrieval.
 */

import IMAGE_PEOPLE from '$lib/data/image-people.json';
import { KINGDOMS, avatarOf, byId, colorOf } from '$lib/people';
import { entryId, type Entry, type ImageSlot } from '$lib/story';
import { chapters } from '$lib/storyFull';
import { lifespanOf } from '$lib/wiki';
import { findEpisode } from '$lib/server/askCorpus';
import type { AskFound } from '$lib/server/askContext';
import { familyTree, kinAmong, kinPeople } from '$lib/server/askKin';
import type { LiveRecord } from '$lib/server/askRecords';
import type { Passage } from '$lib/server/askLibrary';
import type {
	GuideEpisodeRef,
	GuidePersonRef,
	GuideRefs,
	GuideSource,
	GuideStill,
	GuideTrace
} from '$lib/guideTypes';

const STILLS_PER_PERSON = 6;
const slotPeople = IMAGE_PEOPLE as Record<string, string[]>;

function artOf(slot: ImageSlot, temp = false): string | undefined {
	return temp ? (slot.tempImage ?? slot.src) : (slot.src ?? slot.tempImage);
}

function shown(slot: ImageSlot): boolean {
	return !slot.nsfw && !slot.hidden && !slot.gallery && !!artOf(slot);
}

type Indexed = { entries: Map<string, Entry>; stills: Map<string, GuideStill[]> };
let indexed: Indexed | null = null;

function index(): Indexed {
	if (indexed) return indexed;
	const entries = new Map<string, Entry>();
	const stills = new Map<string, GuideStill[]>();
	for (const ch of chapters) {
		for (const entry of ch.entries) {
			if (entry.hidden) continue;
			const id = entryId(ch.id, entry.title);
			entries.set(id, entry);
			for (const slot of entry.images ?? []) {
				if (!shown(slot) || slot.ratio < 1.2) continue;
				const who = slotPeople[slot.id] ?? slot.people ?? [];
				for (const pid of who) {
					const list = stills.get(pid) ?? [];
					list.push({
						id: slot.id,
						src: artOf(slot)!,
						alt: slot.alt ?? entry.title,
						episode: id,
						episodeTitle: entry.title
					});
					stills.set(pid, list);
				}
			}
		}
	}
	indexed = { entries, stills };
	return indexed;
}

function coverOf(entry: Entry): string | undefined {
	const slots = entry.images ?? [];
	const pick = entry.thumbnail ? slots.find((s) => s.id === entry.thumbnail && !s.nsfw) : undefined;
	if (pick) return artOf(pick, entry.thumbnailLayer === 'temp');
	const wide = slots.find((s) => shown(s) && s.ratio >= 1.5) ?? slots.find(shown);
	return wide ? artOf(wide) : undefined;
}

export function personRef(id: string): GuidePersonRef | null {
	const p = byId.get(id);
	if (!p) return null;
	const k = KINGDOMS[p.kingdom];
	return {
		id: p.id,
		name: p.name,
		korean: p.korean,
		hanja: p.hanja,
		kingdom: k?.label ?? p.kingdom,
		kingdomKo: k?.korean,
		color: colorOf(p),
		avatar: avatarOf(p),
		life: lifespanOf(p) || undefined,
		title: p.title,
		tagline: p.tagline,
		invented: !!(p.bornInvented || p.diedInvented)
	};
}

export function episodeRef(id: string): GuideEpisodeRef | null {
	const ep = findEpisode(id);
	if (!ep) return null;
	const entry = index().entries.get(ep.id);
	return {
		id: ep.id,
		queryId: ep.queryId,
		title: ep.title,
		subtitle: ep.subtitle,
		year: ep.year,
		logline: entry?.logline,
		cover: entry ? coverOf(entry) : undefined
	};
}

export function stillsOf(id: string): GuideStill[] {
	const all = index().stills.get(id) ?? [];
	if (all.length <= STILLS_PER_PERSON) return all;
	const step = all.length / STILLS_PER_PERSON;
	return Array.from({ length: STILLS_PER_PERSON }, (_, i) => all[Math.floor(i * step)]);
}

/** Cards for any ids the model named, keyed by the id it used, plus the family ties among them. */
export function refsFor(people: string[], episodes: string[]): GuideRefs {
	const refs: GuideRefs = { people: {}, episodes: {}, stills: {}, kin: kinAmong(people), family: {} };
	for (const id of people) {
		const ref = personRef(id);
		if (!ref) continue;
		refs.people[id] = ref;
		refs.stills[id] = stillsOf(id);
		const fam = familyTree(id);
		if (fam) refs.family[id] = fam;
	}
	for (const id of kinPeople(refs.kin, refs.family)) {
		if (refs.people[id]) continue;
		const ref = personRef(id);
		if (ref) refs.people[id] = ref;
	}
	for (const id of episodes) {
		const ref = episodeRef(id);
		if (ref) refs.episodes[id] = ref;
	}
	return refs;
}

/** What a page is called in a list: an entry's own name, an episode's title, a note's heading. */
function labelOf(p: Passage, ko: boolean): string {
	const entry = p.entry ? byId.get(p.entry) : undefined;
	const page = entry
		? { en: entry.name, ko: entry.korean }
		: p.episode && p.shelf === 'script'
			? { en: findEpisode(p.episode)?.title, ko: findEpisode(p.episode)?.subtitle }
			: {};
	return (ko && page.ko) || page.en || p.title.split(' › ')[0];
}

/** One line for each page, however many of its passages were read. */
function sourcesOf(passages: Passage[], ko: boolean): GuideSource[] {
	const seen = new Set<string>();
	const out: GuideSource[] = [];
	for (const p of passages) {
		const label = labelOf(p, ko);
		const key = `${p.shelf === 'record' ? '' : (p.href ?? '')}|${label}`;
		if (seen.has(key)) continue;
		seen.add(key);
		out.push({ label, url: p.href, layer: p.shelf === 'record' ? 'record' : 'chronicle' });
	}
	return out;
}

function addSources(have: GuideSource[], more: GuideSource[]): GuideSource[] {
	const known = new Set(have.map((s) => `${s.url}|${s.label}`));
	return [...have, ...more.filter((s) => !known.has(`${s.url}|${s.label}`))];
}

/** What was read for this question, as the reader sees it while the guide thinks and after. */
export function buildTrace(found: AskFound, live: LiveRecord[], ms: number, ko: boolean): GuideTrace {
	const episodes = found.episodes.map((e) => e.queryId);
	const here = found.focus.episode?.queryId;
	if (here && !episodes.includes(here)) episodes.unshift(here);
	const refs = refsFor(found.ids, episodes);
	const sources = addSources(sourcesOf([...found.entries, ...found.notes, ...found.scenes, ...found.records], ko), [
		...live.map((r): GuideSource => ({ label: r.source, url: r.url, layer: 'record' }))
	]);
	const first = sources.slice(0, 3).map((s) => s.label);
	return {
		...refs,
		ms,
		steps: first.length ? [{ en: `Reading ${first.join(', ')}`, ko: `${first.join(', ')} 읽는 중` }] : [],
		sources
	};
}

/** The same trace after the guide has searched again in the middle of an answer. */
export function lookedFurther(trace: GuideTrace, queries: string[], passages: Passage[], ko: boolean): GuideTrace {
	const more = refsFor([...new Set(passages.flatMap((p) => (p.entry ? [p.entry] : [])))].slice(0, 6), []);
	const said = queries.join(', ');
	return {
		...trace,
		people: { ...more.people, ...trace.people },
		stills: { ...more.stills, ...trace.stills },
		kin: { ...more.kin, ...trace.kin },
		family: { ...more.family, ...trace.family },
		steps: said ? [...trace.steps, { en: `Looking further: ${said}`, ko: `더 찾아보는 중: ${said}` }] : trace.steps,
		sources: addSources(trace.sources, sourcesOf(passages, ko))
	};
}
