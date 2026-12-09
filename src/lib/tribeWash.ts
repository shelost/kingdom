/**
 * The northern peoples' grounds as soft washes on the painted map (Samhan and Ecumene): the Khitan's
 * steppe brown west of the Liao, the Malgal's forest green north and east of Goguryeo. Each ring is
 * filled, blurred well past its edge, cut back wherever a kingdom or a Chinese court already paints
 * the land, and kept to the land, so it reads as a people without a line, not a realm.
 */
import { project, tribeLandsAt } from '$lib/borders';
import { peopleDrift, steppeLandsAt, steppeSpotsAt } from '$lib/steppe';
import type { Season } from '$lib/worldRelief';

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
	/** Natural's season: the herders' camps walk north in summer and back to the valleys in winter. */
	season?: Season;
	/** Only the united khaganates (the wide frames, under the Ecumene's paint, so its edge never cuts a khaganate). */
	realmsOnly?: boolean;
	/** The camps walk in 3D over this paint: the wandering peoples' camps are painted as their grounds, wider and faint. */
	campsWalk?: boolean;
}

export function paintTribeWashes(ctx: CanvasRenderingContext2D, o: TribeWashCtx): void {
	const lands = o.realmsOnly ? [] : tribeLandsAt(o.year);
	const spots = o.realmsOnly ? [] : steppeSpotsAt(o.year, o.season);
	const realms = steppeLandsAt(o.year, o.season);
	if (!lands.length && !spots.length && !realms.length) return;
	const c = o.scratch('tribe-wash', o.w, o.h);
	const tc = c.getContext('2d')!;
	tc.setTransform(1, 0, 0, 1, 0, 0);
	tc.globalCompositeOperation = 'source-over';
	tc.globalAlpha = 1;
	tc.filter = 'none';
	tc.clearRect(0, 0, o.w, o.h);
	/* feather in sheet units, never so wide the canvas blur gets slow */
	const feather = (units: number) => `blur(${Math.min(Math.max(4, units * o.k), o.w * 0.05).toFixed(1)}px)`;
	/* the people's broad ground, faint, moving with the whole people: what ties its camps together */
	tc.filter = feather(14);
	o.sheet(tc);
	tc.globalAlpha = spots.length ? 0.34 : 1;
	for (const t of lands) {
		const [dl, dp] = peopleDrift(t.id, o.year, o.season);
		const d = `M${t.ring.map(([lon, lat]) => project(lon + dl, lat + dp).map((v) => v.toFixed(1)).join(',')).join('L')}Z`;
		tc.fillStyle = t.color;
		tc.fill(o.path(d));
	}
	/* each tribe's camp, in its own shade, as Gaya's leagues are: many peoples, no realm */
	tc.setTransform(1, 0, 0, 1, 0, 0);
	tc.filter = feather(9);
	o.sheet(tc);
	for (const s of spots) {
		const walks = o.campsWalk && s.mobile > 0;
		tc.globalAlpha = walks ? 0.4 : 0.9;
		tc.fillStyle = s.color;
		/* walking, the camp itself is drawn in 3D; here only the ground it walks over */
		tc.fill(o.path(walks ? s.ground : s.d));
	}
	tc.globalAlpha = 0.9;
	/* one khagan, one land: a firmer edge than the scattered tribes */
	tc.setTransform(1, 0, 0, 1, 0, 0);
	tc.filter = feather(10);
	o.sheet(tc);
	tc.globalAlpha = 0.86;
	for (const r of realms) {
		tc.fillStyle = r.color;
		tc.fill(o.path(r.d));
	}
	tc.globalAlpha = 1;
	tc.filter = 'none';
	tc.setTransform(1, 0, 0, 1, 0, 0);
	tc.globalCompositeOperation = 'destination-out';
	tc.drawImage(o.painted, 0, 0);
	tc.globalCompositeOperation = 'destination-in';
	tc.drawImage(o.land, 0, 0);
	tc.globalCompositeOperation = 'source-over';
	ctx.save();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.globalAlpha = o.light ? 0.8 : 0.84;
	ctx.drawImage(c, 0, 0);
	ctx.restore();
}
