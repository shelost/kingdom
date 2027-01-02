/**
 * Real places in the wiki, grounded in the real world: photographs of the site as it is now (and of any
 * reconstruction, replica or ruin), official websites, and a list of sources. Built by `scripts/research/`
 * from Wikipedia, Wikidata and Wikimedia Commons; every photo carries its author and licence.
 * Files live in `static/places/`. Keyed by place id, or tomb id for a tomb's own page (`tomb-<id>`).
 */
import ground from '$world/map/baked/place-ground';

export type GroundPhotoKind = 'today' | 'ruin' | 'reconstruction' | 'replica' | 'aerial';
export type GroundPhoto = {
	src: string;
	w: number;
	h: number;
	kind: GroundPhotoKind;
	caption: string;
	captionKo?: string;
	/** author, as Commons gives it */
	credit: string;
	license: string;
	/** the Commons file page */
	url: string;
};
export type GroundLinkKind = 'official' | 'wikipedia' | 'wikipedia-ko' | 'wikidata' | 'commons' | 'unesco' | 'text';
export type GroundLink = { kind: GroundLinkKind; label: string; url?: string };
export type Ground = { photos: GroundPhoto[]; links: GroundLink[] };

const DATA = (ground ?? {}) as unknown as Record<string, Ground>;

export const GROUND_KIND_LABEL: Record<GroundPhotoKind, { en: string; ko: string }> = {
	today: { en: 'Today', ko: '오늘의 모습' },
	ruin: { en: 'The ruins', ko: '유적' },
	reconstruction: { en: 'Reconstruction', ko: '복원' },
	replica: { en: 'Replica', ko: '재현' },
	aerial: { en: 'From above', ko: '위에서' }
};

/** The grounding for a wiki entry (a place, or a tomb's page `tomb-<id>`), if it has any. */
export function groundOf(entryId: string): Ground | undefined {
	return DATA[entryId.startsWith('tomb-') ? entryId.slice(5) : entryId];
}
