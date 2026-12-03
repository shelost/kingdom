<script lang="ts">
	import { resolve } from '$app/paths';
	import GameShell from '$lib/games/ui/GameShell.svelte';
	import { gameById } from '$lib/games/catalog';
	import { reading } from '$lib/readingState.svelte';

	let { data } = $props();
	const meta = $derived(gameById(data.id)!);
	const ko = $derived(reading.lang === 'ko');
</script>

<svelte:head>
	<title>{ko ? meta.ko : meta.en} · King for All</title>
	<meta name="description" content={ko ? meta.blurb.ko : meta.blurb.en} />
</svelte:head>

{#key meta.id}
	{#if meta.status === 'ready' && meta.load}
		<GameShell {meta} params={data.params} />
	{:else}
		<main class="soon">
			<h1>{ko ? meta.ko : meta.en}</h1>
			<p>{ko ? '아직 만드는 중입니다.' : 'Still being built.'}</p>
			<a href={resolve('/games')}>{ko ? '모든 놀이' : 'All games'}</a>
		</main>
	{/if}
{/key}

<style lang="scss">
	.soon {
		display: grid;
		place-content: center;
		gap: 0.6rem;
		min-height: 100dvh;
		text-align: center;
		font-family: var(--ui, system-ui, sans-serif);
		h1 {
			margin: 0;
		}
		p {
			margin: 0;
			opacity: 0.7;
		}
	}
</style>
