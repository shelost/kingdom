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

export type GodMapRealm = 'sky' | 'living' | 'founder' | 'dead' | 'flower';

/** The Living realm's Nation gods (the founders), drawn apart from its Nature gods. */
export const FOUNDER_IDS = new Set(['dangun', 'jumong', 'hyukgose', 'alyoung', 'go_tamla', 'yang_tamla', 'bu_tamla']);

/** Where the Living disc divides: Nature above, Nation (the founders) below. */
export const FOUNDER_LINE_Y = 850;

/** The one word of each god's domain, shown under the name. */
export const GOD_DOMAIN_WORD: Record<string, { en: string; ko: string }> = {
	hwanin: { en: 'Creator', ko: '창조주' },
	heavenearthking: { en: 'Former steward', ko: '전 삼계 총괄' },
	hwanung: { en: 'Heir · descent', ko: '천강' },
	byeorak: { en: 'Lightning', ko: '벼락' },
	beongae: { en: 'Thunder', ko: '우레' },
	hwadeok: { en: 'Fire', ko: '불' },
	pungbaek: { en: 'Wind', ko: '바람' },
	usa: { en: 'Rain', ko: '비' },
	unsa: { en: 'Clouds', ko: '구름' },
	mundoryeong: { en: 'Sky-born', ko: '하늘 도령' },
	sobyeol: { en: 'The living', ko: '이승' },
	ibiga: { en: 'Sky', ko: '하늘' },
	haemosu: { en: 'Sun', ko: '해' },
	samsin: { en: 'Birth', ko: '출산' },
	yuhwa: { en: 'Moon', ko: '달' },
	habek: { en: 'Amnok River', ko: '압록강' },
	hwahye: { en: 'River', ko: '강' },
	wihye: { en: 'River', ko: '강' },
	dragonking: { en: 'East Sea', ko: '동해' },
	rabbitking: { en: 'West end', ko: '서쪽 끝' },
	suhoryong: { en: 'White River', ko: '백마강' },
	ungnyeo: { en: 'Mt. Taebek', ko: '태백산' },
	jeonggyeon: { en: 'Mt. Gaya', ko: '가야산' },
	narim: { en: 'Mt. Narim', ko: '나림산' },
	hyulle: { en: 'Mt. Hyullé', ko: '혈레산' },
	golhwa: { en: 'Mt. Golhwa', ko: '골화산' },
	sulmun: { en: 'Mt. Halla', ko: '한라산' },
	sanbangdeok: { en: 'Sanbang cliff', ko: '산방산' },
	jacheongbi: { en: 'Five grains', ko: '오곡' },
	gameunjang: { en: 'Fortune', ko: '복' },
	baekjuto: { en: 'Farming', ko: '농사' },
	socheonguk: { en: 'Hunt', ko: '사냥' },
	cheoyong: { en: 'Gate · plague', ko: '문 · 역신' },
	dangun: { en: 'Old Joseon', ko: '고조선' },
	jumong: { en: 'Goguryeo', ko: '고구려' },
	hyukgose: { en: 'Silla', ko: '신라' },
	alyoung: { en: 'Silla', ko: '신라' },
	go_tamla: { en: 'Tamla', ko: '탐라' },
	yang_tamla: { en: 'Tamla', ko: '탐라' },
	bu_tamla: { en: 'Tamla', ko: '탐라' },
	daebyeol: { en: 'The dead', ko: '저승' },
	yumla: { en: 'Judgment', ko: '심판' },
	bari: { en: 'Guide of souls', ko: '망자 인도' },
	yongnyeo: { en: 'The young dead', ko: '어린 넋' },
	kangrim: { en: 'Summons', ko: '소환' },
	haewonmek: { en: 'Escort', ko: '호송' },
	taripa: { en: 'Stripping', ko: '옷 벗김' },
	hyuniong: { en: 'Weighing', ko: '옷 달기' },
	sara: { en: 'Flower field', ko: '꽃밭' },
	saradoryeong: { en: 'Former master', ko: '전 꽃밭 주인' },
	mujangsung: { en: 'Western gate', ko: '서천 문' }
};

/** Names too long for a map label. */
export const GOD_MAP_NAME: Record<string, { en: string; ko?: string }> = {
	jeonggyeon: { en: 'Jeonggyeon' },
	heavenearthking: { en: 'Chunjiwang' },
	gameunjang: { en: 'Gameunjang' },
	alyoung: { en: 'Alyoung' },
	socheonguk: { en: 'Socheon' },
	yuhwa: { en: 'Yuhwa' }
};

/* ------------------------------------------------------------------ Domains */

export const DOMAIN_VIEW = { width: 1200, height: 1160 } as const;

/** The shapes of the simplified cosmos, in the view's own units. */
export const DOMAIN_SHAPES = {
	hanul: { cx: 600, cy: 175, rx: 580, ry: 150 },
	dead: { cx: 250, cy: 740, r: 230 },
	living: { cx: 790, cy: 740, r: 380 }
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
const CLUSTERS: Cluster[] = [
	{ key: 'creator', realm: 'sky', x: 600, y: 105, ids: ['hwanin'] },
	{ key: 'chunjiwang', realm: 'sky', x: 300, y: 110, ids: ['heavenearthking'] },
	{
		key: 'warriors',
		realm: 'sky',
		label: { en: 'Elemental Warriors', ko: '삼신장' },
		x: 300,
		y: 252,
		ids: ['byeorak', 'beongae', 'hwadeok']
	},
	{ key: 'hwanung', realm: 'sky', x: 900, y: 110, ids: ['hwanung'] },
	{
		key: 'sages',
		realm: 'sky',
		label: { en: 'Elemental Sages', ko: '풍백 · 우사 · 운사' },
		x: 900,
		y: 252,
		ids: ['pungbaek', 'usa', 'unsa']
	},
	{ key: 'skyborn', realm: 'sky', x: 600, y: 240, ids: ['mundoryeong'] },

	{
		key: 'lens',
		realm: 'flower',
		x: 445,
		y: 728,
		column: true,
		gap: 104,
		ids: ['sara', 'saradoryeong', 'mujangsung']
	},

	{ key: 'deadlord', realm: 'dead', x: 240, y: 572, ids: ['daebyeol'] },
	{ key: 'court', realm: 'dead', x: 240, y: 677, ids: ['yumla', 'bari', 'yongnyeo'] },
	{ key: 'reapers', realm: 'dead', x: 240, y: 782, ids: ['kangrim', 'haewonmek'] },
	{ key: 'elders', realm: 'dead', x: 240, y: 887, ids: ['taripa', 'hyuniong'] },

	{ key: 'lifesky', realm: 'living', x: 820, y: 448, ids: ['ibiga', 'haemosu', 'sobyeol', 'samsin', 'yuhwa'] },
	{
		key: 'waters',
		realm: 'living',
		x: 820,
		y: 562,
		ids: ['rabbitking', 'habek', 'hwahye', 'wihye', 'suhoryong', 'dragonking']
	},
	{
		key: 'mountains',
		realm: 'living',
		x: 820,
		y: 676,
		ids: ['ungnyeo', 'jeonggyeon', 'narim', 'hyulle', 'golhwa', 'sulmun', 'sanbangdeok']
	},
	{
		key: 'hearth',
		realm: 'living',
		x: 820,
		y: 790,
		ids: ['jacheongbi', 'baekjuto', 'gameunjang', 'socheonguk', 'cheoyong']
	},
	{ key: 'founders', realm: 'founder', x: 810, y: 904, ids: ['dangun', 'jumong', 'hyukgose', 'alyoung'] },
	{ key: 'founders-tamla', realm: 'founder', x: 800, y: 1018, ids: ['go_tamla', 'yang_tamla', 'bu_tamla'] }
];

/** Where unplaced gods go, by realm: one more row each. */
const OVERFLOW: Record<GodMapRealm, { x: number; y: number }> = {
	sky: { x: 600, y: 330 },
	living: { x: 800, y: 1110 },
	founder: { x: 800, y: 1110 },
	dead: { x: 240, y: 990 },
	flower: { x: 445, y: 940 }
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

export const GENERATIONS: { en: string; ko: string; note: { en: string; ko: string } }[] = [
	{ en: 'I', ko: '1대', note: { en: 'The Creator', ko: '창조주' } },
	{ en: 'II', ko: '2대', note: { en: 'Elders and the kings at the world’s ends', ko: '어른들과 세상 끝의 왕들' } },
	{ en: 'III', ko: '3대', note: { en: 'Realm lords, warriors and sages', ko: '삼계의 임금, 신장과 현자' } },
	{ en: 'IV', ko: '4대', note: { en: 'Sun, sky and moon; the courts below', ko: '해와 하늘과 달, 저승의 법정' } },
	{ en: 'V', ko: '5대', note: { en: 'Founders and the later gods', ko: '시조와 뒤의 신들' } }
];

/** Rough generation of each god (0 = the first), oldest at the top. Order within a row is a hint. */
const GENERATION_OF: Record<string, number> = {
	hwanin: 0,

	saradoryeong: 1,
	dragonking: 1,
	rabbitking: 1,
	heavenearthking: 1,
	hwanung: 1,
	ungnyeo: 1,
	sulmun: 1,

	sara: 2,
	yongnyeo: 2,
	cheoyong: 2,
	samsin: 2,
	daebyeol: 2,
	sobyeol: 2,
	byeorak: 2,
	beongae: 2,
	hwadeok: 2,
	pungbaek: 2,
	usa: 2,
	unsa: 2,
	dangun: 2,
	habek: 2,

	mujangsung: 3,
	yumla: 3,
	bari: 3,
	taripa: 3,
	hyuniong: 3,
	narim: 3,
	hyulle: 3,
	golhwa: 3,
	haewonmek: 3,
	haemosu: 3,
	yuhwa: 3,
	wihye: 3,
	hwahye: 3,
	ibiga: 3,
	jeonggyeon: 3,

	kangrim: 4,
	jumong: 4,
	hyukgose: 4,
	alyoung: 4,
	go_tamla: 4,
	yang_tamla: 4,
	bu_tamla: 4,
	mundoryeong: 4,
	jacheongbi: 4,
	gameunjang: 4,
	baekjuto: 4,
	socheonguk: 4,
	sanbangdeok: 4,
	suhoryong: 4
};

const ORDER = Object.keys(GENERATION_OF);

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

export const FAMILY_VIEW = { width: 900, rowGap: 190, top: 90, left: 20, gap: 94 } as const;

/** The genealogy, laid out: one row per generation, children drawn under their parents where they can be. */
export function familyLayout(gods: Person[]): {
	nodes: (MapNode & { gen: number })[];
	edges: FamilyEdge[];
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

	const rows: Person[][] = GENERATIONS.map(() => []);
	for (const p of gods) rows[gen.get(p.id)!].push(p);
	const hint = (id: string) => {
		const i = ORDER.indexOf(id);
		return i < 0 ? ORDER.length : i;
	};
	for (const r of rows) r.sort((a, b) => hint(a.id) - hint(b.id));

	const { left, gap, top, rowGap } = FAMILY_VIEW;
	const widest = Math.max(1, ...rows.map((r) => r.length));
	const width = Math.max(FAMILY_VIEW.width, left + widest * gap + 80);
	const mid = width / 2;
	const x = new Map<string, number>();
	const nodes: (MapNode & { gen: number })[] = [];
	rows.forEach((row, g) => {
		if (!row.length) return;
		// Wanted place: under the parents if they are drawn, else the row's own order.
		const slot = (i: number) => mid + (i - (row.length - 1) / 2) * gap;
		const want = row.map((p, i) => {
			const ps = (parents.get(p.id) ?? []).filter((q) => x.has(q));
			return { p, i, at: ps.length ? ps.reduce((s, q) => s + x.get(q)!, 0) / ps.length : slot(i) };
		});
		want.sort((a, b) => a.at - b.at || a.i - b.i);
		// Spread to at least one gap apart, then centre the row on its wanted middle.
		const xs = want.map((w) => w.at);
		for (let i = 1; i < xs.length; i++) xs[i] = Math.max(xs[i], xs[i - 1] + gap);
		const shift = want.reduce((s, w) => s + w.at, 0) / want.length - xs.reduce((s, v) => s + v, 0) / xs.length;
		let lo = Math.min(...xs) + shift;
		const hi = Math.max(...xs) + shift;
		let fix = 0;
		if (lo < left + 40) fix = left + 40 - lo;
		else if (hi > width - 40) fix = width - 40 - hi;
		lo += fix;
		want.forEach((w, i) => {
			const nx = xs[i] + shift + fix;
			x.set(w.p.id, nx);
			nodes.push({ id: w.p.id, person: w.p, x: nx, y: top + g * rowGap, realm: realmOf(w.p), gen: g });
		});
	});
	return { nodes, edges, rows: GENERATIONS.length, width, height: top + (GENERATIONS.length - 1) * rowGap + 110 };
}

/** For tests: every placed god id that has no profile. */
export function unknownGodMapIds(): string[] {
	const ids = new Set([...CLUSTERS.flatMap((c) => c.ids), ...ORDER, ...Object.keys(GOD_DOMAIN_WORD)]);
	return [...ids].filter((id) => !byId.has(id));
}
