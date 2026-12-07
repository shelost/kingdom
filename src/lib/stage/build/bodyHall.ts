import * as THREE from 'three';
import type { BuildOptions, SiteBuild } from './types';
import { tangFutou, type RelicMats } from './relicModels';
import { flowerHairpins } from './relicHelms';
import { asukaCap } from './attireHats';
import { cached } from './attireCloth';
import { dressFigure, type Hair, type Outfit } from './attire';
import { bodyPosed, bodyShapeOf, restAim, skinTexture, type BodyKind, type BodyPose, type BuildName, type FaceType, type People } from './attireBody';
import { MOOD_EYES, PEOPLE_DRAWN, STYLE, faceMeshes, skinMaterial, type EyeType, type Mood } from './bodyFace';
import { forecourt } from './hallGrounds';
import { buildHall, type ExhibitSpec, type HallSpec } from './hall';

/**
 * The hall of bodies: the four figures every dressed figure in the stage stands on (a man, a woman, a
 * boy and a girl from MakeHuman, CC0), shown bare in their linen. Each stands as it was modelled, at
 * MakeHuman's own heights from its shortest to its tallest, in poses of the whole skeleton, in the
 * builds the hall of dress gives it, in a range of Korean skins, as the seven other peoples of the
 * story's ten (a Turk, a Tibetan, a man of the southern seas, an Indian, an Arab, a Persian and a Westerner), and with the cuts of eye and of face a figure
 * may be given in place of the plain ones.
 *
 * Nothing here is a reconstruction of anyone: these are a present-day model of the human figure, and
 * the hall is where to look at it without clothes in the way.
 */

type Turns = NonNullable<BodyPose['turns']>;

/**
 * Poses of the whole body, as turns of its bones in order (see `BodyPose`): `x` nods a bone forward, so a
 * thigh swings forward on a negative `x` and a knee bends on a positive one; `z` lifts the left arm out
 * to the side when positive, the right when negative.
 */
const POSES: Record<string, Turns> = {
	/** Walking, the left foot forward and the right arm with it. */
	stride: [
		['spine_02', 0.03, -0.1, 0],
		['thigh_l', -0.46, 0, 0],
		['calf_l', 0.2, 0, 0],
		['foot_l', -0.08, 0, 0],
		['thigh_r', 0.34, 0, 0],
		['calf_r', 0.42, 0, 0],
		['foot_r', 0.3, 0, 0],
		['upperarm_r', -0.5, 0, 0],
		['lowerarm_r', -0.35, 0, 0],
		['upperarm_l', 0.42, 0, 0],
		['lowerarm_l', -0.12, 0, 0]
	],
	/** Running: a longer step, the trunk forward, the elbows bent. */
	run: [
		['pelvis', 0.2, 0, 0],
		['spine_02', 0.05, -0.16, 0],
		['Head', -0.14, 0.08, 0],
		['thigh_l', -1.05, 0, 0],
		['calf_l', 1.0, 0, 0],
		['thigh_r', 0.28, 0, 0],
		['calf_r', 0.95, 0, 0],
		['foot_r', 0.5, 0, 0],
		['upperarm_r', -0.9, 0, 0],
		['lowerarm_r', -1.35, 0, 0],
		['upperarm_l', 0.75, 0, 0],
		['lowerarm_l', -1.3, 0, 0]
	],
	/** A bow from the hips, the legs straight and the arms hanging. */
	bow: [
		['pelvis', 0.34, 0, 0],
		['thigh_l', -0.34, 0, 0],
		['thigh_r', -0.34, 0, 0],
		['spine_01', 0.2, 0, 0],
		['spine_02', 0.2, 0, 0],
		['spine_03', 0.16, 0, 0],
		['neck_01', 0.12, 0, 0],
		['Head', 0.1, 0, 0],
		['upperarm_l', -0.86, 0, 0],
		['upperarm_r', -0.86, 0, 0]
	],
	/** Down on the right knee, the left foot set forward and the left forearm across its knee. */
	kneel: [
		['spine_02', 0.1, 0, 0],
		['Head', 0.16, 0, 0],
		['thigh_l', -1.42, 0, 0.06],
		['calf_l', 1.5, 0, 0],
		['foot_l', -0.08, 0, 0],
		['thigh_r', 0.12, 0, 0],
		['calf_r', 1.5, 0, 0],
		['foot_r', 0.55, 0, 0],
		['upperarm_l', -0.72, 0, 0],
		['lowerarm_l', -0.85, 0, -0.5],
		['upperarm_r', 0.06, 0, 0]
	],
	/** Both arms up: 만세. */
	raise: [
		['Head', -0.16, 0, 0],
		['clavicle_l', 0, 0, 0.3],
		['clavicle_r', 0, 0, -0.3],
		['upperarm_l', -0.1, 0, 2.3],
		['upperarm_r', -0.1, 0, -2.3],
		['lowerarm_l', 0, 0, 0.3],
		['lowerarm_r', 0, 0, -0.3]
	],
	/** An archer at full draw: the bow arm out to the left, the string hand at the jaw, the face along the arrow. */
	draw: [
		['thigh_l', 0, 0, 0.2],
		['thigh_r', 0, 0, -0.2],
		['spine_02', 0, 0.12, 0],
		['neck_01', 0, 0.5, 0],
		['Head', 0, 0.7, 0],
		['upperarm_l', 0, 0, 1.42],
		['lowerarm_l', 0, -0.2, 0],
		['upperarm_r', 0, -0.3, -1.5],
		['lowerarm_r', 0, 2.6, 0]
	],
	/** A swordsman's guard: the knees bent, the left foot forward, both hands before the belt. */
	guard: [
		['pelvis', 0.08, -0.25, 0],
		['Head', -0.04, 0.25, 0],
		['thigh_l', -0.62, 0.2, 0.1],
		['calf_l', 0.72, 0, 0],
		['foot_l', -0.1, 0, 0],
		['thigh_r', 0.14, -0.35, -0.16],
		['calf_r', 0.5, 0, 0],
		['foot_r', -0.35, 0, 0],
		['upperarm_l', -0.75, 0, -0.2],
		['lowerarm_l', -0.75, 0, -0.35],
		['upperarm_r', -0.6, 0, 0.2],
		['lowerarm_r', -0.9, 0, 0.3]
	],
	/** A wave: the right hand up beside the head, the weight on one leg. */
	wave: [
		['pelvis', 0, 0, 0.06],
		['spine_02', 0, 0, -0.08],
		['Head', 0, -0.12, -0.1],
		['thigh_r', 0, 0, -0.1],
		['upperarm_r', 0, 0, -1.25],
		['lowerarm_r', 0, 0, -1.5],
		['hand_r', 0, 0, -0.25],
		['upperarm_l', 0, 0, 0.06]
	]
};

// The flat peach of the concept art's skins (sampled there as #fcdcac for a man, #fce4bc for a woman), as it
// comes out on the stage. The paint itself is paler: the stage's grade warms every light colour (it takes
// about a quarter of the blue and a little green), so these land near #f7cd96 in a hall. They stay under the
// brightness where the stage's bloom begins.
const TONE: Record<BodyKind, string> = { man: '#eed8bf', woman: '#f1dfca', boy: '#efdac1', girl: '#f1dfca' };

/**
 * Korean skins from fair to sun-dark, as paint (each lands warmer in a hall, as TONE does). No record
 * says what colour the people of the Samhan were: these are the present-day range, there to tell a
 * court lady who keeps out of the sun from a soldier after a summer in the field. INVENTION.
 */
export const KOREAN_SKIN = { light: '#f5e8da', average: '#eed8bf', tan: '#dfc09d', dark: '#c79f79' } as const;
export type SkinTone = keyof typeof KOREAN_SKIN;

/** The skin each other people is painted in, a man's and a woman's: one middle tone of a wide range. */
const PEOPLE_SKIN: Record<People, [man: string, woman: string]> = {
	indian: ['#a97a55', '#b3845e'],
	persian: ['#d3ae88', '#dcbc9b'],
	// (pinker than any Korean skin, asked 2026-12-07)
	european: ['#f2cabf', '#f6d6cd'],
	turk: ['#dcb28a', '#e6c3a2'],
	arab: ['#a9754f', '#e2c2a2'],
	southeast: ['#8c5f40', '#986b4b'],
	tibetan: ['#c8906c', '#d29d7c']
};
/** And the brow and the iris, where they are not the story's own black: a brown brow and a grey-blue eye for the far west. */
const PEOPLE_LOOK: Partial<Record<People, { brow: string; iris: string }>> = { european: { brow: '#5a3d26', iris: '#6f93ad' } };

export type Bare = { kind: BodyKind; height?: number; build?: BuildName; pose?: keyof typeof POSES; drawn?: boolean; skin?: string; people?: People; eyes?: EyeType; face?: FaceType; painted?: boolean; bust?: boolean; mood?: Mood };

/**
 * Where a bust is cut, on the 1.72 m body every figure is measured on: lowest on the breastbone and rising to
 * either side, so it crosses the shoulders' caps, as the author's concept art cuts its portraits.
 */
const bustCut = (x: number) => 1.29 + 1.05 * x * x;
/** A bust is shown larger than life, so a face can be read from the hall's floor; and how tall the socle under it is, metres. */
const BUST_SCALE = 1.7;
const SOCLE = 0.3;
/** Where the collar is on a bust, above its foot: a small picture of a head (a wiki card) is framed from here up. */
export const BUST_COLLAR = SOCLE + (1.43 - 1.29) * BUST_SCALE;

/**
 * A figure cut off as a bust and stood on its socle. The cut is made where each point stands in the figure,
 * whatever mesh it belongs to: what lies wholly under the cut is left out, and whatever crosses it ends on it.
 */
function bustOf(m: RelicMats, g: THREE.Group): THREE.Group {
	g.scale.setScalar(1);
	g.position.set(0, 0, 0);
	g.updateMatrixWorld(true);
	const inv = g.matrixWorld.clone().invert();
	const v = new THREE.Vector3();
	// what lies wholly under the cut is taken off, not hidden: a hidden mesh still counts in the bust's bounds
	const gone: THREE.Object3D[] = [];
	g.traverse((o) => {
		const mesh = o as THREE.Mesh;
		if (!mesh.isMesh) return;
		const rel = inv.clone().multiply(mesh.matrixWorld);
		const back = rel.clone().invert();
		const geo = mesh.geometry;
		const src = geo.getAttribute('position');
		const pos = Float32Array.from(src.array as Float32Array);
		const under = new Uint8Array(src.count);
		let some = 0;
		for (let i = 0; i < src.count; i++) {
			v.fromBufferAttribute(src, i).applyMatrix4(rel);
			const cut = bustCut(v.x);
			if (v.y >= cut) continue;
			under[i] = 1;
			some++;
			v.y = cut;
			v.applyMatrix4(back);
			pos.set([v.x, v.y, v.z], i * 3);
		}
		if (!some) return;
		if (some === src.count) {
			gone.push(mesh);
			return;
		}
		const index = geo.getIndex();
		const at = (t: number) => (index ? index.getX(t) : t);
		const idx: number[] = [];
		for (let t = 0; t < (index ? index.count : src.count); t += 3) {
			const [a, b, c] = [at(t), at(t + 1), at(t + 2)];
			if (!(under[a] && under[b] && under[c])) idx.push(a, b, c);
		}
		const cutGeo = new THREE.BufferGeometry();
		for (const name of Object.keys(geo.attributes)) cutGeo.setAttribute(name, name === 'position' ? new THREE.BufferAttribute(pos, 3) : geo.getAttribute(name));
		cutGeo.setIndex(idx);
		mesh.geometry = cutGeo;
	});
	for (const o of gone) o.removeFromParent();
	// head and shoulders, larger than life, on a turned socle
	g.scale.setScalar(BUST_SCALE);
	g.position.y = SOCLE - bustCut(0) * BUST_SCALE;
	const out = new THREE.Group();
	out.add(g);
	const wood = cached(m, 'bust:socle', () => new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.5, metalness: 0.15 }));
	const turned = [
		[0.001, 0],
		[0.15, 0],
		[0.15, 0.03],
		[0.12, 0.05],
		[0.065, 0.1],
		[0.055, 0.2],
		[0.09, 0.27],
		[0.1, SOCLE + 0.012],
		[0.001, SOCLE + 0.012]
	].map(([x, y]) => new THREE.Vector2(x, y));
	const socle = new THREE.Mesh(new THREE.LatheGeometry(turned, 40), wood);
	socle.castShadow = true;
	out.add(socle);
	return out;
}

/** A head of hair, shown as a bust in a plain white collar: the hall of dress's own figure and hair, cut at the chest. */
export function hairBust(m: RelicMats, o: { kind: BodyKind; hair: Hair; people?: People; ribbon?: string; hairline?: 'peak' | 'round' | 'straight'; wear?: Outfit['head']; knotTie?: string }): THREE.Group {
	const woman = o.kind === 'woman' || o.kind === 'girl';
	const child = o.kind === 'boy' || o.kind === 'girl';
	const robe = { color: '#ece6d6', trim: '#d9d0ba', hem: 0.95, collar: 'right' as const, sleeve: 0.05 };
	return bustOf(m, dressFigure(m, { woman, build: child ? 'child' : undefined, height: child ? undefined : 1.72, hair: o.hair, hairline: o.hairline, people: o.people, ribbon: o.ribbon, head: o.wear, knotTie: o.knotTie, hairTo: 1.4, robe, inner: '#f4f0e6' }));
}

/** One of the bodies, bare, at its own height. `drawn` leaves the arms as the model was drawn, held out from the sides. */
export function bare(m: RelicMats, o: Bare): THREE.Group {
	const g = new THREE.Group();
	const shape = bodyShapeOf(o.kind, o.build, o.height, o.people, o.face);
	if (!shape) return g;
	const painted = o.painted ?? STYLE.painted;
	const eyes = o.eyes ?? (o.mood ? MOOD_EYES[o.mood] : painted ? 'smile' : o.people ? PEOPLE_DRAWN[o.people].eyes : undefined);
	const body = bodyPosed(shape, o.drawn ? null : [1, -1].map(restAim), { face: true, ink: 'body', turns: o.pose ? POSES[o.pose] : undefined, eyes, painted });
	const tone = o.skin ?? (o.people ? PEOPLE_SKIN[o.people][shape.woman ? 1 : 0] : TONE[o.kind]);
	const skin = cached(m, `bare:${o.kind}:${tone}:${painted ? 'p' : ''}`, () => skinMaterial(skinTexture(shape.woman, tone, o.kind), painted));
	const face = faceMeshes(m, body, `${o.kind}:${o.people ?? ''}:${o.face ?? ''}`, { woman: shape.woman, child: o.kind === 'boy' || o.kind === 'girl', people: o.people, eyes, skin: tone, painted, mood: o.mood, ...(o.people ? PEOPLE_LOOK[o.people] : undefined) });
	// the lashes are left off: MakeHuman draws them as cards for a painted picture the file does not bring
	for (const mesh of [new THREE.Mesh(body.skin, skin), face.eyes]) {
		mesh.userData.body = true;
		mesh.castShadow = true;
		g.add(mesh);
	}
	// the drawn face: brows, lashes, lips and the warmth of the cheeks, laid on the front of the head as a second skin
	if (face.paint) g.add(face.paint);
	// and the whole body's inked outline
	if (face.ink) g.add(face.ink);
	if (o.bust) return bustOf(m, g);
	// measured and baked at the hall's 1.72 m; shown at the body's own height
	g.scale.setScalar(shape.stature / 1.72);
	return g;
}

const NAME: Record<BodyKind, { en: string; ko: string }> = {
	man: { en: 'Man', ko: '남자' },
	woman: { en: 'Woman', ko: '여자' },
	boy: { en: 'Boy', ko: '소년' },
	girl: { en: 'Girl', ko: '소녀' }
};

/** MakeHuman's own heights of each body, metres: its shortest, its middle and its tallest (scripts/blender/make-hall-human.py prints them). */
const STATURE: Record<BodyKind, [number, number, number]> = {
	man: [1.277, 1.632, 2.334],
	woman: [1.153, 1.509, 2.21],
	boy: [0.973, 1.329, 1.89],
	girl: [0.877, 1.233, 1.794]
};

const SOURCE = 'MakeHuman (CC0), made with MPFB in Blender: scripts/blender/make-hall-human.py';
const cm = (metres: number) => `${metres.toFixed(2)} m`;

function entry(id: string, category: string, o: Bare, text: { en: string; ko: string; size: string; note: string; look?: string[]; rank?: number }): ExhibitSpec {
	return {
		id,
		nation: 'samhan',
		category,
		mount: 'mannequin',
		en: text.en,
		ko: text.ko,
		status: 'fictional',
		date: 'A present-day model',
		size: text.size,
		where: SOURCE,
		note: text.note,
		look: text.look,
		rank: text.rank,
		gender: o.kind === 'woman' || o.kind === 'girl' ? 'f' : 'm',
		// a figure with a height keeps the size its maker gave it; these have one height each, so the hall offers no switch
		height: o.bust ? undefined : { true: o.height ?? STATURE[o.kind][1], even: o.height ?? STATURE[o.kind][1] },
		make: (m) => bare(m, o)
	};
}

const KINDS: BodyKind[] = ['man', 'woman', 'boy', 'girl'];
const BUST_SIZE = `Bust, ${BUST_SCALE} times life`;

const AS_MADE: Record<BodyKind, string> = {
	man: 'A grown man of twenty-five as MakeHuman makes him at its middle height, with its East Asian measure, a little more muscle than its average and its proportions set toward the ideal. He stands as the model was drawn, the arms held out from the sides: the pose a skeleton is bound in.',
	woman: 'A grown woman of twenty-five at MakeHuman’s middle height, a little lighter than its average. The same mesh as the man, point for point, and the same skeleton: only the measures differ.',
	boy: 'A boy of ten: MakeHuman’s own child, not a man made small. The head is larger against the body, the legs shorter, the shoulders narrow.',
	girl: 'A girl of ten, as MakeHuman makes her. At ten the two children differ very little; she is the slighter and the shorter.'
};

const HEIGHTS: Record<BodyKind, [id: string, height: number, en: string][]> = {
	man: [
		['short', STATURE.man[0], 'MakeHuman’s shortest man'],
		['150', 1.5, 'Man at 1.50 m'],
		['172', 1.72, 'Man at 1.72 m'],
		['200', 2.0, 'Man at 2.00 m'],
		['tall', STATURE.man[2], 'MakeHuman’s tallest man']
	],
	woman: [
		['short', STATURE.woman[0], 'MakeHuman’s shortest woman'],
		['145', 1.45, 'Woman at 1.45 m'],
		['160', 1.6, 'Woman at 1.60 m'],
		['180', 1.8, 'Woman at 1.80 m'],
		['tall', STATURE.woman[2], 'MakeHuman’s tallest woman']
	],
	boy: [
		['short', STATURE.boy[0], 'MakeHuman’s shortest boy'],
		['tall', STATURE.boy[2], 'MakeHuman’s tallest boy']
	],
	girl: [
		['short', STATURE.girl[0], 'MakeHuman’s shortest girl'],
		['tall', STATURE.girl[2], 'MakeHuman’s tallest girl']
	]
};

const POSED: [id: keyof typeof POSES, kind: BodyKind, en: string, ko: string, note: string][] = [
	['stride', 'man', 'Walking', '걷기', 'Mid-step, the left foot forward and the right arm swung with it; the trunk turns a little against the hips.'],
	['kneel', 'man', 'Kneeling', '무릎 꿇기', 'Down on the right knee with the left foot set forward, the left forearm across its knee and the head bowed.'],
	['draw', 'man', 'Drawing a bow', '활 당기기', 'An archer at full draw with no bow in his hands: the left arm straight out, the right hand drawn to the jaw, the face turned along the arrow.'],
	['guard', 'man', 'On guard', '겨눔 자세', 'A swordsman’s guard: knees bent, the left foot forward, both hands brought before the belt.'],
	['bow', 'woman', 'Bowing', '절', 'A bow from the hips with the back and the neck carried over, the legs straight and the arms hanging.'],
	['raise', 'woman', 'Arms raised', '만세', 'Both arms up, the collarbones lifted with them and the face turned up.'],
	['run', 'boy', 'Running', '달리기', 'A long step with the trunk thrown forward and both elbows bent.'],
	['wave', 'girl', 'Waving', '손 흔들기', 'The right hand up beside the head, the weight on one leg and the head tipped.']
];

/**
 * The builds, a man's and then a woman's, each from the thinnest to the heaviest and then the old and
 * the young. `average` is the body as it is made, stood in the row to measure the others by.
 */
const BUILT: [build: BuildName, kind: BodyKind, en: string, ko: string, note: string][] = [
	['slight', 'man', 'Skinny build', '마른 체형', 'A thin man: weight 0.22, muscle 0.38.'],
	['average', 'man', 'Average build', '보통 체형', 'The man as he is made, to measure the others by: muscle 0.62, a little over MakeHuman’s average, and weight at the middle.'],
	['fit', 'man', 'Fit build', '탄탄한 체형', 'A man in training, with a chest and shoulders that show it: six tenths of the way from the average body to the heroic one, which is MakeHuman’s muscle at about 0.8.'],
	['heroic', 'man', 'Heroic build', '장수 체형', 'Very fit, a fighting man or a god in his strength: MakeHuman’s muscle near its most (0.92), its weight at the middle.'],
	['mighty', 'man', 'Mighty build', '근육질 체형', 'As strong as a body gets, for a wrestler or a guardian king: the change from the average body to the heroic one carried half as far again, past MakeHuman’s own most.'],
	['soft', 'man', 'Soft build', '살집 있는 체형', 'Out of training and a little heavy, the belly forward of the chest: four tenths of the way to the stout body.'],
	['large', 'man', 'Large build', '큰 체형', 'Big and heavy, for a river god or a dragon king: muscle 0.8 and weight 0.85, and MakeHuman’s change carried on by a third.'],
	['stout', 'man', 'Stout build', '뚱뚱한 체형', 'Round: MakeHuman’s heaviest man with little muscle. Its heaviest is solid, not round, so its change is carried on by seven tenths.'],
	['elder', 'man', 'Elder build', '노인 체형', 'About seventy: MakeHuman’s age 0.83, with less muscle. The trunk settles, the limbs thin, and the face ages with the body.'],
	['youth', 'man', 'Youth build', '소년 체형', 'About sixteen: MakeHuman’s age 0.32. Not yet filled out, the head a little larger against the body. He stands here at a grown man’s height, so he is a tall youth.'],
	['slight', 'woman', 'Skinny build', '마른 체형', 'A thin woman: weight 0.18, muscle 0.3.'],
	['average', 'woman', 'Average build', '보통 체형', 'The woman as she is made, to measure the others by: a little lighter than MakeHuman’s average, muscle 0.45 and weight 0.42.'],
	['fit', 'woman', 'Fit build', '탄탄한 체형', 'A woman in training: six tenths of the way from the average body to the heroic one.'],
	['heroic', 'woman', 'Heroic build', '장수 체형', 'Very fit, a woman who fights: muscle 0.74, weight just under the middle.'],
	['curvy', 'woman', 'Curvy build', '풍만한 체형', 'A full figure: MakeHuman’s breast measure at 0.85, a little more weight, and its proportions set to the ideal.'],
	['mother', 'woman', 'Mother’s build', '어머니 체형', 'A woman of about forty who has borne children: heavier and softer (weight 0.7, muscle 0.36), the breast fuller and lower, the belly and hips let out, and less of the ideal in her proportions.'],
	['soft', 'woman', 'Soft build', '살집 있는 체형', 'A little heavy: four tenths of the way to the stout body.'],
	['large', 'woman', 'Large build', '큰 체형', 'Big and heavy, for a giantess or a mountain grandmother: muscle 0.62, weight 0.8, carried on by a third.'],
	['stout', 'woman', 'Stout build', '뚱뚱한 체형', 'Round: MakeHuman’s heaviest woman, carried on by seven tenths.'],
	['elder', 'woman', 'Elder build', '노인 체형', 'About seventy: MakeHuman’s age 0.83, with less muscle.'],
	['youth', 'woman', 'Youth build', '소녀 체형', 'About sixteen: MakeHuman’s age 0.32.']
];

const TONED: [tone: SkinTone, en: string, ko: string, note: string][] = [
	['light', 'Fair skin', '흰 피부', 'The fairest: someone who lives indoors and under a veil or a hat, a court lady, a queen, a scholar.'],
	['average', 'Average skin', '보통 피부', 'The middle tone, and the one every figure in the hall of dress wears unless it is given another: the flat peach of the author’s concept art.'],
	['tan', 'Tanned skin', '그을린 피부', 'Browned by a season out of doors: a hwarang on the road, a sailor, a farmer’s wife.'],
	['dark', 'Sun-dark skin', '검게 탄 피부', 'The darkest of the range: years in the sun, a soldier on the frontier, a diver of Tamla, a salt-maker.']
];

const PEOPLED: [people: People, en: string, ko: string, note: string][] = [
	[
		'indian',
		'Indian',
		'인도',
		'A body and a face for the people of India. The Samguk Yusa says Heo Hwangok, queen of Geumgwan Gaya, came by sea from Ayuta, which later tradition places in India (legend, and the placing is disputed); the Buddha’s teaching and the monks who carried it came from there (record). The body is half MakeHuman’s Caucasian measure, a quarter its Asian and a quarter its African, with a face table of ours: a straight nose of middle height, full lips, large eyes. The drawing is ours too: a fuller lip, an eye lined all round as kohl is worn. The skin is one middle brown of a very wide range.'
	],
	[
		'persian',
		'Persian',
		'페르시아',
		'A body and a face for the people of Sasanian Persia. Glass and metalwork from the far west lie in the royal tombs of Gyeongju, and the stone guardians of Gwaereung, carved more than a century after the wars, have the deep eyes, high nose and curled beard of men from the west (record). The Persian epic Kushnama sends its prince Abtin to refuge in a land it calls Basila, which some read as Silla (legend, and the reading is disputed). The body is nine tenths MakeHuman’s Caucasian measure, with a face table of ours: a long high nose with a curved bridge, a brow that stands over the eyes, a strong chin, and a long head (장두형): long from brow to nape, the face long and narrow. Nose and head are carried a little past life, as a drawing does, so the people is told at a glance. The drawing is ours too: the shaded side of the nose, its wing and the line under its hanging tip; eyes set deep under a brow that stands clear of them, with the socket shaded and a fold in the lid. The skin is one middle tone of a wide range.'
	],
	[
		'european',
		'Westerner',
		'서양',
		'A body and a face for the people of the far west: the Tang called the Eastern Roman empire Fulin (拂菻), and its coins and glass reached the Three Kingdoms along the Silk Road (record). The mural of guest envoys in the tomb of the Tang prince Li Xian, of 706, shows three foreign envoys, whom scholars generally read as a man of the Eastern Roman empire, a man of Silla in a feathered cap, and a man of a north-eastern people (record; the readings are scholars’). The body is MakeHuman’s Caucasian measure, with a face table of ours: the long head (장두형) again, a long straight nose standing high from the brow, a heavy brow over deep-set eyes, flat cheeks, a long chin. Nose and head are carried a little past life, as the Persian’s are. The drawing is ours: a brown brow and a grey-blue eye, and a skin pinker than any Korean one, chosen to tell the people apart and standing for no one in particular.'
	],
	[
		'turk',
		'Turk of the steppe',
		'돌궐',
		'A body and a face for the Turks of the sixth and seventh centuries (突厥, the Göktürks), whose khaganate lay on the Mongolian steppe north of Tang: not the people of present-day Turkey. Their own stone inscriptions stand in the Orkhon valley, and the Chinese histories record their wars and marriages with Sui and Tang and their dealings with Goguryeo (record). No record measures their faces. Ours stands between a Korean and a Westerner: four tenths of the way to MakeHuman’s Caucasian body, a nose a little larger and straighter than a Korean’s, a heavier brow, a wind-browned skin.'
	],
	[
		'tibetan',
		'Tibetan',
		'토번',
		'A body and a face for the people of Tubo (吐蕃), the Tibetan empire that rose under Songtsen Gampo in these same years and became Tang’s rival in the west (record). Yan Liben’s scroll of the imperial sedan chair shows its minister Gar Tongtsen before Taizong (record; the scroll was not looked at for this). Ours is the Korean body a little way toward the Caucasian one, with a nose of middle height and a ruddy sun-dark skin: an invention.'
	],
	[
		'southeast',
		'Southern Seas',
		'남양',
		'A body and a face for the peoples of the southern seas: Linyi and Funan on the mainland, Srivijaya among the islands, whose ships carried pepper, incense and monks between India and Tang (record). Tang writers called dark-skinned people from the south Kunlun (record). Ours is the Korean body four tenths of the way to the Indian one, with a low broad nose, a full lip, a fold in the lid and a brown skin: an invention, one face for a very wide sea.'
	],
	[
		'arab',
		'Arab',
		'대식',
		'A body and a face for the Arabs, whom Tang called Dashi (大食, read Daesik here). The Old Book of Tang dates their first embassy to 651, as the Sasanian empire fell to them (record). Ours stands between the Persian and the Indian body: a high curved nose, less hung than the Persian’s, deep-set eyes with a fold in the lid and lined all round, a strong brow, a brown skin. An invention.'
	]
];

/** What marks each people's face beyond its shape, and where each mark comes from: said in every one of its exhibits. */
const PEOPLE_MARKS: Record<People, string> = {
	turk: 'He wears a long drooping moustache over a tuft under the lip, on a broad face with a narrowed eye: ours. Of their hair, writing about the Chinese sources says it was worn loose, and a gold belt buckle found in Kazakhstan shows a khagan with long hair (record, read about and not seen).',
	tibetan: 'The red patches on cheek, brow and chin are the red face (赭面). Later accounts say Princess Wencheng disliked the Tibetans’ red-painted faces and Songtsen Gampo stopped the custom for a time; painted coffin boards from Guolimu in Qinghai show men and women with red marks on their faces (record, read about and not seen; the boards may show the Azha, a people inside the empire). The pattern here is ours.',
	southeast: 'The Old Book of Tang says that south of Linyi all have curly hair and dark bodies and are together called Kunlun (record; scholars doubt how well it fits the peoples of these seas). For that line the skin here is the darkest in the hall; the round eye is ours.',
	indian: 'The red mark on the brow and a man’s upturned moustache are ours, after present custom, and are not checked against the wall paintings of Ajanta.',
	arab: 'The man is dark and full-bearded with a long, large nose and the woman is fair: after a line remembered from the Old Book of Tang’s account of Dashi. The passage was not found again when it was searched for, so it stands unchecked until the text is opened.',
	persian: 'A man’s full beard and moustache are ours, after the kings on Sasanian silver and rock reliefs in general, which were not looked at for this.',
	european: 'A man’s brown beard is ours.'
};

/** The peoples as they stand in their row: from the nearest neighbours to the far west. */
const PEOPLE_ORDER: People[] = ['turk', 'tibetan', 'southeast', 'indian', 'arab', 'persian', 'european'];

const EYED: [eyes: EyeType, en: string, ko: string, note: string][] = [
	['fox', 'Fox eyes', '여우눈', 'Hallakgungi’s eyes: long and narrow, the lower edge nearly straight, the upper one an arch, the outer corner lifted and run out to a point. The cunning, the beautiful, the not quite human.'],
	['round', 'Round eyes', '둥근 눈', 'Wide open all round, with no point at the corner: the young, the guileless, the startled.'],
	['sleepy', 'Sleepy eyes', '졸린 눈', 'The upper lid half down with a fold over it, the outer corner dropped: the gentle, the weary, the sly.'],
	['hawk', 'Hawk eyes', '매눈', 'Both lids drawn in and the outer corner lifted hard: the fierce, the watchful, a general on the wall.']
];

/**
 * Heads of hair of seventh-century East Asia, each on the body that wore it. The forms are the hall of dress's
 * own (`Hair` in attire.ts); the notes say what each rests on. `who` is whose it is, for the caption.
 */
/** Heads in the row with a rounded hairline, so the widow's peak of the others is seen against them. */
const HAIR_ROUND = new Set<Hair>(['coil', 'mizura', 'chignon', 'sickle', 'rings']);
/** Heads whose style is behind: a small picture of one (a wiki card) is turned to show it. */
export const HAIR_BEHIND = new Set(['hair-nape-woman', 'hair-braid-girl', 'hair-coil-woman', 'hair-plaits-man', 'hair-queue-man', 'hair-sickle-woman', 'hair-updo-woman', 'hair-braid-boy', 'hair-loose-woman']);

/** What a court head wears over its hair. */
const HAIR_WEAR = {
	futou: { make: tangFutou, seat: 'cap' as const },
	flowers: { make: flowerHairpins, seat: 'cap' as const },
	asuka: { make: asukaCap(), seat: 'cap' as const }
};

type HairRow = [nation: 'hairSamhan' | 'hairTang' | 'hairYamato' | 'hairNorth', hair: Hair, kind: BodyKind, en: string, ko: string, note: string, people?: People, more?: { id: string; wear: keyof typeof HAIR_WEAR }];

/** Heads of hair by nation: what a reader should know each people by, from across a courtyard. */
const HAIRS: HairRow[] = [
	['hairSamhan', 'topknot', 'man', 'Sangtu, the Samhan topknot', '상투', 'The hair is never cut: it is twisted into one rope, wound up on the crown, taller than it is wide, and bound at its foot with a strip of white cloth whose ends are left short. The white binding is the chronicle’s own sign of a Samhan head (the author’s rule, 2026-12-07: INVENTION; no record gives the cloth a colour). RECORD: the account of the Han in the Records of the Three Kingdoms says the men go bare-headed with the topknot showing (魁頭露紒); the Goguryeo tomb murals show it on wrestlers and hunters. A Chinese man of the Tang wore a knot on the crown too (髻), but kept it under the black gauze futou or a cap.'],
	['hairSamhan', 'braid', 'boy', 'A boy’s braid', '총각의 땋은머리', 'One braid down the back until the day the hair is wound up into a topknot. Later Korea kept exactly this for the unmarried; for the seventh century it is ours, taken from the let-down hair the Goguryeo murals give the young.'],
	['hairSamhan', 'loose', 'man', 'Loose hair', '풀어헤친 머리', 'The hair let down unbound. Chinese writers used the phrase (被髮) for peoples they thought wild. In the chronicle it is a mourner’s hair, a shaman’s, or a man’s whose topknot has been cut: ours.'],
	['hairSamhan', 'none', 'man', 'A monk’s shaven head', '삭발', 'RECORD: a Buddhist monk shaves the head on leaving the world, in every kingdom that took the teaching. Wonhyo and Uisang shaved theirs.'],
	['hairSamhan', 'wound', 'woman', 'The wound braid of Silla', '얹은머리', 'Braided and wound round the head, dressed with coloured silk and pearls. RECORD: the Book of Sui says so of Silla’s women (婦人辮髮繞頭 以雜綵及珠爲飾). The Goguryeo murals show it too, and studies of them give it to ordinary married women.'],
	['hairSamhan', 'coil', 'woman', 'A Baekje maiden’s coil', '백제 처녀 머리', 'A braid coiled on the crown with one tail left down the back. RECORD: the Zhou Shu says an unmarried girl of Baekje wears it so, and parts it in two when she marries.'],
	['hairSamhan', 'braid', 'girl', 'A girl’s braid', '땋은머리', 'One braid down the back. Writing on the Goguryeo murals divides women’s hair into raised hair for a wife and let-down hair for girls and children. A reader can tell a girl from a wife across a courtyard.'],
	['hairSamhan', 'nape', 'woman', 'Jjok and binyeo: the knot on the nape, pinned', '쪽머리와 비녀', 'Drawn back smooth from a parting and knotted low, on the nape itself, with a binyeo (비녀) through the middle of the knot from side to side, a hand’s length of it showing either way. Studies of the Goguryeo murals name the knot among the women’s hair shown there. Rod pins are among the hair ornaments of the Three Kingdoms (a study of 2001 sorts them into combs, rod pins, two-pronged pins and dangling pins), and the queen in Muryeong’s tomb wore a gold ornament pin. The bud-headed binyeo through a jjok is the look of later centuries carried back: the form is ours.'],
	['hairSamhan', 'locks', 'woman', 'Dressed hair with side locks', '푼기명머리', 'The hair dressed up, with one lock let down before each ear. Named in the same studies of the Goguryeo murals; the form here is ours from the name and the description.'],
	['hairSamhan', 'updo', 'woman', 'Raised hair, with a binyeo', '올린머리와 비녀', 'The hair piled on the crown and behind it, a binyeo through the knot behind. A study of Three Kingdoms hair says a married woman most often wore a high knot on the crown, much as a man wore his topknot, in Goguryeo, Baekje and Silla alike (read about). This form and its pin are the hall’s.'],
	['hairTang', 'ji', 'man', 'Ji under a small crown, the Chinese man’s knot', '계와 소관 (髻, 小冠)', 'A knot on the crown like the sangtu, but fuller and rounder, and not tied with cloth: a small crown of black lacquer with a gilt fret band and a ridge is set over it, and a jade pin (簪) run through crown and knot from side to side holds both. That is how the chronicle tells a Chinese head from a Samhan one (the author’s reading, 2026-12-07). The small crown (小冠) over the knot is remembered from the dress of the Northern and Southern courts and not checked for this; its form here is ours. RECORD, read about: a Tang man tied his hair in a knot on the crown and covered it, with the black gauze futou at work; men and women both used the pin (簪), and the two-pronged pin (釵) was a woman’s. Which way the pin lay through a Tang man’s knot was searched for and not found, so the pin from side to side is ours.'],
	['hairTang', 'bare', 'man', 'A Tang emperor at ease: the knot under the futou', '당 황제의 평상 머리 (복두)', 'In daily dress the emperor’s hair does not show at all: the knot is on the crown, and the black gauze futou is wrapped over it, two tails tied behind. The hall’s Taizong is dressed after the painting of him receiving the Tibetan envoy (步輦圖), where he wears it with a plain robe; for the great rites he wore the mian crown with its strings of beads, a jade pin through crown and knot. Remembered, and not confirmed by search for this bust.', undefined, { id: 'hair-futou-man', wear: 'futou' }],
	['hairTang', 'horns', 'boy', 'Twin knots of a Tang boy', '총각 (總角)', 'A knot at either side of the crown, each tied with red silk: the hair of a Chinese child (總角, 雙髻), read about. Studies of the Goguryeo murals name a twin knot (쌍상투) there too, and the murals were not looked at for this; the chronicle keeps it for Tang children and gives a Samhan boy his braid, so the two are told apart at a glance (ours).'],
	['hairTang', 'rings', 'girl', 'Twin loops of a Tang girl', '쌍아계 (雙丫髻)', 'Two small rings of hair standing at either side of the crown, each tied with red silk: a girl’s or a maid’s hair in Tang painting and figurines. Read about, not looked at for this; the form is ours.'],
	['hairTang', 'high', 'woman', 'The high knot of Tang', '고계', 'The hair drawn up into one tall knot (高髻), filled out with false hair. Tomb murals and figurines show the court ladies in it. It is kept modest here: early Tang hair was still fairly plain and grew taller through the century (read about), and the towering shapes belong to the next one.'],
	['hairTang', 'flip', 'woman', 'The half-turned knot', '반번계', 'A knot whose top is turned over (半翻髻). Read as a fashion of the early Tang court, in the seventh century itself; the form here is ours from descriptions, and kept modest.'],
	['hairTang', 'chignon', 'woman', 'The twin-ring knot', '쌍환계', 'Two tall rings of hair standing on the crown, pinned with a comb. Tang figurines and tomb murals show it (雙環望仙髻), and the Goguryeo murals show noble and royal women with hair dressed in rings (고리 튼 머리): read about, not looked at. The chronicle keeps rings and loops for Tang and Yamato heads, so a ring says ‘not Samhan’ across a courtyard (the author’s steer, 2026-12-07).'],
	['hairTang', 'high', 'woman', 'A Tang consort: the high knot under flower pins', '당 내명부의 머리 (鈿釵)', 'The high knot, with gold flower plaques set across it and a wing-shaped plate swept back from each temple (博鬢). RECORD: the Old Book of Tang’s treatise on dress counts the plaques by rank for the dress of audience, nine for the first rank and eight for the second, and sets the empress’s crown above them with twelve flower trees; the crown of Empress Xiao of Sui, found at Yangzhou in 2013, is the one that survives. These are the hall of crowns’ own plaques, eight of them: the second rank.', undefined, { id: 'hair-consort-woman', wear: 'flowers' }],
	['hairYamato', 'mizura', 'man', 'Mizura of Yamato', '미즈라', 'Parted in the middle and tied in a loop at each ear. RECORD: the Kojiki names it (美豆良); the haniwa figures of the Kofun tombs and the two princes in the portrait of Prince Shotoku wear it. Korea did not.'],
	['hairYamato', 'topknot', 'man', 'An Asuka courtier: the knot under the lacquered cap', '아스카 관인의 머리 (칠사관)', 'The hair tied up on the crown and covered with a small cap of black lacquered gauze. RECORD, read about: the men on the walls of the Takamatsuzuka tomb (about 700) wear it, and it is tied to the cap the court ordered in Tenmu’s eleventh year (682). The mizura is the older fashion; a story of the 640s to 660s can show both.', undefined, { id: 'hair-kanmuri-man', wear: 'asuka' }],
	['hairYamato', 'sickle', 'woman', 'An Asuka lady’s hair', '아스카 여인 머리', 'Full and square over the brow, the tail turned up behind in a hook. A general account of Japanese women’s hair gives this for noblewomen of the early seventh century; the women of the Takamatsuzuka murals (about 700) are the picture to check it against, and were not looked at.'],
	['hairYamato', 'loose', 'woman', 'Hair let down the back: a Yamato lady', '드리운 머리 (垂髮)', 'The hair parted and let fall down the back. Remembered from the Nihon Shoki and not checked for this: Tenmu’s court ordered men and women alike to tie the hair up in 682, and in 686 let women wear it down the back again as before. So let-down hair is the older fashion of Yamato’s women, and the one that came back.'],
	['hairNorth', 'queue', 'man', 'A shaven crown and one braid: the Malgal', '말갈의 변발', 'The brow and the crown shaved, the hair of the back of the head gathered there and plaited into one braid that lies down the neck and the back. The hall of dress gives it to the peoples of the north-east; the Old Book of Tang is remembered as saying the Malgal plait their hair. Unchecked, and the shaven crown is ours.'],
	['hairNorth', 'kun', 'man', 'Kun, the shaven head of the Khitan', '곤발', 'The head shaved, and a tuft left at each temple, plaited and hung before the ear to the breast (髡髮). RECORD of the idea, older than the Khitan: the Tongdian says of the Wuhuan that they all shave the head (髡頭). RECORD for the Khitan of later centuries, whose tomb murals show it; carried back to the seventh century it is ours.'],
	['hairNorth', 'plaits', 'man', 'Plaits of the Turks', '돌궐의 변발', 'The head is not shaved: the hair is combed back and let down behind in five long plaits, a row of them from ear to ear, each growing from the back of the head. RECORD, read about: the Turkic envoys in the Afrasiab mural at Samarkand (about 650) are known by their three or five long plaits, often gathered at the ends, and a study of Göktürk-period finds says the men wore one braid or several. Chinese histories use the word 辮髮 of several northern peoples (remembered, not checked). The murals were not looked at: the form is ours.', 'turk']
];

const MOODS: [mood: Mood | undefined, en: string, ko: string, note: string][] = [
	[undefined, 'Calm', '평온', 'The face at rest: a man’s is stern, his brow sitting on his eye.'],
	['smile', 'Smile', '미소', 'The lower lids lifted a little and the mouth’s line turned up and widened.'],
	['laugh', 'Laugh', '웃음', 'The eyes shut into arches, the lower lid carried up to the upper, the brows lifted clear of them and the mouth open under its line.'],
	['angry', 'Anger', '분노', 'The brows driven down toward the nose and up at their outer ends, the eyes narrowed to the hawk’s cut, the mouth’s line turned down.'],
	['sad', 'Sorrow', '슬픔', 'The brows lifted at their inner ends, the upper lids heavy, the mouth’s line turned down.'],
	['surprise', 'Surprise', '놀람', 'The eyes opened round, the brows lifted high off them and the mouth a small open oval.']
];

const FACED: [face: FaceType, en: string, ko: string, note: string][] = [
	['round', 'Round face', '둥근 얼굴', 'Full and soft: a round outline, full cheeks, a short chin.'],
	['long', 'Long face', '긴 얼굴', 'Narrow, with a long jaw and chin.'],
	['square', 'Square face', '각진 얼굴', 'Broad and heavy in the jaw.'],
	['sharp', 'Sharp face', '갸름한 얼굴', 'Wide at the cheekbones and drawn to a pointed chin.']
];

const EXHIBITS: ExhibitSpec[] = [
	...KINDS.map((kind, i) =>
		entry(
			kind,
			'four',
			{ kind, drawn: true },
			{
				en: `${NAME[kind].en}, as modelled`,
				ko: `${NAME[kind].ko} 기본형`,
				size: `Figure ${cm(STATURE[kind][1])}`,
				note: AS_MADE[kind],
				look: ['13,774 points of skin and eyes', 'A skeleton of 53 bones, with three joints to every finger', 'The face is drawn: brows, lashes, lips and irises are paint laid on the head', 'Linen is painted on; the body under it is whole'],
				rank: i
			}
		)
	),
	...KINDS.flatMap((kind, k) =>
		HEIGHTS[kind].map(([id, height, en], i) =>
			entry(
				`${kind}-${id}`,
				'heights',
				{ kind, height },
				{
					en,
					ko: `${NAME[kind].ko} ${cm(height)}`,
					size: `Figure ${cm(height)}`,
					note:
						id === 'short' || id === 'tall'
							? `The ${id === 'short' ? 'shortest' : 'tallest'} body MakeHuman makes of the ${kind}: one end of its height measure. Every height between this and the middle body is a straight blend of the two, in the mesh and in the joints of the skeleton, which is how MakeHuman itself sets a height.`
							: `The ${kind} at ${cm(height)}: MakeHuman’s body for that height, not the middle body made ${height > STATURE[kind][1] ? 'larger' : 'smaller'}. Set beside the others in the row, the head stays nearly the same size while the legs take most of the difference.`,
					look: ['The taller the body, the longer the leg against the trunk', 'The head is smaller against a tall body and larger against a short one'],
					rank: k * 10 + i
				}
			)
		)
	),
	...POSED.map(([pose, kind, en, ko, note], i) =>
		entry(`pose-${pose}`, 'poses', { kind, pose }, { en: `${en} (${NAME[kind].en.toLowerCase()})`, ko: `${ko} (${NAME[kind].ko})`, size: `Figure ${cm(STATURE[kind][1])} standing`, note, look: ['Posed by turning the skeleton’s bones; the skin follows by its weights', 'Held still: nothing here moves yet'], rank: i })
	),
	...BUILT.map(([build, kind, en, ko, note], i) =>
		entry(
			`build-${kind}-${build}`,
			'builds',
			{ kind, build, height: kind === 'man' ? 1.72 : 1.6 },
			{
				en: `${en} (${NAME[kind].en.toLowerCase()})`,
				ko: `${ko} (${NAME[kind].ko})`,
				size: `Figure ${cm(kind === 'man' ? 1.72 : 1.6)}`,
				note: `${note} The builds are MakeHuman’s own: the same body made again with other measures of muscle, weight and age, and kept in the file as a shape the body moves to, or goes part of the way to. Muscle and weight run from 0 to 1 with the average at 0.5.`,
				look: ['Skin is painted flat, as a cel: muscle shows in the outline and in the one shade under it', 'Set beside the average body of the same row'],
				rank: i
			}
		)
	),
	...(['man', 'woman'] as BodyKind[]).flatMap((kind, k) =>
		TONED.map(([tone, en, ko, note], i) =>
			entry(
				`skin-${kind}-${tone}`,
				'tones',
				{ kind, skin: KOREAN_SKIN[tone], height: kind === 'man' ? 1.72 : 1.6 },
				{
					en: `${en} (${NAME[kind].en.toLowerCase()})`,
					ko: `${ko} (${NAME[kind].ko})`,
					size: `Figure ${cm(kind === 'man' ? 1.72 : 1.6)}`,
					note: `${note} No record says what colour the people of the Three Kingdoms were. These four are the range of Korean skin today, chosen to tell a life indoors from a life in the sun: an invention, like the bodies.`,
					look: ['One flat tone in the light and one in the shade', 'The same body and face in every tone: only the paint differs'],
					rank: k * 10 + i
				}
			)
		)
	),
	...PEOPLE_ORDER.map((p) => PEOPLED.find((row) => row[0] === p)!).flatMap(([people, en, ko, note], k) =>
		(['man', 'woman'] as BodyKind[]).map((kind, i) =>
			entry(
				`people-${people}-${kind}`,
				'peoples',
				{ kind, people, bust: true },
				{
					en: `${en} ${NAME[kind].en.toLowerCase()}`,
					ko: `${ko} ${NAME[kind].ko}`,
					size: BUST_SIZE,
					note: `${note} ${PEOPLE_MARKS[people]} MakeHuman has three broad measures of a people and no more, so this is an approximation to cut clothes on, not a measurement of anyone.`,
					look: ['The same mesh and skeleton as the four bodies, moved to another shape', 'The face is measured and drawn on this body, not on the Korean one', 'Shown as a bust; any build and any height can be taken with it'],
					rank: k * 10 + i
				}
			)
		)
	),
	...EYED.flatMap(([eyes, en, ko, note], k) =>
		(['man', 'woman'] as BodyKind[]).map((kind, i) =>
			entry(
				`eyes-${eyes}-${kind}`,
				'eyes',
				{ kind, eyes, bust: true },
				{
					en: `${en} (${NAME[kind].en.toLowerCase()})`,
					ko: `${ko} (${NAME[kind].ko})`,
					size: BUST_SIZE,
					note: `${note} A cut of eye is the plain eye with its lids set otherwise: each lid is turned about the eyeball’s middle, toward the eye’s level or away from it, and the whole opening is turned so its outer corner lifts or drops. The paint rides the lids. The cuts are ours: a drawing’s shorthand for a temper, and no claim about anyone’s face.`,
					look: ['The same head as the plain one: only the lids are set otherwise', 'Any figure in the hall of dress can be given it'],
					rank: k * 10 + i
				}
			)
		)
	),
	...FACED.flatMap(([face, en, ko, note], k) =>
		(['man', 'woman'] as BodyKind[]).map((kind, i) =>
			entry(
				`face-${face}-${kind}`,
				'faces',
				{ kind, face, bust: true },
				{
					en: `${en} (${NAME[kind].en.toLowerCase()})`,
					ko: `${ko} (${NAME[kind].ko})`,
					size: BUST_SIZE,
					note: `${note} A cut of face is the outline of the head seen from the front: MakeHuman’s own shapes of the head and the chin, kept in the file as a shape that moves the head alone. The cuts are ours, to tell one figure from the next at a glance.`,
					look: ['The same body: only the head’s outline differs', 'Any build, height and cut of eye can be taken with it'],
					rank: k * 10 + i
				}
			)
		)
	),
	// heads of hair, as busts in the hall of dress's own hair
	...HAIRS.map(([nation, hair, kind, en, ko, note, people, more], i) => ({
		...entry(
			more?.id ?? `hair-${hair}-${kind}`,
			nation,
			{ kind, bust: true },
			{
				en,
				ko,
				size: BUST_SIZE,
				note: `${note} The hair is a separate thing set on the head, as every figure’s is: a combed surface that shows its strands and thins out at the hairline, knots that are the hair twisted and wound, braids that grow from the scalp, and a few locks a comb never catches. It is not single hairs.`,
				look: ['The hall of dress’s own hair, on a bust', 'Hanging hair moves in the hall’s wind', HAIR_ROUND.has(hair) || kind === 'boy' || kind === 'girl' ? 'A rounded hairline' : 'A widow’s peak at the brow'],
				rank: i
			}
		),
		make: (m: RelicMats) => hairBust(m, { kind, hair, people, ribbon: hair === 'braid' ? '#b3261a' : undefined, hairline: HAIR_ROUND.has(hair) ? 'round' : undefined, wear: more ? HAIR_WEAR[more.wear] : undefined, knotTie: more?.wear === 'asuka' ? '#17161a' : undefined })
	})),
	// expressions, as busts: every one is lids and paint on the same head
	...MOODS.flatMap(([mood, en, ko, note], k) =>
		(['man', 'woman'] as BodyKind[]).map((kind, i) =>
			entry(
				`mood-${mood ?? 'calm'}-${kind}`,
				'moods',
				{ kind, mood, bust: true },
				{
					en: `${en} (${NAME[kind].en.toLowerCase()})`,
					ko: `${ko} (${NAME[kind].ko})`,
					size: BUST_SIZE,
					note: `${note} An expression here is a drawing’s: the lids are turned about the eyeball, the brows are set and the mouth is drawn. Nothing under the skin moves, so the cheeks and the jaw stay as they were. Ours, after the faces of the author’s concept art.`,
					look: ['The same head as the plain one', 'Lids turned, brows set, mouth drawn: no muscle moves'],
					rank: k * 10 + i
				}
			)
		)
	),
	// the same bodies in the other look, to be judged beside the drawn one
	...(
		[
			['man', undefined, 'Man'],
			['woman', undefined, 'Woman'],
			['boy', undefined, 'Boy'],
			['girl', undefined, 'Girl'],
			['man', 'persian', 'Persian man'],
			['woman', 'indian', 'Indian woman']
		] as [BodyKind, People | undefined, string][]
	).map(([kind, people, en], i) =>
		entry(
			`painted-${people ?? 'plain'}-${kind}`,
			'painted',
			{ kind, people, painted: true, height: kind === 'man' ? 1.72 : kind === 'woman' ? 1.6 : undefined },
			{
				en: `${en}, painted look`,
				ko: `${people ? PEOPLED.find((row) => row[0] === people)![2] + ' ' : ''}${NAME[kind].ko}, 채색풍`,
				size: kind === 'man' || kind === 'woman' ? `Figure ${cm(kind === 'man' ? 1.72 : 1.6)}` : 'Figure, as modelled',
				note: 'A trial of a second look for every figure, after the Hallakgungi made by Rodin from the story’s own stills: no ink at all, skin shaded softly from the light through a saturated warm band into terracotta, the edge of the shade wavering like a brush’s, and the features brushed on: thin brows, a brown eye under the lid’s shadow, a shadow under the nose in place of a line, a closed smile. The body, the cut profile and the rig are the same as the drawn look’s. It is ours, and it is a trial: the Rodin’s life is in its sculpted hair and face and its painted texture, and a shade laid on this head does not reach that. Open any hall with ?look=painted in its address to see every figure this way.',
				look: ['The same body and skeleton as the drawn look', 'No ink outline; the shade is soft and warm', 'Hair and clothes are not painted yet'],
				rank: i
			}
		)
	)
];

const BODY_HALL: HallSpec = {
	id: 'bodies',
	exhibits: EXHIBITS,
	categories: {
		four: { en: 'The Four Bodies', ko: '네 몸', sign: { en: 'Bodies', ko: '몸' } },
		heights: { en: 'Heights', ko: '키', sign: { en: 'Heights', ko: '키' } },
		poses: { en: 'Poses', ko: '자세', sign: { en: 'Poses', ko: '자세' } },
		builds: { en: 'Builds', ko: '체형', sign: { en: 'Builds', ko: '체형' } },
		tones: { en: 'Skin Tones', ko: '피부색', sign: { en: 'Skin', ko: '피부' } },
		peoples: { en: 'Other Peoples', ko: '다른 민족', sign: { en: 'Peoples', ko: '민족' } },
		eyes: { en: 'Cuts of Eye', ko: '눈매', sign: { en: 'Eyes', ko: '눈매' } },
		faces: { en: 'Cuts of Face', ko: '얼굴형', sign: { en: 'Faces', ko: '얼굴' } },
		hairSamhan: { en: 'Hair of the Samhan', ko: '삼한의 머리', sign: { en: 'Samhan', ko: '삼한' } },
		hairTang: { en: 'Hair of Tang', ko: '당의 머리', sign: { en: 'Tang', ko: '당' } },
		hairYamato: { en: 'Hair of Yamato', ko: '왜의 머리', sign: { en: 'Yamato', ko: '왜' } },
		hairNorth: { en: 'Hair of the North', ko: '북방의 머리', sign: { en: 'North', ko: '북방' } },
		moods: { en: 'Expressions', ko: '표정', sign: { en: 'Moods', ko: '표정' } },
		painted: { en: 'Painted Look (trial)', ko: '채색풍 (시험)', sign: { en: 'Painted', ko: '채색' } }
	},
	nationRows: [['samhan']],
	kindRows: [{ en: 'Bodies', ko: '몸', unique: false, categories: ['four', 'heights', 'poses', 'builds', 'tones', 'peoples', 'eyes', 'faces', 'hairSamhan', 'hairTang', 'hairYamato', 'hairNorth', 'moods', 'painted'] }],
	marks: { unique: { en: 'Body', ko: '몸', seal: '本' }, common: { en: 'Body', ko: '몸' } },
	sign: { en: 'Bodies', ko: '몸' },
	sorts: ['category'],
	grounds: (o) => forecourt(o),
	pitch: 2.4,
	step: 0.36,
	width: 17.6,
	board: { pos: [0, 6.4, 12.4], target: [0, 1.6, -4.2], fov: 46 }
};

export function buildBodies(opts: BuildOptions): SiteBuild {
	return buildHall(BODY_HALL, opts);
}

/** The hall's pieces by name, for the stage's search: no model is made. */
/** A piece of this hall by its id: the wiki's cards draw the busts as their pictures (`three/exhibitThumb.ts`). */
export const bodyPiece = (id: string): ExhibitSpec | undefined => EXHIBITS.find((ex) => ex.id === id);

export const exhibitNames = (): { id: string; en: string; ko: string }[] => EXHIBITS.map(({ id, en, ko }) => ({ id, en, ko }));
