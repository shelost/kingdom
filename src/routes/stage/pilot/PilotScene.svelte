<script module lang="ts">
	export type PilotItem = 'hall' | 'gate' | 'ship' | 'sword' | 'people' | 'hero';
	export type PilotView = 'both' | 'code' | 'blender' | 'close';
	export type PilotStats = { codeTris: number; blenderTris: number; ready: boolean };
</script>

<script lang="ts">
	/**
	 * One piece twice, side by side under one sun: on the left as the stage builds it in code, on the
	 * right modelled and baked in Blender (scripts/blender/*.py, see docs/brain/art/blender-pipeline.md).
	 */
	import { T, useThrelte, useTask } from '@threlte/core';
	import { makeActor } from '$lib/games/cast/actor';
	import { OrbitControls } from '@threlte/extras';
	import * as THREE from 'three';
	import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
	import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
	import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
	import type { OrbitControls as Orbit } from 'three/examples/jsm/controls/OrbitControls.js';
	import { Builder, hall, at, palette } from '$lib/stage/build/kit';
	import { munru } from '$lib/stage/build/fortress';
	import { modelUrl } from '$lib/stage/modelUrl';
	import { toonify, Face } from '$lib/stage/toon';
	import { boatModel } from '$lib/stage/build/boats';
	import { muryeongSword } from '$lib/stage/build/relicSwords';
	import { relicMaterials } from '$lib/stage/build/relicModels';
	import { crownMaterials } from '$lib/stage/build/crownModels';
	import { surfaceKit } from '$lib/stage/build/relicSurface';
	import { disposeTree } from '$lib/stage/build/common';

	let { item, view, onstats }: { item: PilotItem; view: PilotView; onstats: (s: PilotStats) => void } = $props();

	type Cam = { pos: [number, number, number]; target: [number, number, number] };
	type Spec = {
		/** One model, or several set side by side `spread` metres apart. */
		glb: string | string[];
		spread?: number;
		gap: number;
		/** Height the piece stands at (the swords hang in the air at hand height). */
		lift: number;
		water?: boolean;
		code: () => { obj: THREE.Object3D; dispose: () => void };
		views: (g: number) => Record<PilotView, Cam>;
		shadow: number;
		/** Centre each piece on its bounding box (the code and Blender swords have different origins). */
		centre?: boolean;
		/** Draw the Blender model in the house's manhwa look (toon bands, ink line) and drive its face. */
		toon?: boolean;
	};

	const SPECS: Record<PilotItem, Spec> = {
		hall: {
			glb: '/models/buildings/goguryeo-hall.glb',
			gap: 27,
			lift: 0,
			shadow: 75,
			code: () => {
				const pal = palette({ redTiles: true });
				const b = new Builder();
				hall(b, at(0, 0, 0), {
					bays: [4.4, 4.8, 5.2, 5.6, 5.2, 4.8, 4.4],
					depth: [4.4, 5, 5, 4.4],
					colH: 6,
					base: 2.2,
					tiers: 2,
					steps: ['s'],
					roof: { chimi: true, tile: 'tileRed' }
				});
				return { obj: b.build(pal), dispose: () => pal.dispose() };
			},
			views: (g) => ({
				both: { pos: [0, 30, 95], target: [0, 8, 0] },
				code: { pos: [-g - 30, 14, 44], target: [-g, 8, 0] },
				blender: { pos: [g - 30, 14, 44], target: [g, 8, 0] },
				close: { pos: [g - 8, 3.5, 24], target: [g - 5, 9.5, 9] }
			})
		},
		gate: {
			glb: '/models/stages/ansi-gate.glb',
			gap: 14,
			lift: 0,
			shadow: 40,
			code: () => {
				const pal = palette();
				const b = new Builder();
				munru(b, at(0, 0, 0), { block: { w: 16, d: 8, h: 6.5, arch: 4 }, storeys: 1, red: true, bays: [3.2, 4, 3.2], depth: [3, 3], colH: 3.4 });
				return { obj: b.build(pal), dispose: () => pal.dispose() };
			},
			views: (g) => ({
				both: { pos: [0, 16, 52], target: [0, 6, 0] },
				code: { pos: [-g - 16, 8, 22], target: [-g, 6, 0] },
				blender: { pos: [g - 16, 8, 22], target: [g, 6, 0] },
				close: { pos: [g - 3, 1.7, 12], target: [g, 4, 3] }
			})
		},
		ship: {
			glb: '/models/vehicles/goguryeo-ship.glb',
			gap: 10,
			lift: 0,
			water: true,
			shadow: 40,
			code: () => {
				const obj = boatModel('goguryeo', 'goguryeo', { time: { value: 0 }, show: { value: 1 } }, { row: true, afloat: true, state: { furl: { value: 0 } } });
				return { obj, dispose: () => {} };
			},
			views: (g) => ({
				both: { pos: [-42, 16, 30], target: [0, 4, 0] },
				code: { pos: [-g - 24, 9, 18], target: [-g, 4, 0] },
				blender: { pos: [g - 24, 9, 18], target: [g, 4, 0] },
				close: { pos: [g - 9, 4, -4], target: [g, 3.5, -8] }
			})
		},
		people: {
			glb: ['/models/people/hwarang.glb', '/models/people/lady.glb', '/models/people/elder.glb'],
			spread: 1.25,
			gap: 2.4,
			lift: 0,
			shadow: 8,
			code: () => {
				const g = new THREE.Group();
				const actors = ['yushin', 'lady', 'official'].map((id, i) => {
					const a = makeActor(id, { weapon: 'none' });
					a.root.position.x = (i - 1) * 1.25;
					g.add(a.root);
					return a;
				});
				return { obj: g, dispose: () => actors.forEach((a) => a.dispose()) };
			},
			views: (g) => ({
				both: { pos: [0, 1.5, 7.5], target: [0, 0.95, 0] },
				code: { pos: [-g, 1.4, 3.6], target: [-g, 0.95, 0] },
				blender: { pos: [g, 1.4, 3.6], target: [g, 0.95, 0] },
				close: { pos: [g - 1.25, 1.55, 0.75], target: [g - 1.25, 1.5, 0] }
			})
		},
		hero: {
			glb: '/models/people/gyebek.glb',
			gap: 0.9,
			lift: 0,
			shadow: 4,
			toon: true,
			code: () => {
				const a = makeActor('gyebek', { weapon: 'none' });
				return { obj: a.root, dispose: () => a.dispose() };
			},
			views: (g) => ({
				both: { pos: [0, 1.25, 4.6], target: [0, 0.95, 0] },
				code: { pos: [-g, 1.3, 2.8], target: [-g, 0.95, 0] },
				blender: { pos: [g + 0.6, 1.35, 2.6], target: [g, 0.98, 0] },
				close: { pos: [g + 0.12, 1.66, 0.62], target: [g, 1.62, 0] }
			})
		},
		sword: {
			glb: '/models/relics/muryeong-sword.glb',
			gap: 0.14,
			lift: 0.85,
			centre: true,
			shadow: 2,
			code: () => {
				const kit = surfaceKit();
				const mats = relicMaterials(crownMaterials(kit), kit);
				return { obj: muryeongSword(mats), dispose: () => {} };
			},
			views: (g) => ({
				both: { pos: [0, 0.9, 1.45], target: [0, 0.85, 0] },
				code: { pos: [-g, 1.2, 0.25], target: [-g, 1.18, 0] },
				blender: { pos: [g, 1.2, 0.25], target: [g, 1.18, 0] },
				close: { pos: [g + 0.06, 1.24, 0.14], target: [g, 1.21, 0] }
			})
		}
	};

	const spec = SPECS[item];
	const GAP = spec.gap;
	const { scene, renderer, invalidate } = useThrelte();

	/* image-based light from a neutral room, and a pale sky behind */
	const pmrem = new THREE.PMREMGenerator(renderer);
	const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	scene.environment = env;
	scene.environmentIntensity = 0.55;
	scene.background = new THREE.Color('#b9c6cf');
	scene.fog = new THREE.Fog('#b9c6cf', 160, 420);

	function tris(o: THREE.Object3D): number {
		let n = 0;
		o.traverse((c) => {
			const m = c as THREE.Mesh;
			if (!m.isMesh) return;
			const g = m.geometry;
			n += (g.index ? g.index.count : g.attributes.position.count) / 3;
		});
		return Math.round(n);
	}

	/** Place a piece at x, standing on `lift`, or (centre) with its middle at `lift`. */
	function place(o: THREE.Object3D, x: number) {
		o.position.set(x, spec.lift, 0);
		if (!spec.centre) return;
		o.updateMatrixWorld(true);
		const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
		o.position.x += x - c.x;
		o.position.y += spec.lift - c.y;
		o.position.z -= c.z;
	}

	const made = spec.code();
	const codeObj = made.obj;
	place(codeObj, -GAP);
	codeObj.traverse((c) => {
		c.castShadow = true;
		c.receiveShadow = true;
	});

	const blenderObj = new THREE.Group();
	place(blenderObj, GAP);
	let stats: PilotStats = { codeTris: tris(codeObj), blenderTris: 0, ready: false };
	queueMicrotask(() => onstats(stats));

	const draco = new DRACOLoader().setDecoderPath('/draco/');
	const loader = new GLTFLoader().setDRACOLoader(draco);
	const urls = Array.isArray(spec.glb) ? spec.glb : [spec.glb];
	const mixers: THREE.AnimationMixer[] = [];
	const faces: Face[] = [];
	const untoon: (() => void)[] = [];
	let loaded = 0;
	urls.forEach((url, i) =>
		loader.load(modelUrl(url), (gltf) => {
			gltf.scene.traverse((c) => {
				const m = c as THREE.Mesh;
				if (!m.isMesh) return;
				m.castShadow = true;
				m.receiveShadow = true;
				const mat = m.material as THREE.MeshStandardMaterial;
				if (mat.map) mat.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
				if (item === 'ship' && /sail|banner/.test(m.name)) mat.side = THREE.DoubleSide;
				// skinned people: keep them drawn when the bones carry them past their rest bounds
				if ((m as THREE.SkinnedMesh).isSkinnedMesh) m.frustumCulled = false;
			});
			if (spec.toon) {
				untoon.push(toonify(gltf.scene));
				const f = new Face(gltf.scene);
				if (f.rigged) faces.push(f);
			}
			gltf.scene.position.x = (i - (urls.length - 1) / 2) * (spec.spread ?? 0);
			if (gltf.animations.length) {
				const mixer = new THREE.AnimationMixer(gltf.scene);
				mixer.clipAction(gltf.animations[0]).play();
				mixers.push(mixer);
			}
			blenderObj.add(gltf.scene);
			if (++loaded < urls.length) return;
			place(blenderObj, GAP);
			stats = { ...stats, blenderTris: tris(blenderObj), ready: true };
			onstats(stats);
			invalidate();
		})
	);
	const LOOKS = ['calm', 'scowl', 'anger', 'talk'] as const;
	let faceClock = 0;
	// the people breathe: step their idle clips, and draw again only while something moves
	useTask(
		(dt) => {
			if (!mixers.length && !faces.length) return;
			for (const m of mixers) m.update(dt);
			// the face runs through its looks, a few seconds each, talking in the last
			faceClock += dt;
			const look = LOOKS[Math.floor(faceClock / 2.6) % LOOKS.length];
			for (const f of faces) {
				f.set(look === 'talk' ? 'calm' : look);
				f.talking = look === 'talk';
				f.update(dt);
			}
			invalidate();
		},
		{ autoInvalidate: false }
	);

	const ground = new THREE.Mesh(
		new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2),
		spec.water
			? new THREE.MeshStandardMaterial({ color: '#2f5163', roughness: 0.25, metalness: 0.1 })
			: new THREE.MeshStandardMaterial({ color: '#6d6650', roughness: 1 })
	);
	ground.receiveShadow = true;

	const VIEWS = spec.views(GAP);
	let camera = $state<THREE.PerspectiveCamera>();
	let controls = $state<Orbit>();
	$effect(() => {
		const v = VIEWS[view];
		if (!camera || !controls) return;
		camera.position.set(...v.pos);
		controls.target.set(...v.target);
		controls.update();
		invalidate();
	});

	const S = spec.shadow;
	$effect(() => {
		return () => {
			for (const u of untoon) u();
			disposeTree(codeObj);
			disposeTree(blenderObj);
			made.dispose();
			env.dispose();
			pmrem.dispose();
			draco.dispose();
		};
	});
</script>

<T.PerspectiveCamera makeDefault fov={38} near={item === 'sword' || item === 'people' || item === 'hero' ? 0.01 : 0.5} far={1200} bind:ref={camera}>
	<OrbitControls bind:ref={controls} enableDamping maxPolarAngle={Math.PI * 0.8} minDistance={item === 'sword' ? 0.05 : item === 'people' || item === 'hero' ? 0.3 : 6} maxDistance={400} />
</T.PerspectiveCamera>

<T.DirectionalLight
	position={[-S * 0.8, S * 1.2, S * 0.9]}
	intensity={2.6}
	color="#fff4e2"
	castShadow
	shadow.mapSize={[4096, 4096]}
	shadow.camera.left={-S}
	shadow.camera.right={S}
	shadow.camera.top={S * 0.6}
	shadow.camera.bottom={-S * 0.6}
	shadow.camera.far={S * 4}
	shadow.bias={-0.0004}
	shadow.normalBias={item === 'sword' ? 0.001 : 0.04}
/>
<T.HemisphereLight args={['#dfe8f0', '#5b5440', 0.6]} />

<T is={ground} />
<T is={codeObj} />
<T is={blenderObj} />
