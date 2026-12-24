<script lang="ts" module>
	import type { Empire, SideId } from '$lib/kings/board';

	export type EmblemId = SideId | Empire;
</script>

<script lang="ts">
	/** One mark for each side and each empire on the kings board. Drawn for this page, in the text colour. */
	let { id, size = 28 }: { id: EmblemId; size?: number } = $props();
</script>

<svg
	viewBox="0 0 48 48"
	width={size}
	height={size}
	fill="none"
	stroke="currentColor"
	stroke-width="2.6"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#if id === 'david'}
		<path d="M6 27h26c5 0 9-2 11-6-1 11-8 17-19 17-9 0-16-4-18-11z" />
		<path d="M41 17c-3-3-1-6 1-9 2 3 3 6-1 9z" fill="currentColor" stroke-width="1.6" />
		<path d="M17 38v3h14v-3" />
	{:else if id === 'calves'}
		<path d="M14 16C8 16 5 12 6 6c3 4 6 6 10 6M34 16c6 0 9-4 8-10-3 4-6 6-10 6" />
		<path d="M14 13h20l-2 18c-1 7-4 11-8 11s-7-4-8-11z" />
		<path d="M20 23v2M28 23v2M21 36h6" />
	{:else if id === 'omri'}
		<path d="M4 23c6-9 13-13 20-13s14 4 20 13c-6 7-13 10-20 10S10 30 4 23z" />
		<circle cx="24" cy="22" r="6" fill="currentColor" stroke="none" />
		<path d="M34 31l9 5M16 33l-3 8" />
	{:else if id === 'yehu'}
		<circle cx="24" cy="24" r="18" />
		<circle cx="24" cy="24" r="4" fill="currentColor" stroke="none" />
		<path d="M24 6v13M24 29v13M8.4 15l11.3 6.5M28.3 26.5L39.6 33M8.4 33l11.3-6.5M28.3 21.5L39.6 15" />
	{:else if id === 'altars'}
		<path d="M8 42h32M12 42V27h24v15M9 27l1-7 5 4h18l5-4 1 7z" />
		<path d="M24 17c-5-4 3-6 0-12" />
	{:else if id === 'reform'}
		<path d="M14 9v30M34 9v30" />
		<path d="M10 9h8M10 39h8M30 9h8M30 39h8" />
		<path d="M14 13h20v22H14z" />
		<path d="M19 19h10M19 24h10M19 29h6" />
	{:else if id === 'mantle'}
		<path d="M24 5c2 8 12 12 12 24 0 8-5 14-12 14S12 37 12 29c0-6 4-8 5-13 3 2 4 4 4 7 3-4 4-10 3-18z" />
		<path d="M24 43c-4-2-5-8 0-13 5 5 4 11 0 13z" />
	{:else if id === 'yoke'}
		<path d="M4 18c6-7 13-6 20-1 7-5 14-6 20 1" />
		<path d="M9 17v13c0 5 9 5 9 0V16M30 16v14c0 5 9 5 9 0V17" />
	{:else if id === 'broken'}
		<path d="M4 20c6-7 11-7 16-3l-2 5M44 14c-6-5-11-3-16 2l3 4" />
		<path d="M9 18v13c0 5 9 5 9 0v-6M31 23v5c0 5 9 5 9 0V13" />
		<path d="M23 8l1 5M26 32l-1-5" />
	{:else if id === 'egypt'}
		<path d="M24 42V26M24 26c-6-3-9-9-8-17 5 2 7 5 8 9 1-4 3-7 8-9 1 8-2 14-8 17z" />
		<path d="M24 26C16 27 9 24 6 16c5-1 8 0 11 3M24 26c8 1 15-2 18-10-5-1-8 0-11 3" />
	{:else if id === 'aram'}
		<path d="M32 8a17 17 0 1 0 0 32 14 14 0 1 1 0-32z" fill="currentColor" />
	{:else if id === 'assyria'}
		<circle cx="24" cy="20" r="6" />
		<path d="M18 18C12 14 7 13 3 14c1 6 6 11 16 10M30 18c6-4 11-5 15-4-1 6-6 11-16 10M20 26l-3 12M28 26l3 12M24 27v11" />
	{:else if id === 'babylon'}
		<path d="M6 42V14h5v-4h6v4h14v-4h6v4h5v28z" />
		<path d="M17 42V31a7 7 0 0 1 14 0v11" />
	{/if}
</svg>

<style>
	svg {
		display: block;
		flex: none;
	}
</style>
