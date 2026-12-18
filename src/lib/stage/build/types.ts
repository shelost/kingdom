import type * as THREE from 'three';
import type { BuildDetail } from './detail';
import type { Palace } from '../../walk/palace';

/**
 * How sure we are of a thing's shape and place. `placed`: a real thing whose spot or form we
 * reconstructed; `fictional`: invented for the chronicle (from its boards or its story).
 */
export type LabelStatus = 'survey' | 'standing' | 'excavated' | 'recorded' | 'placed' | 'fictional';

/** Scene layers the page can switch without a rebuild. */
export type Layers = {
	/** Trees, ground cover and the painted canopy on the ground. */
	nature: boolean;
	/** Sway in trees, grass and reeds. */
	wind: boolean;
	/** The cloud sea and the sky clouds. */
	clouds: boolean;
	mist: boolean;
	birds: boolean;
	/** Lantern glow and the lamp lights. */
	lamps: boolean;
	/** Ripples drifting on the water. */
	water: boolean;
	/** A thing's own fire, smoke, glow and sparks, where it has them: the flowers of the Western Field. */
	effects: boolean;
	/** The myth over a real place, where the site has one (none yet). On by default, as on the map. */
	myth: boolean;
};

export const DEFAULT_LAYERS: Layers = { nature: true, wind: true, clouds: true, mist: true, birds: true, lamps: true, water: true, effects: true, myth: true };

/** A feature that belongs to some years of a site: `from` inclusive, `to` exclusive. */
export type EraRange = { from?: number; to?: number };

export function eraActive(e: EraRange, year: number): boolean {
	if (e.from != null && year < e.from) return false;
	if (e.to != null && year >= e.to) return false;
	return true;
}

export type Label = {
	id: string;
	en: string;
	ko: string;
	at: [number, number, number];
	status: LabelStatus;
	note?: string;
	/** The note in Korean, where it has been written. */
	noteKo?: string;
	/** Shown only from this camera view (the costume lineup's names). */
	view?: string;
	/** Shown only in these years; omit for every era. */
	era?: EraRange;
	/** Rough radius of the feature in metres, so a click frames it; a share of the site if unset. */
	size?: number;
	/** A site this label opens instead of framing it (the museum's halls). */
	go?: string;
};

export type View = {
	id: string;
	en: string;
	ko: string;
	pos: [number, number, number];
	target: [number, number, number];
	fov?: number;
	/** Offered only in these years; omit for every era. */
	era?: EraRange;
};

export type LightPreset = 'dawn' | 'day' | 'golden' | 'night';

/** Hour marks the sky blends between. The bucket is whichever side of the blend the hour has passed. */
export const LIGHT_MARKS: { h: number; id: LightPreset }[] = [
	{ h: 0, id: 'night' },
	{ h: 5, id: 'dawn' },
	{ h: 9, id: 'day' },
	{ h: 16.5, id: 'golden' },
	{ h: 20, id: 'night' },
	{ h: 24, id: 'night' }
];

/** The light a build is painted in: the nearer of the two presets around this hour. */
export function lightBucket(hourOfDay: number): LightPreset {
	const h = ((hourOfDay % 24) + 24) % 24;
	let i = 0;
	while (i < LIGHT_MARKS.length - 2 && h > LIGHT_MARKS[i + 1].h) i++;
	const left = LIGHT_MARKS[i];
	const right = LIGHT_MARKS[i + 1];
	const t = Math.min(1, Math.max(0, (h - left.h) / (right.h - left.h || 1)));
	return t < 0.5 ? left.id : right.id;
}

/** The hour as a blend between two presets, `t` of the way from `a` to `b`. */
export type LightMix = { a: LightPreset; b: LightPreset; t: number };

/** A number per preset, blended at the hour. */
export function blend(mix: LightMix, f: (id: LightPreset) => number): number {
	return f(mix.a) * (1 - mix.t) + f(mix.b) * mix.t;
}

/** How much of one preset is in the hour, 0..1. */
export function weight(mix: LightMix, id: LightPreset): number {
	return blend(mix, (p) => (p === id ? 1 : 0));
}

/** A colour per preset, blended at the hour into `out`. */
export function blendColor(mix: LightMix, f: (id: LightPreset) => string, out: THREE.Color): THREE.Color {
	const a = out.set(f(mix.a));
	const r = a.r, g = a.g, bl = a.b;
	out.set(f(mix.b));
	return out.setRGB(r + (out.r - r) * mix.t, g + (out.g - g) * mix.t, bl + (out.b - bl) * mix.t);
}

/** What drifts in a site's air besides the wind-blown leaves: snow, spring petals, or a realm's glowing motes. */
export type Weather = { snow?: boolean; petals?: boolean; motes?: string; /** Colour of the lamp lights (blue in the underworld). */ lamp?: string };

/**
 * How a site's own ground and air bend the hour's light. On a snow peak above the clouds the sun
 * arrives whiter than in the valleys, and the snow throws pale blue back up into the shade.
 */
export type Air = {
	/** 0..1: how much of the sun's warmth the thin air takes out. */
	clear?: number;
	/** What the ground bounces into the shade, in place of field green. */
	bounce?: string;
	/** The grade's tint on the lights and on the darks here, in place of the hour's warm paper and cool ink. */
	highlights?: string;
	shadows?: string;
	/** How bright the cloud sea stands in this sun, seen from above it. 1 if unset. */
	cloud?: number;
};

/** Otherworld sky: a painted gradient instead of the sun, and the motes that drift in it. */
export type Realm = {
	top: string;
	bottom: string;
	fog: string;
	fogNear: number;
	fogFar: number;
	motes?: string;
	sun?: string;
	sunI?: number;
	hemi?: string;
	/** Bounce ground colour for the hemisphere light. */
	ground?: string;
	/** Hemisphere light intensity override. */
	hemiI?: number;
	/** Environment reflection intensity override (e.g. bright studio/museum metals). */
	env?: number;
	/** Renderer exposure override. */
	exposure?: number;
	/** Bloom intensity override. */
	bloom?: number;
	/** The light a realm always stands in; it keeps no hour, so the slider does not reach it. Day if unset. */
	light?: LightPreset;
	/** An empty sky: no clouds, stars or birds, and its colour held past the tone curve so white stays white. */
	bare?: boolean;
	/** Reflections come from a lit studio room instead of the painted sky, so metals have something to mirror. */
	studio?: boolean;
};

export type BuildOptions = {
	year: number;
	light: LightPreset;
	/** Built to be walked through: what stands on the site is also solid to a body (the Moon Palace walk). */
	walk?: boolean;
	/** How much is modelled (`./detail`); full unless the app runs at its Low level. */
	detail?: BuildDetail;
};

/** How a gallery lines its exhibits up. */
/**
 * How a hall lines its pieces up. `tier` sets relics, items and objects apart (a hall that names
 * its tiers); `owner` stands each person's own things together and leaves out what belongs to no one;
 * `truth` sets what was dug up or written down apart from what the chronicle placed or made up.
 */
export type GallerySort = 'category' | 'nation' | 'kind' | 'gender' | 'tier' | 'owner' | 'truth' | 'group' | 'clan';
/** A wiki group some of a hall's people belong to, and how many of them stand in the hall. */
export type GalleryGroup = { id: string; en: string; ko: string; count: number };

/** How a hall stands its rows: terraces one above the other, or one open floor, each row a section of its own with aisles between. */
export type HallLayout = 'stairs' | 'museum';

/** The hall seen from above, for the minimap: its outer walls, its rooms (or terraces) and where each piece stands. */
export type HallPlan = {
	layout: HallLayout;
	/** The building's floor, metres: x east, z south. */
	bounds: { x: number; z: number; w: number; d: number };
	/** `view` is the camera that looks into it; `ids` the pieces in it, in walking order. */
	rooms: { en: string; ko: string; x: number; z: number; w: number; d: number; count: number; view: string; ids: string[] }[];
	items: { id: string; x: number; z: number; color: string }[];
};

/** One exhibit as the page describes it beside the stage. */
export type GalleryItem = {
	id: string;
	en: string;
	ko: string;
	nation: { id: string; en: string; ko: string; color: string };
	category: { id: string; en: string; ko: string };
	status: LabelStatus;
	/** When it was made, in words. */
	date: string;
	/** Measured size, in words. */
	size: string;
	/** Where it is kept, or which board it follows. */
	where: string;
	note: string;
	/** A single one-of-a-kind relic, as against a kind of thing many people wore or carried. */
	unique: boolean;
	/** What that is called in this hall: a relic or a type, a character's own dress or a kind of dress. */
	mark: { en: string; ko: string; seal?: string };
	/** It has a signature pose of its own, shown when the hall's poses are on. */
	posed?: boolean;
	/** What to look for once it is brought forward. */
	look?: string[];
	/** Whose it is in the chronicle, and what it does there. */
	story?: string;
	/** Reference photo or board. */
	board?: string;
	/** The house it belongs to, for the halls of people. */
	family?: { id: string; en: string; ko: string };
	/** Which shelf of the hall it belongs on, where the hall names them: a relic of the wiki, a person's own item, or an object of its time. */
	tier?: { id: string; en: string; ko: string };
	/** Whose it is in the chronicle, where it is one person's own. */
	owner?: { id: string; en: string; ko: string };
	/** Pieces it wears or carries that stand in another hall as the same models. */
	wears?: { site: string; id: string; en: string; ko: string }[];
	/** Its place in the walk through the hall under each sort, front row first. */
	rank: Record<GallerySort, number>;
};

/** A figure the page can direct: the moves and the faces it offers, and how to ask for one. */
export type FigureControls = {
	moves: { id: string; en: string; ko: string }[];
	faces: { id: string; en: string; ko: string }[];
	play(id: string): void;
	feel(id: string): void;
	/** If he carries things he can set down (a basket, a flower): whether he holds them, and how to ask. */
	carry?: { holding: boolean; set(on: boolean): void };
	/** If he is dressed in layers: the levels of dress he offers, the one he wears, and how to ask for another. */
	dress?: { levels: { id: string; en: string; ko: string }[]; level: string; set(id: string): void };
};

/**
 * How much of the canvas floating panels cover on the right and at the bottom, as fractions of its
 * width and height. The lens shifts so the scene centres in what is left; `top` is the bar along the top,
 * which a framed exhibit keeps clear of.
 */
export type StageInset = { right: number; bottom: number; top?: number };

/** What the scene tells the page once a site stands. `all*` hold every era's views and labels, for a page that plans its own shots. */
export type StageBuilt = {
	views: View[];
	labels: Label[];
	ms: number;
	allViews?: View[];
	allLabels?: Label[];
	gallery?: { items: GalleryItem[]; sort: GallerySort; sorts: GallerySort[]; start: { sort: GallerySort; only: boolean }; heights?: boolean; sheaths?: boolean; layout?: HallLayout; plan?: HallPlan; groups?: GalleryGroup[] };
	figure?: FigureControls;
	/** The site has a myth layer to switch. */
	myth?: boolean;
};

/** A site whose pieces can be re-sorted, picked and brought forward. */
export type Gallery = {
	items: GalleryItem[];
	sort: GallerySort;
	/** The sorts this hall offers. */
	sorts: GallerySort[];
	/** How the hall stands when it is opened. */
	start: { sort: GallerySort; only: boolean };
	/** The wiki groups its people belong to, for the sort by group. */
	groups?: GalleryGroup[];
	/** The groups chosen to stand whole under the sort by group; none means every group. */
	readonly picked?: string[];
	setGroups?(ids: string[]): void;
	/** Glide every exhibit to its place under `sort`; `jump` skips the glide. */
	arrange(sort: GallerySort, jump?: boolean): void;
	/** Terraces or rooms. */
	readonly layout: HallLayout;
	/** Stand the hall on terraces or in rooms on one floor; the building is raised again round it. */
	setLayout(layout: HallLayout): void;
	/** The hall from above as it now stands. */
	plan(): HallPlan;
	/** True while only the one-of-a-kind pieces stand. */
	readonly only: boolean;
	/** Show only the one-of-a-kind pieces (named people, single relics), or everything again. */
	setOnly(on: boolean): void;
	/** True while the figures stand in their signature poses. */
	readonly posed: boolean;
	/** Stand every figure that has one in its signature pose (built the first time it is asked for), or back at rest. */
	setPosed(on: boolean): void;
	/** Its figures differ in height: they can stand alike or each at its own. */
	readonly heights: boolean;
	/** True while every figure stands at its own height. */
	readonly trueHeights: boolean;
	/** Stand every figure at its own height, or all at the one height. */
	setTrueHeights(on: boolean): void;
	/** Its swords have scabbards: they can stand beside them or be put away in them. */
	readonly sheaths?: boolean;
	/** True while every sword is in its scabbard. */
	readonly sheathed?: boolean;
	/** Put every sword in its scabbard, or draw them all and stand the scabbards beside them. */
	setSheathed?(on: boolean): void;
	/** Lift one exhibit off its stand and turn it, or set it back with `null`. */
	select(id: string | null): void;
	/** The exhibit under a ray, if any. */
	pick(ray: THREE.Raycaster): string | null;
	/** Where an exhibit will stand and how big it is, for the camera to frame. */
	focus(id: string): { center: [number, number, number]; size: [number, number]; yaw: number } | null;
};

export type SiteBuild = {
	root: THREE.Group;
	/** Every label the site knows; the page filters by the current year. */
	labels: Label[];
	/** Labels for the year the site is showing. */
	activeLabels: Label[];
	views: View[];
	/** Views for the year the site is showing. */
	activeViews: View[];
	/** The year the era layers are currently set to. */
	year: number;
	/** Plan centre and radius that the sun's shadow box must cover. */
	center: [number, number];
	radius: number;
	/** Haze colour for day light; the scene tints it for other presets. */
	haze: string;
	/** Lantern positions; the scene parks its few real lights on the nearest ones. */
	lamps: [number, number, number][];
	/** Land height (cheap: a grid sample), for anything placed on the site later. */
	height: (x: number, z: number) => number;
	/** Water surface at a point, or null on land. */
	water: (x: number, z: number) => number | null;
	/** Set on otherworld sites: their own sky in place of the hour. */
	realm?: Realm;
	weather: Weather;
	/** Set where the ground and the air change the hour's light: a snow peak. */
	air?: Air;
	/** Falling snow from this year on, without rebuilding the ground. */
	snowFrom?: number;
	setLight(light: LightMix): void;
	/** The sky environment, for reflections on water. */
	setEnv(tex: THREE.Texture | null): void;
	/**
	 * Show or hide the crowd and the boats without rebuilding the site.
	 * `snap` jumps there at once; otherwise they walk in over a couple of seconds.
	 */
	setLife(flags: { people: boolean; boats: boolean; snap?: boolean }): void;
	/**
	 * Show or hide scene layers and still the wind or the water.
	 * `snap` applies at once, including a myth that would otherwise fade.
	 */
	setLayers(layers: Layers, snap?: boolean): void;
	/**
	 * Switch the site's year without rebuilding: features for the new year rise out of the ground,
	 * features that no longer belong sink back under it. No-op when the year is unchanged or the
	 * site has no era layers.
	 */
	setYear(year: number): void;
	/** Seconds since the build, for wind, water and mist; `dt` drives the rise and grow animations. */
	tick(t: number, dt: number): void;
	/** Pick near or far detail for the ground and the trees; `detail` scales every switch distance. */
	view?(camera: THREE.Vector3, detail: number): void;
	/** Play the site rising out of the ground. Returns the seconds it takes. */
	rise(): number;
	/** Hold the rise at `k` (0 flat, 1 standing), for a clock outside the stage. */
	riseTo(k: number): void;
	/** True while the site is still rising or an era layer is moving (the scene holds the shadow map). */
	rising: boolean;
	/** True while pieces of the site are moving on their own, so the shadow map follows every frame. */
	live?: boolean;
	/** Set on a real place that carries a myth layer (the Myth switch shows only there). */
	myth?: boolean;
	/** Set on gallery sites: sorting, picking and bringing an exhibit forward. */
	gallery?: Gallery;
	/** Set on a site with a part modelled to be walked through: the Moon Palace inside its crescent. */
	walk?: Palace;
	/** Set on a figure's studio: his moves and faces, for the page to offer. */
	figure?: FigureControls;
	/** Set on a site that is a room: the box the camera stays inside, so a visitor cannot back out through a wall or the roof. */
	bounds?: () => { min: [number, number, number]; max: [number, number, number] } | null;
	/** Set on a site whose buildings open other sites (the museum's halls): the site under the ray, if any. */
	doors?: (ray: THREE.Raycaster) => string | null;
	dispose(): void;
};

/** What the page can ask of a running stage. */
/** `plate` shoots the empty set in the construction look, for a still to paint over. */
export type StageApi = { capture(width?: number, opts?: { plate?: boolean }): string | null };

/**
 * A camera the page steers frame by frame (the film). Read every frame, never
 * tracked: the page mutates it in place. While `on`, orbiting is off.
 * `rise`, when set, holds the site's rise out of the ground at that fraction.
 */
export type StageDrive = {
	on: boolean;
	pos: [number, number, number];
	target: [number, number, number];
	fov: number;
	rise?: number | null;
	/** Near clipping distance for a shot that comes close to a face or a hand; null leaves the site's own. */
	near?: number | null;
	/** What the film's cast is doing: the action's name, how far through its shot (0…1), and the film clock. */
	act?: { id: string; k: number; t: number } | null;
	/** The stage is under another picture: it keeps its scene but draws nothing. */
	idle?: boolean;
};

/**
 * Figures and props a film brings onto a site. They stand under the site's root and are posed
 * from the film clock, so a scrub lands everyone where the shot has them.
 */
export type StageCast = {
	group: THREE.Object3D;
	/** Cameras of the cast's own, offered beside the site's views. */
	views?: View[];
	/**
	 * A part of a large site staged at arm's length. While the camera is inside it the lens may come
	 * close (a short near plane) and the sun's shadow box draws in, so a hand casts a shadow on a face.
	 */
	close?: { at: [number, number, number]; radius: number };
	/** Pose everyone for the action `id`, `k` of the way through its shot, at film time `t`. */
	act(id: string, k: number, t: number): void;
	/** Each frame: stage seconds, the frame's length, and where the camera stands. */
	tick?(t: number, dt: number, camera: THREE.Vector3): void;
	dispose(): void;
};

/** Builds a cast for a site that has just been raised. */
export type CastFactory = (site: SiteBuild) => StageCast;
