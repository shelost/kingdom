import { error } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Data files in the repo that the live site may change. In dev they are read and written on disk,
 * as every dev store is. On a deployed build there is no disk to keep them, so a write becomes a
 * commit to `main` through the GitHub API, and Vercel builds it like any other push: the change is
 * in the repo for good, where agents and later sessions read it.
 *
 * Needs, on Vercel: `GITHUB_TOKEN` (a fine-grained token with Contents: read and write on the repo)
 * and `GITHUB_REPO` (`owner/name`, default `shelost/kingdom`). `GITHUB_BRANCH` defaults to `main`.
 */
const repo = () => env.GITHUB_REPO?.trim() || 'shelost/kingdom';
const branch = () => env.GITHUB_BRANCH?.trim() || 'main';
const token = () => env.GITHUB_TOKEN?.trim() || '';

/** Whether this server can keep a change: always in dev, and on a build that holds a GitHub token. */
export const canWriteRepo = () => dev || !!token();

async function gh<T>(url: string, init: RequestInit = {}): Promise<T> {
	const res = await fetch(`https://api.github.com/repos/${repo()}${url}`, {
		...init,
		headers: {
			authorization: `Bearer ${token()}`,
			accept: 'application/vnd.github+json',
			'x-github-api-version': '2022-11-28',
			'user-agent': 'kingforall-site',
			...(init.body ? { 'content-type': 'application/json' } : {})
		}
	});
	if (!res.ok) {
		const e = new Error(`GitHub ${res.status}: ${(await res.text()).slice(0, 200)}`) as Error & { status: number };
		e.status = res.status;
		throw e;
	}
	return (await res.json()) as T;
}

/** The file as it stands now: on disk in dev, at the tip of the branch on a build (not the deployed copy, which lags). */
export async function readRepoText(file: string): Promise<string | null> {
	if (dev || !token()) {
		try {
			return await fs.readFile(path.resolve(file), 'utf-8');
		} catch (err) {
			if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
			throw err;
		}
	}
	try {
		const res = await fetch(`https://api.github.com/repos/${repo()}/contents/${file}?ref=${branch()}`, {
			headers: {
				authorization: `Bearer ${token()}`,
				accept: 'application/vnd.github.raw+json',
				'x-github-api-version': '2022-11-28',
				'user-agent': 'kingforall-site'
			}
		});
		if (res.status === 404) return null;
		if (!res.ok) throw new Error(`GitHub ${res.status}`);
		return await res.text();
	} catch (err) {
		console.error('readRepoText', file, err);
		error(502, 'Could not read the repo');
	}
}

/**
 * Write the files in one change: on disk in dev, else one commit on the branch. `update` gets each
 * file's current text and returns the new text, so a commit made between read and write is not lost
 * (a conflicting ref update is retried from a fresh read).
 */
export async function writeRepoFiles(
	files: string[],
	update: (current: Record<string, string | null>) => Record<string, string>,
	message: string
): Promise<void> {
	if (dev) {
		const current: Record<string, string | null> = {};
		for (const f of files) current[f] = await readRepoText(f);
		const next = update(current);
		for (const [f, text] of Object.entries(next)) await fs.writeFile(path.resolve(f), text);
		return;
	}
	if (!token()) error(503, 'This site cannot save yet: GITHUB_TOKEN is not set');
	for (let attempt = 0; attempt < 4; attempt++) {
		const ref = await gh<{ object: { sha: string } }>(`/git/ref/heads/${branch()}`);
		const head = await gh<{ tree: { sha: string } }>(`/git/commits/${ref.object.sha}`);
		const current: Record<string, string | null> = {};
		for (const f of files) current[f] = await readAt(f, ref.object.sha);
		const next = update(current);
		const tree = await gh<{ sha: string }>(`/git/trees`, {
			method: 'POST',
			body: JSON.stringify({
				base_tree: head.tree.sha,
				tree: Object.entries(next).map(([f, content]) => ({ path: f, mode: '100644', type: 'blob', content }))
			})
		});
		const commit = await gh<{ sha: string }>(`/git/commits`, {
			method: 'POST',
			body: JSON.stringify({ message, tree: tree.sha, parents: [ref.object.sha] })
		});
		try {
			await gh(`/git/refs/heads/${branch()}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha, force: false }) });
			return;
		} catch (err) {
			// someone pushed in between: read again and lay the change over theirs
			if ((err as { status?: number }).status !== 422) throw err;
		}
	}
	error(409, 'The repo kept moving; try again');
}

async function readAt(file: string, sha: string): Promise<string | null> {
	const res = await fetch(`https://api.github.com/repos/${repo()}/contents/${file}?ref=${sha}`, {
		headers: {
			authorization: `Bearer ${token()}`,
			accept: 'application/vnd.github.raw+json',
			'x-github-api-version': '2022-11-28',
			'user-agent': 'kingforall-site'
		}
	});
	if (res.status === 404) return null;
	if (!res.ok) throw new Error(`GitHub ${res.status}`);
	return await res.text();
}
