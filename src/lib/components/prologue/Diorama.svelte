<script lang="ts">
	import { onMount } from 'svelte';
	import { buildDiorama, type Diorama } from '$lib/prologue/diorama';
	import { EMOTION, REALMS, ramp, type RealmId } from '$lib/prologue/script';
	import EmotionNotes from './EmotionNotes.svelte';
	import type { Now } from './Shell.svelte';

	let { now }: { now: Now } = $props();

	let canvas: HTMLCanvasElement;
	let box: HTMLDivElement;
	let world = $state.raw<Diorama | null>(null);
	let failed = $state(false);

	onMount(() => {
		try {
			world = buildDiorama(canvas, now.tl);
		} catch {
			failed = true;
			return;
		}
		const fit = () => world?.resize(box.clientWidth, box.clientHeight);
		fit();
		const watch = new ResizeObserver(fit);
		watch.observe(box);
		return () => {
			watch.disconnect();
			world?.dispose();
		};
	});

	$effect(() => world?.frame(now.i, now.k, now.local, now.t));

	let realm = $derived(now.beat.id in REALMS ? REALMS[now.beat.id as RealmId] : null);
	let year = $derived(
		now.beat.id === 'invasion' ? '108 BC' : now.beat.id === 'century' ? `${Math.round(-108 + (632 + 108) * ramp(now.k, 0.02, 0.5))}`.replace('-', '') + (now.k < 0.09 ? ' BC' : ' AD') : null
	);
</script>

<div class="diorama" bind:this={box}>
	<canvas bind:this={canvas}></canvas>
	<div class="vignette"></div>
	{#if failed}<p class="fail">This version needs WebGL, which this browser has turned off.</p>{/if}

	{#if realm}
		<h3 class="crest" style:--c={realm.color} style:opacity={ramp(now.k, 0.3, 0.45) * (1 - ramp(now.k, 0.92, 1))}>
			{now.ko ? realm.ko : realm.en}<small>{now.ko ? realm.en : realm.ko}</small>
		</h3>
	{/if}
	{#if year}
		<span class="year" style:opacity={ramp(now.k, 0, 0.08) * (1 - ramp(now.k, 0.85, 1))}>{year}</span>
	{/if}
	{#if now.beat.emo}
		{#key now.beat.emo}
			<EmotionNotes emotion={EMOTION[now.beat.emo]} k={now.k} ko={now.ko} />
		{/key}
	{/if}
	{#if now.beat.id === 'title'}
		<h1 style:opacity={ramp(now.k, 0.05, 0.3)} style:letter-spacing="{0.3 - 0.22 * ramp(now.k, 0, 0.9)}em">
			{now.ko ? '삼한왕검' : 'The King for All'}<small>{now.ko ? 'The King for All' : '삼한왕검'}</small>
		</h1>
	{/if}
</div>

<style lang="scss">
	.diorama,
	canvas,
	.vignette {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	canvas {
		display: block;
	}
	.vignette {
		pointer-events: none;
		background:
			radial-gradient(ellipse at 50% 45%, transparent 52%, rgba(0, 0, 0, 0.5) 100%),
			linear-gradient(rgba(0, 0, 0, 0.25), transparent 18%, transparent 70%, rgba(0, 0, 0, 0.45));
	}
	.fail {
		position: absolute;
		inset: 40% 10% auto;
		text-align: center;
	}
	.crest {
		position: absolute;
		top: 9vh;
		left: 0;
		right: 0;
		margin: 0;
		text-align: center;
		font: 900 clamp(2.4rem, 8vw, 6rem) / 1 'Playfair Display', 'Stele Text', 'Noto Serif KR', serif;
		color: #fff8e8;
		text-shadow:
			0 0 0.3em rgba(0, 0, 0, 0.7),
			0 0.06em 0 var(--c);
		small {
			display: block;
			margin-top: 0.4em;
			font: 700 0.3em/1 'Stele Text', 'Noto Serif KR', serif;
			letter-spacing: 0.4em;
			color: var(--c);
			filter: brightness(1.5);
		}
	}
	.year {
		position: absolute;
		top: 8vh;
		right: 6vw;
		font: 900 clamp(2rem, 7vw, 5rem) / 1 'Playfair Display', serif;
		font-variant-numeric: tabular-nums;
		color: #fff3d6;
		text-shadow: 0 0 0.4em rgba(0, 0, 0, 0.8);
	}
	h1 {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 13vh;
		margin: 0;
		text-align: center;
		font: 900 clamp(2rem, 6.5vw, 5.4rem) / 1 'Playfair Display', 'Stele Text', 'Noto Serif KR', serif;
		color: #ffe9b0;
		text-shadow: 0 0 0.6em rgba(255, 190, 80, 0.55);
		small {
			display: block;
			margin-top: 0.7em;
			font: 600 0.22em/1 'Stele Text', 'Noto Serif KR', 'Inter', sans-serif;
			letter-spacing: 0.5em;
			color: #f4efe2;
		}
	}
</style>
