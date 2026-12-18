#!/usr/bin/env node
/**
 * Save Midjourney downloads into the concept gallery.
 *
 * Midjourney's CDN refuses every request that is not from midjourney.com (403), so an entry in
 * `src/lib/data/concept.json` that has only a `url` shows nothing. Download the pictures from
 * midjourney.com (select them, Download), then run:
 *
 *   node scripts/concept-import.mjs ~/Downloads/midjourney
 *
 * Each entry's url names a job id and an image index (`/<job>/0_<index>.png`). The script finds
 * the file in the folder (searched deeply) whose name holds that job id, and the right index when
 * a job has several; makes `<id>.jpg`, long edge 2048, JPEG about 85 (macOS sips); uploads it to the
 * R2 bucket `kingforall-concept` with wrangler (sign in once with `npx wrangler login`); and sets `file`
 * and `ratio` on the entry, and keeps the PNG's prompt in `concept-prompts.json`. The pictures are not kept in the repo. It reports what it could not match
 * or upload; an entry whose upload failed is left without `file`, so the next run tries it again.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { promptOfPng, readPrompts, setModels, writePrompts } from './concept-prompts.mjs';

const dir = process.argv[2];
if (!dir || !fs.existsSync(dir)) {
	console.error('Usage: node scripts/concept-import.mjs <folder of Midjourney downloads>');
	process.exit(1);
}

const ROOT = path.resolve(import.meta.dirname, '..');
/** `CONCEPT_JSON=src/lib/data/kings.json` imports into the Kingdom of the Lord tab instead. */
const JSON_PATH = path.resolve(ROOT, process.env.CONCEPT_JSON ?? 'src/lib/data/concept.json');
const OUT = path.join(ROOT, 'scripts/.cache/concept');
const BUCKET = 'kingforall-concept';
fs.mkdirSync(OUT, { recursive: true });
const entries = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
const prompts = readPrompts();

function* walk(d) {
	for (const e of fs.readdirSync(d, { withFileTypes: true })) {
		const p = path.join(d, e.name);
		if (e.isDirectory()) yield* walk(p);
		else if (/\.(png|jpe?g|webp)$/i.test(e.name)) yield p;
	}
}
const files = [...walk(dir)];

let saved = 0;
const missing = [];
for (const a of entries) {
	if (a.file || !a.url) continue;
	const m = a.url.match(/midjourney\.com\/([0-9a-f-]{36})\/\d+_(\d+)/i);
	if (!m) continue;
	const [, job, index] = m;
	const hits = files.filter((f) => path.basename(f).toLowerCase().includes(job.toLowerCase()));
	const pick =
		hits.length === 1
			? hits[0]
			: hits.find((f) => new RegExp(`[_-]${index}\\.(png|jpe?g|webp)$`, 'i').test(path.basename(f)));
	if (!pick) {
		missing.push(`${a.id}  (${job} #${index}${hits.length ? `, ${hits.length} files for the job but none marked ${index}` : ''})`);
		continue;
	}
	if (/\.png$/i.test(pick)) {
		const p = promptOfPng(pick);
		if (p) prompts[a.id] = p;
	}
	const out = path.join(OUT, `${a.id}.jpg`);
	execFileSync('sips', ['-Z', '2048', '-s', 'format', 'jpeg', '-s', 'formatOptions', '85', pick, '--out', out], { stdio: 'ignore' });
	const info = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', out], { encoding: 'utf8' });
	const w = Number(info.match(/pixelWidth: (\d+)/)?.[1]);
	const h = Number(info.match(/pixelHeight: (\d+)/)?.[1]);
	try {
		execFileSync(
			'npx',
			['-y', 'wrangler', 'r2', 'object', 'put', `${BUCKET}/${a.id}.jpg`, '--file', out, '--remote', '--content-type', 'image/jpeg', '--cache-control', 'public, max-age=604800, stale-while-revalidate=2592000'],
			{ stdio: 'ignore' }
		);
	} catch {
		missing.push(`${a.id}  (made ${path.relative(ROOT, out)}, but the upload to ${BUCKET} failed: is wrangler signed in?)`);
		continue;
	}
	fs.rmSync(out);
	a.file = `${a.id}.jpg`;
	if (w && h) a.ratio = Math.round((w / h) * 1000) / 1000;
	saved++;
}

setModels(entries, prompts);
fs.writeFileSync(JSON_PATH, JSON.stringify(entries, null, '\t') + '\n');
writePrompts(prompts);
console.log(`Saved ${saved}.`);
if (missing.length) console.log(`Not done (${missing.length}):\n  ${missing.join('\n  ')}`);
