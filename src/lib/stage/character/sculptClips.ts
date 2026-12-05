import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Motion-captured-style clips for the sculpt, borrowed from Quaternius's Universal Animation Library
 * (CC0, quaternius.com; the free Standard pack, cut down by a Blender script to its skeleton and the
 * clips used here: `static/models/anim/ual-standard.glb`).
 *
 * The library's mannequin stands in a T-pose on a Rigify skeleton (`DEF-upper_arm.L` …); the sculpt
 * stands with its arms down on a UE-named one (`upperarm_l` …). A plain copy of the bones' turns
 * would add the clip's arm-down to an arm already down. So each limb is first aligned: the
 * mannequin's rest is turned, bone by bone, until it points the way the sculpt's rest points (the
 * reference pose), and what the clip does to the mannequin away from that reference is done to the
 * sculpt away from its own rest. In world terms, for each bone:
 *
 *     sculpt = clip · (A · mannequin rest)⁻¹ · sculpt rest,   A = the turn from one rest's direction to the other's
 *
 * The trunk and head take A = 1 (both stand upright); a hand, a toe or a head with nothing below it
 * to point at takes its parent's A. The hips' rise and fall is scaled by the two figures' hip heights.
 */

const URL = '/models/anim/ual-standard.glb';

export type ClipName =
	| 'Idle_Loop'
	| 'Idle_Talking_Loop'
	| 'Walk_Loop'
	| 'Walk_Formal_Loop'
	| 'Jog_Fwd_Loop'
	| 'Sprint_Loop'
	| 'Dance_Loop'
	| 'Fixing_Kneeling'
	| 'Crouch_Idle_Loop'
	| 'PickUp_Table'
	| 'Interact'
	| 'Sitting_Idle_Loop';

/** Mannequin bone, sculpt bone, and the child each one's direction is measured to ('trunk': no turn; null: the parent's). */
type Row = { s: string; t: string; sc: string | null | 'trunk'; tc: string | null };

const side = (L: 'L' | 'R', l: 'l' | 'r'): Row[] => [
	{ s: `DEF-shoulder${L}`, t: `clavicle_${l}`, sc: `DEF-upper_arm${L}`, tc: `upperarm_${l}` },
	{ s: `DEF-upper_arm${L}`, t: `upperarm_${l}`, sc: `DEF-forearm${L}`, tc: `lowerarm_${l}` },
	{ s: `DEF-forearm${L}`, t: `lowerarm_${l}`, sc: `DEF-hand${L}`, tc: `hand_${l}` },
	{ s: `DEF-hand${L}`, t: `hand_${l}`, sc: null, tc: null },
	{ s: `DEF-thigh${L}`, t: `thigh_${l}`, sc: `DEF-shin${L}`, tc: `calf_${l}` },
	{ s: `DEF-shin${L}`, t: `calf_${l}`, sc: `DEF-foot${L}`, tc: `foot_${l}` },
	{ s: `DEF-foot${L}`, t: `foot_${l}`, sc: `DEF-toe${L}`, tc: `ball_${l}` },
	{ s: `DEF-toe${L}`, t: `ball_${l}`, sc: null, tc: null }
];

/** Parents before children. three.js drops the dots from the Rigify names (`DEF-spine.001` → `DEF-spine001`). */
const ROWS: Row[] = [
	{ s: 'DEF-hips', t: 'pelvis', sc: 'trunk', tc: null },
	{ s: 'DEF-spine001', t: 'spine_01', sc: 'trunk', tc: null },
	{ s: 'DEF-spine002', t: 'spine_02', sc: 'trunk', tc: null },
	{ s: 'DEF-spine003', t: 'spine_03', sc: 'trunk', tc: null },
	{ s: 'DEF-neck', t: 'neck_01', sc: 'trunk', tc: null },
	{ s: 'DEF-head', t: 'Head', sc: 'trunk', tc: null },
	...side('L', 'l'),
	...side('R', 'r')
];

/** The sculpt's skeleton at rest, in the space of its model (figure space): taken before anything moves it. */
export type TargetRest = Map<string, { world: THREE.Quaternion; local: THREE.Quaternion; pos: THREE.Vector3; parent: string | null }>;

export type Clips = {
	has(name: ClipName): boolean;
	duration(name: ClipName): number;
	/** The sculpt's bones' local turns at `t` seconds into a clip, written into `out`; returns the hips' lift and push (m, figure space). */
	sample(name: ClipName, t: number, out: Map<string, THREE.Quaternion>): { y: number; z: number };
};

let source: Promise<THREE.Group & { animations: THREE.AnimationClip[] }> | null = null;

function loadSource() {
	source ??= new GLTFLoader().loadAsync(URL).then((g) => Object.assign(g.scene, { animations: g.animations }));
	source.catch(() => (source = null));
	return source;
}

/** Load the library once and fit its clips to a skeleton whose rest is `rest`. */
export async function loadClips(rest: TargetRest): Promise<Clips> {
	const lib = await loadSource();
	// each figure turns its own copy of the bare skeleton (plain nodes, no mesh)
	const src = lib.clone(true);
	src.updateMatrixWorld(true);
	const mixer = new THREE.AnimationMixer(src);
	const actions = new Map<string, THREE.AnimationAction>();
	for (const clip of lib.animations) actions.set(clip.name, mixer.clipAction(clip));

	const node = (n: string) => src.getObjectByName(n) ?? null;
	const wq = (o: THREE.Object3D) => o.getWorldQuaternion(new THREE.Quaternion());
	const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

	type Fit = { src: THREE.Object3D; t: string; k: THREE.Quaternion };
	const fits: Fit[] = [];
	const turnOf = new Map<string, THREE.Quaternion>();
	for (const r of ROWS) {
		const s = node(r.s);
		const t = rest.get(r.t);
		if (!s || !t) continue;
		let a = new THREE.Quaternion();
		if (r.sc === 'trunk') a.identity();
		else if (r.sc && r.tc && node(r.sc) && rest.get(r.tc)) {
			const ds = wp(node(r.sc)!).sub(wp(s)).normalize();
			const dt = rest.get(r.tc)!.pos.clone().sub(t.pos).normalize();
			a.setFromUnitVectors(ds, dt);
		} else a = (t.parent ? turnOf.get(t.parent)?.clone() : undefined) ?? new THREE.Quaternion();
		turnOf.set(r.t, a);
		// k = (A · Rs)⁻¹ · Rt, so the sculpt's bone = the clip's bone · k
		const k = a.clone().multiply(wq(s)).invert().multiply(t.world);
		fits.push({ src: s, t: r.t, k });
	}

	const hips = node('DEF-hips');
	const hipsRest = hips ? wp(hips) : new THREE.Vector3();
	const pelvis = rest.get('pelvis');
	const scale = pelvis && hipsRest.y > 0 ? pelvis.pos.y / hipsRest.y : 1;

	// the sculpt's bones in an order where every parent comes first
	const order: string[] = [];
	const seen = new Set<string>();
	const visit = (n: string) => {
		if (seen.has(n)) return;
		seen.add(n);
		const p = rest.get(n)?.parent;
		if (p && rest.has(p)) visit(p);
		order.push(n);
	};
	for (const n of rest.keys()) visit(n);
	/** What a top bone's parent is, at rest (it never moves): world · local⁻¹. */
	const outer = new Map<string, THREE.Quaternion>();
	for (const [n, b] of rest) if (!b.parent || !rest.has(b.parent)) outer.set(n, b.world.clone().multiply(b.local.clone().invert()));

	const byName = new Map(fits.map((f) => [f.t, f]));
	const world = new Map<string, THREE.Quaternion>();
	for (const n of order) world.set(n, new THREE.Quaternion());
	const q = new THREE.Quaternion();
	const inv = new THREE.Quaternion();
	const hp = new THREE.Vector3();
	let playing: THREE.AnimationAction | null = null;

	return {
		has: (name) => actions.has(name),
		duration: (name) => actions.get(name)?.getClip().duration ?? 1,
		sample(name, t, out) {
			const action = actions.get(name);
			if (!action) return { y: 0, z: 0 };
			if (playing !== action) {
				playing?.stop();
				action.reset().play();
				playing = action;
			}
			const d = action.getClip().duration;
			action.time = ((t % d) + d) % d;
			mixer.update(0);
			src.updateMatrixWorld(true);
			for (const n of order) {
				const b = rest.get(n)!;
				const w = world.get(n)!;
				const parentW = b.parent && world.has(b.parent) ? world.get(b.parent)! : outer.get(n)!;
				const f = byName.get(n);
				if (f) f.src.getWorldQuaternion(w).multiply(f.k);
				else w.copy(parentW).multiply(b.local);
				// local = parent⁻¹ · world
				inv.copy(parentW).invert();
				q.copy(inv).multiply(w);
				let o = out.get(n);
				if (!o) out.set(n, (o = new THREE.Quaternion()));
				o.copy(q);
			}
			if (!hips) return { y: 0, z: 0 };
			hips.getWorldPosition(hp);
			return { y: (hp.y - hipsRest.y) * scale, z: (hp.z - hipsRest.z) * scale };
		}
	};
}
