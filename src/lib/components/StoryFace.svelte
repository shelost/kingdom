<script lang="ts">
	import { staticAsset } from '$lib/staticAsset.svelte';
	import type { StoryCard } from '$lib/stories';

	/** A story's round face: its poster, cropped close to the figure. */
	let { face, size = 72 }: { face: StoryCard['face']; size?: number } = $props();
</script>

<span class="face" style:--size="{size}px">
	{#if face}
		<img
			src={staticAsset(face.src)}
			alt=""
			style:object-position="{face.at[0]}% {face.at[1]}%"
			style:transform-origin="{face.at[0]}% {face.at[1]}%"
			style:scale={face.zoom}
		/>
	{/if}
</span>

<style>
	.face {
		display: block;
		flex: none;
		width: var(--size);
		height: var(--size);
		overflow: hidden;
		border-radius: 50%;
		background: color-mix(in srgb, var(--fg) 8%, var(--bg));
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
