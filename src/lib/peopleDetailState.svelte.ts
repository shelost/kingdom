/**
 * Whether the profile prose has arrived in this page.
 *
 * The browser's copy of `people.ts` leaves out what only an open profile shows
 * (vite-plugin-people-detail.ts). Components that show it read `peopleDetail.ready`
 * and call `loadPeopleDetail()`; the root layout loads it before hydrating a page
 * whose URL names a profile, so a server-rendered profile never flickers. On the
 * server the data is whole, so it is always ready.
 */
import { browser } from '$app/environment';

export const peopleDetail = $state({ ready: !browser });

let loading: Promise<void> | null = null;

/** Fetch and attach the prose once; later calls share the same promise. */
export function loadPeopleDetail(): Promise<void> {
	if (peopleDetail.ready) return Promise.resolve();
	loading ??= import('$lib/peopleDetail').then(() => {
		peopleDetail.ready = true;
	});
	return loading;
}

/** Warm it when the page is idle, so a profile opened later is already whole. */
export function warmPeopleDetail(): void {
	if (!browser || peopleDetail.ready) return;
	const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 600));
	idle(() => void loadPeopleDetail());
}
