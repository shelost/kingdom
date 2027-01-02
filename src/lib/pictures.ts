/**
 * The `/images` wall: the chronicle's stills and the Midjourney concept art as one kind of thing,
 * so one set of filters, orders and the ages table of contents serve both tabs.
 *
 * Every picture carries its source (where it hangs: concept, a King for All still, a God King
 * still, an unused file) and the model that made it, when that is known. Concept pictures read
 * their Midjourney version off the prompt (`model` in concept.json, set by
 * `scripts/concept-prompts.mjs`). The stills do not record their model yet: a slot may name one
 * with `model`, and until it does the tag says only where the still hangs.
 */
import { byId } from '$lib/people';
import { CONCEPT_ART, conceptSrc, type ConceptArt } from '$lib/concept';
import type { StoryCueImage, OrphanedImage } from '$lib/storyImages';
import type { Still } from '$lib/outlines/types';
import { entryId } from '$lib/story';
import { peopleOfSlot } from '$lib/imagePeople';
import { isReferenceImage } from '$lib/imageStars';
import { starKey } from '$lib/imageStarsUi.svelte';

export type PicSource = 'concept' | 'kfa' | 'l3k' | 'unused';

export const PIC_SOURCES: { id: PicSource; en: string; ko: string }[] = [
	{ id: 'kfa', en: 'King for All still', ko: '왕검 장면' },
	{ id: 'l3k', en: 'The God King still', ko: '신왕 장면' },
	{ id: 'unused', en: 'Unused file', ko: '안 쓰는 그림' },
	{ id: 'concept', en: 'Concept', ko: '콘셉트' }
];

/** A still, as the wall needs it beside the concept fields. */
export type StillInfo = {
	kind: 'cue' | 'orphan' | 'l3k';
	src: string;
	alt: string;
	tone: string;
	/** Empty for reference boards, which never star. */
	starKey: string;
	episodeId?: string;
	filename: string;
	prompt?: string;
};

export type Picture = ConceptArt & {
	/** Unique across both tabs. */
	key: string;
	/**
	 * The key its edits are kept under in `picture-edits.json`: `concept:<id>`, `cue:<slot id>`, or
	 * the file for a God King still or an unused file. Unlike `key`, it does not move when the
	 * chronicle around a still changes.
	 */
	ek: string;
	/** Hand-set order among pictures of one place and year (see `$lib/pictureEdits`). */
	rank?: number;
	source: PicSource;
	/** The model that made it, when known: "Midjourney V8.2". */
	model?: string;
	still?: StillInfo;
};

import kingsRaw from '$lib/data/kings.json';
export const KINGS_ART = kingsRaw as unknown as ConceptArt[];

const fileNameOf = (src: string, fallback: string) => (src.split('?')[0] ?? '').split('/').pop() || fallback;

/** "660", "57 BC", "-37", "−59–−38", "c. 612", "645–668" → the first year as a number (negative for BC). */
export function parseYear(s: string | undefined): number | undefined {
	const m = s?.match(/([-−])?\s*(\d{1,4})\s*(BCE?|B\.C\.)?/i);
	if (!m) return undefined;
	const y = Number(m[2]);
	return m[1] || m[3] || /기원전/.test(s!) ? -y : y;
}

/**
 * Episodes before the count of years, or in ages that have no years of their own, hang in the age
 * and sub-era of the concept wall's story order (`CONCEPT_ERAS`). An agent's placing (2026-12-17).
 */
const EPISODE_AGE: Record<string, { era: string; sub?: string }> = {
	'Back When Tigers Smoked': { era: 'folk' },
	'Three Realms': { era: 'primordial', sub: 'opening' },
	'Heaven–Earth King': { era: 'primordial', sub: 'greatwar' },
	Dangun: { era: 'primordial', sub: 'hwanung' },
	'Goddess Supreme': { era: 'folk', sub: 'sky' },
	Gardener: { era: 'folk', sub: 'garden' },
	'Grim Reaper': { era: 'folk', sub: 'dead' },
	'Three Princes': { era: 'folk', sub: 'sky' },
	Bonpuri: { era: 'folk', sub: 'dead' },
	Haemosu: { era: 'descent', sub: 'north' },
	Jumong: { era: 'descent', sub: 'north' },
	'Park Hyukgosé': { era: 'descent', sub: 'silla' },
	Suro: { era: 'descent', sub: 'gaya' },
	Hodong: { era: 'tribes' },
	Onjo: { era: 'tribes' },
	Talhae: { era: 'tribes' },
	Alji: { era: 'tribes' }
};

/** The nations of the people in a picture, by their kingdom in people.ts. */
function nationsOf(people: string[]): string[] | undefined {
	const out = new Set<string>();
	for (const id of people) {
		const k = byId.get(id)?.kingdom;
		if (k) out.add(k);
	}
	return out.size ? [...out] : undefined;
}

export function conceptPictures(art: ConceptArt[] = CONCEPT_ART): Picture[] {
	return art.map((a) => ({ ...a, key: `concept:${a.id}`, ek: `concept:${a.id}`, source: 'concept' as const, model: a.model ?? 'Midjourney' }));
}

/**
 * Kingdom of YHWH (Dawid to the exile, with flashbacks back to Creation; once called Kings, then Kingdom of the Lord): its key-moment stills, kept in
 * `kings.json` in the concept shape (`file` in the concept bucket, or `url`). Since 2027-01-02 it holds all five YHWH stories. Year is negative for BC.
 */
export function kingsPictures(art: ConceptArt[] = KINGS_ART): Picture[] {
	return art.map((a) => ({ ...a, key: `kings:${a.id}`, ek: `kings:${a.id}`, source: 'concept' as const, model: a.model ?? 'Midjourney' }));
}

export function cuePicture(im: StoryCueImage): Picture | null {
	if (im.isNsfw || !im.displayArt) return null;
	const people = peopleOfSlot(im.slot.id, im.slot.people);
	const src = im.displayArt;
	return {
		key: im.key,
		ek: `cue:${im.slot.id}`,
		id: im.slot.id,
		title: im.title,
		kind: 'scene',
		subject: im.slot.alt ?? im.title,
		year: parseYear(im.entryYear),
		...EPISODE_AGE[im.entryTitle],
		episode: im.entryTitle,
		people: people.length ? people : undefined,
		person: people[0],
		nations: nationsOf(people),
		ratio: im.slot.ratio,
		source: 'kfa',
		model: im.slot.model,
		still: {
			kind: 'cue',
			src,
			alt: im.slot.alt ?? im.title,
			tone: im.slot.tone ?? '#3a3a40',
			starKey: starKey(src, im.slot.id),
			episodeId: entryId(im.chapterId, im.entryTitle),
			filename: fileNameOf(src, im.slot.id),
			prompt: im.slot.prompt
		}
	};
}

export function orphanPicture(o: OrphanedImage): Picture | null {
	if (/nsfw/i.test(`${o.id} ${o.src}`)) return null;
	return {
		key: `orphan:${o.src}`,
		ek: `orphan:${(o.src.split('?')[0] ?? o.src)}`,
		id: o.id,
		title: o.id,
		kind: 'scene',
		subject: o.kind === 'temp' ? 'A stand-in file no slot uses' : 'A still file no slot uses',
		source: 'unused',
		still: {
			kind: 'orphan',
			src: o.src,
			alt: o.id,
			tone: '#3a3a40',
			starKey: isReferenceImage(o.src) ? '' : starKey(o.src),
			filename: fileNameOf(o.src, o.id)
		}
	};
}

/** The God King stills live on the outline, not in the King for All chronicle. */
export function l3kPicture(still: Still): Picture | null {
	if (still.nsfw) return null;
	const file = fileNameOf(still.src, 'l3k');
	const id = file.replace(/\.[^.]+$/, '') || 'l3k';
	return {
		key: `l3k:${still.src}`,
		ek: `l3k:${(still.src.split('?')[0] ?? still.src)}`,
		id,
		title: still.episode?.trim() || still.caption.trim(),
		kind: 'scene',
		subject: still.caption.trim(),
		year: parseYear(still.year),
		era: 'godking',
		source: 'l3k',
		still: {
			kind: 'l3k',
			src: still.src,
			alt: still.alt,
			tone: '#2f8f83',
			starKey: isReferenceImage(still.src) ? '' : starKey(still.src, id),
			filename: file
		}
	};
}

/** Where a picture's image is served from (stills go through `storyImg` for their sizes). */
export const pictureSrc = (p: Picture) => p.still?.src ?? conceptSrc(p);

/** "Midjourney V8.2", or where a still hangs when its model is not recorded. */
export function sourceLabel(p: Picture, ko = false): string {
	if (p.model) return p.model;
	const s = PIC_SOURCES.find((x) => x.id === p.source);
	return s ? (ko ? s.ko : s.en) : '';
}
