/**
 * The map's kingdom stats (Heewon, 2026-12-09: "like a video game"): one card per realm for the year
 * on the timeline, with its army, its people, its land and what the Economic layer gives it.
 *
 * What is real, per figure (`sure`):
 *   - RECORD: Goguryeo at its fall, 176 castles and 697,000 households; Baekje at its fall, 200 castles
 *     and 760,000 households (Old Book of Tang, Samguk Sagi). Silla's army of 50,000 under Yushin in 660
 *     and Tang's 130,000 under Su Dingfang (Samguk Sagi). Goguryeo's relief army of 150,000 at Ansi in
 *     645 (Old Book of Tang). Yamato's 27,000 sent to Baekje in 663 (Nihon shoki).
 *   - APPROX: a realm's whole army is never counted in the record; these are the chronicle's estimates
 *     from the field armies named, the household counts and modern readings.
 * Population comes from `population.ts`, land from the map's own border sites, and resources, ports and
 * workshops from the Economic layer, so the stats move with the timeline.
 */
import { BORDER_SITES, holderAt, holderOfPoint, mapColor, polityName, project, type PolityId } from '$lib/borders';
import { CRAFTS, HUBS, PORTS, SIGNATURE, RESOURCE, type ResourceKind } from '$lib/economy';
import { DEFENCE_LINES } from '$lib/defenceLines';
import { populationTotal } from '$lib/population';
import { realmRuler, samhanKing } from '$lib/realmRulers';
import DATA from '$world/map/realm-stats';

export type StatSure = 'record' | 'approx';
export type Figure = { n: number; sure: StatSure; note: string };

type Era = { from: number; to: number; troops?: Figure; castles?: Figure; households?: Figure };

const ERAS: Partial<Record<PolityId, Era[]>> = DATA?.eras ?? {};

/** The realms the stats show: the Korean kingdoms first, then the two foreign powers (Heewon, 2026-12-09). */
export const STAT_REALMS: PolityId[] = DATA?.realms ?? [];

export const FOREIGN: PolityId[] = DATA?.foreign ?? [];

/** Ports belong to these map sides. */
const PORT_SIDE: Partial<Record<PolityId, string>> = DATA?.portSide ?? {};

export interface RealmStats {
	id: PolityId;
	en: string;
	ko: string;
	color: string;
	ruler: { en: string; ko: string } | null;
	troops: Figure | null;
	castles: Figure | null;
	/** Every realm has both, so they compare: a record where the histories give one, else an estimate. */
	households: Figure | null;
	people: Figure | null;
	/** The border sites it holds this year: its share of the map's land. */
	land: number;
	resources: { kind: ResourceKind; count: number; signature: boolean }[];
	ports: number;
	workshops: number;
	lines: number;
}

/**
 * Registered households where the histories give them for a realm with no era entry above. RECORD:
 * Sui's register of 609, 8,907,546 households (Book of Sui); Tang's of 639, 3,041,871 households and
 * 12,351,681 people (Old Book of Tang, Geography); Tang's of 755, 8,914,709 households (Old Book of Tang).
 * The registers missed many: the true count is put far higher.
 */
const REGISTERS: Partial<Record<PolityId, { from: number; to: number; n: number; note: string }[]>> = DATA?.registers ?? {};
/** People to a household, for turning one count into the other (a common reading; itself an estimate). */
const PER_HOUSE = 5;

export function realmStats(year: number): RealmStats[] {
	const out: RealmStats[] = [];
	for (const id of STAT_REALMS) {
		const land = BORDER_SITES.filter((s) => holderAt(s, year).polity === id).length;
		if (!land) continue;
		const era = ERAS[id]?.find((e) => year >= e.from && year <= e.to);
		const tally = new Map<ResourceKind, number>();
		for (const h of HUBS) {
			if (year < h.from || year > h.to) continue;
			if ((holderOfPoint(...project(h.lon, h.lat), year) ?? h.side) !== id) continue;
			tally.set(h.kind, (tally.get(h.kind) ?? 0) + 1);
		}
		const sig = SIGNATURE[id] ?? [];
		const name = polityName(id, year);
		const total = populationTotal(id, year);
		const reg = REGISTERS[id]?.find((e) => year >= e.from && year <= e.to);
		const households: Figure | null =
			era?.households ?? (reg ? { n: reg.n, sure: 'record', note: reg.note } : total ? { n: Math.round(total / PER_HOUSE), sure: 'approx', note: `Estimate: the people at ${PER_HOUSE} to a household.` } : null);
		const people: Figure | null = total
			? {
					n: total,
					sure: 'approx',
					note: era?.households ? `Estimate from the recorded ${era.households.n.toLocaleString('en')} households at ${PER_HOUSE} to a household.` : id === 'china' ? 'Modern estimate of the true number; the registers counted far fewer.' : 'The chronicle’s estimate.'
				}
			: null;
		const r = samhanKing(id, year) ?? (id === 'china' ? realmRuler('hwa', year) : id === 'wa' ? realmRuler('wa', year) : null);
		out.push({
			id,
			en: name.label,
			ko: name.korean,
			color: mapColor(id, 'near'),
			ruler: r ? { en: r.en, ko: r.ko } : null,
			troops: era?.troops ?? null,
			castles: era?.castles ?? null,
			households,
			people,
			land,
			resources: [...tally].map(([kind, count]) => ({ kind, count, signature: sig.includes(kind) })).sort((a, b) => +b.signature - +a.signature || b.count - a.count),
			ports: PORTS.filter((p) => p.side === PORT_SIDE[id] && year >= p.from && year <= p.to).length,
			workshops: CRAFTS.filter((c) => c.side === id && year >= c.from && year <= c.to).length,
			lines: DEFENCE_LINES.filter((d) => d.side === id && year >= d.from && year <= d.to).length
		});
	}
	return out;
}

export { RESOURCE };
