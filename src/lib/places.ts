/**
 * Places on the Samhan map (three_kingdoms_map.svg, viewBox 0 0 595 842).
 *
 * Names and marker shapes follow the labelled map:
 *   ● fortress/city   ▲ mountain   ◆ river   ■ harbour   ◇ cavern
 * Coordinates are real longitude/latitude projected onto the sheet through the
 * map's three printed capital rings (Pyongyang, Sabi, Gyungju), so the
 * coastline and the markers agree. Identifications follow the
 * conventional ones (Samguk Sagi / namu.wiki): 대야성=합천, 황산벌=논산,
 * 안시성=요녕 해성, 살수=청천강, 백강·기벌포=금강 하구, 매소성=연천.
 *
 * Every place also doubles as a profile (entity: 'place') so the side panel,
 * prose links, and map can open the same record.
 */

import type { LifeEvent, Person } from '$lib/people';
import type { Pt } from '$lib/mapPaths';
import { project } from './borders.ts';
import { MAP_TERRAIN } from './mapTerrain.ts';
import riversNe from './data/rivers-ne.json' with { type: 'json' };
import riversTraced from './data/rivers-traced.json' with { type: 'json' };
import WORLD_PLACES from '$world/map/places';

export type PlaceKind = 'city' | 'building' | 'mountain' | 'river' | 'harbor' | 'cave' | 'realm' | 'room';

export const PLACE_KIND_LABEL: Record<PlaceKind, string> = {
	city: 'City / Fortress',
	building: 'Building',
	mountain: 'Mountain',
	river: 'River',
	harbor: 'Harbour',
	cave: 'Cavern',
	realm: 'Realm',
	room: 'Room'
};

export const PLACE_KIND_LABEL_KO: Record<PlaceKind, string> = {
	city: '도성 · 성',
	building: '건물',
	mountain: '산',
	river: '강',
	harbor: '항구',
	cave: '동굴',
	realm: '세계',
	room: '방'
};

export interface Place {
	id: string;
	name: string;
	korean?: string;
	hanja?: string;
	x: number;
	y: number;
	kind: PlaceKind;
	/** whose land it is — drives the marker colour */
	side: Person['kingdom'];
	/**
	 * Parent city / fortress when `kind !== 'city'`.
	 * Wiki: Place or Room → City → Kingdom. Cities themselves omit this.
	 * Cosmological sites (저승, 하늘나라) leave it unset — no earthly city.
	 * A site inside a realm (Flower Cliff in 서천꽃밭) may point at that realm.
	 * Rooms (`kind: 'room'`) always sit inside a city and stay off the map.
	 */
	cityId?: string;
	/** first year the city stands (negative = BCE); unset = always on the map */
	founded?: number;
	/** last year it stands as a city */
	fell?: number;
	/** a royal capital: drawn with a gold ring and its Hangul name shown */
	capital?: boolean;
	/** one line for the hover explainer / profile tagline */
	blurb: string;
	/** longer profile copy */
	arc?: string;
	/** profile portrait / location art */
	avatar?: string;
	/** more location boards of the same place, after the avatar */
	gallery?: string[];
	title?: string;
	events?: LifeEvent[];
	aliases?: string[];
	/** Lived-in epithets — mirrored onto the place profile’s sobriquets. */
	sobriquets?: string[];
	/**
	 * Manual wiki relevance nudge (see `Person.weight`). Myth rivers and the
	 * ten hells that never speak in the chronicle get a large negative.
	 */
	weight?: number;
	/** sits outside the map frame; not drawn as a permanent marker */
	offMap?: boolean;
	/** First and last year as a nation's seat. */
	capitalYears?: [number, number];
	/** The same, as a second capital. */
	secondCapitalYears?: [number, number];
	/** What the wiki page adds to the record. */
	wiki?: Partial<Person>;
}

/** Whether a place is a nation's seat this year (`capitalYears` on its record). */
export function capitalIn(id: string, year: number): boolean {
	return within(PLACES[id]?.capitalYears, year);
}

/** A second capital kept beside the seat (`secondCapitalYears`). */
export function secondCapitalIn(id: string, year: number): boolean {
	return within(PLACES[id]?.secondCapitalYears, year);
}

const within = (span: [number, number] | undefined, year: number) => !!span && year >= span[0] && year <= span[1];

/**
 * Every place of the world (`map/places`), by id: one record holds the wiki page and the map pin.
 * What the wiki adds to a page that is a place (its groups, a poster) sits under `wiki`.
 */
export const PLACES: Record<string, Place> = Object.fromEntries(((WORLD_PLACES ?? []) as Place[]).map((p) => [p.id, p]));

/** Markers drawn permanently on the map (off-map sites are omitted). */
/** Whether a place stands in `year` (always, for places without dates). */
export const standsIn = (p: Place, year: number) => (p.founded ?? -Infinity) <= year && year <= (p.fell ?? Infinity);

export const MAP_MARKERS = Object.values(PLACES).filter((p) => !p.offMap && p.kind !== 'room');

/** The whole sheet (`/map.svg`). */
export const MAP_VIEWBOX = { w: 595, h: 842 };

/**
 * The land around the sheet (`/map-outer.svg`, Natural Earth in the sheet's own
 * projection, built by scripts/build-outer-land.mjs): Chang'an to Nara, so a
 * wide frame never ends on the sheet's edge.
 */
export const MAP_OUTER = { x: -700, y: -250, w: 1700, h: 1400 };

/** The part of the sheet the map shows: every marker, without the empty steppe and sea. */
export const MAP_VIEW = { x: 45, y: 150, w: 460, h: 620 };

/** A box in sheet units, as % of the `MAP_VIEW` window it is laid out against. */
function boxInView(r: { x: number; y: number; w: number; h: number }) {
	return {
		left: ((r.x - MAP_VIEW.x) / MAP_VIEW.w) * 100,
		top: ((r.y - MAP_VIEW.y) / MAP_VIEW.h) * 100,
		width: (r.w / MAP_VIEW.w) * 100,
		height: (r.h / MAP_VIEW.h) * 100
	};
}

/** The whole sheet's box (in % of the visible window), scaled and shifted so only `MAP_VIEW` shows. */
export const MAP_SHEET_BOX = boxInView({ x: 0, y: 0, ...MAP_VIEWBOX });

/** `MAP_OUTER`'s box in the same frame. */
export const MAP_OUTER_BOX = boxInView(MAP_OUTER);

/** A walled site (…성) that is not a capital: drawn with the fortress glyph. */
export function isFortress(p: Place): boolean {
	return p.kind === 'city' && !p.capital && /성(?=$|[\s(])/.test(p.korean ?? '');
}

/** The map label: the glyph already says “fortress”. */
export function mapLabel(p: Place): string {
	return p.name.replace(/\s*\bFortress\b\s*/, ' ').trim();
}

/** Every location board of a place: its avatar, then its gallery. */
export function placeImages(p: Place): string[] {
	return [...(p.avatar ? [p.avatar] : []), ...(p.gallery ?? [])];
}

/** A line drawn through places on the map, in order. */
export interface MapLine {
	id: string;
	name: string;
	korean: string;
	side: Person['kingdom'];
	stops: string[];
	/** the place profile the line opens */
	place?: string;
	/** [begun, finished]: on a dated map the line grows stop by stop between these years */
	built?: [number, number];
}

export const MAP_LINES: MapLine[] = [
	{
		id: 'cheolli',
		name: 'The Western Wall',
		korean: '천리장성',
		side: 'goguryeo',
		place: 'western_wall',
		stops: ['buyeo_fort', 'sinseong', 'gaemo', 'yodong', 'ansi', 'geonan', 'bisa'],
		/* begun after the Sui wars; standing by the time Yeon takes power */
		built: [631, 641]
	}
];

/**
 * The great rivers, traced from real longitude/latitude (source to mouth) and
 * projected onto the sheet with the border fit, so each one ends where it
 * meets the sea. The Seven (Duck Green, Bean-Full, Great River, White River,
 * East of Garak, Blaze Creek, Facing Ford) keep their chronicle English and
 * historical Korean; modern names live on the place aliases.
 */
export interface RiverLine {
	id: string;
	name: string;
	korean: string;
	side: Person['kingdom'];
	/** sheet coordinates, source → mouth */
	points: Pt[];
	/** where the river's name sits (a quiet stretch, off the channel) */
	labelAt: Pt;
}

type LonLat = [number, number];

/** Natural Earth 1:10m centerlines (scripts/build-world-layer.mjs) where it has the river; the drawn course otherwise. */
const DETAILED = riversNe.book as unknown as Record<string, LonLat[]>;
/** Courses in sheet units, source → mouth, traced along the valley floors of the close relief bake. */
const TRACED = riversTraced as unknown as Record<string, [number, number][]>;

/** The detailed line, turned so it runs the same way as the drawn one (source → mouth). */
function detailedCourse(id: string, drawn: LonLat[]): LonLat[] {
	const line = DETAILED[id];
	if (!line?.length) return drawn;
	const mouth = drawn[drawn.length - 1];
	const gap = (p: LonLat) => Math.hypot(p[0] - mouth[0], p[1] - mouth[1]);
	return gap(line[0]) < gap(line[line.length - 1]) ? [...line].reverse() : line;
}

const river = (
	id: string,
	name: string,
	korean: string,
	side: Person['kingdom'],
	course: LonLat[],
	label: LonLat
): RiverLine => {
	/* the course traced down the real valleys (scripts/trace-rivers.mjs) where the close bake reaches; the line otherwise */
	const points = (TRACED[id] as Pt[] | undefined) ?? detailedCourse(id, course).map(([lon, lat]) => project(lon, lat));
	let labelAt = project(...label);
	/* a river of the far north is laid on the world bake's ground, which the fit has drifted from: its name rides the course itself, a little north of it */
	if (points.every(([, y]) => y < MAP_TERRAIN.y)) {
		const near = points.reduce((a, b) => (Math.hypot(b[0] - labelAt[0], b[1] - labelAt[1]) < Math.hypot(a[0] - labelAt[0], a[1] - labelAt[1]) ? b : a));
		labelAt = [near[0], near[1] - 2.5];
	}
	return { id, name, korean, side, points, labelAt };
};

export const RIVERS: RiverLine[] = [
	river('amnok', 'Amnok', '압록', 'goguryeo', [
		[128.06, 41.99], [127.95, 41.75], [128.1, 41.45], [127.75, 41.42], [127.35, 41.6], [127.0, 41.75],
		[126.85, 41.55], [126.6, 41.35], [126.3, 41.15], [126.0, 40.95], [125.7, 40.82], [125.4, 40.65],
		[125.1, 40.5], [124.8, 40.35], [124.55, 40.2], [124.4, 40.08], [124.32, 39.9]
	], [125.5, 41.0]),
	river('duman', 'Duman', '두만', 'goguryeo', [
		[128.1, 42.0], [128.45, 42.05], [128.85, 42.08], [129.1, 42.2], [129.35, 42.35], [129.6, 42.42],
		[129.75, 42.55], [129.82, 42.75], [129.9, 42.98], [130.1, 42.9], [130.25, 42.72], [130.4, 42.55],
		[130.58, 42.4], [130.7, 42.29]
	], [129.3, 42.55]),
	/* the river of the far north, off the peninsula's sheet: source to mouth along the real course, then smoothed and written to rivers-traced.json by scripts/trace-rivers.mjs so the relief carves it like the rest */
	river('amur', 'Black Dragon River', '흑룡강', 'other', [
		[121.5, 53.35], [122.6, 53.5], [123.6, 53.55], [124.6, 53.25], [125.2, 52.9], [126.0, 52.3],
		[126.65, 51.72], [127.1, 50.9], [127.5, 50.27], [128.1, 49.85], [129.0, 49.45], [129.7, 49.35],
		[130.4, 48.9], [131.2, 48.3], [132.0, 47.8], [132.5, 47.75], [133.4, 48.1], [134.3, 48.4],
		[135.05, 48.45], [135.8, 48.95], [136.5, 49.6], [137.0, 50.5], [137.6, 51.4], [138.5, 52.15],
		[139.6, 52.75], [140.7, 53.13], [141.25, 53.4]
	], [129.6, 49.45]),
	river('liao', 'Liao River', '요하', 'goguryeo', [
		[123.9, 43.0], [123.7, 42.6], [123.4, 42.2], [123.0, 41.9], [122.6, 41.6], [122.3, 41.25],
		[122.2, 40.95], [122.25, 40.7]
	], [122.55, 41.85]),
	river('chongchon', 'Salsu', '살수', 'goguryeo', [
		[127.0, 40.55], [126.75, 40.4], [126.45, 40.25], [126.2, 40.05], [125.95, 39.85], [125.75, 39.68],
		[125.55, 39.58], [125.4, 39.55]
	], [126.3, 40.0]),
	river('daedong', 'Paesu', '패수', 'goguryeo', [
		[127.05, 40.2], [126.85, 39.95], [126.6, 39.75], [126.35, 39.62], [126.1, 39.45], [125.95, 39.3],
		[125.85, 39.15], [125.75, 39.02], [125.6, 38.9], [125.45, 38.8], [125.3, 38.73], [125.15, 38.7]
	], [126.35, 39.45]),
	river('imjin', 'Imjin', '임진', 'goguryeo', [
		[127.45, 38.95], [127.3, 38.75], [127.15, 38.55], [127.05, 38.3], [126.95, 38.1], [126.9, 37.97],
		[126.75, 37.87], [126.68, 37.76]
	], [127.2, 38.4]),
	river('bukhan', 'North Han River', '북한강', 'silla', [
		[127.95, 38.55], [127.75, 38.3], [127.6, 38.1], [127.7, 37.9], [127.55, 37.75], [127.42, 37.6],
		[127.32, 37.53]
	], [127.75, 38.1]),
	river('han', 'Hangaram', '한가람', 'silla', [
		[128.95, 37.2], [128.75, 37.35], [128.6, 37.4], [128.47, 37.3], [128.46, 37.13], [128.3, 37.0],
		[128.15, 36.98], [127.93, 36.99], [127.82, 37.12], [127.7, 37.25], [127.55, 37.4], [127.32, 37.53],
		[127.15, 37.55], [126.98, 37.52], [126.85, 37.58], [126.72, 37.65], [126.62, 37.73]
	], [127.6, 37.2]),
	river('baekgang', 'White River', '백강', 'baekje', [
		[127.52, 35.65], [127.55, 35.85], [127.6, 36.0], [127.68, 36.15], [127.6, 36.3], [127.45, 36.45],
		[127.3, 36.5], [127.12, 36.46], [127.0, 36.37], [126.91, 36.28], [126.92, 36.15], [126.8, 36.05],
		[126.7, 36.02], [126.6, 36.0]
	], [127.3, 36.2]),
	river('nakdong', 'Nakdong', '낙동', 'silla', [
		[129.05, 37.15], [128.95, 36.95], [128.75, 36.6], [128.5, 36.55], [128.3, 36.48], [128.25, 36.35],
		[128.35, 36.15], [128.4, 35.95], [128.45, 35.8], [128.4, 35.6], [128.45, 35.45], [128.6, 35.38],
		[128.78, 35.38], [128.95, 35.25], [128.95, 35.08]
	], [128.15, 35.95]),
	river('yeongsan', 'Yeongsan', '영산', 'baekje', [
		[127.0, 35.35], [126.92, 35.25], [126.85, 35.15], [126.78, 35.07], [126.72, 35.02], [126.6, 34.92], [126.48, 34.82], [126.38, 34.78]
	], [126.8, 35.1]),
	river('seomjin', 'Seomjin', '섬진', 'baekje', [
		[127.35, 35.72], [127.27, 35.58], [127.25, 35.42], [127.28, 35.28], [127.35, 35.2], [127.48, 35.18], [127.62, 35.12], [127.75, 35.05], [127.77, 34.93]
	], [127.38, 35.27]),
	river('yeseong', 'Yeseong', '예성', 'goguryeo', [
		[126.85, 38.92], [126.72, 38.75], [126.6, 38.58], [126.5, 38.38], [126.47, 38.18], [126.5, 37.98], [126.55, 37.84]
	], [126.55, 38.42]),
	river('hyeongsan', 'Hyeongsan', '형산', 'silla', [
		[129.25, 35.62], [129.22, 35.74], [129.22, 35.84], [129.24, 35.93], [129.27, 35.99], [129.33, 36.02], [129.39, 36.04]
	], [129.2, 35.9]),
	river('namgang', 'Nam River', '남강', 'silla', [
		[127.7, 35.55], [127.8, 35.48], [127.87, 35.42], [127.98, 35.27], [128.08, 35.18], [128.2, 35.22], [128.32, 35.3], [128.42, 35.38]
	], [127.95, 35.28]),
	river('geumho', 'Geumho', '금호', 'silla', [
		[129.0, 36.08], [128.9, 36.0], [128.75, 35.95], [128.62, 35.9], [128.52, 35.87], [128.45, 35.85]
	], [128.72, 35.95])
];

/** The place an episode is pinned to (`entry.place`), if it names one on the map. */
export function entryPlace(entry: { place?: string }): Place | null {
	return entry.place ? (PLACES[entry.place] ?? null) : null;
}

/** Bridge: every map place is also a side-panel profile. */
export function toPlacePerson(p: Place): Person {
	const aliases = p.aliases?.length
		? p.aliases
		: [p.name, ...(p.korean ? [p.korean.split(/[\s(]/)[0]] : [])].filter(Boolean);

	return {
		id: p.id,
		name: p.name,
		korean: p.korean,
		hanja: p.hanja,
		title: p.title ?? PLACE_KIND_LABEL[p.kind],
		entity: 'place',
		placeKind: p.kind,
		cityId: p.cityId,
		kingdom: p.side,
		avatar: p.avatar,
		stills: p.gallery,
		tagline: p.blurb,
		arc: p.arc,
		events: p.events,
		aliases,
		sobriquets: p.sobriquets,
		weight: p.weight,
		...(p.wiki as Omit<NonNullable<Place['wiki']>, 'meta'>)
	};
}

export const PLACE_PROFILES: Person[] = Object.values(PLACES).map(toPlacePerson);
