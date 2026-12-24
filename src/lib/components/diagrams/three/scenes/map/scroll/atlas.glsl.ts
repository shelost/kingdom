/**
 * The atlas (Heewon, 2026-12-24: "also do a style based on the game victoria 3"): from afar a printed sheet of
 * cream paper, each nation a flat wash that deepens toward its border, a pale sea with a graticule; come close
 * and the print gives way to the country itself in clear daylight, green land, hedged fields, dark conifers,
 * deep blue water. Only the general manner is taken; every line of it is ours. GLSL only, shared with
 * scripts/map-scroll/preview.py, after SCROLL_NOISE.
 */
export const ATLAS = /* glsl */ `
/** 1: the land as a backdrop for what stands on it (the default); 0: hedges, groves and crags. */
#ifndef HAS_CALM
#define HAS_CALM
uniform float uCalm;
#endif
/** 0 close by, 1 on the printed sheet. px: sheet units a CSS pixel, so every screen turns at the same zoom. */
float aFar(float px) { return smoothstep(0.11, 0.30, px); }
float aBlot(vec2 p) { return sNoise(p) * 0.6 + sNoise(p * 2.13 + 4.7) * 0.28 + sNoise(p * 4.7 + 1.3) * 0.12; }
/** Plots of uneven shape with a hedge between. x: which plot, y: distance to its hedge. */
vec2 aPlots(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	float d1 = 9.0, d2 = 9.0, id = 0.0;
	for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
		vec2 g = vec2(float(x), float(y));
		vec2 o = vec2(sHash(i + g), sHash(i + g + 17.3)) * 0.7 + 0.15;
		vec2 r = g + o - f;
		float d = max(abs(r.x), abs(r.y)) * 0.55 + length(r) * 0.45;
		if (d < d1) { d2 = d1; d1 = d; id = sHash(i + g + 3.1); } else if (d < d2) d2 = d;
	}
	return vec2(id, d2 - d1);
}
/** The printed sheet under everything: cream stock, a breath of fibre. */
vec3 aPaper(vec2 s, float night) {
	float fibre = aBlot(s * 0.030) * 0.6 + sNoise(s * 0.9) * 0.4;
	return mix(mix(vec3(0.915, 0.880, 0.805), vec3(0.972, 0.948, 0.890), fibre), mix(vec3(0.142, 0.132, 0.122), vec3(0.182, 0.170, 0.156), fibre), night);
}
/** border: 0 deep inside a nation, 1 on its frontier or shore. n: the ground's normal. */
vec3 atlasLand(vec2 s, float px, float far, float h, vec3 n, float ink, float field, float wood, float mass, float border, vec4 wash, float night) {
	float sun = dot(n, normalize(vec3(-0.55, 0.66, -0.51)));
	float tall = smoothstep(1.2, 9.0, h);

	/* —— the country itself —— */
	float slow = aBlot(s * 0.16 + 2.0), quick = aBlot(s * 1.7);
	vec3 grass = mix(vec3(0.330, 0.420, 0.190), vec3(0.500, 0.545, 0.270), slow);
	grass = mix(grass, vec3(0.600, 0.560, 0.355), smoothstep(0.58, 0.82, aBlot(s * 0.31 + 11.0)) * 0.55);
	quick = mix(quick, 0.5, uCalm * 0.8);
	grass *= 0.86 + 0.28 * quick;
	vec3 forest = mix(vec3(0.120, 0.205, 0.120), vec3(0.205, 0.300, 0.150), quick);
	vec2 plot = aPlots(s * 1.15);
	vec3 crop = mix(vec3(0.360, 0.455, 0.185), vec3(0.655, 0.600, 0.310), smoothstep(0.35, 0.95, plot.x));
	crop = mix(crop, vec3(0.450, 0.360, 0.235), step(0.86, plot.x));
	float turn = plot.x * 6.283;
	float rows = 0.5 + 0.5 * sin(dot(s, vec2(cos(turn), sin(turn))) * 26.0);
	crop *= 1.0 - 0.14 * rows * (1.0 - smoothstep(0.02, 0.09, px));
	crop = mix(vec3(0.165, 0.240, 0.115), crop, smoothstep(0.02, 0.02 + max(0.05, px * 1.6), plot.y));
	vec3 rock = mix(vec3(0.430, 0.425, 0.370), vec3(0.560, 0.545, 0.510), quick);
	vec3 land = grass;
	land = mix(land, forest, wood * 0.80 * smoothstep(0.10, 0.60, aBlot(s * 0.8 + 6.0) + wood * 0.30) * mix(1.0, 0.38, uCalm));
	land = mix(land, mix(crop, vec3(0.585, 0.565, 0.300), uCalm), smoothstep(0.30, 0.62, field) * mix(1.0, 0.45, uCalm));
	/* woods on the lower slopes, bare rock where it is steep, snow on the highest */
	float steep = 1.0 - clamp(n.y, 0.0, 1.0);
	land = mix(land, forest * 1.12, smoothstep(0.10, 0.45, mass) * mix(0.78, 0.42, uCalm));
	land = mix(land, rock, smoothstep(0.30, 0.62, steep + tall * 0.22 + (quick - 0.5) * 0.25) * smoothstep(0.15, 0.6, mass) * mix(0.85, 0.45, uCalm));
	land = mix(land, vec3(0.900, 0.925, 0.945), smoothstep(11.0, 16.0, h + quick * 2.5) * smoothstep(0.35, 0.8, n.y) * 0.80);
	land *= 1.0 - (1.0 - uCalm) * ink * 0.42 * smoothstep(0.1, 0.6, mass);
	float lit = smoothstep(-0.15, 0.90, sun);
	land = mix(land, vec3(0.735, 0.700, 0.520), uCalm * 0.55);
	land *= mix(mix(vec3(0.540, 0.570, 0.640), vec3(1.300, 1.250, 1.120), lit), vec3(1.10, 1.09, 1.04), uCalm * 0.40);
	/* the nation shows as a stain that gathers at its frontier */
	land *= mix(vec3(1.0), wash.rgb / max(max(wash.r, wash.g), max(wash.b, 0.05)) * 1.12, border * 0.62 * wash.a);
	land = mix(land, land * vec3(0.360, 0.365, 0.460) + vec3(0.018, 0.016, 0.024), night);

	/* —— the printed sheet —— */
	vec3 paper = aPaper(s, night);
	float mottle = aBlot(s * 0.075 + 3.0) * 0.65 + aBlot(s * 0.42) * 0.35;
	vec3 dye = mix(wash.rgb, vec3(dot(wash.rgb, vec3(0.3, 0.59, 0.11))), 0.12);
	float lay = wash.a * (0.58 + 0.16 * (mottle - 0.5) + 0.34 * border);
	vec3 print = mix(paper, mix(paper * dye * 1.12, dye, 0.55) * mix(1.0, 0.80, border), clamp(lay, 0.0, 0.94));
	if (night > 0.5) print = mix(paper, dye * mix(0.50, 0.72, border), clamp(lay, 0.0, 0.9));
	/* hills as an engraver shades them: a little light, a little dark, on the wash */
	float relief = (sun - 0.66) * mix(0.34, 0.40, night) * (1.0 - 0.45 * uCalm);
	print *= 1.0 + clamp(relief, -0.24, 0.14) * smoothstep(0.05, 0.4, mass + 0.12);
	return mix(land, print, far);
}
/** Deep water close by, pale paper from afar. off: sheet units from land. */
vec3 atlasSea(vec2 s, float px, float far, float t, float off, float night) {
	vec3 deep = mix(vec3(0.050, 0.135, 0.255), vec3(0.080, 0.205, 0.335), aBlot(s * 0.05));
	vec3 water = mix(vec3(0.200, 0.440, 0.500), deep, smoothstep(0.0, 3.2, off));
	water = mix(water, vec3(0.420, 0.610, 0.600), (1.0 - smoothstep(0.0, 0.55, off)) * 0.55);
	float swell = sNoise(s * vec2(1.6, 3.6) + vec2(t * 0.16, -t * 0.10)) * sNoise(s * vec2(2.9, 5.1) - vec2(t * 0.11, t * 0.13));
	water = mix(water, vec3(0.400, 0.545, 0.570), uCalm * 0.52);
	water += (1.0 - uCalm) * vec3(0.120, 0.150, 0.165) * smoothstep(0.42, 0.75, swell) * (1.0 - smoothstep(0.03, 0.12, px));
	/* one slow line of surf */
	float surf = smoothstep(0.10, 0.0, abs(off - 0.28 - 0.16 * sin(t * 0.7 + sNoise(s * 0.8) * 6.0))) * smoothstep(0.35, 0.7, sNoise(s * 2.1 + t * 0.08));
	water = mix(water, vec3(0.880, 0.930, 0.930), surf * 0.55 * (1.0 - smoothstep(0.05, 0.14, px)));
	water = mix(water, water * vec3(0.320, 0.400, 0.560), night);

	vec3 sheet = mix(aPaper(s, night), mix(vec3(0.755, 0.795, 0.780), vec3(0.092, 0.112, 0.128), night), 0.68);
	/* shore tints printed in steps, as an atlas marks its shallows */
	float step1 = 1.0 - smoothstep(1.0, 1.0 + px * 1.4, off), step2 = 1.0 - smoothstep(2.6, 2.6 + px * 1.4, off);
	sheet = mix(sheet, mix(vec3(0.600, 0.715, 0.745), vec3(0.150, 0.205, 0.240), night), step1 * 0.55 + step2 * 0.30);
	vec2 grid = abs(fract(s / 58.0) - 0.5) * 58.0;
	float line = 1.0 - smoothstep(px * 0.35, px * 1.15, 29.0 - max(grid.x, grid.y));
	sheet = mix(sheet, mix(vec3(0.480, 0.560, 0.580), vec3(0.330, 0.390, 0.410), night), line * 0.38);
	return mix(water, sheet, far);
}
vec3 atlasRiver(float far, float night) {
	vec3 near = mix(vec3(0.130, 0.300, 0.385), vec3(0.050, 0.110, 0.180), night);
	return mix(near, mix(vec3(0.480, 0.610, 0.660), vec3(0.200, 0.275, 0.310), night), far);
}
/** A frontier or a shore, one engraved line. */
vec3 atlasLine(float far, float night) { return mix(mix(vec3(0.200, 0.180, 0.130), vec3(0.330, 0.255, 0.150), far), vec3(0.690, 0.560, 0.330), night); }
/** Dark conifers in daylight. */
vec3 atlasTree(vec3 paint, float foot, float night) {
	float v = dot(paint, vec3(0.3, 0.55, 0.15));
	vec3 c = mix(vec3(0.060, 0.125, 0.070), vec3(0.330, 0.420, 0.170), smoothstep(0.10, 0.62, v)) * (0.62 + 0.45 * foot);
	return mix(c, c * vec3(0.300, 0.390, 0.560) + vec3(0.008, 0.014, 0.028), night);
}
`;
