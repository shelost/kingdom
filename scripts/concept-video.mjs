#!/usr/bin/env node
/**
 * Hang liked animation clips (Midjourney Animate, Kling) on the concept still each was made from,
 * so the concept wall plays the clip while the pointer rests on the still.
 *
 *   node scripts/concept-video.mjs <video.mp4 | folder> …          match only, and report
 *   node scripts/concept-video.mjs --save <video.mp4 | folder> …   also upload and set `video`
 *   node scripts/concept-video.mjs --save --as <concept-id> <video.mp4>   skip matching
 *   … --name <file-name>   upload as `<file-name>.mp4` instead of `<id>.mp4` (a Kling take hung from
 *     the wall keeps its own name, so the clip it replaces stays in the bucket)
 *
 * A clip starts on its still (both tools animate from the picture), so the match is by eye: the
 * clip's first frame against every concept picture, each shrunk to 24×24 grey, by mean difference
 * after evening out the brightness. A match closer than MATCH is taken; anything else is reported
 * with its three nearest pictures so a person can pass `--as`. The pictures come from the public
 * concept bucket and are cached (tiny) in scripts/.cache/concept-thumbs/.
 *
 * Saving makes a web copy (H.264, long edge 960, no sound, fast start), uploads it to the R2
 * bucket `kingforall-video` (the clips' own bucket) as `<id>.mp4` with wrangler, and sets `video` on the entry in
 * src/lib/data/concept.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const JSON_PATH = path.join(ROOT, 'src/lib/data/concept.json');
const CACHE = path.join(ROOT, 'scripts/.cache/concept-thumbs');
const OUT = path.join(ROOT, 'scripts/.cache/concept-video');
const BUCKET = 'kingforall-video';
const PUBLIC = 'https://pub-7cb5f7ec7ba043729413fd996830c04a.r2.dev';
const N = 24;
const MATCH = 0.06;

const args = process.argv.slice(2);
const save = args.includes('--save');
const asAt = args.indexOf('--as');
const forced = asAt >= 0 ? args[asAt + 1] : null;
const nameAt = args.indexOf('--name');
const named = nameAt >= 0 ? args[nameAt + 1] : null;
if (named != null && !/^[\w-]{1,120}$/.test(named)) {
	console.error('--name takes letters, digits, - and _ only');
	process.exit(1);
}
const inputs = args.filter((a, i) => !a.startsWith('--') && (asAt < 0 || i !== asAt + 1) && (nameAt < 0 || i !== nameAt + 1));
if (!inputs.length) {
	console.error('Usage: node scripts/concept-video.mjs [--save] [--as <concept-id>] <video.mp4 | folder> …');
	process.exit(1);
}
const videos = inputs.flatMap((p) =>
	fs.statSync(p).isDirectory()
		? fs
				.readdirSync(p)
				.filter((f) => /\.(mp4|mov|webm)$/i.test(f))
				.map((f) => path.join(p, f))
		: [p]
);

/** A picture or frame as N×N grey values 0–1, brightness evened out (mean 0, spread 1). */
function grey(input, seek) {
	const raw = execFileSync(
		'ffmpeg',
		['-v', 'error', ...(seek ? ['-ss', seek] : []), '-i', input, '-frames:v', '1', '-vf', `scale=${N}:${N}:flags=area,format=gray`, '-f', 'rawvideo', '-'],
		{ maxBuffer: 1 << 20 }
	);
	const v = Array.from(raw, (b) => b / 255);
	const mean = v.reduce((a, b) => a + b, 0) / v.length;
	const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length) || 1;
	return v.map((x) => (x - mean) / sd);
}
const distance = (a, b) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) / a.length / 4;

const entries = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
fs.mkdirSync(CACHE, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

function thumbs() {
	const out = new Map();
	let fetched = 0;
	for (const a of entries) {
		if (!a.file || a.hidden) continue;
		const file = path.join(CACHE, `${a.id}.json`);
		if (fs.existsSync(file)) {
			out.set(a.id, JSON.parse(fs.readFileSync(file, 'utf8')));
			continue;
		}
		try {
			const g = grey(`${PUBLIC}/${a.file}`);
			fs.writeFileSync(file, JSON.stringify(g.map((x) => Math.round(x * 1000) / 1000)));
			out.set(a.id, g);
			if (++fetched % 50 === 0) console.error(`  fetched ${fetched} pictures…`);
		} catch {
			console.error(`  could not read ${a.id}`);
		}
	}
	return out;
}

const pics = forced ? null : thumbs();
const report = [];
for (const v of videos) {
	let id = forced;
	let note = 'given with --as';
	if (!id) {
		const f = grey(v, '0');
		const near = [...pics].map(([pid, g]) => [pid, distance(f, g)]).sort((x, y) => x[1] - y[1]);
		const [best, d] = near[0];
		const gap = near[1][1] - d;
		note = `best ${best} (${d.toFixed(3)}), then ${near
			.slice(1, 3)
			.map(([p, x]) => `${p} (${x.toFixed(3)})`)
			.join(', ')}`;
		if (d < MATCH && gap > 0.01) id = best;
	}
	const entry = id && entries.find((a) => a.id === id);
	if (!entry) {
		report.push(`NO MATCH  ${path.basename(v)}\n          ${note}`);
		continue;
	}
	if (!save) {
		report.push(`MATCH     ${path.basename(v)} → ${id}\n          ${note}`);
		continue;
	}
	const key = `${named ?? id}.mp4`;
	const web = path.join(OUT, key);
	execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', v, '-an', '-vf', "scale='if(gt(iw,ih),960,-2)':'if(gt(iw,ih),-2,960)'", '-c:v', 'libx264', '-crf', '24', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', web]);
	try {
		execFileSync(
			'npx',
			['-y', 'wrangler', 'r2', 'object', 'put', `${BUCKET}/${key}`, '--file', web, '--remote', '--content-type', 'video/mp4', '--cache-control', 'public, max-age=86400'],
			{ stdio: 'pipe' }
		);
	} catch {
		report.push(`UPLOAD FAILED  ${path.basename(v)} → ${id} (is wrangler signed in?)`);
		continue;
	}
	entry.video = key;
	report.push(`SAVED     ${path.basename(v)} → ${id} (${(fs.statSync(web).size / 1e6).toFixed(1)} MB)\n          ${note}`);
}
if (save) fs.writeFileSync(JSON_PATH, JSON.stringify(entries, null, '\t') + '\n');
console.log(report.join('\n'));
