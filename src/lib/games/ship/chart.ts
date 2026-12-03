import type { GameContext } from '../core/types';
import { EDGE, FOGS, GRID, HOME, PLACES, SIGHT, WIND, heights, type Patrol, type Sea } from './sea';

/**
 * What this game draws over the scene for itself, in the shell's overlay: a round minimap, the
 * chart of the whole sea it opens (the journal of places and the jumps), the first minute's clock in
 * On Gunhae's name, a wind dial that turns with the view, and an arrow at the screen's edge toward
 * Danghang. North is up on both maps.
 *
 * The layout is the chariot's (`chariot/chart.ts`), which is laid out for every screen; the chart's
 * contents are the sea's.
 */

export type ChartCalls = {
	toggle(): void;
	go(index: number): void;
	zoom(step: number): void;
};

export type ChartState = {
	compact: boolean;
	thumbs: boolean;
	narrow: boolean;
	tall: boolean;
	low: boolean;
	w: number;
	h: number;
	/** Places known from any crossing: the journal. */
	known: boolean[];
	/** Which patrols the boat can see from where she is. */
	spied: boolean[];
	/** The heading the view looks along, for the wind dial. */
	view: number;
};

export type Chart = {
	readonly open: boolean;
	setOpen(on: boolean): void;
	update(sea: Sea, dt: number, s: ChartState): void;
	/** The first minute's clock: seconds left, or hidden. */
	clock(show: boolean, seconds?: number): void;
	/** The arrow at the edge: where in pixels, which way (radians clockwise from up), how many metres. */
	arrow(show: boolean, x?: number, y?: number, turn?: number, metres?: number): void;
	dispose(): void;
};

const CSS = `
.hs{position:absolute;inset:0;pointer-events:none;font:500 .8rem system-ui,sans-serif;color:#f4efe4}
.hs [hidden]{display:none!important}
.hs button{font:inherit;color:inherit;cursor:pointer;appearance:none}
.hs-mini{position:absolute;left:.9rem;bottom:1.6rem;width:168px;height:168px;padding:0;border-radius:50%;border:2px solid rgba(255,255,255,.9);background:#d5e6e6;box-shadow:0 6px 18px rgba(0,0,0,.35);overflow:hidden;pointer-events:auto}
.hs-mini canvas{display:block;width:100%;height:100%}
.hs-zoom{position:absolute;left:calc(.9rem + 168px + .45rem);bottom:1.7rem;display:flex;flex-direction:column;gap:.3rem;pointer-events:auto}
.hs-zoom button{width:2.1rem;height:2.1rem;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:rgba(14,18,16,.72);font-size:1.15rem;line-height:1;padding:0}
.hs-wind{position:absolute;left:calc(.9rem + 168px - 2.2rem);bottom:calc(1.6rem + 168px - 2.6rem);width:3.4rem;height:3.4rem;border-radius:50%;background:rgba(14,18,16,.74);border:1px solid rgba(255,255,255,.25);display:grid;place-items:center}
.hs-wind i{position:absolute;inset:.35rem;background:no-repeat center/contain url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath d='M20 4 L27 16 L22 15 L22 36 L18 36 L18 15 L13 16 Z' fill='%23ffd66b'/%3E%3Cpath d='M18 36 L14 39 M22 36 L26 39' stroke='%23ffd66b' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E")}
.hs-wind span{position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:.15rem;padding:0 .35rem;border-radius:999px;background:rgba(14,18,16,.74);font-size:.62rem;white-space:nowrap}
.hs.compact{--m:88px;--mt:3.7rem}
.hs.compact.low{--m:80px}
.hs.compact.narrow{--m:84px;--mt:5.5rem}
.hs.compact .hs-mini{left:auto;bottom:auto;right:.65rem;top:var(--mt);width:var(--m);height:var(--m)}
.hs.compact.narrow.tall.fingers .hs-mini{top:auto;bottom:15.6rem}
.hs.compact .hs-zoom{display:none}
.hs.compact .hs-wind{left:auto;bottom:auto;right:calc(.65rem + var(--m) - 1.6rem);top:calc(var(--mt) + var(--m) - 1.2rem);width:2.6rem;height:2.6rem}
.hs.compact.narrow.tall.fingers .hs-wind{top:auto;bottom:calc(15.6rem - 1.5rem)}
.hs.compact .hs-wind span{display:none}
.hs-clock{position:absolute;left:50%;top:3.5rem;transform:translateX(-50%);min-width:5.2rem;padding:.15rem .9rem .3rem;border-radius:.8rem;background:rgba(14,18,16,.74);text-align:center}
.hs-clock b{display:block;color:#fff;font:800 1.9rem/1.15 system-ui,sans-serif;font-variant-numeric:tabular-nums}
.hs-clock small{display:block;color:#d9cfb8;font-size:.72rem;white-space:nowrap}
.hs.compact .hs-clock{left:auto;right:calc(.65rem + var(--m) + .4rem);top:var(--mt);transform:none;min-width:0;padding:.1rem .6rem .25rem}
.hs.compact .hs-clock b{font-size:1.5rem}
.hs.compact.narrow.tall.fingers .hs-clock{right:.65rem;top:5.15rem;padding:0 .6rem;border-radius:.6rem}
.hs.compact.narrow.tall.fingers .hs-clock b{font-size:1.25rem;line-height:1.5rem}
.hs.compact.narrow.tall.fingers .hs-clock small{display:none}
.hs-arrow{position:absolute;left:0;top:0;width:0;height:0}
.hs-arrow i{position:absolute;left:-15px;top:-15px;width:30px;height:30px;background:#c33a1a;clip-path:polygon(50% 0,100% 100%,50% 76%,0 100%);filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}
.hs-arrow span{position:absolute;left:0;top:20px;transform:translateX(-50%);padding:.08rem .45rem;border-radius:999px;background:rgba(14,18,16,.78);font-size:.7rem;white-space:nowrap}
.hs-panel{position:absolute;left:0;right:0;top:4.4rem;bottom:0;z-index:7;display:grid;place-items:center;padding:.6rem;background:rgba(6,8,7,.5);backdrop-filter:blur(3px);pointer-events:auto;overflow:auto}
.hs-sheet{display:flex;gap:.9rem;max-width:100%;padding:.8rem;border-radius:1rem;background:rgba(16,20,18,.95);border:1px solid rgba(255,255,255,.14);box-shadow:0 16px 48px rgba(0,0,0,.5)}
.hs-sheet canvas{display:block;flex:0 0 auto;border-radius:.6rem;background:#d5e6e6;cursor:pointer}
.hs-side{display:flex;flex-direction:column;gap:.45rem;width:22rem;max-width:100%;min-height:0;max-height:var(--big,none)}
.hs-side h2{margin:0;color:#fff;font-size:1.1rem}
.hs-side p{margin:0;color:#d9cfb8;font-size:.78rem;line-height:1.45;word-break:keep-all}
.hs-side ol{list-style:none;margin:0;padding:0;display:grid;gap:.25rem;min-height:0;overflow:auto;overscroll-behavior:contain}
.hs-row{display:flex;align-items:flex-start;gap:.5rem;width:100%;padding:.3rem .55rem;border-radius:.5rem;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);text-align:left}
.hs-row:not(:disabled):hover{background:rgba(255,255,255,.14)}
.hs-row:disabled{opacity:.55;cursor:default}
.hs-row i{flex:0 0 auto;display:grid;place-items:center;width:1.35rem;height:1.35rem;border-radius:50%;background:var(--c,#888);color:#fff;font:700 .72rem system-ui,sans-serif;font-style:normal;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.hs-row b{display:block;color:#f4efe4;font-weight:600;word-break:keep-all}
.hs-row em{font-style:normal;font-weight:500;color:#bfb59c;font-size:.68rem;margin-left:.35rem}
.hs-row small{display:block;margin-top:.1rem;color:#cfc6ae;font-size:.72rem;line-height:1.38;word-break:keep-all}
.hs-foot{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.2rem;flex:0 0 auto}
.hs-pill{padding:.38rem .8rem;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);font-size:.8rem}
.hs.compact .hs-panel{top:3.3rem}
.hs.compact.narrow .hs-panel{top:5.4rem}
.hs.tall .hs-panel{place-items:start center}
.hs.tall .hs-sheet{flex-direction:column;gap:.6rem;padding:.6rem}
.hs.tall .hs-sheet canvas{align-self:center}
.hs.tall .hs-side{width:auto;max-height:none}
.hs.tall .hs-side ol{overflow:visible;order:3}
.hs.tall .hs-foot{order:2;margin:0 0 .15rem}
.hs.low .hs-sheet{padding:.5rem;gap:.6rem}
.hs.low .hs-side{width:21rem}
.hs.low .hs-side p,.hs.low .hs-row small{display:none}
.hs.low .hs-side ol{grid-template-columns:1fr 1fr}
.hs.low .hs-row{padding:.2rem .5rem;align-items:center}
.hs.low .hs-pill{padding:.28rem .7rem}
`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement): HTMLElementTagNameMap[K] => {
	const e = document.createElement(tag);
	if (cls) e.className = cls;
	parent.appendChild(e);
	return e;
};

type View = { cx: number; cz: number; span: number; mini: boolean };

/** The land and the shoals, painted once from the grid the rules read. */
function landImage(): HTMLCanvasElement {
	const h = heights();
	const W = 640;
	const H = Math.round((W * (GRID.z1 - GRID.z0)) / (GRID.x1 - GRID.x0));
	const c = document.createElement('canvas');
	c.width = W;
	c.height = H;
	const g = c.getContext('2d')!;
	const img = g.createImageData(W, H);
	const shade = (e: number): [number, number, number, number] => {
		if (e < -6) return [0, 0, 0, 0];
		if (e < -1.5) return [181, 218, 214, 255];
		if (e < -0.6) return [150, 210, 198, 255];
		if (e < 0.2) return [110, 160, 150, 255];
		if (e < 3) return [226, 211, 166, 255];
		if (e < 28) return [196, 186, 140, 255];
		return [172, 160, 120, 255];
	};
	for (let y = 0; y < H; y++) {
		for (let x = 0; x < W; x++) {
			const i = Math.min(GRID.nx - 1, Math.round((x / (W - 1)) * (GRID.nx - 1)));
			const j = Math.min(GRID.nz - 1, Math.round((y / (H - 1)) * (GRID.nz - 1)));
			const [r, gg, b, a] = shade(h[j * GRID.nx + i]);
			const k = (y * W + x) * 4;
			img.data[k] = r;
			img.data[k + 1] = gg;
			img.data[k + 2] = b;
			img.data[k + 3] = a;
		}
	}
	g.putImageData(img, 0, 0);
	return c;
}

export function makeChart(ctx: GameContext, calls: ChartCalls): Chart {
	const root = el('div', 'hs', ctx.overlay);
	el('style', '', root).textContent = CSS;
	const land = landImage();

	const mini = el('button', 'hs-mini', root);
	mini.type = 'button';
	const miniCanvas = el('canvas', '', mini);
	mini.onclick = () => calls.toggle();
	const zoom = el('div', 'hs-zoom', root);
	const zoomIn = el('button', '', zoom);
	const zoomOut = el('button', '', zoom);
	zoomIn.type = zoomOut.type = 'button';
	zoomIn.textContent = '+';
	zoomOut.textContent = '−';
	zoomIn.onclick = () => calls.zoom(1);
	zoomOut.onclick = () => calls.zoom(-1);

	const wind = el('div', 'hs-wind', root);
	const windArrow = el('i', '', wind);
	const windText = el('span', '', wind);

	const clock = el('div', 'hs-clock', root);
	const clockNum = el('b', '', clock);
	const clockSub = el('small', '', clock);
	clock.hidden = true;

	const arrow = el('div', 'hs-arrow', root);
	const arrowTip = el('i', '', arrow);
	const arrowText = el('span', '', arrow);
	arrow.hidden = true;

	const panel = el('div', 'hs-panel', root);
	panel.hidden = true;
	const sheet = el('div', 'hs-sheet', panel);
	const big = el('canvas', '', sheet);
	const side = el('div', 'hs-side', sheet);
	const title = el('h2', '', side);
	const hint = el('p', '', side);
	const list = el('ol', '', side);
	const rows = PLACES.map((p, i) => {
		const li = el('li', '', list);
		const b = el('button', 'hs-row', li);
		b.type = 'button';
		b.style.setProperty('--c', p.tint);
		const n = el('i', '', b);
		n.textContent = String(i + 1);
		const text = el('span', '', b);
		const name = el('b', '', text);
		const nm = el('span', '', name);
		const tag = el('em', '', name);
		const note = el('small', '', text);
		b.onclick = () => calls.go(i);
		return { b, nm, tag, note };
	});
	const foot = el('div', 'hs-foot', side);
	const close = el('button', 'hs-pill', foot);
	close.type = 'button';
	close.onclick = () => calls.toggle();
	panel.onclick = (e) => {
		if (e.target === panel) calls.toggle();
	};

	let open = false;
	let lang = '';
	let sinceMini = 9;
	let sinceBig = 9;
	let lastSig = -1;
	let bigCss = 0;
	const bigView: View = { cx: (EDGE.x0 + EDGE.x1) / 2 + 160, cz: 0, span: 1820, mini: false };
	const miniView: View = { cx: 0, cz: 0, span: 520, mini: true };
	const shown = { secs: -1, x: -1, y: -1, turn: 99, metres: -1, wind: 99 };

	function paint(c: HTMLCanvasElement, px: number, unit: number, v: View, sea: Sea, s: ChartState): void {
		const g = c.getContext('2d');
		if (!g) return;
		const k = px / (v.span * 2);
		const X = (x: number): number => px / 2 + (x - v.cx) * k;
		const Z = (z: number): number => px / 2 + (z - v.cz) * k;
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.fillStyle = '#d5e6e6';
		g.fillRect(0, 0, px, px);
		g.imageSmoothingEnabled = true;
		g.drawImage(land, X(GRID.x0), Z(GRID.z0), (GRID.x1 - GRID.x0) * k, (GRID.z1 - GRID.z0) * k);
		// fog banks
		for (const f of FOGS) {
			g.fillStyle = 'rgba(250,250,247,0.72)';
			g.beginPath();
			g.arc(X(f.x), Z(f.z), f.r * k, 0, Math.PI * 2);
			g.fill();
			g.strokeStyle = 'rgba(120,130,140,0.55)';
			g.lineWidth = unit;
			g.setLineDash([3 * unit, 3 * unit]);
			g.stroke();
			g.setLineDash([]);
		}
		// the patrols she can see, and their cones
		sea.patrols.forEach((p, i) => {
			if (!s.spied[i]) return;
			drawFan(g, p, X, Z, unit);
		});
		// places: numbered where known, a question mark where not; the harbour always, for it is home
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		PLACES.forEach((p, i) => {
			const home = i === HOME;
			const known = s.known[i] || home;
			const here = sea.reached[i];
			const x = X(p.x);
			const z = Z(p.z);
			const r = (v.mini ? 5 : 9.5) * unit;
			g.beginPath();
			g.arc(x, z, r, 0, Math.PI * 2);
			g.fillStyle = known ? p.tint : 'rgba(255,255,255,0.8)';
			g.globalAlpha = known && !here && !home ? 0.6 : 1;
			g.fill();
			g.globalAlpha = 1;
			g.lineWidth = 1.5 * unit;
			g.strokeStyle = known ? '#ffffff' : '#3a6a78';
			g.stroke();
			if (!v.mini) {
				g.fillStyle = known ? '#ffffff' : '#2a5a68';
				g.font = `700 ${10.5 * unit}px system-ui, sans-serif`;
				g.fillText(known ? String(i + 1) : '?', x, z + 0.5 * unit);
			}
		});
		// the small boat: a gold arrowhead the way she heads
		const b = sea.boat;
		g.save();
		g.translate(X(b.x), Z(b.z));
		g.rotate(Math.PI - b.yaw);
		const w = (v.mini ? 6.5 : 8) * unit;
		g.beginPath();
		g.moveTo(0, -w * 1.5);
		g.lineTo(w, w);
		g.lineTo(0, w * 0.45);
		g.lineTo(-w, w);
		g.closePath();
		g.fillStyle = '#f2b21f';
		g.fill();
		g.lineWidth = 1.6 * unit;
		g.strokeStyle = '#3a1d08';
		g.stroke();
		g.restore();
		// north, and the wind
		g.fillStyle = 'rgba(30,40,44,0.85)';
		g.font = `700 ${11 * unit}px system-ui, sans-serif`;
		g.textAlign = 'center';
		g.textBaseline = 'top';
		g.fillText('N', px / 2, 5 * unit);
		if (!v.mini) {
			const wx = px - 34 * unit;
			const wy = 34 * unit;
			g.save();
			g.translate(wx, wy);
			g.rotate(Math.PI - WIND.to);
			g.strokeStyle = '#a0620c';
			g.fillStyle = '#a0620c';
			g.lineWidth = 2.4 * unit;
			g.beginPath();
			g.moveTo(0, 16 * unit);
			g.lineTo(0, -12 * unit);
			g.stroke();
			g.beginPath();
			g.moveTo(0, -19 * unit);
			g.lineTo(6 * unit, -9 * unit);
			g.lineTo(-6 * unit, -9 * unit);
			g.closePath();
			g.fill();
			g.restore();
			g.fillStyle = '#6a4208';
			g.font = `600 ${10 * unit}px system-ui, sans-serif`;
			g.textBaseline = 'top';
			g.fillText(ctx.t('Wind', '바람'), wx, wy + 22 * unit);
		}
	}

	function drawFan(g: CanvasRenderingContext2D, p: Patrol, X: (x: number) => number, Z: (z: number) => number, unit: number): void {
		const hot = p.state === 'chase';
		g.fillStyle = hot ? 'rgba(227,52,28,0.32)' : p.alert > 0 ? 'rgba(255,154,42,0.32)' : 'rgba(255,214,120,0.32)';
		g.strokeStyle = hot ? 'rgba(180,30,10,0.9)' : 'rgba(170,110,20,0.75)';
		g.lineWidth = unit;
		g.beginPath();
		g.moveTo(X(p.x), Z(p.z));
		for (let r = 0; r < SIGHT.rays; r++) g.lineTo(X(p.fan[r * 2]), Z(p.fan[r * 2 + 1]));
		g.closePath();
		g.fill();
		g.stroke();
		g.save();
		g.translate(X(p.x), Z(p.z));
		g.rotate(Math.PI - p.yaw);
		const w = 4.2 * unit;
		g.beginPath();
		g.moveTo(0, -w * 2.2);
		g.lineTo(w, w * 1.6);
		g.lineTo(-w, w * 1.6);
		g.closePath();
		g.fillStyle = '#b3241a';
		g.fill();
		g.strokeStyle = '#ffffff';
		g.lineWidth = unit;
		g.stroke();
		g.restore();
	}

	function fit(c: HTMLCanvasElement, css: number): { px: number; unit: number } {
		const unit = Math.min(2, window.devicePixelRatio || 1);
		const px = Math.round(css * unit);
		if (c.width !== px) c.width = c.height = px;
		return { px, unit };
	}

	function words(sea: Sea, s: ChartState): void {
		const t = ctx.t;
		title.textContent = t('The western sea', '서해');
		hint.textContent =
			sea.seen || sea.hunted
				? t('A patrol has you in sight: no jumps until you have lost it.', '순라선의 눈에 들었습니다. 따돌리기 전에는 건너뛸 수 없습니다.')
				: t('Reach a place to set it in the journal. A place reached on this crossing can be sailed to at once from here, unless a patrol has you in sight.', '어느 곳에 닿으면 일지에 적힙니다. 이번 뱃길에서 닿은 곳은, 순라선의 눈에 들지 않았다면 여기서 곧바로 갈 수 있습니다.');
		rows.forEach((r, i) => {
			const p = PLACES[i];
			const known = s.known[i] || i === HOME;
			r.nm.textContent = known ? t(p.name.en, p.name.ko) : t('Not yet reached', '아직 닿지 못한 곳');
			r.tag.textContent = !known ? '' : p.basis === 'record' ? t('record', '기록') : p.basis === 'legend' ? t('custom', '풍속') : t('ours', '창작');
			r.note.textContent = s.known[i] ? t(p.note.en, p.note.ko) : i === HOME ? t('Home: the harbour under Danghang, in the bay on the Silla coast.', '집: 신라 해안의 만 안, 당항성 아래 항구.') : '';
			r.note.hidden = !s.known[i] && i !== HOME;
			r.b.disabled = !sea.reached[i] || i === HOME || sea.seen || sea.hunted || sea.result !== '';
		});
		close.textContent = s.compact ? t('Close', '닫기') : t('Close (M)', '닫기 (M)');
		mini.title = mini.ariaLabel = s.compact ? t('Chart', '해도') : t('Chart (M)', '해도 (M)');
		zoomIn.title = zoomIn.ariaLabel = t('Nearer', '가까이');
		zoomOut.title = zoomOut.ariaLabel = t('Farther', '멀리');
		windText.textContent = t('Wind from the north-west', '북서풍');
		wind.title = t('The wind, as you look', '바람: 보는 방향 기준');
		clockSub.textContent = t('On Gunhae holds their eyes', '온군해가 눈을 붙잡는 동안');
	}

	function layout(s: ChartState): void {
		const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
		const top = (s.narrow && s.compact ? 5.4 : s.compact ? 3.3 : 4.4) * rem;
		const css = s.tall ? Math.min(s.w - 2.6 * rem, (s.h - top) * 0.5, 560) : Math.min(s.h - top - (s.low ? 2.4 : 3) * rem, s.w - 26 * rem, 620);
		bigCss = Math.max(120, Math.floor(css));
		big.style.width = big.style.height = `${bigCss}px`;
		sheet.style.setProperty('--big', `${bigCss}px`);
	}

	big.onclick = (e) => {
		const r = big.getBoundingClientRect();
		const k = r.width / (bigView.span * 2);
		const x = bigView.cx + (e.clientX - r.left - r.width / 2) / k;
		const z = bigView.cz + (e.clientY - r.top - r.height / 2) / k;
		let best = -1;
		let near = 26 / k;
		PLACES.forEach((p, i) => {
			const d = Math.hypot(p.x - x, p.z - z);
			if (d < near && !rows[i].b.disabled) {
				near = d;
				best = i;
			}
		});
		if (best >= 0) calls.go(best);
	};

	return {
		get open() {
			return open;
		},
		setOpen(on) {
			open = on;
			panel.hidden = !on;
			lastSig = -1;
			sinceBig = 9;
		},
		update(sea, dt, s) {
			root.classList.toggle('compact', s.compact);
			root.classList.toggle('fingers', s.thumbs);
			root.classList.toggle('narrow', s.narrow);
			root.classList.toggle('tall', s.tall);
			root.classList.toggle('low', s.low);
			const now = ctx.lang();
			const blocked = sea.seen || sea.hunted;
			let sig = (open ? 1 : 0) + (s.compact ? 2 : 0) + (blocked ? 4 : 0) + (sea.result === '' ? 0 : sea.result === 'won' ? 8 : 16) + s.w * 32 + s.h * 32 * 4096;
			let places = 0;
			for (let i = 0; i < PLACES.length; i++) places = places * 4 + (s.known[i] ? 1 : 0) + (sea.reached[i] ? 2 : 0);
			sig += places * 2 ** 30;
			if (sig !== lastSig || now !== lang) {
				if (now !== lang) shown.metres = -1;
				lang = now;
				lastSig = sig;
				words(sea, s);
				if (open) layout(s);
			}
			sinceBig += dt;
			if (open && sinceBig > 0.25) {
				sinceBig = 0;
				const f = fit(big, bigCss);
				paint(big, f.px, f.unit, bigView, sea, s);
			}
			sinceMini += dt;
			if (sinceMini > 0.09) {
				sinceMini = 0;
				const css = !s.compact ? 168 : s.narrow ? 84 : s.low ? 80 : 88;
				const f = fit(miniCanvas, css);
				miniView.cx = sea.boat.x;
				miniView.cz = sea.boat.z;
				miniView.span = s.compact ? 430 : 520;
				paint(miniCanvas, f.px, f.unit, miniView, sea, s);
			}
			// the wind dial: up is the way the view looks, and the arrow flies the way the wind blows
			const turn = Math.round((s.view - WIND.to) * 100) / 100;
			if (turn !== shown.wind) {
				shown.wind = turn;
				windArrow.style.transform = `rotate(${turn}rad)`;
			}
		},
		clock(show, seconds = 0) {
			if (clock.hidden === show) clock.hidden = !show;
			if (!show) return;
			const secs = Math.max(0, Math.ceil(seconds));
			if (secs !== shown.secs) {
				shown.secs = secs;
				clockNum.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
			}
		},
		arrow(show, x = 0, y = 0, turn = 0, metres = 0) {
			if (arrow.hidden === show) arrow.hidden = !show;
			if (!show) return;
			const px = Math.round(x * 2) / 2;
			const py = Math.round(y * 2) / 2;
			const tq = Math.round(turn * 100) / 100;
			if (px !== shown.x || py !== shown.y) {
				shown.x = px;
				shown.y = py;
				arrow.style.transform = `translate(${px}px, ${py}px)`;
			}
			if (tq !== shown.turn) {
				shown.turn = tq;
				arrowTip.style.transform = `rotate(${tq}rad)`;
			}
			const m = Math.round(metres / 10) * 10;
			if (m !== shown.metres) {
				shown.metres = m;
				arrowText.textContent = `${ctx.t('Danghang', '당항성')} ${m.toLocaleString()} m`;
			}
		},
		dispose() {
			root.remove();
		}
	};
}
