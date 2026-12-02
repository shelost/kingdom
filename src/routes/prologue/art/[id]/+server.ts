import { error, redirect } from '@sveltejs/kit';
import { slotById } from '$lib/slotIndex';

const R2 = 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/';

/**
 * A story still served from this origin, so the 3D prologue can use it as a texture
 * (the bucket sends no CORS header). Only ids that are slots in the chronicle resolve.
 */
export async function GET({ params, fetch }) {
	const found = slotById(params.id);
	if (!found) error(404, 'No such still');
	const src = (found.slot.src ?? found.slot.tempImage ?? `/temp/${params.id}.jpg`).trim();
	if (!src.startsWith('http')) redirect(307, src.startsWith('/') ? src : `/${src}`);
	if (!src.startsWith(R2)) error(404, 'No such still');
	const res = await fetch(src);
	if (!res.ok || !res.body) error(502, 'Still unavailable');
	return new Response(res.body, {
		headers: {
			'content-type': res.headers.get('content-type') ?? 'image/jpeg',
			'cache-control': 'public, max-age=31536000, immutable'
		}
	});
}
