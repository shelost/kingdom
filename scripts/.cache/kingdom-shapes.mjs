import { BORDER_SITES, holderAt } from '../../src/lib/borders.ts';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';

const year = 642;
const skip = new Set(['ulleung', 'usan', 'jeju', 'tamla']);
const ids = ['goguryeo', 'baekje', 'silla'];
const out = '/tmp/kingdom-shapes';
mkdirSync(out, { recursive: true });

const land = readFileSync('static/map-land.svg', 'utf8');
const defs = land.match(/<defs>[\s\S]*<\/defs>/)?.[0];
if (!defs) throw new Error('no land defs');

for (const id of ids) {
	const sites = BORDER_SITES.filter((s) => holderAt(s, year).polity === id && s.d && !skip.has(s.id));
	const paths = sites.map((s) => `<path d="${s.d}"/>`).join('');
	const svg = `<?xml version="1.0"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1190" height="1684" viewBox="0 0 595 842">
${defs}
<rect width="595" height="842" fill="#ffffff"/>
<g fill="#111111" stroke="#111111" stroke-width="2.5" stroke-linejoin="round" mask="url(#land)">${paths}</g>
</svg>`;
	writeFileSync(`${out}/${id}-coast.svg`, svg);
	console.log(id, sites.length);
}
