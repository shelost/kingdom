/**
 * The baked ground of a regional map (scripts/bake-region-maps.mjs), loaded and painted:
 * the projection back from its numbers, the relief grid, and one canvas that the terrain mesh
 * wears: hypsometric land, sea by depth, a soft hillshade, the political wash, borders, rivers.
 */
import { geoAlbers, geoConicConformal, type GeoProjection } from 'd3-geo';
import type { RegionSpec } from './types';

type Pt = [number, number];

export interface RegionGround {
	id: string;
	projection: { kind: 'albers' | 'conformal'; parallels: [number, number]; rotate: [number, number]; center: [number, number]; scale: number; translate: [number, number] };
	frame: { x: number; y: number; w: number; h: number };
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
}

const cache = new Map<string, Promise<Region>>();

export function loadRegion(id: string): Promise<Region> {
	let p = cache.get(id);
	if (!p) {
		p = (async () => {
			const [ground, buf] = await Promise.all([
				fetch(`/region/${id}.json`).then((r) => r.json() as Promise<RegionGround>),
				fetch(`/region/${id}-terrain.bin`).then((r) => r.arrayBuffer())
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
			return { ground, grid, proj, widthM };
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

/** A lon/lat as frame fractions (u across, v down), or null off the map. */
export function uvOf(r: Region, lon: number, lat: number): Pt | null {
	const p = r.proj([lon, lat]);
	if (!p) return null;
	const f = r.ground.frame;
	return [(p[0] - f.x) / f.w, (p[1] - f.y) / f.h];
}

/* ———————————————————————— painting ———————————————————————— */

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** Land by height: a painted atlas, warm lowlands to pale stone and snow. */
const LAND: [number, RGB][] = [
	[0, rgb('#b9c48f')],
	[200, rgb('#a9b97e')],
	[600, rgb('#c9bd8a')],
	[1200, rgb('#bf9f73')],
	[2000, rgb('#a88a6e')],
	[2800, rgb('#cfc3b4')],
	[3600, rgb('#f2efe9')]
];
/** The southern lands of Greece are drier: olive and limestone. */
const LAND_DRY: [number, RGB][] = [
	[0, rgb('#c8c08a')],
	[300, rgb('#b5b27c')],
	[800, rgb('#c2a77c')],
	[1500, rgb('#a99177')],
	[2200, rgb('#d8d0c4')],
	[2900, rgb('#f4f1ec')]
];
const SEA_SHALLOW = rgb('#8fc3cf');
const SEA_DEEP = rgb('#2f5f86');

function ramp(stops: [number, RGB][], m: number): RGB {
	if (m <= stops[0][0]) return stops[0][1];
	for (let i = 1; i < stops.length; i++)
		if (m <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (m - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
	return stops[stops.length - 1][1];
}

export interface PaintOpts {
	/** Wash the land in its side's colour. */
	political: boolean;
	rivers: boolean;
	/** Political sites with their side's colour, as frame fractions, for the Greek wash. */
	seats?: { u: number; v: number; color: string; reach: number }[];
	/** Soft ellipses over the land (farm belts, oil fields), centre in frame fractions, half-widths in frame units. */
	zones?: { u: number; v: number; rx: number; ry: number; color: string }[];
}

/** The ground's texture: width W, height by the frame's aspect. */
export function paintGround(r: Region, spec: RegionSpec, opts: PaintOpts, W = 2048): HTMLCanvasElement {
	const f = r.ground.frame;
	const H = Math.round((W * f.h) / f.w);
	const cv = document.createElement('canvas');
	cv.width = W;
	cv.height = H;
	const g = cv.getContext('2d')!;
	const img = g.createImageData(W, H);
	const stops = spec.id === 'greece' ? LAND_DRY : LAND;
	/* hillshade from the north-west, scaled to the map's own relief */
	const pxM = r.widthM / W;
	const ex = spec.id === 'greece' ? 2.2 : 3.2;
	const seats = opts.political ? (opts.seats ?? []).map((s) => ({ ...s, c: rgb(s.color) })) : [];
	for (let y = 0; y < H; y++) {
		const v = y / (H - 1);
		for (let x = 0; x < W; x++) {
			const u = x / (W - 1);
			const m = metresAtUV(r, u, v);
			let c: RGB;
			if (m <= 0) {
				c = mix(SEA_SHALLOW, SEA_DEEP, Math.min(1, Math.sqrt(-m / 3000)));
			} else {
				c = ramp(stops, m);
				const dx = (metresAtUV(r, u + 1.5 / W, v) - metresAtUV(r, u - 1.5 / W, v)) / (3 * pxM);
				const dy = (metresAtUV(r, u, v + 1.5 / H) - metresAtUV(r, u, v - 1.5 / H)) / (3 * pxM);
				const shade = Math.max(0.55, Math.min(1.25, 1 + (-dx - dy) * ex * 0.7));
				c = [c[0] * shade, c[1] * shade, c[2] * shade];
			}
			const k = (y * W + x) * 4;
			img.data[k] = c[0];
			img.data[k + 1] = c[1];
			img.data[k + 2] = c[2];
			img.data[k + 3] = 255;
		}
	}
	g.putImageData(img, 0, 0);

	/* the Greek wash: each bit of land takes the colour of the nearest seat within its reach,
	   worked out at a quarter of the size and laid over smoothly */
	if (seats.length) {
		const w = Math.round(W / 4);
		const h = Math.round(H / 4);
		const wc = document.createElement('canvas');
		wc.width = w;
		wc.height = h;
		const wg = wc.getContext('2d')!;
		const wi = wg.createImageData(w, h);
		for (let y = 0; y < h; y++)
			for (let x = 0; x < w; x++) {
				const u = x / (w - 1);
				const v = y / (h - 1);
				if (metresAtUV(r, u, v) <= 0) continue;
				let best = Infinity;
				let bc: RGB | null = null;
				for (const s of seats) {
					const d = Math.hypot((u - s.u) * f.w, (v - s.v) * f.h) / s.reach;
					if (d < best) {
						best = d;
						bc = s.c;
					}
				}
				if (!bc || best >= 1) continue;
				const k = (y * w + x) * 4;
				wi.data[k] = bc[0];
				wi.data[k + 1] = bc[1];
				wi.data[k + 2] = bc[2];
				wi.data[k + 3] = 255 * 0.45 * (1 - best ** 4);
			}
		wg.putImageData(wi, 0, 0);
		g.imageSmoothingEnabled = true;
		g.drawImage(wc, 0, 0, W, H);
	}

	const sx = W / f.w;
	const path = (pts: Pt[], close = false) => {
		g.beginPath();
		pts.forEach(([x, y], i) => (i ? g.lineTo((x - f.x) * sx, (y - f.y) * sx) : g.moveTo((x - f.x) * sx, (y - f.y) * sx)));
		if (close) g.closePath();
	};

	if (opts.political && r.ground.states) {
		g.globalAlpha = 0.38;
		for (const s of r.ground.states) {
			g.fillStyle = s.fill;
			g.beginPath();
			for (const ring of s.rings)
				ring.forEach(([x, y], i) => (i ? g.lineTo((x - f.x) * sx, (y - f.y) * sx) : g.moveTo((x - f.x) * sx, (y - f.y) * sx)));
			g.fill('evenodd');
		}
		g.globalAlpha = 1;
	}
	for (const z of opts.zones ?? []) {
		const cx = z.u * W;
		const cy = z.v * H;
		g.save();
		g.translate(cx, cy);
		g.scale(1, z.ry / z.rx);
		const R = z.rx * sx;
		const grad = g.createRadialGradient(0, 0, 0, 0, 0, R);
		grad.addColorStop(0, z.color + '88');
		grad.addColorStop(0.6, z.color + '55');
		grad.addColorStop(1, z.color + '00');
		g.fillStyle = grad;
		g.beginPath();
		g.arc(0, 0, R, 0, Math.PI * 2);
		g.fill();
		g.restore();
	}
	if (opts.rivers) {
		g.strokeStyle = '#4f8fb3';
		g.lineCap = g.lineJoin = 'round';
		for (const rv of r.ground.rivers) {
			g.lineWidth = Math.max(1, (W / 1100) * (spec.id === 'greece' ? 2.2 : 2.6 - rv.rank * 0.2));
			path(rv.pts);
			g.stroke();
		}
	}
	/* modern borders round about: faint, dashed, so the coast reads */
	g.setLineDash([W / 300, W / 400]);
	g.strokeStyle = 'rgba(60,50,40,0.35)';
	g.lineWidth = W / 1400;
	for (const l of r.ground.countries) {
		path(l);
		g.stroke();
	}
	g.setLineDash([]);
	if (r.ground.stateLines) {
		g.strokeStyle = opts.political ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.45)';
		g.lineWidth = W / 900;
		for (const l of r.ground.stateLines) {
			path(l);
			g.stroke();
		}
	}
	return cv;
}
