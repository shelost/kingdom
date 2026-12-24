<script lang="ts">
	import { onMount } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { hasWebGL } from '$lib/components/diagrams/three/kit.svelte';
	import { BOOK_PARTS, VOLUMES, type BookMode, type BookSeries } from '$lib/books';
	import { GODKING_ROWS, GODKING_VOLUMES } from '$lib/godKingBooks';
	import { REIGNMAKER_ROWS, REIGNMAKER_VOLUMES } from '$lib/reignmakerBooks';
	import { OURLAND_ROWS, OURLAND_VOLUMES } from '$lib/ourLandBooks';
	import { SEED_ROWS, SEED_VOLUMES } from '$lib/seedBooks';
	import { KINGS_ROWS, KINGS_VOLUMES } from '$lib/kingsBooks';
	import { ALL_ROWS, ALL_SECTIONS, ALL_VOLUMES } from '$lib/allBooks';
	import { spineColor, spineInkOf } from '$lib/spine.svelte';
	import { bookView } from '$lib/bookView.svelte';
	import { coverTextureSrc } from '$lib/posters.svelte';
	import { reading } from '$lib/readingState.svelte';
	import { ui } from '$lib/uiLang';
	import BooksCanvas from './books/BooksCanvas.svelte';

	let {
		hovered = $bindable<string | null>(null),
		selected = $bindable<string | null>(null),
		mode = $bindable<BookMode>('shelf'),
		/** Ovid Home bento: frame the whole shelf in a short window. */
		compact = false,
		series = 'chronicle',
		onopen,
		onback
	}: {
		hovered?: string | null;
		selected?: string | null;
		mode?: BookMode;
		compact?: boolean;
		series?: BookSeries;
		onopen: (id: string) => void;
		onback?: () => void;
	} = $props();

	const reduced = new MediaQuery('(prefers-reduced-motion: reduce)');
	const narrow = new MediaQuery('max-width: 860px');
	let ko = $derived(reading.lang === 'ko');

	let gl = $state(typeof document !== 'undefined' && hasWebGL());
	let broken = $state(false);
	let warmed = $state(false);

	$effect(() => {
		bookView.mode = mode;
	});

	function setMode(next: BookMode, e?: Event) {
		e?.stopPropagation();
		mode = next;
		bookView.mode = next;
	}

	const ROWS = {
		chronicle: BOOK_PARTS,
		godking: GODKING_ROWS,
		reignmaker: REIGNMAKER_ROWS,
		ourland: OURLAND_ROWS,
		seed: SEED_ROWS,
		kings: KINGS_ROWS,
		all: ALL_ROWS
	};
	const VOLS = {
		chronicle: VOLUMES,
		godking: GODKING_VOLUMES,
		reignmaker: REIGNMAKER_VOLUMES,
		ourland: OURLAND_VOLUMES,
		seed: SEED_VOLUMES,
		kings: KINGS_VOLUMES,
		all: ALL_VOLUMES
	};
	let shelfRows = $derived(ROWS[series]);
	let shelfVolumes = $derived(VOLS[series]);
	const covers: Record<string, string> = $derived(
		Object.fromEntries(
			shelfVolumes
				.map((v): [string, string] => [v.id, coverTextureSrc(v.id) ?? ''])
				.filter(([, src]) => src)
		)
	);

	const three = $derived(gl && !broken);

	onMount(() => {
		for (const src of Object.values(covers)) {
			if (!src) continue;
			const img = new Image();
			img.src = src;
		}
		if (!hasWebGL()) return;
		gl = true;
	});
</script>

<div
	class="stage"
	class:open={!!selected}
	class:narrow={narrow.current}
	class:display={mode === 'display'}
>
	<div class="chrome">
		<div class="modes" role="group" aria-label={ui('View')}>
			<button type="button" class:on={mode === 'shelf'} onclick={(e) => setMode('shelf', e)}>{ui('Shelf')}</button>
			<button type="button" class:on={mode === 'display'} onclick={(e) => setMode('display', e)}>{ui('Display')}</button>
		</div>
	</div>
	{#if series === 'all'}
		<div class="all-scroll">
			{#each ALL_SECTIONS as section, si (section.id)}
				<section class="all-block" id={`all-${section.id}`} aria-label={ko ? section.ko : section.en}>
					<h2 class="all-kicker">{ko ? section.ko : section.en}</h2>
					{#if three}
						<div class={['gl-cell', 'all-shelf', { ready: warmed }]}>
							<svelte:boundary
								onerror={(err) => {
									if (import.meta.env.DEV) console.warn('[BooksStage] staying flat:', err);
									broken = true;
								}}
							>
								<BooksCanvas
									{hovered}
									{selected}
									reduced={reduced.current}
									narrow={compact || narrow.current}
									{covers}
									shelf={section.id}
									volumes={section.volumes}
									{mode}
									{ko}
									{compact}
									onhover={(id) => (hovered = id)}
									{onopen}
									onback={() => (onback ? onback() : (selected = null))}
									onready={() => (warmed = true)}
								/>
								{#snippet failed()}{/snippet}
							</svelte:boundary>
						</div>
					{:else}
						<div class="fallback">
							{#each section.rows as row, ri (`${section.id}-${ri}`)}
								<div class="row">
									<p class="row-part">
										<span class="pk">{row.part}</span>
										<span class="pt">{ko ? row.korean || row.title : row.title || row.korean}</span>
									</p>
									<ul class="line">
										{#each row.volumes as volume (volume.id)}
											<li>
												<button
													type="button"
													class={{ on: hovered === volume.id || selected === volume.id }}
													style:--spine={spineColor(volume.id)}
													style:--ink={spineInkOf(volume.id)}
													style:--thick={`${Math.max(8, Math.round(volume.d * 400))}px`}
													onpointerenter={() => (hovered = volume.id)}
													onpointerleave={() => (hovered = null)}
													onclick={() => onopen(volume.id)}
												>
													<span class="spine">
														<span class="num">{String(volume.number).padStart(2, '0')}</span>
														<span class="ttl">{ko ? volume.ko || volume.title : volume.title}</span>
													</span>
												</button>
											</li>
										{/each}
									</ul>
								</div>
							{/each}
						</div>
					{/if}
					{#if si < ALL_SECTIONS.length - 1}
						<button
							type="button"
							class="all-next"
							onclick={() => document.getElementById(`all-${ALL_SECTIONS[si + 1]?.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
						>
							{ko ? ALL_SECTIONS[si + 1]?.ko : ALL_SECTIONS[si + 1]?.en}
						</button>
					{/if}
				</section>
			{/each}
		</div>
	{:else}
		{#if three}
		<ol class="parts" aria-hidden={mode !== 'display' || !!selected ? 'true' : undefined}>
			{#each shelfRows as row (row.part)}
				<li>
					<span class="pk">{row.part}</span>
					<span class="pt" class:han={ko}>{ko ? row.korean || row.title : row.title || row.korean}</span>
				</li>
			{/each}
		</ol>
	{/if}
	{#if three}
		<div class="gl-cell" class:ready={warmed}>
			<svelte:boundary
				onerror={(err) => {
					if (import.meta.env.DEV) console.warn('[BooksStage] staying flat:', err);
					broken = true;
				}}
			>
				<BooksCanvas
					{hovered}
					{selected}
					reduced={reduced.current}
					narrow={compact || narrow.current}
					{covers}
					shelf={series}
					volumes={shelfVolumes}
					{mode}
					{ko}
					{compact}
					onhover={(id) => (hovered = id)}
					{onopen}
					onback={() => (onback ? onback() : (selected = null))}
					onready={() => (warmed = true)}
				/>
				{#snippet failed()}{/snippet}
			</svelte:boundary>
		</div>
	{/if}
	<div class="fallback" class:hidden={three && warmed} hidden={three && warmed} inert={three && warmed} aria-hidden={three && warmed ? 'true' : undefined}>
		{#each shelfRows as row (row.part)}
			<div class="row">
				<p class="row-part">
					<span class="pk">{row.part}</span>
					<span class="pt" class:han={ko}>{ko ? row.korean || row.title : row.title || row.korean}</span>
				</p>
				<ul class="line" class:faces={mode === 'display'}>
					{#each row.volumes as volume (volume.id)}
						<li>
							<button
								type="button"
								class:on={hovered === volume.id || selected === volume.id}
								style:--spine={spineColor(volume.id)}
								style:--ink={spineInkOf(volume.id)}
								style:--thick={`${Math.max(8, Math.round(volume.d * 400))}px`}
								onpointerenter={() => (hovered = volume.id)}
								onpointerleave={() => (hovered = null)}
								onclick={() => onopen(volume.id)}
							>
								{#if mode === 'display' && covers[volume.id]}
									<img class="face" src={covers[volume.id]} alt="" />
								{:else}
									<span class="spine">
										<span class="num" class:han={ko}>{String(volume.number).padStart(2, '0')}</span>
										<span class="ttl" class:han={ko}>{ko ? volume.ko || volume.title : volume.title}</span>
									</span>
								{/if}
							</button>
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</div>
	{/if}
</div>

<style lang="scss">
	.stage {
		position: relative;
		width: 100%;
		height: 100%;
		flex: 1 1 auto;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		font-family: var(--ui);
		cursor: default;
		&.open, &:hover {
			cursor: pointer;
		}
	}

	.parts {
		position: absolute;
		left: 0;
		top: 50%;
		z-index: 2;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		height: 56%;
		margin: 0;
		padding: 0.15rem 1.15rem 0.15rem 1.7rem;
		list-style: none;
		pointer-events: none;
		transform: translateY(-50%);
		opacity: 0;
		visibility: hidden;
		transition: opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.55s;
		.stage.display:not(.open) & {
			opacity: 1;
			visibility: visible;
		}
		@media (prefers-reduced-motion: reduce) {
			transition: none;
		}
	}

	.chrome {
		position: absolute;
		top: 0.85rem;
		right: 1rem;
		z-index: 9;
		pointer-events: auto;
		display: flex;
		align-items: center;
		gap: 0.4rem;
		.stage.open & {
			display: none;
		}
	}

	.gl-cell {
		position: absolute;
		inset: 0;
		z-index: 0;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		opacity: 0;
		transition: opacity 0.32s cubic-bezier(0.16, 1, 0.3, 1);
		&.ready {
			opacity: 1;
		}
	}

	.all-scroll {
		position: absolute;
		inset: 0;
		z-index: 1;
		overflow-x: hidden;
		overflow-y: auto;
		scroll-snap-type: y mandatory;
		scroll-behavior: smooth;
	}

	.all-block {
		position: relative;
		height: 100%;
		scroll-snap-align: start;
		scroll-snap-stop: always;
	}

	.all-kicker {
		position: absolute;
		z-index: 3;
		top: 0.85rem;
		left: 1.15rem;
		margin: 0;
		font-family: var(--ui);
		font-size: 0.95rem;
		font-weight: 650;
		letter-spacing: 0.02em;
		pointer-events: none;
	}

	.all-next {
		position: absolute;
		z-index: 4;
		left: 50%;
		bottom: 0.85rem;
		transform: translateX(-50%);
		border: 1px solid color-mix(in srgb, var(--fg) 22%, transparent);
		border-radius: var(--radius-pill);
		background: color-mix(in srgb, var(--bg) 78%, transparent);
		color: var(--fg);
		font-family: var(--ui);
		font-size: 0.72rem;
		letter-spacing: 0.04em;
		padding: 0.32rem 0.8rem;
		cursor: pointer;
	}

	.parts li,
	.row-part {
		flex-direction: column;
		gap: 0.4rem;
		margin: 0;
		padding-block: 0.2rem;
	}

	.parts li {
		display: flex;
	}

	.pk {
		font-family: var(--ui);
		font-size: 0.68rem;
		font-weight: 600;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--gold);
	}

	.modes {
		display: flex;
		gap: 0.15rem;
		padding: 0.15rem;
		border-radius: var(--radius-pill);
		background: color-mix(in srgb, var(--bg) 72%, transparent);
		backdrop-filter: blur(10px);
		& button {
			padding: 0.28rem 0.75rem;
			border: 0;
			border-radius: var(--radius-pill);
			background: transparent;
			color: var(--fg-dim);
			font: inherit;
			font-size: 0.72rem;
			letter-spacing: 0.08em;
			text-transform: uppercase;
			cursor: pointer;
			&.on, &:hover, &:focus-visible {
				background: color-mix(in srgb, var(--gold) 22%, transparent);
				color: var(--fg-strong);
				outline: none;
			}
		}
	}

	.pt {
		font-family: var(--serif);
		font-size: 0.95rem;
		font-weight: 500;
		color: var(--fg);
		letter-spacing: var(--tracking-display);
		max-width: 9.4rem;
		line-height: 1.3;
		text-wrap: balance;
		&.han {
			font-family: var(--display-ko);
			font-weight: 400;
			letter-spacing: 0;
		}
	}

	.fallback {
		position: absolute;
		inset: 0;
		z-index: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		gap: 0.7rem;
		overflow: auto;
		padding: 1.5rem 1rem 3rem;
		&.hidden {
			visibility: hidden;
			opacity: 0;
			pointer-events: none;
		}
	}

	.row {
		display: flex;
		justify-content: center;
		align-items: flex-end;
		gap: 0.6rem;
		max-width: 92rem;
		margin: 0 auto;
		width: 100%;
	}

	.row-part {
		flex: 0 0 9.6rem;
		display: none;
		.stage.display & {
			display: flex;
		}
	}

	.line {
		display: flex;
		flex-wrap: nowrap;
		justify-content: center;
		align-items: flex-end;
		gap: 1px;
		margin: 0;
		padding: 0;
		list-style: none;
		& button {
			position: relative;
			display: block;
			width: var(--thick, 14px);
			height: 11.5rem;
			padding: 0;
			border: 0;
			border-radius: 1px 1px 0 0;
			background: linear-gradient(90deg, rgba(0, 0, 0, 0.28), transparent 18%, transparent 82%, rgba(0, 0, 0, 0.22)), var(--spine, #241c14);
			cursor: pointer;
			overflow: hidden;
			transform-origin: 50% 100%;
			&.on, &:hover, &:focus-visible {
				transform: translateY(-8px) rotateX(-4deg);
				outline: none;
			}
		}
	}

	.spine {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		height: 100%;
		padding: 0.45rem 0 0.3rem;
		color: #f4efe4;
		writing-mode: vertical-rl;
		text-orientation: mixed;
	}

	.num {
		font-family: var(--ui);
		font-size: 0.55rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		writing-mode: horizontal-tb;
		margin-bottom: 0.35rem;
		color: var(--ink, #f4efe4);
		&.han {
			font-family: var(--display-ko);
		}
	}

	.ttl {
		font-family: var(--serif);
		font-size: 0.72rem;
		font-weight: 500;
		letter-spacing: 0;
		white-space: nowrap;
		color: var(--ink, #f4efe4);
		&.han {
			font-family: var(--display-ko);
			font-weight: 400;
		}
	}

	.line.faces {
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 0.75rem 0.65rem;
		& button {
			width: 7.8rem;
			height: 11.7rem;
			background: var(--spine, #241c14);
		}
	}

	.face {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center 18%;
	}

	@media (max-width: 860px) {
		.stage {
			min-height: 0;
		}
		.parts {
			height: 58%;
			padding: 0.1rem 0.45rem 0.1rem 0.85rem;
		}
		.pk {
			font-size: 0.58rem;
			letter-spacing: 0.1em;
		}
		.pt {
			font-size: 0.7rem;
			max-width: 5.4rem;
		}
		.fallback {
			padding: 0.7rem 0.55rem 1rem;
			gap: 1.1rem;
			overflow-x: hidden;
		}
		.row {
			gap: 0.4rem;
			max-width: none;
		}
		.row-part {
			flex-basis: 4.4rem;
		}
		.line.faces button {
			width: 5.8rem;
			height: 8.7rem;
		}
		.line {
			overflow-x: auto;
			-webkit-overflow-scrolling: touch;
			scrollbar-width: none;
			&::-webkit-scrollbar {
				display: none;
			}
			& button {
				flex: 0 0 auto;
				width: 12px;
				height: 7.2rem;
			}
		}
	}

	@media (max-width: 720px) {
		.parts {
			height: 56%;
			padding: 0.1rem 0.3rem 0.1rem max(0.7rem, env(safe-area-inset-left, 0px));
		}
		.row-part {
			flex-basis: 5.6rem;
		}
	}
</style>
