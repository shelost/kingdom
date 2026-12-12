/**
 * The printed face for hanja on a share card (Noto Serif KR): which of its files hold a
 * given word. The face ships as some 120 small files, each with a `unicode-range`; a card
 * needs only the one or two that carry its characters, so the route reads those and no more.
 *
 * Without them the hanja of a Tang or Yamato name, a Chinese story, or any character Stele
 * does not yet have are drawn as empty boxes.
 *
 * The printed face is a Korean one. It has 覇, 鎭 and 靑 but not the Chinese and Japanese forms
 * 霸, 鎮 and 青, which a browser would borrow from the reader's own machine. A card has no such
 * machine to borrow from, so `hanjaDrawable` lets the card leave such a word off instead.
 */

/** How many files of the printed face one card may load: a card shows at most 12 hanja. */
export const PRINT_FILES = 12;

type Face = { file: string; ranges: [number, number][] };

const parsed = new Map<string, Face[]>();

/** Every `@font-face` of a stylesheet: its WOFF file's name and the code points it covers. */
function faces(css: string): Face[] {
	let list = parsed.get(css);
	if (list) return list;
	list = [];
	for (const [block] of css.matchAll(/@font-face\s*\{[^}]*\}/g)) {
		const file = block.match(/url\(['"]?([^)'"]+\.woff)['"]?\)/)?.[1].split('/').pop();
		const range = block.match(/unicode-range:\s*([^;]+);/)?.[1];
		if (!file || !range) continue;
		const ranges = range.split(',').flatMap((part): [number, number][] => {
			const m = part.trim().match(/^U\+([0-9a-f]+)(?:-([0-9a-f]+))?$/i);
			return m ? [[parseInt(m[1], 16), parseInt(m[2] ?? m[1], 16)]] : [];
		});
		list.push({ file, ranges });
	}
	parsed.set(css, list);
	return list;
}

const isHanja = (code: number) =>
	(code >= 0x3400 && code <= 0x4dbf) || (code >= 0x4e00 && code <= 0x9fff) || (code >= 0xf900 && code <= 0xfaff) || code >= 0x20000;

/** The files that hold the hanja of `text`, in the order its characters first need them. */
export function hanjaFiles(text: string, css: string, max = PRINT_FILES): string[] {
	const found: string[] = [];
	for (const char of text) {
		const code = char.codePointAt(0)!;
		if (!isHanja(code)) continue;
		const face = faces(css).find((f) => f.ranges.some(([from, to]) => code >= from && code <= to));
		if (face && !found.includes(face.file)) found.push(face.file);
		if (found.length >= max) break;
	}
	return found;
}

/** True when each hanja of `text` is held by one of these stylesheets' faces. */
export function hanjaDrawable(text: string, ...stylesheets: string[]): boolean {
	for (const char of text) {
		const code = char.codePointAt(0)!;
		if (!isHanja(code)) continue;
		if (!stylesheets.some((css) => faces(css).some((f) => f.ranges.some(([from, to]) => code >= from && code <= to)))) return false;
	}
	return true;
}
