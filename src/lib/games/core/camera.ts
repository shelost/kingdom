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

/* ------------------------------------------------------------------ a shot that holds a set of points */

/** Where a camera stands and looks: an orbit's turn, tilt and distance round `at`. */
export type Shot = { yaw: number; pitch: number; dist: number; at: THREE.Vector3 };

export type FitOpts = {
	/** The camera's vertical field of view in degrees, and the canvas in CSS pixels (`ctx.view()`). */
	fov: number;
	w: number;
	h: number;
	/** The turn and tilt to look from: an orbit's own angles. */
	yaw: number;
	pitch: number;
	/** Where to begin looking: the middle of what is played on. */
	around: THREE.Vector3;
	/** Pixels the HUD keeps at the top, at the foot and at each side. */
	top?: number;
	foot?: number;
	side?: number;
	/** The nearest and the farthest to stand, in metres. */
	min?: number;
	max?: number;
	/** Count only the first `n` points (so one scratch array can serve every shot). */
	n?: number;
};

const probe = new THREE.PerspectiveCamera();
const fitV = new THREE.Vector3();
const fitDir = new THREE.Vector3();
const fitUp = new THREE.Vector3();
const fitAim = new THREE.Vector3();

/**
 * The nearest a camera can stand, at a given turn and tilt, with every point inside the part of the
 * frame the HUD leaves free, and where it must look for them to sit in the middle of that part.
 * For a game played on a table: the whole board seen, and as large as the screen allows, on a wide
 * monitor and on a phone held either way. Ask again when the canvas changes shape.
 */
export function fitShot(points: readonly THREE.Vector3[], o: FitOpts): Shot {
	const n = Math.min(points.length, o.n ?? points.length);
	probe.fov = o.fov;
	probe.aspect = o.w / o.h;
	probe.near = 0.05;
	probe.far = 400;
	probe.updateProjectionMatrix();
	const half = Math.tan(THREE.MathUtils.degToRad(o.fov / 2));
	const top = 1 - (2 * (o.top ?? 0)) / o.h;
	const foot = -1 + (2 * (o.foot ?? 0)) / o.h;
	const edge = 1 - (2 * (o.side ?? 0)) / o.w;
	fitDir.set(Math.sin(o.yaw) * Math.cos(o.pitch), Math.sin(o.pitch), Math.cos(o.yaw) * Math.cos(o.pitch));
	// the way "up the screen" lies in the world: the aim slides along it to centre what must be seen
	fitUp.set(-Math.sin(o.yaw) * Math.sin(o.pitch), Math.cos(o.pitch), -Math.cos(o.yaw) * Math.sin(o.pitch));
	let lowX = 0;
	let highX = 0;
	let lowY = 0;
	let highY = 0;
	let behind = false;
	const measure = (d: number) => {
		probe.position.copy(fitAim).addScaledVector(fitDir, d);
		probe.lookAt(fitAim);
		probe.updateMatrixWorld();
		lowX = lowY = Infinity;
		highX = highY = -Infinity;
		behind = false;
		for (let i = 0; i < n; i++) {
			fitV.copy(points[i]).project(probe);
			if (fitV.z > 1) behind = true;
			lowX = Math.min(lowX, fitV.x);
			highX = Math.max(highX, fitV.x);
			lowY = Math.min(lowY, fitV.y);
			highY = Math.max(highY, fitV.y);
		}
	};
	const ok = (d: number) => {
		fitAim.copy(o.around);
		for (let i = 0; i < 5; i++) {
			measure(d);
			if (behind) return false;
			fitAim.addScaledVector(fitUp, ((lowY + highY) / 2 - (top + foot) / 2) * d * half);
		}
		measure(d);
		return !behind && highX <= edge && lowX >= -edge && highY <= top && lowY >= foot;
	};
	let lo = o.min ?? 0.9;
	let hi = o.max ?? 18;
	for (let i = 0; i < 22; i++) {
		const mid = (lo + hi) / 2;
		if (ok(mid)) hi = mid;
		else lo = mid;
	}
	ok(hi);
	return { yaw: o.yaw, pitch: o.pitch, dist: hi, at: fitAim.clone() };
}
