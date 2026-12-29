/**
 * Every story, one card each (`/stories`). All of Korea's history is a single story, the Samhan
 * Cycle (Heewon, 2026-12-29): its books, from King for All to Seed, stand on its own page
 * (`/stories/samhan-cycle`). Every other story opens straight into its outline.
 */
import { EPISODE_TOTAL } from '$lib/episodeDirectory';
import { episodeCount, heroStill, OUTLINES } from '$lib/outlines';
import type { Outline } from '$lib/outlines/types';

/** The outlines' shelf whose books together make the Samhan Cycle. */
export const CYCLE_SHELF = 'Samhan';

export type StoryCard = {
	slug: string;
	title: string;
	ko: string;
	/** The one line under the name. */
	when: string;
	whenKo: string;
	href: string;
	/** Cropped to a circle around the figure at `at` (percent from the left and top), `zoom` times closer. */
	face?: { src: string; at: [number, number]; zoom: number };
};

export type StoryBook = {
	id: string;
	title: string;
	ko: string;
	tagline: string;
	taglineKo?: string;
	years: string;
	episodes: number;
	href: string;
	accent: string;
	/** `at` is how far down the poster the picture is cropped, in %. */
	cover?: { src: string; alt: string; at?: number };
};

/** Books whose poster is a tall cover, and the ones with no poster of their own. */
const COVERS: Record<string, { src?: string; alt?: string; at: number }> = {
	reignmaker: { src: '/cover_bangwon.png', alt: 'Young Yi Bang-won in a blue coat, arms folded, under the title 태종대왕', at: 36 },
	'small-seed': { at: 78 }
};

/** Where the figure stands in each poster. */
const FACES: Record<string, { at: [number, number]; zoom: number }> = {
	chunchu: { at: [51, 0], zoom: 1.7 },
	xiangyu: { at: [50, 8], zoom: 1.9 },
	sijo: { at: [32, 4], zoom: 2.2 },
	shahanshah: { at: [42, 22], zoom: 2 },
	khagan: { at: [4, 0], zoom: 1.8 },
	'lord-and-shepherd': { at: [46, 0], zoom: 1.8 },
	kings: { at: [55, 35], zoom: 1.1 },
	'command-line': { at: [50, 20], zoom: 1.05 }
};

const bookOf = (o: Outline): StoryBook => {
	const cover = { ...heroStill(o), ...COVERS[o.slug] };
	return {
		id: o.slug,
		title: o.title,
		ko: o.ko,
		tagline: o.tagline,
		years: o.years,
		episodes: episodeCount(o),
		href: `/stories/${o.slug}`,
		accent: o.accent,
		cover: cover.src ? { src: cover.src, alt: cover.alt ?? o.title, at: cover.at } : undefined
	};
};

export const SAMHAN_CYCLE = {
	slug: 'samhan-cycle',
	title: 'The Samhan Cycle',
	ko: '삼한록',
	line: 'Korea’s whole history as one story, from the first gods to a teacher who died in 1989.',
	lineKo: '태초의 신들부터 1989년에 떠난 한 스승까지, 한국의 역사 전체를 하나의 이야기로.',
	books: [
		{
			id: 'king-for-all',
			title: 'King for All',
			ko: '삼한왕검',
			tagline: 'The chronicle, from the myths through the unification wars.',
			taglineKo: '신화에서 통일 전쟁까지의 연대기.',
			years: 'The myths – 698',
			episodes: EPISODE_TOTAL,
			href: '/books',
			accent: '#9a2b3a',
			cover: { src: '/album_sunduk.png', alt: 'Queen Sunduk under the title 삼한왕검', at: 4 }
		},
		...OUTLINES.filter((o) => o.shelf === CYCLE_SHELF).map(bookOf)
	] as StoryBook[],
	/** The rooms of its world. */
	rooms: [
		{ href: '/wiki', en: 'Wiki', ko: '위키', icon: 'menu_book' },
		{ href: '/map', en: 'Map', ko: '지도', icon: 'map' },
		{ href: '/stage', en: '3D halls', ko: '3D 전시관', icon: 'view_in_ar' },
		{ href: '/timeline', en: 'Timeline', ko: '연표', icon: 'view_timeline' },
		{ href: '/characters', en: 'Characters', ko: '인물 관계도', icon: 'hub' },
		{ href: '/images', en: 'Images', ko: '그림', icon: 'photo_library' }
	]
} as const;

export const STORIES: StoryCard[] = [
	{
		slug: SAMHAN_CYCLE.slug,
		title: SAMHAN_CYCLE.title,
		ko: SAMHAN_CYCLE.ko,
		when: `${SAMHAN_CYCLE.books.length} books`,
		whenKo: `책 ${SAMHAN_CYCLE.books.length}권`,
		href: `/stories/${SAMHAN_CYCLE.slug}`,
		face: { src: '/album_sunduk.png', at: [44, 32], zoom: 2.6 }
	},
	...OUTLINES.filter((o) => o.shelf !== CYCLE_SHELF).map((o): StoryCard => {
		const still = heroStill(o);
		return {
			slug: o.slug,
			title: o.title,
			ko: o.ko,
			when: o.years,
			whenKo: o.years,
			href: `/stories/${o.slug}`,
			face: still && { src: still.src, ...(FACES[o.slug] ?? { at: [50, 40], zoom: 1.5 }) }
		};
	})
];
