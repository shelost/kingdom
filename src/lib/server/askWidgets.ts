/**
 * The book's own widgets (diagrams, records, terms, poems, maps, cards…) ranked
 * against the question, so the guide can embed the exact one by its `storyWidgetId`.
 */

import { byId } from '$lib/people';
import { plainText } from '$lib/speech';
import { chapters } from '$lib/storyFull';
import { collectWidgets, storyWidgetId, widgetPeople, widgetSearchText, widgetType, type WidgetInstance } from '$lib/widgets';
import { Shelf, type Weighted } from '$lib/server/askLibrary';

type Packed = { id: string; w: WidgetInstance; title: string; body: string; people: string[]; summary: string };

const MAX = 5;
const SUMMARY = 180;
let shelf: Shelf<Packed> | null = null;

function index(): Shelf<Packed> {
	if (shelf) return shelf;
	const hidden = new Set(chapters.flatMap((ch) => ch.entries).flatMap((e, i) => (e.hidden ? [i] : [])));
	const packed = collectWidgets(chapters)
		.filter((w) => !hidden.has(w.entryIndex) && !(w.block as { nsfw?: boolean }).nsfw)
		.map((w): Packed => {
			const people = widgetPeople(w.block);
			const names = people.flatMap((id) => {
				const p = byId.get(id);
				return p ? [p.name, p.korean ?? ''] : [id];
			});
			const type = widgetType(w.kind);
			const flat = widgetSearchText(w.block).map(plainText).filter(Boolean).join(' · ').replace(/\s+/g, ' ');
			return {
				id: storyWidgetId(w),
				w,
				people,
				title: `${type?.label ?? ''} ${type?.ko ?? ''} ${names.join(' ')}`,
				body: `${flat} ${w.entryTitle}`,
				summary: flat.length > SUMMARY ? `${flat.slice(0, SUMMARY - 1)}…` : flat
			};
		});
	shelf = new Shelf(packed, (p) => ({ title: p.title, body: p.body }));
	return shelf;
}

/** Widgets that answer this question best: words first, then the people and episodes in play. */
export function findWidgets(query: Weighted, people: string[], episodeTitles: string[]): Packed[] {
	const who = new Set(people.slice(0, 3));
	const eps = new Set(episodeTitles);
	const hits = index().search(query);
	const top = hits[0]?.score ?? 0;
	if (top < 6) return [];
	return hits
		.map(({ item, score }) => ({ item, score: score * (1 + (item.people.some((id) => who.has(id)) ? 0.25 : 0) + (eps.has(item.w.entryTitle) ? 0.25 : 0) + (item.w.kind === 'diagram' ? 0.15 : 0)) }))
		.filter((h) => h.score >= top * 0.6)
		.sort((a, b) => b.score - a.score)
		.slice(0, MAX)
		.map((h) => h.item);
}

/** The widgets as briefing lines: id, type, where it sits, and what it says. */
export function widgetBriefing(list: Packed[]): string {
	return list
		.map((p) => {
			const type = widgetType(p.w.kind)?.label ?? p.w.kind;
			return `- ${p.id} · ${type} · in "${p.w.entryTitle}"${p.w.year != null ? ` (${p.w.year})` : ''}: ${p.summary}`;
		})
		.join('\n');
}
