import { error } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { hasEditorKey } from '$lib/server/editor';
import type { RequestHandler } from './$types';

/**
 * `/wiki/raw/gesomun`: the entry's markdown file as plain text, without what stays behind the scenes.
 * `?whole` gives all of it, in dev or to a browser that holds the editor key; to anyone else it changes nothing.
 */
export const GET: RequestHandler = async ({ params, url, cookies }) => {
	/* Every note is in this one module, so it loads only when somebody asks for one. */
	const { wikiSource } = await import('$lib/server/wikiSource');
	const whole = url.searchParams.has('whole') && (dev || hasEditorKey(cookies));
	const file = wikiSource(params.id, whole);
	if (!file) error(404, 'No file for this entry');
	return new Response(file.text, {
		headers: {
			'content-type': 'text/markdown; charset=utf-8',
			'x-wiki-file': encodeURI(file.path),
			'x-robots-tag': 'noindex',
			'x-kept-back': String(file.keptBack),
			'cache-control': url.searchParams.has('whole') ? 'private, no-store' : 'public, max-age=300, s-maxage=3600'
		}
	});
};
