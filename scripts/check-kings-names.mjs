/**
 * Check each Hebrew name in src/lib/kings/names.ts against the pointed text of the verse it cites,
 * and its spelling against the rule at the top of that file.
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

/**
 * How a pointed Hebrew name should be spelled: the rule at the top of names.ts.
 * א and ע come out as nothing, and a doubled y, sh or ts is written once.
 */
const LETTER = { ב: 'b', ג: 'g', ד: 'd', ה: 'h', ו: 'w', ז: 'z', ח: 'h', ט: 't', י: 'y', כ: 'k', ך: 'k', ל: 'l', מ: 'm', ם: 'm', נ: 'n', ן: 'n', ס: 's', פ: 'p', ף: 'p', צ: 'ts', ץ: 'ts', ק: 'q', ר: 'r', ת: 't', א: '', ע: '' };
const VOWEL = { '\u05B1': 'e', '\u05B2': 'a', '\u05B3': 'o', '\u05B4': 'i', '\u05B5': 'e', '\u05B6': 'e', '\u05B7': 'a', '\u05B8': 'a', '\u05B9': 'o', '\u05BA': 'o', '\u05BB': 'u' };
/** Vowels the signs leave open: a short o written like a long a, or a shewa that may or may not sound. */
const BY_HAND = { Noomi: 'נָעֳמִי', Orpa: 'עָרְפָּה', Omri: 'עָמְרִי', Yarobam: 'יָרָבְעָם', Sisera: 'סִיסְרָא', 'Malkat-Sheba': 'מַלְכַּת־שְׁבָא', Mikayehu: 'מִיכָיְהוּ', Golyat: 'גָּלְיָת', Tsora: 'צָרְעָה', Shomeron: 'שֹׁמְרוֹן', Shopetim: 'שֹׁפְטִים', Tsarepat: 'צָרְפַת', YHWH: 'יהוה', Natsrat: 'נצרת' };

function spell(word) {
	const L = [];
	for (const ch of word.normalize('NFD')) {
		if (/[א-ת]/.test(ch)) L.push({ c: ch, marks: '' });
		else if (L.length) L[L.length - 1].marks += ch;
	}
	let out = '';
	L.forEach((l, i) => {
		const before = L[i - 1];
		const last = i === L.length - 1;
		const dot = l.marks.includes('\u05BC');
		const shewa = l.marks.includes('\u05B0');
		const vowel = [...l.marks].map((m) => VOWEL[m] ?? '').join('');
		const vowelBefore = !!before && [...before.marks].some((m) => VOWEL[m]);
		if (l.c === 'ו' && dot && !vowel && !shewa) return void (out += 'u');
		if (l.c === 'ו' && vowel === 'o' && !vowelBefore) return void (out += 'o');
		if (l.c === 'י' && !vowel && !dot && !shewa && before && /[\u05B4-\u05B6]/.test(before.marks)) return;
		if (l.c === 'ה' && last && !dot) return;
		const letter = l.c === 'ש' ? (l.marks.includes('\u05C2') ? 's' : 'sh') : LETTER[l.c];
		if (last && vowel === 'a' && (l.c === 'ח' || l.c === 'ע')) return void (out += 'a' + letter);
		const twice = dot && vowelBefore && l.c !== 'י' && l.c !== 'ש' && l.c !== 'צ' && l.c !== 'ה';
		const sounds = shewa && !last && (!before || before.marks.includes('\u05B0') || (dot && !'בגדכפת'.includes(l.c)));
		out += (twice ? letter : '') + letter + vowel + (sounds ? 'e' : '');
	});
	return out;
}
const flat = (s) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/ai$/, 'ay');

let bad = 0;
const seen = new Set();
for (const n of KINGS_NAMES) {
	if (seen.has(n.name)) { console.log('DUPLICATE', n.name); bad++; }
	seen.add(n.name);
	if (n.lang === 'he' && BY_HAND[n.name] !== n.script) {
		const rule = n.script.split(/[\s־]/).map(spell).join('');
		if (flat(n.name) !== flat(rule)) { console.log('SPELLING', n.name, n.script, 'the rule gives', rule); bad++; }
	}
	const heb = n.hebrew ?? (n.lang === 'he' ? n.script : '');
	if (!heb || !n.ref) continue;
	const words = verse(n.ref);
	if (!words) { console.log('NO VERSE', n.name, n.ref); bad++; continue; }
	const text = words.map(plain).join('');
	if (text.includes(plain(heb))) continue;
	// After a prefix or a vowel a name can lose a dagesh; before a pause a vowel can lengthen.
	const soften = (t) => plain(t).normalize('NFD').replace(/\u05BC/g, '').replace(/\u05B8/g, '\u05B7').replace(/\u05B6/g, '\u05B7');
	if (soften(text).includes(soften(heb))) continue;
	// A prefix can also swallow the short vowel of a first y: bi-rushalayim.
	if (heb.startsWith('יְ') && text.includes(plain(heb.replace('יְ', 'י')))) continue;
	const near = words.filter((w) => letters(w).includes(letters(heb).slice(0, 3)));
	console.log('MISMATCH', n.name, n.ref, heb, '| verse has:', near.join(' ') || words.join(' '));
	bad++;
}
console.log(`${KINGS_NAMES.length} names, ${bad} to look at`);
process.exit(bad ? 1 : 0);
