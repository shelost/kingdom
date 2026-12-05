#!/usr/bin/env node
/**
 * Fit a made body to a member of the cast, and write what the stage needs of it.
 *
 * The body comes from MakeHuman (CC0 core assets) by way of Blender and the MPFB extension:
 * scripts/blender/make-cast-human.py makes a boy of the right age and people, with eyes, teeth,
 * tongue and lashes, the face's expression units as shape keys, and a 53-bone game skeleton, and
 * writes scripts/blender/<id>.glb. That file is kept, so this script needs no Blender. It
 *
 *   1. opens the arms out into a T-pose (MakeHuman stands with them lowered), carrying the skin
 *      and every expression with them;
 *   2. warps the mesh and its joints together onto the cast member's frame: heights by a piecewise
 *      map, limbs along their own length, girths about each limb's line and the spine, and the
 *      head onto the skull the hair was cut for;
 *   3. weighs the result (volume times the density of a body) and lets the girths in or out until
 *      it is the frame's weight;
 *   4. adds the joints an animation rig wants and the base lacks: forearm twist, fingertips, eyes;
 *   5. poses the skeleton as the figure stands (the pose the clothes are cut in), keeping the
 *      T-pose beside it for retargeting;
 *   6. writes the skeleton as JSON, and as binaries the skin the clothes leave bare: the arms and
 *      hands, and the head and neck with the eyes, mouth and every expression shape.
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
	// where the body's landmarks go: ankle, knee, hip, three of the spine, shoulder, base of the neck
	levels: { foot: 0.075, calf: 0.455, thigh: 0.835, spine_01: 0.935, spine_02: 1.03, spine_03: 1.14, upperarm: 1.257, neck_01: 1.312 },
	hipX: 0.078,
	shoulderX: 0.15,
	upperArm: 0.268,
	foreArm: 0.235,
	hand: 0.17,
	/** Where the arm's line runs, and the leg's, front to back. */
	armZ: -0.03,
	legZ: -0.02,
	trunkZ: -0.012,
	armGirth: 0.78,
	handGirth: 0.82,
	legGirth: 0.82,
	/** The skull the hair and headband were cut for: where the head's landmarks go. */
	head: { halfWidth: 0.0775, chin: 1.375, eyes: 1.476, top: 1.598, back: -0.106, brow: 0.084 },
	/** How much of each lash card is kept. */
	lash: 0.42,
	/** How much larger than life the eyes are drawn. */
	eyeGrow: 0,
	/** Joints set by hand: the neck's own pivots. */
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

const glb = readFileSync(resolve(ROOT, `scripts/blender/${FRAME.id}.glb`));
const jsonLen = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.subarray(20, 20 + jsonLen).toString('utf8'));
const bin = glb.subarray(20 + jsonLen + 8);

const READ = { 5126: ['readFloatLE', 4], 5121: ['readUInt8', 1], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4] };
function accessor(i) {
	const a = gltf.accessors[i];
	const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
	const [get, bytes] = READ[a.componentType];
	const out = new Float64Array(a.count * size);
	if (a.bufferView !== undefined) {
		const bv = gltf.bufferViews[a.bufferView];
		const stride = bv.byteStride ?? size * bytes;
		const off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
		for (let k = 0; k < a.count; k++) for (let c = 0; c < size; c++) out[k * size + c] = bin[get](off + k * stride + c * bytes);
	}
	// a sparse accessor (how the exporter writes a shape that moves few vertices): only the listed ones differ
	if (a.sparse) {
		const iv = gltf.bufferViews[a.sparse.indices.bufferView];
		const vv = gltf.bufferViews[a.sparse.values.bufferView];
		const [iget, ibytes] = READ[a.sparse.indices.componentType];
		const io = (iv.byteOffset ?? 0) + (a.sparse.indices.byteOffset ?? 0);
		const vo = (vv.byteOffset ?? 0) + (a.sparse.values.byteOffset ?? 0);
		for (let k = 0; k < a.sparse.count; k++) {
			const at = bin[iget](io + k * ibytes);
			for (let c = 0; c < size; c++) out[at * size + c] = bin[get](vo + (k * size + c) * bytes);
		}
	}
	if (a.normalized) for (let k = 0; k < out.length; k++) out[k] /= bytes === 1 ? 255 : 65535;
	return { count: a.count, size, data: out };
}

// the node tree, with world transforms at rest (arms lowered, as MakeHuman stands)
const nodes = gltf.nodes.map((n, i) => {
	const o = new THREE.Object3D();
	o.name = n.name ?? `node${i}`;
	if (n.translation) o.position.fromArray(n.translation);
	if (n.rotation) o.quaternion.fromArray(n.rotation);
	return o;
});
gltf.nodes.forEach((n, i) => (n.children ?? []).forEach((c) => nodes[i].add(nodes[c])));
const top = new THREE.Object3D();
for (const n of nodes) if (!n.parent) top.add(n);
top.updateMatrixWorld(true);

const skinDef = gltf.skins[0];
const joints = skinDef.joints.map((j) => nodes[j]);
// (the figure's bones are named as the earlier base named them)
for (const j of joints) if (j.name === 'head') j.name = 'Head';
const jointName = joints.map((j) => j.name);
const J = (name) => jointName.indexOf(name);

// one mesh in five parts: skin, eyes, teeth, tongue, lashes
const PARTS = ['skin', 'eye', 'teeth', 'tongue', 'lash'];
const mesh = gltf.meshes[0];
const SHAPES = mesh.extras.targetNames;
const prims = mesh.primitives.map((p) => ({
	part: PARTS.indexOf(gltf.materials[p.material].name),
	P: accessor(p.attributes.POSITION),
	JI: accessor(p.attributes.JOINTS_0),
	JW: accessor(p.attributes.WEIGHTS_0),
	IDX: accessor(p.indices),
	T: p.targets.map((t) => accessor(t.POSITION))
}));
const N = prims.reduce((n, p) => n + p.P.count, 0);
const P = { count: N, data: new Float64Array(N * 3) };
const JI = { data: new Float64Array(N * 4) };
const JW = { data: new Float64Array(N * 4) };
const PART = new Uint8Array(N);
/** Each expression shape, as how far it moves every vertex. */
const SHAPE = SHAPES.map(() => new Float64Array(N * 3));
const idx = [];
let skinTris = 0;
{
	let at = 0;
	for (const p of prims) {
		P.data.set(p.P.data, at * 3);
		JI.data.set(p.JI.data, at * 4);
		JW.data.set(p.JW.data, at * 4);
		PART.fill(p.part, at, at + p.P.count);
		p.T.forEach((t, k) => SHAPE[k].set(t.data, at * 3));
		for (const i of p.IDX.data) idx.push(i + at);
		if (p.part === 0) skinTris = idx.length;
		at += p.P.count;
	}
}
const IDX = { count: idx.length, data: Uint32Array.from(idx) };
for (let i = 0; i < N; i++) {
	const s = JW.data[i * 4] + JW.data[i * 4 + 1] + JW.data[i * 4 + 2] + JW.data[i * 4 + 3] || 1;
	for (let c = 0; c < 4; c++) JW.data[i * 4 + c] /= s;
}

/* ------------------------------------------------------------------ into the T-pose */

{
	const bind = joints.map((j) => j.matrixWorld.clone().invert());
	const at = (o) => o.getWorldPosition(new THREE.Vector3());
	const _p = new THREE.Quaternion();
	const aimAt = (bone, child, dir) => {
		const q = new THREE.Quaternion().setFromUnitVectors(at(child).sub(at(bone)).normalize(), dir);
		bone.parent.getWorldQuaternion(_p);
		bone.quaternion.premultiply(_p).premultiply(q).premultiply(_p.invert());
		bone.updateMatrixWorld(true);
	};
	for (const [x, s] of [
		['_l', 1],
		['_r', -1]
	]) {
		const out = new THREE.Vector3(s, 0, 0);
		aimAt(joints[J(`upperarm${x}`)], joints[J(`lowerarm${x}`)], out);
		aimAt(joints[J(`lowerarm${x}`)], joints[J(`hand${x}`)], out);
		aimAt(joints[J(`hand${x}`)], joints[J(`middle_01${x}`)], out);
	}
	const move = joints.map((j, k) => j.matrixWorld.clone().multiply(bind[k]));
	const v = new THREE.Vector3();
	const acc = new THREE.Vector3();
	const carry = (src, i, point) => {
		acc.set(0, 0, 0);
		for (let c = 0; c < 4; c++) {
			const wgt = JW.data[i * 4 + c];
			if (wgt <= 0) continue;
			v.fromArray(src, i * 3);
			if (point) v.applyMatrix4(move[JI.data[i * 4 + c]]);
			else v.transformDirection(move[JI.data[i * 4 + c]]).multiplyScalar(Math.hypot(src[i * 3], src[i * 3 + 1], src[i * 3 + 2]));
			acc.addScaledVector(v, wgt);
		}
		acc.toArray(src, i * 3);
	};
	for (let i = 0; i < N; i++) {
		carry(P.data, i, true);
		for (const d of SHAPE) if (d[i * 3] || d[i * 3 + 1] || d[i * 3 + 2]) carry(d, i, false);
	}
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
const headW = sumOf(/^Head$/);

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

// the model's own landmarks, read off its joints and its skin
const jp = (n) => joints[J(n)].getWorldPosition(new THREE.Vector3());
const M = (() => {
	let tipX = 0;
	let topY = 0;
	for (let i = 0; i < N; i++) {
		tipX = Math.max(tipX, Math.abs(P.data[i * 3]));
		topY = Math.max(topY, P.data[i * 3 + 1]);
	}
	// the head: the eyes' height, the chin, the brow's front, the back of the skull, the width above the ears
	let eyes = 0;
	let eyeN = 0;
	for (let i = 0; i < N; i++)
		if (PART[i] === 1) {
			eyes += P.data[i * 3 + 1];
			eyeN++;
		}
	eyes /= eyeN;
	let chin = Infinity;
	let back = Infinity;
	let brow = -Infinity;
	let half = 0;
	for (let i = 0; i < N; i++) {
		if (PART[i] !== 0 || headW[i] < 0.9) continue;
		const [x, y, z] = [P.data[i * 3], P.data[i * 3 + 1], P.data[i * 3 + 2]];
		back = Math.min(back, z);
		if (Math.abs(x) < 0.012 && z > 0.02) chin = Math.min(chin, y);
		if (Math.abs(y - (eyes + 0.045)) < 0.008) brow = Math.max(brow, z);
		if (y > eyes + 0.04) half = Math.max(half, Math.abs(x));
	}
	return {
		shoulderX: jp('upperarm_l').x,
		elbowX: jp('lowerarm_l').x,
		wristX: jp('hand_l').x,
		tipX,
		armY: jp('upperarm_l').y,
		armZ: jp('upperarm_l').z,
		hipX: jp('thigh_l').x,
		legZ: jp('thigh_l').z,
		spineZ: jp('spine_02').z,
		neckY: jp('neck_01').y,
		topY,
		head: { eyes, chin, back, brow, half }
	};
})();
// heights: each landmark of the model, and where the frame puts it
FRAME.heights = [[0, 0], ...Object.entries(FRAME.levels).map(([n, y]) => [jp(J(n) < 0 ? `${n}_l` : n).y, y])];
// The head is scaled as one piece, the same every way, so it keeps MakeHuman's proportions: its
// depth from brow to the back of the skull matches the skull the hair was cut for, and its eyes sit
// at the frame's eye height. (Scaling width, height and depth apart, onto that skull's measurements,
// squeezed the face and crowded its features.)
const HEAD_SCALE = (FRAME.head.brow - FRAME.head.back) / (M.head.brow - M.head.back);
FRAME.head.chin = FRAME.head.eyes - (M.head.eyes - M.head.chin) * HEAD_SCALE;
FRAME.head.top = FRAME.head.eyes + (M.topY - M.head.eyes) * HEAD_SCALE;
FRAME.head.halfWidth = M.head.half * HEAD_SCALE;
console.log('head scale', HEAD_SCALE.toFixed(3), 'chin', FRAME.head.chin.toFixed(3), 'top', FRAME.head.top.toFixed(3), 'half width', FRAME.head.halfWidth.toFixed(4));
FRAME.heights.push([M.head.chin, FRAME.head.chin], [M.head.eyes, FRAME.head.eyes], [M.topY, FRAME.head.top]);
for (let i = 1; i < FRAME.heights.length; i++) if (FRAME.heights[i][0] <= FRAME.heights[i - 1][0]) throw new Error(`landmarks out of order at ${i}: ${JSON.stringify(FRAME.heights)}`);

function warper(F, girth) {
	const Y = pw(F.heights);
	// the trunk comes in with the shoulders
	const wide = () => F.shoulderX / M.shoulderX;
	const deep = wide;
	const H = F.head;
	const hs = HEAD_SCALE;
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
		[M.wristX - 0.07, F.armGirth * 1.02],
		[M.wristX, F.handGirth],
		[M.tipX, F.handGirth]
	]);
	const armY = Y(M.armY);
	const trunk = (x, y, z, o) => {
		// the neck is not let out with the trunk: weight goes on below the shoulders
		const g = girth + (1 - girth) * Math.min(1, Math.max(0, (y - M.armY) / (M.neckY - M.armY)));
		o[0] = x * wide(y) * g;
		o[1] = Y(y);
		o[2] = F.trunkZ + (z - M.spineZ) * deep(y) * g;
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
	// the head keeps its own shape and is laid onto the skull the hair was cut for
	const head = (x, y, z, o) => {
		o[0] = x * hs;
		o[1] = H.eyes + (y - M.head.eyes) * hs;
		o[2] = H.back + (z - M.head.back) * hs;
	};
	const a = [0, 0, 0];
	const b = [0, 0, 0];
	const c = [0, 0, 0];
	const d = [0, 0, 0];
	return {
		point(x, y, z, wa, wl, wh, out) {
			trunk(x, y, z, a);
			arm(x, y, z, b);
			leg(x, y, z, c);
			head(x, y, z, d);
			const wt = Math.max(0, 1 - wa - wl - wh);
			for (let k = 0; k < 3; k++) out[k] = a[k] * wt + b[k] * wa + c[k] * wl + d[k] * wh;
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
		w.point(P.data[i * 3], P.data[i * 3 + 1], P.data[i * 3 + 2], armW[i], legW[i], headW[i], o);
		pos.set(o, i * 3);
	}
	return { pos, w };
}

function volume(pos) {
	let v = 0;
	// (the skin alone: the eyes and the mouth's parts are inside it)
	for (let t = 0; t < skinTris; t += 3) {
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

// A drawn face, not a cast of one: the eyes are a little larger than life. Everything near each
// eye (ball, lids, lashes, socket) grows about its centre, dying away across the cheek and brow.
const grow = new Float32Array(N).fill(1);
for (const sgn of [1, -1]) {
	const c = [0, 0, 0];
	let n = 0;
	for (let i = 0; i < N; i++)
		if (PART[i] === 1 && pos[i * 3] * sgn > 0) {
			for (let k = 0; k < 3; k++) c[k] += pos[i * 3 + k];
			n++;
		}
	for (let k = 0; k < 3; k++) c[k] /= n;
	for (let i = 0; i < N; i++) {
		if (PART[i] === 0 && headW[i] < 0.5) continue;
		if (pos[i * 3] * sgn < 0) continue;
		const r = Math.hypot(pos[i * 3] - c[0], pos[i * 3 + 1] - c[1], pos[i * 3 + 2] - c[2]);
		// (the ball itself a little less, and set back a hair, so a closed lid covers it)
		const f = (1 + FRAME.eyeGrow * Math.exp(-((r / 0.027) ** 2))) * (PART[i] === 1 ? 1 - FRAME.eyeGrow / 3 : 1);
		for (let k = 0; k < 3; k++) pos[i * 3 + k] = c[k] + (pos[i * 3 + k] - c[k]) * f;
		grow[i] = f;
	}
}

// The lashes are cards standing off the lid's edge, made to carry a picture of hairs. Drawn solid
// they are a heavy bar, so each is cut down to a line along the lid: its free edge is drawn most of
// the way back to the edge it grows from.
const lashRoot = new Int32Array(N).fill(-1);
{
	const skinNear = [];
	for (let i = 0; i < N; i++) if (PART[i] === 0 && headW[i] > 0.5 && Math.abs(pos[i * 3 + 1] - FRAME.head.eyes) < 0.03) skinNear.push(i);
	const lash = [];
	for (let i = 0; i < N; i++) if (PART[i] === 4) lash.push(i);
	const d2 = (i, j) => (pos[i * 3] - pos[j * 3]) ** 2 + (pos[i * 3 + 1] - pos[j * 3 + 1]) ** 2 + (pos[i * 3 + 2] - pos[j * 3 + 2]) ** 2;
	const onLid = lash.map((i) => Math.sqrt(Math.min(...skinNear.map((j) => d2(i, j)))));
	const cut = Math.min(...onLid) + 0.0012;
	const roots = lash.filter((_, k) => onLid[k] <= cut);
	lash.forEach((i, k) => {
		if (onLid[k] <= cut) return;
		let best = roots[0];
		for (const r of roots) if (d2(i, r) < d2(i, best)) best = r;
		lashRoot[i] = best;
		for (let c = 0; c < 3; c++) pos[i * 3 + c] = pos[best * 3 + c] + (pos[i * 3 + c] - pos[best * 3 + c]) * (pos[best * 3 + 1] < FRAME.head.eyes - 0.0015 ? 0.03 : FRAME.lash);
	});
}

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

/** A new bone at a place in the figure, hung from a named bone and square to it. */
function addBone(name, parent, place) {
	const b = new THREE.Bone();
	b.name = name;
	const p = bones[names.indexOf(parent)];
	p.add(b);
	b.position.copy(p.worldToLocal(new THREE.Vector3(...place)));
	names.push(name);
	bones.push(b);
	parentOf.push(names.indexOf(parent));
	b.updateMatrixWorld(true);
	return names.length - 1;
}
// fingertips: the far end of each finger's last joint
for (const [x, sgn] of [
	['_l', 1],
	['_r', -1]
])
	for (const f of ['thumb', 'index', 'middle', 'ring', 'pinky']) {
		const last = J(`${f}_03${x}`);
		let tip = null;
		for (let i = 0; i < N; i++) {
			let wgt = 0;
			for (let c = 0; c < 4; c++) if (JI.data[i * 4 + c] === last) wgt += JW.data[i * 4 + c];
			if (wgt > 0.5 && (!tip || pos[i * 3] * sgn > tip[0] * sgn)) tip = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
		}
		addBone(`${f}_04_leaf${x}`, `${f}_03${x}`, tip);
	}
// the eyes turn on joints of their own, at their centres
const EYES = {};
for (const [x, sgn] of [
	['_l', 1],
	['_r', -1]
]) {
	const c = [0, 0, 0];
	let n = 0;
	for (let i = 0; i < N; i++)
		if (PART[i] === 1 && pos[i * 3] * sgn > 0) {
			for (let k = 0; k < 3; k++) c[k] += pos[i * 3 + k];
			n++;
		}
	const centre = c.map((v) => v / n);
	let r = 0;
	for (let i = 0; i < N; i++) if (PART[i] === 1 && pos[i * 3] * sgn > 0) r = Math.max(r, Math.hypot(pos[i * 3] - centre[0], pos[i * 3 + 1] - centre[1], pos[i * 3 + 2] - centre[2]));
	const at = addBone(`eye${x}`, 'Head', centre);
	EYES[`eye${x}`] = { at: centre.map((v) => +v.toFixed(5)), radius: +r.toFixed(5) };
	for (let i = 0; i < N; i++)
		if (PART[i] === 1 && pos[i * 3] * sgn > 0) {
			ji.set([at, 0, 0, 0], i * 4);
			jw.set([1, 0, 0, 0], i * 4);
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

// The whole body below the head: the clothes are things worn on it, not a stand-in for it. Where
// cloth lies on it (everywhere but the forearms and hands) the skin is drawn in a few millimetres,
// the way a costumed figure's body is always tucked, so no layer has to share a surface with it.
const inHead = (i) => PART[i] !== 0 || (armW[i] < 0.2 && pos[i * 3 + 1] > 1.262 + 0.55 * Math.max(0, Math.abs(pos[i * 3]) - 0.05));
const keep = new Int32Array(N).fill(-1);
const tris = [];
const from = FRAME.shoulderX + FRAME.upperArm * 0.3;
for (let t = 0; t < skinTris; t += 3) {
	const v = [IDX.data[t], IDX.data[t + 1], IDX.data[t + 2]];
	if (!v.every(inHead)) tris.push(...v);
}
const TUCK = 0.006;
// What the stage keeps cloth out of on the trunk (hallakgungi.ts): rounded bars across the hips, the
// waist, the chest and the shoulders, and the neck. The trunk is drawn in toward the spine until it
// sits a centimetre inside them, so nothing worn on it can meet it.
const BARS = [
	[0.065, 0.88, -0.008, 0.1],
	[0.05, 1.06, 0, 0.092],
	[0.075, 1.2, -0.004, 0.1],
	[0.14, 1.265, -0.02, 0.052]
];
const inBars = (x, y, z) => {
	let d = Math.hypot(x, Math.max(0, 1.31 - y), z + 0.03) - 0.046;
	for (const [h, by, bz, r] of BARS) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(x) - h), y - by, z - bz) - r);
	return d;
};
const tuckedAt = (i) => {
	const x = pos[i * 3];
	const y = pos[i * 3 + 1];
	const z = pos[i * 3 + 2];
	const ax = Math.abs(x);
	const bare = armW[i] > 0.3 ? Math.min(1, Math.max(0, (ax - (from - 0.05)) / 0.05)) : 0;
	const neck = Math.min(1, Math.max(0, (1.262 + 0.55 * Math.max(0, ax - 0.05) - y) / 0.02));
	// (the robe's shoulder lies close on the top of the arm: more room there)
	const k = (1 - bare) * neck * (armW[i] > 0.3 || y > 1.2 ? 2.4 : 1);
	const out = [x - nor[i * 3] * TUCK * k, y - nor[i * 3 + 1] * TUCK * k, z - nor[i * 3 + 2] * TUCK * k];
	const trunk = armW[i] < 0.3 ? Math.min(1, Math.max(0, (y - 0.82) / 0.06)) * neck : 0;
	if (trunk > 0 && inBars(out[0], y, out[2]) > -0.01) {
		// toward the spine at this height, as far as it takes
		let lo = 0;
		let hi = 1;
		for (let n = 0; n < 18; n++) {
			const mid = (lo + hi) / 2;
			if (inBars(out[0] * mid, y, -0.012 + (out[2] + 0.012) * mid) > -0.01) hi = mid;
			else lo = mid;
		}
		const f = 1 + (lo - 1) * trunk;
		out[0] *= f;
		out[2] = -0.012 + (out[2] + 0.012) * f;
	}
	return out;
};
let count = 0;
for (const i of tris) if (keep[i] < 0) keep[i] = count++;
const outPos = new Float32Array(count * 3);
const outNor = new Float32Array(count * 3);
const outJi = new Uint8Array(count * 4);
const outJw = new Uint8Array(count * 4);
for (let i = 0; i < N; i++) {
	const k = keep[i];
	if (k < 0) continue;
	outPos.set(tuckedAt(i), k * 3);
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

/* ------------------------------------------------------------------ the head, and what the face can do */

/** The weights of some vertices as bytes that still sum to one. */
function packed(list) {
	const oi = new Uint8Array(list.length * 4);
	const ow = new Uint8Array(list.length * 4);
	list.forEach((i, k) => {
		const q = [0, 1, 2, 3].map((c) => Math.round(jw[i * 4 + c] * 255));
		q[q.indexOf(Math.max(...q))] += 255 - q.reduce((a, b) => a + b, 0);
		for (let c = 0; c < 4; c++) {
			oi[k * 4 + c] = ji[i * 4 + c];
			ow[k * 4 + c] = q[c];
		}
	});
	return [oi, ow];
}
const pad4 = (b) => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))]) : b);

// the head and the neck down into the collar, with the eyes, the mouth's parts and the lashes
const headTris = [];
for (let t = 0; t < IDX.count; t += 3) {
	const v = [IDX.data[t], IDX.data[t + 1], IDX.data[t + 2]];
	if (v.every(inHead)) headTris.push(...v);
}
const hKeep = new Int32Array(N).fill(-1);
const hList = [];
for (const i of headTris)
	if (hKeep[i] < 0) {
		hKeep[i] = hList.length;
		hList.push(i);
	}
if (hList.length > 65535) throw new Error('the head has too many vertices for 16-bit indices');
const hPos = new Float32Array(hList.length * 3);
const hNor = new Float32Array(hList.length * 3);
const hPart = new Uint8Array(hList.length);
hList.forEach((i, k) => {
	hPos.set(pos.subarray(i * 3, i * 3 + 3), k * 3);
	hNor.set(nor.subarray(i * 3, i * 3 + 3), k * 3);
	hPart[k] = PART[i];
});
// Skin with other skin in front of it, seen from straight ahead, is the inside of the mouth or a nostril: marked (8 added to its part), so the stage can leave it dark and without an outline.
const MOUTH = { seam: 0, corner: [0, 0] };
{
	const H = FRAME.head;
	const box = (k) => hPart[k] === 0 && Math.abs(hPos[k * 3]) < 0.035 && hPos[k * 3 + 1] > H.eyes - 0.1 && hPos[k * 3 + 1] < H.eyes - 0.02 && hPos[k * 3 + 2] > -0.03;
	const T = [];
	for (let t = 0; t < headTris.length; t += 3) {
		const a = hKeep[headTris[t]];
		const b = hKeep[headTris[t + 1]];
		const c = hKeep[headTris[t + 2]];
		if (box(a) || box(b) || box(c)) T.push(a, b, c);
	}
	const hidden = [];
	for (let k = 0; k < hList.length; k++) {
		if (!box(k)) continue;
		// (the lips themselves face out; what is behind them faces back or across)
		const out = hNor[k * 3 + 2] > 0.25;
		const x = hPos[k * 3];
		const y = hPos[k * 3 + 1];
		const z = hPos[k * 3 + 2];
		for (let t = 0; t < T.length; t += 3) {
			const [a, b, c] = [T[t], T[t + 1], T[t + 2]];
			if (a === k || b === k || c === k) continue;
			const ax = hPos[a * 3] - x, ay = hPos[a * 3 + 1] - y;
			const bx = hPos[b * 3] - x, by = hPos[b * 3 + 1] - y;
			const cx = hPos[c * 3] - x, cy = hPos[c * 3 + 1] - y;
			const w0 = bx * cy - by * cx, w1 = cx * ay - cy * ax, w2 = ax * by - ay * bx;
			if (!((w0 >= 0 && w1 >= 0 && w2 >= 0) || (w0 <= 0 && w1 <= 0 && w2 <= 0))) continue;
			const sum = w0 + w1 + w2;
			if (Math.abs(sum) < 1e-12) continue;
			const zt = (w0 * hPos[a * 3 + 2] + w1 * hPos[b * 3 + 2] + w2 * hPos[c * 3 + 2]) / sum;
			if (zt > z + (out ? 0.006 : 0.0015)) {
				hidden.push(k);
				break;
			}
		}
	}
	// (the nostrils are left as skin: two dark holes are the first thing a drawn face leaves out)
	for (const k of hidden) if (hPos[k * 3 + 1] - H.eyes < -0.045) hPart[k] += 8;
	// where the lips meet, for the paint: the hidden skin nearest the front on the midline, and the hidden skin furthest out
	let best = -Infinity;
	for (const k of hidden) {
		const y = hPos[k * 3 + 1] - H.eyes;
		if (y > -0.045) continue; // a nostril
		if (Math.abs(hPos[k * 3]) < 0.005 && hPos[k * 3 + 2] > best) {
			best = hPos[k * 3 + 2];
			MOUTH.seam = y;
		}
		if (Math.abs(hPos[k * 3]) > MOUTH.corner[0]) MOUTH.corner = [Math.abs(hPos[k * 3]), y];
	}
	console.log('mouth', hidden.length, 'hidden;', JSON.stringify(MOUTH));
}
const [hJi, hJw] = packed(hList);
const hIdx = Uint16Array.from(headTris, (i) => hKeep[i]);
// each shape as the vertices it moves and how far, in the fitted body: sparse, and 16 bits a number
const shapes = [];
const shapeBufs = [];
{
	const a = [0, 0, 0];
	const b0 = [0, 0, 0];
	let most = 0;
	const moved = SHAPE.map((d) => {
		const at = [];
		const by = [];
		hList.forEach((own, k) => {
			// a lash moves exactly as the lid's edge under it does
			const i = lashRoot[own] >= 0 ? lashRoot[own] : own;
			if (!d[i * 3] && !d[i * 3 + 1] && !d[i * 3 + 2]) return;
			w.point(P.data[i * 3] + d[i * 3], P.data[i * 3 + 1] + d[i * 3 + 1], P.data[i * 3 + 2] + d[i * 3 + 2], armW[i], legW[i], headW[i], a);
			w.point(P.data[i * 3], P.data[i * 3 + 1], P.data[i * 3 + 2], armW[i], legW[i], headW[i], b0);
			const delta = [(a[0] - b0[0]) * grow[i], (a[1] - b0[1]) * grow[i], (a[2] - b0[2]) * grow[i]];
			if (Math.hypot(...delta) < 2e-5) return;
			at.push(k);
			by.push(...delta);
			most = Math.max(most, ...delta.map(Math.abs));
		});
		return { at, by };
	});
	const unit = most / 32767;
	moved.forEach((mv, k) => {
		shapes.push({ name: SHAPES[k], count: mv.at.length });
		shapeBufs.push(pad4(Buffer.from(Uint16Array.from(mv.at).buffer)), pad4(Buffer.from(Int16Array.from(mv.by, (v) => Math.round(v / unit)).buffer)));
	});
	shapes.unit = unit;
}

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
console.log(`bones ${bones.length}, arms ${count} vertices, ${tris.length / 3} triangles; head ${hList.length} vertices, ${headTris.length / 3} triangles, ${shapes.length} shapes`);
console.log('model', JSON.stringify(M, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v)));
console.log('trunk, without the arms:');
for (const y of [1.3, 1.25, 1.2, 1.15, 1.1, 1.05, 1.0, 0.95, 0.9, 0.85, 0.8]) console.log('  ' + section(y, (i) => armW[i] < 0.5));
for (const n of ['upperarm_l', 'lowerarm_l', 'hand_l', 'middle_tip_l', 'upperarm_r', 'lowerarm_r', 'hand_r', 'middle_tip_r', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'foot_r', 'neck_01', 'Head', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'pelvis']) console.log(`  ${n.padEnd(14)} ${standAt[n].join(', ')}`);

if (!REPORT) {
	const rig = {
		about: `Fitted from a MakeHuman body (CC0 core assets, made with MPFB) by scripts/build-cast-body.mjs. Do not edit by hand.`,
		id: FRAME.id,
		stature: FRAME.stature,
		mass: +kg.toFixed(2),
		// name, parent, place in the parent, turn in the T-pose, turn as he stands
		bones: bones.map((b, i) => ({ name: b.name, parent: parentOf[i] < 0 ? null : names[parentOf[i]], p: b.position.toArray().map(r6), t: tpose[i].toArray().map(r6), s: stand[i].toArray().map(r6) })),
		joints: standAt,
		skin: { file: `/models/cast/${FRAME.id}-arms.bin`, vertices: count, indices: outIdx.length },
		eyes: EYES,
		// position, normal, joints, weights, part (padded to 4), index (padded to 4), then for each shape its vertices (u16, padded) and moves (i16 x 3, padded)
		head: { file: `/models/cast/${FRAME.id}-head.bin`, vertices: hList.length, indices: hIdx.length, parts: PARTS, unit: shapes.unit, shapes: shapes.map((x) => ({ name: x.name, count: x.count })) }
	};
	writeFileSync(resolve(ROOT, `src/lib/stage/character/${FRAME.id}.rig.json`), JSON.stringify(rig) + '\n');
	mkdirSync(resolve(ROOT, 'static/models/cast'), { recursive: true });
	writeFileSync(resolve(ROOT, `static/models/cast/${FRAME.id}-arms.bin`), Buffer.concat([Buffer.from(outPos.buffer), Buffer.from(outNor.buffer), Buffer.from(outJi.buffer), Buffer.from(outJw.buffer), Buffer.from(outIdx.buffer)]));
	writeFileSync(resolve(ROOT, `static/models/cast/${FRAME.id}-head.bin`), Buffer.concat([Buffer.from(hPos.buffer), Buffer.from(hNor.buffer), Buffer.from(hJi.buffer), Buffer.from(hJw.buffer), pad4(Buffer.from(hPart.buffer)), pad4(Buffer.from(hIdx.buffer)), ...shapeBufs]));
	console.log(`wrote src/lib/stage/character/${FRAME.id}.rig.json, static/models/cast/${FRAME.id}-arms.bin and -head.bin`);
}
