import { redirect, type Handle } from '@sveltejs/kit';
import { hiddenInApp, isNativeAppUserAgent } from '$lib/nativeApp';

/**
 * Inside the iOS app (see $lib/nativeApp), pages the app never shows go back home.
 * The `native-app` class on `<html>` comes from app.html's head script rather than
 * from here: the home page is cached at the edge, so a server-marked copy could reach
 * web visitors.
 */
export const handle: Handle = async ({ event, resolve }) => {
	if (hiddenInApp(event.url.pathname) && isNativeAppUserAgent(event.request.headers.get('user-agent')))
		redirect(302, '/');
	return resolve(event);
};
