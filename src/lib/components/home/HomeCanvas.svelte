<script lang="ts">
	import { onMount } from 'svelte';
	import { Canvas } from '@threlte/core';
	import { ACESFilmicToneMapping, type WebGLRenderer } from 'three';
	import { createGlRenderer, releaseGlRenderer, SCENE_SHADOWS } from '$lib/three/renderer';
	import GlGate from '$lib/three/GlGate.svelte';
	import type { HomeRomance, HomeShelf, HomeVolume } from '$lib/server/home';
	import HomeScene from './HomeScene.svelte';

	let {
		volumes,
		shelves,
		slides,
		active,
		hovered,
		focus,
		still,
		ko,
		onhover,
		onpick,
		onslide
	}: {
		volumes: HomeVolume[];
		shelves: HomeShelf[];
		slides: HomeRomance[];
		active: string | null;
		hovered: string | null;
		focus: string | null;
		still: boolean;
		ko: boolean;
		onhover: (id: string | null) => void;
		onpick: (id: string) => void;
		onslide?: (index: number) => void;
	} = $props();

	let renderer: WebGLRenderer | undefined;
	let host = $state<HTMLDivElement>();
	let light = $state(false);
	let narrow = $state(false);

	function createRenderer(canvas: HTMLCanvasElement) {
		renderer = createGlRenderer(canvas);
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
			releaseGlRenderer(renderer);
		};
	});

	$effect(() => {
		if (renderer) renderer.toneMappingExposure = light ? 1.15 : 1.05;
	});

</script>

<div class="home-gl" class:pointing={hovered} bind:this={host} role="presentation" onpointerleave={() => onhover(null)}>
<GlGate>
		<Canvas {createRenderer} renderMode="on-demand" dpr={narrow ? [1, 1.5] : [1, 2]} shadows={SCENE_SHADOWS} toneMapping={ACESFilmicToneMapping}>
			<HomeScene {volumes} {shelves} {slides} {active} {hovered} {focus} {light} {still} {ko} {onhover} {onpick} {onslide} />
		</Canvas>
</GlGate>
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
