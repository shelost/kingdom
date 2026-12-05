import * as THREE from 'three';
import type { V3 } from './field';
import data from './hallakgungi.rig.json';

/**
 * The skeleton a cast figure stands on, and the bare skin the clothes leave showing.
 *
 * Both come from one fitted body (scripts/build-cast-body.mjs): a MakeHuman body (CC0) made for
 * the figure's age and people and warped to its own height, weight and joint places. The skeleton
 * is MakeHuman's game skeleton, bone for bone and name for name (pelvis, spine_01…03, neck_01, Head, clavicle, upperarm, lowerarm, hand, three joints to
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

const got = new Map<string, Promise<ArrayBuffer | null>>();
function get(file: string): Promise<ArrayBuffer | null> {
	let p = got.get(file);
	if (!p) {
		p = fetch(file)
			.then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${r.status} ${file}`))))
			.catch((err) => {
				console.warn('stage: part of the fitted body did not load', err);
				got.delete(file);
				return null;
			});
		got.set(file, p);
	}
	return p;
}

/** Fetch the fitted skin: arms, hands and head. Resolves `false` if any cannot be had; the figure then stands without it. */
export function loadSkin(): Promise<boolean> {
	return Promise.all([get(data.skin.file), get(data.head.file)]).then((b) => b.every(Boolean));
}

/** The arms and hands as a geometry skinned to the rig's T-pose: position, normal, shade, skinIndex, skinWeight. */
export async function skinGeometry(): Promise<THREE.BufferGeometry | null> {
	const buf = await get(data.skin.file);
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

/* ------------------------------------------------------------------ the head */

/** Where each eye's centre is as he stands, and how big the eyeball is. */
export const EYES = data.eyes as unknown as Record<'eye_l' | 'eye_r', { at: V3; radius: number }>;
/** What the face can do, by MakeHuman's names for its expression units: `mouth-open`, `eye-left-closure` and so on. */
export const SHAPES = data.head.shapes.map((s) => s.name);

export type HeadPart = 'skin' | 'eye' | 'teeth' | 'tongue' | 'lash';

/**
 * The head and neck, with the eyes, teeth, tongue and lashes, each as a geometry skinned to the
 * rig's T-pose and carrying every expression as a morph target, in the order of `SHAPES`.
 */
export async function headGeometry(): Promise<Record<HeadPart, THREE.BufferGeometry> | null> {
	const buf = await get(data.head.file);
	if (!buf) return null;
	const H = data.head;
	const n = H.vertices;
	const pad = (x: number) => (x + 3) & ~3;
	let at = 0;
	const take = <T>(make: (b: ArrayBuffer) => T, bytes: number): T => {
		const out = make(buf.slice(at, at + bytes));
		at += pad(bytes);
		return out;
	};
	const pos = take((b) => new Float32Array(b), n * 12);
	const nor = take((b) => new Float32Array(b), n * 12);
	const ji = take((b) => new Uint8Array(b), n * 4);
	const jw = take((b) => new Uint8Array(b), n * 4);
	const part = take((b) => new Uint8Array(b), n);
	const idx = take((b) => new Uint16Array(b), H.indices * 2);
	const moves = H.shapes.map((s) => ({ at: take((b) => new Uint16Array(b), s.count * 2), by: take((b) => new Int16Array(b), s.count * 6) }));

	const out = {} as Record<HeadPart, THREE.BufferGeometry>;
	(H.parts as HeadPart[]).forEach((name, p) => {
		// this part's vertices, renumbered
		const to = new Int32Array(n).fill(-1);
		const from: number[] = [];
		for (let i = 0; i < n; i++)
			if ((part[i] & 7) === p) {
				to[i] = from.length;
				from.push(i);
			}
		const m = from.length;
		const g = new THREE.BufferGeometry();
		const P = new Float32Array(m * 3);
		const Nn = new Float32Array(m * 3);
		const SI = new Uint16Array(m * 4);
		const SW = new Float32Array(m * 4);
		from.forEach((i, k) => {
			for (let c = 0; c < 3; c++) {
				P[k * 3 + c] = pos[i * 3 + c];
				Nn[k * 3 + c] = nor[i * 3 + c];
			}
			for (let c = 0; c < 4; c++) {
				SI[k * 4 + c] = ji[i * 4 + c];
				SW[k * 4 + c] = jw[i * 4 + c] / 255;
			}
		});
		g.setAttribute('position', new THREE.BufferAttribute(P, 3));
		g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
		g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4));
		g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
		// skin that faces into the head (the mouth's inside, the nostrils): dark, and with no outline
		const inner = Float32Array.from(from, (i) => (part[i] & 8 ? 1 : 0));
		const thin = inner.slice();
		if (name === 'skin') {
			// A drawn face has an outline and almost nothing inside it: no ink round the nose, the lips or
			// the lids, and light that turns over the face in one sweep. So the front of the face carries
			// no outline, and is lit mostly as the smooth egg under it.
			const ramp = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
			const ey = EYES.eye_l.at[1];
			const ez = EYES.eye_l.at[2];
			for (let k = 0; k < m; k++) {
				const x = P[k * 3];
				const y = P[k * 3 + 1] - ey;
				const z = P[k * 3 + 2] - ez;
				const front = ramp(z, -0.03, -0.012) * ramp(y, -0.112, -0.095) * ramp(0.05, y, y + 0.02) * ramp(0.066, Math.abs(x), Math.abs(x) + 0.014);
				if (front <= 0) continue;
				thin[k] = Math.max(thin[k], front);
				let ex = x / (0.074 * 0.074);
				let eyy = (y + 0.008) / (0.106 * 0.106);
				let ezz = (z + 0.07) / (0.1 * 0.1);
				const el = Math.hypot(ex, eyy, ezz) || 1;
				ex /= el;
				eyy /= el;
				ezz /= el;
				// (lightly: the face's own relief, the bridge of the nose and the chin, has to read in profile)
				const keep = front * 0.25;
				const nx = Nn[k * 3] * (1 - keep) + ex * keep;
				const ny = Nn[k * 3 + 1] * (1 - keep) + eyy * keep;
				const nz = Nn[k * 3 + 2] * (1 - keep) + ezz * keep;
				const nl = Math.hypot(nx, ny, nz) || 1;
				Nn[k * 3] = nx / nl;
				Nn[k * 3 + 1] = ny / nl;
				Nn[k * 3 + 2] = nz / nl;
			}
		}
		g.setAttribute('shade', new THREE.BufferAttribute(inner, 1));
		g.setAttribute('thin', new THREE.BufferAttribute(thin, 1));
		const tri: number[] = [];
		for (let t = 0; t < idx.length; t += 3) if ((part[idx[t]] & 7) === p) tri.push(to[idx[t]], to[idx[t + 1]], to[idx[t + 2]]);
		g.setIndex(tri);
		g.morphAttributes.position = moves.map((mv) => {
			const d = new Float32Array(m * 3);
			for (let k = 0; k < mv.at.length; k++) {
				const v = to[mv.at[k]];
				if (v < 0) continue;
				for (let c = 0; c < 3; c++) d[v * 3 + c] = mv.by[k * 3 + c] * H.unit;
			}
			return new THREE.BufferAttribute(d, 3);
		});
		g.morphTargetsRelative = true;
		out[name] = g;
	});
	return out;
}
