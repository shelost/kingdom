import * as THREE from 'three';

/**
 * Things that hang and follow: hair, sleeves, sash tails, the basket. Each is a bone with a tip;
 * the tip is carried by its own momentum, pulled back toward where the bone would rest, pulled down
 * by its weight and pushed by the wind, and the bone is turned to point at it.
 */

export type SpringSpec = {
	bone: THREE.Bone;
	/** The far end of the bone, in the bone's own space, at rest. */
	tip: THREE.Vector3;
	/** How hard it returns to rest. */
	stiff: number;
	/** How much of its speed it loses each step (0..1). */
	drag: number;
	/** How heavily it hangs. */
	weight: number;
	/** How much wind it catches. */
	sail: number;
};

type Spring = SpringSpec & {
	rest: THREE.Quaternion;
	axis: THREE.Vector3;
	length: number;
	cur: THREE.Vector3;
	prev: THREE.Vector3;
	phase: number;
};

const origin = new THREE.Vector3();
const restDir = new THREE.Vector3();
const next = new THREE.Vector3();
const to = new THREE.Vector3();
const m = new THREE.Matrix4();
const mr = new THREE.Matrix4();
const q = new THREE.Quaternion();
const scale = new THREE.Vector3();

export class Springs {
	private list: Spring[];

	/** Parents must come before their children. */
	constructor(specs: SpringSpec[]) {
		this.list = specs.map((s, i) => ({
			...s,
			rest: s.bone.quaternion.clone(),
			axis: s.tip.clone().normalize(),
			length: s.tip.length(),
			cur: new THREE.Vector3(),
			prev: new THREE.Vector3(),
			phase: i * 1.7
		}));
		this.settle();
	}

	/** Put every tip where it rests, with no speed. */
	settle(): void {
		for (const s of this.list) {
			s.bone.quaternion.copy(s.rest);
			s.bone.updateWorldMatrix(true, false);
			s.cur.copy(s.tip).applyMatrix4(s.bone.matrixWorld);
			s.prev.copy(s.cur);
		}
	}

	/** One step. `wind` is in the world; `t` only stirs each spring a little differently. */
	update(dt: number, wind: THREE.Vector3, t: number): void {
		const h = Math.min(dt, 1 / 30);
		if (h <= 0) return;
		for (const s of this.list) {
			const parent = s.bone.parent as THREE.Object3D;
			origin.copy(s.bone.position).applyMatrix4(parent.matrixWorld);
			parent.matrixWorld.decompose(to, q, scale);
			const len = s.length * scale.y;
			restDir.copy(s.axis).applyQuaternion(s.rest).applyQuaternion(q);
			const gust = 1 + 0.35 * Math.sin(t * (2.1 + (s.phase % 1.3)) + s.phase);
			// what it was doing, less what the air takes, plus the pulls on it
			to.subVectors(s.cur, s.prev).multiplyScalar(1 - s.drag);
			next.copy(s.cur)
				.add(to)
				.addScaledVector(restDir, s.stiff * h)
				.addScaledVector(wind, s.sail * gust * h);
			next.y -= s.weight * h;
			// the bone keeps its length
			next.sub(origin).normalize().multiplyScalar(len).add(origin);
			s.prev.copy(s.cur);
			s.cur.copy(next);
			// turn the bone from its rest toward the tip
			mr.makeRotationFromQuaternion(s.rest);
			m.multiplyMatrices(parent.matrixWorld, mr.setPosition(s.bone.position)).invert();
			to.copy(next).applyMatrix4(m).normalize();
			s.bone.quaternion.setFromUnitVectors(s.axis, to).premultiply(s.rest);
			s.bone.updateMatrix();
			s.bone.matrixWorld.multiplyMatrices(parent.matrixWorld, s.bone.matrix);
		}
	}
}
