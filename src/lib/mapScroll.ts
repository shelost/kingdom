/**
 * The map as a painted scroll (Heewon, 2026-12-24): ink mountains on hanji, brushed water, thin washes for
 * the nations. One region is sculpted and painted by hand-tuned scripts so far, Silla round Surabol
 * (scripts/map-scroll/, lit in Blender); past it the same brush sketches the map's own relief faintly.
 *
 * This file holds the region's box, loads its land, and answers how high the painted ground stands.
 */
import { fishEye, fishScale, unfishFast } from './cosmos';
import type { ReliefField } from './worldRelief';

const DIR = '/map-scroll/silla';

/** The painted region on the flat sheet, and its height grid (scripts/map-scroll/region.json, pack.py). */
export const SCROLL_REGION = { x: 330, y: 548, w: 94, h: 124, nx: 377, ny: 497 } as const;
export const SCROLL_FILES = { ink: `${DIR}/ink.webp`, masks: `${DIR}/masks.webp`, trees: `${DIR}/trees.webp` } as const;
/** The bare paper, day and night: the page behind the map wears it too, so the sheet has no edge. */
export const SCROLL_PAPER = { light: '#f4eddc', dark: '#171b2a' } as const;

/** Sheet units of painted height a metre of sculpted land stands (preview.py's LIFT). */
const LIFT = 0.0036;
/** Past the region the map's own relief, let down: a sketch, not yet a painting. */
const SKETCH = 0.42;
/** Sheet units over which the land lies down to the plain at the region's edge, where the two meet. */
const EDGE = 5;

export type ScrollTree = { x: number; y: number; kind: number; size: number };
export type ScrollLand = { m: Float32Array; trees: ScrollTree[] };

let loading: Promise<ScrollLand | null> | null = null;

/** The region's sculpted heights and its trees; null where the browser cannot read them. */
export function loadScrollLand(): Promise<ScrollLand | null> {
	loading ??= Promise.all([
		fetch(`${DIR}/land.z`).then((r) => {
			if (!r.ok || !r.body) throw new Error('no land');
			return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
		}),
		fetch(`${DIR}/trees.bin`).then((r) => (r.ok ? r.arrayBuffer() : new ArrayBuffer(0)))
	])
		.then(([land, trees]) => ({ m: unpack(new Uint8Array(land)), trees: stands(new DataView(trees)) }))
		.catch(() => {
			loading = null;
			return null;
		});
	return loading;
}

function unpack(b: Uint8Array): Float32Array {
	const { nx, ny } = SCROLL_REGION;
	const n = nx * ny;
	if (b.length !== n * 2) throw new Error('scroll land: wrong size');
	const m = new Float32Array(n);
	for (let j = 0; j < ny; j++) {
		let v = 0;
		for (let i = 0; i < nx; i++) {
			const p = j * nx + i;
			v += ((b[p] | (b[n + p] << 8)) << 16) >> 16;
			m[p] = v * 2;
		}
	}
	return m;
}

function stands(v: DataView): ScrollTree[] {
	const out: ScrollTree[] = [];
	const R = SCROLL_REGION;
	for (let o = 0; o + 6 <= v.byteLength; o += 6)
		out.push({
			x: R.x + (v.getUint16(o, true) / 65535) * R.w,
			y: R.y + (v.getUint16(o + 2, true) / 65535) * R.h,
			kind: v.getUint8(o + 4),
			size: v.getUint8(o + 5) / 255
		});
	return out;
}

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Sheet units a point lies inside the region (negative outside). */
const inside = (x: number, y: number) => {
	const R = SCROLL_REGION;
	return Math.min(x - R.x, R.x + R.w - x, y - R.y, R.y + R.h - y);
};

/** World height of the painted land at a flat sheet point, or null past the region. */
export function scrollHeight(land: ScrollLand, x: number, y: number): number | null {
	const d = inside(x, y);
	if (d < 0) return null;
	const R = SCROLL_REGION;
	const u = Math.min(R.nx - 1.001, ((x - R.x) / R.w) * (R.nx - 1));
	const v = Math.min(R.ny - 1.001, ((y - R.y) / R.h) * (R.ny - 1));
	const i = Math.floor(u);
	const j = Math.floor(v);
	const fx = u - i;
	const fy = v - j;
	const p = j * R.nx + i;
	const m = land.m;
	const a = m[p] * (1 - fx) + m[p + 1] * fx;
	const b = m[p + R.nx] * (1 - fx) + m[p + R.nx + 1] * fx;
	return ((a * (1 - fy) + b * fy) * LIFT * fishScale() * smooth(d / EDGE)) / 50;
}

/**
 * A close relief as the scroll draws it: flat water, the region's sculpted land, and past it the map's own
 * ground let down. A fish-eyed field in, a new one out; the metres stay, since labels and layers read them.
 */
export function scrollField(f: ReliefField, land: ScrollLand | null): ReliefField {
	const h = new Float32Array(f.h.length);
	let maxH = 0;
	const { nx, ny, box } = f;
	for (let j = 0; j < ny; j++)
		for (let i = 0; i < nx; i++) {
			const p = j * nx + i;
			if (f.m[p] <= 0) continue;
			let v = Math.max(0, f.h[p]) * SKETCH;
			if (land) {
				const [x, y] = unfishFast(box.x + (i / (nx - 1)) * box.w, box.y + (j / (ny - 1)) * box.h);
				v = scrollHeight(land, x, y) ?? v * smooth(-inside(x, y) / EDGE);
			}
			h[p] = v;
			if (v > maxH) maxH = v;
		}
	return { ...f, key: `${f.key}|scroll${land ? 1 : 0}`, h, minH: 0, maxH };
}

/** The region's box on the live fish-eyed sheet. */
export function scrollRegionBox(): { x: number; y: number; w: number; h: number } {
	const R = SCROLL_REGION;
	const [x0, y0] = fishEye(R.x, R.y);
	const [x1, y1] = fishEye(R.x + R.w, R.y + R.h);
	return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/**
 * The sketch past the region: how much ink each sample of a relief takes, from its height and the side it
 * turns from the light (upper left, as the painted region's); and in the second byte its wooded hills.
 */
export function scrollSketch(f: ReliefField): Uint8Array {
	const { nx, ny, m, box } = f;
	const out = new Uint8Array(nx * ny * 2);
	const cell = box.w / (nx - 1);
	/* read slopes over about a sheet unit and a half, whatever the grid, so a zoom does not change the drawing */
	const s = Math.max(1, Math.round(1.6 / cell));
	const k = 1 / (2 * s * cell);
	for (let j = 0; j < ny; j++) {
		const up = Math.max(0, j - s) * nx;
		const dn = Math.min(ny - 1, j + s) * nx;
		for (let i = 0; i < nx; i++) {
			const p = j * nx + i;
			const v = m[p];
			if (v <= 60) continue;
			const l = Math.max(0, i - s);
			const r = Math.min(nx - 1, i + s);
			const gx = (m[j * nx + r] - m[j * nx + l]) * k;
			const gy = (m[dn + i] - m[up + i]) * k;
			const mean = (m[j * nx + r] + m[j * nx + l] + m[dn + i] + m[up + i]) / 4;
			/* land falling away to the lower right is the side in shadow */
			const dark = Math.max(0, -(gx + gy) / 150);
			const crest = Math.max(0, (v - mean) / 85);
			const high = smooth((v - 120) / 480);
			out[p * 2] = Math.min(1, high * (0.07 + 0.62 * Math.min(1, dark) + 0.5 * Math.min(1, crest))) * 255;
			out[p * 2 + 1] = smooth((v - 70) / 160) * (1 - 0.6 * smooth((v - 700) / 500)) * 255;
		}
	}
	return out;
}
