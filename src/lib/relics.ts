/** How a relic's name is set on its page: the thing in bold, whose it was in light type. */
import PLATES from '$world/wiki/by/plate';

/** One piece of a relic plate. */
export interface RelicSpan {
	text: string;
	/** Lighter possessor: English "of …", or the Korean stem before the object. */
	light?: boolean;
}

/** English, Korean, and hanja plates for one relic. Korean and hanja never insert a space. */
export interface RelicPlates {
	en: RelicSpan[];
	ko: RelicSpan[];
	/** Split only when both halves are hanja. Otherwise the page's hanja is whole. */
	hanja: RelicSpan[] | null;
}

export function relicPlates(id: string): RelicPlates | null {
	return (PLATES as Record<string, RelicPlates>)[id] ?? null;
}
