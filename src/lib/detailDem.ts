/**
 * The detail elevation bake (static/map-terrain-detail.bin over MAP_TERRAIN_DETAIL), fetched
 * once per page. The relief reads its heights; the cosmos paint reads its coast, so inside
 * those boxes the land in 3D is where the real land is, not where the hand-drawn sheet put it.
 */
import { MAP_TERRAIN_DETAIL } from '$lib/mapTerrain';

let loading: Promise<Int16Array | null> | null = null;

export function loadDetailDem(): Promise<Int16Array | null> {
	loading ??= fetch('/map-terrain-detail.bin')
		.then((r) => (r.ok ? r.arrayBuffer() : null))
		.then((b) => (b && b.byteLength === MAP_TERRAIN_DETAIL.length * 2 ? new Int16Array(b) : null))
		.catch(() => null);
	return loading;
}
