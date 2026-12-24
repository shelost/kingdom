/**
 * The dream of the map (Heewon, 2026-12-24: "tone down the painted nature and make it appear more mystical"):
 * the same sculpted land with the brush put away. Smooth stone and jade under a low light, the mountains'
 * feet lost in a slow sea of cloud, water like silk; by night the moon on the crests. GLSL only, shared
 * with scripts/map-scroll/preview.py, after SCROLL_NOISE.
 */
export const MIST = /* glsl */ `
/** 1: the land as a backdrop for what stands on it (the default); 0: every peak and grove. */
#ifndef HAS_CALM
#define HAS_CALM
uniform float uCalm;
#endif
/** Two slow octaves, for cloud: smooth at every size. */
float mCloud(vec2 p) {
	return sNoise(p) * 0.62 + sNoise(p * 2.07 + 5.3) * 0.26 + sNoise(p * 4.3 + 1.9) * 0.12;
}
/** How thick the cloud lies at a point: banks that drift, gathered round the mountains. near: 0..1, how much range is about. */
float mBank(vec2 s, float t, float near) {
	s *= 1.0 - 0.42 * uCalm;
	vec2 w = vec2(mCloud(s * 0.055 + vec2(t * 0.010, 0.0)), mCloud(s * 0.055 + vec2(3.1, t * 0.008)));
	float b = mCloud(s * vec2(0.095, 0.150) + w * 2.2 + vec2(-t * 0.014, t * 0.003));
	return smoothstep(0.36, mix(0.76, 0.84, uCalm), b * 0.80 + near * 0.34);
}
/**
 * s: sheet point; px: sheet units a pixel; h: its height, sheet units; n: its normal (x east, y up, z south);
 * ink: the brushwork, used only as the grain of the rock; near: the ranges about; wash: the nation's colour.
 */
vec3 mistLand(vec2 s, float px, float t, float h, vec3 n, float ink, float field, float wood, float mass, float near, vec4 wash, float night) {
	/* the light lies low in the north-west, the sky fills the rest */
	float sun = dot(n, normalize(vec3(-0.62, 0.52, -0.58)));
	float lit = smoothstep(-0.25, 0.95, sun);
	float up = clamp(n.y, 0.0, 1.0);
	float tall = smoothstep(0.4, 6.5, h);
	float slow = mCloud(s * 0.11 + 9.0);

	vec3 plain = mix(vec3(0.835, 0.850, 0.765), vec3(0.905, 0.890, 0.810), slow);
	vec3 grove = vec3(0.640, 0.725, 0.600);
	vec3 paddy = mix(vec3(0.800, 0.835, 0.690), vec3(0.735, 0.815, 0.780), smoothstep(0.35, 0.65, sNoise(s * vec2(0.9, 2.1) + 4.0)));
	vec3 rock = mix(vec3(0.590, 0.670, 0.585), vec3(0.365, 0.455, 0.470), tall);
	vec3 warm = vec3(1.120, 1.055, 0.955), cool = vec3(0.740, 0.770, 0.835);
	if (night > 0.5) {
		plain = mix(vec3(0.092, 0.100, 0.148), vec3(0.120, 0.126, 0.176), slow);
		grove = vec3(0.070, 0.096, 0.112);
		paddy = mix(vec3(0.130, 0.170, 0.215), vec3(0.150, 0.200, 0.265), smoothstep(0.35, 0.65, sNoise(s * vec2(0.9, 2.1) + 4.0)));
		rock = mix(vec3(0.115, 0.128, 0.178), vec3(0.190, 0.200, 0.270), tall);
		warm = vec3(1.980, 1.900, 1.950);
		cool = vec3(0.520, 0.560, 0.700);
	}
	vec3 c = plain;
	c = mix(c, grove, wood * mix(0.62, 0.24, uCalm) * smoothstep(0.15, 0.75, slow + wood * 0.35));
	c = mix(c, paddy, smoothstep(0.25, 0.75, field) * mix(0.75, 0.18, uCalm));
	/* the nation is a tint in the air over its land, not a wash on it */
	vec3 tint = wash.rgb / max(max(wash.r, wash.g), max(wash.b, 0.05));
	vec3 aura = mix(c * mix(vec3(1.0), tint, 0.62), c * 0.92 + wash.rgb * 0.24, night);
	c = mix(c, aura, wash.a * mix(0.55, 1.0, smoothstep(0.03, 0.26, px)));
	c = mix(c, mix(rock, plain, uCalm * mix(0.50, 0.30, night)), smoothstep(0.12, 0.70, mass) * 0.92);
	c *= mix(mix(cool, warm, lit), mix(vec3(0.99), warm, night * 0.55), uCalm * 0.36);
	/* the rock's own grain, a breath of it */
	c *= 1.0 - (1.0 - uCalm) * ink * mix(0.34, 0.22, night) * smoothstep(0.1, 0.6, mass);
	/* the crest catches the light */
	float rim = smoothstep(0.50, 0.95, sun) * tall * (1.0 - up * 0.35);
	c = mix(c, mix(vec3(0.985, 0.960, 0.900), vec3(0.860, 0.915, 1.000), night), rim * mix(0.50, 0.75, night) * (1.0 - 0.55 * uCalm));

	/* cloud: it lies to a height that rises and falls, so the peaks stand out of it like islands */
	float bank = mBank(s, t, near);
	float top = 0.25 + bank * 2.9;
	float fog = bank * exp(-max(h - 0.35, 0.0) / (0.30 + top * 0.62));
	fog *= mix(0.46, 0.96, near) * mix(1.0, mix(0.92, 0.84, night), uCalm);
	/* lit from the same side as the land: the bank's own swell, not a flat sheet */
	float swell = mBank(s + vec2(-0.9, -0.7), t, near) - bank;
	float puff = clamp(0.62 - swell * mix(3.2, 1.3, uCalm) + (bank - 0.5) * 0.35, 0.0, 1.0);
	vec3 cloud = mix(vec3(0.865, 0.868, 0.858), vec3(0.992, 0.972, 0.930), puff);
	cloud = mix(cloud, mix(vec3(0.225, 0.240, 0.345), vec3(0.655, 0.665, 0.770), puff), night);
	return mix(c, cloud, clamp(fog, 0.0, 1.0));
}

/** Water as silk: shoal light at the shore, long slow folds, and no line drawn on it. off: sheet units from land. */
vec3 mistSea(vec2 s, float px, float t, float off, float night) {
	vec3 shoal = mix(vec3(0.770, 0.880, 0.870), vec3(0.150, 0.235, 0.340), night);
	vec3 mid = mix(vec3(0.590, 0.745, 0.780), vec3(0.070, 0.115, 0.190), night);
	vec3 deep = mix(vec3(0.455, 0.620, 0.690), vec3(0.040, 0.068, 0.125), night);
	vec3 c = mix(shoal, mid, smoothstep(0.0, 2.6, off));
	c = mix(c, deep, smoothstep(2.0, 16.0, off + (mCloud(s * 0.05) - 0.5) * 9.0));
	vec2 w = vec2(mCloud(s * 0.06 + t * 0.012), mCloud(s * 0.06 + 7.0 - t * 0.010));
	float fold = sNoise(vec2(s.x * 0.035, s.y * 0.110) + w * 2.4 + vec2(t * 0.012, 0.0));
	float sheen = smoothstep(0.42, 0.90, fold);
	c = mix(c, mix(vec3(0.860, 0.925, 0.930), vec3(0.330, 0.430, 0.600), night), sheen * mix(0.30, 0.20, night) * (1.0 - 0.6 * uCalm));
	return c;
}
/** A river is a thread of light. */
vec3 mistRiver(vec2 s, float t, float night) {
	float glim = mCloud(vec2(s.x * 0.5 + t * 0.05, s.y * 0.5));
	return mix(mix(vec3(0.640, 0.785, 0.805), vec3(0.800, 0.900, 0.900), glim), mix(vec3(0.215, 0.310, 0.450), vec3(0.420, 0.540, 0.720), glim), night);
}
/** The trees put their colours by: one soft jade, lighter at the crown, half in the haze. foot: 0 at the root, 1 at the crown. */
vec3 mistTree(vec3 paint, float foot, float night) {
	float v = dot(paint, vec3(0.3, 0.55, 0.15));
	vec3 day = mix(vec3(0.360, 0.510, 0.485), vec3(0.690, 0.800, 0.735), smoothstep(0.12, 0.62, v));
	vec3 dim = mix(vec3(0.075, 0.120, 0.165), vec3(0.250, 0.345, 0.430), smoothstep(0.12, 0.62, v));
	vec3 c = mix(day, dim, night);
	return mix(mix(vec3(0.850, 0.890, 0.880), vec3(0.150, 0.190, 0.280), night), c, 0.45 + 0.55 * smoothstep(0.0, 0.7, foot));
}
`;
