<script lang="ts">
	/** One answer: what she is reading, then prose with its cards, then what she read and what to ask next. */
	import { untrack } from 'svelte';
	import { fade, fly, slide } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { reading } from '$lib/readingState.svelte';
	import { modelMarkdown } from '$lib/askMarkdown';
	import { guideRefs } from '$lib/guideRefs.svelte';
	import { GUIDE_LAYERS } from '$lib/guide';
	import { freshInk, spoken, stride, writtenSoFar } from '$lib/guideMotion';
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
		onask?: (q: string, from?: Element) => void;
		onretry: () => void;
	} = $props();

	const ko = $derived(reading.lang === 'ko');
	const parsed = $derived(parseGuide(m.content, live));

	/* What has arrived is written out at an even hand; an answer opened from before is simply there. */
	const total = $derived(spoken(parsed.segments));
	let hand = $state(untrack(() => (live ? 0 : Infinity)));
	const writing = $derived(live || hand < total);
	const shown = $derived(hand >= total ? parsed.segments : writtenSoFar(parsed.segments, hand));
	const waiting = $derived(writing && !shown.length);
	const lastText = $derived(shown.length && shown[shown.length - 1].kind === 'text' ? shown.length - 1 : -1);

	let root = $state<HTMLElement | undefined>();
	$effect(() => {
		if (!writing || !root) return;
		/* The corner panel keeps the same talk behind the page: nobody sees it, so it does not act it out. */
		if (root.closest('[inert]') || matchMedia('(prefers-reduced-motion: reduce)').matches) {
			hand = Infinity;
			return;
		}
		let then = performance.now();
		let frame = requestAnimationFrame(function write(now) {
			const behind = total - hand;
			if (behind > 0) hand = Math.min(total, hand + stride(behind, Math.min(64, now - then), !live));
			then = now;
			frame = requestAnimationFrame(write);
		});
		return () => cancelAnimationFrame(frame);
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

<div class="answer" class:large bind:this={root}>
	{#if waiting}
		<GuideThinking trace={m.trace} {large} />
	{:else}
		<div class="flow">
			{#each shown as seg, i (i)}
				{#if seg.kind === 'text'}
					<div class="md" class:live={writing && i === lastText} {@attach writing && i === lastText ? freshInk : undefined}>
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

		{#if !writing}
			{#if last && parsed.followups.length && onask}
				<ul class="next" aria-label={ko ? '이어서 묻기' : 'Ask next'}>
					{#each parsed.followups as q, i (q)}
						<li in:fly|global={{ y: 10, duration: 520, delay: 90 + i * 80, easing: cubicOut }}>
							<button type="button" onclick={(e) => onask(q, e.currentTarget.lastElementChild ?? undefined)}><i aria-hidden="true"></i><span>{q}</span></button>
						</li>
					{/each}
				</ul>
			{/if}

			<div class="acts" in:fade|global={{ duration: 400, delay: 380 }}>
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
		:global(:is(strong, em, li)) {
			color: inherit;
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
		box-shadow: 0 0 12px 2px rgba(242, 165, 74, 0.5);
		animation: guide-breathe 1.4s ease-in-out infinite;
	}

	button {
		border: none;
		background: none;
		font: inherit;
		color: inherit;
		cursor: pointer;
	}

	/* What to ask next: each waits behind a short oar of light that reaches out under the hand. */
	.next {
		margin: 1.3rem 0 0;
		padding: 0;
		list-style: none;
		button {
			width: 100%;
			display: flex;
			align-items: baseline;
			padding: 0.5rem 0;
			font-family: var(--guide-voice);
			font-size: 1.02rem;
			line-height: 1.4;
			text-align: left;
			color: var(--guide-soft);
			transition: color 0.3s ease;
			&:hover,
			&:focus-visible {
				color: var(--guide-cream);
				i {
					transform: scaleX(1);
					background: var(--guide-lamp);
				}
				span {
					transform: translateX(0.5rem);
				}
			}
		}
		i {
			flex: 0 0 auto;
			width: 1.5rem;
			height: 1px;
			margin-right: 0.35rem;
			translate: 0 -0.3em;
			background: var(--guide-quiet);
			transform: scaleX(0.55);
			transform-origin: 0 50%;
		}
		i,
		span {
			transition:
				transform 0.45s cubic-bezier(0.22, 1, 0.36, 1),
				background 0.3s ease;
		}
		.large & {
			margin-top: 1.9rem;
			button {
				font-size: 1.14rem;
			}
		}
	}

	.acts {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.1rem;
		margin-top: 0.9rem;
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
