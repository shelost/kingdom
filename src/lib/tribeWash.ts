/**
 * The northern peoples' grounds as soft washes on the painted map (Samhan and Ecumene): the Khitan's
 * steppe brown west of the Liao, the Malgal's forest green north and east of Goguryeo. Each ring is
 * filled, blurred well past its edge, cut back wherever a kingdom or a Chinese court already paints
 * the land, and kept to the land, so it reads as a people without a line, not a realm.
 */
import { tribeLandsAt } from '$lib/borders';

export interface TribeWashCtx {
	year: number;
	/** Canvas size in pixels, and pixels per sheet unit. */
	w: number;
	h: number;
	k: number;
	light: boolean;
	/** The kingdoms' painted land this frame (its alpha is what the washes are cut back from). */
	painted: HTMLCanvasElement;
	/** White on land, clear on the sea. */
	land: HTMLCanvasElement;
	/** Sets a context to sheet units. */
	sheet: (ctx: CanvasRenderingContext2D) => void;
	/** Sheet SVG path data → a Path2D, through the map's lens. */
	path: (d: string) => Path2D;
	scratch: (role: string, w: number, h: number) => HTMLCanvasElement;
}

export function paintTribeWashes(ctx: CanvasRenderingContext2D, o: TribeWashCtx): void {
	const lands = tribeLandsAt(o.year);
	if (!lands.length) return;
	const c = o.scratch('tribe-wash', o.w, o.h);
	const tc = c.getContext('2d')!;
	tc.setTransform(1, 0, 0, 1, 0, 0);
	tc.globalCompositeOperation = 'source-over';
	tc.globalAlpha = 1;
	tc.filter = 'none';
	tc.clearRect(0, 0, o.w, o.h);
	/* about 14 sheet units of feather (some 20 km), never so wide the canvas blur gets slow */
	const blur = Math.min(Math.max(6, 14 * o.k), o.w * 0.05);
	tc.filter = `blur(${blur.toFixed(1)}px)`;
	o.sheet(tc);
	for (const t of lands) {
		tc.fillStyle = t.color;
		tc.fill(o.path(t.d));
	}
	tc.filter = 'none';
	tc.setTransform(1, 0, 0, 1, 0, 0);
	tc.globalCompositeOperation = 'destination-out';
	tc.drawImage(o.painted, 0, 0);
	tc.globalCompositeOperation = 'destination-in';
	tc.drawImage(o.land, 0, 0);
	tc.globalCompositeOperation = 'source-over';
	ctx.save();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.globalAlpha = o.light ? 0.78 : 0.82;
	ctx.drawImage(c, 0, 0);
	ctx.restore();
}
