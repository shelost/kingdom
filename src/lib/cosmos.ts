/**
 * The known world as Samhan saw it, in the sheet's own units. Inside the sheet's
 * home the projection is the sheet's fit (`project`), so the relief, the outer land
 * and the world layer all line up; farther out it is an even lon/lat grid.
 *
 * Ten civilizations, not dynasties. Near Lands (옆나라) are Samhan, Wa, Hwa and
 * the Northern Nomads. Far Lands (먼나라) are Tibet, India, Persia, Daesik, Rome
 * and the Southern Seas. 이승 and 저승 are the living world and the underworld,
 * not that political split. Goguryeo, Baekje, Silla and Gaya are parts of Samhan.
 * Turks, Khitan and Jurchen are peoples of the Northern Nomads. India's accurate
 * heartland is modern India + Pakistan + Bangladesh. Each civilization has a
 * definite heartland and a softer reach; the reach grows fuzzier farther from Samhan.
 *
 * The map is two semi-attached discs: 이승 and 저승 overlap in a green lens, and
 * that lens is the Western Flower Fields. Washes are static envelopes (the year
 * does not move a civilization's edge). The gold line round Samhan is painted
 * from one fixed year so the slider does not walk it. Pure maths and tables,
 * no DOM: scripts/build-cosmos-layer.mjs imports it.
 */
import { project } from './borders.ts';
import { MAP_TERRAIN } from './mapTerrain.ts';
import DATA from '$world/map/cosmos';

type Pt = [number, number];
type LonLat = [number, number];

/**
 * Near Korea the projection is the sheet's own quadratic fit (`project`), so the
 * relief, the borders and the gold line agree. Far from it that quadratic bends
 * (Europe tilts north, the Arctic tears), so it blends into the fit's linearisation
 * at Korea: an even lon/lat grid, the same scale and orientation as the sheet.
 * A fish-eye then enlarges home the way the old Korean world maps do: China, Korea
 * and Japan drawn large and true to shape, the lands shrinking and bending the
 * farther west they lie. The rim of 이승 stays put, so Europe and Africa still run
 * on into the biomes and the lens.
 */
const HOME_LL: LonLat = DATA?.home ?? [];
/** Degrees from Korea where the blend starts and ends. */
const BLEND = [12, 30] as const;
/**
 * Fish-eye strengths: how many times the home core is enlarged. The core (China,
 * Korea, Japan) is only scaled, never bent; between it and the rim of 이승 the
 * scale eases down, so distortion grows the farther a land lies from home.
 */
export type FishEyeId = 'off' | 'soft' | 'mid' | 'high' | 'hard';

export const FISH_EYES: readonly {
	id: FishEyeId;
	en: string;
	ko: string;
	/** 1 = flat; the core's enlargement. */
	m: number;
}[] = [
	{ id: 'off', en: 'Flat', ko: '평면', m: 1 },
	{ id: 'soft', en: 'Soft', ko: '약', m: 1.35 },
	/** Softer than before so Mid still leaves Rome readable on the west rim. */
	{ id: 'mid', en: 'Mid', ko: '중', m: 1.55 },
	/** Between Mid and Hard: the core still leads, the rim has not yet pinched. */
	{ id: 'high', en: 'High', ko: '고', m: 1.85 },
	{ id: 'hard', en: 'Hard', ko: '강', m: 2.15 }
];

/** Places the core must hold whole: the edges of China, Korea and Japan. */
const CORE_LL: readonly LonLat[] = DATA?.core ?? [];
/** Breathing room round the core, and how far toward the rim of 이승 the enlarged core may reach. */
const CORE_PAD = 1.06;
const CORE_REACH = 0.93;
/** Share of the ring's average squeeze kept right at the rim, so the far west never flattens to a line. */
const RIM_KEEP = 0.55;

const FISH_BY_ID = Object.fromEntries(FISH_EYES.map((f) => [f.id, f])) as Record<FishEyeId, (typeof FISH_EYES)[number]>;

let fishEyeKind: FishEyeId = 'mid';

/** The fish-eye currently shaping `cosmosProject`. */
export function fishEyeOf(): FishEyeId {
	return fishEyeKind;
}

/** Pick a fish-eye strength (map chrome calls this; paint caches key on `projectionVer`). */
export function setFishEye(id: FishEyeId) {
	if (FISH_BY_ID[id]) fishEyeKind = id;
}

export function isFishEye(id: string): id is FishEyeId {
	return id in FISH_BY_ID;
}

const D = 0.01;
const [J0x, J0y] = project(HOME_LL[0], HOME_LL[1]);
const JAC = (() => {
	const [ex, ey] = project(HOME_LL[0] + D, HOME_LL[1]);
	const [wx, wy] = project(HOME_LL[0] - D, HOME_LL[1]);
	const [nx, ny] = project(HOME_LL[0], HOME_LL[1] + D);
	const [sx, sy] = project(HOME_LL[0], HOME_LL[1] - D);
	return { xu: (ex - wx) / (2 * D), yu: (ey - wy) / (2 * D), xv: (nx - sx) / (2 * D), yv: (ny - sy) / (2 * D) };
})();

/** Base of the projection bake; the live fish-eye id is appended by `projectionVer`. */
const PROJECTION_BASE = 'grid-4-arabia-west';

/** Paint-cache key for the live projection (base + fish-eye). */
export function projectionVer(): string {
	return `${PROJECTION_BASE}+${fishEyeKind}`;
}

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/**
 * Geography disc the world DEM and fish-eye were built against. Keep fixed so
 * topography stays locked to the painted coasts; `LIVING_DISC` may grow east for myth.
 */
const LIVING_BAKE = { x: -2733, y: 700, r: 4234 };
/** Soft northward lift (sheet units) of the Southern Seas / Indonesia band. */
const INDO_LIFT = 240;

/** Distance from (ox, oy), inside the fish-eye disc, to its rim along the unit ray (ux, uy). */
function rimFrom(ox: number, oy: number, ux: number, uy: number): number {
	const d = LIVING_BAKE;
	const px = ox - d.x;
	const py = oy - d.y;
	const b = px * ux + py * uy;
	return -b + Math.sqrt(Math.max(0, b * b - (px * px + py * py) + d.r * d.r));
}

/** Flat-sheet lift that slides Indonesia / Namyang north so the Ten Peoples band reads flatter. */
function southSeasLift(x: number, y: number): Pt {
	const along = smooth((y - 1650) / 1000) * smooth((y - 3200) / -700 + 1);
	const across = smooth((x + 1100) / 500) * smooth((1200 - x) / 500);
	const t = along * across;
	return t > 0.001 ? [x, y - INDO_LIFT * t] : [x, y];
}

/**
 * Widen Arabia at the Red Sea's expense of NE Africa so Daesik reads as a real
 * peninsula under Mid fish-eye (not a thin spike). Applied in lon/lat before the grid.
 */
function nearEastWiden(lon: number, lat: number): LonLat {
	const band = smooth((lat - 11) / 3) * smooth((33 - lat) / 3);
	if (band < 0.01 || lon < 22 || lon > 62) return [lon, lat];
	/** Red Sea axis slides west into Africa; Arabia expands from the new seam. */
	const seam = 38 - 2.8 * band;
	if (lon >= 36) {
		const stretch = 1 + 0.42 * band;
		return [seam + (lon - 38) * stretch, lat];
	}
	/** Nile / Red Sea west shore compresses west a little. */
	const pull = 2.2 * band * smooth((lon - 22) / 14);
	return [lon - pull, lat];
}

/** Inverse of `southSeasLift` (a few Newton steps). */
function southSeasUnlift(x: number, y: number): Pt {
	let y0 = y;
	for (let i = 0; i < 5; i++) {
		const [, yw] = southSeasLift(x, y0);
		y0 += y - yw;
	}
	return [x, y0];
}

/**
 * The live fish-eye: the home core (centre c, radius r0, flat units) is scaled m
 * times about c and set down at q, slid toward the middle of 이승 just enough to
 * fit inside its rim.
 */
type Lens = { m: number; cx: number; cy: number; r0: number; qx: number; qy: number };

const CORE = (() => {
	let core: { cx: number; cy: number; r0: number } | null = null;
	return () => {
		if (core) return core;
		const pts = CORE_LL.map(([lon, lat]) => cosmosBase(lon, lat));
		/** Bădoiu–Clarkson: step toward the farthest point; converges on the smallest enclosing circle. */
		let [cx, cy] = pts[0];
		for (let i = 1; i < 2000; i++) {
			let far = pts[0];
			let fd = -1;
			for (const p of pts) {
				const d = Math.hypot(p[0] - cx, p[1] - cy);
				if (d > fd) {
					fd = d;
					far = p;
				}
			}
			cx += (far[0] - cx) / (i + 1);
			cy += (far[1] - cy) / (i + 1);
		}
		const r0 = CORE_PAD * Math.max(...pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
		core = { cx, cy, r0 };
		return core;
	};
})();

const lenses = new Map<FishEyeId, Lens | null>();

function lensOf(): Lens | null {
	if (lenses.has(fishEyeKind)) return lenses.get(fishEyeKind)!;
	const { m } = FISH_BY_ID[fishEyeKind];
	let lens: Lens | null = null;
	if (m > 1) {
		const { cx, cy, r0 } = CORE();
		const d = LIVING_BAKE;
		const ox = cx - d.x;
		const oy = cy - d.y;
		const off = Math.hypot(ox, oy);
		const room = Math.max(0, d.r * CORE_REACH - m * r0);
		const s = off > room ? room / off : 1;
		lens = { m, cx, cy, r0, qx: d.x + ox * s, qy: d.y + oy * s };
	}
	lenses.set(fishEyeKind, lens);
	return lens;
}

/**
 * The ring's ease from the core's edge (v = 0) to the rim (v = 1): leaves the core
 * at slope k, so the scale is continuous there, and still keeps slope ≥ λ at the rim.
 */
function ringEase(k: number): { lam: number; p: number } {
	const lam = Math.min(RIM_KEEP, k / 2);
	return { lam, p: (k - lam) / (1 - lam) };
}
const ease = (v: number, { lam, p }: { lam: number; p: number }) => lam * v + (1 - lam) * (1 - (1 - v) ** p);

/** One ray of the ring, from the core's centre along angle θ: the enlarged core's edge B, the rim point E, the flat run. */
function ray(L: Lens, th: number) {
	const ux = Math.cos(th);
	const uy = Math.sin(th);
	const R = rimFrom(L.cx, L.cy, ux, uy);
	const bx = L.qx + L.m * L.r0 * ux;
	const by = L.qy + L.m * L.r0 * uy;
	const ex = L.cx + R * ux;
	const ey = L.cy + R * uy;
	const len = Math.hypot(ex - bx, ey - by);
	return { ux, uy, R, bx, by, ex, ey, len, shape: ringEase((L.m * (R - L.r0)) / len) };
}

/**
 * Flat sheet point → the fish-eyed sheet. Inside the core: a pure enlargement, so
 * China, Korea and Japan keep their shapes. Outside: each ray from the core's centre
 * runs from the enlarged core's edge to the fixed rim of 이승, squeezing more toward it.
 * Indonesia is soft-lifted north first so the Ten Peoples band sits more horizontally.
 */
export function fishEye(x: number, y: number): Pt {
	[x, y] = southSeasLift(x, y);
	const L = lensOf();
	if (!L) return [x, y];
	const dx = x - L.cx;
	const dy = y - L.cy;
	const r = Math.hypot(dx, dy);
	if (r <= L.r0) return [L.qx + L.m * dx, L.qy + L.m * dy];
	const a = ray(L, Math.atan2(dy, dx));
	if (r >= a.R) return [x, y];
	const s = ease((r - L.r0) / (a.R - L.r0), a.shape);
	return [a.bx + (a.ex - a.bx) * s, a.by + (a.ey - a.by) * s];
}

/** Fish-eyed sheet point → the flat sheet (to read flat data, such as the peninsula's relief). */
export function unfishEye(x: number, y: number): Pt {
	const L = lensOf();
	if (!L) return southSeasUnlift(x, y);
	const qx = x - L.qx;
	const qy = y - L.qy;
	if (Math.hypot(qx, qy) <= L.m * L.r0) return southSeasUnlift(L.cx + qx / L.m, L.cy + qy / L.m);
	if (Math.hypot(x - LIVING_BAKE.x, y - LIVING_BAKE.y) >= LIVING_BAKE.r) return southSeasUnlift(x, y);
	/** Which ray's segment holds the point: the sign of its cross product flips across it. */
	const side = (th: number) => {
		const a = ray(L, th);
		return (a.ex - a.bx) * (y - a.by) - (a.ey - a.by) * (x - a.bx);
	};
	/** Walk the rays round from the core's centre until one segment brackets the point. */
	const along = (th: number) => {
		const a = ray(L, th);
		return ((x - a.bx) * (a.ex - a.bx) + (y - a.by) * (a.ey - a.by)) / (a.len * a.len);
	};
	const STEPS = 48;
	let lo = NaN;
	let hi = NaN;
	let flo = 0;
	let prev = side(0);
	for (let i = 1; i <= STEPS; i++) {
		const th = (i / STEPS) * Math.PI * 2;
		const f = side(th);
		if (prev * f <= 0) {
			const t = along(th - Math.PI / STEPS);
			if (t > -0.25 && t < 1.25) {
				lo = th - (Math.PI * 2) / STEPS;
				hi = th;
				flo = prev;
				break;
			}
		}
		prev = f;
	}
	if (Number.isNaN(lo)) return southSeasUnlift(x, y);
	for (let i = 0; i < 28; i++) {
		const mid = (lo + hi) / 2;
		const fm = side(mid);
		if (fm * flo <= 0) hi = mid;
		else {
			lo = mid;
			flo = fm;
		}
	}
	const a = ray(L, (lo + hi) / 2);
	const s = Math.min(1, Math.max(0, ((x - a.bx) * (a.ex - a.bx) + (y - a.by) * (a.ey - a.by)) / (a.len * a.len)));
	/** The ease is monotone, so bisect it too. */
	let v0 = 0;
	let v1 = 1;
	for (let i = 0; i < 24; i++) {
		const v = (v0 + v1) / 2;
		if (ease(v, a.shape) < s) v0 = v;
		else v1 = v;
	}
	const r = L.r0 + ((v0 + v1) / 2) * (a.R - L.r0);
	return southSeasUnlift(L.cx + r * a.ux, L.cy + r * a.uy);
}

/** Samples per side of the cached `unfishEye` grid over the bake disc's square. */
const UNFISH_N = 129;
const unfishGrids = new Map<FishEyeId, Float32Array>();

function unfishGrid(): Float32Array {
	let g = unfishGrids.get(fishEyeKind);
	if (g) return g;
	g = new Float32Array(UNFISH_N * UNFISH_N * 2);
	const x0 = LIVING_BAKE.x - LIVING_BAKE.r;
	const y0 = LIVING_BAKE.y - LIVING_BAKE.r;
	const step = (2 * LIVING_BAKE.r) / (UNFISH_N - 1);
	for (let j = 0; j < UNFISH_N; j++) {
		for (let i = 0; i < UNFISH_N; i++) {
			const [fx, fy] = unfishEye(x0 + i * step, y0 + j * step);
			g[(j * UNFISH_N + i) * 2] = fx;
			g[(j * UNFISH_N + i) * 2 + 1] = fy;
		}
	}
	unfishGrids.set(fishEyeKind, g);
	return g;
}

/**
 * `unfishEye` for whole rasters: exact inside the core and past the rim of 이승,
 * bilinear on a cached grid in the ring between, where the warp is smooth.
 */
export function unfishFast(x: number, y: number): Pt {
	const L = lensOf();
	if (!L) return southSeasUnlift(x, y);
	const qx = x - L.qx;
	const qy = y - L.qy;
	if (qx * qx + qy * qy <= (L.m * L.r0) ** 2) return southSeasUnlift(L.cx + qx / L.m, L.cy + qy / L.m);
	if (Math.hypot(x - LIVING_BAKE.x, y - LIVING_BAKE.y) >= LIVING_BAKE.r) return southSeasUnlift(x, y);
	const g = unfishGrid();
	const step = (2 * LIVING_BAKE.r) / (UNFISH_N - 1);
	const gx = Math.max(0, Math.min(UNFISH_N - 1.0001, (x - LIVING_BAKE.x + LIVING_BAKE.r) / step));
	const gy = Math.max(0, Math.min(UNFISH_N - 1.0001, (y - LIVING_BAKE.y + LIVING_BAKE.r) / step));
	const i = Math.floor(gx);
	const j = Math.floor(gy);
	const fx = gx - i;
	const fy = gy - j;
	const at = (a: number, b: number, k: number) => g[(b * UNFISH_N + a) * 2 + k];
	const lerp = (k: number) =>
		(at(i, j, k) * (1 - fx) + at(i + 1, j, k) * fx) * (1 - fy) + (at(i, j + 1, k) * (1 - fx) + at(i + 1, j + 1, k) * fx) * fy;
	return [lerp(0), lerp(1)];
}

/** Where Korea lands under the live fish-eye. */
export const homePoint = (): Pt => fishEye(J0x, J0y);

/** How many times the live fish-eye enlarges the home core (and Korea in it). */
export function fishScale(): number {
	return lensOf()?.m ?? 1;
}

/** Longest straight run, in flat sheet units, before a warped path is split so it can bend. */
const FISH_STEP = 40;

/**
 * An SVG path in flat sheet units (absolute or relative M/L/Z, as the bake and the
 * Samhan sheet write them) → the same outline in fish-eyed sheet units.
 */
export function fishPathData(d: string): string {
	if (!lensOf()) return d;
	const out: string[] = [];
	let x = 0;
	let y = 0;
	let sx = 0;
	let sy = 0;
	const put = (op: string, px: number, py: number) => {
		const [fx, fy] = fishEye(px, py);
		out.push(`${op}${Math.round(fx * 10) / 10},${Math.round(fy * 10) / 10}`);
	};
	for (const seg of d.match(/[MmLlZz][^MmLlZz]*/g) ?? []) {
		const op = seg[0];
		if (op === 'Z' || op === 'z') {
			out.push('Z');
			x = sx;
			y = sy;
			continue;
		}
		const n = (seg.slice(1).match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? []).map(Number);
		const rel = op === 'm' || op === 'l';
		for (let i = 0; i + 1 < n.length; i += 2) {
			const nx = rel ? x + n[i] : n[i];
			const ny = rel ? y + n[i + 1] : n[i + 1];
			if (i === 0 && (op === 'M' || op === 'm')) {
				put('M', nx, ny);
				sx = nx;
				sy = ny;
			} else {
				const steps = Math.max(1, Math.ceil(Math.hypot(nx - x, ny - y) / FISH_STEP));
				for (let k = 1; k <= steps; k++) put('L', x + ((nx - x) * k) / steps, y + ((ny - y) * k) / steps);
			}
			x = nx;
			y = ny;
		}
	}
	return out.join('');
}

/** Real (or virtual) lon/lat → flat sheet units, before the fish-eye. The bake stores these. */
export function cosmosBase(lon: number, lat: number): Pt {
	[lon, lat] = nearEastWiden(lon, lat);
	const u = lon - HOME_LL[0];
	const v = lat - HOME_LL[1];
	const gx = J0x + JAC.xu * u + JAC.xv * v;
	const gy = J0y + JAC.yu * u + JAC.yv * v;
	const w = 1 - smooth((Math.hypot(u, v) - BLEND[0]) / (BLEND[1] - BLEND[0]));
	let x = gx;
	let y = gy;
	if (w > 0) {
		const [px, py] = project(lon, lat);
		x = px * w + gx * (1 - w);
		y = py * w + gy * (1 - w);
	}
	return [x, y];
}

/** Real (or virtual) lon/lat → sheet units, through the live fish-eye. */
export function cosmosProject(lon: number, lat: number): Pt {
	return fishEye(...cosmosBase(lon, lat));
}

/** Flat sheet units → lon/lat: `cosmosBase` inverted by Newton, from the even grid's exact inverse. */
export function cosmosUnbase(x: number, y: number): LonLat {
	const det = JAC.xu * JAC.yv - JAC.xv * JAC.yu;
	const dx = x - J0x;
	const dy = y - J0y;
	let lon = HOME_LL[0] + (JAC.yv * dx - JAC.xv * dy) / det;
	let lat = HOME_LL[1] + (-JAC.yu * dx + JAC.xu * dy) / det;
	const e = 1e-3;
	for (let k = 0; k < 16; k++) {
		const [px, py] = cosmosBase(lon, lat);
		const ex = x - px;
		const ey = y - py;
		if (Math.abs(ex) + Math.abs(ey) < 1e-4) break;
		const [ax, ay] = cosmosBase(lon + e, lat);
		const [bx, by] = cosmosBase(lon, lat + e);
		const j0 = (ax - px) / e;
		const j1 = (bx - px) / e;
		const j2 = (ay - py) / e;
		const j3 = (by - py) / e;
		const d = j0 * j3 - j1 * j2;
		lon += (j3 * ex - j1 * ey) / d;
		lat += (-j2 * ex + j0 * ey) / d;
	}
	return [lon, lat];
}

/* —————————————— the two worlds —————————————— */

/** Sheet-space disc. `x` east, `y` south, same units as `cosmosProject`. */
export type Disc = { x: number; y: number; r: number };

/** Axis-aligned sheet box (paint frame, camera frame). */
export type SheetBox = { x: number; y: number; w: number; h: number };

/**
 * 이승: Iberia to Japan on the even grid. The west rim stops about one Atlantic past
 * Iberia, so the mythic western land and the three rivers fit before the lens.
 * North is endless snow, south is open sea; Australia is cut.
 * East pad: room past Japan for the mist arc and the five myth-countries (west rim fixed).
 * Fish-eye + DEM stay on `LIVING_BAKE` so topography does not slide with this pad.
 */
const LIVING_EAST_PAD = 800;
export const LIVING_DISC: Disc = { x: LIVING_BAKE.x + LIVING_EAST_PAD / 2, y: LIVING_BAKE.y, r: LIVING_BAKE.r + LIVING_EAST_PAD / 2 };

/**
 * Mist curtain east of Japan, between the known Pacific and the myth lands.
 * Painted soft only; never punched into the land mask.
 */
export const EAST_MIST_ARC: LonLat[] = DATA?.eastMist ?? [];

/**
 * Five mythical eastern countries past that mist, north to south. Soft islands only.
 * Stacked on the Pacific, not slid out to the rim of the padded disc.
 */
export const EAST_MYTH_LANDS: { id: string; ring: LonLat[]; fill: string }[] = DATA?.mythLands ?? [];

/**
 * The world elevation bake (scripts/bake-world-terrain.mjs → static/map-world-terrain.bin):
 * Int16 metres, land and sea floor, over the bake disc's square in flat sheet units.
 * Pinned to `LIVING_BAKE` — never the padded living disc — so hills stay under coasts.
 */
export const WORLD_DEM = {
	x: LIVING_BAKE.x - LIVING_BAKE.r,
	y: LIVING_BAKE.y - LIVING_BAKE.r,
	w: LIVING_BAKE.r * 2,
	h: LIVING_BAKE.r * 2,
	n: 1024
} as const;

/** How far the two worlds overlap: the width of the Western Heavens. */
const LENS_WIDTH = 760;

/**
 * 저승: the same size as 이승, its mirror across the lens. They overlap by the
 * Western Heavens.
 */
export const DEAD_DISC: Disc = { x: LIVING_DISC.x - (2 * LIVING_DISC.r - LENS_WIDTH), y: LIVING_DISC.y, r: LIVING_DISC.r };

/**
 * One circle split on that lens. West of the seam is 저승, east is 이승.
 */
export const HALF_DISC: Disc = {
	x: (LIVING_DISC.x + DEAD_DISC.x) / 2,
	y: 700,
	r: LIVING_DISC.r + (LIVING_DISC.x - DEAD_DISC.x) / 2
};

export type CosmosLayout = 'circles' | 'halves';

export type MythSpot =
	| 'road'
	| 'pavilion'
	| 'heavens'
	| 'flowers'
	| 'yaksu'
	| 'court'
	| 'springs'
	| 'living'
	| 'dead'
	| 'samdo'
	| 'pond'
	| 'weighing'
	| 'yunchu'
	| 'hells'
	| 'baek'
	| 'hwang'
	| 'jeok'
	| 'threefold'
	| 'seventyEight'
	| 'passes'
	| 'coloredRivers'
	| 'westernSky'
	| 'bliss'
	| 'hellGate'
	| 'gateway'
	| 'peoples'
	| 'ten'
	| 'hannim'
	| 'hek'
	| 'sara';

/** Live disc pair under the current Beginning↔split amount. */
function livePair(): { living: Disc; dead: Disc } {
	return discsAt();
}

/** The Western Flower Fields: a meadow at the centre of the Western Heavens lens. */
export function meadow(): { x: number; y: number; rx: number; ry: number } {
	const [x, y] = lensPoint();
	const { north, south } = lensTips();
	const half = (south[1] - north[1]) / 2;
	return { x, y, rx: 210, ry: half * 0.2 };
}

/** Where the roads meet the waters: the lens's east lip at the fields' height. */
const lipX = (disc: Disc, side: 1 | -1, y: number) => disc.x + side * Math.sqrt(Math.max(0, disc.r ** 2 - (y - disc.y) ** 2));

/**
 * 세갈래길 — the living fork before the Western Heavens.
 * Right paradise, left hell, middle Seocheon. The three biomes of 이승 meet here.
 */
export function crossroads(): Pt {
	const { dead } = livePair();
	const y = meadow().y;
	return [lipX(dead, 1, y) + LIVING_WATERS[0].out + 680, y + 220];
}

/**
 * 일흔여덟갈래길 — the Bifrost mouth on the Western Heavens' dead lip.
 * One of seventy-eight ways is the underworld road; the rest open other realms.
 * Not deep inside 저승 past the Samdo.
 */
export function seventyEightAt(): Pt {
	/** North of the crossing, on the near bank, clear of the Samdo's name. */
	return samdoBank(0.2, 'heavens', 220);
}

/**
 * Centre of the lens where the two discs overlap (the radical axis on the line
 * of centres). The Western Flower Fields sit here. Defaults follow the live split.
 */
export function lensPoint(a?: Disc, b?: Disc): [number, number] {
	const pair = livePair();
	a ??= pair.living;
	b ??= pair.dead;
	const dx = a.x - b.x;
	const dy = a.y - b.y;
	const dist = Math.hypot(dx, dy) || 1;
	const along = (dist * dist + b.r * b.r - a.r * a.r) / (2 * dist);
	return [b.x + (dx / dist) * along, b.y + (dy / dist) * along];
}

/**
 * The two tips of the flower-field lens, where the discs cross.
 * North is the smaller sheet y. Defaults follow the live split.
 */
export function lensTips(a?: Disc, b?: Disc): { north: [number, number]; south: [number, number] } {
	const pair = livePair();
	a ??= pair.living;
	b ??= pair.dead;
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const dist = Math.hypot(dx, dy) || 1;
	const ux = dx / dist;
	const uy = dy / dist;
	const along = (dist * dist + a.r * a.r - b.r * b.r) / (2 * dist);
	const h = Math.sqrt(Math.max(0, a.r * a.r - along * along));
	const mx = a.x + ux * along;
	const my = a.y + uy * along;
	const px = -uy;
	const py = ux;
	const north: [number, number] = [mx + px * h, my + py * h];
	const south: [number, number] = [mx - px * h, my - py * h];
	return north[1] <= south[1] ? { north, south } : { north: south, south: north };
}

/** One river bowed around the flower-field lens. Angles are canvas angles (y south). */
export type FieldRiver = {
	id: 'baek' | 'hwang' | 'jeok' | 'samdo';
	disc: Disc;
	r: number;
	a0: number;
	a1: number;
	ccw: boolean;
	/** Where the name stands, clear of the stroke. */
	at: [number, number];
};

const wrap = (a: number) => {
	const t = a % (Math.PI * 2);
	return t < 0 ? t + Math.PI * 2 : t;
};

/**
 * The short bow of `disc` between the lens tips, on `side` of the chord,
 * widened a little so the stroke wraps the tips of the fields.
 */
function fieldBow(disc: Disc, side: 'east' | 'west', widen: number): { a0: number; a1: number; ccw: boolean } {
	const { north, south } = lensTips();
	const aN = Math.atan2(north[1] - disc.y, north[0] - disc.x);
	const aS = Math.atan2(south[1] - disc.y, south[0] - disc.x);
	const sweeps = [
		{ ccw: false, sweep: wrap(aS - aN) },
		{ ccw: true, sweep: wrap(aN - aS) }
	];
	let pick = sweeps[0];
	let best = -Infinity;
	for (const s of sweeps) {
		const mid = s.ccw ? aN - s.sweep / 2 : aN + s.sweep / 2;
		const score = (side === 'east' ? 1 : -1) * Math.cos(mid);
		if (score > best) {
			best = score;
			pick = s;
		}
	}
	const dir = pick.ccw ? -1 : 1;
	return { a0: aN - dir * widen, a1: aN + dir * (pick.sweep + widen), ccw: pick.ccw };
}

/** Point on a bow, `t` from the north tip toward the south tip. */
function bowAt(disc: Disc, r: number, bow: { a0: number; a1: number; ccw: boolean }, t: number): [number, number] {
	const dir = bow.ccw ? -1 : 1;
	const span = dir * (bow.a1 - bow.a0);
	const a = bow.a0 + dir * span * t;
	return [disc.x + Math.cos(a) * r, disc.y + Math.sin(a) * r];
}

/**
 * Rivers around the Western Flower Fields.
 * From 이승, three waters approach the eastern lip of the lens, outermost first:
 * White, then Yellow, then Red against the fields. 황강 is that yellow water.
 * 황천, the Yellow Springs, stays a place deep in 저승 and is not this river.
 * From 저승, one Samdo bows along the western lip.
 */
/**
 * 삼색천, outermost first: three thin waters packed into about the Samdo's width.
 * Their ends fade out, so the names stand near the middle of the bow, stepped down
 * and clear of the crossroads.
 */
const LIVING_WATERS: { id: FieldRiver['id']; out: number; t: number }[] = DATA?.livingWaters ?? [];
const SAMDO_OUT = 110;

export function fieldRivers(): FieldRiver[] {
	const { living, dead } = livePair();
	/** Widen past the tips so the black pad reads tip-to-tip after blur. */
	const east = fieldBow(dead, 'east', 0.42);
	const west = fieldBow(living, 'west', 0.42);
	const rows: FieldRiver[] = LIVING_WATERS.map((row) => {
		const r = dead.r + row.out;
		const [x, y] = bowAt(dead, r, east, row.t);
		return { id: row.id, disc: dead, r, ...east, at: [x + 140, y] };
	});
	const sr = living.r + SAMDO_OUT;
	const [sx, sy] = bowAt(living, sr, west, 0.34);
	rows.push({ id: 'samdo', disc: living, r: sr, ...west, at: [sx - 200, sy] });
	return rows;
}

/** A point on the Samdo, `t` from the north tip toward the south, and the outward angle. */
function samdoAt(t: number): { x: number; y: number; a: number } {
	const river = fieldRivers().find((r) => r.id === 'samdo')!;
	const dir = river.ccw ? -1 : 1;
	const span = dir * (river.a1 - river.a0);
	const a = river.a0 + dir * span * t;
	return {
		x: river.disc.x + Math.cos(a) * river.r,
		y: river.disc.y + Math.sin(a) * river.r,
		a
	};
}

/**
 * A station just off the Samdo stroke.
 * `heavens` is the near bank (still the western lip). `death` is the far bank.
 */
export function samdoBank(t: number, side: 'heavens' | 'death', dist: number): [number, number] {
	const p = samdoAt(t);
	const sign = side === 'death' ? 1 : -1;
	return [p.x + Math.cos(p.a) * dist * sign, p.y + Math.sin(p.a) * dist * sign];
}

/**
 * Infinite Pond. A small island on the western lip, south of the road, where the
 * heavens step into the death realm. The west shore meets the Samdo's near bank.
 */
export function pondIsland(): {
	x: number;
	y: number;
	rx: number;
	ry: number;
	/** Long axis along the lip. */
	tilt: number;
	pond: { x: number; y: number; rx: number; ry: number };
} {
	const [x, y] = samdoBank(0.66, 'heavens', 300);
	const shore = samdoAt(0.66);
	const nx = Math.cos(shore.a);
	const ny = Math.sin(shore.a);
	return {
		x,
		y,
		rx: 340,
		ry: 230,
		tilt: -0.35,
		pond: { x: x + nx * 70, y: y + ny * 70, rx: 120, ry: 88 }
	};
}

/** 삼색천's station: just outside the living bows, up from the fork. */
function coloredRiversAt(): Pt {
	const [x, y] = crossroads();
	return [x - 280, y - 420];
}

/** Rabbit King’s Western Sky Kingdom: in the clouds, just above the three colored rivers. */
function westernSkyAt(): Pt {
	const [x, y] = coloredRiversAt();
	return [x - 20, y - 360];
}

/** Where the cosmic names stand, in sheet units. The map only draws `circles`. */
export function layoutSpots(layout: CosmosLayout): Record<MythSpot, [number, number]> {
	const { living, dead } = livePair();
	const flower = lensPoint(living, dead);
	const river = Object.fromEntries(fieldRivers().map((r) => [r.id, r.at])) as Record<FieldRiver['id'], [number, number]>;
	const m = meadow();
	const shared = {
		/** The lens's name stands in the row of the two worlds' names, over the notch; the meadow's above the fields; the ocean's name below. */
		heavens: [flower[0], living.y - living.r - 160] as [number, number],
		flowers: [m.x, m.y - m.ry * 0.5] as [number, number],
		yaksu: [m.x, m.y + m.ry * 1.15] as [number, number],
		threefold: crossroads(),
		/** Bifrost mouth on the heavens' dead lip — not deep past the Samdo. */
		seventyEight: seventyEightAt(),
		/** 열두고개: Alpine–Balkan range before the three rivers, over the Roman west. */
		passes: cosmosProject(...PASSES_AT),
		/** 삼색천: the three living waters as one station, just outside their bows. */
		coloredRivers: coloredRiversAt(),
		/** 서천명진국: cloud palace just above those rivers. */
		westernSky: westernSkyAt(),
		bliss: flipToDead(...cosmosProject(...BLISS_AT)),
		hellGate: flipToDead(...cosmosProject(...HELL_GATE_AT)),
		gateway: flipToDead(...cosmosProject(...GATEWAY_AT)),
		peoples: cosmosProject(...PEOPLES_AT),
		ten: flipToDead(...cosmosProject(...PEOPLES_AT)),
		/** Hannim inside the living circle, below the Life Realm name. */
		hannim: [living.x - 1100, living.y - living.r * 0.72] as [number, number],
		/** Heaven–Earth King in the upper lens, below the Western Heavens name. */
		hek: [flower[0], living.y - living.r * 0.58] as [number, number],
		/** Sara beside the flower meadow, not on top of its name. */
		sara: [m.x + 980, m.y] as [number, number],
		samdo: river.samdo,
		/** Island on the lip, south of the crossing, stepping into the death realm. */
		pond: [pondIsland().x, pondIsland().y - 40] as [number, number],
		/** Near bank, just before the stroke, north of the road so the name clears it. */
		weighing: samdoBank(0.44, 'heavens', 200),
		/** Far bank, just after the stroke. */
		yunchu: samdoBank(0.52, 'death', 220),
		baek: river.baek,
		hwang: river.hwang,
		jeok: river.jeok,
		pavilion: [flower[0], flower[1] + 640] as [number, number],
		court: [dead.x + 180, dead.y] as [number, number]
	};
	if (layout === 'halves') {
		return {
			...shared,
			living: [300, -1700],
			dead: [dead.x - 700, dead.y + 800],
			hells: [dead.x - 40, dead.y + 80],
			road: [flower[0] - 980, flower[1]],
			springs: [dead.x - 1100, dead.y + 260]
		};
	}
	/** Flowers in the overlap; Samdo stands on the dead lip, the three waters on the living lip. */
	return {
		...shared,
		/** Each world's name stands well above its own circle, off-centre outward to leave the Western Heavens the middle. */
		living: [living.x + 1400, living.y - living.r - 160],
		dead: [dead.x - 1400, dead.y - dead.r - 160],
		hells: [dead.x - 40, dead.y + 80],
		road: [lipX(living, -1, m.y) - SAMDO_OUT - 320, m.y],
		springs: [dead.x, dead.y + dead.r * 0.6]
	};
}

/** 극락 stands on the mirror of the tundra, 지옥 on Africa's, 명부 on the desert's. */
const BLISS_AT: LonLat = DATA?.blissAt ?? [];

const HELL_GATE_AT: LonLat = DATA?.hellGateAt ?? [];

const GATEWAY_AT: LonLat = DATA?.gatewayAt ?? [];

/** The Ten Peoples' name sits just outside their border, north of the steppe. */
const PEOPLES_AT: LonLat = DATA?.peoplesAt ?? [];

/** Twelve Mountain Passes: middle of the chain on the western arc, just before the three rivers. */
/** On the land stripe, just before the three rivers — not in the flower fields. */
export const PASSES_AT: LonLat = DATA?.passesAt ?? [];

/** Tight box around the discs (padded). Two circles is wide; halves is square. */
export function discsBox(discs: Disc[], pad = 1.06): SheetBox {
	let x0 = Infinity;
	let y0 = Infinity;
	let x1 = -Infinity;
	let y1 = -Infinity;
	for (const d of discs) {
		x0 = Math.min(x0, d.x - d.r);
		y0 = Math.min(y0, d.y - d.r);
		x1 = Math.max(x1, d.x + d.r);
		y1 = Math.max(y1, d.y + d.r);
	}
	const cx = (x0 + x1) / 2;
	const cy = (y0 + y1) / 2;
	const w = (x1 - x0) * pad;
	const h = (y1 - y0) * pad;
	return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/**
 * How far the two worlds have split: `0` is the Heaven–Earth King's one circle
 * (Beginning), `1` is the cosmos as it stands. Animated by the map toggle.
 */
let cosmosSplit = 1;

export function cosmosSplitOf(): number {
	return cosmosSplit;
}

export function setCosmosSplit(t: number) {
	cosmosSplit = Math.max(0, Math.min(1, t));
}

/**
 * Living and death discs at a split amount. At 0 they coincide as one circle at the
 * lens midpoint; at 1 they are the finished pair with the Western Heavens between.
 */
export function discsAt(split = cosmosSplit): { living: Disc; dead: Disc } {
	const s = Math.max(0, Math.min(1, split));
	const y = LIVING_DISC.y;
	const r = LIVING_DISC.r;
	const mid = (LIVING_DISC.x + DEAD_DISC.x) / 2;
	const dist = (LIVING_DISC.x - DEAD_DISC.x) * s;
	return {
		living: { x: mid + dist / 2, y, r },
		dead: { x: mid - dist / 2, y, r }
	};
}

/** The one circle before the split — HEK's world. */
export function originDisc(split = cosmosSplit): Disc {
	const { living, dead } = discsAt(split);
	return { x: (living.x + dead.x) / 2, y: living.y, r: living.r };
}

/** The active silhouette: one disc (halves / Beginning), or the two breasts (circles). */
export function viewDiscs(layout: CosmosLayout, split = cosmosSplit): Disc[] {
	if (layout === 'halves') return [HALF_DISC];
	const { living, dead } = discsAt(split);
	if (split < 0.04) return [originDisc(split)];
	return [living, dead];
}

/** Heaven hangs over the mountain at the head of the peninsula. */
export const SKY_AT: LonLat = DATA?.skyAt ?? [];

/** Tamla (Jeju): the island's pin, and the orange beacon on the 3D cosmos map. */
export const TAMLA_AT: LonLat = DATA?.tamlaAt ?? [];

/** Off-sheet stage sites, at their real coordinates. */
export const ABROAD_AT: Record<string, LonLat> = DATA?.abroadAt ?? {};

/* —————————————— regions —————————————— */

export type CosmosRegion = 'samhan' | 'hwa' | 'wa' | 'nomads' | 'tibet' | 'india' | 'persia' | 'arabia' | 'rome' | 'sea' | 'other';

/**
 * Nested frames of the same painted sheet, nearer to farther:
 * Samhan (peninsula) → Ecumene (거주세계) → World (이승) → Cosmos (이승+저승).
 */
export type CosmosScope = 'samhan' | 'sphere' | 'world' | 'cosmos';

/** Wash colours. China and Japan match the sheet's own frontier colours. */
export const REGION_COLOR: Record<CosmosRegion, string> = DATA?.regionColors ?? {};

/**
 * Civilizations Samhan knew by one name whatever dynasty ruled them: one wash,
 * no inner borders. Tibet, India, Persia, Daesik and Rome are each one. The
 * steppe is not: its khaganates (Eastern and Western Turks, the Uyghurs) are the
 * powers Goguryeo and Tang dealt with one by one, so each keeps its own shade.
 */
export const ONE_NAME: ReadonlySet<CosmosRegion> = new Set<CosmosRegion>(DATA?.oneName ?? []);

/** The baked world file still says `steppe` for the nomad band. */
export const regionOf = (r: string): CosmosRegion => (r === 'steppe' ? 'nomads' : (r as CosmosRegion));

export type CosmosLabel = {
	id: string;
	/** The region the label names (its colour; with `dynasty`, its largest standing polity's name). */
	region?: CosmosRegion;
	han: string;
	en: string;
	ko: string;
	/** Stable civilization id for the wiki. Defaults to `id` when the label does not switch with the year. */
	nation?: string;
	/** A second name, under the first. Korean reading, then hanja, then the English. */
	epithet?: { han?: string; ko?: string; en: string };
	/** A role under the epithet. The name stays the title. */
	role?: { ko: string; en: string };
	/** Stays up when names crowd. The ten peoples already do, by their mark. */
	pin?: boolean;
	/** A people of a civilization, drawn as a line under that civilization, never as its own nation. */
	people?: boolean;
	/** The Samhan label: the one civilization the three kingdoms belong to. */
	home?: boolean;
	/** Placed by `layoutSpots` rather than by longitude. */
	spot?: MythSpot;
	/** Where the label stands; a tagged label stands on its polity instead. */
	at?: LonLat;
	/** Sheet position, already on the living circle. Skips the fish-eye. */
	sheet?: Pt;
	/** Seas read as water, not as a country. */
	sea?: boolean;
	/** Show the standing dynasty under the name (the courts change dynasties; Persia, India and Rome do not). */
	dynasty?: boolean;
	/**
	 * Ecumene only: expand into every standing polity of `region` (Wei / Shu / Wu,
	 * Northern Qi / Chen, Yamato…). World/cosmos keep the civilization name instead.
	 */
	states?: boolean;
	/** Stand on each standing polity the data tags with this, named by it. */
	tag?: string;
	/** Within reach of this label, ride on it as a line instead of standing apart. */
	host?: string;
	/** Years shown, both ends included. */
	years?: [number, number];
	/** A protectorate: the court's reach, not its land. */
	protectorate?: boolean;
	/**
	 * Which frames show this label. Default: world + cosmos for civilizations,
	 * sphere alone for tribes / dynasty-as-name, cosmos alone for myth stations.
	 */
	scopes?: CosmosScope[];
	/** One of the two worlds (이승, 저승): the faintest, widest names on the map. */
	realm?: boolean;
	/** A people inside a civilization: drawn, smaller than the parent name. */
	sub?: boolean;
	/** The name in that civilization's own script, set large above the name. */
	native?: string;
	/** Which family of name it is; each family has its own type, and its own colour per name. */
	kind?: CosmosLabelKind;
	/** The text colour of a biome, river or ocean name. */
	tint?: string;
};

export type CosmosLabelKind = 'biome' | 'river' | 'ocean';

/**
 * The names on the wide map. An attested name added here (with `years` when it only
 * held for a while) appears; a `tag` label follows its polity through the data.
 */
export const COSMOS_LABELS: CosmosLabel[] = DATA?.labels ?? [];

/** Stations on the road west. Placed by `layoutSpots`. Hidden when those places are markers. */
export const MYTH_LABELS: CosmosLabel[] = DATA?.mythLabels ?? [];

/** Persia's heartland: the plateau and Mesopotamia. Its year shapes are cut to it, conquest or not. */
export const PERSIA_LANDS: LonLat[] = DATA?.persiaLands ?? [];

/* —————————————— civilization spheres —————————————— */

/**
 * A civilization's sphere. Its generous `core` seeds it; every known land pixel
 * then belongs to the nearest core within `reach` degrees, so neighbours share a
 * border and nothing is left between them. Only land is painted, except for a
 * seafaring sphere, whose core's water is its own too.
 */
export type CivSphere = {
	/** The label id this sphere belongs to. */
	id: string;
	region: CosmosRegion;
	core: LonLat[];
	/** Degrees past the core's own land the sphere may spread over land. */
	reach: number;
	/** Seafaring: the core's water belongs to the sphere. */
	sea?: boolean;
	/** Holds its land against neighbours but is not washed (the gold line is Samhan's edge). */
	quiet?: boolean;
	/** Washed again over the terrain: a dark colour that sand would otherwise bury. */
	over?: boolean;
};

/** Goguryeo's Liaodong and the Buyeo plain down to Tamla: no neighbour's wash crosses it. */
export const SAMHAN_CORE: LonLat[] = DATA?.samhanCore ?? [];

/**
 * Japan civilization: Kyushu, Shikoku, Honshu and Hokkaido. Hokkaido is inside the
 * civilizational wash; the Yamato / Wa *state* of this story's years still stops
 * short of it (Cliopatria borders), so the Emishi north is wash without a state line.
 */
const WA_CORE: LonLat[] = DATA?.waCore ?? [];

/** China proper from the Gansu corridor to the coast, and Annam down to the Ngang pass. */
const HWA_CORE: LonLat[] = DATA?.hwaCore ?? [];

/** The plateau, Kham and the Himalayan wall. */
const TIBET_CORE: LonLat[] = DATA?.tibetCore ?? [];

/**
 * Greater India heartland ≈ modern India + Pakistan + Bangladesh (and the near
 * Himalayan wall). Sri Lanka stays in the civilizational reach via `reach`.
 */
const INDIA_CORE: LonLat[] = DATA?.indiaCore ?? [];

/** Southern Seas: mainland Southeast Asia south of Annam, the straits, the islands, Taiwan, and their seas. */
const NAMYANG_CORE: LonLat[] = DATA?.namyangCore ?? [];

/** Greater Iran: Armenia, Mesopotamia, the plateau, Khorasan, Afghanistan and Transoxiana. */
const PERSIA_CORE: LonLat[] = DATA?.persiaCore ?? [];

/** Daesik, Arabia in its own right: the whole peninsula, Sinai to Oman and Yemen. */
const ARABIA_CORE: LonLat[] = DATA?.arabiaCore ?? [];

/**
 * Greater Rome as the western edge of the known world: Britain and the Rhine in the
 * north, Iberia to Anatolia, and the whole of North Africa down through the Sahara
 * to the Sahel. Arabia and the Horn stay out — the south edge turns west at Sinai.
 */
const ROME_CORE: LonLat[] = DATA?.romeCore ?? [];

/**
 * The Türk khaganate's steppe band at its height: the Black Sea steppe and the Volga,
 * the Kazakh grass, Dzungaria and the Tarim, the Altai, Mongolia up to Baikal, and
 * east to the Greater Khingan. Manchuria's forests stay outside it.
 */
const NOMAD_CORE: LonLat[] = DATA?.nomadCore ?? [];

/** First match wins where cores overlap, so the smaller, firmer cores come first. */
export const CIV_SPHERES: CivSphere[] = [
	{ id: 'samhan', region: 'samhan', core: SAMHAN_CORE, reach: 1, quiet: true },
	{ id: 'japan-wa', region: 'wa', core: WA_CORE, reach: 0.6 },
	{ id: 'hwa', region: 'hwa', core: HWA_CORE, reach: 4 },
	{ id: 'tubo', region: 'tibet', core: TIBET_CORE, reach: 5 },
	{ id: 'cheonchuk', region: 'india', core: INDIA_CORE, reach: 4 },
	{ id: 'southern-seas', region: 'sea', core: NAMYANG_CORE, reach: 3, sea: true },
	{ id: 'persia', region: 'persia', core: PERSIA_CORE, reach: 5 },
	{ id: 'daesik', region: 'arabia', core: ARABIA_CORE, reach: 1.5, over: true },
	{ id: 'bullim', region: 'rome', core: ROME_CORE, reach: 6, over: true },
	{ id: 'northern-nomads', region: 'nomads', core: NOMAD_CORE, reach: 2.5 }
];

/**
 * How far the mythic west runs, in degrees. Just past the life-disc rim, into the
 * flower-field lens — not a second continent across the underworld.
 */
const WEST_LON = -36;

/**
 * The mythic west: Koreans knew no Atlantic. Europe runs on as one land into the
 * Western Heavens — Britain in the north, the Maghreb sliding a short way west
 * with no Atlantic coast. Past that the south of the sheet is the western ocean.
 */
export const WEST_LANDS: LonLat[] = DATA?.westLands ?? [];

/**
 * From Nigeria south along the Gulf: that coast does not exist. The land continues
 * a short way west and joins the flower fields. The Cape stays ocean.
 */
export const GULF_LAND: LonLat[] = DATA?.gulfLand ?? [];

/**
 * Lands no civilization claims: Africa south of Bulim's Sahara, the
 * snowy north, and Australia. The Horn is ocean.
 */
export const UNKNOWN_LANDS: LonLat[][] = DATA?.unknownLands ?? [];

/**
 * Desert, one of the three biomes of 이승: the Sahara from the Atlas down through the
 * Sahel to Lake Chad's latitude, and the Arabian sand. Its way leads to the flower fields.
 */
export const DESERT_LANDS: LonLat[][] = DATA?.desertLands ?? [];

/** Africa and the short run into the flower fields: mirrored, the way down into 지옥. No Atlantic west coast. */
export const AFRICA_LANDS: LonLat[] = DATA?.africaLands ?? [];

/**
 * Twelve Mountain Passes: a short, low chain on the mythic western land, the last
 * ground before the three colored rivers. Small on purpose — they are a gate on
 * that stripe, not a range filling the Western Heavens.
 */
export const PASSES_RANGE: LonLat[][] = DATA?.passesRange ?? [];

/**
 * Tundra, the first biome of 이승: Scandinavia and the far north of Europe and Siberia.
 * Its cold way leads to Bliss.
 */
export const SNOW_LANDS: LonLat[][] = DATA?.snowLands ?? [];

/** Tibetan steppe / highland: the plateau itself (brown-grey grass, not jungle). */
export const STEPPE_LANDS: LonLat[][] = DATA?.steppeLands ?? [];

/**
 * Himalayan wall: a thin band along Tobun's southern lip —
 * Clash-of-Clans-style peak piles, not a flat biome wash.
 */
export const HIMALAYA_LANDS: LonLat[][] = DATA?.himalayaLands ?? [];

/** The gold Samhan outline is painted for this year only, so the slider leaves it alone. */
export const SAMHAN_GOLD_YEAR = DATA?.goldYear;

/* —————————————— the ten hells (저승 as a mirrored mortal world) —————————————— */

export type HellCourt = {
	/** 1–10, Yeomra is the fifth. */
	court: number;
	id: string;
	judge: { han: string; ko: string; en: string };
	hell: { ko: string; en: string };
	/** Material Symbols name drawn bold instead of hanja. */
	icon: string;
	/** The living sphere mirrored into this court (`CIV_SPHERES` id). */
	sphere: string;
	color: string;
	/** Where its name stands, before the mirror. */
	at: LonLat;
	/** Yumla's court is the brightest pit. */
	yumla?: boolean;
};

/**
 * Ten courts ↔ ten peoples, one each.
 * Yeomra (Yumla, 5th) holds Samhan. Raging Winds (9th) holds the Southern Seas
 * (monsoon seafarers). Boiling Cauldrons (2nd) holds India. Blade Trees (4th) holds
 * Daesik, the Land of Metal.
 */
export const TEN_HELLS: HellCourt[] = DATA?.hells ?? [];

/** Mirror of a living-world sheet point across the lens into 저승 (the discs are the same size). */
export function flipToDead(x: number, y: number): [number, number] {
	const { living, dead } = livePair();
	return [dead.x - (x - living.x), dead.y + (y - living.y)];
}

/** Where a court's name stands in 저승: the mirror of its own civilization. */
export const hellAt = (h: HellCourt): [number, number] => flipToDead(...cosmosProject(...h.at));

/* —————————————— coast corrections (painted over the baked land) —————————————— */

/** The north never ends: past the Arctic coast the snow runs on to the rim. */
export const NORTH_SNOW: LonLat[] = [
	[-40, 64], [-4, 63.2], [6, 64.4], [14, 67.4], [24, 69.6], [32, 64], [36, 63.2], [44, 63.6], [52, 66.4],
	[60, 66.2], [70, 64.8], [80, 65.4], [90, 68], [110, 69], [140, 68.2], [170, 64.8], [220, 64], [220, 160], [-40, 160]
];

/** Australia is past the known south; New Guinea and Timor stay. */
export const AUSTRALIA_WATER: LonLat[] = [
	[108, -13.2], [124, -13.8], [129, -11.6], [132, -11.2], [136.6, -11.6], [141.2, -10.9], [142.8, -10.9],
	[146.4, -13.6], [165, -20], [165, -60], [108, -60]
];

/** Sea of Okhotsk, between the mainland and Kamchatka. */
export const OKHOTSK_WATER: LonLat[] = [
	[142.4, 54.4], [145.2, 59.2], [150.4, 59.6], [155.2, 57.6], [157.4, 54.2],
	[156.2, 50.8], [152.4, 48.2], [147.6, 47.4], [144.6, 49.6], [142.8, 52.4]
];

/** Kamchatka, added so the peninsula stays land after the Okhotsk cut. */
export const KAMCHATKA_LAND: LonLat[] = [
	[156.2, 51.0], [158.4, 53.0], [159.8, 55.6], [162.0, 58.8], [163.6, 61.0],
	[162.0, 61.8], [159.6, 59.4], [158.0, 56.2], [156.4, 53.0], [155.6, 51.2]
];

/** Madagascar is past the known south. */
export const MADAGASCAR_WATER: LonLat[] = [
	[42.6, -11], [51.6, -11], [51.6, -26.6], [42.6, -26.6]
];

/**
 * No Baltic: the sea, its gulfs and Scandinavia (which the baked land drops) are one
 * land joined to the continent and the snowy north.
 */
export const BALTIC_LAND: LonLat[] = [
	[5, 53.4], [14, 53.4], [19, 54], [21.4, 55], [24, 56.4], [32, 58], [34, 64], [32, 70.5], [20, 71.4], [5, 66]
];

/** No North Sea, Channel or Biscay: Britain is joined to the continent and the mythic west. */
export const NORTH_SEA_LAND: LonLat[] = [
	[-12, 43], [-1.5, 43.3], [-1, 46], [-2, 47.5], [-4.5, 48.3], [1.5, 50], [3, 51.2], [4.5, 52.8], [8, 53.6],
	[9.5, 55], [8.8, 57.2], [10.5, 58.5], [11, 59.5], [6, 64], [-12, 64]
];

/** No west coast of Italy: Liguria, the Tyrrhenian, Sardinia and Corsica are one land. */
export const TYRRHENIAN_LAND: LonLat[] = [
	[4.2, 44.2], [5.8, 45.6], [8, 45.4], [10.2, 44.8], [12.8, 43.8], [15.2, 42.4], [17.2, 41],
	[18.2, 39.2], [17.8, 37.2], [16.2, 35.8], [13.2, 35.6], [10, 36.2], [7.6, 37.6], [5.8, 39.4],
	[4.8, 41.2], [4.4, 42.8]
];

/**
 * Fill the jagged Black Sea, then cut a smooth oval back so the coast reads as one
 * simple basin (no Crimean fjords, no Kerch clutter).
 */
export const BLACK_SEA_FILL: LonLat[] = [
	[26.8, 40.4], [29, 40], [32, 40.4], [35.5, 41], [39.5, 41.4], [42, 42.6], [42.2, 44.8],
	[40.2, 46.8], [36.5, 47.4], [32.5, 47.2], [29, 46.2], [27.2, 44.4], [26.6, 42.4]
];
export const BLACK_SEA_WATER: LonLat[] = [
	[28.6, 41.6], [31.5, 41.2], [35, 41.5], [38.2, 42.4], [40, 43.6], [40, 45], [37.6, 46.1],
	[34.2, 46.3], [30.8, 45.6], [28.8, 44.2], [28.4, 42.8]
];

/** Same treatment for the Caspian: fill the complex shore, punch a smooth oval. */
export const CASPIAN_FILL: LonLat[] = [
	[46.2, 36.4], [48.5, 36.2], [51.5, 36.8], [54.2, 38.2], [55.2, 40.5], [55, 43.5], [54, 46],
	[52, 47.2], [49.5, 47.4], [47.2, 46.2], [46, 43.5], [45.8, 40.2], [46, 37.8]
];
export const CASPIAN_WATER: LonLat[] = [
	[47.4, 37.4], [49.6, 37.2], [52.2, 38], [53.6, 39.6], [54, 42], [53.4, 44.6], [51.6, 46.2],
	[49.2, 46.4], [47.4, 45.2], [46.6, 42.6], [46.6, 39.6]
];

/**
 * Everything south of the Sahel is ocean, and the Horn is shaved off so Africa
 * ends in a blunt shore. Yemen and the Ethiopian highland stay. The gulf fill
 * (`GULF_LAND`) still runs west; this cut only takes its southern strip.
 */
export const SOUTH_AFRICA_WATER: LonLat[] = [
	[WEST_LON, 1.5], [12, 1.5], [22, 2], [32, 2.4], [40, 5], [46, 9], [51.5, 12.4], [58, 10], [58, -90], [WEST_LON, -90]
];

export const WATER_CUTS: LonLat[][] = [
	AUSTRALIA_WATER,
	OKHOTSK_WATER,
	MADAGASCAR_WATER,
	SOUTH_AFRICA_WATER,
	BLACK_SEA_WATER,
	CASPIAN_WATER
];
export const LAND_ADDS: LonLat[][] = [
	WEST_LANDS,
	GULF_LAND,
	NORTH_SNOW,
	KAMCHATKA_LAND,
	BALTIC_LAND,
	NORTH_SEA_LAND,
	TYRRHENIAN_LAND,
	BLACK_SEA_FILL,
	CASPIAN_FILL
];

/**
 * Late Permian Pangaea (~252 Ma), drawn in the one circle. East +, north +.
 * The C opens east into the Tethys; Panthalassa is the ocean around it.
 * Americas on the west, joined to Europe and Africa. India sits on the
 * east-African margin, not against Asia. Antarctica and Australia close the south.
 * Cathaysia is still an island in the eastern Tethys, not yet welded to Siberia.
 */
const PANGAEA_FIT = 1.15;
export const PANGAEA_SHAPE: readonly (readonly [number, number])[] = [
	[0.5, 0.46], [0.36, 0.58], [0.12, 0.62], [-0.08, 0.58], [-0.26, 0.54], [-0.42, 0.46],
	[-0.58, 0.32], [-0.66, 0.14], [-0.62, -0.02], [-0.54, -0.12], [-0.6, -0.26], [-0.56, -0.42],
	[-0.42, -0.54], [-0.26, -0.5], [-0.1, -0.58], [0.12, -0.64], [0.34, -0.56], [0.5, -0.42],
	[0.6, -0.24], [0.54, -0.08], [0.38, 0.0], [0.24, 0.06], [0.16, -0.04], [0.1, 0.08],
	[0.18, 0.18], [0.32, 0.16], [0.46, 0.22], [0.56, 0.32]
];
/** Cathaysian terranes, still adrift in the Tethys. */
export const PANGAEA_ISLANDS: readonly (readonly (readonly [number, number])[])[] = [
	[[0.34, 0.1], [0.44, 0.14], [0.48, 0.06], [0.4, -0.01], [0.32, 0.02]]
];
/** Appalachian–Caledonian–Ural suture, the spine of Laurasia. */
export const PANGAEA_SUTURE: readonly (readonly [number, number])[] = [
	[-0.48, 0.16], [-0.22, 0.22], [0.02, 0.28], [0.28, 0.34]
];

/** A Pangaea fraction (east, north) on a disc. Sheet +y is south. */
export function pangaeaAt(e: number, n: number, disc: Disc): Pt {
	const s = disc.r * PANGAEA_FIT;
	return [disc.x + e * s, disc.y - n * s];
}

let pangaeaRingCache: Pt[] | null = null;
/** The supercontinent's coast, in sheet units, on the Beginning circle. */
export function pangaeaRing(disc: Disc = originDisc(0)): Pt[] {
	if (pangaeaRingCache && disc.x === originDisc(0).x && disc.r === originDisc(0).r) return pangaeaRingCache;
	pangaeaRingCache = PANGAEA_SHAPE.map(([e, n]) => pangaeaAt(e, n, disc));
	return pangaeaRingCache;
}

function ringHolds(ring: readonly Pt[], x: number, y: number): boolean {
	let inside = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const [xi, yi] = ring[i];
		const [xj, yj] = ring[j];
		if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0) + xi) inside = !inside;
	}
	return inside;
}

/** True when a sheet point sits on Pangaea's land (the main coast or Cathaysia). */
export function inPangaea(x: number, y: number, disc: Disc = originDisc(0)): boolean {
	if (ringHolds(pangaeaRing(disc), x, y)) return true;
	for (const island of PANGAEA_ISLANDS) {
		if (ringHolds(island.map(([e, n]) => pangaeaAt(e, n, disc)), x, y)) return true;
	}
	return false;
}


/** How high the Sky Palace hangs over the mountain, per scope (world units). */
export const SKY_HEIGHT = { samhan: 1.5, sphere: 3.4, world: 6.2, cosmos: 7.5 } as const;

/* —————————————— scopes —————————————— */

/**
 * Nested frames of the same painted sheet, nearer to farther.
 * Switching a chip reframes; world and cosmos also change what the paint shows.
 */
export const COSMOS_SCOPES: { id: CosmosScope; en: string; ko: string; icon: string }[] = [
	{ id: 'samhan', en: 'Samhan', ko: '삼한', icon: 'landscape' },
	{ id: 'sphere', en: 'Ecumene', ko: '거주세계', icon: 'travel_explore' },
	{ id: 'world', en: 'World', ko: '이승', icon: 'public' },
	{ id: 'cosmos', en: 'Cosmos', ko: '천하', icon: 'nights_stay' }
];

/** The sheet box around a lon/lat window, sampled along its edges (the fold bends straight lines). */
function boxOf(lon0: number, lon1: number, lat0: number, lat1: number): SheetBox {
	let x0 = Infinity;
	let x1 = -Infinity;
	let y0 = Infinity;
	let y1 = -Infinity;
	for (let i = 0; i <= 24; i++) {
		const lon = lon0 + ((lon1 - lon0) * i) / 24;
		const lat = lat0 + ((lat1 - lat0) * i) / 24;
		for (const [x, y] of [cosmosProject(lon, lat0), cosmosProject(lon, lat1), cosmosProject(lon0, lat), cosmosProject(lon1, lat)]) {
			x0 = Math.min(x0, x);
			x1 = Math.max(x1, x);
			y0 = Math.min(y0, y);
			y1 = Math.max(y1, y);
		}
	}
	return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** The square the world camera frames. Both layouts are circular silhouettes. */
export const viewBox = (layout: CosmosLayout): SheetBox => discsBox(viewDiscs(layout), 1.1);

/** The painted plane: the two discs, with a little margin. Pixels outside them are cleared. */
export const COSMOS_FRAME: SheetBox = discsBox([LIVING_DISC, DEAD_DISC], 1.04);

/** The peninsula sheet's window (MAP_TERRAIN) under the live fish-eye. */
function samhanFit(): SheetBox {
	const { x, y, w, h } = MAP_TERRAIN;
	let x0 = Infinity;
	let y0 = Infinity;
	let x1 = -Infinity;
	let y1 = -Infinity;
	for (let i = 0; i <= 24; i++) {
		const t = i / 24;
		for (const [px, py] of [fishEye(x + w * t, y), fishEye(x + w * t, y + h), fishEye(x, y + h * t), fishEye(x + w, y + h * t)]) {
			x0 = Math.min(x0, px);
			y0 = Math.min(y0, py);
			x1 = Math.max(x1, px);
			y1 = Math.max(y1, py);
		}
	}
	return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/**
 * 이승 drawn alone: the AABB of the living disc (paint buffer). The 3D mesh and
 * the paint mask clip to the circle — same cylinder as the cosmos living realm.
 */
export const WORLD_SQUARE: SheetBox = discsBox([LIVING_DISC], 1);

/** How much painted ground a near frame keeps around what it fits, so no viewport shape or pan shows an edge. */
const NEAR_MARGIN = 2.6;

/**
 * Every scope paints and raises one sheet: `fit` is what the camera frames, `frame`
 * the painted, raised AABB around it. Samhan and Sphere paint well past their fit
 * so the ground runs to every edge of the view; World is 이승's circle (AABB
 * buffer, round mesh); Cosmos is both discs.
 */
export function scopeFrame(scope: CosmosScope): { fit: SheetBox; frame: SheetBox } {
	if (scope === 'world') return { fit: discsBox([LIVING_DISC], 1.04), frame: WORLD_SQUARE };
	if (scope === 'cosmos') return { fit: scopeBox('cosmos'), frame: COSMOS_FRAME };
	const fit = scope === 'samhan' ? samhanFit() : scopeBox('sphere');
	const side = Math.max(fit.w, fit.h) * NEAR_MARGIN;
	const frame = { x: fit.x + fit.w / 2 - side / 2, y: fit.y + fit.h / 2 - side / 2, w: side, h: side };
	/**
	 * Honshu sits east of the peninsula window, and the old square's west wall
	 * was still in frame. Grow the paint past every side the camera can show.
	 */
	if (scope === 'samhan') {
		frame.x -= 320;
		frame.w += 320 + 720;
		frame.y -= 120;
		frame.h += 200;
	}
	return { fit, frame };
}

/**
 * What each wide scope frames on the sheet, under the live fish-eye.
 */
export function scopeBox(scope: Exclude<CosmosScope, 'samhan'>): SheetBox {
	if (scope === 'sphere') {
		/**
		 * Tight on East Asia: Hua, Wa, the northern band — Korea large, not a
		 * postage stamp in empty ocean.
		 */
		const b = boxOf(112, 142, 20, 46);
		const [hx, hy] = homePoint();
		const x0 = Math.max(COSMOS_FRAME.x, Math.min(b.x, 2 * hx - (b.x + b.w)));
		const x1 = Math.min(COSMOS_FRAME.x + COSMOS_FRAME.w, Math.max(b.x + b.w, 2 * hx - b.x));
		const y0 = Math.max(COSMOS_FRAME.y, Math.min(b.y, 2 * hy - (b.y + b.h)));
		const y1 = Math.min(COSMOS_FRAME.y + COSMOS_FRAME.h, Math.max(b.y + b.h, 2 * hy - b.y));
		return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
	}
	if (scope === 'world') return scopeFrame('world').fit;
	/** Both discs whole: neither world is ever cut by the frame. */
	return discsBox([LIVING_DISC, DEAD_DISC], 1.03);
}

/**
 * What the camera frames. Present uses the scope's window of the one cosmos model.
 * Beginning frames the single Pangaea circle, nearer scopes zooming into it.
 */
export function cameraBox(scope: CosmosScope, beginning = false): SheetBox {
	if (!beginning) return scopeFrame(scope).fit;
	const whole = discsBox([originDisc(0)], 1.08);
	if (scope === 'world' || scope === 'cosmos') return whole;
	const k = scope === 'samhan' ? 0.36 : 0.58;
	const w = whole.w * k;
	const h = whole.h * k;
	return { x: whole.x + (whole.w - w) / 2, y: whole.y + (whole.h - h) / 2, w, h };
}

/** The camera's tilt per scope: farther out → more from above. Keep the ecumene flatter than before so East Asia doesn't fish-eye. */
export const SCOPE_VIEW: Record<CosmosScope, { az: number; el: number }> = {
	/** From the south, well tilted: the peninsula runs up the screen to Manchuria (Heewon's default, 2026-12-09). */
	samhan: { az: 0, el: 0.64 },
	sphere: { az: 0, el: 0.72 },
	/** Flat enough that 이승's circle reads round, not as a tipped ellipse. */
	world: { az: 0, el: 0.62 },
	cosmos: { az: 0, el: 0.6 }
};

/** Named cameras: for the 3D cosmos, and for the peninsula. Above is the scope's own tilt. */
export type CosmosGaze = 'above' | 'journey' | 'hells' | 'surabol' | 'sabi' | 'pyongyang' | 'tamla';

export const COSMOS_GAZES: readonly { id: CosmosGaze; en: string; ko: string; az: number; el: number }[] = [
	{ id: 'above', en: 'Above', ko: '위', az: 0, el: 0.6 },
	/** From the east, low: Samhan and the five lands in the foreground, the death realm beyond. */
	{ id: 'journey', en: 'Journey', ko: '여정', az: 1.48, el: 0.44 },
	/** The death disc from its own side, low enough that the bowl reads. */
	{ id: 'hells', en: 'Hells', ko: '지옥', az: -0.9, el: 0.38 }
];

/**
 * The peninsula seen from each capital (Heewon, 2026-12-09): the camera stands off on that city's side
 * and looks across the whole of Korea. `az` turns the camera from the south (0) toward the east (+).
 */
export const SAMHAN_GAZES: readonly { id: CosmosGaze; en: string; ko: string; az: number; el: number }[] = [
	{ id: 'above', en: 'South', ko: '남쪽', az: 0, el: 0.64 },
	/** Silla's capital, in the south-east: across the Sobaek and the Han to Goguryeo. */
	{ id: 'surabol', en: 'Surabol', ko: '서라벌', az: 0.72, el: 0.5 },
	/** Baekje's capital, in the south-west: over the Geum plain toward the Sobaek and Silla. */
	{ id: 'sabi', en: 'Sabi', ko: '사비', az: -0.62, el: 0.5 },
	/** Goguryeo's capital, from the north-west: down the peninsula, with the Yalu at the viewer's back. */
	{ id: 'pyongyang', en: 'Pyongyang', ko: '평양', az: -2.55, el: 0.5 },
	/** Tamla, low from the southern sea: the whole peninsula rising beyond the strait. */
	{ id: 'tamla', en: 'Tamla', ko: '탐라', az: 0.08, el: 0.34 }
];

/** The named cameras a scope offers in 3D, if any. */
export function gazesFor(scope: CosmosScope): readonly { id: CosmosGaze; en: string; ko: string; az: number; el: number }[] {
	return scope === 'cosmos' ? COSMOS_GAZES : scope === 'samhan' ? SAMHAN_GAZES : [];
}

/* —————————————— a court's land and its reach —————————————— */

/**
 * Tang proper: the circuits, from the Liao's west bank to Dunhuang, Hainan and the
 * Red River delta. Seaward points stand off the coast, since only the polity's own
 * edge is cut by it. Protectorates are drawn on their own rings (tangProtectorates),
 * not as overflow past this line.
 */
const TANG_PROPER: LonLat[] = DATA?.tangProper ?? [];

export type CosmosClip = {
	/** Which standing polities it cuts: by data name, or a whole region. */
	name?: RegExp;
	region?: CosmosRegion;
	ring: LonLat[];
	/** What lies past the ring: a hatched protectorate, or nothing. */
	outside: 'protectorate' | 'drop';
};

/**
 * Tang proper only — land past the ring is dropped. Anbei and Anxi are hatched
 * from their own rings. Named northern and southern protectorates still paint
 * via their own polity shapes.
 */
export const COSMOS_CLIPS: CosmosClip[] = [{ name: /^(Tang|Zhou)$/, ring: TANG_PROPER, outside: 'drop' }];

/**
 * The year's shapes are the heartland, cut so they cannot wander out of that
 * civilization's reach. Persia's heartland is the plateau in every year (Daesik
 * is its own sphere); Rome's is the standing Roman or Byzantine border.
 */
export function clipsFor(_year: number): CosmosClip[] {
	return [
		...COSMOS_CLIPS,
		{ region: 'persia', ring: PERSIA_LANDS, outside: 'drop' },
		{ region: 'nomads', ring: NOMAD_CORE, outside: 'drop' },
		{ region: 'rome', ring: ROME_CORE, outside: 'drop' },
		{ region: 'india', ring: INDIA_CORE, outside: 'drop' },
		{ region: 'tibet', ring: TIBET_CORE, outside: 'drop' }
	];
}

/** Polities that are a court's reach and nothing more: hatched whole. */
export const PROTECTORATE_NAME = /Protectorate/;
/** Anseo (安西 / Protectorate of the Western Regions) — the baked shape is never drawn. Anxi is the ring below. */
export const ANSEO_NAME = /Western Regions|Anseo|安西|서역도호/;

/**
 * Tang's reach beyond the circuits, hatched on the ecumene and the world.
 * These peaks are not one year. The roads past the Pamirs answer only from 661
 * to 665, and Goguryeo is still standing then. Andong is 668. Annan's name is 679,
 * after the steppe is already slipping. Tibet takes the four garrisons in 670;
 * they return in 692. The second Turkic khaganate takes the plateau in 682.
 * Xi and Yi prefectures (Turpan, Hami) stay administered through the gap.
 * Dongyi is the Khitan and Xi country of 649–660, a valley, not Manchuria.
 * Kunling and Mengchi are the two wings of the defeated Western Turks, and the
 * western commands are submitted oasis kings, not a second Anxi.
 */
export const TANG_PROTECTORATES: {
	id: string;
	ring: LonLat[];
	spans: [number, number][];
}[] = DATA?.protectorates ?? [];

export function tangProtectorates(year: number): (typeof TANG_PROTECTORATES)[number][] {
	return TANG_PROTECTORATES.filter((p) => p.spans.some(([a, b]) => a <= year && year <= b));
}

/** A lon/lat ring in sheet units, its edges sampled about every degree (the fold bends them). */
export function sheetRing(ring: LonLat[]): Pt[] {
	return ring.flatMap(([lon, lat], i) => {
		const [nlon, nlat] = ring[(i + 1) % ring.length];
		const n = Math.max(1, Math.ceil(Math.hypot(nlon - lon, nlat - lat)));
		return Array.from({ length: n }, (_, k) => cosmosProject(lon + ((nlon - lon) * k) / n, lat + ((nlat - lat) * k) / n));
	});
}

/* —————————————— the gold line round Samhan —————————————— */

/** The sheet's polities that are Samhan (Balhae and the West's commanderies are not). */
export const SAMHAN_POLITIES: ReadonlySet<string> = new Set<string>(DATA?.samhanPolities ?? []);

/** Islands always inside the line, whoever holds them that year; `r` is the least they draw as, in sheet units. */
export const SAMHAN_ISLES: { id: string; han: string; en: string; ko: string; at: LonLat; r: number }[] = DATA?.isles ?? [];

/** The line's gap off the coast and its width, in sheet units, per scope: wider the farther out. */
export const SAMHAN_LINE: Record<Exclude<CosmosScope, 'samhan'>, { gap: number; width: number }> = {
	sphere: { gap: 2.5, width: 4 },
	world: { gap: 4, width: 8 },
	cosmos: { gap: 5, width: 11 }
};
