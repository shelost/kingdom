/**
 * A wiki page as one Markdown file. The file is the source and the page is drawn from it.
 *
 *   ---
 *   name: Bidam                      short facts, one per line
 *   hidden: { weight: 2 }            what the app uses and never prints
 *   ---
 *   The line under the name.
 *
 *   ## Nature                        every `##` is a section of the page
 *   …
 *   ### 한국어                        its Korean
 *   …
 *   # Behind the scenes              nothing from here down reaches the page
 *   ## Rules
 *
 * A section the app knows (`SECTIONS`) fills that part of the profile. One it does not know is shown
 * as it is written, under its own heading. `worlds/README.md` lists them for whoever writes a page.
 */
import { isDeepStrictEqual } from 'node:util';
import type { Json } from './world.ts';
import { readYaml, writeYaml } from './yaml.ts';

export const BEHIND = 'Behind the scenes';
const KOREAN = '한국어';
const PAIR = ' / ';

type Fields = Record<string, Json>;
/** The name an id goes by, for the readable half of `[[id|Name]]`. Only the id is read back. */
export type NameOf = (id: string) => string | undefined;
type Section = {
	title: string;
	fields: string[];
	behind?: boolean;
	write(r: Fields, name: NameOf): string | undefined;
	read(text: string): Fields;
};

/* ————— small pieces ————— */

const link = (id: string, name: NameOf) => {
	const label = name(id)?.replace(/[[\]|]/g, '');
	return label && label !== id ? `[[${id}|${label}]]` : `[[${id}]]`;
};
const LINK = String.raw`\[\[([^\]|]+)(?:\|[^\]]*)?\]\]`;
const year = (n: number) => (n < 0 ? `${-n} BC` : String(n));
const YEAR = String.raw`-?\d+(?:\.\d+)?(?: BC)?`;
const toYear = (s: string) => (s.endsWith(' BC') ? -Number(s.slice(0, -3)) : Number(s));
const filled = (o: Fields): Fields => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const bullets = (text: string) => {
	const rows = text.split('\n').filter((l) => l.trim());
	for (const r of rows) if (!r.startsWith('- ')) throw new Error(`“${r}” should start with “- ”`);
	return rows.map((r) => r.slice(2).trim());
};
const match = (row: string, re: RegExp, like: string) => {
	const m = row.match(re);
	if (!m) throw new Error(`“${row}” is not written like “${like}”`);
	return m;
};

/* ————— the kinds of section ————— */

/** Prose, with its Korean under `### 한국어`. `inside` is for `{ en, ko }` values. */
function prose(title: string, field: string, { inside = false, behind = false } = {}): Section {
	const ko = `${field}Ko`;
	return {
		title,
		behind,
		fields: inside ? [field] : [field, ko],
		write(r) {
			const [en, kr] = inside ? [r[field]?.en, r[field]?.ko] : [r[field], r[ko]];
			if (en === undefined && kr === undefined) return;
			return [en, kr !== undefined && `### ${KOREAN}\n\n${kr}`].filter(Boolean).join('\n\n');
		},
		read(text) {
			const [en, kr] = text.split(new RegExp(`^### ${KOREAN}$`, 'm')).map((s) => s.trim());
			const both = filled({ en: en || undefined, ko: kr });
			return inside ? { [field]: both } : filled({ [field]: both.en, [ko]: both.ko });
		}
	};
}

/** One bullet per row. */
const rows = (title: string, field: string, like: string, write: (x: Json, name: NameOf) => string, read: (row: string, like: string) => Json): Section => ({
	title,
	fields: [field],
	write: (r, name) => (r[field]?.length ? r[field].map((x: Json) => `- ${write(x, name)}`).join('\n') : undefined),
	read: (text) => ({ [field]: bullets(text).map((row) => read(row, like)) })
});

const ids = (title: string, field: string) =>
	rows(title, field, '[[sunduk|Queen Sunduk]]', (id, name) => link(id, name), (row, like) => match(row, new RegExp(`^${LINK}$`), like)[1]);

type Kind = 'text' | 'number' | 'yes' | 'id';
/** `- Meaning: Good Virtue / 착한 덕`: a label, the value it holds and the Korean of it. */
type Row = [label: string, key: string, ko?: string, kind?: Kind];

const rowText = (item: Fields, [label, key, ko, kind = 'text']: Row, name: NameOf) => {
	const v = item[key];
	if (v === undefined && (!ko || item[ko] === undefined)) return;
	const text = kind === 'yes' ? 'yes' : kind === 'id' ? link(v, name) : String(v);
	return `- ${label}: ${text}${ko && item[ko] !== undefined ? PAIR + item[ko] : ''}`;
};
const readRow = (row: string, table: Row[]): Fields => {
	const cut = row.indexOf(': ');
	const spec = table.find(([label]) => label === row.slice(0, cut));
	if (!spec) throw new Error(`“${row}”: the labels here are ${table.map(([l]) => l).join(', ')}`);
	const [, key, ko, kind = 'text'] = spec;
	const value = row.slice(cut + 2);
	if (kind === 'yes') return { [key]: value === 'yes' };
	if (kind === 'number') return { [key]: Number(value) };
	if (kind === 'id') return { [key]: match(value, new RegExp(`^${LINK}$`), '[[id]]')[1] };
	const [en, kr] = ko ? halves(value) : [value];
	return filled({ [key]: en, ...(ko ? { [ko]: kr } : {}) });
};
const halves = (s: string): [string, string | undefined] => {
	const i = s.indexOf(PAIR);
	return i < 0 ? [s, undefined] : [s.slice(0, i), s.slice(i + PAIR.length)];
};

/** `### Title / 제목`, a paragraph in each language, then labelled rows. */
function items(title: string, field: string, [head, headKo]: [string, string?], text: [string?, string?], table: Row[]): Section {
	return {
		title,
		fields: [field],
		write(r, name) {
			if (!r[field]?.length) return;
			return r[field]
				.map((x: Fields) => {
					const top = `### ${x[head]}${headKo && x[headKo] !== undefined ? PAIR + x[headKo] : ''}`;
					const paras = text.map((k) => k && x[k]).filter((t) => t !== undefined);
					const list = table.map((t) => rowText(x, t, name)).filter(Boolean).join('\n');
					return [top, ...paras, list].filter(Boolean).join('\n\n');
				})
				.join('\n\n');
		},
		read(body) {
			const [before, ...parts] = body.split(/^### /m);
			if (before.trim()) throw new Error(`“${before.trim().split('\n')[0]}” should stand under a “### ” heading`);
			return {
				[field]: parts.map((part) => {
					const [top, ...rest] = part.split('\n');
					const [en, kr] = headKo ? halves(top.trim()) : [top.trim()];
					const out: Fields = { [head]: en, ...(headKo && kr !== undefined ? { [headKo]: kr } : {}) };
					const own = rest.join('\n');
					const list = own.search(/^- /m);
					const paras = (list < 0 ? own : own.slice(0, list)).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
					if (paras.length > text.length) throw new Error(`“${top}” has more paragraphs than this section holds`);
					paras.forEach((p, i) => (out[text[i]!] = p));
					if (list >= 0) for (const row of bullets(own.slice(list))) Object.assign(out, readRow(row, table));
					return out;
				})
			};
		}
	};
}

/** Where a name comes from: a line in each language, then how sure it is and who says so. */
const ORIGIN_ROWS: Row[] = [
	['Truth', 'truth'],
	['Source', 'source', 'sourceKo'],
	['Hidden', 'hidden', undefined, 'yes']
];
const etymology: Section = {
	title: 'Where the name comes from',
	fields: ['etymology'],
	write(r, name) {
		const list = ORIGIN_ROWS.map((t) => rowText(r.etymology, t, name)).filter(Boolean).join('\n');
		return [r.etymology.en, `### ${KOREAN}\n\n${r.etymology.ko}`, list].join('\n\n');
	},
	read(body) {
		const at = body.search(/^- /m);
		const [en, ko] = (at < 0 ? body : body.slice(0, at)).split(new RegExp(`^### ${KOREAN}$`, 'm')).map((s) => s.trim());
		return { etymology: Object.assign(filled({ en, ko }), ...(at < 0 ? [] : bullets(body.slice(at)).map((row) => readRow(row, ORIGIN_ROWS)))) };
	}
};

/** Several short fields, each a labelled row. Some hold `{ en, ko }`. `under`: they are the parts of one field. */
const labelled = (title: string, table: [label: string, field: string, inside: boolean | 'list'][], under?: string): Section => ({
	title,
	fields: under ? [under] : table.map(([, f]) => f),
	write: (page) => {
		const r = under ? page[under] : page;
		return table
			.filter(([, f]) => r[f] !== undefined)
			.map(([label, f, inside]) => `- ${label}: ${inside === 'list' ? r[f].join(', ') : inside ? [r[f].en, r[f].ko].filter((x) => x !== undefined).join(PAIR) : r[f]}`)
			.join('\n') || undefined;
	},
	read: (text) => {
		const own = Object.assign(
			{},
			...bullets(text).map((row) => {
				const cut = row.indexOf(': ');
				const spec = table.find(([l]) => l === row.slice(0, cut));
				if (!spec) throw new Error(`“${row}”: the labels here are ${table.map(([l]) => l).join(', ')}`);
				const value = row.slice(cut + 2);
				const [en, ko] = halves(value);
				return { [spec[1]]: spec[2] === 'list' ? value.split(', ') : spec[2] ? filled({ en, ko }) : value };
			})
		);
		return under ? { [under]: own } : own;
	}
});

const BELONGS: [label: string, field: string, one: boolean][] = [
	['Order', 'orgs', false],
	['Group', 'groups', false],
	['Clan', 'clan', true],
	['Also of clan', 'clans', false],
	['People', 'tribe', true]
];
const belongs: Section = {
	title: 'Belongs to',
	fields: BELONGS.map(([, f]) => f),
	write: (r, name) =>
		BELONGS.flatMap(([label, f]) => (r[f] === undefined ? [] : [r[f]].flat().map((id: string) => `- ${label}: ${link(id, name)}`))).join('\n') || undefined,
	read(text) {
		const out: Fields = {};
		for (const row of bullets(text)) {
			const m = match(row, new RegExp(`^([^:]+): ${LINK}$`), 'Order: [[hwarang]]');
			const spec = BELONGS.find(([l]) => l === m[1]);
			if (!spec) throw new Error(`“${row}”: the labels here are ${BELONGS.map(([l]) => l).join(', ')}`);
			if (spec[2]) out[spec[1]] = m[2];
			else (out[spec[1]] ??= []).push(m[2]);
		}
		return out;
	}
};

const OFFICE = new RegExp(String.raw`^(.+?) \(([^()]+?)(?:, ([^(),]+))?\)(?:, ${LINK})?(?:, (?:(${YEAR}) to (${YEAR})|from (${YEAR})|until (${YEAR})))?(?:\. (.+))?$`);
const offices = rows(
	'Offices',
	'career',
	'High Councillor (상대등, 上大等), [[harmonycouncil]], 645 to 647. A note.',
	(c, name) =>
		`${c.title} (${[c.korean, c.hanja].filter((x) => x !== undefined).join(', ')})` +
		(c.org !== undefined ? `, ${link(c.org, name)}` : '') +
		(c.from !== undefined && c.to !== undefined ? `, ${year(c.from)} to ${year(c.to)}` : c.from !== undefined ? `, from ${year(c.from)}` : c.to !== undefined ? `, until ${year(c.to)}` : '') +
		(c.note !== undefined ? `. ${c.note}` : ''),
	(row, like) => {
		const m = match(row, OFFICE, like);
		const [from, to] = [m[5] ?? m[7], m[6] ?? m[8]];
		return filled({ title: m[1], korean: m[2], hanja: m[3], org: m[4], from: from && toYear(from), to: to && toYear(to), note: m[9] });
	}
);

const timeline = rows(
	'Timeline',
	'events',
	'647 (Surabol): What happened.',
	(e) => `${e.year === undefined ? '' : year(e.year)}${e.where === undefined ? '' : ` (${e.where})`}${e.year === undefined ? '' : ': '}${e.label}`,
	(row) => {
		const m = row.match(new RegExp(String.raw`^(${YEAR})(?: \((.+?)\))?: (.+)$`));
		return m ? filled({ year: toYear(m[1]), where: m[2], label: m[3] }) : { label: row };
	}
);

const family = rows(
	'Family',
	'family',
	'Father: [[sukwon|Biryun]]',
	(f, name) => `${f.role}: ${link(f.id, name)}`,
	(row, like) => {
		const m = match(row, new RegExp(`^(.+): ${LINK}$`), like);
		return { id: m[2], role: m[1] };
	}
);

const chart = rows(
	'Chart',
	'orgChart',
	'Steward: [[id|Name]], under [[id|Name]]',
	(o, name) => `${o.role}: ${link(o.id, name)}${o.reportsTo === null ? '' : `, under ${link(o.reportsTo, name)}`}`,
	(row, like) => {
		const m = match(row, new RegExp(`^(.+?): ${LINK}(?:, under ${LINK})?$`), like);
		return { id: m[2], role: m[1], reportsTo: m[3] ?? null };
	}
);

/** What a picture of it must keep: one `###` a part, prose or a list. */
const drawing: Section = {
	title: 'Drawing',
	behind: true,
	fields: ['drawing'],
	write: (r) =>
		Object.entries((r.drawing ?? {}) as Fields)
			.map(([k, v]) => {
				const text = typeof v === 'string' ? v : Array.isArray(v) && v.every((x) => typeof x === 'string') ? v.map((x) => `- ${x}`).join('\n') : `\`\`\`yaml\n${writeYaml({ [k]: v })}\`\`\``;
				return `### ${k[0].toUpperCase()}${k.slice(1)}\n\n${text}`;
			})
			.join('\n\n') || undefined,
	read(body) {
		const out: Fields = {};
		for (const { title, text } of cut(body, '###')) {
			if (!title) continue;
			const k = title[0].toLowerCase() + title.slice(1);
			const code = text.match(/^```yaml\n([\s\S]*)```$/);
			out[k] = code ? readYaml(code[1])[k] : text.startsWith('- ') ? bullets(text) : text;
		}
		return { drawing: out };
	}
};

/** Why a value is what it is, by the value's name. For whoever edits the file. */
const notes: Section = {
	title: 'Notes',
	behind: true,
	fields: ['_notes'],
	write: (r) =>
		Object.entries(r._notes ?? {})
			.map(([k, v]) => `- ${k ? `\`${k}\`: ` : ''}${String(v).replace(/\s*\n\s*/g, ' ')}`)
			.join('\n') || undefined,
	read: (text) => ({
		_notes: Object.fromEntries(
			bullets(text).map((row) => {
				const m = row.match(/^`([^`]+)`: (.*)$/);
				return m ? [m[1], m[2]] : ['', row];
			})
		)
	})
};

/** One name a page goes by. Names kept for reference alone stand behind the scenes, in the same form. */
const NAME_ROWS: Row[] = [
	['Kind', 'kind'],
	['Called', 'label', 'labelKo'],
	['Hanja', 'hanja'],
	['Hanja read in Korean (not shown)', 'sinoKorean'],
	['In its own script', 'native'],
	['Meaning', 'meaning', 'meaningKo'],
	['Origin', 'origin'],
	['Given', 'from', 'fromKo'],
	['Truth', 'truth'],
	['Source', 'source', 'sourceKo'],
	['Note', 'note', 'noteKo'],
	['Page', 'id', undefined, 'id'],
	['Spoiler', 'spoiler', undefined, 'yes']
];

/** Every section the app knows, in the order a page file keeps. */
export const SECTIONS: Section[] = [
	items('Names', 'names', ['name', 'korean'], [], NAME_ROWS),
	items('Members', 'members', ['name', 'korean'], [], NAME_ROWS),
	etymology,
	prose('Summary', 'summary', { inside: true }),
	ids('Between', 'between'),
	prose('What runs between them', 'dynamic', { inside: true }),
	prose('Nature', 'nature'),
	prose('Arc', 'arc'),
	items('Life', 'lifeArc', ['title', 'titleKo'], ['summary', 'summaryKo'], [
		['Turn', 'turn', 'turnKo'],
		['Year', 'year', undefined, 'number'],
		['Episode', 'episode']
	]),
	rows('Personality', 'personality', 'proud', (x) => x, (row) => row),
	prose('Voice', 'voice'),
	labelled('Lines', [
		['Quote', 'quote', false],
		['First', 'firstLine', true],
		['Last', 'lastLine', true]
	]),
	prose('What they hold to', 'ideologyNote'),
	prose('Weapon', 'blade'),
	prose('Object', 'object'),
	prose('Crest', 'crestNote'),
	prose('Hairpin', 'binyeo'),
	labelled('Character', [
		['Traits', 'traits', 'list'],
		['Temper', 'temper', false],
		['Strengths', 'strengths', false],
		['Weaknesses', 'weaknesses', false],
		['What the others say', 'said', false]
	], 'character'),
	rows('Beats', 'beats', 'The gate holds', (x) => x, (row) => row),
	prose('What stands there', 'look'),
	items('Who lies there', 'buried', ['en', 'ko'], ['note'], [
		['Page', 'id', undefined, 'id'],
		['How sure', 'sure']
	]),
	prose('Its story', 'story'),
	prose('What is known', 'known'),
	prose('What is real', 'real'),
	prose('What is ours', 'ours'),
	offices,
	timeline,
	family,
	belongs,
	chart,
	ids('Held by', 'owners'),
	ids('Made by', 'madeBy'),
	items('Examples', 'examples', ['name', 'ko'], ['note'], [
		['Model', 'model'],
		['Page', 'id', undefined, 'id']
	]),
	items('Looks', 'stages', ['label'], ['blurb'], [
		['Id', 'id'],
		['From', 'from', undefined, 'number'],
		['Until', 'until', undefined, 'number'],
		['Name', 'name', 'korean'],
		['Hanja', 'hanja'],
		['Title', 'title', 'titleKo'],
		['Picture', 'avatar'],
		['Look only', 'lookOnly', undefined, 'yes']
	]),
	prose('Chat prompt', 'prompt'),
	{ ...items('Names not shown', 'unshown', ['name', 'korean'], [], NAME_ROWS), behind: true },
	drawing,
	notes
];
const SECTION = new Map(SECTIONS.map((s) => [s.title, s]));

/** Facts the app works with and never prints. They stand under `hidden:` beside the page's settings. */
const HIDDEN_FIELDS = new Set(['chart', 'weight', 'hojokOrder', 'rosterBy']);
/** Settings that do show somewhere: a colour, a score, a rank, a role. They stand under `card:`. */
const CARD = new Set(['hue', 'power', 'beauty', 'beautyEstimate', 'role', 'domain', 'court', 'origin', 'famous', 'post', 'seat', 'chief']);

const TOP = [
	'name', 'korean', 'hanja', 'given', 'wikiName', 'aliases', 'sobriquets', 'epithet', 'title', 'entity', 'kingdom', 'gender',
	'born', 'bornApprox', 'bornInvented', 'died', 'diedInvented', 'main', 'tags', 'kind', 'side', 'pin', 'lon', 'lat', 'cityId', 'founded', 'fell'
];

/* ————— reading ————— */

/** Cut a body at its headings of one level. The first part is what stands before any of them. */
function cut(body: string, mark: string): { title: string; text: string; line: number }[] {
	const out = [{ title: '', text: [] as string[], line: 0 }];
	body.split('\n').forEach((l, i) => {
		if (l.startsWith(`${mark} `)) out.push({ title: l.slice(mark.length + 1).trim(), text: [], line: i });
		else out[out.length - 1].text.push(l);
	});
	return out.map((p) => ({ ...p, text: p.text.join('\n').trim() }));
}
const uncommented = (s: string) => s.replace(/<!--[\s\S]*?-->\n?/g, '');

export type Page = {
	/** What the app gets. Settings (`hidden:` and `card:`) are in `meta`. */
	record: Fields & { id: string };
	/** What stands behind the scenes: section title to its text. Never sent to a reader. */
	behind: Record<string, string>;
};

/** How one folder's files differ from a wiki page's. */
export type Shape = {
	/** The field the text before the first heading fills. */
	intro?: string;
	/** The fields its `name` and `korean` fill. */
	names?: [string, string];
};

export function readPage(id: string, source: string, { intro = 'tagline', names }: Shape = {}): Page {
	const text = source.replace(/\r\n?/g, '\n');
	const m = text.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
	if (!m) throw new Error(`${id}.md: the file starts with its facts between two “---” lines`);
	const at = <T>(where: string, read: () => T): T => {
		try {
			return read();
		} catch (e) {
			throw new Error(`${id}.md, ${where}: ${(e as Error).message}`);
		}
	};
	const { hidden, card, ...facts } = at('facts', () => readYaml(m[1], 2));
	const record: Page['record'] = { id, ...facts };
	const meta: Fields = { ...card };
	for (const [k, v] of Object.entries((hidden ?? {}) as Fields)) (HIDDEN_FIELDS.has(k) ? record : meta)[k] = v;
	if (Object.keys(meta).length) record.meta = meta;

	// Comments are cut line by line so that an error still names the right line of the file.
	const [open, ...back] = cut(text.slice(m[0].length).replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, '')), '#');
	for (const b of back) if (b.title !== BEHIND) throw new Error(`${id}.md: “# ${b.title}”: a page has one big heading, “# ${BEHIND}”; its sections start with “## ”`);
	const sections: Fields[] = [];
	const behind: Record<string, string> = {};
	for (const [hide, body] of [[false, open.text], ...back.map((b) => [true, b.text])] as [boolean, string][]) {
		for (const { title, text: own } of cut(body, '##')) {
			if (!title) {
				if (own && !hide) record[intro] = own;
				continue;
			}
			const known = SECTION.get(title);
			if (known && !!known.behind === hide) Object.assign(record, at(`“${title}”`, () => known.read(own)));
			else if (hide) behind[title] = own;
			else {
				const [en, ko] = halves(title);
				const [text, textKo] = own.split(new RegExp(`^### ${KOREAN}$`, 'm')).map((s) => s.trim());
				sections.push(filled({ title: en, titleKo: ko, text, textKo }));
			}
		}
	}
	if (sections.length) record.sections = sections;
	if (record.unshown) {
		record.names = [...(record.names ?? []), ...record.unshown.map((n: Fields) => ({ ...n, hidden: true }))];
		delete record.unshown;
	}
	if (record.pin) {
		[record.x, record.y] = record.pin;
		delete record.pin;
	}
	if (names) {
		const { id: _id, name, korean, ...rest } = record;
		return { record: { id, ...filled({ [names[0]]: name, [names[1]]: korean }), ...rest }, behind };
	}
	return { record, behind };
}

/* ————— writing ————— */

const SAFE = /^(?!.*^#{1,3} )(?!.*<!--)/ms;

export function writePage({ record, behind = {} }: { record: Fields; behind?: Record<string, string> }, name: NameOf = () => undefined, { intro = 'tagline', names }: Shape = {}): string {
	const { id: _id, [intro]: tagline, meta, sections, ...rest } = record;
	if (names) {
		const { [names[0]]: en, [names[1]]: ko } = rest;
		delete rest[names[0]];
		delete rest[names[1]];
		Object.assign(rest, filled({ name: en, korean: ko }));
	}
	if (typeof rest.x === 'number' && typeof rest.y === 'number') {
		rest.pin = [rest.x, rest.y];
		delete rest.x;
		delete rest.y;
	}
	if (rest.names?.some((n: Fields) => n.hidden)) {
		rest.unshown = rest.names.filter((n: Fields) => n.hidden).map(({ hidden: _, ...n }: Fields) => n);
		rest.names = rest.names.filter((n: Fields) => !n.hidden);
		if (!rest.names.length) delete rest.names;
	}
	const body: string[] = [];
	const back: string[] = [];
	if (tagline !== undefined) body.push(tagline);
	for (const s of SECTIONS) {
		const own = Object.fromEntries(s.fields.filter((f) => rest[f] !== undefined).map((f) => [f, rest[f]]));
		if (!Object.keys(own).length) continue;
		const text = s.write(own, name);
		if (!text) continue;
		// What a section cannot hold exactly stays among the facts above: nothing is ever rounded off.
		const holds = () => {
			try {
				return Object.values(own).flat().every((v) => typeof v !== 'string' || SAFE.test(v)) && isDeepStrictEqual(s.read(text.trim()), own);
			} catch {
				return false;
			}
		};
		if (!s.behind && !holds()) continue;
		(s.behind ? back : body).push(`## ${s.title}\n\n${text}`);
		for (const f of s.fields) delete rest[f];
	}
	for (const s of sections ?? [])
		body.push(`## ${s.title}${s.titleKo ? PAIR + s.titleKo : ''}\n\n${s.text}${s.textKo ? `\n\n### ${KOREAN}\n\n${s.textKo}` : ''}`);
	for (const [title, text] of Object.entries(behind)) back.unshift(`## ${title}\n\n${text}`);

	const pick = (keys: Iterable<string>, from: Fields) => filled(Object.fromEntries([...keys].map((k) => [k, from[k]])));
	const top = pick(TOP, rest);
	const more = Object.fromEntries(Object.entries(rest).filter(([k]) => !(k in top) && !HIDDEN_FIELDS.has(k)));
	const card = pick(CARD, meta ?? {});
	const hidden = { ...pick(HIDDEN_FIELDS, rest), ...Object.fromEntries(Object.entries(meta ?? {}).filter(([k]) => !CARD.has(k))) };
	const facts: Fields = { ...top, ...more };
	if (Object.keys(card).length) facts.card = card;
	if (Object.keys(hidden).length) facts.hidden = hidden;
	return `---\n${writeYaml(facts)}---\n\n${body.join('\n\n')}\n${back.length ? `\n# ${BEHIND}\n\n${back.join('\n\n')}\n` : ''}`;
}
