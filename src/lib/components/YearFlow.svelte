<script lang="ts">
	/**
	 * The year the reader has reached on the concept wall, above the rail of ages on its right edge.
	 * The digits roll (NumberFlow): upward as time goes on, BC years too, and back down on the way up.
	 */
	import { onMount, untrack, type Component } from 'svelte';
	import { yearParts } from '$lib/wallYear';

	type Timing = { duration: number; easing: string };
	const ROLL: Timing = { duration: 520, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' };

	let {
		year,
		ko,
		rail = 0
	}: {
		/** Null where the wall has no year: the last one fades away. */
		year: number | null;
		ko: boolean;
		/** The height of the rail at its tallest, in rem, so the year keeps its place as an age opens. */
		rail?: number;
	} = $props();

	/** The package's Svelte entry cannot load during SSR, and the year is only known once the wall is laid out. */
	let Flow = $state.raw<Component<{
		value: number;
		locales?: string;
		format?: Intl.NumberFormatOptions;
		prefix?: string;
		suffix?: string;
		trend?: number;
		transformTiming?: Timing;
		spinTiming?: Timing;
		respectMotionPreference?: boolean;
	}> | null>(null);
	onMount(async () => {
		/* The package still types it as a Svelte 4 class component. */
		Flow = (await import('@number-flow/svelte')).default as unknown as NonNullable<typeof Flow>;
	});

	/** The year on show and which way time ran to reach it. Kept while the year is away, so it fades rather than blanks. */
	let face = $state.raw<{ year: number; way: number } | null>(null);
	$effect.pre(() => {
		const y = year;
		if (y == null) return;
		const was = untrack(() => face);
		if (was?.year !== y) face = { year: y, way: was ? Math.sign(y - was.year) : 0 };
	});
	const parts = $derived(face && yearParts(face.year, ko));
</script>

{#if face && parts && Flow}
	<!-- the pictures' captions carry their years; read aloud on every scroll this would only be noise -->
	<p class="year" class:away={year == null} style:--rail="{rail}rem" aria-hidden="true">
		<Flow
			value={parts.value}
			locales="en-US"
			format={{ useGrouping: false }}
			prefix={parts.prefix}
			suffix={parts.suffix}
			trend={face.way}
			transformTiming={ROLL}
			spinTiming={ROLL}
			respectMotionPreference
		/>
	</p>
{/if}

<style>
	.year {
		position: fixed;
		z-index: 20;
		/* just above the rail, and never under the bar at the top of the page */
		top: max(4.75rem, calc(50% - var(--rail) / 2 - 3rem));
		right: 0.8rem;
		margin: 0;
		color: #fff;
		font-family: var(--serif);
		font-size: 2rem;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.02em;
		line-height: 1;
		white-space: nowrap;
		pointer-events: none;
		/* a filter, not a text-shadow: the digits are masked at their edges, which would cut a shadow off */
		filter: drop-shadow(0 0 2px rgb(0 0 0 / 0.75)) drop-shadow(0 1px 9px rgb(0 0 0 / 0.65));
		transition: opacity 260ms ease;
	}

	.year :global(number-flow-svelte) {
		--number-flow-mask-height: 0.16em;
	}

	.year :global(number-flow-svelte::part(prefix)),
	.year :global(number-flow-svelte::part(suffix)) {
		font-size: 0.5em;
		letter-spacing: 0;
		opacity: 0.8;
	}

	.year.away,
	/* an open dropdown has the right edge to itself, as with the rail */
	:global(.concept:has(details.pop[open])) .year {
		opacity: 0;
	}

	/* No rail on a phone: the year sits small on the line it reads the wall at. */
	@media (max-width: 760px) {
		.year {
			top: 35%;
			right: 0.7rem;
			font-size: 1.4rem;
			translate: 0 -50%;
		}
	}
</style>
