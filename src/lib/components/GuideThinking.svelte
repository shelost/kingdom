<script lang="ts">
	/** While the guide looks things up: the lantern, and the pages she has open passing one at a time. */
	import { reading } from '$lib/readingState.svelte';
	import type { GuideTrace } from '$lib/guideTypes';
	import GuideMark from '$lib/components/GuideMark.svelte';

	let { trace, large = false }: { trace?: GuideTrace; large?: boolean } = $props();

	const EACH = 1100;
	const ko = $derived(reading.lang === 'ko');
	const pages = $derived([...new Set((trace?.sources ?? []).map((s) => s.label))]);
	const step = $derived(trace?.steps.at(-1));
	/* For a screen reader the line is said once; the passing names are only for the eye. */
	const said = $derived(step ? (ko ? step.ko : step.en) : ko ? '찾아보는 중' : 'Looking');

	let n = $state(0);
	$effect(() => {
		if (pages.length < 2) return;
		const id = setInterval(() => (n += 1), EACH);
		return () => clearInterval(id);
	});
</script>

<p class="looking" class:large>
	<GuideMark lit size={large ? 11 : 9} />
	<span class="sr">{said}</span>
	{#if pages.length}
		<span class="verb" aria-hidden="true">{ko ? '펼친 쪽' : 'Reading'}</span>
		<span class="pages" aria-hidden="true">
			{#key n % pages.length}
				<span class="leaf">{pages[n % pages.length]}</span>
			{/key}
		</span>
	{:else}
		<span class="verb" aria-hidden="true">{said}</span>
	{/if}
</p>

<style>
	.looking {
		display: flex;
		align-items: baseline;
		gap: 0.6rem;
		min-width: 0;
		margin: 0.2rem 0 0 0.2rem;
		font-family: var(--guide-voice);
		font-size: 1rem;
		color: var(--guide-quiet);
	}

	.large {
		font-size: 1.16rem;
	}

	.pages {
		display: grid;
		min-width: 0;
		flex: 1;
		color: var(--guide-cream);
	}

	.leaf {
		grid-area: 1 / 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		animation: leaf 1100ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	/* Each name rises, is read, and sinks as the next comes. */
	@keyframes leaf {
		0% {
			opacity: 0;
			transform: translateY(0.55em);
		}
		30%,
		78% {
			opacity: 1;
			transform: none;
		}
		100% {
			opacity: 0.25;
			transform: translateY(-0.3em);
		}
	}

	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	@media (prefers-reduced-motion: reduce) {
		.leaf {
			animation: none;
		}
	}
</style>
