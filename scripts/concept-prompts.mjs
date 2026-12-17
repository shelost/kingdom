#!/usr/bin/env node
/**
 * Read the full Midjourney prompt out of downloaded PNGs into `src/lib/data/concept-prompts.json`.
 *
 * Midjourney writes the prompt into every PNG it hands out (a tEXt chunk named "Description",
 * ending in "Job ID: <job>"). The file name holds the job id and image index too. So:
 *
 *   node scripts/concept-prompts.mjs ~/Downloads/midjourney-liked [more folders…]
 *
 * matches each concept entry's `url` job id to a PNG (searched deeply) and stores its prompt,
 * keyed by entry id. Prompts already stored are kept unless a PNG gives a new one.
 * The page loads this file only when someone asks to see a prompt.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const JSON_PATH = path.join(ROOT, 'src/lib/data/concept.json');
export const PROMPTS_PATH = path.join(ROOT, 'src/lib/data/concept-prompts.json');

/** The prompt in a Midjourney PNG, without its trailing "Job ID", or null. */
export function promptOfPng(file) {
	const fd = fs.openSync(file, 'r');
	const head = Buffer.alloc(Math.min(fs.fstatSync(fd).size, 512 * 1024));
	fs.readSync(fd, head, 0, head.length, 0);
	fs.closeSync(fd);
	for (let i = 8; i + 8 <= head.length; ) {
		const n = head.readUInt32BE(i);
		const type = head.toString('latin1', i + 4, i + 8);
		if (type === 'IDAT' || type === 'IEND') break;
		if (type === 'tEXt') {
			const body = head.subarray(i + 8, i + 8 + n);
			const z = body.indexOf(0);
			if (body.toString('latin1', 0, z) === 'Description')
				return body.subarray(z + 1).toString('utf8').replace(/\s*Job ID:\s*\S+\s*$/, '').trim();
		}
		i += 12 + n;
	}
	return null;
}

/** The model a prompt asked for: "Midjourney V8.2", "Niji 7", or plain "Midjourney" when it names no version. */
export function modelOf(prompt) {
	const niji = prompt.match(/--niji\s+([\d.]+)/);
	if (niji) return `Niji ${niji[1]}`;
	const v = prompt.match(/--(?:v|version)\s+([\d.]+)/);
	return v ? `Midjourney V${v[1]}` : 'Midjourney';
}

/** Set every entry's `model` from its prompt. */
export function setModels(entries, prompts) {
	for (const a of entries) a.model = prompts[a.id] ? modelOf(prompts[a.id]) : (a.model ?? 'Midjourney');
}

export const jobOf = (url) => url?.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i)?.[1]?.toLowerCase();

function* walk(d) {
	for (const e of fs.readdirSync(d, { withFileTypes: true })) {
		const p = path.join(d, e.name);
		if (e.isDirectory()) yield* walk(p);
		else if (/\.png$/i.test(e.name)) yield p;
	}
}

export function readPrompts() {
	return fs.existsSync(PROMPTS_PATH) ? JSON.parse(fs.readFileSync(PROMPTS_PATH, 'utf8')) : {};
}
export function writePrompts(prompts) {
	const sorted = Object.fromEntries(Object.entries(prompts).sort(([a], [b]) => a.localeCompare(b)));
	fs.writeFileSync(PROMPTS_PATH, JSON.stringify(sorted, null, '\t') + '\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const dirs = process.argv.slice(2).filter((d) => fs.existsSync(d));
	if (!dirs.length) {
		console.error('Usage: node scripts/concept-prompts.mjs <folder of Midjourney PNGs> [more folders]');
		process.exit(1);
	}
	const byJob = new Map();
	for (const d of dirs)
		for (const f of walk(d)) {
			const job = jobOf(path.basename(f));
			if (job && !byJob.has(job)) {
				const p = promptOfPng(f);
				if (p) byJob.set(job, p);
			}
		}
	const entries = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
	const prompts = readPrompts();
	let added = 0;
	const without = [];
	for (const a of entries) {
		const p = byJob.get(jobOf(a.url));
		if (p) {
			if (prompts[a.id] !== p) added++;
			prompts[a.id] = p;
		} else if (!prompts[a.id]) without.push(a.id);
	}
	writePrompts(prompts);
	setModels(entries, prompts);
	fs.writeFileSync(JSON_PATH, JSON.stringify(entries, null, '\t') + '\n');
	console.log(`Prompts: ${added} new or changed, ${Object.keys(prompts).length} in all.`);
	if (without.length) console.log(`No prompt yet (${without.length}): ${without.join(' ')}`);
}
