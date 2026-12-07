import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { cached } from './attireCloth';

/**
 * A drawn face for a body: what the chronicle's stills paint rather than model. The look is those
 * stills (Hallakgungi, Sunduk, Yushin, Chunchu): long narrow eyes under a heavy upper lash line that
 * lifts at the outer corner, a dark iris cut by both lids with a small pupil and one small catchlight, a
 * fold above the lid, a straight dark brow low over the eye, a quiet nose, a mouth that is one line.
 *
 * Paint alone does not make a drawn face. Lines laid over a head modelled true to life read as a
 * likeness gone wrong, so the head is first made simple (`softenFace`): its relief melted into one
 * smooth surface and lit as that surface. The loader does that, and opens the eyes wider (`drawnRaw` in
 * attireBody.ts).
 *
 * Nothing is placed by a table of numbers. The face is measured first (`measureFace`): the head is seen
 * from straight ahead as a field of depths, and the opening of each eye, the tip of the nose and the
 * line where the lips meet are read off it. The paint is then drawn in the same view (`paintFace`) and
 * laid on the face from the front, each point of skin taking the paint of the place it has at rest, so
 * it rides the skin in any pose and at any height.
 */

/** A square of the head seen from straight ahead, metres in the model's space. */
export type FaceRect = { x0: number; y0: number; size: number };

export type EyeMark = {
	/** The eyeball: its middle and its radius. */
	c: [number, number, number];
	r: number;
	/** The opening between the lids, sampled left to right (the model's -x to +x): where, and its upper and lower edge. */
	xs: number[];
	top: number[];
	bot: number[];
	/** The middle of the opening, where the iris is drawn. */
	mid: [number, number];
	high: number;
};

export type FaceMarks = {
	rect: FaceRect;
	eyes: EyeMark[];
	/** The line where the lips meet, from the model's -x corner to its +x corner, and how tall each lip is. */
	mouth: { line: [number, number][]; upper: number; lower: number };
	nose: { tip: number; base: number };
	/** How far forward the nearest skin of the head stands at a place on the square. */
	depthAt: (x: number, y: number) => number;
};

const N = 512;

/**
 * Measure a face. `pos` and `index` are the skin as the model was drawn; `pick` says which points
 * belong to the head; `eyes` holds the points of the two eyeballs.
 */
export function measureFace(pos: Float32Array, index: Uint32Array, pick: (v: number) => boolean, eyes: Float32Array): FaceMarks | null {
	// the two eyeballs, by the side of the head they are on
	const balls: { c: [number, number, number]; r: number }[] = [];
	for (const s of [-1, 1]) {
		const lo = [Infinity, Infinity, Infinity];
		const hi = [-Infinity, -Infinity, -Infinity];
		let n = 0;
		for (let i = 0; i < eyes.length; i += 3) {
			if (eyes[i] * s <= 0) continue;
			for (let c = 0; c < 3; c++) {
				lo[c] = Math.min(lo[c], eyes[i + c]);
				hi[c] = Math.max(hi[c], eyes[i + c]);
			}
			n++;
		}
		if (!n) return null;
		const c: [number, number, number] = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
		balls.push({ c, r: (hi[0] - lo[0] + hi[1] - lo[1]) / 4 });
	}
	const eyeY = (balls[0].c[1] + balls[1].c[1]) / 2;
	const apart = balls[1].c[0] - balls[0].c[0];
	// the square reaches from above the brows to under the chin, as wide as it is tall
	const size = apart * 3.3;
	const rect: FaceRect = { x0: -size / 2, y0: eyeY - size * 0.64, size };
	const px = size / N;
	// the head's front as depths: the nearest skin at every point of the square
	const depth = new Float32Array(N * N).fill(-Infinity);
	for (let t = 0; t < index.length; t += 3) {
		const a = index[t];
		const b = index[t + 1];
		const c = index[t + 2];
		if (!pick(a) || !pick(b) || !pick(c)) continue;
		const ax = (pos[a * 3] - rect.x0) / px;
		const ay = (pos[a * 3 + 1] - rect.y0) / px;
		const bx = (pos[b * 3] - rect.x0) / px;
		const by = (pos[b * 3 + 1] - rect.y0) / px;
		const cx = (pos[c * 3] - rect.x0) / px;
		const cy = (pos[c * 3 + 1] - rect.y0) / px;
		const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
		if (Math.abs(area) < 1e-9) continue;
		const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
		const x1 = Math.min(N - 1, Math.ceil(Math.max(ax, bx, cx)));
		const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)));
		const y1 = Math.min(N - 1, Math.ceil(Math.max(ay, by, cy)));
		for (let y = y0; y <= y1; y++)
			for (let x = x0; x <= x1; x++) {
				const wa = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area;
				const wb = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area;
				const wc = 1 - wa - wb;
				if (wa < -0.01 || wb < -0.01 || wc < -0.01) continue;
				const z = wa * pos[a * 3 + 2] + wb * pos[b * 3 + 2] + wc * pos[c * 3 + 2];
				if (z > depth[y * N + x]) depth[y * N + x] = z;
			}
	}
	const at = (x: number, y: number) => depth[Math.max(0, Math.min(N - 1, Math.round(y))) * N + Math.max(0, Math.min(N - 1, Math.round(x)))];
	const X = (x: number) => (x - rect.x0) / px;
	const Y = (y: number) => (y - rect.y0) / px;

	// each eye's opening: wherever the eyeball stands in front of the skin
	const marks: EyeMark[] = [];
	for (const ball of balls) {
		const [cx, cy, cz] = ball.c;
		const r = ball.r;
		const xs: number[] = [];
		const top: number[] = [];
		const bot: number[] = [];
		for (let x = Math.floor(X(cx - r * 1.5)); x <= Math.ceil(X(cx + r * 1.5)); x++) {
			let hi = -Infinity;
			let lo = Infinity;
			for (let y = Math.floor(Y(cy - r)); y <= Math.ceil(Y(cy + r)); y++) {
				const dx = rect.x0 + x * px - cx;
				const dy = rect.y0 + y * px - cy;
				const in2 = r * r - dx * dx - dy * dy;
				if (in2 <= 0) continue;
				if (cz + Math.sqrt(in2) > at(x, y) + 0.0003) {
					hi = Math.max(hi, rect.y0 + y * px);
					lo = Math.min(lo, rect.y0 + y * px);
				}
			}
			if (hi > lo) {
				xs.push(rect.x0 + x * px);
				top.push(hi);
				bot.push(lo);
			}
		}
		if (xs.length < 6) return null;
		// a little smoothing, so the lash line is a drawn curve and not the steps of the measure
		const soft = (v: number[]) => v.map((_, i) => (v[Math.max(0, i - 2)] + v[Math.max(0, i - 1)] * 2 + v[i] * 3 + v[Math.min(v.length - 1, i + 1)] * 2 + v[Math.min(v.length - 1, i + 2)]) / 9);
		const st = soft(top);
		const sb = soft(bot);
		let high = 0;
		let midY = 0;
		for (let i = 0; i < xs.length; i++)
			if (st[i] - sb[i] > high) {
				high = st[i] - sb[i];
				midY = (st[i] + sb[i]) / 2;
			}
		marks.push({ c: ball.c, r, xs, top: st, bot: sb, mid: [(xs[0] + xs[xs.length - 1]) / 2, midY], high });
	}

	// down the middle of the face: the nose's tip, its base, the lips
	const col = (y: number) => (at(N / 2 - 1, y) + at(N / 2, y) * 2 + at(N / 2 + 1, y)) / 4;
	const prof: number[] = [];
	for (let y = 0; y < N; y++) prof.push(col(y));
	const smooth = prof.map((_, y) => (prof[Math.max(0, y - 1)] + prof[y] * 2 + prof[Math.min(N - 1, y + 1)]) / 4);
	const eyeRow = Math.round(Y(eyeY));
	let tip = eyeRow - 8;
	for (let y = eyeRow - 8; y > 4; y--) if (Number.isFinite(smooth[y]) && smooth[y] > smooth[tip]) tip = y;
	// from the tip down: a hollow, a rise, a hollow, a rise. The second hollow is where the lips meet.
	const next = (from: number, down: boolean): number => {
		let y = from;
		while (y > 3 && Number.isFinite(smooth[y - 1]) && (down ? smooth[y - 1] <= smooth[y] : smooth[y - 1] >= smooth[y])) y--;
		return y;
	};
	const base = next(tip, true);
	const upperLip = next(base, false);
	const meet = next(upperLip, true);
	const lowerLip = next(meet, false);
	const tipY = rect.y0 + tip * px;
	const baseY = rect.y0 + base * px;
	let meetY = rect.y0 + meet * px;
	let upper = (upperLip - meet) * px * 1.5;
	let lower = (meet - lowerLip) * px * 1.5;
	// a face on which the lips could not be read gets them where a face has them
	const sane = meetY < baseY - apart * 0.08 && meetY > baseY - apart * 0.45 && upper > 0.0015 && lower > 0.0015;
	if (!sane) {
		meetY = baseY - apart * 0.27;
		upper = apart * 0.1;
		lower = apart * 0.12;
	}
	// follow the meeting of the lips out to each corner: the deepest point near where it was a step ago
	const line: [number, number][] = [[0, meetY]];
	const half = apart * 0.44;
	for (const s of [-1, 1]) {
		let y = Y(meetY);
		const side: [number, number][] = [];
		for (let x = N / 2 + s; Math.abs(x - N / 2) * px < half; x += s) {
			let best = y;
			for (let d = -1.5; d <= 1.5; d += 0.5) if (at(x, y + d) < at(x, best)) best = y + d;
			y = best;
			const lip = Math.min(at(x, y + upper / px), at(x, y - lower / px)) - at(x, y);
			if (sane && Math.abs(x - N / 2) * px > apart * 0.2 && lip < 0.0004) break;
			side.push([rect.x0 + x * px, rect.y0 + y * px]);
		}
		if (s < 0) line.unshift(...side.reverse());
		else line.push(...side);
	}
	// the line is drawn with a brush, not traced point by point
	for (let pass = 0; pass < 3; pass++) {
		const ys = line.map((p) => p[1]);
		for (let i = 1; i < line.length - 1; i++) line[i][1] = (ys[Math.max(0, i - 2)] + ys[i - 1] * 2 + ys[i] * 2 + ys[i + 1] * 2 + ys[Math.min(line.length - 1, i + 2)]) / 8;
	}
	return { rect, eyes: marks, mouth: { line, upper: Math.min(upper, apart * 0.16), lower: Math.min(lower, apart * 0.18) }, nose: { tip: tipY, base: baseY }, depthAt: (x, y) => at(X(x), Y(y)) };
}

/**
 * The front of a head made simple, as a drawn face is: the relief a likeness has (the wings of the nose,
 * the modelling of the lips, the hollows under the brow and beside the nose) melted into one smooth
 * surface. Seen from straight ahead over `rect`, on a grid `n` across: `soft` is how far forward that
 * smooth surface stands, `depth` how far the head itself does, `nx, ny, nz` the smooth surface's
 * normal, and `weight` how much of it a place takes (nothing at the eyes, whose lids must still meet
 * the eyeballs, and nothing where the head turns away to its sides). `light` is the same for the light
 * alone: the lids keep their place but are lit as the smooth surface is, so no bag or socket shows.
 *
 * This is what makes a modelled face read as drawn and not as a likeness gone wrong: light falls on it
 * as on an egg, the nose is a small rise, and the features are left to the paint.
 */
export type FaceRelief = { rect: FaceRect; n: number; depth: Float32Array; soft: Float32Array; nx: Float32Array; ny: Float32Array; nz: Float32Array; weight: Float32Array; light: Float32Array };

/** `blur` is how far the relief is melted, metres (the nose is about 35 mm wide). */
export function softenFace(pos: Float32Array, index: Uint32Array, pick: (v: number) => boolean, eyes: Float32Array, blur = 0.014): FaceRelief | null {
	const balls: { c: [number, number, number]; r: number }[] = [];
	for (const s of [-1, 1]) {
		const lo = [Infinity, Infinity, Infinity];
		const hi = [-Infinity, -Infinity, -Infinity];
		let count = 0;
		for (let i = 0; i < eyes.length; i += 3) {
			if (eyes[i] * s <= 0) continue;
			for (let c = 0; c < 3; c++) {
				lo[c] = Math.min(lo[c], eyes[i + c]);
				hi[c] = Math.max(hi[c], eyes[i + c]);
			}
			count++;
		}
		if (!count) return null;
		balls.push({ c: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], r: (hi[0] - lo[0] + hi[1] - lo[1]) / 4 });
	}
	const n = 256;
	const eyeY = (balls[0].c[1] + balls[1].c[1]) / 2;
	const apart = balls[1].c[0] - balls[0].c[0];
	const size = apart * 3.3;
	const rect: FaceRect = { x0: -size / 2, y0: eyeY - size * 0.64, size };
	const px = size / n;
	const depth = new Float32Array(n * n).fill(-Infinity);
	for (let t = 0; t < index.length; t += 3) {
		const a = index[t];
		const b = index[t + 1];
		const c = index[t + 2];
		if (!pick(a) || !pick(b) || !pick(c)) continue;
		const ax = (pos[a * 3] - rect.x0) / px;
		const ay = (pos[a * 3 + 1] - rect.y0) / px;
		const bx = (pos[b * 3] - rect.x0) / px;
		const by = (pos[b * 3 + 1] - rect.y0) / px;
		const cx = (pos[c * 3] - rect.x0) / px;
		const cy = (pos[c * 3 + 1] - rect.y0) / px;
		const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
		if (Math.abs(area) < 1e-9) continue;
		const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
		const x1 = Math.min(n - 1, Math.ceil(Math.max(ax, bx, cx)));
		const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)));
		const y1 = Math.min(n - 1, Math.ceil(Math.max(ay, by, cy)));
		for (let y = y0; y <= y1; y++)
			for (let x = x0; x <= x1; x++) {
				const wa = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area;
				const wb = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area;
				const wc = 1 - wa - wb;
				if (wa < -0.01 || wb < -0.01 || wc < -0.01) continue;
				const z = wa * pos[a * 3 + 2] + wb * pos[b * 3 + 2] + wc * pos[c * 3 + 2];
				if (z > depth[y * n + x]) depth[y * n + x] = z;
			}
	}
	// the eyes are closed over for the melting: where a ball stands in front of the skin, it is the surface
	const filled = Float32Array.from(depth);
	const guard = new Float32Array(n * n).fill(1);
	const step = THREE.MathUtils.smoothstep;
	for (const ball of balls) {
		const [cx, cy, cz] = ball.c;
		for (let y = Math.max(0, Math.floor((cy - ball.r * 2.6 - rect.y0) / px)); y <= Math.min(n - 1, Math.ceil((cy + ball.r * 2.6 - rect.y0) / px)); y++)
			for (let x = Math.max(0, Math.floor((cx - ball.r * 3 - rect.x0) / px)); x <= Math.min(n - 1, Math.ceil((cx + ball.r * 3 - rect.x0) / px)); x++) {
				const dx = rect.x0 + x * px - cx;
				const dy = rect.y0 + y * px - cy;
				const in2 = ball.r * ball.r - dx * dx - dy * dy;
				if (in2 > 0) filled[y * n + x] = Math.max(filled[y * n + x], cz + Math.sqrt(in2));
				// the lids keep their place: nothing moves at the eye, and the change comes in over the next centimetre
				guard[y * n + x] = Math.min(guard[y * n + x], step(Math.hypot(dx / 1.35, dy) / ball.r, 0.95, 1.75));
			}
	}
	// three passes of a running mean are a soft blur; places outside the head count for nothing
	const radius = Math.max(1, Math.round((blur / px) * 0.58));
	const pass = (src: Float32Array, dst: Float32Array, stride: number, lines: number, other: number) => {
		for (let l = 0; l < lines; l++) {
			let sum = 0;
			const at = (k: number) => src[l * other + Math.max(0, Math.min(n - 1, k)) * stride];
			for (let k = -radius; k <= radius; k++) sum += at(k);
			for (let k = 0; k < n; k++) {
				dst[l * other + k * stride] = sum / (radius * 2 + 1);
				sum += at(k + radius + 1) - at(k - radius);
			}
		}
	};
	const blurred = (src: Float32Array): Float32Array => {
		const a = Float32Array.from(src);
		const b = new Float32Array(n * n);
		for (let i = 0; i < 3; i++) {
			pass(a, b, 1, n, n);
			pass(b, a, n, n, 1);
		}
		return a;
	};
	const valid = new Float32Array(n * n);
	const value = new Float32Array(n * n);
	for (let i = 0; i < n * n; i++)
		if (Number.isFinite(filled[i])) {
			valid[i] = 1;
			value[i] = filled[i];
		}
	const bv = blurred(valid);
	const bz = blurred(value);
	const soft = new Float32Array(n * n);
	for (let i = 0; i < n * n; i++) soft[i] = bv[i] > 0.02 ? bz[i] / bv[i] : NaN;
	const nx = new Float32Array(n * n);
	const ny = new Float32Array(n * n);
	const nz = new Float32Array(n * n).fill(1);
	const weight = new Float32Array(n * n);
	const light = new Float32Array(n * n);
	const d = 3;
	for (let y = d; y < n - d; y++)
		for (let x = d; x < n - d; x++) {
			const i = y * n + x;
			const l = soft[i - d];
			const r = soft[i + d];
			const u = soft[i + d * n];
			const dn = soft[i - d * n];
			if (!(valid[i] && Number.isFinite(l) && Number.isFinite(r) && Number.isFinite(u) && Number.isFinite(dn))) continue;
			const gx = -(r - l) / (2 * d * px);
			const gy = -(u - dn) / (2 * d * px);
			const len = Math.hypot(gx, gy, 1);
			nx[i] = gx / len;
			ny[i] = gy / len;
			nz[i] = 1 / len;
			// all of it where the face looks forward, none where the head has turned to its side, and none at its very edge
			light[i] = step(nz[i], 0.42, 0.74) * step(bv[i], 0.8, 0.97);
			weight[i] = light[i] * guard[i];
		}
	// the change comes in softly, and never reaches a place that was to be left alone
	const eased = blurred(weight);
	for (let i = 0; i < n * n; i++) if (!(weight[i] > 0)) eased[i] = 0;
	const lit = blurred(light);
	for (let i = 0; i < n * n; i++) if (!(light[i] > 0)) lit[i] = 0;
	return { rect, n, depth, soft, nx, ny, nz, weight: eased, light: lit };
}

export type FaceLook = {
	/** Lashes, and the brows unless `brow` says otherwise. */
	ink?: string;
	/** The brows alone: they take the colour of the hair. */
	brow?: string;
	lips?: string;
	/** How strongly the lips are coloured and the cheeks warmed, 0 to 1. */
	rouge?: number;
	blush?: number;
	/** Heavier lashes and a thinner brow. */
	woman?: boolean;
	child?: boolean;
};

const SIZE = 1024;

/** The paint of a face, to be laid on it from straight ahead over `marks.rect`. Clear wherever nothing is drawn. */
export function paintFace(marks: FaceMarks, look: FaceLook = {}): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = c.height = SIZE;
	const g = c.getContext('2d')!;
	const { rect } = marks;
	const k = SIZE / rect.size;
	// the canvas is drawn in the model's metres, y up
	g.setTransform(k, 0, 0, -k, -rect.x0 * k, SIZE + rect.y0 * k);
	const ink = look.ink ?? '#241713';
	const lips = look.lips ?? '#d0736c';
	const rouge = look.rouge ?? (look.woman ? (look.child ? 0.34 : 0.55) : 0.16);
	const blush = look.blush ?? (look.child ? 0.28 : look.woman ? 0.2 : 0.1);
	g.lineCap = 'round';
	g.lineJoin = 'round';

	const [right, left] = marks.eyes;
	const r = (right.r + left.r) / 2;
	// white brows would be lost on the skin: a pale brow is drawn a shade greyer than the hair it goes with
	const browCol = new THREE.Color(look.brow ?? ink);
	const pale = THREE.MathUtils.smoothstep(Math.max(browCol.r, browCol.g, browCol.b), 0.45, 0.85);
	const browInk = `#${browCol.lerp(new THREE.Color('#8f8580'), pale * 0.55).getHexString(THREE.SRGBColorSpace)}`;

	// warmth in the cheeks, under the outer half of each eye
	for (const [eye, s] of [
		[right, -1],
		[left, 1]
	] as [EyeMark, number][]) {
		const x = eye.mid[0] + s * r * 0.55;
		const y = eye.mid[1] - r * 2.5;
		g.save();
		g.translate(x, y);
		g.scale(1.45, 1);
		const grad = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.5);
		grad.addColorStop(0, `rgba(232, 128, 112, ${blush})`);
		grad.addColorStop(0.6, `rgba(232, 128, 112, ${blush * 0.45})`);
		grad.addColorStop(1, 'rgba(232, 128, 112, 0)');
		g.fillStyle = grad;
		g.beginPath();
		g.arc(0, 0, r * 1.5, 0, Math.PI * 2);
		g.fill();
		g.restore();
	}

	// the nose is drawn as the stills draw it: a shadow under its tip and a faint shade down one side of
	// its bridge. Its wings and nostrils are not drawn.
	{
		const { tip, base } = marks.nose;
		const y = base + (tip - base) * 0.3;
		const eyeY = (right.mid[1] + left.mid[1]) / 2;
		g.save();
		g.filter = `blur(${Math.max(1, (r * k) / 7)}px)`;
		g.strokeStyle = 'rgba(150, 90, 70, 0.2)';
		g.lineWidth = r * 0.16;
		g.beginPath();
		g.moveTo(r * 0.24, eyeY);
		g.quadraticCurveTo(r * 0.16, (eyeY + tip) / 2, r * 0.36, tip + r * 0.12);
		g.stroke();
		g.filter = `blur(${Math.max(1, (r * k) / 14)}px)`;
		g.strokeStyle = 'rgba(140, 78, 58, 0.45)';
		g.lineWidth = r * 0.09;
		g.beginPath();
		g.moveTo(-r * 0.27, y + r * 0.05);
		g.quadraticCurveTo(0, y - r * 0.13, r * 0.27, y + r * 0.05);
		g.stroke();
		g.restore();
	}

	// the mouth is one drawn line, its corners just lifted, with a wash of colour on the lips: stronger on
	// the lower lip, and on a woman's
	const all = marks.mouth.line;
	const mx = (all[0][0] + all[all.length - 1][0]) / 2;
	const half = ((all[all.length - 1][0] - all[0][0]) / 2) * 0.86;
	const line = all.filter(([x]) => Math.abs(x - mx) <= half).map(([x, y]) => [x, y + r * 0.05 * ((x - mx) / half) ** 2] as [number, number]);
	const x0 = line[0][0];
	const x1 = line[line.length - 1][0];
	const bow = (x: number) => Math.max(0, 1 - ((x - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2);
	g.fillStyle = lips;
	g.globalAlpha = rouge;
	g.filter = `blur(${Math.max(1, (r * k) / 9)}px)`;
	g.beginPath();
	line.forEach(([x, y], i) => {
		const yy = y + marks.mouth.upper * 0.62 * bow(x);
		if (i) g.lineTo(x, yy);
		else g.moveTo(x, yy);
	});
	for (let i = line.length - 1; i >= 0; i--) g.lineTo(line[i][0], line[i][1] - marks.mouth.lower * 0.9 * bow(line[i][0]));
	g.closePath();
	g.fill();
	// the light on the lower lip
	g.globalAlpha = rouge * 0.5;
	g.fillStyle = '#ffe9e2';
	g.beginPath();
	g.ellipse(mx - r * 0.08, line[Math.floor(line.length / 2)][1] - marks.mouth.lower * 0.48, r * 0.2, marks.mouth.lower * 0.16, 0, 0, Math.PI * 2);
	g.fill();
	g.filter = 'none';
	// the line is a brush stroke: full at the middle, running out to nothing at each corner
	g.globalAlpha = 0.88;
	g.fillStyle = '#7c3a34';
	g.beginPath();
	const brush = (x: number) => r * (0.022 + 0.055 * Math.sqrt(bow(x)));
	line.forEach(([x, y], i) => (i ? g.lineTo(x, y + brush(x)) : g.moveTo(x, y + brush(x))));
	for (let i = line.length - 1; i >= 0; i--) g.lineTo(line[i][0], line[i][1] - brush(line[i][0]));
	g.closePath();
	g.fill();
	// and the small shadow a drawing puts under the lower lip
	g.globalAlpha = 0.2;
	g.filter = `blur(${Math.max(1, (r * k) / 14)}px)`;
	g.strokeStyle = 'rgb(150, 84, 62)';
	g.lineWidth = r * 0.07;
	g.beginPath();
	{
		const y = line[Math.floor(line.length / 2)][1] - marks.mouth.lower * 1.25;
		g.moveTo(mx - r * 0.3, y + r * 0.03);
		g.quadraticCurveTo(mx, y - r * 0.05, mx + r * 0.3, y + r * 0.03);
	}
	g.stroke();
	g.filter = 'none';
	g.globalAlpha = 1;

	for (const [eye, s] of [
		[right, -1],
		[left, 1]
	] as [EyeMark, number][]) {
		// along the opening from the inner corner (t = 0) to the outer (t = 1)
		const n = eye.xs.length;
		const idx = (t: number) => (s > 0 ? t : 1 - t) * (n - 1);
		const sample = (v: number[], t: number) => {
			const f = Math.max(0, Math.min(n - 1, idx(t)));
			const i = Math.min(n - 2, Math.floor(f));
			return v[i] + (v[i + 1] - v[i]) * (f - i);
		};
		const xAt = (t: number) => sample(eye.xs, t);
		const topAt = (t: number) => sample(eye.top, t);
		const botAt = (t: number) => sample(eye.bot, t);
		const wide = Math.abs(eye.xs[n - 1] - eye.xs[0]);
		const heavy = look.woman ? 1.25 : 1;

		// the fold above the lid
		g.strokeStyle = 'rgba(130, 76, 60, 0.42)';
		g.lineWidth = r * 0.045;
		g.beginPath();
		for (let i = 0; i <= 20; i++) {
			const t = 0.16 + (0.74 * i) / 20;
			const y = topAt(t) + r * (0.2 + 0.1 * Math.sin(Math.PI * t));
			if (i) g.lineTo(xAt(t), y);
			else g.moveTo(xAt(t), y);
		}
		g.stroke();

		// the upper lash line: thin at the inner corner, heaviest past the middle, carried out and up beyond the outer corner
		g.fillStyle = ink;
		g.beginPath();
		const outX = xAt(1) + s * wide * (look.woman ? 0.2 : 0.14);
		const outY = topAt(1) + r * (look.woman ? 0.34 : 0.22);
		for (let i = 0; i <= 24; i++) {
			const t = i / 24;
			const y = topAt(t) - r * 0.03;
			if (i) g.lineTo(xAt(t), y);
			else g.moveTo(xAt(t), y);
		}
		g.lineTo(outX, outY);
		for (let i = 24; i >= 0; i--) {
			const t = i / 24;
			const thick = r * heavy * (0.07 + 0.25 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.62 + 0.1)), 1.4) * (0.35 + 0.65 * t));
			g.lineTo(xAt(t), topAt(t) + thick);
		}
		g.closePath();
		g.fill();

		// the lower lid: a thin line under the outer part of the eye only
		g.strokeStyle = '#6b3d30';
		g.globalAlpha = 0.5;
		g.lineWidth = r * 0.04 * heavy;
		g.beginPath();
		for (let i = 0; i <= 12; i++) {
			const t = 0.62 + (0.38 * i) / 12;
			const y = botAt(t) - r * 0.02;
			if (i) g.lineTo(xAt(t), y);
			else g.moveTo(xAt(t), y);
		}
		g.stroke();
		g.globalAlpha = 1;

		// the brow: one clean stroke of the brush, soft at its edge, fullest a third of the way out and
		// running to a point at its outer end. A man's is straighter, heavier and closer over the eye.
		const bx0 = xAt(0) - s * wide * 0.1;
		const bx1 = xAt(1) + s * wide * 0.16;
		const by = eye.mid[1] + eye.high * 0.5 + r * (look.child ? 0.5 : look.woman ? 0.46 : 0.32);
		const thick = r * (look.child ? 0.3 : look.woman ? 0.28 : 0.48);
		const arch = look.woman || look.child ? 0.1 : 0.03;
		// a man's brow climbs from the nose outward
		const climb = look.woman || look.child ? 0.12 : 0.24;
		g.fillStyle = browInk;
		g.globalAlpha = 0.95;
		g.filter = `blur(${Math.max(0.8, (r * k) / 40)}px)`;
		g.beginPath();
		const steps = 24;
		// it rises a little from its inner end, and its tail comes down
		const browY = (t: number) => by + r * (arch * Math.sin(Math.PI * Math.min(1, t * 1.2)) + climb * t - (0.5 * Math.max(0, t - 0.68) ** 2) / 0.32);
		const browW = (t: number) => thick * Math.min(1, 0.4 + t * 3) * (1 - 0.8 * Math.max(0, (t - 0.45) / 0.55) ** 1.5);
		for (let i = 0; i <= steps; i++) {
			const t = i / steps;
			const x = bx0 + (bx1 - bx0) * t;
			if (i) g.lineTo(x, browY(t) + browW(t) / 2);
			else g.moveTo(x, browY(t) + browW(t) / 2);
		}
		for (let i = steps; i >= 0; i--) {
			const t = i / steps;
			g.lineTo(bx0 + (bx1 - bx0) * t, browY(t) - browW(t) / 2);
		}
		g.closePath();
		g.fill();
		g.filter = 'none';
		g.globalAlpha = 1;
	}
	g.setTransform(1, 0, 0, 1, 0, 0);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
	tex.anisotropy = 8;
	tex.userData.owned = true;
	return tex;
}

const EYE_W = 1024;
const EYE_H = 320;

/** The strip of the head the eyes' picture covers, seen from straight ahead: both eyes, lid to lid. */
function eyeRect(marks: FaceMarks): { x0: number; y0: number; w: number; h: number } {
	const [a, b] = marks.eyes;
	const w = (b.c[0] - a.c[0]) * 2.1;
	const h = (w * EYE_H) / EYE_W;
	return { x0: -w / 2, y0: (a.mid[1] + b.mid[1]) / 2 - h / 2, w, h };
}

/**
 * The eyes as one picture of both eyeballs seen from straight ahead, drawn on this face's own openings.
 * They are the eyes of the chronicle's stills: long and narrow, the iris a dark brown disc taller than
 * the opening, so both lids cut across it and white shows only at its two sides; a small pupil that is
 * hardly darker than the iris round it; the lid's shadow across the top; one small catchlight. A large
 * pupil in a round, wide-open eye is the stare of a doll.
 */
export function paintEyes(marks: FaceMarks, look: FaceLook = {}): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = EYE_W;
	c.height = EYE_H;
	const g = c.getContext('2d')!;
	const rect = eyeRect(marks);
	const k = EYE_W / rect.w;
	g.fillStyle = '#f1ebe4';
	g.fillRect(0, 0, EYE_W, EYE_H);
	g.setTransform(k, 0, 0, -k, -rect.x0 * k, EYE_H + rect.y0 * k);
	g.lineCap = 'round';
	g.lineJoin = 'round';
	marks.eyes.forEach((eye, e) => {
		const s = e ? 1 : -1;
		const n = eye.xs.length;
		const wide = eye.xs[n - 1] - eye.xs[0];
		// the upper lid's edge, as a path
		const lid = (lift: number) => {
			g.beginPath();
			eye.xs.forEach((x, i) => (i ? g.lineTo(x, eye.top[i] + lift) : g.moveTo(x - wide * 0.2, eye.top[i] + lift)));
			g.lineTo(eye.xs[n - 1] + wide * 0.2, eye.top[n - 1] + lift);
		};
		// the lid's shadow on the white
		g.filter = `blur(${Math.max(1, eye.high * k * 0.1)}px)`;
		g.strokeStyle = 'rgba(126, 100, 104, 0.6)';
		g.lineWidth = eye.high * 0.5;
		lid(0);
		g.stroke();
		g.filter = 'none';
		// the iris: taller than the opening, at its middle
		const R = Math.min(eye.r * 0.8, eye.high * (look.child ? 0.9 : 0.86));
		const cx = eye.mid[0] + s * wide * 0.015;
		const cy = eye.mid[1] + eye.high * 0.03;
		g.save();
		g.beginPath();
		g.arc(cx, cy, R, 0, Math.PI * 2);
		g.clip();
		const body = g.createLinearGradient(0, cy + R, 0, cy - R);
		body.addColorStop(0, '#1d110c');
		body.addColorStop(0.45, '#3b2316');
		body.addColorStop(0.8, '#5c3922');
		body.addColorStop(1, '#6f4628');
		g.fillStyle = body;
		g.fillRect(cx - R, cy - R, R * 2, R * 2);
		const rim = g.createRadialGradient(cx, cy, R * 0.72, cx, cy, R);
		rim.addColorStop(0, 'rgba(22, 12, 9, 0)');
		rim.addColorStop(1, 'rgba(22, 12, 9, 0.9)');
		g.fillStyle = rim;
		g.fillRect(cx - R, cy - R, R * 2, R * 2);
		// the pupil is small, and soft at its edge
		const pupil = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.36);
		pupil.addColorStop(0, 'rgba(12, 7, 6, 1)');
		pupil.addColorStop(0.7, 'rgba(12, 7, 6, 0.95)');
		pupil.addColorStop(1, 'rgba(12, 7, 6, 0)');
		g.fillStyle = pupil;
		g.fillRect(cx - R, cy - R, R * 2, R * 2);
		// the lid's shadow across the top of the iris
		g.filter = `blur(${Math.max(1, eye.high * k * 0.08)}px)`;
		g.strokeStyle = 'rgba(10, 6, 6, 0.6)';
		g.lineWidth = eye.high * 0.42;
		lid(0);
		g.stroke();
		g.filter = 'none';
		g.restore();
		// one small catchlight, on the same side in both eyes
		g.fillStyle = 'rgba(255, 255, 255, 0.92)';
		g.beginPath();
		g.arc(cx - R * 0.3, cy + R * 0.2, R * 0.11, 0, Math.PI * 2);
		g.fill();
	});
	g.setTransform(1, 0, 0, 1, 0, 0);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
	tex.anisotropy = 8;
	tex.userData.owned = true;
	return tex;
}

/** Where each point of the eyeballs falls on the eyes' picture: where it stands, seen from straight ahead. */
export function eyeUV(eyes: Float32Array, marks: FaceMarks): Float32Array {
	const rect = eyeRect(marks);
	const uv = new Float32Array((eyes.length / 3) * 2);
	for (let i = 0; i < eyes.length / 3; i++) {
		uv[i * 2] = THREE.MathUtils.clamp((eyes[i * 3] - rect.x0) / rect.w, 0.005, 0.995);
		uv[i * 2 + 1] = THREE.MathUtils.clamp((eyes[i * 3 + 1] - rect.y0) / rect.h, 0.005, 0.995);
	}
	return uv;
}

/**
 * The meshes of a drawn face for a posed body: the eyeballs with their painted irises, and the paint of
 * the face on its second skin. The eyes are ordinary solid things and may be fused with the rest of a
 * figure. The paint is not: it is see-through, and it is drawn in its own turn straight after every
 * solid thing (`renderOrder` 1, blended, but not in the see-through pass), so that it always lies on
 * the skin under it, and a veil or a gauze drawn later still falls over it. `key` names the body the
 * paint was measured on (the paint is kept, one picture a body and look).
 */
export function faceMeshes(m: RelicMats, body: { eyes: THREE.BufferGeometry; face?: THREE.BufferGeometry; marks?: FaceMarks }, key: string, look: FaceLook = {}): { eyes: THREE.Mesh; paint: THREE.Mesh | null } {
	const eye = cached(m, `face:eye:${body.marks ? key : ''}:${look.child ? 'c' : ''}`, () => {
		// the eye is lit half by itself, as a drawn eye is: a modelled ball in a socket goes grey in its own shade
		const map = body.marks ? paintEyes(body.marks, look) : null;
		const mat = new THREE.MeshStandardMaterial({ map, color: '#8c8c8c', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: map ? 0.5 : 0, roughness: 0.4, metalness: 0 });
		mat.userData.owned = true;
		return mat;
	});
	const eyes = new THREE.Mesh(body.eyes, eye);
	eyes.userData.body = true;
	let paint: THREE.Mesh | null = null;
	if (body.face && body.marks) {
		const marks = body.marks;
		const mat = cached(m, `face:${key}:${look.woman ? 'w' : 'm'}${look.child ? 'c' : ''}:${look.ink ?? ''}:${look.brow ?? ''}:${look.rouge ?? ''}:${look.blush ?? ''}`, () => {
			const made = new THREE.MeshStandardMaterial({
				map: paintFace(marks, look),
				// blended, yet drawn with the solid things: see above
				transparent: false,
				blending: THREE.CustomBlending,
				blendSrc: THREE.SrcAlphaFactor,
				blendDst: THREE.OneMinusSrcAlphaFactor,
				depthWrite: false,
				roughness: 0.62,
				metalness: 0,
				polygonOffset: true,
				polygonOffsetFactor: -2,
				polygonOffsetUnits: -2
			});
			made.userData.owned = true;
			return made;
		});
		paint = new THREE.Mesh(body.face, mat);
		paint.userData.body = true;
		paint.renderOrder = 1;
	}
	return { eyes, paint };
}
