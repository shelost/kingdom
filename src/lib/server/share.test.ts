import printCss from '@fontsource/noto-serif-kr/700.css?raw';
import { describe, expect, it } from 'vitest';
import { SITE_ORIGIN } from '$lib/appInfo';
import { outlineBySlug } from '$lib/outlines';
import { PROFILES } from '$lib/people';
import { EP_QUERY, episodeQueryId, episodes, resolveEpisodeIndex } from '$lib/reading.svelte';
import { chapters } from '$lib/storyWithImages';
import steleCss from '$lib/styles/stele-font.css?raw';
import { cardLayout, wordsFit } from './og/card';
import { hanjaDrawable } from './og/hanja';
import { cardPlan, indexable, readHead, shareFor, sitemapPaths, sitemapXml, withShareTags } from './share';

const at = (path: string) => new URL(path, 'https://www.kingforall.com');
const PAGE = '<html><head><title>Map · King for All</title><meta name="description" content="The map &amp; its years." /></head><body></body></html>';
const BARE = '<html><head><title>King for All 삼한왕검</title></head><body></body></html>';

/** Every picture of an intimate still, by any of its addresses. */
const INTIMATE = new Set(
	chapters.flatMap((ch) => ch.entries.flatMap((e) => e.images.filter((s) => s.nsfw).flatMap((s) => [s.src, s.tempImage]))).filter(Boolean).map((src) => src!.split('?')[0])
);

const entries = episodes.filter((ep) => ep.kind === 'entry');

describe('what an episode says of itself', () => {
	it('gives every episode its own title, line, card and address', () => {
		const seen = new Set<string>();
		for (const ep of entries) {
			const share = shareFor(at(`/read?${EP_QUERY}=${episodeQueryId(ep)}`));
			expect(share.title.length, ep.id).toBeGreaterThan(0);
			expect(share.description.length, ep.id).toBeGreaterThan(10);
			expect(share.description.length, ep.id).toBeLessThanOrEqual(200);
			expect(share.card, ep.id).toMatch(/^\/og\/episode\/.+\.jpg\?v=/);
			expect(share.type).toBe('article');
			expect(seen.has(share.path), `two episodes share ${share.path}`).toBe(false);
			seen.add(share.path);
		}
		expect(seen.size).toBe(entries.length);
	});

	it('opens the same episode its address names', () => {
		for (const ep of episodes) expect(episodes[resolveEpisodeIndex(episodeQueryId(ep))]?.id, ep.id).toBe(ep.id);
	});

	it('keeps to one address however the episode was reached', () => {
		const ep = entries[3];
		const short = shareFor(at(`/read?ep=${episodeQueryId(ep)}`));
		const long = shareFor(at(`/read?ep=${ep.id}&nsfw=true`));
		expect(long.path).toBe(short.path);
	});

	it('never puts an intimate still on a card', () => {
		for (const ep of episodes) {
			const art = cardPlan('episode', ep.id)?.art;
			if (art) expect(INTIMATE.has(art.split('?')[0]), `${ep.id} → ${art}`).toBe(false);
		}
		for (const key of ['', 'map', 'wiki', 'books', 'stage', 'games', 'timeline']) {
			const art = cardPlan(key ? 'page' : 'site', key)?.art;
			if (art) expect(INTIMATE.has(art.split('?')[0]), `${key} → ${art}`).toBe(false);
		}
	});

	it('has a picture for nearly every episode', () => {
		const bare = entries.filter((ep) => !cardPlan('episode', ep.id)?.art);
		expect(bare.length, bare.map((ep) => ep.id).join(', ')).toBeLessThan(entries.length * 0.1);
	});

	it('prints a year before the common era the way the timeline does', () => {
		const jumong = episodes.find((ep) => ep.id === 'goguryeo-tang-war-jumong')!;
		expect(cardPlan('episode', jumong.id)?.kicker).toMatch(/· 37 BC$/);
	});

	it('describes the part, arc and chapter pages too, and leaves the foreword to the site', () => {
		for (const ep of episodes.filter((e) => e.kind !== 'entry' && e.kind !== 'prologue')) {
			expect(cardPlan('episode', ep.id)?.title, ep.id).toBeTruthy();
		}
		expect(cardPlan('episode', 'prologue')).toBeNull();
		expect(shareFor(at('/read'), readHead(BARE)).card).toMatch(/^\/og\/page\/read\.jpg/);
	});
});

describe('what a wiki profile says of itself', () => {
	it('gives every profile a card of its own art only', () => {
		for (const p of PROFILES) {
			const plan = cardPlan('wiki', p.id);
			expect(plan?.title, p.id).toBe(p.name);
			expect(plan?.art, p.id).toBe(p.avatar);
		}
	});

	it('never spends the line of a profile marked as a spoiler', () => {
		const closed = PROFILES.filter((p) => p.spoiler);
		expect(closed.length).toBeGreaterThan(0);
		for (const p of closed) {
			const share = shareFor(at(`/wiki?id=${p.id}`));
			expect(cardPlan('wiki', p.id)?.line ?? '', p.id).not.toBe(p.tagline);
			expect(share.description, p.id).not.toBe(p.tagline);
		}
	});

	it('sets hanja in Stele, Samhan and Tang alike', () => {
		const samhan = PROFILES.find((p) => p.kingdom === 'silla' && p.hanja)!;
		const tang = PROFILES.find((p) => p.kingdom === 'tang' && p.hanja)!;
		expect(cardPlan('wiki', samhan.id)?.hanjaFace).toBe('stele');
		expect(cardPlan('wiki', tang.id)?.hanjaFace).toBe('stele');
	});
});

describe('the tags in the head', () => {
	it('uses the page’s own title and description, and adds no second description', () => {
		const html = withShareTags(PAGE, at('/map'));
		expect(html).toContain('<meta property="og:title" content="Map" />');
		expect(html).toContain('<meta property="og:description" content="The map &amp; its years." />');
		expect(html.match(/name="description"/g)).toHaveLength(1);
		expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/map" />`);
		expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
		expect(html).toContain('content="https://www.kingforall.com/og/page/map.jpg?v=');
	});

	it('writes a description where the page has none', () => {
		const ep = entries[0];
		const html = withShareTags(BARE, at(`/read?ep=${episodeQueryId(ep)}`));
		expect(html.match(/name="description"/g)).toHaveLength(1);
		expect(html).toContain('"@type":"Chapter"');
		expect(html).toContain('"@type":"BreadcrumbList"');
	});

	it('points the picture at the host that served the page, and the address at the site', () => {
		const html = withShareTags(BARE, new URL('http://localhost:5173/wiki?id=haemosu'));
		expect(html).toContain('content="http://localhost:5173/og/wiki/haemosu.jpg?v=');
		expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/wiki?id=haemosu" />`);
	});

	it('keeps the author’s tools, the look-alikes and the intimate view out of search', () => {
		for (const path of ['/edit', '/grade', '/dashboard', '/widgets', '/directory', '/wikipedia', '/namuwiki', '/books/embed', '/map/embed']) {
			expect(indexable(path), path).toBe(false);
			expect(withShareTags(BARE, at(path))).toContain('<meta name="robots" content="noindex" />');
		}
		expect(withShareTags(BARE, at('/read?ep=jumong&nsfw=true'))).toContain('noindex');
		expect(withShareTags(BARE, at('/read?ep=jumong'))).not.toContain('noindex');
		expect(withShareTags(PAGE, at('/map'))).not.toContain('noindex');
	});

	it('escapes what it writes and leaves a chunk without a head alone', () => {
		const html = withShareTags('<html><head><title>A "quoted" &lt;b&gt; page</title></head></html>', at('/about'));
		expect(html).toContain('og:title" content="A &quot;quoted&quot; &lt;b&gt; page"');
		expect(withShareTags('<div>later chunk</div>', at('/map'))).toBe('<div>later chunk</div>');
	});

	it('answers for the home page with the site’s name and records', () => {
		const share = shareFor(at('/'), readHead(BARE));
		expect(share.title).toBe('King for All 삼한왕검');
		expect(share.card).toMatch(/^\/og\/site\.jpg\?v=/);
		expect(share.jsonLd.map((r) => (r as { '@type': string })['@type'])).toEqual(['WebSite', 'Book']);
	});
});

describe('the sitemap', () => {
	const paths = sitemapPaths();

	it('lists each address once: pages, every episode, every profile', () => {
		expect(new Set(paths).size).toBe(paths.length);
		expect(paths).toContain('/');
		expect(paths).toContain('/map');
		for (const ep of entries) expect(paths).toContain(`/read?ep=${episodeQueryId(ep)}`);
		expect(paths.filter((p) => p.startsWith('/wiki?id=')).length).toBe(PROFILES.filter((p) => !p.retired).length);
	});

	it('leaves out what search should not hold', () => {
		for (const path of paths) expect(indexable(path.split('?')[0]), path).toBe(true);
		expect(paths).not.toContain('/inspo');
		expect(paths).not.toContain('/brain');
	});

	it('is well-formed XML', () => {
		const xml = sitemapXml();
		expect(xml.startsWith('<?xml')).toBe(true);
		expect(xml).not.toMatch(/&(?!amp;|lt;|gt;|quot;)/);
		expect(xml.match(/<url>/g)).toHaveLength(paths.length);
	});
});

describe('hanja', () => {
	it('never draws a box: a word the card’s faces cannot set is left off the card', () => {
		expect(cardPlan('wiki', 'sudingfang')?.hanja).toBe('蘇定方');
		// 霸 is the Chinese form: the printed face, a Korean one, holds only 覇, and Stele holds both.
		const spring = outlineBySlug('chunchu')?.hanja ?? '';
		expect(spring).toContain('霸');
		expect(hanjaDrawable(spring, printCss)).toBe(false);
		expect(cardPlan('story', 'chunchu')?.hanja).toBe(spring);
	});

	it('has nearly every hanja of the wiki in Stele (to draw the rest: node scripts/stele-font/add.mjs)', () => {
		const missing = PROFILES.filter((p) => p.hanja && !hanjaDrawable(p.hanja, steleCss)).map((p) => `${p.id} ${p.hanja}`);
		// A few new names may wait in the printed face; more than a few means nobody has drawn them.
		expect(missing.length, missing.join(', ')).toBeLessThan(10);
	});

	it('still shows the hanja on nearly every card that has them', () => {
		const withHanja = PROFILES.filter((p) => !p.retired && p.hanja);
		const kept = withHanja.filter((p) => cardPlan('wiki', p.id)?.hanja);
		expect(withHanja.length - kept.length).toBeLessThan(25);
	});
});

describe('fit', () => {
	const data = 'data:image/png;base64,';
	const shapes = [undefined, { data, width: 1000, height: 1500 }, { data, width: 1200, height: 800 }];

	it('keeps the words of every card under the seal, with or without a picture', () => {
		const cards = sitemapPaths()
			.map((path) => {
				const url = new URL(path, SITE_ORIGIN);
				const [, kind, id] = new URL(shareFor(url).card, SITE_ORIGIN).pathname.match(/^\/og\/([a-z]+)(?:\/(.+))?\.jpg$/)!;
				return { path, plan: cardPlan(kind, id ?? '') };
			})
			.filter((c) => c.plan);
		expect(cards.length).toBeGreaterThan(1000);
		for (const { path, plan } of cards) {
			const { art, ...words } = plan!;
			void art;
			for (const image of shapes) expect(wordsFit({ ...words, image }), `${path} (${cardLayout({ ...words, image })})`).toBe(true);
		}
	});
});
