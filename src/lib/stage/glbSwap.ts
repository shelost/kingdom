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

let recording: Promise<unknown>[] | null = null;

/** Run `build` and return the glb loads it asked for, so a caller that draws once can wait for them. */
export function loadsDuring(build: () => void): Promise<unknown>[] {
	const outer = recording;
	const mine: Promise<unknown>[] = [];
	recording = mine;
	try {
		build();
	} finally {
		recording = outer;
	}
	return mine;
}

/** The glb at `path` (a `/models/...` path), fetched once; null if it cannot be had. */
export function loadGlb(path: string): Promise<THREE.Group | null> {
	let p = cache.get(path);
	if (p) {
		recording?.push(p);
		return p;
	}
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
	recording?.push(p);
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

export type GroundGlbOptions = {
	/** Code objects the glb stands in for, beside the ground mesh itself: hidden once it is in. */
	hides?: THREE.Object3D[];
	/**
	 * The era ranges the glb's nodes carry (glTF extras.era). The stage finds its era layers once, when
	 * it is assembled, so a group per range is made now and each dated node is moved into its range's
	 * group when the glb arrives.
	 */
	eras?: { from?: number; to?: number }[];
	/** Keep the glb's water nodes (userData.water): by default they hide, and the stage's own water stays. */
	keepWater?: boolean;
};

/**
 * A site's baked ground (scripts/blender/manifest/scenes.json): the glb is in the stage's own metres, so
 * it goes in at the origin. Until it arrives, and if it never does, the code ground `code` shows; once it
 * is in, `code` and `hides` are hidden. The code ground keeps its sampler (the walk's physics read it).
 */
export function groundGlb(root: THREE.Object3D, code: THREE.Object3D, path: string, o: GroundGlbOptions = {}): THREE.Group {
	const g = new THREE.Group();
	g.name = `ground:${path}`;
	root.add(g);
	const slots = (o.eras ?? []).map((range) => {
		const s = new THREE.Group();
		s.name = `ground-era:${range.from ?? ''}-${range.to ?? ''}`;
		s.userData.era = range;
		root.add(s);
		return { range, s };
	});
	void loadGlb(path).then((scene) => {
		if (!scene) return;
		const model = scene.clone(true);
		model.name = `glb:${path}`;
		g.add(model);
		const dated: THREE.Object3D[] = [];
		model.traverse((n) => {
			// ground takes shadows and casts none, as the code ground does
			n.castShadow = false;
			if (n.userData.water && !o.keepWater) n.visible = false;
			if (n.userData.era) dated.push(n);
		});
		for (const n of dated) {
			const r = n.userData.era as { from?: number; to?: number };
			const slot = slots.find((x) => x.range.from === r.from && x.range.to === r.to);
			if (slot) slot.s.attach(n);
		}
		code.visible = false;
		for (const h of o.hides ?? []) h.visible = false;
	});
	return g;
}

/**
 * A Blender piece repeated many times (a wall bay along a run, a house in a ward): one InstancedMesh per
 * part of the glb, each instance at a matrix of `at` (the piece's origin in `parent`'s frame). `code` is
 * what it stands in for: it shows until the glb arrives, stays if it never does, and is hidden once it is in.
 */
export function instanceGlb(parent: THREE.Object3D, path: string, at: THREE.Matrix4[], o: { code?: THREE.Object3D; name?: string } = {}): THREE.Group {
	const g = new THREE.Group();
	g.name = o.name ?? `instances:${path}`;
	parent.add(g);
	if (!at.length) return g;
	void loadGlb(path).then((scene) => {
		if (!scene) return;
		scene.updateMatrixWorld(true);
		const tmp = new THREE.Matrix4();
		scene.traverse((n) => {
			const part = n as THREE.Mesh;
			if (!part.isMesh) return;
			const inst = new THREE.InstancedMesh(part.geometry, part.material, at.length);
			at.forEach((m, i) => inst.setMatrixAt(i, tmp.multiplyMatrices(m, part.matrixWorld)));
			inst.castShadow = true;
			inst.receiveShadow = true;
			inst.computeBoundingSphere();
			inst.name = `glb:${path}`;
			g.add(inst);
		});
		if (o.code) o.code.visible = false;
	});
	return g;
}
