/** Getting to the guide's page and back. The corner shell (`Guide.svelte`) and the page both use this. */
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { GUIDE } from '$lib/guide';
import { storyAsk } from '$lib/storyAsk.svelte';
import { EP_QUERY } from '$lib/readingState.svelte';

export const GUIDE_PATH = resolve('/[guide=guide]', { guide: GUIDE.slug });

export function guideWikiHref(id: string): string {
	return resolve(`/wiki?id=${encodeURIComponent(id)}`);
}

export function guideEpisodeHref(queryId: string): string {
	return `${resolve('/read')}?${EP_QUERY}=${encodeURIComponent(queryId)}`;
}

export function openGuidePage() {
	storyAsk.show();
	// eslint-disable-next-line svelte/no-navigation-without-resolve -- GUIDE_PATH is resolved above
	void goto(GUIDE_PATH);
}

/** Leave the guide's page for the one the reader came from, with the corner panel open or shut. */
export function leaveGuidePage(asPanel: boolean) {
	if (asPanel) storyAsk.show();
	else storyAsk.hide();
	// eslint-disable-next-line svelte/no-navigation-without-resolve -- context.path was read from a resolved URL
	void goto(storyAsk.context.path || resolve('/'), { noScroll: true });
}
