/**
 * The map as a painted scroll (Heewon, 2026-12-24): ink mountains on hanji, brushed water, thin washes for
 * the nations. The land from Liaodong to Jeju is sculpted from its real heights, lit in Blender and brushed
 * by scripts/map-scroll/; past that box the same brush sketches the map's own relief.
 *
 * The whole box comes at once, coarse, for the far view; close in, the tiles under the reader's eye come too.
 * This file holds the box, loads both, and answers how high the painted ground stands.
 */
import { fishScale, unfishFast } from './cosmos';
import type { ReliefField } from './worldRelief';

const DIR = '/map-scroll';

/** The painted box on the flat sheet, and its far height grid, a sheet unit a step (scripts/map-scroll/region.json, pack.py). */
export const SCROLL_BOX = { x: 45, y: 150, w: 460, h: 620, nx: 461, ny: 621 } as const;
/** A tile: sheet units, and its own height grid. */
export const SCROLL_TILE = { w: 46, h: 62, nx: 185, ny: 249, cols: 10, rows: 10 } as const;
/** The tiles with land on them, as pack.py lists them. */
const TILES = new Set(
	'0-0 0-1 0-2 0-3 0-4 0-5 0-6 0-7 0-9 1-0 1-1 1-2 1-3 1-4 1-6 2-0 2-1 2-2 2-3 2-4 3-0 3-1 3-2 3-3 3-4 3-5 3-6 3-9 4-0 4-1 4-2 4-3 4-4 4-5 4-6 4-7 4-8 4-9 5-0 5-1 5-2 5-3 5-4 5-5 5-6 5-7 5-8 5-9 6-0 6-1 6-2 6-3 6-4 6-5 6-6 6-7 6-8 6-9 7-0 7-1 7-2 7-3 7-4 7-5 7-6 7-7 7-8 7-9 8-0 8-1 8-2 8-3 8-7 8-8 8-9 9-0 9-1 9-2 9-6 9-8 9-9'.split(' ')
);
export const SCROLL_FILES = { ink: `${DIR}/ink.webp`, masks: `${DIR}/masks.webp`, trees: `${DIR}/trees.webp` } as const;
/**
 * The same sculpted land drawn three ways: the ink scroll; the mist, its paint put away for soft stone, cloud and
 * moonlight; and the atlas, a printed sheet from afar that turns to green country close by.
 */
export type MapLook = 'scroll' | 'mist' | 'atlas';
export const isMapLook = (v: unknown): v is MapLook => v === 'scroll' || v === 'mist' || v === 'atlas';
/** The bare paper, day and night: the page behind the map wears it too (MapApp's `--scroll-paper`), so the sheet has no edge. */
export const LOOK_PAPER: Record<MapLook, { light: string; dark: string }> = {
	scroll: { light: '#f4eddc', dark: '#171b2a' },
	mist: { light: '#dde8ea', dark: '#0e1524' },
	atlas: { light: '#ece6d8', dark: '#23282b' }
};
export const SCROLL_PAPER = LOOK_PAPER.scroll;

/** Sheet units of painted height a metre of sculpted land stands (region.json's lift). */
const LIFT = 0.0036;
/** Past the box the map's own relief, let down: a sketch, not a painting. */
const SKETCH = 0.42;
/** Sheet units over which the land lies down to the plain at the box's edge, where the two meet. */
const EDGE = 5;
/** Sheet units inside the box past which no sketch shows through (`SCROLL_LAY`). */
const DEEP = 26;

export type ScrollTree = { x: number; y: number; kind: number; size: number };
/** `stand`: how tall the whole of it is let stand, of its true height (1 when left out). */
export type ScrollLand = { m: Float32Array; trees: ScrollTree[]; stand?: number };
export type ScrollTile = ScrollLand & { i: number; j: number; ink: ImageBitmap; masks: ImageBitmap };

export const hasScrollTile = (i: number, j: number) => TILES.has(`${i}-${j}`);

/** A height grid and the trees on it, as pack.py's `binary` writes them; the trees come back in sheet units. */
async function readLand(url: string, nx: number, ny: number, x: number, y: number, w: number, h: number): Promise<ScrollLand> {
	const r = await fetch(url);
	if (!r.ok) throw new Error(`scroll: no ${url}`);
	const all = await r.arrayBuffer();
	const v = new DataView(all);
	const len = v.getUint32(0, true);
	const land = new Response(new Blob([new Uint8Array(all, 4, len)]).stream().pipeThrough(new DecompressionStream('gzip')));
	const b = new Uint8Array(await land.arrayBuffer());
	const n = nx * ny;
	if (b.length !== n * 2) throw new Error('scroll land: wrong size');
	const m = new Float32Array(n);
	for (let j = 0; j < ny; j++) {
		let z = 0;
		for (let i = 0; i < nx; i++) {
			const p = j * nx + i;
			z += ((b[p] | (b[n + p] << 8)) << 16) >> 16;
			m[p] = z * 2;
		}
	}
	const trees: ScrollTree[] = [];
	for (let o = 4 + len; o + 6 <= v.byteLength; o += 6)
		trees.push({
			x: x + (v.getUint16(o, true) / 65535) * w,
			y: y + (v.getUint16(o + 2, true) / 65535) * h,
			kind: v.getUint8(o + 4),
			size: v.getUint8(o + 5) / 255
		});
	return { m, trees };
}

/** How tall the calm land stands of its true height. */
export const CALM_STAND = 0.9;

const loading = new Map<string, Promise<ScrollLand | null>>();
function wholeLand(file: string): Promise<ScrollLand | null> {
	const B = SCROLL_BOX;
	let l = loading.get(file);
	if (!l)
		loading.set(
			file,
			(l = readLand(`${DIR}/${file}`, B.nx, B.ny, B.x, B.y, B.w, B.h).catch(() => {
				loading.delete(file);
				return null;
			}))
		);
	return l;
}
/** The whole box's heights and its scattered far trees; null where the browser cannot read them. */
export const loadScrollLand = () => wholeLand('base.bin');
/**
 * The land as a backdrop (Heewon, 2026-12-24: "dont make the landscape so heavy and visually complex because they are
 * simply the background t the actual features"): the real ground, each range worn round but at its own height (truth.py).
 */
export const loadCalmLand = () => wholeLand('calm.bin').then((l) => l && { ...l, stand: CALM_STAND });

/** A picture read off the main thread, its first row the north. */
export async function scrollPicture(url: string): Promise<ImageBitmap> {
	const r = await fetch(url);
	if (!r.ok) throw new Error(`scroll: no ${url}`);
	return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

export async function loadScrollTile(i: number, j: number): Promise<ScrollTile> {
	const T = SCROLL_TILE;
	const f = `${DIR}/t/${i}-${j}`;
	const [land, ink, masks] = await Promise.all([
		readLand(`${f}.bin`, T.nx, T.ny, SCROLL_BOX.x + i * T.w, SCROLL_BOX.y + j * T.h, T.w, T.h),
		scrollPicture(`${f}.webp`),
		scrollPicture(`${f}m.webp`)
	]);
	return { ...land, i, j, ink, masks };
}

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Sheet units a point lies inside the box (negative outside). */
const inside = (x: number, y: number) => {
	const B = SCROLL_BOX;
	return Math.min(x - B.x, B.x + B.w - x, y - B.y, B.y + B.h - y);
};
/** World height of a sculpted metre at a point: the lens's scale, let down toward the box's edge. */
const stand = (x: number, y: number) => (LIFT * fishScale() * smooth(inside(x, y) / EDGE)) / 50;

function read(m: Float32Array, nx: number, ny: number, u: number, v: number): number {
	u = Math.max(0, Math.min(nx - 1.001, u));
	v = Math.max(0, Math.min(ny - 1.001, v));
	const i = Math.floor(u);
	const j = Math.floor(v);
	const fx = u - i;
	const p = j * nx + i;
	return (m[p] * (1 - fx) + m[p + 1] * fx) * (1 - v + j) + (m[p + nx] * (1 - fx) + m[p + nx + 1] * fx) * (v - j);
}

/** World height of the painted land at a flat sheet point, or null past the box. */
export function scrollHeight(land: ScrollLand, x: number, y: number): number | null {
	if (inside(x, y) < 0) return null;
	const B = SCROLL_BOX;
	return read(land.m, B.nx, B.ny, x - B.x, y - B.y) * stand(x, y) * (land.stand ?? 1);
}

/** The same from a near tile's finer grid. */
export function scrollTileHeight(t: ScrollTile, x: number, y: number): number {
	const T = SCROLL_TILE;
	const u = ((x - SCROLL_BOX.x) / T.w - t.i) * (T.nx - 1);
	const v = ((y - SCROLL_BOX.y) / T.h - t.j) * (T.ny - 1);
	return read(t.m, T.nx, T.ny, u, v) * stand(x, y);
}

/** Whether a fish-eyed frame lies wholly where the painting is full, so nothing has to be sketched. */
export function scrollCovers(box: { x: number; y: number; w: number; h: number }): boolean {
	for (let k = 0; k <= 8; k++)
		for (const [u, v] of [
			[k / 8, 0],
			[k / 8, 1],
			[0, k / 8],
			[1, k / 8]
		])
			if (inside(...unfishFast(box.x + u * box.w, box.y + v * box.h)) < DEEP) return false;
	return true;
}

/** Grid cells the painted land is read at, and drawn straight between: it is far smoother than a relief's own grid. */
const COARSE = 4;

/**
 * A close relief as the scroll draws it: flat water, the painted land, and past it the map's own ground let
 * down. A fish-eyed field in, a new one out; the metres stay, since labels and layers read them.
 */
export function scrollField(f: ReliefField, land: ScrollLand | null): ReliefField {
	const { nx, ny, box, m } = f;
	const h = new Float32Array(f.h.length);
	let maxH = 0;
	const cx = Math.ceil((nx - 1) / COARSE) + 1;
	const cy = Math.ceil((ny - 1) / COARSE) + 1;
	const on = new Float32Array(cx * cy);
	const out = new Float32Array(cx * cy);
	for (let j = 0; j < cy; j++)
		for (let i = 0; i < cx; i++) {
			const [x, y] = unfishFast(box.x + ((i * COARSE) / (nx - 1)) * box.w, box.y + ((j * COARSE) / (ny - 1)) * box.h);
			const p = j * cx + i;
			/* the painted land, and how much of the map's own ground stands past it */
			on[p] = (land && scrollHeight(land, x, y)) ?? 0;
			out[p] = land ? smooth(-inside(x, y) / EDGE) : 1;
		}
	for (let j = 0; j < ny; j++) {
		const cj = Math.min(cy - 2, Math.floor(j / COARSE));
		const v = j / COARSE - cj;
		for (let i = 0; i < nx; i++) {
			const p = j * nx + i;
			if (m[p] <= 0) continue;
			const ci = Math.min(cx - 2, Math.floor(i / COARSE));
			const u = i / COARSE - ci;
			const q = cj * cx + ci;
			const at = (a: Float32Array) => (a[q] * (1 - u) + a[q + 1] * u) * (1 - v) + (a[q + cx] * (1 - u) + a[q + cx + 1] * u) * v;
			const z = at(on) + Math.max(0, f.h[p]) * SKETCH * at(out);
			h[p] = z;
			if (z > maxH) maxH = z;
		}
	}
	return { ...f, key: `${f.key}|scroll${land ? 1 : 0}`, h, minH: 0, maxH };
}

/**
 * The sketch past the painted box: how much ink each sample of a relief takes, from its height and the side it
 * turns from the light (upper left, as the painting's); and in the second byte its wooded hills.
 */
export function scrollSketch(f: ReliefField): Uint8Array {
	const { nx, ny, m, box } = f;
	const out = new Uint8Array(nx * ny * 2);
	const cell = box.w / (nx - 1);
	/* read slopes over about a sheet unit and a half, whatever the grid, so a zoom does not change the drawing */
	const s = Math.max(1, Math.round(1.6 / cell));
	const k = 1 / (2 * s * cell);
	/* where the painting is full there is nothing to sketch */
	const tx = Math.ceil(nx / 16);
	const deep = new Uint8Array(tx * Math.ceil(ny / 16));
	for (let q = 0; q < deep.length; q++) {
		const u = ((q % tx) * 16 + 8) / (nx - 1);
		const w = (Math.floor(q / tx) * 16 + 8) / (ny - 1);
		deep[q] = inside(...unfishFast(box.x + u * box.w, box.y + w * box.h)) > DEEP + 12 * cell ? 1 : 0;
	}
	for (let j = 0; j < ny; j++) {
		const up = Math.max(0, j - s) * nx;
		const dn = Math.min(ny - 1, j + s) * nx;
		for (let i = 0; i < nx; i++) {
			const p = j * nx + i;
			const v = m[p];
			if (v <= 60 || deep[Math.floor(j / 16) * tx + Math.floor(i / 16)]) continue;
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
