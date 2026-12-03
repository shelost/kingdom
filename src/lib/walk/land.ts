import * as THREE from 'three';
import { rng, type Bounds } from '../stage/build/geo';
import type { GridInfo, Sampler } from '../stage/build/terrain';
import { lidAt, waterAt } from '../stage/build/moonGround';

/**
 * The ground of Wolseong as a walker meets it. The land itself (its heights, its colours, where the
 * water lies in each year) is the stage's: `stage/build/moonGround`. This is the thin layer a body
 * and a blade of grass need on top of it: a height to stand at, a water level to wade in, and the
 * ground's own posts packed for the grass.
 */

export { INNER, CREST, COURT_Y, MOAT_WATER, RIVER_WATER, GATES, ROAM, crest, interior, gyerim, spine, tombs, plan as SURVEY } from '../stage/build/moonGround';
export type { Flat, Lane } from '../stage/build/moonGround';

/** A sheet of ground posts as a texture: height in red, how much grass grows in green. */
export type Field = {
	tex: THREE.DataTexture;
	min: THREE.Vector2;
	size: THREE.Vector2;
	/** Plan position (0..1 across the sheet) to the texel centres. */
	scale: THREE.Vector2;
	bias: THREE.Vector2;
};

export type Land = {
	/** How far the walker may go. */
	bounds: Bounds;
	/** The year the water and the meadow over the unfinished pond are read in. */
	year: number;
	height(x: number, z: number): number;
	/** Water surface at a point, or -Infinity on dry land. */
	water(x: number, z: number): number;
	/** The palace and its surroundings at close range, and the country beyond. */
	fine: Field;
	far: Field;
	dispose(): void;
};

/** Pack a ground tile's posts for the grass. `lift` adds back whatever the tile was let down by. */
export function fieldOf(info: GridInfo, lift?: (x: number, z: number) => number): Field {
	const { minX, minZ, w, d, nx, nz } = info.spec;
	const cols = nx + 1;
	const rows = nz + 1;
	const data = new Uint16Array(cols * rows * 4);
	const one = THREE.DataUtils.toHalfFloat(1);
	for (let j = 0; j < rows; j++) {
		const z = minZ + (d * j) / nz;
		for (let i = 0; i < cols; i++) {
			const k = j * cols + i;
			const y = info.y[k] + (lift ? lift(minX + (w * i) / nx, z) : 0);
			data[k * 4] = THREE.DataUtils.toHalfFloat(y);
			data[k * 4 + 1] = info.aux ? THREE.DataUtils.toHalfFloat(info.aux[k]) : one;
			data[k * 4 + 3] = one;
		}
	}
	const tex = new THREE.DataTexture(data, cols, rows, THREE.RGBAFormat, THREE.HalfFloatType);
	tex.magFilter = tex.minFilter = THREE.LinearFilter;
	tex.needsUpdate = true;
	return {
		tex,
		min: new THREE.Vector2(minX, minZ),
		size: new THREE.Vector2(w, d),
		scale: new THREE.Vector2(nx / cols, nz / rows),
		bias: new THREE.Vector2(0.5 / cols, 0.5 / rows)
	};
}

export function makeLand(o: { ground: Sampler; fine: Field; far: Field; bounds: Bounds; year: number }): Land {
	const land: Land = {
		bounds: o.bounds,
		year: o.year,
		// until the pond is dug a meadow lies over its hollow
		height: (x, z) => Math.max(o.ground(x, z), lidAt(x, z, land.year)),
		water: (x, z) => waterAt(x, z, land.year),
		fine: o.fine,
		far: o.far,
		dispose() {
			o.fine.tex.dispose();
			o.far.tex.dispose();
		}
	};
	return land;
}

/* ------------------------------------------------------------------ grass */

export type Grass = {
	mesh: THREE.Mesh;
	/** How many blades the tile holds at full quality. */
	count: number;
	update(x: number, z: number, t: number, sun: THREE.Color, amb: THREE.Color): void;
	dispose(): void;
};

/**
 * Blades that follow the eye: one tile of instances wrapped around it, standing on the ground's own
 * posts and thinned by how much grows there, so the lawn is endless and costs one draw call.
 */
export function buildGrass(land: Land, count = 90000, tile = 56): Grass {
	const blade = new THREE.BufferGeometry();
	blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.022, 0, 0, 0.022, 0, 0, -0.014, 0.5, 0, 0.014, 0.5, 0, 0, 1, 0], 3));
	blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
	const g = new THREE.InstancedBufferGeometry();
	g.index = blade.index;
	g.setAttribute('position', blade.attributes.position);
	const off = new Float32Array(count * 4);
	const rand = rng(77);
	for (let i = 0; i < count; i++) {
		off[i * 4] = rand() * tile;
		off[i * 4 + 1] = rand() * tile;
		off[i * 4 + 2] = rand() * Math.PI * 2;
		off[i * 4 + 3] = 0.5 + rand();
	}
	g.setAttribute('seed', new THREE.InstancedBufferAttribute(off, 4));
	g.instanceCount = count;
	const { fine, far } = land;
	const mat = new THREE.ShaderMaterial({
		side: THREE.DoubleSide,
		uniforms: {
			uFine: { value: fine.tex },
			uFineMin: { value: fine.min },
			uFineSize: { value: fine.size },
			uFineScale: { value: fine.scale },
			uFineBias: { value: fine.bias },
			uFar: { value: far.tex },
			uFarMin: { value: far.min },
			uFarSize: { value: far.size },
			uFarScale: { value: far.scale },
			uFarBias: { value: far.bias },
			uEye: { value: new THREE.Vector2() },
			uTile: { value: tile },
			uTime: { value: 0 },
			uSun: { value: new THREE.Color() },
			uAmb: { value: new THREE.Color() },
			fogColor: { value: new THREE.Color() },
			fogNear: { value: 1 },
			fogFar: { value: 2 }
		},
		fog: true,
		vertexShader: /* glsl */ `
			attribute vec4 seed;
			uniform sampler2D uFine, uFar;
			uniform vec2 uFineMin, uFineSize, uFineScale, uFineBias, uFarMin, uFarSize, uFarScale, uFarBias, uEye;
			uniform float uTile, uTime;
			varying float vH;
			varying float vTone;
			varying float vFogDepth;
			void main() {
				vec2 p = mod(seed.xy - uEye, uTile) - uTile * 0.5 + uEye;
				// the fine posts where the palace is, the country's coarser ones beyond
				vec2 a = (p - uFineMin) / uFineSize;
				vec4 f = (a.x > 0.0 && a.x < 1.0 && a.y > 0.0 && a.y < 1.0)
					? texture2D(uFine, a * uFineScale + uFineBias)
					: texture2D(uFar, ((p - uFarMin) / uFarSize) * uFarScale + uFarBias);
				float edge = 1.0 - smoothstep(uTile * 0.36, uTile * 0.5, distance(p, uEye));
				float grow = step(fract(seed.z * 7.31), f.g * 1.02 - 0.02) * edge;
				float h = (0.1 + 0.16 * seed.w) * grow;
				float c = cos(seed.z), s = sin(seed.z);
				vec3 q = vec3(position.x * c, position.y * h, position.x * s);
				float wind = sin(uTime * 1.6 + p.x * 0.35 + p.y * 0.21) * 0.5 + sin(uTime * 3.7 + p.x * 1.3) * 0.2;
				q.xz += vec2(0.7, 0.4) * wind * 0.22 * position.y * position.y * h * 3.0;
				vec4 mv = modelViewMatrix * vec4(p.x + q.x, f.r + q.y, p.y + q.z, 1.0);
				vH = position.y;
				vTone = seed.w;
				vFogDepth = -mv.z;
				gl_Position = projectionMatrix * mv;
			}
		`,
		fragmentShader: /* glsl */ `
			uniform vec3 uSun, uAmb, fogColor;
			uniform float fogNear, fogFar;
			varying float vH;
			varying float vTone;
			varying float vFogDepth;
			void main() {
				vec3 base = mix(vec3(0.16, 0.26, 0.07), vec3(0.42, 0.56, 0.2), vH) * (0.8 + 0.3 * vTone);
				vec3 lit = base * (uAmb + uSun * (0.45 + 0.55 * vH));
				float fog = smoothstep(fogNear, fogFar, vFogDepth);
				gl_FragColor = vec4(mix(lit, fogColor, fog), 1.0);
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}
		`
	});
	const mesh = new THREE.Mesh(g, mat);
	mesh.name = 'grass';
	mesh.frustumCulled = false;
	return {
		mesh,
		count,
		update(x, z, t, sun, amb) {
			mat.uniforms.uEye.value.set(x, z);
			mat.uniforms.uTime.value = t;
			mat.uniforms.uSun.value.copy(sun);
			mat.uniforms.uAmb.value.copy(amb);
		},
		dispose() {
			g.dispose();
			blade.dispose();
			mat.dispose();
		}
	};
}
