import { createReadStream } from 'node:fs';
import { access, constants } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { RequestHandler } from './$types';

/** Cover art lives on R2. This route makes it same-origin so the book mesh can use it. */
const HOST = 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev';

export const GET: RequestHandler = async ({ params }) => {
	const rel = params.path;
	if (!rel || rel.includes('..')) return new Response('bad path', { status: 400 });
	/* Covers only: this is not a door to the rest of the bucket. */
	if (!/^posters\/alts\/[^/]+\/[^/]+\.(jpe?g|png|webp)$/i.test(rel)) return new Response('not a cover', { status: 404 });

	const upstream = await fetch(`${HOST}/${rel}`);
	if (upstream.ok && upstream.body) {
		return new Response(upstream.body, {
			headers: {
				'content-type': upstream.headers.get('content-type') ?? 'application/octet-stream',
				'cache-control': 'public, max-age=86400'
			}
		});
	}

	/** Local installs (no R2 credentials yet) under `static/posters/alts/…`. */
	const local = path.resolve('static', ...rel.split('/').filter(Boolean));
	const root = path.resolve('static');
	if (!local.startsWith(root + path.sep)) return new Response('bad path', { status: 400 });
	try {
		await access(local, constants.R_OK);
	} catch {
		/* A deployed build has no `static/` on disk, but the host serves those files at their own
		   address. Covers kept in the repo and never uploaded to the bucket are found there. */
		return new Response(null, {
			status: 302,
			headers: {
				location: `/${rel.split('/').map(encodeURIComponent).join('/')}`,
				'cache-control': 'public, max-age=3600'
			}
		});
	}
	const stream = Readable.toWeb(createReadStream(local)) as ReadableStream;
	const contentType = local.endsWith('.png')
		? 'image/png'
		: local.endsWith('.webp')
			? 'image/webp'
			: 'image/jpeg';
	return new Response(stream, {
		headers: {
			'content-type': contentType,
			'cache-control': 'public, max-age=3600'
		}
	});
};
