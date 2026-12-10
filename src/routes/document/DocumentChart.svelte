<script lang="ts">
	/**
	 * The essay's three figures, drawn here because the markdown cannot hold them.
	 * The numbers were measured on 9 December 2026: commits from `git log main`
	 * (merges left out, classed by their Co-Authored-By trailer), quotes from the
	 * source line of every quote block in `story.json`.
	 */
	let { chart }: { chart: string } = $props();

	const MONTHS = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	const SERIES = [
		{ id: 'own', label: 'The author', counts: [5, 1, 7, 14, 0] },
		{ id: 'cursor', label: 'Cursor agents', counts: [8, 30, 24, 10, 1] },
		{ id: 'claude', label: 'Claude Code', counts: [0, 0, 0, 0, 329] }
	];
	const monthTotal = (i: number) => SERIES.reduce((s, r) => s + r.counts[i], 0);
	const peakMonth = Math.max(...MONTHS.map((_, i) => monthTotal(i)));
	const claudeTotal = SERIES[2].counts.reduce((a, b) => a + b, 0);
	const before = MONTHS.slice(0, 4).reduce((s, _, i) => s + monthTotal(i), 0);

	const QUOTES = [
		{ book: 'Samguk Sagi', n: 50, focus: true },
		{ book: 'Samguk Yusa', n: 13, focus: true },
		{ book: 'Nihon Shoki', n: 8 },
		{ book: 'Steles and epitaphs', n: 8 },
		{ book: 'Old and New Book of Tang', n: 8 },
		{ book: 'Zizhi Tongjian', n: 6 },
		{ book: 'Buddhist sutras', n: 4 },
		{ book: 'Shaman songs', n: 3 },
		{ book: 'Three Kingdoms record, Book of Sui', n: 3 },
		{ book: 'Hwarang Segi', n: 1 }
	];
	const quoteTotal = QUOTES.reduce((s, r) => s + r.n, 0);
	const quotePeak = Math.max(...QUOTES.map((r) => r.n));

	const REALMS = [
		{ name: 'Land of the Living', ko: '이승', lord: 'Lord: Sobyul, won by a trick', who: 'Ibiga, Haemosu, Samsin', note: 'Where the wars are fought' },
		{ name: 'Land of the Dead', ko: '저승', lord: 'Lord: Daebyul, the honest twin', who: 'Yumla, Bari, Gusamsin', note: 'Kangrim and Haewonmek' },
		{ name: 'Western Flower Field', ko: '서천꽃밭', lord: 'Lord: Hallakgungi', who: 'Flowers of life and of ruin', note: 'grow in the same rows' }
	];
</script>

{#if chart === 'realms'}
	<figure>
		<svg viewBox="0 0 760 370" role="img" aria-label="Hannim stands above all four realms and lives in none">
			<text class="title" x="20" y="30">Hannim stands above all four realms and lives in none</text>
			<g class="wire">
				<path d="M380 108V146" />
				<path d="M380 220V242M140 242H620M140 242V262M380 242V262M620 242V262" />
			</g>
			<rect class="hannim" x="210" y="50" width="340" height="58" rx="10" />
			<text class="name" x="380" y="75" text-anchor="middle">Hannim (한님)</text>
			<text class="quiet" x="380" y="94" text-anchor="middle">The Creator. Above every realm, resident in none</text>

			<rect class="box" x="160" y="146" width="440" height="74" rx="10" />
			<text class="name" x="380" y="170" text-anchor="middle">Hanul (하늘), the cloud court</text>
			<text x="380" y="188" text-anchor="middle">The Heaven–Earth King (retired) and Hwanung,</text>
			<text x="380" y="205" text-anchor="middle">the three warriors and the three ministers</text>
			<text class="quiet" x="392" y="236">a court above them, not a fourth country</text>

			{#each REALMS as r, i (r.name)}
				{@const x = 32 + i * 240}
				<rect class="box" {x} y="262" width="216" height="92" rx="10" />
				<text class="name" x={x + 108} y="287" text-anchor="middle">{r.name} ({r.ko})</text>
				<text x={x + 108} y="305" text-anchor="middle">{r.lord}</text>
				<text x={x + 108} y="322" text-anchor="middle">{r.who}</text>
				<text class="quiet" x={x + 108} y="339" text-anchor="middle">{r.note}</text>
			{/each}
		</svg>
	</figure>
{:else if chart === 'commits'}
	<figure>
		<svg viewBox="0 0 760 372" role="img" aria-label="Claude Code made {claudeTotal} commits in December, more than the four months before it">
			<text class="title" x="20" y="30">Claude Code made {claudeTotal} commits in December; the four months before it, {before}</text>
			<text class="quiet" x="20" y="50">Commits of work on main by month, August to December 2026, merges left out</text>
			{#each SERIES as s, i (s.id)}
				<rect class="s-{s.id}" x={20 + i * 160} y="66" width="12" height="12" rx="2" />
				<text x={38 + i * 160} y="76">{s.label}</text>
			{/each}
			<line class="axis" x1="80" x2="736" y1="330" y2="330" />
			{#each MONTHS as m, i (m)}
				{@const x = 110 + i * 128}
				{#each SERIES as s, j (s.id)}
					{@const below = SERIES.slice(0, j).reduce((t, q) => t + q.counts[i], 0)}
					{#if s.counts[i] > 0}
						<rect
							class="s-{s.id}"
							{x}
							y={330 - ((below + s.counts[i]) / peakMonth) * 220}
							width="72"
							height={(s.counts[i] / peakMonth) * 220}
						>
							<title>{m}: {s.label}, {s.counts[i]} commits</title>
						</rect>
					{/if}
				{/each}
				<text class="value" x={x + 36} y={330 - (monthTotal(i) / peakMonth) * 220 - 8} text-anchor="middle">{monthTotal(i)}</text>
				<text class="quiet" x={x + 36} y="350" text-anchor="middle">{m}</text>
			{/each}
		</svg>
		<figcaption>git log of main, 1 August to 9 December 2026 · commits classed by their Co-Authored-By trailer</figcaption>
	</figure>
{:else if chart === 'sources'}
	<figure>
		<svg viewBox="0 0 760 396" role="img" aria-label="Half the chronicle's record quotes come from the Samguk Sagi">
			<text class="title" x="20" y="30">Half the chronicle's record quotes come from the Samguk Sagi</text>
			<text class="quiet" x="20" y="50">The {quoteTotal} record quotes set into the chronicle, by the book they quote</text>
			<line class="axis" x1="300" x2="300" y1="76" y2="374" />
			{#each QUOTES as r, i (r.book)}
				{@const y = 82 + i * 30}
				{@const w = (r.n / quotePeak) * 360}
				<text class={r.focus ? 'name' : 'quiet'} x="288" y={y + 13} text-anchor="end">{r.book}</text>
				<rect class={r.focus ? 's-claude' : 's-own'} x="300" {y} width={w} height="18" rx="3">
					<title>{r.book}: {r.n} of {quoteTotal} quotes</title>
				</rect>
				<text class={r.focus ? 'value' : ''} x={308 + w} y={y + 13}>{r.n} ({Math.round((r.n / quoteTotal) * 100)}%)</text>
			{/each}
		</svg>
		<figcaption>story.json, the source line of every quote block · counted 9 December 2026</figcaption>
	</figure>
{/if}

<style lang="scss">
	figure {
		margin: 1.6rem 0 1.8rem;
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
		font-family: var(--ui);
		font-size: 12.5px;
	}

	text {
		fill: var(--fg);
	}

	.title {
		font-size: 15px;
		font-weight: 600;
		fill: var(--fg-strong);
	}

	.name,
	.value {
		font-weight: 600;
		fill: var(--fg-strong);
	}

	.quiet {
		font-size: 11.5px;
		fill: var(--fg-faint);
	}

	.wire path {
		fill: none;
		stroke: var(--fg-faint);
		stroke-width: 1.25;
	}

	.axis {
		stroke: var(--fg-faint);
	}

	.box {
		fill: none;
		stroke: var(--fg-faint);
		stroke-width: 1.25;
	}

	.hannim {
		fill: color-mix(in srgb, var(--gold) 12%, transparent);
		stroke: var(--gold);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}

	.s-claude {
		fill: var(--gold);
	}

	.s-cursor {
		fill: color-mix(in srgb, var(--gold) 45%, var(--fg-faint));
	}

	.s-own {
		fill: color-mix(in srgb, var(--fg-faint) 55%, transparent);
	}

	figcaption {
		margin-top: 0.4rem;
		font-family: var(--ui);
		font-size: 0.78rem;
		color: var(--fg-faint);
	}
</style>
