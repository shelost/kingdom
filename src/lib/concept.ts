import raw from '$lib/data/concept.json';

/**
 * Concept art made in Midjourney: the images Heewon starred there, shown at `/concept`.
 * The list is `src/lib/data/concept.json`; the files are `static/concept/<file>`.
 * These are studies, not canon stills: nothing here feeds the chronicle or the wiki.
 */
export type ConceptKind = 'character' | 'scene';

export type ConceptArt = {
	/** Slug, unique: lower-case, hyphens, subject first (`yushin-oath-01`). */
	id: string;
	title: string;
	ko?: string;
	kind: ConceptKind;
	/** Who or what it shows, in words: "Kim Yushin", "Sabi at night". */
	subject: string;
	/** For a character: the id in `src/lib/people.ts`, when there is one. */
	person?: string;
	/** The story year the picture shows (negative for BC). Left out when it is not known. */
	year?: number;
	/** The chronicle episode it belongs to, by its English title in story.json: "Hwangsan Field". */
	episode?: string;
	/** File name inside `static/concept/`, once the image is saved there: `yushin-oath-01.jpg`. */
	file?: string;
	/** The public image URL it came from. Shown as it is until `file` is set, then kept as the source. */
	url?: string;
	/** `width / height`, so the grid holds the tile's shape before the image loads. */
	ratio?: number;
	/** Heewon's grade, 1 (weak) to 5 (the look to aim for). Set on the page by right-click; agents read it here. */
	grade?: 1 | 2 | 3 | 4 | 5;
	/** Removed from the page by Heewon. The entry and its file are kept, so the choice can be undone. */
	hidden?: boolean;
};

export const CONCEPT_KINDS: { id: ConceptKind; en: string; ko: string }[] = [
	{ id: 'character', en: 'Characters', ko: '인물' },
	{ id: 'scene', en: 'Scenes', ko: '장면' }
];

export const CONCEPT_ART = raw as ConceptArt[];

/** Where an entry's image is served from: the saved file if there is one, else its public URL. */
export function conceptSrc(a: ConceptArt): string | null {
	if (a.file) return `/concept/${a.file}`;
	return a.url ?? null;
}
