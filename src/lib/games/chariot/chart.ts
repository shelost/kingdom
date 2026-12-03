import type { GameContext } from '../core/types';
import type { Air } from './air';
import { BRIDGES, CENTRE, COURSE, ISLE_LIST, PLACES, STORMS, TOP_X, TOP_Z } from './sky';

/**
 * What this game draws over the scene for itself, in the shell's overlay layer: a round minimap in
 * a corner, the chart of the whole sky it opens (with the places to jump to), the clock of the
 * Sun's Round, and an arrow at the screen's edge toward the ring to fly next.
 *
 * North is up on both maps, as on the stage's plans and on the land game's atlas.
 */

export type ChartCalls = {
	/** Open or close the chart. */
	toggle(): void;
	/** Jump to a found place. */
	go(id: string): void;
	/** Zoom the camera: +1 nearer, -1 farther. */
	zoom(step: number): void;
	invert(): void;
};

export type StormSpot = { x: number; z: number; open: boolean };

export type ChartState = {
	/** Small screens and fingers: the minimap moves up out of the thumbs' way. */
	compact: boolean;
	/** The shell's thumb buttons are up (a phone, a tablet). */
	thumbs: boolean;
	/** Too narrow for the shell's tools to sit in one row. */
	narrow: boolean;
	/** Taller than wide; and too short for the words beside the chart. */
	tall: boolean;
	low: boolean;
	/** The size of the screen in CSS pixels. */
	w: number;
	h: number;
	inverted: boolean;
	storms: StormSpot[];
};

export type Chart = {
	readonly open: boolean;
	setOpen(on: boolean): void;
	update(a: Air, dt: number, s: ChartState): void;
	/** The round's clock: seconds left, which ring of how many, whether it is running low. */
	clock(show: boolean, seconds?: number, ring?: number, of?: number, low?: boolean): void;
	/** A number that flashes beside the clock: the seconds a ring gave. */
	gain(text: string): void;
	/** The arrow at the edge: where on the screen in pixels, which way it points (radians, clockwise from up), and how many metres off. */
	arrow(show: boolean, x?: number, y?: number, turn?: number, metres?: number): void;
	dispose(): void;
};

const CSS = `
.hc{position:absolute;inset:0;pointer-events:none;font:500 .8rem system-ui,sans-serif;color:#f4efe4}
.hc [hidden]{display:none!important}
.hc button{font:inherit;color:inherit;cursor:pointer;appearance:none}
.hc-mini{position:absolute;left:.9rem;bottom:1.6rem;width:168px;height:168px;padding:0;border-radius:50%;border:2px solid rgba(255,255,255,.9);background:#f4f0e4;box-shadow:0 6px 18px rgba(0,0,0,.35);overflow:hidden;pointer-events:auto}
.hc-mini canvas{display:block;width:100%;height:100%}
.hc-zoom{position:absolute;left:calc(.9rem + 168px + .45rem);bottom:1.7rem;display:flex;flex-direction:column;gap:.3rem;pointer-events:auto}
.hc-zoom button{width:2.1rem;height:2.1rem;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:rgba(14,18,16,.72);font-size:1.15rem;line-height:1;padding:0}
.hc.compact{--m:88px;--mt:3.7rem}
.hc.compact.low{--m:80px}
.hc.compact.narrow{--m:84px;--mt:5.5rem}
.hc.compact .hc-mini{left:auto;bottom:auto;right:.65rem;top:var(--mt);width:var(--m);height:var(--m)}
/* a phone held upright: low on the right, over the shell's buttons and the thumbs, where no toast is laid over it */
.hc.compact.narrow.tall.fingers .hc-mini{top:auto;bottom:15.6rem}
.hc.compact .hc-zoom{display:none}
.hc-clock{position:absolute;left:50%;top:3.5rem;transform:translateX(-50%);min-width:5.2rem;padding:.15rem .9rem .3rem;border-radius:.8rem;background:rgba(14,18,16,.74);text-align:center}
.hc-clock b{display:block;color:#fff;font:800 1.9rem/1.15 system-ui,sans-serif;font-variant-numeric:tabular-nums}
.hc-clock small{display:block;color:#d9cfb8;font-size:.72rem;white-space:nowrap}
.hc-clock.low b{color:#ff8466}
.hc-clock em{position:absolute;left:100%;top:.35rem;margin-left:.4rem;font:800 1.05rem system-ui,sans-serif;color:#ffd66b;white-space:nowrap;text-shadow:0 1px 3px rgba(0,0,0,.7);opacity:0}
.hc-clock em.on{animation:hc-gain 1.1s ease-out both}
@keyframes hc-gain{0%{opacity:0;transform:translateY(.5rem)}15%{opacity:1}70%{opacity:1}100%{opacity:0;transform:translateY(-.5rem)}}
.hc.compact .hc-clock{left:auto;right:calc(.65rem + var(--m) + .4rem);top:var(--mt);transform:none;min-width:0;padding:.1rem .6rem .25rem}
.hc.compact .hc-clock b{font-size:1.5rem}
/* a phone held upright: one line, in the gap between the shell's tools and where its toasts are laid */
.hc.compact.narrow.tall.fingers .hc-clock{right:.65rem;top:5.15rem;padding:0 .6rem;border-radius:.6rem}
.hc.compact.narrow.tall.fingers .hc-clock b{font-size:1.25rem;line-height:1.5rem}
.hc.compact.narrow.tall.fingers .hc-clock small{display:none}
.hc.compact .hc-clock em{left:auto;right:100%;margin:0 .4rem 0 0}
.hc-arrow{position:absolute;left:0;top:0;width:0;height:0}
.hc-arrow i{position:absolute;left:-15px;top:-15px;width:30px;height:30px;background:#e8540f;clip-path:polygon(50% 0,100% 100%,50% 76%,0 100%);filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}
.hc-arrow span{position:absolute;left:0;top:20px;transform:translateX(-50%);padding:.08rem .45rem;border-radius:999px;background:rgba(14,18,16,.78);font-size:.7rem;white-space:nowrap}
.hc-panel{position:absolute;left:0;right:0;top:4.4rem;bottom:0;z-index:7;display:grid;place-items:center;padding:.6rem;background:rgba(6,8,7,.5);backdrop-filter:blur(3px);pointer-events:auto;overflow:auto}
.hc-sheet{display:flex;gap:.9rem;max-width:100%;padding:.8rem;border-radius:1rem;background:rgba(16,20,18,.95);border:1px solid rgba(255,255,255,.14);box-shadow:0 16px 48px rgba(0,0,0,.5)}
.hc-sheet canvas{display:block;flex:0 0 auto;border-radius:.6rem;background:#f4f0e4;cursor:pointer}
.hc-side{display:flex;flex-direction:column;gap:.45rem;width:22rem;max-width:100%;min-height:0;max-height:var(--big,none)}
.hc-side h2{margin:0;color:#fff;font-size:1.1rem}
.hc-side p{margin:0;color:#d9cfb8;font-size:.78rem;line-height:1.45;word-break:keep-all}
.hc-side ol{list-style:none;margin:0;padding:0;display:grid;gap:.25rem;min-height:0;overflow:auto;overscroll-behavior:contain}
.hc-row{display:flex;align-items:flex-start;gap:.5rem;width:100%;padding:.3rem .55rem;border-radius:.5rem;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);text-align:left}
.hc-row:not(:disabled):hover{background:rgba(255,255,255,.14)}
.hc-row:disabled{opacity:.5;cursor:default}
.hc-row i{flex:0 0 auto;display:grid;place-items:center;width:1.35rem;height:1.35rem;border-radius:50%;background:var(--c,#888);color:#fff;font:700 .72rem system-ui,sans-serif;font-style:normal;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.hc-row b{display:block;color:#f4efe4;font-weight:600;word-break:keep-all}
.hc-row small{display:block;margin-top:.1rem;color:#cfc6ae;font-size:.72rem;line-height:1.38;word-break:keep-all}
.hc-foot{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.2rem;flex:0 0 auto}
.hc-pill{padding:.38rem .8rem;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);font-size:.8rem}
.hc-pill.on{background:#8a6410;border-color:#e0b040}
.hc.compact .hc-panel{top:3.3rem}
.hc.compact.narrow .hc-panel{top:5.4rem}
.hc.tall .hc-panel{place-items:start center}
.hc.tall .hc-sheet{flex-direction:column;gap:.6rem;padding:.6rem}
.hc.tall .hc-sheet canvas{align-self:center}
.hc.tall .hc-side{width:auto;max-height:none}
.hc.tall .hc-side ol{overflow:visible;order:3}
.hc.tall .hc-foot{order:2;margin:0 0 .15rem}
.hc.low .hc-sheet{padding:.5rem;gap:.6rem}
.hc.low .hc-side{width:21rem}
.hc.low .hc-side p,.hc.low .hc-row small{display:none}
.hc.low .hc-side ol{grid-template-columns:1fr 1fr}
.hc.low .hc-row{padding:.2rem .5rem;align-items:center}
.hc.low .hc-pill{padding:.28rem .7rem}
`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement): HTMLElementTagNameMap[K] => {
	const e = document.createElement(tag);
	if (cls) e.className = cls;
	parent.appendChild(e);
	return e;
};

type View = { cx: number; cz: number; span: number; pins: boolean; north: boolean };

export function makeChart(ctx: GameContext, calls: ChartCalls): Chart {
	const root = el('div', 'hc', ctx.overlay);
	el('style', '', root).textContent = CSS;

	const mini = el('button', 'hc-mini', root);
	mini.type = 'button';
	const miniCanvas = el('canvas', '', mini);
	mini.onclick = () => calls.toggle();
	const zoom = el('div', 'hc-zoom', root);
	const zoomIn = el('button', '', zoom);
	const zoomOut = el('button', '', zoom);
	zoomIn.type = zoomOut.type = 'button';
	zoomIn.textContent = '+';
	zoomOut.textContent = '−';
	zoomIn.onclick = () => calls.zoom(1);
	zoomOut.onclick = () => calls.zoom(-1);

	const clock = el('div', 'hc-clock', root);
	const clockNum = el('b', '', clock);
	const clockSub = el('small', '', clock);
	const clockGain = el('em', '', clock);
	clock.hidden = true;

	const arrow = el('div', 'hc-arrow', root);
	const arrowTip = el('i', '', arrow);
	const arrowText = el('span', '', arrow);
	arrow.hidden = true;

	const panel = el('div', 'hc-panel', root);
	panel.hidden = true;
	const sheet = el('div', 'hc-sheet', panel);
	const big = el('canvas', '', sheet);
	const side = el('div', 'hc-side', sheet);
	const title = el('h2', '', side);
	const hint = el('p', '', side);
	const list = el('ol', '', side);
	const rows = PLACES.map((p, i) => {
		const li = el('li', '', list);
		const b = el('button', 'hc-row', li);
		b.type = 'button';
		b.style.setProperty('--c', p.tint);
		const n = el('i', '', b);
		n.textContent = String(i + 1);
		const text = el('span', '', b);
		const name = el('b', '', text);
		const note = el('small', '', text);
		b.onclick = () => calls.go(p.id);
		return { b, name, note };
	});
	const foot = el('div', 'hc-foot', side);
	const invert = el('button', 'hc-pill', foot);
	const close = el('button', 'hc-pill', foot);
	invert.type = close.type = 'button';
	invert.onclick = () => calls.invert();
	close.onclick = () => calls.toggle();
	// a click on the dark round the sheet closes it
	panel.onclick = (e) => {
		if (e.target === panel) calls.toggle();
	};

	let open = false;
	let lang = '';
	let sinceMini = 9;
	// what the words and the chart were last drawn from, as numbers: no string is made in a frame where nothing changed
	let lastSig = -1;
	let lastResult = '?';
	let lastW = 0;
	let lastH = 0;
	const shown = { tenths: -1, ring: -1, low: false, x: -1, y: -1, turn: 99, metres: -1 };
	let bigView: View = { cx: CENTRE.x, cz: CENTRE.z - 10, span: 1120, pins: true, north: false };
	let bigCss = 0;
	const miniView: View = { cx: 0, cz: 0, span: 520, pins: true, north: true };

	/** Draw the sky on a square canvas. `px` is its size in its own pixels, `unit` one CSS pixel in them. */
	function paint(c: HTMLCanvasElement, px: number, unit: number, v: View, a: Air, s: ChartState): void {
		const g = c.getContext('2d');
		if (!g) return;
		const k = px / (v.span * 2);
		const X = (x: number): number => px / 2 + (x - v.cx) * k;
		const Z = (z: number): number => px / 2 + (z - v.cz) * k;
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.fillStyle = '#f4f0e4';
		g.fillRect(0, 0, px, px);
		// the cloud sea: a few pale drifts so the map is not blank between the isles
		g.fillStyle = 'rgba(214,222,236,0.55)';
		for (let i = 0; i < 9; i++) {
			const x = Math.sin(i * 2.4) * 900;
			const z = Math.cos(i * 1.7) * 880 - 40;
			g.beginPath();
			g.ellipse(X(x), Z(z), 190 * k, 70 * k, i, 0, Math.PI * 2);
			g.fill();
		}
		// decks
		g.lineCap = 'round';
		g.strokeStyle = '#b3402e';
		g.lineWidth = Math.max(1.2 * unit, 7 * k);
		for (const b of BRIDGES) {
			g.beginPath();
			g.moveTo(X(b.ax), Z(b.az));
			g.lineTo(X(b.cx), Z(b.cz));
			g.stroke();
		}
		// isles: the rock, its level top, and the court in its tile colour
		for (const s2 of ISLE_LIST) {
			g.fillStyle = '#c9c1ab';
			g.beginPath();
			g.ellipse(X(s2.x), Z(s2.z), s2.r * 0.8 * k, s2.r * 0.69 * k, 0, 0, Math.PI * 2);
			g.fill();
			g.fillStyle = '#dfe4c6';
			g.beginPath();
			g.ellipse(X(s2.x), Z(s2.z), s2.r * TOP_X * k, s2.r * TOP_Z * k, 0, 0, Math.PI * 2);
			g.fill();
			const ct = s2.court;
			g.fillStyle = s2.tile;
			g.strokeStyle = 'rgba(40,30,20,0.55)';
			g.lineWidth = unit;
			g.beginPath();
			g.rect(X(ct.x - ct.hw), Z(ct.z - ct.hd), ct.hw * 2 * k, ct.hd * 2 * k);
			g.fill();
			g.stroke();
		}
		// thunderheads, and how far each one's lightning reaches
		s.storms.forEach((st, i) => {
			const sm = STORMS[i];
			g.fillStyle = st.open ? 'rgba(210,190,140,0.5)' : 'rgba(62,56,86,0.8)';
			g.beginPath();
			g.arc(X(st.x), Z(st.z), sm.r * k, 0, Math.PI * 2);
			g.fill();
			if (!st.open) {
				g.strokeStyle = 'rgba(70,44,180,0.45)';
				g.lineWidth = unit;
				g.setLineDash([3 * unit, 3 * unit]);
				g.beginPath();
				g.arc(X(st.x), Z(st.z), sm.reach * k, 0, Math.PI * 2);
				g.stroke();
				g.setLineDash([]);
			}
		});
		// the round: the gold ring at the gate, and once it is on, every ring still to take
		const rings = COURSE.rings;
		const over = a.result !== '';
		if (!over) {
			const from = a.on ? a.next : 0;
			const to = a.on ? rings.length - 1 : 0;
			if (a.on) {
				g.strokeStyle = 'rgba(226,150,12,0.55)';
				g.lineWidth = 1.5 * unit;
				g.beginPath();
				g.moveTo(X(a.x), Z(a.z));
				for (let i = from; i <= to; i++) g.lineTo(X(rings[i].x), Z(rings[i].z));
				g.stroke();
			}
			for (let i = to; i >= from; i--) {
				const r = rings[i];
				const next = i === from;
				g.fillStyle = next ? '#e8540f' : '#e39a0c';
				g.beginPath();
				g.arc(X(r.x), Z(r.z), (next ? 4.2 : 2.3) * unit, 0, Math.PI * 2);
				g.fill();
				if (next) {
					g.strokeStyle = '#e8540f';
					g.lineWidth = 1.6 * unit;
					g.beginPath();
					g.arc(X(r.x), Z(r.z), 7.5 * unit, 0, Math.PI * 2);
					g.stroke();
				}
			}
		}
		// places: a numbered pin where found, a hollow one where not
		if (v.pins) {
			g.textAlign = 'center';
			g.textBaseline = 'middle';
			PLACES.forEach((p, i) => {
				const x = X(p.hoop ? p.hoop.x : p.x);
				const z = Z(p.hoop ? p.hoop.z : p.z);
				const r = (v.north ? 5 : 9.5) * unit;
				g.beginPath();
				g.arc(x, z, r, 0, Math.PI * 2);
				g.fillStyle = a.found[i] ? p.tint : 'rgba(255,255,255,0.75)';
				g.fill();
				g.lineWidth = 1.5 * unit;
				g.strokeStyle = a.found[i] ? '#ffffff' : '#0f9c8c';
				g.stroke();
				if (!v.north) {
					g.fillStyle = a.found[i] ? '#ffffff' : '#0f7c70';
					g.font = `700 ${10.5 * unit}px system-ui, sans-serif`;
					g.fillText(a.found[i] ? String(i + 1) : '?', x, z + 0.5 * unit);
				}
			});
		}
		// the chariot: a gold arrowhead, pointing the way it flies (a heading of 0 is south)
		g.save();
		g.translate(X(a.x), Z(a.z));
		g.rotate(Math.PI - a.yaw);
		const w = (v.north ? 7 : 8) * unit;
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
		if (v.north) {
			g.fillStyle = 'rgba(40,30,20,0.8)';
			g.font = `700 ${11 * unit}px system-ui, sans-serif`;
			g.textAlign = 'center';
			g.textBaseline = 'top';
			g.fillText('N', px / 2, 5 * unit);
		}
	}

	function fit(c: HTMLCanvasElement, css: number): { px: number; unit: number } {
		const unit = Math.min(2, window.devicePixelRatio || 1);
		const px = Math.round(css * unit);
		if (c.width !== px) c.width = c.height = px;
		return { px, unit };
	}

	function words(a: Air, s: ChartState): void {
		const t = ctx.t;
		title.textContent = t('The sky', '하늘');
		hint.textContent = a.on
			? t('No jumps while the Sun’s Round is on: fly it out.', '해의 순행 중에는 건너뛸 수 없습니다. 끝까지 나십시오.')
			: t('Fly through a ring of light to find a place. A place once found can be reached at once from here.', '빛의 고리를 지나면 그곳을 찾은 것입니다. 한 번 찾은 곳은 여기서 곧바로 갈 수 있습니다.');
		rows.forEach((r, i) => {
			const p = PLACES[i];
			r.name.textContent = a.found[i] ? t(p.name.en, p.name.ko) : t('Not yet found', '아직 찾지 못한 곳');
			// the journal: what was seen there, once it has been found
			r.note.textContent = a.found[i] ? t(p.note.en, p.note.ko) : '';
			r.note.hidden = !a.found[i];
			r.b.disabled = !a.found[i] || a.on || a.result !== '';
		});
		invert.textContent = s.inverted ? t('Stick up lifts the nose', '위로 밀면 기수 올림') : t('Stick up drops the nose', '위로 밀면 기수 내림');
		invert.classList.toggle('on', s.inverted);
		invert.title = t('Invert up and down', '상하 반전');
		close.textContent = s.compact ? t('Close', '닫기') : t('Close (M)', '닫기 (M)');
		mini.title = mini.ariaLabel = s.compact ? t('Places', '가볼 곳') : t('Places (M)', '가볼 곳 (M)');
		zoomIn.title = zoomIn.ariaLabel = t('Nearer', '가까이');
		zoomOut.title = zoomOut.ariaLabel = t('Farther', '멀리');
	}

	function layout(s: ChartState): void {
		const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
		// under the shell's own bar, which is taller on a desktop and wraps to two rows on a narrow phone
		const top = (s.narrow && s.compact ? 5.4 : s.compact ? 3.3 : 4.4) * rem;
		// the chart is a square: beside the journal on a wide screen, over it on a tall one
		const css = s.tall ? Math.min(s.w - 2.6 * rem, (s.h - top) * 0.5, 560) : Math.min(s.h - top - (s.low ? 2.4 : 3) * rem, s.w - 26 * rem, 620);
		bigCss = Math.max(120, Math.floor(css));
		big.style.width = big.style.height = `${bigCss}px`;
		sheet.style.setProperty('--big', `${bigCss}px`);
	}

	// a click on the chart goes to the nearest found place under it
	big.onclick = (e) => {
		const r = big.getBoundingClientRect();
		const k = r.width / (bigView.span * 2);
		const x = bigView.cx + (e.clientX - r.left - r.width / 2) / k;
		const z = bigView.cz + (e.clientY - r.top - r.height / 2) / k;
		let best = -1;
		let near = 26 / k;
		PLACES.forEach((p, i) => {
			const d = Math.hypot((p.hoop ? p.hoop.x : p.x) - x, (p.hoop ? p.hoop.z : p.z) - z);
			if (d < near && !rows[i].b.disabled) {
				near = d;
				best = i;
			}
		});
		if (best >= 0) calls.go(PLACES[best].id);
	};

	return {
		get open() {
			return open;
		},
		setOpen(on) {
			open = on;
			panel.hidden = !on;
			lastSig = -1;
		},
		update(a, dt, s) {
			root.classList.toggle('compact', s.compact);
			root.classList.toggle('fingers', s.thumbs);
			root.classList.toggle('narrow', s.narrow);
			root.classList.toggle('tall', s.tall);
			root.classList.toggle('low', s.low);
			const now = ctx.lang();
			// what the words depend on: say them again only when one of these changes
			let sig = (a.on ? 1 : 0) + (s.inverted ? 2 : 0) + (open ? 4 : 0) + (s.compact ? 8 : 0);
			for (let i = 0; i < a.found.length; i++) if (a.found[i]) sig += 16 << i;
			if (sig !== lastSig || now !== lang || a.result !== lastResult || s.w !== lastW || s.h !== lastH) {
				if (now !== lang) shown.ring = -1;
				lang = now;
				lastSig = sig;
				lastResult = a.result;
				lastW = s.w;
				lastH = s.h;
				words(a, s);
				if (open) {
					layout(s);
					const f = fit(big, bigCss);
					bigView = { ...bigView };
					paint(big, f.px, f.unit, bigView, a, s);
				}
			}
			sinceMini += dt;
			if (sinceMini > 0.09) {
				sinceMini = 0;
				const css = !s.compact ? 168 : s.narrow ? 84 : s.low ? 80 : 88;
				const f = fit(miniCanvas, css);
				miniView.cx = a.x;
				miniView.cz = a.z;
				miniView.span = s.compact ? 430 : 520;
				paint(miniCanvas, f.px, f.unit, miniView, a, s);
			}
		},
		clock(show, seconds = 0, ring = 0, of = 0, low = false) {
			if (clock.hidden === show) clock.hidden = !show;
			if (!show) return;
			const tenths = Math.round(seconds * 10);
			if (tenths !== shown.tenths) {
				shown.tenths = tenths;
				clockNum.textContent = (tenths / 10).toFixed(1);
			}
			if (ring * 100 + of !== shown.ring) {
				shown.ring = ring * 100 + of;
				clockSub.textContent = ctx.t(`Ring ${ring} of ${of}`, `고리 ${ring} / ${of}`);
			}
			if (low !== shown.low) {
				shown.low = low;
				clock.classList.toggle('low', low);
			}
		},
		gain(text) {
			clockGain.textContent = text;
			clockGain.classList.remove('on');
			// restart the little animation
			void clockGain.offsetWidth;
			clockGain.classList.add('on');
		},
		arrow(show, x = 0, y = 0, turn = 0, metres = 0) {
			if (arrow.hidden === show) arrow.hidden = !show;
			if (!show) return;
			// to the half pixel and the hundredth of a turn: an arrow that is not moving writes nothing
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
			if (metres !== shown.metres) {
				shown.metres = metres;
				arrowText.textContent = `${metres} m`;
			}
		},
		dispose() {
			root.remove();
		}
	};
}
