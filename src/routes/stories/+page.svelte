<script lang="ts">
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import StoryFace from '$lib/components/StoryFace.svelte';
	import { plateTab, reading } from '$lib/readingState.svelte';
	import { STORIES } from '$lib/stories';
</script>

<svelte:head>
	<title>{plateTab('Stories', '이야기')} · {plateTab('King for All', '삼한왕검')}</title>
	<meta
		name="description"
		content={plateTab(
			'Every story as a card: Samhan, all of Korea’s history; Huaxia, China’s; YHWH, the Bible’s; then Persia, the steppe and Silicon Valley.',
			'모든 이야기를 한눈에. 한국의 역사 전체인 삼한, 중국의 화하, 성경의 야훼, 그리고 페르시아, 초원, 실리콘밸리.'
		)}
	/>
</svelte:head>

<main class="stories">
	<SiteNavSpace />

	<header>
		<h1>{plateTab('Stories', '이야기')}</h1>
		<p>{plateTab(`${STORIES.length} stories`, `이야기 ${STORIES.length}편`)}</p>
	</header>

	<ul>
		{#each STORIES as s (s.slug)}
			<li>
				<a href={s.href}>
					<StoryFace face={s.face} />
					<span class="name">{reading.lang === 'ko' ? s.ko : s.title}</span>
					{#if reading.lang === 'both'}<span class="line" lang="ko">{s.ko}</span>{/if}
					<span class="line">{plateTab(s.when, s.whenKo)}</span>
				</a>
			</li>
		{/each}
	</ul>
</main>

<style>
	.stories {
		min-height: 100dvh;
		max-width: 68rem;
		margin-inline: auto;
		padding: 0 max(1.25rem, env(safe-area-inset-right, 0px) + 1rem) calc(5rem + var(--tabbar-space, 0px))
			max(1.25rem, env(safe-area-inset-left, 0px) + 1rem);
		color: var(--fg);
	}

	header {
		margin: 3rem 0 1.5rem;
	}

	h1 {
		margin: 0 0 0.4rem;
		font-family: var(--serif);
		font-size: clamp(2.2rem, 5vw, 3rem);
		font-weight: 500;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
	}

	header p {
		margin: 0;
		font-family: var(--ui);
		font-size: 0.88rem;
		color: var(--fg-dim);
	}

	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(11.5rem, 1fr));
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		min-width: 0;
	}

	a {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
		min-width: 0;
		padding: 1.5rem 0.75rem 1.1rem;
		border-radius: 14px;
		background: var(--bg-raised);
		box-shadow: 0 0 0 1px var(--hairline);
		color: inherit;
		font-family: var(--ui);
		text-align: center;
		text-decoration: none;
		touch-action: manipulation;
		transition:
			box-shadow 0.14s ease,
			transform 0.12s cubic-bezier(0.23, 1, 0.32, 1);
	}

	a:active {
		transform: scale(0.97);
	}

	a:focus-visible {
		outline: 2px solid var(--fg-strong);
		outline-offset: 2px;
	}

	@media (hover: hover) and (pointer: fine) {
		a:hover {
			box-shadow:
				0 0 0 1px color-mix(in srgb, var(--fg) 22%, transparent),
				var(--shadow-lift);
		}
	}

	.name {
		max-width: 100%;
		margin-top: 0.6rem;
		font-size: 0.95rem;
		font-weight: 600;
		line-height: 1.3;
		color: var(--fg-strong);
		text-wrap: balance;
	}

	.line {
		max-width: 100%;
		overflow: hidden;
		font-size: 0.78rem;
		color: var(--fg-dim);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	@media (max-width: 30rem) {
		ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 0.5rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		a {
			transition: none;
		}

		a:active {
			transform: none;
		}
	}
</style>
