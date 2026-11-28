<script lang="ts">
	import { paintMist } from '$lib/film/mist';

	let { amount, u }: { amount: number; u: number } = $props();

	let canvas = $state<HTMLCanvasElement>();
	let w = $state(0);
	let h = $state(0);

	$effect(() => {
		const ctx = canvas?.getContext('2d');
		if (!ctx || !w || !h) return;
		const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
		const pw = Math.round(w * dpr);
		const ph = Math.round(h * dpr);
		if (canvas!.width !== pw || canvas!.height !== ph) {
			canvas!.width = pw;
			canvas!.height = ph;
		}
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		paintMist(ctx, w, h, amount, u);
	});
</script>

<div class="mist" bind:clientWidth={w} bind:clientHeight={h}>
	<canvas bind:this={canvas}></canvas>
</div>

<style>
	.mist {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	canvas {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
