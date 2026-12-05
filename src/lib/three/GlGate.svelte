<script lang="ts">
	/**
	 * The one door every 3D canvas mounts through.
	 *
	 * Where the browser has no WebGL (see `webglAvailable`), or a scene throws while it
	 * mounts or draws, the canvas is left out and `fallback` stands in its place. The
	 * page around it keeps working either way.
	 */
	import type { Snippet } from 'svelte';
	import { browser } from '$app/environment';
	import { webglAvailable } from './renderer';

	let {
		children,
		fallback,
		onfail
	}: {
		children: Snippet;
		/** What to show instead. Nothing by default: most scenes sit over a page that reads without them. */
		fallback?: Snippet;
		/** Told once when the scene cannot be shown, so a page can drop its loader. */
		onfail?: (reason: 'no-webgl' | 'error') => void;
	} = $props();

	const ok = browser && webglAvailable();

	$effect(() => {
		if (browser && !ok) onfail?.('no-webgl');
	});

	function broke(error: unknown) {
		console.error('3D scene failed', error);
		onfail?.('error');
	}
</script>

{#if ok}
	<svelte:boundary onerror={broke}>
		{@render children()}
		{#snippet failed()}
			{@render fallback?.()}
		{/snippet}
	</svelte:boundary>
{:else if browser}
	{@render fallback?.()}
{/if}
