import { error } from '@sveltejs/kit';
import { OUTLINES, outlineBySlug } from '$lib/outlines';
import { renderStoryMap } from '$lib/server/storyMaps';
import { SAGAS, sagaBySlug, sagaOf } from '$lib/stories';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => [...SAGAS, ...OUTLINES].map((o) => ({ slug: o.slug }));

export const load: PageServerLoad = ({ params }) => {
	const saga = sagaBySlug(params.slug);
	if (saga) return { saga };
	const outline = outlineBySlug(params.slug);
	if (!outline) error(404, 'No such story');
	const of = sagaOf(outline);
	return { outline, of: of && { slug: of.slug, title: of.title, ko: of.ko }, maps: (outline.maps ?? []).map(renderStoryMap) };
};
