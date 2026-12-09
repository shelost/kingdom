<script lang="ts">
	/**
	 * The Stage's site picker, as a map or a list. The map is the map page's 3D map with
	 * only its Political and Elevation types on and none of its settings, the built sites
	 * lit, the open one ringed: scroll out (or pick a frame) from Samhan to the two courts to the known world, where Persia and Rome give way to
	 * the road west, the Western Flower Fields and the Gateway. Docked beside the stage,
	 * or opened large over it. The list groups every built site; it is also what shows
	 * without WebGL.
	 */
	import { onMount } from 'svelte';
	import KitStage from '$lib/components/diagrams/three/KitStage.svelte';
	import { MAP_SCENE } from '$lib/components/diagrams/three/scenes';
	import { formatYear } from '$lib/borders';
	import { COSMOS_SCOPES, viewBox, type CosmosScope } from '$lib/cosmos';
	import { storyImg } from '$lib/img';
	import { STAGE_ANCHORS, stageSiteOf } from '$lib/stage/placeStage';
	import { STAGE_MAP_LAYERS } from '$lib/stage/stageMap';
	import { STAGE_SITES, SITE_GROUPS, siteFlag, siteThumb, type StageSite, type StageSiteId } from '$lib/stage/sites';

	let {
		site,
		year,
		ko = false,
		groups,
		growable = true,
		onpick
	}: {
		site: StageSiteId;
		/** The year the map shows (the stage's, or the last real one under a myth realm). */
		year: number;
		ko?: boolean;
		/** Only these groups, on the map and in the list (the stage's Places shelf leaves the halls out). */
		groups?: StageSite['group'][];
		/** The map may open large over the page. Off inside a floating panel, whose glass would hold the large map inside it. */
		growable?: boolean;
		onpick: (s: StageSite) => void;
	} = $props();

	const shows = (s: StageSite) => !groups || groups.includes(s.group);

	const MODE_KEY = 'stage-atlas-mode';
	type Mode = 'map' | 'list';
	const MODES: { id: Mode; icon: string; en: string; ko: string }[] = [
		{ id: 'map', icon: 'map', en: 'Map', ko: '지도' },
		{ id: 'list', icon: 'view_list', en: 'List', ko: '목록' }
	];
	let mode = $state<Mode>('map');
	onMount(() => {
		const saved = localStorage.getItem(MODE_KEY);
		if (saved === 'map' || saved === 'list') mode = saved;
	});

	function setMode(next: Mode) {
		mode = next;
		if (next === 'list') expanded = false;
		localStorage.setItem(MODE_KEY, next);
	}

	const listed = $derived(SITE_GROUPS.map((g) => ({ ...g, sites: STAGE_SITES.filter((s) => s.ready && s.group === g.id && shows(s)) })).filter((g) => g.sites.length));
	const anchors = $derived(STAGE_ANCHORS.filter((a) => shows(a.site)));

	const ORDER: CosmosScope[] = ['samhan', 'sphere', 'world', 'cosmos'];
	const FRAME_OF = { sheet: 'samhan', sky: 'samhan', abroad: 'sphere', myth: 'cosmos' } as const;
	/** The open site's own frame (a link or the URL lands there); the reader's chips and scroll override it. */
	let scope = $state<CosmosScope>('samhan');
	const layout = 'circles' as const;
	$effect(() => {
		const where = STAGE_ANCHORS.find((a) => a.site.id === site)?.where ?? 'sheet';
		scope = FRAME_OF[where];
	});
	let expanded = $state(false);
	let boxW = $state(0);
	let boxH = $state(0);
	let atlasH = $state(0);
	/** The docked height, held while the map is open large so the column keeps its place. */
	let lastDockH = 0;
	let dockH = $derived.by(() => (expanded ? lastDockH : (lastDockH = atlasH)));

	function zoomOut() {
		const i = ORDER.indexOf(scope);
		if (i < ORDER.length - 1) scope = ORDER[i + 1];
	}

	function pick(s: StageSite) {
		onpick(s);
		expanded = false;
	}

	/** Docked, the box takes each frame's shape: the peninsula is square, the known world wide. */
	const DOCK_ASPECT: Record<CosmosScope, number> = { samhan: 1, sphere: 1.15, world: 1.2, cosmos: 1 };
	const aspect = $derived(
		expanded && boxW && boxH ? boxW / boxH : scope === 'cosmos' ? viewBox(layout).w / viewBox(layout).h : DOCK_ASPECT[scope]
	);
	/** A miniature town that is a built site opens it, as its light does. */
	function onsite(id: string): boolean {
		const s = stageSiteOf(id);
		if (!s || !shows(s)) return false;
		pick(s);
		return true;
	}
	/** The map page's map, Political and Elevation only (see stageMap.ts). */
	const sceneProps = $derived({
		...STAGE_MAP_LAYERS,
		year,
		ko,
		scope,
		layout,
		select: { anchors, active: site, onselect: pick },
		minis: { boost: 1, onsite },
		onscope: (s: CosmosScope) => (scope = s)
	});
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (expanded = false)} />

{#if expanded}
	<button type="button" class="scrim" aria-label={ko ? '지도 닫기' : 'Close the map'} onclick={() => (expanded = false)}></button>
{/if}

{#snippet siteList()}
	<nav class="picks" aria-label={ko ? '무대' : 'Sites'}>
		{#each listed as g (g.id)}
			<h3 class="group">{ko ? g.ko : g.en}</h3>
			{#each g.sites as s (s.id)}
				{@const flag = siteFlag(s, s.id === site ? year : undefined)}
				{@const thumb = siteThumb(s)}
				<button type="button" class={{ on: site === s.id }} aria-current={site === s.id ? 'true' : undefined} onclick={() => pick(s)}>
					<span class="thumb">
						{#if thumb}
							<img class="shot" {...storyImg(thumb, { kind: 'place', widths: [256, 384], sizes: '10rem' })} />
						{:else}
							<span class="shot blank" style:--c={flag.color}></span>
						{/if}
						{#if s.timeless}
							<span class="flag myth" style:--c={flag.color} role="img" aria-label={flag.name} title={flag.name}>
								<span class="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
							</span>
						{:else if flag.src}
							<img class="flag" src={flag.src} alt={flag.name} title={flag.name} loading="lazy" decoding="async" />
						{:else}
							<span class="flag swatch" style:--c={flag.color} role="img" aria-label={flag.name} title={flag.name}></span>
						{/if}
					</span>
					<span class="name">
						<span class="ko">{s.ko}</span>
						<span class="en">{s.en}</span>
					</span>
				</button>
			{/each}
		{/each}
	</nav>
{/snippet}

<div class="slot" style:height={expanded && dockH ? `${dockH}px` : undefined}>
	<section class={['atlas', { full: expanded }]} aria-label={ko ? '3D 무대 고르기' : 'Choose a 3D site'} bind:clientHeight={atlasH}>
		<header class="bar">
			<div class="modes" role="group" aria-label={ko ? '보기' : 'Show as'}>
				{#each MODES as m (m.id)}
					<button type="button" class={{ on: mode === m.id }} aria-pressed={mode === m.id} title={ko ? m.ko : m.en} onclick={() => setMode(m.id)}>
						<span class="material-symbols-outlined" aria-hidden="true">{m.icon}</span>
						<span class="scope-text">{ko ? m.ko : m.en}</span>
					</button>
				{/each}
			</div>
			{#if mode === 'map'}
				<div class="scopes" role="group" aria-label={ko ? '보는 범위' : 'Frame'}>
					{#each COSMOS_SCOPES as s (s.id)}
						<button type="button" class={{ on: scope === s.id }} aria-pressed={scope === s.id} title={ko ? s.ko : s.en} onclick={() => (scope = s.id)}>
							<span class="material-symbols-outlined" aria-hidden="true">{s.icon}</span>
							<span class="scope-text">{ko ? s.ko : s.en}</span>
						</button>
					{/each}
				</div>
				<span class="year">{formatYear(year, ko)}</span>
				{#if growable}<button
					type="button"
					class="grow"
					aria-label={expanded ? (ko ? '작게' : 'Dock the map') : ko ? '크게 보기' : 'Open the map large'}
					title={expanded ? (ko ? '작게' : 'Dock the map') : ko ? '크게 보기' : 'Open the map large'}
					onclick={() => (expanded = !expanded)}
				>
					<span class="material-symbols-outlined" aria-hidden="true">{expanded ? 'close_fullscreen' : 'open_in_full'}</span>
				</button>{/if}
			{/if}
		</header>

		{#if mode === 'list'}
			<div class="list">{@render siteList()}</div>
		{:else}
			<div class="box" bind:clientWidth={boxW} bind:clientHeight={boxH}>
				<KitStage scene={MAP_SCENE} active orbit keepFallback={false} {aspect} reframe={scope} onzoomout={zoomOut} {sceneProps}>
					{#snippet fallback()}
						{@render siteList()}
					{/snippet}
				</KitStage>
			</div>
		{/if}

		<p class="hint" hidden={mode === 'list'}>
			{#if scope === 'samhan'}
				{ko ? '점에 올리면 미리보기, 누르면 무대가 열립니다. 바깥으로 스크롤하면 화와 왜, 그리고 천하.' : 'Hover a light to preview, click to open it. Scroll out for the Ecumene, then the World, then the Cosmos.'}
			{:else}
				{ko ? '이승과 저승은 서천꽃밭에서 맞닿은 두 원입니다.' : 'This world and that world are two circles joined at the flower fields.'}
				{#if scope === 'cosmos'}
					{ko ? '삼한의 불빛을 누르면 돌아갑니다.' : "Click Samhan's light to fly home."}
				{/if}
				<span class="credit">{ko ? '국경: Cliopatria (CC BY 4.0) · 해안: Natural Earth' : 'Borders: Cliopatria (CC BY 4.0) · coast: Natural Earth'}</span>
			{/if}
		</p>
	</section>
</div>

<style lang="scss">
	.slot {
		position: relative;
	}

	.atlas {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		border-radius: var(--radius);
		&.full {
			position: fixed;
			z-index: 61;
			inset: 4.1rem max(1rem, 3vw) calc(1rem + var(--tabbar-space, 0px));
			padding: 0.6rem;
			background: color-mix(in srgb, var(--bg) 92%, #000);
			border: 1px solid var(--hairline);
			box-shadow: 0 30px 80px rgb(0 0 0 / 0.55);
		}
	}

	.scrim {
		position: fixed;
		inset: 0;
		z-index: 60;
		border: 0;
		background: rgb(0 0 0 / 0.5);
		backdrop-filter: blur(3px);
		cursor: zoom-out;
	}

	.bar {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.scopes,
	.modes {
		display: flex;
		flex-wrap: wrap;
		gap: 2px;
		padding: 2px;
		border-radius: 999px;
		border: 1px solid var(--hairline);
	}

	.modes {
		flex-wrap: nowrap;
		flex: none;
	}

	.modes .scope-text {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
	}

	.scopes button,
	.modes button,
	.grow {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		min-height: 1.75rem;
		padding: 0 0.6rem;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--fg-faint);
		font: inherit;
		font-size: 0.74rem;
		font-weight: 600;
		cursor: pointer;
		transition: background 0.18s, color 0.18s;
	}

	.modes button {
		position: relative;
		padding: 0 0.5rem;
	}

	.scopes button:hover,
	.modes button:hover,
	.grow:hover {
		color: var(--fg-strong, var(--fg));
	}

	.scopes button.on,
	.modes button.on {
		color: var(--fg-strong, var(--fg));
		background: color-mix(in srgb, var(--gold) 16%, transparent);
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 55%, transparent);
	}

	.material-symbols-outlined {
		font-size: 1rem;
	}

	.year {
		margin-left: auto;
		font-family: var(--serif);
		font-size: 0.78rem;
		color: var(--fg-faint);
		white-space: nowrap;
	}

	.grow {
		padding: 0;
		width: 1.9rem;
		justify-content: center;
		border: 1px solid var(--hairline);
	}

	.box {
		position: relative;
		min-height: 0;
		border-radius: var(--radius);
		overflow: hidden;
		border: 1px solid var(--hairline);
		background: radial-gradient(ellipse at 50% 40%, color-mix(in srgb, var(--bg) 80%, #1a2233) 0%, var(--bg) 75%);
		.atlas.full & {
			flex: 1;
		}
	}

	.list {
		max-height: min(26rem, 52svh);
		overflow: auto;
		border-radius: var(--radius);
		border: 1px solid var(--hairline);
	}

	.hint {
		margin: 0;
		font-size: 0.7rem;
		line-height: 1.35;
		color: var(--fg-faint);
	}

	.credit {
		display: block;
		margin-top: 0.15rem;
		font-size: 0.62rem;
		opacity: 0.8;
	}

	/* ———————————— the list (and the no-WebGL fallback): cards grouped by kind ———————————— */

	.picks {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.35rem;
		padding: 0.35rem;
		& .group {
			grid-column: 1 / -1;
			margin: 0.35rem 0.15rem 0;
			font-size: 0.66rem;
			font-weight: 650;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			color: var(--fg-faint);
			&:first-child {
				margin-top: 0.1rem;
			}
		}
		& button {
			/* a full-bleed card, as the wiki's compressed tiles: the board fills it, the name sits on a shade at its foot */
			position: relative;
			display: block;
			min-width: 0;
			aspect-ratio: 4 / 3;
			overflow: hidden;
			text-align: left;
			padding: 0;
			border-radius: var(--radius);
			border: 1px solid var(--hairline);
			background: var(--panel-sunken);
			color: #f4efe6;
			font: inherit;
			cursor: pointer;
			transition: border-color 0.18s, box-shadow 0.18s;
			&:hover {
				border-color: color-mix(in srgb, var(--fg) 30%, var(--hairline));
			}
			&.on {
				border-color: color-mix(in srgb, var(--gold) 80%, var(--hairline));
				box-shadow: 0 0 0 1px color-mix(in srgb, var(--gold) 70%, transparent);
			}
		}
	}

	.thumb {
		position: absolute;
		inset: 0;
		background: var(--panel-sunken);
		& .shot {
			display: block;
			width: 100%;
			height: 100%;
			object-fit: cover;
			filter: saturate(0.9) brightness(0.92);
			transition: filter 0.18s, transform 0.4s;
		}
		& .blank {
			display: block;
			background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--c) 70%, #fff) 0%, color-mix(in srgb, var(--c) 55%, #1a1a24) 100%);
		}
	}

	.picks button:hover .shot,
	.picks button.on .shot {
		filter: none;
	}

	.picks button:hover .shot {
		transform: scale(1.04);
	}

	/* the kingdom's banner pinned to the board's corner; a myth realm gets a star instead */

	.thumb .flag {
		position: absolute;
		right: 0.35rem;
		top: 0.35rem;
		width: 1.2rem;
		height: 0.8rem;
		border-radius: 2px;
		object-fit: cover;
		background: var(--c, transparent);
		box-shadow: 0 0 0 1px rgb(0 0 0 / 0.55), 0 1px 3px rgb(0 0 0 / 0.45);
	}

	.thumb .swatch {
		background: linear-gradient(135deg, color-mix(in srgb, var(--c) 80%, #fff) 0%, var(--c) 55%, color-mix(in srgb, var(--c) 70%, #000) 100%);
	}

	.thumb .myth {
		display: grid;
		place-items: center;
		width: 1.05rem;
		height: 1.05rem;
		border-radius: 50%;
		color: var(--c);
		background: rgb(14 14 18 / 0.82);
		& .material-symbols-outlined {
			font-size: 0.72rem;
			font-variation-settings: 'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20;
		}
	}

	.name {
		position: absolute;
		inset: auto 0 0;
		min-width: 0;
		padding: 1.4rem 0.5rem 0.4rem;
		background: linear-gradient(to top, rgb(8 8 10 / 0.88) 0%, rgb(8 8 10 / 0.55) 55%, transparent 100%);
		pointer-events: none;
		& .ko {
			color: #fbf6ec;
			text-shadow: 0 1px 2px rgb(0 0 0 / 0.6);
		}
		& .en {
			color: rgb(244 239 230 / 0.78);
		}
	}

	.ko {
		display: block;
		font-family: var(--serif);
		font-size: 0.95rem;
	}

	.en {
		display: block;
		font-size: 0.72rem;
		color: var(--fg-faint);
	}

	@media (max-width: 860px) {
		.atlas.full {
			inset: 0.5rem 0.5rem calc(0.5rem + var(--tabbar-space, 0px) + env(safe-area-inset-bottom));
		}
		.bar {
			flex-wrap: wrap;
			gap: 0.35rem;
		}
		.scopes {
			flex: 1 1 auto;
		}
		.scopes button,
		.modes button,
		.grow {
			min-height: 2.35rem;
			padding: 0 0.65rem;
			font-size: 0.8rem;
		}
		.grow {
			width: 2.35rem;
		}
		.year {
			margin-left: 0;
			font-size: 0.72rem;
		}
		.box {
			min-height: 12rem;
		}
		.scope-text {
			position: absolute;
			width: 1px;
			height: 1px;
			padding: 0;
			margin: -1px;
			overflow: hidden;
			clip: rect(0, 0, 0, 0);
			white-space: nowrap;
			border: 0;
		}
		.scopes button {
			position: relative;
			padding: 0 0.55rem;
			min-width: 2.35rem;
			justify-content: center;
		}
		.scopes .material-symbols-outlined {
			font-size: 1.2rem;
		}
		.hint {
			font-size: 0.68rem;
		}
		.picks {
			grid-template-columns: 1fr;
			& button {
				min-height: 3.25rem;
				padding: 0.4rem 0.55rem 0.4rem 0.4rem;
			}
		}
	}
</style>
