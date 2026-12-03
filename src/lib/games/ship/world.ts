import * as THREE from 'three';
import { Builder, Forest, Town, at, box, palette, stoneWall, type Palette } from '$lib/stage/build/kit';
import { Fleet } from '$lib/stage/build/boats';
import { piece, merge, rod, type RigUniforms } from '$lib/stage/build/rig';
import { rng } from '../core/rng';
import {
	BEACON,
	FISHERS,
	FOGS,
	FORT,
	GRID,
	HARBOUR,
	ISLES,
	REEFS,
	ROCK,
	SHIP,
	SIGHT,
	WIND,
	coastX,
	elevAt,
	heights,
	type Patrol,
	type Sea
} from './sea';

/**
 * What the sea looks like: the water, the islands raised from the same grid the rules read, the fog
 * banks, the Silla coast with Danghang's wall, harbour and beacon, the stage's own ships, and the
 * patrols' cones of sight drawn on the water from the very fans the rules check.
 */

/* ------------------------------------------------------------------ the water */

const WATER_VERT = /* glsl */ `
varying vec3 vWorld;
void main() {
	vec4 w = modelMatrix * vec4(position, 1.0);
	vWorld = w.xyz;
	gl_Position = projectionMatrix * viewMatrix * w;
}`;

const WATER_FRAG = /* glsl */ `
uniform float uTime;
uniform sampler2D uDepth;
uniform vec4 uGrid;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSky;
uniform vec3 uHorizon;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uFoam;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vWorld;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
vec2 wave(vec2 p, float t, vec2 d, float L, float A) {
	float k = 6.2831853 / L;
	float w = sqrt(9.8 * k);
	return d * (A * k * cos(k * dot(d, p) - w * t));
}
void main() {
	vec2 p = vWorld.xz;
	float dist = length(cameraPosition - vWorld);
	// the swell runs before the wind, south-east; it fades with distance so it does not shimmer
	float k = 1.0 - smoothstep(180.0, 1600.0, dist) * 0.85;
	vec2 g = vec2(0.0);
	g += wave(p, uTime, vec2(0.707, 0.707), 34.0, 0.34);
	g += wave(p, uTime, vec2(0.95, 0.31), 19.0, 0.17);
	g += wave(p, uTime, vec2(0.38, 0.92), 11.0, 0.085);
	g += wave(p, uTime, vec2(0.98, -0.2), 6.1, 0.04);
	g += wave(p, uTime, vec2(0.2, 0.98), 3.4, 0.022);
	g *= k;
	float r = vnoise(p * 0.35 + uTime * 0.4) - vnoise(p * 0.35 + vec2(1.7, 3.1) - uTime * 0.33);
	g += vec2(r, -r) * 0.06 * k;
	vec3 n = normalize(vec3(-g.x, 1.0, -g.y));

	vec2 uv = (p - uGrid.xy) * uGrid.zw;
	float e = -10.0;
	if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) e = texture2D(uDepth, uv).r * 14.0 - 10.0;
	float depth = clamp(-e, 0.0, 10.0);

	vec3 V = normalize(cameraPosition - vWorld);
	float fres = 0.04 + 0.86 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
	vec3 R = reflect(-V, n);
	vec3 sky = mix(uHorizon, uSky, clamp(R.y * 1.8, 0.0, 1.0));
	vec3 base = mix(uShallow, uDeep, smoothstep(0.4, 7.5, depth));
	vec3 col = mix(base, sky, fres);
	float sun = max(dot(R, uSunDir), 0.0);
	col += uSunColor * (pow(sun, 260.0) * 4.0 + pow(sun, 24.0) * 0.12);

	// foam where the water shoals: along every shore, and over the reefs' rocks
	float band = 1.0 - smoothstep(0.0, 1.5, depth);
	float fn = vnoise(p * 0.21 + vec2(uTime * 0.35, -uTime * 0.2)) * 0.6 + vnoise(p * 0.73 - uTime * 0.5) * 0.4;
	float foam = band * smoothstep(0.55 - band * 0.45, 0.75, fn + band * 0.25);
	col = mix(col, uFoam, clamp(foam, 0.0, 1.0) * 0.85);

	float f = smoothstep(uFogNear, uFogFar, dist);
	col = mix(col, uFogColor, f);
	gl_FragColor = vec4(col, 1.0);
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;

export type Water = {
	mesh: THREE.Mesh;
	update(t: number, focus: THREE.Vector3, fog: THREE.Fog | null): void;
	dispose(): void;
};

export function makeWater(scene: THREE.Scene, look: { top: string; horizon: string; sun: string }, sunDir: THREE.Vector3): Water {
	const h = heights();
	const data = new Uint8Array(GRID.nx * GRID.nz * 4);
	for (let i = 0; i < GRID.nx * GRID.nz; i++) {
		const v = Math.round(Math.min(1, Math.max(0, (h[i] + 10) / 14)) * 255);
		data[i * 4] = v;
		data[i * 4 + 3] = 255;
	}
	const depth = new THREE.DataTexture(data, GRID.nx, GRID.nz, THREE.RGBAFormat);
	depth.magFilter = THREE.LinearFilter;
	depth.minFilter = THREE.LinearFilter;
	depth.needsUpdate = true;
	const mat = new THREE.ShaderMaterial({
		vertexShader: WATER_VERT,
		fragmentShader: WATER_FRAG,
		uniforms: {
			uTime: { value: 0 },
			uDepth: { value: depth },
			uGrid: { value: new THREE.Vector4(GRID.x0, GRID.z0, 1 / (GRID.x1 - GRID.x0), 1 / (GRID.z1 - GRID.z0)) },
			uSunDir: { value: sunDir.clone() },
			uSunColor: { value: new THREE.Color(look.sun) },
			uSky: { value: new THREE.Color(look.top) },
			uHorizon: { value: new THREE.Color(look.horizon) },
			uDeep: { value: new THREE.Color('#1e5a72') },
			uShallow: { value: new THREE.Color('#4aa99a') },
			uFoam: { value: new THREE.Color('#f3efe2') },
			uFogColor: { value: new THREE.Color(look.horizon) },
			uFogNear: { value: 800 },
			uFogFar: { value: 7000 }
		}
	});
	const geo = new THREE.PlaneGeometry(24000, 24000, 1, 1).rotateX(-Math.PI / 2);
	const mesh = new THREE.Mesh(geo, mat);
	mesh.name = 'sea';
	mesh.frustumCulled = false;
	mesh.renderOrder = -2;
	scene.add(mesh);
	return {
		mesh,
		update(t, focus, fog) {
			mat.uniforms.uTime.value = t;
			mesh.position.set(Math.round(focus.x / 200) * 200, 0, Math.round(focus.z / 200) * 200);
			if (fog) {
				(mat.uniforms.uFogColor.value as THREE.Color).copy(fog.color);
				mat.uniforms.uFogNear.value = fog.near;
				mat.uniforms.uFogFar.value = fog.far;
			}
		},
		dispose() {
			geo.dispose();
			mat.dispose();
			depth.dispose();
			mesh.removeFromParent();
		}
	};
}

/* ------------------------------------------------------------------ the land */

const C = (hex: string) => new THREE.Color(hex);
const SAND = C('#d8c497');
const WET = C('#a89770');
const GRASS = C('#7f9852');
const SCRUB = C('#5f7a40');
const ROCKC = C('#8d857a');
const DARK = C('#4b4640');

/** A piece of ground from the grid: every cell of it that rises near the surface. */
function chunk(x0: number, z0: number, x1: number, z1: number, cell: number, mat: THREE.Material): THREE.Mesh | null {
	const nx = Math.max(2, Math.ceil((x1 - x0) / cell) + 1);
	const nz = Math.max(2, Math.ceil((z1 - z0) / cell) + 1);
	const pos = new Float32Array(nx * nz * 3);
	const col = new Float32Array(nx * nz * 3);
	const tmp = new THREE.Color();
	for (let j = 0; j < nz; j++) {
		for (let i = 0; i < nx; i++) {
			const x = x0 + i * cell;
			const z = z0 + j * cell;
			const e = elevAt(x, z);
			const k = (j * nx + i) * 3;
			pos[k] = x;
			pos[k + 1] = e;
			pos[k + 2] = z;
			const sx = elevAt(x + 3, z) - elevAt(x - 3, z);
			const sz = elevAt(x, z + 3) - elevAt(x, z - 3);
			const slope = Math.hypot(sx, sz) / 6;
			const n = Math.sin(x * 0.11) * Math.sin(z * 0.093) * 0.5 + 0.5;
			if (e < 0.4) tmp.copy(WET);
			else if (e < 2.2) tmp.copy(SAND).lerp(GRASS, THREE.MathUtils.smoothstep(e, 1.2, 2.2));
			else tmp.copy(GRASS).lerp(SCRUB, n * 0.8 + THREE.MathUtils.smoothstep(e, 10, 40) * 0.3);
			if (slope > 0.55) tmp.lerp(ROCKC, THREE.MathUtils.smoothstep(slope, 0.55, 1.1));
			if (e < 1.3 && e > -2 && slope > 0.25) tmp.lerp(DARK, 0.5);
			col[k] = tmp.r;
			col[k + 1] = tmp.g;
			col[k + 2] = tmp.b;
		}
	}
	const idx: number[] = [];
	for (let j = 0; j < nz - 1; j++) {
		for (let i = 0; i < nx - 1; i++) {
			const a = j * nx + i;
			const b = a + 1;
			const c = a + nx;
			const d = c + 1;
			if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]) < -2.5) continue;
			idx.push(a, c, b, b, c, d);
		}
	}
	if (idx.length === 0) return null;
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
	geo.setIndex(idx);
	geo.computeVertexNormals();
	const m = new THREE.Mesh(geo, mat);
	m.receiveShadow = true;
	return m;
}

/* ------------------------------------------------------------------ the world */

export type World = {
	group: THREE.Group;
	/** The stage's ships: the patrols, the great ship, and the boats at anchor. */
	update(sea: Sea, t: number, dt: number, camera: THREE.Camera, sunk: number): void;
	/** On Gunhae's seat on the great ship's deck, for his figure. */
	deck: THREE.Object3D;
	dispose(): void;
};

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler(0, 0, 0, 'YXZ');
const V = new THREE.Vector3();
const ONE = new THREE.Vector3(1, 1, 1);

export function makeWorld(scene: THREE.Scene, quality: 'low' | 'medium' | 'high'): World {
	const group = new THREE.Group();
	group.name = 'sea-world';
	scene.add(group);
	const own: { dispose(): void }[] = [];
	const rand = rng(648);

	/* ---- islands, shoals and the coast */
	const landMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
	own.push(landMat);
	const cell = quality === 'low' ? 8 : 5;
	for (const i of [...ISLES, ...REEFS]) {
		const r = Math.max(i.rx, i.rz) * 1.25 + 10;
		const m = chunk(i.x - r, i.z - r, i.x + r, i.z + r, cell, landMat);
		if (m) group.add(m);
	}
	let cmin = Infinity;
	for (let z = GRID.z0; z <= GRID.z1; z += 10) cmin = Math.min(cmin, coastX(z));
	const coast = chunk(cmin - 120, GRID.z0, GRID.x1, GRID.z1, quality === 'low' ? 14 : 10, landMat);
	if (coast) group.add(coast);

	/* ---- the stage's pines on every hill, and its houses */
	const pal = palette();
	own.push(pal);
	const forest = new Forest();
	forest.speck = 700;
	const plant = (x0: number, z0: number, x1: number, z1: number, gap: number, odds: number, top: number): void => {
		for (let z = z0; z < z1; z += gap) {
			for (let x = x0; x < x1; x += gap) {
				const px = x + (rand() - 0.5) * gap * 0.9;
				const pz = z + (rand() - 0.5) * gap * 0.9;
				const e = elevAt(px, pz);
				if (e < 4 || e > top) continue;
				const slope = Math.hypot(elevAt(px + 3, pz) - elevAt(px - 3, pz), elevAt(px, pz + 3) - elevAt(px, pz - 3)) / 6;
				if (slope > 0.6 || rand() > odds) continue;
				forest.add('pine', px, e - 0.4, pz, 8 + rand() * 8);
			}
		}
	};
	for (const i of ISLES) {
		if (i === ROCK) continue;
		const r = Math.max(i.rx, i.rz);
		plant(i.x - r, i.z - r, i.x + r, i.z + r, quality === 'low' ? 22 : 15, 0.55, i.h - 4);
	}
	plant(cmin, -1350, cmin + 700, 1350, quality === 'low' ? 34 : 24, 0.3, 70);
	const trees = forest.build(pal);
	group.add(trees);
	const lod = trees.userData.lod as ((camera: THREE.Vector3, detail: number) => void) | undefined;

	const town = new Town();
	const settle = (x0: number, z0: number, x1: number, z1: number, n: number, lo: number, hi: number, thatched: boolean, face: number): void => {
		let made = 0;
		for (let tries = 0; tries < 400 && made < n; tries++) {
			const x = x0 + rand() * (x1 - x0);
			const z = z0 + rand() * (z1 - z0);
			const e = elevAt(x, z);
			if (e < lo || e > hi) continue;
			const slope = Math.hypot(elevAt(x + 4, z) - elevAt(x - 4, z), elevAt(x, z + 4) - elevAt(x, z - 4)) / 8;
			if (slope > 0.35) continue;
			town.add(x, e - 0.2, z, face + (rand() - 0.5) * 0.5, 6 + rand() * 3, 4 + rand() * 2, 3 + rand(), thatched);
			made++;
		}
	};
	// the fishers' huts on the north shore of their isle, and Danghang's tiled roofs behind its harbour
	settle(FISHERS.x - 90, FISHERS.z - 110, FISHERS.x + 70, FISHERS.z - 50, 7, 1.4, 9, true, Math.PI);
	settle(HARBOUR.x + 80, HARBOUR.z - 120, HARBOUR.x + 220, HARBOUR.z + 130, 10, 3, 24, false, -Math.PI / 2);
	const houses = town.build(pal);
	group.add(houses);

	/* ---- Danghang: its wall on the hill, a quay, and the beacon */
	const fort = palette();
	own.push(fort);
	const ring: [number, number][] = [];
	for (let k = 0; k < 18; k++) {
		const a = (k / 18) * Math.PI * 2;
		ring.push([FORT.x + Math.cos(a) * 82, FORT.z + Math.sin(a) * 64]);
	}
	const wallGroup = buildProp(fort, (b) => {
		stoneWall(b, ring, elevAt, { h: 6, t: 4, closed: true, parapet: true });
		const ey = elevAt(FORT.x, FORT.z);
		box(b, 'timber', at(FORT.x, ey, FORT.z), 0, 3, 0, 12, 6, 8);
		box(b, 'tile', at(FORT.x, ey, FORT.z), 0, 6.6, 0, 14, 1.2, 10);
		// the quay, out from the shore into the bay
		const qx = coastX(HARBOUR.z - 34);
		box(b, 'wood', at(qx - 26, 0, HARBOUR.z - 34), 0, 0.5, 0, 56, 0.6, 5);
		// the beacon's stone base on its hill
		const by = elevAt(BEACON.x, BEACON.z);
		box(b, 'stone', at(BEACON.x, by, BEACON.z), 0, 1.8, 0, 6, 3.6, 6);
	});
	group.add(wallGroup);

	/* ---- the Dragon King's rock: a pole with the five colours tied to it */
	const parts: THREE.BufferGeometry[] = [];
	const ry = elevAt(ROCK.x, ROCK.z);
	parts.push(piece(rod(0.12, [ROCK.x, ry - 1, ROCK.z], [ROCK.x, ry + 7, ROCK.z], 6), '#5a3b26', { grad: 0.1 }));
	['#2a5fb8', '#c33a1a', '#e2b33a', '#f2efe6', '#1c1b20'].forEach((c, k) => {
		const a = k * 1.25;
		const g = new THREE.PlaneGeometry(0.5, 2.6, 1, 3);
		g.translate(0, -1.3, 0);
		g.rotateY(a);
		g.translate(ROCK.x + Math.sin(a) * 0.15, ry + 6.6, ROCK.z + Math.cos(a) * 0.15);
		parts.push(piece(g, c, { grad: 0.15 }));
	});
	/* ---- the old wreck: ribs out of the shoal, and a broken mast */
	const wx = -20;
	const wz = 650;
	for (let k = 0; k < 7; k++) {
		const z = wz - 7 + k * 2.3;
		for (const s of [1, -1]) parts.push(piece(rod(0.16, [wx + s * 0.6, -1.6, z], [wx + s * (2.2 - Math.abs(k - 3) * 0.2), 1.4 - Math.abs(k - 3) * 0.25, z + 0.3], 5), '#4a3424', { grad: 0.2 }));
	}
	parts.push(piece(rod(0.22, [wx, -1.5, wz - 8], [wx, -1.2, wz + 8], 6), '#3e2c1e', { grad: 0.1 }));
	parts.push(piece(rod(0.14, [wx + 0.2, -1, wz + 1], [wx + 2.4, 5.5, wz + 2.4], 5), '#4a3424', { grad: 0.1 }));
	const propsMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
	own.push(propsMat);
	const propsGeo = merge(parts);
	own.push(propsGeo);
	const props = new THREE.Mesh(propsGeo, propsMat);
	props.castShadow = true;
	group.add(props);

	/* ---- fog banks: soft puffs on the water */
	const puff = document.createElement('canvas');
	puff.width = puff.height = 64;
	const pg = puff.getContext('2d')!;
	const grad = pg.createRadialGradient(32, 32, 2, 32, 32, 31);
	grad.addColorStop(0, 'rgba(255,255,255,1)');
	grad.addColorStop(0.5, 'rgba(255,255,255,0.55)');
	grad.addColorStop(1, 'rgba(255,255,255,0)');
	pg.fillStyle = grad;
	pg.fillRect(0, 0, 64, 64);
	const puffTex = new THREE.CanvasTexture(puff);
	puffTex.colorSpace = THREE.SRGBColorSpace;
	own.push(puffTex);
	const fogMat = new THREE.SpriteMaterial({ map: puffTex, color: '#ece6dc', transparent: true, opacity: 0.5, depthWrite: false, fog: true });
	own.push(fogMat);
	const fogs = new THREE.Group();
	fogs.name = 'fog-banks';
	for (const f of FOGS) {
		const n = Math.round(10 + f.r / 14);
		for (let k = 0; k < n; k++) {
			const a = rand() * Math.PI * 2;
			const d = Math.sqrt(rand()) * f.r * 0.85;
			const s = new THREE.Sprite(fogMat);
			const size = 90 + rand() * 110;
			s.scale.set(size * 1.6, size * 0.7, 1);
			s.position.set(f.x + Math.cos(a) * d, 10 + rand() * 26, f.z + Math.sin(a) * d);
			fogs.add(s);
		}
	}
	group.add(fogs);

	/* ---- the beacon's fire */
	const fireCanvas = document.createElement('canvas');
	fireCanvas.width = fireCanvas.height = 64;
	const fg = fireCanvas.getContext('2d')!;
	const fgr = fg.createRadialGradient(32, 32, 1, 32, 32, 31);
	fgr.addColorStop(0, 'rgba(255,250,220,1)');
	fgr.addColorStop(0.25, 'rgba(255,190,80,0.9)');
	fgr.addColorStop(0.6, 'rgba(255,110,30,0.35)');
	fgr.addColorStop(1, 'rgba(255,80,20,0)');
	fg.fillStyle = fgr;
	fg.fillRect(0, 0, 64, 64);
	const fireTex = new THREE.CanvasTexture(fireCanvas);
	fireTex.colorSpace = THREE.SRGBColorSpace;
	own.push(fireTex);
	const fireMat = new THREE.SpriteMaterial({ map: fireTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
	own.push(fireMat);
	const fire = new THREE.Sprite(fireMat);
	const fireY = elevAt(BEACON.x, BEACON.z) + 5.5;
	fire.position.set(BEACON.x, fireY, BEACON.z);
	group.add(fire);
	const smokeMat = new THREE.SpriteMaterial({ map: puffTex, color: '#6f6862', transparent: true, opacity: 0.35, depthWrite: false, fog: true });
	own.push(smokeMat);
	const smoke: THREE.Sprite[] = [];
	for (let k = 0; k < 8; k++) {
		const s = new THREE.Sprite(smokeMat);
		group.add(s);
		smoke.push(s);
	}

	/* ---- the stage's ships: five Goguryeo patrols, the great ship, Silla ships and skiffs at anchor */
	const fleet = new Fleet(0, 'silla', 7);
	for (let k = 0; k < 5; k++) fleet.moor('goguryeo', 0, 0, 0, { row: true });
	const anchored: { kind: 'silla' | 'skiff'; x: number; z: number; yaw: number; phase: number }[] = [
		{ kind: 'silla', x: SHIP.x, z: SHIP.z, yaw: 0.3, phase: 0 },
		{ kind: 'silla', x: coastX(HARBOUR.z - 34) - 40, z: HARBOUR.z - 42, yaw: -Math.PI / 2, phase: 1.3 },
		{ kind: 'silla', x: coastX(HARBOUR.z + 40) - 60, z: HARBOUR.z + 48, yaw: -Math.PI / 2 + 0.2, phase: 2.1 },
		{ kind: 'skiff', x: FISHERS.x - 40, z: FISHERS.z - 112, yaw: 2.6, phase: 0.4 },
		{ kind: 'skiff', x: FISHERS.x - 18, z: FISHERS.z - 118, yaw: 2.9, phase: 1.9 },
		{ kind: 'skiff', x: FISHERS.x + 8, z: FISHERS.z - 114, yaw: 3.3, phase: 2.7 },
		{ kind: 'skiff', x: coastX(HARBOUR.z - 70) - 18, z: HARBOUR.z - 70, yaw: -1.2, phase: 0.8 }
	];
	for (const a of anchored) fleet.moor(a.kind, a.x, a.z, a.yaw);
	const u: RigUniforms = { time: { value: 0 }, show: { value: 1 } };
	const built = fleet.build(u);
	group.add(built.group);
	const meshOf = (kind: string): THREE.InstancedMesh | null => (built.group.getObjectByName(`fleet-${kind}`) as THREE.InstancedMesh | undefined) ?? null;
	const patrolMesh = meshOf('goguryeo');
	const sillaMesh = meshOf('silla');
	const skiffMesh = meshOf('skiff');

	// On Gunhae sits on the great ship's deck; his figure is hung here by the game
	const deck = new THREE.Group();
	deck.name = 'great-ship-deck';
	group.add(deck);

	/* ---- the patrols' cones on the water: the fans the rules check */
	const n = SIGHT.rays;
	const tris = (n - 1) * 3;
	const conePos = new Float32Array(5 * tris * 3);
	const coneCol = new Float32Array(5 * tris * 4);
	const coneGeo = new THREE.BufferGeometry();
	coneGeo.setAttribute('position', new THREE.BufferAttribute(conePos, 3));
	coneGeo.setAttribute('color', new THREE.BufferAttribute(coneCol, 4));
	const coneMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
	own.push(coneGeo, coneMat);
	const cones = new THREE.Mesh(coneGeo, coneMat);
	cones.frustumCulled = false;
	cones.renderOrder = 3;
	group.add(cones);
	const segs = n + 1;
	const linePos = new Float32Array(5 * segs * 2 * 3);
	const lineCol = new Float32Array(5 * segs * 2 * 4);
	const lineGeo = new THREE.BufferGeometry();
	lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
	lineGeo.setAttribute('color', new THREE.BufferAttribute(lineCol, 4));
	const lineMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false });
	own.push(lineGeo, lineMat);
	const lines = new THREE.LineSegments(lineGeo, lineMat);
	lines.frustumCulled = false;
	lines.renderOrder = 4;
	group.add(lines);
	const tint = new THREE.Color();
	const CALM = new THREE.Color('#fff1c2');
	const WARY = new THREE.Color('#ff9a2a');
	const HOT = new THREE.Color('#e3341c');
	const GREY = new THREE.Color('#d8d2c6');

	const paintCone = (p: Patrol, k: number): void => {
		if (p.state === 'chase') tint.copy(HOT);
		else if (p.state === 'crowd') tint.copy(GREY);
		else tint.copy(CALM).lerp(WARY, Math.min(1, p.alert * 1.4));
		const fill = p.state === 'chase' ? 0.3 : 0.16 + p.alert * 0.16;
		const y = 0.35;
		let o = k * tris * 3;
		let c = k * tris * 4;
		for (let r = 0; r < n - 1; r++) {
			const pts = [p.x, p.z, p.fan[r * 2], p.fan[r * 2 + 1], p.fan[r * 2 + 2], p.fan[r * 2 + 3]];
			for (let v = 0; v < 3; v++) {
				conePos[o++] = pts[v * 2];
				conePos[o++] = y;
				conePos[o++] = pts[v * 2 + 1];
				coneCol[c++] = tint.r;
				coneCol[c++] = tint.g;
				coneCol[c++] = tint.b;
				coneCol[c++] = v === 0 ? fill * 1.5 : fill * 0.7;
			}
		}
		// the outline: out along the first ray, round the ends, back along the last
		let lo = k * segs * 6;
		let lc = k * segs * 8;
		const edge = 0.75 + p.alert * 0.25;
		const pt = (x: number, z: number): void => {
			linePos[lo++] = x;
			linePos[lo++] = y + 0.05;
			linePos[lo++] = z;
			lineCol[lc++] = tint.r;
			lineCol[lc++] = tint.g;
			lineCol[lc++] = tint.b;
			lineCol[lc++] = edge;
		};
		pt(p.x, p.z);
		pt(p.fan[0], p.fan[1]);
		for (let r = 0; r < n - 1; r++) {
			pt(p.fan[r * 2], p.fan[r * 2 + 1]);
			pt(p.fan[r * 2 + 2], p.fan[r * 2 + 3]);
		}
		pt(p.fan[(n - 1) * 2], p.fan[(n - 1) * 2 + 1]);
		pt(p.x, p.z);
	};

	const camAt = new THREE.Vector3();
	return {
		group,
		deck,
		update(sea, t, dt, camera, sunk) {
			u.time.value = t;
			camera.getWorldPosition(camAt);
			lod?.(camAt, quality === 'low' ? 0.6 : 1);
			// patrols where the rules have them, rocking a little
			if (patrolMesh) {
				sea.patrols.forEach((p, k) => {
					E.set(Math.sin(t * 0.6 + k) * 0.012, p.yaw, Math.sin(t * 0.7 + k * 1.3) * 0.02);
					M.compose(V.set(p.x, Math.sin(t * 0.8 + k) * 0.06 - 0.05, p.z), Q.setFromEuler(E), ONE);
					patrolMesh.setMatrixAt(k, M);
					paintCone(p, k);
				});
				patrolMesh.instanceMatrix.needsUpdate = true;
				coneGeo.attributes.position.needsUpdate = true;
				coneGeo.attributes.color.needsUpdate = true;
				lineGeo.attributes.position.needsUpdate = true;
				lineGeo.attributes.color.needsUpdate = true;
			}
			// the ships at anchor; the great ship heels and settles once she is taken
			let si = 0;
			let ki = 0;
			anchored.forEach((a, k) => {
				const great = k === 0;
				const heel = great ? sunk * 0.62 : 0;
				const sink = great ? sunk * sunk * 1.9 : 0;
				E.set(Math.sin(t * 0.6 + a.phase) * 0.012, a.yaw, Math.sin(t * 0.7 + a.phase * 1.3) * 0.025 + heel);
				M.compose(V.set(a.x, Math.sin(t * 0.8 + a.phase) * 0.07 - sink, a.z), Q.setFromEuler(E), ONE);
				if (a.kind === 'silla' && sillaMesh) sillaMesh.setMatrixAt(si++, M);
				if (a.kind === 'skiff' && skiffMesh) skiffMesh.setMatrixAt(ki++, M);
				if (great) {
					deck.position.copy(V);
					deck.quaternion.copy(Q);
				}
			});
			if (sillaMesh) sillaMesh.instanceMatrix.needsUpdate = true;
			if (skiffMesh) skiffMesh.instanceMatrix.needsUpdate = true;
			// the beacon burns, and its smoke leans away on the wind
			const flick = 1 + Math.sin(t * 13.1) * 0.08 + Math.sin(t * 7.3) * 0.06;
			fire.scale.set(26 * flick, 30 * flick, 1);
			smoke.forEach((s, k) => {
				const age = (t * 0.12 + k / smoke.length) % 1;
				const lean = age * 55;
				s.position.set(BEACON.x + Math.sin(WIND.to) * lean, fireY + 4 + age * 60, BEACON.z + Math.cos(WIND.to) * lean);
				const size = 10 + age * 40;
				s.scale.set(size, size, 1);
			});
			smokeMat.opacity = 0.32;
			void dt;
		},
		dispose() {
			for (const o of own) o.dispose();
			houses.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
			trees.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
			wallGroup.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
			built.group.traverse((o) => {
				const m = o as THREE.Mesh;
				m.geometry?.dispose();
				const mat = m.material as THREE.Material | undefined;
				if (mat && mat.userData?.owned) mat.dispose();
			});
			group.traverse((o) => {
				if (o instanceof THREE.Mesh && o.geometry) o.geometry.dispose();
			});
			group.removeFromParent();
		}
	};
}

/** A prop drawn with the stage's builder, in a palette of its own. */
function buildProp(p: Palette, make: (b: Builder) => void): THREE.Group {
	const b = new Builder();
	b.ground = elevAt;
	make(b);
	return b.build(p);
}
