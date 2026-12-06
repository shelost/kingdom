import * as THREE from 'three';
import { at, box, stoneLantern } from './kit';
import type { HallGrounds } from './hall';

/**
 * The forecourt shared by every hall: a paved walk from the steps, stone lanterns, an avenue of pines.
 * Each hall then shows what it holds outside its doors (hallGrounds below).
 */
export function forecourt(o: HallGrounds, opts: { walk?: number; trees?: boolean } = {}): void {
	const { b, forest, foot } = o;
	const front = foot.z1 + 2.8;
	const len = opts.walk ?? 22;
	box(b, 'paving', at(0, 0.02, front + len / 2), 0, 0, 0, 5, 0.04, len);
	for (const s of [-1, 1]) {
		stoneLantern(b, s * 3.6, 0, front + 6);
		stoneLantern(b, s * 3.6, 0, front + 15);
	}
	if (opts.trees === false) return;
	// pines down both sides of the court and along the building's flanks
	for (let i = 0; i < 5; i++) for (const s of [-1, 1]) forest.add('pine', s * (9 + (i % 2) * 1.5), 0, front + 3 + i * 5, 7 + (i % 3));
	const sideX = Math.max(-foot.x0, foot.x1) + 6;
	for (let z = foot.z1 - 4; z > foot.z0; z -= 9) for (const s of [-1, 1]) forest.add(z % 2 ? 'zelkova' : 'pine', s * sideX, 0, z, 9 + ((z * 7) % 3));
}

/** Stand an object with its foot on `y` and its middle over (x, z). */
export function seat(obj: THREE.Object3D, x: number, y: number, z: number): THREE.Object3D {
	obj.updateMatrixWorld(true);
	const bb = new THREE.Box3().setFromObject(obj);
	const c = bb.getCenter(new THREE.Vector3());
	obj.position.x += x - c.x;
	obj.position.z += z - c.z;
	obj.position.y += y - bb.min.y;
	obj.traverse((m) => {
		if ((m as THREE.Mesh).isMesh) m.castShadow = true;
	});
	return obj;
}

/** A white plinth, its top `h` above the ground. */
export function plinth(o: HallGrounds, x: number, z: number, w: number, h: number, d = w): void {
	box(o.b, 'stone', at(x, 0, z), 0, h / 2, 0, w, h, d, { bevel: 0.05 });
	box(o.b, 'stone', at(x, 0, z), 0, h + 0.04, 0, w + 0.16, 0.08, d + 0.16, { bevel: 0.02 });
}
