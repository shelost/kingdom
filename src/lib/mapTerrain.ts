/**
 * The Samhan frame shared by the 2D and 3D maps: the peninsula window of the sheet (whose real
 * elevation scripts/bake-map-terrain.mjs bakes), the sheet → world-unit transform the 3D map
 * uses, and the flat map's paper colours. Pure maths with no imports, so the bake scripts can
 * import it too.
 *
 * World units: 50 sheet units = 1, x east, z south, y up.
 */

/** The peninsula window of the sheet and its bake grid: one sample per 2 sheet units. */
export const MAP_TERRAIN = { x: 45, y: 150, w: 460, h: 620, nx: 231, ny: 311 } as const;

/**
 * A finer bake over the peninsula itself, Jeju, Tsushima and Ulleung (lon 124–131, lat 33–43.2):
 * one sample per half sheet unit (~700 m), so a close view of an island shows its own mountain
 * (scripts/bake-map-terrain-fine.mjs → static/map-terrain-fine.bin).
 */
export const MAP_TERRAIN_FINE = { x: 180, y: 246, w: 296, h: 522, nx: 593, ny: 1045 } as const;

/** Sheet units per sample of the detail bakes (~125 m). */
const DETAIL_STEP = 0.06;
const detailBox = (id: string, x: number, y: number, w: number, h: number) => ({
	id,
	x,
	y,
	w,
	h,
	nx: Math.round(w / DETAIL_STEP) + 1,
	ny: Math.round(h / DETAIL_STEP) + 1,
	offset: 0
});

/**
 * Detail bakes for the places a close view lingers on, at ~125 m a sample from ~30 m tiles
 * (scripts/bake-map-terrain-fine.mjs → static/map-terrain-detail.bin, the boxes one after
 * another): Jeju with Halla's crater and its oreum, the three guardian mountains around
 * Surabol, Mt. Taebek and its lake, the large islands Geoje, Jindo and Ganghwa, and Ulleung. Each box
 * also holds the hand-drawn sheet's own island, which the paint replaces with this coast.
 */
export const MAP_TERRAIN_DETAIL = (() => {
	const boxes = [
		detailBox('jeju', 268, 731, 42, 34),
		detailBox('gyeongju', 378.4, 605.8, 31.6, 24.6),
		detailBox('paektu', 350, 295.6, 17.2, 13),
		detailBox('geoje', 367.6, 659, 15.2, 19),
		detailBox('jindo', 267.4, 684.2, 16.2, 14.4),
		detailBox('ganghwa', 278.4, 516.2, 13, 14.8),
		detailBox('ulleung', 460.5, 521.5, 12.5, 13)
	];
	let at = 0;
	for (const b of boxes) {
		b.offset = at;
		at += b.nx * b.ny;
	}
	return { boxes, length: at };
})();

/**
 * The close relief in tiles: the fine bake's window cut into squares of TILE sheet units, each
 * sampled every STEP sheet units (~280 m, from ~120 m terrain pixels), averaged rather than pulled
 * toward the peaks, so valleys stay valleys and a range keeps its real width
 * (scripts/bake-map-terrain-tiles.mjs → static/terrain/<i>_<j>.bin, Int16 metres, row-major from
 * the north-west, edges shared with the next tile). Only tiles that hold land are baked, and a
 * close view fetches just the ones under it. `static/terrain/index.json` lists them.
 */
export const MAP_TERRAIN_TILES = (() => {
	const TILE = 24;
	const STEP = 0.2;
	const n = Math.round(TILE / STEP) + 1;
	const f = MAP_TERRAIN_FINE;
	return {
		x: f.x,
		y: f.y,
		tile: TILE,
		step: STEP,
		/** Samples along a tile's side, its edges included. */
		n,
		cols: Math.ceil(f.w / TILE),
		rows: Math.ceil(f.h / TILE)
	};
})();

const UNIT = 50;

/**
 * The flat map's own colours: its paper land and sea, as the 2D sheet shows them
 * (dark theme: the inverted sheet at its 0.72 opacity over the page).
 */
export function mapPalette(light: boolean) {
	return light
		? { sea: '#d6e0f2', land: '#f3eadc', skirt: '#cfc6b6', river: '#4e96cc', wash: 0.5, ink: '#281e0f' }
		: { sea: '#10151f', land: '#24201d', skirt: '#141416', river: '#6aa8d4', wash: 0.56, ink: '#fffdf8' };
}
export type MapPalette = ReturnType<typeof mapPalette>;

/** Sheet point → world x/z (origin at the peninsula window's centre). */
export const toMapWorld = (x: number, y: number): [number, number] => [
	(x - MAP_TERRAIN.x - MAP_TERRAIN.w / 2) / UNIT,
	(y - MAP_TERRAIN.y - MAP_TERRAIN.h / 2) / UNIT
];

/** World x, z → sheet point: `toMapWorld` undone. */
export const fromMapWorld = (wx: number, wz: number): [number, number] => [
	wx * UNIT + MAP_TERRAIN.x + MAP_TERRAIN.w / 2,
	wz * UNIT + MAP_TERRAIN.y + MAP_TERRAIN.h / 2
];

/**
 * A traced river's half-width in sheet units at a share `t` of the way from source to mouth: a thread, then
 * an estuary. The relief carves its channel floor this wide (worldRelief) and the sheet paints its water to fill it.
 */
export const riverHalf = (t: number) => 0.1 + 0.42 * t ** 2;

/**
 * How much wider a course draws and cuts than `riverHalf` says: a river of the far north (the Amur, a
 * thousand units off the peninsula's bake) is the great river of its country and would be a hairline at the
 * world's own grid (~18 km a sample) at the peninsula's width.
 */
export const riverWide = (pts: readonly (readonly [number, number])[]) => (pts.every(([, y]) => y < MAP_TERRAIN.y) ? 2.6 : 1);
