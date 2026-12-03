import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * The four yut sticks: half-round billets, pale on the flat belly and dark on the round back.
 * Nothing here is physics. The throw is decided before it leaves the hand; each stick is then
 * flown along an arc, tumbling, so that it comes down on the face it was given, takes one small
 * bounce and lies still. They are kept in the mat's own space (the playing surface is y = 0).
 */

export const STICK = { len: 0.28, r: 0.032 };

export type TossOpts = {
	/** Where the throwing hand is now, in world space: followed until the sticks leave it. */
	hand(out: THREE.Vector3): THREE.Vector3;
	/** Seconds from now until they leave the hand. */
	release: number;
	/** How each stick must land: true for flat side up. */
	flats: readonly boolean[];
	rand(): number;
	/** One stick has struck the mat. */
	onLand?(index: number): void;
	/** All four lie still. */
	onSettled?(): void;
};

export type Sticks = {
	group: THREE.Group;
	/** Lay the four side by side at a place, at once. */
	lay(x: number, z: number): void;
	/** Carry them to a place in a low arc and lay them side by side. */
	gather(x: number, z: number, seconds?: number, done?: () => void): void;
	toss(o: TossOpts): void;
	/** True from a toss until the last stick is still. */
	readonly busy: boolean;
	/** What they show: true for each stick lying flat side up. */
	readonly faces: boolean[];
	update(dt: number): void;
	dispose(): void;
};

type Mode = 'rest' | 'hand' | 'fly' | 'bounce' | 'carry';

type Stick = {
	holder: THREE.Group;
	flat: boolean;
	mode: Mode;
	t: number;
	dur: number;
	/** Where it is and how it lies when nothing moves it. */
	pos: THREE.Vector3;
	yaw: number;
	roll: number;
	/** The leg it is on: from, to, and the spin still to shed. */
	p0: THREE.Vector3;
	p1: THREE.Vector3;
	yaw0: number;
	yaw1: number;
	roll0: number;
	apex: number;
	flips: number;
	rolls: number;
	wobble: number;
	slide: THREE.Vector3;
};

const TAU = Math.PI * 2;
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const X = new THREE.Vector3(1, 0, 0);

/** How high the stick's flat face sits when it rests on the mat rolled by `roll` (0 is flat side up). */
function restY(roll: number): number {
	const a = Math.abs(Math.atan2(Math.sin(roll), Math.cos(roll)));
	return a <= Math.PI / 2 ? STICK.r : STICK.r * Math.sin(a);
}

function stickGeometry(): THREE.BufferGeometry {
	const { len, r } = STICK;
	const paint = (g: THREE.BufferGeometry, hex: string) => {
		const c = new THREE.Color(hex);
		const n = g.attributes.position.count;
		const a = new Float32Array(n * 3);
		for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
		g.setAttribute('color', new THREE.BufferAttribute(a, 3));
		return g;
	};
	// the cylinder stands on y with its round half toward -z: lay it along x with the round half down
	const round = new THREE.CylinderGeometry(r, r, len, 14, 1, false, Math.PI / 2, Math.PI);
	round.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
	const flat = new THREE.PlaneGeometry(len, r * 2).rotateX(-Math.PI / 2);
	// three scorched bands across the belly, so the pale face reads as a face and not as a gap
	const band = (x: number) => paint(new THREE.PlaneGeometry(len * 0.035, r * 1.5).rotateX(-Math.PI / 2).translate(x, 0.0006, 0), '#6a4526');
	const parts = [paint(round, '#553521'), paint(flat, '#f0e2bd'), band(-len * 0.12), band(0), band(len * 0.12)];
	const merged = mergeGeometries(parts, false)!;
	for (const p of parts) p.dispose();
	return merged;
}

export function makeSticks(parent: THREE.Object3D): Sticks {
	const group = new THREE.Group();
	group.name = 'sticks';
	parent.add(group);
	const geo = stickGeometry();
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });

	const sticks: Stick[] = [];
	for (let i = 0; i < 4; i++) {
		const holder = new THREE.Group();
		const mesh = new THREE.Mesh(geo, mat);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		holder.add(mesh);
		group.add(holder);
		sticks.push({
			holder,
			flat: i % 2 === 0,
			mode: 'rest',
			t: 0,
			dur: 0,
			pos: new THREE.Vector3(),
			yaw: 0,
			roll: i % 2 === 0 ? 0 : Math.PI,
			p0: new THREE.Vector3(),
			p1: new THREE.Vector3(),
			yaw0: 0,
			yaw1: 0,
			roll0: 0,
			apex: 0,
			flips: 0,
			rolls: 0,
			wobble: 0,
			slide: new THREE.Vector3()
		});
	}

	const qa = new THREE.Quaternion();
	const qb = new THREE.Quaternion();
	const hand = new THREE.Vector3();
	const v = new THREE.Vector3();
	let toss: TossOpts | null = null;
	let tossT = 0;
	let busy = false;
	let carryDone: (() => void) | null = null;

	/** Place a stick: turned about the upright, tipped end over end, rolled about its own length. */
	const pose = (s: Stick, x: number, y: number, z: number, yaw: number, flip: number, roll: number) => {
		s.holder.position.set(x, y, z);
		s.holder.quaternion.setFromAxisAngle(Y, yaw);
		if (flip) s.holder.quaternion.multiply(qa.setFromAxisAngle(Z, flip));
		s.holder.quaternion.multiply(qb.setFromAxisAngle(X, roll));
	};
	const rest = (s: Stick) => {
		s.mode = 'rest';
		pose(s, s.pos.x, restY(s.roll), s.pos.z, s.yaw, 0, s.roll);
	};
	/** The place of stick `i` in a bundle laid at (x, z): side by side, a finger apart. */
	const slot = (i: number, x: number, z: number, out: THREE.Vector3) => out.set(x + ((i * 7) % 3) * 0.012 - 0.012, 0, z + (i - 1.5) * (STICK.r * 2 + 0.006));

	const sticksApi: Sticks = {
		group,
		lay(x, z) {
			sticks.forEach((s, i) => {
				slot(i, x, z, s.pos);
				s.yaw = (i % 2 ? 0.05 : -0.04) + (i === 3 ? 0.03 : 0);
				rest(s);
			});
		},
		gather(x, z, seconds = 0.4, done) {
			carryDone = done ?? null;
			sticks.forEach((s, i) => {
				s.mode = 'carry';
				s.t = -i * 0.035;
				s.dur = seconds;
				s.p0.copy(s.pos);
				slot(i, x, z, s.p1);
				s.yaw0 = s.yaw;
				s.yaw1 = (i % 2 ? 0.05 : -0.04) + (i === 3 ? 0.03 : 0);
				// turn the short way round
				s.yaw0 = s.yaw1 + Math.atan2(Math.sin(s.yaw0 - s.yaw1), Math.cos(s.yaw0 - s.yaw1));
				s.apex = 0.1 + i * 0.012;
			});
		},
		toss(o) {
			toss = o;
			tossT = 0;
			busy = true;
			carryDone = null;
			// one wedge of the board each, between the roads, so no stick lies on a station
			const wedges = [0, 1, 2, 3].map((i) => ({ i, k: o.rand() })).sort((a, b) => a.k - b.k);
			sticks.forEach((s, i) => {
				s.mode = 'hand';
				s.t = 0;
				s.p0.copy(s.pos);
				s.yaw0 = s.yaw;
				s.roll0 = s.roll;
				s.flat = !!o.flats[i];
				const a = wedges[i].i * (Math.PI / 2) + (o.rand() - 0.5) * 0.4;
				const rho = 0.4 + o.rand() * 0.1;
				s.p1.set(Math.cos(a) * rho, 0, Math.sin(a) * rho);
				s.yaw1 = o.rand() * TAU;
				s.dur = 0.62 + o.rand() * 0.16;
				s.apex = 0.72 + o.rand() * 0.3;
				s.flips = 1 + Math.floor(o.rand() * 2);
				s.rolls = 2 + Math.floor(o.rand() * 3);
				s.wobble = (o.rand() - 0.5) * 0.7;
			});
		},
		get busy() {
			return busy;
		},
		get faces() {
			return sticks.map((s) => s.flat);
		},
		update(dt) {
			if (toss) tossT += dt;
			let carrying = false;
			for (let i = 0; i < sticks.length; i++) {
				const s = sticks[i];
				if (s.mode === 'rest') continue;
				s.t += dt;
				if (s.mode === 'hand' && toss) {
					// up into the fist, and with it until it opens
					group.worldToLocal(toss.hand(hand));
					const k = Math.min(1, tossT / Math.min(0.2, toss.release * 0.6));
					const e = k * k * (3 - 2 * k);
					v.set(hand.x + (i - 1.5) * 0.014, hand.y + 0.01, hand.z).sub(s.p0).multiplyScalar(e).add(s.p0);
					pose(s, v.x, Math.max(v.y, restY(s.roll0) * (1 - e)), v.z, s.yaw0, 0.5 * e, s.roll0);
					if (tossT >= toss.release) {
						s.mode = 'fly';
						s.t = 0;
						s.p0.copy(s.holder.position);
					}
				} else if (s.mode === 'fly') {
					const k = Math.min(1, s.t / s.dur);
					const roll1 = s.flat ? 0 : Math.PI;
					const left = Math.pow(1 - k, 1.25);
					const flip = 0.5 * (1 - k) + s.flips * TAU * left;
					const roll = roll1 + (s.roll0 - roll1) * (1 - k) + s.rolls * TAU * left;
					const yaw = s.yaw0 + (s.yaw1 - s.yaw0) * k;
					const end = restY(roll1);
					let y = s.p0.y + (end - s.p0.y) * k + s.apex * 4 * k * (1 - k);
					// an end must not dip through the mat as it comes round
					y = Math.max(y, end + Math.abs(Math.sin(flip)) * STICK.len * 0.5 * Math.min(1, k * 3));
					pose(s, s.p0.x + (s.p1.x - s.p0.x) * k, y, s.p0.z + (s.p1.z - s.p0.z) * k, yaw, flip, roll);
					if (k >= 1) {
						s.mode = 'bounce';
						s.t = 0;
						s.dur = 0.3;
						s.roll = roll1;
						s.yaw = s.yaw1;
						s.slide.set(s.p1.x - s.p0.x, 0, s.p1.z - s.p0.z).normalize().multiplyScalar(0.035);
						s.pos.copy(s.p1);
						toss?.onLand?.(i);
					}
				} else if (s.mode === 'bounce') {
					const k = Math.min(1, s.t / s.dur);
					const damp = 1 - k;
					const roll = s.roll + s.wobble * Math.sin(k * Math.PI * 3) * damp;
					const e = 1 - damp * damp;
					pose(s, s.pos.x + s.slide.x * e, restY(roll) + 0.05 * Math.sin(k * Math.PI) * damp, s.pos.z + s.slide.z * e, s.yaw + s.wobble * 0.25 * e, 0, roll);
					if (k >= 1) {
						s.pos.x += s.slide.x;
						s.pos.z += s.slide.z;
						s.yaw += s.wobble * 0.25;
						rest(s);
					}
				} else if (s.mode === 'carry') {
					carrying = true;
					const k = Math.max(0, Math.min(1, s.t / s.dur));
					const e = k * k * (3 - 2 * k);
					pose(s, s.p0.x + (s.p1.x - s.p0.x) * e, restY(s.roll) + s.apex * Math.sin(k * Math.PI), s.p0.z + (s.p1.z - s.p0.z) * e, s.yaw0 + (s.yaw1 - s.yaw0) * e, 0, s.roll);
					if (k >= 1) {
						s.pos.copy(s.p1);
						s.yaw = s.yaw1;
						rest(s);
					}
				}
			}
			if (toss && busy && !sticks.some((s) => s.mode !== 'rest')) {
				const done = toss.onSettled;
				toss = null;
				busy = false;
				done?.();
			} else if (carryDone && carrying && !sticks.some((s) => s.mode === 'carry')) {
				const done = carryDone;
				carryDone = null;
				done();
			}
		},
		dispose() {
			geo.dispose();
			mat.dispose();
			group.removeFromParent();
		}
	};
	return sticksApi;
}
