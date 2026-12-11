<script lang="ts">
	/**
	 * A regional map page (/map/america, /map/greece): the 3D local view, a panel of layers and the
	 * powers' marks, and a card for whatever the reader opens. Every card says how we know it.
	 */
	import KitStage from './diagrams/three/KitStage.svelte';
	import { REGION_SCENE } from './diagrams/three/scenes';
	import { REGION_SPECS, type RegionLayer, type Sure } from '$lib/regionMaps';

	let { id }: { id: 'america' | 'greece' } = $props();
	const spec = $derived(REGION_SPECS[id]);

	type LayerKey = RegionLayer | 'names' | 'rivers';
	let layers = $state<Record<LayerKey, boolean>>({ myth: true, political: true, military: true, economic: true, natural: false, names: true, rivers: true });
	let picked = $state<string | null>(null);
	let folded = $state(false);

	const LAYERS = $derived(
		(
			[
				['myth', 'Mythical', id === 'greece' ? 'Gods, oracles, sanctuaries' : 'Sacred lands, churches, shrines', 'auto_awesome'],
				['political', 'Political', id === 'greece' ? 'Poleis, leagues, empires' : 'States, capital, cities', 'flag'],
				['military', 'Military', id === 'greece' ? 'Battles and Xerxes’ march' : 'Battlefields', 'swords'],
				['economic', 'Economic', 'Headquarters, farms, oil, ports', 'payments'],
				['natural', 'Natural', 'Parks and peaks', 'forest'],
				['names', 'Names', 'Regions, seas, ranges', 'title'],
				['rivers', 'Rivers', '', 'water']
			] as const
		).filter(([k]) => spec.sites.some((s) => s.layer === k) || k === 'names' || k === 'rivers' || (k === 'military' && spec.routes?.length))
	);

	const SURE: Record<Sure, string> = { record: 'Record', archaeology: 'Dug', legend: 'Legend', placed: 'Placed' };
	const SURE_NOTE: Record<Sure, string> = {
		record: 'Written in a source of the time, or a standing public record.',
		archaeology: 'Excavated and dated.',
		legend: 'A story told of the place: myth, legend, tradition. The place is real; the tale may not be.',
		placed: 'Known from the sources; where exactly it stood is a modern placement.'
	};

	const card = $derived.by(() => {
		if (!picked) return null;
		const polity = spec.polities?.find((p) => p.id === picked);
		if (polity) return { kind: 'polity' as const, polity };
		const deity = spec.deities?.find((d) => d.id === picked);
		if (deity) return { kind: 'deity' as const, deity };
		const field = spec.fields?.find((f) => f.id === picked);
		if (field) return { kind: 'field' as const, field };
		const zone = spec.zones?.find((z) => z.id === picked);
		if (zone) return { kind: 'zone' as const, zone };
		const site = spec.sites.find((s) => s.id === picked);
		return site ? { kind: 'site' as const, site } : null;
	});
	const sideName = (k?: string) => spec.polities?.find((p) => p.id === k)?.en ?? spec.sides.find((s) => s.id === k)?.en;
	const sideColor = (k?: string) => spec.polities?.find((p) => p.id === k)?.color ?? spec.sides.find((s) => s.id === k)?.color;
</script>

<svelte:head>
	<title>{spec.title} · Map · King for All</title>
	<meta name="description" content={spec.blurb} />
</svelte:head>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (picked = null)} />

<main class="region-page">
	<div class="stage">
		<KitStage scene={REGION_SCENE} active orbit fill keepFallback={false} maxZoom={24} sceneProps={{ id, layers: { ...layers }, picked, onpick: (k: string) => (picked = picked === k ? null : k) }}>
			{#snippet fallback()}
				<div class="loading">Loading the map…</div>
			{/snippet}
		</KitStage>
	</div>

	<aside class="panel" class:folded>
		<header>
			<a class="back" href="/map"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span>Samhan</a>
			<button class="fold" onclick={() => (folded = !folded)} aria-label={folded ? 'Open the panel' : 'Fold the panel'}>
				<span class="material-symbols-outlined" aria-hidden="true">{folded ? 'expand_more' : 'expand_less'}</span>
			</button>
		</header>
		<h1>{spec.title}{#if spec.native}<i>{spec.native}</i>{/if}</h1>
		{#if !folded}
			<p class="era">{spec.era}</p>
			<p class="blurb">{spec.blurb}</p>

			<h2>Layers</h2>
			<ul class="layers">
				{#each LAYERS as [k, label, sub, icon] (k)}
					<li>
						<button class:on={layers[k]} onclick={() => (layers[k] = !layers[k])} aria-pressed={layers[k]}>
							<span class="material-symbols-outlined" aria-hidden="true">{icon}</span>
							<b>{label}</b>{#if sub}<small>{sub}</small>{/if}
						</button>
					</li>
				{/each}
			</ul>

			{#if spec.deities?.length}
				<h2>{id === 'greece' ? 'The gods' : 'The pantheon: founders and inventors'}</h2>
				<ul class="gods">
					{#each spec.deities as d (d.id)}
						<li>
							<button class:on={picked === d.id} onclick={() => (picked = picked === d.id ? null : d.id)} style:--pc={d.color} title={d.domain}>
								<b>{d.en}</b><small>{d.epithet}</small>
							</button>
						</li>
					{/each}
				</ul>
			{/if}

			{#if spec.polities?.length}
				<h2>{id === 'greece' ? 'The powers' : 'Powers'}</h2>
				<ul class="powers">
					{#each spec.polities as p (p.id)}
						<li>
							<button class:on={picked === p.id} onclick={() => (picked = picked === p.id ? null : p.id)} style:--pc={p.color}>
								<span class="sign">{p.sign}</span>
								<span class="pname"><b>{p.en}</b><small>{p.motto}</small></span>
							</button>
						</li>
					{/each}
				</ul>
			{/if}

			<h2>Sides</h2>
			<ul class="sides">
				{#each spec.sides as s (s.id)}
					<li title={s.note}><i style:background={s.color}></i>{s.en}</li>
				{/each}
			</ul>
			<p class="sources"><b>Sources.</b> {spec.sources.join('; ')}.</p>
			<p class="others">Other maps: <a href="/map">Samhan</a> · {#if id !== 'greece'}<a href="/map/greece">Greece</a>{:else}<a href="/map/america">America</a>{/if}</p>
		{/if}
	</aside>

	{#if card}
		<article class="card" style:--pc={card.kind === 'polity' ? card.polity.color : card.kind === 'zone' ? card.zone.color : card.kind === 'deity' ? card.deity.color : card.kind === 'field' ? card.field.color : (sideColor(card.site.side) ?? '#c9a36a')}>
			<button class="close" onclick={() => (picked = null)} aria-label="Close"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
			{#if card.kind === 'polity'}
				{@const p = card.polity}
				<div class="head"><span class="sign big">{p.sign}</span><h3>{p.en}{#if p.native}<i>{p.native}</i>{/if}</h3></div>
				<p class="motto">{p.motto}</p>
				<dl>
					{#each p.traits as t (t.k)}<dt>{t.k}</dt><dd>{t.v}</dd>{/each}
					<dt>Sign</dt><dd>{p.signNote}</dd>
					<dt>Side</dt><dd>{sideName(p.side)}</dd>
				</dl>
				<p class="sure">The marks are the Greeks’ own contrasts, simplified as handholds. Record: Herodotus, Thucydides.</p>
			{:else if card.kind === 'deity'}
				{@const d = card.deity}
				<h3>{d.en}{#if d.native}<i>{d.native}</i>{/if}</h3>
				<p class="motto">{d.epithet}</p>
				<dl>
					<dt>{id === 'greece' ? 'Rules' : 'Domain'}</dt><dd>{d.domain}</dd>
					<dt>Known by</dt><dd>{d.iconography}</dd>
					<dt>Temper</dt><dd>{d.temperament}</dd>
					<dt>Seat</dt><dd>{d.home}</dd>
				</dl>
				<p>{d.note}</p>
				<p class="sure"><b class="tag {d.sure}">{SURE[d.sure]}</b> {id === 'america' ? 'A real person; the halo is the map’s conceit: America’s gods are its founders and inventors.' : SURE_NOTE[d.sure]}{#if d.living} Living.{/if}</p>
			{:else if card.kind === 'field'}
				<h3>{card.field.en}</h3>
				<p>{card.field.note}</p>
			{:else if card.kind === 'zone'}
				<h3>{card.zone.en}</h3>
				<p>{card.zone.note}</p>
			{:else}
				{@const s = card.site}
				<h3>{s.en}{#if s.native}<i>{s.native}</i>{/if}</h3>
				<p class="meta">
					{#if s.date}<span>{s.date}</span>{/if}
					{#if s.who}<span>{s.who}</span>{/if}
					{#if s.side && sideName(s.side)}<span class="side">{sideName(s.side)}</span>{/if}
				</p>
				<p>{s.note}</p>
				<p class="sure"><b class="tag {s.sure}">{SURE[s.sure]}</b> {SURE_NOTE[s.sure]}</p>
			{/if}
		</article>
	{/if}
</main>

<style lang="scss">
	.region-page {
		position: fixed;
		inset: 0;
		overflow: hidden;
		/* the deep sea's own blue, so the map's edges fall into open water */
		background: #2f5f86;
		color: var(--fg);
	}
	.stage {
		position: absolute;
		inset: 0;
	}
	.loading {
		display: grid;
		place-items: center;
		height: 100%;
		color: var(--fg-muted, #888);
	}
	.panel {
		position: absolute;
		top: 0.75rem;
		left: 0.75rem;
		width: min(21rem, calc(100vw - 1.5rem));
		max-height: calc(100dvh - 1.5rem);
		overflow-y: auto;
		padding: 0.9rem 1rem 1rem;
		border-radius: 14px;
		background: color-mix(in srgb, #15110d 88%, transparent);
		color: #f2ead9;
		button,
		button b,
		button small {
			color: #f2ead9;
		}
		backdrop-filter: blur(10px);
		box-shadow: 0 8px 30px rgb(0 0 0 / 0.35);
		font-size: 0.85rem;
		header {
			display: flex;
			justify-content: space-between;
			align-items: center;
		}
		h1 {
			margin: 0.4rem 0 0.1rem;
			font: 600 1.5rem/1.1 'Cormorant Garamond', Georgia, serif;
			i {
				display: block;
				font-size: 0.9rem;
				opacity: 0.7;
			}
		}
		h2 {
			margin: 1rem 0 0.4rem;
			font-size: 0.68rem;
			letter-spacing: 0.16em;
			text-transform: uppercase;
			opacity: 0.6;
		}
		a {
			color: #e8c877;
		}
	}
	.back {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		text-decoration: none;
		font-size: 0.78rem;
		.material-symbols-outlined {
			font-size: 1rem;
		}
	}
	.fold,
	.close {
		border: 0;
		background: none;
		color: inherit;
		cursor: pointer;
		padding: 0.2rem;
	}
	.era {
		margin: 0.2rem 0;
		color: #e8c877;
		font-weight: 600;
	}
	.blurb {
		margin: 0.3rem 0 0;
		line-height: 1.45;
		opacity: 0.85;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.gods {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		button {
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			padding: 0.25rem 0.5rem;
			border: 1px solid color-mix(in srgb, var(--pc) 60%, transparent);
			border-radius: 8px;
			background: color-mix(in srgb, var(--pc) 14%, transparent);
			color: inherit;
			cursor: pointer;
			text-align: left;
			b {
				font-size: 0.78rem;
			}
			small {
				font-size: 0.64rem;
				font-style: italic;
				opacity: 0.75;
			}
			&.on {
				background: color-mix(in srgb, var(--pc) 40%, transparent);
			}
		}
	}
	.layers button,
	.powers button {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		width: 100%;
		margin-bottom: 3px;
		padding: 0.4rem 0.55rem;
		border: 1px solid rgb(255 255 255 / 0.08);
		border-radius: 8px;
		background: rgb(255 255 255 / 0.03);
		color: inherit;
		text-align: left;
		cursor: pointer;
		opacity: 0.55;
		&.on {
			opacity: 1;
			border-color: rgb(232 200 119 / 0.45);
			background: rgb(232 200 119 / 0.1);
		}
		small {
			margin-left: auto;
			font-size: 0.7rem;
			opacity: 0.7;
		}
	}
	.powers button {
		opacity: 1;
		border-left: 4px solid var(--pc);
		&.on {
			background: color-mix(in srgb, var(--pc) 25%, transparent);
		}
		.pname {
			display: flex;
			flex-direction: column;
			small {
				margin: 0.1rem 0 0;
				font-style: italic;
			}
		}
	}
	.sign {
		flex: none;
		display: grid;
		place-items: center;
		min-width: 2rem;
		height: 2rem;
		padding: 0 0.25rem;
		border-radius: 5px;
		background: var(--pc);
		color: #fffaf0;
		font: 700 0.9rem/1 'Cormorant Garamond', Georgia, serif;
		&.big {
			min-width: 2.8rem;
			height: 2.8rem;
			font-size: 1.3rem;
		}
	}
	.sides {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 0.8rem;
		li {
			display: flex;
			align-items: center;
			gap: 0.35rem;
			font-size: 0.76rem;
		}
		i {
			width: 0.75rem;
			height: 0.75rem;
			border-radius: 2px;
		}
	}
	.sources,
	.others {
		margin-top: 0.9rem;
		font-size: 0.7rem;
		line-height: 1.4;
		opacity: 0.65;
	}
	.card {
		position: absolute;
		right: 0.75rem;
		bottom: 0.75rem;
		width: min(24rem, calc(100vw - 1.5rem));
		max-height: 60dvh;
		overflow-y: auto;
		padding: 1rem 1.1rem;
		border-top: 4px solid var(--pc);
		border-radius: 12px;
		background: color-mix(in srgb, #15110d 92%, transparent);
		color: #f2ead9;
		box-shadow: 0 8px 30px rgb(0 0 0 / 0.4);
		font-size: 0.86rem;
		line-height: 1.5;
		.close {
			position: absolute;
			top: 0.5rem;
			right: 0.5rem;
		}
		.head {
			display: flex;
			align-items: center;
			gap: 0.7rem;
		}
		h3 {
			margin: 0 1.5rem 0.3rem 0;
			font: 600 1.35rem/1.15 'Cormorant Garamond', Georgia, serif;
			i {
				display: block;
				font-size: 0.85rem;
				opacity: 0.7;
			}
		}
		.motto {
			font-style: italic;
			color: color-mix(in srgb, var(--pc) 55%, white);
		}
		dl {
			display: grid;
			grid-template-columns: auto 1fr;
			gap: 0.35rem 0.7rem;
			margin: 0.6rem 0;
		}
		dt {
			font-size: 0.7rem;
			letter-spacing: 0.1em;
			text-transform: uppercase;
			opacity: 0.6;
			padding-top: 0.15rem;
		}
		dd {
			margin: 0;
		}
		.meta {
			display: flex;
			flex-wrap: wrap;
			gap: 0.3rem 0.8rem;
			margin: 0;
			font-size: 0.76rem;
			opacity: 0.75;
		}
		.side {
			color: color-mix(in srgb, var(--pc) 60%, white);
		}
		.sure {
			font-size: 0.74rem;
			opacity: 0.7;
		}
		.tag {
			padding: 0.05rem 0.4rem;
			border-radius: 4px;
			background: rgb(255 255 255 / 0.12);
			font-size: 0.68rem;
			letter-spacing: 0.08em;
			text-transform: uppercase;
			&.legend {
				background: rgb(200 150 255 / 0.25);
			}
			&.record {
				background: rgb(120 200 140 / 0.25);
			}
			&.archaeology {
				background: rgb(230 190 110 / 0.25);
			}
		}
	}
</style>
