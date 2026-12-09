<script lang="ts">
	import MapPreview from '$lib/components/MapPreview.svelte';
	import WikiPeek from '$lib/components/WikiPeek.svelte';
	import { fly, slide } from 'svelte/transition';
	import { MediaQuery } from 'svelte/reactivity';
	import KitStage from '$lib/components/diagrams/three/KitStage.svelte';
	import { MAP_SCENE } from '$lib/components/diagrams/three/scenes';
	import { PLACES, type Place, type PlaceKind } from '$lib/places';
	import { YEAR_MAX, YEAR_MIN } from '$lib/borders';
	import { reading } from '$lib/readingState.svelte';
	import CosmosFlat from '$lib/components/CosmosFlat.svelte';
	import type { Season } from '$lib/worldRelief';
	import BorderTimeline from '$lib/components/BorderTimeline.svelte';
	import { onMount, untrack } from 'svelte';
	import { Tween } from 'svelte/motion';
	import { cameraGlide } from '$lib/components/diagrams/three/kit.svelte';
	import { COSMOS_GAZES, COSMOS_SCOPES, FISH_EYES, isFishEye, setCosmosSplit, setFishEye, type CosmosGaze, type CosmosScope, type FishEyeId } from '$lib/cosmos';

	/**
	 * The interactive cosmos / Samhan map. `/map`, Ovid's Home embed and the reader's
	 * map overlay all mount this; `embedded` posts ready to the opener and skips the
	 * page title. The reader opens it on the story's year and place, with a close button.
	 */
	let {
		embedded = false,
		startYear = null,
		focus = null,
		onclose
	}: {
		embedded?: boolean;
		/** The year to open on (the story's); 642 when unset. */
		startYear?: number | null;
		/** A place id to open with its card up. */
		focus?: string | null;
		/** Shown as a close button, and Escape with nothing else open. */
		onclose?: () => void;
	} = $props();

	const FISH_KEY = 'map-fish-eye';

	const focused = untrack(() => (focus ? (PLACES[focus] ?? null) : null));
	let hovered = $state<Place | null>(focused);
	/** The place card, open after a marker is clicked (or on the place the map was opened at). */
	let picked = $state<Place | null>(focused);
	let zoomTo = $state<{ n: number; u: number; v: number; k: number } | null>(null);
	let zoomN = 0;
	function flyTo(u: number, v: number, k: number) {
		zoomTo = { n: ++zoomN, u, v, k };
	}
	/** The wiki entry open over the map — the same panel as /wiki. */
	let wikiId = $state<string | null>(null);
	let wikiExpanded = $state(false);
	function openWiki(id: string) {
		wikiId = id;
		wikiExpanded = false;
	}
	/** Opens on the story's year, else the year Daeya falls: the chronicle's centre of gravity. */
	let year = $state(untrack(() => (startYear == null ? 642 : Math.min(YEAR_MAX, Math.max(YEAR_MIN, Math.round(startYear))))));
	/** Fish-eye strength on the wide frames — try them and keep the favourite. */
	let fish = $state<FishEyeId>('mid');

	/** Marker layers: settlements, and the land itself. */
	const LAYER_KINDS = {
		cities: ['city', 'harbor'],
		nature: ['mountain', 'cave', 'river', 'realm']
	} satisfies Record<string, PlaceKind[]>;

	/** Cosmos sheets. Peoples, nature and myth each hide their own names and paint. */
	let sheets = $state({ peoples: true, nature: true, myth: true });
	let layers = $state({ nations: true, cities: true, rivers: true, tribes: true });
	/* one Nature switch: the mountains', caves' and rivers' marks go with the land's own paint and names */
	let kinds = $derived(
		new Set<PlaceKind>([
			...(layers.cities ? LAYER_KINDS.cities : []),
			...(sheets.nature ? LAYER_KINDS.nature : [])
		])
	);
	let ko = $derived(reading.lang === 'ko');
	/** Overhead of the cosmos model, or the same model from its angled orbit. */
	let view3d = $state(false);
	/** Today's borders and city names over the chronicle's map, on every view that has them. */
	let modern = $state(false);
	/** Elevation: the relief's heights, tint, hillshade and sea surface, in both views. Natural (forests, fields, shores, names) is its own type. */
	let terrain = $state(true);
	/** Natural's season: the woods' colours, the fields, and how far the snow comes down. */
	let season = $state<Season>('summer');
	/** Civilization / Ten Peoples / Ten Hells colour washes. Off = bare topography. */
	let washes = $state(true);
	/** Named 3D camera on the cosmos frame. */
	let gaze = $state<CosmosGaze>('above');
	/** Beginning: the two circles become one, and the land is Pangaea. */
	let beginning = $state(false);
	const reduced = new MediaQuery('(prefers-reduced-motion: reduce)');
	const splitTween = new Tween(1, { duration: 2400, easing: cameraGlide });
	$effect(() => {
		splitTween.set(beginning ? 0 : 1, reduced.current ? { duration: 0 } : { duration: 2400 });
	});
	$effect(() => {
		setCosmosSplit(splitTween.current);
	});
	const split = $derived(splitTween.current);
	/** Beginning is a cosmos picture. Other frames keep the year. */
	$effect(() => {
		if (scope !== 'cosmos' && beginning) beginning = false;
	});
	/** League / commandery shades stay on; the old Detail toggle was redundant. */
	const detail = true;
	/** Wide frames: each realm's ruler in the year, under its name. */
	let rulers = $state(false);
	/** Civilization and myth names on the world / courts sheets. */
	let labels = $state(true);
	/** The relief's frame: the peninsula, the two courts, or the known world around them. */
	let scope = $state<CosmosScope>('samhan');
	const SCOPE_ORDER: CosmosScope[] = ['samhan', 'sphere', 'world', 'cosmos'];
	function scopeOut() {
		const i = SCOPE_ORDER.indexOf(scope);
		if (i < SCOPE_ORDER.length - 1) scope = SCOPE_ORDER[i + 1];
	}
	/** Hover lights a marker. Click opens the place card; the card opens the wiki. */
	const pick = (p: Place) => {
		hovered = p;
		picked = p;
	};
	/** Fetch the 3D scene and its ground while the pointer is still on its way to the chip. */
	function warm3d() {
		void MAP_SCENE.load();
		void import('$lib/worldRelief').then((m) => m.loadWorldDem());
	}


	/** The control panel folds to its first row; the choice is kept between visits. */
	const FOLD_KEY = 'map-panel-folded';
	let folded = $state(false);
	function toggleFold() {
		folded = !folded;
		try {
			localStorage.setItem(FOLD_KEY, folded ? '1' : '0');
		} catch {
			/* private mode */
		}
	}

	/**
	 * Exclusive name mode for the wide frames: Off · Labels · Rulers (rulers keep labels on).
	 * The gods are their own switch beside it, so names and gods can stand together.
	 */
	type NameMode = 'off' | 'labels' | 'rulers';
	/** The hall of dress's figures in their realms and at their holy places, on every 3D view. */
	let gods = $state(false);
	let nameMode = $derived<NameMode>(!labels ? 'off' : rulers ? 'rulers' : 'labels');
	function setNameMode(mode: NameMode) {
		labels = mode === 'labels' || mode === 'rulers';
		rulers = mode === 'rulers';
	}
	const NAME_MODES: { id: NameMode; en: string; ko: string; icon: string }[] = [
		{ id: 'off', en: 'Off', ko: '숨김', icon: 'visibility_off' },
		{ id: 'labels', en: 'Labels', ko: '이름', icon: 'title' },
		{ id: 'rulers', en: 'Rulers', ko: '군주', icon: 'crown' }
	];
	/** The gods stand on every 3D view; in 2D they stand on the earth frames (Samhan, Ecumene, World) as flat marks, and the cosmos keeps them for 3D. */
	let godsHere = $derived(!beginning && (view3d || scope !== 'cosmos'));
	$effect(() => {
		if (gods && !godsHere) untrack(() => (gods = false));
	});

	/**
	 * Three kinds of name and mark, each one switch: the land's own (mountains, rivers), the nations'
	 * (realms, seats, tribes, peoples) and the myths' (the gods and their holy places, the myth sheet).
	 * A type is on while any of its parts is; the Show row below holds the parts of the types that are on.
	 */
	const SEASONS: { id: Season; en: string; ko: string }[] = [
		{ id: 'spring', en: 'Spring', ko: '봄' },
		{ id: 'summer', en: 'Summer', ko: '여름' },
		{ id: 'autumn', en: 'Autumn', ko: '가을' },
		{ id: 'winter', en: 'Winter', ko: '겨울' }
	];
	type MapType = 'natural' | 'elevation' | 'political' | 'military' | 'economic' | 'myth';
	/** Military: fortresses, the Western Wall, the strategic places (passes, fords, ambush valleys, landing shores). Economic: the ports and the sea roads. On the 3D peninsula and the Ecumene. */
	let military = $state({ forts: false, walls: false, passes: false });
	let economic = $state({ ports: false, routes: false, hubs: false });
	let groundHere = $derived(!beginning && (scope === 'samhan' || scope === 'sphere'));
	/** The nations' colour washes: a switch on every frame but the Cosmos, whose washes are its sheets. */
	let colorsHere = $derived(!beginning && scope !== 'cosmos');
	let mythHere = $derived(godsHere || scope === 'cosmos');
	let typeOn = $derived<Record<MapType, boolean>>({
		natural: sheets.nature || layers.rivers,
		elevation: terrain,
		political: (washes && colorsHere) || layers.nations || layers.cities || layers.tribes || sheets.peoples,
		military: groundHere && (military.forts || military.walls || military.passes),
		economic: groundHere && (economic.ports || economic.routes || economic.hubs),
		myth: (gods && godsHere) || (sheets.myth && scope === 'cosmos')
	});
	function toggleType(t: MapType) {
		const on = !typeOn[t];
		if (t === 'natural') {
			sheets.nature = on;
			layers.rivers = on;
		} else if (t === 'elevation') {
			terrain = on;
		} else if (t === 'political') {
			layers.nations = layers.cities = layers.tribes = on;
			if (colorsHere) washes = on;
			sheets.peoples = on;
		} else if (t === 'military') {
			military.forts = military.walls = military.passes = on;
		} else if (t === 'economic') {
			economic.ports = economic.routes = economic.hubs = on;
		} else {
			sheets.myth = on;
			gods = on && godsHere;
		}
	}
	const MAP_TYPES = $derived(
		(
			[
				{ id: 'natural', en: 'Natural', ko: '자연', icon: 'forest' },
				{ id: 'elevation', en: 'Elevation', ko: '고도', icon: 'landscape' },
				{ id: 'political', en: 'Political', ko: '정치', icon: 'flag' },
				{ id: 'military', en: 'Military', ko: '군사', icon: 'castle' },
				{ id: 'economic', en: 'Economic', ko: '경제', icon: 'sailing' },
				{ id: 'myth', en: 'Mythical', ko: '신화', icon: 'auto_awesome' }
			] as const
		).filter((t) => (t.id !== 'myth' || mythHere) && ((t.id !== 'military' && t.id !== 'economic') || groundHere))
	);
	/** The finer switches, only for the types that are on and only where each acts. */
	type Part = { id: string; en: string; ko: string; on: boolean; flip: () => void };
	let parts = $derived.by(() => {
		const out: Part[] = [];
		if (typeOn.political) {
			if (colorsHere) out.push({ id: 'washes', en: 'Colors', ko: '색', on: washes, flip: () => (washes = !washes) });
			out.push({ id: 'nations', en: 'Nations', ko: '나라', on: layers.nations, flip: () => (layers.nations = !layers.nations) });
			out.push({ id: 'cities', en: 'Cities', ko: '도성', on: layers.cities, flip: () => (layers.cities = !layers.cities) });
			if (scope === 'samhan') out.push({ id: 'tribes', en: 'Tribes', ko: '종족', on: layers.tribes, flip: () => (layers.tribes = !layers.tribes) });
			if (scope === 'cosmos') out.push({ id: 'peoples', en: 'Peoples', ko: '겨레', on: sheets.peoples, flip: () => (sheets.peoples = !sheets.peoples) });
		}
		if (typeOn.natural) {
			out.push({ id: 'nature', en: 'Forests & names', ko: '숲과 지명', on: sheets.nature, flip: () => (sheets.nature = !sheets.nature) });
			out.push({ id: 'rivers', en: 'Rivers', ko: '강', on: layers.rivers, flip: () => (layers.rivers = !layers.rivers) });
			if (groundHere)
				for (const s of SEASONS) out.push({ id: `season-${s.id}`, en: s.en, ko: s.ko, on: season === s.id, flip: () => (season = s.id) });
		}
		if (typeOn.military) {
			out.push({ id: 'forts', en: 'Fortresses', ko: '성', on: military.forts, flip: () => (military.forts = !military.forts) });
			out.push({ id: 'walls', en: 'Walls', ko: '장성', on: military.walls, flip: () => (military.walls = !military.walls) });
			out.push({ id: 'passes', en: 'Strategic places', ko: '요충지', on: military.passes, flip: () => (military.passes = !military.passes) });
		}
		if (typeOn.economic) {
			out.push({ id: 'ports', en: 'Ports', ko: '항구', on: economic.ports, flip: () => (economic.ports = !economic.ports) });
			out.push({ id: 'routes', en: 'Trade routes', ko: '교역로', on: economic.routes, flip: () => (economic.routes = !economic.routes) });
			out.push({ id: 'hubs', en: 'Resources', ko: '자원', on: economic.hubs, flip: () => (economic.hubs = !economic.hubs) });
		}
		if (typeOn.myth && scope === 'cosmos' && godsHere) {
			out.push({ id: 'myth', en: 'Myth', ko: '신화', on: sheets.myth, flip: () => (sheets.myth = !sheets.myth) });
			out.push({ id: 'gods', en: 'Gods', ko: '신들', on: gods, flip: () => (gods = !gods) });
		}
		return out;
	});

	let showFish = $derived(scope !== 'samhan' && !beginning);
	let showNames = $derived(scope !== 'samhan' && !beginning);
	/** Name categories, on every frame except the Beginning. */
	let showLayers = $derived(!beginning);
	/** Moving the timeline leaves the Beginning for history. */
	let seenYear = untrack(() => year);
	$effect(() => {
		const y = year;
		if (y === seenYear) return;
		seenYear = y;
		if (untrack(() => beginning)) beginning = false;
	});
	/** The nations' colours can be taken off on every frame, Samhan too, for the bare land. */
	let showWashes = $derived(!beginning);

	let viewIdx = $derived(view3d ? 1 : 0);
	let scopeIdx = $derived(Math.max(0, SCOPE_ORDER.indexOf(scope)));
	let fishIdx = $derived(Math.max(0, FISH_EYES.findIndex((f) => f.id === fish)));
	function pickFish(id: FishEyeId) {
		fish = id;
		setFishEye(id);
		try {
			localStorage.setItem(FISH_KEY, id);
		} catch {
			/* private mode */
		}
	}

	onMount(() => {
		warm3d();
		try {
			folded = localStorage.getItem(FOLD_KEY) === '1';
		} catch {
			/* private mode */
		}
		try {
			const saved = localStorage.getItem(FISH_KEY);
			if (saved && isFishEye(saved)) pickFish(saved);
			else setFishEye(fish);
		} catch {
			setFishEye(fish);
		}
		if (embedded && typeof window !== 'undefined' && window.parent !== window) {
			window.parent.postMessage({ source: 'kingdom-map', type: 'ready' }, '*');
		}
	});
</script>

<svelte:head>
	{#if !embedded}
		<title>Map · King for All</title>
		<meta
			name="description"
			content="Interactive map of Samhan — places named in the chronicle, open for their profiles."
		/>
	{/if}
</svelte:head>

<svelte:window
	onkeydown={(e) => {
		if (e.key !== 'Escape') return;
		if (picked && !wikiId) picked = null;
		else if (!wikiId) onclose?.();
	}}
/>

<main class="map-page">
	<h1 class="sr-only">{ko ? '지도' : 'Map'}</h1>
	<div class="atlas">
			{#snippet flat()}
				<CosmosFlat
					{year}
					{ko}
					{scope}
					layout="circles"
					{rulers}
					{labels}
					{fish}
					{terrain}
					{washes}
					peoples={sheets.peoples}
					nature={sheets.nature}
					{season}
					mythic={sheets.myth}
					{split}
					rivers={layers.rivers}
					nations={layers.nations}
					tribes={layers.tribes}
					cities={layers.cities}
					{detail}
					kinds={[...kinds]}
					bind:hovered
					onpick={pick}
					onwiki={openWiki}
					onscope={(s) => (scope = s)}
				/>
			{/snippet}
			<!-- One frame for every view: 2D and 3D, near and far, all fill the same box. -->
			<div class="frame">
				<KitStage
					scene={MAP_SCENE}
					active
					orbit={view3d}
					pan={!view3d}
					fill
					keepFallback={false}
					reframe={`${scope}|${gaze}|${view3d}|${beginning}`}
					onzoomout={scopeOut}
					maxZoom={64}
					{zoomTo}
					sceneProps={{
						year,
						ko,
						rivers: layers.rivers,
						nations: layers.nations,
						showTribes: layers.tribes,
						cities: layers.cities,
						detail,
						kinds: [...kinds],
						onpick: pick,
						scope,
						layout: 'circles',
						rulers,
						labels,
						fish,
						terrain,
						washes,
						peoples: sheets.peoples,
						nature: sheets.nature,
						season,
						mythic: sheets.myth,
						gaze,
						split,
						view3d,
						gods: gods && godsHere,
						military: groundHere ? military : null,
						economic: groundHere ? economic : null,
						modern,
						beginning,
						onwiki: openWiki,
						onscope: (s: CosmosScope) => (scope = s),
						onzoomto: flyTo
					}}
				>
					{#snippet fallback()}
						{@render flat()}
					{/snippet}
				</KitStage>
			</div>
			<div class="chrome">
				{#if onclose}
					<button type="button" class="map-close" onclick={onclose} aria-label={ko ? '지도 닫기' : 'Close the map'}>
						<span class="material-symbols-outlined" aria-hidden="true">close</span>
					</button>
				{/if}
				<div class={['corner', 'tl', 'panel', { folded }]}>
					<div class="panel-head">
						<div class="seg" style:--n={2} style:--i={viewIdx} role="group" aria-label={ko ? '지도 보기' : 'Map view'}>
							<span class="seg-thumb" aria-hidden="true"></span>
							<button type="button" class="seg-btn" aria-pressed={!view3d} onclick={() => (view3d = false)}>
								<span class="material-symbols-outlined" aria-hidden="true">map</span><span class="chip-text">2D</span>
							</button>
							<button
								type="button"
								class="seg-btn"
								aria-pressed={view3d}
								title={ko
									? '드래그: 회전·기울이기 · 오른쪽/Shift/스페이스+드래그: 이동 · 스크롤: 확대'
									: 'Drag to rotate and tilt · Right / Shift / Space + drag to pan · Scroll to zoom'}
								onpointerenter={warm3d}
								onfocus={warm3d}
								onclick={() => (view3d = true)}
							>
								<span class="material-symbols-outlined" aria-hidden="true">landscape</span><span class="chip-text">3D</span>
							</button>
						</div>
						<button
							type="button"
							class="modern-btn"
							aria-pressed={modern}
							title={ko ? '오늘의 국경과 도시 이름을 겹쳐 봅니다' : 'Lay today’s borders and city names over the map'}
							onclick={() => (modern = !modern)}
						>
							<span class="material-symbols-outlined" aria-hidden="true">public</span><span class="chip-text">{ko ? '현대' : 'Modern'}</span>
						</button>
						<button
							type="button"
							class="fold"
							aria-expanded={!folded}
							aria-controls="map-panel-body"
							title={folded ? (ko ? '지도 설정 펼치기' : 'Show the map settings') : ko ? '지도 설정 접기' : 'Hide the map settings'}
							onclick={toggleFold}
						>
							<span class="material-symbols-outlined" aria-hidden="true">tune</span>
							<span class="material-symbols-outlined chev" aria-hidden="true">expand_less</span>
						</button>
					</div>
					<div class="panel-body" id="map-panel-body" inert={folded}>
						<div class="panel-inner">
							<div class="seg" style:--n={COSMOS_SCOPES.length} style:--i={scopeIdx} role="group" aria-label={ko ? '보는 범위' : 'Frame'}>
								<span class="seg-thumb" aria-hidden="true"></span>
								{#each COSMOS_SCOPES as s (s.id)}
									<button type="button" class="seg-btn" aria-pressed={scope === s.id} onclick={() => (scope = s.id)} title={ko ? s.ko : s.en}>
										<span class="material-symbols-outlined" aria-hidden="true">{s.icon}</span><span class="chip-text">{ko ? s.ko : s.en}</span>
									</button>
								{/each}
							</div>
							<div class="row">
								<span class="cap">{ko ? '이름' : 'Names'}</span>
								{#if showNames}
									<div class="seg" style:--n={NAME_MODES.length} style:--i={Math.max(0, NAME_MODES.findIndex((m) => m.id === nameMode))} role="group" aria-label={ko ? '이름' : 'Names'}>
										<span class="seg-thumb" aria-hidden="true"></span>
										{#each NAME_MODES as m (m.id)}
											<button type="button" class="seg-btn" aria-pressed={nameMode === m.id} onclick={() => setNameMode(m.id)} title={ko ? m.ko : m.en}>
												<span class="material-symbols-outlined" aria-hidden="true">{m.icon}</span><span class="chip-text">{ko ? m.ko : m.en}</span>
											</button>
										{/each}
									</div>
								{:else}
									<div class="seg" style:--n={2} style:--i={labels ? 1 : 0} role="group" aria-label={ko ? '이름' : 'Names'}>
										<span class="seg-thumb" aria-hidden="true"></span>
										<button type="button" class="seg-btn" aria-pressed={!labels} onclick={() => (labels = false)}>
											<span class="material-symbols-outlined" aria-hidden="true">visibility_off</span><span class="chip-text">{ko ? '숨김' : 'Off'}</span>
										</button>
										<button type="button" class="seg-btn" aria-pressed={labels} onclick={() => (labels = true)}>
											<span class="material-symbols-outlined" aria-hidden="true">title</span><span class="chip-text">{ko ? '이름' : 'On'}</span>
										</button>
									</div>
								{/if}
							</div>
							{#if showLayers}
								<div class="row" transition:slide={{ duration: 220 }}>
									<span class="cap">{ko ? '갈래' : 'Type'}</span>
									<div class="seg multi wrap" role="group" aria-label={ko ? '갈래' : 'Type'}>
										{#each MAP_TYPES as t (t.id)}
											<button type="button" class="seg-btn" aria-pressed={typeOn[t.id]} onclick={() => toggleType(t.id)} title={ko ? t.ko : t.en}>
												<span class="material-symbols-outlined" aria-hidden="true">{t.icon}</span><span class="chip-text">{ko ? t.ko : t.en}</span>
											</button>
										{/each}
									</div>
								</div>
								{#if parts.length}
									<div class="row" transition:slide={{ duration: 220 }}>
										<span class="cap">{ko ? '보이기' : 'Show'}</span>
										<div class="seg multi wrap" role="group" aria-label={ko ? '지도 층' : 'Map layers'}>
											{#each parts as part (part.id)}
												<button type="button" class="seg-btn" aria-pressed={part.on} onclick={part.flip}>
													{ko ? part.ko : part.en}
												</button>
											{/each}
										</div>
									</div>
								{/if}
							{/if}
							{#if view3d && scope === 'cosmos' && !beginning}
								<div class="row" transition:slide={{ duration: 220 }}>
									<span class="cap">{ko ? '시점' : 'Camera'}</span>
									<div class="seg" style:--n={COSMOS_GAZES.length} style:--i={Math.max(0, COSMOS_GAZES.findIndex((g) => g.id === gaze))} role="group" aria-label={ko ? '시점' : 'Camera'}>
										<span class="seg-thumb" aria-hidden="true"></span>
										{#each COSMOS_GAZES as g (g.id)}
											<button type="button" class="seg-btn" aria-pressed={gaze === g.id} onclick={() => (gaze = g.id)}>
												{ko ? g.ko : g.en}
											</button>
										{/each}
									</div>
								</div>
							{/if}
							{#if showFish}
								<div class="row" transition:slide={{ duration: 220 }}>
									<span class="cap" title={ko ? '어안: 가운데를 크게, 가장자리를 작게' : 'Fish-eye: how much the centre swells and the rim shrinks'}>{ko ? '어안' : 'Lens'}</span>
									<div class="seg" style:--n={FISH_EYES.length} style:--i={fishIdx} role="group" aria-label={ko ? '어안' : 'Fish-eye'}>
										<span class="seg-thumb" aria-hidden="true"></span>
										{#each FISH_EYES as f (f.id)}
											<button type="button" class="seg-btn" aria-pressed={fish === f.id} title={ko ? `어안 · ${f.ko}` : `Fish-eye · ${f.en}`} onclick={() => pickFish(f.id)}>
												{ko ? f.ko : f.en}
											</button>
										{/each}
									</div>
								</div>
							{/if}
						</div>
					</div>
				</div>
			</div>
			<!-- One timeline on every frame. The cosmos adds the Beginning, before the years. -->
			<div class="timepill wide">
				{#if scope === 'cosmos'}
					<div
						class="seg"
						style:--n={2}
						style:--i={beginning ? 0 : 1}
						role="group"
						aria-label={ko ? '때' : 'When'}
					>
						<span class="seg-thumb" aria-hidden="true"></span>
						<button
							type="button"
							class="seg-btn"
							aria-pressed={beginning}
							onclick={() => (beginning = true)}
							title={ko ? '한 원. 판게아.' : 'One circle. Pangaea.'}
						>
							{ko ? '태초' : 'Beginning'}
						</button>
						<button type="button" class="seg-btn" aria-pressed={!beginning} onclick={() => (beginning = false)}>
							{ko ? '역사' : 'History'}
						</button>
					</div>
				{/if}
				<div class="years" class:before={beginning}>
					<BorderTimeline bind:year pill />
				</div>
			</div>
			{#if picked}
				<aside class="dock tall" class:taller={scope === 'cosmos'} transition:fly={{ x: 28, duration: 220 }}>
					<button type="button" class="dock-x" onclick={() => (picked = null)} aria-label={ko ? '닫기' : 'Close'}>
						<span class="material-symbols-outlined" aria-hidden="true">close</span>
					</button>
					<MapPreview place={picked} onopen={openWiki} />
				</aside>
			{/if}
		</div>
</main>

<WikiPeek
	selectedId={wikiId}
	expanded={wikiExpanded}
	onBack={() => {
		wikiId = null;
		wikiExpanded = false;
	}}
	onOpen={(id) => (wikiId = id)}
	onExpand={() => (wikiExpanded = true)}
	onCollapse={() => (wikiExpanded = false)}
/>

<style lang="scss">
	.map-page {
		position: fixed;
		inset: 0;
		display: flex;
		padding: 0;
		overflow: hidden;
		background: var(--bg);
	}

	.sr-only {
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

	.atlas {
		position: relative;
		flex: 1 1 auto;
		min-width: 0;
		min-height: 0;
		--map-reserve: 0rem;
	}

	.chrome {
		position: absolute;
		inset: 0;
		z-index: 5;
		pointer-events: none;
	}

	.map-close {
		position: absolute;
		top: calc(0.45rem + env(safe-area-inset-top, 0px));
		right: 0.45rem;
		z-index: 2;
		display: grid;
		place-items: center;
		width: 2.4rem;
		height: 2.4rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: rgb(255 252 246 / 0.9);
		color: var(--fg);
		cursor: pointer;
		pointer-events: auto;
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
		:global(html[data-theme='dark']) & {
			background: rgb(8 8 10 / 0.9);
		}
	}

	.corner {
		position: absolute;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		max-width: min(78%, 40rem);
		pointer-events: auto;
	}

	.tl {
		top: 0.45rem;
		left: 0.45rem;
	}

	/* The settings panel: one card, its rows captioned, folding to its first row. */
	.panel {
		gap: 0;
		width: max-content;
		max-width: min(29rem, calc(100vw - 0.9rem));
		padding: 0.3rem;
		border: 1px solid var(--hairline);
		border-radius: 1.15rem;
		background: rgb(8 8 10 / 0.86);
		backdrop-filter: blur(14px) saturate(1.2);
		-webkit-backdrop-filter: blur(14px) saturate(1.2);
		box-shadow: 0 16px 40px -24px rgb(0 0 0 / 0.7);
		:global(html[data-theme='light']) & {
			background: rgb(255 252 246 / 0.9);
		}
		& .seg {
			background: rgb(255 255 255 / 0.035);
			backdrop-filter: none;
			-webkit-backdrop-filter: none;
			:global(html[data-theme='light']) & {
				background: rgb(0 0 0 / 0.03);
			}
		}
	}
	.panel-head {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		& > .seg {
			flex: 1;
		}
	}
	.fold {
		display: inline-flex;
		align-items: center;
		gap: 0.05rem;
		height: 2.1rem;
		padding: 0 0.45rem 0 0.55rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: transparent;
		color: var(--fg-faint);
		cursor: pointer;
		transition: color 200ms var(--ease);
		&:hover {
			color: var(--fg);
		}
		& .material-symbols-outlined {
			font-size: 1.05rem;
		}
		& .chev {
			transition: rotate 320ms var(--ease);
		}
	}
	/* the Modern toggle: today's map over the old one, kept out on the panel's head so it is one click from every view */
	.modern-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		height: 2.1rem;
		padding: 0 0.7rem 0 0.55rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: transparent;
		color: var(--fg-faint);
		font: inherit;
		font-size: 0.82rem;
		white-space: nowrap;
		cursor: pointer;
		transition:
			color 200ms var(--ease),
			background-color 200ms var(--ease);
		&:hover {
			color: var(--fg);
		}
		&[aria-pressed='true'] {
			color: var(--fg);
			background: color-mix(in srgb, var(--fg) 12%, transparent);
		}
		& .material-symbols-outlined {
			font-size: 1.05rem;
		}
	}
	.panel.folded .fold .chev {
		rotate: 180deg;
	}
	.panel-body {
		display: grid;
		grid-template-rows: 1fr;
		transition:
			grid-template-rows 320ms var(--ease),
			opacity 240ms var(--ease);
	}
	.panel.folded .panel-body {
		grid-template-rows: 0fr;
		opacity: 0;
	}
	.panel-inner {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		min-height: 0;
		overflow: hidden;
		padding-top: 0.35rem;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		& > .seg {
			flex: 1;
		}
	}
	.cap {
		flex: 0 0 3.9rem;
		padding-left: 0.45rem;
		white-space: nowrap;
		font-size: 0.6rem;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-faint);
	}
	.seg.multi.wrap {
		flex-wrap: wrap;
		border-radius: 1rem;
	}


	.timepill {
		position: absolute;
		z-index: 80;
		left: 50%;
		bottom: calc(0.55rem + var(--tabbar-space, 0px));
		translate: -50% 0;
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 0.35rem;
		width: min(58rem, calc(100% - 1.4rem));
		max-width: 58rem;
		padding: 0.65rem 0.85rem 0.75rem;
		border: 1px solid var(--hairline);
		border-radius: 1.2rem;
		background: rgb(8 8 10 / 0.94);
		backdrop-filter: blur(12px) saturate(1.2);
		-webkit-backdrop-filter: blur(12px) saturate(1.2);
		box-shadow: 0 16px 40px -24px rgb(0 0 0 / 0.7);
		pointer-events: auto;
		:global(html[data-theme='light']) & {
			background: rgb(255 252 246 / 0.9);
		}
	}

	.timepill .seg {
		width: min(18rem, calc(100vw - 2rem));
	}

	.timepill.wide {
		width: min(58rem, calc(100% - 1.4rem));
	}

	/** Before time, the years wait, dimmed; a touch on them returns to history. */
	.years.before {
		opacity: 0.45;
		transition: opacity 0.4s;
	}

	.timepill.wide .seg {
		width: min(18rem, 100%);
	}

	.dock {
		position: absolute;
		z-index: 7;
		top: 3.6rem;
		right: 0.55rem;
		bottom: calc(8.6rem + var(--tabbar-space, 0px));
		&.tall {
			bottom: calc(9.4rem + var(--tabbar-space, 0px));
		}
		&.taller {
			bottom: calc(11.6rem + var(--tabbar-space, 0px));
		}
		width: min(22rem, calc(100% - 1.2rem));
		pointer-events: auto;
		& :global(.preview) {
			height: 100%;
		}
	}

	.dock-x {
		position: absolute;
		z-index: 2;
		top: 0.45rem;
		right: 0.45rem;
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		padding: 0;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: rgb(8 8 10 / 0.72);
		color: var(--fg-strong);
		cursor: pointer;
		backdrop-filter: blur(8px);
		:global(html[data-theme='light']) & {
			background: rgb(255 252 246 / 0.9);
		}
		& .material-symbols-outlined {
			font-size: 1.1rem;
		}
	}

	/* Exclusive segmented control: one sliding thumb behind the pressed option. */

	.seg {
		--n: 2;
		--i: 0;
		position: relative;
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 1fr;
		align-items: stretch;
		gap: 0;
		padding: 0.18rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: rgb(8 8 10 / 0.72);
		backdrop-filter: blur(10px) saturate(1.2);
		-webkit-backdrop-filter: blur(10px) saturate(1.2);
		isolation: isolate;
		:global(html[data-theme='light']) & {
			background: rgb(255 252 246 / 0.88);
		}
	}

	.seg-thumb {
		position: absolute;
		z-index: 0;
		top: 0.18rem;
		bottom: 0.18rem;
		left: calc(0.18rem + var(--i) * ((100% - 0.36rem) / var(--n)));
		width: calc((100% - 0.36rem) / var(--n));
		border-radius: 999px;
		background: color-mix(in srgb, var(--gold) 22%, transparent);
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 45%, transparent), 0 2px 8px -2px color-mix(in srgb, var(--gold) 35%, transparent);
		pointer-events: none;
		transition: left 280ms var(--ease), width 280ms var(--ease);
	}

	.seg.multi {
		display: inline-flex;
		grid-auto-flow: unset;
		grid-auto-columns: unset;
		gap: 0.1rem;
		& .seg-btn[aria-pressed='true'] {
			color: var(--fg-strong);
			background: color-mix(in srgb, var(--gold) 18%, transparent);
			box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 40%, transparent);
		}
	}

	.seg-btn {
		position: relative;
		z-index: 1;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.28rem;
		min-height: 1.85rem;
		padding: 0.28rem 0.7rem;
		border: 0;
		border-radius: 999px;
		background: transparent;
		font: inherit;
		font-size: 0.76rem;
		font-weight: 600;
		letter-spacing: var(--tracking-ui);
		color: var(--fg-faint);
		cursor: pointer;
		white-space: nowrap;
		transition:
			color 240ms var(--ease),
			background 280ms var(--ease),
			box-shadow 280ms var(--ease),
			opacity 240ms var(--ease);
		&:hover {
			color: var(--fg);
		}
	}

	.seg:not(.multi) .seg-btn[aria-pressed='true'] {
		color: var(--fg-strong);
	}

	.seg-btn .material-symbols-outlined {
		font-size: 1.05em;
		line-height: 1;
	}

	.frame {
		position: absolute;
		inset: 0;
		/* its own layer, so map names never draw over the settings */
		z-index: 0;
	}

	@media (max-width: 1040px) {
		.tl {
			top: calc(3.5rem + env(safe-area-inset-top, 0px));
		}
		.seg-btn {
			min-height: 2.35rem;
			padding: 0.4rem 0.85rem;
			font-size: 0.84rem;
		}
		.dock {
			top: calc(3.5rem + env(safe-area-inset-top, 0px));
		}
	}

	@media (max-width: 560px) {
		.seg-btn:has(.material-symbols-outlined) .chip-text {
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
		.seg-btn:has(.material-symbols-outlined) {
			position: relative;
			padding: 0 0.7rem;
			min-width: 2.5rem;
		}
		.seg-btn .material-symbols-outlined {
			font-size: 1.25rem;
		}
	}

</style>
