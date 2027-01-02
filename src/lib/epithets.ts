/**
 * The epithets a profile shows (Heewon, 2027-01-02: "too many epithets").
 *
 * The rule: at most two. One the story or the record really calls them; a second only if it
 * says something the first does not. A shorter form of the same words, a translation, a place
 * name and a repeat of the title are not shown. Nothing is thrown away: every old form stays in the
 * entry's file, among its `aliases` or under `hidden: search`, so search and the guide still find it,
 * and a row can stand unshown under `## Names not shown`. Why: docs/brain/world/names-and-their-layers.md.
 */
import WORLD_NAMES from '$world/wiki/names';
import type { Person } from '$lib/people';
import type { PersonName } from '$lib/personNames';

export const MAX_EPITHETS = 2;

/** The names in the world's own pages that pass a test, by entry id. An entry with none is left out. */
export const rowsOf = (pages: Record<string, PersonName[]> | undefined, want: (r: PersonName) => boolean): Record<string, PersonName[]> =>
	Object.fromEntries(Object.entries(pages ?? {}).flatMap(([id, rows]) => (rows.some(want) ? [[id, rows.filter(want)]] : [])));

/** Chosen by hand, by person id: the rows of kind `epithet` in the person's own page (`## Names`). A person with none shows none. */
export const EPITHETS: Record<string, PersonName[]> = rowsOf(WORLD_NAMES, (r) => r.kind === 'epithet');

const HANGUL = /[가-힣]/;
const plain = (s: string) => s.toLowerCase().replace(/^the\s+/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * What the profile shows. People and gods: the rows above. A place, nation or tribe: its first two
 * `sobriquets` that are not a translation, a shorter form, or its own name or title over again.
 */
export function epithetsOf(p: Person): PersonName[] {
	const hand = EPITHETS[p.id];
	if (hand) return hand.filter((r) => !r.hidden);
	if (p.entity == null || p.entity === 'god') return [];
	const all = p.sobriquets ?? [];
	const latin = all.some((s) => !HANGUL.test(s));
	const taken = [p.name, p.title, p.korean].filter(Boolean).map((s) => plain(s as string));
	const out: PersonName[] = [];
	for (const s of all) {
		if (out.length === MAX_EPITHETS) break;
		if (latin && HANGUL.test(s)) continue;
		const key = plain(s);
		if (!key || taken.some((t) => t.includes(key) || key.includes(t))) continue;
		taken.push(key);
		out.push({ kind: 'epithet', name: s });
	}
	return out;
}
