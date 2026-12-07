import * as THREE from 'three';

/**
 * A drawn face for a bare body: what the chronicle's stills paint rather than model. The look is the
 * stills of Hallakgungi: almond eyes under a heavy upper lash line that lifts at the outer corner, large
 * dark irises with one hard catchlight, a fold above the lid, straight dark brows, a small soft mouth,
 * warmth in the cheeks.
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

export type FaceLook = {
	/** Brows and lashes. */
	ink?: string;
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
	const lips = look.lips ?? '#c66a62';
	const rouge = look.rouge ?? (look.woman ? (look.child ? 0.5 : 0.72) : 0.36);
	const blush = look.blush ?? (look.child ? 0.3 : 0.2);
	g.lineCap = 'round';
	g.lineJoin = 'round';

	const [right, left] = marks.eyes;
	const r = (right.r + left.r) / 2;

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

	// the nose is not drawn at all: the stills leave it to the light

	// the lips: a tint above and below the line where they meet, and the line itself, darker at its middle
	const line = marks.mouth.line;
	const x0 = line[0][0];
	const x1 = line[line.length - 1][0];
	const bow = (x: number) => Math.max(0, 1 - ((x - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2);
	g.fillStyle = lips;
	g.globalAlpha = rouge;
	g.filter = `blur(${Math.max(1, (r * k) / 14)}px)`;
	g.beginPath();
	line.forEach(([x, y], i) => {
		// the upper lip dips at its middle, the bow
		const dip = 1 - 0.2 * Math.max(0, 1 - Math.abs(x - (x0 + x1) / 2) / (r * 0.3));
		const yy = y + marks.mouth.upper * Math.sqrt(bow(x)) * dip;
		if (i) g.lineTo(x, yy);
		else g.moveTo(x, yy);
	});
	for (let i = line.length - 1; i >= 0; i--) g.lineTo(line[i][0], line[i][1] - marks.mouth.lower * Math.sqrt(bow(line[i][0])) * 0.92);
	g.closePath();
	g.fill();
	g.filter = 'none';
	// the line is a brush stroke: full at the middle, running out to nothing at each corner, and wide
	// enough to cover the crease from whichever side the face is seen
	g.globalAlpha = 0.9;
	g.fillStyle = '#5a2a24';
	g.beginPath();
	const brush = (x: number) => r * (0.03 + 0.075 * Math.sqrt(bow(x)));
	line.forEach(([x, y], i) => (i ? g.lineTo(x, y + brush(x)) : g.moveTo(x, y + brush(x))));
	for (let i = line.length - 1; i >= 0; i--) g.lineTo(line[i][0], line[i][1] - brush(line[i][0]));
	g.closePath();
	g.fill();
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
		g.strokeStyle = 'rgba(120, 70, 56, 0.5)';
		g.lineWidth = r * 0.055;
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
		const outX = xAt(1) + s * wide * 0.17;
		const outY = topAt(1) + r * 0.3;
		for (let i = 0; i <= 24; i++) {
			const t = i / 24;
			const y = topAt(t) - r * 0.03;
			if (i) g.lineTo(xAt(t), y);
			else g.moveTo(xAt(t), y);
		}
		g.lineTo(outX, outY);
		for (let i = 24; i >= 0; i--) {
			const t = i / 24;
			const thick = r * heavy * (0.06 + 0.21 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.62 + 0.1)), 1.4) * (0.35 + 0.65 * t));
			g.lineTo(xAt(t), topAt(t) + thick);
		}
		g.closePath();
		g.fill();

		// the lower lid: a thin line under the outer part of the eye only
		g.strokeStyle = ink;
		g.globalAlpha = 0.55;
		g.lineWidth = r * 0.045 * heavy;
		g.beginPath();
		for (let i = 0; i <= 12; i++) {
			const t = 0.55 + (0.45 * i) / 12;
			const y = botAt(t) - r * 0.02;
			if (i) g.lineTo(xAt(t), y);
			else g.moveTo(xAt(t), y);
		}
		g.stroke();
		g.globalAlpha = 1;

		// the brow: straight, dark, close over the eye, tapering to its outer end
		const bx0 = xAt(0) - s * wide * 0.1;
		const bx1 = xAt(1) + s * wide * 0.2;
		const by = eye.mid[1] + eye.high * 0.5 + r * (look.child ? 0.7 : 0.62);
		const thick = r * (look.woman ? 0.34 : look.child ? 0.4 : 0.52);
		g.fillStyle = ink;
		g.globalAlpha = 0.92;
		g.filter = `blur(${Math.max(0.6, (r * k) / 40)}px)`;
		g.beginPath();
		const steps = 24;
		const browY = (t: number) => by + r * (0.1 * Math.sin(Math.PI * Math.min(1, t * 1.15)) - 0.2 * Math.max(0, t - 0.7) / 0.3 * (t - 0.7));
		for (let i = 0; i <= steps; i++) {
			const t = i / steps;
			const x = bx0 + (bx1 - bx0) * t;
			const w = thick * (0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, t * 1.6))) * (1 - 0.75 * Math.max(0, t - 0.55) / 0.45) * Math.min(1, 0.45 + t * 6);
			if (i) g.lineTo(x, browY(t) + w / 2);
			else g.moveTo(x, browY(t) + w / 2);
		}
		for (let i = steps; i >= 0; i--) {
			const t = i / steps;
			const x = bx0 + (bx1 - bx0) * t;
			const w = thick * (0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, t * 1.6))) * (1 - 0.75 * Math.max(0, t - 0.55) / 0.45) * Math.min(1, 0.45 + t * 6);
			g.lineTo(x, browY(t) - w / 2);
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

/**
 * The eye as a picture of the ball seen from straight ahead: the iris at the middle, as wide as `iris`
 * of the picture's half width. A dark brown iris, lighter toward its lower edge, a dark rim, the pupil,
 * the lid's shadow across the top, and one hard catchlight up and to one side.
 */
export function paintEye(iris: number, colour = '#6a3c20'): THREE.CanvasTexture {
	const S = 256;
	const c = document.createElement('canvas');
	c.width = c.height = S;
	const g = c.getContext('2d')!;
	const m = S / 2;
	const R = iris * m;
	// the white, shaded warm toward the top where the lid stands over it
	const white = g.createLinearGradient(0, m - R * 1.4, 0, m + R * 1.2);
	white.addColorStop(0, '#d0c5bf');
	white.addColorStop(0.45, '#f1ebe4');
	white.addColorStop(1, '#f6f1ea');
	g.fillStyle = white;
	g.fillRect(0, 0, S, S);
	const base = new THREE.Color(colour);
	const css = (col: THREE.Color, mul: number) => `rgb(${Math.round(Math.min(1, col.r * mul) * 255)}, ${Math.round(Math.min(1, col.g * mul) * 255)}, ${Math.round(Math.min(1, col.b * mul) * 255)})`;
	const body = g.createLinearGradient(0, m - R, 0, m + R);
	body.addColorStop(0, css(base, 0.22));
	body.addColorStop(0.4, css(base, 0.6));
	body.addColorStop(0.72, css(base, 1.25));
	body.addColorStop(1, css(base, 2.1));
	g.fillStyle = body;
	g.beginPath();
	g.arc(m, m, R, 0, Math.PI * 2);
	g.fill();
	g.strokeStyle = css(base, 0.22);
	g.lineWidth = R * 0.12;
	g.beginPath();
	g.arc(m, m, R * 0.94, 0, Math.PI * 2);
	g.stroke();
	g.fillStyle = '#0b0706';
	g.beginPath();
	g.arc(m, m, R * 0.34, 0, Math.PI * 2);
	g.fill();
	// the lid's shadow lies across the top of the iris
	const lid = g.createLinearGradient(0, m - R, 0, m - R * 0.1);
	lid.addColorStop(0, 'rgba(10, 6, 5, 0.75)');
	lid.addColorStop(1, 'rgba(10, 6, 5, 0)');
	g.fillStyle = lid;
	g.beginPath();
	g.arc(m, m, R, 0, Math.PI * 2);
	g.fill();
	// the catchlight, and a small second one opposite it
	g.fillStyle = '#ffffff';
	g.beginPath();
	g.ellipse(m - R * 0.36, m - R * 0.36, R * 0.17, R * 0.13, -0.5, 0, Math.PI * 2);
	g.fill();
	g.globalAlpha = 0.55;
	g.beginPath();
	g.arc(m + R * 0.34, m + R * 0.42, R * 0.07, 0, Math.PI * 2);
	g.fill();
	g.globalAlpha = 1;
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
	tex.anisotropy = 4;
	tex.userData.owned = true;
	return tex;
}

/** How wide the iris is drawn, as a share of the eye picture's half width; `eyeUV` and `paintEye` share it. */
export const IRIS = 0.5;

/**
 * Where each point of the eyeballs falls on the eye picture: the ball seen from straight ahead, its
 * middle on the middle of the opening between the lids, and the iris `irisR` across (metres).
 */
export function eyeUV(eyes: Float32Array, marks: FaceMarks, irisR: (eye: EyeMark) => number): Float32Array {
	const uv = new Float32Array((eyes.length / 3) * 2);
	for (let i = 0; i < eyes.length / 3; i++) {
		const eye = eyes[i * 3] < 0 ? marks.eyes[0] : marks.eyes[1];
		const k = IRIS / irisR(eye);
		const back = eyes[i * 3 + 2] < eye.c[2];
		// behind the ball's middle nothing shows: those points take the white at the picture's edge
		const dx = (eyes[i * 3] - eye.mid[0]) * k;
		const dy = (eyes[i * 3 + 1] - eye.mid[1] - eye.high * 0.03) * k;
		const far = back ? 0.98 / Math.max(0.001, Math.hypot(dx, dy)) : 1;
		uv[i * 2] = 0.5 + 0.5 * THREE.MathUtils.clamp(dx * (back ? Math.max(1, far) : 1), -0.99, 0.99);
		uv[i * 2 + 1] = 0.5 + 0.5 * THREE.MathUtils.clamp(dy * (back ? Math.max(1, far) : 1), -0.99, 0.99);
	}
	return uv;
}
