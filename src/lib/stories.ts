/**
 * Every story, one card each (`/stories`). Three stories are told over several books (Heewon,
 * 2026-12-29): Samhan, all of Korea's history; Huaxia, the Chinese ones; YHWH, the Bible. Each has a
 * page of its own (`/stories/samhan`). The rest open straight into their outline.
 */
import { EPISODE_TOTAL } from '$lib/episodeDirectory';
import { episodeCount, heroStill, OUTLINES } from '$lib/outlines';
import type { Outline } from '$lib/outlines/types';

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
	/** Only a short outline so far, with no episodes. */
	sketch?: boolean;
	/** `at` is how far down the poster the picture is cropped, in %. */
	cover?: { src: string; alt: string; at?: number };
	/** With no picture yet: whose story it is, in their own letters, where the picture would be. */
	script?: { text: string; lang: string };
};

/** Books whose poster is a tall cover, and the ones with no poster of their own. */
const COVERS: Record<string, { src?: string; alt?: string; at: number }> = {
	reignmaker: { src: '/cover_bangwon.png', alt: 'Young Yi Bang-won in a blue coat, arms folded, under the title 태종대왕', at: 36 },
	'small-seed': { at: 55 }
};

/** Where the figure stands in each poster. */
const FACES: Record<string, { at: [number, number]; zoom: number }> = {
	chunchu: { at: [51, 0], zoom: 1.7 },
	xiangyu: { at: [50, 8], zoom: 1.9 },
	sijo: { at: [32, 4], zoom: 2.2 },
	shahanshah: { at: [42, 22], zoom: 2 },
	khagan: { at: [4, 0], zoom: 1.8 },
	kingdom: { at: [55, 35], zoom: 1.1 },
	'command-line': { at: [50, 20], zoom: 1.05 }
};

const SCRIPTS: Record<string, StoryBook['script']> = {
	prophets: { text: 'דניאל', lang: 'he' },
	son: { text: 'ישוע', lang: 'he' },
	apostles: { text: 'Πέτρος', lang: 'grc' }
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
		sketch: o.sketch,
		cover: cover.src ? { src: cover.src, alt: cover.alt ?? o.title, at: cover.at } : undefined,
		script: cover.src ? undefined : SCRIPTS[o.slug]
	};
};

/** A story told over several books. Its books are the outlines filed on the shelf of the same name. */
export type Saga = {
	slug: string;
	title: string;
	ko: string;
	line: string;
	lineKo: string;
	face: StoryCard['face'];
	books: StoryBook[];
	/** The id of the book the others lead into and out of, where one is the main one. */
	main?: string;
	/** The rooms of its world, where it has them. */
	rooms?: { href: string; en: string; ko: string; icon: string }[];
};

const booksOf = (shelf: string) => OUTLINES.filter((o) => o.shelf === shelf).map(bookOf);
const faceOf = (slug: string): StoryCard['face'] => {
	const still = heroStill(OUTLINES.find((o) => o.slug === slug)!);
	return still && { src: still.src, ...(FACES[slug] ?? { at: [50, 40], zoom: 1.5 }) };
};

export const SAGAS: Saga[] = [
	{
		slug: 'samhan',
		title: 'Samhan',
		ko: '삼한',
		line: 'Korea’s whole history as one story, from the first gods to a teacher who died in 1989.',
		lineKo: '태초의 신들부터 1989년에 떠난 한 스승까지, 한국의 역사 전체를 하나의 이야기로.',
		face: { src: '/album_sunduk.png', at: [44, 32], zoom: 2.6 },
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
			...booksOf('Samhan')
		],
		rooms: [
			{ href: '/wiki', en: 'Wiki', ko: '위키', icon: 'menu_book' },
			{ href: '/map', en: 'Map', ko: '지도', icon: 'map' },
			{ href: '/stage', en: '3D halls', ko: '3D 전시관', icon: 'view_in_ar' },
			{ href: '/timeline', en: 'Timeline', ko: '연표', icon: 'view_timeline' },
			{ href: '/characters', en: 'Characters', ko: '인물 관계도', icon: 'hub' },
			{ href: '/images', en: 'Images', ko: '그림', icon: 'photo_library' }
		]
	},
	{
		slug: 'huaxia',
		title: 'Huaxia',
		ko: '화하',
		line: 'China as one story, from the first hegemon of the Spring and Autumn to the founding of the Qing.',
		lineKo: '춘추의 첫 패자부터 청나라의 건국까지, 중국의 역사를 하나의 이야기로.',
		face: faceOf('chunchu'),
		books: booksOf('Huaxia')
	},
	{
		slug: 'yhwh',
		title: 'YHWH',
		ko: '야훼',
		line: 'The Bible’s history as one story, from the death of Moshe to the last apostle on his island.',
		lineKo: '모세의 죽음부터 섬에 홀로 남은 마지막 사도까지, 성경의 역사를 하나의 이야기로.',
		face: faceOf('kingdom'),
		books: booksOf('YHWH'),
		// Heewon, 2027-01-01: “Kingdom of YHWH” (main one)
		main: 'kingdom'
	}
];

const mainOf = (s: Saga) => s.books.find((b) => b.id === s.main);

export const sagaBySlug = (slug: string) => SAGAS.find((s) => s.slug === slug);
/** The story an outline is a book of, when it is one of several. */
export const sagaOf = (o: Outline) => SAGAS.find((s) => s.title === o.shelf);

export const STORIES: StoryCard[] = [
	...SAGAS.map(
		(s): StoryCard => ({
			slug: s.slug,
			title: s.title,
			ko: s.ko,
			when: mainOf(s) ? `${mainOf(s)!.title} and ${s.books.length - 1} more` : `${s.books.length} books`,
			whenKo: mainOf(s) ? `${mainOf(s)!.ko} 외 ${s.books.length - 1}권` : `책 ${s.books.length}권`,
			href: `/stories/${s.slug}`,
			face: s.face
		})
	),
	...OUTLINES.filter((o) => !sagaOf(o)).map(
		(o): StoryCard => ({
			slug: o.slug,
			title: o.title,
			ko: o.ko,
			when: o.years,
			whenKo: o.years,
			href: `/stories/${o.slug}`,
			face: faceOf(o.slug)
		})
	)
];
