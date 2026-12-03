import { error } from '@sveltejs/kit';

/**
 * Same-origin pass-through for the project's own R2 stills, so WebGL can read them as
 * textures (the bucket sends no CORS headers). Only that one bucket, only images.
 */
const BUCKET = 'pub-5124ab5db2944603a07562ea9fafdd76.r2.dev';

export async function GET({ url, fetch, setHeaders }) {
	const raw = url.searchParams.get('u');
	let target: URL;
	try {
		target = new URL(raw ?? '');
	} catch {
		error(400, 'Bad url');
	}
	if (target.protocol !== 'https:' || target.hostname !== BUCKET) error(400, 'Not ours');
	const res = await fetch(target);
	const type = res.headers.get('content-type') ?? '';
	if (!res.ok || !type.startsWith('image/')) error(502, 'No image');
	setHeaders({ 'cache-control': 'public, max-age=86400, s-maxage=604800, immutable' });
	return new Response(res.body, { headers: { 'content-type': type } });
}
