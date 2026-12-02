/**
 * The prologue as shadow boxes. Each scene is a stack of torn sheets in front of
 * one light, with the moving cut-outs that live on them.
 */
import { banner, birds, boat, chariot, flames, leaves, person, procession, reeds, smoke, snow, sparks, stars, sun, swell, tiger, type Who } from './actors';
import { BLEED, H, W, birch, blob, cloud, disc, ease, fillTo, fillUp, hall, jag, lane, peaks, pine, poly, ridge, span, town, yAt, type Pt } from './kit';
import type { PaperScene } from './render';

type Ctx = CanvasRenderingContext2D;

/** A hall that grows up out of the ground as `rise` goes 0…1, so a palace arrives behind the people. */
function rising(ctx: Ctx, x: number, y: number, w: number, h: number, rise: number, tiers = 2): void {
	if (rise < 0.02) return;
	const path = new Path2D();
	hall(path, x, y, w, h, tiers);
	ctx.save();
	ctx.translate(0, y);
	ctx.scale(1, rise);
	ctx.translate(0, -y);
	ctx.fill(path);
	ctx.restore();
}

function moon(ctx: Ctx, x: number, y: number, r: number, body: string): void {
	ctx.fillStyle = body;
	ctx.shadowColor = body;
	ctx.shadowBlur = r * 0.45;
	ctx.beginPath();
	disc(ctx, x, y, r);
	ctx.fill();
	ctx.shadowBlur = 0;
	ctx.fillStyle = 'rgba(160,140,110,0.18)';
	ctx.beginPath();
	blob(ctx, x - r * 0.25, y - r * 0.2, r * 0.22, r * 0.17, 5);
	blob(ctx, x + r * 0.28, y + r * 0.26, r * 0.15, r * 0.12, 6);
	blob(ctx, x + r * 0.15, y - r * 0.33, r * 0.09, r * 0.08, 7);
	ctx.fill();
}

/* ── Back when tigers used to smoke ─────────────────────────────── */

const TIGER_CRAG: Pt[] = jag(
	[
		[360, 1200],
		[400, 880],
		[452, 740],
		[500, 690],
		[548, 640],
		[620, 612],
		[720, 603],
		[880, 600],
		[1010, 596],
		[1080, 604],
		[1150, 582],
		[1236, 590],
		[1214, 632],
		[1168, 668],
		[1196, 760],
		[1180, 880],
		[1240, 1200]
	],
	29,
	7
);

const tigers: PaperScene = {
	sky: ['#0a1222', '#1f2d47'],
	far: '#34445f',
	near: '#070b14',
	light: { x: 1420, y: 280, r: 760, color: '#f3e7c6', flicker: 0.04, power: 0.75 },
	cam: { from: [-70, 20, 1.02], to: [50, -16, 1.14] },
	back: (ctx, f) => {
		stars(ctx, f.t, 70, 3, 520);
		moon(ctx, 1420, 280, 150, '#f4ecd6');
	},
	sheets: [
		{ depth: 0.06, rim: 0.9, cut: (p) => fillTo(p, peaks(11, 760, [{ x: 200, h: 260, w: 260 }, { x: 820, h: 180, w: 200 }, { x: 1650, h: 300, w: 280 }])) },
		{ depth: 0.22, cut: (p) => fillTo(p, peaks(12, 820, [{ x: 500, h: 200, w: 240 }, { x: 1300, h: 150, w: 260 }, { x: 1950, h: 240, w: 220 }])) },
		{
			depth: 0.34,
			color: '#56647e',
			rim: 0.8,
			move: (f) => [Math.sin(f.t * 0.08) * 50, 0],
			cut: (p) => {
				cloud(p, -200, 720, 900, 90, 21);
				cloud(p, 900, 750, 1000, 80, 22);
			}
		},
		{
			depth: 0.55,
			cut: (p) => {
				fillTo(p, ridge(31, 900, 30));
				poly(p, TIGER_CRAG);
				pine(p, 500, 690, 340, 33, -0.25);
			},
			draw: (ctx, f) => {
				const bowl = tiger(ctx, 790, 601, 1.45, f.t, { coat: '#a95f27', stripe: '#120c08', eye: '#f2d27a', grain: f.grain });
				smoke(ctx, bowl[0], bowl[1], f.t, '#d9dde6', 380);
			}
		},
		{
			depth: 0.78,
			cut: (p) => fillTo(p, peaks(41, 1010, [{ x: 1600, h: 300, w: 300 }, { x: -50, h: 250, w: 260 }])),
			draw: (ctx, f) => {
				ctx.shadowColor = 'transparent';
				ctx.fillStyle = '#020409';
				ctx.beginPath();
				blob(ctx, 1600, 890, 92, 72, 44, 0.08);
				ctx.fill();
				ctx.fillStyle = '#231d19';
				ctx.beginPath();
				disc(ctx, 1600, 900, 36);
				disc(ctx, 1572, 870, 12);
				disc(ctx, 1628, 870, 12);
				ctx.fill();
				const blink = (f.t % 4.2) < 0.16 ? 0 : 1;
				ctx.fillStyle = `rgba(242,210,122,${0.85 * blink})`;
				ctx.shadowColor = '#f2d27a';
				ctx.shadowBlur = 8;
				ctx.beginPath();
				disc(ctx, 1588, 894, 3.2);
				disc(ctx, 1612, 894, 3.2);
				ctx.fill();
			}
		},
		{
			depth: 0.95,
			rim: 0.2,
			cut: (p) => {
				fillTo(p, ridge(53, 1020, 24));
				pine(p, 120, 1060, 520, 51, 0.15);
				pine(p, 1930, 1080, 460, 52, -0.2);
			}
		}
	]
};

/* ── Heaven sent down a man ─────────────────────────────────────── */

const OBANG = ['#3e79e4', '#c8302c', '#e8c34a', '#f4efe2', '#2a2a2e'];

/** A wall of cloud: cumulus stacked down to the floor of the box, its ends torn and rounded. */
function cloudBank(p: Path2D, x: number, w: number, top: number, seed: number): void {
	for (let i = 0; i < 7; i++) {
		const inset = w * (i % 2 === 0 ? 0 : 0.05);
		cloud(p, x + inset, top + 170 + i * 140, w - inset * 2, 220 + i * 20, seed + i * 5);
	}
	poly(
		p,
		jag(
			[
				[x + w * 0.08, top + 900],
				[x + w * 0.92, top + 900],
				[x + w * 0.94, H + BLEED],
				[x + w * 0.06, H + BLEED]
			],
			seed + 40,
			16,
			24
		)
	);
}

const heaven: PaperScene = {
	sky: ['#f7dca0', '#e7a46a'],
	far: '#f6e5c4',
	near: '#9a5a48',
	light: { x: 1000, y: 160, r: 1000, color: '#fff2cc', power: 0.95 },
	cam: { from: [0, -60, 1.0], to: [0, 50, 1.1] },
	back: (ctx, f) => {
		ctx.fillStyle = 'rgba(255,248,220,0.16)';
		ctx.beginPath();
		for (let i = 0; i < 9; i++) {
			const a = Math.PI / 2 - 0.85 + i * 0.21 + Math.sin(f.t * 0.2 + i) * 0.02;
			poly(ctx, [
				[1000, 40],
				[1000 + Math.cos(a - 0.04) * 1600, 40 + Math.sin(a - 0.04) * 1600],
				[1000 + Math.cos(a + 0.04) * 1600, 40 + Math.sin(a + 0.04) * 1600]
			]);
		}
		ctx.fill();
	},
	sheets: [
		{
			depth: 0.04,
			color: '#d9b48c',
			rim: 1,
			cut: (p) => {
				cloud(p, 250, 340, 640, 80, 61);
				hall(p, 560, 300, 260, 200, 2);
				cloud(p, 1180, 310, 620, 70, 62);
				hall(p, 1450, 270, 200, 160, 2);
			}
		},
		{
			depth: 0.12,
			color: '#4d3f55',
			rim: 0.4,
			cut: (p) => fillTo(p, peaks(63, 1100, [{ x: 1000, h: 330, w: 260 }, { x: 400, h: 180, w: 240 }, { x: 1650, h: 200, w: 260 }])),
			draw: (ctx) => {
				ctx.shadowColor = 'transparent';
				ctx.fillStyle = '#f3efe6';
				ctx.beginPath();
				poly(ctx, [
					[1000, 772],
					[1068, 822],
					[1040, 814],
					[1012, 834],
					[982, 812],
					[934, 824]
				]);
				ctx.fill();
			}
		},
		{ depth: 0.4, color: '#fbf0dc', rim: 0.7, move: (f) => [-460 * ease(f.k), 0], cut: (p) => cloudBank(p, -500, 1520, 560, 71) },
		{ depth: 0.42, color: '#f8e9d0', rim: 0.7, move: (f) => [460 * ease(f.k), 0], cut: (p) => cloudBank(p, 980, 1540, 600, 73) },
		{
			depth: 0.62,
			draw: (ctx, f) => {
				const u = ease(f.k);
				const y = 140 + u * 560;
				const s = 0.85 + u * 0.75;
				const x = 1000 + Math.sin(f.t * 0.7) * 10;
				ctx.save();
				ctx.shadowColor = 'transparent';
				ctx.fillStyle = 'rgba(255,250,235,0.55)';
				ctx.beginPath();
				for (let i = 0; i < 7; i++) {
					const sx = x - 90 * s + i * 30 * s;
					const len = (120 + ((i * 37) % 80)) * s * (0.4 + u);
					poly(ctx, [
						[sx - 2, y - 60 * s],
						[sx + 2, y - 60 * s],
						[sx + 1, y - 60 * s - len],
						[sx - 1, y - 60 * s - len]
					]);
				}
				ctx.fill();
				ctx.restore();
				chariot(ctx, x, y, s, f.t, OBANG);
			}
		},
		{ depth: 0.86, color: '#f1dcbc', rim: 0.5, move: (f) => [-700 * ease(f.k), 0], cut: (p) => cloudBank(p, -700, 1300, 780, 75) },
		{ depth: 0.88, color: '#eed6b4', rim: 0.5, move: (f) => [700 * ease(f.k), 0], cut: (p) => cloudBank(p, 1400, 1300, 800, 77) }
	]
};

/* ── The same snow summit, after the gardener is gone ──────────── */

const PEAK_FAR = peaks(201, 640, [{ x: 260, h: 260, w: 180 }, { x: 1740, h: 300, w: 200 }], 14);
const PEAK_MID = peaks(202, 760, [{ x: 620, h: 220, w: 160 }, { x: 1460, h: 250, w: 170 }], 12);
const PEAK_TOP = peaks(203, 900, [{ x: 1000, h: 260, w: 200 }], 10);

const peak: PaperScene = {
	sky: ['#d5e2ee', '#f6f3ec'],
	far: '#c5d2de',
	near: '#8ea0b4',
	light: { x: 1240, y: 240, r: 980, color: '#fff4dc', power: 0.75 },
	cam: { from: [0, 24, 0.94], to: [8, -18, 1.16] },
	back: (ctx, f) => sun(ctx, 1280, 220, 64, f.t, '#fff6e2', 'rgba(255,246,220,0.28)', 6),
	sheets: [
		{ depth: 0.05, color: '#e7eef5', cut: (p) => fillTo(p, PEAK_FAR) },
		{ depth: 0.22, color: '#d5e1ec', cut: (p) => fillTo(p, PEAK_MID) },
		{
			depth: 0.42,
			color: '#f3f6f8',
			cut: (p) => {
				fillTo(p, ridge(204, 820, 22, 0.35));
				pine(p, 280, 830, 180, 205, 0.15);
				pine(p, 1720, 840, 200, 206, -0.18);
			}
		},
		{
			depth: 0.64,
			color: '#f7f4ee',
			cut: (p) => fillTo(p, PEAK_TOP),
			draw: (ctx, f) => person(ctx, 1000, yAt(PEAK_TOP, 1000) + 4, 2.5, { robe: true, wind: 2.2, trim: '#d5e4f2' })
		},
		{ depth: 0.9, color: '#e4ebf2', cut: (p) => fillTo(p, ridge(207, 1030, 16)) }
	],
	front: (ctx, f) => snow(ctx, f.t, 90, 21, 2)
};

/* ── He fell in love with a woman ───────────────────────────────── */

const LOVE_GROUND = ridge(81, 820, 18);

const love: PaperScene = {
	sky: ['#241a33', '#d98b5f'],
	far: '#7a5068',
	near: '#140d18',
	light: { x: 1000, y: 600, r: 760, color: '#ffd29a', power: 0.85 },
	cam: { from: [-50, 10, 1.0], to: [10, -20, 1.16] },
	back: (ctx, f) => sun(ctx, 1000, 640, 120, f.t, '#ffcf8a', 'rgba(255,214,150,0.22)'),
	sheets: [
		{ depth: 0.06, cut: (p) => fillTo(p, peaks(82, 720, [{ x: 300, h: 160, w: 260 }, { x: 1700, h: 200, w: 300 }])) },
		{ depth: 0.26, cut: (p) => fillTo(p, ridge(84, 760, 50, 0.7)) },
		{
			depth: 0.52,
			cut: (p) => {
				fillTo(p, LOVE_GROUND);
				birch(p, 1280, 800, 460, 83);
			},
			draw: (ctx, f) => {
				const u = span(f.k, 0.06, 0.7);
				const moving = u < 0.98;
				const mx = 360 + 700 * u;
				person(ctx, mx, yAt(LOVE_GROUND, mx), 2.35, { robe: true, walk: moving ? f.t * 4.4 : undefined, reach: span(f.k, 0.72, 0.92), wind: 1.3, trim: '#d5e4f2' });
				person(ctx, 1240, yAt(LOVE_GROUND, 1240), 2.15, { skirt: true, dir: -1, wind: 1.4, trim: '#8a6a4a' });
			}
		},
		{ depth: 0.9, cut: (p) => fillTo(p, ridge(86, 990, 20)), draw: (ctx, f) => reeds(ctx, -200, 2200, 990, f.t, 90, 87, 90) }
	],
	front: (ctx, f) => leaves(ctx, f.t, 40, 9, ['#e9c46a', '#d98a3a', '#f4e1a6'])
};

/* ── He ruled as the Wanggum ────────────────────────────────────── */

const WANG_HILLS = ridge(92, 800, 16, 0.6);
const WANG_PEAK = peaks(93, 1000, [{ x: 1000, h: 420, w: 170 }], 8);
const WANG_NEAR = ridge(94, 930, 18, 0.6);

function bowers(ctx: Ctx, line: Pt[], t: number, from: number, to: number, step: number, s: number, gapA: number, gapB: number): void {
	for (let x = from, i = 0; x <= to; x += step, i++) {
		if (x > gapA && x < gapB) continue;
		const bow = (Math.sin(t * 1.6 - i * 0.45) * 0.5 + 0.5) * 0.8;
		person(ctx, x, yAt(line, x), s, { bow, dir: x < 1000 ? 1 : -1, cap: 'knot' });
	}
}

const wanggum: PaperScene = {
	sky: ['#1b1531', '#e2894f'],
	far: '#7b4a52',
	near: '#0f0a12',
	light: { x: 1000, y: 640, r: 900, color: '#ffc97a', rise: 260, power: 0.95 },
	cam: { from: [0, 50, 1.0], to: [0, -30, 1.12] },
	back: (ctx, f) => sun(ctx, 1000, 640 - 260 * ease(f.k), 140, f.t, '#ffd58e', 'rgba(255,205,130,0.35)', 20),
	sheets: [
		{ depth: 0.08, cut: (p) => fillTo(p, peaks(91, 760, [{ x: 250, h: 200, w: 260 }, { x: 1750, h: 220, w: 280 }])) },
		{ depth: 0.3, cut: (p) => fillTo(p, WANG_HILLS), draw: (ctx, f) => bowers(ctx, WANG_HILLS, f.t, 120, 1880, 80, 0.8, 820, 1180) },
		{
			depth: 0.55,
			cut: (p) => fillTo(p, WANG_PEAK),
			draw: (ctx, f) => person(ctx, 1000, yAt(WANG_PEAK, 1000) + 4, 2.0, { cap: 'crown', lift: span(f.k, 0.3, 0.7), wind: 1.5 })
		},
		{ depth: 0.85, cut: (p) => fillTo(p, WANG_NEAR), draw: (ctx, f) => bowers(ctx, WANG_NEAR, f.t + 0.7, 40, 1960, 110, 1.6, 700, 1300) }
	]
};

/* ── A son is born, grows into the king, and his parents go home ── */

const BORN_GROUND = ridge(211, 860, 16, 0.5);

function windOff(ctx: Ctx, x: number, y: number, t: number, a: number): void {
	ctx.save();
	ctx.globalAlpha = a;
	ctx.strokeStyle = 'rgba(255,248,230,0.85)';
	ctx.lineWidth = 2;
	for (let i = 0; i < 7; i++) {
		const yy = y - 40 + ((t * 40 + i * 37) % 160);
		const xx = x - 80 + ((t * 90 + i * 50) % 200);
		ctx.beginPath();
		ctx.moveTo(xx, yy);
		ctx.lineTo(xx + 46, yy - 4);
		ctx.stroke();
	}
	ctx.restore();
}

const born: PaperScene = {
	sky: ['#2a2038', '#e08a55'],
	far: '#7a5060',
	near: '#140e16',
	light: { x: 1000, y: 420, r: 860, color: '#ffe0a4', power: 0.9 },
	cam: { from: [-20, 16, 1.0], to: [0, -24, 1.18] },
	back: (ctx, f) => sun(ctx, 1000, 380, 90, f.t, '#ffd89a', 'rgba(255,220,160,0.3)', 10),
	sheets: [
		{ depth: 0.06, cut: (p) => fillTo(p, peaks(212, 700, [{ x: 300, h: 180, w: 240 }, { x: 1700, h: 200, w: 260 }])) },
		{ depth: 0.28, cut: (p) => fillTo(p, ridge(213, 780, 28, 0.5)), draw: (ctx, f) => rising(ctx, 1000, yAt(ridge(213, 780, 28, 0.5), 1000) + 6, 240, 160, span(f.k, 0.55, 0.9), 2) },
		{
			depth: 0.58,
			cut: (p) => {
				fillTo(p, BORN_GROUND);
				birch(p, 640, 850, 280, 214);
			},
			draw: (ctx, f) => {
				const bornK = span(f.k, 0.02, 0.14);
				const grow = span(f.k, 0.12, 0.58);
				const up = span(f.k, 0.5, 0.94);
				const fade = 1 - span(f.k, 0.7, 1);
				const gx = 1080;
				const gy = yAt(BORN_GROUND, gx) + 4;
				if (bornK > 0.01 && grow < 0.4) {
					ctx.save();
					ctx.globalAlpha = bornK * (1 - ease(Math.min(1, grow * 2.4)));
					ctx.beginPath();
					ctx.ellipse(gx + 8, gy - 10, 16, 10, -0.5, 0, Math.PI * 2);
					ctx.fill();
					ctx.restore();
				}
				const s = 0.5 + 1.9 * grow;
				const kx = gx + (1000 - gx) * grow;
				person(ctx, kx, yAt(BORN_GROUND, kx) + 4, s, {
					cap: grow > 0.78 ? 'crown' : 'knot',
					robe: grow > 0.5,
					wind: 1,
					lift: grow > 0.82 ? 0.45 : 0,
					trim: grow > 0.78 ? '#e7c56a' : '#f4efe4'
				});
				ctx.save();
				ctx.globalAlpha = Math.max(0, fade);
				const py = gy - up * 520;
				const beam = ctx.createLinearGradient(gx, py - 280, gx, py + 560);
				beam.addColorStop(0, `rgba(255,246,214,${0.02 * up})`);
				beam.addColorStop(0.4, `rgba(255,232,170,${0.72 * up * Math.max(0, fade)})`);
				beam.addColorStop(1, 'rgba(255,232,170,0)');
				ctx.fillStyle = beam;
				ctx.fillRect(gx - 90, py - 300, 200, 900);
				ctx.fillStyle = f.color;
				person(ctx, gx - 40, py, 1.7, { robe: true, wind: 2 + up * 4, lift: 0.4 * up, trim: '#d5e4f2' });
				person(ctx, gx + 46, py, 1.6, { skirt: true, dir: -1, wind: 2 + up * 4, lift: 0.35 * up, trim: '#8a6a4a' });
				ctx.restore();
				windOff(ctx, gx, py, f.t, up * (1 - Math.max(0, fade)));
			}
		},
		{ depth: 0.88, cut: (p) => fillTo(p, ridge(215, 1000, 18)), draw: (ctx, f) => bowers(ctx, ridge(215, 1000, 18), f.t, 80, 1920, 120, 1.3 * span(f.k, 0.62, 0.82), 760, 1240) }
	]
};

/* ── Then… invasion! ────────────────────────────────────────────── */

const WAR_RIDGE: Pt[] = ridge(111, 0, 22).map(([x, y]) => [x, y + 520 + (x / W) * 300] as Pt);

const invasion: PaperScene = {
	sky: ['#14090b', '#5b1d18'],
	far: '#4a1f20',
	near: '#080405',
	light: { x: 1560, y: 640, r: 820, color: '#ff8a3d', flicker: 0.35, power: 0.95 },
	cam: { from: [-90, 0, 1.0], to: [70, 10, 1.12] },
	back: (ctx, f) => smoke(ctx, 1560, 560, f.t, '#2b1a1a', 520, 7),
	sheets: [
		{ depth: 0.06, cut: (p) => fillTo(p, peaks(101, 720, [{ x: 400, h: 160, w: 300 }, { x: 1300, h: 120, w: 260 }])) },
		{
			depth: 0.22,
			draw: (ctx, f) => {
				flames(ctx, 1320, 660, 520, 260, f.t, 3, 0.35 + 0.65 * ease(f.k));
				sparks(ctx, f.t, 46, 7, 1100, 1840, 640, 520);
			}
		},
		{
			depth: 0.28,
			cut: (p) => {
				town(p, 1300, 668, 560, 120, 5);
				fillTo(p, ridge(102, 690, 12));
			}
		},
		{
			depth: 0.55,
			cut: (p) => fillTo(p, WAR_RIDGE),
			draw: (ctx, f) => {
				procession(ctx, lane(WAR_RIDGE, -260, 1180, -2), 30, f.t, { s: 1.5, speed: 48, who: (i) => ({ cap: 'helm', spear: true, shield: i % 3 !== 0, lean: 0.2, build: 1.1, wind: 1 }), seed: 9 });
				for (let i = 0; i < 3; i++) {
					const x = ((f.t * 34 + i * 480) % 1440) - 260;
					banner(ctx, x, yAt(WAR_RIDGE, x), 200, f.t + i, '#b3261e', 80);
				}
			}
		},
		{ depth: 0.9, cut: (p) => fillTo(p, ridge(104, 1000, 26)), draw: (ctx, f) => reeds(ctx, -200, 2200, 1000, f.t, 70, 105, 80) }
	]
};

/* ── The people fled in all directions ──────────────────────────── */

const FLEE_A = ridge(131, 600, 26, 0.8);
const FLEE_B = ridge(132, 690, 36, 0.8);
const FLEE_C = ridge(133, 800, 30, 0.8);
const FLEE_LOADS: Who[] = [
	{ load: 'jige', build: 1.1 },
	{ skirt: true, load: 'head' },
	{ pack: true },
	{ skirt: true, load: 'child' },
	{ load: 'staff', build: 0.9 },
	{ cap: 'feather', pack: true },
	{ skirt: true, pack: true, build: 0.9 },
	{ build: 1.15, load: 'jige' }
];
const FLEE_WHO = (i: number): Who => ({ cap: 'knot', wind: 1, ...FLEE_LOADS[i % FLEE_LOADS.length] });

const refugees: PaperScene = {
	sky: ['#0b1120', '#26324c'],
	far: '#3a4762',
	near: '#0a0f1c',
	light: { x: 1000, y: 470, r: 640, color: '#ffb25e', flicker: 0.25, power: 0.9 },
	cam: { from: [0, -30, 1.0], to: [0, 20, 1.14] },
	back: (ctx, f) => stars(ctx, f.t, 60, 8, 420),
	sheets: [
		{ depth: 0.05, cut: (p) => fillTo(p, peaks(121, 560, [{ x: 300, h: 120, w: 260 }, { x: 1700, h: 140, w: 280 }])) },
		{ depth: 0.13, draw: (ctx, f) => flames(ctx, 820, 500, 360, 120, f.t, 7, 0.8) },
		{
			depth: 0.16,
			cut: (p) => {
				town(p, 760, 505, 480, 90, 9);
				fillTo(p, ridge(122, 510, 8));
			}
		},
		{
			depth: 0.32,
			color: '#9aa6bb',
			ink: '#1c2538',
			rim: 0.5,
			cut: (p) => fillTo(p, FLEE_A),
			draw: (ctx, f) => procession(ctx, lane(FLEE_A, 960, -220), 14, f.t, { s: 0.9, s1: 1.1, speed: 22, who: FLEE_WHO, seed: 31 })
		},
		{
			depth: 0.5,
			color: '#24304a',
			cut: (p) => {
				fillTo(p, FLEE_B);
				pine(p, 300, 720, 200, 134, 0.2);
				pine(p, 1700, 720, 220, 135, -0.2);
			},
			draw: (ctx, f) => procession(ctx, lane(FLEE_B, 1040, 2220), 12, f.t, { s: 1.2, s1: 1.4, speed: 26, who: FLEE_WHO, seed: 32 })
		},
		{
			depth: 0.68,
			color: '#c4ccd9',
			ink: '#121a2b',
			rim: 0.4,
			cut: (p) => fillTo(p, FLEE_C),
			draw: (ctx, f) => procession(ctx, lane(FLEE_C, 1000, -220), 10, f.t, { s: 1.5, s1: 2, speed: 30, who: FLEE_WHO, seed: 33 })
		},
		{
			depth: 0.9,
			color: '#0e1424',
			cut: (p) => {
				fillTo(p, peaks(136, 1010, [{ x: 60, h: 190, w: 300 }, { x: 1960, h: 170, w: 280 }, { x: 1000, h: 40, w: 500 }], 16));
				pine(p, 120, 880, 460, 137, 0.15);
				pine(p, 1900, 900, 420, 138, -0.2);
			}
		}
	],
	front: (ctx, f) => snow(ctx, f.t, 130, 4, 3)
};

/* ── Five tribes in the northern mountains ──────────────────────── */

const TRIBE_FAR = peaks(141, 900, [{ x: 260, h: 380, w: 170 }, { x: 1740, h: 400, w: 170 }], 10);
const TRIBE_MID = peaks(142, 960, [{ x: 640, h: 360, w: 160 }, { x: 1360, h: 380, w: 160 }], 10);
const TRIBE_NEAR = peaks(143, 1100, [{ x: 1000, h: 470, w: 190 }], 10);
/** The tribes' cloths: east, south, west, north, and the yellow centre on the near peak. */
const TRIBE_CLOTH = ['#2f6fb5', '#c8302c', '#e8e2d0', '#6a6f8e', '#d9b13a'];
/** When the beacon on the near peak takes, once the fifth chief has called. */
const BEACON = [0.46, 0.62] as const;

/** A chief on his peak between two spearmen, his tribe's banner behind; he calls with both arms in turn. */
function chief(ctx: Ctx, line: Pt[], x: number, s: number, f: { t: number; k: number }, i: number): void {
	const y = yAt(line, x) + 3;
	const trim = TRIBE_CLOTH[i];
	banner(ctx, x + 30 * s, y, 132 * s, f.t + i, trim, 56 * s);
	for (const side of [-1, 1] as const) {
		const gx = x + side * 30 * s;
		person(ctx, gx, yAt(line, gx) + 3, s * 0.82, { cap: 'feather', spear: true, dir: side === -1 ? 1 : -1, wind: 1, trim });
	}
	person(ctx, x, y, s, { cap: 'feather', robe: true, build: 1.15, lift: span(f.k, 0.04 + i * 0.08, 0.16 + i * 0.08), wind: 1.5, trim });
}

function mist(seed: number, y: number): (p: Path2D) => void {
	return (p) => {
		for (let i = 0; i < 4; i++) cloud(p, -300 + i * 650, y + (i % 2) * 30, 700, 70, seed + i);
	};
}

const tribes: PaperScene = {
	sky: ['#1c1a2a', '#c45a3c'],
	far: '#6a3b44',
	near: '#0d0a10',
	light: { x: 1000, y: 560, r: 820, color: '#ff9a6a', power: 0.9 },
	cam: { from: [0, 36, 0.98], to: [0, -28, 1.2] },
	back: (ctx, f) => {
		ctx.fillStyle = '#1a1016';
		birds(ctx, f.t, 9, 3, 160, 40, 1.2);
	},
	sheets: [
		{ depth: 0.05, cut: (p) => fillTo(p, peaks(144, 700, [{ x: 600, h: 180, w: 220 }, { x: 1400, h: 200, w: 240 }], 12)) },
		{
			depth: 0.14,
			cut: (p) => fillTo(p, peaks(148, 760, [{ x: 1000, h: 300, w: 170 }], 16)),
			draw: (ctx, f) => {
				const line = peaks(148, 760, [{ x: 1000, h: 300, w: 170 }], 16);
				rising(ctx, 1000, yAt(line, 1000) + 6, 210, 160, span(f.k, 0.18, 0.7), 2);
			}
		},
		{
			depth: 0.24,
			cut: (p) => fillTo(p, TRIBE_FAR),
			draw: (ctx, f) => {
				chief(ctx, TRIBE_FAR, 260, 1.1, f, 0);
				chief(ctx, TRIBE_FAR, 1740, 1.1, f, 1);
			}
		},
		{ depth: 0.36, color: '#e6b39c', rim: 0.3, move: (f) => [Math.sin(f.t * 0.1) * 60, 0], cut: mist(145, 760) },
		{
			depth: 0.5,
			cut: (p) => fillTo(p, TRIBE_MID),
			draw: (ctx, f) => {
				chief(ctx, TRIBE_MID, 640, 1.5, f, 2);
				chief(ctx, TRIBE_MID, 1360, 1.5, f, 3);
			}
		},
		{ depth: 0.62, color: '#d49a86', rim: 0.3, move: (f) => [Math.sin(f.t * 0.12 + 2) * -70, 0], cut: mist(146, 860) },
		{
			depth: 0.76,
			cut: (p) => fillTo(p, TRIBE_NEAR),
			draw: (ctx, f) => {
				const fire = span(f.k, ...BEACON);
				const y = yAt(TRIBE_NEAR, 1000) + 3;
				if (fire > 0.01) {
					flames(ctx, 880, y, 240, 260, f.t, 148, fire);
					sparks(ctx, f.t, Math.round(40 * fire), 149, 900, 1100, y - 60, 480);
				}
				chief(ctx, TRIBE_NEAR, 1000, 2.2, f, 4);
			}
		},
		{ depth: 0.93, cut: (p) => fillTo(p, ridge(147, 1030, 28)) }
	],
	front: (ctx, f) => snow(ctx, f.t, 70, 4, 2)
};

/* ── Six elders in the southeastern plain ───────────────────────── */

const ELDER_MOUND = peaks(151, 900, [{ x: 1000, h: 200, w: 440 }], 6);
const ELDERS = [600, 730, 860, 1140, 1270, 1400];
const PLAIN = ridge(153, 790, 40, 0.7);
const CROWD = ridge(160, 960, 10, 0.5);
const VILLAGERS = [140, 290, 430, 1570, 1710, 1860];
const VILLAGE_CLOTH = ['#e8e2d0', '#8aa0b8', '#c9a46a'];

const elders: PaperScene = {
	sky: ['#0b1626', '#1f3550'],
	far: '#3a5068',
	near: '#081018',
	light: { x: 1000, y: 470, r: 760, color: '#f4d27a', rise: 120, power: 0.9 },
	cam: { from: [40, 30, 1.0], to: [-30, -20, 1.14] },
	back: (ctx, f) => {
		stars(ctx, f.t, 50, 15, 380);
		moon(ctx, 1460, 300 - 70 * ease(f.k), 150, '#7eb6f5');
	},
	sheets: [
		{ depth: 0.06, cut: (p) => fillTo(p, ridge(152, 680, 36, 0.8)) },
		{ depth: 0.16, color: '#4a6278', cut: (p) => fillTo(p, ridge(161, 740, 24, 0.6)) },
		{
			depth: 0.28,
			cut: (p) => {
				fillTo(p, PLAIN);
				for (const [i, x] of [180, 420, 1560, 1800].entries()) {
					for (let j = 0; j < 3; j++) hall(p, x + j * 46 - 46, yAt(PLAIN, x) + 6, 52 - j * 6, 38 + ((i + j) % 2) * 8);
				}
				pine(p, 300, 800, 260, 154, 0.2);
				birch(p, 640, 795, 200, 155);
				pine(p, 1700, 800, 280, 156, -0.2);
				birch(p, 1360, 795, 190, 157);
			},
			draw: (ctx, f) => rising(ctx, 1000, yAt(PLAIN, 1000) + 4, 320, 210, span(f.k, 0.2, 0.72), 2)
		},
		{
			depth: 0.55,
			cut: (p) => fillTo(p, ELDER_MOUND),
			draw: (ctx, f) => {
				const s = 1.8;
				const egg = span(f.k, 0.42, 0.6);
				const ey = yAt(ELDER_MOUND, 1000) - 16;
				if (egg > 0.01) {
					ctx.save();
					ctx.strokeStyle = `rgba(255,240,190,${0.35 * egg})`;
					ctx.lineWidth = 3;
					ctx.beginPath();
					for (let r = 0; r < 12; r++) {
						const a = (r / 12) * Math.PI * 2 + f.t * 0.15;
						ctx.moveTo(1000 + Math.cos(a) * 30, ey + Math.sin(a) * 30);
						ctx.lineTo(1000 + Math.cos(a) * (60 + 140 * egg), ey + Math.sin(a) * (60 + 140 * egg));
					}
					ctx.stroke();
					ctx.fillStyle = `rgba(255,244,200,${egg})`;
					ctx.shadowColor = '#fff4c8';
					ctx.shadowBlur = 50 * egg;
					ctx.beginPath();
					ctx.ellipse(1000, ey, 12 + 4 * egg, 16 + 5 * egg, 0, 0, Math.PI * 2);
					ctx.fill();
					ctx.restore();
				}
				ELDERS.forEach((x, i) => {
					const dir = x < 1000 ? 1 : -1;
					const y = yAt(ELDER_MOUND, x) + 3;
					person(ctx, x, y, s, { cap: 'feather', robe: true, build: 1.1, torch: true, dir, wind: 1, trim: '#f4efe0' });
					const lit = span(f.k, 0.04 + i * 0.06, 0.12 + i * 0.06);
					if (lit > 0.01) flames(ctx, x + dir * 22 * s - 8 * s, y - 70 * s, 16 * s, 34 * s, f.t, 160 + i, lit);
				});
			}
		},
		{
			depth: 0.76,
			cut: (p) => fillTo(p, CROWD),
			draw: (ctx, f) => {
				const bow = span(f.k, 0.5, 0.68) * 0.75;
				VILLAGERS.forEach((x, i) => {
					const dir = x < 1000 ? 1 : -1;
					const who: Who = i % 2 ? { skirt: true } : { load: i === 2 ? 'staff' : undefined };
					person(ctx, x, yAt(CROWD, x) + 3, 2.3, { ...who, dir, bow, wind: 0.6, trim: VILLAGE_CLOTH[i % VILLAGE_CLOTH.length] });
				});
			}
		},
		{ depth: 0.9, cut: (p) => fillTo(p, ridge(158, 985, 20)), draw: (ctx, f) => reeds(ctx, -200, 2200, 985, f.t, 110, 159, 110) }
	]
};

/* ── Ten attendants down the southwestern coast ─────────────────── */

const SHORE = ridge(171, 790, 14, 0.5);
const HALL_AT = 1830;
const ATTENDANTS: Who[] = [
	{ cap: 'feather', robe: true, build: 1.15, trim: '#d9b13a' },
	{ cap: 'feather', pack: true, trim: '#d9b13a' },
	{ cap: 'knot', load: 'jige', build: 1.15, trim: '#c9a46a' },
	{ skirt: true, load: 'head', trim: '#e8e2d0' },
	{ cap: 'helm', spear: true, trim: '#d9b13a' },
	{ cap: 'feather', load: 'staff', robe: true, trim: '#e8e2d0' },
	{ skirt: true, load: 'child', trim: '#c9a46a' },
	{ cap: 'knot', pack: true, trim: '#8aa0b8' },
	{ cap: 'helm', spear: true, shield: true, trim: '#d9b13a' },
	{ cap: 'feather', pack: true, trim: '#d9b13a' }
];

const attendants: PaperScene = {
	sky: ['#f1c88c', '#9db0c4'],
	far: '#a7b6c6',
	near: '#26303e',
	light: { x: 1450, y: 380, r: 820, color: '#ffe0a0', power: 0.85 },
	cam: { from: [-80, 0, 1.0], to: [60, -10, 1.12] },
	back: (ctx, f) => {
		sun(ctx, 1450, 380, 90, f.t, '#ffe7b0', 'rgba(255,230,170,0.3)');
		ctx.fillStyle = '#4a5160';
		birds(ctx, f.t, 6, 12, 220, 30, 0.9);
	},
	sheets: [
		{ depth: 0.05, cut: (p) => fillTo(p, peaks(172, 640, [{ x: 300, h: 70, w: 120 }, { x: 900, h: 50, w: 90 }, { x: 1700, h: 90, w: 140 }], 4)) },
		{ depth: 0.16, draw: (ctx, f) => swell(ctx, 650, f.t, '#8aa1b7', 7, 120, 20) },
		{
			depth: 0.26,
			draw: (ctx, f) => {
				const come = ease(Math.min(1, f.k / 0.6));
				boat(ctx, 220 + 300 * come, 690, 0.9, f.t, '#e9cf8a');
				boat(ctx, 760 + 260 * come, 700, 0.7, f.t + 2, '#e8dcc2');
				boat(ctx, -120 + 340 * come, 712, 0.6, f.t + 4, '#e9cf8a');
				swell(ctx, 708, f.t, '#6f879f', 9, 100, -26);
			}
		},
		{
			depth: 0.45,
			cut: (p) => {
				fillTo(p, peaks(173, 900, [{ x: 1880, h: 320, w: 260 }], 8));
				pine(p, 1800, 640, 160, 174, -0.2);
			}
		},
		{
			depth: 0.6,
			color: '#5d6676',
			cut: (p) => fillTo(p, SHORE),
			draw: (ctx, f) => {
				const rise = span(f.k, 0.3, 0.62);
				if (rise > 0.01) {
					const y = yAt(SHORE, HALL_AT) + 4;
					const p = new Path2D();
					hall(p, HALL_AT, y, 260, 170, 2);
					ctx.save();
					ctx.translate(0, y);
					ctx.scale(1, rise);
					ctx.translate(0, -y);
					ctx.fill(p);
					ctx.restore();
					if (rise > 0.6) for (const bx of [HALL_AT - 150, HALL_AT + 130]) banner(ctx, bx, yAt(SHORE, bx) + 3, 150 * rise, f.t + bx, '#d9b13a', 50);
				}
				for (let i = 0; i < 8; i++) {
					const px = 980 + i * 54;
					ctx.fillRect(px, yAt(SHORE, px) - 6, 7, 46);
				}
				rising(ctx, 1280, yAt(SHORE, 1280) + 4, 150, 90, span(f.k, 0.4, 0.75), 1);
				procession(ctx, lane(SHORE, -220, HALL_AT - 150), 10, f.t, {
					s: 1.9,
					speed: 34,
					who: (i) => ({ wind: 1 + (i % 2), ...ATTENDANTS[i % ATTENDANTS.length] }),
					seed: 41
				});
			}
		},
		{
			depth: 0.9,
			cut: (p) => {
				fillTo(p, ridge(175, 1010, 22));
				for (let i = 0; i < 5; i++) poly(p, [[i * 120 - 60, 1020], [i * 120 + 10, 960 - (i % 2) * 30], [i * 120 + 70, 1020]]);
			},
			draw: (ctx, f) => reeds(ctx, 1300, 2200, 1010, f.t, 40, 176, 90)
		}
	]
};

/* ── A new generation arises to meet the age ────────────────────── */

const GEN_RIDGE = ridge(181, 760, 18, 0.5);
const SEVEN: { who: Who; hex: string }[] = [
	{ who: { cap: 'feather' }, hex: '#2A5FB8' },
	{ who: { cap: 'feather' }, hex: '#D8258C' },
	{ who: { cap: 'feather' }, hex: '#C41E3A' },
	{ who: { cap: 'feather' }, hex: '#3b4a7a' },
	{ who: { cap: 'helm', spear: true }, hex: '#d0362f' },
	{ who: { cap: 'crown' }, hex: '#e08a2e' },
	{ who: { cap: 'helm' }, hex: '#d9b13a' }
];

const generation: PaperScene = {
	sky: ['#060912', '#1b2238'],
	far: '#2c3550',
	near: '#05070d',
	light: { x: 1000, y: 560, r: 900, color: '#ffe6a0', rise: 180, power: 0.95 },
	cam: { from: [0, 40, 1.04], to: [0, -20, 1.16] },
	back: (ctx, f) => {
		stars(ctx, f.t, 90, 21, 520);
		sun(ctx, 1000, 560 - 180 * ease(f.k), 60, f.t, '#fff1c4', 'rgba(255,236,180,0.35)', 8);
	},
	sheets: [
		{ depth: 0.06, cut: (p) => fillTo(p, peaks(182, 700, [{ x: 400, h: 150, w: 300 }, { x: 1600, h: 170, w: 300 }])) },
		{ depth: 0.3, cut: (p) => fillTo(p, ridge(183, 730, 30, 0.6)) },
		{
			depth: 0.6,
			cut: (p) => fillTo(p, GEN_RIDGE),
			draw: (ctx, f) => {
				const above = new Path2D();
				fillUp(above, GEN_RIDGE);
				ctx.save();
				ctx.clip(above);
				const s = 2.7;
				SEVEN.forEach(({ who, hex }, i) => {
					const x = 580 + i * 140;
					const up = span(f.k, 0.04 + i * 0.09, 0.3 + i * 0.09);
					const y = yAt(GEN_RIDGE, x) + 3 + (1 - up) * 70 * s;
					ctx.fillStyle = f.color;
					person(ctx, x, y, s, { ...who, wind: 2, dir: i < 3 ? 1 : -1 });
					ctx.save();
					ctx.shadowColor = hex;
					ctx.shadowBlur = 6;
					ctx.fillStyle = hex;
					ctx.globalAlpha = 0.9 * up;
					ctx.beginPath();
					poly(ctx, [
						[x - 6.2 * s, y - 31.5 * s],
						[x + 6.2 * s, y - 31.5 * s],
						[x + 6.6 * s, y - 27.5 * s],
						[x - 6.6 * s, y - 27.5 * s]
					]);
					ctx.fill();
					ctx.restore();
				});
				ctx.restore();
			}
		},
		{ depth: 0.9, cut: (p) => fillTo(p, ridge(184, 1000, 26)) }
	]
};

export const PAPER = { tigers, heaven, peak, love, born, wanggum, invasion, refugees, tribes, elders, attendants, generation } satisfies Record<string, PaperScene>;

export type PaperId = keyof typeof PAPER;
