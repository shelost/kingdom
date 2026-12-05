/**
 * Painted surfaces for the home desk: zelkova (느티나무) boards with their flame grain, hanji on
 * the wall, and the encyclopedia's tooled leather. Each is drawn once on a canvas and shared.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

const made = new Map<string, CanvasTexture>();

/** A seeded random, so the grain is the same on every visit. */
function seeded(seed: number): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function painted(name: string, w: number, h: number, paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): CanvasTexture {
	const hit = made.get(name);
	if (hit) return hit;
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	paint(c.getContext('2d')!, w, h);
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	t.anisotropy = 8;
	t.wrapS = t.wrapT = RepeatWrapping;
	made.set(name, t);
	return t;
}

/**
 * Oiled zelkova, the wood of the scholar's desk: warm amber-brown, the grain running the board's
 * length in long flames, with darker latewood lines and a soft sheen band.
 */
export function zelkova(): CanvasTexture {
	return painted('zelkova', 2048, 512, (ctx, w, h) => {
		const next = seeded(11);
		const base = ctx.createLinearGradient(0, 0, 0, h);
		base.addColorStop(0, '#8a5733');
		base.addColorStop(0.5, '#9a6339');
		base.addColorStop(1, '#84522f');
		ctx.fillStyle = base;
		ctx.fillRect(0, 0, w, h);
		/* Flame figure: nested arches drifting along the board. */
		for (let f = 0; f < 9; f++) {
			const cx = next() * w;
			const cy = h * (0.2 + next() * 0.6);
			const len = 260 + next() * 520;
			for (let r = 1; r < 16; r++) {
				ctx.strokeStyle = `rgba(70, 36, 16, ${0.05 + next() * 0.07})`;
				ctx.lineWidth = 1 + next() * 2.2;
				ctx.beginPath();
				ctx.ellipse(cx, cy, len * (r / 16), 6 + r * 7, 0, Math.PI * 0.05, Math.PI * 0.95, true);
				ctx.stroke();
			}
		}
		/* Straight grain lines over the whole board. */
		for (let i = 0; i < 140; i++) {
			const y = next() * h;
			const amp = 1 + next() * 6;
			const period = 300 + next() * 1100;
			const phase = next() * Math.PI * 2;
			ctx.strokeStyle = next() < 0.75 ? `rgba(60, 30, 12, ${0.04 + next() * 0.12})` : `rgba(210, 150, 95, ${0.04 + next() * 0.08})`;
			ctx.lineWidth = 0.6 + next() * 2;
			ctx.beginPath();
			for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y + Math.sin((x / period) * Math.PI * 2 + phase) * amp);
			ctx.stroke();
		}
		/* Pores. */
		for (let i = 0; i < 2600; i++) {
			ctx.fillStyle = `rgba(45, 22, 8, ${0.08 + next() * 0.12})`;
			ctx.fillRect(next() * w, next() * h, 2 + next() * 6, 1);
		}
	});
}

/** Hanji on the wall: warm off-white paper with long mulberry fibres and a faint mottle. */
export function hanji(): CanvasTexture {
	return painted('hanji', 1024, 1024, (ctx, w, h) => {
		const next = seeded(23);
		ctx.fillStyle = '#efe6d3';
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 260; i++) {
			const g = ctx.createRadialGradient(next() * w, next() * h, 0, next() * w, next() * h, 40 + next() * 120);
			g.addColorStop(0, `rgba(${200 + next() * 40}, ${185 + next() * 30}, ${150 + next() * 30}, 0.06)`);
			g.addColorStop(1, 'rgba(0,0,0,0)');
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, w, h);
		}
		for (let i = 0; i < 900; i++) {
			const x = next() * w;
			const y = next() * h;
			const a = next() * Math.PI * 2;
			const len = 10 + next() * 60;
			ctx.strokeStyle = `rgba(${150 + next() * 60}, ${130 + next() * 50}, ${95 + next() * 40}, ${0.08 + next() * 0.14})`;
			ctx.lineWidth = 0.5 + next() * 0.9;
			ctx.beginPath();
			ctx.moveTo(x, y);
			ctx.quadraticCurveTo(x + Math.cos(a + 0.6) * len * 0.5, y + Math.sin(a + 0.6) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len);
			ctx.stroke();
		}
	});
}

/**
 * The encyclopedia's front board: deep indigo leather, a gilt rule round the edge, a roundel, and
 * its name in gold.
 */
export function encyclopediaCover(ko: boolean): CanvasTexture {
	return painted(`encyclopedia:${ko ? 'ko' : 'en'}`, 768, 1024, (ctx, w, h) => {
		const next = seeded(5);
		ctx.fillStyle = '#1d2a44';
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 5000; i++) {
			ctx.fillStyle = `rgba(${next() < 0.5 ? '255,255,255' : '0,0,0'}, ${0.02 + next() * 0.04})`;
			ctx.fillRect(next() * w, next() * h, 2, 2);
		}
		const gold = '#d9b25f';
		ctx.strokeStyle = gold;
		ctx.lineWidth = 6;
		ctx.strokeRect(36, 36, w - 72, h - 72);
		ctx.lineWidth = 2;
		ctx.strokeRect(54, 54, w - 108, h - 108);
		ctx.beginPath();
		ctx.arc(w / 2, h * 0.58, 120, 0, Math.PI * 2);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(w / 2, h * 0.58, 104, 0, Math.PI * 2);
		ctx.stroke();
		ctx.fillStyle = gold;
		ctx.textAlign = 'center';
		ctx.font = '700 120px "Noto Serif KR", Platypi, Georgia, serif';
		ctx.fillText('百科', w / 2, h * 0.62);
		ctx.font = ko ? '700 64px "Noto Serif KR", serif' : '600 58px Platypi, Georgia, serif';
		ctx.fillText(ko ? '삼한 백과' : 'Encyclopedia', w / 2, h * 0.24);
		ctx.font = ko ? '500 34px "Noto Serif KR", serif' : '500 32px Platypi, Georgia, serif';
		ctx.fillText(ko ? '이름 · 땅 · 칼 · 인연' : 'of Samhan', w / 2, h * 0.31);
	});
}

/** The encyclopedia's spine, lying flat: gilt bands across it and its name along it. */
export function encyclopediaSpine(ko: boolean): CanvasTexture {
	return painted(`encyclopedia:spine:${ko ? 'ko' : 'en'}`, 1024, 256, (ctx, w, h) => {
		ctx.fillStyle = '#172238';
		ctx.fillRect(0, 0, w, h);
		ctx.fillStyle = '#d9b25f';
		for (const x of [60, 84, w - 90, w - 66]) ctx.fillRect(x, 0, 8, h);
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.font = ko ? '700 96px "Noto Serif KR", serif' : '600 84px Platypi, Georgia, serif';
		ctx.fillText(ko ? '百科 · 삼한' : '百科 · SAMHAN', w / 2, h / 2 + 4);
	});
}

/** Page edges: cream with the fine lines of a thousand leaves. */
export function pageEdges(): CanvasTexture {
	return painted('pages', 512, 128, (ctx, w, h) => {
		const next = seeded(3);
		ctx.fillStyle = '#efe5cf';
		ctx.fillRect(0, 0, w, h);
		for (let y = 0; y < h; y += 2) {
			ctx.fillStyle = `rgba(120, 95, 60, ${0.05 + next() * 0.1})`;
			ctx.fillRect(0, y, w, 1);
		}
	});
}
