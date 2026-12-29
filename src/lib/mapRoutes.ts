/**
 * Journeys and troop movements, drawn on story maps (`routes` on a map block)
 * as animated dotted arrows by MapExcerpt.
 *
 * Points are place ids from places.ts or raw [x, y] sheet coordinates (the
 * 595×842 space of /map.svg) for fords, sea lanes and off-map starts. Every
 * troop movement cites the record behind it in `source`; character journeys
 * rest on the story itself.
 */

import { PLACES } from '$lib/places';
import { KINGDOMS, type Person } from '$lib/people';
import type { Pt } from '$lib/mapPaths';
import DATA from '$world/map/routes';

export type RouteSide = Person['kingdom'] | 'sui';
export type RouteKind = 'journey' | 'attack' | 'retreat' | 'naval' | 'counter';

export type MapRoute = {
	id: string;
	label: string;
	ko?: string;
	year: number;
	side: RouteSide;
	kind: RouteKind;
	points: (string | Pt)[];
	/** overrides the side colour (a character's own hex for a personal journey) */
	color?: string;
	/** whose journey it is: the legend names the traveller instead of the side */
	who?: string;
	whoKo?: string;
	/** draw-in stagger: lower goes first */
	order?: number;
	/** crossed-swords marker at this place */
	battle?: string;
	/** which way a two-point route bows (default 1) */
	bend?: 1 | -1;
	note?: string;
	source?: string;
};

const SIDE_KO: Partial<Record<RouteSide, string>> = DATA?.sideKo ?? {};

const SUI = { label: 'the West', color: '#a16207' };

/** Map legends use the book's conceit: the continent is the West, the islands the East. */
export function routeSide(side: RouteSide): { label: string; ko: string; color: string } {
	if (side === 'sui') return { ...SUI, ko: SIDE_KO[side] ?? SUI.label };
	const k = KINGDOMS[side];
	if (side === 'tang') return { label: 'the West', ko: SIDE_KO[side] ?? 'the West', color: k.color };
	if (side === 'yamato') return { label: 'the East', ko: SIDE_KO[side] ?? 'the East', color: k.color };
	return { label: k.label, ko: SIDE_KO[side] ?? k.label, color: k.color };
}

/** Legend names and line style (dash pattern and width in screen px) per kind. */
export const ROUTE_KINDS: Record<RouteKind, { label: string; ko: string; dash: string; width: number }> = {
	attack: { label: 'Advance', ko: '진격로', dash: '9 5', width: 2.6 },
	counter: { label: 'Counterattack', ko: '반격로', dash: '9 5', width: 2.6 },
	naval: { label: 'By sea', ko: '해로', dash: '14 6', width: 2.4 },
	retreat: { label: 'Retreat', ko: '퇴각로', dash: '2 7', width: 2.2 },
	journey: { label: 'Journey', ko: '여정', dash: '0.1 6.5', width: 3.2 }
};

/** One full dash + gap: how far the dashes march per loop. */
export function dashPeriod(kind: RouteKind): number {
	return ROUTE_KINDS[kind].dash.split(' ').reduce((s, v) => s + Number(v), 0);
}

/** Personal journeys: the traveller's own colour (CHARACTER_COLORS) and legend name. */
const CHUNCHU = { color: '#D8258C', who: 'Chunchu', whoKo: '춘추' };
const JUMONG = { color: '#e8563f', who: 'Jumong', whoKo: '주몽' };

const ZZTJ = 'Zizhi Tongjian';
const SGSG = 'Samguk Sagi';

export const MAP_ROUTES: MapRoute[] = DATA?.routes ?? [];

export const ROUTE_BY_ID: Record<string, MapRoute> = Object.fromEntries(MAP_ROUTES.map((r) => [r.id, r]));

/** A route's points as sheet coordinates (unknown place ids are dropped). */
export function routePoints(route: MapRoute): Pt[] {
	return route.points.flatMap((p): Pt[] => {
		if (typeof p !== 'string') return [p];
		const place = PLACES[p];
		return place ? [[place.x, place.y]] : [];
	});
}

/** Every place a route names: its stops and its battle. */
export function routePlaceIds(route: MapRoute): string[] {
	const ids = route.points.filter((p): p is string => typeof p === 'string');
	return route.battle ? [...ids, route.battle] : ids;
}

/** The legend entry a route falls under: its traveller, else its side. */
export function routeLegendLabel(route: MapRoute, ko: boolean): string {
	if (route.who) return ko ? (route.whoKo ?? route.who) : route.who;
	const side = routeSide(route.side);
	return ko ? side.ko : side.label;
}

/** The colour a route is drawn in. */
export function routeColor(route: MapRoute): string {
	return route.color ?? routeSide(route.side).color;
}
