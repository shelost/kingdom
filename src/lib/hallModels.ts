/**
 * Pages whose card shows the real 3D piece from a hall instead of a photo (see `ModelThumb.svelte`):
 * a page's own `model`, and those of the examples it lists. The piece's id is its builder's, in
 * `stage/build/crownHall.ts` or `stage/build/bodyHall.ts` (a head of hair). Only where the hall
 * piece *is* the thing, or a faithful example of the kind.
 */
import STAND_IN from '$world/wiki/by/standIn';

/** Pages shown by another piece until the hall has their own: the piece does not open them. */
export const STAND_INS = new Set(Object.keys(STAND_IN));

/**
 * Every hall model a wiki entry shows: its own first, then those of the examples it lists, once each.
 * A card with more than one draws them all (asked, Heewon, 2026-12-07).
 */
export function modelsOf(p: { model?: string; examples?: { model?: string }[] }): string[] {
	const out: string[] = [];
	for (const m of [p.model, ...(p.examples ?? []).map((e) => e.model)]) if (m && !out.includes(m)) out.push(m);
	return out;
}
