#!/usr/bin/env node
/**
 * Fit the base body to a member of the cast, and write what the stage needs of it.
 *
 * The base is Quaternius's "Universal Base Characters" man (CC0, static/models/ubc): a skinned mesh
 * in a T-pose on a 65-bone skeleton with full hands. It is drawn as a grown comic-book hero, 1.81 m
 * and about 86 kg. A cast member gives a frame instead: how tall, how heavy, where the joints are.
 * This script
 *
 *   1. warps the mesh and its joints together, still in the T-pose, onto that frame (heights by a
 *      piecewise map, limbs along their own length, girths about each limb's line and the spine);
 *   2. weighs the result: the mesh is closed, so its volume times the density of a body is a mass,
 *      and the girths are scaled until that mass is the frame's;
 *   3. adds the helper joints an animation rig wants (forearm twist) and re-shares the weights;
 *   4. poses the skeleton as the figure stands (the pose the clothes are cut in), and keeps the
 *      T-pose beside it, so clips made for a standard skeleton can still be retargeted;
 *   5. writes the skeleton as JSON (imported by the figure, so the rig needs no fetch) and the
 *      arms and hands, the only skin the clothes leave bare, as a small binary.
 *
 *   node scripts/build-cast-body.mjs            # write
 *   node scripts/build-cast-body.mjs --report   # measure only
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPORT = process.argv.includes('--report');

/* ------------------------------------------------------------------ the frame */

/**
 * Hallakgungi: about fifteen, 1.60 m, 45 kg. Slight, not thin: a boy who works a field.
 * Joint heights follow the usual segment proportions of a standing body (Drillis & Contini) at
 * that stature, with the head left a little large for his age, as the sheet draws him.
 */
const FRAME = {
	id: 'hallakgungi',
	stature: 1.6,
	mass: 45,
	/** kg per cubic metre: a lean adolescent, lungs part full. */
	density: 1035,
	// heights of the model's landmarks, and where they go
	heights: [
		[0, 0],
		[0.086, 0.075], // ankle
		[0.542, 0.455], // knee
		[0.971, 0.835], // hip joint
		[1.072, 0.935],
		[1.178, 1.03],
		[1.311, 1.14],
		[1.455, 1.257], // shoulder joint
		[1.52, 1.312], // base of the neck
		[1.6, 1.384], // where the head nods from
		[1.81, 1.6]
	],
	hipX: 0.078,
	shoulderX: 0.15,
	upperArm: 0.268,
	foreArm: 0.235,
	hand: 0.17,
	/** Where the arm's line runs, and the leg's, front to back. */
	armZ: -0.03,
	legZ: -0.02,
	trunkZ: -0.012,
	// the trunk's width and depth against the model's, by the model's height
	wide: [
		[0.8, 0.8],
		[0.95, 0.79],
		[1.07, 0.82],
		[1.2, 0.84],
		[1.31, 0.8],
		[1.455, 0.76],
		[1.52, 0.8],
		[1.6, 0.82]
	],
	deep: [
		[0.8, 0.8],
		[0.95, 0.8],
		[1.07, 0.8],
		[1.2, 0.76],
		[1.31, 0.7],
		[1.455, 0.7],
		[1.52, 0.8],
		[1.6, 0.82]
	],
	armGirth: 0.78,
	handGirth: 0.82,
	legGirth: 0.82,
	/** Bones the clothes replace, set by hand: the sculpted head has its own pivot. */
	place: {
		neck_01: [0, 1.306, -0.034],
		Head: [0, 1.384, -0.03]
	},
	/** How he stands: where each elbow, wrist, knee and ankle is aimed, and how far each foot turns out. */
	stand: {
		l: { elbow: [0.205, 0.993, -0.046], wrist: [0.247, 0.77, -0.006], hand: [0.03, -0.975, 0.22], thumb: [-0.42, 0, 1], knee: [0.086, 0.455, 0.004], ankle: [0.094, 0.075, -0.012], turn: 0.2 },
		r: { elbow: [-0.2, 0.993, -0.042], wrist: [-0.236, 0.768, 0.01], hand: [-0.02, -0.97, 0.24], thumb: [0.36, 0, 1], knee: [-0.088, 0.455, 0.0], ankle: [-0.098, 0.075, -0.03], turn: -0.27 }
	}
};

/* ------------------------------------------------------------------ reading the model */

const SRC = resolve(ROOT, 'static/models/ubc');
const gltf = JSON.parse(readFileSync(resolve(SRC, 'man.gltf'), 'utf8'));
const bin = readFileSync(resolve(SRC, 'man.bin'));

function accessor(i) {
	const a = gltf.accessors[i];
	const bv = gltf.bufferViews[a.bufferView];
	const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
	const [get, bytes] = { 5126: ['readFloatLE', 4], 5121: ['readUInt8', 1], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4] }[a.componentType];
	const stride = bv.byteStride ?? size * bytes;
	const off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
	const out = new Float64Array(a.count * size);
	for (let k = 0; k < a.count; k++) for (let c = 0; c < size; c++) out[k * size + c] = bin[get](off + k * stride + c * bytes);
	return { count: a.count, size, data: out };
}

// the node tree, with world transforms at rest (the T-pose)
const nodes = gltf.nodes.map((n, i) => {
	const o = new THREE.Object3D();
	o.name = n.name ?? `node${i}`;
	if (n.translation) o.position.fromArray(n.translation);
	if (n.rotation) o.quaternion.fromArray(n.rotation);
	return o;
});
gltf.nodes.forEach((n, i) => (n.children ?? []).forEach((c) => nodes[i].add(nodes[c])));
const top = nodes.find((n) => !n.parent);
top.updateMatrixWorld(true);

const skinDef = gltf.skins[0];
const joints = skinDef.joints.map((j) => nodes[j]);
const jointName = joints.map((j) => j.name);
const J = (name) => jointName.indexOf(name);

// the body is the largest of the three meshes; the others are brows and eyes
const prim = gltf.meshes.map((m) => m.primitives[0]).sort((a, b) => gltf.accessors[b.attributes.POSITION].count - gltf.accessors[a.attributes.POSITION].count)[0];
const P = accessor(prim.attributes.POSITION);
const JI = accessor(prim.attributes.JOINTS_0);
const JW = accessor(prim.attributes.WEIGHTS_0);
const IDX = accessor(prim.indices);
const N = P.count;
for (let i = 0; i < N; i++) {
	const s = JW.data[i * 4] + JW.data[i * 4 + 1] + JW.data[i * 4 + 2] + JW.data[i * 4 + 3] || 1;
	for (let c = 0; c < 4; c++) JW.data[i * 4 + c] /= s;
}

const ARM = /^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/;
const LEG = /^(thigh|calf|foot|ball)/;
const sumOf = (re) => {
	const pick = jointName.map((n) => re.test(n));
	const out = new Float64Array(N);
	for (let i = 0; i < N; i++) for (let c = 0; c < 4; c++) if (pick[JI.data[i * 4 + c]]) out[i] += JW.data[i * 4 + c];
	return out;
};
const armW = sumOf(ARM);
const legW = sumOf(LEG);

/* ------------------------------------------------------------------ the warp */

const pw = (knots) => (x) => {
	if (x <= knots[0][0]) return knots[0][1] + (x - knots[0][0]) * ((knots[1][1] - knots[0][1]) / (knots[1][0] - knots[0][0]));
	for (let i = 1; i < knots.length; i++) {
		if (x <= knots[i][0] || i === knots.length - 1) {
			const [x0, y0] = knots[i - 1];
			const [x1, y1] = knots[i];
			return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
		}
	}
	return x;
};
const flat = (knots) => (x) => Math.min(Math.max(pw(knots)(x), Math.min(...knots.map((k) => k[1]))), Math.max(...knots.map((k) => k[1])));

// the model's own landmarks
const M = { shoulderX: 0.212, elbowX: 0.463, wristX: 0.706, tipX: 0.93, armY: 1.455, armZ: -0.068, hipX: 0.114, legZ: -0.036, spineZ: -0.03 };

function warper(F, girth) {
	const Y = pw(F.heights);
	const wide = flat(F.wide);
	const deep = flat(F.deep);
	const elbow = F.shoulderX + F.upperArm;
	const wrist = elbow + F.foreArm;
	const along = pw([
		[0, 0],
		[M.shoulderX, F.shoulderX],
		[M.elbowX, elbow],
		[M.wristX, wrist],
		[M.tipX, wrist + F.hand]
	]);
	const armG = flat([
		[M.shoulderX, F.armGirth],
		[M.elbowX, F.armGirth],
		[0.64, F.armGirth * 1.02],
		[M.wristX, F.handGirth],
		[M.tipX, F.handGirth]
	]);
	const armY = Y(M.armY);
	const trunk = (x, y, z, o) => {
		o[0] = x * wide(y) * girth;
		o[1] = Y(y);
		o[2] = F.trunkZ + (z - M.spineZ) * deep(y) * girth;
	};
	const arm = (x, y, z, o) => {
		const ax = Math.abs(x);
		const g = armG(ax) * (ax < M.wristX ? girth : 1);
		o[0] = Math.sign(x) * along(ax);
		o[1] = armY + (y - M.armY) * g;
		o[2] = F.armZ + (z - M.armZ) * g;
	};
	const leg = (x, y, z, o) => {
		// the foot keeps its size: only the leg above it is let in or out
		const g = F.legGirth * (y > 0.12 ? girth : 1);
		o[0] = Math.sign(x) * (F.hipX + (Math.abs(x) - M.hipX) * g);
		o[1] = Y(y);
		o[2] = F.legZ + (z - M.legZ) * g;
	};
	const a = [0, 0, 0];
	const b = [0, 0, 0];
	const c = [0, 0, 0];
	return {
		point(x, y, z, wa, wl, out) {
			trunk(x, y, z, a);
			arm(x, y, z, b);
			leg(x, y, z, c);
			const wt = Math.max(0, 1 - wa - wl);
			for (let k = 0; k < 3; k++) out[k] = a[k] * wt + b[k] * wa + c[k] * wl;
			return out;
		},
		joint(name, p) {
			const o = [0, 0, 0];
			if (F.place[name]) return F.place[name].slice();
			if (ARM.test(name)) arm(p.x, p.y, p.z, o);
			else if (LEG.test(name)) leg(p.x, p.y, p.z, o);
			else {
				trunk(p.x, p.y, p.z, o);
				// joints sit on the body's line whatever its girth
				o[0] = p.x * wide(p.y);
				o[2] = F.trunkZ + (p.z - M.spineZ) * deep(p.y);
			}
			return o;
		}
	};
}

function warped(F, girth) {
	const w = warper(F, girth);
	const pos = new Float32Array(N * 3);
	const o = [0, 0, 0];
	for (let i = 0; i < N; i++) {
		w.point(P.data[i * 3], P.data[i * 3 + 1], P.data[i * 3 + 2], armW[i], legW[i], o);
		pos.set(o, i * 3);
	}
	return { pos, w };
}

function volume(pos) {
	let v = 0;
	for (let t = 0; t < IDX.count; t += 3) {
		const a = IDX.data[t] * 3;
		const b = IDX.data[t + 1] * 3;
		const c = IDX.data[t + 2] * 3;
		v += (pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c])) / 6;
	}
	return v;
}

// let the girths out or in until the body weighs what it should
let girth = 1;
for (let i = 0; i < 24; i++) {
	const kg = volume(warped(FRAME, girth).pos) * FRAME.density;
	girth *= Math.sqrt(FRAME.mass / kg) ** 0.9;
}
const { pos, w } = warped(FRAME, girth);
const kg = volume(pos) * FRAME.density;

/* ------------------------------------------------------------------ the skeleton */

// every bone keeps the way it points; only where it sits changes
const world = joints.map((j) => ({ p: w.joint(j.name, j.getWorldPosition(new THREE.Vector3())), q: j.getWorldQuaternion(new THREE.Quaternion()) }));
const parentOf = joints.map((j) => joints.indexOf(j.parent));

const bones = joints.map((j) => {
	const b = new THREE.Bone();
	b.name = j.name;
	return b;
});
const rootBone = new THREE.Bone();
rootBone.name = 'rig';
bones.forEach((b, i) => (parentOf[i] < 0 ? rootBone : bones[parentOf[i]]).add(b));
// set each from its world rest, parents first
const order = bones.map((_, i) => i).sort((a, b) => depth(a) - depth(b));
function depth(i) {
	let d = 0;
	for (let k = i; parentOf[k] >= 0; k = parentOf[k]) d++;
	return d;
}
for (const i of order) {
	const b = bones[i];
	const pq = parentOf[i] < 0 ? new THREE.Quaternion() : world[parentOf[i]].q;
	const pp = parentOf[i] < 0 ? new THREE.Vector3() : new THREE.Vector3(...world[parentOf[i]].p);
	b.quaternion.copy(pq).invert().multiply(world[i].q);
	b.position
		.set(...world[i].p)
		.sub(pp)
		.applyQuaternion(pq.clone().invert());
}
rootBone.updateMatrixWorld(true);

// helper joints: the forearm's roll is shared down its length, so a turned wrist does not wring the arm like a rag
const jw = Float64Array.from(JW.data);
const ji = Float64Array.from(JI.data);
const names = jointName.slice();
for (const x of ['_l', '_r']) {
	const lower = bones[J(`lowerarm${x}`)];
	const tw = new THREE.Bone();
	tw.name = `lowerarm_twist${x}`;
	lower.add(tw);
	const at = names.length;
	names.push(tw.name);
	bones.push(tw);
	parentOf.push(J(`lowerarm${x}`));
	const e = world[J(`lowerarm${x}`)].p[0];
	const h = world[J(`hand${x}`)].p[0];
	for (let i = 0; i < N; i++) {
		for (let c = 0; c < 4; c++) {
			if (ji[i * 4 + c] !== J(`lowerarm${x}`) || jw[i * 4 + c] <= 0) continue;
			const t = Math.min(1, Math.max(0, (pos[i * 3] - e) / (h - e)));
			const share = jw[i * 4 + c] * t * t * (3 - 2 * t) * 0.9;
			// into a free slot of this vertex, or the slot of its lightest bone if that is lighter still
			let slot = -1;
			for (let k = 0; k < 4; k++) if (jw[i * 4 + k] <= 0 && slot < 0) slot = k;
			if (slot < 0) {
				let min = 0;
				for (let k = 1; k < 4; k++) if (jw[i * 4 + k] < jw[i * 4 + min]) min = k;
				if (jw[i * 4 + min] >= share || min === c) continue;
				jw[i * 4 + c] += jw[i * 4 + min];
				slot = min;
			}
			jw[i * 4 + c] -= share;
			jw[i * 4 + slot] = share;
			ji[i * 4 + slot] = at;
		}
	}
}
rootBone.updateMatrixWorld(true);
const tpose = bones.map((b) => b.quaternion.clone());

/* ------------------------------------------------------------------ the standing pose */

const B = (n) => bones[names.indexOf(n)];
const at = (b) => b.getWorldPosition(new THREE.Vector3());
const _p = new THREE.Quaternion();
/** Turn a bone, and all that hangs from it, by a rotation given in figure space. */
function turn(bone, q) {
	bone.parent.getWorldQuaternion(_p);
	bone.quaternion.premultiply(_p).premultiply(q);
	bone.quaternion.premultiply(_p.invert());
	bone.updateMatrixWorld(true);
}
const aim = (bone, child, to) => turn(bone, new THREE.Quaternion().setFromUnitVectors(at(child).sub(at(bone)).normalize(), new THREE.Vector3(...to).sub(at(bone)).normalize()));
function about(axis, a, b) {
	const pa = a.clone().addScaledVector(axis, -a.dot(axis));
	const pb = b.clone().addScaledVector(axis, -b.dot(axis));
	if (pa.lengthSq() < 1e-10 || pb.lengthSq() < 1e-10) return 0;
	return Math.atan2(axis.dot(new THREE.Vector3().crossVectors(pa, pb)), pa.dot(pb));
}
const UP = new THREE.Vector3(0, 1, 0);

for (const [x, s] of [
	['_l', 1],
	['_r', -1]
]) {
	const S = FRAME.stand[x.slice(1)];
	const upper = B(`upperarm${x}`);
	const lower = B(`lowerarm${x}`);
	const hand = B(`hand${x}`);
	// a hand at rest: the fingers curl, more toward the little finger
	const alongHand = at(B(`middle_01${x}`)).sub(at(hand)).normalize();
	const thumbSide = at(B(`index_01${x}`)).sub(at(B(`pinky_01${x}`))).normalize();
	const palm = new THREE.Vector3().crossVectors(alongHand, thumbSide).multiplyScalar(s).normalize();
	const curl = new THREE.Vector3().crossVectors(alongHand, palm).normalize();
	for (const [f, k] of [
		['index', 0.75],
		['middle', 0.95],
		['ring', 1.1],
		['pinky', 1.25]
	])
		for (const [j, ang] of [
			['01', 0.34],
			['02', 0.42],
			['03', 0.26]
		])
			turn(B(`${f}_${j}${x}`), new THREE.Quaternion().setFromAxisAngle(curl, ang * k));
	// the thumb comes in under the forefinger
	turn(B(`thumb_01${x}`), new THREE.Quaternion().setFromAxisAngle(alongHand, s * 0.25));
	turn(B(`thumb_02${x}`), new THREE.Quaternion().setFromAxisAngle(palm, -s * 0.12));

	aim(upper, lower, S.elbow);
	aim(lower, hand, S.wrist);
	const thumbNow = () => at(B(`index_01${x}`)).sub(at(B(`pinky_01${x}`))).normalize();
	const want = new THREE.Vector3(...S.thumb).normalize();
	// the upper arm rolls most of the way to bring the thumb round, the forearm the rest
	const upAxis = at(lower).sub(at(upper)).normalize();
	turn(upper, new THREE.Quaternion().setFromAxisAngle(upAxis, about(upAxis, thumbNow(), want) * 0.7));
	const foreAxis = at(hand).sub(at(lower)).normalize();
	turn(lower, new THREE.Quaternion().setFromAxisAngle(foreAxis, about(foreAxis, thumbNow(), want)));
	turn(hand, new THREE.Quaternion().setFromUnitVectors(at(B(`middle_01${x}`)).sub(at(hand)).normalize(), new THREE.Vector3(...S.hand).normalize()));
	const handAxis = at(B(`middle_01${x}`)).sub(at(hand)).normalize();
	turn(hand, new THREE.Quaternion().setFromAxisAngle(handAxis, about(handAxis, thumbNow(), want)));

	const thigh = B(`thigh${x}`);
	const calf = B(`calf${x}`);
	const foot = B(`foot${x}`);
	turn(thigh, new THREE.Quaternion().setFromAxisAngle(UP, S.turn));
	aim(thigh, calf, S.knee);
	aim(calf, foot, S.ankle);
	// the sole stays on the floor: the foot is turned out and nothing else
	const footRest = world[J(`foot${x}`)].q;
	foot.parent.getWorldQuaternion(_p);
	foot.quaternion.copy(_p.invert()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, S.turn)).multiply(footRest);
	foot.updateMatrixWorld(true);
}
rootBone.updateMatrixWorld(true);
const stand = bones.map((b) => b.quaternion.clone());
const standAt = Object.fromEntries(bones.map((b) => [b.name, at(b).toArray().map((v) => +v.toFixed(4))]));
// fingertips, for whoever cuts a sleeve or puts something in a hand
for (const x of ['_l', '_r']) for (const f of ['middle', 'thumb', 'index', 'pinky']) standAt[`${f}_tip${x}`] = at(B(`${f}_04_leaf${x}`) ?? B(`${f}_03${x}`)).toArray().map((v) => +v.toFixed(4));

/* ------------------------------------------------------------------ what the clothes leave bare */

// smooth normals, welded by place: the model is split along its texture seams, and an ink line opens at a split
const nor = new Float32Array(N * 3);
{
	const key = (i) => `${Math.round(pos[i * 3] * 2e4)},${Math.round(pos[i * 3 + 1] * 2e4)},${Math.round(pos[i * 3 + 2] * 2e4)}`;
	const acc = new Map();
	const a = new THREE.Vector3();
	const b = new THREE.Vector3();
	const c = new THREE.Vector3();
	for (let t = 0; t < IDX.count; t += 3) {
		const [i0, i1, i2] = [IDX.data[t], IDX.data[t + 1], IDX.data[t + 2]];
		a.fromArray(pos, i0 * 3);
		b.fromArray(pos, i1 * 3).sub(a);
		c.fromArray(pos, i2 * 3).sub(a);
		b.cross(c);
		for (const i of [i0, i1, i2]) {
			const k = key(i);
			const v = acc.get(k) ?? [0, 0, 0];
			v[0] += b.x;
			v[1] += b.y;
			v[2] += b.z;
			acc.set(k, v);
		}
	}
	for (let i = 0; i < N; i++) {
		const v = acc.get(key(i)) ?? [0, 1, 0];
		const l = Math.hypot(v[0], v[1], v[2]) || 1;
		nor.set([v[0] / l, v[1] / l, v[2] / l], i * 3);
	}
}

// the arms from a third of the way down the upper arm: above that the po's shoulder lies on the body itself
const keep = new Int32Array(N).fill(-1);
const tris = [];
const from = FRAME.shoulderX + FRAME.upperArm * 0.3;
for (let t = 0; t < IDX.count; t += 3) {
	const v = [IDX.data[t], IDX.data[t + 1], IDX.data[t + 2]];
	if (v.every((i) => armW[i] > 0.3 && Math.abs(pos[i * 3]) > from)) tris.push(...v);
}
let count = 0;
for (const i of tris) if (keep[i] < 0) keep[i] = count++;
const outPos = new Float32Array(count * 3);
const outNor = new Float32Array(count * 3);
const outJi = new Uint8Array(count * 4);
const outJw = new Uint8Array(count * 4);
for (let i = 0; i < N; i++) {
	const k = keep[i];
	if (k < 0) continue;
	outPos.set(pos.subarray(i * 3, i * 3 + 3), k * 3);
	outNor.set(nor.subarray(i * 3, i * 3 + 3), k * 3);
	// weights as bytes that still sum to one
	const ws = [0, 1, 2, 3].map((c) => jw[i * 4 + c]);
	const q = ws.map((x) => Math.round(x * 255));
	q[q.indexOf(Math.max(...q))] += 255 - q.reduce((a, b) => a + b, 0);
	for (let c = 0; c < 4; c++) {
		outJi[k * 4 + c] = ji[i * 4 + c];
		outJw[k * 4 + c] = q[c];
	}
}
const outIdx = Uint16Array.from(tris, (i) => keep[i]);

/* ------------------------------------------------------------------ report and write */

const r4 = (v) => +v.toFixed(4);
const r6 = (v) => +v.toFixed(6);
const section = (y, pick) => {
	let x1 = 0;
	let z0 = Infinity;
	let z1 = -Infinity;
	for (let i = 0; i < N; i++) {
		if (Math.abs(pos[i * 3 + 1] - y) > 0.012 || !pick(i)) continue;
		x1 = Math.max(x1, Math.abs(pos[i * 3]));
		z0 = Math.min(z0, pos[i * 3 + 2]);
		z1 = Math.max(z1, pos[i * 3 + 2]);
	}
	return `y ${y.toFixed(2)}  half width ${x1.toFixed(3)}  front ${z1.toFixed(3)}  back ${z0.toFixed(3)}`;
};
console.log(`${FRAME.id}: stature ${Math.max(...Array.from({ length: N }, (_, i) => pos[i * 3 + 1])).toFixed(3)} m, mass ${kg.toFixed(1)} kg (girth x${girth.toFixed(3)}), BMI ${(kg / FRAME.stature ** 2).toFixed(1)}`);
console.log(`bones ${bones.length}, bare skin ${count} vertices, ${tris.length / 3} triangles`);
console.log('trunk, without the arms:');
for (const y of [1.3, 1.25, 1.2, 1.15, 1.1, 1.05, 1.0, 0.95, 0.9, 0.85, 0.8]) console.log('  ' + section(y, (i) => armW[i] < 0.5));
for (const n of ['upperarm_l', 'lowerarm_l', 'hand_l', 'middle_tip_l', 'upperarm_r', 'lowerarm_r', 'hand_r', 'middle_tip_r', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'foot_r', 'neck_01', 'Head', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'pelvis']) console.log(`  ${n.padEnd(14)} ${standAt[n].join(', ')}`);

if (!REPORT) {
	const rig = {
		about: `Fitted from Quaternius "Universal Base Characters" (CC0) by scripts/build-cast-body.mjs. Do not edit by hand.`,
		id: FRAME.id,
		stature: FRAME.stature,
		mass: +kg.toFixed(2),
		// name, parent, place in the parent, turn in the T-pose, turn as he stands
		bones: bones.map((b, i) => ({ name: b.name, parent: parentOf[i] < 0 ? null : names[parentOf[i]], p: b.position.toArray().map(r6), t: tpose[i].toArray().map(r6), s: stand[i].toArray().map(r6) })),
		joints: standAt,
		skin: { file: `/models/cast/${FRAME.id}-arms.bin`, vertices: count, indices: outIdx.length }
	};
	writeFileSync(resolve(ROOT, `src/lib/stage/character/${FRAME.id}.rig.json`), JSON.stringify(rig) + '\n');
	mkdirSync(resolve(ROOT, 'static/models/cast'), { recursive: true });
	writeFileSync(resolve(ROOT, `static/models/cast/${FRAME.id}-arms.bin`), Buffer.concat([Buffer.from(outPos.buffer), Buffer.from(outNor.buffer), Buffer.from(outJi.buffer), Buffer.from(outJw.buffer), Buffer.from(outIdx.buffer)]));
	console.log(`wrote src/lib/stage/character/${FRAME.id}.rig.json and static/models/cast/${FRAME.id}-arms.bin`);
}
