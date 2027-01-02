<script lang="ts">
	/**
	 * Notion-style wiki side preview. Same overlay the wiki index uses —
	 * scrim, peek panel, WikiDetail — so /tree and /wiki open a person the same way.
	 */
	import { resolve } from '$app/paths';
	import { byId, colorOf } from '$lib/people';
	import { profileNameOf } from '$lib/givenNames';
	import WikiDetail from '$lib/components/WikiDetail.svelte';
	import { loadPeopleDetail, peopleDetail, warmPeopleDetail } from '$lib/peopleDetailState.svelte';
	import { onMount } from 'svelte';

	let {
		selectedId,
		expanded = false,
		docked = false,
		onBack,
		onOpen,
		onExpand,
		onCollapse,
		onScrollEl
	}: {
		selectedId: string | null;
		expanded?: boolean;
		/** Beside a live scene (the 3D halls): no scrim, a narrower panel, the scene still takes the pointer. */
		docked?: boolean;
		onBack: () => void;
		onOpen: (id: string) => void;
		onExpand: () => void;
		onCollapse: () => void;
		onScrollEl?: (el: HTMLElement | null | undefined) => void;
	} = $props();

	const selected = $derived(selectedId ? (byId.get(selectedId) ?? null) : null);
	const missing = $derived(!!selectedId && !selected);

	/* The profile prose loads apart from the page ($lib/peopleDetailState). Warm it
	   while the page is idle; an entry opened before it lands waits a moment in a
	   quiet placeholder rather than showing half an article. */
	onMount(warmPeopleDetail);
	$effect(() => {
		if (selectedId) void loadPeopleDetail();
	});
</script>

{#if selected}
	{#if !docked || expanded}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div class="scrim" class:full={expanded} onclick={onBack}></div>
	{/if}
	<div
		class="peek"
		class:full={expanded}
		class:docked
		style:--k={colorOf(selected)}
		role="dialog"
		aria-modal={docked && !expanded ? 'false' : 'true'}
		aria-label="{profileNameOf(selected)} wiki entry"
	>
		{#if peopleDetail.ready}
			<WikiDetail
				entry={selected}
				{expanded}
				{onBack}
				{onOpen}
				{onExpand}
				{onCollapse}
				onScrollEl={(el) => onScrollEl?.(el ?? undefined)}
			/>
		{:else}
			<div class="peek-wait" aria-busy="true" aria-label="Loading entry">
				<span class="bar head"></span>
				<span class="bar title"></span>
				<span class="bar"></span>
				<span class="bar"></span>
				<span class="bar short"></span>
			</div>
		{/if}
	</div>
{:else if missing}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="scrim" onclick={onBack}></div>
	<div class="peek missing" role="dialog" aria-modal="true" aria-label="Entry not found">
		<header class="missing-head">
			<button type="button" class="missing-close" onclick={onBack} aria-label="Close">✕</button>
			<a href={resolve('/read')}>Chronicle</a>
		</header>
		<div class="missing-body">
			<h1>Not found</h1>
			<p>No entry matches <code>{selectedId}</code> in the chronicle’s records.</p>
		</div>
	</div>
{/if}

<style lang="scss">
	/* Holds the panel's shape for the instant before the prose lands; fades in late so a quick load never shows it. */
	.peek-wait {
		display: grid;
		gap: 0.85rem;
		padding: 1.4rem 1.6rem;
		animation: fade-in 0.3s ease 0.15s both;
		.bar {
			display: block;
			height: 0.8rem;
			border-radius: 0.4rem;
			background: linear-gradient(
				90deg,
				color-mix(in srgb, var(--k, var(--gold)) 10%, transparent),
				color-mix(in srgb, var(--k, var(--gold)) 22%, transparent),
				color-mix(in srgb, var(--k, var(--gold)) 10%, transparent)
			);
			background-size: 200% 100%;
			animation: shimmer 1.4s ease-in-out infinite;
			&.head {
				height: 9rem;
				border-radius: 0.6rem;
			}
			&.title {
				height: 1.6rem;
				width: 55%;
			}
			&.short {
				width: 40%;
			}
		}
	}
	@keyframes shimmer {
		from {
			background-position: 100% 0;
		}
		to {
			background-position: -100% 0;
		}
	}
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 110;
		background: rgba(0, 0, 0, 0.55);
		backdrop-filter: blur(2px);
		animation: fade-in 0.3s ease;
		transition: background 0.45s var(--ease);
		&.full {
			background: rgba(0, 0, 0, 0.72);
		}
	}

	@keyframes fade-in {
		from {
			opacity: 0;
		}
	}

	/* Bari's button stands beside an open entry; where the entry fills a phone, it folds to its face. */
	:global(:root) {
		--peek-w: min(46rem, calc(100vw - 1.7rem));
		--dock-w: min(36rem, 46vw);
	}
	@media (min-width: 961px) {
		:global(:root:has(.peek:not(.full))) {
			--beside: calc(var(--peek-w) + 0.5rem);
		}
		:global(:root:has(.peek.docked:not(.full))) {
			--beside: calc(var(--dock-w) + 0.5rem);
		}
	}
	@media (max-width: 960px) {
		:global(:root:has(.peek)) {
			--guide-fab: 2.9rem;
		}
	}

	.peek {
		position: fixed;
		top: 0.85rem;
		right: 0.85rem;
		bottom: 0.85rem;
		z-index: 115;
		width: var(--peek-w);
		overflow: hidden;
		border: 1px solid color-mix(in srgb, var(--fg) 10%, transparent);
		border-radius: 18px;
		box-shadow: 0 28px 70px rgba(0, 0, 0, 0.55), 0 8px 24px rgba(0, 0, 0, 0.35);
		animation: slide-in 0.46s cubic-bezier(0.32, 0.72, 0, 1);
		transition: top 0.48s cubic-bezier(0.22, 0.61, 0.36, 1), right 0.48s cubic-bezier(0.22, 0.61, 0.36, 1), bottom 0.48s cubic-bezier(0.22, 0.61, 0.36, 1), left 0.48s cubic-bezier(0.22, 0.61, 0.36, 1), width 0.48s cubic-bezier(0.22, 0.61, 0.36, 1), border-radius 0.48s cubic-bezier(0.22, 0.61, 0.36, 1), box-shadow 0.48s var(--ease);
		&.full {
			top: 0;
			right: 0;
			bottom: 0;
			left: 0;
			width: 100%;
			border-radius: 0;
			border-color: transparent;
			box-shadow: none;
			animation: none;
		}
		& :global(.detail) {
			height: 100%;
		}
		&.docked:not(.full) {
			top: 4.4rem;
			width: var(--dock-w);
			box-shadow: 0 18px 50px rgba(0, 0, 0, 0.4), 0 6px 18px rgba(0, 0, 0, 0.25);
			/* a phone: the lower half, the scene above it */
			@media (max-width: 760px) {
				top: 46vh;
				width: calc(100vw - 1.7rem);
			}
		}
	}

	@keyframes slide-in {
		from {
			opacity: 0.6;
			transform: translateX(calc(100% + 1rem));
		}
	}

	.missing-head {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.85rem 1rem;
		border-bottom: 1px solid var(--hairline);
	}

	.missing-close {
		width: 2.4rem;
		height: 2.4rem;
		display: grid;
		place-items: center;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: transparent;
		color: var(--fg-dim);
		cursor: pointer;
	}

	.missing-head a {
		margin-left: auto;
		font-size: 0.72rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--fg-faint);
		text-decoration: none;
	}

	.missing-body {
		padding: 2rem 1.5rem;
		& h1 {
			margin: 0 0 0.6rem;
			font-family: var(--serif);
			color: var(--fg-strong);
		}
		& code {
			color: var(--fg);
			font-family: var(--ui);
		}
	}

	@media (max-width: 960px) {
		.peek {
			top: max(0.25rem, env(safe-area-inset-top, 0px));
			right: max(0.25rem, env(safe-area-inset-right, 0px));
			bottom: max(0.25rem, env(safe-area-inset-bottom, 0px));
			left: max(0.25rem, env(safe-area-inset-left, 0px));
			width: auto;
			border-radius: 14px;
			&.full {
				top: 0;
				right: 0;
				bottom: 0;
				left: 0;
				border-radius: 0;
			}
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scrim,
		.peek {
			animation: none;
			transition: none;
		}
	}
</style>
