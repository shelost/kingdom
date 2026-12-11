<script module lang="ts">
	export type PilotView = 'both' | 'code' | 'blender' | 'eaves';
	export type PilotStats = { codeTris: number; blenderTris: number; ready: boolean };
</script>

<script lang="ts">
	/**
	 * Two halls of the same size side by side under one sun: on the left the hall the stage builds in
	 * code, on the right the same hall modelled and baked in Blender (scripts/blender/goguryeo-hall.py).
	 */
	import { T, useThrelte } from '@threlte/core';
	import { OrbitControls } from '@threlte/extras';
	import * as THREE from 'three';
	import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
	import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
	import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
	import type { OrbitControls as Orbit } from 'three/examples/jsm/controls/OrbitControls.js';
	import { Builder, hall, at, palette } from '$lib/stage/build/kit';
	import { disposeTree } from '$lib/stage/build/common';

	let { view, onstats }: { view: PilotView; onstats: (s: PilotStats) => void } = $props();

	const GAP = 27;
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

	/* the hall in code: the same call pyongyang.ts makes for the palace's main hall */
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
	const codeHall = b.build(pal);
	codeHall.position.x = -GAP;

	const blenderHall = new THREE.Group();
	blenderHall.position.x = GAP;
	let stats: PilotStats = { codeTris: tris(codeHall), blenderTris: 0, ready: false };
	queueMicrotask(() => onstats(stats));

	const draco = new DRACOLoader().setDecoderPath('/draco/');
	new GLTFLoader().setDRACOLoader(draco).load('/models/buildings/goguryeo-hall.glb', (gltf) => {
		gltf.scene.traverse((c) => {
			const m = c as THREE.Mesh;
			if (!m.isMesh) return;
			m.castShadow = true;
			m.receiveShadow = true;
			const mat = m.material as THREE.MeshStandardMaterial;
			if (mat.map) mat.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
		});
		blenderHall.add(gltf.scene);
		stats = { ...stats, blenderTris: tris(gltf.scene), ready: true };
		onstats(stats);
		invalidate();
	});

	const ground = new THREE.Mesh(
		new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2),
		new THREE.MeshStandardMaterial({ color: '#6d6650', roughness: 1 })
	);
	ground.receiveShadow = true;

	/* views: both halls, each close, and up under the eaves */
	const VIEWS: Record<PilotView, { pos: [number, number, number]; target: [number, number, number] }> = {
		both: { pos: [0, 30, 95], target: [0, 8, 0] },
		code: { pos: [-GAP - 30, 14, 44], target: [-GAP, 8, 0] },
		blender: { pos: [GAP - 30, 14, 44], target: [GAP, 8, 0] },
		eaves: { pos: [GAP - 8, 3.5, 24], target: [GAP - 5, 9.5, 9] }
	};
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

	$effect(() => {
		return () => {
			disposeTree(codeHall);
			disposeTree(blenderHall);
			pal.dispose();
			env.dispose();
			pmrem.dispose();
			draco.dispose();
		};
	});
</script>

<T.PerspectiveCamera makeDefault fov={38} near={0.5} far={1200} bind:ref={camera}>
	<OrbitControls bind:ref={controls} enableDamping maxPolarAngle={Math.PI * 0.495} minDistance={6} maxDistance={400} />
</T.PerspectiveCamera>

<T.DirectionalLight
	position={[-60, 90, 70]}
	intensity={2.6}
	color="#fff4e2"
	castShadow
	shadow.mapSize={[4096, 4096]}
	shadow.camera.left={-75}
	shadow.camera.right={75}
	shadow.camera.top={45}
	shadow.camera.bottom={-45}
	shadow.camera.far={300}
	shadow.bias={-0.0004}
	shadow.normalBias={0.04}
/>
<T.HemisphereLight args={['#dfe8f0', '#5b5440', 0.6]} />

<T is={ground} />
<T is={codeHall} />
<T is={blenderHall} />
