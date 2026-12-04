import { CHAPTERS, PARTS, type Chapter } from './road';

/**
 * The world map of Kangrim's road, drawn the way an old platformer draws its overworld: a path of stops over
 * three bands (the human lands, the edge, the death realm), a round stop for each level, a horse for the ride,
 * crossed swords for the duel, a ripple for the Infinite Pond. He stands on the stop he is at, and after each
 * stop he hops along the red thread to the next. Plain DOM, laid over the game in `ctx.overlay`; it knows
 * nothing of the rules.
 */

type Spot = { x: number; y: number };

/** Where each stop sits, in percent of the map: the road snakes, east to west along the top, back along the middle, west again along the foot. */
const SPOTS: Record<string, Spot> = {};
{
	const rows: [number, string[], number, number][] = [
		[17, ['samhan', 'huaxia', 'bukjeok', 'tobun', 'chunchuk', 'pasa', 'bulim'], 93, 7],
		[50, ['pond1', 'passes', 'rivers', 'threefold', 'mujang', 'flowers'], 12, 88],
		[83, ['pond', 'seventy', 'tree', 'gate'], 90, 36]
	];
	for (const [y, ids, x0, x1] of rows) {
		ids.forEach((id, i) => {
			const u = ids.length === 1 ? 0 : i / (ids.length - 1);
			SPOTS[id] = { x: x0 + (x1 - x0) * u, y: y + Math.sin(u * 5.2 + y) * 3.4 };
		});
	}
}

const KIND_ICON: Record<string, string> = { ride: 'bolt', fight: 'swords', dive: 'water_drop' };
const BAND = [
	'linear-gradient(180deg,#9fc3d6 0%,#cfe3d0 45%,#e7dfba 100%)',
	'linear-gradient(180deg,#e9eef5 0%,#cdd9ea 55%,#a9bddb 100%)',
	'linear-gradient(180deg,#171524 0%,#241f3a 60%,#0d0c16 100%)'
];

const css = `
.kw{position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(6,8,14,.72);backdrop-filter:blur(3px);pointer-events:auto;font-family:inherit}
.kw *{box-sizing:border-box}
.kw .board{position:relative;width:min(96vw,1100px);aspect-ratio:1.9/1;max-height:92vh;border-radius:1.1rem;overflow:hidden;border:3px solid #3a2c1c;box-shadow:0 0 0 3px #d9b36a,0 18px 50px rgba(0,0,0,.6)}
.kw .band{position:absolute;left:0;right:0;height:33.4%}
.kw .band i{position:absolute;border-radius:50%;filter:blur(1px)}
.kw .bt{position:absolute;left:1.2%;font-size:clamp(.55rem,1.15vw,.85rem);letter-spacing:.14em;text-transform:uppercase;font-weight:700;padding:.15rem .5rem;border-radius:.4rem;background:rgba(0,0,0,.45);color:#f4ecd8}
.kw svg.thread{position:absolute;inset:0;width:100%;height:100%}
.kw .node{position:absolute;transform:translate(-50%,-50%);width:clamp(1.5rem,4.6vw,3.2rem);height:clamp(1.5rem,4.6vw,3.2rem);border-radius:50%;border:3px solid #fff7e0;background:#e3261c;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;font:inherit;font-weight:800;font-size:clamp(.65rem,1.7vw,1.15rem);box-shadow:0 3px 0 rgba(0,0,0,.45);padding:0}
.kw .node:hover{transform:translate(-50%,-56%) scale(1.08)}
.kw .node.ride{background:#d9a441;border-radius:1rem}
.kw .node.fight{background:#7a1c1c;border-radius:.4rem;transform:translate(-50%,-50%) rotate(45deg)}
.kw .node.fight>*{transform:rotate(-45deg)}
.kw .node.fight:hover{transform:translate(-50%,-56%) rotate(45deg) scale(1.08)}
.kw .node.dive{width:clamp(1.1rem,3.2vw,2.2rem);height:clamp(1.1rem,3.2vw,2.2rem);background:#2a86a6;border-color:#d6f0f8}
.kw .node.here{outline:3px solid #ffd66b;outline-offset:3px}
.kw .node .material-symbols-outlined{font-size:clamp(.9rem,2.4vw,1.7rem)}
.kw .lab{position:absolute;transform:translate(-50%,0);margin-top:clamp(1rem,2.9vw,2rem);font-size:clamp(.5rem,1.1vw,.78rem);font-weight:700;color:#1b1b1b;text-shadow:0 0 3px #fff,0 0 3px #fff;white-space:nowrap;pointer-events:none;text-align:center;line-height:1.15}
.kw .band.dark~.lab,.kw .lab.dk{color:#f4ecd8;text-shadow:0 0 3px #000}
.kw .lab small{display:block;font-weight:500;opacity:.85}
.kw .hero{position:absolute;width:clamp(1.3rem,3.4vw,2.4rem);height:clamp(1.9rem,5vw,3.5rem);transform:translate(-50%,-92%);pointer-events:none;z-index:5;filter:drop-shadow(0 3px 2px rgba(0,0,0,.5))}
.kw .close{position:absolute;right:.6rem;top:.5rem;z-index:6;width:2.2rem;height:2.2rem;border-radius:50%;border:2px solid #fff7e0;background:rgba(0,0,0,.55);color:#fff;font-size:1.1rem;cursor:pointer}
.kw .ttl{position:absolute;left:50%;top:.4rem;transform:translateX(-50%);z-index:6;padding:.2rem .9rem;border-radius:.5rem;background:rgba(0,0,0,.55);color:#ffe9b0;font-weight:800;letter-spacing:.12em;font-size:clamp(.7rem,1.5vw,1.05rem)}
`;

/** A little Kangrim: orange-red coat, white sleeves, a white band and black topknot, the red thread at his hand. */
const FIGURE = `<svg viewBox="0 0 40 62"><path d="M31 36 q8 8 4 22" stroke="#e3261c" stroke-width="2.2" fill="none"/><rect x="11" y="24" width="18" height="24" rx="4" fill="#d9481f"/><rect x="6" y="26" width="8" height="16" rx="4" fill="#f4efe4"/><rect x="26" y="26" width="8" height="16" rx="4" fill="#f4efe4"/><rect x="12" y="46" width="7" height="14" rx="2" fill="#f1ece2"/><rect x="21" y="46" width="7" height="14" rx="2" fill="#f1ece2"/><circle cx="20" cy="15" r="9" fill="#e8c9a4"/><rect x="11" y="9" width="18" height="4" fill="#f6f2ea"/><circle cx="20" cy="4" r="3.4" fill="#141216"/><path d="M22 13 l6 -3" stroke="#c3161c" stroke-width="3"/></svg>`;

export type WorldMap = {
	/** Is it on screen. */
	readonly open: boolean;
	/** Show the road to choose a stop from. */
	choose(at: string, ko: boolean, pick: (id: string) => void, close: () => void): void;
	/** Show him hop from one stop to the next, then call `done`. */
	travel(from: string, to: string, ko: boolean, done: () => void): void;
	hide(): void;
};

export function makeWorldMap(host: HTMLElement): WorldMap {
	let root: HTMLElement | null = null;
	let timer = 0;
	const stop = () => {
		if (timer) cancelAnimationFrame(timer);
		timer = 0;
	};

	const build = (at: string, ko: boolean, title: string) => {
		const el = document.createElement('div');
		el.className = 'kw';
		const sty = document.createElement('style');
		sty.textContent = css;
		el.append(sty);
		const board = document.createElement('div');
		board.className = 'board';
		el.append(board);
		// the three bands, with a few soft shapes to make them lands, sea and night
		PARTS.forEach((p, i) => {
			const band = document.createElement('div');
			band.className = `band${i === 2 ? ' dark' : ''}`;
			band.style.top = `${i * 33.33}%`;
			band.style.background = BAND[i];
			for (let k = 0; k < 9; k++) {
				const b = document.createElement('i');
				const w = 8 + ((k * 37) % 14);
				b.style.cssText = `left:${(k * 13 + i * 5) % 96}%;top:${(k * 29) % 70}%;width:${w}%;height:${w * 0.5}%;background:${i === 0 ? (k % 2 ? 'rgba(120,150,80,.35)' : 'rgba(200,170,110,.35)') : i === 1 ? 'rgba(255,255,255,.5)' : 'rgba(255,214,107,.18)'}`;
				if (i === 2) {
					b.style.width = b.style.height = `${0.25 + (k % 3) * 0.2}%`;
					b.style.borderRadius = '50%';
				}
				band.append(b);
			}
			const t = document.createElement('div');
			t.className = 'bt';
			t.style.top = '4%';
			t.textContent = ko ? p.ko : p.en;
			band.append(t);
			board.append(band);
		});
		const ttl = document.createElement('div');
		ttl.className = 'ttl';
		ttl.textContent = title;
		board.append(ttl);
		// the red thread through every stop in order
		const NS = 'http://www.w3.org/2000/svg';
		const svg = document.createElementNS(NS, 'svg');
		svg.setAttribute('class', 'thread');
		svg.setAttribute('viewBox', '0 0 100 100');
		svg.setAttribute('preserveAspectRatio', 'none');
		const path = document.createElementNS(NS, 'polyline');
		path.setAttribute('points', CHAPTERS.map((c) => `${SPOTS[c.id].x},${SPOTS[c.id].y}`).join(' '));
		path.setAttribute('fill', 'none');
		path.setAttribute('stroke', '#e3261c');
		path.setAttribute('stroke-width', '3');
		path.setAttribute('stroke-dasharray', '1.2 1.4');
		path.setAttribute('stroke-linecap', 'round');
		path.setAttribute('vector-effect', 'non-scaling-stroke');
		svg.append(path);
		board.append(svg);
		return { el, board, svg };
	};

	const nodes = (board: HTMLElement, ko: boolean, at: string, click: ((c: Chapter) => void) | null) => {
		let n = 0;
		for (const c of CHAPTERS) {
			if (c.kind !== 'dive') n++;
			const sp = SPOTS[c.id];
			const b = document.createElement('button');
			b.type = 'button';
			b.className = `node ${c.kind}${c.id === at ? ' here' : ''}`;
			b.style.left = `${sp.x}%`;
			b.style.top = `${sp.y}%`;
			b.title = ko ? c.ko : c.en;
			b.innerHTML = c.kind === 'level' ? `<span>${n}</span>` : `<span class="material-symbols-outlined" aria-hidden="true">${KIND_ICON[c.kind]}</span>`;
			if (click) b.onclick = () => click(c);
			else b.style.pointerEvents = 'none';
			board.append(b);
			const lab = document.createElement('div');
			lab.className = `lab${c.part === 3 ? ' dk' : ''}`;
			lab.style.left = `${sp.x}%`;
			lab.style.top = `${sp.y}%`;
			lab.innerHTML = `${ko ? c.ko : c.en}<small>${ko ? c.nation.ko : c.nation.en}</small>`;
			board.append(lab);
		}
	};

	const hero = (board: HTMLElement, id: string) => {
		const h = document.createElement('div');
		h.className = 'hero';
		h.innerHTML = FIGURE;
		const sp = SPOTS[id];
		h.style.left = `${sp.x}%`;
		h.style.top = `${sp.y}%`;
		board.append(h);
		return h;
	};

	const api: WorldMap = {
		get open() {
			return !!root;
		},
		choose(at, ko, pick, close) {
			api.hide();
			const m = build(at, ko, ko ? '강림의 길' : "Kangrim's road");
			nodes(m.board, ko, at, (c) => pick(c.id));
			hero(m.board, at);
			const x = document.createElement('button');
			x.className = 'close';
			x.textContent = '✕';
			x.onclick = close;
			m.board.append(x);
			m.el.onclick = (e) => {
				if (e.target === m.el) close();
			};
			host.append(m.el);
			root = m.el;
		},
		travel(from, to, ko, done) {
			api.hide();
			const m = build(from, ko, ko ? '강림의 길' : "Kangrim's road");
			nodes(m.board, ko, to, null);
			const h = hero(m.board, from);
			host.append(m.el);
			root = m.el;
			const a = SPOTS[from];
			const b = SPOTS[to];
			const T = 1500;
			const t0 = performance.now() + 450;
			const frame = (now: number) => {
				const u = Math.max(0, Math.min(1, (now - t0) / T));
				const e = u * u * (3 - 2 * u);
				// a hop along the thread: three little arcs
				const hop = Math.abs(Math.sin(u * Math.PI * 3)) * 3.2 * (u > 0 && u < 1 ? 1 : 0);
				h.style.left = `${a.x + (b.x - a.x) * e}%`;
				h.style.top = `${a.y + (b.y - a.y) * e - hop}%`;
				if (u >= 1 && now - t0 > T + 420) {
					timer = 0;
					done();
					return;
				}
				timer = requestAnimationFrame(frame);
			};
			timer = requestAnimationFrame(frame);
		},
		hide() {
			stop();
			root?.remove();
			root = null;
		}
	};
	return api;
}
