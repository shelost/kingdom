<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { NoToneMapping, type WebGLRenderer } from 'three';
	import { createGlRenderer, releaseGlRenderer, SCENE_SHADOWS } from '$lib/three/renderer';
	import GlGate from '$lib/three/GlGate.svelte';
	import ComicBookScene from './ComicBookScene.svelte';

	let { angle = 0 }: { angle: number } = $props();

	let renderer: WebGLRenderer | undefined;

	function createRenderer(canvas: HTMLCanvasElement) {
		renderer = createGlRenderer(canvas);
		return renderer;
	}

	$effect(() => () => releaseGlRenderer(renderer));
</script>

<div class="gl">
	<GlGate>
		<Canvas
			{createRenderer}
			renderMode="always"
			dpr={[1, 1.75]}
			shadows={SCENE_SHADOWS}
			toneMapping={NoToneMapping}
		>
			<ComicBookScene {angle} />
		</Canvas>
	</GlGate>
</div>

<style lang="scss">
	.gl {
		position: absolute;
		inset: 0;
	}
</style>
