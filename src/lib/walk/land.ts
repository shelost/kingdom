import * as THREE from 'three';
import planJson from '../stage/data/wolseong.json';
import { Region, fbm, noise, smoothstep, distanceToPath, chaikin, resample, nearestOnPath, boundsOf, rng, type P2 } from '../stage/build/geo';
import type { Mats } from './mats';

/**
 * The ground of Wolseong at walking scale, from the same survey outline as the stage diorama:
 * the crescent rampart, the pit moats along its north foot, and the Southern Stream under its south wall.
 */

type Tomb = { at: P2; rx: number; rz: number; angle: number };
type Plan = {
	interior: P2[];
	crest: P2[];
	moats: P2[][];
	gyerim: P2[];
	cheomseongdae: P2;
	namcheon: P2[];
	hwangnyongsa: { at: P2 };
	tombs: Tomb[];
};
const plan = planJson as unknown as Plan;

export const INNER = 6.5;
export const CREST = 11;
export const MOAT_WATER = -0.9;
export const RIVER_WATER = -2.2;
const RIVER_BED = -3.5;

export const crest = new Region(plan.crest);
export const interior = new Region(plan.interior);
export const gyerim = new Region(plan.gyerim);
const moats = plan.moats.map((m) => new Region(m));
const river = plan.namcheon;
const riverBox = boundsOf(river);
const tombs = plan.tombs.map((t) => {
	const r = Math.max(t.rx, t.rz);
	return { ...t, r, h: Math.min(23, Math.max(2.2, 2 * Math.min(t.rx, t.rz) * 0.27)) };
});
const crestRing: P2[] = [...plan.crest, plan.crest[0]];

export const SITE = { cheomseongdae: plan.cheomseongdae, pagoda: plan.hwangnyongsa.at, tombs };

/** Where the rampart is cut for a gate. West and east are excavated gate sites; the river gate is placed. */
export const GATES: { id: 'west' | 'south' | 'east'; at: P2; yaw: number }[] = (
	[
		['west', -445, 128],
		['south', -423.6, 184],
		['east', 300, -200]
	] as const
).map(([id, x, z]) => {
	const n = nearestOnPath(crestRing, x, z);
	// face outward: the side of the wall line away from the middle of the crescent
	let yaw = Math.atan2(Math.cos(n.angle + Math.PI / 2), Math.sin(n.angle + Math.PI / 2));
	const ox = Math.sin(yaw);
	const oz = Math.cos(yaw);
	if (crest.signed(n.p[0] + ox * 6, n.p[1] + oz * 6) > 0) yaw += Math.PI;
	return { id, at: n.p, yaw };
});

export const BOUNDS = { minX: -700, maxX: 700, minZ: -520, maxZ: 480 };
const CELL = 2.5;

function riverDistance(x: number, z: number): number {
	if (x < riverBox.minX - 90 || x > riverBox.maxX + 90 || z < riverBox.minZ - 90 || z > riverBox.maxZ + 90) return Infinity;
	return distanceToPath(river, x, z);
}

function tombLift(x: number, z: number): number {
	let y = 0;
	for (const t of tombs) {
		if (Math.abs(x - t.at[0]) > t.r || Math.abs(z - t.at[1]) > t.r) continue;
		const dx = x - t.at[0];
		const dz = z - t.at[1];
		const c = Math.cos(t.angle);
		const s = Math.sin(t.angle);
		const u = (dx * c + dz * s) / t.rx;
		const v = (-dx * s + dz * c) / t.rz;
		const q = u * u + v * v;
		if (q < 1) y = Math.max(y, t.h * Math.pow(1 - q, 0.62));
	}
	return y;
}

/** A walk through the middle of the crescent from the west gate to the east gate. */
export function spine(): P2[] {
	const pts: P2[] = [];
	const west = GATES[0].at;
	pts.push([west[0] + 18, west[1]]);
	for (let x = -400; x <= 500; x += 20) {
		let lo = Infinity;
		let hi = -Infinity;
		for (let z = -240; z <= 260; z += 3) {
			if (interior.signed(x, z) > 16) {
				lo = Math.min(lo, z);
				hi = Math.max(hi, z);
			}
		}
		if (lo < hi) pts.push([x, (lo + hi) / 2]);
	}
	return chaikin(pts, 3, false);
}

/** A levelled rectangle the land is cut or filled to: a court, a yard. */
export type Flat = { x: number; z: number; w: number; d: number; y: number; yaw?: number; bare?: boolean };
export type Lane = { pts: P2[]; w: number };

export type Land = {
	group: THREE.Group;
	height(x: number, z: number): number;
	water(x: number, z: number): number;
	/** 0..1: how much grass grows at a point. */
	grass(x: number, z: number): number;
	/** Height and grass packed for the grass shader. */
	field: THREE.DataTexture;
	tick(t: number): void;
	dispose(): void;
};

const HILLS = [
	{ x: 700, z: 4300, rx: 2300, rz: 3100, h: 470, seed: 1.3 },
	{ x: -3900, z: 300, rx: 1100, rz: 1500, h: 380, seed: 2.7 },
	{ x: -300, z: -3700, rx: 900, rz: 700, h: 170, seed: 4.1 },
	{ x: 3500, z: -500, rx: 1200, rz: 1500, h: 250, seed: 5.9 },
	{ x: 9200, z: 1400, rx: 3200, rz: 4200, h: 740, seed: 7.2 },
	{ x: -7600, z: -1200, rx: 2600, rz: 3600, h: 560, seed: 8.8 },
	{ x: 1900, z: 1500, rx: 500, rz: 900, h: 100, seed: 9.4 }
];

function hills(x: number, z: number): number {
	let y = 0;
	for (const m of HILLS) {
		const u = (x - m.x) / m.rx;
		const v = (z - m.z) / m.rz;
		const q = u * u + v * v;
		if (q > 4) continue;
		y += m.h * Math.exp(-q * 1.7) * (0.72 + 0.28 * fbm(x / 600 + m.seed, z / 600 - m.seed, 3));
	}
	return y;
}

export function buildLand(mats: Mats, flats: Flat[], lanes: Lane[]): Land {
	const inFlat = (f: Flat, x: number, z: number): number => {
		const c = Math.cos(f.yaw ?? 0);
		const s = Math.sin(f.yaw ?? 0);
		const dx = x - f.x;
		const dz = z - f.z;
		const lx = Math.abs(dx * c - dz * s) - f.w / 2;
		const lz = Math.abs(dx * s + dz * c) - f.d / 2;
		return Math.max(lx, lz);
	};
	const laneDist = (x: number, z: number): number => {
		let best = Infinity;
		for (const l of lanes) best = Math.min(best, distanceToPath(l.pts, x, z) - l.w / 2);
		return best;
	};

	const raw = (x: number, z: number): number => {
		let y = fbm(x / 380 + 3.1, z / 380 - 1.7) * 1.1 + fbm(x / 90, z / 90, 2) * 0.18 + tombLift(x, z);
		if (crest.near(x, z, 44)) {
			const sd = crest.signed(x, z);
			if (sd > -40) {
				const outside = y;
				const plateau = INNER + fbm(x / 60, z / 60, 2) * 0.3;
				const wall = sd >= 15 ? plateau : sd >= 0 ? CREST + (plateau - CREST) * smoothstep(1.6, 15, sd) : CREST + (outside - CREST) * smoothstep(1.6, 36, -sd);
				let g = 0;
				for (const gt of GATES) {
					const dd = Math.hypot(x - gt.at[0], z - gt.at[1]);
					if (dd < 26) g = Math.max(g, 1 - smoothstep(6, 15, dd));
				}
				const pass = sd >= 0 ? plateau : plateau + (outside - plateau) * smoothstep(0, 34, -sd);
				y = wall + (pass - wall) * g;
			}
		}
		for (const m of moats) {
			if (!m.near(x, z, 1) || !m.contains(x, z)) continue;
			y += (-2.0 - y) * smoothstep(0, 5, m.edgeDistance(x, z));
		}
		const dr = riverDistance(x, z);
		if (dr < 70) y = Math.min(y, RIVER_BED + (14 - RIVER_BED) * smoothstep(17, 62, dr));
		for (const f of flats) {
			const d = inFlat(f, x, z);
			if (d < 4) y += (f.y - y) * (1 - smoothstep(0, 4, d));
		}
		return y;
	};

	/* ---------------------------------------------------------- the height grid */

	const nx = Math.round((BOUNDS.maxX - BOUNDS.minX) / CELL) + 1;
	const nz = Math.round((BOUNDS.maxZ - BOUNDS.minZ) / CELL) + 1;
	const hgt = new Float32Array(nx * nz);
	const grow = new Float32Array(nx * nz);
	const pos = new Float32Array(nx * nz * 3);
	const col = new Float32Array(nx * nz * 3);
	const uv = new Float32Array(nx * nz * 2);
	const c = new THREE.Color();
	const tint = (hex: string, k: number) => {
		c.set(hex);
		c.multiplyScalar(k);
	};
	for (let j = 0; j < nz; j++) {
		for (let i = 0; i < nx; i++) {
			const x = BOUNDS.minX + i * CELL;
			const z = BOUNDS.minZ + j * CELL;
			const y = raw(x, z);
			const k = j * nx + i;
			hgt[k] = y;
			pos[k * 3] = x;
			pos[k * 3 + 1] = y;
			pos[k * 3 + 2] = z;
			uv[k * 2] = x / 7;
			uv[k * 2 + 1] = z / 7;
		}
	}
	const at = (i: number, j: number) => hgt[Math.max(0, Math.min(nz - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))];
	for (let j = 0; j < nz; j++) {
		for (let i = 0; i < nx; i++) {
			const x = BOUNDS.minX + i * CELL;
			const z = BOUNDS.minZ + j * CELL;
			const k = j * nx + i;
			const y = hgt[k];
			const slope = Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) / (2 * CELL);
			const n = noise(x / 23, z / 23);
			const shade = 0.92 + n * 0.1 + noise(x / 4, z / 4) * 0.05;
			let g = 1;
			const dr = riverDistance(x, z);
			const ld = laneDist(x, z);
			let onFlat = false;
			for (const f of flats) if (!f.bare && inFlat(f, x, z) < 1) onFlat = true;
			const wetMoat = moats.some((m) => m.near(x, z, 1) && m.contains(x, z)) && y < MOAT_WATER + 0.3;
			if (dr < 34 && y < RIVER_WATER + 0.9) {
				tint(y < RIVER_WATER ? '#8a836a' : '#c8bd97', shade);
				g = 0;
			} else if (wetMoat) {
				tint('#5b6650', shade);
				g = 0;
			} else if (onFlat) {
				tint('#c2ae84', shade);
				g = 0;
			} else if (ld < 0) {
				tint('#bda67a', shade);
				g = 0;
			} else if (gyerim.near(x, z, 2) && gyerim.contains(x, z)) {
				tint('#5f7a45', shade);
				g = 0.5;
			} else if (slope > 0.2) {
				tint(n > 0 ? '#73923f' : '#6b8a3d', shade);
			} else {
				tint(n > 0.15 ? '#8fb158' : '#84a851', shade);
				g = ld < 1.2 ? ld / 1.2 : 1;
			}
			grow[k] = g;
			col[k * 3] = c.r;
			col[k * 3 + 1] = c.g;
			col[k * 3 + 2] = c.b;
		}
	}
	const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
	let w = 0;
	for (let j = 0; j < nz - 1; j++) {
		for (let i = 0; i < nx - 1; i++) {
			const a = j * nx + i;
			idx[w++] = a;
			idx[w++] = a + nx;
			idx[w++] = a + 1;
			idx[w++] = a + 1;
			idx[w++] = a + nx;
			idx[w++] = a + nx + 1;
		}
	}
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
	geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	geo.setIndex(new THREE.BufferAttribute(idx, 1));
	geo.computeVertexNormals();
	const group = new THREE.Group();
	group.name = 'land';
	const mesh = new THREE.Mesh(geo, mats.ground);
	mesh.receiveShadow = true;
	group.add(mesh);

	const bilinear = (a: Float32Array, x: number, z: number): number => {
		const fx = Math.max(0, Math.min(nx - 1.001, (x - BOUNDS.minX) / CELL));
		const fz = Math.max(0, Math.min(nz - 1.001, (z - BOUNDS.minZ) / CELL));
		const i = Math.floor(fx);
		const j = Math.floor(fz);
		const tx = fx - i;
		const tz = fz - j;
		// the same split as the mesh triangles, so feet meet the drawn ground
		const h00 = a[j * nx + i];
		const h10 = a[j * nx + i + 1];
		const h01 = a[(j + 1) * nx + i];
		const h11 = a[(j + 1) * nx + i + 1];
		return tx + tz <= 1 ? h00 + (h10 - h00) * tx + (h01 - h00) * tz : h11 + (h01 - h11) * (1 - tx) + (h10 - h11) * (1 - tz);
	};
	const height = (x: number, z: number) => bilinear(hgt, x, z);

	/* ---------------------------------------------------------- water */

	const waterGeo: THREE.BufferGeometry[] = [];
	for (const m of plan.moats) {
		const shape = new THREE.Shape(m.map(([x, z]) => new THREE.Vector2(x, -z)));
		const g = new THREE.ShapeGeometry(shape);
		g.rotateX(-Math.PI / 2);
		g.translate(0, MOAT_WATER, 0);
		waterGeo.push(g);
	}
	{
		// the stream as a ribbon along its centre line
		const path = resample(chaikin(river, 2, false), 8, false).filter(([x, z]) => x > BOUNDS.minX - 300 && x < BOUNDS.maxX + 300 && z < BOUNDS.maxZ + 300);
		const p: number[] = [];
		const ix: number[] = [];
		for (let k = 0; k < path.length; k++) {
			const a = path[Math.max(0, k - 1)];
			const b = path[Math.min(path.length - 1, k + 1)];
			const tx = b[0] - a[0];
			const tz = b[1] - a[1];
			const l = Math.hypot(tx, tz) || 1;
			const half = 20;
			p.push(path[k][0] - (tz / l) * half, RIVER_WATER, path[k][1] + (tx / l) * half, path[k][0] + (tz / l) * half, RIVER_WATER, path[k][1] - (tx / l) * half);
			if (k > 0) ix.push(k * 2 - 2, k * 2, k * 2 - 1, k * 2 - 1, k * 2, k * 2 + 1);
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
		g.setIndex(ix);
		waterGeo.push(g);
	}
	const waters: THREE.Mesh[] = [];
	for (const g of waterGeo) {
		const pp = g.attributes.position;
		const u = new Float32Array(pp.count * 2);
		for (let i = 0; i < pp.count; i++) {
			u[i * 2] = pp.getX(i) / 9;
			u[i * 2 + 1] = pp.getZ(i) / 9;
		}
		g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
		g.computeVertexNormals();
		const n = g.attributes.normal;
		for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
		const wm = new THREE.Mesh(g, mats.water);
		wm.receiveShadow = true;
		wm.renderOrder = 1;
		group.add(wm);
		waters.push(wm);
	}
	const water = (x: number, z: number): number => {
		for (const m of moats) if (m.near(x, z, 0) && m.contains(x, z)) return MOAT_WATER;
		if (riverDistance(x, z) < 19.5) return RIVER_WATER;
		return -Infinity;
	};

	/* ---------------------------------------------------------- far country */

	{
		const size = 26000;
		const seg = 150;
		const fg = new THREE.PlaneGeometry(size, size, seg, seg);
		fg.rotateX(-Math.PI / 2);
		const fp = fg.attributes.position;
		const fc = new Float32Array(fp.count * 3);
		for (let i = 0; i < fp.count; i++) {
			const x = fp.getX(i);
			const z = fp.getZ(i);
			const insideNear = x > BOUNDS.minX + 40 && x < BOUNDS.maxX - 40 && z > BOUNDS.minZ + 40 && z < BOUNDS.maxZ - 40;
			const m = hills(x, z);
			const y = insideNear ? -8 : fbm(x / 380 + 3.1, z / 380 - 1.7) * 1.1 + m - 0.6;
			fp.setY(i, y);
			const n = noise(x / 300, z / 300);
			if (m > 12) c.set(m > 200 ? '#3f5f3a' : '#55773f').multiplyScalar(0.9 + n * 0.12);
			else {
				// paddies and dry fields in strips
				const h = Math.abs(Math.sin(Math.floor(x / 170) * 12.9898 + Math.floor(z / 120) * 78.233) * 43758.5453) % 1;
				c.set(h > 0.6 ? '#9db962' : h > 0.3 ? '#8aac56' : '#a7b76a').multiplyScalar(0.92 + n * 0.1);
			}
			fc[i * 3] = c.r;
			fc[i * 3 + 1] = c.g;
			fc[i * 3 + 2] = c.b;
		}
		fg.setAttribute('color', new THREE.BufferAttribute(fc, 3));
		fg.computeVertexNormals();
		const far = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
		far.receiveShadow = false;
		group.add(far);
	}

	/* ---------------------------------------------------------- height and grass for the shader */

	const data = new Uint16Array(nx * nz * 4);
	for (let k = 0; k < nx * nz; k++) {
		data[k * 4] = THREE.DataUtils.toHalfFloat(hgt[k]);
		data[k * 4 + 1] = THREE.DataUtils.toHalfFloat(grow[k]);
		data[k * 4 + 2] = THREE.DataUtils.toHalfFloat(col[k * 3 + 1]);
		data[k * 4 + 3] = THREE.DataUtils.toHalfFloat(1);
	}
	const field = new THREE.DataTexture(data, nx, nz, THREE.RGBAFormat, THREE.HalfFloatType);
	field.magFilter = field.minFilter = THREE.LinearFilter;
	field.needsUpdate = true;

	return {
		group,
		height,
		water,
		grass: (x, z) => bilinear(grow, x, z),
		field,
		tick(t) {
			mats.ripple.offset.set(t * 0.012, t * 0.02);
		},
		dispose() {
			geo.dispose();
			field.dispose();
			for (const m of waters) m.geometry.dispose();
		}
	};
}

/* ------------------------------------------------------------------ grass */

/**
 * Blades that follow the walker: one tile of instances wrapped around the camera, standing on the
 * height texture and thinned by the grass mask, so the lawn is endless and costs one draw call.
 */
export function buildGrass(land: Land, count = 90000, tile = 56): { mesh: THREE.Mesh; update(x: number, z: number, t: number, sun: THREE.Color, amb: THREE.Color): void } {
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
	const mat = new THREE.ShaderMaterial({
		side: THREE.DoubleSide,
		uniforms: {
			uField: { value: land.field },
			uMin: { value: new THREE.Vector2(BOUNDS.minX, BOUNDS.minZ) },
			uSize: { value: new THREE.Vector2(BOUNDS.maxX - BOUNDS.minX, BOUNDS.maxZ - BOUNDS.minZ) },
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
			uniform sampler2D uField;
			uniform vec2 uMin, uSize, uEye;
			uniform float uTile, uTime;
			varying float vH;
			varying float vTone;
			varying float vFogDepth;
			void main() {
				vec2 p = mod(seed.xy - uEye, uTile) - uTile * 0.5 + uEye;
				vec4 f = texture2D(uField, (p - uMin) / uSize);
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
	mesh.frustumCulled = false;
	return {
		mesh,
		update(x, z, t, sun, amb) {
			mat.uniforms.uEye.value.set(x, z);
			mat.uniforms.uTime.value = t;
			mat.uniforms.uSun.value.copy(sun);
			mat.uniforms.uAmb.value.copy(amb);
		}
	};
}
