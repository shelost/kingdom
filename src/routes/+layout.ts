import { browser } from '$app/environment';
import { loadPeopleDetail } from '$lib/peopleDetailState.svelte';

/**
 * A page opened on a profile (`?id=`) is rendered whole on the server. Load the
 * profile prose ($lib/peopleDetailState) before the browser hydrates it, so the
 * article never blinks. Elsewhere the prose is warmed when the page is idle.
 */
export async function load({ url }) {
	if (browser && url.searchParams.has('id')) await loadPeopleDetail();
}
