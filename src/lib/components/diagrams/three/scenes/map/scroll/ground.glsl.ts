/**
 * Night is the other Korean way to paint on dark ground: gold on indigo paper, as the Goryeo sutras were
 * (감지금니). The ink's strokes turn to gold.
 */
export const SCROLL_NIGHT = /* glsl */ `
vec3 scrollGold(vec3 under, float ink, vec2 s, float px) {
	float rag = (sNoise(s * 9.0) - 0.5) * 0.12;
	float v = (ink + rag * smoothstep(0.0, 0.12, ink)) * (1.0 + 0.7 * smoothstep(0.10, 0.34, px));
	vec3 gold = mix(vec3(0.420, 0.360, 0.250), vec3(0.900, 0.760, 0.460), smoothstep(0.2, 0.8, v));
	return mix(under, gold, clamp(smoothstep(0.10, 0.75, v) * 0.72, 0.0, 1.0));
}
`;

/**
 * The painted ground, one function for the site's materials and the off-site preview: paper, then the
 * fields, the woods' green, the nations' thin wash, then the ink of the mountains with mist at the foot.
 */
export const SCROLL_GROUND = /* glsl */ `
/**
 * s: sheet point. px: sheet units a pixel. ink: the mountains' brushwork 0..1. field, wood, mass: 0..1.
 * wash: the nation's colour, with how strongly it lies in a. night: 0 day, 1 dark theme.
 */
vec3 scrollGround(vec2 s, float px, float ink, float field, float wood, float mass, vec4 wash, vec3 paper, float night) {
	vec3 c = scrollPaper(s, px, paper);
	/* the plain's own pale green, in slow pools */
	float pool = smoothstep(0.35, 0.75, sFbm(s * 0.16 + 3.0));
	c = mix(c, c * vec3(0.925, 0.965, 0.900), pool * 0.7);
	/* woods: a green wash under the trees, and from afar, where no tree is drawn, in their place */
	float afar = smoothstep(0.08, 0.30, px);
	float leaf = sFbm(s * 1.3 + 11.0);
	c = mix(c, c * mix(vec3(0.800, 0.890, 0.785), vec3(0.690, 0.800, 0.660), afar), wood * smoothstep(0.2, 0.8, leaf + wood * 0.3) * 0.85);
	vec4 f = field > 0.29 ? scrollFields(s, px, field) : vec4(0.0);
	f.rgb = mix(f.rgb, f.rgb * vec3(0.30, 0.33, 0.42), night);
	c = mix(c, f.rgb, f.a * 0.86);
	/* the nation's colour is a wash: it stains the paper and lets the land show */
	/* its value is lifted to the paper's first, so it tints and does not grey */
	vec3 tint = wash.rgb / max(max(wash.r, wash.g), max(wash.b, 0.05));
	/* close in, the paper and the fields speak; from afar, whose land it is does */
	wash.a *= mix(0.40, 1.35, smoothstep(0.03, 0.26, px));
	/* and the paper under a cool wash is bleached a little, or blue on cream turns to mud */
	vec3 bleached = c * mix(vec3(1.0), vec3(1.0, 1.02, 1.09), clamp(tint.b - tint.r, 0.0, 0.5) * 2.0);
	vec3 stained = mix(bleached * mix(vec3(1.0), tint, 0.92), c * 0.8 + wash.rgb * 0.22, night);
	c = mix(c, stained, wash.a * (1.0 - 0.45 * f.a));
	/* mist: paper left bare round a mountain's foot */
	float mist = smoothstep(0.02, 0.30, mass) * (1.0 - smoothstep(0.35, 0.85, mass));
	c = mix(c, mix(paper * 1.02, c, 0.45), mist * 0.8);
	/* the mountain's own body, a pale blue-green under the ink */
	c = mix(c, c * vec3(0.845, 0.905, 0.875), smoothstep(0.35, 0.9, mass) * 0.8);
	return night > 0.5 ? scrollGold(c, ink, s, px) : scrollInk(c, ink, s, px);
}
`;

/**
 * How fully the painted region is laid at a sheet point, `d` units in from its box: it lets go in torn
 * patches over a wide margin, so the painting ends as a brush running dry and not as a box.
 */
export const SCROLL_LAY = /* glsl */ `
float scrollLay(vec2 s, float d) {
	return smoothstep(1.0, 9.0, d - sFbm(s * 0.16 + 2.0) * 16.0 + 4.0) * smoothstep(0.5, 4.0, d);
}
`;

/** A stand of trees is a painted card that always faces the reader, its foot on the ground. */
export const SCROLL_TREE_UV = /* glsl */ `
vec2 scrollTreeUv(vec2 corner, float kind) {
	float col = mod(kind, 4.0);
	float row = floor(kind / 4.0 + 0.01);
	/* half a pixel in from the cell's edge, so no neighbour bleeds in */
	vec2 c = mix(vec2(0.006), vec2(0.994), corner);
	return vec2((col + c.x) / 4.0, 1.0 - (row + 1.0 - c.y) / 4.0);
}
`;
