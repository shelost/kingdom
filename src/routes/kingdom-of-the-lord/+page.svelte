<script lang="ts">
	import { resolve } from '$app/paths';
	import Named from '$lib/components/Named.svelte';
	import KingsEmblem from '$lib/components/KingsEmblem.svelte';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import {
		BLOWS,
		BOARD_END,
		BOARD_START,
		EMPIRES,
		PROPHETS,
		RULERS,
		SIDES,
		VERDICTS,
		rulerName,
		spread,
		type Blow,
		type Prophet,
		type Realm,
		type Ruler,
		type Side,
		type SideId
	} from '$lib/kings/board';
	import { originalName } from '$lib/kings/names';
	import { plateTab, reading } from '$lib/readingState.svelte';

	type Shown = { kind: 'ruler'; r: Ruler } | { kind: 'prophet'; p: Prophet } | { kind: 'blow'; b: Blow };

	/** Pixels to a year. Every reign is drawn at its true length. */
	const SCALE = 3.9;
	const LABEL = 28;
	const y = (year: number) => (BOARD_START - year) * SCALE;
	const HEIGHT = y(BOARD_END);
	const DECADES = Array.from({ length: 9 }, (_, i) => 950 - i * 50).filter((d) => d > BOARD_END);

	let picked = $state<SideId | null>(null);
	let shown = $state.raw<Shown | null>(null);

	const ko = $derived(reading.lang === 'ko');
	const side = $derived(SIDES.find((s) => s.id === picked) ?? null);

	const lane = (realm: Realm) => {
		const list = RULERS.filter((r) => r.realm === realm).sort((a, b) => b.from - a.from || b.to - a.to);
		const tops = spread(
			list.map((r) => y((r.from + r.to) / 2)),
			LABEL
		);
		return list.map((r, i) => ({ r, name: rulerName(r), at: y((r.from + r.to) / 2), label: tops[i]! }));
	};
	const LANES = { israel: lane('israel'), judah: lane('judah') };
	const seers = PROPHETS.map((p) => ({ p, own: originalName(p.name), at: y((p.from + p.to) / 2) }));

	const count = (v: string) => RULERS.filter((r) => r.verdict === v).length;
	const verdictOf = (r: Ruler) => VERDICTS.find((v) => v.id === r.verdict)!;
	const sideOf = (id: SideId) => SIDES.find((s) => s.id === id)!;
	const reignOf = (r: Ruler) =>
		r.reign ? plateTab(r.reign.en, r.reign.ko) : plateTab(`${r.from - r.to} years`, `${r.from - r.to}년`);
	const yearsOf = (from: number, to: number) => (from === to ? `${from} BC` : `${from}–${to} BC`);

	function pickSide(id: SideId) {
		picked = picked === id ? null : id;
		if (shown?.kind === 'ruler' && picked && shown.r.side !== picked) shown = null;
	}
	function showRuler(r: Ruler) {
		shown = shown?.kind === 'ruler' && shown.r.id === r.id ? null : { kind: 'ruler', r };
		if (picked && picked !== r.side) picked = null;
	}
</script>

{#snippet t(en: string, korean: string)}
	{#if ko}
		{korean}
	{:else}
		<Named text={en} />
		{#if reading.lang === 'both'}<span class="alt" lang="ko">{korean}</span>{/if}
	{/if}
{/snippet}

{#snippet person(name: string)}
	{@const own = originalName(name)}
	<span class="person">
		<span>{ko ? own?.ko : name}</span>
		{#if own && (ko || own.en !== name)}<small>{ko ? name : own.en}</small>{/if}
	</span>
{/snippet}

{#snippet sideCard(s: Side)}
	<div class="side-head">
		<KingsEmblem id={s.id} size={34} />
		<h3>{@render t(s.en, s.ko)}</h3>
	</div>
	<p class="line">{@render t(s.lineEn, s.lineKo)}</p>
	<p class="people">
		{#each s.people as name (name)}{@render person(name)}{/each}
	</p>
{/snippet}

{#snippet detail(item: Shown)}
	{#if item.kind === 'ruler'}
		{@const n = rulerName(item.r)}
		<p class="years">{yearsOf(item.r.from, item.r.to)} · {reignOf(item.r)}</p>
		<h3>
			{ko ? n.ko : n.name}
			{#if n.script}<span class="script" lang="he" dir="rtl">{n.script}</span>{/if}
		</h3>
		{#if reading.lang !== 'en' || n.en !== n.name}
			<p class="small">{ko ? n.name : n.en}{#if reading.lang === 'both'}{' · '}{n.ko}{/if}</p>
		{/if}
		<p class="line">{@render t(item.r.en, item.r.ko)}</p>
		<p class="verdict">
			<i class={item.r.verdict}></i>
			{@render t(verdictOf(item.r).en, verdictOf(item.r).ko)} · <Named text={item.r.ref} />
		</p>
		<p class="verdict"><KingsEmblem id={item.r.side} size={18} /> {@render t(sideOf(item.r.side).en, sideOf(item.r.side).ko)}</p>
	{:else if item.kind === 'prophet'}
		{@const own = originalName(item.p.name)}
		<p class="years">{plateTab('about', '대략')} {yearsOf(item.p.from, item.p.to)}</p>
		<h3>
			{ko ? own?.ko : item.p.name}
			{#if own?.script}<span class="script" lang="he" dir="rtl">{own.script}</span>{/if}
		</h3>
		{#if ko || own?.en !== item.p.name}<p class="small">{ko ? item.p.name : own?.en}</p>{/if}
		<p class="line">{@render t(item.p.en, item.p.ko)}</p>
	{:else}
		{@const e = EMPIRES.find((x) => x.id === item.b.empire)!}
		<p class="years">{item.b.year} BC</p>
		<h3 class="with-mark"><KingsEmblem id={e.id} size={26} /> {@render t(e.en, e.ko)}</h3>
		<p class="line">{@render t(item.b.en, item.b.ko)}</p>
	{/if}
{/snippet}

{#snippet laneOf(realm: Realm)}
	<div class={['lane', realm]}>
		<svg class="leads" width="16" height={HEIGHT} aria-hidden="true">
			{#each LANES[realm] as k (k.r.id)}
				<line x1={realm === 'israel' ? 16 : 0} x2={realm === 'israel' ? 2 : 14} y1={k.at} y2={k.label} />
			{/each}
		</svg>
		<div class="bars">
			{#each LANES[realm] as k (k.r.id)}
				<button
					type="button"
					class={['bar', k.r.verdict, { on: shown?.kind === 'ruler' && shown.r.id === k.r.id, dim: picked && k.r.side !== picked }]}
					style:top="{y(k.r.from)}px"
					style:height="{Math.max((k.r.from - k.r.to) * SCALE - 2, 3)}px"
					tabindex="-1"
					aria-hidden="true"
					onclick={() => showRuler(k.r)}
				></button>
			{/each}
		</div>
		<div class="labels">
			{#each LANES[realm] as k (k.r.id)}
				<button
					type="button"
					class={['label', { on: shown?.kind === 'ruler' && shown.r.id === k.r.id, dim: picked && k.r.side !== picked }]}
					style:top="{k.label}px"
					aria-pressed={shown?.kind === 'ruler' && shown.r.id === k.r.id}
					onclick={() => showRuler(k.r)}
				>
					<span>{ko ? k.name.ko : k.name.name}</span>
					{#if ko || k.name.en !== k.name.name}<small>{ko ? k.name.name : k.name.en}</small>{/if}
				</button>
			{/each}
			{#if realm === 'israel'}
				<p class="empty" style:top="{y(970)}px">{@render t('One kingdom, under Shelomo.', '솔로몬 아래 한 나라.')}</p>
				<p class="empty" style:top="{y(711)}px">{@render t('Ashur took the north in 722.', '722년, 앗수르가 북쪽을 가져갔다.')}</p>
			{:else}
				<p class="empty" style:top="{y(577)}px">{@render t('Babel took the south in 586.', '586년, 바벨론이 남쪽을 가져갔다.')}</p>
			{/if}
		</div>
	</div>
{/snippet}

<svelte:head>
	<title>{plateTab('Kingdom of the Lord', '여호와의 나라')} · {plateTab('Kings and sides', '왕들과 세력')}</title>
	<meta
		name="description"
		content="The forty who ruled Yisrael and Yehuda, each at the true length of the reign, with the Bible’s own verdict, and the sides they took between one God and every god, and between fighting the empires and paying them."
	/>
</svelte:head>

<main class="page">
	<SiteNavSpace />
	<header class="head">
		<p class="eyebrow"><a href={resolve('/stories/[slug]', { slug: 'kings' })}>{plateTab('Kingdom of the Lord', '여호와의 나라')}</a></p>
		<h1>{plateTab('Kings and sides', '왕들과 세력')}</h1>
		<p class="lede">
			{@render t(
				'Every ruler had two questions to answer: how many gods, and what to do about the empires.',
				'모든 왕에게 물음은 둘이었다. 신을 몇이나 둘 것인가, 그리고 제국을 어찌할 것인가.'
			)}
		</p>
	</header>

	<section aria-labelledby="sides">
		<h2 id="sides">{plateTab('The sides', '세력')}</h2>
		<div class="field-wrap">
			<div class="field">
				<span class="end top">{plateTab('YHWH alone', '여호와만')}</span>
				<span class="end bottom">{plateTab('Every god', '온갖 신')}</span>
				<span class="end left">{plateTab('Fight the empires', '제국과 싸운다')}</span>
				<span class="end right">{plateTab('Pay them', '조공한다')}</span>
				{#each SIDES as s (s.id)}
					<button
						type="button"
						class={['spot', { on: picked === s.id, dim: picked && picked !== s.id }]}
						style:left="{s.pays}%"
						style:top="{100 - s.alone}%"
						aria-pressed={picked === s.id}
						onclick={() => pickSide(s.id)}
					>
						<KingsEmblem id={s.id} size={38} />
						<span>{ko ? s.ko : s.en}</span>
					</button>
				{/each}
			</div>
			<div class="side-panel" aria-live="polite">
				{#if side}
					{@render sideCard(side)}
				{:else}
					<p class="hint">
						{@render t(
							'Choose a side to see who’s on it. Its rulers stay lit below. Where each one sits is our reading.',
							'하나를 고르면 누가 거기 있는지 보인다. 아래에서도 그쪽 왕들만 밝게 남는다. 자리는 우리가 읽은 대로다.'
						)}
					</p>
				{/if}
			</div>
		</div>
	</section>

	<section aria-labelledby="reigns">
		<h2 id="reigns">{plateTab('The forty', '마흔 명')}</h2>
		<p class="lede small-lede">
			{@render t(
				'Forty rulers in about four hundred years, and the book gives full marks to two.',
				'사백 년쯤에 왕이 마흔인데, 책이 온전히 칭찬하는 왕은 둘이다.'
			)}
		</p>
		<ul class="legend">
			{#each VERDICTS as v (v.id)}
				<li><i class={v.id}></i><b>{count(v.id)}</b> {ko ? v.ko : v.en}</li>
			{/each}
		</ul>

		<div class="chronicle">
			<div class="board">
				<div class="heads">
					<span></span>
					<span class="north">{@render t('Yisrael, the north', '북이스라엘')}</span>
					<span class="mid">{plateTab('Prophets', '선지자')}</span>
					<span class="south">{@render t('Yehuda, the south', '남유다')}</span>
				</div>
				<div class="rows" style:height="{HEIGHT}px">
					<div class="gutter">
						{#each DECADES as d (d)}
							<span class="tick" style:top="{y(d)}px">{d}</span>
						{/each}
						{#each BLOWS as b (b.year)}
							<button
								type="button"
								class={['blow', { on: shown?.kind === 'blow' && shown.b === b }]}
								style:top="{y(b.year)}px"
								aria-label="{b.year} BC. {ko ? b.ko : b.en}"
								onclick={() => (shown = { kind: 'blow', b })}
							>
								<KingsEmblem id={b.empire} size={20} />
							</button>
						{/each}
					</div>
					{@render laneOf('israel')}
					<div class="seers">
						{#each seers as s (s.p.name)}
							<button
								type="button"
								class={['seer', { on: shown?.kind === 'prophet' && shown.p === s.p }]}
								style:top="{y(s.p.from)}px"
								style:height="{Math.max((s.p.from - s.p.to) * SCALE, 34)}px"
								onclick={() => (shown = { kind: 'prophet', p: s.p })}
							>
								<span>{ko ? s.own?.ko : s.p.name}</span>
								{#if ko || s.own?.en !== s.p.name}<small>{ko ? s.p.name : s.own?.en}</small>{/if}
							</button>
						{/each}
					</div>
					{@render laneOf('judah')}
				</div>
			</div>
			<aside class={['reading', { open: shown !== null }]} aria-live="polite">
				{#if shown}
					<button type="button" class="close" aria-label={plateTab('Close', '닫기')} onclick={() => (shown = null)}>×</button>
					{@render detail(shown)}
				{:else}
					<p class="hint">
						{@render t(
							'A bar is a reign, as long as it really was. Choose a name.',
							'막대 하나가 한 재위이고, 길이도 실제 그대로다. 이름을 골라 보라.'
						)}
					</p>
					<ul class="empires">
						{#each EMPIRES as e (e.id)}
							<li><KingsEmblem id={e.id} size={20} /> <span>{#if ko}{e.ko}{:else}<Named text={e.en} />{/if}</span></li>
						{/each}
					</ul>
				{/if}
			</aside>
		</div>

		<details class="list">
			<summary>{plateTab('The forty as a list', '마흔 명 목록')}</summary>
			<table>
				<thead>
					<tr>
						<th>{plateTab('Ruler', '왕')}</th>
						<th>{plateTab('Years', '연대')}</th>
						<th>{plateTab('Verdict', '평가')}</th>
						<th>{plateTab('In a line', '한 줄')}</th>
					</tr>
				</thead>
				<tbody>
					{#each RULERS as r (r.id)}
						{@const n = rulerName(r)}
						<tr>
							<td><b>{ko ? n.ko : n.name}</b><small>{ko ? n.name : n.en}, {r.realm === 'israel' ? plateTab('north', '북') : plateTab('south', '남')}</small></td>
							<td>{yearsOf(r.from, r.to)}</td>
							<td>{ko ? verdictOf(r).ko : verdictOf(r).en}<small>{r.ref}</small></td>
							<td>{ko ? r.ko : r.en}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</details>
		<p class="source">
			{@render t(
				'Verdicts are the text’s own, at the verse given. Dates follow Edwin Thiele, with shared reigns left out. Prophets’ years are rough.',
				'평가는 적힌 구절 그대로다. 연대는 에드윈 틸레를 따르고 공동 통치는 뺐다. 선지자의 연대는 대략이다.'
			)}
		</p>
	</section>
</main>

<style lang="scss">
	.page {
		--right: #bd9330;
		--evil: #9a63cf;
		max-width: 68rem;
		margin: 0 auto;
		padding: 0 1.25rem 6rem;
		color: var(--fg);
	}
	:global(html[data-theme='light']) .page {
		--right: #9a7414;
		--evil: #7a3fb0;
	}
	button {
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	p {
		margin: 0;
	}
	.eyebrow {
		margin-top: 0.5rem;
		font-family: var(--ui);
		font-size: 0.85rem;
		a {
			color: var(--gold);
			text-decoration: none;
		}
	}
	h1 {
		margin: 0.35rem 0 0;
		font-family: var(--serif);
		font-size: clamp(2.2rem, 5vw, 3.2rem);
		font-weight: 500;
		letter-spacing: -0.02em;
		color: var(--fg-strong);
	}
	h2 {
		margin: 3rem 0 0.9rem;
		font-family: var(--serif);
		font-size: 1.6rem;
		font-weight: 500;
		color: var(--fg-strong);
	}
	h3 {
		margin: 0;
		font-family: var(--serif);
		font-size: 1.4rem;
		font-weight: 500;
		color: var(--fg-strong);
	}
	.lede {
		max-width: 38rem;
		margin-top: 0.7rem;
		font-size: 1.08rem;
		line-height: 1.5;
	}
	.small-lede {
		margin-top: 0;
		font-size: 1rem;
		color: var(--fg-dim);
	}
	.alt {
		display: block;
		margin-top: 0.1rem;
		font-size: 0.84em;
		color: var(--fg-dim);
	}
	small {
		font-family: var(--ui);
		font-size: 0.72rem;
		font-weight: 400;
		color: var(--fg-faint);
	}
	.hint {
		font-size: 0.95rem;
		line-height: 1.5;
		color: var(--fg-dim);
	}
	.line {
		margin-top: 0.5rem;
		font-size: 1.02rem;
		line-height: 1.45;
	}
	.dim {
		opacity: 0.28;
	}

	/* The graph of sides */
	.field-wrap {
		display: grid;
		gap: 1.25rem;
		@media (min-width: 56rem) {
			grid-template-columns: minmax(0, 1fr) 17rem;
			align-items: center;
		}
	}
	.field {
		position: relative;
		aspect-ratio: 1.35;
		margin: 1.8rem 0;
		background:
			linear-gradient(var(--hairline), var(--hairline)) 50% 0 / 1px 100% no-repeat,
			linear-gradient(var(--hairline), var(--hairline)) 0 50% / 100% 1px no-repeat;
		@media (max-width: 40rem) {
			aspect-ratio: 0.82;
		}
	}
	.end {
		position: absolute;
		font-family: var(--ui);
		font-size: 0.78rem;
		color: var(--fg-dim);
		white-space: nowrap;
		&.top {
			bottom: 100%;
			left: 50%;
			transform: translate(-50%, -0.35rem);
		}
		&.bottom {
			top: 100%;
			left: 50%;
			transform: translate(-50%, 0.35rem);
		}
		&.left {
			top: 50%;
			left: 0;
			transform: translateY(0.3rem);
		}
		&.right {
			top: 50%;
			right: 0;
			transform: translateY(0.3rem);
		}
	}
	.spot {
		position: absolute;
		display: grid;
		justify-items: center;
		gap: 0.2rem;
		min-width: 4.2rem;
		padding: 0.35rem 0.3rem;
		border-radius: 0.6rem;
		transform: translate(-50%, -50%);
		color: var(--fg);
		transition: opacity 160ms ease;
		& span {
			font-family: var(--ui);
			font-size: 0.78rem;
			line-height: 1.2;
			color: var(--fg-dim);
			white-space: nowrap;
		}
		&:hover,
		&.on {
			color: var(--gold);
			& span {
				color: var(--fg-strong);
			}
		}
	}
	.side-panel {
		min-height: 9.5rem;
	}
	.side-head {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		color: var(--gold);
	}
	.people {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.1rem;
		margin-top: 0.8rem;
	}
	.person {
		display: grid;
		font-family: var(--ui);
		font-size: 0.95rem;
		line-height: 1.25;
	}

	/* The reigns */
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.3rem;
		margin: 1rem 0 1.4rem;
		padding: 0;
		list-style: none;
		font-family: var(--ui);
		font-size: 0.85rem;
		color: var(--fg-dim);
		& li {
			display: flex;
			align-items: center;
			gap: 0.4rem;
		}
		& b {
			color: var(--fg-strong);
			font-variant-numeric: tabular-nums;
		}
	}
	.legend i,
	.verdict i {
		width: 0.8rem;
		height: 0.8rem;
		flex: none;
	}
	.legend i,
	.verdict i,
	.bar {
		border-radius: 3px;
		&.right {
			background: var(--right);
		}
		&.partly {
			border: 1.5px solid var(--right);
			background: repeating-linear-gradient(135deg, var(--right) 0 2px, transparent 2px 6px);
		}
		&.evil {
			background: var(--evil);
		}
		&.none {
			border: 1.5px dashed var(--fg-dim);
		}
	}
	.chronicle {
		@media (min-width: 56rem) {
			display: grid;
			grid-template-columns: minmax(0, 1fr) 17rem;
			gap: 2rem;
		}
	}
	.heads,
	.rows {
		display: grid;
		grid-template-columns: 2.6rem minmax(0, 1fr) minmax(4.4rem, 0.6fr) minmax(0, 1fr);
	}
	.heads {
		margin-bottom: 0.6rem;
		font-family: var(--ui);
		font-size: 0.8rem;
		line-height: 1.25;
		color: var(--fg-dim);
		& .north {
			padding-right: 0.2rem;
			text-align: right;
		}
		& .mid {
			text-align: center;
		}
	}
	.rows {
		position: relative;
	}
	.gutter {
		position: relative;
	}
	.tick {
		position: absolute;
		left: 0;
		transform: translateY(-50%);
		font-family: var(--ui);
		font-size: 0.7rem;
		font-variant-numeric: tabular-nums;
		color: var(--fg-faint);
	}
	.blow {
		position: absolute;
		left: 0;
		z-index: 1;
		display: grid;
		place-items: center;
		width: 2.2rem;
		height: 2rem;
		transform: translateY(-50%);
		background: var(--bg);
		color: var(--fg-dim);
		&:hover,
		&.on {
			color: var(--gold);
		}
	}
	.lane {
		position: relative;
		display: flex;
		&.israel {
			flex-direction: row-reverse;
		}
	}
	.bars {
		position: relative;
		order: -1;
		width: 1rem;
		flex: none;
	}
	.leads {
		flex: none;
		& line {
			stroke: var(--fg-faint);
			stroke-width: 1;
			opacity: 0.6;
		}
	}
	.bar {
		position: absolute;
		left: 0;
		width: 100%;
		min-height: 3px;
		box-sizing: border-box;
		transition: opacity 160ms ease;
		&.on {
			outline: 2px solid var(--fg-strong);
			outline-offset: 1px;
		}
		&.dim {
			opacity: 0.2;
		}
	}
	.labels {
		position: relative;
		flex: 1;
		min-width: 0;
	}
	.label {
		position: absolute;
		left: 0;
		right: 0;
		display: grid;
		height: 28px;
		align-content: center;
		transform: translateY(-50%);
		font-family: var(--ui);
		font-size: 0.86rem;
		line-height: 1.05;
		text-align: left;
		color: var(--fg);
		white-space: nowrap;
		transition: opacity 160ms ease;
		& small {
			font-size: 0.66rem;
			line-height: 1.05;
		}
		&:hover,
		&.on {
			color: var(--gold);
		}
	}
	.israel .label {
		text-align: right;
	}
	.seers {
		position: relative;
	}
	.seer {
		position: absolute;
		left: 0.5rem;
		right: 0.5rem;
		display: grid;
		align-content: center;
		justify-items: center;
		font-family: var(--serif);
		font-style: italic;
		font-size: 0.86rem;
		line-height: 1.1;
		text-align: center;
		color: var(--fg-dim);
		border-block: 1px solid var(--hairline);
		& small {
			font-style: normal;
			font-size: 0.64rem;
		}
		&:hover,
		&.on {
			color: var(--gold);
		}
	}
	.empty {
		position: absolute;
		width: min(8rem, 100%);
		font-size: 0.8rem;
		line-height: 1.35;
		color: var(--fg-faint);
	}
	.israel .empty {
		right: 0;
		text-align: right;
	}
	.reading {
		font-family: inherit;
		& .years {
			font-family: var(--ui);
			font-size: 0.8rem;
			font-variant-numeric: tabular-nums;
			color: var(--fg-faint);
		}
		& h3 {
			margin-top: 0.2rem;
		}
		& .small {
			font-family: var(--ui);
			font-size: 0.82rem;
			color: var(--fg-faint);
		}
		@media (min-width: 56rem) {
			position: sticky;
			top: 6rem;
			align-self: start;
		}
		@media (max-width: 55.99rem) {
			display: none;
			&.open {
				position: fixed;
				z-index: 20;
				right: 0.75rem;
				bottom: calc(0.75rem + var(--tabbar-space, 0px));
				left: 0.75rem;
				display: block;
				padding: 0.9rem 2.6rem 1rem 1rem;
				border-radius: 0.9rem;
				background: var(--panel-2, var(--panel));
				box-shadow: 0 6px 24px rgb(0 0 0 / 0.35);
			}
		}
	}
	.with-mark,
	.verdict {
		display: flex;
		align-items: center;
		gap: 0.45rem;
	}
	.verdict {
		margin-top: 0.6rem;
		font-family: var(--ui);
		font-size: 0.85rem;
		color: var(--fg-dim);
	}
	.script {
		margin-left: 0.3rem;
		font-family: 'David', 'Times New Roman', serif;
		font-size: 1.05em;
		font-weight: 400;
		color: var(--fg-dim);
	}
	.close {
		position: absolute;
		top: 0.4rem;
		right: 0.5rem;
		width: 2.2rem;
		height: 2.2rem;
		font-size: 1.3rem;
		color: var(--fg-dim);
		@media (min-width: 56rem) {
			display: none;
		}
	}
	.empires {
		display: grid;
		gap: 0.45rem;
		margin: 1.2rem 0 0;
		padding: 0;
		list-style: none;
		font-family: var(--ui);
		font-size: 0.85rem;
		color: var(--fg-dim);
		& li {
			display: flex;
			align-items: center;
			gap: 0.55rem;
		}
	}
	.list {
		margin-top: 2.5rem;
		overflow-x: auto;
		& summary {
			padding: 0.6rem 0;
			font-family: var(--ui);
			font-size: 0.9rem;
			color: var(--gold);
			cursor: pointer;
		}
	}
	table {
		width: 100%;
		min-width: 38rem;
		border-collapse: collapse;
		font-size: 0.92rem;
	}
	th,
	td {
		padding: 0.55rem 0.8rem 0.55rem 0;
		border-bottom: 1px solid var(--hairline);
		text-align: left;
		vertical-align: top;
		line-height: 1.4;
	}
	th {
		font-family: var(--ui);
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--fg-faint);
	}
	td {
		color: var(--fg-dim);
		& b {
			font-weight: 600;
			color: var(--fg-strong);
		}
		& small {
			display: block;
		}
		&:nth-child(2) {
			white-space: nowrap;
			font-variant-numeric: tabular-nums;
		}
	}
	.source {
		margin-top: 1.2rem;
		font-size: 0.85rem;
		line-height: 1.5;
		color: var(--fg-faint);
	}
</style>
