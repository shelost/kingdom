/**
 * Sites on the 3D stage. Geometry lives in `$lib/stage/build/*` (metres, +x east, +z south).
 * Outlines come from survey where we have it (Wolseong: OpenStreetMap); halls whose sites
 * are only recorded in the annals are placed, and each label says which is which.
 */

import { KINGDOMS } from '$lib/people';
import type { LabelStatus, LightPreset } from './build/types';
import DATA from '$world/halls/sites';

export type StageSiteId =
	| 'moon'
	| 'sabi'
	| 'pyongyang'
	| 'ansi'
	| 'daeya'
	| 'chek'
	| 'wirye'
	| 'mugun'
	| 'daming'
	| 'asuka'
	| 'yodong'
	| 'geumgwan'
	| 'buyeo'
	| 'jolbon'
	| 'threerealms'
	| 'flowerfield'
	| 'flowers'
	| 'underworld'
	| 'skypalace'
	| 'threefold'
	| 'paektu'
	| 'crowns'
	| 'vehicles'
	| 'tombs'
	| 'materials'
	| 'attire'
	| 'bodies'
	| 'hallakgungi'
	| 'museum'
	| 'taehak'
	| 'suhyeol'
	| 'ironworks'
	| 'kiln'
	| 'yeok'
	| 'farmstead'
	| 'harbour'
	| 'sodo'
	| 'tamla'
	| 'gongbang'
	| 'hwarang';

export type StageSite = {
	id: StageSiteId;
	/** Built enough to orbit. */
	ready: boolean;
	en: string;
	ko: string;
	/** Whose banner flies over it in the site's year: a KINGDOMS key, or a realm. */
	flag: SiteFlagId;
	/** Sidebar group: grounds by where they stand, or a hall of exhibits, or one figure's studio. */
	group: 'goguryeo' | 'kingdoms' | 'abroad' | 'realms' | 'halls' | 'cast';
	/** Which of the stage's three categories it is browsed under, where `group` does not say: see `categoryOf`. */
	category?: StageCategory;
	/** A Culture scene's subject, which groups it in the panel. */
	topic?: CultureTopic;
	/** A studio for one figure: no townsfolk, boats or lamps to switch, and its own light. */
	studio?: boolean;
	/** A myth place with no hour: the time-of-day slider is off and the scene keeps the realm's own light. */
	timeless?: boolean;
	place: string;
	years: string;
	refs: { src: string; caption: string }[];
	/** Short lines under the view. */
	facts: string[];
	/** Moments the model can show; the last is the default unless `defaultYear` names one. `flag` overrides the site's banner in that era. */
	eras: { year: number; en: string; ko: string; flag?: SiteFlagId }[];
	defaultYear?: number;
	/** Credit line for survey data drawn into the model. */
	credit?: string;
	/** The light the board was painted in, set when the site opens. */
	light?: LightPreset;
	/** How much of the model stands on evidence, in one line. */
	basis: { kind: 'historical' | 'mixed' | 'fictional'; note: string };
	/** The museum's name for the hall this site is, and its gallery number, where it differs from the site's own (a figure's studio is the Characters hall). */
	hall?: { en: string; ko: string; no: string };
};

export const STATUS_LEGEND: { id: LabelStatus; en: string; ko: string }[] = [
	{ id: 'survey', en: 'Outline from survey', ko: '측량' },
	{ id: 'standing', en: 'Still standing', ko: '현존' },
	{ id: 'excavated', en: 'Excavated', ko: '발굴' },
	{ id: 'recorded', en: 'In the annals; site placed', ko: '기록' },
	{ id: 'placed', en: 'Placed by us', ko: '추정' },
	{ id: 'fictional', en: 'Invented for the chronicle', ko: '창작' }
];

/** Realm banners, which no kingdom table holds. */
const REALM_COLORS = DATA?.realmColors ?? {};

export type SiteFlagId = keyof typeof KINGDOMS | keyof typeof REALM_COLORS;

const isRealmFlag = (f: SiteFlagId): f is keyof typeof REALM_COLORS => f in REALM_COLORS;

/** The era a year falls in: the latest era at or before it, else the first. */
export function eraOf(s: StageSite, year: number): StageSite['eras'][number] {
	let best = s.eras[0];
	for (const e of s.eras) if (e.year <= year && e.year >= best.year) best = e;
	return best;
}

/** The banner a site flies in the sidebar: a flag board where one exists, else a colour swatch. An era may fly another kingdom's. */
export function siteFlag(s: StageSite, year?: number): { src?: string; color: string; name: string } {
	const flag = (year === undefined ? undefined : eraOf(s, year).flag) ?? s.flag;
	if (isRealmFlag(flag)) return { color: REALM_COLORS[flag].color, name: REALM_COLORS[flag].en };
	const k = KINGDOMS[flag];
	return { src: k.flag, color: k.color, name: k.label };
}

/** The sidebar thumbnail: the site's first board. */
export function siteThumb(s: StageSite): string | undefined {
	return s.refs[0]?.src;
}

export const SITE_GROUPS: { id: StageSite['group']; en: string; ko: string }[] = DATA?.groups ?? [];

/** The stage's three categories (CANON, Heewon 2026-12-12): places to stand in, things in halls, and how people lived. */
export type StageCategory = 'places' | 'things' | 'culture';
export const STAGE_CATEGORIES: { id: StageCategory; en: string; ko: string; icon: string }[] = [
	{ id: 'places', en: 'Places', ko: '장소', icon: 'castle' },
	{ id: 'things', en: 'Things', ko: '물건', icon: 'museum' },
	{ id: 'culture', en: 'Culture', ko: '문화', icon: 'diversity_3' }
];

/** What a Culture scene is about, in the order the panel lists them. A topic not named here still shows, under Other. */
export type CultureTopic = 'food' | 'faith' | 'work' | 'trade' | 'travel' | 'tamla' | 'stores';

export const CULTURE_TOPICS: { id: CultureTopic; en: string; ko: string }[] = DATA?.topics ?? [];

/** The category a site is browsed under: its own, else the halls and studios are Things and every other ground a Place. */
export const categoryOf = (s: StageSite): StageCategory => s.category ?? (s.group === 'halls' || s.group === 'cast' ? 'things' : 'places');

/** The stage's two shelves: grounds you can stand on, and halls of things to look at. */
export const SITE_SHELVES: { id: 'places' | 'halls'; en: string; ko: string; icon: string; groups: StageSite['group'][] }[] = DATA?.shelves ?? [];

/** The shelf a site sits on. */
export const shelfOf = (s: StageSite) => (SITE_SHELVES.find((x) => x.groups.includes(s.group)) ?? SITE_SHELVES[0]).id;

export const BASIS_LABEL: Record<StageSite['basis']['kind'], { en: string; ko: string }> = {
	historical: { en: 'Historical', ko: '사실' },
	mixed: { en: 'Historical frame, placed halls', ko: '사실 + 추정' },
	fictional: { en: 'Mostly invented', ko: '대부분 창작' }
};

export const STAGE_SITES: StageSite[] = DATA?.sites ?? [];

/** Old site ids that now open an era of a merged site. `view` is the camera to frame. */
export const SITE_ALIASES: Record<string, { site: StageSiteId; year: number; view?: string }> = DATA?.aliases ?? {};
