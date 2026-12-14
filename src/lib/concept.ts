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

/**
 * What the likes have in common, read off the liked images on 2026-12-14.
 * A reading of the picks, not rules Heewon stated; see docs/brain/art/concept-gallery.md.
 */
export const CONCEPT_LIKES: { en: string; ko: string }[] = [
	{
		en: 'A person in a quiet, loaded moment: kneeling, praying, glancing back, lifting someone’s helmet.',
		ko: '조용하지만 무거운 순간의 사람. 무릎 꿇고, 빌고, 뒤돌아보고, 남의 투구를 벗기는.'
	},
	{
		en: 'One strong light for the eye to go to: a low sun, the moon, a shaft of light, a lantern, a glowing blade.',
		ko: '눈이 가는 강한 빛 하나. 낮은 해, 달, 빛줄기, 등불, 빛나는 칼날.'
	},
	{
		en: 'A small figure in a wide frame, with a lot of sky, mist or dark around them.',
		ko: '넓은 화면 속 작은 사람. 둘레에는 하늘과 안개와 어둠이 넉넉하다.'
	},
	{
		en: 'Cold teal or night blue against a red or gold costume, or warm gold backlight with red.',
		ko: '차가운 청록이나 밤의 푸른빛 위에 붉거나 금빛인 옷, 아니면 따뜻한 금빛 역광에 붉은색.'
	},
	{
		en: 'Clean anime shading with haze, snow, embers and film grain. Rougher painted stills are welcome too.',
		ko: '깔끔한 애니메이션 명암에 안개, 눈, 불티, 필름 입자. 거칠게 칠한 그림도 좋다.'
	},
	{
		en: 'A relic works best in the dark, lit by its own light.',
		ko: '보물은 어둠 속에서, 제 빛으로 드러날 때 가장 좋다.'
	}
];
