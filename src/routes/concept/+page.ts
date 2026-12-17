import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

/** The concept art now hangs on the Concept tab of /images (Heewon, 2026-12-17). */
export const load: PageLoad = () => {
	redirect(308, '/images?tab=concept');
};
