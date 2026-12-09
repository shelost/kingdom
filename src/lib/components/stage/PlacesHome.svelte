<script lang="ts">
	/**
	 * The Places home: the map page's 3D relief of the peninsula, with the miniature towns and holy
	 * places stood up on it several times their usual size, like the little towns of a game's world
	 * map. Scroll in and out, drag to turn; hover a town to name it; click one (or its light) to go
	 * into its 3D site. Towns with no 3D site yet open their wiki entry instead.
	 *
	 * The miniatures are the chronicle's own models (see `$lib/stage/build/minis`): each piece says
	 * on hover whether it is standing, excavated, recorded, legend or placed.
	 */
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import KitStage from '$lib/components/diagrams/three/KitStage.svelte';
	import { MAP_SCENE } from '$lib/components/diagrams/three/scenes';
	import { formatYear } from '$lib/borders';
	import { STAGE_ANCHORS, stageSiteOf } from '$lib/stage/placeStage';
	import type { StageSite, StageSiteId } from '$lib/stage/sites';
	import { STAGE_MAP_LAYERS } from '$lib/stage/stageMap';

	let {
		site,
		year,
		ko = false,
		groups,
		onpick,
		onclose
	}: {
		site: StageSiteId;
		year: number;
		ko?: boolean;
		/** Only these groups' lights (the Places shelf's). */
		groups: StageSite['group'][];
		onpick: (s: StageSite) => void;
		onclose: () => void;
	} = $props();

	/** The towns stand as on the map page, which holds them big enough to find from the whole peninsula. */
	const BOOST = 1;

	const anchors = $derived(STAGE_ANCHORS.filter((a) => groups.includes(a.site.group) && a.where === 'sheet'));

	function onsite(id: string): boolean {
		const s = stageSiteOf(id);
		if (!s) return false;
		onpick(s);
		return true;
	}

	/** The map page's map, Political and Elevation only (see stageMap.ts). */
	const sceneProps = $derived({
		...STAGE_MAP_LAYERS,
		year,
		ko,
		scope: 'samhan',
		layout: 'circles',
		select: { anchors, active: site, onselect: onpick },
		minis: { boost: BOOST, onsite },
		onwiki: (id: string) => void goto(`${resolve('/wiki')}?id=${encodeURIComponent(id)}`)
	});
</script>

<section class="home" aria-label={ko ? '장소: 지도' : 'Places: the map'}>
	<KitStage scene={MAP_SCENE} active orbit fill keepFallback={false} reframe="samhan" {sceneProps}>
		{#snippet fallback()}
			<p class="nogl">{ko ? '이 브라우저에서는 3D 지도를 열 수 없습니다. 옆 목록에서 장소를 고르세요.' : 'The 3D map needs WebGL, which this browser has turned off. Pick a place from the list beside it.'}</p>
		{/snippet}
	</KitStage>
	<header class="plate">
		<span class="no">{ko ? '장소' : 'Places'} · {formatYear(year, ko)}</span>
		<h2>{ko ? '삼한 지도' : 'The Map of Samhan'}</h2>
		<p>
			{ko
				? '마을 모형은 실제보다 크게 세웠습니다. 휠로 가까이, 끌어서 돌리고, 마을을 누르면 그 무대로 들어갑니다.'
				: 'The towns stand many times their true size. Scroll to come close, drag to turn, and click a town to go in.'}
		</p>
	</header>
	<button type="button" class="close" onclick={onclose} title={ko ? '지도 닫기' : 'Back to the site'} aria-label={ko ? '지도 닫기' : 'Back to the site'}>
		<span class="material-symbols-outlined" aria-hidden="true">close</span>
	</button>
</section>

<style lang="scss">
	.home {
		position: absolute;
		inset: 0;
		z-index: 2;
		background: #0d141c;
		& :global(.kit-stage),
		& > :global(div:first-child) {
			width: 100%;
			height: 100%;
		}
	}
	.nogl {
		margin: 30vh auto 0;
		max-width: 26rem;
		text-align: center;
		color: var(--glass-dim, #b9c0c8);
	}
	.plate {
		position: absolute;
		left: 50%;
		top: calc(var(--bar-h, 3.6rem) + 0.8rem);
		translate: -50% 0;
		max-width: min(34rem, 86vw);
		padding: 0.55rem 1rem 0.6rem;
		border-top: 2px solid color-mix(in srgb, var(--gold) 60%, transparent);
		border-radius: 4px;
		background: color-mix(in srgb, #0b0f14 72%, transparent);
		backdrop-filter: blur(6px);
		text-align: center;
		pointer-events: none;
		& .no {
			font-size: 0.6rem;
			letter-spacing: 0.14em;
			text-transform: uppercase;
			color: var(--gold);
		}
		& h2 {
			margin: 0.1rem 0 0.2rem;
			font-family: var(--serif);
			font-size: 1.3rem;
			font-weight: 600;
		}
		& p {
			margin: 0;
			font-size: 0.76rem;
			color: var(--glass-dim, #b9c0c8);
		}
	}
	.close {
		position: absolute;
		right: 1rem;
		bottom: 1rem;
		display: grid;
		place-items: center;
		width: 2.4rem;
		height: 2.4rem;
		border-radius: 999px;
		border: 1px solid var(--glass-line, rgb(255 255 255 / 0.2));
		background: color-mix(in srgb, #0b0f14 70%, transparent);
		color: inherit;
		cursor: pointer;
	}
</style>
