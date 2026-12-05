import * as THREE from 'three';

/**
 * Poses and loops for the sculpt of Hallakgungi, made by hand as curves of time on its 22 bones.
 *
 * Every turn is given in figure space (x his left, y up, z forward), at the bone, in the frame its
 * parent has carried it to: so `thigh_l: [-0.5, 0, 0]` swings the left thigh forward whatever the
 * hips are doing. Signs, for a bone that hangs down: −x swings it forward, +x back; +z moves a
 * left limb out to his left (−z for a right one). For the spine and the head, +x bends forward.
 *
 * His right hand holds the flower from the field in every pose; the left one is the free hand.
 */

export type Turn = [number, number, number];
export type Pose = {
	bones: Record<string, Turn>;
	/** The whole figure: lifted or lowered (m), moved forward, and turned about the vertical. */
	root: { y: number; z: number; yaw: number };
	/** How much the head may still turn toward the camera (0 in a run, 1 standing). */
	look: number;
};

export type MoveId = 'idle' | 'wave' | 'bow' | 'walk' | 'run' | 'jump' | 'kneel' | 'plant';

export const MOVE_LIST: { id: MoveId; en: string; ko: string }[] = [
	{ id: 'idle', en: 'Stand', ko: '서기' },
	{ id: 'wave', en: 'Wave', ko: '손 흔들기' },
	{ id: 'bow', en: 'Bow', ko: '인사' },
	{ id: 'walk', en: 'Walk', ko: '걷기' },
	{ id: 'run', en: 'Run', ko: '달리기' },
	{ id: 'jump', en: 'Jump', ko: '뛰기' },
	{ id: 'kneel', en: 'Kneel', ko: '무릎 꿇기' },
	{ id: 'plant', en: 'Plant', ko: '꽃 심기' }
];

const TAU = Math.PI * 2;
const ease = (x: number) => {
	const k = Math.min(1, Math.max(0, x));
	return k * k * (3 - 2 * k);
};
/** 0 → 1 over [a, b], eased. */
const ramp = (t: number, a: number, b: number) => ease((t - a) / (b - a));

function pose(): Pose {
	return { bones: {}, root: { y: 0, z: 0, yaw: 0 }, look: 1 };
}

/** The resting stance every pose starts from: arms slightly softened, his weight a little on one leg. */
function stand(t: number): Pose {
	const p = pose();
	const breath = Math.sin(t * 1.7);
	p.bones.spine_03 = [breath * 0.012, 0, 0];
	p.bones.spine_01 = [0, Math.sin(t * 0.37) * 0.015, 0];
	p.bones.upperarm_l = [breath * 0.01, 0, 0];
	p.root.y = breath * 0.002;
	return p;
}

/** A step cycle shared by the walk and the run: phase `s` in turns, `big` from 0 (walk) to 1 (run). */
function stride(s: number, big: number): Pose {
	const p = pose();
	const a = s * TAU;
	const swing = 0.42 + big * 0.35;
	const leg = (ph: number) => {
		const c = Math.cos(a + ph);
		// the knee bends as the leg comes through (sin > 0) and straightens to land
		const lift = Math.max(0, Math.sin(a + ph));
		return { thigh: -c * swing - lift * big * 0.3, calf: lift * (0.75 + big * 0.9) + 0.06, foot: -c * 0.12 + lift * 0.2 };
	};
	const L = leg(0);
	const R = leg(Math.PI);
	p.bones.thigh_l = [L.thigh, 0, 0];
	p.bones.calf_l = [L.calf, 0, 0];
	p.bones.foot_l = [L.foot, 0, 0];
	p.bones.thigh_r = [R.thigh, 0, 0];
	p.bones.calf_r = [R.calf, 0, 0];
	p.bones.foot_r = [R.foot, 0, 0];
	// the hips turn with the leading leg, the chest turns back against them
	p.bones.pelvis = [0, Math.cos(a) * (0.07 + big * 0.05), Math.sin(a) * 0.02];
	p.bones.spine_02 = [big * 0.12, -Math.cos(a) * (0.05 + big * 0.06), 0];
	p.bones.spine_03 = [big * 0.06, -Math.cos(a) * 0.04, 0];
	// arms against the legs; the run bends the free arm at the elbow; the flower hand stays near the chest
	p.bones.upperarm_l = [Math.cos(a) * (0.3 + big * 0.45), 0, 0.06];
	p.bones.lowerarm_l = [-0.12 - big * 1.15 - Math.max(0, Math.cos(a)) * big * 0.3, 0, 0];
	p.bones.upperarm_r = [-Math.cos(a) * (0.12 + big * 0.2), 0, 0];
	p.bones.lowerarm_r = [-big * 0.25, 0, 0];
	p.bones.neck_01 = [-big * 0.08, Math.cos(a) * 0.04, 0];
	// bob twice a stride: lowest as a foot lands, highest as the legs pass; the run leaves the ground
	const bob = Math.cos(2 * a);
	p.root.y = -0.012 - bob * (0.014 + big * 0.03) - big * 0.04;
	p.look = 1 - big;
	return p;
}

function wave(t: number): Pose {
	const p = stand(t);
	const up = ramp(t, 0, 0.45);
	const w = Math.sin((t - 0.45) * 7.5) * up;
	// the arm out at the shoulder and the forearm up: a raised arm would drag the whole side of the po with it
	p.bones.upperarm_l = [-0.45 * up, 0, 1.25 * up];
	p.bones.lowerarm_l = [-0.35 * up, 0, 1.45 * up + w * 0.34];
	p.bones.hand_l = [0, 0, w * 0.18];
	p.bones.spine_03 = [0, 0, -0.05 * up];
	p.bones.neck_01 = [0, 0, 0.04 * up];
	p.bones.Head = [0, 0, 0.08 * up + Math.sin(t * 3.7) * 0.02 * up];
	return p;
}

function bow(t: number): Pose {
	const p = stand(t);
	// down, hold, up again, rest; every four seconds
	const s = t % 4;
	const k = ramp(s, 0.2, 1.0) * (1 - ramp(s, 2.0, 2.8));
	p.bones.pelvis = [0.18 * k, 0, 0];
	p.bones.spine_01 = [0.22 * k, 0, 0];
	p.bones.spine_02 = [0.2 * k, 0, 0];
	p.bones.spine_03 = [0.08 * k, 0, 0];
	p.bones.neck_01 = [0.12 * k, 0, 0];
	p.bones.Head = [0.1 * k, 0, 0];
	p.bones.thigh_l = [-0.18 * k, 0, 0];
	p.bones.thigh_r = [-0.18 * k, 0, 0];
	p.bones.upperarm_l = [-0.3 * k, 0, -0.1 * k];
	p.bones.lowerarm_l = [-0.35 * k, 0, -0.2 * k];
	p.root.z = -0.06 * k;
	p.look = 1 - k;
	return p;
}

function jump(t: number): Pose {
	const p = pose();
	const s = t % 1.7;
	// crouch, spring, fly, land, rise
	const crouch = ramp(s, 0, 0.32) * (1 - ramp(s, 0.32, 0.44)) + ramp(s, 1.0, 1.08) * (1 - ramp(s, 1.12, 1.45));
	const fly = s > 0.42 && s < 1.04 ? (s - 0.42) / 0.62 : -1;
	const air = fly >= 0 ? 4 * fly * (1 - fly) : 0;
	const tuck = fly >= 0 ? Math.sin(Math.PI * fly) : 0;
	const legs = crouch * 0.9 + tuck * 0.5;
	p.bones.thigh_l = [-legs, 0, 0.03];
	p.bones.thigh_r = [-legs, 0, -0.03];
	p.bones.calf_l = [legs * 1.7, 0, 0];
	p.bones.calf_r = [legs * 1.7, 0, 0];
	p.bones.foot_l = [-legs * 0.75 + tuck * 0.5, 0, 0];
	p.bones.foot_r = [-legs * 0.75 + tuck * 0.5, 0, 0];
	p.bones.spine_01 = [crouch * 0.3 - tuck * 0.05, 0, 0];
	p.bones.spine_02 = [crouch * 0.15, 0, 0];
	// arms back in the crouch, flung up in the air; the flower hand rises with him
	p.bones.upperarm_l = [crouch * 0.6 - tuck * 1.9, 0, 0.25 + tuck * 0.35];
	p.bones.lowerarm_l = [-0.2 - tuck * 0.4, 0, 0];
	p.bones.upperarm_r = [crouch * 0.4 - tuck * 1.1, 0, -0.15];
	p.bones.neck_01 = [-tuck * 0.15, 0, 0];
	p.bones.Head = [-tuck * 0.12, 0, 0];
	// how far the hips drop in the crouch: a bent leg is shorter
	p.root.y = -crouch * 0.2 - tuck * 0.06 + air * 0.38;
	p.look = 0.3;
	return p;
}

/** Down on his left knee, the right foot planted before him. */
function kneelPose(t: number, k: number): Pose {
	const p = stand(t);
	p.bones.thigh_r = [-1.42 * k, 0, -0.08 * k];
	p.bones.calf_r = [1.4 * k, 0, 0];
	p.bones.foot_r = [0.02 * k, 0, 0];
	p.bones.thigh_l = [-0.12 * k, 0, 0.05 * k];
	p.bones.calf_l = [1.5 * k, 0, 0];
	p.bones.foot_l = [0.6 * k, 0, 0];
	p.bones.pelvis = [0.04 * k, 0.1 * k, 0];
	p.bones.spine_01 = [-0.04 * k, -0.06 * k, 0];
	// the free hand rests on the raised knee
	p.bones.upperarm_l = [-0.55 * k, 0, 0.05 * k];
	p.bones.lowerarm_l = [-0.6 * k, 0, -0.35 * k];
	p.root.y = -0.4 * k;
	p.root.z = 0.08 * k;
	return p;
}

function kneel(t: number): Pose {
	return kneelPose(t, ramp(t, 0, 0.8));
}

/** The planting from the worm's-eye still: kneeling, leaning in, his right hand setting the flower in the earth. */
function plant(t: number): Pose {
	const k = ramp(t, 0, 0.8);
	const p = kneelPose(t, k);
	const reach = ramp(t, 0.6, 1.4) * (0.85 + Math.sin(t * 1.3) * 0.05);
	p.bones.spine_01 = [0.1 * reach, -0.06 * k, 0];
	p.bones.spine_02 = [0.22 * reach, 0.08 * reach, 0];
	p.bones.spine_03 = [0.12 * reach, 0.06 * reach, 0];
	p.bones.neck_01 = [0.18 * reach, 0, 0];
	p.bones.Head = [0.24 * reach, -0.1 * reach, 0.06 * reach];
	p.bones.clavicle_r = [-0.1 * reach, 0, 0];
	p.bones.upperarm_r = [-0.75 * reach, 0, 0.12 * reach];
	p.bones.lowerarm_r = [1.05 * reach, 0, 0.05 * reach];
	p.bones.hand_r = [0.4 * reach, 0, 0];
	p.look = 0.25;
	return p;
}

const CLIPS: Record<MoveId, (t: number) => Pose> = {
	idle: stand,
	wave,
	bow,
	walk: (t) => stride(t / 1.15, 0),
	run: (t) => stride(t / 0.68, 1),
	jump,
	kneel,
	plant
};

type Bone = { bone: THREE.Bone; rest: THREE.Quaternion; world: THREE.Quaternion; inv: THREE.Quaternion };

export type Mover = {
	readonly id: MoveId;
	play(id: MoveId): void;
	/** Pose the bones for the clock; returns the root's offset and how much the head may look about. */
	tick(t: number, dt: number): Pose['root'] & { look: number };
	/** Turn a bone further, in figure space, after the pose (the head's glance). */
	add(name: string, x: number, y: number, z: number): void;
};

/**
 * Drive a skeleton with the clips. `root` is the object the skeleton's rest is measured from: the
 * loaded model, standing in figure space.
 */
export function mover(skeleton: THREE.Skeleton, root: THREE.Object3D): Mover {
	root.updateWorldMatrix(true, true);
	const rootQ = root.getWorldQuaternion(new THREE.Quaternion()).invert();
	const bones = new Map<string, Bone>();
	for (const bone of skeleton.bones) {
		const world = rootQ.clone().multiply(bone.getWorldQuaternion(new THREE.Quaternion()));
		bones.set(bone.name, { bone, rest: bone.quaternion.clone(), world, inv: world.clone().invert() });
	}
	let id: MoveId = 'idle';
	let since = 0;
	let clock = 0;
	// the pose being left, frozen when a new clip starts, and faded out
	let from: Pose = stand(0);
	let fade = 1;
	let last: Pose = stand(0);
	const e = new THREE.Euler();
	const q = new THREE.Quaternion();
	const d = new THREE.Quaternion();
	const extra = new Map<string, Turn>();

	const blend = (a: Pose, b: Pose, k: number): Pose => {
		const out = pose();
		const names = new Set([...Object.keys(a.bones), ...Object.keys(b.bones)]);
		for (const n of names) {
			const x = a.bones[n] ?? [0, 0, 0];
			const y = b.bones[n] ?? [0, 0, 0];
			out.bones[n] = [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k];
		}
		out.root = { y: a.root.y + (b.root.y - a.root.y) * k, z: a.root.z + (b.root.z - a.root.z) * k, yaw: a.root.yaw + (b.root.yaw - a.root.yaw) * k };
		out.look = a.look + (b.look - a.look) * k;
		return out;
	};

	return {
		get id() {
			return id;
		},
		play(next) {
			if (next === id) return;
			from = last;
			fade = 0;
			id = next;
			since = clock;
		},
		add(name, x, y, z) {
			const a = extra.get(name);
			extra.set(name, a ? [a[0] + x, a[1] + y, a[2] + z] : [x, y, z]);
		},
		tick(t, dt) {
			clock = t;
			// the cross-fade runs on the clock, not on frames, so a slow frame rate does not stretch it
			fade = Math.min(1, (t - since) / 0.45);
			const live = CLIPS[id](t - since);
			const p = fade < 1 ? blend(from, live, ease(fade)) : live;
			last = p;
			for (const [n, b] of bones) {
				const r = p.bones[n];
				const x = extra.get(n);
				if (!r && !x) {
					b.bone.quaternion.copy(b.rest);
					continue;
				}
				e.set((r?.[0] ?? 0) + (x?.[0] ?? 0), (r?.[1] ?? 0) + (x?.[1] ?? 0), (r?.[2] ?? 0) + (x?.[2] ?? 0), 'YXZ');
				d.setFromEuler(e);
				// rest · (W⁻¹ · D · W): the turn D, given in figure space, applied at the bone
				q.copy(b.inv).multiply(d).multiply(b.world);
				b.bone.quaternion.copy(b.rest).multiply(q);
			}
			extra.clear();
			return { ...p.root, look: p.look };
		}
	};
}
