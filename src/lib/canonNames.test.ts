import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Names the story never uses, wherever a reader could see them (see `.cursor/rules/worldbuilding.mdc`).
 * The patterns are case-sensitive on purpose: ids, file names and code constants such as `paektu`,
 * `pl_baekdu.png` and `PAEKTU` are not names a reader sees, and they pass.
 */
const BANNED = [
	// one exception, by the author's word (2026-12-05): the range keeps its real name, Baekdu-daegan / 백두대간
	{ say: 'Taebek', rx: /\b(?:Paektu|Pektu|Paekdu|Baekdu(?!-daegan)|Baektu|Changbai)\b/g },
	{ say: '태백', rx: /백두(?!대간)|白頭|장백|長白/g }
];

const ROOTS = ['src', 'docs', 'worlds'];
const KINDS = /\.(?:ts|svelte|json|md)$/;
const SELF = join('src', 'lib', 'canonNames.test.ts');
// the note that states the rule has to name what it bans
const RULE_NOTE = join('docs', 'brain', 'world', 'mount-taebek.md');

function files(): string[] {
	return ROOTS.flatMap((root) =>
		readdirSync(root, { recursive: true, encoding: 'utf8' })
			.map((f) => join(root, f))
			.filter((f) => KINDS.test(f) && f !== SELF && f !== RULE_NOTE)
	);
}

describe('canon names', () => {
	it('the mountain of the descent is only ever Mount Taebek', () => {
		const found: string[] = [];
		for (const file of files()) {
			let text = readFileSync(file, 'utf8');
			// place-ground.json links to other people's pages, whose titles and addresses name the mountain their own way;
			// our captions and credits in the same file stay under the rule
			if (file.endsWith('place-ground.json')) text = text.replace(/"(url|label)": "[^"\n]*"/g, '"$1": ""');
			// concept-prompts.json is the record of the commands typed into Midjourney, kept word for word
			if (file.endsWith('concept-prompts.json')) continue;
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
