import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * The body under the clothes in the hall of dress: a man and a woman from MakeHuman (CC0; made by
 * scripts/blender/make-hall-human.py, see static/models/mh/LICENSE.txt), in place of a form lofted
 * from ellipses. Each is a skinned mesh on MakeHuman's game skeleton, fingers and all. Here it is
 * given a build, posed, and baked to plain geometry at the hall's standard height of 1.72 m, and then
 * measured: the trunk, the legs and the head as sections by height, the arms as radii along their
 * length. Every garment is cut from those measures, so the cloth lies on this body and not on a
 * guess at it.
 *
 * The models are loaded once (`loadBodies`), before the hall is built. If they cannot be had, the
 * hall falls back to its lofted form. The hall's first bodies, Quaternius's "Universal Base
 * Characters" (CC0, static/models/ubc), still load with `loadBodies('/models/ubc/')`: they are drawn
 * as comic-book heroes, so they take their own table of builds.
 */

const H0 = 1.72;
/** Where the hall sets what is worn on the head, front to back. */
const HEAD_Z = -0.005;

/* ------------------------------------------------------------------ builds */

/** How a body differs from the model as drawn. Girths are multipliers; `shoulders`, `drop` are metres and radians. */
export type Build = {
	/** Chest and shoulders across, and front to back. */
	chest?: number;
	chestDepth?: number;
	/** The breast alone, forward of the spine. */
	bust?: number;
	waist?: number;
	/** The belly alone, forward of the spine. */
	belly?: number;
	hips?: number;
	/** The seat alone, behind the spine. */
	seat?: number;
	arms?: number;
	legs?: number;
	neck?: number;
	/** The shoulders let down: radians the collarbones slope below the model's. */
	drop?: number;
	head?: number;
};

export type BuildName = 'average' | 'heroic' | 'large' | 'stout' | 'slight' | 'elder' | 'youth' | 'child' | 'curvy';

/** The comic-book pack's models are drawn as heroes. These bring them to an ordinary person, the base every other build of theirs starts from. */
const BASE: Record<'man' | 'woman', Required<Build>> = {
	man: { chest: 0.9, chestDepth: 0.9, bust: 1, waist: 1.02, belly: 1, hips: 0.95, seat: 0.9, arms: 0.84, legs: 0.9, neck: 0.9, drop: 0.1, head: 0.97 },
	woman: { chest: 0.97, chestDepth: 0.96, bust: 0.9, waist: 1.04, belly: 1, hips: 0.9, seat: 0.88, arms: 0.9, legs: 0.9, neck: 0.95, drop: 0.1, head: 0.98 }
};

const HERO_BUILDS: Record<BuildName, Build> = {
	average: {},
	/** A fighting man or a god in his strength: nearer the model as drawn. */
	heroic: { chest: 1.07, chestDepth: 1.05, arms: 1.12, legs: 1.06, neck: 1.08, drop: 0.7 },
	/** Tall and heavy: a river god, a dragon king. */
	large: { chest: 1.12, chestDepth: 1.16, waist: 1.2, belly: 1.3, hips: 1.1, arms: 1.16, legs: 1.1, neck: 1.15, drop: 0.9 },
	/** Short and round. */
	stout: { chest: 1.06, chestDepth: 1.12, waist: 1.24, belly: 1.42, hips: 1.1, arms: 1.06, legs: 1.04, neck: 1.12 },
	slight: { chest: 0.94, chestDepth: 0.94, waist: 0.96, hips: 0.96, arms: 0.9, legs: 0.94, neck: 0.94, drop: 1.2 },
	/** Old: thin in the limbs, the shoulders fallen. */
	elder: { chest: 0.95, chestDepth: 0.98, waist: 1.04, belly: 1.08, arms: 0.86, legs: 0.9, neck: 0.92, drop: 1.5 },
	youth: { chest: 0.93, chestDepth: 0.93, waist: 0.97, hips: 0.95, arms: 0.88, legs: 0.93, neck: 0.92, drop: 1.1, head: 1.03 },
	/** A child: a larger head on a narrow body. */
	child: { chest: 0.88, chestDepth: 0.92, bust: 0.7, waist: 1.02, hips: 0.9, seat: 0.95, arms: 0.84, legs: 0.9, neck: 0.9, drop: 1.2, head: 1.16 },
	/** A full figure: the waist drawn in, the breast and hips left as the model has them. */
	curvy: { chest: 1.0, bust: 1.13, waist: 0.93, hips: 1.08, seat: 1.1, legs: 1.05 }
};

/**
 * MakeHuman's bodies are drawn as ordinary people, so every build of theirs starts close to the model as
 * it is: the head smaller (it is drawn at seven heads to the body, and the hall's caps and helmets are
 * made to a head of eight), and the shoulders let down a little, as dress hangs best.
 * The head is scaled evenly, never by one axis more than another.
 */
const PLAIN: Record<'man' | 'woman', Required<Build>> = {
	man: { chest: 1, chestDepth: 1, bust: 1, waist: 1, belly: 1, hips: 1, seat: 1, arms: 1, legs: 1, neck: 0.95, drop: 0.09, head: 0.9 },
	woman: { chest: 0.95, chestDepth: 1, bust: 1, waist: 1, belly: 1, hips: 1, seat: 1, arms: 1, legs: 1, neck: 0.95, drop: 0.12, head: 0.91 }
};

/**
 * The builds of a MakeHuman body. It is an ordinary person already, so these are smaller steps than the
 * comic pack's, and `drop` is radians added to the slope, not a multiple of the model's.
 */
const BUILDS: Record<BuildName, Build> = {
	average: {},
	/** A fighting man or a god in his strength. */
	heroic: { chest: 1.06, chestDepth: 1.05, waist: 0.99, arms: 1.1, legs: 1.05, neck: 1.06 },
	/** Tall and heavy: a river god, a dragon king. */
	large: { chest: 1.1, chestDepth: 1.14, waist: 1.18, belly: 1.26, hips: 1.08, arms: 1.14, legs: 1.08, neck: 1.12 },
	/** Short and round. */
	stout: { chest: 1.05, chestDepth: 1.1, waist: 1.22, belly: 1.38, hips: 1.08, arms: 1.05, legs: 1.03, neck: 1.1 },
	slight: { chest: 0.95, chestDepth: 0.95, waist: 0.96, hips: 0.97, arms: 0.92, legs: 0.95, neck: 0.95, drop: 0.03 },
	/** Old: thin in the limbs, the shoulders fallen. */
	elder: { chest: 0.96, chestDepth: 0.99, waist: 1.04, belly: 1.08, arms: 0.88, legs: 0.92, neck: 0.94, drop: 0.07 },
	youth: { chest: 0.94, chestDepth: 0.94, waist: 0.97, hips: 0.96, arms: 0.9, legs: 0.94, neck: 0.93, drop: 0.02, head: 1.03 },
	/** A child: a larger head on a narrow body. */
	child: { chest: 0.88, chestDepth: 0.92, bust: 0.7, waist: 1.02, hips: 0.9, seat: 0.95, arms: 0.86, legs: 0.9, neck: 0.9, drop: 0.03, head: 1.16 },
	/** A full figure: the waist drawn in, the breast and hips let out. */
	curvy: { chest: 1.0, bust: 1.1, waist: 0.94, hips: 1.07, seat: 1.08, legs: 1.04 }
};
/** True while the bodies loaded are the comic-book pack and not ordinary people. */
let heroBodies = false;

function resolve(woman: boolean, build: BuildName | Build | undefined): Required<Build> {
	const base = (heroBodies ? BASE : PLAIN)[woman ? 'woman' : 'man'];
	const over = typeof build === 'string' ? (heroBodies ? HERO_BUILDS : BUILDS)[build] : (build ?? {});
	const out = { ...base };
	for (const k of Object.keys(over) as (keyof Build)[]) out[k] = k === 'drop' && !heroBodies ? base.drop + (over.drop ?? 0) : base[k] * (over[k] ?? 1);
	return out;
}

/* ------------------------------------------------------------------ the models */

type Part = { pos: Float32Array; nor: Float32Array; uv: Float32Array; index: Uint32Array; ji: Uint16Array; jw: Float32Array; count: number };

type Raw = {
	root: THREE.Object3D;
	bones: THREE.Bone[];
	byName: Map<string, number>;
	inverses: THREE.Matrix4[];
	rest: { p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3 }[];
	skin: Part;
	brows: Part;
	eyes: Part;
	/** Per vertex of the skin: how much of it belongs to an arm, to the head, to the left leg, to a foot. */
	armW: Float32Array;
	headW: Float32Array;
	legW: Float32Array;
	footW: Float32Array;
	/** The painted skin, where the model comes with one. */
	image: HTMLImageElement | null;
};

let RAW: { man: Raw; woman: Raw; eye: HTMLImageElement | null } | null = null;
let loading: Promise<boolean> | null = null;

const ARM_BONE = /^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/;

function partOf(mesh: THREE.SkinnedMesh): Part {
	const g = mesh.geometry;
	const count = g.attributes.position.count;
	const read = (name: string, size: number): Float32Array => {
		const a = g.attributes[name];
		const out = new Float32Array(count * size);
		if (!a) return out;
		for (let i = 0; i < count; i++) for (let c = 0; c < size; c++) out[i * size + c] = a.getComponent(i, c);
		return out;
	};
	const ji = new Uint16Array(count * 4);
	const sk = g.attributes.skinIndex;
	for (let i = 0; i < count; i++) for (let c = 0; c < 4; c++) ji[i * 4 + c] = sk.getComponent(i, c);
	const jw = read('skinWeight', 4);
	for (let i = 0; i < count; i++) {
		const s = jw[i * 4] + jw[i * 4 + 1] + jw[i * 4 + 2] + jw[i * 4 + 3] || 1;
		for (let c = 0; c < 4; c++) jw[i * 4 + c] /= s;
	}
	const idx = g.index;
	const index = new Uint32Array(idx ? idx.count : count);
	for (let i = 0; i < index.length; i++) index[i] = idx ? idx.getX(i) : i;
	return { pos: read('position', 3), nor: read('normal', 3), uv: read('uv', 2), index, ji, jw, count };
}

function rawOf(scene: THREE.Object3D, image: HTMLImageElement | null): Raw {
	const meshes: THREE.SkinnedMesh[] = [];
	scene.traverse((o) => {
		if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh);
	});
	meshes.sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count);
	const skinMesh = meshes[0];
	const named = (re: RegExp) => meshes.find((x) => re.test((x.material as THREE.Material).name)) ?? meshes[1];
	const bones = skinMesh.skeleton.bones;
	const byName = new Map<string, number>();
	bones.forEach((b, i) => byName.set(b.name, i));
	scene.updateMatrixWorld(true);
	const skin = partOf(skinMesh);
	const sum = (re: RegExp): Float32Array => {
		const pick = bones.map((b) => re.test(b.name));
		const out = new Float32Array(skin.count);
		for (let i = 0; i < skin.count; i++) for (let c = 0; c < 4; c++) if (pick[skin.ji[i * 4 + c]]) out[i] += skin.jw[i * 4 + c];
		return out;
	};
	return {
		root: scene,
		bones,
		byName,
		inverses: skinMesh.skeleton.boneInverses.map((m) => m.clone()),
		rest: bones.map((b) => ({ p: b.position.clone(), q: b.quaternion.clone(), s: b.scale.clone() })),
		skin,
		brows: partOf(named(/Hair/i)),
		eyes: partOf(named(/Eye/i)),
		armW: sum(ARM_BONE),
		headW: sum(/^Head/),
		legW: sum(/^(thigh|calf|foot|ball)_l/),
		footW: sum(/^(foot|ball)/),
		image
	};
}

function loadImage(url: string): Promise<HTMLImageElement> {
	return new Promise((done, fail) => {
		const img = new Image();
		img.onload = () => done(img);
		img.onerror = () => fail(new Error(`could not load ${url}`));
		img.src = url;
	});
}

/**
 * Fetch the two bodies. Resolves `false` if they cannot be had; the hall then stands on its lofted form.
 * MakeHuman's bodies are one file each and their skin is painted here; the comic pack's come with a
 * painted skin and an eye.
 */
export function loadBodies(base = '/models/mh/'): Promise<boolean> {
	if (RAW) return Promise.resolve(true);
	if (loading) return loading;
	const gltf = new GLTFLoader();
	const hero = base.includes('/ubc/');
	const files = hero
		? [gltf.loadAsync(`${base}man.gltf`), gltf.loadAsync(`${base}woman.gltf`), loadImage(`${base}man.jpg`), loadImage(`${base}woman.jpg`), loadImage(`${base}eye.png`)]
		: [gltf.loadAsync(`${base}man.glb`), gltf.loadAsync(`${base}woman.glb`)];
	loading = Promise.all(files as Promise<unknown>[])
		.then((got) => {
			const [man, woman, manSkin, womanSkin, eye] = got as [{ scene: THREE.Object3D }, { scene: THREE.Object3D }, HTMLImageElement?, HTMLImageElement?, HTMLImageElement?];
			RAW = { man: rawOf(man.scene, manSkin ?? null), woman: rawOf(woman.scene, womanSkin ?? null), eye: eye ?? null };
			heroBodies = hero;
			return true;
		})
		.catch((err) => {
			console.warn('stage: the body models did not load; the hall of dress uses its lofted form', err);
			loading = null;
			return false;
		});
	return loading;
}

export const bodiesReady = (): boolean => !!RAW;

/* ------------------------------------------------------------------ posing */

/** Where an arm points: unit vectors for the upper arm, the forearm and the hand, and where the thumb lies. */
export type ArmAim = { up: THREE.Vector3; fore: THREE.Vector3; hand: THREE.Vector3; thumb: THREE.Vector3 };

const _q = new THREE.Quaternion();
const _p = new THREE.Quaternion();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

/** Turn a bone, and all that hangs from it, by a rotation given in the model's own space. */
function turn(bone: THREE.Object3D, world: THREE.Quaternion): void {
	bone.parent!.getWorldQuaternion(_p);
	bone.quaternion.premultiply(_p).premultiply(world);
	bone.quaternion.premultiply(_p.invert());
	bone.updateMatrixWorld(true);
}

const at = (b: THREE.Object3D) => b.getWorldPosition(new THREE.Vector3());

/** The angle from `a` to `b` about `axis`, both taken square to it. */
function about(axis: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3): number {
	const pa = a.clone().addScaledVector(axis, -a.dot(axis));
	const pb = b.clone().addScaledVector(axis, -b.dot(axis));
	if (pa.lengthSq() < 1e-10 || pb.lengthSq() < 1e-10) return 0;
	return Math.atan2(axis.dot(_a.crossVectors(pa, pb)), pa.dot(pb));
}

function setPose(raw: Raw, b: Required<Build>, arms: ArmAim[] | null): void {
	raw.bones.forEach((bone, i) => {
		bone.position.copy(raw.rest[i].p);
		bone.quaternion.copy(raw.rest[i].q);
		bone.scale.copy(raw.rest[i].s);
	});
	raw.root.updateMatrixWorld(true);
	const B = (n: string) => raw.bones[raw.byName.get(n)!];
	B('Head').scale.multiplyScalar(b.head);
	B('Head').updateMatrixWorld(true);
	[1, -1].forEach((s, i) => {
		const x = s > 0 ? '_l' : '_r';
		// the collarbones slope down from the breastbone, and the whole arm with them
		turn(B(`clavicle${x}`), _q.setFromAxisAngle(_a.set(0, 0, 1), -s * b.drop));
		// a narrower chest or hip carries its arm or leg in with it
		const thigh = B(`thigh${x}`);
		const foot = B(`foot${x}`);
		for (const [bone, k] of [
			[B(`upperarm${x}`), b.chest],
			[thigh, b.hips]
		] as [THREE.Bone, number][]) {
			bone.parent!.getWorldQuaternion(_p);
			bone.position.add(_b.set(at(bone).x * (k - 1), 0, 0).applyQuaternion(_p.invert()));
			bone.updateMatrixWorld(true);
		}
		// the legs stand a little closer together than the model's
		// (a body modelled with its feet apart is brought in by as much as it takes to stand the same way)
		const lean = Math.atan2(heroBodies ? Math.abs(at(thigh).x) * 0.2 : Math.abs(at(foot).x) - Math.abs(at(thigh).x) * 0.9, at(thigh).y - at(foot).y);
		turn(thigh, _q.setFromAxisAngle(_a.set(0, 0, 1), -s * lean));
		turn(foot, _q.setFromAxisAngle(_a.set(0, 0, 1), s * lean));
		// the fingers lie a little curled, as a hand at rest
		const hand = B(`hand${x}`);
		const along = at(B(`middle_01${x}`)).sub(at(hand)).normalize();
		const thumbSide = at(B(`index_01${x}`)).sub(at(B(`pinky_01${x}`))).normalize();
		const palm = new THREE.Vector3().crossVectors(along, thumbSide).multiplyScalar(s).normalize();
		const curl = new THREE.Vector3().crossVectors(along, palm).normalize();
		for (const f of ['index', 'middle', 'ring', 'pinky'])
			for (const [j, ang] of [
				['01', 0.3],
				['02', 0.36],
				['03', 0.22]
			] as [string, number][])
				turn(B(`${f}_${j}${x}`), _q.setFromAxisAngle(curl, ang * (f === 'pinky' ? 1.25 : f === 'index' ? 0.8 : 1)));
		if (!arms) return;
		const aim = arms[i];
		const upper = B(`upperarm${x}`);
		const lower = B(`lowerarm${x}`);
		turn(upper, _q.setFromUnitVectors(at(lower).sub(at(upper)).normalize(), aim.up.clone().normalize()));
		turn(lower, _q.setFromUnitVectors(at(hand).sub(at(lower)).normalize(), aim.fore.clone().normalize()));
		const thumbNow = () => at(B(`index_01${x}`)).sub(at(B(`pinky_01${x}`))).normalize();
		// the forearm turns part of the way to bring the thumb round; the wrist does the rest
		const foreAxis = at(hand).sub(at(lower)).normalize();
		turn(lower, _q.setFromAxisAngle(foreAxis, about(foreAxis, thumbNow(), aim.thumb) * 0.45));
		turn(hand, _q.setFromUnitVectors(at(B(`middle_01${x}`)).sub(at(hand)).normalize(), aim.hand.clone().normalize()));
		const handAxis = at(B(`middle_01${x}`)).sub(at(hand)).normalize();
		turn(hand, _q.setFromAxisAngle(handAxis, about(handAxis, thumbNow(), aim.thumb)));
	});
	raw.root.updateMatrixWorld(true);
}

/** An arm hanging by the side: how the body stands to be measured. */
const restAim = (s: number): ArmAim => ({
	up: new THREE.Vector3(s * 0.16, -0.985, -0.03).normalize(),
	fore: new THREE.Vector3(s * 0.07, -0.975, 0.21).normalize(),
	hand: new THREE.Vector3(s * 0.03, -0.98, 0.2).normalize(),
	thumb: new THREE.Vector3(-s * 0.35, 0, 1).normalize()
});

/** Skin a part to the bones as they stand: positions and normals in the model's space. */
function skinned(raw: Raw, part: Part): { pos: Float32Array; nor: Float32Array } {
	const mats = raw.bones.map((bone, i) => new THREE.Matrix4().multiplyMatrices(bone.matrixWorld, raw.inverses[i]).elements);
	const pos = new Float32Array(part.count * 3);
	const nor = new Float32Array(part.count * 3);
	for (let i = 0; i < part.count; i++) {
		const x = part.pos[i * 3];
		const y = part.pos[i * 3 + 1];
		const z = part.pos[i * 3 + 2];
		const nx = part.nor[i * 3];
		const ny = part.nor[i * 3 + 1];
		const nz = part.nor[i * 3 + 2];
		let px = 0;
		let py = 0;
		let pz = 0;
		let qx = 0;
		let qy = 0;
		let qz = 0;
		for (let c = 0; c < 4; c++) {
			const w = part.jw[i * 4 + c];
			if (!w) continue;
			const e = mats[part.ji[i * 4 + c]];
			px += w * (e[0] * x + e[4] * y + e[8] * z + e[12]);
			py += w * (e[1] * x + e[5] * y + e[9] * z + e[13]);
			pz += w * (e[2] * x + e[6] * y + e[10] * z + e[14]);
			qx += w * (e[0] * nx + e[4] * ny + e[8] * nz);
			qy += w * (e[1] * nx + e[5] * ny + e[9] * nz);
			qz += w * (e[2] * nx + e[6] * ny + e[10] * nz);
		}
		const l = Math.hypot(qx, qy, qz) || 1;
		pos.set([px, py, pz], i * 3);
		nor.set([qx / l, qy / l, qz / l], i * 3);
	}
	return { pos, nor };
}

/** The spine's line front to back, in the model's space: what the trunk is let out from. */
const spineZ = () => (heroBodies ? -0.03 : 0.01);

/**
 * Let the body out or take it in. Each bone moves the points it holds about its own line: a limb about
 * its axis, the trunk about the spine (the breast and belly forward of it, the seat behind). A point
 * shared between bones takes its share from each, so the build changes smoothly across a joint.
 */
function girth(raw: Raw, part: Part, pos: Float32Array, b: Required<Build>): void {
	type Op = (x: number, y: number, z: number, out: number[]) => void;
	const head = raw.bones.map((bone) => at(bone));
	const limb = (i: number, to: number, s: number): Op => {
		const h = head[i];
		const d = head[to].clone().sub(h).normalize();
		return (x, y, z, out) => {
			const vx = x - h.x;
			const vy = y - h.y;
			const vz = z - h.z;
			const k = vx * d.x + vy * d.y + vz * d.z;
			out[0] = h.x + d.x * k + (vx - d.x * k) * s;
			out[1] = h.y + d.y * k + (vy - d.y * k) * s;
			out[2] = h.z + d.z * k + (vz - d.z * k) * s;
		};
	};
	const ball = (i: number, s: number): Op => {
		const h = head[i];
		return (x, y, z, out) => {
			out[0] = h.x + (x - h.x) * s;
			out[1] = h.y + (y - h.y) * s;
			out[2] = h.z + (z - h.z) * s;
		};
	};
	const SPINE_Z = spineZ();
	const trunk = (sx: number, front: number, back: number): Op => (x, y, z, out) => {
		out[0] = x * sx;
		out[1] = y;
		out[2] = SPINE_Z + (z - SPINE_Z) * (z > SPINE_Z ? front : back);
	};
	const same: Op = (x, y, z, out) => {
		out[0] = x;
		out[1] = y;
		out[2] = z;
	};
	const I = (n: string) => raw.byName.get(n)!;
	const ops: Op[] = raw.bones.map((bone, i) => {
		const n = bone.name;
		const x = n.endsWith('_r') ? '_r' : '_l';
		if (n.startsWith('upperarm')) return limb(i, I(`lowerarm${x}`), b.arms);
		if (n.startsWith('lowerarm')) return limb(i, I(`hand${x}`), b.arms);
		if (ARM_BONE.test(n)) return ball(I(`hand${x}`), Math.sqrt(b.arms));
		if (n.startsWith('thigh')) return limb(i, I(`calf${x}`), b.legs);
		if (n.startsWith('calf') || n.startsWith('foot') || n.startsWith('ball')) return limb(I(`calf${x}`), I(`foot${x}`), b.legs);
		if (n === 'pelvis') return trunk(b.hips, b.hips * Math.sqrt(b.belly), b.hips * b.seat);
		if (n === 'spine_01') return trunk(b.waist, b.waist * b.belly, b.waist);
		if (n === 'spine_02') return trunk(b.waist, b.waist * Math.sqrt(b.belly), b.waist);
		if (n === 'spine_03' || n.startsWith('clavicle')) return trunk(b.chest, b.chestDepth * b.bust, b.chestDepth);
		if (n === 'neck_01') return trunk(b.neck, b.neck, b.neck);
		return same;
	});
	const out = [0, 0, 0];
	for (let i = 0; i < part.count; i++) {
		const x = pos[i * 3];
		const y = pos[i * 3 + 1];
		const z = pos[i * 3 + 2];
		let px = 0;
		let py = 0;
		let pz = 0;
		for (let c = 0; c < 4; c++) {
			const w = part.jw[i * 4 + c];
			if (!w) continue;
			ops[part.ji[i * 4 + c]](x, y, z, out);
			px += w * out[0];
			py += w * out[1];
			pz += w * out[2];
		}
		pos[i * 3] = px;
		pos[i * 3 + 1] = py;
		pos[i * 3 + 2] = pz;
	}
}

/** Pose and build one part; the shoulders move in or out with the chest so the arm still sits on it. */
function made(raw: Raw, part: Part, b: Required<Build>): { pos: Float32Array; nor: Float32Array } {
	const out = skinned(raw, part);
	girth(raw, part, out.pos, b);
	return out;
}

/* ------------------------------------------------------------------ measuring */

type Row = { y: number; rx: number; rz: number; cx: number; cz: number; gap: number };

/** How far the real body stands outside its fitted ellipse, by height and by angle round it. */
export type Relief = { top: number; step: number; rows: number; bins: number; data: Float32Array };

const BINS = 96;

/** The ellipse's radius at an angle from straight ahead. */
export const ellipseAt = (rx: number, rz: number, a: number): number => 1 / Math.hypot(Math.sin(a) / rx, Math.cos(a) / rz);

/** Read a relief at a height and an angle (radians from straight ahead, toward +X). */
export function reliefAt(g: Relief, y: number, a: number): number {
	const fr = THREE.MathUtils.clamp((g.top - y) / g.step, 0, g.rows - 1);
	const r0 = Math.floor(fr);
	const r1 = Math.min(g.rows - 1, r0 + 1);
	const fa = ((((a / (Math.PI * 2)) % 1) + 1) % 1) * g.bins;
	const a0 = Math.floor(fa) % g.bins;
	const a1 = (a0 + 1) % g.bins;
	const ka = fa - Math.floor(fa);
	const kr = fr - r0;
	const top = g.data[r0 * g.bins + a0] * (1 - ka) + g.data[r0 * g.bins + a1] * ka;
	const bot = g.data[r1 * g.bins + a0] * (1 - ka) + g.data[r1 * g.bins + a1] * ka;
	return top * (1 - kr) + bot * kr;
}

/**
 * Cut the body with level planes. Each cut gives an ellipse as wide and as deep as the body there (the
 * cut of every garment), and a relief: how far the body really stands outside that ellipse at each
 * angle, which is what cloth is laid out over so that no corner of the body comes through it.
 * `pick` says which triangles count; `centred` holds the ellipse on the body's middle line.
 */
function sections(pos: Float32Array, index: Uint32Array, pick: (v: number) => boolean, yTop: number, yBot: number, step: number, centred: boolean): { rows: Row[]; relief: Relief } {
	const n = Math.round((yTop - yBot) / step);
	const pts: number[][] = Array.from({ length: n + 1 }, () => []);
	for (let t = 0; t < index.length; t += 3) {
		const a = index[t];
		const b = index[t + 1];
		const c = index[t + 2];
		if (!pick(a) || !pick(b) || !pick(c)) continue;
		const ya = pos[a * 3 + 1];
		const yb = pos[b * 3 + 1];
		const yc = pos[c * 3 + 1];
		const lo = Math.min(ya, yb, yc);
		const hi = Math.max(ya, yb, yc);
		const r0 = Math.max(0, Math.ceil((yTop - hi) / step));
		const r1 = Math.min(n, Math.floor((yTop - lo) / step));
		for (let r = r0; r <= r1; r++) {
			const y = yTop - r * step;
			for (const [p, q] of [
				[a, b],
				[b, c],
				[c, a]
			]) {
				const y0 = pos[p * 3 + 1];
				const y1 = pos[q * 3 + 1];
				if ((y0 - y) * (y1 - y) > 0 || y0 === y1) continue;
				const k = (y - y0) / (y1 - y0);
				pts[r].push(pos[p * 3] + (pos[q * 3] - pos[p * 3]) * k, pos[p * 3 + 2] + (pos[q * 3 + 2] - pos[p * 3 + 2]) * k);
			}
		}
	}
	const raw: (Row | null)[] = [];
	for (let r = 0; r <= n; r++) {
		const p = pts[r];
		if (p.length < 12) {
			raw.push(null);
			continue;
		}
		let x0 = Infinity;
		let x1 = -Infinity;
		let z0 = Infinity;
		let z1 = -Infinity;
		let gap = Infinity;
		for (let i = 0; i < p.length; i += 2) {
			x0 = Math.min(x0, p[i]);
			x1 = Math.max(x1, p[i]);
			z0 = Math.min(z0, p[i + 1]);
			z1 = Math.max(z1, p[i + 1]);
			gap = Math.min(gap, Math.abs(p[i]));
		}
		raw.push({ y: yTop - r * step, cx: centred ? 0 : (x0 + x1) / 2, cz: (z0 + z1) / 2, rx: Math.max(0.004, centred ? Math.max(-x0, x1) : (x1 - x0) / 2), rz: Math.max(0.004, (z1 - z0) / 2), gap });
	}
	// each row gives a little to its neighbours, so one stray point puts no ridge in a coat
	const near = (r: number, d: number): Row | null => raw[r + d] ?? raw[r];
	const smooth = raw.map((row, r) => {
		if (!row) return null;
		const a = near(r, -1)!;
		const c = near(r, 1)!;
		return { y: row.y, gap: row.gap, rx: (a.rx + row.rx * 2 + c.rx) / 4, rz: (a.rz + row.rz * 2 + c.rz) / 4, cx: (a.cx + row.cx * 2 + c.cx) / 4, cz: (a.cz + row.cz * 2 + c.cz) / 4 };
	});
	const data = new Float32Array((n + 1) * BINS);
	for (let r = 0; r <= n; r++) {
		const row = smooth[r];
		if (!row) continue;
		const p = pts[r];
		// every crossing of a triangle is a short line: walk along it so no angle between its ends is missed
		for (let i = 0; i + 3 < p.length; i += 4) {
			const ax = p[i] - row.cx;
			const az = p[i + 1] - row.cz;
			const bx = p[i + 2] - row.cx;
			const bz = p[i + 3] - row.cz;
			const steps = Math.max(1, Math.ceil((Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)) / (Math.PI * 2)) * BINS * 2));
			for (let j = 0; j <= steps; j++) {
				const x = ax + ((bx - ax) * j) / steps;
				const z = az + ((bz - az) * j) / steps;
				const ang = Math.atan2(x, z);
				const bin = Math.floor(((((ang / (Math.PI * 2)) % 1) + 1) % 1) * BINS) % BINS;
				const over = Math.hypot(x, z) - ellipseAt(row.rx, row.rz, ang);
				if (over > data[r * BINS + bin]) data[r * BINS + bin] = over;
			}
		}
	}
	// a bin takes the greater of itself and its neighbours: cloth clears the body between samples too
	const wide = new Float32Array(data.length);
	for (let r = 0; r <= n; r++)
		for (let b = 0; b < BINS; b++) {
			let m = 0;
			for (const dr of [-1, 0, 1]) {
				const rr = r + dr;
				if (rr < 0 || rr > n) continue;
				for (const db of [-1, 0, 1]) m = Math.max(m, data[rr * BINS + ((b + db + BINS) % BINS)] * (dr || db ? 0.85 : 1));
			}
			wide[r * BINS + b] = m;
		}
	// cloth does not follow every hollow: it spans from height to height. The relief it is laid over is the
	// body's, spread two samples each way and then evened out, which is never less than the body's own, so
	// two layers cut to different measures are carried out alike and stay one over the other
	const K = 2;
	const spread = new Float32Array(data.length);
	const soft = new Float32Array(data.length);
	for (const [from, to, fn] of [
		[wide, spread, Math.max],
		[spread, soft, (a: number, b: number) => a + b]
	] as const) {
		const mean = fn !== Math.max;
		for (let r = 0; r <= n; r++)
			for (let b = 0; b < BINS; b++) {
				let m = 0;
				let count = 0;
				for (let dr = -K; dr <= K; dr++) {
					const rr = Math.min(n, Math.max(0, r + dr));
					for (let db = -K; db <= K; db++) {
						m = fn(m, from[rr * BINS + ((b + db + BINS) % BINS)]);
						count++;
					}
				}
				to[r * BINS + b] = mean ? m / count : m;
			}
	}
	return { rows: smooth.filter((r): r is Row => !!r), relief: { top: yTop, step, rows: n + 1, bins: BINS, data: soft } };
}

/** The measures of a body of one build, standing at 1.72 m. Tables run from the top down. */
export type BodyShape = {
	key: string;
	woman: boolean;
	build: Required<Build>;
	/** The model's metres to the hall's, how far it is lifted to stand on the floor, and how far it is set back so its head stands over the hall's own middle line. */
	k: number;
	lift: number;
	back: number;
	/** Trunk (and below the fork, both legs together): `[height, half-width, half-depth, centre z]`. */
	trunk: number[][];
	/** The left leg: `[height, half-width, half-depth, centre x, centre z]`. */
	leg: number[][];
	/** The head: `[height, half-width, half-depth, centre z]`, from the crown down to the chin. */
	head: number[][];
	/** How far the body stands outside those ellipses: the trunk, the left leg, the head. */
	relief: { trunk: Relief; leg: Relief; head: Relief };
	chin: number;
	top: number;
	/** Where the neck leaves the shoulders. */
	neck: number;
	eyeY: number;
	eyeZ: number;
	/** The left shoulder joint, and the lengths of the upper arm, the forearm and the hand. */
	shoulder: THREE.Vector3;
	upper: number;
	fore: number;
	hand: number;
	/** The left ankle, and the foot from heel to toe. */
	ankle: THREE.Vector3;
	heel: number;
	toe: number;
	fork: number;
};

const SHAPES = new Map<string, BodyShape | null>();

/** The measures of a body, or `null` when the models are not loaded. */
export function bodyShape(woman: boolean, build?: BuildName | Build): BodyShape | null {
	if (!RAW) return null;
	const b = resolve(woman, build);
	const key = `${woman ? 'w' : 'm'}:${Object.values(b)
		.map((v) => v.toFixed(3))
		.join(',')}`;
	const hit = SHAPES.get(key);
	if (hit !== undefined) return hit;
	const raw = woman ? RAW.woman : RAW.man;
	// measured with the arms hanging: held out, the skin of the armpit draws the chest wide
	setPose(raw, b, [1, -1].map(restAim));
	const { pos } = made(raw, raw.skin, b);
	let lo = Infinity;
	let hi = -Infinity;
	for (let i = 0; i < raw.skin.count; i++) {
		lo = Math.min(lo, pos[i * 3 + 1]);
		hi = Math.max(hi, pos[i * 3 + 1]);
	}
	const k = H0 / (hi - lo);
	const lift = -lo * k;
	// caps, crowns and bands are set on the head by the hall's own middle line, a little behind the skull's
	// centre: the body is stood so that its skull, at the brow, is centred there
	let z0 = Infinity;
	let z1 = -Infinity;
	for (let i = 0; i < raw.skin.count; i++) {
		const y = pos[i * 3 + 1] * k + lift;
		if (raw.headW[i] < 0.5 || y < H0 - 0.13 || y > H0 - 0.05) continue;
		z0 = Math.min(z0, pos[i * 3 + 2] * k);
		z1 = Math.max(z1, pos[i * 3 + 2] * k);
	}
	const back = heroBodies || z0 > z1 ? 0 : (z0 + z1) / 2 - HEAD_Z;
	for (let i = 0; i < raw.skin.count; i++) {
		pos[i * 3] *= k;
		pos[i * 3 + 1] = pos[i * 3 + 1] * k + lift;
		pos[i * 3 + 2] = pos[i * 3 + 2] * k - back;
	}
	const J = (n: string) => {
		const p = at(raw.bones[raw.byName.get(n)!]);
		p.multiplyScalar(k);
		return p.set(p.x, p.y + lift, p.z - back);
	};
	const index = raw.skin.index;
	const headCut = sections(pos, index, (v) => raw.headW[v] > 0.5, H0, 1.4, 0.006, true);
	const headRows = headCut.rows;
	const chin = headRows[headRows.length - 1].y;
	// the crown closes to a point, so hair and caps lofted over it close too
	headRows.unshift({ ...headRows[0], y: H0 + 0.002, rx: 0.004, rz: 0.004 });
	const trunkCut = sections(pos, index, (v) => raw.armW[v] < 0.5 && raw.headW[v] < 0.5, 1.6, 0.05, 0.01, true);
	const trunkRows = trunkCut.rows;
	const legCut = sections(pos, index, (v) => raw.legW[v] > 0.5, 0.95, 0.04, 0.01, false);
	const legRows = legCut.rows;
	// the neck ends where the trunk first spreads to the shoulders
	let neck = 1.47;
	for (const r of trunkRows) {
		if (r.rx > 0.085) {
			neck = r.y;
			break;
		}
	}
	const eyes = made(raw, raw.eyes, b).pos;
	let ey = 0;
	let ez = -Infinity;
	for (let i = 0; i < raw.eyes.count; i++) {
		ey += eyes[i * 3 + 1];
		ez = Math.max(ez, eyes[i * 3 + 2]);
	}
	let heel = Infinity;
	let toe = -Infinity;
	for (let i = 0; i < raw.skin.count; i++) {
		if (raw.footW[i] < 0.5) continue;
		heel = Math.min(heel, pos[i * 3 + 2]);
		toe = Math.max(toe, pos[i * 3 + 2]);
	}
	// the fork of the legs: the highest cut below the hips in which nothing lies on the middle line
	let fork = 0.8;
	for (const r of trunkRows) {
		if (r.y < 1 && r.gap > 0.005) {
			fork = r.y;
			break;
		}
	}
	const S = J('upperarm_l');
	const E = J('lowerarm_l');
	const W = J('hand_l');
	const shape: BodyShape = {
		key,
		woman,
		build: b,
		k,
		lift,
		back,
		trunk: trunkRows.map((r) => [r.y, r.rx, r.rz, r.cz]),
		leg: legRows.map((r) => [r.y, r.rx, r.rz, r.cx, r.cz]),
		head: headRows.map((r) => [r.y, r.rx, r.rz, r.cz]),
		relief: { trunk: trunkCut.relief, leg: legCut.relief, head: headCut.relief },
		chin,
		top: H0,
		neck,
		eyeY: (ey / raw.eyes.count) * k + lift,
		eyeZ: ez * k - back,
		shoulder: S,
		upper: S.distanceTo(E),
		fore: E.distanceTo(W),
		hand: W.distanceTo(J('middle_01_l')) + J('middle_01_l').distanceTo(J('middle_03_l')) * 1.1,
		ankle: J('foot_l'),
		heel,
		toe,
		fork
	};
	SHAPES.set(key, shape);
	return shape;
}

/* ------------------------------------------------------------------ the posed body */

export type PosedBody = {
	/** The skin, the brows and the eyes as plain geometry, in the hall's metres. */
	skin: THREE.BufferGeometry;
	brows: THREE.BufferGeometry;
	eyes: THREE.BufferGeometry;
	/** Shoulder, elbow and wrist of each arm: the left (+X) first. */
	arms: { S: THREE.Vector3; E: THREE.Vector3; W: THREE.Vector3 }[];
	/** The arm's radius along its length: 0 at the shoulder, 1 at the wrist. */
	armR: (t: number) => number;
};

function geometry(part: Part, pos: Float32Array, nor: Float32Array, keep?: (a: number, b: number, c: number) => boolean): THREE.BufferGeometry {
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
	g.setAttribute('uv', new THREE.BufferAttribute(part.uv, 2));
	if (keep) {
		const idx: number[] = [];
		for (let t = 0; t < part.index.length; t += 3) if (keep(part.index[t], part.index[t + 1], part.index[t + 2])) idx.push(part.index[t], part.index[t + 1], part.index[t + 2]);
		g.setIndex(idx);
	} else g.setIndex(new THREE.BufferAttribute(part.index, 1));
	return g;
}

/**
 * The body posed and baked. `shod` leaves the feet out below the ankle, where a shoe stands in for
 * them; `hide` leaves out whatever of the skin a garment covers entirely.
 */
export function bodyPosed(shape: BodyShape, arms: ArmAim[], o: { shod?: boolean } = {}): PosedBody {
	const raw = shape.woman ? RAW!.woman : RAW!.man;
	setPose(raw, shape.build, arms);
	const { k, lift, back } = shape;
	const scale = (pos: Float32Array, count: number) => {
		for (let i = 0; i < count; i++) {
			pos[i * 3] *= k;
			pos[i * 3 + 1] = pos[i * 3 + 1] * k + lift;
			pos[i * 3 + 2] = pos[i * 3 + 2] * k - back;
		}
	};
	const skin = made(raw, raw.skin, shape.build);
	scale(skin.pos, raw.skin.count);
	blankFace(skin.pos, skin.nor, raw.headW, shape);
	const brows = made(raw, raw.brows, shape.build);
	scale(brows.pos, raw.brows.count);
	const eyes = made(raw, raw.eyes, shape.build);
	scale(eyes.pos, raw.eyes.count);
	const J = (n: string) => {
		const p = at(raw.bones[raw.byName.get(n)!]);
		p.multiplyScalar(k);
		return p.set(p.x, p.y + lift, p.z - back);
	};
	const joints = ['_l', '_r'].map((x) => ({ S: J(`upperarm${x}`), E: J(`lowerarm${x}`), W: J(`hand${x}`) }));
	// the arm's thickness along its length, taken on the left arm
	const { S, E, W } = joints[0];
	const up = S.distanceTo(E);
	const len = up + E.distanceTo(W);
	const BINS = 12;
	const radii: number[] = new Array(BINS + 1).fill(0);
	const I = (n: string) => raw.byName.get(n)!;
	const armBones = new Set([I('upperarm_l'), I('lowerarm_l')]);
	const part = raw.skin;
	for (let i = 0; i < part.count; i++) {
		let w = 0;
		for (let c = 0; c < 4; c++) if (armBones.has(part.ji[i * 4 + c])) w += part.jw[i * 4 + c];
		if (w < 0.5) continue;
		_a.set(skin.pos[i * 3], skin.pos[i * 3 + 1], skin.pos[i * 3 + 2]);
		// nearest of the two bones
		let bestD = Infinity;
		let bestT = 0;
		for (const [p, q, t0, t1] of [
			[S, E, 0, up / len],
			[E, W, up / len, 1]
		] as [THREE.Vector3, THREE.Vector3, number, number][]) {
			_b.subVectors(q, p);
			const u = THREE.MathUtils.clamp(_a.clone().sub(p).dot(_b) / _b.lengthSq(), -0.15, 1);
			const d = _a.distanceTo(p.clone().addScaledVector(_b, THREE.MathUtils.clamp(u, 0, 1)));
			if (d < bestD) {
				bestD = d;
				bestT = t0 + (t1 - t0) * Math.max(0, u);
			}
		}
		const bin = Math.round(bestT * BINS);
		radii[bin] = Math.max(radii[bin], bestD);
	}
	for (let i = 0; i <= BINS; i++) if (!radii[i]) radii[i] = radii[Math.max(0, i - 1)] || 0.04;
	const armR = (t: number): number => {
		const f = THREE.MathUtils.clamp(t, 0, 1) * BINS;
		const i = Math.min(BINS - 1, Math.floor(f));
		return Math.max(radii[i], radii[i + 1], radii[Math.max(0, i - 1)]) * 0.5 + (radii[i] + (radii[i + 1] - radii[i]) * (f - i)) * 0.5;
	};
	const ankle = shape.ankle.y - 0.012;
	const keep = o.shod ? (a: number, b: number, c: number) => !(raw.footW[a] > 0.5 && raw.footW[b] > 0.5 && raw.footW[c] > 0.5 && Math.max(skin.pos[a * 3 + 1], skin.pos[b * 3 + 1], skin.pos[c * 3 + 1]) < ankle) : undefined;
	return { skin: geometry(raw.skin, skin.pos, skin.nor, keep), brows: geometry(raw.brows, brows.pos, brows.nor), eyes: geometry(raw.eyes, eyes.pos, eyes.nor), arms: joints, armR };
}

/**
 * A mannequin's face: the nose, the lips and the hollows of the eyes smoothed away into the curve of the
 * skull, so the front of the head is a plain egg, as a shop mannequin's is. A face carved in detail and
 * left blank reads as a statue that cannot see; a smooth one reads as a form for clothes.
 */
function blankFace(pos: Float32Array, nor: Float32Array, headW: Float32Array, shape: BodyShape): void {
	const rows = shape.head;
	// the skull's section at a height, its depth and centre averaged over a few centimetres so the nose's bulge is lost
	const at = (y: number, i: 1 | 2 | 3): number => {
		let sum = 0;
		let n = 0;
		for (const r of rows) {
			if (Math.abs(r[0] - y) > 0.035) continue;
			sum += r[i];
			n++;
		}
		if (n) return sum / n;
		const r = rows.reduce((a, b) => (Math.abs(b[0] - y) < Math.abs(a[0] - y) ? b : a));
		return r[i];
	};
	const step = THREE.MathUtils.smoothstep;
	const lo = shape.chin;
	const hi = shape.eyeY + 0.04;
	for (let i = 0; i < headW.length; i++) {
		if (headW[i] < 0.5) continue;
		const x = pos[i * 3];
		const y = pos[i * 3 + 1];
		const z = pos[i * 3 + 2];
		if (y < lo - 0.01 || y > hi + 0.03) continue;
		const rx = at(y, 1);
		const rz = at(y, 2);
		const cz = at(y, 3);
		if (z <= cz) continue;
		const u = Math.abs(x) / rx;
		const w = (1 - step(u, 0.5, 0.82)) * step(y, lo - 0.008, lo + 0.022) * (1 - step(y, hi, hi + 0.03));
		if (w <= 0) continue;
		const e = Math.sqrt(Math.max(0, 1 - Math.min(u, 0.98) ** 2));
		const zs = cz + rz * e;
		pos[i * 3 + 2] = z + (zs - z) * w;
		// the smooth surface's own normal, so no shading of the old features is left
		_a.set(x / (rx * rx), 0, (zs - cz) / (rz * rz)).normalize();
		_b.set(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]).lerp(_a, w).normalize();
		nor[i * 3] = _b.x;
		nor[i * 3 + 1] = _b.y;
		nor[i * 3 + 2] = _b.z;
	}
}

/* ------------------------------------------------------------------ skin and eyes */

const SKINS = new Map<string, THREE.Texture>();

/**
 * The skin as a texture. The pack's skin is a warm tan drawn for a comic; here it is paled and cooled
 * toward `tone`, keeping the painted shading and the linen of the underclothes. The lips are painted out.
 */
export function skinTexture(woman: boolean, tone: string): THREE.Texture | null {
	if (!RAW || typeof document === 'undefined') return null;
	const key = `${woman ? 'w' : 'm'}:${tone}`;
	let tex = SKINS.get(key);
	if (tex) return tex;
	const img = (woman ? RAW.woman : RAW.man).image;
	if (!img) {
		tex = plainSkin(woman ? RAW.woman : RAW.man, woman, tone);
		SKINS.set(key, tex);
		return tex;
	}
	const c = document.createElement('canvas');
	c.width = img.naturalWidth;
	c.height = img.naturalHeight;
	const g = c.getContext('2d', { willReadFrequently: true })!;
	g.drawImage(img, 0, 0);
	const data = g.getImageData(0, 0, c.width, c.height);
	const d = data.data;
	const want = new THREE.Color(tone).convertLinearToSRGB();
	// the painted skin's own middle tone, to which every pixel is compared
	const MID = [203, 142, 100];
	for (let i = 0; i < d.length; i += 4) {
		let r = d[i];
		let gg = d[i + 1];
		let b = d[i + 2];
		// the lips (and any red paint far off the skin's own hue) go back to plain skin: a mannequin has no mouth
		if (r > 90 && r / Math.max(gg, 1) > 1.62) {
			const k = (r + gg + b) / (MID[0] + MID[1] + MID[2]);
			r = MID[0] * k;
			gg = MID[1] * k;
			b = MID[2] * k;
		}
		const sat = Math.max(r, gg, b) - Math.min(r, gg, b);
		// the underclothes are painted grey: leave them as pale linen
		if (sat < 26 && r > 120) {
			d[i] = Math.min(255, r * 1.12);
			d[i + 1] = Math.min(255, gg * 1.1);
			d[i + 2] = Math.min(255, b * 1.04);
			continue;
		}
		// shading and blush carry over as a ratio to the middle tone, a little softened
		d[i] = Math.min(255, want.r * 255 * Math.pow(r / MID[0], 0.8));
		d[i + 1] = Math.min(255, want.g * 255 * Math.pow(gg / MID[1], 0.8));
		d[i + 2] = Math.min(255, want.b * 255 * Math.pow(b / MID[2], 0.8));
	}
	g.putImageData(data, 0, 0);
	paintOutFace(g, woman ? RAW.woman : RAW.man);
	tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.flipY = false;
	tex.anisotropy = 4;
	SKINS.set(key, tex);
	return tex;
}

const LINEN = new Map<Raw, Uint8Array>();
const SKIN_PX = 1024;

/**
 * Where the underclothes lie on a body that comes with no painted skin, as a mask over its UVs: short
 * linen drawers, and on a woman a band over the breast. Each triangle is drawn with its height carried
 * across it, so the cloth ends on a level line and not along the edges of the mesh.
 */
function linenMask(raw: Raw, woman: boolean): Uint8Array {
	const hit = LINEN.get(raw);
	if (hit) return hit;
	const N = SKIN_PX;
	const mask = new Uint8Array(N * N);
	const { pos, uv, index } = raw.skin;
	// the bones as the model was drawn, before any pose
	const J = (n: string) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(raw.inverses[raw.byName.get(n)!]).invert());
	let top = -Infinity;
	for (let i = 0; i < raw.skin.count; i++) top = Math.max(top, pos[i * 3 + 1]);
	const u = top / 1.72;
	const hipY = J('thigh_l').y;
	const armY = J('upperarm_l').y;
	const bands: [number, number][] = [[hipY - 0.17 * u, hipY + 0.1 * u]];
	if (woman) bands.push([armY - 0.21 * u, armY - 0.04 * u]);
	const covered = new Uint8Array(N * N);
	const inBand = (y: number) => bands.some(([a, b]) => y > a && y < b);
	const lo = Math.min(...bands.map((b) => b[0]));
	const hi = Math.max(...bands.map((b) => b[1]));
	for (let t = 0; t < index.length; t += 3) {
		const a = index[t];
		const b = index[t + 1];
		const c = index[t + 2];
		if (raw.armW[a] > 0.5 || raw.armW[b] > 0.5 || raw.armW[c] > 0.5) continue;
		const ya = pos[a * 3 + 1];
		const yb = pos[b * 3 + 1];
		const yc = pos[c * 3 + 1];
		if (Math.max(ya, yb, yc) < lo || Math.min(ya, yb, yc) > hi) continue;
		const ax = uv[a * 2] * N;
		const ay = uv[a * 2 + 1] * N;
		const bx = uv[b * 2] * N;
		const by = uv[b * 2 + 1] * N;
		const cx = uv[c * 2] * N;
		const cy = uv[c * 2 + 1] * N;
		const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
		if (Math.abs(area) < 1e-9) continue;
		const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)) - 1);
		const x1 = Math.min(N - 1, Math.ceil(Math.max(ax, bx, cx)) + 1);
		const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)) - 1);
		const y1 = Math.min(N - 1, Math.ceil(Math.max(ay, by, cy)) + 1);
		for (let py = y0; py <= y1; py++)
			for (let px = x0; px <= x1; px++) {
				const x = px + 0.5;
				const y = py + 0.5;
				const wa = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area;
				const wb = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area;
				const wc = 1 - wa - wb;
				if (wa < -0.001 || wb < -0.001 || wc < -0.001) continue;
				covered[py * N + px] = 1;
				mask[py * N + px] = inBand(wa * ya + wb * yb + wc * yc) ? 1 : 0;
			}
	}
	// the cloth runs a few pixels past the edge of each UV island, so no seam of skin shows where two meet
	for (let round = 0; round < 3; round++) {
		const grow: number[] = [];
		for (let py = 1; py < N - 1; py++)
			for (let px = 1; px < N - 1; px++) {
				const i = py * N + px;
				if (covered[i] || mask[i]) continue;
				if (mask[i - 1] || mask[i + 1] || mask[i - N] || mask[i + N]) grow.push(i);
			}
		for (const i of grow) mask[i] = 1;
	}
	LINEN.set(raw, mask);
	return mask;
}

/** The skin of a body that comes unpainted: one even tone, as a mannequin's, and linen underclothes. */
function plainSkin(raw: Raw, woman: boolean, tone: string): THREE.Texture {
	const N = SKIN_PX;
	const c = document.createElement('canvas');
	c.width = N;
	c.height = N;
	const g = c.getContext('2d')!;
	const data = g.createImageData(N, N);
	const d = data.data;
	const want = new THREE.Color(tone).convertLinearToSRGB();
	const linen = new THREE.Color('#e4dccb').convertLinearToSRGB();
	const mask = linenMask(raw, woman);
	for (let i = 0; i < N * N; i++) {
		const col = mask[i] ? linen : want;
		d[i * 4] = col.r * 255;
		d[i * 4 + 1] = col.g * 255;
		d[i * 4 + 2] = col.b * 255;
		d[i * 4 + 3] = 255;
	}
	g.putImageData(data, 0, 0);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.flipY = false;
	tex.anisotropy = 4;
	return tex;
}

/**
 * The painted face (lids, lashes, nostrils, the line of the mouth) laid over with one plain skin tone, so
 * the smoothed face of `blankFace` carries no drawing either. The face is found on the model, not in the
 * picture: the skin's triangles from the brow to the chin and in front of the cheeks, drawn by their UVs as
 * a mask, feathered at the edge.
 */
function paintOutFace(g: CanvasRenderingContext2D, raw: Raw): void {
	const { pos, uv, index } = raw.skin;
	const eyes = raw.eyes;
	let ex = 0;
	let ey = 0;
	let ez = -Infinity;
	for (let i = 0; i < eyes.count; i++) {
		ex += Math.abs(eyes.pos[i * 3]);
		ey += eyes.pos[i * 3 + 1];
		ez = Math.max(ez, eyes.pos[i * 3 + 2]);
	}
	ex /= eyes.count;
	ey /= eyes.count;
	let top = -Infinity;
	for (let i = 0; i < raw.skin.count; i++) if (raw.headW[i] > 0.5) top = Math.max(top, pos[i * 3 + 1]);
	// the head's own measure: eye to crown
	const u = top - ey;
	const inFace = (v: number) =>
		raw.headW[v] > 0.5 &&
		pos[v * 3 + 1] > ey - u * 1.05 &&
		pos[v * 3 + 1] < ey + u * 0.42 &&
		Math.abs(pos[v * 3]) < ex * 1.75 &&
		pos[v * 3 + 2] > ez - u * 0.55;
	const W = g.canvas.width;
	const H = g.canvas.height;
	const mask = document.createElement('canvas');
	mask.width = W;
	mask.height = H;
	const mg = mask.getContext('2d', { willReadFrequently: true })!;
	mg.fillStyle = '#fff';
	mg.beginPath();
	for (let t = 0; t < index.length; t += 3) {
		const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
		if (!inFace(a) || !inFace(b) || !inFace(c)) continue;
		mg.moveTo(uv[a * 2] * W, uv[a * 2 + 1] * H);
		mg.lineTo(uv[b * 2] * W, uv[b * 2 + 1] * H);
		mg.lineTo(uv[c * 2] * W, uv[c * 2 + 1] * H);
		mg.closePath();
	}
	mg.fill();
	// the plain tone: the face's own skin, its darkest paint (lashes, nostrils) left out
	const m = mg.getImageData(0, 0, W, H).data;
	const d = g.getImageData(0, 0, W, H).data;
	const lum: number[] = [];
	for (let i = 0; i < m.length; i += 4) if (m[i + 3] > 128) lum.push(d[i] + d[i + 1] + d[i + 2]);
	if (!lum.length) return;
	lum.sort((p, q) => p - q);
	const lo = lum[Math.floor(lum.length * 0.3)];
	const hi = lum[Math.floor(lum.length * 0.95)];
	let r = 0;
	let gg = 0;
	let b = 0;
	let n = 0;
	for (let i = 0; i < m.length; i += 4) {
		if (m[i + 3] <= 128) continue;
		const l = d[i] + d[i + 1] + d[i + 2];
		if (l < lo || l > hi) continue;
		r += d[i];
		gg += d[i + 1];
		b += d[i + 2];
		n++;
	}
	if (!n) return;
	// feather the mask, then lay the tone through it
	const soft = document.createElement('canvas');
	soft.width = W;
	soft.height = H;
	const sg = soft.getContext('2d')!;
	sg.filter = `blur(${Math.round(W / 256)}px)`;
	sg.drawImage(mask, 0, 0);
	sg.filter = 'none';
	sg.globalCompositeOperation = 'source-in';
	sg.fillStyle = `rgb(${Math.round(r / n)}, ${Math.round(gg / n)}, ${Math.round(b / n)})`;
	sg.fillRect(0, 0, W, H);
	g.drawImage(soft, 0, 0);
}

/** The eye with its iris in a colour of the character's own. */
export function eyeTexture(iris: string): THREE.Texture | null {
	if (!RAW?.eye || typeof document === 'undefined') return null;
	const key = `eye:${iris}`;
	let tex = SKINS.get(key);
	if (tex) return tex;
	const img = RAW.eye;
	const c = document.createElement('canvas');
	c.width = img.naturalWidth;
	c.height = img.naturalHeight;
	const g = c.getContext('2d', { willReadFrequently: true })!;
	g.drawImage(img, 0, 0);
	const data = g.getImageData(0, 0, c.width, c.height);
	const d = data.data;
	const want = new THREE.Color(iris).convertLinearToSRGB();
	// eyes with no iris at all: the whole disc, pupil and all, is left as blank as paper
	const blank = (want.r + want.g + want.b) / 3 > 0.85;
	for (let i = 0; i < d.length; i += 4) {
		const r = d[i];
		const gg = d[i + 1];
		const b = d[i + 2];
		const lum = (r + gg + b) / 3;
		if (blank) {
			const px = (i / 4) % c.width;
			const py = Math.floor(i / 4 / c.width);
			if (Math.hypot(px / c.width - 0.5, py / c.height - 0.49) < 0.15 && lum < 190) {
				d[i] = want.r * 255;
				d[i + 1] = want.g * 255;
				d[i + 2] = want.b * 255;
				continue;
			}
		}
		// the lids and the corner are painted red about the white of the eye: make them skin-pale so no red shows at the rim
		if (r > 150 && gg < 150 && r - b > 40) {
			d[i] = 232;
			d[i + 1] = 214;
			d[i + 2] = 204;
			continue;
		}
		// the iris is the dark brown disc; the pupil at its heart is darker still and stays
		if (lum < 135 && r > b + 12) {
			const k = Math.min(1.6, lum / 80);
			d[i] = Math.min(255, want.r * 255 * k);
			d[i + 1] = Math.min(255, want.g * 255 * k);
			d[i + 2] = Math.min(255, want.b * 255 * k);
		}
	}
	g.putImageData(data, 0, 0);
	tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.flipY = false;
	SKINS.set(key, tex);
	return tex;
}
