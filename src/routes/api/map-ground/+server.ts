import { dev } from '$app/environment';
import { error, json } from '@sveltejs/kit';
import { appendFile, mkdir, writeFile } from 'node:fs/promises';

/**
 * Dev only: takes one baked ground grid from /map/bake-ground (the browser computes the relief, since it
 * needs a canvas) and keeps it in scripts/.cache/map-ground/ for scripts/bake-map-ground.mjs to hand
 * to Blender. `?name=high-cosmos&part=0` with the head as JSON in `head` on part 0, and the arrays as the
 * bodies of the parts in order (small parts: the dev server keeps request bodies short).
 */
const DIR = 'scripts/.cache/map-ground';

export async function POST({ url, request }) {
	if (!dev) error(404, 'Not here');
	const name = url.searchParams.get('name') ?? '';
	if (!/^[a-z]+-[a-z]+$/.test(name)) error(400, 'Bad name');
	const part = Number(url.searchParams.get('part') ?? 0);
	const body = new Uint8Array(await request.arrayBuffer());
	await mkdir(DIR, { recursive: true });
	/* the grids are big and rebuilt at will: kept out of git */
	await writeFile(`${DIR}/.gitignore`, '*\n');
	if (part === 0) {
		const head = url.searchParams.get('head');
		if (!head) error(400, 'No head');
		await writeFile(`${DIR}/${name}.json`, head);
		await writeFile(`${DIR}/${name}.bin`, body);
	} else await appendFile(`${DIR}/${name}.bin`, body);
	return json({ ok: true, bytes: body.length });
}
