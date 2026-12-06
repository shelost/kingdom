<script lang="ts">
	import { onMount } from 'svelte';
	import { Canvas } from '@threlte/core';
	import { ACESFilmicToneMapping, type WebGLRenderer } from 'three';
	import { createGlRenderer, releaseGlRenderer, SCENE_SHADOWS } from '$lib/three/renderer';
	import GlGate from '$lib/three/GlGate.svelte';
	import type { BookMode, BookVolume, PointerNdc } from '$lib/books';
	import BooksScene from './BooksScene.svelte';

	let {
		hovered,
		selected = null,
		reduced = false,
		narrow = false,
		covers,
		mode = 'shelf',
		ko = false,
		compact = false,
		shelf = 'chronicle',
		volumes,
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
		mode?: BookMode;
		ko?: boolean;
		compact?: boolean;
		shelf?: string;
		volumes: BookVolume[];
		onhover: (id: string | null) => void;
		onopen: (id: string) => void;
		onback: () => void;
		onready?: () => void;
	} = $props();

	let renderer: WebGLRenderer | undefined;
	let pointer = $state<PointerNdc>({ x: 0, y: 0 });
	let host: HTMLDivElement | undefined;
	let light = $state(false);

	function createRenderer(canvas: HTMLCanvasElement) {
		renderer = createGlRenderer(canvas);
		renderer.toneMappingExposure = light ? 1.22 : 1;
		return renderer;
	}

	onMount(() => {
		const root = document.documentElement;
		const read = () => (light = root.dataset.theme === 'light');
		read();
		const obs = new MutationObserver(read);
		obs.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
		return () => {
			obs.disconnect();
			releaseGlRenderer(renderer);
		};
	});

	$effect(() => {
		if (renderer) renderer.toneMappingExposure = light ? 1.22 : 1;
	});

	$effect(() => {
		return () => {
			const r = renderer;
			queueMicrotask(() => r?.forceContextLoss());
		};
	});

	function move(e: PointerEvent) {
		if (!host) return;
		const r = host.getBoundingClientRect();
		const w = r.width || 1;
		const h = r.height || 1;
		pointer = {
			x: ((e.clientX - r.left) / w) * 2 - 1,
			y: -((e.clientY - r.top) / h) * 2 + 1
		};
	}

	function leave() {
		pointer = { x: 0, y: 0 };
		if (!selected) onhover(null);
	}
</script>

<div
	class="books-gl"
	bind:this={host}
	onpointermove={move}
	onpointerleave={leave}
	role="presentation"
>
	<GlGate>
		<Canvas
			{createRenderer}
			renderMode="always"
			dpr={narrow ? [1, 1.25] : [1, 2]}
			shadows={SCENE_SHADOWS}
			toneMapping={ACESFilmicToneMapping}
		>
			<BooksScene
				{hovered}
				{selected}
				{reduced}
				{narrow}
				{covers}
				{pointer}
				{mode}
				{ko}
				{compact}
				{shelf}
				{volumes}
				{onhover}
				{onopen}
				{onback}
				{onready}
			/>
		</Canvas>
	</GlGate>
</div>

<style lang="scss">
	.books-gl {
		position: absolute;
		inset: 0;
	}
</style>
