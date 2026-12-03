<script lang="ts">
	import { resolve } from '$app/paths';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { GAMES } from '$lib/games/catalog';
	import { reading } from '$lib/readingState.svelte';

	const ko = $derived(reading.lang === 'ko');
	const t = (en: string, k: string) => (ko ? k : en);
	const BASIS = {
		record: { en: 'Record', ko: '기록', color: '#7fb0ff' },
		legend: { en: 'Legend', ko: '전승', color: '#e3b23c' },
		invention: { en: 'Invention', ko: '창작', color: '#d08be0' },
		mixed: { en: 'Record and invention', ko: '기록과 창작', color: '#9fd3a8' }
	} as const;
	const ready = $derived(GAMES.filter((g) => g.status === 'ready').length);
	const href = (g: (typeof GAMES)[number]) => (resolve as (p: string) => string)(g.href ?? `/games/${g.id}`);
</script>

<svelte:head>
	<title>{t('Games', '놀이')} · King for All</title>
	<meta
		name="description"
		content="Play the chronicle: walk the Moon Palace, duel as Yushin or Gyebek, ride Haemosu's dragon car, defend Ansi, throw the yut sticks."
	/>
</svelte:head>

<main class="hub">
	<SiteNavSpace />
	<header class="head">
		<h1>{t('Games', '놀이')}</h1>
		<p>
			{t(
				'The chronicle, played. Each game says on its card what is record, what is legend and what we made up.',
				'연대기를 직접 해 봅니다. 놀이마다 무엇이 기록이고 전승이며 창작인지 적어 두었습니다.'
			)}
		</p>
		<small>{ready} / {GAMES.length} {t('playable', '플레이 가능')}</small>
	</header>

	<ul class="grid">
		{#each GAMES as g (g.id)}
			{@const b = BASIS[g.basis.kind]}
			<li>
				{#if g.status === 'ready'}
					<a class="card" href={href(g)} style:--tint={g.tint}>
						<span class="art"><span class="material-symbols-outlined" aria-hidden="true">{g.icon}</span></span>
						<span class="body">
							<span class="name">
								<strong>{t(g.en, g.ko)}</strong>
								<em>{t(g.ko, g.en)}</em>
							</span>
							<span class="genre">{t(g.genre.en, g.genre.ko)}</span>
							<span class="blurb">{t(g.blurb.en, g.blurb.ko)}</span>
							<span class="tag" style:--c={b.color}>{t(b.en, b.ko)}</span>
						</span>
					</a>
				{:else}
					<div class="card soon" style:--tint={g.tint} aria-disabled="true">
						<span class="art"><span class="material-symbols-outlined" aria-hidden="true">{g.icon}</span></span>
						<span class="body">
							<span class="name">
								<strong>{t(g.en, g.ko)}</strong>
								<em>{t(g.ko, g.en)}</em>
							</span>
							<span class="genre">{t(g.genre.en, g.genre.ko)}</span>
							<span class="blurb">{t(g.blurb.en, g.blurb.ko)}</span>
							<span class="tag wait">{t('Being built', '만드는 중')}</span>
						</span>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
</main>

<style lang="scss">
	.hub {
		min-height: 100dvh;
		padding: 0 max(1.1rem, env(safe-area-inset-right, 0px)) calc(4rem + var(--tabbar-space, 0px)) max(1.1rem, env(safe-area-inset-left, 0px));
		font-family: var(--ui, system-ui, sans-serif);
		color: var(--fg);
	}
	.head {
		max-width: 72rem;
		margin: 1.2rem auto 1.6rem;
		h1 {
			margin: 0 0 0.4rem;
			font-family: var(--serif, Georgia, serif);
			font-size: clamp(2rem, 5vw, 3rem);
			letter-spacing: -0.01em;
		}
		p {
			margin: 0 0 0.5rem;
			max-width: 44rem;
			line-height: 1.55;
			opacity: 0.82;
		}
		small {
			opacity: 0.6;
			font-variant-numeric: tabular-nums;
		}
	}
	.grid {
		max-width: 72rem;
		margin: 0 auto;
		padding: 0;
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(17.5rem, 1fr));
		gap: 0.9rem;
	}
	.card {
		display: flex;
		flex-direction: column;
		height: 100%;
		border-radius: 1rem;
		overflow: hidden;
		background: var(--panel);
		border: 1px solid var(--hairline);
		box-shadow: var(--shadow-soft);
		color: inherit;
		text-decoration: none;
		transition:
			transform 0.18s ease,
			border-color 0.18s ease;
		&:not(.soon):hover,
		&:not(.soon):focus-visible {
			transform: translateY(-3px);
			border-color: color-mix(in srgb, var(--tint) 70%, transparent);
		}
		&.soon {
			opacity: 0.55;
		}
	}
	.art {
		display: grid;
		place-items: center;
		height: 7.2rem;
		background:
			radial-gradient(120% 140% at 20% 0%, color-mix(in srgb, var(--tint) 85%, #fff) 0%, transparent 60%),
			linear-gradient(135deg, var(--tint), color-mix(in srgb, var(--tint) 45%, #000));
		color: rgba(255, 255, 255, 0.94);
		.material-symbols-outlined {
			font-size: 3.2rem;
			filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.35));
		}
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		padding: 0.85rem 1rem 1rem;
		flex: 1;
	}
	.name {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		flex-wrap: wrap;
		strong {
			font-size: 1.08rem;
		}
		em {
			font-style: normal;
			font-size: 0.82rem;
			opacity: 0.6;
		}
	}
	.genre {
		font-size: 0.72rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		opacity: 0.6;
	}
	.blurb {
		font-size: 0.88rem;
		line-height: 1.5;
		opacity: 0.86;
		flex: 1;
	}
	.tag {
		align-self: flex-start;
		margin-top: 0.3rem;
		padding: 0.12rem 0.55rem;
		border-radius: 999px;
		border: 1px solid var(--c, currentColor);
		color: var(--c, inherit);
		font-size: 0.68rem;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		&.wait {
			opacity: 0.7;
		}
	}
</style>
