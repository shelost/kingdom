/**
 * The painted scroll's two materials: the ground (land and water, one opaque sheet) and the stands of
 * trees on it. Their colours are chosen as they show on screen, so textures are read raw and nothing is
 * converted on the way out.
 */
import { Color, DoubleSide, ShaderMaterial, Vector2, Vector4, type Texture } from 'three';
import { SCROLL_FIELDS, SCROLL_INK, SCROLL_NOISE, SCROLL_PAPER, SCROLL_SEA } from './glsl';
import { SCROLL_GROUND, SCROLL_NIGHT, SCROLL_TREE_UV } from './ground.glsl';
import { SCROLL_PAPER as PAPER, SCROLL_REGION as R } from '$lib/mapScroll';

const raw = (hex: string) => {
	const n = parseInt(hex.slice(1), 16);
	return new Color().setRGB(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 'srgb-linear');
};

/** Shared by the ground's two meshes and the trees, so one write reaches them all. */
export function scrollUniforms() {
	return {
		uTime: { value: 0 },
		uNight: { value: 0 },
		uFade: { value: 1 },
		uPaper: { value: raw(PAPER.light) },
		uRegion: { value: new Vector4(R.x, R.y, R.w, R.h) },
		uInk: { value: null as Texture | null },
		uMasks: { value: null as Texture | null },
		uReady: { value: 0 },
		uTree: { value: null as Texture | null },
		uPaint: { value: null as Texture | null },
		uNear: { value: null as Texture | null },
		uSketch: { value: null as Texture | null },
		/** The painted sheet's box on the fish-eyed sheet: x, y, w, h. */
		uSheet: { value: new Vector4(0, 0, 1, 1) },
		/** How strongly the nations' colours stain the paper. */
		uWash: { value: 0.3 },
		uPx: { value: new Vector2(1, 1) }
	};
}
export type ScrollUniforms = ReturnType<typeof scrollUniforms>;

/** `region`: the sculpted mesh itself; without it the sheet round it, which leaves the region's ground open. */
export function scrollGroundMaterial(uniforms: ScrollUniforms, region: boolean): ShaderMaterial {
	return new ShaderMaterial({
		uniforms: uniforms as unknown as ShaderMaterial['uniforms'],
		side: DoubleSide,
		defines: region ? { REGION: 1 } : {},
		vertexShader: /* glsl */ `
attribute vec2 flat2;
varying vec2 vS;
varying vec2 vUv2;
void main() {
	vS = flat2;
	vUv2 = uv;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
		fragmentShader: /* glsl */ `
uniform float uTime, uNight, uFade, uReady, uWash;
uniform vec3 uPaper;
uniform vec4 uRegion;
uniform sampler2D uInk, uMasks, uPaint, uNear, uSketch;
varying vec2 vS;
varying vec2 vUv2;
${SCROLL_NOISE}${SCROLL_PAPER}${SCROLL_FIELDS}${SCROLL_INK}${SCROLL_SEA}${SCROLL_NIGHT}${SCROLL_GROUND}
void main() {
	vec2 s = vS;
	vec2 dx = dFdx(s), dy = dFdy(s);
	float px = max(length(dx), length(dy));
	vec2 at = (s - uRegion.xy) / uRegion.zw;
	vec2 e = min(at, 1.0 - at) * uRegion.zw;
	float in_ = min(e.x, e.y);
#ifndef REGION
	if (uReady > 0.5 && in_ > 0.25) discard;
#endif
	float ink = 0.0;
	vec3 k = vec3(0.0);
#ifdef REGION
	/* the painting thins out toward its edge, where the sketch takes over */
	float lay = smoothstep(1.0, 7.0, in_ + (sFbm(s * 0.5) - 0.5) * 5.0);
	ink = texture2D(uInk, vec2(at.x, 1.0 - at.y)).r * lay;
	k = texture2D(uMasks, vec2(at.x, 1.0 - at.y)).rgb * vec3(lay, 1.0, lay);
#else
	float lay = 0.0;
#endif
	vec2 down = vec2(vUv2.x, 1.0 - vUv2.y);
	float sketch = texture2D(uSketch, down).r * (1.0 - lay);
	/* a dry brush: the sketch breaks up along its own grain */
	sketch *= 0.55 + 0.75 * sNoise(vec2(s.x * 2.6, s.y * 0.8)) ;
	ink = max(ink, sketch * 0.72);
	k.b = max(k.b, sketch * 0.5);
	vec4 paint = texture2D(uPaint, vUv2);
	float land = paint.a;
	vec3 nation = paint.rgb / max(paint.a, 0.02);
	float chroma = max(max(nation.r, nation.g), nation.b) - min(min(nation.r, nation.g), nation.b);
	vec4 wash = vec4(mix(vec3(dot(nation, vec3(0.3, 0.59, 0.11))), nation, 0.92), uWash * smoothstep(0.02, 0.12, chroma + (1.0 - max(nation.r, max(nation.g, nation.b)))));
	float aa = max(fwidth(land) * 0.7, 0.04);
	float dry = smoothstep(0.5 - aa, 0.5 + aa, land);
	float rag = 0.45 + 0.55 * sNoise(s * 1.7);
	vec3 c = uPaper;
	if (dry > 0.0) c = scrollGround(s, px, ink, k.r, k.g, k.b, wash, uPaper, uNight);
	if (dry < 1.0) {
		float coast = smoothstep(0.02, 0.5, texture2D(uNear, down).r);
		c = mix(scrollSea(s, px, uTime, coast, uPaper, uNight), c, dry);
	}
	/* the shore and the river banks: one brushed line */
	float g = abs(land - 0.5) / max(fwidth(land), 0.0005);
	float line = (1.0 - smoothstep(0.35, 1.35, g)) * step(0.004, fwidth(land)) * rag;
	c = mix(c, mix(vec3(0.150, 0.200, 0.225), vec3(0.780, 0.680, 0.450), uNight), line * 0.72);
	/* the scroll's edge: the paint lets go and the bare page goes on */
	vec2 r = min(vUv2, 1.0 - vUv2);
	float rim = min(r.x, r.y) + (sFbm(s * 0.02) - 0.5) * 0.09;
	c = mix(uPaper, c, smoothstep(0.025, 0.11, rim) * uFade);
	gl_FragColor = vec4(c, 1.0);
}`
	});
}

export function scrollTreeMaterial(uniforms: ScrollUniforms): ShaderMaterial {
	return new ShaderMaterial({
		uniforms: uniforms as unknown as ShaderMaterial['uniforms'],
		side: DoubleSide,
		vertexShader: /* glsl */ `
attribute vec3 at;
attribute vec2 stand;
varying vec2 vUv2;
${SCROLL_TREE_UV}
void main() {
	vUv2 = scrollTreeUv(position.xy, stand.x);
	vec4 p = modelViewMatrix * vec4(at, 1.0);
	/* a card facing the reader; its foot a little below the point it stands on */
	p.xy += vec2((position.x - 0.5) * stand.y, (position.y - 0.10) * stand.y);
	p.z += stand.y * 0.35;
	gl_Position = projectionMatrix * p;
}`,
		fragmentShader: /* glsl */ `
uniform sampler2D uTree;
uniform float uNight, uFade;
varying vec2 vUv2;
void main() {
	vec4 t = texture2D(uTree, vUv2);
	if (t.a < 0.42 || uFade < 0.5) discard;
	vec3 c = mix(t.rgb, t.rgb * vec3(0.52, 0.58, 0.70) + vec3(0.02, 0.03, 0.06), uNight);
	gl_FragColor = vec4(c, 1.0);
}`
	});
}
