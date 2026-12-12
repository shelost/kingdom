<script lang="ts">
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import DocumentChart from './DocumentChart.svelte';

	let { data } = $props();

	const chapters = $derived(data.toc.filter((t) => t.level === 2));
	const minutes = $derived(Math.round(data.words / 230));
	let current = $state('');
	let article = $state<HTMLElement>();

	// the chapter being read (the last one whose heading has passed the top) is marked in the contents
	$effect(() => {
		if (!article) return;
		const heads = [...article.querySelectorAll<HTMLElement>('h2[id]')];
		let frame = 0;
		const mark = () => {
			frame = 0;
			let id = '';
			for (const h of heads) {
				if (h.getBoundingClientRect().top > innerHeight * 0.25) break;
				id = h.id;
			}
			current = id;
		};
		const onScroll = () => (frame ||= requestAnimationFrame(mark));
		mark();
		addEventListener('scroll', onScroll, { passive: true });
		return () => {
			removeEventListener('scroll', onScroll);
			cancelAnimationFrame(frame);
		};
	});
</script>

<svelte:head>
	<title>A Mythology for Korea · King for All</title>
	<meta
		name="description"
		content="A long essay, in the form of a thesis, on King for All: its aims, models, sources, cosmos, pantheon, ages, cast, visual canon, form and Christian frame, and how it was made."
	/>
</svelte:head>

<div class="document">
	<SiteNavSpace />

	<header class="top">
		<p class="kicker">King for All · 삼한왕검</p>
		<h1>A Mythology for Korea</h1>
		<p class="lede">On building a national myth as one living universe: chronicle, wiki, image, world and play</p>
		<p class="meta">Heewon · 9 December 2026 · about {data.words.toLocaleString('en-US')} words, {minutes} minutes</p>
	</header>

	<div class="shell">
		<nav class="toc" aria-label="Contents">
			<p class="toc-head">Contents</p>
			<ol>
				{#each chapters as c (c.id)}
					<li>
						<a href="#{c.id}" aria-current={c.id === current ? 'location' : undefined}>{c.title}</a>
					</li>
				{/each}
			</ol>
		</nav>

		<article class="prose" bind:this={article}>
			{#each data.parts as part, i (i)}
				{#if part.kind === 'html'}
					{@html part.html}
				{:else}
					<DocumentChart chart={part.chart} />
				{/if}
			{/each}
		</article>
	</div>
</div>

<style lang="scss">
	.document {
		min-height: 100dvh;
		padding: 0 max(1rem, env(safe-area-inset-right, 0px) + 1rem) calc(5rem + var(--tabbar-space, 0px)) max(1rem, env(safe-area-inset-left, 0px) + 1rem);
		color: var(--fg);
	}

	.top,
	.shell {
		max-width: 72rem;
		margin-inline: auto;
	}

	.top {
		padding: 2.5rem 0 2rem;
		border-bottom: 1px solid var(--hairline);
		margin-bottom: 2rem;
	}

	.kicker,
	.toc-head {
		margin: 0 0 0.6rem;
		font-family: var(--ui);
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: var(--gold);
	}

	h1 {
		margin: 0 0 0.7rem;
		font-family: var(--serif);
		font-size: clamp(2.2rem, 5vw, 3.4rem);
		font-weight: 500;
		line-height: 1.05;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
	}

	.lede {
		margin: 0 0 1rem;
		max-width: 44rem;
		font-family: var(--serif);
		font-size: 1.2rem;
		font-style: italic;
		line-height: 1.45;
		color: var(--fg-dim);
	}

	.meta {
		margin: 0;
		font-family: var(--ui);
		font-size: 0.85rem;
		color: var(--fg-faint);
	}

	.shell {
		display: grid;
		grid-template-columns: minmax(13rem, 17rem) minmax(0, 1fr);
		gap: 3rem;
		align-items: start;
	}

	/* ------------------------------------------------ contents */

	.toc {
		position: sticky;
		top: 4.5rem;
		max-height: calc(100dvh - 6rem);
		overflow-y: auto;
		font-family: var(--ui);
		letter-spacing: var(--tracking-ui);
		line-height: var(--leading-ui);
	}

	.toc ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.toc a {
		display: block;
		padding: 0.38rem 0.7rem;
		border-radius: 8px;
		font-size: 0.84rem;
		color: var(--fg-dim);
		text-decoration: none;
		transition: background var(--duration-fast) var(--ease), color var(--duration-fast) var(--ease);
		&:hover,
		&:focus-visible {
			background: color-mix(in srgb, var(--fg) 7%, transparent);
			color: var(--fg-strong);
			outline: none;
		}
		&[aria-current='location'] {
			background: color-mix(in srgb, var(--fg) 10%, transparent);
			color: var(--fg-strong);
		}
	}

	/* ------------------------------------------------ the text */

	.prose {
		min-width: 0;
		max-width: 46rem;
		font-family: var(--serif);
		font-size: 1.08rem;
		line-height: 1.7;
		& :global(p),
		& :global(ul),
		& :global(ol),
		& :global(table),
		& :global(blockquote) {
			margin: 0 0 1.1rem;
		}
		& :global(h2) {
			margin: 3rem 0 0.8rem;
			padding-top: 1.6rem;
			border-top: 1px solid var(--hairline);
			font-size: clamp(1.5rem, 3vw, 1.9rem);
			font-weight: 500;
			line-height: 1.2;
			letter-spacing: var(--tracking-display);
			color: var(--fg-strong);
			scroll-margin-top: 4.5rem;
		}
		& :global(h2:first-child) {
			margin-top: 0;
			padding-top: 0;
			border-top: 0;
		}
		& :global(h3) {
			margin: 2rem 0 0.5rem;
			font-family: var(--ui);
			font-size: 1.02rem;
			font-weight: 650;
			color: var(--fg-strong);
			scroll-margin-top: 4.5rem;
		}
		& :global(strong) {
			color: var(--fg-strong);
		}
		& :global(li) {
			margin-bottom: 0.4rem;
		}
		& :global(a) {
			color: var(--gold);
			text-underline-offset: 0.18em;
		}
		& :global(code) {
			padding: 0.08em 0.35em;
			border-radius: 5px;
			background: var(--panel-sunken);
			font-family: var(--mono, ui-monospace, monospace);
			font-size: 0.82em;
		}
		& :global(blockquote) {
			padding-left: 1.1rem;
			border-left: 3px solid var(--gold);
			font-style: italic;
			color: var(--fg-dim);
		}
		& :global(table) {
			display: block;
			width: max-content;
			max-width: 100%;
			overflow-x: auto;
			border-collapse: collapse;
			font-family: var(--ui);
			font-size: 0.86rem;
			line-height: 1.45;
		}
		& :global(th),
		& :global(td) {
			padding: 0.5rem 0.75rem;
			border-bottom: 1px solid var(--hairline);
			text-align: left;
			vertical-align: top;
		}
		& :global(th) {
			font-size: 0.7rem;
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
		.toc {
			position: static;
			max-height: none;
		}
	}
</style>
