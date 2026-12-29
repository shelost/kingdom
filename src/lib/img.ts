/**
 * Production image loading for story/wiki/cinema art.
 *
 * Files live in `static/` and are referenced dynamically from JSON (`ch_*.png`,
 * `img_*.png`, `pl_*.png`, `bn_*.png`, `ar_*.png`, `obj_*.png`, `temp/*.jpg`, …). `@sveltejs/enhanced-img` cannot
 * transform those without importing every file at build time, so production
 * uses Vercel Image Optimization (`/_vercel/image`) for AVIF/WebP + srcset.
 * Locally, every kind requests `?w=` and Vite serves a cached resized file
 * (PNG for alpha sources, JPEG for JPEG cues) so sticky stacks and galleries
 * do not pull multi‑megabyte originals.
 *
 * Later pass: recompress the on-disk PNGs (many are 1–4 MB) to WebP/AVIF.
 */

import { currentLevel } from './level.svelte';

export const IMG_WIDTHS = {
	/** Sticky / cinema / gallery story plates. */
	cue: [640, 828, 1200],
	/** Place banners and landscape wiki cards. */
	place: [640, 828, 1200],
	/** Speaker-plate / peek / wiki-detail busts. */
	portrait: [256, 384, 640],
	/** Dialogue faces, wiki grid, org-chart avatars. */
	thumb: [64, 96, 128, 256],
	/** Wiki / profile heroes. */
	hero: [640, 828, 1200]
} as const;

export type StoryImgKind = keyof typeof IMG_WIDTHS;

/** Widths the Vite `?w=` middleware will resize (must stay in sync). */
export const LOCAL_IMG_WIDTHS = [
	64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920
] as const;

const LOCAL_WIDTH_SET = new Set<number>(LOCAL_IMG_WIDTHS);

const DEFAULT_SIZES: Record<StoryImgKind, string> = {
	cue: '(max-width: 820px) 100vw, 42vw',
	place: '(max-width: 820px) 100vw, 28vw',
	portrait: '(max-width: 820px) 40vw, 176px',
	thumb: '128px',
	hero: '(max-width: 820px) 100vw, 420px'
};

export type StoryImgOpts = {
	kind?: StoryImgKind;
	/** LCP / above-fold — eager + fetchpriority=high. */
	priority?: boolean;
	sizes?: string;
	alt?: string;
	/** Override srcset widths (e.g. a tiny blur-fill layer). */
	widths?: readonly number[];
	loading?: 'eager' | 'lazy';
	fetchpriority?: 'high' | 'low' | 'auto';
};

export type StoryImgAttrs = {
	src: string;
	alt: string;
	loading: 'eager' | 'lazy';
	decoding: 'async';
	fetchpriority: 'high' | 'low' | 'auto';
	srcset?: string;
	sizes?: string;
	width?: number;
	height?: number;
	/** Original site path — `src` is the optimizer URL. Read by edit-mode starring. */
	'data-src': string;
};

/** Intrinsic box for thumbs so the browser can reserve space (2:3 portraits). */
const INTRINSIC: Partial<Record<StoryImgKind, { width: number; height: number }>> = {
	thumb: { width: 128, height: 192 }
};

function withWidthQuery(src: string, width: number): string {
	const q = src.indexOf('?');
	const base = q === -1 ? src : src.slice(0, q);
	const params = new URLSearchParams(q === -1 ? '' : src.slice(q + 1));
	params.set('w', String(width));
	return `${base}?${params}`;
}

function vercelImageCdn(): boolean {
	const env = import.meta.env as { VERCEL?: string; PROD?: boolean } | undefined;
	return Boolean(env?.VERCEL) && Boolean(env?.PROD);
}

/** R2 plates, either absolute or behind the same-origin `/r2/` proxy (see `vite-plugin-r2.ts`). */
function isRemote(src: string): boolean {
	return /^https?:\/\//i.test(src) || src.startsWith('/r2/');
}

/** 256 px sibling uploaded next to a remote plate (`id.jpg` → `id-256.jpg`). */
function remoteThumb(src: string): string {
	const q = src.indexOf('?');
	const base = q === -1 ? src : src.slice(0, q);
	const query = q === -1 ? '' : src.slice(q);
	if (/-256\.jpe?g$/i.test(base)) return src;
	const next = base.replace(/\.(jpe?g|png|webp)$/i, '-256.jpg');
	return next === base ? src : next + query;
}

function shouldOptimize(src: string): boolean {
	if (!src || isRemote(src) || src.startsWith('data:') || src.startsWith('blob:')) return false;
	if (src.startsWith('/_vercel/image')) return false;
	const path = src.split('?')[0] ?? src;
	if (/\.svg$/i.test(path)) return false;
	return true;
}

/** Nearest allowed local width (never upscale past the request). */
export function snapLocalWidth(width: number): number {
	let best: number = LOCAL_IMG_WIDTHS[0];
	for (const w of LOCAL_IMG_WIDTHS) {
		if (w <= width) best = w;
		else break;
	}
	if (LOCAL_WIDTH_SET.has(width)) return width;
	return best;
}

/** Path the optimizer should fetch (relative, including cache-bust query). */
function optimizerUrl(src: string): string {
	if (src.startsWith('http://') || src.startsWith('https://')) {
		try {
			const u = new URL(src);
			return `${u.pathname}${u.search}`;
		} catch {
			return src;
		}
	}
	return src;
}

/**
 * Single optimized URL. On Vercel: CDN. Locally: `?w=` via Vite middleware.
 * Used by `<link rel="preload">` and as the `<img src>` fallback.
 */
export function optimizeSrc(src: string, width: number, quality = 75): string {
	if (!shouldOptimize(src)) return src;
	// Vercel answers 400 for any width not listed in the adapter's `images.sizes`.
	const w = snapLocalWidth(width);
	if (vercelImageCdn()) {
		return `/_vercel/image?url=${encodeURIComponent(optimizerUrl(src))}&w=${w}&q=${quality}`;
	}
	return withWidthQuery(src, w);
}

/**
 * `srcset` string for both Vercel CDN and local `?w=` middleware.
 * Callers omit the attribute when this returns undefined.
 */
export function optimizeSrcset(
	src: string,
	widths: readonly number[],
	quality = 75
): string | undefined {
	if (!shouldOptimize(src) || !widths.length) return undefined;
	const snapped = [...new Set(widths.map(snapLocalWidth))].sort((a, b) => a - b);
	return snapped.map((w) => `${optimizeSrc(src, w, quality)} ${w}w`).join(', ');
}

const R2_STILLS = 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/';
const R2_CONCEPT = 'https://pub-7cb5f7ec7ba043729413fd996830c04a.r2.dev/';

/**
 * A bucket picture as the same-origin path Vercel's optimizer may fetch (`/r2/…`, `/r2c/…`, both
 * rewritten to the buckets in `vercel.json`), or null for anything else.
 */
function bucketPath(src: string): string | null {
	if (src.startsWith('/r2/') || src.startsWith('/r2c/')) return src;
	if (src.startsWith(R2_STILLS)) return '/r2/' + src.slice(R2_STILLS.length);
	if (src.startsWith(R2_CONCEPT)) return '/r2c/' + src.slice(R2_CONCEPT.length);
	return null;
}

/**
 * A bucket picture (or a concept picture the site holds itself) sized for a wall of tiles: on the live site a `srcset` of small AVIF/WebP copies
 * made by Vercel's optimizer from the Cloudflare original (some 20–60 KB, not 300 KB–2 MB), so a
 * wall of 120 tiles is a few MB, not 70. In dev, and for anything not in a bucket, the original.
 * The lightbox keeps the whole original.
 */
export function wallImg(src: string, sizes: string, widths: readonly number[] = [256, 384, 640, 828]): { src: string; srcset?: string; sizes?: string } {
	const path = vercelImageCdn() ? (bucketPath(src) ?? (src.startsWith('/concept/') ? src : null)) : null;
	if (!path) return { src };
	const ws = [...new Set(widths.map(snapLocalWidth))].sort((x, y) => x - y);
	const at = (w: number) => `/_vercel/image?url=${encodeURIComponent(path)}&w=${w}&q=70`;
	return { src: at(ws[Math.min(2, ws.length - 1)]), srcset: ws.map((w) => `${at(w)} ${w}w`).join(', '), sizes };
}

/**
 * Spread onto a native `<img>` (parent scoped CSS still matches `img`).
 * Do not wrap in a component — that would break `.face img` / `.shot` selectors.
 */
export function storyImg(src: string, opts: StoryImgOpts = {}): StoryImgAttrs {
	const kind = opts.kind ?? 'cue';
	const widths = opts.widths ?? IMG_WIDTHS[kind];
	const priority = opts.priority === true;
	if (isRemote(src)) {
		const largest = widths.reduce((m, w) => Math.max(m, w), 0);
		/* A remote plate comes in two sizes: whole (some 200 KB, a few past 2 MB) and a 256 px
		   sibling (some 15 KB). On Low every plate in the flow is the small one, soft but there
		   in a moment; the lightbox and the cinema still open the whole picture (`priority`
		   marks the one a view is about). Reading the level here makes the caller's markup
		   follow it when the reader changes it. */
		const small = largest <= 384 || (!priority && currentLevel() === 'low');
		return {
			src: small ? remoteThumb(src) : src,
			alt: opts.alt ?? '',
			loading: opts.loading ?? (priority ? 'eager' : 'lazy'),
			decoding: 'async',
			fetchpriority: opts.fetchpriority ?? (priority ? 'high' : 'low'),
			'data-src': src
		};
	}
	const fallbackWidth =
		kind === 'thumb' ? 256 : (widths[Math.min(1, widths.length - 1)] ?? 828);
	const attrs: StoryImgAttrs = {
		src: optimizeSrc(src, fallbackWidth),
		alt: opts.alt ?? '',
		loading: opts.loading ?? (priority ? 'eager' : 'lazy'),
		decoding: 'async',
		fetchpriority: opts.fetchpriority ?? (priority ? 'high' : 'low'),
		'data-src': src
	};
	const box = INTRINSIC[kind];
	if (box) {
		attrs.width = box.width;
		attrs.height = box.height;
	}
	const srcset = optimizeSrcset(src, widths);
	if (srcset) {
		attrs.srcset = srcset;
		attrs.sizes = opts.sizes ?? DEFAULT_SIZES[kind];
	}
	return attrs;
}
