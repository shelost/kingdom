/**
 * The page's side of the picture edits (`$lib/pictureEdits`): the overlay as this browser holds
 * it, the editor's undo and redo, and a queue that saves changes a moment after the last one, in
 * one write (one commit on the live site, not one per star).
 *
 * The overlay file is imported here and this module takes its own updates in dev, so saving it
 * does not reload the page under the editor (which would lose the order, the scroll and the undo).
 */
import { browser, dev } from '$app/environment';
import { resolve } from '$app/paths';
import bundled from '$lib/data/picture-edits.json';
import { cleanEditStore, type PictureEdit } from '$lib/pictureEdits';

type Edits = Record<string, PictureEdit>;
/** One step of history: each picture's whole edit record before and after (undefined: none). */
export type Change = { key: string; before?: PictureEdit; after?: PictureEdit };
type Step = { changes: Change[]; label: string };

export const pictureEdits = $state({
	edits: cleanEditStore(bundled).edits as Edits,
	/** May this browser edit? In dev always; on the live site whenever `?edit=true` is on (no key). */
	editor: dev,
	/** Can this server keep an edit (dev, or a build with a GitHub token)? */
	canSave: dev,
	saving: false,
	/** Unsaved keys waiting in the queue. */
	pending: 0,
	error: '' as string,
	past: [] as Step[],
	future: [] as Step[]
});

if (import.meta.hot) {
	import.meta.hot.accept('$lib/data/picture-edits.json', (mod) => {
		// the file changed on disk (our own save, or an agent's): take it unless we hold unsaved edits
		if (mod && !queue.size) pictureEdits.edits = cleanEditStore(mod.default).edits;
	});
}

const clone = (e: PictureEdit | undefined) => (e ? (JSON.parse(JSON.stringify(e)) as PictureEdit) : undefined);
const empty = (e: PictureEdit | undefined) => !e || !Object.keys(e).length;

/** Ask the server who this browser is, then (for the editor) load the newest overlay from the repo. */
export async function initPictureEdits(): Promise<void> {
	if (!browser) return;
	try {
		const who = (await (await fetch(resolve('/api/editor'))).json()) as { editor: boolean; canSave: boolean };
		pictureEdits.canSave = who.canSave;
		if (!dev) {
			const res = await fetch(resolve('/api/pictures'));
			if (res.ok && !queue.size) pictureEdits.edits = cleanEditStore(((await res.json()) as { store: unknown }).store).edits;
		}
	} catch {
		/* offline: the build's copy stands */
	}
	restoreUnsaved();
}

/*
 * Every edit is also kept in this browser until the server has it, so a grade or a rename made
 * where the server cannot save yet (the live site without GITHUB_TOKEN, offline, a failed write)
 * survives a reload and a new deploy, and is sent again as soon as a save can go through
 * (Heewon, 2026-12-19: "save and persist my renamings and ratings").
 */
const UNSAVED = 'kfa:picture-edits:unsaved';
let unsaved: Record<string, PictureEdit | null> = {};
function readUnsaved(): Record<string, PictureEdit | null> {
	try {
		const v = JSON.parse(localStorage.getItem(UNSAVED) ?? '{}');
		return v && typeof v === 'object' ? v : {};
	} catch {
		return {};
	}
}
function writeUnsaved() {
	try {
		if (Object.keys(unsaved).length) localStorage.setItem(UNSAVED, JSON.stringify(unsaved));
		else localStorage.removeItem(UNSAVED);
	} catch {
		/* storage full or blocked: the queue still holds them while the tab is open */
	}
}
function restoreUnsaved() {
	unsaved = { ...readUnsaved(), ...unsaved };
	const keys = Object.keys(unsaved);
	if (!keys.length) return;
	for (const k of keys) {
		const e = unsaved[k];
		if (e && !empty(e)) pictureEdits.edits[k] = clone(e)!;
		else delete pictureEdits.edits[k];
		queue.add(k);
	}
	pictureEdits.pending = queue.size;
	clearTimeout(timer);
	timer = setTimeout(flush, 400);
}
/** How many edits this browser holds that the server has not taken yet. */
export const unsavedCount = () => Object.keys(unsaved).length;

export async function signIn(key: string): Promise<boolean> {
	const res = await fetch(resolve('/api/editor'), {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ key })
	});
	if (!res.ok) return false;
	await initPictureEdits();
	return pictureEdits.editor;
}

export async function signOut(): Promise<void> {
	await fetch(resolve('/api/editor'), { method: 'DELETE' });
	pictureEdits.editor = dev;
}

/* ---- changing, undoing, saving ---- */

const queue = new Set<string>();
let timer: ReturnType<typeof setTimeout> | undefined;

function put(key: string, e: PictureEdit | undefined) {
	if (empty(e)) delete pictureEdits.edits[key];
	else pictureEdits.edits[key] = clone(e)!;
	queue.add(key);
	if (browser) {
		unsaved[key] = pictureEdits.edits[key] ? clone(pictureEdits.edits[key])! : null;
		writeUnsaved();
	}
	pictureEdits.pending = queue.size;
	clearTimeout(timer);
	timer = setTimeout(flush, dev ? 400 : 2500);
}

/**
 * Lay `patch` over each picture's edit record, as one undoable step. A field whose value equals the
 * picture's base value is dropped from the record, so undoing to the start leaves the file clean.
 */
export function edit(patches: { key: string; patch: PictureEdit; base?: Record<string, unknown> }[], label: string): Change[] {
	const changes: Change[] = [];
	for (const { key, patch, base } of patches) {
		const before = clone(pictureEdits.edits[key]);
		const after: PictureEdit = { ...(before ?? {}), ...patch };
		if (base)
			for (const [k, v] of Object.entries(after) as [keyof PictureEdit, unknown][]) {
				if (k === 'note' || k === 'rank') continue;
				const b = base[k];
				const same = v === null ? b == null : JSON.stringify(v) === JSON.stringify(b);
				if (same) delete after[k];
			}
		if (JSON.stringify(before ?? {}) === JSON.stringify(after)) continue;
		changes.push({ key, before, after: empty(after) ? undefined : after });
		put(key, after);
	}
	if (changes.length) {
		pictureEdits.past.push({ changes, label });
		if (pictureEdits.past.length > 200) pictureEdits.past.shift();
		pictureEdits.future = [];
	}
	return changes;
}

export function undo(): Step | null {
	const step = pictureEdits.past.pop();
	if (!step) return null;
	for (const c of step.changes) put(c.key, c.before);
	pictureEdits.future.push(step);
	return step;
}

export function redo(): Step | null {
	const step = pictureEdits.future.pop();
	if (!step) return null;
	for (const c of step.changes) put(c.key, c.after);
	pictureEdits.past.push(step);
	return step;
}

async function flush(): Promise<void> {
	if (!queue.size || pictureEdits.saving) return;
	const keys = [...queue];
	queue.clear();
	const set: Record<string, PictureEdit | null> = {};
	for (const k of keys) set[k] = pictureEdits.edits[k] ?? null;
	pictureEdits.saving = true;
	pictureEdits.error = '';
	try {
		const res = await fetch(resolve('/api/pictures'), {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ set })
		});
		if (!res.ok) throw new Error((await res.text()).slice(0, 200) || String(res.status));
		// saved: forget the browser's copy of each, unless it changed again while the save was on its way
		for (const k of keys)
			if (JSON.stringify(unsaved[k] ?? null) === JSON.stringify(set[k] ?? null)) delete unsaved[k];
		writeUnsaved();
	} catch (err) {
		for (const k of keys) queue.add(k);
		pictureEdits.error = err instanceof Error ? err.message : 'Could not save';
		clearTimeout(timer);
		timer = setTimeout(flush, 8000);
	} finally {
		pictureEdits.saving = false;
		pictureEdits.pending = queue.size;
		if (queue.size && !pictureEdits.error) void flush();
	}
}

/** Save what is waiting now (the tab is closing). */
export function flushNow(): void {
	if (!queue.size) return;
	clearTimeout(timer);
	const set: Record<string, PictureEdit | null> = {};
	for (const k of queue) set[k] = pictureEdits.edits[k] ?? null;
	const blob = new Blob([JSON.stringify({ set })], { type: 'application/json' });
	if (navigator.sendBeacon?.(resolve('/api/pictures'), blob)) queue.clear();
}

/** Ask the model to turn a note into an edit of one picture. */
export async function noteToEdit(
	note: string,
	current: Record<string, unknown>
): Promise<{ edit: PictureEdit; summary: string }> {
	const res = await fetch(resolve('/api/pictures/note'), {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ note, current })
	});
	if (!res.ok) {
		let msg = '';
		try {
			msg = ((await res.json()) as { message?: string }).message ?? '';
		} catch {
			/* not JSON */
		}
		throw new Error(msg || `The note could not be read (${res.status})`);
	}
	return (await res.json()) as { edit: PictureEdit; summary: string };
}
