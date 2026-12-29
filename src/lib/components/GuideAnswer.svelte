<script lang="ts">
	/** One answer: what she is reading, then prose with its cards, then what she read and what to ask next. */
	import { untrack } from 'svelte';
	import { slide } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { reading } from '$lib/readingState.svelte';
	import { modelMarkdown } from '$lib/askMarkdown';
	import { guideRefs } from '$lib/guideRefs.svelte';
	import { GUIDE_LAYERS } from '$lib/guide';
	import { guidePlain, parseGuide } from '$lib/guideTypes';
	import type { AskMsg } from '$lib/storyAsk.svelte';
	import GuideThinking from '$lib/components/GuideThinking.svelte';
	/* The widgets draw from the whole cast and story; they load with the first answer
	   that has one, not with the corner button every page carries. */
	const widgetModule = () => import('$lib/components/GuideWidget.svelte');

	let {
		m,
		live = false,
		large = false,
		last = false,
		onask,
		onretry
	}: {
		m: AskMsg;
		live?: boolean;
		large?: boolean;
		/** The newest answer: it alone offers the next questions and another try. */
		last?: boolean;
		onask?: (q: string) => void;
		onretry: () => void;
	} = $props();

	const ko = $derived(reading.lang === 'ko');
	const waiting = $derived(live && !m.content.trim());
	const parsed = $derived(parseGuide(m.content, live));
	const lastText = $derived.by(() => {
		const s = parsed.segments;
		return s.length && s[s.length - 1].kind === 'text' ? s.length - 1 : -1;
	});
	const sources = $derived(m.trace?.sources ?? []);
	const shelves = $derived(
		(['chronicle', 'record'] as const)
			.map((layer) => ({ layer, list: sources.filter((s) => (s.layer === 'record' ? 'record' : 'chronicle') === layer) }))
			.filter((g) => g.list.length)
	);

	let showSources = $state(false);
	let copied = $state(false);

	$effect(() => {
		const trace = m.trace;
		untrack(() => guideRefs.absorb(trace));
	});

	async function copy() {
		try {
			await navigator.clipboard.writeText(guidePlain(m.content));
			copied = true;
			setTimeout(() => (copied = false), 1400);
		} catch {
			/* clipboard blocked */
		}
	}

	const outside = (url: string) => /^https?:/i.test(url);
</script>

<div class="answer" class:large>
	{#if waiting}
		<GuideThinking trace={m.trace} />
	{:else}
		<div class="flow">
			{#each parsed.segments as seg, i (i)}
				{#if seg.kind === 'text'}
					<div class="md" class:live={live && i === lastText}>
						<!-- eslint-disable-next-line svelte/no-at-html-tags -- modelMarkdown shows the model's raw HTML as text -->
						{@html modelMarkdown(seg.text)}
					</div>
				{:else}
					{#await widgetModule() then { default: GuideWidget }}
						{#if seg.kind === 'widget'}
							<GuideWidget widget={seg.widget} />
						{:else}
							<GuideWidget pending={seg.type ?? ''} />
						{/if}
					{/await}
				{/if}
			{/each}
		</div>

		{#if !live}
			{#if last && parsed.followups.length && onask}
				<ul class="next" aria-label={ko ? '이어서 묻기' : 'Ask next'}>
					{#each parsed.followups as q (q)}
						<li><button type="button" onclick={() => onask(q)}>{q}</button></li>
					{/each}
				</ul>
			{/if}

			<div class="acts">
				{#if sources.length}
					<button type="button" aria-expanded={showSources} onclick={() => (showSources = !showSources)}>
						{ko ? `읽은 자료 ${sources.length}개` : `${sources.length} ${sources.length === 1 ? 'source' : 'sources'} read`}
					</button>
				{/if}
				<button type="button" onclick={copy}>{copied ? (ko ? '복사됨' : 'Copied') : ko ? '복사' : 'Copy'}</button>
				{#if last}
					<button type="button" onclick={onretry}>{ko ? '다시 묻기' : 'Ask again'}</button>
				{/if}
			</div>

			{#if showSources}
				<div class="read" transition:slide={{ duration: 260, easing: cubicOut }}>
					{#each shelves as g (g.layer)}
						<div>
							<p>{ko ? GUIDE_LAYERS[g.layer].ko : GUIDE_LAYERS[g.layer].en}</p>
							<ul>
								{#each g.list as s (s.label + (s.url ?? ''))}
									<li>
										{#if s.url}
											<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- built on the server from our own pages, or an outside record -->
											<a href={s.url} {...outside(s.url) ? { target: '_blank', rel: 'noopener noreferrer' } : {}}>{s.label}</a>
										{:else}
											{s.label}
										{/if}
									</li>
								{/each}
							</ul>
						</div>
					{/each}
				</div>
			{/if}
		{/if}
	{/if}
</div>

<style lang="scss">
	.answer {
		width: 100%;
		min-width: 0;
	}

	.flow {
		font-size: 0.92rem;
		line-height: 1.6;
		color: var(--guide-cream);
		.large & {
			font-size: 1.06rem;
			line-height: 1.7;
		}
	}

	/* She speaks in the book's own type; the cards and buttons keep the site's. */
	.md {
		font-family: var(--guide-voice);
		font-size: 1.1em;
		text-wrap: pretty;
		& + & {
			margin-top: 0.7em;
		}
		:global(p),
		:global(ul),
		:global(ol),
		:global(blockquote),
		:global(table),
		:global(pre) {
			margin: 0 0 0.7em;
		}
		:global(> :last-child) {
			margin-bottom: 0;
		}
		:global(strong) {
			font-weight: 600;
		}
		:global(ul),
		:global(ol) {
			padding-left: 1.2em;
		}
		:global(li) {
			margin: 0.25em 0;
		}
		:global(li::marker) {
			color: var(--guide-quiet);
		}
		:global(a) {
			color: inherit;
			text-decoration-color: var(--guide-lamp);
			text-decoration-thickness: 1px;
			text-underline-offset: 0.2em;
			&:hover {
				color: var(--guide-lamp);
			}
		}
		:global(blockquote) {
			padding-left: 1em;
			border-left: 1px solid var(--guide-line);
			color: var(--guide-soft);
		}
		:global(h1),
		:global(h2),
		:global(h3) {
			margin: 0.9em 0 0.3em;
			font-size: 1.1em;
			font-weight: 600;
		}
		:global(code) {
			font-size: 0.85em;
		}
		:global(pre) {
			overflow: auto;
		}
		:global(table) {
			display: block;
			overflow-x: auto;
			border-collapse: collapse;
			font-size: 0.92em;
		}
		:global(th),
		:global(td) {
			padding: 0.35em 0.9em 0.35em 0;
			border-bottom: 1px solid var(--guide-line);
			text-align: left;
			vertical-align: top;
		}
	}

	.md.live :global(p:last-child)::after,
	.md.live :global(li:last-child)::after,
	.md.live:not(:has(p, li))::after {
		content: '';
		display: inline-block;
		width: 0.4em;
		height: 0.4em;
		margin-left: 0.35em;
		vertical-align: middle;
		border-radius: 50%;
		background: var(--guide-lamp);
		box-shadow: 0 0 10px 1px rgba(242, 165, 74, 0.5);
	}

	button {
		border: none;
		background: none;
		font: inherit;
		color: inherit;
		cursor: pointer;
	}

	.next {
		margin: 1.2rem 0 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--guide-line);
		li {
			border-bottom: 1px solid var(--guide-line);
		}
		button {
			width: 100%;
			padding: 0.7rem 0;
			font-size: 0.88rem;
			line-height: 1.4;
			text-align: left;
			color: var(--guide-soft);
			transition: color 0.15s ease;
			&:hover {
				color: var(--guide-cream);
			}
		}
		.large & {
			margin-top: 1.6rem;
			button {
				font-size: 0.95rem;
			}
		}
	}

	.acts {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.1rem;
		margin-top: 0.6rem;
		font-size: 0.78rem;
		color: var(--guide-quiet);
		button {
			padding: 0.35rem 0;
			&:hover,
			&[aria-expanded='true'] {
				color: var(--guide-cream);
			}
		}
	}

	.read {
		container-type: inline-size;
		display: grid;
		gap: 0.9rem 2rem;
		padding-top: 0.5rem;
		font-size: 0.82rem;
		line-height: 1.45;
		color: var(--guide-soft);
		p {
			margin: 0 0 0.3rem;
			color: var(--guide-quiet);
		}
		ul {
			margin: 0;
			padding: 0;
			list-style: none;
			columns: 2 14rem;
			column-gap: 2rem;
		}
		li {
			padding: 0.18rem 0;
			break-inside: avoid;
		}
		a {
			color: inherit;
			text-decoration-color: var(--guide-line);
			text-underline-offset: 0.2em;
			&:hover {
				color: var(--guide-cream);
				text-decoration-color: var(--guide-lamp);
			}
		}
	}
</style>
