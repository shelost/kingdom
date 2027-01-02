/**
 * The YAML at the top of a page file, kept to the plain part every YAML tool agrees on: maps, lists,
 * words, numbers, yes-or-no values, quotes, `|` and `>` blocks and `#` comments. Anything cleverer
 * (anchors, tags, several documents) is refused with its line, never guessed at.
 */
import type { Json } from './world.ts';

const INDENT = '  ';
const WIDTH = 110;
const PLAIN = /^[\p{L}/_(“‘][^\n\t]*$/u;
const WORDISH = /^(?:true|false|null|yes|no|on|off|y|n|~)$/i;

const word = (s: string, flow: boolean) =>
	PLAIN.test(s) && !WORDISH.test(s) && !/: |:$| #|\s$/.test(s) && !(flow && /[,?[\]{}]/.test(s)) ? s : JSON.stringify(s);
const scalar = (v: Json, flow: boolean) => (typeof v === 'string' ? word(v, flow) : String(v));
const nested = (v: Json) => v !== null && typeof v === 'object';
const given = (v: object) => Object.entries(v).filter(([, x]) => x !== undefined);

function inline(v: Json): string {
	if (Array.isArray(v)) return `[${v.map(inline).join(', ')}]`;
	if (!nested(v)) return scalar(v, true);
	const fields = given(v);
	return fields.length ? `{ ${fields.map(([k, x]) => `${word(k, true)}: ${inline(x)}`).join(', ')} }` : '{}';
}

/** One map as YAML lines. Short values stay on one line; longer ones open up. */
export function writeYaml(v: Record<string, Json>, pad = ''): string {
	return given(v)
		.map(([k, x]) => {
			const key = `${pad}${word(k, false)}:`;
			if (!nested(x)) return `${key} ${scalar(x, false)}\n`;
			const short = inline(x);
			const flat = Object.values(x).every((y) => !nested(y));
			if (!Object.keys(x).length || (flat && key.length + short.length < WIDTH)) return `${key} ${short}\n`;
			return `${key}\n${Array.isArray(x) ? writeList(x, pad + INDENT) : writeYaml(x, pad + INDENT)}`;
		})
		.join('');
}

const writeList = (list: Json[], pad: string): string =>
	list
		.map((x) => {
			if (!nested(x)) return `${pad}- ${scalar(x, false)}\n`;
			const short = inline(x);
			if (Array.isArray(x) || !Object.keys(x).length || pad.length + short.length < WIDTH) return `${pad}- ${short}\n`;
			return `${pad}- ${writeYaml(x, pad + INDENT).slice(pad.length + INDENT.length)}`;
		})
		.join('');

type Line = { n: number; pad: number; text: string };

export function readYaml(source: string, firstLine = 1): Record<string, Json> {
	const raw = source.split('\n');
	const fail = (n: number, why: string): never => {
		throw new Error(`line ${n + firstLine}: ${why}`);
	};
	/** Cut a comment that stands outside quotes. */
	const bare = (s: string) => {
		let quote = '';
		for (let i = 0; i < s.length; i++) {
			const c = s[i];
			if (quote) {
				if (c === '\\' && quote === '"') i++;
				else if (c === quote) quote = '';
			} else if ((c === '"' || c === "'") && /^$|[\s[{,:-]/.test(s[i - 1] ?? '')) quote = c;
			else if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) return s.slice(0, i).trimEnd();
		}
		return s.trimEnd();
	};
	const lines: Line[] = [];
	raw.forEach((s, n) => {
		const text = bare(s);
		if (/^\s*\t/.test(s) && text.trim()) fail(n, 'indent with spaces, not tabs');
		if (text.trim()) lines.push({ n, pad: text.search(/\S/), text: text.trim() });
	});
	let at = 0;

	const plain = (s: string, n: number): Json => {
		if (/^[&*!%@`]/.test(s)) fail(n, `“${s}” needs quotes`);
		if (s === '' || s === '~' || s === 'null') return null;
		if (s === 'true' || s === 'false') return s === 'true';
		return /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(s) ? Number(s) : s;
	};

	/** A value written on one line: a word, a quote, `[…]` or `{…}`. */
	const flow = (s: string, n: number): Json => {
		let i = 0;
		const skip = () => {
			while (s[i] === ' ') i++;
		};
		const quoted = (): string => {
			const q = s[i];
			let j = i + 1;
			for (; j < s.length; j++) {
				if (q === '"' && s[j] === '\\') j++;
				else if (s[j] === q) {
					if (q === "'" && s[j + 1] === "'") j++;
					else break;
				}
			}
			if (j >= s.length) fail(n, 'a quote is never closed');
			const inside = s.slice(i, j + 1);
			i = j + 1;
			return q === '"' ? JSON.parse(inside) : inside.slice(1, -1).replaceAll("''", "'");
		};
		const value = (stop: RegExp): Json => {
			skip();
			if (s[i] === '"' || s[i] === "'") return quoted();
			if (s[i] === '[') {
				const out: Json[] = [];
				for (i++, skip(); s[i] !== ']'; skip()) {
					if (i >= s.length) fail(n, '“[” is never closed');
					out.push(value(/[,\]]/));
					skip();
					if (s[i] === ',') i++;
				}
				i++;
				return out;
			}
			if (s[i] === '{') {
				const out: Record<string, Json> = {};
				for (i++, skip(); s[i] !== '}'; skip()) {
					if (i >= s.length) fail(n, '“{” is never closed');
					const k = String(value(/:/));
					skip();
					if (s[i] !== ':') fail(n, 'a name inside “{ }” needs “: ”');
					i++;
					out[k] = value(/[,}]/);
					skip();
					if (s[i] === ',') i++;
				}
				i++;
				return out;
			}
			const from = i;
			while (i < s.length && !stop.test(s[i])) i++;
			return plain(s.slice(from, i).trim(), n);
		};
		const out = value(/$^/);
		skip();
		if (i < s.length) fail(n, `nothing may follow “${s.slice(0, i)}”`);
		return out;
	};

	const textBlock = (mark: string, parent: number): string => {
		const from = lines[at - 1].n + 1;
		let to = from;
		while (to < raw.length && (!raw[to].trim() || raw[to].search(/\S/) > parent)) to++;
		while (at < lines.length && lines[at].n < to) at++;
		const own = raw.slice(from, to);
		const pad = Math.min(...own.filter((l) => l.trim()).map((l) => l.search(/\S/)));
		const body = own.map((l) => l.slice(pad)).join('\n').trimEnd();
		const text = mark[0] === '|' ? body : body.replace(/([^\n])\n(?=[^\n])/g, '$1 ').replace(/\n\n/g, '\n');
		return mark.endsWith('-') ? text : `${text}\n`;
	};

	const KEY = /^("(?:[^"\\]|\\.)*"|'[^']*'|[^"'[{][^:]*?(?::\S[^:]*?)*):(?:\s+(.*))?$/;

	const after = (rest: string | undefined, pad: number, n: number): Json => {
		if (rest && /^[|>]-?$/.test(rest)) return textBlock(rest, pad);
		if (rest) return flow(rest, n);
		const next = lines[at];
		if (next && (next.pad > pad || (next.pad === pad && next.text.startsWith('- ')))) return block(next.pad);
		return null;
	};

	const block = (pad: number): Json => {
		if (/^-(?:\s|$)/.test(lines[at].text)) {
			const out: Json[] = [];
			while (at < lines.length && lines[at].pad === pad && /^-(?:\s|$)/.test(lines[at].text)) {
				const line = lines[at];
				const rest = line.text.slice(1).trimStart();
				if (KEY.test(rest) && !/^["[{]/.test(rest)) {
					// `- a: 1` opens a map whose other names stand under the `a`
					lines[at] = { ...line, pad: pad + line.text.length - rest.length, text: rest };
					out.push(block(lines[at].pad));
				} else {
					at++;
					out.push(after(rest, pad, line.n));
				}
			}
			return out;
		}
		const out: Record<string, Json> = {};
		while (at < lines.length && lines[at].pad === pad) {
			const line = lines[at++];
			const m = line.text.match(KEY) ?? fail(line.n, `“${line.text}” is not “name: value”`);
			const key = String(flow(m[1], line.n));
			if (key in out) fail(line.n, `“${key}” is written twice`);
			out[key] = after(m[2], pad, line.n);
		}
		if (at < lines.length && lines[at].pad > pad) fail(lines[at].n, 'this line is indented too far');
		return out;
	};

	if (!lines.length) return {};
	const out = block(lines[0].pad);
	if (at < lines.length) fail(lines[at].n, 'this line does not line up with the ones above it');
	if (Array.isArray(out)) fail(0, 'the top of a page is “name: value” lines');
	return out;
}
