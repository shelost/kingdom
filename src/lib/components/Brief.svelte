<script lang="ts">
	/**
	 * Long wiki prose, cut to its first sentences until the reader asks for the rest.
	 * Heewon (2026-12-16): profiles were far too long; the opening is enough by default.
	 */
	import WikiText from './WikiText.svelte';
	import { briefOf } from '$lib/brief';

	let {
		text,
		selfId,
		onOpen,
		limit = 240,
		ko = false
	}: {
		text: string;
		selfId?: string;
		/** Without it the text is plain (no wiki links). */
		onOpen?: (id: string) => void;
		/** Characters to aim for before cutting at a sentence. */
		limit?: number;
		ko?: boolean;
	} = $props();

	let openFor = $state<string | null>(null);
	let open = $derived(openFor === text);
	let short = $derived(briefOf(text, limit));
	let shown = $derived(open || short == null ? text : short);
</script>

{#if onOpen}<WikiText text={shown} {selfId} {onOpen} />{:else}{shown}{/if}{#if short != null}
	<button type="button" class="brief-more" onclick={() => (openFor = open ? null : text)}
		>{open ? (ko ? '접기' : 'Less') : ko ? '더 보기' : 'More'}</button
	>{/if}

<style>
	.brief-more {
		display: inline;
		margin-left: 0.35em;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		font-size: 0.85em;
		color: var(--fg-dim);
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
		&:hover {
			color: var(--fg);
		}
	}
</style>
