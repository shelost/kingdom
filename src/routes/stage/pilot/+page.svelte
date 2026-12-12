<script lang="ts">
	import { onMount } from 'svelte';
	import { Canvas } from '@threlte/core';
	import { ACESFilmicToneMapping, type WebGLRenderer } from 'three';
	import { createGlRenderer, releaseGlRenderer, SCENE_SHADOWS } from '$lib/three/renderer';
	import GlGate from '$lib/three/GlGate.svelte';
	import PilotScene, { type PilotItem, type PilotStats, type PilotView } from './PilotScene.svelte';

	const ITEMS: { id: PilotItem; label: string; what: string }[] = [
		{ id: 'hall', label: 'Hall', what: 'The main hall of Anhak palace, Pyongyang' },
		{ id: 'gate', label: 'Stage: Ansi gate', what: 'The east gate of Ansi fortress, on the Ansi stage' },
		{ id: 'ship', label: 'Vehicle: warship', what: 'The Goguryeo warship of the vehicle hall' },
		{ id: 'people', label: 'People', what: 'Three people of Goguryeo, rigged: a hwarang, a lady, an elder (MakeHuman bodies, Samhan clothes)' },
		{ id: 'hero', label: 'Hero: Gyebek', what: 'Gyebek in the house’s manhwa look: a MakeHuman body shaped toward the drawn face, the 52 ARKit face shapes (it blinks, scowls, rages, talks), toon hair and the slate lamellar of his portrait, drawn with toon bands and an ink line' },
		{ id: 'sword', label: 'Relic: sword', what: 'King Muryeong’s ring-pommel sword (환두대도) of the relic hall' }
	];
	const VIEWS: [PilotView, string][] = [
		['both', 'Both'],
		['code', 'Code'],
		['blender', 'Blender'],
		['close', 'Close up']
	];

	const q = new URLSearchParams(location.search);
	const pickItem = q.get('item') as PilotItem | null;
	const pickView = (q.get('view') === 'eaves' ? 'close' : q.get('view')) as PilotView | null;
	let item = $state<PilotItem>(pickItem && ITEMS.some((i) => i.id === pickItem) ? pickItem : 'hall');
	let view = $state<PilotView>(pickView && VIEWS.some(([v]) => v === pickView) ? pickView : 'both');
	let stats = $state<PilotStats>({ codeTris: 0, blenderTris: 0, ready: false });
	let renderer: WebGLRenderer | undefined;

	function createRenderer(canvas: HTMLCanvasElement) {
		renderer = createGlRenderer(canvas, { alpha: false });
		renderer.toneMappingExposure = 1.0;
		return renderer;
	}
	onMount(() => () => releaseGlRenderer(renderer));

	function pick(next: PilotItem) {
		item = next;
		view = 'both';
		stats = { codeTris: 0, blenderTris: 0, ready: false };
		history.replaceState(history.state, '', `?item=${next}`);
	}
	const k = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`);
	const what = $derived(ITEMS.find((i) => i.id === item)?.what ?? '');
</script>

<svelte:head><title>Blender pilot · Stage · King for All</title></svelte:head>

<div class="pilot">
	<GlGate>
		{#key item}
			<Canvas {createRenderer} dpr={[1, 2]} shadows={SCENE_SHADOWS} toneMapping={ACESFilmicToneMapping}>
				<PilotScene {item} {view} onstats={(s) => (stats = s)} />
			</Canvas>
		{/key}
	</GlGate>

	<header>
		<h1>The Blender pilot</h1>
		<nav class="items">
			{#each ITEMS as it (it.id)}
				<button class:on={item === it.id} onclick={() => pick(it.id)}>{it.label}</button>
			{/each}
		</nav>
		<p>
			{what}, twice at the same size. <b>Left</b>: built in code, as the stage builds it today ({k(stats.codeTris)} triangles).
			<b>Right</b>: modelled in Blender, its shading baked into textures, rendered here by Threlte ({stats.ready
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
		max-width: 540px;
		padding: 14px 16px;
		border-radius: 12px;
		background: rgb(20 18 16 / 0.78);
		color: #f3eee4;
		font-size: 14px;
		line-height: 1.45;
		backdrop-filter: blur(6px);
	}

	h1 {
		margin: 0 0 8px;
		font-size: 18px;
	}

	p {
		margin: 8px 0 10px;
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
