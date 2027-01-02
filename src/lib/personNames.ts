/**
 * Every name a person goes by, for the wiki's Names section (canon, Heewon, 2026-12-16).
 *
 * Each row has a kind (a personal name, a title, or an epithet), the language or faith it
 * comes from, and whether it is in the record, in legend, or ours. Hand-written rows live
 * here; everyone else gets rows built from `people.ts` (see `namesOf`).
 * The rules: docs/brain/world/names-and-their-layers.md.
 */
import WORLD_MEMBERS from '$world/wiki/members';
import WORLD_NAMES from '$world/wiki/names';
import { GIVEN } from '$lib/givenNames';
import { epithetsOf, rowsOf } from '$lib/epithets';
import type { Person } from '$lib/people';

/** What a name is for. Names, titles and epithets are drawn as three groups. */
export type NameKind =
	| 'name'
	| 'birth'
	| 'childhood'
	| 'courtesy'
	| 'religious'
	| 'alias'
	| 'regnal'
	| 'posthumous'
	| 'temple'
	| 'title'
	| 'epithet';

export type NameGroup = 'name' | 'title' | 'epithet';

/** Label, group, Material Symbols icon and colour for each kind. */
export const KIND: Record<NameKind, { en: string; ko: string; group: NameGroup; icon: string; color: string }> = {
	name: { en: 'Name', ko: '이름', group: 'name', icon: 'person', color: '#c9b48a' },
	birth: { en: 'Birth name', ko: '본명', group: 'name', icon: 'person', color: '#e0b04f' },
	childhood: { en: 'Childhood name', ko: '아명', group: 'name', icon: 'child_care', color: '#e8926b' },
	courtesy: { en: 'Chosen name', ko: '자 · 스스로 지은 이름', group: 'name', icon: 'stylus_note', color: '#5fb3a1' },
	religious: { en: 'Religious name', ko: '법명', group: 'name', icon: 'self_improvement', color: '#e3a33b' },
	alias: { en: 'Other name', ko: '다른 이름', group: 'name', icon: 'translate', color: '#8aa3c7' },
	regnal: { en: 'Reign title', ko: '왕호', group: 'title', icon: 'crown', color: '#b48ce0' },
	posthumous: { en: 'Posthumous title', ko: '시호', group: 'title', icon: 'deceased', color: '#9a8fb8' },
	temple: { en: 'Temple name', ko: '묘호', group: 'title', icon: 'account_balance', color: '#c76f6f' },
	title: { en: 'Title', ko: '칭호', group: 'title', icon: 'military_tech', color: '#6f9fd0' },
	epithet: { en: 'Epithet', ko: '별명', group: 'epithet', icon: 'format_quote', color: '#d97aa6' }
};

export const GROUP_LABEL: Record<NameGroup, { en: string; ko: string }> = {
	name: { en: 'Names', ko: '이름' },
	title: { en: 'Titles', ko: '칭호' },
	epithet: { en: 'Epithets', ko: '별명' }
};

/** Where the name comes from: a language, or a faith. */
export type NameOrigin =
	| 'native'
	| 'hanja'
	| 'sound'
	| 'sinic'
	| 'buddhist'
	| 'confucian'
	| 'daoist'
	| 'japanese'
	| 'chinese'
	| 'turkic';

/** Faiths draw their crest; languages draw one Stele character. */
export const ORIGIN: Record<NameOrigin, { en: string; ko: string; crest?: string; glyph?: string }> = {
	native: { en: 'Korean', ko: '고유어', crest: '/crest_musok.svg' },
	hanja: { en: 'Hanja', ko: '한자' , glyph: '字' },
	sound: { en: 'Hanja for sound', ko: '음차', glyph: '音' },
	sinic: { en: 'Chinese-style', ko: '한식', glyph: '漢' },
	buddhist: { en: 'Buddhist', ko: '불교', crest: '/crest_buddhism.svg' },
	confucian: { en: 'Confucian', ko: '유교', crest: '/crest_confucianism.svg' },
	daoist: { en: 'Daoist', ko: '도교', crest: '/crest_daoism.svg' },
	japanese: { en: 'Japanese', ko: '왜', glyph: '和' },
	chinese: { en: 'Chinese', ko: '중국', glyph: '漢' },
	turkic: { en: 'Turkic', ko: '돌궐', glyph: '突' }
};

/** Record, legend, a scholar's reading, a late genealogy or folk list, or ours. */
export type NameTruth = 'record' | 'legend' | 'reading' | 'late' | 'invention';

/** Each truth is a seal by the name. Record is the solid one. */
export const TRUTH: Record<NameTruth, { en: string; ko: string; seal: string }> = {
	record: { en: 'In the record', ko: '기록', seal: '記' },
	legend: { en: 'Legend', ko: '전승', seal: '傳' },
	reading: { en: 'A scholar’s reading', ko: '해석', seal: '解' },
	late: { en: 'Late tradition', ko: '후대 전승', seal: '後' },
	invention: { en: 'Ours', ko: '창작', seal: '創' }
};

/** How sure an origin is. Beyond the truths of a name: what the characters say, and not known. */
export type EtymologyTruth = NameTruth | 'characters' | 'unknown';

/**
 * Where a name comes from, in one short line (Heewon, 2027-01-02: every name has one). The name
 * can be in the record while its origin is only a scholar's reading, so it carries its own truth
 * and source. Data: the entry's own page
 * (`## Where the name comes from`). Rules and sources:
 * docs/brain/world/name-origins.md.
 */
export interface NameEtymology {
	en: string;
	ko: string;
	truth: EtymologyTruth;
	source?: string;
	sourceKo?: string;
	/** Kept in the data, out of the profile. */
	hidden?: boolean;
}

/** Seals an origin can carry that a name cannot. */
export const ORIGIN_TRUTH: Record<EtymologyTruth, { en: string; ko: string; seal: string }> = {
	...TRUTH,
	characters: { en: 'What the characters say', ko: '글자의 뜻', seal: '字' },
	unknown: { en: 'Origin not recorded', ko: '유래 미상', seal: '未' }
};

/* The lines are prose only an open profile shows, so the browser gets them with the rest of it
   ($lib/peopleDetail); the server hands them over as it starts (src/hooks.server.ts). */
let origins: Record<string, NameEtymology> = {};
export function setNameOrigins(data: Record<string, NameEtymology>): void {
	origins = data;
}
export function originOf(id: string): NameEtymology | undefined {
	const o = origins[id];
	return o && !o.hidden ? o : undefined;
}

export interface PersonName {
	kind: NameKind;
	/** Where the name comes from. `namesOf` puts the entry's own line on its first name. */
	etymology?: NameEtymology;
	/** Overrides the kind's label: "Court name", "Geumgwan Gaya". */
	label?: string;
	labelKo?: string;
	/** Romanized: Korean names in the house spelling, foreign ones in their own reading. */
	name: string;
	/**
	 * Hangul. A Japanese name is spelled as it sounds in Japanese (아베노 히라후, Heewon,
	 * 2027-01-02); a Chinese one keeps the Korean reading of its hanja (이세민).
	 */
	korean?: string;
	/** A Japanese name's characters read the Korean way (아배비라부). Kept for reference, never shown. */
	sinoKorean?: string;
	hanja?: string;
	/** A foreign name's native reading in its own script (kana), when it helps. */
	native?: string;
	meaning?: string;
	meaningKo?: string;
	origin?: NameOrigin;
	/** Who gave it, in one short sentence. */
	from?: string;
	fromKo?: string;
	truth?: NameTruth;
	/** The source, short: "Samguk Yusa". */
	source?: string;
	sourceKo?: string;
	/** What is record and what is ours, when the row mixes them. */
	note?: string;
	noteKo?: string;
	/** The name's own wiki entry: the name links there. */
	id?: string;
	/** Revealed late in the story: hidden until the reader asks. */
	spoiler?: boolean;
	/** Kept in the data and for search; never drawn on the profile. */
	hidden?: boolean;
}

/** Every row of a name proper, by entry id, from the entry's own page (`## Names`). */
export const PERSON_NAMES: Record<string, PersonName[]> = rowsOf(WORLD_NAMES, (r) => r.kind !== 'epithet');

/** Groups: one row per member (`## Members`), for founding circles whose members mostly have no entry of their own. */
export const GROUP_NAMES: Record<string, PersonName[]> = WORLD_MEMBERS ?? {};

const ROYAL = /^(King|Queen|Emperor|Empress|Grand King)\b/;

/** Rows for a person or group: hand-written if there are any, else built from `people.ts`. */
export function namesOf(p: Person): PersonName[] {
	const epithets = epithetsOf(p);
	const hand = PERSON_NAMES[p.id] ?? GROUP_NAMES[p.id];
	if (hand) return withOrigin(p.id, [...hand.filter((r) => !r.hidden), ...epithets]);
	if (p.entity != null && p.entity !== 'god') return [];
	const rows: PersonName[] = [];
	const seen = new Set<string>();
	const push = (r: PersonName) => {
		const key = (r.korean ?? r.name).replace(/\s+/g, '');
		if (seen.has(key)) return;
		seen.add(key);
		rows.push(r);
	};
	const given = GIVEN[p.id];
	if (given) push({ kind: 'birth', name: given.english, korean: given.korean, hanja: given.hanja });
	const named = (n: string, korean?: string, hanja?: string) =>
		push({ kind: ROYAL.test(n) ? 'regnal' : given ? 'alias' : 'name', name: n, korean, hanja });
	for (const s of p.stages ?? []) if (s.name && !s.lookOnly) named(s.name, s.korean, s.hanja);
	named(p.name, p.korean, p.hanja);
	for (const r of epithets) push(r);
	/* One bare name repeats the heading above it; with an origin it has something to say. */
	return rows.length > 1 || originOf(p.id) ? withOrigin(p.id, rows) : [];
}

/** The entry's origin line goes on its first name: the birth name where there is one. */
function withOrigin(id: string, rows: PersonName[]): PersonName[] {
	const etymology = originOf(id);
	if (!etymology || GROUP_NAMES[id]) return rows;
	const at = Math.max(0, rows.findIndex((r) => KIND[r.kind].group === 'name' && !r.spoiler));
	return rows.map((r, i) => (i === at ? { ...r, etymology } : r));
}
