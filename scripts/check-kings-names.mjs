/**
 * Check each Hebrew name in src/lib/kings/names.ts against the pointed text of the verse it cites.
 * The text is the Westminster Leningrad Codex in the Open Scriptures Hebrew Bible (npm `morphhb`).
 *
 *   npm pack morphhb && tar xzf morphhb-*.tgz
 *   node scripts/check-kings-names.mjs package/wlc
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KINGS_NAMES } from '../src/lib/kings/names.ts';

const dir = process.argv[2];
if (!dir) throw new Error('Usage: node scripts/check-kings-names.mjs <path to morphhb wlc folder>');

const books = new Map();
function verse(ref) {
	const book = ref.split('.')[0];
	if (!books.has(book)) books.set(book, readFileSync(join(dir, `${book}.xml`), 'utf8'));
	const xml = books.get(book);
	const from = xml.indexOf(`osisID="${ref}"`);
	if (from < 0) return null;
	const body = xml.slice(from, xml.indexOf('</verse>', from));
	return [...body.matchAll(/<w [^>]*>([^<]*)<\/w>/g)].map((m) => m[1]);
}

/** Letters and vowels only: no cantillation, meteg, maqaf, spaces or morpheme slashes. */
const plain = (s) => s.normalize('NFD').replace(/[\u0591-\u05AF\u05BD\u05BE\u05BF\u05C0\u05C3\s/]/g, '').normalize('NFC');
const letters = (s) => plain(s).normalize('NFD').replace(/[\u05B0-\u05C7]/g, '');

let bad = 0;
const seen = new Set();
for (const n of KINGS_NAMES) {
	if (seen.has(n.name)) { console.log('DUPLICATE', n.name); bad++; }
	seen.add(n.name);
	const heb = n.hebrew ?? (n.lang === 'he' ? n.script : '');
	if (!heb) continue;
	const words = verse(n.ref);
	if (!words) { console.log('NO VERSE', n.name, n.ref); bad++; continue; }
	const text = words.map(plain).join('');
	if (text.includes(plain(heb))) continue;
	// After a prefix or a vowel a name can lose a dagesh; before a pause a vowel can lengthen.
	const soften = (t) => plain(t).normalize('NFD').replace(/\u05BC/g, '').replace(/\u05B8/g, '\u05B7').replace(/\u05B6/g, '\u05B7');
	if (soften(text).includes(soften(heb))) continue;
	const near = words.filter((w) => letters(w).includes(letters(heb).slice(0, 3)));
	console.log('MISMATCH', n.name, n.ref, heb, '| verse has:', near.join(' ') || words.join(' '));
	bad++;
}
console.log(`${KINGS_NAMES.length} names, ${bad} to look at`);
process.exit(bad ? 1 : 0);
