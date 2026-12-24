<script lang="ts">
	/**
	 * A line of Kingdom of the Lord: each original name with the English name small under it,
	 * the first time it comes up in the passage. `before` is what the reader has already
	 * read in the same passage. Data: `$lib/kings/names`.
	 */
	import { markNames } from '$lib/kings/names';

	let { text, before = [] }: { text: string; before?: string[] } = $props();
</script>

{#each markNames(text, before) as p, i (i)}{#if p.who && p.small}<ruby>{p.text}<rt>{p.who.en}</rt></ruby>{:else if p.who}<span
			title={p.who.en}>{p.text}</span
		>{:else}{p.text}{/if}{/each}

<style>
	ruby {
		-webkit-ruby-position: after;
		ruby-position: under;
		ruby-align: center;
	}
	rt {
		font-family: var(--ui);
		font-size: 0.62em;
		font-style: normal;
		font-weight: 400;
		line-height: 1.1;
		letter-spacing: 0;
		text-transform: none;
		color: var(--fg-faint);
	}
</style>
