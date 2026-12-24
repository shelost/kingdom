<script lang="ts">
	import { resolve } from '$app/paths';
	import FactionMark from '$lib/components/FactionMark.svelte';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { plateTab, reading } from '$lib/readingState.svelte';
	import {
		FACTIONS,
		MARKS,
		ORDER,
		YEARS,
		activeIn,
		bondsOf,
		factionById,
		stopIn,
		type Faction,
		type FactionId,
		type Stop
	} from '$lib/breaking/factions';

	let picked = $state<FactionId | null>(null);
	let year = $state<number | null>(null);
	let panel = $state<HTMLElement>();

	const ko = $derived(reading.lang === 'ko');
	const list = ORDER.map((id) => factionById(id));
	const chosen = $derived(picked ? factionById(picked) : null);
	const bonds = $derived(picked ? bondsOf(picked) : []);
	const events = $derived(MARKS.filter((m) => m.year === year));
	const shown = $derived(FACTIONS.filter((f) => year === null || activeIn(f, year)));

	/** The plot keeps a margin on every side, so an emblem and its name never leave it. */
	const left = (x: number) => 12 + x * 0.76;
	const top = (y: number) => 90 - y * 0.81;
	const years = (f: Faction) => (ko ? f.years.replace('c. ', '약 ') : f.years);
	const at = (s: Stop) => `${left(s.x)},${top(s.y)}`;

	function pick(id: FactionId) {
		picked = picked === id ? null : id;
		/* On a phone the panel starts under the graph: bring its first lines up into view. */
		if (!picked || innerWidth >= 900) return;
		requestAnimationFrame(() => {
			const y = panel?.getBoundingClientRect().top ?? 0;
			if (y > innerHeight * 0.65) scrollBy({ top: y - innerHeight * 0.55, behavior: 'smooth' });
		});
	}

	function choose(y: number | null) {
		year = y;
		picked = null;
	}

	/** A faction stays lit when nothing is picked, when it is the one, or when something passed between the two. */
	function lit(id: FactionId): boolean {
		return !picked || picked === id || bonds.some((b) => b.a === id || b.b === id);
	}
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (picked = null)} />

{#snippet t(en: string, k: string)}
	{#if ko}
		{k}
	{:else}
		{en}
		{#if reading.lang === 'both'}
			<span class="alt" lang="ko">{k}</span>
		{/if}
	{/if}
{/snippet}

{#snippet row(f: Faction, en: string, k: string, note: string)}
	<button type="button" class="row" onclick={() => pick(f.id)}>
		<span class="mark"><FactionMark id={f.id} hex={f.hex} /></span>
		<span class="words">
			<b>{ko ? f.ko : f.en}</b>
			<span class="line">{@render t(en, k)}</span>
		</span>
		<span class="note">{note}</span>
	</button>
{/snippet}

<svelte:head>
	<title>{plateTab('Breaking', '대한사람')} · {plateTab('Factions', '세력')} · {plateTab('King for All', '삼한왕검')}</title>
	<meta
		name="description"
		content="Nine factions of Korea's last dynasty, 1876–1910, placed by what they wanted the country to become and whose help they would take."
	/>
</svelte:head>

<main class="page">
	<SiteNavSpace />
	<header class="head">
		<a href={resolve('/stories/our-land')}>{plateTab('Breaking', '대한사람')}</a>
		<h1>{plateTab('Factions', '세력')}</h1>
		<p class="lede">
			{@render t(
				'From the first treaty in 1876 to the annexation in 1910: what should Korea become, and whose help should it take?',
				'1876년 첫 조약부터 1910년 병합까지. 나라를 어떻게 바꿀 것인가, 그리고 누구의 손을 빌릴 것인가.'
			)}
		</p>
	</header>

	<div class="years" role="group" aria-label={plateTab('Year', '연도')}>
		<button type="button" aria-pressed={year === null} onclick={() => choose(null)}>{plateTab('All years', '모든 해')}</button>
		{#each YEARS as y (y)}
			<button type="button" aria-pressed={year === y} onclick={() => choose(y)}>{y}</button>
		{/each}
	</div>

	<div class="split">
		<section class="graph" aria-label={plateTab('Where each faction stood', '세력의 자리')}>
			<p class="end top">{plateTab('Lean on a foreign power', '외세에 기댄다')}</p>
			<p class={['end', 'left', { turned: reading.lang === 'en' }]}>{plateTab('Keep the old order', '옛 질서를 지킨다')}</p>
			<div class="plot">
				<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
					<path class="cross" d="M50 0V100M0 {top(50)}H100" />
					{#if chosen}
						{@const here = stopIn(chosen, year)}
						{#each bonds as b (b.en)}
							{@const other = factionById(b.a === chosen.id ? b.b : b.a)}
							{#if shown.includes(other)}
								<path class="tie" d="M{at(here)}L{at(stopIn(other, year))}" />
							{/if}
						{/each}
						<path class="trail" style:stroke={chosen.hex} d="M{chosen.stops.map(at).join('L')}" />
					{/if}
				</svg>
				{#if chosen && chosen.stops.length > 1}
					{#each chosen.stops as s (s.year)}
						{#if s !== stopIn(chosen, year)}
							<span class="stop" style:left="{left(s.x)}%" style:top="{top(s.y)}%" style:--c={chosen.hex}>{s.year}</span>
						{/if}
					{/each}
				{/if}
				{#each FACTIONS as f (f.id)}
					{@const s = stopIn(f, year)}
					{@const here = shown.includes(f)}
					<button
						type="button"
						class={['token', { on: picked === f.id, dim: !lit(f.id), gone: !here }]}
						style:left="{left(s.x)}%"
						style:top="{top(s.y)}%"
						disabled={!here}
						aria-hidden={!here}
						aria-pressed={picked === f.id}
						onclick={() => pick(f.id)}
					>
						<span class="mark"><FactionMark id={f.id} hex={f.hex} /></span>
						<span class="name">{ko ? f.ko : f.en}</span>
						{#if year === null}
							<span class="sub">{years(f)}</span>
						{:else if s.with}
							<span class="sub">{ko ? `${s.with.ko}에 기댄다` : `with ${s.with.en}`}</span>
						{/if}
					</button>
				{/each}
			</div>
			<p class="end right">{plateTab('Build a new state', '새 나라를 세운다')}</p>
			<p class="end bottom">{plateTab('Stand alone', '홀로 선다')}</p>
		</section>

		<section class="panel" bind:this={panel} aria-live="polite">
			{#if chosen}
				<button type="button" class="back" onclick={() => (picked = null)}>
					{year === null ? plateTab('All factions', '모든 세력') : year}
				</button>
				<div class="title">
					<span class="mark big"><FactionMark id={chosen.id} hex={chosen.hex} /></span>
					<div>
						<h2>{@render t(chosen.en, chosen.ko)}</h2>
						<p class="dim">{years(chosen)}</p>
					</div>
				</div>
				<p>{@render t(chosen.wantEn, chosen.wantKo)}</p>
				<p class="dim">{chosen.people.map((p) => (ko ? p.ko : p.en)).join(', ')}</p>
				<details>
					<summary>{plateTab('Why it stands here', '왜 이 자리인가')}</summary>
					<p>{@render t(chosen.whyEn, chosen.whyKo)}</p>
				</details>
				<details>
					<summary>{plateTab('With the others', '다른 세력과')}</summary>
					<ul>
						{#each bonds as b (b.en)}
							{@const other = factionById(b.a === chosen.id ? b.b : b.a)}
							<li>
								<span class="mark small"><FactionMark id={other.id} hex={other.hex} /></span>
								<span><b>{ko ? other.ko : other.en}.</b> {@render t(b.en, b.ko)}</span>
							</li>
						{/each}
					</ul>
				</details>
				<details>
					<summary>{plateTab('Year by year', '해마다')}</summary>
					<ul>
						{#each MARKS.filter((m) => m.faction === chosen.id).sort((a, b) => a.year - b.year) as m (m.id)}
							<li><span class="y">{m.year}</span><span>{@render t(m.en, m.ko)}</span></li>
						{/each}
					</ul>
				</details>
				<details>
					<summary>{plateTab('The emblem', '문장')}</summary>
					<p>{@render t(chosen.emblem.en, chosen.emblem.ko)}</p>
					<p class="dim">
						{#if chosen.emblem.from === 'own'}
							{@render t('Redrawn from their own.', '실제로 쓰던 것을 다시 그렸다.')}
						{:else}
							{@render t('Drawn for this page. They never used it.', '이 페이지를 위해 그렸다. 당시에 쓰인 문장이 아니다.')}
						{/if}
					</p>
				</details>
			{:else if year !== null}
				<h2 class="when">{year}</h2>
				{#each events as m (m.id)}
					{@render row(factionById(m.faction), m.en, m.ko, '')}
				{/each}
			{:else}
				{#each list as f (f.id)}
					{@render row(f, f.shortEn, f.shortKo, years(f))}
				{/each}
			{/if}
		</section>
	</div>
</main>

<style>
	.page {
		max-width: 80rem;
		margin: 0 auto;
		padding: 0 1.25rem 5rem;
		color: var(--fg);
	}
	.head a {
		display: inline-block;
		margin-top: 0.5rem;
		color: var(--gold);
		text-decoration: none;
	}
	h1 {
		margin: 0.2rem 0 0;
		font-family: var(--serif);
		font-size: clamp(2.2rem, 5vw, 3.4rem);
		font-weight: 500;
		letter-spacing: -0.02em;
	}
	.lede {
		max-width: 40rem;
		margin: 0.5rem 0 0;
		font-size: 1.08rem;
		line-height: 1.45;
		text-wrap: balance;
	}
	.alt {
		display: block;
		margin-top: 0.15rem;
		color: var(--fg-dim);
		font-size: 0.86em;
		font-weight: var(--weight-body);
		line-height: 1.4;
	}
	.dim {
		color: var(--fg-dim);
	}

	.years {
		display: flex;
		gap: 0.15rem;
		margin: 1.4rem -1.25rem 0;
		padding: 0 1.25rem;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.years button {
		flex: none;
		padding: 0.45rem 0.6rem;
		border: 0;
		border-radius: var(--radius-pill);
		background: none;
		color: var(--fg-dim);
		font: inherit;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
	}
	.years button:hover {
		color: var(--fg-strong);
	}
	.years button[aria-pressed='true'] {
		background: var(--highlight);
		color: var(--on-highlight);
	}

	.split {
		display: grid;
		gap: 1.5rem;
		margin-top: 0.9rem;
	}

	/* The two questions are the four edges; the plot sits between them. */
	.graph {
		display: grid;
		grid-template:
			'. top .' auto
			'left plot right' auto
			'. bottom .' auto / auto minmax(0, 1fr) auto;
		gap: 0.4rem;
	}
	.end {
		margin: 0;
		color: var(--fg-dim);
		text-align: center;
	}
	.end.top {
		grid-area: top;
	}
	.end.bottom {
		grid-area: bottom;
	}
	.end.left,
	.end.right {
		align-self: center;
		writing-mode: vertical-rl;
	}
	.end.left {
		grid-area: left;
	}
	/* Latin reads up the left edge; Hangul stands upright on both. */
	.end.turned {
		transform: rotate(180deg);
	}
	.end.right {
		grid-area: right;
	}
	.plot {
		grid-area: plot;
		position: relative;
		height: clamp(27rem, 118vw, 33rem);
		border-radius: var(--widget-radius);
		background: var(--panel-sunken);
	}
	.plot svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.plot path {
		fill: none;
		vector-effect: non-scaling-stroke;
	}
	.cross {
		stroke: var(--hairline);
		stroke-width: 1;
	}
	.tie {
		stroke: var(--fg-faint);
		stroke-width: 1;
		opacity: 0.6;
	}
	.trail {
		stroke-width: 2;
		stroke-dasharray: 2 5;
		stroke-linecap: round;
	}
	.stop {
		position: absolute;
		padding: 0.05rem 0.35rem;
		border-radius: var(--radius-pill);
		background: var(--panel-sunken);
		box-shadow: inset 0 0 0 1.5px var(--c);
		color: var(--fg);
		font-size: 0.72rem;
		font-variant-numeric: tabular-nums;
		transform: translate(-50%, -50%);
	}

	/* The emblem's centre is the point on the graph; the name hangs below it. */
	.token {
		--size: 2.6rem;
		position: absolute;
		display: grid;
		justify-items: center;
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		color: var(--fg);
		font: inherit;
		font-size: 0.75rem;
		line-height: 1.2;
		white-space: nowrap;
		cursor: pointer;
		transform: translate(-50%, calc(var(--size) / -2));
	}
	.token .mark {
		width: var(--size);
		height: var(--size);
	}
	.token .name {
		margin-top: 0.3rem;
	}
	.token .sub {
		display: none;
		color: var(--fg-faint);
	}
	.token.on .name {
		color: var(--fg-strong);
		font-weight: var(--weight-strong);
	}
	.token.dim {
		opacity: 0.28;
	}
	.token.gone {
		opacity: 0;
		pointer-events: none;
	}
	.token:focus-visible {
		outline: 2px solid var(--fg);
		outline-offset: 4px;
		border-radius: var(--control-radius);
	}
	:global(html[data-animated='on']) .token {
		transition:
			left 700ms var(--ease),
			top 700ms var(--ease),
			opacity 300ms var(--ease);
	}

	.panel {
		min-width: 0;
		line-height: 1.45;
	}
	.panel p {
		margin: 0.6rem 0 0;
	}
	.row {
		display: grid;
		grid-template-columns: 2.4rem minmax(0, 1fr) auto;
		gap: 0.85rem;
		align-items: center;
		width: 100%;
		margin: 0;
		padding: 0.45rem 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		line-height: 1.35;
		text-align: left;
		cursor: pointer;
	}
	.row .mark {
		width: 2.4rem;
		height: 2.4rem;
	}
	.row b,
	.row .line {
		display: block;
	}
	.row .line,
	.row .note {
		color: var(--fg-dim);
	}
	.row:hover .line {
		color: var(--fg);
	}
	.row .note {
		align-self: start;
		color: var(--fg-faint);
		font-variant-numeric: tabular-nums;
	}
	.back {
		margin: 0 0 0.8rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--fg-dim);
		font: inherit;
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}
	.back:hover {
		color: var(--fg-strong);
	}
	.title {
		display: grid;
		grid-template-columns: 5rem minmax(0, 1fr);
		gap: 1rem;
		align-items: center;
	}
	.title p {
		margin: 0.1rem 0 0;
	}
	h2 {
		margin: 0;
		font-family: var(--serif);
		font-size: 1.6rem;
		font-weight: 500;
		line-height: 1.15;
	}
	h2.when {
		margin-bottom: 0.5rem;
	}
	.mark.big {
		width: 5rem;
		height: 5rem;
	}
	.mark.small {
		width: 1.7rem;
		height: 1.7rem;
	}
	details {
		margin-top: 0.9rem;
	}
	details + details {
		margin-top: 0.5rem;
	}
	summary {
		color: var(--fg-strong);
		cursor: pointer;
	}
	details ul {
		margin: 0.4rem 0 0.8rem;
		padding: 0;
		list-style: none;
	}
	details li {
		display: grid;
		grid-template-columns: 2.2rem minmax(0, 1fr);
		gap: 0.6rem;
		padding: 0.35rem 0;
	}
	.y {
		color: var(--gold);
		font-variant-numeric: tabular-nums;
	}

	@media (min-width: 900px) {
		.split {
			grid-template-columns: minmax(0, 1fr) 23rem;
			gap: 2.5rem;
			align-items: start;
		}
		.plot {
			height: clamp(33rem, 62vh, 42rem);
		}
		.token {
			--size: 4rem;
			font-size: 0.86rem;
		}
		.token .sub {
			display: block;
			margin-top: 0.1rem;
			font-size: 0.75rem;
			font-variant-numeric: tabular-nums;
		}
	}
	@media (max-width: 720px) {
		.page {
			padding-bottom: 8rem;
		}
	}
</style>
