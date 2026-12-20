<script lang="ts">
	import { reading } from '$lib/readingState.svelte';
	import { staticAsset } from '$lib/staticAsset.svelte';
	import { ui } from '$lib/uiLang';
	import { resolve } from '$app/paths';
	import {
		wikiBookCount,
		WIKI_BOOKS,
		type WikiBookId,
		type WikiBookSpec
	} from '$lib/wikiBooks';
	import {
		filterProfiles,
		shelfKind,
		wikiSubsOf,
		wikiSubCount,
		type WikiKind,
		type WikiSubSpec
	} from '$lib/wiki';

	let {
		kind = $bindable(),
		sub = $bindable('all'),
		q = $bindable(),
		onKind,
		onSub
	}: {
		kind: WikiKind | 'all';
		sub: string | 'all';
		q: string;
		onKind: () => void;
		onSub?: () => void;
	} = $props();

	let ko = $derived(reading.lang === 'ko');
	let searching = $derived(q.trim().length > 0);
	let chips = $derived(WIKI_BOOKS.filter((b) => wikiBookCount(b.id) > 0));
	let subs = $derived(wikiSubsOf(kind));
	let matchCounts = $derived.by(() => {
		const counts = {} as Record<WikiBookId, number>;
		for (const spec of WIKI_BOOKS) counts[spec.id] = 0;
		if (!q.trim()) {
			for (const spec of WIKI_BOOKS) counts[spec.id] = wikiBookCount(spec.id);
			return counts;
		}
		const hits = filterProfiles({
			kind: 'all',
			sub: 'all',
			kingdom: 'all',
			tag: 'all',
			story: 'all',
			gender: 'all',
			art: 'all',
			hat: 'all',
			myth: 'all',
			q
		});
		counts.all = hits.length;
		for (const p of hits) {
			const k = shelfKind(p);
			counts[k] = (counts[k] ?? 0) + 1;
		}
		return counts;
	});
	let allHits = $derived(matchCounts.all ?? 0);
	let kindHits = $derived(matchCounts[kind] ?? 0);
	let hiddenHits = $derived(searching && kind !== 'all' ? Math.max(0, allHits - kindHits) : 0);

	function chipCount(id: WikiBookId): number {
		return matchCounts[id] ?? 0;
	}

	function subCount(id: string | 'all'): number {
		return wikiSubCount(kind, id);
	}

	function onSearchKey(e: KeyboardEvent) {
		if (e.key === 'Escape' && q) {
			e.preventDefault();
			q = '';
		}
	}

	function clearSearch() {
		q = '';
	}

	function labelOf(spec: WikiBookSpec): string {
		return ko ? spec.ko : spec.title;
	}

	function subLabel(spec: WikiSubSpec): string {
		return ko ? spec.ko : spec.en;
	}

	function pick(id: WikiBookId) {
		kind = id;
		sub = 'all';
		onKind();
	}

	function pickSub(id: string | 'all') {
		sub = id;
		onSub?.();
	}
</script>

<section class="library" aria-label={ui('Wiki')}>
	<div class="mast">
		<div class="search">
			<label class="search-field">
				<span class="material-symbols-outlined search-icon" aria-hidden="true">search</span>
				<span class="sr">{ui('Search the wiki')}</span>
				<input
					type="search"
					placeholder={ui('Search the wiki')}
					bind:value={q}
					autocomplete="off"
					spellcheck="false"
					enterkeyhint="search"
					onkeydown={onSearchKey}
				/>
			</label>
			{#if searching}
				<span class="search-count" aria-live="polite">{kindHits}</span>
				<button type="button" class="search-clear" onclick={clearSearch} aria-label={ui('Clear search')}>
					<span class="material-symbols-outlined" aria-hidden="true">close</span>
				</button>
			{/if}
			<a class="graph-link" href={resolve('/wiki/graph')} title={ui('Graph')} aria-label={ui('Graph')}>
				<span class="material-symbols-outlined" aria-hidden="true">hub</span>
			</a>
		</div>
		{#if hiddenHits > 0}
			<button type="button" class="widen" onclick={() => pick('all')}>
				{hiddenHits}
				{ui('more outside this category')}
				<span aria-hidden="true">·</span>
				{ui('Search all')}
			</button>
		{/if}
		<div class="trend" role="tablist" aria-label={ui('Categories')}>
			{#each chips as spec (spec.id)}
				{@const n = chipCount(spec.id)}
				<button
					type="button"
					role="tab"
					aria-selected={kind === spec.id}
					class:on={kind === spec.id}
					class:empty={searching && n === 0}
					onclick={() => pick(spec.id)}
				>
					<span class="material-symbols-outlined chip-icon" aria-hidden="true">{spec.icon}</span>
					{labelOf(spec)}
					<span class="chip-n">{n}</span>
				</button>
			{/each}
		</div>
		{#if subs.length}
			<div class="subtrend" role="tablist" aria-label={ui('Subcategories')}>
				<button
					type="button"
					role="tab"
					aria-selected={sub === 'all'}
					class:on={sub === 'all'}
					onclick={() => pickSub('all')}
				>
					<span class="material-symbols-outlined chip-icon" aria-hidden="true">select_all</span>
					{ui('All')}
					<span class="chip-n">{subCount('all')}</span>
				</button>
				{#each subs as spec (spec.id)}
					{@const n = subCount(spec.id)}
					{#if n > 0}
					<button
						type="button"
						role="tab"
						aria-selected={sub === spec.id}
						class:on={sub === spec.id}
						class:empty={n === 0}
						onclick={() => pickSub(spec.id)}
					>
						{#if spec.img}
							<img class="chip-flag" src={staticAsset(spec.img) ?? spec.img} alt="" />
						{:else if spec.icon}
							<span class="material-symbols-outlined chip-icon" aria-hidden="true">{spec.icon}</span>
						{/if}
						{subLabel(spec)}
						<span class="chip-n">{n}</span>
					</button>
					{/if}
				{/each}
			</div>
		{/if}
	</div>
</section>

<style lang="scss">
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	.library {
		display: flex;
		flex-direction: column;
		gap: 0;
		margin: 0 calc(-1 * var(--gutter-r)) 1.35rem calc(-1 * var(--gutter-l));
		padding: 0.85rem var(--gutter-r) 0.2rem var(--gutter-l);
		background: var(--bg);
	}

	.mast {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.15rem;
		min-height: 0;
		padding: 1.6rem 0 0.6rem;
	}

	/* The one bold thing on the page: a single serif line you type into, set in a soft
	   lit field. Everything below it stays quiet. */
	.search {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.4rem;
		width: min(38rem, 100%);
		min-height: 4rem;
		padding: 0 0.6rem 0 1.15rem;
		border: 1px solid color-mix(in srgb, var(--fg) 9%, transparent);
		border-radius: 999px;
		background: color-mix(in srgb, var(--panel) 70%, transparent);
		box-shadow:
			0 1px 0 color-mix(in srgb, #fff 6%, transparent) inset,
			0 12px 32px -18px rgba(0, 0, 0, 0.35);
		transition:
			border-color 180ms var(--ease),
			box-shadow 240ms var(--ease-out);
		&:focus-within {
			border-color: color-mix(in srgb, var(--gold) 45%, transparent);
			box-shadow:
				0 0 0 4px color-mix(in srgb, var(--gold) 12%, transparent),
				0 16px 40px -18px rgba(0, 0, 0, 0.4);
		}
	}

	.search-field {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.7rem;
		flex: 1 1 auto;
		min-width: 0;
		cursor: text;
	}

	.search-icon {
		flex: 0 0 auto;
		font-size: 1.35rem;
		color: var(--fg-faint);
		font-variation-settings: 'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24;
		transition: color 180ms var(--ease);
		.search:focus-within & {
			color: var(--gold);
		}
	}

	.search input {
		display: block;
		width: 100%;
		min-width: 0;
		height: 3.2rem;
		padding: 0;
		border: 0;
		background: transparent;
		font-family: var(--serif);
		font-size: clamp(1.3rem, 2.4vw, 1.6rem);
		font-weight: 500;
		letter-spacing: -0.015em;
		line-height: 1.2;
		color: var(--fg-strong);
		outline: none;
		appearance: none;
		&::-webkit-search-decoration, &::-webkit-search-cancel-button {
			-webkit-appearance: none;
		}
		&::placeholder {
			font-style: italic;
			font-weight: 400;
			color: color-mix(in srgb, var(--fg-faint) 85%, transparent);
		}
	}

	.search-count {
		flex: 0 0 auto;
		padding: 0.15rem 0.5rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--fg) 7%, transparent);
		font-family: var(--ui);
		font-size: 0.72rem;
		color: var(--fg-dim);
		font-variant-numeric: tabular-nums;
	}

	.search-clear,
	.graph-link {
		flex: 0 0 auto;
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--fg-dim);
		text-decoration: none;
		cursor: pointer;
		transition:
			background-color 160ms var(--ease),
			color 160ms var(--ease),
			transform 140ms var(--ease-out);
		& .material-symbols-outlined {
			font-size: 1.2rem;
		}
		@media (hover: hover) and (pointer: fine) {
			&:hover {
				background: color-mix(in srgb, var(--fg) 8%, transparent);
				color: var(--fg-strong);
			}
		}
		&:active {
			transform: scale(0.94);
		}
		&:focus-visible {
			outline: 2px solid var(--gold);
			outline-offset: 2px;
		}
	}

	.graph-link {
		border-left: 0;
		position: relative;
		&::before {
			content: '';
			position: absolute;
			left: -0.25rem;
			top: 25%;
			bottom: 25%;
			width: 1px;
			background: var(--hairline);
		}
	}

	.widen {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		margin: -0.35rem 0 0;
		padding: 0.2rem 0.6rem;
		border: 0;
		border-radius: 999px;
		background: transparent;
		font-family: var(--ui);
		font-size: 0.78rem;
		color: var(--gold);
		cursor: pointer;
		transition: background-color 160ms var(--ease);
		&:hover {
			background: color-mix(in srgb, var(--gold) 10%, transparent);
		}
	}

	/* Shelves: quiet text tabs; the chosen one is filled. */
	.trend,
	.subtrend {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.35rem 0.3rem;
		width: min(48rem, 100%);
		padding: 0;
	}

	.subtrend {
		width: min(40rem, 100%);
		padding-top: 0.55rem;
		margin-top: -0.25rem;
		border-top: 1px solid var(--hairline);
	}

	.trend button,
	.subtrend button {
		flex: 0 0 auto;
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		height: 2rem;
		padding: 0 0.75rem 0 0.6rem;
		border: 1px solid transparent;
		border-radius: 999px;
		background: transparent;
		font-family: var(--ui);
		font-size: 0.8rem;
		font-weight: 500;
		letter-spacing: 0;
		color: var(--fg-dim);
		cursor: pointer;
		white-space: nowrap;
		transition:
			background-color 160ms var(--ease),
			color 160ms var(--ease),
			border-color 160ms var(--ease),
			opacity 160ms var(--ease),
			transform 140ms var(--ease-out);
		@media (hover: hover) and (pointer: fine) {
			&:hover:not(.on) {
				background: color-mix(in srgb, var(--fg) 6%, transparent);
				color: var(--fg-strong);
			}
		}
		&:active {
			transform: scale(0.97);
		}
		&:focus-visible {
			outline: 2px solid var(--gold);
			outline-offset: 2px;
		}
	}

	.subtrend button {
		height: 1.75rem;
		font-size: 0.74rem;
		padding: 0 0.6rem 0 0.5rem;
	}

	.chip-flag {
		width: 1.15em;
		height: 0.85em;
		object-fit: contain;
		vertical-align: -0.1em;
	}
	.chip-icon {
		font-size: 1rem;
		line-height: 1;
		font-variation-settings: 'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 20;
		opacity: 0.7;
		.subtrend & {
			font-size: 0.9rem;
		}
		.trend button.on &, .subtrend button.on & {
			opacity: 1;
		}
	}

	.trend button.on,
	.trend button[aria-selected='true'],
	.subtrend button.on,
	.subtrend button[aria-selected='true'] {
		border-color: transparent;
		background: var(--fg-strong);
		color: var(--bg);
	}

	.trend button.empty,
	.subtrend button.empty {
		opacity: 0.38;
	}

	.chip-n {
		font-size: 0.7rem;
		font-weight: 400;
		color: var(--fg-faint);
		font-variant-numeric: tabular-nums;
		.trend button.on &, .subtrend button.on & {
			color: color-mix(in srgb, var(--bg) 70%, transparent);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.search,
		.trend button,
		.subtrend button,
		.search-clear,
		.graph-link {
			transition: none;
		}
	}

	@media (max-width: 720px) {
		.library {
			padding-top: 0.55rem;
		}
		.mast {
			gap: 0.9rem;
			/* clear the floating language and theme controls at the top right */
			padding: 3.4rem 0 0.4rem;
		}
		.search {
			min-height: 3.4rem;
			padding-left: 0.95rem;
			& input {
				height: 2.8rem;
				font-size: 1.2rem;
			}
		}
		/* phones: shelves scroll sideways in one line instead of stacking six rows deep */
		.trend,
		.subtrend {
			flex-wrap: nowrap;
			justify-content: flex-start;
			overflow-x: auto;
			scrollbar-width: none;
			width: calc(100% + var(--gutter-l) + var(--gutter-r));
			margin-inline: calc(-1 * var(--gutter-l)) calc(-1 * var(--gutter-r));
			padding-inline: var(--gutter-l) var(--gutter-r);
			scroll-padding-inline: var(--gutter-l);
			mask-image: linear-gradient(90deg, transparent, #000 var(--gutter-l), #000 calc(100% - var(--gutter-r)), transparent);
			&::-webkit-scrollbar {
				display: none;
			}
		}
	}
</style>
