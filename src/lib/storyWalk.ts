/**
 * Walks over the chronicle script that are pure functions of the text.
 *
 * Nothing here imports the story itself: callers pass the chapters. The
 * build bakes the results into `virtual:story/facts` (see `storyFacts.build.ts`),
 * so pages that only need who appears where never download the script.
 */

import { byId, nameHits } from '$lib/people';
import { peopleOfSlot } from '$lib/imagePeople';
import type { Block, Chapter } from '$lib/story';
import { widgetPeople, widgetText, widgetTexts } from '$lib/widgets';

/** Each profile named in `text`, once, in reading order: `{ id, index, alias }`. */
export function aliasHits(text: string): { id: string; index: number; alias: string }[] {
	const seen = new Set<string>();
	const hits: { id: string; index: number; alias: string }[] = [];
	for (const hit of nameHits(text)) {
		if (seen.has(hit.id)) continue;
		seen.add(hit.id);
		hits.push(hit);
	}
	return hits;
}

/**
 * Build appearance counts once from the chronicle.
 * Dialogue / monologue `person` fields count 1 each; alias matches in free text
 * also increment (capped per text blob so a repeated name in one paragraph
 * does not dominate).
 */
export function buildAppearanceCounts(chapters: Chapter[]): Map<string, number> {
	const counts = new Map<string, number>();
	const bump = (id: string, n = 1) => {
		if (!id || !byId.has(id)) return;
		counts.set(id, (counts.get(id) ?? 0) + n);
	};

	function countText(text: string | undefined | null) {
		if (!text) return;
		for (const hit of aliasHits(text)) bump(hit.id);
	}

	function walkBlocks(blocks: Block[]) {
		for (const b of blocks) {
			if (b.kind === 'dialogue' || b.kind === 'monologue') {
				if (b.person) bump(b.person, 2); // speaker credit weighs more than a mention
			}
			if (b.kind === 'dialogue') {
				for (const line of b.lines ?? []) countText(line);
				for (const line of b.en ?? []) countText(line);
			} else if (b.kind === 'p' || b.kind === 'cite' || b.kind === 'quote' || b.kind === 'moral') {
				countText(b.html);
				countText(b.ko);
			} else if (b.kind === 'monologue') {
				countText(b.html);
				countText(b.ko);
			} else if (b.kind === 'hanja') {
				countText(b.after);
			} else if (b.kind === 'flashback') {
				countText(b.title);
				walkBlocks(b.blocks);
			} else {
				const t = widgetTexts(b);
				for (const s of [...(t?.ko ?? []), ...(t?.en ?? [])]) countText(s);
			}
		}
	}

	for (const ch of chapters) {
		for (const entry of ch.entries) {
			walkBlocks(entry.blocks);
		}
	}

	return counts;
}

/** Stock chorus voices — speak often, not anyone's story. Same set as `entryCast`. */
export const STORY_STOCK = new Set(['courtmaid', 'herald', 'haenyeo', 'narrator', 'messenger']);

/**
 * Entry title → person ids who appear in that episode (speakers, PersonCards,
 * still `people`, explicit `cast`, and alias hits in prose). Built once at
 * module load in chronicle reading order.
 */
export function buildStoryCastIndex(chapters: Chapter[]): Map<string, Set<string>> {
	const index = new Map<string, Set<string>>();

	const add = (set: Set<string>, id: string | undefined | null) => {
		if (!id || !byId.has(id) || STORY_STOCK.has(id)) return;
		set.add(id);
	};

	function countText(text: string | undefined | null, set: Set<string>) {
		if (!text) return;
		for (const hit of aliasHits(text)) add(set, hit.id);
	}

	function walkBlocks(blocks: Block[], set: Set<string>) {
		for (const b of blocks) {
			if (b.kind === 'dialogue' || b.kind === 'monologue') {
				if (b.person) add(set, b.person);
			}
			for (const id of widgetPeople(b)) add(set, id);
			if (b.kind === 'dialogue') {
				for (const line of b.lines ?? []) countText(line, set);
				for (const line of b.en ?? []) countText(line, set);
			} else if (b.kind === 'p' || b.kind === 'cite' || b.kind === 'quote' || b.kind === 'moral') {
				countText(b.html, set);
				countText(b.ko, set);
			} else if (b.kind === 'monologue') {
				countText(b.html, set);
				countText(b.ko, set);
			} else if (b.kind === 'hanja') {
				countText(b.after, set);
			} else if (b.kind === 'flashback') {
				countText(b.title, set);
				walkBlocks(b.blocks, set);
			} else {
				const t = widgetTexts(b);
				for (const s of [...(t?.ko ?? []), ...(t?.en ?? [])]) countText(s, set);
			}
		}
	}

	for (const ch of chapters) {
		for (const entry of ch.entries) {
			const set = new Set<string>();
			for (const id of entry.cast ?? []) add(set, id);
			walkBlocks(entry.blocks, set);
			for (const slot of entry.images ?? []) {
				for (const id of peopleOfSlot(slot.id, slot.people)) add(set, id);
			}
			if (set.size) index.set(entry.title, set);
		}
	}

	return index;
}

const ENTITIES: Record<string, string> = {
	'&amp;': '&',
	'&lt;': '<',
	'&gt;': '>',
	'&quot;': '"',
	'&#39;': "'",
	'&nbsp;': ' '
};

export function plain(html: string): string {
	return html
		.replace(/<[^>]+>/g, '')
		.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m] ?? m)
		.replace(/\s+/g, ' ')
		.trim();
}

export function wordsIn(blocks: Block[]): number {
	let n = 0;
	const count = (s: string | undefined) => (s ? plain(s).split(' ').filter(Boolean).length : 0);
	for (const b of blocks) {
		if (b.kind === 'p' || b.kind === 'quote' || b.kind === 'monologue' || b.kind === 'moral') {
			n += count(b.html);
		} else if (b.kind === 'dialogue') {
			for (const line of b.en ?? b.lines) n += count(line);
		} else if (b.kind === 'verse') {
			for (const line of b.en ?? b.lines) n += count(line);
		} else if (b.kind === 'flashback') {
			n += wordsIn(b.blocks);
		} else {
			for (const s of widgetTexts(b)?.en ?? []) n += count(s);
		}
	}
	return n;
}

/** The opening narration, safe for a card: the first paragraph that is not an intimate beat. */
export function synopsisOf(blocks: Block[]): { en: string; ko: string } {
	for (const b of blocks) {
		if (b.kind === 'p' && !b.nsfw && b.html.trim()) {
			const en = plain(b.html);
			return { en, ko: b.ko ? plain(b.ko) : en };
		}
	}
	return { en: '', ko: '' };
}

/** Plain text of a block — for cue context labels. */
export function textOf(b: Block): string {
	switch (b.kind) {
		case 'p':
		case 'cite':
		case 'quote':
		case 'moral':
		case 'monologue':
			return stripHtml(b.html + ' ' + (b.ko ?? ''));
		case 'dialogue':
			return [...b.lines, ...(b.en ?? [])].join(' ');
		case 'verse':
			return b.lines.join(' ');
		case 'hanja':
			return b.chars.map((c) => c.char + ' ' + c.gloss).join(' ') + ' ' + [b.name, b.note, b.after].filter(Boolean).join(' ');
		case 'map':
			return [b.title, b.caption, b.ko].filter(Boolean).join(' ');
		case 'card':
			return [b.write, b.sub, b.role, b.caption, b.ko].filter(Boolean).join(' ');
		case 'term':
			return [b.hanja, b.reading, b.term, b.html, b.ko].filter(Boolean).join(' ');
		case 'flashback':
			return [b.title, b.year].filter(Boolean).join(' ');
		case 'table':
			return [...b.head, ...b.rows.flat()].join(' ');
		case 'formation':
			return [b.title, b.note, ...b.sides.flatMap((s) => [s.name, ...s.units.map((u) => u.label)])]
				.filter(Boolean)
				.join(' ');
		case 'diagram':
			return [b.title, b.caption, b.ko].filter(Boolean).join(' ');
		default:
			return stripHtml(widgetText(b));
	}
}

export function stripHtml(s: string): string {
	return s
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

export function personIdsNear(blocks: Block[]): string[] {
	const ids: string[] = [];
	for (const b of blocks) {
		if (b.kind === 'dialogue' || b.kind === 'monologue') {
			const id = b.person;
			if (id && !ids.includes(id)) ids.push(id);
		}
		if (b.kind === 'flashback') {
			for (const nested of b.blocks) {
				if (
					(nested.kind === 'dialogue' || nested.kind === 'monologue') &&
					nested.person &&
					!ids.includes(nested.person)
				) {
					ids.push(nested.person);
				}
			}
		}
	}
	return ids;
}

/** Place ids named on a beat: intro cards, jump plates, and map excerpts. */
export function placeIdsInBlocks(blocks: Block[]): string[] {
	const ids: string[] = [];
	const add = (id?: string) => {
		if (id && !ids.includes(id)) ids.push(id);
	};
	for (const b of blocks) {
		if (b.kind === 'place') add(b.place);
		if ('jump' in b && b.jump?.place) add(b.jump.place);
		if (b.kind === 'map') {
			for (const p of b.places) add(p);
		}
		if (b.kind === 'flashback') {
			for (const id of placeIdsInBlocks(b.blocks)) add(id);
		}
	}
	return ids;
}

/** Last place card / jump still in force at `index` (stills and the card often sit in adjacent beats). */
export function placeContextAt(blocks: Block[], index: number): string[] {
	const ids: string[] = [];
	const add = (id?: string) => {
		if (id && !ids.includes(id)) ids.push(id);
	};
	let last: string | undefined;
	const lastI = Math.min(Math.max(index, 0), Math.max(blocks.length - 1, 0));
	for (let i = 0; i <= lastI && i < blocks.length; i++) {
		const b = blocks[i];
		if (b.kind === 'place') last = b.place;
		if ('jump' in b && b.jump?.place) last = b.jump.place;
		if (b.kind === 'flashback') {
			for (const id of placeIdsInBlocks(b.blocks)) add(id);
		}
	}
	add(last);
	const here = blocks[lastI];
	if (here?.kind === 'map') {
		for (const p of here.places) add(p);
	}
	return ids;
}

export function blockIndexForSlot(blocks: Block[], at?: string): number {
	if (!at?.trim()) return 0;
	const needle = at.trim().toLowerCase();
	const i = blocks.findIndex((b) => textOf(b).toLowerCase().includes(needle));
	return i < 0 ? 0 : i;
}

export function cueContextFrom(blocks: Block[], at?: string): string {
	const texts = blocks.map(textOf).filter(Boolean);
	if (at?.trim()) {
		const hit = texts.find((t) => t.includes(at.trim()));
		if (hit) return hit.slice(0, 280);
	}
	return texts.slice(0, 2).join(' · ').slice(0, 280);
}
