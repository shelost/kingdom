import { redirect } from '@sveltejs/kit';
import { GUIDE } from '$lib/guide';
import { GUIDE_PATH } from '$lib/guideNav';
import type { PageLoad } from './$types';

/** Links to the guide under an earlier name still arrive. */
export const load: PageLoad = ({ params }) => {
	if (params.guide !== GUIDE.slug) redirect(308, GUIDE_PATH);
};
