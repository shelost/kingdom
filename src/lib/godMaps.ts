/**
 * Two drawn views of the Gods shelf (Heewon, 2026-12-19):
 *
 *  - Domains: a flat, simplified cosmos map. Hanul's cloud court on top; below it
 *    the two discs of 이승 and 저승, overlapping in the lens that is the Western
 *    Flower Field (as on the 3D cosmos, `$lib/cosmos`). Each god stands in the
 *    place it keeps, with the one word of its domain under its name.
 *  - Family: rough generations, oldest at the top, with the lines of birth and of
 *    making (the sages made Ibiga, the warriors made Haemosu) read from `family`.
 *
 * Pure data and layout, no DOM. Gods not placed here still appear: Domains files
 * them by `pantheonSideOf`, Family by their parents or in the last generation.
 */
import { byId, type Person } from '$lib/people';
import { pantheonSideOf } from '$lib/wiki';
import DATA from '$world/map/gods';

export type GodMapRealm = 'sky' | 'living' | 'founder' | 'dead' | 'flower';

/** The Living realm's Nation gods (the founders), drawn apart from its Nature gods. */
export const FOUNDER_IDS = new Set<string>(DATA?.founders ?? []);

/**
 * The three patron lords of all reality but Hanul (CANON, Heewon 2026-12-19):
 * Sobyul over the Living realm's nature gods, Daebyul over the dead, Dangun
 * over the founders. Two are the Heaven–Earth King's sons, one is Hwanung's:
 * the two elders' children keep the worlds, and Hanul stays the gods' own.
 */
export const REALM_LORDS: Record<string, { en: string; ko: string }> = DATA?.realmLords ?? {};

/** Where the Living disc divides: Nature above, Nation (the founders) below. */
export const FOUNDER_LINE_Y = 912;

/** The one word of each god's domain, shown under the name. */
export const GOD_DOMAIN_WORD: Record<string, { en: string; ko: string }> = DATA?.domainWords ?? {};

/** Names too long for a map label. */
export const GOD_MAP_NAME: Record<string, { en: string; ko?: string }> = DATA?.names ?? {};

/* ------------------------------------------------------------------ Domains */

export const DOMAIN_VIEW = { width: 1200, height: 1300 } as const;

/** The shapes of the simplified cosmos, in the view's own units. */
export const DOMAIN_SHAPES = {
	hanul: { cx: 600, cy: 175, rx: 580, ry: 150 },
	dead: { cx: 250, cy: 790, r: 230 },
	living: { cx: 790, cy: 790, r: 420 }
} as const;

type Cluster = {
	key: string;
	realm: GodMapRealm;
	label?: { en: string; ko: string };
	/** Centre of the row (or column, when `column`). */
	x: number;
	y: number;
	ids: string[];
	column?: boolean;
	gap?: number;
};

/** Distance between two gods in a row. */
export const MAP_GAP = 96;

/*
 * Rows are 105–115 apart: a god's name and domain word fill the space under it,
 * so only Hanul's two courts carry a group label (they have the room above).
 */
const CLUSTERS: Cluster[] = DATA?.clusters ?? [];

/** Where unplaced gods go, by realm: one more row each. */
const OVERFLOW: Record<GodMapRealm, { x: number; y: number }> = {
	sky: { x: 600, y: 330 },
	living: { x: 800, y: 1250 },
	founder: { x: 800, y: 1250 },
	dead: { x: 240, y: 1040 },
	flower: { x: 425, y: 1000 }
};

export type MapNode = {
	id: string;
	person: Person;
	x: number;
	y: number;
	realm: GodMapRealm;
};

export type MapLabel = { key: string; x: number; y: number; en: string; ko: string; realm: GodMapRealm };

function realmOf(p: Person): GodMapRealm {
	if (FOUNDER_IDS.has(p.id)) return 'founder';
	const side = pantheonSideOf(p);
	if (side === 'death') return 'dead';
	if (side === 'flower') return 'flower';
	if (side === 'heaven' || side === 'all') return 'sky';
	return 'living';
}

function lay(ids: string[], x: number, y: number, column = false, gap = MAP_GAP): { id: string; x: number; y: number }[] {
	const n = ids.length;
	return ids.map((id, i) => {
		const off = (i - (n - 1) / 2) * gap;
		return column ? { id, x, y: y + off } : { id, x: x + off, y };
	});
}

/**
 * Every god of `gods` placed on the simplified cosmos. Placed ids that are not
 * in `gods` are left out, and their rows close up.
 */
export function domainLayout(gods: Person[]): { nodes: MapNode[]; labels: MapLabel[] } {
	const have = new Map(gods.map((p) => [p.id, p]));
	const placed = new Set<string>();
	const nodes: MapNode[] = [];
	const labels: MapLabel[] = [];
	for (const c of CLUSTERS) {
		const ids = c.ids.filter((id) => have.has(id));
		if (!ids.length) continue;
		for (const s of lay(ids, c.x, c.y, c.column, c.gap)) {
			nodes.push({ ...s, person: have.get(s.id)!, realm: c.realm });
			placed.add(s.id);
		}
		if (c.label) labels.push({ key: c.key, x: c.x, y: c.y - 46, ...c.label, realm: c.realm });
	}
	const rest = new Map<GodMapRealm, string[]>();
	for (const p of gods) {
		if (placed.has(p.id)) continue;
		const r = realmOf(p);
		rest.set(r, [...(rest.get(r) ?? []), p.id]);
	}
	for (const [realm, ids] of rest) {
		const at = OVERFLOW[realm];
		for (const s of lay(ids, at.x, at.y, realm === 'flower')) nodes.push({ ...s, person: have.get(s.id)!, realm });
	}
	return { nodes, labels };
}

/* ------------------------------------------------------------------- Family */
export const GENERATIONS: { en: string; ko: string; note: { en: string; ko: string } }[] = DATA?.generations ?? [];

/**
 * Rough generation of each god (0 = the first), oldest at the top. The order
 * within a generation is the order gods without drawn parents take: the dead's
 * side first, then Hanul's, then nature, then the founders, so like stands by like.
 */
const GENERATION_OF: Record<string, number> = DATA?.generationOf ?? {};

const ORDER = Object.keys(GENERATION_OF);

/** Named bands of gods who stand together in the genealogy, drawn as one framed group. */
export const FAMILY_GROUPS: { key: string; en: string; ko: string; ids: string[] }[] = DATA?.familyGroups ?? [];

const PARENT_ROLE = /^(father|mother|maker)$/i;
const CHILD_ROLE = /^(son|daughter|creation)$/i;
const SPOUSE_ROLE = /^(husband|wife|consort|spouse)$/i;

export type FamilyEdge = { from: string; to: string; kind: 'born' | 'made' | 'married' };

/** Birth, making and marriage between the given gods, from both sides' `family` rows. */
export function familyEdges(gods: Person[]): FamilyEdge[] {
	const have = new Set(gods.map((p) => p.id));
	const seen = new Set<string>();
	const out: FamilyEdge[] = [];
	const add = (from: string, to: string, kind: FamilyEdge['kind']) => {
		if (!have.has(from) || !have.has(to) || from === to) return;
		const key = kind === 'married' ? [from, to].sort().join('|') + '|m' : `${from}>${to}`;
		if (seen.has(key)) return;
		seen.add(key);
		out.push({ from, to, kind });
	};
	for (const p of gods) {
		for (const f of p.family ?? []) {
			const made = /^(maker|creation)$/i.test(f.role);
			if (PARENT_ROLE.test(f.role)) add(f.id, p.id, made ? 'made' : 'born');
			else if (CHILD_ROLE.test(f.role)) add(p.id, f.id, made ? 'made' : 'born');
			else if (SPOUSE_ROLE.test(f.role)) add(p.id, f.id, 'married');
		}
	}
	// A pair that is both born and made keeps the making.
	return out.filter(
		(e) => e.kind !== 'born' || !out.some((o) => o.kind === 'made' && o.from === e.from && o.to === e.to)
	);
}

export const FAMILY_VIEW = { rowGap: 200, top: 100, margin: 70, gap: 94, unitGap: 128 } as const;

export type FamilyGroupBox = { key: string; en: string; ko: string; x0: number; x1: number; y: number };

/**
 * The genealogy, laid out: one row per generation. Each row is cut into units
 * that must stand together (a named group, brothers and sisters of the same
 * parents, a married pair); a unit is drawn under its parents where it can be,
 * else in the row's own order, and units keep a wider gap than gods inside one.
 */
export function familyLayout(gods: Person[]): {
	nodes: (MapNode & { gen: number })[];
	edges: FamilyEdge[];
	groups: FamilyGroupBox[];
	rows: number;
	width: number;
	height: number;
} {
	const edges = familyEdges(gods);
	const parents = new Map<string, string[]>();
	for (const e of edges) if (e.kind !== 'married') parents.set(e.to, [...(parents.get(e.to) ?? []), e.from]);

	const gen = new Map<string, number>();
	const last = GENERATIONS.length - 1;
	const genOf = (id: string, depth = 0): number => {
		const known = gen.get(id);
		if (known != null) return known;
		let g = GENERATION_OF[id];
		if (g == null) {
			const ps = parents.get(id) ?? [];
			g = ps.length && depth < 8 ? Math.min(last, Math.max(...ps.map((q) => genOf(q, depth + 1))) + 1) : last;
		}
		gen.set(id, g);
		return g;
	};
	for (const p of gods) genOf(p.id);

	const hint = (id: string) => {
		const i = ORDER.indexOf(id);
		return i < 0 ? ORDER.length : i;
	};
	const groupOf = new Map<string, { key: string; at: number }>();
	for (const g of FAMILY_GROUPS) g.ids.forEach((id, at) => groupOf.set(id, { key: g.key, at }));

	const rows: Person[][] = GENERATIONS.map(() => []);
	for (const p of gods) rows[gen.get(p.id)!].push(p);
	for (const r of rows) r.sort((a, b) => hint(a.id) - hint(b.id));

	const { gap, unitGap, top, rowGap, margin } = FAMILY_VIEW;
	const x = new Map<string, number>();
	const nodes: (MapNode & { gen: number })[] = [];

	rows.forEach((row, g) => {
		if (!row.length) return;
		const ids = row.map((p) => p.id);
		const inRow = new Set(ids);
		// Units: union of named group, same parents, and marriage within the row.
		const root = new Map(ids.map((id) => [id, id]));
		const find = (id: string): string => (root.get(id) === id ? id : find(root.get(id)!));
		const join = (a: string, b: string) => root.set(find(a), find(b));
		const byKey = new Map<string, string>();
		for (const id of ids) {
			const keys = [groupOf.get(id) && `g:${groupOf.get(id)!.key}`];
			const ps = parents.get(id);
			if (ps?.length) keys.push(`p:${[...ps].sort().join('|')}`);
			for (const k of keys) {
				if (!k) continue;
				const first = byKey.get(k);
				if (first) join(id, first);
				else byKey.set(k, id);
			}
		}
		for (const e of edges)
			if (e.kind === 'married' && inRow.has(e.from) && inRow.has(e.to)) join(e.from, e.to);
		const units = new Map<string, string[]>();
		for (const id of ids) units.set(find(id), [...(units.get(find(id)) ?? []), id]);

		const slotOf = new Map(ids.map((id, i) => [id, i]));
		const list = [...units.values()].map((members) => {
			members.sort((a, b) => {
				const ga = groupOf.get(a);
				const gb = groupOf.get(b);
				if (ga && gb && ga.key === gb.key) return ga.at - gb.at;
				if (ga?.key !== gb?.key) {
					// Keep each named group together inside a larger unit.
					const ka = ga ? hint(FAMILY_GROUPS.find((f) => f.key === ga.key)!.ids[0]) : hint(a);
					const kb = gb ? hint(FAMILY_GROUPS.find((f) => f.key === gb.key)!.ids[0]) : hint(b);
					if (ka !== kb) return ka - kb;
				}
				return hint(a) - hint(b);
			});
			const drawn = members.flatMap((m) => (parents.get(m) ?? []).filter((q) => x.has(q)));
			const order = members.reduce((s, m) => s + slotOf.get(m)!, 0) / members.length;
			return { members, order, under: drawn.length ? drawn.reduce((s, q) => s + x.get(q)!, 0) / drawn.length : null };
		});
		// Units with no drawn parents keep the row's order, spaced across the parents' span.
		const xs = [...x.values()];
		const lo = xs.length ? Math.min(...xs) : 0;
		const hi = xs.length ? Math.max(...xs) : 0;
		const span = Math.max(hi - lo, (ids.length - 1) * gap);
		const mid = (lo + hi) / 2;
		for (const u of list)
			u.under ??= mid + (u.order / Math.max(1, ids.length - 1) - 0.5) * span;
		list.sort((a, b) => a.under! - b.under! || a.order - b.order);

		// Lay units left to right, each as near its wanted centre as the last allows.
		let end = -Infinity;
		const placed = list.map((u) => {
			const w = (u.members.length - 1) * gap;
			const start = Math.max(u.under! - w / 2, end + unitGap);
			end = start + w;
			return { u, start };
		});
		const wanted = list.reduce((s, u) => s + u.under!, 0) / list.length;
		const got = placed.reduce((s, p) => s + p.start + ((p.u.members.length - 1) * gap) / 2, 0) / placed.length;
		const shift = wanted - got;
		for (const { u, start } of placed)
			u.members.forEach((id, i) => {
				const nx = start + i * gap + shift;
				x.set(id, nx);
				nodes.push({ id, person: byId.get(id)!, x: nx, y: top + g * rowGap, realm: realmOf(byId.get(id)!), gen: g });
			});
	});

	// Move the whole tree right of the margin, and size the canvas to it.
	const minX = Math.min(...nodes.map((n) => n.x));
	const dx = margin - minX;
	for (const n of nodes) n.x += dx;
	const width = Math.max(...nodes.map((n) => n.x)) + margin;

	const at = new Map(nodes.map((n) => [n.id, n]));
	const groups: FamilyGroupBox[] = [];
	for (const f of FAMILY_GROUPS) {
		const ns = f.ids.map((id) => at.get(id)).filter((n): n is NonNullable<typeof n> => !!n);
		if (ns.length < 2 || new Set(ns.map((n) => n.y)).size > 1) continue;
		const xs = ns.map((n) => n.x);
		groups.push({ key: f.key, en: f.en, ko: f.ko, x0: Math.min(...xs), x1: Math.max(...xs), y: ns[0].y });
	}
	return {
		nodes,
		edges,
		groups,
		rows: GENERATIONS.length,
		width,
		height: top + (GENERATIONS.length - 1) * rowGap + 110
	};
}

/** For tests: every placed god id that has no profile. */
export function unknownGodMapIds(): string[] {
	const ids = new Set([
		...CLUSTERS.flatMap((c) => c.ids),
		...ORDER,
		...Object.keys(GOD_DOMAIN_WORD),
		...FAMILY_GROUPS.flatMap((g) => g.ids)
	]);
	return [...ids].filter((id) => !byId.has(id));
}
