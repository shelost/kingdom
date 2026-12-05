import * as THREE from 'three';
import type { V3 } from './field';
import data from './hallakgungi.rig.json';

/**
 * The skeleton a cast figure stands on, and the bare skin the clothes leave showing.
 *
 * Both come from one fitted body (scripts/build-cast-body.mjs): a CC0 base mesh warped to the
 * figure's own height, weight and joint places. The skeleton is the base's, bone for bone and name
 * for name (pelvis, spine_01…03, neck_01, Head, clavicle, upperarm, lowerarm, hand, three joints to
 * a finger, thigh, calf, foot, ball), which is the naming most animation is made for, so a clip
 * made elsewhere can be retargeted onto it. Two poses are kept:
 *
 *   - the T-pose, which the skin is bound in and which retargeting starts from;
 *   - the stand, how he holds himself at rest, which the clothes are cut and bound in.
 *
 * Figure space: metres, the floor at y = 0, he faces +z, his left is +x.
 */

type BoneData = { name: string; parent: string | null; p: number[]; t: number[]; s: number[] };
const BONES = data.bones as BoneData[];

/** Where every joint is as he stands, by bone name, with `<finger>_tip_l/_r` for the fingertips. */
export const JOINTS = data.joints as unknown as Record<string, V3>;
export const STATURE = data.stature;
export const MASS = data.mass;

export type Rig = {
	/** The bone everything hangs from; add it to the figure's group. */
	root: THREE.Bone;
	bones: Record<string, THREE.Bone>;
	list: THREE.Bone[];
	index: Record<string, number>;
	/** A new bone at a place in figure space, square to the figure as he stands: for cloth, hair and things carried. */
	add(name: string, parent: string, at: V3): THREE.Bone;
	/** Where a bone is as he stands, in figure space. */
	at(name: string): V3;
	/** Put every bone of the body in the T-pose, or back as he stands. Added bones follow their parents. */
	pose(which: 'tpose' | 'stand'): void;
	/**
	 * Turn a bone away from how it stands by a rotation given in figure space: x nods forward, y turns
	 * to his left, z leans to his right, whichever way the bone itself happens to lie.
	 */
	turn(name: string, x: number, y: number, z: number): void;
	turnQ(name: string, q: THREE.Quaternion): void;
	/** Share each wrist's roll down its forearm. Call after the hands are posed, before drawing. */
	solve(): void;
	/** The skeleton for whatever is modelled as he stands (call once every bone has been added). */
	standing(): THREE.Skeleton;
	/** The skeleton for the fitted skin, bound in the T-pose. */
	fitted(): THREE.Skeleton;
	dispose(): void;
};

const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();

export function buildRig(): Rig {
	const bones: Record<string, THREE.Bone> = {};
	const index: Record<string, number> = {};
	const list: THREE.Bone[] = [];
	const tpose: THREE.Quaternion[] = [];
	const stand: THREE.Quaternion[] = [];
	const root = new THREE.Bone();
	root.name = 'rig';
	for (const d of BONES) {
		const b = new THREE.Bone();
		b.name = d.name;
		b.position.fromArray(d.p);
		b.quaternion.fromArray(d.s);
		(d.parent ? bones[d.parent] : root).add(b);
		bones[d.name] = b;
		index[d.name] = list.length;
		list.push(b);
		tpose.push(new THREE.Quaternion().fromArray(d.t));
		stand.push(new THREE.Quaternion().fromArray(d.s));
	}
	const body = list.length;
	root.updateMatrixWorld(true);
	// how each bone lies in figure space as he stands: what a figure-space turn is carried through
	const lies = list.map((b) => b.getWorldQuaternion(new THREE.Quaternion()));
	const places: Record<string, V3> = {};
	for (const b of list) places[b.name] = b.getWorldPosition(new THREE.Vector3()).toArray() as V3;

	const made: THREE.Skeleton[] = [];
	const twists = (['_l', '_r'] as const).map((x) => {
		const hand = bones[`hand${x}`];
		return { hand, rest: stand[index[`hand${x}`]].clone().invert(), twist: bones[`lowerarm_twist${x}`], axis: hand.position.clone().normalize() };
	});

	const rig: Rig = {
		root,
		bones,
		list,
		index,
		add(name, parent, at) {
			const p = bones[parent];
			const b = new THREE.Bone();
			b.name = name;
			p.updateWorldMatrix(true, false);
			b.position.set(at[0], at[1], at[2]);
			p.worldToLocal(b.position);
			b.quaternion.copy(p.getWorldQuaternion(_q)).invert();
			p.add(b);
			b.updateMatrixWorld(true);
			bones[name] = b;
			index[name] = list.length;
			list.push(b);
			lies.push(new THREE.Quaternion());
			tpose.push(b.quaternion.clone());
			stand.push(b.quaternion.clone());
			places[name] = at;
			return b;
		},
		at: (name) => places[name],
		pose(which) {
			const to = which === 'tpose' ? tpose : stand;
			for (let i = 0; i < body; i++) list[i].quaternion.copy(to[i]);
			root.updateMatrixWorld(true);
		},
		turn(name, x, y, z) {
			rig.turnQ(name, _q.setFromEuler(_e.set(x, y, z)));
		},
		turnQ(name, q) {
			const i = index[name];
			const lie = lies[i];
			// stand · lie⁻¹ · q · lie: the turn, said in figure space, done in the bone's own
			list[i].quaternion.copy(stand[i]).multiply(_q2.copy(lie).invert()).multiply(q).multiply(lie);
		},
		solve() {
			for (const t of twists) {
				// what the hand has turned by since rest, as its parent sees it, and the part of that about the forearm
				_q.copy(t.hand.quaternion).multiply(t.rest);
				const along = _v.set(_q.x, _q.y, _q.z).dot(t.axis);
				t.twist.quaternion.set(t.axis.x * along, t.axis.y * along, t.axis.z * along, _q.w).normalize();
			}
		},
		standing() {
			rig.pose('stand');
			const s = new THREE.Skeleton(list.slice());
			made.push(s);
			return s;
		},
		fitted() {
			rig.pose('tpose');
			const s = new THREE.Skeleton(list.slice());
			made.push(s);
			rig.pose('stand');
			return s;
		},
		dispose() {
			for (const s of made) s.dispose();
		}
	};
	return rig;
}
const _q2 = new THREE.Quaternion();

/* ------------------------------------------------------------------ the bare skin */

let fetched: Promise<ArrayBuffer | null> | null = null;

/** Fetch the fitted arms and hands. Resolves `false` if they cannot be had; the figure then stands without them. */
export function loadSkin(): Promise<boolean> {
	fetched ??= fetch(data.skin.file)
		.then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${r.status} ${data.skin.file}`))))
		.catch((err) => {
			console.warn('stage: the fitted arms did not load', err);
			fetched = null;
			return null;
		});
	return fetched.then((b) => !!b);
}

/** The arms and hands as a geometry skinned to the rig's T-pose: position, normal, shade, skinIndex, skinWeight. */
export async function skinGeometry(): Promise<THREE.BufferGeometry | null> {
	await loadSkin();
	const buf = fetched ? await fetched : null;
	if (!buf) return null;
	const n = data.skin.vertices;
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf.slice(0, n * 12)), 3));
	g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(buf.slice(n * 12, n * 24)), 3));
	g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(new Uint8Array(buf, n * 24, n * 4)), 4));
	g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(new Uint8Array(buf, n * 28, n * 4), (w) => w / 255), 4));
	g.setAttribute('shade', new THREE.BufferAttribute(new Float32Array(n), 1));
	g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(n * 32, n * 32 + data.skin.indices * 2)), 1));
	return g;
}
