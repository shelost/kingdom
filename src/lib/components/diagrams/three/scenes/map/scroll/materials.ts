/**
 * The painted scroll's materials: the ground (land and water, one opaque sheet, sharper on the tiles that have
 * come in) and the stands of trees on it. Their colours are chosen as they show on screen, so textures are read raw and nothing is
 * converted on the way out.
 */
import { Color, DataTexture, DoubleSide, LinearFilter, RedFormat, RepeatWrapping, ShaderMaterial, UnsignedByteType, Vector2, Vector3, Vector4, type Texture } from 'three';
import { SCROLL_FIELDS, SCROLL_INK, SCROLL_NOISE, SCROLL_PAPER, SCROLL_SEA } from './glsl';
import { SCROLL_GROUND, SCROLL_LAY, SCROLL_NIGHT, SCROLL_TREE_UV } from './ground.glsl';
import { ATLAS } from './atlas.glsl';
import { MIST } from './mist.glsl';
import { SCROLL_BOX as B, SCROLL_PAPER as PAPER, type MapLook } from '$lib/mapScroll';

/** The looks the same land is drawn in, as the shaders count them. */
const LOOKS: Record<MapLook, number> = { scroll: 0, mist: 1, atlas: 2 };
/** Turns a ground or tree material to another look; its shader is built the first time that look is drawn. */
export function wear(m: ShaderMaterial, look: MapLook) {
	if (m.defines.LOOK === LOOKS[look]) return;
	m.defines.LOOK = LOOKS[look];
	m.needsUpdate = true;
}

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
		/*
		 * The nations and the water, painted flat. One sheet holds the whole frame and stays; a sharper one of the
		 * reader's window lies over it, and there are two of those, so the next is laid while the last still shows.
		 */
		uPaint: { value: null as Texture | null },
		uPaintA: { value: null as Texture | null },
		uPaintB: { value: null as Texture | null },
		uNear: { value: null as Texture | null },
		uSketch: { value: null as Texture | null },
		/** The painted sheet's box on the fish-eyed sheet: x, y, w, h. */
		uSheet: { value: new Vector4(0, 0, 1, 1) },
		uSheetA: { value: new Vector4(0, 0, 1, 1) },
		uSheetB: { value: new Vector4(0, 0, 1, 1) },
		/** How far the window's two sheets have come in. */
		uMix: { value: new Vector2(0, 0) },
		/** Painted pixels a fish-eyed sheet unit: the whole sheet's, then the window's two. */
		uDense: { value: new Vector3(1, 1, 1) },
		/** Device pixels a CSS pixel; and the lens's scale on the land. */
		uRatio: { value: 1 },
		uLens: { value: 1 },
		/** 1: the land laid back behind the map's features; 0: in full detail. */
		uCalm: { value: 1 },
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
		defines: { LOOK: 0, ...(painted ? { PAINTED: 1 } : {}), ...(tile ? { TILE: 1 } : {}) },
		vertexShader: /* glsl */ `
attribute vec2 flat2;
/* the point on the fish-eyed sheet: where it falls on a painted sheet moves with that sheet, the mesh does not */
attribute vec2 bent;
varying vec2 vS;
varying vec2 vBent;
varying float vH;
varying vec3 vN;
uniform float uLens;
#ifdef TILE
attribute float far;
uniform float uIn;
#endif
void main() {
	vS = flat2;
	vBent = bent;
	vec3 p = position;
#ifdef TILE
	p.y = mix(far, p.y, uIn);
#endif
	vH = p.y * 50.0 / uLens;
	vN = normal;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,
		fragmentShader: /* glsl */ `
uniform float uTime, uNight, uFade, uReady, uWash, uRatio;
uniform vec2 uMix;
uniform vec3 uPaper, uDense;
uniform vec4 uBox, uSheet, uSheetA, uSheetB;
uniform sampler2D uInk, uMasks, uPaint, uPaintA, uPaintB, uNear, uSketch;
#ifdef TILE
uniform sampler2D uTileInk, uTileMasks;
uniform vec4 uTile;
uniform float uIn;
#endif
varying vec2 vS;
varying vec2 vBent;
varying float vH;
varying vec3 vN;
${SCROLL_NOISE}${SCROLL_PAPER}
#if LOOK == 0
${SCROLL_FIELDS}${SCROLL_INK}${SCROLL_SEA}${SCROLL_NIGHT}${SCROLL_GROUND}
#elif LOOK == 1
${MIST}
#else
${ATLAS}
#endif
${SCROLL_LAY}
/** One painted sheet at a point; soft: read over that many units round it, or 0 for the point itself. */
vec4 sheetAt(sampler2D t, vec4 box, float dense, vec2 b, vec2 dx, vec2 dy, float soft) {
	vec2 q = (b - box.xy) / box.zw;
	q.y = 1.0 - q.y;
	if (soft > 0.0) return textureLod(t, q, max(log2(soft * dense), 0.0));
	return textureGrad(t, q, vec2(dx.x, -dx.y) / box.zw, vec2(dy.x, -dy.y) / box.zw);
}
float sheetIn(vec4 box, vec2 b) {
	vec2 q = (b - box.xy) / box.zw;
	vec2 e = min(q, 1.0 - q);
	return smoothstep(0.015, 0.06, min(e.x, e.y));
}
vec4 paintAt(vec2 b, vec2 dx, vec2 dy, float wa, float wb, float soft) {
	vec4 c = vec4(0.0);
	if (max(wa, wb) < 1.0) c = sheetAt(uPaint, uSheet, uDense.x, b, dx, dy, soft);
	/* the pane still coming in lies on top */
	if (uMix.x >= 1.0 && wa > 0.0) c = mix(c, sheetAt(uPaintA, uSheetA, uDense.y, b, dx, dy, soft), wa);
	if (wb > 0.0) c = mix(c, sheetAt(uPaintB, uSheetB, uDense.z, b, dx, dy, soft), wb);
	if (uMix.x < 1.0 && wa > 0.0) c = mix(c, sheetAt(uPaintA, uSheetA, uDense.y, b, dx, dy, soft), wa);
	return c;
}
void main() {
	vec2 s = vS;
	vec2 dx = dFdx(s), dy = dFdy(s);
	float px = max(length(dx), length(dy));
	vec2 at = (s - uBox.xy) / uBox.zw;
	vec2 e = min(at, 1.0 - at) * uBox.zw;
	float in_ = min(e.x, e.y);
	vec2 bx = dFdx(vBent), by = dFdy(vBent);
#ifndef PAINTED
	if (uReady > 0.5 && in_ > 0.25) discard;
#endif
	float ink = 0.0;
	float range = 0.0;
	vec3 k = vec3(0.0);
#ifdef PAINTED
	/* the painting thins out toward its edge, where the sketch takes over */
	float lay = scrollLay(s, in_);
	ink = texture2D(uInk, at).r;
	k = texture2D(uMasks, at).rgb;
#if LOOK == 1
	/* how much range lies about, wide and soft: the cloud gathers there */
	range = smoothstep(0.03, 0.60, textureLod(uMasks, at, 3.8).b * 0.6 + textureLod(uMasks, at, 5.1).b * 0.6);
#endif
#ifdef TILE
	vec2 near = (s - uTile.xy) / uTile.zw;
	ink = mix(ink, texture2D(uTileInk, near).r, uIn);
	k = mix(k, texture2D(uTileMasks, near).rgb, uIn);
#endif
	ink *= lay;
	k *= lay;
	range *= lay;
#else
	float lay = 0.0;
#endif
	vec2 down = (vBent - uSheet.xy) / uSheet.zw;
	float sketch = texture2D(uSketch, down).r * (1.0 - lay);
	/* a dry brush: the sketch breaks up along its own grain */
	float grain = mix(0.45 + 0.95 * sNoise(vec2(s.x * 2.6 + s.y * 0.7, s.y * 0.8)), 0.92, smoothstep(0.2, 0.6, px));
#if LOOK == 0
	ink = max(ink, sketch * grain);
#endif
	k.b = max(k.b, sketch * 0.6);
	range = max(range, sketch * 0.5);
	/* the same green woods lie on the sketch's hills */
	float hill = texture2D(uSketch, down).g * (1.0 - lay);
	k.g = max(k.g, hill * mix(smoothstep(0.30, 0.62, sFbm(s * 0.33 + 5.0)), 0.42 * smoothstep(0.25, 0.7, sFbm(s * 0.05 + 5.0)), smoothstep(0.18, 0.5, px)));
	float wa = uMix.x > 0.0 ? uMix.x * sheetIn(uSheetA, vBent) : 0.0;
	float wb = uMix.y > 0.0 ? uMix.y * sheetIn(uSheetB, vBent) : 0.0;
	vec4 paint = paintAt(vBent, bx, by, wa, wb, 0.0);
	float land = paint.a;
	vec3 nation = paint.rgb / max(paint.a, 0.02);
	float chroma = max(max(nation.r, nation.g), nation.b) - min(min(nation.r, nation.g), nation.b);
	float owned = smoothstep(0.02, 0.12, chroma + (1.0 - max(nation.r, max(nation.g, nation.b))));
	vec3 dye = mix(vec3(dot(nation, vec3(0.3, 0.59, 0.11))), nation, 0.92);
	float slope = fwidth(land);
	float aa = max(slope * 0.7, 0.04);
	float dry = smoothstep(0.5 - aa, 0.5 + aa, land);
	vec3 c = uPaper;
#if LOOK == 0
	vec4 wash = vec4(dye, uWash * owned);
	float rag = 0.45 + 0.55 * sNoise(s * 1.7);
	if (dry > 0.0) c = scrollGround(s, px, ink, k.r, k.g, k.b, wash, uPaper, uNight);
	if (dry < 1.0) {
		float coast = smoothstep(0.02, 0.5, texture2D(uNear, down).r);
		c = mix(scrollSea(s, px, uTime, coast, uPaper, uNight), c, dry);
	}
	/* the shore and the river banks: one brushed line */
	float g = abs(land - 0.5) / max(slope, 0.0005);
	float line = (1.0 - smoothstep(0.35, 1.35, g)) * step(0.004, slope) * rag;
	c = mix(c, mix(vec3(0.150, 0.200, 0.225), vec3(0.780, 0.680, 0.450), uNight), line * 0.72);
#else
	/* the paint read ever wider round the point: how far the shore is, and how near another nation's ground */
	vec4 w1 = paintAt(vBent, bx, by, wa, wb, 1.6), w2 = paintAt(vBent, bx, by, wa, wb, 3.4), w3 = paintAt(vBent, bx, by, wa, wb, 7.0);
	float ashore = (w1.a + w2.a + w3.a) / 3.0;
	float off = max((0.5 - ashore) * 9.0, 0.0) + max((0.42 - texture2D(uNear, down).r) * 26.0, 0.0) * step(ashore, 0.12) * smoothstep(0.12, 0.0, ashore);
	vec3 round_ = (w1.rgb / max(w1.a, 0.05) + w2.rgb / max(w2.a, 0.05) + w3.rgb / max(w3.a, 0.05)) / 3.0;
	float other = smoothstep(0.02, 0.30, length(round_ - nation));
	/* a river is water with land close all round it */
	float stream = smoothstep(0.30, 0.55, w2.a) * smoothstep(0.30, 0.60, w3.a);
	/* the ground is let down to the box's edge and up again past it: a bank that must not catch the light */
	vec3 n = normalize(mix(vec3(0.0, 1.0, 0.0), normalize(vN), smoothstep(3.0, 16.0, abs(in_))));
#if LOOK == 1
	float soft = 0.0;
#ifdef PAINTED
	soft = texture2D(uInk, at, 0.6).r;
#ifdef TILE
	soft = mix(soft, texture2D(uTileInk, near, 1.6).r, uIn);
#endif
	soft *= lay;
#endif
	if (dry > 0.0) c = mistLand(s, px, uTime, vH, n, soft, k.r, k.g, k.b, range, vec4(dye, owned * (0.30 + 0.35 * other)), uNight);
	if (dry < 1.0) c = mix(mix(mistSea(s, px, uTime, off, uNight), mistRiver(s, uTime, uNight), stream), c, smoothstep(0.0, 1.0, land));
#else
	/* the flatter of the two ways across: a slope turned away from the reader is no farther off */
	float far = aFar(min(length(dx), length(dy)) * uRatio);
	float border = max(other, (1.0 - smoothstep(0.55, 0.95, ashore)) * 0.55 * far);
	if (dry > 0.0) c = atlasLand(s, px, far, vH, n, ink, k.r, k.g, k.b, border, vec4(dye, owned), uNight);
	if (dry < 1.0) c = mix(mix(atlasSea(s, px, far, uTime, off, uNight), atlasRiver(far, uNight), stream), c, dry);
	float g = abs(land - 0.5) / max(slope, 0.0005);
	float line = (1.0 - smoothstep(0.35, 1.35, g)) * step(0.004, slope) * mix(0.10, 0.62, far) * (1.0 - stream * 0.6);
	/* a frontier: where the dye turns from one pixel to the next */
	float turn = smoothstep(0.03, 0.12, length(fwidth(nation))) * smoothstep(0.9, 1.0, land) * smoothstep(0.14, 0.34, other);
	c = mix(c, atlasLine(far, uNight), max(line, turn * 0.85 * far));
#endif
#endif
	/* the sheet's edge: the paint lets go and the bare page goes on */
	vec2 r = min(down, 1.0 - down);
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
		defines: { LOOK: 0, ...(few ? { FEW: 1 } : {}) },
		side: DoubleSide,
		vertexShader: /* glsl */ `
attribute vec3 at;
attribute vec2 stand;
attribute vec2 ground;
uniform float uTall, uRatio, uLens;
uniform vec4 uBox;
uniform float uIn;
varying vec2 vUv2;
varying float vPale;
varying float vFoot;
${SCROLL_NOISE}${SCROLL_LAY}${SCROLL_TREE_UV}
void main() {
	vUv2 = scrollTreeUv(position.xy, stand.x);
	vFoot = position.y;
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
#if LOOK > 0
	/* the printed sheet has no trees on it, and the cloud swallows them well before that */
	float wide = 50.0 / (projectionMatrix[1][1] * uTall * 0.5) * uRatio / uLens;
	share *= 1.0 - smoothstep(0.16, 0.30, wide);
#endif
	float stay = step(die, share) * step(fract(die * 91.7), scrollLay(ground, min(in2.x, in2.y)));
	float size = stand.y * grow * stay * uIn;
#if LOOK == 1
	size *= 0.74;
#endif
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
varying float vFoot;
#if LOOK > 0
${SCROLL_NOISE}
#endif
#if LOOK == 1
${MIST}
#elif LOOK == 2
${ATLAS}
#endif
void main() {
	vec4 t = texture2D(uTree, vUv2);
	if (t.a < 0.42 || uFade < 0.5) discard;
#if LOOK == 1
	gl_FragColor = vec4(mistTree(t.rgb, vFoot, uNight), 1.0);
	return;
#elif LOOK == 2
	gl_FragColor = vec4(atlasTree(t.rgb, vFoot, uNight), 1.0);
	return;
#endif
	vec3 day = mix(t.rgb, vec3(0.560, 0.660, 0.540), vPale);
	vec3 c = mix(day, t.rgb * vec3(0.52, 0.58, 0.70) + vec3(0.02, 0.03, 0.06), uNight);
	gl_FragColor = vec4(c, 1.0);
}`
	});
}
