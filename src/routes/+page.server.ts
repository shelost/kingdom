import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { EP_QUERY, VIEW_QUERY } from '$lib/readingState.svelte';
import { homeData } from '$lib/server/home';

export function load({ url, setHeaders }) {
	/* Bookmarks from when the reader lived at `/` (`/?ep=jumong`) open the reader. */
	if (url.searchParams.has(EP_QUERY) || url.searchParams.has(VIEW_QUERY)) {
		redirect(307, `${resolve('/read')}${url.search}`);
	}
	/* The hub changes only with a deploy; let the CDN hold it. */
	setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' });
	return homeData();
}
