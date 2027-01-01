<!-- A story told over several books: its books, and the rooms of its world where it has them. -->
<script lang="ts">
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import StoryFace from '$lib/components/StoryFace.svelte';
	import { plateTab, reading } from '$lib/readingState.svelte';
	import { staticAsset } from '$lib/staticAsset.svelte';
	import type { Saga } from '$lib/stories';

	let { saga }: { saga: Saga } = $props();

	const episodes = $derived(saga.books.reduce((n, b) => n + b.episodes, 0));
	/** In reading order, with the main one, where there is one, brought to the front. */
	const books = $derived(
		saga.books.map((b, i) => ({ ...b, n: i + 1 })).sort((a, b) => Number(b.id === saga.main) - Number(a.id === saga.main))
	);
</script>

<main class="saga">
	<SiteNavSpace />
	<a class="back" href="/stories">{plateTab('← All stories', '← 모든 이야기')}</a>

	<header>
		<StoryFace face={saga.face} size={104} />
		<div>
			<h1>
				{reading.lang === 'ko' ? saga.ko : saga.title}
				{#if reading.lang === 'both'}<span class="ko" lang="ko">{saga.ko}</span>{/if}
			</h1>
			<p>{plateTab(saga.line, saga.lineKo)}</p>
			<p class="count">{plateTab(`${saga.books.length} books · ${episodes} episodes`, `책 ${saga.books.length}권 · ${episodes}편`)}</p>
		</div>
	</header>

	<section aria-labelledby="books">
		<h2 id="books">{plateTab('Books', '책')}</h2>
		<ul class="books" class:around={saga.main}>
			{#each books as b (b.id)}
				<li class:main={b.id === saga.main} style:--accent={b.accent}>
					<a href={b.href}>
						{#if b.cover}<img src={staticAsset(b.cover.src)} alt={b.cover.alt} loading="lazy" style:object-position="50% {b.cover.at ?? 28}%" />{:else if b.script}<span class="script" lang={b.script.lang} dir="auto" aria-hidden="true">{b.script.text}</span>{/if}
						<div>
							{#if saga.main}
								<p class="place">
									{#if b.id === saga.main}{plateTab(`The main story · Book ${b.n}`, `중심 이야기 · ${b.n}권`)}{:else}{plateTab(`Book ${b.n}`, `${b.n}권`)}{/if}
								</p>
							{/if}
							<h3>
								{reading.lang === 'ko' ? b.ko : b.title}
								{#if reading.lang === 'both'}<span class="ko" lang="ko">{b.ko}</span>{/if}
							</h3>
							<p>{plateTab(b.tagline, b.taglineKo ?? b.tagline)}</p>
							<p class="count">
								{b.years} · {b.sketch ? plateTab('Short outline', '짧은 개요') : plateTab(`${b.episodes} episodes`, `${b.episodes}편`)}
							</p>
						</div>
					</a>
				</li>
			{/each}
		</ul>
	</section>

	{#if saga.rooms}
		<section aria-labelledby="world">
			<h2 id="world">{plateTab('Its world', '이 세계')}</h2>
			<ul class="rooms">
				{#each saga.rooms as r (r.href)}
					<li>
						<a href={r.href}>
							<span class="material-symbols-outlined" aria-hidden="true">{r.icon}</span>
							{plateTab(r.en, r.ko)}
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</main>

<style lang="scss">
	.saga {
		min-height: 100dvh;
		max-width: 68rem;
		margin-inline: auto;
		padding: 0 max(1.25rem, env(safe-area-inset-right, 0px) + 1rem) calc(5rem + var(--tabbar-space, 0px))
			max(1.25rem, env(safe-area-inset-left, 0px) + 1rem);
		color: var(--fg);
		font-family: var(--ui);
	}

	a {
		color: inherit;
		text-decoration: none;
	}

	.back {
		display: inline-block;
		margin-top: 2rem;
		font-size: 0.82rem;
		color: var(--fg-dim);
		&:hover {
			color: var(--fg-strong);
		}
	}

	header {
		display: flex;
		align-items: center;
		gap: 1.5rem;
		margin: 1.5rem 0 0;
	}

	h1 {
		margin: 0 0 0.4rem;
		font-family: var(--serif);
		font-size: clamp(2rem, 5vw, 3rem);
		font-weight: 500;
		line-height: 1.1;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
	}

	p {
		max-width: 36rem;
		margin: 0;
		font-size: 0.92rem;
		line-height: 1.5;
		color: var(--fg-dim);
	}

	.count {
		margin-top: 0.3rem;
		font-size: 0.8rem;
		color: var(--fg-dim);
	}

	h2 {
		margin: 2.75rem 0 1rem;
		font-size: 1rem;
		font-weight: 600;
		color: var(--fg-strong);
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.books {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr));
		gap: 1.75rem 1.25rem;
	}

	.books img {
		display: block;
		width: 100%;
		aspect-ratio: 2;
		margin-bottom: 0.7rem;
		object-fit: cover;
		object-position: 50% 28%;
		border-radius: 10px;
		background: color-mix(in srgb, var(--fg) 6%, var(--bg));
	}

	/* the others stand in one row under the main one */
	.around {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
	}

	.script {
		display: grid;
		place-items: center;
		aspect-ratio: 2;
		margin-bottom: 0.7rem;
		border-radius: 10px;
		background: color-mix(in srgb, var(--accent) 22%, var(--bg));
		font-family: var(--serif);
		font-size: 2.1rem;
		line-height: 1;
		color: color-mix(in srgb, var(--accent) 45%, var(--fg-strong));
	}

	.main {
		grid-column: 1 / -1;
		margin-bottom: 0.75rem;
		a {
			display: grid;
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
			align-items: center;
			gap: 1.75rem;
		}
		img {
			margin-bottom: 0;
		}
		h3 {
			font-size: clamp(1.8rem, 4vw, 2.6rem);
			line-height: 1.1;
			margin-bottom: 0.6rem;
		}
		@media (max-width: 44rem) {
			a {
				grid-template-columns: minmax(0, 1fr);
				gap: 0.9rem;
			}
		}
	}

	.place {
		margin-bottom: 0.25rem;
		font-size: 0.8rem;
		color: var(--fg-dim);
	}

	h3 {
		margin: 0 0 0.2rem;
		font-family: var(--serif);
		font-size: 1.3rem;
		font-weight: 500;
		color: var(--fg-strong);
		a:hover & {
			text-decoration: underline;
			text-decoration-thickness: 1px;
			text-underline-offset: 0.2em;
		}
	}

	.ko {
		font-family: var(--ui);
		font-size: 0.6em;
		font-weight: 500;
		letter-spacing: 0;
		color: var(--fg-dim);
	}

	.rooms {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.rooms a {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.55rem 0.9rem 0.55rem 0.7rem;
		border-radius: var(--radius-pill);
		background: var(--bg-raised);
		box-shadow: 0 0 0 1px var(--hairline);
		font-size: 0.88rem;
		color: var(--fg-strong);
		&:hover {
			box-shadow: 0 0 0 1px color-mix(in srgb, var(--fg) 26%, transparent);
		}
		.material-symbols-outlined {
			font-size: 1.15rem;
			color: var(--fg-dim);
		}
	}

	@media (max-width: 34rem) {
		header {
			flex-direction: column;
			align-items: flex-start;
			gap: 1rem;
		}
	}
</style>
