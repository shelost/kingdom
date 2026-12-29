/**
 * Attaches the profile prose (`$world/wiki/detail`) back onto the profile objects.
 *
 * Import it statically where the prose is read at load (quotes, life charts);
 * elsewhere go through `loadPeopleDetail()` in `$lib/peopleDetailState.svelte`.
 */
import DETAIL from '$world/wiki/detail';
import { byId } from '$lib/people';
import { peopleDetail } from '$lib/peopleDetailState.svelte';

for (const [id, fields] of Object.entries((DETAIL ?? {}) as Record<string, Record<string, unknown>>)) {
	const page = byId.get(id);
	if (page) Object.assign(page, fields);
}

peopleDetail.ready = true;
