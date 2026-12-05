import * as THREE from 'three';

/**
 * What is painted on Hallakgungi's face rather than modelled: the brows, the warmth of the cheeks,
 * the colour of the lips. It is laid onto the head from the front, in the place each point of skin
 * has at rest, so the paint rides the skin when the face moves. The eyes are painted by their own
 * shader, on the eyeballs. Everything here is in metres on the face plane: x toward his left, y up,
 * the origin between the eyes at eye height.
 */

/** The square of face plane the still layer covers. */
export const FACE_RECT = { x0: -0.1, y0: -0.132, size: 0.2 };

const INK = '#231813';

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

/** Where the paint goes on this face: read off the fitted head. */
export const FEATURES = { brow: -0.007, cheek: [0.043, -0.03] as [number, number], lips: [0, -0.0702] as [number, number], mouthHalf: 0.0205 };

function stillFace(): HTMLCanvasElement {
	const PX = 2048;
	const [c, g] = canvas(PX, PX);
	// a multiply layer: white leaves the skin as it is
	g.fillStyle = '#fff';
	g.fillRect(0, 0, PX, PX);
	const S = PX / FACE_RECT.size;
	g.setTransform(S, 0, 0, -S, -FACE_RECT.x0 * S, (FACE_RECT.y0 + FACE_RECT.size) * S);
	g.lineJoin = 'round';
	const [cx, cy] = FEATURES.cheek;
	blush(g, -cx, cy, 0.026, 0.2);
	blush(g, cx, cy, 0.026, 0.2);
	// (the brows are drawn a little heavier than the sheet's arch, about their own middle line)
	for (const side of [-1, 1]) {
		g.save();
		g.translate(side * 0.038, FEATURES.brow + 0.0262);
		// (and laid a little flatter, so he does not frown)
		g.rotate(-side * 0.11);
		// (and a little shorter: MakeHuman's face is narrower than the sculpted one they were drawn for)
		g.scale(0.88, 1.2);
		g.translate(-side * 0.038, -(FEATURES.brow + 0.0262));
		brow(g, side, FEATURES.brow);
		g.restore();
	}
	// the lips: a soft rose, deeper along the line where they meet
	const [lx, ly] = FEATURES.lips;
	const lip = g.createRadialGradient(lx, ly, 0, lx, ly, 0.024);
	lip.addColorStop(0, 'rgba(206, 84, 84, 0.75)');
	lip.addColorStop(0.6, 'rgba(214, 100, 94, 0.5)');
	lip.addColorStop(1, 'rgba(224, 120, 108, 0)');
	g.fillStyle = lip;
	g.save();
	g.translate(lx, ly);
	g.scale(1, 0.42);
	g.beginPath();
	g.arc(0, 0, 0.024, 0, Math.PI * 2);
	g.fill();
	g.restore();
	// the line where the lips meet: the sheet's closed smile, turned up a little at the ends
	const w = FEATURES.mouthHalf;
	g.strokeStyle = 'rgba(122, 48, 44, 0.9)';
	g.lineCap = 'round';
	g.lineWidth = 0.0009;
	g.beginPath();
	g.moveTo(lx - w, ly + 0.0008);
	g.bezierCurveTo(lx - w * 0.55, ly - 0.0003, lx + w * 0.55, ly - 0.0003, lx + w, ly + 0.0008);
	g.stroke();
	return c;
}

export type FacePaint = { face: THREE.CanvasTexture; dispose(): void };

export function paintFace(): FacePaint {
	const face = texture(stillFace(), true);
	return { face, dispose: () => face.dispose() };
}

/* ------------------------------------------------------------------ the shader half */

export type FaceUniforms = {
	tFace: THREE.IUniform<THREE.Texture>;
	/** The face plane's origin in the mesh's own space. */
	uHead: THREE.IUniform<THREE.Vector3>;
};

export function faceUniforms(paint: FacePaint, head: THREE.Vector3): FaceUniforms {
	return { tFace: { value: paint.face }, uHead: { value: head } };
}

export const FACE_PARS = /* glsl */ `
uniform sampler2D tFace;
uniform vec3 uHead;
`;

/** Runs before the tones are mixed: lays the paint into every tone. */
export const FACE_ALBEDO = /* glsl */ `
{
	vec3 hp = vObj - uHead;
	float front = smoothstep(0.0, 0.03, hp.z) * smoothstep(0.0, 0.3, normalize(vObjN).z);
	if (front > 0.0) {
		vec2 fuv = (hp.xy - vec2(${FACE_RECT.x0.toFixed(4)}, ${FACE_RECT.y0.toFixed(4)})) / ${FACE_RECT.size.toFixed(4)};
		vec3 paint = mix(vec3(1.0), texture2D(tFace, fuv).rgb, front);
		tHi *= paint;
		tLit *= paint;
		tShade *= paint;
		tDeep *= paint;
	}
}`;

/* ------------------------------------------------------------------ the eyes */

export type EyeUniforms = {
	/** The centres of his left and right eyeballs in the mesh's own space, and their radius. */
	uEyeL: THREE.IUniform<THREE.Vector3>;
	uEyeR: THREE.IUniform<THREE.Vector3>;
	uEyeRadius: THREE.IUniform<number>;
	/** How far each eye is shut (his left, his right), and the colour of a closed lid's shadow. */
	uShut: THREE.IUniform<THREE.Vector2>;
	uLid: THREE.IUniform<THREE.Color>;
};

export const EYE_PARS = /* glsl */ `
uniform vec3 uEyeL;
uniform vec3 uEyeR;
uniform float uEyeRadius;
uniform vec2 uShut;
uniform vec3 uLid;
`;

/**
 * An eyeball: the white, shaded under the lid; a dark brown iris with a warm glow low in it; the
 * pupil; and a hard light high on the side the sun is. It is drawn where the eyeball faces forward
 * at rest, so turning the eye's joint turns the gaze.
 */
export const EYE_ALBEDO = /* glsl */ `
{
	float side = vObj.x > 0.0 ? 1.0 : -1.0;
	vec3 d = (vObj - (side > 0.0 ? uEyeL : uEyeR)) / uEyeRadius;
	float r = length(d.xy);
	float aa = fwidth(r) * 0.75 + 0.002;
	vec3 eye = mix(vec3(0.95, 0.92, 0.89), vec3(0.66, 0.56, 0.52), smoothstep(0.1, 0.75, d.y));
	const float R = 0.52;
	// (these are amounts of light, not paint: near black is a few thousandths)
	vec3 ic = mix(vec3(0.15, 0.062, 0.026), vec3(0.014, 0.008, 0.006), smoothstep(-R * 0.95, R * 0.3, d.y));
	ic = mix(ic, vec3(0.0015), 1.0 - smoothstep(R * 0.42 - aa, R * 0.42 + aa, r));
	ic *= mix(1.0, 0.35, smoothstep(R * 0.8, R, r));
	vec2 du = vec2(d.x * side, d.y);
	float glint = 1.0 - smoothstep(0.11 - aa, 0.11 + aa, length((du - vec2(-0.19, 0.2)) * vec2(1.0, 0.85)));
	glint = max(glint, 0.7 * (1.0 - smoothstep(0.045 - aa, 0.045 + aa, length(du - vec2(0.2, -0.2)))));
	ic = mix(ic, vec3(1.0, 0.98, 0.94), glint);
	eye = mix(eye, ic, (1.0 - smoothstep(R - aa, R + aa, r)) * step(0.0, d.z));
	// where the lids meet, what little of the ball still shows is in their shadow
	eye = mix(eye, uLid, smoothstep(0.55, 0.95, side > 0.0 ? uShut.x : uShut.y));
	tHi = eye;
	tLit = eye;
	tShade = eye * vec3(0.9, 0.84, 0.82);
	tDeep = eye * vec3(0.8, 0.72, 0.7);
}`;
