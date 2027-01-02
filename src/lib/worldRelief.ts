/**
 * One elevation field per map scope, shared by the 2D shading and the 3D mesh, so
 * every frame stands on the same ground. Real elevation and sea floor come from two
 * bakes: the known world (static/map-world-terrain.bin over WORLD_DEM) and the finer
 * peninsula (static/map-terrain.bin over MAP_TERRAIN), blended at the sheet's edge.
 * The painted land mask decides land and sea, so the mythic west and the endless
 * north rise as hills and the cut seas sink. 저승 is 이승's relief in its mirror,
 * turned inside out (ranges become chasms); the Western Heavens lens is the Ocean
 * of Life with the flower fields rising out of it. No three.js here.
 */
import { EAST_MYTH_LANDS, HALF_DISC, LIVING_DISC, PASSES_RANGE, WORLD_DEM, cosmosBase, cosmosProject, cosmosSplitOf, discsAt, fieldRivers, fishEye, inPangaea, lensPoint, meadow, originDisc, pondIsland, PANGAEA_SUTURE, pangaeaAt, projectionVer, scopeFrame, unfishFast, type CosmosLayout, type CosmosScope, type SheetBox } from '$lib/cosmos';
import { landRaster, type CosmosData, type ReliefLayers } from '$lib/cosmosLayer';
import { loadDetailDem } from '$lib/detailDem';
import { MAP_TERRAIN, MAP_TERRAIN_DETAIL, MAP_TERRAIN_FINE, MAP_TERRAIN_TILES, riverHalf, riverWide } from '$lib/mapTerrain';
import riversTraced from '$world/map/baked/rivers-traced';

export interface WorldDem {
	world: Int16Array;
	samhan: Int16Array | null;
	/** The close bake over the peninsula and its islands (MAP_TERRAIN_FINE), when it loaded. */
	fine: Int16Array | null;
	/** The detail bakes (MAP_TERRAIN_DETAIL), when they loaded. */
	detail: Int16Array | null;
}

let loading: Promise<WorldDem> | null = null;

const bin = (src: string) =>
	fetch(src)
		.then((r) => (r.ok ? r.arrayBuffer() : null))
		.then((b) => (b ? new Int16Array(b) : null))
		.catch(() => null);

/** Both elevation bakes, fetched once per page. */
export function loadWorldDem(): Promise<WorldDem> {
	loading ??= Promise.all([
		bin('/map-world-terrain.bin'),
		bin('/map-terrain.bin'),
		bin('/map-terrain-fine.bin'),
		loadDetailDem()
	]).then(([world, samhan, fine, detail]) => {
		if (!world || world.length !== WORLD_DEM.n * WORLD_DEM.n) throw new Error('map-world-terrain.bin missing');
		return {
			world,
			samhan: samhan && samhan.length === MAP_TERRAIN.nx * MAP_TERRAIN.ny ? samhan : null,
			fine: fine && fine.length === MAP_TERRAIN_FINE.nx * MAP_TERRAIN_FINE.ny ? fine : null,
			detail
		};
	});
	loading.catch(() => (loading = null));
	return loading;
}

export interface ReliefField {
	key: string;
	scope: CosmosScope;
	/** The frame whose vertical scale the heights take (`reliefFor`'s vertScope); the baked ground is chosen by it. */
	vert?: CosmosScope;
	/** The painted frame the field covers, in sheet units (fish-eyed). */
	box: SheetBox;
	nx: number;
	ny: number;
	/** Metres: land above 0, sea floor below. */
	m: Float32Array;
	/** World units above sea level, as the mesh stands. */
	h: Float32Array;
	/** World / cosmos: 1 inside the rim disc(s). Null for square Samhan / Sphere sheets. */
	inside: Uint8Array | null;
	/** Cosmos only: 1 on the death disc, outside the lens. Deeper cells shade darker. */
	abyss: Uint8Array | null;
	minH: number;
	maxH: number;
}

/**
 * World units per metre, per scope, times the fit's width in world units: a constant share of the frame.
 * Every field drawn in one frame stands at that frame's scale (`vertScope`), so the wide ground and the
 * sharp patch over it never disagree. Near Korea a world unit is ~70 km: Samhan is ~15× true height,
 * the Ecumene ~21×, the World ~120×, the Cosmos ~180×.
 */
/*
 * Samhan at ~9× true height (it stood at ~15×, and Korea's ranges, few above 2,000 m, rose as spikes);
 * the elevation tint carries the rest. A close view eases further toward true slopes (`closeSquash`).
 */
const VERT: Record<CosmosScope, number> = { samhan: 1.3e-5, sphere: 0.8e-5, world: 0.9e-5, cosmos: 0.7e-5 };
/**
 * Mountains stand out from the plains (Heewon, 2026-12-09: "see the difference between level ground and
 * mountains much more clearly"): ground under ~150 m keeps its height, and from there up to ~1,400 m
 * the land is raised by up to half again, so a range rises off its plain instead of swelling out of it.
 */
const RISE = 0.5;
const landRise = (m: number) => {
	const t = Math.min(1, Math.max(0, (m - 150) / 1250));
	return m * (1 + RISE * t * t * (3 - 2 * t));
};
/** World units per metre for a frame. */
export const vertOf = (scope: CosmosScope) => (VERT[scope] * scopeFrame(scope).fit.w) / 50;
/** The sea floor stands at this share of the land's scale, and no deeper than DEEP. */
/** Share of the land's vertical scale the sea floor uses. Deep enough that the basin reads in 3D. */
const SEA_SCALE = 0.58;
const DEEP = -6000;
/** 저승's chasms (이승's ranges turned down) sink at the land's own scale, to this depth. */
const CHASM = -8000;
/** 3×3 smoothing passes over the metres, so one-cell islands and peaks do not stand as needles. */
const SMOOTH_PASSES = 2;
/** Samples along the frame's long side. */
/** Samhan is the frame you zoom into. A coarse hillshade was reading as big squares over the lords. */
const LONG: Record<CosmosScope, number> = { samhan: 2048, sphere: 768, world: 512, cosmos: 720 };
/**
 * Sheet units over which the peninsula's finer bake fades into the world's,
 * on both sides of the old rectangle, so that window never reads as an edge.
 */
const SAMHAN_BLEND = 280;

/** Bilinear read of a row-major Int16 grid, clamped to its edge. */
function sample(g: Int16Array, nx: number, ny: number, gx: number, gy: number): number {
	const x = Math.max(0, Math.min(nx - 1.0001, gx));
	const y = Math.max(0, Math.min(ny - 1.0001, gy));
	const i = Math.floor(x);
	const j = Math.floor(y);
	const fx = x - i;
	const fy = y - j;
	const p = j * nx + i;
	return (g[p] * (1 - fx) + g[p + 1] * fx) * (1 - fy) + (g[p + nx] * (1 - fx) + g[p + nx + 1] * fx) * fy;
}

/**
 * Catmull–Rom across 4 × 4 samples: slopes run on smoothly from cell to cell, so a close
 * view's hillshade shows hills, not the bilinear grid's square facets.
 */
function sampleSmooth(g: Int16Array, nx: number, ny: number, gx: number, gy: number, offset = 0): number {
	const x = Math.max(0, Math.min(nx - 1.0001, gx));
	const y = Math.max(0, Math.min(ny - 1.0001, gy));
	const i = Math.floor(x);
	const j = Math.floor(y);
	const tx = x - i;
	const ty = y - j;
	const cr = (a: number, b: number, c: number, d: number, t: number) =>
		b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
	const row = (jj: number) => {
		const r = offset + Math.max(0, Math.min(ny - 1, jj)) * nx;
		const at = (ii: number) => g[r + Math.max(0, Math.min(nx - 1, ii))];
		return cr(at(i - 1), at(i), at(i + 1), at(i + 2), tx);
	};
	return cr(row(j - 1), row(j), row(j + 1), row(j + 2), ty);
}

const worldAt = (dem: WorldDem, fx: number, fy: number) => {
	const cell = WORLD_DEM.w / (WORLD_DEM.n - 1);
	return sample(dem.world, WORLD_DEM.n, WORLD_DEM.n, (fx - WORLD_DEM.x) / cell, (fy - WORLD_DEM.y) / cell);
};

/** The peninsula's own bake, eased into the world bake across the old rectangle so no side of it draws a line. */
function realAt(dem: WorldDem, fx: number, fy: number): number {
	const world = worldAt(dem, fx, fy);
	if (!dem.samhan) return world;
	const near = samhanAt(dem, fx, fy, world);
	if (!dem.fine) return near;
	/** The close bake, eased in over its last few sheet units (its edges are all sea). */
	const f = MAP_TERRAIN_FINE;
	const edgeF = Math.min(fx - f.x, f.x + f.w - fx, fy - f.y, f.y + f.h - fy);
	if (edgeF <= 0) return near;
	const fc = f.w / (f.nx - 1);
	const fine = sampleSmooth(dem.fine, f.nx, f.ny, (fx - f.x) / fc, (fy - f.y) / fc);
	const close = edgeF >= FINE_BLEND ? fine : near * (1 - smooth(edgeF / FINE_BLEND)) + fine * smooth(edgeF / FINE_BLEND);
	return detailAt(dem, fx, fy, tileAt(fx, fy, close));
}

/* —— the close relief in tiles (MAP_TERRAIN_TILES), fetched only under a close view —— */

let tileIndex: Set<string> | null = null;
let tileIndexLoading: Promise<Set<string> | null> | null = null;
const tileData = new Map<string, Int16Array>();
const tileLoads = new Map<string, Promise<void>>();
let tileVer = 0;

function loadTileIndex(): Promise<Set<string> | null> {
	tileIndexLoading ??= fetch('/terrain/index.json')
		.then((r) => (r.ok ? r.json() : null))
		.then((j: { n: number; tiles: string[] } | null) => {
			tileIndex = j && j.n === MAP_TERRAIN_TILES.n ? new Set(j.tiles) : new Set();
			return tileIndex;
		})
		.catch(() => (tileIndex = new Set()));
	return tileIndexLoading;
}

/** Bumped each time a tile arrives: a relief window built before it is stale. */
export const terrainTilesVersion = () => tileVer;

/**
 * Fetches the baked tiles under a sheet box. Resolves true once any new tile has arrived, so the
 * caller rebuilds its close relief; false when every tile there was already in (or none exists).
 */
export async function loadTerrainTiles(box: SheetBox): Promise<boolean> {
	const index = await loadTileIndex();
	if (!index?.size) return false;
	const T = MAP_TERRAIN_TILES;
	const i0 = Math.max(0, Math.floor((box.x - T.x) / T.tile));
	const i1 = Math.min(T.cols - 1, Math.floor((box.x + box.w - T.x) / T.tile));
	const j0 = Math.max(0, Math.floor((box.y - T.y) / T.tile));
	const j1 = Math.min(T.rows - 1, Math.floor((box.y + box.h - T.y) / T.tile));
	const want: Promise<void>[] = [];
	const before = tileVer;
	for (let j = j0; j <= j1; j++)
		for (let i = i0; i <= i1; i++) {
			const name = `${i}_${j}`;
			if (!index.has(name) || tileData.has(name)) continue;
			let p = tileLoads.get(name);
			if (!p) {
				p = fetch(`/terrain/${name}.bin`)
					.then((r) => (r.ok ? r.arrayBuffer() : null))
					.then((b) => {
						if (b && b.byteLength === T.n * T.n * 2) {
							tileData.set(name, new Int16Array(b));
							tileVer++;
						}
					})
					.catch(() => {})
					.finally(() => tileLoads.delete(name));
				tileLoads.set(name, p);
			}
			want.push(p);
		}
	if (!want.length) return false;
	await Promise.all(want);
	return tileVer !== before;
}

/** Sheet units over which a tile eases into the fine bake where its neighbour holds no land. */
const TILE_BLEND = 1.5;

/** The tiled relief over a sheet point, eased toward `under` beside sea tiles; `under` where no tile is in. */
function tileAt(fx: number, fy: number, under: number): number {
	if (!tileData.size) return under;
	const T = MAP_TERRAIN_TILES;
	const u = (fx - T.x) / T.tile;
	const v = (fy - T.y) / T.tile;
	const i = Math.floor(u);
	const j = Math.floor(v);
	const g = tileData.get(`${i}_${j}`);
	if (!g) return under;
	const cells = T.n - 1;
	const value = sampleSmooth(g, T.n, T.n, (u - i) * cells, (v - j) * cells);
	/* beside a tile that was never baked (all sea) or is not in yet, ease into the fine bake */
	const lx = (u - i) * T.tile;
	const ly = (v - j) * T.tile;
	let w = 1;
	const side = (name: string, d: number) => {
		if (d < TILE_BLEND && !tileData.has(name)) w = Math.min(w, smooth(d / TILE_BLEND));
	};
	side(`${i - 1}_${j}`, lx);
	side(`${i + 1}_${j}`, T.tile - lx);
	side(`${i}_${j - 1}`, ly);
	side(`${i}_${j + 1}`, T.tile - ly);
	return w >= 1 ? value : under + (value - under) * w;
}

/** The detail bakes, eased in over the outer tenth of their boxes. */
function detailAt(dem: WorldDem, fx: number, fy: number, under: number): number {
	if (!dem.detail) return under;
	for (const b of MAP_TERRAIN_DETAIL.boxes) {
		const edge = Math.min(fx - b.x, b.x + b.w - fx, fy - b.y, b.y + b.h - fy);
		if (edge <= 0) continue;
		const c = b.w / (b.nx - 1);
		const v = sampleSmooth(dem.detail, b.nx, b.ny, (fx - b.x) / c, (fy - b.y) / c, b.offset);
		const band = Math.min(b.w, b.h) * 0.1;
		return edge >= band ? v : under + (v - under) * smooth(edge / band);
	}
	return under;
}

/** Sheet units over which the close bake fades into the peninsula's. */
const FINE_BLEND = 12;

/** 1 inside the close bake, easing to 0 across its edge band: where the real coast is known. */
function realCoast(fx: number, fy: number): number {
	const f = MAP_TERRAIN_FINE;
	const edgeF = Math.min(fx - f.x, f.x + f.w - fx, fy - f.y, f.y + f.h - fy);
	return edgeF <= 0 ? 0 : edgeF >= FINE_BLEND ? 1 : smooth(edgeF / FINE_BLEND);
}

function samhanAt(dem: WorldDem, fx: number, fy: number, world: number): number {
	if (!dem.samhan) return world;
	const t = MAP_TERRAIN;
	const edge = Math.min(fx - t.x, t.x + t.w - fx, fy - t.y, t.y + t.h - fy);
	const cell = t.w / (t.nx - 1);
	const near = sampleSmooth(dem.samhan, t.nx, t.ny, (fx - t.x) / cell, (fy - t.y) / cell);
	if (edge >= SAMHAN_BLEND) return near;
	if (edge <= -SAMHAN_BLEND) return world;
	const u = (edge + SAMHAN_BLEND) / (2 * SAMHAN_BLEND);
	const s = u * u * (3 - 2 * u);
	return world * (1 - s) + near * s;
}

const hash = (i: number, j: number) => {
	const s = Math.imul(i * 73856093 ^ j * 19349663, 1664525) + 1013904223;
	return (s >>> 0) / 4294967296;
};

/** Smooth value noise, 0…1. */
function noise(x: number, y: number): number {
	const i = Math.floor(x);
	const j = Math.floor(y);
	const fx = x - i;
	const fy = y - j;
	const u = fx * fx * (3 - 2 * fx);
	const v = fy * fy * (3 - 2 * fy);
	const a = hash(i, j);
	const b = hash(i + 1, j);
	const c = hash(i, j + 1);
	const d = hash(i + 1, j + 1);
	return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

/** Four octaves of value noise, 0…1. */
function fbm(x: number, y: number): number {
	let s = 0;
	let amp = 0.5;
	let f = 1;
	for (let o = 0; o < 4; o++) {
		s += amp * noise(x * f, y * f);
		f *= 2.03;
		amp *= 0.5;
	}
	return s / 0.9375;
}

/**
 * 0 at Korea / the east, 1 toward the Western Heavens — topography softens and
 * simplifies as the known world fades into myth.
 */
function westEase(x: number): number {
	return smooth((LIVING_DISC.x + LIVING_DISC.r * 0.2 - x) / (LIVING_DISC.r * 0.95));
}

/**
 * Jeju is one broad shield volcano: Halla climbs 1,947 m over 15 km of gentle slope, and it is the
 * highest mountain in South Korea (Jirisan's Cheonwangbong is 1,915 m). It was drawn at two-thirds of
 * its height so a lone cone would not become a spike; Heewon asked, 2026-12-10, for the true order of
 * heights ("isn't Halla the tallest mountain in South Korea? the topography does not reflect that"), so
 * the island now stands at full height. Sheet box of the island (base, unwarped), eased to nothing at its rim.
 */
const JEJU = { x: 289, y: 748, rx: 24, ry: 19 };
const JEJU_HEIGHT = 1;
function jejuShield(fx: number, fy: number): number {
	const e = ((fx - JEJU.x) / JEJU.rx) ** 2 + ((fy - JEJU.y) / JEJU.ry) ** 2;
	if (e >= 1) return 1;
	const t = e <= 0.6 ? 1 : 1 - (e - 0.6) / 0.4;
	return 1 - (1 - JEJU_HEIGHT) * t * t * (3 - 2 * t);
}

/**
 * Mountains as ranges (Heewon, 2026-12-09: "too individual and pointy… a peak then back down to sea
 * level then back up to peak"). At the map's height a range's real valleys cut each summit off as its
 * own cone. Real ranges stand on a raised body, the massif, with the valleys cut into it, so a valley
 * inside a range is lifted part of the way toward the land's mean height round it (~12 km across).
 * Peaks keep their height, and plains keep theirs: the lift fades in only where that mean passes ~250 m.
 * One fixed grid (the peninsula bake's, ~4 km), so every zoom shows the same ranges.
 */
const MASSIF_SIGMA = 3;
const MASSIF_FILL = 0.55;
let massifOf: { dem: WorldDem; g: Int16Array } | null = null;
function massifGrid(dem: WorldDem): Int16Array | null {
	if (!dem.samhan) return null;
	if (massifOf?.dem === dem) return massifOf.g;
	const { nx, ny } = MAP_TERRAIN;
	const src = dem.samhan;
	const R = Math.ceil(MASSIF_SIGMA * 2.5);
	const k: number[] = [];
	for (let d = -R; d <= R; d++) k.push(Math.exp(-(d * d) / (2 * MASSIF_SIGMA * MASSIF_SIGMA)));
	/* land-weighted: the sea round a coastal range does not pull its body down */
	const pass = (val: Float32Array, wt: Float32Array, horiz: boolean) => {
		const ov = new Float32Array(nx * ny);
		const ow = new Float32Array(nx * ny);
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++) {
				let s = 0;
				let w = 0;
				for (let d = -R; d <= R; d++) {
					const ii = horiz ? i + d : i;
					const jj = horiz ? j : j + d;
					if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
					const q = jj * nx + ii;
					s += val[q] * k[d + R];
					w += wt[q] * k[d + R];
				}
				ov[j * nx + i] = s;
				ow[j * nx + i] = w;
			}
		return [ov, ow] as const;
	};
	const v0 = new Float32Array(nx * ny);
	const w0 = new Float32Array(nx * ny);
	for (let p = 0; p < nx * ny; p++) {
		const land = src[p] > 0 ? 1 : 0;
		v0[p] = land * src[p];
		w0[p] = land;
	}
	const [v1, w1] = pass(v0, w0, true);
	const [v2, w2] = pass(v1, w1, false);
	const g = new Int16Array(nx * ny);
	for (let p = 0; p < nx * ny; p++) g[p] = w2[p] > 0.05 ? Math.round(v2[p] / w2[p]) : 0;
	massifOf = { dem, g };
	return g;
}

function massif(dem: WorldDem, fx: number, fy: number, real: number): number {
	const g = massifGrid(dem);
	if (!g) return real;
	const t = MAP_TERRAIN;
	const edge = Math.min(fx - t.x, t.x + t.w - fx, fy - t.y, t.y + t.h - fy);
	if (edge <= 0) return real;
	const cell = t.w / (t.nx - 1);
	const body = sample(g, t.nx, t.ny, (fx - t.x) / cell, (fy - t.y) / cell);
	if (real >= body) return real;
	const u = Math.min(1, Math.max(0, (body - 250) / 450));
	return real + (body - real) * MASSIF_FILL * u * u * (3 - 2 * u) * Math.min(1, edge / 20);
}

/**
 * Metres under a living-world point. The painted land wins: drawn land the real
 * world calls sea (the mythic west, the endless north) rises as rolling hills; drawn
 * sea the real world calls land (Australia, Madagascar) sinks to a shelf.
 * Westward the high-frequency DEM is damped so Europe and Africa read as soft rolls.
 */
function livingMetres(dem: WorldDem, x: number, y: number, land: boolean): number {
	const [fx, fy] = unfishFast(x, y);
	const real = land ? realAt(dem, fx, fy) : worldAt(dem, fx, fy);
	const w = westEase(x);
	const detail = 1 - 0.78 * w;
	if (land) {
		if (real > 0) {
			const base = 40 + 220 * w;
			const ranged = massif(dem, fx, fy, real);
			return carveRiver(dem, fx, fy, Math.max(15, base + (ranged - base) * detail) * jejuShield(fx, fy));
		}
		const hills = 80 + (120 + 700 * fbm(fx / 280, fy / 280) ** 1.5) * (1 - 0.55 * w);
		/** Where the close bake knows the real coast, a drawn shore the DEM calls sea is a low strand, not a hill. */
		const k = realCoast(fx, fy);
		return k <= 0 ? hills : hills * (1 - k) + 12 * k;
	}
	const floor = real < 0 ? Math.min(-30, real * (0.55 + 0.45 * detail)) : -80 - 180 * fbm(fx / 220, fy / 220) * (1 - 0.5 * w);
	return floor + eastSeaBasin(fx, fy);
}

/**
 * The rivers' channels over the close bake's window, 0..1 (1 on the water), five samples per sheet unit:
 * each traced river (`map/baked/rivers-traced.json` of the world) drawn a thread at its source and an estuary at its
 * mouth, softened at the banks.
 */
const CH_STEP = 0.2;
let channels: { data: Uint8ClampedArray; w: number; h: number } | null | undefined;
function channelRaster() {
	if (channels !== undefined) return channels;
	if (typeof document === 'undefined') return (channels = null);
	const f = MAP_TERRAIN_FINE;
	const w = Math.round(f.w / CH_STEP);
	const h = Math.round(f.h / CH_STEP);
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	const g = c.getContext('2d', { willReadFrequently: true })!;
	g.setTransform(1 / CH_STEP, 0, 0, 1 / CH_STEP, -f.x / CH_STEP, -f.y / CH_STEP);
	g.lineCap = g.lineJoin = 'round';
	g.strokeStyle = '#fff';
	g.filter = 'blur(1.2px)';
	for (const pts of Object.values((riversTraced ?? {}) as unknown as Record<string, [number, number][]>)) {
		const along: number[] = [0];
		for (let n = 1; n < pts.length; n++) along.push(along[n - 1] + Math.hypot(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1]));
		const total = along[along.length - 1] || 1;
		for (let n = 1; n < pts.length; n++) {
			const t = along[n] / total;
			g.lineWidth = 0.2 + 0.55 * t ** 2.5;
			/* Each stroke is held to a box round itself, whole pixels, well past the blur's reach. Unclipped, the
			   blur filter worked over the whole raster for every one of some 2,200 short strokes: about 55 s on the
			   main thread when the map opened. Clipped, 40 ms (10 of the ~50,000 water samples come out one step in
			   256 apart, from the blur's own rounding). */
			const [ax, ay] = pts[n - 1];
			const [bx, by] = pts[n];
			const m = g.lineWidth / 2 / CH_STEP + 12;
			const x0 = Math.floor((Math.min(ax, bx) - f.x) / CH_STEP - m);
			const y0 = Math.floor((Math.min(ay, by) - f.y) / CH_STEP - m);
			const x1 = Math.ceil((Math.max(ax, bx) - f.x) / CH_STEP + m);
			const y1 = Math.ceil((Math.max(ay, by) - f.y) / CH_STEP + m);
			g.save();
			g.setTransform(1, 0, 0, 1, 0, 0);
			g.beginPath();
			g.rect(x0, y0, x1 - x0, y1 - y0);
			g.clip();
			g.setTransform(1 / CH_STEP, 0, 0, 1 / CH_STEP, -f.x / CH_STEP, -f.y / CH_STEP);
			g.beginPath();
			g.moveTo(ax, ay);
			g.lineTo(bx, by);
			g.stroke();
			g.restore();
		}
	}
	const img = g.getImageData(0, 0, w, h).data;
	const data = new Uint8ClampedArray(w * h);
	for (let p = 0; p < w * h; p++) data[p] = img[p * 4 + 3];
	return (channels = { data, w, h });
}

function channelAt(fx: number, fy: number): number {
	const r = channelRaster();
	if (!r) return 0;
	const f = MAP_TERRAIN_FINE;
	const u = (fx - f.x) / CH_STEP;
	const v = (fy - f.y) / CH_STEP;
	if (u < 0 || v < 0 || u >= r.w - 1 || v >= r.h - 1) return 0;
	const i = Math.floor(u);
	const j = Math.floor(v);
	const a = u - i;
	const b = v - j;
	const at = (x: number, y: number) => r.data[y * r.w + x];
	return ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b) / 255;
}

/*
 * —— the rivers carved into the ground ——
 *
 * Each traced river is a flat ribbon of water lying in a valley it has cut. Its surface only falls from
 * source to mouth, and it reaches sea level where it meets the sea (a tributary, its parent's level where
 * they join), so the painted water runs on into the painted sea as one water. The ground under the ribbon
 * is that surface; beside it the banks climb back to the land over a valley a few times the river's width.
 */

/** Metres the water lies under its own valley floor: a cut at the source, a deep trench by the lowlands. */
const riverCut = (t: number) => 30 + 70 * t ** 0.6;
/** The surface at the coast, a little over the sea's zero so the sea sheet never shows through it. */
const RIVER_SEA = 1;
/** Sheet units per sample of the lookup raster over the rivers' box. */
const RV_STEP = 0.25;
/** Farthest a bank reaches from the channel's middle. */
const RV_REACH = 5;

type RiverCourse = {
	pts: [number, number][];
	/** 0 at the source, 1 at the mouth, per point */
	t: number[];
	/** water surface, metres, per point */
	level: number[];
	/** how many times the peninsula's width it draws and cuts (the Amur) */
	wide: number;
};
let courses: { rivers: RiverCourse[]; rasters: Raster[] } | null = null;
let coursesFor: WorldDem | null = null;
/** Sheet units per cell of the field being built; a coarse field's valleys widen so a river is a valley, not a row of pits. */
let carveCell = 0;

/** The valley floor under a course point, before any river cut: the land as `livingMetres` raises it, without the close tiles. */
function floorAt(dem: WorldDem, fx: number, fy: number): number {
	const world = worldAt(dem, fx, fy);
	let real = dem.samhan ? samhanAt(dem, fx, fy, world) : world;
	const f = MAP_TERRAIN_FINE;
	if (dem.fine && fx > f.x && fx < f.x + f.w && fy > f.y && fy < f.y + f.h) {
		const fc = f.w / (f.nx - 1);
		real = sampleSmooth(dem.fine, f.nx, f.ny, (fx - f.x) / fc, (fy - f.y) / fc);
	}
	return Math.max(15, real) * jejuShield(fx, fy);
}

function riverCourses(dem: WorldDem) {
	if (courses && coursesFor === dem) return courses;
	const list = Object.values((riversTraced ?? {}) as unknown as Record<string, [number, number][]>);
	const rivers: RiverCourse[] = list.map((pts) => {
		const along: number[] = [0];
		for (let n = 1; n < pts.length; n++) along.push(along[n - 1] + Math.hypot(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1]));
		const total = along[along.length - 1] || 1;
		return { pts, t: along.map((a) => a / total), level: [], wide: riverWide(pts) };
	});
	/** Mouth on another river's course: a tributary, which comes down to that river's surface. */
	const parentOf = (r: RiverCourse) => {
		const [mx, my] = r.pts[r.pts.length - 1];
		let best: { river: RiverCourse; n: number; d: number } | null = null;
		for (const o of rivers) {
			if (o === r) continue;
			o.pts.forEach(([x, y], n) => {
				const d = Math.hypot(x - mx, y - my);
				if (d < 2 && (!best || d < best.d)) best = { river: o, n, d };
			});
		}
		return best as { river: RiverCourse; n: number; d: number } | null;
	};
	const parents = rivers.map(parentOf);
	const order = rivers.map((_, i) => i).sort((a, b) => (parents[a] ? 1 : 0) - (parents[b] ? 1 : 0));
	for (const i of order) {
		const r = rivers[i];
		const n = r.pts.length;
		const raw = r.pts.map(([x, y]) => floorAt(dem, x, y));
		/* Never uphill: the mean of the floor filled from the source down and breached from the mouth up. */
		const down = raw.slice();
		for (let k = 1; k < n; k++) down[k] = Math.min(down[k], down[k - 1]);
		const up = raw.slice();
		for (let k = n - 2; k >= 0; k--) up[k] = Math.max(up[k], up[k + 1]);
		const mean = raw.map((_, k) => (down[k] + up[k]) / 2);
		/* A running mean keeps it falling and takes out the DEM's steps. */
		const soft = mean.map((_, k) => {
			let s = 0;
			let c = 0;
			for (let q = Math.max(0, k - 3); q <= Math.min(n - 1, k + 3); q++) {
				s += mean[q];
				c++;
			}
			return s / c;
		});
		const p = parents[i];
		const end = p ? (p.river.level[p.n] ?? RIVER_SEA) : RIVER_SEA;
		r.level = soft.map((m, k) => Math.max(end, m - riverCut(r.t[k])));
		r.level[n - 1] = end;
		for (let k = n - 2; k >= 0; k--) r.level[k] = Math.max(r.level[k], r.level[k + 1]);
	}
	/*
	 * The lookup rasters: each cell keeps the course segment nearest it, within a bank's reach. The rivers
	 * of the peninsula share one fine raster; a river of the far north (the Amur, a thousand units away across
	 * empty ground) gets its own coarse one, or the box that holds them both would be ten million cells.
	 */
	const far = (r: RiverCourse) => r.pts.every(([, y]) => y < MAP_TERRAIN.y);
	const rasters = [
		rasterOf(rivers, rivers.map((_, i) => i).filter((i) => !far(rivers[i])), RV_STEP),
		rasterOf(rivers, rivers.map((_, i) => i).filter((i) => far(rivers[i])), RV_STEP * 4)
	].filter((r): r is Raster => r !== null);
	coursesFor = dem;
	return (courses = { rivers, rasters });
}

type Raster = { seg: Int32Array; owner: Int16Array; x: number; y: number; w: number; h: number; step: number };

/** The rivers `members` (indices into `rivers`) on a raster of `step` sheet units a cell; null with none. */
function rasterOf(rivers: RiverCourse[], members: number[], step: number): Raster | null {
	if (!members.length) return null;
	let x0 = Infinity;
	let y0 = Infinity;
	let x1 = -Infinity;
	let y1 = -Infinity;
	for (const ri of members)
		for (const [x, y] of rivers[ri].pts) {
			x0 = Math.min(x0, x);
			y0 = Math.min(y0, y);
			x1 = Math.max(x1, x);
			y1 = Math.max(y1, y);
		}
	x0 -= RV_REACH + 1;
	y0 -= RV_REACH + 1;
	const w = Math.ceil((x1 + RV_REACH + 1 - x0) / step);
	const h = Math.ceil((y1 + RV_REACH + 1 - y0) / step);
	const seg = new Int32Array(w * h).fill(-1);
	const owner = new Int16Array(w * h).fill(-1);
	const best = new Float32Array(w * h).fill(Infinity);
	const R = Math.ceil(RV_REACH / step);
	for (const ri of members) {
		const r = rivers[ri];
		for (let k = 0; k < r.pts.length - 1; k++) {
			const [ax, ay] = r.pts[k];
			const [bx, by] = r.pts[k + 1];
			const len = Math.hypot(bx - ax, by - ay);
			const steps = Math.max(1, Math.ceil(len / (step * 2)));
			for (let s = 0; s <= steps; s++) {
				const cx = ax + ((bx - ax) * s) / steps;
				const cy = ay + ((by - ay) * s) / steps;
				const ci = Math.round((cx - x0) / step);
				const cj = Math.round((cy - y0) / step);
				for (let j = Math.max(0, cj - R); j <= Math.min(h - 1, cj + R); j++)
					for (let i = Math.max(0, ci - R); i <= Math.min(w - 1, ci + R); i++) {
						const d = Math.hypot(x0 + i * step - cx, y0 + j * step - cy);
						const q = j * w + i;
						if (d < best[q] && d <= RV_REACH) {
							best[q] = d;
							seg[q] = k;
							owner[q] = ri;
						}
					}
			}
		}
	}
	return { seg, owner, x: x0, y: y0, w, h, step };
}

/** Nearest point of one river's course to (fx, fy) around segment `k`: distance, and the share along that segment. */
function nearOnCourse(r: RiverCourse, k: number, fx: number, fy: number): { d: number; k: number; u: number } {
	let out = { d: Infinity, k, u: 0 };
	for (let q = Math.max(0, k - 1); q <= Math.min(r.pts.length - 2, k + 1); q++) {
		const [ax, ay] = r.pts[q];
		const [bx, by] = r.pts[q + 1];
		const dx = bx - ax;
		const dy = by - ay;
		const l2 = dx * dx + dy * dy || 1;
		const u = Math.max(0, Math.min(1, ((fx - ax) * dx + (fy - ay) * dy) / l2));
		const d = Math.hypot(fx - (ax + dx * u), fy - (ay + dy * u));
		if (d < out.d) out = { d, k: q, u };
	}
	return out;
}

/** The river's water surface and the ground beside it: the channel at the surface, the banks climbing to the land. */
function carveRiver(dem: WorldDem, fx: number, fy: number, metres: number): number {
	const c = courses && coursesFor === dem ? courses : riverCourses(dem);
	let k = -1;
	let r: RiverCourse | null = null;
	for (const m of c.rasters) {
		const i = Math.round((fx - m.x) / m.step);
		const j = Math.round((fy - m.y) / m.step);
		if (i < 0 || j < 0 || i >= m.w || j >= m.h) continue;
		const q = j * m.w + i;
		if (m.seg[q] < 0) continue;
		k = m.seg[q];
		r = c.rivers[m.owner[q]];
		break;
	}
	if (!r) return metres;
	const near = nearOnCourse(r, k, fx, fy);
	const t = r.t[near.k] + (r.t[near.k + 1] - r.t[near.k]) * near.u;
	const level = r.level[near.k] + (r.level[near.k + 1] - r.level[near.k]) * near.u;
	const half = riverHalf(t) * r.wide;
	const cell = Math.min(carveCell, 2.5);
	const bank = Math.min(RV_REACH - half, 0.9 + 2.4 * half + 1.1 * cell);
	if (near.d >= half + bank) return metres;
	if (metres <= level) return metres;
	if (near.d <= half) return level;
	/* a cut bank: steep at the water, easing out onto the land */
	const u = (near.d - half) / bank;
	return level + (metres - level) * (1 - (1 - u) ** 3);
}

/** The Dragon King's hall: a bowl in the East Sea, west of Japan, under the water sheet. */
function eastSeaBasin(fx: number, fy: number): number {
	const [cx, cy] = cosmosBase(132.6, 38.2);
	const d = Math.hypot(fx - cx, fy - cy);
	const R = 120;
	if (d >= R) return 0;
	const t = 1 - d / R;
	return -220 - 1400 * t * t;
}

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** The Western Heavens: the Ocean of Life's basin with ripples, the flower fields a hill out of it. */
function lensMetres(x: number, y: number, depth: number): number {
	const [lx, ly] = lensPoint();
	const r = Math.hypot(x - lx, y - ly);
	const ocean = -260 - 2400 * smooth(depth) + 140 * Math.sin(r / 46) * (0.4 + 0.6 * smooth(depth));
	const f = meadow();
	const e = ((x - f.x) / f.rx) ** 2 + ((y - f.y) / f.ry) ** 2;
	if (e >= 1.35) return ocean;
	const hill = 70 + 620 * Math.max(0, 1 - e) ** 1.4;
	return ocean + (hill - ocean) * smooth((1.35 - e) / 0.35);
}

type Zone = 'living' | 'dead' | 'lens' | 'out';

function zoneOf(x: number, y: number, layout: CosmosLayout): { zone: Zone; depth: number } {
	if (layout === 'halves') {
		const dx = x - HALF_DISC.x;
		if (Math.hypot(dx, y - HALF_DISC.y) > HALF_DISC.r) return { zone: 'out', depth: 0 };
		if (Math.abs(dx) < 180) return { zone: 'lens', depth: 1 - Math.abs(dx) / 180 };
		return { zone: dx < 0 ? 'dead' : 'living', depth: 0 };
	}
	const split = cosmosSplitOf();
	const { living, dead } = discsAt(split);
	const dl = living.r - Math.hypot(x - living.x, y - living.y);
	const dd = dead.r - Math.hypot(x - dead.x, y - dead.y);
	/** Beginning (and the first crack): one world — the lens only opens once the discs part. */
	if (dl >= 0 && dd >= 0) {
		if (split < 0.12) return { zone: 'living', depth: 0 };
		return { zone: 'lens', depth: Math.min(dl, dd) / 500 };
	}
	if (dl >= 0) return { zone: 'living', depth: 0 };
	if (dd >= 0) {
		if (split < 0.12) return { zone: 'living', depth: 0 };
		return { zone: 'dead', depth: 1 - dd / dead.r };
	}
	return { zone: 'out', depth: 0 };
}

/**
 * 저승 is 이승 turned inside out: its ranges are chasms (Tibet a crevice), its plains a
 * low floor, its seas a shallow basin, all in a bowl that deepens toward the middle.
 */
function deadMetres(living: number, depth: number): number {
	/** The bowl sinks toward the middle; the inverted ranges cut the real chasms. */
	const bowl = -1600 * (1 - depth * depth);
	return bowl + (living > 0 ? -0.8 * living : 0.12 * living);
}

/**
 * Box-blurs `m` in place over the cells `keep` allows, then puts every cell back on its
 * own side of sea level: a blurred coast neither floods nor rises out of the sea.
 */
function smoothMetres(m: Float32Array, nx: number, ny: number, keep: Uint8Array | null, passes: number) {
	const land = new Uint8Array(m.length);
	for (let p = 0; p < m.length; p++) land[p] = m[p] > 0 ? 1 : 0;
	const tmp = new Float32Array(m.length);
	for (let pass = 0; pass < passes; pass++) {
		for (let j = 0; j < ny; j++) {
			for (let i = 0; i < nx; i++) {
				const p = j * nx + i;
				if (keep && !keep[p]) continue;
				let s = 0;
				let w = 0;
				for (let dj = -1; dj <= 1; dj++) {
					const jj = j + dj;
					if (jj < 0 || jj >= ny) continue;
					for (let di = -1; di <= 1; di++) {
						const ii = i + di;
						if (ii < 0 || ii >= nx) continue;
						const q = jj * nx + ii;
						if (keep && !keep[q]) continue;
						s += m[q];
						w++;
					}
				}
				tmp[p] = s / w;
			}
		}
		for (let p = 0; p < m.length; p++) if (!keep || keep[p]) m[p] = tmp[p];
	}
	for (let p = 0; p < m.length; p++) m[p] = land[p] ? Math.max(5, m[p]) : Math.min(-5, m[p]);
}

/**
 * The close view is the wide view with detail on it, not another model (Heewon, 2026-12-10: the zoomed-in
 * ground "should still fundamentally be based on" the whole-peninsula one, without "this much elevation
 * level variation and shading and harsh shadows"). Below CLOSE_SIGMA sheet units the land follows the
 * same smooth body the wide sheet shows (one sample per ~0.7 units); the finer ridges and valleys the
 * close tiles bring ride on it at a share: peaks at CLOSE_UP, hollows (and the rivers cut in them) at
 * CLOSE_DOWN. A field already as coarse as the wide one is left alone.
 */
const CLOSE_SIGMA = 1.1;
const CLOSE_UP = 0.2;
const CLOSE_DOWN = 0.5;
function closeOnWide(m: Float32Array, nx: number, ny: number, cell: number) {
	const sigma = CLOSE_SIGMA / cell;
	if (sigma < 1.5) return;
	/* three box blurs of half-width b come to a Gaussian of variance b(b+1) */
	const b = Math.max(1, Math.round(Math.sqrt(sigma * sigma + 0.25) - 0.5));
	const base = new Float32Array(m.length);
	for (let p = 0; p < m.length; p++) base[p] = Math.max(0, m[p]);
	const tmp = new Float32Array(Math.max(nx, ny));
	const run = (n: number, at: (k: number) => number) => {
		for (let k = 0; k < n; k++) tmp[k] = base[at(k)];
		let sum = 0;
		for (let k = -b; k <= b; k++) sum += tmp[Math.min(n - 1, Math.max(0, k))];
		for (let k = 0; k < n; k++) {
			base[at(k)] = sum / (2 * b + 1);
			sum += tmp[Math.min(n - 1, k + b + 1)] - tmp[Math.max(0, k - b)];
		}
	};
	for (let pass = 0; pass < 3; pass++) {
		for (let j = 0; j < ny; j++) run(nx, (i) => j * nx + i);
		for (let i = 0; i < nx; i++) run(ny, (j) => j * nx + i);
	}
	for (let p = 0; p < m.length; p++) {
		if (m[p] <= 0) continue;
		const d = m[p] - base[p];
		m[p] = Math.max(5, base[p] + d * (d > 0 ? CLOSE_UP : CLOSE_DOWN));
	}
}

const ang = (a: number) => {
	const t = a % (Math.PI * 2);
	return t < 0 ? t + Math.PI * 2 : t;
};

/**
 * The black pads under the field rivers are a flat shore: no ridges inside the
 * band, a short blend at the edge so the ground doesn't step.
 */
function flattenPads(m: Float32Array, nx: number, ny: number, box: SheetBox, land: Uint8Array) {
	const half: Record<string, number> = { baek: 170, hwang: 170, jeok: 170, samdo: 200 };
	const blend = 55;
	const sx = box.w / (nx - 1);
	carveCell = sx;
	const sy = box.h / (ny - 1);
	for (const river of fieldRivers()) {
		for (let j = 0; j < ny; j++) {
			for (let i = 0; i < nx; i++) {
				const x = box.x + i * sx;
				const y = box.y + j * sy;
				const dx = x - river.disc.x;
				const dy = y - river.disc.y;
				const span = river.ccw ? ang(river.a0 - river.a1) : ang(river.a1 - river.a0);
				const along = river.ccw ? ang(river.a0 - Math.atan2(dy, dx)) : ang(Math.atan2(dy, dx) - river.a0);
				if (along > span + 0.2) continue;
				const over = Math.abs(Math.hypot(dx, dy) - river.r) - half[river.id];
				if (over >= blend) continue;
				const p = j * nx + i;
				const t = over <= 0 ? 1 : 1 - over / blend;
				const target = land[p] ? 18 : -24;
				m[p] = m[p] * (1 - t) + target * t;
			}
		}
	}
}

function inEllipse(
	x: number,
	y: number,
	cx: number,
	cy: number,
	rx: number,
	ry: number,
	tilt: number
): boolean {
	const dx = x - cx;
	const dy = y - cy;
	const c = Math.cos(-tilt);
	const s = Math.sin(-tilt);
	const lx = dx * c - dy * s;
	const ly = dx * s + dy * c;
	return (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1;
}

/** The Infinite Pond's island: a low shore, and a pool sunk in the middle. After the river pads. */
function raisePondIsland(
	m: Float32Array,
	nx: number,
	ny: number,
	box: SheetBox,
	abyss: Uint8Array | null,
	dead: Uint8Array | null
) {
	const isl = pondIsland();
	const sx = box.w / (nx - 1);
	carveCell = sx;
	const sy = box.h / (ny - 1);
	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const x = box.x + i * sx;
			const y = box.y + j * sy;
			if (!inEllipse(x, y, isl.x, isl.y, isl.rx, isl.ry, isl.tilt)) continue;
			const p = j * nx + i;
			const hole = inEllipse(x, y, isl.pond.x, isl.pond.y, isl.pond.rx, isl.pond.ry, isl.tilt);
			m[p] = hole ? -1400 : Math.max(m[p], 380);
			if (dead) dead[p] = 0;
			if (abyss) abyss[p] = 0;
		}
	}
}

const fields = new Map<string, ReliefField>();
const flats = new Map<string, ReliefField>();

/** Sheet-space point inside a sheet ring (ray cast). */
function inSheetRing(pts: [number, number][], x: number, y: number): boolean {
	let inside = false;
	for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
		const [xi, yi] = pts[i];
		const [xj, yj] = pts[j];
		if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
	}
	return inside;
}

/**
 * Raise the Five Eastern Lands into misty mountains and the Twelve Passes into a
 * wall before the three rivers — after the DEM sample, before smoothing.
 */
function raiseMythPeaks(m: Float32Array, nx: number, ny: number, box: SheetBox, land: Uint8Array) {
	const sx = box.w / (nx - 1);
	carveCell = sx;
	const sy = box.h / (ny - 1);
	const mythRings = EAST_MYTH_LANDS.map((l) => l.ring.map((ll) => cosmosProject(...ll)));
	/* the passes' rings projected once, not again for every point of the field */
	const passRings = PASSES_RANGE.map((r) => r.map((ll) => cosmosProject(...ll)));
	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const p = j * nx + i;
			const x = box.x + i * sx;
			const y = box.y + j * sy;
			if (mythRings.some((r) => inSheetRing(r, x, y))) {
				land[p] = 1;
				const peak = 520 + 340 * fbm(x / 90, y / 90);
				m[p] = Math.max(m[p], peak);
			} else if (land[p] === 1 && passRings.some((r) => inSheetRing(r, x, y))) {
				/** A low gate on the land stripe — not a wall in the heavens. */
				const ridge = 700 + 380 * fbm(x / 70, y / 70);
				m[p] = Math.max(m[p], ridge);
			}
		}
	}
}

/** The same field laid flat at sea level (topography off): same frame, no heights. */
export function flatField(f: ReliefField): ReliefField {
	const hit = flats.get(f.key);
	if (hit) return hit;
	if (flats.size > 8) flats.clear();
	const flat: ReliefField = { ...f, key: `${f.key}|flat`, h: new Float32Array(f.h.length), minH: 0, maxH: 0 };
	flats.set(f.key, flat);
	return flat;
}

/**
 * The field for a scope under the live fish-eye (cached). Its box is that scope's
 * painted frame; heights are scaled to the scope's fit, so Tibet stands as tall
 * against Samhan's frame as it does against the world's.
 */
export function reliefFor(
	d: CosmosData,
	dem: WorldDem,
	scope: CosmosScope,
	layout: CosmosLayout = 'circles',
	/** The frame whose vertical scale the heights take; the field's own by default. */
	vertScope: CosmosScope = scope
): ReliefField {
	const key = `r27|${projectionVer()}|${scope}|${vertScope}|${layout}|${cosmosSplitOf().toFixed(1)}|${d.land.length}|${dem.fine ? 1 : 0}${dem.detail ? 'd' : ''}`;
	const hit = fields.get(key);
	if (hit) return hit;
	if (fields.size > 8) fields.clear();
	const { frame: box } = scopeFrame(scope);
	const long = LONG[scope];
	const nx = box.w >= box.h ? long : Math.max(2, Math.round((long * box.w) / box.h));
	const ny = box.h >= box.w ? long : Math.max(2, Math.round((long * box.h) / box.w));
	const land = landRaster(d, box, nx, ny);
	const n = nx * ny;
	const m = new Float32Array(n);
	const cosmos = scope === 'cosmos';
	const world = scope === 'world';
	/** World = 이승's circle; cosmos = both discs. Samhan / Sphere stay square. */
	const inside = cosmos || world ? new Uint8Array(n) : null;
	const dead = cosmos ? new Uint8Array(n) : null;
	const abyss = cosmos ? new Uint8Array(n) : null;
	const sx = box.w / (nx - 1);
	carveCell = sx;
	const sy = box.h / (ny - 1);
	const landAt = (x: number, y: number) => {
		const i = Math.round((x - box.x) / sx);
		const j = Math.round((y - box.y) / sy);
		return i >= 0 && j >= 0 && i < nx && j < ny && land[j * nx + i] === 1;
	};
	const inLiving = (x: number, y: number) =>
		(x - LIVING_DISC.x) ** 2 + (y - LIVING_DISC.y) ** 2 <= LIVING_DISC.r * LIVING_DISC.r;
	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const p = j * nx + i;
			const x = box.x + i * sx;
			const y = box.y + j * sy;
			if (world) {
				if (!inLiving(x, y)) continue;
				inside![p] = 1;
				m[p] = livingMetres(dem, x, y, land[p] === 1);
				continue;
			}
			if (!cosmos) {
				m[p] = livingMetres(dem, x, y, land[p] === 1);
				continue;
			}
			const { zone, depth } = zoneOf(x, y, layout);
			if (zone === 'out') continue;
			inside![p] = 1;
			if (zone === 'living') m[p] = livingMetres(dem, x, y, land[p] === 1);
			else if (zone === 'lens') {
				/** The land stripe keeps running into the lens. Only open lens is water. */
				m[p] = land[p] === 1 ? livingMetres(dem, x, y, true) : lensMetres(x, y, depth);
			} else {
				const { living: L, dead: D } = discsAt(cosmosSplitOf());
				const mx = L.x - (x - D.x);
				const my = L.y + (y - D.y);
				m[p] = deadMetres(livingMetres(dem, mx, my, landAt(mx, my)), depth);
				dead![p] = 1;
				abyss![p] = 1;
			}
		}
	}
	/** Myth peaks (five eastern lands, twelve passes) only on the cosmos fringe. */
	if (cosmos) raiseMythPeaks(m, nx, ny, box, land);
	smoothMetres(m, nx, ny, inside, SMOOTH_PASSES);
	/** Extra western passes: the farther west, the softer the ground. */
	if (scope === 'world' || scope === 'cosmos') {
		smoothMetres(m, nx, ny, inside, 2);
		const sx = box.w / (nx - 1);
		carveCell = sx;
		for (let j = 0; j < ny; j++) {
			for (let i = 0; i < nx; i++) {
				const p = j * nx + i;
				if (inside && !inside[p]) continue;
				const x = box.x + i * sx;
				const w = westEase(x);
				if (w < 0.05 || !land[p] || m[p] <= 0) continue;
				/** Pull western peaks toward a low rolling mean. */
				m[p] = m[p] * (1 - 0.55 * w) + 180 * w;
			}
		}
		smoothMetres(m, nx, ny, inside, 1);
	}
	if (scope === 'world' || scope === 'cosmos') flattenPads(m, nx, ny, box, land);
	if (cosmos && abyss) raisePondIsland(m, nx, ny, box, abyss, dead);
	const vert = vertOf(vertScope);
	/* the peninsula and the Ecumene raise their ranges off the plains; the wide frames keep true proportion */
	const rises = vertScope === 'samhan' || vertScope === 'sphere';
	const h = new Float32Array(n);
	let minH = 0;
	let maxH = 0;
	for (let p = 0; p < n; p++) {
		const v =
			m[p] >= 0
				? (rises ? landRise(m[p]) : m[p]) * vert
				: dead?.[p]
					? Math.max(m[p], CHASM) * vert
					: Math.max(m[p], DEEP) * SEA_SCALE * vert;
		h[p] = v;
		if (inside && !inside[p]) continue;
		minH = Math.min(minH, v);
		maxH = Math.max(maxH, v);
	}
	const field: ReliefField = { key, scope, vert: vertScope, box, nx, ny, m, h, inside, abyss, minH, maxH };
	fields.set(key, field);
	return field;
}

/** Distance from a point to a segment, in sheet units. */
function segDist(x: number, y: number, a: [number, number], b: [number, number]): number {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const l2 = dx * dx + dy * dy || 1;
	const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2));
	return Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t));
}

/**
 * The Beginning circle's ground: Pangaea raised, Panthalassa sunk, on the same
 * grid as the present cosmos field so the two meshes can morph vertex for vertex.
 */
export function pangaeaField(present: ReliefField, raised = true): ReliefField {
	const key = `pangaea5|${present.key}|${raised ? 1 : 0}`;
	const hit = fields.get(key);
	if (hit) return hit;
	if (fields.size > 8) fields.clear();
	const { box, nx, ny } = present;
	const disc = originDisc(0);
	const n = nx * ny;
	const m = new Float32Array(n);
	const inside = new Uint8Array(n);
	const sx = box.w / (nx - 1);
	carveCell = sx;
	const sy = box.h / (ny - 1);
	const spine = PANGAEA_SUTURE.map(([e, nn]) => pangaeaAt(e, nn, disc));
	const sigma = disc.r * 0.045;
	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const p = j * nx + i;
			const x = box.x + i * sx;
			const y = box.y + j * sy;
			if ((x - disc.x) ** 2 + (y - disc.y) ** 2 > disc.r * disc.r) continue;
			inside[p] = 1;
			if (!raised) continue;
			if (inPangaea(x, y, disc)) {
				let d = 1e9;
				for (let s = 0; s < spine.length - 1; s++) d = Math.min(d, segDist(x, y, spine[s], spine[s + 1]));
				const ridge = Math.exp(-(d * d) / (sigma * sigma));
				m[p] = 220 + 1400 * fbm(x / 420, y / 420) + 1700 * ridge;
			} else m[p] = -2600 - 700 * fbm(x / 560, y / 560);
		}
	}
	if (raised) smoothMetres(m, nx, ny, inside, 8);
	const vert = (VERT.cosmos * scopeFrame('cosmos').fit.w) / 50;
	const h = new Float32Array(n);
	let minH = 0;
	let maxH = 0;
	const ocean = -2600 * SEA_SCALE * vert;
	for (let p = 0; p < n; p++) {
		const sea = Math.max(m[p], DEEP) * SEA_SCALE * vert;
		const v = !inside[p] ? ocean : m[p] >= 0 ? m[p] * vert : sea;
		h[p] = v;
		if (!inside[p]) continue;
		minH = Math.min(minH, v);
		maxH = Math.max(maxH, v);
	}
	const field: ReliefField = { key, scope: 'cosmos', box, nx, ny, m, h, inside, abyss: null, minH, maxH };
	fields.set(key, field);
	return field;
}

const insets = new Map<string, ReliefField>();

/** Ease a finer window into the sheet under it, so the patch has no cliff. */
function taperToParent(h: Float32Array, nx: number, ny: number, box: SheetBox, parent: ReliefField) {
	const band = 0.2;
	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const u = i / (nx - 1);
			const v = j / (ny - 1);
			const e = Math.min(u, v, 1 - u, 1 - v) / band;
			if (e >= 1) continue;
			const s = e <= 0 ? 0 : e * e * (3 - 2 * e);
			const p = j * nx + i;
			const base = heightAt(parent, box.x + u * box.w, box.y + v * box.h);
			h[p] = base * (1 - s) + h[p] * s;
		}
	}
}

/**
 * A finer field over the peninsula, at the parent scope's vertical scale, so it
 * sits on that scope's sheet. The cosmos keeps its own coarse grid; this is the
 * ground that appears once the view comes in on Samhan.
 */
export function reliefInset(d: CosmosData, dem: WorldDem, parent: CosmosScope): ReliefField {
	const key = `inset|r24|${projectionVer()}|${parent}|${d.land.length}|${dem.fine ? 1 : 0}${dem.detail ? 'd' : ''}`;
	const hit = insets.get(key);
	if (hit) return hit;
	if (insets.size > 4) insets.clear();
	const box = scopeFrame('samhan').frame;
	const long = 360;
	const nx = box.w >= box.h ? long : Math.max(2, Math.round((long * box.w) / box.h));
	const ny = box.h >= box.w ? long : Math.max(2, Math.round((long * box.h) / box.w));
	const land = landRaster(d, box, nx, ny);
	const n = nx * ny;
	const m = new Float32Array(n);
	const sx = box.w / (nx - 1);
	carveCell = sx;
	const sy = box.h / (ny - 1);
	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const p = j * nx + i;
			m[p] = livingMetres(dem, box.x + i * sx, box.y + j * sy, land[p] === 1);
		}
	}
	smoothMetres(m, nx, ny, null, 1);
	if (parent === 'world' || parent === 'cosmos') flattenPads(m, nx, ny, box, land);
	const vert = vertOf(parent);
	const h = new Float32Array(n);
	let minH = 0;
	let maxH = 0;
	for (let p = 0; p < n; p++) {
		const v = m[p] >= 0 ? landRise(m[p]) * vert : Math.max(m[p], DEEP) * SEA_SCALE * vert;
		h[p] = v;
		minH = Math.min(minH, v);
		maxH = Math.max(maxH, v);
	}
	/** The ground drawn under it is the cosmos sheet at this frame's scale. */
	taperToParent(h, nx, ny, box, reliefFor(d, dem, 'cosmos', 'circles', parent));
	/** `samhan` so the hillshade reads the fine grid, not the parent's wide samples. */
	const field: ReliefField = { key, scope: 'samhan', box, nx, ny, m, h, inside: null, abyss: null, minH, maxH };
	insets.set(key, field);
	return field;
}

const windows = new Map<string, ReliefField>();

/** A point on 저승, mirrored onto 이승 (the same turn `deadMetres` samples). */
function mirrorLiving(x: number, y: number): [number, number] {
	const { living: L, dead: D } = discsAt(cosmosSplitOf());
	return [L.x - (x - D.x), L.y + (y - D.y)];
}

function mirrorBox(box: SheetBox): SheetBox {
	const cs = [
		mirrorLiving(box.x, box.y),
		mirrorLiving(box.x + box.w, box.y),
		mirrorLiving(box.x, box.y + box.h),
		mirrorLiving(box.x + box.w, box.y + box.h)
	];
	const xs = cs.map((p) => p[0]);
	const ys = cs.map((p) => p[1]);
	const x0 = Math.min(...xs);
	const y0 = Math.min(...ys);
	return { x: x0, y: y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 };
}

/**
 * A finer field over one window of a scope, at that scope's vertical scale.
 * The wide sheet stays coarse; this is the ground that replaces it under the
 * camera once the reader zooms in. Fewer smoothing passes, so ridges survive.
 */
export function reliefWindow(
	d: CosmosData,
	dem: WorldDem,
	parent: CosmosScope,
	box: SheetBox,
	long: number,
	layout: CosmosLayout = 'circles',
	/** The frame whose vertical scale the heights take, and whose ground it eases into. */
	vertScope: CosmosScope = parent,
	/** A close view's share of that scale (1 = the frame's own); the rim still meets the wide field. */
	squash = 1
): ReliefField {
	const q = (n: number) => Math.round(n);
	const key = `win|r25|${projectionVer()}|${parent}|${vertScope}|${squash.toFixed(2)}|${dem.fine ? 1 : 0}${dem.detail ? 'd' : ''}t${tileVer}|${layout}|${cosmosSplitOf().toFixed(2)}|${long}|${q(box.x)},${q(box.y)},${q(box.w)}|${d.land.length}`;
	const hit = windows.get(key);
	if (hit) return hit;
	if (windows.size > 6) windows.clear();
	const nx = long;
	const ny = long;
	const land = landRaster(d, box, nx, ny);
	const n = nx * ny;
	const m = new Float32Array(n);
	const cosmos = parent === 'cosmos';
	const world = parent === 'world';
	const inside = cosmos || world ? new Uint8Array(n) : null;
	const dead = cosmos ? new Uint8Array(n) : null;
	const abyss = cosmos ? new Uint8Array(n) : null;
	const sx = box.w / (nx - 1);
	carveCell = sx;
	const sy = box.h / (ny - 1);
	let needsMirror = false;
	if (cosmos) {
		for (let j = 0; j < ny && !needsMirror; j++) {
			for (let i = 0; i < nx; i++) {
				if (zoneOf(box.x + i * sx, box.y + j * sy, layout).zone === 'dead') {
					needsMirror = true;
					break;
				}
			}
		}
	}
	const mirrored = needsMirror ? landRaster(d, mirrorBox(box), nx, ny) : null;
	const mirrorLand = (x: number, y: number) => {
		if (!mirrored) return false;
		const mb = mirrorBox(box);
		const i = Math.round(((x - mb.x) / mb.w) * (nx - 1));
		const j = Math.round(((y - mb.y) / mb.h) * (ny - 1));
		return i >= 0 && j >= 0 && i < nx && j < ny && mirrored[j * nx + i] === 1;
	};
	const inLiving = (x: number, y: number) =>
		(x - LIVING_DISC.x) ** 2 + (y - LIVING_DISC.y) ** 2 <= LIVING_DISC.r * LIVING_DISC.r;
	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const p = j * nx + i;
			const x = box.x + i * sx;
			const y = box.y + j * sy;
			if (world) {
				if (!inLiving(x, y)) continue;
				inside![p] = 1;
				m[p] = livingMetres(dem, x, y, land[p] === 1);
				continue;
			}
			if (!cosmos) {
				m[p] = livingMetres(dem, x, y, land[p] === 1);
				continue;
			}
			const { zone, depth } = zoneOf(x, y, layout);
			if (zone === 'out') continue;
			inside![p] = 1;
			if (zone === 'living') m[p] = livingMetres(dem, x, y, land[p] === 1);
			else if (zone === 'lens') m[p] = land[p] === 1 ? livingMetres(dem, x, y, true) : lensMetres(x, y, depth);
			else {
				const [mx, my] = mirrorLiving(x, y);
				m[p] = deadMetres(livingMetres(dem, mx, my, mirrorLand(mx, my)), depth);
				dead![p] = 1;
				abyss![p] = 1;
			}
		}
	}
	if (cosmos) raiseMythPeaks(m, nx, ny, box, land);
	smoothMetres(m, nx, ny, inside, 1);
	if (!cosmos && !world) closeOnWide(m, nx, ny, sx);
	if (parent === 'world' || parent === 'cosmos') flattenPads(m, nx, ny, box, land);
	if (cosmos && abyss) raisePondIsland(m, nx, ny, box, abyss, dead);
	const vert = vertOf(vertScope) * squash;
	/**
	 * The close patch is drawn over the water, so a deep sea floor would show as a dark curtain
	 * under every coast. Coming in close, the floor rises toward the surface.
	 */
	const seaVert = SEA_SCALE * vert * squash * squash;
	const h = new Float32Array(n);
	let minH = 0;
	let maxH = 0;
	for (let p = 0; p < n; p++) {
		const v =
			m[p] >= 0
				? landRise(m[p]) * vert
				: dead?.[p]
					? Math.max(m[p], CHASM) * vert
					: Math.max(m[p], DEEP) * seaVert;
		h[p] = v;
		if (inside && !inside[p]) continue;
		minH = Math.min(minH, v);
		maxH = Math.max(maxH, v);
	}
	taperToParent(h, nx, ny, box, vertScope === parent ? reliefFor(d, dem, parent, layout) : reliefFor(d, dem, 'cosmos', layout, vertScope));
	/** `samhan` so the close hillshade reads the fine grid, not the wide exaggeration. */
	const field: ReliefField = { key, scope: 'samhan', box, nx, ny, m, h, inside, abyss, minH, maxH };
	windows.set(key, field);
	return field;
}

/**
 * Living-world metres over a sheet box, `long` samples a side, smoothed `passes` times:
 * the raw ground of `reliefWindow` without its exaggeration or parent taper.
 */
export function metresWindow(d: CosmosData, dem: WorldDem, box: SheetBox, long: number, passes = 1): { nx: number; ny: number; m: Float32Array } {
	const nx = long;
	const ny = long;
	const land = landRaster(d, box, nx, ny);
	const m = new Float32Array(nx * ny);
	const sx = box.w / (nx - 1);
	carveCell = sx;
	const sy = box.h / (ny - 1);
	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const p = j * nx + i;
			m[p] = livingMetres(dem, box.x + i * sx, box.y + j * sy, land[p] === 1);
		}
	}
	smoothMetres(m, nx, ny, null, passes);
	return { nx, ny, m };
}

/** Height (world units above sea level) under a fish-eyed sheet point, bilinear, clamped to the frame. */
export function heightAt(f: ReliefField, x: number, y: number): number {
	const gx = Math.max(0, Math.min(f.nx - 1.0001, ((x - f.box.x) / f.box.w) * (f.nx - 1)));
	const gy = Math.max(0, Math.min(f.ny - 1.0001, ((y - f.box.y) / f.box.h) * (f.ny - 1)));
	const i = Math.floor(gx);
	const j = Math.floor(gy);
	const fx = gx - i;
	const fy = gy - j;
	const p = j * f.nx + i;
	const g = f.h;
	return (g[p] * (1 - fx) + g[p + 1] * fx) * (1 - fy) + (g[p + f.nx] * (1 - fx) + g[p + f.nx + 1] * fx) * fy;
}

/** Metres (before the map's exaggeration) under a sheet point of a field: negative at sea. */
export function metresAt(f: ReliefField, x: number, y: number): number {
	const gx = Math.max(0, Math.min(f.nx - 1.0001, ((x - f.box.x) / f.box.w) * (f.nx - 1)));
	const gy = Math.max(0, Math.min(f.ny - 1.0001, ((y - f.box.y) / f.box.h) * (f.ny - 1)));
	const i = Math.floor(gx);
	const j = Math.floor(gy);
	const fx = gx - i;
	const fy = gy - j;
	const p = j * f.nx + i;
	const g = f.m;
	return (g[p] * (1 - fx) + g[p + 1] * fx) * (1 - fy) + (g[p + f.nx] * (1 - fx) + g[p + f.nx + 1] * fx) * fy;
}

/** Light from the north-west, high: the cartographer's hillshade. */
const SUN = (() => {
	const v = [-1, -1, 1.5];
	const l = Math.hypot(...v);
	return v.map((c) => c / l) as [number, number, number];
})();
/** Vertical exaggeration of the shading per scope: the farther out, the more a range must be pushed to read. */
/* Samhan's hillshade as strong as the Ecumene's: at 4 the peninsula's ranges painted near white */
const EXAG: Record<CosmosScope, number> = { samhan: 11, sphere: 11, world: 22, cosmos: 26 };
/** Kilometres per flat sheet unit near Korea. */
const KM_PER_UNIT = 2;

type Rgb = [number, number, number];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/**
 * Hypsometric bands, metres → colour and strength over the painted land. Lowlands
 * stay clear so the washes read; the hills brown, the Tibetan tableland a dusty
 * steppe you can see from the cosmos, the summits snow.
 */
const BANDS: { at: number; rgb: Rgb; a: number }[] = [
	{ at: 600, rgb: [150, 130, 96], a: 0 },
	{ at: 1800, rgb: [150, 122, 86], a: 0.22 },
	{ at: 3200, rgb: [168, 140, 98], a: 0.42 },
	{ at: 4200, rgb: [186, 160, 112], a: 0.6 },
	{ at: 5200, rgb: [196, 176, 138], a: 0.66 },
	{ at: 5900, rgb: [244, 248, 255], a: 0.9 }
];

function band(m: number): { rgb: Rgb; a: number } {
	if (m <= BANDS[0].at) return { rgb: BANDS[0].rgb, a: 0 };
	for (let k = 1; k < BANDS.length; k++) {
		const hi = BANDS[k];
		if (m <= hi.at) {
			const lo = BANDS[k - 1];
			const t = (m - lo.at) / (hi.at - lo.at);
			return { rgb: mix(lo.rgb, hi.rgb, t), a: lo.a + (hi.a - lo.a) * t };
		}
	}
	return BANDS[BANDS.length - 1];
}

const shades = new Map<string, ReliefLayers>();

/**
 * The field's rasters at its own resolution, drawn over its frame: `tint` is the
 * hypsometric colour over land and depth over the sea (under the borders); `shade`
 * the hillshade, black where a slope turns from the sun and white where it faces it.
 */
/**
 * Land cover, read from the ground alone (no survey of the 7th century exists; this is the land as it
 * lies). 1 broadleaf forest, the hills' oak and maple; 2 pine and fir, the high ridges and the far north;
 * 3 paddies and fields on the low flat ground; 4 bare rock and alpine meadow above the trees; 5 sand on
 * low shores open to the sea; 6 the west coast's tidal flats (getbol), mud under shallow water.
 */
/**
 * Land cover classes (INVENTION, derived from height, slope and latitude; no record maps the 7th century's
 * land): 1 broadleaf (oak, maple, with Korean red pine), 2 conifer (pine, fir, spruce, larch), 3 rice paddy,
 * 4 bare rock, 5 sand, 6 tidal mud flat (getbol), 7 dry fields (millet, barley, beans), 8 grass and scrub
 * (cleared hills, burnt-over ground, grazing), 9 alpine meadow, 10 reed marsh at the river mouths.
 */
export type CoverClass = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
/**
 * The year's faces. Natural's season switch. Frost (초겨울), the turn from autumn to winter, is the map's
 * default: the last leaves down, and the first snow on the high ranges only, so the mountains' heights read
 * in white without the whole north going under.
 */
export type Season = 'spring' | 'summer' | 'autumn' | 'frost' | 'winter';
type Hue = Record<Exclude<CoverClass, 0>, Rgb>;
const SAND: Rgb = [236, 218, 166];
const MUD: Rgb = [168, 152, 128];
const ROCK: Rgb = [200, 192, 176];
const COVER_SEASON: Record<Season, Hue> = {
	spring: { 1: [140, 182, 96], 2: [70, 118, 76], 3: [150, 180, 188], 4: ROCK, 5: SAND, 6: MUD, 7: [150, 182, 96], 8: [170, 188, 112], 9: [176, 170, 146], 10: [150, 172, 120] },
	summer: { 1: [92, 138, 74], 2: [60, 108, 70], 3: [140, 184, 92], 4: ROCK, 5: SAND, 6: MUD, 7: [164, 180, 104], 8: [154, 172, 102], 9: [156, 168, 118], 10: [118, 158, 116] },
	autumn: { 1: [198, 112, 54], 2: [72, 106, 70], 3: [214, 184, 96], 4: ROCK, 5: SAND, 6: MUD, 7: [198, 172, 120], 8: [192, 166, 108], 9: [162, 130, 96], 10: [204, 190, 146] },
	frost: { 1: [168, 104, 66], 2: [64, 98, 74], 3: [196, 170, 116], 4: [208, 206, 204], 5: SAND, 6: MUD, 7: [186, 160, 118], 8: [178, 156, 112], 9: [184, 170, 150], 10: [192, 174, 134] },
	winter: { 1: [132, 112, 94], 2: [66, 92, 78], 3: [182, 162, 126], 4: [214, 218, 224], 5: [214, 200, 166], 6: MUD, 7: [170, 148, 116], 8: [162, 146, 114], 9: [204, 206, 210], 10: [180, 162, 124] }
};
/** Autumn's woods are not one colour: maple red, oak orange, ginkgo and birch gold. */
const AUTUMN_LEAF: Rgb[] = [
	[186, 72, 48],
	[206, 120, 52],
	[214, 166, 62]
];
const COVER_ALPHA: Record<Exclude<CoverClass, 0>, number> = { 1: 0.88, 2: 0.9, 3: 0.66, 4: 0.75, 5: 0.9, 6: 0.68, 7: 0.7, 8: 0.66, 9: 0.8, 10: 0.7 };
/** The hue of a class in a season, light or dark map. */
export function coverRgb(c: Exclude<CoverClass, 0>, season: Season, light: boolean, n = 0.5): Rgb {
	let rgb = COVER_SEASON[season][c];
	if (season === 'autumn' && c === 1) rgb = n < 0.33 ? AUTUMN_LEAF[0] : n < 0.66 ? AUTUMN_LEAF[1] : AUTUMN_LEAF[2];
	return light ? rgb : [rgb[0] * 0.62, rgb[1] * 0.62, rgb[2] * 0.62];
}

/** Value noise on the sheet: woods, fields and clearings in patches, not in bands. */
const hash2 = (a: number, b: number) => {
	const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
	return h - Math.floor(h);
};
export function valueNoise(x: number, y: number): number {
	const i = Math.floor(x);
	const j = Math.floor(y);
	const u = x - i;
	const v = y - j;
	const su = u * u * (3 - 2 * u);
	const sv = v * v * (3 - 2 * v);
	const h00 = hash2(i, j);
	const h01 = hash2(i, j + 1);
	const a = h00 + (hash2(i + 1, j) - h00) * su;
	const b = h01 + (hash2(i + 1, j + 1) - h01) * su;
	return a + (b - a) * sv;
}
/** Two octaves at the scale of a county: which hills were cleared, which kept their woods. */
export const coverNoise = (x: number, y: number) => 0.65 * valueNoise(x / 7, y / 7) + 0.35 * valueNoise(x / 2.3 + 40, y / 2.3 + 40);

/**
 * The cover's places, on the fish-eyed sheet: the west coast, where the tide goes out for kilometres
 * (Ganghwa to Mokpo, lon 124–127.2, lat 34.2–38.9); the conifer north past the Yalu (lat 40.6+); and the
 * rice line (lat 39.3): north of it the lowlands are dry fields of millet and barley, south of it paddies.
 * `lats` reads a sheet y back to a latitude near lon 127 (for the snow line).
 */
export type CoverZones = { wx0: number; wx1: number; wy0: number; wy1: number; northY: number; riceY: number; lats: [number, number][] };
export function coverZones(): CoverZones {
	const [wx0, wy0] = cosmosProject(124, 38.9);
	const [wx1, wy1] = cosmosProject(127.2, 34.2);
	const lats: [number, number][] = [];
	for (let lat = 46; lat >= 31; lat -= 1) lats.push([cosmosProject(127, lat)[1], lat]);
	return { wx0, wx1, wy0, wy1, northY: cosmosProject(127, 40.6)[1], riceY: cosmosProject(127, 39.3)[1], lats };
}
/** Latitude at a sheet y (fish-eyed), from the zones' table. */
export function latAt(z: CoverZones, y: number): number {
	const t = z.lats;
	if (y <= t[0][0]) return t[0][1];
	for (let k = 1; k < t.length; k++)
		if (y <= t[k][0]) {
			const [y0, l0] = t[k - 1];
			const [y1, l1] = t[k];
			return l0 + ((y - y0) / (y1 - y0 || 1)) * (l1 - l0);
		}
	return t[t.length - 1][1];
}

/**
 * How white the ground lies in a season (0–1): the snow line falls with latitude, so in winter Goguryeo's
 * mountains and the Gaema Plateau are deep in snow, the north's plains dusted, and the south white only on
 * its high ridges; in spring and autumn only the high north (Mt. Taebek, the Gaema ranges) keeps it.
 */
export function snowCover(v: number, lat: number, slope: number, season: Season): number {
	if (v <= 0) return 0;
	const line =
		lat >= 41.5 ? 0 : lat >= 40 ? ((41.5 - lat) / 1.5) * 200 : lat >= 38 ? 200 + ((40 - lat) / 2) * 350 : lat >= 36 ? 550 + ((38 - lat) / 2) * 350 : 900 + (36 - lat) * 220;
	const lift = season === 'winter' ? 0 : season === 'frost' ? 950 : season === 'spring' ? 1350 : season === 'autumn' ? 1750 : 2450;
	const t = (v - line - lift) / 380;
	let a = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
	/* the northern plains under a thin winter dusting */
	if (season === 'winter' && lat > 39.2) a = Math.max(a, Math.min(0.3, (lat - 39.2) * 0.22));
	return a * (1 - Math.min(1, slope * 2.5) * 0.45);
}

export function coverClass(v: number, l: number, r: number, u: number, dn: number, cellMetres: number, x: number, y: number, z: CoverZones, n = coverNoise(x, y)): CoverClass {
	const westCoast = x > z.wx0 && x < z.wx1 && y > z.wy0 && y < z.wy1;
	const shoreLand = v > 0 && Math.min(l, r, u, dn) <= 0;
	if (v <= 0) {
		/* shallow water against the land on the west coast: mud flats */
		return westCoast && (v > -6 || (v > -14 && Math.max(l, r, u, dn) > 0)) ? 6 : 0;
	}
	const slope = Math.hypot(r - l, dn - u) / 2 / cellMetres;
	if (shoreLand && v < 14 && slope < 0.04 && !westCoast) return 5;
	if (v > 2300) return 4;
	if (v > 1850) return 9;
	const north = y < z.riceY;
	/* the valley floors and coastal plains: paddies south of the rice line, dry fields north of it */
	if (v < 90 && slope < 0.025) return north ? 7 : n > 0.8 ? 7 : 3;
	/* gentle ground below the hills: fields, with woodlots and village groves */
	if (v < 220 && slope < 0.06) return n > 0.7 ? 1 : n < 0.3 ? 8 : 7;
	/* the low hills, cut over for fuel and grazing: scrub and grass where the noise says cleared */
	if (v < 420 && slope < 0.13 && n < 0.34) return n < 0.2 ? 8 : 7;
	/* the high plateau's flat tops: burnt-over fields (hwajeon) and open larch meadow among the conifers */
	if (v > 750 && slope < 0.05 && north && n < 0.38) return n < 0.2 ? 8 : 7;
	/* the far north (past the Yalu) and the high ground keep the conifers */
	if (v > 1100 || (y < z.northY && v > 400)) return 2;
	return 1;
}

/**
 * The mountains a god stands on (the Mythical layer's own): their summits are painted gold the way the
 * high ranges are painted with snow (Heewon, 2026-12-09). lon, lat of the summit; its height in metres
 * (survey, RECORD); the reach of the cap in km. The gold covers the ground above two-fifths of the summit's
 * height within that reach (of the highest the bake holds there), so a broad massif gets a crown and a low
 * holy hill a small gilt top.
 */
const SACRED_PEAKS: [number, number, number, number][] = [
	[128.0775, 42.0063, 2744, 40], // Mt. Taebek: the bear woman, Hwanung's descent
	[128.1208, 35.8231, 1430, 18], // Gayasan: Jeonggyeon Moju
	[127.7308, 35.3369, 1915, 30], // Jirisan: the Holy Mother
	[126.5331, 33.3617, 1947, 20], // Hallasan: Seolmundae
	[129.3452, 35.8018, 745, 12], // Tohamsan: Talhae, god of the Eastern Peak
	[128.943, 35.958, 830, 11], // Golhwa: one of the three goddesses
	[128.78, 35.68, 690, 11], // Hyeollye: one of the three goddesses
	[129.2386, 35.8325, 100, 6] // Nangsan (Narim): one of the three goddesses
];

export function reliefPaint(f: ReliefField, light: boolean, season: Season = 'summer'): ReliefLayers {
	const key = `${f.key}|${light}|${season}`;
	const hit = shades.get(key);
	if (hit) return hit;
	if (shades.size > 8) shades.clear();
	const { nx, ny, m } = f;
	const tint = document.createElement('canvas');
	const shade = document.createElement('canvas');
	const lift = document.createElement('canvas');
	const cover = document.createElement('canvas');
	const snow = document.createElement('canvas');
	tint.width = shade.width = lift.width = cover.width = snow.width = nx;
	tint.height = shade.height = lift.height = cover.height = snow.height = ny;
	const ti = tint.getContext('2d')!.createImageData(nx, ny);
	const si = shade.getContext('2d')!.createImageData(nx, ny);
	const li = lift.getContext('2d')!.createImageData(nx, ny);
	const ci = cover.getContext('2d')!.createImageData(nx, ny);
	const ni = snow.getContext('2d')!.createImageData(nx, ny);
	let snowy = false;
	const gold = document.createElement('canvas');
	gold.width = nx;
	gold.height = ny;
	const gi = gold.getContext('2d')!.createImageData(nx, ny);
	let gilt = false;
	/** Land cover only near the peninsula, where the classes below hold (East Asia's temperate coasts). */
	const covered = f.scope === 'samhan' || f.scope === 'sphere';
	/*
	 * The sacred summits on this sheet (every field: the 3D peninsula's base ground is the wide cosmos
	 * field): their middles in its own fish-eyed units, their reach, and the highest the bake holds there,
	 * since the bake smooths a summit below its survey height. A coarse field's cap reaches a few cells out.
	 */
	const cell = f.box.w / (nx - 1);
	const sacred = SACRED_PEAKS.map(([lon, lat, top, km]) => {
		const [x, y] = cosmosProject(lon, lat);
		return { x, y, r: Math.max(km / KM_PER_UNIT, cell * (covered ? 5 : 2.2)), top };
	})
		.filter((p) => p.x > f.box.x - p.r && p.x < f.box.x + f.box.w + p.r && p.y > f.box.y - p.r && p.y < f.box.y + f.box.h + p.r)
		.map((p) => {
			const i0 = Math.max(0, Math.floor(((p.x - p.r - f.box.x) / f.box.w) * (nx - 1)));
			const i1 = Math.min(nx - 1, Math.ceil(((p.x + p.r - f.box.x) / f.box.w) * (nx - 1)));
			const j0 = Math.max(0, Math.floor(((p.y - p.r - f.box.y) / f.box.h) * (ny - 1)));
			const j1 = Math.min(ny - 1, Math.ceil(((p.y + p.r - f.box.y) / f.box.h) * (ny - 1)));
			let hi = 0;
			for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) hi = Math.max(hi, m[j * nx + i]);
			return { ...p, top: Math.min(p.top, hi) };
		})
		.filter((p) => p.top > 20);
	const zones = coverZones();
	const cellMetres = (f.box.w / (nx - 1)) * KM_PER_UNIT * 1000;
	/**
	 * The height wash: land lightens as it climbs, over the nations' colours too, so a coastal plain and
	 * a ridge of the same kingdom no longer read alike. Set for Korea's own heights on Samhan and the
	 * Ecumene (white by ~1,800 m), for Asia's on the wide frames.
	 */
	const liftTop = f.scope === 'samhan' || f.scope === 'sphere' ? 1800 : 4800;
	const liftRgb: Rgb = light ? [255, 255, 255] : [246, 238, 222];
	const LIFT_MAX = light ? 0.5 : 0.4;
	const metresPerCell = ((f.box.w / (nx - 1)) * KM_PER_UNIT * 1000) / EXAG[f.scope];
	/**
	 * A close patch samples the ground finer, so its slopes come out steeper and its shade darker than the
	 * same hills on the whole-peninsula sheet. Read the slope as if at the Samhan sheet's own spacing (one
	 * sample per ~0.72 sheet units), so zooming in keeps the light of the wide view.
	 */
	const cellUnits = f.box.w / (nx - 1);
	const slopeK = Math.min(1, Math.sqrt(cellUnits / 0.72));
	/**
	 * The bands are set for Asia's high ranges; Korea's mountains (1,000–1,900 m, Mt. Taebek 2,744) barely
	 * touched the first. On a peninsula-sized window the tint reads the land at about twice its height,
	 * so the Great Spine and the northern plateau colour as highlands.
	 */
	const tintK = f.scope === 'samhan' && f.box.w < 4000 ? 2.1 : 1;
	const flat = SUN[2];
	const deep: Rgb = light ? [40, 84, 132] : [2, 22, 40];
	const shelf: Rgb = light ? [214, 234, 244] : [40, 120, 150];
	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const p = j * nx + i;
			if (f.inside && !f.inside[p]) continue;
			const v = m[p];
			const o = p * 4;
			const abyss = !!f.abyss?.[p];
			if (abyss) {
				/**
				 * A dark veil whose strength follows the depth. The floor and the rim stay
				 * the painted hell; only the bowl and the chasms go dark.
				 */
				const depth = Math.min(1, Math.max(0, -v) / 7200);
				ti.data[o] = light ? 22 : 8;
				ti.data[o + 1] = light ? 12 : 4;
				ti.data[o + 2] = light ? 16 : 6;
				ti.data[o + 3] = (0.05 + 0.82 * depth) * 255;
			} else if (v > 0) {
				const b = band(v * tintK);
				ti.data[o] = b.rgb[0];
				ti.data[o + 1] = b.rgb[1];
				ti.data[o + 2] = b.rgb[2];
				ti.data[o + 3] = b.a * 255;
			} else {
				const t = smooth(-v / 5200);
				const rgb = mix(shelf, deep, t);
				ti.data[o] = rgb[0];
				ti.data[o + 1] = rgb[1];
				ti.data[o + 2] = rgb[2];
				ti.data[o + 3] = (v > -220 ? 0.22 : 0.08 + 0.46 * t) * 255;
			}
			const l = m[j * nx + Math.max(0, i - 1)];
			const r = m[j * nx + Math.min(nx - 1, i + 1)];
			const u = m[Math.max(0, j - 1) * nx + i];
			const dn = m[Math.min(ny - 1, j + 1) * nx + i];
			/** The sea floor shades at a third of the land's strength. The underworld shades in full. */
			const k = abyss || v > 0 ? 1 : 0.35;
			const gx = (((r - l) / 2) * k * slopeK) / metresPerCell;
			const gy = (((dn - u) / 2) * k * slopeK) / metresPerCell;
			const len = Math.hypot(gx, gy, 1);
			const wx = f.box.x + i * (f.box.w / (nx - 1));
			const west = westEase(wx);
			const shadeAmp = abyss ? 1 : 1 - 0.7 * west;
			const s = (-gx * SUN[0] - gy * SUN[1] + SUN[2]) / len - flat;
			if (s < 0) {
				/* Heewon, 2026-12-09: the shadows had too much contrast at every zoom; softer and capped lower */
				si.data[o + 3] = Math.min(1, -s * 1.4) * (light ? 100 : 120) * shadeAmp;
			} else {
				si.data[o] = si.data[o + 1] = si.data[o + 2] = 255;
				si.data[o + 3] = Math.min(1, s * 1.8) * (light ? 90 : 55) * shadeAmp;
			}
			if (v > 0 && west > 0.05) {
				ti.data[o + 3] *= 1 - 0.45 * west;
			}
			if (covered && !abyss) {
				const wy = f.box.y + j * (f.box.h / (ny - 1));
				const n = coverNoise(wx, wy);
				let c = coverClass(v, l, r, u, dn, cellMetres, wx, wy, zones, n);
				/* a river's own banks are fields, not beach; its mouth on the flats is reed marsh */
				if (c === 5 || ((c === 3 || c === 7) && v < 8)) {
					const ch = channelAt(...unfishFast(wx, wy));
					if (c === 5 && ch > 0.03) c = 3;
					else if (c !== 5 && ch > 0.08) c = 10;
				}
				if (c) {
					const rgb = coverRgb(c, season, light, valueNoise(wx * 1.7, wy * 1.7));
					ci.data[o] = rgb[0];
					ci.data[o + 1] = rgb[1];
					ci.data[o + 2] = rgb[2];
					ci.data[o + 3] = COVER_ALPHA[c] * 255;
				}
				const sn = snowCover(v, latAt(zones, wy), Math.hypot(r - l, dn - u) / 2 / cellMetres, season);
				if (sn > 0.02) {
					snowy = true;
					ni.data[o] = light ? 250 : 222;
					ni.data[o + 1] = light ? 252 : 228;
					ni.data[o + 2] = 255;
					ni.data[o + 3] = sn * (light ? 0.78 : 0.62) * 255;
				}
			}
			if (v > 0 && !abyss && sacred.length) {
				const wy = f.box.y + j * (f.box.h / (ny - 1));
				for (const q of sacred) {
					const d = Math.hypot(wx - q.x, wy - q.y);
					if (d > q.r || v < q.top * 0.42) continue;
					/* gold, fading in from the cap's lower edge */
					const g = Math.min(1, (v - q.top * 0.42) / (q.top * 0.16)) * (1 - (d / q.r) ** 4);
					if (g <= 0) continue;
					gilt = true;
					gi.data[o] = light ? 236 : 226;
					gi.data[o + 1] = light ? 168 : 158;
					gi.data[o + 2] = light ? 20 : 24;
					gi.data[o + 3] = Math.max(gi.data[o + 3], g * 0.95 * 255);
				}
			}
			if (v > 0 && !abyss) {
				li.data[o] = liftRgb[0];
				li.data[o + 1] = liftRgb[1];
				li.data[o + 2] = liftRgb[2];
				li.data[o + 3] = Math.min(1, v / liftTop) ** 0.75 * LIFT_MAX * (1 - 0.6 * west) * 255;
			}
		}
	}
	tint.getContext('2d')!.putImageData(ti, 0, 0);
	shade.getContext('2d')!.putImageData(si, 0, 0);
	lift.getContext('2d')!.putImageData(li, 0, 0);
	/* the classes meet softly, as woods thin into fields, not along a cell's edge */
	const raw = document.createElement('canvas');
	raw.width = nx;
	raw.height = ny;
	raw.getContext('2d')!.putImageData(ci, 0, 0);
	const cg = cover.getContext('2d')!;
	cg.filter = `blur(${Math.max(0.6, nx / 900).toFixed(2)}px)`;
	cg.drawImage(raw, 0, 0);
	cg.filter = 'none';
	if (snowy) {
		raw.getContext('2d')!.putImageData(ni, 0, 0);
		const sg = snow.getContext('2d')!;
		sg.filter = `blur(${Math.max(0.6, nx / 1100).toFixed(2)}px)`;
		sg.drawImage(raw, 0, 0);
		sg.filter = 'none';
	}
	if (gilt) {
		raw.getContext('2d')!.putImageData(gi, 0, 0);
		const gg = gold.getContext('2d')!;
		gg.filter = `blur(${Math.max(0.6, nx / 1100).toFixed(2)}px)`;
		gg.drawImage(raw, 0, 0);
		gg.filter = 'none';
	}
	const out = { key, box: f.box, tint, shade, lift, cover: covered ? cover : undefined, snow: covered && snowy ? snow : undefined, gold: gilt ? gold : undefined };
	shades.set(key, out);
	return out;
}

/**
 * Where the trees stand, from the close bake (MAP_TERRAIN_FINE, ~1 km a sample): where the ground says
 * forest (`coverClass` on the fish-eyed sheet, so the trees and the painted cover agree), in groves with
 * clearings between them. Points are on the plain sheet (not fish-eyed). `kind` 1 is broadleaf, 2 pine and
 * fir; a share of the southern woods is Korean red pine. `m` is the ground's height and `lat` its latitude,
 * for the season's snow.
 */
export type TreeSpot = { x: number; y: number; kind: 1 | 2; r: number; m: number; lat: number };
export function forestSpots(fine: Int16Array, stride: number): TreeSpot[] {
	const f = MAP_TERRAIN_FINE;
	const nx = f.nx;
	const dx = f.w / (f.nx - 1);
	const dy = f.h / (f.ny - 1);
	const cellMetres = dx * KM_PER_UNIT * 1000;
	const zones = coverZones();
	const out: TreeSpot[] = [];
	let seed = 7;
	const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
	/** The bake's window ends in straight lines; thin the trees toward it so the woods fade, never stop at a ruler's edge. */
	const rim = Math.min(f.w, f.h) * 0.14;
	for (let j = 1; j < f.ny - 1; j += stride)
		for (let i = 1; i < nx - 1; i += stride) {
			const p = j * nx + i;
			if (fine[p] <= 30) continue;
			/* a few cells back from the shore: the painted coast is drawn smoother than the bake, and a tree never stands in the sea */
			const rr = 3;
			if (i < rr || j < rr || i >= nx - rr || j >= f.ny - rr) continue;
			if (fine[p - rr] <= 0 || fine[p + rr] <= 0 || fine[p - rr * nx] <= 0 || fine[p + rr * nx] <= 0) continue;
			const x = f.x + i * dx;
			const y = f.y + j * dy;
			const [fx, fy] = fishEye(x, y);
			const n = coverNoise(fx, fy);
			const c = coverClass(fine[p], fine[p - 1], fine[p + 1], fine[p - nx], fine[p + nx], cellMetres, fx, fy, zones, n);
			if (c !== 1 && c !== 2) continue;
			const edge = Math.min(x - f.x, f.x + f.w - x, y - f.y, f.y + f.h - y) / rim;
			const fade = Math.min(1, Math.max(0, edge)) ** 1.5;
			/* groves: about half the forest ground wooded thickly, the rest open */
			const wood = Math.min(1, Math.max(0, (n - 0.42) / 0.2));
			if (rnd() > wood * fade) continue;
			const lat = latAt(zones, fy);
			for (let g = 0; g < 2; g++) {
				const r = rnd();
				const kind: 1 | 2 = c === 1 && r < 0.28 ? 2 : c;
				out.push({ x: x + (rnd() - 0.5) * dx * stride, y: y + (rnd() - 0.5) * dy * stride, kind, r, m: fine[p], lat });
			}
		}
	return out;
}
