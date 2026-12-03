import { CanvasTexture, SRGBColorSpace } from 'three';

/** A cumulus: overlapping soft puffs, flatter underneath. Three shapes, picked per cloud. */
export function puff(seed: number): CanvasTexture {
	const c = document.createElement('canvas');
	c.width = 256;
	c.height = 160;
	const g = c.getContext('2d')!;
	let s = seed * 9301 + 49297;
	const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
	for (let i = 0; i < 14; i++) {
		const x = 50 + rnd() * 156;
		const y = 62 + rnd() * 44 - (Math.abs(x - 128) / 128) * -18;
		const r = 26 + rnd() * 34;
		const grad = g.createRadialGradient(x, y, 0, x, y, r);
		grad.addColorStop(0, 'rgba(255,255,255,0.9)');
		grad.addColorStop(0.55, 'rgba(255,255,255,0.55)');
		grad.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = grad;
		g.beginPath();
		g.arc(x, y, r, 0, Math.PI * 2);
		g.fill();
	}
	/* A flat, slightly shaded base. */
	g.globalCompositeOperation = 'source-atop';
	const base = g.createLinearGradient(0, 40, 0, 150);
	base.addColorStop(0, 'rgba(255,255,255,0)');
	base.addColorStop(1, 'rgba(150,165,185,0.45)');
	g.fillStyle = base;
	g.fillRect(0, 0, 256, 160);
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	return t;
}
