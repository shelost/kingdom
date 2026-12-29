/**
 * What a link to this site says about itself when it is shared or searched: the title and
 * line under a link on X, KakaoTalk, iMessage and Slack, the picture beside them (the share
 * card, `/og/…`), the address search engines should keep, and the sitemap.
 *
 * Every page has an answer. Episodes (`/read?ep=`), wiki profiles (`/wiki?id=`), stories and
 * games speak for themselves; every other page uses its own `<title>` and description, with a
 * card that carries its name from the nav.
 *
 * Server only: this reads the whole cast and every still. `hooks.server.ts` loads it when a
 * page is rendered, and the card route when a card is drawn; no page ships it.
 *
 * The rules (what a card may show, and what it must never show) are in
 * `docs/brain/working/share-cards.md`.
 */
import printCss from '@fontsource/noto-serif-kr/700.css?raw';
import { SITE_DESCRIPTION, SITE_NAME, SITE_NAME_KO, SITE_ORIGIN, SITE_TAGLINE } from '$lib/appInfo';
import { ART } from '$lib/games/art';
import { GAMES, gameById, gameHref } from '$lib/games/catalog';
import { NSFW_QUERY } from '$lib/nsfwUi.svelte';
import { OUTLINES, outlineBySlug } from '$lib/outlines';
import { SAGAS, sagaBySlug } from '$lib/stories';
import { byId, KINGDOMS, PROFILES, type Person } from '$lib/people';
import { entryPlace } from '$lib/places';
import { EP_QUERY, episodeQueryId, episodes, resolveEpisodeIndex, type EpisodeRef } from '$lib/reading.svelte';
import { SITE_LINKS, READ_PATH } from '$lib/siteLinks';
import { arcNumber, entryId, episodeChapterLabel, episodeNumber, isPrologue, type EntryWithImages } from '$lib/story';
import { STORY_FACTS } from '$lib/storyFacts';
import steleCss from '$lib/styles/stele-font.css?raw';
import { CARD_DRAWING } from './og/card';
import { hanjaDrawable } from './og/hanja';
import { chapters } from '$lib/storyWithImages';
import { episodeThumbnail, storyStills } from '$lib/thumbnail.svelte';
import { arcLabelAt, chapterHeadedBy, chapterNumberOf } from '$lib/tocTree';

/** The words and picture of one card, before the picture is fetched (`og/card.ts` draws it). */
export type CardPlan = {
	kicker?: string;
	title: string;
	korean?: string;
	hanja?: string;
	hanjaFace?: 'stele' | 'print';
	line?: string;
	color: string;
	/** Site path or absolute URL of the picture. Our own art only. */
	art?: string;
};

export type Share = {
	/** `og:title`: the name alone, without the site's. */
	title: string;
	description: string;
	/** Path and query of the address to keep, without the origin. */
	path: string;
	/** Path of the card picture. */
	card: string;
	cardAlt: string;
	type: 'website' | 'article' | 'profile';
	/** False keeps the page out of search results. */
	index: boolean;
	/** schema.org records for search engines. */
	jsonLd: object[];
};

const GOLD = '#d8b26a';

/** Pages for the author, not for readers: kept out of search and off the sitemap. */
const STUDIO = /^\/(edit|grade|dashboard|widgets|directory|lab|images\/edit)(\/|$)/;
/** Pages drawn inside another page. */
const EMBEDS = /\/embed\/?$/;
/** The encyclopedia look-alikes wear another site's name in their title. */
const LOOKALIKES = /^\/(wikipedia|namuwiki)(\/|$)/;

export function indexable(path: string): boolean {
	return !STUDIO.test(path) && !EMBEDS.test(path) && !LOOKALIKES.test(path) && !path.startsWith('/api/') && !path.startsWith('/og/');
}

/* ————— small helpers ————— */

function hash(text: string): string {
	let h = 2166136261;
	for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
	return (h >>> 0).toString(36);
}

/** The card's address. `v` changes when its words, its picture or the drawing itself do, so a stale card is never kept. */
function cardPath(kind: string, id: string, plan: CardPlan): string {
	const file = id ? `/og/${kind}/${encodeURIComponent(id)}.jpg` : `/og/${kind}.jpg`;
	return `${file}?v=${hash(`${CARD_DRAWING}${JSON.stringify(plan)}`)}`;
}

/** At most `max` characters: whole sentences when at least one fits, else cut at a word. */
function sentence(text: string | undefined, max = 200): string {
	const t = (text ?? '').replace(/`/g, '').replace(/\s+/g, ' ').trim();
	if (t.length <= max) return t;
	let whole = '';
	for (const part of t.match(/[^.!?…]+[.!?…]+["”’)]*\s*/g) ?? []) {
		if ((whole + part).trimEnd().length > max) break;
		whole += part;
	}
	if (whole.trim().length >= 24) return whole.trim();
	const cut = t.slice(0, max - 1);
	return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 30)).replace(/[\s,;:—–-]+$/, '')}…`;
}

/** An episode's year as the timeline prints it: `-37` → `37 BC`, `−59–−38` → `59–38 BC`. */
function yearText(year: string | undefined): string {
	return (year ?? '').replace(/[-−](\d+)/g, '$1 BC').replace(/(\d+) BC([–-])(\d+ BC)/, '$1$2$3');
}

function both(en: string, ko?: string): string {
	return ko && ko !== en ? `${en} ${ko}` : en;
}

function withoutCacheKey(src: string): string {
	return src.replace(/([?&])v=[^&]*(&|$)/, (_, lead, tail) => (tail ? lead : '')).replace(/[?&]$/, '');
}

/* ————— the site and its plain pages ————— */

/** The paintings a plain page's card may stand on: the story's notable stills, intimate ones never among them. */
const BACKDROPS = (() => {
	let list: string[] | null = null;
	return () => (list ??= storyStills(36).map((t) => withoutCacheKey(t.src)));
})();

function backdropFor(key: string): string | undefined {
	const list = BACKDROPS();
	return list.length ? list[parseInt(hash(key), 36) % list.length] : undefined;
}

/**
 * The still on the site's own card: two figures on a height, looking out over Seorabeol at dusk.
 * The whole country is in it and nobody's story is. Change the id to change the card.
 */
const SITE_STILL = 'seorabeol-panorama';

function siteArt(): string | undefined {
	for (const ch of chapters) {
		for (const entry of ch.entries) {
			const slot = entry.images.find((s) => s.id === SITE_STILL);
			if (slot && !slot.nsfw && !slot.hidden) return withoutCacheKey(slot.tempImage ?? slot.src ?? '') || undefined;
		}
	}
	return BACKDROPS()[0];
}

function sitePlan(): CardPlan {
	return { title: SITE_NAME, korean: SITE_NAME_KO, hanja: '三韓王儉', hanjaFace: 'stele', line: SITE_TAGLINE, color: GOLD, art: siteArt() };
}

/** The nav entry a path belongs to (`/map/greece` → Map). */
function linkFor(path: string) {
	return SITE_LINKS.filter((l) => l.href !== '/' && (path === l.href || path.startsWith(`${l.href}/`))).sort(
		(a, b) => b.href.length - a.href.length
	)[0];
}

function pagePlan(key: string): CardPlan | null {
	const link = SITE_LINKS.find((l) => l.href === `/${key}`);
	if (!link || link.href === '/') return null;
	return { kicker: SITE_NAME, title: link.label, korean: link.ko, line: SITE_TAGLINE, color: GOLD, art: backdropFor(link.href) };
}

/* ————— episodes ————— */

type EpisodeInfo = { ref: EpisodeRef; plan: CardPlan; title: string; korean?: string; description: string; number: string };

function entryColor(entry: EntryWithImages): string {
	const side = entryPlace(entry)?.side;
	return (side && KINGDOMS[side]?.color) || GOLD;
}

function firstArt(chapterIndex: number, from = 0): string | undefined {
	const ch = chapters[chapterIndex];
	for (const entry of ch?.entries.slice(from) ?? []) {
		const thumb = episodeThumbnail(entry, entryId(ch.id, entry.title));
		if (thumb) return withoutCacheKey(thumb.src);
	}
	return undefined;
}

function episodeInfo(ref: EpisodeRef): EpisodeInfo | null {
	const ch = chapters[ref.chapterIndex];
	if (!ch) return null;
	if (ref.kind === 'entry') {
		const entry = ch.entries[ref.entryIndex];
		if (!entry) return null;
		const number = episodeNumber(ref.chapterIndex, ref.entryIndex);
		// the logline is the episode's hook and gives no outcome away; the opening line stands in for it
		const hook = entry.logline?.en || entry.tagline || STORY_FACTS.episodes[ref.id]?.synopsis.en || '';
		const label = episodeChapterLabel(number, false) || arcLabelAt(ref.chapterIndex);
		return {
			ref,
			number,
			title: entry.title,
			korean: entry.subtitle,
			description: sentence(hook) || SITE_DESCRIPTION,
			plan: {
				kicker: [label, yearText(entry.year)].filter(Boolean).join(' · '),
				title: entry.title,
				korean: entry.subtitle,
				line: sentence(hook, 150),
				color: entryColor(entry),
				art: firstArt(ref.chapterIndex, ref.entryIndex)
			}
		};
	}
	if (ref.kind === 'part') {
		return {
			ref,
			number: '',
			title: both(ch.part ?? 'Part', ch.partTitle),
			korean: ch.partKorean,
			description: SITE_DESCRIPTION,
			plan: {
				kicker: [ch.part, ch.range].filter(Boolean).join(' · '),
				title: ch.partTitle ?? ch.title,
				korean: ch.partKorean,
				hanja: ch.partHanja,
				hanjaFace: 'stele',
				line: SITE_TAGLINE,
				color: GOLD,
				art: firstArt(ref.chapterIndex)
			}
		};
	}
	if (ref.kind === 'arc') {
		return {
			ref,
			number: '',
			title: ch.title,
			korean: ch.korean,
			description: SITE_DESCRIPTION,
			plan: {
				kicker: [arcLabelAt(ref.chapterIndex), ch.range].filter(Boolean).join(' · '),
				title: ch.title,
				korean: ch.korean,
				hanja: ch.hanja,
				hanjaFace: 'stele',
				line: SITE_TAGLINE,
				color: GOLD,
				art: firstArt(ref.chapterIndex)
			}
		};
	}
	if (ref.kind === 'chapter') {
		const entry = ch.entries[ref.entryIndex];
		const head = entry && chapterHeadedBy(ch.id, entry.title);
		if (!entry || !head) return null;
		const n = chapterNumberOf(head);
		return {
			ref,
			number: '',
			title: head.label,
			korean: head.ko,
			description: SITE_DESCRIPTION,
			plan: {
				kicker: [ch.title, n ? `Chapter ${n}` : ''].filter(Boolean).join(' · '),
				title: head.label,
				korean: head.ko,
				line: SITE_TAGLINE,
				color: entryColor(entry),
				art: firstArt(ref.chapterIndex, ref.entryIndex)
			}
		};
	}
	return null;
}

function episodeById(id: string): EpisodeInfo | null {
	const ref = episodes[resolveEpisodeIndex(id)];
	return ref && ref.kind !== 'prologue' ? episodeInfo(ref) : null;
}

function episodeShare(info: EpisodeInfo, origin: string): Share {
	const { ref, plan } = info;
	const path = `${READ_PATH}?${EP_QUERY}=${encodeURIComponent(episodeQueryId(ref))}`;
	const ch = chapters[ref.chapterIndex];
	const url = SITE_ORIGIN + path;
	const card = cardPath('episode', ref.id, plan);
	const jsonLd: object[] = [];
	if (ref.kind === 'entry') {
		const arc = arcNumber(ref.chapterIndex);
		jsonLd.push({
			'@context': 'https://schema.org',
			'@type': 'Chapter',
			name: info.title,
			...(info.korean ? { alternateName: info.korean } : {}),
			...(info.number ? { position: Number(info.number) } : {}),
			description: info.description,
			url,
			image: origin + card,
			inLanguage: ['en', 'ko'],
			isPartOf: BOOK,
			author: AUTHOR
		});
		jsonLd.push({
			'@context': 'https://schema.org',
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_ORIGIN}/` },
				{
					'@type': 'ListItem',
					position: 2,
					name: isPrologue(ch) ? 'Prologue' : arc ? `Arc ${arc}: ${ch.title}` : ch.title,
					item: `${SITE_ORIGIN}/books`
				},
				{ '@type': 'ListItem', position: 3, name: info.title, item: url }
			]
		});
	}
	return {
		title: both(info.title, info.korean),
		description: info.description,
		path,
		card,
		cardAlt: `${both(info.title, info.korean)}: a still from ${SITE_NAME}`,
		type: 'article',
		index: true,
		jsonLd
	};
}

/* ————— wiki profiles ————— */

const ENTITY_LABEL: Partial<Record<NonNullable<Person['entity']>, string>> = {
	god: 'God',
	concept: 'Idea',
	organization: 'Order',
	tribe: 'People',
	group: 'Group',
	clan: 'Clan',
	nation: 'Nation',
	relationship: 'Bond',
	place: 'Place',
	sword: 'Blade',
	animal: 'Creature',
	flower: 'Flower',
	instrument: 'Instrument',
	clothing: 'Dress',
	relic: 'Relic',
	culture: 'Custom',
	event: 'Battle'
};

/** Hanja in a Tang or Yamato hand keep the printed face; the Samhan's are cut in Stele. */
const PRINT_HANDS: ReadonlySet<Person['kingdom']> = new Set(['tang', 'yamato']);

function profilePlan(p: Person): CardPlan {
	const kingdom = KINGDOMS[p.kingdom]?.label;
	const kind = p.entity ? ENTITY_LABEL[p.entity] : undefined;
	const kicker =
		p.entity === 'god'
			? ['God', p.realm?.en ?? p.title].filter(Boolean).join(' · ')
			: kind
				? [kind, p.kingdom !== 'other' ? kingdom : p.title].filter(Boolean).join(' · ')
				: (p.title ?? kingdom);
	return {
		kicker,
		title: p.name,
		korean: p.korean,
		hanja: p.hanja,
		hanjaFace: PRINT_HANDS.has(p.kingdom) ? 'print' : 'stele',
		// a profile marked as giving a later turn away keeps its line to itself
		line: p.spoiler ? (p.title === kicker ? undefined : p.title) : sentence(p.tagline, 150),
		color: p.color ?? KINGDOMS[p.kingdom]?.color ?? GOLD,
		// the portrait we painted; never a placeholder, a photograph or a still
		art: p.avatar
	};
}

function profileShare(p: Person): Share {
	const plan = profilePlan(p);
	const name = both(p.name, p.korean);
	return {
		title: `${name} · Wiki`,
		description: (p.spoiler ? '' : sentence(p.tagline)) || sentence([p.title, KINGDOMS[p.kingdom]?.label].filter(Boolean).join(', ')) || SITE_DESCRIPTION,
		path: `/wiki?id=${encodeURIComponent(p.id)}`,
		card: cardPath('wiki', p.id, plan),
		cardAlt: p.avatar ? `${name}, as painted for ${SITE_NAME}` : name,
		type: 'profile',
		index: true,
		jsonLd: []
	};
}

/* ————— stories and games ————— */

function storyPlan(slug: string): CardPlan | null {
	const saga = sagaBySlug(slug);
	if (saga)
		return {
			kicker: `${saga.books.length} books`,
			title: saga.title,
			korean: saga.ko,
			line: sentence(saga.line, 150),
			color: saga.books[0].accent,
			art: saga.face && withoutCacheKey(saga.face.src)
		};
	const o = outlineBySlug(slug);
	if (!o) return null;
	const still = o.images.find((s) => !s.nsfw && s.kind === 'poster') ?? o.images.find((s) => !s.nsfw);
	return {
		kicker: [o.badge ?? o.era, o.years].filter(Boolean).join(' · '),
		title: o.title,
		korean: o.ko,
		hanja: o.hanja,
		// only the Samhan shelf is in a Korean hand
		hanjaFace: o.shelf === 'Samhan' ? 'stele' : 'print',
		line: sentence(o.tagline || o.logline, 150),
		color: o.accent || GOLD,
		art: still && withoutCacheKey(still.src)
	};
}

function gamePlan(id: string): CardPlan | null {
	const g = gameById(id);
	if (!g || g.hidden) return null;
	return {
		kicker: `Game · ${g.genre.en}`,
		title: g.en,
		korean: g.ko,
		line: sentence(g.blurb.en, 150),
		color: GOLD,
		art: ART[g.id]?.hero
	};
}

/* ————— the card route's side ————— */

/** The plan behind a card address (`/og/<kind>/<id>.jpg`), or null when there is no such card. */
/** The faces a card's hanja may be set in: Stele for the Samhan, the printed face for all. */
function drawable(plan: CardPlan): boolean {
	if (!plan.hanja) return true;
	return plan.hanjaFace === 'stele' ? hanjaDrawable(plan.hanja, steleCss, printCss) : hanjaDrawable(plan.hanja, printCss);
}

function planFor(kind: string, id: string): CardPlan | null {
	if (kind === 'site') return sitePlan();
	if (kind === 'episode') return episodeById(id)?.plan ?? null;
	if (kind === 'wiki') {
		const p = byId.get(id);
		return p ? profilePlan(p) : null;
	}
	if (kind === 'story') return storyPlan(id);
	if (kind === 'game') return gamePlan(id);
	if (kind === 'page') return pagePlan(id);
	return null;
}

/** What the card of `kind` and `id` says. A hanja word the card's faces cannot draw is left off, never boxed. */
export function cardPlan(kind: string, id: string): CardPlan | null {
	const plan = planFor(kind, id);
	if (!plan || drawable(plan)) return plan;
	const { hanja, hanjaFace, ...rest } = plan;
	void hanja, hanjaFace;
	return rest;
}

/* ————— the page's side ————— */

const AUTHOR = { '@type': 'Person', name: 'Heewon Ahn' };
const BOOK = { '@type': 'Book', name: SITE_NAME, alternateName: SITE_NAME_KO, url: `${SITE_ORIGIN}/`, author: AUTHOR };

/** What the rendered page says of itself in its own `<head>`. */
export type PageHead = { title?: string; description?: string };

/** Everything a link to `url` should say. `head` is the page's own title and description. */
export function shareFor(url: URL, head: PageHead = {}): Share {
	const path = url.pathname.replace(/(.)\/$/, '$1');
	const origin = url.origin;
	// the intimate and edit views are the same page with more shown: never a page of their own in search
	const plainView = url.searchParams.get(NSFW_QUERY) !== 'true' && url.searchParams.get('edit') !== 'true';
	const index = indexable(path) && plainView;

	if (path === READ_PATH) {
		const info = episodeById(url.searchParams.get(EP_QUERY) ?? '');
		if (info) return { ...episodeShare(info, origin), index };
	}
	if (path === '/wiki') {
		const p = byId.get(url.searchParams.get('id') ?? '');
		if (p) return { ...profileShare(p), index: index && !p.retired };
	}
	const story = path.match(/^\/stories\/([^/]+)$/);
	if (story) {
		const plan = storyPlan(story[1]);
		const o = sagaBySlug(story[1]) ?? outlineBySlug(story[1]);
		if (plan && o) {
			return {
				title: `${both(o.title, o.ko)} · Stories`,
				description: sentence('line' in o ? o.line : o.logline) || SITE_DESCRIPTION,
				path,
				card: cardPath('story', o.slug, plan),
				cardAlt: `${both(o.title, o.ko)}: a story from ${SITE_NAME}`,
				type: 'article',
				index,
				jsonLd: []
			};
		}
	}
	const game = path.match(/^\/games\/([^/]+)$/);
	if (game) {
		const plan = gamePlan(game[1]);
		const g = gameById(game[1]);
		if (plan && g) {
			return {
				title: `${both(g.en, g.ko)} · Games`,
				description: sentence(g.blurb.en) || SITE_DESCRIPTION,
				path,
				card: cardPath('game', g.id, plan),
				cardAlt: `${both(g.en, g.ko)}: a game from ${SITE_NAME}`,
				type: 'website',
				index: index && g.status === 'ready',
				jsonLd: []
			};
		}
	}

	const home = path === '/';
	const link = home ? undefined : linkFor(path);
	const plan = link ? pagePlan(link.href.slice(1)) : null;
	const title = home ? both(SITE_NAME, SITE_NAME_KO) : (head.title?.replace(/\s*[·—|-]\s*King for All.*$/, '').trim() || link?.label || SITE_NAME);
	return {
		title,
		description: head.description || (home || title === SITE_NAME ? SITE_DESCRIPTION : `${title}. ${SITE_DESCRIPTION}`),
		path,
		card: plan && link ? cardPath('page', link.href.slice(1), plan) : cardPath('site', '', sitePlan()),
		cardAlt: `${title}: ${SITE_NAME} ${SITE_NAME_KO}`,
		type: 'website',
		index,
		jsonLd: home
			? [
					{
						'@context': 'https://schema.org',
						'@type': 'WebSite',
						name: SITE_NAME,
						alternateName: [SITE_NAME_KO, '三韓王儉'],
						url: `${SITE_ORIGIN}/`,
						description: SITE_DESCRIPTION,
						inLanguage: ['en', 'ko'],
						author: AUTHOR
					},
					{ '@context': 'https://schema.org', ...BOOK, description: SITE_DESCRIPTION, inLanguage: ['en', 'ko'], genre: ['Historical fiction', 'Mythology'] }
				]
			: []
	};
}

/* ————— the head ————— */

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (text: string) => text.replace(/[&<>"]/g, (c) => ESCAPES[c]);

function unescape(text: string): string {
	return text
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;/g, "'")
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&');
}

/** The page's own title and description, read out of the HTML it rendered. */
export function readHead(html: string): PageHead {
	const title = html.match(/<title>([\s\S]*?)<\/title>/)?.[1];
	const description = html.match(/<meta\s+name="description"\s+content="([^"]*)"/)?.[1];
	return {
		title: title ? unescape(title).replace(/\s+/g, ' ').trim() : undefined,
		description: description ? unescape(description).replace(/\s+/g, ' ').trim() : undefined
	};
}

/** The tags for `<head>`: description (when the page has none), canonical, Open Graph, the X card, schema.org. */
export function shareTags(share: Share, origin: string, hasDescription: boolean): string {
	const image = origin + share.card;
	const url = SITE_ORIGIN + share.path;
	const tags = [
		hasDescription ? '' : `<meta name="description" content="${esc(share.description)}" />`,
		share.index ? '' : '<meta name="robots" content="noindex" />',
		`<link rel="canonical" href="${esc(url)}" />`,
		`<meta property="og:site_name" content="${esc(`${SITE_NAME} ${SITE_NAME_KO}`)}" />`,
		`<meta property="og:type" content="${share.type}" />`,
		`<meta property="og:title" content="${esc(share.title)}" />`,
		`<meta property="og:description" content="${esc(share.description)}" />`,
		`<meta property="og:url" content="${esc(url)}" />`,
		`<meta property="og:image" content="${esc(image)}" />`,
		'<meta property="og:image:type" content="image/jpeg" />',
		'<meta property="og:image:width" content="1200" />',
		'<meta property="og:image:height" content="630" />',
		`<meta property="og:image:alt" content="${esc(share.cardAlt)}" />`,
		'<meta property="og:locale" content="en_US" />',
		'<meta property="og:locale:alternate" content="ko_KR" />',
		'<meta name="twitter:card" content="summary_large_image" />',
		`<meta name="twitter:title" content="${esc(share.title)}" />`,
		`<meta name="twitter:description" content="${esc(share.description)}" />`,
		`<meta name="twitter:image" content="${esc(image)}" />`,
		`<meta name="twitter:image:alt" content="${esc(share.cardAlt)}" />`,
		...share.jsonLd.map((record) => `<script type="application/ld+json">${JSON.stringify(record).replace(/</g, '\\u003c')}</script>`)
	];
	return tags.filter(Boolean).join('\n\t\t');
}

/** Add the share tags to a rendered page. A chunk without `</head>` passes through untouched. */
export function withShareTags(html: string, url: URL): string {
	const at = html.indexOf('</head>');
	if (at === -1) return html;
	const head = readHead(html.slice(0, at));
	const share = shareFor(url, head);
	return `${html.slice(0, at)}\t${shareTags(share, url.origin, !!head.description)}\n\t${html.slice(at)}`;
}

/* ————— the sitemap ————— */

/** Every address worth a search engine's visit, as paths. */
export function sitemapPaths(): string[] {
	// the studio's pages are the author's; Inspirations shows other people's art
	const pages = SITE_LINKS.filter((l) => l.group !== 'studio' && l.href !== '/inspo' && l.href !== READ_PATH && indexable(l.href)).map((l) => l.href);
	const read = episodes.filter((ep) => ep.kind === 'entry').map((ep) => `${READ_PATH}?${EP_QUERY}=${encodeURIComponent(episodeQueryId(ep))}`);
	const wiki = PROFILES.filter((p) => !p.retired).map((p) => `/wiki?id=${encodeURIComponent(p.id)}`);
	const stories = [...SAGAS, ...OUTLINES].map((o) => `/stories/${o.slug}`);
	const games = GAMES.filter((g) => g.status === 'ready').map((g) => gameHref(g));
	return [...new Set([...pages, READ_PATH, ...read, ...stories, ...games, '/about', '/privacy', '/support', ...wiki])];
}

export function sitemapXml(): string {
	const urls = sitemapPaths()
		.map((path) => `\t<url><loc>${esc(SITE_ORIGIN + path)}</loc></url>`)
		.join('\n');
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
