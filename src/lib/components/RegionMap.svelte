<script lang="ts">
	/**
	 * A regional map page (/map/america, /map/greece), in the Samhan map's own chrome (MapApp): the
	 * settings panel with its switches and layer strips, each layer's parts folded beneath it, and a
	 * card on the right for whatever the reader opens. Every card says how we know it.
	 */
	import { onMount } from 'svelte';
	import { slide, fly } from 'svelte/transition';
	import KitStage from './diagrams/three/KitStage.svelte';
	import MapLayerStrip from './MapLayerStrip.svelte';
	import MapSearch, { type MapFind } from './MapSearch.svelte';
	import { REGION_SCENE } from './diagrams/three/scenes';
	import type { RegionLayerKey, RegionPart } from './diagrams/three/scenes/region/RegionScene.svelte';
	import { REGION_SPECS, type Sure } from '$lib/regionMaps';
	import { logoSvg } from '$lib/regionMaps/logos';
	import { NATIONAL, PARTY, PEOPLE_PER_US_FIGURE, RACES, US_POPULATION } from '$lib/regionMaps/usPeople';
	import '$lib/regionMaps/mapChrome.scss';

	let { id }: { id: 'america' | 'greece' } = $props();
	const spec = $derived(REGION_SPECS[id]);

	let layers = $state<Record<RegionLayerKey, boolean>>({ myth: true, political: true, military: true, economic: true, natural: true, elevation: false, population: false });
	let parts = $state<Record<RegionPart, boolean>>({ gods: true, holy: true, fields: true, realms: true, cities: true, companies: true, universities: true, resources: true, woods: true, rivers: true, landNames: true });
	let openParts = $state<Partial<Record<RegionLayerKey, boolean>>>({});
	let solo = $state<RegionLayerKey | null>(null);
	let saved: Record<RegionLayerKey, boolean> | null = null;
	let labels = $state(true);
	let motion = $state(true);
	let picked = $state<string | null>(null);
	let folded = $state(false);

	const TYPES = $derived(
		(
			[
				['myth', 'Mythical', 'auto_awesome', id === 'greece' ? 'Gods, oracles, sanctuaries' : 'Founders, sacred lands, shrines'],
				['political', 'Political', 'flag', id === 'greece' ? 'Poleis, leagues, empires' : 'States, capital, cities'],
				['military', 'Military', 'swords', id === 'greece' ? 'Battles and Xerxes’ march' : 'Battlefields'],
				['economic', 'Economic', 'payments', id === 'greece' ? 'Mines, harvests, trade' : 'Headquarters, universities, resources'],
				['natural', 'Natural', 'forest', 'Woods, rivers, plains, deserts'],
				['elevation', 'Elevation', 'landscape', 'Height in colour, contours, peaks'],
				['population', 'Population', 'groups', id === 'america' ? 'Who lives where, and how they voted' : 'In Athens and Persia alike: not yet']
			] as const
		).map(([k, en, icon, sub]) => ({ id: k as RegionLayerKey, en, icon, sub, here: k === 'population' ? id === 'america' : k === 'military' ? spec.sites.some((s) => s.layer === 'military') || !!spec.routes?.length : true }))
	);
	const PARTS: Partial<Record<RegionLayerKey, { id: RegionPart; en: string; icon: string }[]>> = $derived({
		myth: [
			{ id: 'gods', en: id === 'greece' ? 'Gods' : 'Founders', icon: 'auto_awesome' },
			{ id: 'holy', en: 'Holy places', icon: 'temple_buddhist' },
			...(spec.fields?.length ? [{ id: 'fields' as const, en: 'Fields of power', icon: 'blur_on' }] : [])
		],
		political: [
			{ id: 'realms', en: id === 'greece' ? 'Realms and borders' : 'The 2024 vote by county', icon: 'flag' },
			{ id: 'cities', en: 'Cities', icon: 'location_city' }
		],
		economic: [
			...(spec.companies?.length ? [{ id: 'companies' as const, en: 'Headquarters', icon: 'domain' }] : []),
			...(spec.universities?.length ? [{ id: 'universities' as const, en: 'Universities', icon: 'school' }] : []),
			{ id: 'resources', en: 'Resources', icon: 'oil_barrel' }
		],
		natural: [
			{ id: 'woods', en: 'Woods', icon: 'park' },
			{ id: 'rivers', en: 'Rivers', icon: 'water' },
			{ id: 'landNames', en: 'Land names', icon: 'title' }
		]
	});

	function toggleSolo(k: RegionLayerKey) {
		if (solo === k) {
			if (saved) layers = saved;
			solo = null;
			saved = null;
			return;
		}
		if (!solo) saved = { ...layers };
		solo = k;
		for (const t of TYPES) layers[t.id] = t.id === k;
	}

	const SURE: Record<Sure, string> = { record: 'Record', archaeology: 'Dug', legend: 'Legend', placed: 'Placed' };
	const SURE_NOTE: Record<Sure, string> = {
		record: 'Written in a source of the time, or a standing public record.',
		archaeology: 'Excavated and dated.',
		legend: 'A story told of the place: myth, legend, tradition. The place is real; the tale may not be.',
		placed: 'Known from the sources; where exactly it stood is a modern placement.'
	};

	const card = $derived.by(() => {
		if (!picked) return null;
		if (picked.startsWith('co:')) {
			const c = spec.companies?.find((x) => `co:${x.id}` === picked);
			return c ? { kind: 'company' as const, c } : null;
		}
		if (picked.startsWith('uni:')) {
			const u = spec.universities?.find((x) => `uni:${x.id}` === picked);
			return u ? { kind: 'uni' as const, u } : null;
		}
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
	const cardColor = $derived(
		!card
			? '#c9a36a'
			: card.kind === 'polity'
				? card.polity.color
				: card.kind === 'zone'
					? card.zone.color
					: card.kind === 'deity'
						? card.deity.color
						: card.kind === 'field'
							? card.field.color
							: card.kind === 'uni'
								? card.u.color
								: card.kind === 'company'
									? '#e8c35a'
									: (sideColor(card.site.side) ?? '#c9a36a')
	);

	/* the search: everything with a name */
	const finds = $derived<MapFind[]>([
		...(spec.deities ?? []).map((d) => ({ key: d.id, en: d.en, ko: d.en, also: [d.epithet], kind: { en: id === 'greece' ? 'God' : 'Founder', ko: '신', icon: 'auto_awesome' }, color: '#e8c35a' })),
		...(spec.polities ?? []).map((p) => ({ key: p.id, en: p.en, ko: p.en, also: p.native ? [p.native] : [], kind: { en: 'Realm', ko: '나라', icon: 'flag' }, color: p.color })),
		...(spec.companies ?? []).map((c) => ({ key: `co:${c.id}`, en: c.en, ko: c.en, also: [c.city], kind: { en: 'Headquarters', ko: '본사', icon: 'domain' }, color: '#2f9e5b' })),
		...(spec.universities ?? []).map((u) => ({ key: `uni:${u.id}`, en: u.en, ko: u.en, also: [u.city], kind: { en: 'University', ko: '대학', icon: 'school' }, color: u.color })),
		...spec.sites.map((s) => ({ key: s.id, en: s.en, ko: s.en, also: s.native ? [s.native] : [], kind: { en: s.layer[0].toUpperCase() + s.layer.slice(1), ko: s.layer, icon: 'place' }, color: sideColor(s.side) }))
	]);
	function found(f: MapFind) {
		picked = f.key;
		const layer = f.key.startsWith('co:') || f.key.startsWith('uni:') ? 'economic' : spec.deities?.some((d) => d.id === f.key) ? 'myth' : spec.polities?.some((p) => p.id === f.key) ? 'political' : spec.sites.find((s) => s.id === f.key)?.layer;
		if (layer) layers[layer as RegionLayerKey] = true;
	}

	/* ?on=population,elevation opens those layers (and ?off=myth closes), so a link can show a view */
	onMount(() => {
		const q = new URLSearchParams(location.search);
		for (const k of (q.get('on') ?? '').split(',')) if (k in layers) layers[k as RegionLayerKey] = true;
		for (const k of (q.get('off') ?? '').split(',')) if (k in layers) layers[k as RegionLayerKey] = false;
		if (q.get('on')?.includes('population')) openParts.population = true;
	});

	const millions = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : `${Math.round(n / 1000)}k`);
</script>

<svelte:head>
	<title>{spec.title} · Map · King for All</title>
	<meta name="description" content={spec.blurb} />
</svelte:head>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (picked = null)} />

<main class="map-page region-map">
	<div class="atlas" class:open={!folded}>
		<div class="frame">
			<KitStage
				scene={REGION_SCENE}
				active
				orbit
				fill
				keepFallback={false}
				maxZoom={24}
				sceneProps={{ id, layers: { ...layers }, parts: { ...parts }, labels, motion, picked, onpick: (k: string) => (picked = picked === k ? null : k) }}
			>
				{#snippet fallback()}
					<div class="loading">Loading the map…</div>
				{/snippet}
			</KitStage>
		</div>
		<div class="chrome">
			<div class={['corner', 'tl', 'panel', { folded }]}>
				<div class="panel-head">
					<div class="seg" style:--n={3} style:--i={id === 'greece' ? 1 : 2} role="group" aria-label="Which map">
						<span class="seg-thumb" aria-hidden="true"></span>
						<a class="seg-btn" href="/map"><span class="chip-text">Samhan</span></a>
						<a class="seg-btn" href="/map/greece" aria-current={id === 'greece' ? 'page' : undefined}><span class="chip-text">Greece</span></a>
						<a class="seg-btn" href="/map/america" aria-current={id === 'america' ? 'page' : undefined}><span class="chip-text">America</span></a>
					</div>
					<button type="button" class="fold" aria-expanded={!folded} title={folded ? 'Show the map settings' : 'Hide the map settings'} onclick={() => (folded = !folded)}>
						<span class="material-symbols-outlined" aria-hidden="true">tune</span>
						<span class="material-symbols-outlined chev" aria-hidden="true">expand_less</span>
					</button>
				</div>
				<div class="search-row">
					<MapSearch items={finds} ko={false} onpick={found} />
				</div>
				<div class="panel-body" inert={folded}>
					<div class="panel-inner">
						<section class="sect">
							<h2 class="cap">{spec.title}<span class="cap-note">{spec.era}</span></h2>
							<p class="blurb">{spec.blurb}</p>
						</section>

						<div class="switches">
							<button type="button" role="switch" class="switch" aria-checked={labels} onclick={() => (labels = !labels)}>
								<span class="track" aria-hidden="true"><span class="knob"></span></span>
								<span class="material-symbols-outlined" aria-hidden="true">title</span>Names
							</button>
							<button type="button" role="switch" class="switch" aria-checked={motion} onclick={() => (motion = !motion)} title="Motion: the sea, the holy places turning, the marches’ pulses, the crowds">
								<span class="track" aria-hidden="true"><span class="knob"></span></span>
								<span class="material-symbols-outlined" aria-hidden="true">animation</span>Motion
							</button>
						</div>

						<section class="sect">
							<h2 class="cap">Layers</h2>
							<div class="layers" role="group" aria-label="Map layers">
								{#each TYPES as t (t.id)}
									{@const hasParts = t.here && (!!PARTS[t.id]?.length || (t.id === 'population' && layers.population))}
									{@const opened = hasParts && !!openParts[t.id]}
									<div class="layer" class:on={layers[t.id] && t.here} class:away={!t.here} class:solo={solo === t.id}>
										<div class="strip">
											<MapLayerStrip id={t.id} />
											<button type="button" class="strip-main" aria-pressed={layers[t.id] && t.here} disabled={!t.here} title={t.sub} onclick={() => (layers[t.id] = !layers[t.id])}>
												<span class="material-symbols-outlined" aria-hidden="true">{t.icon}</span>
												<span class="strip-name">{t.en}</span>
												<span class="strip-sub">{t.sub}</span>
											</button>
											{#if hasParts}
												<button type="button" class="strip-btn caret" aria-expanded={opened} title="Its parts" onclick={() => (openParts[t.id] = !openParts[t.id])}>
													<span class="material-symbols-outlined" aria-hidden="true">expand_more</span>
												</button>
											{/if}
											{#if t.here}
												<button
													type="button"
													class="strip-btn only"
													aria-pressed={solo === t.id}
													title={solo === t.id ? 'Bring the other layers back' : 'Only this layer'}
													onclick={() => toggleSolo(t.id)}
												>
													<span class="material-symbols-outlined" aria-hidden="true">{solo === t.id ? 'check_box' : 'check_box_outline_blank'}</span>
												</button>
											{/if}
										</div>
										{#if opened && t.id === 'population'}
											<!-- the groups side by side, as the Samhan map shows its realms: the bar is the nation's share -->
											<ul class="headcount" transition:slide={{ duration: 200 }}>
												{#each RACES as r (r.id)}
													<li style:--hc={r.color}>
														<span class="hc-name">{r.en}</span>
														<span class="hc-bar"><i style:width="{(NATIONAL[r.id] / NATIONAL.white) * 100}%"></i></span>
														<span class="hc-n" title="{Math.round((NATIONAL[r.id] / 100) * (US_POPULATION / PEOPLE_PER_US_FIGURE))} figures">{millions((NATIONAL[r.id] / 100) * US_POPULATION)}</span>
													</li>
												{/each}
												<li class="hc-gap" aria-hidden="true"></li>
												{#each [['r', 77_302_580], ['d', 75_017_613]] as const as [k, n] (k)}
													<li style:--hc={PARTY[k].color}>
														<span class="hc-name">{PARTY[k].en}</span>
														<span class="hc-bar"><i style:width="{(n / 77_302_580) * 100}%"></i></span>
														<span class="hc-n">{millions(n)}</span>
													</li>
												{/each}
												<li class="hc-none">
													One figure for every {PEOPLE_PER_US_FIGURE.toLocaleString()} people, county by county (Census estimates, July 2024; Hispanic of any race, the
													others not Hispanic). The head is the group's skin; the shirt is a vote drawn from the group's national 2024 lean (Pew validated voters),
													shifted to match the county's real result. An estimate: no one's ballot is known.
												</li>
											</ul>
										{:else if opened}
											<div class="parts" transition:slide={{ duration: 200 }}>
												{#each PARTS[t.id] ?? [] as part (part.id)}
													<button type="button" class="part" aria-pressed={parts[part.id]} onclick={() => (parts[part.id] = !parts[part.id])}>
														<span class="material-symbols-outlined" aria-hidden="true">{part.icon}</span>{part.en}
													</button>
												{/each}
											</div>
										{/if}
									</div>
								{/each}
							</div>
						</section>

						{#if spec.polities?.length}
							<section class="sect">
								<h2 class="cap">The powers</h2>
								<ul class="headcount powers">
									{#each spec.polities as p (p.id)}
										<li style:--hc={p.color}>
											<button type="button" class="power" onclick={() => (picked = p.id)}><span class="sign">{p.sign}</span><span class="hc-name">{p.en}</span><small>{p.motto}</small></button>
										</li>
									{/each}
								</ul>
							</section>
						{/if}
						<p class="sources"><b>Sources.</b> {spec.sources.join('; ')}.</p>
					</div>
				</div>
			</div>
		</div>

		{#if card}
			<aside class="dock" transition:fly={{ x: 28, duration: 220 }}>
				<article class="preview card" style:--pc={cardColor}>
					<button type="button" class="dock-x" onclick={() => (picked = null)} aria-label="Close">
						<span class="material-symbols-outlined" aria-hidden="true">close</span>
					</button>
					{#if card.kind === 'company'}
						{@const c = card.c}
						<div class="head"><span class="logo">{@html logoSvg(c.logo)}</span><h3>{c.en}</h3></div>
						<p class="kicker">Headquarters · {c.city}</p>
						<p>{c.what}</p>
						{#if c.god}
							{@const g = spec.deities?.find((d) => d.id === c.god)}
							{#if g}<p class="motto">Its god: <button type="button" class="link" onclick={() => (picked = g.id)}>{g.en}, {g.epithet}</button></p>{/if}
						{/if}
						<p class="sure"><b class="tag record">Record</b> The company’s own address, 2025. The mark is a simplified sign of its logo; the name and logo are its owner’s.</p>
					{:else if card.kind === 'uni'}
						{@const u = card.u}
						<div class="head"><span class="shield" style:--uc={u.color} style:--ue={u.edge}>{u.mark.split(' ')[0]}</span><h3>{u.en}</h3></div>
						<p class="kicker">{u.city} · founded {u.founded}</p>
						<dl>
							{#if u.rank}<dt>Rank</dt><dd>{u.rank} among national universities (U.S. News, 2025–26)</dd>{:else}<dt>Rank</dt><dd>A service academy, ranked apart</dd>{/if}
						</dl>
						<p class="sure"><b class="tag record">Record</b> U.S. News &amp; World Report, Best National Universities 2025–26. Ties share a number.</p>
					{:else if card.kind === 'polity'}
						{@const p = card.polity}
						<div class="head"><span class="sign big">{p.sign}</span><h3>{p.en}{#if p.native}<i>{p.native}</i>{/if}</h3></div>
						<p class="motto">{p.motto}</p>
						<dl>
							{#each p.traits as tr (tr.k)}<dt>{tr.k}</dt><dd>{tr.v}</dd>{/each}
							<dt>Sign</dt><dd>{p.signNote}</dd>
							<dt>Side</dt><dd>{sideName(p.side)}</dd>
						</dl>
						<p class="sure">The marks are the Greeks’ own contrasts, simplified as handholds. Record: Herodotus, Thucydides. The borders are drawn from the leagues of 480 BC: a placement, not a survey.</p>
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
						<p class="kicker">
							{#if s.date}<span>{s.date}</span>{/if}
							{#if s.who}<span>{s.who}</span>{/if}
							{#if s.side && sideName(s.side)}<span class="side">{sideName(s.side)}</span>{/if}
						</p>
						<p>{s.note}</p>
						<p class="sure"><b class="tag {s.sure}">{SURE[s.sure]}</b> {SURE_NOTE[s.sure]}</p>
					{/if}
				</article>
			</aside>
		{/if}
	</div>
</main>

<style lang="scss">
	.loading {
		display: grid;
		place-items: center;
		height: 100%;
		color: var(--fg-faint);
	}
	.frame {
		position: absolute;
		inset: 0;
		/* the open sea, so the map's edge falls into water */
		background: #0b2a44;
		:global(html[data-theme='light']) & {
			background: #2a5f92;
		}
	}
	.seg a.seg-btn {
		text-decoration: none;
		justify-content: center;
	}
	.blurb {
		margin: 0;
		padding: 0 0.3rem;
		font-size: 0.76rem;
		line-height: 1.45;
		color: var(--fg-muted, var(--fg-faint));
	}
	.cap .cap-note {
		margin-left: auto;
	}
	.powers li {
		grid-template-columns: 1fr;
	}
	.power {
		all: unset;
		display: flex;
		align-items: center;
		gap: 0.45rem;
		cursor: pointer;
		width: 100%;
		& small {
			margin-left: auto;
			font-size: 0.66rem;
			font-style: italic;
			color: var(--fg-faint);
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			max-width: 9rem;
		}
	}
	.sign {
		flex: none;
		display: grid;
		place-items: center;
		min-width: 1.6rem;
		height: 1.6rem;
		padding: 0 0.2rem;
		border-radius: 50%;
		background: var(--hc, var(--pc));
		color: #fffaf0;
		font: 700 0.78rem/1 var(--serif);
		&.big {
			min-width: 2.6rem;
			height: 2.6rem;
			font-size: 1.2rem;
		}
	}
	.sources {
		margin: 0.3rem 0 0;
		padding: 0 0.3rem;
		font-size: 0.66rem;
		line-height: 1.4;
		color: var(--fg-faint);
	}
	.dock {
		bottom: 1rem;
	}
	.card {
		height: auto;
		max-height: 100%;
		overflow-y: auto;
		padding: 1rem 1.1rem;
		border-top: 4px solid var(--pc);
		background: rgb(8 8 10 / 0.9);
		backdrop-filter: blur(14px);
		font-size: 0.86rem;
		line-height: 1.5;
		:global(html[data-theme='light']) & {
			background: rgb(255 252 246 / 0.94);
		}
		.head {
			display: flex;
			align-items: center;
			gap: 0.7rem;
		}
		.logo :global(svg) {
			width: 2.6rem;
			height: 2.6rem;
			display: block;
		}
		.shield {
			display: grid;
			place-items: center;
			width: 2.4rem;
			height: 2.8rem;
			background: var(--uc);
			color: var(--ue);
			font: 800 0.8rem/1 var(--serif);
			clip-path: polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%);
		}
		h3 {
			margin: 0 1.8rem 0.3rem 0;
			font: 600 1.35rem/1.15 var(--serif);
			color: var(--fg-strong, var(--fg));
			i {
				display: block;
				font-size: 0.85rem;
				opacity: 0.7;
			}
		}
		.motto {
			font-style: italic;
			color: color-mix(in srgb, var(--pc) 55%, var(--fg));
		}
		.kicker {
			display: flex;
			flex-wrap: wrap;
			gap: 0.3rem 0.8rem;
			margin: 0;
			font-size: 0.74rem;
			color: var(--gold);
		}
		dl {
			display: grid;
			grid-template-columns: auto 1fr;
			gap: 0.35rem 0.7rem;
			margin: 0.6rem 0;
		}
		dt {
			font-size: 0.66rem;
			letter-spacing: 0.1em;
			text-transform: uppercase;
			color: var(--fg-faint);
			padding-top: 0.2rem;
		}
		dd {
			margin: 0;
		}
		.sure {
			font-size: 0.72rem;
			color: var(--fg-faint);
		}
		.link {
			all: unset;
			cursor: pointer;
			text-decoration: underline;
		}
		.tag {
			padding: 0.05rem 0.4rem;
			border-radius: 4px;
			background: rgb(128 128 128 / 0.2);
			font-size: 0.66rem;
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
	.dock-x {
		position: absolute;
		top: 0.5rem;
		right: 0.5rem;
	}
</style>
