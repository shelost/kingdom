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
 * The encyclopedia's front board: deep indigo leather, a gilt rule round the edge, and its name,
 * Wiki, large in gold, with 百科 over it and the Samhan line under.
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
		const gold = '#e0bb68';
		ctx.strokeStyle = gold;
		ctx.lineWidth = 7;
		ctx.strokeRect(34, 34, w - 68, h - 68);
		ctx.lineWidth = 2;
		ctx.strokeRect(54, 54, w - 108, h - 108);
		/* Cloud corners. */
		for (const [cx, cy, sx, sy] of [
			[54, 54, 1, 1],
			[w - 54, 54, -1, 1],
			[54, h - 54, 1, -1],
			[w - 54, h - 54, -1, -1]
		]) {
			ctx.beginPath();
			ctx.arc(cx + sx * 38, cy + sy * 38, 26, 0, Math.PI * 2);
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(cx + sx * 38, cy + sy * 38, 12, 0, Math.PI * 2);
			ctx.stroke();
		}
		ctx.fillStyle = gold;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'alphabetic';
		ctx.font = '700 92px "Noto Serif KR", Platypi, Georgia, serif';
		ctx.fillText('百科', w / 2, h * 0.27);
		ctx.fillRect(w * 0.3, h * 0.33, w * 0.4, 3);
		ctx.font = '700 230px Platypi, Newsreader, Georgia, serif';
		ctx.fillText('Wiki', w / 2, h * 0.6);
		ctx.fillRect(w * 0.3, h * 0.67, w * 0.4, 3);
		ctx.font = ko ? '700 58px "Noto Serif KR", serif' : '600 50px Platypi, Georgia, serif';
		ctx.fillText(ko ? '삼한 백과' : 'of Samhan', w / 2, h * 0.76);
		ctx.font = ko ? '500 32px "Noto Serif KR", serif' : '500 30px Platypi, Georgia, serif';
		ctx.fillText(ko ? '이름 · 땅 · 칼 · 인연' : 'names · places · swords · bonds', w / 2, h * 0.82);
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
		ctx.fillText(ko ? 'Wiki · 百科' : 'WIKI · 百科', 0, 4);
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

export type CalendarPage = {
	label: string;
	title: string;
	hanja?: string;
	from: number;
	to: number;
	/** Years with episodes, and how many each. */
	counts: Map<number, number>;
};

/**
 * The wall calendar (달력) turned to the part being read, after the big Korean wall calendars:
 * the year huge in red at the head, the neighbouring parts small in the corners, the days of
 * the week across, and every year of the part laid out as a day. Years with episodes stand
 * black (red on 日, blue on 土); the year being read is ringed in red pen.
 */
export function paintCalendar(c: HTMLCanvasElement, page: CalendarPage, prev: CalendarPage | null, after: CalendarPage | null, year: number, ko: boolean) {
	const w = (c.width = 600);
	const h = (c.height = 840);
	const ctx = c.getContext('2d')!;
	ctx.fillStyle = '#f8f6f1';
	ctx.fillRect(0, 0, w, h);
	const red = '#d42a1c';
	const blue = '#1f64b5';
	const ink = '#1a1715';
	const grey = '#b9b4ab';
	const sans = (weight: number, px: number) => `${weight} ${px}px Inter, "Noto Sans KR", "Helvetica Neue", Arial, sans-serif`;
	const colour = (col: number, on: boolean) => (!on ? grey : col === 0 ? red : col === 6 ? blue : ink);
	const offset = (p: CalendarPage) => ((p.from % 7) + 7) % 7;

	/* The neighbouring parts, small, in the corners. */
	const mini = (p: CalendarPage, x: number, y: number) => {
		ctx.strokeStyle = '#d8d3ca';
		ctx.lineWidth = 1.5;
		ctx.strokeRect(x, y, 150, 120);
		ctx.fillStyle = red;
		ctx.font = sans(700, 18);
		ctx.textAlign = 'center';
		ctx.fillText(partName(p.label, ko), x + 75, y + 22);
		ctx.font = sans(600, 11);
		const o = offset(p);
		for (let yr = p.from; yr <= p.to; yr++) {
			const k = yr - p.from + o;
			const col = k % 7;
			const row = Math.floor(k / 7);
			ctx.fillStyle = colour(col, p.counts.has(yr));
			ctx.fillText(String(yr % 100).padStart(2, '0'), x + 14 + col * 20.5, y + 44 + row * 18);
		}
	};
	if (prev) mini(prev, 22, 22);
	if (after) mini(after, w - 172, 22);

	/* The year, huge, in red. */
	ctx.textAlign = 'center';
	ctx.textBaseline = 'alphabetic';
	ctx.fillStyle = red;
	ctx.font = sans(800, 132);
	ctx.fillText(String(year), w / 2, 140);
	ctx.fillStyle = '#4a4540';
	ctx.font = ko ? '600 21px "Noto Serif KR", serif' : sans(600, 19);
	const sub = [partName(page.label, ko), page.title, page.hanja].filter(Boolean).join('  ·  ');
	ctx.fillText(sub, w / 2, 178);

	/* The days of the week. */
	const gx = 22;
	const gw = w - 44;
	const cw = gw / 7;
	const days = ['日', '月', '火', '水', '木', '金', '土'];
	ctx.strokeStyle = '#cfc9bf';
	ctx.lineWidth = 2;
	ctx.strokeRect(gx, 198, gw, 54);
	days.forEach((d, i) => {
		ctx.fillStyle = i === 0 ? red : i === 6 ? blue : ink;
		ctx.font = '800 34px "Noto Serif KR", serif';
		ctx.fillText(d, gx + cw * i + cw / 2, 238);
	});

	/* Every year of the part, laid out as days. */
	const o = offset(page);
	const n = page.to - page.from + 1;
	const rows = Math.max(2, Math.ceil((o + n) / 7));
	const top = 262;
	const gh = 470;
	const rh = gh / rows;
	ctx.strokeRect(gx, top, gw, gh);
	ctx.lineWidth = 1;
	for (let r = 1; r < rows; r++) {
		ctx.beginPath();
		ctx.moveTo(gx, top + r * rh);
		ctx.lineTo(gx + gw, top + r * rh);
		ctx.stroke();
	}
	for (let i = 1; i < 7; i++) {
		ctx.beginPath();
		ctx.moveTo(gx + i * cw, top);
		ctx.lineTo(gx + i * cw, top + gh);
		ctx.stroke();
	}
	const big = Math.min(34, rh * 0.4);
	for (let yr = page.from; yr <= page.to; yr++) {
		const k = yr - page.from + o;
		const col = k % 7;
		const row = Math.floor(k / 7);
		const cx = gx + col * cw + cw / 2;
		const cy = top + row * rh + rh * 0.52;
		const count = page.counts.get(yr) ?? 0;
		ctx.fillStyle = colour(col, count > 0);
		ctx.font = sans(count > 0 ? 800 : 600, big);
		ctx.fillText(String(yr), cx, cy);
		if (count) {
			ctx.font = sans(600, 13);
			ctx.fillStyle = '#6b655d';
			ctx.fillText(ko ? `${count}화` : `${count} ep${count > 1 ? 's' : ''}`, cx, cy + 22);
		}
		if (yr === year) {
			/* Red pen, round the year being read, a little off true. */
			ctx.strokeStyle = 'rgba(214, 42, 28, 0.85)';
			ctx.lineWidth = 4;
			ctx.beginPath();
			ctx.ellipse(cx, cy - big * 0.32, cw * 0.46, rh * 0.42, -0.12, 0.3, Math.PI * 2 + 0.1);
			ctx.stroke();
			ctx.lineWidth = 1;
			ctx.strokeStyle = '#cfc9bf';
		}
	}
	/* The memo strip along the foot. */
	ctx.strokeStyle = '#cfc9bf';
	ctx.strokeRect(gx, 748, gw, 70);
	for (let i = 1; i < 30; i++) {
		ctx.beginPath();
		ctx.moveTo(gx + (gw / 30) * i, 748);
		ctx.lineTo(gx + (gw / 30) * i, 818);
		ctx.stroke();
	}
	ctx.beginPath();
	ctx.moveTo(gx, 770);
	ctx.lineTo(gx + gw, 770);
	ctx.stroke();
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
