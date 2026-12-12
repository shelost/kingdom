/**
 * The brain: what this project must not forget, kept as markdown files in `docs/brain/`.
 *
 * One file is one note. A folder is a heading on the page. `docs/brain/index.md` is the page's
 * introduction and is not a note. Agents read the files straight off the disk and readers open
 * them at `/brain`, so the files are the only copy.
 *
 * A note begins with a short header between `---` lines (`title`, `korean`, `eyebrow`, `order`);
 * `docs/brain/index.md` says how to write one. Links between notes are plain relative `.md` links
 * (`gods-by-realm.md`, `../dress/iconic-wardrobes.md`) so they work in an editor too.
 */

export type BrainNote = {
	/** `dress/gods-by-realm`: the folder and the file, without `.md`. */
	id: string;
	folder: string;
	title: string;
	korean?: string;
	eyebrow?: string;
	order: number;
	body: string;
};

export type BrainFolder = { id: string; label: string; korean?: string; notes: BrainNote[] };

export type Brain = {
	intro: BrainNote | null;
	folders: BrainFolder[];
	/** Every note, in the order the page lists them. */
	notes: BrainNote[];
};

/**
 * Headings and places for the folders that have them; any other folder is its own name,
 * capitalised, and stands after these in alphabetical order.
 */
const FOLDER_NAMES: Record<string, { label: string; korean?: string; order: number }> = {
	world: { label: 'World', korean: '세계', order: 1 },
	story: { label: 'Story', korean: '이야기', order: 2 },
	devices: { label: 'Devices', korean: '장치', order: 3 },
	dress: { label: 'Dress', korean: '복식', order: 4 },
	art: { label: 'Art', korean: '그림', order: 5 },
	working: { label: 'Working', korean: '작업', order: 6 }
};

const ROOT = /^.*?docs\/brain\//;

/** Split a note into its header and its body. A file with no header keeps all of itself as the body. */
export function splitHeader(raw: string): { header: Record<string, string>; body: string } {
	const text = raw.replace(/^﻿/, '').replace(/\r\n/g, '\n');
	const match = /^---\n([\s\S]*?)\n---\n?/.exec(text);
	if (!match) return { header: {}, body: text.trim() };
	const header: Record<string, string> = {};
	for (const line of match[1].split('\n')) {
		const at = line.indexOf(':');
		if (at < 1) continue;
		header[line.slice(0, at).trim()] = line.slice(at + 1).trim();
	}
	return { header, body: text.slice(match[0].length).trim() };
}

function parseNote(path: string, raw: string): BrainNote {
	const rel = path.replace(ROOT, '').replace(/\.md$/, '');
	const slash = rel.lastIndexOf('/');
	const folder = slash < 0 ? '' : rel.slice(0, slash);
	const { header, body } = splitHeader(raw);
	const order = Number(header.order);
	return {
		id: rel,
		folder,
		title: header.title || rel.slice(slash + 1).replace(/-/g, ' '),
		korean: header.korean || undefined,
		eyebrow: header.eyebrow || undefined,
		order: Number.isFinite(order) && header.order ? order : 1000,
		body
	};
}

const folderOrder = (id: string) => FOLDER_NAMES[id]?.order ?? 100;

const byOrder = (a: BrainNote, b: BrainNote) => a.order - b.order || a.title.localeCompare(b.title, 'en');

/** Lay the files out: `files` maps each path under `docs/brain/` to its text. */
export function buildBrain(files: Record<string, string>): Brain {
	let intro: BrainNote | null = null;
	const folders = new Map<string, BrainNote[]>();
	for (const [path, raw] of Object.entries(files)) {
		const note = parseNote(path, raw);
		if (note.id === 'index') {
			intro = note;
			continue;
		}
		if (!note.folder) continue;
		const top = note.folder.split('/')[0];
		folders.set(top, [...(folders.get(top) ?? []), note]);
	}
	const out: BrainFolder[] = [...folders.entries()]
		.map(([id, notes]) => ({
			id,
			label: FOLDER_NAMES[id]?.label ?? id.charAt(0).toUpperCase() + id.slice(1).replace(/-/g, ' '),
			korean: FOLDER_NAMES[id]?.korean,
			notes: notes.sort(byOrder)
		}))
		.sort((a, b) => folderOrder(a.id) - folderOrder(b.id) || a.label.localeCompare(b.label, 'en'));
	return { intro, folders: out, notes: out.flatMap((f) => f.notes) };
}

/** Notes that mention every word of `query`, title matches first. */
export function searchBrain(brain: Brain, query: string): BrainNote[] {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	if (!words.length) return [];
	const hits: { note: BrainNote; rank: number }[] = [];
	for (const note of brain.notes) {
		const head = [note.title, note.korean, note.eyebrow].filter(Boolean).join(' ').toLowerCase();
		const all = `${head} ${note.body.toLowerCase()}`;
		if (!words.every((w) => all.includes(w))) continue;
		hits.push({ note, rank: words.every((w) => head.includes(w)) ? 0 : 1 });
	}
	return hits.sort((a, b) => a.rank - b.rank || byOrder(a.note, b.note)).map((h) => h.note);
}

/** The id a relative `.md` link points at, from a note in `folder`; null when it leaves `docs/brain/`. */
export function linkedNoteId(folder: string, target: string): string | null {
	const path = target.split('#')[0].replace(/\.md$/, '');
	const parts = path.startsWith('/') ? [] : folder ? folder.split('/') : [];
	for (const part of path.split('/')) {
		if (part === '..') parts.pop();
		else if (part && part !== '.') parts.push(part);
	}
	return parts.length ? parts.join('/') : null;
}

/** Turn a note's rendered links to other notes (`foo.md`) into page links; leave every other link alone. */
export function linkNotes(html: string, folder: string, known: ReadonlySet<string>, href: (id: string) => string): string {
	return html.replace(/href="([^":]+\.md(?:#[^"]*)?)"/g, (whole, target: string) => {
		const id = linkedNoteId(folder, target);
		return id && known.has(id) ? `href="${href(id)}"` : whole;
	});
}
