import * as THREE from 'three';
import { LOWER as DRAWN_UP } from './head';

/**
 * Hallakgungi's face, painted flat the way the sheet draws it and laid onto the sculpted head from
 * the front. Everything here is in metres on the face plane: x toward his left, y up, the origin
 * between the eyes at eye height.
 *
 * Three layers: the still face (brows, nose, mouth, blush), the lids in three states so he can
 * blink (lashes over, the opening as a mask), and the irises, which the shader draws so they can
 * look around.
 */

/** The square of face plane the still layer covers. */
export const FACE_RECT = { x0: -0.1, y0: -0.132, size: 0.2 };
/** Each eye's box, centred on the eye: x runs outward from the nose on both sides. */
export const EYE = { x: 0.0385, y: 0.0005, w: 0.06, h: 0.03, iris: 0.0097 };
/** The lids are drawn for a smaller eye and enlarged by this: the sheet's eyes are wide and narrow. */
const EYE_SCALE = 1.27;

const INK = '#231813';
const LINE = '#6e3220';

type G = CanvasRenderingContext2D;

function canvas(w: number, h: number): [HTMLCanvasElement, G] {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	return [c, c.getContext('2d') as G];
}

function texture(c: HTMLCanvasElement, mip: boolean): THREE.CanvasTexture {
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
	if (mip) t.anisotropy = 8;
	else {
		t.generateMipmaps = false;
		t.minFilter = THREE.LinearFilter;
	}
	t.userData.owned = true;
	return t;
}

/* ------------------------------------------------------------------ the still face */

/** One brow, drawn for the side `s` (+1 his left). `lift` raises it a touch. */
function brow(g: G, s: number, lift: number): void {
	const y = lift;
	const X = (x: number) => s * x;
	g.beginPath();
	// heavy and nearly straight: a blunt inner end set low, the top edge climbing outward, a short tail
	// a soft arch: fullest a third of the way out, thinning to a point
	g.moveTo(X(0.0128), y + 0.0218);
	g.bezierCurveTo(X(0.0136), y + 0.0248, X(0.016), y + 0.0266, X(0.0196), y + 0.0276);
	g.bezierCurveTo(X(0.03), y + 0.0308, X(0.044), y + 0.032, X(0.0548), y + 0.0296);
	g.bezierCurveTo(X(0.0592), y + 0.0284, X(0.0626), y + 0.0264, X(0.0646), y + 0.0236);
	g.bezierCurveTo(X(0.06), y + 0.0258, X(0.055), y + 0.0266, X(0.049), y + 0.0264);
	g.bezierCurveTo(X(0.037), y + 0.0258, X(0.024), y + 0.0232, X(0.0128), y + 0.0218);
	g.closePath();
	g.fillStyle = INK;
	g.fill();
	// a few loose hairs along the top, as a dry brush leaves them
	g.strokeStyle = INK;
	g.lineCap = 'round';
	for (let i = 0; i < 6; i++) {
		const t = i / 5;
		const x0 = 0.016 + t * 0.03;
		const y0 = y + 0.0268 + t * 0.0046 - t * t * 0.0012;
		g.lineWidth = 0.0004 - t * 0.00014;
		g.beginPath();
		g.moveTo(X(x0), y0);
		g.lineTo(X(x0 + 0.0026), y0 + 0.0013 - t * 0.0006);
		g.stroke();
	}
}

function blush(g: G, x: number, y: number, r: number, a: number): void {
	const grad = g.createRadialGradient(x, y, 0, x, y, r);
	grad.addColorStop(0, `rgba(236, 120, 104, ${a})`);
	grad.addColorStop(0.55, `rgba(236, 124, 108, ${a * 0.45})`);
	grad.addColorStop(1, 'rgba(236, 128, 112, 0)');
	g.fillStyle = grad;
	g.beginPath();
	g.arc(x, y, r, 0, Math.PI * 2);
	g.fill();
}

function stillFace(): HTMLCanvasElement {
	const PX = 2048;
	const [c, g] = canvas(PX, PX);
	// a multiply layer: white leaves the skin as it is
	g.fillStyle = '#fff';
	g.fillRect(0, 0, PX, PX);
	const S = PX / FACE_RECT.size;
	g.setTransform(S, 0, 0, -S, -FACE_RECT.x0 * S, (FACE_RECT.y0 + FACE_RECT.size) * S);
	g.lineJoin = 'round';

	// warmth under the eyes and across the nose, as the sheet has it
	blush(g, -0.043, -0.024, 0.027, 0.2);
	blush(g, 0.043, -0.024, 0.027, 0.2);
	blush(g, 0, -0.03, 0.012, 0.1);

	brow(g, -1, -0.0024);
	brow(g, 1, -0.0018);

	// everything under the eyes is drawn at full length and drawn up with the face
	g.save();
	g.scale(1, DRAWN_UP);

	// the nose: a small wedge of shade under the tip on the side away from the light, a nostril tick
	g.fillStyle = 'rgba(206, 116, 84, 0.4)';
	g.beginPath();
	g.moveTo(-0.0028, -0.0448);
	g.bezierCurveTo(0.001, -0.0486, 0.0072, -0.0482, 0.0098, -0.0436);
	g.bezierCurveTo(0.0066, -0.0452, 0.003, -0.0458, -0.0028, -0.0448);
	g.closePath();
	g.fill();
	g.strokeStyle = 'rgba(120, 60, 40, 0.6)';
	g.lineCap = 'round';
	g.lineWidth = 0.0005;
	g.beginPath();
	g.moveTo(0.0052, -0.0462);
	g.quadraticCurveTo(0.0082, -0.0472, 0.0098, -0.0444);
	g.stroke();
	g.lineWidth = 0.00045;
	g.beginPath();
	g.moveTo(-0.0066, -0.0452);
	g.quadraticCurveTo(-0.0052, -0.0468, -0.0034, -0.0462);
	g.stroke();
	// a line of shade down the far side of the bridge
	g.strokeStyle = 'rgba(214, 130, 96, 0.2)';
	g.lineWidth = 0.0011;
	g.beginPath();
	g.moveTo(0.0052, -0.012);
	g.quadraticCurveTo(0.0062, -0.03, 0.0086, -0.04);
	g.stroke();

	// the mouth: one closed line, its corners turned up, his left corner a little higher (the sly side)
	// (a boy's mouth is small: the whole of it is drawn narrow)
	g.save();
	g.scale(0.78, 1);
	g.fillStyle = 'rgba(222, 112, 100, 0.3)';
	g.beginPath();
	g.ellipse(0.0004, -0.0716, 0.0104, 0.003, 0, 0, Math.PI * 2);
	g.fill();
	g.strokeStyle = LINE;
	g.lineWidth = 0.00105;
	g.beginPath();
	g.moveTo(-0.0252, -0.0648);
	g.bezierCurveTo(-0.021, -0.0676, -0.0106, -0.0692, -0.0012, -0.0686);
	g.bezierCurveTo(0.0096, -0.0692, 0.0196, -0.0676, 0.0256, -0.0638);
	g.stroke();
	// corner ticks
	g.lineWidth = 0.0009;
	g.beginPath();
	g.moveTo(-0.0252, -0.0648);
	g.quadraticCurveTo(-0.0268, -0.064, -0.0272, -0.0626);
	g.moveTo(0.0256, -0.0638);
	g.quadraticCurveTo(0.0274, -0.0628, 0.0279, -0.0612);
	g.stroke();
	// the dip of the upper lip and the shade under the lower one
	g.strokeStyle = 'rgba(150, 70, 44, 0.5)';
	g.lineWidth = 0.0007;
	g.beginPath();
	g.moveTo(-0.0046, -0.0676);
	g.quadraticCurveTo(0, -0.0664, 0.0046, -0.0676);
	g.stroke();
	g.strokeStyle = 'rgba(190, 96, 58, 0.5)';
	g.lineWidth = 0.0012;
	g.beginPath();
	g.moveTo(-0.0076, -0.078);
	g.quadraticCurveTo(0, -0.0806, 0.0076, -0.078);
	g.stroke();
	g.restore();
	g.restore();
	return c;
}

/* ------------------------------------------------------------------ the lids */

type P = [number, number];
const INNER: P = [-0.0152, -0.002];
const OUTER: P = [0.0158, 0.0028];

/** The upper lid's two control points at an opening `k` (1 open, 0 shut). */
function upper(k: number): [P, P] {
	const a: P = [-0.0108, -0.0046 + k * 0.0112];
	const b: P = [0.0042, -0.0042 + k * 0.0122];
	return [a, b];
}
const LOWER: [P, P] = [
	[0.0102, -0.0044],
	[-0.0062, -0.0054]
];

function lids(g: G, mask: G, k: number): void {
	const [a, b] = upper(k);
	// the opening
	if (k > 0.02) {
		mask.beginPath();
		mask.moveTo(...INNER);
		mask.bezierCurveTo(...a, ...b, ...OUTER);
		mask.bezierCurveTo(...LOWER[0], ...LOWER[1], ...INNER);
		mask.closePath();
		mask.fillStyle = '#fff';
		mask.fill();
	}
	// the lash line: heavy, heaviest past the middle, with a short wing off the outer corner
	const heavy = 1 + (1 - k) * 0.35;
	g.beginPath();
	g.moveTo(INNER[0] - 0.0007, INNER[1] - 0.0002);
	g.bezierCurveTo(a[0] - 0.0004, a[1] + 0.0008 * heavy, b[0] + 0.0004, b[1] + 0.0019 * heavy, OUTER[0] + 0.003, OUTER[1] + 0.0015);
	g.bezierCurveTo(OUTER[0] + 0.0022, OUTER[1] + 0.0002, OUTER[0] + 0.001, OUTER[1] - 0.0006, OUTER[0], OUTER[1] - 0.0002);
	g.bezierCurveTo(b[0], b[1] - 0.0002, a[0], a[1] - 0.0002, INNER[0], INNER[1]);
	g.closePath();
	g.fillStyle = INK;
	g.fill();
	if (k > 0.3) {
		// the outer end of the lower lid, and a fine line along the rest
		g.beginPath();
		g.moveTo(OUTER[0] + 0.0004, OUTER[1] - 0.0002);
		g.quadraticCurveTo(0.0138, -0.0016, 0.0108, -0.0034);
		g.quadraticCurveTo(0.0136, -0.0004, OUTER[0] - 0.0012, OUTER[1] + 0.0006);
		g.closePath();
		g.fill();
		g.strokeStyle = 'rgba(110, 52, 30, 0.6)';
		g.lineWidth = 0.00042;
		g.lineCap = 'round';
		g.beginPath();
		g.moveTo(0.0098, -0.0038);
		g.bezierCurveTo(0.004, -0.0056, -0.004, -0.0056, -0.0092, -0.0042);
		g.stroke();
	}
	// the fold above the lid
	g.strokeStyle = `rgba(170, 96, 70, ${0.22 + (1 - k) * 0.3})`;
	g.lineWidth = 0.00042;
	g.lineCap = 'round';
	g.beginPath();
	g.moveTo(-0.0086, a[1] + 0.0002 + 0.0012 * k);
	g.bezierCurveTo(-0.004, a[1] + 0.0052 * k + 0.001, b[0] + 0.003, b[1] + 0.0046 * k + 0.001, 0.0126, OUTER[1] + 0.0036 * k + 0.0008);
	g.stroke();
}

export type FacePaint = {
	face: THREE.CanvasTexture;
	/** Three rows, bottom to top: shut, half, open. */
	lids: THREE.CanvasTexture;
	opening: THREE.CanvasTexture;
	dispose(): void;
};

export function paintFace(): FacePaint {
	const W = 768;
	const H = 384;
	const [lc, lg] = canvas(W, H * 3);
	const [mc, mg] = canvas(W, H * 3);
	mg.fillStyle = '#000';
	mg.fillRect(0, 0, W, H * 3);
	const S = W / EYE.w;
	// canvas rows run top down: open is drawn first, so it is the top row of the texture
	[1, 0.42, 0].forEach((k, row) => {
		for (const g of [lg, mg]) {
			g.save();
			g.beginPath();
			g.rect(0, row * H, W, H);
			g.clip();
			g.setTransform(S * EYE_SCALE, 0, 0, -S * EYE_SCALE, W / 2, row * H + H / 2);
		}
		lids(lg, mg, k);
		lg.restore();
		mg.restore();
	});
	const face = texture(stillFace(), true);
	// the lids keep their alpha: stored premultiplied and undone in the shader, so soft lines stay their colour
	const lidTex = texture(lc, false);
	lidTex.colorSpace = THREE.NoColorSpace;
	lidTex.premultiplyAlpha = true;
	const opening = texture(mc, false);
	opening.colorSpace = THREE.NoColorSpace;
	return {
		face,
		lids: lidTex,
		opening,
		dispose() {
			face.dispose();
			lidTex.dispose();
			opening.dispose();
		}
	};
}

/* ------------------------------------------------------------------ the shader half */

export type FaceUniforms = {
	tFace: THREE.IUniform<THREE.Texture>;
	tLids: THREE.IUniform<THREE.Texture>;
	tOpening: THREE.IUniform<THREE.Texture>;
	/** The face plane's origin in the mesh's own space. */
	uHead: THREE.IUniform<THREE.Vector3>;
	/** Where the irises sit, metres off centre: x toward his left, y up. */
	uGaze: THREE.IUniform<THREE.Vector2>;
	/** 0 open, 1 shut. */
	uBlink: THREE.IUniform<number>;
};

export function faceUniforms(paint: FacePaint, head: THREE.Vector3): FaceUniforms {
	return {
		tFace: { value: paint.face },
		tLids: { value: paint.lids },
		tOpening: { value: paint.opening },
		uHead: { value: head },
		uGaze: { value: new THREE.Vector2(0.0031, 0.0002) },
		uBlink: { value: 0 }
	};
}

export const FACE_PARS = /* glsl */ `
uniform sampler2D tFace;
uniform sampler2D tLids;
uniform sampler2D tOpening;
uniform vec3 uHead;
uniform vec2 uGaze;
uniform float uBlink;
`;

/** Runs before the tones are mixed: lays the paint into every tone, the eyes keeping more of their light. */
export const FACE_ALBEDO = /* glsl */ `
{
	vec3 hp = vObj - uHead;
	float front = smoothstep(0.02, 0.045, hp.z) * smoothstep(0.0, 0.3, normalize(vObjN).z);
	if (front > 0.0) {
		vec2 fuv = (hp.xy - vec2(${FACE_RECT.x0.toFixed(4)}, ${FACE_RECT.y0.toFixed(4)})) / ${FACE_RECT.size.toFixed(4)};
		vec3 paint = mix(vec3(1.0), texture2D(tFace, fuv).rgb, front);
		tHi *= paint;
		tLit *= paint;
		tShade *= paint;
		tDeep *= paint;

		float side = hp.x < 0.0 ? -1.0 : 1.0;
		vec2 q = vec2(abs(hp.x) - ${EYE.x.toFixed(4)}, hp.y - ${EYE.y.toFixed(4)});
		vec2 euv = q / vec2(${EYE.w.toFixed(4)}, ${EYE.h.toFixed(4)}) + 0.5;
		if (euv.x > 0.0 && euv.x < 1.0 && euv.y > 0.0 && euv.y < 1.0) {
			float row = uBlink < 0.3 ? 2.0 : (uBlink < 0.72 ? 1.0 : 0.0);
			vec2 auv = vec2(euv.x, (clamp(euv.y, 0.004, 0.996) + row) / 3.0);
			vec4 lid = texture2D(tLids, auv);
			float open = texture2D(tOpening, auv).r * front;
			// the white of the eye, shaded under the upper lid
			vec3 eye = mix(vec3(0.95, 0.92, 0.89), vec3(0.64, 0.54, 0.5), smoothstep(0.0, 0.009, q.y));
			// the iris: near black, a brown glow low in it, a hard light high on the side the sun is
			vec2 d = q - vec2(uGaze.x * side, uGaze.y);
			vec2 du = vec2(d.x * side, d.y);
			float r = length(d * vec2(1.0, 0.95));
			float R = ${EYE.iris.toFixed(4)};
			float aa = fwidth(r) * 0.75 + 0.00005;
			// (these are amounts of light, not paint: near black is a few thousandths)
			vec3 ic = mix(vec3(0.13, 0.055, 0.024), vec3(0.012, 0.007, 0.005), smoothstep(-R * 0.95, R * 0.35, d.y));
			ic = mix(ic, vec3(0.0015), 1.0 - smoothstep(R * 0.4 - aa, R * 0.4 + aa, r));
			ic *= mix(1.0, 0.4, smoothstep(R * 0.82, R, r));
			float glint = 1.0 - smoothstep(0.0021 - aa, 0.0021 + aa, length((du - vec2(-0.0036, 0.0034)) * vec2(1.0, 0.85)));
			glint = max(glint, 0.7 * (1.0 - smoothstep(0.0008 - aa, 0.0008 + aa, length(du - vec2(0.0036, -0.0036)))));
			ic = mix(ic, vec3(1.0, 0.98, 0.94), glint);
			eye = mix(eye, ic, 1.0 - smoothstep(R - aa, R + aa, r));
			vec3 lc = pow(lid.rgb / max(lid.a, 0.001), vec3(2.2));
			eye = mix(eye, lc, lid.a);
			float ea = max(open, lid.a * front);
			tHi = mix(tHi, eye, ea);
			tLit = mix(tLit, eye, ea);
			tShade = mix(tShade, eye * vec3(0.9, 0.84, 0.82), ea);
			tDeep = mix(tDeep, eye * vec3(0.8, 0.72, 0.7), ea);
		}
	}
}`;
