/**
 * The regional maps (/map/america, /map/greece): smaller cousins of the Samhan map. Each region is a
 * baked relief and ground (scripts/bake-region-maps.mjs) and a list of places, each marked for how
 * sure it is, the way the main map marks record, legend and invention.
 */

/** How we know a place. */
export type Sure =
	/** written in a source of the time or a standing record (Herodotus, Thucydides, a statute, a deed) */
	| 'record'
	/** dug and dated */
	| 'archaeology'
	/** a story told of the place: myth, legend, tradition */
	| 'legend'
	/** the place is known, but where exactly it stood is a modern placement */
	| 'placed';

/** The map's layers, as on the Samhan map. */
export type RegionLayer = 'myth' | 'political' | 'military' | 'economic' | 'natural';

/** The little model that stands on a site in 3D. */
export type SiteModel =
	| 'temple' // a Greek temple or a classical memorial
	| 'oracle' // a temple with a flame on its altar
	| 'peak' // a gods' mountain: a gold crown of light over the summit
	| 'cave' // a mouth in the rock: a birth cave, a door to the dead
	| 'theatre' // games and festivals: a stadium and its seats
	| 'polis' // a city: a walled hill and its houses
	| 'capital' // a ruling city: the same, larger, with a beam of light
	| 'battle' // crossed swords on a field
	| 'obelisk'
	| 'dome' // a capitol under its dome
	| 'statue'
	| 'church' // a white church with a steeple
	| 'temple-lds' // a spired temple
	| 'mound' // an earth pyramid or effigy mound
	| 'butte' // a holy rock or mountain of the First Peoples
	| 'wheel' // a medicine wheel: a ring of stones and its spokes
	| 'pueblo' // stacked stone rooms
	| 'rocket'
	| 'city' // a modern city: towers
	| 'hq' // a company's headquarters: a glass tower with its colour on top
	| 'chip' // a chip and its traces: the valley of silicon
	| 'bank' // a columned bank under a gold coin
	| 'film' // a film camera: the studios
	| 'field' // a grain elevator over the fields
	| 'oil' // a pumpjack and a derrick
	| 'mine' // a pithead
	| 'port' // a gantry crane over containers
	| 'factory' // sawtooth roofs and a stack
	| 'rushmore'
	| 'university'; // a mountain with four great faces

export interface RegionSite {
	id: string;
	en: string;
	/** The place's own name: Greek, or the First People's name, where it has one. */
	native?: string;
	lon: number;
	lat: number;
	layer: RegionLayer;
	model: SiteModel;
	/** 1 always shown; 2 shown once a little in; 3 only close. */
	rank: 1 | 2 | 3;
	/** Whose: the god, the people, the side. */
	who?: string;
	date?: string;
	note: string;
	sure: Sure;
	/** A political side, for the wash and the colour. */
	side?: string;
}

/** A name written on the land: a region, a sea, a range. */
export interface RegionName {
	en: string;
	native?: string;
	lon: number;
	lat: number;
	kind: 'region' | 'sea' | 'range' | 'river' | 'plain' | 'desert' | 'lake' | 'peak' | 'country';
	/** A peak's height, metres. */
	m?: number;
}

export interface RegionSide {
	id: string;
	en: string;
	color: string;
	note: string;
}

/**
 * A power with a character of its own, drawn like Goguryeo, Baekje and Silla on the Samhan map: a
 * banner over its seat with its sign, and a few plain marks of how it differs from its neighbours.
 */
export interface RegionPolity {
	id: string;
	en: string;
	native?: string;
	color: string;
	/** The sign on its shields and coins, as a short glyph: Λ for Sparta, the owl's ΑΘΕ for Athens. */
	sign: string;
	/** What the sign is. */
	signNote: string;
	/** One line a reader remembers it by. */
	motto: string;
	/** The site its banner stands over. */
	seat: string;
	side: string;
	/** Plain marks of difference: how it rules, fights, earns, worships. */
	traits: { k: string; v: string }[];
	/** A great power at the map's edge, named large and sparsely drawn, as Tang and Wa are. */
	edge?: { lon: number; lat: number; glyph: string };
}

/**
 * A god of the map, drawn as the Samhan map draws Haemosu over his mountain: a figure floating
 * over its home, known at a glance by its iconography. On the Greek map these are the Olympians;
 * on the American map, the entrepreneurs and inventors over their headquarters, the country's
 * own pantheon.
 */
export interface RegionDeity {
	id: string;
	en: string;
	native?: string;
	/** The name a reader knows them by: the Oracle of Omaha, the Wizard of Menlo Park, the Cloud-Gatherer. */
	epithet: string;
	/** What they rule: the sky, the sea; personal computers, fried chicken. */
	domain: string;
	/** What they always wear, hold and ride. */
	iconography: string;
	temperament: string;
	color: string;
	/** Where they float. With `ring`, they stand in a ring over that point (the Twelve over Olympus). */
	lon: number;
	lat: number;
	ring?: boolean;
	/** Their seat, in words: the temple or the headquarters. */
	home: string;
	note: string;
	sure: Sure;
	/** Still living. */
	living?: boolean;
	/** 1 always named; 2 named once a little in. */
	rank?: 1 | 2;
}

/** A charmed ground: a shimmering dome over a place, like the reality distortion field over Cupertino. */
export interface RegionField {
	id: string;
	en: string;
	lon: number;
	lat: number;
	/** km */
	radius: number;
	color: string;
	note: string;
	sure: Sure;
}

/** A line across the map: an army's march, a fleet's course. */
export interface RegionRoute {
	id: string;
	en: string;
	color: string;
	layer: RegionLayer;
	pts: [number, number][];
	note: string;
}

/** A soft wash over a stretch of land: a farm belt, an oil field. */
export interface RegionZone {
	id: string;
	en: string;
	lon: number;
	lat: number;
	/** half-widths, km, east–west and north–south */
	rx: number;
	ry: number;
	color: string;
	layer: RegionLayer;
	note: string;
}

export interface RegionSpec {
	id: 'america' | 'greece';
	title: string;
	native?: string;
	/** The moment the map stands in. */
	era: string;
	blurb: string;
	sides: RegionSide[];
	polities?: RegionPolity[];
	routes?: RegionRoute[];
	deities?: RegionDeity[];
	/**
	 * Where each side's land lies, for the political wash and its borders: seed points with a reach
	 * in km. A bit of land takes the side whose seed is nearest relative to its reach (within it).
	 */
	seeds?: { side: string; lon: number; lat: number; km: number }[];
	companies?: import('./americaHq').Company[];
	universities?: import('./americaHq').University[];
	/** Woods that stand as trees, as on the Samhan map: ellipses, half-widths in km. */
	woods?: { lon: number; lat: number; rx: number; ry: number; kind: 'pine' | 'broad' }[];
	fields?: RegionField[];
	zones?: RegionZone[];
	sites: RegionSite[];
	names: RegionName[];
	/** How far the relief is raised, times true. */
	lift: number;
	sources: string[];
}
