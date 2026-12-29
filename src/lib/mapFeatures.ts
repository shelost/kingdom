import DATA from '$world/map/features';/**
 * What the map's Military and Economic layers draw, and where the places of the chronicle really are.
 *
 * Coordinates are lon/lat (WGS84), so the 3D map sets them through `cosmosProject` on the same
 * ground as its elevation bakes, not on the hand-drawn sheet's points. Each entry says how sure
 * it is: `record` for a surveyed site (a standing wall, an excavated palace), `approx` where the
 * scholars disagree and the point is the leading reading, `story` where the place is the
 * chronicle's own.
 */

export type Sure = 'record' | 'approx' | 'story';
export type LonLat = [number, number];

/** Exact places for the map's sites and sub-sites, by place id. */
export const PLACE_GEO: Record<string, { at: LonLat; sure: Sure; note?: string }> = DATA?.placeGeo ?? {};

/** Place ids drawn as fortresses (a castle mark) and shown by the Military layer. */
export const FORT_IDS = new Set<string>(DATA?.forts ?? []);

/**
 * How much each fortress weighs in the wars, so the map can show it: 1, a fortress a war turned on
 * (its name on a plaque, its 3D model largest); 2, one the record names in a campaign; 3, the rest.
 * `note` is why, from the record (Samguk Sagi unless said), shown on hover.
 */
export const FORT_RANK: Record<string, { rank: 1 | 2 | 3; note?: string }> = DATA?.fortRank ?? {};

/** Sub-sites that wait for a close view on the map, though their parent city shows from afar. */
export const SUB_SITE_IDS = new Set<string>(DATA?.subSites ?? []);

/**
 * A strategic place, as the Military layer marks it: the narrow ground a war turns on, the way the
 * goat path at Thermopylae decided that pass. A pass over a range, a ford on a river, a valley made for
 * an ambush, a shore where a fleet must land. `warned` keeps who saw it coming, in the record's words
 * (Samguk Sagi, Baekje Annals: Seongchung from prison in 656, Heungsu from exile in 660, both naming
 * the same two gates, the Charcoal Pass by land and the White River's shore by water).
 */
export type StrategicKind = 'pass' | 'ford' | 'gorge' | 'shore';
export type Pass = {
	id: string;
	en: string;
	ko: string;
	at: LonLat;
	sure: Sure;
	kind: StrategicKind;
	note: string;
	/** Who warned that it must be held, and when. */
	warned?: string;
	wiki?: string;
	/** Years it matters, for the timeline; open-ended without. */
	from?: number;
	to?: number;
	/** The road through it (a pass or a valley), drawn on the ground as a dark cut. Approx, along the modern road. */
	corridor?: LonLat[];
	/** Ground it covers, tinted: a battlefield, a marsh, a ford's shallows, a landing shore. `km` is its radius. */
	area?: { km: number; tint: 'battle' | 'marsh' | 'ford' | 'shore' };
};
const SEONGCHUNG = 'Seongchung, from prison, 656: “By land, let them not pass Chimhyeon; by water, let their ships not reach the shore at Gibeolpo.” Heungsu, from exile, 660: “Hold the White River and the Charcoal Pass.”';

export const PASSES: Pass[] = DATA?.passes ?? [];

/** Ids of places that the strategic list marks, so the plain place mark does not stand on top of it. */
export const STRATEGIC_PLACE_IDS = new Set(PASSES.map((q) => q.wiki).filter((w): w is string => !!w));

/**
 * The Western Wall (천리장성): RECORD, Samguk Sagi: begun in 631 on Yeongnyu’s order, sixteen years in
 * the building, “from Buyeo Fortress in the north-east to the sea in the south-west”, a thousand li.
 * Modern readings make it a chain of hill forts and earthworks, not one rampart; the line here runs
 * fort to fort along that reading (approx).
 */
export const WESTERN_WALL: { id: string; en: string; ko: string; wiki: string; line: LonLat[] } = DATA?.westernWall ?? {};

/** A sea or river road the Economic layer draws. */
export type TradeRoute = {
	id: string;
	en: string;
	ko: string;
	/** whose ships keep it */
	side: 'baekje' | 'silla' | 'gaya' | 'goguryeo' | 'wa';
	from: number;
	to: number;
	line: LonLat[];
	sure: Sure;
	note: string;
	/** what the road carried, in a line each way: the Economic layer's label shows it up close */
	goods?: { en: string; ko: string };
	/** where along the road its name stands (0–1); roads that share a sea keep their names apart */
	at?: number;
	/** a river road, not a sea road: drawn a little thinner */
	river?: boolean;
};

export const TRADE_ROUTES: TradeRoute[] = DATA?.tradeRoutes ?? [];

/**
 * How busy each road was, as ships on it at once, and whose ships sailed it besides its keeper's.
 * A reading, not a count: no source numbers the ships. What the record does show (Samguk Sagi, Nihon
 * Shoki, the Song, Liang and Sui histories): Baekje was the sea kingdom of the three, with embassies to
 * every Southern court from 372, a standing road of monks, scholars, craftsmen and troops to Yamato, and
 * the coast roads between; Silla came to the sea late, through Danghang after 553, and its road grew
 * with the Tang alliance (648); Goguryeo looked west by land, to the Northern courts, and sent fewer
 * ships. So Baekje's roads carry most of the ships on the map.
 */
export const ROUTE_TRAFFIC: Record<string, { ships: number; crews?: ('baekje' | 'silla' | 'gaya' | 'goguryeo' | 'wa' | 'china')[] }> = DATA?.routeTraffic ?? {};

/** The sails' colours: each kingdom's own, and the Chinese courts' and Yamato's for their ships on the roads. */
export const SHIP_SAIL: Record<string, string> = DATA?.shipSail ?? {};

/** Ports the Economic layer marks: the harbour places, and Danghang, Gimhae and Ungjin’s landings. */
export const PORT_IDS = new Set<string>(DATA?.ports ?? []);

/** Each trade route's colour: its kingdom's, a shade lighter so it reads on the sea. */
export const ROUTE_TINT: Record<TradeRoute['side'], string> = DATA?.routeTint ?? {};
