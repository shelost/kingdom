/**
 * The share card: the 1200×630 picture a link shows when it is posted on X, KakaoTalk,
 * iMessage, Slack or Discord. One layout for every kind of page, in three forms:
 *
 * - `backdrop`: a wide still fills the card and the words sit on its dark left side (episodes, places);
 * - `portrait`: a tall portrait stands on the right on its kingdom's colour (people, gods, relics);
 * - `plain`: no picture, the seal alone (a page with no art, or a picture that failed to load).
 *
 * This file only describes the card as a tree of boxes for satori (flexbox, no grid, every
 * box with more than one child `display: flex`). `render.ts` turns the tree into a PNG.
 * The rules for what may appear on a card are in `docs/brain/working/share-cards.md`.
 */

import { PRINT_FILES } from './hanja';

/**
 * Raise this when the layout or its fonts change. It is part of every card's address, so the
 * cards the CDN and the chat apps already hold are drawn again instead of kept for a week.
 */
export const CARD_DRAWING = 2;

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

/** A picture already fetched, as a data URI with its real size. */
export type CardImage = { data: string; width: number; height: number };

export type CardSpec = {
	/** Small caps above the title: `CHAPTER 1 · 632`, `GOD · SUN`. */
	kicker?: string;
	title: string;
	korean?: string;
	hanja?: string;
	/** Samhan hanja are set in Stele, Tang and Yamato in the printed face (brain: Stele). */
	hanjaFace?: 'stele' | 'print';
	/** One sentence under the names. */
	line?: string;
	/** The kingdom's or the page's colour. */
	color: string;
	image?: CardImage;
	/** The seal (samhan_logo.png, black ink on clear), drawn white through a mask. */
	seal?: string;
};

type Style = Record<string, string | number>;
type Node = { type: string; props: { style?: Style; children?: Child | Child[]; [k: string]: unknown } };
type Child = Node | string | null | undefined | false;

function h(type: string, style: Style, ...children: Child[]): Node {
	const kids = children.filter((c): c is Node | string => c !== null && c !== undefined && c !== false);
	return { type, props: { style, children: kids.length === 1 ? kids[0] : kids } };
}

function img(src: string, width: number, height: number, style: Style): Node {
	return { type: 'img', props: { src, width, height, style } };
}

const INK = '#0b0a09';
const GOLD = '#d8b26a';
const SERIF = 'Platypi, Noto Serif KR';
const KOREAN = 'Noto Serif KR, Platypi';
/** Stele comes in seven files; satori takes one font per name, so each file has its own. */
export const STELE_FILES = 7;
const STELE = Array.from({ length: STELE_FILES }, (_, i) => `Stele ${i}`).join(', ');
/** The printed face's hanja come in files too (`hanja.ts`); the route names them `Hanja 0`, `Hanja 1`, … */
const PRINT = Array.from({ length: PRINT_FILES }, (_, i) => `Hanja ${i}`).join(', ');

/** The width of the words' column in each form of the card. */
const COLUMN = { backdrop: 640, portrait: 590, plain: 700 } as const;

/** Pictures wider than this fill the card; narrower ones stand as a portrait. */
const BACKDROP_RATIO = 1.2;

export function cardLayout(spec: CardSpec): 'backdrop' | 'portrait' | 'plain' {
	if (!spec.image) return 'plain';
	return spec.image.width / spec.image.height >= BACKDROP_RATIO ? 'backdrop' : 'portrait';
}

/* ————— fitting the words —————
 * satori lays the text out, but only after the sizes are chosen, so the sizes are chosen here
 * from estimates of each face's width. They lean wide: a line that is guessed to wrap and does
 * not costs a little air; one that wraps unguessed climbs into the seal.
 */

/** Lines a text takes in `width` px at `perChar` px a character, breaking at spaces. */
function lineCount(text: string, width: number, perChar: number): number {
	const fits = Math.max(1, Math.floor(width / perChar));
	let lines = 1;
	let used = 0;
	for (const word of text.split(/\s+/).filter(Boolean)) {
		if (word.length > fits) {
			lines += (used ? 1 : 0) + Math.ceil(word.length / fits) - 1;
			used = word.length % fits || fits;
		} else if (used && used + 1 + word.length > fits) {
			lines += 1;
			used = word.length;
		} else {
			used += (used ? 1 : 0) + word.length;
		}
	}
	return lines;
}

const KICKER_BAR = 34 + 14;
const KICKER_SIZES = [
	{ size: 21, spacing: 4.5 },
	{ size: 18, spacing: 3.8 },
	{ size: 16, spacing: 3.2 }
];
const kickerChar = (k: { size: number; spacing: number }) => k.size * 0.64 + k.spacing;

/** The kicker stays on one line: a long one is set smaller, then cut. */
function kickerType(text: string, column: number): { size: number; spacing: number; text: string } {
	const room = column - KICKER_BAR;
	const upper = text.replace(/\s+/g, ' ').trim().toUpperCase();
	for (const k of KICKER_SIZES) if (upper.length * kickerChar(k) <= room) return { ...k, text: upper };
	const smallest = KICKER_SIZES[KICKER_SIZES.length - 1];
	return { ...smallest, text: clip(upper, Math.floor(room / kickerChar(smallest))) };
}

const TITLE_SIZES = [92, 80, 68, 58, 50, 44];
const TITLE_CHAR = 0.6;
const LINE_SIZE = 25;
const LINE_CHAR = LINE_SIZE * 0.49;
const lineMax = (column: number) => Math.round(column / 4.3);

/** The column's height, less the seal, the address and the least air between seal and words. */
const WORDS_ROOM = CARD_HEIGHT - 48 - 40 - 58 - 24 - (26 + 24);

/** How tall the words stand with the title at `size`. */
function wordsHeight(spec: CardSpec, column: number, size: number): number {
	let height = lineCount(clip(spec.title, 64), column, size * TITLE_CHAR) * size * 1.04;
	if (spec.kicker) height += 21 * 1.25 + 18;
	if (spec.korean || spec.hanja) height += 16 + 38 * 1.25;
	if (spec.line) height += 22 + lineCount(clip(spec.line, lineMax(column)), column, LINE_CHAR) * LINE_SIZE * 1.38;
	return height;
}

/** The largest title that keeps to two lines and leaves the whole block clear of the seal. */
export function titleSize(spec: CardSpec, column: number): number {
	for (const size of TITLE_SIZES) {
		if (lineCount(clip(spec.title, 64), column, size * TITLE_CHAR) <= 2 && wordsHeight(spec, column, size) <= WORDS_ROOM) return size;
	}
	return TITLE_SIZES[TITLE_SIZES.length - 1];
}

/** Whether the words fit under the seal at the size chosen for them (the tests hold every card to this). */
export function wordsFit(spec: CardSpec): boolean {
	const column = COLUMN[cardLayout(spec)];
	return wordsHeight(spec, column, titleSize(spec, column)) <= WORDS_ROOM;
}

function clip(text: string, max: number): string {
	const t = text.replace(/\s+/g, ' ').trim();
	if (t.length <= max) return t;
	const cut = t.slice(0, max - 1);
	return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 24)).replace(/[\s,;:.—–-]+$/, '')}…`;
}

function brand(seal: string | undefined): Node {
	return h(
		'div',
		{ display: 'flex', alignItems: 'center' },
		seal &&
			h('div', {
				display: 'flex',
				width: 58,
				height: 58,
				marginRight: 16,
				backgroundColor: '#ffffff',
				maskImage: `url(${seal})`,
				maskSize: '58px 58px',
				maskRepeat: 'no-repeat'
			}),
		h(
			'div',
			{ display: 'flex', flexDirection: 'column' },
			h('div', { fontFamily: SERIF, fontSize: 25, fontWeight: 600, color: '#ffffff', letterSpacing: 0.4 }, 'King for All'),
			h('div', { fontFamily: KOREAN, fontSize: 17, fontWeight: 700, color: 'rgba(255,255,255,0.66)', letterSpacing: 5, marginTop: 2 }, '삼한왕검')
		)
	);
}

function words(spec: CardSpec, column: number): Node {
	const size = titleSize(spec, column);
	const kicker = spec.kicker ? kickerType(spec.kicker, column) : undefined;
	// a character Stele does not have, and every Tang or Yamato one, is set in the printed face
	const hanjaFamily = spec.hanjaFace === 'stele' ? `${STELE}, ${PRINT}, Noto Serif KR` : `${PRINT}, Noto Serif KR`;
	return h(
		'div',
		{ display: 'flex', flexDirection: 'column', width: column },
		kicker &&
			h(
				'div',
				{ display: 'flex', alignItems: 'center', marginBottom: 18 },
				h('div', { display: 'flex', width: 34, height: 3, backgroundColor: spec.color, marginRight: 14 }),
				h(
					'div',
					{ fontFamily: SERIF, fontSize: kicker.size, fontWeight: 600, color: GOLD, letterSpacing: kicker.spacing, whiteSpace: 'nowrap' },
					kicker.text
				)
			),
		h(
			'div',
			{
				fontFamily: SERIF,
				fontSize: size,
				fontWeight: 600,
				color: '#ffffff',
				lineHeight: 1.04,
				letterSpacing: -size * 0.018,
				textShadow: '0 2px 24px rgba(0,0,0,0.55)'
			},
			clip(spec.title, 64)
		),
		(spec.korean || spec.hanja) &&
			h(
				'div',
				{ display: 'flex', alignItems: 'baseline', marginTop: 16 },
				spec.korean &&
					h('div', { fontFamily: KOREAN, fontSize: 38, fontWeight: 700, color: 'rgba(255,255,255,0.92)', marginRight: 18 }, clip(spec.korean, 22)),
				spec.hanja && h('div', { fontFamily: hanjaFamily, fontSize: 34, fontWeight: 700, color: GOLD }, clip(spec.hanja, 12))
			),
		spec.line &&
			h(
				'div',
				{
					fontFamily: SERIF,
					fontSize: LINE_SIZE,
					fontStyle: 'italic',
					fontWeight: 400,
					color: 'rgba(255,255,255,0.8)',
					lineHeight: 1.38,
					marginTop: 22,
					textShadow: '0 1px 12px rgba(0,0,0,0.6)'
				},
				clip(spec.line, lineMax(column))
			)
	);
}

function address(): Node {
	return h('div', { fontFamily: SERIF, fontSize: 19, fontWeight: 400, color: 'rgba(255,255,255,0.62)', letterSpacing: 1.2 }, 'kingforall.com');
}

/** The left column: seal at the top, the words at the bottom, the address under them. */
function column(spec: CardSpec, width: number): Node {
	return h(
		'div',
		{
			display: 'flex',
			flexDirection: 'column',
			justifyContent: 'space-between',
			position: 'absolute',
			left: 68,
			top: 48,
			width,
			height: CARD_HEIGHT - 48 - 40
		},
		brand(spec.seal),
		h('div', { display: 'flex', flexDirection: 'column' }, words(spec, width), h('div', { display: 'flex', marginTop: 26 }, address()))
	);
}

/** The kingdom's colour down the left edge: the one mark every card shares. */
function edge(color: string): Node {
	return h('div', { display: 'flex', position: 'absolute', left: 0, top: 0, width: 12, height: CARD_HEIGHT, backgroundColor: color });
}

function fill(style: Style, ...children: Child[]): Node {
	return h('div', { display: 'flex', position: 'absolute', left: 0, top: 0, width: CARD_WIDTH, height: CARD_HEIGHT, ...style }, ...children);
}

function backdrop(spec: CardSpec, image: CardImage): Node {
	return h(
		'div',
		{ display: 'flex', position: 'relative', width: CARD_WIDTH, height: CARD_HEIGHT, backgroundColor: INK },
		img(image.data, CARD_WIDTH, CARD_HEIGHT, { position: 'absolute', left: 0, top: 0, objectFit: 'cover' }),
		fill({ backgroundImage: 'linear-gradient(90deg, rgba(11,10,9,0.94) 0%, rgba(11,10,9,0.8) 34%, rgba(11,10,9,0.28) 62%, rgba(11,10,9,0) 82%)' }),
		fill({ backgroundImage: 'linear-gradient(0deg, rgba(11,10,9,0.72) 0%, rgba(11,10,9,0) 46%)' }),
		column(spec, COLUMN.backdrop),
		edge(spec.color)
	);
}

function portrait(spec: CardSpec, image: CardImage): Node {
	const panel = 470;
	// a portrait is cut at the chest, never through the face: its top stays in the frame
	const height = Math.max(CARD_HEIGHT, Math.round((panel * image.height) / image.width));
	return h(
		'div',
		{ display: 'flex', position: 'relative', width: CARD_WIDTH, height: CARD_HEIGHT, backgroundColor: INK },
		h(
			'div',
			{
				display: 'flex',
				position: 'absolute',
				left: CARD_WIDTH - panel,
				top: 0,
				width: panel,
				height: CARD_HEIGHT,
				overflow: 'hidden',
				backgroundColor: spec.color,
				backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(0,0,0,0.3) 100%)'
			},
			img(image.data, panel, height, { position: 'absolute', left: 0, top: 0, objectFit: 'cover' })
		),
		h('div', {
			display: 'flex',
			position: 'absolute',
			left: CARD_WIDTH - panel,
			top: 0,
			width: 150,
			height: CARD_HEIGHT,
			backgroundImage: 'linear-gradient(90deg, rgba(11,10,9,1) 0%, rgba(11,10,9,0) 100%)'
		}),
		column(spec, COLUMN.portrait),
		edge(spec.color)
	);
}

function plain(spec: CardSpec): Node {
	return h(
		'div',
		{ display: 'flex', position: 'relative', width: CARD_WIDTH, height: CARD_HEIGHT, backgroundColor: INK },
		fill({ backgroundImage: `linear-gradient(120deg, rgba(11,10,9,0) 40%, ${spec.color} 160%)` }),
		spec.seal &&
			h('div', {
				display: 'flex',
				position: 'absolute',
				left: 690,
				top: 90,
				width: 450,
				height: 450,
				backgroundColor: 'rgba(255,255,255,0.09)',
				maskImage: `url(${spec.seal})`,
				maskSize: '450px 450px',
				maskRepeat: 'no-repeat'
			}),
		column(spec, COLUMN.plain),
		edge(spec.color)
	);
}

export function cardTree(spec: CardSpec): Node {
	const layout = cardLayout(spec);
	if (layout === 'backdrop') return backdrop(spec, spec.image!);
	if (layout === 'portrait') return portrait(spec, spec.image!);
	return plain(spec);
}
