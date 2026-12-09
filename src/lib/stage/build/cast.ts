import * as THREE from 'three';
import { startSite, assemble } from './common';
import type { BuildOptions, SiteBuild, View } from './types';
import { hallakgungi } from '../character/hallakgungi';
import { DRESS_LIST, loadSculpt, type DressLevel, type Sculpt, type SculptKind } from '../character/sculpt';
import { FACE_LIST, type FaceId } from '../character/sculptFace';
import { MOVE_LIST, type MoveId } from '../character/sculptMotion';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Free a loaded model's geometry, materials and textures. */
function disposeTree(root: THREE.Object3D) {
	root.removeFromParent();
	root.traverse((o) => {
		const m = o as THREE.Mesh;
		if (!m.isMesh) return;
		m.geometry.dispose();
		for (const mat of ([] as THREE.Material[]).concat(m.material)) {
			for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
			mat.dispose();
		}
	});
}

/**
 * A studio for one figure: a low round plinth under an even paper-coloured sky, and the character
 * standing on it at true size. The cameras are the ones a character sheet needs: the whole figure,
 * the face, the sheet's own low angle, the side, the back, the basket. The page offers his moves
 * and his faces (`site.figure`).
 */
export function buildHallakgungi(_opts: BuildOptions): SiteBuild {
	const g = {
		height: () => 0,
		color: () => '#d8d2c4',
		cover: () => 0
	};
	const s = startSite('hallakgungi', g, {
		near: { minX: -14, maxX: 14, minZ: -14, maxZ: 14 },
		cell: 2,
		far: 48,
		farCell: 8,
		center: [0, 0],
		seed: 11
	});

	const group = new THREE.Group();
	group.name = 'studio';

	// the plinth: pale stone, a step and a top
	const stone = new THREE.MeshStandardMaterial({ color: '#ece6da', roughness: 0.62, metalness: 0 });
	stone.userData.owned = true;
	const PLINTH = 0.09;
	const base = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.06, 0.045, 96), stone);
	base.position.y = 0.0225;
	const top = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.93, PLINTH - 0.045, 96), stone);
	top.position.y = 0.045 + (PLINTH - 0.045) / 2;
	for (const m of [base, top]) {
		m.receiveShadow = true;
		m.castShadow = true;
		group.add(m);
	}

	// He is the sculpt (Heewon's, made from the sheet with the image-to-3D tool Rodin), rigged by
	// scripts/blender/rig-sculpt.py and dressed in layers over a body in white underwear
	// (dress-sculpt.py), with a painted face, the basket's flowers and his moves: see
	// character/sculpt.ts. It loads after the studio stands.
	//
	// At the two ends of the row stand the tailored builds (tailor-human.py): the MakeHuman body in
	// garments cut for it as clean sheets, one under the sculpt's head and one under a MakeHuman head.
	// Beyond them, the same garments cut for other bodies moved onto his skeleton (transfer-body.py):
	// Quaternius's base body (CC0) at the left, the young man of the hall of bodies at the right. The five
	// share his skeleton, so the page's moves, faces and dress work them together.
	let gone = false;
	const ask: { move: MoveId; face: FaceId; holding: boolean; dress: DressLevel } = { move: 'idle', face: 'calm', holding: true, dress: 'full' };
	type Stand = { kind: SculptKind; x: number; holder: THREE.Group; sculpt: Sculpt | null };
	const stands: Stand[] = (
		[
			['layered', 0],
			['tailored', -4.6],
			['tailored-human', 4.6],
			['tailored-quaternius', -6.9],
			['tailored-hall', 6.9]
		] as [SculptKind, number][]
	).map(([kind, x]) => {
		const holder = x === 0 ? group : new THREE.Group();
		if (holder !== group) {
			holder.name = kind;
			holder.position.set(x, 0, 0);
			for (const m of [base, top]) holder.add(m.clone());
			group.add(holder);
		}
		return { kind, x, holder, sculpt: null };
	});
	for (const stand of stands) {
		loadSculpt(stand.kind)
			.then((s2) => {
				if (gone) {
					s2.dispose();
					return;
				}
				stand.sculpt = s2;
				s2.group.position.y = PLINTH;
				s2.play(ask.move);
				s2.feel(ask.face);
				s2.carry(ask.holding);
				s2.wear(ask.dress);
				stand.holder.add(s2.group);
				if (import.meta.env.DEV) {
					const dev = globalThis as { __sculpt?: unknown; __sculpts?: Record<string, unknown> };
					if (stand.kind === 'layered') dev.__sculpt = s2;
					(dev.__sculpts ??= {})[stand.kind] = s2;
				}
			})
			.catch((e) => console.warn(`stage: the ${stand.kind} figure did not load`, e));
	}
	const each = (f: (s2: Sculpt) => void) => {
		for (const stand of stands) if (stand.sculpt) f(stand.sculpt);
	};

	// Beside him, on a plinth of its own: the figure built for the stage before the sculpt (a
	// MakeHuman body fitted to the sheet, with hair, cloth and basket of its own), kept to compare.
	const BUILT_X = 2.3;
	const built = new THREE.Group();
	built.name = 'built';
	built.position.set(BUILT_X, 0, 0);
	for (const m of [base, top]) built.add(m.clone());
	const figure = hallakgungi();
	// for trying poses from the console: `__figure.alive = false; __figure.rig.turn('upperarm_l', 0, 0, -1)`
	if (import.meta.env.DEV) (globalThis as { __figure?: unknown }).__figure = figure;
	figure.group.position.y = PLINTH;
	built.add(figure.group);
	group.add(built);

	// On his other side: the sculpt as the image-to-3D tool made it (Rodin), uncut, unrigged, in its
	// own painted colours (scripts/blender/rodin-original.py): the measure the figures are made to.
	const RODIN_X = -2.3;
	const rodin = new THREE.Group();
	rodin.name = 'rodin';
	rodin.position.set(RODIN_X, 0, 0);
	for (const m of [base, top]) rodin.add(m.clone());
	group.add(rodin);
	let rodinScene: THREE.Object3D | null = null;
	new GLTFLoader()
		.loadAsync('/models/cast/hallakgungi-rodin.glb')
		.then((gl) => {
			if (gone) return disposeTree(gl.scene);
			rodinScene = gl.scene;
			gl.scene.position.y = PLINTH;
			gl.scene.traverse((o) => {
				if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
			});
			rodin.add(gl.scene);
		})
		.catch((e) => console.warn('stage: the Rodin original did not load', e));
	s.root.add(group);

	const seen = new THREE.Vector3();
	// the sculpt's own marks, in figure space at the stage's size
	const eyeY = PLINTH + 1.5;
	const midY = PLINTH + 0.85;
	const views: View[] = [
		{ id: 'board', en: 'Figure', ko: '전신', pos: [0.75, midY + 0.28, 4.3], target: [0, midY, 0], fov: 28 },
		{ id: 'face', en: 'Face', ko: '얼굴', pos: [0.22, eyeY + 0.02, 1.05], target: [0.03, eyeY - 0.03, 0.05], fov: 24 },
		{ id: 'sheet', en: 'Sheet', ko: '설정화', pos: [0.62, 0.62, 2.4], target: [-0.02, PLINTH + 1.1, 0], fov: 30 },
		{ id: 'profile', en: 'Side', ko: '옆', pos: [3.9, midY + 0.22, 0.4], target: [0, midY, 0], fov: 28 },
		{ id: 'back', en: 'Back', ko: '뒤', pos: [-0.9, midY + 0.3, -4.2], target: [0, midY, 0], fov: 28 },
		{ id: 'flowers', en: 'Basket', ko: '꽃바구니', pos: [-1.05, PLINTH + 1.75, -0.75], target: [-0.23, PLINTH + 1.22, -0.14], fov: 30 },
		{ id: 'compare', en: 'Compare', ko: '비교', pos: [0, midY + 0.5, 15.5], target: [0, midY, 0], fov: 38 }
	];

	const site = assemble({
		...s,
		views,
		center: [0, 0],
		radius: 10,
		haze: '#e6e0d4',
		weather: { petals: true },
		realm: {
			top: '#efe9dc',
			bottom: '#cfc7b6',
			fog: '#e4ded1',
			fogNear: 30,
			fogFar: 90,
			sun: '#fff4e2',
			sunI: 1.9,
			hemi: '#f6f2ea',
			ground: '#a39a8b',
			hemiI: 0.34,
			env: 0.6,
			exposure: 0.86,
			bloom: 0.06,
			light: 'day',
			studio: true
		}
	});

	let wind = 1;
	const baseTick = site.tick;
	const baseLayers = site.setLayers;
	const baseDispose = site.dispose;
	const baseView = site.view;
	const local = new THREE.Vector3();

	site.setLayers = (on) => {
		baseLayers(on);
		wind = on.wind ? 1 : 0;
	};
	site.view = (camera, detail) => {
		baseView?.(camera, detail);
		figure.watch(local.copy(camera).sub(built.position));
		seen.copy(camera);
	};
	site.tick = (t, dt) => {
		baseTick(t, dt);
		const step = Math.max(0, Math.min(0.1, dt));
		figure.tick(t, step, wind);
		for (const stand of stands) stand.sculpt?.tick(t, step, local.set(seen.x - stand.x, seen.y, seen.z));
	};
	// he never stands quite still, so his shadow is redrawn every frame
	Object.defineProperty(site, 'live', { get: () => true });
	site.figure = {
		moves: MOVE_LIST,
		faces: FACE_LIST,
		play(id) {
			ask.move = id as MoveId;
			each((s2) => s2.play(ask.move));
		},
		feel(id) {
			ask.face = id as FaceId;
			each((s2) => s2.feel(ask.face));
		},
		carry: {
			get holding() {
				return ask.holding;
			},
			set(on) {
				ask.holding = on;
				each((s2) => s2.carry(on));
			}
		},
		dress: {
			levels: DRESS_LIST,
			get level() {
				return ask.dress;
			},
			set(id) {
				ask.dress = id as DressLevel;
				each((s2) => s2.wear(ask.dress));
			}
		}
	};
	site.dispose = () => {
		gone = true;
		if (rodinScene) disposeTree(rodinScene);
		each((s2) => s2.dispose());
		figure.dispose();
		baseDispose();
	};
	return site;
}
