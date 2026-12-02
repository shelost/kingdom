import story from '../../src/lib/data/story.json' with { type: 'json' };
import { byId, KINGDOMS } from '../../src/lib/people.ts';

const FOREIGN = new Set(['tang', 'yamato']);
const lines = new Map();
const blocks = new Map();
const words = new Map();
const entries = new Map();

function add(map, id, n = 1) {
	map.set(id, (map.get(id) || 0) + n);
}
function addEntry(id, title) {
	if (!entries.has(id)) entries.set(id, new Set());
	entries.get(id).add(title);
}

function keep(id) {
	const p = byId.get(id);
	if (!p) return false;
	if (p.godTier) return false;
	if (p.kingdom === 'underworld' || p.kingdom === 'other') return false;
	if (FOREIGN.has(p.kingdom)) return false;
	return true;
}

for (const ch of story) {
	for (const e of ch.entries || []) {
		const walk = (arr) => {
			for (const b of arr || []) {
				if (b.kind === 'flashback') continue;
				if (b.kind === 'dialogue') {
					const id = b.person || b.speaker;
					if (!id || !keep(id)) continue;
					const n = (b.lines || b.en || []).length || 1;
					add(lines, id, n);
					add(blocks, id, 1);
					const en = (b.en || []).join(' ');
					add(words, id, en.split(/\s+/).filter(Boolean).length);
					addEntry(id, e.title);
				}
			}
		};
		walk(e.blocks);
	}
}

const ranked = [...lines.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20);
console.log('| # | Character | Country | Lines | Blocks | Episodes |');
console.log('|---|---|---|---:|---:|---:|');
for (const [i, [id, n]] of ranked.entries()) {
	const p = byId.get(id);
	const country = KINGDOMS[p.kingdom]?.label || p.kingdom;
	console.log(`| ${i + 1} | ${p.name} | ${country} | ${n} | ${blocks.get(id)} | ${entries.get(id).size} |`);
}
