<script lang="ts" module>
	import { CULTURE_TOPICS, STAGE_SITES, categoryOf, type StageCategory, type StageSite } from '$lib/stage/sites';

	/** How the places are shelved: by the kingdom whose banner flies over them, then abroad, then the realms of myth. */
	const KIN: { id: string; en: string; ko: string; color: string; has: (s: StageSite) => boolean }[] = [
		{ id: 'silla', en: 'Silla', ko: '신라', color: '#3E79E4', has: (s) => s.flag === 'silla' },
		{ id: 'baekje', en: 'Baekje', ko: '백제', color: '#d4a640', has: (s) => s.flag === 'baekje' },
		{ id: 'goguryeo', en: 'Goguryeo', ko: '고구려', color: '#c0392b', has: (s) => s.flag === 'goguryeo' },
		{ id: 'gaya', en: 'Gaya', ko: '가야', color: '#7a8a3a', has: (s) => s.flag === 'gaya' },
		{ id: 'buyeo', en: 'Buyeo and Jolbon', ko: '부여·졸본', color: '#8a6a4a', has: (s) => s.flag === 'buyeo' || s.flag === 'jolbon' },
		{ id: 'tamla', en: 'Tamla', ko: '탐라', color: '#2e8b7a', has: (s) => s.flag === 'tamla' },
		{ id: 'abroad', en: 'Abroad', ko: '바다 건너', color: '#9a8f80', has: (s) => s.group === 'abroad' },
		{ id: 'realms', en: 'Realms of myth', ko: '신화', color: '#7d6bd6', has: (s) => s.group === 'realms' }
	];

	const firstYear = (s: StageSite) => s.eras[0]?.year ?? 0;
</script>

<script lang="ts">
	/**
	 * The stage's index, one category at a time: the places by kingdom and age, the things in their
	 * halls, and the scenes of how people lived by topic. A new site, hall or scene shows here from
	 * `sites.ts` alone (its `category`, else its `group`); a hall's count comes from its pieces.
	 */
	import StageAtlas from './StageAtlas.svelte';
	import { storyImg } from '$lib/img';
	import { KINGDOMS } from '$lib/people';
	import { BASIS_LABEL, siteThumb, type StageSiteId } from '$lib/stage/sites';

	let {
		show,
		site,
		year,
		ko = false,
		halls,
		counts,
		mapOpen = false,
		onpick,
		onmap
	}: {
		/** Which of the three categories to list. */
		show: StageCategory;
		site: StageSiteId;
		year: number;
		ko?: boolean;
		/** The halls in the museum's order. */
		halls: StageSite[];
		/** Pieces in each hall. */
		counts: Partial<Record<StageSiteId, number>>;
		/** The full-screen map of towns is up. */
		mapOpen?: boolean;
		onpick: (s: StageSite) => void;
		onmap: () => void;
	} = $props();

	const VIEW_KEY = 'stage-index-places';
	let asMap = $state(false);
	$effect(() => {
		asMap = localStorage.getItem(VIEW_KEY) === 'map';
	});
	function setMap(on: boolean) {
		asMap = on;
		localStorage.setItem(VIEW_KEY, on ? 'map' : 'list');
	}

	const placeGroups = $derived.by(() => {
		const hallIds = new Set(halls.map((h) => h.id));
		const left = STAGE_SITES.filter((s) => s.ready && !hallIds.has(s.id) && categoryOf(s) === 'places');
		const taken = new Set<string>();
		const out = KIN.map((k) => {
			const sites = left.filter((s) => !taken.has(s.id) && k.has(s)).sort((a, b) => firstYear(a) - firstYear(b));
			for (const s of sites) taken.add(s.id);
			return { ...k, color: (KINGDOMS as Record<string, { color: string }>)[k.id]?.color ?? k.color, sites };
		});
		// a place whose banner no shelf names yet still shows, at the end, until it is given one
		const rest = left.filter((s) => !taken.has(s.id));
		if (rest.length) out.push({ id: 'other', en: 'Elsewhere', ko: '기타', color: '#9a8f80', has: () => true, sites: rest });
		return out.filter((g) => g.sites.length);
	});

	const placeCount = $derived(placeGroups.reduce((n, g) => n + g.sites.length, 0));

	/** The scenes of daily life, by topic; a topic no list names yet still shows, under Other. */
	const cultureGroups = $derived.by(() => {
		const scenes = STAGE_SITES.filter((s) => s.ready && categoryOf(s) === 'culture').sort((a, b) => firstYear(a) - firstYear(b));
		const named = CULTURE_TOPICS.map((t) => ({ ...t, sites: scenes.filter((s) => s.topic === t.id) as StageSite[] }));
		const rest = scenes.filter((s) => !CULTURE_TOPICS.some((t) => t.id === s.topic));
		if (rest.length) named.push({ id: 'food', en: 'Other', ko: '기타', sites: rest });
		return named.filter((g) => g.sites.length);
	});
	const HALL_NO = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

	function hallSub(h: StageSite) {
		const n = counts[h.id];
		if (n) return ko ? `${n}점` : `${n} pieces`;
		if (h.studio) return ko ? '움직이는 인물' : 'Figures that move';
		if (h.id === 'museum') return ko ? '안뜰과 전시실' : 'The court and its halls';
		return '';
	}

	/** Scroll the open site into view when the index shows it. */
	const nearest = (on: boolean) => (node: HTMLElement) => {
		if (on) requestAnimationFrame(() => node.scrollIntoView({ block: 'nearest' }));
	};
</script>

{#snippet thumbOf(s: StageSite, color: string)}
	{@const src = siteThumb(s)}
	<span class="thumb" style:--c={color}>
		{#if src}<img {...storyImg(src, { kind: 'place', widths: [128, 256], sizes: '2.75rem' })} />{:else}<b aria-hidden="true">{(s.hall?.ko ?? s.ko).slice(0, 1)}</b>{/if}
	</span>
{/snippet}

{#if show === 'things'}
<section class="shelf" aria-labelledby="ix-halls">
	<h2 id="ix-halls"><span>{ko ? '전시관' : 'Halls'}</span><span class="n">{halls.length}</span></h2>
	<ul class="rows">
		{#each halls as h (h.id)}
			{@const on = site === h.id}
			<li>
				<button type="button" class={['row', { on }]} aria-current={on ? 'true' : undefined} onclick={() => onpick(h)} {@attach nearest(on)}>
					{@render thumbOf(h, '#d4a640')}
					<span class="name">
						<span class="ko">{h.hall ? `${h.hall.ko}관` : h.ko}</span>
						<span class="en">{h.hall?.en ?? h.en}</span>
					</span>
					<span class="aside">
						{#if h.hall}<span class="no" title={ko ? `제${HALL_NO.indexOf(h.hall.no) + 1}전시실` : `Hall ${h.hall.no}`}>{h.hall.no}</span>{/if}
						<span class="sub">{hallSub(h)}</span>
					</span>
				</button>
			</li>
		{/each}
	</ul>
</section>

{:else if show === 'places'}
<section class="shelf" aria-labelledby="ix-places">
	<h2 id="ix-places">
		<span>{ko ? '장소' : 'Places'}</span><span class="n">{placeCount}</span>
		<span class="views" role="group" aria-label={ko ? '보기' : 'Show as'}>
			<button type="button" class={{ on: !asMap }} aria-pressed={!asMap} onclick={() => setMap(false)}>{ko ? '목록' : 'List'}</button>
			<button type="button" class={{ on: asMap }} aria-pressed={asMap} onclick={() => setMap(true)}>{ko ? '지도' : 'Map'}</button>
		</span>
	</h2>

	<button type="button" class={['towns', { on: mapOpen }]} aria-pressed={mapOpen} onclick={onmap}>
		<span class="material-symbols-outlined" aria-hidden="true">travel_explore</span>
		<span>{ko ? '마을 모형 지도, 전체 화면' : 'The map of model towns, full screen'}</span>
	</button>

	{#if asMap}
		<StageAtlas {site} {year} {ko} groups={['kingdoms', 'goguryeo', 'abroad', 'realms']} growable={false} {onpick} />
	{:else}
		{#each placeGroups as g (g.id)}
			<h3 style:--c={g.color}><i aria-hidden="true"></i>{ko ? g.ko : g.en}<span class="n">{g.sites.length}</span></h3>
			<ul class="rows">
				{#each g.sites as s (s.id)}
					{@const on = site === s.id}
					<li>
						<button type="button" class={['row', { on }]} aria-current={on ? 'true' : undefined} onclick={() => onpick(s)} {@attach nearest(on)}>
							{@render thumbOf(s, g.color)}
							<span class="name">
								<span class="ko">{s.ko}</span>
								<span class="en">{s.en}</span>
								{#if on}<span class="years">{s.years}</span>{/if}
							</span>
							{#if on}
								<span class={['basis', s.basis.kind]} title={`${BASIS_LABEL[s.basis.kind].en}: ${s.basis.note}`}>{ko ? BASIS_LABEL[s.basis.kind].ko : BASIS_LABEL[s.basis.kind].en}</span>
							{/if}
						</button>
					</li>
				{/each}
			</ul>
		{/each}
	{/if}
</section>
{:else}
<section class="shelf" aria-labelledby="ix-culture">
	<h2 id="ix-culture"><span>{ko ? '사람 사는 모습' : 'How people lived'}</span><span class="n">{cultureGroups.reduce((n, g) => n + g.sites.length, 0)}</span></h2>
	{#each cultureGroups as g (g.en)}
		<h3 style:--c="#b8903a"><i aria-hidden="true"></i>{ko ? g.ko : g.en}<span class="n">{g.sites.length}</span></h3>
		<ul class="rows">
			{#each g.sites as s (s.id)}
				{@const on = site === s.id}
				<li>
					<button type="button" class={['row', { on }]} aria-current={on ? 'true' : undefined} onclick={() => onpick(s)} {@attach nearest(on)}>
						{@render thumbOf(s, '#b8903a')}
						<span class="name">
							<span class="ko">{s.ko}</span>
							<span class="en">{s.en}</span>
							<span class="years">{s.years}</span>
						</span>
					</button>
				</li>
			{/each}
		</ul>
	{/each}
	<p class="coming">
		{ko
			? '부엌과 음식, 소도, 탐라의 풍속, 창고와 곡식, 시장과 돈, 항구, 공방, 제사, 역참이 하나씩 지어지는 대로 여기에 섭니다.'
			: 'The kitchen, the sodo, Tamla’s customs, the granaries, the market and money, the port, the crafts, the rites and the post roads stand here as each is built.'}
	</p>
</section>
{/if}

<style lang="scss">
	.coming {
		margin: 0.8rem 0.4rem 0.2rem;
		font-size: var(--t-meta, 0.7rem);
		line-height: 1.5;
		color: var(--fg-faint);
	}

	.shelf {
		padding: 0.25rem 0 0.6rem;
	}

	h2,
	h3 {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin: 0;
		font-family: var(--ui);
		letter-spacing: -0.005em;
	}

	h2 {
		padding: 0.35rem 0.35rem 0.4rem;
		font-size: var(--t-ui, 0.8rem);
		font-weight: 680;
		color: var(--glass-ink);
	}

	h3 {
		padding: 0.7rem 0.35rem 0.25rem;
		font-size: var(--t-meta, 0.7rem);
		font-weight: 640;
		color: var(--glass-dim);
		& i {
			flex: none;
			width: 0.5rem;
			height: 0.5rem;
			border-radius: 2px;
			background: var(--c);
		}
	}

	.n {
		font-size: var(--t-meta, 0.7rem);
		font-weight: 560;
		font-variant-numeric: tabular-nums;
		color: var(--fg-faint);
	}

	.views {
		display: inline-flex;
		gap: 1px;
		margin-left: auto;
		padding: 2px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--fg) 6%, transparent);
		& button {
			min-height: 1.45rem;
			padding: 0 0.55rem;
			border: 0;
			border-radius: 999px;
			background: transparent;
			color: var(--glass-dim);
			font: inherit;
			font-size: var(--t-meta, 0.7rem);
			font-weight: 600;
			cursor: pointer;
			&.on {
				color: var(--glass-ink);
				background: var(--panel);
				box-shadow: 0 1px 3px rgb(0 0 0 / 0.16);
			}
		}
	}

	.towns {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: 100%;
		margin: 0.15rem 0 0.1rem;
		padding: 0.45rem 0.55rem;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: var(--glass-dim);
		font: inherit;
		font-size: var(--t-ui, 0.8rem);
		text-align: left;
		cursor: pointer;
		& .material-symbols-outlined {
			font-size: 1.1rem;
			color: color-mix(in srgb, var(--gold) 80%, var(--fg));
		}
		&:hover,
		&.on {
			color: var(--glass-ink);
			background: var(--glass-hover);
		}
	}

	.rows {
		display: grid;
		gap: 1px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.row {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		width: 100%;
		min-height: 3.1rem;
		padding: 0.3rem 0.45rem 0.3rem 0.3rem;
		border: 0;
		border-radius: 12px;
		background: transparent;
		color: var(--glass-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background 0.18s;
		&:hover {
			background: var(--glass-hover);
		}
		&:active {
			background: var(--glass-on);
		}
		&.on {
			background: color-mix(in srgb, var(--gold) 16%, transparent);
			box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 45%, transparent);
		}
		&:focus-visible {
			outline: 2px solid color-mix(in srgb, var(--gold) 80%, var(--fg));
			outline-offset: -2px;
		}
	}

	.thumb {
		flex: none;
		width: 2.5rem;
		height: 2.5rem;
		overflow: hidden;
		border-radius: 8px;
		background: color-mix(in srgb, var(--c) 16%, transparent);
		box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.08);
		& img {
			display: block;
			width: 100%;
			height: 100%;
			object-fit: cover;
		}
		/* no picture yet: the first syllable of its name, like a seal */
		& b {
			display: grid;
			place-items: center;
			height: 100%;
			font-family: var(--serif);
			font-size: 1.05rem;
			font-weight: 600;
			color: color-mix(in srgb, var(--c) 70%, var(--fg));
		}
	}

	.name {
		flex: 1;
		min-width: 0;
		display: grid;
		gap: 0.05rem;
		& .ko {
			font-family: var(--serif);
			font-size: var(--t-name, 0.92rem);
			font-weight: 600;
			line-height: 1.2;
		}
		& .en,
		& .years {
			overflow: hidden;
			font-size: var(--t-meta, 0.7rem);
			line-height: 1.3;
			color: var(--glass-dim);
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		& .years {
			white-space: normal;
			color: var(--fg-faint);
		}
	}

	.aside {
		flex: none;
		display: grid;
		justify-items: end;
		gap: 0.1rem;
		& .no {
			font-family: var(--serif);
			font-size: var(--t-meta, 0.7rem);
			font-weight: 600;
			color: color-mix(in srgb, var(--gold) 75%, var(--fg));
		}
		& .sub {
			font-size: var(--t-meta, 0.7rem);
			font-variant-numeric: tabular-nums;
			color: var(--glass-dim);
		}
	}

	.basis {
		flex: none;
		align-self: flex-start;
		margin-top: 0.2rem;
		padding: 0.1rem 0.45rem;
		border: 1px solid var(--glass-line);
		border-radius: 999px;
		font-size: 0.62rem;
		font-weight: 650;
		cursor: help;
		&.historical {
			border-color: color-mix(in srgb, #8fb06a 60%, transparent);
			color: color-mix(in srgb, #6f9a48 85%, var(--fg));
		}
		&.mixed {
			border-color: color-mix(in srgb, #d8b46a 60%, transparent);
			color: color-mix(in srgb, #b8903a 85%, var(--fg));
		}
		&.fictional {
			border-color: color-mix(in srgb, #b28fcc 65%, transparent);
			color: color-mix(in srgb, #9a70b8 85%, var(--fg));
		}
	}
</style>
