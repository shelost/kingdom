import { cosmosProject } from '$lib/cosmos';

/**
 * Today's map, painted in place of the chronicle's when the map's Modern switch is on: each country
 * a flat colour on the land (South Korea blue, North Korea red, China gold, Japan rose, Russia green,
 * Mongolia violet, Taiwan teal; the rest one quiet grey), its borders white. The shapes are Natural
 * Earth's (static/modern-areas.json, built by scripts/build-modern-layer.mjs), fetched only once
 * the switch is first turned on.
 */
export type ModernArea = { id: string; rings: [number, number][][] };

export const MODERN_FILL: Record<string, string> = {
	kr: '#2f6fdc',
	kp: '#d23b35',
	cn: '#e3a72f',
	jp: '#ec6fa6',
	ru: '#5fa36a',
	mn: '#9a6ad0',
	tw: '#2aa198',
	other: '#9a978d'
};

let loading: Promise<ModernArea[]> | null = null;
export function loadModernAreas(): Promise<ModernArea[]> {
	loading ??= fetch('/modern-areas.json')
		.then((r) => (r.ok ? r.json() : { areas: [] }))
		.then((d: { areas: ModernArea[] }) => d.areas)
		.catch(() => {
			loading = null;
			return [];
		});
	return loading;
}

/** Paint the countries over a sheet that shows `frame` (sheet units) across its whole canvas. */
export function paintModern(canvas: HTMLCanvasElement, frame: { x: number; y: number; w: number; h: number }, areas: ModernArea[], light: boolean) {
	if (!areas.length || !canvas.width) return;
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	const k = canvas.width / frame.w;
	ctx.save();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	const path = (a: ModernArea) => {
		const p = new Path2D();
		for (const ring of a.rings) {
			ring.forEach(([lon, lat], i) => {
				const [x, y] = cosmosProject(lon, lat);
				const px = (x - frame.x) * k;
				const py = (y - frame.y) * k;
				if (i) p.lineTo(px, py);
				else p.moveTo(px, py);
			});
			p.closePath();
		}
		return p;
	};
	const paths = areas.map((a) => ({ id: a.id, p: path(a) }));
	/* the colour multiplies into the relief, so the mountains still read through it */
	ctx.globalCompositeOperation = 'multiply';
	for (const { id, p } of paths) {
		ctx.globalAlpha = id === 'other' ? 0.35 : light ? 0.72 : 0.8;
		ctx.fillStyle = MODERN_FILL[id] ?? MODERN_FILL.other;
		ctx.fill(p, 'evenodd');
	}
	/* and a lift of the same colour on top, so the country reads as itself and not as shadow */
	ctx.globalCompositeOperation = 'source-over';
	for (const { id, p } of paths) {
		if (id === 'other') continue;
		ctx.globalAlpha = 0.28;
		ctx.fillStyle = MODERN_FILL[id];
		ctx.fill(p, 'evenodd');
	}
	ctx.globalAlpha = 0.9;
	ctx.lineJoin = 'round';
	ctx.strokeStyle = light ? '#ffffff' : '#f4f1ea';
	ctx.lineWidth = Math.max(1, canvas.width / 1400);
	for (const { p } of paths) ctx.stroke(p);
	ctx.restore();
}
