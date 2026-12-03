<script lang="ts">
	/**
	 * How an episode moves the people in it (`episode` set), or which episodes moved one
	 * person (`person` set). Data: `$lib/episodeArcs`.
	 */
	import { resolve } from '$app/paths';
	import { byId } from '$lib/people';
	import { effectsInEpisode, effectsOnPerson, type ArcEffect } from '$lib/episodeArcs';
	import { episodeQueryForTitle } from '$lib/lifeArcView';
	import { EP_QUERY } from '$lib/readingState.svelte';

	let { episode, person, ko = false }: { episode?: string; person?: string; ko?: boolean } = $props();

	type Row = { key: string; who: string; whoId: string; episode: string; fx: ArcEffect };

	let rows = $derived.by<Row[]>(() => {
		if (episode) {
			return effectsInEpisode(episode).map((fx) => ({ key: fx.person, who: nameOf(fx.person), whoId: fx.person, episode, fx }));
		}
		return person ? effectsOnPerson(person).map(({ episode: ep, effect }) => ({ key: ep, who: nameOf(effect.person), whoId: effect.person, episode: ep, fx: effect })) : [];
	});

	function nameOf(id: string): string {
		const p = byId.get(id);
		return (ko && p?.korean) || p?.name || id;
	}

	function readHref(title: string): string | null {
		const q = episodeQueryForTitle(title);
		return q ? `${resolve('/read')}?${EP_QUERY}=${encodeURIComponent(q)}` : null;
	}
</script>

{#if rows.length}
	<ol class="fx">
		{#each rows as r (r.key)}
			<li>
				<p class="head">
					{#if episode}
						<a href="{resolve('/wiki')}?id={r.whoId}">{r.who}</a>
					{:else if readHref(r.episode)}
						<a href={readHref(r.episode)}>{r.episode}</a>
					{:else}
						{r.episode}
					{/if}
					<span class="step">{r.fx.before} <span aria-hidden="true">→</span> {r.fx.after}</span>
				</p>
				<p class="body">{ko ? r.fx.effectKo : r.fx.effect}</p>
			</li>
		{/each}
	</ol>
{/if}

<style>
	.fx {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.7rem;
	}

	li {
		padding-left: 0.8rem;
		border-left: 2px solid color-mix(in srgb, var(--fg) 16%, transparent);
	}

	p {
		margin: 0;
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.2rem 0.7rem;
		font-family: var(--serif);
		font-size: 1.02rem;
		color: var(--fg-strong);

		a {
			color: inherit;
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
	}

	.step {
		font-family: var(--ui);
		font-size: 0.75rem;
		color: var(--fg-faint);
	}

	.body {
		margin-top: 0.15rem;
		font-size: 0.92rem;
		line-height: 1.5;
		color: var(--fg-dim);
	}
</style>
