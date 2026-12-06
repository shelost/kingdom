import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { disposeFlowers, flowerBasket, GUDEOK } from '../build/flowerModels';
import { humanFace } from './humanFace';
import type { FaceId } from './sculptFace';
import { mover, type MoveId, type Mover } from './sculptMotion';

/**
 * Hallakgungi as the stage shows him: a real figure, the MakeHuman boy (CC0; a Korean boy of fifteen
 * with the sculpt's almond eyes), with his own skeleton, five-fingered hands and face, dressed to look
 * like Heewon's Rodin sculpt of him (scripts/blender/dress-human.py): white underwear (속바지), a white
 * inner robe (속포), the trousers (baji), the green po and the boots in the sculpt's own cut and
 * colours, the sculpt's hair and a cloth headband, each a mesh of its own on the one skeleton; with
 *
 * - a face that moves: MakeHuman's expression units set for each face, a blink, and eyes on bones of
 *   their own that look toward the camera (humanFace.ts);
 * - hands that close: the fingers curl a little at rest and grip the flower he carries;
 * - poses and loops made by hand on its skeleton, and clips from Quaternius's Universal Animation
 *   Library (CC0) fitted to it (sculptMotion.ts, sculptClips.ts);
 * - the gardener's basket: the relic hall's own, a Jeju 구덕 full of the flowers of the Western
 *   Flower Field (the same flowers the hall of flowers stands), in place of the sculpt's basket;
 * - the basket and the flower in his hand as things of their own (the rig script cuts them out of
 *   the sculpt): he carries them, hung on the bones they ride, or sets them down on the ground beside
 *   him, the flower in the basket, and has both hands free.
 *
 * Figure space throughout: x his left, y up, z forward, metres, the soles at 0.
 */

const URL = '/models/cast/hallakgungi-boy.glb';

/** The 구덕 on his back, in figure space: where its foot sits and how it is turned. */
const BASKET_ON_BACK = { at: new THREE.Vector3(-0.05, 0.86, -0.27), turn: new THREE.Euler(-0.32, 0, 0) };

/** Where the head sits, for the glance toward the camera. */
const EYES_Y = 1.5;

/** Where the basket stands when he sets it down: beside his right foot and a little forward. */
const SET_DOWN = new THREE.Vector3(-0.46, 0, 0.16);
/** How long carrying or setting down takes, in seconds. */
const HANDLING = 0.9;

/**
 * With the flower set down his right forearm, which the sculpt holds across his chest, hangs at his
 * side: the turn, in figure space, from the way it points at rest to a little forward of straight down.
 */
const ARM_DOWN = new THREE.Euler().setFromQuaternion(
	new THREE.Quaternion().setFromUnitVectors(
		new THREE.Vector3(0.15, 0.08, 0.2).normalize(),
		new THREE.Vector3(0.06, -1, 0.22).normalize()
	),
	'YXZ'
);

/** How much he wears: everything; the white inner robe and trousers without the po; or his underwear. */
export type DressLevel = 'full' | 'inner' | 'under';

export const DRESS_LIST: { id: DressLevel; en: string; ko: string }[] = [
	{ id: 'full', en: 'Dressed', ko: '차림' },
	{ id: 'inner', en: 'Inner robe', ko: '속포' },
	{ id: 'under', en: 'Underwear', ko: '속옷' }
];

/**
 * The layers each level hides (mesh names written by dress-human.py). The skin that always shows
 * (head, neck and hands: `skin`) is a mesh apart from the rest of the body (`body`), which is hidden
 * while the clothes cover it, so no bare skin pokes through a robe as he moves.
 */
const OFF: Record<DressLevel, string[]> = { full: ['body'], inner: ['po', 'body'], under: ['po', 'inner', 'baji'] };
const LAYERS = ['body', 'po', 'inner', 'baji'];

/** How far each finger joint curls (radians, about the joint's own hinge): relaxed, and gripping. */
const CURL_REST = [0.25, 0.3, 0.2];
const CURL_GRIP = [0.95, 1.15, 0.7];
const FINGERS = ['index', 'middle', 'ring', 'pinky'];

export type Sculpt = {
	group: THREE.Group;
	readonly move: MoveId;
	readonly face: FaceId;
	/** Whether he has the basket on his back and the flower in his hand (or has set them down). */
	readonly carrying: boolean;
	readonly dress: DressLevel;
	/** Take layers off, or put them back on. */
	wear(level: DressLevel): void;
	play(id: MoveId): void;
	feel(id: FaceId): void;
	carry(on: boolean): void;
	/** `camera` in the same space as the group's parent. */
	tick(t: number, dt: number, camera: THREE.Vector3): void;
	dispose(): void;
};

/**
 * A soft painted look: the texture carries its own light and shade, so the stage's light only adds to
 * it. A layer with no texture (the body, the underwear, the inner robe, the trousers under the po, the
 * headband) is one flat colour, lit a little from within the same way.
 */
function skinMaterial(old: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
	const eye = old.name.startsWith('eye');
	const mat = new THREE.MeshStandardMaterial({
		map: old.map,
		color: old.map ? '#ffffff' : old.color,
		roughness: eye ? 0.18 : 0.88,
		metalness: 0,
		emissive: old.map ? '#ffffff' : old.color,
		emissiveMap: old.map,
		emissiveIntensity: eye ? 0.1 : old.map ? 0.2 : 0.14,
		side: eye ? THREE.FrontSide : THREE.DoubleSide
	});
	mat.userData.owned = true;
	if (mat.map) mat.map.userData.owned = true;
	return mat;
}

/** The flower in his hand, lit from inside: pale yellow-green, as in the worm's-eye stills. */
function bloomMaterial(old: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
	const mat = new THREE.MeshStandardMaterial({
		map: old.map,
		roughness: 0.6,
		metalness: 0,
		emissive: '#eaffc4',
		emissiveMap: old.map,
		emissiveIntensity: 0.95
	});
	mat.userData.owned = true;
	return mat;
}

// --- the figure ---------------------------------------------------------------------------------

export async function loadSculpt(): Promise<Sculpt> {
	const gltf = await new GLTFLoader().loadAsync(URL);
	const group = new THREE.Group();
	group.name = 'hallakgungi-sculpt';
	const body = gltf.scene;
	group.add(body);
	let skeleton: THREE.Skeleton | null = null;
	const olds: THREE.Material[] = [];
	body.traverse((o) => {
		const mesh = o as THREE.SkinnedMesh;
		if (!mesh.isMesh) return;
		const old = mesh.material as THREE.MeshStandardMaterial;
		olds.push(old);
		mesh.material = old.name === 'bloom' ? bloomMaterial(old) : skinMaterial(old);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		mesh.frustumCulled = false;
		if (mesh.isSkinnedMesh) skeleton = mesh.skeleton;
	});
	for (const m of olds) m.dispose();
	const sk = skeleton as THREE.Skeleton | null;
	if (!sk) throw new Error('the sculpt has no skeleton');

	// The basket and the flower in his hand. The basket is the relic hall's own, a Jeju 구덕 full of
	// the flowers of the field (`flowerBasket`), slung on his back where the sculpt's basket hung; the
	// sculpt's basket is set aside. Each is held relative to the bone it rides (fixed now, while the
	// skeleton stands at rest) and has a place of its own on the ground; between the two it is eased
	// along a small arc.
	body.updateWorldMatrix(true, true);
	const cut = (name: string) => {
		const o = body.getObjectByName(name);
		if (o) group.attach(o);
		return o ?? null;
	};
	const sculpted = cut('basket');
	if (sculpted) {
		sculpted.removeFromParent();
		sculpted.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
	}
	const flowerMesh = cut('flower');
	const basket = flowerBasket();
	basket.name = 'gardener-basket';
	group.add(basket);
	group.updateMatrixWorld(true);
	type Prop = { obj: THREE.Object3D; bone: THREE.Bone | undefined; held: THREE.Matrix4; down: THREE.Matrix4 };
	const props: Prop[] = [];
	/** `rest`: where it stands in the group's own space while the skeleton stands at rest. */
	const hold = (obj: THREE.Object3D, bone: string, rest: THREE.Matrix4, down: THREE.Matrix4) => {
		const b = sk.getBoneByName(bone);
		// held = (bone at rest)⁻¹ · group · rest, so bone · held is where it was put
		const held = b ? b.matrixWorld.clone().invert().multiply(group.matrixWorld).multiply(rest) : rest.clone();
		props.push({ obj, bone: b, held, down });
		obj.matrixAutoUpdate = false;
	};
	// on his back: long side across, the foot below the small of his back, the mouth tipped out a little
	const basketRest = new THREE.Matrix4().compose(BASKET_ON_BACK.at, new THREE.Quaternion().setFromEuler(BASKET_ON_BACK.turn), new THREE.Vector3(1, 1, 1));
	const basketDown = new THREE.Matrix4().compose(SET_DOWN, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.5), new THREE.Vector3(1, 1, 1));
	hold(basket, 'spine_03', basketRest, basketDown);
	if (flowerMesh) {
		// the flower laid in the basket, its stem in among the others
		const fb = new THREE.Box3().setFromObject(flowerMesh);
		const fc = fb.getCenter(new THREE.Vector3());
		const inBasket = new THREE.Matrix4().makeTranslation(0.07 - fc.x, GUDEOK.H + 0.02 - fb.min.y, -0.02 - fc.z);
		hold(flowerMesh, 'hand_r', new THREE.Matrix4(), basketDown.clone().multiply(inBasket));
	}

	let dress: DressLevel = 'full';
	const layer = (name: string) => body.getObjectByName(name) ?? group.getObjectByName(name);

	let carrying = true;
	/** 1 carried, 0 set down, and every step between. */
	let held = 1;
	const groupInv = new THREE.Matrix4();
	const m4 = new THREE.Matrix4();
	const pa = new THREE.Vector3();
	const pb = new THREE.Vector3();
	const qa = new THREE.Quaternion();
	const qb = new THREE.Quaternion();
	const one3 = new THREE.Vector3(1, 1, 1);
	const scl = new THREE.Vector3();
	const place = () => {
		const k = held * held * (3 - 2 * held);
		body.updateMatrixWorld(true);
		groupInv.copy(group.matrixWorld).invert();
		for (const p of props) {
			// carried: on the bone, wherever the move has put it, in the group's space
			if (p.bone) m4.copy(groupInv).multiply(p.bone.matrixWorld).multiply(p.held);
			else m4.identity();
			m4.decompose(pa, qa, scl);
			p.down.decompose(pb, qb, scl);
			pb.lerp(pa, k);
			pb.y += Math.sin(Math.PI * k) * 0.12;
			qb.slerp(qa, k);
			p.obj.matrix.compose(pb, qb, one3);
			p.obj.matrixWorldNeedsUpdate = true;
		}
	};

	const move: Mover = mover(sk, body);
	const face = humanFace(body);
	// the finger joints, each with its rest turn and the hinge it bends on (its own x axis)
	const hinge = new THREE.Vector3(1, 0, 0);
	const fingers = (side: 'l' | 'r') =>
		FINGERS.flatMap((f) =>
			[1, 2, 3].map((j) => {
				const b = sk.getBoneByName(`${f}_0${j}_${side}`);
				return b ? { bone: b, joint: j - 1 } : null;
			})
		).filter((x): x is { bone: THREE.Bone; joint: number } => !!x);
	const thumbs = (side: 'l' | 'r') => [2, 3].map((j) => sk.getBoneByName(`thumb_0${j}_${side}`)).filter((b): b is THREE.Bone => !!b);
	const hands = { l: { f: fingers('l'), t: thumbs('l') }, r: { f: fingers('r'), t: thumbs('r') } };
	const qc = new THREE.Quaternion();
	/** Curl a hand: 0 relaxed, 1 a closed grip. Runs after the move has posed the bones. */
	const curl = (side: 'l' | 'r', grip: number) => {
		for (const { bone, joint } of hands[side].f) {
			const a = CURL_REST[joint] + (CURL_GRIP[joint] - CURL_REST[joint]) * grip;
			bone.quaternion.multiply(qc.setFromAxisAngle(hinge, a));
		}
		for (const b of hands[side].t) b.quaternion.multiply(qc.setFromAxisAngle(hinge, 0.2 + 0.5 * grip));
	};
	let yaw = 0;
	let nod = 0;
	let lookW = 1;
	const local = new THREE.Vector3();

	return {
		group,
		get move() {
			return move.id;
		},
		get face() {
			return face.id;
		},
		get carrying() {
			return carrying;
		},
		get dress() {
			return dress;
		},
		wear(level) {
			dress = level;
			for (const name of LAYERS) {
				const o = layer(name);
				if (o) o.visible = !OFF[level].includes(name);
			}
		},
		play: (id) => move.play(id),
		feel: (id) => face.set(id),
		carry(on) {
			carrying = on;
		},
		tick(t, dt, camera) {
			// where the camera is, as the figure sees it (its own space)
			group.updateWorldMatrix(true, false);
			local.copy(camera);
			group.worldToLocal(local);
			const dx = local.x;
			const dz = local.z;
			const want = Math.max(-0.75, Math.min(0.75, Math.atan2(dx, Math.max(0.2, dz)) * 0.75));
			const wantNod = Math.max(-0.25, Math.min(0.2, -Math.atan2(local.y - EYES_Y, Math.hypot(dx, dz)) * 0.5));
			const k = 1 - Math.exp(-dt * 2.5);
			// the glance goes on top of the clip, as far as the clip lets the head wander (last frame's say)
			yaw += (want * lookW - yaw) * k;
			nod += (wantNod * lookW - nod) * k;
			move.add('neck_01', nod * 0.4, yaw * 0.4, 0);
			move.add('Head', nod * 0.6, yaw * 0.6, 0);
			// with the flower set down, the right forearm hangs instead of holding it across the chest
			held = carrying ? Math.min(1, held + dt / HANDLING) : Math.max(0, held - dt / HANDLING);
			const free = 1 - held * held * (3 - 2 * held);
			if (free > 0 && move.byHand) move.add('lowerarm_r', ARM_DOWN.x * free, ARM_DOWN.y * free, ARM_DOWN.z * free);
			// the eyes take what the head could not, and the face's own glance (shy looks down and away)
			const own = face.tick(t, dt);
			const eyeYaw = Math.max(-0.45, Math.min(0.45, (want - yaw) * lookW)) + own[1];
			const eyeNod = Math.max(-0.25, Math.min(0.3, (wantNod - nod) * lookW)) + own[0];
			move.add('eye_l', eyeNod, eyeYaw, 0);
			move.add('eye_r', eyeNod, eyeYaw, 0);
			const root = move.tick(t, dt);
			lookW = root.look;
			// the right hand grips the flower while he carries it; both rest a little curled
			curl('r', held * 0.85);
			curl('l', 0);
			body.position.set(0, root.y, root.z);
			body.rotation.y = root.yaw;
			place();
		},
		dispose() {
			// the basket's flowers share the flower kit's textures: they go the flower kit's way
			basket.removeFromParent();
			disposeFlowers(basket);
			group.traverse((o) => {
				const mesh = o as THREE.Mesh;
				if (!mesh.isMesh) return;
				mesh.geometry.dispose();
				const m = mesh.material as THREE.MeshStandardMaterial;
				m.map?.dispose();
				m.dispose();
			});
		}
	};
}
