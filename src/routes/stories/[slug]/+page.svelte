<script lang="ts">
	import StoryOutline from '$lib/components/StoryOutline.svelte';
	import StorySaga from '$lib/components/StorySaga.svelte';
	import { plateTab } from '$lib/readingState.svelte';

	let { data } = $props();
	const story = $derived(data.saga ?? data.outline);
</script>

<svelte:head>
	<title>{plateTab(story.title, story.ko)} · {plateTab('Stories', '이야기')} · {plateTab('King for All', '삼한왕검')}</title>
	<meta name="description" content={data.saga ? plateTab(data.saga.line, data.saga.lineKo) : data.outline.logline} />
</svelte:head>

{#if data.saga}
	<StorySaga saga={data.saga} />
{:else}
	<StoryOutline outline={data.outline} of={data.of} maps={data.maps} />
{/if}
