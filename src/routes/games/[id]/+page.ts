import { error, redirect } from '@sveltejs/kit';
import { gameById } from '$lib/games/catalog';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params, url }) => {
	const meta = gameById(params.id);
	if (!meta) error(404, 'No such game');
	if (meta.href) redirect(307, meta.href);
	return { id: meta.id, params: Object.fromEntries(url.searchParams) };
};
