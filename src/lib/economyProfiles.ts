/**
 * Wiki profiles for the Economic layer's signs (Heewon, 2026-12-09: a click on any element opens its
 * profile). Each resource source, crafting hub, farmland and port without a chronicle place of its own
 * gets one, written from its own note, so the record / reading / invention marks travel with it.
 * Ids: `hub-<id>`, `craft-<id>`, `farm-<id>`, `port-<id>`.
 */
import { CRAFTS, FARMLANDS, HUBS, PORTS, RESOURCE, type ResourceKind } from '$lib/economy';
import { DISTRICTS } from '$lib/districts';
import type { Person } from '$lib/people';
import DATA from '$world/map/economy';

type K = Person['kingdom'];

const KINGDOM: Record<string, K> = DATA?.nationOf ?? {};
const kingdom = (side: string): K => KINGDOM[side] ?? 'other';
const SURE: Record<string, string> = { record: 'Record', approx: 'A reading', story: 'The chronicle’s invention', invention: 'The chronicle’s invention' };

export const hubWiki = (id: string) => `hub-${id}`;
export const craftWiki = (id: string) => `craft-${id}`;
export const farmWiki = (id: string) => `farm-${id}`;
export const portWiki = (id: string) => `port-${id}`;
/** The page of a kind of resource (iron, gold, timber...): what it was, where it came from, how sure we are. */
export const resourceWiki = (kind: ResourceKind) => `resource-${kind}`;

/**
 * What each resource was and why it mattered (Heewon, 2026-12-10: a profile for every resource as well as
 * every site). `real` is what the sources and the digs say; `ours` is what the chronicle adds, marked as
 * such. The sites that make each one are listed from `HUBS`, so the page never drifts from the map.
 */
const RESOURCE_TEXT: Record<ResourceKind, { real: string; ours: string }> = DATA?.resourceText ?? {};

const KIND_ORDER: ResourceKind[] = DATA?.resourceOrder ?? [];

export const ECONOMY_PROFILES: Person[] = [
	...KIND_ORDER.map(
		(k): Person => ({
			id: resourceWiki(k),
			name: RESOURCE[k].en,
			korean: RESOURCE[k].ko,
			title: 'Resource',
			entity: 'culture',
			kingdom: 'other',
			tagline: `${RESOURCE[k].goods.en}. Sources: ${HUBS.filter((h) => h.kind === k)
				.map((h) => h.en)
				.join(', ')}.`,
			arc: `${RESOURCE_TEXT[k].real}\n\nWhat is ours: ${RESOURCE_TEXT[k].ours}`,
			aliases: [RESOURCE[k].en, RESOURCE[k].ko, `${RESOURCE[k].en} resource`]
		})
	),
	/* the great houses' seats, which the map's floating plaques open (Heewon, 2026-12-10: clickable) */
	...DISTRICTS.filter((d) => d.clan).map(
		(d): Person => ({
			id: `seat-${d.id}`,
			name: `House ${d.en}`,
			korean: d.ko,
			title: 'Great house · seat',
			entity: 'place',
			kingdom: d.polity,
			tagline: `${d.hanja}: ${d.sure === 'record' ? 'a seat the record names' : d.sure === 'approx' ? 'a seat placed by reading the record' : 'a seat the chronicle invented'}.`,
			arc: d.note,
			aliases: [d.en, d.ko, d.hanja]
		})
	),
	...HUBS.map(
		(h): Person => ({
			id: hubWiki(h.id),
			name: h.en,
			korean: h.ko,
			title: `${RESOURCE[h.kind].en} · resource source`,
			entity: 'place',
			kingdom: kingdom(h.side),
			tagline: `${RESOURCE[h.kind].en}: ${RESOURCE[h.kind].goods.en}. ${SURE[h.sure] ?? ''}.`,
			arc: h.note,
			aliases: [h.en, h.ko]
		})
	),
	...CRAFTS.map(
		(c): Person => ({
			id: craftWiki(c.id),
			name: c.en,
			korean: c.ko,
			title: 'Crafting hub · royal workshop',
			entity: 'place',
			kingdom: kingdom(c.side),
			tagline: `Made here: ${c.makes.en}.`,
			arc: c.note,
			aliases: [c.en, c.ko]
		})
	),
	...FARMLANDS.map(
		(f): Person => ({
			id: farmWiki(f.id),
			name: f.en,
			korean: f.ko,
			title: f.great ? 'Great plain · farmland' : 'Farmland',
			entity: 'place',
			kingdom: kingdom(f.side),
			tagline: f.note,
			arc: f.note,
			aliases: [f.en, f.ko]
		})
	),
	...PORTS.filter((p) => !p.placeId).map(
		(p): Person => ({
			id: portWiki(p.id),
			name: p.en,
			korean: p.ko,
			title: p.rank === 1 ? 'Great harbour' : p.rank === 2 ? 'Harbour' : 'Landing',
			entity: 'place',
			kingdom: kingdom(p.side),
			tagline: p.note,
			arc: p.note,
			aliases: [p.en, p.ko]
		})
	)
];
