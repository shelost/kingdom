/**
 * Which wiki profile a piece in a 3D hall opens, so bringing a piece forward in the halls brings up
 * its page from the right (canon, Heewon, 2026-12-07: the wiki and the halls cross-pollinate).
 *
 * - The hall of dress stands people (and kinds of dress): a person's figure opens that person.
 * - The flower hall's flowers are wiki flowers.
 * - The relic hall and the hall of bodies hold models: a piece opens the page whose model it is
 *   (`HALL_MODEL`), the most particular first (a relic or a named blade before the kind it belongs
 *   to); failing that, the page that shows it among its examples.
 */
import { HALL_MODEL, STAND_INS } from '$lib/hallModels';
import { PROFILES, byId } from '$lib/people';
import { shelfKind } from '$lib/wiki';

/** Ids of the halls whose exhibits are themselves people or flowers, not models. */
const PEOPLE_HALLS = new Set(['attire', 'flowers']);

let byModel: Map<string, string> | null = null;

/** Lower is more particular: one named thing before a kind of thing. */
function particular(id: string): number {
	if (/^(relic|sword|clothing|instrument)-/.test(id)) return 0;
	const p = byId.get(id);
	if (p && shelfKind(p) === 'culture') return 2;
	return 1;
}

function modelIndex(): Map<string, string> {
	if (byModel) return byModel;
	const m = new Map<string, string>();
	const offer = (model: string, id: string) => {
		const have = m.get(model);
		if (!have || particular(id) < particular(have)) m.set(model, id);
	};
	for (const [id, model] of Object.entries(HALL_MODEL)) if (byId.has(id) && !STAND_INS.has(id)) offer(model, id);
	// a piece shown among a page's examples opens the page the example names, or else that page
	for (const p of PROFILES)
		for (const ex of p.examples ?? []) {
			if (!ex.model || m.has(ex.model)) continue;
			m.set(ex.model, ex.id && byId.has(ex.id) ? ex.id : p.id);
		}
	byModel = m;
	return m;
}

/** The wiki profile a hall's exhibit opens, or null when the wiki has none for it. */
export function wikiIdForExhibit(site: string, exhibit: string): string | null {
	if (PEOPLE_HALLS.has(site)) return byId.has(exhibit) ? exhibit : null;
	// a piece's other state (as made, as found) opens the piece's own page
	return modelIndex().get(exhibit) ?? modelIndex().get(exhibit.replace(/-(asmade|found)$/, '')) ?? null;
}
