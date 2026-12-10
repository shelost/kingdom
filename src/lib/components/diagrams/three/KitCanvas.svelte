<script lang="ts">
	/**
	 * The lazy WebGL half of a diagram: a transparent, render-on-demand Threlte
	 * canvas (dpr capped at 2) around the rig and one scene. Loaded by dynamic
	 * import from KitStage, so three.js never ships with the story bundle.
	 */
	import { Canvas } from '@threlte/core';
	import { NoToneMapping, type WebGLRenderer } from 'three';
	import { createGlRenderer, releaseGlRenderer, SCENE_SHADOWS } from '$lib/three/renderer';
	import GlGate from '$lib/three/GlGate.svelte';
	import KitRig from './KitRig.svelte';
	import type { CanvasProps } from './kit.svelte';

	let { scene: Scene, sceneProps, heavy = false, ...rig }: CanvasProps = $props();

	let renderer: WebGLRenderer | undefined;
	let layer = $state<HTMLElement>();

	function createRenderer(canvas: HTMLCanvasElement) {
		// Diagrams sit among prose: the quiet GPU is enough. A heavy full-box scene (the map) takes the fast one.
		renderer = createGlRenderer(canvas, { powerPreference: heavy ? 'high-performance' : 'low-power' });
		return renderer;
	}

	// Hand the context back the moment the diagram scrolls far away.
	$effect(() => () => releaseGlRenderer(renderer));
</script>

<div class="kit-scene">
	<GlGate>
		<Canvas
			{createRenderer}
			renderMode="on-demand"
			dpr={heavy ? [1, 1.5] : [1, 2]}
			shadows={SCENE_SHADOWS}
			toneMapping={NoToneMapping}
		>
			<KitRig {...rig} {layer}>
				<Scene {...sceneProps} />
			</KitRig>
		</Canvas>
	</GlGate>
	<div class="kit-layer" bind:this={layer}></div>
</div>

<style lang="scss">
	.kit-scene,
	.kit-layer {
		position: absolute;
		inset: 0;
	}

	.kit-layer {
		overflow: hidden;
		pointer-events: none;
	}
</style>
