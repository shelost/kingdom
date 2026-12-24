/**
 * The painted scroll's brush, shared by its ground, its sea and its trees: GLSL only, no imports, so
 * scripts/map-scroll/preview.py can draw the same look off the site.
 *
 * Everything is measured in sheet units (`mapTerrain.ts`, ~2 km each), so a stroke keeps its place on
 * the land; `px` is how many of them one screen pixel covers, and a mark finer than that fades to its
 * own mean instead of shimmering.
 */

export const SCROLL_NOISE = /* glsl */ `
uniform sampler2D uNoise;
float sHash(vec2 p) {
	p = fract(p * vec2(127.1, 311.7));
	p += dot(p, p + 34.5);
	return fract(p.x * p.y);
}
vec2 sHash2(vec2 p) { return vec2(sHash(p), sHash(p + 17.3)); }
float sNoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	/* the four corners come from one read of a small tile of random greys: the brush asks for a lot of noise */
	return texture2D(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0).r;
}
float sFbm(vec2 p) {
	return sNoise(p) * 0.52 + sNoise(p * 2.03 + 7.1) * 0.29 + sNoise(p * 4.1 + 3.7) * 0.19;
}
`;

/** Hanji: warm paper with long mulberry fibres and slow stains. */
export const SCROLL_PAPER = /* glsl */ `
vec3 scrollPaper(vec2 s, float px, vec3 paper) {
	float stain = sFbm(s * 0.035) - 0.5;
	float cloud = sFbm(s * 0.21 + 40.0) - 0.5;
	float fine = 1.0 - smoothstep(0.02, 0.12, px);
	float fibre = sNoise(vec2(s.x * 2.6 + s.y * 1.3, s.y * 11.0 + sNoise(s * 1.7) * 6.0)) - 0.5;
	float tooth = sNoise(s * 26.0) - 0.5;
	vec3 c = paper;
	c *= 1.0 + stain * 0.075 + cloud * 0.04;
	c -= vec3(0.0, 0.004, 0.018) * (stain + 0.5) * 2.0;
	c *= 1.0 + fine * (fibre * 0.03 + tooth * 0.022);
	return c;
}
`;

/**
 * Paddies and dry fields as a painter lays them: long uneven strips in soft green, ochre and pale water
 * blue, each ruled with its own furrows, with the ridge path between them in thin ink. rgb, and in `a`
 * how much of the ground they cover.
 */
export const SCROLL_FIELDS = /* glsl */ `
vec4 scrollFields(vec2 s, float px, float mask) {
	vec2 q = s;
	q.y += (sNoise(s * vec2(0.75, 0.4)) - 0.5) * 0.62 + sin(s.x * 1.9 + s.y * 0.6) * 0.05;
	q.x += (sNoise(s * 0.6 + 9.0) - 0.5) * 0.7;
	float rowH = 0.34;
	float row = floor(q.y / rowH);
	float fy = fract(q.y / rowH);
	float wide = 0.62 + 0.5 * sHash(vec2(row, 3.0));
	float cx = q.x / wide + sHash(vec2(row, 8.0)) * 7.0;
	float col = floor(cx);
	float fx = fract(cx);
	float id = sHash(vec2(col, row));
	float id2 = sHash(vec2(col + 31.0, row));
	/* ragged edge: a whole field is in or out */
	float here = step(0.30 + 0.45 * id2, mask);
	vec3 green = vec3(0.655, 0.745, 0.475);
	vec3 deep = vec3(0.535, 0.665, 0.465);
	vec3 ochre = vec3(0.850, 0.690, 0.385);
	vec3 water = vec3(0.690, 0.755, 0.765);
	vec3 straw = vec3(0.865, 0.820, 0.640);
	vec3 c = id < 0.34 ? green : id < 0.50 ? deep : id < 0.70 ? water : id < 0.86 ? ochre : straw;
	c *= 0.96 + 0.08 * id2;
	/* the wash pools at one end */
	c = mix(c, c * 0.93, smoothstep(0.35, 1.0, fx) * 0.7);
	if (here < 0.5) return vec4(0.0);
	float near = 1.0 - smoothstep(0.012, 0.05, px);
	float furrow = id2 < 0.5 ? sin((fy + fx * 0.12) * 6.2831 * 4.0) : sin((fx * wide / rowH) * 6.2831 * 4.0 + fy);
	c *= 1.0 - near * 0.13 * smoothstep(0.25, 1.0, furrow) * (id < 0.5 || id > 0.7 ? 1.0 : 0.35);
	float e = min(min(fx, 1.0 - fx) * wide, min(fy, 1.0 - fy) * rowH);
	float w = max(0.012, px * 0.65);
	float line = 1.0 - smoothstep(w * 0.45, w * 1.5, e);
	line *= 0.55 + 0.45 * sNoise(s * 5.0);
	float far = smoothstep(0.05, 0.16, px);
	c = mix(c, vec3(0.31, 0.32, 0.27), line * mix(0.62, 0.22, far));
	return vec4(c, here);
}
`;

/** Ink laid over a colour: it darkens and cools, and thin ink lets the colour through. */
export const SCROLL_INK = /* glsl */ `
vec3 scrollInk(vec3 under, float ink, vec2 s, float px) {
	if (ink < 0.004) return under;
	/* wet washes laid one over another: each has a crisp, ragged edge where it dried */
	float rag = (sNoise(s * 9.0) - 0.5) * 0.10 + (sNoise(s * 27.0) - 0.5) * 0.09;
	float v = ink + rag * smoothstep(0.0, 0.12, ink);
	float aa = 0.022 + px * 0.5;
	float laid = 0.20 * smoothstep(0.10 - aa, 0.10 + aa, v) + 0.24 * smoothstep(0.27 - aa, 0.27 + aa, v) + 0.26 * smoothstep(0.46 - aa, 0.46 + aa, v) + 0.22 * smoothstep(0.66 - aa, 0.66 + aa, v);
	float near = 1.0 - smoothstep(0.03, 0.16, px);
	float a = mix(ink, laid, 0.35 + 0.35 * near);
	vec3 pale = vec3(0.560, 0.650, 0.625);
	vec3 dark = vec3(0.165, 0.200, 0.212);
	/* from afar a mountain is a grey-green wash with a dark crest, not a black mark */
	float afar = smoothstep(0.10, 0.34, px);
	dark = mix(dark, vec3(0.270, 0.330, 0.330), afar * 0.75);
	vec3 tone = mix(pale, dark, smoothstep(0.10, 0.80, a));
	return mix(under, under * tone * 1.05, clamp(a * mix(1.45, 1.25, afar), 0.0, 1.0));
}
`;

/** The sea: a flat mineral blue, deeper by the shore, crossed by thin brushed wave lines. */
export const SCROLL_SEA = /* glsl */ `
float scrollWaves(vec2 s, float t, float size, float px) {
	float ink = 0.0;
	for (int k = 0; k < 2; k++) {
		float z = size * (k == 0 ? 1.0 : 0.57);
		vec2 p = s / vec2(z * 2.3, z) + float(k) * 13.7;
		p.x += t * 0.012 * (k == 0 ? 1.0 : -0.7);
		vec2 cell = floor(p);
		vec2 f = fract(p) - 0.5;
		float r = sHash(cell);
		if (r < 0.66) continue;
		vec2 off = (sHash2(cell + 5.0) - 0.5) * vec2(0.24, 0.42);
		f -= off;
		float len = 0.20 + 0.16 * sHash(cell + 9.0);
		float u = f.x / len;
		if (abs(u) > 1.0) continue;
		/* one long low arc with a curl of a second behind it */
		float arc = 0.10 * u * u - 0.035 * sin(u * 4.2 + r * 20.0 + t * 0.25);
		float body = (1.0 - u * u);
		float w = (0.020 + 0.020 * body) * body;
		float d = abs(f.y + arc) * 1.0;
		float aa = px / z * 1.2;
		ink = max(ink, (1.0 - smoothstep(w, w + aa + 0.008, d)) * body * (0.5 + 0.5 * r));
	}
	return ink;
}
/** s: sheet point, coast: 1 at the shore falling to 0 offshore. */
vec3 scrollSea(vec2 s, float px, float t, float coast, vec3 paper, float night) {
	vec3 blue = mix(vec3(0.615, 0.735, 0.745), vec3(0.085, 0.140, 0.215), night);
	vec3 deep = mix(vec3(0.470, 0.620, 0.655), vec3(0.060, 0.110, 0.180), night);
	float pool = sFbm(s * 0.07 + 21.0);
	vec3 c = mix(blue, deep, smoothstep(0.25, 0.95, coast) * 0.75);
	c = mix(c, scrollPaper(s, px, paper), (1.0 - smoothstep(0.0, 0.5, coast)) * (0.12 + mix(0.30, 0.07, smoothstep(0.10, 0.34, px)) * smoothstep(0.35, 0.75, pool)));
	c *= 0.965 + 0.07 * sFbm(s * vec2(0.25, 1.1));
	/* wave lines at two sizes, each drawn only while it is wide enough on screen to be a stroke */
	float big = smoothstep(0.022, 0.05, px) * (1.0 - smoothstep(0.11, 0.26, px));
	if (big > 0.0) big *= scrollWaves(s, t, 3.2, px);
	float small = 1.0 - smoothstep(0.03, 0.07, px);
	if (small > 0.0) small *= 0.75 * scrollWaves(s + 50.0, t, 0.9, px);
	c = mix(c, mix(vec3(0.200, 0.320, 0.375), vec3(0.560, 0.520, 0.400), night), max(big, small) * 0.62);
	return c;
}
`;
