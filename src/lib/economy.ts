/**
 * What the map's Economic layer adds to the sea roads: the resource hubs (where iron, gold, timber,
 * horses, hemp, clay, copper, furs and stone came from; the farmland is drawn as fields, not as a resource) and the ports, with the major harbours ranked.
 *
 * Each entry says how sure it is, as in `mapFeatures.ts`: `record` (a source or a dug site names it),
 * `approx` (the place is the leading reading) or `story` (a sign set where the ground and the sources
 * agree, not a surveyed point). The hubs are SIGNS: one pin for a district that made or grew the thing,
 * drawn far larger than any real works.
 */
import type { LonLat, Sure } from '$lib/mapFeatures';
import DATA from '$world/map/economy';

export type ResourceKind = 'iron' | 'gold' | 'timber' | 'horse' | 'hemp' | 'clay' | 'bronze' | 'fur' | 'stone' | 'citrus';

/** Each resource's name, caption and colour (the stain on the ground under its outcrop, field or wood, and its label's mark). */
export const RESOURCE: Record<ResourceKind, { en: string; ko: string; color: string; goods: { en: string; ko: string } }> = DATA?.resources ?? {};

/**
 * Each realm's signature resources (Heewon, 2026-12-09): what the realm is known by, drawn larger with a
 * star on its tag. The rest are common goods every realm had some of.
 */
export const SIGNATURE: Record<string, ResourceKind[]> = DATA?.signature ?? {};
export const isSignature = (h: Hub) => (SIGNATURE[h.side] ?? []).includes(h.kind);

export type Hub = {
	id: string;
	kind: ResourceKind;
	en: string;
	ko: string;
	lon: number;
	lat: number;
	/** the realm that held it (its colour on the label's rim) */
	side: 'baekje' | 'silla' | 'gaya' | 'goguryeo' | 'buyeo' | 'dongye' | 'tamna';
	from: number;
	to: number;
	sure: Sure;
	note: string;
};

export const HUBS: Hub[] = DATA?.hubs ?? [];

export type Port = {
	id: string;
	en: string;
	ko: string;
	lon: number;
	lat: number;
	/** 1 a great harbour, 2 a busy one, 3 a landing */
	rank: 1 | 2 | 3;
	side: 'baekje' | 'silla' | 'gaya' | 'goguryeo' | 'tang' | 'yamato' | 'tamna' | 'south';
	from: number;
	to: number;
	sure: Sure;
	note: string;
	/** the chronicle's own place this harbour is (its page opens from the label) */
	placeId?: string;
};

export const PORTS: Port[] = DATA?.ports ?? [];

export const PORT_BY_PLACE = new Map(PORTS.filter((p) => p.placeId).map((p) => [p.placeId!, p]));

export const portAt = (p: Port): LonLat => [p.lon, p.lat];

/**
 * Crafting hubs (Heewon, 2026-12-09): where the raw goods flowed to be finished, the royal workshops.
 * Silla is the most centred of the three: one workshop quarter beside Surabol finishes almost everything.
 * Baekje has several; Goguryeo one, by Gungnae. The map draws each resource's flow to its holder's
 * nearest workshop.
 */
export type Craft = {
	id: string;
	en: string;
	ko: string;
	lon: number;
	lat: number;
	side: 'baekje' | 'silla' | 'goguryeo';
	from: number;
	to: number;
	sure: Sure;
	makes: { en: string; ko: string };
	note: string;
};

export const CRAFTS: Craft[] = DATA?.crafts ?? [];

/**
 * The great farmlands, tinted on the ground when Resources is on: each a few overlapping discs
 * (lon, lat, km), drawn as the fields stood in the 7th century, not as they stand today.
 *
 * What is real. Today's great plains (Honam, the Han and Gimpo, Pyeongtaek, Naepo, the Geum, the Yeongsan,
 * the Nakdong; in the north the Pyongyang and Jaeryeong plains, each some 500 km²) are RECORD as geography.
 * Much of the west coast's lowland then was still tidal flat and salt marsh: the outer Mangyeong–Dongjin
 * plain, the Gimpo and Pyeongtaek shores and the Yeonbaek coast were diked and reclaimed from the Goryeo age
 * to the 20th century. So the fields here keep to the inner, higher plain and the river basins.
 * The reservoirs that made those fields are RECORD: Byeokgolje at Gimje (330, Samguk Sagi; Baekje's
 * rice country), Cheongje at Yeongcheon (536, its stele), Uirimji at Jecheon and Susanje at Miryang
 * (Three Kingdoms age). Each disc's size is a reading.
 * Baekje holds the most and the best (Heewon, 2026-12-09).
 */
export type Farmland = { id: string; en: string; ko: string; side: string; from: number; to: number; discs: [number, number, number][]; note: string; great?: boolean };

export const FARMLANDS: Farmland[] = DATA?.farmlands ?? [];

