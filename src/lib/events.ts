/**
 * Military offensives. The wiki Events shelf and `/events` both read this list,
 * so a change to a battle shows up in both places.
 */
import type { Person } from '$lib/people';
import EVENTS from '$world/wiki/events';

export type SideId = string;

export type WarId = string;

export type SideMeta = {
	id: SideId;
	label: string;
	/** As it reads on a chip. */
	short: string;
	ko: string;
	/** The nation whose color and flag it takes. */
	nation: string;
	wikiId: string;
};

/** Who fights: `wiki/events.json` → sides. */
export const SIDES: Record<SideId, SideMeta> = Object.fromEntries(
	Object.entries((EVENTS?.sides ?? {}) as Record<string, Omit<SideMeta, 'id' | 'wikiId'> & { page: string }>).map(([id, { page, ...s }]) => [
		id,
		{ ...s, id, wikiId: page }
	])
);

export type War = { id: WarId; phase: number; title: string; ko: string; years: string };

export const WARS: War[] = EVENTS?.wars ?? [];

export type Commander = { name: string; side: SideId; personId?: string };

export type Force = { side: SideId; count: string; countKo?: string };

export type Battle = {
	id: string;
	war: WarId;
	/** Order inside the war, as the record numbers them. */
	n: number;
	title: string;
	when: string;
	year: number;
	/** 1–12. Spring is 3. */
	month: number;
	/** Korean date when `when` is not a single month. */
	whenKo?: string;
	/** Weight out of 5. */
	scale: 1 | 2 | 3 | 4 | 5;
	attackers: SideId[];
	defenders: SideId[];
	/** Absent when the record does not name a winner. */
	victor: SideId[] | null;
	matchup: string;
	summary: string;
	beats: string[];
	commanders: Commander[];
	numbers: Force[];
	/** The ground, where the story names it in its own words or the map has it. */
	place?: { id?: string; en?: string; ko?: string; thumb?: string };
	/** Chronicle episodes that stage this clash. Titles match the story's. */
	episodes?: { title: string; ko: string }[];
	/** Set when the title does not say how it was fought. */
	mark?: NonNullable<Person['event']>['mark'];
};

export const BATTLES: Battle[] = EVENTS?.battles ?? [];

const WAR_BY_ID = new Map(WARS.map((war) => [war.id, war]));

export function warOf(id: WarId): War {
	const war = WAR_BY_ID.get(id);
	if (!war) throw new Error(`unknown war ${id}`);
	return war;
}

export function sideLabel(id: SideId, lang: 'en' | 'ko' = 'en'): string {
	return lang === 'ko' ? SIDES[id].ko : SIDES[id].short;
}

export function involves(battle: Battle, side: SideId): boolean {
	return battle.attackers.includes(side) || battle.defenders.includes(side) || battle.victor?.includes(side) === true;
}

export type EventSection = { key: string; title: string; years: string; battles: Battle[] };

/** Category keeps each war together, in the record’s own order. Chronological is one dated list. */
export function eventSections(
	battles: Battle[],
	sort: 'category' | 'year'
): EventSection[] {
	if (sort === 'year') {
		const ordered = [...battles].sort((a, b) => a.year - b.year || a.month - b.month || a.n - b.n);
		return ordered.length ? [{ key: 'year', title: 'Chronological', years: '', battles: ordered }] : [];
	}
	return WARS.map((war) => ({
		key: war.id,
		title: `Phase ${war.phase}: ${war.title}`,
		years: war.years,
		battles: battles.filter((battle) => battle.war === war.id).sort((a, b) => a.n - b.n)
	})).filter((section) => section.battles.length > 0);
}

export type TextRun = { text: string; href?: string; personId?: string };

function personFromHref(href: string | undefined): string | undefined {
	if (!href) return undefined;
	const id = href.split('id=')[1];
	if (!id || id.startsWith('nation-') || id.startsWith('event') || id === 'mohe') return undefined;
	return id;
}

const LINK_TOKENS: { text: string; href: string }[] = [...(EVENTS?.links ?? [])].sort((a, b) => b.text.length - a.text.length);

function boundary(text: string, index: number): boolean {
	if (index === 0) return true;
	return !/[\p{L}\p{N}]/u.test(text[index - 1] ?? '');
}

/** Split prose so nation and character names become wiki links. */
export function linkRuns(text: string): TextRun[] {
	const runs: TextRun[] = [];
	let i = 0;
	let plain = '';
	const flush = () => {
		if (!plain) return;
		runs.push({ text: plain });
		plain = '';
	};
	while (i < text.length) {
		const hit = boundary(text, i) ? LINK_TOKENS.find((token) => text.startsWith(token.text, i)) : undefined;
		if (!hit) {
			plain += text[i];
			i += 1;
			continue;
		}
		flush();
		runs.push({ text: hit.text, href: hit.href, personId: personFromHref(hit.href) });
		i += hit.text.length;
	}
	flush();
	return runs;
}

/** Light prefix, heavy place, native line, and the episodes that stage it. */
export function battleFace(battle: Battle): {
	prefix: string;
	prefixKo: string;
	place: string;
	placeKo?: string;
	episodes: { title: string; ko: string }[];
} {
	const parts = eventNameParts(battle.title);
	const face = battle.place;
	return {
		prefix: parts.prefix,
		prefixKo: prefixKoOf(parts.prefix),
		place: face?.en ?? parts.place,
		placeKo: face?.ko,
		episodes: battle.episodes ?? []
	};
}

/** “Siege of” stays light. The place is the name. */
export function eventNameParts(title: string): { prefix: string; place: string } {
	const led = title.match(/^(.*?\b(?:of|at|on)\s+)(.+)$/i);
	if (led) return { prefix: led[1].trim(), place: led[2].trim() };
	const ordinal = title.match(/^(First|Second|Third)\s+(.+)$/);
	if (ordinal) return { prefix: ordinal[1], place: ordinal[2] };
	return { prefix: '', place: title };
}

function prefixKoOf(prefix: string): string {
	if (/second battle/i.test(prefix)) return '2차 전투';
	if (/second siege/i.test(prefix)) return '2차 공성';
	if (/first/i.test(prefix)) return '1차';
	if (/siege/i.test(prefix)) return '공성';
	if (/ambush/i.test(prefix)) return '매복';
	if (/raid/i.test(prefix)) return '습격';
	if (/battle/i.test(prefix)) return '전투';
	return '';
}

function markOf(battle: Battle): NonNullable<Person['event']>['mark'] {
	if (battle.mark) return battle.mark;
	if (/^ambush/i.test(battle.title)) return 'ambush';
	if (/^raid/i.test(battle.title)) return 'raid';
	if (/^siege/i.test(battle.title)) return 'siege';
	return 'field';
}

const sideKingdom = (id: SideId): Person['kingdom'] => SIDES[id]?.nation ?? id;

function nationsOf(ids: SideId[]): NonNullable<Person['event']>['nations'] {
	const seen = new Set<string>();
	const out: NonNullable<Person['event']>['nations'] = [];
	for (const id of ids) {
		const meta = SIDES[id];
		const key = `${sideKingdom(id)}:${meta.label}`;
		if (seen.has(key)) continue;
		seen.add(key);
		out.push({
			kingdom: sideKingdom(id),
			label: sideLabel(id),
			labelKo: meta.ko,
			wikiId: meta.wikiId
		});
	}
	return out;
}

function sideChips(
	ids: SideId[],
	battle: Battle
): NonNullable<Person['event']>['attackers'] {
	return ids.map((id) => {
		const meta = SIDES[id];
		const lead = battle.commanders.find((c) => c.side === id);
		return {
			side: id,
			kingdom: sideKingdom(id),
			label: sideLabel(id),
			labelKo: meta.ko,
			wikiId: meta.wikiId,
			won: battle.victor?.includes(id) === true,
			lead: lead ? { name: lead.name, personId: lead.personId } : undefined
		};
	});
}

function battlePerson(battle: Battle): Person {
	const parts = eventNameParts(battle.title);
	const face = battle.place?.en ? battle.place : undefined;
	const place = face?.en ?? parts.place;
	const home = sideKingdom(battle.defenders[0] ?? battle.attackers[0] ?? 'other');
	return {
		id: `event-${battle.id}`,
		name: face ? `${parts.prefix ? parts.prefix + ' ' : ''}${place}`.trim() : battle.title,
		korean: face?.ko,
		entity: 'event',
		kingdom: home,
		title: battle.when,
		tagline: battle.summary,
		arc: battle.beats.join(' '),
		born: battle.year,
		aliases: [battle.title, parts.place, place, face?.ko ?? '', ...battle.commanders.map((c) => c.name)].filter(Boolean),
		event: {
			kind: 'battle',
			prefix: parts.prefix,
			place,
			prefixKo: prefixKoOf(parts.prefix),
			placeKo: face?.ko,
			war: battle.war,
			when: battle.when,
			whenKo: whenLabel(battle, 'ko'),
			scale: battle.scale,
			placeId: battle.place?.id,
			thumb: face?.thumb,
			mark: markOf(battle),
			nations: nationsOf([...battle.attackers, ...battle.defenders]),
			attackers: sideChips(battle.attackers, battle),
			defenders: sideChips(battle.defenders, battle),
			episodes: battle.episodes,
			numbers: battle.numbers,
			commanders: battle.commanders
		}
	};
}

function commandersOf(battles: Battle[]): NonNullable<Person['event']>['commanders'] {
	const seen = new Set<string>();
	const out: NonNullable<Person['event']>['commanders'] = [];
	const ranked = [...battles.flatMap((b) => b.commanders)].sort((a, b) => (a.personId ? 0 : 1) - (b.personId ? 0 : 1));
	for (const commander of ranked) {
		const key = commander.personId ?? commander.name;
		if (seen.has(key)) continue;
		seen.add(key);
		out.push(commander);
		if (out.length >= 8) break;
	}
	return out;
}

function phasePerson(war: War): Person {
	const battles = BATTLES.filter((b) => b.war === war.id);
	const years = battles.map((b) => b.year);
	return {
		id: `event-${war.id}`,
		name: war.title,
		korean: war.ko,
		entity: 'event',
		kingdom: sideKingdom(battles[0]?.defenders[0] ?? battles[0]?.attackers[0] ?? 'other'),
		title: `Phase ${war.phase}`,
		tagline: war.years,
		born: years.length ? Math.min(...years) : undefined,
		died: years.length ? Math.max(...years) : undefined,
		aliases: [war.title, war.ko, `Phase ${war.phase}`],
		event: {
			kind: 'phase',
			prefix: `Phase ${war.phase}`,
			place: war.title,
			prefixKo: `${war.phase}단계`,
			placeKo: war.ko,
			war: war.id,
			when: war.years,
			nations: nationsOf(battles.flatMap((b) => [...b.attackers, ...b.defenders])),
			commanders: commandersOf(battles)
		}
	};
}

const BATTLE_BY_ID = new Map(BATTLES.map((battle) => [battle.id, battle]));

const KO_MONTH = ['', '1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];

/** English date, or the Korean month. Ranges use `whenKo`. */
export function whenLabel(battle: Battle, lang: 'en' | 'ko'): string {
	if (lang === 'en') return battle.when;
	if (battle.whenKo) return battle.whenKo;
	const month = KO_MONTH[battle.month];
	return month ? `${battle.year}년 ${month}` : String(battle.year);
}

/** Phase cards first, then year, month, and the record’s own order. */
export function compareEventProfiles(
	a: { id: string; born?: number; event?: { kind?: string } },
	b: { id: string; born?: number; event?: { kind?: string } }
): number {
	const aPhase = a.event?.kind !== 'battle';
	const bPhase = b.event?.kind !== 'battle';
	if (aPhase !== bPhase) return aPhase ? -1 : 1;
	const ba = BATTLE_BY_ID.get(a.id.replace(/^event-/, ''));
	const bb = BATTLE_BY_ID.get(b.id.replace(/^event-/, ''));
	return (
		(ba?.year ?? a.born ?? 0) - (bb?.year ?? b.born ?? 0) ||
		(ba?.month ?? 0) - (bb?.month ?? 0) ||
		(ba?.n ?? 0) - (bb?.n ?? 0)
	);
}

/** The whole war as one page above its phases, when the world gives it a name. */
type WarSet = {
	id: string;
	name: string;
	prefix: string;
	place: string;
	korean: string;
	nation: string;
	title: string;
	years: string;
	from: number;
	to: number;
	aliases: string[];
};
const WAR_SET: WarSet | undefined = EVENTS?.set;
const everySide = nationsOf(BATTLES.flatMap((b) => [...b.attackers, ...b.defenders]));

/** Wiki shelf: the five phases as one profile, then each front with its battles. */
export function eventShelf(
	entries: Person[],
	ko: boolean
): { key: string; title: string; subtitle: string; items: Person[] }[] {
	const out: { key: string; title: string; subtitle: string; items: Person[] }[] = [];
	const umbrella = entries.filter((p) => p.event?.kind === 'phases');
	if (umbrella.length) {
		out.push({
			key: 'five',
			title: (ko ? WAR_SET?.korean : WAR_SET?.name) ?? '',
			subtitle: WAR_SET?.years ?? '',
			items: umbrella
		});
	}
	for (const war of WARS) {
		const items = entries.filter((p) => p.event?.war === war.id);
		items.sort(compareEventProfiles);
		if (!items.length) continue;
		out.push({
			key: war.id,
			title: ko ? `${war.phase}단계 · ${war.ko}` : `Phase ${war.phase} · ${war.title}`,
			subtitle: war.years,
			items
		});
	}
	return out;
}

/** One profile per battle, one per phase, and the war as five phases. */
export const EVENT_PROFILES: Person[] = [
	...(WAR_SET
		? [
				{
					id: `event-${WAR_SET.id}`,
					name: WAR_SET.name,
					korean: WAR_SET.korean,
					entity: 'event' as const,
					kingdom: WAR_SET.nation,
					title: WAR_SET.title,
					tagline: WAR_SET.years,
					born: WAR_SET.from,
					died: WAR_SET.to,
					aliases: WAR_SET.aliases,
					event: {
						kind: 'phases' as const,
						prefix: WAR_SET.prefix,
						place: WAR_SET.place,
						prefixKo: '',
						placeKo: WAR_SET.korean,
						when: WAR_SET.years,
						nations: everySide,
						commanders: commandersOf(BATTLES).slice(0, 6)
					}
				}
			]
		: []),
	...WARS.map(phasePerson),
	...BATTLES.map(battlePerson)
];
