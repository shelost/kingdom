/**
 * The wiki's pages, and everything the app reads off one: names and titles by year, portraits,
 * colors, seats, ages, and the links that names make in prose.
 *
 * Nothing about any one world is written here. The pages come from the open world's folder
 * (`worlds/<id>/wiki`, read through `$world/…`; `worlds/README.md` describes the files), and
 * the rules on this page hold for any of them.
 *
 * Ages shown in the prose are *derived* from `born` and the year of the entry they appear in.
 * `aliases` are the surface forms that appear in the prose.
 */


import { staticAsset } from '$lib/staticAsset.svelte';
import PORTRAITS from '$lib/data/portraits.json';
import JOUGWAN_PORTRAITS from '$lib/data/jougwan-portraits.json';
import { PLACE_PROFILES, type PlaceKind } from '$lib/places';
import { ECONOMY_PROFILES } from '$lib/economyProfiles';
import { TOMB_PROFILES } from '$lib/tombs';
import { EVENT_PROFILES } from '$lib/events';
import type { LanguageSpec } from '$lib/languages';
import type { LifeArcStep } from '$lib/lifeArcs';
import { inOrder } from '$lib/world/order';
import WORLD_ENTRIES from '$world/wiki/entries';
import WORLD_ORDER from '$world/wiki/order';
import WORLD_CHART from '$world/wiki/chart';
import NATION_TABLE from '$world/wiki/config/nations';
import ERA_TABLE from '$world/wiki/config/eras';
import COHORTS from '$world/wiki/config/cohorts';
import REIGN_WORDS from '$world/wiki/config/reignWords';
import GOD_RINGS from '$world/wiki/config/gods/rings';
import REDIRECTS from '$world/wiki/redirects';
import LOOKS from '$world/wiki/by/looks';
import ROSTERS from '$world/wiki/by/roster';
import HUES from '$world/wiki/by/hue';
import SEATS from '$world/wiki/by/seat';
import CHIEFS from '$world/wiki/by/chief';
import DOMAINS from '$world/wiki/by/domain';
import FACES from '$world/wiki/by/faces';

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
	 * Organization ids this character belongs to (an order, a council, …).
	 * Reverse lookup on org pages via `membersOf` in wiki.ts.
	 */
	orgs?: string[];
	/**
	 * The yearly class they entered their order in (`cohorts` in the world's wiki settings).
	 * The app works it out from the career; an entry file leaves it out.
	 */
	cohort?: {
		id: string;
		label: string;
		korean?: string;
		initiated?: number;
		/** Stable chip colour for this class . */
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
	/** The nation it belongs to: a key of the world's `nations`. */
	kingdom: string;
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
	 * rest (vite-plugin-world.ts). A component that shows it waits for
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
	/** Sections the page's own file adds beyond the ones the profile knows: shown as written, in order. */
	sections?: { title: string; titleKo?: string; text: string; textKo?: string }[];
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

/**
 * The world's nations, in shelf order (`wiki/config.json` → nations). A nation can also be a color
 * that is no country: a realm, or the shelf for everyone else.
 */
export interface Nation {
	label: string;
	korean?: string;
	color: string;
	flag?: string;
	icons?: string;
	/** Its own wiki page. */
	page?: string;
	/** A realm or a remainder, not a country: no filter chip. */
	realm?: boolean;
	/** The place a realm's people belong to. */
	realmPlace?: string;
	/** English shelf title when `label` collides with another nation's. */
	shelfLabel?: string;
	/** The language its people speak in subtitled lines. */
	speech?: SpeechLang;
	origin?: string;
	region?: string;
	/** Its organizations sit below the home nations'. */
	foreign?: boolean;
	/** The book its people belong to, when it is not the home one. */
	series?: string;
	/** The court its gods belong to, whatever their realm says. */
	court?: string;
}
const NO_NATION: Nation = { label: 'Other', color: '#8a8a94' };
/** A world need not name a nation it uses only once: an unknown one reads as "Other". */
export const KINGDOMS: Record<Person['kingdom'], Nation> = new Proxy((NATION_TABLE ?? {}) as Record<string, Nation>, {
	get: (table, id) => (typeof id === 'string' ? (table[id] ?? NO_NATION) : Reflect.get(table, id))
});

/** A page as the app holds it: what every entry file leaves for the app to work out. */
function finished(p: Person): Person {
	let next = p;
	const klass = cohortOf(p);
	if (klass) next = { ...next, cohort: klass };
	if (next.llmPrompt?.trim() && !next.prompt?.trim()) return { ...next, prompt: next.llmPrompt.trim() };
	if (next.prompt?.trim() && !next.llmPrompt?.trim()) return { ...next, llmPrompt: next.prompt.trim() };
	return next;
}

/**
 * Portrait `look` pinned for a group roster (Chunchu’s visit seats).
 * Wiki detail and group montages pass this into `avatarOf`.
 */
export const GROUP_LOOKS: Record<string, Readonly<Record<string, string>>> = LOOKS;

/** Portrait stage pinned for a person inside a named ensemble, if any. */
export function groupLookOf(groupId: string, personId: string): string | undefined {
	return GROUP_LOOKS[groupId]?.[personId];
}

/**
 * Canonical member order for named ensembles (wiki Members grid + card montage).
 * Membership comes from each member's `groups`; a group with no roster keeps importance sort.
 */
export const GROUP_ROSTERS: Record<string, readonly string[]> = ROSTERS;

/** A distinct hue per profile, used for avatars, chips and the panel accent. */
const COLOR: Record<string, string> = HUES;

/** Era / generation tags of this world. `when`: alive in the story's present, or only looked back on. */
export const ERA_TAG_META: Record<string, { label: string; hint: string; when?: 'present' | 'past' }> = ERA_TABLE ?? {};

export const ERA_TAG_IDS = Object.keys(ERA_TAG_META);

/**
 * Yearly classes of one order (`wiki/config.json` → cohorts): class n = entry year − `epoch`.
 * A named class pins its members to a room their own entry year would not give.
 */
interface CohortSpec {
	/** The organization whose members come in classes. */
	org: string;
	epoch: number;
	/** The first class, by its own name. */
	first?: { label: string; korean?: string };
	/** `{n}` is the class number; Korean spells it out. */
	label: string;
	korean?: string;
	colors?: Record<string, string>;
	fallbackColors?: string[];
	named?: { id: string; year: number; initiated?: number; members: string[] }[];
}
const COHORT: CohortSpec | undefined = COHORTS;
/** The organization whose members come in yearly classes, if this world has one. */
export const COHORT_ORG = COHORT?.org;

const SINO_ONES = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'] as const;

function sinoKoreanNumeral(n: number): string {
	if (!Number.isInteger(n) || n < 1 || n > 99) return String(n);
	if (n < 10) return SINO_ONES[n];
	const tens = Math.floor(n / 10);
	const ones = n % 10;
	const tenPart = tens === 1 ? '십' : `${SINO_ONES[tens]}십`;
	return ones === 0 ? tenPart : `${tenPart}${SINO_ONES[ones]}`;
}

const cohortNumber = (entryYear: number): number => entryYear - (COHORT?.epoch ?? 0);

const cohortLabel = (index: number): string =>
	index === 1 && COHORT?.first ? COHORT.first.label : (COHORT?.label ?? 'Class {n}').replace('{n}', String(index));

const cohortKorean = (index: number): string =>
	index === 1 && COHORT?.first?.korean ? COHORT.first.korean : (COHORT?.korean ?? '{n}').replace('{n}', sinoKoreanNumeral(index));

const COHORT_FALLBACK = COHORT?.fallbackColors?.length ? COHORT.fallbackColors : ['#8a7355'];

/** Chip color by class number: the class's own, else the fallbacks in turn (occupied years only). */
export function cohortColorByNumber(index: number): string {
	const pinned = COHORT?.colors?.[index];
	if (pinned) return pinned;
	if (!Number.isFinite(index) || index < 1) return COHORT_FALLBACK[0];
	return COHORT_FALLBACK[Math.max(0, index - 2) % COHORT_FALLBACK.length];
}

export interface NamedCohort {
	id: string;
	label: string;
	korean?: string;
	color: string;
	/** Entry year. */
	year: number;
	initiated?: number;
	members: string[];
}

function namedCohort(c: Omit<NamedCohort, 'label' | 'korean' | 'color'>): NamedCohort {
	const index = cohortNumber(c.year);
	return {
		...c,
		initiated: c.initiated ?? c.year,
		label: cohortLabel(index),
		korean: cohortKorean(index),
		color: cohortColorByNumber(index)
	};
}

/** Occupied named rooms only — do not enumerate empty yearly classes. */
export const NAMED_COHORTS: NamedCohort[] = (COHORT?.named ?? []).map(namedCohort);

const NEVER_IN_A_COHORT = new Set<NonNullable<Person['entity']>>([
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

function isInCohortOrg(p: Person): boolean {
	if (p.entity && NEVER_IN_A_COHORT.has(p.entity)) return false;
	if (!COHORT_ORG) return false;
	return p.orgs?.includes(COHORT_ORG) === true || p.career?.some((c) => c.org === COHORT_ORG) === true;
}

function classFromYear(year: number): { id: string; label: string; korean: string; color: string } {
	const index = cohortNumber(year);
	return {
		id: String(year),
		label: cohortLabel(index),
		korean: cohortKorean(index),
		color: cohortColorByNumber(index)
	};
}

function cohortEntryYear(p: Person): number | undefined {
	return p.career?.find((c) => c.org === COHORT_ORG && c.from != null)?.from;
}

export type CohortRef = {
	id: string;
	label: string;
	korean?: string;
	initiated?: number;
	color: string;
};

function colorOfKlass(klass: { id: string; color?: string }): string {
	if (klass.color) return klass.color;
	const named = NAMED_COHORTS.find((c) => c.id === klass.id);
	if (named?.color) return named.color;
	const year = named?.year ?? parseInt(klass.id, 10);
	if (Number.isFinite(year)) return cohortColorByNumber(cohortNumber(year));
	return cohortColorByNumber(1);
}

/** Named class first, then a yearly room from the year their career there starts (occupied years only). */
export function cohortOf(p: Person): CohortRef | undefined {
	if (p.cohort) {
		return p.cohort.color
			? (p.cohort as CohortRef)
			: { ...p.cohort, color: colorOfKlass(p.cohort) };
	}
	if (!isInCohortOrg(p)) return undefined;
	const named = NAMED_COHORTS.find((c) => c.members.includes(p.id));
	if (named) {
		return {
			id: named.id,
			label: named.label,
			korean: named.korean,
			initiated: named.initiated,
			color: named.color
		};
	}
	const year = cohortEntryYear(p);
	if (year == null) return undefined;
	return classFromYear(year);
}

/** Chip colour for a member’s class — stable across wiki cards and PersonLayer. */
export function cohortColor(p: Person): string | undefined {
	const klass = p.cohort ?? cohortOf(p);
	return klass ? colorOfKlass(klass) : undefined;
}

export type CohortGroup = {
	id: string;
	label: string;
	korean?: string;
	initiated?: number;
	color?: string;
	members: Person[];
};

function classSortKey(id: string): number {
	const named = NAMED_COHORTS.find((c) => c.id === id);
	if (named) return named.year;
	const year = parseInt(id, 10);
	return Number.isFinite(year) ? year : Number.POSITIVE_INFINITY;
}

/** Wiki roster: oldest class first; within a class, oldest member first (seniority). */
export function groupByCohort(members: Person[]): CohortGroup[] {
	const buckets = new Map<string, CohortGroup>();
	for (const m of members) {
		const klass = m.cohort ?? cohortOf(m);
		const id = klass?.id ?? '_none';
		const named = NAMED_COHORTS.find((c) => c.id === id);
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
		const named = NAMED_COHORTS.find((c) => c.id === g.id);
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
export function sortByCohort(members: Person[]): Person[] {
	return groupByCohort(members).flatMap((g) => g.members);
}

const WRITTEN: Person[] = WORLD_ENTRIES ?? [];
const written = new Set(WRITTEN.map((p) => p.id));

/**
 * Every wiki page: the ones the world wrote (`wiki/entries`), then the ones the app draws from its
 * other parts (map places, battles, the economy, tombs), all in the world's own order. A place that
 * already has a page of its own keeps that page.
 */
export const PROFILES: Person[] = inOrder<Person>(
	[...WRITTEN, ...PLACE_PROFILES.filter((place) => !written.has(place.id)), ...EVENT_PROFILES, ...ECONOMY_PROFILES, ...TOMB_PROFILES],
	WORLD_ORDER
).map(finished);

/** Mortals and gods. */
export const PEOPLE: Person[] = PROFILES.filter((p) => !p.entity || p.entity === 'god');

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

/** Native spoken language for subtitle dialogue, by nation. */
export type SpeechLang = 'zh' | 'ja';

export function speechLangOf(p: Person | undefined | null): SpeechLang | null {
	return (p && KINGDOMS[p.kingdom].speech) || null;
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

/** The relationship chart already carries a gender for everyone it plots. */
const CHART_GENDER = new Map(((WORLD_CHART ?? []) as { id: string; gender: 'm' | 'f' }[]).map((n) => [n.id, n.gender]));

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

/** A nation's older king-words, and "Nth sovereign", which annals use instead of "King". */
const REIGN_WORD = new RegExp(`\\b(?:${['sovereign', ...((REIGN_WORDS ?? []) as string[])].join('|')})\\b`, 'i');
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
const REGNAL: Record<string, number> = SEATS;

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

/** The rulers of the realms. */
const CHIEF_GODS = new Set(Object.keys(CHIEFS));

/** The square frame: a sitting monarch, or one of the three chief gods. */
export function wearsSquare(p: Person, year?: number | null, look?: string | null): boolean {
	return CHIEF_GODS.has(p.id) || isMonarch(p, year, look);
}

/** One of the chief gods, who keep a realm. Their profile ring glows. */
export function isRealmGod(p: Person): boolean {
	return CHIEF_GODS.has(p.id);
}

/** A god's realm; the ring takes its color. */
export type GodDomain = string;

const GOD_RING: Partial<Record<GodDomain, string>> = GOD_RINGS ?? {};

const GOD_DOMAIN: Record<string, GodDomain> = DOMAINS;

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
 * Pass `seed` (e.g. the spoken line) so a chorus with several `faces` cycles them
 * instead of always showing the same one. Pass `year` to pick a stage portrait.
 */
export function avatarOf(
	p: Person,
	seed?: string,
	year?: number | null,
	look?: string | null
): string | null {
	const faces = (FACES as Record<string, string[]>)[p.id];
	if (faces?.length) return staticAsset(faces[seed ? hashPick(seed, faces.length) : 0]);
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
/** Ids a page used to have, or that folded into another page (`wiki/redirects.json`). */
for (const [old, id] of Object.entries((REDIRECTS ?? {}) as Record<string, string>)) {
	const now = byId.get(id);
	if (now) byId.set(old, now);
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
