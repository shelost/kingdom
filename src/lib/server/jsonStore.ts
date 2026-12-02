import { error } from '@sveltejs/kit';
import { dev } from '$app/environment';
import fs from 'node:fs/promises';

/** The dev-only stores write files under src/; on a deployed build there is no disk to write. */
export function requireDev(what: string): void {
	if (!dev) error(403, `${what} write to disk only in local dev`);
}

/** Parse a JSON file; a missing file reads as `fallback()`. */
export async function readJson<T>(file: string, clean: (raw: unknown) => T, fallback: () => T): Promise<T> {
	try {
		return clean(JSON.parse(await fs.readFile(file, 'utf-8')));
	} catch (err) {
		if ((err as NodeJS.ErrnoException).code === 'ENOENT') return fallback();
		throw err;
	}
}

export async function writeJson(file: string, data: unknown): Promise<void> {
	await fs.writeFile(file, JSON.stringify(data, null, '\t') + '\n');
}

/** Runs read-modify-write tasks one at a time, so quick clicks don't race on the file. */
export function serial(): <T>(task: () => Promise<T>) => Promise<T> {
	let queue: Promise<unknown> = Promise.resolve();
	return (task) => {
		const run = queue.then(task);
		queue = run.catch(() => undefined);
		return run;
	};
}

/** A flat `{ id: value }` picks file (covers, posters, spines). */
export function picksFile(file: string) {
	const read = () =>
		readJson<Record<string, string>>(
			file,
			(raw) => (raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, string>) : {}),
			() => ({})
		);
	const run = serial();
	return {
		read,
		set: (id: string, value: string) =>
			run(async () => {
				const picks = await read();
				picks[id] = value;
				await writeJson(file, picks);
				return picks;
			})
	};
}
