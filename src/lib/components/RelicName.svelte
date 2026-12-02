<script lang="ts">
	/** One piece of a relic plate: the object, or the lighter possessor. */
	interface Span {
		text: string;
		/** The "of Z" clause, or the Korean possessor stem. Drawn like a surname. */
		light?: boolean;
	}

	let {
		spans,
		spaced = false,
		lang
	}: {
		spans: Span[];
		/** English puts a space before "of …". Korean and hanja touch. */
		spaced?: boolean;
		lang?: string;
	} = $props();
</script>

<span class={['relic-name', { spaced }]} {lang}>
	{#each spans as span, i (i)}
		<span class={{ light: span.light }}>{span.text}</span>
	{/each}
</span>

<style>
	.relic-name {
		font-weight: 750;
	}
	.spaced span + span::before {
		content: ' ';
	}
	.light {
		font-weight: 500;
		opacity: 0.72;
	}
</style>
