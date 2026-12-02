import { buildCanon } from '../visual-canon.mjs';

const sets = [
	['yard', ['yanggil', 'gungye'], { year: 892, hat: false }],
	['bar', ['kyunhwon', 'singeom'], { year: 935, hat: false }],
	['brothers', ['yanggeom', 'yonggeom'], { year: 935, hat: false }],
	['door', ['neungye', 'aebok'], { year: 935, hat: false }],
	['favorite', ['geumgang'], { year: 935, hat: false }]
];

for (const [name, ids, opts] of sets) {
	const { refs, text } = buildCanon(ids, opts);
	console.log('\n== ' + name + ' ==');
	console.log(refs.join('\n'));
	console.log(text.slice(0, 1200));
}
