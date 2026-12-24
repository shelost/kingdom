<script lang="ts">
	import MapPreview from '$lib/components/MapPreview.svelte';
	import WikiPeek from '$lib/components/WikiPeek.svelte';
	import { fly, slide } from 'svelte/transition';
	import { MediaQuery } from 'svelte/reactivity';
	import KitStage from '$lib/components/diagrams/three/KitStage.svelte';
	import { MAP_SCENE } from '$lib/components/diagrams/three/scenes';
	import { PLACES, type Place, type PlaceKind } from '$lib/places';
	import { YEAR_MAX, YEAR_MIN, POLITIES, mapColor, settledYear, type PolityId } from '$lib/borders';
	import { scrub } from '$lib/scrub.svelte';
	import { PEOPLE_PER_FIGURE, populationTotal } from '$lib/population';
	import { reading } from '$lib/readingState.svelte';
	import CosmosFlat from '$lib/components/CosmosFlat.svelte';
	import MapRangeRings from '$lib/components/MapRangeRings.svelte';
	import MapLayerStrip from '$lib/components/MapLayerStrip.svelte';
	import MapStats from './MapStats.svelte';
	import MapSearch, { type MapFind } from '$lib/components/MapSearch.svelte';
	import { FORT_IDS, PASSES, PLACE_GEO } from '$lib/mapFeatures';
	import { DEFENCE_COLOR, DEFENCE_LINES } from '$lib/defenceLines';
	import { CRAFTS, FARMLANDS, HUBS, PORTS, RESOURCE } from '$lib/economy';
	import { WOODS } from '$lib/woods';
	import { TOMBS, tombKind } from '$lib/tombs';
	import { dev } from '$app/environment';
	import type { Season } from '$lib/worldRelief';
	import ChroniclePanel from './ChroniclePanel.svelte';
	import BorderTimeline from '$lib/components/BorderTimeline.svelte';
	import { onMount, untrack } from 'svelte';
	import { Tween } from 'svelte/motion';
	import { cameraGlide } from '$lib/components/diagrams/three/kit.svelte';
	import { setMotion } from '$lib/components/diagrams/three/scenes/map/ambient';
	import { isMapLook, type MapLook } from '$lib/mapScroll';
	import GlassSelect from '$lib/components/GlassSelect.svelte';
	import { gazesFor, FISH_EYES, isFishEye, setCosmosSplit, setFishEye, type CosmosGaze, type CosmosScope, type FishEyeId } from '$lib/cosmos';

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
	let zoomN = 0;
	let zoomTo = $state<{ n: number; u: number; v: number; k: number; center?: boolean } | null>(null);
	function flyTo(u: number, v: number, k: number, center = false) {
		zoomTo = { n: ++zoomN, u, v, k, center };
	}
	/**
	 * The 3D peninsula opens closer than its frame (Heewon, 2026-12-09: the default is the peninsula from
	 * Buyeo to Tamla filling the screen), from every camera. The frame stays the whole of Samhan, so zoom 1
	 * and every size and label rule keep their meaning, and the reader can still pull back to it.
	 */
	const OPEN_K = 1.35;
	$effect(() => {
		if (!view3d || scope !== 'samhan' || beginning) return;
		/* centred a little south of the frame's middle, so Tamla clears the timeline */
		const [u, v] = gaze === 'above' ? [0.07, -0.33] : [0, -0.2];
		/* after the stage's own reframe has reset the zoom */
		const t = setTimeout(() => flyTo(u, v, OPEN_K, true), 80);
		return () => clearTimeout(t);
	});
	/** The search's pick, for the scene to centre. */
	let seek = $state<{ n: number; k: number; lon?: number; lat?: number; x?: number; y?: number } | null>(null);
	/** The wiki entry open over the map — the same panel as /wiki. */
	let wikiId = $state<string | null>(null);
	let wikiExpanded = $state(false);
	function openWiki(id: string) {
		wikiId = id;
		wikiExpanded = false;
	}
	/** Opens on the story's year, else the year Daeya falls: the chronicle's centre of gravity. */
	let statsOpen = $state(false);
	/** The running chronicle on the right (Heewon, 2026-12-10), and the span the timeline covers. */
	let chronOpen = $state(false);
	let tlSpan = $state<{ id: string; from: number; to: number; monthly: boolean }>({ id: 'all', from: YEAR_MIN, to: YEAR_MAX, monthly: false });
	let year = $state(untrack(() => (startYear == null ? 632 : Math.min(YEAR_MAX, Math.max(YEAR_MIN, Math.round(startYear))))));
	/** Fish-eye strength on the wide frames — try them and keep the favourite. */
	let fish = $state<FishEyeId>('mid');

	/** Marker layers: settlements, and the land itself. */
	const LAYER_KINDS = {
		cities: ['city', 'harbor'],
		nature: ['mountain', 'cave', 'river', 'realm']
	} satisfies Record<string, PlaceKind[]>;

	/** Cosmos sheets. Peoples, nature and myth each hide their own names and paint. */
	let sheets = $state({ peoples: true, nature: true, myth: true });
	let layers = $state({ nations: true, cities: true, rivers: true, tribes: true, tombs: true });
	/* one Nature switch: the mountains', caves' and rivers' marks go with the land's own paint and names */
	let kinds = $derived(
		new Set<PlaceKind>([
			...(layers.cities ? LAYER_KINDS.cities : []),
			...(sheets.nature ? LAYER_KINDS.nature : [])
		])
	);
	let ko = $derived(reading.lang === 'ko');
	/** Overhead of the cosmos model, or the same model from its angled orbit. */
	/* the map opens in 3D on the peninsula with every layer on (Heewon, 2026-12-10) */
	let view3d = $state(true);
	/** Today's borders and city names over the chronicle's map, on every view that has them. */
	let modern = $state(false);
	/**
	 * The peninsula's sculpted looks, on trial: painted scroll, mist, atlas (`?look=mist`, or the switches). Kept between visits.
	 */
	let look = $state<MapLook | null>(null);
	const LOOK_KEY = 'map-look';
	function setLook(to: MapLook | null) {
		look = to;
		try {
			localStorage.setItem(LOOK_KEY, to ?? '');
		} catch {
			/* private mode */
		}
	}
	/** The land in full (peaks, groves, hedges), or lying back behind the map's features: the default. */
	let fullLand = $state(false);
	const DETAIL_KEY = 'map-detail';
	function setDetail(on: boolean) {
		fullLand = on;
		try {
			localStorage.setItem(DETAIL_KEY, on ? '1' : '');
		} catch {
			/* private mode */
		}
	}
	const LOOKS: { id: MapLook; ko: string; en: string; koTip: string; enTip: string }[] = [
		{ id: 'mist', ko: '안개', en: 'Mist', koTip: '구름바다 위로 솟은 산, 밤에는 달빛', enTip: 'Mountains out of a sea of cloud, by moonlight at night' },
		{ id: 'atlas', ko: '지도책', en: 'Atlas', koTip: '멀리서는 인쇄한 지도, 다가가면 햇빛 드는 들과 숲', enTip: 'A printed atlas from afar, sunlit country close by' },
		{ id: 'scroll', ko: '수묵', en: 'Painted', koTip: '수묵 두루마리로 그린 한반도', enTip: 'The peninsula painted as an ink scroll' }
	];
	/** Elevation: the relief's heights, tint, hillshade and sea surface, in both views. Natural (forests, fields, shores, names) is its own type. */
	let terrain = $state(true);
	/** Natural's season: the woods' colours, the fields, and how far the snow comes down. */
	let season = $state<Season>('frost');
	/** Civilization / Ten Peoples / Ten Hells colour washes. Off = bare topography. */
	let washes = $state(true);
	/** Named 3D camera on the cosmos frame. */
	let gaze = $state<CosmosGaze>('above');
	/** A camera belongs to its scope (the cosmos's Journey, the peninsula's Surabol): another scope starts from its own default. */
	$effect(() => {
		if (gaze !== 'above' && !gazesFor(scope).some((g) => g.id === gaze)) gaze = 'above';
	});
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


	/** Motion: the nomads' camps, the roads' pulses, the ships, the sea and the clouds. Kept between visits. */
	const MOTION_KEY = 'map-motion';
	let motion = $state(true);
	$effect(() => setMotion(motion));
	function toggleMotion() {
		motion = !motion;
		try {
			localStorage.setItem(MOTION_KEY, motion ? '1' : '0');
		} catch {
			/* private mode */
		}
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
	let gods = $state(true);
	/** The holy sites, the Mythical layer's second switch beside the gods and the tombs. */
	let holySites = $state(true);
	function setNameMode(mode: NameMode) {
		labels = mode === 'labels' || mode === 'rulers';
		rulers = mode === 'rulers';
	}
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
		{ id: 'frost', en: 'Early winter', ko: '초겨울' },
		{ id: 'winter', en: 'Winter', ko: '겨울' }
	];
	type MapType = 'natural' | 'elevation' | 'political' | 'population' | 'military' | 'economic' | 'myth';
	/** Military: fortresses, the Western Wall, the strategic places (passes, fords, ambush valleys, landing shores). Economic: the ports and the sea roads. On the 3D peninsula and the Ecumene. */
	let military = $state({ forts: true, walls: true, passes: true, lines: true, campaigns: true });
	let economic = $state({ ports: true, routes: true, hubs: true });

	/**
	 * Everything the search finds, each with where it stands and what to turn on so it shows: places
	 * (with their card), passes, the defence lines and the forts they name, ports, resources and woods.
	 */
	type Found = MapFind & { lon?: number; lat?: number; x?: number; y?: number; k: number; then?: () => void; place?: Place };
	const finds = $derived.by((): Found[] => {
		const out: Found[] = [];
		const KIND: Record<string, { en: string; ko: string; icon: string }> = {
			city: { en: 'City', ko: '도시', icon: 'location_city' },
			fortress: { en: 'Fortress', ko: '성', icon: 'fort' },
			harbor: { en: 'Harbour', ko: '항구', icon: 'anchor' },
			mountain: { en: 'Mountain', ko: '산', icon: 'landscape' },
			river: { en: 'River', ko: '강', icon: 'water' },
			building: { en: 'Site', ko: '유적', icon: 'account_balance' },
			cave: { en: 'Cave', ko: '굴', icon: 'landscape' },
			place: { en: 'Place', ko: '곳', icon: 'place' }
		};
		for (const p of Object.values(PLACES)) {
			if (p.kind === 'room' || p.kind === 'realm') continue;
			const geo = PLACE_GEO[p.id];
			if (p.offMap && !geo) continue;
			const kind = FORT_IDS.has(p.id) ? KIND.fortress : (KIND[p.kind] ?? KIND.place);
			out.push({
				key: `place:${p.id}`,
				en: p.name,
				ko: p.korean ?? p.name,
				also: [p.hanja ?? '', ...(p.aliases ?? [])].filter(Boolean),
				kind,
				...(geo ? { lon: geo.at[0], lat: geo.at[1] } : { x: p.x, y: p.y }),
				k: p.kind === 'city' && p.capital ? 6 : 9,
				place: p
			});
		}
		const mil = (k: keyof typeof military) => () => (military[k] = true);
		for (const q of PASSES)
			out.push({ key: `pass:${q.id}`, en: q.en, ko: q.ko, kind: { en: q.kind === 'ford' ? 'Ford' : q.kind === 'shore' ? 'Shore' : q.kind === 'gorge' ? 'Valley' : 'Pass', ko: '요충지', icon: 'swords' }, lon: q.at[0], lat: q.at[1], k: 10, then: mil('passes') });
		for (const d of DEFENCE_LINES) {
			const at = d.ring?.at ?? (d.line ? d.line[Math.floor(d.line.length / 2)] : null);
			if (at && d.drawn !== false) out.push({ key: `line:${d.id}`, en: d.en, ko: d.ko, kind: { en: 'Defence line', ko: '방어선', icon: 'shield' }, color: DEFENCE_COLOR[d.side], lon: at[0], lat: at[1], k: d.kind === 'ring' ? 9 : 3, then: mil('lines') });
			for (const f of d.forts ?? [])
				out.push({ key: `fort:${d.id}:${f.en}`, en: f.en, ko: f.ko, kind: { en: 'Fortress', ko: '성', icon: 'fort' }, color: DEFENCE_COLOR[d.side], lon: f.at[0], lat: f.at[1], k: 11, then: () => ((military.forts = true), (military.lines = true)) });
		}
		for (const p of PORTS)
			out.push({ key: `port:${p.id}`, en: p.en, ko: p.ko, kind: { en: 'Port', ko: '항구', icon: 'anchor' }, lon: p.lon, lat: p.lat, k: 9, then: () => (economic.ports = true) });
		for (const h of HUBS)
			out.push({ key: `hub:${h.id}`, en: h.en, ko: h.ko, also: [RESOURCE[h.kind].en], kind: { en: RESOURCE[h.kind].en, ko: RESOURCE[h.kind].ko, icon: 'diamond' }, color: RESOURCE[h.kind].color, lon: h.lon, lat: h.lat, k: 9, then: () => (economic.hubs = true) });
		for (const f of FARMLANDS)
			out.push({ key: `farm:${f.id}`, en: f.en, ko: f.ko, also: f.id === 'hanbat' ? ['Daejeon', '대전', '大田', 'big field'] : ['fields', 'farmland'], kind: { en: 'Farmland', ko: '들', icon: 'grass' }, color: '#f2c94c', lon: f.discs[0][0], lat: f.discs[0][1], k: 9, then: () => (economic.hubs = true) });
		for (const c of CRAFTS)
			out.push({ key: `craft:${c.id}`, en: c.en, ko: c.ko, also: ['workshop', 'crafting hub'], kind: { en: 'Crafting hub', ko: '공방', icon: 'construction' }, color: '#ffb347', lon: c.lon, lat: c.lat, k: 9, then: () => (economic.hubs = true) });
		for (const t of TOMBS)
			out.push({ key: `tomb:${t.id}`, en: t.en, ko: t.ko, also: [t.hanja ?? '', 'tomb', 'tombs', '무덤', '고분'].filter(Boolean), kind: { en: tombKind(t), ko: '무덤', icon: 'deceased' }, color: '#a9a290', lon: t.lon, lat: t.lat, k: 7, then: () => (layers.tombs = true) });
		for (const w of WOODS)
			out.push({ key: `wood:${w.id}`, en: w.en, ko: w.ko, kind: { en: 'Wood', ko: '숲', icon: 'forest' }, color: '#6fae5a', lon: w.lon, lat: w.lat, k: w.r > 0.1 ? 5 : 11, then: () => (sheets.nature = true) });
		return out;
	});
	let seekN = 0;
	function found(f: MapFind) {
		const hit = finds.find((x) => x.key === f.key);
		if (!hit) return;
		/* everything the search knows stands on the peninsula's frame or the Ecumene; widen to it */
		if (scope !== 'samhan' && scope !== 'sphere') scope = 'samhan';
		hit.then?.();
		if (hit.place) pick(hit.place);
		const go = () => (seek = { n: ++seekN, k: hit.k, lon: hit.lon, lat: hit.lat, x: hit.x, y: hit.y });
		/* a new range reframes the stage first */
		setTimeout(go, 60);
	}
	/** Population: a toy figure for every 20,000 people, dropped onto where they lived. */
	let people = $state(true);
	/** The realms' head counts this year, biggest first, for the layer's legend. */
	let headcount = $derived(
		(['china', 'baekje', 'goguryeo', 'wa', 'silla'] as PolityId[])
			.map((id) => ({ id, people: populationTotal(id, Math.floor(year)) ?? 0 }))
			.filter((r) => r.people > 0)
			.sort((a, b) => b.people - a.people)
	);
	const millions = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : `${Math.round(n / 1e3)}k`);
	let groundHere = $derived(!beginning && (scope === 'samhan' || scope === 'sphere'));
	/** The nations' colour washes: a switch on every frame but the Cosmos, whose washes are its sheets. */
	let colorsHere = $derived(!beginning && scope !== 'cosmos');
	let mythHere = $derived(godsHere || scope === 'cosmos');
	let typeOn = $derived<Record<MapType, boolean>>({
		natural: sheets.nature || layers.rivers,
		elevation: terrain,
		political: (washes && colorsHere) || layers.nations || layers.cities || layers.tribes || sheets.peoples,
		military: groundHere && (military.forts || military.walls || military.passes || military.lines || military.campaigns),
		economic: groundHere && (economic.ports || economic.routes || economic.hubs),
		population: groundHere && people,
		myth: (gods && godsHere) || (holySites && godsHere && scope !== 'cosmos') || (groundHere && layers.tombs) || (sheets.myth && scope === 'cosmos')
	});
	function toggleType(t: MapType) {
		solo = null;
		setType(t, !typeOn[t]);
	}
	function setType(t: MapType, on: boolean) {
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
			military.forts = military.walls = military.passes = military.lines = military.campaigns = on;
		} else if (t === 'economic') {
			economic.ports = economic.routes = economic.hubs = on;
		} else if (t === 'population') {
			people = on;
		} else {
			sheets.myth = on;
			gods = on && godsHere;
			holySites = on;
			layers.tombs = on;
		}
	}
	/**
	 * One layer alone: the others step off until its check is cleared, then come back as they were.
	 * Touching any layer in the meantime keeps the map as it stands.
	 */
	let solo = $state<{ id: MapType; was: string } | null>(null);
	const snapshot = () => JSON.stringify({ sheets, layers, terrain, washes, military, economic, gods, holySites, people });
	function toggleSolo(t: MapType) {
		if (solo?.id === t) {
			const w = JSON.parse(solo.was);
			Object.assign(sheets, w.sheets);
			Object.assign(layers, w.layers);
			Object.assign(military, w.military);
			Object.assign(economic, w.economic);
			terrain = w.terrain;
			washes = w.washes;
			gods = w.gods;
			holySites = w.holySites ?? true;
			people = w.people;
			solo = null;
			return;
		}
		const was = solo ? solo.was : snapshot();
		for (const x of MAP_TYPES) if (x.id !== t) setType(x.id, false);
		setType(t, true);
		solo = { id: t, was };
	}
	/** Which layers have their finer parts open (the caret on the strip's right). */
	let openParts = $state<Partial<Record<MapType, boolean>>>({});
	/** The six layers, always all listed; a layer that has nothing to show in this frame waits, dimmed, with where it does. */
	const MAP_TYPES: { id: MapType; en: string; ko: string; icon: string; sub: string; subKo: string }[] = [
		{ id: 'myth', en: 'Mythical', ko: '신화', icon: 'auto_awesome', sub: 'Gods, holy places, tombs', subKo: '신·성소·무덤' },
		{ id: 'political', en: 'Political', ko: '정치', icon: 'flag', sub: 'Nations, capitals, tribes', subKo: '나라·도읍·종족' },
		{ id: 'military', en: 'Military', ko: '군사', icon: 'castle', sub: 'Forts and defence lines', subKo: '성과 방어선' },
		{ id: 'economic', en: 'Economic', ko: '경제', icon: 'sailing', sub: 'Ports, sea roads, goods', subKo: '항구·뱃길·물산' },
		{ id: 'population', en: 'Population', ko: '인구', icon: 'groups', sub: 'One figure, 20,000 people', subKo: '한 사람이 2만 명' },
		{ id: 'natural', en: 'Natural', ko: '자연', icon: 'forest', sub: 'Woods, rivers, seasons', subKo: '숲·강·계절' },
		{ id: 'elevation', en: 'Elevation', ko: '고도', icon: 'landscape', sub: 'Heights and relief', subKo: '높이와 기복' }
	];
	let typeHere = $derived<Record<MapType, boolean>>({
		natural: true,
		elevation: true,
		political: true,
		population: groundHere,
		military: groundHere,
		economic: groundHere,
		myth: mythHere
	});
	/** Where a waiting layer does draw. */
	const WHERE: Partial<Record<MapType, { en: string; ko: string }>> = {
		military: { en: 'Samhan · Ecumene', ko: '삼한 · 거주세계' },
		population: { en: 'Samhan · Ecumene', ko: '삼한 · 거주세계' },
		economic: { en: 'Samhan · Ecumene', ko: '삼한 · 거주세계' },
		myth: { en: '3D, or the Cosmos', ko: '3D 또는 천하' }
	};
	/** The finer switches, only for the types that are on and only where each acts. Each sits under its own layer. */
	type Part = { id: string; en: string; ko: string; icon: string; on: boolean; flip: () => void };
	const SEASON_ICON: Record<Season, string> = { spring: 'local_florist', summer: 'sunny', autumn: 'eco', frost: 'weather_snowy', winter: 'ac_unit' };
	let partsBy = $derived.by(() => {
		const out: Record<MapType, Part[]> = { natural: [], elevation: [], political: [], population: [], military: [], economic: [], myth: [] };
		if (typeOn.political) {
			const p = out.political;
			if (colorsHere) p.push({ id: 'washes', en: 'Colors', ko: '색', icon: 'palette', on: washes, flip: () => (washes = !washes) });
			p.push({ id: 'nations', en: 'Nations', ko: '나라', icon: 'flag', on: layers.nations, flip: () => (layers.nations = !layers.nations) });
			p.push({ id: 'cities', en: 'Cities', ko: '도성', icon: 'location_city', on: layers.cities, flip: () => (layers.cities = !layers.cities) });
			if (scope === 'samhan') p.push({ id: 'tribes', en: 'Tribes', ko: '종족', icon: 'groups', on: layers.tribes, flip: () => (layers.tribes = !layers.tribes) });
			if (scope === 'cosmos') p.push({ id: 'peoples', en: 'Peoples', ko: '겨레', icon: 'diversity_3', on: sheets.peoples, flip: () => (sheets.peoples = !sheets.peoples) });
		}
		if (typeOn.natural) {
			const p = out.natural;
			p.push({ id: 'nature', en: 'Forests & names', ko: '숲과 지명', icon: 'park', on: sheets.nature, flip: () => (sheets.nature = !sheets.nature) });
			p.push({ id: 'rivers', en: 'Rivers', ko: '강', icon: 'water', on: layers.rivers, flip: () => (layers.rivers = !layers.rivers) });
		}
		if (typeOn.military) {
			const p = out.military;
			p.push({ id: 'lines', en: 'Defence lines', ko: '방어선', icon: 'shield', on: military.lines, flip: () => (military.lines = !military.lines) });
			p.push({ id: 'forts', en: 'Fortresses', ko: '성', icon: 'fort', on: military.forts, flip: () => (military.forts = !military.forts) });
			p.push({ id: 'walls', en: 'Walls', ko: '장성', icon: 'fence', on: military.walls, flip: () => (military.walls = !military.walls) });
			p.push({ id: 'passes', en: 'Strategic places', ko: '요충지', icon: 'signpost', on: military.passes, flip: () => (military.passes = !military.passes) });
			p.push({ id: 'campaigns', en: 'Campaigns', ko: '원정', icon: 'swords', on: military.campaigns, flip: () => (military.campaigns = !military.campaigns) });
		}
		if (typeOn.economic) {
			const p = out.economic;
			p.push({ id: 'ports', en: 'Ports', ko: '항구', icon: 'anchor', on: economic.ports, flip: () => (economic.ports = !economic.ports) });
			p.push({ id: 'routes', en: 'Trade routes', ko: '교역로', icon: 'route', on: economic.routes, flip: () => (economic.routes = !economic.routes) });
			p.push({ id: 'hubs', en: 'Resources', ko: '자원', icon: 'diamond', on: economic.hubs, flip: () => (economic.hubs = !economic.hubs) });
		}
		if (typeOn.myth && scope === 'cosmos' && godsHere) {
			out.myth.push({ id: 'myth', en: 'Myth', ko: '신화', icon: 'auto_stories', on: sheets.myth, flip: () => (sheets.myth = !sheets.myth) });
			out.myth.push({ id: 'gods', en: 'Gods', ko: '신들', icon: 'temple_buddhist', on: gods, flip: () => (gods = !gods) });
		} else if (typeOn.myth && scope !== 'cosmos') {
			/* on the earth frames: the gods, their holy sites, and the tombs of the dead (Heewon, 2026-12-11) */
			if (godsHere) out.myth.push({ id: 'gods', en: 'Gods', ko: '신들', icon: 'temple_buddhist', on: gods, flip: () => (gods = !gods) });
			if (godsHere) out.myth.push({ id: 'sites', en: 'Holy sites', ko: '성소', icon: 'local_fire_department', on: holySites, flip: () => (holySites = !holySites) });
			if (groundHere) out.myth.push({ id: 'tombs', en: 'Tombs', ko: '무덤', icon: 'deceased', on: layers.tombs, flip: () => (layers.tombs = !layers.tombs) });
		}
		return out;
	});
	/** The seasons, under Natural on the ground frames. */
	let seasonsHere = $derived(typeOn.natural && groundHere);

	/** Modern stands in for the chronicle's map where it is drawn: today's countries, cities and the holy places that still stand. */
	let modernOn = $derived(modern && groundHere);
	/** The styles are drawn for the peninsula, in 3D, in the chronicle's own time. */
	const looksHere = $derived(scope === 'samhan' && view3d && !modernOn);
	const styleOptions = $derived([
		{ value: 'relief', label: ko ? '기본 지형' : 'Classic relief', hint: ko ? '색을 입힌 입체 지형' : 'The coloured relief' },
		...LOOKS.map((l) => ({ value: l.id as string, label: ko ? l.ko : l.en, hint: ko ? l.koTip : l.enTip }))
	]);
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

	/**
	 * The year the map draws. While the knob is held or the timeline plays, only the years the borders
	 * change in: a year step repaints the whole map, and the knob must never wait on that.
	 */
	/* in the story view the year is a month; the map redraws its borders only at the months they change */
	const mapYear = $derived(scrub.active ? settledYear(year) : Math.max(Math.floor(year), settledYear(year)));

	let viewIdx = $derived(view3d ? 1 : 0);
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
		/* dev only: fly to anything the search knows, by its key (`tomb:janggunchong`), for screenshots */
		if (dev) (window as unknown as { __map: unknown }).__map = { find: (key: string) => { const f = finds.find((x) => x.key === key); if (f) found(f); return !!f; }, year: (y: number) => (year = y) };
		warm3d();
		try {
			folded = localStorage.getItem(FOLD_KEY) === '1';
			motion = localStorage.getItem(MOTION_KEY) !== '0';
			const asked = new URLSearchParams(location.search).get('look') ?? localStorage.getItem(LOOK_KEY);
			look = isMapLook(asked) ? asked : null;
			fullLand = (new URLSearchParams(location.search).get('detail') ?? localStorage.getItem(DETAIL_KEY)) === '1';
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

<main class={['map-page', look && scope === 'samhan' && view3d && !modernOn && terrain && ['scroll', `look-${look}`]]}>
	<h1 class="sr-only">{ko ? '지도' : 'Map'}</h1>
	<div class="atlas" class:open={!folded}>
			{#snippet flat()}
				<CosmosFlat
					year={mapYear}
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
					gold={gods && godsHere && !modernOn}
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
						year: mapYear,
						when: year,
						monthly: tlSpan.monthly,
						ko,
						rivers: layers.rivers,
						nations: layers.nations && !modernOn,
						showTribes: layers.tribes && !modernOn,
						cities: layers.cities && !modernOn,
						detail,
						kinds: modernOn ? LAYER_KINDS.nature.filter(() => sheets.nature) : [...kinds],
						onpick: pick,
						scope,
						layout: 'circles',
						rulers: rulers && !modernOn,
						labels,
						fish,
						terrain,
						washes,
						peoples: sheets.peoples && !modernOn,
						nature: sheets.nature,
						season,
						mythic: sheets.myth && !modernOn,
						gaze,
						split,
						view3d,
						gods: gods && godsHere && !modernOn,
						sites: holySites && godsHere && !modernOn,
						military: groundHere && !modernOn ? military : null,
						economic: groundHere && !modernOn ? economic : null,
						population: groundHere && !modernOn && people,
						tombs: groundHere && !modernOn && layers.tombs,
						modern,
						look,
						fullLand,
						beginning,
						onwiki: openWiki,
						onscope: (s: CosmosScope) => (scope = s),
						onzoomto: flyTo,
						seek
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
					<div class="search-row">
						<MapSearch items={finds} {ko} onpick={found} />
						<button type="button" class="stats-btn" title={ko ? '나라별 국력' : 'Kingdom stats'} aria-label={ko ? '나라별 국력' : 'Kingdom stats'} onclick={() => (statsOpen = true)}>
							<span class="material-symbols-outlined" aria-hidden="true">leaderboard</span>
						</button>
						<button type="button" class="stats-btn" aria-pressed={chronOpen} title={ko ? '연대기' : 'Chronicle'} aria-label={ko ? '연대기' : 'Chronicle'} onclick={() => (chronOpen = !chronOpen)}>
							<span class="material-symbols-outlined" aria-hidden="true">history_edu</span>
						</button>
					</div>
					<div class="panel-body" id="map-panel-body" inert={folded}>
						<div class="panel-inner">
							<section class="sect">
								<h2 class="cap">{ko ? '범위' : 'Range'}</h2>
								<MapRangeRings value={scope} {ko} onpick={(s) => (scope = s)} />
							</section>

							<!-- how the land is drawn: one choice of several, so a menu -->
							<div class="style-pick" class:off={!looksHere} inert={!looksHere}>
								<GlassSelect label={ko ? '지도 모양' : 'Style'} value={look ?? 'relief'} options={styleOptions} onchange={(v) => setLook(isMapLook(v) ? v : null)} sheet />
							</div>

							<!-- the switches: on or off, and nothing else -->
							<div class="switches">
								<button type="button" role="switch" class="switch" aria-checked={modern} disabled={!groundHere} onclick={() => (modern = !modern)} title={ko ? '오늘의 지도: 지금의 나라, 도시, 남아 있는 성소' : 'Today’s map: today’s countries and cities, and the holy places that still stand'}>
									<span class="track" aria-hidden="true"><span class="knob"></span></span>
									<span class="material-symbols-outlined" aria-hidden="true">public</span>{ko ? '현대' : 'Modern'}
								</button>
								{#if look === 'mist' || look === 'atlas'}
									<button type="button" role="switch" class="switch" aria-checked={fullLand} disabled={!looksHere} onclick={() => setDetail(!fullLand)} title={ko ? '봉우리와 숲, 밭까지 땅을 자세히' : 'Every peak, grove and field on the land'}>
										<span class="track" aria-hidden="true"><span class="knob"></span></span>
										<span class="material-symbols-outlined" aria-hidden="true">landscape</span>{ko ? '자세한 땅' : 'Detailed land'}
									</button>
								{/if}
								<button type="button" role="switch" class="switch" aria-checked={labels} onclick={() => setNameMode(labels ? 'off' : 'labels')}>
									<span class="track" aria-hidden="true"><span class="knob"></span></span>
									<span class="material-symbols-outlined" aria-hidden="true">title</span>{ko ? '이름' : 'Names'}
								</button>
								<button type="button" role="switch" class="switch" aria-checked={motion} onclick={toggleMotion} title={ko ? '움직임: 유목민의 진영, 바닷길의 빛과 배, 바다와 구름' : 'Motion: the nomads’ camps, the roads’ pulses and ships, the sea and the clouds'}>
									<span class="track" aria-hidden="true"><span class="knob"></span></span>
									<span class="material-symbols-outlined" aria-hidden="true">animation</span>{ko ? '움직임' : 'Motion'}
								</button>
								{#if showNames}
									<button type="button" role="switch" class="switch" aria-checked={rulers} onclick={() => setNameMode(rulers ? 'labels' : 'rulers')}>
										<span class="track" aria-hidden="true"><span class="knob"></span></span>
										<span class="material-symbols-outlined" aria-hidden="true">crown</span>{ko ? '군주' : 'Rulers'}
									</button>
								{/if}
							</div>

							{#if showLayers}
								<section class="sect" class:paused={modernOn} transition:slide={{ duration: 220 }}>
									<h2 class="cap">
										{ko ? '층' : 'Layers'}
										{#if modernOn}<span class="cap-note">{ko ? '현대 지도가 대신 보입니다' : 'The modern map shows instead'}</span>{/if}
									</h2>
									<div class="layers" role="group" aria-label={ko ? '지도 층' : 'Map layers'}>
										{#each MAP_TYPES as t (t.id)}
											{@const here = typeHere[t.id]}
											{@const hasParts = here && (partsBy[t.id].length > 0 || (t.id === 'natural' && seasonsHere) || (t.id === 'population' && typeOn.population))}
											{@const opened = hasParts && !!openParts[t.id]}
											<div class="layer" class:on={typeOn[t.id] && here} class:away={!here} class:solo={solo?.id === t.id}>
												<div class="strip">
													<MapLayerStrip id={t.id} />
													<button
														type="button"
														class="strip-main"
														aria-pressed={typeOn[t.id] && here}
														disabled={!here}
														title={!here && WHERE[t.id] ? (ko ? `${WHERE[t.id]!.ko}에서` : `In ${WHERE[t.id]!.en}`) : ko ? t.subKo : t.sub}
														onclick={() => {
															modern = false;
															toggleType(t.id);
														}}
													>
														<span class="material-symbols-outlined" aria-hidden="true">{t.icon}</span>
														<span class="strip-name">{ko ? t.ko : t.en}</span>
														<span class="strip-sub">{!here && WHERE[t.id] ? (ko ? WHERE[t.id]!.ko : WHERE[t.id]!.en) : ko ? t.subKo : t.sub}</span>
													</button>
													{#if hasParts}
														<button
															type="button"
															class="strip-btn caret"
															aria-expanded={opened}
															title={ko ? '세부 항목' : 'Its parts'}
															onclick={() => (openParts[t.id] = !openParts[t.id])}
														>
															<span class="material-symbols-outlined" aria-hidden="true">expand_more</span>
														</button>
													{/if}
													{#if here}
														<button
															type="button"
															class="strip-btn only"
															aria-pressed={solo?.id === t.id}
															title={solo?.id === t.id ? (ko ? '다른 층 되돌리기' : 'Bring the other layers back') : ko ? '이 층만 보기' : 'Only this layer'}
															onclick={() => {
																modern = false;
																toggleSolo(t.id);
															}}
														>
															<span class="material-symbols-outlined" aria-hidden="true">{solo?.id === t.id ? 'check_box' : 'check_box_outline_blank'}</span>
														</button>
													{/if}
												</div>
												{#if opened && t.id === 'population'}
													<!-- the realms side by side, folded under the strip like any layer's parts (Heewon, 2026-12-11): the bar is the head count, the number is the figures dropped -->
													<ul class="headcount" transition:slide={{ duration: 200 }}>
														{#each headcount as r (r.id)}
															<li style:--hc={mapColor(r.id, 'near')}>
																<span class="hc-name">{ko ? POLITIES[r.id].korean : POLITIES[r.id].label}</span>
																<span class="hc-bar"><i style:width="{(r.people / headcount[0].people) * 100}%"></i></span>
																<span class="hc-n" title={ko ? `인형 ${Math.round(r.people / PEOPLE_PER_FIGURE)}개` : `${Math.round(r.people / PEOPLE_PER_FIGURE)} figures`}>{millions(r.people)}</span>
															</li>
														{:else}
															<li class="hc-none">{ko ? '이 해의 인구 기록이 없다' : 'No count for this year'}</li>
														{/each}
													</ul>
												{/if}
												{#if opened && t.id !== 'population'}
													<div class="parts" transition:slide={{ duration: 200 }}>
														{#each partsBy[t.id] as part (part.id)}
															<button type="button" class="part" aria-pressed={part.on} onclick={part.flip}>
																<span class="material-symbols-outlined" aria-hidden="true">{part.icon}</span>{ko ? part.ko : part.en}
															</button>
														{/each}
														{#if t.id === 'natural' && seasonsHere}
															<span class="seasons" role="radiogroup" aria-label={ko ? '계절' : 'Season'}>
																{#each SEASONS as se (se.id)}
																	<button type="button" role="radio" class="season" aria-checked={season === se.id} title={ko ? se.ko : se.en} onclick={() => (season = se.id)}>
																		<span class="material-symbols-outlined" aria-hidden="true">{SEASON_ICON[se.id]}</span>
																	</button>
																{/each}
															</span>
														{/if}
													</div>
												{/if}
											</div>
										{/each}
									</div>
								</section>
							{/if}

							{#if (view3d && gazesFor(scope).length && !beginning) || showFish}
								<div class="minor">
									{#if view3d && gazesFor(scope).length && !beginning}
										<div class="mrow">
											<span class="mcap">{ko ? '시점' : 'Camera'}</span>
											{#each gazesFor(scope) as g (g.id)}
												<button type="button" class="mbtn" aria-pressed={gaze === g.id} onclick={() => (gaze = g.id)}>{ko ? g.ko : g.en}</button>
											{/each}
										</div>
									{/if}
									{#if showFish}
										<div class="mrow">
											<span class="mcap" title={ko ? '어안: 가운데를 크게, 가장자리를 작게' : 'Fish-eye: how much the centre swells and the rim shrinks'}>{ko ? '어안' : 'Lens'}</span>
											{#each FISH_EYES as f (f.id)}
												<button type="button" class="mbtn" aria-pressed={fish === f.id} title={ko ? `어안 · ${f.ko}` : `Fish-eye · ${f.en}`} onclick={() => pickFish(f.id)}>{ko ? f.ko : f.en}</button>
											{/each}
										</div>
									{/if}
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
					<BorderTimeline bind:year bind:span={tlSpan} pill keys />
				</div>
			</div>
			{#if chronOpen && !picked}
				<div class="dock tall chron-dock" transition:fly={{ x: 28, duration: 220 }}>
					<ChroniclePanel {year} span={tlSpan} {ko} onjump={(w) => (year = w)} onclose={() => (chronOpen = false)} />
				</div>
			{/if}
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

{#if statsOpen}
	<MapStats year={Math.floor(year)} {ko} onclose={() => (statsOpen = false)} />
{/if}

<style lang="scss">
	.search-row {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		> :global(:first-child) {
			flex: 1;
			min-width: 0;
		}
	}
	.stats-btn {
		transition: scale 160ms var(--ease-out);
		flex: none;
		display: grid;
		place-items: center;
		width: 2.1rem;
		height: 2.1rem;
		margin-right: 0.5rem;
		border-radius: 8px;
		border: 1px solid #c9a24a88;
		background: #2a1d12cc;
		color: #f2c94c;
		cursor: pointer;
		@media (hover: hover) and (pointer: fine) {
			&:hover {
				background: #3a2a18;
			}
		}
		&[aria-pressed='true'] {
			background: #4a3416;
			border-color: #f2c94c;
		}
	}
	.map-page {
		position: fixed;
		inset: 0;
		display: flex;
		padding: 0;
		overflow: hidden;
		background: var(--bg);

		/* the sculpted looks' bare paper (LOOK_PAPER, mapScroll.ts): the sheet has no edge */
		&.scroll {
			--scroll-paper: #171b2a;
			background: var(--scroll-paper);

			:global(html[data-theme='light']) & {
				--scroll-paper: #f4eddc;
			}
		}
		&.look-mist {
			--scroll-paper: #0e1524;

			:global(html[data-theme='light']) & {
				--scroll-paper: #dde8ea;
			}
		}
		&.look-atlas {
			--scroll-paper: #23282b;

			:global(html[data-theme='light']) & {
				--scroll-paper: #ece6d8;
			}
		}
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
		transition: scale 160ms var(--ease-out);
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

	/* The settings panel. Its order is its rank: the view, then the range as rings, the switches,
	   the six layers as strips, each layer's finer parts small beneath it, and last the lens. */
	.panel {
		gap: 0;
		width: 21rem;
		max-width: calc(100vw - 0.9rem);
		padding: 0.35rem;
		border: 1px solid var(--hairline);
		border-radius: 1.15rem;
		background: rgb(8 8 10 / 0.86);
		backdrop-filter: blur(14px) saturate(1.2);
		-webkit-backdrop-filter: blur(14px) saturate(1.2);
		box-shadow: 0 16px 40px -24px rgb(0 0 0 / 0.7);
		:global(html[data-theme='light']) & {
			background: rgb(255 252 246 / 0.92);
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
		transition: color 200ms var(--ease), scale 160ms var(--ease-out);
		@media (hover: hover) and (pointer: fine) {
			&:hover {
				color: var(--fg);
			}
		}
		& .material-symbols-outlined {
			font-size: 1.05rem;
		}
		& .chev {
			transition: rotate 240ms var(--ease-out);
		}
	}
	.panel.folded .fold .chev {
		rotate: 180deg;
	}
	.panel-body {
		display: grid;
		grid-template-rows: 1fr;
		transition:
			grid-template-rows 260ms var(--ease-out),
			opacity 240ms var(--ease);
	}
	.panel.folded .panel-body {
		grid-template-rows: 0fr;
		opacity: 0;
	}
	.panel-inner {
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
		min-height: 0;
		max-height: calc(100dvh - 15rem - var(--tabbar-space, 0px));
		overflow: hidden auto;
		overscroll-behavior: contain;
		padding: 0.5rem 0.15rem 0.15rem;
		scrollbar-width: thin;
	}
	.panel.folded .panel-inner {
		overflow: hidden;
	}
	.sect {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.cap {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		margin: 0;
		padding-left: 0.3rem;
		font-size: 0.6rem;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-faint);
	}
	.cap-note {
		font-weight: 500;
		letter-spacing: 0;
		text-transform: none;
		color: var(--gold);
	}

	/* real switches: a track and a knob, so an on/off reads apart from a filter */
	.style-pick {
		display: grid;
		padding: 0.1rem 0.3rem 0.35rem;
		transition: opacity 200ms var(--ease);
		&.off {
			opacity: 0.4;
		}
		& :global(.trigger) {
			width: 100%;
			height: 2.2rem;
		}
	}
	.switches {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.9rem;
		padding: 0.1rem 0.3rem;
	}
	.switch {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.15rem 0;
		border: 0;
		background: none;
		color: var(--fg-faint);
		font: inherit;
		font-size: 0.76rem;
		font-weight: 600;
		cursor: pointer;
		transition: color 200ms var(--ease), scale 160ms var(--ease-out);
		&:hover,
		&[aria-checked='true'] {
			color: var(--fg-strong);
		}
		&:disabled {
			opacity: 0.4;
			cursor: default;
		}
		& .material-symbols-outlined {
			font-size: 1rem;
		}
	}
	.track {
		position: relative;
		flex: none;
		width: 1.85rem;
		height: 1.05rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--fg) 18%, transparent);
		transition: background 220ms var(--ease);
	}
	.knob {
		position: absolute;
		top: 0.125rem;
		left: 0.125rem;
		width: 0.8rem;
		height: 0.8rem;
		border-radius: 50%;
		background: var(--fg-strong);
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.35);
		transition: translate 240ms var(--ease);
	}
	.switch[aria-checked='true'] .track {
		background: var(--gold);
	}
	.switch[aria-checked='true'] .knob {
		translate: 0.8rem 0;
		background: #fffaf0;
	}

	/* the layers, a stack of strips */
	.layers {
		display: flex;
		flex-direction: column;
		gap: 0.22rem;
	}
	.sect.paused .layers {
		opacity: 0.45;
		filter: grayscale(0.7);
	}
	.strip {
		position: relative;
		display: flex;
		align-items: stretch;
		height: 2.05rem;
		border: 1px solid rgb(255 255 255 / 0.08);
		border-radius: 0.6rem;
		overflow: hidden;
		background: #222;
		color: #fff;
		& > :global(svg) {
			filter: grayscale(0.85) brightness(0.62);
			transition: filter 260ms var(--ease);
		}
		@media (hover: hover) and (pointer: fine) {
			&:hover > :global(svg) {
				filter: grayscale(0.4) brightness(0.85);
			}
		}
	}
	.layer.on .strip {
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 70%, transparent);
		&::before {
			content: '';
			position: absolute;
			z-index: 2;
			top: 0.3rem;
			bottom: 0.3rem;
			left: 0;
			width: 3px;
			border-radius: 0 3px 3px 0;
			background: var(--gold);
		}
		& > :global(svg) {
			filter: none;
		}
	}
	.layer.away .strip > :global(svg) {
		filter: grayscale(1) brightness(0.4);
	}
	.layer.solo .strip {
		box-shadow:
			inset 0 0 0 2px var(--gold),
			0 0 12px -2px color-mix(in srgb, var(--gold) 60%, transparent);
	}
	.strip-main {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.35rem;
		flex: 1;
		min-width: 0;
		padding: 0 0.5rem;
		border: 0;
		background: linear-gradient(90deg, rgb(0 0 0 / 0.72), rgb(0 0 0 / 0.35) 55%, transparent);
		color: inherit;
		font: inherit;
		text-align: left;
		text-shadow: 0 1px 2px rgb(0 0 0 / 0.6);
		cursor: pointer;
		& .material-symbols-outlined {
			font-size: 1rem;
		}
		&:disabled {
			cursor: default;
			opacity: 0.7;
		}
	}
	.strip-name {
		font-size: 0.78rem;
		font-weight: 700;
	}
	.strip-sub {
		overflow: hidden;
		font-size: 0.62rem;
		white-space: nowrap;
		text-overflow: ellipsis;
		opacity: 0.8;
	}
	.strip-btn {
		position: relative;
		display: grid;
		place-items: center;
		width: 1.9rem;
		padding: 0;
		border: 0;
		border-left: 1px solid rgb(255 255 255 / 0.12);
		background: rgb(0 0 0 / 0.55);
		color: rgb(255 255 255 / 0.75);
		cursor: pointer;
		transition:
			color 200ms var(--ease),
			background 200ms var(--ease),
			scale 160ms var(--ease-out);
		@media (hover: hover) and (pointer: fine) {
			&:hover {
				color: #fff;
				background: rgb(0 0 0 / 0.55);
			}
		}
		& .material-symbols-outlined {
			font-size: 1.05rem;
			transition: rotate 260ms var(--ease);
		}
	}
	.caret[aria-expanded='true'] .material-symbols-outlined {
		rotate: 180deg;
	}
	.only[aria-pressed='true'] {
		color: var(--gold);
	}

	/* the least of it: each layer's parts, small and quiet under the strip */
	.parts {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.1rem 0.15rem;
		padding: 0.2rem 0.2rem 0.15rem 0.7rem;
	}
	.part,
	.season {
		& .material-symbols-outlined {
			font-size: 0.85rem;
		}
	}
	.part,
	.season,
	.mbtn {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		padding: 0.12rem 0.4rem;
		border: 0;
		border-radius: 999px;
		background: none;
		color: var(--fg-faint);
		font: inherit;
		font-size: 0.66rem;
		cursor: pointer;
		opacity: 0.75;
		transition:
			color 200ms var(--ease),
			opacity 200ms var(--ease),
			background 200ms var(--ease),
			scale 160ms var(--ease-out);
		@media (hover: hover) and (pointer: fine) {
			&:hover {
				opacity: 1;
			}
		}
	}
	.part[aria-pressed='true'],
	.season[aria-checked='true'],
	.mbtn[aria-pressed='true'] {
		color: var(--fg-strong);
		background: color-mix(in srgb, var(--fg) 9%, transparent);
		opacity: 1;
	}
	.part[aria-pressed='false'] {
		text-decoration: line-through;
		text-decoration-color: color-mix(in srgb, var(--fg) 30%, transparent);
	}
	.seasons {
		display: inline-flex;
		margin-left: 0.2rem;
		padding-left: 0.3rem;
		border-left: 1px solid var(--hairline);
	}
	.season {
		padding: 0.12rem 0.25rem;
	}
	.minor {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		padding: 0.3rem 0.3rem 0;
		border-top: 1px solid var(--hairline);
	}
	.mrow {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.1rem;
	}
	.mcap {
		width: 3.4rem;
		font-size: 0.56rem;
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--fg-faint);
		opacity: 0.8;
	}

	/* the map's centre moves right by half the open panel, so what it centres stays in view */
	/*
	 * On a wide screen the frame is always as wide as the screen plus the panel, and slides by half the
	 * panel: so opening the panel moves the map on the compositor, where animating its edge re-laid and
	 * resized the WebGL canvas on every frame of the slide.
	 */
	@media (min-width: 1041px) {
		.atlas .frame {
			right: -21.5rem;
			transform: translateX(-10.75rem);
			transition: transform 260ms var(--ease-out);
		}
		.atlas.open .frame {
			transform: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.atlas .frame {
			transition: none;
		}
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
		transition: opacity 200ms ease;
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

	.chron-dock {
		width: min(24.5rem, calc(100% - 1.2rem));
		/* clear of the timeline, which stands taller in the story view (the campaign lane) */
		&.tall {
			bottom: calc(12.4rem + var(--tabbar-space, 0px));
		}
	}

	.dock-x {
		transition: scale 160ms var(--ease-out);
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
		left: 0.18rem;
		width: calc((100% - 0.36rem) / var(--n));
		/* a percentage of its own width: one button's width per step */
		transform: translateX(calc(var(--i) * 100%));
		border-radius: 999px;
		background: color-mix(in srgb, var(--gold) 22%, transparent);
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 45%, transparent), 0 2px 8px -2px color-mix(in srgb, var(--gold) 35%, transparent);
		pointer-events: none;
		transition: transform 240ms var(--ease-out);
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
			opacity 240ms var(--ease),
			scale 160ms var(--ease-out);
		@media (hover: hover) and (pointer: fine) {
			&:hover {
				color: var(--fg);
			}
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

	.headcount {
		list-style: none;
		margin: 0.3rem 0 0.2rem;
		padding: 0 0.4rem;
		display: grid;
		gap: 0.18rem;
		font-size: 0.72rem;
	}
	.headcount li {
		display: grid;
		grid-template-columns: 4.6rem 1fr 2.6rem;
		align-items: center;
		gap: 0.4rem;
	}
	.hc-name {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		opacity: 0.85;
	}
	.hc-bar {
		height: 0.42rem;
		border-radius: 99px;
		background: color-mix(in srgb, currentColor 10%, transparent);
		overflow: hidden;
	}
	.hc-bar i {
		display: block;
		height: 100%;
		min-width: 2px;
		border-radius: 99px;
		background: var(--hc);
	}
	.hc-n {
		text-align: right;
		font-variant-numeric: tabular-nums;
		opacity: 0.8;
	}
	.hc-none {
		opacity: 0.6;
		font-style: italic;
	}

	/* Press feedback: every button answers the finger. `scale` is its own property, so it never fights a transform. */
	.season:active,
	.mbtn:active,
	.seg-btn:active,
	.switch:active,
	.strip-btn:active,
	.fold:active,
	.dock-x:active,
	.map-close:active,
	.stats-btn:active {
		scale: 0.96;
	}
</style>
