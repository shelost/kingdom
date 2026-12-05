import * as THREE from 'three';

/**
 * A painted face for the sculpt of Hallakgungi.
 *
 * The sculpt's eyes are sculpted shut and its mouth is a line, so the face is painted, the way a
 * cel-animated face is drawn over a model: rig-sculpt.py gives the face a second set of texture
 * coordinates (a projection straight onto it, along the way the head is turned) and renders the
 * sculpt's own texture as that projection sees it (`hallakgungi-face.png`). Here the sculpt's eyes,
 * brows and mouth are wiped off that picture with the skin around them, and drawn again, open and
 * moving, for each expression. Everything is drawn in the reference picture's pixels (512 across
 * 16 cm of face), onto a canvas twice that size.
 *
 * The look follows the worm's-eye stills of him (worm-hallak): almond eyes with a heavy upper lash
 * line that lifts at the outer corner, dark brown irises with one hard catchlight, a fold above the
 * lid, straight dark brows, a small mouth that smiles more on one side.
 */

/** What the face is doing. Every part blends, so one expression eases into the next. */
export type Face = {
	/** How open each eye is (0 shut, 1 open, more is wide). */
	open: [number, number];
	/** Lower lids pushed up by a smile (0 none, 1 the eyes become arcs). */
	squint: number;
	/** Brows: the whole brow up (+) or down (−), the inner ends up (+, sorrow) or down (−, anger). */
	brow: number;
	inner: number;
	/** The mouth: corners up (+) or down (−), how far it is open, how wide it is (1 at rest). */
	smile: number;
	jaw: number;
	wide: number;
	/** A smile that leans to his left side (the sly one in the stills). */
	lean: number;
	/** Pink in the cheeks, tears on them, and wet eyes. */
	blush: number;
	tears: number;
	/** Where the eyes look, in the picture's pixels (x to his left, y down). */
	look: [number, number];
	/** Pupils smaller and the irises ringed with white: surprise. */
	shock: number;
};

export const FACES = {
	calm: { open: [0.82, 0.82], squint: 0.18, brow: 0, inner: 0, smile: 0.25, jaw: 0, wide: 1, lean: 0.3, blush: 0, tears: 0, look: [0, 0], shock: 0 },
	smile: { open: [0.9, 0.9], squint: 0.45, brow: 0.6, inner: 0.1, smile: 1, jaw: 0, wide: 1.06, lean: 0.55, blush: 0.25, tears: 0, look: [0, 0], shock: 0 },
	laugh: { open: [0.2, 0.2], squint: 1, brow: 1.4, inner: 0.3, smile: 1, jaw: 0.75, wide: 1.14, lean: 0.15, blush: 0.5, tears: 0, look: [0, 0], shock: 0 },
	sad: { open: [0.72, 0.72], squint: 0.05, brow: -0.3, inner: 1, smile: -0.6, jaw: 0, wide: 0.92, lean: 0, blush: 0.1, tears: 0, look: [0, 5], shock: 0 },
	cry: { open: [0.45, 0.45], squint: 0.55, brow: -0.2, inner: 1.3, smile: -0.85, jaw: 0.45, wide: 1, lean: 0, blush: 0.55, tears: 1, look: [0, 3], shock: 0 },
	angry: { open: [0.85, 0.85], squint: 0.3, brow: -1.2, inner: -1.2, smile: -0.5, jaw: 0.12, wide: 0.9, lean: 0, blush: 0, tears: 0, look: [0, 0], shock: 0 },
	surprised: { open: [1.35, 1.35], squint: 0, brow: 2.2, inner: 0.4, smile: 0, jaw: 0.6, wide: 0.7, lean: 0, blush: 0, tears: 0, look: [0, 0], shock: 1 },
	wink: { open: [1, 0], squint: 0.5, brow: 0.6, inner: 0, smile: 1, jaw: 0.1, wide: 1.05, lean: 0.8, blush: 0.2, tears: 0, look: [0, 0], shock: 0 },
	shy: { open: [0.7, 0.7], squint: 0.4, brow: 0.3, inner: 0.5, smile: 0.55, jaw: 0, wide: 0.92, lean: 0.4, blush: 1, tears: 0, look: [-14, 6], shock: 0 },
	sleep: { open: [0, 0], squint: 0.2, brow: 0, inner: 0.2, smile: 0.2, jaw: 0, wide: 0.95, lean: 0.2, blush: 0, tears: 0, look: [0, 0], shock: 0 }
} satisfies Record<string, Face>;

export type FaceId = keyof typeof FACES;

export const FACE_LIST: { id: FaceId; en: string; ko: string }[] = [
	{ id: 'calm', en: 'Calm', ko: '평온' },
	{ id: 'smile', en: 'Smile', ko: '미소' },
	{ id: 'laugh', en: 'Laugh', ko: '웃음' },
	{ id: 'wink', en: 'Wink', ko: '윙크' },
	{ id: 'shy', en: 'Shy', ko: '수줍음' },
	{ id: 'surprised', en: 'Surprise', ko: '놀람' },
	{ id: 'sad', en: 'Sad', ko: '슬픔' },
	{ id: 'cry', en: 'Cry', ko: '울음' },
	{ id: 'angry', en: 'Angry', ko: '분노' },
	{ id: 'sleep', en: 'Asleep', ko: '잠' }
];

/** Where the features sit in the reference picture (pixels of 512): read off it. */
const AT = {
	/** His right eye (on the picture's left) and his left eye. */
	eyes: [
		[90, 230],
		[300, 236]
	] as [number, number][],
	/** The tilt of the eye line, down toward his left, in radians. */
	tilt: 0.03,
	mouth: [206, 407] as [number, number],
	/** The midline of the face, for which way is outward. */
	mid: 200
};
/** The parts wiped off the sculpt's own face before drawing: each eye with its brow, and the mouth. */
const WIPE: { x: number; y: number; rx: number; ry: number }[] = [
	{ x: 86, y: 224, rx: 80, ry: 68 },
	{ x: 300, y: 228, rx: 82, ry: 66 },
	{ x: 207, y: 409, rx: 66, ry: 22 }
];

const SIZE = 1024;
const K = SIZE / 512;

function mixFace(a: Face, b: Face, k: number, out: Face): Face {
	const m = (p: number, q: number) => p + (q - p) * k;
	out.open = [m(a.open[0], b.open[0]), m(a.open[1], b.open[1])];
	out.look = [m(a.look[0], b.look[0]), m(a.look[1], b.look[1])];
	for (const key of ['squint', 'brow', 'inner', 'smile', 'jaw', 'wide', 'lean', 'blush', 'tears', 'shock'] as const) out[key] = m(a[key], b[key]);
	return out;
}

function copyFace(f: Face): Face {
	return { ...f, open: [f.open[0], f.open[1]], look: [f.look[0], f.look[1]] };
}

/** Load an image. */
function image(src: string): Promise<HTMLImageElement> {
	return new Promise((ok, fail) => {
		const img = new Image();
		img.onload = () => ok(img);
		img.onerror = () => fail(new Error(`face: ${src} did not load`));
		img.src = src;
	});
}

/**
 * The sculpt's face with its eyes, brows and mouth taken off: the skin round each part is spread
 * over it (a blur that only counts skin, so the black of the hair and the painted lashes add
 * nothing), wide first and then close, so the fill keeps the skin's own shading.
 */
function bareSkin(ref: HTMLImageElement, mask: HTMLImageElement): HTMLCanvasElement {
	const w = 512;
	const c = document.createElement('canvas');
	c.width = c.height = w;
	const x = c.getContext('2d', { willReadFrequently: true })!;
	x.drawImage(ref, 0, 0, w, w);
	const px = x.getImageData(0, 0, w, w);
	const mc = document.createElement('canvas');
	mc.width = mc.height = w;
	const mx = mc.getContext('2d', { willReadFrequently: true })!;
	mx.drawImage(mask, 0, 0, w, w);
	const mp = mx.getImageData(0, 0, w, w).data;
	// skin that may be trusted: lit by the mask, light, and outside the parts being wiped
	const d = px.data;
	for (let j = 0; j < w; j++) {
		for (let i = 0; i < w; i++) {
			const k = (j * w + i) * 4;
			const lum = 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2];
			let wiped = false;
			for (const e of WIPE) {
				const u = (i - e.x) / e.rx;
				const v = (j - e.y) / e.ry;
				if (u * u + v * v < 1.15) wiped = true;
			}
			const skin = mp[k] > 90 && lum > 150 && d[k + 3] > 200 && !wiped;
			d[k + 3] = skin ? 255 : 0;
		}
	}
	x.putImageData(px, 0, 0);
	// spread it: blurred with the alpha, the colour of every pixel is the mean of the skin near it
	const out = document.createElement('canvas');
	out.width = out.height = w;
	const o = out.getContext('2d')!;
	for (const r of [40, 22, 10, 4]) {
		o.filter = `blur(${r}px)`;
		o.drawImage(c, 0, 0);
	}
	o.filter = 'none';
	// the blur leaves the colour premultiplied by how much skin was near: lift it back to full
	const op = o.getImageData(0, 0, w, w);
	const od = op.data;
	for (let k = 0; k < od.length; k += 4) od[k + 3] = od[k + 3] > 0 ? 255 : 0;
	o.putImageData(op, 0, 0);
	return out;
}

export type FacePainter = {
	texture: THREE.CanvasTexture;
	/** Ease toward an expression. */
	set(id: FaceId): void;
	readonly id: FaceId;
	/** Advance the easing, the blinks and the tears; redraws only when something moved. */
	tick(t: number, dt: number): void;
	/** Where the eyes look, in the picture's pixels; eased like everything else. */
	gaze(x: number, y: number): void;
	dispose(): void;
};

export async function facePainter(ref: string, mask: string): Promise<FacePainter> {
	const [refImg, maskImg] = await Promise.all([image(ref), image(mask)]);
	const bare = bareSkin(refImg, maskImg);
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = SIZE;
	const ctx = canvas.getContext('2d')!;
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	// glTF counts texture rows from the top, as a canvas does
	texture.flipY = false;
	texture.anisotropy = 4;
	texture.userData.owned = true;

	// the wiped parts, feathered, as one layer drawn under the new features
	const wipe = document.createElement('canvas');
	wipe.width = wipe.height = SIZE;
	{
		const w = wipe.getContext('2d')!;
		w.scale(K, K);
		const cut = document.createElement('canvas');
		cut.width = cut.height = SIZE;
		const c = cut.getContext('2d')!;
		c.scale(K, K);
		c.filter = 'blur(5px)';
		c.fillStyle = '#fff';
		for (const e of WIPE) {
			c.beginPath();
			c.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, Math.PI * 2);
			c.fill();
		}
		w.drawImage(bare, 0, 0);
		w.setTransform(1, 0, 0, 1, 0, 0);
		w.globalCompositeOperation = 'destination-in';
		w.drawImage(cut, 0, 0);
	}

	let id: FaceId = 'calm';
	let from = copyFace(FACES.calm);
	const now = copyFace(FACES.calm);
	let k = 1;
	const gazeAt: [number, number] = [0, 0];
	const gazeNow: [number, number] = [0, 0];
	let blinkAt = 2.5;
	let blink = 0;
	let dirty = true;
	let clock = 0;

	const draw = (f: Face) => {
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, SIZE, SIZE);
		ctx.drawImage(wipe, 0, 0);
		ctx.setTransform(K, 0, 0, K, 0, 0);
		const shut = 1 - blink;
		for (let side = 0; side < 2; side++) drawEye(ctx, side, f, f.open[side] * shut, [f.look[0] + gazeNow[0], f.look[1] + gazeNow[1]]);
		for (let side = 0; side < 2; side++) drawBrow(ctx, side, f);
		drawMouth(ctx, f);
		if (f.blush > 0.01) drawBlush(ctx, f.blush);
		if (f.tears > 0.01) drawTears(ctx, f.tears, clock);
		texture.needsUpdate = true;
	};

	return {
		texture,
		get id() {
			return id;
		},
		set(next) {
			if (next === id) return;
			from = copyFace(now);
			id = next;
			k = 0;
			dirty = true;
		},
		gaze(x, y) {
			gazeAt[0] = x;
			gazeAt[1] = y;
		},
		tick(t, dt) {
			clock = t;
			if (k < 1) {
				k = Math.min(1, k + dt / 0.3);
				const e = k * k * (3 - 2 * k);
				mixFace(from, FACES[id], e, now);
				dirty = true;
			}
			// the eyes follow what they are told to look at, quickly but not at once
			const g = 1 - Math.exp(-dt * 10);
			for (const i of [0, 1]) {
				const step = (gazeAt[i] - gazeNow[i]) * g;
				if (Math.abs(step) > 0.05) {
					gazeNow[i] += step;
					dirty = true;
				}
			}
			// a blink every few seconds, quick down, slower up; never while the eyes are shut anyway
			const before = blink;
			if (t > blinkAt) {
				const s = t - blinkAt;
				blink = s < 0.07 ? s / 0.07 : s < 0.2 ? 1 - (s - 0.07) / 0.13 : 0;
				if (s >= 0.2) {
					blink = 0;
					blinkAt = t + 2.2 + Math.random() * 3.5 + (Math.random() < 0.15 ? -1.9 : 0);
				}
			}
			if (blink !== before) dirty = true;
			if (now.tears > 0.01) dirty = true;
			if (dirty) {
				draw(now);
				dirty = false;
			}
		},
		dispose() {
			texture.dispose();
		}
	};
}

// --- drawing ------------------------------------------------------------------------------------

const INK = '#1d1310';
const LID = 'rgba(122, 70, 58, 0.55)';

/**
 * One eye. `side` 0 is his right (the picture's left). Drawn in the eye's own frame: x outward
 * (toward his ear), y down, the centre of the eye at the origin.
 */
function drawEye(ctx: CanvasRenderingContext2D, side: number, f: Face, open: number, look: [number, number]) {
	const [cx, cy] = AT.eyes[side];
	const out = side === 0 ? -1 : 1;
	ctx.save();
	ctx.translate(cx, cy);
	ctx.rotate(AT.tilt);
	ctx.scale(out, 1);
	const W = 47;
	// taller than it looks on the page: the socket curves away from the projection and shortens it
	const h = 24 * Math.max(0, open);
	const sq = f.squint;
	// corners: inner a little lower than the outer, the outer lifted more as he smiles
	const inner: [number, number] = [-W, 3];
	const outer: [number, number] = [W, -2 - sq * 2 + (f.inner > 0 ? f.inner * 2.5 : 0)];
	// the lids, as curves through the corners; the lower lid rises with the squint
	const upTop = -h * 1.25 - 1;
	const lowBot = Math.max(0.5, h * (0.75 - sq * 0.55));
	const upper = (c: CanvasRenderingContext2D) => {
		c.moveTo(inner[0], inner[1]);
		c.bezierCurveTo(-W * 0.55, upTop * 0.95 + 1, W * 0.35, upTop, outer[0], outer[1]);
	};
	const lower = (c: CanvasRenderingContext2D) => {
		c.bezierCurveTo(W * 0.45, lowBot * 1.05 + 1, -W * 0.5, lowBot * 1.1, inner[0], inner[1]);
	};
	if (h > 1.2) {
		// the white, the iris and the pupil, inside the lids
		ctx.save();
		ctx.beginPath();
		upper(ctx);
		lower(ctx);
		ctx.closePath();
		ctx.fillStyle = '#f3eee7';
		ctx.fill();
		ctx.clip();
		const ix = look[0] * out + 2;
		// the iris rides high, under the upper lid, as in the stills; surprise drops it clear of both lids
		const iy = look[1] + upTop * (0.32 - f.shock * 0.3);
		const R = 16 - f.shock * 3;
		const iris = ctx.createRadialGradient(ix, iy + 3, 2, ix, iy, R);
		iris.addColorStop(0, '#7a4f33');
		iris.addColorStop(0.55, '#4b2c1c');
		iris.addColorStop(1, '#22130c');
		ctx.fillStyle = iris;
		ctx.beginPath();
		ctx.arc(ix, iy, R, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = '#100906';
		ctx.beginPath();
		ctx.arc(ix, iy, 6 - f.shock * 2.5, 0, Math.PI * 2);
		ctx.fill();
		// the lid's shadow on the white and the iris
		const shade = ctx.createLinearGradient(0, upTop, 0, upTop + 10);
		shade.addColorStop(0, 'rgba(60, 30, 25, 0.45)');
		shade.addColorStop(1, 'rgba(60, 30, 25, 0)');
		ctx.fillStyle = shade;
		ctx.fillRect(-W, upTop - 2, W * 2, 14);
		// catchlights: one hard, one soft; more of them when the eyes are wet
		ctx.fillStyle = 'rgba(255,255,255,0.95)';
		ctx.beginPath();
		ctx.arc(ix + 4.5 * out, iy - 5, 3.4, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = 'rgba(255,255,255,0.55)';
		ctx.beginPath();
		ctx.arc(ix - 4, iy + 5, 1.8, 0, Math.PI * 2);
		ctx.fill();
		if (f.tears > 0.05) {
			ctx.fillStyle = `rgba(210,235,255,${0.5 * f.tears})`;
			ctx.fillRect(-W, lowBot - 4, W * 2, 5);
		}
		ctx.restore();
		// the lower lid: a faint warm line on the outer half
		ctx.beginPath();
		ctx.moveTo(outer[0] - 2, outer[1] + 1);
		ctx.bezierCurveTo(W * 0.45, lowBot * 1.05 + 1, -W * 0.1, lowBot * 1.12, -W * 0.45, lowBot * 0.8 + 1);
		ctx.strokeStyle = f.tears > 0.05 ? `rgba(170, 90, 90, ${0.4 + 0.3 * f.tears})` : 'rgba(120, 66, 56, 0.4)';
		ctx.lineWidth = 1.4;
		ctx.stroke();
		// the fold above the lid
		ctx.beginPath();
		ctx.moveTo(-W * 0.45, upTop - 5);
		ctx.bezierCurveTo(-W * 0.05, upTop - 9, W * 0.55, upTop - 8, W * 0.98, outer[1] - 8);
		ctx.strokeStyle = LID;
		ctx.lineWidth = 1.6;
		ctx.stroke();
	}
	// the upper lash line: heavy, tapering at the inner corner, lifting past the outer one
	ctx.fillStyle = INK;
	ctx.beginPath();
	if (h > 1.2) {
		ctx.moveTo(inner[0] - 1, inner[1] + 0.5);
		ctx.bezierCurveTo(-W * 0.55, upTop * 0.95, W * 0.35, upTop - 1, outer[0], outer[1]);
		ctx.lineTo(outer[0] + 8, outer[1] - 6 - sq * 1.5);
		ctx.lineTo(outer[0] + 1, outer[1] + 3.5);
		ctx.bezierCurveTo(W * 0.35, upTop + 4.5, -W * 0.55, upTop * 0.95 + 4, inner[0] + 3, inner[1] + 1);
	} else {
		// shut: an arc, upward when he smiles (^ ^), a soft downward lid when not
		const arc = sq > 0.35 ? -7 - sq * 4 : 4;
		ctx.moveTo(inner[0], inner[1]);
		ctx.quadraticCurveTo(0, arc - 1.5, outer[0] + 4, outer[1] - 1);
		ctx.lineTo(outer[0] + 7, outer[1] - 4);
		ctx.lineTo(outer[0] + 2, outer[1] + 2.5);
		ctx.quadraticCurveTo(0, arc + 2.6, inner[0] + 2, inner[1] + 1.5);
	}
	ctx.closePath();
	ctx.fill();
	ctx.restore();
}

function drawBrow(ctx: CanvasRenderingContext2D, side: number, f: Face) {
	const [cx, cy] = AT.eyes[side];
	const out = side === 0 ? -1 : 1;
	ctx.save();
	ctx.translate(cx, cy);
	ctx.rotate(AT.tilt);
	ctx.scale(out, 1);
	const lift = f.brow * 5;
	// inner end (by the nose), the arch, the tail; the inner end rises in sorrow and drops in anger
	const ix = -40;
	const iy = -50 - lift - f.inner * 10;
	const ox = 50;
	const oy = -50 - lift + f.inner * 5 - (f.inner < 0 ? f.inner * 2 : 0);
	const ax = 12;
	const ay = Math.min(iy, oy) - 5 - Math.max(0, f.brow) * 1.2 + Math.max(0, f.inner) * 2;
	// a brush stroke: broad and square at the inner end, tapering to a fine tail past the arch
	ctx.beginPath();
	ctx.moveTo(ix, iy - 5.5);
	ctx.quadraticCurveTo(ax - 14, ay - 3.5, ax, ay - 3);
	ctx.quadraticCurveTo(ax + 22, ay - 2.5, ox, oy + 1);
	ctx.quadraticCurveTo(ax + 22, ay + 3.5, ax, ay + 4);
	ctx.quadraticCurveTo(ax - 16, ay + 4.5, ix + 1.5, iy + 5);
	ctx.quadraticCurveTo(ix - 2.5, iy, ix, iy - 5.5);
	ctx.closePath();
	ctx.fillStyle = '#2a1b15';
	ctx.fill();
	ctx.restore();
}

function drawMouth(ctx: CanvasRenderingContext2D, f: Face) {
	const [mx, my] = AT.mouth;
	ctx.save();
	ctx.translate(mx, my);
	ctx.rotate(AT.tilt * 0.7);
	const half = 30 * f.wide;
	// the smile lifts the corners; the lean lifts his left corner (the picture's right) more
	const lift = (s: number) => -f.smile * (6 + 3 * f.lean * s);
	const L: [number, number] = [-half, lift(-1)];
	const R: [number, number] = [half, lift(1)];
	const dip = f.smile * 3.5 - (f.smile < 0 ? f.smile * 1.5 : 0);
	const open = f.jaw * 22;
	if (open > 1.5) {
		// open: the dark of the mouth, the upper teeth, a tongue
		const upY = Math.min(L[1], R[1]) * 0.25 - 1;
		ctx.beginPath();
		ctx.moveTo(L[0], L[1]);
		ctx.bezierCurveTo(-half * 0.45, upY, half * 0.45, upY, R[0], R[1]);
		ctx.bezierCurveTo(half * 0.55, open + dip + 2, -half * 0.55, open + dip + 2, L[0], L[1]);
		ctx.closePath();
		ctx.fillStyle = '#4a1d1f';
		ctx.fill();
		ctx.save();
		ctx.clip();
		ctx.fillStyle = '#f4eee6';
		ctx.fillRect(-half, upY - 2, half * 2, 5.2);
		ctx.fillStyle = '#b5585c';
		ctx.beginPath();
		ctx.ellipse(0, open + dip + 1, half * 0.55, open * 0.42, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
		ctx.beginPath();
		ctx.moveTo(L[0], L[1]);
		ctx.bezierCurveTo(-half * 0.45, upY, half * 0.45, upY, R[0], R[1]);
		ctx.strokeStyle = 'rgba(110, 48, 44, 0.85)';
		ctx.lineWidth = 1.6;
		ctx.stroke();
		// the lower lip's light
		ctx.beginPath();
		ctx.moveTo(-half * 0.45, open + dip + 4.5);
		ctx.quadraticCurveTo(0, open + dip + 7, half * 0.45, open + dip + 4.5);
		ctx.strokeStyle = 'rgba(180, 100, 92, 0.35)';
		ctx.lineWidth = 2.2;
		ctx.stroke();
	} else {
		// shut: one line with weight in the middle and soft corners, and the lower lip under it
		ctx.beginPath();
		ctx.moveTo(L[0], L[1]);
		ctx.bezierCurveTo(-half * 0.4, dip + 0.5, half * 0.4, dip + 0.5, R[0], R[1]);
		ctx.strokeStyle = 'rgba(118, 52, 46, 0.9)';
		ctx.lineWidth = 2.1;
		ctx.lineCap = 'round';
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(-half * 0.4, dip + 6);
		ctx.quadraticCurveTo(0, dip + 9, half * 0.4, dip + 6);
		ctx.strokeStyle = 'rgba(190, 112, 100, 0.28)';
		ctx.lineWidth = 3;
		ctx.stroke();
	}
	// the dimples at the corners of a smile
	if (f.smile > 0.3) {
		ctx.strokeStyle = `rgba(150, 80, 70, ${0.35 * f.smile})`;
		ctx.lineWidth = 1.3;
		for (const [x, y, s] of [
			[L[0], L[1], -1],
			[R[0], R[1], 1]
		] as const) {
			ctx.beginPath();
			ctx.moveTo(x + s * 1, y - 3);
			ctx.quadraticCurveTo(x + s * 4, y, x + s * 1.5, y + 3.5);
			ctx.stroke();
		}
	}
	ctx.restore();
}

function drawBlush(ctx: CanvasRenderingContext2D, k: number) {
	for (const [x, y] of [
		[96, 292],
		[300, 296]
	]) {
		const g = ctx.createRadialGradient(x, y, 2, x, y, 40);
		g.addColorStop(0, `rgba(236, 120, 118, ${0.42 * k})`);
		g.addColorStop(1, 'rgba(236, 120, 118, 0)');
		ctx.fillStyle = g;
		ctx.beginPath();
		ctx.ellipse(x, y, 44, 26, 0, 0, Math.PI * 2);
		ctx.fill();
		// the little hatch strokes of a drawn blush
		ctx.strokeStyle = `rgba(214, 96, 96, ${0.45 * k})`;
		ctx.lineWidth = 1.4;
		for (let i = -1; i <= 1; i++) {
			ctx.beginPath();
			ctx.moveTo(x + i * 9 + 3, y - 5);
			ctx.lineTo(x + i * 9 - 3, y + 5);
			ctx.stroke();
		}
	}
}

/** Tears: a wet line down each cheek from the outer half of the eye, and drops that run and fall. */
function drawTears(ctx: CanvasRenderingContext2D, k: number, t: number) {
	for (let side = 0; side < 2; side++) {
		const [cx, cy] = AT.eyes[side];
		const out = side === 0 ? -1 : 1;
		const x0 = cx + out * 14;
		const y0 = cy + 12;
		const len = 70 * k;
		ctx.beginPath();
		ctx.moveTo(x0, y0);
		ctx.bezierCurveTo(x0 + out * 3, y0 + len * 0.4, x0 - out * 2, y0 + len * 0.7, x0 + out * 1, y0 + len);
		ctx.strokeStyle = `rgba(200, 228, 250, ${0.65 * k})`;
		ctx.lineWidth = 3.2;
		ctx.lineCap = 'round';
		ctx.stroke();
		ctx.strokeStyle = `rgba(255, 255, 255, ${0.7 * k})`;
		ctx.lineWidth = 1;
		ctx.stroke();
		// a drop that slides down the line and starts again
		const s = ((t * 0.55 + side * 0.47) % 1) * len;
		const dx = x0 + out * Math.sin((s / Math.max(1, len)) * 2.4) * 2;
		const g = ctx.createRadialGradient(dx - 1, y0 + s - 1, 0.5, dx, y0 + s, 4.5);
		g.addColorStop(0, `rgba(255,255,255,${0.95 * k})`);
		g.addColorStop(0.5, `rgba(190, 225, 252, ${0.8 * k})`);
		g.addColorStop(1, 'rgba(190, 225, 252, 0)');
		ctx.fillStyle = g;
		ctx.beginPath();
		ctx.ellipse(dx, y0 + s, 3.6, 4.6, 0, 0, Math.PI * 2);
		ctx.fill();
	}
}
