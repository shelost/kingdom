/**
 * Wiki corpus helpers — the encyclopedia reads PROFILES directly.
 * No parallel CMS; categories are derived from `Person.entity`.
 *
 * ## Entry sort order
 * Within a filtered list (and within each kind / god-tier group), entries are ordered by:
 * 1. **God tier** — S → I → II → III → IV → demigod → unranked
 * 2. **Characters** — number of episodes they appear in (`episodeCount`), then name.
 *    Gods, clans, and other shelved kinds keep their own order (tier, roster, members).
 *    `relevanceScore` (mention weight, `main`, chart rank, portrait, `weight`) still
 *    orders everything that is not a character. Myth furniture the story never visits
 *    carries a large negative `weight` and sinks to the bottom.
 * 3. **Name** — `nameOf` in a fixed collation, then id, as final tie-break
 *
 * When Type = Gods, the index buckets Musok gods by class tier via
 * `groupByGodShelf` (built on `groupByGodTier`); named ensembles (Elemental Warriors,
 * Three Mountain Goddesses, Grim Reapers…) and leftover realms appear as
 * subgroups under each tier. Buddhist, Daoist, and Christian Names leave the
 * tiers and sit in a bottom Other section, grouped by faith.
 * When Type = Organizations, crested houses come first and Tang and Yamato
 * houses last; inside each band the usual relevance order holds.
 * Characters → Warriors opens in decade tiers (90s, 80s…), strongest first
 * inside each band. Power is the flat list; Kingdom groups by country.
 * A crowned man with a score stays on Monarchs and also appears here.
 * When Type = Clans, entries sort by member count (desc), then importance; roster
 * within each clan detail sorts youngest → oldest by birth year.
 * The Hwarang org detail is a member grid grouped by yearly class
 * (First Class / 제일기 first), then seniority within the class. Only
 * occupied rooms appear — class number = entry year − 559.
 * Group detail rosters follow `GROUP_ROSTERS` when pinned (e.g. Five Princes
 * by birth); otherwise the same importance sort as the index.
 */

import {
	PROFILES,
	KINGDOMS,
	GROUP_ROSTERS,
	byId,
	nameOf,
	isPlaceholderArt,
	avatarOf,
	photoOf,
	stillsArtOf,
	colorOf,
	sortHwarangMembers,
	isMonarch,
	titleOf,
	regnalOf,
	reignAt,
	type CareerOffice,
	type GodTier,
	type Person,
	type TieKind,
	wearsJougwanPortrait
} from '$lib/people';
import { GRADE_TITLES, godCardOf, gradeOf, tierOfGrade } from '$lib/godRanks';
import { staticAsset } from '$lib/staticAsset.svelte';
import confirmedPortraits from '$lib/data/confirmed-portraits.json';
import { CHART_NODES, TIE_META, tieOf, tieStages } from '$lib/relations';
import { flowerKindOf } from '$lib/flowers';
import { hasTerm } from '$lib/romanFold';
import { chapters, isFlashEntry } from '$lib/story';
import { STORY_FACTS } from '$lib/storyFacts';
import { aliasHits } from '$lib/storyWalk';
import {
	POLITIES_OF,
	CIVILIZATION_IDS,
	FAMOUS_OF,
	LAND_RINGS,
	type CivilizationId,
	type Famous
} from '$lib/civilizations';
import { LANGUAGE_SHELVES } from '$lib/languages';
import { HOJOK_LORD_IDS } from './hojokCast';

/** A transcription without its tone marks and diacritics (Qìbì → Qibi, Šar → Sar), so plain typing finds it. */
const plain = (s?: string) => s?.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export type WikiKind =
	| 'character'
	| 'god'
	| 'city'
	| 'place'
	| 'room'
	| 'people'
	| 'language'
	| 'nation'
	| 'concept'
	| 'object'
	| 'culture'
	| 'animal'
	| 'flower'
	| 'organization'
	| 'tribe'
	| 'group'
	| 'clan'
	| 'relationship'
	| 'other'
	| 'event';

/** Sword / instrument / clothing under the Objects shelf. */
export type ObjectKind = 'sword' | 'instrument' | 'clothing' | 'relic';

export const WIKI_KINDS: {
	id: WikiKind;
	label: string;
	plural: string;
}[] = [
	{ id: 'character', label: 'Character', plural: 'Characters' },
	{ id: 'god', label: 'God', plural: 'Gods' },
	{ id: 'animal', label: 'Animal', plural: 'Animals' },
	{ id: 'flower', label: 'Flower', plural: 'Flowers' },
	{ id: 'place', label: 'Place', plural: 'Places' },
	{ id: 'people', label: 'Peoples', plural: 'Peoples' },
	{ id: 'language', label: 'Language', plural: 'Languages' },
	{ id: 'nation', label: 'Nation', plural: 'Nations' },
	{ id: 'organization', label: 'Organization', plural: 'Organizations' },
	{ id: 'group', label: 'Group', plural: 'Groups' },
	{ id: 'clan', label: 'Clan', plural: 'Clans' },
	{ id: 'concept', label: 'Concept', plural: 'Concepts' },
	{ id: 'object', label: 'Object', plural: 'Objects' },
	{ id: 'culture', label: 'Culture', plural: 'Culture' },
	{ id: 'relationship', label: 'Relationship', plural: 'Relationships' },
	{ id: 'other', label: 'Other', plural: 'Other' },
	{ id: 'event', label: 'Event', plural: 'Events' }
];

/**
 * Index shelf. Cities and rooms stay `kindOf` city/room for the detail page,
 * and tribes stay `tribe`, but the chips fold them.
 */
export function shelfKind(p: Person): WikiKind {
	const k = kindOf(p);
	if (k === 'city' || k === 'room') return 'place';
	if (k === 'tribe') return 'people';
	// Objects, concepts and culture are one shelf (Heewon, 2026-12-07).
	if (k === 'object' || k === 'concept') return 'culture';
	return k;
}

/**
 * Whether an entry stands on a shelf's index. The Gods shelf is Musok only
 * (Heewon, 2026-12-19): Buddhist, Daoist and Christian gods keep their entries
 * and are found under All and by search, not on Gods.
 */
export function onShelf(p: Person, kind: WikiKind): boolean {
	if (kind === 'character') return onCharacterShelf(p);
	if (kind === 'god' && isForeignGod(p)) return false;
	return shelfKind(p) === kind;
}

/** Old `?type=sword|instrument|clothing` links land on the culture shelf's section. */
export const LEGACY_OBJECT_SHELF: Record<string, string> = { sword: 'arms', instrument: 'music', clothing: 'dress', relic: 'relic' };

/** Old `?type=city|room|tribe` links. */
export function foldWikiKind(kind: string): { kind: WikiKind; sub?: string } | null {
	if (kind === 'city' || kind === 'room') return { kind: 'place', sub: kind };
	if (kind === 'tribe') return { kind: 'people' };
	if (kind === 'object' || kind === 'concept') return { kind: 'culture' };
	return null;
}

/** Legacy top-level kinds folded under Objects — old URLs still resolve. */
const LEGACY_OBJECT_KINDS = new Set(['sword', 'instrument', 'clothing']);

/**
 * Names in one fixed collation, then the id. A comparator that leans on the
 * reader's locale, or leaves ties open, sorts differently on the server and in
 * a browser, and the page hydrates one order onto the other.
 */
const NAME_ORDER = new Intl.Collator('en');

export function isLegacyObjectKind(k: string): k is ObjectKind {
	return LEGACY_OBJECT_KINDS.has(k);
}

export function kindOf(p: Person): WikiKind {
	if (!p.entity) return 'character';
	if (p.entity === 'god') return 'god';
	if (p.entity === 'place') {
		/** Capitals / fortress-cities vs interiors vs rivers, mountains, caverns, harbours. */
		if (p.placeKind === 'city') return 'city';
		if (p.placeKind === 'room') return 'room';
		return 'place';
	}
	/** The ten civilizations share `entity: 'nation'` with the kingdoms but list apart from them. */
	if (p.entity === 'nation') return isCivilization(p.id) ? 'people' : 'nation';
	if (p.entity === 'organization') return 'organization';
	if (p.entity === 'tribe') return 'tribe';
	if (p.entity === 'group') return 'group';
	if (p.entity === 'clan') return 'clan';
	if (p.entity === 'concept') return 'concept';
	if (p.entity === 'sword' || p.entity === 'instrument' || p.entity === 'clothing' || p.entity === 'relic')
		return 'object';
	if (p.entity === 'culture') return 'culture';
	if (p.entity === 'animal') return 'animal';
	if (p.entity === 'flower') return 'flower';
	if (p.entity === 'relationship') return 'relationship';
	if (p.entity === 'event') return 'event';
	if (p.entity === 'language') return 'language';
	return 'other';
}

/** Which Objects shelf a profile sits on — null outside swords / instruments / clothing / relics. */
export function objectKindOf(p: Person): ObjectKind | null {
	if (
		p.entity === 'sword' ||
		p.entity === 'instrument' ||
		p.entity === 'clothing' ||
		p.entity === 'relic'
	)
		return p.entity;
	return null;
}

/** Secondary chip under a category — only some kinds publish a row. */
export type WikiSubSpec = { id: string; en: string; ko: string; icon?: string; /** A picture in place of the icon (a flag). */ img?: string };

const GENERAL_RE =
	/\b(General|Marshal|Commander|Admiral|Guardian|대장군|장군|대막리지|막리지|도독|병마|원수|총관)\b/i;
/** Title matches a command, but the record is an attendant or a monk, not a warrior. */
const NOT_WARRIOR = new Set(['dosuryu', 'ongunhae', 'dochim']);
const MONK_RE = /\b(Monk|Abbot|Priest|Nun|법사|승려|화상|대사|스님|比丘|沙門|沙弥)\b/i;
const NOBLE_RE =
	/\b(Prince|Princess|Lord|Lady|Duke|Marquis|Count|Queen Consort|King Consort|Empress Dowager|Galmunwang|True Bone|Sacred Bone|진골|성골|대감|왕자|공주|태자)\b/i;

export type CharacterRole = 'monarch' | 'general' | 'noble' | 'monk' | 'hojok' | 'other';

/**
 * Castle lords of the later age — the peninsula’s warlords.
 * They hold a town and lend men. They are not yet kings.
 */
const HOJOK = new Set(['yanggil', 'ajagae', 'gihwon', 'wangryung', ...HOJOK_LORD_IDS]);

/**
 * Later / side crowns that sit on the Characters → Other shelf (Wang Gun, Gung Ye,
 * Kyun Hwon, Dae Joyoung, Choi Ri, Song Yang…), not among the Samhan king-lists.
 */
const SIDE_MONARCH = new Set([
	'wanggun',
	'songyang',
	'kyunhwon',
	'gungye',
	'daejoyoung',
	'choiri'
]);

/** Mortal characters, plus demigod founders who wear a crown (Hyukgosé, Jumong, Dangun). */
export function onCharacterShelf(p: Person): boolean {
	const k = kindOf(p);
	return k === 'character' || (k === 'god' && p.godTier === 'demigod');
}

/** Role bucket for the Characters sub-chips. */
export function characterRoleOf(p: Person): CharacterRole {
	if (!onCharacterShelf(p)) return 'other';
	if (HOJOK.has(p.id)) return 'hojok';
	if (SIDE_MONARCH.has(p.id)) return 'other';
	if (isMonarch(p)) return 'monarch';
	if (powerOf(p) != null) return 'general';
	const hay = [titleOf(p), ...(p.career ?? []).map((c) => c.title)].filter(Boolean).join(' ');
	if (!NOT_WARRIOR.has(p.id) && GENERAL_RE.test(hay)) return 'general';
	if (MONK_RE.test(hay)) return 'monk';
	if (NOBLE_RE.test(hay)) return 'noble';
	return 'other';
}

/**
 * Group shelf. Positions are offices that pass from hand to hand
 * (Grand Commander, Chancellor, Marshal). Myth is the divine and founding
 * casts. Everything else the chronicle keeps together is historical.
 */
export type GroupShelf = 'historical' | 'myth' | 'position';

const POSITION_GROUPS = new Set([
	'fivecommanders',
	'grandcommanders',
	'supremecommanders',
	'chancellors',
	'highcouncillors',
	'primeministers',
	'marshals',
	'nineheadmen'
]);

const MYTH_GROUPS = new Set([
	'caverngoddesses',
	'pantheon',
	'realmgods',
	'newrealmgods',
	'threegreatgods',
	'lifegods',
	'deathgods',
	'grimreapers',
	'divinewarriors',
	'divineministers',
	'foundingsix',
	'threefounders',
	'greatwomen',
	'fivechieftains'
]);

export function groupShelfOf(p: Person): GroupShelf {
	if (POSITION_GROUPS.has(p.id)) return 'position';
	if (MYTH_GROUPS.has(p.id)) return 'myth';
	return 'historical';
}

export type ConceptKindId = 'idiom' | 'idea' | 'era' | 'alliance' | 'figure' | 'belief' | 'game' | 'slogan';

export function conceptKindOf(p: Person): ConceptKindId {
	if (p.conceptKind === 'idiom' || p.id.startsWith('phrase-')) return 'idiom';
	if (
		p.conceptKind === 'era' ||
		p.conceptKind === 'alliance' ||
		p.conceptKind === 'figure' ||
		p.conceptKind === 'belief' ||
		p.conceptKind === 'game' ||
		p.conceptKind === 'slogan'
	) {
		return p.conceptKind;
	}
	return 'idea';
}

/** Alliance / idiom stay in the data for story links; the wiki index hides them. */
export function isWikiHiddenConcept(p: Person): boolean {
	// Named blades live inside their kind's entry (Gorikal, Dao, Jian…) as 3D examples.
	if (p.entity === 'sword') return true;
	if (p.entity !== 'concept') return false;
	const kind = conceptKindOf(p);
	return kind === 'alliance' || kind === 'idiom';
}

export type IdeaFaithId = NonNullable<Person['ideaFaith']>;

/** Faith shelf for Ideas — Musok rites vs sutra-side concepts, etc. */
export const IDEA_FAITH_SECTIONS: readonly {
	id: IdeaFaithId | 'other';
	en: string;
	ko: string;
	sub: string;
}[] = [
	{ id: 'musok', en: 'Musok', ko: '무속', sub: 'Gȧaps, Gŭt, and the seals of the peninsula' },
	{ id: 'buddhism', en: 'Buddhism', ko: '불교', sub: 'Ilsim, the Precepts, the sutra road' },
	{ id: 'daoism', en: 'Daoism', ko: '도교', sub: '' },
	{ id: 'confucianism', en: 'Confucianism', ko: '유교', sub: '' },
	{ id: 'christianity', en: 'Christianity', ko: '기독교', sub: '' },
	{ id: 'chundo', en: 'Chundo', ko: '천도', sub: '' },
	{ id: 'other', en: 'Ideas', ko: '생각', sub: 'Unshelved concepts' }
];

export function ideaFaithOf(p: Person): IdeaFaithId | 'other' {
	return p.ideaFaith ?? 'other';
}

/** KFA Ideas filter: keep Samhan-age ideas; exclude TGK (e.g. Three Great Sins). */
export function isKfaIdea(p: Person): boolean {
	return conceptKindOf(p) === 'idea' && p.ideaBook !== 'tgk';
}

/** Sub-filter chips that only appear for certain categories. */
export const WIKI_SUBS: Partial<Record<WikiKind, readonly WikiSubSpec[]>> = {
	character: [
		{ id: 'monarch', en: 'Monarchs', ko: '군주', icon: 'crown' },
		{ id: 'general', en: 'Warriors', ko: '무사', icon: 'swords' },
		{ id: 'hojok', en: 'Hojok', ko: '호족', icon: 'fort' },
		{ id: 'noble', en: 'Nobles', ko: '귀족', icon: 'diamond' },
		{ id: 'monk', en: 'Monks', ko: '승려', icon: 'self_improvement' },
		{ id: 'other', en: 'Others', ko: '그 밖', icon: 'person' }
	],
	language: LANGUAGE_SHELVES.map((l) => ({ id: l.id, en: l.en, ko: l.ko, icon: l.icon })),
	god: [
		{ id: 'S', en: 'Tier S', ko: 'S', icon: 'star' },
		{ id: 'I', en: 'Tier I', ko: 'I', icon: 'star' },
		{ id: 'II', en: 'Tier II', ko: 'II', icon: 'star' },
		{ id: 'III', en: 'Tier III', ko: 'III', icon: 'star' },
		{ id: 'IV', en: 'Tier IV', ko: 'IV', icon: 'star' },
		{ id: 'demigod', en: 'Demigods', ko: '반신', icon: 'brightness_alert' },
		{ id: 'other', en: 'Other', ko: '그 밖', icon: 'public' }
	],
	people: [
		{ id: 'peoples', en: 'Ten Peoples', ko: '열국', icon: 'public' },
		{ id: 'north', en: 'Northern band', ko: '북쪽', icon: 'forest' },
		{ id: 'wa', en: 'Yamato fringe', ko: '왜의 변방', icon: 'cruelty_free' },
		{ id: 'other', en: 'Other tribes', ko: '그 밖', icon: 'groups' }
	],
	concept: [
		{ id: 'belief', en: 'Beliefs', ko: '신앙', icon: 'candle' },
		{ id: 'era', en: 'Eras', ko: '시대', icon: 'history' },
		{ id: 'figure', en: 'Figures', ko: '인물', icon: 'person_pin' },
		{ id: 'game', en: 'Games', ko: '놀이', icon: 'casino' },
		{ id: 'slogan', en: 'Slogans', ko: '구호', icon: 'campaign' },
		{ id: 'idea', en: 'Ideas', ko: '제도·사상', icon: 'lightbulb' },
		{ id: 'idea-kfa', en: 'KFA Ideas', ko: 'KFA 사상', icon: 'auto_stories' }
	],
	place: [
		{ id: 'city', en: 'Cities', ko: '도시', icon: 'location_city' },
		{ id: 'building', en: 'Buildings', ko: '건물', icon: 'temple_buddhist' },
		{ id: 'nature', en: 'Nature', ko: '자연', icon: 'landscape' },
		{ id: 'room', en: 'Rooms', ko: '방', icon: 'meeting_room' },
		{ id: 'other', en: 'Other', ko: '그 밖', icon: 'place' }
	],
	nation: [
		{ id: 'near', en: 'Near Lands', ko: '옆나라', icon: 'near_me' },
		{ id: 'far', en: 'Far Lands', ko: '먼나라', icon: 'travel_explore' },
		{ id: 'other', en: 'Other', ko: '그 밖', icon: 'flag' }
	],
	tribe: [
		{ id: 'north', en: 'Northern band', ko: '북쪽', icon: 'forest' },
		{ id: 'wa', en: 'Yamato fringe', ko: '왜의 변방', icon: 'cruelty_free' }
	],
	object: [
		{ id: 'sword', en: 'Swords', ko: '칼', icon: 'swords' },
		{ id: 'instrument', en: 'Instruments', ko: '악기', icon: 'music_note' },
		{ id: 'clothing', en: 'Clothing', ko: '옷과 관', icon: 'checkroom' },
		{ id: 'relic', en: 'Relics', ko: '유물', icon: 'diamond' }
	],
	culture: [
		{ id: 'hair', en: 'Hair & body', ko: '머리와 몸', icon: 'face' },
		{ id: 'dress', en: 'Dress', ko: '옷차림', icon: 'checkroom' },
		{ id: 'arms', en: 'Arms', ko: '무기', icon: 'swords' },
		{ id: 'role', en: 'Callings', ko: '직분', icon: 'military_tech' },
		{ id: 'rite', en: 'Rites', ko: '제의', icon: 'candle' },
		{ id: 'myth', en: 'Myths', ko: '신화', icon: 'egg' },
		{ id: 'site', en: 'Sacred ground', ko: '성소', icon: 'landscape' },
		{ id: 'custom', en: 'Customs', ko: '풍속', icon: 'diversity_1' },
		{ id: 'home', en: 'House & table', ko: '살림', icon: 'cottage' },
		{ id: 'music', en: 'Music', ko: '악기', icon: 'music_note' },
		{ id: 'relic', en: 'Relics', ko: '유물', icon: 'diamond' },
		{ id: 'belief', en: 'Beliefs', ko: '신앙', icon: 'temple_buddhist' },
		{ id: 'game', en: 'Games', ko: '놀이', icon: 'casino' },
		{ id: 'idea', en: 'Ideas', ko: '제도·사상', icon: 'lightbulb' },
		{ id: 'era', en: 'Eras', ko: '시대', icon: 'history' },
		{ id: 'figure', en: 'Figures', ko: '인물', icon: 'person_pin' },
		{ id: 'slogan', en: 'Slogans', ko: '구호', icon: 'campaign' },
		{ id: 'origin-korea', en: 'Korean', ko: '한국', img: '/crest_musok.svg' },
		{ id: 'origin-china', en: 'Chinese', ko: '중국', img: '/flag_tang.svg' },
		{ id: 'origin-japan', en: 'Japanese', ko: '일본', img: '/flag_wa.svg' }
	],
	flower: [
		{ id: 'revive', en: 'Resurrection', ko: '환생', icon: 'spa' },
		{ id: 'curse', en: 'Curse blooms', ko: '주화', icon: 'local_fire_department' },
		{ id: 'life', en: 'Life', ko: '생명', icon: 'favorite' }
	],
	group: [
		{ id: 'historical', en: 'Historical', ko: '역사', icon: 'history' },
		{ id: 'myth', en: 'Myth', ko: '신화', icon: 'temple_buddhist' },
		{ id: 'position', en: 'Positions', ko: '직위', icon: 'military_tech' }
	],
	relationship: [
		{ id: 'romance', en: 'Romance', ko: '연인', icon: 'favorite' },
		{ id: 'spouse', en: 'Married', ko: '부부', icon: 'join_inner' },
		{ id: 'friend', en: 'Friends', ko: '벗', icon: 'handshake' },
		{ id: 'ally', en: 'Allies', ko: '동지', icon: 'shield' },
		{ id: 'mentor', en: 'Mentor', ko: '스승과 제자', icon: 'menu_book' },
		{ id: 'rival', en: 'Rivals', ko: '라이벌', icon: 'swords' },
		{ id: 'enemy', en: 'Enemies', ko: '원수', icon: 'skull' },
		{ id: 'liege', en: 'Lord & Servant', ko: '주군과 신하', icon: 'crown' },
		{ id: 'parent', en: 'Parent & Child', ko: '부모와 자식', icon: 'family_restroom' },
		{ id: 'sibling', en: 'Siblings', ko: '형제자매', icon: 'group' },
		{ id: 'family', en: 'Family', ko: '가족', icon: 'home' }
	],
	event: [
		{ id: 'three-kingdoms', en: 'Three Kingdoms Wars', ko: '삼국 전쟁', icon: 'swords' },
		{ id: 'goguryeo-tang', en: 'Goguryeo–Tang War', ko: '고구려·당 전쟁', icon: 'fort' },
		{ id: 'go-baek', en: 'Go–Baek Alliance War', ko: '고·백 동맹', icon: 'handshake' },
		{ id: 'alliance', en: 'Silla–Tang Alliance War', ko: '나당 동맹 전쟁', icon: 'groups' },
		{ id: 'silla-tang', en: 'Silla–Tang War', ko: '나당전쟁', icon: 'sailing' }
	]
};

export function wikiSubsOf(kind: WikiKind | 'all'): readonly WikiSubSpec[] {
	if (kind === 'all') return [];
	return WIKI_SUBS[kind] ?? [];
}

/** How a shelf is arranged. `default` keeps that shelf’s own order. */
export type WikiSortId = 'default' | 'nation' | 'year' | 'power' | 'episodes' | 'tiers' | 'beauty';

export type WikiSortSpec = { id: WikiSortId; en: string; ko: string };

const SORT_NATION: WikiSortSpec = { id: 'nation', en: 'Nation', ko: '나라' };

/**
 * Sort chips per category. Nation where the entries belong to a country.
 * Year where they are dated and are not a country list themselves.
 */
export const WIKI_SORTS: Partial<Record<WikiKind | 'all', readonly WikiSortSpec[]>> = {
	all: [
		{ id: 'default', en: 'Category', ko: '분류' },
		SORT_NATION
	],
	character: [
		{ id: 'default', en: 'Episodes', ko: '등장' },
		SORT_NATION,
		{ id: 'beauty', en: 'Beauty', ko: '미모' }
	],
	god: [
		{ id: 'default', en: 'Realm', ko: '계' },
		SORT_NATION
	],
	place: [
		{ id: 'default', en: 'Kind', ko: '종류' },
		SORT_NATION
	],
	people: [
		{ id: 'default', en: 'Shelf', ko: '선반' },
		SORT_NATION
	],
	organization: [
		{ id: 'default', en: 'Relevance', ko: '중요도' },
		SORT_NATION
	],
	group: [
		{ id: 'default', en: 'Shelf', ko: '선반' },
		SORT_NATION
	],
	clan: [
		{ id: 'default', en: 'Members', ko: '인원' },
		SORT_NATION
	],
	object: [
		{ id: 'default', en: 'Kind', ko: '종류' },
		SORT_NATION
	],
	culture: [
		{ id: 'default', en: 'Kind', ko: '종류' },
		SORT_NATION
	],
	animal: [
		{ id: 'default', en: 'Relevance', ko: '중요도' },
		SORT_NATION
	],
	relationship: [
		{ id: 'default', en: 'Relevance', ko: '중요도' },
		SORT_NATION
	],
	concept: [
		{ id: 'default', en: 'Shelf', ko: '선반' },
		{ id: 'year', en: 'Year', ko: '연대' }
	],
	nation: [
		{ id: 'default', en: 'Relevance', ko: '중요도' },
		{ id: 'year', en: 'Founded', ko: '건국' }
	],
	event: [
		{ id: 'default', en: 'Category', ko: '분류' },
		{ id: 'year', en: 'Chronological', ko: '연대' }
	]
};

const GENERAL_SORTS: readonly WikiSortSpec[] = [
	{ id: 'tiers', en: 'Tiers', ko: '등급' },
	{ id: 'power', en: 'Power', ko: '전력' },
	{ id: 'nation', en: 'Kingdom', ko: '나라' },
	{ id: 'episodes', en: 'Episodes', ko: '등장' },
	{ id: 'beauty', en: 'Beauty', ko: '미모' }
];

/** Sorts a category offers. Warriors add a power ranking and a kingdom grouping. */
export function wikiSortsOf(kind: WikiKind | 'all', sub: string | 'all' = 'all'): readonly WikiSortSpec[] {
	if (kind === 'character' && sub === 'general') return GENERAL_SORTS;
	return WIKI_SORTS[kind] ?? [];
}

const CHARACTER_SORTS = new Set<string>(['default', 'nation', 'power', 'episodes', 'tiers', 'beauty']);

export function isWikiSort(
	kind: WikiKind | 'all',
	id: string,
	sub: string | 'all' = 'all'
): id is WikiSortId {
	if (kind === 'character' && CHARACTER_SORTS.has(id)) return true;
	return wikiSortsOf(kind, sub).some((s) => s.id === id);
}

/**
 * Field rank out of 100. Unlisted names are not ranked.
 * Li Shimin is the ceiling. The 95–99 band is one fighter per kingdom, plus him.
 * Tang commanders sit at 90, except Xue. Abe is 92; Kazuraki, the prince who sent the fleet, is 93.
 * Hwarang who have seen a field are ranked with them. Sadaham is 80 because he was still a boy.
 * Restoration captains sit in the 60s and 80s.
 */
const GENERAL_POWER: Record<string, number> = {
	taizong: 99,
	yushin: 98,
	gyebek: 98,
	gesomun: 97,
	takutsu: 96,
	xuerengui: 95,
	munmu: 94,
	tenji: 93,
	abe: 92,
	munduk: 91,
	sudingfang: 90,
	lishiji: 90,
	liurengui: 90,
	ashinasheer: 90,
	qibiheli: 90,
	zhangsunwuji: 90,
	bidam: 89,
	alchun: 89,
	yangmanchun: 88,
	isabu: 86,
	pumil: 84,
	yunchung: 82,
	boksin: 80,
	yeontaejo: 80,
	sadaham: 80,
	namseng: 78,
	gwanchang: 78,
	sangji: 76,
	sinsunggyeom: 76,
	yugeumpil: 78,
	hongyu: 74,
	daegwanghyun: 70,
	namgun: 76,
	mugwan: 76,
	northcmd: 75,
	bangul: 74,
	gusesa: 74,
	southcmd: 74,
	unsang: 74,
	parksulhui: 73,
	yeonjayu: 73,
	baehyeongyeong: 72,
	pumsuk: 72,
	gwisan: 72,
	chuhang: 72,
	bokjikgyeom: 71,
	goyeonsu: 71,
	sateksangya: 70,
	namsan: 70,
	geochilbu: 70,
	gohyejin: 69,
	wonsul: 68,
	westcmd: 68,
	xuejitou: 66,
	yeonggi: 64,
	yesikjin: 63,
	mojam: 60,
	yomyo: 58
};

/** Martial score out of 100, or undefined when this person is not ranked. */
export function powerOf(p: Person): number | undefined {
	return GENERAL_POWER[p.id];
}

/**
 * Beauty out of 100, by Heewon's word (2026-12-22). Unlisted names are not scored.
 * Chunchu is the ceiling: the Nihon Shoki (647) records him as handsome. His father Yongsu
 * looks like him and has his looks from his mother Dohwa; Bupmin has some of both. Gumil is
 * the best-looking man in Daeya. Dodo is the low end.
 */
const BEAUTY: Record<string, number> = {
	chunchu: 99,
	gumilwife: 96, // Maehwa
	yongsu: 95,
	dohwa: 95,
	munmu: 94, // Bupmin
	yushin: 93,
	munhee: 90,
	sunhwa: 88,
	chunmyung: 86,
	sunduk: 85,
	seohyeon: 85,
	jinduk: 80,
	muryuk: 80,
	gumil: 70,
	dodo: 30
};

/**
 * Claude's estimates for the people Heewon did not name ("use your best judgment", 2026-12-22).
 * Grown-up mortal characters only: no gods, no one who is only a child in the story.
 * Read from each character's face rules and family likeness, inside Heewon's two limits:
 * no man reaches Chunchu's 99, and no one at Daeya passes Gumil's 70.
 * Heewon's scores above always win; move a name up there to make it his.
 */
const BEAUTY_JUDGED: Record<string, number> = {
	// Silla
	mishil: 94,
	bidam: 92, // the same Jinji-hall bone as Chunchu
	sadaham: 90,
	munwang: 89, // "the handsome spare brother"
	manmyung: 87, // Yushin's mother; her face runs in the family
	jehu: 86,
	kimjiso: 85, // Munhee's daughter
	ayang: 84,
	yoseok: 84,
	mugwan: 84,
	inmun: 82,
	jukji: 82,
	cheon: 82,
	begun: 80,
	gaewon: 80,
	gwisan: 80,
	chuhang: 80,
	sukwon: 78, // Biryun
	gildal: 78,
	intae: 78,
	geunrang: 76,
	jigyeong: 76,
	pumil: 76,
	jinheung: 75,
	alchun: 74,
	seonpum: 72,
	nocha: 72,
	geodeuk: 72,
	geomgun: 72,
	sukhuljong: 70,
	gaejimun: 68,
	pumsuk: 68, // Daeya's commander: under Gumil's 70, though his rules file calls him handsome
	jukjuk: 55, // died at Daeya
	gujincheon: 60,
	// Gaya
	heohwangok: 92, // Queen Hu
	talhae: 72,
	guhae: 70,
	// Goguryeo and Nakrang
	nakrangso: 92, // the Princess
	hodong: 91,
	queenwon: 90,
	sosuno: 90,
	yeonwife: 82,
	ansung: 76,
	choiri: 74,
	namseng: 72,
	gesomun: 70,
	namgun: 70,
	munduk: 68,
	namsan: 66,
	mojam: 62,
	yeontaejo: 55,
	// Baekje
	sobi: 88, // Queen Buyeo
	kimi: 86,
	pung: 80,
	kingmu: 80,
	euija: 78,
	gyogi: 78,
	yung: 74,
	gyebek: 72,
	gyeonggeunchogo: 70,
	heungsu: 60,
	dochim: 58,
	sangji: 58,
	seongchung: 55,
	unsang: 55,
	sateksangya: 52,
	yunchung: 50,
	boksin: 50,
	// Tang and Yamato
	wuzetian: 92,
	saimei: 86,
	suiko: 85,
	takutsu: 84,
	tenji: 80,
	xuerengui: 76,
	taizong: 74,
	liurengui: 58,
	abe: 55,
	// the tales
	chunnyun: 94, // the Magistrate: "very attractive", by his rules file
	beknyun: 84,
	swinyun: 82,
	sipnyun: 82,
	chongmyeong: 84, // the Lady of Wisdom
	wongang: 82,
	aejin: 45,
	nopa: 40,
	hogong: 40
};

/** Beauty score out of 100, or undefined when this person is not scored. Heewon's own score wins over an estimate. */
export function beautyOf(p: Person): number | undefined {
	return BEAUTY[p.id] ?? BEAUTY_JUDGED[p.id];
}

/** True when the beauty score is Claude's estimate, not one Heewon gave. */
export function beautyIsEstimate(p: Person): boolean {
	return BEAUTY[p.id] == null && BEAUTY_JUDGED[p.id] != null;
}

/** Most beautiful first. Unscored names follow, then by name. */
export function compareByBeauty(a: Person, b: Person): number {
	const pa = beautyOf(a) ?? -1;
	const pb = beautyOf(b) ?? -1;
	if (pa !== pb) return pb - pa;
	return compareNames(a, b);
}

/** Strongest first. Unranked names follow, then by name. */
export function compareByPower(a: Person, b: Person): number {
	const pa = powerOf(a) ?? -1;
	const pb = powerOf(b) ?? -1;
	if (pa !== pb) return pb - pa;
	return compareNames(a, b);
}

/** Elite 95–99 sits alone; everything else falls into ordinary decades. */
function powerBandOf(score: number): number {
	if (score >= 95) return 95;
	return Math.floor(score / 10) * 10;
}

function powerBandTitle(tier: number, ko: boolean): { title: string; subtitle: string } {
	if (tier < 0) return { title: ko ? '미정' : 'Unranked', subtitle: '' };
	if (tier === 95) {
		return {
			title: '95–99',
			subtitle: ko ? '나라마다 하나, 그리고 이세민' : 'One from each kingdom, and Li Shimin'
		};
	}
	if (tier === 90) {
		return { title: ko ? '90대' : '90s', subtitle: '90–94' };
	}
	return {
		title: ko ? `${tier}대` : `${tier}s`,
		subtitle: `${tier}–${tier + 9}`
	};
}

/** Decade bands, strongest first. 95–99 is its own shelf above the ordinary 90s. */
export function groupByPowerTier(
	entries: Person[],
	ko = false
): { key: string; title: string; subtitle: string; items: Person[] }[] {
	const buckets = new Map<number, Person[]>();
	for (const p of [...entries].sort(compareByPower)) {
		const score = powerOf(p);
		const tier = score == null ? -1 : powerBandOf(score);
		const list = buckets.get(tier);
		if (list) list.push(p);
		else buckets.set(tier, [p]);
	}
	return [...buckets.keys()]
		.sort((a, b) => b - a)
		.map((tier) => {
			const { title, subtitle } = powerBandTitle(tier, ko);
			return { key: `tier-${tier}`, title, subtitle, items: buckets.get(tier) ?? [] };
		});
}

const NEAR_IDS = new Set<string>(LAND_RINGS.near.ids);
const FAR_IDS = new Set<string>(LAND_RINGS.far.ids);
const NEAR_POLITIES = new Set(LAND_RINGS.near.ids.flatMap((id) => [...(POLITIES_OF[id] ?? [])]));
const FAR_POLITIES = new Set(LAND_RINGS.far.ids.flatMap((id) => [...(POLITIES_OF[id] ?? [])]));

/** Whether a profile matches the active category sub-chip. */
export function matchesWikiSub(p: Person, kind: WikiKind | 'all', sub: string | 'all'): boolean {
	if (sub === 'all' || kind === 'all') return true;
	switch (kind) {
		case 'character':
			// A crown keeps the monarch chip. A score still puts him on Warriors.
			if (sub === 'general') {
				return characterRoleOf(p) === 'general' || (onCharacterShelf(p) && powerOf(p) != null);
			}
			return characterRoleOf(p) === sub;
		case 'god':
			if (isForeignGod(p)) return sub === 'other';
			if (sub === 'other') return false;
			return rankTierOf(p) === sub;
		case 'people':
			return peopleShelfOf(p) === sub;
		case 'language':
			return p.language?.shelf === sub;
		case 'concept':
			if (sub === 'idea-kfa') return isKfaIdea(p);
			return conceptKindOf(p) === sub;
		case 'place':
			return placeShelfOf(p) === sub;
		case 'nation':
			if (sub === 'near') return NEAR_POLITIES.has(p.id) || NEAR_IDS.has(p.id);
			if (sub === 'far') return FAR_POLITIES.has(p.id) || FAR_IDS.has(p.id);
			if (sub === 'other') {
				return !NEAR_POLITIES.has(p.id) && !FAR_POLITIES.has(p.id) && !NEAR_IDS.has(p.id) && !FAR_IDS.has(p.id);
			}
			return true;
		case 'object':
			return objectKindOf(p) === sub;
		case 'culture':
			if (sub.startsWith('origin-')) return cultureOriginOf(p)?.origin === sub.slice(7);
			return cultureShelfOf(p) === sub;
		case 'flower':
			return flowerKindOf(p) === sub;
		case 'tribe':
			if (sub === 'north') return p.groups?.includes('tribe-north') === true;
			if (sub === 'wa') return p.groups?.includes('tribe-wa') === true;
			return true;
		case 'relationship':
			return tieStages(p).some((stage) => stage.includes(sub as TieKind));
		case 'group':
			return groupShelfOf(p) === sub;
		case 'event':
			return p.event?.war === sub;
		default:
			return true;
	}
}

export function wikiSubCount(kind: WikiKind | 'all', sub: string | 'all'): number {
	const visible = PROFILES.filter((p) => !isWikiHiddenConcept(p));
	if (kind === 'all') return visible.length;
	const pool = visible.filter((p) => onShelf(p, kind));
	if (sub === 'all') return pool.length;
	return pool.filter((p) => matchesWikiSub(p, kind, sub)).length;
}

/** Concepts index: Beliefs / Eras / Figures / Games / Slogans, then Ideas split by faith. */
export function groupConceptShelf(
	entries: Person[],
	ko = false
): { key: string; title: string; subtitle: string; items: Person[] }[] {
	const out: { key: string; title: string; subtitle: string; items: Person[] }[] = [];
	const top: { key: ConceptKindId; en: string; ko: string; sub: string }[] = [
		{
			key: 'belief',
			en: 'Beliefs',
			ko: '신앙',
			sub: 'Musok, the sutras, the Way, the classics, Chundo, a Quaker'
		},
		{ key: 'era', en: 'Eras', ko: '시대', sub: 'Hegemonies and the centuries' },
		{ key: 'figure', en: 'Figures', ko: '인물', sub: 'The ones the prophecy is waiting on' },
		{ key: 'game', en: 'Games', ko: '놀이', sub: 'Gyuku, Baduk, Janggi' },
		{ key: 'slogan', en: 'Slogans', ko: '구호', sub: 'The watchwords of our own age, in seventh-century dress' }
	];
	for (const s of top) {
		const items = entries.filter((p) => conceptKindOf(p) === s.key);
		if (!items.length) continue;
		out.push({
			key: s.key,
			title: ko ? s.ko : s.en,
			subtitle: ko ? '' : s.sub,
			items
		});
	}
	const ideas = entries.filter((p) => conceptKindOf(p) === 'idea');
	for (const faith of IDEA_FAITH_SECTIONS) {
		const items = ideas.filter((p) => ideaFaithOf(p) === faith.id);
		if (!items.length) continue;
		out.push({
			key: `idea-${faith.id}`,
			title: ko ? faith.ko : faith.en,
			subtitle: ko ? '' : faith.sub,
			items
		});
	}
	return out;
}

export function kindLabel(p: Person): string {
	const raw = kindOf(p);
	if (raw === 'relationship') return TIE_META[tieOf(p)].label;
	// Objects and concepts sit on the Culture shelf now, so they wear its label.
	const k = raw === 'object' || raw === 'concept' ? 'culture' : raw;
	return WIKI_KINDS.find((w) => w.id === k)?.label ?? 'Entry';
}

export interface LifespanPart {
	text: string;
	/** The story's own year, not the record's. */
	invented: boolean;
}

/** Born/died as two labelled halves, so invented years can be styled apart. Null when both are unknown. */
export function lifespanParts(p: Person): { approx: boolean; born: LifespanPart; died: LifespanPart } | null {
	if (p.born == null && p.died == null) return null;
	const f = (n?: number) => (n == null ? '?' : n < 0 ? `${-n} BCE` : `${n}`);
	return {
		approx: !!p.bornApprox,
		born: { text: f(p.born), invented: p.born != null && !!p.bornInvented },
		died: { text: f(p.died), invented: p.died != null && !!p.diedInvented }
	};
}

/** Format born/died as a year span, or empty when unknown. Nations/places: founding–fall. */
export function lifespanOf(p: Person): string {
	const parts = lifespanParts(p);
	if (!parts) return '';
	return `${parts.approx ? 'c. ' : ''}${parts.born.text} – ${parts.died.text}`;
}

export function formatYear(year: number | undefined | null): string {
	if (year == null) return '—';
	return year < 0 ? `${-year} BCE` : String(year);
}

/** Resolved end year: explicit `to`, else death when the post is open-ended. */
function careerEndYear(office: CareerOffice, died?: number): number | undefined {
	return office.to ?? died;
}

/** Year span for a CV row — `668–673`, `654–`, `–649`, or `—`. */
export function careerYearsOf(office: CareerOffice, died?: number): string {
	const from = office.from;
	const to = careerEndYear(office, died);
	if (from == null && to == null) return '—';
	if (from != null && to != null && from === to) return formatYear(from);
	if (from != null && to != null) return `${formatYear(from)}–${formatYear(to)}`;
	if (from != null) return `${formatYear(from)}–`;
	return `–${formatYear(to)}`;
}

/**
 * Reign years for a monarch card pill — from the throne career row, else a
 * crowned stage’s `from` / `until`, closing on death when the end is open.
 */
export function reignYearsOf(p: Person): string {
	const office = reignAt(p);
	if (office && (office.from != null || office.to != null)) {
		const span = careerYearsOf(office, p.died);
		return span === '—' ? '' : span;
	}
	const crowned = (p.stages ?? []).find(
		(s) =>
			!s.lookOnly &&
			s.from != null &&
			!!s.title &&
			/\b(King|Queen|Emperor|Empress|Khagan|sovereign|왕|여왕|황제|황후|천황|태왕)\b/i.test(
				`${s.title} ${s.name ?? ''}`
			)
	);
	if (crowned?.from != null) {
		const to = crowned.until != null ? crowned.until - 1 : p.died;
		if (to == null) return `${formatYear(crowned.from)}–`;
		if (to === crowned.from) return formatYear(crowned.from);
		return `${formatYear(crowned.from)}–${formatYear(to)}`;
	}
	return '';
}

/** Age span from `born` + years; null when birth year is unknown. Callers skip this for nations/places. */
export function careerAgesOf(
	office: CareerOffice,
	born?: number,
	died?: number
): string | null {
	if (born == null) return null;
	const fromY = office.from;
	const toY = careerEndYear(office, died);
	const a0 = fromY != null ? fromY - born : null;
	const a1 = toY != null ? toY - born : null;
	if (a0 == null && a1 == null) return null;
	if (a0 != null && a1 != null) return a0 === a1 ? `${a0}` : `${a0}–${a1}`;
	if (a0 != null) return `${a0}–`;
	return `–${a1}`;
}

/** Bonds that mention this person (or the bond itself if looking at a relationship). */
export function bondsFor(id: string): Person[] {
	return PROFILES.filter(
		(p) => p.entity === 'relationship' && p.between?.includes(id)
	);
}

/** Place ids locked on a relationship (`placeId` may be one or many). */
export function placeIdsOf(p: Person): string[] {
	if (p.placeId == null) return [];
	return Array.isArray(p.placeId) ? p.placeId : [p.placeId];
}

/** Place profiles a relationship is locked to. */
export function bondPlacesOf(p: Person): Person[] {
	return placeIdsOf(p)
		.map((id) => byId.get(id))
		.filter((x): x is Person => !!x && x.entity === 'place');
}

/** Relationships whose locked place is this id. */
export function bondsAtPlace(placeId: string): Person[] {
	return PROFILES.filter((p) => p.entity === 'relationship' && placeIdsOf(p).includes(placeId));
}

/** People on either end of a relationship profile. */
export function betweenPeople(p: Person): Person[] {
	if (!p.between) return [];
	return p.between.map((id) => byId.get(id)).filter((x): x is Person => !!x);
}

/** Nation profile id for a kingdom key (when one exists in the corpus). */
const NATION_BY_KINGDOM: Partial<Record<Person['kingdom'], string>> = {
	silla: 'nation-silla',
	baekje: 'nation-baekje',
	goguryeo: 'nation-goguryeo',
	buyeo: 'nation-buyeo',
	jolbon: 'nation-jolbon',
	tang: 'nation-tang',
	gaya: 'nation-gaya',
	tamla: 'nation-tamla',
	joseon: 'nation-joseon',
	yamato: 'nation-yamato',
	laterbaekje: 'nation-later-baekje',
	taebong: 'nation-taebong',
	goryeo: 'nation-goryeo'
};

/** Nation encyclopedia entry for a kingdom, if present. */
export function nationOf(kingdom: Person['kingdom']): Person | undefined {
	const id = NATION_BY_KINGDOM[kingdom];
	return id ? byId.get(id) : undefined;
}

/** One of the ten human nations (a civilization, not a dynasty’s borders). */
export function isCivilization(id: string): boolean {
	return (CIVILIZATION_IDS as readonly string[]).includes(id);
}

/**
 * Belief concepts are rooted in a civilization (Musok → Samhan / Korea, etc.).
 * Card tags use the civilization’s modern name; the detail page links the period house.
 */
export function originCivilizationOf(p: Person): Person | undefined {
	if (p.conceptKind !== 'belief') return undefined;
	for (const id of p.groups ?? []) {
		if (!isCivilization(id)) continue;
		const civ = byId.get(id);
		if (civ) return civ;
	}
	return undefined;
}

/** Modern country tag for a belief (Korea, China, India, Rome…), bilingual. */
export function originLabelOf(p: Person, lang: 'en' | 'ko' = 'en'): string | undefined {
	const civ = originCivilizationOf(p);
	if (!civ) return undefined;
	if (lang === 'ko') return civ.modernName?.ko || civ.korean || civ.name;
	return civ.modernName?.en || civ.name;
}

/** A civilization's famous people, each with its wiki profile when the chronicle has one. */
export function famousOf(id: string): { famous: Famous; person?: Person }[] {
	if (!isCivilization(id)) return [];
	return FAMOUS_OF[id as CivilizationId].map((famous) => ({
		famous,
		person: famous.id ? byId.get(famous.id) : undefined
	}));
}

/**
 * Cover art for a Ten Peoples card / detail hero: `photo`, else the first
 * installed `/civ/` still, else any still. Kingdoms keep using flags instead.
 */
export function civilizationCoverOf(p: Person): string | undefined {
	if (!isCivilization(p.id)) return undefined;
	const photo = photoOf(p);
	if (photo) return photo;
	const stills = stillsArtOf(p);
	const civ = stills.find((src) => /\/civ\//.test(src));
	return civ ?? stills[0];
}

/** Linked famous faces for a civilization index card (up to four). */
export function famousFacesOf(id: string): Person[] {
	const out: Person[] = [];
	for (const { person } of famousOf(id)) {
		if (!person) continue;
		out.push(person);
		if (out.length >= 4) break;
	}
	return out;
}

/** Polity pages that sit inside a civilization, in reading order. */
export function politiesOf(id: string): Person[] {
	const order = POLITIES_OF[id] ?? [];
	const out: Person[] = [];
	for (const pid of order) {
		const p = byId.get(pid);
		if (p) out.push(p);
	}
	return out;
}

/**
 * Cosmological place for a person (or a realm kingdom key) — not a political nation.
 * Gods keep `kingdom: 'underworld'` / `'other'` for color / chart clustering;
 * the encyclopedia entry is the place (저승, 서천꽃밭, 이승, 하늘나라).
 */
const REALM_PLACE_BY_KINGDOM: Partial<Record<Person['kingdom'], string>> = {
	underworld: 'underworld'
};

const REALM_PLACE_BY_ID: Record<string, string> = {
	sara: 'western_flower_field',
	saradoryeong: 'western_flower_field',
	wongang: 'living_world',
	sobyeol: 'living_world',
	hwanin: 'heaven'
};

export function realmPlaceOf(who: Person | Person['kingdom']): Person | undefined {
	const id =
		typeof who === 'string'
			? REALM_PLACE_BY_KINGDOM[who]
			: (REALM_PLACE_BY_ID[who.id] ?? REALM_PLACE_BY_KINGDOM[who.kingdom]);
	if (!id) return undefined;
	const place = byId.get(id);
	return place?.entity === 'place' ? place : undefined;
}

/** Political kingdoms shown as wiki filter chips — not 저승. */
export function isWikiKingdomChip(kingdom: Person['kingdom']): boolean {
	return kingdom !== 'underworld' && kingdom !== 'other';
}

/** Parent place for a site (`cityId`) — a city, or a realm that contains the site. */
export function parentPlaceOf(p: Person): Person | undefined {
	if (!p.cityId) return undefined;
	const parent = byId.get(p.cityId);
	if (!parent || parent.entity !== 'place') return undefined;
	return parent;
}

/**
 * Non-room places that list this id as `cityId` (city or containing realm): its sites, and the
 * fortresses that belong to it (Radiance Fortress to Surabol).
 */
export function placesInCity(cityId: string): Person[] {
	return PROFILES.filter((p) => p.entity === 'place' && p.placeKind !== 'room' && p.cityId === cityId).sort(compareWikiEntries);
}

/** Interiors (`placeKind: 'room'`) nested under a city. */
export function roomsInCity(cityId: string): Person[] {
	return PROFILES.filter(
		(p) => p.entity === 'place' && p.placeKind === 'room' && p.cityId === cityId
	).sort(compareWikiEntries);
}

/** Fortress / capital cities belonging to a kingdom. */
export function citiesOfKingdom(kingdom: Person['kingdom']): Person[] {
	return PROFILES.filter(
		(p) => p.entity === 'place' && p.placeKind === 'city' && p.kingdom === kingdom
	).sort(compareWikiEntries);
}

/**
 * Accent hex chips only for Characters (incl. Gods) and Nations / Kingdoms.
 * Places, cities, orgs, clans, concepts, relationships omit them.
 */
export function showsWikiAccent(p: Person): boolean {
	const k = kindOf(p);
	return k === 'character' || k === 'god' || k === 'nation' || k === 'people';
}

export type FamilyLink = { role: string; person: Person };

/**
 * Family rows for the infobox: explicit `family` first; otherwise kin bonds,
 * then love bonds as Spouse.
 */
export function familyOf(p: Person): FamilyLink[] {
	if (p.family?.length) {
		const rows: FamilyLink[] = [];
		const seen = new Set<string>();
		for (const f of p.family) {
			const person = byId.get(f.id);
			if (!person || seen.has(person.id)) continue;
			seen.add(person.id);
			rows.push({ role: f.role, person });
		}
		return rows;
	}

	const seen = new Set<string>();
	const rows: FamilyLink[] = [];
	const push = (role: string, other: Person) => {
		if (other.id === p.id || seen.has(other.id)) return;
		seen.add(other.id);
		rows.push({ role, person: other });
	};

	for (const bond of bondsFor(p.id)) {
		if (bond.bond !== 'kin') continue;
		for (const other of betweenPeople(bond)) {
			push(bond.title ?? 'Kin', other);
		}
	}
	for (const bond of bondsFor(p.id)) {
		if (bond.bond !== 'love') continue;
		for (const other of betweenPeople(bond)) {
			push('Spouse', other);
		}
	}
	return rows;
}

/** All clan entity ids on a person (`clan` + `clans`). */
export function clanIdsOf(p: Person): string[] {
	const ids: string[] = [];
	const seen = new Set<string>();
	for (const raw of [p.clan, ...(p.clans ?? [])]) {
		const id = raw?.trim();
		if (!id || seen.has(id)) continue;
		seen.add(id);
		ids.push(id);
	}
	return ids;
}

/** Clan encyclopedia entries for every affiliation. */
export function clanEntriesOf(p: Person): Person[] {
	const rows: Person[] = [];
	for (const id of clanIdsOf(p)) {
		const c = byId.get(id);
		if (c && c.entity === 'clan') rows.push(c);
	}
	return rows;
}

/** Era-primary clan label; modern `korean` gloss in parentheses when set. */
export function clanLabelOf(entry: Person): string {
	const era = nameOf(entry);
	const modern = entry.korean?.trim();
	return modern ? `${era} (${modern})` : era;
}

/**
 * Clan / house line for the infobox. Resolves clan entity ids to a display
 * label; otherwise keeps free text or light surname inference.
 */
export function clanOf(p: Person): string | undefined {
	const entries = clanEntriesOf(p);
	if (entries.length) {
		return entries.map(clanLabelOf).join(' · ');
	}
	if (p.clan?.trim()) return p.clan.trim();
	const hay = [p.name, p.korean, ...(p.aliases ?? [])].filter(Boolean).join(' ');
	if (/\bSatek\b/i.test(hay) || /사택/.test(hay)) return 'Satek (사택)';
	if (/\bGwishil\b/i.test(hay) || /귀실/.test(hay)) return 'Gwishil (귀실)';
	// Buyeo before Yeon: Prince Yun / 부여연 must not infer Goguryeo’s Yeon (淵) clan.
	if (/\bBuyeo\b/i.test(hay) || /부여|扶餘/.test(hay)) return 'Buyeo royal house (부여)';
	if (/\bYeon\b/i.test(hay) || /연개|淵蓋|淵男/.test(hay)) return 'Yeon (연 / 淵)';
	if (/\bKim\b/i.test(hay) || /^김/.test(p.korean ?? '') || /김[가-힣]/.test(hay)) {
		if (p.kingdom === 'silla') return 'Kim (김)';
	}
	return undefined;
}

/** Key events in year order; an undated beat keeps the slot it was written in. */
export function chronological(events: Person['events']): NonNullable<Person['events']> {
	if (!events?.length) return [];
	const dated = events.filter((e) => e.year != null).sort((a, b) => a.year! - b.year!);
	let next = 0;
	return events.map((e) => (e.year == null ? e : dated[next++]));
}

export type WikiGenderFilter = 'all' | 'm' | 'f';

/** Wiki portrait / board — painted `ch_*` / `pl_*` / org art, not the gendered stand-in. */
export type WikiArtFilter = 'all' | 'confirmed' | 'missing';

export type WikiFilters = {
	kind: WikiKind | 'all';
	/**
	 * Category sub-chip (`monarch`, `near`, `idiom`, …) or `all`.
	 * Only some kinds publish subs — see `wikiSubsOf`.
	 */
	sub: string | 'all';
	kingdom: Person['kingdom'] | 'all';
	/** Era tag slug (`gen-i`, `joseon`, …) or `all`. */
	tag: string | 'all';
	/**
	 * Chronicle episode `title` from `story.json` / `$lib/story` chapters, or `all`.
	 * Character-only: when set, keeps people who appear in that entry.
	 */
	story: string | 'all';
	/** Mortal / divine gender chip — characters & gods only; unset gender stays in All. */
	gender: WikiGenderFilter;
	/** Characters and gods whose profile portraits include a jougwan. */
	hat: 'all' | 'jougwan';
	/**
	 * Myth layer. Applied on shelves that contain both myth and chronicle
	 * entries (characters, gods, places, groups, and the rest when both exist).
	 */
	myth: 'all' | 'myth';
	/**
	 * `hide` drops articles that give away a later turn.
	 * Omitted means show them.
	 */
	spoil?: 'all' | 'hide';
	/**
	 * `missing` hides entries that already have a painted portrait.
	 * `confirmed` keeps only cutout portraits (transparent PNG). Painted
	 * backgrounds, such as Jachungbi, stay out.
	 */
	art: WikiArtFilter;
	q: string;
	/** King for All / The God King. Characters and nations. */
	series?: 'all' | 'kfa' | 'tgk';
};

const CHART_RANK = new Map(CHART_NODES.map((n) => [n.id, n.rank as number]));
const CHART_ERA = new Map(CHART_NODES.map((n) => [n.id, n.era]));

/** A run of prose; `id` marks a wiki link to that profile. */
export type WikiSegment = { text: string; id?: string };

/**
 * Wikipedia-style inline links: the first mention of each other profile in
 * `text` becomes a link segment. `selfId` (the page being read) never links.
 */
export function linkSegments(text: string, selfId?: string): WikiSegment[] {
	const segments: WikiSegment[] = [];
	let at = 0;
	for (const hit of aliasHits(text)) {
		if (hit.id === selfId) continue;
		if (hit.index > at) segments.push({ text: text.slice(at, hit.index) });
		segments.push({ text: hit.alias, id: hit.id });
		at = hit.index + hit.alias.length;
	}
	if (at < text.length) segments.push({ text: text.slice(at) });
	return segments;
}

const APPEARANCES = new Map(Object.entries(STORY_FACTS.appearances));

export function appearanceCount(id: string): number {
	return APPEARANCES.get(id) ?? 0;
}

/**
 * How much the chronicle itself cares about this entry.
 * Story appearances dominate; `main` and chart rank follow; a real portrait is a
 * small bump. `Person.weight` is a manual nudge — the ten hells and the mythical
 * western rivers use a large negative so they sort under every spoken name.
 */
export function relevanceScore(p: Person): number {
	let score = appearanceCount(p.id) * 100;
	if (p.main) score += 10_000;
	score += chartRankOf(p) * 50;
	if (hasRealAvatar(p)) score += 5;
	if (typeof p.weight === 'number') score += p.weight;
	return score;
}

const STORY_CAST = new Map(Object.entries(STORY_FACTS.cast).map(([title, ids]) => [title, new Set(ids)]));

/** People, places and groups named inside an episode whose kinds include myth. */
const MYTH_IDS: ReadonlySet<string> = (() => {
	const ids = new Set<string>();
	for (const ch of chapters) {
		for (const entry of ch.entries) {
			if (!entry.kinds?.includes('myth')) continue;
			const cast = STORY_CAST.get(entry.title);
			if (!cast) continue;
			for (const id of cast) ids.add(id);
		}
	}
	return ids;
})();

/**
 * The myth layer: anyone a myth episode names, every god who is not a demigod,
 * and a group whose whole roster is that layer.
 */
/** An article whose text gives away who inherits a court, or is flagged as one. */
export function isSpoilerProfile(p: Person): boolean {
	return p.spoiler === true;
}

export function isMythProfile(p: Person): boolean {
	if (MYTH_IDS.has(p.id)) return true;
	if (p.entity === 'god' && p.godTier !== 'demigod') return true;
	if (p.entity === 'group') {
		const members = groupMembersOf(p.id);
		return members.length > 0 && members.every((m) => m.entity === 'god' || MYTH_IDS.has(m.id));
	}
	return false;
}

/** Distinct episodes a person appears in. Not the mention-weighted `appearanceCount`. */
const EPISODE_COUNTS: Map<string, number> = (() => {
	const counts = new Map<string, number>();
	for (const set of STORY_CAST.values()) {
		for (const id of set) counts.set(id, (counts.get(id) ?? 0) + 1);
	}
	return counts;
})();

export function episodeCount(id: string): number {
	return EPISODE_COUNTS.get(id) ?? 0;
}

/**
 * Ids that appear in at least one main-timeline episode (not a whole-entry
 * flashback, not a myth chapter). Chart `present` / `past` / `myth` wins when
 * the person is on the relationship chart.
 */
const PRESENT_FROM_STORY: ReadonlySet<string> = (() => {
	const ids = new Set<string>();
	for (const ch of chapters) {
		for (const entry of ch.entries) {
			if (isFlashEntry(entry)) continue;
			if (entry.kinds?.includes('myth')) continue;
			const cast = STORY_CAST.get(entry.title);
			if (!cast) continue;
			for (const id of cast) ids.add(id);
		}
	}
	return ids;
})();

const PRESENT_TAGS = new Set(['gen-i', 'gen-ii', 'gen-iii']);
const FLASHBACK_TAGS = new Set(['founders', 'legends', 'joseon', 'l3k']);

/**
 * Active in the present chronicle vs flashback / myth only.
 * Used on compressed character tiles: bold kingdom for present, monochrome flag for flashback.
 * Chart era wins when set; else wiki generation tags; else main-timeline story cast.
 */
export function isStoryPresent(p: Person): boolean {
	const era = CHART_ERA.get(p.id);
	if (era === 'present') return true;
	if (era === 'past' || era === 'myth') return false;
	const tags = p.tags ?? [];
	if (tags.some((t) => PRESENT_TAGS.has(t))) return true;
	if (tags.some((t) => FLASHBACK_TAGS.has(t))) return false;
	if (isMythProfile(p)) return false;
	return PRESENT_FROM_STORY.has(p.id);
}

export type StoryFilterOption = { id: string; label: string; count: number };

/** Episodes with at least one character, in chronicle reading order. */
export const STORY_FILTER_OPTIONS: StoryFilterOption[] = (() => {
	const opts: StoryFilterOption[] = [];
	for (const ch of chapters) {
		for (const entry of ch.entries) {
			const set = STORY_CAST.get(entry.title);
			if (!set?.size) continue;
			let count = 0;
			for (const id of set) {
				const p = byId.get(id);
				if (p && kindOf(p) === 'character') count++;
			}
			if (!count) continue;
			opts.push({ id: entry.title, label: entry.title, count });
		}
	}
	return opts;
})();

function chartRankOf(p: Person): number {
	return CHART_RANK.get(p.id) ?? 0;
}

export function hasRealAvatar(p: Person): boolean {
	const art = avatarOf(p);
	return !!art && !isPlaceholderArt(art);
}

const CONFIRMED_PORTRAITS = new Set(confirmedPortraits);

/** A cutout on a clear ground. Opaque plates and photographs are not confirmed. */
export function hasConfirmedAvatar(p: Person): boolean {
	const art = avatarOf(p);
	if (!art || isPlaceholderArt(art)) return false;
	const path = art.split('?')[0] ?? art;
	return CONFIRMED_PORTRAITS.has(path);
}

/** Lower = more important. Unranked gods/mortals share the last bucket. */
const GOD_TIER_RANK: Record<GodTier | 'unranked', number> = {
	S: 0,
	I: 1,
	II: 2,
	III: 3,
	IV: 4,
	demigod: 5,
	unranked: 6
};

/** The class tier a god sits in: from the grade on their staff card, else their own `godTier`. */
export function rankTierOf(p: Person): GodTier | 'unranked' {
	const card = godCardOf(p);
	return card ? tierOfGrade(card.grade) : (p.godTier ?? 'unranked');
}

export function godTierRank(p: Person): number {
	return GOD_TIER_RANK[p.godTier ?? 'unranked'] ?? GOD_TIER_RANK.unranked;
}

export function godTierLabel(tier: GodTier): { short: string; en: string; hint: string } {
	switch (tier) {
		case 'S':
			return { short: 'S', en: 'Class S', hint: 'Creator — Hannim, above the Three Realms' };
		case 'I':
			return { short: 'I', en: 'Class I · Lords', hint: 'Sovereign of one of the Three Realms (삼계)' };
		case 'II':
			return { short: 'II', en: 'Class II · Domains', hint: 'Broad domain under a realm lord' };
		case 'III':
			return { short: 'III', en: 'Class III · Roles', hint: 'Office or function — reaper, gate, moon…' };
		case 'IV':
			return { short: 'IV', en: 'Class IV · Particulars', hint: 'God of a specific place or shrine' };
		case 'demigod':
			return { short: '½', en: 'Demigod', hint: 'Semi-divine founder or heaven-touched' };
	}
}

/** Three Realms card border — life red, death blue, western heavens green. */
export type PantheonSide = 'life' | 'death' | 'flower' | 'heaven' | 'all';

export const PANTHEON_SIDE_COLORS: Record<Exclude<PantheonSide, 'all'>, string> = {
	life: '#C94040',
	death: '#3B6FBF',
	flower: '#2F9B6A',
	heaven: '#E8C873'
};

/** Explicit affiliation; everyone else falls back from kingdom / realm text. */
const PANTHEON_SIDE_OF: Record<string, PantheonSide> = {
	hwanin: 'heaven',
	hwanung: 'heaven',
	heavenearthking: 'all',
	sobyeol: 'life',
	haemosu: 'life',
	ibiga: 'life',
	samsin: 'life',
	yuhwa: 'life',
	rabbitking: 'life',
	dragonking: 'life',
	daebyeol: 'death',
	yumla: 'death',
	bari: 'death',
	yongnyeo: 'death',
	kangrim: 'death',
	haewonmek: 'death',
	sara: 'flower',
	saradoryeong: 'flower',
	mujangsung: 'flower'
};

/** Which Three Realms court a god belongs to (for wiki card borders). */
export function pantheonSideOf(p: Person): PantheonSide | null {
	if (p.entity !== 'god' && p.godTier !== 'demigod') return null;
	const pinned = PANTHEON_SIDE_OF[p.id];
	if (pinned) return pinned;
	if (p.kingdom === 'underworld') return 'death';
	const hay = `${p.realm?.en ?? ''} ${p.realm?.ko ?? ''} ${p.title ?? ''}`.toLowerCase();
	if (/서천|flower|western heaven|west field|gate guardian/.test(hay)) return 'flower';
	if (/저승|dead|death|underworld|reaper|judge|hell|시왕/.test(hay)) return 'death';
	if (/이승|living|life|sun|sky|birth|moon|태양|하늘|생명/.test(hay)) return 'life';
	if (/하늘나라|heaven|creator|mandate/.test(hay)) return 'heaven';
	return null;
}

export function pantheonBorderColor(side: PantheonSide | null): string | undefined {
	if (!side || side === 'all') return undefined;
	return PANTHEON_SIDE_COLORS[side];
}

/**
 * Corner mark for gods, shaped by class:
 * - Tier I / S → short Korean charge (서천 · 이승 · 저승)
 * - Tier II → one hanja (日 · 天 · 生 · 子 · 冥 …)
 * - Tier III / demigod → Material icon (mountain, river, …)
 */
export type DomainMarkKind = 'text' | 'hanja' | 'icon';
export type DomainMark = {
	kind: DomainMarkKind;
	/** What the corner shows: `서천`, `日`, or a Material Symbols name. */
	show: string;
	/** @deprecated use `show` — kept so older call sites that read `.glyph` still work. */
	glyph: string;
	en: string;
	ko: string;
	color: string;
};

/** Class I / S — the office name in Korean, short enough for a chip. */
const DOMAIN_TEXT: Record<string, string> = {
	hwanin: '하늘',
	heavenearthking: '천지',
	daebyeol: '저승',
	sobyeol: '이승',
	sara: '서천',
	saradoryeong: '서천'
};

/** Class II — one hanja. */
const DOMAIN_HANJA: Record<string, string> = {
	haemosu: '日',
	ibiga: '天',
	samsin: '生',
	hwanung: '子',
	yumla: '冥',
	bari: '巫',
	yongnyeo: '死',
	yuhwa: '月'
};

/** Class III / demigod — Material Symbols outlined name. */
const DOMAIN_ICON: { test: RegExp; icon: string }[] = [
	{ test: /steam|cavern|증기|cave/i, icon: 'water_drop' },
	{ test: /river|강|amnok|압록/i, icon: 'water' },
	{ test: /sea|동해|harbour/i, icon: 'waves' },
	{ test: /mountain|산|ridge/i, icon: 'terrain' },
	{ test: /hunt|사냥/i, icon: 'pets' },
	{ test: /grain|오곡|farm|songdang|송당/i, icon: 'grass' },
	{ test: /fortune|운/i, icon: 'auto_awesome' },
	{ test: /island|탐라|tamla/i, icon: 'landscape' },
	{ test: /sandalwood|신단|bear|joseon|jolbon/i, icon: 'forest' },
	{ test: /match|도령|sky-born/i, icon: 'favorite' },
	{ test: /reaper|저승길/i, icon: 'dark_mode' },
	{ test: /moon|달/i, icon: 'dark_mode' },
	{ test: /founding|졸본|jolbon/i, icon: 'fort' }
];

/** Domain seal for a god’s wiki / card corner. Mortals without a divine class return null. */
export function domainMarkOf(p: Person): DomainMark | null {
	if (p.entity !== 'god' && p.godTier !== 'demigod') return null;
	const realm = p.realm ?? { en: p.title ?? 'Domain', ko: '' };
	const color = colorOf(p);
	const tier = p.godTier ?? 'unranked';

	if (tier === 'I' || tier === 'S') {
		const fromRealm = realm.ko.split(/[·・]/)[0]?.trim() || realm.en;
		const show = DOMAIN_TEXT[p.id] ?? fromRealm;
		return { kind: 'text', show, glyph: show, en: realm.en, ko: realm.ko, color };
	}

	if (tier === 'II') {
		const show =
			DOMAIN_HANJA[p.id] ??
			(/sun|태양/i.test(`${realm.en}${realm.ko}`)
				? '日'
				: /sky|하늘/i.test(`${realm.en}${realm.ko}`)
					? '天'
					: /life|birth|생명|출산/i.test(`${realm.en}${realm.ko}`)
						? '生'
						: /moon|달/i.test(`${realm.en}${realm.ko}`)
							? '月'
							: /dead|저승|judgment|시왕|hell/i.test(`${realm.en}${realm.ko}`)
								? '冥'
								: '神');
		return { kind: 'hanja', show, glyph: show, en: realm.en, ko: realm.ko, color };
	}

	const hay = `${realm.en} ${realm.ko} ${p.id}`;
	const icon = DOMAIN_ICON.find((row) => row.test.test(hay))?.icon ?? 'temple_buddhist';
	return { kind: 'icon', show: icon, glyph: icon, en: realm.en, ko: realm.ko, color };
}

/** Section headers when the encyclopedia Type filter is Gods. */
export const GOD_TIER_SECTIONS: {
	id: GodTier;
	title: string;
	subtitle: string;
}[] = [
	{ id: 'S', title: 'Tier S · Sovereigns', subtitle: 'Hannim · Hwanung · Dangun' },
	{ id: 'I', title: 'Tier I · Lords', subtitle: '1급 · Daebyul · Sobyul · Hallakgungi' },
	{ id: 'II', title: 'Tier II · Domains', subtitle: '2–3급 · Judge · Birth · Death · Sun · Sky' },
	{ id: 'III', title: 'Tier III · Offices', subtitle: '4–6급 · Warriors · Kings of East and West · Reapers' },
	{ id: 'IV', title: 'Tier IV · Particulars', subtitle: '7–8급 · Mountain and river gods, and the rest' },
	{ id: 'demigod', title: 'Demigods', subtitle: '9급 · Founders' }
];

export type GodTierGroup = {
	tier: GodTier | 'unranked';
	title: string;
	subtitle: string;
	items: Person[];
};

/** Bucket gods by `godTier`. Entries stay in existing importance order within each bucket. */
export function groupByGodTier(entries: Person[]): GodTierGroup[] {
	const buckets = new Map<GodTier | 'unranked', Person[]>();
	for (const p of entries) {
		const tier = rankTierOf(p);
		const list = buckets.get(tier);
		if (list) list.push(p);
		else buckets.set(tier, [p]);
	}
	const sections: GodTierGroup[] = GOD_TIER_SECTIONS.filter((s) => buckets.has(s.id)).map(
		(s) => ({
			tier: s.id,
			title: s.title,
			subtitle: s.subtitle,
			items: buckets.get(s.id)!
		})
	);
	const unranked = buckets.get('unranked');
	if (unranked?.length) {
		sections.push({ tier: 'unranked', title: 'Unranked', subtitle: '', items: unranked });
	}
	return sections;
}

/**
 * Named pantheon ensembles shown as small gray subgroup titles under a tier.
 * Membership comes from `Person.groups` (via GROUPS_BY_ID). A god in more than
 * one listed group is kept in the first matching subgroup.
 */
export const GOD_SHELF_GROUPS: {
	id: string;
	title: string;
	subtitle: string;
}[] = [
	{ id: 'realmgods', title: 'Three Realm Gods', subtitle: 'Sobyul · Daebyul · Hallakgungi' },
	{ id: 'lifegods', title: 'The Life Gods', subtitle: 'Haemosu · Ibiga · Samsin' },
	{ id: 'deathgods', title: 'The Death Gods', subtitle: 'Yumla · Bari · Gusamsin' },
	{ id: 'divinewarriors', title: 'The Elemental Warriors', subtitle: 'Byurak · Uré · Bul' },
	{ id: 'divineministers', title: 'The Elemental Sages', subtitle: 'Baram · Bí · Gurum' },
	{
		id: 'caverngoddesses',
		title: 'Three Mountain Goddesses',
		subtitle: 'Narim · Golhwa · Hyullé'
	},
	{ id: 'grimreapers', title: 'Grim Reapers', subtitle: 'Kangrim · Haewonmek' }
];

/**
 * Non-Musok pantheons. They keep a class for their own shelf, but on the Gods
 * index they leave the Musok tiers and sit under Other, grouped by faith.
 */
export const FOREIGN_GOD_SHELF_GROUPS: {
	id: string;
	title: string;
	subtitle: string;
}[] = [
	{ id: 'buddhistgods', title: 'Buddhist Gods', subtitle: 'Buddha · Amitabha · Miruk' },
	{ id: 'daoistgods', title: 'Daoist Gods', subtitle: 'Three Pure Ones · Jade Emperor' },
	{ id: 'christiangods', title: 'The Trinity', subtitle: 'Father · Spirit · Son' }
];

const FOREIGN_GOD_GROUP_IDS = new Set(FOREIGN_GOD_SHELF_GROUPS.map((g) => g.id));

/** A god named on a foreign faith shelf (Buddhist, Daoist, Christian). */
export function isForeignGod(p: Person): boolean {
	return (p.groups ?? []).some((id) => FOREIGN_GOD_GROUP_IDS.has(id));
}

/** Bottom section for every non-Musok Name on the Gods shelf. */
export const GOD_OTHER_SECTION = {
	id: 'other' as const,
	title: 'Other',
	subtitle: 'Buddhist · Daoist · Christian'
};

export type GodShelfSubgroup = {
	key: string;
	/** Empty → no gray label (ungrouped leftovers in the tier). */
	title: string;
	items: Person[];
};

export type GodShelfGroup = {
	key: string;
	title: string;
	subtitle: string;
	subgroups: GodShelfSubgroup[];
	/** Flat union of every subgroup — used for section counts. */
	items: Person[];
};

function sortGodShelfItems(groupId: string | undefined, items: Person[]): Person[] {
	if (!groupId) return [...items].sort(compareWikiEntries);
	const roster = GROUP_ROSTERS[groupId];
	if (!roster?.length) return [...items].sort(compareWikiEntries);
	const rank = new Map(roster.map((id, i) => [id, i]));
	return [...items].sort((a, b) => {
		const ia = rank.get(a.id) ?? Number.POSITIVE_INFINITY;
		const ib = rank.get(b.id) ?? Number.POSITIVE_INFINITY;
		if (ia !== ib) return ia - ib;
		return compareWikiEntries(a, b);
	});
}

function realmSubgroups(rest: Person[]): GodShelfSubgroup[] {
	const byRealm = new Map<string, Person[]>();
	for (const p of rest) {
		const key = p.realm?.en?.trim() || (p.godTier === 'demigod' ? 'Demigods' : 'Other');
		const list = byRealm.get(key);
		if (list) list.push(p);
		else byRealm.set(key, [p]);
	}
	const realmKeys = [...byRealm.keys()].sort((a, b) => {
		if (a === 'Demigods') return 1;
		if (b === 'Demigods') return -1;
		if (a === 'Other') return 1;
		if (b === 'Other') return -1;
		return NAME_ORDER.compare(a, b);
	});

	const labeled: GodShelfSubgroup[] = [];
	const singles: Person[] = [];
	for (const key of realmKeys) {
		const items = sortGodShelfItems(undefined, byRealm.get(key)!);
		/** Realm gray titles only when the realm actually groups people; singletons stay untitled. */
		if (items.length >= 2 && key !== 'Other' && key !== 'Demigods') {
			labeled.push({ key: `realm:${key}`, title: key, items });
		} else {
			singles.push(...items);
		}
	}
	if (singles.length) {
		labeled.push({
			key: 'ungrouped',
			title: '',
			items: sortGodShelfItems(undefined, singles)
		});
	}
	return labeled;
}

function ensembleSubgroups(
	pool: Person[],
	specs: readonly { id: string; title: string }[]
): { claimed: Set<string>; subgroups: GodShelfSubgroup[] } {
	const claimed = new Set<string>();
	const subgroups: GodShelfSubgroup[] = [];
	for (const spec of specs) {
		const items = pool.filter((p) => !claimed.has(p.id) && (p.groups ?? []).includes(spec.id));
		if (!items.length) continue;
		for (const p of items) claimed.add(p.id);
		subgroups.push({
			key: spec.id,
			title: spec.title,
			items: sortGodShelfItems(spec.id, items)
		});
	}
	return { claimed, subgroups };
}

/**
 * A tier cut into its civil-service grades (`$lib/godRanks`): one gray title per
 * grade, ensembles kept together in the order they came. Gods without a post fall
 * into one untitled block at the end.
 */
function gradeSubgroups(ordered: Person[]): GodShelfSubgroup[] {
	const byGrade = new Map<number, Person[]>();
	for (const p of ordered) {
		const g = gradeOf(p);
		const key = g == null ? 99 : g === 'S' ? 0 : g;
		const list = byGrade.get(key);
		if (list) list.push(p);
		else byGrade.set(key, [p]);
	}
	return [...byGrade.entries()]
		.sort(([a], [b]) => a - b)
		.map(([key, items]) => {
			if (key === 99) return { key: 'ungraded', title: '', items };
			const t = GRADE_TITLES[key === 0 ? 'S' : (key as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9)];
			return { key: `grade:${key}`, title: key === 0 ? `Grade S · ${t.en}` : `${t.label} · ${t.labelKo} ${t.ko}`, items };
		});
}

/**
 * Gods index: Musok Names by class tier, with named ensembles (and leftover
 * realms) under each. Foreign pantheons leave the tiers and close the shelf
 * under Other, grouped by faith. Within an ensemble, `GROUP_ROSTERS` wins.
 */
export function groupByGodShelf(entries: Person[]): GodShelfGroup[] {
	const musok = entries.filter((p) => !isForeignGod(p));
	const foreign = entries.filter(isForeignGod);

	const sections = groupByGodTier(musok).map((tier) => {
		const { claimed, subgroups } = ensembleSubgroups(tier.items, GOD_SHELF_GROUPS);
		const rest = tier.items.filter((p) => !claimed.has(p.id));
		if (rest.length) subgroups.push(...realmSubgroups(rest));
		const graded = gradeSubgroups(subgroups.flatMap((s) => s.items));
		const items = graded.flatMap((s) => s.items);
		return {
			key: String(tier.tier),
			title: tier.title,
			subtitle: tier.subtitle,
			subgroups: graded,
			items
		};
	});

	if (foreign.length) {
		const { claimed, subgroups } = ensembleSubgroups(foreign, FOREIGN_GOD_SHELF_GROUPS);
		const rest = foreign.filter((p) => !claimed.has(p.id));
		if (rest.length) subgroups.push(...realmSubgroups(rest));
		const items = subgroups.flatMap((s) => s.items);
		sections.push({
			key: GOD_OTHER_SECTION.id,
			title: GOD_OTHER_SECTION.title,
			subtitle: GOD_OTHER_SECTION.subtitle,
			subgroups,
			items
		});
	}

	return sections;
}

/** English wiki card / hero labels for a god (birth name, epithet, role). */
export function godWikiOf(p: Person): { name: string; epithet?: string; role?: string } {
	return {
		name: p.wikiName ?? p.name,
		epithet: p.epithet,
		role: titleOf(p) || undefined
	};
}

function compareIds(a: Person, b: Person): number {
	return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function compareNames(a: Person, b: Person): number {
	return NAME_ORDER.compare(nameOf(a), nameOf(b)) || compareIds(a, b);
}

/**
 * Relevance sort (see file header): god tier, then `relevanceScore`, then name.
 * Characters do not use this — `compareCharacters` orders them by episode count.
 * Eras and alliances read in founding order: `sortWikiEntries` does that, since
 * a pairwise rule that applies to some pairs only leaves the order to the engine.
 */
/** Royal houses lead their clan lists (Heewon, 2026-12-16). */
function royalHouseRank(p: Person): number {
	return p.entity === 'clan' && /\broyal\b/i.test(p.title ?? '') ? 0 : 1;
}

export function compareWikiEntries(a: Person, b: Person): number {
	const tier = godTierRank(a) - godTierRank(b);
	if (tier) return tier;

	const royal = royalHouseRank(a) - royalHouseRank(b);
	if (royal) return royal;

	const rel = relevanceScore(b) - relevanceScore(a);
	if (rel) return rel;

	return compareNames(a, b);
}

/**
 * Re-order the entries `pick` chooses among the places they already hold: the
 * rest of the list stays put. How a list can follow one rule for some of its
 * entries and another for the whole without a comparator that changes rules
 * between pairs.
 */
function reslot(list: Person[], pick: (p: Person) => boolean, compare: (a: Person, b: Person) => number): Person[] {
	const at: number[] = [];
	const chosen: Person[] = [];
	list.forEach((p, i) => {
		if (!pick(p)) return;
		at.push(i);
		chosen.push(p);
	});
	chosen.sort(compare);
	at.forEach((i, k) => (list[i] = chosen[k]));
	return list;
}

const FOUNDING_ORDER_KINDS = ['era', 'alliance'] as const;

/** `compareWikiEntries`, with eras and alliances in founding order among the places they hold. Sorts in place. */
export function sortWikiEntries(list: Person[]): Person[] {
	list.sort(compareWikiEntries);
	for (const kind of FOUNDING_ORDER_KINDS) {
		reslot(list, (p) => p.conceptKind === kind && p.born != null, (a, b) => a.born! - b.born! || compareWikiEntries(a, b));
	}
	return list;
}

/** Tang and Yamato sit under the peninsula’s own houses. */
const FOREIGN_ORG_KINGDOMS = new Set<Person['kingdom']>(['tang', 'yamato']);

/**
 * Organization shelf: a crest first, then the other Samhan houses, then the
 * foreign ones. Relevance breaks the ties.
 */
export function compareOrganizations(a: Person, b: Person): number {
	const band = (p: Person) => (p.crest ? 0 : FOREIGN_ORG_KINGDOMS.has(p.kingdom) ? 2 : 1);
	const order = band(a) - band(b);
	if (order) return order;
	return compareWikiEntries(a, b);
}

/** Characters: episodes they appear in, then name. */
export function compareCharacters(a: Person, b: Person): number {
	const episodes = episodeCount(b.id) - episodeCount(a.id);
	if (episodes) return episodes;
	return compareNames(a, b);
}

export function filterProfiles(filters: WikiFilters): Person[] {
	const q = filters.q.trim().toLowerCase();
	const list = PROFILES.filter((p) => {
		if (isWikiHiddenConcept(p)) return false;
		if (filters.kind !== 'all' && !onShelf(p, filters.kind)) return false;
		if (filters.sub !== 'all' && !matchesWikiSub(p, filters.kind, filters.sub)) return false;
		if (filters.kingdom !== 'all') {
			if (p.event?.kind === 'phases') return false;
			if (p.event) {
				if (!p.event.nations.some((n) => n.kingdom === filters.kingdom)) return false;
			} else if (p.kingdom !== filters.kingdom) return false;
		}
		// Era is character-only metadata. Never hide gods/orgs/nations/places/etc.
		// for lacking era tags — when an era is selected, filter the character
		// subset and keep every non-character that matches the other filters.
		if (filters.tag !== 'all') {
			const tagged = (p.tags ?? []).includes(filters.tag);
			// On the Characters shelf, era chips hide everyone without the tag,
			// including demigod founders who otherwise sit on that shelf.
			// On All, non-characters stay — they have no era.
			if (kindOf(p) === 'character' || filters.kind === 'character') {
				if (!tagged) return false;
			}
		}
		// Story is character-only: keep non-characters when kind is All.
		if (filters.series && filters.series !== 'all') {
			const k = shelfKind(p);
			if ((k === 'character' || k === 'nation') && seriesOf(p) !== filters.series) return false;
		}
		if (filters.story !== 'all' && kindOf(p) === 'character') {
			if (!STORY_CAST.get(filters.story)?.has(p.id)) return false;
		}
		// Gender applies to mortal characters and gendered gods. Entries without
		// `gender` appear only when the chip is All — never inferred.
		if (filters.gender !== 'all') {
			const k = kindOf(p);
			if (k === 'character' || k === 'god') {
				if (!p.gender || p.gender !== filters.gender) return false;
			}
		}
		if (filters.art === 'missing' && hasRealAvatar(p)) return false;
		if (filters.art === 'confirmed' && !hasConfirmedAvatar(p)) return false;
		if (filters.hat === 'jougwan' && !wearsJougwanPortrait(p)) return false;
		if (filters.myth === 'myth' && !isMythProfile(p)) return false;
		if (filters.spoil === 'hide' && isSpoilerProfile(p)) return false;
		if (!q) return true;
		const ownerHay =
			hasOwnerRoster(p)
				? ownersOf(p.id)
						.flatMap((o) => [o.name, o.korean, o.hanja, ...(o.aliases ?? [])])
						.filter(Boolean)
						.join(' ')
				: '';
		const hay = [
			p.name,
			p.wikiName,
			p.epithet,
			p.korean,
			p.hanja,
			p.chinese?.latin,
			plain(p.chinese?.latin),
			p.chinese?.hangul,
			p.title,
			p.tagline,
			p.clan,
			clanOf(p),
			p.realm?.en,
			p.realm?.ko,
			ownerHay,
			...(p.personality ?? []),
			...p.aliases,
			...(p.sobriquets ?? []),
			...(p.tags ?? [])
		]
			.filter(Boolean)
			.join(' ')
			.toLowerCase();
		return hasTerm(hay, q);
	});
	return sortProfileList(list, filters.kind);
}

/**
 * The index order. Clans and organizations have their own; the Characters shelf
 * goes by episode count; a mixed list goes by relevance, with its characters
 * by episode count among the places relevance gives them.
 */
function sortProfileList(list: Person[], kind: WikiFilters['kind']): Person[] {
	if (kind === 'clan') return list.sort(compareClanEntries);
	if (kind === 'organization') return list.sort(compareOrganizations);
	if (kind === 'character') return list.sort(compareCharacters);
	return reslot(sortWikiEntries(list), (p) => kindOf(p) === 'character', compareCharacters);
}

const NATURE_KINDS = new Set(['mountain', 'river', 'harbor', 'cave']);

export type PlaceShelf = 'city' | 'building' | 'nature' | 'room' | 'other';

export function placeShelfOf(p: Person): PlaceShelf {
	const pk = p.placeKind;
	if (pk === 'city' || kindOf(p) === 'city') return 'city';
	if (pk === 'room' || kindOf(p) === 'room') return 'room';
	if (pk === 'building') return 'building';
	if (pk && NATURE_KINDS.has(pk)) return 'nature';
	return 'other';
}

export type PeopleShelf = 'peoples' | 'north' | 'wa' | 'other';

export function peopleShelfOf(p: Person): PeopleShelf {
	if (isCivilization(p.id)) return 'peoples';
	if (p.groups?.includes('tribe-north')) return 'north';
	if (p.groups?.includes('tribe-wa')) return 'wa';
	return 'other';
}

const TGK_KINGDOMS = new Set<Person['kingdom']>(['laterbaekje', 'taebong', 'goryeo']);

/** King for All, or The God King. Characters and nations only. */
export function seriesOf(p: Person): 'kfa' | 'tgk' | null {
	const k = shelfKind(p);
	if (k !== 'character' && k !== 'nation') return null;
	if ((p.tags ?? []).includes('l3k') || TGK_KINGDOMS.has(p.kingdom)) return 'tgk';
	return 'kfa';
}

const PLACE_SHELVES: { key: PlaceShelf; en: string; ko: string }[] = [
	{ key: 'city', en: 'Cities', ko: '도시' },
	{ key: 'building', en: 'Buildings', ko: '건물' },
	{ key: 'nature', en: 'Nature', ko: '자연' },
	{ key: 'room', en: 'Rooms', ko: '방' },
	{ key: 'other', en: 'Other', ko: '그 밖' }
];

const PEOPLE_SHELVES: { key: PeopleShelf; en: string; ko: string }[] = [
	{ key: 'peoples', en: 'Ten Peoples', ko: '열국' },
	{ key: 'north', en: 'Northern band', ko: '북쪽' },
	{ key: 'wa', en: 'Yamato fringe', ko: '왜의 변방' },
	{ key: 'other', en: 'Other tribes', ko: '그 밖' }
];

function byKingdomThenName(a: Person, b: Person): number {
	const ka = KINGDOM_ORDER.indexOf(a.kingdom);
	const kb = KINGDOM_ORDER.indexOf(b.kingdom);
	if (ka !== kb) return (ka === -1 ? 99 : ka) - (kb === -1 ? 99 : kb);
	return NAME_ORDER.compare(a.name, b.name) || compareIds(a, b);
}

/** Places split the way monarchs split by country: a headed shelf per kind of site. */
export function groupPlaces(entries: Person[], ko: boolean) {
	return PLACE_SHELVES.map((s) => ({
		key: s.key,
		title: ko ? s.ko : s.en,
		subtitle: '',
		items: entries.filter((p) => placeShelfOf(p) === s.key).sort(byKingdomThenName)
	})).filter((s) => s.items.length > 0);
}

/** Languages by shelf (Koreanic first), each shelf in the order the profiles are written. */
export function groupLanguages(entries: Person[], ko: boolean) {
	return LANGUAGE_SHELVES.map((s) => ({
		key: s.id,
		title: ko ? s.ko : s.en,
		subtitle: ko ? s.subKo : s.sub,
		items: entries.filter((p) => p.language?.shelf === s.id)
	})).filter((s) => s.items.length > 0);
}

/** Ten Peoples in civilization order; tribes by kingdom, the way monarchs sort. */
export function groupPeoples(entries: Person[], ko: boolean) {
	const civ = new Map<string, number>(CIVILIZATION_IDS.map((id, i) => [id, i]));
	return PEOPLE_SHELVES.map((s) => ({
		key: s.key,
		title: ko ? s.ko : s.en,
		subtitle: '',
		items: entries
			.filter((p) => peopleShelfOf(p) === s.key)
			.sort((a, b) =>
				s.key === 'peoples' ? (civ.get(a.id) ?? 99) - (civ.get(b.id) ?? 99) : byKingdomThenName(a, b)
			)
	})).filter((s) => s.items.length > 0);
}

export function groupByKind(entries: Person[]): { kind: WikiKind; items: Person[] }[] {
	const order = WIKI_KINDS.map((k) => k.id);
	const buckets = new Map<WikiKind, Person[]>();
	for (const p of entries) {
		const k = shelfKind(p);
		const list = buckets.get(k);
		if (list) list.push(p);
		else buckets.set(k, [p]);
	}
	return order
		.filter((k) => buckets.has(k))
		.map((k) => {
			const items = buckets.get(k)!;
			if (k === 'clan') items.sort(compareClanEntries);
			return { kind: k, items };
		});
}

const OBJECT_KIND_ORDER: ObjectKind[] = ['sword', 'instrument', 'clothing', 'relic'];
const OBJECT_KIND_LABEL: Record<ObjectKind, { en: string; ko: string }> = {
	sword: { en: 'Swords', ko: '칼' },
	instrument: { en: 'Instruments', ko: '악기' },
	clothing: { en: 'Clothing', ko: '옷과 관' },
	relic: { en: 'Relics', ko: '장승·유물' }
};

const ORIGIN_LABEL = {
	korea: { en: 'Korean', ko: '한국', color: '#2f5fb3', flag: '/crest_musok.svg' },
	china: { en: 'Chinese', ko: '중국', color: '#b8322a', flag: '/flag_tang.svg' },
	japan: { en: 'Japanese', ko: '일본', color: '#8a3f8f', flag: '/flag_wa.svg' }
} as const;
export type CultureOrigin = keyof typeof ORIGIN_LABEL;
type CultureRegion = NonNullable<Person['region']>;

const REGION_LABEL: Record<CultureRegion, { en: string; ko: string }> = {
	north: { en: 'Northern', ko: '북방' },
	south: { en: 'Southern', ko: '남방' },
	silla: { en: 'Silla', ko: '신라' },
	baekje: { en: 'Baekje', ko: '백제' },
	goguryeo: { en: 'Goguryeo', ko: '고구려' },
	gaya: { en: 'Gaya', ko: '가야' },
	buyeo: { en: 'Buyeo', ko: '부여' },
	tamla: { en: 'Tamla', ko: '탐라' }
};

/** An object's kingdom says where it is from, when the entry does not. */
const ORIGIN_OF_KINGDOM: Partial<Record<Person['kingdom'], { origin: CultureOrigin; region?: CultureRegion }>> = {
	silla: { origin: 'korea', region: 'silla' },
	baekje: { origin: 'korea', region: 'baekje' },
	goguryeo: { origin: 'korea', region: 'goguryeo' },
	gaya: { origin: 'korea', region: 'gaya' },
	buyeo: { origin: 'korea', region: 'buyeo' },
	tamla: { origin: 'korea', region: 'tamla' },
	joseon: { origin: 'korea' },
	tang: { origin: 'china' },
	yamato: { origin: 'japan' }
};

/** Concepts and objects of no kingdom whose origin is still plain. */
const ORIGIN_OF_ID: Record<string, { origin: CultureOrigin; region?: CultureRegion }> = {
	'clothing-jougwan': { origin: 'korea' },
	'instrument-haegeum': { origin: 'china' },
	musok: { origin: 'korea' },
	gut: { origin: 'korea' },
	gap: { origin: 'korea' },
	cheongun: { origin: 'korea', region: 'south' },
	sinji: { origin: 'korea', region: 'south' },
	hanrites: { origin: 'korea', region: 'south' },
	threehan: { origin: 'korea', region: 'south' },
	byeonhaniron: { origin: 'korea', region: 'south' },
	ropeyouths: { origin: 'korea', region: 'south' },
	yemaek: { origin: 'korea', region: 'north' },
	namhan: { origin: 'korea', region: 'south' },
	daoism: { origin: 'china' },
	confucianism: { origin: 'china' },
	baduk: { origin: 'china' },
	janggi: { origin: 'korea' }
};

/** Concept entries that read better on a culture shelf than among the ideas. */
const SHELF_OF_ID: Record<string, CultureShelf> = {
	cheongun: 'role',
	sinji: 'role',
	hanrites: 'rite',
	gut: 'rite',
	ropeyouths: 'custom',
	incenseburner: 'relic',
	wheelcup: 'relic',
	gyerimdagger: 'relic'
};

/**
 * Where a culture-shelf entry is from: one people, and a finer region when known. Culture
 * entries say so themselves; objects follow their kingdom; a few concepts are named above.
 */
export function cultureOriginOf(p: Person): { origin: CultureOrigin; region?: CultureRegion } | undefined {
	if (p.origin) return { origin: p.origin, region: p.region };
	if (ORIGIN_OF_ID[p.id]) return ORIGIN_OF_ID[p.id];
	if (p.entity === 'culture' || objectKindOf(p)) return ORIGIN_OF_KINGDOM[p.kingdom];
	return undefined;
}

/** The tag a culture card wears: a flag (the musok crest for Korea) and "Korean › Northern". */
export function cultureOriginTag(
	p: Person,
	lang: 'en' | 'ko' = 'en'
): { label: string; color: string; flag?: string } | undefined {
	const o = cultureOriginOf(p);
	if (!o) return undefined;
	const base = ORIGIN_LABEL[o.origin];
	const parts = [base[lang], ...(o.region ? [REGION_LABEL[o.region][lang]] : [])];
	return { label: parts.join(' › '), color: base.color, flag: staticAsset(base.flag) ?? base.flag };
}

/** Kept for old callers: the origin, or nothing. */
export function cultureSphereOf(p: Person): CultureOrigin | undefined {
	return cultureOriginOf(p)?.origin;
}
export const cultureSphereTag = cultureOriginTag;

export type CultureKind = NonNullable<Person['cultureKind']>;
export type CultureShelf =
	| CultureKind
	| 'music'
	| 'relic'
	| 'belief'
	| 'game'
	| 'idea'
	| 'era'
	| 'figure'
	| 'slogan';

const CULTURE_SHELF_ORDER: CultureShelf[] = [
	'hair',
	'dress',
	'arms',
	'role',
	'rite',
	'myth',
	'site',
	'custom',
	'home',
	'music',
	'relic',
	'belief',
	'game',
	'idea',
	'era',
	'figure',
	'slogan'
];
const CULTURE_SHELF_LABEL: Record<CultureShelf, { en: string; ko: string; sub: string }> = {
	hair: { en: 'Hair & body', ko: '머리와 몸', sub: 'How a head of hair or a face says where a man is from' },
	dress: { en: 'Dress', ko: '옷차림', sub: 'White for the people, dye for rank, the crowns and caps, and what the neighbours wore' },
	arms: { en: 'Arms', ko: '무기', sub: 'The blades and bows of the four shores. Named swords live inside their kind' },
	role: { en: 'Callings', ko: '직분', sub: 'Who a man could be: the armoured rider, the priest of Heaven, the shaman' },
	rite: { en: 'Rites', ko: '제의', sub: 'Heaven, the dead, and the offerings' },
	myth: { en: 'Myths', ko: '신화', sub: 'How the first kings came' },
	site: { en: 'Sacred ground', ko: '성소', sub: 'Where the spirits are kept: the asylum, the bird pole, the great stones' },
	custom: { en: 'Customs', ko: '풍속', sub: 'Marriage, kin, play and the ancestral home' },
	home: { en: 'House & table', ko: '살림', sub: 'The warm floor, the storehouse and the crock' },
	music: { en: 'Music', ko: '악기', sub: 'The zithers, lutes and flutes of the courts' },
	relic: { en: 'Relics', ko: '유물', sub: 'The one-of-a-kind things, most of them in the relic hall' },
	belief: { en: 'Beliefs', ko: '신앙', sub: 'Musok, the sutras, the Way, the classics, Chundo, a Quaker' },
	game: { en: 'Games', ko: '놀이', sub: 'Gyuku, Baduk, Janggi' },
	idea: { en: 'Ideas', ko: '제도·사상', sub: 'The institutions and thoughts the chronicle turns on' },
	era: { en: 'Eras', ko: '시대', sub: 'Hegemonies and the centuries' },
	figure: { en: 'Figures', ko: '인물', sub: 'The ones the prophecy is waiting on' },
	slogan: { en: 'Slogans', ko: '구호', sub: 'The watchwords of our own age, in seventh-century dress' }
};

const OBJECT_SHELF: Record<ObjectKind, CultureShelf> = {
	sword: 'arms',
	instrument: 'music',
	clothing: 'dress',
	relic: 'relic'
};

/** Which section of the one culture shelf an entry sits in. */
export function cultureShelfOf(p: Person): CultureShelf | undefined {
	if (SHELF_OF_ID[p.id]) return SHELF_OF_ID[p.id];
	if (p.cultureKind) return p.cultureKind;
	const ok = objectKindOf(p);
	if (ok) return OBJECT_SHELF[ok];
	if (p.entity === 'concept') {
		const ck = conceptKindOf(p);
		if (ck === 'alliance' || ck === 'idiom') return undefined;
		return ck as CultureShelf;
	}
	return undefined;
}

/** The culture shelf under its section headers. */
export function groupByCultureKind(
	entries: Person[]
): { key: CultureShelf; title: string; titleKo: string; sub: string; items: Person[] }[] {
	return CULTURE_SHELF_ORDER.map((k) => ({
		key: k,
		title: CULTURE_SHELF_LABEL[k].en,
		titleKo: CULTURE_SHELF_LABEL[k].ko,
		sub: CULTURE_SHELF_LABEL[k].sub,
		items: entries.filter((p) => cultureShelfOf(p) === k)
	})).filter((s) => s.items.length > 0);
}

/** Objects page — swords / instruments / clothing as separate section headers. */
export function groupByObjectKind(
	entries: Person[]
): { key: ObjectKind; title: string; titleKo: string; items: Person[] }[] {
	const buckets = new Map<ObjectKind, Person[]>();
	for (const p of entries) {
		const ok = objectKindOf(p);
		if (!ok) continue;
		const list = buckets.get(ok);
		if (list) list.push(p);
		else buckets.set(ok, [p]);
	}
	return OBJECT_KIND_ORDER.filter((k) => buckets.has(k)).map((k) => ({
		key: k,
		title: OBJECT_KIND_LABEL[k].en,
		titleKo: OBJECT_KIND_LABEL[k].ko,
		items: buckets.get(k)!
	}));
}

/** Character browse: split by kingdom, seat-number ascending inside each (monarchs first). */
export type KingdomOrderGroup = {
	key: string;
	title: string;
	subtitle: string;
	items: Person[];
};

const KINGDOM_ORDER: Person['kingdom'][] = [
	'silla',
	'baekje',
	'laterbaekje',
	'goguryeo',
	'taebong',
	'goryeo',
	'gaya',
	'buyeo',
	'jolbon',
	'joseon',
	'tamla',
	'tang',
	'yamato',
	'underworld',
	'other'
];

function compareByRegnal(a: Person, b: Person): number {
	const ra = regnalOf(a) ?? Number.POSITIVE_INFINITY;
	const rb = regnalOf(b) ?? Number.POSITIVE_INFINITY;
	if (ra !== rb) return ra - rb;
	return compareWikiEntries(a, b);
}

function kingdomGroupNames(kid: Person['kingdom'], ko: boolean): { title: string; subtitle: string } {
	const meta = KINGDOMS[kid];
	/** Jolbon’s English label collides with Buyeo. */
	const en = kid === 'jolbon' ? 'Jolbon' : (meta?.label ?? kid);
	const kr = meta?.korean ?? '';
	return ko ? { title: kr || en, subtitle: en } : { title: en, subtitle: kr };
}

/** Dated entries oldest first. Undated ones stay at the end, then by name. */
export function compareByYear(a: Person, b: Person): number {
	const ya = a.born ?? Number.POSITIVE_INFINITY;
	const yb = b.born ?? Number.POSITIVE_INFINITY;
	if (ya !== yb) return ya - yb;
	return compareNames(a, b);
}

/**
 * Any shelf grouped by nation. Inside a nation, monarchs follow their seat
 * and everyone else follows the usual relevance order.
 * Nations with no one in the filter are skipped. `other` last.
 */
export function groupByKingdomOrder(
	entries: Person[],
	ko = false,
	within: (a: Person, b: Person) => number = compareByRegnal
): KingdomOrderGroup[] {
	const buckets = new Map<Person['kingdom'], Person[]>();
	for (const p of entries) {
		const list = buckets.get(p.kingdom);
		if (list) list.push(p);
		else buckets.set(p.kingdom, [p]);
	}
	const seen = new Set<Person['kingdom']>();
	const out: KingdomOrderGroup[] = [];
	const push = (kid: Person['kingdom'], items: Person[]) => {
		items.sort(within);
		const names = kingdomGroupNames(kid, ko);
		out.push({ key: kid, title: names.title, subtitle: names.subtitle, items });
	};
	for (const kid of KINGDOM_ORDER) {
		const items = buckets.get(kid);
		if (!items?.length) continue;
		seen.add(kid);
		push(kid, items);
	}
	for (const [kid, items] of buckets) {
		if (seen.has(kid)) continue;
		push(kid, items);
	}
	return out;
}

/** Organization profiles listed on a character (forward links). */
export function orgsOf(p: Person): Person[] {
	if (!p.orgs?.length) return [];
	const rows: Person[] = [];
	const seen = new Set<string>();
	for (const id of p.orgs) {
		const org = byId.get(id);
		if (!org || seen.has(org.id)) continue;
		seen.add(org.id);
		rows.push(org);
	}
	return rows;
}

/** Swords, animals, instruments and clothing list people in `owners` (wielders / rider / players / wearers). */
export function hasOwnerRoster(p: Person): boolean {
	return p.entity === 'sword' || p.entity === 'animal' || p.entity === 'instrument' || p.entity === 'clothing';
}

/**
 * Index thumbnail width÷height by kind — matches the house boards
 * (portraits 2:3, place / bond boards 2:1, sword pommels square, animal boards &
 * flags ~3:2). Used for wiki cards so compressed tiles don’t force one ratio.
 */
export function wikiThumbRatio(p: Person): number {
	/* a tomb's card is a landscape plate with room for the mound and its pines */
	if (p.tags?.includes('tomb')) return 3 / 2;
	const ok = objectKindOf(p);
	if (ok === 'sword' || ok === 'clothing') return 1;
	if (ok === 'relic') {
		/** Landscape place / bow boards stay 2:1; square object boards stay square. */
		const board = p.avatar ?? p.objectImage ?? '';
		if (board === '/pl_momal_fire.png' || board === '/obj_jumong_bow.png') return 2;
		return 1;
	}
	if (ok === 'instrument') return 3 / 2;
	switch (kindOf(p)) {
		case 'character':
		case 'god':
		case 'flower':
			return 2 / 3;
		case 'place':
		case 'city':
		case 'room':
		case 'relationship':
		case 'concept':
		case 'language':
			return 2;
		case 'clan':
		case 'animal':
		case 'nation':
		case 'people':
			return 3 / 2;
		case 'organization':
		case 'group':
			return 16 / 10;
		default:
			return 2 / 3;
	}
}

/** Dense wiki index — these kinds use wide boards, so the grid stays ~3 columns. */
export const WIKI_WIDE_THUMB_KINDS: WikiKind[] = [
	'place',
	'city',
	'room',
	'relationship',
	'concept',
	'organization',
	'tribe',
	'group',
	'clan',
	'people',
	'language',
	'nation',
	'animal',
	'object',
	'culture'
];

/** People listed in a profile's `owners` — a sword's wielders, an animal's rider or guided, an instrument's players. */
export function ownersOf(profileId: string): Person[] {
	const profile = byId.get(profileId);
	if (!profile?.owners?.length) return [];
	const rows: Person[] = [];
	const seen = new Set<string>();
	for (const id of profile.owners) {
		const person = byId.get(id);
		if (!person || seen.has(person.id)) continue;
		seen.add(person.id);
		rows.push(person);
	}
	return rows;
}

/** Profiles of one owned kind (sword / animal / instrument) that list this person in `owners`. */
function ownedProfilesOf(personId: string, entity: Person['entity']): Person[] {
	return PROFILES.filter(
		(p) => p.entity === entity && (p.owners ?? []).includes(personId)
	).sort(compareWikiEntries);
}

/** Things a guild or a maker made: every profile whose `madeBy` names this id, and, for a guild, its masters' work too. */
export function worksOf(makerId: string): Person[] {
	return PROFILES.filter((p) => (p.madeBy ?? []).includes(makerId)).sort(compareWikiEntries);
}

/** The makers a piece names, guilds first. */
export function makersOf(entry: Person): Person[] {
	return (entry.madeBy ?? []).map((id) => byId.get(id)).filter((p): p is Person => !!p);
}

/** Sword encyclopedia entries linked to a person (via `owners`). */
export function swordsOf(personId: string): Person[] {
	return ownedProfilesOf(personId, 'sword');
}

/** Horses and creatures linked to a person — the animals they ride or are led by. */
export function animalsOf(personId: string): Person[] {
	return ownedProfilesOf(personId, 'animal');
}

/** Instruments a person plays. */
export function instrumentsOf(personId: string): Person[] {
	return ownedProfilesOf(personId, 'instrument');
}

/** Crowns, caps and helms a person wears. */
export function clothingOf(personId: string): Person[] {
	return ownedProfilesOf(personId, 'clothing');
}

/** Relics a person kept, wore, or proved themselves on. */
export function relicsOf(personId: string): Person[] {
	return ownedProfilesOf(personId, 'relic');
}

/** Primary sword profile for a character — `sword-{personId}` when present. */
export function swordOfPerson(personId: string): Person | undefined {
	const direct = byId.get(`sword-${personId}`);
	if (direct?.entity === 'sword') return direct;
	const linked = swordsOf(personId);
	return linked[0];
}

/** Characters / gods who list this organization in `orgs`. */
export function membersOf(orgId: string): Person[] {
	const members = PROFILES.filter(
		(p) =>
			(p.entity == null || p.entity === 'god') &&
			(p.orgs ?? []).includes(orgId)
	);
	if (orgId === 'hwarang') return sortHwarangMembers(members);
	return members.sort(compareWikiEntries);
}

/** Group profiles listed on a character (forward links). */
export function groupsOf(p: Person): Person[] {
	if (!p.groups?.length) return [];
	const rows: Person[] = [];
	const seen = new Set<string>();
	for (const id of p.groups) {
		const g = byId.get(id);
		if (!g || seen.has(g.id)) continue;
		seen.add(g.id);
		rows.push(g);
	}
	return rows;
}

/** Characters, gods, places, and prophesied figures who list this group in `groups` — the roster. */
export function groupMembersOf(groupId: string): Person[] {
	const members = PROFILES.filter(
		(p) =>
			(p.entity == null ||
				p.entity === 'god' ||
				p.entity === 'place' ||
				(p.entity === 'concept' && p.conceptKind === 'figure')) &&
			(p.groups ?? []).includes(groupId)
	);
	const roster = GROUP_ROSTERS[groupId];
	if (!roster?.length) return members.sort(compareWikiEntries);
	const rank = new Map(roster.map((id, i) => [id, i]));
	return members.sort((a, b) => {
		const ia = rank.get(a.id) ?? Number.POSITIVE_INFINITY;
		const ib = rank.get(b.id) ?? Number.POSITIVE_INFINITY;
		if (ia !== ib) return ia - ib;
		return compareWikiEntries(a, b);
	});
}

/** Pantheon / voice groups hanging off a Belief concept, expanded to member cards. */
export type BeliefRoster = {
	group: Person;
	members: Person[];
};

export function beliefRostersOf(belief: Person): BeliefRoster[] {
	if (belief.conceptKind !== 'belief') return [];
	return groupsOf(belief)
		.filter((g) => !isCivilization(g.id) && (g.entity === 'group' || g.entity == null))
		.map((group) => ({ group, members: groupMembersOf(group.id) }))
		.filter((row) => row.members.length > 0);
}

/** Kinds whose index grows a row of people chips: entries that are about people. */
export const CAST_KINDS: readonly WikiKind[] = ['relationship', 'group', 'organization'];

export function hasCastFilter(kind: WikiKind | 'all'): boolean {
	return kind !== 'all' && CAST_KINDS.includes(kind);
}

const CAST_CACHE = new Map<string, string[]>();

/** The people an entry is about: a relationship's pair, a group's or organization's members. */
export function castOf(p: Person): string[] {
	const hit = CAST_CACHE.get(p.id);
	if (hit) return hit;
	const k = kindOf(p);
	const ids =
		k === 'relationship'
			? [...(p.between ?? [])]
			: k === 'group'
				? groupMembersOf(p.id).map((m) => m.id)
				: k === 'organization'
					? membersOf(p.id).map((m) => m.id)
					: [];
	CAST_CACHE.set(p.id, ids);
	return ids;
}

export type CastChip = { person: Person; count: number };

/** Everyone the entries are about, with how many entries feature them; most entries first. */
export function castChips(entries: Person[]): CastChip[] {
	const counts = new Map<string, number>();
	for (const e of entries) {
		for (const id of castOf(e)) counts.set(id, (counts.get(id) ?? 0) + 1);
	}
	return [...counts]
		.flatMap(([id, count]) => {
			const person = byId.get(id);
			return person ? [{ person, count }] : [];
		})
		.sort((a, b) => b.count - a.count || compareWikiEntries(a.person, b.person));
}

/**
 * Entries featuring any of `ids`; those featuring more of them come first
 * (Sunduk + Yushin puts their own bond ahead of each one's others). No ids keeps every entry.
 */
export function withCast(entries: Person[], ids: string[]): Person[] {
	if (!ids.length) return entries;
	const picked = new Set(ids);
	return entries
		.map((p) => ({ p, hits: castOf(p).filter((id) => picked.has(id)).length }))
		.filter((r) => r.hits > 0)
		.sort((a, b) => b.hits - a.hits)
		.map((r) => r.p);
}

/** A labelled slice of a wiki roster — a Hwarang class, or one nation’s members. */
export type MemberBand = {
	id: string;
	label: string;
	korean?: string;
	color?: string;
	members: Person[];
};

/** Roster split by each member’s kingdom, nations in the order they first appear. */
export function membersByKingdom(members: Person[]): MemberBand[] {
	const bands = new Map<string, MemberBand>();
	for (const m of members) {
		let band = bands.get(m.kingdom);
		if (!band) {
			const k = KINGDOMS[m.kingdom];
			band = {
				id: m.kingdom,
				label: k.label,
				korean: byId.get(`nation-${m.kingdom}`)?.korean,
				color: k.color,
				members: []
			};
			bands.set(m.kingdom, band);
		}
		band.members.push(m);
	}
	return [...bands.values()];
}

export type ClanAffiliation = 'blood' | 'marriage';

/** Blood vs marriage for a person in a given clan (see `clanBy` overrides). */
export function clanAffiliationOf(p: Person, clanId: string): ClanAffiliation {
	if (p.clanBy?.[clanId]) return p.clanBy[clanId]!;
	if (p.clan?.trim() === clanId) return 'blood';
	return 'marriage';
}

/** Youngest → oldest within a clan roster; missing birth years last. */
export function compareClanMembers(a: Person, b: Person): number {
	const bornA = a.born ?? Number.NEGATIVE_INFINITY;
	const bornB = b.born ?? Number.NEGATIVE_INFINITY;
	if (bornB !== bornA) return bornB - bornA;
	return compareNames(a, b);
}

/** Clan index cards — most members first, then importance. */
export function compareClanEntries(a: Person, b: Person): number {
	const count = clanMembersOf(b.id).length - clanMembersOf(a.id).length;
	if (count) return count;
	return compareWikiEntries(a, b);
}

/** Most important member — spotlight portrait on clan cards. */
export function clanSpotlightOf(clanId: string): Person | undefined {
	const members = PROFILES.filter(
		(p) => (p.entity == null || p.entity === 'god') && clanIdsOf(p).includes(clanId)
	);
	if (!members.length) return undefined;
	return [...members].sort(compareWikiEntries)[0];
}

/** Characters / gods who list this clan entity id in `clan` / `clans`. */
export function clanMembersOf(clanId: string): Person[] {
	return PROFILES.filter(
		(p) => (p.entity == null || p.entity === 'god') && clanIdsOf(p).includes(clanId)
	).sort(compareClanMembers);
}

/** Filter chips — political kingdoms only (`other` and 저승 are not nations). */
export const WIKI_KINGDOMS = (
	Object.keys(KINGDOMS) as Person['kingdom'][]
).filter(isWikiKingdomChip);

export const WIKI_TOTAL = PROFILES.length;
