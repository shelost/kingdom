import { browser } from '$app/environment';
import { chapters } from '$lib/story';
import { EP_QUERY, VIEW_QUERY, episodes, resolveEpisodeIndex } from '$lib/reading.svelte';
import { loadEntryScript, loadWholeScript } from '$lib/storyScript.svelte';

/**
 * Resolve `?ep=` before the first render, on the server too, so a refresh
 * paints that episode instead of flashing the foreword until mount.
 *
 * The script comes with it: all of it on the server (the episode is in the HTML), and in the
 * browser the one episode the page opens on, so hydration finds the words already there.
 */
export async function load({ url }) {
	const ep = url.searchParams.get(EP_QUERY);
	const full = url.searchParams.get(VIEW_QUERY) === 'full';
	const episodeIndex = ep && !full ? resolveEpisodeIndex(ep) : -1;
	if (!browser || full) await loadWholeScript();
	else {
		const ref = episodes[episodeIndex];
		if (ref?.kind === 'entry') await loadEntryScript(chapters[ref.chapterIndex]?.entries[ref.entryIndex]);
	}
	return { episodeIndex };
}
