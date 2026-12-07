import * as THREE from 'three';
import type { BuildOptions, SiteBuild } from './types';
import type { RelicMats } from './relicModels';
import { cached } from './attireCloth';
import { bodyPosed, bodyShapeOf, restAim, skinTexture, type BodyKind, type BodyPose, type BuildName } from './attireBody';
import { paintEye, paintFace, IRIS } from './bodyFace';
import { forecourt } from './hallGrounds';
import { buildHall, type ExhibitSpec, type HallSpec } from './hall';

/**
 * The hall of bodies: the four figures every dressed figure in the stage stands on (a man, a woman, a
 * boy and a girl from MakeHuman, CC0), shown bare in their linen. Each stands as it was modelled, at
 * MakeHuman's own heights from its shortest to its tallest, in poses of the whole skeleton, and in the
 * builds the hall of dress gives it.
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

// warmer than the dressed mannequins' plaster: these are shown as people
const TONE: Record<BodyKind, string> = { man: '#c58b64', woman: '#d39c7c', boy: '#cb926c', girl: '#d59f81' };

export type Bare = { kind: BodyKind; height?: number; build?: BuildName; pose?: keyof typeof POSES; drawn?: boolean };

/** One of the bodies, bare, at its own height. `drawn` leaves the arms as the model was drawn, held out from the sides. */
export function bare(m: RelicMats, o: Bare): THREE.Group {
	const g = new THREE.Group();
	const shape = bodyShapeOf(o.kind, o.build, o.height);
	if (!shape) return g;
	const body = bodyPosed(shape, o.drawn ? null : [1, -1].map(restAim), { face: true, turns: o.pose ? POSES[o.pose] : undefined });
	const tone = TONE[o.kind];
	const skin = cached(m, `bare:${o.kind}`, () => {
		const mat = new THREE.MeshStandardMaterial({ map: skinTexture(shape.woman, tone, o.kind), roughness: 0.62, metalness: 0 });
		mat.userData.owned = true;
		return mat;
	});
	const eye = cached(m, 'bare:eye', () => {
		const mat = new THREE.MeshStandardMaterial({ map: paintEye(IRIS), roughness: 0.2, metalness: 0 });
		mat.userData.owned = true;
		return mat;
	});
	// the lashes are left off: MakeHuman draws them as cards for a painted picture the file does not bring
	for (const [geo, mat] of [
		[body.skin, skin],
		[body.eyes, eye]
	] as [THREE.BufferGeometry, THREE.Material][]) {
		const mesh = new THREE.Mesh(geo, mat);
		mesh.userData.body = true;
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		g.add(mesh);
	}
	// the drawn face: brows, lashes, lips and the warmth of the cheeks, laid on the front of the head as a second skin
	if (body.face && body.marks) {
		const marks = body.marks;
		const paint = cached(m, `bare:face:${o.kind}`, () => {
			const mat = new THREE.MeshStandardMaterial({
				map: paintFace(marks, { woman: shape.woman, child: o.kind === 'boy' || o.kind === 'girl' }),
				transparent: true,
				depthWrite: false,
				roughness: 0.62,
				metalness: 0,
				polygonOffset: true,
				polygonOffsetFactor: -2,
				polygonOffsetUnits: -2
			});
			mat.userData.owned = true;
			return mat;
		});
		const mesh = new THREE.Mesh(body.face, paint);
		mesh.userData.body = true;
		mesh.renderOrder = 1;
		g.add(mesh);
	}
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
	man: [1.277, 1.633, 2.335],
	woman: [1.148, 1.504, 2.205],
	boy: [0.968, 1.324, 1.885],
	girl: [0.872, 1.228, 1.789]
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
		height: { true: o.height ?? STATURE[o.kind][1], even: o.height ?? STATURE[o.kind][1] },
		make: (m) => bare(m, o)
	};
}

const KINDS: BodyKind[] = ['man', 'woman', 'boy', 'girl'];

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

/** What MakeHuman is asked for to make each build: its own measures, as scripts/blender/make-hall-human.py sets them. */
const BUILT: [build: BuildName, kind: BodyKind, en: string, ko: string, note: string][] = [
	['heroic', 'man', 'Heroic build', '장수 체형', 'A fighting man or a god in his strength: MakeHuman’s muscle near its most (0.92), its weight at the middle.'],
	['large', 'man', 'Large build', '큰 체형', 'Big and heavy, for a river god or a dragon king: muscle 0.8 and weight 0.85, and MakeHuman’s change carried on by a third.'],
	['stout', 'man', 'Stout build', '뚱뚱한 체형', 'Round: MakeHuman’s heaviest man with little muscle. Its heaviest is solid, not round, so its change is carried on by seven tenths.'],
	['slight', 'man', 'Slight build', '마른 체형', 'A thin man: weight 0.22, muscle 0.38.'],
	['elder', 'man', 'Elder build', '노인 체형', 'About seventy: MakeHuman’s age 0.83, with less muscle. The trunk settles, the limbs thin, and the face ages with the body.'],
	['youth', 'man', 'Youth build', '소년 체형', 'About sixteen: MakeHuman’s age 0.32. Not yet filled out, the head a little larger against the body. He stands here at a grown man’s height, so he is a tall youth.'],
	['heroic', 'woman', 'Heroic build', '장수 체형', 'A woman who fights: muscle 0.74, weight just under the middle.'],
	['large', 'woman', 'Large build', '큰 체형', 'Big and heavy, for a giantess or a mountain grandmother: muscle 0.62, weight 0.8, carried on by a third.'],
	['stout', 'woman', 'Stout build', '뚱뚱한 체형', 'Round: MakeHuman’s heaviest woman, carried on by seven tenths.'],
	['slight', 'woman', 'Slight build', '마른 체형', 'A slight woman: weight 0.18, muscle 0.3.'],
	['elder', 'woman', 'Elder build', '노인 체형', 'About seventy: MakeHuman’s age 0.83, with less muscle.'],
	['youth', 'woman', 'Youth build', '소녀 체형', 'About sixteen: MakeHuman’s age 0.32.'],
	['curvy', 'woman', 'Full build', '풍만한 체형', 'A full figure: MakeHuman’s breast measure at 0.85, a little more weight, and its proportions set to the ideal.']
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
				note: `${note} The builds are MakeHuman’s own: the same body made again with other measures of muscle, weight and age, and kept in the file as a shape the body moves to. Muscle and weight run from 0 to 1 with the average at 0.5.`,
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
		builds: { en: 'Builds', ko: '체형', sign: { en: 'Builds', ko: '체형' } }
	},
	nationRows: [['samhan']],
	kindRows: [{ en: 'Bodies', ko: '몸', unique: false, categories: ['four', 'heights', 'poses', 'builds'] }],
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
export const exhibitNames = (): { id: string; en: string; ko: string }[] => EXHIBITS.map(({ id, en, ko }) => ({ id, en, ko }));
