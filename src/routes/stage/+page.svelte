<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import BattleMap from '$lib/components/BattleMap.svelte';
	import StageAtlas from '$lib/components/stage/StageAtlas.svelte';
	import { STAGE_SITES, BASIS_LABEL, SITE_ALIASES, STATUS_LEGEND, eraOf, type StageSite, type StageSiteId } from '$lib/stage/sites';
	import { reading } from '$lib/reading.svelte';
	import { scenesFor, type StageScene } from '$lib/stage/scenes';
	import { DEFAULT_LAYERS, lightBucket, type CastFactory, type GalleryItem, type GallerySort, type Layers, type LightPreset, type StageApi, type StageInset, type View, type FigureControls } from '$lib/stage/build';
	import { STAGE_LOOKS, type StageStyle } from '$lib/stage/post';
	import { STAGE_QUALITIES, isStageQuality, type StageQuality } from '$lib/stage/quality';

	const QUALITY_KEY = 'stage-quality';

	type StageCanvasComponent = typeof import('$lib/components/stage/StageCanvas.svelte').default;

	/** The Nature switch carries every living layer of the world at once; the wind has a switch of its own. */
	const NATURE: (keyof Layers)[] = ['nature', 'clouds', 'mist', 'birds', 'water'];

	const SORTS: { id: GallerySort; en: string; ko: string; icon: string }[] = [
		{ id: 'category', en: 'Category', ko: '종류별', icon: 'category' },
		{ id: 'nation', en: 'Nation', ko: '나라별', icon: 'flag' },
		{ id: 'kind', en: 'Relics', ko: '유일품·일반', icon: 'verified' },
		{ id: 'gender', en: 'Gender', ko: '성별', icon: 'wc' }
	];

	const HOUR_OF: Record<LightPreset, number> = { dawn: 6, day: 11, golden: 17, night: 21 };

	const VIEW_ICON: Record<string, string> = {
		board: 'landscape',
		court: 'account_balance',
		palace: 'account_balance',
		hall: 'account_balance',
		bridge: 'architecture',
		wolji: 'water',
		tower: 'filter_hdr',
		temple: 'temple_buddhist',
		plan: 'map',
		river: 'water',
		sea: 'sailing',
		shore: 'beach_access',
		ghost: 'bedtime',
		radiance: 'castle',
		well: 'water_drop',
		flowers: 'local_florist',
		port: 'sailing',
		city: 'location_city',
		gungnamji: 'park',
		jeongnimsa: 'temple_buddhist',
		kangrim: 'home',
		magistrate: 'gavel',
		wall: 'castle',
		yard: 'grass',
		amakashi: 'terrain',
		tsuki: 'park',
		fort: 'castle',
		ramp: 'stairs',
		danfeng: 'door_front',
		taiye: 'water',
		costume: 'checkroom',
		crowns: 'workspace_premium',
		'row-0': 'counter_1',
		'row-1': 'counter_2',
		'row-2': 'counter_3',
		'row-3': 'counter_4',
		'row-4': 'counter_5',
		'row-5': 'counter_6',
		'row-6': 'counter_7',
		'row-7': 'counter_8',
		'row-8': 'counter_9',
		'row-9': 'filter_9_plus',
		'row-10': 'filter_9_plus',
		island: 'landscape',
		landing: 'anchor',
		gate: 'door_front',
		kings: 'groups',
		yumla: 'gavel',
		isles: 'cloud',
		highest: 'stairs',
		fork: 'fork_right',
		passes: 'terrain',
		rivers: 'water',
		spring: 'water_drop',
		mouth: 'call_split',
		guardians: 'person_pin',
		fan: 'alt_route',
		above: 'flight',
		mural: 'image',
		plots: 'local_florist',
		causeway: 'road',
		crossings: 'waves',
		valley: 'landscape',
		camp: 'camping',
		east: 'wb_twilight',
		haemosu: 'castle',
		below: 'filter_drama',
		face: 'face',
		sheet: 'draw',
		profile: 'switch_left',
		back: 'flip_to_back'
	};

	function viewIcon(id: string) {
		// a figure's first camera is the figure, not a landscape
		if (id === 'board' && current.studio) return 'accessibility_new';
		return VIEW_ICON[id] ?? 'place';
	}

	function phase(h: number) {
		if (h < 5 || h >= 20) return 'Night';
		if (h < 8.5) return 'Dawn';
		if (h < 16) return 'Day';
		return 'Dusk';
	}

	const defaultYear = (s: StageSite) => s.defaultYear ?? s.eras[s.eras.length - 1].year;

	let site = $state<StageSiteId>('moon');
	let year = $state(defaultYear(STAGE_SITES[0]));
	let hour = $state(11);
	let style = $state<StageStyle>('natural');
	let quality = $state<StageQuality>('medium');
	let people = $state(true);
	let boats = $state(true);
	let layers = $state<Layers>({ ...DEFAULT_LAYERS });
	let view = $state('board');
	let scene = $state<string | null>(null);
	/** Simulation scenes play on the real 3D grounds by default; the circular battle board stays as an option. */
	let simMode = $state<'grounds' | 'board'>('grounds');
	let labels = $state(true);
	let busy = $state(true);
	let views = $state<View[]>([]);
	/** A figure's studio offers his moves and faces; what he is doing now. */
	let figure = $state<FigureControls | null>(null);
	let move = $state('idle');
	let mood = $state('calm');
	let missing = $state(false);
	/** The one dropdown open in the top bar, if any. */
	let openMenu = $state<'look' | 'sim' | null>(null);
	let lookEl = $state<HTMLElement | null>(null);
	let simEl = $state<HTMLElement | null>(null);
	let Stage = $state<StageCanvasComponent | null>(null);
	/** A film's set brought onto the site (`?set=`). */
	let cast = $state.raw<CastFactory | undefined>(undefined);
	let api: StageApi | null = null;
	/** Open on desktop; closed on phones so the canvas keeps the first screen. */
	let aboutOpen = $state(false);

	/** Gallery sites: the exhibits, how they line up, and the one brought forward. */
	let items = $state.raw<GalleryItem[]>([]);
	let sort = $state<GallerySort>('category');
	/** Only the one-of-a-kind pieces stand: the named people of the dress hall, the single relics of the crown hall. */
	let only = $state(false);
	/** The figures of the dress hall stand in their signature poses: Gyebek's reversed sword, Gesomun's two blades, the Furies together. */
	let poses = $state(false);
	/** The hall whose starting sort and filter have been applied, so a rebuild of it does not undo the visitor's choice. */
	let startedFor: string | null = null;
	/** How the open hall stands when opened, so the link carries only what the visitor changed. */
	let hallStart = $state.raw<{ sort: GallerySort; only: boolean } | null>(null);
	/** Sort, filter and poses named in the link (`?sort=nation&only=0&poses=1`), applied once the hall stands. */
	let linkedHall: { sort?: string; only?: boolean; poses?: boolean } = {};
	/** What is typed in the hall's find box. */
	let findText = $state('');
	/** The sorts the open hall offers: a hall of dress adds one by gender. */
	let offered = $state.raw<GallerySort[]>(['category', 'nation', 'kind']);
	let selected = $state<string | null>(null);
	/** The panel keeps its last exhibit while it slides shut, so the words never blank mid-move. */
	let shown = $state.raw<GalleryItem | null>(null);
	/** Bumped when the camera pill already chosen is clicked again, so the camera flies back to it. */
	let refocus = $state(0);
	/** An exhibit named in the link, picked once its hall is built. */
	let linkedItem: string | null = null;
	/** Phones get the exhibit panel as a bottom sheet. */
	let narrow = $state(false);
	let viewW = $state(0);
	let viewH = $state(0);
	let panelW = $state(0);
	let panelH = $state(0);

	let current = $derived(STAGE_SITES.find((s) => s.id === site) ?? STAGE_SITES[0]);
	let scenes = $derived(scenesFor(site));
	let playing = $derived(scenes.find((s) => s.id === scene) ?? null);
	let onBoard = $derived(!!playing && simMode === 'board');
	let showGrounds = $derived(!onBoard);
	let look = $derived(STAGE_LOOKS.find((l) => l.id === style) ?? STAGE_LOOKS[0]);
	let nature = $derived(NATURE.every((k) => layers[k]));
	/** The picker's map keeps the last real year while a myth realm (which keeps no year) is open. */
	let lastRealYear = 642;
	let mapYear = $derived.by(() => (current.timeless ? lastRealYear : (lastRealYear = year)));
	/** A hall of exhibits rather than a ground: known from the site itself, so its controls are there before it is built. */
	let gallery = $derived(showGrounds && current.flag === 'gallery');
	/** The exhibits in the order the hall is walked under the current sort. */
	let walk = $derived(items.filter((x) => !only || x.unique).sort((a, b) => a.rank[sort] - b.rank[sort]));
	/** The hall's word for its one-of-a-kind pieces, for the filter. */
	let uniqueMark = $derived(items.find((x) => x.unique)?.mark ?? null);
	let shownAt = $derived(shown ? walk.findIndex((x) => x.id === shown?.id) : -1);
	/** The third sort sets the one-of-a-kind pieces apart; each hall has its own word for them (relics, characters). */
	let sorts = $derived.by(() => {
		const mark = items.find((x) => x.unique)?.mark;
		return SORTS.filter((s) => offered.includes(s.id)).map((s) => (s.id === 'kind' && mark ? { ...s, en: `${mark.en}s`, ko: `${mark.ko}·일반` } : s));
	});
	/** The open exhibit's own house, wherever in the hall they stand. */
	let family = $derived(shown?.family ? walk.filter((x) => x.family?.id === shown?.family?.id && x.id !== shown?.id) : []);
	/** Others of the same nation, to walk to from the open exhibit. */
	let kin = $derived(shown ? walk.filter((x) => x.nation.id === shown?.nation.id && x.id !== shown?.id && !family.includes(x)).slice(0, 8) : []);
	/** The part of the canvas the exhibit panel covers, so the picked piece is framed in what is left. */
	let inset = $derived<StageInset>(
		!viewW || !viewH ? { right: 0, bottom: 0 } : narrow ? { right: 0, bottom: (panelH + 8) / viewH } : { right: (panelW + 12) / viewW, bottom: 0 }
	);

	// a gallery or a figure's studio has no townsfolk, boats or lanterns to switch: it shows the wind and nothing else
	let toggles = $derived(
		gallery || current.studio
			? [
					...(gallery && items.some((x) => x.posed)
						? [{ id: 'poses', en: 'Poses', icon: 'accessibility_new', on: poses, title: 'Signature poses: each figure as it is known, and the groups that stand together', flip: () => (poses = !poses) }]
						: []),
					{ id: 'wind', en: 'Wind', icon: 'air', on: layers.wind, title: current.studio ? 'A gentle wind in the sash, the hem and the loose hair' : 'A gentle wind in the feathers, ribbons, spangles and silk', flip: () => (layers = { ...layers, wind: !layers.wind }) }
				]
			: [
					{ id: 'labels', en: 'Labels', icon: 'label', on: labels, title: 'Place names: click one to fly to it', flip: () => (labels = !labels) },
					{ id: 'people', en: 'People', icon: 'groups', on: people, title: 'Commoners in undyed white, rank cloth by kingdom', flip: () => (people = !people) },
					{ id: 'boats', en: 'Boats', icon: 'sailing', on: boats, title: 'Kingdom sails, no emblems', flip: () => (boats = !boats) },
					{ id: 'nature', en: 'Nature', icon: 'forest', on: nature, title: 'Trees, grass, clouds, mist, birds and ripples', flip: () => setNature(!nature) },
					{ id: 'wind', en: 'Wind', icon: 'air', on: layers.wind, title: 'Wind in the trees, grass, banners and clouds', flip: () => (layers = { ...layers, wind: !layers.wind }) },
					{ id: 'lamps', en: 'Lamps', icon: 'emoji_objects', on: layers.lamps, title: 'Lanterns and lamp light', flip: () => (layers = { ...layers, lamps: !layers.lamps }) }
				]
	);

	function setNature(on: boolean) {
		const next = { ...layers };
		for (const k of NATURE) next[k] = on;
		layers = next;
	}

	/** Bring an exhibit forward, or set the picked one down with `null`. */
	function choose(id: string | null) {
		const next = id ? (items.find((x) => x.id === id) ?? null) : null;
		selected = next?.id ?? null;
		if (next) shown = next;
	}

	/** Bring forward the exhibit whose name was typed or picked in the find box. */
	function findGo() {
		const q = findText.trim().toLowerCase();
		if (!q) return;
		const named = (x: GalleryItem) => `${x.ko} · ${x.en}`.toLowerCase();
		const hit = walk.find((x) => named(x) === q) ?? walk.find((x) => x.ko.toLowerCase().startsWith(q) || x.en.toLowerCase().startsWith(q)) ?? walk.find((x) => named(x).includes(q));
		if (!hit) return;
		choose(hit.id);
		findText = '';
	}

	function step(by: number) {
		if (shownAt < 0 || !walk.length) return;
		choose(walk[(shownAt + by + walk.length) % walk.length].id);
	}

	/** A camera pill: sets a picked exhibit down, and flies even when that pill is already the one chosen. */
	function pickView(id: string) {
		choose(null);
		if (view === id) refocus += 1;
		else view = id;
	}

	function statusOf(item: GalleryItem) {
		return STATUS_LEGEND.find((s) => s.id === item.status)?.en ?? item.status;
	}

	function onKey(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			if (openMenu) openMenu = null;
			else if (selected) choose(null);
			return;
		}
		if (!selected || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
		const el = e.target;
		if (el instanceof HTMLElement && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
		e.preventDefault();
		step(e.key === 'ArrowRight' ? 1 : -1);
	}

	function pickLook(id: StageStyle) {
		style = id;
		openMenu = null;
	}

	function pickQuality(id: StageQuality) {
		quality = id;
		localStorage.setItem(QUALITY_KEY, id);
	}

	function toggleMenu(id: 'look' | 'sim') {
		openMenu = openMenu === id ? null : id;
	}

	function closeMenus(e: PointerEvent) {
		const el = openMenu === 'look' ? lookEl : openMenu === 'sim' ? simEl : null;
		if (el && !el.contains(e.target as Node)) openMenu = null;
	}

	function writeUrl(nextScene: string | null) {
		let q = nextScene ? `site=${site}&scene=${nextScene}` : `site=${site}`;
		if (!nextScene && year !== defaultYear(current)) q += `&year=${year}`;
		if (!nextScene && view && view !== 'board') q += `&view=${view}`;
		if (!nextScene && gallery && hallStart) {
			if (sort !== hallStart.sort) q += `&sort=${sort}`;
			if (only !== hallStart.only) q += `&only=${only ? 1 : 0}`;
			if (poses) q += '&poses=1';
		}
		replaceState(resolve(`/stage?${q}`), {});
	}

	// the hall's sort, filter and poses ride in the link, so it opens again as it was left
	$effect(() => {
		void [sort, only, poses];
		untrack(() => {
			if (gallery && hallStart && !scene) writeUrl(null);
		});
	});

	/** Another era of the same ground: same camera, the model rebuilt for that year. */
	function pickEra(y: number) {
		if (y === year && !scene) return;
		scene = null;
		simMode = 'grounds';
		year = y;
		writeUrl(null);
	}

	function preferGroundCamera() {
		if (view !== 'board') return;
		const next = views.find((v) => v.id === 'palace') ?? views.find((v) => v.id !== 'board');
		if (next) view = next.id;
	}

	function show(s: StageSite) {
		site = s.id;
		year = defaultYear(s);
		view = 'board';
		scene = null;
		simMode = 'grounds';
		hour = HOUR_OF[s.light ?? 'day'];
		selected = null;
	}

	function pick(s: StageSite) {
		if (s.id === site) return;
		show(s);
		writeUrl(null);
	}

	function play(next: StageScene | null) {
		openMenu = null;
		scene = next?.id ?? null;
		if (next) {
			year = next.year;
			preferGroundCamera();
		} else {
			simMode = 'grounds';
		}
		writeUrl(scene);
	}

	function saveStill() {
		const url = api?.capture(2400);
		if (!url) return;
		const a = document.createElement('a');
		a.href = url;
		a.download = `stage-${site}-${year}-${view}-${Math.round(hour)}.png`;
		a.click();
	}

	onMount(() => {
		const phone = window.matchMedia('(max-width: 860px)');
		const onPhone = () => (narrow = phone.matches);
		onPhone();
		phone.addEventListener('change', onPhone);
		aboutOpen = !phone.matches;
		const saved = localStorage.getItem(QUALITY_KEY);
		if (isStageQuality(saved)) quality = saved;
		const params = new URLSearchParams(location.search);
		const asked = params.get('site') ?? '';
		const alias = SITE_ALIASES[asked];
		const wanted = STAGE_SITES.find((s) => s.id === (alias?.site ?? asked));
		if (wanted) {
			show(wanted);
			const y = alias?.year ?? Number(params.get('year'));
			if (wanted.eras.some((e) => e.year === y)) year = y;
			const framed = alias?.view ?? params.get('view');
			if (framed) view = framed;
			linkedItem = params.get('item');
			linkedHall = {
				sort: params.get('sort') ?? undefined,
				only: params.has('only') ? params.get('only') !== '0' : undefined,
				poses: params.has('poses') ? params.get('poses') !== '0' : undefined
			};
		}
		const wantedScene = params.get('scene');
		const linked = wantedScene ? scenesFor(site).find((s) => s.id === wantedScene) : null;
		if (linked) {
			scene = linked.id;
			year = linked.year;
		}
		// a film's set, standing still on its site: `?set=pektu` (with `view`, `hour` and `style` to taste)
		const setName = params.get('set');
		const staged = setName
			? import('$lib/film/sets').then((m) => {
					const def = m.SETS[setName];
					const on = def && STAGE_SITES.find((x) => x.id === def.site);
					if (!def || !on) return;
					show(on);
					year = def.year;
					hour = def.hour;
					cast = def.cast;
					const framed = params.get('view');
					if (framed) view = framed;
				})
			: Promise.resolve();
		void staged.then(() => {
			const h = Number(params.get('hour'));
			if (params.has('hour') && Number.isFinite(h)) hour = h;
			const look = params.get('style');
			if (look && STAGE_LOOKS.some((x) => x.id === look)) style = look as StageStyle;
			const opening = { id: site, year, hour };
			void import('$lib/stage/build/groundPool').then((m) => {
				m.warmGroundPool();
				m.prepareGround(opening.id, { year: opening.year, light: lightBucket(opening.hour) });
			});
			void import('$lib/components/stage/StageCanvas.svelte').then((m) => {
				Stage = m.default;
				if (alias && wanted) writeUrl(null);
			});
		});
		return () => phone.removeEventListener('change', onPhone);
	});
</script>

<svelte:head>
	<title>Stage · King for All</title>
	<meta
		name="description"
		content="3D grounds of the Three Kingdoms: Wolseong, Sabi, Pyongyang, Wirye, and the fortresses of Ansi, Daeya, the Yeon clan and Tamla."
	/>
</svelte:head>

<svelte:window onpointerdown={closeMenus} onkeydown={onKey} />

<main class="stage">
	<SiteNavSpace />
	<div class="frame">
		<section
			class={['view', { playing: onBoard, picked: gallery && !!selected }]}
			aria-label={playing ? `${playing.en}${onBoard ? ' · board' : ' · stage'}` : '3D grounds'}
			bind:clientWidth={viewW}
			bind:clientHeight={viewH}
		>
			{#if onBoard && playing}
				<BattleMap block={{ kind: 'battle', battle: playing.id, full: true }} fit />
			{:else if Stage}
				<Stage
					{site}
					{year}
					{hour}
					{style}
					{quality}
					{people}
					{boats}
					{layers}
					{view}
					{labels}
					{refocus}
					{sort}
					{only}
					{poses}
					{selected}
					{inset}
					{cast}
					onselect={choose}
					onbusy={(b) => (busy = b)}
					onbuilt={(info) => {
						views = info?.views ?? [];
						if (info?.figure !== figure) {
							figure = info?.figure ?? null;
							move = figure?.moves[0]?.id ?? 'idle';
							mood = figure?.faces[0]?.id ?? 'calm';
						}
						items = info?.gallery?.items ?? [];
						// read without tracking: this runs inside the scene's effect, which must not come to depend on the sort
						const next = info?.gallery?.sorts ?? ['category', 'nation', 'kind'];
						untrack(() => {
							if (next.join() !== offered.join()) offered = next;
							// a hall opens as it was set up to stand; rebuilding the same hall keeps what the visitor chose
							const start = info?.gallery?.start;
							if (start && startedFor !== site) {
								startedFor = site;
								hallStart = start;
								const asked = next.find((x) => x === linkedHall.sort);
								sort = asked ?? start.sort;
								only = linkedHall.only ?? start.only;
								if (linkedHall.poses != null) poses = linkedHall.poses;
								linkedHall = {};
							} else if (!next.includes(sort)) sort = start?.sort ?? 'category';
							if (!start) hallStart = null;
						});
						missing = !info;
						if (selected && !items.some((x) => x.id === selected && (!only || x.unique))) selected = null;
						// a link to one exhibit (?item=) brings it forward once the hall stands
						const linked = linkedItem && info?.gallery?.items.find((x) => x.id === linkedItem);
						if (linked) {
							linkedItem = null;
							selected = linked.id;
							shown = linked;
						}
						if (playing) preferGroundCamera();
					}}
					onapi={(a) => (api = a)}
				/>
			{/if}

			{#if showGrounds && (busy || !Stage)}
				<p class="busy">Raising the walls…</p>
			{:else if showGrounds && missing}
				<p class="busy">This site is still being rebuilt.</p>
			{/if}

			<div class="bar top">
				<div class="group">
					{#if current.eras.length > 1}
						<div class="pill seg eras" role="group" aria-label="Era">
							{#each current.eras as e (e.year)}
								<button type="button" class={{ on: !playing && eraOf(current, year).year === e.year }} aria-pressed={!playing && eraOf(current, year).year === e.year} title={e.ko} onclick={() => pickEra(e.year)}>{e.en}</button>
							{/each}
						</div>
					{/if}
					{#if gallery}
						<div class="pill seg sort" role="group" aria-label="Sort the exhibits">
							{#each sorts as s (s.id)}
								<button type="button" class={{ on: sort === s.id }} aria-pressed={sort === s.id} title={`By ${s.en.toLowerCase()} · ${s.ko}`} onclick={() => (sort = s.id)}>
									<span class="material-symbols-outlined" aria-hidden="true">{s.icon}</span>
									<span class="lbl">{s.en}</span>
								</button>
							{/each}
						</div>
						{#if uniqueMark}
							<div class="pill seg sort only" role="group" aria-label="Which exhibits stand">
								<button type="button" class={{ on: !only }} aria-pressed={!only} title="Every exhibit · 전체" onclick={() => (only = false)}>
									<span class="material-symbols-outlined" aria-hidden="true">apps</span>
									<span class="lbl">All</span>
								</button>
								<button
									type="button"
									class={{ on: only }}
									aria-pressed={only}
									title={`Only the ${uniqueMark.en.toLowerCase()}s · ${uniqueMark.ko}만`}
									onclick={() => {
										only = true;
										if (shown && !shown.unique) choose(null);
									}}
								>
									<span class="material-symbols-outlined" aria-hidden="true">{uniqueMark.en === 'Character' ? 'person' : 'diamond'}</span>
									<span class="lbl">{uniqueMark.en}s only</span>
								</button>
							</div>
						{/if}
						{#if items.length}
							<label class="pill find" title="Find an exhibit by name · 이름으로 찾기">
								<span class="material-symbols-outlined" aria-hidden="true">search</span>
								<input
									type="search"
									list="hall-find"
									placeholder="Find"
									autocomplete="off"
									aria-label="Find an exhibit by name"
									bind:value={findText}
									onchange={findGo}
									onkeydown={(e) => {
										if (e.key === 'Enter') findGo();
									}}
								/>
								<datalist id="hall-find">
									{#each walk as x (x.id)}
										<option value={`${x.ko} · ${x.en}`}></option>
									{/each}
								</datalist>
							</label>
						{/if}
					{/if}
					{#if scenes.length}
						<div class="look" bind:this={simEl}>
							<button
								type="button"
								class={['pill', 'pick', 'sim', { live: playing }]}
								aria-haspopup="listbox"
								aria-expanded={openMenu === 'sim'}
								onclick={() => toggleMenu('sim')}
								title={playing ? `${playing.ko} · ${simMode === 'board' ? 'Board' : 'Stage'}` : 'Battle simulations on these grounds'}
							>
								<span class="material-symbols-outlined" aria-hidden="true">{playing ? 'swords' : 'play_circle'}</span>
								<span class="lbl">{playing ? playing.en : 'Simulations'}</span>
								<span class="material-symbols-outlined chev" aria-hidden="true">expand_more</span>
							</button>
							{#if openMenu === 'sim'}
								<div class="menu start" role="listbox" aria-label="Simulations">
									<button type="button" role="option" aria-selected={!playing} class={{ on: !playing }} onclick={() => play(null)}>
										<span class="material-symbols-outlined" aria-hidden="true">landscape</span>
										<span class="name">Grounds<small>무대만</small></span>
										{#if !playing}<span class="material-symbols-outlined tick" aria-hidden="true">check</span>{/if}
									</button>
									{#each scenes as s (s.id)}
										<button type="button" role="option" aria-selected={playing?.id === s.id} class={{ on: playing?.id === s.id }} onclick={() => play(s)} title={s.note}>
											<span class="material-symbols-outlined" aria-hidden="true">swords</span>
											<span class="name">{s.en}<small>{s.ko}</small></span>
											{#if playing?.id === s.id}<span class="material-symbols-outlined tick" aria-hidden="true">check</span>{/if}
										</button>
									{/each}
									{#if playing}
										<div class="menu-seg" role="group" aria-label="Simulation surface">
											<button type="button" class={{ on: simMode === 'grounds' }} aria-pressed={simMode === 'grounds'} onclick={() => (simMode = 'grounds')} title="Play on the real 3D grounds">Stage</button>
											<button type="button" class={{ on: simMode === 'board' }} aria-pressed={simMode === 'board'} onclick={() => (simMode = 'board')} title="Circular battle board (simplified)">Board</button>
										</div>
									{/if}
								</div>
							{/if}
						</div>
					{/if}
				</div>

				{#if showGrounds}
					<div class="group">
						<!-- a gallery is lit by its own studio: there is no hour to set, so the dial is left out -->
						{#if !gallery && !current.studio}
							<div class="pill hour">
								<input
									type="range"
									min="0"
									max="24"
									step="0.25"
									value={hour}
									aria-label="Time of day"
									aria-valuetext={current.timeless ? 'No time of day' : phase(hour)}
									aria-disabled={current.timeless}
									disabled={current.timeless}
									title={current.timeless ? 'A myth realm keeps no hour' : phase(hour)}
									oninput={(e) => (hour = Number(e.currentTarget.value))}
								/>
							</div>
						{/if}

						<div class="look" bind:this={lookEl}>
							<button type="button" class="pill pick" aria-haspopup="listbox" aria-expanded={openMenu === 'look'} onclick={() => toggleMenu('look')} title={look.en}>
								<span class="material-symbols-outlined" aria-hidden="true">{look.icon}</span>
								<span class="lbl">{look.en}</span>
								<span class="material-symbols-outlined chev" aria-hidden="true">expand_more</span>
							</button>
							{#if openMenu === 'look'}
								<div class="menu" role="listbox" aria-label="Look">
									{#each STAGE_LOOKS as l (l.id)}
										<button type="button" role="option" aria-selected={style === l.id} class={{ on: style === l.id }} onclick={() => pickLook(l.id)}>
											<span class="material-symbols-outlined" aria-hidden="true">{l.icon}</span>
											<span class="name">{l.en}<small>{l.ko}</small></span>
											{#if style === l.id}<span class="material-symbols-outlined tick" aria-hidden="true">check</span>{/if}
										</button>
									{/each}
									<div class="menu-quality" role="group" aria-label="Quality">
										{#each STAGE_QUALITIES as q (q.id)}
											<button type="button" class={{ on: quality === q.id }} aria-pressed={quality === q.id} onclick={() => pickQuality(q.id)}>
												{q.en}
											</button>
										{/each}
									</div>
								</div>
							{/if}
						</div>

						<div class="pill seg show" role="group" aria-label="Show">
							{#each toggles as t (t.id)}
								<button type="button" class={{ on: t.on }} aria-pressed={t.on} title={t.title} onclick={t.flip}>
									<span class="material-symbols-outlined" aria-hidden="true">{t.icon}</span>
									<span class="lbl">{t.en}</span>
								</button>
							{/each}
						</div>

						<div class="pill seg quality" role="group" aria-label="Quality">
							{#each STAGE_QUALITIES as q (q.id)}
								<button type="button" class={{ on: quality === q.id }} aria-pressed={quality === q.id} title={`${q.en} quality · ${q.ko}`} onclick={() => pickQuality(q.id)}>
									{q.en}
								</button>
							{/each}
						</div>

						{#if site === 'moon'}
							<a class="pill pick walk-link" href="/stage/walk" title="Walk the Moon Palace as Kim Yushin · 걸어서 보기">
								<span class="material-symbols-outlined" aria-hidden="true">directions_walk</span>
								<span class="lbl">Walk</span>
							</a>
						{/if}
						<button type="button" class="pill round" onclick={saveStill} disabled={busy || missing} aria-label="Save still" title="Save still">
							<span class="material-symbols-outlined" aria-hidden="true">photo_camera</span>
						</button>
					</div>
				{/if}
			</div>

			{#if showGrounds && figure}
				<div class="bar direct">
					<div class="pill seg moves" role="group" aria-label="Moves">
						{#each figure.moves as m (m.id)}
							<button type="button" class={{ on: move === m.id }} onclick={() => ((move = m.id), figure?.play(m.id))} title={m.ko}>{m.en}</button>
						{/each}
					</div>
					<div class="pill seg moves" role="group" aria-label="Faces">
						{#each figure.faces as f (f.id)}
							<button type="button" class={{ on: mood === f.id }} onclick={() => ((mood = f.id), figure?.feel(f.id))} title={f.ko}>{f.en}</button>
						{/each}
					</div>
				</div>
			{/if}

			{#if showGrounds && views.length}
				<div class="bar bottom">
					<div class="pill seg views" role="group" aria-label="Camera">
						{#each views as v (v.id)}
							<button type="button" class={{ on: view === v.id && !selected }} onclick={() => pickView(v.id)} title={v.ko || v.en}>
								<span class="material-symbols-outlined" aria-hidden="true">{viewIcon(v.id)}</span>
								<span class="lbl">{v.en}</span>
							</button>
						{/each}
					</div>
				</div>
			{/if}

			{#if gallery}
				<!-- Always mounted and always the same size: it only slides and fades, so nothing around it moves -->
				<div
					class={['exhibit', { open: !!selected }]}
					role="region"
					aria-label="Exhibit"
					aria-hidden={selected ? undefined : 'true'}
					inert={!selected}
					bind:clientWidth={panelW}
					bind:clientHeight={panelH}
				>
					{#if shown}
						<header style:--nation={shown.nation.color}>
							<span class="chip"><i aria-hidden="true"></i>{shown.nation.ko} · {shown.nation.en}</span>
							<button type="button" class="x" onclick={() => choose(null)} aria-label="Close" title="Close (Esc)">
								<span class="material-symbols-outlined" aria-hidden="true">close</span>
							</button>
						</header>
						{#key shown.id}
							<div class="sheet">
								<p class="kind">
									<span class={['mark', shown.unique ? 'relic' : 'type']} title={shown.unique ? 'One of a kind' : 'A kind of thing many people wore or carried'}>
										{shown.mark.seal ?? ''} {shown.mark.en} · {shown.mark.ko}
									</span>
									{shown.category.en} · {shown.category.ko}
								</p>
								<h2>{shown.ko}<span>{shown.en}</span></h2>
								{#if shown.family}
									<p class="house" title="Family · 가문"><span class="material-symbols-outlined" aria-hidden="true">family_history</span>{shown.family.ko} · {shown.family.en}</p>
								{/if}
								<dl>
									<dt>Date</dt>
									<dd>{shown.date}</dd>
									<dt>Size</dt>
									<dd>{shown.size}</dd>
									<dt>Source</dt>
									<dd>{shown.where}</dd>
									<dt>Basis</dt>
									<dd>{statusOf(shown)}</dd>
								</dl>
								<p class="note">{shown.note}</p>
								{#if shown.look?.length}
									<section class="more">
										<h3>Look for <span>눈여겨볼 곳</span></h3>
										<ul>
											{#each shown.look as line (line)}
												<li>{line}</li>
											{/each}
										</ul>
									</section>
								{/if}
								{#if shown.story}
									<section class="more">
										<h3>In the chronicle <span>이야기 속에서</span></h3>
										<p>{shown.story}</p>
									</section>
								{/if}
								{#if shown.board}
									<figure class="board">
										<img src={shown.board} alt="Reference for {shown.en}" loading="lazy" decoding="async" />
										<figcaption>Reference · 참고 자료</figcaption>
									</figure>
								{/if}
								{#if shown.wears?.length}
									<section class="more">
										<h3>Same models as the relic hall <span>유물관과 같은 모형</span></h3>
										<div class="kin">
											{#each shown.wears as piece (piece.id)}
												<a href={`/stage?site=${piece.site}&item=${piece.id}`} data-sveltekit-reload title={piece.en}>{piece.ko}</a>
											{/each}
										</div>
									</section>
								{/if}
								{#if family.length && shown.family}
									<section class="more">
										<h3>{shown.family.en} <span>{shown.family.ko}</span></h3>
										<div class="kin">
											{#each family as k (k.id)}
												<button type="button" onclick={() => choose(k.id)} title={k.en}>{k.ko}</button>
											{/each}
										</div>
									</section>
								{/if}
								{#if kin.length}
									<section class="more">
										<h3>Also from {shown.nation.en} <span>{shown.nation.ko}</span></h3>
										<div class="kin">
											{#each kin as k (k.id)}
												<button type="button" onclick={() => choose(k.id)} title={k.en}>{k.ko}</button>
											{/each}
										</div>
									</section>
								{/if}
							</div>
						{/key}
						<footer>
							<button type="button" onclick={() => step(-1)} aria-label="Previous exhibit" title="Previous (←)">
								<span class="material-symbols-outlined" aria-hidden="true">chevron_left</span>
							</button>
							<span class="count">{shownAt + 1} / {walk.length}</span>
							<button type="button" onclick={() => step(1)} aria-label="Next exhibit" title="Next (→)">
								<span class="material-symbols-outlined" aria-hidden="true">chevron_right</span>
							</button>
						</footer>
					{/if}
				</div>
			{/if}
		</section>

		<aside>
			<StageAtlas {site} year={mapYear} ko={reading.lang === 'ko'} onpick={pick} />

			<h1>{current.ko} <span>{current.en}</span></h1>
			<p class="place">{current.place}</p>
			<p class="years">{current.years}</p>
			{#if playing?.note}
				<p class="place">{playing.note}</p>
			{/if}

			<details class="about" bind:open={aboutOpen}>
				<summary>{reading.lang === 'ko' ? '이 무대에 대하여' : 'About this site'}</summary>
				<p class={['basis', current.basis.kind]}><b>{BASIS_LABEL[current.basis.kind].en}</b> {current.basis.note}</p>

				<ul class="facts">
					{#each current.facts as fact, i (i)}
						<li>{fact}</li>
					{/each}
				</ul>

				<div class="refs">
					{#each current.refs as ref (ref.src)}
						<figure>
							<img src={ref.src} alt={ref.caption} loading="lazy" decoding="async" />
							<figcaption>{ref.caption}</figcaption>
						</figure>
					{/each}
				</div>

				{#if current.credit}
					<p class="credit">{current.credit}</p>
				{/if}
			</details>
		</aside>
	</div>
</main>

<style lang="scss">
	.stage {
		height: 100svh;
		max-height: 100svh;
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}

	.frame {
		flex: 1;
		min-height: 0;
		display: grid;
		grid-template-columns: minmax(0, 1.6fr) minmax(19rem, 28rem);
		gap: 0.75rem;
		padding: 0 0.9rem calc(0.7rem + var(--tabbar-space, 0px));
	}

	.view {
		--glass-ink: rgb(20 20 24 / 0.88);
		--glass-dim: rgb(20 20 24 / 0.5);
		position: relative;
		min-height: 0;
		border-radius: var(--radius);
		overflow: hidden;
		border: 1px solid var(--hairline);
		background: #cfdbe2;
		font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Apple SD Gothic Neo', 'Helvetica Neue', system-ui, sans-serif;
		&.playing {
			overflow: auto;
			background: var(--bg);
		}
	}

	.busy {
		position: absolute;
		inset: 0;
		margin: 0;
		display: grid;
		place-items: center;
		font-family: var(--serif);
		font-size: 1rem;
		color: #2b241b;
		background: color-mix(in srgb, #e9e2d2 55%, transparent);
		backdrop-filter: blur(2px);
		pointer-events: none;
	}

	.bar {
		position: absolute;
		left: 0.65rem;
		right: 0.65rem;
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: flex-start;
		gap: 0.45rem;
		pointer-events: none;
		&.top {
			top: 0.65rem;
		}
		&.bottom {
			bottom: 0.75rem;
			justify-content: center;
		}
	}

	.group {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.45rem;
	}

	/* ---------------------------------------------------------- frosted pills */

	.pill {
		display: flex;
		align-items: center;
		min-height: 2.25rem;
		padding: 3px;
		border: 0;
		border-radius: 999px;
		color: var(--glass-ink);
		background: rgb(250 250 252 / 0.6);
		backdrop-filter: blur(22px) saturate(1.8);
		-webkit-backdrop-filter: blur(22px) saturate(1.8);
		box-shadow: inset 0 0 0 0.5px rgb(0 0 0 / 0.1), inset 0 1px 0 rgb(255 255 255 / 0.55), 0 6px 20px rgb(0 0 0 / 0.12);
		pointer-events: auto;
		font: inherit;
	}

	.find {
		gap: 0.25rem;
		padding: 0 0.7rem 0 0.6rem;
		color: var(--glass-dim);
		cursor: text;
		& .material-symbols-outlined {
			font-size: 1.05rem;
		}
		& input {
			width: 6.5rem;
			min-width: 0;
			border: 0;
			outline: 0;
			background: transparent;
			color: var(--glass-ink);
			font: inherit;
			font-size: 0.76rem;
			font-weight: 590;
			&::placeholder {
				color: var(--glass-dim);
			}
			&::-webkit-search-cancel-button {
				display: none;
			}
		}
		&:focus-within {
			box-shadow: inset 0 0 0 1.5px rgb(30 90 200 / 0.45), 0 6px 20px rgb(0 0 0 / 0.12);
		}
	}

	.seg {
		flex-wrap: wrap;
		gap: 1px;
		& button {
			display: inline-flex;
			align-items: center;
			gap: 0.3rem;
			min-height: 1.875rem;
			padding: 0 0.72rem;
			border: 0;
			border-radius: 999px;
			background: transparent;
			color: var(--glass-dim);
			font: inherit;
			font-size: 0.76rem;
			font-weight: 590;
			letter-spacing: -0.01em;
			cursor: pointer;
			transition: background 0.18s, color 0.18s, box-shadow 0.18s;
			&:hover {
				color: var(--glass-ink);
			}
			&.on {
				color: var(--glass-ink);
				background: rgb(255 255 255 / 0.92);
				box-shadow: 0 1px 3px rgb(0 0 0 / 0.12), 0 0 0 0.5px rgb(0 0 0 / 0.05);
			}
		}
	}

	.material-symbols-outlined {
		font-size: 1.08rem;
		font-variation-settings: 'FILL' 0, 'wght' 500, 'GRAD' 0, 'opsz' 20;
		.seg button.on & {
			font-variation-settings: 'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20;
		}
	}

	.seg.views {
		flex-wrap: nowrap;
		max-width: calc(100% - 1rem);
		overflow-x: auto;
		scrollbar-width: none;
		-webkit-overflow-scrolling: touch;
		&::-webkit-scrollbar {
			display: none;
		}
	}

	/* A figure's moves and faces, in two rows over the cameras */
	.bar.direct {
		bottom: 3.6rem;
		flex-direction: column;
		align-items: center;
		gap: 0.35rem;
	}
	.seg.moves {
		flex-wrap: nowrap;
		max-width: calc(100% - 1rem);
		overflow-x: auto;
		scrollbar-width: none;
		&::-webkit-scrollbar {
			display: none;
		}
		& button {
			flex: 0 0 auto;
			white-space: nowrap;
			font-size: 0.74rem;
			padding: 0 0.62rem;
			min-height: 1.85rem;
		}
	}

	.seg.views button {
		flex: 0 0 auto;
		white-space: nowrap;
		font-size: 0.78rem;
		padding: 0 0.78rem;
		min-height: 2.05rem;
	}

	.pill.round {
		justify-content: center;
		width: 2.25rem;
		padding: 0;
		cursor: pointer;
		&:disabled {
			opacity: 0.45;
			cursor: default;
		}
	}

	/* ---------------------------------------------------------- the hour: a sky you can scrub */

	.hour input {
		--h: 1.875rem;
		appearance: none;
		-webkit-appearance: none;
		width: 10.5rem;
		height: var(--h);
		margin: 0;
		border-radius: 999px;
		background: linear-gradient( 90deg, #1b2742 0%, #2c3a63 17%, #e7a98f 23%, #f3d6b4 30%, #a9d0f2 40%, #8fc2ee 62%, #f2c17c 71%, #e4875a 77%, #3a3d6a 84%, #1b2742 100% );
		box-shadow: inset 0 0 0 0.5px rgb(0 0 0 / 0.12);
		cursor: pointer;
		&::-webkit-slider-thumb {
			-webkit-appearance: none;
			width: var(--h);
			height: var(--h);
			border-radius: 50%;
			background: #fff;
			box-shadow: 0 1px 4px rgb(0 0 0 / 0.28), 0 0 0 0.5px rgb(0 0 0 / 0.08);
		}
		&::-moz-range-thumb {
			width: var(--h);
			height: var(--h);
			border: 0;
			border-radius: 50%;
			background: #fff;
			box-shadow: 0 1px 4px rgb(0 0 0 / 0.28), 0 0 0 0.5px rgb(0 0 0 / 0.08);
		}
		&:disabled {
			/* a myth realm keeps no hour: a flat track, no handle */
			background: rgb(20 20 24 / 0.1);
			cursor: not-allowed;
			&::-webkit-slider-thumb {
				visibility: hidden;
			}
			&::-moz-range-thumb {
				visibility: hidden;
			}
		}
		&:focus-visible {
			outline: 2px solid rgb(0 122 255 / 0.6);
			outline-offset: 1px;
		}
	}

	/* ---------------------------------------------------------- the look menu */

	.look {
		position: relative;
		pointer-events: auto;
	}

	.pick.walk-link {
		text-decoration: none;
		padding-right: 0.8rem;
	}

	.pick {
		gap: 0.35rem;
		padding: 0 0.6rem 0 0.75rem;
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: -0.01em;
		cursor: pointer;
		& .chev {
			font-size: 1.1rem;
			color: var(--glass-dim);
		}
	}

	.menu {
		position: absolute;
		top: calc(100% + 0.4rem);
		right: 0;
		z-index: 30;
		display: grid;
		min-width: 12rem;
		padding: 5px;
		border-radius: 14px;
		background: rgb(250 250 252 / 0.78);
		backdrop-filter: blur(26px) saturate(1.8);
		-webkit-backdrop-filter: blur(26px) saturate(1.8);
		box-shadow: inset 0 0 0 0.5px rgb(0 0 0 / 0.1), 0 12px 36px rgb(0 0 0 / 0.2);
		& button {
			display: flex;
			align-items: center;
			gap: 0.6rem;
			padding: 0.45rem 0.6rem;
			border: 0;
			border-radius: 9px;
			background: transparent;
			color: var(--glass-ink);
			font: inherit;
			font-size: 0.8rem;
			font-weight: 550;
			text-align: left;
			cursor: pointer;
			&:hover {
				background: rgb(0 0 0 / 0.06);
			}
		}
		& .name {
			flex: 1;
			display: flex;
			align-items: baseline;
			gap: 0.4rem;
		}
		& small {
			font-size: 0.68rem;
			color: var(--glass-dim);
		}
		& .tick {
			color: rgb(0 122 255);
		}
	}

	.menu.start {
		right: auto;
		left: 0;
		min-width: 15rem;
		max-height: min(60svh, 26rem);
		overflow: auto;
	}

	.pick.sim {
		max-width: 16rem;
		& .lbl {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		&.live {
			background: rgb(255 255 255 / 0.9);
		}
	}

	.menu-seg {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 2px;
		margin-top: 4px;
		padding-top: 4px;
		border-top: 1px solid rgb(0 0 0 / 0.08);
		& button {
			justify-content: center;
			padding: 0.5rem 0.35rem;
			font-size: 0.74rem;
			font-weight: 600;
			&.on {
				background: rgb(0 0 0 / 0.08);
			}
		}
	}

	.menu-quality {
		display: none;
		grid-template-columns: repeat(3, 1fr);
		gap: 2px;
		margin-top: 4px;
		padding-top: 4px;
		border-top: 1px solid rgb(0 0 0 / 0.08);
		& button {
			justify-content: center;
			padding: 0.5rem 0.35rem;
			font-size: 0.74rem;
			font-weight: 600;
			&.on {
				background: rgb(0 0 0 / 0.08);
			}
		}
	}

	/* ---------------------------------------------------------- the exhibit panel */

	.bar.bottom {
		transition: right 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s;
		/* the camera pills make room for the panel instead of running under it */
		.view.picked & {
			right: calc(var(--exhibit-w) + 1.3rem);
		}
	}

	.view {
		--exhibit-w: min(26rem, 46%);
	}

	.exhibit {
		position: absolute;
		z-index: 25;
		top: 3.55rem;
		right: 0.65rem;
		bottom: 0.75rem;
		width: var(--exhibit-w);
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		border-radius: 20px;
		color: var(--glass-ink);
		background: rgb(252 251 248 / 0.8);
		backdrop-filter: blur(30px) saturate(1.7);
		-webkit-backdrop-filter: blur(30px) saturate(1.7);
		box-shadow: inset 0 0 0 0.5px rgb(0 0 0 / 0.1), inset 0 1px 0 rgb(255 255 255 / 0.6), 0 18px 50px rgb(0 0 0 / 0.2);
		/* closed: off to the side, out of the tab order; only transform and opacity ever animate */
		transform: translate3d(calc(100% + 1.2rem), 0, 0);
		opacity: 0;
		visibility: hidden;
		transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease, visibility 0s linear 0.6s;
		will-change: transform, opacity;
		contain: layout paint;
		&.open {
			transform: none;
			opacity: 1;
			visibility: visible;
			transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease, visibility 0s;
		}
		& header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 0.5rem;
			padding: 0.7rem 0.7rem 0.55rem 1rem;
		}
		& .chip {
			display: inline-flex;
			align-items: center;
			gap: 0.45rem;
			font-size: 0.72rem;
			font-weight: 600;
			letter-spacing: 0.01em;
			color: var(--glass-dim);
			& i {
				width: 0.72rem;
				height: 0.72rem;
				border-radius: 50%;
				background: var(--nation);
				box-shadow: inset 0 0 0 0.5px rgb(0 0 0 / 0.25), inset 0 1px 1px rgb(255 255 255 / 0.35);
			}
		}
		& button {
			display: grid;
			place-items: center;
			width: 2rem;
			height: 2rem;
			padding: 0;
			border: 0;
			border-radius: 50%;
			background: rgb(0 0 0 / 0.06);
			color: var(--glass-ink);
			cursor: pointer;
			transition: background 0.18s;
			&:hover {
				background: rgb(0 0 0 / 0.12);
			}
			&:focus-visible {
				outline: 2px solid rgb(0 122 255 / 0.6);
				outline-offset: 1px;
			}
		}
		& .sheet {
			min-height: 0;
			overflow: auto;
			overscroll-behavior: contain;
			scrollbar-width: thin;
			padding: 0.2rem 1rem 0.9rem;
			animation: exhibit-in 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
		}
		& .mark {
			display: inline-block;
			margin-right: 0.5em;
			padding: 0.12em 0.55em;
			border-radius: 3px;
			font-weight: 600;
			letter-spacing: 0.02em;
			&.relic {
				background: #b3261a;
				color: #f8e6c4;
			}
			&.type {
				border: 1px solid currentColor;
				opacity: 0.75;
			}
		}
		& .house {
			display: inline-flex;
			align-items: center;
			gap: 0.3rem;
			margin: 0.45rem 0 0;
			padding: 0.18rem 0.55rem 0.18rem 0.4rem;
			border-radius: 999px;
			background: color-mix(in srgb, currentColor 8%, transparent);
			font-size: 0.74rem;
			font-weight: 600;
			& .material-symbols-outlined {
				font-size: 0.95rem;
			}
		}
		& .kind {
			margin: 0;
			font-size: 0.68rem;
			font-weight: 600;
			letter-spacing: 0.06em;
			text-transform: uppercase;
			color: var(--glass-dim);
		}
		& h2 {
			margin: 0.3rem 0 0;
			font-family: var(--serif);
			font-size: 1.45rem;
			font-weight: 600;
			line-height: 1.15;
			letter-spacing: -0.01em;
			& span {
				display: block;
				margin-top: 0.2rem;
				font-size: 0.92rem;
				font-weight: 500;
				color: var(--glass-dim);
			}
		}
		& dl {
			display: grid;
			grid-template-columns: auto minmax(0, 1fr);
			gap: 0.34rem 0.8rem;
			margin: 0.85rem 0 0;
			padding: 0.7rem 0;
			border-block: 1px solid rgb(0 0 0 / 0.09);
			font-size: 0.76rem;
			line-height: 1.35;
		}
		& dt {
			font-weight: 600;
			color: var(--glass-dim);
		}
		& dd {
			margin: 0;
		}
		& .note {
			margin: 0.8rem 0 0;
			font-family: var(--serif);
			font-size: 0.92rem;
			line-height: 1.55;
		}
		& .more {
			margin-top: 0.95rem;
			padding-top: 0.75rem;
			border-top: 1px solid rgb(0 0 0 / 0.09);
			& h3 {
				margin: 0 0 0.4rem;
				font-size: 0.68rem;
				font-weight: 700;
				letter-spacing: 0.06em;
				text-transform: uppercase;
				color: var(--glass-dim);
				& span {
					margin-left: 0.4em;
					font-weight: 500;
					letter-spacing: 0;
					opacity: 0.8;
				}
			}
			& ul {
				margin: 0;
				padding-left: 1.05rem;
				font-size: 0.82rem;
				line-height: 1.45;
			}
			& li + li {
				margin-top: 0.22rem;
			}
			& p {
				margin: 0;
				font-family: var(--serif);
				font-size: 0.88rem;
				line-height: 1.5;
			}
		}
		& .kin {
			display: flex;
			flex-wrap: wrap;
			gap: 0.35rem;
			& button {
				width: auto;
				height: auto;
				padding: 0.28rem 0.62rem;
				border-radius: 999px;
				font-size: 0.74rem;
				font-weight: 500;
			}
			& a {
				padding: 0.28rem 0.62rem;
				border-radius: 999px;
				font-size: 0.74rem;
				font-weight: 500;
				color: inherit;
				text-decoration: none;
				border: 1px solid rgb(0 0 0 / 0.22);
				&:hover {
					background: rgb(0 0 0 / 0.07);
				}
			}
		}
		& .board {
			margin: 0.95rem 0 0;
			border-radius: 12px;
			overflow: hidden;
			background: #16161a;
			& img {
				display: block;
				/* the box is sized before the picture arrives, so the text above never jumps */
				aspect-ratio: 4 / 3;
				width: 100%;
				object-fit: contain;
				border-radius: 0;
				background: transparent;
			}
			& figcaption {
				padding: 0.3rem 0.6rem 0.4rem;
				font-size: 0.66rem;
				letter-spacing: 0.04em;
				color: rgb(255 255 255 / 0.6);
			}
		}
		& footer {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding: 0.5rem 0.7rem 0.65rem;
			border-top: 1px solid rgb(0 0 0 / 0.07);
		}
		& .count {
			font-size: 0.74rem;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			color: var(--glass-dim);
		}
	}

	@keyframes exhibit-in {
		from {
			opacity: 0;
			transform: translate3d(0, 0.5rem, 0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.exhibit,
		.exhibit.open,
		.bar.bottom {
			transition-duration: 0.01s;
		}
		.exhibit .sheet {
			animation: none;
		}
	}

	/* ---------------------------------------------------------- the side column */

	aside {
		min-height: 0;
		overflow: auto;
		padding-right: 0.2rem;
	}

	h1 {
		margin: 0.9rem 0 0;
		font-family: var(--serif);
		font-size: 1.55rem;
		font-weight: 600;
		line-height: 1.1;
		& span {
			display: block;
			font-size: 0.85rem;
			font-weight: 500;
			color: var(--fg-dim);
		}
	}

	.place,
	.years {
		margin: 0.35rem 0 0;
		font-size: 0.82rem;
		line-height: 1.35;
		color: var(--fg-dim);
	}

	.about {
		margin-top: 0.6rem;
		& summary {
			font-size: 0.76rem;
			font-weight: 600;
			color: var(--fg-dim);
			cursor: pointer;
			&:hover {
				color: var(--fg);
			}
		}
	}

	.basis {
		margin: 0.55rem 0 0;
		padding: 0.4rem 0.55rem;
		border-radius: var(--radius);
		font-size: 0.76rem;
		line-height: 1.35;
		color: var(--fg-dim);
		border: 1px solid var(--hairline);
		& b {
			display: block;
			font-size: 0.7rem;
			font-weight: 600;
			color: var(--fg);
		}
		&.historical {
			border-color: color-mix(in srgb, #8fb06a 55%, var(--hairline));
		}
		&.mixed {
			border-color: color-mix(in srgb, #d8b46a 55%, var(--hairline));
		}
		&.fictional {
			border-color: color-mix(in srgb, #b28fcc 60%, var(--hairline));
		}
	}

	.facts {
		margin: 0.7rem 0 0;
		padding: 0 0 0 1rem;
		font-size: 0.78rem;
		line-height: 1.4;
		color: var(--fg);
		& li + li {
			margin-top: 0.45rem;
		}
	}

	.refs {
		display: grid;
		gap: 0.45rem;
		margin-top: 0.8rem;
	}

	figure {
		margin: 0;
	}

	img {
		width: 100%;
		height: auto;
		border-radius: var(--radius);
		display: block;
		background: var(--panel-sunken);
	}

	figcaption {
		margin-top: 0.2rem;
		font-size: 0.7rem;
		color: var(--fg-faint);
	}

	.credit {
		margin: 0.7rem 0 0.4rem;
		font-size: 0.66rem;
		color: var(--fg-faint);
	}

	@media (max-width: 860px) {
		.stage {
			height: auto;
			max-height: none;
			overflow: auto;
		}
		.frame {
			grid-template-columns: 1fr;
			grid-template-rows: minmax(22rem, min(72svh, 100vw)) auto;
			gap: 0.55rem;
			padding: 0 max(0.55rem, env(safe-area-inset-right)) calc(0.55rem + var(--tabbar-space, 0px) + env(safe-area-inset-bottom)) max(0.55rem, env(safe-area-inset-left));
		}
		.view {
			/* Leave room for the floating bars so the 3D grounds stay the hero. */
			min-height: min(72svh, 100vw);
		}
		.bar {
			left: 0.4rem;
			right: 0.4rem;
			gap: 0.35rem;
			&.top {
				top: 0.4rem;
			}
			&.bottom {
				bottom: 0.4rem;
				justify-content: flex-start;
				overflow-x: auto;
				overflow-y: hidden;
				flex-wrap: nowrap;
				-webkit-overflow-scrolling: touch;
				scrollbar-width: none;
				mask-image: linear-gradient(to right, #000 88%, transparent);
				&::-webkit-scrollbar {
					display: none;
				}
			}
		}
		.group {
			gap: 0.3rem;
			max-width: 100%;
		}
		.pill {
			min-height: 2.5rem;
		}
		.seg button {
			min-height: 2.15rem;
			padding: 0 0.65rem;
			font-size: 0.78rem;
		}
		.seg.views {
			flex-wrap: nowrap;
			max-width: none;
			& button {
				min-height: 2.4rem;
				padding: 0 0.7rem;
			}
		}
		.pill.round {
			width: 2.5rem;
			min-height: 2.5rem;
		}
		.hour input {
			--h: 2.15rem;
			width: 7.5rem;
		}
		/* The exhibit panel is a bottom sheet; the camera pills step aside while it is up. */
		.exhibit {
			top: auto;
			left: 0.4rem;
			right: 0.4rem;
			bottom: 0.4rem;
			width: auto;
			height: 46%;
			transform: translate3d(0, calc(100% + 1rem), 0);
		}
		.view.picked .bar.bottom {
			right: 0.4rem;
			opacity: 0;
			pointer-events: none;
			& .pill {
				pointer-events: none;
			}
		}
		/* Icon-only toggles and look; quality moves into the look menu. */
		.show .lbl,
		.sort .lbl,
		.pick .lbl,
		.pick .chev,
		.views .lbl {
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
		.show button,
		.sort button,
		.views button,
		.pick {
			position: relative;
			padding: 0 0.55rem;
			gap: 0;
		}
		.pick {
			width: 2.5rem;
			justify-content: center;
			padding: 0;
		}
		.quality {
			display: none;
		}
		.menu-quality {
			display: grid;
		}
		.menu {
			right: auto;
			left: 0;
			min-width: 14rem;
		}
		.seg.eras {
			max-width: calc(100vw - 1.5rem);
		}
		.pick.sim {
			max-width: 11rem;
		}
		aside {
			padding: 0 0.1rem 0.4rem;
		}
		h1 {
			margin-top: 0.65rem;
			font-size: 1.35rem;
		}
		.about summary {
			min-height: 2.25rem;
			display: flex;
			align-items: center;
			font-size: 0.82rem;
		}
	}
</style>
