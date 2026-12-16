<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { LifeArcStep } from '$lib/lifeArcs';
	import { episodeQueryForTitle, stillsForArc } from '$lib/lifeArcView';
	import { hrefWithNsfw } from '$lib/nsfwUi.svelte';
	import { EP_QUERY, reading } from '$lib/readingState.svelte';
	import { storyImg } from '$lib/img';
	import { openLightbox } from '$lib/imageLightbox.svelte';
	import type { WikiScene } from '$lib/wikiScenes';

	let { personId, steps, born }: { personId: string; steps: LifeArcStep[]; born?: number } = $props();

	/** "579–594", "594–", "–632" or "": the years a beat covers, from the turns around it. */
	function spanOf(i: number): string {
		const from = i === 0 ? born : steps[i - 1]?.year;
		const to = steps[i]?.turn ? steps[i].year : undefined;
		const y = (n: number) => (n < 0 ? `${-n} BC` : String(n));
		if (from == null && to == null) return '';
		if (from != null && to != null) return from === to ? y(from) : `${y(from)}–${y(to)}`;
		return from != null ? `${y(from)}–` : `–${y(to!)}`;
	}

	let ko = $derived(reading.lang === 'ko');
	let beats = $derived(stillsForArc(personId, steps));
	let gallery = $derived(beats.map((b) => b.scene).filter((s): s is WikiScene => s != null));

	function readHref(title: string | undefined): string | null {
		const q = episodeQueryForTitle(title);
		if (!q) return null;
		return hrefWithNsfw(`${resolve('/read')}?${EP_QUERY}=${encodeURIComponent(q)}`, page.url);
	}

	function openStill(scene: WikiScene, from?: EventTarget | null) {
		const index = Math.max(
			0,
			gallery.findIndex((s) => s.id === scene.id)
		);
		openLightbox(
			gallery.map((s) => ({
				src: s.art,
				alt: s.alt,
				title: s.title,
				caption: s.caption,
				nsfw: s.nsfw,
				episodeId: s.episodeId
			})),
			index,
			from
		);
	}

	function n(i: number) {
		return String(i + 1).padStart(2, '0');
	}
</script>

<ol class="life-arc">
	{#each beats as beat, i (beat.step.title + (beat.step.episode ?? '') + i)}
		<li class="beat">
			<p class="num" aria-hidden="true">{n(i)}</p>
			<div class="copy">
				<h3>
					{ko ? beat.step.titleKo : beat.step.title}
					{#if spanOf(i)}<span class="span">{spanOf(i)}</span>{/if}
				</h3>
				<p class="summary">{ko ? beat.step.summaryKo : beat.step.summary}</p>
			</div>
			{#if beat.scene}
				<button
					type="button"
					class="still"
					onclick={(e) => openStill(beat.scene!, e.currentTarget)}
					aria-label={beat.scene.alt || beat.scene.title}
				>
					<img
						{...storyImg(beat.scene.art, {
							kind: 'cue',
							alt: '',
							sizes: '5.5rem',
							widths: [256]
						})}
					/>
				</button>
			{/if}
			{#if beat.step.turn && steps[i + 1]}
				<p class="turn">
					{#if beat.step.year != null}<span class="turn-year">{beat.step.year < 0 ? `${-beat.step.year} BC` : beat.step.year}</span>{/if}
					<span class="event">{ko ? (beat.step.turnKo ?? beat.step.turn) : beat.step.turn}</span>
					{#if beat.step.episode}
						{@const href = readHref(beat.step.episode)}
						{#if href}
							<a class="ep" {href}>{beat.step.episode}</a>
						{:else}
							<span class="ep dead">{beat.step.episode}</span>
						{/if}
					{/if}
				</p>
			{/if}
		</li>
	{/each}
</ol>

<style lang="scss">
	.life-arc {
		list-style: none;
		margin: 1rem 0 0;
		padding: 0;
		display: grid;
		gap: 0;
	}

	.beat {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		column-gap: 0.9rem;
		row-gap: 0.3rem;
		padding: 0 0 1rem 1.15rem;
		border-left: 1px solid color-mix(in srgb, var(--fg) 14%, transparent);
		&:last-child {
			padding-bottom: 0;
			border-left-color: transparent;
		}
	}

	.num {
		position: absolute;
		left: 0;
		top: 0.15rem;
		translate: calc(-50% - 0.5px) 0;
		margin: 0;
		width: 1.35rem;
		height: 1.35rem;
		display: grid;
		place-items: center;
		border-radius: 999px;
		background: var(--bg, #fff);
		border: 1px solid color-mix(in srgb, var(--fg) 18%, transparent);
		font-family: var(--ui);
		font-size: 0.62rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		color: var(--fg-faint);
	}

	.copy {
		min-width: 0;
		grid-column: 1;
	}

	h3 {
		margin: 0;
		font-family: var(--serif);
		font-size: 1rem;
		font-weight: 500;
		letter-spacing: -0.02em;
		line-height: 1.25;
		color: var(--fg-strong);
	}

	.summary {
		margin: 0.28rem 0 0;
		font-size: 0.88rem;
		line-height: 1.45;
		color: var(--fg-dim);
	}

	.still {
		display: block;
		grid-column: 2;
		grid-row: 1 / span 2;
		align-self: start;
		width: 5.5rem;
		padding: 0;
		margin: 0.15rem 0 0;
		border: none;
		border-radius: 2px;
		background: none;
		line-height: 0;
		cursor: zoom-in;
		overflow: hidden;
		& img {
			display: block;
			width: 100%;
			aspect-ratio: 4 / 3;
			object-fit: cover;
			object-position: center;
		}
	}

	.turn {
		grid-column: 1;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.3rem 0.55rem;
		margin: 0;
		font-size: 0.78rem;
		line-height: 1.35;
		color: var(--fg-dim);
	}

	.event {
		font-style: italic;
	}

	.span {
		margin-left: 0.5rem;
		font-family: var(--ui);
		font-size: 0.72rem;
		font-weight: 500;
		letter-spacing: 0.02em;
		font-variant-numeric: tabular-nums;
		color: var(--fg-faint);
	}

	.turn-year {
		font-family: var(--ui);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		color: var(--fg);
	}

	.ep {
		color: var(--k);
		text-decoration: none;
		border-bottom: 1px solid color-mix(in srgb, var(--k) 35%, transparent);
		&:hover {
			border-bottom-color: var(--k);
		}
		&.dead {
			color: var(--fg-faint);
			border-bottom: none;
		}
	}
</style>
