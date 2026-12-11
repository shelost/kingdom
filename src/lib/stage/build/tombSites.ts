/**
 * The tomb sites baked in Blender (`scripts/blender/tomb-sites.py`): a tomb with its ground, kerbs, stele, offering
 * table, gate, hall and pines, as one Draco glb per tomb in `static/models/tombs/<id>.glb`.
 *
 * A glb holds geometry only (a mesh per surface, UVs in metres over the tile size, a vertex colour carrying the
 * baked occlusion and tint). The surfaces are painted here, once, from the shared textures in
 * `static/models/tombs/tex`, so forty tombs share one set of grass, granite, brick, bark and wood. The tile sizes
 * below match `TILE` in the script: change one, change the other.
 *
 * Used by the wiki's thumbnails. The map keeps the code-built tombs of `tombModels.ts`, whose footprint is the
 * mound alone (a whole site's ground would paint over the map's own terrain).
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

const BASE = '/models/tombs';

/** [roughness, metalness, flat colour when there is no texture] */
const SURFACES: Record<string, { rough: number; metal?: number; flat?: string; normal?: number }> = {
	grass: { rough: 0.95, normal: 0.9 },
	soil: { rough: 0.95, normal: 0.9 },
	granite: { rough: 0.85, normal: 1.0 },
	rubble: { rough: 0.95, normal: 1.0 },
	brick: { rough: 0.9, normal: 0.9 },
	bark: { rough: 0.95, normal: 1.0 },
	needle: { rough: 0.9, normal: 0.6 },
	wood: { rough: 0.85, normal: 0.8 },
	tile: { rough: 0.6, normal: 0.8 },
	water: { rough: 0.18, normal: 0.5 },
	gold: { rough: 0.3, metal: 1, flat: '#e0a820' },
	iron: { rough: 0.5, metal: 0.9, flat: '#3a3a3e' },
	bronze: { rough: 0.4, metal: 1, flat: '#8c5320' }
};

let loader: GLTFLoader | null = null;
let matsReady: Promise<Record<string, THREE.MeshStandardMaterial>> | null = null;
const loading = new Map<string, Promise<THREE.Group | null>>();
const have = new Map<string, THREE.Group>();

/**
 * The shared surfaces, made once. Resolves only when every texture has arrived: a card is drawn once, so a
 * material whose picture is still on its way would be drawn black and stay so.
 */
function surfaceMaterials(): Promise<Record<string, THREE.MeshStandardMaterial>> {
	if (matsReady) return matsReady;
	const tl = new THREE.TextureLoader();
	const map = async (name: string, srgb: boolean) => {
		const t = await tl.loadAsync(`${BASE}/tex/${name}.webp`);
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.anisotropy = 4;
		t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
		return t;
	};
	matsReady = (async () => {
		const out: Record<string, THREE.MeshStandardMaterial> = {};
		await Promise.all(
			Object.entries(SURFACES).map(async ([key, s]) => {
				const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: s.rough, metalness: s.metal ?? 0 });
				if (s.flat) m.color.set(s.flat);
				else {
					const [a, n] = await Promise.all([map(key, true), map(`${key}_n`, false)]);
					m.map = a;
					m.normalMap = n;
					m.normalScale.setScalar(s.normal ?? 1);
				}
				out[key] = m;
			})
		);
		return out;
	})();
	return matsReady;
}

function getLoader(): GLTFLoader {
	if (loader) return loader;
	loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'));
	return loader;
}

/** Fetch and dress tomb `id`'s site. Resolves to null when there is no baked model (the caller falls back). */
export function loadSite(id: string): Promise<THREE.Group | null> {
	let p = loading.get(id);
	if (p) return p;
	p = new Promise<THREE.Group | null>((resolve) => {
		getLoader().load(
			`${BASE}/${id}.glb`,
			async (gltf) => {
				let m: Record<string, THREE.MeshStandardMaterial>;
				try {
					m = await surfaceMaterials();
				} catch {
					resolve(null);
					return;
				}
				gltf.scene.traverse((o) => {
					const mesh = o as THREE.Mesh;
					if (!mesh.isMesh) return;
					const key = mesh.name.replace(/[._]\d+$/, '');
					mesh.material = m[key] ?? m.granite;
					mesh.castShadow = mesh.receiveShadow = false;
				});
				have.set(id, gltf.scene);
				resolve(gltf.scene);
			},
			undefined,
			() => resolve(null)
		);
	});
	loading.set(id, p);
	return p;
}

/** The site, once `loadSite` has resolved. A fresh clone, so a card can own it. */
export function siteOf(id: string): THREE.Group | null {
	const g = have.get(id);
	return g ? g.clone(true) : null;
}
