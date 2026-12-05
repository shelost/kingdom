import { cone, creases, ellipsoid, frame, noise3, sculpt, smax, smin, sphere, type Field, type Sculpt, type V3 } from './field';

/**
 * Hallakgungi's head as soft volumes: an oval Korean face, a small nose, a narrow chin, ears that
 * stand a little off the head, a long slim neck. Head space: the origin is on the midline at eye
 * height, x toward his left, y up, z out of the face.
 */

/** Where things sit on the head, for the paint, the hair and the rig. */
export const HEAD = {
	crown: 0.1005,
	brow: 0.02,
	chin: -0.1044,
	/** The neck's pivot, where the head nods from. */
	pivot: [0, -0.092, -0.03] as V3,
	/** The topknot, up and a little back of the crown. */
	knot: [0, 0.114, -0.03] as V3,
	/** The headband: its middle height at the brow and at the back of the head, and its half width. */
	band: { front: 0.064, back: 0.046, half: 0.0155 },
	/** Where the cut-off neck ends, hidden in the collar. */
	neckEnd: -0.236
};

/**
 * The sheet's face is short below the eyes: a boy's face. Everything under the eye line is modelled
 * at full length and then drawn up by this much, the paint with it.
 */
export const LOWER = 0.9;

const tmp: V3 = [0, 0, 0];
const earL = frame(0.0775, -0.012, -0.013, 0, -0.6, -0.08);
const earR = frame(-0.0775, -0.012, -0.013, 0, 0.6, 0.08);

/** One ear in its own frame: a thin shell, a bowl carved into it, a lobe. `s` is +1 for his left. */
function ear(x: number, y: number, z: number, s: number): number {
	const p = (s > 0 ? earL : earR)(x, y, z, tmp);
	const px = p[0] * s;
	const py = p[1];
	const pz = p[2];
	// the shell leans back at the top and narrows to the lobe
	const lean = pz + py * 0.16;
	const wide = 0.0215 * (0.78 + 0.22 * Math.min(1, Math.max(0, (py + 0.03) / 0.04)));
	let d = ellipsoid(px, py, lean, 0.002, 0, -0.002, 0.0064, 0.0335, wide);
	// the bowl, open to the outside
	const bowl = ellipsoid(px, py, lean, 0.0094, 0.003, 0.0008, 0.007, 0.0228, 0.0122);
	d = smax(d, -bowl, 0.0035);
	// the ridge inside the bowl
	d = smin(d, ellipsoid(px, py, lean, 0.0034, -0.004, 0.0052, 0.003, 0.011, 0.0034), 0.003);
	return d;
}

/** The skull and the mass of the face, with nothing on it: what hair lies on. */
export function skull(x: number, y: number, z: number): number {
	// (fitted to the MakeHuman cranium as it stands on the figure: scripts/build-cast-body.mjs)
	let d = ellipsoid(x, y, z, 0, 0.02, -0.0095, 0.068, 0.0805, 0.0965);
	d = smin(d, ellipsoid(x, y, z, 0, -0.03, 0.019, 0.065, 0.074, 0.07), 0.04);
	return d;
}

/** The whole head of skin: skull, face, ears, neck. */
export const headSkin: Field = (x, yTrue, z) => {
	const ax = Math.abs(x);
	// the face is built in its long form; the neck below is not
	const y = yTrue < 0 ? yTrue / LOWER : yTrue;
	let d = skull(x, y, z);
	// a small soft chin, and jaw corners that stay under the ears: the face is an egg, not a block
	d = smin(d, sphere(x, y, z, 0, -0.094, 0.0555, 0.019), 0.024);
	d = smin(d, sphere(ax, y, z, 0.041, -0.056, -0.008, 0.0145), 0.03);
	// cheeks: a little fullness under the eyes, the youth of the face
	d = smin(d, ellipsoid(ax, y, z, 0.044, -0.022, 0.05, 0.024, 0.024, 0.024), 0.03);
	// brow bone, barely
	d = smin(d, cone(ax, y, z, 0.012, 0.019, 0.087, 0.047, 0.018, 0.069, 0.0075, 0.006), 0.022);
	// the hollows the eyes sit in
	d = smax(d, -ellipsoid(ax, y, z, 0.0375, 0.001, 0.1, 0.024, 0.0135, 0.0165), 0.018);
	// the nose: a straight narrow bridge, a small round tip turned up a touch, soft wings
	let nose = cone(x, y, z, 0, 0.006, 0.0855, 0, -0.035, 0.1035, 0.0058, 0.0082);
	nose = smin(nose, sphere(x, y, z, 0, -0.0392, 0.1062, 0.0088), 0.007);
	nose = smin(nose, sphere(ax, y, z, 0.0098, -0.0436, 0.0962, 0.0066), 0.007);
	d = smin(d, nose, 0.011);
	d = smax(d, -sphere(ax, y, z, 0.0058, -0.0492, 0.1002, 0.0034), 0.003);
	// the muzzle and the lips: soft, the upper one a little forward
	d = smin(d, ellipsoid(x, y, z, 0, -0.0665, 0.073, 0.03, 0.021, 0.022), 0.022);
	const mouthY = -0.0688 + ax * ax * 9.5;
	// (the mouth is a drawn line: the lips are only a soft swell, with no groove for the light to catch in)
	let lips = ellipsoid(x, y - mouthY, z, 0, 0.0036, 0.0872, 0.0195, 0.0046, 0.0066);
	lips = smin(lips, ellipsoid(x, y - mouthY, z, 0, -0.0046, 0.0862, 0.016, 0.0052, 0.0066), 0.006);
	d = smin(d, lips, 0.009);
	// the dip under the lower lip
	d = smax(d, -ellipsoid(x, y, z, 0, -0.0838, 0.092, 0.013, 0.0046, 0.0042), 0.01);
	// the neck: long and slim, set back under the skull, widening into the shoulders
	let neck = cone(x, yTrue, z, 0, -0.064, -0.022, 0, -0.215, -0.04, 0.039, 0.044);
	neck = smin(neck, ellipsoid(x, yTrue, z, 0, -0.232, -0.036, 0.13, 0.034, 0.066), 0.045);
	d = smin(d, neck, 0.028);
	d = smin(d, ear(x, y, z, 1), 0.006);
	d = smin(d, ear(x, y, z, -1), 0.006);
	return Math.max(d, HEAD.neckEnd - yTrue);
};

export type HeadMesh = Sculpt & {
	/** How buried each vertex is, 0..1. */
	shade: Float32Array;
};

export function sculptHead(cell = 0.0025): HeadMesh {
	const s = sculpt(headSkin, { min: [-0.18, HEAD.neckEnd - 0.012, -0.135], max: [0.18, 0.135, 0.125], cell });
	const shade = creases(s, headSkin, 0.012);
	// A drawn face turns from light to shade in one clean sweep; the true surface would break that
	// edge into lumps round the nose, the lips and the eye hollows. So the front of the face is lit
	// as the smooth egg under it, keeping only part of its own relief.
	const n = s.position.length / 3;
	for (let i = 0; i < n; i++) {
		const x = s.position[i * 3];
		const y = s.position[i * 3 + 1];
		const z = s.position[i * 3 + 2];
		const front = Math.min(1, Math.max(0, (z - 0.03) / 0.03)) * Math.min(1, Math.max(0, (y + 0.113) / 0.02)) * Math.min(1, Math.max(0, (0.075 - y) / 0.02));
		if (front <= 0) continue;
		let ex = x / (0.074 * 0.074);
		let ey = (y + 0.008) / (0.106 * 0.106);
		let ez = (z + 0.012) / (0.1 * 0.1);
		const el = Math.hypot(ex, ey, ez) || 1;
		ex /= el;
		ey /= el;
		ez /= el;
		// the nose keeps more of itself, so its far side still falls into shade
		const noseKeep = Math.exp(-(x * x) / (2 * 0.009 * 0.009)) * Math.min(1, Math.max(0, (0.012 - y) / 0.02)) * Math.min(1, Math.max(0, (y + 0.052) / 0.012));
		const k = front * (0.78 - 0.4 * noseKeep);
		let nx = s.normal[i * 3] * (1 - k) + ex * k;
		let ny = s.normal[i * 3 + 1] * (1 - k) + ey * k;
		let nz = s.normal[i * 3 + 2] * (1 - k) + ez * k;
		const nl = Math.hypot(nx, ny, nz) || 1;
		nx /= nl;
		ny /= nl;
		nz /= nl;
		s.normal[i * 3] = nx;
		s.normal[i * 3 + 1] = ny;
		s.normal[i * 3 + 2] = nz;
		// creases on the face are drawn by the paint, not left to the tone borders
		shade[i] *= 1 - front * 0.7;
	}
	return { ...s, shade };
}

/* ------------------------------------------------------------------ hair */

/** How high the hair starts at each bearing round the head (0 the front, π the back), in head space. */
function hairline(bearing: number): number {
	const a = Math.abs(bearing);
	const keys: [number, number][] = [
		[0, 0.054],
		[0.7, 0.052],
		[1.05, 0.044],
		[1.32, 0.03],
		[1.6, 0.03],
		[2.0, 0.006],
		[2.5, -0.036],
		[Math.PI, -0.05]
	];
	for (let i = 0; i < keys.length - 1; i++) {
		const [a0, h0] = keys[i];
		const [a1, h1] = keys[i + 1];
		if (a <= a1) {
			const t = (a - a0) / (a1 - a0);
			const e = t * t * (3 - 2 * t);
			return h0 + (h1 - h0) * e;
		}
	}
	return keys[keys.length - 1][1];
}

const KX = HEAD.knot[0];
const KY = HEAD.knot[1];
const KZ = HEAD.knot[2];

/** The hair drawn back over the skull to the topknot, and the knot itself. */
export const hairMass: Field = (x, y, z) => {
	// a full head of hair, standing well off the skull, and cinched where the band is tied round it:
	// it swells above the band and below it, so the band reads as a thing tied on, not a stripe
	const tied = 0.5 - 0.5 * Math.cos(Math.atan2(x, z + 0.006));
	const bandY = HEAD.band.front + (HEAD.band.back - HEAD.band.front) * tied;
	const cinch = Math.exp(-(((y - bandY) / 0.017) ** 2));
	let d = skull(x, y, z) - (0.0145 - 0.0085 * cinch);
	const line = hairline(Math.atan2(x, z + 0.01));
	d = smax(d, line - y, 0.007);
	// the hair gathers into a short stem and a small bun
	let knot = cone(x, y, z, KX, KY - 0.03, KZ + 0.004, KX, KY - 0.004, KZ, 0.021, 0.0125);
	knot = smin(knot, ellipsoid(x, y, z, KX, KY + 0.006, KZ - 0.002, 0.0195, 0.0165, 0.0205), 0.008);
	return smin(d, knot, 0.014);
};

/** The same mass with the strands combed in: grooves that run from the hairline up to the knot. */
export const hairStrands: Field = (x, y, z) => {
	const d = hairMass(x, y, z);
	// bearing round the axis from the middle of the skull to the knot: strands are its meridians
	const vx = x;
	const vy = y - 0.03;
	const vz = z + 0.009;
	// axis leans back a little; build a frame round it
	const ax = 0;
	const ay = 0.976;
	const az = -0.218;
	const e1x = 1;
	const e1y = 0;
	const e1z = 0;
	const e2x = ay * e1z - az * e1y;
	const e2y = az * e1x - ax * e1z;
	const e2z = ax * e1y - ay * e1x;
	const phi = Math.atan2(vx * e2x + vy * e2y + vz * e2z, vx * e1x + vy * e1y + vz * e1z);
	const along = vx * ax + vy * ay + vz * az;
	// locks, not a comb's teeth: broad uneven clumps with a finer strand inside each
	const wob = noise3(phi * 3.0 + 3.1, along * 30, 1.7) * 2.3;
	const a = Math.sin(phi * 30 + wob);
	const groove = Math.sign(a) * Math.pow(Math.abs(a), 0.6) * 0.66 + Math.sin(phi * 52 + wob * 2.2 + 1.3) * 0.34;
	return d - groove * 0.0011;
};

export function sculptHair(cell = 0.003): HeadMesh {
	const s = sculpt(hairMass, { min: [-0.105, -0.075, -0.13], max: [0.105, 0.17, 0.115], cell, normals: hairStrands });
	return { ...s, shade: creases(s, hairMass, 0.01) };
}
