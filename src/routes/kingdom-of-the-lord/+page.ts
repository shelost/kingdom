import { redirect } from '@sveltejs/kit';

/** The page's address before the story was named Kingdom of YHWH. */
export const load = () => redirect(308, '/kingdom-of-yhwh');
