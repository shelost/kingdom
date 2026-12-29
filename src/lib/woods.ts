/**
 * The woods the map draws as trees: only the ones that matter to the story or the land, each named.
 * The rest of the peninsula's forest stays paint (Natural's cover). Heewon's call, 2026-12-09: trees
 * where a wood is significant, not over every hill.
 *
 * `r` is the wood's reach in degrees (about 0.01° ≈ 1 km), `count` how many trees stand for it,
 * `m` its ground height in metres (for the season's snow).
 */
import type { Sure } from '$lib/mapFeatures';
import DATA from '$world/map/woods';

export type Wood = {
	id: string;
	en: string;
	ko: string;
	lon: number;
	lat: number;
	r: number;
	count: number;
	/** broadleaf, conifer, or both */
	kind: 'broad' | 'pine' | 'mixed';
	m: number;
	sure: Sure;
	note: string;
};

export const WOODS: Wood[] = DATA?.woods ?? [];
