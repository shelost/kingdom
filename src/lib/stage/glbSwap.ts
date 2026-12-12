import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { modelUrl } from './modelUrl';

/**
 * Blender models in place of the code-built ones. A builder returns its code group at once, so halls
 * and stages can measure and place it as they always have; `swapGlb` then fetches the baked glb (made
 * in the same frame and at true size, see scripts/blender/manifest/*.json) and, once it arrives, hides
 * the code meshes it stands for and puts the model in their place. If the fetch fails, the code version
 * simply stays. Each glb is fetched once and cloned per use (geometry and textures shared).
 */

let loader: GLTFLoader | null = null;
const cache = new Map<string, Promise<THREE.Group | null>>();

function getLoader(): GLTFLoader {
	if (loader) return loader;
	loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'));
	return loader;
}

/** The glb at `path` (a `/models/...` path), fetched once; null if it cannot be had. */
export function loadGlb(path: string): Promise<THREE.Group | null> {
	let p = cache.get(path);
	if (p) return p;
	p = new Promise<THREE.Group | null>((resolve) => {
		if (typeof window === 'undefined') return resolve(null);
		getLoader().load(
			modelUrl(path),
			(gltf) => {
				gltf.scene.traverse((o) => {
					const m = o as THREE.Mesh;
					if (!m.isMesh) return;
					m.castShadow = true;
					m.receiveShadow = true;
					// shared by every clone: the stage's disposers must leave them alone
					const mats = Array.isArray(m.material) ? m.material : [m.material];
					for (const mat of mats) mat.userData.shared = true;
					m.geometry.userData.keep = true;
				});
				resolve(gltf.scene);
			},
			undefined,
			() => resolve(null)
		);
	});
	cache.set(path, p);
	return p;
}

export type SwapOptions = {
	/** Where the model goes (default: the group itself). */
	into?: THREE.Object3D;
	/** The code meshes the model stands for (default: every mesh under `into`). */
	replaces?: (o: THREE.Object3D) => boolean;
	/** Called once the model is in. */
	done?: (model: THREE.Object3D) => void;
};

/** Put the glb at `path` in place of `group`'s code meshes once it loads; returns `group` at once. */
export function swapGlb<T extends THREE.Object3D>(group: T, path: string, opts: SwapOptions = {}): T {
	const into = opts.into ?? group;
	const replaces = opts.replaces ?? ((o: THREE.Object3D) => (o as THREE.Mesh).isMesh === true);
	void loadGlb(path).then((scene) => {
		if (!scene) return;
		const hide: THREE.Object3D[] = [];
		into.traverse((o) => {
			if (o !== into && replaces(o)) hide.push(o);
		});
		for (const o of hide) o.visible = false;
		const model = scene.clone(true);
		model.name = `glb:${path}`;
		into.add(model);
		opts.done?.(model);
	});
	return group;
}

/**
 * A whole Blender building or monument set down on a stage: an empty group at (x, y, z) that the glb
 * fills when it arrives. `era` shows it only in those years, as the stage's own era layers do.
 */
export function placeGlb(parent: THREE.Object3D, path: string, x: number, y: number, z: number, o: { yaw?: number; scale?: number; era?: { from?: number; to?: number } } = {}): THREE.Group {
	const g = new THREE.Group();
	g.name = `place:${path}`;
	g.position.set(x, y, z);
	g.rotation.y = o.yaw ?? 0;
	g.scale.setScalar(o.scale ?? 1);
	if (o.era) g.userData.era = o.era;
	parent.add(g);
	void loadGlb(path).then((scene) => {
		if (scene) g.add(scene.clone(true));
	});
	return g;
}
