import type { GameContext, Text } from '../core/types';
import type { SideView } from '../world/sideon';
import { TALL, type Bout } from './rules';

/**
 * The fight's own HUD, drawn in the game's overlay: a plate for each fighter (name, the damage that
 * decides how far a blow throws him, his lives, his guard), and a marker at the edge of the screen
 * pointing to a fighter the camera has lost. It sets its own colours, so it reads on the site's
 * light theme and its dark one alike.
 */

export type Plates = {
	update(b: Bout, view: SideView, w: number, h: number, dt: number): void;
	/** He was struck: the plate jolts. */
	hit(slot: number): void;
	show(on: boolean): void;
	dispose(): void;
};

const CSS = `
.bw{position:absolute;inset:0;pointer-events:none;font-family:system-ui,-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;color:#fff}
.bw-plate{position:absolute;top:calc(4.3rem + env(safe-area-inset-top,0px));display:grid;grid-template-columns:auto auto;grid-template-rows:auto auto auto;column-gap:.6rem;align-items:end;min-width:9.5rem;padding:.4rem .75rem .45rem;border-radius:.7rem;background:rgba(14,12,20,.62);box-shadow:0 2px 10px rgba(0,0,0,.35);border-top:3px solid var(--c);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);transition:transform .05s}
.bw-plate.p0{left:.8rem}
.bw-plate.p1{right:.8rem;text-align:right}
.bw-plate.hit{transform:translate(2px,3px) rotate(-1deg)}
.bw-name{grid-column:1/3;font-size:.78rem;font-weight:600;letter-spacing:.01em;opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:12rem}
.bw-tag{display:inline-block;margin-right:.35rem;padding:0 .3rem;border-radius:.3rem;background:var(--c);color:#16121c;font-size:.66rem;font-weight:800}
.p1 .bw-tag{margin:0 0 0 .35rem}
.bw-pct{font-size:2.05rem;font-weight:800;line-height:1;font-variant-numeric:tabular-nums;text-shadow:0 2px 0 rgba(0,0,0,.45);color:var(--d,#fff)}
.bw-pct small{font-size:.55em;margin-left:.06em;opacity:.85}
.bw-pips{display:flex;gap:.28rem;padding-bottom:.35rem}
.p1 .bw-pips{justify-content:flex-end}
.p1 .bw-pct{order:2}
.p1 .bw-pips{order:1}
.bw-pips i{width:.62rem;height:.62rem;border-radius:50%;background:var(--c);box-shadow:0 0 0 1.5px rgba(255,255,255,.65)}
.bw-pips i.gone{background:transparent;box-shadow:0 0 0 1.5px rgba(255,255,255,.3)}
.bw-guard{grid-column:1/3;order:3;height:3px;margin-top:.3rem;border-radius:2px;background:rgba(255,255,255,.16);overflow:hidden}
.bw-guard i{display:block;height:100%;width:100%;background:var(--c);transform-origin:left;transition:transform .08s}
.p1 .bw-guard i{transform-origin:right}
.bw-mark{position:absolute;width:2.4rem;height:2.4rem;margin:-1.2rem 0 0 -1.2rem;display:none;place-items:center;border-radius:50%;background:rgba(14,12,20,.72);border:2px solid var(--c);font-size:.66rem;font-weight:800;color:#fff}
.bw-mark b{position:absolute;left:50%;top:50%;width:0;height:0;margin:-.4rem 0 0 1.25rem;border-top:.4rem solid transparent;border-bottom:.4rem solid transparent;border-left:.55rem solid var(--c);transform-origin:-1.25rem .4rem}
@media (max-width:560px),(max-height:460px){
.bw-plate{top:calc(3.7rem + env(safe-area-inset-top,0px));min-width:0;padding:.28rem .55rem .32rem;column-gap:.45rem}
.bw-plate.p0{left:.5rem}.bw-plate.p1{right:.5rem}
.bw-name{font-size:.68rem;max-width:8.5rem}
.bw-pct{font-size:1.55rem}
.bw-pips i{width:.5rem;height:.5rem}
}
`;

/** White at nothing, then amber, orange, and a deep red past a hundred and fifty. */
function heat(d: number): string {
	const stops: [number, number, number, number][] = [
		[0, 255, 255, 255],
		[50, 255, 226, 140],
		[100, 255, 150, 70],
		[150, 232, 72, 48],
		[220, 170, 30, 40]
	];
	let i = 0;
	while (i < stops.length - 2 && d > stops[i + 1][0]) i++;
	const [d0, r0, g0, b0] = stops[i];
	const [d1, r1, g1, b1] = stops[i + 1];
	const k = Math.max(0, Math.min(1, (d - d0) / (d1 - d0)));
	return `rgb(${Math.round(r0 + (r1 - r0) * k)},${Math.round(g0 + (g1 - g0) * k)},${Math.round(b0 + (b1 - b0) * k)})`;
}

export function makePlates(ctx: GameContext, names: [Text, Text], tints: [string, string], tags: [Text, Text]): Plates {
	const root = document.createElement('div');
	root.className = 'bw';
	const style = document.createElement('style');
	style.textContent = CSS;
	root.appendChild(style);

	type Slot = { plate: HTMLElement; pct: HTMLElement; pips: HTMLElement[]; guard: HTMLElement; mark: HTMLElement; arrow: HTMLElement; words: HTMLElement[]; shown: number; lives: number; g: number; hitT: number; on: boolean };
	const slots: Slot[] = [0, 1].map((i) => {
		const plate = document.createElement('div');
		plate.className = `bw-plate p${i}`;
		plate.style.setProperty('--c', tints[i]);
		const name = document.createElement('div');
		name.className = 'bw-name';
		const tag = document.createElement('span');
		tag.className = 'bw-tag';
		const nm = document.createElement('span');
		if (i === 0) name.append(tag, nm);
		else name.append(nm, tag);
		const pct = document.createElement('div');
		pct.className = 'bw-pct';
		pct.innerHTML = '0<small>%</small>';
		const pipBox = document.createElement('div');
		pipBox.className = 'bw-pips';
		const pips: HTMLElement[] = [];
		for (let k = 0; k < 3; k++) {
			const p = document.createElement('i');
			pipBox.appendChild(p);
			pips.push(p);
		}
		const guardBox = document.createElement('div');
		guardBox.className = 'bw-guard';
		const guard = document.createElement('i');
		guardBox.appendChild(guard);
		plate.append(name, pct, pipBox, guardBox);
		const mark = document.createElement('div');
		mark.className = 'bw-mark';
		mark.style.setProperty('--c', tints[i]);
		const arrow = document.createElement('b');
		const label = document.createElement('span');
		mark.append(arrow, label);
		root.append(plate, mark);
		return { plate, pct, pips, guard, mark, arrow, words: [nm, tag, label], shown: -1, lives: -1, g: -1, hitT: 0, on: false };
	});
	// the words follow the site's language, even when it is changed in the middle of a bout
	let lang = '';
	const say = () => {
		lang = ctx.lang();
		slots.forEach((s, i) => {
			s.words[0].textContent = ctx.t(names[i].en, names[i].ko);
			s.words[1].textContent = s.words[2].textContent = ctx.t(tags[i].en, tags[i].ko);
		});
	};
	say();
	ctx.overlay.appendChild(root);

	return {
		update(b, view, w, h, dt) {
			if (ctx.lang() !== lang) say();
			for (let i = 0; i < 2; i++) {
				const s = slots[i];
				const f = b.f[i];
				const d = Math.round(f.damage);
				if (d !== s.shown) {
					s.shown = d;
					s.pct.firstChild!.textContent = String(d);
					s.pct.style.setProperty('--d', heat(d));
				}
				if (f.lives !== s.lives) {
					s.lives = f.lives;
					s.pips.forEach((p, k) => p.classList.toggle('gone', k >= f.lives));
				}
				const g = Math.round(f.guard * 50) / 50;
				if (g !== s.g) {
					s.g = g;
					s.guard.style.transform = `scaleX(${g})`;
				}
				if (s.hitT > 0) {
					s.hitT -= dt;
					if (s.hitT <= 0) s.plate.classList.remove('hit');
				}

				// lost from view: a marker at the edge, pointing his way
				const alive = f.state !== 'dead' && f.state !== 'out';
				const cx = f.x;
				const cy = f.y + TALL * 0.55;
				const off = alive && (cx < view.left || cx > view.right || cy < view.bottom || cy > view.top);
				if (off !== s.on) {
					s.on = off;
					s.mark.style.display = off ? 'grid' : 'none';
				}
				if (off) {
					const sx = ((cx - view.left) / (view.right - view.left)) * w;
					const sy = ((view.top - cy) / (view.top - view.bottom)) * h;
					const m = 30;
					const px = Math.max(m, Math.min(w - m, sx));
					const py = Math.max(m + 56, Math.min(h - m, sy));
					s.mark.style.left = `${px}px`;
					s.mark.style.top = `${py}px`;
					s.arrow.style.transform = `rotate(${Math.atan2(sy - py, sx - px)}rad)`;
				}
			}
		},
		hit(slot) {
			const s = slots[slot];
			s.hitT = 0.16;
			s.plate.classList.add('hit');
		},
		show(on) {
			root.style.display = on ? '' : 'none';
		},
		dispose() {
			root.remove();
		}
	};
}
