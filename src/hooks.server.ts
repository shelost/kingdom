import { redirect, type Handle } from '@sveltejs/kit';
import { dev } from '$app/environment';
import NAME_ORIGINS from '$lib/data/name-origins.json';
import { hiddenInApp, isNativeAppUserAgent } from '$lib/nativeApp';
import { setNameOrigins, type NameEtymology } from '$lib/personNames';

/** Where each name comes from: the browser loads these with the profile prose, the server has them from the start. */
setNameOrigins(NAME_ORIGINS as Record<string, NameEtymology>);

/**
 * Inside the iOS app (see $lib/nativeApp), pages the app never shows go back home.
 * The `native-app` class on `<html>` comes from app.html's head script rather than
 * from here: the home page is cached at the edge, so a server-marked copy could reach
 * web visitors.
 */
/** Pages that read live files: never held at the edge. */
const LIVE_ONLY = /^\/(api|edit|grade|dashboard|widgets|directory)(\/|$)/;

export const handle: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname;
	const appHidden = hiddenInApp(path);
	if (appHidden && isNativeAppUserAgent(event.request.headers.get('user-agent'))) redirect(302, '/');
	const response = await resolve(event, {
		/*
		 * What a link to this page says when it is shared or searched (title, line, share card,
		 * canonical address) goes into the head here, on the server, and nowhere else: no page
		 * ships the code or loads any data for it. `$lib/server/share` reads the whole cast, so it
		 * is loaded only when a page is rendered. A failure leaves the page as it was.
		 */
		transformPageChunk: async ({ html }) => {
			if (!html.includes('</head>')) return html;
			try {
				const { withShareTags } = await import('$lib/server/share');
				return withShareTags(html, event.url);
			} catch (err) {
				console.error('share tags', err);
				return html;
			}
		}
	});
	/*
	 * A page is the same for every visitor (language, theme and the rest are set in the browser)
	 * and changes only with a deploy, so the CDN may hold it: the next visitor gets the page from
	 * the edge without waiting for it to be rendered again. Left out: the pages the app sends
	 * home (above; a held copy would skip that), the authoring pages, and anything that set its
	 * own header.
	 */
	if (
		!dev &&
		event.request.method === 'GET' &&
		response.status === 200 &&
		!appHidden &&
		!LIVE_ONLY.test(path) &&
		!response.headers.has('cache-control') &&
		response.headers.get('content-type')?.startsWith('text/html')
	) {
		response.headers.set('cache-control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400');
	}
	return response;
};
