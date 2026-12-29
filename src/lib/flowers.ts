/**
 * The flower shelf: pages with `entity: 'flower'`, in the three kinds a world can give them.
 * Their settings (`meta.scenes`) name the boards and words that find a flower in a still.
 */
import type { Person } from '$lib/people';
import FLOWER_PAGES from '$world/wiki/entries/flowers';
import ORDERS from '$world/wiki/by/order';

/** A chain that raises the dead, blooms that curse, and the one-life bloom. */
export type FlowerKind = 'revive' | 'curse' | 'life';

export interface FlowerDef {
	/** The page id without its `flower-`. */
	id: string;
	profileId: string;
	name: string;
	korean: string;
	/** Board in `/static` when one exists. */
	avatar?: string;
	color: string;
	kind: FlowerKind;
	title: string;
	tagline: string;
	nature: string;
	aliases?: string[];
	/** Order inside the chain, when the kind has one. */
	order?: number;
}

/** Every bloom the world names, in its own order. */
export const FLOWER_DEFS: FlowerDef[] = ((FLOWER_PAGES ?? []) as Person[]).map((p) => ({
	id: p.id.replace(/^flower-/, ''),
	profileId: p.id,
	name: p.name,
	korean: p.korean ?? '',
	avatar: p.avatar,
	color: p.color ?? '#ffffff',
	kind: flowerKindOf(p),
	title: p.title ?? '',
	tagline: p.tagline,
	nature: p.nature ?? '',
	aliases: p.aliases,
	order: (ORDERS as Record<string, number>)[p.id]
}));

export function flowerKindOf(p: Person): FlowerKind {
	return p.flowerKind ?? 'curse';
}
