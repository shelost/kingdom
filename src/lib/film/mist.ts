/**
 * The cloud bank a mist transition flies through: soft puffs that open out past
 * the lens and turn with the camera, over a thin haze. Pure in `amount` and `u`,
 * so a scrub lands on the same frame.
 */

const HAZE = '#e4e8ee';

type Puff = { x: number; y: number; r: number; a: number; squash: number };

function seeded(i: number): number {
	const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
}

const PUFFS: Puff[] = Array.from({ length: 26 }, (_, i) => ({
	x: seeded(i * 4 + 1),
	y: seeded(i * 4 + 2),
	r: 0.35 + 0.5 * seeded(i * 4 + 3),
	a: 0.55 + 0.45 * seeded(i * 4 + 4),
	squash: 0.5 + 0.25 * seeded(i * 4 + 5)
}));

let sprite: HTMLCanvasElement | null = null;

/** One soft cloud: a cluster of overlapping round blobs, white in the middle, gone at the edge. */
function cloudSprite(): HTMLCanvasElement {
	if (sprite) return sprite;
	const size = 256;
	const c = document.createElement('canvas');
	c.width = size;
	c.height = size;
	const g = c.getContext('2d')!;
	for (let i = 0; i < 16; i++) {
		const a = seeded(i * 7 + 90) * Math.PI * 2;
		const d = seeded(i * 7 + 91) * size * 0.22;
		const x = size / 2 + Math.cos(a) * d;
		const y = size / 2 + Math.sin(a) * d * 0.7;
		const r = size * (0.16 + 0.14 * seeded(i * 7 + 92));
		const grad = g.createRadialGradient(x, y, 0, x, y, r);
		grad.addColorStop(0, 'rgba(255,255,255,0.55)');
		grad.addColorStop(0.55, 'rgba(250,251,253,0.32)');
		grad.addColorStop(1, 'rgba(245,247,250,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, size, size);
	}
	sprite = c;
	return c;
}

export function paintMist(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, u: number): void {
	ctx.clearRect(0, 0, w, h);
	if (amount <= 0.002) return;
	const cloud = cloudSprite();
	ctx.globalAlpha = amount * 0.8;
	ctx.fillStyle = HAZE;
	ctx.fillRect(0, 0, w, h);
	const span = Math.max(w, h);
	const spread = 0.5 + 1.9 * u;
	const turn = 0.55 * u;
	const cos = Math.cos(turn);
	const sin = Math.sin(turn);
	for (const p of PUFFS) {
		const dx = (p.x - 0.5) * spread * w;
		const dy = (p.y - 0.5) * spread * h;
		const x = w / 2 + dx * cos - dy * sin;
		const y = h / 2 + dx * sin + dy * cos;
		const s = span * p.r * (0.7 + 1.5 * u);
		ctx.globalAlpha = Math.min(1, amount * p.a * 1.4);
		ctx.drawImage(cloud, x - s / 2, y - (s * p.squash) / 2, s, s * p.squash);
	}
	ctx.globalAlpha = 1;
}
