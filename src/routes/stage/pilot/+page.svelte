<script lang="ts">
	import { onMount } from 'svelte';
	import { Canvas } from '@threlte/core';
	import { ACESFilmicToneMapping, type WebGLRenderer } from 'three';
	import { createGlRenderer, releaseGlRenderer, SCENE_SHADOWS } from '$lib/three/renderer';
	import GlGate from '$lib/three/GlGate.svelte';
	import PilotScene, { type PilotStats, type PilotView } from './PilotScene.svelte';

	const VIEW_IDS: PilotView[] = ['both', 'code', 'blender', 'eaves'];
	const asked = new URLSearchParams(location.search).get('view') as PilotView | null;
	let view = $state<PilotView>(asked && VIEW_IDS.includes(asked) ? asked : 'both');
	let stats = $state<PilotStats>({ codeTris: 0, blenderTris: 0, ready: false });
	let renderer: WebGLRenderer | undefined;

	function createRenderer(canvas: HTMLCanvasElement) {
		renderer = createGlRenderer(canvas, { alpha: false });
		renderer.toneMappingExposure = 1.0;
		return renderer;
	}
	onMount(() => () => releaseGlRenderer(renderer));

	const VIEWS: [PilotView, string][] = [
		['both', 'Both'],
		['code', 'Code hall'],
		['blender', 'Blender hall'],
		['eaves', 'Under the eaves']
	];
	const k = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`);
</script>

<svelte:head><title>Blender pilot · Stage · King for All</title></svelte:head>

<div class="pilot">
	<GlGate>
		<Canvas {createRenderer} dpr={[1, 2]} shadows={SCENE_SHADOWS} toneMapping={ACESFilmicToneMapping}>
			<PilotScene {view} onstats={(s) => (stats = s)} />
		</Canvas>
	</GlGate>

	<header>
		<h1>The Blender pilot</h1>
		<p>
			The main hall of Anhak palace, Pyongyang, twice at the same size. <b>Left</b>: built in code, as the stage builds it today
			({k(stats.codeTris)} triangles). <b>Right</b>: modelled in Blender, its shading baked into textures, rendered here by Threlte ({stats.ready
				? `${k(stats.blenderTris)} triangles`
				: 'loading…'}).
		</p>
		<nav>
			{#each VIEWS as [id, label] (id)}
				<button class:on={view === id} onclick={() => (view = id)}>{label}</button>
			{/each}
		</nav>
	</header>
	<div class="tag left">Built in code</div>
	<div class="tag right">Modelled in Blender</div>
</div>

<style>
	.pilot {
		position: fixed;
		inset: 0;
		background: #b9c6cf;
	}

	header {
		position: absolute;
		top: 16px;
		left: 16px;
		max-width: 520px;
		padding: 14px 16px;
		border-radius: 12px;
		background: rgb(20 18 16 / 0.78);
		color: #f3eee4;
		font-size: 14px;
		line-height: 1.45;
		backdrop-filter: blur(6px);
	}

	h1 {
		margin: 0 0 6px;
		font-size: 18px;
	}

	p {
		margin: 0 0 10px;
	}

	p b {
		color: inherit;
	}

	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	button {
		padding: 5px 10px;
		border: 1px solid rgb(255 255 255 / 0.25);
		border-radius: 999px;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 13px;
		cursor: pointer;
	}

	button.on {
		background: #f3eee4;
		color: #1c1a17;
	}

	.tag {
		position: absolute;
		bottom: 18px;
		padding: 5px 12px;
		border-radius: 999px;
		background: rgb(20 18 16 / 0.7);
		color: #f3eee4;
		font-size: 13px;
	}

	.left {
		left: 25%;
		transform: translateX(-50%);
	}

	.right {
		left: 75%;
		transform: translateX(-50%);
	}
</style>
