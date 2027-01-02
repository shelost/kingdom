/** An entry's markdown, line by line, for reading as it is written ($lib/components/WikiSource). */

/** `?md=1` beside `?id=`: the entry is turned over to its file. */
export const MD_QUERY = 'md';

export type RawPiece = { text: string; kind?: 'mark' | 'link' | 'strong'; id?: string };
export type RawLine = { kind: 'facts' | 'head' | 'note' | 'text'; pieces: RawPiece[] };

const INLINE = /(\[\[[^\]|]+(?:\|[^\]]*)?\]\])|(\*\*[^*]+\*\*)/g;

function inline(text: string): RawPiece[] {
	const out: RawPiece[] = [];
	let from = 0;
	for (const m of text.matchAll(INLINE)) {
		if (m.index > from) out.push({ text: text.slice(from, m.index) });
		if (m[1]) out.push({ text: m[1], kind: 'link', id: m[1].slice(2, -2).split('|')[0].trim() });
		else out.push({ text: m[2], kind: 'strong' });
		from = m.index + m[0].length;
	}
	if (from < text.length || !out.length) out.push({ text: text.slice(from) });
	return out;
}

/** Every character of the file is kept, in order; only its role is named. */
export function readLines(text: string): RawLine[] {
	const lines = text.replace(/\n$/, '').split('\n');
	let facts = lines[0] === '---';
	let note = false;
	return lines.map((line, i): RawLine => {
		if (facts) {
			if (i > 0 && line === '---') facts = false;
			const key = /^(\s*(?:- )?[\w-]+:)(.*)$/.exec(line);
			return { kind: 'facts', pieces: key ? [{ text: key[1], kind: 'mark' }, { text: key[2] }] : [{ text: line, kind: line === '---' ? 'mark' : undefined }] };
		}
		if (note || line.startsWith('<!--')) {
			note = !line.includes('-->');
			return { kind: 'note', pieces: [{ text: line }] };
		}
		const head = /^(#{1,6} )(.*)$/.exec(line);
		if (head) return { kind: 'head', pieces: [{ text: head[1], kind: 'mark' }, { text: head[2] }] };
		const item = /^(\s*(?:[-*]|\d+\.) )(.*)$/.exec(line);
		return { kind: 'text', pieces: item ? [{ text: item[1], kind: 'mark' }, ...inline(item[2])] : inline(line) };
	});
}
