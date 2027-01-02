/**
 * An entry's own markdown file, as a reader may see it. The one place that knows where the files are and which
 * parts of them stay behind the scenes: when the pages' files move (worlds/<world>/wiki/entries), change `FILES`.
 */
const FILES = import.meta.glob('/docs/wiki/*/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const BY_ID = new Map(Object.keys(FILES).map((path) => [path.slice(path.lastIndexOf('/') + 1, -3), path]));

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
	const path = BY_ID.get(id);
	if (!path) return undefined;
	return { path: path.slice(1), ...(whole ? { text: FILES[path], keptBack: 0 } : forReaders(FILES[path])) };
}
