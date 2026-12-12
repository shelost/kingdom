/** Every address worth a search engine's visit: the pages, each episode, each wiki profile, the stories and games. */
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	const { sitemapXml } = await import('$lib/server/share');
	return new Response(sitemapXml(), {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'
		}
	});
};
