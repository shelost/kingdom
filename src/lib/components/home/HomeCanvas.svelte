<script lang="ts">
	import { onMount } from 'svelte';
	import { Canvas } from '@threlte/core';
	import { ACESFilmicToneMapping, PCFSoftShadowMap, WebGLRenderer } from 'three';
	import type { HomeFace, HomeKingdom, HomePart, HomeVolume } from '$lib/server/home';
	import HomeScene from './HomeScene.svelte';

	let {
		parts,
		kingdoms,
		cast,
		volumes,
		hovered,
		still,
		ko,
		onhover,
		onpick
	}: {
		parts: HomePart[];
		kingdoms: HomeKingdom[];
		cast: HomeFace[];
		volumes: HomeVolume[];
		hovered: string | null;
		still: boolean;
		ko: boolean;
		onhover: (id: string | null) => void;
		onpick: (id: string) => void;
	} = $props();

	let renderer: WebGLRenderer | undefined;
	let host = $state<HTMLDivElement>();
	let pointer = $state({ x: 0, y: 0 });
	let light = $state(false);
	let narrow = $state(false);

	function createRenderer(canvas: HTMLCanvasElement) {
		renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
		renderer.toneMappingExposure = light ? 1.15 : 1.05;
		return renderer;
	}

	onMount(() => {
		const root = document.documentElement;
		const read = () => (light = root.dataset.theme === 'light');
		read();
		const obs = new MutationObserver(read);
		obs.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
		narrow = window.matchMedia('(max-width: 720px)').matches;
		return () => {
			obs.disconnect();
			const r = renderer;
			queueMicrotask(() => r?.forceContextLoss());
		};
	});

	$effect(() => {
		if (renderer) renderer.toneMappingExposure = light ? 1.15 : 1.05;
	});

	/* The pointer anywhere on the page leans the camera, not only over the canvas. */
	function move(e: PointerEvent) {
		pointer = { x: (e.clientX / window.innerWidth) * 2 - 1, y: -((e.clientY / window.innerHeight) * 2 - 1) };
	}
</script>

<svelte:window onpointermove={move} />

<div class="home-gl" class:pointing={hovered} bind:this={host} role="presentation" onpointerleave={() => onhover(null)}>
	<Canvas {createRenderer} renderMode="on-demand" dpr={narrow ? [1, 1.5] : [1, 2]} shadows={PCFSoftShadowMap} toneMapping={ACESFilmicToneMapping}>
		<HomeScene {parts} {kingdoms} {cast} {volumes} {hovered} {pointer} {light} {still} {ko} {onhover} {onpick} />
	</Canvas>
</div>

<style>
	.home-gl {
		position: absolute;
		inset: 0;
	}

	.pointing {
		cursor: pointer;
	}
</style>
