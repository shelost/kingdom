/**
 * The baked ground of a regional map (scripts/bake-region-maps.mjs), loaded and painted:
 * the projection back from its numbers, the relief grid, and one canvas that the terrain mesh
 * wears: hypsometric land, sea by depth, a soft hillshade, the political wash, borders, rivers.
 */
import { geoAlbers, geoConicConformal, type GeoProjection } from 'd3-geo';
import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RedFormat } from 'three';
import { coverNoise, coverRgb, valueNoise } from '$lib/worldRelief';
import type { RegionSpec } from './types';

type Pt = [number, number];

export interface RegionGround {
	id: string;
	projection: { kind: 'albers' | 'conformal'; parallels: [number, number]; rotate: [number, number]; center: [number, number]; scale: number; translate: [number, number] };
	frame: { x: number; y: number; w: number; h: number };
	/** Set on a wider world baked under a region: the region's id. */
	outer?: string | null;
	nx: number;
	ny: number;
	countries: Pt[][];
	states: { id: string; name: string; fill: string; rings: Pt[][] }[] | null;
	stateLines: Pt[][] | null;
	rivers: { name: string; rank: number; pts: Pt[] }[];
}

export interface Region {
	ground: RegionGround;
	/** metres, nx × ny from the north-west corner, spikes removed */
	grid: Float32Array;
	proj: GeoProjection;
	/** metres across the frame, east to west at its middle */
	widthM: number;
	/**
	 * The wider, coarser world the region lies on (greece-world under greece), in the same projection and
	 * scale, so a frame fraction outside 0…1 still names a point on it. Null where the region stands alone.
	 */
	outer: Region | null;
}

/** Regions that lie on a wider world bake. */
const OUTER: Record<string, string> = { greece: 'greece-world', 'greece-world': 'greece-globe', america: 'america-globe' };

/** The region and the wider worlds under it, finest first. */
export function levelsOf(r: Region): Region[] {
	const out: Region[] = [];
	for (let l: Region | null = r; l; l = l.outer) out.push(l);
	return out;
}

const cache = new Map<string, Promise<Region>>();

export function loadRegion(id: string): Promise<Region> {
	let p = cache.get(id);
	if (!p) {
		p = (async () => {
			const [ground, buf, outer] = await Promise.all([
				fetch(`/region/${id}.json`).then((r) => r.json() as Promise<RegionGround>),
				fetch(`/region/${id}-terrain.bin`).then((r) => r.arrayBuffer()),
				OUTER[id] ? loadRegion(OUTER[id]).catch(() => null) : Promise.resolve(null)
			]);
			const raw = new Int16Array(buf);
			const grid = despike(raw, ground.nx, ground.ny);
			const P = ground.projection;
			const proj = (P.kind === 'albers' ? geoAlbers() : geoConicConformal())
				.parallels(P.parallels)
				.rotate(P.rotate)
				.center(P.center)
				.scale(P.scale)
				.translate(P.translate);
			const f = ground.frame;
			const a = proj.invert!([f.x, f.y + f.h / 2]);
			const b = proj.invert!([f.x + f.w, f.y + f.h / 2]);
			const widthM = a && b ? haversine(a as Pt, b as Pt) : 1e6;
			return { ground, grid, proj, widthM, outer };
		})();
		cache.set(id, p);
	}
	return p;
}

function haversine([lo1, la1]: Pt, [lo2, la2]: Pt) {
	const r = Math.PI / 180;
	const s = Math.sin(((la2 - la1) * r) / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin(((lo2 - lo1) * r) / 2) ** 2;
	return 2 * 6_371_000 * Math.asin(Math.sqrt(s));
}

/** Tile seams leave the odd lone spike; a point far above or below all its neighbours takes their mean. */
function despike(raw: Int16Array, nx: number, ny: number): Float32Array {
	const out = Float32Array.from(raw);
	for (let j = 1; j < ny - 1; j++)
		for (let i = 1; i < nx - 1; i++) {
			const k = j * nx + i;
			const n = [raw[k - 1], raw[k + 1], raw[k - nx], raw[k + nx]];
			const mean = (n[0] + n[1] + n[2] + n[3]) / 4;
			if (Math.abs(raw[k] - mean) > 900 && n.every((v) => Math.abs(raw[k] - v) > 700)) out[k] = mean;
		}
	return out;
}

/** Metres at frame-fraction (u, v), bilinear. */
export function metresAtUV(r: Region, u: number, v: number): number {
	const { nx, ny } = r.ground;
	const x = Math.max(0, Math.min(nx - 1.001, u * (nx - 1)));
	const y = Math.max(0, Math.min(ny - 1.001, v * (ny - 1)));
	const i = Math.floor(x);
	const j = Math.floor(y);
	const fx = x - i;
	const fy = y - j;
	const g = r.grid;
	const a = g[j * nx + i];
	const b = g[j * nx + i + 1];
	const c = g[(j + 1) * nx + i];
	const d = g[(j + 1) * nx + i + 1];
	return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
}

/** The outer world's frame fractions for a frame fraction of the region (outside 0…1 too). */
export function outerUV(r: Region, u: number, v: number): Pt | null {
	const o = r.outer;
	if (!o) return null;
	const f = r.ground.frame;
	const F = o.ground.frame;
	return [(f.x + u * f.w - F.x) / F.w, (f.y + v * f.h - F.y) / F.h];
}

const inside = (u: number, v: number) => u >= 0 && u <= 1 && v >= 0 && v <= 1;

/**
 * Metres at a frame fraction of the region, read off the outer world where the region's own grid ends,
 * faded to the open sea only at the outermost edge.
 */
export function groundMetres(r: Region, u: number, v: number): number {
	if (!r.outer) return metresAtUV(r, u, v) * edgeFade(u, v, r.ground.frame.w / r.ground.frame.h);
	if (inside(u, v)) return metresAtUV(r, u, v);
	const o = outerUV(r, u, v)!;
	return groundMetres(r.outer, o[0], o[1]);
}

/** Whether a frame fraction of the region lies on any ground (its own or a wider world's). */
export function onGround(r: Region, u: number, v: number, pad = 0.01): boolean {
	if (!r.outer) return u > pad && u < 1 - pad && v > pad && v < 1 - pad;
	const o = outerUV(r, u, v)!;
	return onGround(r.outer, o[0], o[1], pad);
}

/** How dry the ground is at a frame fraction of the region, from the finest level that holds it. */
export function dryAt(r: Region, id: string, u: number, v: number): number {
	if (!inside(u, v) && r.outer) {
		const o = outerUV(r, u, v)!;
		return dryAt(r.outer, id, o[0], o[1]);
	}
	const { nx, ny } = r.ground;
	const i = Math.max(0, Math.min(nx - 1, Math.round(u * (nx - 1))));
	const j = Math.max(0, Math.min(ny - 1, Math.round(v * (ny - 1))));
	return baseOf(r, id).dry[j * nx + i];
}

/** The latitude at a frame fraction of the region. */
export function latAtUV(r: Region, u: number, v: number): number {
	const f = r.ground.frame;
	return r.proj.invert!([f.x + u * f.w, f.y + v * f.h])?.[1] ?? 0;
}

/** A lon/lat as frame fractions (u across, v down), or null off the map. */
export function uvOf(r: Region, lon: number, lat: number): Pt | null {
	const p = r.proj([lon, lat]);
	if (!p) return null;
	const f = r.ground.frame;
	return [(p[0] - f.x) / f.w, (p[1] - f.y) / f.h];
}

/* ———————————————————————— the 2024 vote by county (America) ———————————————————————— */

/** A county of the lower forty-eight: its FIPS code, name, state, 2024 votes for Trump and Harris, and its shape (projected). */
export interface County {
	f: string;
	n: string;
	s: string;
	g: number;
	d: number;
	t: number;
	/** People, July 2024. */
	p: number;
	/** White, Hispanic, Black, Asian, Native, other: per cent (Hispanic of any race; the rest not Hispanic). */
	m: [number, number, number, number, number, number];
	r: Pt[][];
}
let counties: Promise<County[]> | null = null;
export function loadCounties(): Promise<County[]> {
	counties ??= fetch('/region/america-counties.json').then((r) => (r.ok ? (r.json() as Promise<County[]>) : []));
	return counties;
}

/** A county's colour on the election map: red or blue by the winner, deeper with the margin. */
export function countyColor(c: County): string {
	const two = c.g + c.d;
	if (!two) return '#b9b4c4';
	const s = c.g / two;
	const t = Math.min(1, Math.abs(s - 0.5) * 2.6);
	const [a, b] = s >= 0.5 ? [rgb('#f0d9d7'), rgb('#b01c22')] : [rgb('#d9e0f2'), rgb('#1b4fa6')];
	const c2 = mix(a, b, Math.pow(t, 0.8));
	return `rgb(${c2.map((x) => Math.round(x)).join(',')})`;
}

/** Which county holds a projected point: a coarse grid of bounding boxes, then the rings. */
export function countyFinder(list: County[]): (x: number, y: number) => County | null {
	const boxes = list.map((c) => {
		let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
		for (const ring of c.r) for (const [x, y] of ring) (x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (x1 = Math.max(x1, x)), (y1 = Math.max(y1, y));
		return [x0, y0, x1, y1];
	});
	const cell = 20;
	const grid = new Map<string, number[]>();
	boxes.forEach(([x0, y0, x1, y1], k) => {
		for (let gx = Math.floor(x0 / cell); gx <= Math.floor(x1 / cell); gx++)
			for (let gy = Math.floor(y0 / cell); gy <= Math.floor(y1 / cell); gy++) {
				const key = gx + ',' + gy;
				const l = grid.get(key);
				if (l) l.push(k);
				else grid.set(key, [k]);
			}
	});
	const inRing = (ring: Pt[], x: number, y: number) => {
		let inside = false;
		for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
			const [xi, yi] = ring[i];
			const [xj, yj] = ring[j];
			if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
		}
		return inside;
	};
	return (x, y) => {
		for (const k of grid.get(Math.floor(x / cell) + ',' + Math.floor(y / cell)) ?? []) {
			const [x0, y0, x1, y1] = boxes[k];
			if (x < x0 || x > x1 || y < y0 || y > y1) continue;
			let n = 0;
			for (const ring of list[k].r) if (inRing(ring, x, y)) n++;
			if (n % 2 === 1) return list[k];
		}
		return null;
	};
}

/* ———————————————————————— painting ———————————————————————— */

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const smooth = (a: number, b: number, x: number) => {
	const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/** The Elevation layer's ramp: a painted atlas, green lowlands to pale stone and snow. */
const HYPSO: [number, RGB][] = [
	[0, rgb('#7fa36a')],
	[300, rgb('#a3b373')],
	[800, rgb('#d2c486')],
	[1500, rgb('#c19a68')],
	[2300, rgb('#9c7b62')],
	[3000, rgb('#c9beb2')],
	[3800, rgb('#f4f2ee')]
];
function ramp(stops: [number, RGB][], m: number): RGB {
	if (m <= stops[0][0]) return stops[0][1];
	for (let i = 1; i < stops.length; i++)
		if (m <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (m - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
	return stops[stops.length - 1][1];
}
/** The sea floor under the water (the Samhan map's water draws over it): shelf to deep. */
const FLOOR_SHALLOW = rgb('#3f7f86');
const FLOOR_DEEP = rgb('#0d2c4a');
export const DEEP_SEA = { light: '#1d4f86', dark: '#08243f' };

/**
 * How dry the land is, 0 (forest country) to 1 (desert), from where it lies. The Samhan map reads its
 * cover from height and slope; a continent needs its rain as well (INVENTION in detail, true in outline:
 * the hundredth meridian, the Great Basin, the Sonoran and Mojave, Greece's dry south, Libya and Egypt).
 */
function dryness(id: string, lon: number, lat: number): number {
	if (id === 'america') {
		const w = smooth(23.5, 25.5, lat) * smooth(50.5, 48.5, lat) * smooth(-127, -124.5, lon) * smooth(-65, -67.5, lon);
		return w > 0.999 ? lower48Dryness(lon, lat) : americasDryness(lon, lat) * (1 - w) + (w > 0 ? lower48Dryness(lon, lat) * w : 0);
	}
	const w = smooth(-1, 1.5, lon) * smooth(61, 58.5, lon) * smooth(19, 21.5, lat) * smooth(52, 49.5, lat);
	return w > 0.999 ? greekWorldDryness(lon, lat) : worldDryness(lon, lat) * (1 - w) + (w > 0 ? greekWorldDryness(lon, lat) * w : 0);
}

/** The Americas beyond the lower forty-eight: boreal Canada and Alaska, the tundra, Mexico dry in the north and green in the south. */
function americasDryness(lon: number, lat: number): number {
	if (lat > 50) return 0.12 + smooth(62, 68, lat) * 0.25 + smooth(-112, -104, lon) * smooth(52, 50, lat) * 0.4;
	if (lat < 33 && lat > 22) {
		/* Baja and the Sonoran and Chihuahuan deserts; the Sierra Madre greener */
		const sierra = Math.exp(-(((lon + 105.5 + (lat - 26) * 0.45) / 1.4) ** 2));
		return Math.max(0.35, 0.9 - sierra * 0.35 - smooth(-99, -97, lon) * 0.45);
	}
	if (lat <= 22) return 0.18 + smooth(-89, -88, lon) * smooth(19, 21, lat) * 0.25;
	return 0.3;
}

/**
 * The Old World beyond the Mediterranean, in outline: the Sahara and Arabia, the Sahel and the Congo's forest,
 * the Horn, India's monsoon and the Thar, the steppes and deserts of Central Asia, Europe's forest, the taiga and tundra.
 */
function worldDryness(lon: number, lat: number): number {
	if (lat > 66) return 0.35;
	if (lat > 50) return 0.12 + smooth(48, 56, lon) * smooth(56, 52, lat) * 0.45;
	/* Central Asia: the Kazakh steppe, the Karakum and Kyzylkum, the Taklamakan, the Gobi */
	if (lon > 48 && lat > 36) return lon > 75 && lat < 42 ? 0.92 : 0.62 + smooth(46, 42, lat) * 0.25;
	/* India and beyond: the monsoon's wet east, the Thar's desert in the west */
	if (lon > 66 && lat < 36) {
		const thar = smooth(76, 72, lon) * smooth(22, 24.5, lat) * smooth(31, 29, lat);
		return Math.max(0.15 + smooth(85, 78, lon) * 0.25, thar * 0.9, smooth(30, 27, lat) * smooth(66, 70, lon) * smooth(72, 68, lon) * 0.8);
	}
	/* Iberia and Europe's west */
	if (lon < 0 && lat > 36) return 0.25 + smooth(43, 38, lat) * 0.3;
	/* the Sahara and Arabia */
	if (lat > 15) return 0.97 - smooth(17, 15, lat) * 0.15 - smooth(-14, -16.5, lon) * smooth(15, 18, lat) * 0.1;
	/* the Horn and East Africa */
	const horn = smooth(39, 43, lon) * smooth(-2, 3, lat) * (lon < 66 ? 1 : 0);
	/* the Sahel, then the forest */
	const sahel = lat > 0 ? smooth(5, 13, lat) : smooth(-6, -12, lat) * 0.6;
	return Math.max(0.12 + sahel * 0.55, horn * 0.8);
}

function lower48Dryness(lon: number, lat: number): number {
	{
		let d = smooth(-97.5, -103, lon) * 0.62;
		/* the deserts: Mojave, Sonoran, Chihuahuan, the Great Basin, the Colorado Plateau's red rock */
		const sw = smooth(37.8, 35.6, lat) * smooth(-119.2, -117.2, lon) * smooth(-102, -104.5, lon);
		const basin = smooth(43.6, 42, lat) * smooth(36, 37.5, lat) * smooth(-121, -119.5, lon) * smooth(-110.8, -112.5, lon);
		d = Math.max(d, sw * 0.95, basin * 0.85);
		/* the Pacific Northwest's rain forest, west of the Cascades */
		d *= 1 - smooth(-120.6, -122.2, lon) * smooth(41, 43, lat);
		/* California's coast and valley: golden grass and chaparral */
		if (lon < -117 && lat < 41 && lat > 32) d = Math.max(d, 0.55);
		/* the Texas brush country */
		d = Math.max(d, smooth(-97.2, -99.5, lon) * smooth(31.5, 29.5, lat) * 0.6);
		return Math.min(1, d);
	}
}

/** The Nile's course, lon at a lat, from the delta's head down to Aswan (Natural Earth, simplified). */
function nileLon(lat: number): number {
	const P: [number, number][] = [
		[24.0, 32.9],
		[25.0, 32.85],
		[25.7, 32.65],
		[26.15, 32.7],
		[26.6, 31.9],
		[27.2, 31.2],
		[28.1, 30.75],
		[29.0, 30.95],
		[30.1, 31.25]
	];
	if (lat <= P[0][0]) return P[0][1];
	for (let i = 1; i < P.length; i++) if (lat <= P[i][0]) return P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * (lat - P[i - 1][0])) / (P[i][0] - P[i - 1][0]);
	return P[P.length - 1][1];
}

/** Distance in degrees from a point to a segment, lon scaled by the latitude. */
function segDeg(lon: number, lat: number, a: [number, number], b: [number, number]): number {
	const k = Math.cos((lat * Math.PI) / 180);
	const px = (lon - a[0]) * k;
	const py = lat - a[1];
	const bx = (b[0] - a[0]) * k;
	const by = b[1] - a[1];
	const t = Math.max(0, Math.min(1, (px * bx + py * by) / (bx * bx + by * by)));
	return Math.hypot(px - bx * t, py - by * t);
}

/**
 * The Greek world and its neighbours, how dry, from where they lie (true in outline, drawn freehand):
 * Europe north of the Balkans in forest, the Pontic steppe, Greece's dry south, the Anatolian and Iranian
 * plateaus, the Levant's green coast and the Syrian desert behind it, the two rivers' watered plain, the
 * Sahara and Arabia, broken by the Nile's green thread and the Delta.
 */
function greekWorldDryness(lon: number, lat: number): number {
	/* the Mediterranean north: forest past the Balkans and the Alps, drier to the south */
	let d = 0.55 - smooth(39.2, 41.5, lat) * 0.3 - smooth(42, 45.5, lat) * 0.12;
	/* the Pontic and Caspian steppe, north of the Black Sea and the Caucasus */
	d = Math.max(d, smooth(45.2, 46.8, lat) * smooth(28.5, 31, lon) * 0.62);
	/* the Anatolian plateau, the Armenian highland, Iran's plateau */
	const anatolia = smooth(29.5, 31, lon) * smooth(41, 40, lat) * smooth(37.2, 38.2, lat) * smooth(45, 43, lon);
	d = Math.max(d, (0.48 * smooth(29, 30, lon) + anatolia * 0.16) * smooth(41.9, 41.1, lat));
	d = Math.max(d, smooth(45.5, 48.5, lon) * smooth(37.5, 36, lat) * 0.72);
	/* North Africa: desert nearly to the sea, but for Tunisia's and Algeria's coast and Cyrenaica's green hills */
	if (lat < 37.6 && lon < 34) {
		const maghreb = smooth(12.5, 10.5, lon) * smooth(33.6, 35.2, lat);
		const cyrene = Math.exp(-(((lon - 21.6) / 1.15) ** 2) - ((lat - 32.6) / 0.38) ** 2);
		const sahara = smooth(34.2, 33.0, lat + smooth(12, 10, lon) * 1.6);
		d = Math.max(d, (0.97 - Math.max(maghreb, cyrene) * 0.5) * Math.max(sahara, smooth(12.5, 13.5, lon) * smooth(33.4, 32.9, lat)));
	}
	/* Arabia and the Syrian desert, behind the Levant's coast and below the Fertile Crescent */
	if (lon > 34) {
		const coast = smooth(35.9, 36.9, lon) * smooth(33.5, 31.2, lat);
		const crescentSouth = 34.6 - smooth(38, 42.5, lon) * 1.6 - smooth(44.5, 47.5, lon) * 1.4;
		const desert = Math.max(smooth(crescentSouth + 0.6, crescentSouth - 0.6, lat) * smooth(35.4, 36.4, lon), coast, smooth(31.0, 29.6, lat));
		d = Math.max(d, 0.45 + desert * 0.53);
	}
	/* Sinai */
	if (lon > 32.3 && lon < 35 && lat < 31.3) d = Math.max(d, 0.95);
	/* the green threads: the Nile and its Delta, the Tigris and Euphrates, the Jordan */
	if (lat < 31.7 && lat > 23.5) {
		const nile = 1 - smooth(0.12, 0.32, Math.abs(lon - nileLon(Math.min(lat, 30.1))) * Math.cos((lat * Math.PI) / 180));
		const delta = lat > 30.0 ? smooth(30.0, 30.2, lat) * (1 - smooth(0, 1, Math.abs(lon - 31.1) / (0.25 + (lat - 30) * 0.85))) : 0;
		d = Math.min(d, 1 - Math.max(nile, delta) * 0.92);
	}
	const two = Math.min(
		segDeg(lon, lat, [38.4, 36.5], [41.0, 34.5]),
		segDeg(lon, lat, [41.0, 34.5], [44.3, 33.0]),
		segDeg(lon, lat, [44.3, 33.0], [47.6, 30.6]),
		segDeg(lon, lat, [42.6, 37.1], [44.3, 33.4]),
		segDeg(lon, lat, [44.3, 33.0], [46.2, 32.5])
	);
	d = Math.min(d, 0.32 + smooth(0.12, 0.65, two) * 0.68);
	d = Math.min(d, 0.4 + smooth(0.08, 0.25, segDeg(lon, lat, [35.6, 33.1], [35.55, 31.4])) * 0.6);
	return Math.max(0.05, Math.min(1, d));
}

interface Base {
	/** how dry each grid cell is */
	dry: Float32Array;
	/** each cell's latitude, for the snow line */
	lat: Float32Array;
}
const bases = new WeakMap<Region, Base>();
function baseOf(r: Region, id: string): Base {
	let b = bases.get(r);
	if (b) return b;
	const { nx, ny } = r.ground;
	const f = r.ground.frame;
	const dry = new Float32Array(nx * ny);
	const lats = new Float32Array(nx * ny);
	for (let j = 0; j < ny; j++)
		for (let i = 0; i < nx; i++) {
			const ll = r.proj.invert!([f.x + (i / (nx - 1)) * f.w, f.y + (j / (ny - 1)) * f.h]);
			lats[j * nx + i] = ll ? ll[1] : 0;
			/* a slow noise breaks the cover's edges, so no band of grass or sand runs ruler-straight */
			dry[j * nx + i] = ll ? Math.max(0, Math.min(1, dryness(id, ll[0], ll[1]) + (valueNoise(ll[0] * 1.7, ll[1] * 1.7) - 0.5) * 0.16)) : 0;
		}
	b = { dry, lat: lats };
	bases.set(r, b);
	return b;
}

/** 0 at the frame's edge, 1 a little inside: the land fades into the open sea, so no rectangle shows. */
export function edgeFade(u: number, v: number, aspect: number) {
	const e = 0.07;
	return smooth(0, e, u) * smooth(0, e, 1 - u) * smooth(0, e * aspect, v) * smooth(0, e * aspect, 1 - v);
}

export interface PaintOpts {
	light: boolean;
	political: boolean;
	rivers: boolean;
	elevation: boolean;
	natural: boolean;
	/** Where each side's land lies (frame fractions, reach in frame units) and its colour. */
	seeds?: { u: number; v: number; reach: number; side: string; color: string }[];
	/** Soft ellipses over the land (farm belts, oil fields), centre in frame fractions, half-widths in frame units. */
	zones?: { u: number; v: number; rx: number; ry: number; color: string }[];
	/** Woods, painted darker under their trees. */
	woods?: { u: number; v: number; rx: number; ry: number; kind: 'pine' | 'broad' }[];
	/** America: the 2024 vote by county, painted in place of the states' wash on the Political layer. */
	counties?: County[];
}

/**
 * The ground's texture: the Samhan map's way, land cover (fields, grass, broadleaf, pine, rock, sand)
 * in its summer colours, the hillshade over it, the sea floor under the water; then the realms' wash and
 * their borders, the farm belts, the rivers, the state and national lines.
 */
export function paintGround(r: Region, spec: RegionSpec, o: PaintOpts, W = 2048): HTMLCanvasElement {
	const f = r.ground.frame;
	const { nx, ny } = r.ground;
	const H = Math.round((W * f.h) / f.w);
	const aspect = f.w / f.h;
	const { dry, lat: latOf } = baseOf(r, spec.id);
	const g0 = r.grid;
	const cellM = r.widthM / nx;
	const ex = spec.id === 'greece' ? 2.4 : 2.6;
	const snowBase = spec.id === 'greece' ? 2350 : 3500;
	/* the snow comes down toward the poles: the Alps' glaciers, Alaska's ranges, Greenland's ice */
	const snowAt = (lat: number) => snowBase * Math.max(0.03, Math.min(1.15, (74 - Math.abs(lat)) / 32));
	const sx = W / f.w;

	/* the woods, as a mask on the grid */
	const woodAt = (i: number, j: number) => {
		const u = i / (nx - 1);
		const v = j / (ny - 1);
		for (const w of o.woods ?? []) {
			const dx = ((u - w.u) * f.w) / w.rx;
			const dy = ((v - w.v) * f.h) / w.ry;
			const q = dx * dx + dy * dy;
			if (q < 1) return { kind: w.kind, k: 1 - q };
		}
		return null;
	};

	/* 1. the cover and the shade, at the relief's own size */
	const base = document.createElement('canvas');
	base.width = nx;
	base.height = ny;
	const bg = base.getContext('2d')!;
	const bi = bg.createImageData(nx, ny);
	const dim = o.light ? 1 : 0.78;
	for (let j = 0; j < ny; j++)
		for (let i = 0; i < nx; i++) {
			const k = j * nx + i;
			const m = g0[k];
			const snowLine = snowAt(latOf[k]);
			const u = i / (nx - 1);
			const v = j / (ny - 1);
			const fade = r.outer ? 1 : edgeFade(u, v, aspect);
			const l = g0[k - (i > 0 ? 1 : 0)];
			const rr = g0[k + (i < nx - 1 ? 1 : 0)];
			const up = g0[k - (j > 0 ? nx : 0)];
			const dn = g0[k + (j < ny - 1 ? nx : 0)];
			let c: RGB;
			if (m <= 0 || fade < 0.02) {
				c = mix(FLOOR_SHALLOW, FLOOR_DEEP, Math.min(1, Math.sqrt(Math.max(0, -m) / 2500)));
				if (!o.light) c = [c[0] * 0.7, c[1] * 0.7, c[2] * 0.7];
			} else {
				const slope = Math.hypot(rr - l, dn - up) / 2 / cellM;
				const n = coverNoise(i / 2.2, j / 2.2);
				const d = dry[k];
				let cls: 1 | 2 | 3 | 4 | 5 | 7 | 8 | 9;
				if (m > snowLine - 500) cls = m > snowLine - 250 ? 9 : 4;
				else if (d > 0.82) cls = 5;
				else if (d > 0.62) cls = n > 0.62 && m > 1200 ? 2 : 8;
				else if (m > 1700) cls = 2;
				else if (m < 260 && slope < 0.03) cls = d < 0.2 && spec.id === 'greece' ? 3 : n > 0.82 ? 1 : 7;
				else if (d > 0.42) cls = m > 900 ? (n > 0.45 ? 2 : 1) : n > 0.55 ? 1 : 8;
				else cls = m > 1100 ? (n > 0.4 ? 2 : 1) : n < 0.22 ? 7 : 1;
				const wood = o.natural ? woodAt(i, j) : null;
				if (wood && cls !== 4 && cls !== 9 && cls !== 5) cls = wood.kind === 'pine' ? 2 : 1;
				c = cls === 5 ? mix([222, 196, 146], [196, 160, 112], n) : (coverRgb(cls, 'summer', true, n) as RGB);
				if (cls === 8 && d > 0.6) c = mix(c, [205, 178, 128], (d - 0.6) * 2);
				if (o.elevation) c = mix(c, ramp(HYPSO, m), 0.55);
				if (m > snowLine) c = mix(c, [246, 247, 250], Math.min(1, (m - snowLine) / 400));
				/* the hillshade: the north-west light */
				const sh = Math.max(0.5, Math.min(1.3, 1 + ((l - rr - dn + up) / (2 * cellM)) * ex));
				c = [c[0] * sh * dim, c[1] * sh * dim, c[2] * sh * dim];
				/* contours, for the Elevation layer */
				if (o.elevation) {
					const step = spec.id === 'greece' ? 500 : 1000;
					const a = Math.floor(m / step);
					if (a > 0 && (Math.floor(rr / step) !== a || Math.floor(dn / step) !== a)) c = mix(c, [70, 48, 30], 0.35);
				}
				c = mix(mix(FLOOR_SHALLOW, FLOOR_DEEP, 0.6), c, fade);
			}
			bi.data[k * 4] = c[0];
			bi.data[k * 4 + 1] = c[1];
			bi.data[k * 4 + 2] = c[2];
			bi.data[k * 4 + 3] = 255;
		}
	bg.putImageData(bi, 0, 0);

	const cv = document.createElement('canvas');
	cv.width = W;
	cv.height = H;
	const g = cv.getContext('2d')!;
	g.imageSmoothingEnabled = true;
	g.imageSmoothingQuality = 'high';
	g.drawImage(base, 0, 0, W, H);

	const path = (pts: Pt[], close = false) => {
		g.beginPath();
		pts.forEach(([x, y], i) => (i ? g.lineTo((x - f.x) * sx, (y - f.y) * sx) : g.moveTo((x - f.x) * sx, (y - f.y) * sx)));
		if (close) g.closePath();
	};
	const statePath = (gg: CanvasRenderingContext2D) => {
		gg.beginPath();
		for (const s of r.ground.states ?? [])
			for (const ring of s.rings) ring.forEach(([x, y], i) => (i ? gg.lineTo((x - f.x) * sx, (y - f.y) * sx) : gg.moveTo((x - f.x) * sx, (y - f.y) * sx)));
	};

	/* 2. the realms: each bit of land takes the side whose seed is nearest for its reach; a wash and a border */
	if (o.political && o.seeds?.length) {
		const w = Math.round(W / 2);
		const h = Math.round(H / 2);
		const ids = new Int16Array(w * h).fill(-1);
		const sides = [...new Set(o.seeds.map((s) => s.side))];
		const colorOf = new Map(o.seeds.map((s) => [s.side, rgb(s.color)]));
		for (let y = 0; y < h; y++)
			for (let x = 0; x < w; x++) {
				const u = x / (w - 1);
				const v = y / (h - 1);
				if (metresAtUV(r, u, v) <= 0) continue;
				let best = 1;
				let bs = -1;
				for (const s of o.seeds) {
					const d = Math.hypot((u - s.u) * f.w, (v - s.v) * f.h) / s.reach;
					if (d < best) {
						best = d;
						bs = sides.indexOf(s.side);
					}
				}
				ids[y * w + x] = bs;
			}
		const wc = document.createElement('canvas');
		wc.width = w;
		wc.height = h;
		const wg = wc.getContext('2d')!;
		const wi = wg.createImageData(w, h);
		const edge = (a: number, b: number) => a !== b;
		for (let y = 0; y < h; y++)
			for (let x = 0; x < w; x++) {
				const k = y * w + x;
				const s = ids[k];
				if (s < 0) continue;
				const c = colorOf.get(sides[s])!;
				/* a border: a neighbour of another side, or unclaimed land */
				let border = false;
				for (const [dx, dy] of [
					[1, 0],
					[-1, 0],
					[0, 1],
					[0, -1],
					[2, 0],
					[0, 2],
					[-2, 0],
					[0, -2]
				]) {
					const xx = x + dx;
					const yy = y + dy;
					if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
					const o2 = ids[yy * w + xx];
					if (edge(o2, s) && !(o2 < 0 && metresAtUV(r, xx / (w - 1), yy / (h - 1)) <= 0)) {
						border = true;
						break;
					}
				}
				const p = k * 4;
				if (border) {
					wi.data[p] = c[0] * 0.75;
					wi.data[p + 1] = c[1] * 0.75;
					wi.data[p + 2] = c[2] * 0.75;
					wi.data[p + 3] = 245;
				} else {
					wi.data[p] = c[0];
					wi.data[p + 1] = c[1];
					wi.data[p + 2] = c[2];
					wi.data[p + 3] = 122;
				}
			}
		wg.putImageData(wi, 0, 0);
		g.drawImage(wc, 0, 0, W, H);
	}

	/* America: the states washed in their colours, the other countries greyed, the national border strong */
	if (r.ground.states) {
		if (o.political && o.counties?.length) {
			/* the election map: every county in its winner's colour, deeper with the margin, over the relief */
			g.globalAlpha = 0.66;
			for (const c of o.counties) {
				g.fillStyle = countyColor(c);
				g.beginPath();
				for (const ring of c.r) ring.forEach(([x, y], i) => (i ? g.lineTo((x - f.x) * sx, (y - f.y) * sx) : g.moveTo((x - f.x) * sx, (y - f.y) * sx)));
				g.fill('evenodd');
			}
			g.globalAlpha = 0.35;
			g.strokeStyle = o.light ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.55)';
			g.lineWidth = W / 4200;
			for (const c of o.counties) {
				g.beginPath();
				for (const ring of c.r) ring.forEach(([x, y], i) => (i ? g.lineTo((x - f.x) * sx, (y - f.y) * sx) : g.moveTo((x - f.x) * sx, (y - f.y) * sx)));
				g.stroke();
			}
			g.globalAlpha = 1;
		} else if (o.political) {
			g.globalAlpha = 0.3;
			for (const s of r.ground.states) {
				g.fillStyle = s.fill;
				g.beginPath();
				for (const ring of s.rings) ring.forEach(([x, y], i) => (i ? g.lineTo((x - f.x) * sx, (y - f.y) * sx) : g.moveTo((x - f.x) * sx, (y - f.y) * sx)));
				g.fill('evenodd');
			}
			g.globalAlpha = 1;
		}
		/* Canada and Mexico: the same land, quieter */
		const out = document.createElement('canvas');
		out.width = W;
		out.height = H;
		const og = out.getContext('2d')!;
		og.fillStyle = o.light ? 'rgba(240,236,228,0.38)' : 'rgba(10,12,16,0.42)';
		og.fillRect(0, 0, W, H);
		og.globalCompositeOperation = 'destination-out';
		statePath(og);
		og.fill('nonzero');
		/* only over land: the sea keeps its own colour */
		og.globalCompositeOperation = 'destination-in';
		og.drawImage(landMask(r, W, H), 0, 0);
		g.drawImage(out, 0, 0);
	}

	/* America's wider world: all of it is beyond the lower forty-eight, so all of it is quieter */
	if (spec.id === 'america' && r.ground.outer) {
		const out = document.createElement('canvas');
		out.width = W;
		out.height = H;
		const og = out.getContext('2d')!;
		og.fillStyle = o.light ? 'rgba(240,236,228,0.38)' : 'rgba(10,12,16,0.42)';
		og.fillRect(0, 0, W, H);
		og.globalCompositeOperation = 'destination-in';
		og.drawImage(landMask(r, W, H), 0, 0);
		g.drawImage(out, 0, 0);
	}

	for (const z of o.zones ?? []) {
		g.save();
		g.translate(z.u * W, z.v * H);
		g.scale(1, z.ry / z.rx);
		const R = z.rx * sx;
		const grad = g.createRadialGradient(0, 0, 0, 0, 0, R);
		grad.addColorStop(0, z.color + '77');
		grad.addColorStop(0.6, z.color + '44');
		grad.addColorStop(1, z.color + '00');
		g.fillStyle = grad;
		g.beginPath();
		g.arc(0, 0, R, 0, Math.PI * 2);
		g.fill();
		g.restore();
	}

	if (o.rivers) {
		g.strokeStyle = o.light ? '#4f8fb3' : '#3f7fa6';
		g.lineCap = g.lineJoin = 'round';
		for (const rv of r.ground.rivers) {
			g.lineWidth = Math.max(1, (W / 1100) * (spec.id === 'greece' ? 2.2 : 2.8 - rv.rank * 0.22));
			path(rv.pts);
			g.stroke();
		}
	}

	/* the modern borders round about: faint and dashed (Greece's are a later age's, and a wider world's are far off) */
	if (spec.id === 'greece' || r.ground.outer) {
		g.setLineDash([W / 300, W / 400]);
		g.strokeStyle = 'rgba(30,24,18,0.22)';
		g.lineWidth = W / 1600;
		for (const l of r.ground.countries) {
			path(l);
			g.stroke();
		}
		g.setLineDash([]);
	} else {
		/* the national border: Canada's and Mexico's, dark and wide, a pale line along its middle */
		g.lineJoin = g.lineCap = 'round';
		for (const [wd, col] of [
			[W / 330, 'rgba(25,18,12,0.75)'],
			[W / 1100, 'rgba(255,240,200,0.9)']
		] as const) {
			g.strokeStyle = col;
			g.lineWidth = wd;
			for (const l of r.ground.countries) {
				path(l);
				g.stroke();
			}
		}
		if (r.ground.stateLines) {
			g.strokeStyle = o.political ? 'rgba(255,250,235,0.8)' : 'rgba(255,250,235,0.4)';
			g.lineWidth = W / 1000;
			g.setLineDash([W / 260, W / 520]);
			for (const l of r.ground.stateLines) {
				path(l);
				g.stroke();
			}
			g.setLineDash([]);
		}
	}
	return cv;
}

/** Land as white on a W × H canvas, from the relief. */
function landMask(r: Region, W: number, H: number): HTMLCanvasElement {
	const { nx, ny } = r.ground;
	const c = document.createElement('canvas');
	c.width = nx;
	c.height = ny;
	const g = c.getContext('2d')!;
	const im = g.createImageData(nx, ny);
	for (let k = 0; k < nx * ny; k++) {
		im.data[k * 4 + 3] = r.grid[k] > 0 ? 255 : 0;
	}
	g.putImageData(im, 0, 0);
	const out = document.createElement('canvas');
	out.width = W;
	out.height = H;
	const og = out.getContext('2d')!;
	og.imageSmoothingEnabled = true;
	og.drawImage(c, 0, 0, W, H);
	return out;
}

/**
 * The sea's depth for the Samhan water shader (metres, half floats, land clamped shallow), with the
 * frame's edges sunk deep so the water runs on past the map.
 */
export function depthTexture(r: Region): DataTexture {
	if (r.outer) return worldDepthTexture(r);
	const { nx, ny } = r.ground;
	const aspect = r.ground.frame.w / r.ground.frame.h;
	const data = new Uint16Array(nx * ny);
	for (let j = 0; j < ny; j++)
		for (let i = 0; i < nx; i++) {
			const m = r.grid[j * nx + i];
			const fade = edgeFade(i / (nx - 1), j / (ny - 1), aspect);
			const d = Math.max(-600, Math.min(12000, -m));
			data[j * nx + i] = DataUtils.toHalfFloat(d * fade + 3000 * (1 - fade));
		}
	const t = new DataTexture(data, nx, ny, RedFormat, HalfFloatType);
	t.magFilter = LinearFilter;
	t.minFilter = LinearFilter;
	t.generateMipmaps = false;
	t.needsUpdate = true;
	return t;
}

/**
 * The sea's depth over the whole outer world, at about the region's own cell size: the region's grid
 * where it reaches, the outer world's beyond, its far edges sunk deep. The texture spans the outer frame.
 */
function worldDepthTexture(r: Region): DataTexture {
	const levels = levelsOf(r);
	const o = levels[levels.length - 1];
	const F = o.ground.frame;
	const f = r.ground.frame;
	const cell = f.w / r.ground.nx;
	const nx = Math.min(3200, Math.round(F.w / cell));
	const ny = Math.round((nx * F.h) / F.w);
	const aspect = F.w / F.h;
	const data = new Uint16Array(nx * ny);
	for (let j = 0; j < ny; j++)
		for (let i = 0; i < nx; i++) {
			const ou = i / (nx - 1);
			const ov = j / (ny - 1);
			const px = F.x + ou * F.w;
			const py = F.y + ov * F.h;
			let m = 0;
			for (const l of levels) {
				const g = l.ground.frame;
				const u = (px - g.x) / g.w;
				const v = (py - g.y) / g.h;
				if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
					m = metresAtUV(l, u, v);
					break;
				}
			}
			const fade = edgeFade(ou, ov, aspect);
			const d = Math.max(-600, Math.min(12000, -m));
			data[j * nx + i] = DataUtils.toHalfFloat(d * fade + 3000 * (1 - fade));
		}
	const t = new DataTexture(data, nx, ny, RedFormat, HalfFloatType);
	t.magFilter = LinearFilter;
	t.minFilter = LinearFilter;
	t.generateMipmaps = false;
	t.needsUpdate = true;
	return t;
}
