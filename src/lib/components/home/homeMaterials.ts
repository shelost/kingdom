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

/** The encyclopedia's front board: plain indigo leather, one gilt rule, and its name, small. */
export function encyclopediaCover(ko: boolean): CanvasTexture {
	return painted(`encyclopedia:${ko ? 'ko' : 'en'}`, 768, 1024, (ctx, w, h) => {
		const next = seeded(5);
		ctx.fillStyle = '#1f2c47';
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 5000; i++) {
			ctx.fillStyle = `rgba(${next() < 0.5 ? '255,255,255' : '0,0,0'}, ${0.015 + next() * 0.03})`;
			ctx.fillRect(next() * w, next() * h, 2, 2);
		}
		const gold = '#dcb766';
		ctx.strokeStyle = gold;
		ctx.lineWidth = 3;
		ctx.strokeRect(44, 44, w - 88, h - 88);
		ctx.fillStyle = gold;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'alphabetic';
		ctx.font = '600 104px Platypi, Newsreader, Georgia, serif';
		ctx.fillText('Wiki', w / 2, h * 0.36);
		ctx.fillRect(w / 2 - 40, h * 0.4, 80, 2);
		ctx.font = ko ? '500 36px "Noto Serif KR", serif' : '500 32px Platypi, Georgia, serif';
		ctx.fillText(ko ? '삼한 백과' : 'of Samhan', w / 2, h * 0.46);
	});
}

/** The encyclopedia's spine, standing: gilt bands across it and its name running down. */
export function encyclopediaSpine(ko: boolean): CanvasTexture {
	return painted(`encyclopedia:spine:${ko ? 'ko' : 'en'}`, 256, 1024, (ctx, w, h) => {
		ctx.fillStyle = '#172238';
		ctx.fillRect(0, 0, w, h);
		ctx.fillStyle = '#e0bb68';
		for (const y of [60, 84, h - 90, h - 66]) ctx.fillRect(0, y, w, 8);
		ctx.save();
		ctx.translate(w / 2, h / 2);
		ctx.rotate(Math.PI / 2);
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.font = ko ? '700 92px "Noto Serif KR", serif' : '700 92px Platypi, Georgia, serif';
		ctx.fillText(ko ? '삼한 백과' : 'WIKI', 0, 4);
		ctx.restore();
	});
}

/**
 * Black lacquer inlaid with mother-of-pearl (나전칠기) for the drawer fronts: a scroll of
 * arabesque vines, each leaf a shell chip that changes colour with the light, and a border of
 * cut shell between gilt rules.
 */
export function najeon(): CanvasTexture {
	return painted('najeon', 1024, 256, (ctx, w, h) => {
		const next = seeded(41);
		const lac = ctx.createLinearGradient(0, 0, 0, h);
		lac.addColorStop(0, '#17110e');
		lac.addColorStop(1, '#0b0807');
		ctx.fillStyle = lac;
		ctx.fillRect(0, 0, w, h);
		const shell = () => {
			const hue = [170, 200, 290, 330, 60][Math.floor(next() * 5)];
			return `hsla(${hue}, ${30 + next() * 40}%, ${70 + next() * 22}%, ${0.75 + next() * 0.25})`;
		};
		/* The border: rows of small cut chips. */
		for (const y of [14, h - 22]) {
			for (let x = 12; x < w - 12; x += 11) {
				ctx.fillStyle = shell();
				ctx.beginPath();
				ctx.moveTo(x, y + 4);
				ctx.lineTo(x + 4, y);
				ctx.lineTo(x + 8, y + 4);
				ctx.lineTo(x + 4, y + 8);
				ctx.fill();
			}
		}
		ctx.fillStyle = '#b48a3c';
		ctx.fillRect(10, 32, w - 20, 2);
		ctx.fillRect(10, h - 34, w - 20, 2);
		/* The vine: a wave along the board, curling into spirals, with leaves and flowers of shell. */
		const mid = h / 2;
		ctx.strokeStyle = 'rgba(220, 230, 225, 0.85)';
		ctx.lineWidth = 3;
		ctx.beginPath();
		for (let x = 30; x <= w - 30; x += 4) ctx.lineTo(x, mid + Math.sin(x / 70) * 34);
		ctx.stroke();
		for (let x = 70; x < w - 60; x += 110) {
			const y = mid + Math.sin(x / 70) * 34;
			const dir = Math.cos(x / 70) > 0 ? -1 : 1;
			/* A curl off the vine. */
			ctx.beginPath();
			for (let t = 0; t < 9; t += 0.2) {
				const r = 30 - t * 3;
				ctx.lineTo(x + 20 + Math.cos(t * dir) * r, y + dir * 26 + Math.sin(t * dir) * r);
			}
			ctx.stroke();
			/* Leaves. */
			for (let k = 0; k < 3; k++) {
				const a = next() * Math.PI * 2;
				const lx = x + Math.cos(a) * 22;
				const ly = y + Math.sin(a) * 18;
				ctx.fillStyle = shell();
				ctx.beginPath();
				ctx.ellipse(lx, ly, 11, 5, a, 0, Math.PI * 2);
				ctx.fill();
			}
			/* A flower of five petals at every other turn. */
			if ((x / 110) % 2 < 1) {
				for (let k = 0; k < 5; k++) {
					const a = (k / 5) * Math.PI * 2;
					ctx.fillStyle = shell();
					ctx.beginPath();
					ctx.ellipse(x + 46 + Math.cos(a) * 10, y - dir * 30 + Math.sin(a) * 10, 9, 6, a, 0, Math.PI * 2);
					ctx.fill();
				}
				ctx.fillStyle = '#d9b25f';
				ctx.beginPath();
				ctx.arc(x + 46, y - dir * 30, 4, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		/* Fine crackle in the shell catches the light. */
		for (let i = 0; i < 900; i++) {
			ctx.fillStyle = `rgba(255,255,255,${0.02 + next() * 0.05})`;
			ctx.fillRect(next() * w, next() * h, 1, 1);
		}
	});
}

/**
 * An openwork apron in the 亞-character lattice (亞字살), the commonest pattern of Korean
 * window and furniture fretwork: white where the wood stays, black where it is cut away. Used
 * as an alpha map, it repeats along the panel.
 */
export function yaLattice(): CanvasTexture {
	return painted('ya-lattice', 256, 256, (ctx, w, h) => {
		ctx.fillStyle = '#000';
		ctx.fillRect(0, 0, w, h);
		ctx.fillStyle = '#fff';
		const bar = 18;
		/* The frame of the cell. */
		ctx.fillRect(0, 0, w, bar / 2);
		ctx.fillRect(0, h - bar / 2, w, bar / 2);
		ctx.fillRect(0, 0, bar / 2, h);
		ctx.fillRect(w - bar / 2, 0, bar / 2, h);
		/* 亞: two long bars across, two down, and the stepped arms that close its corners. */
		const a = w * 0.3;
		const b = w * 0.7;
		ctx.fillRect(0, a - bar / 2, w, bar);
		ctx.fillRect(0, b - bar / 2, w, bar);
		ctx.fillRect(a - bar / 2, 0, bar, h);
		ctx.fillRect(b - bar / 2, 0, bar, h);
		ctx.fillStyle = '#000';
		ctx.fillRect(a + bar / 2, a + bar / 2, b - a - bar, b - a - bar);
		ctx.fillStyle = '#fff';
		ctx.fillRect(w / 2 - bar / 2, a, bar, b - a);
	});
}

const ROMAN: Record<string, string> = { I: '1', II: '2', III: '3', IV: '4', V: '5', VI: '6' };

/** "Part III" as the language shows it: "PART III", or "제3부". */
function partName(label: string, ko: boolean): string {
	const roman = label.replace(/^Part\s*/i, '');
	return ko ? `제${ROMAN[roman] ?? roman}부` : `PART ${roman}`;
}

/** A shelf's label: its part in gilt on black lacquer, the title beside it. Not shared: it is painted again once the fonts are in. */
export function partLabel(part: string, title: string, ko: boolean): CanvasTexture {
	const c = document.createElement('canvas');
	c.width = 512;
	c.height = 96;
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	t.anisotropy = 8;
	((ctx: CanvasRenderingContext2D, w: number, h: number) => {
		ctx.fillStyle = '#16100c';
		ctx.fillRect(0, 0, w, h);
		ctx.strokeStyle = '#b48a3c';
		ctx.lineWidth = 3;
		ctx.strokeRect(6, 6, w - 12, h - 12);
		ctx.fillStyle = '#e8c779';
		ctx.textBaseline = 'middle';
		ctx.textAlign = 'center';
		ctx.font = '700 46px Platypi, Newsreader, Georgia, serif';
		ctx.fillText(partName(part, ko), w * 0.26, h / 2 + 2);
		ctx.fillStyle = 'rgba(232,199,121,0.5)';
		ctx.fillRect(w * 0.5, h * 0.25, 2, h * 0.5);
		ctx.fillStyle = '#e8c779';
		ctx.font = ko ? '600 34px "Noto Serif KR", serif' : '500 32px Platypi, Georgia, serif';
		const name = title.length > 18 ? `${title.slice(0, 17)}…` : title;
		ctx.fillText(name, w * 0.75, h / 2 + 2);
	})(c.getContext('2d')!, c.width, c.height);
	return t;
}

/**
 * Bojagi (보자기): a wrapping cloth pieced from scraps of ramie in the five directional colours
 * (오방색), each patch outlined by its seam.
 */
export function bojagi(): CanvasTexture {
	return painted('bojagi', 512, 512, (ctx, w, h) => {
		const next = seeded(19);
		const colours = ['#1f5aa6', '#c8312b', '#e6c13c', '#f3eee2', '#25221f', '#2f8a6a', '#d77aa0'];
		const cut = (x: number, y: number, cw: number, ch: number, depth: number) => {
			if (depth > 3 || (depth > 1 && next() < 0.3)) {
				ctx.fillStyle = colours[Math.floor(next() * colours.length)];
				ctx.globalAlpha = 0.92;
				ctx.fillRect(x, y, cw, ch);
				ctx.globalAlpha = 1;
				ctx.strokeStyle = 'rgba(255,255,255,0.55)';
				ctx.lineWidth = 2;
				ctx.strokeRect(x + 1, y + 1, cw - 2, ch - 2);
				return;
			}
			if (cw > ch) {
				const k = 0.3 + next() * 0.4;
				cut(x, y, cw * k, ch, depth + 1);
				cut(x + cw * k, y, cw * (1 - k), ch, depth + 1);
			} else {
				const k = 0.3 + next() * 0.4;
				cut(x, y, cw, ch * k, depth + 1);
				cut(x, y + ch * k, cw, ch * (1 - k), depth + 1);
			}
		};
		cut(0, 0, w, h, 0);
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
