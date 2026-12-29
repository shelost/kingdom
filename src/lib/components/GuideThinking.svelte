<script lang="ts">
	/** One line while the guide looks things up: what she has open now. */
	import { reading } from '$lib/readingState.svelte';
	import type { GuideTrace } from '$lib/guideTypes';
	import GuideMark from '$lib/components/GuideMark.svelte';

	let { trace }: { trace?: GuideTrace } = $props();

	const ko = $derived(reading.lang === 'ko');
	const step = $derived(trace?.steps.at(-1));
</script>

<p class="looking">
	<GuideMark lit />
	<span>{step ? (ko ? step.ko : step.en) : ko ? '찾아보는 중' : 'Looking'}</span>
</p>

<style>
	.looking {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		min-width: 0;
		margin: 0.2rem 0 0 0.2rem;
		font-size: 0.86rem;
		color: var(--guide-soft);
	}

	span {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
