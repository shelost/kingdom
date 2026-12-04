/**
 * The falls at the world's edge (reliefMesh's waterfallGeometry). The sea's own
 * colour slides glassy over the lip, breaks into white streaks as it drops, and
 * boils to foam in the pool at the foot. 저승's falls run ink-black with a cold
 * sheen. Everything moves on the map's shared clock.
 */
import { Color, DoubleSide, ShaderMaterial } from 'three';
import type { WaterLook } from './waterMaterial';

export type WaterfallMaterial = {
	mat: ShaderMaterial;
	setTime: (t: number) => void;
	setLook: (look: WaterLook) => void;
	setFade: (a: number) => void;
};

const vertex = /* glsl */ `
attribute vec2 flow;
attribute float zone;
attribute float run;
attribute float dead;
varying vec2 vFlow;
varying float vZone;
varying float vRun;
varying float vDead;
varying vec3 vNormal;
varying vec3 vView;
void main() {
	vFlow = flow;
	vZone = zone;
	vRun = run;
	vDead = dead;
	vec4 world = modelMatrix * vec4(position, 1.0);
	vNormal = normalize(mat3(modelMatrix) * normal);
	vView = normalize(cameraPosition - world.xyz);
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragment = /* glsl */ `
uniform float uTime;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uFoam;
uniform float uOpacity;
varying vec2 vFlow;
varying float vZone;
varying float vRun;
varying float vDead;
varying vec3 vNormal;
varying vec3 vView;

float hash(vec2 p) {
	p = fract(p * vec2(127.1, 311.7));
	p += dot(p, p + 34.5);
	return fract(p.x * p.y);
}
float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

void main() {
	float u = vFlow.x;
	float v = vFlow.y;
	/* One scroll rate everywhere (a rate that varied by height would shear the streaks finer every second).
	   The streaks stretch as they drop instead, so the fall reads faster than the glassy lip. */
	float t = uTime * 2.4;
	v = v * mix(1.0, 0.55, smoothstep(0.8, 1.6, vZone));
	float s1 = noise(vec2(u * 2.2, (v - t) * 0.22));
	float s2 = noise(vec2(u * 5.5 + 3.1, (v - t * 1.35) * 0.5));
	float streak = s1 * 0.62 + s2 * 0.38;
	float lip = 1.0 - smoothstep(0.7, 1.2, vZone);
	float fall = smoothstep(0.9, 1.15, vZone) * (1.0 - smoothstep(1.95, 2.05, vZone));
	float pool = smoothstep(1.95, 2.05, vZone);
	/* White water: none on the glassy lip, more the farther it drops, all foam at the foot. */
	float drop = clamp(vZone - 1.0, 0.0, 1.0);
	float white = lip * smoothstep(0.75, 0.95, streak) * 0.35
		+ fall * smoothstep(1.0, 1.3, vZone) * smoothstep(0.62 - 0.3 * drop, 0.9 - 0.2 * drop, streak)
		+ fall * smoothstep(1.7, 2.0, vZone) * (0.45 + 0.4 * noise(vec2(u * 4.0, (v - t * 0.5) * 1.5)))
		+ pool * (0.55 + 0.45 * noise(vec2(u * 3.0 - t * 0.1, (v - t * 0.3) * 2.0)));
	white = clamp(white, 0.0, 1.0);
	vec3 water = mix(uShallow, uDeep, 0.35 + 0.4 * fall);
	/* The dead sea is ink with a cold glint, not blue. */
	vec3 ink = vec3(0.035, 0.04, 0.06);
	vec3 inkFoam = vec3(0.32, 0.36, 0.44);
	vec3 body = mix(water, ink, vDead);
	vec3 froth = mix(uFoam, inkFoam, vDead);
	vec3 col = mix(body, froth, white);
	/* A sky sheen where the water faces the eye at a slant. */
	float facing = clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0);
	col += (1.0 - facing) * 0.12 * (1.0 - white) * (1.0 - 0.6 * vDead);
	/* Body opacity: solid on the lip, a broken veil as it falls, foam thinning out in the pool. */
	float body_a = lip * 0.9 + fall * mix(0.75, 0.35, drop) + pool * 0.0;
	float a = max(body_a, white * (1.0 - pool * smoothstep(2.3, 3.0, vZone)));
	/* Taper at the ends of each run, ragged, so a fall begins and ends in threads. */
	float edge = smoothstep(0.0, 1.0, vRun * 1.15 - 0.15 * noise(vec2(u * 3.0, (v - t) * 0.3)));
	a *= edge * uOpacity;
	if (a < 0.01) discard;
	gl_FragColor = vec4(col, a);
	#include <colorspace_fragment>
}
`;

export function waterfallMaterial(look: WaterLook): WaterfallMaterial {
	const uniforms = {
		uTime: { value: 0 },
		uShallow: { value: new Color(look.shallow) },
		uDeep: { value: new Color(look.deep) },
		uFoam: { value: new Color(look.foam) },
		uOpacity: { value: 1 }
	};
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
			uniforms.uFoam.value.set(l.foam);
		},
		setFade(a) {
			uniforms.uOpacity.value = a;
		}
	};
}
