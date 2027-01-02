/**
 * The wiki graph's shared words: the kinds of entry with their colours, the kinds of link, and the few entries
 * nearest to one. The graph itself (wiki-graph.json, from scripts/wiki-notes.mjs) is loaded only when needed.
 */
/** Every dot is a circle; its kind shows as its colour and as the icon before its name (Material Symbols). */
export const SHELVES: { id: string; en: string; ko: string; color: string; icon: string }[] = [
	{ id: 'characters', en: 'Characters', ko: '인물', color: '#d8b26a', icon: 'person' },
	{ id: 'gods', en: 'Gods', ko: '신', color: '#e07a5f', icon: 'auto_awesome' },
	{ id: 'places', en: 'Places', ko: '장소', color: '#6fa8dc', icon: 'location_on' },
	{ id: 'items', en: 'Items', ko: '물건', color: '#c9a0dc', icon: 'diamond' },
	{ id: 'bonds', en: 'Bonds', ko: '관계', color: '#e88fb0', icon: 'favorite' },
	{ id: 'groups', en: 'Groups', ko: '무리', color: '#93c47d', icon: 'groups' },
	{ id: 'clans', en: 'Clans', ko: '가문', color: '#b6d7a8', icon: 'family_history' },
	{ id: 'organizations', en: 'Orders', ko: '조직', color: '#76a5af', icon: 'account_balance' },
	{ id: 'nations', en: 'Nations', ko: '나라', color: '#f6b26b', icon: 'flag' },
	{ id: 'peoples', en: 'Peoples', ko: '겨레', color: '#ffd966', icon: 'diversity_3' },
	{ id: 'animals', en: 'Animals', ko: '동물', color: '#a2c4c9', icon: 'pets' },
	{ id: 'flowers', en: 'Flowers', ko: '꽃', color: '#ea9999', icon: 'local_florist' },
	{ id: 'events', en: 'Events', ko: '사건', color: '#cc6666', icon: 'event' },
	{ id: 'concepts', en: 'Ideas', ko: '개념', color: '#b4a7d6', icon: 'lightbulb' },
	{ id: 'culture', en: 'Culture', ko: '문화', color: '#d5a6bd', icon: 'palette' },
	{ id: 'languages', en: 'Tongues', ko: '말', color: '#9fc5e8', icon: 'translate' },
	{ id: 'other', en: 'Other', ko: '기타', color: '#999999', icon: 'more_horiz' }
];
export const SHELF_COLOR = new Map(SHELVES.map((s) => [s.id, s.color]));

export const LINK_TYPES: { id: string; en: string; ko: string; on: boolean }[] = [
	{ id: 'family', en: 'Family', ko: '가족', on: true },
	{ id: 'between', en: 'Bonds', ko: '관계', on: true },
	{ id: 'owner', en: 'Held by', ko: '소유', on: true },
	{ id: 'maker', en: 'Made by', ko: '제작', on: true },
	{ id: 'place', en: 'Where', ko: '장소', on: true },
	{ id: 'member', en: 'Belongs to', ko: '소속', on: true },
	{ id: 'note', en: 'Written links', ko: '손으로 쓴 링크', on: true },
	{ id: 'nation', en: 'Nation', ko: '나라', on: true },
	/* The two loose kinds start off: with them on, the whole graph is one hairball. */
	{ id: 'mention', en: 'Named in its entry', ko: '본문에 나옴', on: false },
	{ id: 'scene', en: 'Same episodes', ko: '같은 회차', on: false }
];

/** [id, name, Korean, shelf, colour, episodes]; a link is [from, to, index into `types`]. */
export type RawGraph = { types: string[]; nodes: [string, string, string, string, string, number][]; links: [number, number, number][] };
export type GraphNode = { id: string; name: string; ko: string; shelf: string; eps: number; links: number };
/** One entry beside another: how they are linked, and through which bond entry when it is a bond. */
export type Near = {
	node: GraphNode;
	/** The closest kind of link between them. */
	kind: string;
	bond?: GraphNode;
	/** Shelves of a few more entries this one is linked to, for the graph that goes on beyond. */
	beyond: string[];
};
export type Neighbourhood = { self: GraphNode; near: Near[]; /** Pairs of `near` linked to each other. */ cross: [number, number][] };

/** How close each kind of link holds two entries: kin and bonds first, a shared episode last. */
const CLOSENESS: Record<string, number> = { family: 9, between: 8, owner: 7, maker: 6, place: 5, note: 5, member: 4, nation: 3, mention: 2, scene: 1 };
/** The same link named from its other end. */
const SAME: Record<string, string> = { bond: 'between', owns: 'owner', made: 'maker', here: 'place', has: 'member' };
/** No kind takes more than this many places while another kind waits, so a king's eight swords leave room for his people. */
const PER_KIND: Record<string, number> = { family: 4 };
const BEYOND = 5;

type Link = { to: number; kinds: Set<string>; bond?: number };
type Index = { nodes: GraphNode[]; at: Map<string, number>; links: Map<number, Link>[]; bonds: Map<number, number[]> };

/** Every entry's links, with a bond entry turned into a direct link between its two people, as the graph draws it. */
export function indexGraph(raw: RawGraph): Index {
	const nodes = raw.nodes.map(([id, name, ko, shelf, , eps]) => ({ id, name, ko, shelf, eps, links: 0 }));
	const links = nodes.map(() => new Map<number, Link>());
	const bonds = new Map<number, number[]>();
	const join = (a: number, b: number, kind: string, bond?: number) => {
		for (const [x, y] of [[a, b], [b, a]]) {
			const l = links[x].get(y) ?? { to: y, kinds: new Set<string>() };
			l.kinds.add(kind);
			if (bond != null) l.bond = bond;
			links[x].set(y, l);
		}
	};
	for (const [a, b, t] of raw.links) {
		const kind = SAME[raw.types[t]] ?? raw.types[t];
		if (kind === 'between' && (nodes[a].shelf === 'bonds') !== (nodes[b].shelf === 'bonds')) {
			const [bond, person] = nodes[a].shelf === 'bonds' ? [a, b] : [b, a];
			bonds.set(bond, [...new Set([...(bonds.get(bond) ?? []), person])]);
		}
		if (a !== b) join(a, b, kind);
	}
	for (const [bond, people] of bonds) if (people.length === 2) join(people[0], people[1], 'between', bond);
	nodes.forEach((n, i) => (n.links = links[i].size));
	return { nodes, at: new Map(nodes.map((n, i) => [n.id, i])), links, bonds };
}

const closest = (kinds: Set<string>) => [...kinds].sort((a, b) => (CLOSENESS[b] ?? 0) - (CLOSENESS[a] ?? 0))[0];

/** The `max` entries nearest to `id`, nearest first. Undefined when the graph does not hold it. */
export function nearest(g: Index, id: string, max = 8): Neighbourhood | undefined {
	const me = g.at.get(id);
	if (me == null) return undefined;
	const people = g.bonds.get(me) ?? [];
	const scored = [...g.links[me].values()]
		/* A bond stands as the line between its people, never as a dot of its own. */
		.filter((l) => g.nodes[l.to].shelf !== 'bonds')
		.map((l) => {
			let score = [...l.kinds].reduce((s, k) => s + (CLOSENESS[k] ?? 0), 0);
			/* Entries that share many neighbours are close; a neighbour everyone has (a nation) says little. */
			let shared = 0;
			for (const x of g.links[l.to].keys()) if (g.links[me].has(x)) shared += 1 / Math.log2(2 + g.nodes[x].links);
			score += Math.min(shared, 4) + Math.min(g.nodes[l.to].eps, 50) / 50;
			if (people.includes(l.to)) score += 100;
			return { l, score, kind: closest(l.kinds) };
		})
		.sort((a, b) => b.score - a.score || g.nodes[a.l.to].name.localeCompare(g.nodes[b.l.to].name));
	const taken: typeof scored = [];
	const count: Record<string, number> = {};
	for (const s of scored) {
		if (taken.length === max) break;
		if ((count[s.kind] ?? 0) >= (PER_KIND[s.kind] ?? 3)) continue;
		count[s.kind] = (count[s.kind] ?? 0) + 1;
		taken.push(s);
	}
	for (const s of scored) if (taken.length < max && !taken.includes(s)) taken.push(s);

	const inside = new Set([me, ...taken.map((s) => s.l.to)]);
	return {
		self: g.nodes[me],
		near: taken.map(({ l, kind }) => ({
			node: g.nodes[l.to],
			kind,
			bond: l.bond != null ? g.nodes[l.bond] : undefined,
			beyond: [...g.links[l.to].values()]
				.filter((x) => !inside.has(x.to) && g.nodes[x.to].shelf !== 'bonds')
				.sort((a, b) => (CLOSENESS[closest(b.kinds)] ?? 0) - (CLOSENESS[closest(a.kinds)] ?? 0) || a.to - b.to)
				.slice(0, BEYOND)
				.map((x) => g.nodes[x.to].shelf)
		})),
		cross: taken.flatMap((a, i) => taken.flatMap((b, j): [number, number][] => {
			const l = j > i ? g.links[a.l.to].get(b.l.to) : undefined;
			/* Only the ties that mean something: an episode in common would join them all. */
			return l && (CLOSENESS[closest(l.kinds)] ?? 0) >= 4 ? [[i, j]] : [];
		}))
	};
}

let loading: Promise<Index> | undefined;
/** The graph, loaded once, the first time an entry asks for its neighbours. */
export const loadGraph = () => (loading ??= import('$lib/data/wiki-graph.json').then((m) => indexGraph(m.default as unknown as RawGraph)));
