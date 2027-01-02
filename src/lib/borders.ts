/**
 * Border timeline: who held which ground, year by year, 400 BCE – 1000 CE.
 *
 * Borders here are not drawn. They are *derived*: every site below is a real
 * fortress, capital or valley with a dated list of holders, and each year the
 * map gives every site the land nearest to it (a Voronoi cell, capped at the
 * site's reach) in its holder's colour. A border only moves when a site
 * changes hands, so every change traces back to one dated row.
 *
 * Dates follow the Samguk Sagi with the conventional modern readings
 * (Korean textbook / 한국민족문화대백과): traditional founding dates are kept
 * as the chronicle tells them; early Silla annexation dates are the annals'
 * own and run early. A third `'?'` field marks a holding historians dispute
 * (drawn fainter). Negative years are BCE.
 */

import { Delaunay } from 'd3-delaunay';
import riversNe from '$world/map/baked/rivers';
import borderCurves from '$world/map/baked/border-curves';
import { MAP_TERRAIN } from './mapTerrain';
import DATA from '$world/map/borders';

export type PolityId =
	| 'gojoseon'
	| 'jin'
	| 'china'
	| 'buyeo'
	| 'jolbon'
	| 'dongbuyeo'
	| 'galsa'
	| 'goguryeo'
	| 'baekje'
	| 'silla'
	| 'gaya'
	| 'mahan'
	| 'jinhan'
	| 'byeonhan'
	| 'okjeo'
	| 'dongye'
	| 'tamla'
	| 'usan'
	| 'wa'
	| 'emishi'
	| 'kumaso'
	| 'hayato'
	| 'balhae'
	| 'local'
	| 'ajagae'
	| 'yanggil'
	| 'gihwon'
	| 'myeongju'
	| 'yihwon'
	| 'gungye'
	| 'nungchang'
	| 'liao'
	| 'laterbaekje'
	| 'taebong'
	| 'goryeo';

export const POLITIES: Record<PolityId, { label: string; korean: string; color: string }> = DATA?.polities ?? {};

/** The Chinese frontier changes dynasty, not colour. */
const CHINA_ERAS: [number, string, string, string][] = DATA?.chinaEras ?? [];

/**
 * Wa writes its own name as Japan from 670, the year the Tang record the change.
 * Before that the map says Yamato kingship. `han` is the name in the characters the Chinese records
 * wrote it in, which the Samhan map sets large over China (the dynasty of the year) and over Japan:
 * 倭 (Wa) until 670, 日本 after.
 */
export function polityName(id: PolityId, year: number): { label: string; korean: string; han?: string } {
	if (id === 'wa') {
		if (year >= 670) return { label: 'Japan', korean: '일본', han: '日本' };
		return { label: 'Yamato kingship', korean: '야마토 왕권', han: '倭' };
	}
	/** The 900 plate already calls the north Later Goguryeo. Taebong is 904. */
	if (id === 'taebong') {
		if (year < 900) return { label: 'Gung Ye', korean: '궁예' };
		if (year < 904) return { label: 'Later Goguryeo', korean: '후고구려' };
		if (year < 911) return { label: 'Majin', korean: '마진' };
		return { label: 'Taebong', korean: '태봉' };
	}
	if (id === 'liao') {
		if (year < 916) return { label: 'Khitan', korean: '거란' };
		return { label: 'Liao', korean: '요' };
	}
	if (id !== 'china') return POLITIES[id];
	const era = CHINA_ERAS.findLast(([from]) => from <= year) ?? CHINA_ERAS[0];
	return { label: era[1], korean: era[2], han: era[3] };
}

/** The earliest record: the Guanzi names Joseon as a trading partner of Qi. */
export const YEAR_MIN = -400;
/** The bar runs to the year 1000 (Heewon, 2026-12-11); after 943, when Wang Geon dies, the map holds Goryeo's borders. */
export const YEAR_MAX = 1000;

/** The Later Three Kingdoms: Silla cracks, three crowns, then one. */
export const LATER_SPAN = DATA?.laterSpan ?? {};

/** The span the chronicle itself covers, from Queen Sunduk's crowning to Final Ford. */
export const STORY_SPAN = DATA?.storySpan ?? {};

/**
 * The story's five phases, as the wiki's events name them (`WARS` in `src/lib/events.ts`),
 * laid end to end for the timeline's "The story" view. Each takes the same width there.
 */
export const STORY_PHASES: BorderEra[] = DATA?.storyPhases ?? [];

/** The story phase a year falls in; the last phase keeps its closing year. */
export function storyPhaseAt(year: number): BorderEra | null {
	const last = STORY_PHASES[STORY_PHASES.length - 1];
	return STORY_PHASES.find((p) => year >= p.from && (year < p.to || (p === last && year <= p.to))) ?? null;
}

/**
 * The Later Three Kingdoms split into the same kind of phases as the story (Heewon, 2026-12-11: "add more
 * detail to the later 3 kingdoms period like we did for the 3 kingdoms unification wars"). Each takes the
 * same width on the bar in that view. They run Hojok, Later 3 Kingdoms, Reunification, Goryeo (Heewon,
 * 2026-12-11); the Hojok age shows only here, and is part of the Later 3 Kingdoms on the whole bar.
 */
export const LATER_PHASES: BorderEra[] = DATA?.laterPhases ?? [];

/** The later phase a year falls in; the last keeps its closing year. */
export function laterPhaseAt(year: number): BorderEra | null {
	const last = LATER_PHASES[LATER_PHASES.length - 1];
	return LATER_PHASES.find((p) => year >= p.from && (year < p.to || (p === last && year <= p.to))) ?? null;
}

export function formatYear(year: number, ko = false): string {
	if (ko) return year < 0 ? `기원전 ${-year}년` : `${year}년`;
	return year < 0 ? `${-year} BCE` : `${year} CE`;
}

/**
 * Han commanderies, then the two Tang seats on former Samhan ground.
 * Each is its own shade of the Chinese orange so Lelang, Daifang and Xuantu
 * read as territories. A dark edge of that same shade marks the border.
 */
export const COMMANDERIES: Record<string, { korean: string; color: string }> = DATA?.commanderies ?? {};

/**
 * Peoples without a drawn border: northern band of Korea, and the Yamato fringe.
 * Labels only — each carries an animal / ground epithet and a culture line for the wiki.
 */
export interface MapTribe {
	id: string;
	en: string;
	ko: string;
	han?: string;
	/** Short epithet under the name: "stag tribes", "river tribes", … */
	epithet: { en: string; ko: string };
	/** One-line culture for the map hover / wiki tagline seed. */
	culture: string;
	/**
	 * The people's name in the script of the tongue their heirs speak, written top to bottom:
	 * the Khitan in Mongolian script (a Mongolic people), the Malgal in Manchu (the Jurchen and the
	 * Manchu are their heirs). INVENTION for the age: neither script existed yet (Mongolian 1204,
	 * Manchu 1599), and the Khitan's own scripts came in 920 and 925. A sign of who they are, not a record.
	 */
	native?: { text: string; lang: string; latin: string };
	lon: number;
	lat: number;
	from: number;
	to: number;
	/** `north` = Korea's northern fringe; `wa` = islands beyond Yamato. */
	band: 'north' | 'wa';
}

export const NORTHERN_TRIBES: MapTribe[] = DATA?.tribes ?? [];

/** The Chinese frontier and the islands: dimmed on the Samhan frame, full on Ecumene+. */
const FOREIGN = new Set<PolityId>(DATA?.foreign ?? []);

/** Mix a hex colour toward black (k < 0) or white (k > 0). */
export function shadeColor(hex: string, k: number): string {
	const n = parseInt(hex.slice(1), 16);
	const ch = [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k));
	return '#' + ch.map((c) => c.toString(16).padStart(2, '0')).join('');
}

/** `near` = Samhan (foreign much darker); `wide` = Ecumene and out (full nation colour). */
export type MapColorMode = 'near' | 'wide';

/**
 * The colour a polity paints. On the Samhan frame China and Wa sit far back
 * (darker, so the peninsula's own states read first). On Ecumene and wider they
 * keep the nation colour. Rivals inside one nation (Wei / Shu / Wu, etc.) take
 * nearby shades via `rivalShade`, the same way Gaya statelets share purple.
 */
export function mapColor(id: PolityId, mode: MapColorMode = 'near'): string {
	const base = POLITIES[id].color;
	/** China stays the wash colour. A darker pass was painting Northern Yan as a second country. */
	if (id === 'china') return base;
	/* one map at every frame: foreign courts keep their own colour close in as they do from afar */
	void mode;
	if (FOREIGN.has(id)) return base;
	return shadeColor(base, 0.08);
}

/**
 * Gaya-like shade ladder for concurrent courts of one nation (Wei / Shu / Wu,
 * Northern Wei / Later Qin / Western Jin…). Index 0 = largest; keeps the base.
 * Steps are wide on purpose — a soft hash was reading as one orange block.
 */
const PEER_LADDER = [0, -0.4, 0.34, -0.58, 0.18, -0.28, 0.48, -0.48, 0.08, -0.2];

export function peerShade(base: string, index: number): string {
	return shadeColor(base, PEER_LADDER[((index % PEER_LADDER.length) + PEER_LADDER.length) % PEER_LADDER.length]!);
}

/** @deprecated use peerShade — kept for worldLayer's old tint path */
export function rivalShade(base: string, n: number): string {
	return peerShade(base, Math.abs(n) % PEER_LADDER.length);
}

/** [from year, holder (null = nobody's), '?' when disputed] */
type Hold = [number, PolityId | null, '?'?];

/** Gaya was a league of statelets, never one kingdom: each paints its own shade of purple. */
export type GayaLeague = 'gumgwan' | 'takgisun' | 'ara' | 'sogaya' | 'bihwa' | 'degaya' | 'sungsan' | 'goryung' | 'dara' | 'jolma' | 'gimun' | 'daesa' | 'sanbanha' | 'imnye' | 'geolchan' | 'takguk' | 'jatagan';

/** Neighbours alternate light and dark so the seams between statelets read. */
/**
 * `six`: the six Gaya of the Samguk Yusa (Geumgwan, Ara, Goryeong, Daegaya, Seongsan, Sogaya), named large on
 * the map and at any distance; the rest are the lesser statelets, named small and only in a close view
 * (Heewon, 2026-12-10).
 */
export const GAYA_LEAGUES: Record<GayaLeague, { label: string; korean: string; color: string; six?: boolean }> = DATA?.leagues ?? {};

interface SiteDef {
	id: string;
	name: string;
	lon: number;
	lat: number;
	/** reach in map units (~2 km each); default 44 */
	r?: number;
	/** dated commandery names while held by China ([from year, name or null]) */
	groups?: [number, string | null][];
	/** the Gaya statelet this ground belongs to while Gaya holds it */
	league?: GayaLeague;
	/** sheet position, for generated sites placed in sheet units rather than lon/lat */
	at?: Pt;
	h: Hold[];
}

/** The settlement of 676 leaves the north to nobody the annals name until Balhae. */
const SITE_DEFS: SiteDef[] = DATA?.sites ?? [];

/** One dated change on the slider. */
export interface BorderEvent {
	year: number;
	en: string;
	ko: string;
}

export const BORDER_EVENTS: BorderEvent[] = DATA?.events ?? [];

/** A kingdom at its height: drawn as a coloured mark under the slider. */
export interface BorderPeak {
	polity: PolityId;
	year: number;
	en: string;
	ko: string;
}

export const BORDER_PEAKS: BorderPeak[] = DATA?.peaks ?? [];

/**
 * Hegemonies, in the Chinese sense of 패권: one senior state among equals, for a
 * reign or two. The living war is not one of them.
 * 576–632 is the Three Kingdoms period. 632–676 (the story) is the Unification Wars.
 */
export interface BorderEra {
	from: number;
	to: number;
	en: string;
	ko: string;
	/** Chip colour on the timeline. */
	color: string;
	/** During a hegemony, this crown is the senior and may glow. */
	senior?: PolityId;
	/** A band painted as a gradient across its years (the peer ages: the three crowns, the two states). */
	grad?: string[];
	/** The main event of the chronicle, highlighted on the bar. */
	hot?: boolean;
}

export const BORDER_ERAS: BorderEra[] = DATA?.eras ?? [];

/** Hegemonies and the peer ages after them share one visual width on the timeline. */
export const EQUAL_ERAS = new Set<string>(DATA?.equalEras ?? []);

/** The senior crown during a hegemony, or null in a peer age. */
export function hegemonAt(year: number): PolityId | null {
	return eraAt(year)?.senior ?? null;
}

/** The era a year falls in. The boundary year belongs to the era that starts there. */
export function eraAt(year: number): BorderEra | null {
	let hit: BorderEra | null = null;
	for (const e of BORDER_ERAS) {
		const end = e.to === BORDER_ERAS[BORDER_ERAS.length - 1].to ? e.to + 1 : e.to;
		if (year >= e.from && year < end) hit = e;
	}
	return hit;
}

/** The latest event at or before `year`. */
export function eventAt(year: number): BorderEvent | null {
	return BORDER_EVENTS.findLast((e) => e.year <= year) ?? null;
}

/* ——————————————————————— geometry ——————————————————————— */

type Pt = [number, number];

/**
 * Real lon/lat → sheet units. A quadratic fit through 22 places whose real
 * positions are known (the sheet's projection bends in the north, which an
 * affine fit misses by ~13 units); residuals are under 5 units everywhere.
 */
const PX = [308.0639, 41.7308, 0.6657, -0.1233, -0.1548, 0.1738];
const PY = [507.4412, -0.6506, -51.5349, -0.1756, -0.0447, 0.1223];

export function project(lon: number, lat: number): Pt {
	const u = lon - 127;
	const v = lat - 38;
	const f = [1, u, v, u * u, u * v, v * v];
	return [f.reduce((s, t, i) => s + t * PX[i], 0), f.reduce((s, t, i) => s + t * PY[i], 0)];
}

/** Northern tribes standing in `year`, as label points. No land, no border. */
export function tribesAt(year: number) {
	return NORTHERN_TRIBES.filter((t) => year >= t.from && year < t.to).map((t) => {
		const [x, y] = project(t.lon, t.lat);
		if (t.id === 'khitan' && year >= 916) {
			return { ...t, en: 'Liao', ko: '요', han: '遼', x, y };
		}
		return { ...t, x, y };
	});
}

/**
 * The northern peoples' own ground, as a soft wash: no border, no fort line, a colour that thins out
 * toward its edge. Only where no kingdom paints the land (the kingdoms' fills cut it back).
 * The Khitan (steppe ochre) on the Shira Muren and the Laoha, out to the west bank of the Liao; the Malgal (river slate) in the
 * forests of the seven rivers, north and east of Goguryeo; after 698, with Balhae on the Mudan, only
 * the Black River Malgal on the Amur. Rings are broad on purpose (approx): the tribes held no line.
 */
export interface TribeLand {
	id: string;
	en: string;
	ko: string;
	color: string;
	from: number;
	to: number;
	ring: [number, number][];
}

export const TRIBE_LANDS: TribeLand[] = DATA?.tribeLands ?? [];

/** The tribes' grounds standing in `year`, each ring in sheet units and as an SVG path. */
export function tribeLandsAt(year: number) {
	return TRIBE_LANDS.filter((t) => year >= t.from && year < t.to).map((t) => {
		const pts = t.ring.map(([lon, lat]) => project(lon, lat));
		const d = `M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}Z`;
		return { ...t, pts, d };
	});
}

function insideRing(pts: Pt[], x: number, y: number): boolean {
	let hit = false;
	for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
		const [xi, yi] = pts[i];
		const [xj, yj] = pts[j];
		if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
	}
	return hit;
}

const DEFAULT_REACH = 44;
/** How softly neighbouring reaches fuse: frontiers melt into one line instead of meeting in notches. */
const FRONTIER_BLEND = 9;
/** The frontier's wander in sheet units: a drawn edge, not a compass arc. */
const FRONTIER_WOBBLE = 3.5;
/** Sample spacing along a cell edge while tracing the frontier. */
const FRONTIER_STEP = 2;

/** A smooth, deterministic wobble in −1…1 (skewed sines). */
function wobble(x: number, y: number): number {
	return (
		Math.sin(x * 0.083 + Math.sin(y * 0.051) * 1.7) * 0.55 +
		Math.sin(y * 0.097 - x * 0.041 + 1.3) * 0.3 +
		Math.sin((x + y) * 0.173 + 2.1) * 0.15
	);
}

/**
 * Negative on a realm's land, positive beyond it: a soft union (log-sum-exp) of the
 * nearby sites' reach circles, so overlapping reaches fuse into one smooth frontier.
 */
function landField(p: Pt, pts: Pt[], reach: number[], near: number[]): number {
	let sum = 0;
	for (const j of near) {
		const d = Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1]) - reach[j];
		if (d < FRONTIER_BLEND * 6) sum += Math.exp(-d / FRONTIER_BLEND);
	}
	const soft = sum > 0 ? -FRONTIER_BLEND * Math.log(sum) : FRONTIER_BLEND * 6;
	return soft + FRONTIER_WOBBLE * wobble(p[0], p[1]);
}

/** Where the field crosses zero between a and b (one inside, one outside). */
function crossing(a: Pt, b: Pt, field: (p: Pt) => number): Pt {
	let lo = a;
	let hi = b;
	const loIn = field(a) <= 0;
	for (let k = 0; k < 9; k++) {
		const m: Pt = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
		if (field(m) <= 0 === loIn) lo = m;
		else hi = m;
	}
	return [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
}

/** A point of a cut cell: `e` is the Voronoi edge it lies on, −1 on the frontier. */
type CutPoint = { p: Pt; e: number };

/**
 * A Voronoi cell cut to the land field. Each side runs along `side(e)` (its two corners and, for a
 * frontier baked to the ground, the bends between); stretches inside stay as drawn, the rest
 * follows the frontier.
 */
function cutCell(site: Pt, ring: Pt[], reach: number, field: (p: Pt) => number, side: (e: number) => Pt[]): CutPoint[] {
	const out: CutPoint[] = [];
	/** Inside this radius the site's own reach already holds the land, wobble and all. */
	const sure = reach - FRONTIER_WOBBLE - 0.5;
	const held = (p: Pt) => Math.hypot(p[0] - site[0], p[1] - site[1]) < sure;
	ring.forEach((_, e) => {
		const path = side(e);
		for (let s = 0; s < path.length - 1; s++) {
			const a = path[s];
			const b = path[s + 1];
			if (held(a) && held(b)) {
				out.push({ p: a, e });
				continue;
			}
			const m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / FRONTIER_STEP));
			const at = (t: number): Pt => [a[0] + ((b[0] - a[0]) * t) / m, a[1] + ((b[1] - a[1]) * t) / m];
			let p = a;
			let pIn = field(a) <= 0;
			if (pIn) out.push({ p: a, e });
			for (let t = 1; t <= m; t++) {
				const q = at(t);
				const qIn = field(q) <= 0;
				if (pIn !== qIn) out.push({ p: crossing(p, q, field), e });
				if (!qIn) out.push({ p: crossing(site, q, field), e: -1 });
				else if (t < m) out.push({ p: q, e });
				p = q;
				pIn = qIn;
			}
		}
	});
	return out;
}

/** A cut cell's sides: each run along one neighbour with the site across it, each frontier run as one polyline (−1). */
function cellEdges(cell: CutPoint[], across: number[], fmt: (p: Pt) => string): { seg: string; across: number }[] {
	const out: { seg: string; across: number }[] = [];
	let run: Pt[] = [];
	let runAcross = -2;
	const flush = () => {
		if (run.length > 1) out.push({ seg: `M${run.map(fmt).join('L')}`, across: runAcross });
		run = [];
		runAcross = -2;
	};
	cell.forEach((x, k) => {
		const y = cell[(k + 1) % cell.length];
		const a = x.e >= 0 && y.e >= 0 && x.e === y.e ? across[x.e] : -1;
		if (a !== runAcross) {
			flush();
			runAcross = a;
		}
		if (!run.length) run.push(x.p);
		run.push(y.p);
	});
	flush();
	return out;
}

export interface BorderSite {
	id: string;
	name: string;
	x: number;
	y: number;
	groups?: [number, string | null][];
	league?: GayaLeague;
	h: Hold[];
	/** how far the site's land reaches from it, in sheet units */
	r: number;
	/** the site's land: its Voronoi cell inside its reach, as an SVG path */
	d: string;
	/** Delaunay neighbours whose reaches overlap this one */
	near: number[];
	/** the cell's edges, each with the site across it (−1 along the frontier) */
	edges: { seg: string; across: number }[];
}

/** The neighbour whose bisector the segment a–b lies on, or −1 off every neighbour (the frontier). */
function acrossEdge(i: number, a: Pt, b: Pt, pts: Pt[], neighbours: number[]): number {
	const gap = (p: Pt, j: number) =>
		Math.abs(Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]) - Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1]));
	return neighbours.find((j) => gap(a, j) < 0.5 && gap(b, j) < 0.5) ?? -1;
}

/** Sheet-unit spacing, bank offset and reach of the paired sites that pin a frontier to a river. */
const BANK_STEP = 10;
const BANK_OFFSET = 9;
const BANK_REACH = 18;

/**
 * Mirrored site pairs along a river's course (south of `north`): the west bank takes one
 * holder history, the east bank another, so the Voronoi seam between them is the river.
 */
function riverBanks(river: string, [south, north]: [number, number], west: Hold[], east: Hold[]): SiteDef[] {
	const drawn = (riversNe?.book as Record<string, [number, number][]> | undefined)?.[river];
	if (!drawn) return [];
	const course = drawn
		.filter(([, lat]) => lat > south && lat <= north)
		.map(([lon, lat]) => project(lon, lat));
	const samples: Pt[] = [course[0]];
	let run = 0;
	for (let k = 1; k < course.length; k++) {
		run += Math.hypot(course[k][0] - course[k - 1][0], course[k][1] - course[k - 1][1]);
		if (run >= BANK_STEP) {
			samples.push(course[k]);
			run = 0;
		}
	}
	return samples.flatMap((p, k) => {
		const a = samples[Math.max(0, k - 1)];
		const b = samples[Math.min(samples.length - 1, k + 1)];
		const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
		let n: Pt = [(a[1] - b[1]) / len, (b[0] - a[0]) / len];
		if (n[0] > 0) n = [-n[0], -n[1]];
		const side = (s: number, h: Hold[], tag: string) => ({
			id: `${river}_${south}_${tag}_${k}`,
			name: `${river[0].toUpperCase()}${river.slice(1)} River`,
			lon: 0,
			lat: 0,
			at: [p[0] + n[0] * BANK_OFFSET * s, p[1] + n[1] * BANK_OFFSET * s] as Pt,
			r: BANK_REACH,
			h
		});
		return [side(1, west, 'w'), side(-1, east, 'e')];
	});
}

/** The lower Liao, Tieling to the sea: the line Tang and Goguryeo glare across. */
const LIAODONG_HOLD: Hold[] = DATA?.lowerLiao ?? [];

/** The upper Liao, Tieling to its head: Goguryeo's Western Wall faces the Khitan steppe, which no realm paints. */
const UPPER_LIAO_HOLD: Hold[] = DATA?.upperLiao ?? [];

const ALL_SITES: SiteDef[] = [
	...SITE_DEFS,
	...riverBanks('liao', [0, 42.35], [[-999, null], [-282, 'china']], LIAODONG_HOLD),
	...riverBanks('liao', [42.35, 90], [[-999, null]], UPPER_LIAO_HOLD)
];

/** Every site's sheet point, its reach, and every Voronoi side two sites share (for the frontier bake). */
export function borderGeometry() {
	const pts = ALL_SITES.map((s) => s.at ?? project(s.lon, s.lat));
	const delaunay = Delaunay.from(pts);
	const voronoi = delaunay.voronoi([-200, -200, 1100, 1100]);
	const sides: { i: number; j: number; a: Pt; b: Pt }[] = [];
	ALL_SITES.forEach((_, i) => {
		const ring = (voronoi.cellPolygon(i) as Pt[]).slice(0, -1);
		const neighbours = [...delaunay.neighbors(i)];
		ring.forEach((a, k) => {
			const b = ring[(k + 1) % ring.length];
			const j = acrossEdge(i, a, b, pts, neighbours);
			if (j > i) sides.push({ i, j, a, b });
		});
	});
	return { ids: ALL_SITES.map((s) => s.id), pts, reach: ALL_SITES.map((s) => s.r ?? DEFAULT_REACH), sides };
}

/**
 * Frontiers baked to the ground (scripts/bake-border-curves.mjs): between two sites the line runs where
 * the way from each costs the same, over ridges, high ground and the great rivers, so a border lies
 * along the watershed or the river the way real ones did, not on a ruler's bisector. Keyed by the two
 * site ids; each holds its side's two corners, so a moved site falls back to the straight side.
 */
type Curve = { a: Pt; b: Pt; p: Pt[] };
const CURVES = (borderCurves ?? {}) as unknown as Record<string, Curve>;
const close = (p: Pt, q: Pt) => Math.abs(p[0] - q[0]) < 0.15 && Math.abs(p[1] - q[1]) < 0.15;
function sidePath(idI: string, idJ: string, a: Pt, b: Pt): Pt[] {
	const c = CURVES[idI < idJ ? `${idI}|${idJ}` : `${idJ}|${idI}`];
	if (!c) return [a, b];
	if (close(c.a, a) && close(c.b, b)) return [a, ...c.p, b];
	if (close(c.a, b) && close(c.b, a)) return [a, ...[...c.p].reverse(), b];
	return [a, b];
}

function buildSites(): BorderSite[] {
	const pts = ALL_SITES.map((s) => s.at ?? project(s.lon, s.lat));
	const delaunay = Delaunay.from(pts);
	/** East edge clears northern Honshu; the old 795 cut Kanto and Mutsu off the map. */
	const voronoi = delaunay.voronoi([-200, -200, 1100, 1100]);
	const reach = ALL_SITES.map((s) => s.r ?? DEFAULT_REACH);
	const fmt = ([x, y]: Pt) => `${x.toFixed(1)},${y.toFixed(1)}`;
	/** The sites whose reach can still shape the frontier around each site. */
	const shaping = pts.map((p, i) =>
		pts.flatMap((q, j) => (Math.hypot(p[0] - q[0], p[1] - q[1]) < reach[i] + reach[j] + FRONTIER_BLEND * 8 ? [j] : []))
	);
	return ALL_SITES.map((s, i) => {
		const ring = (voronoi.cellPolygon(i) as Pt[]).slice(0, -1);
		const neighbours = [...delaunay.neighbors(i)];
		const across = ring.map((a, k) => acrossEdge(i, a, ring[(k + 1) % ring.length], pts, neighbours));
		const side = (e: number) => {
			const a = ring[e];
			const b = ring[(e + 1) % ring.length];
			return across[e] >= 0 ? sidePath(s.id, ALL_SITES[across[e]].id, a, b) : [a, b];
		};
		const cell = cutCell(pts[i], ring, reach[i], (p) => landField(p, pts, reach, shaping[i]), side);
		const d = cell.length ? `M${cell.map((c) => fmt(c.p)).join('L')}Z` : '';
		const near = neighbours.filter(
			(j) => Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < reach[i] + reach[j]
		);
		const edges = cellEdges(cell, across, fmt);
		return { id: s.id, name: s.name, x: pts[i][0], y: pts[i][1], groups: s.groups, league: s.league, h: s.h, r: reach[i], d, near, edges };
	});
}

export const BORDER_SITES: BorderSite[] = buildSites();

export interface Holding {
	polity: PolityId | null;
	disputed: boolean;
}

export function holderAt(site: BorderSite, year: number): Holding {
	const row = site.h.findLast(([from]) => from <= year);
	return { polity: row?.[1] ?? null, disputed: row?.[2] === '?' };
}

/**
 * Who held the ground at a sheet point (project units, not fish-eyed) in `year`: the nearest site's
 * holder, if the point lies within that site's reach; null on open ground no site claims.
 */
export function holderOfPoint(x: number, y: number, year: number): PolityId | null {
	let best = -1;
	let bd = Infinity;
	for (let i = 0; i < BORDER_SITES.length; i++) {
		const s = BORDER_SITES[i];
		const d = (s.x - x) ** 2 + (s.y - y) ** 2;
		if (d < bd) (bd = d), (best = i);
	}
	if (best < 0 || Math.sqrt(bd) > BORDER_SITES[best].r) return null;
	return holderAt(BORDER_SITES[best], year).polity;
}

export interface HojokMark {
	id: string;
	x: number;
	y: number;
	ko: string;
	en: string;
	/** Surname in hanja. Empty for a place-name holding. May be more than one character (皇甫). */
	hanja: string;
	/** A short recorded nickname. Empty when the annals do not give one. */
	epi: string;
	epiKo: string;
	color: string;
	sites: string[];
}

/** A square name for every castle lord still holding his own town. One name per lord, on the middle of his land. */
export function hojokMarks(year: number): HojokMark[] {
	const out: HojokMark[] = [];
	for (const s of BORDER_SITES) {
		const hold = holderAt(s, year);
		if (!hold.polity || !LORD_POLITY.has(hold.polity)) continue;
		if (hold.polity !== 'local') {
			const p = POLITIES[hold.polity];
			const epi = LORD_EPI[hold.polity];
			out.push({
				id: s.id,
				x: s.x,
				y: s.y,
				ko: p.korean,
				en: p.label,
				hanja: LORD_HANJA[hold.polity] ?? '',
				epi: epi?.en ?? '',
				epiKo: epi?.ko ?? '',
				color: p.color,
				sites: [s.id]
			});
			continue;
		}
		const named = HOJOK[s.id];
		if (!named) continue;
		out.push({
			id: s.id,
			x: s.x,
			y: s.y,
			ko: named.ko,
			en: named.en,
			hanja: named.hanja ?? '',
			epi: named.epi ?? '',
			epiKo: named.epiKo ?? '',
			color: named.color,
			sites: [s.id]
		});
	}
	const byName = new Map<string, HojokMark[]>();
	for (const mark of out) {
		const list = byName.get(mark.ko) ?? [];
		list.push(mark);
		byName.set(mark.ko, list);
	}
	const picked: HojokMark[] = [];
	for (const list of byName.values()) {
		const sites = list.map((m) => BORDER_SITES.find((s) => s.id === m.id)!);
		const at = lordCenter(sites);
		const best = list.reduce((a, b) => (Math.hypot(a.x - at.x, a.y - at.y) <= Math.hypot(b.x - at.x, b.y - at.y) ? a : b));
		picked.push({ ...best, x: at.x, y: at.y, sites: list.map((m) => m.id) });
	}
	return picked;
}

/** Pixel box for a castle-lord label, so seating and collision use the same size. */
export function hojokBox(name: string, hanja: string, ko: boolean, epithet = ''): { w: number; h: number } {
	const text = ko ? name.length * 13 : name.length * 6.8;
	const epi = epithet ? (ko ? epithet.length * 11 : epithet.length * 5.4) : 0;
	const card = Math.max(52, text, epi) + 16;
	const badge = !hanja ? 0 : hanja.length > 1 ? hanja.length * 16 + 14 : 28;
	const h = (hanja ? 30 : 0) + 18 + (epithet ? 12 : 0);
	return { w: Math.max(card, badge), h };
}

const siteRings = new Map<string, Pt[]>();

function ringOf(id: string): Pt[] {
	let ring = siteRings.get(id);
	if (!ring) {
		const d = BORDER_SITES.find((s) => s.id === id)?.d ?? '';
		const nums = d.match(/-?\d+(?:\.\d+)?/g) ?? [];
		ring = [];
		for (let i = 0; i + 1 < nums.length; i += 2) ring.push([+nums[i], +nums[i + 1]]);
		siteRings.set(id, ring);
	}
	return ring;
}

function ringCentroid(ring: Pt[]): { x: number; y: number; a: number } | null {
	if (ring.length < 3) return null;
	let acc = 0;
	let cx = 0;
	let cy = 0;
	for (let i = 0; i < ring.length; i++) {
		const [x0, y0] = ring[i];
		const [x1, y1] = ring[(i + 1) % ring.length];
		const cross = x0 * y1 - x1 * y0;
		acc += cross;
		cx += (x0 + x1) * cross;
		cy += (y0 + y1) * cross;
	}
	if (Math.abs(acc) < 1e-4) {
		return {
			x: ring.reduce((s, p) => s + p[0], 0) / ring.length,
			y: ring.reduce((s, p) => s + p[1], 0) / ring.length,
			a: 0
		};
	}
	return { x: cx / (3 * acc), y: cy / (3 * acc), a: Math.abs(acc) / 2 };
}

function inRing(x: number, y: number, ring: Pt[]): boolean {
	let inside = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const [xi, yi] = ring[i];
		const [xj, yj] = ring[j];
		if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
	}
	return inside;
}

function holdsLand(x: number, y: number, sites: string[]): boolean {
	return sites.some((id) => inRing(x, y, ringOf(id)));
}

/** Area centre of the lord's cells. Falls back to the largest cell, then to the town, so the point stays on his land. */
function lordCenter(sites: BorderSite[]): { x: number; y: number } {
	let area = 0;
	let x = 0;
	let y = 0;
	let best: { x: number; y: number; a: number } | null = null;
	const ids = sites.map((s) => s.id);
	for (const s of sites) {
		const c = ringCentroid(ringOf(s.id));
		if (!c) continue;
		area += c.a;
		x += c.x * c.a;
		y += c.y * c.a;
		if (!best || c.a > best.a) best = c;
	}
	const cx = area > 0 ? x / area : sites.reduce((s, p) => s + p.x, 0) / sites.length;
	const cy = area > 0 ? y / area : sites.reduce((s, p) => s + p.y, 0) / sites.length;
	if (holdsLand(cx, cy, ids)) return { x: cx, y: cy };
	if (best && holdsLand(best.x, best.y, ids)) return { x: best.x, y: best.y };
	return { x: sites[0].x, y: sites[0].y };
}

/**
 * Slide labels apart in screen space until their boxes clear, without letting an
 * anchor leave its own land. `project` maps a flat sheet point to pixels.
 */
export function seatHojok(
	marks: HojokMark[],
	project: (x: number, y: number) => [number, number],
	box: (mark: HojokMark) => { w: number; h: number }
): { x: number; y: number }[] {
	const pos = marks.map((m) => ({ x: m.x, y: m.y }));
	if (marks.length < 2) return pos;
	const sheetDelta = (x: number, y: number, dsx: number, dsy: number): [number, number] => {
		const [sx, sy] = project(x, y);
		const [sx1, sy1] = project(x + 1, y);
		const [sx2, sy2] = project(x, y + 1);
		const a = sx1 - sx;
		const b = sx2 - sx;
		const c = sy1 - sy;
		const d = sy2 - sy;
		const det = a * d - b * c;
		if (!Number.isFinite(det) || Math.abs(det) < 1e-4) return [0, 0];
		return [(d * dsx - b * dsy) / det, (-c * dsx + a * dsy) / det];
	};
	const nudge = (i: number, dsx: number, dsy: number) => {
		let scale = 1;
		for (let k = 0; k < 5; k++) {
			const [dx, dy] = sheetDelta(pos[i].x, pos[i].y, dsx * scale, dsy * scale);
			const nx = pos[i].x + dx;
			const ny = pos[i].y + dy;
			if (holdsLand(nx, ny, marks[i].sites)) {
				pos[i] = { x: nx, y: ny };
				return;
			}
			scale *= 0.5;
		}
	};
	for (let n = 0; n < 28; n++) {
		let hit = false;
		for (let i = 0; i < marks.length; i++) {
			for (let j = i + 1; j < marks.length; j++) {
				const [ax, ay] = project(pos[i].x, pos[i].y);
				const [bx, by] = project(pos[j].x, pos[j].y);
				if (![ax, ay, bx, by].every(Number.isFinite)) continue;
				const ai = box(marks[i]);
				const bj = box(marks[j]);
				const gapX = (ai.w + bj.w) / 2 + 6 - Math.abs(ax - bx);
				const gapY = (ai.h + bj.h) / 2 + 4 - Math.abs(ay - by);
				if (gapX <= 0 || gapY <= 0) continue;
				hit = true;
				const alongX = gapX < gapY;
				const push = (alongX ? gapX : gapY) / 2 + 0.5;
				const sx = alongX ? Math.sign(ax - bx) || 1 : 0;
				const sy = alongX ? 0 : Math.sign(ay - by) || -1;
				nudge(i, sx * push, sy * push);
				nudge(j, -sx * push, -sy * push);
			}
		}
		if (!hit) break;
	}
	return pos;
}

/**
 * The 891 castle lords, one name to a town, from the warlord map and the
 * annals. A town keeps the name only while it is still a lord. Once a kingdom
 * takes it, the kingdom's label replaces the square.
 * Colours are the lord's own, so neighbours do not wash into one tan.
 */
const HOJOK: Record<string, { ko: string; en: string; color: string; hanja?: string; epi?: string; epiKo?: string }> = DATA?.lords ?? {};

const LORD_POLITY = new Set<PolityId>(DATA?.lordPolities ?? []);

/** Surname hanja for a lord who is his own polity. Myeongju is a coast, not a clan. */
const LORD_HANJA: Partial<Record<PolityId, string>> = DATA?.lordHanja ?? {};

/** Recorded nicknames for those same lords. */
const LORD_EPI: Partial<Record<PolityId, { en: string; ko: string }>> = DATA?.lordEpithets ?? {};

/** The colour a site's land paints: its holder's, its Gaya statelet's, or its Han commandery's. */
export function siteColor(
	site: BorderSite,
	hold: Holding,
	year: number,
	detail = true,
	mode: MapColorMode = 'near'
): string {
	if (!hold.polity) return 'transparent';
	if (!detail) return mapColor(hold.polity, mode);
	if (hold.polity === 'gaya' && site.league) return GAYA_LEAGUES[site.league].color;
	if (hold.polity === 'local') {
		const named = HOJOK[site.id];
		if (named) return named.color;
		let n = 0;
		for (let i = 0; i < site.id.length; i++) n = (n + site.id.charCodeAt(i) * (i + 1)) % PEER_LADDER.length;
		return peerShade(POLITIES.local.color, n);
	}
	if (hold.polity === 'china') {
		const cmd = commanderyOf(site, year);
		if (cmd && COMMANDERIES[cmd]) return COMMANDERIES[cmd].color;
		return mapColor('china', mode);
	}
	return mapColor(hold.polity, mode);
}

/**
 * Years a holding actually changes. The timeline scrubs every frame, but the
 * wash only needs a new paint when one of these is crossed.
 */
const CHANGE_YEARS = [
	...new Set([
		...SITE_DEFS.flatMap((s) => s.h.map(([from]) => from)),
		...SITE_DEFS.flatMap((s) => (s.groups ?? []).map(([from]) => from)),
		404,
		/* the Chinese frontier changes dynasty, so its name must settle on that year (the bar runs on past 943, where no border moves) */
		...CHINA_ERAS.map(([from]) => from)
	])
].sort(
	(a, b) => a - b
);

/** The latest holding-change year at or before `year`. */
export function settledYear(year: number): number {
	let lo = 0;
	let hi = CHANGE_YEARS.length - 1;
	let ans = CHANGE_YEARS[0];
	while (lo <= hi) {
		const mid = (lo + hi) >> 1;
		if (CHANGE_YEARS[mid] <= year) {
			ans = CHANGE_YEARS[mid];
			lo = mid + 1;
		} else hi = mid - 1;
	}
	return ans;
}

const holdingsCache = new Map<number, Holding[]>();

/** Who holds each site, cached by the settled year so a scrub does not rebuild it. */
export function holdingsAt(year: number): Holding[] {
	const settled = settledYear(year);
	let hit = holdingsCache.get(settled);
	if (!hit) {
		hit = BORDER_SITES.map((s) => holderAt(s, settled));
		holdingsCache.set(settled, hit);
	}
	return hit;
}

/** Leagues of statelets rather than one crown: their members keep a seam between them. */
const CONFEDERACIES = new Set<PolityId>(DATA?.confederacies ?? []);

export interface BorderLines {
	/** where the holder changes: every realm's outline, one path per colour, tinted like the realm */
	borders: { color: string; d: string; heavy?: boolean; thick?: boolean }[];
	/** between members of one confederacy (Gaya statelets, the Samhan leagues) */
	seams: string;
	/** a hairline wherever two territories meet, including castle lords who share a polity */
	cuts: string;
}

/** Who the label names: one key per castle lord, one key per kingdom. */
function lordKey(site: BorderSite, hold: Holding): string | null {
	if (!hold.polity) return null;
	if (hold.polity === 'local') {
		const named = HOJOK[site.id];
		return named ? named.ko : `local:${site.id}`;
	}
	return hold.polity;
}

const linesCache = new Map<string, BorderLines>();

/**
 * Realm outlines and league seams for `year`. Every realm draws its own outline in its
 * own colour, so a shared border shows both neighbours' tints side by side; a Han
 * commandery counts as a realm of its own. With `detail` off, each kingdom is one colour
 * and the statelet seams go away. On the Samhan frame (`near`), China and Wa get a
 * thicker outline so the dimmed foreign wash still reads as a border.
 */
export function borderLinesAt(year: number, detail = true, mode: MapColorMode = 'near'): BorderLines {
	const settled = settledYear(year);
	const key = `cut|${settled}:${detail ? 1 : 0}:${mode}`;
	const cached = linesCache.get(key);
	if (cached) return cached;
	const holdings = holdingsAt(settled);
	const realm = (i: number) => {
		const p = holdings[i].polity;
		if (!p) return null;
		if (!detail) return p;
		return p === 'china' ? `china:${commanderyAt(BORDER_SITES[i], settled) ?? ''}` : p;
	};
	const byColor = new Map<string, { color: string; heavy: boolean; thick: boolean; segs: string[] }>();
	const seams: string[] = [];
	const cuts: string[] = [];
	BORDER_SITES.forEach((site, i) => {
		const own = realm(i);
		if (!own) return;
		const polity = holdings[i].polity!;
		const cmd = detail && polity === 'china' ? commanderyOf(site, settled) : null;
		const color = siteColor(site, holdings[i], settled, detail, mode);
		const outline = cmd ? shadeColor(color, -0.48) : detail && site.league && polity === 'gaya' ? mapColor('gaya', mode) : color;
		const thick = mode === 'near' && FOREIGN.has(polity) && !cmd;
		const mine = lordKey(site, holdings[i]);
		for (const { seg, across } of site.edges) {
			const other = across < 0 ? null : realm(across);
			/** The reach-cap of ordinary Chinese ground is a circle on the wash, not a frontier. */
			if (!cmd && polity === 'china' && across < 0) continue;
			if (other !== own) {
				const key = `${cmd ? 1 : 0}:${thick ? 1 : 0}:${outline}`;
				const row = byColor.get(key) ?? { color: outline, heavy: !!cmd, thick, segs: [] };
				row.segs.push(seg);
				byColor.set(key, row);
			} else if (detail && i < across && CONFEDERACIES.has(polity)) {
				const sameLeague = polity === 'gaya' && site.league === BORDER_SITES[across].league;
				if (!sameLeague) seams.push(seg);
			}
			if (across > i && mine) {
				const theirs = lordKey(BORDER_SITES[across], holdings[across]);
				if (theirs && theirs !== mine) cuts.push(seg);
			}
		}
	});
	const hit: BorderLines = {
		borders: [...byColor.values()].map((b) => ({
			color: b.color,
			d: b.segs.join(''),
			heavy: b.heavy || undefined,
			thick: b.thick || undefined
		})),
		seams: seams.join(''),
		cuts: cuts.join('')
	};
	linesCache.set(key, hit);
	return hit;
}

/** One run of frontier between two kingdoms: sheet points, and each side's colour. `a` is the side of the run's left hand. */
export interface BorderWall {
	pts: Pt[];
	/** Colour of the kingdom on the left of the run, walking from its first point to its last. */
	left: string;
	right: string;
	key: string;
	/** The two realms (or a realm and a steppe people) the run divides. */
	pair: [string, string];
}

/**
 * Where a frontier wall is down: an open pass an enemy forced, shown by the wall simply missing there
 * (Heewon, 2026-12-09: no "broken" signs, just the gap). Each is a circle on the ground, in force for
 * its years, on the frontier between `pair`.
 */
export interface WallGap {
	id: string;
	pair: [string, string];
	at: [number, number];
	/** Reach of the gap, in km. */
	km: number;
	from: number;
	to: number;
	sure: 'record' | 'approx' | 'invention';
	note: string;
}

export const WALL_GAPS: WallGap[] = DATA?.wallGaps ?? [];
/** The wall gaps in force in `year`, on the sheet: centre and radius in sheet units. */
export function wallGapsAt(year: number): { pair: [string, string]; x: number; y: number; r: number }[] {
	const [, a] = project(127.5, 36);
	const [, b] = project(127.5, 37);
	const km = Math.abs(a - b) / 111;
	return WALL_GAPS.filter((g) => year >= g.from && year <= g.to).map((g) => {
		const [x, y] = project(g.at[0], g.at[1]);
		return { pair: g.pair, x, y, r: g.km * km };
	});
}

const wallsCache = new Map<number, BorderWall[]>();

/**
 * Where one kingdom meets another on land, as runs of points with each side's colour, for the glass
 * walls the 3D map stands on its frontiers. Kingdom against kingdom, and a kingdom against a northern
 * people's ground (TRIBE_LANDS): no seams inside a league or between castle lords, no coast, and China
 * against China is one wash, not a wall.
 */
const WALLED_TRIBES = new Set<string>(DATA?.walledTribes ?? []);

export function borderWallsAt(year: number): BorderWall[] {
	const settled = settledYear(year);
	const hit = wallsCache.get(settled);
	if (hit) return hit;
	const holdings = holdingsAt(settled);
	const lands = tribeLandsAt(settled);
	const g = cellGrid();
	const { nx, ny, x0, y0 } = g;
	/* who holds each grid point this year: a kingdom, or a walled steppe people's ground, or no one */
	const owner: (string | null)[] = new Array(nx * ny).fill(null);
	const tribeAt = (k: number) => {
		const x = x0 + (k % nx) * WALL_GRID;
		const y = y0 + Math.floor(k / nx) * WALL_GRID;
		return lands.find((t) => WALLED_TRIBES.has(t.id) && insideRing(t.pts, x, y))?.id ?? null;
	};
	for (let k = 0; k < owner.length; k++) {
		const i = g.cell[k];
		if (i < 0) continue;
		const p = holdings[i].polity;
		if (p && p !== 'local') owner[k] = p;
	}
	/* a steppe people's ground counts only where it meets a kingdom (the Liao, against Xianbei and Khitan) */
	for (let k = 0; k < owner.length; k++) {
		if (owner[k]) continue;
		const ix = k % nx;
		const near = (ix > 0 && owner[k - 1]) || (ix < nx - 1 && owner[k + 1]) || owner[k - nx] || owner[k + nx];
		if (near && near !== 'china' && !WALLED_TRIBES.has(near)) {
			const t = tribeAt(k);
			if (t) owner[k] = t;
		}
	}
	/* the frontier as edges between grid cells, each facing so the first realm of its pair (by id) is on its left */
	type Seg = { a: number; b: number; key: string; l: string; r: string };
	const segs: Seg[] = [];
	const W = 2 * nx + 2;
	const corner = (cx: number, cy: number) => cy * W + cx;
	const edge = (pa: string, pb: string, ka: number, a: number, b: number) => {
		if (pa === pb) return;
		if (WALLED_TRIBES.has(pa) && WALLED_TRIBES.has(pb)) return;
		const first = pa < pb ? pa : pb;
		const second = first === pa ? pb : pa;
		/* the segment a→b with cell `ka` (pa's) on one hand: on the sheet y runs down, so a positive cross is the right hand */
		const ax = (a % W) / 2, ay = Math.floor(a / W) / 2;
		const bx = (b % W) / 2, by = Math.floor(b / W) / 2;
		const cx = ka % nx + 0.5, cy = Math.floor(ka / nx) + 0.5;
		const cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
		const paRight = cross > 0;
		const firstRight = first === pa ? paRight : !paRight;
		segs.push(firstRight ? { a: b, b: a, key: `${first}|${second}`, l: first, r: second } : { a, b, key: `${first}|${second}`, l: first, r: second });
	};
	for (let iy = 0; iy < ny; iy++)
		for (let ix = 0; ix < nx; ix++) {
			const k = iy * nx + ix;
			const p = owner[k];
			if (!p) continue;
			/* corners on a doubled lattice: cell (ix, iy) spans 2ix..2ix+2 */
			if (ix < nx - 1 && owner[k + 1]) edge(p, owner[k + 1]!, k, corner(2 * ix + 2, 2 * iy), corner(2 * ix + 2, 2 * iy + 2));
			if (iy < ny - 1 && owner[k + nx]) edge(p, owner[k + nx]!, k, corner(2 * ix, 2 * iy + 2), corner(2 * ix + 2, 2 * iy + 2));
		}
	/* chain the edges of each frontier end to end */
	const from = new Map<string, Seg[]>();
	const into = new Set<string>();
	for (const sg of segs) {
		const k = `${sg.key}@${sg.a}`;
		from.set(k, [...(from.get(k) ?? []), sg]);
		into.add(`${sg.key}@${sg.b}`);
	}
	const used = new Set<Seg>();
	const out: BorderWall[] = [];
	const walk = (sg: Seg) => {
		const chain = [sg.a, sg.b];
		used.add(sg);
		for (;;) {
			const next = from.get(`${sg.key}@${chain[chain.length - 1]}`)?.find((n) => !used.has(n));
			if (!next) break;
			used.add(next);
			chain.push(next.b);
		}
		if (chain.length < 4) return;
		const pts = chain.map((c) => [x0 + ((c % W) / 2 - 0.5) * WALL_GRID, y0 + (Math.floor(c / W) / 2 - 0.5) * WALL_GRID] as Pt);
		const colour = (p: string) => lands.find((t) => t.id === p)?.color ?? mapColor(p as PolityId, 'near');
		out.push({ pts: smoothRun(pts), left: colour(sg.l), right: colour(sg.r), key: `${sg.key}#${out.length}`, pair: [sg.l, sg.r] });
	};
	/* open runs from their start first, then what is left (closed rings round an enclave) */
	for (const sg of segs) if (!used.has(sg) && !into.has(`${sg.key}@${sg.a}`)) walk(sg);
	for (const sg of segs) if (!used.has(sg)) walk(sg);
	wallsCache.set(settled, out);
	return out;
}

/** The grid the frontiers are traced on, in sheet units: fine enough that a river bend still shows. */
const WALL_GRID = 2;
let gridCache: { nx: number; ny: number; x0: number; y0: number; cell: Int16Array } | null = null;
/**
 * Which site's painted cell covers each grid point (−1: none). The cells are the very shapes the map
 * paints, bent along ridges and rivers, so a wall traced on them stands exactly on the painted frontier.
 * Filled once by scanlines; the sites never move, only who holds them.
 */
function cellGrid() {
	if (gridCache) return gridCache;
	const xs = BORDER_SITES.map((s) => s.x);
	const ys = BORDER_SITES.map((s) => s.y);
	const pad = 90;
	const x0 = Math.floor(Math.min(...xs) - pad);
	const y0 = Math.floor(Math.min(...ys) - pad);
	const nx = Math.ceil((Math.max(...xs) + pad - x0) / WALL_GRID) + 1;
	const ny = Math.ceil((Math.max(...ys) + pad - y0) / WALL_GRID) + 1;
	const cell = new Int16Array(nx * ny).fill(-1);
	BORDER_SITES.forEach((site, i) => {
		if (!site.d) return;
		const ring = site.d
			.replace(/^M|Z$/g, '')
			.split('L')
			.map((t) => t.split(',').map(Number) as Pt);
		let lo = Infinity;
		let hi = -Infinity;
		for (const [, y] of ring) (lo = Math.min(lo, y)), (hi = Math.max(hi, y));
		for (let iy = Math.max(0, Math.ceil((lo - y0) / WALL_GRID)); iy <= Math.min(ny - 1, Math.floor((hi - y0) / WALL_GRID)); iy++) {
			const y = y0 + iy * WALL_GRID;
			const cut: number[] = [];
			for (let k = 0; k < ring.length; k++) {
				const [ax, ay] = ring[k];
				const [bx, by] = ring[(k + 1) % ring.length];
				if (ay <= y !== by <= y) cut.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
			}
			cut.sort((a, b) => a - b);
			for (let k = 0; k + 1 < cut.length; k += 2)
				for (let ix = Math.max(0, Math.ceil((cut[k] - x0) / WALL_GRID)); ix <= Math.min(nx - 1, Math.floor((cut[k + 1] - x0) / WALL_GRID)); ix++) cell[iy * nx + ix] = i;
		}
	});
	gridCache = { nx, ny, x0, y0, cell };
	return gridCache;
}

/**
 * A traced frontier steps from cell to cell; a running mean over a few grid steps, then a pass of corner
 * cutting, lays it along its course as one smooth wall (Heewon, 2026-12-09: continuous). The ends stay put,
 * so a wall still meets the coast or the next realm where it did.
 */
function smoothRun(pts: Pt[]): Pt[] {
	const closed = pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1];
	const n = pts.length;
	const R = 3;
	const avg = pts.map((p, i) => {
		if (!closed && (i < 1 || i > n - 2)) return p;
		let sx = 0;
		let sy = 0;
		let c = 0;
		for (let d = -R; d <= R; d++) {
			let j = i + d;
			if (closed) j = ((j % (n - 1)) + (n - 1)) % (n - 1);
			else j = Math.min(n - 1, Math.max(0, j));
			sx += pts[j][0];
			sy += pts[j][1];
			c++;
		}
		return [sx / c, sy / c] as Pt;
	});
	if (closed) avg[n - 1] = avg[0];
	return roundCorners(avg);
}

/** One pass of Chaikin's corner cutting, keeping the two ends where they are. */
function roundCorners(pts: Pt[]): Pt[] {
	if (pts.length < 3) return pts;
	const out: Pt[] = [pts[0]];
	for (let i = 0; i < pts.length - 1; i++) {
		const [ax, ay] = pts[i];
		const [bx, by] = pts[i + 1];
		if (i > 0) out.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25]);
		if (i < pts.length - 2) out.push([ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
	}
	out.push(pts[pts.length - 1]);
	return out;
}

const siteCache = new Map<string, number>();

/** The site whose land covers sheet point (x, y): its nearest site, if within that site's reach; −1 on open ground. */
function siteAt(x: number, y: number): number {
	const key = `${x},${y}`;
	let hit = siteCache.get(key);
	if (hit === undefined) {
		let best = -1;
		let bd = Infinity;
		BORDER_SITES.forEach((s, i) => {
			const d = Math.hypot(s.x - x, s.y - y);
			if (d < bd) {
				bd = d;
				best = i;
			}
		});
		hit = best >= 0 && bd <= BORDER_SITES[best].r ? best : -1;
		siteCache.set(key, hit);
	}
	return hit;
}

/** Who holds the ground at sheet point (x, y) in `year`; null off every site's land. */
export function placeHolding(x: number, y: number, year: number): Holding | null {
	const i = siteAt(x, y);
	return i < 0 ? null : holdingsAt(year)[i];
}

/** After Liaodong falls the Han commandery names are history. Ungjin and Andong come later. */
const COMMANDERY_END = 404;

/**
 * The commandery a site belongs to in `year`, if China holds it.
 * The four Han commanderies (and Daifang) come from each site's `groups`.
 * Ungjin (660–671) and Andong (668–755) are the Tang seats: a site that
 * *becomes* Chinese in those years, not land China already held.
 */
export function commanderyOf(site: BorderSite, year: number): string | null {
	const named = site.groups?.findLast(([from]) => from <= year)?.[1] ?? null;
	if (named && year < COMMANDERY_END && COMMANDERIES[named] && named !== 'Ungjin' && named !== 'Andong') return named;
	const row = site.h.findLast(([from]) => from <= year);
	if (row?.[1] !== 'china') return null;
	if (row[0] >= 660 && row[0] < 668 && year < 672) return 'Ungjin';
	if (row[0] >= 668 && row[0] < 756 && year < 756) return 'Andong';
	return null;
}

/** @deprecated use commanderyOf */
function commanderyAt(site: BorderSite, year: number): string | null {
	return commanderyOf(site, year);
}

export interface BorderRealm {
	key: string;
	polity: PolityId;
	/** paint colour of the label (the commandery's own shade inside the Han frontier) */
	color: string;
	label: string;
	korean: string;
	/** the realm's name in the characters of the records (唐, 倭): only China's dynasty and Japan carry one */
	han?: string;
	x: number;
	y: number;
	size: number;
	/** a commandery inside the Chinese frontier, or a small outlier: drawn smaller */
	minor: boolean;
	/** one of the Gaya statelets, named under the league's own name */
	statelet?: boolean;
	/** a lesser Gaya statelet, not one of the Samguk Yusa's six: named small */
	lesser?: boolean;
}

/** Taksun (Changwon) and Golden Gaya (Gimhae) sit a day's walk apart: their names step aside. */
const STATELET_NUDGE: Partial<Record<GayaLeague, Pt>> = DATA?.stateletNudge ?? {};

/** A run this small only gets a label when it is the polity's only ground. */
const MINOR_RUN = 3;

/**
 * Where a Chinese dynasty's name stands: on the Shandong peninsula, level with Wa's name across the sea
 * (Heewon, 2026-12-10: "add the tang to the shandong peninsula area so it is roughly on the same level
 * as wa"). Not on the frontier run's middle, which sits over Manchuria and Goguryeo.
 */
const [CHINA_SEAT_X, CHINA_SEAT_Y] = project(121.2, 36.7);

const centre = (sites: number[]) => ({
	x: sites.reduce((s, i) => s + BORDER_SITES[i].x, 0) / sites.length,
	y: sites.reduce((s, i) => s + BORDER_SITES[i].y, 0) / sites.length
});

/**
 * Each connected run of same-holder sites is one realm, labelled at its centre.
 * A polity's small detached runs (an island, a lone fort) stay unlabelled, and
 * commanderies inside the Han frontier get their own small names.
 */
export function realmsAt(year: number, holdings: Holding[], detail = true): BorderRealm[] {
	const runs: { polity: PolityId; sites: number[] }[] = [];
	const seen = new Set<number>();
	BORDER_SITES.forEach((_, start) => {
		const polity = holdings[start].polity;
		if (!polity || seen.has(start)) return;
		const run: number[] = [];
		const queue = [start];
		seen.add(start);
		while (queue.length) {
			const i = queue.pop()!;
			run.push(i);
			for (const j of BORDER_SITES[i].near) {
				if (!seen.has(j) && holdings[j].polity === polity) {
					seen.add(j);
					queue.push(j);
				}
			}
		}
		runs.push({ polity, sites: run });
	});

	const largest = new Map<PolityId, number>();
	for (const r of runs) largest.set(r.polity, Math.max(largest.get(r.polity) ?? 0, r.sites.length));

	const realms: BorderRealm[] = [];
	const named = new Set<PolityId>();
	for (const { polity, sites } of runs) {
		const isLargest = sites.length === largest.get(polity) && !named.has(polity);
		if (sites.length < MINOR_RUN && !isLargest) continue;
		/** One name for the kingship. The island tribes keep their epithet pills. */
		if ((polity === 'wa' || polity === 'emishi' || polity === 'kumaso' || polity === 'hayato') && !isLargest) continue;
		if (polity === 'emishi' || polity === 'kumaso' || polity === 'hayato') continue;
		/** Castle lords wear a square name each. One "local lords" title would hide them. */
		if (LORD_POLITY.has(polity)) continue;
		named.add(polity);
		const name = polityName(polity, year);
		/** A commandery already has its own name. The country label sits on the ground that is not one. */
		const plain = sites.filter((i) => holdings[i].polity !== 'china' || !commanderyOf(BORDER_SITES[i], year));
		if (!plain.length) continue;
		/**
		 * When a commandery shares the run, put the country name on the western
		 * ground it still holds, and keep that name on the sheet.
		 */
		const onSheet = (i: number) => {
			const s = BORDER_SITES[i];
			return s.x >= MAP_TERRAIN.x && s.x <= MAP_TERRAIN.x + MAP_TERRAIN.w && s.y >= MAP_TERRAIN.y && s.y <= MAP_TERRAIN.y + MAP_TERRAIN.h;
		};
		const pool = plain.filter(onSheet);
		const pick = pool.length ? pool : plain;
		const kinai = polity === 'wa' ? plain.find((i) => BORDER_SITES[i].id === 'yamato_kinai') : undefined;
		const anchor = kinai != null
			? [kinai]
			: plain.length < sites.length
				? [pick.reduce((a, b) => (BORDER_SITES[a].x <= BORDER_SITES[b].x ? a : b))]
				: plain;
		realms.push({
			key: `${polity}:${BORDER_SITES[anchor[0]].id}`,
			polity,
			color: mapColor(polity),
			...name,
			...(polity === 'china' ? { x: CHINA_SEAT_X, y: CHINA_SEAT_Y } : centre(anchor)),
			size: plain.length,
			minor: plain.length < MINOR_RUN
		});
	}

	if (!detail) return realms;

	/* Commanderies are named wherever they sit, even cut off from the frontier (Xuantu in Okjeo). */
	const commanderies = new Map<string, number[]>();
	BORDER_SITES.forEach((site, i) => {
		const name = holdings[i].polity === 'china' ? commanderyAt(site, year) : null;
		if (name) commanderies.set(name, [...(commanderies.get(name) ?? []), i]);
	});
	for (const [name, members] of commanderies) {
		realms.push({
			key: `china:${name}`,
			polity: 'china',
			color: COMMANDERIES[name]?.color ?? mapColor('china'),
			label: name,
			korean: COMMANDERIES[name]?.korean ?? name,
			...centre(members),
			size: members.length,
			minor: true
		});
	}
	/* Gaya was a league, not a crown: each statelet still standing wears its own small name. */
	const statelets = new Map<GayaLeague, number[]>();
	BORDER_SITES.forEach((site, i) => {
		if (holdings[i].polity === 'gaya' && site.league) statelets.set(site.league, [...(statelets.get(site.league) ?? []), i]);
	});
	if (statelets.size > 1) {
		/* the league's one big name would sit on top of its members' */
		const league = realms.findIndex((r) => r.polity === 'gaya');
		if (league >= 0) realms.splice(league, 1);
		for (const [league, members] of statelets) {
			const g = GAYA_LEAGUES[league];
			const c = centre(members);
			const [dx, dy] = STATELET_NUDGE[league] ?? [0, 0];
			realms.push({ key: `gaya:${league}`, polity: 'gaya', color: g.color, label: g.label, korean: g.korean, x: c.x + dx, y: c.y + dy, size: members.length, minor: true, statelet: true, lesser: !g.six });
		}
	}
	return realms;
}
