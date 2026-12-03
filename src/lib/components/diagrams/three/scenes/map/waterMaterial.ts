/**
 * The sea's surface. Colour comes from the depth under each point (turquoise over
 * the shelves, ink-blue over the deeps); small moving waves catch a sun glint and
 * tilt toward the sky at grazing angles; surf breaks along the shore. The coast is
 * the line where the sea floor meets the surface, drawn per pixel, so it follows the
 * land smoothly instead of the mesh's cells.
 */
import { Color, DoubleSide, ShaderMaterial, Vector3 } from 'three';

export type WaterLook = {
	shallow: string;
	deep: string;
	sky: string;
	foam: string;
	opacity: number;
};

export const WATER_LIGHT: WaterLook = { shallow: '#5fc2c9', deep: '#1d4f86', sky: '#cfe3ef', foam: '#f7fbfc', opacity: 0.9 };
export const WATER_DARK: WaterLook = { shallow: '#1f7f8c', deep: '#08243f', sky: '#3c5a78', foam: '#cfe6ee', opacity: 0.92 };

export type WaterMaterial = {
	mat: ShaderMaterial;
	setTime: (t: number) => void;
	setLook: (look: WaterLook) => void;
	setFade: (a: number) => void;
	/** Metres of water that count as the open ocean, and world units in one wave. */
	setScale: (depth: number, wave: number) => void;
};

const vertex = /* glsl */ `
attribute float depth;
attribute float rim;
varying float vDepth;
varying float vRim;
varying vec3 vWorld;
void main() {
	vDepth = depth;
	vRim = rim;
	vec4 w = modelMatrix * vec4(position, 1.0);
	vWorld = w.xyz;
	gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const fragment = /* glsl */ `
uniform float uTime;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uSky;
uniform vec3 uFoam;
uniform vec3 uSun;
uniform float uOpacity;
uniform float uDepthScale;
uniform float uWave;
varying float vDepth;
varying float vRim;
varying vec3 vWorld;

float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}
float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
/** Swell: two crossing wave trains plus a little chop, as a height field. */
float swell(vec2 p, float t) {
	float h = 0.0;
	h += sin(dot(p, vec2(0.92, 0.38)) * 1.0 + t * 0.9) * 0.5;
	h += sin(dot(p, vec2(-0.45, 0.89)) * 1.7 + t * 1.25) * 0.28;
	h += (noise(p * 2.3 + vec2(t * 0.35, -t * 0.2)) - 0.5) * 0.55;
	h += (noise(p * 5.1 - vec2(t * 0.5, t * 0.4)) - 0.5) * 0.1;
	return h;
}

void main() {
	/* The coast: where the floor rises through the surface. */
	float d = vDepth / uDepthScale;
	float wet = smoothstep(-0.0004, 0.0015, d);
	wet *= smoothstep(0.0, 6.0, vRim);
	if (wet <= 0.001) discard;

	vec2 p = vWorld.xz / uWave;
	float e = 0.08;
	float h0 = swell(p, uTime);
	float hx = swell(p + vec2(e, 0.0), uTime);
	float hz = swell(p + vec2(0.0, e), uTime);
	vec3 n = normalize(vec3(-(hx - h0) / e * 0.18, 1.0, -(hz - h0) / e * 0.18));

	/* An orthographic camera: every ray shares the view direction. */
	vec3 view = normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]));

	float deep = smoothstep(0.0, 1.0, pow(clamp(d, 0.0, 1.0), 0.45));
	vec3 col = mix(uShallow, uDeep, deep);
	/* Wave faces darken and brighten a touch with the light. */
	float lit = clamp(dot(n, uSun), 0.0, 1.0);
	col *= 0.82 + 0.28 * lit;
	float fres = pow(1.0 - clamp(dot(n, view), 0.0, 1.0), 4.0);
	col = mix(col, uSky, fres * 0.55);
	float glint = pow(clamp(dot(reflect(-uSun, n), view), 0.0, 1.0), 40.0);
	col += glint * 0.22;

	/* Surf: bands that roll in on the shallows and break at the shore. */
	float shore = 1.0 - smoothstep(0.0, 0.025, d);
	float roll = sin(d * 700.0 - uTime * 1.6 + noise(p * 3.0) * 4.0) * 0.5 + 0.5;
	float foam = shore * smoothstep(0.55, 0.95, roll) * (0.5 + 0.5 * noise(p * 9.0 + uTime * 0.3));
	foam += (1.0 - smoothstep(0.0, 0.004, d)) * 0.75;
	col = mix(col, uFoam, clamp(foam, 0.0, 1.0) * 0.85);

	/* Shallows let the floor show; the open sea does not. */
	float alpha = uOpacity * mix(0.5, 1.0, deep) * wet;
	alpha = max(alpha, clamp(foam, 0.0, 1.0) * uOpacity * wet);
	gl_FragColor = vec4(col, alpha);
	#include <colorspace_fragment>
}
`;

export function waterMaterial(look: WaterLook): WaterMaterial {
	const uniforms = {
		uTime: { value: 0 },
		uShallow: { value: new Color(look.shallow) },
		uDeep: { value: new Color(look.deep) },
		uSky: { value: new Color(look.sky) },
		uFoam: { value: new Color(look.foam) },
		uSun: { value: new Vector3(0.45, 0.8, 0.4).normalize() },
		uOpacity: { value: look.opacity },
		uDepthScale: { value: 1 },
		uWave: { value: 0.1 }
	};
	let base = look.opacity;
	let fade = 1;
	const mat = new ShaderMaterial({
		uniforms,
		vertexShader: vertex,
		fragmentShader: fragment,
		transparent: true,
		depthWrite: false,
		side: DoubleSide
	});
	return {
		mat,
		setTime(t) {
			uniforms.uTime.value = t;
		},
		setLook(l) {
			uniforms.uShallow.value.set(l.shallow);
			uniforms.uDeep.value.set(l.deep);
			uniforms.uSky.value.set(l.sky);
			uniforms.uFoam.value.set(l.foam);
			base = l.opacity;
			uniforms.uOpacity.value = base * fade;
		},
		setFade(a) {
			fade = a;
			uniforms.uOpacity.value = base * fade;
		},
		setScale(depth, wave) {
			uniforms.uDepthScale.value = depth;
			uniforms.uWave.value = wave;
		}
	};
}
