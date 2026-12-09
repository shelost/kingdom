<script lang="ts">
	/**
	 * The map's kingdom stats, a game-style dialog: one card per realm for the year on the timeline.
	 * Each figure says whether it is RECORD (a number the histories give) or an estimate.
	 */
	import { realmStats, RESOURCE, type Figure } from '$lib/kingdomStats';

	let { year, ko, onclose }: { year: number; ko: boolean; onclose: () => void } = $props();

	const cards = $derived(realmStats(year));
	const maxLand = $derived(Math.max(1, ...cards.map((c) => c.land)));
	const maxTroops = $derived(Math.max(1, ...cards.map((c) => c.troops?.n ?? 0)));
	const maxPeople = $derived(Math.max(1, ...cards.map((c) => c.people ?? 0)));

	const fmt = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`);
	const sureTag = (f: Figure | null) => (f ? (f.sure === 'record' ? (ko ? '기록' : 'record') : ko ? '추정' : 'estimate') : '');

	let dialog: HTMLDialogElement;
	$effect(() => {
		dialog.showModal();
	});
</script>

<dialog bind:this={dialog} class="stats" onclose={onclose} onclick={(e) => e.target === dialog && dialog.close()}>
	<header>
		<h2>{ko ? `${year}년 나라별 국력` : `The realms in ${year}`}</h2>
		<button class="x" aria-label={ko ? '닫기' : 'Close'} onclick={() => dialog.close()}><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
	</header>
	<div class="grid">
		{#each cards as c (c.id)}
			<article style:--rc={c.color}>
				<h3>{ko ? c.ko : c.en}</h3>
				{#if c.ruler}<p class="ruler">{ko ? c.ruler.ko : c.ruler.en}</p>{/if}
				<dl>
					<div class="bar-row" title={c.troops?.note}>
						<dt><span class="material-symbols-outlined" aria-hidden="true">swords</span>{ko ? '병력' : 'Troops'}</dt>
						<dd>
							{#if c.troops}<span class="bar"><i style:width="{(c.troops.n / maxTroops) * 100}%"></i></span><b>{fmt(c.troops.n)}</b><small class:rec={c.troops.sure === 'record'}>{sureTag(c.troops)}</small>{:else}—{/if}
						</dd>
					</div>
					<div class="bar-row" title={c.households ? c.households.note : undefined}>
						<dt><span class="material-symbols-outlined" aria-hidden="true">groups</span>{ko ? '인구' : 'People'}</dt>
						<dd>
							{#if c.people}<span class="bar"><i style:width="{(c.people / maxPeople) * 100}%"></i></span><b>{fmt(c.people)}</b><small>{ko ? '추정' : 'estimate'}</small>{:else}—{/if}
						</dd>
					</div>
					{#if c.households}
						<div title={c.households.note}>
							<dt><span class="material-symbols-outlined" aria-hidden="true">home</span>{ko ? '호수' : 'Households'}</dt>
							<dd><b>{c.households.n.toLocaleString()}</b><small class="rec">{sureTag(c.households)}</small></dd>
						</div>
					{/if}
					<div class="bar-row">
						<dt><span class="material-symbols-outlined" aria-hidden="true">map</span>{ko ? '영토' : 'Land'}</dt>
						<dd><span class="bar"><i style:width="{(c.land / maxLand) * 100}%"></i></span><b>{c.land}</b><small>{ko ? '지역' : 'sites'}</small></dd>
					</div>
					{#if c.castles}
						<div title={c.castles.note}>
							<dt><span class="material-symbols-outlined" aria-hidden="true">fort</span>{ko ? '성' : 'Castles'}</dt>
							<dd><b>{c.castles.n}</b><small class="rec">{sureTag(c.castles)}</small></dd>
						</div>
					{/if}
					<div>
						<dt><span class="material-symbols-outlined" aria-hidden="true">shield</span>{ko ? '방어선' : 'Defence lines'}</dt>
						<dd><b>{c.lines}</b></dd>
					</div>
					<div>
						<dt><span class="material-symbols-outlined" aria-hidden="true">anchor</span>{ko ? '항구' : 'Ports'}</dt>
						<dd><b>{c.ports}</b></dd>
					</div>
					<div>
						<dt><span class="material-symbols-outlined" aria-hidden="true">construction</span>{ko ? '공방' : 'Crafting hubs'}</dt>
						<dd><b>{c.workshops}</b></dd>
					</div>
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
		{/each}
	</div>
	<p class="foot">
		{ko
			? '기록: 사서가 전하는 수(구당서, 삼국사기, 일본서기). 추정: 연대기의 어림. 마우스를 올리면 출처가 보입니다.'
			: 'Record: a number the histories give (Old Book of Tang, Samguk Sagi, Nihon shoki). Estimate: the chronicle’s reckoning. Hover a figure for its source.'}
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
			grid-template-columns: 7.2rem 1fr;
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
	.bar {
		flex: 1;
		height: 6px;
		border-radius: 3px;
		background: #ffffff18;
		overflow: hidden;
		i {
			display: block;
			height: 100%;
			background: var(--rc);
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
	.foot {
		margin: 0;
		padding: 0 1rem 1rem;
		font-size: 0.72rem;
		opacity: 0.65;
	}
</style>
