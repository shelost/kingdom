<script lang="ts">
	/**
	 * The map's kingdom stats, a game-style dialog for the year on the timeline (Heewon, 2026-12-09: "more
	 * visual so we can compare them"). On top, a board of bars, one row of realms per measure, so a glance
	 * compares them; below, a card per realm. The Korean kingdoms come first, the two foreign powers last.
	 *
	 * The bars are scaled to the largest Korean kingdom, so the peninsula's own rivals compare at a glance;
	 * Tang (and Yamato, where it is larger) runs off the scale, drawn with a broken end and how many times
	 * over it goes. Each figure says whether it is RECORD (a number the histories give) or an estimate.
	 */
	import { FOREIGN, realmStats, RESOURCE, type Figure, type RealmStats } from '$lib/kingdomStats';
	import { REALM_PROFILES, SCORE_KEYS, SCORES } from '$lib/realmProfiles';

	let { year, ko, onclose }: { year: number; ko: boolean; onclose: () => void } = $props();

	const cards = $derived(realmStats(year));
	/** The realms of this year that have a character to compare: the Korean kingdoms first, then the foreign powers. */
	const profiled = $derived(cards.filter((c) => REALM_PROFILES[c.id]));
	const home = $derived(cards.filter((c) => !FOREIGN.includes(c.id)));
	const away = $derived(cards.filter((c) => FOREIGN.includes(c.id)));

	type Measure = { key: string; icon: string; en: string; ko: string; short?: string; get: (c: RealmStats) => number | null; fig?: (c: RealmStats) => Figure | null };
	const MEASURES: Measure[] = [
		{ key: 'people', icon: 'groups', en: 'People (estimated)', ko: '인구 (추정)', short: 'People', get: (c) => c.people?.n ?? null, fig: (c) => c.people },
		{ key: 'households', icon: 'home', en: 'Households', ko: '호수', get: (c) => c.households?.n ?? null, fig: (c) => c.households },
		{ key: 'troops', icon: 'swords', en: 'Troops', ko: '병력', get: (c) => c.troops?.n ?? null, fig: (c) => c.troops },
		{ key: 'castles', icon: 'fort', en: 'Castles', ko: '성', get: (c) => c.castles?.n ?? null, fig: (c) => c.castles },
		{ key: 'land', icon: 'map', en: 'Land (map sites)', ko: '영토 (지역)', short: 'Land', get: (c) => c.land },
		{ key: 'resources', icon: 'diamond', en: 'Resources', ko: '자원', get: (c) => c.resources.reduce((a, r) => a + r.count, 0) },
		{ key: 'ports', icon: 'anchor', en: 'Ports', ko: '항구', get: (c) => c.ports },
		{ key: 'workshops', icon: 'construction', en: 'Crafting hubs', ko: '공방', get: (c) => c.workshops },
		{ key: 'lines', icon: 'shield', en: 'Defence lines', ko: '방어선', get: (c) => c.lines }
	];
	/** The scale of a measure: the largest Korean kingdom's (or anyone's, when no Korean realm has it). */
	const scale = (m: Measure) => Math.max(1, ...home.map((c) => m.get(c) ?? 0)) || Math.max(1, ...cards.map((c) => m.get(c) ?? 0));
	const shown = $derived(MEASURES.filter((m) => cards.some((c) => (m.get(c) ?? 0) > 0)));

	const fmt = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M` : n >= 10_000 ? `${Math.round(n / 1000)}k` : n.toLocaleString());
	const sureTag = (f: Figure | null | undefined) => (f ? (f.sure === 'record' ? (ko ? '기록' : 'record') : ko ? '추정' : 'est.') : '');

	let dialog: HTMLDialogElement;
	$effect(() => {
		dialog.showModal();
	});
</script>

{#snippet bar(m: Measure, c: RealmStats)}
	{@const v = m.get(c)}
	{@const max = scale(m)}
	{@const f = m.fig?.(c)}
	<div class="brow" style:--rc={c.color} title={f?.note}>
		<span class="who">{ko ? c.ko : c.en}</span>
		{#if v != null && v > 0}
			<span class="track" class:over={v > max}><i style:width="{Math.min(1, v / max) * 100}%"></i>{#if v > max}<em>×{(v / max).toFixed(v / max >= 10 ? 0 : 1)}</em>{/if}</span>
			<b>{fmt(v)}</b>
			{#if f}<small class:rec={f.sure === 'record'}>{sureTag(f)}</small>{:else}<small></small>{/if}
		{:else}
			<span class="track none"></span><b class="dim">—</b><small></small>
		{/if}
	</div>
{/snippet}

{#snippet card(c: RealmStats)}
	<article style:--rc={c.color}>
		<h3>{ko ? c.ko : c.en}</h3>
		{#if c.ruler}<p class="ruler">{ko ? c.ruler.ko : c.ruler.en}</p>{/if}
		<dl>
			{#each shown as m (m.key)}
				{@const v = m.get(c)}
				{@const f = m.fig?.(c)}
				<div title={f?.note}>
					<dt><span class="material-symbols-outlined" aria-hidden="true">{m.icon}</span>{ko ? m.ko.replace(/ \(.*\)/, '') : (m.short ?? m.en)}</dt>
					<dd>
						{#if v != null && v > 0}<span class="mini"><i style:width="{Math.min(1, v / scale(m)) * 100}%"></i></span><b>{m.key === 'households' || m.key === 'castles' ? v.toLocaleString() : fmt(v)}</b>{#if f}<small class:rec={f.sure === 'record'}>{sureTag(f)}</small>{/if}{:else}<b class="dim">—</b>{/if}
					</dd>
				</div>
			{/each}
		</dl>
		{#if c.resources.length}
			<ul class="res">
				{#each c.resources as r (r.kind)}
					<li class:sig={r.signature} style:--hc={RESOURCE[r.kind].color} title={ko ? RESOURCE[r.kind].goods.ko : RESOURCE[r.kind].goods.en}>
						<i></i>{ko ? RESOURCE[r.kind].ko : RESOURCE[r.kind].en}{#if r.count > 1}<span>×{r.count}</span>{/if}{#if r.signature}<b>★</b>{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</article>
{/snippet}

<dialog bind:this={dialog} class="stats" onclose={onclose} onclick={(e) => e.target === dialog && dialog.close()}>
	<header>
		<h2>{ko ? `${year}년 나라별 국력` : `The realms in ${year}`}</h2>
		<button class="x" aria-label={ko ? '닫기' : 'Close'} onclick={() => dialog.close()}><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
	</header>
	<section class="board" aria-label={ko ? '비교' : 'Comparison'}>
		{#each shown as m (m.key)}
			<div class="measure">
				<h4><span class="material-symbols-outlined" aria-hidden="true">{m.icon}</span>{ko ? m.ko : m.en}</h4>
				{#each home as c (c.id)}{@render bar(m, c)}{/each}
				{#if away.length}<hr />{#each away as c (c.id)}{@render bar(m, c)}{/each}{/if}
			</div>
		{/each}
	</section>
	{#if profiled.length}
		<section class="char" aria-label={ko ? '나라별 성격 비교표' : 'The realms’ character, side by side'}>
			<h4 class="sec"><span class="material-symbols-outlined" aria-hidden="true">compare</span>{ko ? '나라의 성격' : 'Character'}</h4>
			<div class="scroll">
				<table>
					<thead>
						<tr>
							<th></th>
							{#each profiled as c (c.id)}<th style:--rc={c.color}>{ko ? c.ko : c.en}</th>{/each}
						</tr>
					</thead>
					<tbody>
						<tr>
							<th>{ko ? '기질' : 'Heart'}</th>
							{#each profiled as c (c.id)}<td class="prose">{ko ? REALM_PROFILES[c.id]!.heart.ko : REALM_PROFILES[c.id]!.heart.en}</td>{/each}
						</tr>
						<tr>
							<th>{ko ? '통치 구조' : 'Who rules'}</th>
							{#each profiled as c (c.id)}<td class="prose">{ko ? REALM_PROFILES[c.id]!.seat.ko : REALM_PROFILES[c.id]!.seat.en}</td>{/each}
						</tr>
						<tr>
							<th class="good">{ko ? '강점' : 'Strengths'}</th>
							{#each profiled as c (c.id)}
								<td class="prose"><ul>{#each REALM_PROFILES[c.id]!.strengths as s}<li>{ko ? s.ko : s.en}</li>{/each}</ul></td>
							{/each}
						</tr>
						<tr>
							<th class="bad">{ko ? '약점' : 'Weaknesses'}</th>
							{#each profiled as c (c.id)}
								<td class="prose"><ul>{#each REALM_PROFILES[c.id]!.weaknesses as s}<li>{ko ? s.ko : s.en}</li>{/each}</ul></td>
							{/each}
						</tr>
						{#each SCORE_KEYS as k (k)}
							<tr class="score">
								<th title={ko ? SCORES[k].note.ko : SCORES[k].note.en}><span class="material-symbols-outlined" aria-hidden="true">{SCORES[k].icon}</span>{ko ? SCORES[k].ko : SCORES[k].en}</th>
								{#each profiled as c (c.id)}
									{@const n = REALM_PROFILES[c.id]!.score[k]}
									<td style:--rc={c.color}>
										<span class="pips" role="img" aria-label="{n} / 5">{#each [1, 2, 3, 4, 5] as i (i)}<i class:on={i <= n}></i>{/each}</span>
									</td>
								{/each}
							</tr>
						{/each}
						<tr class="play">
							<th>{ko ? '플레이한다면' : 'If you played'}</th>
							{#each profiled as c (c.id)}
								<td class="prose"><ul>{#each REALM_PROFILES[c.id]!.play as s}<li>{ko ? s.ko : s.en}</li>{/each}</ul></td>
							{/each}
						</tr>
					</tbody>
				</table>
			</div>
			<p class="foot in">
				{ko
					? '점수는 전쟁의 시대(약 550~668년)를 읽은 연대기의 판단이며 기록이 아닙니다. 아래 ‘플레이한다면’은 가상의 게임 아이디어일 뿐, 만들어진 것이 아닙니다.'
					: 'Scores are the chronicle’s reading of the age of the wars (about 550–668), not a record. “If you played” is hypothetical game ideas; none of it is built.'}
			</p>
		</section>
	{/if}
	<div class="grid">
		{#each home as c (c.id)}{@render card(c)}{/each}
	</div>
	{#if away.length}
		<h5 class="split">{ko ? '바다 건너, 국경 너머' : 'Across the sea and the border'}</h5>
		<div class="grid">
			{#each away as c (c.id)}{@render card(c)}{/each}
		</div>
	{/if}
	<p class="foot">
		{ko
			? '막대는 가장 큰 한국 나라에 맞춘 비례입니다. 그보다 큰 나라는 끊긴 막대와 배수로 표시합니다. 기록: 사서가 전하는 수(구당서, 수서, 삼국사기, 일본서기). 추정: 연대기의 어림(인구는 한 집에 다섯 명으로 셈). 마우스를 올리면 출처가 보입니다.'
			: 'Bars are scaled to the largest Korean kingdom; a realm beyond it runs off the scale, with a broken end and how many times over. Record: a number the histories give (Old Book of Tang, Book of Sui, Samguk Sagi, Nihon shoki). Estimate: the chronicle’s reckoning (people at five to a household). Hover a figure for its source.'}
	</p>
</dialog>

<style lang="scss">
	.stats {
		max-width: min(1100px, 94vw);
		max-height: 88vh;
		width: 100%;
		padding: 0;
		border: 1px solid #c9a24a88;
		border-radius: 14px;
		background: linear-gradient(#1c1610f5, #120e0af5);
		color: #f1e6cf;
		box-shadow: 0 20px 60px #000c;
		&::backdrop {
			background: #0008;
		}
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.8rem 1.1rem;
		border-bottom: 1px solid #c9a24a44;
		position: sticky;
		top: 0;
		background: #1c1610;
		z-index: 1;
	}
	h2 {
		margin: 0;
		font-size: 1.1rem;
		letter-spacing: 0.04em;
		color: #f2c94c;
	}
	.x {
		background: none;
		border: 0;
		color: inherit;
		cursor: pointer;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
		gap: 0.8rem;
		padding: 1rem;
	}
	article {
		border: 1px solid color-mix(in srgb, var(--rc) 60%, transparent);
		border-top: 5px solid var(--rc);
		border-radius: 10px;
		padding: 0.7rem 0.8rem;
		background: color-mix(in srgb, var(--rc) 10%, #0000);
	}
	h3 {
		margin: 0;
		font-size: 1rem;
		color: color-mix(in srgb, var(--rc) 55%, #fff);
	}
	.ruler {
		margin: 0.1rem 0 0.5rem;
		font-size: 0.78rem;
		opacity: 0.75;
	}
	dl {
		margin: 0;
		display: grid;
		gap: 0.28rem;
		div {
			display: grid;
			grid-template-columns: 6.6rem 1fr;
			align-items: center;
			font-size: 0.8rem;
		}
	}
	dt {
		color: #f1e6cf;
		display: flex;
		align-items: center;
		gap: 0.3rem;
		opacity: 0.8;
		.material-symbols-outlined {
			font-size: 1rem;
		}
	}
	dd {
		margin: 0;
		display: flex;
		align-items: center;
		gap: 0.35rem;
		b {
			color: #fff8e8;
			font-weight: 700;
			font-variant-numeric: tabular-nums;
		}
		small {
			font-size: 0.66rem;
			opacity: 0.6;
			text-transform: uppercase;
			&.rec {
				color: #f2c94c;
				opacity: 0.9;
			}
		}
	}
	.res {
		list-style: none;
		margin: 0.6rem 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		li {
			display: flex;
			align-items: center;
			gap: 0.25rem;
			font-size: 0.72rem;
			padding: 0.12rem 0.45rem;
			border-radius: 99px;
			background: color-mix(in srgb, var(--hc) 22%, #0000);
			border: 1px solid color-mix(in srgb, var(--hc) 60%, transparent);
			i {
				width: 0.55rem;
				height: 0.55rem;
				border-radius: 2px;
				background: var(--hc);
				transform: rotate(45deg);
			}
			span {
				opacity: 0.7;
			}
			b {
				color: #f2c94c;
			}
			&.sig {
				border-color: #f2c94c;
				font-weight: 600;
			}
		}
	}
	.board {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
		gap: 0.6rem 1.2rem;
		padding: 1rem 1rem 0.4rem;
		border-bottom: 1px solid #c9a24a33;
	}
	.measure {
		display: grid;
		gap: 0.18rem;
		align-content: start;
		hr {
			border: 0;
			border-top: 1px dashed #ffffff22;
			margin: 0.12rem 0;
		}
	}
	h4 {
		margin: 0 0 0.15rem;
		font-size: 0.78rem;
		font-weight: 600;
		color: #f2c94c;
		display: flex;
		align-items: center;
		gap: 0.3rem;
		.material-symbols-outlined {
			font-size: 1rem;
		}
	}
	.brow {
		display: grid;
		grid-template-columns: 5.6rem 1fr 3.2rem 2.6rem;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.74rem;
		.who {
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
			color: color-mix(in srgb, var(--rc) 50%, #fff);
		}
		b {
			text-align: right;
			color: #fff8e8;
			font-variant-numeric: tabular-nums;
		}
		small {
			font-size: 0.6rem;
			opacity: 0.6;
			text-transform: uppercase;
			&.rec {
				color: #f2c94c;
				opacity: 0.9;
			}
		}
	}
	.dim {
		opacity: 0.4;
	}
	.track {
		position: relative;
		height: 10px;
		border-radius: 3px;
		background: #ffffff12;
		i {
			display: block;
			height: 100%;
			border-radius: 3px;
			background: linear-gradient(90deg, color-mix(in srgb, var(--rc) 70%, #000), var(--rc));
		}
		&.over i {
			/* off the scale: the bar's end torn */
			clip-path: polygon(0 0, 100% 0, 94% 50%, 100% 100%, 0 100%);
		}
		em {
			position: absolute;
			right: 0.5rem;
			top: 50%;
			transform: translateY(-50%);
			font-size: 0.6rem;
			font-style: normal;
			font-weight: 700;
			color: #fff;
			text-shadow: 0 0 3px #000;
		}
	}
	.mini {
		flex: 0 0 3.2rem;
		height: 5px;
		border-radius: 3px;
		background: #ffffff15;
		overflow: hidden;
		i {
			display: block;
			height: 100%;
			background: var(--rc);
		}
	}
	.char {
		padding: 0.8rem 1rem 0.2rem;
		border-bottom: 1px solid #c9a24a33;
	}
	.sec {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		margin: 0 0 0.5rem;
		font-size: 0.85rem;
		color: #f2c94c;
		.material-symbols-outlined {
			font-size: 1.1rem;
		}
	}
	.scroll {
		overflow-x: auto;
	}
	table {
		width: 100%;
		min-width: 760px;
		border-collapse: collapse;
		table-layout: fixed;
		font-size: 0.76rem;
		line-height: 1.4;
	}
	thead th {
		padding: 0.4rem 0.5rem;
		text-align: left;
		font-size: 0.85rem;
		color: color-mix(in srgb, var(--rc) 55%, #fff);
		border-bottom: 3px solid var(--rc);
	}
	th:first-child {
		width: 7.4rem;
	}
	tbody th {
		text-align: left;
		vertical-align: top;
		padding: 0.45rem 0.5rem 0.45rem 0;
		font-weight: 600;
		color: #f1e6cf;
		opacity: 0.85;
		.material-symbols-outlined {
			font-size: 1rem;
			vertical-align: -0.2rem;
			margin-right: 0.25rem;
		}
		&.good {
			color: #9fd99a;
		}
		&.bad {
			color: #f0a08a;
		}
	}
	td {
		vertical-align: top;
		padding: 0.45rem 0.5rem;
		border-top: 1px solid #ffffff14;
		ul {
			margin: 0;
			padding-left: 1rem;
		}
		li + li {
			margin-top: 0.3rem;
		}
	}
	tbody th {
		border-top: 1px solid #ffffff14;
	}
	tr.score td,
	tr.score th {
		padding-top: 0.25rem;
		padding-bottom: 0.25rem;
	}
	tr.play td {
		color: #e8dcc0;
	}
	.pips {
		display: inline-flex;
		gap: 3px;
		i {
			width: 1.05rem;
			height: 0.6rem;
			border-radius: 2px;
			background: #ffffff18;
			&.on {
				background: linear-gradient(90deg, color-mix(in srgb, var(--rc) 70%, #000), var(--rc));
			}
		}
	}
	.foot.in {
		padding: 0.5rem 0 0.8rem;
	}
	.split {
		margin: 0;
		padding: 0 1rem;
		font-size: 0.75rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: #f2c94c;
		opacity: 0.8;
	}
	.foot {
		margin: 0;
		padding: 0 1rem 1rem;
		font-size: 0.72rem;
		opacity: 0.65;
	}
</style>
