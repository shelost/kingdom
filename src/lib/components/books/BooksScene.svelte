<script lang="ts">
	import { onMount } from 'svelte';
	import { T, useTask, useThrelte } from '@threlte/core';
	import { interactivity } from '@threlte/extras';
	import { MeshBasicMaterial, Vector3 } from 'three';
	import {
		VOLUMES,
		bookPose,
		cameraPose,
		cameraTarget,
		type BookMode,
		type BookVolume,
		type PointerNdc
	} from '$lib/books';
	import { bookView } from '$lib/bookView.svelte';
	import Glide from './Glide.svelte';
	import VolumeBook from './VolumeBook.svelte';
	import { useStudio } from '$lib/three/studio.svelte';

	/* Gallery-lamp reflections on cloth, gilt and page edges. */
	useStudio(0.45);

	let {
		hovered,
		selected = null,
		reduced = false,
		narrow = false,
		covers,
		pointer,
		mode = 'shelf',
		ko = false,
		compact = false,
		shelf = 'chronicle',
		volumes = VOLUMES,
		onhover,
		onopen,
		onback,
		onready
	}: {
		hovered: string | null;
		selected?: string | null;
		reduced?: boolean;
		narrow?: boolean;
		covers: Record<string, string>;
		pointer: PointerNdc;
		mode?: BookMode;
		ko?: boolean;
		compact?: boolean;
		shelf?: string;
		volumes?: BookVolume[];
		onhover: (id: string | null) => void;
		onopen: (id: string) => void;
		onback: () => void;
		/** First frame with the page blocks in the scene. */
		onready?: () => void;
	} = $props();

	const { scene, camera, renderer, autoRenderTask } = useThrelte();
	$effect(() => {
		autoRenderTask.start();
	});
	interactivity({ filter: (hits) => hits.slice(0, 1) });

	let light = $state(false);
	onMount(() => {
		const root = document.documentElement;
		const read = () => (light = root.dataset.theme === 'light');
		read();
		const obs = new MutationObserver(read);
		obs.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
		return () => obs.disconnect();
	});

	const stiffness = $derived(reduced ? 1600 : 96);
	const hemiI = $derived(light ? (selected ? 1.1 : 1.4) : selected ? 0.7 : 1);
	const keyI = $derived(light ? (selected ? 2.05 : 2.6) : selected ? 1.6 : 2.1);
	const fillI = $derived(light ? 0.78 : 0.45);
	const ambI = $derived(light ? 0.58 : 0.32);
	const hemiSky = $derived(light ? '#ffffff' : '#f2ebe0');
	const hemiGround = $derived(light ? '#cfc6b8' : '#1a1410');
	const missMat = new MeshBasicMaterial({
		transparent: true,
		opacity: 0,
		depthWrite: false,
		colorWrite: false
	});
	$effect(() => () => missMat.dispose());

	function miss(e: { stopPropagation?: () => void }) {
		e.stopPropagation?.();
		onback();
	}

	const camPos = new Vector3();
	const camVel = new Vector3();
	const look = new Vector3();
	const lookVel = new Vector3();
	const camGoal = new Vector3();
	const lookGoal = new Vector3();
	let camReady = false;
	let told = false;
	let frames = 0;

	function snapCamera(live: { position: Vector3; lookAt: (v: Vector3) => void }) {
		const pose = cameraPose(!!selected, narrow, bookView.mode, compact, shelf);
		const target = cameraTarget(!!selected, narrow, bookView.mode, compact);
		camGoal.set(pose.position[0], pose.position[1], pose.position[2]);
		lookGoal.set(target[0], target[1], target[2]);
		camPos.copy(camGoal);
		look.copy(lookGoal);
		camVel.set(0, 0, 0);
		lookVel.set(0, 0, 0);
		live.position.copy(camPos);
		live.lookAt(look);
		camReady = true;
	}

	function spring(cur: number, v: number, g: number, k: number, c: number, dt: number): [number, number] {
		const f = -k * (cur - g) - c * v;
		const nv = v + f * dt;
		return [cur + nv * dt, nv];
	}

	useTask((delta) => {
		const live = camera.current;
		if (!live) return;
		const pose = cameraPose(!!selected, narrow, bookView.mode, compact, shelf);
		const target = cameraTarget(!!selected, narrow, bookView.mode, compact);
		camGoal.set(pose.position[0], pose.position[1], pose.position[2]);
		lookGoal.set(target[0], target[1], target[2]);
		if (!camReady) {
			snapCamera(live);
			return;
		}
		const k = stiffness;
		const c = 2.2 * Math.sqrt(k);
		const steps = Math.min(8, Math.ceil(delta / (1 / 120)));
		const dt = Math.min(delta / steps, 1 / 60);
		for (let i = 0; i < steps; i++) {
			;[camPos.x, camVel.x] = spring(camPos.x, camVel.x, camGoal.x, k, c, dt);
			;[camPos.y, camVel.y] = spring(camPos.y, camVel.y, camGoal.y, k, c, dt);
			;[camPos.z, camVel.z] = spring(camPos.z, camVel.z, camGoal.z, k, c, dt);
			;[look.x, lookVel.x] = spring(look.x, lookVel.x, lookGoal.x, k, c, dt);
			;[look.y, lookVel.y] = spring(look.y, lookVel.y, lookGoal.y, k, c, dt);
			;[look.z, lookVel.z] = spring(look.z, lookVel.z, lookGoal.z, k, c, dt);
		}
		live.position.copy(camPos);
		live.lookAt(look);
		renderer.render(scene, live);
		frames += 1;
		if (!told && frames >= 4) {
			told = true;
			onready?.();
		}
	});
</script>

<T.PerspectiveCamera
	makeDefault
	fov={compact ? 30 : 38}
	near={0.08}
	far={24}
	position={cameraPose(false, narrow, mode, compact, shelf).position}
	oncreate={(ref) => {
		snapCamera(ref);
	}}
/>

<T.HemisphereLight color={hemiSky} groundColor={hemiGround} intensity={hemiI} />
<T.DirectionalLight
	castShadow={!selected}
	position={[0.4, 2.2, 3.4]}
	intensity={keyI}
	shadow.bias={-0.0004}
	shadow.mapSize={[1024, 1024]}
/>
<T.DirectionalLight position={[-1.8, 1.2, 1.6]} intensity={fillI} color={light ? '#e8eef8' : '#c4d4ee'} />
<T.AmbientLight intensity={ambI} />

{#if selected}
	<T.Mesh position={[0, 0, -1.2]} material={missMat} onclick={miss}>
		<T.PlaneGeometry args={[80, 80]} />
	</T.Mesh>
{/if}

{#each volumes as volume (volume.id)}
	<Glide {stiffness} pose={() => bookPose(volume, selected, hovered, pointer, narrow, bookView.mode, shelf)}>
		<VolumeBook
			{volume}
			cover={covers[volume.id]}
			featured={selected === volume.id}
			dimmed={false}
			{ko}
			onhover={(id) => {
				if (!selected) onhover(id);
			}}
			onleave={(id) => {
				if (hovered === id) onhover(null);
			}}
			{onopen}
		/>
	</Glide>
{/each}
