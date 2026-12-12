/**
 * The share card for a page: `/og/site.jpg`, `/og/episode/<id>.jpg`, `/og/wiki/<id>.jpg`,
 * `/og/story/<slug>.jpg`, `/og/game/<id>.jpg`, `/og/page/<nav page>.jpg`.
 *
 * The address names what the card is of and nothing more: its words and picture come from
 * `$lib/server/share`, so nobody can put their own text on a card of ours.
 *
 * A card is drawn once and then held by the CDN. If the picture cannot be fetched the card is
 * drawn without it; if the card cannot be drawn at all, the answer is the picture itself.
 */
import { error, redirect } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { read } from '$app/server';
import platypi400 from '@fontsource/platypi/files/platypi-latin-400-normal.woff';
import platypi400i from '@fontsource/platypi/files/platypi-latin-400-italic.woff';
import platypi600 from '@fontsource/platypi/files/platypi-latin-600-normal.woff';
import platypi600ext from '@fontsource/platypi/files/platypi-latin-ext-600-normal.woff';
import notoSerifKr700 from '@fontsource/noto-serif-kr/files/noto-serif-kr-korean-700-normal.woff';
import notoSerifKrCss from '@fontsource/noto-serif-kr/700.css?raw';
import steleCss from '$lib/styles/stele-font.css?raw';
import { hanjaFiles } from '$lib/server/og/hanja';
import { STELE_FILES, type CardImage, type CardSpec } from '$lib/server/og/card';
import type { CardFont } from '$lib/server/og/render';
import type { RequestHandler } from './$types';

/** Held by the browser for an hour and by the CDN for a week; the address changes when the card does. */
const CACHE = 'public, max-age=3600, s-maxage=604800, stale-while-revalidate=2592000';
const FETCH_MS = 8000;

const bytesOf = async (response: Response) => new Uint8Array(await response.arrayBuffer());

/* ————— fonts and the seal: loaded once per server instance ————— */

let baseFonts: Promise<CardFont[]> | undefined;
function loadBaseFonts(): Promise<CardFont[]> {
	const one = async (name: string, asset: string, weight: CardFont['weight'], style: CardFont['style'] = 'normal') => ({
		name,
		data: await bytesOf(read(asset)),
		weight,
		style
	});
	return (baseFonts ??= Promise.all([
		one('Platypi', platypi600, 600),
		one('Platypi', platypi400, 400),
		one('Platypi', platypi400i, 400, 'italic'),
		one('Platypi Ext', platypi600ext, 600),
		one('Noto Serif KR', notoSerifKr700, 700)
	]).catch((err) => {
		baseFonts = undefined;
		throw err;
	}));
}

/** Stele's files, in the order the stylesheet lists them. */
const STELE_URLS = [...steleCss.matchAll(/url\('(\/fonts\/stele\/[^']+\.woff)'\)/g)].map((m) => m[1]).slice(0, STELE_FILES);

let steleFonts: Promise<CardFont[]> | undefined;
function loadStele(fetcher: typeof fetch, origin: string): Promise<CardFont[]> {
	return (steleFonts ??= Promise.all(
		STELE_URLS.map(async (path, i) => {
			const response = await fetcher(origin + path, { signal: AbortSignal.timeout(FETCH_MS) });
			if (!response.ok) throw new Error(`stele ${response.status}`);
			return { name: `Stele ${i}`, data: await bytesOf(response), weight: 700 as const, style: 'normal' as const };
		})
	).catch(() => {
		// without Stele the hanja fall through to the printed face
		steleFonts = undefined;
		return [];
	}));
}

/**
 * The printed face's hanja: some 120 small files, of which a card needs the one or two that
 * hold its characters. `read()` knows only the assets a route imports outright, and the
 * request's own `fetch` answers same-origin addresses from the app, which knows only `static/`.
 * So these go over the network to the address the build gave them.
 */
const PRINT_ASSETS = import.meta.glob<string>('/node_modules/@fontsource/noto-serif-kr/files/noto-serif-kr-*-700-normal.woff', {
	query: '?url',
	import: 'default',
	// a glob leaves node_modules out unless it is told to look everywhere
	exhaustive: true
});
const printAsset = (file: string) => Object.entries(PRINT_ASSETS).find(([path]) => path.endsWith(`/${file}`))?.[1];

const printFiles = new Map<string, Promise<Uint8Array | undefined>>();
function loadPrintFile(file: string, origin: string): Promise<Uint8Array | undefined> {
	let bytes = printFiles.get(file);
	if (!bytes) {
		bytes = (async () => {
			const path = await printAsset(file)?.();
			if (!path) return undefined;
			const response = await fetch(origin + path, { signal: AbortSignal.timeout(FETCH_MS) });
			if (!response.ok) throw new Error(`hanja ${response.status}`);
			return bytesOf(response);
		})().catch(() => {
			// without the file its characters are left out of the card's fonts; the next card tries again
			printFiles.delete(file);
			return undefined;
		});
		printFiles.set(file, bytes);
	}
	return bytes;
}

async function loadPrintHanja(hanja: string, origin: string): Promise<CardFont[]> {
	const files = await Promise.all(hanjaFiles(hanja, notoSerifKrCss).map((file) => loadPrintFile(file, origin)));
	return files.flatMap((data, i) => (data ? [{ name: `Hanja ${i}`, data, weight: 700 as const, style: 'normal' as const }] : []));
}

let seal: Promise<string | undefined> | undefined;
function loadSeal(fetcher: typeof fetch, origin: string): Promise<string | undefined> {
	return (seal ??= (async () => {
		const { dataUri } = await import('$lib/server/og/render');
		const response = await fetcher(`${origin}/samhan_logo.png`, { signal: AbortSignal.timeout(FETCH_MS) });
		if (!response.ok) throw new Error(`seal ${response.status}`);
		return dataUri(await bytesOf(response), 'png');
	})().catch(() => {
		seal = undefined;
		return undefined;
	}));
}

/* ————— the picture ————— */

/** The stills' bucket: the same one `vite-plugin-r2.ts` and `vercel.json` name. */
const R2_ORIGIN = 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev';

/** Where to fetch a picture at about `width` px: the image CDN on Vercel, Vite's resizer in dev, R2 as it is. */
function artUrls(art: string, origin: string, width: number): string[] {
	if (/^https?:\/\//i.test(art)) return [art];
	const plain = origin + art;
	// a build writes bucket pictures as `/r2/…` for the browser; the server goes to the bucket itself
	if (art.startsWith('/r2/')) return [R2_ORIGIN + art.slice(3), plain];
	if (/\.svg$/i.test(art)) return [plain];
	if (dev) return [`${plain}${art.includes('?') ? '&' : '?'}w=${width}`, plain];
	if (import.meta.env.VERCEL) return [`${origin}/_vercel/image?url=${encodeURIComponent(art)}&w=${width}&q=80`, plain];
	return [plain];
}

async function loadArt(art: string, origin: string, fetcher: typeof fetch): Promise<CardImage | undefined> {
	const { dataUri, imageSize } = await import('$lib/server/og/render');
	// portraits are 2:3 and fill a 470 px panel; stills fill the card
	const width = /^\/(ch|bn|album)_/.test(art) ? 828 : 1200;
	for (const url of artUrls(art, origin, width)) {
		try {
			// PNG or JPEG only: the card painter reads nothing else
			const response = await fetcher(url, { headers: { accept: 'image/jpeg,image/png' }, signal: AbortSignal.timeout(FETCH_MS) });
			if (!response.ok) continue;
			const bytes = await bytesOf(response);
			const size = imageSize(bytes);
			if (size) return { data: dataUri(bytes, size.type), width: size.width, height: size.height };
		} catch {
			/* try the next address */
		}
	}
	return undefined;
}

export const GET: RequestHandler = async ({ params, url, fetch }) => {
	const match = params.card.match(/^([a-z]+)(?:\/(.+))?\.jpg$/);
	if (!match) error(404, 'No such card');
	const { cardPlan } = await import('$lib/server/share');
	const plan = cardPlan(match[1], match[2] ?? '');
	if (!plan) error(404, 'No such card');

	const { art, ...words } = plan;
	let jpeg: Uint8Array;
	try {
		const { renderCard } = await import('$lib/server/og/render');
		const wantsStele = !!words.hanja && words.hanjaFace === 'stele';
		const [fonts, stele, print, sealData, image] = await Promise.all([
			loadBaseFonts(),
			wantsStele ? loadStele(fetch, url.origin) : [],
			words.hanja ? loadPrintHanja(words.hanja, url.origin) : [],
			loadSeal(fetch, url.origin),
			art ? loadArt(art, url.origin, fetch) : undefined
		]);
		const spec: CardSpec = { ...words, image, seal: sealData };
		jpeg = await renderCard(spec, [...fonts, ...stele, ...print]);
	} catch (err) {
		console.error('share card', params.card, err);
		if (art) redirect(302, art);
		error(500, 'The card could not be drawn');
	}
	return new Response(jpeg as BodyInit, { headers: { 'content-type': 'image/jpeg', 'cache-control': CACHE } });
};
