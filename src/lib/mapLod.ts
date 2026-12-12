/**
 * How much of the map is in the view, in sheet units. The cosmos stays at its
 * painted resolution until the reader zooms; each threshold below brings the
 * next layer, the way a map adds streets as you come in.
 *
 *   region     the peninsula's high-res ground starts to cover the coarse sheet
 *   peninsula  kingdom names and rivers
 *   cities     capitals, and a pill on every city that has a stage model
 *   sites      the remaining towns and the land's own names
 *   model      a stage pill under the view opens its model
 *
 * Closer than the framed scope, a detail patch repaints just the ground under
 * the camera — sharper coasts, relief and borders, the way a map fills in.
 */
import type { CosmosScope, SheetBox } from '$lib/cosmos';

export const LOD = {
	region: 4200,
	peninsula: 1800,
	cities: 900,
	sites: 520
} as const;

/** 0 at the region threshold, 1 once the peninsula fills the view. */
export function insetAlpha(span: number): number {
	if (span >= LOD.region) return 0;
	if (span <= LOD.peninsula) return 1;
	return (LOD.region - span) / (LOD.region - LOD.peninsula);
}

export type DetailPatch = {
	box: SheetBox;
	/** Samples along the patch's long side. */
	long: number;
	/** Paint canvas long side, in pixels. */
	paint: number;
};

/**
 * Sheet size of what the camera actually shows. The fit box is letterboxed to
 * the canvas, so a wide window sees more ground than `fit.w / zoom`.
 */
export function viewSheet(fit: SheetBox, k: number, canvasW: number, canvasH: number): { w: number; h: number } {
	const pad = 1.04;
	let hw = (fit.w / 2) * pad;
	let hh = (fit.h / 2) * pad;
	const aspect = canvasW > 0 && canvasH > 0 ? canvasW / canvasH : hw / Math.max(hh, 1);
	if (hw / hh > aspect) hh = hw / aspect;
	else hw = hh * aspect;
	const s = Math.max(k, 0.001);
	return { w: (hw * 2) / s, h: (hh * 2) / s };
}

/**
 * The ground under the camera once the reader has zoomed past the framed scope.
 * The box covers the whole view and snaps, so a small pan or zoom does not rebuild it.
 * Null while the frame still fits.
 */
export function detailPatch(
	fit: SheetBox,
	zoom: { k: number; x: number; y: number; r: number },
	view: { w: number; h: number },
	scope: CosmosScope = 'cosmos'
): DetailPatch | null {
	const ratio = Math.min(view.w / Math.max(fit.w, 1), view.h / Math.max(fit.h, 1));
	/**
	 * Samhan always repaints the window in front of the camera. The old resting
	 * sheet covered the whole padded frame, so China and the sea were a few
	 * hundred pixels stretched across the screen.
	 */
	/* the Ecumene too: at rest its wide ground alone reads flat, with no relief or shading to speak of */
	const always = scope === 'samhan' || scope === 'sphere';
	if (ratio > 0.68 && !always) return null;
	const half = Math.max(zoom.k, 0.001);
	const dx = (zoom.x * view.w * half) / 2;
	const dy = (-zoom.y * view.h * half) / 2;
	const c = Math.cos(-zoom.r);
	const s = Math.sin(-zoom.r);
	const cx = fit.x + fit.w / 2 + dx * c - dy * s;
	const cy = fit.y + fit.h / 2 + dx * s + dy * c;
	const level = ratio > 0.4 ? 1 : ratio > 0.12 ? 2 : 3;
	/** Wider than the window, and solid to the edge, so the coarse sheet stays off screen. */
	const cover = always && ratio > 0.68 ? 2.3 : 1.55;
	const need = Math.max(view.w, view.h) * cover;
	const quantum = 1.4;
	const side = quantum ** Math.ceil(Math.log(Math.max(need, 1)) / Math.log(quantum));
	const step = side * 0.22;
	const qx = Math.round(cx / step) * step;
	const qy = Math.round(cy / step) * step;
	return {
		box: { x: qx - side / 2, y: qy - side / 2, w: side, h: side },
		/** One sample per couple of screen pixels on the resting Samhan frame. */
		long: level === 1 ? 1536 : level === 2 ? 1280 : 1792,
		paint: 4096
	};
}

/** 0 at the edge of the framed scope, 1 once the patch should cover the view. Samhan is always covered. */
export function detailAlpha(view: { w: number; h: number }, fit: SheetBox, scope: CosmosScope): number {
	if (scope === 'samhan' || scope === 'sphere') return 1;
	const ratio = Math.min(view.w / Math.max(fit.w, 1), view.h / Math.max(fit.h, 1));
	const far = 0.68;
	const near = 0.6;
	if (ratio >= far) return 0;
	if (ratio <= near) return 1;
	return (far - ratio) / (far - near);
}
export const showRiver = (scope: CosmosScope, span: number) => scope === 'samhan' || span < LOD.peninsula;
/** Capitals arrive first; the rest of the towns wait until the view is closer. */
export const showPlace = (scope: CosmosScope, span: number, capital: boolean) =>
	scope === 'samhan' || span < (capital ? LOD.cities : LOD.sites);
/** Stage-model cities, as pills. */
export const showPill = (scope: CosmosScope, span: number) => scope === 'samhan' || span < LOD.cities;

/**
 * Sheet-unit nudge for a name that would sit on a small island.
 * The dot stays on the city; the pill moves.
 */
export const LABEL_NUDGE: Record<string, [number, number]> = {
	/** Just north of the dot, so the pill clears Tamla’s island without leaving the circle. */
	mugun: [20, -42]
};

export function labelNudge(id: string): [number, number] {
	return LABEL_NUDGE[id] ?? [0, 0];
}

/** Names that fit: lower rank wins, the rest wait for a closer view. */
export function keepRoom(items: { key: string; at: [number, number] | null; w: number; h: number; rank: number }[]): Set<string> {
	const order = items.map((it, i) => ({ it, i })).sort((a, b) => a.it.rank - b.it.rank || a.i - b.i);
	const kept: [number, number, number, number][] = [];
	const keys = new Set<string>();
	for (const { it } of order) {
		if (!it.at) continue;
		const [x, y] = it.at;
		const box: [number, number, number, number] = [x - it.w / 2, y - it.h / 2, x + it.w / 2, y + it.h / 2];
		if (kept.some((k) => box[0] < k[2] && box[2] > k[0] && box[1] < k[3] && box[3] > k[1])) continue;
		kept.push(box);
		keys.add(it.key);
	}
	return keys;
}

let featherMask: HTMLCanvasElement | null = null;
/**
 * Soften the rim of a close-up sheet so it melts into the coarser ground under it.
 * The ramp is built as one full-size mask first: `destination-in` clears everything the
 * source does not cover, so four edge bands drawn straight onto the sheet each erased the
 * rest of it, leaving the coarse sheet showing through the whole close-up.
 */
export function featherInset(canvas: HTMLCanvasElement, margin = 0.22) {
	const c = canvas.getContext('2d');
	if (!c) return;
	const w = canvas.width;
	const h = canvas.height;
	if (!w || !h) return;
	const mx = Math.max(1, w * margin) / w;
	const my = Math.max(1, h * margin) / h;
	featherMask ??= document.createElement('canvas');
	const m = featherMask;
	m.width = w;
	m.height = h;
	const k = m.getContext('2d')!;
	const ramp = (x1: number, y1: number, edge: number) => {
		const g = k.createLinearGradient(0, 0, x1, y1);
		g.addColorStop(0, 'rgba(0,0,0,0)');
		g.addColorStop(edge, 'rgba(0,0,0,1)');
		g.addColorStop(1 - edge, 'rgba(0,0,0,1)');
		g.addColorStop(1, 'rgba(0,0,0,0)');
		return g;
	};
	k.fillStyle = ramp(w, 0, mx);
	k.fillRect(0, 0, w, h);
	k.globalCompositeOperation = 'destination-in';
	k.fillStyle = ramp(0, h, my);
	k.fillRect(0, 0, w, h);
	c.save();
	c.setTransform(1, 0, 0, 1, 0, 0);
	c.globalCompositeOperation = 'destination-in';
	c.drawImage(m, 0, 0);
	c.restore();
	m.width = 0;
	m.height = 0;
}

/**
 * How big the things standing on the 3D map are (forts, ports and hubs, towns, trees, ships, figures,
 * plaques): sized to the land, not to the screen (Heewon, 2026-12-09: "more attached to the actual scene
 * instead so that the zoomed-out view is not too crowded"). Their size on the ground is fixed at what a
 * view of the south of the peninsula shows (zoom `SCENE_K`), so the whole-peninsula view shows them
 * small. Past that zoom they shrink on the ground a little, so a close view does not fill with one fort.
 * The factor multiplies a size given as a share of the frame.
 */
export const SCENE_K = 2.5;
export function sceneSize(k: number): number {
	const z = Math.max(1, k);
	return z <= SCENE_K ? 1 / SCENE_K : (1 / SCENE_K) * (SCENE_K / z) ** 0.4;
}
/** `sceneSize` in eighths of a doubling of the zoom, for what is costly to lay again (towns, trees). */
export function sceneSizeStep(k: number): number {
	return sceneSize(2 ** (Math.round(Math.log2(Math.max(1, k)) * 8) / 8));
}
