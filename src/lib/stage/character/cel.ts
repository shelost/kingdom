import * as THREE from 'three';

/**
 * The painted look of the chronicle's character sheets, as a material: flat tones that step from
 * light to shade to deep shade, a warm edge where the form turns, loose brush strokes inside each
 * tone, a rim of back light, and an inked outline.
 *
 * The stage tone-maps everything it draws (ACES). A painted palette cannot survive that, so these
 * materials work in display colour and run the tone curve backwards before they write: the colour
 * that reaches the screen is the colour named here.
 */

/* ------------------------------------------------------------------ shared state */

/** Values every cel material reads, kept in step with the renderer by `celSync`. */
export const CEL = {
	exposure: { value: 1 },
	/** Outline width as a share of the frame height. */
	line: { value: 0.002 },
	time: { value: 0 },
	/** Where the back light comes from, in the world. */
	rimDir: { value: new THREE.Vector3(0.72, 0.38, -0.58).normalize() },
	/** 0…1: every figure sunk toward one dark tone, as someone seen against the sun. The back light stays. */
	against: { value: 0 },
	/**
	 * 0…1: how much of the light a hall's veil is taking from everything but its chosen piece (hall.ts
	 * sets it). Paint worked back from the screen is too strong a colour to take light from: it goes a
	 * hot orange. A painted material drawn under the veil reads this and dims as a lit thing would.
	 */
	veil: { value: 0 }
};

/** A hall's veil is drawn at this render order; the meshes of its chosen piece come after it. */
export const VEIL_ORDER = 999;

/** Hang on any one mesh of the figure: reads the exposure and the frame size off the live renderer. */
export function celSync(mesh: THREE.Object3D, px = 1.5): void {
	const size = new THREE.Vector2();
	mesh.onBeforeRender = (renderer) => {
		CEL.exposure.value = renderer.toneMappingExposure;
		const target = renderer.getRenderTarget();
		const h = target ? target.height : renderer.getDrawingBufferSize(size).y;
		const ratio = renderer.getPixelRatio();
		CEL.line.value = (px * ratio * 2) / Math.max(1, h);
	};
}

const ACES_IN = new THREE.Matrix3().set(0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777);
const ACES_OUT = new THREE.Matrix3().set(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602);
const ACES_IN_INV = ACES_IN.clone().invert();
const ACES_OUT_INV = ACES_OUT.clone().invert();

/** Display colour back to the scene light that tone-maps to it. */
const TO_SCENE = /* glsl */ `
uniform float uExposure;
uniform mat3 uAcesInInv;
uniform mat3 uAcesOutInv;
vec3 toScene(vec3 c) {
	vec3 y = clamp(uAcesOutInv * clamp(c, 0.0, 0.985), 0.0005, 0.97);
	vec3 qa = 1.0 - 0.983729 * y;
	vec3 qb = 0.0245786 - 0.4329510 * y;
	vec3 qc = -0.000090537 - 0.238081 * y;
	vec3 x = (-qb + sqrt(max(qb * qb - 4.0 * qa * qc, 0.0))) / (2.0 * qa);
	return max(uAcesInInv * x, 0.0) * (0.6 / max(uExposure, 0.01));
}`;

/**
 * For a material of three's own that is to keep its painted colour as these do (the halls' cel skins):
 * the GLSL of `toScene`, and the uniforms it reads.
 */
export const TO_SCENE_GLSL = TO_SCENE;
export const sceneUniforms = (): Record<string, THREE.IUniform> => ({ uExposure: CEL.exposure, uAcesInInv: { value: ACES_IN_INV }, uAcesOutInv: { value: ACES_OUT_INV }, uAgainst: CEL.against });

/* ------------------------------------------------------------------ brush texture */

function rand(seed: number): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Loose flat strokes on mid grey, tileable. Red carries long strokes along v (the cloth's fall),
 * green a second, shorter set for colour drift, blue fine tooth for the edges of the tones.
 */
export function brushTexture(seed = 7): THREE.CanvasTexture {
	const S = 512;
	const c = document.createElement('canvas');
	c.width = c.height = S;
	const g = c.getContext('2d') as CanvasRenderingContext2D;
	g.fillStyle = 'rgb(128,128,128)';
	g.fillRect(0, 0, S, S);
	const r = rand(seed);
	g.globalCompositeOperation = 'lighter';
	const stroke = (channel: 0 | 1 | 2, n: number, len: [number, number], wid: [number, number], tilt: number, gain: number) => {
		for (let i = 0; i < n; i++) {
			const x = r() * S;
			const y = r() * S;
			const l = len[0] + r() * (len[1] - len[0]);
			const w = wid[0] + r() * (wid[1] - wid[0]);
			const a = (r() - 0.5) * tilt;
			const up = r() > 0.5;
			const v = Math.round(gain * (0.35 + r() * 0.65));
			for (const dx of [-S, 0, S]) {
				for (const dy of [-S, 0, S]) {
					if (x + dx < -l || x + dx > S + l || y + dy < -l || y + dy > S + l) continue;
					g.save();
					g.translate(x + dx, y + dy);
					g.rotate(a);
					// a dark stroke is drawn as light in the other two channels' absence: 'lighter' only adds,
					// so darks are a second pass in 'difference'
					g.globalCompositeOperation = up ? 'lighter' : 'difference';
					const rgb = [0, 0, 0];
					rgb[channel] = v;
					g.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
					g.beginPath();
					// a flat-brush mark: square start, ragged tail
					g.moveTo(-w / 2, -l / 2);
					g.lineTo(w / 2, -l / 2 + w * 0.2);
					g.lineTo(w / 2 - w * 0.1, l / 2 - r() * l * 0.2);
					g.lineTo(-w / 2 + w * 0.2, l / 2);
					g.closePath();
					g.fill();
					g.restore();
				}
			}
		}
	};
	stroke(0, 150, [70, 220], [10, 34], 0.34, 70);
	stroke(1, 110, [30, 110], [14, 46], 1.6, 80);
	stroke(2, 900, [6, 26], [2, 6], 3.2, 90);
	const tex = new THREE.CanvasTexture(c);
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	tex.colorSpace = THREE.NoColorSpace;
	tex.anisotropy = 4;
	tex.userData.owned = true;
	return tex;
}

/* ------------------------------------------------------------------ the material */

export type Tones = {
	/** Brightest strokes, on forms turned full to the light. */
	hi: THREE.ColorRepresentation;
	lit: THREE.ColorRepresentation;
	shade: THREE.ColorRepresentation;
	/** Creases and faces turned well away. */
	deep: THREE.ColorRepresentation;
};

export type CelOpts = Tones & {
	brush: THREE.Texture;
	/** Brush strokes follow the mesh's own uv (cloth) instead of being laid on from three sides. */
	uv?: boolean;
	/** Stroke tiles per metre (three-sided) or per uv unit. */
	brushScale?: number | [number, number];
	/** How strongly the strokes move the value inside a tone. */
	brushAmt?: number;
	/** How ragged the borders between tones are. */
	edge?: number;
	/** Light-to-shade, shade-to-deep and light-to-highlight turning points, on n·l. */
	turn?: [number, number, number];
	/** How much of the highlight tone shows. */
	hiAmt?: number;
	/** Softness of a tone border, on n·l. */
	soft?: number;
	rim?: THREE.ColorRepresentation;
	rimAmt?: number;
	/** A saturated band laid over the light-to-shade border (blood under skin). */
	glow?: THREE.ColorRepresentation;
	glowAmt?: number;
	/** How far a buried vertex (`shade` attribute) is pushed toward shade. */
	crease?: number;
	/** Inside faces of open cloth, as a multiplier. */
	inner?: number;
	side?: THREE.Side;
	/** Extra shader pieces: uniforms and code run on `col` (display colour) before it is written. */
	extra?: { uniforms?: Record<string, THREE.IUniform>; pars?: string; albedo?: string; final?: string; defines?: Record<string, string | number> };
};

const VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>
#include <shadowmap_pars_vertex>
attribute float shade;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vObj;
varying vec3 vObjN;
varying vec2 vUv;
varying float vShade;
void main() {
	vUv = uv;
	vObj = position;
	vObjN = normal;
	vShade = shade;
	#include <morphinstance_vertex>
	#include <beginnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	vNormal = normalize(transformedNormal);
	vViewPosition = -mvPosition.xyz;
}`;

const FRAG_HEAD = /* glsl */ `
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform vec3 uHi;
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uDeep;
uniform vec3 uRim;
uniform vec3 uGlow;
uniform vec3 uRimDir;
uniform vec4 uTurn;
uniform vec4 uAmt;
uniform vec4 uBrush;
uniform float uInner;
uniform float uCrease;
uniform sampler2D tBrush;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vObj;
varying vec3 vObjN;
varying vec2 vUv;
varying float vShade;
${TO_SCENE}
vec3 brushAt() {
	#ifdef BRUSH_UV
		return texture2D(tBrush, vUv * uBrush.xy).rgb;
	#else
		vec3 w = pow(abs(normalize(vObjN)), vec3(4.0));
		w /= (w.x + w.y + w.z);
		vec3 p = vObj * uBrush.x;
		return texture2D(tBrush, p.zy).rgb * w.x + texture2D(tBrush, p.xz).rgb * w.y + texture2D(tBrush, p.xy).rgb * w.z;
	#endif
}`;

const FRAG_MAIN = (o: { albedo: string; final: string }) => /* glsl */ `
void main() {
	vec3 N = normalize(vNormal);
	float facing = gl_FrontFacing ? 1.0 : -1.0;
	N *= facing;
	vec3 V = normalize(vViewPosition);
	#if NUM_DIR_LIGHTS > 0
		vec3 L = directionalLights[0].direction;
	#else
		vec3 L = normalize(vec3(-0.35, 0.62, 0.7));
	#endif
	float shadow = getShadowMask();
	vec3 bt = brushAt();
	float ndl = dot(N, L);
	// a cast shadow is the same paint as a form turned away: it lands in the middle of the shade tone
	float x = min(ndl, mix(0.5 * (uTurn.x + uTurn.y), 1.0, shadow)) + (bt.b - 0.5) * uBrush.w - vShade * uCrease;
	float w = uTurn.w + fwidth(x) * 0.7;
	float k1 = smoothstep(uTurn.x - w, uTurn.x + w, x);
	float k2 = smoothstep(uTurn.y - w, uTurn.y + w, x);
	float k3 = smoothstep(uTurn.z - w, uTurn.z + w, x) * uAmt.x;
	vec3 tHi = uHi;
	vec3 tLit = uLit;
	vec3 tShade = uShade;
	vec3 tDeep = uDeep;
	float lightKeep = 0.0;
	${o.albedo}
	vec3 col = mix(mix(tDeep, tShade, k2), tLit, k1);
	col = mix(col, tHi, k3);
	// the warm edge where light gives way
	float band = k1 * (1.0 - k1) * 4.0;
	col = mix(col, uGlow, band * uAmt.z);
	// strokes inside the tone: long ones move the value, short ones drift the colour toward the next tone
	col *= 1.0 + (bt.r - 0.5) * uBrush.z;
	col = mix(col, mix(tShade, tHi, step(0.5, bt.g)), abs(bt.g - 0.5) * uBrush.z * 0.9);
	if (facing < 0.0) col *= uInner;
	// seen against the light, the tones close up toward one dark; the edge light below is laid over it
	col = mix(col, vec3(0.085, 0.09, 0.12) + col * 0.16, uAgainst);
	// back light along the turning edge
	vec3 rimD = normalize((viewMatrix * vec4(uRimDir, 0.0)).xyz);
	float fres = 1.0 - max(dot(N, V), 0.0);
	float rim = smoothstep(0.62, 0.74, fres + (bt.b - 0.5) * 0.12) * smoothstep(0.05, 0.45, dot(N, rimD));
	col = mix(col, uRim, rim * uAmt.y);
	${o.final}
	gl_FragColor = vec4(toScene(col), 1.0);
}`;

const color = (c: THREE.ColorRepresentation) => new THREE.Color(c);

export function celMaterial(o: CelOpts): THREE.ShaderMaterial {
	const turn = o.turn ?? [0.08, -0.52, 0.78];
	const scale = o.brushScale ?? (o.uv ? 1 : 6);
	const sx = Array.isArray(scale) ? scale[0] : scale;
	const sy = Array.isArray(scale) ? scale[1] : scale;
	const uniforms = THREE.UniformsUtils.merge([
		THREE.UniformsLib.lights,
		{
			uHi: { value: color(o.hi) },
			uLit: { value: color(o.lit) },
			uShade: { value: color(o.shade) },
			uDeep: { value: color(o.deep) },
			uRim: { value: color(o.rim ?? '#fff3dc') },
			uGlow: { value: color(o.glow ?? o.shade) },
			uTurn: { value: new THREE.Vector4(turn[0], turn[1], turn[2], o.soft ?? 0.012) },
			uAmt: { value: new THREE.Vector4(o.hiAmt ?? 0.6, o.rimAmt ?? 0.55, o.glowAmt ?? 0, 0) },
			uBrush: { value: new THREE.Vector4(sx, sy, o.brushAmt ?? 0.1, o.edge ?? 0.22) },
			uInner: { value: o.inner ?? 0.72 },
			uCrease: { value: o.crease ?? 0.9 },
			uAcesInInv: { value: ACES_IN_INV },
			uAcesOutInv: { value: ACES_OUT_INV }
		}
	]);
	uniforms.tBrush = { value: o.brush };
	uniforms.uExposure = CEL.exposure;
	uniforms.uRimDir = CEL.rimDir;
	uniforms.uTime = CEL.time;
	uniforms.uAgainst = CEL.against;
	for (const [k, v] of Object.entries(o.extra?.uniforms ?? {})) uniforms[k] = v;
	const mat = new THREE.ShaderMaterial({
		uniforms,
		vertexShader: VERT,
		fragmentShader: `${FRAG_HEAD}\nuniform float uTime;\nuniform float uAgainst;\n${o.extra?.pars ?? ''}\n${FRAG_MAIN({ albedo: o.extra?.albedo ?? '', final: o.extra?.final ?? '' })}`,
		lights: true,
		side: o.side ?? THREE.FrontSide,
		defines: { ...(o.uv ? { BRUSH_UV: 1 } : {}), ...(o.extra?.defines ?? {}) }
	});
	mat.userData.owned = true;
	return mat;
}

/* ------------------------------------------------------------------ the inked outline */

const INK_VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>
uniform float uLine;
uniform float uWide;
attribute float thin;
varying vec3 vObj;
void main() {
	vObj = position;
	#include <morphinstance_vertex>
	#include <beginnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
	vec3 n = normalize(transformedNormal);
	// three turns the normals of a back-side material over; the hull has to grow along the true one,
	// or the lining of every thin cloth is pushed out through its face and the cloth is drawn in ink
	#ifdef FLIP_SIDED
		n = -n;
	#endif
	// a line of even width on screen, never fatter than a brush would make it close up
	float reach = min(uLine * uWide * -mv.z / projectionMatrix[1][1], 0.004 * uWide) * (1.0 - thin);
	n.z *= 0.25;
	mv.xyz += normalize(n) * reach;
	gl_Position = projectionMatrix * mv;
}`;

const INK_FRAG = /* glsl */ `
uniform vec3 uInk;
varying vec3 vObj;
${TO_SCENE}
void main() {
	gl_FragColor = vec4(toScene(uInk), 1.0);
}`;

/** The outline: the same mesh drawn inside out, pushed along its normals. `wide` scales the line. */
export function inkMaterial(ink: THREE.ColorRepresentation, wide = 1): THREE.ShaderMaterial {
	const mat = new THREE.ShaderMaterial({
		uniforms: {
			uInk: { value: color(ink) },
			uWide: { value: wide },
			uLine: CEL.line,
			uExposure: CEL.exposure,
			uAcesInInv: { value: ACES_IN_INV },
			uAcesOutInv: { value: ACES_OUT_INV }
		},
		vertexShader: INK_VERT,
		fragmentShader: INK_FRAG,
		side: THREE.BackSide
	});
	mat.userData.owned = true;
	return mat;
}
