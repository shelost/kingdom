import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { cached } from './attireCloth';
import { chased, relief } from './relicSurface';
import { rod, stamp, turned, type Forge, type Spot } from './helmKit';

/**
 * The beast faces of Tang armour, and the masks of its generals, sculpted in code.
 *
 * A Tang general's armour (明光甲) as the tomb guardians of the 7th and 8th centuries show it has a
 * beast's head at each shoulder, the upper arm coming out of its jaws (吞肩), and a lion's face over
 * the belly where the belt crosses (獸面). Both are a face in relief: a dome, heavy brows drawn down
 * to the nose, bulging eyes, a broad snout, an open mouth with fangs, and for the lion a mane of
 * curls. The mask (面甲) is the same face hammered to fit a man's, with the eyes cut through.
 *
 * The beast heads are RECORD (the tomb figures); the masks over the generals' faces are INVENTION,
 * after present-day reconstructions: no Tang mask of this kind has been found.
 */

/** `flat` is no face at all: a plain sheet laid the same way (the mail of a mask). */
export type FaceKind = 'lion' | 'demon' | 'flat';

/** Where the features fall, in the face's own square: x and y from -1 to 1, y up. */
export type Anchors = { eyeX: number; eyeY: number; mouthY: number };

const LION: Anchors = { eyeX: 0.36, eyeY: 0.3, mouthY: -0.5 };

const g = (d2: number) => Math.exp(-d2);
const smooth = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/**
 * The height of a snarling face over its own plane at (x, y), in the same units as x (a face two
 * units wide), and whether the point is cut through (the eye holes of a mask).
 */
export function faceRelief(kind: FaceKind, x: number, y: number, A: Anchors = LION): { h: number; cut: boolean } {
	if (kind === 'flat') return { h: 0, cut: false };
	const ax = Math.abs(x);
	const lion = kind === 'lion';
	let h = 0.2 * Math.max(0, 1 - 0.5 * x * x - 0.32 * y * y);
	let cut = false;
	// the brows: heavy ridges, low at the nose and lifted outward, a scowl
	const browY = A.eyeY + 0.17 + 0.3 * (ax - 0.12);
	const browW = smooth(0.02, 0.16, ax) * (1 - smooth(0.62, 0.9, ax));
	h += (lion ? 0.15 : 0.13) * browW * g(Math.pow((y - browY) / 0.075, 2)) * (1 + 0.18 * Math.sin(ax * 34));
	// a furrow between them
	h -= 0.04 * g(Math.pow(x / 0.06, 2) + Math.pow((y - A.eyeY - 0.1) / 0.12, 2));
	// the eyes
	const ey = (y - A.eyeY - (lion ? 0 : 0.18 * (ax - A.eyeX))) / (lion ? 0.12 : 0.075);
	const ex = (ax - A.eyeX) / (lion ? 0.15 : 0.15);
	const e2 = ex * ex + ey * ey;
	if (lion) {
		h -= 0.05 * g(e2 / 2.2);
		if (e2 < 1) h += 0.13 * Math.sqrt(1 - e2);
	} else {
		if (e2 < 1) cut = true;
		h += 0.05 * g(Math.pow((Math.sqrt(e2) - 1.25) / 0.35, 2));
	}
	// the nose: a ridge down from the brows to a broad snout, with flared nostrils
	const noseY = (A.eyeY + A.mouthY) / 2 - 0.04;
	if (y < A.eyeY + 0.05 && y > noseY) h += 0.09 * g(Math.pow(x / 0.11, 2));
	const nw = lion ? 0.36 : 0.26;
	h += 0.2 * g(Math.pow(x / nw, 2) + Math.pow((y - noseY) / 0.17, 2));
	h -= 0.09 * g(Math.pow((ax - nw * 0.45) / 0.07, 2) + Math.pow((y - noseY + 0.07) / 0.05, 2));
	if (lion) h += 0.025 * Math.sin((y - noseY) * 46) * g(Math.pow(x / 0.12, 2)) * smooth(noseY, noseY + 0.1, y) * (1 - smooth(A.eyeY - 0.05, A.eyeY + 0.05, y));
	// the cheeks, and the lion's whisker pads over the lip
	h += 0.08 * g(Math.pow((ax - 0.58) / 0.22, 2) + Math.pow((y - noseY) / 0.24, 2));
	if (lion) h += 0.08 * g(Math.pow((ax - 0.24) / 0.18, 2) + Math.pow((y - A.mouthY - 0.21) / 0.11, 2));
	// the mouth, open in a snarl: a hollow ringed by a curled lip
	const mw = lion ? 0.62 : 0.5;
	const m2 = Math.pow(x / mw, 2) + Math.pow((y - A.mouthY) / (lion ? 0.16 : 0.13), 2);
	if (m2 < 1) h -= 0.17 * (1 - m2);
	h += 0.07 * g(Math.pow((Math.sqrt(m2) - 1.05) / 0.16, 2));
	// a demon's beard, a lion's mane: flames running out from the face
	const r = Math.hypot(x, y * 0.95);
	if (lion) {
		const th = Math.atan2(y, x);
		h += 0.09 * Math.pow(Math.max(0, Math.cos(th * 16)), 1.5) * smooth(0.8, 0.98, r);
		h += 0.04 * smooth(0.78, 0.92, r);
	} else if (y < A.mouthY - 0.18) h += 0.04 * Math.pow(Math.max(0, Math.cos(x * 16)), 2) * smooth(A.mouthY - 0.18, A.mouthY - 0.4, y);
	// it settles onto what it lies on at its edge
	h *= 1 - smooth(lion ? 1.0 : 0.94, lion ? 1.12 : 1.06, Math.max(r * (lion ? 1 : 0), lion ? 0 : Math.max(ax, Math.abs(y))));
	return { h, cut };
}

/** Where a point of the face lies in space: x, y in the face's square, `h` its height in metres. */
export type Place = (x: number, y: number, h: number) => THREE.Vector3;

/**
 * A face over a grid, placed by `place`: the quads outside `inside` and those touching a cut are left
 * out. `facing` says which way the worked side looks.
 */
export function faceSheet(kind: FaceKind, place: Place, scale: number, facing: THREE.Vector3, o: { n?: number; inside?: (x: number, y: number) => boolean; A?: Anchors; uv?: number } = {}): THREE.BufferGeometry {
	const n = o.n ?? 44;
	const W = n + 1;
	const pos = new Float32Array(W * W * 3);
	const uv = new Float32Array(W * W * 2);
	const cut: boolean[] = [];
	const ins: boolean[] = [];
	for (let j = 0; j <= n; j++)
		for (let i = 0; i <= n; i++) {
			const x = -1 + (2 * i) / n;
			const y = -1 + (2 * j) / n;
			const f = faceRelief(kind, x, y, o.A);
			const p = place(x, y, f.h * scale);
			const k = j * W + i;
			pos.set([p.x, p.y, p.z], k * 3);
			uv.set([(i / n) * (o.uv ?? 1), (j / n) * (o.uv ?? 1)], k * 2);
			cut.push(f.cut);
			ins.push(o.inside ? o.inside(x, y) : true);
		}
	const idx: number[] = [];
	for (let j = 0; j < n; j++)
		for (let i = 0; i < n; i++) {
			const a = j * W + i;
			const q = [a, a + 1, a + W, a + W + 1];
			if (q.some((k) => cut[k] || !ins[k])) continue;
			idx.push(a, a + 1, a + W + 1, a, a + W + 1, a + W);
		}
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	geo.setIndex(idx);
	geo.computeVertexNormals();
	// turn it to face the way it should, judged at the middle
	const mid = ((n >> 1) * W + (n >> 1)) * 3;
	const nor = geo.attributes.normal.array as Float32Array;
	if (nor[mid] * facing.x + nor[mid + 1] * facing.y + nor[mid + 2] * facing.z < 0) {
		for (let t = 0; t < idx.length; t += 3) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]];
		geo.setIndex(idx);
		geo.computeVertexNormals();
	}
	return geo;
}

/** A frame to lay a face on: its middle, across (the face's own left to right as one looks at it), up, and out. */
export type Frame = { at: THREE.Vector3; right: THREE.Vector3; up: THREE.Vector3; out: THREE.Vector3 };

export function frame(at: THREE.Vector3, out: THREE.Vector3, upHint: THREE.Vector3): Frame {
	const o = out.clone().normalize();
	const right = new THREE.Vector3().crossVectors(upHint, o).normalize();
	const up = new THREE.Vector3().crossVectors(o, right).normalize();
	return { at: at.clone(), right, up, out: o };
}

/**
 * A beast's head in relief, laid on a frame: a lion's face with a mane, gilt balls for eyes, fangs
 * in its open mouth. `w` is its width; `curve` bends it round what it lies on (metres back at the edges).
 */
export function beastHead(F: Forge, m: RelicMats, metal: THREE.Material, fr: Frame, w: number, o: { curve?: number; eyes?: THREE.Material; teeth?: THREE.Material } = {}): void {
	const hw = w / 2;
	const curve = o.curve ?? w * 0.18;
	const place: Place = (x, y, h) =>
		fr.at
			.clone()
			.addScaledVector(fr.right, x * hw)
			.addScaledVector(fr.up, y * hw)
			.addScaledVector(fr.out, h - curve * (x * x * 0.8 + y * y * 0.3));
	F.add(metal, faceSheet('lion', place, hw, fr.out, { inside: (x, y) => Math.hypot(x, y * 0.95) <= 1.1 }));
	const lift = (x: number, y: number, d = 0) => place(x, y, faceRelief('lion', x, y).h * hw + d);
	// eyes: a gilt ball in each socket
	const eye = o.eyes ?? m.gold;
	F.add(eye, stamp('ball', [-1, 1].map((s) => ({ p: lift(s * LION.eyeX, LION.eyeY, -0.002), n: fr.out })), [hw * 0.11, hw * 0.11, hw * 0.11]));
	// fangs: two down from the upper lip, two up from the lower, and a row of teeth between
	const tooth = o.teeth ?? metal;
	for (const s of [-1, 1]) {
		const top = lift(s * 0.32, LION.mouthY + 0.13, -0.004);
		F.add(tooth, turned([[hw * 0.07, 0], [hw * 0.055, hw * 0.08], [hw * 0.002, hw * 0.2]], { at: top, axis: fr.up.clone().multiplyScalar(-1).addScaledVector(fr.out, 0.35), seg: 8 }));
		const bot = lift(s * 0.44, LION.mouthY - 0.13, -0.004);
		F.add(tooth, turned([[hw * 0.06, 0], [hw * 0.045, hw * 0.06], [hw * 0.002, hw * 0.15]], { at: bot, axis: fr.up.clone().addScaledVector(fr.out, 0.35), seg: 8 }));
	}
	const row: Spot[] = [];
	for (let i = -3; i <= 3; i++) row.push({ p: lift(i * 0.065, LION.mouthY + 0.1, -0.006), n: fr.out, up: fr.up });
	F.add(tooth, stamp('box', row, [hw * 0.05, hw * 0.05, hw * 0.07]));
	// a curl at each side of the mane
	for (const s of [-1, 1]) {
		const pts: THREE.Vector3[] = [];
		for (let i = 0; i <= 30; i++) {
			const t = i / 30;
			const r = 0.03 + t * 0.15;
			const th = t * Math.PI * 2.6;
			pts.push(lift(s * (0.86 - Math.cos(th) * r * 0.9), -0.62 + Math.sin(th) * r, hw * 0.02));
		}
		F.add(metal, rod(pts, hw * 0.035, { radial: 5 }));
	}
}

/** Mail: rings of wire, each through four others, close enough that the gaps are dark. */
export function mailMetal(m: RelicMats, look: 'steel' | 'gilt' | 'black'): THREE.MeshPhysicalMaterial {
	return cached(m, `mail:${look}`, () => {
		const ring = (gfx: CanvasRenderingContext2D, w: number, h: number, fill: (k: number) => string | CanvasGradient, line: number) => {
			const R = w / 4;
			for (let row = -1; row <= 4; row++)
				for (let col = -1; col <= 3; col++) {
					const cx = col * (w / 2) + (row % 2 ? w / 4 : 0);
					const cy = row * (h / 4);
					gfx.beginPath();
					gfx.ellipse(cx, cy, R * 0.95, R * 1.15, 0, 0, Math.PI * 2);
					gfx.lineWidth = line;
					gfx.strokeStyle = fill(row);
					gfx.stroke();
				}
		};
		const r = relief(m.kit, 64, 64, {
			wrap: true,
			strength: 4,
			height: (gfx, w, h) => {
				gfx.fillStyle = '#202020';
				gfx.fillRect(0, 0, w, h);
				ring(gfx, w, h, () => '#f2f2f2', w * 0.09);
			},
			color: (gfx, w, h) => {
				gfx.fillStyle = look === 'black' ? '#151518' : '#3a3d42';
				gfx.fillRect(0, 0, w, h);
				const c = look === 'gilt' ? ['#f2d68c', '#a77c2a'] : look === 'black' ? ['#6a6a72', '#2e2e34'] : ['#f2f4f6', '#a9b0b6'];
				ring(gfx, w, h, (k) => (k % 2 ? c[0] : c[1]), w * 0.08);
			}
		});
		const base = look === 'gilt' ? m.gold : m.greyIron;
		const mat = chased(base, r, 1.2);
		mat.metalness = 0.85;
		mat.roughness = 0.34;
		mat.side = THREE.DoubleSide;
		return mat;
	});
}
