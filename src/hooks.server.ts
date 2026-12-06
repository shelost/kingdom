import { redirect, type Handle } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { hiddenInApp, isNativeAppUserAgent } from '$lib/nativeApp';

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
	const response = await resolve(event);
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
