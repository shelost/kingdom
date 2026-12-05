<script lang="ts">
	import { reading } from '$lib/readingState.svelte';
	import { dialogueUi } from '$lib/dialogueUi.svelte';
	import type { Say } from '$lib/comicSay';
	import { hash } from '$lib/tweet';

	/**
	 * Comic mode: the speaker's line in a white balloon over a still. Place it
	 * inside a positioned frame. `say` overrides the line read for `id`.
	 */
	let { id, say: own, preview = false }: { id: string; say?: Say | false; preview?: boolean } = $props();

	/**
	 * The line the script gives this still. Finding it reads the whole script (`$lib/comicSay`), so
	 * it is fetched only where a balloon will show: comic mode, on a still with no line of its own.
	 * Every page that can show a still mounts this component; most never need the script for it.
	 */
	let found = $state.raw<Say | undefined>();
	const comic = $derived(dialogueUi.style === 'comic' || dialogueUi.style === 'hybrid');

	$effect(() => {
		const slot = id;
		if (!comic || own === false || (own && typeof own === 'object')) return;
		let live = true;
		void import('$lib/comicSay').then((m) => {
			if (live) found = m.sayOf(slot);
		});
		return () => {
			live = false;
		};
	});

	const say = $derived(own === false ? undefined : own && typeof own === 'object' ? own : found);
	const on = $derived(
		!!say && (comic || (preview && !!own && typeof own === 'object'))
	);
	const ko = $derived(reading.lang === 'ko');
	const text = $derived(ko ? say?.ko : say?.en);
</script>

{#if on && text}
	<p class="balloon surface" class:right={hash(id) % 2 === 1} lang={ko ? 'ko' : 'en'}>{text}</p>
{/if}

<style lang="scss">
	.balloon {
		position: absolute;
		top: auto;
		bottom: 6%;
		left: 5%;
		z-index: 2;
		max-width: min(55%, 18rem);
		margin: 0;
		padding: 0.45rem 0.8rem 0.5rem;
		font-family: var(--sans);
		font-size: 0.8rem;
		font-weight: 600;
		line-height: 1.3;
		letter-spacing: 0;
		color: var(--fg-strong);
		/* Liquid glass, tinted up so the line reads over a busy still. */
		--glass-tint: 68%;
		border-radius: 0.9rem;
		pointer-events: none;
		&.right {
			left: auto;
			right: 5%;
		}
		&::after {
			/* The tail, pointing down toward the speaker. */
			content: '';
			position: absolute;
			top: 100%;
			left: 1.1rem;
			border: 0.45rem solid transparent;
			border-top-color: color-mix(in srgb, var(--bg) 68%, transparent);
			border-left-width: 0;
		}
		&.right::after {
			left: auto;
			right: 1.1rem;
			border-left-width: 0.45rem;
			border-right-width: 0;
		}
	}

	@media (max-width: 30rem) {
		.balloon {
			font-size: 0.7rem;
			max-width: 62%;
		}
	}
</style>
