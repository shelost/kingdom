/**
 * How a person enters the book.
 *
 * One pass over the chronicle, in reading order. The wiki profile and the
 * dashboard threads both read this — a hint, a naming, an entrance, and a
 * first line are kept only when they fall in different episodes.
 *
 * The pass itself is `firstsBuild.ts`, baked at build into `virtual:story/facts`.
 */

import { byId, nameOf } from '$lib/people';
import { STORY_FACTS } from '$lib/storyFacts';

export type FirstKind = 'allusion' | 'mention' | 'appearance' | 'speech';

export interface FirstBeat {
	kind: FirstKind;
	episode: string;
	year: string;
	/** A line from the page, for a hint or the sentence that first says the name. */
	line?: string;
	/** How far this beat sits after the first one in the chain. */
	later?: FirstSpan;
}

/** Episodes, chapters, and years between the plant and a later beat. */
export interface FirstSpan {
	episodes: number;
	chapters: number;
	years: number | null;
}

export interface Arrival {
	id: string;
	name: string;
	korean?: string;
	god: boolean;
	beats: FirstBeat[];
}

const LABEL: Record<FirstKind, string> = {
	allusion: 'First allusion',
	mention: 'First mention',
	appearance: 'First appearance',
	speech: 'First words'
};

export function firstLabel(kind: FirstKind): string {
	return LABEL[kind];
}

/** “24 episodes later · 3 chapters later · 9 years later.” Empty when nothing elapsed. */
export function laterLabel(span: FirstSpan, ko = false): string {
	const bits: string[] = [];
	if (span.episodes > 0) {
		bits.push(
			ko
				? `${span.episodes}화 뒤`
				: span.episodes === 1
					? '1 episode later'
					: `${span.episodes} episodes later`
		);
	}
	if (span.chapters > 0) {
		bits.push(
			ko
				? `${span.chapters}편 뒤`
				: span.chapters === 1
					? '1 chapter later'
					: `${span.chapters} chapters later`
		);
	}
	if (span.years != null && span.years > 0) {
		bits.push(ko ? `${span.years}년 뒤` : span.years === 1 ? '1 year later' : `${span.years} years later`);
	}
	return bits.join(' · ');
}

let built: Map<string, FirstBeat[]> | null = null;
let episodeAt = new Map<string, number>();

function build(): Map<string, FirstBeat[]> {
	if (built) return built;
	episodeAt = new Map(Object.entries(STORY_FACTS.firstsOrder));
	built = new Map(STORY_FACTS.firsts);
	return built;
}

/** The chain for one profile. Empty when every first lands in the same episode. */
export function firstsOf(id: string): FirstBeat[] {
	return build().get(id) ?? [];
}

/**
 * Entrances the threads page should show: a god, or a name that lands in a
 * different episode from the body. A face in the prologue who speaks later
 * stays on the wiki profile and does not become a device.
 */
export function plantedArrivals(): Arrival[] {
	return arrivals().filter(
		(a) => a.god || a.beats.some((b) => b.kind === 'allusion' || b.kind === 'mention')
	);
}

/** Every split entrance, in the order the book pays them off. */
export function arrivals(): Arrival[] {
	const index = build();
	const list: Arrival[] = [];
	for (const [id, beats] of index) {
		const p = byId.get(id);
		if (!p) continue;
		list.push({
			id,
			name: nameOf(p),
			korean: p.korean,
			god: p.entity === 'god',
			beats
		});
	}
	const at = (a: Arrival) => episodeAt.get(a.beats[a.beats.length - 1]?.episode ?? '') ?? 0;
	list.sort((a, b) => at(a) - at(b) || Number(b.god) - Number(a.god) || a.name.localeCompare(b.name));
	return list;
}
