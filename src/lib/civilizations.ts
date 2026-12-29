/**
 * Civilizations: whole worlds of people, wider than any one crown's borders. They share
 * `entity: 'nation'` with the kingdoms but list apart from them, in two rings counted from home.
 * Which pages are civilizations, their order and rings are the world's (`wiki/config.json`).
 */
import IDS from '$world/wiki/config/civilizations';
import RINGS from '$world/wiki/config/rings';
import RING_OF from '$world/wiki/by/ring';
import POLITIES from '$world/wiki/by/polities';
import FAMOUS from '$world/wiki/by/famous';

/** Page ids of the civilizations, in reading order. */
export const CIVILIZATION_IDS: readonly string[] = IDS ?? [];

export type LandRing = 'near' | 'far';
export const LAND_RINGS: Record<LandRing, { en: string; ko: string; ids: string[] }> = (() => {
	const ringOf = RING_OF as Record<string, LandRing>;
	const ring = (key: LandRing, en: string, ko: string) => ({
		...((RINGS?.[key] as { en: string; ko: string } | undefined) ?? { en, ko }),
		ids: CIVILIZATION_IDS.filter((id) => ringOf[id] === key)
	});
	return { near: ring('near', 'Near Lands', '가까운 나라'), far: ring('far', 'Far Lands', '먼 나라') };
})();

/** Polity pages that sit inside a civilization, in reading order. */
export const POLITIES_OF: Record<string, readonly string[]> = POLITIES;

/** `id` when the person has a page of their own. */
export type Famous = { en: string; ko: string; note: string; id?: string };
export const FAMOUS_OF: Record<string, readonly Famous[]> = FAMOUS;
