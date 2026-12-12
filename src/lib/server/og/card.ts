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
/** Stele comes in six files; satori takes one font per name, so each file has its own. */
export const STELE_FILES = 6;
const STELE = Array.from({ length: STELE_FILES }, (_, i) => `Stele ${i}`).join(', ');

/** Pictures wider than this fill the card; narrower ones stand as a portrait. */
const BACKDROP_RATIO = 1.2;

export function cardLayout(spec: CardSpec): 'backdrop' | 'portrait' | 'plain' {
	if (!spec.image) return 'plain';
	return spec.image.width / spec.image.height >= BACKDROP_RATIO ? 'backdrop' : 'portrait';
}

/** Shrink the title so a long one still fits its column on at most two lines. */
function titleSize(title: string, column: number): number {
	const perLine = (size: number) => column / (size * 0.52);
	for (const size of [92, 80, 68, 58, 50]) if (title.length <= perLine(size) * 1.9) return size;
	return 44;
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
	const size = titleSize(spec.title, column);
	const hanjaFamily = spec.hanjaFace === 'stele' ? `${STELE}, Noto Serif KR` : KOREAN;
	return h(
		'div',
		{ display: 'flex', flexDirection: 'column', width: column },
		spec.kicker &&
			h(
				'div',
				{ display: 'flex', alignItems: 'center', marginBottom: 18 },
				h('div', { display: 'flex', width: 34, height: 3, backgroundColor: spec.color, marginRight: 14 }),
				h(
					'div',
					{ fontFamily: SERIF, fontSize: 21, fontWeight: 600, color: GOLD, letterSpacing: 4.5 },
					clip(spec.kicker.toUpperCase(), 46)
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
					fontSize: 25,
					fontStyle: 'italic',
					fontWeight: 400,
					color: 'rgba(255,255,255,0.8)',
					lineHeight: 1.38,
					marginTop: 22,
					textShadow: '0 1px 12px rgba(0,0,0,0.6)'
				},
				clip(spec.line, Math.round(column / 4.3))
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
		column(spec, 640),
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
		column(spec, 590),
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
		column(spec, 700),
		edge(spec.color)
	);
}

export function cardTree(spec: CardSpec): Node {
	const layout = cardLayout(spec);
	if (layout === 'backdrop') return backdrop(spec, spec.image!);
	if (layout === 'portrait') return portrait(spec, spec.image!);
	return plain(spec);
}
