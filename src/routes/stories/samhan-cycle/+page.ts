import { redirect } from '@sveltejs/kit';

/** The page's address before the story was named Samhan. */
export const load = () => redirect(308, '/stories/samhan');
