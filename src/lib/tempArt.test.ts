import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const files = () =>
	(fs.readdirSync('worlds/king-for-all', { recursive: true }) as string[])
		.filter((f) => /\.(md|json)$/.test(f))
		.map((f) => path.join('worlds/king-for-all', f));

describe('pictures the world names', () => {
	it('are never left out of a deploy', () => {
		const left = new Set(
			fs
				.readFileSync('.vercelignore', 'utf8')
				.split('\n')
				.filter((l) => l.startsWith('static/temp/'))
				.map((l) => l.slice('static'.length))
		);
		const named = new Set<string>();
		for (const f of files())
			for (const [p] of fs.readFileSync(f, 'utf8').matchAll(/\/temp\/[^\s"'`)\],?]+/g)) named.add(p);
		expect(named.size).toBeGreaterThan(300);
		expect([...named].filter((p) => left.has(p))).toEqual([]);
	});

	it('are in the list the build writes', () => {
		const list = fs.readFileSync('src/lib/tempArtInventory.ts', 'utf8');
		const missing = files()
			.flatMap((f) => [...fs.readFileSync(f, 'utf8').matchAll(/\/temp\/[^\s"'`)\],?]+/g)].map(([p]) => p))
			.filter((p) => fs.existsSync(path.join('static', p)) && !list.includes(`'${p}'`));
		expect([...new Set(missing)]).toEqual([]);
	});
});
