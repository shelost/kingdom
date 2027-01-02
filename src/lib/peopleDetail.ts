/**
 * Attaches the profile prose (vite-plugin-people-detail.ts) back onto the
 * profile objects: the literal ones in the exported lists and the finished ones
 * in `byId`, which `withProfileMeta` may have copied.
 *
 * Import it statically where the prose is read at load (quotes, life charts);
 * elsewhere go through `loadPeopleDetail()` in `$lib/peopleDetailState.svelte`.
 */
import detail from 'virtual:people/detail';
import NAME_ORIGINS from '$lib/data/name-origins.json';
import { LIFE_ARCS } from '$lib/lifeArcs';
import { byId, CLANS, CONCEPTS, GROUPS, NATIONS, PEOPLE, TRIBES, type Person } from '$lib/people';
import { peopleDetail } from '$lib/peopleDetailState.svelte';
import { setNameOrigins, type NameEtymology } from '$lib/personNames';

/** A life-arc journey (lifeArcs.ts) wins over the profile's own blurb, as in withProfileMeta. */
const JOURNEY_FIELDS = new Set(['arc', 'arcKo', 'lifeArc']);

const lists = [PEOPLE, TRIBES, CONCEPTS, GROUPS, CLANS, NATIONS];
const literal = new Map<string, Person>();
for (const list of lists) for (const p of list) literal.set(p.id, p);

for (const [id, fields] of Object.entries(detail as Record<string, Record<string, unknown>>)) {
	const targets = new Set([literal.get(id), byId.get(id)]);
	for (const target of targets) {
		if (!target) continue;
		const into = target as unknown as Record<string, unknown>;
		const finished = target === byId.get(id);
		for (const [key, value] of Object.entries(fields)) {
			if (finished && LIFE_ARCS[id] && JOURNEY_FIELDS.has(key)) continue;
			into[key] = value;
		}
	}
}

setNameOrigins(NAME_ORIGINS as Record<string, NameEtymology>);
peopleDetail.ready = true;
