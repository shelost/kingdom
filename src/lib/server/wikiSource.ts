/**
 * An entry's own markdown file, as a reader may see it. The one place that knows which parts of a file stay
 * behind the scenes; the files themselves are the world's (`ovid/world.ts`).
 */
import files from '$world/wiki/files';
import world from '$world/world/id';

const FILES = files as Record<string, string>;

/** Entries drawn from a table's rows carry the table's prefix (`event-hwangsanbeol`, `tomb-muryeongneung`). */
const ROWS: Record<string, string[]> = {
	event: ['wiki/events/battles', 'wiki/events/wars', 'wiki/events/sets'],
	tomb: ['map/tombs'],
	seat: ['map/districts'],
	resource: ['map/economy/goods'],
	hub: ['map/economy/hubs'],
	port: ['map/economy/ports'],
	craft: ['map/economy/crafts'],
	farm: ['map/economy/farmlands']
};

/** Pages and places by id. Where both have a file, the page's own comes first. */
const BY_ID = new Map<string, string>();
for (const path of Object.keys(FILES)) {
	const id = path.slice(path.lastIndexOf('/') + 1);
	if (path.startsWith('wiki/entries/') || (path.startsWith('map/places/') && !BY_ID.has(id))) BY_ID.set(id, path);
}

function pathOf(id: string): string | undefined {
	if (BY_ID.has(id)) return BY_ID.get(id);
	const at = id.indexOf('-');
	return ROWS[id.slice(0, at)]?.map((dir) => `${dir}/${id.slice(at + 1)}`).find((path) => path in FILES);
}

/** Sections written for whoever draws or writes the entry, in a file that has no "Behind the scenes" of its own. */
const FOR_MAKERS = new Set(['How it always looks', 'Drawing and fighting rules', 'Rules', 'With others']);
const BEHIND = '# Behind the scenes';
const COMMENT = /<!--[\s\S]*?-->/g;

export type WikiSource = { path: string; text: string; /** How many parts were left out. */ keptBack: number };

/** Take out what the file marks as hidden: `hidden:` among its facts, and all under "Behind the scenes". */
export function forReaders(raw: string): { text: string; keptBack: number } {
	let keptBack = 0;
	const text = raw.replace(/\r\n/g, '\n');
	const head = /^---\n[\s\S]*?\n---\n/.exec(text)?.[0] ?? '';
	const lines = head.split('\n');
	const facts: string[] = [];
	for (let i = 0; i < lines.length; i++) {
		if (!/^hidden:/.test(lines[i])) {
			facts.push(lines[i]);
			continue;
		}
		keptBack++;
		while (/^\s+\S/.test(lines[i + 1] ?? '')) i++;
	}

	const [front, ...behind] = text.slice(head.length).split(new RegExp(`^${BEHIND}$`, 'm'));
	keptBack += behind.join('\n').match(/^## /gm)?.length ?? 0;
	const sections = front.split(/^(?=## )/m).filter((s) => {
		if (!FOR_MAKERS.has(/^## (.+)$/m.exec(s)?.[1].trim() ?? '') || !s.startsWith('## ')) return true;
		/* A heading with only its instructions under it holds nothing to tell of. */
		if (s.replace(COMMENT, '').split('\n').slice(1).some((l) => l.trim())) keptBack++;
		return false;
	});
	return { text: facts.join('\n') + sections.join('').trimEnd() + '\n', keptBack };
}

/** The file of entry `id`; `whole` is for the author and keeps everything. */
export function wikiSource(id: string, whole = false): WikiSource | undefined {
	const path = pathOf(id);
	if (!path) return undefined;
	return { path: `worlds/${world}/${path}.md`, ...(whole ? { text: FILES[path], keptBack: 0 } : forReaders(FILES[path])) };
}
