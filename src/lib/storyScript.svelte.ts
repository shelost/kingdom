/**
 * The script, one episode at a time.
 *
 * `$lib/storyFull` lays every episode's script on at once (1.3 MB over the wire). The reader
 * shows one episode, so it asks here for that one (`loadEntryScript`, some 10 KB) and for the
 * whole only when a view needs it: the full scroll, search, edit mode (`loadWholeScript`).
 * Both lay the script onto the same entry objects the index holds (`$lib/story`), so nothing
 * downstream changes; it only has to wait for `scriptReady(entry)` before it reads `blocks`.
 *
 * The server always has the whole script: a page's `load` awaits `prepareScript`, and the
 * episode is in the HTML it sends.
 */
import { browser } from '$app/environment';
import loaders from 'virtual:story/script';
import { attachEntryBlocks, entrySpot, type Entry, type EntryInfo } from './story';

/** `rev` rises each time a script arrives, so a view that waited re-reads. */
export const script = $state({ rev: 0, whole: false });

const pending = new Map<EntryInfo, Promise<void>>();
/** Episodes whose script could not be fetched (a dropped line), until the next ask. */
const failed = new Set<EntryInfo>();
let whole: Promise<void> | null = null;

const has = (entry: EntryInfo) => Array.isArray((entry as Partial<Entry>).blocks);

/** Whether this episode's script is laid on. Reactive: a waiting view re-runs when it arrives. */
export function scriptReady(entry: EntryInfo | null | undefined): entry is Entry {
	void script.rev;
	return !!entry && has(entry);
}

/** The other side of `scriptReady`, for a view whose entries are already typed whole. */
export function scriptPending(entry: EntryInfo): boolean {
	return !scriptReady(entry);
}

/** Whether the last fetch of this episode's script failed. Asking again (`loadEntryScript`) clears it. */
export function scriptFailed(entry: EntryInfo): boolean {
	void script.rev;
	return failed.has(entry);
}

/** The episode with its script, once it is here. */
export function scripted(entry: EntryInfo | null | undefined): Entry | undefined {
	return scriptReady(entry) ? entry : undefined;
}

/** Fetch one episode's script and lay it on. Resolves at once when it is already there. */
export function loadEntryScript(entry: EntryInfo | null | undefined): Promise<void> {
	if (!entry || has(entry)) return Promise.resolve();
	if (!browser) return loadWholeScript();
	const waiting = pending.get(entry);
	if (waiting) return waiting;
	const spot = entrySpot(entry);
	const load = spot && loaders[spot[0]]?.[spot[1]];
	if (failed.delete(entry)) script.rev++;
	const run = (load ? load().then((m) => m.default) : Promise.resolve([]))
		.then(
			(blocks) => attachEntryBlocks(entry, blocks),
			() => void failed.add(entry)
		)
		.finally(() => {
			pending.delete(entry);
			script.rev++;
		});
	pending.set(entry, run);
	return run;
}

/** Fetch every episode's script. For the full scroll, search and edit mode. */
export function loadWholeScript(): Promise<void> {
	whole ??= import('./storyFull').then(
		() => {
			script.whole = true;
			script.rev++;
		},
		(err) => {
			// a dropped line: let the next ask try again
			whole = null;
			throw err;
		}
	);
	return whole;
}
