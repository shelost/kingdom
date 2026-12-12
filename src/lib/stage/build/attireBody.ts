import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PEOPLE_DRAWN, eyeUV, lidsOf, measureFace, softenFace, type EyeType, type FaceMarks, type People } from './bodyFace';

/**
 * The body under the clothes in the hall of dress: a man, a woman, a boy and a girl from MakeHuman
 * (CC0; made by scripts/blender/make-hall-human.py, see static/models/mh/LICENSE.txt), in place of a
 * form lofted from ellipses. Each is a skinned mesh on MakeHuman's game skeleton, fingers and all, and
 * comes with MakeHuman's own shortest and tallest of itself, so a figure of any height stands on the
 * body MakeHuman gives that height (longer in the leg and smaller in the head as it grows), not on one
 * body made larger or smaller. Here the body is given its height and a build, posed, and baked to plain
 * geometry at the hall's standard height of 1.72 m, and then measured: the trunk, the legs and the head
 * as sections by height, the arms as radii along their length. Every garment is cut from those
 * measures, so the cloth lies on this body and not on a guess at it.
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

export type BuildName = 'average' | 'heroic' | 'large' | 'stout' | 'slight' | 'elder' | 'youth' | 'child' | 'curvy' | 'fit' | 'mighty' | 'soft' | 'mother';

/**
 * A people other than the Samhan's own, where the body file brings its shape: the same grown body made
 * again as a mix of MakeHuman's three broad measures, with a face of its own (PEOPLES in
 * scripts/blender/make-hall-human.py). An invention to cut clothes on, not a measurement of anyone.
 */
export type { People };
/** The peoples the file holds a shape of. */
const PEOPLES = new Set<string>(['indian', 'persian', 'european']);
/**
 * The shapes of the file each people is made of. Three are a shape of their own; the others stand
 * between peoples the file has and are part of the way to them, with a cut of face and a drawing of
 * their own (`CUTS`, and `PEOPLE_DRAWN` in bodyFace.ts): a Turk of the steppe between a Korean and a
 * Westerner, an Arab between a Persian and an Indian, a man of the southern seas part of the way to an
 * Indian, a Tibetan a little way toward a Westerner. Ours, like the three: see the brain's note.
 */
const PEOPLE_MIX: Record<People, Mix> = {
	indian: [['indian', 1]],
	persian: [['persian', 1]],
	european: [['european', 1]],
	// (each with a cut of face: the steppe's broad face, a long Arab one, a round southern one, a long Tibetan one)
	turk: [['european', 0.4], ['round', 0.55]],
	arab: [['persian', 0.7], ['indian', 0.25], ['long', 0.3]],
	southeast: [['indian', 0.4], ['round', 0.4]],
	tibetan: [['european', 0.15], ['long', 0.4]]
};
/**
 * Cuts of face a Korean head may have instead of the plain one: the outline of the head from the front.
 * `round` is full and soft with a short chin, `long` narrow with a long jaw, `square` broad and heavy in
 * the jaw, `sharp` wide at the cheekbones and drawn to a pointed chin. Each is MakeHuman's shape of the
 * head, kept in the file as the peoples are.
 */
export type FaceType = 'round' | 'long' | 'square' | 'sharp';
const FACE_TYPES = new Set<string>(['round', 'long', 'square', 'sharp']);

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
	curvy: { chest: 1.0, bust: 1.13, waist: 0.93, hips: 1.08, seat: 1.1, legs: 1.05 },
	fit: { chest: 1.04, chestDepth: 1.03, arms: 1.06, legs: 1.03, neck: 1.04, drop: 0.85 },
	mighty: { chest: 1.11, chestDepth: 1.08, arms: 1.18, legs: 1.1, neck: 1.12, drop: 0.6 },
	soft: { chest: 1.02, chestDepth: 1.05, waist: 1.1, belly: 1.16, hips: 1.04, arms: 1.02, neck: 1.04 },
	mother: { chest: 1.02, bust: 1.1, waist: 1.08, belly: 1.14, hips: 1.1, seat: 1.1, legs: 1.05 }
};

/** Which of the four bodies a figure stands on. */
export type BodyKind = 'man' | 'woman' | 'boy' | 'girl';

/**
 * MakeHuman's bodies are drawn as ordinary people, so every build of theirs starts close to the model as
 * it is: only the shoulders are let down a little, as dress hangs best. The head is MakeHuman's own, at
 * its own size; what is worn on it is sized to it (`BodyShape.headK`).
 */
const PLAIN: Record<BodyKind, Required<Build>> = {
	man: { chest: 1, chestDepth: 1, bust: 1, waist: 1, belly: 1, hips: 1, seat: 1, arms: 1, legs: 1, neck: 0.95, drop: 0.09, head: 1 },
	woman: { chest: 0.95, chestDepth: 1, bust: 1, waist: 1, belly: 1, hips: 1, seat: 1, arms: 1, legs: 1, neck: 0.95, drop: 0.12, head: 1 },
	boy: { chest: 1, chestDepth: 1, bust: 1, waist: 1, belly: 1, hips: 1, seat: 1, arms: 1, legs: 1, neck: 1, drop: 0.06, head: 1 },
	girl: { chest: 1, chestDepth: 1, bust: 1, waist: 1, belly: 1, hips: 1, seat: 1, arms: 1, legs: 1, neck: 1, drop: 0.06, head: 1 }
};

/**
 * Our own builds of a MakeHuman body: girths let out or taken in round its bones. They are used only
 * where the file does not bring MakeHuman's own shape for the build (`mixOf`): a body file made before
 * the builds were baked, a man asked for the full figure, a grown body asked to stand in for a child.
 * `drop` is radians added to the slope, not a multiple of the model's.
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
	/** A child stands on the boy's or the girl's body, which needs no build (see `bodyShape`); this is only for a grown body asked to stand in for one. */
	child: { chest: 0.88, chestDepth: 0.92, bust: 0.7, waist: 1.02, hips: 0.9, seat: 0.95, arms: 0.86, legs: 0.9, neck: 0.9, drop: 0.03, head: 1.16 },
	/** A full figure: the waist drawn in, the breast and hips let out. */
	curvy: { chest: 1.0, bust: 1.1, waist: 0.94, hips: 1.07, seat: 1.08, legs: 1.04 },
	/** In training: some of the heroic build. */
	fit: { chest: 1.04, chestDepth: 1.03, waist: 0.99, arms: 1.06, legs: 1.03, neck: 1.04 },
	/** As strong as a body gets: past the heroic build. */
	mighty: { chest: 1.1, chestDepth: 1.08, waist: 0.98, arms: 1.16, legs: 1.08, neck: 1.1 },
	/** Out of training and a little heavy. */
	soft: { chest: 1.02, chestDepth: 1.04, waist: 1.09, belly: 1.15, hips: 1.03, arms: 1.02, neck: 1.04 },
	/** A mother of about forty: fuller and softer, the hips and belly let out. */
	mother: { chest: 1.02, bust: 1.08, waist: 1.08, belly: 1.14, hips: 1.09, seat: 1.08, legs: 1.04 }
};

/**
 * Builds that are part of the way along one of MakeHuman's shapes, or past it. MakeHuman's muscle and
 * weight are straight blends between its least, its middle and its most, so six tenths of the heroic
 * shape is the body MakeHuman itself makes with that much less muscle. Past 1 the same change is carried
 * on beyond MakeHuman's own end, as the heavy builds are in the file.
 */
const BLENDS: Partial<Record<BuildName, [BuildName, number][]>> = {
	fit: [['heroic', 0.6]],
	mighty: [['heroic', 1.5]],
	soft: [['stout', 0.4]]
};

/** Shapes of the file's, each with how much of it is taken. */
type Mix = [name: string, weight: number][];
/** True while the bodies loaded are the comic-book pack and not ordinary people. */
let heroBodies = false;

const isWoman = (kind: BodyKind): boolean => kind === 'woman' || kind === 'girl';

function resolve(kind: BodyKind, build: BuildName | Build | undefined): Required<Build> {
	const base = heroBodies ? BASE[isWoman(kind) ? 'woman' : 'man'] : PLAIN[kind];
	const over = typeof build === 'string' ? (heroBodies ? HERO_BUILDS : BUILDS)[build] : (build ?? {});
	const out = { ...base };
	for (const k of Object.keys(over) as (keyof Build)[]) out[k] = k === 'drop' && !heroBodies ? base.drop + (over.drop ?? 0) : base[k] * (over[k] ?? 1);
	return out;
}

/* ------------------------------------------------------------------ the models */

/** How far every point and normal of a part moves to become MakeHuman's shortest or tallest of the same body. */
/** A shape the file brings for a part: how far each point moves to it. */
type Morph = { pos: Float32Array };

type Part = { pos: Float32Array; nor: Float32Array; uv: Float32Array; index: Uint32Array; ji: Uint16Array; jw: Float32Array; count: number; short?: Morph; tall?: Morph; builds?: Record<string, Morph>; weld?: Uint32Array };

/** A body's standing height in metres as MakeHuman makes it: at its middle height, its shortest and its tallest. */
export type Statures = { mid: number; short: number; tall: number };

type Raw = {
	kind: BodyKind;
	/** The body the face is measured on: the body as loaded, at MakeHuman's middle height (itself, or what this one was made taller, shorter or built from); for another people, that people's body at the middle height. */
	base: Raw;
	/** MakeHuman's heights of this body, and how far each joint moves to its shortest and tallest (three numbers a bone, in the model's space). Null where the file brings none. */
	stature: Statures | null;
	shift: { short: Float32Array; tall: Float32Array } | null;
	/** MakeHuman's builds of this body, where the file brings them: how tall each stands at the middle height, and how far each joint moves to it. */
	builds: Record<string, { stature: number; shift: Float32Array }>;
	/** Every bone as the model was drawn, in the model's space. */
	world: THREE.Matrix4[];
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
	/** And to the trunk between the neck and the hips: where a cel's second shade is drawn (`hollows`). */
	trunkW: Float32Array;
	/** The painted skin, where the model comes with one. */
	image: HTMLImageElement | null;
	/** The people this body is of, where it is not the story's own. */
	people?: People;
};

let RAW: { man: Raw; woman: Raw; boy: Raw | null; girl: Raw | null; eye: HTMLImageElement | null } | null = null;
let loading: Promise<boolean> | null = null;
let young: Promise<boolean> | null = null;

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
	const morph = (name: string): Morph | undefined => {
		const at = mesh.morphTargetDictionary?.[name];
		const p = at === undefined ? undefined : g.morphAttributes.position?.[at];
		if (at === undefined || !p) return undefined;
		const out = { pos: new Float32Array(count * 3) };
		for (let i = 0; i < count; i++) for (let c = 0; c < 3; c++) out.pos[i * 3 + c] = p.getComponent(i, c);
		return out;
	};
	// every other shape the file brings is a build
	const builds: Record<string, Morph> = {};
	for (const name of Object.keys(mesh.morphTargetDictionary ?? {})) {
		const m = name === 'short' || name === 'tall' ? undefined : morph(name);
		if (m) builds[name] = m;
	}
	return { pos: read('position', 3), nor: read('normal', 3), uv: read('uv', 2), index, ji, jw, count, short: morph('short'), tall: morph('tall'), builds };
}

function rawOf(scene: THREE.Object3D, image: HTMLImageElement | null, kind: BodyKind): Raw {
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
	// MakeHuman's heights come with the file: the three statures, and the joints of the three skeletons
	let stature: Statures | null = null;
	let shift: Raw['shift'] = null;
	const builds: Raw['builds'] = {};
	scene.traverse((o) => {
		if (stature || typeof o.userData?.mh !== 'string') return;
		try {
			const mh = JSON.parse(o.userData.mh) as { stature: Statures & Record<string, number>; joints: Record<string, Record<string, number[]>> };
			const turn = new THREE.Matrix3().setFromMatrix4(o.matrixWorld);
			const v = new THREE.Vector3();
			let off = 0;
			const delta = (which: string) => {
				const out = new Float32Array(bones.length * 3);
				bones.forEach((b, i) => {
					const m = mh.joints.mid[b.name];
					const j = mh.joints[which][b.name];
					if (!m || !j) return void (off = Infinity);
					v.set(j[0] - m[0], j[1] - m[1], j[2] - m[2]).applyMatrix3(turn).toArray(out, i * 3);
				});
				return out;
			};
			// the joints are trusted only if the middle ones are where the file's own bones are
			bones.forEach((b) => {
				const m = mh.joints.mid[b.name];
				if (m) off = Math.max(off, v.fromArray(m).applyMatrix4(o.matrixWorld).distanceTo(at(b)));
			});
			const got = { short: delta('short'), tall: delta('tall') };
			if (off > 0.003 || !skin.short || !skin.tall) throw new Error(`joints ${off.toFixed(4)} m off`);
			stature = { mid: mh.stature.mid, short: mh.stature.short, tall: mh.stature.tall };
			shift = got;
			for (const name of Object.keys(skin.builds ?? {})) {
				if (!mh.joints[name] || !mh.stature[name]) continue;
				off = 0;
				const moved = delta(name);
				if (off === 0) builds[name] = { stature: mh.stature[name], shift: moved };
			}
		} catch (err) {
			console.warn(`stage: the ${kind}'s heights could not be read; it stands at one height, made larger or smaller`, err);
		}
	});
	const raw: Raw = {
		kind,
		base: null as unknown as Raw,
		stature,
		shift,
		builds,
		world: bones.map((b) => b.matrixWorld.clone()),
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
		// (less what the neck, the collarbones and the arms hold: the hollow round the base of the neck would shade as a collar)
		trunkW: (() => {
			const trunk = sum(/^spine_0[123]/);
			const off = sum(/^(neck|clavicle|upperarm)/);
			return trunk.map((w, i) => Math.max(0, w - 2 * off[i]));
		})(),
		image
	};
	raw.base = raw;
	return raw;
}

const TALLER = new Map<Raw, Map<string, Raw>>();
/** The bodies of other peoples that a face is measured on (see `rawAt`). */
const PEOPLE_FACES = new WeakSet<Raw>();

/**
 * The shapes of the file that make a build and a people of this body. `own` is true when the build is
 * MakeHuman's own shape (or some of one), so that nothing of ours is let out or taken in on top of it.
 */
function mixOf(raw: Raw, build: BuildName | Build | undefined, people?: People, face?: FaceType): { mix: Mix; own: boolean; people?: People } {
	const has = (name: string) => !!raw.builds[name] && !!raw.skin.builds?.[name];
	const mix: Mix = [];
	let own = false;
	if (typeof build === 'string') {
		const parts: Mix | undefined = has(build) ? [[build, 1]] : BLENDS[build];
		if (parts?.every(([name]) => has(name))) {
			mix.push(...parts);
			own = true;
		}
	}
	if (people && PEOPLE_MIX[people].every(([name]) => has(name))) mix.push(...PEOPLE_MIX[people]);
	else people = undefined;
	// (a woman's square jaw is taken part of the way: the whole of it is a man's)
	if (face && has(face)) mix.push([face, face === 'square' && raw.kind === 'woman' ? 0.6 : 1]);
	return { mix, own, people };
}

/**
 * How far a body of this kind is toward MakeHuman's tallest (to +1) or shortest (to -1) when it stands at
 * `metres`. MakeHuman's height runs straight between its shortest, middle and tallest body; past either
 * end there is no more of it, and a figure is only made larger or smaller from there. A build stands
 * taller or shorter than the plain body (the young and the old are shorter), and its range moves with it.
 */
function tallness(raw: Raw, metres: number | undefined, mix: Mix = []): number {
	const s = raw.stature;
	if (!s || !metres) return 0;
	const mid = mix.reduce((sum, [name, w]) => sum + w * (raw.builds[name].stature - s.mid), s.mid);
	const k = mid / s.mid;
	const t = metres >= mid ? (metres - mid) / ((s.tall - s.mid) * k) : -(mid - metres) / ((s.mid - s.short) * k);
	return THREE.MathUtils.clamp(Math.round(t * 200) / 200, -1, 1);
}

/**
 * The normals of a part whose points have moved: each point takes the mean of the faces round it, every
 * face counted by the angle it has there. Points the file split in two along a seam of its texture are
 * one point of the surface and share one normal.
 */
function weldOf(part: Part): Uint32Array {
	if (!part.weld) {
		const seen = new Map<string, number>();
		const weld = new Uint32Array(part.count);
		for (let i = 0; i < part.count; i++) {
			const key = `${part.pos[i * 3]},${part.pos[i * 3 + 1]},${part.pos[i * 3 + 2]}`;
			let to = seen.get(key);
			if (to === undefined) seen.set(key, (to = i));
			weld[i] = to;
		}
		part.weld = weld;
	}
	return part.weld;
}

const RINGS = new WeakMap<Uint32Array, { at: Uint32Array; list: Uint32Array }>();

/** Every point's neighbours along the edges of the surface, points split along a seam counted as one. */
function ringsOf(part: Part): { at: Uint32Array; list: Uint32Array } {
	const hit = RINGS.get(part.index);
	if (hit) return hit;
	const weld = weldOf(part);
	const sets: Set<number>[] = Array.from({ length: part.count }, () => new Set());
	const { index } = part;
	for (let t = 0; t < index.length; t += 3)
		for (let c = 0; c < 3; c++) {
			const a = weld[index[t + c]];
			const b = weld[index[t + ((c + 1) % 3)]];
			sets[a].add(b);
			sets[b].add(a);
		}
	const at = new Uint32Array(part.count + 1);
	for (let i = 0; i < part.count; i++) at[i + 1] = at[i] + sets[i].size;
	const list = new Uint32Array(at[part.count]);
	sets.forEach((s, i) => {
		let k = at[i];
		for (const v of s) list[k++] = v;
	});
	const out = { at, list };
	RINGS.set(part.index, out);
	return out;
}

/** How many times the trunk is smoothed to find its hollows (each pass reaches one edge further), and how deep a hollow is shaded, metres. */
const HOLLOW_PASSES = 7;
const HOLLOW_DEEP = 0.0016;

/**
 * Where a cel-painted body takes its second shade, for each point of the skin: how much of it is trunk
 * (the only place the shade is drawn: on a face, a knee or an elbow it would be a smudge), and how far
 * it lies in a hollow, as a share of the depth at which the shade begins. A hollow is where the skin
 * lies under the same skin smoothed over a few centimetres: the groove under and between the muscles of
 * the chest, down the middle of the belly and the back, behind a collarbone. A body with little muscle
 * has few; a strong one is drawn by them. Read by the skin's material (`skinMaterial` in bodyFace.ts).
 */
function hollows(raw: Raw, pos: Float32Array, nor: Float32Array, scale: number): Float32Array {
	const part = raw.skin;
	const weld = weldOf(part);
	const { at, list } = ringsOf(part);
	const w = raw.trunkW;
	let a = Float32Array.from(pos);
	let b = new Float32Array(pos.length);
	for (let pass = 0; pass < HOLLOW_PASSES; pass++) {
		b.set(a);
		for (let i = 0; i < part.count; i++) {
			if (weld[i] !== i || w[i] < 0.02) continue;
			const n = at[i + 1] - at[i];
			if (!n) continue;
			let x = 0;
			let y = 0;
			let z = 0;
			for (let k = at[i]; k < at[i + 1]; k++) {
				const v = list[k] * 3;
				x += a[v];
				y += a[v + 1];
				z += a[v + 2];
			}
			b[i * 3] = x / n;
			b[i * 3 + 1] = y / n;
			b[i * 3 + 2] = z / n;
		}
		[a, b] = [b, a];
	}
	// a woman is drawn softer: only her deepest hollows are shaded
	const deep = HOLLOW_DEEP * scale * (isWoman(raw.kind) ? 2 : 1);
	const out = new Float32Array(part.count * 2);
	for (let i = 0; i < part.count; i++) {
		const v = weld[i] * 3;
		const p = i * 3;
		// the back is one broad hollow between the shoulder blades: there only the furrow of the spine is deep enough
		const front = THREE.MathUtils.smoothstep(nor[p + 2], -0.25, 0.25);
		const back = 1 + 2.2 * (1 - front);
		// the shade under a surface that faces down is for the chest and the belly: on the back it would fall under each shoulder blade
		out[i * 2] = w[i] * front;
		out[i * 2 + 1] = (w[i] < 0.5 ? 0 : (a[v] - pos[v]) * nor[p] + (a[v + 1] - pos[v + 1]) * nor[p + 1] + (a[v + 2] - pos[v + 2]) * nor[p + 2]) / (deep * back);
	}
	return out;
}

function normalsOf(part: Part, pos: Float32Array): Float32Array {
	const weld = weldOf(part);
	const sum = new Float32Array(part.count * 3);
	const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
	const e0 = new THREE.Vector3();
	const e1 = new THREE.Vector3();
	const n = new THREE.Vector3();
	const { index } = part;
	for (let t = 0; t < index.length; t += 3) {
		for (let c = 0; c < 3; c++) p[c].fromArray(pos, index[t + c] * 3);
		n.subVectors(p[1], p[0]).cross(e0.subVectors(p[2], p[0]));
		if (n.lengthSq() < 1e-20) continue;
		n.normalize();
		for (let c = 0; c < 3; c++) {
			e0.subVectors(p[(c + 1) % 3], p[c]);
			e1.subVectors(p[(c + 2) % 3], p[c]);
			const angle = e0.angleTo(e1);
			const v = weld[index[t + c]] * 3;
			sum[v] += n.x * angle;
			sum[v + 1] += n.y * angle;
			sum[v + 2] += n.z * angle;
		}
	}
	const out = new Float32Array(part.count * 3);
	for (let i = 0; i < part.count; i++) {
		const v = weld[i] * 3;
		const l = Math.hypot(sum[v], sum[v + 1], sum[v + 2]);
		// a point no face stands on keeps the normal it came with
		if (l < 1e-12) {
			out[i * 3] = part.nor[i * 3];
			out[i * 3 + 1] = part.nor[i * 3 + 1];
			out[i * 3 + 2] = part.nor[i * 3 + 2];
			continue;
		}
		out[i * 3] = sum[v] / l;
		out[i * 3 + 1] = sum[v + 1] / l;
		out[i * 3 + 2] = sum[v + 2] / l;
	}
	return out;
}

/**
 * The body at another of MakeHuman's heights, and in one of its builds: every point moved its share of
 * the way to the shortest or the tallest body, and the skeleton's joints moved the same share to that
 * body's own, so it is posed about its own elbows and knees. A build is MakeHuman's shape of the same
 * body with other measures of muscle, weight and age. The file holds each build at the middle height
 * only, so on a taller or shorter body its change is made larger or smaller with the body. Several shapes
 * may be taken at once, each by its own measure (`mixOf`): a build, and a people.
 */
function rawAt(base: Raw, t: number, mix: Mix = [], people?: People): Raw {
	const tall = !!base.shift && !!base.stature && Math.abs(t) >= 1e-4;
	if (!tall && !mix.length) return base;
	let all = TALLER.get(base);
	if (!all) TALLER.set(base, (all = new Map()));
	const key = `${tall ? t : 0}:${mix.map(([name, w]) => `${name}*${w}`).join('+')}:${people ?? ''}`;
	const hit = all.get(key);
	if (hit) return hit;
	const which = t < 0 ? 'short' : 'tall';
	const w = tall ? Math.abs(t) : 0;
	// how much taller this body stands than the middle one, which is how much larger a build's change is on it
	const s = base.stature;
	const grow = tall && s ? 1 + (w * ((which === 'tall' ? s.tall : s.short) - s.mid)) / s.mid : 1;
	const part = (p: Part): Part => {
		const m = tall ? p[which] : undefined;
		const shapes = mix.flatMap(([name, k]) => (p.builds?.[name] ? [[p.builds[name].pos, grow * k] as const] : []));
		if (!m && !shapes.length) return p;
		const pos = new Float32Array(p.pos);
		if (m) for (let i = 0; i < pos.length; i++) pos[i] += w * m.pos[i];
		for (const [shape, k] of shapes) for (let i = 0; i < pos.length; i++) pos[i] += k * shape[i];
		return { ...p, pos, nor: normalsOf(p, pos), short: undefined, tall: undefined, builds: undefined };
	};
	const d = tall ? base.shift![which] : null;
	const world = base.world.map((m, i) => {
		const out = m.clone();
		for (let c = 0; c < 3; c++) {
			if (d) out.elements[12 + c] += w * d[i * 3 + c];
			for (const [name, k] of mix) out.elements[12 + c] += grow * k * base.builds[name].shift[i * 3 + c];
		}
		return out;
	});
	// the face is measured on the body as it was drawn, whatever its height and build; another people has a
	// face of its own, measured on that people's body at the middle height
	// (so has a face of another cut)
	const faced = mix.filter(([name]) => PEOPLES.has(name) || FACE_TYPES.has(name));
	const face = faced.length ? (mix.length === faced.length && !tall ? null : rawAt(base, 0, faced, people)) : base;
	const index = new Map(base.bones.map((b, i) => [b as THREE.Object3D, i]));
	const local = new THREE.Matrix4();
	const scale = new THREE.Vector3();
	const quat = new THREE.Quaternion();
	const made: Raw = {
		...base,
		base: face ?? base,
		people,
		world,
		skin: part(base.skin),
		brows: part(base.brows),
		eyes: part(base.eyes),
		// a point is carried by a moved bone exactly as it was by the bone as drawn
		inverses: world.map((m, i) => m.clone().invert().multiply(base.world[i]).multiply(base.inverses[i])),
		rest: base.bones.map((bone, i) => {
			const up = index.get(bone.parent!);
			local.copy(up === undefined ? bone.parent!.matrixWorld : world[up]).invert().multiply(world[i]);
			const p = new THREE.Vector3();
			local.decompose(p, quat, scale);
			return { p, q: base.rest[i].q.clone(), s: base.rest[i].s.clone() };
		})
	};
	if (!face) made.base = made;
	if (people) PEOPLE_FACES.add(made.base);
	all.set(key, made);
	return made;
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
 * Fetch the bodies. Resolves `false` if they cannot be had; the hall then stands on its lofted form.
 * MakeHuman's four bodies are one file each and their skin is painted here; the comic pack has a man and
 * a woman only, and they come with a painted skin and an eye. Pass `children` false where no child
 * will stand, and the boy and the girl are not fetched.
 */
export function loadBodies(base = '/models/mh/', children = true): Promise<boolean> {
	const gltf = new GLTFLoader();
	const hero = base.includes('/ubc/');
	type Model = { scene: THREE.Object3D };
	if (!RAW && !loading) {
		const files = hero
			? [gltf.loadAsync(`${base}man.gltf`), gltf.loadAsync(`${base}woman.gltf`), loadImage(`${base}man.jpg`), loadImage(`${base}woman.jpg`), loadImage(`${base}eye.png`)]
			: [gltf.loadAsync(`${base}man.glb`), gltf.loadAsync(`${base}woman.glb`)];
		loading = Promise.all(files as Promise<unknown>[])
			.then((got) => {
				const [man, woman, manSkin, womanSkin, eye] = got as [Model, Model, HTMLImageElement?, HTMLImageElement?, HTMLImageElement?];
				RAW = { man: rawOf(man.scene, manSkin ?? null, 'man'), woman: rawOf(woman.scene, womanSkin ?? null, 'woman'), boy: null, girl: null, eye: eye ?? null };
				heroBodies = hero;
				return true;
			})
			.catch((err) => {
				console.warn('stage: the body models did not load; the hall of dress uses its lofted form', err);
				loading = null;
				return false;
			});
	}
	const grown = RAW ? Promise.resolve(true) : loading!;
	if (!children || hero) return grown;
	// the boy and the girl are fetched only where a child is to stand; without them a child stands on a grown body built small
	return grown.then((ok) => {
		if (!ok || !RAW || heroBodies || (RAW.boy && RAW.girl)) return ok;
		young ??= Promise.all([gltf.loadAsync(`${base}boy.glb`), gltf.loadAsync(`${base}girl.glb`)])
			.then(([boy, girl]) => {
				if (RAW) Object.assign(RAW, { boy: rawOf((boy as Model).scene, null, 'boy'), girl: rawOf((girl as Model).scene, null, 'girl') });
				return true;
			})
			.catch((err) => {
				console.warn('stage: the children’s bodies did not load; a child stands on a grown body built small', err);
				young = null;
				return true;
			});
		return young;
	});
}

export const bodiesReady = (): boolean => !!RAW;

/** MakeHuman's own heights of one of the bodies, metres, once they are loaded. */
export const bodyStatures = (kind: BodyKind): Statures | null => RAW?.[kind]?.stature ?? null;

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

/**
 * A pose of the whole body: bones turned in order, each with all that hangs from it, by angles in the
 * model's own space (radians: `x` nods it forward, `y` turns it to the body's left, `z` leans it to the
 * body's right). Name the trunk before the limbs. `arms` sets the arms first, as the hall's stances do.
 */
export type BodyPose = { arms?: ArmAim[]; turns?: [bone: string, x: number, y: number, z: number][] };

const _e = new THREE.Euler();

function setPose(raw: Raw, b: Required<Build>, arms: ArmAim[] | null, turns?: BodyPose['turns']): void {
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
	for (const [name, x, y, z] of turns ?? []) {
		const bone = raw.bones[raw.byName.get(name) ?? -1];
		if (bone) turn(bone, _q.setFromEuler(_e.set(x, y, z, 'YXZ')));
	}
	raw.root.updateMatrixWorld(true);
}

/** An arm hanging by the side: how the body stands to be measured. `s` is 1 for the left arm, -1 for the right. */
export const restAim = (s: number): ArmAim => ({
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

/** Where the edge p→q crosses the level `y`, pushed onto `out` as x, z (nothing if it does not). */
function cross(out: number[], pos: Float32Array, p: number, q: number, y: number): void {
	const y0 = pos[p * 3 + 1];
	const y1 = pos[q * 3 + 1];
	if ((y0 - y) * (y1 - y) > 0 || y0 === y1) return;
	const k = (y - y0) / (y1 - y0);
	out.push(pos[p * 3] + (pos[q * 3] - pos[p * 3]) * k, pos[p * 3 + 2] + (pos[q * 3 + 2] - pos[p * 3 + 2]) * k);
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
			// the triangle's three edges, a→b, b→c, c→a, in that order
			cross(pts[r], pos, a, b, y);
			cross(pts[r], pos, b, c, y);
			cross(pts[r], pos, c, a, y);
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
			for (let dr = -1; dr <= 1; dr++) {
				const rr = r + dr;
				if (rr < 0 || rr > n) continue;
				for (let db = -1; db <= 1; db++) m = Math.max(m, data[rr * BINS + ((b + db + BINS) % BINS)] * (dr || db ? 0.85 : 1));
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
	kind: BodyKind;
	woman: boolean;
	build: Required<Build>;
	/** The body it was measured on, at its own height of MakeHuman's. */
	raw: Raw;
	/** That body's standing height as MakeHuman made it, metres. */
	stature: number;
	/** The head's width against the head that caps, crowns and helmets are made for (16.6 cm across). */
	headK: number;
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

/** The head that everything worn on a head is made for: half its width where a band goes round it, and how far under the crown that is, metres. */
const HAT_HALF = 0.0675;
const HAT_BAND = 0.06;

/**
 * The measures of a figure's body, or `null` when the models are not loaded. `height` is how tall the
 * figure stands, metres: the body is MakeHuman's at that height. A child stands on the boy's or the
 * girl's body, as it is.
 */
export function bodyShape(woman: boolean, build?: BuildName | Build, height?: number, people?: People, face?: FaceType): BodyShape | null {
	if (!RAW) return null;
	const child = build === 'child' && !heroBodies && RAW.boy && RAW.girl;
	return bodyShapeOf(child ? (woman ? 'girl' : 'boy') : woman ? 'woman' : 'man', child ? undefined : build, height, people, child ? undefined : face);
}

/** The measures of one of the four bodies at a height of its own (MakeHuman's middle height if none is given). */
export function bodyShapeOf(kind: BodyKind, build?: BuildName | Build, height?: number, people?: People, face?: FaceType): BodyShape | null {
	if (!RAW) return null;
	const model = RAW[kind];
	if (!model) return null;
	const woman = isWoman(kind);
	// a build MakeHuman made is the body's own shape, and nothing of ours is let out or taken in on top of it
	const { mix, own, people: of } = heroBodies ? { mix: [] as Mix, own: false, people: undefined } : mixOf(model, build, people, face);
	const b = resolve(kind, own ? undefined : build);
	const t = tallness(model, height, mix);
	const key = `${kind}:${t}:${of ?? ''}:${mix.map(([name, w]) => `${name}*${w}`).join('+')}:${Object.values(b)
		.map((v) => v.toFixed(3))
		.join(',')}`;
	const hit = SHAPES.get(key);
	if (hit !== undefined) return hit;
	const raw = rawAt(model, t, mix, of);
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
	const eyeAt = (ey / raw.eyes.count) * k + lift;
	// the head's width where a band goes round it, 6 cm under the crown of the head a hat is made for (and
	// lower on a larger head, so the measure is taken twice over)
	let headK = 1;
	if (!heroBodies)
		for (let i = 0; i < 3; i++) {
			const y = H0 - HAT_BAND * headK;
			headK = headRows.reduce((a, r) => (Math.abs(r.y - y) < Math.abs(a.y - y) ? r : a)).rx / HAT_HALF;
		}
	const shape: BodyShape = {
		key,
		kind,
		woman,
		build: b,
		raw,
		stature: hi - lo,
		headK,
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
		eyeY: eyeAt,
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
	/**
	 * For a body shown with its face: the front of the head again, as a skin to carry the drawn face
	 * (its texture coordinates are the face seen from straight ahead, over `marks.rect`), and what was
	 * measured of the face. The eyes' texture coordinates are then the eye picture's (`paintEyes`).
	 */
	face?: THREE.BufferGeometry;
	/** With a face: the skin again for an inked outline (the head, or the whole body), its eyes left open. It shares the skin's points. */
	outline?: THREE.BufferGeometry;
	marks?: FaceMarks;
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
 * them. `turns` poses the whole body (see `BodyPose`), and the body is then stood back on the floor
 * on whatever of it is lowest. `face` keeps the face as MakeHuman modelled it; without it the face is
 * smoothed blank, as a mannequin's.
 */
export function bodyPosed(shape: BodyShape, arms: ArmAim[] | null, o: { shod?: boolean; turns?: BodyPose['turns']; face?: boolean; ink?: 'head' | 'body'; eyes?: EyeType; painted?: boolean } = {}): PosedBody {
	const raw = shape.raw;
	// the comic pack's bodies keep a mannequin's blank face: the drawn one is made for MakeHuman's head
	const wantFace = !!o.face && !heroBodies;
	setPose(raw, shape.build, arms, o.turns);
	const { k, back } = shape;
	let lift = shape.lift;
	const scale = (pos: Float32Array, count: number) => {
		for (let i = 0; i < count; i++) {
			pos[i * 3] *= k;
			pos[i * 3 + 1] = pos[i * 3 + 1] * k + lift;
			pos[i * 3 + 2] = pos[i * 3 + 2] * k - back;
		}
	};
	const styled = wantFace ? drawnRaw(raw, o.eyes, !!o.painted) : raw;
	const skin = made(raw, styled.skin, shape.build);
	if (o.turns?.length) {
		let lo = Infinity;
		for (let i = 0; i < raw.skin.count; i++) lo = Math.min(lo, skin.pos[i * 3 + 1]);
		lift = -lo * k;
	}
	scale(skin.pos, raw.skin.count);
	if (!wantFace) blankFace(skin.pos, skin.nor, raw.headW, shape);
	const brows = made(raw, styled.brows, shape.build);
	scale(brows.pos, raw.brows.count);
	const eyes = made(raw, styled.eyes, shape.build);
	scale(eyes.pos, raw.eyes.count);
	const eyeGeo = geometry(raw.eyes, eyes.pos, eyes.nor);
	const drawn = wantFace ? faceOf(raw.base) : null;
	let face: THREE.BufferGeometry | undefined;
	if (drawn) {
		eyeGeo.setAttribute('uv', new THREE.BufferAttribute(drawn.eyeUV, 2));
		// the second skin is its own small mesh: only the points of the face, where they stand in this pose
		const n = drawn.verts.length;
		const fp = new Float32Array(n * 3);
		const fn = new Float32Array(n * 3);
		for (let v = 0; v < n; v++) {
			const from = drawn.verts[v] * 3;
			for (let c = 0; c < 3; c++) {
				fp[v * 3 + c] = skin.pos[from + c];
				fn[v * 3 + c] = skin.nor[from + c];
			}
		}
		face = new THREE.BufferGeometry();
		face.setAttribute('position', new THREE.BufferAttribute(fp, 3));
		face.setAttribute('normal', new THREE.BufferAttribute(fn, 3));
		face.setAttribute('uv', new THREE.BufferAttribute(drawn.uv, 2));
		face.setIndex(new THREE.BufferAttribute(drawn.index, 1));
	}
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
	const skinGeo = geometry(raw.skin, skin.pos, skin.nor, keep);
	// a drawn body is painted as a cel: where its second shade falls on the trunk goes with the skin
	if (wantFace) skinGeo.setAttribute('celUnder', new THREE.BufferAttribute(hollows(raw, skin.pos, skin.nor, k), 2));
	let outline: THREE.BufferGeometry | undefined;
	// (the painted look has no ink round it)
	if (drawn && !o.painted) {
		// the outline is the skin again, less the lids: inked, their inner faces would close over the eyes;
		// read where the face was measured: on the body's base, whatever its build
		const rest = raw.base.skin.pos;
		const balls = eyeBalls(raw.base.eyes.pos);
		const lips = drawn.marks.mouth;
		const lx0 = lips.line[0][0];
		const lx1 = lips.line[lips.line.length - 1][0];
		const ly = lips.line[Math.floor(lips.line.length / 2)][1];
		const pad = (lx1 - lx0) * 0.4;
		const nose = drawn.marks.nose;
		const apart = drawn.marks.eyes[1].c[0] - drawn.marks.eyes[0].c[0];
		const high = PEOPLE_FACES.has(raw.base);
		const eyeLevel = (drawn.marks.eyes[0].c[1] + drawn.marks.eyes[1].c[1]) / 2;
		const browY = Math.max(drawn.marks.eyes[0].mid[1], drawn.marks.eyes[1].mid[1]) + apart * 0.45;
		const lidded = (v: number) => {
			const x = rest[v * 3];
			const y = rest[v * 3 + 1];
			const z = rest[v * 3 + 2];
			// nor what lies inside the mouth and the nostrils, behind the skin a viewer sees
			const behind = drawn.marks.depthAt(x, y) - z;
			if (behind > 0.004 && behind < 0.03 && Math.abs(x) < Math.max(lx1 - lx0 + pad, apart * 0.4) && y > ly - lips.lower * 2.4 && y < nose.tip + apart * 0.22) return true;
			// nor the corners of the mouth, where the crease between the lips would ink itself; nor the underside of the
			// nose to either side of its ridge. The face's middle line is inked: it is its profile.
			// nor, on a high-nosed face, the walls of the deep sockets and the fold from the nose's wing to the mouth: so
			// steep that they would ink themselves as lines down the face. The ridge is inked.
			// (beside the nose, and above it between the eyes; the nose itself is inked whole, or it has no outline from the side)
			if (high && behind < 0.03 && Math.abs(x) > apart * (y > eyeLevel - apart * 0.1 ? 0.14 : 0.28) && Math.abs(x) < apart * 0.5 && y > ly - apart * 0.1 && y < browY) return true;
			if (behind < 0.03) {
				const mx = (lx0 + lx1) / 2;
				if (Math.abs(x - mx) > (lx1 - lx0) * 0.36 && x > lx0 - pad && x < lx1 + pad && y > ly - lips.lower * 1.2 && y < ly + lips.upper * 1.1) return true;
				if (Math.abs(x) > apart * 0.09 && Math.abs(x) < apart * 0.36 && y > nose.base - apart * 0.03 && y < nose.tip - apart * 0.02) return true;
			}
			return balls.some((b) => Math.hypot(x - b.c[0], y - b.c[1], z - b.c[2]) < b.r * 1.5);
		};
		const whole = o.ink === 'body';
		const idx: number[] = [];
		const index = raw.skin.index;
		for (let t = 0; t < index.length; t += 3) {
			const a = index[t];
			const b = index[t + 1];
			const c = index[t + 2];
			if (keep && !keep(a, b, c)) continue;
			if (!whole && !(raw.headW[a] > 0.5 && raw.headW[b] > 0.5 && raw.headW[c] > 0.5)) continue;
			if (lidded(a) || lidded(b) || lidded(c)) continue;
			idx.push(a, b, c);
		}
		outline = new THREE.BufferGeometry();
		outline.setAttribute('position', skinGeo.getAttribute('position'));
		outline.setAttribute('normal', skinGeo.getAttribute('normal'));
		outline.setIndex(idx);
	}
	return { skin: skinGeo, brows: geometry(raw.brows, brows.pos, brows.nor), eyes: eyeGeo, arms: joints, armR, face, marks: drawn?.marks, outline };
}

/** `verts` are the points of the skin the face is made of; `uv` and `index` are of those points alone. */
type Drawn = { marks: FaceMarks; verts: Uint32Array; uv: Float32Array; index: Uint32Array; eyeUV: Float32Array };
const FACES = new Map<Raw, Drawn | null>();


/**
 * What a drawn face needs of a body, measured once on the body as it was drawn: where its features
 * are, the front of its head as a second skin whose texture coordinates are the face seen from
 * straight ahead, and the eyes' coordinates on the eye picture.
 */
function faceOf(raw: Raw): Drawn | null {
	const hit = FACES.get(raw);
	if (hit !== undefined) return hit;
	const { pos, nor, index } = raw.skin;
	const marks = measureFace(pos, index, (v) => raw.headW[v] > 0.5, raw.eyes.pos);
	let out: Drawn | null = null;
	if (marks) {
		const { rect } = marks;
		const uv = new Float32Array(raw.skin.count * 2);
		for (let i = 0; i < raw.skin.count; i++) {
			uv[i * 2] = (pos[i * 3] - rect.x0) / rect.size;
			uv[i * 2 + 1] = (pos[i * 3 + 1] - rect.y0) / rect.size;
		}
		// the face is the skin of the head that looks forward, in front of the ears
		const earZ = Math.min(marks.eyes[0].c[2], marks.eyes[1].c[2]) - (marks.eyes[1].c[0] - marks.eyes[0].c[0]) * 0.75;
		// and only its outer surface: not the inside of the mouth, the nostrils or the sockets behind the eyes
		const front = (v: number) => raw.headW[v] > 0.5 && nor[v * 3 + 2] > -0.25 && pos[v * 3 + 2] > earZ && pos[v * 3 + 2] > marks.depthAt(pos[v * 3], pos[v * 3 + 1]) - 0.003 && uv[v * 2] > 0 && uv[v * 2] < 1 && uv[v * 2 + 1] > 0 && uv[v * 2 + 1] < 1;
		const keep: number[] = [];
		for (let t = 0; t < index.length; t += 3) if (front(index[t]) && front(index[t + 1]) && front(index[t + 2])) keep.push(index[t], index[t + 1], index[t + 2]);
		const slot = new Map<number, number>();
		const verts: number[] = [];
		const tri = keep.map((v) => {
			let to = slot.get(v);
			if (to === undefined) {
				slot.set(v, (to = verts.length));
				verts.push(v);
			}
			return to;
		});
		const own = new Float32Array(verts.length * 2);
		verts.forEach((v, k) => {
			own[k * 2] = uv[v * 2];
			own[k * 2 + 1] = uv[v * 2 + 1];
		});
		out = { marks, verts: new Uint32Array(verts), uv: own, index: new Uint32Array(tri), eyeUV: eyeUV(raw.eyes.pos, marks) };
	}
	FACES.set(raw, out);
	return out;
}

/** The two eyeballs of a body at rest: the middle and the radius of each, the one on the model's -x side first. */
function eyeBalls(eyes: Float32Array): { c: number[]; r: number }[] {
	return [-1, 1].map((side) => {
		const lo = [Infinity, Infinity, Infinity];
		const hi = [-Infinity, -Infinity, -Infinity];
		for (let i = 0; i < eyes.length; i += 3) {
			if (eyes[i] * side <= 0) continue;
			for (let c = 0; c < 3; c++) {
				lo[c] = Math.min(lo[c], eyes[i + c]);
				hi[c] = Math.max(hi[c], eyes[i + c]);
			}
		}
		return { c: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], r: (hi[0] - lo[0] + hi[1] - lo[1]) / 4 };
	});
}

const DRAWN = new WeakMap<Raw, Map<string, Raw>>();
/** How much of the way to the simple surface the face is moved, and how much of that surface's light it takes. */
const FACE_FLAT = 0.8;
/** And in the painted look. */
const FACE_SOFT = 0.6;
const FACE_LIGHT = 0.9;
/** How many times larger than MakeHuman made them the eyes of a drawn face are. */
const EYE_GROW: Record<BodyKind, number> = { man: 1.45, woman: 1.45, boy: 1.38, girl: 1.4 };

/**
 * The profile a drawn face is cut to, once its modelled relief has been melted away. A likeness's nose,
 * with its wings and nostrils, inks itself into blots; a drawing's is a wedge: one ridge from between
 * the eyes out to a point, two flat sides, and a short plane back under the tip. Lengths are in the
 * distance between the eyes' middles.
 */
type Cut = {
	nose: {
		/** Where the ridge begins, above the eyes' level, and how far the tip is moved up from the model's own. */
		top: number;
		tip: number;
		/** How far the tip stands out, and the ridge where it begins. */
		high: number;
		bridge: number;
		/** The ridge's line from its beginning to the tip: above 1 it is scooped, below 1 it bows out; `hump` is a rise in its middle. */
		curve: number;
		hump: number;
		/** Half the nose's width where the ridge begins, and at the tip. */
		wide: [number, number];
		/** How far below the tip the plane under it meets the face: short is a sharp upturned tip, long a drooping one. */
		under: number;
	};
	/** How far the eyes are set back into the head, in eyeballs' radii. */
	sink: number;
	/** How far the brow stands out over the eyes. */
	brow: number;
	/** The modelling of the lips against a plain face's, and how far the chin stands out. */
	lips: number;
	chin: number;
};

// (the ridge begins above the eyes on every face: begun at their level, the far brow showed over it from the side)
const CUTS: Record<BodyKind | People, Cut> = {
	man: { nose: { top: 0.2, tip: 0.02, high: 0.22, bridge: 0.055, curve: 1.3, hump: 0, wide: [0.06, 0.17], under: 0.08 }, sink: 0.3, brow: 0, lips: 1, chin: 0.05 },
	woman: { nose: { top: 0.15, tip: 0.03, high: 0.18, bridge: 0.04, curve: 1.5, hump: 0, wide: [0.05, 0.14], under: 0.07 }, sink: 0.25, brow: 0, lips: 1.2, chin: 0.035 },
	boy: { nose: { top: 0.1, tip: 0.03, high: 0.14, bridge: 0.03, curve: 1.6, hump: 0, wide: [0.05, 0.14], under: 0.06 }, sink: 0.2, brow: 0, lips: 0.9, chin: 0.025 },
	girl: { nose: { top: 0.1, tip: 0.03, high: 0.13, bridge: 0.03, curve: 1.6, hump: 0, wide: [0.05, 0.13], under: 0.06 }, sink: 0.2, brow: 0, lips: 0.9, chin: 0.025 },
	indian: { nose: { top: 0.14, tip: -0.02, high: 0.31, bridge: 0.08, curve: 1, hump: 0, wide: [0.07, 0.22], under: 0.1 }, sink: 0.5, brow: 0.03, lips: 1.7, chin: 0.045 },
	// (the nose of a Persian and of a European is carried a little past life, asked 2026-12-07: the one hooked, the other long and straight)
	persian: { nose: { top: 0.24, tip: -0.09, high: 0.5, bridge: 0.17, curve: 0.8, hump: 0.07, wide: [0.08, 0.24], under: 0.14 }, sink: 0.8, brow: 0.08, lips: 1.1, chin: 0.07 },
	european: { nose: { top: 0.26, tip: -0.03, high: 0.52, bridge: 0.2, curve: 1.05, hump: 0, wide: [0.07, 0.2], under: 0.09 }, sink: 0.85, brow: 0.1, lips: 0.8, chin: 0.09 },
	// (a Turk of the steppe stands between a Korean and a Westerner: the nose a little larger and straighter than a Korean's)
	turk: { nose: { top: 0.12, tip: 0, high: 0.31, bridge: 0.08, curve: 1.1, hump: 0.015, wide: [0.065, 0.19], under: 0.09 }, sink: 0.45, brow: 0.03, lips: 1, chin: 0.06 },
	arab: { nose: { top: 0.2, tip: -0.06, high: 0.44, bridge: 0.14, curve: 0.9, hump: 0.04, wide: [0.075, 0.22], under: 0.12 }, sink: 0.7, brow: 0.06, lips: 1.2, chin: 0.06 },
	southeast: { nose: { top: 0.03, tip: 0.01, high: 0.2, bridge: 0.02, curve: 1.3, hump: 0, wide: [0.07, 0.23], under: 0.08 }, sink: 0.3, brow: 0, lips: 1.6, chin: 0.035 },
	tibetan: { nose: { top: 0.1, tip: 0, high: 0.27, bridge: 0.06, curve: 1.1, hump: 0.01, wide: [0.06, 0.19], under: 0.09 }, sink: 0.35, brow: 0.02, lips: 1, chin: 0.05 }
};

/** A woman of another people has that people's face, cut finer. */
function cutOf(raw: Raw): Cut {
	const own = CUTS[raw.kind];
	if (!raw.people) return own;
	const c = CUTS[raw.people];
	if (raw.kind === 'man') return c;
	return { ...c, nose: { ...c.nose, high: c.nose.high * 0.8, bridge: c.nose.bridge * 0.8, wide: [c.nose.wide[0] * 0.85, c.nose.wide[1] * 0.85] }, sink: c.sink * 0.8, brow: c.brow * 0.5, chin: c.chin * 0.7, lips: c.lips * 1.15 };
}

/**
 * A body with the face of a drawing: the same body, its face moved most of the way to the simple
 * surface `softenFace` finds (no wings to the nose, lips that are hardly modelled, no hollows), lit almost
 * wholly as that surface is, and then cut to a drawing's profile (`Cut`): a wedge of a nose, a little of
 * the lips and the chin, and the eyes set back into the head so they do not stand on its outline. The
 * head's own outline, the ears and everything behind the face are as they were. Done on the body at
 * rest, so it holds in any pose.
 */
function drawnRaw(raw: Raw, eyeCut?: EyeType, painted = false): Raw {
	let kept = DRAWN.get(raw);
	if (!kept) DRAWN.set(raw, (kept = new Map()));
	const kind = `${eyeCut ?? ''}:${painted ? 'p' : ''}`;
	const hit = kept.get(kind);
	if (hit) return hit;
	const { skin } = raw;
	const head = (v: number) => raw.headW[v] > 0.5;
	const relief = softenFace(skin.pos, skin.index, head, raw.eyes.pos);
	const marks = relief ? measureFace(skin.pos, skin.index, head, raw.eyes.pos) : null;
	let out = raw;
	if (relief && marks) {
		const { rect, n } = relief;
		const px = rect.size / n;
		const pos = new Float32Array(skin.pos);
		const nor = new Float32Array(skin.nor);
		const step = THREE.MathUtils.smoothstep;
		const cut = cutOf(raw);
		const a = marks.eyes[1].c[0] - marks.eyes[0].c[0];
		const eyeY = (marks.eyes[0].c[1] + marks.eyes[1].c[1]) / 2;
		const at = (f: Float32Array, x: number, y: number): number => {
			const i = Math.max(0, Math.min(n - 2, Math.floor(x)));
			const j = Math.max(0, Math.min(n - 2, Math.floor(y)));
			const u = Math.max(0, Math.min(1, x - i));
			const v = Math.max(0, Math.min(1, y - j));
			return (f[j * n + i] * (1 - u) + f[j * n + i + 1] * u) * (1 - v) + (f[(j + 1) * n + i] * (1 - u) + f[(j + 1) * n + i + 1] * u) * v;
		};
		const near = (f: Float32Array, x: number, y: number): number => f[Math.max(0, Math.min(n - 1, Math.round(y))) * n + Math.max(0, Math.min(n - 1, Math.round(x)))];
		// the nose is melted altogether: it is cut anew below
		const noseBox = (x: number, y: number) => (1 - step(Math.abs(x), a * 0.3, a * 0.44)) * step(y, marks.nose.base - a * 0.2, marks.nose.base - a * 0.08) * (1 - step(y, eyeY + a * 0.05, eyeY + a * 0.2));
		for (let v = 0; v < skin.count; v++) {
			if (raw.headW[v] < 0.5) continue;
			const x = (skin.pos[v * 3] - rect.x0) / px;
			const y = (skin.pos[v * 3 + 1] - rect.y0) / px;
			if (x < 1 || y < 1 || x > n - 2 || y > n - 2) continue;
			const w = at(relief.weight, x, y);
			const soft = at(relief.soft, x, y);
			const lit = at(relief.light, x, y);
			if (!(lit > 0.001) || !Number.isFinite(soft)) continue;
			const z = skin.pos[v * 3 + 2];
			const front = near(relief.depth, x, y);
			// the skin a viewer sees goes to the simple surface; what lies behind it (the mouth, the nostrils) goes back with the skin in front of it
			const outer = skin.nor[v * 3 + 2] > -0.2 && z > front - 0.006;
			// (the measure can miss the crease at a corner of the lips and see through to the back of the mouth: a point is never behind itself)
			const move = outer ? soft - z : Number.isFinite(front) && z > front - 0.03 ? THREE.MathUtils.clamp(soft - Math.max(front, z), -0.012, 0.012) : 0;
			// (softly shaded, the painted look keeps more of the lips' and the cheeks' modelling)
			const flat = (painted ? FACE_SOFT : FACE_FLAT) + (0.97 - (painted ? FACE_SOFT : FACE_FLAT)) * noseBox(skin.pos[v * 3], skin.pos[v * 3 + 1]);
			pos[v * 3 + 2] = z + move * flat * w;
			if (!outer) continue;
			const k = FACE_LIGHT * lit;
			const na = skin.nor[v * 3] * (1 - k) + at(relief.nx, x, y) * k;
			const nb = skin.nor[v * 3 + 1] * (1 - k) + at(relief.ny, x, y) * k;
			const nc = skin.nor[v * 3 + 2] * (1 - k) + at(relief.nz, x, y) * k;
			const l = Math.hypot(na, nb, nc) || 1;
			nor[v * 3] = na / l;
			nor[v * 3 + 1] = nb / l;
			nor[v * 3 + 2] = nc / l;
		}
		// then the eyes are opened wide: everything about each eye (the ball, the lids, the lashes) grown about the
		// ball's middle by one measure in every direction, the growth dying away into the cheek and the brow.
		// Grown so, an eye would stand out of the head and show on its outline from the side; so it is set back
		// as it grows, by all it grew forward and a little more. The nose's bridge between the eyes stays.
		const grow = EYE_GROW[raw.kind] - 1;
		const eyes = new Float32Array(raw.eyes.pos);
		const lash = new Float32Array(raw.brows.pos);
		const balls = eyeBalls(raw.eyes.pos);
		const widen = (from: Float32Array, to: Float32Array, count: number, pick?: (v: number) => boolean) => {
			for (let v = 0; v < count; v++) {
				if (pick && !pick(v)) continue;
				for (const ball of balls) {
					const dx = from[v * 3] - ball.c[0];
					const dy = from[v * 3 + 1] - ball.c[1];
					const dz = from[v * 3 + 2] - ball.c[2];
					const reach = 1 - step(Math.hypot(dx, dy, dz) / ball.r, 1.35, 2.9);
					if (!(reach > 0)) continue;
					const w = grow * reach;
					to[v * 3] += dx * w;
					to[v * 3 + 1] += dy * w;
					to[v * 3 + 2] += dz * w - (grow + cut.sink) * ball.r * reach * (pick ? step(Math.abs(from[v * 3]), a * 0.05, a * 0.2) : 1);
				}
			}
		};
		const flat = Float32Array.from(pos);
		widen(flat, pos, skin.count, head);
		widen(raw.eyes.pos, eyes, raw.eyes.count);
		widen(raw.brows.pos, lash, raw.brows.count);

		// another cut of eye is the same eye with its lids set otherwise: each lid turned about the ball's middle,
		// toward the eye's level or away from it, and the whole opening turned so its outer corner lifts or drops
		const lids = lidsOf(eyeCut, raw.kind === 'man' && !!raw.people && PEOPLE_DRAWN[raw.people].clear);
		if (lids) {
			const set = (p: Float32Array, count: number, pick?: (v: number) => boolean) => {
				for (let v = 0; v < count; v++) {
					if (pick && !pick(v)) continue;
					for (const ball of balls) {
						const big = ball.r * (1 + grow);
						const cz = ball.c[2] - (grow + cut.sink) * ball.r;
						const dx = p[v * 3] - ball.c[0];
						const dy = p[v * 3 + 1] - ball.c[1];
						const dz = p[v * 3 + 2] - cz;
						const m = (1 - step(Math.hypot(dx, dy, dz) / big, 1.12, 1.9)) * step(dz / big, 0, 0.35);
						if (!(m > 0)) continue;
						const far = Math.hypot(dy, dz);
						const th = Math.atan2(dy, dz);
						const to = th * (1 + ((th > 0 ? lids.top : lids.bottom) - 1) * m);
						const y = far * Math.sin(to);
						const turn = lids.roll * (ball.c[0] > 0 ? 1 : -1) * m;
						p[v * 3] = ball.c[0] + dx * Math.cos(turn) - y * Math.sin(turn);
						p[v * 3 + 1] = ball.c[1] + dx * Math.sin(turn) + y * Math.cos(turn);
						p[v * 3 + 2] = cz + far * Math.cos(to);
					}
				}
			};
			set(pos, skin.count, head);
			set(lash, raw.brows.count);
		}

		// and the face is cut to a drawing's profile
		const N = cut.nose;
		const yTop = eyeY + N.top * a;
		const yTip = marks.nose.tip + N.tip * a;
		const meet = marks.mouth.line[Math.floor(marks.mouth.line.length / 2)][1];
		const bell = (y: number, c: number, s: number) => Math.exp(-(((y - c) / (s * a)) ** 2));
		const noseAt = (x: number, y: number): number => {
			let h: number;
			let wide: number;
			if (y > yTop) {
				h = N.bridge * (1 - step(y, yTop, yTop + a * 0.3));
				wide = N.wide[0] * 1.4;
			} else if (y >= yTip) {
				const t = (yTop - y) / (yTop - yTip);
				h = N.bridge + (N.high - N.bridge) * Math.pow(t, N.curve) + N.hump * Math.sin(Math.PI * t);
				wide = N.wide[0] * 1.4 + (N.wide[1] - N.wide[0] * 1.4) * Math.min(1, t * 1.5);
			} else {
				h = N.high * Math.max(0, 1 - (yTip - y) / (N.under * a));
				wide = N.wide[1];
			}
			if (!(h > 0)) return 0;
			// two flat sides meeting in a ridge that is only just rounded
			const u = Math.abs(x) / (wide * a);
			return h * a * Math.max(0, 1 + 0.1 - Math.sqrt(u * u + 0.01));
		};
		for (let v = 0; v < skin.count; v++) {
			if (raw.headW[v] < 0.5) continue;
			const x = pos[v * 3];
			const y = pos[v * 3 + 1];
			const gx = (x - rect.x0) / px;
			const gy = (y - rect.y0) / px;
			if (gx < 1 || gy < 1 || gx > n - 2 || gy > n - 2) continue;
			const lit = at(relief.light, gx, gy);
			if (!(lit > 0.001)) continue;
			const mid = Math.exp(-((x / (a * 0.26)) ** 2));
			let dz = noseAt(x, y);
			dz += cut.lips * a * mid * (0.02 * bell(y, meet + a * 0.05, 0.035) - 0.016 * bell(y, meet, 0.016) + 0.026 * bell(y, meet - a * 0.06, 0.04));
			dz += cut.chin * a * bell(y, marks.chin, 0.13) * Math.exp(-((x / (a * 0.34)) ** 2));
			if (cut.brow) dz += cut.brow * a * bell(y, eyeY + a * 0.36, 0.14) * (1 - step(Math.abs(x), a * 0.7, a * 1.0));
			pos[v * 3 + 2] += dz * Math.min(1, lit * 1.5);
		}
		out = { ...raw, skin: { ...skin, pos, nor }, eyes: { ...raw.eyes, pos: eyes }, brows: { ...raw.brows, pos: lash } };
	}
	kept.set(kind, out);
	return out;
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
export function skinTexture(woman: boolean, tone: string, kind?: BodyKind): THREE.Texture | null {
	if (!RAW || typeof document === 'undefined') return null;
	const model = (kind && RAW[kind]) || (woman ? RAW.woman : RAW.man);
	const key = `${model.kind}:${tone}`;
	let tex = SKINS.get(key);
	if (tex) return tex;
	const img = model.image;
	if (!img) {
		tex = plainSkin(model, isWoman(model.kind), tone);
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
	paintOutFace(g, model);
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
