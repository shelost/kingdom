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
import RIVER_FACTS from '$world/map/rivers';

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

type RiverFact = { id: string; name: string; korean: string; side: Person['kingdom']; /** Source to mouth, lon/lat. */ course: LonLat[]; label: LonLat };
export const RIVERS: RiverLine[] = ((RIVER_FACTS ?? []) as RiverFact[]).map((r) => river(r.id, r.name, r.korean, r.side, r.course, r.label));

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
