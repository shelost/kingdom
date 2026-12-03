import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Names the story never uses, wherever a reader could see them (see `.cursor/rules/worldbuilding.mdc`).
 * The patterns are case-sensitive on purpose: ids, file names and code constants such as `paektu`,
 * `pl_baekdu.png` and `PAEKTU` are not names a reader sees, and they pass.
 */
const BANNED = [
	{ say: 'Taebek', rx: /\b(?:Paektu|Pektu|Paekdu|Baekdu|Baektu|Changbai)\b/g },
	{ say: '태백', rx: /백두|白頭|장백|長白/g }
];

const ROOTS = ['src', 'docs'];
const KINDS = /\.(?:ts|svelte|json|md)$/;
const SELF = join('src', 'lib', 'canonNames.test.ts');

function files(): string[] {
	return ROOTS.flatMap((root) =>
		readdirSync(root, { recursive: true, encoding: 'utf8' })
			.map((f) => join(root, f))
			.filter((f) => KINDS.test(f) && f !== SELF)
	);
}

describe('canon names', () => {
	it('the mountain of the descent is only ever Mount Taebek', () => {
		const found: string[] = [];
		for (const file of files()) {
			const text = readFileSync(file, 'utf8');
			for (const { say, rx } of BANNED) {
				for (const m of text.matchAll(rx)) {
					const line = text.slice(0, m.index).split('\n').length;
					found.push(`${file}:${line} “${m[0]}” → ${say}`);
				}
			}
		}
		expect(found).toEqual([]);
	});
});
