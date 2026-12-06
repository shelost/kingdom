<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { searchBrain } from '$lib/brain';
	import { koChrome } from '$lib/uiLang';

	let { data } = $props();

	let ko = $derived(koChrome());
	let query = $state('');
	let article = $state<HTMLElement>();

	const selectedId = $derived(page.url.searchParams.get('note'));
	const selected = $derived(data.notes.find((n) => n.id === selectedId) ?? null);
	const shown = $derived(selected ?? data.intro);
	const hits = $derived(query.trim() ? searchBrain({ intro: null, folders: [], notes: data.notes }, query) : null);
	const folderLabel = (id: string) => data.folders.find((f) => f.id === id);

	const hrefOf = (id: string) => resolve(`/brain?note=${encodeURIComponent(id)}`);

	// on a phone the note sits under the list: bring it up when one is picked
	$effect(() => {
		void selectedId;
		if (!article || !matchMedia('(max-width: 860px)').matches) return;
		if (article.getBoundingClientRect().top > innerHeight * 0.6) article.scrollIntoView({ block: 'start' });
	});
</script>

<svelte:head>
	<title>Brain · King for All</title>
	<meta name="description" content="What the project must not forget: the rules of dress, colour and meaning that run between files, kept as notes for readers and for the next agent." />
</svelte:head>

<div class="brain">
	<SiteNavSpace />

	<header class="top">
		<h1>Brain <span class="ko">기억</span></h1>
		<p class="lede">
			{ko ? '이 이야기가 잊지 말아야 할 것들. 읽는 사람도, 다음에 오는 에이전트도 같은 글을 읽는다.' : 'What this project must not forget. Readers and the next agent read the same notes.'}
		</p>
	</header>

	<div class="shell">
		<nav class="list" aria-label={ko ? '글 목록' : 'Notes'}>
			<label class="search">
				<span class="sr">{ko ? '검색' : 'Search the brain'}</span>
				<input type="search" bind:value={query} placeholder={ko ? '검색' : 'Search'} autocomplete="off" spellcheck="false" />
			</label>

			{#if hits}
				{#if hits.length}
					<ul>
						{#each hits as note (note.id)}
							<li>
								<a href={hrefOf(note.id)} data-sveltekit-noscroll aria-current={note.id === selected?.id ? 'page' : undefined}>
									<span class="name">{note.title}</span>
									<span class="eyebrow">{folderLabel(note.folder)?.label ?? note.folder}</span>
								</a>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="none">{ko ? '찾는 글이 없습니다.' : 'No note says that.'}</p>
				{/if}
			{:else}
				{#if data.intro}
					<a class="home" href={resolve('/brain')} data-sveltekit-noscroll aria-current={selected ? undefined : 'page'}>{ko ? '이 기억에 대하여' : 'About the brain'}</a>
				{/if}
				{#each data.folders as folder (folder.id)}
					<section>
						<h2>{folder.label}{#if folder.korean}<span class="ko">{folder.korean}</span>{/if}</h2>
						<ul>
							{#each folder.notes as note (note.id)}
								<li>
									<a href={hrefOf(note.id)} data-sveltekit-noscroll aria-current={note.id === selected?.id ? 'page' : undefined}>
										<span class="name">{note.title}</span>
										{#if note.eyebrow}<span class="eyebrow">{note.eyebrow}</span>{/if}
									</a>
								</li>
							{/each}
						</ul>
					</section>
				{/each}
			{/if}
		</nav>

		<article class="note" bind:this={article} aria-live="polite">
			{#if shown}
				{#if selected}
					<p class="crumb">{folderLabel(selected.folder)?.label ?? selected.folder}</p>
					<h2 class="title">{selected.title}{#if selected.korean}<span class="ko">{selected.korean}</span>{/if}</h2>
					{#if selected.eyebrow}<p class="sub">{selected.eyebrow}</p>{/if}
				{:else}
					<h2 class="title">{shown.title}{#if shown.korean}<span class="ko">{shown.korean}</span>{/if}</h2>
				{/if}
				<div class="prose">{@html shown.html}</div>
			{:else}
				<p class="none">{ko ? '아직 글이 없습니다.' : 'No notes yet. Add one under docs/brain/.'}</p>
			{/if}
		</article>
	</div>
</div>

<style lang="scss">
	.brain {
		min-height: 100dvh;
		padding: 0 max(1rem, env(safe-area-inset-right, 0px) + 1rem) calc(5rem + var(--tabbar-space, 0px)) max(1rem, env(safe-area-inset-left, 0px) + 1rem);
		color: var(--fg);
	}

	.top,
	.shell {
		max-width: 72rem;
		margin-inline: auto;
	}

	h1 {
		margin: 2.5rem 0 0.6rem;
		font-family: var(--serif);
		font-size: clamp(2rem, 4vw, 2.8rem);
		font-weight: 500;
		line-height: 1.05;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
	}

	.ko {
		margin-left: 0.5em;
		font-size: 0.55em;
		font-weight: 400;
		color: var(--fg-faint);
	}

	.lede {
		margin: 0 0 2rem;
		max-width: 42rem;
		font-size: 1.05rem;
		line-height: 1.55;
		color: var(--fg-dim);
	}

	.shell {
		display: grid;
		grid-template-columns: minmax(14rem, 19rem) minmax(0, 1fr);
		gap: 2.5rem;
		align-items: start;
	}

	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* ------------------------------------------------ the list */

	.list {
		position: sticky;
		top: 4.5rem;
		max-height: calc(100dvh - 6rem);
		overflow-y: auto;
		padding-right: 0.25rem;
		font-family: var(--ui);
		letter-spacing: var(--tracking-ui);
		line-height: var(--leading-ui);
	}

	.search input {
		width: 100%;
		box-sizing: border-box;
		margin-bottom: 1rem;
		padding: 0.55rem 0.85rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: var(--panel);
		color: var(--fg);
		font: inherit;
		font-size: 0.88rem;
		&::placeholder {
			color: var(--fg-faint);
		}
		&:focus-visible {
			outline: 2px solid color-mix(in srgb, var(--gold) 55%, transparent);
			outline-offset: 1px;
		}
	}

	.list h2 {
		margin: 1.4rem 0 0.4rem;
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: var(--gold);
		& .ko {
			margin-left: 0.6em;
			font-size: 1em;
			letter-spacing: 0.04em;
			text-transform: none;
		}
	}

	.list ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.list a {
		display: grid;
		gap: 0.1rem;
		padding: 0.5rem 0.7rem;
		border-radius: 10px;
		color: var(--fg-dim);
		text-decoration: none;
		transition: background var(--duration-fast) var(--ease), color var(--duration-fast) var(--ease);
		&:hover,
		&:focus-visible {
			background: color-mix(in srgb, var(--fg) 7%, transparent);
			color: var(--fg-strong);
			outline: none;
		}
		&[aria-current='page'] {
			background: color-mix(in srgb, var(--fg) 10%, transparent);
			color: var(--fg-strong);
		}
	}

	.home {
		font-size: 0.88rem;
		font-weight: 600;
	}

	.name {
		font-size: 0.9rem;
		font-weight: 600;
	}

	.eyebrow {
		font-size: 0.74rem;
		color: var(--fg-faint);
	}

	.none {
		margin: 0.5rem 0.7rem;
		font-size: 0.9rem;
		color: var(--fg-faint);
	}

	/* ------------------------------------------------ the note */

	.note {
		min-width: 0;
		max-width: 44rem;
	}

	.crumb {
		margin: 0 0 0.5rem;
		font-family: var(--ui);
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: var(--gold);
	}

	.title {
		margin: 0 0 0.4rem;
		font-family: var(--serif);
		font-size: clamp(1.6rem, 3vw, 2.1rem);
		font-weight: 500;
		line-height: 1.15;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
	}

	.sub {
		margin: 0 0 1.5rem;
		font-size: 1.02rem;
		color: var(--fg-dim);
	}

	.prose {
		margin-top: 1.4rem;
		font-size: 1rem;
		line-height: 1.65;
		& :global(p),
		& :global(ul),
		& :global(ol),
		& :global(table),
		& :global(blockquote),
		& :global(pre) {
			margin: 0 0 1rem;
		}
		& :global(h2) {
			margin: 2.2rem 0 0.6rem;
			padding-top: 1.4rem;
			border-top: 1px solid var(--hairline);
			font-family: var(--serif);
			font-size: 1.3rem;
			font-weight: 500;
			color: var(--fg-strong);
		}
		& :global(h3) {
			margin: 1.6rem 0 0.4rem;
			font-size: 1.05rem;
			color: var(--fg-strong);
		}
		& :global(strong) {
			color: var(--fg-strong);
		}
		& :global(li) {
			margin-bottom: 0.35rem;
		}
		& :global(a) {
			color: var(--gold);
			text-underline-offset: 0.18em;
		}
		& :global(code) {
			padding: 0.08em 0.35em;
			border-radius: 5px;
			background: var(--panel-sunken);
			font-size: 0.88em;
		}
		& :global(pre) {
			padding: 0.8rem 1rem;
			overflow-x: auto;
			border-radius: 10px;
			background: var(--panel-sunken);
		}
		& :global(pre code) {
			padding: 0;
			background: none;
		}
		& :global(blockquote) {
			padding-left: 1rem;
			border-left: 3px solid var(--gold);
			color: var(--fg-dim);
		}
		& :global(table) {
			display: block;
			width: max-content;
			max-width: 100%;
			overflow-x: auto;
			border-collapse: collapse;
			font-size: 0.92rem;
		}
		& :global(th),
		& :global(td) {
			padding: 0.5rem 0.8rem;
			border-bottom: 1px solid var(--hairline);
			text-align: left;
			vertical-align: top;
		}
		& :global(th) {
			font-size: 0.72rem;
			letter-spacing: 0.1em;
			text-transform: uppercase;
			color: var(--fg-faint);
		}
	}

	@media (max-width: 860px) {
		.shell {
			grid-template-columns: minmax(0, 1fr);
			gap: 1.5rem;
		}
		.list {
			position: static;
			max-height: none;
			padding-right: 0;
		}
	}
</style>
