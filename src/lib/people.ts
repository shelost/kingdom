/**
 * Cast of the chronicle.
 *
 * Ages shown in the prose are *derived* from `born` and the year of the entry
 * they appear in — the story text no longer carries hardcoded ages.
 * `aliases` are the surface forms that appear in the prose.
 */

import { RELATIONSHIPS, CHART_NODES } from '$lib/relations';
import { PLACE_PROFILES, type PlaceKind } from '$lib/places';
import { ECONOMY_PROFILES } from '$lib/economyProfiles';
import { LANGUAGE_PROFILES, type LanguageSpec } from '$lib/languages';
import { TOMB_PROFILES } from '$lib/tombs';
import { PHRASES } from '$lib/phrases';
import { SLOGANS } from '$lib/slogans';
import { WORDS } from '$lib/words';
import { SWORDS } from '$lib/swords';
import { ANIMALS } from '$lib/animals';
import { FLOWERS } from '$lib/flowers';
import { INSTRUMENTS } from '$lib/instruments';
import { CLOTHING } from '$lib/clothing';
import { RELICS } from '$lib/relics';
import { CULTURE } from '$lib/culture';
import { HALL_MODEL } from '$lib/hallModels';
import { SAMHAN_CULTURE } from '$lib/samhanCulture';
import { EVENT_PROFILES } from '$lib/events';
import { CIVILIZATIONS } from '$lib/civilizations';
import { PERSONA_META } from '$lib/personaMeta';
import { L3K_CAST } from './hojokCast';
import { LIFE_ARCS, type LifeArcStep } from '$lib/lifeArcs';
import { staticAsset } from '$lib/staticAsset.svelte';
import PORTRAITS from '$lib/data/portraits.json';
import JOUGWAN_PORTRAITS from '$lib/data/jougwan-portraits.json';

export type { LifeArcStep };

export interface LifeEvent {
	year?: number;
	label: string;
	/** Where the thing is at this stop. Relic timelines use it. */
	where?: string;
}

/** How a nation is, in the mouths of the chronicle. English for now. */
export interface NationCharacter {
	/** The house words, like a Hogwarts house: five or so traits a reader can hold at a glance. */
	traits?: string[];
	/** The temper in one breath: love, war, wealth. */
	temper: string;
	strengths: string;
	weaknesses: string;
	/** The casual thing the other kingdoms say. */
	said: string;
}

export type NationMark = 'rise' | 'high' | 'hold' | 'fall' | 'low';

/** A turn that moves the balance. One event lives on one nation. */
export interface NationTurn {
	year: number;
	event: string;
	who: string;
	/** Episode titles that tell it. */
	episodes?: string[];
	mark: NationMark;
}

/**
 * An office or rank held in life — chronological on `Person.career`.
 * Ages are derived in the wiki from `born` + `from`/`to`; do not store them here.
 * Omit `to` when the post lasts until death or is still held.
 */
export interface CareerOffice {
	title: string;
	korean?: string;
	hanja?: string;
	/** Wiki organization (or nation) id — CV title links to that entry’s chart. */
	org?: string;
	from?: number;
	to?: number;
	note?: string;
}

export type BondKind = 'love' | 'affair' | 'rival' | 'kin' | 'sworn' | 'mentor' | 'ally';

/**
 * What sits on top of a relationship — the icon on its wiki card tag. Finer than
 * `BondKind`: kin splits into parent / sibling / spouse / family, and a rivalry
 * that kills becomes `enemy`. Unset falls back from `bond` (see `tieStages`).
 */
export type TieKind =
	| 'romance'
	| 'liege'
	| 'parent'
	| 'mother'
	| 'step'
	| 'sibling'
	| 'spouse'
	| 'family'
	| 'friend'
	| 'rival'
	| 'enemy'
	| 'mentor'
	| 'ally';

/**
 * Divine class for gods (and rare demigod-touched founders).
 * S = Creator (Hannim) above the Three Realms; I rules one of the Three;
 * II broad nature; III specific office/territory; demigod = semi-divine founders.
 */
export type GodTier = 'S' | 'I' | 'II' | 'III' | 'IV' | 'demigod';

/**
 * A year-bounded face of the same person — prince vs king, childhood name vs
 * temple title. `from` inclusive, `until` exclusive. Omit either end for open.
 * Unset fields fall back to the person’s base `name` / `title` / `avatar`.
 *
 * Naming scheme:
 * - A coronation that brings a reign name changes `name` / `korean` / `hanja`
 *   (`King Muyeol` · 무열왕 · 武烈王).
 * - A promotion keeps the person’s own name (inherit it from the base) and carries
 *   the new rank in `title` (EN) and `titleKo` (KO): Yeon Gesomun stays 연개소문,
 *   `titleKo: '대막리지'`. A promotion with no new portrait omits `avatar`; the base
 *   portrait shows, so an evolution card `from` → `look` may share one face.
 * - A stage that exists only to be pinned (`from` of an evolution, a god’s
 *   other form) sets `lookOnly`, so year lookups never land on it.
 */
export interface PersonStage {
	/** Stable slug for explicit `look` hints on story blocks — e.g. `queen`, `king`. */
	id?: string;
	from?: number;
	until?: number;
	name?: string;
	korean?: string;
	/** The name in hanja for this stage (a reign name like 武烈王); else the person's. */
	hanja?: string;
	title?: string;
	/** Korean rank or office for this stage (대막리지, 태대각간) — the name stays in `korean`. */
	titleKo?: string;
	avatar?: string;
	/** Wiki chip — e.g. "As queen", "In his last years". */
	label?: string;
	/** An outfit, not a period of life: used only when a block or still pins this `id`, never by year. */
	lookOnly?: boolean;
	/** One-line description of the outfit or stage (wiki notes). */
	blurb?: string;
}

/** Hierarchy node for organization wiki charts (click → profile when `id` is a person). */
export interface OrgChartNode {
	id: string;
	role?: string;
	/** Parent node id; `null` / omitted = root. */
	reportsTo?: string | null;
}

/**
 * How a name sounds in another tongue: a Latin transcription, the same sound spelled in
 * Hangul, and a native script where the tongue has one. A READING (modern scholars'
 * reconstruction or the standard Mandarin sound), never a record of what the man was called.
 */
export interface SpokenName {
	/** Pinyin with tone marks for Mandarin; a Turkologist's transcription for Old Turkic. */
	latin: string;
	/** The sound spelled in Hangul. */
	hangul: string;
	/** Native script. Mandarin leaves it out and the wiki shows the person's `hanja`. */
	script?: string;
	/** An office or banner name that goes with it (白虎 / Bái Hǔ / 바이후), same three layers. */
	title?: { script: string; latin: string; hangul: string };
	/** One line on how sure it is. */
	note?: string;
}

export interface Person {
	id: string;
	name: string; // display name
	korean?: string;
	hanja?: string;
	/** Mandarin sound of the hanja name (Chinese-named figures only). */
	chinese?: SpokenName;
	title?: string; // "King Muyeol of Silla"
	/** Seat in that kingdom's king-list (27 = 제27대). Parsed from the title when omitted. */
	regnal?: number;
	/**
	 * Encyclopedia kind. Omit for mortal characters.
	 * `god` = deities / divine figures; `concept` = systems & ideas;
	 * `organization` = councils, orders, courts (wiki-browsable);
	 * `tribe` = peoples without a drawn border (Emishi, Malgal, Khitan, …);
	 * `group` = named ensembles of characters (Four Dragons, Three Founders, …);
	 * `clan` = blood houses (Yeon, Eight Clans, Kim lines, …);
	 * `animal` = named horses and mythic creatures (Hangyul, Samjogo, …);
	 * `flower` = Western Flower Field blooms (Bone-Hone, Ruin-Human, …);
	 * `instrument` = instruments the cast plays (gayageum, geomungo, …);
	 * `clothing` = crowns, caps and helms (Tree Crown, Jougwan, …);
	 * `relic` = carved posts and kept objects that are not blades or cloth (jangseung, …);
	 * `culture` = how people lived: hair, dress, arms, rites, customs and the house (Sangtu, Sodo, Gudeul, …);
	 * `nation` / `relationship` / `place` / `sword` / `event` as named.
	 * Household idioms are `concept` with `conceptKind: 'idiom'`.
	 * Map eras are `era`. The great pacts (Love, Blood, Iron, the West) are `alliance`.
	 * Prophesied individuals (the King for All, the God King, Miruk) are `figure`.
	 * Faiths and the shift between them are `belief`.
	 */
	entity?:
		| 'god'
		| 'concept'
		| 'organization'
		| 'tribe'
		| 'group'
		| 'clan'
		| 'nation'
		| 'relationship'
		| 'place'
		| 'sword'
		| 'animal'
		| 'flower'
		| 'instrument'
		| 'clothing'
		| 'relic'
		| 'culture'
		| 'language'
		| 'event';
	/** A language profile’s three layers (what they spoke, the story’s mouth, today’s equivalent); see languages.ts. */
	language?: LanguageSpec;
	/**
	 * Offensive record. `battle` is one clash, `phase` is one of the five fronts,
	 * `phases` is the war as a set. The place is the name; the prefix (“Siege of”) is the light half.
	 */
	event?: {
		kind: 'battle' | 'phase' | 'phases';
		prefix: string;
		place: string;
		prefixKo?: string;
		placeKo?: string;
		war?: string;
		when?: string;
		whenKo?: string;
		scale?: number;
		placeId?: string;
		/** Place still, when one exists. The card crops it wide. */
		thumb?: string;
		/** Simple mark when there is no still: siege, field, ambush, naval, raid. */
		mark?: 'siege' | 'field' | 'ambush' | 'naval' | 'raid';
		nations: { kingdom: Person['kingdom']; label: string; labelKo?: string; wikiId: string }[];
		/** Invading nations, left. `won` is the side that took the field. */
		attackers?: {
			side: string;
			kingdom: Person['kingdom'];
			label: string;
			labelKo?: string;
			wikiId: string;
			won: boolean;
			lead?: { name: string; personId?: string };
		}[];
		/** Defending nations, right. */
		defenders?: {
			side: string;
			kingdom: Person['kingdom'];
			label: string;
			labelKo?: string;
			wikiId: string;
			won: boolean;
			lead?: { name: string; personId?: string };
		}[];
		/** Chronicle episodes that stage this clash, when any do. */
		episodes?: { title: string; ko: string }[];
		/** Rough strengths already in the record. One line per side. */
		numbers?: { side: string; count: string; countKo?: string }[];
		commanders: { name: string; side: string; personId?: string }[];
	};
	/**
	 * Concept shelf: `idea` = system, rite, or abstract (default when omitted);
	 * `era` = a span on the border timeline; `figure` = a prophesied office;
	 * `belief` = a faith; `game` = Gyuku, Baduk, Janggi.
	 * `slogan` = a modern political slogan in seventh-century dress (`slogans.ts`).
	 * `idiom` / `alliance` stay in the data for story links but are hidden from the wiki.
	 */
	conceptKind?: 'idiom' | 'idea' | 'era' | 'alliance' | 'figure' | 'belief' | 'game' | 'slogan';
	/**
	 * Slogans only: the modern original this one parodies. `of` is its English, `native` its own
	 * wording where that is not English, `from` who said it and when. The original is real; the
	 * seventh-century version is the chronicle's invention.
	 */
	parody?: { of: string; native?: string; from: string };
	/** Which faith an Idea sits under when Concepts are sorted by belief. */
	ideaFaith?: 'musok' | 'buddhism' | 'daoism' | 'confucianism' | 'christianity' | 'chundo';
	/** KFA = King for All (Samhan). TGK = The God King / later age. */
	ideaBook?: 'kfa' | 'tgk';
	/**
	 * Culture shelf: hair and body, dress, arms, callings (the warrior, the priest), rites,
	 * myths, sacred ground, customs, house and table.
	 */
	cultureKind?: 'hair' | 'dress' | 'arms' | 'role' | 'rite' | 'myth' | 'site' | 'custom' | 'home';
	/**
	 * Culture shelf: where the thing comes from, one people only (Heewon, 2026-12-07: no
	 * "shared"). Korea = the Samhan kingdoms. The `nature` says where the line is not clean.
	 * Objects take it from their kingdom when it is unset (`cultureOriginOf` in `wiki.ts`).
	 */
	origin?: 'korea' | 'china' | 'japan';
	/** A finer place inside the origin, the breadcrumb's second step: Korean › Northern. */
	region?: 'north' | 'south' | 'silla' | 'baekje' | 'goguryeo' | 'gaya' | 'buyeo' | 'tamla';
	/** A relic-hall piece id: the card shows the real 3D piece, turning on hover (`hallModels.ts`). */
	model?: string;
	/**
	 * Culture shelf: particular pieces of this kind, shown under the entry. `model` is a relic-hall
	 * piece (drawn in 3D); `id` a wiki profile to open, when the piece has one.
	 */
	examples?: { name: string; ko?: string; note: string; model?: string; id?: string }[];
	/**
	 * Flower shelf: `revive` = the six that raise the dead;
	 * `curse` = laugh / weep / fight / flame / rich / kind / ruin;
	 * `life` = Samsin’s one-bloom-one-person flower.
	 */
	flowerKind?: 'revive' | 'curse' | 'life';
	/**
	 * Organization ids this character belongs to (Hwarang, High Summit, …).
	 * Reverse lookup on org pages via `membersOf` in wiki.ts.
	 */
	orgs?: string[];
	/**
	 * Hwarang cohort — numeric class from entry year (`year − 559`; Class 1 = 560).
	 * `HWARANG_CLASSES` pins famous rooms (Jukji with Pumsuk at 74). Filled during profile merge.
	 */
	hwarangClass?: {
		id: string;
		label: string;
		korean?: string;
		initiated?: number;
		/** Stable chip colour for this class (see `HWARANG_CLASS_COLORS`). */
		color?: string;
	};
	/**
	 * Group ids this character or place belongs to (named ensembles — Four Dragons,
	 * Three Sacred Bones, …). Reverse lookup via `groupMembersOf`
	 * in wiki.ts; display order may be pinned in `GROUP_ROSTERS`.
	 */
	groups?: string[];
	/**
	 * Org-chart seats for `entity: 'organization'` (and `'group'`).
	 * `id` is usually a person id; synthetic seats may use `_seat-n`.
	 */
	orgChart?: OrgChartNode[];
	/**
	 * Character accent hex. Prefer this over kingdom default / COLOR table.
	 * Only characters (and rare dual-tone gods) need special colours —
	 * places/nations/concepts stay on kingdom defaults unless already set.
	 */
	color?: string;
	/**
	 * Optional second accent when a figure is dual-coded (e.g. Heaven–Earth King:
	 * red + blue). UI shows a dual chip; `colorOf` still returns the primary.
	 */
	colorSecondary?: string;
	/**
	 * Era / generation chips for wiki filter & detail — **characters only**.
	 * Gods, nations, places, concepts, and relationships do not carry eras.
	 * Slugs: `gen-i` | `gen-ii` | `gen-iii` | `joseon` | `founders` | `legends`
	 */
	tags?: string[];
	/**
	 * Realm / domain for gods (and rare place-bound powers).
	 * Shown as a colored chip on wiki cards and detail — EN + KO.
	 */
	realm?: { en: string; ko: string };
	/**
	 * Divine class. Drives wiki default sort among gods (and mixed lists):
	 * S → I → II → III → IV → demigod → unranked.
	 * I Lords · II Domains · III Roles · IV Particulars (place-bound).
	 */
	godTier?: GodTier;
	/**
	 * Prior office-holder who stepped down (Heaven–Earth King, Sara).
	 * Wiki shows a Retired tag; the domain disc still names the old charge.
	 */
	retired?: boolean;
	/**
	 * The article gives away a later turn — who inherits a court, a death the
	 * chronicle has not spent yet. The wiki marks it and can hide it.
	 */
	spoiler?: boolean;
	/**
	 * Civilization pages only: the period title of the ruler of that world
	 * (Huangdi, Wanggum, Augustus…). Shown on the wiki detail and compressed card.
	 */
	rulerTitle?: { en: string; ko: string; native?: string; gloss?: string };
	/**
	 * Civilization pages only: the modern English (and optional Korean) name
	 * a reader knows today — China, Korea, The Steppe, Southeast Asia…
	 */
	modernName?: { en: string; ko?: string };
	kingdom:
		| 'silla'
		| 'baekje'
		| 'goguryeo'
		| 'buyeo'
		| 'jolbon'
		| 'tang'
		| 'gaya'
		| 'yamato'
		| 'tamla'
		| 'joseon'
		| 'laterbaekje'
		| 'taebong'
		| 'goryeo'
		| 'underworld'
		| 'other';
	born?: number; // negative = BCE
	died?: number;
	bornApprox?: boolean;
	/** The record gives no birth year; `born` is the story's own. Shown in pink. */
	bornInvented?: boolean;
	/** The record gives no death year; `died` is the story's own. Shown in pink. */
	diedInvented?: boolean;
	main?: boolean; // the three leads
	/**
	 * Manual nudge to wiki relevance (see `relevanceScore` in wiki.ts).
	 * Negative sinks unused myth furniture (the ten hells, the mythical rivers)
	 * below every name the chronicle actually speaks.
	 */
	weight?: number;
	/**
	 * Which silhouette stands in when there is no portrait. Only needed for
	 * people the relationship chart does not already place (see `avatarOf`);
	 * on a `concept` it is also what marks the record as a body rather than
	 * an institution.
	 */
	gender?: 'm' | 'f';
	avatar?: string; // profile picture, e.g. "/ch_chunchu.png"
	/** Organization seal (`/crest_*.png`). Drawn on the org thumbnail and on its members. */
	crest?: string;
	/** The great crest of a Baekje house: the full device with the deformed ring of its name (`/crests/baekje-clans/<slug>-crest.png`). */
	greatCrest?: string;
	/** A clan crest: what it follows, and what is real and what invented (shown in the wiki infobox). */
	crestNote?: string;
	/** Korean of `crestNote`. */
	crestNoteKo?: string;
	/**
	 * Iconic profile poster (not the `ch_*.png` bust). Wiki gallery pins this
	 * still first — e.g. `https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/yushin_sword_vertical.png?v=1794204532445`, `https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_gesomun.jpg?v=1794202203423`.
	 */
	poster?: string;
	/**
	 * Extra gallery stills after the poster (ensemble 2:1 boards, fun variants).
	 * Group/clan/org pages keep the tenebristic `avatar` as the landscape hero.
	 */
	stills?: string[];
	photo?: string; // real photograph (nations), e.g. "https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/nations/silla.jpg?v=1794205434837"
	photoCredit?: string;
	tagline: string; // one line, shown in the hover card
	/*
	 * Profile prose — quote, first/last line, arc, lifeArc, nature, voice, events,
	 * character, turns, object, ideologyNote — reaches the browser apart from the
	 * rest (vite-plugin-people-detail.ts). A component that shows it waits for
	 * `peopleDetail.ready` ($lib/peopleDetailState.svelte); the server has it all.
	 */
	/** Defining line shown large on the profile panel — prefer actual chronicle dialogue. */
	quote?: string;
	/**
	 * First line this character speaks in the chronicle (EN; optional KO).
	 * Wiki profiles surface these as bookends with `lastLine`.
	 */
	firstLine?: { en: string; ko?: string };
	/**
	 * Last mortal line in the chronicle (EN; optional KO).
	 * Reaper / soul talk comes after this in death scenes.
	 */
	lastLine?: { en: string; ko?: string };
	arc?: string; // short blurb of the whole journey; long paragraphs live on gods/places
	/** Korean of `arc` — life-arc blurbs, and encyclopedia entries in Korean mode. */
	arcKo?: string;
	/** Inner-journey beats: title + sentence, then a canon turn / episode. */
	lifeArc?: LifeArcStep[];
	/** Temperament / philosophy — how they move through politics and love. */
	nature?: string;
	/** National character, on the nation wiki page. */
	character?: NationCharacter;
	/** High, low, rise, fall, hold. One list per nation; an event is not repeated. */
	turns?: NationTurn[];
	/** Korean of `nature` when the reader is in Korean. */
	natureKo?: string;
	/**
	 * How they talk: rhythm, habits, register (Korean speech levels included) and
	 * what they never say. The voice bible for anyone writing their lines; also
	 * fed to “Chat as…”.
	 */
	voice?: string;
	/**
	 * Ring-pommel blade — unique for those who fight (or rarely do).
	 * Decoration read character the way a crest does.
	 */
	blade?: string;
	/** Ring-pommel motif only (`/sword_*.png`) — pommel ECU stills. Full-blade stills attach `/sw_bidam.png` and do not attach this close-up. */
	swordImage?: string;
	/**
	 * Named object board (`/obj_*.png` in static) — chariot, relic, vehicle.
	 * Same hook as `swordImage` / `binyeoImage`: wiki + GenerateImage DNA.
	 */
	objectImage?: string;
	/** Prose for the object board (chariot, relic) — wiki caption beside `objectImage`. */
	object?: string;
	/** Unique binyeo — hairpin that hints at a woman’s station and nature. */
	binyeo?: string;
	/** Binyeo illustration (`/bn_*.png` in static). */
	binyeoImage?: string;
	events?: LifeEvent[];
	/** Offices and ranks held — chronological. Wiki derives ages from `born`. */
	career?: CareerOffice[];
	/** Year-scoped name / title / portrait overrides (prince → king, etc.). */
	stages?: PersonStage[];
	aliases: string[];
	/**
	 * Lived-in epithets (OP/Naruto-style). Shown in wiki/profile.
	 * Distinctive ones should also appear in `aliases` so prose links;
	 * disputed or ultra-generic titles stay here only to avoid false positives.
	 */
	sobriquets?: string[];
	/**
	 * English wiki hero name when it should differ from chronicle `name`
	 * (Sky Princess for Samsin; Junggyun for the Lady of the Right View).
	 */
	wikiName?: string;
	/**
	 * Companion epithet on wiki cards and the profile hero, English only.
	 * Kings: Silla is “Noun King”, Goguryeo an agent noun, Baekje the regnal number.
	 */
	epithet?: string;
	/**
	 * Surname seal drawn in place of a portrait (L3K castle lords, and anyone
	 * whose face has not been painted). One character is a circle; two or more
	 * (皇甫, 明臨) read as a pill. A real `avatar` still wins.
	 */
	seal?: string;
	/**
	 * Place in Wang Geon’s marriage list: the number of the first daughter
	 * this man gave him. Sisters share the number. Lords with no daughter
	 * in that list stay unnumbered.
	 */
	hojokOrder?: number;
	/**
	 * Clan entity id (`clan-yeon`, `clan-satek`, …) when known.
	 * Free-text leftovers are still accepted by `clanOf` for display.
	 */
	clan?: string;
	/**
	 * Additional clan affiliations (e.g. Sosuno: Yeon by birth + Go by marriage).
	 * Primary remains `clan`; membership lookups include both.
	 */
	clans?: string[];
	/**
	 * Per-clan affiliation override. Default: primary `clan` = blood;
	 * `clans[]` = marriage (maternal eight-clan claims may set `blood` here).
	 */
	clanBy?: Partial<Record<string, 'blood' | 'marriage'>>;
	/**
	 * Map place subtype when `entity: 'place'` — drives Cities vs Places vs Rooms wiki filters.
	 */
	placeKind?: PlaceKind;
	/**
	 * Parent city id when this place is not itself a city (`placeKind !== 'city'`).
	 * Wiki hierarchy: Place or Room → City → Kingdom / Nation.
	 */
	cityId?: string;
	/** Silla bone rank or equivalent caste note when lore states it. */
	boneRank?: string;
	/**
	 * Goguryeo / Jolbon 부 (the five tribes that became the five commands), when
	 * `clan` does not already say it: `clan-go` is the royal house, `clan-yeon` the
	 * crow East (see `ranks.ts`). Matches the five-tribes and High Summit diagrams.
	 */
	tribe?: 'royal' | 'east' | 'central' | 'west' | 'south' | 'north';
	/** Optional tastes / soft spots for denser infobox rows — never invent. */
	likes?: string;
	/**
	 * Modern-gloss political affiliation. Tang is “the West” in-period;
	 * the label is meant to rhyme with later debates (westernization vs modernization).
	 */
	ideology?: string;
	/** One-line gloss for the wiki — period politics in a modern frame. */
	ideologyNote?: string;
	/**
	 * Explicit kin rows for the wiki infobox. When omitted, `familyOf` derives
	 * from relationship profiles (kin → love as Spouse).
	 */
	family?: { id: string; role: string }[];
	/**
	 * Strong personality trait tags for LLM chat (merged from personaMeta when set).
	 */
	personality?: string[];
	/**
	 * Hand-authored LLM system prompt for “Chat as…” / wiki “LLM prompt”.
	 * Alias field `llmPrompt` is accepted and normalized onto `prompt`.
	 * When omitted, `buildChatPrompt` synthesizes from personality / nature / arc.
	 */
	prompt?: string;
	/** Preferred wiki label alias for `prompt`. */
	llmPrompt?: string;
	/** For relationships: the two people this edge connects. */
	between?: [string, string];
	/** For relationships: the nature of the bond. */
	bond?: BondKind;
	/** For relationships: the icon on the card tag, when `bond` alone is too coarse. */
	tie?: TieKind;
	/**
	 * For relationships that turn: each stage in order (king and vassal, then enemies). The last is where it ends; overrides `tie`.
	 * A stage that is several ties at once is an array: `[['liege', 'romance']]` is queen and marshal and in love, all along.
	 */
	ties?: (TieKind | TieKind[])[];
	/** For groups: the members never met — a set history drew, not a company that sat together. */
	historical?: boolean;
	/** For relationships: the pair's one-line dynamic (shown as the wiki “Dynamic” row). */
	dynamic?: { en: string; ko: string };
	/** One-to-three-word wiki summary (“Loyalty”, “Girl Dad”): the card headline and the profile's short description. */
	summary?: { en: string; ko: string };
	/** For relationships: story image slot id of the bond's cover still (wiki hero + first in gallery). */
	still?: string;
	/**
	 * For relationships: the locked place (or places) this bond lives in.
	 * Wiki “Place” row + reverse list on the place page.
	 */
	placeId?: string | string[];
	/**
	 * A worthy's own ground — one place that is his, not a capital.
	 * Yushin the three goddess mountains, Chunchu his study, Bupmin the Yearning Stone,
	 * Euija the rear garden, Gyebek Virtuous Flowers Cliff, Gesomun Jumong's cavern.
	 */
	space?: string;
	/**
	 * For sword profiles: person ids who wield or wielded this blade
	 * (primary / most recent first). Reverse lookup via `swordsOf` in wiki.ts.
	 * For animal profiles: the rider, or the people a guardian creature leads
	 * (reverse lookup via `animalsOf`). For instrument profiles: the players
	 * (reverse lookup via `instrumentsOf`).
	 */
	owners?: string[];
	/** Wiki roster heading for `owners` — defaults to “Owners” (animals: “Rider”, “Guided”). */
	ownersLabel?: string;
	/**
	 * Who made it: a guild (`guild-sword`) and/or a maker (`gujincheon`), guild first. Shown as “Made by”
	 * on the piece, and as “Works” on the maker’s page (`worksOf` in wiki.ts).
	 */
	madeBy?: string[];
	/** Group profiles: split the wiki Members grid into bands by each member’s kingdom. */
	rosterBy?: 'kingdom';
	/** Chart layout hint (people nodes that appear on the relationship graph). */
	chart?: { x: number; y: number };
}

export const KINGDOMS: Record<
	Person['kingdom'],
	{ label: string; korean?: string; color: string; flag?: string; icons?: string }
> = {
	silla: {
		label: 'Silla',
		korean: '신라',
		color: '#3E79E4',
		flag: '/flag_silla.svg',
		icons: 'crown · heavenly horse · blue · moon · love'
	},
	baekje: {
		label: 'Baekje',
		korean: '백제',
		/** Slightly darker amber-orange so white regnal digits stay readable on the badge. */
		color: '#E09A2E',
		flag: '/flag_baekje.svg',
		icons: 'crown · heavenly deer · yellow · stars · loyalty'
	},
	goguryeo: {
		label: 'Goguryeo',
		korean: '고구려',
		color: '#C30000',
		flag: '/flag_goguryeo.svg',
		icons: 'crown · three-legged crow · red · sun · will'
	},
	buyeo: {
		label: 'Buyeo',
		korean: '부여',
		color: '#7a2430',
		icons: 'egg · burgundy silk · river-capital · foster roof'
	},
	jolbon: {
		label: 'Buyeo',
		korean: '졸본',
		color: '#4a6741',
		icons: 'five animal roofs · pine · packed earth · crow first'
	},
	tang: { label: 'Tang', korean: '당', color: '#b45309', flag: '/flag_tang.svg', icons: 'dragon · gold · empire' },
	gaya: {
		label: 'Gaya',
		korean: '가야',
		color: '#8b5cf6',
		flag: '/flag_gaya.svg',
		icons: 'six eggs · iron · purple'
	},
	yamato: {
		label: 'Yamato',
		korean: '왜',
		color: '#ec4899',
		flag: '/flag_wa.svg',
		icons: 'rising sun · cherry · sea lanes'
	},
	tamla: {
		label: 'Tamla',
		korean: '탐라',
		color: '#f97316',
		flag: '/flag_tamla.svg',
		icons: 'oranges · island · three princes'
	},
	laterbaekje: {
		label: 'Later Baekje',
		korean: '후백제',
		color: '#e6b325',
		flag: '/flag_baekje_later.png',
		icons: 'dragon ring · yellow · Wansan'
	},
	taebong: {
		label: 'Taebong',
		korean: '태봉',
		color: '#e08a14',
		flag: '/flag_taebong.png',
		icons: 'dharma wheel · lotus · bundled swords'
	},
	goryeo: {
		label: 'Goryeo',
		korean: '고려',
		color: '#9b2c2c',
		flag: '/flag_goryeo.png',
		icons: 'pale gold · roundel · Songak'
	},
	joseon: {
		label: 'Joseon',
		korean: '조선',
		color: '#1a4d6d',
		icons: 'sandalwood · mandate · afterlife of the name'
	},
	underworld: {
		label: 'Land of the Dead',
		korean: '저승',
		color: '#5f5f6b',
		icons: 'ledger · crow · borders of the dead'
	},
	other: { label: 'Other', korean: '그 밖', color: '#8a8a94' }
};

export const PEOPLE: Person[] = [
	{
		id: 'bohee',
		name: 'Bohee',
		korean: '보희',
		kingdom: 'silla',
		gender: 'f',
		title: 'Elder sister of Munhee',
		tagline: 'Dreamed she drowned the capital, and sold the dream for a silk skirt.',
		quote: "Silence is also a stitch.",
		binyeo: 'Silk-wrapped wooden binyeo — plain timber under the wrap; the dream went with the skirt.',
		events: [
			{ year: 625, label: 'Sells the dream. Declines to sew a nobleman’s coat.' }
		],
		aliases: ['Bohee'],
		family: [
			{ id: 'munhee', role: 'Sister' },
			{ id: 'yushin', role: 'Brother' },
			{ id: 'yoseok', role: 'Daughter' },
			{ id: 'gaejimun', role: 'Son' },
			{ id: 'geodeuk', role: 'Son' },
			{ id: 'madeuk', role: 'Son' }
		]
	},
	{
		id: 'haemosu',
		avatar: '/ch_haemosu.png',
		objectImage: '/obj_haemosu_chariot.png',
		object:
			'Five-dragon gold sun-chariot — two spoked wheels, open floor, curved rail, yoke; dragons jade, azure, crimson, gold, white. Same vehicle forever. Exile road: pale gold-white sun-fox (`/obj_haemosu_fox.png`), the heat that walks when the chariot cannot.',
		name: 'Haemosu',
		korean: '해모수',
		hanja: '解慕漱',
		entity: 'god',
		godTier: 'II',
		gender: 'm',
		kingdom: 'goguryeo',
		title: 'Sun',
		realm: { en: 'Sun', ko: '태양' },
		tagline: 'Drove the sun’s chariot every day of his life and stopped it exactly once.',
		quote: "I stop the chariot once. That once is enough.",
		arc: 'Made in Hanul by the Heaven–Earth King’s three Elemental Warriors, Bul, Uré and Byurak, of fire, thunder and lightning: their son in all but birth. Sun under Sobyul’s 이승 — Class II beside Ibiga (sky) and the Samsin (life). Not Lord of Heaven, not Son of Heaven, but the light that still answers desire. He is the sun that was not shot: when Heaven–Earth King’s twins drop the extra noon, the long-haired 해 keeps flying. Sobyul gives him their father’s five-dragon chariot so the sky stays on time. His younger brother falls with a golden arrow in his chest; Daebyul names that one Haewonmek and sets him on the night-road. He crosses the sky on schedule until Yuhwa in the Amnok shallows breaks the schedule; Habek casts her out; Jumong is born of that heat. Haemosu leaves the fetch-job alone until the river, once, for his son — Class II still outranks the fetch. When Yuhwa dies he does not send the dark: he comes himself, and she takes the night as moon. A territorial god: where the chariot passes, the day belongs to him.',
		nature:
			'Feral horny sun-god — optimistic jock of the life gods, most extroverted of Haemosu–Ibiga–Samsin. Easy, greedy, heat-as-appetite; stops the chariot once and never apologizes for wanting. In the copper room he is a fuckboy overridden by lust, not a romantic: Mommae-register body talk (몸매, thighs, bounce), unfinished and filthy, soft sexy skin wiping his brain. Not a tourist: he does not count the girls out loud or ask the river for a tour. Talks like a bright athlete who broke the rules on purpose — “hey,” “wait,” grab first. Has a younger 해 who walked the dark instead of the sun’s chariot; he will shove that one off a riverbank for Jumong and clap him on the shoulder afterward. Death is not his office — except once, for her.',
		voice:
			'Feral, greedy, sunny. Want comes before thought (“hey”, “wait”, “stop the chariot”): short boasts and commands, and no shame when he talks about Yuhwa or Jumong. He never sounds like a tourist describing the view, and among the gods he pulls rank like a big brother. Korean: easy 반말 to everyone.',
		events: [
			{ label: 'Made by the three Elemental Warriors, Bul, Uré and Byurak, of fire, thunder and lightning.' },
			{ label: 'Sobyul gives him Heaven–Earth King’s five-dragon chariot; he keeps the sky on time.' },
			{ label: 'Sees Yuhwa in the shallows of the Ubal and comes down.' },
			{ label: 'Builds a copper room on the riverbank in an afternoon.' },
			{ label: 'A sun-fox walks Yuhwa the exile road to Buyeo.' },
			{ year: -37, label: 'Blocks Haewonmek at the river so Jumong may cross.' },
			{ label: 'Takes Yuhwa’s soul himself; she keeps the moon.' }
		],
		aliases: ['Haemosu'],
		family: [
			{ id: 'hwadeok', role: 'Maker' },
			{ id: 'beongae', role: 'Maker' },
			{ id: 'byeorak', role: 'Maker' },
			{ id: 'haewonmek', role: 'Brother' },
			{ id: 'yuhwa', role: 'Consort' },
			{ id: 'jumong', role: 'Son' },
			{ id: 'haeburu', role: 'Son' }
		]
	},
	{
		id: 'habek',
		avatar: '/ch_habek.png',
		name: 'Habek',
		korean: '하백',
		hanja: '河伯',
		entity: 'god',
		godTier: 'IV',
		gender: 'm',
		kingdom: 'goguryeo',
		title: 'God of the Amnok River',
		realm: { en: 'Amnok River', ko: '압록강' },
		tagline: 'Ruled a river the way kings rule borders — and cast out a daughter for crossing one.',
		quote: "The Amnok keeps its own court.",
		nature:
			'River sovereign, not a dad in a sitcom. Speaks in full sentences like a border king: cold, formal, rhetorical. Never slang. Never telegram. He interrogates, then sentences — exile without negotiation. Korean: 하오체 / 하라체.',
		arc: 'River-god of the Amnok, father of Yuhwa. He keeps a court under the current — vassals of fish and turtle, borders of mist — and when the sun god takes his daughter he answers as a sovereign, not a peasant: exile, not negotiation. Jumong’s claim later runs through his blood whether Habek wills it or not. Territorial: the Amnok’s mist is his seal.',
		events: [
			{ label: 'Casts Yuhwa out for loving Haemosu.' },
			{ label: 'His river later bridges Jumong’s flight on the backs of fish and turtles.' }
		],
		family: [
			{ id: 'hwahye', role: 'Daughter' },
			{ id: 'wihye', role: 'Daughter' },
			{ id: 'yuhwa', role: 'Daughter' }
		],
		aliases: ['Habek', 'Habaek', '하백', '河伯']
	},
	{
		id: 'suhoryong',
		name: 'Sabimir',
		korean: '사비미르',
		entity: 'god',
		godTier: 'IV',
		gender: 'm',
		kingdom: 'baekje',
		title: 'Guardian Dragon of Baekje',
		realm: { en: 'The White River · the deep pool below Sabi', ko: '백마강 · 사비 아래 깊은 못' },
		color: '#dfe9ea',
		tagline: 'He keeps the White River. He does not keep the king.',
		quote: 'I keep the water. Somebody older keeps the keeper.',
		nature:
			'The river dragon of Baekje, the one the Sabi fishermen will not name above a whisper. Pearl-white scales, a mane of river weed gone silver, four claws to a foot, a yeouiju in his mouth, eyes the colour of a coin seen through current, and a coil as long as the pool is deep. He lies round whatever the Baekje kings have dropped in the White River over seven centuries and counts it, because counting is what a guardian does. Heavy, slow, courteous; he speaks the way deep water moves, a word at a time and nothing wasted. He is not a lord of the dead and not a lord of the living: he is a gate-warden of one river, grade seven in the chronicle’s own civil service, and he knows it. Older than the kingdom, he has outlasted three dynasties of river-kings and is not in any hurry to meet a fourth. He judges a swimmer by one test, whether the man meant to give back what he took. His name is plain Korean, Sabi and 미르, the old native word for a dragon (record: the Hunmong Jahoe of 1527 glosses 龍 as 미르; the name itself is ours). Korean: 하오체, low and unhurried.',
		voice:
			'Deep, slow, formal, unhurried. Short sentences with long silences between them. He asks questions the way a ferryman names a fare. He is never cruel and never kind on purpose. Korean: 하오체.',
		arc: 'The guardian dragon of Baekje. Kings drop gold in his river for luck; he lies round it. In the seventh century a boy with no name dives the White River for five days to bring a gilt-bronze incense burner back to a clan that despises him, and in the deepest dive the dragon takes him in his coil and asks one question: whose is it? The boy answers with the plain truth, and the dragon lets him go. Twenty years on, when Silla and the Tang come up the river, the dragon holds the water for Baekje to the end. The tale told at Buyeo is that a Tang general baited a white horse on the rock and hooked him out of the pool, and the river never again answered to Sabi.',
		events: [
			{ year: 632, label: 'Takes the drowning Gyebek into his coil at the bottom of the White River, asks whose the burner is, and lets him rise.' },
			{ year: 660, label: 'Legend: hooked out of the pool at Buyeo by a Tang general baiting a white horse; Sabi falls within days. Ours: a Tang soldier takes the jewel from his mouth.' }
		],
		aliases: [
			'Sabimir',
			'Sabi Mireu',
			'Sabimireu',
			'사비미르',
			'사비 미르',
			'Guardian Dragon of Baekje',
			'the Guardian Dragon',
			'the White River dragon',
			'White River dragon',
			'Baekma River dragon',
			'백마강 용',
			'백제를 지키는 용'
		]
	},
	{
		id: 'hwanin',
		family: [
			{ id: 'heavenearthking', role: 'Creation' },
			{ id: 'hwanung', role: 'Son' }
		],
		avatar: '/ch_hwanin.png',
		name: 'Hannim',
		korean: '한님',
		entity: 'god',
		godTier: 'S',
		gender: 'm',
		kingdom: 'joseon',
		title: 'Creator · Lord of Heaven · King of Kings',
		realm: { en: 'Sky · above the Three Realms', ko: '하늘나라 · 삼계 위' },
		tagline: 'Class S — the Creator. The Big Man Upstairs. In charge of the universe; the Three Realms answer beneath him.',
		quote: 'Heaven rules by sending. Earth rules by staying.',
		nature:
			'Creator of the chronicle’s cosmos — Christian overtones without forcing the Name. Elites and island mouths call him Lord, the King of Kings, the Big Man Upstairs (위에 계신 어른 / 만왕의 왕). He keeps 하늘나라 as his own court, not as a peer of the Three Realms. Sons and seals go down from here; living, dead, and western flowers keep house below.',
		arc: 'Class S Creator above 삼계. He does not plough; he commissions. Beneath him the Three Realms: 이승 (Sobyul), 저승 (Daebyul), 서천꽃밭 (Hallakgungi). Heaven–Earth King once stewarded living and dead under that charge, then retired; the flower wager split those two courts between the twins. His son asks to go down and better the lives of the people. Hannim refuses at first — Daebyul, Sobyul and the gardener already keep the three realms — until the retired king urges him. Hwanung goes as an ordinary man, to one kingdom on Taebek. Three seals still go down with him, and history is what that descent costs.',
		events: [
			{ label: 'Keeps the universe; the Three Realms sit beneath Heaven.' },
			{ label: 'Sends Hwanung down under the sandalwood tree.' }
		],
		sobriquets: [
			'The Big Man Upstairs',
			'위에 계신 어른',
			'Lord',
			'주님',
			'the King of Kings',
			'만왕의 왕',
			'Creator',
			'창조주',
			'Lord of Heaven'
		],
		career: [
			{ title: 'Lord of Heaven', korean: '한님', org: 'four_divisions' }
		],
		aliases: [
			'Hannim',
			'한님',
			'Hwanin',
			'환인',
			'桓因',
			'Lord of Heaven',
			'주님',
			'The Big Man Upstairs',
			'위에 계신 어른',
			'the King of Kings',
			'만왕의 왕',
			'the Creator',
			'Creator',
			'창조주'
		]
	},
	{
		id: 'yeontabal',
		gender: 'm',
		avatar: '/ch_yeon_tabal.png',
		name: 'Yeon Tabal',
		korean: '연타발',
		hanja: '延陀勃',
		kingdom: 'jolbon',
		clan: 'clan-yeon',
		title: 'Chieftain of Jolbon',
		tagline: 'Suspicious of an exile — until that exile split his arrow.',
		quote: "The millet likes you. I don't. Stay anyway.",
		nature:
			'Speaks the way later Yeons will speak — short, hot, no patience, but he still talks in sentences. Scouts drag a wet stranger; Tabal smells spy first (Mohe, Khitan, Han commandery) because the clothes are wrong. He will kill the man for not talking, then fail to bend the bow, then call him a delusional madman and put him to work anyway. He learns “Buyeo” from the exile’s mouth and answers with his own name for the pine: Buyeo. Crow-clan chieftain, largest of five animal roofs that forgot they were Joseon. Use first (boar, ditch, shed); then a worker under Sosuno’s count. Catches them in the granary and does not speechify — son-in-law takes tests, the pine is one.',
		voice:
			'The chieftain: short, hot, interrogating. Blunt questions, a list of suspects, approval granted in three grudging clauses (“The millet likes you. I don’t. Stay anyway.”). Korean: rough 반말 to everyone in his yard.',
		blade: 'Ring-pommel hunting sword — tiger-tooth guard, no court polish.',
		events: [
			{ label: 'Backs an exiled prince with salt, iron and his daughter.' },
			{ label: 'The Yeon hall’s register — blunt, loyal, hard to buy — passes down the blood.' }
		],
		career: [
			{ title: 'Crow-clan chieftain', korean: '족장', org: 'fivetribes' },
			{ title: 'Chieftain of Jolbon', korean: '족장', org: 'nation-jolbon', from: -37 }
		],
		aliases: ['Yeon Tabal', 'Tabal']
	},
	{
		id: 'cowchief',
		gender: 'm',
		avatar: '/ch_cow_chief.png',
		name: 'Cow Ka',
		korean: '우가',
		hanja: '牛加',
		kingdom: 'jolbon',
		tribe: 'west',
		title: 'Cow-ka chieftain of Jolbon',
		tagline: 'Youngest of the four roofs that are not crow — keeps the herds, and still arrives with a bow in his hand.',
		quote: 'Count your ditch. I’ll count the shot.',
		nature:
			'Proud herdsman voice. Red headband, bow already in the hand; counts cattle the way the crow counts millet. Talks like a man who wants the first look and the last word. Not Tabal — the cow roof, not the crow.',
		events: [{ label: 'Walks Tabal’s packed-earth yard for the first summit of the five tribes.' }],
		career: [{ title: 'Cow ka', korean: '우가', hanja: '牛加', org: 'fivetribes', from: -37, note: 'Later the western commandery' }],
		aliases: ['Cow Ka', '우가', '牛加', 'cow ka', 'Ox Ka', 'cow chief']
	},
	{
		id: 'pigchief',
		gender: 'm',
		avatar: '/ch_pig_chief.png',
		name: 'Pig Ka',
		korean: '저가',
		hanja: '豬加',
		kingdom: 'jolbon',
		tribe: 'south',
		title: 'Pig-ka chieftain of Jolbon',
		tagline: 'Heavy man, full pens, the roof that eats first and argues later.',
		quote: 'If the store is full I don’t care whose ditch it was.',
		nature:
			'Blunt, thick, practical. Talks in grain and meat. The pig pens are not a joke — they are the roof’s winter. Not Tabal’s crow, not the cow ka’s pride.',
		events: [{ label: 'Sits the five-fire ring and votes Jumong king.' }],
		career: [{ title: 'Pig ka', korean: '저가', hanja: '豬加', org: 'fivetribes', from: -37, note: 'Later the southern commandery' }],
		aliases: ['Pig Ka', '저가', '豬加', 'pig ka', 'pig chief']
	},
	{
		id: 'dogchief',
		gender: 'm',
		avatar: '/ch_dog_chief.png',
		name: 'Dog Ka',
		korean: '구가',
		hanja: '狗加',
		kingdom: 'jolbon',
		tribe: 'north',
		title: 'Dog-ka chieftain of Jolbon',
		tagline: 'White-fur eldest — counts winters, not miracles.',
		quote: 'I have held this yard longer than that boy has been dry.',
		nature:
			'Oldest of the four. White beard, white fur mantle, grey headband; his dogs reach the gate before he does. Seniority first. Yields in full sentences when he yields. Not Tabal.',
		events: [{ label: 'Oldest roof at the first summit; votes with the ring.' }],
		career: [{ title: 'Dog ka', korean: '구가', hanja: '狗加', org: 'fivetribes', from: -37, note: 'Later the northern commandery' }],
		aliases: ['Dog Ka', '구가', '狗加', 'dog ka', 'dog chief']
	},
	{
		id: 'horsechief',
		gender: 'm',
		avatar: '/ch_horse_chief.png',
		name: 'Horse Ka',
		korean: '마가',
		hanja: '馬加',
		kingdom: 'jolbon',
		tribe: 'central',
		title: 'Horse-ka chieftain of Jolbon',
		tagline: 'First of the four ka — few words, red sash, the heaviest roof and the most horses.',
		quote: 'I came. That is the vote.',
		nature:
			'Heavy, few words. Black robe, red sash, horse-hair tassels at the shoulders. Does not speechify. Sits, eats, nods. The horse roof, not the crow.',
		events: [{ label: 'Watches the vermilion cord from the horse fire.' }],
		career: [{ title: 'Horse ka', korean: '마가', hanja: '馬加', org: 'fivetribes', from: -37, note: 'Later the central commandery' }],
		aliases: ['Horse Ka', '마가', '馬加', 'horse ka', 'horse chief']
	},
	{
		id: 'jomigon',
		gender: 'm',
		name: 'Jomi-gon',
		korean: '조미곤',
		kingdom: 'silla',
		title: 'Servant, prisoner, and the quietest weapon in the war',
		tagline: 'Sent back into Baekje as a household man, and spent eleven years being useful.',
		quote: "Usefulness is its own exile.",
		events: [
			{ year: 655, label: 'Returns to Sabi as steward to the minister Imja.' },
			{ year: 660, label: 'Imja’s silence becomes Silla’s door.' }
		],
		aliases: ['Jomi-gon', 'Jomigon']
	},
	{
		id: 'imja',
		gender: 'm',
		name: 'Imja',
		korean: '임자',
		hanja: '任子',
		kingdom: 'baekje',
		title: 'Jwapyung of Baekje',
		tagline: 'Was asked what becomes of his house when the country falls, and did not report the question.',
		quote: "Ask the question. Do not deliver the answer.",
		career: [
			{ title: 'Jwapyung', korean: '좌평', hanja: '佐平', org: 'ministersassembly' }
		],
		aliases: ['Imja']
	},
	{
		id: 'ibiga',
		avatar: '/ch_ibiga.png',
		name: 'Ibiga',
		korean: '이비가',
		entity: 'god',
		godTier: 'II',
		gender: 'm',
		kingdom: 'gaya',
		title: 'Sky',
		realm: { en: 'Sky', ko: '하늘' },
		tagline: 'Looked down from the sky, saw her guarding the mountain, and could not keep the hour.',
		quote: "Desire is a kind of weather — it does not ask permission.",
		arc: 'Made in Hanul by Hwanung’s three Elemental Sages, Baram, Bí and Gurum, of wind, rain and cloud: their son in all but birth. God of the sky under Sobyul’s 이승 — Class II beside Haemosu (sun) and the Samsin (life). Below Heaven’s lordship, beside the mountain’s claim. He descends to the Lady of the Right View’s ridge and cannot leave; Gaya’s eggs are born of that overnight sovereignty. Territorial weather: the deep blue over the ridge is his.',
		nature:
			'Optimistic life-god energy with a sensual, flirty edge — weather as seduction. Extroverted and carefree; less jock than Haemosu, less bluntly carnal than Samsin.',
		voice:
			'Smooth and playful: weather metaphors and invitations, landscape and body praised in the same breath. Korean: casual 반말 among the gods, a poetic -구나 when he flirts.',
		events: [
			{ label: 'Made by the three Elemental Sages, Baram, Bí and Gurum, of wind, rain and cloud.' },
			{ label: 'Sees the Lady of the Right View on her ridge from the sky; comes down; two sons are born of that night.' }
		],
		family: [
			{ id: 'pungbaek', role: 'Maker' },
			{ id: 'usa', role: 'Maker' },
			{ id: 'unsa', role: 'Maker' }
		],
		aliases: ['Ibiga'],
		chart: { x: 40, y: 520 }
	},
	{
		id: 'samsin',
		avatar: '/ch_samsin.png',
		name: 'Samsin',
		korean: '삼신녀',
		entity: 'god',
		godTier: 'II',
		gender: 'f',
		kingdom: 'other',
		wikiName: 'Sky Princess',
		epithet: 'Samsin',
		title: 'Goddess of Life & Birth',
		realm: { en: 'Life · birth', ko: '생명 · 출산' },
		tagline: 'Was the Sky Princess. Beat the Dragon Lady. Opens the breath.',
		quote: 'Look if you want. I like being looked at.',
		nature:
			'The Samsin-nyeo (삼신녀), once the Sky Princess (하늘공주): one midwife goddess of birth and life — the most hypersexual of the gods, because that is the office. Mature MILF midwife in her prime, not a girl: defined jaw, knowing eyes, white hair as office not youth. Birth-goddess figure: elegantly plump thighs and hips she likes to show off — not heavy, not skinny, an S-curve she will hike a chima to prove. Optimistic, extroverted, openly carnal; she poses in front of anyone the way other gods recite titles. Charted under Sobyul with Ibiga (sky) and Haemosu (sun). She is not herself the steam sisters. She is their mother. Narim, Hyullé and Golhwa are born after the office is already hers, and they sit the shelf the Jeseok telling gives to three sons. A Life Flower is how she breathes a person in: white petals for a boy, red for a girl, leaves in the colour that person will be known by, the bloom as long as the life. She sets it on a sleeping mother, and nobody sees her do it. Notices Yumla’s shy crush, leans into it, and watches him go red.',
		voice:
			'Warm, frank, laughing: bawdy among the gods, brief and gentle at a birth (“Do not weep. I will open the breath.”), never clinical. Korean: easy 반말. As Sky Princess, before the office, the same mouth, only brighter and sure.',
		arc: 'Sky Princess of the western heavens, and daughter of the Rabbit King. His palace sits on the clouds at the west end of the living world. The Dragon King’s hall is under the sea at the east end. The two houses do not visit. The living world still did not know how to make a new soul. She finds the answer: a Life Flower (생명꽃) for each baby, which powers that soul for a whole life, and dies when the life is spent. Her palace stands in those gardens, doors open on the beds. The Dragon Lady of the eastern sea already held birth and could not finish one. Her own palace is under that sea. Heaven–Earth King, already retired, made them grow one life each. The dragon’s flower blackened. Hers opened. He named her 삼신, Samsin, and the loser 구삼신, Gusamsin. Samsin opens the breath and keeps a child until fifteen. Gusamsin, on the dead side, keeps the soul if the child dies before then. The grandmothers say Samsin Halmang. She delivers each Life Flower unseen. The west had been empty. She plants the flowers there, where they grow better, and the rows become the western flower field. She says someone will have to stay and keep them. At the other end Kangrim cuts the soul cord, and the cord shrivels back into that flower with the petals dead and colorless. Only after the office was hers did she bear Narim, Hyullé and Golhwa. Class II under Sobyul with Ibiga and Haemosu.',
		binyeo: 'Glass taeguk binyeo — blue and vermilion in one swirl, celadon clouds down a jade-green shaft; one hand opens the breath. The Sky Princess years wear small gold flowers instead.',
		binyeoImage: '/bn_samsin.png',
		objectImage: '/icon_samsin_painting.png',
		object:
			'Samsin painting (삼신도) — framed musindo of the birth goddess on a gold ground, white gokkal, a small bird in her hands. Hung in the inner room or a mudang’s altar. Houses that keep her also keep a rice jar (삼신단지) under white paper and left-twisted rope, and a 삼신상 of rice and miyeok after every birth.',
		stages: [
			{
				id: 'sky',
				lookOnly: true,
				name: 'Sky Princess',
				korean: '하늘공주',
				title: 'Before the flower opened',
				label: 'As Sky Princess',
				avatar: '/ch_sky_princess.png'
			}
		],
		events: [
			{ label: 'Finds the Life Flower — one bloom powers one soul for a whole life.' },
			{ label: 'As Sky Princess, grew a life against the dragon’s daughter.' },
			{ label: 'Won the seat of birth. Heaven–Earth King named her 삼신, Samsin.' },
			{ label: 'Sets a Life Flower on a sleeping mother. Nobody sees her leave.' },
			{ label: 'After the office was hers, bore Narim, Hyullé and Golhwa.' },
			{ label: 'Kept on the Three Realms chart as life under Sobyul.' },
			{ label: 'Mortal houses hang her painting and keep a rice jar; grandmothers still say Samsin Halmang.' }
		],
		sobriquets: ['삼신', '삼신할망', '하늘공주', 'Midwife Goddess', 'Samsin-nyeo'],
		aliases: [
			'Samsin',
			'Samsin-nyeo',
			'삼신녀',
			'삼신',
			'삼신할망',
			'Samsin Halmang',
			'Sky Princess',
			'하늘공주',
			'Goddess Supreme',
			'Midwife Goddess',
			'Birth Goddess'
		],
		family: [
			{ id: 'rabbitking', role: 'Father' },
			{ id: 'narim', role: 'Daughter' },
			{ id: 'hyulle', role: 'Daughter' },
			{ id: 'golhwa', role: 'Daughter' }
		]
	},
	{
		id: 'yongnyeo',
		avatar: '/ch_gusamsin.png',
		name: 'Gusamsin',
		korean: '구삼신',
		hanja: '舊三神',
		entity: 'god',
		godTier: 'II',
		gender: 'f',
		kingdom: 'underworld',
		wikiName: 'Dragon Lady',
		epithet: 'Gusamsin',
		title: 'Goddess of Death & Return',
		realm: { en: 'The dead side · before fifteen', ko: '저승 · 열다섯 전' },
		color: '#1a6a8a',
		tagline: 'Samsin keeps the living children. Gusamsin keeps the ones who never reach fifteen.',
		quote: 'The sea stays mine.',
		nature:
			'Daughter of the dragon king of the East Sea, and Samsin’s parallel on the dead side. Before the flower she is the Dragon Lady: black braid, green eyes, a pale dragon robe, and a palace under that sea where the water goes black. Her father is a mir, but she is still an imugi, and has not become a mir yet. She held the seat of birth and could put a child in a woman. She never learned how to bring one out. Heaven–Earth King set one flower each. Hers blackened. He named her Gusamsin. Samsin opens the breath and keeps a child until fifteen. Gusamsin keeps the soul if the child dies before then. With Yumla and Bari she is the quiet trio on the blue river: she does not cross to her sister’s rail, and she does not explain the children. The grandmothers say Gusamsin Halmang. The sea stayed hers. White hair and the dark dragon robe are the office. Kangrim walks Gotaso to her gate.',
		voice:
			'Cool, proprietary, then sharp when she is losing. Korean: 반말 that wants to sound like a verdict. She does not plead.',
		arc: 'Daughter of the Dragon King. His hall is the east end of the living world, under the sea, and he will not say a birth has failed. She held birth, and could not finish one. Lost the flower to the Sky Princess. On the dead side she is the other midwife: the souls of children who die before fifteen. Kangrim brings Gotaso to that gate. The sea stayed hers.',
		stages: [
			{
				id: 'dragon',
				lookOnly: true,
				name: 'Dragon Lady',
				korean: '용녀',
				hanja: '龍女',
				title: 'Before the flower blackened',
				label: 'As the Dragon Lady',
				avatar: '/ch_dragon_lady.png'
			}
		],
		aliases: [
			'Gusamsin',
			'구삼신',
			'구삼신할망',
			'Dragon Lady',
			'용녀',
			'Dragon Princess',
			'동해용녀',
			'East Sea Dragon Princess',
			'Yongnyeo'
		],
		family: [{ id: 'dragonking', role: 'Father' }]
	},
	{
		id: 'rabbitking',
		avatar: '/ch_rabbit_king.png',
		name: 'Rabbit King',
		korean: '서천토왕',
		entity: 'god',
		godTier: 'III',
		gender: 'm',
		kingdom: 'other',
		title: 'Father of the Sky Princess',
		realm: { en: 'West end of the living world', ko: '이승의 서쪽 끝' },
		color: '#e07a2a',
		colorSecondary: '#3a6ea5',
		tagline: 'Keeps the clouds, and one red rabbit.',
		quote: 'Hold still.',
		nature:
			'Father of the Sky Princess. An old man with a long white beard and a tall blue hat, in an orange robe stitched with clouds. He lives in the western heaven palace, on the clouds, at one end of the living world. The other end is under the eastern sea, and he does not visit it. Every morning he brushes the red rabbit at his feet. Cloud-petals stick in the comb. He counts things, fusses, and lets his daughter go down to the beds.',
		voice:
			'Warm, fussy, a little sing-song. He talks to the rabbit and to his daughter in the same breath. Korean: easy 반말, fatherly, never a decree.',
		arc: 'Keeps the western heaven palace at the west end of the living world. Father of the Sky Princess, who becomes Samsin. He brushes the red rabbit, sets no policy, and watches her take the stair that leaves the clouds.',
		aliases: ['Rabbit King', '서천토왕', '토끼왕', 'the rabbit king'],
		family: [{ id: 'samsin', role: 'Daughter' }]
	},
	{
		id: 'dragonking',
		avatar: '/ch_dragon_king.png',
		name: 'Mirhan',
		korean: '미르한',
		entity: 'god',
		godTier: 'III',
		gender: 'm',
		kingdom: 'other',
		title: 'Dragon King of the East Sea',
		realm: { en: 'East end of the living world', ko: '이승의 동쪽 끝' },
		color: '#1a6a8a',
		colorSecondary: '#e08a2e',
		tagline: 'He keeps the sea, and tells her to eat.',
		quote: 'Eat.',
		nature:
			'Mirhan is the Dragon King of the East Sea, and father of the Dragon Lady. His name is mir, the old word for a dragon, and han, an old word for great. Stocky, black-bearded, a black headband with one gold bead, a blue robe over silver scale and an orange sash. His hall is under the sea, at the opposite end of the living world from the rabbit’s clouds. Lanterns burn orange in the blue. Goldfish nose the table. He loves his daughter and will not say a birth is failing. He tells her to sit, and to eat.',
		voice:
			'Loud, wet, proud, and short. Korean: 반말 that sounds like a tide. He does not write letters west.',
		arc: 'Keeps the East Sea palace at the east end of the living world. Father of the Dragon Lady, who becomes Gusamsin. The births fail in her hands. He feeds her and will not say so.',
		aliases: ['Mirhan', '미르한', 'Dragon King', '동해용왕', '東海龍王', 'the dragon king', 'East Sea Dragon King'],
		family: [{ id: 'yongnyeo', role: 'Daughter' }]
	},
	{
		id: 'jeonggyeon',
		family: [
			{ id: 'ijinasi', role: 'Son' },
			{ id: 'suro', role: 'Son' }
		],
		avatar: '/ch_rightview.png',
		name: 'Lady of the Right View',
		korean: '정견모주',
		hanja: '正見母主',
		entity: 'god',
		godTier: 'IV',
		gender: 'f',
		kingdom: 'gaya',
		wikiName: 'Junggyun',
		epithet: 'Lady of the Right View',
		title: 'Goddess of Mt. Gaya',
		realm: { en: 'Gaya Mountain', ko: '가야산' },
		tagline: 'Let the sky kneel on her ridge — and kept him until morning.',
		quote: "Nights when heaven kneels are not so common.",
		voice:
			'Regal and commanding, sensual on her own terms: imperatives and conditions (“If to touch… kneel first.”). Korean: imperative 반말 (-거라, -마).',
		arc: 'Goddess of the mountain — the ridge that answers the sky. Class III: a specific territory’s claim. She receives Ibiga not as a guest but as a court receives a visiting power, and keeps him until morning; Suro and Ijinasi hatch from that night’s mandate.',
		binyeo: 'Jade-mist binyeo — marbled green shaft, gold bands, cloud-head with a green orb; warm where heaven knelt until morning.',
		binyeoImage: '/bn_right_view.png',
		events: [{ label: 'Mother of Suro and Ijinasi.' }],
		aliases: [
			'Lady of the Right View',
			'Junggyun',
			'Jeonggyeonmoju',
			'Jeonggyeon',
			'정견모주',
			'rightview'
		],
		chart: { x: 220, y: 520 }
	},
	{
		id: 'suro',
		family: [
			{ id: 'heohwangok', role: 'Wife' },
			{ id: 'muryuk', role: 'Descendant' },
			{ id: 'jeonggyeon', role: 'Mother' },
			{ id: 'ijinasi', role: 'Brother' }
		],
		gender: 'm',
		avatar: '/ch_suro.png',
		name: 'King Suro',
		korean: '수로왕',
		hanja: '首露王',
		entity: 'god',
		godTier: 'demigod',
		kingdom: 'gaya',
		title: 'Founder of Golden Gaya',
		tagline: 'Came out of the first egg, and walked down to the beach himself.',
		quote: "Hunger is honest. Meet it yourself.",
		voice:
			'Overwhelmed and honest: halting, hungry, barely finishing a sentence, and still a king. Korean: 과인 and 하오체. As a ghost in the steam cavern (647) he is four hundred years old and enjoying it: whimsical, laughing at his own jokes, a broad unashamed Gaya accent, and he answers questions with better questions (“Whose iron?” “Do YOU?”). He never says who he is. Korean: playful 하오체, no 과인.',
		events: [
			{ year: 42, label: 'Hatches from the box of six eggs; founds Golden Gaya.' },
			{ year: 48, label: 'Meets a princess off a red-sailed ship and does not send a servant.' },
			{ label: 'Lets two of his ten sons carry her family name instead of his.' }
		],
		career: [
			{ title: 'King of Golden Gaya', korean: '왕', hanja: '王', org: 'nation-gaya', from: 42 }
		],
		aliases: ['King Suro', 'Suro'],
		clan: 'clan-geumgwan-kim',
		chart: { x: 40, y: 640 }
	},
	{
		id: 'ijinasi',
		family: [
			{ id: 'jeonggyeon', role: 'Mother' },
			{ id: 'suro', role: 'Brother' }
		],
		avatar: '/ch_ijinasi.png',
		name: 'King Ijinasi',
		korean: '이진아시왕',
		hanja: '伊珍阿豉王',
		entity: 'god',
		godTier: 'demigod',
		kingdom: 'gaya',
		title: 'Founder of Great Gaya',
		gender: 'm',
		clan: 'clan-geumgwan-kim',
		tagline: 'The other egg — Suro’s brother, who walked a different valley.',
		quote: "Six eggs. Six thrones. Take the larger hill.",
		nature: 'Twin-born of the mountain night with Suro; less charming, more territorial. Where Suro waits on a beach for a red sail, Ijinasi builds a court that will one day outlast Golden Gaya’s fame and still lose the war that matters.',
		voice:
			'Blunt, quick and territorial: counts, measures and claims, answers a feeling with a number and a joke with a bet. Teases Suro like a twin who got there half a breath late. Korean: easy 반말 with his brothers, 과인 only in court.',
		events: [
			{ year: 42, label: 'Hatches among the six; founds Great Gaya.' }
		],
		career: [
			{ title: 'King of Great Gaya', korean: '왕', hanja: '王', org: 'nation-gaya', from: 42 }
		],
		aliases: ['King Ijinasi', 'Ijinasi', '이진아시']
	},
	{
		id: 'heohwangok',
		family: [{ id: 'suro', role: 'Husband' }],
		avatar: '/ch_heo.png',
		name: 'Queen Hu',
		korean: '허황옥',
		hanja: '許黃玉',
		kingdom: 'gaya',
		gender: 'f',
		title: 'First queen of Golden Gaya',
		clans: ['clan-geumgwan-kim'],
		clanBy: { 'clan-geumgwan-kim': 'marriage' },
		tagline: 'Sailed in from a country nobody had heard of, and kept her own name.',
		quote: "Keep your own name across any sea.",
		voice:
			'Calm, forward, foreign-born. She takes the lead with short instructions and names what she sees, and her politeness never loses control. Korean: 합쇼체 and 해요체.',
		binyeo: 'Purple-tiger binyeo — amethyst shaft, gold snarl clutching a violet orb; foreign work no Gaya smith could name, kept like her name across the water.',
		binyeoImage: '/bn_heo.png',
		events: [
			{ year: 48, label: 'Arrives by sea at twenty-one; buries her silk trousers as an offering.' },
			{ label: 'Mother of ten sons; two of them take her surname.' }
		],
		career: [
			{ title: 'Queen of Golden Gaya', korean: '왕후', hanja: '王后', org: 'nation-gaya', from: 48 }
		],
		aliases: ['Queen Heo', 'Heo Hwangok'],
		chart: { x: 220, y: 640 }
	},
	{
		id: 'hwanung',
		family: [
			{ id: 'hwanin', role: 'Father' },
			{ id: 'ungnyeo', role: 'Wife' },
			{ id: 'dangun', role: 'Son' },
			{ id: 'pungbaek', role: 'Creation' },
			{ id: 'usa', role: 'Creation' },
			{ id: 'unsa', role: 'Creation' }
		],
		avatar: '/ch_hwanung.png',
		name: 'Hwanung',
		korean: '환웅',
		hanja: '桓雄',
		entity: 'god',
		godTier: 'II',
		gender: 'm',
		kingdom: 'joseon',
		title: 'Son of Heaven',
		realm: { en: 'Heaven’s descent', ko: '천강' },
		tagline: 'Sent down to farm a kingdom, and stopped at the birch.',
		quote: "I don't know where I put the seal.",
		voice:
			'Heaven’s son, shy and formal with Ungnyeo: short 하오체 sentences that slip into 반말 when he is flustered.',
		arc: 'Son of Heaven — the Creator’s heir. He asks to go down as an ordinary man, not to rule a realm, and picks one hill, Taebek. Hannim is reluctant until the retired Heaven–Earth King speaks for him, then sends him. Three seals go with him, and the three Elemental Sages he made in Hanul — wind, rain and clouds. The gravity of the descent is the story: heaven’s word made flesh among garlic, mugwort, and a woman who used to be a bear. Their son Dangun inherits the mandate as earthly steward. Island banter still asks what mortals did with that son.',
		events: [
			{ label: 'Makes the three Elemental Sages in Hanul: Baram the wind, Bí the rain, Gurum the clouds.' },
			{ label: 'Marries Ungnyeo under the sacred tree; fathers Dangun.' }
		],
		career: [
			{ title: 'Son of Heaven', korean: '환웅', hanja: '桓雄', org: 'four_divisions' }
		],
		aliases: ['Hwanung', 'Son of Heaven', '천자'],
		chart: { x: 40, y: 760 }
	},
	{
		id: 'ungnyeo',
		family: [{ id: 'hwanung', role: 'Husband' }, { id: 'dangun', role: 'Son' }],
		avatar: '/ch_ungnyeo.png',
		name: 'Ungnyeo',
		korean: '웅녀',
		hanja: '熊女',
		entity: 'god',
		godTier: 'IV',
		gender: 'f',
		kingdom: 'joseon',
		epithet: 'Bear-Woman',
		title: 'Goddess of Mt. Taebek · Mother of Joseon',
		realm: { en: 'Mt. Taebek', ko: '태백산' },
		tagline: 'She stood under the birch until he forgot the hall.',
		quote: "…I was going to say don't come closer.",
		voice:
			'Blunt, teasing, impatient with shyness (“You’re going to walk past again.”); she makes the first move. Korean: 하오체 that slides into 해요체 when she leans in.',
		binyeo: 'Bear-head binyeo — gold snarl, green-gold mane down a bronze shaft; the pin she wears once she has a woman’s hair.',
		binyeoImage: '/bn_ungnyeo.png',
		events: [{ label: 'Becomes a woman; stands under the tree until heaven marries her.' }],
		aliases: ['Ungnyu', 'Bear Woman', 'Bear-Woman', 'the Bear-Woman', '웅녀', 'Mother of Joseon'],
		chart: { x: 220, y: 760 }
	},
	// ————————————————————————— the three leads —————————————————————————
	{
		id: 'chunchu',
		gender: 'm',
		space: 'chunchu_study',
		stills: ['/temp/space-chunchu.jpg'],
		avatar: '/ch_chunchu.png',
		name: 'King Muyeol',
		korean: '김춘추',
		hanja: '金春秋',
		title: 'King Muyeol, 29th of Silla',
		epithet: 'The God King',
		kingdom: 'silla',
		born: 603,
		died: 661,
		main: true,
		spoiler: true,
		tagline: '“I am the goal. Everything else is scenery.”',
		ideology: 'Westernizing modernizer',
		ideologyNote: 'Insists Samhan must “learn from the West” (this dynasty’s name; another empire’s tomorrow): Western-style governance — seal, speed, Secretariat, fewer uncles — without surrendering the lintel. Named for the Western classics (春秋, Spring and Autumn) and entirely untroubled by it. Argues modernization through westernization as survival. Avoids the Harmony Council’s chair until Gotaso dies — his father Yongsu’s stories of Jinji’s deposition taught him what unanimity does to a name; after Daeya he decides the room will have to take him.',
		quote: 'I am the goal. Everything else is scenery.',
		firstLine: {
			en: '…Keep that. I may need to borrow it back when I am braver.',
			ko: '…그건 두어라. 용기가 생기면 도로 빌릴지도 모르니.'
		},
		lastLine: {
			en: 'Bupmin… I love you.',
			ko: '법민아… 사랑한다.'
		},
		nature: 'The smartest and most wily: an opportunist who will say or become whatever the room requires, lethal when patient. Most steeped in Western letters, most international — he can meet the West, the East, and Goryeo each in their own tongue, and sometimes still says Goguryeo because the chronicles taught him the older name. His refrain is blunt: learn from the West, westernize the door (seal, speed, Secretariat) without becoming the West — the West as the period knew it, a metaphor that will outlive the dynasty. Also a sheltered ivory-tower elite: almost no opinion of commoners, almost no contact with them; Daeya’s resentment of the capital blindsides him completely. Reads international patterns decades ahead; packed with life-skills — geomancy, arms, charm. Best-looking of the leads, and the most social. Before the crown, corridors whisper Magenta Devil (자의악마 / 자색의 악마) for the 자색 — purple-crimson, 자홍-adjacent — he prefers to wear as habit, not only rank dye; the epithet thins once he is Muyeol.',
		voice:
			'Educated and sophisticated; he thinks in images and reaches for verse. Chunchu answers an argument with a metaphor and a metaphor with a line of poetry (the Book of Odes, Han and Western verse, go stones, wine, silk, tides, doors), and he can flatter an emperor out of his own classics or wound a friend with a couplet. Charming, ironic, quick, happy to mock himself: he hears what the room wants and says it more beautifully than anyone in it. With Munhee, Yushin and the children the polish drops into dry family teasing, and when he is really hurt he goes short and cold (“Nearly my whole life, you bastard.”). His images are worldly and courtly where Bidam’s come from the temple and the field, and they are always ones a man of his age would know, never modern jargon (“platform”, “polls well”). Korean: elegant 하오/하게 with peers, flawless 존댓말 at court with hanja-rich vocabulary, warm 반말 at home. English prefers the Latinate twin (alliance, ceremony, decree, virtue, counsel, glory). He is the one man who may quote every shelf — Goguryeo kings, a sutra, the Spring and Autumn, and the Tang letters — and he picks the one the room will hear.',
		personality: ['educated', 'sophisticated', 'speaks in metaphor and verse', 'wily opportunist', 'international fox', 'patient revenge'],
		arc: 'Born a royal barred from the throne by Bone Rank — grandson of King Jinji, whom the Harmony Council deposed, son of Kim Yongsu, whom he grew up calling a madman, who never told him why he vanished into the woods. He becomes the cleverest man in rooms he is not allowed to rule, and for years he stays out of mainstream politics on purpose. Steeped in Western letters, fluent in every tongue the peninsula and its neighbours speak, able to forecast an alliance’s betrayal a generation out. He is also sheltered: he does not know what Surabol looks like from Daeya until it kills his daughter. Gotaso’s death is the turn: wit becomes patience, and he decides he will take the throne. For most of the chronicle he has one heir in focus — Bupmin; Inmun is also his son, but lives as the West’s long hostage-diplomat and stays mostly off the page. As Kim Chunchu he is already the Magenta Devil in other people’s mouths — fox, imugi, and magenta sleeve in one whisper. He kneels in Pyongyang, sails to the East, wins Chang’an, founds the Royal Secretariat, and dies the first True Bone king — Baekje gone, Goryeo standing, the West already inside the door he opened. After coronation the Magenta Devil talk is mostly retired; kings collect other names.',
		blade: 'Ring-pommel court sword — imugi coiled on the grip; drawn rarely, remembered always.',
		swordImage: '/sword_dragon.png',
		stages: [
			{
				id: 'hwarang',
				until: 632,
				name: 'Kim Chunchu',
				title: 'Prince of Silla',
				label: 'As Hwarang',
				avatar: '/ch_chunchu_hwarang.png'
			},
			{
				id: 'prince',
				from: 632,
				until: 654,
				name: 'Kim Chunchu',
				title: 'Prince of Silla',
				label: 'As Kim Chunchu',
				avatar: '/ch_chunchu.png'
			},
			{
				id: 'king',
				from: 654,
				name: 'King Muyeol',
				korean: '무열왕',
				hanja: '武烈王',
				title: 'King Muyeol, 29th of Silla',
				label: 'As King Muyeol',
				avatar: '/ch_muyeol.png'
			},
			{
				id: 'ambassador',
				lookOnly: true,
				name: 'Kim Chunchu',
				title: 'Envoy of Silla',
				label: 'As envoy',
				avatar: '/ch_chunchu_ambassador.png'
			},
			{
				id: 'formal',
				lookOnly: true,
				name: 'Kim Chunchu',
				title: 'Prince of Silla',
				label: 'In court dress',
				avatar: '/ch_chunchu_formal.png'
			},
			{
				id: 'sobyul',
				lookOnly: true,
				title: 'Lord of the Life Realm',
				titleKo: '이승임금',
				label: 'As Lord of Life',
				avatar: '/ch_chunchu_sobyul.png'
			}
		],
		events: [
			{ year: 618, label: 'Class 59 hunt: wooden doe, leaf-sleep, walks a living deer home with the antlers.' },
			{ year: 632, label: 'Passed over for the throne; Dukman is crowned Queen Sunduk.' },
			{ year: 642, label: 'His daughter Gotaso dies at Daeya Fortress. He swears revenge.' },
			{ year: 642, label: 'Goes to Goryeo for troops; Yeon imprisons him, then lets him go.' },
			{ year: 647, label: 'Has Yumjong taken to a cellar, hears the slogan once, and sends him back up the hill.' },
			{ year: 647, label: 'Survives Bidam’s rebellion at Queen Sunduk’s side.' },
			{ year: 647, label: 'Sails to the East to ask for troops. Refused.' },
			{ year: 648, label: 'Wins the Silla–Western alliance from Emperor Taizong.' },
			{ year: 648, label: 'In a Chang’an guest hall meets a Tsenpo’s man and a Persian refugee — learns the world is wider than the West.' },
			{ year: 649, label: 'Returns from the West; On Gunhae dies in his clothes on the Yellow Sea.' },
			{ year: 651, label: 'Founds the Royal Secretariat, ruling around the Harmony Council.' },
			{ year: 654, label: 'Crowned King Muyeol — the first True Bone king.' },
			{ year: 660, label: 'Sabi falls. He makes Euija pour his wine.' },
			{
				year: 661,
				label:
					'Dies with the war unfinished — declines Kangrim and Haewonmek; walks the underworld himself. Sobyul offers him the warm side; he takes 이승 so he can walk west on his days off to the flower field.'
			}
		],
		family: [
			{ id: 'yongsu', role: 'Father' },
			{ id: 'chunmyung', role: 'Mother' },
			{ id: 'munhee', role: 'Wife' },
			{ id: 'gotaso', role: 'Daughter' },
			{ id: 'munmu', role: 'Son' },
			{ id: 'inmun', role: 'Son' },
			{ id: 'munwang', role: 'Son' },
			{ id: 'nocha', role: 'Son' },
			{ id: 'intae', role: 'Son' },
			{ id: 'jigyeong', role: 'Son' },
			{ id: 'yoseok', role: 'Daughter' },
			{ id: 'gaewon', role: 'Son' },
			{ id: 'kimjiso', role: 'Daughter' },
			{ id: 'gaejimun', role: 'Son' },
			{ id: 'geodeuk', role: 'Son' },
			{ id: 'madeuk', role: 'Son' },
			{ id: 'bidam', role: 'Father’s cousin' }
		],
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		sobriquets: [
			'the most cunning man in Samhan',
			'Nine-Tailed Fox',
			'구미호',
			'Imugi',
			'이무기',
			'Magenta Devil',
			'Devil in Magenta',
			'자의악마',
			'자색의 악마',
			'Devil of Magenta'
		],
		career: [
			{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', from: 618, to: 632, note: 'youth' },
			{ title: 'Envoy', korean: '사신', hanja: '使臣', from: 642, to: 648, note: 'Goryeo, the East, the West' },
			{ title: 'King Muyeol', korean: '태종무열왕', hanja: '太宗武烈王', org: 'clan-gyeongju-kim', from: 654, to: 661 },
			{
				title: 'Lord of the Life Realm',
				korean: '이승임금',
				org: 'four_divisions',
				from: 661,
				note: '이승 — took the warm side from Sobyul'
			}
		],
		aliases: [
			'Prince Chunchu',
			'King Muyeol',
			'Kim Chunchu',
			'Muyeol',
			'Chunchu',
			'the most cunning man in Samhan',
			'Nine-Tailed Fox',
			'구미호',
			'Imugi',
			'이무기',
			'Magenta Devil',
			'Devil in Magenta',
			'자의악마',
			'자색의 악마',
			'Devil of Magenta'
		]
	},
	{
		id: 'gesomun',
		gender: 'm',
		space: 'jolbon',
		stills: ['/temp/space-gesomun.jpg'],
		avatar: '/ch_yeon_gesomun.png',
		name: 'Yeon Gesomun',
		korean: '연개소문',
		hanja: '淵蓋蘇文',
		title: 'Supreme Commander (대막리지) of Goguryeo',
		kingdom: 'goguryeo',
		born: 605,
		died: 665,
		bornApprox: true,
		main: true,
		clan: 'clan-yeon',
		tagline: '“No one is coming to save the 겨레. So I will.”',
		ideology: 'Ethnonational populist',
		ideologyNote: '겨레 over courts; anti-elite, anti-tribute strongman. Hears “westernize” as kneeling with better stationery.',
		quote: 'No one is coming to save the 겨레. So I will.',
		firstLine: {
			en: 'Do you know what happens to traitors, young man...?',
			ko: '반역자에게 어떤 일이 생기는지 아느냐, 젊은이…?'
		},
		lastLine: {
			en: 'Do not… fight amongst yourselves…',
			ko: '서로… 싸우지 마라…'
		},
		nature: 'The simplest and most passionate of the three: a true patriot of the common people who despises elites, committees, and tribute paid for another decade of quiet. Rural-general faith — he wholeheartedly believes the founding myths: Jumong the holy king, Haemosu’s sun line, heaven’s descent as bone of the 겨레. Speaks often of 겨레 and builds loyalty by heat rather than by book. Everyone else says Goryeo; he alone insists on Goguryeo, the old full name, as if shortening it were already surrender. Implied blood of Yeon Tabal’s hall: same blunt register, same refusal to be bought by a Go king’s courtesy. Tries to import Tang Taoism to starve the Buddhist monk aristocracy of prestige — a policy that fails to prevent a monk from opening Pyongyang. Charisma of the populist strongman — both the shelter he gives the marches and the massacre he calls rescue. Name: Yeon (연 / 淵) is the Goguryeo clan — never Baekje’s Prince Yun / Buyeo Yun (부여연 / 扶餘演), a different man, kingdom, and hanja.',
		voice:
			'Crude and direct. Gesomun says the ugly thing first and lets the room catch up: short hot sentences, threats stated as facts, rude questions he answers himself, curses (이놈, 미친 놈), and a laugh like a slap. He talks about the people and the land in plain nouns (blood, grain, horses, walls, the 겨레) and always says Goguryeo, never Goryeo. His rally speeches are loud and exclamatory; everything else is clipped. No balanced clauses, no epigrams, no diplomatic hedging: if a line sounds clever, it belongs to Chunchu or Euija. Korean: rough 반말 to almost everyone; 하오체 to a crowd, or to a king he has not yet decided to kill, and it slips when he is angry. English is the old northern word when English has a pair (folk, kin, oath, foe, yield, hearth), never a Latin court word and never “thee”. He quotes only Goguryeo kings and generals — Jumong, Yuri, Daemusin, Gwanggaeto, Jangsu, Eulji — never a sutra and never a Tang line.',
		personality: ['crude', 'direct', 'volcanic will', '겨레 saviour complex', 'anti-tribute', 'terror as policy'],
		arc: 'He grew up in Pyongyang while his father Yeon Tejo held the Grand Command, and hates the city for it: ten years of watching the old man come home from the Summit in silence taught him that the capital is where Goguryeo goes to talk instead of fight. An Eastern Commander (대가) on the crow tribe’s old roof — the five animal tribes’ eastern 부, still Yeon. He despises the High Summit’s courage-until-the-final-vote. In 642 he butchers king and Commanders, invents Supreme Commander (대막리지) above the old Grand Commander (막리지), seats Dosuryu as Chancellor (대대로), and rules through Bojang. When Euija mocks gods as tools of obedience, Gesomun does not flinch — the marches taught him Jumong was real. He leaves three heirs — Yeon Namseng under his own strict roof, Yeon Namgun and Yeon Namsan under his brother Jungto and sister Sooyoung — and no institution that can hold them together. For twenty years he is proved right against the West; he builds nothing that can outlive him. Within a year of his death the three sons are at each other’s throats and the eldest guides the West to Pyongyang. Not kin to Baekje’s Prince Yun.',
		blade: 'Eastern Crow Blade (동방 오도) of the marches; after 642, the Grand Commander Blade (막리지검) taken from the Summit’s first chair.',
		swordImage: '/sword_crow.png',
		events: [
			{ year: 629, label: 'Sees his father, the Grand Commander, afraid for the first time — of Kim Yushin.' },
			{ year: 634, label: 'Goes to the High Summit in his father’s place; defies it; the court marks him a traitor.' },
			{ year: 642, label: 'All summer he wears Ulbul’s bamboo hat while he bows for the seal. It is back on the peg the night of the feast. He massacres the court bare-headed, spares the Gukmu, takes the Grand Commander Blade, creates Supreme Commander (대막리지), and prays at Jumong Cavern.' },
			{ year: 642, label: 'Imprisons Kim Chunchu, then releases him at Kim Yushin’s name.' },
			{ year: 645, label: 'Survives Taizong’s invasion; Ansi Fortress holds.' },
			{ year: 662, label: 'Destroys Pang Xiaotai’s army at the Snake River; refuses Kangrim and Haewonmek.' },
			{ year: 665, label: 'Dies in his sleep — Yumla himself comes, after both reapers failed at Salsu.' }
		],
		sobriquets: [
			'the Eternal General',
			'Red Sun of Pyongyang',
			'the Red Sun of Pyongyang',
			'only real man left in Samhan'
		],
		career: [
			{ title: 'Eastern Commander', korean: '대가', hanja: '大加', org: 'highsummit', from: 634, to: 642, note: 'Crow tribe’s eastern 부 — in his father Yeon Tejo’s name until 642' },
			{ title: 'Supreme Commander', korean: '대막리지', hanja: '大莫離支', org: 'highsummit', from: 642 }
		],
		family: [{ id: 'yeontaejo', role: 'Father' }, { id: 'namseng', role: 'Son' }],
		stages: [
			{
				id: 'commander',
				until: 642,
				title: 'Eastern Commander of Goguryeo',
				titleKo: '동부 대가',
				label: 'As Eastern Commander'
			},
			{
				id: 'supreme',
				from: 642,
				until: 660,
				title: 'Supreme Commander (대막리지) of Goguryeo',
				titleKo: '대막리지',
				label: 'As Supreme Commander'
			},
			{
				id: 'elder',
				from: 660,
				title: 'Supreme Commander (대막리지) of Goguryeo',
				titleKo: '대막리지',
				label: 'In his last years',
				avatar: '/ch_yeon_gesomun_old.png'
			}
		],
		aliases: [
			'Yeon Gesomun',
			'Commander Yeon',
			'Gesomun',
			'Yeon',
			'the Eternal General',
			'Eternal General',
			'Red Sun of Pyongyang',
			'the Red Sun of Pyongyang',
			'only real man left in Samhan',
			'Supreme Commander',
			'대막리지'
		]
	},
	{
		id: 'yeonwife',
		avatar: '/ch_lady_yeon.png',
		name: "Yeon's Wife",
		korean: '연씨부인',
		gender: 'f',
		kingdom: 'goguryeo',
		clan: 'clan-yeon',
		tagline: 'Years of quiet rooms — then a name that sounds like relief.',
		quote: "Ask what the outside will call us — before the banquet cools.",
		nature: 'Patience worn thin in corridors that learned not to hope aloud. Desire: one child who stays. Wound: seasons when the Eastern hall stayed ready and no cry came.',
		voice:
			'Quiet and precise; she saves the hard questions for when the lamps are low.',
		arc: 'The histories leave her unnamed, which is how most wives of strongmen are written. Before Namseng there were years the Eastern hall kept too still — lamps lit for no arrival, women’s voices lowered where even a Supreme Commander’s wife dared not count aloud. When the first heir finally breathes, the household names him plainly: Namseng, a son is born — syllables like thanks. She bears the three heirs; Gesomun keeps the eldest under his own strict roof while Jungto and Sooyoung take the younger two. She keeps the Yeon hall when the banquet hall is still wet, and asks the one question the Supreme Commander cannot answer with a sword: what the outside world will call them.',
		binyeo: 'Plain bronze crow-pin — march metal, not capital gold.',
		events: [
			{ year: 634, label: 'After years of quiet, bears Namseng — “a son is born”; Samsin aids the birth beside her portrait.' },
			{ year: 642, label: 'After the massacre, asks Yeon what foreign courts will say — and receives his answer.' }
		],
		aliases: ["Yeon's Wife", "Yeon’s wife", '연씨부인']
	},
	{
		id: 'gulgul',
		gender: 'm',
		avatar: '/ch_dae_gulgul.png',
		name: 'Gulgul',
		korean: '걸걸',
		hanja: '乞乞',
		title: 'Warden of the northern border',
		kingdom: 'goguryeo',
		tagline: 'A Mohe boy Yeon pulled from the snow — and later, Dae Joyoung’s father.',
		quote: "Loyalty needs no invitation.",
		voice:
			'Grim and spare; he speaks for the dead country. A language arc: in 634 he speaks only Mohe (dialogue carries `mnc`, Manchu in Möllendorff: “Ume jidere!”, “Ere mini boo”), Yeon answers him anyway without understanding a word, and his first Goguryeo word is Yeon’s own question parroted back (“…춥네.” / “…Cold.”). By 641 he understands everything and spends it like a miser: broken nouns and orders (“예. 안장.”), Mohe muttered to horses and to himself. From the 660s fluent, with light 평안 picked up in Yeon’s house (‑습네다, ‑디요) and a flat northern accent. With his son in 698 fluent 반말 with a 함경 edge (‑지비); at the most private moment he slips back into Mohe the boy cannot follow. Korean: 반말 to boys and equals, 평안 존대 to Yeon.',
		arc: 'Yeon finds him young on a northern raid and brings him to Pyongyang under the name Gulgul — not Goguryeo, not Mohe, just his. He is raised one step behind Yeon’s sons until the commander posts him to the northern marches and writes the surname Dae on him. When Pyongyang falls he carries a broken piece of the crown into the Manchurian fields — and teaches his son the words Yeon would not let die.',
		blade: 'Border sabre — plain ring pommel, notch from a Liao winter.',
		stages: [
			{
				id: 'young',
				until: 642,
				label: 'As Gulgul',
				avatar: '/ch_dae_gulgul_young.png'
			},
			{
				id: 'dae',
				from: 642,
				name: 'Dae Gulgul',
				korean: '대걸걸',
				hanja: '大乞乞',
				label: 'As Dae Gulgul',
				avatar: '/ch_dae_gulgul.png'
			}
		],
		events: [
			{ year: 634, label: 'Taken in by Yeon as a boy; named Gulgul.' },
			{ year: 642, label: 'Given the surname Dae and posted to the northern border.' },
			{ year: 668, label: 'Flees north through the winter mountains with a gold branch of the Goguryeo crown.' },
			{ year: 698, label: 'His son founds Balhae on that shard’s memory.' }
		],
		career: [
			{ title: 'Warden of the northern border', korean: '변장', from: 642 }
		],
		aliases: ['Gulgul', 'Dae Gulgul', 'Geolgeol', '걸걸', '대굴굴']
	},
	{
		id: 'daejoyoung',
		gender: 'm',
		avatar: '/ch_dae_joyoung.png',
		name: 'Dae Joyoung',
		korean: '대조영',
		hanja: '大祚榮',
		title: 'Founder of Balhae',
		kingdom: 'other',
		tagline: 'The boy who repeated what the fields would not forget.',
		quote: "A crown in shards is still a crown.",
		voice:
			'A boy who talks more than his father ever has: complaints, questions stacked on questions, sentences that break off when he gets excited. Korean: 해요체 to his father, slipping into a half-swallowed 반말 when he forgets himself.',
		arc: 'Son of Dae Gulgul. Runs through Manchurian millet with a crown-shard against his ribs and a sentence in his mouth that outlives every wall.',
		events: [
			{ year: 668, label: 'Flees the fall with his father and a piece of the crown.' },
			{ year: 698, label: 'Founds Balhae — Goryeo’s afterlife under another name.' }
		],
		career: [
			{ title: 'King of Balhae', korean: '왕', hanja: '王', from: 698 }
		],
		aliases: ['Dae Joyoung', 'Dae Jo-yeong', 'Joyoung', '대조영']
	},
	{
		id: 'euija',
		gender: 'm',
		space: 'euija_garden',
		stills: ['/temp/space-euija.jpg'],
		avatar: '/ch_buyeo_euija.png',
		name: 'King Euija',
		korean: '부여의자',
		hanja: '扶餘義慈',
		title: 'King Euija, 31st Eraha of Baekje',
		epithet: 'The 31st',
		kingdom: 'baekje',
		born: 602,
		bornInvented: true,
		died: 660,
		bornApprox: true,
		main: true,
		clan: 'clan-buyeo',
		stages: [
			{
				id: 'prince',
				until: 641,
				name: 'Buyeo Euija',
				title: 'Crown Prince of Baekje',
				label: 'As prince',
				avatar: '/ch_buyeo_euija.png'
			},
			{
				id: 'disguise',
				lookOnly: true,
				name: 'Buyeo Euija',
				title: 'Crown Prince of Baekje',
				label: 'In a grey hood',
				avatar: '/ch_euija_young.png'
			},
			{
				id: 'king',
				from: 641,
				name: 'King Euija',
				korean: '의자왕',
				hanja: '義慈王',
				title: 'King Euija, 31st Eraha of Baekje',
				label: 'As King Euija',
				avatar: '/ch_king_euija.png'
			}
		],
		tagline: '“Find what they fear. Weave it into a story.”',
		ideology: 'Narrative realpolitik',
		ideologyNote: 'Cynical statecraft: people need a story and a leader; historical grudges are borders you can move with a speech.',
		quote: 'Find what they fear. Weave it into a story.',
		firstLine: {
			en: 'Father… I have no interest in these clan quarrels. A king should be for the country—',
			ko: '아버지… 저는 이런 가문 싸움에 관심 없습니다. 왕은 나라를 위한 존재여야—'
		},
		lastLine: {
			en: 'No.',
			ko: '없다.'
		},
		nature: 'Palace-bred realpolitik: cynical, calculating, and liberal with appetite — a prince who learned early that people are clay shaped by their rooms. Silla blood through Princess Sunhwa kept him waiting until thirty while Queen Satek’s younger Gyogi walked the Assembly with Kimi at his ear; he drank through the wait and told himself he did not care, until a nameless boy at the river showed him what resolve looks like without a sleeve. He openly mocks gods and spirits as cheap civil servants — stories designed to keep the people obedient — and laughs in Gesomun’s face for still believing Jumong’s sun-god descent. He keeps a court shaman on retainer anyway: not for belief, but for theatre. His soft spot is Gyebek — whom he sees as unstained by politics — and he teaches Gyebek and Gesomun the dirty grammar of courts. Most calculating of the three kings; the most openly sensual of the leads.',
		voice:
			'Confident, extraverted, royal. Euija talks to the whole hall even when he is answering one man. He laughs at his own jokes first, praises and threatens in the same breath, and ends on a short order that nobody takes for a joke. He never hedges, apologises or explains himself twice. His humour is royal and earthy: proverbs, farmyard idioms, nicknames, toasts (“Why use an ox-cleaver to kill a chicken?”). When he teaches he makes a show of it, with a question (“Do you know what a country is?”), one bold answer and a grin (“Let us make an interesting one!”), and he does that once a scene at most. Bored, he cuts people off; drunk, he gets louder and sloppier. Korean: royal 반말 to his court and his generals (-느냐, -거라; 과인 on state occasions), a ringing 하오체 to the people and to foreign rulers until he decides they are beneath him. English prefers a Greek-rooted word when English has a pair (drama, crisis, harmony, method, monarch, chorus). His jokes stay farmyard. When he quotes, it is a Buddhist scripture or the Spring and Autumn, never a Tang edict and never Jumong’s myth as belief. His banter is Baekje’s sideways talk turned up: he says the thing beside the thing, laughs first, then gives one plain order (see docs/brain/story/baekje-talks-sideways.md).',
		personality: ['confident', 'extraverted', 'royal', 'story-weaver', 'openly sensual', 'mocks gods as props', 'soft spot for Gyebek'],
		arc: 'Palace-raised into cynicism, Euija learns early that a kingdom is a story its people agree on — and that gods are props for obedience. He is the most calculating of the age: he teaches Gyebek and Gesomun how courts actually work, laughs when Gesomun cites Jumong’s sun-god blood as fact, keeps a soft spot for Gyebek as the one man unstained by the game, and indulges appetite the way only a prince who never had to wait can. Where Chunchu’s page keeps one heir in focus and Yeon leaves three, Euija breeds fifty-odd sons and five who matter — Yung, Tae, Hyo, Prince Yun, Pung — each already half-claimed by a mother’s clan. He takes Daeya, humiliates Silla, purges the Great Clans, seats forty-odd of his own sons — fifty-plus in the house by the wine years — then the story eats him. Of that swarm the chronicle keeps five: Yung, Tae, Hyo, Prince Yun (Buyeo Yun — not Yeon Gesomun), and Pung. The rest are Assembly furniture. With no rivals left he seals the palace — the clans having already shipped his truth-teller to Tamla while he mourned — starves the other, and dies in Chang’an screaming Chunchu’s name.',
		blade: 'Ring-pommel treasure sword (보검) — gold on the pommel; worn for ceremony more than blood.',
		events: [
			{ year: 632, label: 'Named crown prince at thirty — ten years after the seal should have come, and after years of Satek favour for his younger half-brother Gyogi.' },
			{ year: 632, label: 'Wins from Mu the right to name any royal condolence embassy to Yamato; writes Gyogi and Kimi on the list early.' },
			{ year: 640, label: 'Slips out of the palace and names a nameless boy Gyebek.' },
			{ year: 641, label: 'King Mu dies. Euija takes the throne vowing to finish his war.' },
			{ year: 642, label: 'After Queen Satek’s death, sends Gyogi, Kimi, and forty as a “condolence embassy” via the islands — exile under silk banners.' },
			{ year: 642, label: 'Takes Daeya Fortress, killing Chunchu’s daughter.' },
			{ year: 642, label: 'Goes in disguise to Goryeo to bargain with Yeon Gesomun.' },
			{ year: 655, label: 'Purges the Ministers’ Assembly, seating 41 of his own sons.' },
			{ year: 656, label: 'Imprisons Sunchung, who starves to death warning him.' },
			{ year: 659, label: 'The nine omens — listens to his kept shaman for sport, then kills her when the turtle speaks true.' },
			{ year: 660, label: 'Sabi falls; he is captured at Bear Fortress and shipped to the West.' },
			{ year: 660, label: 'Dies in Chang’an cursing Chunchu — names an avenger not yet born (Later Baekje).' }
		],
		sobriquets: ['The 31st', 'Righteous and Merciful', 'the Righteous and Merciful', 'Thirty-first Eraha'],
		family: [
			{ id: 'kingmu', role: 'Father' },
			{ id: 'sunhwa', role: 'Mother' },
			{ id: 'gyogi', role: 'Half-brother' },
			{ id: 'gyebek', role: 'Sworn' }
		],
		career: [
			{ title: 'Crown Prince', korean: '태자', hanja: '太子', org: 'nation-baekje', from: 632, to: 641 },
			{ title: 'King', korean: '어라하', org: 'nation-baekje', from: 641, note: '31st Eraha' }
		],
		aliases: [
			'King Euija',
			'Prince Euija',
			'Buyeo Euija',
			'Euija',
			'Righteous and Merciful',
			'the Righteous and Merciful',
			'Thirty-first Eraha',
			'31st Eraha',
			'Zengzi of the East'
		]
	},
	{
		id: 'gyogi',
		gender: 'm',
		avatar: '/ch_gyogi.png',
		name: 'Prince Gyogi',
		korean: '부여교기',
		hanja: '扶餘翹岐',
		title: 'Prince of Baekje',
		kingdom: 'baekje',
		clan: 'clan-buyeo',
		clans: ['clan-satek'],
		clanBy: { 'clan-satek': 'blood' }, // through his mother
		born: 610,
		bornInvented: true,
		bornApprox: true,
		tagline: 'Queen Satek’s son — the younger brother the eight houses preferred.',
		quote: 'Blood that stayed home does not need to argue.',
		voice:
			'Quiet certainty. He never raises his voice because the room already leans his way. Short sentences; a smile that is not warm. Korean: soft 하오체 to Euija that sounds like a correction, 반말 to Kimi.',
		nature:
			'Younger, Satek-blooded, and sure of the chair. He does not hate Euija — he treats him as a temporary inconvenience the houses will correct. The smile is the weapon.',
		arc: 'While Euija waits for a title that should have come at twenty, Gyogi walks the Assembly with Queen Satek’s sleeve and Kimi at his ear. The Nihon Shoki remembers what happens when Euija finally sits: Gyogi, four women of the queen’s sleeve, Naejwapyŏng Kimi, and about forty prominent men are expelled to the islands and go to Japan.',
		events: [
			{ year: 632, label: 'The Satek favourite for the succession while Euija waits for the crown-prince seal.' },
			{ year: 642, label: 'Exiled with Kimi and forty nobles after Euija takes the throne; reaches Japan.' }
		],
		family: [
			{ id: 'kingmu', role: 'Father' },
			{ id: 'queensatek', role: 'Mother' },
			{ id: 'euija', role: 'Half-brother' },
			{ id: 'kimi', role: 'Confidant' }
		],
		career: [
			{ title: 'Prince of Baekje', korean: '왕자', org: 'nation-baekje', from: 610, to: 642 }
		],
		aliases: ['Prince Gyogi', 'Buyeo Gyogi', 'Gyogi', '翹岐', '부여교기', '교기']
	},
	{
		id: 'kimi',
		gender: 'm',
		avatar: '/ch_kimi.png',
		name: 'Kimi',
		korean: '기미',
		hanja: '岐味',
		title: 'Naejwapyŏng (내좌평)',
		kingdom: 'baekje',
		clan: 'clan-satek',
		born: 605,
		bornInvented: true,
		bornApprox: true,
		tagline: 'Gyogi’s ear in the Assembly — white hair, red silk, and the numbers that keep a favourite favourite.',
		quote: 'A prince who counts his own votes has already lost.',
		voice:
			'Soft, precise, almost amused. He never argues the throne out loud; he rearranges who sits where until the vote has already happened. Korean: silky 하오체 in hall, 반말 to Gyogi alone.',
		nature:
			'The Satek calculator beside the Satek prince. White hair young — the portrait’s signature — and a habit of smiling while he moves chairs. Euija learns to hate the smile before he hates the brother.',
		arc: 'Confidant and Naejwapyŏng to Prince Gyogi through the succession fight. When Euija takes the throne, the Nihon Shoki pairs him with Gyogi in the island exile — the ear goes with the favourite.',
		events: [
			{ year: 640, label: 'Naejwapyŏng; keeps Gyogi’s sleeve warm in the Ministers’ Assembly.' },
			{ year: 642, label: 'Exiled with Gyogi and forty Satek men; goes to Japan.' }
		],
		family: [{ id: 'gyogi', role: 'Prince' }],
		career: [
			{ title: 'Naejwapyŏng', korean: '내좌평', hanja: '內佐平', org: 'ministersassembly', from: 632, to: 642 }
		],
		aliases: ['Kimi', 'Naejwapyŏng Kimi', '기미', '岐味', '내좌평 기미']
	},

	// ————————————————————————— Silla —————————————————————————
	{
		id: 'yushin',
		gender: 'm',
		space: 'steam_cavern',
		stills: ['/temp/white-yushin.jpg'],
		avatar: '/ch_kim_yushin.png',
		name: 'Kim Yushin',
		korean: '김유신',
		hanja: '金庾信',
		title: 'Marshal of Silla',
		kingdom: 'silla',
		born: 595,
		died: 673,
		spoiler: true,
		clan: 'clan-geumgwan-kim',
		boneRank: 'True Bone (진골)',
		tagline: '“In all this world, wouldn’t it be good to have one person always on your side, Princess?”',
		ideology: 'Loyalist modernizer',
		ideologyNote: 'Confucian duty — rites, rank, the queen’s arithmetic. He stands; he does not sit in lotus. If the crown orders Western drill and Secretariat speed, he learns them without sentiment — the West’s tools, never the West’s worship. To Bidam that is selling the country; to Yushin it is only the order.',
		quote: 'In all this world, wouldn’t it be good to have one person always on your side, Princess?',
		firstLine: {
			en: 'Well stood. Tomorrow on the yard — the hundred-and-ninth is mine.',
			ko: '잘 섰다. 내일 연무장 — 백아홉은 내 것이다.'
		},
		lastLine: {
			en: 'Princess…',
			ko: '공주…'
		},
		nature: 'The patriotism paradox: a man of the periphery — Gaya’s last princely blood — who becomes Silla’s most loyal sword, the model old-stock soldier and general. Stoic, still human; the marshal every True Bone girl invents a husband for, and the one man who will not look back. Deeply romantic, and in love with Dukman in a way he never makes cheap — eyes only for the queen he cannot have. Lifelong sparring partner to Bidam — one year younger, 108–108 — the confrontation at Radiance hurts because the score was always even, and the blood never was. Hwarang to the bone: elite-trained, beautiful in the way the order demands, with forms the yard still names after him.',
		voice:
			'The traditional male lead: steady, few words, earnest, protective. Yushin says the important thing plainly and once (“Stand behind me.” “I’ll go.”), then acts; his warmth shows in what he does, never in speeches. He argues from the yard and the field, from what he saw and what it will cost, and leaves wordplay to Chunchu. Dry humour with Chunchu, old-rival banter with Bidam, restraint with Dukman: the love never gets said and leaks out in a pause or a “Your Majesty—”. Shy and polite in the steam cavern, one-word orders in battle. Any line of his that could be carved on a monument should go. Korean: 하게체 to Chunchu and his juniors (자네), 하오체 to Bidam and his peers, 존댓말 to the queen and his elders; 반말 slips out only when a friendship cracks.',
		personality: ['traditional male lead', 'stoic romantic', 'few words', 'protective', 'Hwarang marshal', 'eyes only for the queen'],
		arc: 'Grandson of the prince who surrendered Golden Gaya, Yushin is True Bone by grant — forever the man from the edge who out-loves the centre. He already knows the steam cavern his father found: Narim, Golhwa, and Hyullé keep only Kims — 김, steam and surname in the same breath — and he rides there for counsel, not discovery. After Daeya he fetches a bucket of that water for the queen, who is not a Kim, and she sends him after Baekje. Bidam names him foreigner at Radiance and tells him blood is inevitable; after the tenth day Yushin whispers the same line back when Alchun objects to annihilating Bidam’s house — turning Bidam’s heritage logic against the house that raised him. Marshal of the Hwarang for the length of the reigns he serves, and Supreme General once Pyongyang is open, he trains Chunchu’s son Bupmin in the Five Precepts after Daeya; conqueror of forty fortresses, the name that opens Yeon’s prison door; he marries his sister to Chunchu, holds Sunduk as she dies, faces Gyebek at the Yellow Mountain, and outlives almost everyone he swore himself to. The Bidam winter is where he stops being their man and becomes his own: it takes his father, his queen, his mentor Yumjong and his old friend Bidam, and through his cavern visits it ends with him dedicating himself to the new family he chooses (Munhee, Queen Sungman, Bupmin, Chunchu).',
		blade: 'Ring-pommel fish sword — Gaya fish on the pommel, Silla blue in the fuller.',
		swordImage: '/sword_fish.png',
		events: [
			{ year: 660, label: 'Takes the first chair the night of the Yellow Mountain, the first man ever raised to it without a seat.' },
			{ year: 610, label: 'Class 51 — Bidam buys his name at a desk; Alchun stands between them.' },
			{ year: 611, label: 'Nam hunt: stands in the path as bait; Bidam’s plan, Alchun’s catch.' },
			{ year: 616, label: 'Pungak road: a comet sits on the roofs; they turn back; a monk sings it off. The yard will call them 삼화랑.' },
			{ year: 629, label: 'Nangbi Fortress — three times in, three times out; Goguryeo names him the Sword of Silla.' },
			{ year: 632, label: 'Pledges himself to Queen Sunduk “until the end.”' },
			{ year: 642, label: 'Fetches a bucket from the steam cavern for the queen, then marches on Baekje.' },
			{ year: 643, label: 'Trains Bupmin among the Hwarang — marshal of the flower youth.' },
			{ year: 647, label: 'The Bidam arc breaks him open. In one winter he loses his father Seohyun, his old counsellor Yumjong (on his own sword), his queen Sunduk (in his arms) and his old best friend Bidam (by his own order): the four people who made him.' },
			{ year: 647, label: 'He goes back down to the steam cavern after each loss, and what the goddesses and the ghosts tell him there is what he comes up with: no more waiting to be chosen, a family he picks himself.' },
			{ year: 647, label: 'Comes into his own. He crowns Sungman, stands by his sister Munhee, takes Chunchu’s son Bupmin as his charge, and ties himself to Chunchu as brother in law and true best friend.' },
			{ year: 660, label: 'Faces Gyebek at the Yellow Mountain Fields.' },
			{ year: 668, label: 'After Goguryeo falls, Munmu names him Supreme General (태대각간) — a grade cut above the seventeen, and above 대각간.' },
			{ year: 668, label: 'Asks Wonhyo to read Tang’s calf-and-phoenix cipher; withdraws before the trap.' },
			{
				year: 673,
				label:
					'Dies — Daebyul comes himself, offers any wish; Yushin names the Princess and retracts it. He takes 저승 so Silla holds all three courts.'
			}
		],
		sobriquets: [
			'First Blade of Samhan',
			'Greatest Blade of Samhan',
			'삼한제일검',
			'Sword of Silla',
			'the Sword of Silla',
			'신라의 도검',
			'Sword of the Divine Country',
			'the Sword of the Divine Country',
			'Last Prince of Gaya',
			'가야의 마지막 왕자',
			'Last Son of Gaya'
		],
		career: [
			{ title: 'High Councillor', korean: '상대등', hanja: '上大等', org: 'harmonycouncil', from: 660, to: 673 },
			{ title: 'Hwarang disciple', korean: '낭도', hanja: '郎徒', org: 'hwarang', from: 610, to: 613, note: 'youth' },
			{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', from: 613, to: 632 },
			{ title: 'Marshal', korean: '국선', hanja: '國仙', org: 'hwarang', from: 632, to: 668, note: 'head of the Hwarang' },
			{ title: 'Supreme General', korean: '태대각간', hanja: '太大角干', org: 'nation-silla', from: 668, to: 673 },
			{
				title: 'Lord of the Death Realm',
				korean: '저승임금',
				org: 'four_divisions',
				from: 673,
				note: '저승 — took the clear law from Daebyul'
			}
		],
		aliases: [
			'Marshal Yushin',
			'High Councillor Yushin',
			'Yushin-rang',
			'Kim Yushin',
			'Yushin',
			'유신랑',
			'유신공',
			'First Blade of Samhan',
			'Sword of Silla',
			'the Sword of Silla',
			'신라의 도검',
			'Sword of the Divine Country',
			'the Sword of the Divine Country',
			'Last Prince of Gaya',
			'가야의 마지막 왕자',
			'Last Son of Gaya'
		],
		stages: [
			{
				id: 'hwarang',
				until: 632,
				label: 'As Hwarang',
				avatar: '/ch_kim_yushin_hwarang.png'
			},
			{
				id: 'marshal',
				from: 632,
				until: 668,
				titleKo: '대장군',
				label: 'As marshal',
				avatar: '/ch_kim_yushin.png'
			},
			{
				id: 'council',
				from: 660,
				lookOnly: true,
				label: 'At the council',
				avatar: '/ch_kim_yushin_council.png'
			},
			{
				id: 'elder',
				from: 668,
				title: 'Tedegakgan, Supreme General of Silla',
				titleKo: '태대각간',
				label: 'In his last years',
				avatar: '/ch_kim_yushin_old.png'
			},
			{
				id: 'daebyul',
				lookOnly: true,
				title: 'Lord of the Death Realm',
				titleKo: '저승임금',
				label: 'As Lord of Death',
				avatar: '/ch_kim_yushin_daebyul.png'
			}
		],
		family: [
			{ id: 'seohyeon', role: 'Father' },
			{ id: 'munhee', role: 'Sister' },
			{ id: 'kimjiso', role: 'Wife' },
			{ id: 'wonsul', role: 'Son' },
			{ id: 'bangul', role: 'Nephew' }
		]
	},
	{
		id: 'sunduk',
		avatar: '/ch_dukman.png',
		name: 'Queen Sunduk',
		korean: '선덕여왕',
		hanja: '善德女王',
		title: '27th sovereign of Silla',
		epithet: 'The Woman King',
		kingdom: 'silla',
		gender: 'f',
		born: 595,
		bornInvented: true,
		died: 647,
		bornApprox: true,
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: '“A country that does not count people as people — how is that meant to last a thousand years?”',
		ideology: 'Soft-power progressive',
		ideologyNote: 'Moral authority and clever mercy as statecraft; opens the age without asking Chang’an for a mirror.',
		quote: '…A country that does not count people as people. How is that meant to last a thousand years?',
		firstLine: {
			en: '…A country that does not count people as people. How is that meant to last a thousand years?',
			ko: '…사람을 사람으로 세지 않는 나라. 그게 어떻게 천 년을 가겠느냐?'
		},
		lastLine: {
			en: 'Yes. …And here we are. At the end.',
			ko: '그래. …여기까지 왔구나. 끝에.'
		},
		nature: 'Queen who reads people the way others read stars. Soft power as the harder blade; holds Yushin’s devotion without making a spectacle of it. Their bond is romantic and physical in the refined register of the chronicle — never crude, never cold. The crown she wears is not only gold: it is the right to speak for the heavenly horse.',
		voice:
			'Warm, perceptive, quietly ironic. She asks the question that ends the argument and lets the silence do the rest: short sentences, moral clarity without a sermon. Korean: 하게체 to her ministers and to Yushin (자네), easy 반말 to the friends of her yard days.',
		arc: 'Chosen because the Sacred Bone line had run out of men, Dukman rules for fifteen years under a permanent question mark: whether a woman can govern at all. She answers it by outlasting it — deliberating national affairs in the Eastern Palace, reading the sky from Chumsungdae — and dies in the middle of a rebellion raised on exactly that slogan. She has a habit of invoking a royal decree when she wants a story somebody would rather keep; the first one she spends is on her sister, and then she restores Yongsu’s name and makes him Chief Architect so the Ghost Children can come back up as builders. After Daeya she cannot sleep; Yushin brings a bucket from the steam cavern, and the water gives her the forty back.',
		binyeo: 'Gold crescent binyeo — amber sun in engraved moon, jade at the tail; sharp as kindness, never ostentatious.',
		binyeoImage: '/bn_sunduk.png',
		stages: [
			{
				id: 'princess',
				until: 632,
				name: 'Princess Dukman',
				korean: '덕만공주',
				hanja: '德曼公主',
				title: 'Sacred Bone princess of Silla',
				label: 'As Princess Dukman',
				avatar: '/ch_dukman.png'
			},
			{
				id: 'queen',
				from: 632,
				until: 642,
				name: 'Queen Sunduk',
				korean: '선덕여왕',
				hanja: '善德女王',
				title: '27th sovereign of Silla',
				label: 'As queen',
				avatar: '/ch_sunduk.png'
			},
			{
				id: 'elder',
				from: 642,
				name: 'Queen Sunduk',
				korean: '선덕여왕',
				hanja: '善德女王',
				title: '27th sovereign of Silla',
				label: 'In her last years',
				avatar: '/ch_sunduk_old.png'
			}
		],
		events: [
			{ year: 632, label: 'Crowned the first Queen of Silla.' },
			{ year: 632, label: 'Orders Chunmyung, by royal decree, to tell her the Ghost Children story; restores Yongsu’s name and makes him Chief Architect.' },
			{ year: 632, label: 'Makes the Eastern Palace her hall for national affairs.' },
			{ year: 642, label: 'Loses Daeya; sends Chunchu abroad for help.' },
			{ year: 642, label: 'Drinks the hill water Yushin fetched; sends him after Baekje.' },
			{ year: 647, label: 'Dies as Bidam besieges the capital.' }
		],
		sobriquets: [
			'the Woman King',
			'여왕',
			'the Blue Moon',
			'푸른 달',
			'청월'
		],
		career: [
			{ title: 'Sacred Bone princess', korean: '공주', org: 'clan-gyeongju-kim', from: 610, to: 632 },
			{ title: 'Queen', korean: '선덕여왕', hanja: '善德女王', org: 'clan-gyeongju-kim', from: 632 }
		],
		family: [
			{ id: 'jinpyung', role: 'Father' },
			{ id: 'maya', role: 'Mother' },
			{ id: 'chunmyung', role: 'Sister' },
			{ id: 'sunhwa', role: 'Sister' },
			{ id: 'jinduk', role: 'Cousin' }
		],
		aliases: [
			'Queen Sunduk',
			'Princess Dukman',
			'Sunduk',
			'Dukman',
			'the Woman King',
			'Woman King',
			'the Blue Moon',
			'Blue Moon',
			'푸른 달',
			'청월'
		]
	},
	{
		id: 'jinduk',
		avatar: '/ch_jinduk.png',
		name: 'Queen Jinduk',
		korean: '진덕여왕',
		hanja: '眞德女王',
		title: '28th sovereign of Silla',
		epithet: 'The Last King',
		kingdom: 'silla',
		gender: 'f',
		born: 600,
		bornInvented: true,
		died: 654,
		bornApprox: true,
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: '“When I die, do not pretend I ruled.”',
		ideology: 'Caretaker traditionalist',
		ideologyNote: 'Holds Sacred Bone legitimacy as a bridge, not a program — lasts so True Bone can begin.',
		quote: 'When I die, do not pretend I ruled.',
		firstLine: {
			en: 'Bidam…! What are you saying? Surely you don’t—',
			ko: '비담…! 무슨 소리요? 설마—'
		},
		lastLine: {
			en: '…I kept a seat from becoming a joke. That is all the Sacred Bone had left to do.',
			ko: '…자리가 농담이 되지 않게 지켰을 뿐이다. 성골에게 남은 일은 그게 전부였다.'
		},
		nature: 'Sunduk’s cousin; Chunchu’s aunt in the way the house counts kin. She wears the crown; he wears the hours. A kind woman who knows she is a bridge, not a destination — and who lets the bridge do its work without making a speech about it.',
		voice:
			'Gentle and brief. She worries aloud and says less than she knows. Korean: 하게체 and 반말 to Yushin and Chunchu.',
		arc: 'Crowned after Bidam and Sunduk die in the same season. For seven years the Harmony Council still meets, and nothing of consequence leaves the room until Chunchu’s Secretariat has already sealed it. When she dies the Sacred Bone ends; the country continues under the nephew who had already been running it.',
		binyeo: 'Gold crescent binyeo — amber orb in scroll filigree, ruby at the tip; Sacred Bone quiet, no need to shout.',
		binyeoImage: '/bn_jinduk.png',
		stages: [
			{
				id: 'princess',
				until: 647,
				name: 'Princess Sungman',
				korean: '승만공주',
				hanja: '勝曼公主',
				title: 'Sacred Bone princess of Silla',
				label: 'As Princess Sungman',
				avatar: '/ch_seungman.png'
			},
			{
				id: 'queen',
				from: 647,
				name: 'Queen Jinduk',
				korean: '진덕여왕',
				hanja: '眞德女王',
				title: '28th sovereign of Silla',
				label: 'As queen',
				avatar: '/ch_jinduk.png'
			}
		],
		events: [
			{ year: 647, label: 'Crowned after Sunduk’s death.' },
			{ year: 649, label: 'Posthumously names On Gunhae a Deachan after the Yellow Sea decoy.' },
			{ year: 651, label: 'Watches the Royal Secretariat make the Council ornamental.' },
			{ year: 654, label: 'Dies; the Sacred Bone line is extinct.' }
		],
		career: [
			{ title: 'Sacred Bone princess', korean: '공주', org: 'clan-gyeongju-kim', from: 615, to: 647 },
			{ title: 'Queen', korean: '진덕여왕', hanja: '眞德女王', org: 'clan-gyeongju-kim', from: 647 }
		],
		family: [
			{ id: 'gukban', role: 'Father' },
			{ id: 'wolmyeong', role: 'Mother' },
			{ id: 'jinpyung', role: 'Uncle' },
			{ id: 'sunduk', role: 'Cousin' }
		],
		aliases: [
			'Queen Jinduk',
			'Princess Seungman',
			'Princess Sungman',
			'Kim Seungman',
			'Kim Sungman',
			'Jinduk',
			'Seungman',
			'Sungman',
			'승만',
			'승만공주'
		]
	},
	{
		id: 'munhee',
		avatar: '/ch_munhee.png',
		name: 'Munhee',
		korean: '김문희',
		hanja: '金文姬',
		title: 'Queen Munmyung',
		kingdom: 'silla',
		gender: 'f',
		born: 606,
		bornInvented: true,
		died: 681,
		diedInvented: true,
		bornApprox: true,
		clan: 'clan-geumgwan-kim',
		clans: ['clan-gyeongju-kim'],
		clanBy: { 'clan-gyeongju-kim': 'marriage' },
		boneRank: 'True Bone (진골)',
		tagline: '“Sew the life you mean to keep.”',
		ideology: 'Household pragmatist',
		ideologyNote: 'Politics as packing lists and marriages; soft power that keeps Chunchu’s westernizing door fed.',
		quote: 'Not yet. I’ll pay the rest.',
		firstLine: {
			en: 'Totally unfit for a Noble woman… Come on, boy, can’t you find something better?',
			ko: '귀족 여자에게 전혀 안 어울려… 얘, 좀 더 나은 거 못 찾니?'
		},
		lastLine: {
			en: 'She spent her whole life watching other people love. Mine included.',
			ko: '언니는 평생 남이 사랑하는 걸 보기만 했어. 내 것까지.'
		},
		nature: 'The household half of Chunchu’s politics: she packs the bags for every country he tries to save them with. Their marriage is affectionate and hungry in equal measure — tasteful, never coy about wanting. Related to almost every Silla name that matters — sister of the marshal, wife of the diplomat-king, mother of Munmu, aunt-by-marriage to a generation of True Bone. The story opens on her hair and closes on her watching a son wear a broken northern crown.',
		voice:
			'Brisk, amused, practical. She teases in one line and gives an order in the next (“Don’t stare.”), sees through her husband and says so, and is allowed one sharp line a scene. Korean: 반말 to her children and her brother, 합쇼체 to her husband in company.',
		binyeo: 'Gold dragon binyeo — coral set in the crest, pink glow at the tip; Yushin’s house in miniature.',
		binyeoImage: '/bn_munhee.png',
		events: [
			{ year: 625, label: 'Buys a dream; sews a coat; marries Chunchu.' },
			{ year: 632, label: 'A young noblewoman with three small children — Bupmin among them.' },
			{ year: 642, label: 'Holds the house when Gotaso dies.' },
			{ year: 654, label: 'Becomes queen consort under Muyeol.' },
			{ year: 661, label: 'Pays the rest at Chunchu’s deathbed.' },
			{ year: 676, label: 'Lives to see her son crowned King of Samhan.' }
		],
		sobriquets: [
			'the most powerful woman in Silla',
			'신라 최강의 여인'
		],
		career: [
			{ title: 'Queen consort', korean: '왕후', hanja: '王后', org: 'clan-gyeongju-kim', from: 654 }
		],
		stages: [
			{
				id: 'young',
				until: 654,
				label: 'As Munhee',
				avatar: '/ch_munhee.png'
			},
			{
				id: 'queen',
				from: 654,
				until: 670,
				name: 'Queen Munmyung',
				korean: '문명왕후',
				hanja: '文明王后',
				label: 'As queen',
				avatar: '/ch_munmyung.png'
			},
			{
				id: 'elder',
				from: 670,
				name: 'Queen Munmyung',
				korean: '문명왕후',
				hanja: '文明王后',
				label: 'In her last years',
				avatar: '/ch_munmyung_old.png'
			}
		],
		aliases: [
			'Queen Munmyung',
			'Munhee-buin',
			'Munhee-nang',
			'Munhee',
			'문희부인',
			'문희낭',
			'the most powerful woman in Silla',
			'신라 최강의 여인'
		],
		family: [
			{ id: 'chunchu', role: 'Husband' },
			{ id: 'yushin', role: 'Brother' },
			{ id: 'bohee', role: 'Sister' },
			{ id: 'gotaso', role: 'Daughter' },
			{ id: 'munmu', role: 'Son' },
			{ id: 'inmun', role: 'Son' },
			{ id: 'munwang', role: 'Son' },
			{ id: 'nocha', role: 'Son' },
			{ id: 'intae', role: 'Son' },
			{ id: 'jigyeong', role: 'Son' },
			{ id: 'gaewon', role: 'Son' },
			{ id: 'kimjiso', role: 'Daughter' }
		]
	},
	{
		id: 'munmu',
		gender: 'm',
		space: 'yearning_stone',
		stills: ['/temp/space-bupmin.jpg'],
		avatar: '/ch_bupmin.png',
		name: 'King Munmu',
		korean: '문무왕',
		hanja: '文武王',
		title: '30th sovereign of Silla',
		epithet: 'Purumir',
		kingdom: 'silla',
		born: 626,
		died: 681,
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: '“I want to be the king for all.”',
		ideology: 'Civic nationalist',
		ideologyNote: '“King for all” — inclusive realm-nationalism that allies with the West, then expels it. After Baekje and Goguryeo fall he leans on Wonhyo’s Ilsim so conquered subjects can keep their dead gods as waves of One Mind — spoils become people without another holy war.',
		quote: 'I want to be the king for all. Not a king for Sacred Bone. Not a king for True Bone. For all.',
		firstLine: {
			en: 'I want to be the king for all. Not a king for Sacred Bone. Not a king for True Bone. For all.',
			ko: '나는 모두를 위한 왕이 되고 싶다. 성골의 왕도, 진골의 왕도 아닌. 모두를 위한.'
		},
		lastLine: {
			en: 'Wait… why is one side of the Goryeo crown strange?',
			ko: '잠깐… 왜 고구려 관 한쪽이 이상하지?'
		},
		nature: 'Unsung true main character: he does not bend the age the way Chunchu, Yeon, or Euija do, but he is the one the chronicle lets you stand beside — watching a sister die, watching a father invent a country, learning the war from the wrong end of the map, and finishing the sentence he stole as a child. Meets Jahee over the tide book, then falls for her on the path up to the Yearning Stone of Chisul, where he tells the waiting-wife story as if it were a reason to stay. Desire: a kingdom that includes the quay. Wound: Gotaso’s empty seat.',
		voice:
			'The traditional male lead, the younger one: earnest, plainspoken, brave before he is wise, stubbornly kind. As a boy he blurts out what he wants (“When I’m king everyone has to listen to me”); as a young man he is clumsy with Jahee and straight with everyone else; as king he gives short, clear orders and keeps his promises out loud. He asks honest questions (“Father. How do you know all of this?”) and says what he means without dressing it up. He is the one person in the chronicle who means exactly what he says, so no clever epigrams and no fox talk. Korean: 존댓말 to his father and his elders, 하오체 as king even to his uncle, gentle 반말 with Jahee once they are close.',
		personality: ['traditional male lead', 'earnest', 'plainspoken', 'stubbornly kind', 'harbour-hearted', 'heir who finishes the sentence'],
		arc: 'Chunchu’s story keeps one heir in focus — Bupmin — while brother Inmun stays mostly offstage in the West. As a boy he takes the words “a king for all” into his own mouth. He watches Gotaso not come home. Under Marshal Yushin he joins the Hwarang — horse, bow, the Five Precepts — then volunteers for a Gyebek-style countryside season as junior Pajinchan (Councillor of Ocean Trade) under Kim Sunpum, where he meets Jahee over a wet ledger. The courtship is the ridge. He walks her up to the Yearning Stone of Chisul and tells her, flirtatiously, about the wife who looked toward Wa until she was the rock. Jahee lets him finish. Then she tells him which column is wrong. He grows up in Chunchu’s shadow and Munhee’s packing lists. He inherits a half-won war and an alliance that wants the peninsula as furniture. He commands, waits, and finally expels the West — the road his father cleared as far as Baekje, walked to the end of Samhan on his own feet, with Jahee as queen and partner, not ornament.',
		blade: 'Silla three-ring sword — three rings joined as a clover at the butt, a silver grip punched into scales.',
		stages: [
			{
				id: 'child',
				until: 636,
				name: 'Bupmin',
				korean: '김법민',
				hanja: '金法敏',
				title: 'Prince of Silla',
				label: 'As a boy',
				avatar: '/ch_bupmin_child.png'
			},
			{
				id: 'prince',
				from: 636,
				until: 641,
				name: 'Bupmin',
				korean: '김법민',
				hanja: '金法敏',
				title: 'Prince of Silla',
				label: 'As Bupmin',
				avatar: '/ch_kim_bupmin.png'
			},
			{
				id: 'hwarang',
				from: 641,
				until: 661,
				name: 'Bupmin',
				korean: '김법민',
				hanja: '金法敏',
				title: 'Prince of Silla',
				label: 'As Hwarang',
				avatar: '/ch_bupmin_hwarang.png'
			},
			{
				id: 'king',
				from: 661,
				name: 'King Munmu',
				korean: '문무왕',
				title: '30th sovereign of Silla',
				label: 'As King Munmu',
				avatar: '/ch_munmu.png'
			}
		],
		events: [
			{ year: 632, label: 'At six, claims the dream of a king for all.' },
			{ year: 642, label: 'Watches the house break when Gotaso dies.' },
			{ year: 641, label: 'Joins the Hwarang under Marshal Yushin; Pumsuk shows him round, then marries his sister.' },
			{ year: 644, label: 'Volunteers as junior Pajinchan; meets Jahee at the harbour.' },
			{ year: 647, label: 'At twenty-one, first meets the three mountain goddesses in their steam cavern — they name him the best of both; splashes Bidam; the water does nothing.' },
			{ year: 661, label: 'Takes the throne, vowing to unify Samhan.' },
			{ year: 668, label: 'Pyongyang falls; Goguryeo ends.' },
			{ year: 670, label: 'Summons Wonhyo to Hwangnyongsa on the Benevolent Kings; backs Ilsim on the conquered roads.' },
			{ year: 671, label: 'When Xue is pulled west to the plateau, remembers Chunchu’s bird from off the map.' },
			{ year: 673, label: 'After Yushin’s death, enters the steam cavern; Dangun names the wanggeom’s work.' },
			{ year: 676, label: 'Expels the West; becomes King of Samhan.' },
			{ year: 681, label: 'Dies, and is burned and laid in the East Sea, as he asked. He becomes Purumir, the guardian dragon of Surabol.' }
		],
		sobriquets: ['Purumir', 'King for All', 'Dragon of the East Sea'],
		career: [
			{ title: 'Prince of Silla', korean: '왕자', org: 'clan-gyeongju-kim', from: 632, to: 661 },
			{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', from: 641, to: 661 },
			{ title: 'Junior Pajinchan', korean: '파진찬', hanja: '波珍飡', from: 644, to: 661, note: 'Councillor of Ocean Trade' },
			{ title: 'King Munmu', korean: '문무왕', hanja: '文武王', org: 'clan-gyeongju-kim', from: 661, to: 676 },
			{ title: 'King of Samhan', korean: '삼한의 왕', org: 'clan-gyeongju-kim', from: 676 }
		],
		aliases: ['King Munmu', 'Bupmin', 'Munmu', 'Purumir', '푸르미르', 'Dragon of the East Sea'],
		family: [
			{ id: 'jayi', role: 'Spouse' },
			{ id: 'chunchu', role: 'Father' },
			{ id: 'munhee', role: 'Mother' },
			{ id: 'gotaso', role: 'Sister' },
			{ id: 'inmun', role: 'Brother' },
			{ id: 'munwang', role: 'Brother' },
			{ id: 'nocha', role: 'Brother' },
			{ id: 'intae', role: 'Brother' },
			{ id: 'jigyeong', role: 'Brother' },
			{ id: 'yoseok', role: 'Sister' },
			{ id: 'gaewon', role: 'Brother' },
			{ id: 'kimjiso', role: 'Sister' },
			{ id: 'gaejimun', role: 'Brother' },
			{ id: 'geodeuk', role: 'Brother' },
			{ id: 'madeuk', role: 'Brother' },
			{ id: 'sinmun', role: 'Son' },
			{ id: 'wonhyo', role: 'Teacher' }
		]
	},
	{
		id: 'gujincheon',
		avatar: '/ch_gujincheon.png',
		gender: 'm',
		name: 'Gu Jincheon',
		korean: '구진천',
		hanja: '仇珍川',
		kingdom: 'silla',
		title: 'Crossbow master (노사) of Silla, of the eighth rank (사찬)',
		epithet: 'The Crossbow Master',
		tagline: 'He built the crossbow that shoots a thousand paces. For the Tang emperor he built one that shot thirty.',
		quote: 'Perhaps the wood took damp, crossing the sea.',
		nature: 'The record gives a rank, a trade and one exchange with an emperor; the rest is the chronicle’s. He is Silla’s Q: the man in the back room who makes and invents every weapon the heroes carry, and who has no patience with any of them, except one. Chunchu is his friend, from before either of them mattered, and the royal house trusts him as it trusts few True Bones. Fussy about wood, glue, sinew, the season of the year a bow is cut; deaf to rank; delighted by a mechanism and bored by a battle. He talks to generals the way a craftsman talks to a man holding his work wrong. He is also braver than most of them. In Chang’an, with the emperor’s punishment in the room, he lies straight-faced about the weather.',
		voice: 'Dry, precise, impatient: short answers, a craftsman’s nouns, the occasional pained sigh at someone touching the lock. Korean: plain 하오체 to his betters, 반말 to the wood.',
		arc: 'Record (Samguk Sagi 6, King Munmu, year 9): in the winter of 669 a Tang envoy brings an order and takes Gu Jincheon, crossbow master, of the rank of sachan, back with him. The emperor has him make a wooden crossbow, and it shoots thirty paces. In Silla, the emperor says, your crossbows shoot a thousand. Why thirty? The wood is poor, says Gu; Silla wood would do it. Silla sends wood with the official Bokhan. The new crossbow shoots sixty paces. Gu says he does not know why: perhaps the wood took damp crossing the sea. The emperor suspects him and threatens him with heavy punishment, and to the end Gu does not show him all he can do. What became of him is not written.\n\nThe chronicle’s: before the alliance turns, he is the workshop behind the Silla army, the one Yushin and Munmu go to when they need something no one has made. A trusted friend of Chunchu and the royal house, he makes and invents all their weapons: the burning kite Yushin flies in 647, the bronze lock Chunchu asks him for in 661, the Thousand-Pace Crossbow. Where Baekje has royal guilds of hundreds, Silla has one man with a hammer and a mask over half his face. He sees the turn coming before the generals do. The Thousand-Pace Crossbow is the secret Silla keeps from its ally, and he is the secret’s keeper.',
		events: [
			{ year: 647, where: 'Surabol', label: 'Builds Yushin the burning kite that brings the star back up over Wolseong (the chronicle’s).' },
			{ year: 647, where: 'Wolseong wall', label: 'The palace mudang brings a bowl for the spool and says somebody must settle up for the ground. He has split three fallen stars and made a knife from one (the chronicle’s).' },
			{ year: 650, where: 'Surabol', label: 'Wonhyo comes in wet from the road. Gu makes the sweet water again with burnt shell, and promises a sea a third as long (the chronicle’s).' },
			{ year: 661, where: 'Surabol', label: 'Chunchu asks him for a bow the West cannot copy. The Thousand-Pace Crossbow (the chronicle’s).' },
			{ year: 669, where: 'Surabol, then Chang’an', label: 'Sent to the Tang court at the emperor’s order. His crossbow shoots thirty paces.' },
			{ year: 669, where: 'Chang’an', label: 'With Silla wood, sixty. He blames the sea air, is threatened, and keeps the secret.' }
		],
		aliases: ['Gu Jincheon', 'Gu Jinchun', 'Gu Jin-cheon', 'Koo Jincheon', 'Jincheon', '구진천', '仇珍川', 'the crossbow master', '노사']
	},
	{
		id: 'gwangmo',
		gender: 'm',
		name: 'Gwangmo',
		korean: '광모',
		hanja: '光毛',
		kingdom: 'baekje',
		born: 598,
		bornApprox: true,
		bornInvented: true,
		died: 660,
		diedInvented: true,
		title: 'Guildmaster of the Sword Guild (도부 공장)',
		epithet: 'The Hundred Folds',
		orgs: ['royalguilds', 'guild-sword'],
		tagline: 'He folds the iron a hundred times, and he has never once been thanked by a clan.',
		nature: 'Invention, all of him. A commoner raised by the crown, so he owes the Eight Clans nothing and lets them know it. Slow, enormous, burnt up both forearms, gentle with apprentices and rude to ministers. He thinks a sword is a sentence that has to be true at both ends. He likes Gyebek, who also owes the clans nothing.',
		voice: 'Slow and plain. Few words, heavy ones; talks about iron as if it were alive and about nobles as if they were weather. Korean: 하게체 to the young and to soldiers, a stiff 하오체 to the clans, 하십시오체 only to the king. Slow in the Baekje way: he answers a hard question by talking about the iron.',
		arc: 'Invention: master of Baekje’s Sword Guild in the reign of Euija, in the line of the smiths who made the Seven-Branched Sword. He keeps the old dragon-and-phoenix sword of the kings in repair, and before Hwangsan in 660 he re-hilts it for Gyebek. When Sabi falls he is not found.',
		events: [
			{ year: 650, where: 'Sabi, the forges under Busosan', label: 'Master of the Sword Guild.' },
			{ year: 660, where: 'Sabi', label: 'Re-hilts the Phoenix blade for Gyebek before Hwangsan.' }
		],
		aliases: ['Gwangmo', '광모', '光毛', 'the swordsmith', 'master of the Sword Guild']
	},
	{
		id: 'baekyeonsu',
		gender: 'm',
		name: 'Baek Yeonsu',
		korean: '백연수',
		hanja: '白延須',
		kingdom: 'baekje',
		born: 605,
		bornApprox: true,
		bornInvented: true,
		title: 'Guildmaster of the Founders (노반 공장)',
		orgs: ['royalguilds', 'guild-founders'],
		family: [{ id: 'baekmaesun', role: 'Grandfather' }],
		tagline: 'Grandson of the man who crowned Japan’s first pagoda. He cast a mountain in one pour.',
		nature: 'Invention. Fastidious, devout, a little vain. He thinks the incense burner is the best thing anyone in the world has made, and he may be right.',
		arc: 'Invention: grandson of Baek Maesun (record, 588) and master of the Founders under Euija. The chronicle gives him the incense burner. In 660, with Sabi burning, he sinks it in the mud of his own workshop tank, where it waits thirteen hundred years.',
		events: [{ year: 660, where: 'Neungsan-ri, the founders’ tank', label: 'Buries the incense burner in the mud so Tang will not take it.' }],
		aliases: ['Baek Yeonsu', '백연수', '白延須', 'master founder']
	},
	{
		id: 'baekmaesun',
		gender: 'm',
		name: 'Baek Maesun',
		korean: '백매순',
		hanja: '白昧淳',
		kingdom: 'baekje',
		title: 'Master of pagoda finials (노반박사), of the rank jangdeok',
		orgs: ['royalguilds', 'guild-founders'],
		tagline: 'Sent to Yamato in 588 to put the crown on its first pagoda.',
		arc: 'Record: the Nihon Shoki names the jangdeok Baek Maesun (將德 白昧淳), master of pagoda finials (鑪盤博士), among the Baekje craftsmen sent to Yamato in 588 to build Asuka-dera (Hōkō-ji). Invention: grandfather of Baek Yeonsu.',
		events: [{ year: 588, where: 'Yamato', label: 'Sent with the temple-builders to raise Asuka-dera.' }],
		aliases: ['Baek Maesun', '백매순', '白昧淳']
	},
	{
		id: 'manamun',
		gender: 'm',
		name: 'Manamun',
		korean: '마나문',
		hanja: '麻奈文',
		kingdom: 'baekje',
		born: 610,
		bornApprox: true,
		bornInvented: true,
		title: 'Guildmaster of the Tile Masters (와박사 공장)',
		orgs: ['royalguilds', 'guild-tile'],
		tagline: 'He fires mountains, dragons and pines into squares of grey clay, and walks on them.',
		nature: 'Invention. Quiet, funny, a gambler. He draws on everything, including other people’s letters.',
		arc: 'Invention: heir of the tile master Manamunno (record, 588) and master of the Tile Masters under Euija. The chronicle gives him the patterned bricks of Oe-ri, the landscape and the coiled dragon.',
		events: [{ year: 650, where: 'Sabi', label: 'Fires the landscape bricks and the coiled-dragon bricks.' }],
		aliases: ['Manamun', '마나문', '麻奈文', 'the tile master']
	},
	{
		id: 'abiji',
		gender: 'm',
		name: 'Abiji',
		korean: '아비지',
		hanja: '阿非知',
		kingdom: 'baekje',
		title: 'Guildmaster of the Builders (사공부 공장)',
		orgs: ['royalguilds', 'guild-builders'],
		tagline: 'Silla asked Baekje for a pagoda. He built it nine storeys high, and dreamed it would fall.',
		nature: 'The record gives a name, a commission and a dream; the rest is the chronicle’s. A builder who works for whoever pays and grieves for whoever loses.',
		arc: 'Record (Samguk Yusa 3, Hwangnyongsa nine-storey pagoda): Silla, on the advice of Jajang, asked Baekje for a master builder, and Abiji came with two hundred workmen. The day the main pillar went up he dreamed his own country was falling, and stopped work; an old monk and a giant came out of the hall and raised the pillar, and he finished it. It stood from 645 until the Mongols burned it in 1238. Invention: master of the Builders’ Guild.',
		events: [{ year: 645, where: 'Hwangnyong Temple, Surabol', label: 'Finishes the nine-storey wooden pagoda for Silla.' }],
		aliases: ['Abiji', '아비지', '阿非知', 'Abiji of Baekje']
	},
	{
		id: 'mojin',
		gender: 'f',
		name: 'Mojin',
		korean: '모진',
		hanja: '毛津',
		kingdom: 'baekje',
		born: 612,
		bornApprox: true,
		bornInvented: true,
		title: 'Guildmistress of the Silk Guild (주부 공장)',
		orgs: ['royalguilds', 'guild-silk'],
		tagline: 'She decides what colour power is, and charges for it.',
		nature: 'Invention. Elegant, merciless about a seam, the only guildmaster who dines with clan ladies, and the one who knows every family’s debts from what they order.',
		arc: 'Invention: the mistresses of the Silk Guild take the name Mojin after the seamstress Jinmojin, sent to Yamato in 403 (record). This Mojin dresses Euija’s forty-one new princes in purple for the Assembly of 655, in one season.',
		events: [{ year: 655, where: 'Sabi', label: 'Dresses forty-one princes in purple in one season.' }],
		aliases: ['Mojin', '모진', '毛津', 'the silk mistress']
	},
	{
		id: 'insa',
		gender: 'm',
		name: 'Insa',
		korean: '인사',
		hanja: '因斯',
		kingdom: 'baekje',
		born: 615,
		bornApprox: true,
		bornInvented: true,
		title: 'Guildmaster of the Painters (화부 공장)',
		orgs: ['royalguilds', 'guild-painters'],
		tagline: 'The gods of Yamato have his family’s faces.',
		nature: 'Invention. Dreamy and exact. Paints gods from the dancers of Sabi and will not say which.',
		arc: 'Invention: descended from the painter Insaraa, sent to Yamato in 463 (record), and master of the Painters under Euija.',
		aliases: ['Insa', '인사', '因斯', 'the painter']
	},
	{
		id: 'jayi',
		avatar: '/ch_jayi.png',
		name: 'Jahee',
		korean: '김자희',
		hanja: '金慈儀',
		title: 'Queen Jayi',
		kingdom: 'silla',
		born: 625,
		bornInvented: true,
		bornApprox: true,
		gender: 'f',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: '“The ocean does not care what bone you were born with — only whether you can count.”',
		ideology: 'Harbour pragmatist',
		ideologyNote: 'True Bone who still believes ledgers outrank speeches; purple that has smelled salt.',
		quote: 'The ocean does not care what bone you were born with — only whether you can count.',
		firstLine: {
			en: 'Your sums are wrong. The tide does not care that you are a prince.',
			ko: '셈이 틀렸어요. 조수는 왕자인 걸 상관하지 않아요.'
		},
		lastLine: {
			en: 'Keep the harbour book open. A kingdom that cannot count will lose the sea twice.',
			ko: '항구 장부를 열어 두세요. 셈할 줄 모르는 나라는 바다를 두 번 잃어요.'
		},
		nature: 'Sharp, unimpressed, K-drama heroine energy without the helplessness: she steals brushes, vetoes bad arithmetic, and falls for Bupmin only after he stays for the tide book. Daughter of Pajinchan Kim Sunpum. Personal name Jahee; the court later calls her Queen Jayi. Of all the series’ romances, theirs is the one that survives the war without becoming a tragedy or a joke — partnership as a second country.',
		voice:
			'Sharp, unimpressed, practical. She corrects sums and princes in the same breath and gives orders (“Count again. While I am watching.”). Korean: crisp 해요체, 반말 to Bupmin once they are close.',
		arc: 'Meets Bupmin when Yushin posts him as temporary junior Councillor of Ocean Trade under her father. The quay is the introduction. The romance is the ridge east of the capital: evenings on the path to the Yearning Stone of Chisul, where he tells her the wife who waited until she was stone, and tries to make it sound like a compliment. She does not blush on cue. She asks which daughter was the eldest, then which column of his tide book is short. Rain, almost-kisses, Sunpum’s cough from the warehouse shadow. Years later she sits as Munmu’s queen under the name Jayi — still correcting his margins, still treating the realm as a tide table they keep together. Probably the most successful romance the chronicle allows.',
		binyeo: 'Gold wave binyeo — violet enamel in the curl, moonstone at the throat; a harbour pin that never learns court stillness.',
		binyeoImage: '/bn_jayi.png',
		events: [
			{ year: 644, label: 'Meets Bupmin over ocean ledgers at the quay. The walks are up to the Yearning Stone.' },
			{ year: 661, label: 'Becomes queen consort when Bupmin takes the throne.' },
			{ year: 676, label: 'Stands with Munmu as King of Samhan — harbour lesson crowned.' }
		],
		career: [
			{ title: 'Queen consort', korean: '왕후', hanja: '王后', org: 'clan-gyeongju-kim', from: 661 }
		],
		aliases: ['Jahee', '자희', 'Queen Jayi', 'Jayi', '자의', 'Jaeui', 'Queen Jaeui', '자이'],
		family: [
			{ id: 'munmu', role: 'Husband' },
			{ id: 'sinmun', role: 'Son' }
		]
	},
	{
		id: 'sinmun',
		gender: 'm',
		name: 'Kim Jeongmyeong',
		korean: '김정명',
		hanja: '金政明',
		title: '31st sovereign of Silla',
		kingdom: 'silla',
		born: 655,
		bornInvented: true,
		bornApprox: true,
		died: 692,
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Munmu’s son — the first king born after the three kingdoms had already started ending.',
		quote: 'My father asked to be a dragon. I have to be a clerk.',
		voice: 'Quiet, dutiful, a little tired of being compared. Korean: 하오체.',
		arc: 'Son of Munmu and Jahee. Crowned after the dragon-king of the strait. The unification is his father’s sentence; his work is to keep it from coming apart in the ledgers.',
		family: [
			{ id: 'munmu', role: 'Father' },
			{ id: 'jayi', role: 'Mother' }
		],
		career: [{ title: 'King', korean: '신문왕', hanja: '神文王', org: 'clan-gyeongju-kim', from: 681 }],
		stages: [
			{
				id: 'king',
				from: 681,
				name: 'King Sinmun',
				korean: '신문왕',
				hanja: '神文王',
				title: '31st sovereign of Silla',
				label: 'As King Sinmun'
			}
		],
		aliases: ['King Sinmun', 'Sinmun', 'Jeongmyeong', '신문왕', '정명', '神文王']
	},
	{
		id: 'seonpum',
		avatar: '/ch_kim_sunpum.png',
		name: 'Kim Sunpum',
		korean: '김선품',
		hanja: '金善品',
		title: 'Pajinchan — Councillor of Ocean Trade (파진찬)',
		kingdom: 'silla',
		born: 590,
		bornInvented: true,
		bornApprox: true,
		gender: 'm',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Fourth of seventeen — purple sleeve, harbour dirt, Jahee’s father.',
		ideology: 'Maritime True Bone',
		ideologyNote: 'Holds Pajinchan as craft: ocean trade under a caste that pretends commerce is beneath purple.',
		quote: 'Do not swagger. The sailors can smell swagger over salt.',
		nature: 'True Bone who actually works the quay. Hosts Bupmin’s voluntary countryside season without mistaking it for picnic. Loves his daughter enough to chaperone weather.',
		arc: 'Sitting Councillor of Ocean Trade (파진찬, 波珍飡) when Marshal Yushin attaches Prince Bupmin as junior under him. Watches a prince learn tide tables and a daughter learn a wrong number worth reading.',
		blade: 'Ring-pommel harbour knife — more ledger-weight than parade.',
		events: [
			{ year: 644, label: 'Hosts Bupmin as junior Pajinchan; Jahee keeps the inkstones.' }
		],
		career: [
			{ title: 'Councillor of Ocean Trade', korean: '파진찬', hanja: '波珍飡', org: 'royalsecretariat', from: 644 }
		],
		aliases: [
			'Kim Sunpum',
			'Sunpum',
			'선품',
			'Councillor of Ocean Trade'
		]
	},
	{
		id: 'jukji',
		gender: 'm',
		name: 'Kim Jukji',
		korean: '김죽지',
		hanja: '金竹旨',
		title: 'First Premier (중시) of the Royal Secretariat',
		kingdom: 'silla',
		boneRank: 'True Bone (진골)',
		born: 620,
		bornInvented: true,
		bornApprox: true,
		clan: 'clan-gyeongju-kim',
		avatar: '/ch_jukji.png',
		tagline: 'True Bone Hwarang of Class 74 — Pumsuk’s cohort; later the first 중시.',
		ideology: 'Technocratic reformer',
		ideologyNote: 'Secretariat craft — implements westernizing speed as office work, not sermon.',
		quote: 'The Council still meets. The seals no longer wait for it.',
		firstLine: {
			en: 'Since when did Silla care about its people.',
			ko: '신라가 언제부터 백성을 아꼈습니까.'
		},
		nature: 'Jukjuk’s younger brother, in the Hwarang yard at Surabol when Daeya fell. Cynical because the wall that killed his brother was a post for the lowest ranks, and a True Bone chose it anyway and never said so. Blames Chunchu for sitting Pumsuk on that gate. Bupmin’s friend from the yard, a few years older, the one who beat him at archery and then wrote down why. Writes the false count at Dosal that makes Unsang leave seven forts. Chunchu courts him for months before the robe; he takes the job without ever saying yes. Loyal the way a Hwarang is loyal to a form — precisely, and only after he has decided the form is worth it. Yes-Minister fluency: preserves the High Councillor’s chair while emptying it of consequences.',
		voice:
			'Quiet and exact. He answers with a number or the right paper, and says the useful thing nobody asked for in one sentence, usually to the wrong person. Dry when amused; bitter when the country is the subject — one question that is not a question. A little stiff when praised, and he goes back to writing. Never speeches. Korean: careful 합쇼체 to Chunchu and his elders that turns plain when he knows he is right; easy yard 반말 and teasing with Bupmin.',
		blade: 'Ring-pommel bamboo sword — light, fast, named for the virtue of bending without breaking.',
		events: [
			{ year: 642, label: 'Waits at the Surabol gate beside Bupmin; his mother arrives with the bamboo joint from Daeya.' },
			{ year: 648, label: 'Sails to Chang’an with Chunchu; the tenth head in the ward count.' },
			{ year: 649, label: 'Writes the false count at Dosalseong under Yushin; Chunchu courts him as first Premier.' },
			{ year: 651, label: 'Named first Premier (중시) of the Royal Secretariat (집사부). Puts on the Western robe.' },
			{ year: 654, label: 'Keeps the seals moving under King Muyeol.' }
		],
		career: [
			{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', from: 635, to: 651 },
			{ title: 'Premier', korean: '중시', hanja: '中侍', org: 'royalsecretariat', from: 651 }
		],
		stages: [
			{
				id: 'hwarang',
				until: 651,
				label: 'As Hwarang',
				avatar: '/ch_jukji.png'
			},
			{
				id: 'premier',
				from: 651,
				title: 'Premier of the Royal Secretariat',
				titleKo: '중시',
				label: 'As Premier',
				avatar: '/ch_jukji_premier.png'
			}
		],
		aliases: [
			'Kim Jukji',
			'Jukji',
			'Jukjirang',
			'죽지',
			'죽지랑',
			'竹旨',
			'竹旨郞',
			'Premier Jukji',
			'중시',
			'侍中'
		],
		family: [{ id: 'jukjuk', role: 'Elder brother' }],
	},
	{
		id: 'haesang',
		gender: 'm',
		name: 'Haesang',
		korean: '해상',
		title: 'Silla merchant of the southern roads',
		kingdom: 'silla',
		tagline: 'Brings the horizon home — spices, scriptures, and stories told without swagger.',
		ideology: 'Cosmopolitan merchant',
		ideologyNote: 'Soft globalism of harbours; learns from every shore without renaming home the West.',
		quote: 'I sell what the road allows. I tell what the road taught me.',
		nature: 'A recurring face in Surabol markets and harbour inns: respectful of every shore he names — Funan’s harbours, the Ganges ports, Sogdian caravans, Persian glass. Never a lecture; always a tale with the salt still on it. Ordinary people like him. Nobles pretend they do not listen, and listen.',
		voice:
			'The merchant: genial and worldly, full of shores and wares, his advice dressed as a traveller’s tale. Korean: polite 합쇼체.',
		events: [
			{ label: 'Trades through Danghang toward the southern seas.' },
			{ label: 'Carries news of India, the steppe roads, and the western markets — carefully, as guest.' }
		],
		aliases: ['Haesang', 'the merchant', 'Merchant Haesang', '해상']
	},
	{
		id: 'bidam',
		gender: 'm',
		avatar: '/ch_bidam.png',
		name: 'Bidam',
		korean: '비담',
		hanja: '毗曇',
		title: 'High Councillor (상대등) of Silla',
		kingdom: 'silla',
		boneRank: 'True Bone (진골)',
		born: 594,
		bornInvented: true,
		died: 647,
		bornApprox: true,
		clan: 'clan-gyeongju-kim',
		tagline: '“If only three of the Sacred Bone remain, then I choose the cleverest of the three.”',
		ideology: 'Radical nativist',
		ideologyNote: 'Buddhist-nativist foil to Confucian Yushin — 108 beads, sutras, lotus, incense through the Radiance siege; the soil’s dharma, even while he names India’s sutras a colonization of the mind. Dies before Wonhyo’s Ilsim / Hwajaeng can give his temple Buddhism a street grammar that unifies without purity tests — the harmonization he never lived to preach. Blood-and-soil for 삼한 — both Kim lines are imports; the Founding Six had no Kim; opposes West-shaped Secretariat through courtesy, not rant. Once the liberal who crowned Sunduk and shielded Gaya-blood Yushin; curdles in public. Genius and charisma never leave him. Debates over tea like a salon; meditates while the armies wait; dies still charming.',
		quote: 'If only three of the Sacred Bone remain, then I choose the cleverest of the three.',
		firstLine: {
			en: 'My lords keep repeating the one word — “woman.” I have known Princess Dukman since I was a boy.',
			ko: '여러분께서는 “여자”라는 한 단어만 되뇌십니다. 나는 소년 시절부터 덕만공주를 압니다.'
		},
		lastLine: {
			en: 'Hwarang Kim Yushin…',
			ko: '화랑 김유신…'
		},
		nature:
			'Half-sacred: Sacred Bone father Biryun, True Bone mother Mishil, the late child of a hall that waited. Jinji’s nephew — so Chunchu, Jinji’s grandson, grows into the same hall-face; in the hwarang years the purple coat and the magenta one read as kin, not copies, and both boys win rooms the same way, three moves ahead of the board. Aristocratic gentleman: proper titles, tea poured before the barb lands, almost flirtatious composure under the black robe. Oldest of the three Hwarang classmates — then Yushin, then Alchun, a year apart; all three once orbited Princess Dukman. Yard score never leaves 108–108 with Yushin — effort against birthright, and he feels owed. Once the most liberal True Bone — crowned the woman king, shielded Gaya-blood Yushin from nativist bullying — he spirals in public view: grievance dressed as patriotism, “they’re colonizing us,” charming one moment and ugly the next. Self-aware enough to hear the irony; genius and charisma never leave him — that is what makes it dangerous. Loves the sacred country badly. Weaponizes heritage against Yushin at Radiance: “Blood is inevitable.” Dies smiling at the name he first traded as a boy.',
		voice:
			'Educated and sophisticated; he argues in parables and quotes sutras and poems. Bidam’s images come from the temple and the soil (lotus and mud, the wheel, the raft, the hundred and eight beads, fire, rivers, rice, the turning year), and he can turn a hymn into an insult. Cool, courteous, sardonic: a title for everyone (Your Majesty, Marshal, Councillor) and a gentleman’s smile on the cruellest line. With Yushin and Alchun the old yard banter comes back. When he is roused he preaches in rising repetitions (“Because our kings rule our people. Because our armies are our sons.”), and that heat is rare; most of the time he stays cool. No modern slang. Korean: measured 하오체 with equals, formal council speech in the Harmony Council, cold 반말 to enemies and old friends, with Buddhist and hanja vocabulary.',
		personality: ['educated', 'sophisticated', 'speaks in metaphor and verse', 'Buddhist', 'aristocratic charm', 'radical nativist arc'],
		arc: 'Late son of Prince Biryun and Mishil, born in 594 after years of an empty hall, named Bidam the next winter because Yongsu was already taken: bone of the bone through a Sacred father, which is why the Council seats him at thirty-eight. Jinji’s nephew, Jinpyung’s young cousin. The clerk Bihyung is the other sutra name in the house; Bidam does not grow up knowing the madman is his uncle’s ghost child. In 632 he crowns Dukman with a speech about cleverness. In 636 he and Alchun break King Mu’s spies at Jade Gate Valley (옥문곡). In 645 he alone blocks Sungman while Supum holds the first chair, and before the month is out the queen gives that chair to him. In 647 he spends ten days at Radiance with Yumjong. The first night a rebel cuts down the shrine’s pensive Maitreya; Bidam beheads him before the grin finishes — rebels, not animals; one wooden panel worth all their lives. Then the night tabletop debates with Yushin in a small 정자 under a half moon, before the armies fight, youth flashbacks, star omen — the liberal curdling into blood-and-soil between cups of tea. On the fifth night he tells Yushin 피는 못 속인다 — blood is inevitable — weaponizing Gaya/Heo heritage; on the tenth day Yushin finishes the count at one hundred and nine. Last mortal words: “Hwarang Kim Yushin…” Yushin will whisper the same line back when he orders the annihilation of Bidam’s house.',
		blade: 'Ring-pommel heavenly-horse sword — white horse rearing on the pommel, old-hall steel.',
		swordImage: '/sword_horse.png',
		stages: [
			{
				id: 'hwarang',
				until: 632,
				label: 'As Hwarang',
				avatar: '/ch_bidam_hwarang.png'
			},
			{
				id: 'young',
				from: 632,
				until: 645,
				title: 'Councillor (대등) of Silla',
				titleKo: '대등',
				label: 'As councillor',
				avatar: '/ch_bidam.png'
			},
			{
				id: 'elder',
				from: 645,
				title: 'High Councillor (상대등) of Silla',
				titleKo: '상대등',
				label: 'In his last years',
				avatar: '/ch_bidam_old.png'
			}
		],
		events: [
			{ year: 594, label: 'Born, the late child of Biryun and Mishil.' },
			{ year: 595, label: 'Named Bidam; Yongsu was already taken.' },
			{ year: 610, label: 'Class 51’s first morning — meets Yushin over a board, two noses, a name.' },
			{ year: 611, label: 'Nam hunt: draws the tiger lure; Yushin stands, Alchun catches.' },
			{ year: 616, label: 'Pungak: a star sits on the capital; the three turn back; the song puts it out. The yard will call them 삼화랑.' },
			{ year: 632, label: 'Turns 3:3 into 6:0 — Silla’s first woman king.' },
			{ year: 636, label: 'With Alchun, breaks Baekje spies at Jade Gate Valley (옥문곡).' },
			{ year: 645, label: 'Alone blocks Sungman as successor; before the month is out the queen makes him High Councillor.' },
			{ year: 647, label: 'Takes Radiance; beheads the man who cuts the Maitreya; tells Yushin 피는 못 속인다; dies — “Hwarang Kim Yushin…”' }
		],
		sobriquets: [
			'Second Blade of Samhan',
			'Second Blade',
			'삼한제이검',
			'Spear of Silla',
			'Long Blade of Silla',
			'신라의 장검',
			'Black-Robed Gentleman',
			'흑의군자',
			'Legend of the Hwarang'
		],
		career: [
			{ title: 'Hwarang disciple', korean: '낭도', hanja: '郎徒', org: 'hwarang', from: 610, to: 613 },
			{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', from: 613, to: 645 },
			{ title: 'Councillor', korean: '대등', hanja: '大等', org: 'harmonycouncil', from: 632, to: 645 },
			{ title: 'High Councillor', korean: '상대등', hanja: '上大等', org: 'harmonycouncil', from: 645, to: 647 }
		],
		aliases: [
			'High Councillor Bidam',
			'Councillor Bidam',
			'Bidam-gong',
			'Bidam-rang',
			'Bidam',
			'비담공',
			'비담랑',
			'Second Blade of Samhan',
			'The Second Blade of Samhan',
			'Second Blade',
			'삼한제이검',
			'Spear of Silla',
			'Long Blade of Silla',
			'신라의 장검',
			'Black-Robed Gentleman',
			'흑의군자',
			'Legend of the Hwarang'
		],
		family: [
			{ id: 'sukwon', role: 'Father' },
			{ id: 'mishil', role: 'Mother' },
			{ id: 'jinji', role: 'Uncle' },
			{ id: 'yongsu', role: 'Cousin' },
			{ id: 'chunchu', role: 'First cousin once removed' }
		]
	},
	{
		id: 'sukwon',
		gender: 'm',
		avatar: '/ch_bidam_old.png',
		name: 'Biryun',
		korean: '비륜',
		hanja: '毗輪',
		title: 'Bidam’s father',
		kingdom: 'silla',
		born: 560,
		bornInvented: true,
		died: 628,
		diedInvented: true,
		bornApprox: true,
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: '“Rather a righteous traitor than an unrighteous king.”',
		ideology: 'Silla-true Buddhist',
		ideologyNote: 'Abhidharma in his son’s name; 108 beads in the sleeve; royal blood that does not ask Gaya to apologise for existing, and will not let a yard mock a mouth.',
		quote: 'Son… I need you to be a man who would rather be a righteous traitor than an unrighteous king.',
		firstLine: {
			en: 'Bidam… do you know the meaning of your name.',
			ko: '비담아… 네 이름 뜻을 아느냐.'
		},
		lastLine: {
			en: 'Go make us proud, son…!',
			ko: '가서, 우리를 자랑스럽게 해다오, 아들아…!'
		},
		nature:
			'Younger brother of the deposed king. Speaks to his late boy like a man sending someone into weather: keep your head, walk alone if you must. Loves Bidam without covering it. Silla-true in the bone; the Gaya-born classmates the boy will meet are not his enemy, but he will not pretend the yard is kind.',
		voice:
			'A grave, kind father who teaches by asking (“Do you know the meaning of your name.”). Korean: 반말 to his son.',
		arc: 'Younger brother of King Jinji, not a son the Cloud King’s minutes bothered to list. Married Mishil after the palace was done with her. Years of an empty hall; then a son. Names him Bidam because Yongsu is already on a clerk. Hands Bidam to Class 51 on a first Hwarang morning with the Abhidharma and 성즉군왕 패즉역적. Dies before Radiance; the teaching does not.',
		events: [
			{ year: 578, label: 'Begs Jinji to stop; sits with Mishil at the side well after the king refuses her.' },
			{ year: 594, label: 'Sees Jinji’s face on the clerk Bihyung; leaves unsalted shoes; keeps him off the list.' },
			{ year: 594, label: 'A son, at last.' },
			{ year: 595, label: 'Names him Bidam; Yongsu is already taken.' },
			{ year: 610, label: 'The Higher Teaching — sends Bidam to the Hwarang, Class 51.' }
		],
		family: [
			{ id: 'jinheung', role: 'Father' },
			{ id: 'dongnyun', role: 'Brother' },
			{ id: 'jinji', role: 'Brother' },
			{ id: 'mishil', role: 'Wife' },
			{ id: 'bidam', role: 'Son' }
		],
		aliases: ['Biryun', '비륜', '毗輪', 'Bidam’s father', 'Bidam’s uncle']
	},
	{
		id: 'mishil',
		gender: 'f',
		avatar: '/ch_mishil.png',
		name: 'Mishil',
		korean: '미실',
		hanja: '美室',
		title: 'Bidam’s mother',
		kingdom: 'silla',
		born: 548,
		bornInvented: true,
		bornApprox: true,
		boneRank: 'True Bone (진골)',
		tagline: 'Three kings’ rooms. Then one late son.',
		quote: 'Yongsu. It belongs to Silla.',
		firstLine: {
			en: 'I counted every winter. Don’t you dare look pious about it.',
			ko: '난 겨울을 다 셌어. 경건한 척하지 마.'
		},
		lastLine: {
			en: '…Then the next.',
			ko: '…그럼 다음.'
		},
		nature:
			'Dry, amused, used to rooms that listen. Older than her husband and not sorry. Park clan, True Bone. She has been a consort to three crowns and married the unlisted brother when the palace was done with her. Loves the child that finally came without making a speech about it.',
		voice:
			'Dry, amused, a little cruel when a man gets pious. Short sentences. Korean: 반말 to Biryun; court 하오체 when she wants a room to remember she has been in it longer than they have.',
		arc: 'Park clan. One year younger than Sadaham; she laughed when the Cloud King’s cup came back. He died two winters later. Consort to the Cloud King after that, then to Jinji, then to Jinpyung once he was a man — never while he was a boy. Married Biryun after the palace was finished with her. Years of an empty hall. In 594 a son; in 595 she offers the sutra name Yongsu and learns it is already on a clerk.',
		events: [
			{ year: 562, label: 'Laughs when the Cloud King’s cup comes back. Asks the boy his name.' },
			{ year: 564, label: 'Sadaham dies. She keeps the laugh.' },
			{ year: 576, label: 'Jinheung dies; she is already in the next king’s rooms.' },
			{ year: 578, label: 'The Council offers her to Jinji as queen; he says she is not his type. She sits with Biryun at the side well.' },
			{ year: 579, label: 'Jinji deposed. She waits until Baekjung is a man.' },
			{ year: 594, label: 'A son, at last.' },
			{ year: 595, label: 'Offers the name Yongsu. Learns it is taken.' }
		],
		family: [
			{ id: 'sukwon', role: 'Husband' },
			{ id: 'bidam', role: 'Son' }
		],
		aliases: ['Mishil', '미실', '美室', 'Lady Mishil']
	},
	{
		id: 'gotaso',
		avatar: '/ch_gotaso.png',
		name: 'Gotaso',
		korean: '김고타소',
		hanja: '金古陀炤',
		kingdom: 'silla',
		gender: 'f',
		born: 627,
		bornInvented: true,
		died: 642,
		bornApprox: true,
		spoiler: true,
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Fourteen, and asks everyone the same question until they answer it. Her father would burn kingdoms to bring her home.',
		ideology: 'Frontier optimist',
		ideologyNote: 'A border fort is only four days by cart; no doctrine survives Daeya.',
		quote: "Forever is a promise you keep in one season.",
		voice:
			'Bold, impatient, fourteen, the younger sister. Short demands (“Faster. Father. Faster.”), the same question until it is answered. Korean: 해요체 to her elders and to Pumsuk, never coy.',
		arc: 'At twelve she is taken from the lantern market, and Chunchu goes quiet. At fourteen she is married on paper to hold a wall: her own door, her own maid, her own key. She makes her guard a gold butterfly for a badge and names four horses. Daeya ends it. Kangrim asks his question on the boards; she answers both. At the Western Flower Field Hallakgungi offers her the basket — she takes 서천꽃밭 so that when her father finally comes, she will already know every flower that puts a body back together.',
		binyeo: 'Gilt butterfly binyeo — pink bead in the wings, amber at the bud-tip; a girl’s first grown-up pin, packed for a border fort.',
		binyeoImage: '/bn_gotaso.png',
		stages: [
			{
				id: 'gardener',
				lookOnly: true,
				title: 'The Gardener',
				titleKo: '꽃감관',
				label: 'As Gardener',
				avatar: '/ch_gotaso_gardener.png'
			}
		],
		events: [
			{ year: 641, label: 'Hammers a gold butterfly as her guard’s badge; married on paper for Daeya’s sake; moves there with her maid.' },
			{ year: 642, label: 'Dies when Daeya falls.' },
			{
				year: 642,
				label:
					'At the Western Flower Field, Hallakgungi offers her the basket. She takes 서천꽃밭 — and tells him to say faster when Father comes.'
			}
		],
		career: [
			{
				title: 'The Gardener',
				korean: '꽃감관',
				org: 'four_divisions',
				from: 642,
				note: '서천꽃밭 — took the rows from Hallakgungi'
			}
		],
		aliases: ['Princess Gotaso', 'Gotaso'],
		family: [
			{ id: 'chunchu', role: 'Father' },
			{ id: 'munhee', role: 'Mother' },
			{ id: 'pumsuk', role: 'Husband' },
			{ id: 'munmu', role: 'Brother' }
		]
	},
	{
		id: 'pumsuk',
		gender: 'm',
		avatar: '/ch_pumsuk.png',
		name: 'Kim Pumsuk',
		korean: '김품석',
		hanja: '金品釋',
		title: 'Guardian of Daeya Fortress',
		kingdom: 'silla',
		boneRank: 'True Bone (진골)',
		born: 621,
		died: 642,
		bornApprox: true,
		clan: 'clan-gyeongju-kim',
		tagline: 'A Surabol noble boy — still startled by a woman who isn’t.',
		ideology: 'Aristocratic Hwarang',
		ideologyNote: 'True Bone honour culture — the yard before any doctrine.',
		quote: "A fortress falls from the inside first.",
		voice:
			'Shy, earnest, overwhelmed: broken sentences, apologies, and his body saying what he can’t (“My hand won’t move.”). Korean: formal 합쇼체 and 하오체, even when he comes undone.',
		arc: 'Capital-bred, True Bone, given a fortress for his rank. He is Gotaso’s third guard before he is her husband on paper, and he swears to keep her safe. At Daeya he meets Maehwa and discovers how little of the world Surabol prepared him for.',
		blade: 'Ring-pommel parade sword — fox on the gilt pommel, never blooded until the wrong night.',
		swordImage: '/sword_fox.png',
		events: [
			{ year: 641, label: 'Shows the new boy Prince Bupmin round the Hwarang yard: two latrines, one split pine.' },
			{ year: 641, label: 'Married on paper to Gotaso so that Daeya will have him, swearing to protect her with his life; she gives him her gold butterfly for a badge.' },
			{ year: 642, label: 'Loses Daeya after betrayal; kills his wife and himself.' }
		],
		career: [
			{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', from: 633, to: 641 },
			{ title: 'Guardian of Daeya', korean: '대야성주', from: 641 }
		],
		aliases: ['Hwarang Pumsuk', 'Kim Pumsuk', 'Pumsuk']
	},
	{
		id: 'gumil',
		name: 'Gumil',
		korean: '검일',
		hanja: '黔日',
		avatar: '/ch_gumil.png',
		kingdom: 'silla',
		died: 660,
		gender: 'm',
		boneRank: '4-dupum (yellow sleeve)',
		tagline: 'Yellow-sleeve border officer — caste fury that opened Daeya’s gates.',
		quote: "Say “True Bone” and the heavens part. Say yellow robe and they send you west to die.",
		voice:
			'A grumbling border officer: loud complaints about his pay and his country, whining exclamations (“아니~~”). In grief he goes short and broken (“From the start. All of it.”). Korean: rough 반말.',
		arc: 'Posted to Samhan’s most dangerous border because bone rank sends yellow there. Humiliated by purple Pumsuk over his own wife, he betrays Daeya to Baekje — private injury plus caste hate. Muyeol executes him at Sabi eighteen years later.',
		events: [
			{ year: 642, label: 'Burns the Daeya granary and defects to Yunchung with Mochuk.' },
			{ year: 660, label: 'Executed by King Muyeol.' }
		],
		family: [{ id: 'gumilwife', role: 'Wife' }],
		career: [
			{ title: 'Border officer', korean: '변방장교', from: 642, to: 660, note: '4-dupum yellow sleeve' }
		],
		aliases: ['Gumil', 'Geomil', '검일']
	},
	{
		id: 'mochuk',
		name: 'Mochuk',
		korean: '모척',
		kingdom: 'silla',
		died: 660,
		gender: 'm',
		boneRank: '4-dupum (yellow sleeve)',
		tagline: 'Gumil’s fellow yellow-sleeve at Daeya — treason as the only promotion left.',
		quote: "Treason is only treason if you lose.",
		aliases: ['Mochuk']
	},
	{
		id: 'daeto',
		name: 'Deto',
		korean: '대토',
		hanja: '大吐',
		kingdom: 'silla',
		died: 673,
		gender: 'm',
		tagline: 'The official with a steady hand who wrote one letter too many.',
		quote: 'A wise letter leaves a door open.',
		voice:
			'A reasonable-sounding court official: always the moderate in the room, always urging the softer word, the second copy, the open door. Smooth and helpful, never angry. Korean: polished 하십시오체 to the king, easy 하게체 to clerks.',
		arc: 'He watches the Western calendar arrive at Bear Ford and decides early which way the wind blows. In the writing room of 671 he begs Munmu for a softer letter to Xue Rengui, copies the hard one out fair, and that same night writes a short letter of his own to the West. In 673 it is found: he had promised them a door. He is executed and his household enslaved, in the month Kim Yushin is buried.',
		events: [
			{ year: 664, label: 'Studies the Western calendar posted at Bear Ford.' },
			{ year: 671, label: 'Copies out Munmu’s reply to Xue Rengui, and writes one of his own.' },
			{ year: 673, label: 'Executed for plotting to defect to the West.' }
		],
		aliases: ['Daeto']
	},
	{
		id: 'kimpunghun',
		name: 'Kim Punghun',
		korean: '김풍훈',
		hanja: '金風訓',
		kingdom: 'silla',
		gender: 'm',
		tagline: 'The executed noble’s son who piloted the Western fleet onto his own coast.',
		quote: 'I know these waters. My father taught me.',
		arc: 'His father Kim Jinju is put to death with his household for pleading sickness in wartime. Punghun, away in Chang’an, survives as the only one left. In 675 he comes home at the bow of Xue Rengui’s fleet, showing the West the way into the coast his father once defended.',
		events: [
			{ year: 670, label: 'His father Kim Jinju is executed by Munmu.' },
			{ year: 675, label: 'Pilots Xue Rengui’s fleet to Chun Fortress.' }
		],
		aliases: ['Kim Punghun', 'Punghun']
	},
	{
		id: 'daeya_a',
		name: 'Daeya Garrison Man',
		korean: '대야 병사',
		kingdom: 'silla',
		gender: 'm',
		boneRank: '4-dupum (yellow sleeve)',
		tagline: 'Yellow robe, trash posting — the wall under True Bone toys.',
		quote: 'Bone rank is a joke told with our ribs.',
		arc: 'Lowest head ranks posted to Daeya because purple does not post itself to die. Speaks the caste system the capital prefers to leave in dye manuals.',
		aliases: ['Daeya Garrison Man', 'Daeya soldier']
	},
	{
		id: 'daeya_b',
		name: 'Daeya Wall Guard',
		korean: '대야 수비',
		kingdom: 'silla',
		gender: 'm',
		boneRank: '4-dupum (yellow sleeve)',
		tagline: 'Counts graves the Harmony Council never minutes.',
		quote: 'Out here bone rank decides which arrow finds you first.',
		aliases: ['Daeya Wall Guard']
	},
	{
		id: 'inmun',
		avatar: '/ch_inmun.png',
		name: 'Kim Inmun',
		korean: '김인문',
		hanja: '金仁問',
		kingdom: 'silla',
		born: 629,
		died: 694,
		gender: 'm',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Chunchu’s other son — present in the West, mostly absent from the page on purpose.',
		ideology: 'Hostage-diplomat',
		ideologyNote: 'Living hinge to the West; westernization as bilingual daily life in Chang’an.',
		quote: 'Become necessary, or become forgotten.',
		nature: 'Second-son diplomacy with a first-son’s polish: learns rooms by listening, not by claiming them. Desire: to remain useful enough that Chang’an cannot misplace him. Wound: the chronicle that follows Bupmin home and leaves him in the West.',
		voice:
			'Careful, bilingual, rarely the first to speak. Korean: polished 합쇼체 in Chang’an, quiet 반말 at home when he is home.',
		arc: 'Where Chunchu’s story keeps one heir in focus — Bupmin — Inmun is the deliberate offstage: hostage, envoy, and long-serving hinge in the West. He stays in Chang’an on and off for life; the page visits him only when the West must answer. Absent-by-design, not forgotten — the second son who makes the alliance breathe while his brother learns to rule.',
		events: [
			{ year: 632, label: 'A toddler in Munhee’s rooms while Surabol crowns a queen.' },
			{ year: 648, label: 'Left in Chang’an as the living hinge of the Silla–Western alliance.' },
			{ year: 661, label: 'Still west when Bupmin takes the throne.' }
		],
		family: [
			{ id: 'chunchu', role: 'Father' },
			{ id: 'munhee', role: 'Mother' },
			{ id: 'munmu', role: 'Brother' },
			{ id: 'gotaso', role: 'Sister' }
		],
		career: [
			{ title: 'Hostage-envoy', korean: '인질사신', from: 648, note: 'Chang’an hinge of the alliance' }
		],
		aliases: ['Kim Inmun', 'Inmun', '김인문', '仁壽']
	},
	{
		id: 'munwang',
		avatar: '/ch_munwang.png',
		name: 'Kim Munwang',
		korean: '김문왕',
		hanja: '金文王',
		kingdom: 'silla',
		born: 631,
		bornInvented: true,
		bornApprox: true,
		died: 665,
		gender: 'm',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Third son — the first Silla man left standing in the West.',
		quote: 'I was the rehearsal. Inmun is the stay.',
		voice: 'Softer than Bupmin, quicker than Inmun. Korean: careful 합쇼체.',
		arc: 'Munhee’s third son. Goes west with his father in 648 and stays as the first hostage. Comes home, goes back, dies four years after the sickroom, still in his thirties.',
		events: [
			{ year: 648, label: 'Left in Chang’an — the first Silla hostage in the West.' },
			{ year: 661, label: 'Stands in the yard while his father dies.' },
			{ year: 665, label: 'Dies. Buried as a prince.' }
		],
		family: [
			{ id: 'chunchu', role: 'Father' },
			{ id: 'munhee', role: 'Mother' },
			{ id: 'munmu', role: 'Brother' }
		],
		career: [
			{ title: 'Hostage-envoy', korean: '숙위', from: 648, to: 655 },
			{ title: 'Premier', korean: '중시', hanja: '中侍', org: 'royalsecretariat', from: 658, to: 665 }
		],
		aliases: ['Kim Munwang', 'Munwang', '김문왕', '金文汪', '文正']
	},
	{
		id: 'nocha',
		avatar: '/ch_nocha.png',
		name: 'Kim Nocha',
		korean: '김노차',
		hanja: '金老且',
		kingdom: 'silla',
		born: 633,
		bornInvented: true,
		bornApprox: true,
		gender: 'm',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Fourth son — a rank, a campaign, and not much else written down.',
		quote: 'I was there. That is the whole record.',
		voice: 'Short. Korean: plain 하오체.',
		arc: 'Munhee’s fourth. Raised to Haechan in his father’s second year. The page barely keeps him. He still comes to the door.',
		events: [{ year: 655, label: 'Made Haechan. Rides north.' }, { year: 661, label: 'Comes in with the rest of the house.' }],
		family: [
			{ id: 'chunchu', role: 'Father' },
			{ id: 'munhee', role: 'Mother' },
			{ id: 'munmu', role: 'Brother' }
		],
		aliases: ['Kim Nocha', 'Nocha', '김노차', '老旦']
	},
	{
		id: 'intae',
		avatar: '/ch_intae.png',
		name: 'Kim Intae',
		korean: '김인태',
		hanja: '金仁泰',
		kingdom: 'silla',
		born: 635,
		bornInvented: true,
		bornApprox: true,
		gender: 'm',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Fifth son — seven thousand men at Sabi, and no reward from the West.',
		quote: 'I held the city. They counted someone else.',
		voice: 'Blunt, a little sore. Korean: 하오체.',
		arc: 'Fifth son. Holds Sabi in 660 so Tang cannot have it alone. Walks to the West with the merit generals and comes home empty-handed.',
		events: [
			{ year: 660, label: 'Holds Sabi with seven thousand.' },
			{ year: 661, label: 'Comes in from the yard.' },
			{ year: 668, label: 'Rides the Biyeol-do column into Goguryeo.' }
		],
		family: [
			{ id: 'chunchu', role: 'Father' },
			{ id: 'munhee', role: 'Mother' },
			{ id: 'munmu', role: 'Brother' }
		],
		career: [{ title: 'Gakchan', korean: '각찬', hanja: '角飡', from: 655 }],
		aliases: ['Kim Intae', 'Intae', '김인태', '金泰']
	},
	{
		id: 'jigyeong',
		avatar: '/ch_jigyeong.png',
		name: 'Kim Jigyeong',
		korean: '김지경',
		hanja: '金智鏡',
		kingdom: 'silla',
		born: 637,
		bornInvented: true,
		bornApprox: true,
		gender: 'm',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Sixth son — the one who writes the column down.',
		quote: 'Someone has to keep the names in order.',
		voice: 'Quiet, exact. Korean: careful 합쇼체.',
		arc: 'Sixth son. Premier in the year Pyongyang falls. He is the brother who remembers who stood where.',
		events: [
			{ year: 661, label: 'Comes in behind Intae.' },
			{ year: 668, label: 'Named Premier. Rides north with Yushin.' }
		],
		family: [
			{ id: 'chunchu', role: 'Father' },
			{ id: 'munhee', role: 'Mother' },
			{ id: 'munmu', role: 'Brother' }
		],
		career: [{ title: 'Premier', korean: '중시', hanja: '中侍', org: 'royalsecretariat', from: 668 }],
		aliases: ['Kim Jigyeong', 'Jigyeong', '김지경']
	},
	{
		id: 'gaewon',
		avatar: '/ch_gaewon.png',
		name: 'Kim Gaewon',
		korean: '김개원',
		hanja: '金愷元',
		kingdom: 'silla',
		born: 639,
		bornInvented: true,
		bornApprox: true,
		gender: 'm',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Youngest son with Munhee’s name on the slip — the one who outlives the rest.',
		quote: 'I was the last one she counted.',
		voice: 'Young, earnest, still learning the room. Korean: 해요체 to his mother, 합쇼체 to the rest.',
		arc: 'Munhee’s last named son. Still a boy in the sickroom. Later he invests a queen and sits as High Councillor. The inscriptions are still praying for him in 719.',
		events: [
			{ year: 661, label: 'The last Munhee son through the door.' },
			{ year: 683, label: 'Invests Sinmun’s queen.' },
			{ year: 695, label: 'Named High Councillor.' }
		],
		family: [
			{ id: 'chunchu', role: 'Father' },
			{ id: 'munhee', role: 'Mother' },
			{ id: 'munmu', role: 'Brother' }
		],
		career: [{ title: 'High Councillor', korean: '상대등', hanja: '上大等', org: 'harmonycouncil', from: 695 }],
		aliases: ['Kim Gaewon', 'Gaewon', '김개원']
	},
	{
		id: 'gaejimun',
		avatar: '/ch_gaejimun.png',
		name: 'Kim Gaejimun',
		korean: '김개지문',
		hanja: '金皆知文',
		kingdom: 'silla',
		born: 642,
		bornInvented: true,
		bornApprox: true,
		gender: 'm',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'First of the sons the slip does not name.',
		quote: 'I still came.',
		voice: 'Small, unused to rooms like this. Korean: 해요체.',
		arc: 'A concubine’s son. Geupgan. The record keeps the name and almost nothing else. He still stands in the yard.',
		events: [{ year: 661, label: 'Comes in after the named sons.' }],
		family: [
			{ id: 'chunchu', role: 'Father' },
			{ id: 'bohee', role: 'Mother' },
			{ id: 'munmu', role: 'Brother' }
		],
		aliases: ['Kim Gaejimun', 'Gaejimun', '김개지문']
	},
	{
		id: 'geodeuk',
		avatar: '/ch_geodeuk.png',
		name: 'Kim Geodeuk',
		korean: '김거득',
		hanja: '金車得',
		kingdom: 'silla',
		born: 644,
		bornInvented: true,
		bornApprox: true,
		gender: 'm',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'The son who walks the country when no one is looking.',
		quote: 'I count the work, not the room.',
		voice: 'Watchful. Korean: quiet 해요체.',
		arc: 'A concubine’s son. Later the record sends him through the villages in secret — corvée, taxes, which officials were clean. Tonight he is seventeen and in the doorway.',
		events: [{ year: 661, label: 'Comes in with the unnamed.' }],
		family: [
			{ id: 'chunchu', role: 'Father' },
			{ id: 'bohee', role: 'Mother' },
			{ id: 'munmu', role: 'Brother' }
		],
		aliases: ['Kim Geodeuk', 'Geodeuk', '김거득', '金車得']
	},
	{
		id: 'madeuk',
		avatar: '/ch_madeuk.png',
		name: 'Kim Madeuk',
		korean: '김마득',
		hanja: '金馬得',
		kingdom: 'silla',
		born: 646,
		bornInvented: true,
		bornApprox: true,
		gender: 'm',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'The last one through the door.',
		quote: 'I held the latch.',
		voice: 'A boy’s 해요체. Almost no extra words.',
		arc: 'Youngest. Agan. Fifteen in the sickroom. The record stops at the rank.',
		events: [{ year: 661, label: 'Last through the door. Holds the latch.' }],
		family: [
			{ id: 'chunchu', role: 'Father' },
			{ id: 'bohee', role: 'Mother' },
			{ id: 'munmu', role: 'Brother' }
		],
		aliases: ['Kim Madeuk', 'Madeuk', '김마득']
	},
	{
		id: 'yoseok',
		avatar: '/ch_yoseok.png',
		name: 'Princess Yoseok',
		korean: '요석공주',
		hanja: '瑤石公主',
		kingdom: 'silla',
		born: 638,
		bornInvented: true,
		bornApprox: true,
		gender: 'f',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'The widow in the stone palace. She came anyway.',
		quote: 'I already learned how a room ends.',
		voice: 'Even, a little dry. Korean: 해요체, never coy.',
		arc: 'A daughter of the other sister. Widowed at Jocheon. The Samguk Yusa puts Wonhyo in her palace — the axe-song, the broken vows, Seol Chong — and tonight she is still only a daughter in the yard; the monk arrives later, when the war needs a different kind of son.',
		binyeo: 'Gold pebble-and-leaf pin — one pale stone in the coil; a widow’s quiet ornament.',
		events: [
			{ year: 655, label: 'Her husband dies at Jocheon.' },
			{ year: 661, label: 'Comes in from Yoseok Palace.' },
			{ year: 661, label: 'The later tale: Wonhyo’s song; Seol Chong conceived at Yoseok Palace.' }
		],
		family: [
			{ id: 'chunchu', role: 'Father' },
			{ id: 'bohee', role: 'Mother' },
			{ id: 'munmu', role: 'Brother' },
			{ id: 'wonhyo', role: 'Lover' },
			{ id: 'seolchong', role: 'Son' }
		],
		aliases: ['Princess Yoseok', 'Yoseok', '요석공주', '瑤石']
	},
	{
		id: 'wonhyo',
		gender: 'm',
		avatar: '/ch_wonhyo_hwarang.png',
		stages: [{ id: 'monk', label: 'After the skull', avatar: '/ch_wonhyo.png' }],
		name: 'Wonhyo',
		korean: '원효',
		hanja: '元曉',
		title: 'Monk · Layman of Small Lineage',
		kingdom: 'silla',
		born: 617,
		died: 686,
		tagline: 'One Mind in the marketplace — the monk who quit China for a skull of rainwater.',
		ideology: 'Ilsim',
		ideologyNote:
			'One Mind. The books say Ilsim (일심). The road says Hanmaum (한마음), and that is the native name. True suchness and birth-and-death are two gates of the same mind. Hwajaeng — harmonize the dispute; do not pick a side that splits the country. Street Buddhism for people who will never fund a pagoda.',
		quote: 'When the mind arises, phenomena arise; when the mind ceases, the cave and the skull are no different.',
		voice:
			'Warm, plain, a little mischievous. As a hwarang he asks the question the room is avoiding, one at a time, and waits. Later he teaches with a joke and a drum before he teaches with a treatise. Korean: 해요체 in the yard, easy 하오체 in the market, soft 합쇼체 at court, 반말 to Uisang.',
		nature:
			'Messianic without a foreign name: leaves the elite monastery for taverns and war widows, sings the Muaega with a gourd, breaks his vows at Yoseok Palace and fathers Seol Chong, then calls himself Soseong Geosa. Not a wipe of the old gods — a draft notice. Musok and the temples have shared the peninsula his whole life. Ilsim, which the road calls Hanmaum, is the union: Sansin and Buddha as two gates of one mind, so a clan shaman’s knife can stay on the wall. That is the story Munmu needs after Baekje and Goguryeo fall.',
		arc: 'Born Amnyang. Tries for Tang with Uisang, caught as a spy in Goguryeo, tries again by sea, drinks sweet water in the dark, vomits at a skull at dawn, and turns home. Writes through the unification wars. Decodes a Tang cipher for Yushin. Lectures the Benevolent Kings for Munmu. Walks the old Baekje roads with a drum so conquered subjects can hear One Mind without learning Surabol’s bone ranks.',
		events: [
			{ year: 632, label: 'Asks questions on the search for Gotaso.' },
			{ year: 636, label: 'Asks questions at Jade Gate Valley.' },
			{ year: 650, label: 'Overland to Tang with Uisang; held as a Silla spy in Goguryeo, then escapes.' },
			{ year: 661, label: 'Skull-water awakening; abandons the Tang voyage; returns to teach Ilsim.' },
			{ year: 661, label: 'Yoseok Palace — the axe song; Seol Chong.' },
			{ year: 668, label: 'Reads Tang’s calf-and-phoenix cipher for Yushin on the Goguryeo campaign.' },
			{ year: 670, label: 'Munmu summons him to Hwangnyongsa on the Benevolent Kings; Muaega on the roads. Hanmaum takes the huts in — mountain spirit and Buddha as one mind.' }
		],
		family: [
			{ id: 'uisang', role: 'The one who kept going' },
			{ id: 'yoseok', role: 'Lover' },
			{ id: 'seolchong', role: 'Son' }
		],
		career: [
			{ title: 'Monk', korean: '승', hanja: '僧', from: 632, to: 661 },
			{ title: 'Soseong Geosa', korean: '소성거사', hanja: '小性居士', from: 661 }
		],
		aliases: [
			'Wonhyo',
			'원효',
			'元曉',
			'Soseong Geosa',
			'소성거사',
			'Layman of Small Lineage'
		]
	},
	{
		id: 'seolchong',
		gender: 'm',
		name: 'Seol Chong',
		korean: '설총',
		hanja: '薛聰',
		title: 'Scholar — systematizer of Idu',
		kingdom: 'silla',
		born: 655,
		bornInvented: true,
		bornApprox: true,
		tagline: 'Wonhyo’s son — the Confucian who wrote Korean in Chinese clothes.',
		quote: 'Father sang. I write the song down so clerks can keep it.',
		voice: 'Dry, precise, a little embarrassed by the drum. Korean: 하오체.',
		arc: 'Son of Wonhyo and Princess Yoseok. Grows into one of Silla’s great Confucian scholars and the man who systematizes Idu — Korean through Chinese characters — so the One Mind his father sang can be filed.',
		events: [
			{ year: 661, label: 'Born of the Yoseok Palace night.' },
			{ label: 'Systematizes Idu; keeps his father’s street in the ledgers.' }
		],
		family: [
			{ id: 'wonhyo', role: 'Father' },
			{ id: 'yoseok', role: 'Mother' },
			{ id: 'chunchu', role: 'Grandfather' }
		],
		aliases: ['Seol Chong', 'Seolchong', '설총', '薛聰']
	},
	{
		id: 'kimjiso',
		avatar: '/ch_kimjiso.png',
		name: 'Lady Jiso',
		korean: '지소부인',
		hanja: '智炤夫人',
		kingdom: 'silla',
		born: 640,
		bornInvented: true,
		bornApprox: true,
		gender: 'f',
		clan: 'clan-gyeongju-kim',
		clans: ['clan-geumgwan-kim'],
		clanBy: { 'clan-geumgwan-kim': 'marriage' },
		boneRank: 'True Bone (진골)',
		tagline: 'Munhee’s youngest daughter — married to the marshal, still coming home.',
		quote: 'I can stand a door. I was taught by this one.',
		voice: 'Steady, a little formal already. Korean: 해요체 to her father, 반말 to Bupmin.',
		arc: 'Third daughter. Married to Yushin in 655, when he was sixty and she was fifteen. She keeps his house and still comes back to this one. Years later she will shut a son out of it.',
		binyeo: 'Dark plum-jade pin — small, plain, a married girl’s second ornament.',
		events: [
			{ year: 655, label: 'Marries Kim Yushin.' },
			{ year: 661, label: 'Comes home for the sickroom.' }
		],
		family: [
			{ id: 'chunchu', role: 'Father' },
			{ id: 'munhee', role: 'Mother' },
			{ id: 'yushin', role: 'Husband' },
			{ id: 'munmu', role: 'Brother' },
			{ id: 'wonsul', role: 'Son' }
		],
		aliases: ['Lady Jiso', 'Jiso', '지소부인', '智炤', '智照', 'Kim Jiso']
	},
	{
		id: 'alchun',
		gender: 'm',
		avatar: '/ch_alchun.png',
		name: 'Alchun',
		korean: '알천',
		hanja: '閼川',
		title: 'Councillor (대등) of Silla',
		kingdom: 'silla',
		boneRank: 'True Bone (진골)',
		born: 596,
		bornInvented: true,
		bornApprox: true,
		clan: 'clan-surabol-choi',
		tagline: '“Why is it always the most ignorant in a country who shout loudest that it is the greatest…”',
		ideology: 'Liberal reformer',
		ideologyNote: 'Open to women on thrones and stolen Tuesdays; modernization without Bidam’s purity test.',
		quote: 'Judge what is best for the divine nation.',
		firstLine: {
			en: 'I have taken a tiger.',
			ko: '나는 호랑이를 잡아 본 사람이오.'
		},
		lastLine: {
			en: 'The age of Kim Chunchu begins.',
			ko: '김춘추의 시대가 시작된다.'
		},
		nature: 'Descended from Sobuldori of the Surabol Choi — Dolsan Goheo-chon, Saryang-bu — though he cites the founder only when pressed, and never in a speech. Stuck between Bidam and Yushin since the Hwarang yard — same line, same impossible orbit around Dukman. At Okmun-gok he and Bidam still fight as one; by Radiance he answers both with hard counsel and still raises neither blade nor banner — and neutrality costs him a generation of standing.',
		voice:
			'The yard brother: blunt, folksy and a little rough (“Oi.”, 임마), with plain practical counsel and teasing drawls among friends. Korean: Gyeongsang-flavoured 반말 to his classmates, plain 하오체 in council.',
		arc: 'Choi of Sobuldori’s line, but off a younger son: good bone, wrong branch, so he earns his Council mat the hard way. Hwarang with Bidam and Yushin; tiger-catcher of the Council; victor with Bidam at Jade Gate Valley (옥문곡, 636) against King Mu’s spies. In 647 he is summoned to both camps before noon: he tells Yushin not to be blinded by the princess they all loved as boys, tells Bidam that arms against the crown are highest treason — then raises neither blade nor banner for ten days. After Bidam falls, the minutes file him under Neither. Later he laughs the last holdout down so Chunchu can take the throne rather than wear a crown built on that silence.',
		events: [
			{ year: 610, label: 'Class 51’s first morning — rice cake, the gap in the line, the Gaya boy at the end.' },
			{ year: 611, label: 'Nam hunt: catches the tiger bare-handed. Bidam’s plan, Yushin in the path.' },
			{ year: 616, label: 'Pungak: packed the food; the star; still eating when the song ends. The yard will call them 삼화랑.' },
			{ year: 632, label: 'Last sleeve in the 6:0 that names Queen Sunduk — not High Councillor; Euljé chairs.' },
			{ year: 636, label: 'With Bidam, destroys Baekje spies at Jade Gate Valley (옥문곡).' },
			{
				year: 647,
				label: 'Counsels both camps at Radiance; loses standing for neutrality. Named High Councillor (상대등) after Bidam, because nobody else wanted the chair.'
			},
			{ year: 651, label: 'Raises the first sleeve for the Royal Secretariat, and keeps the chair it empties.' },
			{ year: 654, label: 'Laughs down the last holdout; the age of Kim Chunchu begins.' }
		],

		sobriquets: [
			'the tiger-catcher',
			'호랑이도 잡는 알천',
			'호랑이도 잡는'
		],
		career: [
			{ title: 'Hwarang disciple', korean: '낭도', hanja: '郎徒', org: 'hwarang', from: 610, to: 613 },
			{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', from: 613, to: 632 },
			{ title: 'Councillor', korean: '대등', hanja: '大等', org: 'harmonycouncil', from: 632, to: 647 },
			{ title: 'High Councillor', korean: '상대등', hanja: '上大等', org: 'harmonycouncil', from: 647, to: 654 }
		],
		stages: [
			{
				id: 'hwarang',
				until: 632,
				label: 'As Hwarang',
				avatar: '/ch_alchun_hwarang.png'
			},
			{
				id: 'councillor',
				from: 632,
				until: 647,
				label: 'As councillor',
				avatar: '/ch_alchun.png'
			},
			{
				id: 'elder',
				from: 647,
				title: 'High Councillor (상대등) of Silla',
				titleKo: '상대등',
				label: 'As High Councillor',
				avatar: '/ch_alchun_council.png'
			}
		],
		aliases: [
			'High Councillor Alchun',
			'Councillor Alchun',
			'Alchun-gong',
			'Alchun-rang',
			'Alchun',
			'알천공',
			'알천랑',
			'the tiger-catcher',
			'tiger-catcher',
			'호랑이도 잡는 알천',
			'호랑이도 잡는'
		]
	},
	{
		id: 'yungcheon',
		gender: 'm',
		name: 'Yungcheon',
		korean: '융천',
		hanja: '融天',
		title: 'Monk of the northern pass',
		kingdom: 'silla',
		boneRank: 'Head Rank',
		tagline: '“If a star is sitting on the roofs, you sing it off.”',
		quote: 'If a star is sitting on the roofs, you sing it off.',
		firstLine: {
			en: 'Go home. The mountain will keep.',
			ko: '돌아가게. 산은 안 달아날세.'
		},
		lastLine: {
			en: 'There. That’s all it wanted.',
			ko: '자. 별이 원하던 건 그게 다일세.'
		},
		nature: 'A monk who writes songs the way other men write orders. Not a court poet. A pass-keeper. When Class 51 turns back from Pungak because a star has sat down on the capital, he sings it off the roofs, and the raiders on the east shore turn around in the same hour. The yard will remember the three. The song keeps his name.',
		voice:
			'Old-monk kindness, slightly amused, never in a hurry. Speaks in 하게체 to hwarang boys as if they were already tired. Korean: 하게체, short verses when he sings, no sermon.',
		events: [{ year: 616, label: 'Sings the comet off the capital while three hwarang wait on the Pungak road.' }],
		aliases: ['Yungcheon', '융천', '融天', 'Yungcheonsa', '융천사']
	},

	// ————————————————————————— supporting cast (researched) —————————————————————————
	{
		id: 'ongunhae',
		gender: 'm',
		avatar: '/ch_on_gunhae.png',
		name: 'On Gunhae',
		korean: '온군해',
		hanja: '溫君解',
		title: 'Vice admiral and attendant of Kim Chunchu — posthumous Deachan',
		kingdom: 'silla',
		died: 649,
		boneRank: 'True Bone (진골)',
		tagline: 'He sat in the high cap so the small boat could leave.',
		quote: 'Then I will wear it.',
		firstLine: {
			en: 'My lord. The small boat.',
			ko: '공께서는 작은 배로.'
		},
		lastLine: {
			en: 'Then I will wear it.',
			ko: '그래서 제가 씁니다.'
		},
		nature: 'A retainer who does not require a second instruction. Speaks in objects — cap, coat, the smaller boat — and stops there. The annal keeps almost nothing else.',
		arc: 'He follows Kim Chunchu into the West and, on the Yellow Sea road home, puts on the high cap and great coat so Goguryeo’s patrol will take the wrong man. They kill him. Chunchu reaches Silla in a small boat. Queen Jinduk posthumously names him Deachan. One of Silla’s Three Loyalists (신라 삼충신) with Park Jesang and Gildal — the three who stayed so someone else could go.',
		events: [
			{ year: 648, label: 'Attends Chunchu’s the West embassy.' },
			{ year: 649, label: 'Dies as Chunchu’s decoy on a Goguryeo patrol ship; named Deachan posthumously.' }
		],
		career: [
			{ title: 'Attendant', korean: '수행', hanja: '隨行', note: 'the West embassy', from: 648, to: 649 },
			{ title: 'Deachan (posthumous)', korean: '대아찬', hanja: '大阿飡', from: 649 }
		],
		aliases: [
			'On Gunhae',
			'Gunhae',
			'온군해',
			'溫君解',
			'Ongunhae'
		]
	},
	{
		id: 'ladyye',
		avatar: '/ch_lady_ye.png',
		name: 'Lady Ye',
		korean: '예씨부인',
		kingdom: 'buyeo',
		gender: 'f',
		tagline: 'Jumong’s first wife, who raised his heir alone in Buyeo.',
		quote: "A broken sword can still raise a king.",
		binyeo: 'Plain horn binyeo — Buyeo winter-cut; she raised a king on half a sword and less gold.',
		nature: 'Quiet on purpose. Stays when staying is the harder job. Talks in objects: a half-sword, a lamp, a door left open.',
		voice:
			'Quiet, plain and practical; she talks in objects (a lamp, a door left open, a half-sword) and stops there. Korean: 반말 to her son.',
		family: [
			{ id: 'jumong', role: 'Husband' },
			{ id: 'yuri', role: 'Son' }
		],
		aliases: ['Lady Ye']
	},
	{
		id: 'yuri',
		gender: 'm',
		avatar: '/ch_yuri.png',
		name: 'King Yuri',
		korean: '유리왕',
		hanja: '琉璃王',
		godTier: 'demigod',
		epithet: 'The Successor',
		kingdom: 'goguryeo',
		clan: 'clan-go',
		died: 18,
		tagline: 'Demigod-touched heir — found the broken sword, took his father’s throne.',
		quote: "What a father hides, a son digs up.",
		nature:
			'Buyeo yard first: tired of pointing at weather. Short, a little sour, then a click. He does not make speeches about destiny; he puts iron on iron and waits to see if the hall laughs.',
		events: [{ year: -19, label: 'Succeeds Jumong; Onjo and Biryu go south.' }],
		family: [{ id: 'daemusin', role: 'Son' }],
		career: [
			{ title: 'King of Goryeo', korean: '왕', hanja: '王', org: 'nation-goguryeo', from: -19, to: 18 }
		],
		stages: [
			{
				id: 'prince',
				until: -19,
				name: 'Yuri',
				korean: '유리',
				title: 'A boy from Buyeo',
				label: 'Before the throne'
			}
		],
		aliases: ['King Yuri']
	},
	{
		id: 'gumilwife',
		avatar: '/ch_gumil_wife.png',
		name: 'Maehwa',
		korean: '매화',
		kingdom: 'silla',
		gender: 'f',
		tagline: 'A commoner woman at a border feast — and the spark that burns down three kingdoms.',
		quote: "A half is still more than mine would ever be.",
		voice:
			'Frank, low-voiced, amused. She says what she noticed (“They all smell the same”) and what she wants, in short sentences that end in a dare, and she never learned to look down. She is a master of the tease: she makes a man wait, makes him watch, and always knows what her body is doing to the room; a peach in her mouth means she has already decided. Korean: tired 반말 to her husband, teasing 해요체 to officers that slips into 반말 when she means it.',
		arc: 'The histories leave her unnamed — no rank worth recording, which is precisely the point. In this chronicle she is Maehwa (매화): Gumil’s wife, the poorest woman in Daeya. At the banquet for the new Guardian she pours his wine; on the wall that night he gives her the gold butterfly his wife made him and takes her up to his room. Her husband burns the granary and opens the river gate in return. Everything that follows — Gotaso’s death, Chunchu’s revenge, the West alliance, the fall of Baekje and Goryeo — runs back through a woman the system did not consider a person.',
		binyeo: 'Wood-sprig binyeo — gnarled branch, leaf and gold bud; cheap timber, clever seduction without court gold.',
		binyeoImage: '/bn_gumil_wife.png',
		events: [{ year: 642, label: 'Meets Pumsuk at his banquet; leaves Daeya with his gold butterfly before the siege.' }],
		family: [{ id: 'gumil', role: 'Husband' }],
		aliases: ['Maehwa', '매화', 'Yehwa', '예화', 'Gumil’s wife', 'Geomil’s wife', 'Gumil’s Wife']
	},
	{
		id: 'queensatek',
		avatar: '/ch_satek_queen.png',
		name: 'Queen Satek',
		korean: '사택왕후',
		kingdom: 'baekje',
		gender: 'f',
		died: 642,
		diedInvented: true,
		clan: 'clan-satek',
		clans: ['clan-buyeo'],
		clanBy: { 'clan-buyeo': 'marriage' },
		title: 'Queen consort — Gyogi’s mother',
		tagline: 'Gyogi’s mother — the true Baekje sleeve that kept Euija waiting until thirty.',
		quote: "Mourning can still be a faction.",
		voice:
			'Cold silk. Short sentences that end the room. She does not raise her voice; the houses lean in. Korean: royal 하오체 that sounds like a sealed gate; 반말 only to Gyogi.',
		arc: 'King Mu’s Baekje queen of the Satek house, mother of Prince Gyogi — not of Euija. While she lived, the eight houses preferred her son’s blood over the Silla princess’s. She stalls the crown-prince seal, counts berths with Elder Satek, and keeps a hunting accident in reserve. The Nihon Shoki times the island exile of Gyogi and Kimi to the season after the king’s mother dies; in this chronicle that death is hers, and Euija uses the mourning — and a condolence list written years early — to clear the rival sleeve.',
		binyeo: 'Black-pearl binyeo — wharf-wealth worn at the throne’s ear; the sleeve in miniature.',
		events: [
			{ year: 610, label: 'Bears Prince Gyogi — the Satek candidate.' },
			{ year: 642, label: 'Dies; Euija exiles Gyogi, Kimi, and forty Satek men in the mourning.' }
		],
		family: [
			{ id: 'kingmu', role: 'Spouse' },
			{ id: 'gyogi', role: 'Son' },
			{ id: 'euija', role: 'Stepson' }
		],
		career: [
			{ title: 'Queen consort', korean: '왕후', hanja: '王后', org: 'nation-baekje', to: 642 }
		],
		aliases: ['Queen Satek', '사택왕후', 'Gyogi’s mother']
	},
	{
		id: 'eldersatek',
		avatar: '/ch_satek_elder.png',
		name: 'Elder Satek',
		korean: '사택적덕',
		hanja: '沙宅積德',
		title: 'Senior Minister (좌평) — the house elder',
		kingdom: 'baekje',
		gender: 'm',
		clan: 'clan-satek',
		tagline: 'The Satek house-head — berths, four generations, and a veto that sounds like weather.',
		quote: 'Blood cools. A winter anchorage does not.',
		nature: 'Not a cardboard clan elder: a patient accountant of berths who smiles like ceremony and vetoes like weather. Treats Elder Yunbi as weather too — inevitable, inconvenient, useful. Personal name Satek Jukduk — never “Jukduk.”',
		voice:
			'The smiling accountant of berths: short practical sentences about tides and anchorages, vetoes delivered like weather reports. Korean: plain 하오체 or 반말 by rank. Baekje’s sideways talk at its driest and warmest: he never says no, he asks about the salt, the tide, someone’s mother.',
		arc: '“Elder Satek” in the street mouth; Satek Jukduk in the minutes. He is the house-head who sits across from Elder Yunbi at the monastery truce — four generations of harbour arithmetic, not the Prime Minister’s chair. That chair belongs to his kinsman Minister Satek (Jijuk). He surprises his own side with a levy veto, counts Yunbi footsteps behind monastery screens, and discovers too late that a king who sits forty-one sons in clan chairs does not need a house elder anymore.',
		events: [
			{ year: 632, label: 'House-head of Satek; Queen Satek keeps Gyogi’s claim warm from this sleeve.' },
			{ year: 642, label: 'Queen Satek dies; Gyogi and Kimi are exiled — the sleeve loses its prince.' },
			{ year: 655, label: 'Night truce with Elder Yunbi while Minister Satek holds the seal.' },
			{ year: 655, label: 'Euija finishes mourning furious; the house is already ash.' }
		],
		career: [
			{ title: 'Senior Minister', korean: '좌평', hanja: '佐平', org: 'ministersassembly', from: 632, to: 660 }
		],
		aliases: [
			'Elder Satek',
			'Satek Jukduk',
			'Jukduk',
			'Lord Satek',
			'사택적덕',
			'사택 원로'
		]
	},
	{
		id: 'ministersatek',
		avatar: '/ch_satek_minister.png',
		name: 'Minister Satek',
		korean: '사택지적',
		hanja: '沙宅智積',
		title: 'Prime Minister (상좌평) — the political Satek',
		kingdom: 'baekje',
		gender: 'm',
		clan: 'clan-satek',
		tagline: 'Elder Satek’s kinsman — sleeve, seal, and the Assembly’s borrowed stamp.',
		quote: 'Things without a price get removed.',
		nature: 'Practical cruelty dressed as housekeeping. Speaks in short sentences so nobody can quote him beautifully later. Personal name Satek Jijuk.',
		voice:
			'Short, practical and cold: procedure as menace, so that nobody can quote him beautifully later. Korean: 하게체 to juniors, correct 합쇼체 to the king. Baekje’s sideways talk with the warmth taken out: a polite question where a no should be, concern worded as a threat.',
		arc: 'While Elder Satek plays memory and majority at the monastery table, Minister Satek (Jijuk) holds the Prime Minister’s chair and the borrowed royal seal. He stamps ship passes, prices exile berths, names Gyebek “the one with no house,” and — while Euija is sealed in mourning — reads the Assembly’s exile order that ships Gyebek to Tamla. After the coup he is furniture Euija no longer needs — a Satek who mistook the seal for a spine.',
		events: [
			{ year: 632, label: 'Prime Minister (상좌평) for the Satek house.' },
			{ year: 655, label: 'Reads the sealed exile order over Gyebek while Euija mourns.' },
			{ year: 655, label: 'Swept from the Assembly when Euija seats his sons.' }
		],
		career: [
			{ title: 'Prime Minister', korean: '상좌평', hanja: '上佐平', org: 'ministersassembly', from: 632, to: 655 }
		],
		aliases: [
			'Minister Satek',
			'Satek Jijuk',
			'Jijuk',
			'Prime Minister Satek',
			'사택지적',
			'사택 재상'
		]
	},
	{
		id: 'sateksondung',
		name: 'Satek Sondung',
		korean: '사택손등',
		hanja: '沙宅孫登',
		kingdom: 'baekje',
		gender: 'm',
		clan: 'clan-satek',
		tagline: 'The wall-climbing cousin — street volume for a house that pretends it only votes.',
		quote: 'Tonight we go over their wall. Tomorrow they call it politics.',
		nature: 'Young enough to enjoy lantern-festival scores; old enough to know Elder Satek will deny him in the Assembly and thank him in the counting-room.',
		arc: 'Third named Satek of the Euija years: not the sleeve (Minister Satek), not the house-head (Elder Satek), but the cousin who turns carts and climbs walls so the house can look shocked at Deer Rock. Lady Yunbi knows his footsteps by the roof-tiles. After 655 he has nowhere to climb that is not already occupied by a prince.',
		events: [
			{ year: 632, label: 'Street feud with Yunbi boys at the west bridge.' },
			{ year: 655, label: 'Watches Chunbok take the chair his elders lost.' }
		],
		career: [
			{ title: 'Junior Minister', korean: '달솔', hanja: '達率', org: 'ministersassembly', from: 632, to: 655 }
		],
		aliases: ['Satek Sondeung', 'Sondeung', '사택손등']
	},
	{
		id: 'elderyunbi',
		avatar: '/ch_yunbi_elder.png',
		name: 'Elder Yunbi',
		korean: '연비문진',
		hanja: '燕比文進',
		title: 'Senior Minister — coast road and salt quiet',
		kingdom: 'baekje',
		gender: 'm',
		clan: 'clan-yunbi',
		tagline: 'Four hundred years in — still called a guest; still holding the arm, not the sleeve.',
		quote: 'We do not hold the sleeve. We hold the arm.',
		nature: 'Dry, northern-proud, allergic to Satek theatre. Counts nephews the way other men count berths.',
		voice:
			'Northern-proud and dry: insults by way of sleeves, arms and roads, in short sentences with the sting at the end. Korean: 하오체 to rivals, 하게체 to juniors. Baekje’s sideways talk, aimed: the compliment that is a bill.',
		arc: 'The political Yunbi of the Euija era — “Elder Yunbi” when Satek needs an insult, Munjin when the Assembly needs a majority. Holds the coast road from Sabi to the salt; answers Elder Satek’s sleeve-talk with arm-talk; buries nephews after lantern festivals and still sits down for a night truce when forty-one royal sons threaten every chair.',
		events: [
			{ year: 632, label: 'Four-generation feud with Satek already in full voice.' },
			{ year: 655, label: 'Truces with Elder Satek to remove Gyebek — too late to save the chairs.' }
		],
		career: [
			{ title: 'Senior Minister', korean: '좌평', hanja: '佐平', org: 'ministersassembly', from: 632, to: 660 }
		],
		aliases: [
			'Yunbi Munjin',
			'Munjin',
			'Elder Yunbi',
			'Lord Yunbi',
			'Yunbi',
			'the Yunbi',
			'연비문진',
			'연비 원로'
		]
	},
	{
		id: 'yunbihana',
		avatar: '/ch_yunbi_lady.png',
		name: 'Lady Yunbi',
		korean: '연비한아',
		hanja: '燕比翰娥',
		kingdom: 'baekje',
		gender: 'f',
		clan: 'clan-yunbi',
		tagline: 'House-proud, sharp-tongued — the feud’s best memory and worst manners.',
		quote: 'Your sleeve is wet. Ours is salt. Guess which lasts.',
		nature: 'Not Eight-Clans cardboard: invents insults the way Satek invents majorities. Loves her house louder than she loves peace; respects competence even in a Satek if it arrives without poetry. Personal name Yunbi Hana.',
		arc: 'Fictional daughter-niece of Elder Yunbi’s hall — featured opposite Elder Satek’s cousins in the Euija-era street and wharf wars. Keeps score of overturned carts, stolen clerks, and which Satek boy climbed which wall. When Euija seats his sons, she is the first Yunbi voice to say the feud was never the real enemy — and the last to stop glaring at Sondung across a emptied Assembly aisle.',
		binyeo: 'Coast-iron binyeo — salt-dark metal, no court pearl.',
		events: [
			{ year: 632, label: 'Trades barbs with Satek Sondung over a west-bridge cart.' },
			{ year: 655, label: 'Watches the chairs empty; keeps the feud’s ledger anyway.' }
		],
		career: [
			{ title: 'Junior Minister', korean: '달솔', hanja: '達率', org: 'ministersassembly', from: 632, to: 655 }
		],
		aliases: ['Lady Yunbi', 'Yunbi Hana', 'Hana', '연비한아']
	},
	{
		id: 'ladysatek',
		avatar: '/ch_satek_lady.png',
		name: 'Lady Satek',
		korean: '사택한아',
		hanja: '沙宅翰娥',
		kingdom: 'baekje',
		gender: 'f',
		clan: 'clan-satek',
		tagline: 'Harbour pride in a red sleeve — the feud’s sharpest niece.',
		quote: 'Our berth. Your apology. In that order.',
		nature: 'Younger-house Satek: not the queen-consort sleeve, not the Prime Minister’s seal — the niece who keeps score on the wharf. Sharp tongue, faster memory.',
		arc: 'Fictional counterpart to Lady Yunbi on the Satek side — featured in the Euija-era street wars opposite Yunbi Hana. Turns over carts with Sondung, trades insults across the west bridge, and still shows up when Elder Satek needs a face the Assembly cannot pretend is furniture.',
		binyeo: 'Wharf-iron binyeo — berth-nail metal, no court pearl.',
		events: [
			{ year: 632, label: 'Feud with Lady Yunbi over a west-bridge cart.' },
			{ year: 655, label: 'Watches the chairs empty; keeps the house ledger anyway.' }
		],
		career: [
			{ title: 'Junior Minister', korean: '달솔', hanja: '達率', org: 'ministersassembly', from: 632, to: 655 }
		],
		aliases: ['Lady Satek', 'Satek Hana', '사택한아', '沙宅翰娥']
	},
	{
		id: 'ministeryunbi',
		avatar: '/ch_yunbi_minister.png',
		name: 'Minister Yunbi',
		korean: '연비지적',
		hanja: '燕比智積',
		title: 'Prime Minister (상좌평) — the political Yunbi',
		kingdom: 'baekje',
		gender: 'm',
		clan: 'clan-yunbi',
		tagline: 'Coast-road Prime Minister — salt arithmetic against Satek theatre.',
		quote: 'The sleeve is wet. The ledger is not.',
		nature: 'Elder Yunbi’s kinsman who holds the Prime Minister’s chair when the coast house wins a majority — dry, northern-proud, allergic to harbour poetry.',
		arc: 'While Elder Yunbi counts nephews and truces at monastery tables, Minister Yunbi (Jijuk of the Yunbi line) holds 상좌평 when the Assembly tilts north. He stamps salt passes, prices berths, and treats Minister Satek’s seal like weather — inevitable, inconvenient, negotiable until Euija seats forty-one sons and both Premiers become furniture.',
		events: [
			{ year: 632, label: 'Prime Minister (상좌평) when the Yunbi house holds the aisle.' },
			{ year: 655, label: 'Swept when Euija seats his sons in every chair.' }
		],
		career: [
			{ title: 'Prime Minister', korean: '상좌평', hanja: '上佐平', org: 'ministersassembly', from: 632, to: 655 }
		],
		aliases: ['Minister Yunbi', 'Yunbi Jijuk', '연비지적', '燕比智積']
	},
	{
		id: 'ungo',
		avatar: '/ch_eungo.png',
		name: 'Queen Ungo',
		korean: '은고왕후',
		hanja: '恩古',
		kingdom: 'baekje',
		gender: 'f',
		clan: 'Royal consort faction (not Eight-Clan)',
		tagline: 'Euija’s wife, Hyo’s mother — consort rooms against the Satek sleeve.',
		quote: 'A crown prince is not an eldest son. He is a choice.',
		nature: 'Quiet where Queen Satek was faction; political where a court maid is only warmth. Not Jinmo or Yunbi furniture — a royal-consort faction that moves without an Eight-Clan crest. Loves Hyo without apologising for the love looking like policy.',
		voice:
			'Low, unhurried and dry. She says less than she knows, answers the question she prefers or hands you a task instead, and ends a bargain with one word (“Done.”). She teases the king like a wife and the court like a creditor, and never raises her voice. Korean: crisp 하오체 at court and from behind the screen, 해요체 sliding into 반말 with Euija in private, 반말 to Hyo.',
		arc: 'Mother of Prince Hyo — third of Euija’s five important sons. Whispers what Euija already fears: Yung has grown too used to Satek tutors, Satek berths, Satek inevitability. When Euija swaps the crown-prince mark from Yung to Hyo, Ungo does not cheer in public — she only stops looking afraid of the sleeve.',
		binyeo: 'Pale jade court pin — soft light, hard decision.',
		events: [
			{ year: 655, label: 'Hyo named crown prince; Yung’s faction tastes the cut.' },
			{ label: 'Runs the palace by the shaman’s days — baskets, gates, audiences.' }
		],
		family: [
			{ id: 'euija', role: 'Spouse' },
			{ id: 'hyo', role: 'Son' }
		],
		career: [
			{ title: 'Queen consort', korean: '왕후', hanja: '王后', org: 'nation-baekje' }
		],
		aliases: ['Queen Eungo', 'Eungo', 'Queen Ungo', 'Ungo', 'Ungyo', 'Queen Ungyo', '은고', '은고왕후', '웅고', '웅고왕후', '恩古']
	},
	{
		id: 'hyo',
		name: 'Prince Hyo',
		korean: '부여효',
		hanja: '扶餘孝',
		kingdom: 'baekje',
		born: 617,
		bornInvented: true,
		bornApprox: true,
		gender: 'm',
		avatar: '/ch_hyo.png',
		clan: 'clan-buyeo',
		tagline: 'Third of the five — crown prince via Ungo’s rooms, not an Eight-Clan sleeve.',
		quote: 'I did not take the mark. Father moved it.',
		nature: 'Younger-son carefulness with a sudden target on his back. Mother’s faction is royal-consort, not Satek or Jinmo — which is exactly why Euija moves the mark to him. Wants to be worthy without sounding like he asked.',
		voice:
			'Careful and earnest, always half a beat behind the room and hurrying to catch up. He states the obvious plan first (“We send men. Today.”), gets cut off, and asks one question too many — usually of his mother, usually the one nobody else dares. Repeats himself when he is afraid, then apologizes for repeating. Korean: formal 하오체 on the Rock, younger 해요체 with Ungo.',
		arc: 'Third among Euija’s five important princes (of fifty-odd). Second-tier in the swarm until Ungo’s counsel and Euija’s Satek-fear promote him over Yung. Gains a title and a lifelong rival in one afternoon. The rivalry with Yung outlives the coup, the wine, and Sabi — and ends with brothers on opposite banks of the White River.',
		events: [
			{ year: 655, label: 'Named crown prince in Yung’s place.' },
			{ year: 660, label: 'Sabi falls; the mark becomes a memory.' }
		],
		family: [
			{ id: 'euija', role: 'Father' },
			{ id: 'ungo', role: 'Mother' },
			{ id: 'yung', role: 'Brother' },
			{ id: 'tae', role: 'Brother' },
			{ id: 'yun', role: 'Brother' },
			{ id: 'pung', role: 'Brother' }
		],
		career: [
			{ title: 'Prince of Baekje', korean: '왕자', org: 'nation-baekje', from: 632, to: 655 },
			{ title: 'Crown Prince', korean: '태자', hanja: '太子', org: 'nation-baekje', from: 655 }
		],
		aliases: ['Prince Hyo', 'Buyeo Hyo', 'Hyo', '부여효']
	},
	{
		id: 'sosuno',
		avatar: '/ch_sosuno.png',
		gender: 'f',
		name: 'Sosuno',
		korean: '소서노',
		hanja: '召西奴',
		kingdom: 'baekje',
		clan: 'clan-yeon',
		clans: ['clan-go'],
		clanBy: { 'clan-go': 'marriage' },
		tagline: 'Founded one kingdom with her husband, then walked south and founded another with her sons.',
		ideology: 'Partner-founder',
		ideologyNote: 'Co-architect at the root; power shared before it becomes a title.',
		quote: "Don’t— don’t be nice. I’ll get stupid.",
		nature:
			'Tabal’s eldest, a young widow whose arranged match ended mid-winter — the unused peg, the dry second bowl; the chin-up is the lid. Girl-boss on the packed earth — hunt muster, spear-count, then the exile on her ledger as a worker she did not ask for. The first look cracks the stern face; she hates that something in her goes stupid. Hypersexual and repressed: she kicks other daughters off her well, then goes upstairs and Little Sosuno names the cover. Book-pervert in the loft — legs open on timber, fingers, shame in the same breath. She talks to herself down there and has named that voice Little Sosuno. After she is mean in the yard she goes upstairs, ogles Jumong’s working back (meat, not a pedigree), and comes down a different woman when her father calls. Tsundere hide — 그런 거 아니거든, 바보 같애, big idiot — until her mouth slips (those other bitches) and he grins. She denies past the blush. He kisses her without asking; she shoves, then covers. He turns for the pine. Only then: first morning, first look, don’t make me twice. He makes her say the rest — hate-fuck, don’t be nice — before he comes back. Grain room: reluctant virgin, jealous that he has done this, wet because of it. Unlocked she is a size queen and a jealous mate-guard. As first queen the split hardens — public: harsh stern girlboss who forbids concubines and second halls; behind the screen door: horny pervert bookworm who still talks to Little Sosuno and demands he cum only for her. Twenty winters later the yard is still calm chin-up; the grain room is still shy-back, then shame. Jumong being kind after she hears herself makes her melt into a bigger idiot.',
		voice:
			'Sharp, bossy, too much, then covering. Two-word orders (“Count the dirt.”), denials at full volume (“It’s not like that!!”), swearing when she is jealous, and a soft line she takes back before it can land (“Now come here before I take it back.”). Korean: rough 반말 to Jumong and the yard.',
		arc: 'She is already running the Jolbon yard when the wet exile walks in. The hunt goes quiet; she hides the wreck. Tabal puts him on her count as a worker; she uses the ledger to chase other daughters off, works him stern, then the loft names what the ditch was covering. Well, stash, bow, confession — grain room — they sleep in the granary and wake to Tabal’s tests. Tribes, Goryeo, a crown that does not soften the dual: queen in the yard, dirty little bookworm behind the door, no concubines ever. As queen she walks the pine-yard rail when Jumong annexes Song Yang’s 소나무 나라 to get Oi, Mari, and Hyupbo back. When Yuri takes the succession she says goodbye at the well, takes one last screaming night, and walks south with that glow to found Baekje.',
		binyeo: 'Patina-gold binyeo — openwork phoenix in a dark ring; Tabal wealth worn warm, not bright.',
		binyeoImage: '/bn_sosuno.png',
		events: [
			{ year: -37, label: 'Helps Jumong found Goryeo at Jolbon.' },
			{ year: -18, label: 'Leads her sons south; Baekje is founded.' }
		],
		stages: [
			{
				id: 'widow',
				lookOnly: true,
				title: 'Widow of Jolbon',
				label: 'At the grain porch'
			},
			{
				id: 'queen',
				lookOnly: true,
				name: 'Queen Sosuno',
				title: 'First Queen of Goryeo',
				titleKo: '왕비',
				label: 'As queen',
				avatar: '/ch_sosuno_queen.png'
			}
		],
		family: [
			{ id: 'utae', role: 'First husband' },
			{ id: 'jumong', role: 'Husband' },
			{ id: 'biryu', role: 'Son' },
			{ id: 'onjo', role: 'Son' }
		],
		aliases: ['Sosuno', 'Queen Sosuno', '소서노왕비']
	},
	{
		id: 'yuhwa',
		avatar: '/ch_yuhwa.png',
		name: 'Lady Yuhwa',
		korean: '유화부인',
		hanja: '柳花夫人',
		entity: 'god',
		godTier: 'III',
		gender: 'f',
		kingdom: 'goguryeo',
		title: 'River nymph · Habek’s youngest daughter',
		realm: { en: 'Moon', ko: '달' },
		tagline: 'Habek’s daughter, cast out for the sun; after death she keeps the night.',
		quote: 'Still… across from you is fine.',
		firstLine: { en: 'Sister. Above us.', ko: '언니. 위에.' },
		lastLine: {
			en: 'Build a world of your own…. my son…!',
			ko: '너만의 세상을 만들어라.... 아들아...!'
		},
		nature:
			'Youngest river-daughter: stays when the others dive. Flirty, brave, unfinished. With sisters: 언니/동생 반말, shared water, no personality interviews. With Haemosu: teasing, hungry, half-dare — hedges, then dares. With her father: hesitating, quiet defiance that still uses 해요체. Never caption-speak.',
		voice:
			'The youngest river-daughter: flirty, brave, unfinished. She hedges in 해요체 and then dares (“Ask with your mouth…”); with her sisters, quick 반말 fragments.',
		arc: 'Class III: Habek’s daughter, not a realm’s sovereign. Exile from the Amnok court for Haemosu; the egg that becomes Jumong is what the river and the sun refuse to unmake. She dies in Buyeo after he has gone. The reapers do not come — Haemosu does. She does not go down. She goes up, and the living world keeps a moon: the office that answers the sun without riding beside him.',
		binyeo: 'Pearl-wave binyeo — mother-of-pearl shaft, blue crest and orb, gold cloud at the tail; cool, never quite dry.',
		binyeoImage: '/bn_yuhwa.png',
		events: [
			{ label: 'Seen by Haemosu in the Ubal shallows; Habek casts her out.' },
			{ label: 'Bears the egg that hatches Jumong.' },
			{ label: 'Dies; Haemosu takes her soul; she becomes goddess of the moon.' }
		],
		aliases: ['Lady Yuhwa', 'Yuhwa', '유화', '유화부인', 'river nymph'],
		family: [
			{ id: 'habek', role: 'Father' },
			{ id: 'hwahye', role: 'Sister' },
			{ id: 'wihye', role: 'Sister' },
			{ id: 'haemosu', role: 'Consort' },
			{ id: 'jumong', role: 'Son' }
		]
	},
	{
		id: 'hwahye',
		avatar: '/ch_hwahye.png',
		name: 'Hwonhwa',
		korean: '훤화',
		hanja: '萱花',
		entity: 'god',
		godTier: 'IV',
		gender: 'f',
		kingdom: 'goguryeo',
		title: 'River-daughter · eldest',
		tagline: 'Habek’s first daughter — dives first, leaves the sun to the youngest.',
		quote: 'Look up if you must. We are leaving.',
		nature:
			'Eldest: leaves first. Practical, curt, protective. Short orders — “야. 들어가.” — not poetry, not a lecture on heaven’s schedule. She chooses the current and expects them to follow; she does not explain why the youngest stays.',
		voice:
			'The eldest river-daughter: curt, practical, protective. Short orders (“야. 들어가.”), no poetry and no lecture on heaven’s schedule, and she expects her sisters to follow. Korean: 반말 to her sisters.',
		arc: 'Class III: eldest of Habek’s three. In the Ubal shallows she sees the chariot stop and chooses the current over heaven. The chronicle keeps her name so the youngest is not bathing alone.',
		events: [{ label: 'Bathes with her sisters in the Ubal; dives when the sun stops.' }],
		family: [
			{ id: 'habek', role: 'Father' },
			{ id: 'wihye', role: 'Sister' },
			{ id: 'yuhwa', role: 'Sister' }
		],
		aliases: ['Hwonhwa', '훤화', 'Hwahye', '화혜']
	},
	{
		id: 'wihye',
		avatar: '/ch_wihye.png',
		name: 'Wihwa',
		korean: '위화',
		hanja: '葦花',
		entity: 'god',
		godTier: 'IV',
		gender: 'f',
		kingdom: 'goguryeo',
		title: 'River-daughter · second',
		tagline: 'The middle sister — laughs, then follows Hwonhwa under.',
		quote: 'If he is watching, he is already too late.',
		nature:
			'Middle: laughs, then follows Hwonhwa under. Mean-funny 반말. Teases Yuhwa mid-sentence and does not finish. Never interviews her (“she always stays”) — she just goes.',
		voice:
			'The middle river-daughter: laughs, teases, then follows. Mean-funny half-lines she never finishes. Korean: 반말 to her sisters.',
		arc: 'Class III: second of Habek’s three. She teases Yuhwa for staying upright in the shallows, then dives. The sun was never her appointment.',
		events: [{ label: 'Bathes with her sisters in the Ubal; dives after Hwonhwa.' }],
		family: [
			{ id: 'habek', role: 'Father' },
			{ id: 'hwahye', role: 'Sister' },
			{ id: 'yuhwa', role: 'Sister' }
		],
		aliases: ['Wihwa', '위화', 'Wihye', '위혜']
	},
	{
		id: 'haeburu',
		gender: 'm',
		name: 'Hae Buru',
		korean: '해부루',
		hanja: '解夫婁',
		kingdom: 'buyeo',
		title: 'King of Buyeo · Haemosu’s other son',
		tagline: 'Prayed at the mountain streams for an heir, and found a golden child under a weeping rock.',
		arc: 'RECORD (Samguk Sagi 13, Samguk Yusa 1): the king of Buyeo who moves his court east to Gaseopwon, prays for a son, and on the road finds a child shaped like a golden frog under a rock that weeps; he calls him Geumwa and names him heir. INVENTION: the chronicle makes him a son of Haemosu, the sun’s other son beside Jumong, so that Buyeo’s kings and Goguryeo’s share one father. Placeholder entry: no portrait or dress yet.',
		family: [
			{ id: 'haemosu', role: 'Father' },
			{ id: 'geumwa', role: 'Son' },
			{ id: 'utae', role: 'Grandson' }
		],
		aliases: ['Haeburu', 'Hae Buru', '해부루', '解夫婁', 'Haebuyeo', '해부여']
	},
	{
		id: 'utae',
		gender: 'm',
		name: 'Utae',
		korean: '우태',
		hanja: '優台',
		kingdom: 'baekje',
		title: 'Sosuno’s first husband',
		tagline: 'Sosuno’s first husband and Biryu’s father: Hae Buru’s grandson, by parents no record names.',
		arc: 'RECORD (Samguk Sagi 23, Baekje): Biryu’s father is Utae, a grandson of King Haeburu of North Buyeo; his mother is Sosuno, Yeon Tabal’s daughter of Jolbon. He dies young, and Sosuno later marries Jumong. INVENTION: his own parents, and everything of his life. Placeholder entry: no portrait or dress yet.',
		family: [
			{ id: 'haeburu', role: 'Grandfather' },
			{ id: 'sosuno', role: 'First wife' },
			{ id: 'biryu', role: 'Son' }
		],
		aliases: ['Utae', '우태', '優台']
	},
	{
		id: 'geumwa',
		gender: 'm',
		avatar: '/ch_geumwa.png',
		name: 'King Gumwa',
		korean: '금와왕',
		hanja: '金蛙王',
		kingdom: 'buyeo',
		tagline: 'Took in the exiled Yuhwa, and raised the boy who would outgrow his kingdom.',
		quote: "Shelter what heaven abandons.",
		nature:
			'Warm laconic host-king. Short lines that still sound spoken — dry humor, no court lecture. Offers a room before he offers a category. Korean: gentle 하게체.',
		family: [
			{ id: 'haeburu', role: 'Father' },
			{ id: 'daeso', role: 'Son' },
			{ id: 'galsa', role: 'Son' },
			{ id: 'jumong', role: 'Foster son' }
		],
		career: [{ title: 'King of Buyeo', korean: '왕', hanja: '王', org: 'nation-buyeo' }],
		aliases: ['King Geumwa', 'Geumwa']
	},
	{
		id: 'daeso',
		gender: 'm',
		avatar: '/ch_daeso.png',
		name: 'Deso',
		korean: '대소',
		hanja: '帶素',
		kingdom: 'buyeo',
		died: 22,
		tagline: 'Gumwa’s son, who could not bear being outshot by a foundling.',
		quote: "Never be outshot by a foundling.",
		nature: 'Heir-voice, short. Used to call the foundling 막내 and fix his grip; now the house is a contest he is losing. Counts the yard like it already belongs to him. Does not clap.',
		family: [
			{ id: 'geumwa', role: 'Father' },
			{ id: 'galsa', role: 'Brother' },
			{ id: 'jumong', role: 'Stepbrother' }
		],
		aliases: ['Daeso']
	},
	{
		id: 'galsa',
		gender: 'm',
		avatar: '/ch_galsa.png',
		name: 'Galsa',
		korean: '갈사',
		hanja: '曷斯',
		kingdom: 'buyeo',
		tagline: 'Gumwa’s younger son — the smile that shrinks when Jumong hits the mark.',
		quote: 'If the arrow lands, pretend you meant to applaud.',
		nature: 'Second son: the delayed clap. Wants all three at the same table and will not pick a knife, so he looks at the dirt, then takes a smaller roof east and puts his own name on it.',
		arc: 'Raised in Buyeo’s hall with Deso while the egg-born boy outgrows every contest. When Jumong slips away into the night, Galsa is among the nets — not the loudest voice, but one of the smiles that got smaller each year the foundling shot true.',
		family: [
			{ id: 'geumwa', role: 'Father' },
			{ id: 'daeso', role: 'Brother' },
			{ id: 'jumong', role: 'Stepbrother' }
		],
		aliases: ['Galsa', '갈사', '曷斯']
	},
	{
		id: 'oi',
		gender: 'm',
		name: 'Oi',
		korean: '오이',
		hanja: '烏伊',
		kingdom: 'goguryeo',
		tagline: 'Took the ridge, not the shells — ended up in the Pine Kingdom until Jumong took the roof.',
		quote: 'South before they count us.',
		nature: 'Short. Already packing. Talks over Mari. Does not wait for the pretty version.',
		arc: 'Flees Buyeo with Jumong, then splits in the pines and takes the ridge while Jumong takes the river alone. The ridge does not deliver him to Tabal’s hall. He, Mari, and Hyupbo fetch up under Song Yang’s pine roof — 소나무 나라 — until King Jumong and Queen Sosuno annex that timber to get them back.',
		aliases: ['Oi', '오이', '烏伊']
	},
	{
		id: 'mari',
		gender: 'm',
		name: 'Mari',
		korean: '마리',
		hanja: '摩離',
		kingdom: 'goguryeo',
		tagline: 'Counted the quiet gate, then the ridge — held in the Pine Kingdom until the shaft.',
		quote: 'If the gate’s quiet, that’s worse.',
		nature: 'Questions, then follows. Slightly sour. The one who says the knife was real.',
		arc: 'Splits from Jumong in the pines before the turtle crossing. The east path lands him in Song Yang’s 소나무 나라, not Tabal’s yard. After the five tribes vote him king, Jumong learns they did not vanish and takes the pine roof — a royal act — to bring Mari, Oi, and Hyupbo home.',
		aliases: ['Mari', '마리', '摩離']
	},
	{
		id: 'hyupbo',
		gender: 'm',
		name: 'Hyupbo',
		korean: '협보',
		hanja: '陜父',
		kingdom: 'goguryeo',
		tagline: 'Last out with the spare string — pine-kingdom guest until Jumong won the yard.',
		quote: 'I brought the spare string.',
		nature: 'Quiet until it is time. Carries extra. Finishes other people’s sentences with a nod.',
		arc: 'Hands Jumong the spare string at the split and says see you in Jolbon. The other path puts him under Song Yang instead — he does not walk into Tabal’s hall with the exile. When King Jumong wins the pine yard, he gives the string back.',
		aliases: ['Hyupbo', 'Hyeopbo', '협보', '陜父']
	},
	{
		id: 'songyang',
		gender: 'm',
		avatar: '/ch_songyang.png',
		name: 'Song Yang',
		korean: '송양',
		hanja: '松讓',
		kingdom: 'other',
		title: 'King of the Pine Kingdom',
		tagline: 'King of 소나무 나라 — yielded the pine roof so Jumong could take his three friends back.',
		quote: 'This pine country had a name before you hatched.',
		nature:
			'Older chieftain voice. Counts seniority, not miracles. Talks like a man who has held a yard longer than the guest has been alive. When he loses, he yields in full sentences, not poetry.',
		arc: 'Song Yang rules the Pine Kingdom — 소나무 나라, hanja 松國 in the ledgers — a Jolbon-adjacent pine roof. Oi, Mari, and Hyupbo take the ridge after the split and fetch up under his timber as guests who do not leave. After Jumong is first king and Sosuno first queen, they contest him as a royal act: annex the pine roof in order to get the three friends back. One bow, one yard, not an army. Song Yang yields the country and the three; the chronicle keeps his name so the founding is not only Tabal’s vote.',
		events: [{ year: -37, label: 'Loses the pine-yard shaft to Jumong; 소나무 나라 yields, and the three friends return.' }],
		family: [],
		voice:
			'Older chieftain voice. Counts seniority, not miracles. Full sentences when he yields. Korean: 하오체 to a guest king, 반말 to his own yard.',
		aliases: ['Song Yang', '송양', '松讓']
	},
	{
		id: 'daemusin',
		gender: 'm',
		avatar: '/ch_daemusin.png',
		name: 'King Daemusin',
		korean: '대무신왕',
		hanja: '大武神王',
		title: 'Third king of Goryeo',
		epithet: 'The Warrior',
		kingdom: 'goguryeo',
		clan: 'clan-go',
		died: 44,
		tagline: 'Yuri’s son — took Nakrang with a letter his boy wrote.',
		quote: 'A drum that screams is still a drum. Cut the skin.',
		nature: 'Proud, fast, a little too sure the east will fold if he stares at it. Talks like a hunt. Loves the son he cannot quite protect.',
		voice:
			'Hunt-king: short boasts, orders that sound like weather. Softens half a tone for Hodong and hates that. Korean: royal 하게체, 반말 to his boy.',
		arc: 'Third king after Jumong and Yuri. He wants the east-sea pantry and the commandery that still drums. He sends Hodong hunting in the Wet Fields. The boy comes back with a princess and a plan. Nakrang falls. The boy falls after it. Daemusin keeps the roofs and loses the one person he had meant them for.',
		events: [
			{ year: 18, label: 'Takes the crown after Yuri.' },
			{ year: 32, label: 'Nakrang falls. Hodong dies that winter.' }
		],
		career: [{ title: 'King of Goryeo', korean: '왕', hanja: '王', org: 'nation-goguryeo', from: 18, to: 44 }],
		family: [
			{ id: 'yuri', role: 'Father' },
			{ id: 'queenwon', role: 'Spouse' },
			{ id: 'hodong', role: 'Son' }
		],
		aliases: ['Daemusin', 'King Daemusin', '대무신왕', '大武神王', 'Muhyul', '무휼']
	},
	{
		id: 'hodong',
		gender: 'm',
		avatar: '/ch_hodong.png',
		name: 'Hodong',
		korean: '호동',
		hanja: '好童',
		title: 'Prince of Goryeo',
		kingdom: 'goguryeo',
		clan: 'clan-go',
		died: 32,
		tagline: 'Wrote one letter. It opened a country and closed his life.',
		quote: 'I marry you when the drum is gone.',
		nature:
			'Easy until he isn’t — Jumong’s grin under blue lamellar and a red sash. Falls in love like a hunt. Makes love a condition. Will not clear his name if clearing it shames his mother.',
		voice:
			'Young, easy, a little too pleased with himself, then suddenly quiet and wrecked. Flirts in short clauses; grief comes in fragments and repeats. Korean: 반말 to the Princess (slips to soft 해요체 when scared), 해요체 in Choi Ri’s hall, 반말 to his father.',
		arc: 'Daemusin’s son by a secondary hall. After gaemamusa fail a secret approach to Nakrang’s self-sounding drum, he meets the Princess in the Wet Fields. He will marry her only when the drum is destroyed. She goes home wrecked. Daemusin turns love into a plan. The drum dies. She dies. That winter Queen Won slanders him. He falls on his sword rather than put his mother on the floor.',
		events: [
			{ year: 32, label: 'Secret approach fails to Jamyeonggo. Meets the Princess.' },
			{ year: 32, label: 'Nakrang falls. He dies rather than shame his mother.' }
		],
		family: [
			{ id: 'daemusin', role: 'Father' },
			{ id: 'nakrangso', role: 'Wife' }
		],
		aliases: ['Hodong', 'Prince Hodong', '호동', '好童', '호동왕자']
	},
	{
		id: 'choiri',
		gender: 'm',
		avatar: '/ch_choi_ri.png',
		name: 'Choi Ri',
		korean: '최리',
		hanja: '崔理',
		title: 'King of Nakrang',
		kingdom: 'other',
		tagline: 'Kept a drum that screamed when enemies came. His daughter stopped it.',
		quote: 'The drum did not sound. So I know who did.',
		nature:
			'A small king with one good trick. Loves his girl more than the trick, and kills her anyway — then shakes.',
		voice:
			'Father-king, tired, then terrible, then broken. Formal until the knife; 반말 and unfinished sentences after. Korean: 하오체, breaking to 반말 at his daughter.',
		arc: 'King of Nakrang — a native house that rose when Koreans threw off the Chinese Lelang commandery; the Choi clan keeps the roof now. The self-sounding drum (자명고) is the whole defence against Goguryeo’s gaemamusa. When his daughter cuts it for Hodong, he understands. He kills her, weeps, and the silence lets Goguryeo in.',
		events: [{ year: 32, label: 'Kills the Princess; Nakrang falls to Daemusin.' }],
		family: [{ id: 'nakrangso', role: 'Daughter' }],
		objectImage: '/pl_magic_drum.png',
		object: 'Jamyeonggo — the self-sounding drum that screams when enemies come.',
		aliases: ['Choi Ri', '최리', '崔理', 'King of Nakrang']
	},
	{
		id: 'queenwon',
		gender: 'f',
		avatar: '/ch_queen_won.png',
		name: 'Queen Won',
		korean: '원왕후',
		title: 'Queen of Goryeo',
		kingdom: 'goguryeo',
		clan: 'clan-go',
		tagline: 'First hall. The story that puts Hodong on the floor.',
		quote: 'That boy came to my door. That is not all you should ask.',
		nature: 'Primary queen. Soft voice, hard rooms. Hates the second hall enough to invent a visit.',
		voice:
			'Court-soft and cutting. Short sentences that land like verdicts. Korean: 하오체 to the king, never softens for the boy.',
		arc: 'Daemusin’s queen of the first hall. The winter after Nakrang she says Hodong came to her door and that the secondary hall put him up to it. He will not answer. He falls on his sword rather than put his mother on the floor.',
		events: [{ year: 32, label: 'Slanders Hodong. He dies rather than answer.' }],
		family: [
			{ id: 'daemusin', role: 'Spouse' },
			{ id: 'hodong', role: 'Stepson' }
		],
		career: [{ title: 'Queen of Goryeo', korean: '왕후', hanja: '王后', org: 'nation-goguryeo', from: 18, to: 32 }],
		aliases: ['Queen Won', '원왕후', 'Won', '원비', 'the queen']
	},
	{
		id: 'nakrangso',
		gender: 'f',
		avatar: '/ch_nakrangso.png',
		name: 'The Princess',
		korean: '낙랑공주',
		title: 'Princess of Nakrang',
		kingdom: 'goguryeo',
		tagline: 'Cut the drum that kept her father alive, because a boy asked.',
		quote: 'If I do this, you take me. You said.',
		nature:
			'Forward, then wrecked. Goes home when he makes love a knife. Does the letter anyway. Dies asking her father to put the sword down.',
		voice:
			'해요체 that slips to 반말 once she has decided — soft, unfinished, overlapping when scared. Cries out loud; does not plead twice about the same thing. Calls Hodong by name like a charm. Narration never invents a given name: she is the Princess.',
		arc: 'Unnamed in the annal. After Goguryeo’s secret approach fails to the self-sounding drum, she meets Hodong in the Wet Fields. He will marry her only if the drum dies. She goes home wrecked. Both houses rage. Daemusin writes the lure. She cuts Jamyeonggo. Her father kills her. Goguryeo rides the silence.',
		events: [
			{ year: 32, label: 'Goguryeo’s secret approach fails to Jamyeonggo.' },
			{ year: 32, label: 'Cuts the drum. Dies for it.' }
		],
		family: [
			{ id: 'choiri', role: 'Father' },
			{ id: 'hodong', role: 'Husband' }
		],
		binyeo: 'Gold floral court ornaments and hanging earrings — commandery princess.',
		binyeoImage: '/bn_nakrangso.png',
		aliases: ['The Princess', 'Princess of Nakrang', '낙랑공주', 'the princess of Nakrang', 'Nakso', '낙소']
	},
	{
		id: 'buyeojashin',
		gender: 'm',
		avatar: '/ch_buyeo_jashin.png',
		name: 'Buyeo Jashin',
		korean: '부여자신',
		hanja: '扶餘子申',
		kingdom: 'buyeo',
		tagline: 'Gumwa’s ledger-man — reads omens the way clerks read tax.',
		quote: 'An egg on the record is still a record.',
		nature: 'Autistic-formal clerk in red and seal-gold: exact categories, no small talk, prefers the precise filing. Calm voice. Believes Buyeo survives by filing heaven correctly — smash vs egg is a paperwork problem first.',
		arc: 'Minister of the accounts and the auguries in Gumwa’s Dongbuyeo — the man who tells the king what the egg means before the egg hatches. He counsels patience when Deso wants blood and caution when Gumwa wants pride. When Jumong crosses the river on fish and turtles, Jashin is the one who writes “unfiled” in the margin and lives with it.',
		career: [
			{ title: 'Minister', korean: '대臣', hanja: '大臣', from: -50, to: -20, note: 'Gumwa’s Dongbuyeo court', org: 'nation-buyeo' }
		],
		aliases: ['Buyeo Jashin', 'Jashin', '부여자신', '扶餘子申']
	},
	{
		id: 'yomyo',
		gender: 'm',
		name: 'Yomyo',
		korean: '요묘',
		kingdom: 'goguryeo',
		tagline: 'The general who opened Pyongyang’s gates alongside the monk Shinsung.',
		quote: "Open what others lock.",
		events: [{ year: 668, label: 'Opens the fortress gates to the West.' }],
		aliases: ['Yomyo']
	},
	{
		id: 'herald',
		gender: 'm',
		name: 'The Herald',
		korean: '전령',
		kingdom: 'other',
		tagline: 'Whoever has to carry the news, and say it out loud.',
		quote: "Someone must say it out loud.",
		voice:
			'The court gossip: chatty and breathless, fond of rumours (“they say…”) and of his own asides. Korean: 하게체 and 반말 among colleagues, formal only when he reads aloud.',
		arc: 'Not one person but a role — the rider who reaches Surabol with Daeya’s fall, the man who bursts into Yeon’s quarters, the voice that must tell a king what he does not want to hear.',
		aliases: ['The Herald']
	},
	{
		id: 'jinmoboy',
		gender: 'm',
		name: 'The Jinmo Boy',
		korean: '진모 도령',
		kingdom: 'baekje',
		clan: 'clan-jinmo',
		born: 619,
		bornInvented: true,
		bornApprox: true,
		tagline: 'A clan boy who loses his grandfather’s incense burner in the river and gives a nobody five days.',
		quote: 'Do you know who my father is?',
		voice:
			'A spoiled clan boy: loud, quick to threaten, leans on his father’s seat on the rock, and breaks into stammering fragments when a peasant does what he said could not be done. Korean: rude 반말 to anyone below him.',
		arc: 'Steps back into an eel boy on the White River landing, sends the Jinmo house’s gilt-bronze incense burner into the river, and promises the boy death in five days. Gets the burner back on the fifth morning with mud in its mountains, then meets the same boy on the crown prince’s sand.',
		events: [{ year: 632, label: 'Loses the incense burner in the White River; gives Gyebek five days.' }],
		aliases: ['The Jinmo Boy', 'Jinmo boy', '진모 도령']
	},
	{
		id: 'goguard_a',
		gender: 'm',
		name: 'Gate Guard',
		korean: '문지기',
		kingdom: 'goguryeo',
		tagline: 'One of the two men outside Yeon’s door — comedy until the blood.',
		quote: "Funny until it isn’t — then stand.",
		aliases: ['Gate Guard', 'Goguryeo guard']
	},
	{
		id: 'munheemaid',
		gender: 'f',
		name: 'Munhee’s Maids',
		korean: '문희의 몸종들',
		kingdom: 'silla',
		tagline: 'Four girls with combs and one opinion each, usually about the marshal.',
		voice:
			'A Silla chorus: gossip passed comb to comb, half-lines that finish each other, a squeal when the marshal walks in. Korean: Gyungsang 해요체 to Munhee (-예, -꼬), giggling 반말 among themselves.',
		aliases: ['Munhee’s maids', 'the maids']
	},
	{
		id: 'sillaveteran',
		gender: 'm',
		name: 'Old Soldier',
		korean: '늙은 병사',
		kingdom: 'silla',
		tagline: 'Has marched behind three kings and one very angry father.',
		voice:
			'A grizzled Silla foot soldier who talks down to young Hwarang and enjoys it: slow, dramatic, every pause a lesson. Korean: Gyungsang 반말 (-제, -데이, 마).',
		aliases: ['Old Soldier', 'Silla veteran']
	},
	{
		id: 'goguard_b',
		gender: 'm',
		name: 'Junior Guard',
		korean: '병졸',
		kingdom: 'goguryeo',
		tagline: 'The other man outside the door. Easily surprised.',
		quote: "Be surprised once. Learn forever.",
		aliases: ['Junior Guard']
	},
	{
		id: 'seondohae',
		gender: 'm',
		name: 'Sun Dohae',
		korean: '선도해',
		hanja: '先道解',
		kingdom: 'goguryeo',
		title: 'Favourite of King Bojang',
		tagline: 'Takes the blue cloth, drinks both cups, tells a story about a rabbit.',
		quote: 'Who lives without a liver?',
		arc: 'A Goguryeo courtier close to King Bojang. When Chunchu is held in Pyongyang, three hundred measures of blue cloth reach Sun Dohae in secret, and Sun Dohae visits the cell with wine and the old tale of the turtle and the rabbit. Chunchu takes the hint, writes the king a promise he never means to keep, and goes home.',
		aliases: ['Seon Dohae', 'Seondohae']
	},
	{
		id: 'cheongwan',
		gender: 'f',
		name: 'Chungwan',
		korean: '천관',
		hanja: '天官',
		kingdom: 'silla',
		title: 'Courtesan of Surabol',
		tagline: 'Her lantern was already lifted when the horse brought him back.',
		quote: 'You came?',
		arc: 'The courtesan young Yushin swore to his mother he would never see again. One night he fell asleep drunk in the saddle and his first horse, Hanbyul, carried him to her gate out of habit. He beheaded the horse there and walked home. Tradition says she answered with a song of resentment, and that a temple named for her later stood where her house had been.',
		aliases: ['Cheongwan', 'Chongwan']
	},
	{
		id: 'narim',
		avatar: '/ch_narim.png',
		name: 'Narim',
		korean: '나림',
		hanja: '奈林',
		kingdom: 'silla',
		entity: 'god',
		godTier: 'IV',
		gender: 'f',
		title: 'Goddess of Mt. Narim · Eldest of the three',
		realm: { en: 'Mt. Narim', ko: '나림산' },
		tagline: 'Eldest of the three — house rules, dry counsel, and hunger she usually schedules second.',
		ideology: 'Oracle above faction',
		ideologyNote: 'Counsel and house rules over any -ism; the steam does not vote. Naked, clean-shaven Kims only.',
		quote: 'Counsel first. Hunger second — usually.',
		voice:
			'The eldest sister: dry, commanding, a little tired. She orders her sisters about in two words (“Golhwa. Sit up.”) and gives counsel in plain, exact sentences; when a Kim looks at her kindly she runs out of breath and of sentences. Korean: 해요체 to mortals, 반말 to her sisters.',
		arc: 'Eldest daughter of Samsin and goddess of Mount Narim, the forested hill that guards Surabol. Born after the Sky Princess had already become the midwife, into the seat the Jeseok telling gives a first son. The cavern’s house rules are blunt: naked, clean-shaven, and only men surnamed Kim — 김, the same sound as steam. Seohyun was first; every later Kim is heirloom. Narim is the mature sister: she names the rule, lets Golhwa’s innuendo run hot, steadies Hyullé, and still delivers the Delphi-sharp advice he rode for — then, once, sends the younger two away and tries to keep him with her mouth instead of counsel, until they catch her at it. Territorial: the steam itself answers her first.',
		binyeo: 'Jade branch binyeo — mint coral at the head, forest-green shaft, gold at the tip; eldest wears one pin in the steam.',
		binyeoImage: '/bn_narim.png',
		aliases: ['Narim', '나림', 'Forest Goddess', 'Goddess of Mt. Narim'],
		family: [
			{ id: 'samsin', role: 'Mother' },
			{ id: 'hyulle', role: 'Sister' },
			{ id: 'golhwa', role: 'Sister' }
		]
	},
	{
		id: 'hyulle',
		avatar: '/ch_hyullé.png',
		name: 'Hyullé',
		korean: '혈레',
		hanja: '穴禮',
		kingdom: 'silla',
		entity: 'god',
		godTier: 'IV',
		gender: 'f',
		title: 'Goddess of Mt. Hyullé · The quiet sister',
		realm: { en: 'Mt. Hyullé', ko: '혈레산' },
		tagline: 'Quiet at the water’s edge — and secretly the one who loves him most.',
		ideology: 'Quiet devotee',
		ideologyNote: 'Loyalty without a platform — love as the only politics she admits.',
		quote: 'Love quietly. Stay longest.',
		voice:
			'Water: shy, quiet, apologetic. She says less than she wants and trails off (“…Unnie.”), then says one precise thing that cuts. Korean: soft 해요체 to men, soft 반말 to her sisters.',
		arc: 'Middle daughter of Samsin and goddess of Mount Hyullé, the hill of the hollow, whose springs run cold. Born after the office of birth was already her mother’s. She speaks least. When she does, it is almost apology — market gossip about Yushin’s shoulders included. Of the three she is the shy one, which is why he misses that she watches him longest after the others look away, and why catching Narim with him hurts more than Golhwa’s loud jealousy: steam was supposed to be shared among Kims, not monopolised. The cavern’s cool cyan edge is hers.',
		binyeo: 'Teal wave binyeo — crested head, azure collar, silver shaft; water-cool, easy to miss in the steam.',
		binyeoImage: '/bn_hyulle.png',
		aliases: ['Hyullé', 'Hyulle', 'Hyeolrye', '혈레', '혈례', 'Mountain Goddess', 'Cavern Goddess'],
		family: [
			{ id: 'samsin', role: 'Mother' },
			{ id: 'narim', role: 'Sister' },
			{ id: 'golhwa', role: 'Sister' }
		]
	},
	{
		id: 'golhwa',
		avatar: '/ch_golhwa.png',
		name: 'Golhwa',
		korean: '골화',
		hanja: '骨火',
		kingdom: 'silla',
		entity: 'god',
		godTier: 'IV',
		gender: 'f',
		title: 'Goddess of Mt. Golhwa · Youngest of the three',
		realm: { en: 'Mt. Golhwa', ko: '골화산' },
		tagline: 'Youngest — body talk, bad jokes, heat first, never sorry.',
		ideology: 'Hedonist counsel',
		ideologyNote: 'Desire as diplomacy; mocks every ideology while delivering the warning anyway.',
		quote: 'Quality control. Underwater. Don’t ask for a receipt.',
		voice:
			'Fire: loud, teasing, impatient, shameless. Jokes first, propositions second, and when the hill speaks through her she catches herself (“Sorry. That was the hill. This is me.”). Korean: 반말 to her sisters and to any man she likes.',
		arc: 'Youngest daughter of Samsin and goddess of Mount Golhwa, the fire hill. Born last, after her mother was already Goddess Supreme. Forward to the point of comedy: she inspects chins for the clean-shave rule, inventories Yushin’s waist, mocks “Little Majesty,” drops Aladdin-genie and brand jokes, and once disappears under the water long enough that the steam itself looks compromised. Under the innuendo the counsel is still sharp. She wants him in the lake with them — hates most when Narim eats first — and still wants him alive enough to come back. On the night before Radiance’s tenth day, when his father and grandfather finish naming him, she is the one who looks away holding back tears: Look at him — he’s crying.',
		binyeo: 'Coral-flame binyeo — red stone carved hot, ruby in a gold cap; worn crooked on purpose.',
		binyeoImage: '/bn_golhwa.png',
		aliases: ['Golhwa', '골화', 'Fire Goddess', 'Goddess of Mt. Golhwa'],
		family: [
			{ id: 'samsin', role: 'Mother' },
			{ id: 'narim', role: 'Sister' },
			{ id: 'hyulle', role: 'Sister' }
		]
	},
	{
		id: 'jukjuk',
		gender: 'm',
		name: 'Jukjuk',
		korean: '죽죽',
		hanja: '竹竹',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		avatar: '/ch_jukjuk.png',
		born: 605,
		bornInvented: true,
		bornApprox: true,
		died: 642,
		tagline: 'Named “bamboo” by his father — break, never bend.',
		quote: 'Break. Never bend.',
		voice:
			'Dry, kind, wall metaphors. He gives the hard order once and does not decorate it. Korean: 하오체 to Pumsuk, 반말 to his wife and to Yongsuk.',
		arc: 'Son of Hakyeol of Daeya, who planted a bamboo grove by the door the year he was born and named him after it. True Bone who would not wear it: he took green cloth at Daeya, a wall the lowest ranks usually held, and never told the garrison his house. Held it for years and was patient with its young Commander, who had been in his younger brother’s Hwarang class. When the drums started he sent his mother and the youngest upriver with a joint of bamboo. When Yunchung’s herald swore every life would be spared if the gate opened, Jukjuk told Pumsuk it was bait (“Better to fight like a tiger and die than crouch like a rat and live”); Pumsuk opened it, and the men who walked out were cut down. Jukjuk shut the inner gate with the survivors. Yongsuk begged him to surrender and live; he answered with his name, and both died there. The Queen raised him to geupchan and moved the family to Surabol, where Jukji planted the bamboo. The house stays a secret until the Secretariat.',
		events: [
			{ year: 642, label: 'Sends his mother and the youngest upriver the night the drums start; warns Pumsuk that Yunchung’s oath is bait.' },
			{ year: 642, label: 'Holds the inner gate with Yongsuk after the surrender and dies; the family is moved to Surabol.' }
		],
		aliases: ['Jukjuk'],
		family: [{ id: 'jukji', role: 'Younger brother' }],
	},
	{
		id: 'unsang',
		gender: 'm',
		name: 'Unsang',
		korean: '은상',
		hanja: '殷相',
		title: 'General of Baekje',
		kingdom: 'baekje',
		tagline: 'Took seven forts. Lost them to a rumour.',
		quote: 'Then we keep the seven we have.',
		nature: 'A Baekje field general who can take a hill and cannot sit on a rumour. At Dosal he has seven forts and a dust-cloud that will not stop. He chooses the forts he already holds. Silla takes them back in a morning.',
		voice:
			'Frontier Baekje. Short questions. He does not argue with a count he cannot see. Korean: 하오체 to his scouts, 합쇼체 if a king is in the room.',
		events: [
			{ year: 649, label: 'Takes seven Silla forts including Seokto; withdraws from Dosalseong when Yushin’s false reinforcements arrive; loses the seven the next morning.' }
		],
		career: [{ title: 'General', korean: '장군', hanja: '將軍', from: 649 }],
		aliases: ['Unsang', '은상', '殷相']
	},
	{
		id: 'yunchung',
		gender: 'm',
		avatar: '/ch_yunchung.png',
		name: 'Yunchung',
		korean: '윤충',
		hanja: '允忠',
		kingdom: 'baekje',
		tagline: 'The general Euija trusted with ten thousand men and Daeya.',
		quote: "Plain speech is also a weapon.",
		voice:
			'A frontier general who talks like a berth, not a hall: short boasts, then a hedge when the boast lands wrong. He wants his elder brother to say well done like a person, not like a tide-table. Korean: 하오체 to his hyung, plain 반말 to men under him, 합쇼체 in the king’s hall.',
		arc: 'A frontier general from a house too small to keep a clan tutor, and younger brother of the councillor Sunchung. He tells Euija a king wins his country back with a war abroad, takes Daeya by autumn, and sends the governor’s head and his wife’s to Sabi. The wife was Chunchu’s daughter. The night the king jails Sunchung he is already in the yard, and he will not go in. Eighteen years after Daeya the fishwives of Sabi name the army coming up the river after her father.',
		events: [
			{ year: 642, label: 'Takes Daeya Fortress with 10,000 troops.' },
			{ year: 656, label: 'Stands in the yard the night his brother is jailed; does not go in.' }
		],
		family: [{ id: 'seongchung', role: 'Elder brother' }],
		aliases: ['Yunchung', '윤충', '允忠']
	},
	{
		id: 'gwanchang',
		gender: 'm',
		avatar: '/ch_gwanchang.png',
		name: 'Gwanchang',
		korean: '관창',
		hanja: '官昌',
		title: 'Hwarang of Yellow Mountain',
		kingdom: 'silla',
		boneRank: 'True Bone (진골)',
		born: 645,
		died: 660,
		tagline: 'Sixteen at the Yellow Mountain — released once, and rode back.',
		quote: "Youth is not an excuse. It is a deadline.",
		voice:
			'Young, short, and past arguing: “Yes.” Then the two lines the clerks kept, and nothing else. Korean: 합쇼체 to his father, even when he will not get down.',
		arc: 'Son of general Kim Pumil. Under the padded helm he tied Sadaham’s ice-blue cap, the one the yard had kept on a peg since the First Class. Captured charging the Baekje line alone, Gyebek unstrapped the helm, marvelled at his age, and sent him home. The feathers were what the line saw when he was put back on the horse. He rode straight back. The second time, Gyebek sent back only his head — and the sight of it broke Silla’s hesitation. The cap did not come home. The yard never says it aloud, but Yellow Mountain rhymes with the first class: Bangul rides out first; Gwanchang rides out second and keeps the swear alone.',
		blade: 'Ring-pommel colt sword — a boy’s grip on a man’s edge; drawn twice at the Yellow Mountain.',
		events: [{ year: 660, label: 'Dies at Yellow Mountain; the army charges in his name.' }],
		family: [{ id: 'pumil', role: 'Father' }],
		career: [
			{ title: 'Hwarang disciple', korean: '낭도', hanja: '郎徒', org: 'hwarang', from: 658, to: 660 },
			{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', from: 660, to: 660 }
		],
		aliases: ['Gwanchang-rang', 'Gwanchang', '관창랑', '관창', '官昌', 'Kim Gwanchang']
	},
	{
		id: 'bangul',
		gender: 'm',
		avatar: '/ch_bangul.png',
		name: 'Bangul',
		korean: '반굴',
		hanja: '盤屈',
		title: "Yushin's nephew · Hwarang",
		kingdom: 'silla',
		boneRank: 'True Bone (진골)',
		born: 645,
		died: 660,
		bornApprox: true,
		tagline: 'Yushin’s nephew — first to ride alone into the Baekje line, the way Mugwan went quiet before Sadaham kept the vow.',
		quote: "Ride first. Someone has to.",
		voice:
			'Young, brave, and in a hurry: one formal line to his father, then he does not look back. Korean: 합쇼체 to Humsun, nothing to anyone else.',
		events: [{ year: 660, label: 'Dies at Yellow Mountain before Gwanchang.' }],
		career: [
			{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', to: 660 }
		],
		family: [{ id: 'yushin', role: 'Uncle' }],
		aliases: ['Bangul', 'Banggul', '반굴', '金盤屈', 'Kim Bangul', 'Kim Banggul']
	},
	{
		id: 'wonsul',
		gender: 'm',
		avatar: '/ch_wonsul.png',
		name: 'Wonsul',
		korean: '김원술',
		hanja: '金元述',
		title: "Yushin's son · Hwarang",
		kingdom: 'silla',
		clan: 'clan-geumgwan-kim',
		boneRank: 'True Bone (진골)',
		born: 653,
		bornInvented: true,
		bornApprox: true,
		tagline: 'Came home alive from Stone Gate. In his father’s house, that is the crime.',
		quote: 'Let go, or I’ll cut your hand off.',
		voice:
			'Young, loud, and still quoting the yard: he shouts the chase, then the retreat, then his father’s name. Korean: 반말 to the men under him, 합쇼체 to the king, and he never finds the register that would open his father’s gate.',
		arc: 'Yushin’s son. At Stone Gate he turns the horse the way a son of that house is supposed to turn, and a lieutenant pulls him out of the valley anyway. Seven generals die. He does not. He kneels at the shut gate with his sword on both palms. His father asks the king to kill him. The king will not. Wonsul goes into the hill farms and works another man’s fields under no name, and twice he comes as far as the road under his mother’s lamp and turns back.',
		events: [
			{ year: 672, label: 'Lives through Stone Gate. His father will not see him.' },
			{ year: 673, label: 'After the funeral he asks at the gate for his mother. The lamp is out.' }
		],
		career: [
			{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', from: 668 },
			{ title: 'Lieutenant', korean: '비장', hanja: '裨將', from: 672 }
		],
		family: [
			{ id: 'yushin', role: 'Father' },
			{ id: 'kimjiso', role: 'Mother' }
		],
		aliases: ['Wonsul', 'Kim Wonsul', '원술', '김원술', '金元述']
	},
	{
		id: 'gwisan',
		gender: 'm',
		avatar: '/ch_gwisan.png',
		name: 'Gwisan',
		korean: '귀산',
		hanja: '貴山',
		title: 'Hwarang of the western hills',
		kingdom: 'silla',
		boneRank: 'True Bone (진골)',
		born: 590,
		bornInvented: true,
		bornApprox: true,
		died: 602,
		tagline: 'Asked for a rule a layman could keep. Kept the fourth one.',
		quote: 'How could I dare run.',
		voice:
			'Plain, a little stiff in a monk’s room, then very short when the arrows start. Korean: 합쇼체 to Wongwang, 반말 to Chuhang and to his father on the horse.',
		arc: 'He and Chuhang go to the monk and ask for rules a layman can keep. Wongwang gives them five. The next year, at Amak, Silla thinks it has won. An arrow takes him in the side. The pines at Cheonsan shoot. He puts his father on his own horse and does not take the gap. The wall only keeps the arrows.',
		events: [
			{ year: 601, label: 'Asks Wongwang for a rule a layman can keep.' },
			{ year: 602, label: 'Amak Fortress. Keeps the fourth precept. Dies under the horse.' }
		],
		career: [{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', to: 612 }],
		family: [{ id: 'chuhang', role: 'Sworn friend' }],
		aliases: ['Gwisan', '귀산', '貴山', 'Kim Gwisan']
	},
	{
		id: 'chuhang',
		gender: 'm',
		avatar: '/ch_chuhang.png',
		name: 'Chuhang',
		korean: '추항',
		hanja: '箒項',
		title: 'Hwarang of the western hills',
		kingdom: 'silla',
		boneRank: 'True Bone (진골)',
		born: 590,
		bornInvented: true,
		bornApprox: true,
		died: 602,
		tagline: 'Named the hard precept in the monk’s room, and kept it with Gwisan.',
		quote: 'The fourth will be the hard one.',
		voice:
			'Dry, a little amused, then done talking. Korean: 합쇼체 to Wongwang, 반말 to Gwisan.',
		arc: 'Goes with Gwisan to ask for rules. He is the one who says the fourth will be hard. Wongwang tells them to keep that one first. They do, at Amak, after the false win. The mural keeps both of them under the horse, and a monk in the corner writing.',
		events: [
			{ year: 601, label: 'Asks Wongwang for a rule with Gwisan.' },
			{ year: 602, label: 'Amak Fortress. Keeps the fourth precept. Dies under the horse.' }
		],
		career: [{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', to: 612 }],
		family: [{ id: 'gwisan', role: 'Sworn friend' }],
		aliases: ['Chuhang', '추항', '箒項', 'Kim Chuhang']
	},
	{
		id: 'geomgun',
		gender: 'm',
		avatar: '/ch_gumgun.png',
		name: 'Gumgun',
		korean: '검군',
		hanja: '劍君',
		title: 'Palace attendant',
		kingdom: 'silla',
		died: 628,
		tagline: 'They offered more. He laughed. He went back to their wine.',
		quote: 'It’s the king’s grain.',
		voice:
			'Quiet and stuck: one sentence, then the same sentence again. Korean: 하오체 to the palace men, even when they have already decided. The laugh is one breath. Then he is stuck again.',
		arc: 'Son of Gumu, attendant of the south palace, nangdo of Hwarang Gunrang. The year after the frost, the palace men steal the granary and divide it. He alone refuses. They offer more. He laughs: if it is not right, he does not take it. He walks to Gunrang’s gate already knowing they will kill him. Gunrang tells him to tell the king, or run. He will not put them in crime because he is afraid, and he will not run because that is not a man. He goes to their thank-you wine. He knows the food is wrong. He eats. He sits. The bowl stays. He does not fall.',
		events: [
			{ year: 627, label: 'Frost kills the grain.' },
			{ year: 628, label: 'Refuses his share of the stolen granary. Eats their wine. Dies.' }
		],
		family: [{ id: 'geunrang', role: 'His Hwarang' }],
		aliases: ['Gumgun', 'Geomgun', '검군', '劍君']
	},
	{
		id: 'geunrang',
		gender: 'm',
		avatar: '/ch_gunrang.png',
		name: 'Gunrang',
		korean: '근랑',
		hanja: '近郎',
		title: 'Hwarang',
		kingdom: 'silla',
		tagline: 'Told him to tell the king. Or run. Stood in the gate and watched him walk back.',
		quote: 'Then tell the hall.',
		voice:
			'Practical, a little loud when the door is closing. Korean: 하게체 to his nangdo, 반말 when he is scared for him.',
		arc: 'Hwarang in Jinpyeong’s years, son of Ichan Daeil. Gumgun put his name on this yard. The night of the granary Gumgun comes to the gate to say he will not be back. Gunrang asks three times, then tells him to tell the king, or run. Gumgun does neither. Gunrang is still standing in the gate when the wine is poured.',
		events: [{ year: 628, label: 'Asks Gumgun three times. Tells him to report, or run.' }],
		family: [{ id: 'geomgun', role: 'Nangdo' }],
		aliases: ['Gunrang', 'Geunrang', '근랑', '近郎']
	},
	{
		id: 'chunbok',
		gender: 'm',
		avatar: '/ch_satek_chunbok.png',
		name: 'Satek Chunbok',
		korean: '사택천복',
		kingdom: 'baekje',
		clan: 'clan-satek',
		tagline: 'The young Satek who chose the king over his clan.',
		quote: "Say one name. Bring him back.",
		voice:
			'Courtly and procedural: “as Your Majesty well knows”, the will of the Rock, careful hedges, then a sudden practical plan. Korean: formal 합쇼체. Under pressure he answers the neighbouring question first.',
		aliases: ['Satek Chunbok', 'Chunbok']
	},
	{
		id: 'heungsu',
		gender: 'm',
		avatar: '/ch_heungsu.png',
		name: 'Hungsu',
		korean: '흥수',
		hanja: '興首',
		kingdom: 'baekje',
		title: 'Jwapyung (좌평)',
		tagline: 'The exiled loyalist whose last advice arrived too late.',
		ideology: 'Exile Cassandra',
		ideologyNote: 'Sees the trap early; realism without a room willing to listen.',
		quote: 'It is generally the same as Jwapyung Sunchung’s words.',
		nature:
			'Dry, already tired of saying it twice. Half-sentences. He does not re-lecture Tanhyun; he points at a dead friend’s paper. 하오체 to Gyebek, 하십시오 when the king’s man is in the yard. The ring at his belt is a posting, not a speech.',
		firstLine: { en: 'You… you truly mean to march?' },
		lastLine: { en: 'It is generally the same as Jwapyung Sunchung’s words.' },
		arc: 'One of the three loyalists with Sunchung and Gyebek. After the purge Euija posts him to Gomamiji, where for four years he sweeps the yard and scratches the same map into the packed earth every morning: the White River mouth drawn twice as wide as it is, one notch for Tanhyun. Sunchung’s death reaches him on a salt boat a season late. When the Chunchu Army is already moving, a courier asks what to do; Hungsu answers with Sunchung’s dying ground and tells the man he is standing on Tanhyun. The court calls it the bitterness of a bound man. No second courier comes. When rain melts the map he takes the blade off the doorpost and walks north toward a pass already crossed, and the histories lose him.',
		events: [
			{ year: 656, label: 'Exiled to Gomamiji-hyeon after saying the purge would finish Silla’s work.' },
			{ year: 656, label: 'Hears of Sunchung’s death in the cell from a salt boat, a season late.' },
			{ year: 660, label: 'Counsel ignored; White River and Tanhyun already crossed.' },
			{ year: 660, label: 'Walks north from Gomamiji in the rain; not recorded again.' }
		],
		career: [
			{ title: 'Jwapyung', korean: '좌평', hanja: '佐平', org: 'ministersassembly', from: 641, to: 656 }
		],
		aliases: ['Heungsu', '흥수', '興首']
	},
	{
		id: 'dochim',
		gender: 'm',
		name: 'Dochim',
		korean: '도침',
		hanja: '道琛',
		kingdom: 'baekje',
		avatar: '/ch_dochim.png',
		died: 661,
		tagline: 'Temple-trained, clan-ignored — the monk who raised an army from leftovers.',
		quote: 'Restore first. Argue later.',
		nature: 'BRA before it had a banner: a warrior-monk who recruits people the Eight Clans never counted. Soft voice, hard timetable.',
		voice:
			'Soft, unhurried, smiling; quotes the sutras and then gives a march order in the same breath, and the order is always the point. Calls himself General of the Spirit Army without blinking. Korean: gentle 하게체 to generals and men, polite 합니다 to a king he has not yet decided to obey.',
		arc: 'Rises with Boksin at Juryu — not from a Great Clan seat but from a monastery that taught him how to organise hunger. Builds the Baekje Restoration Army out of ferrywomen, clerks, novices, and hunters. Dies when Boksin decides the movement only needs one throat.',
		events: [
			{ year: 660, label: 'Rises with Boksin to restore Baekje.' },
			{ year: 661, label: 'Killed by Boksin in the movement’s first fracture.' }
		],
		career: [
			{ title: 'General', korean: '장군', hanja: '將軍', org: 'restorationarmy', from: 660, to: 661 }
		],
		aliases: ['Dochim']
	},
	{
		id: 'sangji',
		gender: 'm',
		name: 'Hukchi Sangji',
		korean: '흑치상지',
		hanja: '黑齒常之',
		kingdom: 'baekje',
		avatar: '/ch_hukchi_sangji.png',
		born: 630,
		died: 689,
		tagline: 'Held Imjon for the BRA — then won the West’s wars until the West invented a charge.',
		quote: 'Black-tooth loyalty cuts both ways.',
		nature: 'Frontier competence without Eight-Clan polish. Desire: a wall that holds. Wound: watching restoration eat itself.',
		voice:
			'Spare and soldierly, allergic to royal theatre.',
		arc: 'Rallied thirty thousand refugees at Imjon within ten days of Sabi’s fall — a BRA pillar who was never Satek or Yunbi enough for Sabi to have noticed him beforehand. When the army fractures he surrenders to the West and spends the rest of his life winning their steppe wars — until a slander he does not survive.',
		events: [
			{ year: 660, label: 'Raises Imjon Fortress against the occupation.' },
			{ year: 663, label: 'Defects to the West as the BRA collapses.' },
			{ year: 689, label: 'Dies imprisoned on a false charge in Luoyang.' }
		],
		career: [
			{ title: 'General of Imjon', korean: '장군', hanja: '將軍', org: 'restorationarmy', from: 661, to: 663 }
		],
		aliases: ['Hukchi Sangji', 'Heukchi Sangji']
	},
	{
		id: 'sateksangya',
		gender: 'm',
		name: 'Satek Sangya',
		korean: '사택상여',
		hanja: '沙宅相如',
		kingdom: 'baekje',
		clan: 'clan-satek',
		avatar: '/ch_satek_sangya.png',
		died: 663,
		diedInvented: true,
		tagline: 'Satek steel at the restoration table — berth money turned field general.',
		quote: 'Harbour credit buys one more wall.',
		nature: 'Not Eight-Clan theatre — Satek muscle who never held Elder Satek’s chair but held a gate. Desire: the house’s name on a victory scroll. Wound: watching restoration eat its captains.',
		voice:
			'Wharf-flat, no poetry. Counts out loud — boats, bales, arrows, who owes him — and treats every speech as an invoice he has not been paid for. Korean: flat 반말 to his equals, a grudging 하오 to a king.',
		arc: 'Fifth pillar of the Baekje Restoration Army’s founding captains — the Satek general who raises men the Great Clans never counted beside Boksin, Dochim, and Sangji. When Pung arrives he salutes the crown and keeps the harbour lanes open. After Boksin falls he refuses the king’s arithmetic, holds Imjon with Sangji’s stubbornness, and eventually surrenders to the West when the White River prices the last chance.',
		events: [
			{ year: 660, label: 'Joins the BRA at Juryu with Boksin and Dochim.' },
			{ year: 661, label: 'Salutes King Pungjang; keeps Satek lanes feeding the host.' },
			{ year: 663, label: 'Refuses Pung’s camp; defects to the West as the army collapses.' }
		],
		career: [
			{ title: 'General', korean: '장군', hanja: '將軍', org: 'restorationarmy', from: 660, to: 663 }
		],
		aliases: ['Satek Sangya', 'Sangya', '사택상여', '沙宅相如']
	},
	{
		id: 'sadaham',
		gender: 'm',
		avatar: '/ch_sadaham.png',
		name: 'Sadaham',
		korean: '사다함',
		hanja: '斯多含',
		title: 'God of the Hwarang',
		kingdom: 'silla',
		born: 547,
		died: 564,
		tagline: 'God of the Hwarang — First Class, conqueror of Gaya at fifteen, dead of grief at seventeen.',
		quote: "A Hwarang’s future is shorter than his song.",
		voice:
			'Young, brave and loud: short boasts, laughs when he gets hit, never stays down (“Then keep up.” “STILL HERE.” “Did I win.”). Korean: 반말.',
		blade: 'Ring-pommel plum-blossom sword — Gaya taken at fifteen; hung up unpolished after Mugwan.',
		stages: [
			{
				id: 'unnamed',
				lookOnly: true,
				name: 'A Hwarang',
				korean: '화랑',
				title: 'A boy of the first yard',
				label: 'Before his name'
			},
			{
				id: 'armor',
				lookOnly: true,
				name: 'Sadaham',
				korean: '사다함',
				label: 'On campaign',
				avatar: '/ch_sadaham_armor.png',
				blurb: 'Steel plates, ice-blue cloth, a red sash, the crescent headband, and two feathers. The kit he wears when he takes a gate.'
			}
		],
		events: [
			{ year: 560, label: 'First Class hunt: ignores Isa’s plan, takes a bear head-on, passes out standing.' },
			{ year: 562, label: 'Leads the vanguard that takes Great Gaya.' },
			{ year: 564, label: 'Dies mourning his sworn friend Mugwan.' }
		],
		sobriquets: ['God of the Hwarang'],
		career: [
			{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', from: 560, to: 564 }
		],
		boneRank: 'True Bone (진골)',
		aliases: ['Sadaham-rang', 'Sadaham', 'Kim Sadaham', '사다함랑', '사다함', '斯多含', 'God of the Hwarang']
	},
	{
		id: 'mugwan',
		gender: 'm',
		avatar: '/ch_mugwan.png',
		name: 'Mugwan',
		korean: '무관랑',
		hanja: '武官郎',
		title: 'Hwarang of the First Class',
		kingdom: 'silla',
		born: 547,
		bornInvented: true,
		died: 563,
		diedInvented: true,
		bornApprox: true,
		tagline: 'Sadaham’s sworn friend of the First Class — died of illness; the vow outlived him by seven days.',
		quote: 'If I die first — you already know.',
		voice:
			'Quiet and dry, says less than his horse: one flat line that deflates Sadaham (“That was you.”), then does what he asked anyway (“…I’ll get the horses.”). Reads what Sadaham won’t. Korean: 반말, short, never raises his voice.',
		nature: 'The quieter half of the first class: less sung than Sadaham, equally bound. Samguk Sagi names him 무관랑 (武官郎); later mouths sometimes say Mugun. The chronicle gives him almost no speeches and one death — illness after the year Great Gaya fell — and that is enough, because Sadaham followed.',
		arc: 'Sworn 사우 (死友) with Sadaham from boyhood. After the Gaya campaign he falls ill and dies. Sadaham takes no food for seven days and is dead at seventeen. The yard still tells the pair as the first class’s bill: a Hwarang who outlives his vow is only a boy with a nice coat.',
		blade: 'Ring-pommel companion sword — unnamed in the minutes; remembered because the other hung his up.',
		events: [
			{ year: 560, label: 'First Class hunt: does not shout; catches Sadaham when he passes out.' },
			{ year: 562, label: 'Rides the Gaya campaign with Sadaham.' },
			{ year: 563, label: 'Dies of illness; Sadaham follows within days.' }
		],
		career: [
			{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', from: 560, to: 563 }
		],
		stages: [
			{
				id: 'unnamed',
				lookOnly: true,
				name: 'A Hwarang',
				korean: '화랑',
				title: 'A quiet boy of the first yard',
				label: 'Before his name'
			}
		],
		aliases: [
			'Mugwan-rang',
			'Mugwan',
			'Mugwanrang',
			'무관랑',
			'武官郎',
			'Mugun',
			'무근',
			'Mugunrang'
		]
	},
	{
		id: 'begun',
		gender: 'm',
		avatar: '/ch_begun.png',
		name: 'Begun',
		korean: '백운',
		hanja: '白雲',
		title: 'Gukseon',
		kingdom: 'silla',
		born: 551,
		bornInvented: true,
		bornApprox: true,
		tagline: 'Gukseon at fourteen. Blind at fifteen. The bow still listens.',
		quote: 'Don’t shoot. Talk.',
		firstLine: { en: 'Then I won’t lose it.', ko: '그럼 안 잃어.' },
		lastLine: { en: 'Don’t. Talk.', ko: '쏘지 마. 말해.' },
		voice:
			'Short, dry, no pity asked. After the fire he does not narrate what he cannot see (“I heard.” “Don’t.” “Now.”). Cuts Cheon off mid-picture. 반말 with Jehu and Cheon; never a speech.',
		nature:
			'A Hwarang the later court histories barely kept: gukseon young, then the hall burned. The chronicle’s point is not the cloth. It is that he did not put the bow down.',
		arc: 'Two houses promise their children in a courtyard. He keeps the pebble. The raid takes his eyes, not the yard. Jehu’s parents break the promise for a prefect with both eyes; bandits who do not talk like a valley take her in the pines. He and Kim Cheon go get her. The king raises all three.',
		blade: 'Hwarang bow — loosed by count, never by sight after fifteen.',
		events: [
			{ year: 560, label: 'A pebble in a cup. The parents are still talking harvest.' },
			{ year: 565, label: 'Named gukseon. The hall burns. He keeps the boy and loses the year he could see.' },
			{ year: 566, label: 'Mujin. The valley. The inside-count. Three ranks.' }
		],
		career: [{ title: 'Gukseon', korean: '국선', hanja: '國仙', org: 'hwarang', from: 565 }],
		boneRank: 'True Bone (진골)',
		aliases: ['Begun', 'Baekun', '백운', '白雲', '百雲']
	},
	{
		id: 'jehu',
		gender: 'f',
		avatar: '/ch_jehu.png',
		name: 'Jehu',
		korean: '제후',
		hanja: '際厚',
		kingdom: 'silla',
		born: 551,
		bornInvented: true,
		bornApprox: true,
		tagline: 'Promised in a courtyard. Stalls a prefect with a calendar. Runs in silk.',
		quote: 'You coming or not.',
		firstLine: { en: 'If you lose it I don’t have to.', ko: '잃어버리면 안 해도 돼.' },
		lastLine: { en: 'I’m here. I can run.', ko: '나 여기 있어. 뛸 수 있어.' },
		voice:
			'Sharp, practical, overlapping 반말. She does not explain herself to Begun; she gives him a place and a time (“Mujin. I’ll stall.”). Angry at her house, not at him. After a run: a fragment, then the real sentence.',
		nature:
			'Daughter of the other house in the promise. The later books remember her for breaking filial duty; the yard remembers her shoes under the silk.',
		arc: 'Promised to Begun as a child. After he is blind her parents send her to a prefect in Mujin. She names the bind herself, stalls the lucky day, and is taken in a valley by knives that are too new. She bites. She runs. The king raises her with the two boys.',
		events: [
			{ year: 560, label: 'If you lose it I don’t have to.' },
			{ year: 566, label: 'Wedding silk she has not agreed to wear. Mujin. The valley.' }
		],
		aliases: ['Jehu', '제후', '際厚']
	},
	{
		id: 'cheon',
		gender: 'm',
		avatar: '/ch_kim_chun.png',
		name: 'Kim Cheon',
		korean: '김천',
		hanja: '金闡',
		title: 'Nando',
		kingdom: 'silla',
		born: 552,
		bornInvented: true,
		bornApprox: true,
		tagline: 'He can see. He cannot shoot. He talks in numbers.',
		quote: 'Two. High. Now.',
		firstLine: { en: 'I’ll hold it.', ko: '내가 들고 있을게.' },
		lastLine: { en: 'Two. Your left.', ko: '둘. 네 왼쪽.' },
		voice:
			'Talks too much, then learns to clip. Over-describes a yard until Begun cuts him to a count. After a run: breath, then the number. 반말 with Begun; never a hero speech.',
		nature:
			'A nando of Begun’s band. The later books call him a rider and an archer. The yard knows better: his arrows live in the dirt. He is the eyes.',
		arc: 'Holds the cup when they are children because he has been told not to shoot. After the fire he tries to paint the world in sentences; Begun makes him count. In the valley he puts his mouth to Begun’s ear and they take her back. He panics once and looses into the dirt. He does not do it twice.',
		events: [
			{ year: 560, label: 'Holds the cup. He is not using his hands for the bow.' },
			{ year: 565, label: 'Learns left, right, how many, now.' },
			{ year: 566, label: 'The inside-count in the valley. Three ranks.' }
		],
		career: [{ title: 'Hwarang', korean: '화랑', hanja: '花郎', org: 'hwarang', from: 565 }],
		boneRank: 'True Bone (진골)',
		aliases: ['Kim Cheon', 'Kim Chun', 'Cheon', 'Chun', '김천', '金闡']
	},
	{
		id: 'weizheng',
		gender: 'm',
		avatar: '/ch_wei_zheng.png',
		name: 'The Imperial Minister',
		korean: '위징',
		hanja: '魏徵',
		chinese: { latin: 'Wèi Zhēng', hangul: '웨이정' },
		kingdom: 'tang',
		born: 580,
		died: 643,
		tagline: 'The minister who told the emperor the truth two hundred times and lived.',
		quote: "When I am gone, there will be no one left to tell you no.",
		arc: 'The mirror the emperor said he lost when the minister died. His death in 643 removes the last voice against the Goguryeo war.',
		events: [{ year: 643, label: 'Dies; the emperor mourns his living mirror.' }],
		career: [
			{ title: 'Minister', korean: '재상', hanja: '宰相', org: 'tangcourt', to: 643 }
		],
		aliases: ['Wei Zheng', 'the imperial minister', 'The Imperial Minister']
	},
	{
		id: 'chusuiliang',
		gender: 'm',
		name: 'The Historian',
		korean: '저수량',
		hanja: '褚遂良',
		chinese: { latin: 'Chǔ Suìliáng', hangul: '추수이량' },
		kingdom: 'tang',
		born: 596,
		died: 658,
		tagline: 'The Historian: the court diarist at the foot of the Minister’s deathbed, writing down everything the emperor says. (Real name Chu Suiliang, 褚遂良.)',
		voice:
			'Deadpan archivist. He answers a dangerous question with a precise, useless fact (“The third was a fine day. The fifth was finer.”) and never says the forbidden thing, only the date beside it. Dry court euphemism is his wit: things are “harmonized”, never rewritten. Short sentences, no exclamations. Korean: courteous 합쇼체 and 해요체 to a foreign prince, hanja-rich and very calm.',
		career: [
			{ title: 'Remonstrance Counsellor', korean: '간의대부', hanja: '諫議大夫', org: 'tangcourt', note: 'keeps the court diary' }
		],
		aliases: ['Chu Suiliang', '저수량', '褚遂良']
	},
	{
		id: 'xueliu',
		name: 'Lady Liu',
		korean: '유씨',
		hanja: '柳氏',
		chinese: { latin: 'Liǔ shì', hangul: '리우스' },
		avatar: '/ch_xue_liu.png',
		kingdom: 'tang',
		gender: 'f',
		born: 616,
		bornInvented: true,
		tagline: 'Told a farmer the Son of Heaven was calling — and sent him to history.',
		quote: 'Talent needs its hour. This is the hour.',
		voice:
			'Practical, dry and quick. She teases her husband the way you tease someone you have already decided about, finishes his sentences, and hides her plans in household things (eggs, oil, a door). Korean: warm 해요체 to him, with the odd clipped 반말 ending when she is winning.',
		arc: 'Xue Rengui’s wife, née Liu — named in the Xin Tangshu, not given a personal name in the Zhengshi. Folklore and jingju later call her Liu Yingchun (柳迎春) and park her in a cold kiln (汾河灣, 武家坡-adjacent cycles). In the story she spends four winters of egg money buying back the family ji his father sold for seed, oils it in secret, and lays it across his arms the day the muster edict goes up. When he meant to rebury his ancestors in Longmen poverty, she named the hour: Taizong wanted fierce generals for Liaodong. Without her sentence there is no white coat, no ji, no eastern command.',
		events: [{ year: 645, label: 'Gives Xue Rengui his grandfather’s ji and sends him off the Longmen field to Zhang Shigui’s muster.' }],
		firstLine: { en: 'I’ll shut the door.', ko: '문은 내가 닫아요.' },
		lastLine: { en: 'If this is the hour — then go.', ko: '지금이 그 때면 — 가면 돼요.' },
		aliases: ['Lady Liu', '柳氏', '유씨', 'Liu Yingchun', '柳迎春', '유영춘']
	},
	{
		id: 'xuerengui',
		gender: 'm',
		avatar: '/ch_xue_rengui.png',
		name: 'Xue Rengui',
		korean: '설인귀',
		hanja: '薛仁貴',
		chinese: { latin: 'Xuē Rénguì', hangul: '쉬에런구이', title: { script: '白虎', latin: 'Bái Hǔ', hangul: '바이후' } },
		kingdom: 'tang',
		born: 614,
		died: 683,
		title: 'White Tiger II',
		tagline: 'White-robed general — farmer, fangtian ji, the West’s unsung eastern blade.',
		quote: "Keep a road under your feet — even in the east.",
		voice:
			'A farmer who became a general: humble, plain, devout to his ancestors and his emperor, in short sentences that shrink his own deeds. Korean: deeply formal 합쇼체 upward.',
		arc: 'Born poor at Longmen as Xue Li. His wife Liu buys back his grandfather’s old ji with four winters of egg money and sends him to Zhang Shigui’s muster when Taizong calls for Liaodong. At Stallion Mountain he charges in white armour with that ji, and Taizong asks who the man in white is — then says gaining Xue matters more than gaining Liaodong, and gives him the fangtian huaji from the imperial armoury, tagged as Lü Bu’s. The soldiers start calling him Lu Bu come back; by Pyongyang and Maeso his enemies say it too. The old ji rides behind his saddle to the end. Captured once in the seventh invasion, he breaks a fortress cage before the Emperor arrives. Inherits the White Tiger title after Pang Xiaotai dies at the Snake River; as Protector-General of the East he takes Pyongyang in 668 and governs without spectacle. At Maeso in 675 he is the West’s last great eastern commander — competent, sympathetic, and finally out of horses. Real-world figure: 薛仁貴 / 설인귀, born Xue Li 薛禮 (614–683).',
		blade: 'No ring pommel at all — the fangtian huaji, Lü Bu’s heaven-halberd from the imperial armoury, given by the Second Emperor at Stallion Mountain; his grandfather’s plain old ji rides behind the saddle. The white coat is his crest.',
		events: [
			{ year: 644, label: 'Answers Taizong’s muster at his wife’s urging.' },
			{ year: 645, label: 'White armour & fangtian ji at Stallion Mountain; noticed by Taizong.' },
			{ year: 645, label: 'Captured inland; escapes before the Emperor reaches the fortress.' },
			{ year: 662, label: 'Named White Tiger II after Pang Xiaotai’s death.' },
			{ year: 668, label: 'Enters Pyongyang; Protector-General of the East.' },
			{ year: 675, label: 'Eastern command broken at Maeso — loses the horses, and the road.' }
		],
		sobriquets: [
			'White-Robed',
			'white-robed',
			'White-Robed General',
			'백포장군',
			'白袍将军',
			'백의',
			'White Coat',
			'Lu Bu Reborn',
			'여포의 환생'
		],
		career: [
			{ title: 'White Tiger II', korean: '백호', hanja: '白虎', org: 'fourbeasts', from: 662, to: 668 },
			{ title: 'Protector-General of the East', korean: '안동도호', hanja: '安東都護', org: 'tangexpedition', from: 668 }
		],
		aliases: [
			'Xue Rengui',
			'Xue Li',
			'薛禮',
			'White Tiger II',
			'the White Tiger II',
			'Protector-General of the East',
			'백호 2세',
			'White Coat',
			'White-Robed',
			'White-Robed General',
			'백포장군',
			'白袍将军',
			'백의'
		]
	},
	{
		id: 'ashinasheer',
		gender: 'm',
		name: 'Red Dragon',
		korean: '아사나사이',
		hanja: '阿史那社爾',
		chinese: { latin: 'Āshǐnà Shè’ěr', hangul: '아스나셔얼', title: { script: '赤龍', latin: 'Chì Lóng', hangul: '츠룽' } },
		title: 'The Red Dragon',
		kingdom: 'tang',
		died: 655,
		tagline: 'The Red Dragon: a prince of the Turkic royal house, riding for the Heavenly Qaghan.',
		blade: 'The Red Dragon sabre (적룡도 · 刀) — second of the Four Great Weapons: one curved edge, a gold dragon let into the flat, red ribbons through the ring.',
		quote: 'The steppe gives its word once.',
		arc: 'Ashina She’er, a prince of the Ashina, the royal clan of the Turks. He loses a khanate of his own in the west, comes over to the West in 635, marries the emperor’s sister and keeps his felt tents inside the capital. To the steppe the Second Emperor is the Heavenly Qaghan as much as he is Son of Heaven to the Han, and in 645 he hangs the Red Dragon banner on a Turk; at Stallion Mountain the Red Dragon rides on with Goguryeo arrows in him. When the Second Emperor dies in 649, the Red Dragon petitions to be killed and buried beside him to guard the tomb; the young emperor refuses. Real-world figure: 阿史那社爾 / 아사나사이 (d. 655).',
		events: [
			{ year: 635, label: 'Comes over to the West; marries the Princess of Hengyang.' },
			{ year: 645, label: 'Red Dragon on the Liao roads; wounded at Stallion Mountain.' },
			{ year: 649, label: 'Asks to be buried beside the Second Emperor; refused.' }
		],
		career: [
			{ title: 'Red Dragon', korean: '적룡', hanja: '赤龍', org: 'fourdragons', from: 645, to: 649 }
		],
		aliases: ['Ashina She’er', 'Ashina Shier', 'Ashina Šar', '아시나 샬', '𐰀𐱁𐰣𐰀⁚𐱁𐰺', '阿史那社爾', '아사나사이', 'Red Dragon', 'the Red Dragon', '적룡']
	},
	{
		id: 'qibiheli',
		gender: 'm',
		name: 'White Dragon',
		korean: '계필하력',
		hanja: '契苾何力',
		chinese: { latin: 'Qìbì Hélì', hangul: '치비허리', title: { script: '白龍', latin: 'Bái Lóng', hangul: '바이룽' } },
		title: 'The White Dragon',
		kingdom: 'tang',
		died: 677,
		tagline: 'The White Dragon: a Tiele chieftain, speared at Begam and back in the saddle by evening.',
		blade: 'The White Dragon spear (백룡창 · 槍) — first of the Four Great Weapons: white lacquer, a gold dragon wound up the shaft, white ribbons under the head.',
		quote: 'Bind it tight. I can still ride.',
		arc: 'Qibi Heli, chieftain of the Qibi, a Tiele people of the steppe, who brings his tribe over to the West as a boy-khan in 632 and marries into the imperial house. Taizong’s White Dragon in 645: at Begam a Goguryeo spear goes into his waist, and he has the wound bound and rides out again. In 649 he and the Red Dragon ask to be buried beside the Second Emperor. He rides east once more under Gaozong and is at Pyongyang in 668. Real-world figure: 契苾何力 / 계필하력 (d. 677).',
		events: [
			{ year: 632, label: 'Brings the Qibi over to the West.' },
			{ year: 645, label: 'White Dragon; speared in the waist at Begam and rides on.' },
			{ year: 649, label: 'Asks to be buried beside the Second Emperor; refused.' },
			{ year: 668, label: 'At the fall of Pyongyang.' }
		],
		career: [
			{ title: 'White Dragon', korean: '백룡', hanja: '白龍', org: 'fourdragons', from: 645, to: 649 }
		],
		aliases: ['Qibi Heli', '契苾何力', '계필하력', '글필하력', 'Kitbit Eltäbär', '키트비트 엘테베르', '𐰚𐱅𐰋𐱅⁚𐰃𐰠𐱅𐰋𐰼', 'White Dragon', 'the White Dragon', '백룡']
	},
	{
		id: 'sudingfang',
		gender: 'm',
		avatar: '/ch_red_dragon.png',
		name: 'Red Fowl',
		korean: '소정방',
		hanja: '蘇定方',
		chinese: { latin: 'Sū Dìngfāng', hangul: '쑤딩팡', title: { script: '朱雀', latin: 'Zhū Què', hangul: '주취에' } },
		title: 'The Red Fowl',
		kingdom: 'tang',
		born: 592,
		died: 667,
		tagline: 'The Red Fowl: took three kingdoms’ capitals in one career.',
		blade: 'The paired swords (쌍고검 · 雙股劍) — Liu Bei’s two blades made as one, half a guard each, red ribbons for the Red Fowl.',
		quote: 'Three capitals. One career.',
		voice:
			'An old steppe cavalryman, blunt and on time. He talks about terrain the way other men talk about weather (“Snow is just cold sand”, “Mud is just wet road”), counts days aloud, and treats lateness as the only real sin. No flattery up or down; to Koreans he is curt rather than cruel. Korean: clipped 반말, short declaratives.',
		arc: 'Breaker of the Western Turks, commander of the 660 seaborne invasion that ended Baekje in a single season. Gaozong’s Red Fowl — not the Second Emperor’s Red Dragon, which was the Turk Ashina She’er. He failed only at Pyongyang, mired in snow at the Sasu while Yeon destroyed the supporting army. Real-world figure: 蘇定方 / 소정방 (592–667).',
		events: [
			{ year: 660, label: 'Lands 130,000 men at the Geum estuary; Sabi falls.' },
			{ year: 662, label: 'Winters outside Pyongyang, and withdraws.' }
		],
		career: [{ title: 'Red Fowl', korean: '주작', hanja: '朱雀', org: 'fourbeasts', from: 661, to: 667 }],
		aliases: ['Su Dingfang', 'Red Fowl', 'the Red Fowl', 'Vermilion Bird', '주작']
	},
	{
		id: 'lishiji',
		gender: 'm',
		avatar: '/ch_blue_dragon.png',
		name: 'Blue Dragon',
		korean: '이세적',
		hanja: '李世勣',
		chinese: { latin: 'Lǐ Shìjì', hangul: '리스지', title: { script: '青龍', latin: 'Qīng Lóng', hangul: '칭룽' } },
		title: 'The Blue Dragon',
		kingdom: 'tang',
		born: 594,
		died: 669,
		tagline: 'The Blue Dragon: the old marshal who served both dragon and beast musters, and finally took Pyongyang.',
		blade: 'As Taizong’s Blue Dragon, the staff (청룡곤 · 棍), fourth of the Four Great Weapons; as Gaozong’s, the Green Dragon crescent blade (청룡언월도 · 靑龍偃月刀), Guan Yu’s in the old tales.',
		quote: 'Siege is weather. Wait for the season.',
		arc: 'Xu Shiji, granted the imperial Li; later Li Ji, the 世 dropped for Taizong’s taboo. Taizong’s Blue Dragon in 645 — Liaodong Fortress under the emperor — and Gaozong’s Blue Dragon still, the only banner that answers both the Four Dragons and the Four Beasts. He commands the last campaign; Pyongyang falls in 668. Real-world figure: 徐世勣 / 李世勣 / 이세적 (594–669).',
		events: [
			{ year: 645, label: 'Takes Liaodong Fortress under the emperor — Blue Dragon of the Four Dragons.' },
			{ year: 661, label: 'Keeps the Blue Dragon seat among Gaozong’s Four Beasts.' },
			{ year: 668, label: 'Commands the final campaign; Pyongyang falls.' }
		],
		career: [
			{ title: 'Blue Dragon', korean: '청룡', hanja: '青龍', org: 'fourdragons', from: 645 },
			{ title: 'Blue Dragon', korean: '청룡', hanja: '青龍', org: 'fourbeasts', from: 661, note: 'sole overlap' }
		],
		aliases: [
			'Li Shiji',
			'Li Ji',
			'Xu Shiji',
			'徐世勣',
			'이적',
			'이세적',
			'Blue Dragon',
			'the Blue Dragon',
			'청룡'
		]
	},
	{
		id: 'zhangsunwuji',
		gender: 'm',
		name: 'Black Dragon',
		korean: '장손무기',
		hanja: '長孫無忌',
		chinese: { latin: 'Zhǎngsūn Wújì', hangul: '장쑨우지', title: { script: '黑龍', latin: 'Hēi Lóng', hangul: '헤이룽' } },
		title: 'The Black Dragon',
		kingdom: 'tang',
		born: 594,
		died: 659,
		tagline: 'The Black Dragon: the empress’s brother, the emperor’s oldest friend, the hidden wing at Stallion Mountain.',
		blade: 'The Black Dragon straight sword (흑룡검 · 劍) — third of the Four Great Weapons: two edges, a gold dragon down each flat, a long black tassel.',
		quote: 'The road behind the mountain is the one they forget.',
		arc: 'Zhangsun Wuji, brother of Empress Zhangsun and Li Shimin’s friend since boyhood; he plans the Xuanwu Gate with him and heads the Lingyan Pavilion roll of founders. He argues against war with Goguryeo when Yeon kills his king, then rides it as the Black Dragon: at Stallion Mountain his eleven thousand come out of the gorge behind Go Yunsu’s line while the emperor raises the drums on the northern peak. Guardian of Gaozong’s accession, he is broken by Wu Zetian’s party in 659. Real-world figure: 長孫無忌 / 장손무기 (594–659).',
		events: [
			{ year: 626, label: 'Plans the Xuanwu Gate with Li Shimin.' },
			{ year: 645, label: 'Black Dragon; leads the hidden wing behind Go Yunsu at Stallion Mountain.' },
			{ year: 659, label: 'Exiled by Wu Zetian’s party; forced to die.' }
		],
		career: [
			{ title: 'Black Dragon', korean: '흑룡', hanja: '黑龍', org: 'fourdragons', from: 645, to: 649 }
		],
		aliases: ['Zhangsun Wuji', '長孫無忌', '장손무기', 'Black Dragon', 'the Black Dragon', '흑룡']
	},
	{
		id: 'liurengui',
		gender: 'm',
		name: 'Black Tortoise',
		korean: '유인궤',
		hanja: '劉仁軌',
		chinese: { latin: 'Liú Rénguǐ', hangul: '리우런구이', title: { script: '玄武', latin: 'Xuán Wǔ', hangul: '쉬안우' } },
		title: 'The Black Tortoise',
		kingdom: 'tang',
		avatar: '/ch_black_dragon.png',
		born: 601,
		died: 685,
		tagline: 'The Black Tortoise: burned four hundred eastern ships at the White River.',
		blade: 'The serpent spear (장팔사모 · 丈八蛇矛) — Zhang Fei’s waved blade with a forked tip, on a black shaft wound with a gold serpent, for the tortoise that wears a snake.',
		quote: 'Hold what the others break.',
		voice:
			'Dry, patient magistrate in armour. He governs by calendar, register and census, and enjoys the paperwork more than the battle. Mild jokes at his own expense (“Heaven means to make an old man rich”), never raises his voice, and writes everything down twice. Korean: measured 하오체.',
		arc: 'Gaozong’s Black Tortoise — not the Second Emperor’s Black Dragon, which was Zhangsun Wuji. Liu Rengui holds Baekje when the restoration tries to stand up, then anchors a hundred and seventy ships across the White River mouth in 663 and waits for the tide to turn against the East. He is the general who keeps what the Red Fowl breaks, and he is at Pyongyang when it falls. Real-world figure: 劉仁軌 / 유인궤 (601–685).',
		events: [
			{ year: 663, label: 'Wins the naval battle of Bekgang as Black Tortoise.' },
			{ year: 668, label: 'At the fall of Pyongyang.' }
		],
		career: [
			{ title: 'Black Tortoise', korean: '현무', hanja: '玄武', org: 'fourbeasts', from: 661 }
		],
		aliases: ['Liu Rengui', 'Black Tortoise', 'the Black Tortoise', 'Xuanwu', '현무']
	},
	{
		id: 'pangxiaotai',
		gender: 'm',
		avatar: '/ch_white_dragon.png',
		name: 'White Tiger',
		korean: '방효태',
		hanja: '龐孝泰',
		chinese: { latin: 'Páng Xiàotài', hangul: '팡샤오타이', title: { script: '白虎', latin: 'Bái Hǔ', hangul: '바이후' } },
		title: 'The White Tiger',
		kingdom: 'tang',
		died: 662,
		tagline: 'The White Tiger, drowned at the Snake River with his thirteen sons.',
		blade: 'The iron mace (철편 · 鐵鞭) — eleven joints like a bamboo cane, no edge at all, a grip in white with tiger stripes. It goes into the Snake River with him.',
		quote: 'The first tiger dies loud. The second learns.',
		arc: 'Gaozong’s White Tiger for the Eighth Invasion. In the second month of 662 he drives a Lingnan host into the Snake River — Salsu in the mouths of old men — and Yeon Gesomun kills him there with all thirteen sons. The seat does not stay empty: Xue Rengui, the man in white from Stallion Mountain, takes it as White Tiger II. Real-world figure: 龐孝泰 / 방효태 (d. 662).',
		events: [
			{
				year: 662,
				label: 'Yeon counts his thirteen sons down at the Snake River, then kills the tiger; Xue Rengui inherits the title.'
			}
		],
		career: [
			{ title: 'White Tiger', korean: '백호', hanja: '白虎', org: 'fourbeasts', from: 661, to: 662 }
		],
		aliases: ['Pang Xiaotai', 'White Tiger', 'the White Tiger', '백호']
	},
	{
		id: 'xuejitou',
		gender: 'm',
		name: 'Sul Gedu',
		korean: '설계두',
		hanja: '薛罽頭',
		title: 'Captain of the Left Militant Guard',
		kingdom: 'silla',
		died: 645,
		tagline: 'A Silla man of the sixth head rank who sailed west so his bones would stop deciding for him.',
		quote: 'Wrong bones, and you don’t get over the wall.',
		nature:
			'Born into Silla’s sixth head rank: good enough to serve, never good enough to rise. He says so out loud at a drinking table with four friends, each naming his ambition, and then he does the thing the others only talk about. Twenty-four years in the West have not made him the West; they have made him a man with nowhere to go back to and no wish to.',
		voice:
			'Dry, blunt, a sergeant rather than a scholar: short plain sentences, a shrug at the end, jokes about bones. Two decades of the West Western with a Silla accent he has stopped apologising for. Bitterness he no longer bothers to hide, but no self-pity. Korean: easy 반말 to fellow soldiers, flat 합쇼체 upward.',
		arc: 'Sul Gyedu (Xue Jitou), of a Silla house of the sixth head rank. Silla counts bones before talent, he tells his friends, so however great the gift or the deed, a man not born to the right clan cannot climb past it; he will go west, do something the age has not seen, and walk in and out at the Son of Heaven’s side with a cap, a sash and a sword. In 621 he slips aboard a merchant ship to the West. Twenty-four years later, when the Second Emperor marches on Goguryeo, he puts his own name forward and is made a captain of the Left Militant Guard. At Stallion Mountain he goes deeper into the Goguryeo line than anyone and dies there. The emperor weeps, asks what he wanted, covers him with the imperial robe and names him Grand General. Real-world figure: 薛罽頭 / 설계두 (d. 645), Samguk Sagi, Biographies 7.',
		events: [
			{ year: 621, label: 'Stows away on a merchant ship to the West.' },
			{ year: 645, label: 'Volunteers for the Liao campaign; captain of the Left Militant Guard.' },
			{ year: 645, label: 'Dies deep in the enemy line at Stallion Mountain; covered with the emperor’s robe and named Grand General.' }
		],
		career: [
			{ title: 'Captain of the Left Militant Guard', korean: '좌무위과의', hanja: '左武衛果毅', from: 645, to: 645 },
			{ title: 'Grand General (posthumous)', korean: '대장군', hanja: '大將軍', from: 645 }
		],
		firstLine: { en: 'Samhan. Silla.', ko: '삼한이제. 신라.' },
		lastLine: { en: '…That’ll do me.', ko: '…그거믄 된다.' },
		aliases: ['Sul Gedu', 'Seol Gyedu', 'Xue Jitou', '설계두', '薛罽頭']
	},
	{
		id: 'saimei',
		family: [{ id: 'tenji', role: 'Son' }, { id: 'kotoku', role: 'Younger brother' }],
		avatar: '/ch_saimei.png',
		name: 'The Eastern Empress',
		korean: '사이메이 천황',
		epithet: 'The Eastern Empress',
		kingdom: 'yamato',
		gender: 'f',
		born: 594,
		died: 661,
		tagline: 'The empress who mobilised the East for Baekje — and died on the way.',
		quote: "The sea is also a border.",
		voice:
			'Old, unhurried, final: lets the men argue, then decides in one or two sentences and does not repeat them. Reaches for precedent and the sea. Eastern: imperial plain form; Korean: slow royal 하오체 / 해라 to her son.',
		binyeo: 'Wave-lacquer island pin — an eastern kanzashi pointed west; she died wearing it toward the war.',
		events: [
			{ year: 647, label: 'Sits the Eastern Court as dowager while Chunchu is received.' },
			{ year: 660, label: 'Orders the fleet raised to restore Baekje.' },
			{ year: 661, label: 'Dies at Asakura palace, en route to the war.' }
		],
		stages: [
			{
				id: 'kogyoku',
				until: 645,
				title: 'Empress of the East',
				titleKo: '천황',
				label: 'As Empress Kōgyoku',
				avatar: '/ch_saimei.png'
			},
			{
				id: 'dowager',
				from: 645,
				until: 655,
				title: 'Dowager of the East',
				titleKo: '태후',
				label: 'As dowager',
				avatar: '/ch_saimei_dowager.png'
			},
			{
				id: 'empress',
				from: 655,
				title: 'Empress of the East',
				titleKo: '천황',
				label: 'As Empress Saimei',
				avatar: '/ch_saimei.png'
			}
		],
		career: [
			{ title: 'Empress', korean: '천황', hanja: '天皇', org: 'nation-yamato', from: 642, to: 645 },
			{ title: 'Dowager', korean: '태후', hanja: '太后', org: 'nation-yamato', from: 645, to: 655 },
			{ title: 'Empress', korean: '천황', hanja: '天皇', org: 'nation-yamato', from: 655 }
		],
		aliases: [
			'Empress Saimei',
			'Saimei',
			'Empress Kōgyoku',
			'Kogyoku',
			'Takara',
			'다카라',
			'寶',
			'the eastern empress',
			'The Eastern Empress'
		]
	},
	{
		id: 'suiko',
		gender: 'f',
		avatar: '/ch_suiko.png',
		name: 'Empress Suiko',
		korean: '스이코 천황',
		hanja: '推古天皇',
		title: 'Empress of the East',
		epithet: 'The First Eastern Empress',
		kingdom: 'yamato',
		born: 554,
		died: 628,
		tagline: 'She kept the East while the men of the house were still killing each other for it.',
		quote: 'Let them finish arguing. The reign is already sitting.',
		voice:
			'Old and finished with the argument. One sentence, then the room does what she said. Korean: slow royal 하오체, never a second time.',
		arc: 'The first of them. She takes the East when the house will not stop drawing blood for it, and she keeps the seat for a long quiet reign. Dukman is not born. Takara grows up in a world that already knows a woman can hold it. Every woman sovereign after her is an argument she already won.',
		events: [
			{ year: 593, label: 'Takes the Eastern throne.' },
			{ year: 628, label: 'Dies. The East goes back to a man, for a while.' }
		],
		career: [
			{ title: 'Empress', korean: '천황', hanja: '天皇', org: 'nation-yamato', from: 593, to: 628 }
		],
		aliases: [
			'Nukatabe',
			'누카타베',
			'額田部',
			'Empress Suiko',
			'Suiko',
			'스이코',
			'스이코 천황',
			'推古',
			'the first eastern empress'
		]
	},
	{
		id: 'tenji',
		family: [{ id: 'saimei', role: 'Mother' }, { id: 'kotoku', role: 'Uncle' }],
		gender: 'm',
		avatar: '/ch_tenji_prince.png',
		name: 'The Eastern Prince',
		korean: '덴지 천황',
		epithet: 'The Eastern Prince',
		kingdom: 'yamato',
		born: 626,
		died: 672,
		tagline: 'Sent forty thousand men to the White River and lost them.',
		quote: "Watch western fires. Steal only the heat you need.",
		voice:
			'Cool and exact; asks the price before anyone has finished the request, and keeps the answer on a separate sheet. Polite to his mother, dry with everyone else. Korean: clipped 존댓말 to the empress, level 하오체 to envoys.',
		events: [
			{ year: 647, label: 'Sits the Eastern Court as prince while Chunchu is received.' },
			{ year: 661, label: 'Takes up his mother’s war for Baekje.' },
			{ year: 663, label: 'The fleet burns at Bekgang; the East turns inward.' }
		],
		stages: [
			{
				id: 'prince',
				until: 668,
				name: 'Kazuraki',
				korean: '카즈라키',
				hanja: '葛城',
				title: 'Crown Prince of the East',
				titleKo: '태자',
				label: 'As prince',
				avatar: '/ch_tenji_prince.png'
			},
			{
				id: 'emperor',
				from: 668,
				name: 'Emperor Tenji',
				korean: '덴지 천황',
				title: 'Emperor of the East',
				titleKo: '천황',
				label: 'As emperor',
				avatar: '/ch_tenji.png'
			}
		],
		career: [
			{ title: 'Crown Prince', korean: '태자', hanja: '太子', org: 'nation-yamato', to: 668 },
			{ title: 'Emperor', korean: '천황', hanja: '天皇', org: 'nation-yamato', from: 668 }
		],
		aliases: [
			'Kazuraki',
			'카즈라키',
			'葛城',
			'Emperor Tenji',
			'Naka-no-Ōe',
			'Tenji',
			'the eastern prince',
			'The Eastern Prince'
		]
	},
	{
		id: 'kuromaro',
		gender: 'm',
		name: 'The Eastern Scholar',
		korean: '다카무코노 구로마로',
		kingdom: 'yamato',
		died: 654,
		tagline: 'the East’s scholar of the continent, Chunchu’s host in the East.',
		quote: "Guide a guest who will outgrow guidance.",
		aliases: ['Takamuko no Kuromaro', 'Kuromaro', 'the eastern scholar', 'The Eastern Scholar']
	},
	{
		id: 'takutsu',
		gender: 'm',
		avatar: '/ch_echi.png',
		stages: [
			{
				id: 'portrait',
				lookOnly: true,
				label: 'Unarmoured',
				avatar: '/ch_takutsu.png'
			}
		],
		name: 'Echi no Takutsu',
		korean: '에치노 다쿠쓰',
		kingdom: 'yamato',
		died: 663,
		tagline: 'Died at the White River shouting Kudara’s name.',
		quote: "Loyalty does not ask whose map you die on.",
		voice:
			'Plain-spoken and unbending; says exactly what he means in few calm words, never jokes, reads tide and ground before men, and his sincerity embarrasses the cynics around him. Korean: steady 하오체; Eastern subtitle layer.',
		events: [
			{ year: 647, label: 'Cuts a Silla prince loose on the south coast.' },
			{ year: 663, label: 'Falls at Bekgang crying “Long live Kudara!”' }
		],
		aliases: ['Echi no Takutsu', 'Takutsu']
	},
	{
		id: 'abe',
		gender: 'm',
		avatar: '/ch_abe.png',
		name: 'Abe no Hirafu',
		korean: '아베노 히라부',
		hanja: '阿倍比羅夫',
		kingdom: 'yamato',
		tagline: 'the East’s admiral of the cold north, sent west as rear general for Baekje.',
		quote: 'I have sailed the cold sea. The western one is only warmer.',
		voice:
			'Loud, physical, laughs into the wind; a sailor who measures everything against the cold northern sea and thinks courage is mostly a matter of going first. Short shouted sentences on deck, blunt jokes at the table, no patience for weather signs. Korean: rough 하오체 to a king, plain 반말 shouted at his own crews.',
		events: [
			{ year: 647, label: 'Pulls a Silla prince off a south-coast fire.' },
			{ year: 658, label: 'Sails north with a hundred and eighty ships against the Emishi.' },
			{ year: 660, label: 'Fights the Mishihase on the northern coast.' },
			{ year: 661, label: 'Named rear general of the fleet raised to restore Baekje.' },
			{ year: 664, label: 'Holds Tsukushi against a western counterstroke that never comes.' }
		],
		career: [
			{ title: 'Governor of Koshi', korean: '고시 국수', hanja: '越國守', org: 'nation-yamato', to: 661 },
			{ title: 'Rear General', korean: '후장군', hanja: '後將軍', org: 'nation-yamato', from: 661, to: 663 },
			{ title: 'Governor of Tsukushi', korean: '쓰쿠시 대재', hanja: '筑紫大宰帥', org: 'nation-yamato', from: 664 }
		],
		aliases: ['Abe no Hirafu', 'Hirafu', 'Abe']
	},
	{
		id: 'tibetan-envoy',
		gender: 'm',
		avatar: '/ch_tibetan.png',
		name: 'Tibetan Envoy',
		korean: '토번 사신',
		kingdom: 'other',
		tagline: 'Speaks for a Tsenpo who finished gathering the plateau.',
		quote: 'Gather the water first.',
		voice:
			'Plain, dry, weather-report sentences. No poetry. He explains unification the way a drover explains a pass: first the herd, then the spears. Proud and triumphant without boasting, because he sees no one to boast to: his lord has just finished the work, and he cannot imagine the plateau being the one surprised. Encourages Chunchu warmly. Korean: blunt 하오체.',
		events: [
			{
				year: 648,
				label: 'In Chang’an, tells Chunchu how the Tsenpo united the plateau and won a bride from the emperor’s own house, and that no army frightens the plateau.'
			}
		],
		aliases: ['Tibetan Envoy', '토번 사신', 'Tubo envoy']
	},
	{
		id: 'persian-envoy',
		gender: 'm',
		avatar: '/ch_persian.png',
		name: 'Persian Envoy',
		korean: '파사 사신',
		kingdom: 'other',
		tagline: 'Carries a letter ten winters old, and a strip of his mother’s carpet.',
		quote: 'Leave one thread wrong.',
		voice:
			'Quiet, unfinished, the politeness of a court that is running out of road. The wisest of the three at the table and the one who says least: he warns against pride and against despair in the same breath, and teaches with an object (the carpet strip with its one wrong thread), never a speech. Dry about his own misfortune, gently dry about the Roman. Korean: careful 하십시오체 that frays.',
		events: [
			{
				year: 648,
				label: 'In Chang’an, tells Chunchu that nothing on earth is finished, and shows him the one wrong thread in his mother’s carpet.'
			}
		],
		aliases: ['Persian Envoy', '파사 사신', 'Sasanian envoy']
	},
	{
		id: 'roman-envoy',
		gender: 'm',
		name: 'Roman Envoy',
		korean: '로마 사신',
		kingdom: 'other',
		tagline: 'Speaks for the half of Rome that is still Rome, and will tell you about the other half.',
		quote: 'Sleep near a door.',
		voice:
			'Grand, exact and contemptuous: a man who has been shown to the wrong seat all his life and has a reason for each. Full sentences, legal in their symmetry, with a cold joke at the end of each. He despises the peoples who took the old half of Rome (savage, illiterate, pathetic) and is blind to how his own pride rhymes with theirs. His one lesson is that an ally is a man who has not yet found it profitable to turn; he says it as a fact of weather. Korean: clipped, haughty 하오체.',
		events: [
			{
				year: 648,
				label: 'In Chang’an, tells Chunchu how Rome hired its barbarians and lost half a country, and to trust no ally all the way.'
			}
		],
		aliases: ['Roman Envoy', '로마 사신', 'Fulin envoy', 'Eastern Roman envoy', '불름 사신']
	},
	{
		id: 'hayato-chief',
		gender: 'm',
		avatar: '/ch_hayato_1.png',
		name: 'The Falcon Chief',
		korean: '하야토 추장',
		kingdom: 'yamato',
		tagline: 'Wears the bird. Does not speak the court’s tongue.',
		quote: 'Apuy.',
		voice:
			'The south tongue only. On the page his lines are the sound, not a translation. He understands fire, guests, and when a sword is closer than a custom.',
		arc: 'Chief of a falcon house on the south coast. In 647 a Silla prince washes up speaking the capital’s language, and the chief hears weather. He piles green wood. A loud man from the north coast disagrees.',
		events: [{ year: 647, label: 'Takes a shipwrecked Silla prince. Does not get to light him.' }],
		aliases: ['The Falcon Chief', '하야토 추장']
	},
	{
		id: 'hayato-spear',
		gender: 'm',
		avatar: '/ch_hayato_2.png',
		name: 'The Falcon',
		korean: '하야토 전사',
		kingdom: 'yamato',
		tagline: 'Falcons on his chest, and a word for fire.',
		quote: 'Tau.',
		voice:
			'The south tongue only. Short, amused, not cruel. He repeats a word until the foreigner almost has it, then takes him by the elbow.',
		arc: 'A falcon warrior of the south coast. He is the one who answers Chunchu, in a language the court does not use and the prince does not know.',
		events: [{ year: 647, label: 'Answers a Silla prince with a word the prince cannot spend.' }],
		aliases: ['The Falcon', '하야토 전사']
	},
	{
		id: 'kumaso-elder',
		gender: 'm',
		name: 'The Bear',
		korean: '구마소 어른',
		kingdom: 'yamato',
		tagline: 'Votes for fire. The green wood refuses him.',
		quote: 'Apuy.',
		voice: 'The same south tongue as the falcon houses. One word, and he means the pile.',
		arc: 'An elder of a bear house that still shares the south coast with the falcon people. He sees a blue smear on the sky and a man the sea dropped, and he reaches for the old answer.',
		events: [{ year: 647, label: 'Piles green wood for a foreigner. The wood will not catch.' }],
		aliases: ['The Bear', '구마소 어른']
	},
	{
		id: 'gungye',
		gender: 'm',
		avatar: '/ch_gung_ye.png',
		name: 'Gung Ye',
		korean: '궁예',
		hanja: '弓裔',
		kingdom: 'other',
		color: '#1c1a17',
		born: 869,
		died: 918,
		tagline: 'One eye covered. He borrows a hundred men and forgets to bring them back.',
		quote: 'They were.',
		voice:
			'Quiet, and then the sentence turns. Polite to a patron exactly until he is finished being a patron. When the hall is his he speaks as if the room already agreed. Korean: 합쇼체 to Yang Gil, 반말 the moment the army is his.',
		nature:
			'Bald. A gold patch on the one eye he has left. Blue robe, a red sash with gold dragons, a staff with a gold finial. He talks to the room the way other men talk to a hill.',
		ideology: 'Millenarian claimant',
		ideologyNote:
			'Wonhyo’s One Mind has already won the street. Gung Ye does not argue with it. He sits down in the waiting and says the man is him.',
		arc: 'A Silla-born monk with one eye. He leaves a captain who will not look at him, borrows a hundred men from Yang Gil, and does not bring them back. He calls the old northern kingdom back, renames it, and puts a gold patch over the eye. The country is already Wonhyo’s. The huts are dark. The streets are waiting for a man, and he tells the hall the man is him. One night the gate at Cheorwon opens from the inside.',
		events: [
			{ year: 901, label: 'Founds Tebong (Later Goguryeo) at Songak.' },
			{ year: 918, label: 'Overthrown and killed by his generals.' }
		],
		career: [
			{ title: 'King of Tebong', korean: '태봉왕', hanja: '泰封王', from: 901, to: 918 }
		],
		sobriquets: ['One-Eye', '애꾸', 'the Monk', '중', 'Iron Plain', '철원'],
		aliases: ['Gung Ye', 'Gungye', '궁예', '弓裔', 'One-Eye', 'the Monk', 'Sunjong', '선종', '善宗']
	},
	{
		id: 'yesikjin',
		gender: 'm',
		name: 'Ye Sikjin',
		korean: '예식진',
		hanja: '禰寔進',
		kingdom: 'baekje',
		born: 615,
		died: 672,
		tagline: 'The guardian of Bear Fortress who handed his king to the West.',
		quote: "Serving is not the same as believing.",
		voice:
			'A provincial lord: literal, polite, careful with numbers and seats. He agrees with everyone in the room and commits to nothing aloud; what he decides, he does without announcing it. Korean: courteous 하십시오체 upward, short 하게체 to his own men.',
		arc: 'His tomb epitaph, dug up in Luoyang in 2006, confirmed what the histories implied: the man sheltering Euija at Ungjin surrendered him. He died the Western general.',
		events: [{ year: 660, label: 'Surrenders Euija at Bear Fortress.' }],
		aliases: ['Ye Sikjin']
	},
	{
		id: 'yegun',
		gender: 'm',
		name: 'Ye Gun',
		korean: '예군',
		hanja: '禰軍',
		kingdom: 'baekje',
		born: 613,
		died: 678,
		tagline: 'Ye Sikjin’s elder brother, who went out to look at the weather and came back dry.',
		quote: 'Depends on the room.',
		voice:
			'The family’s smooth talker. Reports what powerful men said as if it were weather, asks short questions, never says what he wants. Korean: easy 반말 to his younger brother, polished 하십시오체 to rank.',
		arc: 'The elder Ye brother. He carries the West question into Bear Fortress and his brother answers it. Afterwards the West send him back east as their envoy, to the East and to Silla, wearing their silk. His epitaph says he saw the moment.',
		events: [{ year: 660, label: 'Walks into the king’s room at Bear Fortress with his brother.' }],
		aliases: ['Ye Gun']
	},
	{
		id: 'munsa',
		gender: 'm',
		name: 'Buyeo Munsa',
		korean: '부여문사',
		hanja: '扶餘文思',
		kingdom: 'baekje',
		clan: 'clan-buyeo',
		title: 'Son of Crown Prince Yung',
		tagline: 'Looked at the size of the Western camp and climbed down the wall on a rope.',
		quote: 'A king who runs leaves an uncle behind.',
		arc: 'Yung’s son, left in Sabi when Euija runs for Bear Fortress. When his uncle Tae declares himself king the next morning, Munsa does the arithmetic: a king who runs leaves behind an uncle who will kill whoever opened the gate. He climbs down the wall on a rope with his household, and half the city follows him down it. He fights for no one afterwards. Invention: the Red Fowl takes him to the White River, and he watches the river’s keeper hauled out dead on the gravel. He changed sides with a clear head, and he is sorry about the dragon.',
		events: [
			{ year: 660, label: 'Climbs down the wall of Sabi and goes over to the West.' },
			{ year: 660, label: 'Stands beside the Red Fowl when the fish-dragon of the White River is landed, and mourns it.' }
		],
		aliases: ['Munsa', 'Buyeo Munsa']
	},
	{
		id: 'yumjong',
		gender: 'm',
		avatar: '/ch_yumjong.png',
		name: 'Yumjong',
		korean: '염종',
		hanja: '染宗',
		kingdom: 'silla',
		died: 647,
		tagline: 'Bidam’s fellow conspirator at the Fortress of Radiance — the quieter name on the banner.',
		quote: 'Rebellion needs two names. Be the quieter one.',
		events: [
			{ year: 647, label: 'Taken on the east road on Chunchu’s order, questioned in a cellar, and sent back to Radiance.' },
			{ year: 647, label: 'On the eighth night disobeys Bidam, waylays Yushin at the outer ditch, and dies on his sword.' }
		],
		aliases: ['Yumjong', 'Yeomjong']
	},
	{
		id: 'gusesa',
		gender: 'm',
		avatar: '/ch_commander_1.png',
		name: 'Yeon Gusesa',
		korean: '연구세사',
		title: 'Grand Commander (막리지) of Goguryeo',
		kingdom: 'goguryeo',
		tribe: 'central',
		died: 642,
		tagline: 'Stone Haetae of Goryeo — Grand Commander (막리지), a distant Yeon cousin who chose the king over the clan, first to name Gesomun traitor.',
		clan: 'clan-yeon',
		ideology: 'Royalist accommodationist',
		ideologyNote: 'The king’s man first and a Yeon second: tribute, order and the palace door over clan loyalty.',
		quote: "A Yeon name is already a warning.",
		nature: 'Chairs the Summit like a feast: soft voice, hard arithmetic — the 막리지 as first sword, sitting the Central seat. Tells his nephew to sit down — and is the first mouth to set the word traitor on Yeon’s name. Treats alarms as youthful noise until the noise becomes a massacre. Kin to the Yeons by name, third cousin if anyone counts; he comes in by the king’s door and eats at the palace when the clan eats at the old house.',
		voice:
			'Mild, courtly and warm, a feast host doing sums. Calls Gesomun nephew as a courtesy and a leash, speaks for His Majesty without being asked, and never raises his voice because the room always lowers its own. Korean: standard court speech, 하게체 to juniors, no dialect.',
		blade: 'Grand Commander Blade (막리지검) — haetae carved beneath the crow stamp; the Summit’s first chair, not a fifth crow.',
		swordImage: '/sword_crow.png',
		events: [{ year: 642, label: 'Killed at Yeon’s banquet; Grand Commander Blade taken.' }],
		sobriquets: ['Stone Haetae of Goryeo'],
		career: [
			{ title: 'Grand Commander', korean: '막리지', hanja: '莫離支', org: 'highsummit', to: 642, note: 'Sits the horse ka’s central 부 as first sword' }
		],
		aliases: [
			'Yeon Gusesa',
			'Gusesa',
			'Grand Commander',
			'막리지',
			'Central Commander',
			'Stone Haetae of Goryeo'
		]
	},
	{
		id: 'yeonjayu',
		gender: 'm',
		avatar: '/ch_yeon_jayu.png',
		name: 'Yeon Jayu',
		korean: '연자유',
		hanja: '淵子遊',
		title: 'Grand Commander (막리지) of Goguryeo',
		kingdom: 'goguryeo',
		born: 520,
		bornInvented: true,
		bornApprox: true,
		died: 605,
		diedInvented: true,
		clan: 'clan-yeon',
		tagline: 'The bald crow who held the first chair, and left his grandson a staff instead of a speech.',
		quote: 'A wall is a promise. Keep it.',
		voice:
			'Older and shorter than his son: one order, then silence. Korean: low 반말, never a lecture.',
		arc: 'Gesomun’s great-grandfather. He sat the Grand Command when the West still sent tribute-missions instead of armies, kept the eastern crow chair in the family, and died in the armour he would not take off. The Namseng epitaph names him in one breath with Taejo: both Makriji. Taejo learned to say half of what he thinks from a man who said even less.',
		events: [{ label: 'Holds the Grand Command; the epitaph of Yeon Namseng names him beside Taejo.' }],
		career: [{ title: 'Grand Commander', korean: '막리지', hanja: '莫離支', org: 'highsummit' }],
		family: [{ id: 'yeontaejo', role: 'Son' }],
		aliases: ['Yeon Jayu', 'Jayu', '연자유', '淵子遊']
	},
	{
		id: 'yeontaejo',
		gender: 'm',
		avatar: '/ch_yeon_taejo.png',
		name: 'Yeon Tejo',
		korean: '연태조',
		hanja: '淵太祚',
		title: 'Grand Commander (막리지), then Eastern Commander (대가)',
		kingdom: 'goguryeo',
		born: 562,
		bornInvented: true,
		bornApprox: true,
		died: 641,
		diedInvented: true,
		clan: 'clan-yeon',
		tagline: 'The old crow of the east, who read the Nangbi report three times because nobody else in Pyongyang read it once.',
		quote: 'Say half of what you think.',
		voice:
			'An old general who has outlived his patience with committees. Slow, plain and dry; short commands, then one long tired sentence when something matters. He never raises his voice to his son, and he is the only person Gesomun lets interrupt him. Korean: 반말 to his son, unhurried and low.',
		arc: 'Gesomun’s father. He fought the West at the Great River and came home with a banner under his arm, then held the Grand Command in Pyongyang for twelve years while the Summit argued about granaries. His son grew up in the big house below the palace hill, watching him come home from the chamber in silence. When the Nangbi report reaches the capital in 629 he is the only man who reads it as a warning, and the first time Gesomun sees him afraid of anything is over a banner captain named Kim Yushin. He hands the chair to Gusesa, a distant cousin who has become the king’s man, and goes home to the Eastern Command, too old by 634 to ride to the Summit, so the son goes in his place with his seal. In the winter of 641 he rides to Pyongyang one last time, through the snow, to ask the Summit to seat his son in the East; the commanders refuse, and he dies that night in the big house below the palace hill. Dosuryu carries the news. The feast that celebrates his son becoming Eastern Commander is the one nobody leaves.',
		events: [
			{ year: 612, label: 'Fights the West at the Great River.' },
			{ year: 629, label: 'As Grand Commander, warns his son about Kim Yushin after Nangbi.' },
			{ year: 634, label: 'Too old to ride to the Summit; sends Gesomun with his seal.' },
			{ year: 641, label: 'Rides to Pyongyang to ask for his son’s seal; refused, dies that night.' }
		],
		career: [
			{ title: 'Grand Commander', korean: '막리지', hanja: '莫離支', org: 'highsummit', from: 619, to: 631 },
			{ title: 'Eastern Commander', korean: '대가', hanja: '大加', org: 'highsummit', from: 631, to: 642 }
		],
		family: [
			{ id: 'yeonjayu', role: 'Father' },
			{ id: 'gesomun', role: 'Son' }
		],
		aliases: ['Yeon Taejo', 'Taejo']
	},
	{
		id: 'leegaesa',
		gender: 'm',
		name: 'Lee Gesa',
		korean: '이가사',
		kingdom: 'goguryeo',
		died: 642,
		tagline: 'The Summit’s mouth the day the word traitor was first set on Yeon’s name; he dies at the banquet with it in his mouth.',
		blade: 'Clerk’s Crow Blade (서기 오도) — worn because the rules say so; ink on the grip, never drawn.',
		swordImage: '/sword_crow.png',
		events: [{ year: 642, label: 'Dies at Yeon’s banquet — “Traitor…!”; his blade is the fourth Yeon takes.' }],
		aliases: ['Lee Gaesa', '이가사']
	},
	{
		id: 'northcmd',
		gender: 'm',
		avatar: '/ch_commander_2.png',
		name: 'Myunglim Ul',
		korean: '명림울',
		hanja: '明臨',
		seal: '明臨',
		title: 'Northern Commander',
		kingdom: 'goguryeo',
		tribe: 'north',
		died: 642,
		tagline: 'Holds the steppe edge against the Khitans. Wants horses, not poems about Samhan.',
		ideology: 'Regional military hardliner',
		ideologyNote: 'March command as ideology — the frontier’s veto on capital softness.',
		quote: "Stop counting remounts. Start counting winters.",
		nature: 'Blunt frontier arithmetic. Twenty winters against the Khitans, who steal his horses and sell them back. Sexually confident in the soldier’s way — present, not performative — and allergic to southern romance when his villages are burning.',
		voice:
			'Blunt, loud and practical: horses, salt, winters, numbers. Crude jokes, no patience for speeches. Korean: 평안 반말 among the commanders, stiff 하옵니다 to the king.',
		blade: 'Northern Crow Blade (북방 오도) — nicks in the edge from Khitan bridles.',
		swordImage: '/sword_crow.png',
		events: [{ year: 642, label: 'Killed at Yeon’s banquet; Northern Crow Blade taken.' }],
		career: [
			{ title: 'Northern Commander', korean: '대가', hanja: '大加', org: 'highsummit', to: 642, note: 'Dog ka’s northern 부' }
		],
		aliases: ['Myunglim Ul', 'Go Ul', 'Northern Commander', 'the Northern Commander', '명림울', '고울', '明臨']
	},
	{
		id: 'southcmd',
		gender: 'm',
		avatar: '/ch_commander_3.png',
		name: 'Yu Deha',
		korean: '유대하',
		hanja: '劉',
		seal: '劉',
		title: 'Southern Commander',
		kingdom: 'goguryeo',
		tribe: 'south',
		died: 642,
		tagline: 'Fights Baekje with one hand and Silla with the other; the king’s favourite, because the king wants both.',
		ideology: 'Regional military pragmatist',
		ideologyNote: 'Southern command calculus — hold, trade, survive.',
		quote: "Send the levy — or stop naming Samhan.",
		nature: 'Competitive, sharp-tongued, sure of his own front. Treats Eastern tribal fighting as easy work and never forgives a room that starves his border for a slogan.',
		voice:
			'Sharp, competitive and quick: needles the other fronts, flatters the king in one line and asks for men in the next. Korean: 하오체 to the commanders, 하옵니다 to the king.',
		blade: 'Southern Crow Blade (남방 오도) — grip worn smooth against Yushin’s passes.',
		swordImage: '/sword_crow.png',
		events: [{ year: 642, label: 'Killed at Yeon’s banquet; Southern Crow Blade taken.' }],
		career: [
			{ title: 'Southern Commander', korean: '대가', hanja: '大加', org: 'highsummit', to: 642, note: 'Pig ka’s southern 부' }
		],
		aliases: ['Yu Deha', 'Son Deha', 'Son Daeha', 'Southern Commander', 'the Southern Commander', '유대하', '손대하', '劉']
	},
	{
		id: 'westcmd',
		gender: 'm',
		avatar: '/ch_commander_4.png',
		name: 'Wang Humsong',
		korean: '왕흠송',
		hanja: '王',
		seal: '王',
		title: 'Western Commander',
		kingdom: 'goguryeo',
		tribe: 'west',
		died: 642,
		tagline: 'Has held the Liao against the Han all his life, mostly by not starting anything.',
		ideology: 'Regional military balancer',
		ideologyNote: 'Western march as hinge between tribute and defiance.',
		quote: "Strip the west, and you gift the Tang a road.",
		nature: 'Cautious about the Second Emperor without sharing Yeon’s urgency. Wants resources, not prophecies — and will not strip the Liao for a king’s peninsula dream.',
		voice:
			'Cautious and material: timber, iron and roads, not prophecies. Korean: 하오체.',
		blade: 'Western Crow Blade (서방 오도) — Liao timber-oil in the scabbard.',
		swordImage: '/sword_crow.png',
		events: [{ year: 642, label: 'Killed at Yeon’s banquet; Western Crow Blade taken.' }],
		career: [
			{ title: 'Western Commander', korean: '대가', hanja: '大加', org: 'highsummit', to: 642, note: 'Cow ka’s western 부' }
		],
		aliases: ['Wang Humsong', 'Go Humsong', 'Go Heumsong', 'Western Commander', 'the Western Commander', '왕흠송', '고흠송', '王']
	},
	{
		id: 'dosuryu',
		gender: 'm',
		avatar: '/ch_dosuryu.png',
		name: 'Yeon Soryu',
		korean: '연소류',
		kingdom: 'goguryeo',
		title: 'Chancellor (대대로) under the Supreme Commander',
		clan: 'clan-yeon',
		tagline: 'Old Yeon friend — Chancellor after the massacre; issues the minutes the swords already wrote.',
		ideology: 'Hardline Yeon lieutenant',
		ideologyNote: 'Coups and grudges as executable policy — then proceduralised.',
		quote: 'Retrospective minutes. The best kind. They agree with what has already happened.',
		arc: 'Survives by being useful and honest in a language Yeon still understands. After the massacre he is seated as Chancellor (대대로) beside the new Supreme Commander (대막리지) — the smile that explains the sword was inevitable. When Yeon stops listening, the title remains and the friendship does not.',
		nature: 'An old friend of the Yeon house from before Gesomun’s fame. Yes-Minister talent in a red court: force first, stationery after. The High Summit may still “consult”; his minutes will show it already agreed.',
		voice:
			'The old family friend: familiar, scolding, teasing; he has held Gesomun by the scruff since boyhood and talks like it. Korean: 반말 to Gesomun, 하오체 when he is formal on purpose.',
		career: [
			{ title: 'Chancellor', korean: '대대로', hanja: '大對盧', org: 'highsummit', from: 642 }
		],
		aliases: ['Yeon Soryu', 'Soryu', 'Dosuryu', 'Chancellor', '연소류', '도수류', '대대로', 'Grand Herald']
	},
	{
		id: 'jungto',
		name: 'Yeon Jungto',
		korean: '연정토',
		hanja: '淵淨土',
		avatar: '/ch_yeon_jungto.png',
		kingdom: 'goguryeo',
		clan: 'clan-yeon',
		gender: 'm',
		tagline: 'Gesomun’s brother — raised Yeon Namgun and Yeon Namsan softer than the heir could afford.',
		quote: 'Keep the seal warm for the house.',
		nature: 'Uncle-politics: warmth with an exit. Loves the younger nephews enough to spoil them; loves survival enough to take twelve cities to Silla.',
		arc: 'While Gesomun drills Yeon Namseng as a second self, Jungto and his sister Sooyoung raise Yeon Namgun and Yeon Namsan in a hall where supper is allowed to be supper. After Yeon’s death that gentler house becomes a rumour the messengers can poison. In 666 he surrenders his southern territory to Silla — the uncle who taught softness choosing a soft landing. His son Ansung will later be pulled off a net on Saya Island and crowned for a revival that eats its own general.',
		events: [
			{ label: 'Raises Yeon Namgun and Yeon Namsan with his sister Sooyoung while Gesomun keeps Namseng.' },
			{ year: 666, label: 'Surrenders his southern territory to Silla.' }
		],
		family: [
			{ id: 'gesomun', role: 'Brother' },
			{ id: 'sooyoung', role: 'Sister' },
			{ id: 'ansung', role: 'Son' }
		],
		aliases: ['Yeon Jungto', 'Jungto']
	},
	{
		id: 'mojam',
		gender: 'm',
		avatar: '/ch_mojam.png',
		name: 'Gum Mojam',
		korean: '검모잠',
		hanja: '劍牟岑',
		title: 'Daehyeong of Surim',
		kingdom: 'goguryeo',
		clan: 'clan-go',
		born: 620,
		bornInvented: true,
		bornApprox: true,
		died: 670,
		tagline: 'The flag of the Goryeo Revival — until the royal he crowned has him killed.',
		quote: 'A kingdom that will not fight for its graves is already a district.',
		voice:
			'Loud, short, soldier. He names the river and the graves and does not wait for applause. Korean: 하오체 that sounds like an order, 반말 when he is tired of princes.',
		nature:
			'A Surim daehyeong who refuses the Protectorate. He kills Tang clerks, gathers refugees, finds a royal on an island, and dies in his own tent when that royal chooses four thousand living households over four hundred years of buried kings.',
		arc: 'After Pyongyang falls he raises the Goryeo Revival Army south of the Taedong, finds Ansung mending nets on Saya Island, crowns him at Hanseong, asks Silla for aid — and is murdered in camp when Ansung decides the living must go south.',
		events: [
			{ year: 668, label: 'Gathers survivors at Surim; kills Tang officials; moves south of the Pae.' },
			{ year: 670, label: 'Crowns Ansung at Hanseong; asks Silla for aid.' },
			{ year: 670, label: 'Killed in his tent on Ansung’s order.' }
		],
		family: [],
		career: [
			{ title: 'Daehyeong', korean: '대형', hanja: '大兄', org: 'nation-goguryeo', from: 650, to: 668 },
			{ title: 'General of the Revival', korean: '장군', org: 'goryeolegion', from: 668, to: 670 }
		],
		aliases: ['Gum Mojam', 'Geomojam', 'Mojam', '검모잠', '劍牟岑']
	},
	{
		id: 'ansung',
		gender: 'm',
		avatar: '/ch_ansung.png',
		name: 'Go Ansung',
		korean: '고안승',
		hanja: '高安勝',
		title: 'King of Bodeok',
		kingdom: 'goguryeo',
		clan: 'clan-go',
		clans: ['clan-yeon'],
		clanBy: { 'clan-yeon': 'blood' }, // through his father
		born: 640,
		bornInvented: true,
		bornApprox: true,
		tagline: 'The royal on Saya Island — crowned for a revival, kept for a fiction inside Silla.',
		quote: 'The kings in the ground can wait. The four thousand on the bank cannot.',
		voice:
			'Quiet until he is not. He asks the practical question and then does the ugly thing. Korean: soft 하오체 that hardens when he chooses the living.',
		nature:
			'Yeon Jungto’s son, pulled off a fishing net and told he is a king. He lets Mojam build the army, then kills Mojam when the Western pressure makes the graves-or-households choice real — and takes the households into Silla as Bodeokguk.',
		arc: 'Found on Saya Island mending nets. Crowned at Hanseong by Gum Mojam. Invested by Munmu as King of Goguryeo. Murders his general, leads four thousand households south, and becomes King of Bodeok at Geummajeo — a useful Goguryeo still standing inside Silla.',
		events: [
			{ year: 670, label: 'Found on Saya Island; crowned at Hanseong by Mojam.' },
			{ year: 670, label: 'Munmu invests him; Tang pressure mounts.' },
			{ year: 670, label: 'Has Mojam killed; leads four thousand households into Silla.' },
			{ year: 674, label: 'Settled as King of Bodeok at Geummajeo.' }
		],
		family: [
			{ id: 'jungto', role: 'Father' },
			{ id: 'mojam', role: 'General' }
		],
		career: [
			{ title: 'King of Goguryeo (revival)', korean: '고구려왕', org: 'goryeolegion', from: 670, to: 674 },
			{ title: 'King of Bodeok', korean: '보덕왕', hanja: '報德國王', org: 'nation-silla', from: 674 }
		],
		aliases: ['Go Ansung', 'Go Anseung', 'Ansung', 'Anseung', '고안승', '安勝', '보덕왕']
	},
	{
		id: 'goyunmu',
		gender: 'm',
		name: 'Go Yunmu',
		korean: '고연무',
		hanja: '高延武',
		kingdom: 'goguryeo',
		tagline: 'The captain who crossed the Amnok with twenty thousand.',
		quote: 'The river is a road if you do not stop to name it.',
		arc: 'A Goguryeo captain after Pyongyang. In the spring of 670 he and Seol Oyu take twenty thousand across the Amnok and hit the Tang border. The chronicle files him with the Goryeo Royal Legion, beside Ansung and Gum Mojam.',
		events: [{ year: 670, label: 'Crosses the Amnok with Seol Oyu and twenty thousand.' }],
		aliases: ['Go Yunmu', 'Go Yeonmu', 'Go Yeon-mu', '고연무', '高延武']
	},
	{
		id: 'sooyoung',
		name: 'Yeon Sooyoung',
		korean: '연수영',
		avatar: '/ch_yeon_sooyoung.png',
		kingdom: 'goguryeo',
		gender: 'f',
		clan: 'clan-yeon',
		tagline: 'Gesomun and Jungto’s sister — the aunt who fed Yeon Namgun and Yeon Namsan when Gesomun only fed the heir rules.',
		quote: 'A boy can learn a blade after supper. He cannot unlearn hunger.',
		nature: 'Practical tenderness. Corrects posture less than Gesomun; corrects cruelty more.',
		arc: 'Sister to Gesomun and Jungto — a Yeon by blood, third of the three siblings. With her brother Jungto she raises the two younger Yeon sons — Yeon Namgun and Yeon Namsan — while Namseng stays under Gesomun’s strict roof. The split households look like logistics until messengers arrive with opposite death-wishes — then it looks like destiny with a return address nobody writes down.',
		binyeo: 'Warm copper pin — aunt-metal, not banner gold.',
		events: [{ label: 'Raises Yeon Namgun and Yeon Namsan beside Jungto’s southern hall.' }],
		family: [
			{ id: 'gesomun', role: 'Brother' },
			{ id: 'jungto', role: 'Brother' },
			{ id: 'namgun', role: 'Ward' },
			{ id: 'namsan', role: 'Ward' }
		],
		aliases: ['Yeon Sooyoung', 'Lady Sooyoung', 'Sooyoung', 'Suyoung', '수영', '연수영']
	},
	{
		id: 'shinsung',
		gender: 'm',
		avatar: '/ch_shinsung.png',
		name: 'Shinsung',
		korean: '신성',
		kingdom: 'goguryeo',
		tagline: 'Buddhist aristocracy’s quiet knife — the monk who opened Pyongyang from within.',
		quote: "A gate opens from the inside.",
		voice:
			'A quiet abbot with a very long memory. Courteous, almost gentle, never threatens; he answers questions with small facts about the past (a bell set on the floor, how many years ago) and lets the listener do the arithmetic. Korean: soft, formal 하십시오체.',
		arc: 'Yeon tried to import Tang Taoism partly to starve the monk houses of prestige. The houses waited. When the brothers tore the kingdom, Shinsung opened what no army had opened — and proved Yeon’s fear had been aimed at the right profession.',
		events: [
			{ label: 'Watches Yeon’s Taoist experiment cool the temple halls.' },
			{ year: 668, label: 'Lets the Western army into the fortress.' }
		],
		aliases: ['Shinsung']
	},
	{
		id: 'yuridora',
		gender: 'm',
		avatar: '/ch_yuri_dora.png',
		name: 'Yuri Dora',
		korean: '유리도라',
		kingdom: 'tamla',
		tagline: 'King of the orange island, who keeps the men Baekje cannot kill and tells them stories.',
		quote: 'Tell the story until the mainland listens.',
		voice:
			'The island storyteller: unhurried and wry, starts at the beginning and will not be rushed, and pokes at Gyebek’s silence. Korean: oral-tale 반말 (말하마, -지).',
		arc: 'Collector of stories and castaways. When Gyebek washes up, Yuri Dora pours two cups every night and tells him one of the island’s myths; Gyebek hears them all standing by the door, and by the tribute boat (Tribute) there are none left. The myth episodes themselves (Heaven–Earth King through Kangrim) are told straight by the chronicler, not by Yuri Dora; each ends the next day on the island with the two of them at a chore (the field wall, the butts, Sanbang rock, the kitchen garden, the millet, the crows, the orange boat), Gyebek picking at last night’s tale and Yuri Dora sliding into tonight’s. He sends Gyebek home with one request, Do not forget people, and later bows to Silla and feeds Boksin with the same tide.',
		career: [
			{ title: 'King of Tamla', korean: '왕', hanja: '王', org: 'nation-tamla' }
		],
		aliases: ['Yuri Dora']
	},
	{
		id: 'jinpyung',
		gender: 'm',
		avatar: '/ch_jinpyung.png',
		name: 'King Jinpyung',
		korean: '진평왕',
		hanja: '眞平王',
		title: '26th sovereign of Silla',
		epithet: 'The Father King',
		kingdom: 'silla',
		born: 568,
		bornInvented: true,
		bornApprox: true,
		died: 632,
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Fifty-three years on the throne — and only daughters when the ledger closed.',
		quote: "A kingdom is a ledger. Keep it balanced.",
		voice:
			'Dry, watchful, amused; asks short questions and listens to the whole answer; never raises his voice, because he learned at eleven that the room would rather he didn’t. Korean: royal 하게체, plain 반말 to boys and family.',
		arc: 'Son of Dongnyun, who died when he was four; raised by his uncle Saryun, who tied back his sleeves at night so he would not trip. Crowned at eleven in his uncle’s place because a boy is easier to steer, with Saryun brought in under guard to watch. Longest reign in Silla’s annals. At twenty-six, told by an old palace maid what his uncle did to Dohwa, he went looking for her and found her dying beside his cousin Yongsu; they made up the river-bank story together and he took the boy into the palace, told him in a small room that they were cousins, and gave the palace his mother’s nickname, Bihyung, so nobody would hear the sutra name. At family suppers he threatened to marry Chunmyung to the madman to make her eat her fish; in 602 he did it, as a quiet rehabilitation of his uncle’s line (“I can’t give it back a crown. I can give it a princess”). When Suul objected, he asked after Suul’s own daughter and “that Gaya boy,” and the High Councillor lost a sentence. Never told of the Ghost Children, he sent Bihyung after Gildal at the Council’s demand and hugged him in front of the hall when the madman rode the body through the city. Afterwards, when Yongsu tried to confess, he stopped him and asked only whether he would serve for life and whether he loved Chunmyung: “That’s all a clerk needs.” He died old, in his own house, with his name, as his daughter had made Yongsu promise. Kept the peninsula quiet while bone rank hardened into law; when he died without a son, the Harmony Council had to invent a queen rather than admit the covenant was broken.',
		stages: [
			{
				id: 'prince',
				until: 579,
				name: 'Baekjung',
				korean: '백정',
				hanja: '白淨',
				title: 'Son of Dongnyun',
				label: 'As the boy Baekjung'
			}
		],
		events: [
			{ year: 572, label: 'His father Dongnyun dies; his uncle Saryun raises him.' },
			{ year: 579, label: 'Ascends the throne at eleven, the morning after his uncle is carried out.' },
			{ year: 594, label: 'Finds the dying Dohwa and her son Yongsu; brings the boy to the palace and tells him they are cousins.' },
			{ year: 602, label: 'Arranges Chunmyung’s marriage to Bihyung; silences Suul with “that Gaya boy.”' },
			{ year: 632, label: 'Dies after fifty-three years; Sunduk succeeds.' }
		],
		career: [
			{ title: 'King', korean: '진평왕', hanja: '眞平王', org: 'clan-gyeongju-kim', from: 579, to: 632 }
		],
		family: [
			{ id: 'dongnyun', role: 'Father' },
			{ id: 'manho', role: 'Mother' },
			{ id: 'maya', role: 'Wife' },
			{ id: 'baekban', role: 'Brother' },
			{ id: 'gukban', role: 'Brother' },
			{ id: 'sunduk', role: 'Daughter' },
			{ id: 'chunmyung', role: 'Daughter' },
			{ id: 'sunhwa', role: 'Daughter' },
			{ id: 'jinduk', role: 'Niece' }
		],
		aliases: ['King Jinpyung', 'Jinpyung', 'King Jinpyeong', 'Jinpyeong', '眞平王']
	},
	{
		id: 'chunmyung',
		avatar: '/ch_chunmyung.png',
		stages: [
			{
				id: 'young',
				until: 604,
				name: 'Princess Chunmyung',
				title: 'Princess of Silla',
				label: 'Young',
				avatar: '/ch_chunmyung_young.png'
			}
		],
		name: 'Princess Chunmyung',
		korean: '천명공주',
		kingdom: 'silla',
		gender: 'f',
		born: 583,
		bornInvented: true,
		bornApprox: true,
		died: 653,
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Gave up her claim, and gave Silla its greatest king instead.',
		quote: "A throne traded is still a choice.",
		nature:
			'Intelligent and ageing. She reads her son faster than the court does, let his father teach him to count, and has never once been impressed that he got cleverer than her. The crown she gave up is not a subject.',
		voice:
			'Young: sharp, quick, furious about being managed, makes the decision before anyone can make it for her (“Then it’s unanimous. My feet are cold.”). Old: dry, unhurried, a mother who does not ask how you are; short questions, one plain order at the end (“Put your head down.”). Korean: 반말 to Yongsu and Chunchu, 해요체 to her father when she is cross, 하게체 to the court.',
		binyeo: 'Gold amethyst binyeo — purple orb in filigree, violet at the tip; kept in its box, claim and all.',
		binyeoImage: '/bn_chunmyung.png',
		arc: 'At fifteen she decides the madman serving her father’s soup is the most annoying man in Silla. At nineteen her father arranges the match, to bring his uncle’s line back into the house quietly, and introduces them in the garden; Bihyung bows to a tree. She finds him doing the masons’ sums on the Ghost Bridge, meets him there for a month, and one night follows him down the culvert to the Ghost Children. Horrified that they mean to put her father off his chair, she runs to tell him; a girl in a fox mask asks her to say her dead mother’s name when the soldiers come, and she goes back down. She will not help and will not tell, and makes Yongsu promise her father dies old, in his own house, with his name. That is the night the arrangement becomes love. The Council crosses her off without saying her name. When her sister is queen she is ordered, by royal decree, to tell Sunduk everything; she cannot refuse. She tells her son, the night Daeya falls, to stop counting.',
		events: [
			{ year: 598, label: 'Fifteen. Her father threatens to marry her to the madman if she won’t eat her fish.' },
			{ year: 602, label: 'The arranged match; follows Yongsu down the culvert, keeps the Ghost Children’s secret, and makes him promise her father dies old. Marries him, knowing. The Council quietly crosses her off.' },
			{ year: 603, label: 'Mother of Kim Chunchu.' },
			{ year: 632, label: 'Queen Sunduk orders her, by royal decree, to tell the whole Ghost Children story.' },
			{ year: 642, label: 'The night Daeya falls, tells her son to stop counting.' },
			{ year: 653, label: 'Dies beside Yongsu, looking at him, the year their son is named heir.' }
		],
		family: [
			{ id: 'jinpyung', role: 'Father' },
			{ id: 'maya', role: 'Mother' },
			{ id: 'sunhwa', role: 'Sister' },
			{ id: 'sunduk', role: 'Sister' },
			{ id: 'yongsu', role: 'Husband' },
			{ id: 'chunchu', role: 'Son' }
		],
		aliases: ['Princess Chunmyung', 'Chunmyung']
	},
	{
		id: 'sunhwa',
		avatar: '/ch_sunhwa.png',
		name: 'Princess Sunhwa',
		korean: '선화공주',
		hanja: '善花公主',
		kingdom: 'silla',
		gender: 'f',
		born: 580,
		bornInvented: true,
		bornApprox: true,
		clan: 'clan-gyeongju-kim',
		clans: ['clan-buyeo'],
		clanBy: { 'clan-buyeo': 'marriage' },
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Euija’s mother — the Silla princess the Baekje houses never forgave.',
		quote: "A princess can still be a rumor.",
		voice:
			'Eldest, already halfway out the door. Teases without raising her voice. Korean: 반말 to her sisters, 해요체 to her father that sounds like she has already left.',
		arc: 'Daughter of Jinpyung; the Samguk yusa remembers her as the princess Sudong’s song fetched across the river. In this chronicle she is Euija’s mother — Silla blood on a Baekje prince — and that is why the eight houses prefer Queen Satek’s younger son Gyogi, and why Euija waits until thirty for a title that should have been his at twenty.',
		events: [
			{ year: 600, label: 'Legend: Sudong’s song reaches her at the well.' },
			{ year: 601, label: 'Marries King Mu of Baekje in the chronicle’s telling.' },
			{ year: 602, label: 'Bears Euija — the Silla-blooded heir the Satek sleeve will not prefer.' }
		],
		family: [
			{ id: 'jinpyung', role: 'Father' },
			{ id: 'maya', role: 'Mother' },
			{ id: 'chunmyung', role: 'Sister' },
			{ id: 'sunduk', role: 'Sister' },
			{ id: 'kingmu', role: 'Spouse' },
			{ id: 'euija', role: 'Son' }
		],
		aliases: ['Princess Sunhwa', 'Princess Seonhwa', 'Sunhwa', 'Seonhwa', '善花公主', 'Euija’s mother']
	},
	{
		id: 'kingsung',
		gender: 'm',
		avatar: '/ch_sung.png',
		name: 'King Sung',
		korean: '성왕',
		hanja: '聖王',
		epithet: 'The 26th',
		kingdom: 'baekje',
		born: 504,
		bornInvented: true,
		died: 554,
		clan: 'clan-buyeo',
		tagline: 'The sage king of Sabi, who gave his daughter to a friend and marched when the friend started looking like Gaya’s eater.',
		quote: "It went into the marrow. Every time I thought of it.",
		voice:
			'Measured, royal, then suddenly loud when the river is mentioned. He tells stories about Gaya the way other men tell stories about fires. Korean: 하오체 to allies, 하게체 to his captains, 반말 to his daughter.',
		arc: 'Moved the capital to Sabi and rebuilt Baekje’s golden age. After Bald Mountain he gave his daughter to King Jinhung as a gift of friendship, then watched Silla flags go up on the Han while the boy was in her rooms. He had seen Gaya eaten the same way — first the father, then the son — and would not wait to be next. He marched first. Riding at night to his son’s relief, he was caught by a Silla general in a Gaya cone helm, and a stable-slave named Dodo took his head.',
		events: [
			{ year: 538, label: 'Moves the capital to Sabi.' },
			{ year: 551, label: 'Allies with Jinhung at Bald Mountain; gives his daughter.' },
			{ year: 553, label: 'Marches on Gwansan before Silla can finish the Han.' },
			{ year: 554, label: 'Killed at Gwansan Fortress.' }
		],
		family: [{ id: 'sobi', role: 'Daughter' }],
		career: [
			{ title: 'King', korean: '성왕', hanja: '聖王', org: 'nation-baekje', from: 523 }
		],
		aliases: ['King Seong', 'King Sung', '성왕', '聖王']
	},
	{
		id: 'dodo',
		gender: 'm',
		avatar: '/ch_dodo.png',
		name: 'Dodo',
		korean: '도도',
		kingdom: 'silla',
		tagline: 'The slave who beheaded a king, as the rank system watched.',
		quote: "Be the name the record almost forgot — and remain.",
		voice:
			'Quiet, asking, not proud. He asks twice. He does the work. Korean: unfinished 해요체, then nothing.',
		events: [{ year: 554, label: 'Kills King Sung at Gwansan Fortress.' }],
		aliases: ['Dodo']
	},
	{
		id: 'jumong',
		gender: 'm',
		avatar: '/ch_jumong.png',
		objectImage: '/obj_jumong_bow.png',
		object:
			'Crow-bow and quiver — dark-grain recurve with a red-wrapped grip and trailing red tip-ribbons; tan quiver wrapped in red cloud-pattern, dark-red leather caps, red cord knot. The bow Tabal’s hall cannot bend; the same shape later finds a fly’s wing.',
		name: 'Jumong',
		korean: '주몽',
		hanja: '朱蒙',
		epithet: 'The Founder',
		entity: 'god',
		godTier: 'demigod',
		kingdom: 'goguryeo',
		born: -58,
		died: -19,
		clan: 'clan-go',
		title: 'Demigod founder of Goryeo',
		realm: { en: 'Jolbon founding', ko: '졸본' },
		tagline: 'Demigod — the archer who crossed the river on fish and turtles.',
		ideology: 'Founding unifier',
		ideologyNote: 'Mythic state-builder — loyalty forged by exile, bow, and a kingdom that did not exist yet.',
		quote: "From the first look — only you.",
		nature: 'Exile who becomes a maker; Haemosu’s son, and it shows — Jolbon women notice; Sosuno notices them noticing. Fun-loving and laid-back. Tabal puts him on Sosuno’s ledger as a worker; he grins at the ditch while she is stern. He grins when she is mean, answers to big idiot, calls her pretty or sexy like it is weather. After she slips (other bitches) he teases — how long, am I your type — then points at the blush and walks. He will not take the confession back for her; he makes her say what she wants done. Grain room he is the one who has done this; he does not mock the shaking, then he is not nice. Kindness after she hears herself makes her worse. Only turns serious for the bow.',
		voice:
			'Easy and laid-back, a grin in every line until he is scared, and then a little stupid. Short casual sentences, jokes at his own expense, “okay, okay”; he wins arguments by refusing to take them seriously. Korean: 반말 with Sosuno and the boys, 해요체 with strangers, careful 하오체 to the chief.',
		arc: 'Born of a sunbeam and a river god’s daughter, hatched from an egg, hunted by his brothers — demigod enough that the chronicle keeps him among the Gods. He fled south from Deso’s riders with Oi, Mari, and Hyupbo; they split in the pines, and he crossed the river alone on fish and turtles — the three do not arrive with him at Tabal’s hall. At Jolbon he ends the five tribes’ ditch-wars, marries Sosuno, and they vote him first king. Born Hae Jumong of the Buyeo Hae royal line, he lays that name down and takes Go — 고씨 — so the new roof is not a Buyeo branch office. After the cord he learns Oi, Mari, and Hyupbo reached Song Yang’s Pine Kingdom (소나무 나라) and annexes that roof as king, queen on the rail, to get them back. He prays at the Jumong Cavern (국동대혈); dawn breaks and Haemosu unveils the work: build a world of your own. His descendants will make Goryeo the largest kingdom in Samhan. History begins where the egg cracks; mythology only explains the crack.',
		blade: 'Ring-pommel crow bow-knife — three-legged crow scratched into the pommel by a river wife’s hand.',
		events: [
			{ year: -37, label: 'Crosses the river on turtles; founds Goryeo at Jolbon; takes 소나무 나라 to recover Oi, Mari, and Hyupbo.' },
			{ year: -19, label: 'Dies; his son Yuri succeeds him.' }
		],
		career: [
			{ title: 'Voted king of the five tribes', korean: '왕', hanja: '王', org: 'fivetribes', from: -37 },
			{ title: 'King of Goryeo', korean: '왕', hanja: '王', org: 'nation-goguryeo', from: -37 }
		],
		family: [
			{ id: 'haemosu', role: 'Father' },
			{ id: 'yuhwa', role: 'Mother' },
			{ id: 'geumwa', role: 'Foster father' },
			{ id: 'daeso', role: 'Stepbrother' },
			{ id: 'galsa', role: 'Stepbrother' },
			{ id: 'ladyye', role: 'Wife' },
			{ id: 'yuri', role: 'Son' },
			{ id: 'sosuno', role: 'Wife' },
			{ id: 'gwanggaeto', role: 'Descendant' },
			{ id: 'yeongnyu', role: 'Descendant' }
		],
		stages: [
			{
				id: 'exile',
				lookOnly: true,
				title: 'Exile from Buyeo',
				label: 'In exile'
			},
			{
				id: 'king',
				from: -36,
				name: 'King Dongmyung',
				korean: '동명성왕',
				hanja: '東明聖王',
				title: 'First King of Goryeo',
				label: 'As king',
				avatar: '/ch_dongmyung.png'
			}
		],
		aliases: ['Jumong', 'Hae Jumong', '해 주몽', 'Go Jumong', '고 주몽', 'King Jumong', 'Dongmyung', 'Dongmyeong', 'King Dongmyung', 'Bright of the East', '동명왕', '동명성왕', '주몽']
	},
	{
		id: 'onjo',
		gender: 'm',
		avatar: '/ch_onjo.png',
		name: 'Onjo',
		korean: '온조',
		hanja: '溫祚',
		epithet: 'The First',
		kingdom: 'baekje',
		died: 28,
		clan: 'clan-buyeo',
		tagline: 'Jumong’s son — born Go, crowned Buyeo — who went south and named a kingdom for a hundred crossings.',
		quote: "South is also a beginning.",
		nature:
			'Counts sacks. Jokes that die. Notices the furniture first. When he names a country he names it bigger than the hurt, then asks how it sounds. Born Go Onjo — Jumong’s blood, Sosuno’s stepson is Biryu — he lays Go down at Wirye and takes Buyeo so the southern roof is a new start, not a Goguryeo annex.',
		voice:
			'Practical and a little deadpan; his jokes land flat. He notices the furniture first, thinks big when it counts, then asks how it sounds (“Baekje — how does that sound?”). Korean: 반말 to his family.',
		events: [
			{ year: -18, label: 'Founds Baekje at Wirye Fortress.' },
			{ year: -18, label: 'Lays down Go and takes the Buyeo surname for the new start.' }
		],
		career: [
			{ title: 'King', korean: '왕', hanja: '王', org: 'nation-baekje', from: -18 }
		],
		family: [
			{ id: 'jumong', role: 'Father' },
			{ id: 'sosuno', role: 'Mother' },
			{ id: 'biryu', role: 'Elder brother (maternal)' },
			{ id: 'kingmu', role: 'Descendant' },
			{ id: 'gyeonggeunchogo', role: 'Descendant' }
		],
		aliases: ['Onjo', 'Go Onjo', '고 온조', 'Buyeo Onjo', '부여 온조']
	},
	{
		id: 'biryu',
		gender: 'm',
		avatar: '/ch_biryu.png',
		name: 'Biryu',
		korean: '비류',
		kingdom: 'baekje',
		clan: 'clan-buyeo',
		tagline: 'Sosuno’s son from her first marriage — Chose the salt marshes of Michuhol, and regretted it.',
		quote: "Wrong shores still make kingdoms.",
		nature: 'Packs first. Hates speeches. If someone cries he leaves faster. Salt later. Sosuno’s boy from before Jumong — Onjo’s elder by the yard’s count, not by Jumong’s blood.',
		family: [
			{ id: 'utae', role: 'Father' },
			{ id: 'sosuno', role: 'Mother' },
			{ id: 'onjo', role: 'Younger brother (maternal)' }
		],
		aliases: ['Biryu', 'Sosuno’s son']
	},
	{
		id: 'ogan',
		gender: 'm',
		name: 'Ogan',
		korean: '오간',
		hanja: '烏干',
		kingdom: 'baekje',
		title: 'Attendant of Onjo',
		tagline: 'One of two names the record kept from the ten who walked south.',
		quote: 'South is the work. The rest is weather.',
		nature: 'Named, and that is almost all the annal gives him. Walks first among the ten. Counts sacks the way Onjo does. Does not make a speech of the founding.',
		arc: 'Samguk Sagi names two of Onjo’s ten attendants: Ogan and Maryeo. The other eight walk south and vanish into the houses they become. Ogan is the one the record still bothers to write.',
		events: [{ year: -18, label: 'Walks south with Onjo; one of the Ten Attendants at Wirye.' }],
		career: [{ title: 'Attendant', korean: '신하', hanja: '臣', org: 'tenattendants', from: -18 }],
		aliases: ['Ogan', '오간', '烏干']
	},
	{
		id: 'maryeo',
		gender: 'm',
		name: 'Maryeo',
		korean: '마려',
		hanja: '馬黎',
		kingdom: 'baekje',
		title: 'Attendant of Onjo',
		tagline: 'The other named man of the ten — horse in the name, south in the feet.',
		quote: 'If the marsh is wrong, we turn. Not yet.',
		nature: 'The second name the annal kept. Horse-clan ring in the hanja. Walks beside Ogan; does not argue with the count.',
		arc: 'Named with Ogan as Onjo’s attendants at the founding. The Ten Attendants become eight houses; Maryeo is one of two faces the book can still point at.',
		events: [{ year: -18, label: 'Walks south with Onjo; one of the Ten Attendants at Wirye.' }],
		career: [{ title: 'Attendant', korean: '신하', hanja: '臣', org: 'tenattendants', from: -18 }],
		aliases: ['Maryeo', '마려', '馬黎']
	},
	{
		id: 'alpyung',
		gender: 'm',
		name: 'Alpyung',
		korean: '알평',
		hanja: '閼平',
		kingdom: 'silla',
		clan: 'clan-surabol-lee',
		title: 'Chief of Alchun Yangsan-chon · Geupnyang-bu',
		tagline: 'First of the six — the Lee of Alchun who found the egg at Najung.',
		quote: 'Dig where the horse kneels. The country begins in the hole.',
		nature: 'Village chief of Alchun Yangsan-chon (알천 양산촌), head of Geupnyang-bu (급량부). When the white horse bowed and cried at Najung well in Yangsan, Alpyung was the one who ordered the earth opened — and the great egg lifted out. Surabol Lee (서라벌 이씨) begins here; modern registers call the house Gyungju Lee (경주 이씨).',
		arc: 'One of the Founding Six Elders who raised the egg-born boy and installed him as king. His village and department survive in the bone-rank census two thousand years later — every True Bone noble who counts Lee blood still owes a fraction of their untouchable pride to the man who dug first.',
		events: [{ year: -57, label: 'With the five other chiefs, crowns Hyukgosé at Surabol.' }],
		career: [
			{ title: 'Village chief', korean: '촌장', hanja: '村長', org: 'foundingsix', from: -57, note: 'Alchun Yangsan-chon · Geupnyang-bu' }
		],
		aliases: ['Lee Alpyung', 'Alpyung', '알평', '閼平']
	},
	{
		id: 'sobuldori',
		gender: 'm',
		name: 'Sobuldori',
		korean: '소벌도리',
		hanja: '蘇伐都利',
		kingdom: 'silla',
		clan: 'clan-surabol-choi',
		title: 'Chief of Dolsan Goheo-chon · Saryang-bu',
		tagline: 'The Choi of Dolsan — elder whose line still speaks in Surabol’s councils.',
		quote: 'A chief serves the boy he raised, not the myth he prefers.',
		nature: 'Village chief of Dolsan Goheo-chon (돌산 고허촌), head of Saryang-bu (사량부). Surabol Choi (서라벌 최씨) — modern Gyungju Choi (경주 최씨). Alchun of the Hwarang counts him among his ancestors without ever making a speech of it; the chronicle only notes that the tiger-catcher’s courtesy is older than his liberalism.',
		arc: 'Founding elder of the Choi line that would become one of the six great houses of Surabol. When the six installed Hyukgosé, Sobuldori held the Saryang seat — horse, tribute, and the kind of practical loyalty that outlasts thrones.',
		events: [{ year: -57, label: 'Raises Hyukgosé with the five other chiefs.' }],
		career: [
			{ title: 'Village chief', korean: '촌장', hanja: '村長', org: 'foundingsix', from: -57, note: 'Dolsan Goheo-chon · Saryang-bu' }
		],
		aliases: ['Choi Sobuldori', 'Sobuldori', '소벌도리', '蘇伐都利']
	},
	{
		id: 'jibekho',
		gender: 'm',
		name: 'Jibekho',
		korean: '지백호',
		hanja: '支伯忽',
		kingdom: 'silla',
		clan: 'clan-surabol-jeong',
		title: 'Chief of Chuisan Jinji-chon · Bonpi-bu',
		tagline: 'The Jung of Chuisan — Bonpi-bu and the census of who counts.',
		quote: 'Register the living before you praise the omen.',
		nature: 'Village chief of Chuisan Jinji-chon (취산 진지촌), head of Bonpi-bu (본피부) — the department that keeps lineage and rank. Surabol Jung (서라벌 정씨); modern Gyungju Jung (경주 정씨).',
		arc: 'Founding elder whose Bonpi seat would later echo in every bone-rank argument — who is True Bone, who is head rank, who is not counted at all. He raised the egg-born king knowing the country would need a ledger as much as a crown.',
		events: [{ year: -57, label: 'One of six chiefs who crown Hyukgosé.' }],
		career: [
			{ title: 'Village chief', korean: '촌장', hanja: '村長', org: 'foundingsix', from: -57, note: 'Chuisan Jinji-chon · Bonpi-bu' }
		],
		aliases: ['Jung Jibekho', 'Jeong Jibekho', 'Jibekho', '지백호', '支伯忽']
	},
	{
		id: 'gurema',
		gender: 'm',
		name: 'Gurema',
		korean: '구례마',
		hanja: '仇禮摩',
		kingdom: 'silla',
		clan: 'clan-surabol-son',
		title: 'Chief of Musan Daesu-chon · Jeomnyang-bu',
		tagline: 'The Son of Musan — old hall, old horse, old pride.',
		quote: 'The oldest houses do not ask to be loved. They ask to be remembered.',
		nature: 'Village chief of Musan Daesu-chon (무산 대수촌), head of Jeomnyang-bu (점량부). Surabol Son (서라벌 손씨); modern Gyungju Son (경주 손씨).',
		arc: 'Founding elder of the Son line. Musan’s hall would still be called one of Surabol’s oldest twelve centuries later. Gurema’s descendants wear True Bone purple and behave as if the founding covenant were a private inheritance.',
		events: [{ year: -57, label: 'Installs Hyukgosé with the five other village chiefs.' }],
		career: [
			{ title: 'Village chief', korean: '촌장', hanja: '村長', org: 'foundingsix', from: -57, note: 'Musan Daesu-chon · Jeomnyang-bu' }
		],
		aliases: ['Son Gurema', 'Gurema', '구례마', '仇禮摩']
	},
	{
		id: 'jita',
		gender: 'm',
		name: 'Jita',
		korean: '지타',
		hanja: '支陀',
		kingdom: 'silla',
		clan: 'clan-surabol-bae',
		title: 'Chief of Gumsan Gari-chon · Hangi-bu',
		tagline: 'The Bae of Gumsan — Hangi-bu and the hill forts.',
		quote: 'Gold mountain, iron gate — hold both.',
		nature: 'Village chief of Gumsan Gari-chon (금산 가리촌), head of Hangi-bu (한기부). Surabol Bae (서라벌 배씨); modern Gyungju Bae (경주 배씨).',
		arc: 'Founding elder of the Bae house — one of six who presented the boy from Najung to the six villages as their king. His Gumsan seat guarded the ridges above the young capital.',
		events: [{ year: -57, label: 'Crowns Hyukgosé with Alpyung, Sobuldori, Jibekho, Gurema, and Hojin.' }],
		career: [
			{ title: 'Village chief', korean: '촌장', hanja: '村長', org: 'foundingsix', from: -57, note: 'Gumsan Gari-chon · Hangi-bu' }
		],
		aliases: ['Bae Jita', 'Jita', '지타', '支陀']
	},
	{
		id: 'hojin',
		gender: 'm',
		name: 'Hojin',
		korean: '호진',
		hanja: '戶珍',
		kingdom: 'silla',
		clan: 'clan-surabol-seol',
		title: 'Chief of Myunghwalsan Goya-chon · Seupbi-bu',
		tagline: 'The Sul of Myunghwalsan — Seupbi-bu and the rites that bind six to one.',
		quote: 'Six hearths, one smoke — that is a kingdom.',
		nature: 'Village chief of Myunghwalsan Goya-chon (명활산 고야촌), head of Seupbi-bu (습비부). Surabol Sul (서라벌 설씨); modern Gyungju Sul (경주 설씨).',
		arc: 'Founding elder who kept the rites when the six villages became Surabol. Supbi — the wet rites, the binding ceremonies — are his department’s echo in every later coronation the Harmony Council argues over.',
		events: [{ year: -57, label: 'One of six chiefs at Hyukgosé’s founding.' }],
		career: [
			{ title: 'Village chief', korean: '촌장', hanja: '村長', org: 'foundingsix', from: -57, note: 'Myunghwalsan Goya-chon · Seupbi-bu' }
		],
		aliases: ['Seol Hojin', 'Hojin', '호진', '戶珍']
	},
	{
		id: 'hyukgose',
		family: [{ id: 'alyoung', role: 'Wife' }],
		gender: 'm',
		avatar: '/ch_hyukgose.png',
		stages: [
			{ id: 'boy', until: -56, label: 'The egg-child', avatar: '/ch_hyukgose_young.png' },
			{ id: 'king', from: -56, until: -15, label: 'As king', avatar: '/ch_hyukgose.png' },
			{ id: 'old', from: -15, label: 'In his last years', avatar: '/ch_hyukgose_old.png' }
		],
		name: 'Hyukgosé',
		korean: '박혁거세',
		hanja: '朴赫居世',
		entity: 'god',
		godTier: 'demigod',
		kingdom: 'silla',
		born: -69,
		died: 4,
		boneRank: 'Sacred Bone (성골)',
		epithet: 'The Egg King',
		tagline: 'Born from the egg at Najung — bright light ruling the world, not luck.',
		quote: 'One person to cherish, one person to serve — and the moon over Surabol is enough.',
		nature: 'Egg-born, not hall-born: the white horse knelt and cried at Najung well in Yangsan; the Founding Six Elders dug where it stood and lifted a great egg; the shell opened on a beautiful boy already kingly in the face. Named Hyukgosé —赫居世, to rule with brightness — he was prodigy before policy: quick to learn, just in judgment, the land answering him as if it had been waiting. Crowned young — tradition says thirteen — he is founding king energy, not a passive omen. Sacred Bone by exception: no elder blood, no village chief for a father; the six raised and installed him, and later True Bone nobles would claim the elders’ descent as if founding privilege were a hereditary coat.',
		arc: 'The six village chiefs — Alpyung, Sobuldori, Jibekho, Gurema, Jita, Hojin — find the egg, raise the boy, and crown him first king of Surabol (-57). He governs long beside Alyoung, the dragon-born queen from Alyungjung well: two omen-children who recognize each other, desire and destiny in one marriage, co-founders not ornament. Together they teach the country its first grammar — one to cherish, one to serve — before law arrives in six ranks and six clans. Their joint reign sets the moon over Surabol as quiet sign; a son Namhae succeeds in the records though the chronicle’s lens jumps forward to later crowns. When Bone Rank hardens, Hyukgosé and Alyoung remain the sacred exception — egg and dragon — while Yushin’s Gaya Kim line enters as the outsider who out-loves the centre.',
		events: [
			{ year: -69, label: 'Born from the egg at Najung well, Yangsan.' },
			{ year: -57, label: 'Crowned first ruler of Surabol by the Founding Six Elders.' },
			{ label: 'Long joint reign with Lady Alyoung; co-founds early Silla.' }
		],
		career: [
			{ title: 'King of Surabol', korean: '거서간', hanja: '居西干', org: 'nation-silla', from: -57 }
		],
		aliases: ['Hyukgosé', 'Hyukgose', 'Hyeokgeose', 'Park Hyukgose', '박혁거세']
	},
	{
		id: 'dakmir',
		family: [{ id: 'alyoung', role: 'Creation' }],
		avatar: '/chicken_dragon.png',
		name: 'Dakmir',
		korean: '닭미르',
		entity: 'god',
		godTier: 'IV',
		kingdom: 'silla',
		title: 'The chicken dragon of Alyungjung well',
		realm: { en: 'Alyungjung well · Surabol', ko: '알영정 · 서라벌' },
		color: '#3f9fc4',
		tagline: 'A dragon with a hen’s head, who left Silla its first queen.',
		nature:
			'A mir with a chicken’s head: red comb, yellow beak with a yeouiju held in it, white body, a blue mane and tail. Record: the Samguk Yusa says a chicken dragon (계룡) came to Alyungjung well and bore a girl from its left rib, and that her lips were a chicken’s beak until she was washed in the stream. The book gives the dragon no name. Dakmir is ours, from 닭, a chicken, and 미르, the old word for a dragon.',
		arc: 'Comes up at Alyungjung well on the day the six villages find their king in an egg. Leaves a girl behind, and is not seen again. She is Lady Alyoung, Silla’s first queen.',
		events: [{ year: -57, label: 'Bears Alyoung from its left rib at Alyungjung well.' }],
		aliases: ['Dakmir', '닭미르', 'Chicken Dragon', 'the chicken dragon'],
		/** The Sinic name is a row in `personNames.ts`. Here it is for search only: as an alias, “Gyeryong” would link the mountain. */
		tags: ['Gyeryong', '계룡', '雞龍']
	},
	{
		id: 'alyoung',
		family: [{ id: 'hyukgose', role: 'Husband' }, { id: 'dakmir', role: 'Maker' }],
		gender: 'f',
		avatar: '/ch_alyoung.png',
		name: 'Lady Alyoung',
		korean: '알영부인',
		hanja: '閼英夫人',
		entity: 'god',
		godTier: 'demigod',
		kingdom: 'silla',
		title: 'First queen of Surabol',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Born from Dakmir’s rib at Alyungjung — matched omen, matched will.',
		quote: 'Two births for one kingdom — egg and dragon, not alliance alone.',
		nature: 'Dragon-born parallel to the egg: at Alyungjung (알영정) well Dakmir, the chicken dragon, bore her from its left rib — extraordinary birth, not a later political match. As capable as Hyukgosé; co-founder queen who reads omens and rooms with the same speed. Sacred Bone by the same exception as her husband — well-born, not elder-descended — and the chronicle never lets her become scenery.',
		arc: 'She and Hyukgosé fall in love as two omen-children who know what the other is — marriage as desire and destiny, the sacred pair of early Silla. Beside him she co-rules Surabol through the long founding years: rites, villages, the six clans learning to answer one crown. The herald will joke that the country started in a kitchen — one from an egg, one from a chicken — and miss that both births were throne-sized. With Hyukgosé she sets the pattern later Sacred Bone queens will exhaust: holiness worn as duty, not decoration.',
		binyeo: 'Porcelain egg binyeo — blue-white glaze on a gold plum branch; the well-born mark beside the egg-born king.',
		binyeoImage: '/bn_alyoung.png',
		events: [
			{ label: 'Born from Dakmir, the chicken dragon, at Alyungjung well.' },
			{ label: 'Marries Hyukgosé; co-founds Surabol through a long joint reign.' }
		],
		career: [
			{ title: 'Queen of Surabol', korean: '왕후', hanja: '王后', org: 'nation-silla', from: -57 }
		],
		aliases: ['Lady Alyoung', 'Alyoung', '알영', 'Alyeong']
	},
	{
		id: 'dangun',
		family: [{ id: 'hwanung', role: 'Father' }, { id: 'ungnyeo', role: 'Mother' }],
		avatar: '/ch_dangun.png',
		name: 'Dangun',
		korean: '단군',
		hanja: '檀君',
		entity: 'god',
		godTier: 'demigod',
		gender: 'm',
		kingdom: 'joseon',
		title: 'King of Joseon',
		realm: { en: 'Old Joseon', ko: '고조선' },
		tagline: 'Demigod — Grandson of Heaven; first earthly steward of the mandate.',
		quote: 'Heaven descends. Someone must stay and govern.',
		arc: 'Grandson of Heaven: Hannim opens the sky; Hwanung descends with three seals and three thousand to Sinsi under the sandalwood tree, sages of wind, rain, and cloud at his side. The Bear-Woman outlasts the tiger; their son Wanggum — king who governs, not bone rank — founds Asadal and rules Old Joseon until mountain-spirit retirement. Later crowns copy the mandate; once, after Yushin’s death, he walks the steam for Munmu and names the wanggeom’s work the boy wanted at six.',
		events: [
			{ label: 'Born of Hwanung and Ungnyeo under the divine birch.' },
			{ label: 'Founds Asadal; moves the capital to Pegak and Gunghol.' },
			{ label: 'Rules fifteen hundred years; becomes a mountain spirit.' },
			{ year: 673, label: 'Appears in the steam cavern to Munmu — names the king-for-all.' }
		],
		career: [
			{ title: 'King of Joseon', korean: '왕검', hanja: '王儉', org: 'nation-joseon' }
		],
		aliases: ['Dangun', 'Dangun Wanggeom', 'Wanggeom', '왕검', 'Grandson of Heaven']
	},
	{
		id: 'jun',
		gender: 'm',
		name: 'King Jun',
		korean: '준왕',
		hanja: '準王',
		kingdom: 'joseon',
		died: -194,
		tagline: 'The last king before Wiman — driven south across the sea.',
		quote: 'I kept the west for him. He kept the west for himself.',
		nature: 'A tired king who trusted a guest with a border. Learns what a border guest does.',
		voice: 'Plain, then bitter. Korean: 하오체.',
		arc: 'Rules Old Joseon at the end of its long house. When Chinese refugees and the Yan exile Wiman arrive, he seats Wiman as a doctor on the western march. Wiman turns the march into a throne. Jun flees south by sea and calls himself a Han king among the southern peoples. The chronicle keeps him between Dangun’s founding and Ugeo’s fall — the middle Joseon crown the peninsula still remembers.',
		events: [
			{ year: -208, label: 'Takes the Joseon crown.' },
			{ year: -194, label: 'Wiman seizes the capital; Jun flees south by sea.' }
		],
		career: [
			{ title: 'King of Joseon', korean: '왕', hanja: '王', org: 'nation-joseon', from: -208, to: -194 }
		],
		aliases: ['King Jun', 'Jun', 'Gi Jun', '준왕', '準王', '기준', '箕準']
	},
	{
		id: 'ugeo',
		gender: 'm',
		avatar: '/ch_ugeo.png',
		name: 'King Ugeo',
		korean: '우거왕',
		hanja: '右渠王',
		kingdom: 'joseon',
		died: -108,
		tagline: 'The last king of Old Joseon, betrayed from inside his own walls.',
		quote: 'A gate kept by traitors is already open.',
		events: [{ year: -108, label: 'Wanggum falls to the Han; the Four Commanderies begin.' }],
		career: [
			{ title: 'King of Old Joseon', korean: '왕', hanja: '王', org: 'nation-joseon', to: -108 }
		],
		aliases: ['King Ugeo', 'Ugeo', 'King Ugu', 'Ugu', '우거', '右渠']
	},
	{
		id: 'sam',
		gender: 'm',
		avatar: '/ch_sam.png',
		name: 'Sam',
		korean: '니계상 삼',
		hanja: '尼谿相參',
		kingdom: 'joseon',
		title: 'Minister of Nigye',
		tagline: 'The minister who did not bother with the road — he sent men up the wall-stair instead.',
		quote: 'Terms are only terms until someone carries them out.',
		arc: 'One of the ministers who spend the year of the Han siege talking to the men outside the walls. When Noin goes over the wall and dies on the road, Sam takes the shorter way: on a night at the start of summer he sends men up the stair to where King Ugu sleeps on the parapet. The Han make him a marquis for it.',
		events: [{ year: -108, label: 'Has King Ugu murdered on the wall of Wanggum.' }],
		aliases: ['Sam']
	},
	{
		id: 'noin',
		gender: 'm',
		avatar: '/ch_noin.png',
		name: 'Noin',
		korean: '노인',
		hanja: '路人',
		kingdom: 'joseon',
		died: -108,
		title: 'Minister of Joseon',
		tagline: 'Went over the wall to the Han, and died on the road before he reached their tents.',
		quote: 'Someone has to carry the terms.',
		arc: 'A minister of King Ugu, and the first of them to stop believing the wall would hold. He opens the talks with the Han camp, goes over the wall to finish them, and dies on the road before he gets there. His son Choi finishes the work for him.',
		events: [{ year: -108, label: 'Defects to the Han; dies on the road.' }],
		aliases: ['Noin']
	},
	{
		id: 'choi',
		gender: 'm',
		name: 'Choi',
		korean: '최',
		hanja: '最',
		kingdom: 'joseon',
		title: 'Son of Noin',
		tagline: 'Noin’s son, who went into the starving lanes and asked who they were starving for.',
		quote: 'The king is dead. So who are you starving for now?',
		arc: 'After the king is murdered, the loyal minister Sung Gi goes back up the wall and holds Wanggum anyway. Choi and Prince Jang Hang go down into the lanes, where people have been eating bark since spring, and talk them out of it. Before morning Sung Gi is dead and someone lifts the bar. The Han reward Choi with a marquisate.',
		events: [{ year: -108, label: 'Turns the starving city against Sung Gi; Wanggum opens.' }],
		aliases: ['Noin’s son Choi']
	},
	{
		id: 'janghang',
		gender: 'm',
		name: 'Prince Jang Hang',
		korean: '장항',
		hanja: '長降',
		kingdom: 'joseon',
		title: 'Son of King Ugu',
		tagline: 'The king’s son, who started sleeping somewhere else.',
		quote: 'Does it matter who?',
		arc: 'King Ugu’s son and heir, and the man who brings his father the Han terms. When Ugu asks who handed them to him, he will not say. After his father is murdered he goes down into the lanes with Noin’s son Choi and helps turn the city against the last loyal minister. The Han make him a marquis of a country that no longer exists.',
		events: [{ year: -108, label: 'Helps open Wanggum to the Han after his father’s murder.' }],
		aliases: ['Prince Jang Hang', 'Jang Hang']
	},
	{
		id: 'kyunhwon',
		gender: 'm',
		avatar: '/ch_kyun_hwon.png',
		name: 'Kyun Hwon',
		korean: '견훤',
		hanja: '甄萱',
		kingdom: 'baekje',
		color: '#d9b13a',
		born: 867,
		died: 936,
		tagline: 'Ajagae’s son. He leaves Sangju a soldier and comes back a king.',
		quote: 'The queen has a horse that turns around. I have a gate.',
		voice:
			'Loud, short, a soldier who kept the joke when he took the chair. He says the dead king’s name the way a lover says a living one. In a market he spits when the three incense names are spoken. One laugh, then the order. Korean: 반말.',
		ideology: 'Nativist restoration',
		ideologyNote:
			'The old gods, consulted through a mudang he had to go and find. He wants the Three Kingdoms century back, and he calls Yushin, Chunchu, and Bupmin traitors out loud.',
		arc: 'Ajagae’s son. In 889 his first child is born at the gate, and that cry is the reason he packs for the queen’s army. A soldier who stays on the coast, then kneels in the ruined palace at Sabi and picks the gold out of the floor like a letter. The awakening starts there, with an old mudang of Baekje blood who has not forgiven the century. She is the one who says the Three Great Sins out loud: the folk left outside the house, Tang and Wa brought onto the soil, and a unification done by the sword. She gives him the old names too. Daebyeol. Sobyeol. He spends the rest of his reign trying to wear that century, and cursing the three men Unified Silla burns incense for. He loves the wrong son. The eldest takes the old names and cuts the jokes out of them. When the gate is barred on him, he sails to Wang Geon and gives himself over. Nobody drags him. After the pardon they share a room in Goryeo, and they die holding on.',
		nature:
			'High black ponytail, thin goatee, grey lamellar, a torn blue cloak over a yellow robe, a red sash. The annals say the body was grand and strange, and that he slept with his head on a spear. The west calls him a dragon’s son. The later page makes the night visitor an earthworm.',
		sobriquets: ['Dragon of the West', '서룡', 'Dragon Son', '용자', 'Tiger’s Milk', 'Spear Pillow', 'Complete Mountain', '완산'],
		aliases: ['Kyun Hwon', 'Gyeon Hwon', '견훤', '甄萱', 'Yi Hwon', '이훤', 'Dragon of the West', 'Dragon Son'],
		family: [
			{ id: 'ajagae', role: 'Father' },
			{ id: 'singeom', role: 'Son' },
			{ id: 'yanggeom', role: 'Son' },
			{ id: 'yonggeom', role: 'Son' },
			{ id: 'geumgang', role: 'Son' },
			{ id: 'neungye', role: 'Son' },
			{ id: 'aebok', role: 'Daughter' }
		],
		career: [
			{ title: 'King of Later Baekje', korean: '왕', hanja: '王', from: 900 }
		],
		events: [
			{ year: 889, label: 'Leaves Ajagae for the queen’s army the morning Singum is born.' },
			{ year: 900, label: 'At ruined Sabi the Baekje Shaman tells him the Three Great Sins. He founds Later Baekje at Wansanju.' },
			{ year: 935, label: 'Sails to Wang Geon and gives himself over.' },
			{ year: 936, label: 'Dies in Goryeo, in Singum’s arms.' }
		],
	},
	{
		id: 'baekjeshaman',
		gender: 'f',
		name: 'Baekje Shaman',
		korean: '백제 무당',
		kingdom: 'laterbaekje',
		title: 'The mudang who kept the grudge',
		tagline: 'Old, half gone, and still angry at the three men Silla burns incense for.',
		quote: 'They put the crowns in one house. They left the people in three.',
		voice:
			'A mudang who has outlived the sentences she started. She laughs in the wrong place, then lands the charge clean. She will not say Kim Chunchu’s name without spitting. Korean: 반말 to a soldier, even one who is about to be a king. The old shelf when she is quoting: a sutra scrap, or the Spring and Autumn, never a Tang edict.',
		ideology: 'The unfinished grudge',
		ideologyNote:
			'Baekje blood, two centuries late. The three charges are an accusation and a vacancy. The first unifiers had a mission. Someone still has to finish it.',
		arc: 'No portrait yet. She is old when Kyun Hwon finds her in the wreck of Sabi, and not entirely in the room. Baekje descent, a mudang in a century that has almost stopped sending for them. She still hates Silla, and she still hates Kim Chunchu, for burning the kingdom her grandmothers would not stop describing. His awakening begins with her, not with a crown. She is the one who articulates the Three Great Sins. First, the folk left outside the house: Balhae standing apart, Tamla only a loose vassal, the north already gone. Second, the gate opened: Tang and Wa brought onto Samhan soil. Third, the sword: unification by killing, so the grudge outlived every shrine. She grants the first unifiers their mission. They put the crowns in one house, and the age needed that. Then she says the rest. Hearts stayed three. A second unifier is still owed, the God King, and she does not pretend to know his face. She gives him the older names after that. Daebyeol. Sobyeol. Then she laughs, because the gold in the floor is still gold.',
		events: [
			{ year: 900, label: 'Meets Kyun Hwon in ruined Sabi and says the three charges.' }
		],
		aliases: ['Baekje Shaman', '백제 무당', 'the Sabi mudang', 'the old mudang']
	},
	{
		id: 'wanggun',
		gender: 'm',
		avatar: '/ch_wang_gun.png',
		name: 'Wang Geon',
		korean: '왕건',
		hanja: '王建',
		kingdom: 'goguryeo',
		color: '#8f2d2d',
		born: 877,
		died: 943,
		epithet: 'The God King',
		tagline: 'A merchant’s son at Songak. The gate at Cheorwon opens, and he counts who is already through it.',
		quote: 'Shut it behind us.',
		voice:
			'Plain and steady. He counts before he speaks, and the count is the speech. He does not ask which god won. He does not raise his voice to take a country. Korean: 하십시오체 upward, 반말 to his own men.',
		ideology: 'The completing crown',
		ideologyNote:
			'Neutral on the faith. The three charges are the job. The folk outside come in. No foreign army does the joining. The last kings give themselves.',
		arc: 'A merchant’s son at Songak. He serves the one-eyed king until the gate at Cheorwon opens from the inside, and he counts who is already through. He does not preach One Mind and he does not call the old gods back. In the Holy King’s shrine at Songak he strings Jumong’s bow, the limb Tabal could not bend, and the room stops arguing whose grandson he is. The Three Great Sins were a vacancy. He is the God King, 제왕, who fills it. Tamla comes into Goryeo as a country, not a courtesy. The border moves north, onto ground the first crown had already lost. The Balhae people come inside the house. No Tang fleet. No Wa ships. He does the joining alone. And the last kings walk to him. Gyeongsun, last king of Silla, brings the seals. Kyun Hwon comes of his own will. Singeom holds the yellow a little longer, and then he yields too.',
		nature:
			'Topknot with a red headband, a short beard, a red robe, wide white sleeves, dark shoulder armor with a gold dragon plate. Calm. Already done with the arithmetic.',
		events: [
			{ year: 918, label: 'Founds Goryeo. Strings the Mulberry Bow of Jumong in the Songak shrine.' },
			{ year: 926, label: 'Takes the Balhae people in after the north falls, and pushes the border onto lost ground.' },
			{ year: 935, label: 'Gyeongsun brings Silla’s seals. Kyun Hwon comes over of his own will.' },
			{ year: 936, label: 'Singeom yields. The field is his alone.' },
			{ year: 938, label: 'Tamla comes into Goryeo.' }
		],
		career: [
			{ title: 'King of Goryeo', korean: '왕', hanja: '王', from: 918 }
		],
		stills: ['/temp/wanggeon-bow-draw.jpg'],
		sobriquets: ['The God King', '제왕'],
		aliases: ['Wang Gun', 'Wang Geon', '왕건', '王建']
	},
	{
		id: 'daegwanghyun',
		gender: 'm',
		avatar: '/ch_dae_gwanghyun.png',
		name: 'Dae Gwanghyun',
		korean: '대광현',
		hanja: '大光顯',
		kingdom: 'other',
		color: '#2f4f6f',
		epithet: 'The Northern Prince',
		tagline: 'Balhae’s last crown prince. When the north falls, he walks south.',
		quote: 'The north is a people now.',
		voice:
			'Quiet, court-trained, and already finished with the map he was born on. Korean: careful 하오체 to Wang Geon, softer to the people who came with him.',
		nature:
			'Young, a short goatee, a purple headband with a gold dragon plate, a deep purple robe, black sleeves, a red sash. He still looks like a prince after the country is gone.',
		arc: 'Crown prince of Balhae when the Khitan take the north. The fortress falls. What is left of the house walks south. Wang Geon takes them in, and the border moves onto ground the first crown had already lost. The northern people come inside the house.',
		events: [
			{ year: 925, label: 'Buyeo Fortress falls.' },
			{ year: 926, label: 'Balhae ends. He brings what is left south.' }
		],
		tags: ['l3k'],
		aliases: ['Dae Gwanghyun', 'Dae Gwang-hyun', 'Dae Gwang-hyeon', '대광현', '大光顯', 'the Northern Prince']
	},
	{
		id: 'gyeonggeunchogo',
		gender: 'm',
		avatar: '/ch_gunchogo.png',
		name: 'King Gunchogo',
		korean: '근초고왕',
		hanja: '近肖古王',
		epithet: 'The 13th',
		kingdom: 'baekje',
		died: 375,
		tagline: 'Buyeo Jogo. Baekje at high tide. The north’s king dies on his own wall by a stray arrow.',
		quote: "Wealth is a kind of weather. Ride it.",
		voice:
			'Warm, rich, a little cruel when he is pleased. Talks like a man who already owns the weather. Korean: southwestern 반말 (헐, 데놈들), never a lecture.',
		arc: 'Buyeo Jogo, called Geunchogo because an older king already wore the short name. He walks his own docks, lets his son strike first at Chiyang, and two winters later marches on Pyongyang. Gogugwon comes out of the gate and dies by a stray arrow. The south sings a sword anyway. Jogo dies in his bed.',
		events: [
			{ year: 369, label: 'His son breaks Gogugwon’s army at Chiyang.' },
			{ year: 371, label: 'Marches on Pyongyang. Gogugwon dies by a stray arrow.' },
			{ year: 372, label: 'Sends the Seven-Branched Sword to the East.' },
			{ year: 375, label: 'Dies in his bed.' }
		],
		career: [
			{ title: 'King', korean: '근초고왕', hanja: '近肖古王', org: 'nation-baekje', to: 375 }
		],
		aliases: ['King Geunchogo', 'Geunchogo', 'Gunchogo', 'Buyeo Jogo', '부여초고', 'Buyeo Gu', '부여구']
	},
	{
		id: 'dongchun',
		gender: 'm',
		name: 'King Dongchun',
		korean: '동천왕',
		hanja: '東川王',
		epithet: 'The Reckless',
		kingdom: 'goguryeo',
		born: 209,
		died: 248,
		bornApprox: true,
		clan: 'clan-go',
		tagline: 'Took five thousand horse onto ground he never looked at — eighteen thousand lost by dusk.',
		quote: '…I did not look at the ground.',
		voice:
			'Young, quick and delighted with himself: a cavalry king who laughs first and thinks on the gallop. Teases, interrupts, wants things loudly, and is generous the moment he likes you. Short lines, royal impatience, never a speech. Korean: royal 반말/하라체 to his own people; 하오체 to a foreign equal, slipping to 반말 when he is having fun.',
		arc: 'Eleventh king of Goguryeo. When the Wei regent Guanqiu Jian marched in 244, Dongchun answered with cavalry pride instead of scouts — the Yangmek plain swallowed his host. Hwando burned; he fled east in borrowed robes while an officer walked out wearing the crown and died in his place.',
		events: [
			{ year: 209, label: 'Succeeds his father Sangno as king.' },
			{ year: 244, label: 'Loses the Yangmek campaign to Wei; Hwando falls.' },
			{ year: 248, label: 'Dies; buried at Wanhang.' }
		],
		career: [
			{ title: 'King of Goguryeo', korean: '왕', hanja: '王', org: 'nation-goguryeo', from: 209, to: 248 }
		],
		aliases: ['King Dongcheon', 'Dongcheon', 'Dongchun', '동천왕', '東川王']
	},
	{
		id: 'suchun',
		gender: 'm',
		avatar: '/ch_suchun.png',
		name: 'King Suchun',
		korean: '서천왕',
		hanja: '西川王',
		title: 'King of Goguryeo',
		epithet: 'The Fratricide',
		kingdom: 'goguryeo',
		died: 292,
		clan: 'clan-go',
		tagline: 'He offered his brothers a chair. Then he took their heads to the spring.',
		quote: 'This is what a plot looks like. Drink.',
		voice:
			'Quiet until the cup is down. Then one short royal order, no speech, no explaining to the dead. Korean: royal 하라체 to the hall, 반말 to his brothers once, and never again.',
		arc: 'Thirteenth king, second son of Jungcheon. In 286 his younger brothers Ilu and Sobal feign illness, feast at the hot spring, and talk treason. He summons them with a fake chancellorship, has hidden strong men seize them, and walks their heads back out to the party. His son Saburu watches the whole thing and never forgets.',
		family: [
			{ id: 'ilu', role: 'Brother' },
			{ id: 'sobal', role: 'Brother' },
			{ id: 'dalga', role: 'Brother' },
			{ id: 'bongsang', role: 'Son' },
			{ id: 'dolgo', role: 'Son' }
		],
		events: [
			{ year: 270, label: 'Becomes king.' },
			{ year: 286, label: 'Lures brothers Ilu and Sobal from the hot spring with a fake chancellorship. Kills them. Shows the heads to the feast.' },
			{ year: 292, label: 'Dies. Saburu takes the crown.' }
		],
		career: [
			{ title: 'King of Goguryeo', korean: '왕', hanja: '王', org: 'nation-goguryeo', from: 270, to: 292 }
		],
		aliases: ['King Suchun', 'Suchun', 'King Seocheon', 'Seocheon', '서천왕', '西川王', '서양왕']
	},
	{
		id: 'ilu',
		gender: 'm',
		avatar: '/ch_ilu.png',
		name: 'Prince Ilu',
		korean: '일우',
		hanja: '逸友',
		title: 'Prince of Goguryeo',
		kingdom: 'goguryeo',
		died: 286,
		clan: 'clan-go',
		tagline: 'He said he was sick. The spring was loud. The chair was a lie.',
		quote: 'If hyung is gone. It’s us.',
		voice:
			'Smooth, a host even in the steam. He talks like a man who has already counted the room. Korean: 반말 to Sobal, 해요체 slipping to 반말 with the king.',
		arc: 'Younger brother of King Suchun — 王弟, not a son. With Sobal he feigns illness, gathers men at the hot spring, and talks a coup. The king calls them in as chancellors. Hidden strong men are waiting.',
		family: [
			{ id: 'suchun', role: 'Brother' },
			{ id: 'sobal', role: 'Brother' },
			{ id: 'dalga', role: 'Brother' }
		],
		events: [{ year: 286, label: 'Killed in the hall after the hot-spring feast. Head shown to the party.' }],
		aliases: ['Ilu', '일우', '逸友']
	},
	{
		id: 'sobal',
		gender: 'm',
		avatar: '/ch_sobal.png',
		name: 'Prince Sobal',
		korean: '소발',
		hanja: '素勃',
		title: 'Prince of Goguryeo',
		kingdom: 'goguryeo',
		died: 286,
		clan: 'clan-go',
		tagline: 'One eye, a loud spring, and a chair that was never empty.',
		quote: 'The spring has to be loud. Inside has to be quiet.',
		voice:
			'Rougher than Ilu, a little too loud when he is nervous. Korean: 반말, short.',
		arc: 'Younger brother of King Suchun — 王弟, not a son. With Ilu he feigns illness and feasts at the 溫湯. He walks into the hall for a promotion and does not walk out.',
		family: [
			{ id: 'suchun', role: 'Brother' },
			{ id: 'ilu', role: 'Brother' },
			{ id: 'dalga', role: 'Brother' }
		],
		events: [{ year: 286, label: 'Killed in the hall with Ilu. Head shown to the spring.' }],
		aliases: ['Sobal', '소발', '素勃']
	},
	{
		id: 'dalga',
		gender: 'm',
		avatar: '/ch_dalga.png',
		name: 'Dalga',
		korean: '달가',
		hanja: '達賈',
		title: 'Lord of the Peace of the Realm',
		kingdom: 'goguryeo',
		died: 292,
		clan: 'clan-go',
		tagline: 'The uncle the country said first. That was enough.',
		quote: 'A name stays on a wall. That is all it does.',
		voice:
			'A popular general who still talks like a soldier: plain, a little tired of praise, fond of the boy on the throne. Korean: 하옵니다 to the king, 반말 to men in a yard.',
		arc: 'Younger brother of King Suchun. He beats the Suksin, takes their fort, and the people say his name before the new king’s. Bongsang has him killed in a corridor in the first year.',
		family: [
			{ id: 'suchun', role: 'Brother' },
			{ id: 'bongsang', role: 'Nephew' },
			{ id: 'dolgo', role: 'Nephew' }
		],
		events: [
			{ year: 280, label: 'Beats the Suksin and is given the armies.' },
			{ year: 292, label: 'Killed on King Bongsang’s order.' }
		],
		aliases: ['Dalga', '달가', '達賈', '안국군']
	},
	{
		id: 'dolgo',
		gender: 'm',
		avatar: '/ch_dolgo.png',
		name: 'Prince Dolgo',
		korean: '돌고',
		hanja: '咄固',
		title: 'Prince of Goguryeo',
		kingdom: 'goguryeo',
		died: 293,
		clan: 'clan-go',
		tagline: 'The brother people smiled for. His king called that treason.',
		quote: 'If they ask twice, lie better.',
		lastLine: { en: 'Ulbul…', ko: '을불아…' },
		voice:
			'A father in a hurry: warm, plain, no speech, already gone in his own head. One instruction, then the boy’s name, then silence. Korean: 반말 to his son.',
		arc: 'Younger brother of King Bongsang and son of King Suchun, styled gochuga. A popular royal official: yards smile when he comes out, and people bring him grain and judgments while the king drinks. Bongsang calls the smiles treason and has him and his house drink poison. His son Eulbul runs, and comes back as King Micheon.',
		family: [
			{ id: 'suchun', role: 'Father' },
			{ id: 'bongsang', role: 'Brother' },
			{ id: 'micheon', role: 'Son' }
		],
		events: [{ year: 293, label: 'Sends Eulbul out the back door. Last word: 을불아… Drinks with his house.' }],
		aliases: ['Dolgo', '돌고', '咄固']
	},
	{
		id: 'bongsang',
		gender: 'm',
		avatar: '/ch_bongsang.png',
		name: 'King Bongsang',
		korean: '봉상왕',
		hanja: '烽上王',
		title: 'King of Goguryeo',
		epithet: 'The Tyrant',
		kingdom: 'goguryeo',
		died: 300,
		clan: 'clan-go',
		tagline: 'He watched his uncles die, and spent the crown killing anyone the country liked.',
		quote: 'A people who can see their king are less hungry.',
		voice:
			'Offended and precise, then loose when the wine has been in the room too long. He thinks fear is manners. Short royal orders, never a confession. Korean: royal 반말 and 하라체; slurs when he has been drinking.',
		career: [
			{ title: 'King of Goguryeo', korean: '왕', hanja: '王', org: 'nation-goguryeo', from: 292, to: 300 }
		],
		stages: [
			{
				id: 'prince',
				until: 292,
				name: 'Prince Saburu',
				korean: '삽부루',
				hanja: '歃夫婁',
				title: 'Crown prince',
				label: 'The boy behind the pillar',
				avatar: '/ch_bongsang.png'
			},
			{
				id: 'king',
				from: 292,
				name: 'King Bongsang',
				korean: '봉상왕',
				hanja: '烽上王',
				title: 'King of Goguryeo',
				label: 'Crowned',
				avatar: '/ch_bongsang.png'
			}
		],
		arc: 'Son of King Suchun. As a boy he watches the hot-spring feast, the fake promotions, and his father walk two heads back out to the party. Crowned, he kills every popular relative — uncle Dalga, then brother Dolgo and Dolgo’s house — then hides in wine and women and a second, taller roof while the country starves. In the autumn of 300 Changjori and the officials of one mind put a green branch in their caps on the Husan hunt, ambush him on the slope, and leave him in the lodge. His sons stay with him. Eulbul is crowned the next morning.',
		family: [
			{ id: 'suchun', role: 'Father' },
			{ id: 'dolgo', role: 'Brother' },
			{ id: 'dalga', role: 'Uncle' }
		],
		events: [
			{ year: 286, label: 'Watches the hot-spring feast and the heads come back out.' },
			{ year: 292, label: 'Becomes king. Kills uncle Dalga.' },
			{ year: 293, label: 'Forces brother Dolgo and his house to drink.' },
			{ year: 300, label: 'Ambushed on the Husan hunt. Dies in the lodge with his sons.' }
		],
		aliases: [
			'King Bongsang',
			'Bongsang',
			'Prince Saburu',
			'Saburu',
			'삽부루',
			'歃夫婁',
			'상부',
			'相夫',
			'삽시루',
			'봉상왕',
			'烽上王',
			'치갈'
		]
	},
	{
		id: 'micheon',
		gender: 'm',
		avatar: '/ch_king_michun.png',
		name: 'King Micheon',
		korean: '미천왕',
		hanja: '美川王',
		title: 'King of Goguryeo',
		epithet: 'The Salt Merchant',
		kingdom: 'goguryeo',
		born: 274,
		bornApprox: true,
		died: 331,
		clan: 'clan-go',
		tagline: '……Just a salt merchant. Took the last Chinese city on the river.',
		quote: '……Just a salt merchant.',
		voice:
			'Quiet, dry, a little funny, and careful of space. He talks like a man still waiting to be told to carry the wood: short, no throne-voice, warmth only with Jaemo. After the crown he still slips. Korean: 반말 with Jaemo, 하오체 when he is unsure, royal 하라체 only when he remembers he is allowed.',
		stages: [
			{
				id: 'prince',
				until: 294,
				name: 'Prince Ulbul',
				korean: '을불',
				hanja: '乙弗',
				title: 'Prince of Goguryeo',
				label: 'Before the back door',
				avatar: '/ch_ulbul_prince.png'
			},
			{
				id: 'exile',
				from: 294,
				until: 300,
				name: 'Ulbul',
				korean: '을불',
				hanja: '乙弗',
				title: 'A salt seller',
				label: 'Before the crown',
				avatar: '/ch_ulbul.png'
			},
			{
				id: 'king',
				from: 300,
				name: 'King Micheon',
				korean: '미천왕',
				hanja: '美川王',
				title: 'King of Goguryeo',
				label: 'Crowned',
				avatar: '/ch_king_michun.png'
			}
		],
		family: [
			{ id: 'dolgo', role: 'Father' },
			{ id: 'bongsang', role: 'Uncle' },
			{ id: 'suchun', role: 'Grandfather' },
			{ id: 'jumong', role: 'Ancestor' },
			{ id: 'gogugwon', role: 'Son' },
			{ id: 'jaemo', role: 'Friend' }
		],
		arc: 'Grandson of King Suchun, son of Prince Dolgo. He runs the night his father drinks, in prince-silk, and spends a year under Ummo of Susilchon — tiles at frogs, wood until his hands stop, no rest. He leaves. With Jaemo of the east village he sells salt down the river. An old woman hides a shoe in his sack; the river magistrate takes the salt and the afternoon out of his back. Changjori kneels in the mud; Ulbul refuses and keeps selling. Village after village is empty. He finds the same magistrate hoarding grain for friends. He goes for him. Jaemo holds him. That is what walks him to the cave. Jumong meets him there. The second kneel is the yes. He opens granaries because he has been the house with no smoke. He cuts the last Chinese commanderies. He still answers to salt merchant.',
		events: [
			{ year: 293, label: 'Runs the night his father is killed. Still in prince-silk.' },
			{ year: 294, label: 'Leaves Ummo after a year of frogs and wood.' },
			{ year: 296, label: 'Beaten in a village yard for a shoe he did not steal.' },
			{ year: 300, label: 'Refuses Changjori. Finds the magistrate hoarding grain. Says yes at the cavern.' },
			{ year: 313, label: 'Takes Lelang, the last great Chinese commandery.' },
			{ year: 314, label: 'Takes Daifang. The commanderies are gone.' },
			{ year: 331, label: 'Dies.' }
		],
		career: [
			{ title: 'King of Goguryeo', korean: '왕', hanja: '王', org: 'nation-goguryeo', from: 300, to: 331 }
		],
		aliases: ['King Micheon', 'Micheon', '미천왕', '美川王', 'Ulbul', 'Eulbul', '을불', '乙弗', '호양왕']
	},
	{
		id: 'gogugwon',
		gender: 'm',
		avatar: '/ch_gogugwon.png',
		name: 'King Gogugwon',
		korean: '고국원왕',
		hanja: '故國原王',
		title: 'King of Goguryeo',
		epithet: 'The Martyr',
		kingdom: 'goguryeo',
		died: 371,
		clan: 'clan-go',
		tagline: 'Came south to finish his father’s map. A stray arrow finished him.',
		quote: 'Baekje is the part he left.',
		voice:
			'A son finishing a father’s map. Short, sore, no joke. He talks about Micheon as a debt, not a legend. Korean: plain northern speech, brief when he is angry; never southwestern, never a speech.',
		family: [{ id: 'micheon', role: 'Father' }],
		arc: 'Son of Micheon. He wants Baekje because his father took the Chinese cities and died with the south still on the map. He spends the reign meaning to cross. At Chiyang the southern prince breaks his camp. Two winters later he comes out of Pyongyang’s gate and a stray arrow kills him.',
		events: [
			{ year: 331, label: 'Becomes king. The south is still unfinished.' },
			{ year: 369, label: 'Comes south to Chiyang. The Baekje prince breaks him.' },
			{ year: 371, label: 'Comes out of Pyongyang and dies by a stray arrow.' }
		],
		career: [
			{ title: 'King of Goguryeo', korean: '왕', hanja: '王', org: 'nation-goguryeo', from: 331, to: 371 }
		],
		aliases: ['King Gogugwon', 'Gogugwon', '고국원왕', '故國原王', 'Sayu', '사유', '斯由']
	},
	{
		id: 'changjori',
		gender: 'm',
		avatar: '/ch_changjori.png',
		name: 'Changjori',
		korean: '창조리',
		hanja: '倉助利',
		title: 'Prime minister of Goguryeo',
		kingdom: 'goguryeo',
		tagline: 'The man who put a branch in his cap and hoped the other caps would follow.',
		quote: 'Whoever is of one mind with me, follow.',
		voice:
			'Older, dry, frightened of his own courage, and funnier after the danger than during it. He counts grain out loud. Korean: 하옵니다 to the king he still serves, 하게체 once the reeds are in, 하오체 to Eulbul before the crown, then on his knees in the mud.',
		arc: 'A junior official when Dalga dies in a corridor and Dolgo’s house is told to drink. He watches both and does not open the door. Years later he tells the king a famine cannot eat a roof, is laughed at, kneels in the Biryu mud for Dolgo’s son, is sent away, kneels again at the cavern mouth, and on the autumn hunt at Husan puts a green branch in his cap. The officials of one mind do the same. They ambush the king on the slope, take the reins, and lock him in a side room. He serves Micheon after.',
		events: [
			{ year: 292, label: 'Watches Dalga die in a corridor. Does not open the door.' },
			{ year: 293, label: 'Waits outside while Dolgo’s house drinks.' },
			{ year: 300, label: 'Kneels twice. The second time the salt seller says yes. Branch in the cap at Husan.' }
		],
		aliases: ['Changjori', '창조리', '倉助利']
	},
	{
		id: 'jaemo',
		gender: 'm',
		avatar: '/ch_jaemo.png',
		name: 'Jaemo',
		korean: '재모',
		hanja: '再牟',
		kingdom: 'goguryeo',
		tagline: 'The salt partner who kept the measure honest, including with kings.',
		quote: 'Salt is honest. People aren’t.',
		voice:
			'Warm, talks too much, protective, teases when he is scared. He is the only person who never asked Eulbul to be smaller. Korean: 반말.',
		arc: 'A salt seller from the east village. He takes a thin runaway onto his boat, does not wait for a name, swears through the shoe, and holds Ulbul back from the magistrate when the famine makes a prince of him again. He is still selling when a chest of gold lands on his step. He thinks the boy picked a fight and died. He never hears the other name.',
		aliases: ['Jaemo', '재모', '再牟']
	},
	{
		id: 'eummo',
		gender: 'm',
		avatar: '/ch_ummo.png',
		name: 'Ummo',
		korean: '음모',
		hanja: '陰牟',
		kingdom: 'goguryeo',
		tagline: 'The landlord who worked a prince and never asked the name.',
		quote: 'Throw until they stop. Then throw more.',
		voice:
			'A landlord who thinks rest is theft and talk is theft. Short orders, no curiosity that costs him. Korean: rough 반말 to hired hands.',
		arc: 'A man of Susilchon. He takes Ulbul as hired labour, does not know who, and works him: frogs silenced with tiles at night, wood all day, no pause. After a year the boy leaves. Years later a chest of dead frogs lands on Ummo’s step. He still does not know the name.',
		aliases: ['Ummo', 'Eummo', '음모', '陰牟']
	},
	{
		id: 'nopa',
		gender: 'f',
		avatar: '/ch_nopa.png',
		name: 'Nopa',
		korean: '노파',
		kingdom: 'goguryeo',
		tagline: 'One shoe. One winter. She used both.',
		quote: 'Don’t look at me like that. I have a winter too.',
		voice:
			'A village woman who smiles with her mouth only. She asks twice. The second no is an insult. Korean: 반말 to the boys, 해요체 when a magistrate is in the yard.',
		arc: 'A woman of Sasuchon on the east bank. She takes a mal of salt, asks for a sack, and when she is refused she hides a dry shoe in the load and walks it to the river magistrate. She watches the beating with her arms folded. She has a winter too.',
		aliases: ['Nopa', '노파', '할멈']
	},
	{
		id: 'mayor',
		gender: 'm',
		avatar: '/ch_mayor.png',
		name: 'The Mayor',
		korean: '압록재',
		hanja: '鴨綠宰',
		title: 'Magistrate of the river',
		kingdom: 'goguryeo',
		tagline: 'He priced a prince in salt, then priced a famine in friends.',
		quote: 'Friends eat first. That is what a town is.',
		voice:
			'A small official who thinks a river post is a kingdom. Offended, precise, never wrong in his own yard. Korean: 하게체 to commoners, 하옵니다 only if a real hall walks in.',
		arc: 'The river magistrate. He takes Ulbul’s salt as the price of a shoe and has him beaten. In the famine he keeps the emergency grain for nobles and friends. Ulbul finds that yard again and goes for him. Jaemo holds him. After the crown, a chest arrives. It is not gold.',
		aliases: ['The Mayor', 'Mayor', '압록재', '鴨綠宰']
	},
	{
		id: 'jobul',
		gender: 'm',
		avatar: '/ch_jobal.png',
		name: 'Jobul',
		korean: '조불',
		title: 'Man of the northern tribe',
		kingdom: 'goguryeo',
		tribe: 'north',
		tagline: 'Court shoes in the river mud. He had come to find a king.',
		quote: 'Look again, he said. We already had.',
		voice:
			'Careful, a little too formal for a riverbank, and stubborn once he has bowed. Korean: 하옵니다 to the grandson, 하게체 to Sou.',
		arc: 'Sent north-to-south by Changjori to find Dolgo’s son. He finds a burned man on a salt boat and will not take no.',
		events: [{ year: 300, label: 'Finds Eulbul on the Biryu.' }],
		aliases: ['Jobul', 'Jobal', '조불']
	},
	{
		id: 'sou',
		gender: 'm',
		avatar: '/ch_sou.png',
		name: 'Sou',
		korean: '소우',
		hanja: '蕭友',
		title: 'Man of the eastern tribe',
		kingdom: 'goguryeo',
		tribe: 'east',
		tagline: 'The one who remembered a boy smaller than a frog.',
		quote: 'You were smaller than a frog. I still know the walk.',
		voice:
			'Quieter than Jobul, notices bodies. He does the recognising. Korean: 하옵니다 to the grandson, 반말 to Jobul when they are alone.',
		arc: 'Sent with Jobul to find the salt seller. He had seen Eulbul in the palace as a child, and that is how they know the boat.',
		events: [{ year: 300, label: 'Recognises Eulbul on the Biryu.' }],
		aliases: ['Sou', '소우', '蕭友']
	},
	{
		id: 'zhangtong',
		gender: 'm',
		name: 'Zhang Tong',
		korean: '장통',
		hanja: '張統',
		chinese: { latin: 'Zhāng Tǒng', hangul: '장퉁' },
		kingdom: 'other',
		title: 'Governor of Lelang',
		tagline: 'Held a Chinese seal for a court that had stopped answering.',
		quote: 'The emperor has not written back. It has been three years.',
		voice:
			'Tired, precise, proud of his city and done pretending the capital can hear him. He bargains for people, not for the seal. Korean: careful 하오체, a foreigner who has lived here long enough to be fluent and still formal.',
		arc: 'A man of Liaodong who held Lelang and Daifang for Jin after the land road failed. In 313 he walks the families who want to leave west to the horsemen, and Micheon takes the city.',
		events: [{ year: 313, label: 'Leaves Lelang with the families who choose the west.' }],
		aliases: ['Zhang Tong', '장통', '張統']
	},
	{
		id: 'simayi',
		gender: 'm',
		name: 'Sima Yi',
		korean: '사마의',
		hanja: '司馬懿',
		chinese: { latin: 'Sīmǎ Yì', hangul: '쓰마이' },
		kingdom: 'other',
		born: 179,
		died: 251,
		title: 'Grand Commandant of Wei',
		tagline: 'The most patient man of his century. He let the rain do the siege.',
		quote: 'A man who sits in a city has already been caught.',
		voice:
			'Unhurried and dry. Talks in conditions and counts (days, men, grain), answers a question with a question about hunting or farming, and never raises his voice. His jokes are cold and arrive late (“So does the cold, this year”). Fewer words than anyone in the tent. Korean: even 하게체 (자네) to a young officer or an ally, 하라체 to soldiers.',
		arc: 'Wei’s Grand Commandant. In 238 he marches on Gongsun Yuan of Liaodong with forty thousand men, leaves his banners in the south, crosses the Liao in the north, and sits out a month of floods before Xiangping, beheading the one officer who asks to move camp. When the rain stops he takes the city, kills Gongsun Yuan at the Liang River where a falling star came down, and heaps the heads of seven thousand men by the gate. Goguryeo sends riders to help him (a thousand by its own record, several thousand by Wei’s). His grandson founds the Jin; four centuries later the Western Second Emperor writes his verdict in the Jin Shu with his own brush. Real-world figure: 司馬懿 / 사마의 (179–251), posthumously Emperor Xuan of Jin.',
		stages: [
			{
				id: 'chancellor',
				lookOnly: true,
				name: 'The Western Chancellor',
				korean: '서쪽 승상',
				title: 'A legend in the West',
				label: 'Before his name'
			}
		],
		events: [{ year: 238, label: 'Takes Xiangping from Gongsun Yuan, with Goguryeo riders beside him.' }],
		aliases: ['Sima Yi', '사마의', '司馬懿', 'Sima Xuanwang', '司馬宣王']
	},
	{
		id: 'gongsunyuan',
		gender: 'm',
		name: 'Gongsun Yuan',
		korean: '공손연',
		hanja: '公孫淵',
		chinese: { latin: 'Gōngsūn Yuān', hangul: '궁쑨위안' },
		kingdom: 'other',
		died: 238,
		title: 'King of Yan',
		tagline: 'Lord of Liaodong who sold his friendship to everyone, then crowned himself to see who would object.',
		quote: 'Kill me tonight, and tomorrow who’s your neighbour?',
		voice:
			'Theatrical, quick and charming: a salesman of alliances who has sold everyone something. Grand when winning (“Heaven has always liked me”), wheedling and clever when losing, never dignified. Korean: grand 하라체 that slides into pleading 반말.',
		arc: 'Third of the Gongsun lords of Liaodong. He takes titles from Wu, sends Wu’s envoys’ heads to Wei, then calls himself King of Yan in 237 and watches a Wei army drown in the rain. In 238 Sima Yi comes back for him. He sits in Xiangping through a month of floods, starves, sends envoys to bargain, and breaks out south-east with his son Xiu; both are cut down at the Liang River. The Jin Shu, written under the West, calls him Wenyi to keep the taboo character 淵 off the page. Real-world figure: 公孫淵 / 공손연 (d. 238).',
		stages: [
			{
				id: 'lord',
				lookOnly: true,
				name: 'Lord Gongsun',
				korean: '공손씨',
				title: 'Lord of Liaodong',
				label: 'As Goguryeo calls him'
			}
		],
		events: [
			{ year: 237, label: 'Calls himself King of Yan.' },
			{ year: 238, label: 'Killed at the Liang River as Xiangping falls.' }
		],
		aliases: ['Gongsun Yuan', '공손연', '公孫淵', 'Gongsun Wenyi', '公孫文懿']
	},
	{
		id: 'wangqi',
		gender: 'm',
		name: 'Wang Qi',
		korean: '왕기',
		hanja: '王頎',
		chinese: { latin: 'Wáng Qí', hangul: '왕치' },
		kingdom: 'other',
		tagline: 'A Wei officer from the coast who dug the ditches at Xiangping, and never wrote down his Goguryeo friend’s name.',
		quote: 'Look at the ground first. Always.',
		voice:
			'Talkative coast man: jokes, complaints, food, the sea he misses. Practical to the bone; he never makes a speech, and when something has to be done he stops talking and does it. Korean: rough, friendly 반말 with friends, plain 하오체 upward.',
		arc: 'A junior Wei officer at the siege of Xiangping in 238 (the story’s placing; the records first name him later, as Wei’s governor of Xuantu on the Goguryeo border). He shares forty words and a ditch with a Goguryeo captain, maps the gravel ridge that dries first, and kills Gongsun Yuan at the Liang River while the captain is still listening to him. Real-world figure: 王頎 / 왕기.',
		events: [{ year: 238, label: 'At the siege of Xiangping; befriends a Goguryeo captain.' }],
		aliases: ['Wang Qi', '왕기', '王頎']
	},
	{
		id: 'gwanggaeto',
		gender: 'm',
		avatar: '/ch_gwanggaeto.png',
		name: 'King Gwanggeto',
		korean: '광개토왕',
		hanja: '廣開土王',
		epithet: 'The Conqueror',
		kingdom: 'goguryeo',
		family: [{ id: 'jumong', role: 'Ancestor' }],
		born: 374,
		died: 413,
		tagline: 'Sixty-four fortresses, and a stele to list them.',
		quote: "Expand until the stele runs out of space.",
		voice:
			'Short orders. Counts rivers, not tents. Softens only when someone writes servant. Korean: royal 하게체, 반말 to riders.',
		events: [
			{ year: 391, label: 'Takes the throne at eighteen.' },
			{ year: 395, label: 'Takes the Khitan tents on a frozen river.' },
			{ year: 396, label: 'Opens the western gates.' },
			{ year: 400, label: 'Rescues Silla from the East with fifty thousand riders. Takes two princes as rent.' },
			{ year: 413, label: 'Dies at thirty-nine.' }
		],
		career: [
			{ title: 'King', korean: '태왕', hanja: '太王', org: 'nation-goguryeo', from: 391, to: 413 }
		],
		aliases: ['Gwanggaeto', 'Gwanggeto', 'Gwanggeto the Great', '광개토대왕', '廣開土大王']
	},
	{
		id: 'jomei',
		gender: 'm',
		name: 'King Jomei',
		korean: '조메이 천황',
		kingdom: 'yamato',
		born: 593,
		died: 641,
		tagline: 'the East’s king, watching the continent try a new fashion in queens.',
		quote: "An eastern king watches western weather.",
		career: [
			{ title: 'Emperor', korean: '천황', hanja: '天皇', org: 'nation-yamato', from: 629 }
		],
		aliases: ['King Jomei', 'Jomei']
	},
	{
		id: 'kotoku',
		family: [{ id: 'saimei', role: 'Elder sister' }, { id: 'tenji', role: 'Nephew' }],
		gender: 'm',
		avatar: '/ch_kotoku.png',
		name: 'King Kōtoku',
		korean: '고토쿠 천황',
		hanja: '孝德',
		epithet: 'The Eastern Emperor',
		kingdom: 'yamato',
		born: 596,
		died: 654,
		tagline: 'The reforming king who heard Silla out, and would not fill the sea with ships.',
		quote: 'The sea is wide. Let it stay between us.',
		voice:
			'A cautious reformer who prefers new laws to old wars. Courteous and curious with foreign envoys, noncommittal with his own war party; he ends arguments by thanking everyone and deciding nothing aloud. Korean: formal 하오체, unhurried.',
		arc: 'He takes the throne after the Isshi coup of 645 and spends his reign rewriting the East on the West model. When Chunchu crosses the sea in 647 he listens politely; when his ministers urge him in 651 to fill the strait at Tsukushi with ships and punish Silla for wearing the Western dress, he does not. His successors try it at the White River.',
		events: [
			{ year: 647, label: 'Receives Kim Chunchu at the Eastern court.' },
			{ year: 651, label: 'Refuses the call to fill the sea at Tsukushi with ships.' }
		],
		career: [
			{ title: 'Emperor', korean: '천황', hanja: '天皇', org: 'nation-yamato', from: 645, to: 654 }
		],
		aliases: ['King Kōtoku', 'Emperor Kōtoku', 'Kōtoku', 'Kotoku', 'The Eastern Emperor']
	},
	{
		id: 'nintoku',
		gender: 'm',
		avatar: '/ch_nintoku.png',
		name: 'Nintoku',
		korean: '닌토쿠 천황',
		hanja: '仁德天皇',
		title: 'King of Wa',
		kingdom: 'yamato',
		tagline: 'Lent a traitor a fleet. Got a burned man back instead of a capital.',
		quote: 'Sit. As a minister. We will even give you a chair.',
		voice:
			'Dry, transactional, a little amused at the catch. Offers a chair the way other men offer a knife. Korean: 하오체, unhurried, never raises his voice.',
		arc: 'The Wa king Jesang walks onto, wearing a traitor’s name. Jesang asks for a fleet to take Surabol and free his family. Nintoku likes the story and sends Katsuragi no Sotsuhiko with the ships. At Mountain Island the story turns. He offers a minister’s seat. Jesang would rather be a dog of Silla. They take the soles, the reeds, the iron. On Wood Island the fire goes blue. The island hears it.',
		events: [{ year: 418, label: 'Lends Jesang a fleet. Burns him when the island turns.' }],
		career: [{ title: 'King of Wa', korean: '천황', hanja: '天皇', org: 'nation-yamato' }],
		aliases: [
			'Nintoku',
			'Emperor Nintoku',
			'King Nintoku',
			'The Wa king',
			'The Wa King',
			'닌토쿠',
			'닌토쿠 천황',
			'仁德',
			'仁德天皇'
		]
	},
	{
		id: 'katsuragi',
		gender: 'm',
		avatar: '/ch_katsuragi.png',
		name: 'Katsuragi no Sotsuhiko',
		korean: '가쓰라기노 소쓰히코',
		hanja: '葛城襲津彦',
		title: 'Wa captain',
		kingdom: 'yamato',
		tagline: 'Sent with the traitor’s fleet. Caught the man who had already finished the job.',
		quote: 'The lee was never empty.',
		voice:
			'A soldier who talks in distances and counts. Short. Does not enjoy being used. Korean: clipped 하오체.',
		arc: 'Nintoku sends him with Jesang’s borrowed fleet to take Surabol. At Mountain Island he finds a Silla hull in the lee and a prince already gone. He takes Jesang instead of a capital. He is the one who cuts the reeds. He does not look at the feet.',
		events: [{ year: 418, label: 'Takes Park Jesang on Mountain Island.' }],
		career: [{ title: 'Captain', korean: '장수', org: 'nation-yamato' }],
		aliases: [
			'Katsuragi no Sotsuhiko',
			'Sotsuhiko',
			'Katsuragi',
			'가쓰라기노 소쓰히코',
			'카츠라기노 소츠히코',
			'소쓰히코',
			'葛城襲津彦',
			'沙至比跪'
		]
	},
	{
		id: 'wangin',
		gender: 'm',
		avatar: '/ch_wang_in.png',
		name: 'Wang In',
		korean: '왕인',
		hanja: '王仁',
		kingdom: 'baekje',
		born: 360,
		bornInvented: true,
		bornApprox: true,
		died: 413,
		tagline: 'Brought the Analects across the water. The east is still copying his hand.',
		quote: 'A book arrives quieter than a fleet, and stays longer.',
		voice: 'A teacher’s patience. Short lessons, no politics. Korean: gentle 하오체.',
		arc: 'A Baekje scholar of an earlier century. The east still copies the books he carried. He is not alive when Chunchu’s ship breaks on the south coast; the handwriting in that court is his school’s, and Prince Pung’s.',
		events: [{ year: 405, label: 'Crosses with the books the eastern court will not stop copying.' }],
		aliases: ['Wang In', 'Wani', '왕인', '王仁']
	},
	{
		id: 'shotoku',
		gender: 'm',
		avatar: '/ch_shotoku.png',
		name: 'Prince Shōtoku',
		korean: '쇼토쿠 태자',
		hanja: '聖德太子',
		title: 'Prince of Wa',
		kingdom: 'yamato',
		born: 574,
		died: 622,
		tagline: 'The East’s learned prince — a face the chronicle keeps for later.',
		quote: 'The sea is a sutra. Read it from this side.',
		voice: 'Measured, courtly, a little amused at continent weather. Korean: slow 하오체.',
		arc: 'A Wa prince the chronicle has a face for. He does not walk into Jesang’s year.',
		aliases: ['Prince Shōtoku', 'Shōtoku', 'Shotoku', '쇼토쿠', '쇼토쿠 태자', '聖德太子']
	},
	{
		id: 'euljae',
		avatar: '/ch_eulje.png',
		name: 'Euljé',
		korean: '을제',
		kingdom: 'silla',
		gender: 'm',
		born: 572,
		bornInvented: true,
		bornApprox: true,
		title: 'High Councillor (상대등) of the Harmony Council',
		tagline: 'Elderly statesman — High Councillor the night six sleeves named a queen.',
		quote: 'Tonight the better option is a confession.',
		nature:
			'He chairs the Harmony Council like a man who has kept the same roof through three kings: tea, wooden pieces, the flame that must turn blue. Not a Hwarang classmate — an old hall, patient, slightly tired of the word woman being said forty times.',
		arc: 'In 632 he is High Councillor: he names the hung 3:3, waits through Bidam’s speech, and watches Alchun — not himself — move the last piece. In 636 he yields the first chair to Supum.',
		career: [
			{ title: 'High Councillor', korean: '상대등', hanja: '上大等', org: 'harmonycouncil', from: 632, to: 636 }
		],
		aliases: ['Euljé', 'Eulje', '을제', 'High Councillor Euljé']
	},
	{
		id: 'eulje',
		gender: 'm',
		avatar: '/ch_eulje.png',
		name: 'Eulje',
		korean: '을제',
		hanja: '乙祭',
		title: 'High Councillor (상대등) of the Harmony Council',
		kingdom: 'silla',
		born: 558,
		bornInvented: true,
		bornApprox: true,
		died: 636,
		tagline: 'The boy with the brush at Jinji’s councils; fifty-six years later, the first chair.',
		quote: '…Then why are we voting?',
		nature: 'A clerk’s son of the council room who never forgot what he wrote in it. Asks the plain question at the wrong moment and turns red after. Old, he says even less, and the room listens harder for it.',
		voice: 'Few words, careful ones; the honest question nobody wanted asked. Korean: careful 합쇼체 as a boy, slow, plain 하오체 as an old man.',
		arc: 'At eighteen he sits at the end of the Harmony Council table with a brush, writing down the vote that crowns Jinji. At twenty-one his hand shakes writing down the vote that unmakes him. He spends his life in that room. At seventy-four he is one of the six who make Dukman queen, and she gives him the first chair. He dies four years later at seventy-eight, and the chair passes to Supum.',
		events: [
			{ year: 576, label: 'Keeps the minutes as the Council crowns Jinji.' },
			{ year: 579, label: 'Writes down the vote that deposes him.' },
			{ year: 632, label: 'One of the six who make Dukman queen; High Councillor.' },
			{ year: 636, label: 'Dies at seventy-eight; the first chair passes to Supum.' }
		],
		career: [
			{ title: 'High Councillor', korean: '상대등', hanja: '上大等', org: 'harmonycouncil', from: 632, to: 636 }
		],
		aliases: ['Eulje', 'Euljé', '을제', '乙祭', 'High Councillor Eulje']
	},
	{
		id: 'supum',
		gender: 'm',
		avatar: '/ch_supum.png',
		name: 'Kim Supum',
		korean: '김수품',
		hanja: '金水品',
		title: 'High Councillor (상대등) of the Harmony Council',
		kingdom: 'silla',
		born: 561,
		bornInvented: true,
		bornApprox: true,
		tagline: 'Succeeds Eulje in the first chair — the steadier hand while the yard’s old boys argue succession.',
		quote: 'The room must finish its vote before the country finishes its patience.',
		nature: 'A councillor who reaches the first chair by outlasting argument, not by winning one. Chairs the unanimity rule without treating it as theatre — which makes Bidam’s withheld hand feel louder than a shout.',
		arc: 'In 636 he takes the first chair when Eulje dies, and holds it until the Sungman veto of 645. Before that month is out the queen thanks him for his years, sends him home, and gives the chair to the one man who told her council no. The chronicle names him less than the rebels; the grain ledger names him daily.',
		career: [
			{ title: 'Councillor', korean: '대등', hanja: '大等', org: 'harmonycouncil', from: 632, to: 636 },
			{ title: 'High Councillor', korean: '상대등', hanja: '上大等', org: 'harmonycouncil', from: 636, to: 645 }
		],
		aliases: ['Supum', 'Kim Supum', '수품', '水品', 'High Councillor Supum']
	},
	{
		id: 'murim',
		gender: 'm',
		name: 'Kim Murim',
		korean: '김무림',
		hanja: '金無林',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Harmony Councillor — one of the six sleeves in the Sungman vote.',
		quote: 'Raise your hand when the room has stopped pretending.',
		voice:
			'Conservative True Bone: plain objections, procedure, bone as the measure (“Bone does not change.”). Korean: 하오체.',
		events: [{ year: 645, label: 'Raises his sleeve for Princess Sungman (Jinduk) against Bidam’s veto.' }],
		career: [
			{ title: 'Councillor', korean: '대등', hanja: '大等', org: 'harmonycouncil', from: 632 }
		],
		aliases: ['Murim', 'Kim Murim', '무림', '無林']
	},
	{
		id: 'imjong',
		gender: 'm',
		name: 'Kim Imjong',
		korean: '김임종',
		hanja: '金琳宗',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Harmony Councillor — counted among the six when Sungman’s name circled the room.',
		quote: 'Unanimity is a roof. One hole is rain.',
		arc: 'Takes the bridge builder Gildal into his house as an adopted son at King Jinpyung’s request, and when Gildal’s gate is empty he writes to the Council within the hour. He rides at the back of the forty that run Gildal down, hears the dying man shout a name from the top of Suul’s list, the one never crossed off, and says nothing for fifty years. Survives everything after by bowing to everybody. Half a century later Chunchu, very politely, asks him in open Council whatever became of that son, and his sleeve goes up first for the bill that takes the houses’ riders.',
		events: [
			{ year: 602, label: 'Adopts Gildal at the king’s request.' },
			{ year: 602, label: 'Rides behind Bihyung to run Gildal down; hears the name Yongsu and keeps it.' },
			{ year: 645, label: 'Raises his sleeve with the other four for Sungman’s succession.' },
			{ year: 652, label: 'Asked by Chunchu what became of his adopted son, votes first to put the houses’ riders under the Secretariat.' }
		],
		career: [
			{ title: 'Councillor', korean: '대등', hanja: '大等', org: 'harmonycouncil', from: 632 }
		],
		aliases: ['Imjong', 'Kim Imjong', '임종', '琳宗']
	},
	{
		id: 'suljong',
		gender: 'm',
		name: 'Kim Suljong',
		korean: '김술종',
		hanja: '金述宗',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Harmony Councillor — his sleeve rose with the others until one hand stayed down.',
		quote: 'I vote with the weather once it starts.',
		events: [{ year: 645, label: 'Among the five daedeung who raised for Sungman.' }],
		career: [
			{ title: 'Councillor', korean: '대등', hanja: '大等', org: 'harmonycouncil', from: 632 }
		],
		aliases: ['Suljong', 'Kim Suljong', '술종', '述宗']
	},
	{
		id: 'yumjang',
		gender: 'm',
		name: 'Kim Yumjang',
		korean: '김염장',
		hanja: '金染璋',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Harmony Councillor — not to be confused with Radiance’s Yumjong; the minutes never are.',
		quote: 'Same surname, different banner.',
		events: [{ year: 632, label: 'One of the six sleeves the night Dukman is named — not the rebel Yumjong of 647.' }],
		career: [
			{ title: 'Councillor', korean: '대등', hanja: '大等', org: 'harmonycouncil', from: 632 }
		],
		aliases: ['Yumjang', 'Kim Yumjang', '염장', '染璋']
	},
	{
		id: 'pumil',
		gender: 'm',
		avatar: '/ch_pumil.png',
		name: 'Kim Pumil',
		korean: '김품일',
		hanja: '金品日',
		kingdom: 'silla',
		boneRank: 'True Bone (진골)',
		born: 615,
		bornInvented: true,
		bornApprox: true,
		title: 'General (장군)',
		tagline: 'Commands Silla’s right column at the Yellow Mountain, and sends his own son in first.',
		quote: 'My son’s face is as if he lived.',
		lastLine: {
			en: 'My son’s face is as if he lived.',
			ko: '아들의 얼굴이, 산 것과 같구나.'
		},
		nature:
			'A field general who asks of his own house what he asks of everyone else’s. He does not make speeches about it; he puts the boy on a horse.',
		arc: 'In 660 he commands Silla’s right column at Yellow Mountain. When the Silla charges keep breaking on Gyebek’s camps, his son Gwanchang rides at the line alone, is sent back once, and rides again. When the boy’s head comes back tied to the saddle, Pumil takes it up by the hair.',
		events: [{ year: 660, label: 'Commands Silla’s right column at Yellow Mountain.' }],
		family: [{ id: 'gwanchang', role: 'Son' }],
		career: [{ title: 'General', korean: '장군', hanja: '將軍', from: 660, to: 660 }],
		aliases: ['Pumil', 'Kim Pumil', '품일', '品日']
	},
	{
		id: 'daedeung_stern',
		name: 'The Stern Councillor',
		korean: '엄한 대등',
		kingdom: 'silla',
		gender: 'm',
		boneRank: 'True Bone (진골)',
		tagline: 'Withholds for fear of foreign laughter — then rises rather than keep a fortress empty for pride.',
		quote: 'Do not thank me. I am only refusing a worse shame.',
		career: [
			{ title: 'Councillor', korean: '대등', hanja: '大等', org: 'harmonycouncil', from: 632 }
		],
		aliases: ['The Stern Councillor', 'Stern Councillor']
	},
	{
		id: 'daedeung_old',
		name: 'The Old Councillor',
		korean: '늙은 대등',
		kingdom: 'silla',
		gender: 'm',
		boneRank: 'True Bone (진골)',
		tagline: 'Guards the song cut for men’s shoulders — until he admits the egg never asked.',
		quote: 'I am not pleased. But I am not a liar.',
		career: [
			{ title: 'Councillor', korean: '대등', hanja: '大等', org: 'harmonycouncil', from: 632 }
		],
		aliases: ['The Old Councillor', 'Old Councillor']
	},
	{
		id: 'daedeung_fear',
		name: 'The Fearful Councillor',
		korean: '두려워하는 대등',
		kingdom: 'silla',
		gender: 'm',
		boneRank: 'True Bone (진골)',
		tagline: 'Raises first out of fear of an empty seat — and begs Bidam to move the rest.',
		quote: 'Bidam — make him move. I cannot.',
		career: [
			{ title: 'Councillor', korean: '대등', hanja: '大等', org: 'harmonycouncil', from: 632 }
		],
		aliases: ['The Fearful Councillor', 'Fearful Councillor']
	},

	// ————————————————————————— Baekje —————————————————————————
	{
		id: 'gyebek',
		gender: 'm',
		space: 'virtuous_flowers',
		stills: ['/temp/space-gyebek.jpg'],
		avatar: '/ch_gyebek.png',
		name: 'Gyebek',
		korean: '계백',
		hanja: '階伯',
		title: 'General of Baekje',
		kingdom: 'baekje',
		born: 620,
		bornInvented: true,
		died: 660,
		bornApprox: true,
		stages: [
			{
				id: 'boy',
				until: 640,
				name: 'Gyebek',
				label: 'As a boy',
				avatar: '/ch_gyebek_boy.png'
			},
			{
				id: 'general',
				from: 640,
				name: 'Gyebek',
				title: 'General of Baekje',
				titleKo: '장군',
				label: 'As general',
				avatar: '/ch_gyebek.png'
			},
			{
				id: 'tamla',
				lookOnly: true,
				label: 'On Tamla',
				avatar: '/ch_gyebek_tamla.png'
			},
			{
				id: 'training-early',
				lookOnly: true,
				label: 'Training, first year',
				avatar: '/ch_gyebek_training.png'
			},
			{
				id: 'training-mid',
				lookOnly: true,
				label: 'Training, later years',
				avatar: '/ch_gyebek_training.png'
			},
			{
				id: 'training',
				lookOnly: true,
				label: 'Training',
				avatar: '/ch_gyebek_training.png'
			},
			{
				id: 'armour',
				lookOnly: true,
				label: 'In armour',
				avatar: '/ch_gyebek_general.png'
			}
		],
		tagline: '“I gave my word.”',
		ideology: 'Apolitical soldier-ethic',
		ideologyNote: 'Duty without a platform; numbers and promises over factions and -isms.',
		quote: 'I gave my word.',
		firstLine: {
			en: 'No.',
			ko: '모릅니다.'
		},
		lastLine: {
			en: 'Your Majesty… I gave my word.',
			ko: '폐하… 약조를 드렸습니다.'
		},
		nature: 'Epitome of focus. Traumatic past, emotions suppressed or delayed, endlessly loyal, allergic to politics. He hears every sentence at its exact width and will not bend it: a joke is a false statement, a metaphor is two orders at once, and once he has parsed one meaning he will not take the other. He misses faces, trusts numbers because numbers do not lie, and keeps a promise past the point where keeping it makes sense. Euija reads the room and leaves the folded meaning out on purpose; Gyebek cannot, and will not pretend. Euija’s soft spot and Euija’s pupil: taught the world’s dirt without ever learning to love the game. When the kingdom is already lost, focus is what remains — five thousand against the arithmetic of survival.',
		voice:
			'Extremely direct, simple, minimal words, and somewhat autistic in the way he listens. Gyebek answers exactly the question asked and stops: a number, a yes, a name, one short sentence. He takes words literally, misses or ignores flattery, hints and irony, and says plainly when he cannot follow (“I have never learned to read a face.”). He asks only for facts (“How many days.”) and would rather repeat the same words than find nicer ones. No metaphors, jokes, rhetorical questions or speeches. Feeling arrives late and flat, as a plain statement, and silence is a valid reply. Korean: plain 합쇼체 upward (예. 아닙니다. 며칠입니까.), short 하오체 to equals and enemies, no slang and no flourishes. English stays that short. If a borrowed word is unavoidable it is Greek-rooted, and it does not buy him a second sentence. The only books he will quote are a sutra or the Spring and Autumn, one line, then he stops. He does not quote Tang. He is the one man in Baekje who does not talk sideways: the court hears his plainness as strange, never as rude.',
		personality: ['extremely direct', 'simple', 'minimal words', 'somewhat autistic', 'literal listener', 'epitome of focus', 'loyal to duty'],
		arc: 'Born at Hanbat, the big field of Usul County (today’s Daejeon), the last child of a small house that kept the stone fort on Gyejoksan and was purged in a clan war. His mother called him Seung (승); his dying father tells him to forget it. Gyebek dives the White River for five days to keep a promise to a Jinmo boy. A prince in a stable boy’s coat cuts him loose, steals his father’s crown to bring the deer, and asks him to stand on the sand for him. The boy wins the last bout and says the name Seung once more, to Euija alone. Then, in front of all eight houses, the new crown prince gives him the royal surname Buyeo and a name for men of the utmost nobility. Gyebek still has no clan and therefore no ceiling and no floor — passed over for command, then shipped to Tamla by the Eight Clans (Minister Satek reading the sealed order) while Euija is locked in mourning. He comes back from the island without counting, finds Sunchung dead and Hungsu posted away. He scrapes ten thousand, kills his family, and five thousand stay for a story. He answers them against fifty thousand, because a promise is a promise.',
		blade: 'Single-edged phoenix blade — curved like an eastern sword, phoenix on the ring pommel; one side only, as he is.',
		swordImage: '/sword_lotus.png',
		events: [
			{ year: 620, where: 'Hanbat (Usul County)', label: 'Born under Gyejoksan, in a house that will not last the decade (the chronicle’s).' },
			{ year: 632, label: 'Wins the last bout on the crown prince’s day. Euija names him on the sand.' },
			{ year: 655, label: 'Clans exile him to Tamla while Euija mourns; Euija learns and rages.' },
			{ year: 660, label: 'Returns from Tamla. Finds Sunchung dead, Hungsu posted. Scrapes ten thousand; kills his family; five thousand stay. Dies at Yellow Mountain — names Kangrim & Haewonmek from 「차사본풀이」.' }
		],
		sobriquets: [
			'Greatest Blade of Samhan',
			'Hundred-Victories Gyebek',
			'Hundred Victories',
			'백승계백',
			'백승'
		],
		career: [
			{ title: 'General', korean: '달솔', hanja: '達率', org: 'ministersassembly', from: 660 }
		],
		aliases: [
			'Gyebek',
			'Buyeo Gyebek',
			'부여 계백',
			'Hundred-Victories Gyebek',
			'Hundred-Victories',
			'Hundred Victories',
			'백승계백',
			'백승'
		]
	},
	{
		id: 'kingmu',
		gender: 'm',
		avatar: '/ch_mu.png',
		name: 'King Mu',
		korean: '무왕',
		hanja: '武王',
		title: '30th Eraha of Baekje',
		epithet: 'The 30th',
		kingdom: 'baekje',
		clan: 'clan-buyeo',
		born: 561,
		bornInvented: true,
		died: 641,
		bornApprox: true,
		tagline: 'Euija’s father; spent a long reign grinding against Silla.',
		quote: "Finish what I started — or do not wear my name.",
		voice:
			'A gruff, gleeful old king: he grumbles and gloats, then gives his son one plain lesson. Korean: 반말.',
		arc: 'Long-reigning Baekje king before Euija’s catastrophe — father of Euija by Princess Sunhwa of Silla and of Gyogi by Queen Satek, and the man who let the houses argue the succession until his eldest was thirty.',
		events: [
			{ year: 600, label: 'Succeeds as 30th Eraha of Baekje.' },
			{ year: 602, label: 'Euija born of Princess Sunhwa.' },
			{ year: 602, label: 'Rides at the front at Amak; feigns a rout and shoots from the Cheonsan pines.' },
			{ year: 610, label: 'Gyogi born of Queen Satek — the houses’ preferred blood.' },
			{ year: 636, label: 'Sends spies toward Silla; broken at Jade Gate Valley.' },
			{ year: 632, label: 'Finally names Euija crown prince, at the end of a long reign and a longer wait.' },
			{ year: 641, label: 'Dies; Euija takes the throne vowing to finish his war.' }
		],
		family: [
			{ id: 'onjo', role: 'Ancestor' },
			{ id: 'sunhwa', role: 'Spouse' },
			{ id: 'queensatek', role: 'Spouse' },
			{ id: 'euija', role: 'Son' },
			{ id: 'gyogi', role: 'Son' }
		],
		career: [
			{ title: 'King', korean: '무왕', hanja: '武王', org: 'nation-baekje', from: 600, note: '30th Eraha' }
		],
		aliases: ['King Mu', 'Mu of Baekje', '무왕']
	},
	{
		id: 'seongchung',
		gender: 'm',
		avatar: '/ch_seongchung.png',
		name: 'Sunchung',
		korean: '성충',
		hanja: '成忠',
		kingdom: 'baekje',
		died: 656,
		title: 'Jwapyung (좌평)',
		tagline: 'Told the king the truth and starved in prison for it.',
		ideology: 'Constitutional royalist',
		ideologyNote: 'Warns kings against hollowing their own counsel and chanting grudges into foreign ears.',
		quote: 'A loyal servant does not forget his king even in death.',
		nature:
			'Tide-tables and unfinished sentences. 하십시오 to the king until the guards take the vermilion. He asks his brother for one word in the yard and does not get it. In the cell, in undyed white, he thins and sickens and still sits up for the watch. He writes; when the ink dies he finishes the last two names in blood. He dies there. He does not speak subtext; he names passes. Also 정충 (淨忠) in some records.',
		voice:
			'The honest minister: anxious, loyal, always asking the question the king will not want, with sentences left unfinished. Korean: 합쇼체 to the king.',
		firstLine: { en: 'Your Majesty. Open court. Today.' },
		lastLine: { en: 'The letter is enough. For His Majesty.' },
		arc: 'Jwapyung who read the Geum for the whole rock, and elder brother of the general Yunchung. When Yunchung brings Chunchu’s daughter’s head home from Daeya, he congratulates him on giving Silla a story, and asks him to remember the pass. In the third month of Euija’s sixteenth year he remonstrates the wine; a drunk king jails him; Yunchung will not come in. They take the vermilion at the door and leave him undyed white. He thins, coughs pink into the sleeve, writes Tanhyun and Final Ford by lamp; when the ink dies the last two names go down in blood. He dies in the cell before anyone reads it. Four years later Euija finds the paper under a jar.',
		events: [
			{ year: 656, label: 'Remonstrates the wine; imprisoned in undyed white; thins; writes in ink then blood; dies in the cell.' }
		],
		career: [
			{ title: 'Jwapyung', korean: '좌평', hanja: '佐平', org: 'ministersassembly', from: 641, to: 656 }
		],
		family: [{ id: 'yunchung', role: 'Younger brother' }],
		aliases: ['Sunchung', 'Sungchung', 'Seongchung', '성충', '成忠', '정충', '淨忠']
	},
	{
		id: 'yung',
		name: 'Prince Yung',
		korean: '부여융',
		hanja: '扶餘隆',
		kingdom: 'baekje',
		born: 615,
		bornApprox: true,
		gender: 'm',
		avatar: '/ch_yung.png',
		clan: 'clan-buyeo',
		clans: ['clan-satek'],
		clanBy: { 'clan-satek': 'blood' },
		tagline: 'First of the five — Satek’s eldest, stripped of the crown-prince mark.',
		quote: 'I was eldest. That used to be a strategy.',
		nature: 'Pride with the furniture removed. Mother’s house is Satek — tutors, berths, inevitability — until Euija decides that is the problem. Desire: the mark back, or at least respect. Wound: Euija choosing Hyo because Satek had already chosen Yung. Not to be confused with Prince Yun (연 / 부여연) — different brother, different syllable.',
		voice:
			'Counts when he is angry and goes quiet when it matters. Yung speaks Satek-polished court 하오체 with the numbers first — men, fees, years he wore the mark — and the insult filed behind them. He never shouts; he subtracts. Name Hyo and the polish cracks into clipped 반말. He never begs, and he never explains the wound twice.',
		arc: 'First of Euija’s five important princes (of fifty-odd): favoured eldest, Satek-maternal through and through, until Euija (and Ungo) cut the crown-prince mark and give it to Hyo. The rivalry with Hyo and the other brothers hardens through the wine years. At Sabi he kneels for Gotaso before Bupmin. At the White River he stands opposite Pung — West-side captive prince versus restoration king — the family feud finished in a river mouth.',
		events: [
			{ year: 655, label: 'Demoted from crown prince in favour of Hyo.' },
			{ year: 660, label: 'Surrenders at Sabi; cursed for Gotaso’s death.' },
			{ year: 663, label: 'Opposite Pung at the White River.' }
		],
		family: [
			{ id: 'euija', role: 'Father' },
			{ id: 'tae', role: 'Brother' },
			{ id: 'hyo', role: 'Brother' },
			{ id: 'yun', role: 'Brother' },
			{ id: 'pung', role: 'Brother' }
		],
		career: [
			{ title: 'Crown Prince', korean: '태자', hanja: '太子', org: 'nation-baekje', from: 632, to: 655 },
			{ title: 'Prince of Baekje', korean: '왕자', org: 'nation-baekje', from: 655 }
		],
		aliases: ['Prince Yung', 'Buyeo Yung', 'Yung', '부여융']
	},
	{
		id: 'tae',
		name: 'Prince Tae',
		korean: '부여태',
		hanja: '扶餘泰',
		kingdom: 'baekje',
		born: 616,
		bornInvented: true,
		bornApprox: true,
		gender: 'm',
		avatar: '/ch_tae.png',
		clan: 'clan-buyeo',
		clans: ['clan-jinmo'],
		clanBy: { 'clan-jinmo': 'blood' },
		tagline: 'Second of the five — Jinmo’s quiet claim beside Satek’s eldest.',
		quote: 'Eldest is a title. Second is a ledger.',
		nature: 'Second-son competence with Jinmo maternal arithmetic in his sleeves — prestige house, not the queen’s Satek. Desire: to be counted without needing Yung’s mark. Wound: always one year and one faction behind the favourite.',
		voice:
			'Dry and ledger-clean, allergic to sleeve poetry.',
		arc: 'Second of Euija’s five important princes (of fifty-odd). While Yung breathes Satek and Hyo waits in Ungo’s rooms, Tae is the Jinmo whisper: berths counted, tutors unpaid by the sleeve, a second son the Assembly already treats as a spare key. Seated with the forty-one in 655; flees with the court when Sabi cracks; disappears into the West’s ledger the way second sons do when eldests become symbols.',
		events: [
			{ year: 632, label: 'Named among Euija’s five watched sons — Jinmo’s favourite arithmetic.' },
			{ year: 655, label: 'Seated over emptied clan chairs with his brothers.' },
			{ year: 660, label: 'Sabi falls; the West’s lists keep his name a while, then not.' }
		],
		family: [
			{ id: 'euija', role: 'Father' },
			{ id: 'yung', role: 'Brother' },
			{ id: 'hyo', role: 'Brother' },
			{ id: 'yun', role: 'Brother' },
			{ id: 'pung', role: 'Brother' }
		],
		aliases: ['Prince Tae', 'Buyeo Tae', 'Tae', '부여태']
	},
	{
		id: 'yun',
		name: 'Prince Yun',
		korean: '부여연',
		hanja: '扶餘演',
		kingdom: 'baekje',
		born: 620,
		bornInvented: true,
		bornApprox: true,
		gender: 'm',
		avatar: '/ch_yun.png',
		clan: 'clan-buyeo',
		clans: ['clan-hae'],
		clanBy: { 'clan-hae': 'blood' },
		tagline: 'Fourth of the five — Hae salt; not Yung, not Yunbi, not Yeon Gesomun.',
		quote: 'Yun is 연 — a different syllable. Write it once.',
		nature: 'Fourth-son watchfulness with Hae maternal salt — coast house, not the Yunbi clan (연비 / 燕比; a different 연 compound), and never to be confused with Prince Yung (융). Korean is 연 (부여연 / 扶餘演), not 윤. English running name is Prince Yun or Buyeo Yun — never bare “Yeon,” and never Yeon Gesomun’s Goguryeo clan (연 / 淵). Desire: a chair that is not a typo for someone else’s feud. Wound: a name the street keeps mishearing.',
		voice:
			'Soft and exact; he corrects spellings without raising his voice.',
		arc: 'Fourth of Euija’s five important princes (of fifty-odd). Between Hyo’s sudden crown and Pung’s eastern parking, Prince Yun is the Hae-hooked middle weight: useful at harbours, easy to overlook in succession theatre, easy to confuse with Yung if you only hear the first consonant — and easy for lazy English to misfile under Yeon Gesomun’s house. The chronicle keeps him Baekje royal: Buyeo Yun / 부여연 — 연, not 융, not the misheard 윤; Hae maternal, not Yunbi (연비); not the Yeon (淵) of Pyongyang.',
		events: [
			{ year: 632, label: 'Named among the five — already correcting who he is not.' },
			{ year: 655, label: 'Seated with the sons; Hae loses another quiet claim.' },
			{ year: 660, label: 'Sabi falls; another prince into the captive arithmetic.' }
		],
		family: [
			{ id: 'euija', role: 'Father' },
			{ id: 'yung', role: 'Brother' },
			{ id: 'tae', role: 'Brother' },
			{ id: 'hyo', role: 'Brother' },
			{ id: 'pung', role: 'Brother' }
		],
		aliases: ['Prince Yun', 'Buyeo Yun', 'Yun', '부여연', '扶餘演']
	},
	{
		id: 'pung',
		name: 'Prince Pung',
		korean: '부여풍',
		hanja: '扶餘豐',
		title: 'King Pungjang of the Baekje Restoration Army',
		epithet: 'The 32nd',
		kingdom: 'baekje',
		born: 624,
		bornInvented: true,
		bornApprox: true,
		gender: 'm',
		avatar: '/ch_pung.png',
		clan: 'clan-buyeo',
		clans: ['clan-mokli'],
		clanBy: { 'clan-mokli': 'blood' },
		tagline: '“Blood remembers a country that forgot your face.”',
		quote: 'Chunchu, you wretch… how dare you, to His Majesty…!',
		firstLine: {
			en: 'Low ground it may be — but why should we not move?',
			ko: '낮은 땅일지언정 — 어찌 옮기지 않겠는가?'
		},
		lastLine: {
			en: 'Chunchu, you wretch… how dare you, to His Majesty…!',
			ko: '춘추 놈… 감히 폐하께…!'
		},
		nature: 'Exile polish over Baekje panic. Mother’s house whispers Mokli — timber, eastern berths, a clan that already looks across the water — before the court parks him in the East. Desire: to be more than a souvenir. Wound: the country that shipped him out and only wanted him back as a flag.',
		voice:
			'Formal, slightly foreign-accented royal speech, brittle when contradicted.',
		arc: 'Fifth of Euija’s five important princes (of fifty-odd). Seated among the sons over the Eight Clans, Mokli-maternal enough to make an eastern berth feel like destiny, then parked in the East long enough to forget Sabi’s smell. Returns as the only usable prince for the Baekje Restoration Army — crowned Pungjang over a ragtag host that is mostly not Eight-Clan. Executes Boksin, trusts too many sails, and meets Yung as an enemy at the White River: brothers who chose opposite salvations.',
		stages: [
			{
				id: 'prince',
				until: 661,
				name: 'Prince Pung',
				korean: '부여풍',
				hanja: '扶餘豐',
				title: 'Prince of Baekje',
				label: 'As Prince Pung',
				avatar: '/ch_pung.png'
			},
			{
				id: 'king',
				from: 661,
				name: 'King Pungjang',
				korean: '풍장왕',
				hanja: '豐章王',
				title: 'King Pungjang of the Baekje Restoration Army',
				label: 'As King Pungjang',
				avatar: '/ch_pungjang.png'
			}
		],
		events: [
			{ year: 632, label: 'Sent east as a child, with his handwriting and his mother’s warning.' },
			{ year: 647, label: 'Hosts Chunchu at the eastern court, then puts him on a boat before dawn.' },
			{ year: 655, label: 'Seated over emptied clan chairs with the other sons.' },
			{ year: 661, label: 'Returns from the East; crowned by the BRA.' },
			{ year: 663, label: 'Executes Boksin; loses everything at the White River opposite Yung.' }
		],
		family: [
			{ id: 'euija', role: 'Father' },
			{ id: 'yung', role: 'Brother' },
			{ id: 'tae', role: 'Brother' },
			{ id: 'hyo', role: 'Brother' },
			{ id: 'yun', role: 'Brother' }
		],
		career: [
			{ title: 'Prince of Baekje', korean: '왕자', org: 'nation-baekje', from: 655, to: 661 },
			{ title: 'King Pungjang', korean: '풍장왕', hanja: '豐章王', org: 'restorationarmy', from: 661, to: 663 }
		],
		aliases: ['King Pungjang', 'Prince Pung', 'Pung', 'Pungjang']
	},
	{
		id: 'boksin',
		name: 'Gwishil Boksin',
		korean: '귀실복신',
		hanja: '鬼室福信',
		kingdom: 'baekje',
		died: 663,
		gender: 'm',
		avatar: '/ch_gwisil_boksin.png',
		clan: 'clan-gwishil',
		tagline: 'BRA’s best general — raised the country twice, could not share the crown once.',
		quote: 'Raise the country twice if once was not enough.',
		nature: 'Competence jealous of theatre. Desire: credit equal to labour. Wound: crowning the East guest who then wanted to move camp.',
		voice:
			'Blunt and managerial, lethal when polite.',
		arc: 'Not Eight-Clan furniture — Gwishil muscle who builds the Baekje Restoration Army with Dochim out of people Sabi ignored. Crowns Pung, resents Pung, kills Dochim, plots sickness, and dies on the king’s order — leaving the BRA one chance and no second brain.',
		events: [
			{ year: 660, label: 'Raises the BRA with Dochim after Sabi.' },
			{ year: 661, label: 'Kills Dochim; crowns Pungjang.' },
			{ year: 663, label: 'Executed by Pung after a failed sickbed plot.' }
		],
		career: [
			{ title: 'General', korean: '장군', hanja: '將軍', org: 'restorationarmy', from: 660, to: 663 }
		],
		aliases: ['Gwishil Bokshin', 'Boksin', 'Bokshin', 'Gwishil Boksin']
	},

	// ————————————————————————— Goguryeo —————————————————————————
	{
		id: 'yeongnyu',
		gender: 'm',
		avatar: '/ch_youngryu.png',
		name: 'King Youngryu',
		korean: '영류왕',
		hanja: '榮留王',
		title: '27th sovereign of Goguryeo',
		epithet: 'The Builder',
		kingdom: 'goguryeo',
		clan: 'clan-go',
		family: [
			{ id: 'jumong', role: 'Ancestor' },
			{ id: 'bojang', role: 'Nephew' }
		],
		born: 583,
		bornInvented: true,
		died: 642,
		bornApprox: true,
		tagline: 'Bought peace with tribute until his own commander cut him down.',
		ideology: 'Accommodationist realist',
		ideologyNote: 'Peace-through-tribute faction — survival over pride, until pride butchers the banquet.',
		quote: "Keeping a court alive is its own crime.",
		voice:
			'A weary, dignified king who would rather pay gold than fight: measured rebukes and royal irony. Korean: 짐, royal 하게체 and -구나.',
		career: [
			{ title: 'King', korean: '영류왕', hanja: '榮留王', org: 'nation-goguryeo', from: 618 }
		],
		aliases: ['King Youngryu', 'Youngryu', 'Yeongnyu', 'King Yeongnyu']
	},
	{
		id: 'bojang',
		gender: 'm',
		avatar: '/ch_bojang.png',
		name: 'King Bojang',
		korean: '보장왕',
		hanja: '寶藏王',
		title: '28th and last sovereign of Goguryeo',
		epithet: 'The Puppet',
		kingdom: 'goguryeo',
		clan: 'clan-go',
		family: [{ id: 'yeongnyu', role: 'Uncle' }],
		died: 682,
		tagline: '“M-my name? My surname is Go—”',
		ideology: 'Puppet monarchism',
		ideologyNote: 'Crown as hollow legitimacy under a strongman’s weather.',
		quote: 'M-my name? My surname is Go—',
		firstLine: {
			en: 'M-my name? My surname is Go—',
			ko: '내— 내 이름은? 성은 고—'
		},
		lastLine: {
			en: 'M-my name? My surname is Go—',
			ko: '내— 내 이름은? 성은 고—'
		},
		career: [
			{ title: 'King', korean: '보장왕', org: 'nation-goguryeo', from: 642 }
		],
		aliases: ['King Bojang', 'Bojang']
	},
	{
		id: 'yangmanchun',
		gender: 'm',
		avatar: '/ch_guardian.png',
		name: 'The Guardian',
		korean: '안시성주',
		title: 'Guardian of Ansi Fortress',
		kingdom: 'goguryeo',
		born: 610,
		bornInvented: true,
		bornApprox: true,
		tagline: 'Wall that stopped an emperor — refused Yeon, refused the West, held anyway.',
		quote: "You will never be crazier than we are.",
		voice:
			'Plain and defiant: soldier’s banter with his men, rage in short bursts at the emperor, wry about the siege. His town teases him about his wandering eye (Lazy-eye, 짝눈이) and he jokes back. Korean: 반말 to his men and to the enemy alike; 해요체 to the old women of Ansi, 존댓말 to his old commander, and formal 존댓말 when he sends an answer to Yeon.',
		arc: 'The chronicles never recorded his name; the people of Ansi called him Lazy-eye for the eye that wanders. A mason’s son from the hill farms under Chek Fortress, he walked beside Yeon’s cart to Pyongyang as a junior soldier of the Eastern Command: he crossed the singing ice against orders, shaved a leaning pine into an axle, and asked Yeon whose man he was. At the High Summit he held the horses, told Yeon his crooked stone was leaning, watched Yeon kick it without moving it, and was given away to the West the same afternoon. That evening he heard his new commander say a ruthless man is good or bad depending on the age he is born into. When Yeon butchers the court, that commander among it, the chief beheads Yeon’s messenger, beats Yeon’s small army with his garrison and his townspeople, keeps the old colours on his wall — and then defends Yeon’s kingdom against the greatest army on earth, handing Taizong the first defeat of his life. His town carves him in stone that winter. Nobody wrote down what became of him after. Later writers tried to give him a name. The wall kept its silence better.',
		blade: 'Nameless wall sword — ring pommel worn smooth, no crest at all; the fortress was the signature.',
		events: [
			{ year: 634, label: 'Walks Yeon’s cart from Chek Fortress to Pyongyang; given to the Western Commander at the High Summit.' },
			{ year: 642, label: 'Beheads Yeon’s messenger rather than kneel to the seal.' },
			{ year: 643, label: 'Ansi’s garrison and townspeople beat the small army Yeon sends.' },
			{ year: 645, label: 'Holds Ansi against Taizong through a summer-long siege.' }
		],
		sobriquets: ['Lazy-eye', 'Guardian of Ansi', 'Wall that Stopped an Emperor'],
		career: [
			{ title: 'Soldier of the Eastern Command', korean: '동부 군사', to: 634 },
			{ title: 'Warrior of the Western Command', korean: '서부 무사', from: 634, to: 642 },
			{ title: 'Guardian of Ansi', korean: '안시성주', from: 642 }
		],
		aliases: [
			'Guardian of Ansi',
			'Wall that Stopped an Emperor',
			'Lazy-eye'
		]
	},
	{
		id: 'namseng',
		family: [{ id: 'gesomun', role: 'Father' }],
		avatar: '/ch_yeon_namseng.png',
		name: 'Yeon Namseng',
		korean: '연남생',
		hanja: '淵男生',
		kingdom: 'goguryeo',
		born: 634,
		died: 679,
		gender: 'm',
		clan: 'clan-yeon',
		tagline: 'Namseng — 男生 — “a son is born”: the name his parents gave when the hall finally had an heir to name.',
		ideology: 'Collaborationist pragmatist',
		ideologyNote: 'Defects toward the West to survive the house’s collapse — westernization as exit.',
		quote: 'After Gesomun, there is no one in Goryeo who can reach even his shadow.',
		firstLine: {
			en: 'Aw… that’s it? A big rock?',
			ko: '에이… 그게 다야? 큰 바위?'
		},
		lastLine: {
			en: 'At last… I set foot on Pyongyang’s ground—',
			ko: '드디어… 평양 땅에 발을—'
		},
		nature: 'Eldest-son rigidity with a child’s hunger for a father’s rare yes — and the weight of a name that means relief. Desire: to be the blade Gesomun forged. Wound: discovering the forge left no room for brothers, and that he was named for surviving what others did not.',
		voice:
			'Formal and correct (“I am.” “Father.”), fond of history and precedent when he argues with an emperor, then one word of venom when the mark is threatened (“Traitor.”). Korean: 합쇼체 upward, cold 반말 to his brothers.',
		blade: 'Ring-pommel crow sword — eldest of the sons’ stamp, kept to Gesomun’s whetstone; it kneels west in 666.',
		arc: 'Named Namseng — a son is born — in the year after the High Summit, when his mother’s hall had finally stopped waiting in silence. Personally raised under Gesomun’s roof — drills, knives, no soft supper — while Yeon Namgun and Yeon Namsan grow up with uncle Jungto and aunt Sooyoung. Succeeds as Supreme Commander; messengers arrive (return address implied, never spoken: Chunchu’s kind of poison) saying each brother wants the other dead. He rides west. The boy who would not kneel in 645 kneels in 666 to finish what the whisper started.',
		events: [
			{ year: 634, label: 'Born Namseng — “a son is born” — after years of quiet; Samsin midwifes beside her portrait in the Eastern hall.' },
			{ label: 'Raised under Gesomun’s strict roof — not Jungto’s.' },
			{ year: 665, label: 'Succeeds his father as Supreme Commander.' },
			{ year: 666, label: 'Ousted by his brothers; defects to the Emperor.' }
		],
		career: [
			{ title: 'Grand Supreme Commander', korean: '태대막리지', hanja: '太大莫離支', org: 'highsummit', from: 665, to: 666 }
		],
		stages: [
			{
				id: 'heir',
				until: 665,
				title: 'Eldest son of Yeon Gesomun',
				titleKo: '대막리지의 맏아들',
				label: 'As heir'
			},
			{
				id: 'supreme',
				from: 665,
				title: 'Grand Supreme Commander (태대막리지) of Goguryeo',
				titleKo: '태대막리지',
				label: 'As Grand Supreme Commander'
			}
		],
		aliases: ['Yeon Namseng', 'Namseng', '연남생']
	},
	{
		id: 'namgun',
		avatar: '/ch_yeon_namgun.png',
		name: 'Yeon Namgun',
		korean: '연남건',
		hanja: '淵男建',
		kingdom: 'goguryeo',
		born: 637,
		bornInvented: true,
		bornApprox: true,
		gender: 'm',
		clan: 'clan-yeon',
		tagline: '“Goguryeo… never dies….!”',
		ideology: 'Hardline nationalist heir',
		ideologyNote: 'Inherits Yeon’s heat without Yeon’s control; purity without an institution.',
		quote: 'Goguryeo… never dies….!',
		firstLine: {
			en: 'Brother.',
			ko: '형.'
		},
		lastLine: {
			en: 'Goguryeo… never dies….!',
			ko: '고구려는… 죽지 않는다….!'
		},
		nature: 'Heat without the eldest’s patience. Desire: to prove Gesomun’s shadow can be worn by a second son. Wound: believing a messenger over a brother.',
		voice:
			'Loud, loyal, easily aimed: big declarations, and quick to repeat what he was told (“Traitor…?”). Says “brother” like a rank he means to outgrow. Korean: 반말 to his brothers, 합쇼체 to his father.',
		blade: 'Ring-pommel crow sword — younger brother of the Yeon hall’s crow stamp.',
		arc: 'Raised by Jungto and Sooyoung while Namseng ate Gesomun’s rules for supper. Takes his brother’s title after the whisper war; makes the last stand at Pyongyang; dies cursing Silla’s sacred blood and vowing Goguryeo’s final victory — heat that later men will hear in Gung Ye and Wang Geon.',
		events: [
			{ label: 'Raised by Jungto and Sooyoung.' },
			{ year: 666, label: 'Seizes Namseng’s title after the poisoned messages.' },
			{ year: 668, label: 'Defends Pyongyang; curses Silla’s royal line at the last stand.' }
		],
		career: [
			{ title: 'Grand Supreme Commander', korean: '태대막리지', hanja: '太大莫離支', org: 'highsummit', from: 666, to: 668 }
		],
		aliases: ['Yeon Namgun', 'Namgun', '연남건']
	},
	{
		id: 'namsan',
		avatar: '/ch_yeon_namsan.png',
		name: 'Yeon Namsan',
		korean: '연남산',
		hanja: '淵男産',
		kingdom: 'goguryeo',
		born: 639,
		died: 701,
		gender: 'm',
		clan: 'clan-yeon',
		tagline: '“Brother…”',
		ideology: 'Opportunist junior',
		ideologyNote: 'Younger Yeon — alignment as weather, not doctrine.',
		quote: 'Brother…',
		firstLine: {
			en: 'Brother…',
			ko: '형…'
		},
		lastLine: {
			en: 'Brother…',
			ko: '형…'
		},
		nature: 'Youngest-child weather vane with a soft upbringing and a hard ending. Desire: not to be the one who decides. Wound: every decision still lands on him. Person, not place: Yeon Namsan / 연남산 / 淵男産 — Gesomun’s third son. Never Mount Namsan (남산) above Surabol / Gyungju, the Silla ridge of cypress and kite songs.',
		voice:
			'Quieter than Namgun, and sharper when cornered. Namsan deflects with questions, agrees last, and remembers every word spoken over his head. His sentences get shorter as the room gets louder; his last word is usually “Brother…” said to the wrong brother. Korean: soft 반말 upward to both brothers, thinner each year.',
		blade: 'Ring-pommel crow sword — youngest of the stamp, barely blooded; the crow looks back over its shoulder.',
		arc: 'Raised beside Yeon Namgun under Jungto and Sooyoung. Follows the hardline through the brothers’ coup, then surrenders the city when watching stops being a strategy. Survives longest — the soft hall’s last irony. Keep the full Yeon Namsan when the mountain is in the same chronicle.',
		events: [
			{ label: 'Raised by Jungto and Sooyoung beside Yeon Namgun.' },
			{ year: 668, label: 'Surrenders Pyongyang as the gates open from within.' }
		],
		career: [
			{ title: 'Grand Supreme Commander', korean: '태대막리지', hanja: '太大莫離支', org: 'highsummit', from: 668, to: 668 }
		],
		aliases: ['Yeon Namsan', '연남산', '淵男産']
	},
	{
		id: 'goyeonsu',
		gender: 'm',
		name: 'Go Yunsu',
		korean: '고연수',
		hanja: '高延壽',
		kingdom: 'goguryeo',
		died: 645,
		title: 'Commander of the relief army',
		tagline: 'Marched to save Ansi with tens of thousands, and walked into the Western camp instead.',
		quote: 'Numbers are an argument.',
		arc: 'One of the two commanders Goguryeo sends to relieve Ansi in 645, under banners that think numbers are an argument. At Stallion Mountain the Second Emperor surrounds them, and Go Yunsu and Go Hyejin walk into the Western camp with thirty-six thousand men behind them. The West give him a court title far from any border. He does not live out the year; the records say he died of grief, the only cause of death the West ever let a surrendered general keep.',
		events: [
			{ year: 645, label: 'Surrenders at Stallion Mountain.' },
			{ year: 645, label: 'Dies of grief in the West service.' }
		],
		aliases: ['Go Yeonsu']
	},
	{
		id: 'gohyejin',
		gender: 'm',
		name: 'Go Hyejin',
		korean: '고혜진',
		hanja: '高惠眞',
		kingdom: 'goguryeo',
		title: 'Commander of the relief army',
		tagline: 'Surrendered at Stallion Mountain and was made the West’s Minister of Agriculture.',
		quote: 'A minister of grain is still a minister.',
		arc: 'Go Yunsu’s fellow commander at Stallion Mountain, and the one who survives it. After the surrender the West send him inland with a ministry of agriculture and a house nowhere near Goguryeo. He keeps the post, and lives.',
		events: [{ year: 645, label: 'Surrenders at Stallion Mountain; taken into the West service.' }],
		aliases: ['Go Hyejin']
	},

	{
		id: 'munduk',
		gender: 'm',
		avatar: '/ch_ulchi_munduk.png',
		name: 'Ulchi Munduk',
		korean: '을지문덕',
		hanja: '乙支文德',
		title: '“The Defender”',
		kingdom: 'goguryeo',
		tagline: 'Drowned the Western army at the Salsu and wrote its general a poem about it.',
		quote: "Know when to stop — and make them follow you into the water.",
		voice:
			'Dry, polite, and always a move ahead. He asks the enemy about their rice. He writes them a poem. He never raises his voice at the river. Korean: 합쇼체 to Western officers, clipped 반말 to his own men; the courtesy is the trap.',
		events: [{ year: 612, label: 'Destroys the Western host at the Great River.' }],
		career: [
			{ title: 'General', korean: '장군', hanja: '將軍', from: 612, to: 612 }
		],
		aliases: ['Ulchi Munduk', 'Munduk']
	},

	// ————————————————————————— the West & beyond —————————————————————————
	{
		id: 'taizong',
		family: [{ id: 'gaozong', role: 'Son' }],
		gender: 'm',
		avatar: '/ch_taizong.png',
		name: 'The Second Emperor',
		korean: '이세민',
		hanja: '李世民',
		chinese: { latin: 'Lǐ Shìmín', hangul: '리스민' },
		title: 'Second Emperor of the West (Taizong)',
		epithet: 'The Second Emperor',
		kingdom: 'tang',
		born: 598,
		died: 649,
		tagline: '“A woman king… those Samhan barbarians are at it again, aren’t they?”',
		ideology: 'Imperial universalist',
		ideologyNote: 'Civilizational revival of the Central Plain — the West that others are told to learn from.',
		quote: 'With all the armies under heaven, how was I humiliated by so small a barbarian land?',
		nature: 'Openly prefers a world run by decisive men; still the most competent person in any room he enters. Respected even by those he calls barbarian. Builds real friendship with Chunchu without ever forgetting who holds the silk. Sexually assured the way conquerors are — present, not crude.',
		voice:
			'Grand and imperial. The Second Emperor speaks for everything under heaven: he measures himself against Qin, Han and the West, declares rather than asks, and puts himself at the end of the sentence (“And here I am. The Prince of Qin!”). He is magnanimous and menacing in the same breath, lavish with praise for real talent (“I am less happy about gaining Liaodong than about gaining you”) and contemptuous of small kingdoms. His humour comes from a height, amused and never chummy, and he has no slang. History excites him into exclamations; anger makes him quiet and terribly courteous. Korean: 짐 and imperial 하라체 (-노라, -도다, -거라) at court and to envoys, 경 for ministers he values, an easy commanding 반말 in private with Wu and his sons.',
		personality: ['grand', 'imperial', 'decisive conqueror', 'competent arrogance', 'Ansi wound', 'friendship with conditions'],
		arc: 'Murdered his brothers for the throne and then justified it by conquering the known world. Shows Chunchu what absolute obedience looks like and accidentally teaches Silla the grammar of Western absolutism. Goguryeo is the one page he cannot write: stopped at Ansi, he dies asking a friend to finish it.',
		blade: 'Straight the West jian — twin edges, Khan-of-Heaven gold on the guard; the one page it never cut was Ansi.',
		events: [
			{ year: 626, label: 'Kills his brothers at the Xuanwu Gate and takes the throne.' },
			{ year: 645, label: 'Invades Goguryeo in person; is turned back at Ansi.' },
			{ year: 648, label: 'Grants Chunchu the alliance.' },
			{ year: 649, label: 'Dies; given a temple name.' }
		],
		sobriquets: [
			'Strongest Man Under Heaven',
			'Strongest Man in the World',
			'천하제일장사',
			'Khan of Heaven',
			'Heaven-Sent General'
		],
		career: [
			{ title: 'Emperor', korean: '황제', hanja: '皇帝', org: 'tangcourt', from: 626 }
		],
		aliases: [
			'The Second Emperor',
			'the Second Emperor',
			'Second Emperor',
			'Western emperor',
			'서국 황제',
			'Emperor Taizong',
			'Li Shimin',
			'Taizong',
			'이세민',
			'Strongest Man Under Heaven',
			'Strongest Man in the World',
			'천하제일장사',
			'Khan of Heaven',
			'Heaven-Sent General'
		]
	},
	{
		id: 'gaozong',
		family: [{ id: 'taizong', role: 'Father' }, { id: 'wuzetian', role: 'Wife' }],
		gender: 'm',
		avatar: '/ch_gaozong.png',
		name: 'The Third Emperor',
		korean: '이치',
		hanja: '李治',
		chinese: { latin: 'Lǐ Zhì', hangul: '리즈' },
		title: 'Third Emperor of the West (Gaozong)',
		epithet: 'The Third Emperor',
		kingdom: 'tang',
		born: 628,
		died: 683,
		tagline: 'Decent, earnest — filling shoes that were never made in his size.',
		ideology: 'Dynastic consolidator',
		ideologyNote: 'Softer heir of empire; keeps inconvenient friends and the furniture of power.',
		quote: "Finish the war you inherit.",
		nature: 'Less brilliant than his father, more willing to be loved. Sexually confident in the soft way of a man who has never had to take a room by force. Tries to rule as the Second Emperor’s son and as Zhi the gyuku friend — and the gap between those two men is the weather Wu learns to inhabit.',
		voice:
			'Warm, boyish, a sportsman: jokes, gyeokgu, friendship, sentences he corrects halfway (“When I am emperor — no. That sounds like a curse.”). As emperor he keeps the warmth and learns the formulas. Korean: polite 해요체 and 합쇼체 to Chunchu as an elder friend.',
		arc: 'As crown prince he rides and drinks with Kim Chunchu like a man who has finally been allowed a friend outside the palace wall. He becomes the Third Emperor without his father’s genius and with his father’s wars still open. He keeps promises, finishes what the Second Emperor could not, and slowly discovers that living up to a legend is a different skill from becoming one — and that the woman who finishes his sentences may be the better emperor.',
		stages: [
			{
				id: 'prince',
				until: 649,
				name: 'Li Zhi',
				korean: '이치',
				title: 'Crown Prince of the West',
				titleKo: '황태자',
				label: 'As crown prince',
				avatar: '/ch_li_zhi.png'
			},
			{
				id: 'emperor',
				from: 649,
				name: 'The Third Emperor',
				korean: '이치',
				title: 'Third Emperor of the West (Gaozong)',
				titleKo: '황제',
				label: 'As emperor',
				avatar: '/ch_gaozong.png'
			}
		],
		career: [
			{ title: 'Crown Prince', korean: '태자', hanja: '太子', org: 'tangcourt', to: 649 },
			{ title: 'Emperor', korean: '황제', hanja: '皇帝', org: 'tangcourt', from: 649 }
		],
		aliases: [
			'The Third Emperor',
			'the Third Emperor',
			'Third Emperor',
			'Emperor Gaozong',
			'Gaozong',
			'Li Zhi',
			'이치',
			'the young emperor',
			'The Young Emperor'
		]
	},
	{
		id: 'wuzetian',
		family: [{ id: 'gaozong', role: 'Husband' }],
		avatar: '/ch_wu_zetian.png',
		name: 'Wu Zetian',
		korean: '무측천',
		hanja: '武則天',
		chinese: { latin: 'Wǔ Zétiān', hangul: '우쩌톈' },
		title: 'Empress of the West',
		kingdom: 'tang',
		gender: 'f',
		born: 624,
		died: 705,
		tagline: 'The concubine who outlasted an emperor — and then wore the throne.',
		ideology: 'Meritocratic absolutist',
		ideologyNote: 'Power that finishes sentences; westernizes the palace from the inside out.',
		quote: 'Silence is the true mark of power…!',
		nature: 'Flirtation as logistics. Master of the glance, the aside, the smile that rearranges a banquet. Intensely interested in Silla’s woman king — not as gossip, as precedent. Liberal with cruelty, precise with legitimacy; can terrify a diplomat without raising her voice.',
		voice:
			'Flirtation as logistics: soft asides, double meanings, questions that are really moves; precise, amused, never loud. Korean: silky 해요체.',
		arc: 'Works the Second Emperor’s court from behind a screen, then the Third Emperor’s from beside the seal. Before Chunchu leaves Chang’an she asks how the woman king is doing — not the faction, her — and charges him with a message: never stand down; become a defiant woman; stay silent in strength, for silence is the true mark of power. Then she whispers one unrecorded sentence, waves flirtatiously as he scurries, and the Third Emperor calls from behind asking if she has been scaring the guests. Chunchu never again meets anyone who frightens him the same way. The wars that finish Goryeo happen in weather she increasingly owns. After the Third Emperor’s death she founds her own Zhou.',
		binyeo: 'Phoenix-cloud binyeo — gold thin as a threat.',
		events: [
			{ year: 640, label: 'Enters the palace as a young concubine under the Second Emperor.' },
			{
				year: 649,
				label: 'Corridor charge to Chunchu — Silence Is Power; one whispered name.'
			},
			{ year: 649, label: 'Still present when the Third Emperor rises — influence already thickening.' },
			{ year: 655, label: 'Named empress consort under the Third Emperor.' },
			{ year: 660, label: 'Baekje falls while she consolidates the inner court.' },
			{ year: 690, label: 'Takes the throne as emperor of her own Zhou.' }
		],
		career: [
			{ title: 'Concubine', korean: '재인', hanja: '才人', org: 'tangcourt', from: 640, to: 655 },
			{ title: 'Empress', korean: '황후', hanja: '皇后', org: 'tangcourt', from: 655, to: 690 },
			{ title: 'Emperor of Zhou', korean: '황제', hanja: '皇帝', org: 'tangcourt', from: 690 }
		],
		stages: [
			{
				id: 'consort',
				until: 655,
				title: 'Talented Lady of the inner palace',
				titleKo: '재인',
				label: 'In the inner palace'
			},
			{
				id: 'empress',
				from: 655,
				until: 690,
				title: 'Empress of the West',
				titleKo: '황후',
				label: 'As empress'
			},
			{
				id: 'emperor',
				from: 690,
				title: 'Emperor of Zhou',
				titleKo: '황제',
				label: 'As emperor of Zhou'
			}
		],
		aliases: ['Wu Zetian', 'Wu Zhao', 'Empress Wu', '무측천', '무조', '武則天', '武曌', 'the Empress Wu']
	},


	// ————————————————————————— Gaya —————————————————————————
	{
		id: 'guhae',
		avatar: '/ch_guhae_king.png',
		gender: 'm',
		name: 'Kim Guhae',
		korean: '김구해',
		hanja: '金仇亥',
		title: 'Last king of Golden Gaya',
		kingdom: 'gaya',
		clan: 'clan-geumgwan-kim',
		tagline: 'Promised his youngest son everything the sun touched, then knelt to keep him a seat at Silla’s table.',
		quote: 'Everything the sun touches from here.',
		voice:
			'Warm and theatrical with his sons, a storyteller who times his sunrises and teases while he teaches; on his knees he bargains plainly and begs without shame. Korean: 반말 to his sons, 합쇼체 to the Silla king.',
		arc: 'Last king of Golden Gaya, of Suro’s line. Before dawn he walks his youngest down the painted hall (Ibiga, the six eggs, Suro, Queen Hu) and promises him the harbour. When Silla’s army breaks his own at the river, he kneels to King Buphung and spends the kingdom on one condition: that his son live in Silla as True Bone, neither a prisoner nor a prince of nothing. Muryuk hears it from behind a pine and never tells him so. He asks Buphung to write it down, and asks for his people too: rank for the Gaya above most of Silla’s own, though the True Bones will grumble. The Royal Edict (어명) forbids any Silla house to shut its door on Suro’s line, makes Gaya and Silla one body under the king’s own protection, and gives the surrendered house the Kim surname, the king’s own. That night, in a cold iron shed with the door shut, he gives the people of Golden Gaya his final order; the reader hears it only thirty years later: be Silla’s best people while the promise is kept, and if it is ever broken, even for a blink, rise together and kill the king of Silla, openly and by name. In Surabol he refuses to be anyone’s Majesty (Gaya smiths kneel in his lane and he sends them up the hill to their new king), walks past the river-village men who shout “traitor king” every morning, and takes a seat on the Harmony Council that ends in the High Councillor’s chair.',
		events: [
			{ year: 532, label: 'Surrenders Golden Gaya to Silla with his queen and three sons; asks for the Royal Edict.' },
			{ label: 'Seated on the Harmony Council; rises to High Councillor (상대등).' }
		],
		career: [
			{ title: 'King of Golden Gaya', korean: '왕', hanja: '王', org: 'nation-gaya', to: 532 },
			{ title: 'High Councillor', korean: '상대등', hanja: '上大等', org: 'harmonycouncil', from: 532 }
		],
		stages: [
			{
				id: 'king',
				until: 532,
				title: 'Last king of Golden Gaya',
				titleKo: '금관가야 왕',
				label: 'As king',
				avatar: '/ch_guhae_king.png'
			},
			{
				id: 'councillor',
				from: 532,
				name: 'Kim Guhae',
				korean: '김구해',
				title: 'High Councillor of Silla',
				titleKo: '상대등',
				label: 'On the Harmony Council',
				avatar: '/ch_guhae_councillor.png'
			}
		],
		family: [
			{ id: 'noribu', role: 'Son' },
			{ id: 'muduk', role: 'Son' },
			{ id: 'muryuk', role: 'Son' }
		],
		aliases: ['King Guhae', 'Kim Guhae', 'Guhae', 'King Guhyeong', '구해왕', '구형왕', '김구해']
	},
	{
		id: 'muryuk',
		gender: 'm',
		avatar: '/ch_kim_muryuk.png',
		name: 'Kim Muryuk',
		korean: '김무력',
		hanja: '金武力',
		kingdom: 'gaya',
		boneRank: 'True Bone (진골)',
		clan: 'clan-geumgwan-kim',
		born: 515,
		died: 595,
		bornApprox: true,
		bornInvented: true,
		diedInvented: true,
		tagline: 'Last prince of Golden Gaya — traded a kingdom so his blood could keep a sword.',
		quote: 'I loved you before I knew you.',
		voice:
			'Grave, formal and slow, with long pauses; with Yushin, a grandfather’s open tenderness. Korean: 합쇼체 to the king, 반말 to his grandson.',
		arc: 'He surrenders Golden Gaya so his line may live as True Bone, and spends thirty years in Silla believing Gaya lost because it deserved to. The helm stays on. Guhae, in the council’s white, tells him to assimilate. He will not. The Silla kings let him keep the purple plume. Guhae and Buphung marry him to Princess Ayang before he has learned her name. He keeps his father’s final order, and every New Year he counts the king’s guards. At Great Gaya, with three hundred Gaya on a rope, it nearly comes due, and a fifteen-year-old hwarang cuts the captives loose and tells him everyone under the sky came out of a mother’s womb. He takes the helm off only after that, and only once his son Seohyun is in his arms; the same night he shuts his father’s last order in the grain chest with it, the first time he ever disobeys him. At the cavern lake his ghost tells his grandson what the surrender was for: not his own sake, but Yushin’s — love aimed at a boy who did not yet exist. Look at me. I am so, so proud of you.',
		blade: 'Ring-pommel fish sword — Gaya fish on the pommel; egg-and-iron mark still visible under the Silla polish.',
		swordImage: '/sword_fish.png',
		stages: [
			{
				id: 'prince',
				until: 545,
				label: 'As the last prince',
				avatar: '/ch_kim_muryuk_young.png'
			},
			{
				id: 'unnamed',
				lookOnly: true,
				name: 'Gaya Prince',
				korean: '가야 왕자',
				title: 'A prince of Gaya',
				label: 'Before his name'
			},
			{
				id: 'sinju',
				lookOnly: true,
				name: 'Silla General',
				korean: '신라 장군',
				title: 'Military governor of Sinju',
				titleKo: '신주 군주',
				label: 'At Gwansan, before his name'
			},
			{
				id: 'armor',
				lookOnly: true,
				name: 'Gaya armor',
				korean: '가야 갑주',
				label: 'Steel and the purple plume',
				avatar: '/ch_kim_muryuk_armor.png',
				blurb: 'Steel lamellar, a purple cape, the fish-ring sword, and the helm he will one day leave on a stand.'
			}
		],
		events: [
			{ year: 532, label: 'Golden Gaya surrenders to Silla; holds the ford at seventeen.' },
			{ year: 554, label: 'Gwansan road: the King of Baekje rides into his ditch.' },
			{ year: 534, label: 'Guhae and Buphung marry him to Princess Ayang. The helm stays on.' },
			{ year: 562, label: 'Great Gaya, still in the purple plume. Sadaham cuts the ropes (“they all came out of their mothers’ wombs too”).' },
			{ year: 570, label: 'Seohyun born. At dawn the Gaya helm goes on the stand by the door.' },
			{ year: 585, label: 'Assimilation — sends Seohyun to the Hwarang; talk like them, not like him.' },
			{ year: 595, label: 'Rides ten days north in a cart, holds newborn Yushin for one breath, and goes with Kangrim.' },
			{ year: 647, label: 'Ghost in the cavern — “I loved you before I knew you.”' }
		],
		family: [
			{ id: 'guhae', role: 'Father' },
			{ id: 'noribu', role: 'Brother' },
			{ id: 'muduk', role: 'Brother' },
			{ id: 'ayang', role: 'Wife' },
			{ id: 'seohyeon', role: 'Son' }
		],
		aliases: ['Kim Muryuk', 'Muryuk']
	},
	{
		id: 'ayang',
		gender: 'f',
		avatar: '/ch_ayang.png',
		name: 'Princess Ayang',
		korean: '아양공주',
		hanja: '阿陽公主',
		title: 'Princess of Silla',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		born: 516,
		bornApprox: true,
		bornInvented: true,
		tagline: 'Buphung’s daughter — married to the ford before either of them was asked.',
		voice:
			'Dry, kind, not impressed by a helmet. She can wait out a silence, and she laughs at his accent exactly once. Korean: 해요체.',
		arc: 'Daughter of King Buphung. Guhae and her father pick the day, then tell the children. She meets Muryuk in the yard, still in the purple plume, and does not ask him twice to take it off. The wedding is on the eighth day. She is the Surabol voice their son hears first.',
		family: [
			{ id: 'beopheung', role: 'Father' },
			{ id: 'muryuk', role: 'Husband' },
			{ id: 'seohyeon', role: 'Son' }
		],
		aliases: ['Princess Ayang', 'Ayang', '아양', '아양공주']
	},
	{
		id: 'noribu',
		gender: 'm',
		name: 'Kim Nori',
		korean: '김노리',
		kingdom: 'gaya',
		clan: 'clan-geumgwan-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Eldest son of the last Gaya king — learned the Silla bow in a week.',
		voice: 'The sensible eldest: dry, practical, a little bossy with his brothers. Korean: Gaya dialect 반말 to his brothers, 해요체 to his father.',
		arc: 'Eldest of King Guhae’s three sons. Prefers the ledgers to the sword, takes the surrender as a price well paid, and makes the speech at Muryuk’s wedding. Old and True Bone by 579, he reads King Jinji’s levy to the midnight Council as the real charge, lets the record say “the wives”, and backs the eleven-year-old Baekjung because the boy listens.',
		events: [{ year: 579, label: 'Reads the king’s levy to the midnight Council; votes Jinji out and Baekjung in.' }],
		family: [
			{ id: 'guhae', role: 'Father' },
			{ id: 'muduk', role: 'Brother' },
			{ id: 'muryuk', role: 'Brother' }
		],
		aliases: ['Kim Nori', 'Nori', 'Noribu', 'Kim Noribu', 'Nojong', 'Kim Nojong', '김노리', '노리부', '노종', '奴宗']
	},
	{
		id: 'muduk',
		gender: 'm',
		name: 'Kim Muduk',
		korean: '김무덕',
		kingdom: 'gaya',
		clan: 'clan-geumgwan-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Second son of the last Gaya king — learned the Surabol accent first.',
		voice: 'The middle brother: wants what the eldest wants, teases the youngest, corrects everyone’s vowels. Korean: Gaya dialect 반말, sliding into Surabol speech.',
		arc: 'Second of King Guhae’s three sons. Follows Nori in everything, learns the Silla accent before anyone, and corrects Muryuk’s vowels during his own wedding speech.',
		family: [
			{ id: 'guhae', role: 'Father' },
			{ id: 'noribu', role: 'Brother' },
			{ id: 'muryuk', role: 'Brother' }
		],
		aliases: ['Kim Muduk', 'Muduk', '무덕']
	},
	{
		id: 'seohyeon',
		gender: 'm',
		avatar: '/ch_kim_seohyun.png',
		name: 'Kim Seohyun',
		korean: '김서현',
		hanja: '金舒玄',
		kingdom: 'silla',
		clan: 'clan-geumgwan-kim',
		born: 570,
		died: 647,
		bornApprox: true,
		bornInvented: true,
		diedInvented: true,
		boneRank: 'True Bone (진골)',
		tagline: 'Yushin’s father — first Kim the steam loved (김 = steam).',
		ideology: 'Assimilationist loyalist',
		ideologyNote: 'Gaya into Silla — belonging proven by service, not blood argument.',
		quote: 'You are my son. You are Kim Yushin.',
		voice:
			'Polite, confused, out of his depth: he breaks off mid-sentence and reaches for his horse and his officers. Korean: formal 하오체 to strangers.',
		arc: 'Son of Muryuk; father of Yushin and Munhee. Loyal Silla patriot to the end — the middle generation that made the surrender into a household. In the steam beyond Surabol he is the first of the line: Narim, Golhwa, and Hyullé fall for him under the house rule that keeps only Kims — surname and steam, same sound — and every Kim who finds the lake afterward is heirloom. On the eighth night of Radiance he dies in his own bed with his boots beside it, his Gaya vowels back at last, in the middle of a sentence: “No matter what you do…” Before light his ghost names the boy past every title in the steam (Sword of Silla, Last Prince of Gaya, and still Kim Yushin) and is cut off again. Yushin hears the end of it pinned under Bidam’s blade: I am so proud of you.',
		blade: 'Ring-pommel fish sword — Gaya fish on the pommel; no crest louder than duty.',
		swordImage: '/sword_fish.png',
		events: [
			{ label: 'Marries Manmyung without her father’s leave; Sukhuljong locks her in and the storm opens the door.' },
			{ label: 'Finds the cavern lake; the goddesses love him first.' },
			{ year: 595, label: 'Yushin born at Mannogun — named from the gyeongjin dream by way of the old scholar Yu Xin.' },
			{ year: 609, label: 'Just One Person — walks Yushin to the Hwarang gate, Class 51, and ties the headband three times.' },
			{ label: 'Rises to Sopan; Governor-General of Daeyang Province, seated at Daeya Fortress.' },
			{ label: 'Raises Yushin to serve a queen he will never meet.' },
			{ year: 647, label: 'Ghost in the cavern — “You are Kim Yushin.”' }
		],
		aliases: ['Kim Seohyun', 'Seohyun', '서현', 'Kim Seohyeon', 'Seohyeon'],
		family: [
			{ id: 'muryuk', role: 'Father' },
			{ id: 'ayang', role: 'Mother' },
			{ id: 'manmyung', role: 'Wife' },
			{ id: 'yushin', role: 'Son' },
			{ id: 'munhee', role: 'Daughter' }
		],
		stages: [
			{
				id: 'young',
				until: 605,
				label: 'In his courting years',
				avatar: '/ch_kim_seohyun_young.png'
			},
			{
				id: 'general',
				from: 605,
				label: 'As general',
				avatar: '/ch_kim_seohyun.png'
			}
		]
	},
	{
		id: 'manmyung',
		gender: 'f',
		avatar: '/ch_manmyung.png',
		name: 'Manmyung',
		korean: '만명부인',
		hanja: '萬明夫人',
		kingdom: 'silla',
		boneRank: 'True Bone (진골)',
		tagline: 'Royal Kim daughter who married the Gaya boy at the gate.',
		quote: 'Then let it get lost again tomorrow.',
		voice:
			'Quick and teasing, braver than the man she is teasing; she answers her father back in one line. Korean: playful 해요체 to Seohyun, 해요체 with a bite to her father.',
		arc: 'Granddaughter of Galmunwang Ipjong and niece of King Jinhung. She sees Kim Seohyun on the road and takes him in at a glance, without a go-between. Her father Prince Sukhuljong will not have Muryuk’s son in the family and locks her up; lightning strikes the door, she crawls out through the drain, and that night in a charcoal burner’s hut west of the city she conceives Yushin before they ride north to Mannogun. She dreams of a boy in golden armour coming down on a cloud and bears Yushin, then Munhee.',
		events: [
			{ label: 'Meets Kim Seohyun on the road; marries him without her father’s consent.' },
			{ label: 'Locked in by Sukhuljong; lightning breaks the gate.' },
			{ label: 'Dreams of a boy in golden armour riding a cloud into the hall.' },
			{ year: 595, label: 'Bears Yushin at Mannogun after twenty months — seven stars on his back.' }
		],
		family: [
			{ id: 'sukhuljong', role: 'Father' },
			{ id: 'seohyeon', role: 'Husband' },
			{ id: 'yushin', role: 'Son' },
			{ id: 'munhee', role: 'Daughter' }
		],
		aliases: [
			'Manmyung-buin',
			'Manmyung-nang',
			'Manmyung',
			'Manmyeong',
			'만명부인',
			'만명낭',
			'만명'
		]
	},
	{
		id: 'sukhuljong',
		avatar: '/ch_sulkhuljong.png',
		gender: 'm',
		name: 'Prince Suul',
		korean: '수을',
		hanja: '首乙',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'The Cloud King’s brother and High Councillor, who would not have a Gaya son-in-law — or an edict telling him to.',
		quote: 'Then you can look at the gate from the inside.',
		voice:
			'Short, contemptuous, an old royal who talks about people as if they were furniture. Korean: 반말 and 해라체.',
		arc: 'Son of Galmunwang Ipjong and brother of King Jinhung. To him Muryuk’s house is a surrender with a surname. He scorns his uncle Buphung’s Royal Edict as a free seat for a beaten people (“a True Bone son earns his seat; yours lost a war and got handed one”). He shuts his daughter away rather than see her marry Seohyun, loses the argument to the weather, and calls the father of her child “unknown” at his own table. He runs the purge after Jinji’s fall, years before he takes the High Councillor’s chair: first the king’s guards, then the men who voted against, then anyone he dislikes, with “Jinji’s man” written beside the name. Their orphans become the Ghost Children. When the red-mask boy is caught he makes King Jinpyung send the madman Bihyung after Gildal, and calls refusal a confession; the madman’s ride through Surabol costs him the room. Earlier that year he objected to Chunmyung’s match with “Jinji’s leftover” and was silenced by the king’s question about his own daughter and “that Gaya boy.” At nineteen he watched King Sung die at Gwansan and decided he did not like the general in the ditch. At ninety, carried into his granddaughter Munhee’s wedding, he stopped his chair at the door to ask the groom’s father whether he had ever been mad.',
		events: [
			{ year: 554, label: 'Nineteen, on the ridge above the ditch at Gwansan.' },
			{ year: 579, label: 'Begins the list of “Jinji’s men.”' },
			{ year: 602, label: 'Objects to Chunmyung’s marriage; the king asks after “that Gaya boy,” and he goes silent.' },
			{ year: 625, label: 'Carried to Munhee’s wedding; sends Seohyun a cup; asks the madman if he was ever mad.' },
			{ year: 602, label: 'Makes the king send Bihyung to bring Gildal back dead.' },
			{ label: 'Forbids Manmyung’s marriage and locks her in a separate house.' },
			{ label: '“Pregnant with an unknown man’s child… what a disgrace!”' }
		],
		family: [
			{ id: 'ipjong', role: 'Father' },
			{ id: 'jiso', role: 'Mother' },
			{ id: 'jinheung', role: 'Brother' },
			{ id: 'manho', role: 'Sister' },
			{ id: 'manmyung', role: 'Daughter' }
		],
		aliases: ['Suul', 'Prince Suul', '수을', '首乙', 'Suulbu', 'Prince Suulbu', '수을부', '首乙夫', 'Sukhuljong', 'Prince Sukhuljong', '숙흘종', '肅訖宗'],
		born: 535,
		bornInvented: true,
		bornApprox: true,
		career: [{ title: 'High Councillor', korean: '상대등', hanja: '上大等', org: 'harmonycouncil', from: 588, to: 632 }]
	},
	{
		id: 'talhae',
		gender: 'm',
		avatar: '/ch_talhae.png',
		stages: [
			{ id: 'young', until: 57, label: 'The boy from the chest', avatar: '/ch_talhae.png' },
			{
				id: 'king',
				from: 57,
				name: 'Talhae Isageum',
				korean: '탈해 이사금',
				hanja: '脫解尼師今',
				title: '4th sovereign of Silla',
				label: 'As king',
				avatar: '/ch_talhae_king.png'
			}
		],
		name: 'Suk Talhae',
		korean: '석탈해',
		hanja: '昔脫解',
		title: '4th sovereign of Silla',
		kingdom: 'silla',
		died: 80,
		tagline: 'He lost a throne in Gaya and took the iron instead.',
		quote: 'Prove it.',
		voice:
			'Cheerful and shameless, a con man with perfect manners; he states outrageous claims politely and dares you to disprove them. Korean: 하오체, dropping to 반말 when he is pleased with himself.',
		arc: 'Laid as an egg by the queen of Dapana, a country a thousand li beyond the East, and set adrift in a chest. A magpie follows the chest to Ajinpo, where Grandma Ajin opens it. He is silent seven days, then tells her he came from a dragon castle, and she names him for the bird (鵲 → 昔, Suk) and for slipping the box (脫解, Talhae). In Gaya he works a season at Suro’s forges, learns the fire, challenges the throne with Queen Heo watching, and leaves with the smith-craft. He cons Hogong out of his house with buried whetstones and charcoal — Gaya tools, this time — marries Namhae’s daughter Ahyo, and takes the throne in 57. The yards of Surabol start to smell of charcoal. In his ninth year a white rooster crows in the Sirim wood over a golden box with a boy inside.',
		events: [
			{ year: -19, label: 'The chest washes up at Ajinpo; Grandma Ajin names him.' },
			{ label: 'Works Suro’s forges; loses the shapeshift; takes Gaya iron north.' },
			{ label: 'The whetstone trick — takes Hogong’s house on the half-moon hill (the Moon Palace).' },
			{ year: 57, label: 'Becomes king; names Hogong Grand Minister.' },
			{ year: 65, label: 'Finds Kim Alji in the golden box at Sirim; renames the wood Gyerim.' }
		],
		aliases: ['Talhae', 'Seok Talhae', '탈해', '탈해 이사금']
	},
	{
		id: 'hogong',
		gender: 'm',
		avatar: '/ch_hogong.png',
		name: 'Hogong',
		korean: '호공',
		kingdom: 'silla',
		tagline: 'The man from the East with a gourd at his belt, who lost his house and kept his job.',
		quote: '…You buried those last night.',
		voice:
			'Indignant, put-upon, always right a beat too late; he grumbles and then does what he is told. Korean: 하오체 to equals, 하옵소서체 to the king.',
		arc: 'Of the East birth, he crosses the sea with a gourd tied at his waist, which gives him his name. He serves Hyukgosé as envoy to Mahan, loses his house on the half-moon hill to Talhae’s buried whetstones, and is made Grand Minister by the same man. In 65 he is the one sent into the Sirim wood after a crowing rooster.',
		events: [
			{ year: -20, label: 'Envoy of Hyukgosé to Mahan.' },
			{ year: 58, label: 'Named Grand Minister (대보) by Talhae.' },
			{ year: 65, label: 'Finds the golden box hanging in Sirim.' }
		],
		aliases: ['Hogong', '호공', '瓠公']
	},
	{
		id: 'alji',
		gender: 'm',
		name: 'Kim Alji',
		korean: '김알지',
		hanja: '金閼智',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		born: 65,
		tagline: 'The boy in the golden box — first of the Gyungju Kim.',
		quote: 'Gold doesn’t rust, Majesty.',
		voice:
			'Quiet, patient and polite; says less than he knows and notices more than he says. A boy who answers a con man with one plain sentence and wins. Korean: 합쇼체 to the king and the elders, never a word wasted.',
		arc: 'Found as a baby in a golden box hanging from a tree in the Sirim wood, with a white rooster crowing beneath it. Talhae raises him, names him Kim for the gold, and renames the wood Gyerim, Rooster Forest. Talhae names him heir; before the elders after Talhae’s death he declines, and they raise Pasa of the Park line. His descendant Michu takes the crown seven generations later, and the Kim kings of Silla count from him.',
		events: [
			{ year: 65, label: 'Found in the golden box at Gyerim.' },
			{ year: 80, label: 'Declines the throne before the elders’ council; Pasa is raised instead.' }
		],
		aliases: ['Alji', 'Kim Alji', '알지', '김알지']
	},
	{
		id: 'aejin',
		gender: 'f',
		avatar: '/ch_aejin.png',
		name: 'Grandma Ajin',
		korean: '아진의선',
		hanja: '阿珍義先',
		kingdom: 'silla',
		tagline: 'The fishwife of Ajinpo who hauled in a chest and kept what was inside.',
		quote: 'Fish don’t leave you a house.',
		voice:
			'Dry, practical fishwife; talks to the boy like a catch she has not yet decided to keep, and is soft only when nobody is watching. Korean: 반말 and 해라체.',
		arc: 'Mother of the first king’s fisherman, living alone on the shore at Ajinpo. She sees magpies circling a rock that was never in the sea, rows out, and drags in a chest with a boy inside. He is silent seven days. Then he talks, and she names him Suk Talhae, feeds him until he feeds her, and tells him to study because his bones are too good for nets.',
		events: [{ year: -19, label: 'Hauls in the chest at Ajinpo and names the boy inside.' }],
		aliases: ['Ajinisun', 'Grandma Ajin', 'Ajin', '아진의선', '아진', 'Aejin', 'Aejin-uiseon']
	},
	{
		id: 'namhae',
		gender: 'm',
		avatar: '/ch_namhae.png',
		name: 'King Namhae',
		korean: '남해 차차웅',
		hanja: '南解次次雄',
		title: '2nd sovereign of Silla',
		kingdom: 'silla',
		died: 24,
		tagline: 'The egg-king’s son, a shaman who read omens and married his daughter to a con man.',
		quote: 'Better inside the family than outside the gate.',
		voice:
			'A shaman-king: mild, superstitious, worried aloud, reading an omen in every bird; shrewd once he stops fretting. Korean: 하오체 at court, 반말 to his children.',
		arc: 'Son of Hyukgosé and Alyoung, styled Chachaung, the shaman. He hears of the clever young man in the crescent house, marries him to his daughter Ahyo, and on his deathbed tells his son Nuri and his son-in-law Talhae that the elder of them should rule, which leaves the six houses to count teeth.',
		events: [{ year: 24, label: 'Dies; tells Nuri and Talhae that the elder should succeed.' }],
		aliases: ['Namhae', 'King Namhae', '남해왕', '남해 차차웅', 'Namhé']
	},
	{
		id: 'yuri_isageum',
		gender: 'm',
		avatar: '/ch_nuri.png',
		name: 'Nuri Isageum',
		korean: '누리 이사금',
		hanja: '儒理尼師今',
		title: '3rd sovereign of Silla',
		kingdom: 'silla',
		died: 57,
		tagline: 'Won the throne with his teeth, and handed it to the man who let him.',
		quote: 'You bit soft. Didn’t you.',
		voice:
			'Gentle, honest and a little shy; yields first, laughs at himself, sees more than he lets on. Korean: 하오체 with his brother-in-law, slipping into 반말 when he teases.',
		arc: 'Son of Namhae. When his father dies he and his brother-in-law Talhae bite a rice cake and the elders count the marks; Nuri has more teeth, so the kings of Silla are called Isageum, tooth-marks, ever after. He gives the six old villages surnames and invents the eighth-month weaving wager the country still keeps. Dying, he passes over his own sons and names Talhae, and the six houses gather to decide whether a dead king’s word is enough.',
		events: [
			{ year: 24, label: 'Wins the tooth-count against Talhae; becomes the first Isageum.' },
			{ year: 32, label: 'Gives the six villages their surnames.' },
			{ year: 57, label: 'Dies naming Talhae; the elders’ first vote.' }
		],
		aliases: ['Nuri', 'Nuri Isageum', 'Yuri Isageum', 'King Nuri of Silla', '누리 이사금', '유리 이사금']
	},
	{
		id: 'michu',
		gender: 'm',
		name: 'King Michu',
		korean: '미추 이사금',
		hanja: '味鄒尼師今',
		title: '13th sovereign of Silla',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		died: 284,
		tagline: 'Seventh from the golden box, and the first Kim the council sat on the throne.',
		quote: '…Why me?',
		voice: 'Careful, plain and startled to be asked; thinks about his sons before his crown. Korean: 하오체.',
		arc: 'Seventh-generation descendant of Kim Alji, married to a Suk princess. When King Chumhae dies without a son, the six houses raise Michu, the first Kim to wear the crown. The Suk line takes it back after him; the Kims return with Nemul and keep it.',
		events: [{ year: 262, label: 'Raised to the throne by the six houses; the first Kim king.' }],
		aliases: ['King Michu', '미추왕', '미추 이사금']
	},
	{
		id: 'pasa',
		gender: 'm',
		name: 'Pasa Isagum',
		korean: '파사 이사금',
		hanja: '婆娑尼師今',
		title: 'Pasa Isagum, 5th of Silla',
		kingdom: 'silla',
		clan: 'clan-park',
		died: 112,
		tagline: 'Let Suro count a border, then took both roofs anyway.',
		quote: 'Judges are for neighbours. I live next door.',
		nature: 'Practical, a little shameless. Does not enjoy being cruel. Does it.',
		voice: 'Dry Silla king. Short. Korean: 하게체 to lords, 하오체 to a Gaya guest.',
		arc: 'Sound Kingdom and Straight Vale ask King Suro to judge a strip. Pasa attacks Sound Kingdom anyway. Straight Vale and Held Watch surrender rather than be next. He rides out later to feed Held Watch’s poor. The country gets larger. The deal does not survive.',
		events: [
			{ year: 102, label: 'Takes Sound Kingdom after Suro’s judgement.' },
			{ year: 106, label: 'Straight Vale and Held Watch bow.' }
		],
		career: [{ title: 'King of Silla', korean: '이사금', hanja: '尼師今', org: 'nation-silla', from: 80, to: 112 }],
		aliases: ['Pasa', 'Pasa Isagum', 'Pasa Isageum', '파사', '파사 이사금', '婆娑尼師今']
	},
	{
		id: 'soundking',
		gender: 'm',
		name: 'Tachu Kan',
		korean: '타추간',
		hanja: '陁鄒干',
		title: 'Kan of the Sound Kingdom',
		kingdom: 'silla',
		tagline: 'Hid Tamhari. Would not send him. Lost the roof for it.',
		quote: 'He ate at my table. I don’t send that out.',
		nature: 'A small kan who still thinks a guest is a guest. Learns what a bigger kan does with that.',
		voice: 'Blunt 간. Korean: 하오체 to Pasa, 반말 to Tamhari.',
		arc: 'Kan of Sound Kingdom. Wins Suro’s count, then hides Tamhari when the banquet goes wrong. Pasa asks for the slave. Tachu Kan will not send a man who ate at his table. The army comes. He bows with his people.',
		events: [{ year: 102, label: 'Hides Tamhari; surrenders Sound Kingdom to Pasa.' }],
		aliases: ['Tachu Kan', '타추간', '陁鄒干', 'Sound King', '음즙벌왕', 'King of the Sound Kingdom']
	},
	{
		id: 'siljikking',
		gender: 'm',
		name: 'Anil Kan',
		korean: '아닐간',
		title: 'Kan of Straight Vale',
		kingdom: 'silla',
		tagline: 'Lost the count, then bowed so he would not be next.',
		quote: 'If Sound is gone, I am next. So I am not next.',
		nature: 'Proud, then practical in one night.',
		voice: 'Blunt 간. Korean: 하오체, then shorter.',
		arc: 'Kan of Straight Vale. Fights Sound Kingdom over a strip, takes Suro’s word, surrenders to Pasa when Tachu Kan’s roof falls.',
		events: [{ year: 102, label: 'Surrenders Straight Vale to Silla.' }],
		aliases: ['Anil Kan', '아닐간', 'Straight King', '실직왕', 'King of Straight Vale', 'Siljik king']
	},
	{
		id: 'tamhari',
		gender: 'm',
		avatar: '/ch_tamhari.png',
		name: 'Tamhari',
		korean: '탐하리',
		hanja: '耽下里',
		kingdom: 'gaya',
		tagline: 'Suro’s man. Did the ugly job. Ran to the wrong roof.',
		quote: 'He told me to. I did.',
		nature: 'Short, loyal, not sorry. Does not dress the knife up.',
		voice: 'A servant’s 반말 that goes stiff in a Silla hall. Korean: 해요체 to Suro, 반말 once the knife is out.',
		arc: 'Suro’s retainer. When Hangibu seats a low man at Suro’s banquet, Suro sends Tamhari. He kills Boje and runs to Tachu Kan. Pasa wants him back. The roof that hid him falls.',
		events: [{ year: 102, label: 'Kills Boje; flees to Tachu Kan.' }],
		aliases: ['Tamhari', '탐하리', '耽下里', '耽夏里']
	},
	{
		id: 'isabu',
		gender: 'm',
		name: 'Isa',
		korean: '이사',
		hanja: '異斯',
		title: 'General of Silla',
		kingdom: 'silla',
		tagline: 'Took an island with wooden lions, and Gaya with a white banner.',
		quote: 'A cliff does not bow. A story does.',
		nature: 'Old soldier who prefers a trick to a siege. Does not smile at his own cleverness until it has worked.',
		voice: 'Blunt old soldier. Short. Korean: 하오체 to the king, 반말 to the island.',
		arc: 'Takes Usan with wooden lions when the island trusts its cliffs. Later the king sends him against Gaya with Sadaham as his second. The white banner is Sadaham’s; the army that arrives after it is his.',
		events: [
			{ year: 512, label: 'Takes Usan with wooden lions.' },
			{ year: 560, label: 'Walks First Class into the forest hunt; Sadaham does not read the plan.' },
			{ year: 562, label: 'Commands the Gaya campaign; Sadaham rides first.' }
		],
		aliases: ['Isa', 'General Isa', 'Isabu', '이사부', '異斯夫', 'Taejong', '태종', '苔宗']
	},
	{
		id: 'usanchief',
		gender: 'm',
		name: 'The Usan Chief',
		korean: '우산국주',
		kingdom: 'silla',
		tagline: 'Trusted the cliffs until the lions came off the ships.',
		quote: 'Those are not alive. Tell me they are not alive.',
		nature: 'Island-proud. Folds when the story is bigger than the cliff.',
		voice: 'Loud, then small. Korean: 반말.',
		arc: 'Holds Usan by sea and cliff. Isa beaches wooden lions. He surrenders. Tribute every year after.',
		events: [{ year: 512, label: 'Bows to Isa’s wooden lions.' }],
		aliases: ['Usan Chief', '우산국주', 'King of Usan']
	},
	{
		id: 'nulji',
		gender: 'm',
		avatar: '/ch_nulji.png',
		name: 'Nulji Isagum',
		korean: '눌지 이사금',
		hanja: '訥祗尼師今',
		title: 'Nulji Isagum, 19th of Silla',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		died: 458,
		tagline: 'Had two brothers in other countries, and one man who would fetch them.',
		quote: 'Robbing a thief is no thievery.',
		nature: 'A king at Silla’s thinnest hour. Does not sleep. Pays in other people’s lives and knows it. Will shout a lie in his own yard if the man he trusts asks him to.',
		voice: 'Tight with the court, easy with Momal — the one man he never has to finish a sentence for. The hall says Jesang. He does not. Korean: 하게체 in the hall, 반말 with Momal the way Jinpyung was with Bihyung.',
		arc: 'Naemul’s son. As a boy he sat in a stolen green boat and told Momal to go if he ever had to send someone. In 400 he watches the Great King’s boot, then watches Bohae pulled north and Mihae given to Wa as a prize; he is left in the yard to remember. He asks the court who talks best; they name Park Jesang, the reformed trickster. In the empty hall he interviews the man — childhood name, wife, girls, a country that breaks his heart — and tells him the brothers were taken, not asked for: robbing a thief is no thievery. When Momal comes back from the north asking for one night at home, Nulji names Park Jesang a traitor in the yard — because Momal asked him to, so Wa would believe the rest. Momal brings both brothers home and does not come back. Nulji stands the three in the yard, looks at the sky, and promises both names will last. He names him Deachan and marries Momal’s second daughter to Mihae.',
		events: [
			{ year: 417, label: 'Takes the crown. Two brothers still abroad.' },
			{ year: 418, label: 'Names Jesang a traitor in the yard. Gets his brothers. Loses Jesang.' }
		],
		career: [{ title: 'King of Silla', korean: '이사금', hanja: '尼師今', org: 'nation-silla', from: 417, to: 458 }],
		family: [
			{ id: 'bokho', role: 'Brother' },
			{ id: 'miseheun', role: 'Brother' }
		],
		aliases: ['Nulji', 'Nulji Isagum', 'Nulji Maripgan', '눌지', '눌지 이사금', '눌지왕', '訥祗尼師今', '訥祗麻立干']
	},
	{
		id: 'bokho',
		gender: 'm',
		avatar: '/ch_bokho.png',
		name: 'Bohae',
		korean: '보해',
		hanja: '寶海',
		title: 'Prince of Silla',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		tagline: 'The Goguryeo hostage. Came home first.',
		quote: 'He did not even stop at his own gate.',
		nature: 'Quiet, older-brother tired. Knows what a hostage costs and does not make a speech of it.',
		voice: 'Low, careful. Korean: 하오체 to Jesang, 반말 to Nulji.',
		arc: 'Taken north as a boy: the Great King pointed at him in the yard after the boot. Momal talks him home. Nulji holds him in the Moon Palace yard and does not let go at first. By the time Bohae reaches the hall, Momal is already on a boat for Wa.',
		family: [
			{ id: 'nulji', role: 'Brother' },
			{ id: 'miseheun', role: 'Brother' }
		],
		aliases: ['Bohae', '보해', '寶海', 'Bokho', '복호', '卜好']
	},
	{
		id: 'miseheun',
		gender: 'm',
		avatar: '/ch_misahun.png',
		name: 'Mihae',
		korean: '미해',
		hanja: '美海',
		title: 'Prince of Silla',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		tagline: 'The Wa hostage. Took the small boat. Did not want to.',
		quote: 'I can’t. Not without you.',
		nature: 'Younger, loyal the wrong way — wants to stay with the man who came for him. Has to be told to live.',
		voice: 'Unfinished, a little too loud. Korean: 해요체 to Jesang, 반말 when scared.',
		arc: 'Given to Wa as a boy — a consolation prize after the Great King beat them too. Momal fishes with him, puts him on a boat, stays. Mihae goes home. Nulji holds him in the yard before he can speak, then marries him to Momal’s daughter.',
		family: [
			{ id: 'nulji', role: 'Brother' },
			{ id: 'bokho', role: 'Brother' },
			{ id: 'jesang', role: 'The man who stayed' }
		],
		aliases: ['Mihae', '미해', '美海', 'Miseheun', '미사흔', '未斯欣', 'Misahun', 'Misaheun']
	},
	{
		id: 'jesang',
		gender: 'm',
		avatar: '/ch_park_momal.png',
		name: 'Park Momal',
		korean: '박모말',
		hanja: '朴毛末',
		title: 'Lord of the south shore',
		kingdom: 'silla',
		clan: 'clan-park',
		boneRank: 'True Bone (진골)',
		born: 386,
		bornInvented: true,
		bornApprox: true,
		died: 418,
		stages: [
			{
				id: 'child',
				until: 410,
				name: 'Park Momal',
				korean: '박모말',
				hanja: '朴毛末',
				title: 'Boy of the south shore',
				titleKo: '남쪽 나루의 아이',
				label: 'As a boy',
				avatar: '/ch_momal_child.png'
			},
			{
				id: 'lord',
				from: 410,
				name: 'Park Jesang',
				korean: '박제상',
				hanja: '朴堤上',
				title: 'Lord of the south shore',
				titleKo: '간',
				label: 'As Jesang',
				avatar: '/ch_park_momal.png'
			}
		],
		tagline: 'Brought both princes home. Asked to be named a traitor so the second job would work.',
		quote: 'Then I will wear it.',
		firstLine: { en: 'Uncle said the green one’s coming in.', ko: '숙부님이 초록 배 끌어들이라셨어.' },
		lastLine: { en: 'I’d rather be a dog of Silla!', ko: '신라의 개가 되리다!' },
		nature: 'A retainer who does not require a second instruction. Speaks in boats, gates, and who takes which one. As a boy he stole them; whole roofs shouted MOMAL at the sky. Asks the king to ruin him in public so a foreign hall will believe him. The hall says Jesang. The boats were Momal.',
		voice:
			'Well-spoken and charismatic — a south-shore Park who can fill a foreign hall the way a prince does: questions, a laugh, a metaphor that lands. Objects first with his own people (the boat, the gate). Korean: elegant 하오체 to foreign kings, 반말 to his wife and to Nulji in private, crisp 하오체 to the princes. Only Nulji and the house may say Momal.',
		arc: 'Park of Hyukgosé’s line, True Bone, posted on the south shore. As a boy he was Momal — boats, gates, other people’s shoes — and the victims shouted his name at the sky. After adulthood he took the formal name Jesang, the characters for that Korean name, and that is the name the court uses. Nulji still says Momal. The court names Park Jesang the best talker in Silla. In the hall Nulji asks who he is sending; Momal says the tricks stopped for a wife and girls, and that the songs break his heart. Nulji tells him that is why he wants the brothers back: they were taken, not asked for, and robbing a thief is no thievery. Momal talks Jangsu into a guest and a sentence that sounds like surrender, then rides the east Han with the riders behind him. He asks one night with his wife, does not get it, and has the king name Park Jesang a traitor so Wa will believe the rest. The yard takes his family. He walks into Asuka already hunting. He borrows a fleet, puts Mihae on a Silla ship in the lee of Mountain Island, and stays. Wa offers him a chair. He says he would rather be a Silla dog, a Silla pig, than sit. They take the skin off his soles, walk him on cut reeds, stand him on hot iron. On Wood Island they burn him. The fire goes blue. Then they take the head. Nulji stands the three brothers in the yard and promises both names will last. His wife waits on Chisullyeong until she is a stone, then a bird. One of Silla’s Three Loyalists (신라 삼충신) with On Gunhae and Gildal — the three who stayed so someone else could go.',
		events: [
			{ year: 394, label: 'Steals a green boat. Whole roofs shout Momal at the sky.' },
			{ year: 418, label: 'Brings Bohae out of Goguryeo. Asks to be named a traitor.' },
			{ year: 418, label: 'Puts Mihae on a Silla ship at Mountain Island. Dies in Wa.' }
		],
		career: [
			{ title: 'Lord of the south shore', korean: '간', note: 'Yangsan shore', from: 410, to: 418 },
			{ title: 'Deachan (posthumous)', korean: '대아찬', hanja: '大阿飡', from: 418 }
		],
		family: [
			{ id: 'chisul', role: 'Wife' },
			{ id: 'hyukgose', role: 'Ancestor' }
		],
		aliases: ['Park Momal', 'Momal', '박모말', '朴毛末', 'Park Jesang', 'Jesang', '박제상', '朴堤上', 'Kim Jesang', '김제상', 'Momali', '모말']
	},
	{
		id: 'chisul',
		gender: 'f',
		avatar: '/ch_chisul.png',
		name: 'Lady Chisul',
		korean: '치술부인',
		kingdom: 'silla',
		died: 418,
		tagline: 'Wanted one night. Got a cell. Waited on the ridge until she was stone.',
		quote: 'You didn’t even— you didn’t even turn.',
		nature: 'Unfinished sentences. Holds the children and the ridge. Does not forgive the boat.',
		voice: '해요체 that breaks into 반말. Trails off. Repeats the last word.',
		arc: 'Momal’s wife. She hears he is back from the north and comes to the Moon Palace for one night. The king will not give it. Royal troops take her and the girls in the packed earth. Later she climbs Chisullyeong, looks toward Wa, and does not come down. The ridge keeps a stone. The story keeps a bird.',
		events: [
			{ year: 418, label: 'Imprisoned with her daughters when Nulji names Park Jesang a traitor.' },
			{ year: 418, label: 'Dies on Chisullyeong waiting.' }
		],
		family: [{ id: 'jesang', role: 'Husband' }],
		aliases: ['Lady Chisul', '치술부인', '치술신모', 'Chisulsinmo', 'the waiting stone', '불지지', 'Buljiji']
	},
	{
		id: 'jangsu',
		gender: 'm',
		avatar: '/ch_jangsu.png',
		name: 'King Jangsu',
		korean: '장수왕',
		hanja: '長壽王',
		title: 'King of Goryeo',
		epithet: 'The Restorer',
		kingdom: 'goguryeo',
		clan: 'clan-go',
		died: 491,
		tagline: 'Gwanggaeto’s son — let one Silla prince go because the ask was well made.',
		quote: 'A well-made ask is still an ask. Take him.',
		nature: 'Old power, unhurried. Grants a favour the way a large country grants weather. Hates finding out the wording was the whole gift.',
		voice: 'Slow Goguryeo king. Few words. Korean: 하게체.',
		arc: 'Holds Bohae as hostage when Nulji sends Park Jesang. Jesang talks him into calling the boy a guest and calling Silla “the younger of the two who asked.” Jangsu thinks he has kept face. An officer unpacks both sentences. He sends riders. They stop at the Han.',
		events: [
			{ year: 418, label: 'Releases Bokho. Realises the wording. Sends riders to the Han.' },
			{ year: 475, label: 'Takes Hansung. Kills King Gaero at the foot of the mountain.' }
		],
		career: [{ title: 'King of Goryeo', korean: '왕', hanja: '王', org: 'nation-goguryeo', from: 413, to: 491 }],
		aliases: ['Jangsu', 'King Jangsu', '장수왕', '長壽王']
	},
	{
		id: 'gaero',
		gender: 'm',
		avatar: '/ch_gaero.png',
		name: 'King Gaero',
		korean: '개로왕',
		hanja: '蓋鹵王',
		title: 'King of Baekje',
		epithet: 'The 21st',
		kingdom: 'baekje',
		clan: 'clan-buyeo',
		died: 475,
		tagline: 'The king who ran from Hansung, and died at the foot of his own mountain.',
		quote: 'I am the king of—',
		nature: 'A king who still thinks the old capital will hold because it always has. It doesn’t.',
		voice:
			'Royal 하오체 that frays when the gate goes. Short, unfinished, then nothing. Korean: 하오체 to officers, breaking into fragments on the mountain.',
		arc: 'Twenty-first king of Baekje. Holds Hansung until Jangsu comes south for a head Goguryeo has been owed since Pyongyang. Sends his brother for Silla. Silla is late. He runs. They catch him below the mountain. The court moves south because it has to call somewhere home.',
		events: [
			{ year: 455, label: 'Takes the Baekje throne at Hansung.' },
			{ year: 475, label: 'Hansung falls. Killed at the foot of the mountain.' }
		],
		career: [{ title: 'King', korean: '개로왕', hanja: '蓋鹵王', org: 'nation-baekje', from: 455, to: 475 }],
		aliases: ['Gaero', 'King Gaero', '개로왕', '蓋鹵王', '근개루왕']
	},
	{
		id: 'jinheung',
		gender: 'm',
		avatar: '/ch_jinheung.png',
		name: 'Kim Sumek',
		korean: '김심맥',
		hanja: '金深麥',
		title: '24th sovereign of Silla',
		epithet: 'The Cloud King',
		kingdom: 'silla',
		born: 534,
		died: 576,
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Sumek of the Sukhuljong house — the Cloud King who loved a Baekje girl, then ordered her father killed.',
		quote: "I was with her. I wasn’t even looking at the river.",
		voice:
			'Imperious and practical until he isn’t; he makes a cruelty sound like procedure, except once, in a ditch, when the procedure is a friend. Korean: royal 반말 and 하게체, slipping to 해요체 with Buyeo.',
		arc: 'Personal name Sumek (심맥), of the Sukhuljong house, same as his brother Suul. Temple name Jinhung. Crowned at six in a crown that did not fit. His brother kept the house; he kept the border. After Bald Mountain, King Sung gave him a daughter. He spent a year in her rooms and called it peace. Then Baekje marched, and he read the gift as a trick, and he made a slave cut the man who had been his friend. He finished Gaya afterward, because that is what he was for. When his eldest son died he shaved his head so the crown would have somewhere else to sit, and took the monk-name Dharma Cloud. The court kept calling him Majesty. He kept answering to the other thing.',
		events: [
			{ year: 540, label: 'Crowned at six. The crown is too big.' },
			{ year: 551, label: 'Bald Mountain with King Sung; takes the Han; marries Sung’s daughter.' },
			{ year: 552, label: 'A soft year. Suul keeps the house. And the river.' },
			{ year: 554, label: 'Baekje marches. He orders King Sung killed, and does not watch it dry-eyed.' },
			{ year: 562, label: 'Takes Great Gaya. Sadaham cuts the ropes.' },
			{ year: 568, label: 'The four stones.' },
			{ year: 572, label: 'Crown Prince Dongnyun dies. He takes the robe.' },
			{ year: 576, label: 'Dies as Dharma Cloud. Saryun is left the chair.' }
		],
		family: [
			{ id: 'ipjong', role: 'Father' },
			{ id: 'jiso', role: 'Mother' },
			{ id: 'sukhuljong', role: 'Brother' },
			{ id: 'manho', role: 'Sister' },
			{ id: 'sado', role: 'Wife' },
			{ id: 'sobi', role: 'Wife' },
			{ id: 'dongnyun', role: 'Son' },
			{ id: 'jinji', role: 'Son' },
			{ id: 'sukwon', role: 'Son' }
		],
		sobriquets: ['The Cloud King', 'the Cloud King', 'Cloud King', '구름왕', '법운', '진흥왕'],
		career: [
			{ title: 'King', korean: '진흥왕', hanja: '眞興王', org: 'clan-gyeongju-kim', from: 540 }
		],
		stages: [
			{
				id: 'boy',
				until: 540,
				name: 'Sumek',
				korean: '심맥',
				title: 'Ipjong’s son',
				label: 'Before the crown',
				avatar: '/ch_jinheung_young.png'
			},
			{
				id: 'young',
				from: 540,
				until: 554,
				name: 'King Jinhung',
				korean: '진흥왕',
				hanja: '眞興王',
				title: '24th sovereign of Silla',
				label: 'The boy king',
				avatar: '/ch_jinheung_young.png'
			},
			{
				id: 'king',
				from: 554,
				until: 572,
				name: 'King Jinhung',
				korean: '진흥왕',
				hanja: '眞興王',
				title: '24th sovereign of Silla',
				label: 'As King Jinhung',
				avatar: '/ch_jinheung.png'
			},
			{
				id: 'court',
				lookOnly: true,
				name: 'King Jinhung',
				korean: '진흥왕',
				hanja: '眞興王',
				title: '24th sovereign of Silla',
				label: 'In the gold crown',
				avatar: '/ch_jinheung_king.png'
			},
			{
				id: 'cloud',
				from: 572,
				name: 'Dharma Cloud',
				korean: '법운',
				hanja: '法雲',
				title: 'The Cloud King',
				label: 'As Dharma Cloud',
				avatar: '/ch_jinheung_monk.png'
			}
		],
		aliases: [
			'King Jinhung',
			'Jinhung',
			'Jinheung',
			'Sumek',
			'Sumekbu',
			'Kim Sumekbu',
			'심맥부',
			'김심맥부',
			'Kim Sumek',
			'Sammaekjong',
			'심맥',
			'김심맥',
			'삼맥종',
			'숙흘종',
			'the Cloud King',
			'Cloud King',
			'The Cloud King',
			'구름왕',
			'법운',
			'진흥왕'
		]
	},
	{
		id: 'jijeung',
		gender: 'm',
		name: 'King Jijeung',
		korean: '지증왕',
		hanja: '智證王',
		title: '22nd sovereign of Silla',
		kingdom: 'silla',
		died: 514,
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'The king who named the country Silla, and left the crown on a brother’s line.',
		voice: 'Short, reforming. Korean: royal 하게체.',
		career: [{ title: 'King', korean: '지증왕', hanja: '智證王', org: 'clan-gyeongju-kim', from: 500 }],
		family: [
			{ id: 'yeonje', role: 'Wife' },
			{ id: 'beopheung', role: 'Son' },
			{ id: 'ipjong', role: 'Son' }
		],
		aliases: ['King Jijeung', 'Jijeung', 'Jijung', '지증', '지증왕', '智證王', 'King Jijung']
	},
	{
		id: 'yeonje',
		gender: 'f',
		name: 'Queen Yeonje',
		korean: '연제부인',
		hanja: '延帝夫人',
		title: 'Queen consort of Silla',
		kingdom: 'silla',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Jijeung’s queen — named in the annals, and almost nowhere else.',
		voice: 'Few lines survive. Korean: 하게체.',
		family: [{ id: 'jijeung', role: 'Husband' }],
		career: [{ title: 'Queen consort', korean: '왕후', hanja: '王后', org: 'clan-gyeongju-kim' }],
		aliases: ['Queen Yeonje', '연제', '연제부인', '延帝', 'Yeonje']
	},
	{
		id: 'beopheung',
		avatar: '/ch_buphung.png',
		gender: 'm',
		name: 'King Buphung',
		korean: '법흥왕',
		hanja: '法興王',
		title: '23rd sovereign of Silla',
		epithet: 'The Lawgiver King',
		kingdom: 'silla',
		died: 540,
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Took Golden Gaya without a battle, and paid for it in rank.',
		voice:
			'Patient, transactional; a king who buys what he could take, because bought things stay bought. Korean: royal 하게체.',
		events: [{ year: 532, label: 'Receives the surrender of Golden Gaya.' }],
		career: [{ title: 'King', korean: '법흥왕', hanja: '法興王', org: 'clan-gyeongju-kim', from: 514 }],
		family: [
			{ id: 'jijeung', role: 'Father' },
			{ id: 'bodo', role: 'Wife' },
			{ id: 'ipjong', role: 'Brother' },
			{ id: 'jiso', role: 'Daughter' },
			{ id: 'ayang', role: 'Daughter' }
		],
		aliases: ['King Beopheung', 'Beopheung', 'King Bupheung', '法興王']
	},
	{
		id: 'bodo',
		gender: 'f',
		name: 'Queen Bodo',
		korean: '보도부인',
		hanja: '保道夫人',
		title: 'Queen consort of Silla',
		kingdom: 'silla',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Buphung’s queen — named in the annals, and almost nowhere else.',
		voice: 'Few lines survive. Korean: 하게체.',
		arc: 'Park clan queen consort of King Buphung. The records keep her temple-style name and little else; she has no surviving son, so the crown goes to her husband’s niece’s boy.',
		family: [{ id: 'beopheung', role: 'Husband' }],
		career: [{ title: 'Queen consort', korean: '왕후', hanja: '王后', org: 'clan-gyeongju-kim' }],
		aliases: ['Queen Bodo', '보도', '보도부인', '保道', 'Bodo']
	},
	{
		id: 'ipjong',
		gender: 'm',
		name: 'Galmunwang Ipjong',
		korean: '입종갈문왕',
		hanja: '立宗葛文王',
		kingdom: 'silla',
		died: 537,
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Beopheung’s brother — the father who never wore the crown his sons would.',
		voice: 'Quiet, household. Korean: 하오체.',
		arc: 'Second son of King Jijeung, brother of King Beopheung. The records also call him Sabuji. He dies three years before Beopheung, so the crown skips him and sits on his seven-year-old, Sumek. The house still counts from him: Sukhuljong, the Galmunwang title, the sister who marries the next generation.',
		family: [
			{ id: 'jijeung', role: 'Father' },
			{ id: 'beopheung', role: 'Brother' },
			{ id: 'jiso', role: 'Wife' },
			{ id: 'jinheung', role: 'Son' },
			{ id: 'sukhuljong', role: 'Son' },
			{ id: 'manho', role: 'Daughter' }
		],
		career: [{ title: 'Galmunwang', korean: '갈문왕', hanja: '葛文王', org: 'clan-gyeongju-kim' }],
		aliases: ['Ipjong', '입종', '立宗', 'Sabuji', '사부지', '徙夫智', 'Galmunwang Ipjong']
	},
	{
		id: 'jiso',
		gender: 'f',
		name: 'Queen Jiso',
		korean: '지소태후',
		hanja: '只召太后',
		title: 'Queen dowager of Silla',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Beopheung’s daughter; she held the crown until her boy’s head fit it.',
		voice: 'Low, patient, a mother who has already decided. Korean: 하게체.',
		arc: 'Daughter of King Beopheung, wife of his brother Ipjong — Sacred Bone counting as the house counts. When Beopheung dies without a son she puts the crown on six-year-old Sumek and rules as queen dowager until he is old enough to look at a map. Consort and regent, never a queen regnant. Mother of Sumek, Suul, and Lady Manho.',
		family: [
			{ id: 'beopheung', role: 'Father' },
			{ id: 'ipjong', role: 'Husband' },
			{ id: 'jinheung', role: 'Son' },
			{ id: 'sukhuljong', role: 'Son' },
			{ id: 'manho', role: 'Daughter' }
		],
		career: [{ title: 'Queen dowager', korean: '태후', hanja: '太后', org: 'clan-gyeongju-kim', from: 540 }],
		aliases: ['Queen Jiso', '지소', '지소태후', '지소부인', '只召', 'Jiso']
	},
	{
		id: 'manho',
		gender: 'f',
		name: 'Lady Manho',
		korean: '만호부인',
		hanja: '萬呼夫人',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Ipjong’s daughter, Dongnyun’s wife — mother of the three brothers who split a generation.',
		voice: 'Quiet court 해요체.',
		arc: 'Daughter of Galmunwang Ipjong, sister of Sumek and Suul. She marries Crown Prince Dongnyun and bears Baekjung, Baekban, and Gukban. The annals also call her Manneyong. After Dongnyun dies young she is the mother the three brothers still have.',
		family: [
			{ id: 'ipjong', role: 'Father' },
			{ id: 'jiso', role: 'Mother' },
			{ id: 'jinheung', role: 'Brother' },
			{ id: 'sukhuljong', role: 'Brother' },
			{ id: 'dongnyun', role: 'Husband' },
			{ id: 'jinpyung', role: 'Son' },
			{ id: 'baekban', role: 'Son' },
			{ id: 'gukban', role: 'Son' }
		],
		aliases: ['Lady Manho', '만호', '만호부인', '萬呼', 'Manneyong', '만녕부인']
	},
	{
		id: 'maya',
		gender: 'f',
		name: 'Lady Maya',
		korean: '마야부인',
		hanja: '摩耶夫人',
		title: 'Queen consort of Silla',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Jinpyung’s queen — named for the Buddha’s mother, and mother of three Sacred Bone daughters.',
		voice: 'Warm, then gone. Korean: 하게체.',
		arc: 'Daughter of Galmunwang Bokseung. Queen consort to King Jinpyung; the house named her after Māyā, as it named him after Śuddhodana. Mother of Dukman, Chunmyung, and Sunhwa. Dead before Chunmyung’s marriage — the girl in the fox mask asks for a dead mother’s name, and that is hers.',
		family: [
			{ id: 'jinpyung', role: 'Husband' },
			{ id: 'sunduk', role: 'Daughter' },
			{ id: 'chunmyung', role: 'Daughter' },
			{ id: 'sunhwa', role: 'Daughter' }
		],
		career: [{ title: 'Queen consort', korean: '왕후', hanja: '王后', org: 'clan-gyeongju-kim' }],
		aliases: ['Queen Maya', 'Lady Maya', '마야', '마야부인', '摩耶']
	},
	{
		id: 'baekban',
		gender: 'm',
		name: 'Kim Baekban',
		korean: '김백반',
		hanja: '金伯飯',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Jinpyung’s brother — named for the Buddha’s uncle, given a Galmunwang seat instead of a crown.',
		voice: 'Spare, formal. Korean: 하오체.',
		arc: 'Second of Dongnyun and Manho’s three sons, between Baekjung the king and Gukban the youngest. In Jinpyung’s first year he is made Jeongjeong Galmunwang. The house copies the Buddha’s uncles: Baekban and Gukban beside Baekjung, the way Śuddhodana’s brothers stood beside him.',
		family: [
			{ id: 'manho', role: 'Mother' },
			{ id: 'jinpyung', role: 'Brother' },
			{ id: 'gukban', role: 'Brother' }
		],
		career: [{ title: 'Galmunwang', korean: '진정갈문왕', hanja: '眞正葛文王', org: 'clan-gyeongju-kim', from: 579 }],
		aliases: ['Baekban', '백반', '伯飯', 'Kim Baekban', 'Jeongjeong Galmunwang']
	},
	{
		id: 'gukban',
		gender: 'm',
		name: 'Kim Gukban',
		korean: '김국반',
		hanja: '金國飯',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'The youngest of the three brothers — and the last Sacred Bone father Silla would have.',
		voice: 'Quiet. Korean: 하오체.',
		arc: 'Youngest son of Dongnyun and Manho. Jinpyung makes him Jinan Galmunwang the year he is crowned. His wife is Lady Wolmyeong of the Park clan; their daughter Sungman wears the last Sacred Bone crown. Also written Gukbun, or Gukgian.',
		family: [
			{ id: 'manho', role: 'Mother' },
			{ id: 'jinpyung', role: 'Brother' },
			{ id: 'baekban', role: 'Brother' },
			{ id: 'wolmyeong', role: 'Wife' },
			{ id: 'jinduk', role: 'Daughter' }
		],
		career: [{ title: 'Galmunwang', korean: '진안갈문왕', hanja: '眞安葛文王', org: 'clan-gyeongju-kim', from: 579 }],
		aliases: ['Gukban', '국반', '國飯', 'Gukbun', '국분', 'Gukgian', '국기안', 'Kim Gukban']
	},
	{
		id: 'wolmyeong',
		gender: 'f',
		name: 'Lady Wolmyeong',
		korean: '월명부인',
		hanja: '月明夫人',
		kingdom: 'silla',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Gukban’s wife, Jinduk’s mother — Park clan, named in the annals and almost nowhere else.',
		voice: 'Few lines survive. Korean: 해요체.',
		arc: 'Park clan wife of Galmunwang Gukban. Samguk Sagi names her Wolmyeong; Samguk Yusa prefers Ani, daughter of another Galmunwang, and says Wolmyeong is a mistake. The tree keeps the Sagi name. Mother of Sungman, the last Sacred Bone queen.',
		family: [
			{ id: 'gukban', role: 'Husband' },
			{ id: 'jinduk', role: 'Daughter' }
		],
		aliases: ['Lady Wolmyeong', '월명', '월명부인', '月明', 'Ani', '아니부인']
	},
	{
		id: 'dongnyun',
		gender: 'm',
		name: 'Crown Prince Dongnyun',
		korean: '동륜태자',
		hanja: '銅輪太子',
		title: 'Crown Prince of Silla',
		kingdom: 'silla',
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		born: 550,
		bornInvented: true,
		bornApprox: true,
		died: 572,
		tagline: 'The eldest. The chair was his. Then it wasn’t.',
		quote: 'Tell the boy I tied his sleeve.',
		voice: 'Quiet, household, a little shy of his father. Korean: 해요체 to Sumek, 반말 to Saryun.',
		arc: 'Eldest son of Sumek. Married Lady Manho, his father’s sister, the way Sacred Bone counts. He dies while the four stones are still new, leaving a four-year-old Baekjung and a brother who will sit the chair instead. The robe comes after him.',
		events: [{ year: 572, label: 'Dies. Baekjung is four. Saryun is next.' }],
		family: [
			{ id: 'jinheung', role: 'Father' },
			{ id: 'sado', role: 'Mother' },
			{ id: 'manho', role: 'Wife' },
			{ id: 'jinji', role: 'Brother' },
			{ id: 'sukwon', role: 'Brother' },
			{ id: 'jinpyung', role: 'Son' },
			{ id: 'baekban', role: 'Son' },
			{ id: 'gukban', role: 'Son' }
		],
		career: [{ title: 'Crown Prince', korean: '태자', hanja: '太子', org: 'clan-gyeongju-kim', to: 572 }],
		aliases: ['Dongnyun', 'Dongryun', '동륜', '동륜태자', '銅輪', 'Crown Prince Dongnyun']
	},
	{
		id: 'jinji',
		avatar: '/ch_jinji.png',
		gender: 'm',
		name: 'Kim Saryun',
		korean: '김사륜',
		hanja: '金舍輪',
		title: '25th sovereign of Silla',
		epithet: 'The Outcast King',
		kingdom: 'silla',
		born: 555,
		bornInvented: true,
		died: 579,
		bornApprox: true,
		clan: 'clan-gyeongju-kim',
		boneRank: 'Sacred Bone (성골)',
		tagline: 'Deposed by the Harmony Council — a Sacred Bone the room took back.',
		quote: 'You would unseat a Sacred Bone for a night’s rumor?',
		voice:
			'Loud, warm, funny, always one cup ahead of the room; generous with forts and nicknames, helpless the moment anyone asks him to be serious. Drunk, he boasts of his father; frightened, he asks after the boy. Korean: easy royal 반말, 하오 only when mocking the Council.',
		arc: 'Second son of Jinhung, who raised his dead brother’s boy Baekjung from the age of four. Crowned in 576, he loses a war, drowns it in three years of parties, dice and other men’s wives, and in 578 sends for Dohwa of Saryang ward. The record says he laughs at her refusal and lets her go home; he does not, and she walks home months later carrying his son. In the summer of 579 his mother calls the Harmony Council to a midnight count; the palace guard carries him out barefoot at dawn, still asking after Baekjung’s sleeves, and three days later he is made to watch the eleven-year-old crowned in his place. He dies before the first frost. The record turns him into a ghost who keeps his word to Dohwa; his loyalists in the reeds keep his name, and never the boy’s.',
		stages: [
			{
				id: 'prince',
				until: 576,
				name: 'Crown Prince Saryun',
				korean: '사륜태자',
				hanja: '舍輪太子',
				title: 'Crown Prince of Silla',
				label: 'As Crown Prince Saryun',
				avatar: '/ch_saryun.png'
			},
			{
				id: 'king',
				from: 576,
				name: 'King Jinji',
				korean: '진지왕',
				hanja: '眞智王',
				title: '25th sovereign of Silla',
				label: 'As King Jinji'
			}
		],
		events: [
			{ year: 576, label: 'Succeeds Jinhung.' },
			{ year: 578, label: 'Refuses to wed Mishil. She is not his type.' },
			{ year: 579, label: 'Deposed by the Harmony Council. Dies before the first frost.' }
		],
		career: [
			{ title: 'Crown Prince', korean: '태자', hanja: '太子', org: 'clan-gyeongju-kim', to: 576 },
			{ title: 'King', korean: '진지왕', hanja: '眞智王', org: 'clan-gyeongju-kim', from: 576, to: 579 }
		],
		family: [
			{ id: 'jinheung', role: 'Father' },
			{ id: 'dongnyun', role: 'Brother' },
			{ id: 'sukwon', role: 'Brother' },
			{ id: 'yongsu', role: 'Son' }
		],
		aliases: [
			'King Jinji',
			'Jinji',
			'Saryun',
			'Kim Saryun',
			'Crown Prince Saryun',
			'진지왕',
			'眞智王',
			'김사륜',
			'사륜',
			'사륜태자'
		]
	},
	{
		id: 'yongsu',
		avatar: '/ch_yongsu.png',
		stages: [
			{
				id: 'bihyung',
				until: 604,
				name: 'Bihyung',
				korean: '비형랑',
				title: 'Son of King Jinji',
				label: 'As Bihyung',
				avatar: '/ch_bihyung.png'
			},
			{
				id: 'madman',
				from: 604,
				until: 632,
				name: 'Bihyung',
				korean: '비형랑',
				title: 'The madman of Surabol',
				label: 'As the madman',
				avatar: '/ch_yongsu.png'
			}
		],
		gender: 'm',
		name: 'Kim Yongsu',
		korean: '김용수',
		hanja: '金龍樹',
		title: 'Son of King Jinji · called Bihyung',
		kingdom: 'silla',
		born: 579,
		bornInvented: true,
		bornApprox: true,
		died: 653,
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'Yongsu for Silla, Kogasi for the lane, Bihyung for the palace, Yongchun for himself; played the madman for forty years so nobody would count his house.',
		quote: 'That room eats the men who amuse it. Stay out of that room.',
		nature:
			'Brilliant and strange. Up past midnight in the reeds with things nobody else can see, and loud about it, so the night watch can hear. Faster at a ledger than any clerk; useless at being looked at. Loves his boy in a sideways, distracted, total way.',
		voice:
			'In public the madman: chatty, cheerful, talking to rafters, streams and pillars, laughing a beat late. In private plain, quiet, a little dry, and always counting; he says the hard thing once and doesn’t repeat it. Korean: soft 반말 to his son, half to himself; childlike 해요체 to the king in public, plain speech to Jinpyung alone.',
		arc: 'The record: Dohwa keeps her word to the dead King Jinji’s ghost, and the child of seven nights of coloured cloud is Bihyung, who hears the dead. At fifteen he grabs King Jinpyung’s bridle on a river bank that then falls into the river, and the king brings the fatherless boy to the palace as a servant. The pages salt his shoes and throw him in the pond in a sack; he comes up laughing and passes on a message from their grandfather. He runs with the goblins in the Hwangchun reeds, who call themselves the ghost’s children, plays the madman when the sonless court starts counting heirs, builds the Ghost Bridge in one night, brings the goblin Gildal to court and has him killed when he runs as a fox. Princess Chunmyung catches him doing the masons’ sums on the bridge, courts him there for a month, and proposes because her feet are cold; Chunchu grows up ashamed of him, and thinks him a madman. After Gildal he still vanishes into the woods for days to feed the remaining Ghost Children; he never tells the boy, so the boy can be free of the story. Queen Sunduk, having ordered the truth out of Chunmyung by royal decree, brings him out of the reeds in 632, restores the name Yongsu, makes him Chief Architect of Silla and sets the old Ghost Children and their descendants over her building; asked whether Chunchu knows, he says “No. Only the stories.” The truth, which he tells his son on a bluff above the river on the night of Gotaso’s lotuses in 642: he is Jinji’s living son, born in 579 in his mother’s hut after the king kept her in the palace against her will; her husband left. An old palace maid brought the name Yongsu, the sutra name Jinji had meant for his first son (“it belongs to Silla”); Dohwa took it grudgingly and at home called him Kkotgassi, flower child (꽃갓이): even from a rotten seed, let him bloom. The lane heard Kogasi, nose-thorn (코가시), and made it about his nose; nobody learns otherwise until Kangrim reads the name from the register of the dead. She told him he had no father. Jinpyung, told by the same maid, found them in 594 with Dohwa dying (“be strange; nobody kills the strange boy”), and in a small room told the boy they were cousins and that the Council was still erasing Jinji’s line; he put the street name Kogasi into characters by meaning, 鼻荊, Bihyung, and gave the palace that, so nobody would hear the sutra name. In 602 he shows Chunmyung the Spring and Autumn Annals, a world where a man rises by what he does and not by his bone, and takes a name of his own out of it: Yongchun, Dragon Spring. A year later he names his son from the same book. At seventeen Gildal found him on the river bank and called him Majesty, and led him through the culvert under the west wall to the Ghost Children (귀자): orphans of High Councillor Suul’s purge of “Jinji’s men,” living nameless, in dokkaebi masks, who wanted his blood restored so their own could be. The Restoration Faction against the Council Faction. He loved his cousin and told them “not yet” for years, while their masked hands built the bridge and worked his miracles and Gildal came to court as the goblin “turned into a man.” When the red-mask boy was caught and blurted the Restoration and Gildal’s name, Gildal left his gate to break him out; the Council made Jinpyung order Bihyung to bring him back dead, and called refusal a confession. On the south road Yongsu weeps and offers to storm the Moon Palace that night; Gildal, also in tears, forbids it — stay in the king’s good graces, prove a good son does not pay for a bad father, carry the mission from inside the palace — then sets the knife himself (“It was an honour… we’ll meet again, up there; I won’t be late”) and shouts that the bloodline of Kim Yongsu will be restored; only Imjong understood. Yongsu cut his throat, then rode the body through every ward of Surabol screaming “Long live King Jinpyung,” clearing himself and telling the masks to stand down from the plot. The song says that is why the ghosts fear the name Bihyung; the truth is he kept going to them in the woods. He tried to tell Jinpyung; the king stopped him and asked only whether he would serve for life and whether he loved Chunmyung. The ghost-whisperer act and every miracle were his own design. In the record he is the handsome, charming servant who makes the princess Dukman eat her radish; in 602 Jinpyung arranges his marriage to Chunmyung, who follows him down the culvert, finds the plot, and keeps it for a promise. At his son’s wedding in 625 the ninety-year-old Suul stops his chair and asks if he was ever mad; he answers “Ask the fox.” Gildal’s death mirrors On Gunhae’s for Chunchu: the loyal man takes the cost, the clever master weeps and accepts (“I’ll make sure your name is remembered for all time”), and the Samguk Yusa keeps Gildal’s name. He tells the true stories to his grandson Bupmin as dreams. Chunmyung knew before she married him; Sunduk ordered the rest out of her sister by royal decree, and wrote the ghost story with Yongsu that winter. His credo, “I have no such thing as pride, only my goal,” becomes Chunchu’s. He and Chunmyung die side by side in 653, the afternoon the Council names Chunchu heir. Kangrim takes him and Haewonmek takes her; Kangrim’s question is “Who is Bihyung?”, and he answers it a year later on the Ghost Bridge while his son is crowned: “A story. Better than me.”',
		events: [
			{ year: 579, label: 'Born in his mother’s hut in Saryang ward, the summer the Council takes his father’s crown. The record makes him a ghost’s son.' },
			{ year: 594, label: 'Fifteen. Jinpyung finds him at his dying mother’s side; the river-bank “chance meeting” is agreed on the walk back. Palace servant.' },
			{ year: 594, label: 'Jinpyung tells him in a small room that they are cousins, and puts the street name Kogasi into characters for the palace: 鼻荊, Bihyung.' },
			{ year: 602, label: 'Reads the Spring and Autumn Annals to Chunmyung on the bridge and names himself Yongchun, Dragon Spring.' },
			{ year: 596, label: 'Gildal calls him Majesty on the river bank and takes him under the west wall to the Ghost Children.' },
			{ year: 602, label: 'The Ghost Bridge in one night, built by the masks; Gildal comes to court “turned into a man”; Princess Chunmyung chooses him, knowing.' },
			{ year: 603, label: 'Father of Kim Chunchu.' },
			{ year: 612, label: 'The night stones — “Stay out of that room.”' },
			{ year: 625, label: 'At Chunchu’s wedding, Suul asks if he was ever mad: “Ask the fox, my lord.”' },
			{ year: 618, label: 'Madman — walks Chunchu to the Hwarang gate, Class 59; the boy calls him the steward.' },
			{ year: 602, label: 'Ordered to bring back Gildal dead; Gildal forbids a rising and sets the knife; Yongsu rides the body through Surabol crying “Long live King Jinpyung.” Jinpyung stops his confession and asks only two questions.' },
			{ year: 632, label: 'Queen Sunduk, having ordered the truth from Chunmyung, restores the name Yongsu and makes him Chief Architect; the Ghost Children and their descendants become the builders.' },
			{ year: 642, label: 'The night of Gotaso’s lotuses: tells Chunchu the truth on the bluff above the river (told in full on the morning of Chunchu’s coronation).' },
			{ year: 645, label: 'Oversees the two hundred workmen raising the nine-storey pagoda of Hwangnyong Temple.' },
			{ year: 653, label: 'Dies beside Chunmyung the afternoon the Council names Chunchu heir. Kangrim asks: “Who is Bihyung?”' },
			{ year: 654, label: 'On the Ghost Bridge Kangrim reads him the name his mother gave: Kkotgassi, flower child.' }
		],
		family: [
			{ id: 'jinji', role: 'Father' },
			{ id: 'dohwa', role: 'Mother' },
			{ id: 'sukwon', role: 'Uncle' },
			{ id: 'chunmyung', role: 'Wife' },
			{ id: 'chunchu', role: 'Son' }
		],
		objectImage: '/icon_bihyung_charm.png',
		object:
			'Bihyung door charm (비형랑 문부) — his portrait, or the four-line verse naming his room, pasted on the gate so ghosts and dokkaebi will not stay. Samguk Yusa says they fled the name after Gildal; the paper is how the living keep that fear.',
		aliases: [
			'Kim Yongsu',
			'Yongsu',
			'김용수',
			'金龍樹',
			'Bihyung',
			'Bihyung-rang',
			'비형',
			'비형랑',
			'鼻荊',
			'鼻荊郞',
			'Kogasi',
			'코가시',
			'Yongchun',
			'Kim Yongchun',
			'용춘',
			'김용춘',
			'龍春',
			'Kkotgassi',
			'꽃갓이',
			'Chunmyungbu',
			'천명부'
		],
		sobriquets: ['The Ghost Child', '귀자', 'The Madman of Surabol', 'The man with a thousand names', 'Chunmyungbu', '천명부']
	},
	{
		id: 'dohwa',
		avatar: '/ch_dohwa.png',
		gender: 'f',
		name: 'Dohwa',
		korean: '도화',
		kingdom: 'silla',
		born: 558,
		bornInvented: true,
		bornApprox: true,
		boneRank: 'Commoner',
		tagline: 'The peach-blossom woman who told a king no, and kept her word to him after he died.',
		quote: 'A woman has one husband. Kill me if you like.',
		nature:
			'A commoner of Saryang ward, famously beautiful, more famously stubborn. Not afraid of a king, not afraid of a ghost; afraid only of breaking her word.',
		voice:
			'Plain, steady, never raises her voice; every answer is shorter than the question. Korean: polite 해요체 that does not bend.',
		arc: 'The Samguk Yusa’s Dohwa-nyeo, “the peach-blossom girl.” In the record King Jinji summons her in 578; she refuses because she has a husband, he laughs and lets her go home, and after both men are dead the king’s ghost comes to her door and she bears his child in seven days of coloured cloud. The truth, kept by the family: the king did not let her go home. She walked back to her hut months later already carrying his son, her husband could not look at her and left, and she bore Yongsu alone in 579 and raised him selling charcoal. An old maid from the back rooms of the palace brought the name Yongsu, the one Jinji had meant for his first son; Dohwa refused it until the maid said it belonged to Silla, then took it, and at home called him Kkotgassi, flower child: even from a rotten seed, let him bloom. The lane heard Kogasi, nose-thorn, and decided it was his nose; she let them. She told him he had no father. The ghost was the kindest explanation anyone could offer for the baby. She was dying in 594 when King Jinpyung came looking for them, and made both of them promise: “Be strange. Nobody kills the strange boy.”',
		died: 594,
		diedInvented: true,
		events: [
			{ year: 578, label: 'Refuses King Jinji’s summons. The record says he lets her go home.' },
			{ year: 579, label: 'Bears Yongsu alone in her hut; her husband has gone. The record calls it a ghost’s child.' },
			{ year: 594, label: 'Dying, makes King Jinpyung and her son promise: “Be strange.”' }
		],
		family: [
			{ id: 'jinji', role: 'Lover' },
			{ id: 'yongsu', role: 'Son' }
		],
		aliases: ['Dohwa', '도화', 'Dohwa-nyeo', '도화녀', '桃花女', 'the peach blossom']
	},
	{
		id: 'cheoyong',
		name: 'Cheoyong',
		korean: '처용',
		hanja: '處容',
		entity: 'god',
		godTier: 'IV',
		gender: 'm',
		kingdom: 'silla',
		title: 'Dragon’s son · plague-ward',
		realm: { en: 'Gate · plague', ko: '문 · 역신' },
		tagline: 'The face on the door the plague spirit swore never to enter.',
		quote: 'Dance. Let them see you.',
		nature:
			'One of the East Sea dragon’s seven sons who came ashore under King Heongang. Married, given office, then found the plague spirit in his wife’s bed and danced instead of striking — so the spirit vowed never to enter a house that showed his face. After that, every New Year paste is a little of that vow.',
		voice: 'Easy, musical, a little drunk on purpose. Korean: 반말 that sounds like a song.',
		arc: 'Samguk Yusa, Cheoyong-ga: the dragon’s son stays in Seorabeol, dances when the 역신 takes his wife, and wins a promise that his painted face will bar the plague from any gate. Joseon still pastes him as munbae and sehwa beside chickens, tigers, and Zhong Kui. He is the older twin of Bihyung’s door charm — one for plague, one for ghosts.',
		object:
			'Cheoyong door painting (처용문배) — his face on the gate at New Year so the plague spirit keeps the vow. No board yet; the Bihyung charm is the living twin already hung.',
		events: [
			{ label: 'Comes ashore with the dragon’s sons under King Heongang.' },
			{ label: 'Dances when he finds the plague spirit; wins the vow that his face bars a house.' },
			{ label: 'Mortals paste him on gates for a thousand years of New Years.' }
		],
		aliases: ['Cheoyong', '처용', '處容', 'Cheoyong-rang', '처용랑']
	},
	{
		id: 'gildal',
		avatar: '/ch_gildal.png',
		gender: 'm',
		name: 'Gildal',
		korean: '길달',
		hanja: '吉達',
		kingdom: 'silla',
		tagline: 'The goblin who took human shape and ran off as a fox; in truth the Ghost Children’s bridge builder, who set the knife himself.',
		quote: 'I have never once been late.',
		lastLine: { en: "We'll meet again, up there. I won't be late.", ko: '위에서 다시 만나리다. 안 늦겠소.' },
		nature: 'Punctual, upright, faintly too good at paperwork. Sleeps on top of the gate he built. Nobody ever sees him eat.',
		voice: 'Precise and courteous, like a clerk reading a ledger aloud. Korean: crisp 하오체.',
		arc: 'The record: one of the goblins Bihyung runs with. When King Jinpyung asks for a ghost who can help govern, Bihyung brings Gildal, who serves as a clerk without equal for loyalty. The councillor Imjong adopts him as heir; Gildal builds a gate tower south of Heungnyun temple and sleeps on top of it every night. One day he turns into a fox and runs, and Bihyung has the goblins kill him. The truth: the most loyal of the Ghost Children (귀자), six when Suul hanged his father with the rest of Jinji’s guards, raised in the Hwangchun reeds, self-taught as the best bridge builder in Silla. At twenty-three he found Yongsu on the river bank, called him Majesty, and led him under the west wall to the masks. His forty raised the Ghost Bridge in a night; he took no coin, because a king’s bridge should not be paid for. He came out of hiding as Imjong’s clerk and adopted son, the goblin Bihyung claimed to have “turned into a man.” When the red-mask boy was caught, he left his gate to carry him out of the Council’s cellar. Sent to bring him back dead, Yongsu could not, and in tears offered to storm the Moon Palace that night; Gildal, also in tears, forbade it — stay in the king’s good graces; a good son does not pay for a bad father; the children look up to you; I hated this country until you came; carry the mission from inside the palace — then set the knife himself (“It was an honour, young lord. We’ll meet again, up there. I won’t be late.”) and shouted “The bloodline of Kim Yongsu will be restored!” to forty riders who had never heard the name. One of Silla’s Three Loyalists (신라 삼충신) with Park Jesang and On Gunhae — the three who stayed so someone else could go.',
		events: [
			{ year: 596, label: 'Finds Yongsu on the river bank and calls him Majesty.' },
			{ year: 602, label: 'Builds the Ghost Bridge with the masks; comes to court; builds the Gildal Gate.' },
			{ year: 602, label: 'Carries the red-mask boy out of the Council’s cellar; dies in Bihyung’s arms on the south road.' }
		],
		stages: [
			{
				id: 'song',
				lookOnly: true,
				label: 'As the song tells it',
				avatar: '/ch_gildal_dokebi.png'
			}
		],
		aliases: ['Gildal', '길달', '吉達']
	},
	{
		id: "gwija_elder",
		avatar: '/ch_old_man_tree.png',
		stages: [
			{
				id: 'song',
				lookOnly: true,
				label: 'As the song tells it',
				avatar: '/ch_old_man_tree_spirit.png'
			}
		],
		gender: "m",
		name: "The One-Eyed Elder",
		korean: "외눈 노인",
		kingdom: "silla",
		tagline: "The old tree spirit of the reeds; in truth a palace door guard whose eye Suul’s men put out on the night of the purge.",
		quote: "I’d stood at his door. That was the whole charge.",
		voice: "Slow, dry, unbothered by kings. Korean: old man’s 하오체.",
		arc: "In the song he is the Old Man Tree, the oldest of the goblins, who bows the reeds when Bihyung walks past. In the truth he stood guard at King Jinji’s door the night the Council carried the king out barefoot. Suul’s men put out his eye for having seen whose hands did it, then hanged his sons for their field. He keeps the Ghost Children’s count and their patience, and it is his reeds the masked children bend flat for the miracle.",
		family: [{id: "gildal",role: "Fellow Ghost Child"},{id: "yongsu",role: "The prince he waits for"},{id: "sukhuljong",role: "The man who took his eye"}],
		aliases: ["One-Eyed Elder","Old Man Tree","외눈 노인"]
	},
	{
		id: "gwija_mother",
		avatar: '/ch_rock_lady.png',
		stages: [
			{
				id: 'song',
				lookOnly: true,
				label: 'As the song tells it',
				avatar: '/ch_rock_lady_spirit.png'
			}
		],
		gender: "f",
		name: "The Mother in the Reeds",
		korean: "갈대밭 어미",
		kingdom: "silla",
		tagline: "The rock lady of the goblin song; in truth a mother whose three elder children Suul listed as Jinji’s men and killed.",
		quote: "Give her back a name. That’s all.",
		voice: "Flat and tired until her children come up, then sharp. Korean: 해요체, breaking into 반말.",
		arc: "In the song she is the Rock Lady, who sits on the bridge stone and will not move. In the truth Suul wrote “Jinji’s man” beside her husband’s name, and then beside her children’s: fourteen, twelve and nine. Only the baby on her back is left, and the baby has no name, because a child of the list cannot be registered or buried. She asks Yongsu for the plainest thing the Restoration can give.",
		family: [{id: "gildal",role: "Fellow Ghost Child"},{id: "yongsu",role: "The prince she asks for a name"},{id: "sukhuljong",role: "The man who listed her children"}],
		aliases: ["Mother in the Reeds","Rock Lady","갈대밭 어미"]
	},
	{
		id: "gwija_redmask",
		avatar: '/ch_rascals.png',
		stages: [
			{
				id: 'song',
				lookOnly: true,
				label: 'As the song tells it',
				avatar: '/ch_rascals_spirit.png'
			}
		],
		gender: "m",
		name: "The Red-Mask Boy",
		korean: "빨간 탈",
		kingdom: "silla",
		tagline: "The smallest of the three rascal goblins; in truth an orphan of the purge who never takes off his red mask, and the child the Council catches.",
		quote: "When he’s king, you’ll be sorry.",
		voice: "Twelve and furious. Korean: 반말, all of it.",
		arc: "In the song the rascals are three goblin brothers who steal the pages’ shoes. In the truth they are three boys who aren’t brothers: one father exiled to the islands, one hanged at the west gate, one mother who went to the Council to ask after her husband and never came home. The smallest has worn the red mask ever since, running messages through the culvert. At twelve the watch catches him; in the Council’s cellar they take the mask off, and he is so angry he says Gildal’s name and “when he’s king.” Gildal leaves his gate that night to carry him out, and dies for it on the south road.",
		family: [{id: "gildal",role: "Rescuer"},{id: "yongsu",role: "The prince he talks about too loudly"},{id: "sukhuljong",role: "Captor"}],
		aliases: ["Red-Mask Boy","Little Red","빨간 탈"]
	},
	{
		id: 'duduri',
		gender: 'm',
		name: 'Duduri',
		korean: '두두리',
		hanja: '斗頭吏',
		kingdom: 'silla',
		born: 575,
		bornInvented: true,
		bornApprox: true,
		died: 602,
		diedInvented: true,
		tagline: 'Gildal’s second. Suul takes him, and the killing is what sends the forty out.',
		quote: 'If they take me, you stay with him.',
		voice: 'The quieter of the two, and the one who keeps the count when Gildal is on the gate. Korean: 하오체, short, no speech.',
		arc: 'Second of the Ghost Children under Gildal, the man the forty already obeyed before they had a prince. Suul’s men take him and kill him. That is the death that puts Gildal on the south road. The same night the watch has the red-mask boy in the cellar. Gildal goes out for them and dies in Bihyung’s arms. The king on the throne is Jinpyung. The man they are furious at is the one who ordered the rope.',
		events: [{ year: 602, label: 'Captured by Suul and killed. Gildal comes for him and does not come back.' }],
		family: [
			{ id: 'gildal', role: 'The leader he seconds' },
			{ id: 'yongsu', role: 'The prince he told Gildal to stay with' },
			{ id: 'sukhuljong', role: 'Captor' }
		],
		aliases: ['Duduri', '두두리', '斗頭吏']
	},
	{
		id: 'sado',
		gender: 'f',
		name: 'Queen Sado',
		korean: '사도왕후',
		hanja: '思道王后',
		kingdom: 'silla',
		died: 614,
		tagline: 'Queen of the Cloud King, mother of Jinji; the one who decided when her son had stopped being king.',
		quote: 'A son can be forgiven. A king has to be useful.',
		voice: 'Low, patient, maternal until the last word. Korean: 하게체 to the court, 반말 to her son.',
		arc: 'Of the Park clan, Jinhung’s queen and mother of Jinji. When her son drinks his way through a losing war, she stops defending him; the Hwarang Segi, which may or may not be what it says it is, has her take the throne back from him.',
		family: [
			{ id: 'jinheung', role: 'Husband' },
			{ id: 'jinji', role: 'Son' }
		],
		aliases: ['Queen Sado', 'Sado', '사도왕후', '사도', '思道']
	},
	{
		id: 'sobi',
		gender: 'f',
		avatar: '/ch_sobi.png',
		name: 'Queen Buyeo',
		korean: '부여씨',
		hanja: '扶餘氏',
		title: 'Junior queen of Silla',
		kingdom: 'baekje',
		clan: 'clan-buyeo',
		born: 535,
		bornInvented: true,
		bornApprox: true,
		died: 576,
		diedInvented: true,
		tagline: 'King Sung’s daughter — the gift that was a girl, and then a wife, and then a reason.',
		quote: 'You can look at me. I am not the river.',
		voice:
			'Warm, then careful, then quiet. She flirts in full sentences and goes still when the room gets political. Korean: 해요체 to the Silla court, 반말 to Jinhung once she means it, 아버지 to Sung.',
		nature:
			'Baekje gold in a Silla hall: not shy, not loud. She likes being looked at by one person and hates being used as weather. After Gwansan she keeps the rooms they were happy in, and will not let anyone move the lamp.',
		arc: 'Daughter of King Sung of Baekje, sent to King Jinhung after Bald Mountain as a sign of friendship. The gift took. For a year he stopped looking at maps. Then her father marched, and the boy she had softened ordered him killed, and she stayed in the side hall because there was nowhere left that was not his or her father’s. When he shaved his head she went into the nunnery beside him. The court called her the Baekje queen. She answered to the robe.',
		events: [
			{ year: 551, label: 'Given to Jinhung after Bald Mountain.' },
			{ year: 554, label: 'Hears of her father’s death in a Silla side hall.' },
			{ year: 568, label: 'Takes the robe beside Dharma Cloud.' }
		],
		family: [
			{ id: 'kingsung', role: 'Father' },
			{ id: 'jinheung', role: 'Husband' }
		],
		career: [{ title: 'Junior queen', korean: '소비', hanja: '小妃', org: 'clan-gyeongju-kim', from: 551 }],
		aliases: [
			'Queen Buyeo',
			'Buyeo',
			'Sobi',
			'소부녀',
			'소비',
			'부여씨',
			'扶餘氏',
			'小妃 扶餘氏'
		]
	},
	{
		id: 'geochilbu',
		gender: 'm',
		name: 'Geochil',
		korean: '거칠',
		hanja: '居柒',
		kingdom: 'silla',
		born: 502,
		died: 579,
		clan: 'clan-gyeongju-kim',
		boneRank: 'True Bone (진골)',
		tagline: 'The Cloud King’s old general, made High Councillor in the year of the new king, and too old to pretend.',
		quote: 'He has never once read a tax roll.',
		voice: 'Blunt old soldier; short sentences, no flattery. Korean: 하오체.',
		arc: 'Wrote Silla’s first history and took ten commanderies on the Han for King Jinhung. In the year Jinji is crowned he takes the first chair of the Harmony Council. Three summers later they carry him in, dying, to count the vote that unmakes that king. He is dead before the leaves turn.',
		career: [{ title: 'High Councillor', korean: '상대등', hanja: '上大等', org: 'harmonycouncil', from: 576, to: 579 }],
		aliases: ['Geochil', 'Geochilbu', '거칠부', '居柒夫', 'Hwangjong', '황종', '荒宗']
	},
	{
		id: 'jinsung',
		gender: 'f',
		name: 'Queen Jinseong',
		korean: '진성여왕',
		hanja: '眞聖女王',
		title: 'Queen of Silla',
		kingdom: 'silla',
		color: '#3d3a6b',
		avatar: '/ch_jinsung.png',
		died: 897,
		tagline: 'The queen who inherited an empty storehouse, and sent a horse that turned around.',
		quote: 'The west is not late. The west is gone.',
		voice:
			'Tired, exact, royal. She does not raise her voice. The order is the whole sentence. Korean: 하라체 to the court, shorter when she is finished with someone.',
		nature:
			'Sharp dark eyes, a braided crown of black hair with a side braid, a red robe over a teal collar and a dark green skirt. The mouth stays level until she decides it should not.',
		arc: 'Last queen of Silla. Her brothers wore the crown and left her the bill. When the storehouse is empty she taxes the villages, and Sabeolju keeps its grain. She punishes the general who would not fight and rewards the village head who did. The villages have already watched a royal horse turn around.',
		events: [
			{ year: 887, label: 'Takes the crown after her brothers.' },
			{ year: 889, label: 'Sabeolju keeps its grain. Her general turns around.' },
			{ year: 897, label: 'Sets a boy on the chair and dies.' }
		],
		aliases: ['Queen Jinseong', 'Jinseong', 'Kim Man', '김만', '진성여왕', '진성', '眞聖女王', '金曼']
	},
	{
		id: 'wonjong',
		gender: 'm',
		name: 'Wonjong',
		korean: '원종',
		hanja: '元宗',
		kingdom: 'silla',
		color: '#c4a574',
		tagline: 'A farmer at Sabeolju who decided the jars could stay.',
		quote: 'They counted our jars again.',
		voice: 'Thick, low, a man who has said the same complaint for years and this year means it. Korean: 반말.',
		nature:
			'About forty. Short black beard, a scar through the left brow, undyed white hemp, a farmer’s hands, a topknot and no hat.',
		arc: 'With Aeno he keeps the grain at Sabeolju in the year the queen’s storehouse is empty. The royal general looks at their town and goes home. That is the whole rebellion, and it is enough.',
		events: [{ year: 889, label: 'Rises with Aeno at Sabeolju.' }],
		aliases: ['Wonjong', '원종', '元宗']
	},
	{
		id: 'aeno',
		gender: 'm',
		name: 'Aeno',
		korean: '애노',
		hanja: '哀奴',
		kingdom: 'silla',
		color: '#8d4a3a',
		tagline: 'The thinner one. He says the thing Wonjong has already decided.',
		quote: 'Then we stop being jars.',
		voice: 'Faster than Wonjong, and angrier. He finishes the other man’s sentence. Korean: 반말.',
		nature: 'About thirty, clean-shaven, a furious mouth, white hemp and a cloth headband. A hoe that has become a weapon.',
		arc: 'Wonjong’s partner at Sabeolju. The annals give them one line. The line is the year the capital stops being obeyed.',
		events: [{ year: 889, label: 'Rises with Wonjong at Sabeolju.' }],
		aliases: ['Aeno', '애노', '哀奴']
	},
	{
		id: 'yeonggi',
		gender: 'm',
		name: 'Yeonggi',
		korean: '영기',
		hanja: '令奇',
		title: 'General',
		kingdom: 'silla',
		color: '#2A5FB8',
		tagline: 'The queen’s general, who looked at the town and turned the horse.',
		quote: 'We’re turning around.',
		voice: 'An officer who has already decided and will not discuss it. One sentence. Korean: 하게체, almost a mutter.',
		nature: 'Steel lamellar, a tall pointed helm, blue cloth at the collar, clean-shaven. He is always already looking past the town.',
		arc: 'Sent to Sabeolju. He sees more men than he brought, fights badly, and goes home. The queen takes his horse. The villages keep the story.',
		events: [{ year: 889, label: 'Turns around at Sabeolju. Loses the horse.' }],
		aliases: ['Yeonggi', '영기', '令奇']
	},
	{
		id: 'uryeon',
		gender: 'm',
		name: 'Uryeon',
		korean: '우련',
		kingdom: 'silla',
		color: '#d7d2c8',
		died: 889,
		tagline: 'The village head who went in when the general would not.',
		quote: 'If the general won’t, I will.',
		voice: 'Old, short, no speech. Korean: 반말.',
		nature: 'White topknot, white hemp, a lined face, a short spear. No gat.',
		arc: 'Village head at Sabeolju. He charges the rebels with the men he can call by name and dies in the street. The queen rewards his son. The general is already on the road.',
		events: [{ year: 889, label: 'Dies fighting at Sabeolju.' }],
		aliases: ['Uryeon', '우련']
	},
	{
		id: 'ajagae',
		gender: 'm',
		name: 'Yi Ajagé',
		korean: '이아자개',
		hanja: '李',
		seal: '李',
		kingdom: 'silla',
		color: '#6b5344',
		tagline: 'A gate at Sangju. The jars are afraid of him. His son is not.',
		quote: 'They’ll send you at someone.',
		voice: 'Heavy, a father who has already lost the argument and says the rest of it anyway. Korean: 반말 to his son.',
		nature: 'Older. Grey topknot, heavy hands, a brown robe over white. A farmer who owns the gate.',
		family: [{ id: 'kyunhwon', role: 'Son' }],
		arc: 'Strongman of Sangju and father of Kyun Hwon. He watches his son walk out to the queen’s army. Years later he comes in to Wang Geon, and Wang Geon goes out to meet him.',
		events: [
			{ year: 889, label: 'Watches his son leave Sangju.' },
			{ year: 918, label: 'Comes in to Wang Geon.' }
		],
		sobriquets: ['His Own Gate', '제 문', 'Bird Pass', '조령', 'Wonseon', '원선'],
		aliases: ['Yi Ajagé', 'Ajagae', '이아자개', '아자개', '阿慈介', 'Wonseon', '원선', 'His Own Gate']
	},
	{
		id: 'yanggil',
		gender: 'm',
		avatar: '/ch_yang_gil.png',
		name: 'Yang Gil',
		korean: '양길',
		hanja: '梁吉',
		kingdom: 'other',
		color: '#8B3A3A',
		tagline: 'He lends soldiers the way other men lend oxen.',
		quote: 'What can you do with a hundred.',
		voice: 'A boss in his own yard. Amused until the army does not come back. Korean: 반말.',
		nature:
			'The portrait: long dark hair gone grey at the temples, a full black beard and moustache, a red robe with wide white sleeves and a navy sash. He sits as if the yard is his. No crown.',
		arc: 'Warlord of the north. He gives Gung Ye a hundred men. Gung Ye brings him towns, then keeps the men. The yard is still there. The army is not.',
		events: [
			{ year: 891, label: 'Gives Gung Ye a hundred men.' },
			{ year: 898, label: 'Loses the army he lent.' }
		],
		sobriquets: ['Thirty Forts', '서른 성', 'Pheasant Mountain', '치악', 'the Ox Yard'],
		aliases: ['Yang Gil', 'Yanggil', '양길', '梁吉', '良吉', 'Thirty Forts']
	},
	{
		id: 'singeom',
		gender: 'm',
		avatar: '/ch_singum.png',
		name: 'Kyun Singum',
		korean: '견신검',
		hanja: '甄神劍',
		title: '1st Prince',
		epithet: 'Divine Sword',
		kingdom: 'baekje',
		color: '#a6842a',
		born: 889,
		bornInvented: true,
		died: 936,
		tagline: 'The son who was not in the story. He bars the gate anyway.',
		quote: 'Not as a king.',
		voice:
			'Stoic. One sentence, then the bar. No speech, no joke. The gods he keeps are a drill. Korean: 합쇼체 to his father, and it is not respect.',
		ideology: 'Militarist purist',
		ideologyNote:
			'More radical than the father. New Baekje has to be a new thing. Mu, Euija, and Gyebek are his Three Great Gods, and Onjo is the god-king above them. Softliners go.',
		nature:
			'Short black hair, a little wild, no beard, no ponytail. A yellow scarf over dark lamellar, yellow sleeves, a long red sash. The mouth stays closed. He does not look like the man he locks out.',
		family: [
			{ id: 'kyunhwon', role: 'Father' },
			{ id: 'yanggeom', role: 'Brother' },
			{ id: 'yonggeom', role: 'Brother' },
			{ id: 'geumgang', role: 'Brother' },
			{ id: 'neungye', role: 'Brother' },
			{ id: 'aebok', role: 'Sister' }
		],
		arc: 'Born at Sangju in 889, the morning his father packs for the queen’s army. Kyun Hwon’s eldest son. He hears the father’s old gods and decides they are still too soft. New Baekje is not a memory of Sabi. He sets three tablets — Mu, Euija, Gyebek — and puts the god-king Onjo back above them, and he stops asking the men who liked the jokes. The father understands late. The last battle was supposed to be Kyun Hwon against Wang Geon. Singum bars the gate, kills the favorite, and keeps Later Baekje. His father borrows a horse and comes back on the other bank. They meet at a river, and the son is the one wearing the yellow. He is the last to yield. Wang Geon earns that surrender too, on the same plain, and pardons him. After that, Goryeo puts father and son in one room. They die holding on.',
		events: [
			{ year: 889, label: 'Born at Sangju. His father leaves for the Silla army.' },
			{ year: 935, label: 'Bars the gate against his father.' },
			{ year: 936, label: 'Yields to Wang Geon, last of the three. Dies in Goryeo in his father’s arms.' }
		],
		aliases: ['Kyun Singum', 'Singum', 'Singeom', '신검', '견신검', '神劍', '甄神劍', 'Divine Sword']
	},
	{
		id: 'yanggeom',
		gender: 'm',
		avatar: '/ch_yanggum.png',
		name: "Kyun Yang'gum",
		korean: '견양검',
		hanja: '甄良劍',
		title: '2nd Prince',
		epithet: 'Broad Sword',
		kingdom: 'baekje',
		color: '#c4a35a',
		died: 936,
		tagline: 'The second son. He holds Gangju, and he holds the grudge.',
		quote: 'Send someone.',
		voice: 'Quiet for a barracks son. He lets the eldest speak and then does the errand. Korean: 반말 to his brothers, 하대 to a messenger.',
		nature:
			'Topknot, a black headband painted with pale antlers, a yellow robe stamped with white deer and clouds, blue lamellar at the shoulders, a dark blue sash, red sleeves. The deer is the picture. He does not smile.',
		family: [
			{ id: 'kyunhwon', role: 'Father' },
			{ id: 'singeom', role: 'Brother' }
		],
		arc: 'Kyun Hwon’s second son, governor of Gangju. In 935 he is away from the capital when the favorite is chosen. Neunghwan’s messenger finds him there. He comes home for the temple, and after Illicheon he is exiled and killed.',
		events: [
			{ year: 935, label: 'Governor of Gangju. Comes home for the coup.' },
			{ year: 936, label: 'Exiled after Illicheon, and killed.' }
		],
		aliases: ["Kyun Yang'gum", "Yang'gum", 'Yanggum', 'Yanggeom', 'Yang Geom', '양검', '견양검', '良劍', '甄良劍', 'Broad Sword']
	},
	{
		id: 'yonggeom',
		gender: 'm',
		avatar: '/ch_yonggum.png',
		name: "Kyun Yong'gum",
		korean: '견용검',
		hanja: '甄龍劍',
		title: '3rd Prince',
		epithet: 'Dragon Sword',
		kingdom: 'baekje',
		color: '#8a6a28',
		died: 936,
		tagline: 'The third son. Muju is his, until the river isn’t.',
		quote: 'Hold the south.',
		voice: 'Older than his brothers look. Short orders, a beard he earned in a saddle. Korean: 반말.',
		nature:
			'Bearded, a black cap with a gold dragon, a yellow robe stamped with black dragons, grey lamellar, a dark blue sash, red sleeves. He looks like the dragon his name promised and his father stopped trusting.',
		family: [
			{ id: 'kyunhwon', role: 'Father' },
			{ id: 'singeom', role: 'Brother' }
		],
		arc: 'Kyun Hwon’s third son, governor of Muju. He holds the south while the eldest stands at the father’s side. The three of them kill Gumgang and shut the old king in Geumsansa. After the surrender he is exiled with Yang\'gum and killed.',
		events: [
			{ year: 935, label: 'Governor of Muju. Joins the coup.' },
			{ year: 936, label: 'Exiled after Illicheon, and killed.' }
		],
		aliases: ["Kyun Yong'gum", "Yong'gum", 'Yonggum', 'Yonggeom', 'Yong Geom', '용검', '견용검', '龍劍', '甄龍劍', 'Dragon Sword']
	},
	{
		id: 'geumgang',
		gender: 'm',
		avatar: '/ch_gumgang.png',
		name: 'Kyun Gumgang',
		korean: '견금강',
		hanja: '甄金剛',
		title: '4th Prince',
		epithet: 'Golden Scepter',
		kingdom: 'baekje',
		color: '#a33b3b',
		died: 935,
		tagline: 'The fourth son. Tall, and loved, which is the whole of the trouble.',
		quote: 'He said it would be me.',
		voice: 'Sure of the room, because his father is. He does not hear the brothers counting. Korean: 반말, light.',
		nature:
			'A red ribbon in a high topknot, a slight smile, red robe under a blue lamellar vest, a yellow sash, black gloves. The annals say he was tall and full of plans. The portrait keeps the ribbon.',
		family: [
			{ id: 'kyunhwon', role: 'Father' },
			{ id: 'singeom', role: 'Brother' }
		],
		arc: 'Kyun Hwon’s fourth son, and the one he means to leave the kingdom to. The annals say he was tall and clever. In the third month of 935 his brothers have him killed, and the old king learns of it from inside a temple.',
		events: [{ year: 935, label: 'Killed by his brothers before the father is locked away.' }],
		aliases: ['Kyun Gumgang', 'Gumgang', 'Geumgang', '금강', '견금강', '金剛', '甄金剛', 'Golden Scepter']
	},
	{
		id: 'neungye',
		gender: 'm',
		avatar: '/ch_nung_ye.png',
		name: "Kyun Nung'ye",
		korean: '견능예',
		hanja: '甄能乂',
		title: '5th Prince',
		epithet: 'Golden Vase',
		kingdom: 'baekje',
		color: '#7d8c78',
		tagline: 'The youngest. He walks out of the temple with his father.',
		quote: 'The guards are asleep.',
		voice: 'The quiet one in a loud house. He says the useful sentence and then moves. Korean: 반말, almost a whisper.',
		nature:
			'A small topknot, a silver-green streak through black hair, a red robe under dark lamellar, yellow sleeves, a yellow sash. Younger than the brothers who took the palace. He looks like he has already chosen the door.',
		family: [
			{ id: 'kyunhwon', role: 'Father' },
			{ id: 'aebok', role: 'Sister' },
			{ id: 'singeom', role: 'Brother' }
		],
		arc: 'Kyun Hwon’s youngest son. The annals call him the tenth of more than ten. When the brothers shut the old king in Geumsansa, Nung\'ye is shut in with him, with his sister Aebok and the concubine Gobi. In the sixth month he walks out with them, drunk guards behind, and takes the boat to Naju.',
		events: [{ year: 935, label: 'Leaves Geumsansa with his father and sails to Goryeo.' }],
		aliases: ["Kyun Nung'ye", "Nung'ye", 'Nungye', 'Neungye', '능예', '견능예', '能乂', '甄能乂', 'Golden Vase']
	},
	{
		id: 'aebok',
		gender: 'f',
		avatar: '/ch_aebok.png',
		name: 'Kyun Aebok',
		korean: '견애복',
		hanja: '甄哀福',
		title: 'Princess',
		kingdom: 'baekje',
		color: '#2a4f86',
		tagline: 'The daughter in the temple. The annals misspelled her and kept her anyway.',
		quote: 'I’m coming.',
		voice: 'Steady. She does not plead and she does not stay. Korean: 반말 to her father and her youngest brother.',
		nature:
			'Two long black braids, a small gold ornament, a yellow jeogori with a red ribbon, deep blue chima, red cuffs. Hands folded. The Samguk Sagi writes her 쇠복; the character is a slip for 哀, and the name is Aebok.',
		family: [
			{ id: 'kyunhwon', role: 'Father' },
			{ id: 'neungye', role: 'Brother' }
		],
		arc: 'Kyun Hwon’s daughter. She is locked in Geumsansa with her father, her youngest brother, and Gobi. She leaves with them for Naju and then for Wang Geon’s shore. She is not one of the five sons. She is the one who walks.',
		events: [{ year: 935, label: 'Leaves Geumsansa with her father.' }],
		aliases: ['Kyun Aebok', 'Aebok', '애복', '견애복', '哀福', '甄哀福', '쇠복', '衰福']
	},
	{
		id: 'gihwon',
		gender: 'm',
		name: 'Gihwon',
		korean: '기훤',
		hanja: '箕萱',
		seal: '箕',
		kingdom: 'other',
		color: '#8d6b4a',
		tagline: 'A castle lord at Wonju. He lends a monk a start, and loses him.',
		quote: 'Take the road.',
		voice: 'A boss who thinks the monk is still his. Korean: 반말.',
		nature: 'A northern castle lord at Jukju, the bamboo province. No crown. A brown robe and a bamboo gate he thinks is enough. The annals give him one trait: he sneers, and will not stand up for the monk.',
		sobriquets: ['Bamboo Gate', '죽주', 'the Sneer'],
		aliases: ['Gihwon', 'Gi Hwon', '기훤', '箕萱', 'Bamboo Gate', 'the Sneer'],
		arc: 'Hojok of the north. Gung Ye serves him before he serves Yang Gil. The monk leaves with the men. The gate stays.',
		events: [{ year: 891, label: 'Gung Ye passes through his yard and does not stay.' }]
	},
	{
		id: 'wangryung',
		gender: 'm',
		name: 'Wang Ryung',
		korean: '왕륭',
		hanja: '王隆',
		seal: '王',
		kingdom: 'goguryeo',
		color: '#e07a5f',
		died: 897,
		tagline: 'A sea trader with a city and a son. He gives the monk all three.',
		quote: 'We go in before they come for the ships.',
		voice: 'A merchant who has already done the sum. Calm, specific, no heroics. Korean: 반말 to his son, 하십시오체 to a king.',
		family: [{ id: 'wanggun', role: 'Son' }],
		arc: 'Hojok of Songak, and Wang Geon’s father. The Wangs trade by sea. He submits to Gung Ye before the army has to take the port, and he dies while his son is still the monk’s officer.',
		events: [
			{ year: 896, label: 'Brings Songak in to Gung Ye.' },
			{ year: 897, label: 'Dies. The son keeps the port.' }
		],
		sobriquets: ['Ships First', '배 먼저', 'Pine Peak', '송악'],
		aliases: ['Wang Ryung', 'Wang Ryong', '왕륭', '王隆', 'Ships First']
	},
	{
		id: 'uisang',
		gender: 'm',
		avatar: '/ch_uisang_hwarang.png',
		stages: [{ id: 'monk', label: 'After the Tang', avatar: '/ch_uisang.png' }],
		name: 'Uisang',
		korean: '의상',
		hanja: '義湘',
		kingdom: 'silla',
		color: '#3d6b8a',
		born: 625,
		died: 702,
		tagline: 'Bupmin’s first friend. He goes when the other one turns around.',
		quote: 'I know. That’s why.',
		voice:
			'Already decided. One sentence, then he moves. He does not make a speech about friendship. Korean: 해요체 the first morning, 반말 once they are in the dust.',
		nature:
			'As a hwarang: a boy a year older than Bupmin, the crescent band, quiet eyes. Later: the monk who came home from the Tang. The hwarang face is the one the yard knows.',
		family: [
			{ id: 'bupmin', role: 'First friend' },
			{ id: 'wonhyo', role: 'The one who turned back' }
		],
		arc: 'A hwarang of Bupmin’s year. On the morning nobody will follow the prince, Uisang does. Nine years later he and Wonhyo leave for the Tang. Wonhyo drinks from a skull and turns around. Uisang crosses, studies, and comes home.',
		events: [
			{ year: 641, label: 'Follows Bupmin across the yard. The first friend.' },
			{ year: 650, label: 'Goes on to the Tang after Wonhyo turns back.' }
		],
		aliases: ['Uisang', '의상', '義湘']
	},
	{
		id: 'gyeongae',
		gender: 'm',
		name: 'King Gyeongae',
		korean: '경애왕',
		hanja: '景哀王',
		title: 'King of Silla',
		kingdom: 'silla',
		color: '#6fa8ff',
		died: 927,
		tagline: 'The king who rode out because a king is told to.',
		quote: 'We go out.',
		voice: 'Young, formal, already afraid. He gives the order he was raised to give. Korean: 하라체, thin.',
		arc: 'King of Silla for three years. When Kyun Hwon comes to the capital he rides out to meet him and dies in his own yard. The next king is chosen by the man who killed this one.',
		events: [{ year: 927, label: 'Rides out at the capital and dies.' }],
		aliases: ['King Gyeongae', 'Gyeongae', '경애왕', '景哀王']
	},
	{
		id: 'gyeongsun',
		gender: 'm',
		name: 'King Gyeongsun',
		korean: '경순왕',
		hanja: '敬順王',
		title: 'Last king of Silla',
		kingdom: 'silla',
		color: '#9aa4b2',
		born: 897,
		died: 978,
		tagline: 'The last king. He walks out with the seals while a minister is still saying no.',
		quote: 'If I stay, they burn the rest of it.',
		voice: 'Quiet, decided. He does not argue with the minister. He repeats the fact. Korean: 하오체.',
		arc: 'Set on the throne by Kyun Hwon after Gyeongae is killed. Eight years later he takes the seals to Wang Geon. Ichan Majije tells him not to. He does. Nobody storms the old capital for them. Wang Geon meets the last king of Silla with a daughter and the old city as an estate, and the surrender is given.',
		events: [
			{ year: 927, label: 'Set on the throne by the man who killed his cousin.' },
			{ year: 935, label: 'Walks to Songak with the seals. Wang Geon receives him.' }
		],
		aliases: ['King Gyeongsun', 'Gyeongsun', '경순왕', '敬順王']
	},
	{
		id: 'choejeu',
		gender: 'm',
		name: 'Choe Je-u',
		korean: '최제우',
		hanja: '崔濟愚',
		kingdom: 'joseon',
		born: 1824,
		died: 1864,
		color: '#6a8a4a',
		title: 'Founder of Donghak',
		tagline: 'The teacher whose name becomes a crime.',
		nature:
			'The man who receives Eastern Learning. Not a party platform. A county religion with a Name. Thirty winters after his death the counties still petition to clear him, and the rising that follows keeps his name on its lips.',
		arc: 'In 1860 he receives the teaching the counties will call Donghak. In 1864 the Confucian state executes him. His name stays a crime until the petition of 1893, and then a banner for Jeon Bong-jun’s spring. Cheondogyo will keep the half of the teaching that will not ask for the annexation.',
		events: [
			{ year: 1860, label: 'Receives the teaching. The counties will call it Donghak.' },
			{ year: 1864, label: 'Executed. His name becomes the crime.' },
			{ year: 1893, label: 'Followers petition to clear him.' }
		],
		aliases: ['Choe Je-u', '최제우', '崔濟愚', 'Suun', '수운', '水雲']
	},
	{
		id: 'jeonbongjun',
		gender: 'm',
		name: 'Jeon Bong-jun',
		korean: '전봉준',
		hanja: '全琫準',
		kingdom: 'joseon',
		born: 1855,
		died: 1895,
		color: '#5a7a3a',
		title: 'Nokdu of Gobu',
		tagline: 'The spring that takes Jeonju, then breaks at Ugeumchi.',
		nature:
			'The captain of the Donghak rising. Not the party’s fourteen points. The magistrate, the grain, and a dead teacher’s name. The first march takes Jeonju. The second breaks. He dies in the spring of 1895. The teaching does not.',
		arc: 'Gobu, 1894. He rises on Choe Je-u’s name. Jeonju falls and accepts a truce. China comes for the peasants. Japan comes for China. Ugeumchi ends the second rising. He is executed the next spring. Cheondogyo will be the half of Donghak that survives him without asking for the annexation.',
		events: [
			{ year: 1894, label: 'Rises at Gobu. Takes Jeonju. Breaks at Ugeumchi.' },
			{ year: 1895, label: 'Executed in the spring.' }
		],
		aliases: [
			'Jeon Bong-jun',
			'전봉준',
			'全琫準',
			'Nokdu',
			'녹두',
			'General Nokdu',
			'녹두장군'
		]
	},
	{
		id: 'hamseokheon',
		gender: 'm',
		name: 'Ham Seok-heon',
		korean: '함석헌',
		hanja: '咸錫憲',
		kingdom: 'joseon',
		born: 1901,
		died: 1989,
		color: '#d8b24a',
		title: 'The seed’s voice',
		tagline: 'A Quaker desk. No pulpit. No seal.',
		nature:
			'The man of Seed. He spends his youth with a Bible that does not require a building. In 1962 he meets the Friends. He calls himself a Quaker. The seed’s voice is a Christian voice spoken from a desk.',
		arc: 'Breaking’s century punishes Christian mouths. He lives past that punishment into a desk with no pulpit. 1962: the Friends. 1970: the seed’s voice. Christianity’s late Samhan face is this man — not a bishop, not a seal.',
		events: [
			{ year: 1962, label: 'Meets the Friends. He will call himself a Quaker.' },
			{ year: 1970, label: 'Founds the seed’s voice.' }
		],
		aliases: [
			'Ham Seok-heon',
			'함석헌',
			'咸錫憲',
			'Ham Sok Hon',
			'the Quaker',
			'Seed'
		]
	},
	...L3K_CAST
];

// ————————————————————————— tribes (no drawn border) —————————————————————————
/** Peoples the map names with an animal / ground epithet. Wiki → Tribes. */
export const TRIBES: Person[] = [
	{
		id: 'emishi',
		name: 'Emishi',
		korean: '에미시',
		hanja: '蝦夷',
		entity: 'tribe',
		kingdom: 'yamato',
		groups: ['tribe-wa'],
		epithet: 'Stag Tribes',
		title: 'Deer hunters of the northern islands',
		tagline: 'Stag tribes — wash under Yamato’s rising sun, long before any court line reaches them.',
		nature:
			'Deer hunters of Honshu’s north. Yamato writes them as Emishi and sails against them; the civilization wash already covers their hills. They keep a life of stag and forest that the eastern court never fully maps.',
		arc: 'The chronicle meets them as the northern fringe of Wa: Abe no Hirafu sails with a hundred and eighty ships in 658. On the Ecumene they stand as stag tribes beside Yamato, not under it. World view folds them into the East.',
		events: [{ year: 658, label: 'Abe no Hirafu sails north against the Emishi.' }],
		sobriquets: ['stag tribes', '사슴 부족'],
		aliases: ['Emishi', '에미시', '蝦夷', 'Ezo', 'stag tribes', '사슴 부족']
	},
	{
		id: 'kumaso',
		name: 'Kumaso',
		korean: '구마소',
		hanja: '熊襲',
		entity: 'tribe',
		kingdom: 'yamato',
		groups: ['tribe-wa'],
		epithet: 'Bear Tribes',
		title: 'Bear people of southern Kyushu',
		tagline: 'Bear tribes — an older roof than Yamato’s, written down as they are driven in.',
		nature:
			'Bear people of the southern islands. The chronicles keep their name as a resistance and then as a memory; the map keeps the epithet so the reader sees a culture, not a blank.',
		arc: 'Southern Kyushu before Yamato’s full reach. The annals thin them out; on the south coast in Chunchu’s year the bear houses are still beside the falcon ones, and they still vote for fire.',
		events: [
			{ year: 528, label: 'Yamato writes the bear houses down as finished. The coast does not agree.' },
			{ year: 647, label: 'A bear house piles green wood for a foreigner. The wood will not catch.' }
		],
		sobriquets: ['bear tribes', '곰 부족'],
		aliases: ['Kumaso', '구마소', '熊襲', 'bear tribes', '곰 부족']
	},
	{
		id: 'hayato',
		name: 'Hayato',
		korean: '하야토',
		hanja: '隼人',
		entity: 'tribe',
		kingdom: 'yamato',
		groups: ['tribe-wa'],
		avatar: '/ch_hayato_2.png',
		epithet: 'Falcon Tribes',
		title: 'Falcon people of Osumi and Satsuma',
		tagline: 'Falcon tribes — serve, rebel, and keep a southern tongue under the rising sun.',
		nature:
			'Falcon people of the far south. Their tongue is not the court’s: a Silla prince who speaks the capital’s language perfectly gets silence back, and then a word for fire. The epithet is the culture in one word.',
		arc: 'Osumi and Satsuma through the chronicle’s centuries. On the Ecumene they stand beside Yamato as falcon tribes; World view folds them into the East.',
		sobriquets: ['falcon tribes', '매 부족'],
		aliases: ['Hayato', '하야토', '隼人', 'falcon tribes', '매 부족']
	},
	{
		id: 'mohe',
		name: 'Malgal',
		korean: '말갈',
		hanja: '靺鞨',
		entity: 'tribe',
		kingdom: 'goguryeo',
		groups: ['tribe-north'],
		epithet: 'River Tribes',
		title: 'Seven rivers of the northeast forest',
		tagline: 'River tribes — the name the Sui books keep; later mouths say Mohe. Gulgul’s people.',
		nature:
			'Hunters along the northeastern rivers: poison arrows, timber houses roofed with earth, pigs where the steppe counts horses. Seven tribes in the Book of Sui. The chronicle’s Mohe boy Gulgul is one of theirs.',
		arc: 'After Sukshin’s name fades, the rivers keep Malgal. Yeon pulls a boy from the snow and writes Dae on him; the river tribes outlive the capital that borrowed them.',
		events: [
			{ year: 480, label: 'The northern books begin to say Malgal where they said Sukshin.' },
			{ year: 636, label: 'Book of Sui lists seven Mohe tribes of the forest rivers.' }
		],
		sobriquets: ['river tribes', '강 부족', 'Mohe'],
		aliases: ['Malgal', '말갈', '靺鞨', 'Mohe', 'river tribes', '강 부족']
	},
	{
		id: 'khitan',
		name: 'Khitan',
		korean: '거란',
		hanja: '契丹',
		entity: 'tribe',
		kingdom: 'goguryeo',
		groups: ['tribe-north'],
		epithet: 'Steppe Tribes',
		title: 'Riders of the Shira Muren',
		tagline: 'Steppe tribes — steal horses, sell them back, and keep Goguryeo’s northern marches awake.',
		nature:
			'Riders west of Goguryeo on the grass. They appear on Gwanggaeto’s stele and later as Tang auxiliaries across the Liao. The northern commander counts winters against them.',
		arc: 'From the late fourth century the Khitan tents sit on Goguryeo’s steppe edge. They are not a kingdom on this map — a people with a culture of horse and grass.',
		events: [{ year: 395, label: 'Gwanggaeto takes Khitan tents on a frozen river.' }],
		sobriquets: ['steppe tribes', '초원 부족'],
		aliases: ['Khitan', '거란', '契丹', 'Kitan', 'steppe tribes', '초원 부족']
	},
	{
		id: 'suksin',
		name: 'Sukshin',
		korean: '숙신',
		hanja: '肅慎',
		entity: 'tribe',
		kingdom: 'goguryeo',
		groups: ['tribe-north'],
		epithet: 'Forest Tribes',
		title: 'Arrow-poison hunters of the northeastern timber',
		tagline: 'Forest tribes — earth-roofed houses and pigs, before the rivers take the name Malgal.',
		nature:
			'The older name for the northeastern forest hunters. Arrow poison, timber, earth roofs. When the books start saying Malgal, the forest does not empty — the name changes.',
		arc: 'Sukshin hold the forest through the early centuries; by the late fifth the same ground answers to Malgal. The epithet stays: forest tribes.',
		events: [{ year: 480, label: 'The forest name yields to Malgal in the northern books.' }],
		sobriquets: ['forest tribes', '숲 부족', 'Sushen'],
		aliases: ['Sukshin', '숙신', '肅慎', 'Sushen', 'Suksin', 'forest tribes', '숲 부족']
	},
	{
		id: 'xianbei',
		name: 'Xianbei',
		korean: '선비',
		hanja: '鮮卑',
		entity: 'tribe',
		kingdom: 'other',
		groups: ['tribe-north'],
		epithet: 'Horse Tribes',
		title: 'Felt tents north of the Liao',
		tagline: 'Horse tribes — the steppe roof before the Turks, left-closing robes on the grass.',
		nature:
			'Felt-and-horse people of the grass north of the Liao. The roof that precedes the Turks in this chronicle’s northern band.',
		arc: 'Xianbei tents mark the early centuries; by the fifth the Khitan and Turks take the reader’s eye. The map still names them while they stand.',
		sobriquets: ['horse tribes', '말 부족'],
		aliases: ['Xianbei', '선비', '鮮卑', 'horse tribes', '말 부족']
	}
];

// ————————————————————————— institutions, choruses & deities —————————————————————————
// Organizations (entity: 'organization'), systems (entity: 'concept'), speaking
// choruses without entity, and gods (entity: 'god'). Same hover / profile UI.
export const CONCEPTS: Person[] = [
	{
		id: 'haenyeo',
		name: 'The Divers',
		korean: '해녀',
		gender: 'f',
		kingdom: 'tamla',
		title: 'The women who work the seafloor of Tamla',
		tagline: 'Do not hold the breath. Push it out with singing.',
		quote: 'Do not hold the breath. Push it out with singing.',
		voice:
			'Island women: earthy, teasing, practical; they feed you before they talk. Korean: dialect-coloured 반말.',
		events: [
			{ label: 'Taught an exiled Baekje general to carry water and, badly, to sing.' }
		],
		aliases: ['haenyeo', 'the divers']
	},
	{
		id: 'courtmaid',
		avatar: '/ch_maid_1.png',
		name: 'The Court Maids',
		korean: '궁녀',
		gender: 'f',
		kingdom: 'baekje',
		title: 'Euija’s household',
		tagline: 'Two at first. Hundreds by the end. They never stop suggesting.',
		voice:
			'A chorus: teasing half-lines passed from one maid to the next, flattery that is also a dare. Korean: polite 해요체 and 합쇼체 to the king, with a giggle under it.',
		events: [
			{ year: 641, label: 'Two.' },
			{ year: 656, label: 'Hundreds — and the king has stopped arguing.' },
			{ year: 660, label: 'The Flower Cliffs.' }
		],
		aliases: ['court maid', 'court maids']
	},
	{
		id: 'shaman',
		avatar: '/ch_shaman.png',
		name: 'The Shaman',
		korean: '무당',
		gender: 'f',
		kingdom: 'tamla',
		title: 'Reader of the nine signs',
		tagline: 'A Tamla shaman Euija hired for the morning — she believed; he did not.',
		quote: 'A sign ignored is still a sign.',
		nature: 'From Tamla, and sincere where the king is cynical: she reads turtle shells and piled omens as if the sky were answering. Euija keeps her for entertainment — the best show in Sabi is a believer performing under lamplight while an atheist king watches. The queen, unlike the king, asks in earnest: which basket moves, which gate day holds, whose hours are Hyo’s. And pays in full. She is one of Bari’s daughters in the trade, and she is not the Buyeo house shaman. The royal clan already has one. Euija hired a second mouth because he wanted a show. The knife on a shaman’s wall is the first shaman’s knife, whether or not the king asks whose.',
		voice:
			'Sincere and ritual: recited lists of omens and what each one means. Korean: formal 합쇼체.',
		binyeo: 'Bronze phoenix binyeo — rose-gold bird-head, magenta plume, ruby at the throat; nine signs read once, never twice.',
		binyeoImage: '/bn_shaman.png',
		events: [
			{ year: 641, label: 'Comes from Tamla to bless the coronation. Stays.' },
			{ label: 'On retainer at Sabi — Euija calls it amusement, she calls it duty.' },
			{ label: 'Keeps the queen’s hours — baskets, gate days, Hyo’s days.' },
			{ year: 659, label: 'Reads the nine omens and the turtle’s back; Euija cuts her down.' }
		],
		aliases: ['shaman', 'the shaman', '무당']
	},
	{
		id: 'gukmu',
		avatar: '/ch_gukmu.png',
		name: 'The Gukmu',
		korean: '국무',
		hanja: '國巫',
		gender: 'f',
		kingdom: 'goguryeo',
		title: 'State Shaman',
		tagline: 'Goguryeo’s royal shaman. Yeon kills the feast. He does not kill her.',
		quote: 'The feast can end. The cavern does not.',
		voice:
			'The rite, then one plain sentence. She does not plead and she does not flatter the sword. Korean: 하오체 to the crown, the same to the man who has just become it.',
		nature:
			'One office for the whole crown, not a clan retainer. She keeps Jumong’s cavern and the knife Bari left the trade. The capital’s monks have their halls. She is not their hall. Yeon believes the founding the way a march believes a grandfather. That is why, when the celebration feast becomes a massacre, the commanders die and the Gukmu walks out. A man who thinks heaven is real does not cut the mouth that still answers it.',
		arc: 'Goguryeo does not farm its gods out to eight houses. The crown keeps one shaman, and the marches know her title: Gukmu, the state shaman. She reads for the king the way a mudang reads for a birth — song, knife, the dead’s road — except the client is the country. In 642 Yeon Gesomun butchers the king and the other commanders at the feast he was invited to celebrate. He leaves her alive. Afterwards he still goes to the cavern to pray. She is why that prayer has a witness. Buddhism stays in the monk houses he resents. She stays the old tongue. When Wonhyo later tells the roads that a mountain spirit and a Buddha are one mind, Goguryeo’s roof has already spent twenty years with both of them in the same city, and only one of them owed her life to Yeon.',
		events: [
			{ label: 'Keeps the crown’s rites — Jumong’s cavern, the knife, the road west.' },
			{ year: 642, label: 'Survives the celebration feast. Yeon kills the court and does not kill her.' }
		],
		family: [{ id: 'gesomun', role: 'The man who did not cut her' }],
		aliases: [
			'The Gukmu',
			'Gukmu',
			'국무',
			'國巫',
			'State Shaman',
			'the state shaman',
			'Goguryeo’s shaman'
		]
	},
	{
		id: 'sulmun',
		family: [
			{ id: 'go_tamla', role: 'Son' },
			{ id: 'yang_tamla', role: 'Son' },
			{ id: 'bu_tamla', role: 'Son' }
		],
		avatar: '/ch_sulmun.png',
		name: 'Sulmun',
		korean: '설문대할망',
		entity: 'god',
		godTier: 'IV',
		gender: 'f',
		kingdom: 'tamla',
		epithet: 'The Giant Lady',
		title: 'Goddess of Mt. Halla',
		realm: { en: 'Tamla · island-making', ko: '탐라 · 섬' },
		tagline: 'Class III of Tamla — piled the sea into a mountain, and drowned in a pot of porridge feeding her sons.',
		quote: 'They found ninety-nine. The collar was never finished.',
		nature:
			'Island-maker under Sobyul’s 이승, not a realm-head. Enormous, practical, a little careless with aprons and cauldrons. Tamla remembers her before it remembers any continental king.',
		arc: 'Class III Tamla goddess — shrine particular under the living world, not Class I of 삼계. Before the island there is a woman: she scoops the seabed into Mount Halla; apron-holes become oreum; famine takes her in a porridge pot; ninety-nine rolls of silk are one short of a bridge to the mainland. Folk mouths still say Sulmundae / 설문대할망; the chronicle’s name is Sulmun.',
		events: [
			{ label: 'Scoops up Mount Halla; the holes in her apron leave 368 hills.' },
			{ label: 'Falls into the cauldron; her 500 sons eat, and then find her bones.' },
			{ label: 'Asks for 100 rolls of silk for a bridge to the mainland. They find 99.' }
		],
		aliases: [
			'Sulmun',
			'Sulmundae',
			'설문대할망',
			'설문대',
			'설문',
			'The Giant Lady',
			'Great Lady of the Mountain',
			'the Great Lady'
		]
	},
	{
		id: 'jacheongbi',
		avatar: '/ch_jacheongbi.png',
		name: 'Jachungbi',
		korean: '자청비',
		entity: 'god',
		godTier: 'IV',
		gender: 'f',
		kingdom: 'tamla',
		title: 'Goddess of the five grains',
		realm: { en: 'Five grains', ko: '오곡' },
		tagline: 'Cut her hair to get into the room, then walked west to the flower field to get him back.',
		quote: 'Cut your hair if you must. Walk to the dead if you must.',
		arc: 'From 「세경본풀이」: she studies as a man beside Mun Doryung, reveals herself at the parting stream, and when heaven kills the match she walks west — far enough that living maps end — into 서천꽃밭. Hallakgungi (할락궁이) keeps the resurrection flowers after his father Sara retired; she takes what she needs, rebuilds the boy bone by bone, and brings the five grains down to Tamla.',
		events: [
			{ label: 'Studies three years disguised as a man beside Mun Doryung.' },
			{ label: 'Reveals herself at the parting stream.' },
			{ label: 'Fetches the resurrection flower from Hallakgungi’s Western Flower Field and revives him.' },
			{ label: 'Is given the five grains and sent down to plant them.' }
		],
		aliases: ['Jacheongbi']
	},
	{
		id: 'mundoryeong',
		avatar: '/ch_mundoryeong.png',
		name: 'Mun Doryung',
		korean: '문도령',
		entity: 'god',
		godTier: 'IV',
		gender: 'm',
		kingdom: 'tamla',
		title: 'The boy from the sky',
		realm: { en: 'Sky-born match', ko: '하늘 도령' },
		tagline: 'Sat beside her for three years and noticed on the last night.',
		quote: 'Notice on the last night — or lose her forever.',
		aliases: ['Mun Doryeong']
	},
	{
		id: 'gameunjang',
		avatar: '/ch_gameunjang.png',
		name: 'Gameunjang-agi',
		korean: '가믄장아기',
		entity: 'god',
		godTier: 'IV',
		gender: 'f',
		kingdom: 'tamla',
		title: 'Goddess of fortune',
		realm: { en: 'Fortune', ko: '운' },
		tagline: 'Said she lived on her own luck, and was thrown out of the house for it.',
		quote: 'Live on your own luck.',
		events: [
			{ label: 'Cast out; marries the youngest yam-digger and finds gold in his spoil heap.' },
			{ label: 'Holds a three-day beggars’ feast; her blind parents see again.' }
		],
		aliases: ['Gameunjang-agi', 'Gameunjang']
	},
	{
		id: 'baekjuto',
		avatar: '/ch_baekjuto.png',
		name: 'Bekjuto',
		korean: '백주또',
		entity: 'god',
		godTier: 'IV',
		gender: 'f',
		kingdom: 'tamla',
		title: 'Goddess of farming, of the Songdang shrine',
		realm: { en: 'Songdang farming', ko: '송당' },
		tagline: 'Came across the sea, married a hunter, and divorced him over an ox.',
		quote: 'An ox can end a marriage. A shrine can begin one.',
		aliases: ['Baekjuto']
	},
	{
		id: 'socheonguk',
		avatar: '/ch_socheonguk.png',
		name: 'Socheon-guk',
		korean: '소천국',
		entity: 'god',
		godTier: 'IV',
		gender: 'm',
		kingdom: 'tamla',
		title: 'God of the hunt',
		realm: { en: 'Hunt', ko: '사냥' },
		tagline: 'Ate the plough ox. Then ate somebody else’s.',
		quote: 'Hunt first. Apologize never.',
		aliases: ['Socheon-guk', 'Socheonguk']
	},
	{
		id: 'heavenearthking',
		avatar: '/ch_heaven_earth_king.png',
		name: 'Heaven–Earth King',
		korean: '천지왕',
		entity: 'god',
		godTier: 'I',
		retired: true,
		gender: 'm',
		kingdom: 'tamla',
		title: 'Retired Class I — once held all three realms under Hannim',
		realm: { en: 'Heaven–Earth', ko: '천지' },
		tagline: 'Class I · retired — living, dead, and the western flowers were one desk, until he left it.',
		quote: 'I kept both sides of the ledger. You two can fight over which half.',
		nature:
			'Tamla cosmology’s Heaven–Earth King (천지왕): husband of the Lady of Wisdom, father of Daebyul and Sobyul. In his time the border between life and death was not drawn, so spirits and people lived on the same road, under two suns and two moons. He held all three realms from one desk — the living, the dead, and the western flower field — and could still tell a neighbour from a ghost. Dual-coded red and blue — living heat and orderly dark in one throne before he retires and the flower wager splits the first two between his sons. The flowers he does not put on the table. Heroic, loud, allergic to paperwork he already finished. Always under Hannim’s heaven — steward of the three realms, never the Creator’s peer.',
		voice:
			'Bossy, exasperated and funny: exclamations and short complaints, and then he retires mid-scene. Korean: 반말.',
		arc: '「천지왕본풀이」: Class I under Hannim. While he sits the desk, all three realms are his — living, dead, and the western flowers — and the border between the first two has not been drawn. Spirits and people share the road. Two suns and two moons kill people by day and night. He dreams of swallowing one sun and one moon — a son who will bring them down — and comes to earth for the Lady of Wisdom. Her borrowed rice is half sand from Sumyung Jangja. The scoundrel’s beasts haul him back out of the storehouse floor, and the king waits until the extra sun and moon are down. Then he comes with four: wind and rain, lightning and thunder, and a fire that will not stop at the gate. He takes that rank back and does not say another. He sets his own helmet on the man’s head until the iron bites. He does not take the head. His younger son does, and gives the body to the wind. He names the twins before they are born, leaves two gourd seeds and half a comb, and at fifteen they climb the vine to him. He has iron of a thousand geun melted into arrows; Daebyul shoots a sun, Sobyul a moon. Then he hands over the living and the dead and refuses to choose who takes which. The western flowers stay off that table. Riddles, then flowers; the younger cheats. He does not reclaim the desk. After him, his younger son cannot tell a man from a ghost.',
		events: [
			{ label: 'Class I under Hannim: holds living, dead, and the western flowers while spirits and people share one road, under two suns and two moons.' },
			{ label: 'Dreams of swallowing one sun and one moon; comes to earth for the Lady of Wisdom.' },
			{ label: 'Drops Sumyung Jangja into hell for the sand in the rice.' },
			{ label: 'Leaves two gourd seeds and half a comb; the twins climb up at fifteen.' },
			{ label: 'Has the twins shoot down the extra sun and moon; hands them the world.' }
		],
		family: [
			{ id: 'chongmyeong', role: 'Wife' },
			{ id: 'daebyeol', role: 'Son' },
			{ id: 'sobyeol', role: 'Son' },
			{ id: 'hwanin', role: 'Maker' }
		],
		/* Dual accent: red + blue — see CHARACTER_COLORS / colorSecondary. */
		sobriquets: ['천지왕', 'Retired Class I', 'prior of mortals'],
		aliases: [
			'Heaven–Earth King',
			'Heaven Earth King',
			'Heaven\'s King',
			'천지왕',
			'Chunjiwang',
			'Retired Heaven–Earth King'
		]
	},
	{
		id: 'daebyeol',
		avatar: '/ch_big_star.png',
		spoiler: true,
		name: 'Daebyul',
		korean: '대별왕',
		entity: 'god',
		godTier: 'I',
		gender: 'm',
		kingdom: 'underworld',
		epithet: 'Big Star',
		title: 'Lord of the Death Realm',
		realm: { en: 'Land of the Dead', ko: '저승' },
		tagline: 'Class I of 삼계 — inherited 저승 after Father retired; lost 이승 by honesty.',
		quote: 'Take the living world if you must. Leave me the minutes.',
		nature:
			'Elder twin of Sobyul. Called Daebyul; the Daebyul is the sobriquet the worlds use when they are formal. 대인배 — magnanimous, wise, clear law, no appetite for cheating. Inherits half of Heaven–Earth King’s retired charge: rules 저승 as sovereign among the Three Realms — Paradise, the Ten Kings’ court, Hell nested within — while Yumla judges under his roof and Kangrim and Haewonmek fetch. Has made peace with the brother who cheated him.',
		voice:
			'The elder twin: calm, magnanimous, judicial. Short sentences that settle a matter, longer patient ones when he teaches his brother, and courtesy on a large scale. Korean: plain 반말 to his brother.',
		arc: 'From 「천지왕본풀이」: born first to the Lady of Wisdom, climbs the gourd vine at fifteen with the half comb, and shoots down the extra sun with an arrow of melted iron. When their father closes the Iron Headband on Sumyung Jangja, Daebyul asks that the man be spared. His brother takes the head anyway. Father hands the twins the world and will not choose. Daebyul wins both riddles and grows the better flower; Sobyul swaps the blooms while he sleeps. He knows, yields 이승, and says the living law will never run clear — murder, treason, theft, adultery — while the law below will. On the road down he passes his mother’s house without stopping, and finds the extra sun still burning with that golden arrow in his chest — shorter-haired than the one who kept the chariot. He names him Haewonmek and sets him to walk people from life to death. Class I of 삼계. The dead side is a barren waste: every spirit wanted the warm side. He finds one man who stayed — the first to die — cuts his hair, dresses him, and names him Yumla. Together they raise ten hells and seat ten worthy souls as the Ten Kings. Later he comes up once more to silence the talking trees and beasts with pine-bark powder and to weigh everyone: a hundred geun or more stays living, the lighter ones follow him down. Human wickedness he leaves to his brother. Retinue: Yumla, Kangrim, Haewonmek. First Tamla myth the island tells Gyebek.',
		events: [
			{ label: 'Climbs the gourd vine at fifteen; Father matches the comb halves.' },
			{ label: 'Shoots down the extra sun with an arrow of melted iron.' },
			{ label: 'Wins both riddles; loses the flower wager by swap.' },
			{ label: 'Takes 저승. On the road down, names the fallen extra sun Haewonmek and sets him to walk the living to the dead.' },
			{ label: 'Finds the first man who stayed dead; names him Yumla. Raises ten hells and the Ten Kings.' },
			{ label: 'Silences talking beasts and weighs the living from the dead; leaves human vice to Sobyul.' },
			{ year: 673, label: 'Comes himself for Kim Yushin — greatest man of the age — offers any wish, and yields 저승 when the marshal takes the clear law.' }
		],
		family: [
			{ id: 'heavenearthking', role: 'Father' },
			{ id: 'sobyeol', role: 'Brother' }
		],
		sobriquets: ['Debyulwang', '대벨왕', 'Elder Star', '저승임금', 'Lord of the Dead'],
		career: [
			{ title: 'Lord of the Dead · the Daebyul', korean: '저승임금', org: 'four_divisions', note: '저승', to: 673 }
		],
		aliases: [
			'Big Star',
			'Debyulwang',
			'Debyul',
			'대별왕',
			'대벨왕',
			'Elder Star',
			'Lord of the Dead',
			'저승임금'
		],
		stages: [
			{
				id: 'young',
				lookOnly: true,
				label: 'Before the wager',
				avatar: '/ch_big_star_young.png'
			},
			{
				id: 'king',
				lookOnly: true,
				title: 'Lord of the Dead',
				titleKo: '저승임금',
				label: 'After the wager',
				avatar: '/ch_big_star.png'
			},
			{
				id: 'old',
				lookOnly: true,
				label: 'At the Three Realms',
				avatar: '/ch_big_star_old.png'
			}
		]
	},
	{
		id: 'sobyeol',
		spoiler: true,
		avatar: '/ch_little_star.png',
		name: 'Sobyul',
		korean: '소별왕',
		entity: 'god',
		godTier: 'I',
		gender: 'm',
		kingdom: 'tamla',
		epithet: 'Little Star',
		title: 'Lord of the Life Realm',
		realm: { en: 'Land of the Living', ko: '이승' },
		tagline: 'Class I of 삼계 — cheated for the living world after Father retired; still cannot govern it cleanly.',
		quote: 'I wanted the warm side. I got the thieves too.',
		nature:
			'Younger twin. Used to be 소인배 — petty about the flower cheat — and has matured somewhat; made up with Daebyul enough to still ask for help with suns and moons. Clever, hungry for 이승, bad at admitting why it stays messy. Inherits half of Heaven–Earth King’s retired charge after the flower swap; must ask Daebyul to fix suns, moons, and speaking beasts — but not human crime. Retinue: Ibiga (sky), Haemosu (sun), Samsin (life).',
		voice:
			'The younger twin: quick and petty, full of excuses and jokes that almost land as apologies, grown up enough now to ask for help. Korean: casual 반말, 하오체 when he begs his brother.',
		arc: 'From 「천지왕본풀이」: second twin, climbs the vine at fifteen, shoots down the extra moon. Their father has already closed the Iron Headband on Sumyung Jangja and asked for the sand to be confessed. Daebyul says the man is still a life. Sobyul takes the head anyway and gives the body to the wind, which makes the flies, the mosquitoes, the lice, the fleas, and the worms. Loses both riddles to his brother, then swaps the flowers while Daebyul sleeps and takes 이승. Class I: sovereign of the Land of the Living among the Three Realms. He cuts the living world into ten regions for ten peoples, and puts Samhan — the mountain peninsula — next to the flower plot that will one day be Tamla. He gives his father’s five-dragon chariot to Haemosu so the sun can keep the schedule. He drives the spirits down to the dead side and seats the most violent ones at the border, so they think twice about crawling back. He still cannot tell ghosts from men or quiet the talking trees, and has to beg his brother up to fix it. Murder and theft stay — the cheat inherited the warm side. Tamla tells this first, before kinder island tales, so Gyebek will stop waiting for the world to behave.',
		events: [
			{ label: 'Climbs the gourd vine at fifteen; shoots down the extra moon.' },
			{ label: 'Loses both riddles; swaps flowers while Daebyul sleeps; takes 이승.' },
			{ label: 'Cuts ten regions for ten peoples; seats Samhan by the flower plot; gives Haemosu the five-dragon chariot.' },
			{ label: 'Expels the spirits; puts the worst of them on the border with the living.' },
			{ label: 'Begs Daebyul to silence the beasts and part ghosts from the living.' },
			{ label: 'Keeps the “small law” — human vice included.' },
			{
				year: 661,
				label: 'Meets Kim Chunchu on the warm side; yields 이승 to the king who opened a door on purpose.'
			}
		],
		family: [
			{ id: 'heavenearthking', role: 'Father' },
			{ id: 'daebyeol', role: 'Brother' }
		],
		sobriquets: ['Sobyulwang', '소벨왕', 'Younger Star', '이승임금', 'Lord of the Living'],
		career: [
			{ title: 'Lord of the Life Realm', korean: '이승임금', org: 'four_divisions', note: '이승', to: 661 }
		],
		aliases: [
			'Little Star',
			'Sobyulwang',
			'Sobyul',
			'소별왕',
			'소벨왕',
			'Younger Star',
			'Lord of the Living',
			'이승임금'
		],
		stages: [
			{
				id: 'young',
				lookOnly: true,
				label: 'Before the wager',
				avatar: '/ch_little_star_young.png'
			},
			{
				id: 'king',
				lookOnly: true,
				title: 'Lord of the Life Realm',
				titleKo: '이승임금',
				label: 'After the wager',
				avatar: '/ch_little_star.png'
			},
			{
				id: 'old',
				lookOnly: true,
				label: 'At the Three Realms',
				avatar: '/ch_little_star_old.png'
			}
		]
	},
	{
		id: 'chongmyeong',
		avatar: '/ch_lady_wisdom.png',
		name: 'Lady of Wisdom',
		korean: '총명부인',
		gender: 'f',
		kingdom: 'tamla',
		title: 'Mother of Daebyul and Sobyul',
		tagline: 'Too poor to feed a god, too proud to say so — she borrowed the rice.',
		quote: 'Fifteen years.',
		nature:
			'A girl in the poorest house on the road when Heaven–Earth King comes down looking for the mother of his dream. Proud, plain-spoken, does not apologise for an empty jar. Raises the twins alone under two suns and two moons.',
		voice:
			'Short, dry, and proud; she answers what is asked and nothing more, and the hurt shows only in what she repeats back. Korean: plain 해요체 to the king, 반말 to her sons.',
		arc: '「천지왕본풀이」: called 총명아기 before the marriage, 총명부인 after. Borrows one measure of rice from Sumyung Jangja to feed the king, owes two, and finds sand in it. Keeps the two gourd seeds and the half comb fifteen years, then sends the twins up the vine.',
		events: [
			{ label: 'Borrows rice from Sumyung Jangja to feed Heaven–Earth King; it is half sand.' },
			{ label: 'Bears the twins; names them Debyul and Sobyul as the king told her.' },
			{ label: 'At fifteen, gives them the gourd seeds and the half comb.' }
		],
		family: [
			{ id: 'heavenearthking', role: 'Husband' },
			{ id: 'daebyeol', role: 'Son' },
			{ id: 'sobyeol', role: 'Son' }
		],
		aliases: ['Lady of Wisdom', 'the Lady of Wisdom', 'Lady Chongmyeong', 'Chongmyeong', '총명부인', '총명아기', '총멩부인']
	},
	{
		id: 'sumyeongjangja',
		avatar: '/ch_sumyung.png',
		name: 'Sumyung Jangja',
		korean: '수명장자',
		gender: 'm',
		kingdom: 'tamla',
		title: 'The scoundrel',
		tagline: 'The richest man under two suns — lends one measure, collects two, and mixes in sand.',
		quote: 'Break my head with the axe.',
		nature:
			'Rich the way a flood is wet. Nine storehouses, a measure that shrinks when he lends and grows when he collects, a horse that kicks beggars, a dog that bites the rest, and beasts he keeps for the day heaven comes. He grovels once, when he is alone. The beasts haul him out, and after that he would rather lose the skull than the boast.',
		voice:
			'Smug and counting: prices first, insults second. He grovels once, in 하오체, when the king is alone. With an army at his back he returns to lordly 반말, and the last order to his servant is 해라체: break my head.',
		arc: '「천지왕본풀이」: lends the Lady of Wisdom one measure of rice at double, with sand in it, and boasts that nobody under heaven can touch him. The storehouse floor opens. His beasts haul him out. Fifteen years later he meets heaven with men and beasts. Heaven–Earth King sets his own helmet on that head and tells the iron to close. Sumyung tells his servant to break the skull with an axe rather than confess the sand. Daebyul says he is still a life. Sobyul takes the head and gives the body to the wind. Flies, mosquitoes, lice, fleas, and the white worms come from what the wind is given.',
		events: [
			{ label: 'Lends the Lady of Wisdom a measure of rice at double interest, mixed with sand.' },
			{ label: 'Boasts that no one under heaven can punish him. His beasts haul him out of the storehouse floor.' },
			{ label: 'Refuses the helmet. Asks his servant for the axe. Sobyul takes the head. The wind makes vermin of the rest.' }
		],
		aliases: ['Sumyung Jangja', 'Sumyeongjangja', 'Sumyeong Jangja', '수명장자', 'the scoundrel']
	},
	{
		id: 'beongae',
		avatar: '/ch_lightning_general_armor.png',
		name: 'Uré',
		korean: '우레',
		entity: 'god',
		godTier: 'III',
		gender: 'm',
		kingdom: 'tamla',
		color: '#3E79E4',
		epithet: 'Emissary of Thunder',
		title: 'Elemental Warrior',
		realm: { en: 'Hanul · the Heaven–Earth King’s warriors', ko: '하늘 · 천지왕의 신장' },
		tagline: 'Married to the lightning. He always comes after her, and louder.',
		quote: 'The left side is mine.',
		nature:
			'Uré, Emissary of Thunder: one of the Elemental Warriors who stand at the Heaven–Earth King’s left hand in Hanul. Steel-blue lamellar, a blue helmet crowned with a trident, black beard, the boom gathered in both fists. Husband of Byurak the Lightning. She strikes first; he answers, the way thunder answers a flash, and then he takes the men on the left. With his wife and Bul he made Haemosu, the sun, and gave him his voice. (That the three warriors made the sun is the chronicle’s.) Fun fact: the rites call him 우레사자 (Uré Saja), the thunder envoy; 우레 is the old Korean word for thunder, the title after it is Chinese-made, and he goes by Uré alone.',
		stages: [
			{
				id: 'robe',
				lookOnly: true,
				label: 'Unarmored',
				avatar: '/ch_lightning_general.png'
			}
		],
		voice:
			'Short, to his wife more than to the field. Korean: 반말, the tone of a long marriage.',
		arc: '「천지왕본풀이」: the Jeju song has heaven send its thunder and lightning on Sumyung Jangja. The chronicle makes them a married pair. With his wife he breaks the hired men; he does not start until she has struck.',
		events: [
			{ label: 'With Byurak and Bul, makes Haemosu, the sun, of thunder, lightning and fire.' },
			{ label: 'With Byurak the Lightning, breaks the scoundrel’s men.' }
		],
		family: [
			{ id: 'byeorak', role: 'Wife' },
			{ id: 'haemosu', role: 'Creation' }
		],
		aliases: ['Uré', 'Ure', 'Uré Saja', 'Ure Saja', 'Thunder Envoy', 'the Thunder', '우레사자', '우레', 'Bungé', 'Bunge', 'Beongae', '번개장군']
	},
	{
		id: 'byeorak',
		avatar: '/ch_thunder_marshal.png',
		name: 'Byurak',
		korean: '벼락',
		entity: 'god',
		godTier: 'III',
		gender: 'f',
		kingdom: 'tamla',
		color: '#c4a04a',
		epithet: 'General of Lightning',
		title: 'Elemental Warrior',
		realm: { en: 'Hanul · the Heaven–Earth King’s warriors', ko: '하늘 · 천지왕의 신장' },
		tagline: 'Married to the thunder, and already on her side of the field when he arrives.',
		quote: 'You are late. Again.',
		nature:
			'Byurak, General of Lightning: one of the Elemental Warriors who stand at the Heaven–Earth King’s left hand in Hanul. Gold robe, black hair loose in the storm, a pale bolt held across the body. Wife of Uré the Thunder. Lightning comes before thunder, so she is on the right before he has finished saying so. With her husband and Bul she made Haemosu, the sun: the flash was hers. (That the three warriors made the sun is the chronicle’s.) Fun fact: the rites call her 벼락장군 (Byeorak Janggun), the lightning general; 벼락 is the Korean word, the title after it is Chinese-made, and she goes by Byurak alone.',
		voice:
			'Dry, fond, louder than her husband. Korean: 반말 to him, no patience for a late start.',
		arc: '「천지왕본풀이」: with her husband, breaks Sumyung Jangja’s hired men. She is in place first.',
		events: [
			{ label: 'With Uré and Bul, makes Haemosu, the sun, of lightning, thunder and fire.' },
			{ label: 'With Uré the Thunder, breaks the scoundrel’s men.' }
		],
		family: [
			{ id: 'beongae', role: 'Husband' },
			{ id: 'haemosu', role: 'Creation' }
		],
		aliases: [
			'Byurak',
			'Byurak the Lightning',
			'the Lightning',
			'Lightning General',
			'Thunder Marshal',
			'Thunder General',
			'Byeorak',
			'벼락장군'
		]
	},
	{
		id: 'hwadeok',
		avatar: '/ch_fire_warrior.png',
		name: 'Bul',
		korean: '불',
		entity: 'god',
		godTier: 'III',
		gender: 'm',
		kingdom: 'tamla',
		color: '#C30000',
		epithet: 'Lord of Fire',
		title: 'Elemental Warrior',
		realm: { en: 'Hanul · the Heaven–Earth King’s warriors', ko: '하늘 · 천지왕의 신장' },
		tagline: 'Told to burn a gate. The gate was touching the roof, and the roof was touching a field.',
		quote: 'They were all touching.',
		nature:
			'Bul, Lord of Fire. Red robe, black gat, prayer beads, white eyes with no light in them, fire that does not stop where it is told. He is given one gate. He takes the storehouses and a field that was not in the order. The rank is taken back in the same breath. The next rank is not said. Before all that, with Uré and Byurak, he made Haemosu, the sun: the heat in that boy is his. (That the three warriors made the sun is the chronicle’s.) Fun fact: the rites call him 화덕진군 (火德眞君, Hwadeok Jingun), the True Lord of the Virtue of Fire, a Chinese-made title. He does not go by it.',
		voice:
			'Pleased with a fire, and not sorry. Korean: short 반말, already moving while he answers.',
		arc: '「천지왕본풀이」: ordered to burn Sumyung Jangja’s gate. Burns the gate, the roofs, and a field beside them. Heaven–Earth King takes the rank and does not name another. He leaves the line. The rank he is given afterward is not spoken in this tale.',
		events: [
			{ label: 'With Uré and Byurak, makes Haemosu, the sun, of fire, thunder and lightning.' },
			{ label: 'Burns past the gate he was given.' },
			{ label: 'The rank is taken. The next one is not said.' }
		],
		family: [{ id: 'haemosu', role: 'Creation' }],
		aliases: [
			'Hwaduk',
			'Flame Warrior',
			'Fire Commander',
			'Hwadeok',
			'Hwadeok Jingun',
			'화덕진군',
			'the fire'
		]
	},
	{
		id: 'pungbaek',
		avatar: '/ch_wind_sage.png',
		name: 'Baram',
		korean: '바람',
		entity: 'god',
		godTier: 'III',
		gender: 'm',
		kingdom: 'joseon',
		color: '#9fb8b0',
		epithet: 'Earl of Wind',
		title: 'Elemental Sage',
		realm: { en: 'Hanul · Hwanung’s sages', ko: '하늘 · 환웅의 현자' },
		tagline: 'The first of Hwanung’s three sages. He goes down ahead, so the mountain knows who is coming.',
		quote: 'Hold your hats.',
		nature:
			'Baram, Earl of Wind: one of the three Elemental Sages whom Hwanung made, and who stand at his side in Hanul. A lean old man in sky-grey with a long white scarf that never settles, and a conch trumpet (나각) on a cord, the horn a Korean army still blows to move its ranks. He is the one who arrives first and is heard before he is seen. (Record: the Samguk Yusa names the Earl of the Wind among those who came down with Hwanung. His face, his dress and his manner are the chronicle’s.) Fun fact: the old books call him 풍백 (風伯, Pungbaek), the Earl of the Wind; Samguk Yusa names him so. That name is Chinese-made, and he does not go by it.',
		voice: 'Brisk, a little loud, always already leaving. Korean: cheerful 반말, half the sentence lost to the wind.',
		arc: 'Samguk Yusa 1, the founding of Gojoseon: Hwanung comes down under the sacred sandalwood on Mount Taebek with three thousand followers, and with the Earl of the Wind, the Master of Rain and the Master of Clouds takes charge of grain, life, sickness, punishment, and good and evil: three hundred and sixty human matters. The chronicle makes the three Hwanung’s own work: he made them in Hanul, his Elemental Sages, and they stand at his right hand before Hannim. Of wind, rain and cloud the three of them made Ibiga, the sky, their son in all but birth. (That Hwanung made them, and that they made Ibiga, are the chronicle’s.)',
		events: [
			{ label: 'Made by Hwanung in Hanul, the first of his three sages.' },
			{ label: 'With Bí and Gurum, makes Ibiga, the sky, of wind, rain and cloud.' },
			{ label: 'Comes down with Hwanung to Mount Taebek. (Samguk Yusa)' }
		],
		family: [
			{ id: 'hwanung', role: 'Maker' },
			{ id: 'ibiga', role: 'Creation' }
		],
		aliases: ['Pungbek', 'Pungbaek', 'Pung-baek', 'Earl of the Wind', 'Lord of the Wind', '풍백', '風伯']
	},
	{
		id: 'usa',
		avatar: '/ch_rain_sage.png',
		name: 'Bí',
		korean: '비',
		entity: 'god',
		godTier: 'III',
		gender: 'm',
		kingdom: 'joseon',
		color: '#3f7f9a',
		epithet: 'Sage of Rain',
		title: 'Elemental Sage',
		realm: { en: 'Hanul · Hwanung’s sages', ko: '하늘 · 환웅의 현자' },
		tagline: 'The second of Hwanung’s three sages. He decides which fields drink.',
		quote: 'Not yet. Then all at once.',
		nature:
			'Bí, Sage of Rain: one of the three Elemental Sages whom Hwanung made, and who stand at his side in Hanul. A man in rain-dark blue-green, hair loose and always wet at the ends, with a gourd dipper (표주박) at his hip that never empties. The grain matters were Hwanung’s first charge, and rain is the half of grain that no farmer can make. (Record: the Samguk Yusa names the Master of Rain among those who came down with Hwanung. His look is the chronicle’s.) Fun fact: the old books call him 우사 (雨師, Usa), the Master of Rain; Samguk Yusa names him so. That name is Chinese-made, and he does not go by it.',
		voice: 'Patient, then sudden. Korean: soft 해요체 that turns into plain 반말 when he has decided.',
		arc: 'Samguk Yusa 1: comes down with Hwanung to Mount Taebek, one of the three by whom he keeps the three hundred and sixty human matters. In the chronicle he keeps the grain-rains of the Samhan, and the farmers who pray for rain are, without knowing his name, praying to him. Hwanung made him, with the wind and the clouds; and of the three of them came Ibiga, the sky. (That Hwanung made him, and Ibiga’s making, are the chronicle’s.)',
		events: [
			{ label: 'Made by Hwanung in Hanul, the second of his three sages.' },
			{ label: 'With Baram and Gurum, makes Ibiga, the sky, of wind, rain and cloud.' },
			{ label: 'Comes down with Hwanung to Mount Taebek. (Samguk Yusa)' }
		],
		family: [
			{ id: 'hwanung', role: 'Maker' },
			{ id: 'ibiga', role: 'Creation' }
		],
		aliases: ['Usa', 'U-sa', 'Master of Rain', 'Rain Master', '우사', '雨師']
	},
	{
		id: 'unsa',
		avatar: '/ch_cloud_sage.png',
		name: 'Gurum',
		korean: '구름',
		entity: 'god',
		godTier: 'III',
		gender: 'm',
		kingdom: 'joseon',
		color: '#d6d9e0',
		epithet: 'Sage of Clouds',
		title: 'Elemental Sage',
		realm: { en: 'Hanul · Hwanung’s sages', ko: '하늘 · 환웅의 현자' },
		tagline: 'The third of Hwanung’s three sages. He carries the others.',
		quote: 'Sit. We are already moving.',
		nature:
			'Gurum, Sage of Clouds: one of the three Elemental Sages whom Hwanung made, and who stand at his side in Hanul. A broad, slow old man in white with a cloud-grey cape and a long white beard, a staff of white wood. Hanul itself is cloud, so in a sense he is the floor the gods stand on; he never says so. (Record: the Samguk Yusa names the Master of Clouds among those who came down with Hwanung. His look and his temper are the chronicle’s.) Fun fact: the old books call him 운사 (雲師, Unsa), the Master of Clouds; Samguk Yusa names him so. That name is Chinese-made, and he does not go by it.',
		voice: 'Slow, warm, unhurried. Korean: grandfatherly 하게체.',
		arc: 'Samguk Yusa 1: comes down with Hwanung to Mount Taebek, the cloud the descent rides on. In the chronicle the clouds of Hanul are his, and the arc of light from Hanul to Taebek is the road he keeps open for any god who goes down to the earth. Hwanung made him, the third of his sages; and the sky those three made, Ibiga, was first of all a cloud. (That Hwanung made him, and Ibiga’s making, are the chronicle’s.)',
		events: [
			{ label: 'Made by Hwanung in Hanul, the third of his three sages.' },
			{ label: 'With Baram and Bí, makes Ibiga, the sky, of wind, rain and cloud.' },
			{ label: 'Comes down with Hwanung to Mount Taebek. (Samguk Yusa)' }
		],
		family: [
			{ id: 'hwanung', role: 'Maker' },
			{ id: 'ibiga', role: 'Creation' }
		],
		aliases: ['Unsa', 'Un-sa', 'Master of Clouds', 'Cloud Master', '운사', '雲師']
	},
	{
		id: 'yumla',
		avatar: '/ch_yumla.png',
		name: 'Yumla',
		korean: '염라대왕',
		hanja: '閻羅大王',
		entity: 'god',
		godTier: 'II',
		gender: 'm',
		kingdom: 'underworld',
		title: 'Judge',
		realm: { en: 'Judgment · Siwang Court', ko: '시왕국 · 심판' },
		tagline: 'Class II — judge within 저승, not its king. Daebyul keeps the dark; Yumla keeps the minutes.',
		quote: "The living argue. We keep the sentence.",
		nature:
			'Death-god introversion under purple robes. Was the first man to die and stay dead — the only soul who did not crawl back to the warm side when the border was still open. Daebyul found him in the empty wasteland, cut his hair, dressed him, and named him Yumla. Presides over the Ten Kings’ court (시왕국) under Daebyul’s sovereignty — authoritative father figure on the bench, shy off it. With Bari and Gusamsin he is the dead trio: judge, road, and the children. They are what Haemosu, Ibiga and Samsin would be if nobody in the room were allowed to laugh. Big crush on Samsin he almost never names; when she poses for the room he goes scarlet and cannot keep a sentence. Once called Yama; elites still say Your Honour / His Honour of judgment. Grandmothers who have never seen a court still say his name when a death will not close. Heaven once sent Kangrim to arrest him; Kangrim stayed and serves the court’s fetch-work.',
		voice:
			'On the bench: measured and formal, with dry humour under the gavel. Around Samsin: stammering and awkward. As the first man, short and plain. Korean: stern 하라체 at judgment (걷거라), shy 반말 at the Annual Meeting.',
		arc: 'The first man to die and stay. Daebyul finds him alone in the barren dead side, gives him new clothes and a haircut, and seats him as Yumla. Together they split the underworld into ten hells and raise ten worthy souls as the Ten Kings. Yumla judges inside Daebyul’s Land of the Dead — Paradise above, Hell below, Siwang in between. Class II: a broad office of judgment within 저승, not Class I sovereignty. When the living strongman comes, Yumla already knows the arms. A red cord binds him. He slips away as a blue bird and a fly catches his foot, and only then does he keep the hour. Kangrim and Haewonmek address the office with court courtesy; the crow that scrambled the ledger is the closest the court comes to a foreign incident. At the Snake River his two best clerks fail to take Yeon Gesomun — so at the end he goes himself: a king for a king.',
		events: [
			{ label: 'Dies and stays. The only soul who does not crawl back while the border is still open.' },
			{ label: 'Daebyul names him Yumla; they raise the Ten Kings over ten hells.' },
			{ label: 'Heaven sends Kangrim to arrest him; Kangrim stays as escort of judgment.' },
			{ label: 'Judges under Daebyul while Samhan burns above.' },
			{ year: 665, label: 'Comes himself for Yeon Gesomun after Kangrim and Haewonmek fail at Salsu.' }
		],
		stages: [
			{
				id: 'first',
				lookOnly: true,
				name: 'First Man',
				korean: '첫사람',
				title: 'The first to stay dead',
				titleKo: '먼저 죽은 자',
				label: 'As the first man',
				avatar: '/ch_first_man.png'
			},
			{
				id: 'judge',
				lookOnly: true,
				title: 'Judge of the Underworld',
				titleKo: '염라대왕',
				label: 'As Yumla',
				avatar: '/ch_yumla.png'
			}
		],
		sobriquets: ['Judge of the Underworld', '염라', 'King Yama', 'First Man', '첫사람'],
		career: [
			{ title: 'Judge of the Underworld', korean: '염라대왕', hanja: '閻羅大王', org: 'four_divisions' }
		],
		aliases: [
			'Yumla',
			'King Yumla',
			'염라대왕',
			'염라',
			'King Yama',
			'Yama',
			'Judge of the Underworld',
			'Judge Yumla',
			'First Man',
			'첫사람'
		]
	},
	{
		id: 'bari',
		avatar: '/ch_bari.png',
		name: 'Bari',
		korean: '바리공주',
		hanja: '巫',
		entity: 'god',
		godTier: 'II',
		gender: 'f',
		kingdom: 'underworld',
		epithet: 'Mother of Shamans',
		title: 'Guide',
		realm: { en: 'Shaman road · underworld', ko: '무조 · 저승길' },
		tagline: 'Class II — the road under Daebyul. Every shaman after her walks something she walked first.',
		quote: 'I was thrown out. I walked back with the medicine.',
		nature:
			'Abandoned seventh daughter who became the underworld’s guide, and the origin mother of the shamans. Class II under Daebyul with Yumla (judge) and Gusamsin (the children who never reach fifteen). The three of them are the dead side’s answer to Haemosu, Ibiga and Samsin: the same offices, and none of the noise. She does not hike a skirt and she does not join a rail. Wide black hat, two orange feathers, a knife at the belt, cream skirt. The road is hers. Soft where Kangrim is hard. Every mudang hut on the peninsula hangs her knife, whether or not the king believes in huts.',
		voice:
			'Quiet and exact. She does not hurry the living, and she does not bargain for the dead. Korean: plain 반말 that still sounds like a rite. She would rather point than explain.',
		arc: '「바리공주」: thrown out as a seventh daughter, she walks the western road for the medicinal water and the life-flowers, pays Mujangsung’s price in the midland songs, and returns as the psychopomp who guides. That return is the first shaman rite. Every mudang after her is her daughter in the trade. Class II Guide in 저승 — not Kangrim’s fetch, not Yumla’s bench. At the yearly pavilion she stands with Yumla and Gusamsin and looks at the water.',
		events: [
			{ label: 'Abandoned as the seventh daughter; walks west for the medicinal water.' },
			{ label: 'Returns as the guide of the dead under Daebyul.' }
		],
		object:
			'Shaman’s knife and Bari musindo — every mudang hut hangs a blade for the road-cutting rites, and northern halls paint her as the quiet ancestress even when the epic makes her twenty-eight spans tall.',
		sobriquets: ['바리공주', 'Princess Bari', 'Guide'],
		aliases: ['Bari', '바리', '바리공주', 'Princess Bari', 'Pari', 'Pari Gongju']
	},
	{
		id: 'kangrim',
		avatar: '/ch_kangrim.png',
		name: 'Kangrim',
		korean: '강림',
		entity: 'god',
		stages: [
			{
				id: 'mortal',
				lookOnly: true,
				label: 'As a living man',
				title: "Magistrate's man",
				titleKo: '원님의 부하',
				avatar: '/ch_kangrim_mortal.png'
			}
		],
		godTier: 'III',
		gender: 'm',
		kingdom: 'underworld',
		title: 'Reaper',
		realm: { en: 'Reaper roads', ko: '저승길' },
		tagline: '“One question, then we walk.”',
		ideology: 'Cynical underworld realist',
		ideologyNote: 'Death’s clerk — no party line but the invoice.',
		quote: 'One question, then we walk.',
		firstLine: {
			en: 'Lady Gotaso. One question, then we walk. When you chose forever — did you choose the man, or the vow?',
			ko: '고타소 부인. 질문 하나, 그리고 걷읍시다. 영원을 고를 때 — 사람을 골랐소, 맹세를 골랐소?'
		},
		lastLine: {
			en: 'Clean answer. His Majesty’s kingdom has room for men who told the truth late.',
			ko: '깨끗한 답이오. 폐하의 나라에는 늦게 진실을 말한 자의 자리도 있소.'
		},
		nature:
			'Most emotional and personable of the death gods — still introverted-dark office, but dry curiosity and brotherly warmth on the road. Fetches the dead for Yumla’s judgment under Daebyul’s 저승 — red notebook of names (적패지), the name said three times, then the short cut that parts soul from body, one Question, loyalty without sermons. Works with Haewonmek; they bicker like brothers who share a crow. Ordinary mouths know only 저승사자. Royals, high bone, and death’s clerks know 강림.',
		voice:
			'Dry, courteous, curious, brotherly on the road. One precise question per soul (“One question, then we walk.”), and then he waits; he never bargains or sermonises. Ledgers and minutes are his metaphors, and he is the one speaker licensed to turn a polished phrase, about once a scene. Korean: polite 하오체 and 합쇼체 to the dying, easy 반말 with old acquaintances.',
		arc: 'From 「차사본풀이」, Hyun Yong-jun’s line: a living strongman, not a volunteer from heaven. Magistrate Kimchi cannot try the Gwayang murder — three brothers killed, reborn, dead in one bow — and sends Kangrim to bring Yumla up. Gate-god and kitchen-god put him on the road with one warning: the farther from ancestral dirt, the thinner and madder a living soul gets. He leaves the Three Hans still whole, then fights and befriends his way west through Huaxia, the Bukjeok steppe, around Tobun’s Land of Air and Chunchuk’s Land of Earth, through Pasa’s Land of Fire and Bulim’s Land of Water — never Yamato, never the southern seas. Then the twelve passes, and the gates spend the promise, the dogs, and the hearing. White, Yellow and Red rivers, and each one keeps a piece. The three-way path. On the road he is warned three times about a name, Mujangsung, and nobody will give him a face. At the gate of the western heavens he meets the man: the fire commander whose rank was taken and never replaced, now the armed monk who keeps that gate. The village calls Kangrim the strongest of men. The gate is his equal. They fight for days, beat each other into stalemates, and more than once lie bruised and unconscious in the same dust. Kangrim does not win clean. He crawls to the spring, drinks, puts his hands in the water so they forget the glaive, and goes under the weapon the monk himself laid across the posts. The monk cannot lift it without opening the gate. Past that gate he is already half gone: three thousand li of the Ocean of Life with the bruises still open, then the seventy-eight diverging roads. By the last pond he is almost dead. He jumps and comes down in the western flower field wrecked. On the way out of the rows he walks the rim of Haenggimot, the bottomless lake on the line between the western heavens and the dead, and stands up at Yunchu Gate. The Samdo shows him three crossings — the Bridge, the Crossing, the Depths — and he takes the arch still breathing. Taripa will not tear a coat that still has a man in it. Hyuniong reads the weighing tree and lets it wait. Hallakgungi, who crawled west out of a worse house, revives him with flowers before the three for the job: one for a belt, one so the judge cannot say the name today, one he must not spend. The rite after that is a different cord, the one at the nape — the name three times, the cut only as far as the cord, the flower taking what was cut. The sleeve-cord caught a king. This one is every life.  Haewonmek already knows the arms and takes the belt to see them. The flower in the sash turns the throw. Yumla has heard the gate, and a fall does not fetch him. The red cord Kangrim’s wife knotted into the sleeve binds the judge. When the judge leaves as a blue bird, a fly lands on its foot. Only then does he keep the hour.  Kimchi will not lend the man, so they split him: the unspent flower holds the half the magistrate can see, and Yumla takes the soul. That is the death. The red warrant said die at eighty, in order. On the way down Samjogo takes the red book and tears it. A snake eats the scraps. The hours swap — parents after children. Dongbangsak, three thousand years old, stops to mock a man washing charcoal white, and is taken. Only then is Kangrim seated as chasa. Class III: the fetch under Yumla’s sentence. Across Samhan he collects with Haewonmek. The rite on ordinary roads stays the chronicle’s: open the 적패지, say the name three times, cut the soul cord, one Question. The cut cord shrivels into that soul’s Life Flower, petals dead and colorless. The island tells him last, because the fair hour is already lost.',
		blade: 'Black iron death blade — ring pommel cold as red-book ink; drawn only as far as a cord needs.',
		swordImage: '/sword_crysanthemum.png',
		object:
			'Crimson Warrant (적패지) — a tablet of dark wood at his belt, where the name of the next soul he must fetch rises by itself in red ink that will not keep still, and drains away once the soul is fetched. He reads it three times before the soul leaves. (The kut songs make the warrant red cloth or paper; the wooden tablet and the moving ink are the chronicle’s.) The black gat is any chasa’s; the warrant is his. Death-gut halls paint him holding it; the living never see it unless a mudang hangs the chasa.',
		events: [
			{ label: 'Sent by Magistrate Kimchi to bring Yumla up. Fights Mujangsung for days at the western gate, crawls past him, and is revived in the flower field. Outwits Haewonmek with the belt-flower, binds Yumla with his wife’s red cord, and catches the bird as a fly. Soul taken; the nape-cord becomes the rite; seated as chasa after Samjogo tears the warrant.' },
			{ year: 642, label: 'Collects Gotaso at Daeya — she knows only 저승사자; Haewonmek takes Pumsuk. Then Jukjuk at the inner gate.' },
			{ year: 647, label: 'Two names in one night: Bidam and Sunduk — both know him as Kangrim.' },
			{ label: 'Samjogo tears the red book — which is why nobody knows their hour.' },
			{ year: 660, label: 'At Yellow Mountain with Haewonmek; Gyebek names them both from 「차사본풀이」.' },
			{ year: 661, label: 'Chunchu declines both escorts and walks the underworld road himself.' },
			{ year: 662, label: 'With Haewonmek, fails to take Yeon Gesomun at the Snake River.' }
		],
		sobriquets: [
			'저승사자',
			'the underworld messenger',
			'Underworld Messenger',
			'the reaper'
		],
		career: [
			{ title: 'Fetch', korean: '차사', hanja: '差使', org: 'four_divisions', note: 'escort of judgment' }
		],
		aliases: [
			'Kangrim',
			'Gangnim',
			'강림',
			'저승사자',
			'the underworld messenger',
			'Underworld Messenger'
		]
	},
	{
		id: 'haewonmek',
		avatar: '/ch_haewonmek.png',
		name: 'Haewonmek',
		korean: '해원맥',
		entity: 'god',
		stages: [
			{
				id: 'sun',
				lookOnly: true,
				label: 'Extra sun',
				title: 'The noon that fell',
				titleKo: '떨어진 해',
				avatar: '/ch_haewonmek_sun.png'
			},
			{
				id: 'reaper',
				lookOnly: true,
				label: 'On the night-road',
				title: 'Reaper',
				titleKo: '차사',
				avatar: '/ch_haewonmek.png'
			}
		],
		godTier: 'III',
		gender: 'm',
		kingdom: 'underworld',
		title: 'Reaper',
		realm: { en: 'Reaper roads', ko: '저승길' },
		tagline: 'The other 해 — younger, night-road, none of the chariot’s heat.',
		ideology: 'Playful underworld realist',
		ideologyNote: 'Death’s other clerk — jokes until the door, then silence.',
		quote: 'Kangrim asks the Question. I ask for last words. Neither of us bargains.',
		firstLine: {
			en: 'The red book is open. Any last words?',
			ko: '붉은 명부가 열렸다. 유언은?'
		},
		lastLine: {
			en: 'Any last words?',
			ko: '유언은?'
		},
		nature:
			'Dead silent. Kangrim’s partner on the fetch-roads — introverted, dark, minimal speech, a younger 해 who was shot out of the noon and took the night-road while the other 해 still drives the day. The rite first: 적패지, the name three times, the cord. His ask after is simpler than Kangrim’s Question: Any last words? / 남길 말 있나? Common folk still say only 저승사자 — one office, two names elites know. When he must speak it is sharp, final, and a little grumpy; he does not soft-pad the hour.',
		voice:
			'Minimal and grave: fragments, warnings and rules (“The night is not your domain…!”), and silence when there is nothing to add. Korean: stern 반말 (“유언은?”).',
		arc: 'Origin in 「천지왕본풀이」’s extra sun: Daebyul’s melted-iron arrow drops him at noon; on the road to 저승 Daebyul finds him still burning, shorter-haired than Haemosu, gold in the chest, and offers the job of walking the living to the dead. Named Haewonmek there. The fetch already on the road when Kangrim arrives in 「차사본풀이」 variants — Hyun Yong-jun’s collected text does not center him; the chronicle keeps the name because the road already had a walker. He already knows the arms, takes the belt to see them, and throws himself when the sash will not slip. He points from the ground rather than retiring.  Class III with Kangrim: the fetch itself, not the judge’s chair. Same 해 as the sun’s chariot; he walked the dark instead, and the sun still outranks him — once, at Jumong’s river, Haemosu sends him off and promises the boy later. At Daeya he takes Pumsuk (last words) while Kangrim takes Gotaso (the Question). At Yellow Mountain Gyebek names them both. With Kangrim he fails Gesomun at Salsu; Chunchu declines them both. Romanized Haewonmek throughout the chronicle (id stable: haewonmek).',
		blade: 'Black iron death blade — ring pommel cold as last words; drawn only as far as a cord needs.',
		swordImage: '/sword_crysanthemum.png',
		events: [
			{ label: 'Shot down as the extra sun; Daebyul names him Haewonmek and sets him on the night-road.' },
			{ year: -37, label: 'Comes for Jumong at the river; Haemosu sends him off.' },
			{ label: 'Walks the reaper roads with Kangrim after Samjogo tears the shared ledger.' },
			{ year: 642, label: 'Collects Pumsuk at Daeya — asks only for last words.' },
			{ year: 655, label: 'Collects Queen Satek with the same simple ask.' },
			{ year: 647, label: 'Collects Yumjong while Kangrim takes Bidam and Sunduk.' },
			{ year: 660, label: 'At Yellow Mountain with Kangrim; Gyebek names them from the Tamla myth.' },
			{ year: 661, label: 'Chunchu declines both; they follow at a polite distance for the paperwork.' },
			{ year: 662, label: 'Fails with Kangrim to take Yeon Gesomun at the Snake River.' }
		],
		sobriquets: ['저승사자', 'the second reaper', 'Second Reaper'],
		career: [
			{ title: 'Fetch', korean: '차사', hanja: '差使', org: 'four_divisions', note: 'second escort of judgment' }
		],
		aliases: [
			'Haewonmek',
			'해원맥',
			'Haewon-maek',
			'저승사자',
			'the second reaper',
			'Second Reaper'
		],
		family: [{ id: 'haemosu', role: 'Brother' }]
	},
	{
		id: 'taripa',
		avatar: '/ch_taripa.png',
		name: 'Taripa',
		korean: '탈의파',
		hanja: '奪衣婆',
		entity: 'god',
		godTier: 'III',
		gender: 'f',
		kingdom: 'underworld',
		epithet: 'The Clothes-Tearing Grandmother',
		title: 'Clothes-Tearing Grandmother',
		realm: { en: 'The weighing tree · before the bench', ko: '의령수 · 심판 전' },
		tagline: 'Tears the clothes off the newly dead. Her husband weighs what is left.',
		quote: 'Off. The life is not in the silk.',
		nature:
			'탈의파. Grandmother on the near bank of the Samdo, at the weighing tree, before the crossing and before Yumla’s bench. She tears the clothes off the dead so the life can be weighed without the costume. Practical, introverted, not cruel about it. She and Hyuniong are a pair. A living coat she leaves alone. Kangrim walked past her still breathing, and she told the tree to wait.',
		voice:
			'Short, domestic, already working. Korean: elder 반말, the way a grandmother tells you to take your coat off.',
		arc: 'She meets the dead Kangrim has walked in. The silk comes off. Hyuniong hangs it. Yumla does not see a robe. He sees the weight.',
		events: [{ label: 'Tears the clothes at the gate, before the judge.' }],
		family: [{ id: 'hyuniong', role: 'Husband' }],
		aliases: ['Taripa', '탈의파', '奪衣婆', 'Clothes-Tearing Grandmother', 'the clothes grandmother']
	},
	{
		id: 'hyuniong',
		avatar: '/ch_hyuniong.png',
		name: 'Hyuniong',
		korean: '현의옹',
		hanja: '懸衣翁',
		entity: 'god',
		godTier: 'III',
		gender: 'm',
		kingdom: 'underworld',
		epithet: 'The Clothes-Weighing Grandfather',
		title: 'Clothes-Weighing Grandfather',
		realm: { en: 'The weighing tree · before the bench', ko: '의령수 · 심판 전' },
		tagline: 'Hangs the torn clothes on a tree and weighs the life by the cloth.',
		quote: 'The tree knows. I only read it.',
		nature:
			'현의옹. Grandfather at the weighing tree beside Taripa. He hangs what she has torn and reads the life off the branch. Quiet, exact, introverted. He does not sentence. He hands the weight to Yumla. A heavy coat is not a heavy life. He told Kangrim that the first time the man came through still wearing his own.',
		voice:
			'Few words, and those about weight. Korean: elder 반말, slower than his wife.',
		arc: 'He keeps the tree beside Taripa’s hands. A heavy coat is not a heavy life. He told Kangrim so on the near bank, before the river, while the man was still breathing, and the branch had nothing of his to hold yet.',
		events: [{ label: 'Weighs the clothes on the tree, before the judge.' }],
		family: [{ id: 'taripa', role: 'Wife' }],
		aliases: ['Hyuniong', '현의옹', '懸衣翁', 'Clothes-Weighing Grandfather', 'the clothes grandfather']
	},
	{
		id: 'mujangsung',
		avatar: '/ch_mujangsung.png',
		stills: ['/pantheon-mujang-gate.jpg', '/pl_mujangsung.jpg'],
		name: 'Mujangsung',
		korean: '무장승',
		hanja: '武裝僧',
		entity: 'god',
		godTier: 'III',
		gender: 'm',
		kingdom: 'other',
		color: '#9bb4d0',
		title: 'Gate Guardian',
		realm: { en: 'Western Heavens · Gate', ko: '서천 · 문' },
		tagline: 'Armed monk at the gate of the western heavens. Drink, then walk.',
		quote: 'Drink. Then walk.',
		nature:
			'Gate guardian of the western heavens, and keeper of the medicinal spring on that threshold. Black headband and a long black ribbon, eyes solid white, black robe, white sash, a tiger tattooed down the bare arm, prayer beads on that wrist, a glaive with a blue tassel. He has been waiting longer than any harvest calendar. He does not explain the water. The gate is his body and his glaive. Three words, and then the fight.',
		voice:
			'Short orders. He does not bargain and he does not bless. Korean: 하라체 (마셔라, 걸어라).',
		arc: 'He was Bul, fire commander, until he burned a field he was not given. The rank was taken. The next rank was never said aloud. What remained was this gate. A living soul that takes the middle fork meets him at the gate of the western heavens, where the spring is. In the midland Bari songs he asks three years of water, three of wood, three of fire — then marriage, then sons — before he yields the medicinal water and the life-flowers. East Coast singers call the same keeper Dongsuja. With Kangrim the price is not years. They are the two strongest on the road. They fight for days, drop into the same bruised sleep, and wake to do it again. Kangrim crawls to the spring, takes the order literally — drink, then walk — and goes under the glaive the monk laid across the posts. The monk cannot lift it without opening the gate he is. Past him, across three thousand li of the Ocean of Life, the flower field begins.',
		events: [
			{ label: 'Keeps the gate of the western heavens, and the spring on that threshold.' },
			{ label: 'Fights Kangrim for days. Loses the gate when Kangrim drinks, then crawls under the glaive.' }
		],
		sobriquets: ['무장승', 'the armed monk', 'Dongsuja', '동수자'],
		aliases: [
			'Mujangsung',
			'무장승',
			'武裝僧',
			'the armed monk',
			'Dongsuja',
			'동수자'
		]
	},
	{
		id: 'sara',
		avatar: '/ch_gardener.png',
		spoiler: true,
		stages: [
			{ id: 'young', lookOnly: true, label: 'Always young', avatar: '/ch_gardener.png' },
			{
				id: 'field',
				lookOnly: true,
				name: 'The Gardener',
				korean: '정원사',
				label: 'Before his name',
				avatar: '/ch_gardener.png'
			}
		],
		name: 'Hallakgungi',
		korean: '할락궁이',
		entity: 'god',
		godTier: 'I',
		gender: 'm',
		kingdom: 'other',
		title: 'The Gardener',
		realm: { en: 'Western Flower Field', ko: '서천꽃밭' },
		tagline: 'Class I of 삼계 — active flower-warden after Father Sara retired.',
		quote: 'Father kept the rows. I keep the gate.',
		nature:
			'Active flower-warden (꽃감관) of 서천꽃밭 — 할락궁이 / Hallakgungi. Son of Sara, who retired and left him the rows. Whimsical, always young — Peter Pan among office-gods — and lowkey the most powerful: resurrection and extinction flowers in the same rows. Children who die before fifteen water those rows until they go on to the underworld. Hands Jachungbi the resurrection blooms; later lends doom-flowers when heaven’s rebels need ending. Courteous, exact, unhurried. Older mouths still say “the gardener”; the island’s proper name is Hallakgungi. Stable id: `sara`. Alone among the Three Realms principals — no retinue on the chart.',
		voice:
			'Whimsical and cheeky, always young: garden metaphors, flower rules stated as cheerful threats, jokes at the other gods’ expense, never frantic. Korean: easy 반말.',
		arc: 'Third Realm’s master after his father’s retirement: travel west from 이승 far enough — past any Atlantic the poets invent — and you reach his field between living and dead. Bone-flesh-blood-breath-soul flowers grow beside the extinction bloom. Jachungbi’s chain runs through his gate. Class I with Daebyul and Sobyul under Hannim’s heaven — one court each of 삼계.',
		events: [
			{ label: 'Raised as a servant in the magistrate’s house; flees west over the twelve passes and the three waters.' },
			{ label: 'Ends the magistrate’s line; revives Wonganghami.' },
			{ label: 'Father Sara retires; Hallakgungi takes the Western Flower Field.' },
			{ label: 'Gives Jachungbi the resurrection flowers for Mun Doryung.' },
			{ label: 'Lends the extinction flower against heaven’s rebel host.' },
			{
				year: 642,
				label: 'Offers Kim Gotaso the basket at the flower-field gate; yields 서천꽃밭 when she takes it.'
			}
		],
		family: [
			{ id: 'saradoryeong', role: 'Father' },
			{ id: 'wongang', role: 'Mother' }
		],
		sobriquets: ['할락궁이', 'Flower Warden', 'The Gardener', '꽃지기', '꽃감관'],
		career: [
			{ title: 'The Gardener', korean: '꽃감관', org: 'four_divisions', note: '서천꽃밭', to: 642 }
		],
		aliases: [
			'Hallakgungi',
			'할락궁이',
			'The Gardener',
			'Gardener',
			'Gardener of the Western Flower Fields',
			'꽃감관'
		]
	},
	{
		id: 'saradoryeong',
		avatar: '/ch_sara.png',
		name: 'Sara',
		korean: '사라',
		entity: 'god',
		godTier: 'I',
		retired: true,
		gender: 'm',
		kingdom: 'other',
		title: 'Retired Class I — former master of the Western Flower Field',
		realm: { en: 'Western Flower Field', ko: '서천꽃밭' },
		tagline: 'Class I · retired — left the flower rows to his son Hallakgungi.',
		quote: 'I counted every bloom. Counting is a younger man’s work now.',
		voice:
			'Exact, unhurried, a little guilty. He answers heaven in fragments and his wife in unfinished promises. Korean: island 반말 with her and the boy (이디, 느, 기다리라); never the son’s cheeky joke-register.',
		nature:
			'Prior flower-warden of 서천꽃밭 — 사라 / Sara. Island mouths also say 사라도령, 사라장자, 사라수대왕. Retired Class I; the active gate and the Jachungbi chain belong to his son Hallakgungi. Exact, unhurried, finished with the ledger. He is the father, not an older look of the boy.',
		arc: 'Prince of rich Gimjin, up the hill. He married Wongang, princess of poor Imjin, in the ditch between them, and the two villages became one kingdom. Then the dreams started, and the Heaven–Earth King called him, in person and already annoyed, to keep the western flower field. He goes. Once Class I among the Three Realms under Hannim. He retires the way Heaven–Earth King retires — chair emptied on purpose — and Hallakgungi keeps resurrection and ruin in the same western rows.',
		events: [
			{ label: 'Prince of Gimjin. Marries Wongang of Imjin. The two villages become one kingdom.' },
			{ label: 'Keeps 서천꽃밭 as Class I among the Three Realms.' },
			{ label: 'Retires; leaves the field to Hallakgungi.' }
		],
		family: [
			{ id: 'sara', role: 'Son' },
			{ id: 'wongang', role: 'Wife' }
		],
		sobriquets: ['사라장자', '사라수대왕', 'Sara Doryung', 'Retired Gardener'],
		aliases: [
			'Saradoryung',
			'Sara Doryung',
			'사라도령',
			'사라장자',
			'사라수대왕',
			'Lord Sara',
			'Sara'
		]
	},
	{
		id: 'wongang',
		avatar: '/ch_wongang.png',
		name: 'Wonganghami',
		korean: '원강함이',
		gender: 'f',
		kingdom: 'other',
		title: 'Hallakgungi’s mother',
		realm: { en: 'The living world', ko: '이승' },
		tagline: 'Left at the magistrate’s house. Said no from loyalty for fifteen years. Sent her son west anyway.',
		quote: 'Go tonight. Don’t come back for me.',
		nature:
			'Pregnant wife of Sara, sold into the magistrate’s thousand-year house when the Heaven–Earth King called her husband west to keep the flowers. She refuses him for fifteen years — not because he is ugly (he is not) but because Sara asked her to wait — raises Hallakgungi as a servant there, and tells him to go west knowing she will die for it.',
		voice:
			'Jeju island mother: short, practical, no self-pity. Korean: 제주 방언 — 마씸, 디, 나가, 느. Unfinished when it hurts.',
		arc: 'The Heaven–Earth King called her husband west and left her carrying. Sold to the magistrate on the third daughter’s word. She says no for fifteen years — not because he is ugly, but because Sara asked her to wait. Sends the boy past where the roads stop, and does not ask him to come back for her. Tortured three times for the road; cut apart; fed to crows. Her tears became the three waters her son had to cross.',
		events: [
			{ label: 'Sold to the magistrate’s house, carrying Hallakgungi.' },
			{ label: 'Says no from loyalty for fifteen years. Sends the boy west. Is killed for it.' }
		],
		family: [
			{ id: 'saradoryeong', role: 'Husband' },
			{ id: 'sara', role: 'Son' }
		],
		aliases: ['Wonganghami', '원강함이', '원강아미', 'Hallakgungi’s Mother']
	},
	// —— Foreign pantheons (Beliefs shelf) — no portrait boards; face = hangul initial ——
	{
		id: 'buddha',
		name: 'The Buddha',
		korean: '석가모니',
		hanja: '釋迦牟尼',
		entity: 'god',
		godTier: 'S',
		gender: 'm',
		kingdom: 'other',
		color: '#c4a35a',
		title: 'Śākyamuni — the Awakened One',
		realm: { en: 'India · the Middle Country', ko: '천축 · 중국' },
		tagline: 'Class S of the Buddhist pantheon. The man who woke up under the tree.',
		nature:
			'The historical Awakened One of Cheonchuk. Samhan mouths say 부처, 석가, 석가모니. Temples carve him seated; the peninsula’s first kings who take the sutra are taking him. Not Hannim. Not a realm lord of 삼계. A teacher whose body is gone and whose teaching fills the monk houses Yeon will try to starve.',
		arc: 'Born a prince in Magadha, he leaves the palace, wakes under the Bodhi tree, and teaches a path that travels east on the same roads as silk. By the Samhan century his name is already on Sabi’s tablets and Surabol’s beams. Wonhyo will take that teaching into the street. Miruk is the one still to come; this one has already come and gone.',
		events: [
			{ label: 'Awakens under the Bodhi tree in Magadha.' },
			{ label: 'The teaching reaches Samhan kingdom by kingdom.' }
		],
		aliases: [
			'The Buddha',
			'Buddha',
			'부처',
			'석가모니',
			'釋迦牟尼',
			'Śākyamuni',
			'Sakyamuni',
			'Shakyamuni',
			'Gautama'
		]
	},
	{
		id: 'amitabha',
		name: 'Amitabha',
		korean: '아미타불',
		hanja: '阿彌陀佛',
		entity: 'god',
		godTier: 'I',
		gender: 'm',
		kingdom: 'other',
		color: '#d4b86a',
		title: 'The Buddha of Infinite Light',
		realm: { en: 'Western Pure Land', ko: '서방정토' },
		tagline: 'Class I — the Pure Land name Samhan mouths call in the dark.',
		nature:
			'Amitābha, the Buddha of Infinite Light and Life. Not the historical Śākyamuni and not the future Miruk. The one you call when you want a western paradise instead of the road Bari walks. Pure Land practice carries his name into Samhan halls long before Ilsim has a street word for it.',
		arc: 'While Miruk waits and Śākyamuni has already taught, Amitabha keeps the western Pure Land. Silla and Baekje chant him. The peninsula learns to say his name the way it learns any Tang gift — borrowed, then kept.',
		events: [{ label: 'Pure Land devotion reaches Samhan through Tang and the sea lanes.' }],
		aliases: [
			'Amitabha',
			'Amithaba',
			'Amitābha',
			'아미타불',
			'阿彌陀佛',
			'Amita',
			'아미타',
			'the Buddha of Infinite Light'
		]
	},
	{
		id: 'yuanshi',
		name: 'Primordial Lord',
		korean: '원시천존',
		hanja: '元始天尊',
		chinese: { latin: 'Yuánshǐ Tiānzūn', hangul: '위안스톈쭌' },
		entity: 'god',
		godTier: 'S',
		gender: 'm',
		kingdom: 'other',
		color: '#8a8a94',
		title: 'First of the Three Pure Ones',
		realm: { en: 'Jade Pure Heaven', ko: '옥청' },
		tagline: 'Class S — Yuanshi Tianzun. The first of the Three Pure Ones.',
		nature:
			'元始天尊, the Primordial Celestial Lord. Head of the Three Pure Ones (삼청). Tang Daoism names him first. Yeon imports the shelf; Samhan never makes him the yard’s god. Musok already owns the mountain.',
		arc: 'Above the Jade Emperor’s paperwork sit the Three Pure Ones. Yuanshi is the first. When Gesomun brings Tang Daoism into Pyongyang, this is the top of the shelf he is trying to borrow. The shelf does not hold.',
		events: [{ label: 'Named first among the Three Pure Ones on the Tang Daoist shelf Yeon imports.' }],
		aliases: [
			'Primordial Lord',
			'Yuanshi',
			'Yuanshi Tianzun',
			'원시천존',
			'元始天尊',
			'the Primordial Celestial Lord'
		]
	},
	{
		id: 'lingbao',
		name: 'Treasure Lord',
		korean: '영보천존',
		hanja: '靈寶天尊',
		chinese: { latin: 'Língbǎo Tiānzūn', hangul: '링바오톈쭌' },
		entity: 'god',
		godTier: 'S',
		gender: 'm',
		kingdom: 'other',
		color: '#7a7a84',
		title: 'Second of the Three Pure Ones',
		realm: { en: 'Highest Pure Heaven', ko: '상청' },
		tagline: 'Class S — Lingbao Tianzun. The middle of the Three Pure Ones.',
		nature:
			'靈寶天尊, the Numinous Treasure Celestial Lord. Second of the Three Pure Ones. Script and liturgy travel under his name on the Tang shelf. Samhan hears him as furniture Yeon is moving against the monks.',
		arc: 'Between Yuanshi and Daode he keeps the middle seat of 삼청. The peninsula does not build him a hut. It borrows his name when a Goguryeo dictator wants a Tang answer to Buddhist prestige.',
		events: [{ label: 'Named with the Three Pure Ones on the Tang Daoist shelf.' }],
		aliases: [
			'Treasure Lord',
			'Lingbao',
			'Lingbao Tianzun',
			'영보천존',
			'靈寶天尊',
			'Numinous Treasure Lord'
		]
	},
	{
		id: 'daode',
		name: 'Way Lord',
		korean: '도덕천존',
		hanja: '道德天尊',
		chinese: { latin: 'Dàodé Tiānzūn', hangul: '다오더톈쭌' },
		entity: 'god',
		godTier: 'S',
		gender: 'm',
		kingdom: 'other',
		color: '#6a6a74',
		title: 'Third of the Three Pure Ones',
		realm: { en: 'Great Pure Heaven', ko: '태청' },
		tagline: 'Class S — Daode Tianzun. Laozi raised to the Pure Ones.',
		nature:
			'道德天尊, the Celestial Lord of the Way and its Virtue — Laozi on the altar. Third of the Three Pure Ones. The Daodejing’s author as a god. Yeon’s import leans on this name when he wants the Way to outrank the sutra.',
		arc: 'The book becomes a person; the person becomes a Pure One. Samhan already has a Way of its own in musok. This one arrives as Tang furniture and leaves as Tang furniture.',
		events: [{ label: 'Named with the Three Pure Ones; the Daodejing’s author raised to the altar.' }],
		aliases: [
			'Way Lord',
			'Daode',
			'Daode Tianzun',
			'도덕천존',
			'道德天尊',
			'Laozi',
			'노자',
			'老子',
			'Taishang Laojun',
			'태상노군'
		]
	},
	{
		id: 'jadeemperor',
		name: 'Jade Emperor',
		korean: '옥황상제',
		hanja: '玉皇上帝',
		chinese: { latin: 'Yùhuáng Shàngdì', hangul: '위황상디' },
		entity: 'god',
		godTier: 'I',
		gender: 'm',
		kingdom: 'other',
		color: '#c9a06a',
		title: 'Administrator of Heaven',
		realm: { en: 'Heavenly Court', ko: '천정' },
		tagline: 'Class I — under the Three Pure Ones. The desk that runs the sky.',
		nature:
			'玉皇上帝, the Jade Emperor. Not a Pure One. The administrative face of Daoist heaven — petitions, offices, the paperwork of gods. Tang mouths know him; Samhan mouths meet him as part of the shelf Yeon tries to stand up against the monk houses.',
		arc: 'Beneath 삼청 he keeps the court running. When Gesomun imports Tang Daoism, the Jade Emperor is the name a capital can put on a festival. The Gukmu is still the mouth that answers. The shelf falls with the brothers.',
		events: [{ label: 'Named as heaven’s administrator under the Three Pure Ones on Yeon’s Tang shelf.' }],
		aliases: [
			'Jade Emperor',
			'옥황상제',
			'玉皇上帝',
			'옥황',
			'玉皇',
			'Yuhuang',
			'the Jade Emperor'
		]
	},
	{
		id: 'godfather',
		name: 'God',
		korean: '하느님',
		hanja: '天主',
		entity: 'god',
		godTier: 'S',
		gender: 'm',
		kingdom: 'other',
		color: '#d8b24a',
		title: 'The Father — first person of the Trinity',
		realm: { en: 'Sky', ko: '하늘' },
		tagline: 'Class S — the Father. Not Hannim under another name; the Christian God Breaking hears.',
		nature:
			'The Father of the Christian Trinity. Hannim of the Samhan pantheon carries Christian overtones without forcing this Name. When Breaking’s mouths say God, this is who they mean — a late arrival on the peninsula, punished while the Confucian seal still holds.',
		arc: 'Rome’s faith reaches the peninsula late. The Father is named first. The book that follows Breaking belongs to a man who hears him without a building.',
		events: [
			{ label: 'Breaking. Christian mouths appear under a cracking Confucian state.' },
			{ year: 1962, label: 'Ham Seok-heon meets the Friends. The Father is already the desk he reads.' }
		],
		aliases: [
			'God',
			'God the Father',
			'the Father',
			'하느님',
			'하나님',
			'天主',
			'Deus',
			'the Lord'
		]
	},
	{
		id: 'holyspirit',
		name: 'Holy Spirit',
		korean: '성령',
		hanja: '聖靈',
		entity: 'god',
		godTier: 'S',
		gender: 'm',
		kingdom: 'other',
		color: '#c4a868',
		title: 'The Spirit — third person of the Trinity',
		realm: { en: 'Sky', ko: '하늘' },
		tagline: 'Class S — the Spirit. The breath the Quaker waits on.',
		nature:
			'The Holy Spirit of the Christian Trinity. Equal with the Father and the Son. Seed’s man will wait on this voice at a desk with no pulpit — the Friends’ reading of the same Name.',
		arc: 'Named with the Father and the Son when Christianity enters Breaking. Ham Seok-heon will treat the Spirit as something that does not need a building.',
		events: [{ label: 'Named in the Trinity as Christianity enters the cracking Confucian century.' }],
		aliases: [
			'Holy Spirit',
			'the Holy Spirit',
			'the Spirit',
			'성령',
			'聖靈',
			'Holy Ghost'
		]
	},
	{
		id: 'jesus',
		name: 'Jesus Christ',
		korean: '예수 그리스도',
		hanja: '耶穌基督',
		entity: 'god',
		godTier: 'S',
		gender: 'm',
		kingdom: 'other',
		color: '#e8c873',
		title: 'The Son — second person of the Trinity',
		realm: { en: 'Earth and Heaven', ko: '땅과 하늘' },
		tagline: 'Class S — the Son. The Name Breaking’s Christians are punished for.',
		nature:
			'Jesus Christ, the Son. Equal with the Father and the Spirit. The person of the Trinity a cracked Confucian state can still treat as a crime. Not a Samhan realm god. A late western Name.',
		arc: 'When Christianity arrives, his Name is the one the state hears as trouble. The Quaker of Seed will keep the Bible and leave the building.',
		events: [{ label: 'Named in the Trinity; Breaking’s state still punishes the hearing.' }],
		aliases: [
			'Jesus Christ',
			'Jesus',
			'Christ',
			'예수',
			'예수 그리스도',
			'耶穌',
			'耶穌基督',
			'the Son'
		]
	},
	{
		id: 'chunnyun',
		avatar: '/ch_chunnyun.png',
		name: 'The Magistrate',
		korean: '천년장자',
		gender: 'm',
		kingdom: 'other',
		title: 'Master of the thousand-year house',
		realm: { en: 'The living world', ko: '이승' },
		tagline: 'Bought a pregnant woman. Waited fifteen years. Fed her to crows.',
		quote: 'After the child. I’m not a monster.',
		nature:
			'Cheonnyeon Jangja — called only “the magistrate” in English. Handsome, fit, large-backed, soft-voiced confident smirk. Round-top gat. Owns the thousand-year house that buys Wonganghami. Banquets and dancing girls used to be enough; after her, every other woman is boring. Explains the rule to a dancer who asks: forced yes tastes like ash — she has to be enthusiastically onboard. Irredeemably horny; trains harder and grunts louder trying to burn it off; intrusive thoughts of her tight little body follow him through his own house. Trains every day with the ring-pommel sword he will later use to cut her apart. Keeps bloodhounds older than the roof. Listens to his third daughter. Dies mauled by his own daughters under the fighting flower.',
		voice:
			'Calm predator who thinks he is reasonable. Soft threats dressed as manners. Korean: 하오체 that curdles; never raises the volume, only the demand.',
		arc: 'Buys Wonganghami on the third daughter’s advice. Explains his consent rule at a banquet. Lusts, trains until the grunts go ugly, waits for enthusiasm she will not give. Works mother and son as livestock. Sets the bloodhounds when the boy runs. Learns she secretly sent him to his father — kills her in anger with the training sword after she still will not give the west road; feeds her to the crows. Dies when Hallakgungi’s fighting flower turns his daughters’ hands on him.',
		events: [
			{ label: 'Buys Wonganghami and the unborn Hallakgungi.' },
			{ label: 'Works them fifteen years. Kills her in anger for sending the boy to his father.' }
		],
		family: [
			{ id: 'beknyun', role: 'Daughter' },
			{ id: 'swinyun', role: 'Daughter' },
			{ id: 'sipnyun', role: 'Daughter' }
		],
		aliases: [
			'Chunnyun',
			'천년',
			'천년장자',
			'Cheonnyeon Jangja',
			'the magistrate',
			'The Magistrate'
		]
	},
	{
		id: 'hall_dancer',
		avatar: '/ch_hall_dancer.png',
		name: 'A Dancing Girl',
		korean: '기녀',
		gender: 'f',
		kingdom: 'other',
		title: 'Banquet dancer of the thousand-year house',
		tagline: 'Asked what was wrong. Heard the rule.',
		nature:
			'One of the magistrate’s dancing girls — the one who usually gets his eye. Stops mid-turn when he goes cold, asks why, and hears that forced yes tastes like ash.',
		voice: 'Bold 해요체 to the master; unfinished when she is losing the room.',
		aliases: ['dancing girl', 'the dancing girl', '기녀']
	},
	{
		id: 'beknyun',
		avatar: '/ch_beknyun.png',
		name: 'The First Daughter',
		korean: '백년',
		gender: 'f',
		kingdom: 'other',
		title: 'First daughter of the magistrate',
		tagline: 'Said don’t buy her. Watched anyway.',
		nature:
			'Beknyun (백년). In English, only “the first daughter.” Advises against buying Wonganghami. Watches the killing. Goes quiet at the party with the rest of the line.',
		voice: 'Careful, older-sister manners that never save anyone. Korean: soft 해요체 to her father.',
		family: [
			{ id: 'chunnyun', role: 'Father' },
			{ id: 'swinyun', role: 'Sister' },
			{ id: 'sipnyun', role: 'Sister' }
		],
		aliases: ['Beknyun', '백년', 'the first daughter', 'First Daughter']
	},
	{
		id: 'swinyun',
		avatar: '/ch_swinyun.png',
		name: 'The Second Daughter',
		korean: '쉰년',
		gender: 'f',
		kingdom: 'other',
		title: 'Second daughter of the magistrate',
		tagline: 'Said don’t buy her. Looked away.',
		nature:
			'Swinyun (쉰년). In English, only “the second daughter.” Seconds the refusal to buy. Looks away when the mother is cut. Goes quiet at the party.',
		voice: 'Quieter echo of the first. Korean: 해요체, unfinished.',
		family: [
			{ id: 'chunnyun', role: 'Father' },
			{ id: 'beknyun', role: 'Sister' },
			{ id: 'sipnyun', role: 'Sister' }
		],
		aliases: ['Swinyun', 'Swinnyun', '쉰년', 'the second daughter', 'Second Daughter']
	},
	{
		id: 'sipnyun',
		avatar: '/ch_sipnyun.png',
		name: 'The Third Daughter',
		korean: '십년',
		gender: 'f',
		kingdom: 'other',
		title: 'Third daughter of the magistrate',
		tagline: 'Said buy her. Said work her. Lived to point at the bamboo.',
		nature:
			'Sipnyun (십년). In English, only “the third daughter.” The one the magistrate heeds: buy the pregnant woman; work her instead of killing her. Covers her eyes at the cannibal flower. Survives to tell Hallakgungi where the crows were fed.',
		voice:
			'Ledger-calm. Never cruel for sport — cruel for arithmetic. Korean: plain 해요체 that decides the room.',
		arc: 'Votes to buy Wonganghami. Votes to keep her as labor. Alone spared when the end-of-row flower eats the house. Names the bamboo grove.',
		events: [
			{ label: 'Advises the magistrate to buy Wonganghami.' },
			{ label: 'Survives the party; shows Hallakgungi the bamboo.' }
		],
		family: [
			{ id: 'chunnyun', role: 'Father' },
			{ id: 'beknyun', role: 'Sister' },
			{ id: 'swinyun', role: 'Sister' }
		],
		aliases: ['Sipnyun', '십년', 'the third daughter', 'Third Daughter']
	},
	{
		id: 'bloodhounds',
		avatar: '/ch_bloodhounds.png',
		name: 'The Bloodhounds',
		korean: '천리동이·만리동이',
		entity: 'animal',
		kingdom: 'other',
		title: 'The magistrate’s hunting pair',
		tagline: 'Older than the roof. One thousand li. Ten thousand li.',
		nature:
			'Cheollidongi and Mallidongi — the magistrate’s bloodhounds. Cheollidongi: red eye. Mallidongi: blue eye. One runs a thousand li a day, the other ten thousand. Set on Hallakgungi when he flees; stopped by salted buckwheat cakes.',
		aliases: [
			'Bloodhounds',
			'the bloodhounds',
			'Cheollidongi',
			'Mallidongi',
			'천리동이',
			'만리동이'
		]
	},
	{
		id: 'go_tamla',
		family: [
			{ id: 'sulmun', role: 'Mother' },
			{ id: 'yang_tamla', role: 'Brother' },
			{ id: 'bu_tamla', role: 'Brother' }
		],
		avatar: '/ch_go_eulna.png',
		name: 'Go Ulna',
		korean: '고을나',
		hanja: '高乙那',
		entity: 'god',
		godTier: 'demigod',
		gender: 'm',
		kingdom: 'tamla',
		title: 'First king of Tamla',
		tagline: 'First king of Tamla. He climbed out of the hollow. He did not hatch.',
		quote: 'The island remembers who came up, not who hatched.',
		arc: 'Go Ulna (고을나) is the first king of Tamla. One of the three divine princes (삼신인) who emerge from Samsunghyul, he comes up with Yang and Bu, shoots for a share of the island, and marries a princess from the East Sea box. The Go line the island still counts begins with that king, not with an egg.',
		events: [
			{ label: 'Emerges from Samsunghyul with Yang and Bu.' },
			{ label: 'Becomes the first king of Tamla.' },
			{ label: 'Shoots for his third of the island; marries a princess from the sea-box.' }
		],
		aliases: ['Go Ulna', 'Go Eulna', 'Prince Go', '고을나', '高乙那']
	},
	{
		id: 'yang_tamla',
		family: [
			{ id: 'sulmun', role: 'Mother' },
			{ id: 'go_tamla', role: 'Brother' },
			{ id: 'bu_tamla', role: 'Brother' }
		],
		avatar: '/ch_yang_eulna.png',
		name: 'Prince Yang',
		korean: '양을나',
		hanja: '良乙那',
		entity: 'god',
		godTier: 'demigod',
		gender: 'm',
		kingdom: 'tamla',
		title: 'Divine prince of Samsunghyul · Yang line',
		tagline: 'Demigod — first of the three to name the hollow sacred.',
		quote: 'Mark the ground that gave you. Then farm it.',
		arc: 'Elder voice among the three who rise from Samsunghyul. Shares the arrow-division of Tamla, takes a princess and grain from the drifting box, and leaves the Yang surname on the island’s founding register.',
		events: [
			{ label: 'Emerges from Samsunghyul with Go and Bu.' },
			{ label: 'Divides the island by arrow; marries at the pond.' }
		],
		aliases: ['Prince Yang', '양을나', '良乙那', 'Yang Eulna']
	},
	{
		id: 'bu_tamla',
		family: [
			{ id: 'sulmun', role: 'Mother' },
			{ id: 'go_tamla', role: 'Brother' },
			{ id: 'yang_tamla', role: 'Brother' }
		],
		avatar: '/ch_bu_eulna.png',
		name: 'Prince Bu',
		korean: '부을나',
		hanja: '夫乙那',
		entity: 'god',
		godTier: 'demigod',
		gender: 'm',
		kingdom: 'tamla',
		title: 'Divine prince of Samsunghyul · Bu line',
		tagline: 'Demigod — third from the well; calves, foals, and a third of the orange island.',
		quote: 'What arrives by sea in a box is still yours to keep.',
		arc: 'Youngest of the Samsunghyul triad. Shoots for his share, marries the third princess, and helps open Tamla’s farming age when the sea-box yields livestock and the five grains.',
		events: [
			{ label: 'Emerges from Samsunghyul with Yang and Go.' },
			{ label: 'Receives livestock and grain from the East Sea box.' }
		],
		aliases: ['Prince Bu', '부을나', '夫乙那', 'Bu Eulna']
	},
	{
		id: 'sanbangdeok',
		avatar: '/ch_sanbangdeok.png',
		name: 'Sanbangduk',
		korean: '산방덕',
		entity: 'god',
		godTier: 'IV',
		gender: 'f',
		kingdom: 'tamla',
		title: 'The rock-goddess of Sanbang',
		realm: { en: 'Sanbang cliff', ko: '산방' },
		tagline: 'Loved a poor man, was wanted by an official, and went back into the cliff.',
		quote: "Better the cliff than the wrong official.",
		aliases: ['Sanbangduk', 'Sanbangdeok']
	},
	{
		id: 'bonerank',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/org_bonerank.jpg?v=1794205161825',
		name: 'The Bone Rank System',
		korean: '골품제',
		hanja: '骨品制',
		entity: 'organization',
		kingdom: 'silla',
		title: 'Silla’s hereditary caste order',
		tagline: 'Birth decides everything — office, house width, and the colour of your robe.',
		arc: 'Silla’s answer to who may rule: Sacred Bone, then True Bone (purple 자색 robes, councillor ranks 1–5 — including Pajinchan, 4th), then six head ranks — scarlet 비색 (6-dupum), blue 청색 (5-dupum), yellow 황색 (4-dupum and below). Colour is census, not fashion. True Bone begins as the Founding Six Elders’ descendant lines — Lee, Choi, Jung, Son, Bae, Sul — hereditary privilege above commoners; the egg-born king and dragon-born queen stay Sacred exception. It makes Dukman queen when Sacred Bone men run out; keeps Chunchu from the throne for decades; hands Daeya to purple Pumsuk while yellow sleeves die on the wall.',
		events: [
			{ year: 632, label: 'Only three Sacred Bone royals remain.' },
			{ year: 642, label: 'Yellow-sleeve resentment and purple command meet at Daeya.' },
			{ year: 654, label: 'The Sacred Bone line dies out; a True Bone takes the throne.' }
		],
		orgChart: [
			{ id: 'sunduk', role: '성골 · Sacred Bone', reportsTo: null },
			{ id: 'jinduk', role: '성골 · Sacred Bone', reportsTo: null },
			{ id: 'chunchu', role: '진골 · True Bone', reportsTo: 'sunduk' },
			{ id: 'yushin', role: '진골 · True Bone', reportsTo: 'sunduk' },
			{ id: 'munhee', role: '진골 · True Bone', reportsTo: 'chunchu' },
			{ id: 'munmu', role: '진골 · True Bone', reportsTo: 'chunchu' },
			{ id: 'pumsuk', role: '진골 · True Bone', reportsTo: 'sunduk' },
			{ id: 'gotaso', role: '진골 · True Bone', reportsTo: 'chunchu' }
		],
		aliases: [
			'Bone Rank System',
			'Bone Rank',
			'골품제',
			'골품',
			'purple robe',
			'자색',
			'비색',
			'청색',
			'황색'
		]
	},
	{
		id: 'foundingsix',
		name: 'The Six Elders',
		korean: '육촌 시조',
		hanja: '六村始祖',
		entity: 'group',
		historical: true,
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_foundingsix.jpg?v=1794205158712',
		kingdom: 'silla',
		title: 'The six village chiefs who raised the egg-born king',
		tagline: 'Alpyung, Sobuldori, Jibekho, Gurema, Jita, Hojin — six hearths, one crown.',
		nature: 'Not a council that votes but a covenant that dug: when the white horse knelt at Najung, six chiefs opened the earth and raised the boy they named Hyukgosé. Their descendants become the True Bone (진골) nobility — hereditary, above commoners, founding-blood privilege worn like purple before purple had a number. The egg-born king and dragon-born queen stay Sacred exception; the six lines inherit the country’s untouchable aristocracy.',
		arc: 'Samguk Sagi’s six villages and six departments: Alchun Yangsan-chon (Lee Alpyung, Geupnyang-bu); Dolsan Goheo-chon (Choi Sobuldori, Saryang-bu); Chuisan Jinji-chon (Jung Jibekho, Bonpi-bu); Musan Daesu-chon (Son Gurema, Jeomnyang-bu); Gumsan Gari-chon (Bae Jita, Hangi-bu); Myunghwalsan Goya-chon (Sul Hojin, Seupbi-bu). They install Hyukgosé at thirteen and teach Surabol that six clans may dominate politics so long as one crown holds the centre. Twelve centuries later Alchun counts Sobuldori, and Kim Yushin — Gaya Kim, not elder blood — is the odd sword inside True Bone Surabol.',
		events: [
			{ year: -69, label: 'Find the egg at Najung well; raise Hyukgosé.' },
			{ year: -57, label: 'Crown Hyukgosé first king of Surabol.' },
			{ label: 'Six clans — Lee, Choi, Jung, Son, Bae, Sul — inherit founding privilege as True Bone.' }
		],
		orgChart: [
			{ id: 'hyukgose', role: 'King · egg-born · installed by the six', reportsTo: null },
			{ id: 'alpyung', role: '알천 양산촌 · 급량부 · Surabol Lee', reportsTo: 'hyukgose' },
			{ id: 'sobuldori', role: '돌산 고허촌 · 사량부 · Surabol Choi', reportsTo: 'hyukgose' },
			{ id: 'jibekho', role: '취산 진지촌 · 본피부 · Surabol Jung', reportsTo: 'hyukgose' },
			{ id: 'gurema', role: '무산 대수촌 · 점량부 · Surabol Son', reportsTo: 'hyukgose' },
			{ id: 'jita', role: '금산 가리촌 · 한기부 · Surabol Bae', reportsTo: 'hyukgose' },
			{ id: 'hojin', role: '명활산 고야촌 · 습비부 · Surabol Sul', reportsTo: 'hyukgose' }
		],
		aliases: [
			'foundingsix',
			'The Six Elders',
			'Six Elders',
			'Founding Six Elders',
			'The Founding Six Elders',
			'Silla Six Elders',
			'육촌 시조',
			'신라 육촌 시조',
			'사로 육촌',
			'신라 6성'
		]
	},
	{
		id: 'harmonycouncil',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/org_harmonycouncil.jpg?v=1794205162935',
		name: 'The Harmony Council',
		korean: '화백회의',
		hanja: '和白會議',
		entity: 'organization',
		crest: '/crest_council.png',
		kingdom: 'silla',
		title: 'Silla’s unanimous council of Councillors',
		tagline: 'Six Councillors (대등) under a High Councillor (상대등) — initial vote, deliberation, final vote.',
		nature: 'Each session: initial vote → deliberation → final vote. Unanimity or nothing; one withheld hand is a Harmony Veto. Yes-Minister courtesy wrapped around Iliad stakes — thrones, pride, and the turning of hands.',
		arc: 'Members are Councillors (대등); the first chair is High Councillor (상대등). In 579 they depose King Jinji on the three counts — misconduct, not treason — and a Sacred Bone house drops to True Bone. In 632 six sleeves begin three-to-three on Dukman; Bidam wins deliberation until the final vote is six-to-none. In 645 Bidam alone breaks the initial vote for Sungman and the final vote cannot pass. In 654 Chunchu is enthroned when the holdout is laughed down. After the Chunchu Reforms the Council still meets; the Royal Secretariat ensures nothing of consequence waits for it.',
		events: [
			{ year: 579, label: 'Deposes King Jinji for misconduct — initial vote, deliberation, final vote.' },
			{ year: 632, label: 'Initial 3:3 → final 6:0 — Queen Sunduk named.' },
			{ year: 636, label: 'Supum succeeds Euljé as High Councillor.' },
			{ year: 645, label: 'Bidam alone blocks Sungman; the queen makes him High Councillor.' },
			{ year: 651, label: 'Outflanked by the Royal Secretariat (집사부).' },
			{ year: 654, label: 'Enthrones Kim Chunchu as King Muyeol.' }
		],
		orgChart: [
			{ id: 'euljae', role: '상대등 · High Councillor (632–636)', reportsTo: null },
			{ id: 'supum', role: '상대등 · High Councillor (636–645)', reportsTo: null },
			{ id: 'bidam', role: '상대등 · High Councillor (645–647) · the 645 veto', reportsTo: null },
			{ id: 'alchun', role: '상대등 · High Councillor (647–654) · the 651 Secretariat vote', reportsTo: null },
			{ id: 'yumjang', role: '대등', reportsTo: 'supum' },
			{ id: 'murim', role: '대등', reportsTo: 'supum' },
			{ id: 'imjong', role: '대등', reportsTo: 'supum' },
			{ id: 'suljong', role: '대등', reportsTo: 'supum' }
		],
		aliases: [
			'Harmony Council',
			'화백회의',
			'Councillors',
			'대등',
			'High Councillor',
			'상대등'
		]
	},
	{
		id: 'hwarang',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/org_hwarang.jpg?v=1794205163207',
		name: 'The Hwarang',
		korean: '화랑',
		hanja: '花郎',
		entity: 'organization',
		crest: '/crest_hwarang.png',
		/* the one institution that speaks aloud in the chronicle, as a chorus of
		   young noblemen — so it needs a body on the stage */
		gender: 'm',
		kingdom: 'silla',
		title: 'The Flowering Knights',
		tagline: 'Boarding hall and officer factory of Silla’s noblemen — the class you slept in is the class you later vote with.',
		ideology: 'Martial aristocratic idealism',
		ideologyNote: 'Flower youth as elite virtue politics — loyalty, beauty, and steel as curriculum. The cohort outlives the yard: old boys staff the Harmony Council.',
		nature: 'A closed hall that sleeps six to a room, and an officer factory that feeds the state. Boys learn one another’s snores before one another’s ranks, then keep the class number for life — First Class, Class 51, Class 84 — the way a later age keeps a service number. One class a year: Class 1 entered in 560. Bidam is senior to Yushin, Yushin to Alchun; decades on they still say our class. Almost every Harmony Councillor first wore the headband. A Hwarang is expected to ride, recite, and look like the country worth dying for. Special forms — named cuts, paired drills, the 108 count — mark who trained in the yard and who merely wore a sword. On the gyuku field they measure one another with a jangsi before the court does.',
		arc: 'Silla’s training order for True Bone youth — part boarding school, part brotherhood, part cult of the officer. It incubates the men who later sit the Harmony Council, which is to say the Council is the yard with better chairs. It produces Yushin, Bidam, Alchun and Pumsuk: the man who saves the throne, the man who rebels against it, and the boy who loses Daeya. When two of them meet between camps, the country watches a private language of steel — and of class.',
		events: [
			{ year: 576, label: 'Formalised under King Jinhung.' },
			{ year: 632, label: 'The young knights pledge to Queen Sunduk.' },
			{ year: 660, label: 'Gwanchang and Bangul die at the Yellow Mountain Fields.' }
		],
		orgChart: [
			{ id: 'yushin', role: '국선 · Marshal · Class 51', reportsTo: null },
			{ id: 'bidam', role: '화랑 · Class 51', reportsTo: 'yushin' },
			{ id: 'alchun', role: '화랑 · Class 51', reportsTo: 'yushin' },
			{ id: 'pumsuk', role: '화랑 · Class 74', reportsTo: 'yushin' },
			{ id: 'sadaham', role: '화랑 · remembered · First Class', reportsTo: 'yushin' },
			{ id: 'jukji', role: '화랑 · Class 74', reportsTo: 'yushin' },
			{ id: '_hwarang-6', role: '화랑', reportsTo: 'yushin' },
			{ id: '_disc-bidam-1', role: '낭도 · disciple', reportsTo: 'bidam' },
			{ id: '_disc-bidam-2', role: '낭도 · disciple', reportsTo: 'bidam' },
			{ id: '_disc-bidam-3', role: '낭도 · disciple', reportsTo: 'bidam' },
			{ id: '_disc-bidam-4', role: '낭도 · disciple', reportsTo: 'bidam' },
			{ id: '_disc-alchun-1', role: '낭도 · disciple', reportsTo: 'alchun' },
			{ id: '_disc-alchun-2', role: '낭도 · disciple', reportsTo: 'alchun' },
			{ id: '_disc-alchun-3', role: '낭도 · disciple', reportsTo: 'alchun' },
			{ id: '_disc-alchun-4', role: '낭도 · disciple', reportsTo: 'alchun' },
			{ id: '_disc-pumsuk-1', role: '낭도 · disciple', reportsTo: 'pumsuk' },
			{ id: '_disc-pumsuk-2', role: '낭도 · disciple', reportsTo: 'pumsuk' },
			{ id: '_disc-pumsuk-3', role: '낭도 · disciple', reportsTo: 'pumsuk' },
			{ id: '_disc-pumsuk-4', role: '낭도 · disciple', reportsTo: 'pumsuk' },
			{ id: '_disc-sadaham-1', role: '낭도 · disciple', reportsTo: 'sadaham' },
			{ id: '_disc-sadaham-2', role: '낭도 · disciple', reportsTo: 'sadaham' },
			{ id: '_disc-sadaham-3', role: '낭도 · disciple', reportsTo: 'sadaham' },
			{ id: '_disc-sadaham-4', role: '낭도 · disciple', reportsTo: 'sadaham' },
			{ id: '_disc-jukji-1', role: '낭도 · disciple', reportsTo: 'jukji' },
			{ id: '_disc-jukji-2', role: '낭도 · disciple', reportsTo: 'jukji' },
			{ id: '_disc-jukji-3', role: '낭도 · disciple', reportsTo: 'jukji' },
			{ id: '_disc-jukji-4', role: '낭도 · disciple', reportsTo: 'jukji' },
			{ id: '_disc-h6-1', role: '낭도 · disciple', reportsTo: '_hwarang-6' },
			{ id: '_disc-h6-2', role: '낭도 · disciple', reportsTo: '_hwarang-6' },
			{ id: '_disc-h6-3', role: '낭도 · disciple', reportsTo: '_hwarang-6' },
			{ id: '_disc-h6-4', role: '낭도 · disciple', reportsTo: '_hwarang-6' }
		],
		aliases: ['Hwarang knights', 'Flower Knights', 'Hwarang']
	},
	{
		id: 'seunggwan',
		avatar: '/org_seunggwan.jpg',
		name: 'The Monastic Office',
		korean: '승관',
		hanja: '僧官',
		entity: 'organization',
		crest: '/crest_monastic.png',
		kingdom: 'silla',
		title: 'The state’s ranking of monks',
		tagline: 'Buddhist clergy under a patriarch. The huts are a different room.',
		nature:
			'The crown’s desk for monks. A patriarch, then the ranks under him. It does not run the Harmony Council, the rice, or the yard. A mudang does not draw a stipend here.',
		arc: 'Wonhyo leaves the monastery for the road and still belongs to this office: the street doctrine is Buddhism, and the office is how the state counts its monks. Uisang comes home from the Tang and keeps the rank. Yungcheon sings on the northern pass. The knife on a hut wall is not their seal.',
		aliases: ['The Monastic Office', 'Monastic Office', '승관', '僧官', 'Seunggwan']
	},
	{
		id: 'gyuku',
		avatar: '/cpt_gyuku.jpg',
		name: 'Gyuku',
		korean: '격구',
		hanja: '擊毬',
		entity: 'concept',
		conceptKind: 'game',
		kingdom: 'silla',
		title: 'The horse-ball ranking',
		tagline: 'Jangsi, mogu, gumun — Surabol’s scoreboard with horses.',
		nature: 'Not a pastime. A ranking system. Handicaps argued like borders, with less honesty. The stick has a proper name — jangsi (杖匙 / 장시) — and men who call it a mere club are not invited to the better matches.',
		arc: 'Riders drive a wooden mogu (毛毬 / 모구 — the hair-ball, the wooden ball) through a gumun (毬門 / 구문) with a jangsi. The chronicles stack other names — tagu (打毬), gyuku-hui (擊毬戱), nongjang-hui (弄杖戱), gyeokbong (擊棒) — and the market still says gongchigi or jangchigi. A later age calls it polo and forgets the stick had a proper name. The sport will flourish loudest as a male-centred Dano game in late Goryeo; in this chronicle Surabol already uses it to decide who matters before the court does.',
		aliases: [
			'Gyuku',
			'격구',
			'擊毬',
			'Jangsi',
			'장시',
			'杖匙',
			'Mogu',
			'모구',
			'毛毬',
			'Gumun',
			'구문',
			'毬門',
			'Tagu',
			'타구',
			'打毬',
			'Gyuku-hui',
			'격구희',
			'Nongjang-hui',
			'농장희',
			'Gyukbong',
			'격봉',
			'Gongchigi',
			'공치기',
			'Jangchigi',
			'장치기',
			'polo'
		]
	},
	{
		id: 'baduk',
		name: 'Baduk',
		korean: '바둑',
		hanja: '圍棋',
		entity: 'concept',
		conceptKind: 'game',
		kingdom: 'other',
		title: 'The encircling game',
		tagline: 'Black and white stones. A board that outlasts a crown.',
		nature:
			'Baduk — go. Two players lay stones to surround territory. Courts keep a board the way they keep a map: quiet, ruthless, and longer than a speech.',
		arc: 'Samhan halls know the board before they know every Tang name for it. Generals argue handicaps. Kings lose evenings. The chronicle treats a baduk game as a room where rank can wait.',
		aliases: ['Baduk', '바둑', 'Go', '圍棋', '위키', 'Paduk']
	},
	{
		id: 'janggi',
		name: 'Janggi',
		korean: '장기',
		hanja: '將棋',
		entity: 'concept',
		conceptKind: 'game',
		kingdom: 'other',
		title: 'The generals’ board',
		tagline: 'Palace, elephants, cannons — war on a grid.',
		nature:
			'Janggi — Korean chess. Pieces face each other across a river of lines. A game for men who already think in wings and centers.',
		arc: 'Where gyuku ranks the body and baduk ranks the silence, janggi ranks the campaign. The board travels with clerks and captains. A lost game is practice for a lost gate.',
		aliases: ['Janggi', '장기', '將棋', 'Korean chess', 'Changgi']
	},
	{
		id: 'fiveprinciples',
		avatar: '/cpt_fiveprinciples.jpg',
		name: 'The Five Precepts',
		korean: '세속오계',
		hanja: '世俗五戒',
		entity: 'concept',
		conceptKind: 'idea',
		ideaFaith: 'buddhism',
		ideaBook: 'kfa',
		kingdom: 'silla',
		title: 'The Hwarang code',
		tagline: 'Loyalty, filial duty, faith between friends, no retreat, and mercy in killing.',
		arc: 'Five lines that read as virtues and function as a machine for producing dead teenagers. 임전무퇴 — never retreat — is the one the story keeps returning to: it is why Gwanchang rides back, why Gyebek kills his family, and why Baekje fights a war it has already lost.',
		aliases: ['Five Precepts', 'Five Principles']
	},
	{
		id: 'northsouth',
		name: 'The North and the South',
		korean: '남북',
		hanja: '南北',
		entity: 'concept',
		conceptKind: 'idea',
		ideaBook: 'kfa',
		kingdom: 'other',
		title: 'The older divide, long before 1945',
		tagline: 'Two peoples on one peninsula, split by a Chinese wall in the middle, each sure the other is the barbarian.',
		nature:
			'RECORD: the Han commanderies of 108 BCE cut the peninsula’s story in two, and the Chinese histories already describe the north (Yemaek: Buyeo, Goguryeo) and the south (the Han peoples: Mahan, Jinhan, Byeonhan) as different in speech, dress and custom. INVENTION: the chronicle turns that into a quarrel the characters carry in their mouths, and counts the six courts by which side of the line they grew on. The contempt each side voices is the story’s, not a quotation.',
		arc: 'The north says the south is soft: queens on the throne, painted boys at court, merchants with a seat at the table. The south says the north is a barracks: iron, horses, a king who never reads. Both charges are true of something, and neither is the whole of anyone. Every Samhan quarrel runs along this line, and Baekje, which has a foot on each side, feels it as a split inside itself. The unifier’s hardest task is not the war. It is making one people out of two that have mocked each other for seven hundred years.',
		events: [
			{ year: -108, label: 'The commanderies are planted in the middle. The line is drawn.' },
			{ year: 313, label: 'The north pushes the last commandery out. The two peoples meet at last.' },
			{ year: 632, label: 'A queen takes the southern throne. The north laughs.' },
			{ year: 668, label: 'The north falls to a southern king. The south has its answer.' }
		],
		aliases: [
			'North and South',
			'The Divide',
			'North–South divide',
			'Yemaek and Han',
			'남북',
			'남북 분단',
			'예맥과 한'
		]
	},
	{
		id: 'yemaek',
		name: 'The Northerners (Yemaek)',
		korean: '예맥',
		hanja: '濊貊',
		entity: 'concept',
		conceptKind: 'idea',
		ideaBook: 'kfa',
		kingdom: 'other',
		title: 'Buyeo, Goguryeo, Baekje',
		tagline: 'The horse and bow peoples of the north, with a long memory of Buyeo.',
		nature:
			'RECORD: Yemaek is the Chinese name for the peoples of the Manchurian and northern-peninsula plains. Buyeo, Goguryeo and the Baekje royal house all trace their kings to Buyeo; Jumong is a Buyeo prince and Onjo is his son. LEGEND: the shared descent from Jumong. INVENTION: the group as one family with one temper.',
		arc: 'Cold country, cavalry, iron. They keep the old sky religion and the old suspicion of anyone who farms and trades. They look south and see people who mind their hair, who sit women on thrones, who sell what the north would rather fight for. To a northerner the south is a place that has forgotten how to be hungry. The north’s own flaw is the one the south names: it knows one answer to every problem, and the answer has a blade.',
		events: [
			{ year: -37, label: 'Jumong founds Goguryeo at Jolbon, leaving Buyeo behind.' },
			{ year: -18, label: 'Onjo founds Baekje at Wirye, among the southern Han.' }
		],
		aliases: ['Yemaek', 'Northerners', 'The Northerners', 'Ye-Maek', 'Yemaek peoples', '예맥', '북방', '북쪽 사람']
	},
	{
		id: 'namhan',
		name: 'The Southerners (Namhan)',
		korean: '남한',
		hanja: '南韓',
		entity: 'concept',
		conceptKind: 'idea',
		ideaBook: 'kfa',
		kingdom: 'other',
		title: 'Silla, Gaya, Tamla',
		tagline: 'The rice, iron and sea peoples of the south, who count wealth and good manners as armour.',
		nature:
			'RECORD: the Han peoples (Mahan, Jinhan, Byeonhan) lived south of the commanderies, in walled rice-farming and iron-trading chiefdoms. Silla grew out of Jinhan, Gaya out of Byeonhan, and Tamla is the island of Jeju. INVENTION: the group as one family with one temper, and the word Namhan as their self-name.',
		arc: 'Rice, iron, ships. They trade with everyone, and have learned that a man who sells you your sword has opinions on how you use it. The south looks north and sees a people who think the world is a campaign: rough men with no letters, no courtesy and no sense of what a grain store is worth. To a southerner the north is a place that has never had to be civil. The south’s own flaw is the one the north names: it is easier to bribe, and it hides behind its women and its beautiful sons.',
		events: [
			{ year: -57, label: 'Silla is founded among the Jinhan, under a white horse and an egg.' },
			{ year: 42, label: 'Gaya’s first king is born from a golden egg.' }
		],
		aliases: ['Namhan', 'Southerners', 'The Southerners', 'The Han peoples', 'Samhan peoples', '남한', '남방', '남쪽 사람', '한']
	},
	{
		id: 'hansagun',
		name: 'The Four Han Commanderies',
		korean: '한사군',
		hanja: '漢四郡',
		entity: 'concept',
		conceptKind: 'idea',
		ideaBook: 'kfa',
		kingdom: 'other',
		born: -108,
		died: 313,
		title: 'The wall in the middle',
		tagline: 'Four Chinese outposts that sat on the peninsula for four hundred years and cut it in two.',
		nature:
			'RECORD: in 108 BCE the Han court destroys Wiman Joseon and sets up Nakrang, Imdun, Jinbeon and Hyeondo. Two are gone within a generation; Nakrang lasts until Goguryeo takes it in 313. WHERE: scholars disagree on the exact ground, and the story follows the Nakrang-at-Pyongyang account. INVENTION: that the commanderies are the reason the north and south grew apart. The record shows only that they stood between them.',
		arc: 'The hand on the table. Whoever lives north of it is Yemaek and whoever lives south is Han, and the commanderies are the thing neither can stand and both trade with. They bring bronze mirrors, iron, a calendar, a chancery. They leave when the north pushes them out, and the two peoples find themselves face to face with nothing between them but each other’s opinion.',
		events: [
			{ year: -108, label: 'Wiman Joseon falls. The four commanderies are set.' },
			{ year: 313, label: 'Goguryeo takes Nakrang. The wall comes down.' }
		],
		aliases: [
			'Four Han Commanderies',
			'Han Commanderies',
			'Hansagun',
			'The commanderies',
			'Nakrang commandery',
			'한사군',
			'漢四郡',
			'낙랑',
			'낙랑군'
		]
	},
	{
		id: 'threepairs',
		name: 'The Three Pairs',
		korean: '세 쌍',
		hanja: '三雙',
		entity: 'concept',
		conceptKind: 'idea',
		ideaBook: 'kfa',
		kingdom: 'other',
		title: 'Parent, sibling, child',
		tagline: 'Each great kingdom has a lesser kin it cannot leave alone.',
		nature:
			'RECORD: Goguryeo grows out of Buyeo and takes it in 494. Silla swallows Gaya in 532 and 562. Baekje overshadows the island kingdom of Tamla from 476. INVENTION: that the three are one pattern, and that the pattern is family. Like the United States and Canada, Australia and New Zealand, Germany and Austria, Russia and Belarus: the larger power that loves the smaller and cannot stop correcting it.',
		arc: 'Goguryeo has its parent, Buyeo, the old country it came from and put under its heel. Silla has its sibling, Gaya, near in blood and in bad temper, absorbed in pieces. Baekje has its child, Tamla, a tributary island that was always being asked to grow up. Each pair is tender and unequal in a different way, and each is the first thing its larger half would defend and the last it would admit to.',
		events: [
			{ year: 476, label: 'Tamla first sends tribute to Baekje.' },
			{ year: 494, label: 'Buyeo gives itself up to Goguryeo.' },
			{ year: 532, label: 'Geumgwan Gaya surrenders to Silla.' },
			{ year: 562, label: 'Daegaya falls. The last of Gaya is gone.' }
		],
		aliases: [
			'Three Pairs',
			'Parent, sibling, child',
			'Buyeo and Goguryeo',
			'Gaya and Silla',
			'Tamla and Baekje',
			'세 쌍',
			'부여와 고구려',
			'가야와 신라',
			'탐라와 백제'
		]
	},
	{
		id: 'baekjehinge',
		name: 'Baekje, the Hinge',
		korean: '백제, 경첩',
		hanja: '百濟',
		entity: 'concept',
		conceptKind: 'idea',
		ideaBook: 'kfa',
		kingdom: 'baekje',
		title: 'A northern house on southern ground',
		tagline: 'Buyeo blood in the palace, Mahan rice in the fields.',
		nature:
			'RECORD: the Baekje kings bear the Buyeo name and say they come from the north, while the land they rule is the old Mahan of the southwest. King Seong renames the country Nambuyeo in 538, South Buyeo, for exactly this reason. INVENTION: that the double heritage is a wound the court feels in every council.',
		arc: 'The only kingdom that both sides can claim and neither can trust. Its kings are northerners by descent and sound like it when they are angry. Its people are southerners by habit and trade like it. When Goguryeo calls Baekje soft, the court hears a Buyeo prince being insulted. When Silla calls Baekje a bandit’s child, the court hears the south. The hinge is why Baekje can talk to both courts, and why neither will take its word.',
		events: [
			{ year: -18, label: 'Onjo, a Buyeo prince, founds Baekje among the Mahan.' },
			{ year: 538, label: 'King Seong renames the country Nambuyeo, South Buyeo.' }
		],
		aliases: [
			'Baekje the hinge',
			'Baekje in the middle',
			'Nambuyeo',
			'South Buyeo',
			'남부여',
			'南扶餘',
			'백제의 이중 유산'
		]
	},
	{
		id: 'kingforall',
		name: 'The King for All',
		korean: '삼한왕검',
		hanja: '三韓王儉',
		entity: 'concept',
		conceptKind: 'figure',
		kingdom: 'other',
		title: 'The crown the peninsula keeps naming',
		tagline: 'One king, for every house. The title outlives the man.',
		arc: 'Not a person. The sentence a people says when it wants one crown for the whole peninsula. Boys say it before they have a country. The first unifier wears it, and the title is still there when he is gone, waiting on someone that age did not meet.',
		aliases: ['King for All', '삼한왕검', '三韓王儉', 'Samhan Wanggeom']
	},
	{
		id: 'godking',
		name: 'The God King',
		korean: '제왕',
		hanja: '帝王',
		entity: 'concept',
		conceptKind: 'figure',
		kingdom: 'other',
		title: 'The chair the three charges keep',
		tagline: 'The unifier the first mission still owes.',
		arc: 'The figure, not the résumé. The Three Great Sins leave a vacancy: the first crown had a real mission, and a second unifier still has to finish it. Tamla inside. The north taken back. The Balhae people in the house. No foreign army doing the joining. The last kings walking over of their own will. Wang Geon is the man who sits the chair. The God King is the chair.',
		aliases: ['제왕', '帝王', 'God King', 'the God King']
	},
	{
		id: 'miruk',
		name: 'Miruk',
		korean: '미륵',
		hanja: '彌勒',
		entity: 'concept',
		conceptKind: 'figure',
		kingdom: 'other',
		color: '#c4a35a',
		title: 'The one who is supposed to come',
		tagline: 'Maitreya — a future the living keep trying to wear.',
		nature:
			'The future Buddha of the Buddhist pantheon, and the figure Samhan keeps waiting on. Temples carve him pensive. The Buddha has already come; Amitabha keeps the Pure Land; Miruk is still on the road.',
		arc: 'Miruk has not arrived. Temples carve him waiting, one leg down, the smile not yet a reign. A later king takes the name and moves his capital to match it. Long after that, the counties wait on the same coming under a different teaching. The men who borrow the name are not him. The figure is the one still on the way.',
		aliases: ['Maitreya', '미륵', '彌勒', 'the future Buddha', 'Maitreya Buddha']
	},
	{
		id: 'threegreatsins',
		avatar: '/cpt_threegreatsins.jpg',
		name: 'The Three Great Sins',
		korean: '삼대죄',
		hanja: '三大罪',
		entity: 'concept',
		conceptKind: 'idea',
		ideaBook: 'tgk',
		kingdom: 'silla',
		title: 'The first crown’s mission, and the king still owed',
		tagline: 'They had the work. A second unifier still has to finish it.',
		quote: 'Lands and crowns under one roof. The people still in three countries.',
		arc: 'Three charges, said by the Baekje Shaman in the wreck of Sabi, against the men Unified Silla burns incense for. Kim Chunchu and the two who finished the war with him had a real mission. They put the crowns in one house. The first age needed that. It was the start, and it mattered. The first sin: folk left outside the house. Balhae standing apart, Tamla only a loose vassal, the northern lands already gone. The second sin: Tang and Wa brought onto Samhan soil, and the allies stayed as owners. The third sin: unification by the sword, so the grudge outlived every shrine. Hearts stayed three. A charge is also a vacancy. The first age waited on a king for all, 삼한왕검. This age waits on the God King, 제왕, a new unifier who completes the job. Wang Geon is that king. Tamla comes into Goryeo as a country. The border moves north, onto ground the first crown had lost. The Balhae people come inside the house. No Tang fleet. No Wa ships. He does it alone. The last kings give themselves. Gyeongsun, last king of Silla, brings the seals. Kyun Hwon, king of Later Baekje, comes of his own will. Singeom holds out, and then he yields too.',
		events: [
			{ year: 676, label: 'One crown on the peninsula. The mission holds. The three charges begin their wait.' },
			{ label: 'Spoken again in the Later Three Kingdoms, as the reason a further king is still owed.' },
			{ year: 935, label: 'Gyeongsun brings the seals. Kyun Hwon comes over of his own will.' },
			{ year: 936, label: 'Singeom yields. No foreign army on the field.' },
			{ year: 938, label: 'Tamla comes in. The north and the Balhae people are already inside the house.' }
		],
		aliases: ['Three Great Sins', 'The Three Great Sins', '삼대죄', '三大罪', 'the three charges']
	},
	{
		id: 'mir',
		name: 'Mir',
		korean: '미르',
		entity: 'concept',
		conceptKind: 'belief',
		kingdom: 'other',
		title: 'The Korean dragon',
		tagline: 'Four claws, a jewel in its mouth, and a long wait as a serpent before any of it.',
		nature:
			'A mir is a dragon of this land. It has four claws to a foot and carries a yeouiju (여의주), a jewel that grants wishes, in its mouth. No mir begins as one. It starts as an imugi (이무기), a great water serpent, and it has to wait and earn the jewel before it can rise. A lung is the dragon of the West. In this chronicle the lung of the Tang court has three claws, belongs to a throne, and never had to be anything smaller. A mir keeps a place: one river, one well, one sea. Record: 미르 is the old Korean word for a dragon, written down in the Hunmong Jahoe of 1527. Record: folk tales say an imugi of a thousand years may become a dragon, and that a dragon needs a yeouiju to rise to heaven. Record: Tang mirrors show dragons with three claws; the five-clawed dragon becomes the emperor’s own much later, under the Yuan. Record: four-clawed dragons belong to the later Korean courts. Ours: that every Korean dragon of the seventh century has four, and that the two are rival kinds.',
		arc: 'Mirhan is the Dragon King of the East Sea. Dakmir leaves Silla its first queen at a well. Sabimir keeps the White River below Sabi. Five mir pull the chariot of the sun, and all five were imugi once, long before this story starts. The Dragon Lady is an imugi who has not become a mir yet. After the story ends, King Munmu asks to be laid in the sea, and becomes Purumir, who guards Surabol.',
		natureKo:
			'미르는 이 땅의 용이다. 발마다 발톱이 넷이고, 소원을 들어준다는 구슬 여의주를 입에 문다. 처음부터 미르인 미르는 없다. 큰 물뱀 이무기로 시작해, 기다리고 여의주를 얻어야 하늘에 오른다. 서국의 용은 룽이라 한다. 이 이야기에서 당나라 궁정의 룽은 발톱이 셋이고, 옥좌에 딸려 있으며, 더 작은 것이었던 적이 없다. 미르는 한곳을 지킨다. 강 하나, 우물 하나, 바다 하나. 기록: 미르는 용을 뜻하는 옛 우리말로, 『훈몽자회』(1527)에 적혀 있다. 기록: 천 년 묵은 이무기는 용이 된다고도 하고, 용은 여의주를 지녀야 하늘에 오른다고도 한다. 기록: 당나라 거울의 용은 발톱이 셋이다. 발톱 다섯인 용이 황제의 것이 되는 것은 훨씬 뒤인 원나라 때다. 기록: 발톱 넷인 용은 후대 한국 왕실의 것이다. 창작: 칠 세기 이 땅의 용이 모두 발톱 넷이라는 것, 그리고 미르와 룽이 서로 다른 족속이라는 것.',
		arcKo:
			'미르한은 동해의 용왕이다. 닭미르는 우물가에 신라의 첫 왕비를 두고 간다. 사비미르는 사비 아래 백마강을 지킨다. 해의 수레는 미르 다섯이 끄는데, 다섯 모두 이 이야기가 시작되기 훨씬 전에는 이무기였다. 용녀는 아직 미르가 되지 못한 이무기다. 이야기가 끝난 뒤, 문무왕은 바다에 묻어 달라 하고, 푸르미르가 되어 서라벌을 지킨다.',
		aliases: ['Mir', 'mir', '미르', 'Mireu', 'Korean dragon', 'yeouiju', '여의주']
	},
	{
		id: 'musok',
		avatar: '/cpt_musok.jpg',
		crest: '/crest_musok.png',
		name: 'Musok',
		korean: '무속',
		hanja: '巫俗',
		entity: 'concept',
		conceptKind: 'belief',
		weight: 70,
		kingdom: 'other',
		groups: ['samhan', 'musokgods', 'musokvoices'],
		color: '#6b3a4a',
		title: 'The huts, beside the temples',
		tagline: 'The norm of the first book. The Old Gods, by the end of it.',
		quote: 'The knife stays on the wall. The temple does not own the wall.',
		nature:
			'The peninsula’s shamanism: mudang, knife, song, the mountain, the birth, the road west. A gut (Gŭt) works a Gȧap — a spiritual barrier between realms, always spelled Gȧap and said Gawp. It is not a peasant leftover waiting for a monk. In this century it is a religion with clients. Buddhism is the other one. They share cities. A king can fund a pagoda in the morning and send for a shaman before a gate opens. Nobody has to pick until Wonhyo, and even he does not make them pick. Deities in two bands: Hannim–Hwanung–Dangun above, and the three Class I realm keepers — Daebyul, Sobyul, Hallakgungi. Bari walked the road first; the Gukmu and Gesomun keep the crown’s mouth alive.',
		arc: 'Bari walked the road first. Every hut after her hangs her knife, whether or not the king believes in huts. Samsin is called for a birth. Kangrim and Haewonmek are what the road looks like when a death will not close. The kingdoms do not keep this the same way. Goguryeo has one Gukmu for the crown — the state shaman — and Yeon Gesomun, who kills a court, leaves her alive. Baekje has no single state shaman. Each great clan keeps its own, and the Buyeo royals keep theirs and actually ask. Silla puts the bone ranks in the temples and leaves the yards and the mountains to the huts. Tamla tells the whole chart and lends Sabi a reader Euija treats as theatre. Wonhyo does not burn any of this. The books call his union Ilsim. The road, which had the older word, calls it Hanmaum. A mountain spirit and a Buddha are two gates of one mind. After the wars, a conquered house can keep its shaman and still hear the drum. Over that same story the huts get quieter. Nobody issues a ban. People start saying the Old Gods, and they say it sideways, the way you name a room you have stopped entering. In the next book Kyun Hwon’s house still asks. After that house, the crown does not.',
		events: [
			{ label: 'Bari’s return is the first rite. The huts descend from it.' },
			{ year: 642, label: 'Yeon massacres Goguryeo’s court and spares the Gukmu.' },
			{ year: 661, label: 'Wonhyo turns back from Tang. One Mind begins, and it includes the huts.' },
			{ label: 'Mouths start saying the Old Gods. The huts are still standing.' },
			{ year: 900, label: 'Kyun Hwon’s house still sends for a mudang. The state faith is already Buddhist.' }
		],
		aliases: ['Musok', '무속', '巫俗', 'shamanism', 'the huts', 'mudang faith', 'the Old Gods', 'Old Gods']
	},
	{
		id: 'gap',
		name: 'Gȧap',
		korean: 'ᄀᆞᆸ',
		entity: 'concept',
		conceptKind: 'idea',
		ideaFaith: 'musok',
		ideaBook: 'kfa',
		weight: 55,
		kingdom: 'other',
		groups: ['musok'],
		color: '#6b3a4a',
		title: 'A spiritual barrier between realms',
		tagline: 'Always Gȧap. Pronounced Gawp. The wall a gut tries to cross or raise.',
		quote: 'The living and the dead do not share a road until someone cuts a Gȧap — or seals one.',
		nature:
			'Gȧap (ᄀᆞᆸ) is a spiritual barrier between realms. Spell it Gȧap every time — never Gap, never gap. Say it Gawp. A Gȧap is not a place on a map. It is the seal that keeps one court from bleeding into another: heaven from earth, the living world from the dead, birth from the early dead. More than one Gȧap stands at once. Gods raise the great ones. Shamans spend a gut trying to cross a Gȧap that is already there, or to erect a new one where the road is too open.',
		arc: 'Heaven–Earth King draws the first great seal when the two suns and two moons still share one road — the Heaven–Earth Gȧap. When he retires, Daebyul and Sobyul finish the border the flower wager left half-drawn: the Overworld–Underworld Gȧap between 이승 and 저승. Daebyul then raises two more seals on the warm side: the Human–Spirit Gȧap and the Human–Nature Gȧap. At a birth the mudang works a third kind. She tries to raise a Birth–Death Gȧap between Samsin and Gusamsin, so the life flower stays on the warm side and the early-dead road stays shut. A gut that fails leaves the house open. A gut that holds is a Gȧap the child never has to see.',
		events: [
			{ label: 'Heaven–Earth King raises the Heaven–Earth Gȧap while living and dead still share one road.' },
			{ label: 'Daebyul and Sobyul set the Overworld–Underworld Gȧap after the flower wager.' },
			{ label: 'At births, shamans attempt a Birth–Death Gȧap between Samsin and Gusamsin.' }
		],
		aliases: [
			'Gȧap',
			'Gap',
			'gap',
			'Gawp',
			'ᄀᆞᆸ',
			'the Gȧap',
			'spiritual barrier',
			'realm barrier'
		]
	},
	{
		id: 'gut',
		name: 'Gŭt',
		korean: '굿',
		entity: 'concept',
		conceptKind: 'idea',
		ideaFaith: 'musok',
		ideaBook: 'kfa',
		weight: 54,
		kingdom: 'other',
		groups: ['musok'],
		color: '#6b3a4a',
		title: 'A shamanic rite that works a Gȧap',
		tagline: 'Knife, drum, song. The mudang crosses a Gȧap — or tries to raise one.',
		quote: 'You do not pray at a Gȧap. You cut one, or you hold one.',
		nature:
			'Gŭt (굿) is the shamanic ritual of the huts. Spell it Gŭt. A mudang does not only call a god into the room. During the gut she works a Gȧap: she tries to cross a barrier that already stands between realms, or to erect a new Gȧap where the living and the dead, birth and early death, are too close. The knife, the drum, and the song are tools for that crossing. Fail, and the house stays open. Hold, and a Gȧap the family cannot see is what they paid for.',
		arc: 'Bari walked the road first; every gut after her hangs her knife. Samsin’s births and Kangrim’s fetches are what the roads look like when no mudang is holding the line. In Goguryeo the Gukmu keeps the crown’s gut. In Baekje each clan keeps its own. In Silla the yards and the mountains keep theirs while the bone ranks fund temples. A gut that only entertains is theatre. A gut that matters leaves a Gȧap standing when the drum stops.',
		events: [
			{ label: 'Bari’s return becomes the pattern every later gut descends from.' },
			{ label: 'A birth gut attempts a Birth–Death Gȧap between Samsin and Gusamsin.' },
			{ year: 642, label: 'Yeon spares the Gukmu — the crown’s mouth for the gut that holds Goguryeo’s Gȧaps.' }
		],
		aliases: ['Gŭt', 'Gut', 'gut', '굿', 'shamanic ritual', 'mudang rite', 'the gut']
	},
	{
		id: 'gap-heaven-earth',
		avatar: '/cpt_gap_heaven_earth.jpg',
		name: 'Heaven–Earth Gȧap',
		korean: '천지ᄀᆞᆸ',
		entity: 'concept',
		conceptKind: 'idea',
		ideaFaith: 'musok',
		ideaBook: 'kfa',
		weight: 53,
		kingdom: 'other',
		groups: ['gaps'],
		color: '#6b3a4a',
		title: 'The first great seal — raised by Heaven–Earth King',
		tagline: 'When two suns and two moons still shared one road, he cut heaven from earth.',
		nature:
			'The Heaven–Earth Gȧap is the barrier Heaven–Earth King raises while living spirits and people still walk the same road under two suns and two moons. Spell it Gȧap. It is the first of the named seals: heaven above, earth below, no longer one mixed court.',
		arc: 'Before the flower wager, before Daebyul takes the dead and Sobyul the living, the retired king’s earlier work is this Gȧap. Hannim stays above it. The Three Realms arrange themselves under it. Later guts remember the cut even when they cannot name the king who made it.',
		events: [
			{ label: 'Heaven–Earth King raises the Heaven–Earth Gȧap.' },
			{ label: 'He retires. The twins inherit living and dead beneath that seal.' }
		],
		aliases: [
			'Heaven–Earth Gȧap',
			'Heaven-Earth Gap',
			'Heaven Earth Gap',
			'천지ᄀᆞᆸ',
			'HEK’s Gȧap'
		]
	},
	{
		id: 'gap-over-under',
		avatar: '/cpt_gap_over_under.jpg',
		name: 'Overworld–Underworld Gȧap',
		korean: '이승저승ᄀᆞᆸ',
		entity: 'concept',
		conceptKind: 'idea',
		ideaFaith: 'musok',
		ideaBook: 'kfa',
		weight: 52,
		kingdom: 'other',
		groups: ['gaps'],
		color: '#6b3a4a',
		title: 'The border of 이승 and 저승 — set by Daebyul and Sobyul',
		tagline: 'After the flower wager, the brothers finish the wall between warm and cold.',
		nature:
			'The Overworld–Underworld Gȧap is the barrier between the Land of the Living (이승) and the Land of the Dead (저승). Spell it Gȧap. Daebyul and Sobyul raise it together after the flower wager splits their father’s charge: one keeps the warm side, one the cold, and the Gȧap is what stops the two courts from bleeding back into one road.',
		arc: 'Sobyul takes 이승 by a cheat and still cannot govern ghosts cleanly. Daebyul takes 저승 and makes the law below run clear. The Gȧap between them is the agreement neither brother says aloud. Kangrim and Haewonmek fetch across it. A gut that tries to cross it without leave is what gets a house talked about.',
		events: [
			{ label: 'The flower wager splits living and dead.' },
			{ label: 'Daebyul and Sobyul set the Overworld–Underworld Gȧap.' }
		],
		aliases: [
			'Overworld–Underworld Gȧap',
			'Overworld-Underworld Gap',
			'Living–Dead Gȧap',
			'이승저승ᄀᆞᆸ',
			'이승–저승 Gȧap'
		]
	},
	{
		id: 'gap-birth-death',
		avatar: '/cpt_gap_birth_death.jpg',
		name: 'Birth–Death Gȧap',
		korean: '생사ᄀᆞᆸ',
		entity: 'concept',
		conceptKind: 'idea',
		ideaFaith: 'musok',
		ideaBook: 'kfa',
		weight: 51,
		kingdom: 'other',
		groups: ['gaps'],
		color: '#6b3a4a',
		title: 'The seal between Samsin and Gusamsin — attempted at every birth',
		tagline: 'During the gut a shaman tries to raise it. Hold, and the life flower stays warm.',
		nature:
			'The Birth–Death Gȧap is the barrier a mudang tries to erect between Samsin (life and birth) and Gusamsin (the early dead). Spell it Gȧap. It is not a god’s finished wall. It is the work of a gut at a birth: keep the life flower on Samsin’s side, and keep Gusamsin’s road shut until fifteen.',
		arc: 'Heaven–Earth King once made the sisters grow one flower each. Samsin won birth; Gusamsin kept the children who never reach fifteen. Every later birth gut is a smaller echo of that cut. The shaman drums, knives, and sings to raise a Birth–Death Gȧap for this child, this house, this night. When it holds, the grandmothers say Samsin Halmang came. When it fails, Gusamsin Halmang already has a name.',
		events: [
			{ label: 'Heaven–Earth King names Samsin and Gusamsin after the flower contest.' },
			{ label: 'Birth guts attempt a Birth–Death Gȧap between them.' }
		],
		aliases: [
			'Birth–Death Gȧap',
			'Birth-Death Gap',
			'생사ᄀᆞᆸ',
			'Samsin–Gusamsin Gȧap'
		]
	},
	{
		id: 'gap-human-spirit',
		avatar: '/cpt_gap_human_spirit.jpg',
		name: 'Human–Spirit Gȧap',
		korean: '인령ᄀᆞᆸ',
		entity: 'concept',
		conceptKind: 'idea',
		ideaFaith: 'musok',
		ideaBook: 'kfa',
		weight: 50,
		kingdom: 'other',
		groups: ['gaps'],
		color: '#5a4a6b',
		title: 'People from spirits — raised by Daebyul',
		tagline: 'The dead stop walking the living road. Spell it Gȧap.',
		nature:
			'The Human–Spirit Gȧap is the barrier Daebyul raises so ordinary people and spirits no longer share one road. Spell it Gȧap. Before it, ghosts and neighbours could not be told apart. After it, the living yard is for the living, and the night road is for the dead.',
		arc: 'When Sobyul cannot quiet the talking dead among the living, Daebyul comes up and finishes the cut. The Human–Spirit Gȧap is that work. Kangrim and Haewonmek fetch across it. A gut that tries to open it without leave is what a village remembers.',
		events: [
			{ label: 'Daebyul raises the Human–Spirit Gȧap so spirits leave the living road.' }
		],
		aliases: [
			'Human–Spirit Gȧap',
			'Human-Spirit Gap',
			'인령ᄀᆞᆸ',
			'People–Spirit Gȧap'
		]
	},
	{
		id: 'gap-human-nature',
		avatar: '/cpt_gap_human_nature.jpg',
		name: 'Human–Nature Gȧap',
		korean: '인자연ᄀᆞᆸ',
		entity: 'concept',
		conceptKind: 'idea',
		ideaFaith: 'musok',
		ideaBook: 'kfa',
		weight: 49,
		kingdom: 'other',
		groups: ['gaps'],
		color: '#4a6b4a',
		title: 'People from speaking nature — raised by Daebyul',
		tagline: 'Trees, stones, and beasts fall quiet. Spell it Gȧap.',
		nature:
			'The Human–Nature Gȧap is the barrier Daebyul raises so the living world stops answering in human words. Spell it Gȧap. Before it, trees argued and stones warned. After it, nature keeps its own counsel, and people keep theirs.',
		arc: 'Sobyul begs help with the talking wilderness he cannot govern. Daebyul sets the Human–Nature Gȧap. The beasts go mute to human ears. The chronicle’s remaining speaking animals are the ones that crossed before the seal, or the ones a gut forces through it.',
		events: [
			{ label: 'Daebyul raises the Human–Nature Gȧap; the talking trees fall quiet.' }
		],
		aliases: [
			'Human–Nature Gȧap',
			'Human-Nature Gap',
			'인자연ᄀᆞᆸ',
			'People–Nature Gȧap'
		]
	},
	{
		id: 'ilsim',
		name: 'Ilsim',
		korean: '일심',
		hanja: '一心',
		entity: 'concept',
		conceptKind: 'idea',
		ideaFaith: 'buddhism',
		ideaBook: 'kfa',
		kingdom: 'silla',
		title: 'Wonhyo’s One Mind',
		tagline: 'One mind, two gates — the books say Ilsim, the road says Hanmaum.',
		quote: 'When the mind arises, all kinds of phenomena arise; when the mind ceases, the cave and the skull are no different.',
		nature:
			'Buddhism’s street doctrine, not a second faith. Wonhyo’s central teaching from the Awakening of Faith: a single undivided mind that opens as the Gate of True Suchness (진여문) and the Gate of Birth and Death (생멸문) — water and wave, same substance. Nirvana and samsara are not two countries. The method that rides on it is Hwajaeng (화쟁), the Harmonization of Disputes: empty and pure-consciousness schools are both right from different angles.',
		arc: 'In this chronicle Ilsim is the postwar glue, and it is a union, not a replacement. Musok and Buddhism have shared the peninsula the whole war. Wonhyo does not make the huts admit the temples were right. The books keep the Chinese word. The road, which still has the older tongue, says Hanmaum — 한마음, one heart, the native name. A mountain spirit and a Buddha, a clan shaman’s knife and a sutra, are two gates of that one heart. Baekje widows and Goguryeo marches can kneel under one Silla roof without admitting they were wrong about their dead. Munmu uses the street version; aristocratic temples keep the book version. Bidam died before he could preach it. Euija would have called it branding. Two centuries on, the street version has won the way a state faith wins. The huts are still standing. What the roads wait for is a man. The old gods, if you ask the narrator, are still watching — drafted, not gone.',
		events: [
			{ year: 661, label: 'Wonhyo’s skull-water awakening; he turns back from Tang and starts teaching One Mind in Silla.' },
			{ year: 668, label: 'After Pyongyang, Munmu leans on Ilsim to settle conquered subjects without another holy war.' },
			{ label: 'Hwajaeng — disputes harmonized; the street hears it as one source under many names.' }
		],
		aliases: [
			'Ilsim',
			'일심',
			'一心',
			'Hanmaum',
			'hanmaum',
			'한마음',
			'One Mind',
			'the One Mind',
			'Hwajaeng',
			'화쟁',
			'和諍',
			'Harmonization of Disputes',
			'Gate of True Suchness',
			'진여문',
			'Gate of Birth and Death',
			'생멸문'
		]
	},
	{
		id: 'buddhism',
		avatar: '/cpt_buddhism.jpg',
		crest: '/crest_monastic.png',
		name: 'Buddhism',
		korean: '불교',
		hanja: '佛敎',
		entity: 'concept',
		conceptKind: 'belief',
		weight: 60,
		kingdom: 'other',
		groups: ['cheonchuk', 'buddhistgods', 'buddhistvoices'],
		color: '#c4a35a',
		title: 'The new option, then the air',
		tagline: 'A pagoda beside the huts. A state faith by the next book.',
		quote: 'Your dead gods were never wrong. They were only unfinished.',
		nature:
			'The sutra faith. In the King for All it is already in the cities, and it is the progressive choice: the one a court can fund and a young man can join. Musok is still what the yards do. By the God King the sutra is the religion of the state. Key Names: the Buddha, Amitabha, and Miruk the future one. Ilsim is this faith’s street doctrine. Wonhyo teaches it. It is not a rival religion. Buphung opens the door; Bidam dies with the beads; Munmu sends the drum down the conquered roads.',
		arc: 'Kings raise pagodas in the morning and send for a shaman before a gate opens. That arrangement holds for most of the first book. Wonhyo is the one who takes the teaching out of the monastery. He calls it Ilsim. The road calls it Hanmaum. A mountain spirit and a Buddha are two gates of one mind, so a conquered house can keep its knife and still hear the drum. Two centuries on, that street version is the air. Temples are funded. People wait on Miruk. Kingmaker takes the sutra off the seal and sets the classics there. The pagodas stay up. The seal has moved.',
		events: [
			{ label: 'Present beside the huts. The new option, while Musok is still the norm.' },
			{ year: 661, label: 'Wonhyo turns back from Tang and starts teaching One Mind.' },
			{ year: 668, label: 'After the wars, Munmu sends the drum down the conquered roads.' },
			{ label: 'In the God King’s century it is the state religion. Mudang huts are still up.' },
			{ label: 'Kingmaker takes it off the seal. Confucianism is the state faith after that.' }
		],
		aliases: ['Buddhism', '불교', '佛敎']
	},
	{
		id: 'daoism',
		avatar: '/cpt_daoism.jpg',
		crest: '/crest_daoism.png',
		name: 'Daoism',
		korean: '도교',
		hanja: '道敎',
		entity: 'concept',
		conceptKind: 'belief',
		weight: 50,
		kingdom: 'other',
		groups: ['hwa', 'daoistgods', 'daoistvoices'],
		color: '#8a8a94',
		title: 'The Way Yeon tried to import',
		tagline: 'A Tang shelf. Yeon brings it against the monks. It does not hold.',
		quote: 'Starve the houses of prestige. The Way does not open Pyongyang.',
		nature:
			'Tang Daoism as a court tool: alchemy, the Way, the yin-yang plate, a faith you can put on a shelf beside the sutra. Deities in two bands: the Three Pure Ones — Primordial Lord, Treasure Lord, Way Lord — and beneath them the Jade Emperor’s desk. On the peninsula it is never the yard’s religion. Musok already owns the mountain. Buddhism already owns the city. Gesomun is the man who tries the import.',
		arc: 'Yeon Gesomun, after the banquet, tries to starve Goguryeo’s monk houses of prestige by bringing Tang Daoism into the capital. The policy is a fight with the temples, not a conversion of the marches. The Gukmu stays. The huts stay. When the brothers tear the kingdom, a monk opens what no army had opened, and the Way he imported does nothing to stop it. Later courts still know the plate. Nobody on this soil makes it the seal.',
		events: [
			{ year: 642, label: 'Yeon takes the capital and starts favouring Tang Daoism against the monk houses.' },
			{ label: 'The policy fails to prevent a monk from opening Pyongyang.' },
			{ label: 'The plate stays a Tang shelf. Musok and Buddhism keep the ground.' }
		],
		aliases: ['Daoism', 'Taoism', '도교', '道敎', 'the Way', 'Tang Daoism']
	},
	{
		id: 'confucianism',
		avatar: '/cpt_confucianism.jpg',
		crest: '/crest_confucianism.png',
		name: 'Confucianism',
		korean: '유교',
		hanja: '儒敎',
		entity: 'concept',
		conceptKind: 'belief',
		weight: 40,
		kingdom: 'other',
		groups: ['hwa', 'confucianvoices'],
		color: '#c9a06a',
		title: 'The seal after the sutra',
		tagline: 'Kingmaker puts it on the state. Breaking watches it crack.',
		nature:
			'The classics as a state faith — no pantheon of its own. In the early books it is how certain men live. Yushin stands in a yard and calls it duty. The crown is still praying somewhere else.',
		arc: 'Kingmaker makes the swap official. State Buddhism comes off the seal. Confucianism goes on. The examinations, the rites, the way a house is ranked: that is the religion of the state now. Breaking inherits the seal and finds it cracking. In those same years Christianity starts to be heard, and the Confucian state still punishes the hearing.',
		events: [
			{ label: 'Kingmaker. State Buddhism is officially replaced by Confucianism.' },
			{ label: 'Breaking. The Confucian state is still the state, and it is failing.' }
		],
		aliases: ['Confucianism', '유교', '儒敎', 'state Confucianism']
	},
	{
		id: 'chundo',
		avatar: '/cpt_chundo.jpg',
		crest: '/crest_chundo.png',
		name: 'Chundo',
		korean: '천도',
		hanja: '天道',
		entity: 'concept',
		conceptKind: 'belief',
		weight: 35,
		kingdom: 'other',
		groups: ['samhan', 'chundovoices'],
		color: '#6a8a4a',
		title: 'Eastern Learning, then the Way of Heaven',
		tagline: 'A dead teacher’s name in the counties. Cheondogyo after the split.',
		quote: 'Man is Heaven. The magistrate is not.',
		nature:
			'The peninsula’s own late faith. It starts as Donghak — Eastern Learning — against the West and against a magistrate who will not clear a teacher’s name. Choe Je-u receives it; Jeon Bong-jun rises on his name. It is not a party platform. It is a county religion with a rising attached. After the war the teaching splits: one remnant asks for the annexation; the other takes the name Cheondogyo in 1905 and waits for a later book.',
		arc: 'Choe Je-u is executed in 1864. Thirty winters later his followers petition to clear him, and the same spring Jeon Bong-jun rises at Gobu. The first march takes Jeonju and accepts a truce. China comes for the peasants. Japan comes for China. The second rising breaks at Ugeumchi. Jeon dies in 1895. The teaching does not. In 1905 the half that will not side with Japan takes the name Cheondogyo — the Way of Heaven. March First is not Breaking’s business. That half waits for the next book.',
		events: [
			{ year: 1860, label: 'Choe Je-u receives the teaching. The counties will call it Donghak.' },
			{ year: 1864, label: 'Choe is executed. His name becomes the crime.' },
			{ year: 1894, label: 'Jeon Bong-jun rises at Gobu. Jeonju falls, then the truce, then Ugeumchi.' },
			{ year: 1905, label: 'The other half takes the name Cheondogyo. March First waits.' }
		],
		aliases: [
			'Chundo',
			'Cheondo',
			'Cheondogyo',
			'천도',
			'천도교',
			'天道',
			'天道敎',
			'Donghak',
			'동학',
			'東學',
			'Eastern Learning',
			'the Way of Heaven'
		]
	},
	{
		id: 'christianity',
		avatar: '/cpt_christianity.jpg',
		crest: '/crest_christianity.png',
		name: 'Christianity',
		korean: '기독교',
		hanja: '基督敎',
		entity: 'concept',
		conceptKind: 'belief',
		weight: 30,
		kingdom: 'other',
		groups: ['bullim', 'christiangods', 'christianvoices'],
		color: '#d8b24a',
		title: 'The faith under a cracking state',
		tagline: 'Heard, and punished, while the classics still hold the seal. A Quaker is the man of the last book.',
		nature:
			'A late arrival. The three kingdoms, the God King, and the seal Kingmaker sets do not have it. It comes in Breaking, while state Confucianism is already failing, and the state still treats the new faith as a crime. The Trinity — God, Holy Spirit, Jesus Christ — is the pantheon. Ham Seok-heon is the Samhan mouth Seed keeps.',
		arc: 'Breaking is the first book in which Christian mouths are part of the weather. They are few. They are punished. The Confucian seal is still on the paper, and the paper is tearing. The book after that belongs to one of them. Ham Seok-heon spends his youth with a Bible that does not require a building. In 1962 he meets the Friends. He calls himself a Quaker. Seed is his life. The seed’s voice is a Christian voice, spoken from a desk, with no pulpit and no seal.',
		events: [
			{ label: 'Breaking. Christianity appears. The cracking Confucian state persecutes it.' },
			{ year: 1962, label: 'Ham Seok-heon meets the Friends. He will call himself a Quaker.' },
			{ year: 1970, label: 'He founds the seed’s voice. The man of Seed is a Quaker Christian.' }
		],
		aliases: ['Christianity', '기독교', '基督敎', 'Quaker', '퀘이커']
	},
	{
		id: 'greatheroes',
		avatar: '/cpt_greatheroes_relief.jpg',
		historical: true,
		name: 'The Great Heroes of Goguryeo',
		korean: '고구려 영웅',
		entity: 'group',
		kingdom: 'goguryeo',
		title: 'The defenders in the Hall of Heroes',
		tagline: 'The short list of men who stopped an empire at the Liao.',
		arc: 'Goguryeo’s self-image in five or six names — Gwanggeto who expanded it, Ulchi Munduk who drowned the West at the Great River, the nameless Guardian of Ansi who held his wall against Taizong. Yeon Gesomun spends his life auditioning for the list and Namseng inherits a kingdom that believes the list will always be added to.',
		events: [
			{ year: 612, label: 'Ulchi Munduk destroys the West at the Great River.' },
			{ year: 645, label: 'The Guardian of Ansi is added after holding his wall.' }
		],
		aliases: ['Great Heroes of Goguryeo', 'The Great Heroes of Goguryeo', 'Great Heroes', '고구려 영웅']
	},
	{
		id: 'crowblades',
		avatar: '/cpt_crowblades.jpg',
		name: 'The Crow Blades',
		korean: '오도',
		hanja: '烏刀',
		entity: 'group',
		kingdom: 'goguryeo',
		title: 'Four cardinal blades and the Grand Commander Blade',
		tagline: 'Named Goguryeo swords — objects on the Objects shelf, not an idea.',
		arc: 'Four directional 대가 each carry a crow-stamped blade — Southern, Northern, Eastern, Western — and the Grand Commander (막리지) carries the office blade, the 막리지검. Yeon Gesomun walks into the banquet of 642 with the Eastern Crow Blade already on his hip. He takes the other three crows and the Grand Commander Blade; he straps five named swords. The wiki keeps each blade as a sword. This group is only the set.',
		events: [{ year: 642, label: 'The four taken blades join the Eastern Crow Blade on Gesomun’s spine.' }],
		aliases: [
			'Crow Blades',
			'The Crow Blades',
			'사방 오도',
			'고구려 오도',
			'Five Blades',
			'The Five Blades',
			'오검',
			'五劍'
		]
	},
	{
		id: 'sillatang',
		avatar: '/cpt_sillatang.jpg',
		name: 'The Silla–Western Alliance',
		korean: '나당연합',
		hanja: '羅唐同盟',
		entity: 'concept',
		conceptKind: 'alliance',
		kingdom: 'other',
		born: 648,
		died: 676,
		title: 'The bargain that unified Samhan',
		tagline: 'The alliance that destroyed two kingdoms, then had to be destroyed itself.',
		arc: 'Chunchu’s masterpiece and the charge his enemies never stop levelling at him. It ends Baekje in 660 and Goguryeo in 668, and then requires an eight-year war to expel the ally from the peninsula it was invited onto.',
		events: [
			{ year: 648, label: 'Sealed by Chunchu and Emperor Taizong.' },
			{ year: 660, label: 'Baekje falls.' },
			{ year: 668, label: 'Goguryeo falls.' },
			{ year: 676, label: 'Silla expels the West.' }
		],
		aliases: ['Silla-Tang alliance', 'Silla–Tang alliance', 'Chunchu Army']
	},
	{
		id: 'era-early',
		name: 'Early Age',
		korean: '상고',
		hanja: '上古',
		entity: 'concept',
		conceptKind: 'era',
		kingdom: 'other',
		born: -400,
		died: -108,
		title: 'Before the commanderies',
		tagline: 'One old story, and a lot of room.',
		nature: 'The map’s first age. Old Joseon, and the peoples the later crowns will claim as grandfathers. No Samhan yet. No bone rank. A sky and a river.',
		arc: 'The peninsula is still one story people tell about the beginning. The three kingdoms have not been born. Then the commanderies arrive, and the age is over.',
		events: [
			{ year: -400, label: 'The map opens here.' },
			{ year: -108, label: 'The commanderies come. The age ends.' }
		],
		aliases: ['Early Age', '상고시대', '上古時代']
	},
	{
		id: 'era-proto',
		name: 'Proto-Samhan',
		korean: '원삼국',
		hanja: '原三國',
		entity: 'concept',
		conceptKind: 'era',
		kingdom: 'other',
		born: -108,
		died: 313,
		title: 'The three, still small',
		tagline: 'The kingdoms are born. The middle of the peninsula belongs to someone else.',
		nature: 'Han commanderies sit in the middle like a hand on a table. Goguryeo grows in the north. Baekje and Silla are young courts with long futures.',
		arc: 'This is the age of almost. The three are founded, and none of them can yet call the peninsula theirs. In 313 the north pushes the commanderies out. After that, the three are the story.',
		events: [
			{ year: -108, label: 'Commanderies planted in the middle.' },
			{ year: -57, label: 'Silla is founded, the legend says, under a white horse and an egg.' },
			{ year: -37, label: 'Goguryeo is founded at Jolbon.' },
			{ year: -18, label: 'Baekje is founded at Wirye.' },
			{ year: 313, label: 'The commanderies are pushed out. The age ends.' }
		],
		aliases: ['Proto-Samhan', 'Proto-Three Kingdoms', '원삼국시대', '原三國時代']
	},
	{
		id: 'era-baekje',
		avatar: '/cpt_era_baekje.jpg',
		name: 'Baekje Hegemony',
		korean: '백제 패권',
		hanja: '百濟霸權',
		entity: 'concept',
		conceptKind: 'era',
		kingdom: 'baekje',
		born: 346,
		died: 375,
		title: 'The south gives the orders',
		tagline: 'For one generation, Baekje is the senior.',
		nature: 'A rich court, busy sea lanes, and a north that has not yet answered. The other two arrange themselves around Hansung.',
		arc: 'Gunchogo’s years. Baekje is the kingdom the other two have to watch. At Pyongyang a stray arrow kills a Goguryeo king, and for a little while the south believes this is how the world stays. Then the north remembers.',
		events: [
			{ year: 346, label: 'Baekje’s senior years open.' },
			{ year: 371, label: 'At Pyongyang, Goguryeo’s king dies by a stray arrow.' },
			{ year: 375, label: 'The senior years end.' }
		],
		aliases: ['Baekje hegemony', '백제 패권', '百濟霸權']
	},
	{
		id: 'era-goguryeo',
		avatar: '/cpt_era_goguryeo.jpg',
		name: 'Goguryeo Hegemony',
		korean: '고구려 패권',
		hanja: '高句麗霸權',
		entity: 'concept',
		conceptKind: 'era',
		kingdom: 'goguryeo',
		born: 391,
		died: 491,
		title: 'The north writes the list',
		tagline: 'A century in which the other two arrange themselves around Goguryeo.',
		nature: 'Gwanggaeto and Jangsu. Fortresses, a stele, a rescue that comes with a bill, and a Baekje king dead at the foot of his own mountain.',
		arc: 'The Great King expands until the stone runs out of room, and his son keeps the seniority after him. Silla pays in princes. In 475 Hansung falls, Gaero dies, and Baekje’s court moves south because it has to call somewhere home. When Jangsu dies, the senior years die with him.',
		events: [
			{ year: 391, label: 'Gwanggaeto takes the throne. The senior years open.' },
			{ year: 400, label: 'Silla is rescued, and pays in princes.' },
			{ year: 475, label: 'Hansung falls. Gaero is killed below the mountain.' },
			{ year: 491, label: 'Jangsu dies. The senior years end.' }
		],
		aliases: ['Goguryeo hegemony', 'Goryeo hegemony', '고구려 패권', '高句麗霸權']
	},
	{
		id: 'era-gaya',
		name: 'Gaya Renaissance',
		korean: '가야 중흥',
		hanja: '加耶中興',
		entity: 'concept',
		conceptKind: 'era',
		kingdom: 'gaya',
		born: 491,
		died: 551,
		title: 'The iron league sings once more',
		tagline: 'Between two hegemonies, the smallest crowns have their golden afternoon.',
		nature: 'Daegaya at Goryeong leads the league. Iron, envoys, crowns shaped like grass in bloom, mounds on the ridgeline, and a twelve-stringed zither made to hold a dozen statelets in one song.',
		arc: 'Goguryeo’s blow of 400 broke Golden Gaya by the sea. A century later the league rises again inland, round Great Gaya. Haji sends an envoy across the sea to the Southern Qi court and comes home with a general’s title. Gaya spears stand beside Baekje’s against the north. A Gaya king asks Silla for a bride. King Gasil has a zither made, and Ureuk writes twelve songs for it, each named for a place in the league. Then the two great neighbours begin to take the statelets one by one, and Ureuk carries his zither to Silla.',
		events: [
			{ year: 479, label: 'Haji of Gara sends an envoy to Southern Qi and is named a general (Nan Qi shu).' },
			{ year: 481, label: 'Gaya and Baekje troops march to save Silla from Goguryeo (Samguk Sagi).' },
			{ year: 522, label: 'The Gaya king asks Silla for a bride, and is given one (Samguk Sagi).' },
			{ year: 532, label: 'Golden Gaya by the sea gives itself up to Silla.' },
			{ year: 551, label: 'Ureuk takes the gayageum to Silla. Silla takes the Han.' }
		],
		aliases: ['Gaya Renaissance', '가야 중흥', 'late Gaya league', '후기 가야 연맹', '加耶中興']
	},
	{
		id: 'era-silla',
		avatar: '/cpt_era_silla.jpg',
		name: 'Silla Hegemony',
		korean: '신라 패권',
		hanja: '新羅霸權',
		entity: 'concept',
		conceptKind: 'era',
		kingdom: 'silla',
		born: 551,
		died: 576,
		title: 'The smallest, for a generation',
		tagline: 'Silla spends one reign as the senior, and pays for it in a friend.',
		nature: 'The Cloud King. The Han, a Baekje bride, four stones, and Gaya finished in the same years. Love, used as a border.',
		arc: 'Jinhung takes the Han with King Sung, marries Sung’s daughter, and calls the year in her rooms a peace. Then he orders the man killed. Gaya goes the same way the river went. Four stones say how far the border moved. When he dies, nobody is senior anymore.',
		events: [
			{ year: 551, label: 'Bald Mountain. The Han. He marries Sung’s daughter.' },
			{ year: 554, label: 'Gwansan. King Sung is killed.' },
			{ year: 562, label: 'Great Gaya falls.' },
			{ year: 576, label: 'Jinhung dies. The senior years end.' }
		],
		aliases: ['Silla hegemony', '신라 패권', '新羅霸權']
	},
	{
		id: 'era-three',
		name: 'Three Kingdoms',
		korean: '삼국 시대',
		hanja: '三國時代',
		entity: 'concept',
		conceptKind: 'era',
		kingdom: 'other',
		born: 576,
		died: 632,
		title: 'A long peerage',
		tagline: 'No one is senior. That is the whole era.',
		nature: 'Silla has the Han and the stones, and still cannot win alone. Baekje keeps its pride at Sabi. Goguryeo is the wall the West keeps walking into.',
		arc: 'The three are three. The living war has not started. Daeya will start it.',
		events: [
			{ year: 576, label: 'The peer years open.' },
			{ year: 612, label: 'The West dies at the Salsu.' },
			{ year: 642, label: 'Daeya falls. The peer years end.' }
		],
		aliases: ['Three Kingdoms', 'Three Kingdoms period', '삼국 시대', '三國時代']
	},
	{
		id: 'era-wars',
		name: 'Unification Wars',
		korean: '통일 전쟁',
		hanja: '統一戰爭',
		entity: 'concept',
		conceptKind: 'era',
		kingdom: 'other',
		born: 632,
		died: 676,
		title: 'The war the book is about',
		tagline: 'From the queen’s crown to the Final Ford.',
		nature: 'Alliances pick sides. Baekje falls. Goguryeo falls. Then Silla turns on the West that helped, and the peninsula below the Daedong is one crown.',
		arc: 'Daeya opens it. Everybody loses something before it is done. Sabi in 660. Pyongyang in 668. In 676 the West is pushed back to Liaodong, and the book’s war is over.',
		events: [
			{ year: 632, label: 'Seondeok is crowned. The story opens.' },
			{ year: 642, label: 'Daeya falls. The war opens.' },
			{ year: 660, label: 'Sabi falls.' },
			{ year: 668, label: 'Pyongyang falls.' },
			{ year: 676, label: 'Final Ford. The West pulls back.' }
		],
		aliases: ['Unification Wars', 'the living war', '통일 전쟁', '統一戰爭']
	},
	{
		id: 'era-northsouth',
		name: 'Northern and Southern',
		korean: '남북국',
		hanja: '南北國',
		entity: 'concept',
		conceptKind: 'era',
		kingdom: 'other',
		born: 676,
		died: 800,
		title: 'Two crowns, one peninsula',
		tagline: 'Silla in the south. A Goguryeo sentence, still walking, in the north.',
		nature: 'The map stops calling this a war. Silla learns how to be large. In the millet, the shard of the old crown becomes Balhae. The West calls the north a kingdom.',
		arc: 'After the Final Ford the peninsula is two stories that have agreed to share a border. Balhae rises in 698. The balance holds past the edge of the chronicle.',
		events: [
			{ year: 676, label: 'The age opens, south of the Daedong.' },
			{ year: 698, label: 'Balhae rises.' },
			{ year: 800, label: 'The map’s last era ends. The balance does not.' }
		],
		aliases: ['Northern and Southern', 'Northern and Southern States', '남북국', '南北國時代']
	},
	{
		id: 'alliance-iron',
		name: 'Alliance of Iron',
		korean: '철의 동맹',
		hanja: '鐵盟',
		entity: 'concept',
		conceptKind: 'alliance',
		kingdom: 'other',
		born: 400,
		died: 433,
		title: 'Goguryeo and Silla',
		tagline: 'A rescue with a master attached.',
		nature: 'Goguryeo comes south because Silla asked. Baekje and Wa are in the yard. The rent is princes. Silla is the subject. The north is the master.',
		arc: 'In 400 the Great King rides down and clears the yard. He takes two princes as rent. One goes north. One goes to Wa as a prize. The boy left behind is there to remember. For a generation Silla is the younger of the two who asked: courtesy, hostages, a boot in the yard. It lasts until the brothers are fetched home and Silla marries the other way.',
		events: [
			{ year: 400, label: 'Gwanggaeto rescues Silla from Baekje and Wa. Two princes as rent.' },
			{ year: 418, label: 'Jesang brings the brothers home. The subject starts to stand up.' },
			{ year: 433, label: 'Silla turns to Baekje. The iron is finished.' }
		],
		aliases: [
			'Alliance of Iron',
			'Goryeo–Silla Alliance',
			'Goguryeo–Silla Alliance',
			'Goryeo-Silla Alliance of Iron',
			'철의 동맹',
			'鐵盟'
		]
	},
	{
		id: 'alliance-love',
		name: 'Alliance of Love',
		korean: '사랑의 동맹',
		hanja: '羅濟同盟',
		entity: 'concept',
		conceptKind: 'alliance',
		kingdom: 'other',
		born: 433,
		died: 554,
		title: 'Baekje and Silla, for the Han',
		tagline: 'It begins with a wedding and ends with one.',
		nature: 'Baekje and Silla, turned the same way, against Goguryeo, for the river in the middle. Silla does a war the way it does a marriage.',
		arc: 'It opens when the houses marry and agree to take the Han together. For a century the two courts face the same way. It closes on the last of those weddings. After Bald Mountain, King Sung gives his daughter to King Jinhung and calls the year in her rooms a peace. Then Silla’s flags are on the river he thought they were sharing. He marches. He dies at Gwansan. She keeps the lamp where they left it.',
		events: [
			{ year: 433, label: 'A wedding. The two courts turn toward the Han.' },
			{ year: 551, label: 'Bald Mountain. They take the river. King Sung gives his daughter — the last wedding.' },
			{ year: 553, label: 'Silla keeps the Han.' },
			{ year: 554, label: 'Gwansan. The marriage is the bill. The alliance is over.' }
		],
		aliases: [
			'Alliance of Love',
			'Baekje–Silla Alliance',
			'Baekje-Silla Alliance of Love',
			'Naje alliance',
			'나제동맹',
			'羅濟同盟',
			'사랑의 동맹'
		]
	},
	{
		id: 'alliance-blood',
		name: 'Alliance of Blood',
		korean: '피의 동맹',
		hanja: '血盟',
		entity: 'concept',
		conceptKind: 'alliance',
		kingdom: 'other',
		born: 642,
		died: 668,
		title: 'Baekje and Goryeo, against Silla',
		tagline: 'One father’s sons, on the same side at last.',
		nature: 'The age says Goryeo. Yeon says Goguryeo. Both crowns come out of Buyeo: one got the hall, one got the road. The wine-table joke is the treaty.',
		arc: 'Goguryeo and Baekje are one father’s sons. Neither had forgiven the other. Then they had Silla. Euija is the one who thinks of it. In 642 he makes peace with the north, and they move together to cut Silla’s road to court. The West answers with an alliance of its own. Blood holds until there is no second son left to drink with.',
		events: [
			{ year: 642, label: 'Peace and friendship. They cut at Silla’s road.' },
			{ year: 660, label: 'Sabi falls. One son is gone.' },
			{ year: 668, label: 'Pyongyang falls. The joke is over.' }
		],
		aliases: [
			'Alliance of Blood',
			'Baekje–Goryeo Alliance',
			'Baekje–Goguryeo Alliance',
			'Baekje-Goryeo Alliance of Blood',
			'피의 동맹',
			'血盟'
		]
	},
	{
		id: 'eightclans',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/org_eightclans.jpg?v=1794205161823',
		name: 'The Eight Great Clans',
		korean: '대성팔족',
		hanja: '大姓八族',
		entity: 'organization',
		kingdom: 'baekje',
		title: 'The noble houses of Baekje',
		tagline: 'Eight families who own the king by owning his sons’ mothers.',
		ideology: 'Clan oligarchy',
		ideologyNote: 'Aristocratic veto politics — eight houses as a constitution of no.',
		arc: 'Jinmo, Satek, Yunbi, Mokli, Hae, Bek, Guk, Ahn — the houses that make Baekje’s kings and, through the Ministers’ Assembly on Deer Rock, unmake them. Their chart lives in the Assembly chamber, not as a separate parliament: eight benches facing the Buyeo throne across an aisle. Euija breaks the houses in 655 by seating forty-one of his own sons in their chairs.',
		events: [
			{ year: 632, label: 'Minister Satek’s house holds both the queen and the Prime Minister.' },
			{ year: 655, label: 'Euija purges the Assembly and installs his sons.' }
		],
		orgChart: [
			{ id: 'euija', role: 'Buyeo throne', reportsTo: null },
			{ id: 'clan-satek', role: '사택', reportsTo: 'euija' },
			{ id: 'clan-jinmo', role: '진모', reportsTo: 'euija' },
			{ id: 'clan-yunbi', role: '연비', reportsTo: 'euija' },
			{ id: 'clan-mokli', role: '목리', reportsTo: 'euija' },
			{ id: 'clan-hae', role: '해', reportsTo: 'euija' },
			{ id: 'clan-baek', role: '백', reportsTo: 'euija' },
			{ id: 'clan-guk', role: '국', reportsTo: 'euija' },
			{ id: 'clan-ahn', role: '안', reportsTo: 'euija' }
		],
		aliases: ['Eight Great Clans']
	},
	{
		id: 'ministersassembly',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/org_ministersassembly.jpg?v=1794205163723',
		name: 'The Ministers’ Assembly',
		korean: '정사암회의',
		hanja: '政事巖會議',
		entity: 'organization',
		kingdom: 'baekje',
		title: 'Baekje’s majority cabinet on Deer Rock',
		tagline: 'Eight 좌평 four-and-four beside the aisle, eight 달솔 four-and-four on the outer benches — Prime Minister on the aisle, King at the helm.',
		nature: 'Votes bought in pieces over lunch. Faster than Surabol’s unanimity, uglier, and proud of both. Deer Rock (정사암) sweats before a good decision — or before brine.',
		arc: 'Baekje’s Ministers’ Assembly settles by majority at Deer Rock: 좌평 and 달솔 count sleeves; the 상좌평 names the inevitable. Unlike Silla’s Harmony Council, a plurality of houses is enough — which is why street fights and harbour berths are politics by other means. Euija later packs the rock with his own sons and discovers a court with no rivals has no one left to tell him no.',
		events: [
			{ year: 632, label: 'Minister Satek holds queen and Prime Minister (상좌평).' },
			{ year: 655, label: 'Euija purges the Assembly and installs his sons.' }
		],
		orgChart: [
			{ id: 'euija', role: 'King · helm', reportsTo: null },
			{ id: 'ministersatek', role: '상좌평 · Prime Minister', reportsTo: 'euija' },
			{ id: '_senior-1', role: '좌평 · Senior', reportsTo: 'ministersatek' },
			{ id: '_senior-2', role: '좌평 · Senior', reportsTo: 'ministersatek' },
			{ id: '_senior-3', role: '좌평 · Senior', reportsTo: 'ministersatek' },
			{ id: '_senior-4', role: '좌평 · Senior', reportsTo: 'ministersatek' },
			{ id: '_senior-5', role: '좌평 · Senior', reportsTo: 'ministersatek' },
			{ id: '_senior-6', role: '좌평 · Senior', reportsTo: 'ministersatek' },
			{ id: '_senior-7', role: '좌평 · Senior', reportsTo: 'ministersatek' },
			{ id: '_senior-8', role: '좌평 · Senior', reportsTo: 'ministersatek' },
			{ id: '_junior-1', role: '달솔 · Junior', reportsTo: 'ministersatek' },
			{ id: '_junior-2', role: '달솔 · Junior', reportsTo: 'ministersatek' },
			{ id: '_junior-3', role: '달솔 · Junior', reportsTo: 'ministersatek' },
			{ id: '_junior-4', role: '달솔 · Junior', reportsTo: 'ministersatek' },
			{ id: '_junior-5', role: '달솔 · Junior', reportsTo: 'ministersatek' },
			{ id: '_junior-6', role: '달솔 · Junior', reportsTo: 'ministersatek' },
			{ id: '_junior-7', role: '달솔 · Junior', reportsTo: 'ministersatek' },
			{ id: '_junior-8', role: '달솔 · Junior', reportsTo: 'ministersatek' }
		],
		aliases: [
			'Ministers’ Assembly',
			'정사암회의',
			'Deer Rock Assembly',
			'Senior Ministers',
			'좌평',
			'Junior Ministers',
			'달솔',
			'Prime Minister',
			'상좌평'
		]
	},
	{
		id: 'royalguilds',
		name: 'The Royal Guilds',
		korean: '궁중공방',
		hanja: '宮中工房',
		entity: 'organization',
		kingdom: 'baekje',
		title: 'The makers of Baekje',
		tagline: 'Six royal guilds, one family’s monopoly: the swords, bronzes, tiles, temples, silks and paintings the whole sea wants and only Baekje can make.',
		ideology: 'Craft as statecraft',
		ideologyNote: 'Think of the chaebol of modern Korea, or the fame of Japanese craftsmanship today. A handful of houses hold the trade, the court backs them, and the name on the work is worth more than the work.',
		nature: 'Baekje’s superpower is its hands. The Royal Guilds are a ladder of workshops under the palace at Sabi, from the boy who sweeps the forge floor to the guildmaster (공장, 工匠) whose mark goes on the king’s gifts. There are six: the Sword Guild, the Founders, the Tile Masters, the Builders, the Silk Guild and the Painters. Each keeps its own secrets (the temper, the glaze, the joint without a nail) and sells them to no one. Like the chaebol, they are an oligopoly with royal backing: high craft and fine art at once, a few houses that own the trade, the court’s money behind them and the court’s door open to them.\n\nThey are also the one part of Baekje the royal Buyeo house truly holds. Everywhere else the king must bargain with the Eight Great Clans: for land, for soldiers, for the vote on Deer Rock. The guilds answer to the palace alone. Their masters are commoners and foreigners’ grandsons, raised by the king and owing the clans nothing, and their work is the gift no clan can give. Baekje lends its masters abroad the way Silla lends hostages. They build the temples of Yamato and the tallest pagoda in Silla, and they come home richer than ministers.',
		arc: 'Record: the Zhou Shu (636) lists Baekje’s twenty-two offices, among them departments of wood (木部), of blades (刀部), of silk (綢部) and of works (司空部). The Nihon Shoki says that in 588 Baekje sent Yamato temple carpenters, a master founder (노반박사 백매순), four tile masters and a painter (백가), who built Asuka-dera; in 463 a Baekje painter, Insaraa, and in 403 a seamstress, Jinmojin, had gone the same way. The Samguk Yusa says the Baekje master Abiji led two hundred workmen raising Silla’s nine-storey pagoda at Hwangnyong Temple in 645. The stone pagoda of Mireuksa (639), the gilt-bronze incense burner found at Neungsan-ri, the patterned tiles of Oe-ri and the Seven-Branched Sword kept at Isonokami are their kind of work.\n\nInvention: the chronicle gathers these offices into six guilds under one name, gives each a guildmaster in the 650s, makes them the crown’s own estate against the Eight Clans, and says who made what. Silla’s Gu Jincheon learns what he can from their masters, and Silla’s greatest pagoda is a Baekje pagoda.',
		events: [
			{ year: 369, label: 'The Sword Guild forges the Seven-Branched Sword for the king of Wa.' },
			{ year: 588, label: 'Temple carpenters, a founder, tile masters and a painter sail to Yamato.' },
			{ year: 639, label: 'The stone pagoda of Mireuksa rises for King Mu.' },
			{ year: 645, label: 'Abiji and two hundred workmen raise Hwangnyong’s nine storeys for Silla.' },
			{ year: 660, label: 'Sabi falls; the masters are carried off to the conquerors’ workshops, or bury their work in the mud.' }
		],
		orgChart: [
			{ id: 'euija', role: 'King · patron and owner', reportsTo: null },
			{ id: 'guild-sword', role: '도부 · Sword Guild', reportsTo: 'euija' },
			{ id: 'guild-founders', role: '노반 · Founders’ Guild', reportsTo: 'euija' },
			{ id: 'guild-tile', role: '와박사 · Tile Masters', reportsTo: 'euija' },
			{ id: 'guild-builders', role: '사공부 · Builders’ Guild', reportsTo: 'euija' },
			{ id: 'guild-silk', role: '주부 · Silk Guild', reportsTo: 'euija' },
			{ id: 'guild-painters', role: '화부 · Painters’ Guild', reportsTo: 'euija' },
			{ id: 'gwangmo', role: '공장 · Sword Guild', reportsTo: 'guild-sword' },
			{ id: 'baekyeonsu', role: '공장 · Founders', reportsTo: 'guild-founders' },
			{ id: 'manamun', role: '공장 · Tile Masters', reportsTo: 'guild-tile' },
			{ id: 'abiji', role: '공장 · Builders', reportsTo: 'guild-builders' },
			{ id: 'mojin', role: '공장 · Silk Guild', reportsTo: 'guild-silk' },
			{ id: 'insa', role: '공장 · Painters', reportsTo: 'guild-painters' }
		],
		aliases: ['Royal Guilds', 'the Royal Guilds', 'Gongbang', '공방', '궁중공방', 'Gongjang', '공장', '工匠', 'guildmasters', 'Baekje guilds', 'the guilds']
	},
	{
		id: 'guild-sword',
		name: 'The Sword Guild',
		korean: '도부',
		hanja: '刀部',
		entity: 'organization',
		kingdom: 'baekje',
		color: '#8f9aa6',
		title: 'Royal Guild of blades and armour',
		tagline: 'Iron folded a hundred times. Gold hammered into the line.',
		nature: 'The oldest and proudest of the six. The Sword Guild makes the king’s blades and the gifts that blades become: ring-pommel swords with dragons and phoenixes in the ring, armour of laced scales, the iron that goes abroad as a treaty. Its boast is in the Seven-Branched Sword’s own words, 百練, a hundred times forged. Its forges stand below Busosan, where the river cools the quench.',
		arc: 'Record: a department of blades (刀部) is among Baekje’s twenty-two offices in the Zhou Shu. The Seven-Branched Sword, inscribed as made of hundred-times-forged iron in 369 for the king of Wa, survives at Isonokami Shrine; King Muryeong’s dragon-and-phoenix ring sword survives from his tomb. Invention: that one guild made both, and that its master in the 650s is Gwangmo.',
		events: [
			{ year: 369, label: 'Forges the Seven-Branched Sword for the king of Wa.' },
			{ year: 525, label: 'The dragon-and-phoenix ring sword goes into King Muryeong’s tomb. The chronicle’s Phoenix blade is its twin.' },
			{ year: 660, label: 'Gwangmo re-hilts the Phoenix blade for Gyebek before Hwangsan.' }
		],
		orgChart: [
			{ id: 'euija', role: 'King', reportsTo: null },
			{ id: 'gwangmo', role: '공장 · Guildmaster', reportsTo: 'euija' }
		],
		aliases: ['Sword Guild', 'the Sword Guild', '도부', '刀部', 'Baekje Sword Guild', 'department of blades']
	},
	{
		id: 'guild-founders',
		name: 'The Founders’ Guild',
		korean: '노반',
		hanja: '鑪盤',
		entity: 'organization',
		kingdom: 'baekje',
		color: '#b08d3a',
		title: 'Royal Guild of bronze and gold',
		tagline: 'They cast the mountain of the immortals in one pour.',
		nature: 'Casters of bronze and workers of gold: temple bells, the finials of pagodas (노반, the dish at a pagoda’s top, gives the guild its name), gilt-bronze Buddhas, crown ornaments, and the incense burner. Their secret is the lost wax and the gilding: mercury and gold painted on and burnt off, so the bronze comes out of the fire as gold.',
		arc: 'Record: the Nihon Shoki names a 노반박사 (鑪盤博士), master of pagoda finials, among the Baekje craftsmen sent to Yamato in 588: the jangdeok Baek Maesun (白昧淳). The gilt-bronze incense burner of Baekje was found in 1993 in a workshop pit at the Neungsan-ri temple site, beside the royal tombs at Buyeo. Invention: the guild under one name, its master Baek Yeonsu as Baek Maesun’s grandson, and that the burner is its work.',
		events: [
			{ year: 588, label: 'Baek Maesun sails to Yamato to crown the pagoda of Asuka-dera.' },
			{ year: 660, label: 'With Sabi burning, the founders sink the incense burner in the mud of their own tank.' }
		],
		orgChart: [
			{ id: 'euija', role: 'King', reportsTo: null },
			{ id: 'baekyeonsu', role: '공장 · Guildmaster', reportsTo: 'euija' }
		],
		aliases: ['Founders’ Guild', 'Founders Guild', 'the Founders', '노반', '노반박사', '鑪盤博士', 'bronze casters', 'Baekje founders']
	},
	{
		id: 'guild-tile',
		name: 'The Tile Masters',
		korean: '와박사',
		hanja: '瓦博士',
		entity: 'organization',
		kingdom: 'baekje',
		color: '#a4724e',
		title: 'Royal Guild of tiles and patterned bricks',
		tagline: 'A landscape in a square of clay, fired grey, laid underfoot.',
		nature: 'Roof tiles with lotus faces, ridge-end owls, and the patterned bricks that floor and face the halls of Sabi: mountains and pines, dragons coiled in a ring, phoenixes, ghouls with a belt of flame. They are what Baekje walked on. Their secret is the mould and the reduction kiln, which fires the clay a smoky blue-grey no other kingdom matches.',
		arc: 'Record: the Nihon Shoki names four tile masters (瓦博士) among the Baekje craftsmen of 588: Manamunno, Yanggwimun, Neunggwimun and Seokmajemi. In 1937 eight kinds of patterned brick, with landscapes, dragons, phoenixes and demon faces, were found at a temple site at Gyuam-myeon, Oe-ri, Buyeo; they are of the seventh century. Invention: the guild under one name, its master Manamun as Manamunno’s heir, and that the Oe-ri bricks are its work.',
		events: [
			{ year: 588, label: 'Four tile masters sail to Yamato and roof Asuka-dera.' },
			{ year: 650, label: 'The patterned bricks of the landscape and the coiled dragon are fired for a temple at Sabi.' }
		],
		orgChart: [
			{ id: 'euija', role: 'King', reportsTo: null },
			{ id: 'manamun', role: '공장 · Guildmaster', reportsTo: 'euija' }
		],
		aliases: ['Tile Masters', 'the Tile Masters', 'Tile Guild', '와박사', '瓦博士', 'Baekje tile masters']
	},
	{
		id: 'guild-builders',
		name: 'The Builders’ Guild',
		korean: '사공부',
		hanja: '司空部',
		entity: 'organization',
		kingdom: 'baekje',
		color: '#6e5a44',
		title: 'Royal Guild of temple carpenters and masons',
		tagline: 'Wood without a nail. Stone cut like wood.',
		nature: 'Temple carpenters (사공, 寺工) and masons. They raise halls and pagodas, wooden ones in nine storeys and stone ones that copy wood beam by beam, and they are lent abroad more than any other guild. A Baekje pagoda stands in the capital of every kingdom that can pay for one.',
		arc: 'Record: a department of works (司空部) is among Baekje’s offices in the Zhou Shu. The Nihon Shoki names Baekje temple carpenters (寺工) Taeryang Mita and Mun’ga Goja among the craftsmen of 588. The Samguk Yusa says Silla asked Baekje for a master to raise the nine-storey wooden pagoda at Hwangnyong Temple, and the master Abiji came with two hundred workmen; it was finished in 645. The west stone pagoda of Mireuksa (639) and the five-storey pagoda of Jeongnimsa still stand. Invention: the guild under one name, with Abiji as its master.',
		events: [
			{ year: 588, label: 'Temple carpenters sail to Yamato and frame Asuka-dera.' },
			{ year: 639, label: 'The stone pagoda of Mireuksa is raised for King Mu and his queen.' },
			{ year: 645, label: 'Abiji raises Hwangnyong’s nine storeys for Silla.' }
		],
		orgChart: [
			{ id: 'euija', role: 'King', reportsTo: null },
			{ id: 'abiji', role: '공장 · Guildmaster', reportsTo: 'euija' }
		],
		aliases: ['Builders’ Guild', 'Builders Guild', 'the Builders', '사공부', '司空部', '사공', '寺工', 'temple carpenters', 'Baekje masons']
	},
	{
		id: 'guild-silk',
		name: 'The Silk Guild',
		korean: '주부',
		hanja: '綢部',
		entity: 'organization',
		kingdom: 'baekje',
		color: '#8a3a5a',
		title: 'Royal Guild of silk, dye and the needle',
		tagline: 'Purple for the six top ranks, crimson for the next, blue below. They decide what colour power is.',
		nature: 'Weavers, dyers and seamstresses. The Silk Guild makes the court’s robes in the colours the law sets for each rank, the king’s purple and the crimson sleeves, and the banners. Its secret is the dye: the purple and the safflower red that hold after a hundred washings. It is the one guild whose masters are women.',
		arc: 'Record: a department of silk (綢部) is among Baekje’s offices in the Zhou Shu. The Nihon Shoki says that in 403 Baekje sent Yamato a seamstress, Jinmojin (眞毛津), whose line became the seamstresses’ corporation there (衣縫部). The Zhou Shu and Book of Sui give the colours of Baekje’s court ranks. Invention: the guild under one name, its mistresses taking the name Mojin after the seamstress of 403, and Mojin of the 650s.',
		events: [
			{ year: 403, label: 'The seamstress Jinmojin sails to Yamato and founds a line of needlewomen there.' },
			{ year: 655, label: 'Dresses forty-one new princes in purple for the Assembly, in one season.' }
		],
		orgChart: [
			{ id: 'euija', role: 'King', reportsTo: null },
			{ id: 'mojin', role: '공장 · Guildmistress', reportsTo: 'euija' }
		],
		aliases: ['Silk Guild', 'the Silk Guild', '주부', '綢部', 'seamstresses', 'Baekje weavers', 'dyers']
	},
	{
		id: 'guild-painters',
		name: 'The Painters’ Guild',
		korean: '화부',
		hanja: '畫部',
		entity: 'organization',
		kingdom: 'baekje',
		color: '#3f6f73',
		title: 'Royal Guild of painters',
		tagline: 'They paint the temples, the tombs and the lacquer, and the gods look like them.',
		nature: 'Painters of temple walls, tomb ceilings, lacquer and banners. They give Baekje’s gods and Buddhas their faces, soft and smiling, and lend the same faces abroad. Their secret is pigment: cinnabar, malachite, lapis, and the gold leaf they lay over lacquer.',
		arc: 'Record: the Nihon Shoki says a Baekje painter of the painters’ corporation (畫部), Insaraa (因斯羅我), went to Yamato in 463, and names the painter Baekga (白加) among the craftsmen of 588. The four guardians on the walls of the Neungsan-ri tomb are painted in the Baekje way. Invention: the guild under one name, and its master Insa as Insaraa’s descendant.',
		events: [
			{ year: 463, label: 'The painter Insaraa sails to Yamato.' },
			{ year: 588, label: 'The painter Baekga sails to Yamato with the temple-builders.' }
		],
		orgChart: [
			{ id: 'euija', role: 'King', reportsTo: null },
			{ id: 'insa', role: '공장 · Guildmaster', reportsTo: 'euija' }
		],
		aliases: ['Painters’ Guild', 'Painters Guild', 'the Painters', '화부', '畫部', 'Baekje painters']
	},
	{
		id: 'highsummit',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/org_highsummit.jpg?v=1794205163161',
		name: 'The High Summit',
		korean: '제가회의',
		hanja: '諸加會議',
		entity: 'organization',
		kingdom: 'goguryeo',
		title: 'Goguryeo’s council of Commanders',
		tagline: 'Commanders (대가) under a Grand Commander (막리지) — the king keeps the final vote.',
		nature: 'Consultation with a crown: all opinions equally valued until His Majesty finalises — then equally forgotten. After 642 the Supreme Commander (대막리지) makes the final vote a formality, with a Chancellor (대대로) to issue retrospective minutes.',
		arc: 'The Five Commanderies are the Five Animal Tribes under later names: crow East, cow West, pig South, dog North, horse Central. They argue as Commanders (대가) — the same 加 the four ka carried; the Grand Commander (막리지) is first sword — Yeon Gusesa sits the old horse chair; Yeon Gesomun holds the crow’s eastern 부. The king casts the last word. Yeon’s massacre replaces the old first chair with Supreme Commander (대막리지) and seats Dosuryu as Chancellor (대대로) — force first, procedure after.',
		events: [
			{ year: 642, label: 'Summit cleared at Yeon’s banquet; Supreme Commander created.' },
			{ year: 642, label: 'Dosuryu named Chancellor (대대로).' }
		],
		orgChart: [
			{ id: 'bojang', role: 'King', reportsTo: null },
			{ id: 'gesomun', role: '대막리지 · Supreme Commander', reportsTo: 'bojang' },
			{ id: 'dosuryu', role: '대대로 · Chancellor', reportsTo: 'gesomun' },
			{ id: 'northcmd', role: 'Northern 대가', reportsTo: 'gesomun' },
			{ id: 'southcmd', role: 'Southern 대가', reportsTo: 'gesomun' },
			{ id: 'westcmd', role: 'Western 대가', reportsTo: 'gesomun' },
			{ id: 'yangmanchun', role: 'Ansi guardian', reportsTo: 'gesomun' },
			{ id: 'namseng', role: 'Yeon heir', reportsTo: 'gesomun' },
			{ id: 'namgun', role: 'Yeon second', reportsTo: 'gesomun' },
			{ id: 'namsan', role: 'Yeon third', reportsTo: 'gesomun' }
		],
		aliases: [
			'High Summit',
			'제가회의',
			'Commanders',
			'대가',
			'Grand Commander',
			'막리지',
			'Supreme Commander',
			'대막리지',
			'Chancellor',
			'대대로'
		]
	},
	{
		id: 'fivetribes',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/org_fivetribes.jpg?v=1794205162613',
		name: 'The Five Tribes',
		korean: '오부족',
		hanja: '五部族',
		entity: 'organization',
		kingdom: 'jolbon',
		title: 'Five animal roofs of Jolbon',
		tagline: 'The crow and the four ka — horse, cow, pig, dog — the league that votes Jumong king, then becomes Goguryeo’s five commanderies.',
		nature: 'Not a throne: five ditch-warring roofs that forgot they were Joseon. Tabal’s crow is largest. They hate sharing a yard more than they hate a stranger with a bow. The first summit is the thing they never wanted — agreement.',
		arc: 'Horse, cow, crow, dog, pig sit Tabal’s packed-earth ring and vote Jumong first king of Goryeo. The four ka are the Buyeo way of naming men after herds — 馬加, 牛加, 豬加, 狗加 in the Wei annals — and the crow is Jolbon’s own. The animal names do not die; they are relabeled as the five 부. Crow becomes the eastern commandery — the Yeon hall keeps that roof until Yeon Gesomun sits it as 대가, then butchers the other four chairs in 642. Cow → west (Go Humsong), pig → south (Son Deha), dog → north (Go Ul), horse → central (the Grand Commander’s seat, Yeon Gusesa). The High Summit is this league with grey giwa and a king’s last word.',
		events: [
			{ year: -37, label: 'First summit on Tabal’s yard; they vote Jumong king.' },
			{ year: -37, label: 'The five roofs become Goryeo’s five commanderies.' },
			{ year: 642, label: 'The crow’s eastern 대가 clears the other four chairs at Yeon’s banquet.' }
		],
		orgChart: [
			{ id: 'jumong', role: 'First king they vote', reportsTo: null },
			{ id: 'yeontabal', role: 'Crow · 동부', reportsTo: 'jumong' },
			{ id: 'cowchief', role: 'Cow ka · 우가 · 서부', reportsTo: 'jumong' },
			{ id: 'pigchief', role: 'Pig ka · 저가 · 남부', reportsTo: 'jumong' },
			{ id: 'dogchief', role: 'Dog ka · 구가 · 북부', reportsTo: 'jumong' },
			{ id: 'horsechief', role: 'Horse ka · 마가 · 중부', reportsTo: 'jumong' }
		],
		aliases: [
			'Five Tribes',
			'the Five Tribes',
			'five tribes',
			'five animal tribes',
			'오부족',
			'오부',
			'Five Animal Tribes',
			'five roofs',
			'four ka',
			'사가',
			'四加'
		]
	},
	{
		id: 'royalsecretariat',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/org_royalsecretariat.jpg?v=1794205163883',
		name: 'The Royal Secretariat',
		korean: '집사부',
		hanja: '執事部',
		entity: 'organization',
		crest: '/crest_jipsabu.png',
		kingdom: 'silla',
		title: 'Chunchu’s instrument of direct rule',
		tagline: 'Never Enough — the West’s three departments and six ministries, copied and exceeded: fourteen Silla ministries under one 중시.',
		ideology: 'Westernizing institutionalism',
		ideologyNote: 'Chunchu wanted to model Silla after the West — then out-Western the West. Like two Koreas taking one ideology each to the extreme: Never Enough.',
		nature: 'The Chunchu Reforms in one building: preserve the High Councillor’s chair, empty it of consequences. Chang’an’s 三省六部 as blueprint; Surabol’s answer is 집사부 plus 병부, 창부, 예부 and ten 府 — fourteen ministries that never pretend to wait for six unanimous sleeves.',
		arc: 'It began as the Revenue Office (품주, 稟主), set up by the Cloud King in 565 to count stipends and granaries. Under Queen Jinduk, Chunchu took it over in 650, staffed it with clerks, monks and couriers from outside the great houses, and fed it powers one small bill at a time: the seal overnight, the couriers, first copy of every petition. In 651 he split the rice books off into a new Granary Board (창부) and had the Council rename what was left 집사부, keeper of the queen’s confidential affairs, with Kim Jukji as first Premier (중시). The same years put Silla officials in the Western robes and caps (649), gave every True Bone with a post an ivory tablet and dated letters by the West era name (650), and began the New Year salute to the throne (651). Chunchu admired the West’s machine and decided Surabol needed more of it — 집사부, 병부, 창부, 예부, and ten 府 beneath the 중시, fourteen ministries where Chang’an stops at six. The Harmony Council still meets; nothing of consequence waits. Enemies call it tyranny by Tuesday; Chunchu calls it Never Enough.',
		events: [
			{ year: 565, label: 'The Revenue Office (품주) is set up to count stipends and granaries.' },
			{ year: 650, label: 'Chunchu takes over the Revenue Office and passes its new powers as minor bills.' },
			{ year: 651, label: 'Renamed the Royal Secretariat; the rice books go to the new Granary Board (창부); Jukji named first Premier (중시).' },
			{ year: 654, label: 'Runs the kingdom under Muyeol while the Council adjourns on schedule.' }
		],
		orgChart: [
			{ id: 'chunchu', role: 'King', reportsTo: null },
			{ id: 'jukji', role: '중시 · Premier', reportsTo: 'chunchu' },
			{ id: '_min-jipsa', role: '집사부 · Secretariat', reportsTo: 'jukji' },
			{ id: '_min-byeong', role: '병부 · War', reportsTo: 'jukji' },
			{ id: '_min-chang', role: '창부 · Granary', reportsTo: 'jukji' },
			{ id: '_min-ye', role: '예부 · Rites', reportsTo: 'jukji' },
			{ id: '_min-jwa', role: '좌사부 · Left Secretariat', reportsTo: 'jukji' },
			{ id: '_min-u', role: '우사부 · Right Secretariat', reportsTo: 'jukji' },
			{ id: '_min-hyeong', role: '형부 · Justice', reportsTo: 'jukji' },
			{ id: '_min-gong', role: '공부 · Public Works', reportsTo: 'jukji' },
			{ id: '_min-si', role: '시부 · Markets', reportsTo: 'jukji' },
			{ id: '_min-hwa', role: '화부 · Treasury', reportsTo: 'jukji' },
			{ id: '_min-gongju', role: '공주부 · Public Granary', reportsTo: 'jukji' },
			{ id: '_min-naegwan', role: '내관부 · Inner Court', reportsTo: 'jukji' },
			{ id: '_min-oegwan', role: '외관부 · Outer Court', reportsTo: 'jukji' },
			{ id: '_min-taehak', role: '태학부 · Academy', reportsTo: 'jukji' }
		],
		aliases: [
			'Royal Secretariat',
			'Revenue Office',
			'품주',
			'稟主',
			'執事部',
			'집사부',
			'중시',
			'中侍',
			'Chunchu Reforms'
		]
	},
	{
		id: 'ghostchildren',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/org_ghostchildren.jpg?v=1794205162554',
		name: 'The Ghost Children',
		korean: '귀자',
		hanja: '鬼子',
		entity: 'organization',
		crest: '/crest_gwija.png',
		kingdom: 'silla',
		title: 'The orphans of the purge, under the west wall',
		tagline: 'Forty masks in a storehouse below Surabol, waiting for Jinji’s son to be king.',
		ideology: 'Restoration of a deposed line',
		ideologyNote: 'Not a rebellion with a programme: a list of names the Council crossed out, and the one prince who might write them back in.',
		nature: 'The song calls them goblins: the Old Man Tree, the Rock Lady, three rascal brothers, and Gildal who took human shape. The truth is a culvert choked with reeds where the stream goes in below the west wall, and a storehouse full of people the purge left behind. Fifty men watch the top of the wall; nobody looks at the bottom. They wear masks because a child of the list cannot be registered, buried or seen. They keep a count and a patience, and they do their miracles a season at a time.',
		arc: 'When the Harmony Council deposes King Jinji, Suul runs the purge: first the king’s guards, then the men who voted against, then anyone with “Jinji’s man” written beside his name. Their orphans and widows go into the Hwangchun reeds. Gildal, six when his father was hanged, grows up to be the best bridge builder in Silla and finds Jinji’s son Yongsu on a river bank at fifteen. He calls him Majesty and takes him under the wall. Duduri is his second. The forty raise the Ghost Bridge in one night and take no coin for it. Chunmyung follows Yongsu down the culvert, means to tell her father, and does not. Suul takes Duduri and has him killed. When the red-mask boy is caught and says too much in the Council’s cellar, Gildal leaves his gate to carry him out and dies in Bihyung’s arms on the south road. Up in the city a madman screams a king’s name, and under the bridges the masks understand: stay down.',
		events: [
			{ year: 579, label: 'Jinji is deposed; Suul’s purge hangs his guards and lists their families.' },
			{ year: 596, label: 'Gildal finds Yongsu on the river bank and brings him under the west wall.' },
			{ year: 602, label: 'The forty raise the Ghost Bridge in a night; Chunmyung comes down the culvert and keeps the secret.' },
			{ year: 602, label: 'Suul takes Duduri, Gildal’s second, and has him killed.' },
			{ year: 602, label: 'The red-mask boy is caught; Gildal carries him out and dies on the south road in Bihyung’s arms.' }
		],
		orgChart: [
			{ id: 'yongsu', role: 'The prince they wait for · Jinji’s son', reportsTo: null },
			{ id: 'gildal', role: 'Bridge builder · leads the forty', reportsTo: 'yongsu' },
			{ id: 'duduri', role: 'Second · the one Suul takes', reportsTo: 'gildal' },
			{ id: 'gwija_elder', role: 'Keeps the count · Jinji’s door guard', reportsTo: 'yongsu' },
			{ id: 'gwija_mother', role: 'The Mother in the Reeds', reportsTo: 'gwija_elder' },
			{ id: '_gwija-fox', role: '여우탈 · Fox mask · the miracles', reportsTo: 'gwija_elder' },
			{ id: 'gwija_redmask', role: '빨간 탈 · Runner · the culvert', reportsTo: 'gildal' },
			{ id: '_gwija-runner-1', role: 'Runner · not his brother', reportsTo: 'gildal' },
			{ id: '_gwija-runner-2', role: 'Runner · not his brother', reportsTo: 'gildal' },
			{ id: '_gwija-crew-1', role: 'The forty · bridge crew', reportsTo: 'gildal' },
			{ id: '_gwija-crew-2', role: 'The forty · bridge crew', reportsTo: 'gildal' }
		],
		aliases: ['Ghost Children', 'the Ghost Children', '귀자', '귀자들', '鬼子']
	},
	{
		id: 'restorationarmy',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/org_restorationarmy.jpg?v=1794205163934',
		name: 'Baekje Restoration Army',
		korean: '백제부흥군',
		hanja: '百濟復興軍',
		entity: 'organization',
		crest: '/flag_baekje_restoration.png',
		kingdom: 'baekje',
		title: 'The army that tried to un-fall Baekje',
		tagline: 'Pungjang’s banner over Juryu — five founding captains: Boksin, Dochim, Sangji, Sangya, and the crown Pung fetched from the East.',
		ideology: 'Restoration royalism',
		ideologyNote: 'Five founding members — Boksin and Dochim raise the host; Sangji holds Imjon; Satek Sangya feeds the lanes; Pungjang supplies the crown. A movement that eats its captains.',
		arc: 'After Sabi, Gwishil Boksin and the monk Dochim raise a host from people the Eight Clans never counted, with Hukchi Sangji at Imjon and Satek Sangya keeping harbour steel in the line. They fetch Prince Pung from the East and crown him Pungjang — five founding captains under one banner. Dochim dies to Boksin’s knife; Boksin dies to Pung’s order; Sangji and Sangya break last at the White River. Not a Great Clan parliament — a restoration that eats its captains.',
		events: [
			{ year: 660, label: 'Boksin, Dochim, Sangji, and Sangya raise the BRA after Sabi.' },
			{ year: 661, label: 'Pung returns; crowned Pungjang — the fifth founding seat filled.' },
			{ year: 661, label: 'Dochim killed; Sangji holds Imjon.' },
			{ year: 663, label: 'Boksin executed; Sangya and Sangji break; White River ends the army.' }
		],
		orgChart: [
			{ id: 'pung', role: 'King Pungjang · founding crown', reportsTo: null },
			{ id: 'boksin', role: 'General · Gwishil · co-founder', reportsTo: 'pung' },
			{ id: 'dochim', role: 'General · monk · co-founder', reportsTo: 'pung' },
			{ id: 'sangji', role: 'General · Imjon · co-founder', reportsTo: 'pung' },
			{ id: 'sateksangya', role: 'General · Satek · co-founder', reportsTo: 'pung' }
		],
		aliases: [
			'Baekje Restoration Army',
			'Restoration Army',
			'백제부흥군',
			'BRA',
			'Pungjang’s army',
			'Baekje rebels'
		]
	},
	{
		id: 'goryeolegion',
		name: 'Goryeo Royal Legion',
		korean: '고려 왕실군',
		hanja: '高麗王室軍',
		entity: 'organization',
		kingdom: 'goguryeo',
		title: 'The revival that would not be a district',
		tagline: 'Ansung, Gum Mojam, and Go Yunmu — a Goguryeo that kept a king after Pyongyang.',
		arc: 'After Pyongyang, Gum Mojam kills the Tang clerks, finds Ansung mending nets on Saya Island, and crowns him. Go Yunmu is the captain who crosses the Amnok with Silla that same spring. Ansung later kills Mojam and takes the living households south. The legion is the name this host keeps.',
		events: [
			{ year: 668, label: 'Mojam gathers survivors and moves south of the Pae.' },
			{ year: 670, label: 'Ansung is crowned. Go Yunmu crosses the Amnok with Seol Oyu.' },
			{ year: 670, label: 'Ansung has Mojam killed and leads the households into Silla.' }
		],
		orgChart: [
			{ id: 'ansung', role: 'King', reportsTo: null },
			{ id: 'mojam', role: 'General · crowns the king', reportsTo: 'ansung' },
			{ id: 'goyunmu', role: 'Captain · the Amnok raid', reportsTo: 'ansung' }
		],
		aliases: ['Goryeo Royal Legion', '고려 왕실군', 'Goguryeo rebels', '고구려 부흥군']
	},
	{
		id: 'tangcourt',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/org_tangcourt.jpg?v=1794205164161',
		name: 'the West Court',
		korean: '서조정',
		hanja: '唐朝廷',
		entity: 'organization',
		kingdom: 'tang',
		title: 'Chang’an’s departments and throne',
		tagline: 'Emperor above Zhongshu legislative, Menxia examination, Shangshu executive.',
		arc: 'Taizong’s war rooms, Gaozong’s inheritance, Wu’s rising shadow — the court Silla steals grammar from and later has to expel from the peninsula.',
		orgChart: [
			{ id: 'taizong', role: 'Emperor', reportsTo: null },
			{ id: 'gaozong', role: 'Heir → Emperor', reportsTo: 'taizong' },
			{ id: 'wuzetian', role: 'Consort / power', reportsTo: 'gaozong' },
			{ id: 'weizheng', role: 'Minister', reportsTo: 'taizong' },
			{ id: 'lishiji', role: 'General', reportsTo: 'taizong' },
			{ id: 'sudingfang', role: 'Expedition commander', reportsTo: 'gaozong' },
			{ id: 'xuerengui', role: 'Eastern general', reportsTo: 'gaozong' }
		],
		aliases: ['Tang Court', 'Tang court', 'Chang’an court', '당 조정', '唐朝廷']
	},

	{
		id: 'tangexpedition',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/org_tangexpedition.jpg?v=1794205164327',
		name: 'the West Eastern Expedition',
		korean: '서국 동정군',
		hanja: '唐東征軍',
		entity: 'organization',
		kingdom: 'tang',
		title: 'Expeditionary command against Samhan',
		tagline: 'The emperor’s eastward stack — Imperial Armada on the water, Imperial Army on the road.',
		arc: 'Not a standing ministry — the campaign stack Chang’an sends east. The Imperial Armada is the tower-ships with plain deep-red sails; the Imperial Army is the steel the emperor puts on those decks and on the Liao road. The Red Fowl lands the host at Final Ford in 660 and fails in the snow outside Pyongyang. The Black Tortoise holds the White River with a hundred and seventy ships. The Blue Dragon takes the last capital. The court drafts; this command executes.',
		orgChart: [
			{ id: 'gaozong', role: 'Emperor', reportsTo: null },
			{ id: 'sudingfang', role: 'Red Fowl · Final Ford, 660', reportsTo: 'gaozong' },
			{ id: 'liurengui', role: 'Black Tortoise · White River, 663', reportsTo: 'gaozong' },
			{ id: 'xuerengui', role: 'White Tiger II · Pyongyang, 668', reportsTo: 'gaozong' },
			{ id: 'lishiji', role: 'Blue Dragon · Pyongyang, 668', reportsTo: 'gaozong' }
		],
		aliases: ['Tang Eastern Expedition', 'Eastern Expedition', '당 동정군', 'Tang expedition']
	},
	{
		id: 'imperialarmada',
		avatar: '/ship_tang.png',
		name: 'the Imperial Armada',
		korean: '대당함대',
		hanja: '大唐艦隊',
		entity: 'organization',
		kingdom: 'tang',
		title: 'The emperor’s tower-ships',
		tagline: 'Plain deep-red sails, no emblem — a city wall on the water.',
		ideology: 'Imperial naval projection',
		ideologyNote: 'The West does not introduce itself. It arrives as a wall of timber and vermilion cloth.',
		arc: 'The emperor’s fleet: Tang louchuan tower-ships about thirty-five metres, three-storey deck castles, completely plain deep-red battened sails. The Red Fowl brings them into Final Ford in 660. The Black Tortoise closes the White River with a hundred and seventy of them in 663. Sister warships follow at twenty-four metres. Not a ministry — the sea half of the Eastern Expedition, commanded from Chang’an.',
		events: [
			{ year: 645, label: 'Taizong’s ships fail to finish Goguryeo.' },
			{ year: 660, label: 'Su Dingfang’s armada takes the Bek and Sabi.' },
			{ year: 663, label: 'The same sails close the White River on Yamato and the restoration.' }
		],
		orgChart: [
			{ id: 'gaozong', role: 'Emperor', reportsTo: null },
			{ id: 'sudingfang', role: 'Fleet commander', reportsTo: 'gaozong' },
			{ id: 'liurengui', role: 'Coast and supply', reportsTo: 'gaozong' },
			{ id: 'taizong', role: 'Earlier Liao ships', reportsTo: null }
		],
		aliases: [
			'Imperial Armada',
			'Imperial fleet',
			'Tang navy',
			'Tang fleet',
			'Tang ships',
			'louchuan',
			'대당함대',
			'당 수군',
			'당 함대'
		]
	},
	{
		id: 'imperialarmy',
		avatar: '/temp/poster_imperial_army.jpg',
		name: 'the Imperial Army',
		korean: '대당군',
		hanja: '大唐軍',
		entity: 'organization',
		kingdom: 'tang',
		title: 'The emperor’s host',
		tagline: 'Steel helms, vermilion cloth — the army the armada carries.',
		ideology: 'Imperial field command',
		ideologyNote: 'Chang’an drafts; the generals walk. Xue’s white coat is the story the ranks tell.',
		arc: 'The land half of the Eastern Expedition, commanded by the emperor. Steel lamellar, steel helms, vermilion cloth, no headbands. Taizong’s Liao roads, Li Shiji’s columns, Su Dingfang’s landing host, Xue Rengui’s white coat after the White Tiger title. The same men the Imperial Armada puts ashore.',
		events: [
			{ year: 645, label: 'Taizong and Li Shiji on the Liao — Ansi holds.' },
			{ year: 660, label: 'Su Dingfang lands the host at the Bek.' },
			{ year: 668, label: 'Pyongyang falls to the same command.' }
		],
		orgChart: [
			{ id: 'gaozong', role: 'Emperor', reportsTo: null },
			{ id: 'sudingfang', role: 'Landing commander', reportsTo: 'gaozong' },
			{ id: 'xuerengui', role: 'Eastern blade', reportsTo: 'gaozong' },
			{ id: 'lishiji', role: 'Liao columns', reportsTo: 'gaozong' },
			{ id: 'taizong', role: 'Earlier field command', reportsTo: null }
		],
		aliases: [
			'Imperial Army',
			'Tang army',
			'the emperor’s army',
			'대당군',
			'당군',
			'당 육군'
		]
	},
	{
		id: 'fourdragons',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_fourdragons.jpg?v=1794205159045',
		name: 'The Four Dragons',
		korean: '사룡',
		hanja: '四龍',
		entity: 'group',
		kingdom: 'tang',
		title: 'The Second Emperor’s dragon generals',
		tagline: 'White, Red, Blue, and Black Dragons — Taizong’s named blades for the Liao roads.',
		nature:
			'Second Emperor Taizong’s dragon banners, 645, known by their colours far more than their names. Red Dragon — Ashina She’er (阿史那社爾 / 아사나사이), a prince of the Turkic royal clan. Black Dragon — Zhangsun Wuji (長孫無忌 / 장손무기), the empress’s brother. White Dragon — Qibi Heli (契苾何力 / 계필하력), a Tiele chieftain. Blue Dragon — Li Shiji (李世勣 / 이세적), the sole overlap with the Four Beasts. Two of the four are Turks: the steppe calls Taizong the Heavenly Qaghan (天可汗), his six chargers carry steppe names and titles, and he trusts horsemen from beyond the Wall with his banners. Each carries one of the Four Great Weapons (四大兵器), tied with ribbons in his banner’s colour and worked with gold dragons: the White Dragon the spear (槍), the Red Dragon the sabre (刀), the Black Dragon the straight sword (劍), the Blue Dragon the staff (棍). INVENTION: the four great weapons are a saying of the later Chinese martial tradition; pairing them with these four men is the chronicle’s.',
		arc: 'Taizong’s Seventh Invasion of Goguryeo seats four dragon generals: the Red Dragon Ashina She’er, the Black Dragon Zhangsun Wuji, the White Dragon Qibi Heli and the Blue Dragon Li Shiji. The Blue Dragon is the anvil at Stallion Mountain and the Black Dragon is the hammer out of the gorge behind it; the White Dragon takes a spear at Begam and rides on. When the Second Emperor dies in 649, the two Turkic dragons ask to be killed and buried beside him. Only the Blue Dragon is inherited into Gaozong’s Four Beasts.',
		events: [
			{ year: 645, label: 'Four Dragons named: Ashina She’er, Zhangsun Wuji, Qibi Heli, Li Shiji.' },
			{ year: 649, label: 'The Second Emperor dies; the Red and White Dragons ask to follow him into the tomb.' }
		],
		orgChart: [
			{ id: 'taizong', role: 'Second Emperor', reportsTo: null },
			{ id: 'qibiheli', role: 'White Dragon · 백룡 · Qibi Heli', reportsTo: 'taizong' },
			{ id: 'ashinasheer', role: 'Red Dragon · 적룡 · Ashina She’er', reportsTo: 'taizong' },
			{ id: 'lishiji', role: 'Blue Dragon · 청룡 · Li Shiji', reportsTo: 'taizong' },
			{ id: 'zhangsunwuji', role: 'Black Dragon · 흑룡 · Zhangsun Wuji', reportsTo: 'taizong' }
		],
		aliases: ['Four Dragons', '사룡', '四龍', 'Taizong’s dragons']
	},
	{
		id: 'fourbeasts',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_fourbeasts.jpg?v=1794205158876',
		name: 'The Four Beasts',
		korean: '사신',
		hanja: '四神',
		entity: 'group',
		kingdom: 'tang',
		title: 'The Third Emperor’s beast generals',
		tagline: 'White Tiger, Red Fowl, Blue Dragon, Black Tortoise — Gaozong’s inherited war machine.',
		nature:
			'Third Emperor Gaozong’s beast banners, 661. White Tiger — Pang Xiaotai (龐孝泰 / 방효태), fallen at the Snake River in 662; Xue Rengui (薛仁貴 / 설인귀) succeeds as White Tiger II. Red Fowl — Su Dingfang (蘇定方 / 소정방), not Ashina She’er’s Red Dragon. Blue Dragon — Li Shiji (李世勣 / 이세적), the sole dragon who kept his seat. Black Tortoise — Liu Rengui (劉仁軌 / 유인궤), not Zhangsun Wuji’s Black Dragon. Eight offices, seven men; the Blue Dragon is the overlap, and Xue is the replacement after the river. Their arms are out of the Romance of the Three Kingdoms: the White Tiger an iron mace (鐵鞭), the Red Fowl Liu Bei’s paired swords (雙股劍), the Blue Dragon Guan Yu’s crescent blade (靑龍偃月刀), the Black Tortoise Zhang Fei’s serpent spear (丈八蛇矛). When the first tiger drowns with his mace, White Tiger II comes with Lü Bu’s halberd, so the four who win the war carry the arms of the three sworn brothers and of the one man they could not beat. INVENTION: none of these weapons is recorded for a Tang general, and the crescent blade and the waved spear are forms of Song and Ming books.',
		arc: 'Gaozong’s Eighth Invasion inherits his father’s war and names a new zodiac: White Tiger Pang Xiaotai, Red Fowl Su Dingfang, Blue Dragon Li Shiji, Black Tortoise Liu Rengui. In the second month of 662 Yeon Gesomun kills the White Tiger and his thirteen sons at the Snake River (Salsu in old mouths). Xue Rengui — the man in white from Stallion Mountain — takes the dead man’s title as White Tiger II. Li Shiji alone sat both dragon and beast musters from the start. Liu Rengui’s tortoise holds Baekje and burns the eastern fleet at the White River. Pyongyang falls in 668 under the Blue Dragon, the Black Tortoise, and White Tiger II.',
		events: [
			{ year: 661, label: 'Four Beasts named: Pang, Su Dingfang, Li Shiji, Liu Rengui.' },
			{ year: 662, label: 'White Tiger dies at the Snake River; Xue Rengui named White Tiger II.' },
			{ year: 663, label: 'Black Tortoise Liu Rengui burns the eastern fleet at the White River.' },
			{ year: 668, label: 'Blue Dragon, Black Tortoise, and White Tiger II take Pyongyang.' }
		],
		orgChart: [
			{ id: 'gaozong', role: 'Third Emperor', reportsTo: null },
			{ id: 'pangxiaotai', role: 'White Tiger · 백호 · fallen 662', reportsTo: 'gaozong' },
			{ id: 'xuerengui', role: 'White Tiger II · 백호 · after Snake River', reportsTo: 'pangxiaotai' },
			{ id: 'sudingfang', role: 'Red Fowl · 주작 · Su Dingfang', reportsTo: 'gaozong' },
			{ id: 'lishiji', role: 'Blue Dragon · 청룡 · also Four Dragons', reportsTo: 'gaozong' },
			{ id: 'liurengui', role: 'Black Tortoise · 현무 · Liu Rengui', reportsTo: 'gaozong' }
		],
		aliases: ['Four Beasts', '사신', '四神', 'Gaozong’s beasts']
	},
	{
		id: 'four_divisions',
		spoiler: true,
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/org_four_divisions.jpg?v=1794205162558',
		name: 'The Three Realms',
		korean: '삼계',
		entity: 'organization',
		kingdom: 'other',
		title: 'Cosmology — three courts beneath Hannim’s heaven',
		tagline: 'Three Realms under the Creator: 이승, 저승, 서천꽃밭 — Heaven is above, not a peer.',
		quote: 'West far enough, and even the living world ends.',
		nature:
			'Not a map of nations but of jurisdiction. Above: Hannim (Class S) — Creator, Lord, King of Kings, the Big Man Upstairs. Class I gods each keep one of the Three Realms. Legacy id `four_divisions` kept for wiki links; preferred name is Three Realms / 삼계.',
		arc: 'The chronicle’s cosmology — Three Realms (삼계) — told first on Tamla when Yuri Dora names the structure for Gyebek:\n\nAbove: Hannim / 한님 (Class S) — Creator; keeps 하늘나라 as his own court, not a peer realm. Mandate descends Hwanung → Dangun into the mortal domain.\n\n1. 이승 — Land of the Living, ruled by Sobyul / 소별왕 (Class I). Retinue: Ibiga (sky), Haemosu (sun), Samsin (life). Yuhwa keeps the moon after death.\n2. 저승 — Land of the Dead, ruled by Daebyul / 대별왕 (Class I). Within: Yumla’s judgment court; Bari walks the road; Gusamsin keeps the children who never reach fifteen. Those three are the quiet mirror of Haemosu, Ibiga and Samsin. Kangrim and Haewonmek fetch. Before the bench, Taripa tears the dead’s clothes and Hyuniong weighs them.\n3. 서천꽃밭 — Western Flower Field, kept by Hallakgungi (할락궁이, Class I). Resurrection and ruin in the same rows.\n\nHeaven’s Court is not a fourth realm — it is Hannim’s seat above 삼계. Tamla tells the whole chart. The peninsula keeps the names it uses: Samsin at a birth, Kangrim and Haewonmek on a road, Yumla when a death will not close, Bari in every shaman hut. Each kingdom also keeps its own first king — Jumong’s bow in Goguryeo, Onjo’s crossing in Baekje, Hyukgose’s light in Silla, Suro’s pier in Gaya. Tamla stays carefree about the Great War partly because it knows how much larger the world is than Samhan’s maps. What mortals practice under all of that is two religions at once: musok in the huts, Buddhism in the temples, until Wonhyo calls both Hanmaum.',
		events: [
			{ label: 'Heaven–Earth King retires; Daebyul and Sobyul inherit living and dead under Hannim.' },
			{ label: 'Yuri Dora first names 삼계 for Gyebek after the flower-wager myth.' },
			{ label: 'Daebyul and Sobyul divide 이승 and 저승 by a flower wager.' },
			{ label: 'Hannim keeps Heaven above; Hallakgungi keeps the western flowers; Yumla judges inside 저승.' },
			{
				label:
					'After Daeya, Muyeol’s death, and Yushin’s — Silla holds all three Class I seats: Gotaso the flower field, Chunchu the warm side, Yushin the dead. Unification written in heaven before the peninsula finishes hearing it.'
			}
		],
		orgChart: [
			{ id: 'hwanin', role: 'Creator · Lord of Heaven · Class S', reportsTo: null },
			{ id: 'chunchu', role: '이승 · Lord of Life · Class I', reportsTo: 'hwanin' },
			{ id: 'yushin', role: '저승 · Lord of Death · Class I', reportsTo: 'hwanin' },
			{ id: 'gotaso', role: '서천꽃밭 · The Gardener · Class I', reportsTo: 'hwanin' },
			{ id: 'sobyeol', role: 'Retired · former Lord of Life', reportsTo: 'hwanin' },
			{ id: 'daebyeol', role: 'Retired · former Lord of Death', reportsTo: 'hwanin' },
			{ id: 'sara', role: 'Retired · former Gardener', reportsTo: 'hwanin' },
			{ id: 'ibiga', role: 'Sky · Ibiga · Class II', reportsTo: 'chunchu' },
			{ id: 'haemosu', role: 'Sun · Haemosu · Class II', reportsTo: 'chunchu' },
			{ id: 'samsin', role: 'Life · Samsin · Class II', reportsTo: 'chunchu' },
			{ id: 'yuhwa', role: 'Moon · Yuhwa · Class III', reportsTo: 'chunchu' },
			{ id: 'yumla', role: 'Judge · Yumla · Class II', reportsTo: 'yushin' },
			{ id: 'bari', role: 'Guide · Bari · Class II', reportsTo: 'yushin' },
			{ id: 'yongnyeo', role: 'Death · Gusamsin · Class II', reportsTo: 'yushin' },
			{ id: 'kangrim', role: 'Reaper · Kangrim · Class III', reportsTo: 'yushin' },
			{ id: 'haewonmek', role: 'Reaper · Haewonmek · Class III', reportsTo: 'yushin' },
			{ id: 'taripa', role: 'Clothes · Taripa · Class III', reportsTo: 'yushin' },
			{ id: 'hyuniong', role: 'Clothes · Hyuniong · Class III', reportsTo: 'yushin' },
			{ id: 'mujangsung', role: 'Gate Guardian · Mujangsung · Class III', reportsTo: 'gotaso' }
		],
		aliases: [
			'Three Realms',
			'The Three Realms',
			'삼계',
			'Four Realms',
			'The Four Realms',
			'Four Divisions',
			'The Four Divisions',
			'사계',
			'네 세계',
			'하늘나라 조정',
			'Sky court',
			'cosmology',
			'worldview'
		]
	},
	{
		id: 'sona',
		gender: 'm',
		name: 'Sona',
		korean: '소나',
		hanja: '素那',
		kingdom: 'silla',
		died: 675,
		tagline: 'He had already chosen a battlefield death. The hemp picked the day.',
		quote: 'A man dies in a fight. Not in a bed.',
		voice:
			'A border soldier with one sentence and no speech. Short, plain, 합쇼체 to a governor, almost nothing to anyone else. He does not explain himself until a reaper asks.',
		arc: 'Son of a northern soldier, posted to Adal fortress after Baekje fell. In the spring of 675 the governor emptied the fort to plant hemp. Malgal riders hit the empty walls. Sona held the gate alone until the arrows made a hedgehog of him. King Munmu wept and gave the corpse a rank.',
		aliases: ['Sona', '소나', '素那', 'Geumcheon', '금천']
	},
	{
		id: 'hanseon',
		gender: 'm',
		name: 'Hanseon',
		korean: '한선',
		hanja: '漢宣',
		kingdom: 'silla',
		tagline: 'Governor of Adal. He ordered the fort out to plant hemp.',
		quote: 'The field is the order.',
		voice: 'A governor in a hurry. 하오체, short orders, no interest in heroics.',
		arc: 'County governor at Adal in 675. His hemp order emptied the fort on the day the Malgal came.',
		aliases: ['Hanseon', '한선']
	},
	{
		id: 'talgi',
		gender: 'm',
		name: 'Talgi',
		korean: '탈기',
		hanja: '脫起',
		kingdom: 'silla',
		died: 675,
		tagline: 'County head of Red Tree. His garrison was the town.',
		quote: 'There are no soldiers. There are people. The gate stays shut.',
		voice: 'A magistrate who counts houses, not ranks. Plain, tired, 반말 to his own town.',
		arc: 'In the autumn of 675, after Maeso, Malgal riders sat down around Jeokmok. Talgi had no garrison. He shut the gate with the people who lived there, and the record says their strength failed and all of them died.',
		aliases: ['Talgi', '탈기']
	},
	{
		id: 'red-tree-gate',
		gender: 'm',
		name: 'The Gatekeeper',
		korean: '문지기',
		kingdom: 'silla',
		tagline: 'Wanted the gate open. Talgi would not allow it.',
		voice: 'Frightened and practical. Unfinished sentences. 반말.',
		arc: 'The man at Red Tree’s bar the day the town became the garrison.',
		aliases: ['The Gatekeeper', '문지기']
	},
	{
		id: 'ondal',
		gender: 'm',
		name: 'Ondal',
		korean: '온달',
		hanja: '溫達',
		kingdom: 'goguryeo',
		died: 590,
		tagline: 'The fool who married the princess, and whose coffin would not move.',
		quote: 'I was the fool. She would not allow it.',
		voice:
			'Slow, embarrassed, few words. He agrees that he is a fool and is surprised when the day disagrees. 반말 with his mother and his wife.',
		arc: 'A beggar in Goguryeo whom a king offered as a joke to his crying daughter. Princess Pyeonggang went and collected him, armed him, and made a general of him. He died under the walls of Acha. The coffin would not move until she told him he could go.',
		family: [
			{ id: 'pyeonggang', role: 'Wife' },
			{ id: 'ondal-mother', role: 'Mother' }
		],
		aliases: ['Ondal', '온달', '溫達']
	},
	{
		id: 'pyeonggang',
		gender: 'f',
		name: 'Princess Pyeonggang',
		korean: '평강공주',
		hanja: '平岡公主',
		kingdom: 'goguryeo',
		tagline: 'She kept the joke, and she collected the fool.',
		quote: 'It was a joke. I did not laugh. So now it is true.',
		voice:
			'Stubborn, finished sentences, no court perfume. 해요체 when she is still only a princess in a hut; 반말 to Ondal once she has decided he is hers.',
		arc: 'Daughter of the king of Goguryeo. Promised to Ondal the fool as a punishment for crying. She went to his hut, bought the horse, and later came down the road to make his coffin move.',
		family: [{ id: 'ondal', role: 'Husband' }],
		aliases: ['Pyeonggang', '평강', '평강공주']
	},
	{
		id: 'ondal-mother',
		gender: 'f',
		name: "Ondal's Mother",
		korean: '온달의 어머니',
		kingdom: 'goguryeo',
		tagline: 'Blind, and not sentimental about a princess at the door.',
		quote: 'A princess walked here. And you are doubting her on the threshold.',
		voice: 'Blunt, poor, affectionate only by staying. 반말.',
		arc: 'Ondal’s mother. She is the one who tells him to open the door.',
		family: [{ id: 'ondal', role: 'Son' }],
		aliases: ["Ondal's Mother", '온달의 어머니']
	},
	{
		id: 'wolseong-mudang',
		gender: 'f',
		name: 'The Mudang of the Moon Palace',
		korean: '월성의 무당',
		kingdom: 'silla',
		tagline: 'Eighty, paid by four kings, and in no hurry for a fifth.',
		quote: 'Build it again, then. We’ll be around.',
		voice: 'Slow, dry, asks the question under the question. 반말. Never explains a rite; sets a bowl down and lets it be asked about.',
		arc: 'The Moon Palace’s old shaman (the chronicle’s). The night the kite puts the star back up she climbs the wall to Gu Jincheon with a bowl of rice wine for the spool, asks him what he put up there, and says somebody will have to settle up for the ground the star came down on. By morning it is Hangyul.',
		family: [],
		aliases: ['The Mudang of the Moon Palace', '월성의 무당', 'the old mudang']
	},
	{
		id: 'yeogang',
		gender: 'm',
		name: 'Yeo Gang',
		korean: '여강',
		hanja: '黎剛',
		kingdom: 'goguryeo',
		title: 'Officer of Yodong, of Ye blood',
		tagline: 'Carried the mallet that missed one emperor, and hit the wrong man for the second.',
		quote: 'The wrong man.',
		voice: 'Long, slow, coast-bred patience. Few words, an object in every sentence. 하오체 with strangers; the east-coast habit of keeping things.',
		arc: 'The chronicle’s. An officer of the Yodong garrison from the old Ye coast, who takes the Qin mallet down from the Holy King’s shrine and walks it into the Tang earth-carrying line at dawn. He swings at the man in the imperial yellow, who is an old sergeant wearing the emperor’s cloak. Taizong lets him go. The fire takes the records on the twelfth day.',
		aliases: ['Yeo Gang', '여강', '黎剛', 'the Ye officer']
	},
	// Tales from the Margins (docs/brain/story/tales-from-the-margins.md)
	{
		id: 'yeoksa',
		gender: 'm',
		name: 'Changhae Yeoksa',
		korean: '창해역사',
		hanja: '滄海力士',
		title: 'Strongman of the Blue Sea · Yeo Yongsa of Gangneung',
		kingdom: 'other',
		tagline: 'Born in a bucket, and swung the mallet that missed the First Emperor.',
		quote: 'The horses were walking wrong.',
		voice:
			'Slow, plain, and unbothered by what other people find strange. Says what he sees and defers to the clever man who paid for the iron. Korean: 해요체 to strangers, 반말 only with Granny.',
		arc: 'Egg in a well-bucket on the Ye coast (Gangneung telling, with the egg our own); raised by an old woman; never crossed a ridge. Went west with Zhang Liang, struck the wrong carriage at Bolangsha in 218 BC (Shiji, where he has no name), and then the record falls silent. Our telling sends him home on foot with the mallet, which the Ye hang in the tiger hall.',
		family: [{ id: 'yeoksa-granny', role: 'Foster mother' }],
		aliases: ['Changhae Yeoksa', '창해역사', '滄海力士', 'Yeo Yongsa', '여용사', 'Strongman of the Blue Sea']
	},
	{
		id: 'yeoksa-granny',
		gender: 'f',
		name: 'Yeoksa’s Granny',
		korean: '역사의 할멈',
		kingdom: 'other',
		tagline: 'Washed greens in the river, and kept what came down it.',
		quote: 'Everyone I’ve sent over a hill came back a different size.',
		voice: 'Blunt, practical, loves by packing bags. 반말. Asks nothing she would rather not be told.',
		arc: 'The old woman of the Ye coast who lifts the bucket out of the river. Gives the boy three pairs of sandals and no instructions.',
		family: [{ id: 'yeoksa', role: 'Foster son' }],
		aliases: ['Yeoksa’s Granny', '역사의 할멈']
	},
	{
		id: 'zhangliang',
		gender: 'm',
		name: 'Zhang Liang',
		korean: '장량',
		hanja: '張良',
		chinese: { latin: 'Zhāng Liáng', hangul: '장량' },
		title: 'Marquis of Liu · Zifang (子房)',
		kingdom: 'other',
		died: -186,
		tagline: 'A nobleman of Han who knocked on the First Emperor’s door for ten years.',
		quote: 'I was wrong about the carriage.',
		voice:
			'Courteous, ruined, exact. Speaks in doors and debts and lets the other man work out the rest. Sure of what emperors do; wrong once, and says so. Korean: 하오체.',
		arc: 'Shiji, Hereditary House of the Marquis of Liu: his family served Han for five generations; Qin ended it; he spent the fortune on finding a strongman and had a 120-jin iron mallet made. At Bolangsha, 218 BC, it hit a spare carriage. He took another name and hid in Xiapi, and later became Gaozu’s counsellor. The Korean tales place the meeting with the strongman at Gangneung.',
		aliases: ['Zhang Liang', '장량', '張良', 'Jang Ryang', '장자방', 'Zifang']
	},
	// the south before the kingdoms: sodo, the Heaven Lord, iron, beads (samhanCulture.ts)
	...SAMHAN_CULTURE
];

// ————————————————————————— groups (named ensembles) —————————————————————————
// `entity: 'group'` — named casts (trios, rosters, brotherhoods, realm places).
// Membership lives on the person/place via GROUPS_BY_ID; group pages reverse-look-up
// with `groupMembersOf` in wiki.ts. Display order can be pinned in GROUP_ROSTERS.
// Four Dragons / Four Beasts (in CONCEPTS) share this entity.
export const GROUPS: Person[] = [
	{
		id: 'caverngoddesses',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_caverngoddesses.jpg?v=1794205157418',
		name: 'The Three Mountain Goddesses',
		korean: '삼산여신',
		entity: 'group',
		kingdom: 'silla',
		title: 'Goddesses of Mt. Narim, Mt. Hyullé and Mt. Golhwa',
		tagline: 'Narim, Golhwa, and Hyullé — the three mountain goddesses of Silla, who meet Kims in the steam cavern where their three valleys join.',
		arc: 'Eldest, youngest, and the quiet one between: daughters of Samsin, each the goddess of her own mountain round Surabol — Narim of Mount Narim, Hyullé of Mount Hyullé, Golhwa of Mount Golhwa. Where the three mountains’ valleys run together into one gorge there is a cave, and in it the steam lake where the sisters meet the men they choose. (Record: the Samguk Yusa names Narim, Hyeollye and Golhwa as the three guardian mountains of Silla, whose gods saved the young Yushin; the cave, the gorge and the steam are the chronicle’s.) They loved Kim Seohyun first — surname and steam, same sound — and every Kim who finds the lake after him is heirloom.',
		stills: ['/pantheon-cavern-wash.jpg'],
		aliases: ['Three Mountain Goddesses', 'The Three Mountain Goddesses', '삼산여신', 'Three Cavern Goddesses', 'The Three Cavern Goddesses', '삼성여신']
	},
	{
		id: 'threeloyalists',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_threeloyalists.jpg?v=1794205161274',
		name: 'The Three Loyalists of Silla',
		korean: '신라 삼충신',
		hanja: '新羅三忠臣',
		entity: 'group',
		kingdom: 'silla',
		title: 'The three who stayed so someone else could go',
		tagline: 'Park Jesang, On Gunhae, and Gildal — one coat, one cap, one knife. Each man stayed.',
		quote: 'Then I will wear it.',
		arc: 'Three servants, three centuries apart, the same job. Jesang puts a prince on a boat and burns. On Gunhae puts on a high cap so Chunchu can leave in a small boat. Gildal sets the knife so Yongsu can stay in the king’s good graces. Each one wears the thing. Each one says they will meet again up there. Silla keeps the three names together.',
		aliases: [
			'Three Loyalists of Silla',
			'The Three Loyalists of Silla',
			'신라 삼충신',
			'삼충신',
			'新羅三忠臣'
		]
	},
	{
		id: 'eternalhwarang',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_eternalhwarang.jpg?v=1794205157855',
		name: 'The Three Eternal Hwarang',
		korean: '화랑삼웅',
		entity: 'group',
		kingdom: 'silla',
		title: 'The flower knights the age remembers',
		tagline: 'Yushin, Alchun, and Bidam — Class 51 (오십일기), the three Hwarang whose names outlast the order itself.',
		arc: 'Of all the flower knights Surabol raised, three names refuse to fade: Yushin the sword, Alchun the elder statesman, Bidam the rebel — Class 51, 오십일기. The order made many; the chronicle keeps these three.',
		aliases: ['Three Eternal Hwarang', 'The Three Eternal Hwarang', '화랑삼웅']
	},
	{
		id: 'gayakims',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_gayakims.jpg?v=1794205159289',
		name: 'The Three Gaya Kims',
		korean: '가야삼김',
		entity: 'group',
		kingdom: 'gaya',
		title: 'Three generations from surrender to sword',
		tagline: 'Muryuk, Seohyun, Yushin — grandfather, father, son: the Gaya line that became Silla’s blade.',
		arc: 'Muryuk traded a kingdom so his blood could keep a sword; Seohyun made the surrender into a household; Yushin made the household into a legend. Three generations of Golden Gaya Kims, from the last prince of Golden Gaya to the Sword of Silla.',
		aliases: ['Three Gaya Kims', 'The Three Gaya Kims', '가야삼김']
	},
	{
		id: 'sacredbones',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_sacredbones.jpg?v=1794205160809',
		name: 'The Three Sacred Bones',
		korean: '성골삼녀',
		entity: 'group',
		kingdom: 'silla',
		title: 'The last women of the Sacred Bone',
		tagline: 'Dukman, Sungman, Chunmyung — the three Sacred Bone women who closed the holy line.',
		arc: 'When the Sacred Bone ran out of men, it ran on women: Dukman took the throne, Sungman held it after her, and Chunmyung traded her claim for a son who would be king. Three cousins, one exhausted holiness.',
		aliases: ['Three Sacred Bones', 'The Three Sacred Bones', '성골삼녀']
	},
	{
		id: 'pantheon',
		avatar: '/pantheon-cloud-throne.jpg',
		name: 'The Pantheon',
		korean: '천신들',
		hanja: '天神',
		entity: 'group',
		kingdom: 'other',
		title: 'The Sky’s court, ranked',
		tagline: 'Hannim above. Three realms beneath him. The sun stops once.',
		arc: 'A later hall hangs them the way Greece hung Olympus and the Slavs hung Perun: one picture, every office visible. Hannim sits above the Three Realms. Sobyul keeps the warm side, Daebyul the minutes of the dead, Hallakgungi the western flowers. Heaven–Earth King once held all three desks and retired. Under the living court, Haemosu drives the sun’s chariot and still carries the bow. The painting is the hierarchy. The gods would not sit for it.',
		stills: [
			'/pantheon-cloud-throne.jpg',
			'/pantheon-cloud-storm.jpg',
			'/pantheon-cloud-chariot.jpg',
			'/pantheon-cloud-ring.jpg',
			'/pantheon-hek-court.jpg',
			'/pantheon-wash-court.jpg',
			'/pantheon-wash-frieze.jpg',
			'/pantheon-wash-realms.jpg',
			'/pantheon-wash-life.jpg',
			'/pantheon-wash-kings.jpg',
			'/pantheon-paint-cloud.jpg',
			'/pantheon-paint-hero.jpg',
			'/pantheon-paint-ride.jpg',
			'/pantheon-paint-void.jpg',
			'/pantheon-cloud.jpg',
			'/pantheon-hero.jpg',
			'/pantheon-ride.jpg',
			'/pantheon-tenebris.jpg'
		],
		aliases: ['The Pantheon', 'Pantheon', '천신들', '天神', 'the gods']
	},
	{
		id: 'realmgods',
		avatar: '/grp_realmgods.jpg',
		name: 'The Three Realm Gods',
		korean: '삼계제신',
		entity: 'group',
		kingdom: 'other',
		title: 'Class I — one court each of the Three Realms',
		tagline: 'Hallakgungi, Daebyul, Sobyul — the three Class I gods who keep 서천꽃밭, 저승, and 이승.',
		arc: 'Beneath Hannim’s sky, three keepers split the world: Sobyul rules the living, Daebyul the dead, and Hallakgungi keeps the Western Flower Field between them. One court each of 삼계 — the sky’s ruler stays above, not among them.',
		aliases: ['Three Realm Gods', 'The Three Realm Gods', '삼계제신']
	},
	{
		id: 'musokgods',
		name: 'Musok Gods',
		korean: '무속 신들',
		entity: 'group',
		kingdom: 'other',
		title: 'Two bands under the huts',
		tagline: 'Hannim, Hwanung, Dangun — then Daebyul, Sobyul, Hallakgungi.',
		arc: 'Musok’s key Names in the order the huts keep them. First the founding descent: Hannim above, Hwanung sent down, Dangun the demigod king. Then the three Class I realm keepers who split 삼계 under that heaven. Bari’s knife hangs for all of them.',
		aliases: ['Musok Gods', '무속 신들', 'the Old Gods’ roster']
	},
	{
		id: 'gaps',
		name: 'The Gȧaps',
		korean: 'ᄀᆞᆸ들',
		entity: 'group',
		kingdom: 'other',
		title: 'Named barriers between realms',
		tagline: 'Heaven–Earth · Over–Under · Birth–Death · Human–Spirit · Human–Nature. Always Gȧap, said Gawp.',
		arc: 'A list of the chronicle’s named Gȧaps. Heaven–Earth King raises the Heaven–Earth Gȧap. Daebyul and Sobyul set the Overworld–Underworld Gȧap between 이승 and 저승. Daebyul alone raises the Human–Spirit Gȧap and the Human–Nature Gȧap so people, spirits, and speaking wilderness no longer share one road. At births, shamans attempt a Birth–Death Gȧap between Samsin and Gusamsin. A gut is how a mudang crosses or erects one. Spell every seal Gȧap.',
		aliases: ['The Gȧaps', 'The Gaps', 'Gȧaps', 'Gaps', 'ᄀᆞᆸ들', 'named Gȧaps']
	},
	{
		id: 'buddhistgods',
		name: 'Buddhist Gods',
		korean: '불교 존상',
		entity: 'group',
		kingdom: 'other',
		title: 'Buddha, Amitabha, Miruk',
		tagline: 'The one who came, the Pure Land Name, and the one still on the way.',
		arc: 'Buddhism’s three key Names on the Samhan shelf. The Buddha has already taught. Amitabha keeps the western Pure Land. Miruk — Maitreya — is the figure the living keep trying to wear.',
		aliases: ['Buddhist Gods', '불교 존상', 'Buddhist pantheon']
	},
	{
		id: 'daoistgods',
		name: 'Daoist Gods',
		korean: '도교 신들',
		entity: 'group',
		kingdom: 'other',
		title: 'Three Pure Ones, then the Jade Emperor',
		tagline: 'Primordial, Treasure, Way — and the desk beneath them.',
		arc: 'The Tang shelf Yeon imports. First the Three Pure Ones: Primordial Lord, Treasure Lord, Way Lord. Beneath them the Jade Emperor runs heaven’s paperwork. Samhan never makes the shelf the yard’s religion.',
		aliases: ['Daoist Gods', '도교 신들', 'Three Pure Ones', '삼청']
	},
	{
		id: 'christiangods',
		name: 'The Trinity',
		korean: '삼위일체',
		hanja: '三位一體',
		entity: 'group',
		kingdom: 'other',
		title: 'Father, Spirit, Son',
		tagline: 'God, Holy Spirit, Jesus Christ — Class S together.',
		arc: 'Christianity’s pantheon is one Name in three persons. Breaking hears them late. Hannim of the Samhan chart is not this Trinity under another label — only a rhyme the chronicle allows.',
		aliases: ['The Trinity', 'Trinity', '삼위일체', '三位一體', 'Christian Gods']
	},
	{
		id: 'musokvoices',
		name: 'Musok Voices',
		korean: '무속의 입',
		entity: 'group',
		kingdom: 'other',
		title: 'The mouths that keep the huts',
		tagline: 'Bari, the Gukmu, Gesomun — knife, crown mouth, and the man who would not cut her.',
		arc: 'Bari walks the road first. Goguryeo’s Gukmu is the crown’s only shaman. Yeon Gesomun butchers a court and leaves her alive, then prays at Jumong’s cavern — musok’s fiercest political client.',
		aliases: ['Musok Voices', '무속의 입', 'Musok proponents']
	},
	{
		id: 'buddhistvoices',
		name: 'Buddhist Voices',
		korean: '불교의 입',
		entity: 'group',
		kingdom: 'silla',
		title: 'The mouths that open the sutra',
		tagline: 'Buphung to Munmu — kings, beads, and One Mind.',
		arc: 'Buphung opens the door. Jinheung builds on it. Bidam dies with the beads still on his wrist. Wonhyo takes the teaching into the street; Uisang keeps the rank. Munmu sends the drum down the conquered roads.',
		aliases: ['Buddhist Voices', '불교의 입', 'Buddhist proponents']
	},
	{
		id: 'daoistvoices',
		name: 'Daoist Voices',
		korean: '도교의 입',
		entity: 'group',
		kingdom: 'goguryeo',
		title: 'The mouth that imported the shelf',
		tagline: 'Gesomun — Tang Daoism against the monk houses.',
		arc: 'One Samhan name owns the import. Yeon Gesomun brings the Tang shelf into Pyongyang to starve the temples of prestige. The Gukmu stays. The Way does not hold.',
		aliases: ['Daoist Voices', '도교의 입', 'Daoist proponents']
	},
	{
		id: 'confucianvoices',
		name: 'Confucian Voices',
		korean: '유교의 입',
		entity: 'group',
		kingdom: 'silla',
		title: 'Duty before the seal',
		tagline: 'Yushin — rites, rank, the queen’s arithmetic.',
		arc: 'No pantheon. The classics live in how a man stands. Kim Yushin is the Samhan face: Confucian duty in a yard, not a lotus seat. Kingmaker will later put that shelf on the state seal.',
		aliases: ['Confucian Voices', '유교의 입', 'Confucian proponents']
	},
	{
		id: 'chundovoices',
		name: 'Chundo Voices',
		korean: '천도의 입',
		entity: 'group',
		kingdom: 'joseon',
		title: 'Teacher and rising',
		tagline: 'Choe Je-u, Jeon Bong-jun — the name and the spring.',
		arc: 'Choe Je-u receives Eastern Learning and dies for it. Jeon Bong-jun rises on that name at Gobu. Cheondogyo keeps the half that will not ask for the annexation.',
		aliases: ['Chundo Voices', '천도의 입', 'Donghak Voices', 'Chundo proponents']
	},
	{
		id: 'christianvoices',
		name: 'Christian Voices',
		korean: '기독교의 입',
		entity: 'group',
		kingdom: 'joseon',
		title: 'The Quaker desk',
		tagline: 'Ham Seok-heon — Seed’s man.',
		arc: 'Breaking punishes Christian mouths. Seed keeps one: Ham Seok-heon, who meets the Friends and speaks from a desk with no pulpit and no seal.',
		aliases: ['Christian Voices', '기독교의 입', 'Christian proponents']
	},
	{
		id: 'newrealmgods',
		avatar: '/grp_newrealmgods.jpg',
		name: 'The Three New Realm Gods',
		korean: '신삼계제신',
		entity: 'group',
		kingdom: 'silla',
		spoiler: true,
		title: 'The three who take the courts',
		tagline: 'Gotaso, Chunchu, and Yushin — the flower field, the living world, and the dead.',
		arc: 'The old keepers step down one court at a time. Gotaso takes the western flowers at the gate. Chunchu takes the warm side while the war is still unfinished. Yushin takes the clear law below. Silla is holding heaven’s three seats before the peninsula has finished hearing the news.',
		aliases: ['Three New Realm Gods', 'The Three New Realm Gods', '신삼계제신', 'New Realm Gods']
	},
	{
		id: 'threeunifiers',
		avatar: '/grp_threeunifiers_busts.jpg',
		historical: true,
		name: 'The Three Great Unifiers',
		korean: '삼국통일의 세 사람',
		entity: 'group',
		kingdom: 'silla',
		title: 'The three Unified Silla burns incense for',
		tagline: 'Munmu, Muyeol, and Yushin — three gold busts, and still short of the hearts.',
		arc: 'After the wars, Silla keeps three shrines. King Munmu, King Muyeol, Kim Yushin. The incense is the conversation. Nobody asks them anything. Kyun Hwon will spit when the three names are said, and call them traitors. His son will answer with a different three. A later age will count three sins against them, and keep a chair empty for the God King.',
		aliases: [
			'Three Great Unifiers',
			'The Three Great Unifiers',
			'삼국통일의 세 사람',
			'the three unifiers'
		]
	},
	{
		id: 'sixworthies',
		avatar: '/sixworthies-shadow.jpg',
		name: 'The Six Worthies',
		korean: '육걸',
		hanja: '六傑',
		entity: 'group',
		kingdom: 'other',
		title: 'The six a later hall would hang',
		tagline: 'Chunchu, Yushin, Bupmin. Euija, Gyebek. Gesomun. Three kingdoms, one argument.',
		arc: 'A later age likes its heroes in a row. This one will not sit still for it. Silla sends three: the man who talks a country into being, the marshal who counts, and the boy who wants the crown for everyone. Baekje sends the king who tells the truth as a joke, and the captain who holds his sword backwards. Goguryeo sends Gesomun, who looks down because that is where the rest of them are. Europe kept nine and called the set a virtue. These six are the war, hung on one wall. They would hate the wall.',
		stills: [
			'/sixworthies-mass.jpg',
			'/sixworthies-under.jpg',
			'/sixworthies-slit.jpg',
			'/grp_sixworthies.jpg',
			'/sixworthies-silla.jpg',
			'/sixworthies-rest.jpg',
			'/sixworthies-blades.jpg'
		],
		aliases: ['Six Worthies', 'The Six Worthies', '육걸', '六傑']
	},
	{
		id: 'threegreatgods',
		avatar: '/grp_threegreatgods.jpg',
		name: 'The Three Great Gods',
		korean: '삼대신',
		entity: 'group',
		kingdom: 'baekje',
		title: 'Singum’s answer to the three shrines',
		tagline: 'Mu, Euija, and Gyebek — a drill, with the god-king Onjo set above them.',
		arc: 'Kyun Hwon wants the old century back, jokes and all. Singum keeps the names and cuts the softness out. He sets three tablets where a speech used to be: King Mu, King Euija, Gyebek. Above them he puts Onjo back, the god-king, as if a country could be founded twice and mean it. The men who liked the father’s gold stop being asked.',
		aliases: ['Three Great Gods', 'The Three Great Gods', '삼대신']
	},

	{
		id: 'lifegods',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_lifegods.jpg?v=1794205160089',
		name: 'The Life Gods',
		korean: '이승삼신',
		entity: 'group',
		kingdom: 'other',
		title: 'Sobyul’s retinue in the land of the living',
		tagline: 'Haemosu, Ibiga, Samsin — sun, sky, and life: the three gods who tend 이승.',
		arc: 'The living world runs on three offices under Sobyul: Haemosu drives the sun, Ibiga keeps the sky, and Samsin hands out life itself. Where the reapers close doors, these three keep opening them.',
		stills: ['/pantheon-life-yard.jpg'],
		aliases: ['Life Gods', 'The Life Gods', '이승삼신']
	},
	{
		id: 'deathgods',
		avatar: '/grp_deathgods.jpg',
		name: 'The Death Gods',
		korean: '저승삼신',
		entity: 'group',
		kingdom: 'underworld',
		title: 'Daebyul’s quiet court inside the land of the dead',
		tagline: 'Yumla, Bari, and Gusamsin — judge, guide, and the children: the dead side’s answer to the life three.',
		arc: 'Under Daebyul, three offices and none of the noise. Yumla keeps the minutes. Bari walks the road and is the first shaman. Gusamsin keeps the children who never reach fifteen. They are the mirror of Haemosu, Ibiga, and Samsin, and they do not join the red rail.',
		stills: ['/pantheon-death-court.jpg'],
		aliases: ['Death Gods', 'The Death Gods', '저승삼신']
	},
	{
		id: 'grimreapers',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_grimreapers.jpg?v=1794205159773',
		name: 'The Grim Reapers',
		korean: '저승사자',
		entity: 'group',
		kingdom: 'underworld',
		title: 'The fetch-officers of the dead',
		tagline: 'Kangrim and Haewonmek — the two reapers who walk the living world to collect its dead.',
		arc: 'Daebyul keeps the dark; these two do the walking. Kangrim is the living strongman whose soul Yumla kept; Haewonmek was already on that road and pointed. The pair every death scene in the chronicle waits for.',
		aliases: ['Grim Reapers', 'The Grim Reapers', '저승사자']
	},
	{
		id: 'divinewarriors',
		avatar: '/grp_threewarriors.jpg',
		name: 'The Elemental Warriors',
		korean: '삼신장',
		hanja: '三神將',
		entity: 'group',
		kingdom: 'tamla',
		title: 'The Heaven–Earth King’s warriors, who bring lightning, thunder and fire to earth',
		tagline: 'Byurak, Uré and Bul — the lightning, the thunder and the fire. Each brings their element down to earth.',
		arc: 'The storm the Heaven–Earth King brings down on Sumyung Jangja: lightning first, thunder after it, then a fire that will not stop at the gate. In Hanul they stand at his side, as Hwanung’s three sages stand at Hwanung’s. Of fire, thunder and lightning the three made Haemosu, the sun. (The Jeju song 「천지왕본풀이」 has heaven send lightning, thunder and fire on the miser, and the names 벼락장군, 우레사자 and 화덕진군 are old in the rites. Gathering them as three named warriors, the marriage of the lightning and the thunder, and their making of Haemosu are the chronicle’s.)',
		stills: ['/grp_threewarriors.jpg', '/grp_threewarriors-cloud.jpg'],
		aliases: [
			'Elemental Warriors',
			'The Elemental Warriors',
			'Three Elemental Warriors',
			'Three Divine Warriors',
			'The Three Divine Warriors',
			'Divine Warriors',
			'삼신장',
			'Four Furies',
			'The Four Furies',
			'Furies'
		]
	},
	{
		id: 'divineministers',
		name: 'The Elemental Sages',
		korean: '바람·비·구름',
		entity: 'group',
		kingdom: 'joseon',
		title: 'Hwanung’s sages, whom he made, and who bring wind, rain and clouds to earth',
		tagline: 'Baram, Bí and Gurum — the wind, the rain and the clouds. Each brings their element down to earth.',
		arc: 'Hwanung made the three in Hanul, and they came down with him to Mount Taebek. Through them he took charge of grain, life, sickness, punishment, and good and evil: three hundred and sixty human matters. In Hanul they stand at Hwanung’s side, as the Elemental Warriors stand at the Heaven–Earth King’s. Of wind, rain and cloud the three made Ibiga, the sky. (Record: Samguk Yusa 1 names the Earl of the Wind, the Master of Rain and the Master of Clouds. That Hwanung made them, that they made Ibiga, and their faces, dress and tempers are the chronicle’s.)',
		aliases: [
			'Elemental Sages',
			'The Elemental Sages',
			'Three Elemental Sages',
			'Three Sages',
			'Hwanung’s Sages',
			'Sages',
			'풍백 우사 운사',
			'Wind, Rain and Clouds'
		]
	},
	{
		id: 'brafounders',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_brafounders.jpg?v=1794205157473',
		name: 'BRA Founding Captains',
		korean: '부흥군 오장',
		hanja: '復興軍五將',
		entity: 'group',
		kingdom: 'baekje',
		title: 'The five who raised the restoration banner',
		tagline: 'Boksin, Dochim, Sangji, Sangya — and Pungjang’s crown fetched from the East.',
		arc: 'Not Eight-Clan furniture: four generals and a prince who turned refugees into a kingdom-that-almost-was. They share one banner, one fracture, and one river mouth.',
		aliases: ['BRA Founders', 'BRA Founding Captains', 'Five founding members', '부흥군 오장']
	},
	{
		id: 'fiveprinces',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_fiveprinces.jpg?v=1794205158711',
		name: 'The Five Princes of Baekje',
		korean: '백제오자',
		entity: 'group',
		kingdom: 'baekje',
		title: 'Euija’s five important sons',
		tagline: 'Yung, Tae, Hyo, Yun, Pung — five princes of fifty-odd, and the feud that finished a kingdom.',
		arc: 'Euija fathered dozens; the chronicle needs five. Yung the demoted eldest, Tae the self-crowned, Hyo the chosen, Yun the quiet one, Pung the restoration king. Their rivalry outlives the court that made it — finished at the White River, brother opposite brother.',
		aliases: ['Five Princes of Baekje', 'The Five Princes of Baekje', '백제오자']
	},
	{
		id: 'kyunprinces',
		avatar: '/grp_kyunprinces.jpg',
		name: 'The Five Princes of Later Baekje',
		korean: '후백제 오자',
		hanja: '後百濟五子',
		entity: 'group',
		kingdom: 'laterbaekje',
		title: 'Kyun Hwon’s five sons',
		tagline: 'Singum, Yang\'gum, Yong\'gum, Gumgang, Nung\'ye — five swords, one gate.',
		arc: 'Kyun Hwon’s sons, in the order the house counts them. Singum the eldest bars the gate. Yang\'gum holds Gangju. Yong\'gum holds Muju. Gumgang is the tall one the father means to leave the kingdom to, and his brothers kill him for it. Nung\'ye, the youngest, walks out of the temple with the old king. Their sister Aebok walks with the youngest. She is not one of the five.',
		aliases: [
			'Five Princes of Later Baekje',
			'The Five Princes of Later Baekje',
			'Kyun princes',
			'the Kyun princes',
			'후백제 오자',
			'後百濟五子'
		]
	},
	{
		id: 'fivecommanders',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_fivecommanders.jpg?v=1794205158310',
		name: 'The Five Commanders of Goguryeo',
		korean: '고려오대가',
		entity: 'group',
		kingdom: 'goguryeo',
		title: 'Four directional 대가 and the Grand Commander',
		tagline: 'Four directional 대가 and the Grand Commander — the Five Tribes under later names.',
		arc: 'The five animal roofs of Jolbon renamed as commanderies: Gesomun in the East (crow tribe, Eastern Crow Blade), Go Humsong in the West (cow ka), Son Deha in the South (pig ka), Go Ul in the North (dog ka), and Yeon Gusesa as Grand Commander on the horse ka’s central seat with the 막리지검. In 642 the Eastern Commander — crow roof, Yeon hall — butchers the other four at a banquet. He keeps the Eastern Crow Blade he brought and takes the rest. They are five swords, not one weapon.',
		events: [{ year: 642, label: 'Four of the five die at Yeon’s banquet; the Eastern Commander rules.' }],
		aliases: ['Five Commanders of Goguryeo', 'The Five Commanders of Goguryeo', '고려오대가']
	},
	{
		id: 'grandcommanders',
		avatar: '/grp_grandcommanders.jpg',
		name: 'The Grand Commanders',
		korean: '막리지',
		hanja: '莫離支',
		entity: 'group',
		kingdom: 'goguryeo',
		title: 'First sword of the High Summit',
		tagline: 'Yeon Jayu, Yeon Tejo, Yeon Gusesa — the chair Gesomun takes the blade from.',
		arc: '막리지, the Grand Commander, sits the horse tribe’s central chair and holds the first sword. The office changes hands inside the Yeon house until 642, when the Eastern Commander clears the Summit and sets a new name above it.',
		aliases: ['Grand Commanders', 'The Grand Commanders', '막리지', '莫離支']
	},
	{
		id: 'supremecommanders',
		avatar: '/grp_supremecommanders.jpg',
		name: 'The Supreme Commanders',
		korean: '대막리지',
		hanja: '大莫離支',
		entity: 'group',
		kingdom: 'goguryeo',
		title: 'The chair Yeon puts above the Summit',
		tagline: 'Yeon Gesomun — Grand Commander was the old first sword. This one does not rotate.',
		arc: 'In 642 Yeon Gesomun invents 대막리지 above the Grand Commander’s chair, seats a Chancellor to write the minutes, and rules through Bojang. The Summit still meets. The final vote is his.',
		aliases: ['Supreme Commanders', 'The Supreme Commanders', '대막리지', '大莫離支']
	},
	{
		id: 'chancellors',
		avatar: '/grp_chancellors.jpg',
		name: 'The Chancellors',
		korean: '대대로',
		hanja: '大對盧',
		entity: 'group',
		kingdom: 'goguryeo',
		title: 'The pen under the Supreme Commander',
		tagline: 'Yeon Soryu — Dosuryu, seated to issue the minutes after the knives.',
		arc: '대대로. After the banquet Yeon puts his brother in the chair that writes down what the Summit has already lost the right to refuse.',
		aliases: ['Chancellors', 'The Chancellors', '대대로', '大對盧']
	},
	{
		id: 'highcouncillors',
		avatar: '/grp_highcouncillors.jpg',
		name: 'The High Councillors',
		korean: '상대등',
		hanja: '上大等',
		entity: 'group',
		kingdom: 'silla',
		title: 'First chair of the Harmony Council',
		tagline: 'The sleeve that opens the vote — from Guhae’s long chair to Gaewon after the war.',
		arc: '상대등. One chair, a line of men: Guhae, Geochil, Suul, Eulje, Supum, Bidam, Alchun, Yushin, Gaewon. The Council is unanimous or it is nothing. The chair keeps the tea and names the count. After the Secretariat, the chair is still there. The consequences have moved.',
		aliases: ['High Councillors', 'The High Councillors', '상대등', '上大等']
	},
	{
		id: 'primeministers',
		avatar: '/grp_primeministers.jpg',
		name: 'The Prime Ministers',
		korean: '상좌평',
		hanja: '上佐平',
		entity: 'group',
		kingdom: 'baekje',
		title: 'First chair of the Ministers’ Assembly',
		tagline: 'Minister Satek and Minister Yunbi — the seal, traded between the harbour and the coast.',
		arc: '상좌평. The Assembly’s first chair is a house prize. Satek holds the borrowed royal seal and prices the exile berths. Yunbi holds it when the coast has the aisle. Euija stops needing either of them.',
		aliases: ['Prime Ministers', 'The Prime Ministers', '상좌평', '上佐平']
	},
	{
		id: 'marshals',
		avatar: '/grp_marshals.jpg',
		name: 'The Marshals',
		korean: '국선',
		hanja: '國仙',
		entity: 'group',
		kingdom: 'silla',
		title: 'Head of the Hwarang',
		tagline: 'Kim Yushin — 국선 for the reigns he serves, and the yard’s last word.',
		arc: '국선. The Hwarang sleep six to a room and vote as a class for the rest of their lives. The Marshal is the one they still answer. In this age that man is Yushin, from the queen’s first summer until Pyongyang is open.',
		aliases: ['Marshals', 'The Marshals', '국선', '國仙']
	},
	{
		id: 'threefounders',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_threefounders.jpg?v=1794205161228',
		historical: true,
		name: 'The Three Founders',
		korean: '삼대시조',
		entity: 'group',
		kingdom: 'other',
		title: 'Founders of the Three Kingdoms',
		tagline: 'Hyukgosé, Jumong, Onjo — the three founders of Silla, Goguryeo, and Baekje.',
		arc: 'Three beginnings for three crowns: Hyukgosé hatched from the egg the Founding Six Elders dug at Najung, Jumong shot his way out of Buyeo, and Onjo walked south from his mother’s second founding. Every war in the chronicle argues about what these three started.',
		aliases: ['Three Founders', 'The Three Founders', '삼대시조']
	},
	{
		id: 'greatwomen',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_greatwomen.jpg?v=1794205159483',
		historical: true,
		name: 'The Three Great Women',
		korean: '삼대성녀',
		entity: 'group',
		kingdom: 'other',
		title: 'The founding mothers of the kingdoms',
		tagline: 'Alyoung, Sosuno, Hu — the three women at the root of Silla, Baekje, and Gaya.',
		arc: 'The founders get the eggs and the arrows; these three get the kingdoms to keep. Alyoung, born of Dakmir the chicken dragon beside Silla’s first king; Sosuno, who founded one kingdom with her husband and another with her sons; Hu, who sailed in from a country nobody had heard of and kept her own name.',
		aliases: ['Three Great Women', 'The Three Great Women', '삼대성녀']
	},
	{
		id: 'tenattendants',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_tenattendants.jpg?v=1794205160974',
		historical: true,
		name: 'The Ten Attendants',
		korean: '십신',
		hanja: '十臣',
		entity: 'group',
		kingdom: 'baekje',
		title: 'The ten who walked south with Onjo',
		tagline: 'Ogan and Maryeo, and eight the annal did not keep — a tidal path, one founding.',
		arc: 'Onjo leaves his mother’s second founding with ten attendants and walks south until the marsh will take a hall. Samguk Sagi keeps two names: Ogan (烏干) and Maryeo (馬黎). The other eight become houses. The still is all ten, in file, mirrored in the wet sand — because the country is the walk, not the two names.',
		events: [{ year: -18, label: 'Walk south with Onjo; Wirye is raised; the ten become the first houses of Baekje.' }],
		orgChart: [
			{ id: 'onjo', role: 'King · walked south', reportsTo: null },
			{ id: 'ogan', role: 'Attendant · named', reportsTo: 'onjo' },
			{ id: 'maryeo', role: 'Attendant · named', reportsTo: 'onjo' },
			{ id: '_seat-3', role: 'Attendant · unnamed', reportsTo: 'onjo' },
			{ id: '_seat-4', role: 'Attendant · unnamed', reportsTo: 'onjo' },
			{ id: '_seat-5', role: 'Attendant · unnamed', reportsTo: 'onjo' },
			{ id: '_seat-6', role: 'Attendant · unnamed', reportsTo: 'onjo' },
			{ id: '_seat-7', role: 'Attendant · unnamed', reportsTo: 'onjo' },
			{ id: '_seat-8', role: 'Attendant · unnamed', reportsTo: 'onjo' },
			{ id: '_seat-9', role: 'Attendant · unnamed', reportsTo: 'onjo' },
			{ id: '_seat-10', role: 'Attendant · unnamed', reportsTo: 'onjo' }
		],
		aliases: [
			'Ten Attendants',
			'The Ten Attendants',
			'십신',
			'十臣',
			'ten attendants'
		]
	},
	{
		id: 'nineheadmen',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_nineheadmen.jpg?v=1794205160204',
		historical: true,
		name: 'The Nine Headmen',
		korean: '구간',
		hanja: '九干',
		entity: 'group',
		kingdom: 'gaya',
		title: 'The nine gan who raised the egg at Gujibong',
		tagline: 'Ado, Yeodo, Pido, Odo, Yusu, Yucheon, Sincheon, Ocheon, Singwi: nine headmen, one gold egg.',
		arc: 'Nine gan gather on Gujibong, sing the turtle song, and a gold box of six eggs comes down; the first to hatch is Suro. The Garakgukgi keeps all nine names, and how Suro later renamed them in better characters once he had a queen and a court.',
		events: [{ year: 42, label: 'Nine headmen receive the gold box at Gujibong; Suro hatches and is king.' }],
		orgChart: [
			{ id: 'suro', role: 'King · first egg', reportsTo: null },
			{ id: '_seat-1', role: 'Headman · Ado-gan 아도간', reportsTo: 'suro' },
			{ id: '_seat-2', role: 'Headman · Yeodo-gan 여도간', reportsTo: 'suro' },
			{ id: '_seat-3', role: 'Headman · Pido-gan 피도간', reportsTo: 'suro' },
			{ id: '_seat-4', role: 'Headman · Odo-gan 오도간', reportsTo: 'suro' },
			{ id: '_seat-5', role: 'Headman · Yusu-gan 유수간', reportsTo: 'suro' },
			{ id: '_seat-6', role: 'Headman · Yucheon-gan 유천간', reportsTo: 'suro' },
			{ id: '_seat-7', role: 'Headman · Sincheon-gan 신천간', reportsTo: 'suro' },
			{ id: '_seat-8', role: 'Headman · Ocheon-gan 오천간', reportsTo: 'suro' },
			{ id: '_seat-9', role: 'Headman · Singwi-gan 신귀간', reportsTo: 'suro' }
		],
		aliases: ['Nine Headmen', 'The Nine Headmen', 'Nine Chieftains', 'Nine Chieftains of Gaya', 'The Nine Chieftains of Gaya', '구간', '九干', 'nine gan', 'nine headmen']
	},
	{
		id: 'sixgayakings',
		historical: true,
		name: 'The Six Kings of Gaya',
		korean: '육가야 시조',
		hanja: '六伽耶始祖',
		entity: 'group',
		kingdom: 'gaya',
		title: 'The six golden eggs, and the kings who hatched from them',
		tagline: 'Six eggs in a gold box on Gujibong; Suro first, five more for five Gaya.',
		arc: 'The Garakgukgi has six golden eggs hatch on Gujibong: Suro takes Geumgwan, and the other five go to be lords of the five Gaya. It names none of the five. Daegaya’s founder Ijinasi is named in the Samguk Sagi; the other four names come from clan genealogies and later lists.',
		events: [{ year: 42, label: 'Six golden eggs hatch at Gujibong; Suro is king of Geumgwan, the other five go to the five Gaya.' }],
		aliases: ['Six Kings of Gaya', 'The Six Kings of Gaya', 'Six Gaya Kings', 'Six Kings', '육가야 시조', '육가야 왕', '六伽耶始祖']
	},
	{
		id: 'jumongcompanions',
		historical: true,
		name: 'Jumong’s Companions',
		korean: '주몽의 동지',
		entity: 'group',
		kingdom: 'goguryeo',
		title: 'The three who fled Buyeo with him, and the three he met on the way',
		tagline: 'Oi, Mari, Hyupbo out of Buyeo; Jaesa, Mukgeo, Mugol at Motun valley.',
		arc: 'Three men run from Buyeo with Jumong. At Motun valley he meets three more, one in hemp, one in patches, one in waterweed, and gives each a surname on the spot. Six names, and a kingdom at Jolbon.',
		events: [{ year: -37, label: 'Flee Buyeo with Jumong; meet him at Motun valley; Goguryeo is founded at Jolbon.' }],
		aliases: ['Jumong’s Companions', "Jumong's Companions", 'Jumong Companions', '주몽의 동지']
	},
	{
		id: 'fivechieftains',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_fivechieftains.jpg?v=1794205158147',
		historical: true,
		name: 'The Five Chieftains',
		korean: '오부족장',
		hanja: '五部族長',
		entity: 'group',
		kingdom: 'jolbon',
		title: 'Five animal roofs that vote Jumong king',
		tagline: 'Crow, horse, cow, pig, dog — five peaks, one red sun. The names the annal keeps are the tribes, not the men.',
		arc: 'Before Goryeo there is Jolbon: five ditch-warring roofs. Yeon Tabal holds the crow. The four ka are horse, cow, pig, dog — 마가, 우가, 저가, 구가 in the Wei annals, later relabeled as the five 부. They sit Tabal’s packed-earth ring and vote an exile king. The tribes have names. The men, except Tabal, are the roofs they sit.',
		events: [{ year: -37, label: 'First summit on Tabal’s yard; they vote Jumong king. The five roofs become Goryeo’s commanderies.' }],
		orgChart: [
			{ id: 'jumong', role: 'First king they vote', reportsTo: null },
			{ id: 'yeontabal', role: 'Crow · 연노 / 소노', reportsTo: 'jumong' },
			{ id: 'horsechief', role: 'Horse ka · 마가 · 계루', reportsTo: 'jumong' },
			{ id: 'cowchief', role: 'Cow ka · 우가 · 절노', reportsTo: 'jumong' },
			{ id: 'pigchief', role: 'Pig ka · 저가 · 순노', reportsTo: 'jumong' },
			{ id: 'dogchief', role: 'Dog ka · 구가 · 관노', reportsTo: 'jumong' }
		],
		aliases: ['Five Chieftains', 'The Five Chieftains', '오부족장', 'five chieftains']
	},
	{
		id: 'traitors',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_traitors.jpg?v=1794205161331',
		historical: true,
		name: 'The Traitors',
		korean: '배신자들',
		entity: 'group',
		kingdom: 'other',
		rosterBy: 'kingdom',
		title: 'The men who opened the door from inside',
		tagline: 'Every kingdom in this chronicle fell, or nearly fell, through a door someone inside unlocked.',
		quote: 'No wall falls while everyone behind it agrees.',
		arc: 'No wall in this chronicle is ever taken while everyone behind it agrees. Old Joseon held the Han for a year at Wanggum until its own ministers killed the king and lifted the bar. Silla lost Daeya to two yellow-sleeve officers its bone ranks would never promote, later caught an official writing to the West, and watched an executed noble’s son pilot the Western fleet onto its coast. Baekje’s capital opened from the inside, its king was handed over by the man sheltering him, its crown prince came back to govern for the West, and two restoration generals took the West commissions and marched on their old comrades. Goguryeo’s heir led the emperor’s army home, its regent’s brother walked south to Silla with twelve fortresses, and in the end a monk and a general unbarred Pyongyang. These are not the men who merely surrendered: they worked for the other side. The chronicle gives each of them a reason. It does not give any of them a statue.',
		events: [
			{ year: -108, label: 'Sam, Noin, Choi and Prince Jang Hang open Wanggum to the Han.' },
			{ year: 642, label: 'Gumil and Mochuk open Daeya to Baekje.' },
			{ year: 660, label: 'Sabi’s gate opens; Ye Sikjin hands Euija to the Red Fowl.' },
			{ year: 663, label: 'Hukchi Sangji and Satek Sangya march for the West.' },
			{ year: 664, label: 'Buyeo Yung returns as governor of the Bear Ford Commandery.' },
			{ year: 666, label: 'Yeon Namseng goes to the West; Yeon Jungto takes twelve fortresses to Silla.' },
			{ year: 668, label: 'Shinsung and Yomyo open Pyongyang.' },
			{ year: 673, label: 'Deto is executed for promising the West a door.' },
			{ year: 675, label: 'Kim Punghun pilots the Western fleet to Chun Fortress.' }
		],
		aliases: ['The Traitors', 'Traitors', '배신자들']
	},
	{
		id: 'defectors',
		avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/grp_defectors.jpg?v=1794205157759',
		historical: true,
		name: 'The Defectors',
		korean: '귀순자들',
		entity: 'group',
		kingdom: 'other',
		rosterBy: 'kingdom',
		title: 'The ones who crossed over and stayed',
		tagline: 'They laid down their arms, took the other country’s rank, and lived out their lives inside it.',
		quote: 'A man can change his country once. After that it is only weather.',
		arc: 'Not every man who changes sides opens a gate. These surrendered, or simply went, and then lived the rest of their lives as subjects of the country they had crossed into. None of them led its army back against home. A Gaya prince handed over his kingdom and his grandson became Silla’s greatest general. A Silla prince spent most of his life in Chang’an and died there. Two Goguryeo commanders walked into the Western camp at Stallion Mountain and were given ministries far from any border. A Baekje prince climbed down his city wall on a rope, and a Goguryeo prince surrendered Pyongyang when the gate was already open. The empire collected them the way it collected horses.',
		events: [
			{ year: 532, label: 'Muryuk surrenders Golden Gaya and enters Silla’s True Bone.' },
			{ year: 645, label: 'Go Yunsu and Go Hyejin surrender at Stallion Mountain.' },
			{ year: 660, label: 'Buyeo Munsa climbs down the wall of Sabi to the Western camp.' },
			{ year: 668, label: 'Yeon Namsan surrenders Pyongyang and is taken to Chang’an.' },
			{ year: 694, label: 'Kim Inmun dies in Chang’an.' }
		],
		aliases: ['The Defectors', 'Defectors', '귀순자들']
	},
	{
		id: 'westerncourt',
		avatar: '/grp_westerncourt.jpg',
		name: 'The Western Court',
		korean: '서국 조정',
		hanja: '西國朝廷',
		entity: 'group',
		kingdom: 'tang',
		title: 'Three seats at Chang’an when Chunchu visits',
		tagline: 'Taizong at the centre. Li Zhi on his left. Wu Zetian on his right.',
		quote: 'Sit where the silk is.',
		arc: 'The room Chunchu walks into in Chang’an. The Second Emperor holds the centre. Crown Prince Li Zhi sits on his left, still learning the height of the dais. Wu Zetian sits on his right, already finishing sentences the room has not heard. Three faces, one visit — the West as Silla first learns to read it.',
		stills: ['/grp_westerncourt.jpg'],
		events: [{ year: 648, label: 'Chunchu is received at the Western Court.' }],
		aliases: [
			'Western Court',
			'The Western Court',
			'서국 조정',
			'西國朝廷',
			'Tang court',
			'the Tang court'
		]
	},
	{
		id: 'easterncourt',
		avatar: '/grp_easterncourt.jpg',
		name: 'The Eastern Court',
		korean: '동국 조정',
		hanja: '東國朝廷',
		entity: 'group',
		kingdom: 'yamato',
		title: 'Three seats across the strait when Chunchu visits',
		tagline: 'Kōtoku at the centre. Kazuraki on his left. Saimei on his right.',
		quote: 'The sea is wide. Let it stay between us.',
		arc: 'The room Chunchu walks into in the East. Emperor Kōtoku holds the centre in the purple imperial robe. Crown Prince Kazuraki sits on his left. Dowager Saimei sits on his right in white — between reigns, not off the board. Three faces, one visit — the East as Silla first learns to read it.',
		stills: ['/grp_easterncourt.jpg'],
		events: [{ year: 647, label: 'Chunchu is received at the Eastern Court.' }],
		aliases: [
			'Eastern Court',
			'The Eastern Court',
			'동국 조정',
			'東國朝廷',
			'Yamato court',
			'the Yamato court',
			'Wa court'
		]
	},
	{
		id: 'womansovereigns',
		avatar: '/grp_womansovereigns.jpg',
		historical: true,
		name: 'The Woman Sovereigns',
		korean: '여주',
		hanja: '女主',
		entity: 'group',
		kingdom: 'other',
		title: 'Five women who held a throne',
		tagline: 'Wu Zhao, Sungman, and Takara in front. Dukman and Nukatabe behind them.',
		quote: 'The seat does not ask who is allowed to sit.',
		arc: 'Five reigns, three countries, and nobody in the room is a king’s wife. Dukman took Silla when the Sacred Bone ran out of men. Sungman held the same seat after her and did not pretend it was more than a bridge. Wu Zhao finished other people’s sentences until the sentences were the reign. Nukatabe had already kept the East for a lifetime before Takara ordered a fleet. The three in front are the ones the war has to answer. The two behind them are the reason the question was no longer new.',
		stills: ['/grp_womansovereigns.jpg'],
		events: [
			{ year: 593, label: 'Nukatabe takes the East.' },
			{ year: 632, label: 'Dukman is crowned in Silla.' },
			{ year: 642, label: 'Takara takes the East.' },
			{ year: 647, label: 'Sungman is crowned after Dukman.' },
			{ year: 690, label: 'Wu Zhao takes the West in her own name.' }
		],
		aliases: [
			'Woman Sovereigns',
			'The Woman Sovereigns',
			'여주',
			'女主',
			'the woman sovereigns'
		]
	},
	{
		id: 'sevengreatrivers',
		avatar: '/grp_sevengreatrivers.jpg',
		historical: true,
		name: 'The Seven Great Rivers',
		korean: '칠대강',
		hanja: '七大江',
		entity: 'group',
		kingdom: 'other',
		title: 'The seven waters that write Samhan’s map',
		tagline:
			'Duck Green, Bean-Full, Great River, White River, East of Garak, Blaze Creek, Facing Ford — seven names older than the modern mouths.',
		arc: 'Not a council that sat. Seven runs the chronicle keeps under their old names, so the map still sounds like the age. Duck Green (압록 / 鴨綠) on the north wall — Tang already wrote duck-head green. Bean-Full (두만 / 豆滿) off Taebek’s east shoulder. Great River (한가람; Goguryeo 阿利水) across the waist. White River (백강 / 白江) at Baekje’s mouth — Baengma and Geum upstream. East of Garak (낙동 / 洛東) beside the iron league. Blaze Creek (패수 / 浿水) under Pyongyang’s north bank — later mouths say Daedong. Facing Ford (더덜나루 / 臨津) before it joins the Great River. Modern Amnok, Duman, Han, White, Nakdong, Daedong, Imjin are the same seven under later clothes.',
		aliases: [
			'Seven Great Rivers',
			'The Seven Great Rivers',
			'Seven Great Rivers of Samhan',
			'the Seven Great Rivers of Samhan',
			'칠대강',
			'七大江',
			'Samhan’s seven rivers'
		]
	}
];

// ————————————————————————— clans (blood houses) —————————————————————————
export const CLANS: Person[] = [
	{
		id: 'clan-yeon', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_yeon.jpg?v=1794205157026',
		crest: '/crests/clans/yeon.png',
		crestNote: 'A crow in the ring of a ring-pommel sword (환두대도), for the salt, the iron and the crow-stamped blades of the Yeon, on a pentagon shield, the chronicle’s sign for Goguryeo. Ink on white. The crest is the chronicle’s invention. Modern Yeon crests are recent; this one is drawn from the seventh century.',
		crestNoteKo: '환두대도 고리 안의 까마귀. 소금과 쇠, 까마귀를 새긴 칼의 연씨다. 오각 방패는 연대기가 고구려에 붙인 표지다. 흰 바탕에 먹빛. 문장은 연대기가 지어낸 것이다. 오늘날 연씨 문장은 근래 것이고, 이것은 7세기에서 길어 왔다.',
		name: 'Yeon',
		korean: '연씨',
		hanja: '淵氏',
		entity: 'clan',
		kingdom: 'goguryeo',
		title: 'Clan of Yeon Tabal → Gesomun',
		tagline: 'Salt, iron, and crow-stamped blades — the hall that preferred carrying to asking.',
		arc: 'From Yeon Tabal’s crow roof at Jolbon — largest of five animal tribes — to the eastern commandery Gesomun holds as 대가, then the massacre and three quarreling sons. The house outranks ordinary Commanders once Supreme Commander exists; it cannot invent a succession that survives Gesomun’s sleep.',
		aliases: ['Yeon House', 'Yeon clan', '연씨', '淵氏', 'House of Yeon', 'The Yeon House']
	},
	{
		id: 'clan-gyeongju-kim', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_gyeongju_kim.jpg?v=1794205154705',
		crest: '/crests/clans/gyeongju-kim.png',
		crestNote: 'The Silla gold crown: tree-shaped uprights and antlers, as on the crowns of Hwangnam-daechong and Cheonmachong, with a small gold tree (出) in each lobe. Crimson, after the king’s red. The crest is the chronicle’s invention. The frame, a four-lobed cloud cross on white, follows the general shape of the modern Gyeongju Kim crest and stands for Silla; the modern crest is recent, so the crown inside is drawn from the seventh century.',
		crestNoteKo: '신라 금관. 출(出)자 모양 가지와 사슴뿔을 본떴고(황남대총, 천마총), 네 잎마다 작은 금빛 나무가 선다. 붉은색은 임금의 붉은 옷에서. 문장은 연대기가 지어낸 것이다. 흰 바탕의 네 잎 구름 틀은 오늘날 경주 김씨 문장의 큰 모양을 따른 것으로, 신라를 뜻한다. 오늘날의 문장은 근래 것이므로 안의 금관는 7세기에서 길어 왔다.',
		name: 'Silla Kim',
		korean: '신라 김씨',
		hanja: '新羅 金氏',
		entity: 'clan',
		kingdom: 'silla',
		title: 'Royal Kim line of Silla (Alji)',
		tagline: 'Alji’s house. Sacred Bone queens, then the True Bone line that finished Samhan.',
		nature: 'The crown after the omen-kings is this house. Hyukgosé and Alyoung sit beside it as the sacred exception, egg and dragon, not as Kim. From Alji on, the royal family is these names: Jinhung, Sunduk, Jinduk, Gotaso, Munhee, Munmu. Sacred Bone while holiness still kept ordinary bone off the throne. True Bone when Chunchu broke that spell. Blood and marriage both count. Era identity is bon-gwan plus Kim. Later records call them Gyungju Kim (경주 김씨). The Gaya Kim line that came in with Golden Gaya’s surrender is a different house.',
		arc: 'Jinpyung reigns for half a century and leaves three Sacred Bone daughters. Sunduk and Jinduk hold a holiness the country outgrows. Chunchu takes the first True Bone crown. Munmu finishes Samhan. The bone-rank story, told as this house’s names.',
		aliases: [
			'Silla Kim',
			'Kim of Silla',
			'신라 김씨',
			'Surabol Kim',
			'Kim of Surabol',
			'Royal Silla Kim',
			'Gyungju Kim',
			'경주 김씨',
			'Kim of Gyungju',
			'慶州金氏',
			'Silla Royal Family',
			'The Silla Royal Family',
			'Royal House of Silla',
			'신라 왕실',
			'Surabol royal house',
			'Sacred Bone house'
		]
	},
	{
		id: 'clan-surabol-lee', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_surabol_lee.jpg?v=1794205156192',
		crest: '/crests/clans/surabol-lee.png',
		crestNote: 'Mount Yang above the Alcheon stream: Alchun Yangsan-chon. White with indigo. The crest is the chronicle’s invention. The frame, a four-lobed cloud cross on white, follows the general shape of the modern Gyeongju Kim crest and stands for Silla; the modern crest is recent, so the motif inside is drawn from the seventh century.',
		crestNoteKo: '양산 위로 알천이 흐른다(알천 양산촌). 흰 바탕에 남빛. 문장은 연대기가 지어낸 것이다. 흰 바탕의 네 잎 구름 틀은 오늘날 경주 김씨 문장의 큰 모양을 따른 것으로, 신라를 뜻한다. 오늘날의 문장은 근래 것이므로 안의 무늬는 7세기에서 길어 왔다.',
		name: 'Surabol Lee',
		korean: '경주 이씨',
		hanja: '徐羅伐 李氏',
		entity: 'clan',
		kingdom: 'silla',
		title: 'Lee line of Alchun · Geupnyang-bu',
		tagline: 'Alpyung’s house — first dig at Najung, first elder seat.',
		arc: 'Founding elder Alpyung of Alchun Yangsan-chon (알천 양산촌), head of Geupnyang-bu (급량부). Era identity: Surabol Lee (서라벌 이씨); modern bon-gwan Gyungju Lee (경주 이씨). True Bone by founding blood — one of the six lines the egg-born king raised.',
		aliases: ['Surabol Lee', 'Lee of Surabol', 'Gyeongju Lee', '경주 이씨', '이씨', '李氏']
	},
	{
		id: 'clan-surabol-choi', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_surabol_choi.jpg?v=1794205156003',
		crest: '/crests/clans/surabol-choi.png',
		crestNote: 'A tiger’s face, after the tiger guardians of the Silla zodiac and the tiger that won Alchun his Council mat: Dolsan Goheo-chon. White with tiger brown. The crest is the chronicle’s invention. The frame, a four-lobed cloud cross on white, follows the general shape of the modern Gyeongju Kim crest and stands for Silla; the modern crest is recent, so the motif inside is drawn from the seventh century.',
		crestNoteKo: '호랑이 얼굴. 신라 십이지신의 호랑이와 알천에게 회의 자리를 얻어 준 호랑이에서 왔다(돌산 고허촌). 흰 바탕에 범빛 갈색. 문장은 연대기가 지어낸 것이다. 흰 바탕의 네 잎 구름 틀은 오늘날 경주 김씨 문장의 큰 모양을 따른 것으로, 신라를 뜻한다. 오늘날의 문장은 근래 것이므로 안의 무늬는 7세기에서 길어 왔다.',
		name: 'Surabol Choi',
		korean: '경주 최씨',
		hanja: '徐羅伐 崔氏',
		entity: 'clan',
		kingdom: 'silla',
		title: 'Choi line of Dolsan · Saryang-bu',
		tagline: 'Sobuldori’s house — Alchun’s ancestor, Saryang-bu and the older courtesy.',
		arc: 'Founding elder Sobuldori of Dolsan Goheo-chon (돌산 고허촌), head of Saryang-bu (사량부). Era: Surabol Choi (서라벌 최씨); modern Gyungju Choi (경주 최씨). Alchun of the Hwarang descends this line through a younger son — good bone, wrong branch — and earns his Council mat with a tiger.',
		aliases: ['Surabol Choi', 'Choi of Surabol', 'Gyeongju Choi', '경주 최씨', '최씨', '崔氏']
	},
	{
		id: 'clan-surabol-jeong', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_surabol_jeong.jpg?v=1794205156171',
		crest: '/crests/clans/surabol-jeong.png',
		crestNote: 'A bundle of wooden slips (목간), after the writing slips found at Anapji and Hamanseong: Bonpi-bu keeps the registers. White with crimson. The crest is the chronicle’s invention. The frame, a four-lobed cloud cross on white, follows the general shape of the modern Gyeongju Kim crest and stands for Silla; the modern crest is recent, so the motif inside is drawn from the seventh century.',
		crestNoteKo: '나무쪽(목간) 한 묶음. 안압지와 함안 성산산성에서 나온 글씨 쪽에서 왔고, 본피부가 장부를 맡는다. 흰 바탕에 붉은색. 문장은 연대기가 지어낸 것이다. 흰 바탕의 네 잎 구름 틀은 오늘날 경주 김씨 문장의 큰 모양을 따른 것으로, 신라를 뜻한다. 오늘날의 문장은 근래 것이므로 안의 무늬는 7세기에서 길어 왔다.',
		name: 'Surabol Jung',
		korean: '경주 정씨',
		hanja: '徐羅伐 鄭氏',
		entity: 'clan',
		kingdom: 'silla',
		title: 'Jung line of Chuisan · Bonpi-bu',
		tagline: 'Jibekho’s house — lineage, census, who counts as bone.',
		arc: 'Founding elder Jibekho of Chuisan Jinji-chon (취산 진지촌), head of Bonpi-bu (본피부). Era: Surabol Jung (서라벌 정씨); modern Gyungju Jung (경주 정씨). The department that keeps registers echoes in every later bone-rank quarrel.',
		aliases: ['Surabol Jeong', 'Jeong of Surabol', 'Gyeongju Jeong', '경주 정씨', '정씨', '鄭氏', 'Jung clan']
	},
	{
		id: 'clan-surabol-son', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_surabol_son.jpg?v=1794205156652',
		crest: '/crests/clans/surabol-son.png',
		crestNote: 'A great tree: Musan Daesu-chon, the Great Tree village. White with forest green. The crest is the chronicle’s invention. The frame, a four-lobed cloud cross on white, follows the general shape of the modern Gyeongju Kim crest and stands for Silla; the modern crest is recent, so the motif inside is drawn from the seventh century.',
		crestNoteKo: '큰 나무(무산 대수촌). 흰 바탕에 숲빛 초록. 문장은 연대기가 지어낸 것이다. 흰 바탕의 네 잎 구름 틀은 오늘날 경주 김씨 문장의 큰 모양을 따른 것으로, 신라를 뜻한다. 오늘날의 문장은 근래 것이므로 안의 무늬는 7세기에서 길어 왔다.',
		name: 'Surabol Son',
		korean: '경주 손씨',
		hanja: '徐羅伐 孫氏',
		entity: 'clan',
		kingdom: 'silla',
		title: 'Son line of Musan · Jeomnyang-bu',
		tagline: 'Gurema’s house — Musan hall, oldest pride.',
		arc: 'Founding elder Gurema of Musan Daesu-chon (무산 대수촌), head of Jeomnyang-bu (점량부). Era: Surabol Son (서라벌 손씨); modern Gyungju Son (경주 손씨).',
		aliases: ['Surabol Son', 'Son of Surabol', 'Gyeongju Son', '경주 손씨', '손씨', '孫氏']
	},
	{
		id: 'clan-surabol-bae', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_surabol_bae.jpg?v=1794205155953',
		crest: '/crests/clans/surabol-bae.png',
		crestNote: 'A gold mountain and the wall of its hill fort: Gumsan Gari-chon. White with teal grey. The crest is the chronicle’s invention. The frame, a four-lobed cloud cross on white, follows the general shape of the modern Gyeongju Kim crest and stands for Silla; the modern crest is recent, so the motif inside is drawn from the seventh century.',
		crestNoteKo: '금빛 산과 산성의 성벽(금산 가리촌). 흰 바탕에 청회색. 문장은 연대기가 지어낸 것이다. 흰 바탕의 네 잎 구름 틀은 오늘날 경주 김씨 문장의 큰 모양을 따른 것으로, 신라를 뜻한다. 오늘날의 문장은 근래 것이므로 안의 무늬는 7세기에서 길어 왔다.',
		name: 'Surabol Bae',
		korean: '경주 배씨',
		hanja: '徐羅伐 裴氏',
		entity: 'clan',
		kingdom: 'silla',
		title: 'Bae line of Gumsan · Hangi-bu',
		tagline: 'Jita’s house — gold mountain, hill forts, Hangi-bu.',
		arc: 'Founding elder Jita of Gumsan Gari-chon (금산 가리촌), head of Hangi-bu (한기부). Era: Surabol Bae (서라벌 배씨); modern Gyungju Bae (경주 배씨).',
		aliases: ['Surabol Bae', 'Bae of Surabol', 'Gyeongju Bae', '경주 배씨', '배씨', '裴氏']
	},
	{
		id: 'clan-surabol-seol', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_surabol_seol.jpg?v=1794205156480',
		crest: '/crests/clans/surabol-seol.png',
		crestNote: 'A long-necked Silla jar and the one smoke of the house’s six hearths: Myeonghwalsan Goya-chon. White with plum. The crest is the chronicle’s invention. The frame, a four-lobed cloud cross on white, follows the general shape of the modern Gyeongju Kim crest and stands for Silla; the modern crest is recent, so the motif inside is drawn from the seventh century.',
		crestNoteKo: '목이 긴 신라 항아리와 여섯 아궁이가 함께 올리는 연기 한 줄(명활산 고야촌). 흰 바탕에 자주색. 문장은 연대기가 지어낸 것이다. 흰 바탕의 네 잎 구름 틀은 오늘날 경주 김씨 문장의 큰 모양을 따른 것으로, 신라를 뜻한다. 오늘날의 문장은 근래 것이므로 안의 무늬는 7세기에서 길어 왔다.',
		name: 'Surabol Sul',
		korean: '경주 설씨',
		hanja: '徐羅伐 薛氏',
		entity: 'clan',
		kingdom: 'silla',
		title: 'Sul line of Myunghwalsan · Seupbi-bu',
		tagline: 'Hojin’s house — wet rites, six hearths bound to one smoke.',
		arc: 'Founding elder Hojin of Myunghwalsan Goya-chon (명활산 고야촌), head of Seupbi-bu (습비부). Era: Surabol Sul (서라벌 설씨); modern Gyungju Sul (경주 설씨).',
		aliases: ['Surabol Seol', 'Seol of Surabol', 'Gyeongju Seol', '경주 설씨', '설씨', '薛氏']
	},
	{
		id: 'clan-geumgwan-kim', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_geumgwan_kim.jpg?v=1794205153544',
		crest: '/crests/clans/geumgwan-kim.png',
		crestNote: 'Twin fish round a flower, over an iron ingot (덩이쇠). Ingots are found by the hundred in Gaya tombs; the twin fish is the old sign of Gimhae, but nobody can date it to Suro’s time. The scalloped sun disc follows the general shape of the modern Gimhae Kim crest, which is recent; the motif is drawn from the Gaya age. Charcoal on white. The crest is the chronicle’s invention.',
		crestNoteKo: '꽃을 사이에 둔 쌍어 아래 덩이쇠. 가야 무덤에서는 덩이쇠가 수백 개씩 나오고, 쌍어는 김해의 오래된 표지이지만 수로의 때까지 올려 잡을 근거는 없다. 물결무늬 해 모양 틀은 오늘날 김해 김씨 문장의 큰 모양을 따른 것이고, 그 문장은 근래 것이므로 안의 무늬는 가야 때에서 길어 왔다. 흰 바탕에 숯빛. 문장은 연대기가 지어낸 것이다.',
		name: 'Gaya Kim',
		korean: '김해 김씨 · 금관 김씨',
		hanja: '加耶 金氏',
		entity: 'clan',
		kingdom: 'gaya',
		title: 'Kim line from Golden Gaya (Suro)',
		tagline: 'Last princely blood of Gaya — Yushin’s edge inside Silla’s True Bone.',
		arc: 'The Kim surname that arrived when Golden Gaya fell. Suro and Queen Hu (by marriage), Ijinasi’s brother-line claim, Muryuk’s surrender, Seohyun in the steam, Yushin and Munhee inside Silla’s True Bone — periphery loyalty that out-loves the centre without erasing the Gaya origin. Modern records split the name between Gimhae Kim (김해 김씨) and Gumgwan Kim (금관 김씨).',
		aliases: [
			'Gaya Kim',
			'Kim of Gaya',
			'Gumgwan Kim',
			'Kim · Golden Gaya line',
			'김해 김씨',
			'금관 김씨',
			'金官金氏'
		]
	},
	{
		id: 'clan-buyeo', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_buyeo.jpg?v=1794205153572',
		crest: '/crests/clans/buyeo.png',
		crestNote: 'The Seven-Branched Sword, Baekje’s gift to Wa (Isonokami Shrine). Black on white, in the round frame of Baekje. The crest is the chronicle’s invention.',
		crestNoteKo: '칠지도, 백제가 왜에 보낸 선물(이소노카미 신궁). 흰 바탕에 검정, 백제의 둥근 틀. 문장은 연대기가 지어낸 것이다.',
		name: 'Buyeo',
		korean: '부여',
		hanja: '扶餘',
		entity: 'clan',
		kingdom: 'baekje',
		title: 'Royal house of Baekje',
		tagline: 'The kings’ surname — fifty sons, five who matter, one throne.',
		arc: 'Euija’s house and the princes who inherit or lose the mark: Yung, Tae, Hyo, Yun, Pung. Maternal Eight-Clan claims ride underneath the Buyeo name. The house keeps its own shaman. The princes are walked past her before a name is chosen. Euija can laugh at gods and still leave her in the building. The Tamla reader he hires for sport is a second mouth, not this one.',
		aliases: ['Buyeo royal house', 'Buyeo', '부여', '扶餘', 'Royal house of Baekje']
	},
	{
		id: 'clan-satek', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_satek.jpg?v=1794205155076',
		crest: '/crests/clans/satek.png',
		greatCrest: '/crests/baekje-clans/satek-crest.png',
		crestNote: 'A censer phoenix, after the phoenix on the Gilt-bronze Incense Burner of Neungsan-ri. Purple for the first rank. The crest is the chronicle’s invention; the burner is real.',
		crestNoteKo: '대향로의 봉황. 능산리 금동대향로 꼭대기의 봉황을 본떴다. 자줏빛은 첫째 품계. 문장은 연대기가 지어낸 것이고, 향로는 실제 유물이다.',
		name: 'Satek',
		korean: '사택',
		hanja: '沙宅',
		entity: 'clan',
		kingdom: 'baekje',
		title: 'One of the Eight Great Clans',
		tagline: 'Queen’s sleeve and Prime Minister’s chair — until Euija cuts both.',
		arc: 'Holds Queen Satek (Gyogi’s mother) and Minister Satek’s ministry in the same generation — the sleeve that kept Euija waiting until thirty, then lost Gyogi and Kimi to the island exile in 642. Yung’s maternal claim later. The purge of 655 empties their Deer Rock seats. Their shaman is asked before a sleeve moves a gate day. The exile takes the queen. It does not retire the question.',
		aliases: ['Satek', '사택', '沙宅', 'Satek clan']
	},
	{
		id: 'clan-yunbi', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_yunbi.jpg?v=1794205157115',
		crest: '/crests/clans/yunbi.png',
		greatCrest: '/crests/baekje-clans/yunbi-crest.png',
		crestNote: 'A swallow: 燕 is the swallow. Sea green, for a harbour house. The crest is the chronicle’s invention.',
		crestNoteKo: '제비. 燕은 제비다. 포구의 가문이라 바다빛 초록. 문장은 연대기가 지어낸 것이다.',
		name: 'Yunbi',
		korean: '연비',
		hanja: '燕比',
		entity: 'clan',
		kingdom: 'baekje',
		title: 'One of the Eight Great Clans',
		tagline: 'Harbour arithmetic and a different 연 — never Yeon Gesomun’s house.',
		arc: 'Elder Yunbi and Lady Yunbi speak for berths and vetoes. Not Prince Yun’s Buyeo 연, not Goguryeo’s 淵. Their shaman is asked before a berth is promised.',
		aliases: ['Yunbi', '연비', '燕比', 'Yunbi clan']
	},
	{
		id: 'clan-jinmo', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_jinmo.jpg?v=1794205155086',
		crest: '/crests/clans/jinmo.png',
		greatCrest: '/crests/baekje-clans/jinmo-crest.png',
		crestNote: 'The end-tile lotus of Sabi, after the roof tiles of the palace and Busosan. Scarlet for the second rank. The crest is the chronicle’s invention; the tiles are real.',
		crestNoteKo: '사비 막새의 연꽃. 궁과 부소산 기와를 본떴다. 붉은빛은 둘째 품계. 문장은 연대기가 지어낸 것이고, 기와는 실제 유물이다.',
		name: 'Jinmo',
		korean: '진모',
		hanja: '眞牟',
		entity: 'clan',
		kingdom: 'baekje',
		title: 'One of the Eight Great Clans',
		tagline: 'Prestige house — Prince Tae’s maternal whisper.',
		arc: 'Counted among the eight that seat and unseat kings. Tae is their quiet claim among Euija’s five. Their shaman is consulted before a claim is spoken aloud.',
		aliases: ['Jinmo', '진모', '眞牟', 'Jinmo clan']
	},
	{
		id: 'clan-mokli', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_mokli.jpg?v=1794205155192',
		crest: '/crests/clans/mokli.png',
		greatCrest: '/crests/baekje-clans/mokli-crest.png',
		crestNote: 'The silver cap flower (은화관식), which Baekje officials of the sixth rank and up wore (Samguk Sagi). It is also a budding tree, 木. The crest is the chronicle’s invention.',
		crestNoteKo: '은화관식. 사비의 6품 이상 관리가 관에 꽂았다(삼국사기). 싹트는 나무, 곧 木이기도 하다. 문장은 연대기가 지어낸 것이다.',
		name: 'Mokli',
		korean: '목리',
		hanja: '木刕',
		entity: 'clan',
		kingdom: 'baekje',
		title: 'One of the Eight Great Clans',
		tagline: 'Timber and eastern berths — Pung’s maternal look across the water.',
		arc: 'The house that already faces the East before the court parks a prince there. Pungjang’s restoration wears their grain as much as Buyeo blood. Their shaman is asked before a ship is sent east.',
		aliases: ['Mokli', '목리', 'Mokli clan']
	},
	{
		id: 'clan-hae', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_hae.jpg?v=1794205154988',
		crest: '/crests/clans/hae.png',
		greatCrest: '/crests/baekje-clans/hae-crest.png',
		crestNote: 'A sun ringed with flames, for 解 read as the native 해, sun (a reading, not settled). Deep blue. The crest is the chronicle’s invention.',
		crestNoteKo: '불꽃에 둘러싸인 해. 解를 토박이말 해로 읽은 것이다(정설은 아니다). 짙은 남빛. 문장은 연대기가 지어낸 것이다.',
		name: 'Hae',
		korean: '해',
		hanja: '解',
		entity: 'clan',
		kingdom: 'baekje',
		title: 'One of the Eight Great Clans',
		tagline: 'Coast salt — Prince Yun’s maternal hook.',
		arc: 'Harbour house among the eight. Easy to overlook in succession theatre; useful when ships matter. Their shaman is asked before a fleet moves.',
		aliases: ['Hae', '해', '解', 'Hae clan']
	},
	{
		id: 'clan-baek', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_baek.jpg?v=1794205153460',
		crest: '/crests/clans/baek.png',
		greatCrest: '/crests/baekje-clans/baek-crest.png',
		crestNote: 'The coin pattern, after the wuzhu bricks of Songsan-ri and the coins on King Muryeong’s land deed. Yellow, the colour of the lesser ranks. The crest is the chronicle’s invention.',
		crestNoteKo: '오수전 무늬. 송산리 벽돌과 무령왕 매지권의 동전을 본떴다. 노랑은 낮은 품계의 빛. 문장은 연대기가 지어낸 것이다.',
		name: 'Bek',
		korean: '백',
		hanja: '苩',
		entity: 'clan',
		kingdom: 'baekje',
		title: 'One of the Eight Great Clans',
		tagline: 'One of the eight sleeves on Deer Rock.',
		arc: 'Named with the Great Clans that own Assembly chairs before Euija seats his sons over them. Like the other great houses, they keep a shaman and ask her before Deer Rock votes.',
		aliases: ['Baek', '백', 'Baek clan']
	},
	{
		id: 'clan-guk', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_guk.jpg?v=1794205153449',
		crest: '/crests/clans/guk.png',
		greatCrest: '/crests/baekje-clans/guk-crest.png',
		crestNote: 'The chimi, the roof ornament of halls of state, after the pieces from Busosan; 國 is the state. Cinnabar on yellow. The crest is the chronicle’s invention.',
		crestNoteKo: '치미. 부소산에서 나온 관청 지붕 장식을 본떴다. 國은 나라다. 노랑 바탕에 주홍. 문장은 연대기가 지어낸 것이다.',
		name: 'Guk',
		korean: '국',
		hanja: '國',
		entity: 'clan',
		kingdom: 'baekje',
		title: 'One of the Eight Great Clans',
		tagline: 'One of the eight sleeves on Deer Rock.',
		arc: 'Named with the Great Clans; emptied with them in 655. Like the other great houses, they keep a shaman and ask her before Deer Rock votes.',
		aliases: ['Guk', '국', 'Guk clan']
	},
	{
		id: 'clan-ahn', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_ahn.jpg?v=1794205153561',
		crest: '/crests/clans/ahn.png',
		greatCrest: '/crests/baekje-clans/ahn-crest.png',
		crestNote: 'A guardian-face tile, facing the viewer, to keep a hall from harm. Indigo on yellow. Ahn itself is the chronicle’s invention, and so is the crest.',
		crestNoteKo: '정면을 보는 귀면와. 집을 지키는 얼굴이다. 노랑 바탕에 쪽빛. 안씨도 문장도 연대기가 지어낸 것이다.',
		name: 'Ahn',
		korean: '안',
		hanja: '安',
		entity: 'clan',
		kingdom: 'baekje',
		title: 'One of the Eight Great Clans',
		tagline: 'One of the eight sleeves on Deer Rock.',
		arc: 'Named with the Great Clans; emptied with them in 655. Like the other great houses, they keep a shaman and ask her before Deer Rock votes. Their seat is Usul, the big field of Hanbat (today’s Daejeon), astride the eastern road to the Charcoal Pass. Invention, house and seat both: the Ahn are not among the eight surnames the Chinese histories give.',
		aliases: ['Ahn', '안', 'Ahn clan']
	},
	{
		id: 'clan-gwishil', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_gwishil.jpg?v=1794205154986',
		crest: '/crests/clans/gwishil.png',
		crestNote: 'A hill-fort wall with a beacon fire (봉수), for the house that raised the Restoration Army. Earth brown on white, in the round frame of Baekje. The crest is the chronicle’s invention. Gwishil has no surviving Korean lineage.',
		crestNoteKo: '봉수가 오르는 산성의 성벽, 부흥군을 일으킨 집안. 흰 바탕에 흙빛 갈색, 백제의 둥근 틀. 문장은 연대기가 지어낸 것이다. 귀실씨는 한국에 이어진 계보가 없다.',
		name: 'Gwishil',
		korean: '귀실',
		hanja: '鬼室',
		entity: 'clan',
		kingdom: 'baekje',
		title: 'House of Gwishil Boksin',
		tagline: 'Not Eight-Clan furniture — the muscle that builds the Restoration Army.',
		arc: 'Boksin’s surname. Frontier competence the Deer Rock houses never invited to lunch, then needed after Sabi. Even this house keeps a shaman of its own.',
		aliases: ['Gwishil', '귀실', '鬼室', 'Gwishil clan']
	},
	{
		id: 'clan-go', avatar: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/cln_go.jpg?v=1794205153605',
		crest: '/crests/clans/go.png',
		crestNote: 'The sun and its three-legged crow (삼족오), as on the tomb murals of Goguryeo, on a pentagon shield, the chronicle’s sign for Goguryeo. Blue on white. The crest is the chronicle’s invention. Modern Go crests are recent; this one is drawn from the seventh century.',
		crestNoteKo: '해와 삼족오(고구려 고분벽화), 오각 방패 위에. 오각 방패는 연대기가 고구려에 붙인 표지다. 흰 바탕에 푸른색. 문장은 연대기가 지어낸 것이다. 오늘날 고씨 문장은 근래 것이고, 이것은 7세기에서 길어 왔다.',
		name: 'Go',
		korean: '횡성 고씨 · 橫城 高氏',
		hanja: '高氏',
		entity: 'clan',
		kingdom: 'goguryeo',
		title: 'Royal Go house of Goguryeo',
		tagline: 'Hae Jumong takes Go at the founding — until Yeon makes the crown a formality.',
		arc: 'The royal Go line Jumong founds and Youngryu and Bojang wear — Sosuno joins by marriage from the Yeon hall. Yeon’s Supreme Commander leaves the name on the lintel and empties it of command. Modern Joseon-era records attach the bon-gwan Hoengsung (횡성 고씨 / 橫城 高氏); in-period the house is simply Go.',
		aliases: ['Go', 'Go house', 'Go clan', 'Royal Go', '고씨', '高氏', '횡성 고씨', '橫城 高氏']
	}

];

// ————————————————————————— the nations —————————————————————————
export const NATIONS: Person[] = [
	{
		id: 'nation-silla',
		name: 'Silla',
		korean: '신라',
		hanja: '新羅',
		entity: 'nation',
		kingdom: 'silla',
		groups: ['samhan'],
		born: -57,
		died: 935,
		title: 'The Divine Country',
		photo: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/nations/silla.jpg?v=1794205434837',
		photoCredit: 'Chumsungdae observatory, Gyungju — built under Queen Sunduk (Wikimedia Commons)',
		tagline: 'The Divine Country — smallest of the three, and the one left standing.',
		ideology: 'Caste traditionalism → diplomatic modernizer',
		ideologyNote: 'Rigid bone rank that learns the West’s grammar to keep its own name on the lintel.',
		nature: 'Bone Rank sorts who may rule; the Harmony Council sorts who may act — and only when every noble agrees. Hwarang forge the boys who will either save the throne or rebel against it — elite of the elite, lettered and beautiful, with fighting forms the yards still name. Whoever wears the crown is understood to speak for the heavenly horse. Centralisation (Secretariat, the West alliance) is always a fight with the old halls.',
		arc: 'Founded, the legend says, when a white horse left an egg under a blue sky before the chiefs of six clans — a kingdom that would keep the moon on its banners and love as its quiet engine. Silla is the furthest from the West, the last to take Buddhism, the most rigid in caste — and the one that learns diplomacy because it cannot win alone. Under Queen Sunduk it survives; under Muyeol and Munmu it allies with the West to destroy Baekje and Goryeo, then turns and expels the West itself. It rules the unified peninsula for two and a half more centuries.',
		events: [
			{ year: -57, label: 'Founded at Surabol by Hyukgosé, the legend says.' },
			{ year: 532, label: 'Absorbs Golden Gaya.' },
			{ year: 660, label: 'Destroys Baekje with the West.' },
			{ year: 668, label: 'Destroys Goguryeo.' },
			{ year: 676, label: 'Expels the West; unifies the peninsula below the Tedong.' },
			{ year: 935, label: 'Ends, absorbed into Goryeo.' }
		],
		character: {
			traits: ['love', 'hwarang', 'honor', 'beauty', 'scholarly'],
			temper: 'Love, bonds, friendship. The feminine kingdom.',
			strengths:
				'Loyalty that spends a life. Gildal, Momal, and Ongunhae die for the king. The hwarang keep friendship like a rank.',
			weaknesses:
				'Love opens them. Sadaham dies of a friend. Jinhung is caught because he loved. Chunchu is driven mad by Gotaso.',
			said: 'Soft, pretty, and too fond of each other. A Silla man will die for a friend and forget the war.'
		},
		turns: [
			{ year: -57, event: 'Founding', who: 'Hyukgosé, 1st, the Egg King', episodes: ['Park Hyukgosé'], mark: 'rise' },
			{ year: 418, event: 'Momal', who: 'Nulji, 19th · Park Momal', episodes: ['Momal'], mark: 'low' },
			{ year: 553, event: 'The Han River', who: 'Jinhung, 24th, the Cloud King', episodes: ['King Jinhung'], mark: 'rise' },
			{
				year: 554,
				event: 'Battle of Gwansan',
				who: 'Jinhung, 24th, the Cloud King',
				episodes: ['King Jinhung', 'King Seong'],
				mark: 'high'
			},
			{ year: 676, event: 'Battle of Gibulpo', who: 'Munmu, 30th, later Purumir', episodes: ['Gibulpo'], mark: 'high' }
		],
		sobriquets: ['the Divine Country', 'Land of the Rooster Forest'],
		aliases: [
			'Silla',
			'the Divine Country',
			'Divine Country',
			'Land of the Rooster Forest',
			'Rooster Forest'
		],
		stills: ['/cover_silla.png', '/cpt_era_silla.jpg', '/ref_hanbok_silla.png', '/ship_silla.png']
	},
	{
		id: 'nation-baekje',
		name: 'Baekje',
		korean: '백제',
		hanja: '百濟',
		entity: 'nation',
		kingdom: 'baekje',
		groups: ['samhan'],
		born: -18,
		died: 660,
		title: 'Land of the Heavenly Deer',
		photo: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/nations/baekje.jpg?v=1794205434679',
		photoCredit: 'Gilt-bronze Incense Burner of Baekje, National Treasure no. 287 (Wikimedia Commons)',
		tagline: 'Land of the Heavenly Deer — most refined of the three, teacher of the East.',
		ideology: 'Maritime aristocratic cosmopolitanism',
		ideologyNote: 'Sea-lane polish, clan vetoes, and a court that taught the islands manners.',
		nature: 'Eight Great Clans and a Ministers’ Assembly that can move on a plurality — faster than Silla, bloodier in the street. Royal Buyeo sits above a permanent Satek–Yunbi knife-fight; kings who purge the chairs inherit the emptiness. Of the three, Baekje sits closest to the eastern islands in manners: polished courts, sea-lane taste, a habit of teaching neighbours how a capital should look. The crown binds the heavenly deer — lose the crown, and the deer’s door closes.',
		arc: 'Founded by Onjo, a son of Jumong who came south when the throne of Goryeo went to another brother — settling where a heavenly deer showed the door between earth and the yellow sky, under stars the court would later read for loyalty. Baekje is the kingdom of the sea lanes: it gives the East writing, Buddhism and temple architects, and fights Silla for three centuries over the Han valley. Its court is owned by eight great clans, and its last king breaks the clans only to find he has broken the kingdom. It falls in 660; the Baekje Restoration Army (BRA) dies at the White River in 663.',
		events: [
			{ year: -18, label: 'Founded at Wirye Fortress by Onjo.' },
			{ year: 371, label: 'At Pyongyang, Goguryeo’s king dies by a stray arrow.' },
			{ year: 538, label: 'Capital moves to Sabi.' },
			{ year: 660, label: 'Sabi falls to the Silla–Western alliance.' },
			{ year: 663, label: 'The BRA fails at the White River.' }
		],
		character: {
			traits: ['merchant', 'talented', 'cosmopolitan', 'intelligent', 'practical'],
			temper: 'Creativity, wealth, intelligence. The variable kingdom.',
			strengths:
				'They adapt, and they travel. After the capital dies, Baekje is still alive in Japan. They hear the news first. Ships everywhere. Euija is the one who thinks of the alliance with Goguryeo.',
			weaknesses:
				'A thin center. Loyalty and morality belong to the clan, not the crown. The houses fight, the court rots, and a king who clears the room finds he has cleared the kingdom.',
			said: 'Rich, clever, and not to be trusted. A Baekje man will sell you the tide and leave on it.'
		},
		turns: [
			{ year: -18, event: 'Founding', who: 'Onjo, the First', episodes: ['Onjo'], mark: 'rise' },
			{
				year: 371,
				event: 'Battle of Pyongyang',
				who: 'Gunchogo, the 13th',
				episodes: ['King Gunchogo'],
				mark: 'high'
			},
			{ year: 642, event: 'Fall of Daeya', who: 'Euija, the 31st', episodes: ['The Morning Star'], mark: 'rise' },
			{
				year: 660,
				event: 'Fall of Sabi',
				who: 'Euija, the 31st · Gyebek',
				episodes: ['Gyebek', 'Hwangsan Field', 'Buyeo Euija'],
				mark: 'low'
			},
			{ year: 663, event: 'Battle of White River', who: 'Prince Pung · Boksin', episodes: ['White River'], mark: 'fall' }
		],
		sobriquets: ['Land of the Heavenly Deer', 'Land of the Lord Buddha'],
		aliases: [
			'Baekje',
			'Land of the Heavenly Deer',
			'Land of the Lord Buddha',
			'Heavenly Deer'
		],
		stills: ['/cover_baekje.png', '/cpt_era_baekje.jpg', '/ref_hanbok_baekje_gaya.png', '/ship_baekje.png', '/pl_baekje_satek_mansion.png', '/flag_baekje_restoration.png']
	},
	{
		id: 'nation-goguryeo',
		name: 'Goguryeo',
		korean: '고구려',
		hanja: '高句麗',
		entity: 'nation',
		kingdom: 'goguryeo',
		groups: ['samhan'],
		born: -37,
		died: 668,
		title: 'Kingdom of Jumong',
		photo: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/nations/goguryeo.jpg?v=1794205434882',
		photoCredit: 'The Gwanggeto Stele at Ji’an — erected 414 (Wikimedia Commons)',
		tagline: 'People of Jumong — five commanderies that were five animal tribes, and the wall that stalled two empires.',
		ideology: 'Martial ethnostate',
		ideologyNote: 'Frontier power politics; 겨레 spoken as if it were a constitution.',
		nature: 'High Summit of regional commands — the Five Tribes wearing later titles. Kings who pay tribute for another decade of quiet. After 642, a Supreme Commander and a Grand Herald speak for the 겨레 over a nephew-king — force in place of committee. The common tongue of the age is Goryeo; Yeon alone says Goguryeo, as if the longer name were a wall. Cold marches, sealed capital, will recited until it becomes weather — and the crown that binds the three-legged crow. Yeon hall versus Go hall is the private war under the public one.',
		arc: 'Founded by Jumong the archer under the three-legged crow of the sun — a red kingdom of will that would rather break than bend. Jolbon’s five animal roofs become the five 부; the crow tribe is the eastern commandery the Yeons keep. Grown under Gwanggeto into the great power of Northeast Asia, Goryeo spends its final century as the wall between the peninsula and two western empires: it destroys the West invasions, turns back Taizong at Ansi, and breaks army after army. What no emperor could do, succession did: after Yeon Gesomun dies his sons turn on each other, and in 668 his eldest guides the Western army to Pyongyang. A shard of the crown walks north into the millet — and the sentence does not stop.',
		events: [
			{ year: -37, label: 'Founded at Jolbon by Jumong — five tribes become five commanderies.' },
			{ year: 371, label: 'King Gogugwon dies by a stray arrow at Pyongyang.' },
			{ year: 413, label: 'Gwanggeto dies; his stele lists his conquests.' },
			{ year: 612, label: 'Destroys the West at the Salsu.' },
			{ year: 645, label: 'Turns back Taizong at Ansi.' },
			{ year: 668, label: 'Pyongyang falls to the Silla–Western alliance.' },
			{ year: 698, label: 'Balhae rises — the sentence kept.' }
		],
		character: {
			traits: ['warrior', 'militaristic', 'fierce', 'martial', 'loyal'],
			temper: 'Bravery, war, intensity. The masculine kingdom.',
			strengths: 'Large, and strong. They turn the Chinese invasions. They rule the northern tribes.',
			weaknesses:
				'Rigid, and violent. The Grand Commander can be taken by force. A fortress with a big enough ego will not hear the capital. Ansi holds an emperor and will not hold still for Pyongyang.',
			said: 'Hard, proud, and too ready to draw. A Goguryeo man answers an insult with a wall.'
		},
		turns: [
			{ year: -37, event: 'Founding', who: 'Jumong, 1st, the Founder', episodes: ['Jumong'], mark: 'rise' },
			{ year: 244, event: 'Sack of Hwando', who: 'Dongcheon, 11th', episodes: ['King Dongcheon'], mark: 'low' },
			{ year: 292, event: 'Death of Dalga', who: 'Dalga', episodes: ['Ulbul'], mark: 'fall' },
			{ year: 313, event: 'Fall of Lelang', who: 'Ulbul, the Salt Merchant', episodes: ['Ulbul'], mark: 'rise' },
			{
				year: 391,
				event: "Gwanggeto's wars",
				who: 'Gwanggeto, 19th, the Conqueror',
				episodes: ['King Gwanggeto', 'The Stele'],
				mark: 'high'
			},
			{ year: 427, event: 'Move to Pyongyang', who: 'Jangsu, 20th, the Restorer', mark: 'rise' },
			{ year: 475, event: 'Sack of Hansung', who: 'Jangsu, 20th, the Restorer', episodes: ['Gaero'], mark: 'high' },
			{ year: 612, event: 'Battle of Salsu', who: 'Eulji Mundeok', episodes: ['Eulji Mundeok'], mark: 'hold' },
			{
				year: 642,
				event: "Yeon's coup",
				who: 'Youngryu, 27th, the Builder · Gesomun',
				episodes: ['The Revolt'],
				mark: 'fall'
			},
			{ year: 645, event: 'Siege of Ansi', who: 'The Guardian of Ansi', episodes: ['Lord of Ansi'], mark: 'hold' },
			{ year: 668, event: 'Fall of Pyongyang', who: 'Bojang, 28th, the Puppet', episodes: ['Yeon Namsan'], mark: 'low' }
		],
		sobriquets: ['Kingdom of Jumong', 'People of Jumong'],
		aliases: [
			'Goguryeo',
			'Goryeo',
			'고려',
			'Kingdom of Jumong',
			'People of Jumong'
		],
		stills: ['/cover_goguryeo.png', '/cpt_era_goguryeo.jpg', '/ref_hanbok_goguryeo.png', '/ship_goguryeo.png']
	},
	{
		id: 'nation-buyeo',
		name: 'Buyeo',
		korean: '부여',
		hanja: '扶餘',
		entity: 'nation',
		kingdom: 'buyeo',
		groups: ['samhan'],
		born: -86,
		died: 22,
		bornApprox: true,
		title: 'The northern river-capital',
		photo: '/pl_buyeo_yard.png',
		photoCredit: 'Northern Buyeo timber yard — chronicle place still (pl_buyeo_yard)',
		tagline: 'Gumwa’s timber yard — the roof that sheltered Yuhwa’s egg and hunted the boy it raised.',
		ideology: 'Foster-court conservatism',
		ideologyNote: 'A ledger-kingdom: eggs, heirs, and whether heaven files correctly.',
		nature: 'Burgundy court silk, packed-earth square, iron-boss doors on a river. Gumwa hosts what heaven abandons; Deso cannot bear being outshot; Galsa looks at the dirt; Jashin files the omen. Not Samhan. The north the chronicle flees.',
		arc: 'Northern Buyeo takes in Habek’s cast-out daughter and the egg that hatches Jumong. The yard teaches brothers to share a mark-stake until the foundling outgrows the house. Jumong slips the night nets; Deso’s hunt fails at the river of fish and turtles. Lady Ye raises Yuri here on half a sword. Deso dies in 22 when Goryeo comes back for the roof that would not keep him.',
		events: [
			{ label: 'Gumwa shelters Yuhwa; the egg hatches in the Buyeo hall.' },
			{ year: -37, label: 'Jumong flees south; the yard does not catch him.' },
			{ year: -19, label: 'Yuri leaves with a broken sword to take Jolbon’s throne.' },
			{ year: 22, label: 'Deso falls; Eastern Buyeo’s sentence ends.' }
		],
		sobriquets: ['Northern Buyeo', 'Dongbuyeo', 'the river-capital'],
		aliases: [
			'Northern Buyeo',
			'Dongbuyeo',
			'Eastern Buyeo',
			'the Buyeo yard',
			'Gumwa’s Buyeo'
		]
	},
	{
		id: 'nation-jolbon',
		name: 'Buyeo',
		korean: '졸본',
		hanja: '卒本',
		entity: 'nation',
		kingdom: 'jolbon',
		groups: ['samhan'],
		died: -37,
		title: 'Five roofs under pine',
		photo: '/pl_jumong_cave.png',
		photoCredit: 'Jumong Cavern at Jolbon — chronicle place still (pl_jumong_cave)',
		tagline: 'Tabal’s packed-earth country — crow largest among five animal tribes, until they vote a king.',
		ideology: 'Tribal confederacy',
		ideologyNote: 'Five ditches, one yard they hate to share — then one vote they cannot take back.',
		nature: 'Pine, millet, salt and iron. Yeon Tabal names the place Jolbon when an exile says Buyeo. Five animal roofs feud until a wet stranger splits an arrow. Song Yang’s pine country sits next door and is not the vote — it is the roof Jumong takes after, to get his friends back.',
		arc: 'Before Goryeo there is Jolbon: crow, horse, cow, pig, dog. They vote Jumong king in -37 and the name becomes a founding. The five tribes do not vanish; they become the five commanderies. The crow roof stays Yeon — eastern 대가, then Gesomun’s massacre. The cavern (국동대혈) is where the holy king prays; later commanders still come to ask permission.',
		events: [
			{ label: 'Five animal roofs feud in the ditches; crow is largest.' },
			{ year: -37, label: 'First summit; they vote Jumong king of Goryeo.' },
			{ year: -37, label: 'Jumong annexes Song Yang’s pine roof; Jolbon is a kingdom’s first capital.' }
		],
		sobriquets: ['the pine country', 'five roofs'],
		aliases: [
			'Jolbon',
			'졸본',
			'卒本',
			'Jolbon Buyeo'
		]
	},
	{
		id: 'nation-tang',
		name: 'the West',
		korean: '서국',
		hanja: '唐',
		entity: 'nation',
		kingdom: 'tang',
		groups: ['hwa'],
		born: 618,
		died: 907,
		title: 'The empire of the west',
		photo: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/nations/tang.jpg?v=1794205435163',
		photoCredit: 'Giant Wild Goose Pagoda, Chang’an — built 652 for Xuanzang’s scriptures (Wikimedia Commons)',
		tagline: 'The emperor’s armada and army — tower-ships with plain deep-red sails, and the host they carry.',
		ideology: 'Imperial civilizational universalism',
		ideologyNote: 'The West as self-appointed classroom for every smaller calendar.',
		nature: 'An empire that renames ministries around a taboo personal name and ships titled beasts instead of introductions. Investiture, hostages, and protectorates are how it turns allies into furniture.',
		arc: 'The dynasty that made Chang’an the largest city on earth. Under Taizong it subdues the steppe and calls its emperor Khan of Heaven; the one campaign it cannot finish is Goguryeo. Under Gaozong it succeeds at last — and then discovers its ally Silla will not hand over the peninsula it came for.',
		events: [
			{ year: 618, label: 'Founded from the wreck of the West.' },
			{ year: 630, label: 'Taizong breaks the Eastern Turks.' },
			{ year: 668, label: 'Takes Pyongyang — and claims the peninsula.' },
			{ year: 676, label: 'Pushed back out of Samhan by Silla.' }
		],
		aliases: ['Tang', 'the Tang', 'Imperial Armada', 'Imperial Army', '당 함대', '당군']
	},
	{
		id: 'nation-joseon',
		name: 'Joseon',
		korean: '조선',
		hanja: '朝鮮',
		entity: 'nation',
		kingdom: 'joseon',
		groups: ['samhan'],
		born: -2333,
		died: -108,
		bornApprox: true,
		title: 'The first name of the mandate',
		tagline: 'Old Joseon — Asadal’s court, and the word later ages keep borrowing.',
		nature: 'Heaven’s mandate made into a capital: sandalwood, garlic, mugwort, and a king who stays when gods leave. The name outlives the walls — Goryeo and later crowns still answer to it in dream and stele.',
		arc: 'Founded in the mythic age by Dangun, grandson of Heaven. Old Joseon holds the northern plains until betrayal opens Wanggum to the Han; the Four Commanderies follow. Centuries later Wang Geon raises Goryeo under Goguryeo’s shadow — and the chronicle still hears Joseon in the name of what endures.',
		events: [
			{ year: -2333, label: 'Dangun founds Asadal — so the legend dates it.' },
			{ year: -108, label: 'Wanggum falls; Old Joseon ends.' },
			{ year: 918, label: 'Wang Geon founds Goryeo — the name’s long echo.' }
		],
		aliases: ['Joseon', 'Old Joseon', 'Gojoseon', '조선']
	},
	{
		id: 'nation-gaya',
		name: 'Gaya',
		korean: '가야',
		hanja: '加耶',
		entity: 'nation',
		kingdom: 'gaya',
		groups: ['samhan'],
		born: 42,
		died: 562,
		bornApprox: true,
		title: 'The iron confederacy',
		tagline: 'Not one crown — a league of iron harbours and hill courts, until Silla took the map.',
		ideology: 'Confederate iron polity',
		ideologyNote: 'League of courts — iron and ships first, unanimity never. Six is the song; more is the ground.',
		nature:
			'Gaya is a confederacy, not a single throne. The egg-song names six — Golden, Great, Little, Star, Water, Old Peace — but the older world grew from Byunhan’s many small states along the Nakdong, and the mounds remember more polities than any tidy tablet. Early centuries answer from Garak / Golden Gaya at Gimhae; after the northern war around 400, the inland court at Great Gaya / Gara (Goryung) gathers the late league. Iron, stoneware, and ships to the East and Baekje are the shared grammar. “○○가야” is often a later label; contemporary mouths said Garak, Kara, Anra, Goja, Banpa. Six eggs are the chronicle’s mnemonic. The ground is a denser map.',
		arc: 'Tradition: in 42 six eggs hatch after Ibiga and the Lady of the Right View; Suro takes the shore, Ijinasi the larger hill; Queen Hu sails into Golden Gaya in 48. History’s harder outline: Byunhan chiefdoms harden into Gaya city-states; Golden Gaya leads the early iron age; Great Gaya leads the late one; Water Gaya / Anra talks when force fails. Golden Gaya yields in 532 so its blood may keep a sword — Kim Yushin is that bargain’s grandson. Ara and the southern shore fold in the 550s; Great Gaya falls in 562 to Jinhung and Sadaham. The purple flag remains; the six places remain on the map; the seventh and tenth names haunt the footnotes.',
		events: [
			{ year: 42, label: 'Legend: six eggs; the confederacy’s founding song.' },
			{ year: 48, label: 'Legend: Queen Hu arrives at Golden Gaya / Garak.' },
			{ year: 300, label: 'From Byunhan into early Gaya — Golden Gaya as coastal centre.' },
			{ year: 400, label: 'Goguryeo’s southern war; the early centre wanes.' },
			{ year: 500, label: 'Late Gaya: Great Gaya / Gara gathers the inland league.' },
			{ year: 532, label: 'Golden Gaya surrenders to Silla.' },
			{ year: 559, label: 'Water Gaya / Anra and the southern courts fold under Silla.' },
			{ year: 562, label: 'Great Gaya falls; the confederacy ends.' }
		],
		character: {
			traits: ['exotic', 'mystical', 'egalitarian', 'free-spirited'],
			temper: 'Strange, open and unhurried. The kingdom that never made itself a throne.',
			strengths:
				'Iron, ships and welcome. No crown stands over the courts, so no one is made to kneel; shamans, smiths and sea-merchants sit at one table, and the six-egg song is sung by all of them. The mounds hold gold, horse-armour and foreign glass.',
			weaknesses:
				'A league cannot raise one army. Six courts, six answers; Silla needs only to take them one at a time. The gentleness that lets everyone speak is what no one can order into a wall.',
			said: 'Dreamy, a little holy, and not quite serious. A Gaya man will give you his iron, sing you the six eggs, and not understand why you want a king.'
		},
		sobriquets: ['the Iron Confederacy', 'Six Eggs', 'Kara', 'Imna'],
		aliases: [
			'Gaya',
			'가야',
			'加耶',
			'伽倻',
			'Kaya',
			'the Gaya confederacy',
			'Gaya confederacy',
			'the Iron Confederacy'
		],
		stills: ['/img_gaya_01.png', '/egg_gaya.png', '/pl_gaya_palace.png', '/ref_crown_gaya.png', '/ref_hanbok_baekje_gaya.png']
	},
	{
		id: 'nation-yamato',
		name: 'the East',
		korean: '동국',
		hanja: '大和',
		entity: 'nation',
		kingdom: 'yamato',
		groups: ['wa'],
		title: 'The eastern court across the strait',
		tagline: 'Rising sun, cherry weather, and sea lanes that learn from the west.',
		nature: 'An island court that watches Samhan the way Samhan watches the West — close enough to copy, far enough to choose. Hosts princes, sends swords, and measures loyalty in ships.',
		arc: 'the East / the East sits east of Baekje’s teaching and Silla’s ambition. Emperors and princes in this chronicle watch continental fires and decide how much of the blaze to invite home.',
		aliases: ['Yamato', 'Wa', 'the East', '야마토']
	},
	{
		id: 'nation-tamla',
		avatar: '/temp/poster_tamla.jpg',
		name: 'Tamla',
		korean: '탐라',
		hanja: '耽羅',
		entity: 'nation',
		kingdom: 'tamla',
		groups: ['samhan'],
		title: 'The orange island',
		tagline: 'Island of three princes, five grains, and the myths that name the Three Realms.',
		nature:
			'An island polity off the southern sea — oranges, divers, and shrine roads that remember Sulmun before they remember any continental king. Three divine princes rise from Samsunghyul; the living world and the dead are told here as courts, not metaphors — under Hannim’s heaven.',
		arc: 'Tamla sits outside the three kingdoms’ calendar until the war washes men onto its shore. Then the island tells first things last: Heaven–Earth King’s retirement under the Creator, Daebyul and Sobyul, Hallakgungi’s western flowers, Kangrim’s ledger — so a Baekje general stranded among 해녀 will stop waiting for the world to behave.',
		events: [
			{ label: 'Legend: three princes emerge from Samsunghyul and divide the island.' },
			{ label: 'Sulmun piles the sea into Halla; the apron-holes become hills.' },
			{ label: 'Jachungbi brings the five grains down from the Western Flower Field.' },
			{ label: 'Gyebek hears 삼계 named on the island after the mainland has already burned.' }
		],
		character: {
			traits: ['simple', 'quirky', 'religious', 'unique'],
			temper: 'Plain, odd and devout. An island that kept its own gods and its own manners.',
			strengths:
				'They want little and believe a great deal. Divers, farmers and shrine-keepers live by the old stories, and the stories hold: Sulmun piled the mountain, the three princes divided the land, the five grains came from the west. Nothing on Tamla is borrowed for show.',
			weaknesses:
				'Small, remote and easy to forget. The island answers to whoever has ships, and its pride in being different can pass for stubbornness. The mainland sends its exiles there and calls it mercy.',
			said: 'Odd, pious and set in their ways. A Tamla man will talk to the sea before he talks to you, and he will be right more often than you like.'
		},
		sobriquets: ['the orange island', 'Island of the Three Princes'],
		aliases: ['Tamla', '탐라', '耽羅', 'Tamna', 'the orange island', 'Jeju'],
		stills: ['/cover_tamla.png', '/img_tamla_island.png', '/img_tamla_oreum.png', '/ship_tamla.png']
	},
	{
		id: 'nation-later-baekje',
		name: 'Later Baekje',
		korean: '후백제',
		hanja: '後百濟',
		entity: 'nation',
		kingdom: 'laterbaekje',
		groups: ['samhan'],
		born: 900,
		died: 936,
		title: 'The old name, worn again',
		tagline: 'Kyun Hwon calls the southwest Baekje, and for thirty-six years the name answers.',
		ideology: 'A restored throne',
		ideologyNote: 'Wansan is the capital. The claim is the old Baekje crown.',
		nature:
			'Kyun Hwon takes the southwest and hangs the old name on it. Wansan is the capital. The banner is yellow, and the dragon in the ring is his.',
		arc: 'He founds it in 900. For a while the road north of the Nakdong is his. In 936 his own son meets Wang Gun at Illicheon, and the kingdom ends on that field.',
		events: [
			{ year: 900, label: 'Wansan — he calls the kingdom Baekje' },
			{ year: 927, label: 'The southwest is his, up to the old Silla road' },
			{ year: 936, label: 'Illicheon — the kingdom ends' }
		],
		sobriquets: ['Hubaekje', 'New Baekje'],
		aliases: ['Hubaekje', 'New Baekje', '후백제', '後百濟']
	},
	{
		id: 'nation-taebong',
		name: 'Taebong',
		korean: '태봉',
		hanja: '泰封',
		entity: 'nation',
		kingdom: 'taebong',
		groups: ['samhan'],
		born: 901,
		died: 918,
		title: 'Three names, one wheel',
		tagline:
			'Later Goguryeo, then Majin, then Taebong. Kung Ye’s kingdom under whatever he is calling it this year.',
		ideology: 'A restored north',
		ideologyNote:
			'Songak first, then Cheorwon. The banner changes with the name: swords, then a lotus, then the wheel.',
		nature:
			'Kung Ye’s kingdom. It begins as Later Goguryeo under a red banner of bundled swords, becomes Majin under a lotus, and ends as Taebong under an orange wheel. Songak first, then Cheorwon.',
		arc: 'It runs from 901 until the night in 918 when his own generals take the crown. The kingdom they proclaim the next morning has its own page.',
		events: [
			{ year: 901, label: 'Later Goguryeo — the red banner, Songak' },
			{ year: 904, label: 'The name becomes Majin — the lotus' },
			{ year: 905, label: 'Maitreya — the capital moves to Cheorwon' },
			{ year: 911, label: 'The name becomes Taebong — the wheel' },
			{ year: 918, label: 'The generals end it' }
		],
		stills: ['/flag_goguryeo_later.png', '/flag_majin.png'],
		sobriquets: ['Later Goguryeo', 'Majin'],
		aliases: [
			'Later Goguryeo',
			'Hugoguryeo',
			'Majin',
			'후고구려',
			'後高句麗',
			'마진',
			'摩震',
			'태봉',
			'泰封'
		]
	},
	{
		id: 'nation-goryeo',
		name: 'Goryeo',
		korean: '고려',
		hanja: '高麗',
		entity: 'nation',
		kingdom: 'goryeo',
		groups: ['samhan'],
		born: 918,
		died: 1392,
		title: 'Wang Gun’s kingdom',
		tagline: 'The crown that finishes the three charges. Songak is the capital, and the rest of the house comes to it.',
		ideology: 'One crown, finished',
		ideologyNote:
			'Gaegyeong at Songak. The border moves north onto lost ground. Tamla and the Balhae people come inside. No foreign army does the joining.',
		nature:
			'Wang Gun takes the camp in 918 and gives the crown this name. The capital moves to Songak the next year. The banner is pale gold, with a painted roundel.',
		arc: 'Wang Geon does the rest of the unification himself. No Tang fleet. No Wa ships. Gyeongsun walks in with the seals in 935, and Kyun Hwon comes over the same year of his own will. Singeom yields in 936. Tamla follows in 938, a country this time, not a courtesy. The Balhae people are already in the house, and the border has moved north onto ground the first crown lost. He dies in 943. The name outlasts him.',
		events: [
			{ year: 918, label: 'Wang Gun is crowned — the name is Goryeo' },
			{ year: 919, label: 'The capital moves to Songak' },
			{ year: 926, label: 'The Balhae people come in. The border moves north.' },
			{ year: 935, label: 'Gyeongsun brings the seals. Kyun Hwon comes over.' },
			{ year: 936, label: 'Singeom yields. No foreign army on the field.' },
			{ year: 938, label: 'Tamla comes into Goryeo' },
			{ year: 943, label: 'Wang Gun dies' },
			{ year: 1392, label: 'The crown changes hands' }
		],
		sobriquets: ['Koryo'],
		aliases: ['Koryo', '고려', '高麗']
	}
];

/**
 * Character accent symbolism (characters only — foreign the West/the East keep kingdom
 * neutrals; Goguryeo stays in the red family). Applied onto Person.color via
 * `withProfileMeta`. Dual tones use colorSecondary (Heaven–Earth King).
 *
 * | id | meaning |
 * | hwanin | white — Creator / Heaven above the Three Realms |
 * | heavenearthking | red + blue (primary red, secondary blue) |
 * | daebyeol | blue — Daebyul / 저승 order |
 * | sobyeol | red — Sobyul / living heat |
 * | sara | light green — Hallakgungi / flower field |
 * | chunchu | magenta — Magenta Devil sleeve |
 * | yushin | darker hwarang blue — Confucian marshal (rites, not beads) |
 * | bidam | near-black blue — Buddhist-nativist foil (sutra gold on navy) |
 * | muryuk | Gaya purple |
 * | seohyeon | bright Silla-aspiring blue |
 * | munmu | royal red — king for all |
 * | pumsuk | light hwarang blue (younger vs Yushin) |
 * | gotaso | light pink |
 * | munhee | pink (mother vs Gotaso) |
 * | gumilwife | desaturated mint (opposite Gotaso) |
 */
/** Iconic wiki/profile posters (`poster_*` stills + Yushin’s blade poster). */
const POSTERS_BY_ID: Record<string, string> = {
	yushin: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/yushin_sword_vertical.png?v=1794204532445',
	gesomun: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_gesomun.jpg?v=1794202203423',
	gyebek: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_gyebek.jpg?v=1794202707918',
	taizong: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_taizong.jpg?v=1794202326046',
	haemosu: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/jumong-poster_haemosu.jpg?v=1794202349248',
	ibiga: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_ibiga.jpg?v=1794202505507',
	pungbaek: '/temp/worm-pungudosa.jpg',
	beongae: '/temp/worm-beongae.jpg',
	byeorak: '/temp/worm-byeorak.jpg',
	hwadeok: '/temp/worm-fb-hwadeok-round.jpg',
	bari: '/temp/worm-bari.jpg',
	chongmyeong: '/temp/worm-chongmyeong.jpg',
	mujangsung: '/temp/worm-mujangsung.jpg',
	sumyeongjangja: '/temp/worm-fb-sumyung.jpg',
	divinewarriors: '/grp_threewarriors-cloud.jpg',
	chunchu: '/temp/poster_chunchu.jpg',
	jinduk: '/temp/poster_jinduk.jpg',
	'tamla': '/temp/poster_tamla.jpg',
	'nation-tamla': '/temp/poster_tamla.jpg',
	imperialarmada: '/temp/poster_imperial_armada.jpg',
	imperialarmy: '/temp/poster_imperial_army.jpg',
	daebyeol: '/temp/worm-daebyul.jpg',
	sobyeol: '/temp/worm-sobyeol.jpg',
	kangrim: '/temp/worm-kangrim.jpg',
	haewonmek: '/temp/worm-haewonmek.jpg',
	hwanin: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_hwanin.jpg?v=1794202870724',
	hwanung: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_hwanung.jpg?v=1794202870562',
	dangun: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_dangun.jpg?v=1794202870545',
	heavenearthking: '/temp/worm-fb-hek-front.jpg',
	sara: '/temp/worm-hallak.jpg',
	sulmun: '/temp/worm-sulmun.jpg',
	yongnyeo: '/temp/worm-gusamsin.jpg',
	sunduk: '/temp/poster_sunduk.jpg',
	samsin: '/temp/worm-samsin.jpg',
	chunmyung: '/temp/poster_chunmyung.jpg',
	munhee: '/temp/poster_munhee.jpg',
	onjo: '/temp/poster_onjo.jpg',
	golhwa: '/temp/poster_golhwa.jpg',
	narim: '/temp/poster_narim.jpg',
	seohyeon: '/temp/poster_seohyun.jpg',
	hyukgose: '/temp/poster_hyukgose.jpg',
	alchun: '/temp/poster_alchun.jpg',
	jinpyung: '/temp/poster_jinpyung.jpg',
	hyulle: '/temp/poster_hyulle.jpg',
	yumla: '/temp/worm-yumla.jpg',
	kingmu: '/temp/poster_kingmu.jpg',
	pung: '/temp/poster_pung.jpg',
	sosuno: '/temp/poster_sosuno.jpg',
	alyoung: '/temp/poster_alyoung.jpg',
	muryuk: '/temp/poster_muryuk.jpg',
	gotaso: '/temp/poster_gotaso.jpg',
	jacheongbi: '/temp/poster_jacheongbi.jpg',
	wongang: '/temp/poster_wongang.jpg',
	mishil: '/temp/poster_mishil.jpg',
	gwanggaeto: '/temp/poster_gwanggaeto.jpg',
	habek: '/temp/poster_habek.jpg',
	geumwa: '/temp/poster_geumwa.jpg',
	pumsuk: '/temp/poster_pumsuk.jpg',
	boksin: '/temp/poster_boksin.jpg',
	dochim: '/temp/poster_dochim.jpg',
	jinheung: '/temp/poster_jinheung.jpg',
	biryu: '/temp/poster_biryu.jpg',
	yuri: '/temp/poster_yuri.jpg',
	daemusin: '/temp/poster_daemusin.jpg',
	jangsu: '/temp/poster_jangsu.jpg',
	suro: '/temp/poster_suro.jpg',
	heohwangok: '/temp/poster_heo.jpg',
	yuhwa: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/jumong-poster_yuhwa.jpg?v=1794202349176',
	ungnyeo: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_ungnyeo.jpg?v=1794202871040',
	bidam: '/temp/poster_bidam.jpg',
	munmu: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_munmu.jpg?v=1794202811860',
	xuerengui: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_xuerengui.jpg?v=1794202335865',
	takutsu: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_takutsu.jpg?v=1794202836079',
	euija: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_euija.jpg?v=1794202265710',
	yangmanchun: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_yangmanchun.jpg?v=1794202338139',
	namseng: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_namseng.jpg?v=1794204424814',
	namgun: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_namgun.jpg?v=1794202851114',
	bojang: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/poster_bojang.jpg?v=1794202203279',
	jumong: '/temp/poster_jumong.jpg',
	daeso: '/temp/poster_daeso.jpg',
	lifegods: '/temp/intro_grp_lifegods.jpg',
	realmgods: '/temp/intro_grp_realmgods.jpg',
	'clan-buyeo': '/temp/intro_cln_buyeo.jpg',
	'clan-gyeongju-kim': '/temp/intro_grp_sillaroyal.jpg',
	grimreapers: '/temp/intro_grp_grimreapers.jpg',
	caverngoddesses: '/temp/intro_grp_caverngoddesses.jpg',
	gayakims: '/temp/intro_grp_gayakims.jpg',
	sacredbones: '/temp/intro_grp_sacredbones.jpg',
	threefounders: '/temp/intro_grp_threefounders.jpg',
	jinsung: '/cover_kim_man.png',
	yanggil: '/cover_yang_gil.png',
	kyunhwon: '/cover_kyun_hwon.png',
	gungye: '/cover_gung_ye.png',
	hongyu: '/cover_hong_yu.png',
	daegwanghyun: '/cover_dae_gwang_hyun.png',
	sinsunggyeom: '/cover_shin_sung_gyum.png',
	yugeumpil: '/cover_yu_gum_pil.png',
	singeom: '/cover_kyun_sin_gum.png',
	wanggun: '/cover_wang_gun.png'
};

/** Extra gallery variants — Marvel 3:4 assemble, then 2:1 stills. Never replace the tenebristic board. */
const STILLS_BY_ID: Record<string, string[]> = {
	lifegods: ['/temp/poster_grp_lifegods.jpg', '/temp/still_grp_lifegods.jpg'],
	realmgods: ['/temp/poster_grp_realmgods.jpg', '/temp/still_grp_realmgods.jpg'],
	'clan-buyeo': ['/temp/poster_cln_buyeo.jpg', '/temp/still_cln_buyeo.jpg'],
	'clan-gyeongju-kim': ['/temp/poster_grp_sillaroyal.jpg', '/temp/still_grp_sillaroyal.jpg'],
	seunggwan: ['/org_seunggwan_lamp.jpg'],
	grimreapers: ['/temp/poster_grp_grimreapers.jpg', '/temp/still_grp_grimreapers.jpg'],
	caverngoddesses: ['/temp/poster_grp_caverngoddesses.jpg', '/temp/still_grp_caverngoddesses.jpg'],
	gayakims: ['/temp/poster_grp_gayakims.jpg', '/temp/still_grp_gayakims.jpg'],
	sacredbones: ['/temp/poster_grp_sacredbones.jpg', '/temp/still_grp_sacredbones.jpg'],
	threefounders: ['/temp/poster_grp_threefounders.jpg', '/temp/still_grp_threefounders.jpg'],
	/** Worm’s-eye black-void intro stills (Tamla / Three Realms) — landscape 2:1 + vertical 3:4 full-body. */
	heavenearthking: [
		'/temp/worm-hek.jpg',
		'/temp/worm-hek-front.jpg',
		'/temp/worm-hek-bow.jpg',
		'/temp/worm-hek-b.jpg',
		'/temp/worm-fb-hek-draw.jpg',
		'/temp/worm-fb-hek-side.jpg',
		'/temp/worm-fb-hek-front.jpg'
	],
	daebyeol: [
		'/temp/worm-daebyul-bow.jpg',
		'/temp/worm-daebyul-b.jpg',
		'/temp/worm-daebyul-young.jpg',
		'/temp/worm-daebyul-young-bow.jpg',
		'/temp/worm-fb-daebyul-draw.jpg',
		'/temp/worm-fb-daebyul-young.jpg',
		'/temp/worm-fb-daebyul-gate.jpg'
	],
	sobyeol: [
		'/temp/worm-sobyeol-bow.jpg',
		'/temp/worm-sobyeol-b.jpg',
		'/temp/worm-sobyeol-young.jpg',
		'/temp/worm-sobyeol-young-bow.jpg',
		'/temp/worm-fb-sobyeol-draw.jpg',
		'/temp/worm-fb-sobyeol-young.jpg'
	],
	samsin: ['/temp/worm-samsin-b.jpg', '/temp/worm-fb-samsin.jpg'],
	yongnyeo: ['/temp/worm-gusamsin-b.jpg'],
	sara: [
		'/temp/worm-hallak-plant.jpg',
		'/temp/worm-fb-hallak.jpg',
		'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stills/hlk-smile.jpg?v=1794202729162'
	],
	yumla: [
		'/temp/worm-yumla.jpg',
		'/temp/worm-yumla-shy.jpg',
		'/temp/worm-yumla-bench.jpg',
		'/temp/worm-yumla-aerial.jpg',
		'/temp/worm-yumla-profile.jpg',
		'/temp/worm-yumla-stand.jpg',
		'/temp/worm-fb-yumla.jpg',
		'/temp/worm-fb-yumla-worm.jpg',
		'/temp/worm-fb-yumla-dutch.jpg'
	],
	kangrim: [
		'/temp/worm-kangrim.jpg',
		'/temp/worm-kangrim-fetch.jpg',
		'/temp/worm-fb-kangrim.jpg',
		'/temp/worm-fb-kangrim-reaper.jpg',
		'/temp/worm-kangrim-mortal.jpg',
		'/temp/worm-fb-kangrim-mortal.jpg'
	],
	haewonmek: [
		'/temp/haemosu-neck-strip.jpg',
		'/temp/haemosu-neck-light.jpg',
		'/temp/worm-haewonmek.jpg',
		'/temp/worm-haewonmek-road.jpg',
		'/temp/worm-fb-haewonmek-reaper.jpg',
		'/temp/worm-haewonmek-sun.jpg',
		'/temp/worm-fb-haewonmek-sun.jpg'
	],
	sulmun: ['/temp/worm-sulmun.jpg', '/temp/worm-sulmun-earth.jpg'],
	pungbaek: [
		'/temp/worm-pungudosa.jpg',
		'/temp/worm-pungu-rain.jpg',
		'/temp/worm-pungu-aerial.jpg',
		'/temp/worm-pungu-profile.jpg',
		'/temp/worm-fb-pungu.jpg',
		'/temp/worm-fb-pungu-cast.jpg',
		'/temp/worm-fb-pungu-worm.jpg',
		'/temp/worm-fb-pungu-dutch.jpg'
	],
	beongae: [
		'/temp/worm-beongae.jpg',
		'/temp/worm-beongae-bolt.jpg',
		'/temp/worm-beongae-strike.jpg',
		'/temp/worm-beongae-aerial.jpg',
		'/temp/worm-beongae-profile.jpg',
		'/temp/worm-fb-beongae.jpg',
		'/temp/worm-fb-beongae-left.jpg',
		'/temp/worm-fb-beongae-worm.jpg',
		'/temp/worm-fb-beongae-ots.jpg'
	],
	byeorak: [
		'/temp/worm-byeorak.jpg',
		'/temp/worm-byeorak-late.jpg',
		'/temp/worm-byeorak-aerial.jpg',
		'/temp/worm-byeorak-profile.jpg',
		'/temp/worm-fb-byeorak.jpg',
		'/temp/worm-fb-byeorak-staff.jpg',
		'/temp/worm-fb-byeorak-worm.jpg',
		'/temp/worm-fb-byeorak-dutch.jpg'
	],
	hwadeok: [
		'/temp/worm-hwadeok.jpg',
		'/temp/worm-hwadeok-gate.jpg',
		'/temp/worm-hwadeok-aerial.jpg',
		'/temp/worm-hwadeok-profile.jpg',
		'/temp/worm-fb-hwadeok-round.jpg',
		'/temp/worm-fb-hwadeok-draw.jpg',
		'/temp/worm-fb-hwadeok-worm.jpg',
		'/temp/worm-fb-hwadeok-dutch.jpg',
		'/temp/worm-fb-hwadeok.jpg'
	],
	sumyeongjangja: ['/temp/worm-sumyung.jpg', '/temp/worm-fb-sumyung.jpg'],
	gyebek: [
		'/temp/worm-gyebek.jpg',
		'/temp/worm-gyebek-tamla.jpg',
		'/temp/worm-fb-gyebek-tamla.jpg',
		'/temp/worm-fb-gyebek-tamla-kneel.jpg',
		'/temp/worm-fb-gyebek-reverse.jpg',
		'/temp/emo-euija-gyebek-lock.jpg'
	],
	euija: [
		'/temp/emo-euija-gyogi-seam.jpg',
		'/temp/emo-euija-gyebek-lock.jpg'
	],
	gyogi: [
		'/temp/worm-gyogi-ecu.jpg',
		'/temp/worm-fb-gyogi.jpg',
		'/temp/emo-euija-gyogi-seam.jpg',
		'/temp/emo-gyogi-kimi-ear.jpg',
		'/temp/emo-gyogi-kimi-exile.jpg'
	],
	kimi: [
		'/temp/worm-kimi-ecu.jpg',
		'/temp/worm-fb-kimi.jpg',
		'/temp/emo-gyogi-kimi-ear.jpg',
		'/temp/emo-gyogi-kimi-exile.jpg'
	],
	ansung: [
		'/temp/worm-ansung-ecu.jpg',
		'/temp/worm-fb-ansung.jpg',
		'/temp/emo-ansung-saya.jpg',
		'/temp/emo-ansung-mojam-tent.jpg',
		'/temp/emo-ansung-crown.jpg'
	],
	mojam: [
		'/temp/worm-mojam-ecu.jpg',
		'/temp/worm-fb-mojam.jpg',
		'/temp/emo-ansung-mojam-tent.jpg',
		'/temp/emo-ansung-crown.jpg'
	],
	bari: ['/temp/worm-bari.jpg'],
	haemosu: [
		'/temp/haemosu-neck-strip.jpg',
		'/temp/haemosu-neck-light.jpg',
		'/temp/haemosu-crow-chariot.jpg',
		'/temp/haemosu-dragon-draw.jpg',
		'/temp/haemosu-amnok-cap.jpg',
		'/temp/worm-haemosu.jpg',
		'/temp/worm-fb-haemosu.jpg',
		'/temp/worm-haemosu-want.jpg',
		'/temp/worm-haemosu-aerial.jpg',
		'/temp/worm-haemosu-profile.jpg',
		'/temp/worm-haemosu-ots.jpg',
		'/temp/worm-fb-haemosu-worm.jpg',
		'/temp/worm-fb-haemosu-dutch.jpg'
	],
	ibiga: [
		'/temp/worm-ibiga-right-ecu-loved.jpg',
		'/temp/worm-ibiga-ecu-soft.jpg',
		'/temp/worm-fb-ibiga-ecu-soft.jpg',
		'/temp/worm-ibiga-ecu-jaw.jpg',
		'/temp/worm-fb-ibiga-ecu-jaw.jpg',
		'/temp/worm-ibiga-right-ecu.jpg',
		'/temp/worm-ibiga-right-drama.jpg',
		'/temp/worm-ibiga-right-drama2.jpg',
		'/temp/worm-ibiga-right-drama3.jpg',
		'/temp/worm-fb-ibiga-right-drama.jpg',
		'/temp/worm-ibiga.jpg',
		'/temp/worm-fb-ibiga.jpg',
		'/temp/worm-ibiga-aerial.jpg',
		'/temp/worm-ibiga-right.jpg',
		'/temp/worm-fb-ibiga-right.jpg',
		'/temp/worm-ibiga-right2.jpg',
		'/temp/worm-ibiga-right-dutch.jpg',
		'/temp/worm-fb-ibiga-right2.jpg',
		'/temp/worm-ibiga-right-lik.jpg',
		'/temp/worm-ibiga-right-lik2.jpg',
		'/temp/worm-fb-ibiga-right-lik.jpg'
	],
	muryuk: [
		'/temp/worm-muryuk-ecu-soft.jpg',
		'/temp/worm-fb-muryuk-ecu-soft.jpg',
		'/temp/worm-muryuk-ecu-jaw.jpg',
		'/temp/worm-fb-muryuk-ecu-jaw.jpg',
		'/temp/worm-muryuk-ecu-emo.jpg',
		'/temp/worm-fb-muryuk-ecu-emo.jpg',
		'/temp/worm-muryuk-lik.jpg',
		'/temp/worm-muryuk-helmoff-lik.jpg',
		'/temp/worm-fb-muryuk-lik.jpg',
		'/temp/worm-muryuk-ayang-lik.jpg',
		'/temp/worm-muryuk-helm-on.jpg',
		'/temp/worm-fb-muryuk-helm.jpg',
		'/temp/worm-muryuk-aerial.jpg',
		'/temp/worm-muryuk-ayang-embrace.jpg',
		'/temp/worm-muryuk-ayang-helm.jpg',
		'/temp/worm-fb-muryuk-ayang.jpg',
		'/temp/worm-muryuk-ayang-close2.jpg',
		'/temp/worm-muryuk-ayang-ots.jpg',
		'/temp/worm-muryuk-dutch.jpg',
		'/temp/worm-muryuk-helm-off2.jpg',
		'/temp/worm-fb-muryuk2.jpg'
	],
	ayang: [
		'/temp/worm-ayang-ecu-soft.jpg',
		'/temp/worm-fb-ayang-ecu-soft.jpg',
		'/temp/worm-ayang-ecu-jaw.jpg',
		'/temp/worm-fb-ayang-ecu-jaw.jpg',
		'/temp/worm-ayang-ecu-emo.jpg',
		'/temp/worm-fb-ayang-ecu-emo.jpg',
		'/temp/worm-muryuk-ayang-lik.jpg',
		'/temp/worm-muryuk-ayang-embrace.jpg',
		'/temp/worm-muryuk-ayang-helm.jpg',
		'/temp/worm-fb-muryuk-ayang.jpg',
		'/temp/worm-muryuk-ayang-close2.jpg',
		'/temp/worm-muryuk-ayang-ots.jpg'
	],
	seohyeon: [
		'/temp/worm-seohyeon-ecu-soft.jpg',
		'/temp/worm-fb-seohyeon-ecu-soft.jpg',
		'/temp/worm-seohyeon-ecu-jaw.jpg',
		'/temp/worm-fb-seohyeon-ecu-jaw.jpg',
		'/temp/worm-seohyeon-ecu-emo.jpg',
		'/temp/worm-fb-seohyeon-ecu-emo.jpg',
		'/temp/worm-seohyeon-lik.jpg',
		'/temp/worm-seohyeon-lik2.jpg',
		'/temp/worm-fb-seohyeon-lik.jpg',
		'/temp/worm-fb-seohyeon.jpg',
		'/temp/worm-seohyeon-manmyung-kiss.jpg',
		'/temp/worm-fb-seohyeon-manmyung-kiss.jpg',
		'/temp/worm-seohyeon-aerial.jpg',
		'/temp/worm-seohyeon-manmyung-kiss2.jpg',
		'/temp/worm-fb-seohyeon-manmyung.jpg',
		'/temp/worm-seohyeon-solo.jpg',
		'/temp/worm-seohyeon-dutch.jpg',
		'/temp/worm-fb-seohyeon2.jpg'
	],
	manmyung: [
		'/temp/worm-manmyung-ecu-soft.jpg',
		'/temp/worm-fb-manmyung-ecu-soft.jpg',
		'/temp/worm-manmyung-ecu-jaw.jpg',
		'/temp/worm-fb-manmyung-ecu-jaw.jpg',
		'/temp/worm-seohyeon-manmyung-kiss.jpg',
		'/temp/worm-fb-seohyeon-manmyung-kiss.jpg',
		'/temp/worm-seohyeon-manmyung-kiss2.jpg',
		'/temp/worm-fb-seohyeon-manmyung.jpg'
	],
	suro: [
		'/temp/worm-suro-ecu-soft.jpg',
		'/temp/worm-fb-suro-ecu-soft.jpg',
		'/temp/worm-suro-ecu-jaw.jpg',
		'/temp/worm-fb-suro-ecu-jaw.jpg',
		'/temp/worm-suro-ecu-emo.jpg',
		'/temp/worm-fb-suro-ecu-emo.jpg',
		'/temp/worm-suro-lik.jpg',
		'/temp/worm-fb-suro-lik.jpg',
		'/temp/worm-suro-heo-lik.jpg',
		'/temp/worm-suro-heo-lik2.jpg',
		'/temp/worm-fb-suro.jpg',
		'/temp/worm-suro-heo-heat.jpg',
		'/temp/worm-suro-heo-kiss.jpg',
		'/temp/worm-suro-heo-ots.jpg',
		'/temp/worm-fb-suro-heo.jpg',
		'/temp/worm-suro-heo-heat2.jpg',
		'/temp/worm-suro-heo-embrace.jpg',
		'/temp/worm-fb-suro-heo2.jpg',
		'/temp/worm-suro-solo.jpg',
		'/temp/worm-suro-profile.jpg',
		'/temp/worm-fb-suro2.jpg'
	],
	heohwangok: [
		'/temp/worm-heo-ecu-soft.jpg',
		'/temp/worm-fb-heo-ecu-soft.jpg',
		'/temp/worm-heo-ecu-jaw.jpg',
		'/temp/worm-fb-heo-ecu-jaw.jpg',
		'/temp/worm-heo-ecu-emo.jpg',
		'/temp/worm-fb-heo-ecu-emo.jpg',
		'/temp/worm-suro-heo-lik.jpg',
		'/temp/worm-suro-heo-lik2.jpg',
		'/temp/worm-fb-heo.jpg',
		'/temp/worm-suro-heo-heat.jpg',
		'/temp/worm-suro-heo-kiss.jpg',
		'/temp/worm-suro-heo-ots.jpg',
		'/temp/worm-fb-suro-heo.jpg',
		'/temp/worm-suro-heo-heat2.jpg',
		'/temp/worm-suro-heo-embrace.jpg',
		'/temp/worm-fb-suro-heo2.jpg'
	],
	chunchu: [
		'/temp/worm-chunchu-ecu-soft.jpg',
		'/temp/worm-fb-chunchu-ecu-soft.jpg',
		'/temp/worm-chunchu-ecu-jaw.jpg',
		'/temp/worm-fb-chunchu-ecu-jaw.jpg',
		'/temp/worm-chunchu-ecu-emo.jpg',
		'/temp/worm-fb-chunchu-ecu-emo.jpg',
		'/temp/worm-chunchu-munhee-close.jpg',
		'/temp/worm-fb-chunchu-munhee.jpg',
		'/temp/emo-chunchu-lock.jpg'
	],
	gesomun: ['/temp/emo-gesomun-lock.jpg'],
	munhee: [
		'/temp/worm-munhee-ecu-soft.jpg',
		'/temp/worm-fb-munhee-ecu-soft.jpg',
		'/temp/worm-munhee-ecu-jaw.jpg',
		'/temp/worm-fb-munhee-ecu-jaw.jpg',
		'/temp/worm-munhee-ecu-emo.jpg',
		'/temp/worm-fb-munhee-ecu-emo.jpg',
		'/temp/worm-chunchu-munhee-close.jpg',
		'/temp/worm-fb-chunchu-munhee.jpg'
	],
	bihyung: ['/temp/worm-fb-bihyung.jpg', '/temp/worm-bihyung-listen.jpg'],
	yongsu: [
		'/temp/worm-fb-yongsu.jpg',
		'/temp/worm-yongsu-ghosts.jpg',
		'/temp/worm-fb-bihyung.jpg',
		'/temp/worm-bihyung-listen.jpg'
	],
	sukhuljong: [
		'/temp/worm-suulbu-stern.jpg',
		'/temp/worm-fb-suulbu-stern.jpg',
		'/temp/worm-fb-suulbu.jpg'
	],
	gildal: [
		'/temp/worm-gildal-cry.jpg',
		'/temp/worm-fb-gildal-cry.jpg',
		'/temp/worm-fb-gildal.jpg',
		'/temp/worm-gildal-aerial.jpg'
	],
	gwija_elder: ['/temp/worm-fb-gwija-elder.jpg'],
	gwija_mother: ['/temp/worm-fb-gwija-mother.jpg'],
	gwija_redmask: ['/temp/worm-fb-gwija-redmask.jpg'],
	jinpyung: ['/temp/worm-jinpyung-father.jpg', '/temp/worm-fb-jinpyung.jpg'],
	jinji: ['/temp/worm-jinji-toast.jpg', '/temp/worm-fb-jinji.jpg'],
	chongmyeong: ['/temp/worm-chongmyeong.jpg'],
	mujangsung: ['/temp/worm-mujangsung.jpg']
};

const CHARACTER_COLORS: Record<string, { color: string; colorSecondary?: string }> = {
	hwanin: { color: '#F4F1E8' },
	heavenearthking: { color: '#C30000', colorSecondary: '#3E79E4' },
	rabbitking: { color: '#e07a2a', colorSecondary: '#3a6ea5' },
	dragonking: { color: '#1a6a8a', colorSecondary: '#e08a2e' },
	daebyeol: { color: '#3B6FBF' },
	sobyeol: { color: '#C94040' },
	chongmyeong: { color: '#c9b18f' },
	sumyeongjangja: { color: '#8a7a3a' },
	beongae: { color: '#3E79E4' },
	byeorak: { color: '#c4a04a' },
	hwadeok: { color: '#C30000' },
	sara: { color: '#8FBF8A' },
	wongang: { color: '#e85a32' },
	chunnyun: { color: '#2a2a32' },
	beknyun: { color: '#d9b13a' },
	swinyun: { color: '#e07a3a' },
	sipnyun: { color: '#c41e3a' },
	bloodhounds: { color: '#3b1a4a' },
	heaven: { color: '#d4b86a' },
	living_world: { color: '#C94040' },
	western_flower_field: { color: '#8FBF8A' },
	chunchu: { color: '#D8258C' },
	yushin: { color: '#2A5FB8' },
	bidam: { color: '#141C2E' },
	sukwon: { color: '#3d4654' },
	mishil: { color: '#9a4a6e' },
	muryuk: { color: '#8B5CF6' },
	ayang: { color: '#2A5FB8' },
	seohyeon: { color: '#3E8EF0' },
	munmu: { color: '#C41E3A' },
	gyebek: { color: '#d9b13a' },
	euija: { color: '#e08a2e' },
	gyogi: { color: '#c41e3a' },
	kimi: { color: '#d4d0c8' },
	ansung: { color: '#8B2E2E' },
	mojam: { color: '#C30000' },
	gesomun: { color: '#d0362f' },
	wonhyo: { color: '#c9a14a' },
	seolchong: { color: '#8a7a3a' },
	ilsim: { color: '#F4F1E8' },
	pumsuk: { color: '#7EB8F0' },
	gotaso: { color: '#F0A3C0' },
	munhee: { color: '#E07FA8' },
	inmun: { color: '#6fb0d8' },
	munwang: { color: '#C9A14A' },
	nocha: { color: '#4E8B62' },
	intae: { color: '#C45A32' },
	jigyeong: { color: '#3D7A8C' },
	gaewon: { color: '#7A4E9C' },
	gaejimun: { color: '#9A7B4F' },
	geodeuk: { color: '#2E8B7A' },
	madeuk: { color: '#D4783C' },
	yoseok: { color: '#E6C04A' },
	kimjiso: { color: '#6A3D6E' },
	gumilwife: { color: '#8AAFA0' },
	jinheung: { color: '#2f6fd4' },
	sukhuljong: { color: '#7a3b2e' },
	sobi: { color: '#d9b13a' },
	kangrim: { color: '#4a4a58' },
	haewonmek: { color: '#6b5b6e' },
	yumla: { color: '#7c3aed' },
	begun: { color: '#9aa3b0' },
	jehu: { color: '#c4a574' },
	cheon: { color: '#6a8aaa' }
};

/** Organization membership for major characters (merged onto Person.orgs). */
const ORGS_BY_ID: Record<string, string[]> = {
	// Silla — Hwarang / Council / Secretariat / Founding / Royal house
	chunchu: ['hwarang', 'royalsecretariat', 'bonerank'],
	wonhyo: ['seunggwan'],
	uisang: ['seunggwan'],
	yungcheon: ['seunggwan'],
	yushin: ['hwarang'],
	bidam: ['hwarang', 'harmonycouncil'],
	sukwon: ['bonerank'],
	mishil: ['bonerank'],
	munmu: ['hwarang', 'bonerank'],
	inmun: ['bonerank'],
	munwang: ['bonerank', 'royalsecretariat'],
	nocha: ['bonerank'],
	intae: ['bonerank'],
	jigyeong: ['bonerank', 'royalsecretariat'],
	gaewon: ['bonerank', 'harmonycouncil'],
	gaejimun: ['bonerank'],
	geodeuk: ['bonerank'],
	madeuk: ['bonerank'],
	yoseok: ['bonerank'],
	kimjiso: ['bonerank'],
	pumsuk: ['hwarang', 'bonerank'],
	jukji: ['hwarang', 'royalsecretariat'],
	alchun: ['hwarang', 'harmonycouncil'],
	supum: ['harmonycouncil'],
	murim: ['harmonycouncil'],
	imjong: ['harmonycouncil'],
	suljong: ['harmonycouncil'],
	yumjang: ['harmonycouncil'],
	pumil: ['harmonycouncil'],
	yumjong: ['harmonycouncil'],
	euljae: ['harmonycouncil'],
	sunduk: ['bonerank'],
	jinduk: ['bonerank'],
	munhee: ['bonerank'],
	gotaso: ['bonerank'],
	seohyeon: ['bonerank'],
	sukhuljong: ['harmonycouncil'],
	yongsu: ['bonerank', 'ghostchildren'],
	gildal: ['ghostchildren'],
	gwija_elder: ['ghostchildren'],
	gwija_mother: ['ghostchildren'],
	gwija_redmask: ['ghostchildren'],
	duduri: ['ghostchildren'],
	gwanchang: ['hwarang'],
	bangul: ['hwarang'],
	wonsul: ['hwarang'],
	gwisan: ['hwarang'],
	chuhang: ['hwarang'],
	sadaham: ['hwarang'],
	mugwan: ['hwarang'],
	begun: ['hwarang'],
	cheon: ['hwarang'],
	// Baekje — assembly / eight-clan league / restoration
	euija: ['ministersassembly', 'eightclans'],
	gyogi: ['eightclans'],
	kimi: ['ministersassembly', 'eightclans'],
	ansung: ['goryeolegion'],
	mojam: ['goryeolegion'],
	goyunmu: ['goryeolegion'],
	eldersatek: ['eightclans', 'ministersassembly'],
	elderyunbi: ['eightclans', 'ministersassembly'],
	ministersatek: ['eightclans', 'ministersassembly'],
	queensatek: ['eightclans'],
	yung: ['eightclans'],
	tae: ['eightclans'],
	hyo: ['eightclans'],
	yun: ['eightclans'],
	pung: ['eightclans', 'restorationarmy'],
	boksin: ['restorationarmy'],
	dochim: ['restorationarmy'],
	sangji: ['restorationarmy'],
	sateksangya: ['restorationarmy'],
	ladysatek: ['eightclans', 'ministersassembly'],
	ministeryunbi: ['eightclans', 'ministersassembly'],
	// Goguryeo — High Summit (Yeon is a clan, not an org)
	gesomun: ['highsummit'],
	yeontaejo: ['highsummit'],
	yeonjayu: ['highsummit'],
	namseng: ['highsummit'],
	namgun: ['highsummit'],
	namsan: ['highsummit'],
	yeongnyu: ['highsummit'],
	bojang: ['highsummit'],
	yangmanchun: ['highsummit'],
	dosuryu: ['highsummit'],
	northcmd: ['highsummit'],
	southcmd: ['highsummit'],
	westcmd: ['highsummit'],
	// Jolbon — five animal tribes (predecessor of the five commanderies)
	yeontabal: ['fivetribes'],
	cowchief: ['fivetribes'],
	pigchief: ['fivetribes'],
	dogchief: ['fivetribes'],
	horsechief: ['fivetribes'],
	jumong: ['fivetribes'],
	// the Western court + eastern expedition (dragon/beast rosters moved to GROUPS_BY_ID)
	taizong: ['tangcourt', 'imperialarmy', 'imperialarmada'],
	gaozong: ['tangcourt', 'tangexpedition', 'imperialarmy', 'imperialarmada'],
	wuzetian: ['tangcourt'],
	xuerengui: ['tangcourt', 'tangexpedition', 'imperialarmy'],
	weizheng: ['tangcourt'],
	ashinasheer: ['tangcourt'],
	qibiheli: ['tangcourt'],
	zhangsunwuji: ['tangcourt'],
	xuejitou: ['tangcourt'],
	sudingfang: ['tangcourt', 'tangexpedition', 'imperialarmada', 'imperialarmy'],
	lishiji: ['tangcourt', 'tangexpedition', 'imperialarmy'],
	liurengui: ['tangcourt', 'tangexpedition', 'imperialarmada'],
	pangxiaotai: ['tangexpedition', 'imperialarmy'],
	// Three Realms cosmology (replaces Heaven’s Court org)
	hwanin: ['four_divisions'],
	hwanung: ['four_divisions'],
	sobyeol: ['four_divisions'],
	daebyeol: ['four_divisions'],
	sara: ['four_divisions'],
	ibiga: ['four_divisions'],
	haemosu: ['four_divisions'],
	yuhwa: ['four_divisions'],
	hwahye: ['four_divisions'],
	wihye: ['four_divisions'],
	samsin: ['four_divisions'],
	yumla: ['four_divisions'],
	kangrim: ['four_divisions'],
	haewonmek: ['four_divisions'],
	/* Heaven–Earth King retired from mortal charge; not seated under Hannim’s court. */
};

/** Group membership (named ensembles) — merged onto Person.groups. */
const GROUPS_BY_ID: Record<string, string[]> = {
	// Silla
	narim: ['caverngoddesses'],
	golhwa: ['caverngoddesses'],
	hyulle: ['caverngoddesses'],
	jesang: ['threeloyalists'],
	ongunhae: ['threeloyalists'],
	gildal: ['threeloyalists'],
	yushin: [
		'eternalhwarang',
		'gayakims',
		'highcouncillors',
		'marshals',
		'newrealmgods',
		'threeunifiers',
		'sixworthies',
		'confucianvoices'
	],
	chunchu: ['newrealmgods', 'threeunifiers', 'sixworthies'],
	gotaso: ['newrealmgods'],
	munmu: ['threeunifiers', 'sixworthies', 'buddhistvoices'],
	kingmu: ['threegreatgods'],
	euija: ['threegreatgods', 'sixworthies'],
	gyebek: ['threegreatgods', 'sixworthies'],
	daemusin: ['greatheroes'],
	gwanggaeto: ['greatheroes'],
	jangsu: ['greatheroes'],
	munduk: ['greatheroes'],
	yangmanchun: ['greatheroes'],
	alchun: ['eternalhwarang', 'highcouncillors'],
	bidam: ['eternalhwarang', 'highcouncillors', 'buddhistvoices'],
	muryuk: ['gayakims', 'defectors'],
	guhae: ['gayakims', 'harmonycouncil', 'highcouncillors'],
	seohyeon: ['gayakims'],
	sunduk: ['sacredbones', 'womansovereigns'],
	jinduk: ['sacredbones', 'womansovereigns'],
	chunmyung: ['sacredbones'],
	// Divine rosters
	hwanin: ['pantheon', 'musokgods'],
	gap: ['musok'],
	gut: ['musok'],
	'gap-heaven-earth': ['gaps'],
	'gap-over-under': ['gaps'],
	'gap-birth-death': ['gaps'],
	'gap-human-spirit': ['gaps'],
	'gap-human-nature': ['gaps'],
	'sword-gesomun': ['crowblades'],
	hwanung: ['musokgods'],
	dangun: ['musokgods'],
	heavenearthking: ['pantheon'],
	sara: ['realmgods', 'pantheon', 'musokgods'],
	daebyeol: ['realmgods', 'pantheon', 'musokgods'],
	sobyeol: ['realmgods', 'pantheon', 'musokgods'],
	haemosu: ['lifegods', 'pantheon'],
	ibiga: ['lifegods', 'pantheon'],
	samsin: ['lifegods', 'pantheon'],
	kangrim: ['grimreapers'],
	haewonmek: ['grimreapers'],
	bari: ['musokvoices', 'deathgods'],
	gukmu: ['musokvoices'],
	buddha: ['buddhistgods'],
	amitabha: ['buddhistgods'],
	miruk: ['buddhistgods'],
	yuanshi: ['daoistgods'],
	lingbao: ['daoistgods'],
	daode: ['daoistgods'],
	jadeemperor: ['daoistgods'],
	godfather: ['christiangods'],
	holyspirit: ['christiangods'],
	jesus: ['christiangods'],
	beopheung: ['buddhistvoices'],
	jinheung: ['buddhistvoices'],
	wonhyo: ['buddhistvoices'],
	uisang: ['buddhistvoices'],
	// bidam / munmu / yushin / gesomun — merged below with existing rows
	choejeu: ['chundovoices'],
	jeonbongjun: ['chundovoices'],
	hamseokheon: ['christianvoices'],
	byeorak: ['divinewarriors'],
	beongae: ['divinewarriors'],
	hwadeok: ['divinewarriors'],
	pungbaek: ['divineministers'],
	usa: ['divineministers'],
	unsa: ['divineministers'],
	// Baekje — Euija’s five princes (birth order; wiki grid uses GROUP_ROSTERS)
	yung: ['fiveprinces', 'traitors'],
	tae: ['fiveprinces'],
	hyo: ['fiveprinces'],
	yun: ['fiveprinces'],
	pung: ['fiveprinces', 'brafounders'],
	// Later Baekje — Kyun Hwon’s five sons, eldest to youngest
	singeom: ['kyunprinces'],
	yanggeom: ['kyunprinces'],
	yonggeom: ['kyunprinces'],
	geumgang: ['kyunprinces'],
	neungye: ['kyunprinces'],
	boksin: ['brafounders'],
	dochim: ['brafounders'],
	sangji: ['brafounders', 'traitors'],
	sateksangya: ['brafounders', 'traitors'],
	// The Traitors — worked for the other side
	sam: ['traitors'],
	noin: ['traitors'],
	choi: ['traitors'],
	janghang: ['traitors'],
	gumil: ['traitors'],
	mochuk: ['traitors'],
	daeto: ['traitors'],
	kimpunghun: ['traitors'],
	imja: ['traitors'],
	chunbok: ['traitors'],
	yesikjin: ['traitors'],
	namseng: ['traitors'],
	jungto: ['traitors'],
	shinsung: ['traitors'],
	yomyo: ['traitors'],
	// Seven Great Rivers of Samhan (place profiles)
	amnok: ['sevengreatrivers'],
	duman: ['sevengreatrivers'],
	han: ['sevengreatrivers'],
	baekgang: ['sevengreatrivers'],
	nakdong: ['sevengreatrivers'],
	daedong: ['sevengreatrivers'],
	imjin: ['sevengreatrivers'],
	// The Defectors — crossed over and stayed
	inmun: ['defectors'],
	munsa: ['defectors'],
	goyeonsu: ['defectors'],
	gohyejin: ['defectors'],
	namsan: ['defectors'],
	// Goguryeo — four directional 대가 and the Grand Commander
	gesomun: ['fivecommanders', 'supremecommanders', 'sixworthies', 'musokvoices', 'daoistvoices'],
	gusesa: ['fivecommanders', 'grandcommanders'],
	yeonjayu: ['grandcommanders'],
	yeontaejo: ['grandcommanders'],
	dosuryu: ['chancellors'],
	eulje: ['highcouncillors'],
	supum: ['highcouncillors'],
	geochilbu: ['highcouncillors'],
	sukhuljong: ['highcouncillors'],
	gaewon: ['highcouncillors'],
	ministersatek: ['primeministers'],
	ministeryunbi: ['primeministers'],
	yumla: ['deathgods'],
	yongnyeo: ['deathgods'],
	northcmd: ['fivecommanders'],
	southcmd: ['fivecommanders'],
	westcmd: ['fivecommanders'],
	// Founders and founding mothers
	hyukgose: ['threefounders'],
	alyoung: ['greatwomen'],
	alpyung: ['foundingsix'],
	sobuldori: ['foundingsix'],
	jibekho: ['foundingsix'],
	gurema: ['foundingsix'],
	jita: ['foundingsix'],
	hojin: ['foundingsix'],
	ogan: ['tenattendants'],
	maryeo: ['tenattendants'],
	yeontabal: ['fivechieftains'],
	horsechief: ['fivechieftains'],
	cowchief: ['fivechieftains'],
	pigchief: ['fivechieftains'],
	dogchief: ['fivechieftains'],
	jumong: ['threefounders'],
	onjo: ['threefounders'],
	sosuno: ['greatwomen'],
	heohwangok: ['greatwomen'],
	// the West dragon / beast rosters (moved from ORGS_BY_ID with the entity change)
	taizong: ['fourdragons', 'westerncourt'],
	gaozong: ['fourbeasts', 'westerncourt'],
	wuzetian: ['westerncourt', 'womansovereigns'],
	xuerengui: ['fourbeasts'],
	ashinasheer: ['fourdragons'],
	qibiheli: ['fourdragons'],
	zhangsunwuji: ['fourdragons'],
	sudingfang: ['fourbeasts'],
	lishiji: ['fourdragons', 'fourbeasts'],
	liurengui: ['fourbeasts'],
	pangxiaotai: ['fourbeasts'],
	// East — the three seats when Chunchu crosses
	tenji: ['easterncourt'],
	kotoku: ['easterncourt'],
	saimei: ['easterncourt', 'womansovereigns'],
	suiko: ['womansovereigns']
};

/**
 * Portrait `look` pinned for a group roster (Chunchu’s visit seats).
 * Wiki detail and group montages pass this into `avatarOf`.
 */
export const GROUP_LOOKS: Record<string, Readonly<Record<string, string>>> = {
	westerncourt: { gaozong: 'prince' },
	easterncourt: { tenji: 'prince', saimei: 'dowager' },
	womansovereigns: { sunduk: 'queen', jinduk: 'queen', saimei: 'empress' }
};

/** Portrait stage pinned for a person inside a named ensemble, if any. */
export function groupLookOf(groupId: string, personId: string): string | undefined {
	return GROUP_LOOKS[groupId]?.[personId];
}

/**
 * Canonical member order for named ensembles (wiki Members grid + card montage).
 * Membership still comes from GROUPS_BY_ID; omitted groups keep importance sort.
 */
export const GROUP_ROSTERS: Record<string, readonly string[]> = {
	// Birth order: demoted eldest → self-crowned 2nd → chosen 3rd → quiet 4th → youngest
	fiveprinces: ['yung', 'tae', 'hyo', 'yun', 'pung'],
	kyunprinces: ['singeom', 'yanggeom', 'yonggeom', 'geumgang', 'neungye'],
	threeunifiers: ['munmu', 'chunchu', 'yushin'],
	sixworthies: ['chunchu', 'yushin', 'munmu', 'euija', 'gyebek', 'gesomun'],
	pantheon: ['hwanin', 'heavenearthking', 'sobyeol', 'daebyeol', 'sara', 'haemosu', 'ibiga', 'samsin'],
	threegreatgods: ['kingmu', 'euija', 'gyebek'],
	greatheroes: ['daemusin', 'gwanggaeto', 'jangsu', 'munduk', 'yangmanchun'],
	brafounders: ['boksin', 'dochim', 'sangji', 'sateksangya', 'pung'],
	fourdragons: ['qibiheli', 'ashinasheer', 'lishiji', 'zhangsunwuji'],
	fourbeasts: ['pangxiaotai', 'sudingfang', 'lishiji', 'liurengui', 'xuerengui'],
	// East, West, South, North, then the 막리지
	fivecommanders: ['gesomun', 'westcmd', 'southcmd', 'northcmd', 'gusesa'],
	// Nation bands follow first appearance: Joseon, Silla, Baekje, Goguryeo
	traitors: [
		'sam',
		'noin',
		'choi',
		'janghang',
		'gumil',
		'mochuk',
		'daeto',
		'kimpunghun',
		'imja',
		'chunbok',
		'yesikjin',
		'sangji',
		'sateksangya',
		'yung',
		'namseng',
		'jungto',
		'shinsung',
		'yomyo'
	],
	defectors: ['muryuk', 'inmun', 'munsa', 'goyeonsu', 'gohyejin', 'namsan'],
	// Left → centre → right, as Chunchu sees the dais
	westerncourt: ['gaozong', 'taizong', 'wuzetian'],
	easterncourt: ['tenji', 'kotoku', 'saimei'],
	// Predecessors, then the three the war has to answer: Dukman, Sungman, Wu Zhao, Nukatabe, Takara
	// Front left to right, then the row behind: Wu, Sungman, Takara, Dukman, Nukatabe
	womansovereigns: ['wuzetian', 'jinduk', 'saimei', 'sunduk', 'suiko'],
	foundingsix: ['alpyung', 'sobuldori', 'jibekho', 'gurema', 'jita', 'hojin'],
	tenattendants: ['ogan', 'maryeo'],
	fivechieftains: ['yeontabal', 'horsechief', 'cowchief', 'pigchief', 'dogchief'],
	threeloyalists: ['jesang', 'ongunhae', 'gildal'],
	// Lightning → thunder → fire
	divinewarriors: ['byeorak', 'beongae', 'hwadeok'],
	// Wind → rain → clouds
	divineministers: ['pungbaek', 'usa', 'unsa'],
	caverngoddesses: ['narim', 'golhwa', 'hyulle'],
	grimreapers: ['kangrim', 'haewonmek'],
	realmgods: ['sobyeol', 'daebyeol', 'sara'],
	newrealmgods: ['gotaso', 'chunchu', 'yushin'],
	lifegods: ['haemosu', 'ibiga', 'samsin'],
	deathgods: ['yumla', 'bari', 'yongnyeo'],
	// Belief pantheons — tier order (higher first; slash bands kept)
	musokgods: ['hwanin', 'hwanung', 'dangun', 'daebyeol', 'sobyeol', 'sara'],
	gaps: ['gap-heaven-earth', 'gap-over-under', 'gap-birth-death', 'gap-human-spirit', 'gap-human-nature'],
	crowblades: ['sword-gesomun'],
	buddhistgods: ['buddha', 'amitabha', 'miruk'],
	daoistgods: ['yuanshi', 'lingbao', 'daode', 'jadeemperor'],
	christiangods: ['godfather', 'holyspirit', 'jesus'],
	musokvoices: ['bari', 'gukmu', 'gesomun'],
	buddhistvoices: ['beopheung', 'jinheung', 'bidam', 'wonhyo', 'uisang', 'munmu'],
	daoistvoices: ['gesomun'],
	confucianvoices: ['yushin'],
	chundovoices: ['choejeu', 'jeonbongjun'],
	christianvoices: ['hamseokheon'],
	grandcommanders: ['yeonjayu', 'yeontaejo', 'gusesa'],
	supremecommanders: ['gesomun'],
	chancellors: ['dosuryu'],
	highcouncillors: ['guhae', 'geochilbu', 'sukhuljong', 'eulje', 'supum', 'bidam', 'alchun', 'yushin', 'gaewon'],
	primeministers: ['ministersatek', 'ministeryunbi'],
	marshals: ['yushin'],
	// User order: Amnok, Duman, Han, White, Nakdong, Daedong, Imjin
	sevengreatrivers: ['amnok', 'duman', 'han', 'baekgang', 'nakdong', 'daedong', 'imjin']
};

/** A distinct hue per profile, used for avatars, chips and the panel accent. */
const COLOR: Record<string, string> = {
	// leads
	chunchu: '#D8258C',
	gesomun: '#d0362f',
	yeonwife: '#c4787a',
	euija: '#e08a2e',
	// silla
	yushin: '#2A5FB8',
	sunduk: '#E8552B',
	jinduk: '#9d7bd0',
	munhee: '#E07FA8',
	munmu: '#C41E3A',
	jayi: '#e8a0bf',
	seonpum: '#7c6bb5',
	daeya_a: '#a16207',
	daeya_b: '#92744a',
	bidam: '#141C2E',
	sukwon: '#3d4654',
	mishil: '#9a4a6e',
	gotaso: '#F0A3C0',
	pumsuk: '#7EB8F0',
	inmun: '#6fb0d8',
	munwang: '#C9A14A',
	nocha: '#4E8B62',
	intae: '#C45A32',
	jigyeong: '#3D7A8C',
	gaewon: '#7A4E9C',
	gaejimun: '#9A7B4F',
	geodeuk: '#2E8B7A',
	madeuk: '#D4783C',
	yoseok: '#E6C04A',
	kimjiso: '#6A3D6E',
	alchun: '#8fb3e0',
	yungcheon: '#c4b48a',
	daedeung_stern: '#6b5b4a',
	daedeung_old: '#7a6a58',
	daedeung_fear: '#5c6b7a',
	jinheung: '#2f6fd4',
	sobi: '#d9b13a',
	sinmun: '#C41E3A',
	jinji: '#3d5fa8',
	yongsu: '#6a7cb0',
	// baekje
	gyebek: '#d9b13a',
	kingmu: '#b8862c',
	seongchung: '#c9a24d',
	yung: '#d4b45a',
	tae: '#cbb06a',
	hyo: '#c9a86a',
	yun: '#b8a86a',
	ungo: '#c9a0a8',
	pung: '#e6c76a',
	boksin: '#a8781f',
	sateksondung: '#a8842f',
	yunbihana: '#6f8f5c',
	sooyoung: '#b8787a',
	// goguryeo
	yeongnyu: '#a83b34',
	bojang: '#8f4a44',
	yangmanchun: '#e05a3c',
	namseng: '#c25a4e',
	namgun: '#9e3b32',
	namsan: '#d4776a',
	munduk: '#e0503f',
	// tang
	taizong: '#c97a2e',
	gaozong: '#b8935a',
	wuzetian: '#e879a6',
	// gaya
	muryuk: '#8B5CF6',
	gumil: '#6b7f9e',
	mochuk: '#7d8a99',
	daeto: '#8a8f9e',
	kimpunghun: '#7a8fb0',
	// supporting cast
	gwisan: '#3d8c4a',
	chuhang: '#4a7a8c',
	geomgun: '#6b6458',
	geunrang: '#8a7a52',
	jukjuk: '#3f9b6e',
	unsang: '#c4a35a',
	yunchung: '#c9932a',
	gwanchang: '#79b6f2',
	bangul: '#5e9dd8',
	sadaham: '#6fa8ff',
	mugwan: '#7aa0c8',
	begun: '#9aa3b0',
	jehu: '#c4a574',
	cheon: '#6a8aaa',
	chunbok: '#d4a94e',
	heungsu: '#b98f33',
	dochim: '#a06a28',
	sangji: '#8a6b1f',
	sateksangya: '#b8933f',
	ladysatek: '#d9b45e',
	ministeryunbi: '#7f9b6b',
	gungye: '#4a7c6f',
	galsa: '#6b8f4a',
	oi: '#7a6b5a',
	mari: '#5c6b6e',
	hyupbo: '#4a5548',
	songyang: '#c4a35a',
	daemusin: '#C30000',
	hodong: '#d4563a',
	choiri: '#c45c4a',
	queenwon: '#b86b3c',
	nakrangso: '#c9a06a',
	pasa: '#c4a35a',
	soundking: '#7a8a9a',
	siljikking: '#8a7a6a',
	tamhari: '#b08040',
	isabu: '#5a7aa8',
	usanchief: '#6a8a7a',
	nulji: '#9a3060',
	bokho: '#8a6a8a',
	miseheun: '#c07090',
	jesang: '#8B5A2B',
	chisul: '#c9a070',
	katsuragi: '#c8463c',
	nintoku: '#c4b08a',
	shotoku: '#e07a3a',
	jangsu: '#a03030',
	gaero: '#d9b13a',
	buyeojashin: '#9b2d2d',
	weizheng: '#9a7b4f',
	xuerengui: '#e8e3d5',
	xueliu: '#c4a484',
	simayi: '#4a4f63',
	gongsunyuan: '#a08040',
	wangqi: '#6b8fa3',
	ashinasheer: '#c45a38',
	qibiheli: '#d8d4c8',
	zhangsunwuji: '#2f2f36',
	xuejitou: '#a8743a',
	sudingfang: '#d95f4b',
	lishiji: '#4b78c9',
	liurengui: '#3d4a48',
	pangxiaotai: '#c9c9c9',
	saimei: '#f090b0',
	tenji: '#e06a95',
	kuromaro: '#c77ba0',
	takutsu: '#b05575',
	abe: '#c8463c',
	yesikjin: '#a3813d',
	yumjong: '#8a68c9',
	supum: '#7f9fd0',
	pumil: '#6a8ab8',
	murim: '#8a7a6a',
	imjong: '#7a8a7a',
	suljong: '#8a6a7a',
	yumjang: '#7a7a9a',
	gusesa: '#b2554a',
	yeonjayu: '#7a2e28',
	yeontaejo: '#8f3a2e',
	gildal: '#c45a28',
	gwija_elder: '#8a6a48',
	gwija_mother: '#c07060',
	gwija_redmask: '#c04040',
	duduri: '#8a4a32',
	guhae: '#6B3FA0',
	northcmd: '#6a8f6e',
	southcmd: '#c46b3a',
	westcmd: '#7a6b8a',
	dosuryu: '#c98578',
	goguard_a: '#b07068',
	goguard_b: '#9a5c55',
	munheemaid: '#e0a8c0',
	sillaveteran: '#8a7a5a',
	seondohae: '#5f7fa6',
	cheongwan: '#c9a0b4',
	narim: '#3d9e52',
	hyulle: '#2eb8c4',
	golhwa: '#e86820',
	steam_cavern: '#2eb8c4',
	jungto: '#ad6157',
	shinsung: '#8f7b70',
	yuridora: '#ff9a3d',
	jinpyung: '#5a86d6',
	chunmyung: '#d8a0e8',
	sunhwa: '#eeb8d2',
	kingsung: '#e5b83a',
	dodo: '#7f96b5',
	jumong: '#e8563f',
	onjo: '#f0c04a',
	biryu: '#d8b276',
	hyukgose: '#6f9fe8',
	alyoung: '#a8c8f0',
	alpyung: '#7a9e6b',
	sobuldori: '#5a8fc4',
	jibekho: '#8b7aa8',
	gurema: '#4a5568',
	jita: '#c9a86a',
	hojin: '#9aabb8',
	foundingsix: '#6f9fe0',
	tenattendants: '#e2b23c',
	nineheadmen: '#8B5CF6',
	fivechieftains: '#c8322a',
	ogan: '#c9a24d',
	maryeo: '#b8862c',
	'clan-surabol-lee': '#7a9e6b',
	'clan-surabol-choi': '#5a8fc4',
	'clan-surabol-jeong': '#8b7aa8',
	'clan-surabol-son': '#4a5568',
	'clan-surabol-bae': '#c9a86a',
	'clan-surabol-seol': '#9aabb8',
	dangun: '#b8956a',
	ugeo: '#918878',
	kyunhwon: '#caa53d',
	kyunprinces: '#a6842a',
	westerncourt: '#c9a227',
	easterncourt: '#e06a95',
	womansovereigns: '#b84a6a',
	suiko: '#3d8a6a',
	wanggun: '#d16a5a',
	gyeonggeunchogo: '#eec052',
	gwanggaeto: '#e0442e',
	dongchun: '#8b4040',
	suchun: '#8b1e2d',
	ilu: '#c45a3a',
	sobal: '#a84838',
	dalga: '#7a2e2e',
	dolgo: '#9a5348',
	bongsang: '#6e2a2a',
	micheon: '#C30000',
	gogugwon: '#C30000',
	changjori: '#8a7048',
	jaemo: '#c4a574',
	eummo: '#6b5a48',
	nopa: '#a08070',
	mayor: '#3a5a7a',
	jobul: '#7a7068',
	sou: '#6a7868',
	zhangtong: '#8a9aaa',
	jomei: '#f2a0bb',
	kotoku: '#e89ab0',
	euljae: '#7f9fd0',
	ladyye: '#d98fa8',
	yuri: '#e07a5f',
	hwarang: '#6f9fe0',
	gyuku: '#8a9e6b',
	gumilwife: '#8AAFA0',
	queensatek: '#d9b45e',
	eldersatek: '#b8933f',
	elderyunbi: '#7f9b6b',
	ministersatek: '#c2a24a',
	sosuno: '#e8a04a',
	yuhwa: '#8fc4e0',
	hwahye: '#8a62c4',
	wihye: '#4fad72',
	geumwa: '#a89a72',
	daeso: '#9b8f6a',
	yomyo: '#a3564a',
	bohee: '#c98fc0',
	haenyeo: '#6fa8a0',
	haemosu: '#f0b429',
	habek: '#2f8f7a',
	yeontabal: '#a97c4a',
	cowchief: '#c45a2a',
	pigchief: '#6b4a32',
	dogchief: '#c8d0d4',
	horsechief: '#2c2c30',
	jomigon: '#8f9c8f',
	imja: '#b08d5a',
	courtmaid: '#c9a0a8',
	shaman: '#9f1239',
	gukmu: '#7a3e2e',
	musok: '#6b3a4a',
	gap: '#6b3a4a',
	gut: '#6b3a4a',
	'gap-heaven-earth': '#6b3a4a',
	'gap-over-under': '#5a4a6b',
	'gap-birth-death': '#6b4a5a',
	gaps: '#6b3a4a',
	'gap-human-spirit': '#5a4a6b',
	'gap-human-nature': '#4a6b4a',
	baduk: '#2a2a2a',
	janggi: '#8a4a2a',
	buddhism: '#c4a35a',
	daoism: '#8a8a94',
	confucianism: '#c9a06a',
	chundo: '#6a8a4a',
	christianity: '#d8b24a',
	buddha: '#c4a35a',
	amitabha: '#d4b86a',
	yuanshi: '#8a8a94',
	lingbao: '#7a7a84',
	daode: '#6a6a74',
	jadeemperor: '#c9a06a',
	godfather: '#d8b24a',
	holyspirit: '#c4a868',
	jesus: '#e8c873',
	choejeu: '#6a8a4a',
	jeonbongjun: '#5a7a3a',
	hamseokheon: '#d8b24a',
	suro: '#e0a33c',
	ijinasi: '#c084fc',
	heohwangok: '#d98fa8',
	ibiga: '#1e4d9c',
	samsin: '#e8b4c8',
	rabbitking: '#e07a2a',
	dragonking: '#1a6a8a',
	jeonggyeon: '#c084fc',
	hwanin: '#F4F1E8',
	hwanung: '#d4b86a',
	ungnyeo: '#c9b18f',
	sulmun: '#7f9c8b',
	jacheongbi: '#e879a6',
	mundoryeong: '#7dd3fc',
	gameunjang: '#e0a33c',
	baekjuto: '#c084fc',
	socheonguk: '#a16207',
	heavenearthking: '#C30000',
	fourdragons: '#2563eb',
	fourbeasts: '#b45309',
	'clan-yeon': '#a3232a',
	restorationarmy: '#e6a817',
	goryeolegion: '#a3232a',
	tangcourt: '#b45309',
	daebyeol: '#3B6FBF',
	sobyeol: '#C94040',
	chongmyeong: '#c9b18f',
	sumyeongjangja: '#8a7a3a',
	yumla: '#7c3aed',
	kangrim: '#4a4a58',
	haewonmek: '#6b5b6e',
	sara: '#8FBF8A',
	wongang: '#e85a32',
	chunnyun: '#2a2a32',
	beknyun: '#d9b13a',
	swinyun: '#e07a3a',
	sipnyun: '#c41e3a',
	bloodhounds: '#3b1a4a',
	creator: '#f5f0e6',
	go_tamla: '#e8a060',
	yang_tamla: '#f0c078',
	bu_tamla: '#d4894a',
	sanbangdeok: '#8fb3a8',
	four_divisions: '#d4b86a',
	heaven: '#d4b86a',
	living_world: '#C94040',
	western_flower_field: '#8FBF8A',
	seocheon: '#d4a0c8',
	herald: '#8d8d95',
	seohyeon: '#3E8EF0',
	manmyung: '#c98bb9',
	sukhuljong: '#6b5b4b',
	talhae: '#5a7fa8',
	hogong: '#a8894a',
	aejin: '#c4a07a',
	namhae: '#7f9c8a',
	yuri_isageum: '#7aa6d6',
	alji: '#d4b86a',
	daejoyoung: '#c45a4a',
	jukji: '#6a9e7a',
	ongunhae: '#8a6240',
	'rel-chunchu-ongunhae': '#8a6240',
	haesang: '#c4a35a',
	// relationships
	'rel-gotaso-pumsuk': '#f472b6',
	'rel-chunchu-munhee': '#e07fa8',
	'rel-munmu-jayi': '#e8a0bf',
	'rel-yushin-sunduk': '#4a8fe0',
	'rel-pumsuk-gumilwife': '#c98fb0',
	'rel-euija-maids': '#c9a0a8',
	'rel-haemosu-yuhwa': '#7fc4e8',
	'rel-jumong-sosuno': '#e8563f',
	'rel-suro-heo': '#e0a33c',
	'rel-ibiga-jeonggyeon': '#a78bfa',
	'rel-hwanung-ungnyeo': '#c9b18f',
	'rel-gesomun-gulgul': '#a3232a',
	gulgul: '#8b3a3a',
	'rel-jacheongbi-mundoryeong': '#e879a6',
	'rel-chunchu-euija': '#D8258C',
	'rel-chunchu-yushin': '#5b7fd0',
	'rel-sunduk-chunmyung': '#E8552B',
	'rel-chunchu-gotaso': '#D8258C',
	'rel-munhee-bohee': '#e07fa8',
	'rel-euija-gyebek': '#e08a2e',
	'rel-jumong-yuhwa': '#e8563f',
	'rel-onjo-sosuno': '#e8a04a',
	'rel-gesomun-chunchu': '#a3232a',
	'rel-hwanung-dangun': '#c9b18f',
	'rel-sunduk-bidam': '#9f1239',
	'rel-yushin-bidam': '#7b5cd6',
	'rel-sunduk-jinduk': '#E8552B',
	'rel-yushin-munhee': '#4a8fe0',
	'rel-chunchu-munmu': '#D8258C',
	'rel-gesomun-yeongnyu': '#a3232a',
	'rel-gesomun-bojang': '#d0362f',
	'rel-gesomun-namseng': '#c25a4e',
	'rel-namseng-namgun': '#9e3b32',
	'rel-euija-yung': '#e08a2e',
	'rel-euija-tae': '#e08a2e',
	'rel-euija-hyo': '#e08a2e',
	'rel-euija-yun': '#e08a2e',
	'rel-euija-pung': '#e08a2e',
	'rel-tae-hyo': '#c4ad6a',
	'rel-euija-queensatek': '#d9b45e',
	'rel-yung-hyo': '#c9a86a',
	'rel-tae-yun': '#b8a86a',
	'rel-yung-pung': '#e6c76a',
	'rel-satek-yunbi': '#a8781f',
	'rel-jijeok-hana': '#6f8f5c',
	'rel-jungto-sooyoung': '#b8787a',
	'rel-gesomun-jungto': '#b0524a',
	'rel-gesomun-sooyoung': '#c07a70',
	'rel-euija-ungo': '#c9a0a8',
	'rel-jumong-yuri': '#e8563f',
	'rel-haemosu-habek': '#7fc4e8',
	'rel-haemosu-haewonmek': '#9a7e4a',
	'rel-habek-yuhwa': '#8fc4e0',
	'rel-hwanin-hwanung': '#a89060',
	'rel-suro-ijinasi': '#e0a33c',
	'rel-taizong-gaozong': '#c97a2e',
	'rel-seonpum-jayi': '#e8a0bf',
	'rel-gesomun-yangmanchun': '#e05a3c',
	'rel-yushin-munmu': '#4a8fe0',
	'rel-yumla-kangrim': '#7c3aed',
	'rel-kangrim-haewonmek': '#4a4a58',
	'rel-daebyeol-sobyeol': '#3d2a4a',
	'rel-yumla-daebyeol': '#7c3aed',
	'rel-sara-jacheongbi': '#d4a0c8',
	'rel-tamla-princes': '#e8a060',
	'rel-taizong-xuerengui': '#e8e3d5',
	'rel-xue-liu': '#c4a484'
};

/** Era / generation tag slugs used in the wiki. */
export const ERA_TAG_META: Record<string, { label: string; hint: string }> = {
	'gen-i': { label: 'Generation I', hint: 'Sunduk circle — elder present chronicle' },
	'gen-ii': { label: 'Generation II', hint: 'Chunchu / Euija / Yeon — the war generation' },
	'gen-iii': { label: 'Generation III', hint: 'Bupmin / Pung / Yeon’s sons — heirs of the war' },
	joseon: { label: 'Joseon', hint: 'Old Joseon / Dangun myth cycle' },
	founders: { label: 'Founders', hint: 'Egg-and-mandate founders of the kingdoms' },
	legends: { label: 'Legends', hint: 'Famous earlier kings and heroes' },
	l3k: { label: 'The God King', hint: 'The God King — the later three kingdoms. Goryeo is the unification that keeps a new name' }
};

export const ERA_TAG_IDS = Object.keys(ERA_TAG_META);

/**
 * Generation / era tags by profile id. Merged onto PROFILES so wiki can filter
 * without repeating tags on every object literal.
 */
const TAGS_BY_ID: Record<string, string[]> = {
	// —— Generation I ——
	sunduk: ['gen-i'],
	jinduk: ['gen-i'],
	munheemaid: ['gen-i'],
	sillaveteran: ['gen-i'],
	jinpyung: ['gen-i'],
	chunmyung: ['gen-i'],
	yongsu: ['gen-i'],
	jinji: ['legends'],
	kingmu: ['gen-i'],
	gusesa: ['gen-i'],
	yeongnyu: ['gen-i'],
	muryuk: ['gen-i'],
	seohyeon: ['gen-i'],
	euljae: ['gen-i'],
	pumil: ['gen-ii'],
	daedeung_stern: ['gen-i'],
	daedeung_old: ['gen-i'],
	daedeung_fear: ['gen-i'],
	queensatek: ['gen-i'],
	yeonwife: ['gen-i'],
	jomei: ['gen-i'],
	suiko: ['legends'],
	sunhwa: ['gen-i'],
	yeontabal: ['founders'],
	yeonjayu: ['legends'],
	guhae: ['legends'],
	// —— Generation II ——
	chunchu: ['gen-ii'],
	ongunhae: ['gen-ii'],
	munhee: ['gen-ii'],
	bohee: ['gen-ii'],
	yushin: ['gen-ii'],
	bidam: ['gen-ii'],
	euija: ['gen-ii'],
	gesomun: ['gen-ii'],
	gotaso: ['gen-ii'],
	pumsuk: ['gen-ii'],
	gyebek: ['gen-ii'],
	taizong: ['gen-ii'],
	yangmanchun: ['gen-ii'],
	bojang: ['gen-ii'],
	alchun: ['gen-ii'],
	gumil: ['gen-ii'],
	gumilwife: ['gen-ii'],
	courtmaid: ['gen-ii'],
	shaman: ['gen-ii'],
	seongchung: ['gen-ii'],
	chunbok: ['gen-ii'],
	yesikjin: ['gen-ii'],
	gaozong: ['gen-ii'],
	xuerengui: ['gen-ii'],
	ashinasheer: ['gen-ii'],
	qibiheli: ['gen-ii'],
	zhangsunwuji: ['gen-ii'],
	xuejitou: ['gen-ii'],
	sudingfang: ['gen-ii'],
	dosuryu: ['gen-ii'],
	northcmd: ['gen-ii'],
	southcmd: ['gen-ii'],
	westcmd: ['gen-ii'],
	gulgul: ['gen-ii'],
	unsang: ['gen-ii'],
	yunchung: ['gen-ii'],
	jukjuk: ['gen-ii'],
	daeya_a: ['gen-ii'],
	daeya_b: ['gen-ii'],
	heungsu: ['gen-ii'],
	dochim: ['gen-ii'],
	sangji: ['gen-ii'],
	sateksangya: ['gen-ii'],
	gungye: ['gen-iii', 'l3k'],
	yumjong: ['gen-ii'],
	supum: ['gen-ii'],
	murim: ['gen-ii'],
	imjong: ['gen-ii'],
	suljong: ['gen-ii'],
	yumjang: ['gen-ii'],
	yomyo: ['gen-ii'],
	imja: ['gen-ii'],
	jungto: ['gen-ii'],
	shinsung: ['gen-ii'],
	yuridora: ['gen-ii'],
	dodo: ['gen-ii'],
	mochuk: ['gen-ii'],
	haesang: ['gen-ii'],
	jukji: ['gen-ii'],
	seonpum: ['gen-ii'],
	saimei: ['gen-ii'],
	tenji: ['gen-ii'],
	kuromaro: ['gen-ii'],
	takutsu: ['gen-ii'],
	abe: ['gen-ii'],
	weizheng: ['gen-ii'],
	xueliu: ['gen-ii'],
	lishiji: ['gen-ii'],
	liurengui: ['gen-ii'],
	pangxiaotai: ['gen-ii'],
	herald: ['gen-ii'],
	goguard_a: ['gen-ii'],
	goguard_b: ['gen-ii'],
	seondohae: ['gen-ii'],
	cheongwan: ['gen-ii'],
	wuzetian: ['gen-ii'],
	boksin: ['gen-ii'],
	eldersatek: ['gen-ii'],
	ministersatek: ['gen-ii'],
	sateksondung: ['gen-ii'],
	elderyunbi: ['gen-ii'],
	yunbihana: ['gen-ii'],
	ladysatek: ['gen-ii'],
	ministeryunbi: ['gen-ii'],
	ungo: ['gen-ii'],
	sooyoung: ['gen-ii'],
	// —— Generation III ——
	munmu: ['gen-iii'],
	inmun: ['gen-iii'],
	munwang: ['gen-iii'],
	nocha: ['gen-iii'],
	intae: ['gen-iii'],
	jigyeong: ['gen-iii'],
	gaewon: ['gen-iii'],
	gaejimun: ['gen-iii'],
	geodeuk: ['gen-iii'],
	madeuk: ['gen-iii'],
	yoseok: ['gen-iii'],
	kimjiso: ['gen-iii'],
	jayi: ['gen-iii'],
	pung: ['gen-iii'],
	yung: ['gen-iii'],
	tae: ['gen-iii'],
	hyo: ['gen-iii'],
	yun: ['gen-iii'],
	namseng: ['gen-iii'],
	namgun: ['gen-iii'],
	namsan: ['gen-iii'],
	gwanchang: ['gen-iii'],
	bangul: ['gen-iii'],
	daejoyoung: ['gen-iii'],
	// —— Joseon cycle (mortal / earthly only — gods keep no era) ——
	ugeo: ['joseon'],
	// —— Founders (characters only; gods/nations/places omitted) ——
	hyukgose: ['founders'],
	alyoung: ['founders'],
	alpyung: ['founders'],
	sobuldori: ['founders'],
	jibekho: ['founders'],
	gurema: ['founders'],
	jita: ['founders'],
	hojin: ['founders'],
	sosuno: ['founders'],
	onjo: ['founders'],
	biryu: ['founders'],
	suro: ['founders'],
	ijinasi: ['founders'],
	heohwangok: ['founders'],
	ladyye: ['founders'],
	geumwa: ['founders'],
	daeso: ['founders'],
	galsa: ['founders'],
	oi: ['founders'],
	mari: ['founders'],
	hyupbo: ['founders'],
	songyang: ['founders'],
	cowchief: ['founders'],
	pigchief: ['founders'],
	dogchief: ['founders'],
	horsechief: ['founders'],
	buyeojashin: ['founders'],
	yuri: ['founders'],
	daemusin: ['founders'],
	hodong: ['founders'],
	choiri: ['founders'],
	queenwon: ['founders'],
	nakrangso: ['founders'],
	pasa: ['founders'],
	soundking: ['founders'],
	siljikking: ['founders'],
	tamhari: ['founders'],
	nulji: ['founders'],
	bokho: ['founders'],
	miseheun: ['founders'],
	jesang: ['legends'],
	chisul: ['legends'],
	katsuragi: ['legends'],
	shotoku: ['legends'],
	isabu: ['legends'],
	usanchief: ['founders'],
	jangsu: ['legends'],
	gaero: ['legends'],
	// —— Legends (famous earlier kings / heroes — characters only) ——
	gyeonggeunchogo: ['legends'],
	gogugwon: ['legends'],
	gwanggaeto: ['legends'],
	dongchun: ['legends'],
	munduk: ['legends'],
	sadaham: ['legends'],
	mugwan: ['legends'],
	begun: ['legends'],
	jehu: ['legends'],
	cheon: ['legends'],
	kingsung: ['legends'],
	wanggun: ['l3k'],
	kyunhwon: ['l3k'],
	baekjeshaman: ['l3k'],
	singeom: ['l3k'],
	yanggil: ['l3k'],
	ajagae: ['l3k'],
	jinsung: ['l3k'],
	wonjong: ['l3k'],
	aeno: ['l3k'],
	gyeongae: ['l3k'],
	gyeongsun: ['l3k'],
	yanggeom: ['l3k'],
	yonggeom: ['l3k'],
	geumgang: ['l3k'],
	neungye: ['l3k'],
	aebok: ['l3k'],
	gihwon: ['l3k'],
	wangryung: ['l3k'],
	// —— Choruses without entity (still characters) ——
	haenyeo: ['gen-ii']
};

/**
 * One class per entry year. Class n = year − 559; Class 1 entered in 560
 * (Sadaham / Mugwan). Named `members` pin a person into a famous room
 * (Jukji with Pumsuk at 74, not the 635 / Class 76 his CV year would give).
 */
export const HWARANG_CLASS_EPOCH = 559;
export const HWARANG_FIRST_YEAR = 560;

const SINO_ONES = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'] as const;

function sinoKoreanNumeral(n: number): string {
	if (!Number.isInteger(n) || n < 1 || n > 99) return String(n);
	if (n < 10) return SINO_ONES[n];
	const tens = Math.floor(n / 10);
	const ones = n % 10;
	const tenPart = tens === 1 ? '십' : `${SINO_ONES[tens]}십`;
	return ones === 0 ? tenPart : `${tenPart}${SINO_ONES[ones]}`;
}

export function hwarangClassIndex(entryYear: number): number {
	return entryYear - HWARANG_CLASS_EPOCH;
}

export function hwarangClassLabel(index: number): string {
	return index === 1 ? 'First Class' : `Class ${index}`;
}

export function hwarangClassKorean(index: number): string {
	return index === 1 ? '제일기' : `${sinoKoreanNumeral(index)}기`;
}

/**
 * Chip colours by class index. First Class is a distinguished gold;
 * later named rooms keep their old jewel tones. Unlisted indices fall
 * back to `HWARANG_CLASS_FALLBACK` (never gold) — occupied years only.
 */
export const HWARANG_CLASS_COLORS: Record<number, string> = {
	1: '#e4c57a', // First Class / 제일기 — pale gold
	51: '#c9a05c', // Class 51 — amber bronze (Bidam, Yushin, Alchun)
	59: '#7e9a72', // Class 59 — celadon (Chunchu)
	74: '#6d8aa8', // Class 74 — muted lapis (Pumsuk, Jukji)
	82: '#5e9a8c', // Class 82 — malachite (Bupmin / Munmu)
	99: '#b56e5a' // Class 99 — garnet (Gwanchang, Bangul)
};

const HWARANG_CLASS_FALLBACK = [
	'#8a7355', // bronze
	'#6d7a6a', // moss
	'#7a6d82', // dusk purple
	'#8a6a5e', // terracotta
	'#5e7a7a', // slate teal
	'#8a7a5a' // khaki ochre
] as const;

export function hwarangClassColorByIndex(index: number): string {
	const pinned = HWARANG_CLASS_COLORS[index];
	if (pinned) return pinned;
	if (!Number.isFinite(index) || index < 1) return HWARANG_CLASS_FALLBACK[0];
	return HWARANG_CLASS_FALLBACK[(index - 2) % HWARANG_CLASS_FALLBACK.length];
}

export interface HwarangClass {
	id: string;
	label: string;
	korean?: string;
	color: string;
	/** Entry year. Class number = year − 559. */
	year: number;
	initiated?: number;
	members: string[];
}

function namedHwarangClass(c: Omit<HwarangClass, 'label' | 'korean' | 'color'>): HwarangClass {
	const index = hwarangClassIndex(c.year);
	return {
		...c,
		initiated: c.initiated ?? c.year,
		label: hwarangClassLabel(index),
		korean: hwarangClassKorean(index),
		color: hwarangClassColorByIndex(index)
	};
}

/** Occupied named rooms only — do not enumerate empty yearly classes. */
export const HWARANG_CLASSES: HwarangClass[] = [
	namedHwarangClass({
		id: 'first',
		year: 560,
		members: ['sadaham', 'mugwan']
	}),
	namedHwarangClass({
		id: 'begun',
		year: 565,
		members: ['begun', 'cheon']
	}),
	namedHwarangClass({
		id: 'yushin',
		year: 610,
		members: ['bidam', 'yushin', 'alchun']
	}),
	namedHwarangClass({
		id: 'chunchu',
		year: 618,
		members: ['chunchu']
	}),
	namedHwarangClass({
		id: 'pumsuk',
		year: 633,
		members: ['pumsuk', 'jukji']
	}),
	namedHwarangClass({
		id: 'bupmin',
		year: 641,
		members: ['munmu']
	}),
	namedHwarangClass({
		id: 'gwanchang',
		year: 658,
		members: ['gwanchang', 'bangul']
	})
];

const NON_HWARANG_ENTITIES = new Set<NonNullable<Person['entity']>>([
	'god',
	'concept',
	'organization',
	'tribe',
	'group',
	'clan',
	'nation',
	'relationship',
	'place'
]);

function isHwarangMember(p: Person): boolean {
	if (p.entity && NON_HWARANG_ENTITIES.has(p.entity)) return false;
	return p.orgs?.includes('hwarang') === true || p.career?.some((c) => c.org === 'hwarang') === true;
}

function classFromYear(year: number): { id: string; label: string; korean: string; color: string } {
	const index = hwarangClassIndex(year);
	return {
		id: String(year),
		label: hwarangClassLabel(index),
		korean: hwarangClassKorean(index),
		color: hwarangClassColorByIndex(index)
	};
}

function hwarangEntryYear(p: Person): number | undefined {
	return p.career?.find((c) => c.org === 'hwarang' && c.from != null)?.from;
}

export type HwarangClassRef = {
	id: string;
	label: string;
	korean?: string;
	initiated?: number;
	color: string;
};

function colorOfKlass(klass: { id: string; color?: string }): string {
	if (klass.color) return klass.color;
	const named = HWARANG_CLASSES.find((c) => c.id === klass.id);
	if (named?.color) return named.color;
	const year = named?.year ?? parseInt(klass.id, 10);
	if (Number.isFinite(year)) return hwarangClassColorByIndex(hwarangClassIndex(year));
	return HWARANG_CLASS_COLORS[1];
}

/** Named class first, then a yearly room from the Hwarang career start (occupied years only). */
export function hwarangClassOf(p: Person): HwarangClassRef | undefined {
	if (p.hwarangClass) {
		return p.hwarangClass.color
			? (p.hwarangClass as HwarangClassRef)
			: { ...p.hwarangClass, color: colorOfKlass(p.hwarangClass) };
	}
	if (!isHwarangMember(p)) return undefined;
	const named = HWARANG_CLASSES.find((c) => c.members.includes(p.id));
	if (named) {
		return {
			id: named.id,
			label: named.label,
			korean: named.korean,
			initiated: named.initiated,
			color: named.color
		};
	}
	const year = hwarangEntryYear(p);
	if (year == null) return undefined;
	return classFromYear(year);
}

/** Chip colour for a Hwarang member’s class — stable across wiki cards and PersonLayer. */
export function hwarangClassColor(p: Person): string | undefined {
	const klass = p.hwarangClass ?? hwarangClassOf(p);
	return klass ? colorOfKlass(klass) : undefined;
}

export type HwarangClassGroup = {
	id: string;
	label: string;
	korean?: string;
	initiated?: number;
	color?: string;
	members: Person[];
};

function classSortKey(id: string): number {
	const named = HWARANG_CLASSES.find((c) => c.id === id);
	if (named) return named.year;
	const year = parseInt(id, 10);
	return Number.isFinite(year) ? year : Number.POSITIVE_INFINITY;
}

/** Wiki roster: oldest class first; within a class, oldest member first (seniority). */
export function groupByHwarangClass(members: Person[]): HwarangClassGroup[] {
	const buckets = new Map<string, HwarangClassGroup>();
	for (const m of members) {
		const klass = m.hwarangClass ?? hwarangClassOf(m);
		const id = klass?.id ?? '_none';
		const named = HWARANG_CLASSES.find((c) => c.id === id);
		let group = buckets.get(id);
		if (!group) {
			group = {
				id,
				label: named?.label ?? klass?.label ?? 'Ungraded',
				korean: named?.korean ?? klass?.korean,
				initiated: klass?.initiated ?? named?.initiated,
				color: named?.color ?? (klass ? colorOfKlass(klass) : undefined),
				members: []
			};
			buckets.set(id, group);
		}
		group.members.push(m);
	}

	const groups = [...buckets.values()].sort((a, b) => {
		if (a.id === '_none') return 1;
		if (b.id === '_none') return -1;
		return classSortKey(a.id) - classSortKey(b.id);
	});
	for (const g of groups) {
		const named = HWARANG_CLASSES.find((c) => c.id === g.id);
		g.members.sort((a, b) => {
			if (named) {
				const ia = named.members.indexOf(a.id);
				const ib = named.members.indexOf(b.id);
				if (ia !== -1 && ib !== -1 && ia !== ib) return ia - ib;
				if (ia !== -1 && ib === -1) return -1;
				if (ia === -1 && ib !== -1) return 1;
			}
			const bornA = a.born ?? Number.POSITIVE_INFINITY;
			const bornB = b.born ?? Number.POSITIVE_INFINITY;
			if (bornA !== bornB) return bornA - bornB;
			return nameOf(a).localeCompare(nameOf(b));
		});
	}
	return groups;
}

/** Flat wiki roster: class order (First Class first), then seniority within a class. */
export function sortHwarangMembers(members: Person[]): Person[] {
	return groupByHwarangClass(members).flatMap((g) => g.members);
}

function withProfileMeta(p: Person): Person {
	const extraTags = TAGS_BY_ID[p.id];
	const extraOrgs = ORGS_BY_ID[p.id];
	const extraGroups = GROUPS_BY_ID[p.id];
	const accents = CHARACTER_COLORS[p.id];
	const persona = PERSONA_META[p.id];
	const poster = POSTERS_BY_ID[p.id];
	const stills = STILLS_BY_ID[p.id];
	let next = p;
	if (HALL_MODEL[p.id] && !p.model) next = { ...next, model: HALL_MODEL[p.id] };
	if (extraTags?.length) {
		next = { ...next, tags: [...new Set([...(next.tags ?? []), ...extraTags])] };
	}
	if (extraOrgs?.length) {
		next = { ...next, orgs: [...new Set([...(next.orgs ?? []), ...extraOrgs])] };
	}
	if (extraGroups?.length) {
		next = { ...next, groups: [...new Set([...(next.groups ?? []), ...extraGroups])] };
	}
	const klass = hwarangClassOf(next);
	if (klass) next = { ...next, hwarangClass: klass };
	if (accents) {
		next = {
			...next,
			color: next.color ?? accents.color,
			...(accents.colorSecondary
				? { colorSecondary: next.colorSecondary ?? accents.colorSecondary }
				: {})
		};
	}
	if (poster) next = { ...next, poster: next.poster ?? poster };
	if (stills?.length) next = { ...next, stills: next.stills ?? stills };
	const journey = LIFE_ARCS[next.id];
	if (journey) {
		next = { ...next, lifeArc: journey.steps, arc: journey.blurb, arcKo: journey.blurbKo };
	}
	if (persona) {
		const prompt = (next.llmPrompt ?? next.prompt ?? persona.prompt).trim();
		next = {
			...next,
			personality: next.personality?.length ? next.personality : persona.personality,
			prompt,
			llmPrompt: next.llmPrompt ?? prompt
		};
	} else if (next.llmPrompt?.trim() && !next.prompt?.trim()) {
		next = { ...next, prompt: next.llmPrompt.trim() };
	} else if (next.prompt?.trim() && !next.llmPrompt?.trim()) {
		next = { ...next, llmPrompt: next.prompt.trim() };
	}
	return next;
}

export const PROFILES: Person[] = [
	...PEOPLE,
	...PHRASES,
	...SLOGANS,
	...WORDS,
	...TRIBES,
	...CONCEPTS,
	...GROUPS,
	...CLANS,
	...NATIONS,
	...CIVILIZATIONS,
	...RELATIONSHIPS,
	...PLACE_PROFILES.filter(
		(place) =>
			!PEOPLE.some((person) => person.id === place.id) &&
			!CONCEPTS.some((person) => person.id === place.id)
	),
	...SWORDS,
	...ANIMALS,
	...FLOWERS,
	...INSTRUMENTS,
	...CLOTHING,
	...RELICS,
	...CULTURE,
	...EVENT_PROFILES,
	...ECONOMY_PROFILES,
	...TOMB_PROFILES,
	...LANGUAGE_PROFILES
].map(withProfileMeta);

/** The identifying colour for a profile (Person.color → COLOR table → kingdom). */
export function colorOf(p: Person): string {
	return p.color ?? COLOR[p.id] ?? KINGDOMS[p.kingdom].color;
}

/** Primary + optional secondary accent (dual-chip figures). */
export function accentColorsOf(p: Person): string[] {
	/** Relationship profiles show both partners’ kingdom/character colours. */
	if (p.entity === 'relationship' && p.between?.length) {
		const seen = new Set<string>();
		const out: string[] = [];
		for (const id of p.between) {
			const other = byId.get(id);
			const hex = other ? colorOf(other) : colorOf(p);
			if (seen.has(hex)) continue;
			seen.add(hex);
			out.push(hex);
		}
		if (out.length) return out;
	}
	const primary = colorOf(p);
	if (p.colorSecondary && p.colorSecondary !== primary) {
		return [primary, p.colorSecondary];
	}
	return [primary];
}

/** Native spoken language for subtitle dialogue (the West → Western, the East → Eastern). */
export type SpeechLang = 'zh' | 'ja';

export function speechLangOf(p: Person | undefined | null): SpeechLang | null {
	if (!p) return null;
	if (p.kingdom === 'tang') return 'zh';
	if (p.kingdom === 'yamato') return 'ja';
	return null;
}

/** Surname seal, or the first Hangul syllable, for empty avatar previews. */
export function hangulInitial(p: Person): string {
	const seal = p.seal?.trim();
	if (seal) return seal;
	const k = p.korean?.trim();
	if (k) return [...k][0] ?? '·';
	return '·';
}

/** Unpainted cast: a silhouette in the right shape rather than a bare initial. */
const PLACEHOLDER: Record<'m' | 'f', string> = {
	m: '/ch_placeholder_m.png',
	f: '/ch_placeholder_f.png'
};

/** Three faces for Euija’s household — successive lines rotate by seed. */
const COURT_MAIDS = [
	'/ch_maid_1.png',
	'/ch_maid_2.png',
	'/ch_maid_3.png'
] as const;

/** The relationship chart already carries a gender for everyone it plots. */
const CHART_GENDER = new Map(CHART_NODES.map((n) => [n.id, n.gender]));

/**
 * Which silhouette this profile would stand in, or null when the record is not
 * a body at all — a kingdom, a bond, a place, or an institution like the Bone
 * Rank System. Those keep the initial tile, because a person-shaped shadow
 * would read as a claim the story never makes.
 */
export function genderOf(p: Person): 'm' | 'f' | null {
	if (p.gender) return p.gender;
	const charted = CHART_GENDER.get(p.id);
	if (charted) return charted;
	/* Gods and mortals get silhouettes; institutions / places / nations do not. */
	if (p.entity && p.entity !== 'god') return null;
	return 'm';
}

function hashPick(seed: string, n: number): number {
	let h = 0;
	for (let i = 0; i < seed.length; i++) h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
	return Math.abs(h) % n;
}

/**
 * Active life-stage for a year, or null when the base fields should be used
 * (no stages, or no year context — charts / late profiles).
 */
export function stageOf(p: Person, year: number | null | undefined): PersonStage | null {
	if (year == null || !p.stages?.length) return null;
	let hit: PersonStage | null = null;
	for (const s of p.stages) {
		if (s.lookOnly) continue;
		if (s.from != null && year < s.from) continue;
		if (s.until != null && year >= s.until) continue;
		hit = s;
	}
	return hit;
}

/** Explicit stage by `id` — used when a block pins a look regardless of year. */
export function stageById(p: Person, look: string | null | undefined): PersonStage | null {
	if (!look || !p.stages?.length) return null;
	return p.stages.find((s) => s.id === look) ?? null;
}

/**
 * Resolve portrait / name stage: explicit `look` wins, then year bounds,
 * then null (base Person fields).
 */
export function resolveStage(
	p: Person,
	year?: number | null,
	look?: string | null
): PersonStage | null {
	return stageById(p, look) ?? stageOf(p, year);
}

/** Display name at a story year (prince vs king, childhood name vs reign title). */
export function nameOf(p: Person, year?: number | null, look?: string | null): string {
	return resolveStage(p, year, look)?.name ?? p.name;
}

export function titleOf(p: Person, year?: number | null, look?: string | null): string | undefined {
	return resolveStage(p, year, look)?.title ?? p.title;
}

/** Rank in Korean when the stage carries `titleKo`; otherwise the English title. */
export function titleKoOf(p: Person, year?: number | null, look?: string | null): string | undefined {
	const stage = resolveStage(p, year, look);
	return stage?.titleKo ?? stage?.title ?? p.title;
}

/** Kingdom name in the reader's language. */
export function kingdomName(id: Person['kingdom'], lang: 'en' | 'ko' = 'en'): string {
	const k = KINGDOMS[id];
	return lang === 'ko' ? (k.korean ?? k.label) : k.label;
}

const REIGN_TITLE =
	/^(?:(?:First|Second|Third|Fourth)\s+)?(?:King|Queen|Emperor|Empress|Khagan|Heavenly Sovereign)\b(?!.*\b(?:consort|mother|dowager|generals)\b)/i;
/** "Queen" and "Empress" also name wives; only a career entry can prove a reign. */
const FEMININE_TITLE = /^(?:(?:First|Second|Third|Fourth)\s+)?(?:Queen|Empress)\b/i;
const CONSORT = /王后|王妃|皇后|夫人|왕후|왕비|황후|부인/;
/** Silla's older king-words, and "Nth sovereign", which the annals use instead of "King". */
const REIGN_WORD = /\b(?:sovereign|isageum|isagum|maripgan|chachaung|geoseogan)\b/i;
const NOT_A_REIGN = /\b(?:consort|dowager|mother|generals)\b/i;

/** Mortals and the demigod founders (Jumong, Hyukgosé) can hold a throne; gods and institutions cannot. */
function canReign(p: Person): boolean {
	return !p.entity || (p.entity === 'god' && p.godTier === 'demigod');
}

/** A throne title: "King of Silla", "4th sovereign", "Nulji Isagum". Not a consort. */
const isReignTitle = (t: string | undefined) =>
	!!t && !NOT_A_REIGN.test(t) && !FEMININE_TITLE.test(t) && (REIGN_TITLE.test(t) || REIGN_WORD.test(t));

/** The reign on record in `year` (any reign, without a year): a career entry, never a consort's title. */
export function reignAt(p: Person, year?: number | null): CareerOffice | undefined {
	if (!canReign(p)) return undefined;
	return (p.career ?? []).find(
		(c) =>
			REIGN_TITLE.test(c.title) &&
			!CONSORT.test(`${c.hanja ?? ''} ${c.korean ?? ''}`) &&
			(year == null || ((c.from == null || year >= c.from) && (c.to == null || year <= c.to)))
	);
}

/**
 * Sitting on a throne in `year` (or ever, without a year): monarchs wear the square,
 * lightly rounded avatar frame instead of the round one. A pinned look speaks for
 * its own time: a dated stage is read inside its years (the prince before the
 * crown), an undated outfit by its title (the exile, the coronation robe).
 */
export function isMonarch(p: Person, year?: number | null, look?: string | null): boolean {
	if (!canReign(p)) return false;
	const pinned = stageById(p, look);
	if (pinned && pinned.from == null && pinned.until == null && pinned.title) {
		return isReignTitle(pinned.title);
	}
	let at = year;
	if (pinned?.from != null && (at == null || at < pinned.from)) at = pinned.from;
	if (pinned?.until != null && (at == null || at >= pinned.until)) at = pinned.until - 1;
	return !!reignAt(p, at) || isReignTitle(titleOf(p, at, look));
}

const ORDINAL_NUM = /(\d+)\s*(?:st|nd|rd|th)\b/i;
const ORDINAL_KO = /제?\s*(\d+)\s*대/;
const ORDINAL_WORD: Record<string, number> = {
	first: 1,
	second: 2,
	third: 3,
	fourth: 4,
	fifth: 5,
	sixth: 6,
	seventh: 7,
	eighth: 8,
	ninth: 9,
	tenth: 10,
	eleventh: 11,
	twelfth: 12,
	thirteenth: 13,
	fourteenth: 14,
	fifteenth: 15,
	sixteenth: 16,
	seventeenth: 17,
	eighteenth: 18,
	nineteenth: 19,
	twentieth: 20
};

const parseRegnal = (...texts: (string | undefined)[]): number | undefined => {
	for (const t of texts) {
		if (!t) continue;
		const n = t.match(ORDINAL_NUM) ?? t.match(ORDINAL_KO);
		if (n) return Number(n[1]);
		const w = t.match(
			/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth)\b/i
		);
		if (w) return ORDINAL_WORD[w[1].toLowerCase()];
	}
	return undefined;
};

/** Known seats when the title never writes the number. */
const REGNAL: Record<string, number> = {
	hyukgose: 1,
	namhae: 2,
	talhae: 4,
	pasa: 5,
	michu: 13,
	nulji: 19,
	jijeung: 22,
	beopheung: 23,
	jinheung: 24,
	jinji: 25,
	jinpyung: 26,
	sunduk: 27,
	jinduk: 28,
	chunchu: 29,
	bupmin: 30,
	sinmun: 31,
	onjo: 1,
	gyeonggeunchogo: 13,
	kingsung: 26,
	kingmu: 30,
	euija: 31,
	pung: 32,
	jumong: 1,
	yuri: 2,
	daemusin: 3,
	dongchun: 11,
	suchun: 13,
	bongsang: 14,
	micheon: 15,
	gogugwon: 16,
	gwanggaeto: 19,
	jangsu: 20,
	gaero: 21,
	yeongnyu: 27,
	bojang: 28,
	suro: 1,
	guhae: 10,
	geumwa: 3,
	dangun: 1,
	jun: 2,
	ugeo: 3,
	songyang: 1,
	taizong: 2,
	gaozong: 3,
	wanggun: 1,
	nintoku: 16,
	jomei: 34,
	suiko: 33,
	kotoku: 36,
	saimei: 37,
	tenji: 38
};

/** The monarch's seat in their kingdom's list this year: 27 on Sunduk, 31 on Euija. */
export function regnalOf(p: Person, year?: number | null, look?: string | null): number | undefined {
	if (!isMonarch(p, year, look)) return undefined;
	const stage = resolveStage(p, year, look);
	const reign = reignAt(p, year);
	return (
		p.regnal ??
		parseRegnal(stage?.title, p.title, reign?.title, reign?.note, stage?.titleKo, p.tagline) ??
		REGNAL[p.id]
	);
}

/** The rulers of the Three Realms: the dead, the living, and the Western Flower Field. */
const CHIEF_GODS = new Set(['daebyeol', 'sobyeol', 'sara']);

/** The square frame: a sitting monarch, or one of the three chief gods. */
export function wearsSquare(p: Person, year?: number | null, look?: string | null): boolean {
	return CHIEF_GODS.has(p.id) || isMonarch(p, year, look);
}

/** Daebyul, Sobyul, Hallakgungi — the three who keep a realm. Their profile ring glows. */
export function isRealmGod(p: Person): boolean {
	return CHIEF_GODS.has(p.id);
}

/** A god's realm. The stroke is one of the three courts: dead blue, living red, flower green. */
export type GodDomain = 'underworld' | 'living' | 'mountain' | 'river' | 'sky' | 'flower';

const GOD_RING: Record<GodDomain, string> = {
	underworld: '#3B6FBF',
	flower: '#8FBF8A',
	living: '#C94040',
	sky: '#C94040',
	river: '#C94040',
	mountain: '#C94040'
};

const GOD_DOMAIN: Record<string, GodDomain> = {
	hwanin: 'sky',
	haemosu: 'sky',
	ibiga: 'sky',
	hwanung: 'sky',
	mundoryeong: 'sky',
	habek: 'river',
	yuhwa: 'river',
	hwahye: 'river',
	wihye: 'river',
	jeonggyeon: 'mountain',
	narim: 'mountain',
	hyulle: 'mountain',
	golhwa: 'mountain',
	ungnyeo: 'mountain',
	sulmun: 'mountain',
	sanbangdeok: 'mountain',
	samsin: 'living',
	yongnyeo: 'underworld',
	rabbitking: 'sky',
	dragonking: 'river',
	mujangsung: 'flower',
	sobyeol: 'living',
	heavenearthking: 'living',
	beongae: 'sky',
	byeorak: 'sky',
	hwadeok: 'sky',
	pungbaek: 'sky',
	usa: 'sky',
	unsa: 'sky',
	jacheongbi: 'living',
	gameunjang: 'living',
	baekjuto: 'living',
	socheonguk: 'living',
	daebyeol: 'underworld',
	yumla: 'underworld',
	kangrim: 'underworld',
	haewonmek: 'underworld',
	bari: 'underworld',
	sara: 'flower',
	saradoryeong: 'flower'
};

/** Ring colour for a god's face; demigods and mortals wear none. */
/** A god's own domain, when one is set (mountain, river, sky…). */
export function godDomainOf(p: Person): GodDomain | undefined {
	return GOD_DOMAIN[p.id];
}

export function godRingOf(p: Person): string | undefined {
	if (p.entity !== 'god' || p.godTier === 'demigod') return undefined;
	const domain = GOD_DOMAIN[p.id] ?? (p.kingdom === 'underworld' ? 'underworld' : undefined);
	return domain ? GOD_RING[domain] : undefined;
}

export function koreanOf(p: Person, year?: number | null, look?: string | null): string | undefined {
	return resolveStage(p, year, look)?.korean ?? p.korean;
}

/**
 * The picture to show for a profile: its own portrait if it has been drawn,
 * otherwise the gendered placeholder. Null means fall back to `hangulInitial`.
 * Pass `seed` (e.g. the spoken line) so the court maids cycle faces instead of
 * always showing the same woman. Pass `year` to pick a stage portrait.
 */
export function avatarOf(
	p: Person,
	seed?: string,
	year?: number | null,
	look?: string | null
): string | null {
	if (p.id === 'courtmaid') {
		if (!seed) return staticAsset(COURT_MAIDS[0]);
		return staticAsset(COURT_MAIDS[hashPick(seed, COURT_MAIDS.length)]);
	}
	const staged = resolveStage(p, year, look)?.avatar;
	if (staged) return staticAsset(staged);
	if (p.avatar) return staticAsset(p.avatar);
	// A surname seal is the face until a portrait is painted. The silhouette
	// would hide it, because a gendered placeholder counts as art.
	if (p.seal?.trim()) return null;
	const g = genderOf(p);
	return g ? staticAsset(PLACEHOLDER[g]) : null;
}

const CROWN_ART = /_king\b|gold crown/i;

/**
 * Portrait for a monarch tile: the crowned look when one exists
 * (Jinheung's gold crown, Talhae's king stage, Chunchu → Muyeol),
 * otherwise the reign stage, otherwise the base portrait.
 */
export function reignAvatarOf(p: Person, seed?: string): string | null {
	let best: { score: number; avatar: string } | undefined;
	for (const s of p.stages ?? []) {
		if (!s.avatar) continue;
		const hay = `${s.id ?? ''} ${s.label ?? ''} ${s.name ?? ''} ${s.avatar}`;
		let score = 0;
		if (CROWN_ART.test(hay)) score = 3;
		else if (!s.lookOnly && /^(?:king|emperor|queen)$/i.test(s.id ?? '')) score = 2;
		else if (
			!s.lookOnly &&
			(isReignTitle(s.title) ||
				(!!s.name &&
					/^(?:King|Queen|Emperor|Empress|Holy King|The\s+.+\b(?:Emperor|Empress))\b/i.test(s.name)))
		)
			score = 1;
		if (score && (!best || score >= best.score)) best = { score, avatar: s.avatar };
	}
	if (best) return staticAsset(best.avatar);
	return avatarOf(p, seed);
}

/** Labels that name a woman: the clerk’s wife, a maid, a girl, the Hill’s three goddesses. */
const FEMININE_LABEL =
	/\b(wife|maid|girl|lady|woman|women|mother|queen|princess|nun|sister|daughter|widow|grandmother|aunt|consort|madam|hill)\b|👰|👵/i;

/** The silhouette for a voice with no profile (a guard, a hunter, the clerk’s wife). */
export function placeholderFor(label?: string | null, gender?: 'm' | 'f'): string | null {
	return staticAsset(PLACEHOLDER[gender ?? (label && FEMININE_LABEL.test(label) ? 'f' : 'm')]);
}

/** All browsable looks for wiki — base portrait plus each stage with distinct art. */
export function stageGalleryOf(p: Person): { id: string | null; label: string; art: string | null }[] {
	const out: { id: string | null; label: string; art: string | null }[] = [
		{ id: null, label: p.name, art: avatarOf(p) }
	];
	if (!p.stages?.length) return out;
	for (const s of p.stages) {
		if (s.lookOnly && !s.avatar) continue;
		const label = s.label ?? s.name ?? s.title ?? s.id ?? 'Later';
		const art = s.avatar ? staticAsset(s.avatar) : avatarOf(p);
		if (out.some((row) => row.art === art && row.label === label)) continue;
		out.push({ id: s.id ?? null, label, art });
	}
	return out;
}

const JOUGWAN_FILES = new Set(JOUGWAN_PORTRAITS as string[]);

/** Profile portraits of this person: the face, each stage, and sibling `ch_*` files. */
function profilePhotoFiles(p: Person): string[] {
	const files: string[] = [];
	const add = (path?: string | null) => {
		if (!path) return;
		const base = path.split('?')[0].split('/').pop();
		if (base) files.push(base);
	};
	add(p.avatar);
	for (const s of p.stages ?? []) add(s.avatar);
	const stem = p.avatar?.match(/^\/(ch_[^/.]+)\.[a-z]+$/i)?.[1];
	if (stem) {
		for (const f of PORTRAITS as string[]) {
			if (f.startsWith(stem) && /^[-_.]/.test(f.slice(stem.length))) files.push(f);
		}
	}
	return files;
}

/** True when any profile portrait shows a jougwan (the small black cap with two feathers). */
export function wearsJougwanPortrait(p: Person): boolean {
	return profilePhotoFiles(p).some((f) => JOUGWAN_FILES.has(f));
}

/** The portrait that actually wears the cap, for the jougwan filter. */
export function jougwanAvatarOf(p: Person): string | null {
	const hit = profilePhotoFiles(p).find((f) => JOUGWAN_FILES.has(f));
	return hit ? staticAsset('/' + hit) : avatarOf(p);
}

/** A portrait file's own label: `ch_kim_yushin_old.png` beside `ch_kim_yushin.png` reads "old". */
function portraitLabel(file: string, stem: string): string {
	const rest = file.replace(/\.[a-z]+$/i, '').slice(stem.length).replace(/^[-_]+/, '').replace(/[-_]+/g, ' ');
	if (!rest) return 'Portrait';
	return /^\d+$/.test(rest) ? `Alternate ${rest}` : rest.charAt(0).toUpperCase() + rest.slice(1);
}

/**
 * Every image of a character, one per look: the profile picture, each stage's portrait, the poster,
 * and any `ch_*` file named after the profile picture (`ch_bupmin_child.png`, `ch_kim_yushin_old.png`).
 */
export function alternateImagesOf(p: Person): { label: string; art: string }[] {
	const out: { label: string; art: string }[] = [];
	const seen = new Set<string>();
	const add = (path: string | null | undefined, label: string) => {
		if (!path) return;
		const base = path.split('?')[0];
		if (seen.has(base) || Object.values(PLACEHOLDER).includes(base)) return;
		seen.add(base);
		out.push({ label, art: staticAsset(base) ?? base });
	};
	add(p.avatar, p.name);
	for (const s of p.stages ?? []) add(s.avatar, s.label ?? s.name ?? s.title ?? s.id ?? 'Later');
	add(p.poster, 'Poster');
	const stem = p.avatar?.match(/^\/(ch_[^/.]+)\.[a-z]+$/i)?.[1];
	if (stem) for (const f of PORTRAITS as string[]) if (f.startsWith(stem) && /^[-_.]/.test(f.slice(stem.length))) add(`/${f}`, portraitLabel(f, stem));
	return out;
}

/** Nation / place photo on wiki detail (nation profiles). */
export function photoOf(p: Person): string | undefined {
	return p.photo ? (staticAsset(p.photo) ?? undefined) : undefined;
}

/** Binyeo prop illustration on character profiles. */
export function binyeoArtOf(p: Person): string | undefined {
	return p.binyeoImage ? (staticAsset(p.binyeoImage) ?? undefined) : undefined;
}

/** Ring-pommel sword illustration on character profiles. */
export function swordArtOf(p: Person): string | undefined {
	return p.swordImage ? (staticAsset(p.swordImage) ?? undefined) : undefined;
}

/** Named object board on character profiles (`/obj_*.png` — chariot, relic). */
export function objectArtOf(p: Person): string | undefined {
	return p.objectImage ? (staticAsset(p.objectImage) ?? undefined) : undefined;
}

/** Iconic character poster on wiki profiles (not the `ch_*` bust). */
export function posterArtOf(p: Person): string | undefined {
	return p.poster ? (staticAsset(p.poster) ?? undefined) : undefined;
}

/** Extra ensemble stills on wiki profiles (after the poster; not the tenebristic board). */
export function stillsArtOf(p: Person): string[] {
	return (p.stills ?? [])
		.map((src) => staticAsset(src))
		.filter((src): src is string => !!src);
}

/** Kingdom flag chip for wiki / hover cards. */
export function kingdomFlag(kingdom: Person['kingdom']): string | undefined {
	const flag = KINGDOMS[kingdom]?.flag;
	return flag ? (staticAsset(flag) ?? undefined) : undefined;
}

/** True when the art is a gendered stand-in, not a painted likeness. */
export function isPlaceholderArt(src: string | null | undefined): boolean {
	if (!src) return false;
	const path = src.split('?')[0] ?? src;
	return (
		path.includes(PLACEHOLDER.m) ||
		path.includes(PLACEHOLDER.f) ||
		/(?:^|\/)(?:ch_)?placeholder_[mf]\./i.test(path)
	);
}

export const byId = new Map(PROFILES.map((p) => [p.id, p]));
/** Legacy Creator stub id → Hannim (Class S Creator is one entry). */
{
	const hwanin = byId.get('hwanin');
	if (hwanin) byId.set('creator', hwanin);
}
/** The four crow blades folded into one entry: the Five Crow Blades (`swords.ts`). */
for (const id of ['sword-gusesa', 'sword-northcmd', 'sword-southcmd', 'sword-westcmd']) {
	const five = byId.get('sword-gesomun');
	if (five) byId.set(id, five);
}
/** Munmu has no sea-dragon sword of his own: he keeps the three-ring sword he carried as Bupmin. */
{
	const bupmin = byId.get('sword-bupmin');
	if (bupmin) byId.set('sword-munmu', bupmin);
}
/** Legacy island-maker id → Sulmun (Class III Tamla). */
{
	const sulmun = byId.get('sulmun');
	if (sulmun) byId.set('seolmundae', sulmun);
}
/** The dragon of the White River answers to his new name too (the id kept its old one). */
{
	const sabimir = byId.get('suhoryong');
	if (sabimir) byId.set('sabimir', sabimir);
}
/** Former nation id → the underworld place (저승 is a place, not a kingdom). */
{
	const underworld = byId.get('underworld');
	if (underworld) byId.set('nation-underworld', underworld);
}

/** Longest surface forms first, so "King Euija" wins over "Euija". Name, Korean, and hanja count as names. */
const ALIASES: { alias: string; id: string }[] = PROFILES.flatMap((p) => {
	const seen = new Set<string>();
	const forms: { alias: string; id: string }[] = [];
	for (const raw of [p.name, p.korean, p.hanja, ...p.aliases]) {
		const alias = raw?.trim();
		if (!alias || alias.length < 2 || seen.has(alias)) continue;
		seen.add(alias);
		forms.push({ alias, id: p.id });
	}
	return forms;
}).sort((a, b) => b.alias.length - a.alias.length);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * One regex: any name, optionally followed by a hardcoded "(42)" to swallow.
 * Unicode letter boundaries, so a Korean name matches in Korean prose.
 * `\b` only sees ASCII word characters, and a hangul name never sat on one.
 */
const NAME_RE = new RegExp(
	`(?<![\\p{L}\\p{N}_])(${ALIASES.map((a) => escape(a.alias)).join('|')})(?![\\p{L}\\p{N}_])(\\s*\\(\\d{1,3}\\))?`,
	'gu'
);

/** First registrant wins on duplicate surface forms (avoids later profiles stealing “Yeon”). */
const aliasToId = new Map<string, string>();
for (const a of ALIASES) {
	if (!aliasToId.has(a.alias)) aliasToId.set(a.alias, a.id);
}

/** Every name in `text`, in order. The same person can hit more than once. */
export function nameHits(text: string): { id: string; index: number; alias: string }[] {
	if (!text) return [];
	const hits: { id: string; index: number; alias: string }[] = [];
	NAME_RE.lastIndex = 0;
	let m: RegExpExecArray | null;
	while ((m = NAME_RE.exec(text)) !== null) {
		const alias = m[1];
		const id = alias ? aliasToId.get(alias) : undefined;
		if (!id || !alias) continue;
		hits.push({ id, index: m.index, alias });
		if (m[0].length === 0) NAME_RE.lastIndex += 1;
	}
	return hits;
}

/**
 * Characters and gods have ages. Nations, places, orgs, clans, and other
 * encyclopedia entries use `born`/`died` as founding–fall years, not a lifespan.
 */
export function hasHumanAge(p: Person): boolean {
	return p.entity == null || p.entity === 'god';
}

export function ageAt(p: Person, year: number | null): number | null {
	if (!hasHumanAge(p) || p.born == null || year == null) return null;
	const age = year - p.born;
	// don't print ages before birth or long after death
	if (age < 0) return null;
	if (p.died != null && year > p.died + 1) return null;
	return age;
}

function escapeHtml(s: string) {
	return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Wrap every known name in the prose with a person trigger, and regenerate the
 * age from the person's birth year and the year of this entry as a superscript
 * inside the link (so it stays clickable with the name). Only text between tags
 * is touched, so markup is never corrupted. Nations and other non-human entries
 * have no age (`ageAt` already returns null).
 */
export function linkPeople(html: string, year: number | null): string {
	NAME_RE.lastIndex = 0;
	return html.replace(/(<[^>]*>)|([^<]+)/g, (_m, tag: string, text: string) => {
		if (tag) return tag;
		return text.replace(NAME_RE, (match, alias: string) => {
			const id = aliasToId.get(alias);
			const p = id ? byId.get(id) : undefined;
			if (!p) return match;
			const age = ageAt(p, year);
			const ageMark = age == null ? '' : `<sup class="person-age">${age}</sup>`;
			return `<button type="button" class="person" data-person="${p.id}">${escapeHtml(alias)}${ageMark}</button>`;
		});
	});
}
