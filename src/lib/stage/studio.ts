import * as THREE from 'three';

/**
 * A photographer's tent for gallery sites, rendered once into the reflection map.
 *
 * Polished gold has no colour of its own to show: it is a mirror, and it only reads as gold when it
 * has something to mirror. A painted sky gives it one flat tone. This room gives it what a jeweller's
 * table does: one broad soft light overhead, a warm strip on the key side, a cooler strip opposite,
 * and dim walls and a dark floor between them, so every curve carries a bright band beside a deep one.
 */
export function studioRoom(): { scene: THREE.Scene; dispose(): void } {
	const scene = new THREE.Scene();
	const geo = new THREE.BoxGeometry(1, 1, 1);
	const mats: THREE.Material[] = [];

	/** A flat emitter: `gain` is how many times brighter than white paper it is. */
	const slab = (color: string, gain: number, at: [number, number, number], size: [number, number, number], side: THREE.Side = THREE.FrontSide): void => {
		const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(gain), side, toneMapped: false });
		mats.push(mat);
		const mesh = new THREE.Mesh(geo, mat);
		mesh.position.set(...at);
		mesh.scale.set(...size);
		scene.add(mesh);
	};

	// the tent: pale warm walls seen from inside, so a sheet facing any way has light to mirror,
	// and a darker floor for the undersides to fall into
	slab('#d9d0c2', 0.8, [0, 5, 0], [22, 12, 22], THREE.BackSide);
	slab('#6a5c4a', 0.8, [0, -0.95, 0], [21.8, 0.1, 21.8]);
	// the overhead softbox, the main light of every highlight
	slab('#fff3e0', 9, [0, 10.9, 1], [12, 0.1, 9]);
	// key strip, front left and warm; fill strip, right and cool
	slab('#ffe6c0', 7, [-10.9, 5.2, 3], [0.1, 6, 6]);
	slab('#dbe6ff', 4, [10.9, 4.6, -1], [0.1, 5, 7]);
	// a broad front card behind the camera: a face turned to the viewer mirrors this
	slab('#fff4e2', 1.7, [0, 4, 10.9], [15, 6, 0.1]);
	// a warm kicker along the back wall to rim the far edges
	slab('#ffd9a8', 4.5, [0, 6.5, -10.9], [14, 2.2, 0.1]);
	// two dark flags low at the sides: without something dark to mirror, gold goes flat yellow
	slab('#15120e', 1, [-10.8, 1.2, -5], [0.1, 3.4, 6]);
	slab('#15120e', 1, [10.8, 1.2, 5.5], [0.1, 3.4, 5]);

	return {
		scene,
		dispose() {
			geo.dispose();
			for (const m of mats) m.dispose();
		}
	};
}
