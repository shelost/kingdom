/**
 * The painted scroll's materials: the ground (land and water, one opaque sheet, sharper on the tiles that have
 * come in) and the stands of trees on it. Their colours are chosen as they show on screen, so textures are read raw and nothing is
 * converted on the way out.
 */
import { Color, DataTexture, DoubleSide, LinearFilter, RedFormat, RepeatWrapping, ShaderMaterial, UnsignedByteType, Vector4, type Texture } from 'three';
import { SCROLL_FIELDS, SCROLL_INK, SCROLL_NOISE, SCROLL_PAPER, SCROLL_SEA } from './glsl';
import { SCROLL_GROUND, SCROLL_LAY, SCROLL_NIGHT, SCROLL_TREE_UV } from './ground.glsl';
import { SCROLL_BOX as B, SCROLL_PAPER as PAPER } from '$lib/mapScroll';

const raw = (hex: string) => {
	const n = parseInt(hex.slice(1), 16);
	return new Color().setRGB(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 'srgb-linear');
};

/** The brush's noise (`sNoise`): a tile of random greys, the same on every visit. */
function noiseTile(): DataTexture {
	const d = new Uint8Array(256 * 256);
	let v = 1751;
	for (let i = 0; i < d.length; i++) {
		v = (Math.imul(v, 1664525) + 1013904223) >>> 0;
		d[i] = v >>> 24;
	}
	const t = new DataTexture(d, 256, 256, RedFormat, UnsignedByteType);
	t.wrapS = t.wrapT = RepeatWrapping;
	t.magFilter = t.minFilter = LinearFilter;
	t.unpackAlignment = 1;
	t.needsUpdate = true;
	return t;
}

/** Shared by every ground mesh and the trees, so one write reaches them all. */
export function scrollUniforms() {
	return {
		uTime: { value: 0 },
		uNight: { value: 0 },
		uFade: { value: 1 },
		uPaper: { value: raw(PAPER.light) },
		uBox: { value: new Vector4(B.x, B.y, B.w, B.h) },
		uInk: { value: null as Texture | null },
		uMasks: { value: null as Texture | null },
		uReady: { value: 0 },
		uTree: { value: null as Texture | null },
		uNoise: { value: noiseTile() },
		uPaint: { value: null as Texture | null },
		uNear: { value: null as Texture | null },
		uSketch: { value: null as Texture | null },
		/** The painted sheet's box on the fish-eyed sheet: x, y, w, h. */
		uSheet: { value: new Vector4(0, 0, 1, 1) },
		/** How strongly the nations' colours stain the paper. */
		uWash: { value: 0.3 },
		/** The screen's height in device pixels, so a tree knows how large it is drawn. */
		uTall: { value: 900 }
	};
}
export type ScrollUniforms = ReturnType<typeof scrollUniforms>;

/** What one near tile brings of its own; `uIn` eases it in over the far view's coarser painting. */
export function scrollTileUniforms(ink: Texture, masks: Texture, rect: Vector4) {
	return { uTileInk: { value: ink }, uTileMasks: { value: masks }, uTile: { value: rect }, uIn: { value: 0 } };
}
export type ScrollTileUniforms = ReturnType<typeof scrollTileUniforms>;

/**
 * `painted`: the painted box's own ground, far or, with a tile, near; without it the sheet round the box, which
 * leaves the box's ground open and is sketched from the map's relief.
 */
export function scrollGroundMaterial(uniforms: ScrollUniforms, painted: boolean, tile?: ScrollTileUniforms): ShaderMaterial {
	return new ShaderMaterial({
		uniforms: { ...uniforms, ...tile } as unknown as ShaderMaterial['uniforms'],
		side: DoubleSide,
		defines: { ...(painted ? { PAINTED: 1 } : {}), ...(tile ? { TILE: 1 } : {}) },
		vertexShader: /* glsl */ `
attribute vec2 flat2;
varying vec2 vS;
varying vec2 vUv2;
#ifdef PAINTED
/* the point on the fish-eyed sheet: where it falls on the painted window moves with each window, the mesh does not */
attribute vec2 bent;
uniform vec4 uSheet;
#endif
#ifdef TILE
attribute float far;
uniform float uIn;
#endif
void main() {
	vS = flat2;
	vec3 p = position;
#ifdef PAINTED
	vUv2 = vec2((bent.x - uSheet.x) / uSheet.z, 1.0 - (bent.y - uSheet.y) / uSheet.w);
#else
	vUv2 = uv;
#endif
#ifdef TILE
	p.y = mix(far, p.y, uIn);
#endif
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,
		fragmentShader: /* glsl */ `
uniform float uTime, uNight, uFade, uReady, uWash;
uniform vec3 uPaper;
uniform vec4 uBox;
uniform sampler2D uInk, uMasks, uPaint, uNear, uSketch;
#ifdef TILE
uniform sampler2D uTileInk, uTileMasks;
uniform vec4 uTile;
uniform float uIn;
#endif
varying vec2 vS;
varying vec2 vUv2;
${SCROLL_NOISE}${SCROLL_PAPER}${SCROLL_FIELDS}${SCROLL_INK}${SCROLL_SEA}${SCROLL_NIGHT}${SCROLL_GROUND}${SCROLL_LAY}
void main() {
	vec2 s = vS;
	vec2 dx = dFdx(s), dy = dFdy(s);
	float px = max(length(dx), length(dy));
	vec2 at = (s - uBox.xy) / uBox.zw;
	vec2 e = min(at, 1.0 - at) * uBox.zw;
	float in_ = min(e.x, e.y);
#ifndef PAINTED
	if (uReady > 0.5 && in_ > 0.25) discard;
#endif
	float ink = 0.0;
	vec3 k = vec3(0.0);
#ifdef PAINTED
	/* the painting thins out toward its edge, where the sketch takes over */
	float lay = scrollLay(s, in_);
	ink = texture2D(uInk, at).r;
	k = texture2D(uMasks, at).rgb;
#ifdef TILE
	vec2 near = (s - uTile.xy) / uTile.zw;
	ink = mix(ink, texture2D(uTileInk, near).r, uIn);
	k = mix(k, texture2D(uTileMasks, near).rgb, uIn);
#endif
	ink *= lay;
	k *= lay;
#else
	float lay = 0.0;
#endif
	vec2 down = vec2(vUv2.x, 1.0 - vUv2.y);
	float sketch = texture2D(uSketch, down).r * (1.0 - lay);
	/* a dry brush: the sketch breaks up along its own grain */
	float grain = mix(0.45 + 0.95 * sNoise(vec2(s.x * 2.6 + s.y * 0.7, s.y * 0.8)), 0.92, smoothstep(0.2, 0.6, px));
	ink = max(ink, sketch * grain);
	k.b = max(k.b, sketch * 0.6);
	/* the same green woods lie on the sketch's hills */
	float hill = texture2D(uSketch, down).g * (1.0 - lay);
	k.g = max(k.g, hill * mix(smoothstep(0.30, 0.62, sFbm(s * 0.33 + 5.0)), 0.42 * smoothstep(0.25, 0.7, sFbm(s * 0.05 + 5.0)), smoothstep(0.18, 0.5, px)));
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

/** `few`: the far view's scattered stands, each drawn large enough to be a clump; else a near tile's own trees. */
export function scrollTreeMaterial(uniforms: ScrollUniforms, few: boolean, grown: { value: number }): ShaderMaterial {
	return new ShaderMaterial({
		uniforms: { ...uniforms, uIn: grown } as unknown as ShaderMaterial['uniforms'],
		defines: few ? { FEW: 1 } : {},
		side: DoubleSide,
		vertexShader: /* glsl */ `
attribute vec3 at;
attribute vec2 stand;
attribute vec2 ground;
uniform float uTall;
uniform vec4 uBox;
uniform float uIn;
varying vec2 vUv2;
varying float vPale;
${SCROLL_NOISE}${SCROLL_LAY}${SCROLL_TREE_UV}
void main() {
	vUv2 = scrollTreeUv(position.xy, stand.x);
	/* the sheet comes in with its first row at the top */
	vUv2.y = 1.0 - vUv2.y;
	vec4 p = modelViewMatrix * vec4(at, 1.0);
	/*
	 * A painter draws fewer, larger trees the farther he stands: as the cards shrink on screen a share of
	 * them goes and the rest grow, so a wood stays a scatter of clumps and never a field of specks. They
	 * thin out toward the painted region's edge too, with its ink.
	 */
	float tall = stand.y * projectionMatrix[1][1] * length(modelViewMatrix[1].xyz) * uTall * 0.5;
	float close = smoothstep(8.0, 28.0, tall);
	float die = sHash(ground * 7.3);
	vec2 in2 = min(ground - uBox.xy, uBox.xy + uBox.zw - ground);
#ifdef FEW
	/* one stand for fifteen: never under a clump's size, gone when the whole land is a hand wide */
	float grow = clamp(11.0 / max(tall, 0.01), 1.0, 3.6);
	float share = smoothstep(2.8, 5.5, tall);
#else
	float grow = mix(2.1, 1.0, close);
	float share = mix(0.10, 1.0, close);
#endif
	float stay = step(die, share) * step(fract(die * 91.7), scrollLay(ground, min(in2.x, in2.y)));
	float size = stand.y * grow * stay * uIn;
	vPale = (1.0 - close) * 0.45;
	/* a card facing the reader; its foot a little below the point it stands on */
	p.xy += vec2((position.x - 0.5) * size, (position.y - 0.10) * size);
	p.z += size * 0.35;
	gl_Position = projectionMatrix * p;
}`,
		fragmentShader: /* glsl */ `
uniform sampler2D uTree;
uniform float uNight, uFade;
varying vec2 vUv2;
varying float vPale;
void main() {
	vec4 t = texture2D(uTree, vUv2);
	if (t.a < 0.42 || uFade < 0.5) discard;
	vec3 day = mix(t.rgb, vec3(0.560, 0.660, 0.540), vPale);
	vec3 c = mix(day, t.rgb * vec3(0.52, 0.58, 0.70) + vec3(0.02, 0.03, 0.06), uNight);
	gl_FragColor = vec4(c, 1.0);
}`
	});
}
