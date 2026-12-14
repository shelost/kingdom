<script lang="ts">
	import { resolve } from '$app/paths';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { reading } from '$lib/readingState.svelte';
	import { byId } from '$lib/people';
	import { wikiIdQuery } from '$lib/lifeArcView';
	import { CONCEPT_ART, CONCEPT_KINDS, CONCEPT_LIKES, conceptSrc, type ConceptArt, type ConceptKind } from '$lib/concept';

	type Tab = 'all' | ConceptKind;

	let tab = $state<Tab>('all');
	let open = $state<ConceptArt | null>(null);
	let dialog = $state<HTMLDialogElement | null>(null);
	const ko = $derived(reading.lang === 'ko');

	const shown = $derived(tab === 'all' ? CONCEPT_ART : CONCEPT_ART.filter((a) => a.kind === tab));
	const countOf = (k: ConceptKind) => CONCEPT_ART.filter((a) => a.kind === k).length;

	const titleOf = (a: ConceptArt) => (ko && a.ko ? a.ko : a.title);
	function personOf(a: ConceptArt) {
		const p = a.person ? byId.get(a.person) : undefined;
		return p ? (ko ? p.korean : p.name) : null;
	}

	function show(a: ConceptArt) {
		open = a;
		dialog?.showModal();
	}

	function step(by: number) {
		if (!open) return;
		const i = shown.indexOf(open);
		open = shown[(i + by + shown.length) % shown.length];
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowRight') step(1);
		else if (e.key === 'ArrowLeft') step(-1);
	}
</script>

<svelte:head>
	<title>{ko ? '콘셉트 아트' : 'Concept'} · King for All</title>
	<meta
		name="description"
		content={ko
			? '미드저니로 그린 콘셉트 아트. 인물과 장면의 밑그림.'
			: 'Concept art made in Midjourney: studies of the characters and scenes.'}
	/>
</svelte:head>

<main class="concept">
	<SiteNavSpace />

	<header class="head">
		<h1>{ko ? '콘셉트 아트' : 'Concept'}</h1>
		<p class="lede">
			{ko
				? '미드저니로 그린 밑그림 가운데 고른 것들. 이야기의 정식 그림이 아니라, 인물과 장면을 찾아 가는 습작이다.'
				: 'Picks from the studies made in Midjourney. These are sketches toward the characters and scenes, not the story’s finished stills.'}
		</p>

		{#if CONCEPT_ART.length}
			<div class="tabs" role="tablist">
				<button type="button" role="tab" aria-selected={tab === 'all'} onclick={() => (tab = 'all')}>
					{ko ? '전체' : 'All'} <span class="n">{CONCEPT_ART.length}</span>
				</button>
				{#each CONCEPT_KINDS as k (k.id)}
					<button type="button" role="tab" aria-selected={tab === k.id} onclick={() => (tab = k.id)}>
						{ko ? k.ko : k.en} <span class="n">{countOf(k.id)}</span>
					</button>
				{/each}
			</div>
		{/if}
	</header>

	{#if CONCEPT_ART.length}
		<section class="likes">
			<h2>{ko ? '내가 좋아하는 것' : 'What I like'}</h2>
			<ul>
				{#each CONCEPT_LIKES as l (l.en)}
					<li>{ko ? l.ko : l.en}</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if !CONCEPT_ART.length}
		<section class="empty">
			<p>{ko ? '아직 걸린 그림이 없다. 고른 그림이 곧 여기 걸린다.' : 'Nothing is hung here yet. The starred pieces are on their way.'}</p>
			<div class="ghosts" aria-hidden="true">
				{#each [1.25, 0.8, 1, 0.7] as r, i (i)}
					<span style:aspect-ratio={1 / r}></span>
				{/each}
			</div>
		</section>
	{:else if !shown.length}
		<p class="none">{ko ? '이 갈래에는 아직 그림이 없다.' : 'Nothing under this heading yet.'}</p>
	{:else}
		<ul class="grid">
			{#each shown as a (a.id)}
				{@const src = conceptSrc(a)}
				<li>
					<button type="button" class="tile" onclick={() => show(a)}>
						{#if src}
							<img {src} alt={titleOf(a)} loading="lazy" decoding="async" style:aspect-ratio={a.ratio} />
						{:else}
							<span class="missing" style:aspect-ratio={a.ratio ?? 0.8}></span>
						{/if}
						<span class="cap">
							<span class="title">{titleOf(a)}</span>
							<span class="subject">{a.subject}</span>
						</span>
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</main>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog
	bind:this={dialog}
	class="viewer"
	onclose={() => (open = null)}
	onclick={(e) => e.target === dialog && dialog?.close()}
	{onkeydown}
>
	{#if open}
		{@const src = conceptSrc(open)}
		<figure>
			{#if src}<img {src} alt={titleOf(open)} />{/if}
			<figcaption>
				<span class="title">{titleOf(open)}</span>
				<span class="subject">{open.subject}</span>
				{#if personOf(open)}
					<a class="subject" href={`${resolve('/wiki')}?${wikiIdQuery(open.person!)}`}>{personOf(open)}</a>
				{/if}
				<span class="made">Midjourney</span>
			</figcaption>
		</figure>
		<button type="button" class="close" aria-label={ko ? '닫기' : 'Close'} onclick={() => dialog?.close()}>
			<span class="material-symbols-outlined" aria-hidden="true">close</span>
		</button>
	{/if}
</dialog>

<style>
	.concept {
		min-height: 100dvh;
		padding: 0 clamp(1rem, 3vw, 2.5rem) 6rem;
	}

	.head {
		max-width: 44rem;
	}

	h1 {
		margin: 3rem 0 0.6rem;
		font-family: var(--serif);
		font-size: clamp(2rem, 4vw, 2.6rem);
		font-weight: 500;
		line-height: 1.05;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
	}

	.lede {
		margin: 0;
		font-family: var(--serif);
		font-size: 1.05rem;
		line-height: 1.55;
		color: var(--fg-dim);
	}

	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin-top: 1.5rem;
	}

	.tabs button {
		padding: 0.35rem 0.8rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-pill);
		background: none;
		color: var(--fg-dim);
		font-family: var(--ui);
		font-size: 0.8rem;
		cursor: pointer;
	}

	.tabs button[aria-selected='true'] {
		border-color: var(--fg-strong);
		color: var(--fg-strong);
	}

	.tabs .n {
		margin-left: 0.25rem;
		opacity: 0.6;
		font-variant-numeric: tabular-nums;
	}

	.likes {
		max-width: 44rem;
		margin-top: 2rem;
	}

	.likes h2 {
		margin: 0 0 0.5rem;
		font-family: var(--ui);
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}

	.likes ul {
		margin: 0;
		padding-left: 1.1rem;
		font-family: var(--serif);
		font-size: 0.98rem;
		line-height: 1.55;
		color: var(--fg);
	}

	.grid {
		columns: 4 16rem;
		column-gap: 1rem;
		margin: 2rem 0 0;
		padding: 0;
		list-style: none;
	}

	.grid li {
		break-inside: avoid;
		margin-bottom: 1rem;
	}

	.tile {
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		text-align: left;
		cursor: zoom-in;
	}

	.tile img,
	.missing {
		display: block;
		width: 100%;
		height: auto;
		border-radius: 6px;
		background: color-mix(in srgb, var(--fg-dim) 12%, transparent);
	}

	.cap {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		padding: 0.5rem 0.1rem 0;
	}

	.title {
		font-family: var(--serif);
		font-size: 0.98rem;
		color: var(--fg-strong);
	}

	.subject,
	.made {
		font-family: var(--ui);
		font-size: 0.76rem;
		color: var(--fg-dim);
	}

	.empty,
	.none {
		margin-top: 2.5rem;
	}

	.ghosts {
		columns: 4 9rem;
		column-gap: 1rem;
		max-width: 44rem;
		margin-top: 1.5rem;
	}

	.ghosts span {
		display: block;
		break-inside: avoid;
		margin-bottom: 1rem;
		border: 1px dashed var(--hairline);
		border-radius: 6px;
	}

	.empty p,
	.none {
		margin: 0;
		font-family: var(--serif);
		color: var(--fg-dim);
	}

	.viewer {
		max-width: 100vw;
		max-height: 100dvh;
		width: 100vw;
		height: 100dvh;
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
	}

	.viewer::backdrop {
		background: rgb(0 0 0 / 0.88);
	}

	.viewer[open] {
		display: grid;
		place-items: center;
	}

	.viewer figure {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
		margin: 0;
		padding: 1rem;
	}

	.viewer img {
		max-width: min(94vw, 110rem);
		max-height: calc(100dvh - 7rem);
		border-radius: 4px;
	}

	.viewer figcaption {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: center;
		gap: 0.25rem 0.9rem;
	}

	.viewer .title {
		color: #f4f1ea;
	}

	.viewer .subject,
	.viewer .made {
		color: #b9b4a8;
	}

	.close {
		position: fixed;
		top: 1rem;
		right: 1rem;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border: 0;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.12);
		color: #f4f1ea;
		cursor: pointer;
	}
</style>
