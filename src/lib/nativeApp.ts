/**
 * The iOS app (capacitor.config.ts) is a native shell around this site. It adds
 * `KingForAllApp` to the user agent, so the server and the page can tell when they
 * are inside it. There the site keeps to what the App Store allows: Intimate stays
 * off with no toggle, edit mode cannot turn on, and the studio tools, the borrowed
 * inspiration art and the encyclopedia look-alikes are out of reach.
 */

export const NATIVE_APP_UA = 'KingForAllApp';

/** Set on `<html>` by app.html's head script, before first paint. */
export const NATIVE_APP_CLASS = 'native-app';

/** Pages the app never shows. Links to them are hidden in app.scss; visits go home. */
export const APP_HIDDEN_PATHS = [
	'/inspo',
	'/widgets',
	'/grade',
	'/dashboard',
	'/directory',
	'/brain',
	'/document',
	'/edit',
	'/wikipedia',
	'/namuwiki'
] as const;

export function isNativeAppUserAgent(ua: string | null | undefined): boolean {
	return !!ua && ua.includes(NATIVE_APP_UA);
}

/** True inside the iOS app. Always false during SSR (the server reads the request instead). */
export function inNativeApp(): boolean {
	return typeof navigator !== 'undefined' && isNativeAppUserAgent(navigator.userAgent);
}

export function hiddenInApp(pathname: string): boolean {
	return APP_HIDDEN_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

type Bridge = { nativePromise?: (plugin: string, method: string, options?: object) => Promise<unknown> };

/** Call a native plugin through the bridge the shell injects. A no-op on the web. */
export function callNative(plugin: string, method: string, options: object = {}): void {
	if (!inNativeApp()) return;
	const cap = (window as unknown as { Capacitor?: Bridge }).Capacitor;
	void cap?.nativePromise?.(plugin, method, options).catch(() => {});
}

/**
 * Once per page load in the app: lift the launch screen, and keep the status bar's
 * text readable against the site's light or dark theme as the reader switches it.
 */
export function startNativeShell(): () => void {
	if (!inNativeApp()) return () => {};
	const root = document.documentElement;
	const syncStatusBar = () =>
		/* DARK is the style for dark backgrounds (light text). */
		callNative('StatusBar', 'setStyle', { style: root.dataset.theme === 'light' ? 'LIGHT' : 'DARK' });
	syncStatusBar();
	const watch = new MutationObserver(syncStatusBar);
	watch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
	requestAnimationFrame(() => callNative('SplashScreen', 'hide', { fadeOutDuration: 250 }));
	return () => watch.disconnect();
}
