import * as THREE from 'three';
import { fbm, noise, ridged, rng, smoothstep, type Bounds } from './geo';
import { at, Builder, Forest, palette, type Mat, type Palette } from './kit';
import { patchRise, patchSnow } from './nature';
import { farGround, nearGround, type DistanceDetail, type Ground } from './terrain';
import { assemble, mountainField } from './common';
import { cloudSea } from './fortress';
import type { BuildOptions, Label, SiteBuild, View } from './types';

/*
 * Mt. Pektu (백두산). A volcanic massif, not a lone cone: Heaven Lake deep in an oval caldera, walled
 * by cliffs that step down in ledges and buttresses to an apron of scree and a shore of ice; a
 * jagged rim of peaks (the north rim highest) with teeth between them; long ribbed flanks falling
 * to a belt of snowed-in pines and a sea of cloud, with lesser mountains standing out of it.
 * One sandalwood stands in a gap of the south rim: the 신단수, the altar tree, roped and hung with
 * paper, where the sky chariot comes down. The `fall` camera and the chariot share one line: the car
 * sits partway from `FALL_POS` toward the tree, so a film dolly along that view rushes the lens past
 * the chariot and down onto the rim. The chariot is heaven's car for this descent (red lacquer
 * under a red parasol, as the prologue film has it) and not the five-dragon car on Haemosu's isle.
 *
 * The ground is laid in three: a fine tile over the caldera, where the walls need it, the usual
 * tile over the flanks, and the far ground out to the horizon. Its paint is finished in the
 * shader, which tells snow from rock finer than any lattice could.
 */

/** The crest at its lowest. Every height here is measured from the plateau (`LIFT` under it). */
const RIM = 520;
/** Lake surface, far enough under the rim for the wall to be a wall. */
const LAKE = RIM - 128;
/** Where the scree meets the water. */
const SHORE = LAKE - 2;
/** The bottom of the bowl. */
const FLOOR = LAKE - 76;
/** The plateau the whole massif stands on. */
const LIFT = 90;
/** The crest's distance from the middle, north to south. East to west the caldera is narrower. */
const CRATER = 760;
const SQUASH = 0.8;
/** From the crest in to the shore, in plan. */
const WALL = 230;
/** From the crest out to the foot of the mountain. */
const FLANK = 1800;
const CLOUD = 250;
const TAU = Math.PI * 2;

/** Where round the rim the film's morning is set: the low gap between the white head and its western shoulder. */
const SADDLE = 3.578;
/** And where the sandalwood stands, in the gap of the south rim. Angles run from south (0) through east. */
const TREE_A = 0.11;

const NEAR: Bounds = { minX: -1950, maxX: 1950, minZ: -1950, maxZ: 1950 };
/** The caldera and the top of its flanks, laid fine. */
const INNER: Bounds = { minX: -800, maxX: 800, minZ: -950, maxZ: 950 };
const CELL = 10;
const FINE = 4;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** max(u, 0), rounded over `k`. */
const soft = (u: number, k: number) => 0.5 * (u + Math.sqrt(u * u + k * k));

/** Rim peaks: where round the caldera, how far above the rim, how wide. π is the white head. */
const PEAKS = [
	{ a: Math.PI, h: 160, w: 0.3 },
	{ a: Math.PI + 0.84, h: 110, w: 0.24 },
	{ a: Math.PI - 0.8, h: 124, w: 0.26 },
	{ a: 1.72, h: 84, w: 0.22 },
	{ a: 1.12, h: 96, w: 0.24 },
	{ a: 0.5, h: 62, w: 0.2 },
	{ a: -0.46, h: 70, w: 0.21 },
	{ a: -1.18, h: 102, w: 0.24 },
	{ a: -1.9, h: 78, w: 0.22 }
];

/** Lesser mountains on the plateau, islands in the cloud. Pektu is the highest, not the only one. */
const SATELLITES = [
	{ x: 1250, z: 2500, r: 700, h: 420 },
	{ x: -1350, z: 2250, r: 640, h: 400 },
	{ x: 420, z: -2500, r: 760, h: 440 },
	{ x: 2550, z: 620, r: 820, h: 390 },
	{ x: -2700, z: -500, r: 900, h: 400 },
	{ x: 900, z: -3500, r: 1000, h: 400 },
	{ x: -1700, z: 3300, r: 860, h: 340 },
	{ x: 3600, z: -1500, r: 760, h: 300 },
	{ x: -3800, z: 1900, r: 800, h: 280 },
	{ x: 500, z: 4300, r: 1100, h: 310 },
	{ x: -600, z: -4600, r: 1200, h: 330 }
];

const ranges = mountainField([
	{ x: -5600, z: -3400, rx: 1900, rz: 1500, h: 280, seed: 2.2 },
	{ x: 5800, z: -2200, rx: 1800, rz: 1600, h: 250, seed: 3.4 },
	{ x: -4800, z: 4600, rx: 1900, rz: 1400, h: 200, seed: 4.6 },
	{ x: 5200, z: 5000, rx: 2000, rz: 1600, h: 220, seed: 5.8 },
	{ x: 300, z: -6400, rx: 2600, rz: 1300, h: 240, seed: 6.1 },
	{ x: -1200, z: 6200, rx: 1700, rz: 1100, h: 180, seed: 7.4 }
]);

/* ------------------------------------------------------------------ the shape of the mountain */

/** Oval distance: the caldera is longer north–south than east–west. */
function oval(x: number, z: number): number {
	return Math.hypot(x / SQUASH, z);
}

/** How far out the crest runs at angle `a`, in the oval's own measure: not a drawn ellipse. */
function crestR(a: number): number {
	return CRATER * (1 + 0.05 * Math.sin(3 * a + 0.7) + 0.032 * Math.sin(5 * a - 1.1) + 0.018 * Math.sin(9 * a + 2.3));
}

/** The point on the crest at angle `a`, pushed `out` metres down the flank (or in, if negative). */
function crestPoint(a: number, out = 0): [number, number] {
	const r = (crestR(a) + out) / Math.hypot(Math.sin(a) / SQUASH, Math.cos(a));
	return [Math.sin(a) * r, Math.cos(a) * r];
}

const [SX, SZ] = crestPoint(SADDLE);
/** The way the saddle looks into the lake. */
const S_IN: [number, number] = [-SX / Math.hypot(SX, SZ), -SZ / Math.hypot(SX, SZ)];
/** The tree stands a few steps back from the lip. */
const [TREE_X, TREE_Z] = crestPoint(TREE_A, 7);

/** 1 round the saddle and the tree, where the ground is left smooth for what stands there; 0 elsewhere. */
function quiet(x: number, z: number): number {
	const ds = Math.hypot(x - SX, z - SZ);
	const dt = Math.hypot(x - TREE_X, z - TREE_Z);
	return Math.max(1 - smoothstep(18, 62, ds), 1 - smoothstep(13, 46, dt));
}

/** The crest's height round the rim: the named peaks, and the teeth between them. */
function crestAt(a: number): number {
	let h = 0;
	for (const p of PEAKS) {
		const t = Math.abs(wrap(a - p.a)) / p.w;
		if (t < 2.6) h += p.h * (0.58 * Math.exp(-t * t * 1.3) + 0.42 * Math.pow(Math.max(0, 1 - t), 1.5));
	}
	const ux = Math.sin(a);
	const uz = Math.cos(a);
	// no peak is a cone: each has its shoulders, its fore-summits and the notches between them
	h = RIM + h * (0.78 + 0.5 * ridged(ux * 9.3 - 2.2, uz * 9.3 + 6.1, 3));
	const gap = Math.exp(-((wrap(a - SADDLE) / 0.17) ** 2));
	const still = Math.max(gap, Math.exp(-((wrap(a - TREE_A) / 0.14) ** 2)));
	// towers a hundred metres apart, teeth between them, and the notches of single blocks
	const teeth = 30 * (ridged(ux * 5.6 + 11.3, uz * 5.6 - 4.1, 3) - 0.45) + 14 * (ridged(ux * 17 + 3.3, uz * 17 + 8.1, 2) - 0.5) + 5 * noise(ux * 47 + 1.7, uz * 47 - 6.2);
	// and they stand taller on the peaks than in the gaps
	return h + (1 - still) * teeth * (1 + (h - RIM) / 110) - 5 * gap;
}

/** Buttresses on the inner wall, 0 in the gullies and 1 on their crests: `t` metres in from the crest. */
function ribAt(ux: number, uz: number, t: number): number {
	return ridged(ux * 15.5 + t / 620, uz * 15.5 - t / 760, 3);
}

/** The ridges old flows left down the flanks, 0 in the gullies and 1 on the ridges: `s` metres out from the crest. */
function flowAt(ux: number, uz: number, s: number): number {
	// they wander as they go down, as lava does
	const turn = 0.05 * noise(ux * 2.6 + s / 520, uz * 2.6 - s / 470);
	return ridged((ux + turn * uz) * 8.3 + s / 2600 + 1.9, (uz - turn * ux) * 8.3 - s / 2200 - 4.4, 4);
}

function satellites(x: number, z: number): number {
	let y = 0;
	for (const c of SATELLITES) {
		const d = Math.hypot((x - c.x) / c.r, (z - c.z) / c.r);
		if (d >= 1) continue;
		const f = 1 - d;
		// a ridged cone, not a dome
		const crag = 0.75 + 0.4 * ridged(x / 300 + c.x * 0.01, z / 300 - c.z * 0.01, 4);
		y = Math.max(y, c.h * f * f * (3 - 2 * f) * crag);
	}
	return y;
}

function massif(x: number, z: number): number {
	const d = oval(x, z);
	const a = Math.atan2(x, z);
	const ux = Math.sin(a);
	const uz = Math.cos(a);
	const rc = crestR(a);
	const top = crestAt(a);
	const s = d - rc;
	const rough = 1 - quiet(x, z);
	if (s <= 0) {
		const t = -s;
		if (t >= WALL) {
			// the bed: a shelf under the shore, where the ice holds, then down
			const k = Math.min(1, (t - WALL) / Math.max(1, rc - WALL));
			return SHORE - (SHORE - FLOOR) * Math.pow(k, 1.6);
		}
		const u = t / WALL;
		// cliff from the crest, easing into the apron of scree
		let y = SHORE + (top - SHORE) * Math.pow(1 - u, 2.4) * (1 + 0.55 * u);
		const grip = Math.sin(Math.PI * Math.min(1, t / 205)) * rough;
		const bay = ridged(ux * 6.2 + 3.7 + t / 1100, uz * 6.2 - 8.9, 2);
		y += grip * (26 * (bay - 0.45) + (36 + 0.2 * Math.max(0, top - RIM)) * (ribAt(ux, uz, t) - 0.42));
		// the wall is built of flows, and steps down them in ledges that come and go along it
		const v = (y + 22 * noise(ux * 7.3 + 1.3, uz * 7.3 - 0.7) + 8 * noise(ux * 23 - 5.1, uz * 23 + 2.9)) / 26;
		const f = v - Math.floor(v);
		const ledge = 0.3 + 0.7 * smoothstep(-0.3, 0.4, noise(ux * 11 + t / 300, uz * 11 - 4.2));
		return y + 0.6 * grip * ledge * 26 * (smoothstep(0.25, 0.75, f) - f);
	}
	const u = Math.min(1, s / FLANK);
	// the shield, the steeper cone it carries, and the peaks standing on the rim as horns
	let y = (RIM - 150) * Math.pow(1 - u, 1.05) + 150 * Math.exp(-s / 260) + (top - RIM) * Math.exp(-s / 160);
	// some sides of the mountain are ribbed with old flows and some lie smooth under the snow
	const ribbed = 0.3 + 0.7 * smoothstep(-0.25, 0.45, noise(ux * 2.1 + 4.4, uz * 2.1 - 9.2));
	const hold = smoothstep(0, 60, s) * (1 - smoothstep(0.8, 1.15, s / FLANK)) * rough;
	y += hold * ribbed * Math.min(44, 6 + s * 0.07) * 1.5 * (flowAt(ux, uz, s) - 0.45);
	// the horns are not turned on a lathe: arêtes run down from them and their faces are broken
	const horn = Math.max(0, top - RIM) * Math.exp(-s / 190) * smoothstep(0, 22, s) * rough;
	y += horn * (0.3 * (ridged(ux * 21 + s / 380, uz * 21 - s / 310, 3) - 0.45) + 0.15 * noise(x / 46 + 3.1, z / 46 - 7.7));
	y += (fbm(x / 260, z / 260, 4) * 14 + fbm(x / 520 + 9.1, z / 520 - 3.3, 3) * 30) * smoothstep(0.03, 0.4, u);
	return Math.max(y, s < 260 ? 0 : satellites(x, z));
}

/** The mountain before anything is cleared on it. */
function land(x: number, z: number): number {
	const base = LIFT * (1 - smoothstep(900, 4400, Math.hypot(x, z)));
	return base + ranges(x, z) * 0.55 + massif(x, z);
}

const BENCH_Y = land(SX, SZ);
const TREE_Y = land(...crestPoint(TREE_A)) - 2;

function heightAt(x: number, z: number): number {
	let y = land(x, z);
	// the saddle is a bench of snow: level on the crest, tipping to the lake, breaking off at a lip
	const ds = Math.hypot(x - SX, z - SZ);
	if (ds < 40) {
		const zl = (x - SX) * S_IN[0] + (z - SZ) * S_IN[1];
		const bench = BENCH_Y - 0.3 * soft(zl + 1.5, 0.6) - 1.0 * soft(zl - 3.4, 0.5);
		y += (bench - y) * (1 - smoothstep(13, 38, ds));
	}
	// and the tree has a shelf to stand on
	const dt = Math.hypot(x - TREE_X, z - TREE_Z);
	if (dt < 30) y += (TREE_Y - y) * (1 - smoothstep(8, 28, dt));
	return y;
}

/** Where the trees give out. */
function treeline(x: number, z: number): number {
	return 400 + 26 * noise(x / 170 + 5, z / 170 - 3);
}

/* ------------------------------------------------------------------ its paint */

const hex = (c: THREE.Color) => '#' + c.getHexString();
/**
 * From bare rock to deep snow: the shader draws the line between them, this says roughly where.
 * The steps are too fine to see. A coarse ramp shows as terraces, since the shader reads the depth of the snow off it.
 */
const SNOW_STEPS = 96;
const SNOW_RAMP = Array.from({ length: SNOW_STEPS }, (_, i) => hex(new THREE.Color('#2c2a2b').lerp(new THREE.Color('#f4f7fb'), i / (SNOW_STEPS - 1))));
/** The floor of the pine belt, from shadowed needles to open snow. */
const WOOD_STEPS = 32;
const WOOD_RAMP = Array.from({ length: WOOD_STEPS }, (_, i) => hex(new THREE.Color('#15211e').lerp(new THREE.Color('#dfe6ec'), i / (WOOD_STEPS - 1))));

function colorAt(x: number, z: number, y: number, slope: number): string {
	const a = Math.atan2(x, z);
	const s = oval(x, z) - crestR(a);
	const n = noise(x / 9, z / 9) * 0.6 + noise(x / 37, z / 37) * 0.4;
	const line = treeline(x, z);
	if (s > 300 && y < line - 30) {
		// among the trees: snow on every bough and in every clearing
		const open = 0.3 + 0.26 * n + 0.4 * noise(x / 110 - 2, z / 110 + 6) - slope * 0.5;
		return WOOD_RAMP[Math.max(0, Math.min(WOOD_STEPS - 1, Math.round(open * (WOOD_STEPS - 1))))];
	}
	// above them, how well the snow holds: it slides off the steep and the wind strips the ribs
	let hold = 1.4 - slope * 2.6 + n * 0.16;
	if (s > -WALL && s < 0) hold += (0.5 - ribAt(Math.sin(a), Math.cos(a), -s)) * 0.7;
	else if (s >= 0 && s < FLANK) {
		const flow = flowAt(Math.sin(a), Math.cos(a), s);
		hold += (0.5 - flow) * 0.4 * smoothstep(0, 60, s);
		// the crests of the old flows stand bare, high up where the wind has them
		hold -= 0.7 * smoothstep(0.74, 0.95, flow) * smoothstep(20, 90, s) * (1 - smoothstep(260, 760, s)) * (1 - quiet(x, z));
	}
	return SNOW_RAMP[Math.max(0, Math.min(SNOW_STEPS - 1, Math.round(hold * (SNOW_STEPS - 1))))];
}

function coverAt(x: number, z: number, y: number, slope: number): number {
	const s = oval(x, z) - crestR(Math.atan2(x, z));
	if (s < 300 || slope > 0.5) return 0;
	const line = treeline(x, z);
	return 0.62 * smoothstep(line + 4, line - 36, y) * (1 - smoothstep(0.3, 0.5, slope));
}

const GLSL_NOISE = /* glsl */ `
float pkHash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}
float pkNoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(pkHash(i), pkHash(i + vec2(1.0, 0.0)), f.x), mix(pkHash(i + vec2(0.0, 1.0)), pkHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// a height h (in metres) pressed into the surface: Mikkelsen's bump, kept to scale
vec3 pkBump(vec3 pos, vec3 n, float h) {
	vec3 sx = dFdx(pos);
	vec3 sy = dFdy(pos);
	vec3 r1 = cross(sy, n);
	vec3 r2 = cross(n, sx);
	float det = dot(sx, r1);
	vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
	// never past a slope of about sixty degrees, however sharp the step
	grad *= min(1.0, 1.7 * abs(det) / (length(grad) + 1e-6));
	return normalize(abs(det) * n - grad);
}
// broken ground: the distance to the nearest cell point, how far from the edge between cells, and the cell's own number
vec3 pkCells(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	float d1 = 8.0;
	float d2 = 8.0;
	float id = 0.0;
	for (int y = -1; y <= 1; y++) {
		for (int x = -1; x <= 1; x++) {
			vec2 g = vec2(float(x), float(y));
			vec2 r = g + vec2(pkHash(i + g), pkHash(i + g + 17.3)) - f;
			float d = dot(r, r);
			if (d < d1) {
				d2 = d1;
				d1 = d;
				id = pkHash(i + g + 5.1);
			} else if (d < d2) {
				d2 = d;
			}
		}
	}
	return vec3(sqrt(d1), sqrt(d2) - sqrt(d1), id);
}
`;

/**
 * Snow and rock, told apart at the fragment. The ground's lattice only knows roughly where the snow
 * holds (its vertex colour, light or dark). Here that is cut with noise into drifts on the level and
 * streaks down the steep, the rock under it is given its beds (black basalt, brown trachyte, pale
 * pumice, in courses that follow the height) and its flutes, and both are pressed into the surface
 * as relief, with the snow lying proud of the rock. Forest floor (the `cover` attribute) is left as
 * the ground painted it.
 */
function patchAlpine(mat: THREE.MeshStandardMaterial): void {
	const prev = mat.onBeforeCompile;
	const prevKey = mat.customProgramCacheKey();
	mat.onBeforeCompile = (sh, r) => {
		prev.call(mat, sh, r);
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', `#include <common>\nvarying vec3 vPkN;`)
			.replace('#include <begin_vertex>', `#include <begin_vertex>\nvPkN = normalize(mat3(modelMatrix) * objectNormal);`);
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', `#include <common>\nvarying vec3 vPkN;\n${GLSL_NOISE}`)
			.replace(
				'#include <roughnessmap_fragment>',
				/* glsl */ `
				float pkBare = 1.0 - smoothstep(0.02, 0.2, vCover);
				float pkFar = length(vViewPosition);
				float pkNear = 1.0 - smoothstep(24.0, 150.0, pkFar);
				float pkFine = 1.0 - smoothstep(90.0, 360.0, pkFar);
				float pkMid = 1.0 - smoothstep(520.0, 2100.0, pkFar);
				vec2 pkP = vGW.xz;
				vec3 pkN = normalize(vPkN);
				// which way the face looks, to run streaks down it whichever way that is
				float pkSide = abs(pkN.x) / max(0.001, abs(pkN.x) + abs(pkN.z));
				float pkSteep = smoothstep(0.14, 0.46, 1.0 - clamp(pkN.y, 0.0, 1.0));
				float pkHold = (dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)) - 0.03) / 0.86;
				// drifts, on the level
				float pkDrift = pkNoise(pkP * 0.021 + 7.0) * 0.42 + mix(0.5, pkNoise(pkP * 0.083), pkMid) * 0.34 + mix(0.5, pkNoise(pkP * 0.33 + 3.1), pkFine) * 0.24;
				// gullies down the fall line, on the steep
				float pkRunA = mix(pkNoise(vec2(pkP.x * 0.105, vGW.y * 0.011)), pkNoise(vec2(pkP.y * 0.105 + 9.0, vGW.y * 0.011)), pkSide);
				float pkRunB = mix(pkNoise(vec2(pkP.x * 0.41 + 2.0, vGW.y * 0.04)), pkNoise(vec2(pkP.y * 0.41 + 5.0, vGW.y * 0.04)), pkSide);
				float pkRunC = mix(pkNoise(vec2(pkP.x * 1.37 + 6.0, vGW.y * 0.1)), pkNoise(vec2(pkP.y * 1.37 + 1.0, vGW.y * 0.1)), pkSide);
				float pkRun = pkRunA * 0.46 + mix(0.5, pkRunB, pkMid) * 0.34 + mix(0.5, pkRunC, pkFine) * 0.2;
				// the rock's own build: flows, the courses within them, flutes down the face, grit and loose stone
				float pkWarp = pkNoise(pkP * 0.011 + 31.0) * 9.0;
				float pkCourse = pkNoise(vec2(vGW.y * 0.2 + pkWarp, 1.7));
				float pkFlow = pkNoise(vec2(vGW.y * 0.047 + pkWarp * 0.4, 9.2));
				float pkFlute = mix(pkNoise(vec2(pkP.x * 0.62, vGW.y * 0.045 + 3.0)), pkNoise(vec2(pkP.y * 0.62 + 4.0, vGW.y * 0.045)), pkSide);
				float pkGrit = pkNoise(pkP * 2.3 + vGW.y * 1.7);
				float pkStone = pkNoise(pkP * 5.3 + 1.7);
				// where the snow finds a hold: in the drifts; and on the steep, down the gullies and along the tread of every course
				float pkSite = mix(pkDrift * 0.8 + mix(0.5, pkStone, pkNear) * 0.2, pkRun * 0.66 + mix(0.5, pkCourse, pkMid) * 0.34, pkSteep);
				pkSite = clamp((pkSite - 0.5) * 1.9 + 0.5, 0.0, 1.0);
				// the lattice says how willing the ground is; the place itself says where the line falls
				float pkEdge = mix(0.86, 0.16, pkSite);
				float pkSnow = smoothstep(pkEdge - 0.03, pkEdge + 0.04 + 0.1 * (1.0 - pkMid), pkHold);
				vec3 pkRock = mix(vec3(0.034, 0.032, 0.037), vec3(0.1, 0.082, 0.066), pkFlow);
				pkRock = mix(pkRock, vec3(0.19, 0.165, 0.135), smoothstep(0.6, 0.8, pkCourse) * 0.6 * mix(0.5, 1.0, pkMid));
				pkRock *= 0.8 + 0.4 * mix(0.5, pkFlute, pkMid);
				pkRock *= 0.86 + 0.28 * mix(0.5, pkGrit, pkFine);
				// off the cliffs it is scree and bared ground, paler and browner, every stone of it
				vec3 pkScree = vec3(0.11, 0.097, 0.084) * (0.62 + 0.5 * mix(0.5, pkGrit, pkFine) + 0.36 * mix(0.5, pkStone, pkNear));
				pkRock = mix(pkScree, pkRock, smoothstep(0.1, 0.75, pkSteep));
				// snow: paper white, greyed where it thins to its edge; and a veil of it on the rock beside
				vec3 pkWhite = vec3(0.925, 0.945, 0.975) * (0.93 + 0.1 * pkDrift);
				pkWhite *= mix(0.86, 1.0, smoothstep(0.0, 0.22, pkHold - pkEdge));
				pkRock = mix(pkRock, pkWhite * 0.8, 0.24 * smoothstep(pkEdge - 0.36, pkEdge, pkHold));
				diffuseColor.rgb = mix(diffuseColor.rgb, mix(pkRock, pkWhite, pkSnow), pkBare);
				// and the relief of both, in metres: the snow lies a hand deeper than the rock it covers
				float pkRockH = ((pkFlute - 0.5) * 2.0 + (pkCourse - 0.5) * 1.3) * pkMid + (pkGrit - 0.5) * 0.3 * pkFine + (pkStone - 0.5) * 0.12 * pkNear;
				float pkSnowH = (pkDrift - 0.5) * 2.4;
				float pkH = (mix(pkRockH * mix(0.3, 1.0, pkSteep), pkSnowH, pkSnow) + 0.35 * smoothstep(-0.06, 0.12, pkHold - pkEdge)) * pkBare;
				#include <roughnessmap_fragment>
				roughnessFactor = mix(roughnessFactor, mix(0.94, 0.62, pkSnow), pkBare);`
			)
			.replace(
				'#include <normal_fragment_maps>',
				/* glsl */ `
				#ifdef USE_NORMALMAP_TANGENTSPACE
					vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
					// the wind's carving shows underfoot and is lost to the eye a little way off
					mapN.xy *= normalScale * pkSnow * pkBare * pkNear;
					normal = normalize( tbn * mapN );
				#endif
				normal = pkBump(-vViewPosition, normal, pkH);`
			);
	};
	mat.customProgramCacheKey = () => `${prevKey}|alpine`;
}

/** Wind-packed snow as a tileable normal map: long drifts across the wind, sastrugi along it, and the crust between. */
function sastrugi(): THREE.CanvasTexture {
	const S = 256;
	const c = document.createElement('canvas');
	c.width = c.height = S;
	const g = c.getContext('2d') as CanvasRenderingContext2D;
	const img = g.createImageData(S, S);
	const r = rng(57);
	const waves = Array.from({ length: 10 }, (_, i) => ({ fx: 1 + Math.round(r() * 3), fz: 2 + Math.round(r() * 5) + i * 2, a: 0.5 + r(), p: r() * 6.28 }));
	const h = (u: number, v: number) => {
		let s = 0;
		for (const w of waves) s += (w.a * Math.sin(TAU * (w.fx * u + w.fz * v) + w.p + 1.6 * Math.sin(TAU * (u * 3 + w.fx * v) + w.p))) / w.fz;
		return s;
	};
	// one row of heights ahead and behind, so each is worked out once
	const field = new Float32Array(S * S);
	for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) field[j * S + i] = h(i / S, j / S);
	for (let j = 0; j < S; j++) {
		for (let i = 0; i < S; i++) {
			const dx = (field[j * S + ((i + 1) % S)] - field[j * S + ((i + S - 1) % S)]) * 1.7;
			const dz = (field[((j + 1) % S) * S + i] - field[((j + S - 1) % S) * S + i]) * 1.7;
			const n = 1 / Math.hypot(dx, dz, 1);
			const k = (j * S + i) * 4;
			img.data[k] = Math.round((-dx * n * 0.5 + 0.5) * 255);
			img.data[k + 1] = Math.round((-dz * n * 0.5 + 0.5) * 255);
			img.data[k + 2] = Math.round((n * 0.5 + 0.5) * 255);
			img.data[k + 3] = 255;
		}
	}
	g.putImageData(img, 0, 0);
	const tex = new THREE.CanvasTexture(c);
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	tex.anisotropy = 8;
	tex.repeat.set(1 / 7, 1 / 7);
	return tex;
}

/* ------------------------------------------------------------------ Heaven Lake */

/**
 * The lake: blue-black water that mirrors the sky where it is open, ice fast to the shore wherever
 * it is shallow, and plates broken off the edge of the ice. One sheet; the shader reads the depth
 * under each point of it.
 */
function heavenLake(p: Palette, ground: (x: number, z: number) => number): THREE.Mesh {
	const SEG = 220;
	const RINGS = 56;
	const level = LAKE + LIFT;
	const pos: number[] = [0, level, 0];
	const uv: number[] = [0, 0];
	const depth: number[] = [level - ground(0, 0)];
	for (let j = 1; j <= RINGS; j++) {
		// rings drawn in toward the shore, where the depth changes fastest
		const f = 1 - Math.pow(1 - j / RINGS, 1.7);
		for (let i = 0; i < SEG; i++) {
			const a = (i / SEG) * TAU;
			const out = (crestR(a) - WALL * 0.45) * f;
			const r = out / Math.hypot(Math.sin(a) / SQUASH, Math.cos(a));
			const x = Math.sin(a) * r;
			const z = Math.cos(a) * r;
			pos.push(x, level, z);
			uv.push(x, z);
			depth.push(level - ground(x, z));
		}
	}
	const idx: number[] = [];
	for (let i = 0; i < SEG; i++) idx.push(0, 1 + i, 1 + ((i + 1) % SEG));
	for (let j = 1; j < RINGS; j++) {
		for (let i = 0; i < SEG; i++) {
			const a0 = 1 + (j - 1) * SEG + i;
			const b0 = 1 + (j - 1) * SEG + ((i + 1) % SEG);
			idx.push(a0, a0 + SEG, b0, b0, a0 + SEG, b0 + SEG);
		}
	}
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	geo.setAttribute('depth', new THREE.Float32BufferAttribute(depth, 1));
	// the uv is the place itself, so the ripples have a frame to lean in
	geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	geo.setIndex(idx);
	geo.computeVertexNormals();
	geo.computeBoundingSphere();

	const mat = new THREE.MeshStandardMaterial({ color: '#051d36', roughness: 0.1, metalness: 0.2, normalMap: p.ripple, normalScale: new THREE.Vector2(0.2, 0.2) });
	mat.onBeforeCompile = (sh) => {
		sh.uniforms.uLakeT = p.waterTime;
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', `#include <common>\nattribute float depth;\nvarying float vDepth;\nvarying vec3 vLakeW;`)
			.replace('#include <begin_vertex>', `#include <begin_vertex>\nvDepth = depth;\nvLakeW = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', `#include <common>\nuniform float uLakeT;\nvarying float vDepth;\nvarying vec3 vLakeW;\n${GLSL_NOISE}`)
			.replace(
				'#include <roughnessmap_fragment>',
				/* glsl */ `
				vec2 lakeP = vLakeW.xz;
				float lakeFar = length(vViewPosition);
				float lakeN = pkNoise(lakeP * 0.017) * 0.55 + pkNoise(lakeP * 0.06 + 4.0) * 0.3 + pkNoise(lakeP * 0.23 - 2.0) * 0.15;
				float lakeD = vDepth + (lakeN - 0.5) * 7.0;
				// fast ice on the shallows
				float lakeShelf = 1.0 - smoothstep(3.0, 5.0, lakeD);
				// plates broken off its edge, fewer the farther out, with leads of water between them
				float lakeReach = 1.0 - smoothstep(5.0, 22.0, lakeD);
				vec3 lakeCell = pkCells(lakeP * 0.05 + (lakeN - 0.5) * 1.2);
				float lakePlate = step(1.0 - lakeReach * 0.92, lakeCell.z) * smoothstep(0.05, 0.11, lakeCell.y);
				// and the brash that drifts among them
				vec3 lakeBrash = pkCells(lakeP * 0.21 + 9.0);
				float lakeBits = step(1.0 - lakeReach * 0.5, lakeBrash.z) * smoothstep(0.08, 0.16, lakeBrash.y) * (1.0 - lakePlate);
				float lakeIce = max(lakeShelf, max(lakePlate, lakeBits * 0.9));
				// cracks through the fast ice
				vec3 lakeSplit = pkCells(lakeP * 0.022 + 3.0);
				float lakeCrack = (1.0 - smoothstep(0.0, 0.03, lakeSplit.y)) * lakeShelf * (1.0 - smoothstep(300.0, 1300.0, lakeFar));
				// open water: black-blue over the deep, greener where the bed comes up under it
				vec3 lakeOpen = mix(diffuseColor.rgb, vec3(0.01, 0.1, 0.16), smoothstep(30.0, 6.0, vDepth) * 0.8);
				// snow lies on the old ice by the shore; the young ice farther out is thin and grey-blue
				vec3 lakeWhite = mix(vec3(0.6, 0.75, 0.87), vec3(0.9, 0.93, 0.96), smoothstep(9.0, 2.5, lakeD));
				lakeWhite *= 0.9 + 0.13 * lakeCell.z;
				lakeWhite = mix(lakeWhite, vec3(0.3, 0.5, 0.64), lakeCrack * 0.5);
				diffuseColor.rgb = mix(lakeOpen, lakeWhite, lakeIce);
				#include <roughnessmap_fragment>
				roughnessFactor = mix(roughnessFactor, 0.9, lakeIce);`
			)
			.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.0, lakeIce);`)
			.replace(
				'#include <normal_fragment_maps>',
				/* glsl */ `
				#ifdef USE_NORMALMAP_TANGENTSPACE
					// three swells crossing, each drifting its own way, none square to another
					vec2 lakeUvA = lakeP * 0.043 + vec2(uLakeT * 0.008, uLakeT * 0.005);
					vec2 lakeUvB = mat2(0.8, -0.6, 0.6, 0.8) * lakeP * 0.117 + vec2(-uLakeT * 0.011, uLakeT * 0.014);
					vec2 lakeUvC = mat2(0.6, 0.8, -0.8, 0.6) * lakeP * 0.0137 + vec2(uLakeT * 0.002, -uLakeT * 0.003);
					vec3 mapN = normalize(
						(texture2D(normalMap, lakeUvA).xyz * 2.0 - 1.0) +
						(texture2D(normalMap, lakeUvB).xyz * 2.0 - 1.0) * 0.7 * (1.0 - smoothstep(250.0, 1100.0, lakeFar)) +
						(texture2D(normalMap, lakeUvC).xyz * 2.0 - 1.0) * 0.6
					);
					// the wind touches the water in patches and leaves the rest a mirror
					float lakeWind = smoothstep(0.3, 0.7, pkNoise(lakeP * 0.006 + uLakeT * 0.004) * 0.6 + pkNoise(lakeP * 0.021 - uLakeT * 0.006) * 0.4);
					mapN.xy *= normalScale * mix(0.22, 1.0, lakeWind) * (1.0 - 0.9 * lakeIce) * (1.0 - 0.6 * smoothstep(500.0, 2400.0, lakeFar));
					normal = normalize( tbn * mapN );
				#endif`
			)
			.replace(
				'#include <aomap_fragment>',
				/* glsl */ `#include <aomap_fragment>
				// the lake keeps its own colour under the low sun: a path of light on it, not a sheet of glare
				reflectedLight.indirectSpecular *= mix(0.6, 0.25, lakeIce);
				reflectedLight.directSpecular *= mix(0.55, 0.12, lakeIce);`
			);
	};
	mat.customProgramCacheKey = () => 'pektu-lake';
	patchRise(mat, p.rise);
	mat.userData.owned = true;
	const mesh = new THREE.Mesh(geo, mat);
	mesh.name = 'water';
	mesh.receiveShadow = true;
	return mesh;
}

/* ------------------------------------------------------------------ rock */

/** A broken block of the mountain: a lump with every corner pushed its own way, standing `tall` times its width. */
function block(seed: number, tall: number): THREE.BufferGeometry {
	const g = new THREE.IcosahedronGeometry(1, 1);
	const v = g.getAttribute('position');
	for (let i = 0; i < v.count; i++) {
		const x = v.getX(i);
		const y = v.getY(i);
		const z = v.getZ(i);
		// by where the corner is, so the faces that share it stay joined
		const k = 0.72 + 0.56 * (0.5 + 0.5 * noise(x * 2.3 + seed, z * 2.3 - seed * 0.7 + y * 1.9));
		const up = y > 0 ? tall * (0.75 + 0.5 * (0.5 + 0.5 * noise(x * 3.1 - seed, z * 3.1 + 5))) : 0.55;
		v.setXYZ(i, x * k, y * k * up, z * k);
	}
	g.deleteAttribute('normal');
	g.deleteAttribute('uv');
	return g;
}

/** Dark as the cliffs are: these multiply the stage's rock grey down to basalt. */
const ROCK_TINTS = [new THREE.Color(0.16, 0.155, 0.17), new THREE.Color(0.22, 0.19, 0.17), new THREE.Color(0.12, 0.12, 0.14), new THREE.Color(0.27, 0.25, 0.24)];

/** The rock that stands out of the snow: teeth along the crest, the heads of the buttresses, outcrops down the ridges, boulders on the shore. */
function crags(b: Builder, ground: (x: number, z: number) => number, rand: () => number): void {
	const turn = new THREE.Quaternion();
	const lean = new THREE.Euler();
	const set = (x: number, z: number, r: number, tall: number, sink: number) => {
		// nothing where the film lays its own snow, or among the tree's roots
		if (Math.hypot(x - SX, z - SZ) < 30 || Math.hypot(x - TREE_X, z - TREE_Z) < 16) return;
		const m = new THREE.Matrix4().compose(
			new THREE.Vector3(x, ground(x, z) - r * sink, z),
			turn.setFromEuler(lean.set((rand() - 0.5) * 0.5, rand() * TAU, (rand() - 0.5) * 0.5)),
			new THREE.Vector3(r, r, r * (0.7 + rand() * 0.5))
		);
		b.push('rock', block(x * 0.37 + z * 0.11, tall), m, false, ROCK_TINTS[Math.floor(rand() * ROCK_TINTS.length)]);
	};
	// along the crest, thickest by the two places the film and the chronicle stand
	for (let i = 0; i < 900; i++) {
		const a = (i / 900) * TAU + rand() * 0.006;
		const by = Math.max(Math.exp(-((wrap(a - SADDLE) / 0.22) ** 2)), Math.exp(-((wrap(a - TREE_A) / 0.2) ** 2)));
		if (rand() > 0.3 + 0.7 * by) continue;
		const [x, z] = crestPoint(a, -4 + rand() * 9);
		set(x, z, 0.8 + rand() * rand() * 3.4, 1.0 + rand() * 1.5, 0.3);
	}
	// the heads of the buttresses
	for (let i = 0; i < 900; i++) {
		const a = rand() * TAU;
		const t = 8 + rand() * 150;
		if (ribAt(Math.sin(a), Math.cos(a), t) < 0.6) continue;
		const [x, z] = crestPoint(a, -t);
		set(x, z, 1.2 + rand() * 3.2, 0.9 + rand() * 0.9, 0.38);
	}
	// outcrops down the old flows
	for (let i = 0; i < 1100; i++) {
		const a = rand() * TAU;
		const s = 8 + rand() * rand() * 520;
		if (flowAt(Math.sin(a), Math.cos(a), s) < 0.66) continue;
		const [x, z] = crestPoint(a, s);
		set(x, z, 0.9 + rand() * 2.8, 0.8 + rand() * 0.8, 0.36);
	}
	// boulders that came down to the shore
	for (let i = 0; i < 320; i++) {
		const [x, z] = crestPoint(rand() * TAU, -(WALL - 6 - rand() * 46));
		set(x, z, 0.5 + rand() * 1.6, 0.8 + rand() * 0.5, 0.25);
	}
}

/**
 * The dive. The stage's fall view uses these numbers.
 * The camera sits well south of the mountain and above it, so the upper frame is sky, the tree
 * in its gap is the thing ahead, and the lake and the white head stand behind it.
 * The chariot is close to the lens (CHARIOT_T). A dolly must stay under that fraction or the lens
 * flies through the car.
 */
const FALL_POS: [number, number, number] = [170, 1080, 2900];
const FALL_TARGET: [number, number, number] = [TREE_X, TREE_Y + 10, TREE_Z];
const CHARIOT_T = 0.2;
const CHARIOT_SCALE = 9;

/** Where things stand on the mountain, for a film that brings its own figures onto it. */
export const PEKTU = {
	rim: RIM + LIFT,
	lake: LAKE + LIFT,
	crater: CRATER,
	cloud: CLOUD,
	tree: [TREE_X, TREE_Z] as [number, number],
	/** Where the film's morning is set, as an angle round the rim: a bench of snow in the gap west of the white head. */
	saddle: SADDLE,
	/** The point on the crest at angle `a` round the caldera: 0 faces south, π is the high north rim. */
	crest(a: number): [number, number] {
		return crestPoint(a);
	}
};

function mix3(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
	return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Local +z points along the dive, nose down toward the sandalwood. */
function diveMatrix(from: [number, number, number], to: [number, number, number], scale: number): THREE.Matrix4 {
	const dx = to[0] - from[0];
	const dy = to[1] - from[1];
	const dz = to[2] - from[2];
	const horiz = Math.hypot(dx, dz) || 1;
	const yaw = Math.atan2(dx, dz);
	const pitch = Math.atan2(-dy, horiz);
	const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
	return new THREE.Matrix4().compose(new THREE.Vector3(from[0], from[1], from[2]), q, new THREE.Vector3(scale, scale, scale));
}

/** The film's own colours for the car and the man in it. */
const LACQUER = '#9e2a22';
const FUR = '#efe8da';
const SKIN = '#d6a586';

/**
 * Heaven's car on the dive line, as the film has it: red lacquer under a red parasol, gold at every
 * edge, two great wheels, a pole ending in a dragon's head, and the man standing in it with his back
 * to the chase camera. Built facing +z, then aimed down the fall.
 */
function skyChariot(b: Builder, world: THREE.Matrix4): void {
	const add = (mat: Mat, geo: THREE.BufferGeometry, local: THREE.Matrix4, tint?: string) => b.push(mat, geo, world.clone().multiply(local), false, tint ? new THREE.Color(tint) : undefined);
	// the car: four lacquered boards on a wooden floor, a gold rail round the top of them
	add('wood', new THREE.BoxGeometry(5.8, 0.3, 7.2), at(0, 0.4, 0));
	for (const x of [-2.5, 2.5]) add('plaster', new THREE.BoxGeometry(0.3, 1.8, 6.6), at(x, 1.45, 0), LACQUER);
	for (const z of [-3.15, 3.15]) add('plaster', new THREE.BoxGeometry(5.3, 1.8, 0.3), at(0, 1.45, z), LACQUER);
	for (const x of [-2.5, 2.5]) add('gold', new THREE.BoxGeometry(0.42, 0.3, 7), at(x, 2.5, 0));
	for (const z of [-3.15, 3.15]) add('gold', new THREE.BoxGeometry(5.42, 0.3, 0.42), at(0, 2.5, z));
	// a gold boss on each board of the back, the side the chase camera sees
	for (const x of [-1.5, 0, 1.5]) add('gold', new THREE.SphereGeometry(0.26, 10, 8), at(x, 1.45, -3.32));
	// the pole, and the dragon's head it ends in
	add('wood', new THREE.CylinderGeometry(0.2, 0.26, 6.4, 8).rotateX(Math.PI / 2), at(0, 0.9, 6.4));
	add('gold', new THREE.SphereGeometry(0.46, 10, 8), at(0, 1.0, 9.6));
	add('gold', new THREE.ConeGeometry(0.4, 1.3, 8).rotateX(Math.PI / 2), at(0, 1.0, 10.3));
	// two great wheels: a gold tyre on a wooden felloe, twelve spokes, a gold nave
	for (const x of [-3.3, 3.3]) {
		add('gold', new THREE.TorusGeometry(2.5, 0.2, 8, 40).rotateY(Math.PI / 2), at(x, 1.0, -0.4));
		add('wood', new THREE.TorusGeometry(2.24, 0.15, 6, 40).rotateY(Math.PI / 2), at(x, 1.0, -0.4));
		for (let i = 0; i < 6; i++) add('wood', new THREE.CylinderGeometry(0.08, 0.08, 4.4, 5).rotateX((i / 6) * Math.PI), at(x, 1.0, -0.4));
		add('gold', new THREE.CylinderGeometry(0.42, 0.5, 0.8, 12).rotateZ(Math.PI / 2), at(x, 1.0, -0.4));
	}
	// the parasol: a red canopy and its valance on a tall pole, a gold hoop and a gold finial
	add('wood', new THREE.CylinderGeometry(0.1, 0.13, 7.1, 6), at(0, 4.1, 0.9));
	add('plaster', new THREE.ConeGeometry(3.7, 1.4, 24), at(0, 8.35, 0.2), LACQUER);
	add('plaster', new THREE.CylinderGeometry(3.7, 3.62, 0.62, 24), at(0, 7.34, 0.2), LACQUER);
	add('gold', new THREE.TorusGeometry(3.7, 0.11, 6, 32).rotateX(Math.PI / 2), at(0, 7.65, 0.2));
	add('gold', new THREE.SphereGeometry(0.3, 10, 8), at(0, 9.2, 0.2));
	// the man: white robes, the pale fur across his shoulders, long black hair and both sleeves streaming back
	add('white', new THREE.CylinderGeometry(0.5, 1.1, 4.5, 14), at(0, 2.8, -0.6));
	add('white', new THREE.SphereGeometry(0.92, 14, 8).scale(1.2, 0.5, 0.95), at(0, 5.0, -0.6), FUR);
	add('white', new THREE.SphereGeometry(0.47, 14, 10), at(0, 5.72, -0.6), SKIN);
	add('dark', new THREE.SphereGeometry(0.51, 14, 10), at(0, 5.8, -0.76));
	// each a cone laid along the wind of the fall, its point streaming behind him
	const stream = (r: number, len: number, flat: number) => new THREE.ConeGeometry(r, len, 10).rotateX(-Math.PI / 2).scale(1, flat, 1);
	add('dark', stream(0.46, 2.9, 0.5), at(0, 5.72, -2.1));
	for (const x of [-0.85, 0.85]) add('white', stream(0.5, 2.3, 0.7), at(x, 4.35, -1.75));
}

/** The old tree's bark: the stage's timber brown taken down to wet umber, and the black of its fissures. */
const BARK = new THREE.Color(0.57, 0.55, 0.59);
const FISSURE = new THREE.Color(0.27, 0.25, 0.28);

/**
 * A limb as it grows: one tube bent through `pts`, tapering from `r0` at its foot to `r1` at its
 * end, swelling a little at its knots. `r0` may be the whole taper instead, as a radius for every
 * `t` (0 at the foot, 1 at the end). `flutes` ribs it lengthways, as an old bole is ribbed, and
 * `dark` lays the shadow of the bark's fissures in the hollows between the ribs.
 */
function bough(
	b: Builder,
	pts: THREE.Vector3[],
	r0: number | ((t: number) => number),
	r1: number,
	o: { sides?: number; tint?: THREE.Color; seed?: number; flutes?: number; depth?: number; dark?: THREE.Color } = {}
): THREE.CatmullRomCurve3 {
	const sides = o.sides ?? 8;
	const seed = o.seed ?? 0;
	const flutes = o.flutes ?? 0;
	const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
	// twigs are too thin for their bends to show as corners
	const steps = (pts.length - 1) * (sides > 5 ? 9 : 4);
	const frames = curve.computeFrenetFrames(steps, false);
	const len = curve.getLength();
	// the ribs wander round the bole as they climb, and no two stand out alike
	const rib = (a: number, t: number) => (flutes ? 1 + (o.depth ?? 0.07) * (1 - 0.5 * t) * Math.sin(a * flutes + t * 1.9 + seed) * (0.75 + 0.25 * Math.sin(a * 3 + seed * 1.7)) : 1);
	// a limb comes out of the wood it grows from as a bud does, closed, with a collar of bark round its foot
	const radius = (t: number) =>
		typeof r0 === 'function'
			? r0(t)
			: (r1 + (r0 - r1) * Math.pow(1 - t, 1.2)) *
				(1 + 0.06 * Math.sin(t * len * 2.1 + seed * 5.1) + 0.04 * Math.sin(t * len * 5.3 + seed * 2.3)) *
				(1 + 0.4 * Math.exp(-(t * len) / (2.2 * r0))) *
				Math.sqrt(Math.min(1, (t * len) / Math.max(0.3, 0.8 * r0)));
	const c = new THREE.Vector3();
	const ring = (i: number, a: number, lift: number, pos: number[], nrm: number[]) => {
		const t = i / steps;
		curve.getPointAt(t, c);
		const N = frames.normals[i];
		const B = frames.binormals[i];
		const ca = Math.cos(a);
		const sa = Math.sin(a);
		const nx = N.x * ca + B.x * sa;
		const ny = N.y * ca + B.y * sa;
		const nz = N.z * ca + B.z * sa;
		const r = radius(t) * rib(a, t) + lift;
		pos.push(c.x + nx * r, c.y + ny * r, c.z + nz * r);
		nrm.push(nx, ny, nz);
	};
	const mesh = (pos: number[], nrm: number[] | null, idx: number[], tint?: THREE.Color) => {
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		if (nrm) g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
		g.setIndex(idx);
		// ribs change the surface, so its normals are worked out from it
		if (!nrm) g.computeVertexNormals();
		b.push('bark', g, undefined, false, tint);
	};

	const pos: number[] = [];
	const nrm: number[] = [];
	const idx: number[] = [];
	for (let i = 0; i <= steps; i++) for (let j = 0; j <= sides; j++) ring(i, (j / sides) * TAU, 0, pos, nrm);
	for (let i = 0; i < steps; i++) {
		for (let j = 0; j < sides; j++) {
			const a = i * (sides + 1) + j;
			const d = a + sides + 1;
			idx.push(a, a + 1, d, a + 1, d + 1, d);
		}
	}
	mesh(pos, flutes ? null : nrm, idx, o.tint);
	if (!flutes || !o.dark) return curve;

	// a dark seam along the floor of each hollow: every one starts and gives out at its own height
	const gp: number[] = [];
	const gn: number[] = [];
	const gi: number[] = [];
	for (let k = 0; k < flutes; k++) {
		const any = (u: number, v: number) => 0.5 + 0.5 * noise(k * u + seed, v);
		const from = Math.ceil(steps * (0.04 + 0.1 * any(3.7, 1.3)));
		const to = Math.floor(steps * (0.52 + 0.24 * any(2.9, 7.7)));
		const half = (Math.PI / flutes) * (0.14 + 0.12 * any(5.1, 4.1));
		const base = gp.length / 3;
		for (let i = from; i <= to; i++) {
			const mid = (-Math.PI / 2 - (i / steps) * 1.9 - seed + TAU * k) / flutes;
			// drawn out to a point at both ends
			const w = half * Math.min(1, (i - from + 0.4) / 2.5, (to - i + 0.4) / 2.5);
			ring(i, mid - w, 0.03, gp, gn);
			ring(i, mid + w, 0.03, gp, gn);
		}
		for (let i = 0; i < to - from; i++) {
			const a = base + i * 2;
			gi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
		}
	}
	mesh(gp, gn, gi, o.dark);
	return curve;
}

/** A weathered stone: a faceted lump, flattened, turned and set down. */
function stone(b: Builder, x: number, y: number, z: number, r: number, squat: number, turn: number): void {
	const g = new THREE.DodecahedronGeometry(r, 0);
	g.scale(1, squat, 0.82);
	b.push('rock', g, at(x, y, z, turn));
}

/** The main limbs: the way each goes out (degrees; 90 is south, 270 out over the lake), then reach and height at its elbow and at its tip, and how thick it leaves the bole. */
const LIMBS: [number, number, number, number, number, number][] = [
	[18, 3.3, 8.4, 7.2, 10.6, 0.62],
	[84, 2.7, 9.0, 5.4, 12.1, 0.56],
	[148, 3.5, 7.9, 7.8, 9.8, 0.6],
	[204, 3.2, 8.7, 6.6, 11.6, 0.56],
	// the long low one, out over the crater
	[258, 4.2, 7.2, 9.4, 8.4, 0.68],
	[316, 3.0, 8.8, 6.4, 11.3, 0.58]
];

/** Cloth on the rope, in the five colours of the quarters; white paper hangs between them. */
const FIVE: Mat[] = ['blue', 'vermilion', 'yellow', 'white', 'dark'];

type Crown = [Parameters<Forest['add']>[0], number, number, number, number];

/**
 * The 신단수, the altar tree: one old sandalwood on the crest, far bigger than anything that should
 * grow this high. A short fluted bole, dark and fissured, forks low into heavy limbs; every limb
 * and branch turns up at its end into a pad of evergreen leaves, so the crown stands in tiers out
 * over the crater. A straw rope goes round it, hung with white paper and cloth in the five colours;
 * a stone altar and a cairn stand at its foot. Not a birch.
 * Returns the crowns to seat on its shoots, for the forest.
 */
function sandalwood(b: Builder, ground: (x: number, z: number) => number, x: number, z: number): Crown[] {
	const y = ground(x, z);
	const P = (dx: number, dy: number, dz: number) => new THREE.Vector3(x + dx, y + dy, z + dz);
	const dir = (deg: number): [number, number] => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
	const up = (v: THREE.Vector3, dx: number, dy: number, dz: number) => v.clone().add(new THREE.Vector3(dx, dy, dz));
	// the bole leans a little out over the lake
	const axis = (h: number) => P(-0.04 * h, h, -0.085 * h);
	const girth = (h: number) => (h < 1.4 ? 2.3 - 0.75 * ((h + 2.4) / 3.8) : 1.55 - 0.33 * ((h - 1.4) / 4.2));
	const FOOT = -2.4;
	const FORK = 5.9;
	// one ribbed column from under the snow, flaring into its roots and drawn in to the leader where the limbs leave it
	bough(
		b,
		[FOOT, -0.6, 1.2, 3.0, 4.6, FORK].map(axis),
		(t) => girth(FOOT + (FORK - FOOT) * t) * (1 + 0.16 * Math.pow(1 - t, 4)) * (1 - 0.5 * smoothstep(0.6, 1, t)),
		0,
		{ sides: 78, tint: BARK, flutes: 13, depth: 0.11, seed: 3, dark: FISSURE }
	);

	// buttress roots, out from the foot and down into the crest whichever way it falls
	for (let i = 0; i < 9; i++) {
		const [cx, cz] = dir(i * 40 + 12 + (i % 3) * 7);
		const reach = 3.7 + (i % 3) * 0.75;
		const hip = axis(1.9 + (i % 2) * 0.5).add(new THREE.Vector3(cx * 0.9, 0, cz * 0.9));
		const kx = x + cx * 2.1;
		const kz = z + cz * 2.1;
		const knee = new THREE.Vector3(kx, Math.max(y + 0.35, ground(kx, kz) + 0.45) + (i % 2) * 0.2, kz);
		const foot = new THREE.Vector3(x + cx * reach, ground(x + cx * reach, z + cz * reach) - 0.5, z + cz * reach);
		bough(b, [hip, knee, foot], 0.7, 0.14, { sides: 9, tint: BARK, seed: i });
	}

	const crowns: Crown[] = [];
	let tufts = 0;
	// where the shoot that carries a pad ends: in the middle of its leaves, well above where it turns up
	const into = (on: THREE.Vector3, h: number) => up(on, 0, 0.36 * h, 0);
	// A pad of leaves round the end of a shoot, `heart`. A tier of this crown is many tufts and not
	// one ball: one on the shoot itself, and smaller ones on twigs crowding its rim a little lower,
	// so every pad is a shallow dome and the snow lies on each tuft of it.
	const pad = (heart: THREE.Vector3, h: number, kind: Crown[0] = 'citrus') => {
		const big = h * 0.76;
		crowns.push([kind, heart.x, heart.y - 0.6 * big, heart.z, big]);
		// the twigs leave the shoot under the leaves
		const hub = up(heart, 0, -0.42 * big, 0);
		const n = h > 5 ? 7 : h > 4 ? 6 : 5;
		for (let i = 0; i < n; i++) {
			const k = tufts++;
			const a = (i / n) * TAU + k * 2.4;
			const r = h * (0.35 + 0.09 * Math.sin(k * 1.7));
			const small = h * (0.4 + 0.1 * Math.sin(k * 2.9 + 1));
			const end = new THREE.Vector3(heart.x + Math.cos(a) * r, heart.y - h * (0.1 + 0.07 * Math.sin(k * 4.1 + 2)), heart.z + Math.sin(a) * r);
			// out under the leaves, and up into them
			bough(b, [hub, hub.clone().lerp(end, 0.6).setY(Math.min(hub.y, end.y - 0.5 * small) - 0.03 * h), end], 0.03 * h, 0.014 * h, { sides: 5, tint: BARK, seed: k });
			crowns.push([kind, end.x, end.y - 0.6 * small, end.z, small]);
		}
	};
	// a shoot off a limb: out the way it is going, then up into its pad
	const shoot = (from: THREE.Vector3, on: THREE.Vector3, h: number, kind: Crown[0] = 'citrus') => {
		const knee = from.clone().lerp(on, 0.6).setY(from.y + (on.y - from.y) * 0.22);
		const heart = into(on, h);
		bough(b, [from, knee, on, heart], Math.max(0.08 * h, 0.2), 0.045 * h, { sides: 7, tint: BARK, seed: tufts });
		pad(heart, h, kind);
	};

	LIMBS.forEach(([deg, er, ey, tr, ty, r], i) => {
		const [cx, cz] = dir(deg);
		// each limb leaves the bole at its own height, from inside it, as thick as its share of the wood
		const start = axis(3.5 + (i % 3) * 0.4).add(new THREE.Vector3(cx * 0.35, 0, cz * 0.35));
		const elbow = P(cx * er, ey, cz * er);
		const tip = P(cx * tr, ty, cz * tr);
		const size = 5.3 + (i % 3) * 0.5;
		const turn = up(tip, cx * 0.7, 1.3, cz * 0.7);
		const head = into(turn, size);
		// the limb itself, in one piece from the bole to the pad it ends in
		const run = bough(b, [start, elbow, tip, turn, head], r * 1.3, 0.045 * size, { sides: 12, tint: BARK, seed: i * 3 + 1 });
		// a point on it, `k` of the way from the elbow to the tip
		const along = (k: number) => run.getPoint((1 + k) / 4);
		pad(head, size);
		// and two more to either side of the tip, so the tier closes
		for (const side of [-1, 1]) {
			const from = along(0.78);
			shoot(from, up(from, -cz * side * 2.1 + cx * 0.3, 1.5 + (i % 2) * 0.4, cx * side * 2.1 + cz * 0.3), 4.4 + ((i + side + 3) % 3) * 0.4);
		}
		// halfway along, a shoot straight up off the back of the limb
		const half = along(0.5);
		shoot(half, up(half, -cz * 0.5, 2.0, cx * 0.5), 4.3 + (i % 2) * 0.5);
		// two lesser branches off the elbow, fanning out and up
		for (const [swing, k] of [[-42, 0], [38, 1]] as const) {
			const [sx, sz] = dir(deg + swing);
			const out = er + 2.5 + ((i + k) % 2) * 0.7;
			const end = P(sx * out, ey + 1.5 + ((i + k) % 3) * 0.5, sz * out);
			const on = up(end, sx * 0.6, 1.1, sz * 0.6);
			const h = 4.5 + ((i + k) % 3) * 0.45;
			const heart = into(on, h);
			bough(b, [along(-0.06), end, on, heart], r * 0.44, 0.045 * h, { sides: 8, tint: BARK, seed: i * 7 + k });
			pad(heart, h);
		}
	});
	// the leader, straight up through the middle
	const mid = P(-0.5, 9.7, -0.9);
	const top = P(-0.2, 13.6, -1.3);
	const crest = into(up(top, 0.1, 1.4, -0.1), 6.4);
	const leader = bough(b, [axis(FORK - 1.2), mid, top, crest], 0.8, 0.3, { sides: 12, tint: BARK, seed: 23 });
	pad(crest, 6.4);
	// the heart of the crown, filled from the leader, with the youngest leaves lightest at the top
	for (const [deg, r, h, size] of [[40, 2.3, 10.6, 5.2], [165, 2.5, 11.0, 5.4], [285, 2.4, 10.4, 5.0]] as const) {
		const [cx, cz] = dir(deg);
		shoot(leader.getPoint((1 + 0.2) / 3), P(cx * r, h, cz * r), size);
	}
	for (const [deg, r, h, size] of [[70, 2.6, 15.4, 3.8], [200, 2.2, 16.2, 3.6], [320, 2.8, 15.6, 3.9]] as const) {
		const [cx, cz] = dir(deg);
		shoot(top, P(cx * r, h, cz * r), size, 'zelkova');
	}

	// the rope: straw, twice round, and what the mountain's people have tied to it
	const ROPE = 2.7;
	for (const [h, tilt] of [[ROPE, 0.035], [ROPE - 0.26, -0.05]] as const) {
		const rope = new THREE.TorusGeometry(girth(h) + 0.06, 0.085, 6, 32);
		rope.rotateX(Math.PI / 2 + tilt);
		const c = axis(h);
		b.push('thatch', rope, at(c.x, c.y, c.z));
	}
	for (let i = 0; i < 26; i++) {
		const [cx, cz] = dir(i * (360 / 26) + (i % 2) * 4);
		const paper = i % 2 === 0;
		const len = paper ? 1.5 + (i % 5) * 0.16 : 1.05 + (i % 3) * 0.2;
		const wide = paper ? 0.2 : 0.3;
		// pinned along its top edge and free below: the strip runs down from where it is tied
		const strip = new THREE.PlaneGeometry(len, wide, 7, 1);
		strip.translate(len / 2, 0, 0);
		strip.rotateZ(-Math.PI / 2);
		const c = axis(ROPE - 0.12);
		const out = girth(ROPE) + 0.2;
		const m = new THREE.Matrix4().makeRotationY(Math.atan2(cx, cz));
		m.setPosition(c.x + cx * out, c.y, c.z + cz * out);
		b.pushFlag(paper ? 'white' : FIVE[(i >> 1) % FIVE.length], strip, m);
	}

	// the altar, on the side people climb up from: a slab on two stones, and three bowls on it
	const ax = x - 0.6;
	const az = z + 5.6;
	const ay = ground(ax, az);
	for (const dx of [-0.72, 0.72]) b.push('stone', new THREE.BoxGeometry(0.42, 1.0, 0.95), at(ax + dx, ay + 0.15, az));
	b.push('stone', new THREE.BoxGeometry(2.3, 0.26, 1.3), at(ax, ay + 0.76, az));
	for (const dx of [-0.6, 0, 0.6]) b.push('white', new THREE.CylinderGeometry(0.15, 0.1, 0.11, 10), at(ax + dx, ay + 0.945, az + 0.1));

	// a cairn, a stone for every wish
	const kx = x + 5.6;
	const kz = z + 4.4;
	let ky = ground(kx, kz) - 0.2;
	for (let i = 0; i < 9; i++) {
		const r = 0.92 - i * 0.085;
		stone(b, kx + Math.sin(i * 2.3) * 0.08, ky + r * 0.3, kz + Math.cos(i * 1.7) * 0.08, r, 0.48, i * 1.9);
		ky += r * 0.44;
	}
	// and the loose stones of the crest about its roots
	for (let i = 0; i < 14; i++) {
		const [cx, cz] = dir(i * 26 + 9);
		const d = 4.6 + (i % 4) * 0.9;
		const r = 0.28 + (i % 3) * 0.16;
		stone(b, x + cx * d, ground(x + cx * d, z + cz * d) + r * 0.12, z + cz * d, r, 0.6, i * 2.4);
	}
	return crowns;
}

/** The man, arrived: white robes and the pale fur at the tree, his long hair down his back, facing the lake. */
function arrived(b: Builder, x: number, y: number, z: number): void {
	const add = (mat: Mat, geo: THREE.BufferGeometry, m: THREE.Matrix4, tint?: string) => b.push(mat, geo, m, false, tint ? new THREE.Color(tint) : undefined);
	add('white', new THREE.CylinderGeometry(0.14, 0.33, 1.42, 12), at(x, y + 0.71, z));
	add('white', new THREE.SphereGeometry(0.27, 12, 8).scale(1.15, 0.5, 0.9), at(x, y + 1.4, z), FUR);
	add('white', new THREE.SphereGeometry(0.115, 12, 10), at(x, y + 1.63, z), SKIN);
	add('dark', new THREE.SphereGeometry(0.125, 12, 10), at(x, y + 1.66, z + 0.035));
	add('dark', new THREE.CylinderGeometry(0.105, 0.05, 0.66, 8).scale(1, 1, 0.4), at(x, y + 1.3, z + 0.16));
}

/** Metres inside its edge over which the caldera's tile grows from the flank's surface into its own. */
const SEAM = 3 * CELL;

/** The mountain as the flank tile holds it: its height at every CELL metres, and flat across each half cell between. */
function flankHeight(x: number, z: number): number {
	const fx = (x - NEAR.minX) / CELL;
	const fz = (z - NEAR.minZ) / CELL;
	const i = Math.floor(fx);
	const j = Math.floor(fz);
	const tx = fx - i;
	const tz = fz - j;
	const x0 = NEAR.minX + i * CELL;
	const z0 = NEAR.minZ + j * CELL;
	const east = heightAt(x0 + CELL, z0);
	const south = heightAt(x0, z0 + CELL);
	// the two triangles of a ground cell, split along the same diagonal the tile is
	if (tx + tz <= 1) {
		const h = heightAt(x0, z0);
		return h + (east - h) * tx + (south - h) * tz;
	}
	const h = heightAt(x0 + CELL, z0 + CELL);
	return h + (south - h) * (1 - tx) + (east - h) * (1 - tz);
}

export function buildPaektu(_opts: BuildOptions): SiteBuild {
	const g: Ground = { height: heightAt, color: colorAt, cover: coverAt };
	const inside = (x: number, z: number) => Math.min(x - INNER.minX, INNER.maxX - x, z - INNER.minZ, INNER.maxZ - z);
	// The caldera's tile is finer than the flank's, and its edge lies on the flank's lattice. Along that edge it takes
	// the flank's own surface, growing into its finer one within SEAM metres, so the two meet with no step between them
	const bowl: Ground = {
		...g,
		height: (x, z) => {
			const d = inside(x, z);
			if (d >= SEAM) return heightAt(x, z);
			const own = smoothstep(0, SEAM, d);
			return flankHeight(x, z) * (1 - own) + heightAt(x, z) * own;
		}
	};
	// the flank sinks under the caldera's tile from that edge inward
	const under: Ground = { ...g, sink: (x, z) => 12 * smoothstep(0, CELL, inside(x, z)) };
	// The far ground is a lattice of sixty metres. On a mountain this broken it cuts across every gully, and where it
	// did it stood through the tiles laid over it as smooth pale slabs. Under them it is sunk out of reach
	const deep: Ground = { ...g, sink: (x, z) => 90 * smoothstep(60, 260, Math.min(x - NEAR.minX, NEAR.maxX - x, z - NEAR.minZ, NEAR.maxZ - z)) };
	const p = palette({ snow: 0.9 });
	// the snow lies along the upper side of every limb of the old tree, as it does on the rock
	patchSnow(p.mats.bark, 0.86);
	const root = new THREE.Group();
	root.name = 'paektu';
	const fine = nearGround(p, bowl, INNER, FINE);
	const flank = nearGround(p, under, NEAR, CELL);
	root.add(fine, flank, farGround(p, deep, NEAR, 18000, 60, 0, 40));

	// the caldera keeps its detail from across the lake, and throws its own shadows. The flank keeps it too:
	// thinned out, its snow ribs would stand through the caldera's edge wherever the two disagree
	for (const tile of [fine, flank]) {
		const lod = tile.userData.lod as DistanceDetail | undefined;
		if (lod) tile.userData.lod = (camera: THREE.Vector3, detail: number) => lod(camera, detail * 6);
	}
	fine.traverse((o) => {
		if ((o as THREE.Mesh).isMesh) o.castShadow = true;
	});
	// pines in winter at first light are nearer black than green
	p.foliage.color.set('#8c9c98');
	const snow = sastrugi();
	p.ground.normalMap = snow;
	p.ground.normalScale.set(0.5, 0.5);
	patchAlpine(p.ground);

	const inner = fine.userData.sample as (x: number, z: number) => number;
	const outer = flank.userData.sample as (x: number, z: number) => number;
	const lay = (x: number, z: number) => (x > INNER.minX && x < INNER.maxX && z > INNER.minZ && z < INNER.maxZ ? inner(x, z) : outer(x, z));
	const b = new Builder();
	b.ground = lay;
	const forest = new Forest();
	// sixty thousand pines, none of them near anything: whole, they cost more than the mountain they stand on
	forest.speck = 420;
	const labels: Label[] = [];
	const rand = rng(73);

	root.add(heavenLake(p, lay));
	const by = lay(TREE_X, TREE_Z);
	const crowns = sandalwood(b, lay, TREE_X, TREE_Z);
	crags(b, lay, rand);

	// The chariot on the dive line and the man under the tree are the mountain as the chronicle remembers it.
	// A year before the common era is the morning of the fall itself: the rim is bare, and the prologue film brings its own wreck.
	b.setEra(0);
	const chariotAt = mix3(FALL_POS, FALL_TARGET, CHARIOT_T);
	skyChariot(b, diveMatrix(chariotAt, FALL_TARGET, CHARIOT_SCALE));
	arrived(b, TREE_X + 3.6, lay(TREE_X + 3.6, TREE_Z + 5), TREE_Z + 5);
	b.setEra();

	// the pine belt, from the cloud up to where the trees give out: thick in the hollows, thinning to the line
	for (let k = 0; k < 120000; k++) {
		const a = rand() * TAU;
		const [x, z] = crestPoint(a, 330 + Math.sqrt(rand()) * 900);
		if (Math.abs(x) > NEAR.maxX - 12 || Math.abs(z) > NEAR.maxZ - 12) continue;
		const y = lay(x, z);
		const line = treeline(x, z);
		if (y < CLOUD - 34 || y > line) continue;
		const clump = 0.5 + 0.5 * fbm(x / 150 + 11.3, z / 150 - 7.1, 2);
		// stragglers above the forest, and none where the ground stands on end
		if (rand() > (0.3 + clump * 0.9) * smoothstep(line, line - 46, y)) continue;
		const slope = Math.hypot(lay(x + 4, z) - y, lay(x, z + 4) - y) / 4;
		if (slope > 1 || (slope > 0.62 && rand() < 0.7)) continue;
		forest.add('pine', x, y - 0.3, z, (7 + rand() * 8) * (1 - 0.4 * smoothstep(line - 60, line, y)));
	}
	// after the pines, so the mountain's own stands keep the turn and the green they had
	for (const c of crowns) forest.add(...c, false);

	root.add(cloudSea(p, rand, { cx: 0, cz: 40, r0: 1500, r1: 9000, y: CLOUD, height: heightAt, puffs: 220, open: (x, z) => smoothstep(CLOUD + 30, CLOUD + 140, heightAt(x, z)) }));

	const head = crestPoint(Math.PI);
	labels.push({ id: 'birch', en: 'The sandalwood', ko: '신단수', at: [TREE_X, by + 26, TREE_Z], status: 'fictional', note: 'The sandalwood in the gap of the south rim, roped and hung with paper, where the chariot comes down' });
	labels.push({ id: 'lake', en: 'Heaven Lake', ko: '천지', at: [0, LAKE + LIFT + 4, 0], status: 'placed', note: 'The crater lake, oval, walled by the rim peaks, its shore iced' });
	labels.push({ id: 'head', en: 'The white head', ko: '백두', at: [head[0], lay(head[0], head[1]) + 22, head[1]], status: 'placed', note: 'The high north rim. Lesser mountains stand around the plateau' });

	const lake = LAKE + LIFT;
	const views: View[] = [
		{ id: 'fall', en: 'The fall', ko: '하강', pos: FALL_POS, target: FALL_TARGET, fov: 34 },
		{ id: 'rim', en: 'The sandalwood', ko: '신단수', pos: [TREE_X + 14, by + 6, TREE_Z + 44], target: [TREE_X - 3, by + 9, TREE_Z - 8], fov: 40 },
		{ id: 'altar', en: 'The altar', ko: '제단', pos: [TREE_X - 9, by + 2.6, TREE_Z + 15], target: [TREE_X - 1.5, by + 3.6, TREE_Z + 1], fov: 38 },
		{ id: 'lake', en: 'Heaven Lake', ko: '천지', pos: [70, lake + 5, 410], target: [head[0] * 0.5, lake + 110, head[1]], fov: 46 },
		{ id: 'crown', en: 'The caldera', ko: '칼데라', pos: [1180, lake + 600, 1120], target: [-40, lake + 10, -90], fov: 40 },
		{ id: 'below', en: 'From the clouds', ko: '구름 위', pos: [760, CLOUD + 70, 3150], target: [0, RIM + LIFT + 40, 0], fov: 40 },
		{ id: 'board', en: 'The white head', ko: '백두산', pos: [1750, lake + 1180, 2350], target: [0, lake + 20, 0], fov: 36 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [0, 5400, 120], target: [0, 0, 40], fov: 38 }
	];

	const site = assemble({
		p,
		root,
		b,
		forest,
		labels,
		mist: {
			height: heightAt,
			box: { minX: -3600, maxX: 3600, minZ: -3600, maxZ: 3600 },
			layers: [
				{ y: CLOUD - 8, opacity: 0.42 },
				{ y: CLOUD + 22, opacity: 0.16 }
			]
		},
		views,
		center: [0, 0],
		radius: 1000,
		haze: '#d5e0ea',
		weather: { snow: true },
		// above the clouds the sun is nearly white, and the snow lights the shade from below
		air: { clear: 0.62, bounce: '#c3d2e6', highlights: '#fffefb', shadows: '#dde8fb', cloud: 1.32 }
	});
	const dispose = site.dispose;
	site.dispose = () => {
		dispose();
		snow.dispose();
	};
	return site;
}
