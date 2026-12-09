/**
 * Wiki profiles for the Economic layer's signs (Heewon, 2026-12-09: a click on any element opens its
 * profile). Each resource source, crafting hub, farmland and port without a chronicle place of its own
 * gets one, written from its own note, so the record / reading / invention marks travel with it.
 * Ids: `hub-<id>`, `craft-<id>`, `farm-<id>`, `port-<id>`.
 */
import { CRAFTS, FARMLANDS, HUBS, PORTS, RESOURCE } from '$lib/economy';
import type { Person } from '$lib/people';

type K = Person['kingdom'];
const KINGDOM: Record<string, K> = { silla: 'silla', baekje: 'baekje', goguryeo: 'goguryeo', gaya: 'gaya', buyeo: 'buyeo', tamna: 'tamla', tang: 'tang', yamato: 'yamato', dongye: 'other', south: 'other' };
const kingdom = (side: string): K => KINGDOM[side] ?? 'other';
const SURE: Record<string, string> = { record: 'Record', approx: 'A reading', story: 'The chronicle’s invention', invention: 'The chronicle’s invention' };

export const hubWiki = (id: string) => `hub-${id}`;
export const craftWiki = (id: string) => `craft-${id}`;
export const farmWiki = (id: string) => `farm-${id}`;
export const portWiki = (id: string) => `port-${id}`;

export const ECONOMY_PROFILES: Person[] = [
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
