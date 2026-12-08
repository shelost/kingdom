import * as THREE from 'three';
import { rng } from './geo';
import type { RelicMats } from './relicModels';
import { relief } from './relicSurface';

/*
 * The patterned bricks of Oe-ri (외리 문양전), Buyeo: square bricks of grey fired clay pressed from a mould,
 * dug up in 1937 at a temple site in Gyuam-myeon. Seventh century, Buyeo National Museum. Two of the eight:
 *   산수문전 (山水文塼), the landscape: three tiers of rounded peaks with pines, rocks and water below,
 *     clouds above, a pavilion at the foot of the hills and a monk walking to it (Treasure 343).
 *   반룡문전 (蟠龍文塼), the coiled dragon: a dragon wound in a beaded roundel, its head turned back.
 * Each is about 29 cm a side and 4 cm thick, with a beaded border. The relief is real geometry: a fine
 * grid pushed out by a painted height map, with a normal map from the same paint for the fine lines.
 * The pictures are drawn after the bricks; every line of them is ours.
 */

const SIDE = 0.29;
const THICK = 0.04;
const RES = 768;

type Paint = (c: CanvasRenderingContext2D, w: number, h: number) => void;

function heightCanvas(paint: Paint): HTMLCanvasElement {
	const c = document.createElement('canvas');
	c.width = c.height = RES;
	const g = c.getContext('2d', { willReadFrequently: true })!;
	g.fillStyle = '#000';
	g.fillRect(0, 0, RES, RES);
	g.filter = 'blur(1.6px)';
	paint(g, RES, RES);
	g.filter = 'none';
	return c;
}

/** A face of `SIDE` square, `seg` cells a side, each vertex pushed toward +z by the height paint (white = `depth`). */
function displacedFace(hc: HTMLCanvasElement, depth: number, seg = 220): THREE.BufferGeometry {
	const geo = new THREE.PlaneGeometry(SIDE, SIDE, seg, seg);
	const data = hc.getContext('2d')!.getImageData(0, 0, RES, RES).data;
	const pos = geo.getAttribute('position') as THREE.BufferAttribute;
	const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
	for (let i = 0; i < pos.count; i++) {
		const px = Math.min(RES - 1, Math.round(uv.getX(i) * (RES - 1)));
		const py = Math.min(RES - 1, Math.round((1 - uv.getY(i)) * (RES - 1)));
		const v = data[(py * RES + px) * 4] / 255;
		pos.setZ(i, v * depth);
	}
	geo.computeVertexNormals();
	return geo;
}

function clay(mats: RelicMats, seed: number, hc: HTMLCanvasElement): THREE.MeshStandardMaterial {
	// grey reduction-fired clay: a little blue in the grey, soot and wear on the high spots
	const r = relief(mats.kit, 1024, 1024, {
		strength: 3.2,
		height: (g, w, h) => {
			g.drawImage(hc, 0, 0, w, h);
			const rand = rng(seed);
			for (let i = 0; i < 2600; i++) {
				g.fillStyle = `rgba(${rand() > 0.5 ? 255 : 0},${rand() > 0.5 ? 255 : 0},${rand() > 0.5 ? 255 : 0},0.06)`;
				g.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 3);
			}
		},
		color: (g, w, h) => {
			g.fillStyle = '#66686a';
			g.fillRect(0, 0, w, h);
			const rand = rng(seed + 3);
			for (let i = 0; i < 90; i++) {
				const x = rand() * w;
				const y = rand() * h;
				const rr = 20 + rand() * 120;
				const grd = g.createRadialGradient(x, y, 0, x, y, rr);
				const dark = rand() > 0.45;
				grd.addColorStop(0, dark ? 'rgba(58,60,62,0.28)' : 'rgba(176,170,156,0.22)');
				grd.addColorStop(1, 'rgba(0,0,0,0)');
				g.fillStyle = grd;
				g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
			}
			// the raised work is rubbed paler by thirteen centuries of handling
			g.globalAlpha = 0.12;
			g.globalCompositeOperation = 'screen';
			g.drawImage(hc, 0, 0, w, h);
			g.globalCompositeOperation = 'source-over';
			g.globalAlpha = 1;
		}
	});
	const m = new THREE.MeshStandardMaterial({ color: '#ffffff', map: r.map, normalMap: r.normal, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.93, metalness: 0 });
	m.userData.owned = true;
	return m;
}

/** The brick: its body, then the pressed face standing up, facing +z, foot on y = 0. */
function brick(mats: RelicMats, name: string, seed: number, paint: Paint): THREE.Group {
	const g = new THREE.Group();
	g.name = name;
	const hc = heightCanvas(paint);
	const face = clay(mats, seed, hc);
	const body = new THREE.Mesh(new THREE.BoxGeometry(SIDE, SIDE, THICK - 0.004), face);
	body.position.set(0, SIDE / 2, -(THICK - 0.004) / 2);
	body.castShadow = body.receiveShadow = true;
	g.add(body);
	const front = new THREE.Mesh(displacedFace(hc, 0.0065), face);
	front.position.set(0, SIDE / 2, 0);
	front.castShadow = front.receiveShadow = true;
	g.add(front);
	return g;
}

/** A beaded square border just inside the edge, and a plain raised frame outside it. */
function beadedFrame(c: CanvasRenderingContext2D, w: number, h: number, beads: boolean): void {
	c.strokeStyle = '#9a9a9a';
	c.lineWidth = w * 0.022;
	c.strokeRect(w * 0.02, h * 0.02, w * 0.96, h * 0.96);
	if (!beads) return;
	c.fillStyle = '#d8d8d8';
	const n = 34;
	for (let i = 0; i <= n; i++) {
		const t = 0.07 + (i / n) * 0.86;
		for (const [x, y] of [
			[t, 0.065],
			[t, 0.935],
			[0.065, t],
			[0.935, t]
		]) {
			c.beginPath();
			c.arc(x * w, y * h, w * 0.0085, 0, Math.PI * 2);
			c.fill();
		}
	}
}

/* ------------------------------------------------------------------ 산수문전, the landscape */

export function landscapeBrick(mats: RelicMats): THREE.Group {
	return brick(mats, 'crown-sansumunjeon', 343, (c, w, h) => {
		const rand = rng(343);
		beadedFrame(c, w, h, false);
		// one peak: a round-topped dome built of stacked scallops, each with a ridge line inside it,
		// the way the brick draws them; a pine or two on the crest
		const peak = (cx: number, base: number, pw: number, ph: number, tone: number) => {
			const g = Math.round(tone * 255);
			const lo = Math.round(tone * 0.55 * 255);
			// a dome: highest under the crest, falling away to the foot
			const grd = c.createRadialGradient(cx, base - ph * 0.62, 0, cx, base - ph * 0.62, Math.max(pw, ph) * 0.75);
			grd.addColorStop(0, `rgb(${g},${g},${g})`);
			grd.addColorStop(1, `rgb(${lo},${lo},${lo})`);
			c.fillStyle = grd;
			c.beginPath();
			c.moveTo(cx - pw / 2, base);
			c.bezierCurveTo(cx - pw / 2, base - ph * 0.7, cx - pw * 0.28, base - ph, cx, base - ph);
			c.bezierCurveTo(cx + pw * 0.28, base - ph, cx + pw / 2, base - ph * 0.7, cx + pw / 2, base);
			c.closePath();
			c.fill();
			// inner contour lines: darker grooves following the dome
			c.strokeStyle = `rgba(0,0,0,0.38)`;
			c.lineWidth = w * 0.0045;
			for (const k of [0.78, 0.56, 0.34]) {
				c.beginPath();
				c.moveTo(cx - (pw / 2) * k, base);
				c.bezierCurveTo(cx - (pw / 2) * k, base - ph * 0.7 * k, cx - pw * 0.28 * k, base - ph * k, cx, base - ph * k);
				c.bezierCurveTo(cx + pw * 0.28 * k, base - ph * k, cx + (pw / 2) * k, base - ph * 0.7 * k, cx + (pw / 2) * k, base);
				c.stroke();
			}
			// pines on the crest: a trunk and three tiers of needles
			const pines = pw > w * 0.12 ? 2 : 1;
			for (let p = 0; p < pines; p++) {
				const px = cx + (pines === 1 ? 0 : (p - 0.5) * pw * 0.32);
				const py = base - ph * (pines === 1 ? 1 : 0.94);
				const s = w * (0.018 + rand() * 0.006);
				c.fillStyle = '#ffffff';
				c.fillRect(px - s * 0.08, py - s * 2.2, s * 0.16, s * 2.2);
				for (let t = 0; t < 3; t++) {
					const ty = py - s * (0.7 + t * 0.6);
					const tw = s * (1.1 - t * 0.28);
					c.beginPath();
					c.moveTo(px - tw, ty + s * 0.25);
					c.lineTo(px, ty - s * 0.35);
					c.lineTo(px + tw, ty + s * 0.25);
					c.closePath();
					c.fill();
				}
			}
		};
		// three ranks of hills, back to front; the back ones fainter (lower relief)
		const ranks: [number, number, number, number][] = [
			[0.44, 0.15, 0.24, 0.6],
			[0.63, 0.17, 0.24, 0.75],
			[0.82, 0.19, 0.24, 0.9]
		];
		for (const [r, [by, pw, ph, tone]] of ranks.entries()) {
			for (let x = 0.12 + r * 0.04; x < 0.92; x += pw * 0.78) {
				// the middle peaks of each rank stand tallest
				const lift = 1 - Math.abs(x - 0.5) * 0.7 + (rand() - 0.5) * 0.15;
				const ww = pw * (0.85 + rand() * 0.3);
				peak((x + (rand() - 0.5) * 0.03) * w, by * h, ww * w, ph * lift * h, tone);
			}
		}
		// the pavilion at the foot of the hills, and the monk walking up to it
		c.fillStyle = '#ffffff';
		const hx = w * 0.3;
		const hy = h * 0.835;
		c.beginPath();
		c.moveTo(hx - w * 0.05, hy - h * 0.04);
		c.quadraticCurveTo(hx, hy - h * 0.065, hx + w * 0.05, hy - h * 0.04);
		c.lineTo(hx + w * 0.035, hy - h * 0.03);
		c.lineTo(hx - w * 0.035, hy - h * 0.03);
		c.closePath();
		c.fill();
		c.fillRect(hx - w * 0.028, hy - h * 0.03, w * 0.008, h * 0.035);
		c.fillRect(hx + w * 0.02, hy - h * 0.03, w * 0.008, h * 0.035);
		const mx = w * 0.42;
		const my = h * 0.855;
		c.beginPath();
		c.arc(mx, my - h * 0.035, w * 0.007, 0, Math.PI * 2);
		c.fill();
		c.beginPath();
		c.moveTo(mx - w * 0.008, my - h * 0.028);
		c.lineTo(mx + w * 0.008, my - h * 0.028);
		c.lineTo(mx + w * 0.012, my);
		c.lineTo(mx - w * 0.012, my);
		c.closePath();
		c.fill();
		// rocks and water along the bottom: rounded stones, and ripples between them
		for (let i = 0; i < 9; i++) {
			const x = (0.1 + i * 0.1 + (rand() - 0.5) * 0.03) * w;
			const y = (0.885 + (rand() - 0.5) * 0.015) * h;
			const g = 190 + Math.round(rand() * 50);
			c.fillStyle = `rgb(${g},${g},${g})`;
			c.beginPath();
			c.ellipse(x, y, w * (0.03 + rand() * 0.015), h * (0.022 + rand() * 0.01), 0, Math.PI, 0);
			c.fill();
		}
		c.strokeStyle = '#7a7a7a';
		c.lineWidth = w * 0.004;
		for (let r = 0; r < 3; r++) {
			c.beginPath();
			for (let x = 0.07; x <= 0.93; x += 0.01) {
				const y = (0.905 + r * 0.016) * h + Math.sin(x * 60 + r) * h * 0.004;
				if (x === 0.07) c.moveTo(x * w, y);
				else c.lineTo(x * w, y);
			}
			c.stroke();
		}
		// clouds across the top: hooked scrolls
		c.strokeStyle = '#c8c8c8';
		c.lineWidth = w * 0.012;
		c.lineCap = 'round';
		for (let i = 0; i < 6; i++) {
			const x = (0.14 + i * 0.145) * w;
			const y = (0.085 + (i % 2) * 0.03) * h;
			c.beginPath();
			c.arc(x, y, w * 0.02, Math.PI * 0.2, Math.PI * 1.7);
			c.stroke();
			c.beginPath();
			c.moveTo(x + w * 0.02, y);
			c.quadraticCurveTo(x + w * 0.06, y + h * 0.02, x + w * 0.09, y - h * 0.005);
			c.stroke();
		}
	});
}

/* ------------------------------------------------------------------ 반룡문전, the coiled dragon */

export function dragonBrick(mats: RelicMats): THREE.Group {
	return brick(mats, 'crown-banryongmunjeon', 660, (c, w, h) => {
		beadedFrame(c, w, h, false);
		const cx = w / 2;
		const cy = h / 2;
		const R = w * 0.4;
		// the roundel: a raised ring, a ring of pearls inside it, and a quarter-roundel of pearls in each corner
		c.strokeStyle = '#a8a8a8';
		c.lineWidth = w * 0.016;
		c.beginPath();
		c.arc(cx, cy, R, 0, Math.PI * 2);
		c.stroke();
		c.fillStyle = '#e0e0e0';
		for (let i = 0; i < 48; i++) {
			const a = (i / 48) * Math.PI * 2;
			c.beginPath();
			c.arc(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9, w * 0.011, 0, Math.PI * 2);
			c.fill();
		}
		// each corner's arc of pearls faces into the brick: corner (x, y) and the quarter of angles that points inward
		for (const [qx, qy, a0] of [
			[0, 0, 0],
			[w, 0, Math.PI / 2],
			[w, h, Math.PI],
			[0, h, -Math.PI / 2]
		]) {
			for (let i = 1; i <= 7; i++) {
				const a = a0 + (i / 8) * (Math.PI / 2);
				c.beginPath();
				c.arc(qx + Math.cos(a) * w * 0.15, qy + Math.sin(a) * w * 0.15, w * 0.009, 0, Math.PI * 2);
				c.fill();
			}
		}
		// the body: a thick serpentine coil round the centre, tapering to the tail
		const body: [number, number, number][] = [];
		for (let i = 0; i <= 120; i++) {
			const t = i / 120;
			const a = -Math.PI * 0.6 + t * Math.PI * 2.1;
			const r = R * (0.58 - 0.3 * t) + Math.sin(t * Math.PI * 5) * R * 0.04;
			body.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, w * (0.105 - 0.085 * t)]);
		}
		c.lineCap = 'round';
		c.lineJoin = 'round';
		for (let i = 1; i < body.length; i++) {
			const [x0, y0, t0] = body[i - 1];
			const [x1, y1] = body[i];
			c.strokeStyle = '#f2f2f2';
			c.lineWidth = t0;
			c.beginPath();
			c.moveTo(x0, y0);
			c.lineTo(x1, y1);
			c.stroke();
		}
		// scales: short grooves across the body
		c.strokeStyle = 'rgba(0,0,0,0.42)';
		c.lineWidth = w * 0.004;
		for (let i = 2; i < body.length - 2; i += 3) {
			const [x0, y0] = body[i - 1];
			const [x1, y1, t] = body[i + 1];
			const dx = x1 - x0;
			const dy = y1 - y0;
			const L = Math.hypot(dx, dy) || 1;
			const nx = -dy / L;
			const ny = dx / L;
			const [x, y] = body[i];
			c.beginPath();
			c.moveTo(x + nx * t * 0.35, y + ny * t * 0.35);
			c.quadraticCurveTo(x + (dx / L) * t * 0.25, y + (dy / L) * t * 0.25, x - nx * t * 0.35, y - ny * t * 0.35);
			c.stroke();
		}
		// the head, turned back over the coil: a long snout, open jaw, a horn and a mane streaming back
		const [hx0, hy0] = body[0];
		c.fillStyle = '#ffffff';
		c.save();
		c.translate(hx0, hy0);
		c.rotate(-Math.PI * 0.15);
		c.beginPath();
		c.ellipse(0, 0, w * 0.065, w * 0.05, 0, 0, Math.PI * 2);
		c.fill();
		c.beginPath();
		c.moveTo(w * 0.02, -w * 0.02);
		c.lineTo(w * 0.11, -w * 0.03);
		c.lineTo(w * 0.1, -w * 0.006);
		c.lineTo(w * 0.03, w * 0.0);
		c.closePath();
		c.fill();
		c.beginPath();
		c.moveTo(w * 0.03, w * 0.01);
		c.lineTo(w * 0.095, w * 0.03);
		c.lineTo(w * 0.085, w * 0.042);
		c.lineTo(w * 0.02, w * 0.03);
		c.closePath();
		c.fill();
		c.fillStyle = '#000';
		c.beginPath();
		c.arc(w * 0.02, -w * 0.012, w * 0.006, 0, Math.PI * 2);
		c.fill();
		c.strokeStyle = '#ffffff';
		c.lineWidth = w * 0.008;
		c.beginPath();
		c.moveTo(-w * 0.01, -w * 0.03);
		c.quadraticCurveTo(-w * 0.03, -w * 0.08, -w * 0.07, -w * 0.09);
		c.stroke();
		for (let k = 0; k < 4; k++) {
			c.beginPath();
			c.moveTo(-w * 0.03, -w * 0.01 + k * w * 0.012);
			c.quadraticCurveTo(-w * 0.07, -w * 0.02 + k * w * 0.02, -w * 0.1, -w * 0.005 + k * w * 0.028);
			c.stroke();
		}
		c.restore();
		// four legs flung out from the coil, three claws each, with flames streaming from the elbows
		c.strokeStyle = '#eeeeee';
		for (const t of [0.12, 0.3, 0.55, 0.74]) {
			const i = Math.round(t * 120);
			const [x, y, th] = body[i];
			const a = Math.atan2(y - cy, x - cx) + 0.5;
			const ex = x + Math.cos(a) * R * 0.32;
			const ey = y + Math.sin(a) * R * 0.32;
			c.lineWidth = th * 0.6;
			c.beginPath();
			c.moveTo(x, y);
			c.quadraticCurveTo(x + Math.cos(a - 0.6) * R * 0.2, y + Math.sin(a - 0.6) * R * 0.2, ex, ey);
			c.stroke();
			c.lineWidth = w * 0.006;
			for (const q of [-0.6, 0, 0.6]) {
				c.beginPath();
				c.moveTo(ex, ey);
				c.lineTo(ex + Math.cos(a + q) * w * 0.028, ey + Math.sin(a + q) * w * 0.028);
				c.stroke();
			}
			c.lineWidth = w * 0.007;
			const mx = (x + ex) / 2;
			const my = (y + ey) / 2;
			for (const q of [-1, 1]) {
				c.beginPath();
				c.moveTo(mx, my);
				c.quadraticCurveTo(mx + Math.cos(a + Math.PI + q * 0.6) * w * 0.03, my + Math.sin(a + Math.PI + q * 0.6) * w * 0.03, mx + Math.cos(a + Math.PI + q * 0.3) * w * 0.06, my + Math.sin(a + Math.PI + q * 0.3) * w * 0.06);
				c.stroke();
			}
		}
	});
}
