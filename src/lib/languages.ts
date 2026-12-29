/**
 * The language shelf: pages with `entity: 'language'`, each in three layers (what they really
 * spoke, the mouth the story gives them, the nearest thing alive today). The shelves are the world's.
 */
import SHELVES from '$world/wiki/config/languageShelves';

/** Where a language stands on the shelf; also the order of the sub-chips. */
export type LanguageShelf = string;

export const LANGUAGE_SHELVES: readonly { id: LanguageShelf; en: string; ko: string; sub: string; subKo: string; icon: string }[] =
	SHELVES ?? [];

export interface LanguageSpec {
	shelf: LanguageShelf;
	family: string;
	familyKo: string;
	/** How much is known of the tongue itself as the people spoke it then. */
	evidence: 'attested' | 'fragments' | 'unknown';
	/** `canon`: the author chose the story’s mouth; `proposed`: suggested, not agreed yet. Absent where no choice is made. */
	decision?: 'canon' | 'proposed';
	/** What the sources and scholars say they really spoke. */
	real: string;
	realKo: string;
	/** What the story gives their mouths. */
	mouth: string;
	mouthKo: string;
	/** The nearest living tongue or dialect and where. */
	modern: string;
	modernKo: string;
	/** Parts of the people and their place on today’s map. */
	variants?: { place: string; placeKo: string; modern: string; modernKo: string }[];
	/** How it was written, if it was. */
	script?: string;
	scriptKo?: string;
}
