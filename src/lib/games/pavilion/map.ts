import { COURTS, BRIDGE, type World } from './crowd';
import type { CourtId } from './gods';

/**
 * The round map in the corner: the islet north-up, the three waters where they come in, the pavilion,
 * the gods still to greet (a dot in their court's colour; a ring once greeted), the servants, and you.
 * A tap on it opens the places. No three.js: it draws the world's own numbers on a canvas.
 */

export type IsletMap = {
	el: HTMLElement;
	draw(w: World, who: string, camYaw: number): void;
	/** Where it sits: below the shell's top bar, its size by the screen. */
	place(top: number, size: number): void;
	show(on: boolean): void;
	/** Its name for a screen reader, in the site's language. */
	name(text: string): void;
	dispose(): void;
};

/** How many metres from the pavilion the map's edge stands for. */
const SPAN = 66;
/** Where the three waters come in, as angles round the islet (the stage's rivers). */
const WATERS: [number, string][] = [
	[Math.atan2(10, 250), '#3f9c86'],
	[Math.atan2(-178, -178), '#1d3a5c'],
	[Math.atan2(136, -212), '#d07ea6']
];

export function makeIsletMap(parent: HTMLElement, onTap: () => void, label: string): IsletMap {
	const el = document.createElement('button');
	el.type = 'button';
	el.className = 'pv-map';
	el.setAttribute('aria-label', label);
	const cv = document.createElement('canvas');
	el.appendChild(cv);
	parent.appendChild(el);
	el.addEventListener('click', onTap);
	const g = cv.getContext('2d')!;
	let px = 0;
	let dpr = 1;

	return {
		el,
		place(top, size) {
			el.style.top = `${top}px`;
			el.style.width = el.style.height = `${size}px`;
			dpr = Math.min(2, window.devicePixelRatio || 1);
			const n = Math.round(size * dpr);
			if (cv.width !== n) cv.width = cv.height = n;
			px = n;
		},
		show(on) {
			el.style.display = on ? '' : 'none';
		},
		name(text) {
			el.setAttribute('aria-label', text);
		},
		draw(w, who, camYaw) {
			if (!px) return;
			const r = px / 2;
			const k = r / SPAN;
			const X = (x: number) => r + x * k;
			const Y = (z: number) => r + z * k;
			g.clearRect(0, 0, px, px);
			g.save();
			g.beginPath();
			g.arc(r, r, r - 1, 0, Math.PI * 2);
			g.clip();
			// the pool, and the three waters coming in
			g.fillStyle = '#4a4e86';
			g.fillRect(0, 0, px, px);
			for (const [a, c] of WATERS) {
				g.strokeStyle = c;
				g.lineWidth = 15 * k * 2;
				g.beginPath();
				g.moveTo(X(Math.cos(a) * 52), Y(Math.sin(a) * 52));
				g.lineTo(X(Math.cos(a) * 90), Y(Math.sin(a) * 90));
				g.stroke();
			}
			// the islet
			g.fillStyle = '#d9d1bb';
			g.beginPath();
			g.arc(r, r, 51 * k, 0, Math.PI * 2);
			g.fill();
			// the bridge
			g.strokeStyle = '#b5452f';
			g.lineWidth = Math.max(1.5, 3 * k);
			g.beginPath();
			g.moveTo(X(46), Y(0));
			g.lineTo(X(Math.min(BRIDGE.x1, SPAN + 4)), Y(0));
			g.stroke();
			// the pavilion
			g.fillStyle = '#7d3b2c';
			g.fillRect(X(-6.7), Y(-6.7), 13.4 * k, 13.4 * k);
			// the servants
			const me = w.people.find((p) => p.id === who);
			for (const p of w.people) {
				if (p === me) continue;
				dot(X(p.x), Y(p.z), Math.max(1.6, 1.1 * k * 2), COURTS[p.court].colour, p.court === 'dead');
			}
			// the gods: a dot until greeted, a ring after
			for (const s of w.gods) {
				const c = COURTS[s.god.court as CourtId].colour;
				const done = !!me?.greeted.includes(s.id);
				g.beginPath();
				g.arc(X(s.x), Y(s.z), Math.max(2.4, 1.5 * k * 2), 0, Math.PI * 2);
				if (done) {
					g.strokeStyle = c;
					g.lineWidth = 1.2 * dpr;
					g.stroke();
				} else {
					g.fillStyle = c;
					g.fill();
					g.strokeStyle = 'rgba(0,0,0,0.55)';
					g.lineWidth = 0.8 * dpr;
					g.stroke();
				}
			}
			// you, and which way the camera looks
			if (me) {
				const x = X(me.x);
				const y = Y(me.z);
				const fx = -Math.sin(camYaw);
				const fz = -Math.cos(camYaw);
				g.fillStyle = 'rgba(255,255,255,0.16)';
				g.beginPath();
				g.moveTo(x, y);
				const a = Math.atan2(fz, fx);
				g.arc(x, y, 22 * dpr, a - 0.5, a + 0.5);
				g.closePath();
				g.fill();
				const ya = Math.atan2(Math.cos(me.yaw), Math.sin(me.yaw));
				const s = 5 * dpr;
				g.fillStyle = '#ffffff';
				g.strokeStyle = '#111';
				g.lineWidth = 1 * dpr;
				g.beginPath();
				g.moveTo(x + Math.cos(ya) * s * 1.4, y + Math.sin(ya) * s * 1.4);
				g.lineTo(x + Math.cos(ya + 2.4) * s, y + Math.sin(ya + 2.4) * s);
				g.lineTo(x + Math.cos(ya - 2.4) * s, y + Math.sin(ya - 2.4) * s);
				g.closePath();
				g.fill();
				g.stroke();
			}
			g.restore();
			g.strokeStyle = 'rgba(255,255,255,0.55)';
			g.lineWidth = 1.5 * dpr;
			g.beginPath();
			g.arc(r, r, r - 1, 0, Math.PI * 2);
			g.stroke();

			function dot(x: number, y: number, s: number, c: string, dark: boolean) {
				g.beginPath();
				g.arc(x, y, s, 0, Math.PI * 2);
				g.fillStyle = dark ? '#0d0d10' : c;
				g.fill();
				if (dark) {
					g.strokeStyle = c;
					g.lineWidth = 0.8 * dpr;
					g.stroke();
				}
			}
		},
		dispose() {
			el.removeEventListener('click', onTap);
			el.remove();
		}
	};
}
