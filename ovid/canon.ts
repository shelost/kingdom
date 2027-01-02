/**
 * What a picture of this world must keep, as one table: the kits every picture shares
 * (`look/canon.json`) with each page's own `## Drawing` put back in its place.
 */
import type { Json } from './world.ts';

type Drawn = { id: string; entity?: string; kind?: string };

/** `drawing`: `wiki/drawing` and `map/drawing`, by id. */
export function canonOf(kit: Json, drawing: { pages?: Record<string, Json>; places?: Record<string, Json> }, pages: Drawn[], places: Drawn[]): Record<string, Json> {
	const out: Record<string, Json> = { ...kit };
	for (const shelf of ['characters', 'animals', 'objects', 'places', 'rooms']) out[shelf] = { ...kit?.[shelf] };
	const put = (shelf: string, id: string, v: Json) => v !== undefined && (out[shelf][id] = v);
	for (const p of pages) {
		if (p.id.startsWith('animal-')) put('animals', p.id.slice(7), drawing.pages?.[p.id]);
		else put([undefined, 'god', 'animal'].includes(p.entity) ? 'characters' : 'objects', p.id, drawing.pages?.[p.id]);
	}
	for (const p of places) put(p.kind === 'room' ? 'rooms' : 'places', p.id, drawing.places?.[p.id]);
	return out;
}
