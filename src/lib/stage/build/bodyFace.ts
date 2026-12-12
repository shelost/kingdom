import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { cached } from './attireCloth';
import { CEL, TO_SCENE_GLSL, VEIL_ORDER, sceneUniforms } from '../character/cel';

/**
 * A drawn face for a body. The look is the author's own concept art for the comic, a shonen manga's:
 * black ink on flat colour. Skin is one pale peach with one warmer tone of shade; the eyes are large
 * and white, with a tall dark oval hung from the upper lid; a man's brow is a heavy black wedge
 * standing on his eye, a woman's a thin arch over a thick lid line; the nose is one angular stroke and
 * the mouth one line; an inked outline runs round the head.
 *
 * Paint alone does not make a drawn face. Lines laid over a head modelled true to life read as a
 * likeness gone wrong, so the head is first made simple (`softenFace`): its relief melted into one
 * smooth surface. The loader does that, and opens the eyes wider (`drawnRaw` in attireBody.ts). And
 * the skin is not lit by the hall: it keeps the colour it was painted (`cel`).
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
	/** How high the chin's foremost point stands. */
	chin: number;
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
	// and on down: the hollow under the lower lip, then the chin's foremost point
	let chinY = rect.y0 + next(next(lowerLip, true), false) * px;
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
	if (!(chinY < meetY - apart * 0.25 && chinY > meetY - apart * 0.7)) chinY = meetY - apart * 0.44;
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
	return { rect, eyes: marks, mouth: { line, upper: Math.min(upper, apart * 0.16), lower: Math.min(lower, apart * 0.18) }, nose: { tip: tipY, base: baseY }, chin: chinY, depthAt: (x, y) => at(X(x), Y(y)) };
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
	/**
	 * Another people's face, drawn its own way: the nose's stroke, a heavier brow, and the lower lid lined
	 * all the way round as kohl is worn. The drawing is ours and has not been set beside the art of either
	 * people (Ajanta's wall paintings, the Sasanian reliefs and silver would be the place to check it).
	 */
	people?: People;
	/** The iris, where it is not the story's own dark one. */
	iris?: string;
	/** The cut of the eyes, where it is not the plain one. */
	eyes?: EyeType;
	/** The skin's own colour, so what is shaded on the face (a deep socket, the side of a high nose) is its second tone. */
	skin?: string;
	/** The painted look, after the Rodin Hallakgungi, in place of the drawn one. */
	painted?: boolean;
	/** The face's expression; calm where none is given. */
	mood?: Mood;
};

/**
 * Cuts of eye a face may have instead of the plain one. Each is the same eye with its lids set otherwise:
 * `top` and `bottom` are how far the upper and the lower lid stand from the eye's level against the plain
 * eye's (below 1 a lid is closed toward it and its edge is flatter), `roll` is how far the outer corner is
 * lifted and the inner one dropped, in radians. The lids are turned about the eyeball's middle, so they
 * stay on the ball (`drawnRaw` in attireBody.ts); the paint rides them.
 *
 * - `fox`: Hallakgungi's. Long and narrow, the lower edge nearly straight, the upper one an arch, the
 *   outer corner lifted.
 * - `round`: wide open all round; the young, the guileless.
 * - `sleepy`: the upper lid half down and the outer corner dropped; the gentle, the weary, the sly.
 * - `hawk`: both lids drawn in and the outer corner lifted hard; the fierce.
 */
export type EyeType = 'fox' | 'round' | 'sleepy' | 'hawk' | 'smile' | 'shut';

/** A face's expression, made of a cut of eye, the set of the brows and the mouth's line: all of it lids and paint. */
export type Mood = 'smile' | 'laugh' | 'angry' | 'sad' | 'surprise';
/** The cut of eye each expression takes, where the figure has none of its own. */
export const MOOD_EYES: Record<Mood, EyeType> = { smile: 'smile', laugh: 'shut', angry: 'hawk', sad: 'sleepy', surprise: 'round' };
/** How an expression sets a brow, in eyeball radii: the whole brow lifted, and its inner end lifted against its outer. */
const MOOD_BROW: Record<Mood, [lift: number, tilt: number]> = { smile: [0.08, 0], laugh: [0.42, 0.1], angry: [-0.04, -0.42], sad: [0.04, 0.46], surprise: [0.4, 0.05] };

/**
 * Which of the two looks a body is made in. The drawn look is ink on flat colour, after the author's concept
 * art. The painted look is after the Rodin Hallakgungi: no ink, skin shaded softly into a warm terracotta,
 * features brushed on. `STYLE.painted` is the look of a figure that does not say: the drawn one, unless the
 * page was opened with `?look=painted` (a trial switch, read once when the page loads).
 */
export const STYLE = { painted: typeof location !== 'undefined' && new URLSearchParams(location.search).get('look') === 'painted' };
export type Lids = { top: number; bottom: number; roll: number };
/** A man whose brow stands clear of his eyes has hooded eyes under it, where no cut is asked for. */
const HOODED: Lids = { top: 0.72, bottom: 0.86, roll: 0 };
/** How a face's lids are set, or null for the plain eye. */
export const lidsOf = (eyes: EyeType | undefined, hooded: boolean): Lids | null => (eyes ? EYE_TYPES[eyes] : hooded ? HOODED : null);

/**
 * The peoples a body and a face can be made as, besides the story's own. They are the ten peoples of
 * the map less three: the people of the Samhan, of Hwa and of Wa stand on one body and one face.
 */
export type People = 'indian' | 'persian' | 'european' | 'turk' | 'arab' | 'southeast' | 'tibetan';

/**
 * How each people's face is drawn. `bold` is how much heavier than a Korean face's the brows and lid lines
 * are; `deep` how much of a socket's shade lies under the brow; `fold` a double eyelid's line; `kohl` the
 * lower lid lined all round; `clear` a man's brow standing clear of his eye instead of sitting on it.
 * `nose` is a high nose as it shows from the front, in distances between the eyes: where its line begins
 * above the eyes, how far its tip hangs below the model's, half its width at the wings, how far under the
 * tip its lower line lies, how much its bridge bows out (0 straight, 1 hooked), and its line's weight.
 * Without one, the nose is the Korean stroke. All of it is ours, a drawing's shorthand.
 */
/** Hair on a man's face, drawn flat as the concept art draws a king's: a moustache and a full beard, a curled moustache, or a long drooping one over a tuft. */
type Beard = 'full' | 'curl' | 'droop';
type Drawing = { lips: string; bold: number; deep: number; fold: boolean; kohl: boolean; clear: boolean; beard?: Beard; mark?: 'tilaka' | 'ochre'; eyes?: EyeType; nose: { top: number; tip: number; wing: number; low: number; bow: number; heavy: number } | null };
export const PEOPLE_DRAWN: Record<People, Drawing> = {
	indian: { lips: '#b23f52', bold: 1.15, deep: 0.6, fold: true, kohl: true, clear: true, beard: 'curl', mark: 'tilaka', nose: { top: 0.12, tip: 0.02, wing: 0.19, low: 0.085, bow: 0, heavy: 1 } },
	persian: { lips: '#c94a5c', bold: 1.3, deep: 1, fold: true, kohl: true, clear: true, beard: 'full', nose: { top: 0.26, tip: 0.09, wing: 0.22, low: 0.12, bow: 1, heavy: 1.15 } },
	european: { lips: '#d9606a', bold: 1.1, deep: 1, fold: true, kohl: false, clear: true, beard: 'full', nose: { top: 0.26, tip: 0.03, wing: 0.18, low: 0.085, bow: 0, heavy: 1.15 } },
	turk: { lips: '#d9566a', bold: 1.1, deep: 0.3, fold: false, kohl: false, clear: false, beard: 'droop', eyes: 'hawk', nose: { top: 0.1, tip: 0, wing: 0.17, low: 0.08, bow: 0, heavy: 1 } },
	arab: { lips: '#c0485a', bold: 1.3, deep: 0.9, fold: true, kohl: true, clear: true, beard: 'full', nose: { top: 0.22, tip: 0.06, wing: 0.2, low: 0.11, bow: 0.6, heavy: 1.1 } },
	southeast: { lips: '#c24a5a', bold: 1.05, deep: 0.25, fold: true, kohl: false, clear: true, eyes: 'round', nose: { top: 0.02, tip: -0.01, wing: 0.2, low: 0.07, bow: 0, heavy: 1 } },
	tibetan: { lips: '#cf5565', bold: 1.1, deep: 0.2, fold: false, kohl: false, clear: false, mark: 'ochre', eyes: 'fox', nose: null }
};
export const EYE_TYPES: Record<EyeType, Lids> = {
	fox: { top: 0.92, bottom: 0.38, roll: 0.17 },
	round: { top: 1.2, bottom: 1.2, roll: 0 },
	sleepy: { top: 0.58, bottom: 0.92, roll: -0.12 },
	hawk: { top: 0.72, bottom: 0.55, roll: 0.24 },
	// the painted look's own eye: a little narrowed, the lower lid lifted as it is in a smile
	smile: { top: 0.78, bottom: 0.62, roll: 0.1 },
	// closed in laughter: the lower lid carried up to the upper, so the eye is one arch
	shut: { top: 0.95, bottom: -0.8, roll: 0.04 }
};

const SIZE = 1024;
/** The ink every line of a face and its outline is drawn in. */
const INK = '#1a1210';

/** One eye read from its inner corner (t = 0) to its outer (t = 1). `s` is the side of the head it is on. */
function along(eye: EyeMark, s: number) {
	const n = eye.xs.length;
	const sample = (v: number[], t: number) => {
		const f = Math.max(0, Math.min(n - 1, (s > 0 ? t : 1 - t) * (n - 1)));
		const i = Math.min(n - 2, Math.floor(f));
		return v[i] + (v[i + 1] - v[i]) * (f - i);
	};
	const wide = Math.abs(eye.xs[n - 1] - eye.xs[0]);
	const x0 = s > 0 ? eye.xs[0] : eye.xs[n - 1];
	return {
		wide,
		// past either corner the eye's line is carried on straight
		xAt: (t: number) => x0 + s * wide * t,
		topAt: (t: number) => sample(eye.top, t),
		botAt: (t: number) => sample(eye.bot, t)
	};
}

/**
 * A man's brow sits on his eye, as the concept art draws Chunchu's and Bidam's: one straight edge of ink
 * that starts low beside the nose and climbs outward, cutting off the top of the eye's arch. The brow is
 * inked above this edge on the skin, and the eye's own picture is inked above it too, so the two are one
 * black shape with the white of the eye under it.
 */
function browEdge(eye: EyeMark, s: number, mood?: Mood): (t: number) => number {
	const e = along(eye, s);
	const [lift, tilt] = mood ? MOOD_BROW[mood] : [0, 0];
	const y0 = e.topAt(0.15) - eye.high * 0.12 + eye.r * (lift + tilt * 0.5) * 1.6;
	const y1 = e.topAt(0.85) + eye.high * 0.24 + eye.r * (lift - tilt * 0.5) * 1.6;
	return (t: number) => y0 + (y1 - y0) * t;
}

/** The paint of a face, to be laid on it from straight ahead over `marks.rect`. Clear wherever nothing is drawn. */
export function paintFace(marks: FaceMarks, look: FaceLook = {}): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = c.height = SIZE;
	const g = c.getContext('2d')!;
	const { rect } = marks;
	const k = SIZE / rect.size;
	// the canvas is drawn in the model's metres, y up
	g.setTransform(k, 0, 0, -k, -rect.x0 * k, SIZE + rect.y0 * k);
	const man = !look.woman && !look.child;
	const soft = !!look.painted;
	// (the painted look has no black: its darkest line is a warm brown-black)
	const ink = look.ink ?? (soft ? '#2a1a17' : INK);
	const P = look.people ? PEOPLE_DRAWN[look.people] : null;
	const lips = look.lips ?? P?.lips ?? (soft ? '#c9605c' : '#e0576a');
	/** How much heavier than a Korean face's the brows and the lid lines are drawn. */
	const bold = P?.bold ?? 1;
	const rouge = look.rouge ?? (soft ? (look.child ? 0.3 : look.woman ? 0.6 : 0.32) : look.child ? 0 : look.woman ? 0.75 : 0);
	const blush = look.blush ?? (soft ? 0.16 : 0);
	g.lineCap = 'round';
	g.lineJoin = 'round';

	const [right, left] = marks.eyes;
	const r = (right.r + left.r) / 2;
	const eyeY = (right.mid[1] + left.mid[1]) / 2;
	// white brows would be lost on the skin: a pale brow is drawn a shade greyer than the hair it goes with
	const browCol = new THREE.Color(look.brow ?? ink);
	const pale = THREE.MathUtils.smoothstep(Math.max(browCol.r, browCol.g, browCol.b), 0.45, 0.85);
	const browInk = `#${browCol.lerp(new THREE.Color('#8f8580'), pale * 0.55).getHexString(THREE.SRGBColorSpace)}`;
	const crisp = `blur(${Math.max(0.4, (r * k) / (soft ? 50 : 90))}px)`;
	const apart = left.c[0] - right.c[0];
	// the skin's second tone, as the cel shades it (bodyFace's `cel`); where the skin's colour is not told, a warm darkening
	const shade = look.skin ? `#${new THREE.Color(look.skin).multiply(soft ? new THREE.Color().setRGB(0.9, 0.68, 0.53) : new THREE.Color().setRGB(0.95, 0.79, 0.66)).getHexString(THREE.SRGBColorSpace)}` : 'rgba(170, 96, 52, 0.3)';
	// another people's eyes are deep set under a brow that stands clear of them, with a fold in the upper lid
	const deep = P?.deep ?? 0;
	const sitting = man && !P?.clear && !soft;
	/** Nothing drawn about an eye comes nearer the face's middle line than this: seen from beside, it would show on the outline. */
	const off = (x: number, s: number) => s * Math.max(s * x, apart * 0.1);

	// warmth in the cheeks, only where a look asks for it: a flat oval, as a cel is painted
	if (blush > 0)
		for (const [eye, s] of [
			[right, -1],
			[left, 1]
		] as [EyeMark, number][]) {
			g.fillStyle = `rgba(240, 132, 112, ${blush})`;
			// (brushed in, in the painted look: an oval with no edge)
			if (soft) g.filter = `blur(${(r * k) / 2.2}px)`;
			g.beginPath();
			g.ellipse(eye.mid[0] + s * r * 0.55, eye.mid[1] - r * 2.2, r * (soft ? 0.75 : 1.1), r * (soft ? 0.42 : 0.6), 0, 0, Math.PI * 2);
			g.fill();
			g.filter = 'none';
		}

	// a people's own mark on the skin: a red mark on the brow, or patches of red ochre on the cheeks, brow and chin
	if (P?.mark === 'tilaka') {
		g.fillStyle = '#b3262b';
		g.beginPath();
		g.ellipse(0, eyeY + apart * 0.62, apart * (man ? 0.034 : 0.05), apart * (man ? 0.085 : 0.05), 0, 0, Math.PI * 2);
		g.fill();
	} else if (P?.mark === 'ochre') {
		g.fillStyle = 'rgba(168, 52, 38, 0.85)';
		for (const [x, y, w, h] of [
			[-0.7, -0.72, 0.27, 0.2],
			[0.7, -0.72, 0.27, 0.2],
			[0, 0.66, 0.1, 0.09],
			[0, NaN, 0.13, 0.08]
		]) {
			g.beginPath();
			g.ellipse(apart * x, Number.isNaN(y) ? marks.chin + apart * 0.14 : eyeY + apart * y, apart * w, apart * h, 0, 0, Math.PI * 2);
			g.fill();
		}
	}

	// the nose is one bold angular stroke of ink, as heavy as the outline, so it reads from straight ahead: down
	// one side of the ridge from below the eyes to the tip, then hooked back under it
	{
		const { tip, base } = marks.nose;
		const y = base + (tip - base) * 0.35;
		const rise = eyeY - y;
		g.filter = crisp;
		g.strokeStyle = ink;
		g.lineJoin = 'miter';
		g.lineCap = 'round';
		g.lineWidth = r * (man ? 0.17 : 0.13);
		g.beginPath();
		const N = P?.nose;
		if (soft) {
			// the painted look draws no line down the nose: the form's own shade shows it, and the paint adds only the two
			// nostrils, a warm shadow under the tip, and for a high nose the shaded plane of its far side
			const tipY = tip - apart * (N?.tip ?? 0);
			const low = tipY - apart * (N?.low ?? 0.075);
			const wing = apart * (N?.wing ?? 0.15) * (man ? 1 : 0.85);
			g.filter = `blur(${(r * k) / 14}px)`;
			if (N) {
				g.fillStyle = shade;
				g.beginPath();
				g.moveTo(apart * 0.01, eyeY + apart * N.top);
				g.quadraticCurveTo(apart * (0.08 + 0.08 * N.bow), (eyeY + apart * N.top + tipY) / 2, wing, tipY - apart * 0.02);
				g.lineTo(apart * 0.02, low);
				g.closePath();
				g.fill();
			}
			else {
				// the side of the nose away from the light, from beside the eye down to the wing, and a light down the ridge
				g.filter = `blur(${(r * k) / 7}px)`;
				g.fillStyle = 'rgba(176, 92, 58, 0.34)';
				g.beginPath();
				g.moveTo(apart * 0.07, eyeY + apart * 0.02);
				g.quadraticCurveTo(apart * 0.1, (eyeY + tipY) / 2, wing * 1.05, tipY);
				g.lineTo(wing * 0.5, low);
				g.lineTo(apart * 0.03, tipY + apart * 0.05);
				g.closePath();
				g.fill();
			}
			g.filter = `blur(${(r * k) / 9}px)`;
			g.fillStyle = 'rgba(255, 244, 226, 0.26)';
			g.beginPath();
			g.ellipse(-apart * 0.012, tipY + apart * 0.035, apart * 0.035, apart * 0.05, 0, 0, Math.PI * 2);
			g.fill();
			g.filter = `blur(${(r * k) / 14}px)`;
			g.fillStyle = 'rgba(150, 62, 38, 0.7)';
			g.beginPath();
			g.ellipse(0, low - apart * 0.02, wing * 0.95, apart * 0.034, 0, 0, Math.PI * 2);
			g.fill();
			g.filter = `blur(${(r * k) / 40}px)`;
			g.fillStyle = 'rgba(70, 28, 20, 0.8)';
			for (const s of [-1, 1]) {
				g.beginPath();
				g.ellipse(s * wing * 0.5, low + apart * 0.006, wing * 0.2, apart * 0.012, s * 0.35, 0, Math.PI * 2);
				g.fill();
			}
		} else if (N) {
			// a high nose shows from the front as a drawing shows it: the shaded plane of its far side, a line down
			// that side from the brow, the wing's curve, the line under the tip and the other nostril
			const tipY = tip - apart * N.tip;
			const top = eyeY + apart * N.top;
			const wing = apart * N.wing * (man ? 1 : 0.85);
			const low = tipY - apart * N.low;
			g.filter = 'none';
			g.fillStyle = shade;
			g.beginPath();
			g.moveTo(apart * 0.01, top);
			g.quadraticCurveTo(apart * (0.08 + 0.08 * N.bow), (top + tipY) / 2, wing, tipY - apart * 0.02);
			g.lineTo(apart * 0.02, low);
			g.closePath();
			g.fill();
			g.filter = crisp;
			g.lineJoin = 'round';
			// (the line down the nose's side lies on a steep plane, and is drawn thin: seen from beside, it is as wide again)
			const heavy = r * (man ? 0.17 : 0.13) * N.heavy;
			g.lineWidth = heavy * 0.42;
			g.beginPath();
			g.moveTo(apart * 0.05, top);
			g.quadraticCurveTo(apart * (0.09 + 0.11 * N.bow), (top + tipY) / 2 + apart * 0.06 * N.bow, wing * 0.86, tipY + apart * 0.05);
			g.stroke();
			g.lineWidth = heavy;
			g.beginPath();
			g.moveTo(wing * 0.86, tipY + apart * 0.05);
			g.quadraticCurveTo(wing * 1.12, tipY - apart * 0.03, wing * 0.8, low + apart * 0.015);
			g.quadraticCurveTo(apart * 0.02, low - apart * (0.015 + 0.02 * N.bow), -wing * 0.62, low + apart * 0.02);
			g.stroke();
			// the near nostril's wing: a short hook
			g.lineWidth *= 0.7;
			g.beginPath();
			g.moveTo(-wing * 0.62, low + apart * 0.02);
			g.quadraticCurveTo(-wing * 1.05, low + apart * 0.03, -wing * 0.9, tipY + apart * 0.01);
			g.stroke();
		} else {
			g.moveTo(r * 0.1, y + rise * (man ? 0.72 : 0.5));
			g.lineTo(r * (man ? 0.48 : 0.4), y + r * 0.16);
			g.lineTo(-r * (man ? 0.12 : 0.06), y - r * 0.04);
			g.stroke();
		}
		g.lineJoin = 'round';
		g.filter = 'none';
	}

	// the mouth is one inked line; a woman's lower lip is coloured, and her corners and a child's are lifted
	const all = marks.mouth.line;
	const mx = (all[0][0] + all[all.length - 1][0]) / 2;
	const half = ((all[all.length - 1][0] - all[0][0]) / 2) * (man ? 0.78 : look.child ? 0.6 : 0.7) * (look.painted ? 1.25 : 1) * (look.mood === 'surprise' ? 0.4 : look.mood === 'laugh' ? 1.5 : look.mood === 'smile' ? 1.3 : 1);
	// the measured line wanders with the lips' modelling; a drawn mouth is one clean curve through it
	const mid = all.filter(([x]) => Math.abs(x - mx) <= half);
	let s2 = 0;
	let s4 = 0;
	let t0 = 0;
	let t2 = 0;
	for (const [x, y] of mid) {
		const u2 = (x - mx) ** 2;
		s2 += u2;
		s4 += u2 * u2;
		t0 += y;
		t2 += y * u2;
	}
	const det = mid.length * s4 - s2 * s2;
	// (the painted look's mouth is a closed smile)
	const mood = look.mood;
	const lift = ((soft ? (man ? 0.18 : 0.2) : man ? 0 : 0.1) + (mood === 'smile' ? 0.42 : mood === 'laugh' ? 0.4 : mood === 'angry' ? -0.2 : mood === 'sad' ? -0.26 : 0)) * r;
	const curve = THREE.MathUtils.clamp(det > 0 ? ((mid.length * t2 - s2 * t0) / det) * half * half : 0, -0.06 * r, 0.1 * r) + lift;
	const level = (t0 - ((curve - lift) / (half * half)) * s2) / mid.length;
	const line: [number, number][] = [];
	for (let i = 0; i <= 32; i++) {
		const u = -1 + (2 * i) / 32;
		line.push([mx + u * half, level + curve * u * u]);
	}
	const x0 = line[0][0];
	const x1 = line[line.length - 1][0];
	const bow = (x: number) => Math.max(0, 1 - ((x - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2);
	const midY = line[Math.floor(line.length / 2)][1];
	g.filter = crisp;
	const beard = man ? P?.beard : undefined;
	if (beard) {
		// hair on the face is one flat shape in the brow's colour, laid under the mouth's own line
		const a = apart;
		const under = midY - marks.mouth.lower * 1.7;
		// (measured from under the nose as it is drawn: a high nose's own measure runs low)
		const noseLow = P?.nose ? marks.nose.tip - a * (P.nose.tip + P.nose.low) : marks.nose.base;
		const top = midY + (noseLow - midY) * 0.86;
		const w = half * 1.34;
		g.fillStyle = browInk;
		for (const s of [-1, 1]) {
			g.beginPath();
			g.moveTo(-s * a * 0.02, top);
			if (beard === 'curl') {
				// a thin bar under the nose, its ends carried out past the mouth and turned up
				g.quadraticCurveTo(s * w * 0.7, top + a * 0.02, s * w * 1.25, top + a * 0.05);
				g.quadraticCurveTo(s * w * 0.8, top - a * 0.2, -s * a * 0.02, top - a * 0.11);
				g.closePath();
				g.fill();
				continue;
			}
			g.quadraticCurveTo(s * w * 0.55, top + a * 0.02, s * w, midY - a * 0.01);
			if (beard === 'droop') {
				// (its ends hang past the corners of the mouth and run out to a point)
				g.lineTo(s * w * 1.28, midY - a * 0.5);
				g.lineTo(s * w * 0.84, midY + a * 0.01);
			}
			g.quadraticCurveTo(s * w * 0.5, midY + a * 0.03, -s * a * 0.02, midY + marks.mouth.upper * 0.5);
			g.closePath();
			g.fill();
		}
		g.beginPath();
		if (beard === 'full') {
			// down the cheek from before the ear to the corner of the mouth, under the lip, and away past the chin
			g.moveTo(-a * 1.5, marks.nose.tip + a * 0.12);
			g.lineTo(-a * 0.8, midY + a * 0.1);
			g.lineTo(-w, midY - a * 0.02);
			g.quadraticCurveTo(-half * 0.6, under - a * 0.02, 0, under);
			g.quadraticCurveTo(half * 0.6, under - a * 0.02, w, midY - a * 0.02);
			g.lineTo(a * 0.8, midY + a * 0.1);
			g.lineTo(a * 1.5, marks.nose.tip + a * 0.12);
			g.lineTo(a * 1.5, marks.chin - a * 0.8);
			g.lineTo(-a * 1.5, marks.chin - a * 0.8);
		} else if (beard === 'droop') {
			// a tuft under the lip
			g.moveTo(-a * 0.1, under);
			g.lineTo(a * 0.1, under);
			g.lineTo(0, under - a * 0.34);
		}
		g.closePath();
		g.fill();
	}
	if (rouge > 0) {
		g.fillStyle = lips;
		g.globalAlpha = rouge;
		g.beginPath();
		line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
		for (let i = line.length - 1; i >= 0; i--) g.lineTo(line[i][0], line[i][1] - marks.mouth.lower * 0.75 * bow(line[i][0]));
		g.closePath();
		g.fill();
	}
	if (soft) {
		// the upper lip, deeper than the lower, and a warm shade under the lower one
		g.fillStyle = '#a84a48';
		g.globalAlpha = Math.min(1, rouge * 1.3);
		g.beginPath();
		line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
		for (let i = line.length - 1; i >= 0; i--) g.lineTo(line[i][0], line[i][1] + marks.mouth.upper * 0.42 * Math.sqrt(bow(line[i][0])) * (1 - 0.2 * bow(line[i][0]) ** 6));
		g.closePath();
		g.fill();
		g.globalAlpha = 0.45;
		g.fillStyle = 'rgb(150, 62, 38)';
		g.filter = `blur(${(r * k) / 12}px)`;
		g.beginPath();
		g.ellipse(mx, midY - marks.mouth.lower * 1.25, half * 0.5, marks.mouth.lower * 0.22, 0, 0, Math.PI * 2);
		g.fill();
		g.filter = crisp;
	}
	g.globalAlpha = 1;
	g.fillStyle = soft ? '#57201e' : ink;
	g.beginPath();
	const brush = (x: number) => r * (soft ? 0.026 + 0.04 * Math.sqrt(bow(x)) : 0.022 + 0.04 * Math.sqrt(bow(x)));
	line.forEach(([x, y], i) => (i ? g.lineTo(x, y + brush(x)) : g.moveTo(x, y + brush(x))));
	for (let i = line.length - 1; i >= 0; i--) g.lineTo(line[i][0], line[i][1] - brush(line[i][0]));
	g.closePath();
	g.fill();
	if (mood === 'laugh' || mood === 'surprise') {
		// an open mouth is one dark shape with ink round it: under the line in laughter, a small oval in surprise
		g.fillStyle = '#5c1a20';
		g.strokeStyle = ink;
		g.lineWidth = r * 0.06;
		g.beginPath();
		if (mood === 'laugh') {
			line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
			g.quadraticCurveTo(mx, midY - r * 1.7, line[0][0], line[0][1]);
		} else g.ellipse(mx, midY - r * 0.16, r * 0.28, r * 0.38, 0, 0, Math.PI * 2);
		g.closePath();
		g.fill();
		g.stroke();
		if (mood === 'laugh') {
			g.fillStyle = '#e07a7a';
			g.beginPath();
			g.ellipse(mx, midY - r * 0.56, half * 0.36, r * 0.13, 0, 0, Math.PI * 2);
			g.fill();
		}
	}
	if (soft) {
		// the corners of a smile: a small dark dab at either end of the line
		for (const [x, y] of [line[0], line[line.length - 1]]) {
			g.beginPath();
			g.ellipse(x, y, r * 0.05, r * 0.04, 0, 0, Math.PI * 2);
			g.fill();
		}
	}
	if (man && !soft) {
		// the short stroke a drawing puts under a man's lower lip
		g.strokeStyle = ink;
		g.lineWidth = r * 0.045;
		g.beginPath();
		g.moveTo(mx - r * 0.22, midY - marks.mouth.lower * 1.35);
		g.lineTo(mx + r * 0.22, midY - marks.mouth.lower * 1.35);
		g.stroke();
	}
	g.filter = 'none';

	for (const [eye, s] of [
		[right, -1],
		[left, 1]
	] as [EyeMark, number][]) {
		const { wide, xAt, topAt, botAt } = along(eye, s);
		const heavy = (look.woman ? 1.3 : 1) * bold * (soft ? 1.1 : 1);
		const cutOf = look.eyes;
		/** How thick the upper lid's ink is along the eye. */
		const lidInk = (t: number) => r * heavy * (0.1 + 0.24 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.62 + 0.1)), 1.4) * (0.35 + 0.65 * t));
		if (deep > 0) {
			// the socket's shade: one flat crescent between the lid and the brow, dying away at both corners
			g.filter = 'none';
			g.fillStyle = shade;
			g.beginPath();
			const reach = r * (man ? 0.46 : 0.4) * Math.sqrt(deep);
			for (let i = 0; i <= 14; i++) {
				const t = (0.96 * i) / 14;
				const x = off(xAt(t), s);
				if (i) g.lineTo(x, topAt(t) + r * 0.02 + reach * Math.pow(Math.sin(Math.PI * (i / 14)), 0.6));
				else g.moveTo(x, topAt(t) + r * 0.02);
			}
			for (let i = 14; i >= 0; i--) g.lineTo(off(xAt((0.96 * i) / 14), s), topAt((0.96 * i) / 14) + r * 0.02);
			g.closePath();
			g.fill();
		}
		g.filter = crisp;
		if (P?.fold || cutOf === 'sleepy') {
			// the fold of a double eyelid: a thin line over the lid, following it
			g.strokeStyle = ink;
			g.lineWidth = r * 0.04;
			g.beginPath();
			for (let i = 0; i <= 16; i++) {
				const t = 0.08 + (0.9 * i) / 16;
				const y = topAt(t) + lidInk(t) + r * (0.07 + 0.09 * Math.sin(Math.PI * t));
				if (i) g.lineTo(xAt(t), y);
				else g.moveTo(xAt(t), y);
			}
			g.stroke();
		}

		// the upper lid in ink: thin at the inner corner, heaviest past the middle, carried out and up beyond the outer corner
		g.fillStyle = ink;
		g.beginPath();
		// (a fox's eye and a hawk's run out to a long point; a round eye has none)
		const tail = cutOf === 'fox' ? 1.7 : cutOf === 'hawk' ? 1.4 : cutOf === 'round' ? 0.3 : 1;
		const outX = xAt(1) + s * wide * (look.woman ? 0.2 : 0.1) * tail;
		const outY = topAt(1) + r * (look.woman ? 0.36 : 0.16) * Math.sqrt(tail);
		for (let i = 0; i <= 24; i++) {
			const t = i / 24;
			const y = topAt(t) - r * 0.04;
			if (i) g.lineTo(xAt(t), y);
			else g.moveTo(xAt(t), y);
		}
		g.lineTo(outX, outY);
		for (let i = 24; i >= 0; i--) {
			const t = i / 24;
			g.lineTo(xAt(t), topAt(t) + lidInk(t));
		}
		g.closePath();
		g.fill();

		// the lower lid: a thin line, under the whole of a man's eye and the outer part of a woman's or a child's
		g.strokeStyle = ink;
		// (all the way round, and heavier, where kohl is worn)
		const lined = !soft && (man || !!P?.kohl || cutOf === 'fox' || cutOf === 'hawk');
		if (soft) g.globalAlpha = 0.55;
		g.lineWidth = r * (P?.kohl ? (man ? 0.07 : 0.09) : cutOf === 'fox' || cutOf === 'hawk' ? 0.065 : 0.05);
		g.beginPath();
		for (let i = 0; i <= 16; i++) {
			const t = (lined ? 0.04 : 0.5) + ((lined ? 0.96 : 0.5) * i) / 16;
			const y = botAt(t) - r * 0.025;
			if (i) g.lineTo(xAt(t), y);
			else g.moveTo(xAt(t), y);
		}
		g.stroke();
		g.globalAlpha = 1;

		g.fillStyle = browInk;
		g.beginPath();
		const steps = 28;
		if (sitting) {
			// a man's brow: a heavy wedge of ink standing on the eye. Blunt beside the nose, it thickens to a peak past
			// the middle and runs out to a point beyond the outer corner.
			const edge = browEdge(eye, s, look.mood);
			const t0 = -0.24;
			const t1 = 1.3;
			const peak = 0.66;
			const lid = Math.max(...eye.top);
			g.moveTo(off(xAt(t0), s), edge(t0) - r * 0.02);
			g.lineTo(off(xAt(t0), s), edge(t0) + r * 0.34 * bold);
			g.lineTo(xAt(peak), Math.max(edge(peak), lid) + r * 0.5 * bold);
			g.lineTo(xAt(t1), edge(t1) + r * 0.04);
			g.lineTo(xAt(1), edge(1) - r * 0.02);
		} else {
			// a woman's is a thin arch well above the lid; a child's is short, thick and level; and the brow of a man
			// whose eyes are deep set is a heavy bar standing clear of the eye, climbing outward
			const bx0 = off(xAt(0) - s * wide * (man ? 0.16 : 0.06), s);
			const bx1 = xAt(1) + s * wide * (look.child ? 0.06 : 0.14);
			const by = eye.mid[1] + eye.high * 0.5 + r * (look.child ? 0.44 : man ? 0.5 : 0.52);
			const thick = r * (look.child ? (soft ? 0.2 : 0.3) : man ? (soft ? 0.28 : 0.34) : soft ? 0.15 : 0.17) * (look.people ? bold * (man ? 1 : 1.25) : 1);
			const arch = look.child ? 0.06 : man ? 0.08 : 0.16;
			const climb = look.child ? 0.06 : man ? 0.3 : 0.14;
			const [moodLift, moodTilt] = look.mood ? MOOD_BROW[look.mood] : [0, 0];
			const browY = (t: number) => by + r * (moodLift + moodTilt * (0.5 - t)) * 1.3 + r * (arch * Math.sin(Math.PI * Math.min(1, t * 1.2)) + climb * t - (0.5 * Math.max(0, t - 0.68) ** 2) / 0.32);
			const browW = (t: number) => thick * Math.min(1, 0.45 + t * 3) * (1 - 0.82 * Math.max(0, (t - 0.45) / 0.55) ** 1.5);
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
		}
		g.closePath();
		g.fill();
		g.filter = 'none';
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
 * The eyes as one picture of both eyeballs seen from straight ahead, drawn on this face's own openings,
 * after the author's concept art: a clean white, and in it a tall dark oval hung from the upper lid, dark
 * above and grey below, with one small catchlight. A man's eye is cut straight across the top by his brow
 * (`browEdge`); a woman's oval is wider and cut by both lids; a child's is narrow and tall.
 */
export function paintEyes(marks: FaceMarks, look: FaceLook = {}): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = EYE_W;
	c.height = EYE_H;
	const g = c.getContext('2d')!;
	const rect = eyeRect(marks);
	const k = EYE_W / rect.w;
	const man = !look.woman && !look.child;
	const soft = !!look.painted;
	const ink = look.ink ?? INK;
	// a shade under paper white: the hall's bloom takes anything brighter for a lamp
	// (and warmer and lower in the painted look, whose white is a painted one)
	g.fillStyle = soft ? '#e6ddd0' : '#f1eee9';
	g.fillRect(0, 0, EYE_W, EYE_H);
	g.setTransform(k, 0, 0, -k, -rect.x0 * k, EYE_H + rect.y0 * k);
	marks.eyes.forEach((eye) => {
		const s = eye.mid[0] > 0 ? 1 : -1;
		const { wide, xAt, topAt, botAt } = along(eye, s);
		// where the iris stands along the eye, and the lids above and below it there
		const at = 0.5;
		const cx = xAt(at);
		// (a brow that stands clear of the eye does not cut it)
		const edge = man && !soft && !(look.people && PEOPLE_DRAWN[look.people].clear) ? browEdge(eye, s, look.mood) : null;
		// lids set otherwise than the plain eye's open on more or less of the ball: the iris is fitted to what shows
		const lids = lidsOf(look.eyes, man && !!look.people && PEOPLE_DRAWN[look.people].clear);
		const level = eye.c[1];
		const lidTop = lids ? level + (topAt(at) - level) * Math.min(1.1, lids.top) : topAt(at);
		const top = edge ? Math.min(edge(at), lidTop) : lidTop;
		const bot = lids ? level + (botAt(at) - level) * Math.min(1.1, lids.bottom) : botAt(at);
		const open = Math.max(top - bot, eye.high * 0.4);
		// (a man's iris is hung from the brow that cuts his eye; where no brow cuts it, it sits in the opening as a woman's does)
		const hung = !!edge;
		const ry = open * (hung ? 0.47 : 0.56);
		const rx = Math.min(wide * (hung ? 0.2 : look.child ? 0.22 : 0.24), ry * (hung ? 0.86 : look.child ? 0.8 : 0.92));
		const cy = hung ? top - ry * 0.9 : bot + open * 0.57;
		g.save();
		g.beginPath();
		g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
		g.clip();
		// flat, as a cel: dark, with a paler crescent along the lower edge
		// (a coloured iris is that colour darkened, with the colour itself in the crescent and a dark pupil)
		// (the painted look's eye is brown where no colour is told, and never the drawing's black)
		const hue = look.iris ? new THREE.Color(look.iris) : soft ? new THREE.Color('#7a5238') : null;
		g.fillStyle = hue ? `#${hue.clone().multiplyScalar(0.45).getHexString(THREE.SRGBColorSpace)}` : '#1d1919';
		g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
		if (hue) {
			g.fillStyle = '#161313';
			g.beginPath();
			g.ellipse(cx, cy + ry * 0.1, rx * 0.42, ry * 0.42, 0, 0, Math.PI * 2);
			g.fill();
		}
		g.fillStyle = hue ? `#${hue.getHexString(THREE.SRGBColorSpace)}` : '#6f696a';
		g.beginPath();
		g.ellipse(cx + rx * 0.1, cy - ry * 0.62, rx * 0.66, ry * 0.3, 0, 0, Math.PI * 2);
		g.fill();
		g.strokeStyle = '#161313';
		g.lineWidth = rx * 0.3;
		g.beginPath();
		g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
		g.stroke();
		g.restore();
		if (soft) {
			// the lid's shadow, lying across the top of the eye
			const lidAt = (t: number) => (lids ? level + (topAt(t) - level) * Math.min(1.1, lids.top) : topAt(t));
			g.fillStyle = 'rgba(66, 36, 30, 0.3)';
			g.beginPath();
			for (let i = 0; i <= 16; i++) g.lineTo(xAt(i / 16), lidAt(i / 16) + open * 0.1);
			for (let i = 16; i >= 0; i--) g.lineTo(xAt(i / 16), lidAt(i / 16) - open * 0.2);
			g.closePath();
			g.fill();
		}
		// one hard catchlight, on the same side in both eyes
		g.fillStyle = '#ffffff';
		g.beginPath();
		g.ellipse(cx - rx * 0.36, cy + ry * 0.42, rx * 0.26, rx * 0.26, 0, 0, Math.PI * 2);
		g.fill();
		if (edge) {
			// the brow's ink, carried across the top of the eye
			g.fillStyle = ink;
			g.beginPath();
			g.moveTo(xAt(-0.4), edge(-0.4));
			g.lineTo(xAt(1.4), edge(1.4));
			g.lineTo(xAt(1.4), edge(1.4) + eye.high * 3);
			g.lineTo(xAt(-0.4), edge(-0.4) + eye.high * 3);
			g.closePath();
			g.fill();
		}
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
 * The painted look's shade, after the Rodin Hallakgungi's baked skin: the form turns from the same light
 * through a saturated warm band into terracotta, the edge of the shade wavers as a brush's would, and
 * whatever faces down (under the jaw, the nose, the brow) is shaded too.
 */
const SOFT_GLSL = `{
		vec3 cN = normalize(vCelN);
		float cWave = sin(vCelP.x * 31.0 + vCelP.y * 23.0) * sin(vCelP.y * 29.0 - vCelP.z * 37.0) * 0.035;
		float cLit = smoothstep(-0.3, 0.7, dot(cN, normalize(vec3(-0.6, 0.55, 0.5))) + cWave);
		cLit *= 1.0 - 0.85 * (1.0 - smoothstep(-0.75, -0.1, cN.y + cWave));
		// (and the form's edge, turning away from whoever looks, goes warm)
		cLit *= 1.0 - 0.45 * pow(1.0 - clamp(cN.z, 0.0, 1.0), 2.5);
		cLit *= 1.0 - max(0.8 * vCelUnder.x * (1.0 - smoothstep(-0.6, -0.25, cN.y)), 0.4 * smoothstep(0.2, 1.0, vCelUnder.y));
		float cBand = cLit * (1.0 - cLit) * 4.0;
		outgoingLight *= mix(vec3(0.8, 0.52, 0.38), vec3(1.0), cLit) * mix(vec3(1.0), vec3(1.04, 0.86, 0.74), cBand * 0.5);
	}`;

/**
 * Make a plain material a cel: it keeps the colour it was painted, whatever the hall's light (the tone
 * curve is run backwards, as the character sheets' own materials do in character/cel.ts), and with
 * `shaded` it takes one flat warmer tone where the form turns from a light held up and to the left of
 * whoever is looking. Lit by the scene instead (three's toon material), a skin went dark brown in a
 * hall lit mostly by its sky.
 */
function cel<T extends THREE.Material>(mat: T, shaded: boolean | 'soft'): T {
	// how far this draw is dimmed by a hall's veil: see `onBeforeRender` below
	const dim = { value: 0 };
	mat.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, sceneUniforms(), { uCelDim: dim });
		shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 celUnder;\nvarying vec3 vCelN;\nvarying vec2 vCelUnder;\nvarying vec3 vCelP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvCelN = normalize(normalMatrix * normal);\n\tvCelUnder = celUnder;\n\tvCelP = position;');
		shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vCelN;\nvarying vec2 vCelUnder;\nvarying vec3 vCelP;\nuniform float uAgainst;\nuniform float uCelDim;\n${TO_SCENE_GLSL}`).replace(
			'#include <opaque_fragment>',
			`${shaded === 'soft' ? SOFT_GLSL : shaded ? 'outgoingLight *= mix(vec3(0.95, 0.79, 0.66), vec3(1.0), step(-0.22, dot(normalize(vCelN), normalize(vec3(-0.45, 0.6, 0.66)))) * (1.0 - max(step(0.5, vCelUnder.x) * (1.0 - step(-0.42, normalize(vCelN).y)), step(1.0, vCelUnder.y))));' : ''}
	outgoingLight = mix(outgoingLight, vec3(0.085, 0.09, 0.12) + outgoingLight * 0.16, uAgainst);
	// under a hall's veil the paint gives way to the plain colour a lit thing would have, which dims without turning orange
	outgoingLight = mix(toScene(outgoingLight), outgoingLight * 2.0, smoothstep(0.0, 0.5, uCelDim));
	#include <opaque_fragment>`
		);
	};
	mat.customProgramCacheKey = () => `cel5:${shaded}`;
	// the paint is worked back from the screen, so it has to know the renderer's exposure
	// and whether it is drawn under a hall's veil or after it, as the chosen piece (the veil's own draw comes
	// between the two, so the value is sent again for the piece)
	mat.onBeforeRender = (renderer, _scene, _camera, _geometry, object) => {
		CEL.exposure.value = renderer.toneMappingExposure;
		dim.value = object.renderOrder > VEIL_ORDER ? 0 : CEL.veil.value;
	};
	mat.userData.owned = true;
	// no cast shadow lands on a cel (`flat` tells whoever makes its mesh)
	mat.userData.flat = true;
	return mat;
}

/** Skin painted flat, as a cel: one tone in the light and one warmer tone in the shade. `painted` shades it softly instead. */
export function skinMaterial(map: THREE.Texture | null, painted = false): THREE.MeshBasicMaterial {
	return cel(new THREE.MeshBasicMaterial({ map }), painted ? 'soft' : true);
}

/** How far the inked outline stands off the skin, metres. */
const INK_WIDE = 0.0021;

/** The inked outline: the same skin drawn inside out in ink, pushed out along its normals. */
function inkMaterial(m: RelicMats): THREE.Material {
	return cached(m, 'face:ink', () => {
		const mat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
		mat.onBeforeCompile = (shader) => {
			shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n\ttransformed += normalize(normal) * ${INK_WIDE.toFixed(4)};`);
		};
		mat.userData.owned = true;
		return mat;
	});
}

/**
 * The meshes of a drawn face for a posed body: the eyeballs with their painted irises, and the paint of
 * the face on its second skin. The eyes are ordinary solid things and may be fused with the rest of a
 * figure. The paint is not: it is see-through, and it is drawn in its own turn straight after every
 * solid thing (`renderOrder` 1, blended, but not in the see-through pass), so that it always lies on
 * the skin under it, and a veil or a gauze drawn later still falls over it. `key` names the body the
 * paint was measured on (the paint is kept, one picture a body and look).
 */
export function faceMeshes(m: RelicMats, body: { eyes: THREE.BufferGeometry; face?: THREE.BufferGeometry; marks?: FaceMarks; outline?: THREE.BufferGeometry }, key: string, look: FaceLook = {}): { eyes: THREE.Mesh; paint: THREE.Mesh | null; ink: THREE.Mesh | null } {
	const eye = cached(m, `face:eye:${body.marks ? key : ''}:${look.child ? 'c' : ''}${look.people ?? ''}:${look.eyes ?? ''}:${look.iris ?? ''}:${look.painted ? 'p' : ''}:${look.mood ?? ''}`, () => {
		// the eye is paint too: a modelled ball in a socket goes grey in its own shade
		const map = body.marks ? paintEyes(body.marks, look) : null;
		const mat = cel(new THREE.MeshBasicMaterial({ map, color: map ? '#ffffff' : '#e9e5df' }), false);
		return mat;
	});
	const eyes = new THREE.Mesh(body.eyes, eye);
	eyes.userData.body = true;
	let paint: THREE.Mesh | null = null;
	if (body.face && body.marks) {
		const marks = body.marks;
		const mat = cached(m, `face:${key}:${look.woman ? 'w' : 'm'}${look.child ? 'c' : ''}:${look.ink ?? ''}:${look.brow ?? ''}:${look.rouge ?? ''}:${look.blush ?? ''}:${look.people ?? ''}:${look.lips ?? ''}:${look.eyes ?? ''}:${look.skin ?? ''}:${look.painted ? 'p' : ''}:${look.mood ?? ''}`, () => {
			const made = new THREE.MeshBasicMaterial({
				map: paintFace(marks, look),
				// blended, yet drawn with the solid things: see above
				transparent: false,
				blending: THREE.CustomBlending,
				blendSrc: THREE.SrcAlphaFactor,
				blendDst: THREE.OneMinusSrcAlphaFactor,
				depthWrite: false,
				polygonOffset: true,
				polygonOffsetFactor: -2,
				polygonOffsetUnits: -2
			});
			return cel(made, look.painted ? 'soft' : true);
		});
		paint = new THREE.Mesh(body.face, mat);
		paint.userData.body = true;
		paint.renderOrder = 1;
	}
	let inked: THREE.Mesh | null = null;
	if (body.outline) {
		inked = new THREE.Mesh(body.outline, inkMaterial(m));
		inked.userData.body = true;
	}
	return { eyes, paint, ink: inked };
}
