/**
 * The peoples who held no line: the Khitan's eight tribes on the Shira Muren and the Laoha, the Malgal's
 * seven along the rivers of the north, the Emishi, Kumaso and Hayato beyond Yamato, Taiwan's island peoples, and the Turkic khaganates of the
 * Mongolian steppe. A kingdom stands still on the map; these move. Each group drifts year by year
 * around its home ground and, for the herders, between summer pastures to the north and winter camps
 * in the river valleys, so the timeline shows them wandering while the kingdoms' borders hold.
 *
 * What is real (marked per group in `sure`):
 *   - RECORD: the tribes' names and their order. The Khitan's eight ancient tribes are the Wei Shu's
 *     (悉萬丹 … 吐六于); the eight of the Dahe league are the New Book of Tang's, which also names the
 *     prefectures Tang made of them in 648 (羽陵州, 日連州, 萬丹州 …, reusing the old tribes' names, so
 *     each Dahe tribe sits on an old tribe's ground); the Yaonian eight are the Liao Shi's. The Malgal's
 *     seven and where each lay from the next (Baekdol north of Songmal, Angeogol northeast of Baekdol,
 *     Heuksu northwest of Angeogol, Baeksan southeast of Songmal …) are the Sui Shu's. Taiwan's peoples
 *     are named for their archaeological cultures (Shihsanhang, Fanzaiyuan, Niaosung, Jingpu).
 *     Xueyantuo ruled the Mongolian steppe 629–646, and Tang set the Eastern Turks under Ashina Simo north
 *     of the Yellow River 639–644 (Old Book of Tang).
 *   - APPROX: where each tribe camped. No source puts a Khitan tribe on a river; the spots are spread
 *     over the Khitan's known ground in the sources' order.
 *   - INVENTION: the drift itself, its reach and its rhythm.
 */
import { project } from '$lib/borders';
import type { Season } from '$lib/worldRelief';
import DATA from '$world/map/steppe';

export type SteppeSure = 'record' | 'approx' | 'invention';

export interface SteppeName {
	en: string;
	ko: string;
	han: string;
	from: number;
	to: number;
}

export interface SteppeGroup {
	id: string;
	lon: number;
	lat: number;
	/** The camp's reach, in km. */
	km: number;
	/** Lighter (+) or darker (−) than the people's colour, so neighbours part as Gaya's leagues do. */
	shade: number;
	from: number;
	to: number;
	/** The group's name through the ages (the Khitan's eight changed names twice). */
	names: SteppeName[];
	sure: SteppeSure;
	note?: string;
}

export interface SteppePeople {
	id: string;
	en: string;
	ko: string;
	color: string;
	/** How far it wanders, 0 (settled) to ~1.5 (the khagan's camp). */
	mobile: number;
	/** Herders who move to summer pastures in the north and winter in the valleys. */
	herders: boolean;
	groups?: SteppeGroup[];
	/** One people under one khagan: a single land, not spots. */
	ring?: [number, number][];
	from: number;
	to: number;
	sure: SteppeSure;
	note?: string;
}

const n = (en: string, ko: string, han: string, from: number, to: number): SteppeName => ({ en, ko, han, from, to });
const KHITAN_WEI = 388;
const KHITAN_DAHE = 600;
const KHITAN_YAONIAN = 730;
const KHITAN_END = 916;
/** One Khitan tribe's ground and its three names: the Wei Shu's, the Dahe league's, the Yaonian's. */
const khitan = (id: string, lon: number, lat: number, shade: number, wei: [string, string, string], dahe: [string, string, string], yaonian: [string, string, string], note?: string): SteppeGroup => ({
	id,
	lon,
	lat,
	km: 70,
	shade,
	from: KHITAN_WEI,
	to: KHITAN_END,
	names: [n(...wei, KHITAN_WEI, KHITAN_DAHE - 1), n(...dahe, KHITAN_DAHE, KHITAN_YAONIAN - 1), n(...yaonian, KHITAN_YAONIAN, KHITAN_END)],
	sure: 'approx',
	note
});
const malgal = (id: string, en: string, ko: string, han: string, lon: number, lat: number, km: number, shade: number, from: number, to: number, note: string): SteppeGroup => ({
	id,
	lon,
	lat,
	km,
	shade,
	from,
	to,
	names: [n(en, ko, han, from, to)],
	sure: 'approx',
	note
});

export const STEPPE: SteppePeople[] = DATA?.peoples ?? [];

/** The Göktürks' own colour, for the khaganates the cosmos data draws (552–630, 682–744): the turquoise of the Kök Türk, the sky Turks. */
export const TURK_TURQUOISE = '#279a90';

const SEASON_LAT: Record<Season, number> = { spring: 0.12, summer: 0.32, autumn: 0.04, frost: -0.12, winter: -0.28 };

/**
 * How far a group has wandered from its home ground in `year` and `season`, in degrees: slow swings over
 * a generation, a jitter from year to year, and for herders the walk north to summer grass and back.
 */
export function drift(seed: string, mobile: number, herders: boolean, year: number, season: Season = 'summer'): [number, number] {
	if (!mobile) return [0, 0];
	let s = 0;
	for (let i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) % 997;
	const p = s / 997;
	const dl = 0.5 * Math.sin(year / 23 + p * 11) + 0.3 * Math.sin(year / 61 + p * 23) + 0.16 * Math.sin(year * 1.1 + p * 7);
	const dp = 0.3 * Math.cos(year / 19 + p * 13) + 0.2 * Math.sin(year / 47 + p * 5) + 0.1 * Math.cos(year * 0.9 + p * 17);
	return [dl * mobile * 1.35, dp * mobile * 1.35 + (herders ? SEASON_LAT[season] * mobile : 0)];
}

const KM = (() => {
	const [, a] = project(127.5, 36);
	const [, b] = project(127.5, 37);
	return Math.abs(a - b) / 111;
})();

/** A colour lightened (+) or darkened (−). */
export function shadeHex(hex: string, k: number): string {
	const v = parseInt(hex.slice(1), 16);
	const ch = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((c) => Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k)));
	return `#${ch.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

const pathOf = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}Z`;

export interface SteppeSpot {
	people: string;
	id: string;
	name: SteppeName;
	color: string;
	/** Centre in sheet units (not fish-eyed), and the camp's reach. */
	x: number;
	y: number;
	r: number;
	/** The camp's ground as an SVG path (a soft-edged oval once blurred). */
	d: string;
	sure: SteppeSure;
	note?: string;
	/** The people's wandering, 0 (settled) up. */
	mobile: number;
	/** The ground the camp walks over (its oval half again as wide), for when the camps walk. */
	ground: string;
}

export interface SteppeLand {
	people: string;
	en: string;
	ko: string;
	color: string;
	d: string;
	x: number;
	y: number;
}

/** The scattered peoples' camps standing in `year`, each where its drift has taken it. */
export function steppeSpotsAt(year: number, season: Season = 'summer'): SteppeSpot[] {
	const out: SteppeSpot[] = [];
	for (const p of STEPPE) {
		if (!p.groups || year < p.from || year > p.to) continue;
		for (const g of p.groups) {
			if (year < g.from || year > g.to) continue;
			const name = g.names.find((m) => year >= m.from && year <= m.to) ?? g.names[g.names.length - 1];
			const [dl, dp] = drift(g.id, p.mobile, p.herders, year, season);
			const [x, y] = project(g.lon + dl, g.lat + dp);
			const r = g.km * KM;
			/* a little wider than tall, along the valleys, and turned by the drift so no two camps match */
			const turn = dl * 0.6;
			const oval = (k: number) => {
				const pts: [number, number][] = [];
				for (let i = 0; i < 28; i++) {
					const t = (i / 28) * Math.PI * 2;
					const ex = Math.cos(t) * r * 1.2 * k;
					const ey = Math.sin(t) * r * 0.85 * k;
					pts.push([x + ex * Math.cos(turn) - ey * Math.sin(turn), y + ex * Math.sin(turn) + ey * Math.cos(turn)]);
				}
				return pts;
			};
			const pts = oval(1);
			out.push({ people: p.id, id: g.id, name, color: shadeHex(p.color, g.shade), x, y, r, d: pathOf(pts), sure: g.sure, note: g.note, mobile: p.mobile, ground: pathOf(oval(1.5)) });
		}
	}
	return out;
}

/** The united peoples' lands standing in `year` (one khagan, one land), moved by the khagan's camp. */
export function steppeLandsAt(year: number, season: Season = 'summer'): SteppeLand[] {
	const out: SteppeLand[] = [];
	for (const p of STEPPE) {
		if (!p.ring || year < p.from || year > p.to) continue;
		const [dl, dp] = drift(p.id, p.mobile, p.herders, year, season);
		/* rounded twice (Chaikin), so a khaganate's edge is a sweep of grass, not a surveyor's line */
		let ring = p.ring.map(([lon, lat]) => [lon + dl, lat + dp] as [number, number]);
		for (let k = 0; k < 2; k++) {
			ring = ring.flatMap((a, i) => {
				const b = ring[(i + 1) % ring.length];
				return [
					[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25],
					[a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]
				] as [number, number][];
			});
		}
		const pts = ring.map(([lon, lat]) => project(lon, lat));
		const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length;
		const cy = pts.reduce((s, q) => s + q[1], 0) / pts.length;
		out.push({ people: p.id, en: p.en, ko: p.ko, color: p.color, d: pathOf(pts), x: cx, y: cy });
	}
	return out;
}

/** The whole people's drift this year, for its broad ground and its name. */
export function peopleDrift(id: string, year: number, season: Season = 'summer'): [number, number] {
	const p = STEPPE.find((q) => q.id === id || (id === 'heishui' && q.id === 'mohe') || (id === 'emishi_watari' && q.id === 'emishi'));
	return p ? drift(p.id, p.mobile * 0.6, p.herders, year, season) : [0, 0];
}

/**
 * A camp that walks: the herds and tents of one tribe, wandering inside its own ground through the
 * year (the map's Motion). Sheet units, not fish-eyed. `amp` is how far it strays from the ground's
 * middle; the Khitan stray furthest, the Malgal (hunters and farmers on the rivers) less, the khagan's
 * hordes least, for one khagan held them to his pastures. INVENTION: the walk itself.
 */
export interface NomadCamp {
	id: string;
	people: string;
	color: string;
	x: number;
	y: number;
	/** half-length and half-width of the camp, and its turn (radians, sheet frame) */
	rx: number;
	ry: number;
	turn: number;
	amp: number;
	/** a seed in 0–1 for its own path */
	seed: number;
	/** how fast it walks: the Khitan 1, the Malgal less, the khagan's hordes least */
	pace: number;
}

const seedOf = (id: string) => {
	let s = 0;
	for (let i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) % 997;
	return s / 997;
};

/** How far a people's camps stray inside their ground, as a share of the ground's reach. */
/* Heewon, 2026-12-09: every people's camps walk, and further than before */
const STRAY: Record<string, number> = DATA?.stray ?? {};

const PACE: Record<string, number> = DATA?.pace ?? {};

export function nomadCampsAt(year: number, season: Season = 'summer'): NomadCamp[] {
	const out: NomadCamp[] = [];
	for (const s of steppeSpotsAt(year, season)) {
		const stray = STRAY[s.people] ?? 0;
		if (!stray || !s.mobile) continue;
		const [dl] = drift(s.id, s.mobile, true, year, season);
		/* the camp itself a little smaller than its ground, so it has room to walk */
		out.push({ id: s.id, people: s.people, color: s.color, x: s.x, y: s.y, rx: s.r * 0.78, ry: s.r * 0.56, turn: dl * 0.6, amp: s.r * stray, seed: seedOf(s.id), pace: PACE[s.people] ?? 0.5 });
	}
	/* a khaganate's hordes: three camps round the khagan's, in his land's deeper shade */
	for (const p of STEPPE) {
		if (!p.ring || year < p.from || year > p.to) continue;
		const land = steppeLandsAt(year, season).find((l) => l.people === p.id);
		if (!land) continue;
		const ring = p.ring.map(([lon, lat]) => project(lon, lat));
		const span = Math.max(...ring.map((q) => q[0])) - Math.min(...ring.map((q) => q[0]));
		const tall = Math.max(...ring.map((q) => q[1])) - Math.min(...ring.map((q) => q[1]));
		const r = Math.min(span, tall) * 0.2;
		[
			[0, 0, -0.12],
			[-0.24, 0.12, 0.08],
			[0.24, -0.08, -0.05]
		].forEach(([fx, fy, sh], i) => {
			const id = `${p.id}-${i}`;
			out.push({ id, people: p.id, color: shadeHex(p.color, sh - 0.1), x: land.x + fx * span, y: land.y + fy * tall, rx: r, ry: r * 0.7, turn: (i - 1) * 0.4, amp: r * (STRAY[p.id] ?? 0.35), seed: seedOf(id), pace: PACE[p.id] ?? 0.45 });
		});
	}
	return out;
}

/**
 * Where a walking camp stands at time `t` (seconds): two slow swings that never quite repeat, inside
 * `amp` of the middle of its ground. Pure, so the 3D view and anything else agree.
 */
export function campWalk(c: NomadCamp, t: number): [number, number] {
	const a = (0.22 + c.seed * 0.14) * c.pace;
	const b = (0.17 + (1 - c.seed) * 0.12) * c.pace;
	const ph = c.seed * 40;
	const x = Math.sin(t * a + ph) * 0.72 + Math.sin(t * b * 2.3 + ph * 1.7) * 0.28;
	const y = Math.cos(t * b + ph * 0.6) * 0.72 + Math.sin(t * a * 1.9 + ph * 2.3) * 0.28;
	return [x * c.amp, y * c.amp * 0.8];
}
