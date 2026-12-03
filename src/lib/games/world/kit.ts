import * as THREE from 'three';
import type { GameContext } from '../core/types';

/**
 * A sky, a sun and a floor in three lines, so a game stands in the right light before it has a
 * single prop. The looks follow the realm rule: Heaven sits on white, the Dead on black, the
 * Living and the Flower Field in colour.
 */

export type LightLook = 'day' | 'dawn' | 'golden' | 'night' | 'heaven' | 'dead' | 'flower';

type Look = {
	top: string;
	horizon: string;
	below: string;
	sun: string;
	sunI: number;
	/** Sun height and bearing, in degrees. */
	el: number;
	az: number;
	hemiSky: string;
	hemiGround: string;
	hemiI: number;
	fog: string;
	env: number;
	exposure: number;
};

export const LOOKS: Record<LightLook, Look> = {
	day: { top: '#4f86c6', horizon: '#cfe0ea', below: '#a9b29a', sun: '#fff3dc', sunI: 3.1, el: 52, az: 35, hemiSky: '#cfe0f5', hemiGround: '#6f6b55', hemiI: 0.95, fog: '#cfd9e2', env: 0.9, exposure: 0.92 },
	dawn: { top: '#6c7fb4', horizon: '#f1cdc2', below: '#8f8a86', sun: '#ffd8bd', sunI: 2.2, el: 14, az: 80, hemiSky: '#c9cfe8', hemiGround: '#5d5560', hemiI: 0.85, fog: '#e6cfc8', env: 0.8, exposure: 0.95 },
	golden: { top: '#4e68a6', horizon: '#f3c48f', below: '#8d7a62', sun: '#ffc58a', sunI: 2.8, el: 17, az: -70, hemiSky: '#d9c7b6', hemiGround: '#5c4f40', hemiI: 0.75, fog: '#e3bd95', env: 0.85, exposure: 0.95 },
	night: { top: '#060a18', horizon: '#1b2740', below: '#0a0d14', sun: '#9db4ff', sunI: 1.0, el: 42, az: -30, hemiSky: '#2b3c6a', hemiGround: '#0b0e16', hemiI: 0.7, fog: '#0f1828', env: 0.45, exposure: 1.15 },
	heaven: { top: '#f4f1ea', horizon: '#ffffff', below: '#f3efe6', sun: '#fff6e4', sunI: 2.5, el: 58, az: 20, hemiSky: '#ffffff', hemiGround: '#e6dfcf', hemiI: 1.35, fog: '#fbf9f4', env: 1.1, exposure: 0.95 },
	dead: { top: '#020203', horizon: '#0d0b14', below: '#000000', sun: '#b7a6ff', sunI: 1.5, el: 56, az: -20, hemiSky: '#3b3454', hemiGround: '#000000', hemiI: 0.75, fog: '#050408', env: 0.5, exposure: 1.1 },
	flower: { top: '#77b1e4', horizon: '#ffe7f1', below: '#9fbf96', sun: '#fff0d6', sunI: 2.9, el: 48, az: 40, hemiSky: '#ffeaf3', hemiGround: '#7da07a', hemiI: 1.0, fog: '#ffe6ee', env: 0.95, exposure: 0.95 }
};

export type Daylight = {
	look: Look;
	sun: THREE.DirectionalLight;
	hemi: THREE.HemisphereLight;
	/** Unit vector toward the sun. */
	dir: THREE.Vector3;
	/** Keep the shadow box round a point that moves (the player), snapped to the map's grain so shadows do not swim. */
	follow(at: THREE.Vector3): void;
	dispose(): void;
};

export type DaylightOpts = {
	/** Half-width of the ground the sun's shadow covers, in metres. */
	shadow?: number;
	mapSize?: number;
	/** Fog start and end in metres; none if unset. */
	fog?: [number, number];
	/** Override any part of the look. */
	tweak?: Partial<Look>;
};

/** A vertical gradient as an all-round sky: the scene's background and the light its metals mirror. */
function skyTexture(look: Look): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = 16;
	c.height = 256;
	const g = c.getContext('2d')!;
	const grad = g.createLinearGradient(0, 0, 0, 256);
	grad.addColorStop(0, look.top);
	grad.addColorStop(0.46, look.horizon);
	grad.addColorStop(0.5, look.horizon);
	grad.addColorStop(0.56, look.below);
	grad.addColorStop(1, look.below);
	g.fillStyle = grad;
	g.fillRect(0, 0, 16, 256);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.mapping = THREE.EquirectangularReflectionMapping;
	return t;
}

export function daylight(ctx: GameContext, name: LightLook = 'day', o: DaylightOpts = {}): Daylight {
	const look = { ...LOOKS[name], ...o.tweak };
	const { scene, renderer } = ctx;
	const sky = skyTexture(look);
	scene.background = sky;
	const pmrem = new THREE.PMREMGenerator(renderer);
	const env = pmrem.fromEquirectangular(sky);
	pmrem.dispose();
	scene.environment = env.texture;
	scene.environmentIntensity = look.env;
	renderer.toneMappingExposure = look.exposure;
	if (o.fog) scene.fog = new THREE.Fog(look.fog, o.fog[0], o.fog[1]);

	const el = THREE.MathUtils.degToRad(look.el);
	const az = THREE.MathUtils.degToRad(look.az);
	const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
	const box = o.shadow ?? 30;
	const mapSize = o.mapSize ?? (ctx.quality() === 'low' ? 1024 : 2048);
	const sun = new THREE.DirectionalLight(look.sun, look.sunI);
	sun.castShadow = true;
	sun.shadow.mapSize.set(mapSize, mapSize);
	const cam = sun.shadow.camera;
	cam.left = cam.bottom = -box;
	cam.right = cam.top = box;
	cam.near = 1;
	cam.far = box * 6 + 60;
	cam.updateProjectionMatrix();
	sun.shadow.bias = -0.0004;
	sun.shadow.normalBias = 0.03 + box * 0.0006;
	sun.position.copy(dir).multiplyScalar(box * 3 + 30);
	const hemi = new THREE.HemisphereLight(look.hemiSky, look.hemiGround, look.hemiI);
	scene.add(sun, sun.target, hemi);

	const texel = (box * 2) / mapSize;
	return {
		look,
		sun,
		hemi,
		dir,
		follow(at) {
			const x = Math.round(at.x / texel) * texel;
			const z = Math.round(at.z / texel) * texel;
			sun.target.position.set(x, at.y, z);
			sun.position.set(x, at.y, z).addScaledVector(dir, box * 3 + 30);
			sun.target.updateMatrixWorld();
		},
		dispose() {
			scene.remove(sun, sun.target, hemi);
			sun.shadow.map?.dispose();
			sun.dispose();
			hemi.dispose();
			sky.dispose();
			env.dispose();
			if (scene.background === sky) scene.background = null;
			if (scene.environment === env.texture) scene.environment = null;
			scene.fog = null;
		}
	};
}

/* ------------------------------------------------------------------ painted surfaces */

const hash = (i: number) => {
	const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};

/** A texture drawn once on a canvas. `repeat` is how many times it tiles across the mesh. */
export function painted(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, repeat: [number, number] = [1, 1]): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = c.height = size;
	draw(c.getContext('2d')!, size);
	const t = new THREE.CanvasTexture(c);
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.set(repeat[0], repeat[1]);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
}

/** Scatter soft specks of two tones over a canvas: the grain of earth, sand or stone. */
export function speckle(g: CanvasRenderingContext2D, s: number, n: number, light: string, dark: string, size = 2.4, seed = 1): void {
	for (let i = 0; i < n; i++) {
		g.fillStyle = hash(i * 3 + seed) > 0.5 ? light : dark;
		g.globalAlpha = 0.05 + hash(i * 7 + seed) * 0.16;
		const r = 0.5 + hash(i * 11 + seed) * size;
		g.beginPath();
		g.arc(hash(i * 13 + seed) * s, hash(i * 17 + seed) * s, r, 0, 7);
		g.fill();
	}
	g.globalAlpha = 1;
}

export type GroundKind = 'earth' | 'grass' | 'stone' | 'sand' | 'snow' | 'white' | 'black' | 'water' | 'boards';

const GROUND: Record<GroundKind, { base: string; light: string; dark: string; rough: number; metal?: number }> = {
	earth: { base: '#b79f7c', light: '#d8c4a0', dark: '#7d684c', rough: 0.95 },
	grass: { base: '#6f9450', light: '#9cc06c', dark: '#3f6a34', rough: 0.95 },
	stone: { base: '#a9a69c', light: '#cfccc2', dark: '#74726a', rough: 0.85 },
	sand: { base: '#dccb9f', light: '#f1e4bf', dark: '#b39f72', rough: 0.95 },
	snow: { base: '#eef2f6', light: '#ffffff', dark: '#c9d4e2', rough: 0.9 },
	white: { base: '#f6f3ec', light: '#ffffff', dark: '#e2dccd', rough: 0.7 },
	black: { base: '#0c0b10', light: '#22202b', dark: '#000000', rough: 0.55 },
	water: { base: '#2f6f8f', light: '#7fc3d6', dark: '#16425a', rough: 0.12, metal: 0.1 },
	boards: { base: '#8a6844', light: '#b08a5c', dark: '#573f27', rough: 0.8 }
};

/** A ground material with painted grain. `tile` is the metres one tile of the texture covers. */
export function groundMaterial(kind: GroundKind, span: number, tile = 6): THREE.MeshStandardMaterial {
	const p = GROUND[kind];
	const map = painted(
		256,
		(g, s) => {
			g.fillStyle = p.base;
			g.fillRect(0, 0, s, s);
			speckle(g, s, 2600, p.light, p.dark, kind === 'stone' ? 3.2 : 2.2, kind.length);
			if (kind === 'stone') {
				// paving: square slabs with dark joints
				g.strokeStyle = 'rgba(40,36,30,0.5)';
				g.lineWidth = 2;
				for (let i = 0; i <= 4; i++) {
					g.beginPath();
					g.moveTo((i * s) / 4, 0);
					g.lineTo((i * s) / 4, s);
					g.moveTo(0, (i * s) / 4);
					g.lineTo(s, (i * s) / 4);
					g.stroke();
				}
			}
			if (kind === 'boards') {
				g.strokeStyle = 'rgba(30,20,10,0.55)';
				g.lineWidth = 2;
				for (let i = 0; i <= 8; i++) {
					g.beginPath();
					g.moveTo(0, (i * s) / 8);
					g.lineTo(s, (i * s) / 8);
					g.stroke();
				}
			}
			if (kind === 'grass') {
				g.strokeStyle = 'rgba(190,225,130,0.22)';
				g.lineWidth = 1;
				for (let i = 0; i < 900; i++) {
					const x = hash(i * 5) * s;
					const y = hash(i * 9) * s;
					g.beginPath();
					g.moveTo(x, y);
					g.lineTo(x + (hash(i) - 0.5) * 3, y - 3 - hash(i * 2) * 4);
					g.stroke();
				}
			}
		},
		[span / tile, span / tile]
	);
	return new THREE.MeshStandardMaterial({ map, roughness: p.rough, metalness: p.metal ?? 0 });
}

/** A round floor centred on the origin, facing up, that takes shadows. */
export function groundDisc(radius: number, kind: GroundKind = 'earth', tile = 6): THREE.Mesh {
	const geo = new THREE.CircleGeometry(radius, 72).rotateX(-Math.PI / 2);
	// CircleGeometry maps the disc into 0..1: the repeat then tiles it by the metre
	const m = new THREE.Mesh(geo, groundMaterial(kind, radius * 2, tile));
	m.receiveShadow = true;
	return m;
}

/** A flat rectangle of ground, `w` by `d` metres, centred on the origin. */
export function groundPlane(w: number, d: number, kind: GroundKind = 'earth', tile = 6): THREE.Mesh {
	const geo = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
	const mat = groundMaterial(kind, w, tile);
	mat.map!.repeat.set(w / tile, d / tile);
	const m = new THREE.Mesh(geo, mat);
	m.receiveShadow = true;
	return m;
}

/** Free every geometry, material and texture under an object. */
export function disposeTree(root: THREE.Object3D): void {
	root.traverse((o) => {
		const m = o as THREE.Mesh;
		m.geometry?.dispose();
		if (m.material) {
			for (const x of Array.isArray(m.material) ? m.material : [m.material]) {
				for (const v of Object.values(x)) if (v instanceof THREE.Texture) v.dispose();
				x.dispose();
			}
		}
	});
	root.removeFromParent();
}

/** A deterministic random stream, so a level laid out from a seed is the same every time. */
export function rng(seed: number): () => number {
	let a = seed >>> 0 || 1;
	return () => {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
