import * as THREE from 'three';
import type { Input } from './input';

/**
 * A third-person camera that every roaming game shares: it circles what it follows, comes close
 * enough to read a face and pulls back far enough to see a whole fortress, and can be thrown to a
 * new place in one frame for instant travel.
 */

export type OrbitOpts = {
	yaw?: number;
	pitch?: number;
	dist?: number;
	/** Nearest and farthest the wheel reaches, in metres. */
	min?: number;
	max?: number;
	/** Lowest and highest tilt, in radians above level. */
	low?: number;
	high?: number;
	/** How far above the followed point the camera looks. */
	lift?: number;
	/** Seconds of lag on the follow; 0 is rigid. */
	lag?: number;
	/** Something solid between the eye and the target: return true to pull the camera in. */
	blocked?: (x: number, y: number, z: number) => boolean;
	/** The ground under the camera, so it never dips below. */
	floor?: (x: number, z: number) => number;
};

export type Orbit = {
	yaw: number;
	pitch: number;
	/** Where the wheel has asked it to be. */
	dist: number;
	/** Where it is this frame. */
	readonly now: number;
	readonly target: THREE.Vector3;
	min: number;
	max: number;
	/** Read the drag and the wheel, then place the camera around `at`. */
	update(dt: number, at: THREE.Vector3, input?: Input | null): void;
	/** Cut straight to a place: no glide. */
	jump(at: THREE.Vector3, yaw?: number, pitch?: number, dist?: number): void;
	/** The flat direction the camera faces, for moving a walker by the stick. */
	forward(out?: THREE.Vector3): THREE.Vector3;
};

export function makeOrbit(camera: THREE.PerspectiveCamera, o: OrbitOpts = {}): Orbit {
	const target = new THREE.Vector3();
	const want = new THREE.Vector3();
	const dir = new THREE.Vector3();
	let now = o.dist ?? 5;
	let first = true;
	const lift = o.lift ?? 1.4;
	const lag = o.lag ?? 0.08;

	const orbit: Orbit = {
		yaw: o.yaw ?? 0,
		pitch: o.pitch ?? 0.25,
		dist: o.dist ?? 5,
		min: o.min ?? 1.2,
		max: o.max ?? 60,
		get now() {
			return now;
		},
		target,
		update(dt, at, input) {
			if (input) {
				orbit.yaw -= input.look.dx * 0.0042;
				orbit.pitch = Math.max(o.low ?? -0.45, Math.min(o.high ?? 1.45, orbit.pitch + input.look.dy * 0.0034));
				orbit.dist = Math.max(orbit.min, Math.min(orbit.max, orbit.dist * input.zoom));
			}
			want.set(at.x, at.y + lift * Math.min(1, 0.6 + now / 8), at.z);
			if (first || lag <= 0) target.copy(want);
			else target.lerp(want, Math.min(1, dt / lag));
			first = false;
			now += (orbit.dist - now) * Math.min(1, dt * 9);
			dir.set(Math.sin(orbit.yaw) * Math.cos(orbit.pitch), Math.sin(orbit.pitch), Math.cos(orbit.yaw) * Math.cos(orbit.pitch));
			let d = now;
			if (o.blocked) {
				// walk out from the target and stop at the first thing in the way
				const steps = 18;
				for (let i = 1; i <= steps; i++) {
					const k = (i / steps) * now;
					if (o.blocked(target.x + dir.x * k, target.y + dir.y * k, target.z + dir.z * k)) {
						d = Math.max(0.35, k - now / steps);
						break;
					}
				}
			}
			camera.position.copy(target).addScaledVector(dir, d);
			if (o.floor) {
				const g = o.floor(camera.position.x, camera.position.z) + 0.25;
				if (camera.position.y < g) camera.position.y = g;
			}
			camera.lookAt(target);
			// far out, the near plane moves away too, so the depth buffer holds a whole valley
			const near = Math.max(0.1, Math.min(4, d * 0.02));
			if (Math.abs(camera.near - near) > near * 0.2) {
				camera.near = near;
				camera.updateProjectionMatrix();
			}
		},
		jump(at, yaw, pitch, dist) {
			if (yaw !== undefined) orbit.yaw = yaw;
			if (pitch !== undefined) orbit.pitch = pitch;
			if (dist !== undefined) {
				orbit.dist = Math.max(orbit.min, Math.min(orbit.max, dist));
				now = orbit.dist;
			}
			target.set(at.x, at.y + lift, at.z);
			first = true;
		},
		forward(out = new THREE.Vector3()) {
			return out.set(-Math.sin(orbit.yaw), 0, -Math.cos(orbit.yaw));
		}
	};
	return orbit;
}

/** Turn a stick into a world direction on the ground, by the way a camera faces. `yaw` is the orbit's. */
export function stickToWorld(x: number, y: number, yaw: number, out = new THREE.Vector3()): THREE.Vector3 {
	const fx = -Math.sin(yaw);
	const fz = -Math.cos(yaw);
	return out.set(fx * y - fz * x, 0, fz * y + fx * x);
}
