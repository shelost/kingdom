/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

/**
 * What keeps the app usable when the line is weak or gone.
 *
 * Nothing is fetched ahead: the worker only keeps what the reader has already been sent.
 * - Code (`/_app/immutable/`, named by its contents): from the cache, always.
 * - Pages: from the network; if that takes longer than a few seconds, or fails, the last
 *   copy of that page. A page never opened shows a short "offline" note.
 * - Pictures, models and fonts from this site: from the cache while the copy is fresh,
 *   else the network, else the old copy.
 * - Everything else (the API, video and sound, other sites) is left alone.
 *
 * Vercel ties a browser to one deploy with a cookie, and renews it only on a real page
 * request. A page fetched from in here does not count as one, so the worker uses the
 * browser's own request (navigation preload), and asks again without the cookie when a file
 * is missing: otherwise a returning reader gets the new page with the old deploy's files,
 * and new pictures, styles and code come back 404. See docs/brain/working/stale-deploys.md.
 *
 * Off in dev, where a cached file would hide an edit.
 */
const sw = self as unknown as ServiceWorkerGlobalScope;

const CODE = 'code-v1';
const PAGES = 'pages-v1';
const ART = 'art-v1';
const FONTS = 'fonts-v1';
/** The 3D page keeps its own: the last view of each site (`stage-posters-v1`). */
const KEEP = new Set([CODE, PAGES, ART, FONTS, 'stage-posters-v1']);

/** Entries each cache holds before the oldest go. */
const CAP: Record<string, number> = { [CODE]: 700, [PAGES]: 80, [ART]: 500, [FONTS]: 60 };
/** How long a page may take before its last copy is shown instead. */
const PAGE_WAIT = 4000;
/** How long a kept picture or model is served without asking again. */
const ART_FRESH = 24 * 60 * 60 * 1000;

/** Authoring pages always read the live file. */
const LIVE_ONLY = /^\/(api|edit|grade|dashboard|widgets)(\/|$)/;
const ART_FILE = /\.(png|jpe?g|webp|avif|gif|svg|glb|gltf|bin|ktx2|hdr|exr|woff2?)$/i;

sw.addEventListener('install', () => {
	// a new build takes over at once: its pages name its own code
	void sw.skipWaiting();
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const name of await caches.keys()) if (!KEEP.has(name)) await caches.delete(name);
			await sw.registration.navigationPreload?.enable();
			await sw.clients.claim();
		})()
	);
});

async function trim(name: string): Promise<void> {
	const cache = await caches.open(name);
	const keys = await cache.keys();
	const over = keys.length - (CAP[name] ?? 200);
	for (let i = 0; i < over; i++) await cache.delete(keys[i]);
}

async function keep(name: string, request: Request, response: Response): Promise<void> {
	// only whole answers from this site or a font host: a partial or opaque one is not worth its room
	if (!response.ok || (response.type !== 'basic' && response.type !== 'cors')) return;
	try {
		const cache = await caches.open(name);
		await cache.put(request, response);
		if (Math.random() < 0.05) await trim(name);
	} catch {
		// storage is full or refused: the answer has already gone to the page
	}
}

/** A file of this site; if the deploy this browser is tied to lacks it, the live deploy's. */
async function file(request: Request): Promise<Response> {
	const response = await fetch(request);
	if (response.status !== 404 || new URL(request.url).origin !== sw.location.origin) return response;
	try {
		const live = await fetch(new Request(request, { credentials: 'omit', cache: 'no-cache' }));
		return live.ok ? live : response;
	} catch {
		return response;
	}
}

/** Named by its contents, so a kept copy is always right. */
async function fromCacheFirst(event: FetchEvent, name: string): Promise<Response> {
	const cached = await caches.match(event.request);
	if (cached) return cached;
	const response = await file(event.request);
	event.waitUntil(keep(name, event.request, response.clone()));
	return response;
}

/** A kept copy while it is fresh; then the network, and the old copy if the network fails. */
async function freshOrNetwork(event: FetchEvent, name: string): Promise<Response> {
	const cached = await caches.match(event.request);
	if (cached) {
		const kept = Date.parse(cached.headers.get('date') ?? '');
		if (Number.isFinite(kept) && Date.now() - kept < ART_FRESH) return cached;
	}
	try {
		const response = await file(event.request);
		event.waitUntil(keep(name, event.request, response.clone()));
		return response.ok || !cached ? response : cached;
	} catch (err) {
		if (cached) return cached;
		throw err;
	}
}

const OFFLINE = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Offline · King for All</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0e0d0c;color:#e9e3d6;font:16px/1.6 system-ui,sans-serif;text-align:center">
<main style="max-width:26rem;padding:2rem"><h1 style="font:600 1.4rem/1.3 Georgia,serif">No connection</h1>
<p>This page has not been opened on this device before, so there is no copy of it here. Pages you have already read still open.</p>
<p lang="ko">연결이 없습니다. 이 기기에서 연 적이 없는 페이지라 보관본이 없습니다. 이미 읽은 페이지는 그대로 열립니다.</p>
<p><a href="" style="color:#d9b45a">Try again · 다시 시도</a></p></main></body></html>`;

/** The page from the network; its last copy if the network is slow or gone. */
async function page(event: FetchEvent): Promise<Response> {
	const request = event.request;
	const cache = await caches.open(PAGES);
	const cached = await cache.match(request);
	const network = (async () => {
		const preloaded = (await event.preloadResponse) as Response | undefined;
		const response = preloaded ?? (await fetch(request));
		event.waitUntil(keep(PAGES, request, response.clone()));
		return response;
	})();
	if (!cached) {
		return network.catch(() => new Response(OFFLINE, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } }));
	}
	const slow = new Promise<null>((resolve) => setTimeout(() => resolve(null), PAGE_WAIT));
	const first = await Promise.race([network.catch(() => null), slow]);
	if (first?.ok || first?.type === 'opaqueredirect') return first;
	// the fetch runs on, so the next visit has the newer copy
	event.waitUntil(network.catch(() => undefined));
	return cached;
}

/** A page's data on a hop between pages: the network, else the last copy. */
async function data(event: FetchEvent): Promise<Response> {
	try {
		const response = await fetch(event.request);
		event.waitUntil(keep(PAGES, event.request, response.clone()));
		return response;
	} catch (err) {
		const cached = await caches.match(event.request);
		if (cached) return cached;
		throw err;
	}
}

if (!import.meta.env.DEV) {
	sw.addEventListener('fetch', (event) => {
		const request = event.request;
		if (request.method !== 'GET' || request.headers.has('range')) return;
		const url = new URL(request.url);

		if (url.origin !== sw.location.origin) {
			// the type faces: the files are named by version, the stylesheets that list them are not
			if (url.hostname === 'fonts.gstatic.com') event.respondWith(fromCacheFirst(event, FONTS));
			else if (url.hostname === 'fonts.googleapis.com') event.respondWith(freshOrNetwork(event, FONTS));
			return;
		}
		if (LIVE_ONLY.test(url.pathname)) return;
		if (url.pathname.startsWith('/_app/immutable/')) event.respondWith(fromCacheFirst(event, CODE));
		else if (request.mode === 'navigate') event.respondWith(page(event));
		else if (url.pathname.endsWith('/__data.json')) event.respondWith(data(event));
		else if (request.destination === 'video' || request.destination === 'audio') return;
		else if (request.destination === 'image' || url.pathname.startsWith('/_vercel/image') || ART_FILE.test(url.pathname))
			event.respondWith(freshOrNetwork(event, ART));
	});
}

