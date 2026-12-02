<script lang="ts">
	import { resolve } from '$app/paths';
	import EventsDocument from '$lib/components/EventsDocument.svelte';
	import WikiPeek from '$lib/components/WikiPeek.svelte';
	import { BATTLES } from '$lib/events';
	import { reading } from '$lib/readingState.svelte';

	let ko = $derived(reading.lang === 'ko');
	let selectedId = $state<string | null>(null);
	let expanded = $state(false);
</script>

<svelte:head>
	<title>{ko ? '전쟁' : 'Events'}</title>
</svelte:head>

<main class="events">
	<header>
		<h1>{ko ? '전쟁' : 'Events'}</h1>
		<p>
			{ko
				? '삼국에서 나당전쟁까지, 전선별로 적힌 공세. 같은 기록이 위키의 사건 선반이다.'
				: 'The offensives from the Three Kingdoms through the Silla–Tang War, written by front. The same record is the Events shelf.'}
		</p>
		<p class="aside">
			<a href={resolve('/wiki?type=event' as '/wiki')}>{ko ? '위키에서 분류·연대순으로 보기' : 'Sort them by war or by year in the wiki'}</a>
			· {BATTLES.length}
		</p>
	</header>
	<EventsDocument sort="year" onOpen={(id) => (selectedId = id)} />
</main>

<WikiPeek
	{selectedId}
	{expanded}
	onBack={() => {
		expanded = false;
		selectedId = null;
	}}
	onOpen={(id) => (selectedId = id)}
	onExpand={() => (expanded = true)}
	onCollapse={() => (expanded = false)}
/>

<style>
	.events {
		max-width: 46rem;
		margin: 0 auto;
		padding: 2.5rem 1.25rem 5rem;
	}

	header h1 {
		margin: 0 0 0.4rem;
		font-size: 2rem;
		font-weight: 600;
	}

	header p { margin: 0.35rem 0; line-height: 1.5; }

	.aside { color: var(--fg-faint, #8a847c); }

	.aside a { color: inherit; text-decoration: none; }
</style>
