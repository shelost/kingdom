<script lang="ts">
	import { onMount, untrack, tick } from 'svelte';
	import type { PageProps } from './$types';
	import { fade } from 'svelte/transition';
	import { replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import BattleMap from '$lib/components/BattleMap.svelte';
	import StageIndex from '$lib/components/stage/StageIndex.svelte';
	import PlacesHome from '$lib/components/stage/PlacesHome.svelte';
	import { STAGE_SITES, BASIS_LABEL, SITE_ALIASES, SITE_SHELVES, STAGE_CATEGORIES, STATUS_LEGEND, categoryOf, eraOf, type StageCategory, type StageSite, type StageSiteId } from '$lib/stage/sites';
	import { reading } from '$lib/reading.svelte';
	import { scenesFor, type StageScene } from '$lib/stage/scenes';
	import { DEFAULT_LAYERS, lightBucket, type CastFactory, type GalleryGroup, type GalleryItem, type GallerySort, type HallLayout, type HallPlan, type Layers, type LightPreset, type StageApi, type StageInset, type View, type FigureControls } from '$lib/stage/build';
	import { STAGE_LOOKS, type StageStyle } from '$lib/stage/post';
	import { QUALITY, STAGE_QUALITIES, type StageQuality } from '$lib/stage/quality';
	import { currentLevel, setLevel, startLevel } from '$lib/level.svelte';
	import type { StageDrive } from '$lib/stage/build';
	import type { ExploreInput, ExploreState } from '$lib/stage/explore';

	const PANEL_KEY = 'stage-panel';

	type StageCanvasComponent = typeof import('$lib/components/stage/StageCanvas.svelte').default;
	type WikiPeekComponent = typeof import('$lib/components/WikiPeek.svelte').default;

	/** The Nature switch carries every living layer of the world at once; the wind has a switch of its own. */
	const NATURE: (keyof Layers)[] = ['nature', 'clouds', 'mist', 'birds', 'water'];

	const SORTS: { id: GallerySort; en: string; ko: string; icon: string }[] = [
		{ id: 'category', en: 'Category', ko: '종류별', icon: 'category' },
		{ id: 'nation', en: 'Nation', ko: '나라별', icon: 'flag' },
		{ id: 'kind', en: 'Relics', ko: '유일품·일반', icon: 'verified' },
		{ id: 'gender', en: 'Gender', ko: '성별', icon: 'wc' },
		{ id: 'tier', en: 'Tier', ko: '유물·소지품·기물', icon: 'workspaces' },
		{ id: 'owner', en: 'Person', ko: '인물별', icon: 'person' },
		{ id: 'truth', en: 'Fact', ko: '사실·창작', icon: 'fact_check' },
		{ id: 'group', en: 'Group', ko: '무리별', icon: 'groups' },
		{ id: 'clan', en: 'Clan', ko: '가문·가계도', icon: 'account_tree' }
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

	/** Every hall's pieces by name, read once: the search finds a figure or a relic in a hall that is not open. */
	let { data }: PageProps = $props();
	const HALL_INDEX = $derived(data.halls);
	const HALL_COUNT = $derived(HALL_INDEX.reduce<Partial<Record<StageSiteId, number>>>((n, x) => ((n[x.site] = (n[x.site] ?? 0) + 1), n), {}));
	const SHELF_OF_PLACES = SITE_SHELVES.find((s) => s.id === 'places')!;
	const HALL_ORDER = ['I', 'II', 'III', 'IV', 'V', 'VI'];
	/** The halls in the museum's own order: the museum court first, then its numbered halls. */
	const HALLS = STAGE_SITES.filter((s) => s.ready && categoryOf(s) === 'things').sort(
		(a, b) => (a.id === 'museum' ? -1 : b.id === 'museum' ? 1 : (HALL_ORDER.indexOf(a.hall?.no ?? 'VI') + 1 || 9) - (HALL_ORDER.indexOf(b.hall?.no ?? 'VI') + 1 || 9))
	);
	/** Every row of every hall, for the search: a row is found by its name and opened with its pieces in view. */
	const ROW_INDEX = $derived.by(() => {
		const rows = new Map<string, { site: StageSiteId; id: string; en: string; ko: string; count: number }>();
		for (const x of HALL_INDEX) {
			const key = `${x.site}|${x.row.id}`;
			const row = rows.get(key);
			if (row) row.count += 1;
			else rows.set(key, { site: x.site, id: x.row.id, en: x.row.en, ko: x.row.ko, count: 1 });
		}
		return [...rows.values()];
	});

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
	/** How hard the stage works is the app's one level ($lib/level): the corner indicator and this page's switch set the same thing. */
	let quality = $derived<StageQuality>(currentLevel());
	let people = $state(true);
	let boats = $state(true);
	let layers = $state<Layers>({ ...DEFAULT_LAYERS });
	/** The open site carries a myth layer, so the Myth switch shows. */
	let hasMyth = $state(false);
	let view = $state('board');
	let scene = $state<string | null>(null);
	/** Simulation scenes play on the real 3D grounds by default; the circular battle board stays as an option. */
	let simMode = $state<'grounds' | 'board'>('grounds');
	let labels = $state(true);
	let busy = $state(true);
	/** The canvas could not start (no WebGL, or the scene broke): say so instead of raising walls forever. */
	let noGl = $state(false);
	let views = $state<View[]>([]);
	/** A figure's studio offers his moves and faces; what he is doing now. */
	let figure = $state<FigureControls | null>(null);
	let move = $state('idle');
	let mood = $state('calm');
	/** Whether the figure has his things in hand (the basket, the flower) or has set them down. */
	let holding = $state(true);
	let dressLevel = $state('full');
	let missing = $state(false);
	/** The one dropdown open in the top bar, if any. */
	let openMenu = $state<'look' | 'sim' | 'groups' | null>(null);
	let groupsEl = $state<HTMLElement | null>(null);
	let lookEl = $state<HTMLElement | null>(null);
	let simEl = $state<HTMLElement | null>(null);
	let Stage = $state<StageCanvasComponent | null>(null);
	/** A film's set brought onto the site (`?set=`). */
	let cast = $state.raw<CastFactory | undefined>(undefined);
	let api: StageApi | null = null;

	/* ---------------------------------------------------------- Explore: walk the stage as one of the hall's figures */

	/** The figure being worn, or null while the stage is only looked at. */
	let exploring = $state<{ id: string; en: string; ko: string } | null>(null);
	let picking = $state(false);
	let pickQ = $state('');
	let wearList = $state.raw<{ id: string; en: string; ko: string }[]>([]);
	let exMode = $state<ExploreState['mode']>('ground');
	let touchy = $state(false);
	/** A film's set that stood before the visitor stepped in, put back on the way out. */
	let castBefore: CastFactory | undefined;
	/** The camera Explore steers; the scene reads it every frame. */
	const drive: StageDrive = { on: false, pos: [0, 0, 0], target: [0, 0, 0], fov: 55 };
	const input: ExploreInput = { keys: new Set(), stick: { x: 0, y: 0 }, yaw: 0, pitch: 0.32, dist: 5.5, jump: false };
	const wearShown = $derived.by(() => {
		const q = pickQ.trim().toLowerCase();
		return q ? wearList.filter((w) => w.en.toLowerCase().includes(q) || w.ko.includes(q) || w.id.includes(q)) : wearList;
	});

	async function openPicker() {
		picking = true;
		pickQ = '';
		if (!wearList.length) {
			const { wearable } = await import('$lib/stage/explore');
			wearList = await wearable();
		}
	}

	async function startExplore(w: { id: string; en: string; ko: string }) {
		picking = false;
		const { exploreCast } = await import('$lib/stage/explore');
		const v = views.find((x) => x.id === view) ?? views[0];
		// begin where the chosen view was looking, with the camera on the same side
		const aim: [number, number] | null = v ? [v.target[0], v.target[2]] : null;
		input.yaw = v ? Math.atan2(v.pos[0] - v.target[0], v.pos[2] - v.target[2]) : 0;
		input.pitch = 0.32;
		input.dist = 5.5;
		input.keys.clear();
		input.stick.x = input.stick.y = 0;
		if (!exploring) castBefore = cast;
		exploring = w;
		exMode = 'ground';
		openMenu = null;
		if (selected) choose(null);
		document.documentElement.classList.add('in-game');
		cast = exploreCast(w.id, input, drive, (b) => aim ?? b.center, (st) => {
			if (st.mode !== exMode) exMode = st.mode;
		});
	}

	function stopExplore() {
		if (!exploring) return;
		exploring = null;
		drive.on = false;
		input.keys.clear();
		cast = castBefore;
		castBefore = undefined;
		document.documentElement.classList.remove('in-game');
		refocus++;
	}

	/** Keys the body listens to; everything else (⌘K, Escape) still reaches the page. */
	const EXPLORE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'AltLeft', 'ControlLeft']);
	function exploreKey(e: KeyboardEvent, down: boolean): boolean {
		if (!exploring || typing(e.target)) return false;
		if (down && e.key === 'Escape') {
			if (picking) picking = false;
			else stopExplore();
			return true;
		}
		if (down && e.code === 'KeyR') {
			input.reset = true;
			return true;
		}
		if (!EXPLORE_KEYS.has(e.code)) return false;
		e.preventDefault();
		if (down) input.keys.add(e.code);
		else input.keys.delete(e.code);
		return true;
	}

	/* the pad over the scene: a mouse drags the camera round; on a touch screen the left half is the stick */
	let lookId: number | null = null;
	let stickId: number | null = null;
	let stickAt = { x: 0, y: 0 };
	let stickKnob = $state({ x: 0, y: 0, on: false, ox: 0, oy: 0 });
	let lastP = { x: 0, y: 0 };
	function padDown(e: PointerEvent) {
		const el = e.currentTarget as HTMLElement;
		el.setPointerCapture(e.pointerId);
		if (e.pointerType === 'touch') touchy = true;
		const r = el.getBoundingClientRect();
		if (e.pointerType === 'touch' && e.clientX - r.left < r.width * 0.45 && stickId == null) {
			stickId = e.pointerId;
			stickAt = { x: e.clientX, y: e.clientY };
			stickKnob = { x: 0, y: 0, on: true, ox: e.clientX - r.left, oy: e.clientY - r.top };
			return;
		}
		lookId = e.pointerId;
		lastP = { x: e.clientX, y: e.clientY };
	}
	function padMove(e: PointerEvent) {
		if (e.pointerId === stickId) {
			const dx = e.clientX - stickAt.x;
			const dy = e.clientY - stickAt.y;
			const l = Math.hypot(dx, dy);
			const k = l > 48 ? 48 / l : 1;
			stickKnob = { ...stickKnob, x: dx * k, y: dy * k };
			input.stick.x = (dx * k) / 48;
			input.stick.y = -(dy * k) / 48;
			// pushed to the rim: a run becomes a sprint
			if (l > 70) input.keys.add('ShiftLeft');
			else input.keys.delete('ShiftLeft');
			return;
		}
		if (e.pointerId !== lookId) return;
		const dx = e.clientX - lastP.x;
		const dy = e.clientY - lastP.y;
		lastP = { x: e.clientX, y: e.clientY };
		input.yaw -= dx * 0.006;
		input.pitch = Math.max(-0.35, Math.min(1.35, input.pitch + dy * 0.005));
	}
	function padUp(e: PointerEvent) {
		if (e.pointerId === stickId) {
			stickId = null;
			input.stick.x = input.stick.y = 0;
			input.keys.delete('ShiftLeft');
			stickKnob = { x: 0, y: 0, on: false, ox: 0, oy: 0 };
		}
		if (e.pointerId === lookId) lookId = null;
	}
	function padWheel(e: WheelEvent) {
		e.preventDefault();
		input.dist = Math.max(1.6, Math.min(60, input.dist * Math.exp(e.deltaY * 0.0012)));
	}
	$effect(() => () => document.documentElement.classList.remove('in-game'));

	/* The last view of each site is kept on this device and shown while its walls rise, so a
	   return visit opens on a picture of the place and the model fades in over it. */
	const POSTERS = 'stage-posters-v1';
	const posterKey = (id: string) => `/__poster/${id}`;
	let poster = $state<string | null>(null);
	const postered = new Set<string>();

	$effect(() => {
		const id = site;
		let url: string | null = null;
		let gone = false;
		poster = null;
		if (!('caches' in window)) return;
		void caches
			.open(POSTERS)
			.then((cache) => cache.match(posterKey(id)))
			.then((kept) => kept?.blob())
			.then((blob) => {
				if (!blob || gone) return;
				url = URL.createObjectURL(blob);
				poster = url;
			})
			.catch(() => undefined);
		return () => {
			gone = true;
			if (url) URL.revokeObjectURL(url);
		};
	});

	$effect(() => {
		const id = site;
		if (busy || missing || !showGrounds || placesHome || playing || postered.has(id) || !('caches' in window)) return;
		// once the walls have finished rising and the camera has come to rest
		const wait = setTimeout(async () => {
			const shot = api?.capture(640);
			if (!shot) return;
			postered.add(id);
			try {
				const bitmap = await createImageBitmap(await (await fetch(shot)).blob());
				const canvas = document.createElement('canvas');
				canvas.width = bitmap.width;
				canvas.height = bitmap.height;
				canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
				const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.7));
				if (blob) await (await caches.open(POSTERS)).put(posterKey(id), new Response(blob, { headers: { 'content-type': 'image/jpeg' } }));
			} catch {
				// no room, or storage refused: the next visit opens on the plain loader
			}
		}, 4500);
		return () => clearTimeout(wait);
	});

	/** The floating site panel: slides in on desktop once the page is up; a closed sheet on phones so the scene keeps the first screen. */
	let panelOpen = $state(false);
	/** What the panel shows: the index of the whole stage, or the open hall's rows and pieces. Follows the open site. */
	let page = $state<StageCategory | 'hall'>('places');
	/** The hall rows the visitor has unfolded, by hall, sort and row. */
	let openRows = $state<string[]>([]);
	/** A row named by the search (or tapped before its hall stands), brought into view once the hall is built. */
	let linkedRow: { site: StageSiteId; row: string } | null = null;
	let sideBody = $state<HTMLElement | null>(null);
	/** The Places home is up: the map of model towns over the whole stage. */
	let placesHome = $state(false);

	/** Gallery sites: the exhibits, how they line up, and the one brought forward. */
	let items = $state.raw<GalleryItem[]>([]);
	let sort = $state<GallerySort>('category');
	/** A hall stands on terraces (stairs) or as a museum of rooms on one floor. */
	let layout = $state<HallLayout>('stairs');
	/** The hall from above as it stands, for the guide's minimap. */
	let plan = $state.raw<HallPlan | null>(null);
	/** The guide in the corner: minimap and list, folded down to a button when closed. */
	let guideOpen = $state(true);
	/** Only the one-of-a-kind pieces stand: the named people of the dress hall, the single relics of the crown hall. */
	let only = $state(false);
	/** The figures of the dress hall stand in their signature poses: Gyebek's reversed sword, Gesomun's two blades, the Furies together. */
	let poses = $state(false);
	/** Every sword in its scabbard, or drawn and stood beside it. */
	let sheathed = $state(false);
	/** The wiki groups the open hall's people belong to, and the ones chosen to stand whole under the sort by group. */
	let hallGroups = $state<GalleryGroup[]>([]);
	let pickedGroups = $state<string[]>([]);
	function toggleGroup(id: string) {
		choose(null);
		pickedGroups = pickedGroups.includes(id) ? pickedGroups.filter((x) => x !== id) : [...pickedGroups, id];
	}
	/** The open hall has swords with scabbards, so the toggle has something to show. */
	let hasSheaths = $state(false);
	/** The figures stand each at their own height (Sunduk at 1.57 m, Mujangsung at 2.5 m), not all at one. */
	let heights = $state(false);
	/** The open hall's figures differ in height, so the toggle has something to show. */
	let hasHeights = $state(false);
	/** The hall whose starting sort and filter have been applied, so a rebuild of it does not undo the visitor's choice. */
	let startedFor: string | null = null;
	/** How the open hall stands when opened, so the link carries only what the visitor changed. */
	let hallStart = $state.raw<{ sort: GallerySort; only: boolean } | null>(null);
	/** Sort, filter and poses named in the link (`?sort=nation&only=0&poses=1`), applied once the hall stands. */
	let linkedHall: { sort?: string; only?: boolean; poses?: boolean; heights?: boolean; sheathed?: boolean; groups?: string[]; layout?: HallLayout } = {};
	/** The sorts the open hall offers: a hall of dress adds one by gender. */
	let offered = $state.raw<GallerySort[]>(['category', 'nation', 'kind']);
	let selected = $state<string | null>(null);
	/** The card keeps its last exhibit while it sinks away, so the words never blank mid-move. */
	let shown = $state.raw<GalleryItem | null>(null);
	/** The card's longer notes (what to look for, the chronicle, the board), folded away until asked for. */
	let more = $state(false);
	/** Bumped when the camera pill already chosen is clicked again, so the camera flies back to it. */
	let refocus = $state(0);
	/** An exhibit named in the link (or found in another hall by the search), picked once its hall is built. */
	let linkedItem: string | null = null;
	/** Phones get the panel and the card as bottom sheets. */
	let narrow = $state(false);
	let viewW = $state(0);
	let viewH = $state(0);
	let sideW = $state(0);
	let sideH = $state(0);
	let cardW = $state(0);
	let cardH = $state(0);
	let barH = $state(0);
	let barEl = $state<HTMLElement | null>(null);

	/* ---------------------------------------------------------- the one search */

	const CATEGORY_OF_HIT: Record<StageCategory, string> = { places: 'Places', things: 'Halls', culture: 'Culture' };
	const HIT_GROUP_KO: Record<string, string> = { Places: '장소', Halls: '전시관', Culture: '문화', Rows: '전시 줄', 'In the halls': '다른 전시관', 'Battles here': '이곳의 전투', Cameras: '시점' };
	type Hit = { key: string; group: string; icon: string; en: string; ko: string; sub?: string; go: () => void };
	let q = $state('');
	let hitAt = $state(0);
	let searchEl = $state<HTMLInputElement | null>(null);

	let ko = $derived(reading.lang === 'ko');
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
	let walk = $derived(items.filter((x) => (!only || x.unique) && x.rank[sort] >= 0).sort((a, b) => a.rank[sort] - b.rank[sort]));
	/** The hall's word for its one-of-a-kind pieces, for the filter. */
	let uniqueMark = $derived(items.find((x) => x.unique)?.mark ?? null);
	/** The open hall shelves its pieces as relics, items and objects. */
	let tiered = $derived(items.some((x) => x.tier));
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
	/* ---------------------------------------------------------- the piece's wiki page */

	/** The wiki page of the piece brought forward, which comes up from the right in place of the card (loaded only then). */
	let wikiFor = $state<string | null>(null);
	/** The visitor folded the page away to read the hall's own card. */
	let wikiFolded = $state(false);
	let wikiExpanded = $state(false);
	let WikiPeekC = $state<WikiPeekComponent | null>(null);
	let hallWiki: typeof import('$lib/hallWiki') | null = null;
	$effect(() => {
		const id = selected;
		const s = site;
		if (!id || !gallery) {
			wikiFor = null;
			wikiExpanded = false;
			return;
		}
		void (async () => {
			hallWiki ??= await import('$lib/hallWiki');
			WikiPeekC ??= (await import('$lib/components/WikiPeek.svelte')).default;
			if (untrack(() => selected) === id) wikiFor = hallWiki.wikiIdForExhibit(s, id);
		})();
	});
	/** The page is up beside the piece. */
	let wikiShown = $derived(!!wikiFor && !wikiFolded && !!WikiPeekC);

	/** The card is up: it takes the panel's place on the right (or at the foot, on a phone). */
	let carding = $derived(gallery && !!selected);
	/** The panel stands aside while the card is up. */
	let sideShown = $derived(panelOpen && !carding);
	/** The part of the canvas the floating panels cover: the lens centres the scene in what is left. */
	let inset = $derived.by<StageInset>(() => {
		if (!viewW || !viewH) return { right: 0, bottom: 0 };
		const top = barEl ? (barEl.offsetTop + barH + 8) / viewH : 0;
		if (narrow) {
			const h = carding && wikiShown ? viewH * 0.54 : carding ? cardH : sideShown ? sideH : 0;
			return { right: 0, bottom: h ? (h + 10) / viewH : 0, top };
		}
		// the wiki page is min(32rem, 44vw) wide, standing 0.85rem in from the edge
		const w = carding && wikiShown ? Math.min(32 * 16, viewW * 0.44) + 4 : carding ? cardW : sideShown ? sideW : 0;
		return { right: w ? (w + 16) / viewW : 0, bottom: 0, top };
	});

	/** Everything the search can reach, best first: this hall's pieces, sites, pieces in other halls, battles, cameras. */
	let hits = $derived.by((): Hit[] => {
		const t = q.trim().toLowerCase();
		if (!t) return [];
		const rank = (en: string, ko: string) => {
			const e = en.toLowerCase();
			const k = ko.toLowerCase();
			if (e.startsWith(t) || k.startsWith(t)) return 0;
			if (e.split(/[\s·,'’()&-]+/).some((w) => w.startsWith(t))) return 1;
			if (e.includes(t) || k.includes(t)) return 2;
			return -1;
		};
		const take = <T extends { en: string; ko: string }>(list: T[], n: number) =>
			list
				.map((x) => ({ x, r: rank(x.en, x.ko) }))
				.filter((y) => y.r >= 0)
				.sort((a, b) => a.r - b.r)
				.slice(0, n)
				.map((y) => y.x);
		const out: Hit[] = [];
		const here = gallery ? current.en : '';
		for (const x of take(items, 8))
			out.push({ key: `i:${x.id}`, group: here, icon: 'center_focus_strong', en: x.en, ko: x.ko, sub: x.category.en, go: () => findItem(x) });
		const CAT_ORDER: StageCategory[] = ['places', 'things', 'culture'];
		for (const s of take(STAGE_SITES.filter((s) => s.ready && s.id !== site), 8).sort((a, b) => CAT_ORDER.indexOf(categoryOf(a)) - CAT_ORDER.indexOf(categoryOf(b))))
			out.push({ key: `s:${s.id}`, group: CATEGORY_OF_HIT[categoryOf(s)], icon: STAGE_CATEGORIES.find((c) => c.id === categoryOf(s))?.icon ?? 'castle', en: s.en, ko: s.ko, sub: s.years, go: () => pick(s) });
		for (const r of take(ROW_INDEX, 6)) {
			const hall = STAGE_SITES.find((s) => s.id === r.site);
			if (hall) out.push({ key: `r:${r.site}:${r.id}`, group: 'Rows', icon: 'view_agenda', en: r.en, ko: r.ko, sub: `${hall.hall?.en ?? hall.en} · ${r.count}`, go: () => openRow(hall, r.id) });
		}
		for (const x of take(HALL_INDEX.filter((x) => x.site !== site || !gallery), 12)) {
			const hall = STAGE_SITES.find((s) => s.id === x.site);
			if (hall) out.push({ key: `h:${x.site}:${x.id}`, group: 'In the halls', icon: 'museum', en: x.en, ko: x.ko, sub: `${hall.hall?.en ?? hall.en} · ${x.row.en}`, go: () => openIn(hall, x.id) });
		}
		for (const s of take(scenes, 4)) out.push({ key: `b:${s.id}`, group: 'Battles here', icon: 'swords', en: s.en, ko: s.ko, go: () => play(s) });
		for (const v of take(
			// a hall's row cameras are already found as its rows
			views.filter((v) => v.en && !out.some((h) => h.en === v.en)),
			4
		))
			out.push({ key: `v:${v.id}`, group: 'Cameras', icon: viewIcon(v.id), en: v.en, ko: v.ko || '', go: () => pickView(v.id) });
		return out;
	});

	$effect(() => {
		void hits;
		hitAt = 0;
	});

	function runHit(h: Hit | undefined) {
		if (!h) return;
		h.go();
		q = '';
		searchEl?.blur();
		// a phone's sheet gets out of the way of what was found
		if (narrow) panelOpen = false;
	}

	function onSearchKey(e: KeyboardEvent) {
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			if (!hits.length) return;
			hitAt = (hitAt + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
			void tick().then(() => document.getElementById(`hit-${hitAt}`)?.scrollIntoView({ block: 'nearest' }));
		} else if (e.key === 'Enter') {
			e.preventDefault();
			runHit(hits[hitAt]);
		} else if (e.key === 'Escape') {
			e.stopPropagation();
			if (q) q = '';
			else searchEl?.blur();
			e.preventDefault();
		}
	}

	/** Bring forward a piece of the open hall, letting the common pieces stand again if the filter hid it. */
	function findItem(x: GalleryItem) {
		if (only && !x.unique) only = false;
		// a piece that sits the current sort out (a thing with no owner, under the sort by person) is found under the hall's first sort
		if (x.rank[sort] < 0) sort = offered[0] ?? 'category';
		choose(x.id);
	}

	/** Open another hall and bring one of its pieces forward once it stands. */
	function openIn(hall: StageSite, id: string) {
		if (hall.id === site) {
			const x = items.find((i) => i.id === id);
			if (x) findItem(x);
			return;
		}
		linkedItem = id;
		pick(hall);
	}

	/* ---------------------------------------------------------- actions */

	// a gallery or a figure's studio has no townsfolk, boats or lanterns to switch: it shows the wind and nothing else
	let toggles = $derived(
		gallery || current.studio
			? [
					...(gallery && items.some((x) => x.posed)
						? [{ id: 'poses', en: 'Poses', icon: 'accessibility_new', on: poses, title: 'Signature poses: each figure as it is known, and the groups that stand together', flip: () => (poses = !poses) }]
						: []),
					...(gallery && hasSheaths
						? [{ id: 'sheaths', en: 'Sheaths', icon: 'swords', on: sheathed, title: sheathed ? 'Every sword in its scabbard' : 'Each sword drawn, its scabbard beside it; turn on to sheathe them', flip: () => (sheathed = !sheathed) }]
						: []),
					...(gallery && hasHeights
						? [{ id: 'heights', en: 'Heights', icon: 'height', on: heights, title: heights ? 'Each figure at its own height: Sunduk 1.57 m, the Furies 2 m, Mujangsung 2.5 m' : 'Every figure at one height; turn on to stand each at its own', flip: () => (heights = !heights) }]
						: []),
					{ id: 'wind', en: 'Wind', icon: 'air', on: layers.wind, title: current.studio ? 'A gentle wind in the sash, the hem and the loose hair' : site === 'flowers' ? 'Gusts across the hall: stems lean, heads nod, petals flutter' : 'A gentle wind in the feathers, ribbons, spangles and silk', flip: () => (layers = { ...layers, wind: !layers.wind }) },
					...(site === 'flowers'
						? [{ id: 'effects', en: 'Effects', icon: 'local_fire_department', on: layers.effects, title: 'Each flower’s fire, smoke, mist, blood, tears, sparks and glints', flip: () => (layers = { ...layers, effects: !layers.effects }) }]
						: [])
				]
			: [
					{ id: 'labels', en: 'Labels', icon: 'label', on: labels, title: 'Place names: click one to fly to it', flip: () => (labels = !labels) },
					{ id: 'people', en: 'People', icon: 'groups', on: people, title: 'Commoners in undyed white, rank cloth by kingdom', flip: () => (people = !people) },
					{ id: 'boats', en: 'Boats', icon: 'sailing', on: boats, title: 'Kingdom sails, no emblems', flip: () => (boats = !boats) },
					{ id: 'nature', en: 'Nature', icon: 'forest', on: nature, title: 'Trees, grass, clouds, mist, birds and ripples', flip: () => setNature(!nature) },
					{ id: 'wind', en: 'Wind', icon: 'air', on: layers.wind, title: 'Wind in the trees, grass, banners and clouds', flip: () => (layers = { ...layers, wind: !layers.wind }) },
					{ id: 'lamps', en: 'Lamps', icon: 'emoji_objects', on: layers.lamps, title: 'Lanterns and lamp light', flip: () => (layers = { ...layers, lamps: !layers.lamps }) },
					...(hasMyth
						? [{ id: 'myth', en: 'Myth', icon: 'auto_awesome', on: layers.myth, title: layers.myth ? 'The myth over the place: its gods and spirits as the story tells them. Turn off for the place alone' : 'The place alone; turn on for its myth', flip: () => (layers = { ...layers, myth: !layers.myth }) }]
						: [])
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
		if (next) {
			if (next.id !== shown?.id) more = false;
			shown = next;
		}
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

	const LAYOUTS: { id: HallLayout; en: string; icon: string; title: string }[] = [
		{ id: 'stairs', en: 'Stairs', icon: 'stairs', title: 'One row to a terrace, each seen over the one in front · 계단' },
		{ id: 'museum', en: 'Museum', icon: 'grid_view', title: 'All on one open floor, each group in a section of its own · 전시실' }
	];

	/** Terraces or rooms: the picked piece is set down first, since everything is about to move. */
	function pickLayout(id: HallLayout) {
		if (id === layout) return;
		choose(null);
		layout = id;
	}

	/** The guide's minimap: the hall's floor in SVG units, a little margin round it. */
	let mapBox = $derived.by(() => {
		if (!plan) return null;
		const m = 1.2;
		return { x: plan.bounds.x - m, y: plan.bounds.z - m, w: plan.bounds.w + m * 2, h: plan.bounds.d + m * 2 };
	});
	/** Each room of the plan with its pieces, for the guide's list. */
	let guideRooms = $derived.by(() => {
		if (!plan) return [];
		const byId = new Map(items.map((x) => [x.id, x]));
		return plan.rooms.map((r) => ({ ...r, list: r.ids.map((id) => byId.get(id)).filter((x): x is GalleryItem => !!x) }));
	});

	/** The open hall has pieces to list (the museum's court is only doors to the halls). */
	let hallPaged = $derived(gallery && (items.length > 0 || !!HALL_COUNT[site]));
	type HallRow = { key: string; en: string; ko: string; count: number; view: string | null; list: { id: string; en: string; ko: string; color: string }[] };
	/** The rows of the open hall: as it stands once built (they follow the sort), else from the index while its walls rise. */
	let hallRows = $derived.by((): HallRow[] => {
		if (plan && items.length) {
			// a long row the hall splits in two ("Helmets · 2") is one row in the list, flying to its first part
			const rows: HallRow[] = [];
			for (const r of guideRooms) {
				const en = r.en.replace(/ · \d+$/, '');
				const list = r.list.map((x) => ({ id: x.id, en: x.en, ko: x.ko, color: x.nation.color }));
				const same = rows.find((x) => x.en === en);
				if (same) {
					same.count += r.count;
					same.list.push(...list);
				} else rows.push({ key: r.view, en, ko: r.ko.replace(/ · \d+$/, ''), count: r.count, view: r.view, list });
			}
			return rows;
		}
		const rows = new Map<string, HallRow & { at: number }>();
		for (const x of HALL_INDEX) {
			if (x.site !== site) continue;
			let row = rows.get(x.row.id);
			if (!row) rows.set(x.row.id, (row = { key: x.row.id, en: x.row.en, ko: x.row.ko, count: 0, view: null, list: [], at: x.row.at }));
			row.count += 1;
			row.list.push({ id: x.id, en: x.en, ko: x.ko, color: x.color });
		}
		return [...rows.values()].sort((a, b) => a.at - b.at);
	});
	const rowKey = (key: string) => `${site}|${plan && items.length ? sort : 'index'}|${key}`;
	function rowOpen(r: HallRow) {
		return openRows.includes(rowKey(r.key)) || (!!selected && r.list.some((x) => x.id === selected));
	}
	/** A row's head: unfold it and fly to it, or fold it away. */
	function toggleRow(r: HallRow) {
		const k = rowKey(r.key);
		if (rowOpen(r)) {
			openRows = openRows.filter((x) => x !== k);
			if (selected && r.list.some((x) => x.id === selected)) choose(null);
			return;
		}
		openRows = [...openRows, k];
		if (r.view) pickView(r.view);
		else linkedRow = { site, row: r.key };
	}
	/** A piece in the panel's list: brought forward now, or once its hall stands. */
	function pickPiece(id: string) {
		const x = items.find((i) => i.id === id);
		if (x) findItem(x);
		else linkedItem = id;
	}
	/** Open a hall at one of its rows (the category it names), its pieces in view. */
	function openRow(hall: StageSite, row: string) {
		linkedRow = { site: hall.id, row };
		page = 'hall';
		if (hall.id !== site) return pick(hall);
		applyRow();
	}
	/** Fly to the row the search asked for, once the hall stands under the sort that names it. */
	function applyRow() {
		if (!linkedRow || linkedRow.site !== site || !plan || !items.length) return;
		const want = linkedRow.row;
		if (sort !== 'category' && offered.includes('category')) {
			pickSort('category');
			return;
		}
		linkedRow = null;
		const room = plan.rooms.find((r) => r.ids.some((id) => items.find((x) => x.id === id)?.category.id === want));
		if (!room) return;
		choose(null);
		openRows = [...openRows, rowKey(room.view)];
		if (view === room.view) refocus += 1;
		else view = room.view;
	}

	/** A new sort sets the picked piece down first: its row is about to move under it. */
	function pickSort(id: GallerySort) {
		if (id === sort) return;
		choose(null);
		sort = id;
		// a family tree is drawn on one open floor, and the groups are too many for the terraces
		if ((id === 'clan' || id === 'group') && layout !== 'museum') layout = 'museum';
	}

	function statusOf(item: GalleryItem) {
		return STATUS_LEGEND.find((s) => s.id === item.status)?.en ?? item.status;
	}

	/** The search lives at the head of the panel: open it, and put the caret there. */
	async function openSearch() {
		if (!panelOpen) setPanel(true);
		await tick();
		searchEl?.focus({ preventScroll: true });
		searchEl?.select();
	}

	function setPanel(open: boolean) {
		panelOpen = open;
		if (!narrow) localStorage.setItem(PANEL_KEY, open ? '1' : '0');
	}

	function typing(el: EventTarget | null) {
		return el instanceof HTMLElement && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
	}

	function onKey(e: KeyboardEvent) {
		if (exploreKey(e, true)) return;
		// ⌘K or / goes to the search from anywhere on the stage
		if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing(e.target))) {
			e.preventDefault();
			void openSearch();
			return;
		}
		if (e.key === 'Escape') {
			if (openMenu) openMenu = null;
			else if (selected) choose(null);
			return;
		}
		if (!selected || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
		if (typing(e.target)) return;
		e.preventDefault();
		step(e.key === 'ArrowRight' ? 1 : -1);
	}

	function pickLook(id: StageStyle) {
		style = id;
		openMenu = null;
	}

	function pickQuality(id: StageQuality) {
		setLevel(id);
	}

	function toggleMenu(id: 'look' | 'sim' | 'groups') {
		openMenu = openMenu === id ? null : id;
	}

	function closeMenus(e: PointerEvent) {
		const el = openMenu === 'look' ? lookEl : openMenu === 'sim' ? simEl : openMenu === 'groups' ? groupsEl : null;
		if (el && !el.contains(e.target as Node)) openMenu = null;
	}

	function writeUrl(nextScene: string | null) {
		let qs = nextScene ? `site=${site}&scene=${nextScene}` : `site=${site}`;
		if (!nextScene && year !== defaultYear(current)) qs += `&year=${year}`;
		if (!nextScene && view && view !== 'board') qs += `&view=${view}`;
		if (!nextScene && gallery && hallStart) {
			if (sort !== hallStart.sort) qs += `&sort=${sort}`;
			if (only !== hallStart.only) qs += `&only=${only ? 1 : 0}`;
			if (poses) qs += '&poses=1';
			if (heights) qs += '&heights=1';
			if (sheathed) qs += '&sheathed=1';
			if (sort === 'group' && pickedGroups.length) qs += `&groups=${pickedGroups.join(',')}`;
			if (layout !== 'stairs') qs += `&layout=${layout}`;
		}
		replaceState(resolve(`/stage?${qs}`), {});
	}

	// the hall's sort, filter and poses ride in the link, so it opens again as it was left
	$effect(() => {
		void [sort, only, poses, heights, sheathed, layout, pickedGroups];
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
		page = s.flag === 'gallery' && s.id !== 'museum' ? 'hall' : categoryOf(s);
		year = defaultYear(s);
		view = 'board';
		scene = null;
		simMode = 'grounds';
		hour = HOUR_OF[s.light ?? 'day'];
		selected = null;
	}

	/** A row of the index: the hall already open goes back to its own page; anything else opens. */
	function openSite(s: StageSite) {
		if (s.id === site && hallPaged) page = 'hall';
		else pick(s);
	}

	/** A door in the scene (a museum hall, a city on the map) opens its site. */
	function go(id: string) {
		const s = STAGE_SITES.find((x) => x.id === id);
		if (s) pick(s);
	}

	function pick(s: StageSite) {
		placesHome = false;
		if (s.id === site) return;
		show(s);
		writeUrl(null);
		// a phone's sheet gets out of the way of the site it just opened
		if (narrow) panelOpen = false;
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

	/** The place with nobody in it, flat colour and an ink edge, for a still to paint over. */
	function savePlate() {
		const url = api?.capture(2400, { plate: true });
		if (!url) return;
		const a = document.createElement('a');
		a.href = url;
		a.download = `plate-${site}-${view}.png`;
		a.click();
	}

	onMount(() => {
		// a page mounts before the layout around it: read the level now, so the first site is built at it
		startLevel();
		const phone = window.matchMedia('(max-width: 860px)');
		const onPhone = () => {
			narrow = phone.matches;
			panelOpen = narrow ? false : localStorage.getItem(PANEL_KEY) !== '0';
		};
		onPhone();
		phone.addEventListener('change', onPhone);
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
				poses: params.has('poses') ? params.get('poses') !== '0' : undefined,
				heights: params.has('heights') ? params.get('heights') !== '0' : undefined,
				sheathed: params.has('sheathed') ? params.get('sheathed') !== '0' : undefined,
				groups: params.get('groups')?.split(',').filter(Boolean),
				layout: params.get('layout') === 'museum' ? 'museum' : params.get('layout') === 'stairs' ? 'stairs' : undefined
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
			const lk = params.get('style');
			if (lk && STAGE_LOOKS.some((x) => x.id === lk)) style = lk as StageStyle;
			const opening = { id: site, year, hour };
			// the site's own builder, fetched alongside the canvas so neither waits for the other
			void import('$lib/stage/build').then((m) => m.loadBuilder(opening.id));
			void import('$lib/stage/build/groundPool').then((m) => {
				m.warmGroundPool();
				m.prepareGround(opening.id, { year: opening.year, light: lightBucket(opening.hour), detail: QUALITY[quality].build });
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

<svelte:window onpointerdown={closeMenus} onkeydown={onKey} onkeyup={(e) => exploreKey(e, false)} onblur={() => input.keys.clear()} />

<main class={['stage', { 'side-open': sideShown && !exploring, carding, exploring: !!exploring }]} bind:clientWidth={viewW} bind:clientHeight={viewH}>
	<section class={['view', { playing: onBoard }]} aria-label={playing ? `${playing.en}${onBoard ? ' · board' : ' · stage'}` : '3D grounds'}>
		{#if onBoard && playing}
			<div class="board-wrap">
				<BattleMap block={{ kind: 'battle', battle: playing.id, full: true }} fit />
			</div>
		{:else if Stage && !placesHome}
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
				{layout}
				{only}
				{poses}
				{heights}
				{sheathed}
				groups={pickedGroups}
				{selected}
				{inset}
				{cast}
				{drive}
				onselect={choose}
				onbusy={(b) => (busy = b)}
				onbuilt={(info) => {
					views = info?.views ?? [];
					if (info?.figure !== figure) {
						figure = info?.figure ?? null;
						move = figure?.moves[0]?.id ?? 'idle';
						mood = figure?.faces[0]?.id ?? 'calm';
						holding = figure?.carry?.holding ?? true;
						dressLevel = figure?.dress?.level ?? 'full';
					}
					items = info?.gallery?.items ?? [];
					plan = info?.gallery?.plan ?? null;
					hasHeights = !!info?.gallery?.heights;
					hasSheaths = !!info?.gallery?.sheaths;
					hasMyth = !!info?.myth;
					hallGroups = info?.gallery?.groups ?? [];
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
							if (linkedHall.heights != null) heights = linkedHall.heights;
							if (linkedHall.sheathed != null) sheathed = linkedHall.sheathed;
							pickedGroups = (linkedHall.groups ?? []).filter((g) => info?.gallery?.groups?.some((x) => x.id === g));
							if ((sort === 'clan' || sort === 'group') && !linkedHall.layout) layout = 'museum';
							if (linkedHall.layout) layout = linkedHall.layout;
							linkedHall = {};
						} else if (!next.includes(sort)) sort = start?.sort ?? 'category';
						if (!start) hallStart = null;
					});
					missing = !info;
					if (selected && !items.some((x) => x.id === selected && (!only || x.unique))) selected = null;
					// a link to one exhibit (?item=, or a search hit in another hall) brings it forward once the hall stands
					const linked = linkedItem && info?.gallery?.items.find((x) => x.id === linkedItem);
					if (linked) {
						linkedItem = null;
						if (only && !linked.unique) only = false;
						if (linked.rank[sort] < 0) sort = next[0] ?? 'category';
						selected = linked.id;
						shown = linked;
						more = false;
					}
					if (playing) preferGroundCamera();
					if (linkedRow) untrack(() => void tick().then(applyRow));
				}}
				onapi={(a) => (api = a)}
				ongo={go}
				onfail={() => (noGl = true)}
			/>
		{/if}

		{#if exploring && showGrounds && !placesHome}
			<!-- the pad over the scene: drag to look, scroll to come closer; on touch, the left half steers -->
			<div class="explore-pad" role="application" aria-label="Explore: move with W A S D, jump or climb with Space" onpointerdown={padDown} onpointermove={padMove} onpointerup={padUp} onpointercancel={padUp} onwheel={padWheel}>
				{#if stickKnob.on}
					<span class="stick" style:left="{stickKnob.ox}px" style:top="{stickKnob.oy}px" aria-hidden="true"><i style:translate="{stickKnob.x}px {stickKnob.y}px"></i></span>
				{/if}
			</div>
			<div class="explore-hud">
				<button type="button" class="explore-exit" onclick={stopExplore} title="Leave (Esc)">
					<span class="material-symbols-outlined" aria-hidden="true">close</span>{reading.lang === 'ko' ? '나가기' : 'Leave'}
				</button>
				<button type="button" class="explore-who" onclick={openPicker} title={reading.lang === 'ko' ? '다른 인물' : 'Wear someone else'}>
					<span class="material-symbols-outlined" aria-hidden="true">checkroom</span>{reading.lang === 'ko' ? exploring.ko : exploring.en}
				</button>
				{#if exMode === 'climb'}<span class="explore-mode">{reading.lang === 'ko' ? '오르는 중' : 'Climbing'}</span>{/if}
				{#if exMode === 'swim'}<span class="explore-mode">{reading.lang === 'ko' ? '헤엄' : 'Swimming'}</span>{/if}
			</div>
			{#if !touchy}
				<p class="explore-keys">
					<b>W A S D</b> move · <b>Shift</b> sprint · <b>Space</b> jump · push into a wall to climb · drag to look · scroll to zoom · <b>R</b> back to start
				</p>
			{:else}
				<button type="button" class="explore-jump" aria-label="Jump" onpointerdown={(e) => { e.stopPropagation(); input.jump = true; }}>
					<span class="material-symbols-outlined" aria-hidden="true">arrow_upward</span>
				</button>
			{/if}
		{/if}

		{#if showGrounds && !placesHome && !exploring && !playing && views.length}
			<button type="button" class="explore-fab" onclick={openPicker} title={reading.lang === 'ko' ? '인물이 되어 걸어 보기' : 'Walk this place as one of the cast'}>
				<span class="material-symbols-outlined" aria-hidden="true">directions_run</span>{reading.lang === 'ko' ? '탐험' : 'Explore'}
			</button>
		{/if}

		{#if picking}
			<div class="explore-pick glass" role="dialog" aria-label="Who to explore as">
				<header>
					<b>{reading.lang === 'ko' ? '누구로 걸을까요?' : 'Explore as…'}</b>
					<button type="button" onclick={() => (picking = false)} aria-label="Close"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
				</header>
				<input type="search" bind:value={pickQ} placeholder={reading.lang === 'ko' ? '이름 찾기' : 'Find a name'} />
				<ul>
					{#each wearShown as w (w.id)}
						<li>
							<button type="button" onclick={() => startExplore(w)} class={{ on: exploring?.id === w.id }}>
								<span class="ko">{w.ko}</span><span class="en">{w.en}</span>
							</button>
						</li>
					{:else}
						<li class="none">{wearList.length ? (reading.lang === 'ko' ? '없음' : 'No one by that name') : reading.lang === 'ko' ? '옷장을 여는 중…' : 'Opening the wardrobe…'}</li>
					{/each}
				</ul>
			</div>
		{/if}

		{#if placesHome}
			<PlacesHome {site} year={mapYear} ko={reading.lang === 'ko'} groups={SHELF_OF_PLACES.groups} onpick={pick} onclose={() => (placesHome = false)} />
		{/if}

		{#if poster && showGrounds && !placesHome && !noGl && (busy || !Stage)}
			<img class="poster" src={poster} alt="" out:fade={{ duration: 520 }} />
		{/if}

		{#if showGrounds && !placesHome && noGl}
			<p class="busy no-gl">
				{reading.lang === 'ko'
					? '이 브라우저에서는 3D를 그릴 수 없습니다. 하드웨어 가속을 켜거나 다른 브라우저로 열어 주세요.'
					: 'This browser cannot draw 3D here. Turn on hardware acceleration, or open the page in another browser.'}
			</p>
		{:else if showGrounds && !placesHome && (busy || !Stage)}
			<p class="busy"><span class="spinner" aria-hidden="true"></span>Raising the walls…</p>
		{:else if showGrounds && missing}
			<p class="busy">This site is still being rebuilt.</p>
		{/if}
	</section>

	<!-- ———————————————————————————— the top bar ———————————————————————————— -->

	<div class="bar top" bind:this={barEl} bind:clientHeight={barH}>
		<div class="group">
			{#if current.eras.length > 1}
				<div class="pill seg eras" role="group" aria-label="Era">
					{#each current.eras as e (e.year)}
						<button type="button" class={{ on: !playing && eraOf(current, year).year === e.year }} aria-pressed={!playing && eraOf(current, year).year === e.year} title={e.ko} onclick={() => pickEra(e.year)}>{e.en}</button>
					{/each}
				</div>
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
						<span class="lbl">{playing ? playing.en : 'Battles'}</span>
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

		<div class="group">
			{#if showGrounds}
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

				<div class="pill seg show" role="group" aria-label="Show">
					{#each toggles as t (t.id)}
						<button type="button" class={{ on: t.on }} aria-pressed={t.on} title={t.title} onclick={t.flip}>
							<span class="material-symbols-outlined" aria-hidden="true">{t.icon}</span>
							<span class="lbl">{t.en}</span>
						</button>
					{/each}
				</div>

				<div class="look" bind:this={lookEl}>
					<button type="button" class="pill pick" aria-haspopup="listbox" aria-expanded={openMenu === 'look'} onclick={() => toggleMenu('look')} title={`${look.en} · quality ${quality}`}>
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
							<p class="menu-label">Quality</p>
							<div class="menu-quality" role="group" aria-label="Quality">
								{#each STAGE_QUALITIES as qq (qq.id)}
									<button type="button" class={{ on: quality === qq.id }} aria-pressed={quality === qq.id} title={qq.ko} onclick={() => pickQuality(qq.id)}>
										{qq.en}
									</button>
								{/each}
							</div>
						</div>
					{/if}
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
				<button
					type="button"
					class="pill round"
					onclick={savePlate}
					disabled={busy || missing}
					aria-label="Save background plate"
					title="Save a background plate: the place empty, flat colour and ink line, for a still to paint over"
				>
					<span class="material-symbols-outlined" aria-hidden="true">architecture</span>
				</button>
			{/if}
			{#if !panelOpen}
				<button type="button" class="pill panel-toggle" aria-expanded="false" aria-controls="stage-side" onclick={openSearch} title="Every hall, place and piece (/ or ⌘K)">
					<span class="material-symbols-outlined" aria-hidden="true">search</span>
					<span class="lbl">{ko ? '찾기' : 'Find'}</span>
				</button>
			{/if}
		</div>
	</div>

	<!-- ———————————————————————————— cameras ———————————————————————————— -->

	{#if showGrounds && figure}
		<div class="bar direct">
			<div class="pill seg moves" role="group" aria-label="Moves">
				{#each figure.moves as m (m.id)}
					<button type="button" class={{ on: move === m.id }} onclick={() => ((move = m.id), figure?.play(m.id))} title={m.ko}>{m.en}</button>
				{/each}
				{#if figure.carry}
					<span class="sep" aria-hidden="true"></span>
					<button
						type="button"
						class={{ on: !holding }}
						aria-pressed={!holding}
						onclick={() => ((holding = !holding), figure?.carry?.set(holding))}
						title={holding ? '내려놓기 · Put the basket and the flower down, and move with both hands free' : '들기 · Take the basket and the flower up again'}
						>{holding ? 'Set down' : 'Pick up'}</button
					>
				{/if}
			</div>
			<div class="pill seg moves" role="group" aria-label="Faces">
				{#each figure.faces as f (f.id)}
					<button type="button" class={{ on: mood === f.id }} onclick={() => ((mood = f.id), figure?.feel(f.id))} title={f.ko}>{f.en}</button>
				{/each}
				{#if figure.dress}
					<span class="sep" aria-hidden="true"></span>
					{#each figure.dress.levels as d (d.id)}
						<button
							type="button"
							class={{ on: dressLevel === d.id }}
							aria-pressed={dressLevel === d.id}
							onclick={() => ((dressLevel = d.id), figure?.dress?.set(d.id))}
							title={`${d.ko} · ${d.en}`}>{d.en}</button
						>
					{/each}
				{/if}
			</div>
		</div>
	{/if}

	{#if showGrounds && !gallery && views.length}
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

	<!-- ———————————————————————————— the floating site panel ———————————————————————————— -->

	<aside
		id="stage-side"
		class={['side', 'glass', { open: sideShown }]}
		aria-label="Index of the stage"
		aria-hidden={sideShown ? undefined : 'true'}
		inert={!sideShown}
		bind:clientWidth={sideW}
		bind:clientHeight={sideH}
	>
		<header class="side-head">
			<label class="find" title="Search every hall, place and piece (/ or ⌘K)">
				<span class="material-symbols-outlined" aria-hidden="true">search</span>
				<input
					bind:this={searchEl}
					type="search"
					placeholder={ko ? '전시관·장소·유물 찾기' : 'Find a hall, place or piece'}
					autocomplete="off"
					spellcheck="false"
					enterkeyhint="go"
					role="combobox"
					aria-expanded={!!q.trim() && hits.length > 0}
					aria-controls="stage-hits"
					aria-activedescendant={q.trim() && hits.length ? `hit-${hitAt}` : undefined}
					aria-label="Search every hall, place and piece, in English or Korean"
					bind:value={q}
					onkeydown={onSearchKey}
				/>
				{#if q}
					<button type="button" class="clear" onclick={() => ((q = ''), searchEl?.focus())} aria-label="Clear the search">
						<span class="material-symbols-outlined" aria-hidden="true">cancel</span>
					</button>
				{:else if !narrow}
					<kbd aria-hidden="true">/</kbd>
				{/if}
			</label>
			<button type="button" class="x" onclick={() => setPanel(false)} aria-label="Hide the index" title="Hide">
				<span class="material-symbols-outlined" aria-hidden="true">{narrow ? 'expand_more' : 'close'}</span>
			</button>
		</header>

		{#if !q.trim()}
			<div class="tabs" role="tablist" aria-label="Browse">
				{#each STAGE_CATEGORIES as c (c.id)}
					{@const on = page === c.id || (page === 'hall' && c.id === 'things')}
					<button type="button" role="tab" aria-selected={on} class={{ on }} onclick={() => (page = c.id)}>{ko ? c.ko : c.en}</button>
				{/each}
			</div>
		{/if}

		<div class="side-body" bind:this={sideBody}>
			{#if q.trim()}
				<div class="hits" id="stage-hits" role="listbox" aria-label="Results">
					{#each hits as h, i (h.key)}
						{#if i === 0 || hits[i - 1].group !== h.group}
							<p class="hits-group" role="presentation">{ko ? (HIT_GROUP_KO[h.group] ?? (current.hall ? `${current.hall.ko}관` : current.ko)) : h.group || current.en}</p>
						{/if}
						<button
							type="button"
							id={`hit-${i}`}
							role="option"
							aria-selected={i === hitAt}
							class={{ on: i === hitAt }}
							onpointerenter={() => (hitAt = i)}
							onclick={() => runHit(h)}
						>
							<span class="material-symbols-outlined" aria-hidden="true">{h.icon}</span>
							<span class="name"><span class="ko">{h.ko}</span><span class="en">{h.en}</span></span>
							{#if h.sub}<span class="sub">{h.sub}</span>{/if}
						</button>
					{:else}
						<p class="none">{ko ? '그런 이름은 무대에 없습니다.' : 'Nothing on the stage by that name. Try the Korean or English name of a hall, place or piece.'}</p>
					{/each}
				</div>
			{:else if page === 'hall' && hallPaged}
				<div class="hall">
					<button type="button" class="back" onclick={() => (page = 'things')}>
						<span class="material-symbols-outlined" aria-hidden="true">chevron_left</span>{ko ? '모든 전시관' : 'All halls'}
					</button>
					<header class="hall-head">
						<h1>{current.hall ? `${current.hall.ko}관` : current.ko}<span>{current.hall?.en ?? current.en}</span></h1>
						<p class="meta">
							{ko ? `${HALL_COUNT[site] ?? items.length}점` : `${HALL_COUNT[site] ?? items.length} pieces`}, {current.years}
							<span class={['basis', current.basis.kind]} title={`${BASIS_LABEL[current.basis.kind].en}: ${current.basis.note}`}>{ko ? BASIS_LABEL[current.basis.kind].ko : BASIS_LABEL[current.basis.kind].en}</span>
						</p>
						{#if current.credit}<p class="credit" title={current.credit}>{current.credit}</p>{/if}
						{#if views.some((v) => v.id === 'board' || v.id === 'outside')}
							<div class="cams">
								{#each views.filter((v) => v.id === 'board' || v.id === 'outside') as v (v.id)}
									<button type="button" class={{ on: view === v.id && !selected }} onclick={() => pickView(v.id)} title={v.ko || v.en}>
										<span class="material-symbols-outlined" aria-hidden="true">{v.id === 'outside' ? 'account_balance' : 'zoom_out_map'}</span>
										{v.id === 'outside' ? (ko ? '바깥' : 'Outside') : ko ? '전시관 전체' : 'Whole hall'}
									</button>
								{/each}
							</div>
						{/if}
					</header>

					<div class="arrange" role="group" aria-label="Arrange the hall">
						<label class="select" title="Arrange the pieces by…">
							<span class="material-symbols-outlined" aria-hidden="true">{sorts.find((x) => x.id === sort)?.icon ?? 'sort'}</span>
							<span class="sr">Arrange by</span>
							<select value={sort} onchange={(e) => pickSort(e.currentTarget.value as GallerySort)}>
								{#each sorts as so (so.id)}
									<option value={so.id}>{ko ? so.ko : `By ${so.en.toLowerCase()}`}</option>
								{/each}
							</select>
							<span class="material-symbols-outlined chev" aria-hidden="true">unfold_more</span>
						</label>
						<div class="seg2" role="group" aria-label="How the hall stands">
							{#each LAYOUTS as l (l.id)}
								<button type="button" class={{ on: layout === l.id }} aria-pressed={layout === l.id} title={l.title} aria-label={l.en} onclick={() => pickLayout(l.id)}>
									<span class="material-symbols-outlined" aria-hidden="true">{l.icon}</span>
								</button>
							{/each}
						</div>
					</div>
					{#if uniqueMark}
						<div class="seg2 wide" role="group" aria-label="Which pieces stand">
							<button type="button" class={{ on: !only }} aria-pressed={!only} onclick={() => (only = false)}>{ko ? '전체' : 'All'}</button>
							<button
								type="button"
								class={{ on: only }}
								aria-pressed={only}
								title={tiered ? 'Only the relics and the items that are one person’s own · 유물·소지품만' : `Only the ${uniqueMark.en.toLowerCase()}s · ${uniqueMark.ko}만`}
								onclick={() => {
									only = true;
									if (shown && !shown.unique) choose(null);
								}}>{tiered ? (ko ? '유물·소지품' : 'Relics and items') : ko ? uniqueMark.ko : `${uniqueMark.en}s`}</button
							>
						</div>
					{/if}
					{#if sort === 'group' && hallGroups.length}
						<div class="chips" role="group" aria-label="Which groups stand">
							<button type="button" aria-pressed={pickedGroups.length === 0} class={{ on: pickedGroups.length === 0 }} onclick={() => (choose(null), (pickedGroups = []))}>{ko ? '모든 무리' : 'All groups'}</button>
							{#each hallGroups as g (g.id)}
								{@const on = pickedGroups.includes(g.id)}
								<button type="button" aria-pressed={on} class={{ on }} onclick={() => toggleGroup(g.id)} title={`${g.ko} · ${g.count}`}>{ko ? g.ko : g.en}</button>
							{/each}
						</div>
					{/if}

					{#if plan && mapBox && items.length}
						<svg class="minimap" viewBox={`${mapBox.x} ${mapBox.y} ${mapBox.w} ${mapBox.h}`} role="img" aria-label="Plan of the hall">
							<rect class="floor" x={plan.bounds.x} y={plan.bounds.z} width={plan.bounds.w} height={plan.bounds.d} />
							<line class="door" x1={-1.6} x2={1.6} y1={plan.bounds.z + plan.bounds.d} y2={plan.bounds.z + plan.bounds.d} />
							{#each plan.rooms as r (r.view)}
								<!-- svelte-ignore a11y_click_events_have_key_events -->
								<rect class={['room', { on: view === r.view && !selected }]} x={r.x} y={r.z} width={r.w} height={r.d} role="button" tabindex="-1" onclick={() => pickView(r.view)}>
									<title>{r.en} · {r.ko} ({r.count})</title>
								</rect>
							{/each}
							{#each plan.items as it (it.id)}
								<!-- svelte-ignore a11y_click_events_have_key_events -->
								<circle class={['dot', { on: selected === it.id }]} cx={it.x} cy={it.z} r={selected === it.id ? 0.55 : 0.32} fill={it.color} role="button" tabindex="-1" onclick={() => choose(it.id)}>
									<title>{items.find((x) => x.id === it.id)?.en ?? it.id}</title>
								</circle>
							{/each}
						</svg>
					{/if}

					<ul class="hall-rows">
						{#each hallRows as r (r.key)}
							{@const open = rowOpen(r)}
							<li>
								<button type="button" class={['row-head', { on: !!r.view && view === r.view && !selected }]} aria-expanded={open} onclick={() => toggleRow(r)}>
									<span class="material-symbols-outlined chev" aria-hidden="true">{open ? 'expand_more' : 'chevron_right'}</span>
									<span class="row-name"><span class="ko">{r.ko}</span><span class="en">{r.en}</span></span>
									{#if !open}
										<span class="swatch" aria-hidden="true">
											{#each r.list.slice(0, 8) as x (x.id)}<i style:--c={x.color}></i>{/each}
										</span>
									{/if}
									<span class="n">{r.count}</span>
								</button>
								{#if open}
									<ul class="pieces">
										{#each r.list as x (x.id)}
											<li>
												<button type="button" class={{ on: selected === x.id }} aria-current={selected === x.id ? 'true' : undefined} onclick={() => pickPiece(x.id)} title={`${x.en} · ${x.ko}`}>
													<i style:--c={x.color} aria-hidden="true"></i>
													<span class="ko">{x.ko}</span>
													<span class="en">{x.en}</span>
												</button>
											</li>
										{/each}
									</ul>
								{/if}
							</li>
						{/each}
					</ul>
				</div>
			{:else}
				<StageIndex show={page === 'hall' ? 'things' : page} {site} year={mapYear} {ko} halls={HALLS} counts={HALL_COUNT} mapOpen={placesHome} onpick={openSite} onmap={() => (placesHome = !placesHome)} />
			{/if}
		</div>
	</aside>

	<!-- ———————————————————————————— the exhibit card: floats up beside the piece ———————————————————————————— -->

	{#if gallery}
		<!-- Always mounted: it only rises and fades, so nothing around it moves -->
		<div
			class={['card', 'glass', { open: carding && !wikiShown }]}
			role="region"
			aria-label="Exhibit"
			aria-hidden={carding && !wikiShown ? undefined : 'true'}
			inert={!carding || wikiShown}
			bind:clientWidth={cardW}
			bind:clientHeight={cardH}
		>
			{#if shown}
				<header style:--nation={shown.nation.color}>
					<span class="chip"><i aria-hidden="true"></i>{shown.nation.ko} · {shown.nation.en}</span>
					<span
						class={['mark', shown.unique ? 'relic' : 'type', shown.tier?.id]}
						title={shown.tier
							? shown.tier.id === 'relic'
								? 'A relic: one thing from history or myth, with a page in the wiki · 유물'
								: shown.tier.id === 'item'
									? 'An item: one person’s own, in the story · 소지품'
									: 'An object: a thing of its time, from a tomb, a mural or a record · 기물'
							: shown.unique
								? 'One of a kind'
								: 'A kind of thing many people wore or carried'}
					>
						{shown.mark.seal ?? ''}
						{shown.mark.en}
					</span>
					{#if wikiFor && wikiFolded}
						<button type="button" class="x" onclick={() => (wikiFolded = false)} aria-label="Open its wiki page" title="Its wiki page">
							<span class="material-symbols-outlined" aria-hidden="true">menu_book</span>
						</button>
					{/if}
					<button type="button" class="x" onclick={() => choose(null)} aria-label="Close" title="Close (Esc)">
						<span class="material-symbols-outlined" aria-hidden="true">close</span>
					</button>
				</header>
				{#key shown.id}
					<div class="sheet">
						<h2>{shown.ko}<span>{shown.en}</span></h2>
						<p class="kind">
							{shown.category.en}
							{#if shown.family}<span class="dot" aria-hidden="true">·</span>{shown.family.en}{/if}
							{#if shown.owner}<span class="dot" aria-hidden="true">·</span>{shown.owner.ko} {shown.owner.en}{/if}
							<span class="dot" aria-hidden="true">·</span>{shown.date}
						</p>
						<p class={['note', { clamp: !more }]}>{shown.note}</p>
						{#if more}
							<div class="more">
								<dl>
									<dt>Size</dt>
									<dd>{shown.size}</dd>
									<dt>Source</dt>
									<dd>{shown.where}</dd>
									<dt>Basis</dt>
									<dd>{statusOf(shown)}</dd>
								</dl>
								{#if shown.look?.length}
									<h3>Look for</h3>
									<ul>
										{#each shown.look as line (line)}
											<li>{line}</li>
										{/each}
									</ul>
								{/if}
								{#if shown.story}
									<h3>In the chronicle</h3>
									<p>{shown.story}</p>
								{/if}
								{#if shown.board}
									<figure class="board">
										<img src={shown.board} alt="Reference for {shown.en}" loading="lazy" decoding="async" />
									</figure>
								{/if}
								{#if shown.wears?.length}
									<h3>Also in the relic hall</h3>
									<div class="kin">
										{#each shown.wears as piece (piece.id)}
											<a href={`/stage?site=${piece.site}&item=${piece.id}`} data-sveltekit-reload title={piece.en}>{piece.ko}</a>
										{/each}
									</div>
								{/if}
							</div>
						{/if}
						{#if family.length || kin.length}
							<div class="kin row" aria-label="Nearby">
								{#each family as k (k.id)}
									<button type="button" class="fam" onclick={() => choose(k.id)} title={`${k.en} · ${shown.family?.en ?? ''}`}>{k.ko}</button>
								{/each}
								{#each kin as k (k.id)}
									<button type="button" onclick={() => choose(k.id)} title={k.en}>{k.ko}</button>
								{/each}
							</div>
						{/if}
					</div>
				{/key}
				<footer>
					<button type="button" class="nav" onclick={() => step(-1)} aria-label="Previous exhibit" title="Previous (←)">
						<span class="material-symbols-outlined" aria-hidden="true">chevron_left</span>
					</button>
					<span class="count">{shownAt + 1} / {walk.length}</span>
					<button type="button" class="more-toggle" aria-expanded={more} onclick={() => (more = !more)}>
						{more ? 'Less' : 'More'}
						<span class="material-symbols-outlined" aria-hidden="true">{more ? 'expand_less' : 'expand_more'}</span>
					</button>
					<button type="button" class="nav" onclick={() => step(1)} aria-label="Next exhibit" title="Next (→)">
						<span class="material-symbols-outlined" aria-hidden="true">chevron_right</span>
					</button>
				</footer>
			{/if}
		</div>
	{/if}

	<!-- ———————————————————————————— the piece's wiki page, from the right ———————————————————————————— -->

	{#if WikiPeekC && carding && wikiFor && !wikiFolded}
		<WikiPeekC
			docked
			selectedId={wikiFor}
			expanded={wikiExpanded}
			onBack={() => {
				if (wikiExpanded) wikiExpanded = false;
				else wikiFolded = true;
			}}
			onOpen={(id) => (wikiFor = id)}
			onExpand={() => (wikiExpanded = true)}
			onCollapse={() => (wikiExpanded = false)}
		/>
		{#if !wikiExpanded}
			<nav class="wiki-walk glass" aria-label="Walk the hall">
				<button type="button" onclick={() => step(-1)} aria-label="Previous exhibit" title="Previous (←)">
					<span class="material-symbols-outlined" aria-hidden="true">chevron_left</span>
				</button>
				<span class="count">{shownAt + 1} / {walk.length}</span>
				<button type="button" onclick={() => step(1)} aria-label="Next exhibit" title="Next (→)">
					<span class="material-symbols-outlined" aria-hidden="true">chevron_right</span>
				</button>
				<button type="button" class="label" onclick={() => (wikiFolded = true)} title="The hall’s own card: size, source, what to look for">
					<span class="material-symbols-outlined" aria-hidden="true">museum</span>Hall card
				</button>
				<button type="button" onclick={() => choose(null)} aria-label="Set it down" title="Set it down (Esc)">
					<span class="material-symbols-outlined" aria-hidden="true">close</span>
				</button>
			</nav>
		{/if}
	{/if}
</main>

<style lang="scss">
	/* ---------------------------------------------------------- Explore */
	.explore-fab {
		position: absolute;
		right: 22px;
		bottom: 96px;
		z-index: 30;
		display: inline-flex;
		align-items: center;
		gap: 10px;
		padding: 16px 26px 16px 20px;
		border: 0;
		border-radius: 999px;
		background: #fff;
		color: #14110d;
		font: 700 17px/1 var(--font-sans, system-ui);
		letter-spacing: 0.01em;
		box-shadow: 0 10px 30px rgb(0 0 0 / 0.28), 0 2px 6px rgb(0 0 0 / 0.18);
		cursor: pointer;
		transition: transform 0.16s ease, box-shadow 0.16s ease;
		.material-symbols-outlined {
			font-size: 26px;
		}
		&:hover {
			transform: translateY(-2px);
			box-shadow: 0 14px 34px rgb(0 0 0 / 0.32), 0 2px 6px rgb(0 0 0 / 0.18);
		}
		&:active {
			transform: scale(0.97);
		}
	}
	/* the panel takes the right edge: the button steps left of it */
	.side-open .explore-fab,
	.carding .explore-fab {
		right: calc(var(--side-w) + var(--gap) * 2 + 0.5rem);
	}
	.explore-pad {
		position: absolute;
		inset: 0;
		z-index: 20;
		touch-action: none;
		cursor: grab;
		&:active {
			cursor: grabbing;
		}
		.stick {
			position: absolute;
			width: 112px;
			height: 112px;
			margin: -56px 0 0 -56px;
			border-radius: 50%;
			background: rgb(255 255 255 / 0.14);
			border: 2px solid rgb(255 255 255 / 0.5);
			pointer-events: none;
			i {
				position: absolute;
				left: 50%;
				top: 50%;
				width: 46px;
				height: 46px;
				margin: -23px 0 0 -23px;
				border-radius: 50%;
				background: #fff;
				box-shadow: 0 4px 12px rgb(0 0 0 / 0.3);
			}
		}
	}
	.explore-hud {
		position: absolute;
		top: 16px;
		left: 16px;
		z-index: 31;
		display: flex;
		gap: 8px;
		align-items: center;
		button,
		.explore-mode {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			padding: 9px 14px 9px 10px;
			border: 0;
			border-radius: 999px;
			background: rgb(255 255 255 / 0.94);
			color: #14110d;
			font: 600 14px/1 var(--font-sans, system-ui);
			box-shadow: 0 4px 14px rgb(0 0 0 / 0.22);
			cursor: pointer;
		}
		.explore-mode {
			padding: 9px 14px;
			background: rgb(20 17 13 / 0.78);
			color: #fff;
			cursor: default;
		}
	}
	.explore-keys {
		position: absolute;
		left: 50%;
		bottom: 18px;
		translate: -50% 0;
		z-index: 31;
		margin: 0;
		padding: 9px 16px;
		border-radius: 999px;
		background: rgb(20 17 13 / 0.66);
		color: rgb(255 255 255 / 0.9);
		font: 500 12.5px/1.2 var(--font-sans, system-ui);
		white-space: nowrap;
		pointer-events: none;
		b {
			color: #fff;
			font-weight: 700;
		}
	}
	.explore-jump {
		position: absolute;
		right: 26px;
		bottom: 40px;
		z-index: 31;
		width: 76px;
		height: 76px;
		border: 0;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.92);
		color: #14110d;
		box-shadow: 0 6px 18px rgb(0 0 0 / 0.3);
		touch-action: none;
		.material-symbols-outlined {
			font-size: 34px;
		}
	}
	.explore-pick {
		position: absolute;
		right: 22px;
		bottom: 96px;
		z-index: 40;
		width: min(340px, calc(100vw - 44px));
		max-height: min(520px, 70vh);
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 14px;
		border-radius: 18px;
		header {
			display: flex;
			justify-content: space-between;
			align-items: center;
			b {
				font-size: 15px;
			}
			button {
				border: 0;
				background: none;
				color: inherit;
				cursor: pointer;
			}
		}
		input {
			padding: 8px 12px;
			border-radius: 10px;
			border: 1px solid rgb(127 127 127 / 0.35);
			background: rgb(127 127 127 / 0.1);
			color: inherit;
			font: inherit;
		}
		ul {
			list-style: none;
			margin: 0;
			padding: 0;
			overflow: auto;
			display: grid;
			grid-template-columns: 1fr 1fr;
			gap: 4px;
		}
		li.none {
			grid-column: 1 / -1;
			padding: 10px;
			opacity: 0.7;
		}
		li button {
			width: 100%;
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			gap: 2px;
			padding: 8px 10px;
			border: 0;
			border-radius: 10px;
			background: rgb(127 127 127 / 0.1);
			color: inherit;
			text-align: left;
			cursor: pointer;
			.ko {
				font-weight: 650;
				font-size: 14px;
			}
			.en {
				font-size: 11.5px;
				opacity: 0.7;
			}
			&:hover,
			&.on {
				background: #fff;
				color: #14110d;
			}
		}
	}
	/* while exploring the stage is the game: the bars, the panel and the views step aside */
	.stage.exploring {
		.bar,
		aside {
			display: none !important;
		}
	}
	/* The scene fills the screen; everything else floats over it in the site's own glass. */
	.stage {
		--gap: 0.9rem;
		--top: 4.1rem;
		/* the right-hand panels stand clear of the guide's button in the corner (2.9rem tall, 1.1rem in) */
		--foot: calc(4.6rem + var(--tabbar-space, 0px));
		--side-w: min(22.5rem, 34vw);
		--glass: color-mix(in srgb, var(--panel) 80%, transparent);
		--glass-strong: color-mix(in srgb, var(--panel) 92%, transparent);
		--glass-line: color-mix(in srgb, var(--fg) 11%, transparent);
		--glass-ink: var(--fg);
		--glass-dim: var(--fg-dim);
		--glass-on: color-mix(in srgb, var(--fg) 14%, transparent);
		--glass-hover: color-mix(in srgb, var(--fg) 8%, transparent);
		--glass-blur: blur(16px) saturate(1.35);
		--spring: cubic-bezier(0.22, 1, 0.36, 1);
		/* one type scale for everything that floats over the scene */
		--t-title: 1.25rem;
		--t-name: 0.92rem;
		--t-piece: 0.86rem;
		--t-ui: 0.8rem;
		--t-meta: 0.7rem;
		position: fixed;
		inset: 0;
		overflow: hidden;
		font-family: var(--ui);
		color: var(--fg);
	}

	.view {
		position: absolute;
		inset: 0;
		background: #cfdbe2;
		&.playing {
			background: var(--bg);
		}
	}

	.board-wrap {
		position: absolute;
		inset: calc(var(--top) + 3.2rem) var(--gap) calc(var(--gap) + var(--tabbar-space, 0px));
		overflow: auto;
		.side-open & {
			right: calc(var(--side-w) + var(--gap) * 2);
		}
	}

	/* The site as it was last seen here, under the loader, until the walls are up. */
	.poster {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		pointer-events: none;
	}

	.busy {
		position: absolute;
		inset: 0;
		margin: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.7rem;
		font-family: var(--serif);
		font-size: 1rem;
		color: #2b241b;
		background: color-mix(in srgb, #e9e2d2 50%, transparent);
		pointer-events: none;
		animation: fade-in 0.4s var(--spring) both;
	}

	.busy.no-gl {
		padding: 0 1.5rem;
		text-align: center;
		text-wrap: balance;
		@media (min-width: 721px) {
			.side-open & {
				padding-right: calc(var(--side-w) + var(--gap) * 2 + 1.5rem);
			}
		}
	}

	.spinner {
		width: 1rem;
		height: 1rem;
		border-radius: 50%;
		border: 2px solid rgb(43 36 27 / 0.2);
		border-top-color: rgb(43 36 27 / 0.75);
		animation: spin 0.9s linear infinite;
	}

	.glass {
		color: var(--glass-ink);
		background: var(--glass-strong);
		backdrop-filter: var(--glass-blur);
		-webkit-backdrop-filter: var(--glass-blur);
		border: 1px solid var(--glass-line);
		box-shadow: var(--shadow-float), 0 24px 60px -24px rgb(0 0 0 / 0.5);
	}

	/* ---------------------------------------------------------- the bars */

	.bar {
		position: absolute;
		z-index: 20;
		left: var(--gap);
		right: var(--gap);
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: flex-start;
		gap: 0.45rem;
		pointer-events: none;
		transition: right 0.55s var(--spring);
		&.top {
			top: var(--top);
		}
		&.bottom {
			bottom: calc(var(--gap) + var(--tabbar-space, 0px));
			justify-content: center;
		}
		/* a figure's moves and faces, in two rows over the cameras */
		&.direct {
			bottom: calc(var(--gap) + var(--tabbar-space, 0px) + 3rem);
			flex-direction: column;
			align-items: center;
			gap: 0.35rem;
		}
		/* the bars keep to the part of the screen the panel or the card leaves */
		.side-open &,
		.carding & {
			right: calc(var(--side-w) + var(--gap) * 2);
		}
	}

	.seg.moves {
		flex-wrap: nowrap;
		max-width: 100%;
		overflow-x: auto;
		scrollbar-width: none;
		&::-webkit-scrollbar {
			display: none;
		}
		& .sep {
			flex: 0 0 1px;
			align-self: stretch;
			margin: 0.35rem 0.2rem;
			background: currentColor;
			opacity: 0.2;
		}
		& button {
			flex: 0 0 auto;
			white-space: nowrap;
			font-size: 0.74rem;
			padding: 0 0.62rem;
			min-height: 1.85rem;
		}
	}

	.group {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.45rem;
	}

	.pill {
		display: flex;
		align-items: center;
		min-height: 2.3rem;
		padding: 3px;
		border: 1px solid var(--glass-line);
		border-radius: 999px;
		color: var(--glass-ink);
		background: var(--glass);
		backdrop-filter: var(--glass-blur);
		-webkit-backdrop-filter: var(--glass-blur);
		box-shadow: 0 6px 22px -8px rgb(0 0 0 / 0.35);
		pointer-events: auto;
		font: inherit;
		transition: background 0.2s, box-shadow 0.2s, border-color 0.2s;
	}

	.seg {
		flex-wrap: wrap;
		gap: 1px;
		& button {
			display: inline-flex;
			align-items: center;
			gap: 0.3rem;
			min-height: 1.9rem;
			padding: 0 0.72rem;
			border: 0;
			border-radius: 999px;
			background: transparent;
			color: var(--glass-dim);
			font: inherit;
			font-size: 0.76rem;
			font-weight: 590;
			letter-spacing: -0.005em;
			cursor: pointer;
			transition: background 0.2s, color 0.2s;
			&:hover {
				color: var(--glass-ink);
				background: var(--glass-hover);
			}
			&.on {
				color: var(--glass-ink);
				background: var(--glass-on);
			}
		}
	}

	.material-symbols-outlined {
		font-size: 1.08rem;
		font-variation-settings: 'FILL' 0, 'wght' 450, 'GRAD' 0, 'opsz' 20;
		.seg button.on & {
			font-variation-settings: 'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20;
		}
	}

	/* opens the index with the caret in its search */
	.panel-toggle {
		gap: 0.35rem;
		padding: 0 0.95rem 0 0.75rem;
		font-size: var(--t-ui);
		font-weight: 620;
		cursor: pointer;
		&:hover {
			background: var(--glass-strong);
		}
	}

	.pill.round {
		justify-content: center;
		width: 2.3rem;
		padding: 0;
		cursor: pointer;
		&:hover:not(:disabled) {
			background: var(--glass-strong);
		}
		&:disabled {
			opacity: 0.45;
			cursor: default;
		}
		&.on {
			background: var(--glass-strong);
		}
	}

	.seg.views {
		flex-wrap: nowrap;
		max-width: 100%;
		overflow-x: auto;
		scrollbar-width: none;
		&::-webkit-scrollbar {
			display: none;
		}
		& button {
			flex: 0 0 auto;
			white-space: nowrap;
			font-size: 0.78rem;
			padding: 0 0.8rem;
			min-height: 2.05rem;
		}
	}

	/* ---------------------------------------------------------- the hour: a sky you can scrub */

	.hour input {
		--h: 1.9rem;
		appearance: none;
		-webkit-appearance: none;
		width: 9.5rem;
		height: var(--h);
		margin: 0;
		border-radius: 999px;
		background: linear-gradient(90deg, #1b2742 0%, #2c3a63 17%, #e7a98f 23%, #f3d6b4 30%, #a9d0f2 40%, #8fc2ee 62%, #f2c17c 71%, #e4875a 77%, #3a3d6a 84%, #1b2742 100%);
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
			background: color-mix(in srgb, var(--fg) 12%, transparent);
			cursor: not-allowed;
			&::-webkit-slider-thumb {
				visibility: hidden;
			}
			&::-moz-range-thumb {
				visibility: hidden;
			}
		}
		&:focus-visible {
			outline: 2px solid color-mix(in srgb, var(--gold) 70%, transparent);
			outline-offset: 1px;
		}
	}

	/* ---------------------------------------------------------- menus */

	.look {
		position: relative;
		pointer-events: auto;
	}

	.pick.walk-link {
		text-decoration: none;
		padding-right: 0.85rem;
	}

	.pick {
		gap: 0.35rem;
		padding: 0 0.6rem 0 0.75rem;
		font-size: 0.78rem;
		font-weight: 600;
		cursor: pointer;
		&:hover {
			background: var(--glass-strong);
		}
		& .chev {
			font-size: 1.1rem;
			color: var(--glass-dim);
			transition: transform 0.3s var(--spring);
		}
		&[aria-expanded='true'] .chev {
			transform: rotate(180deg);
		}
	}

	.menu {
		position: absolute;
		top: calc(100% + 0.45rem);
		right: 0;
		z-index: 40;
		display: grid;
		min-width: 13rem;
		padding: 5px;
		border-radius: 16px;
		border: 1px solid var(--glass-line);
		background: var(--glass-strong);
		backdrop-filter: var(--glass-blur);
		-webkit-backdrop-filter: var(--glass-blur);
		box-shadow: var(--shadow-float), 0 24px 60px -18px rgb(0 0 0 / 0.55);
		transform-origin: top right;
		animation: pop-in 0.28s var(--spring) both;
		& button {
			display: flex;
			align-items: center;
			gap: 0.6rem;
			padding: 0.45rem 0.6rem;
			border: 0;
			border-radius: 10px;
			background: transparent;
			color: var(--glass-ink);
			font: inherit;
			font-size: 0.8rem;
			font-weight: 550;
			text-align: left;
			cursor: pointer;
			&:hover {
				background: var(--glass-hover);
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
			color: var(--gold);
		}
	}

	/* the groups of a hall of people: a long list, each name over its Korean and its count */
	.menu.start {
		right: auto;
		left: 0;
		min-width: 15rem;
		max-height: min(60svh, 26rem);
		overflow: auto;
		transform-origin: top left;
	}

	.menu-label {
		margin: 0.35rem 0.6rem 0.1rem;
		padding-top: 0.4rem;
		border-top: 1px solid var(--glass-line);
		font-size: 0.64rem;
		font-weight: 650;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--fg-faint);
	}

	.pick.sim {
		max-width: 16rem;
		& .lbl {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		&.live {
			background: var(--glass-strong);
			border-color: color-mix(in srgb, var(--gold) 55%, transparent);
		}
	}

	.menu-seg,
	.menu-quality {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 2px;
		margin-top: 4px;
		& button {
			justify-content: center;
			padding: 0.5rem 0.35rem;
			font-size: 0.74rem;
			font-weight: 600;
			&.on {
				background: var(--glass-on);
			}
		}
	}

	.menu-seg {
		padding-top: 4px;
		border-top: 1px solid var(--glass-line);
	}

	.menu-quality {
		grid-template-columns: repeat(3, 1fr);
	}

	/* ---------------------------------------------------------- the floating site panel */

	.side {
		position: absolute;
		z-index: 25;
		top: var(--top);
		right: var(--gap);
		bottom: var(--foot);
		width: var(--side-w);
		display: flex;
		flex-direction: column;
		border-radius: 20px;
		overflow: hidden;
		/* closed: off to the side and out of the tab order; only transform and opacity animate */
		transform: translate3d(calc(100% + var(--gap) * 2), 0, 0);
		opacity: 0;
		visibility: hidden;
		transition: transform 0.6s var(--spring), opacity 0.35s ease, visibility 0s linear 0.6s;
		will-change: transform;
		&.open {
			transform: none;
			opacity: 1;
			visibility: visible;
			transition: transform 0.6s var(--spring), opacity 0.35s ease, visibility 0s;
		}
	}

	.side-head {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.6rem 0.6rem 0.5rem;
	}

	/* the one search, at the head of the index */
	.find {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: 0.45rem;
		height: 2.35rem;
		padding: 0 0.4rem 0 0.7rem;
		border-radius: 12px;
		background: color-mix(in srgb, var(--fg) 6%, transparent);
		color: var(--glass-dim);
		cursor: text;
		transition: background 0.2s, box-shadow 0.2s;
		& > .material-symbols-outlined {
			font-size: 1.15rem;
		}
		& input {
			flex: 1;
			min-width: 0;
			border: 0;
			outline: 0;
			background: transparent;
			color: var(--glass-ink);
			font: inherit;
			font-size: var(--t-ui);
			font-weight: 520;
			&::placeholder {
				color: var(--glass-dim);
			}
			&::-webkit-search-cancel-button {
				display: none;
			}
		}
		& kbd {
			display: grid;
			place-items: center;
			min-width: 1.35rem;
			height: 1.35rem;
			border-radius: 5px;
			border: 1px solid var(--glass-line);
			font: inherit;
			font-size: var(--t-meta);
			color: var(--glass-dim);
		}
		& .clear {
			display: grid;
			place-items: center;
			width: 1.7rem;
			height: 1.7rem;
			padding: 0;
			border: 0;
			border-radius: 50%;
			background: transparent;
			color: var(--fg-faint);
			cursor: pointer;
			& .material-symbols-outlined {
				font-size: 1.05rem;
				font-variation-settings: 'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20;
			}
		}
		&:focus-within {
			background: var(--panel);
			box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--gold) 70%, transparent);
		}
	}

	.x {
		display: grid;
		place-items: center;
		flex: none;
		width: 2rem;
		height: 2rem;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: color-mix(in srgb, var(--fg) 7%, transparent);
		color: var(--glass-ink);
		cursor: pointer;
		transition: background 0.2s;
		&:hover {
			background: color-mix(in srgb, var(--fg) 14%, transparent);
		}
		& .material-symbols-outlined {
			font-size: 1.05rem;
		}
	}

	/* the whole stage, or the open hall */
	.tabs {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 2px;
		margin: 0 0.6rem 0.45rem;
		padding: 2px;
		border-radius: 10px;
		background: color-mix(in srgb, var(--fg) 6%, transparent);
		& button {
			min-width: 0;
			min-height: 1.85rem;
			overflow: hidden;
			padding: 0 0.5rem;
			border: 0;
			border-radius: 8px;
			background: transparent;
			color: var(--glass-dim);
			font: inherit;
			font-size: var(--t-ui);
			font-weight: 600;
			white-space: nowrap;
			text-overflow: ellipsis;
			cursor: pointer;
			transition: background 0.2s, color 0.2s;
			&:hover {
				color: var(--glass-ink);
			}
			&.on {
				color: var(--glass-ink);
				background: var(--panel);
				box-shadow: 0 1px 3px rgb(0 0 0 / 0.16);
			}
		}
	}

	.side-body {
		flex: 1;
		min-height: 0;
		overflow: auto;
		overscroll-behavior: contain;
		scrollbar-width: thin;
		padding: 0 0.5rem 0.75rem;
		/* the list fades under the head instead of meeting a rule */
		mask-image: linear-gradient(to bottom, transparent 0, #000 0.6rem);
	}

	/* ---------------------------------------------------------- search results, in the panel */

	.hits {
		padding-top: 0.2rem;
		& .hits-group {
			margin: 0.65rem 0.45rem 0.2rem;
			font-size: var(--t-meta);
			font-weight: 640;
			color: var(--glass-dim);
		}
		& button {
			display: flex;
			align-items: center;
			gap: 0.6rem;
			width: 100%;
			min-height: 2.6rem;
			padding: 0.35rem 0.5rem;
			border: 0;
			border-radius: 10px;
			background: transparent;
			color: var(--glass-ink);
			font: inherit;
			text-align: left;
			cursor: pointer;
			& > .material-symbols-outlined {
				color: var(--glass-dim);
				font-size: 1.05rem;
			}
			&.on {
				background: var(--glass-on);
			}
		}
		& .name {
			flex: 1;
			min-width: 0;
			display: grid;
		}
		& .ko {
			overflow: hidden;
			font-family: var(--serif);
			font-size: var(--t-name);
			font-weight: 600;
			white-space: nowrap;
			text-overflow: ellipsis;
		}
		& .en {
			overflow: hidden;
			font-size: var(--t-meta);
			color: var(--glass-dim);
			white-space: nowrap;
			text-overflow: ellipsis;
		}
		& .sub {
			flex: none;
			max-width: 8.5rem;
			overflow: hidden;
			font-size: var(--t-meta);
			text-align: right;
			color: var(--fg-faint);
			white-space: nowrap;
			text-overflow: ellipsis;
		}
		& .none {
			margin: 1rem 0.6rem;
			font-size: var(--t-ui);
			line-height: 1.5;
			color: var(--glass-dim);
		}
	}

	/* ---------------------------------------------------------- the open hall: its rows and pieces */

	.back {
		display: inline-flex;
		align-items: center;
		gap: 0.1rem;
		min-height: 1.8rem;
		margin: 0 0 0.1rem;
		padding: 0 0.6rem 0 0.15rem;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: color-mix(in srgb, var(--gold) 70%, var(--fg));
		font: inherit;
		font-size: var(--t-ui);
		font-weight: 600;
		cursor: pointer;
		&:hover {
			background: var(--glass-hover);
		}
		& .material-symbols-outlined {
			font-size: 1.15rem;
		}
	}

	.hall-head {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: start;
		gap: 0 0.5rem;
		padding: 0.3rem 0.4rem 0.6rem;
		& h1 {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			gap: 0 0.5rem;
			margin: 0;
			font-family: var(--serif);
			font-size: var(--t-title);
			font-weight: 600;
			line-height: 1.15;
			letter-spacing: -0.01em;
			& span {
				font-size: var(--t-ui);
				font-weight: 500;
				font-style: italic;
				color: var(--glass-dim);
			}
		}
		& .meta {
			grid-column: 1;
			margin: 0.2rem 0 0;
			font-size: var(--t-meta);
			color: var(--glass-dim);
		}
		& .cams {
			grid-column: 2;
			grid-row: 1 / span 2;
			display: flex;
			flex-direction: column;
			align-items: flex-end;
			gap: 0.25rem;
			& button {
				display: inline-flex;
				align-items: center;
				gap: 0.3rem;
				min-height: 1.75rem;
				padding: 0 0.6rem 0 0.45rem;
				border: 1px solid var(--glass-line);
				border-radius: 999px;
				background: transparent;
				color: var(--glass-dim);
				font: inherit;
				font-size: var(--t-meta);
				font-weight: 600;
				cursor: pointer;
				&:hover {
					color: var(--glass-ink);
					background: var(--glass-hover);
				}
				&.on {
					color: var(--glass-ink);
					border-color: color-mix(in srgb, var(--gold) 55%, transparent);
					background: color-mix(in srgb, var(--gold) 14%, transparent);
				}
				& .material-symbols-outlined {
					font-size: 0.95rem;
				}
			}
		}
	}

	.hall-head .credit {
		grid-column: 1 / -1;
		margin: 0.35rem 0 0;
		overflow: hidden;
		font-size: 0.62rem;
		line-height: 1.4;
		color: var(--fg-faint);
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
	}

	/* how much stands on record: the reader learns history here */
	.basis {
		display: inline-block;
		margin-left: 0.3rem;
		padding: 0.05rem 0.45rem;
		border: 1px solid var(--glass-line);
		border-radius: 999px;
		font-size: 0.62rem;
		font-weight: 650;
		vertical-align: 0.05em;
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

	.arrange {
		display: flex;
		gap: 0.35rem;
		margin: 0 0.4rem 0.35rem;
	}

	.select {
		position: relative;
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		height: 2rem;
		border-radius: 9px;
		background: color-mix(in srgb, var(--fg) 6%, transparent);
		color: var(--glass-ink);
		& .material-symbols-outlined {
			position: absolute;
			left: 0.5rem;
			font-size: 1rem;
			color: var(--glass-dim);
			pointer-events: none;
			&.chev {
				left: auto;
				right: 0.4rem;
			}
		}
		& select {
			width: 100%;
			height: 100%;
			padding: 0 1.8rem 0 1.9rem;
			border: 0;
			border-radius: inherit;
			appearance: none;
			-webkit-appearance: none;
			background: transparent;
			color: inherit;
			font: inherit;
			font-size: var(--t-ui);
			font-weight: 600;
			cursor: pointer;
			&:focus-visible {
				outline: 2px solid color-mix(in srgb, var(--gold) 80%, var(--fg));
				outline-offset: 1px;
			}
		}
		& option {
			color: initial;
		}
	}

	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	/* a small segmented control: stairs or museum, all or the one-of-a-kind */
	.seg2 {
		display: flex;
		gap: 2px;
		padding: 2px;
		border-radius: 9px;
		background: color-mix(in srgb, var(--fg) 6%, transparent);
		& button {
			flex: 1;
			display: grid;
			place-items: center;
			min-width: 1.9rem;
			min-height: 1.75rem;
			padding: 0 0.55rem;
			border: 0;
			border-radius: 7px;
			background: transparent;
			color: var(--glass-dim);
			font: inherit;
			font-size: var(--t-ui);
			font-weight: 600;
			cursor: pointer;
			&:hover {
				color: var(--glass-ink);
			}
			&.on {
				color: var(--glass-ink);
				background: var(--panel);
				box-shadow: 0 1px 3px rgb(0 0 0 / 0.16);
			}
			& .material-symbols-outlined {
				font-size: 1rem;
			}
		}
		&.wide {
			margin: 0 0.4rem 0.35rem;
		}
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		margin: 0.1rem 0.4rem 0.45rem;
		& button {
			min-height: 1.6rem;
			padding: 0 0.55rem;
			border: 1px solid var(--glass-line);
			border-radius: 999px;
			background: transparent;
			color: var(--glass-dim);
			font: inherit;
			font-size: var(--t-meta);
			font-weight: 600;
			cursor: pointer;
			&.on {
				color: var(--glass-ink);
				border-color: color-mix(in srgb, var(--gold) 55%, transparent);
				background: color-mix(in srgb, var(--gold) 14%, transparent);
			}
		}
	}

	.minimap {
		display: block;
		width: calc(100% - 0.8rem);
		max-height: 7.5rem;
		margin: 0.2rem 0.4rem 0.4rem;
		border-radius: 10px;
		background: color-mix(in srgb, var(--fg) 7%, transparent);
		& .floor {
			fill: #c9c7c2;
			stroke: #f4f1ea;
			stroke-width: 0.5;
		}
		& .door {
			stroke: var(--gold);
			stroke-width: 0.7;
		}
		& .room {
			fill: #9da0a5;
			stroke: #6e7277;
			stroke-width: 0.16;
			cursor: pointer;
			transition: fill 0.2s;
			&:hover {
				fill: #b3b6bb;
			}
			&.on {
				fill: color-mix(in srgb, var(--gold) 45%, #b3b6bb);
			}
		}
		& .dot {
			stroke: rgb(0 0 0 / 0.55);
			stroke-width: 0.08;
			cursor: pointer;
			&.on {
				stroke: #fff;
				stroke-width: 0.2;
			}
		}
	}

	.hall-rows,
	.pieces {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.hall-rows > li + li {
		border-top: 1px solid color-mix(in srgb, var(--fg) 6%, transparent);
	}

	.row-head {
		position: sticky;
		top: 0;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 0.4rem;
		width: 100%;
		min-height: 2.6rem;
		padding: 0.3rem 0.45rem 0.3rem 0.2rem;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: var(--glass-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
		&[aria-expanded='true'] {
			background: var(--glass-strong);
		}
		&:hover {
			background: var(--glass-hover);
		}
		&.on .row-name .ko {
			color: color-mix(in srgb, var(--gold) 60%, var(--fg));
		}
		&:focus-visible {
			outline: 2px solid color-mix(in srgb, var(--gold) 80%, var(--fg));
			outline-offset: -2px;
		}
		& .chev {
			flex: none;
			font-size: 1.1rem;
			color: var(--glass-dim);
		}
		& .row-name {
			flex: 1;
			min-width: 0;
			display: grid;
			& .ko {
				overflow: hidden;
				font-family: var(--serif);
				font-size: var(--t-name);
				font-weight: 600;
				line-height: 1.25;
				white-space: nowrap;
				text-overflow: ellipsis;
			}
			& .en {
				overflow: hidden;
				font-size: var(--t-meta);
				color: var(--glass-dim);
				white-space: nowrap;
				text-overflow: ellipsis;
			}
		}
		/* the nations in the row, one dot each, before it is opened */
		& .swatch {
			flex: none;
			display: flex;
			& i {
				width: 0.45rem;
				height: 0.45rem;
				margin-left: -0.12rem;
				border-radius: 50%;
				background: var(--c);
				box-shadow: 0 0 0 1.5px var(--panel);
			}
		}
		& .n {
			flex: none;
			min-width: 1.4rem;
			font-size: var(--t-meta);
			font-variant-numeric: tabular-nums;
			text-align: right;
			color: var(--fg-faint);
		}
	}

	.pieces {
		padding: 0.1rem 0 0.4rem 1.5rem;
		& button {
			display: flex;
			align-items: baseline;
			gap: 0.45rem;
			width: 100%;
			min-height: 2rem;
			padding: 0.3rem 0.5rem;
			border: 0;
			border-radius: 8px;
			background: transparent;
			color: var(--glass-ink);
			font: inherit;
			text-align: left;
			cursor: pointer;
			&:hover {
				background: var(--glass-hover);
			}
			&.on {
				background: color-mix(in srgb, var(--gold) 16%, transparent);
			}
			&:focus-visible {
				outline: 2px solid color-mix(in srgb, var(--gold) 80%, var(--fg));
				outline-offset: -2px;
			}
			& i {
				flex: none;
				align-self: center;
				width: 0.45rem;
				height: 0.45rem;
				border-radius: 50%;
				background: var(--c);
				box-shadow: 0 0 0 1px rgb(0 0 0 / 0.25);
			}
			& .ko {
				flex: none;
				max-width: 60%;
				overflow: hidden;
				font-family: var(--serif);
				font-size: var(--t-piece);
				white-space: nowrap;
				text-overflow: ellipsis;
			}
			& .en {
				min-width: 0;
				overflow: hidden;
				font-size: var(--t-meta);
				color: var(--glass-dim);
				white-space: nowrap;
				text-overflow: ellipsis;
			}
		}
	}

	/* ---------------------------------------------------------- the exhibit card */

	/* walking the hall while the wiki page is up: a small bar at the foot of the scene, left of the page */
	.wiki-walk {
		position: absolute;
		z-index: 30;
		bottom: var(--foot);
		right: calc(min(32rem, 44vw) + 1.7rem);
		display: flex;
		align-items: center;
		gap: 0.15rem;
		padding: 0.3rem;
		border-radius: 999px;
		font-size: 0.8rem;
		& button {
			display: inline-flex;
			align-items: center;
			gap: 0.3rem;
			border: 0;
			background: none;
			color: inherit;
			padding: 0.35rem 0.5rem;
			border-radius: 999px;
			cursor: pointer;
			&:hover {
				background: var(--glass-hover);
			}
		}
		& .count {
			padding: 0 0.4rem;
			font-variant-numeric: tabular-nums;
			color: var(--glass-dim);
		}
		& .material-symbols-outlined {
			font-size: 1.15rem;
		}
		@media (max-width: 760px) {
			right: auto;
			left: 50%;
			transform: translateX(-50%);
			bottom: calc(54vh + 0.6rem);
		}
	}

	.card {
		position: absolute;
		z-index: 26;
		right: var(--gap);
		bottom: var(--foot);
		width: var(--side-w);
		max-height: calc(100% - var(--top) - var(--foot) - 3.4rem);
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		border-radius: 22px;
		overflow: hidden;
		/* down: sunk a little and faded; it floats up into place, never slides across the scene */
		transform: translate3d(0, 2.2rem, 0) scale(0.97);
		transform-origin: bottom center;
		opacity: 0;
		visibility: hidden;
		transition: transform 0.55s var(--spring), opacity 0.3s ease, visibility 0s linear 0.55s;
		will-change: transform, opacity;
		&.open {
			transform: none;
			opacity: 1;
			visibility: visible;
			transition: transform 0.65s var(--spring) 0.08s, opacity 0.4s ease 0.08s, visibility 0s;
		}
		& header {
			display: flex;
			align-items: center;
			gap: 0.5rem;
			padding: 0.65rem 0.65rem 0.2rem 1rem;
		}
		& .chip {
			flex: 1;
			display: inline-flex;
			align-items: center;
			gap: 0.45rem;
			font-size: 0.72rem;
			font-weight: 600;
			color: var(--glass-dim);
			& i {
				width: 0.7rem;
				height: 0.7rem;
				border-radius: 50%;
				background: var(--nation);
				box-shadow: inset 0 0 0 0.5px rgb(0 0 0 / 0.25);
			}
		}
		& .mark {
			padding: 0.1em 0.55em;
			border-radius: 999px;
			font-size: 0.64rem;
			font-weight: 650;
			letter-spacing: 0.03em;
			&.relic {
				background: #b3261a;
				color: #f8e6c4;
			}
			/* a person's own item: indigo, as its seal on the stand is */
			&.relic.item {
				background: #1f3f7a;
				color: #e6ecfa;
			}
			&.type {
				border: 1px solid var(--glass-line);
				color: var(--glass-dim);
			}
		}
		& .sheet {
			min-height: 0;
			overflow: auto;
			overscroll-behavior: contain;
			scrollbar-width: thin;
			padding: 0.2rem 1rem 0.75rem;
			animation: rise-in 0.45s var(--spring) both;
		}
		& h2 {
			margin: 0.15rem 0 0;
			font-family: var(--serif);
			font-size: 1.6rem;
			font-weight: 600;
			line-height: 1.1;
			letter-spacing: -0.01em;
			& span {
				display: block;
				margin-top: 0.2rem;
				font-size: 0.9rem;
				font-weight: 500;
				color: var(--glass-dim);
			}
		}
		& .kind {
			margin: 0.45rem 0 0;
			font-size: 0.72rem;
			font-weight: 550;
			color: var(--glass-dim);
			& .dot {
				margin: 0 0.35em;
				opacity: 0.6;
			}
		}
		& .note {
			margin: 0.7rem 0 0;
			font-family: var(--serif);
			font-size: 0.9rem;
			line-height: 1.55;
			&.clamp {
				display: -webkit-box;
				-webkit-line-clamp: 4;
				line-clamp: 4;
				-webkit-box-orient: vertical;
				overflow: hidden;
			}
		}
		& .more {
			animation: rise-in 0.4s var(--spring) both;
			& dl {
				display: grid;
				grid-template-columns: auto minmax(0, 1fr);
				gap: 0.3rem 0.8rem;
				margin: 0.8rem 0 0;
				padding: 0.6rem 0;
				border-block: 1px solid var(--glass-line);
				font-size: 0.74rem;
				line-height: 1.35;
			}
			& dt {
				font-weight: 600;
				color: var(--glass-dim);
			}
			& dd {
				margin: 0;
			}
			& h3 {
				margin: 0.85rem 0 0.35rem;
				font-size: 0.64rem;
				font-weight: 700;
				letter-spacing: 0.06em;
				text-transform: uppercase;
				color: var(--fg-faint);
			}
			& ul {
				margin: 0;
				padding-left: 1.05rem;
				font-size: 0.8rem;
				line-height: 1.45;
			}
			& li + li {
				margin-top: 0.2rem;
			}
			& p {
				margin: 0;
				font-family: var(--serif);
				font-size: 0.86rem;
				line-height: 1.5;
			}
		}
		& .board {
			margin: 0.85rem 0 0;
			border-radius: 12px;
			overflow: hidden;
			background: #16161a;
			& img {
				display: block;
				aspect-ratio: 4 / 3;
				width: 100%;
				object-fit: contain;
			}
		}
		& .kin {
			display: flex;
			flex-wrap: wrap;
			gap: 0.35rem;
			&.row {
				margin-top: 0.8rem;
			}
			& button,
			& a {
				padding: 0.26rem 0.62rem;
				border: 1px solid var(--glass-line);
				border-radius: 999px;
				background: transparent;
				color: inherit;
				font: inherit;
				font-size: 0.74rem;
				text-decoration: none;
				cursor: pointer;
				transition: background 0.2s, border-color 0.2s;
				&:hover {
					background: var(--glass-hover);
				}
			}
			& .fam {
				border-color: color-mix(in srgb, var(--gold) 45%, transparent);
			}
		}
		& footer {
			display: flex;
			align-items: center;
			gap: 0.4rem;
			padding: 0.45rem 0.6rem 0.6rem;
			border-top: 1px solid var(--glass-line);
		}
		& .nav {
			display: grid;
			place-items: center;
			width: 2rem;
			height: 2rem;
			padding: 0;
			border: 0;
			border-radius: 50%;
			background: color-mix(in srgb, var(--fg) 7%, transparent);
			color: var(--glass-ink);
			cursor: pointer;
			transition: background 0.2s;
			&:hover {
				background: color-mix(in srgb, var(--fg) 14%, transparent);
			}
		}
		& .count {
			font-size: 0.72rem;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			color: var(--glass-dim);
		}
		& .more-toggle {
			margin-left: auto;
			display: inline-flex;
			align-items: center;
			gap: 0.1rem;
			padding: 0.25rem 0.4rem 0.25rem 0.7rem;
			border: 0;
			border-radius: 999px;
			background: transparent;
			color: var(--glass-dim);
			font: inherit;
			font-size: 0.74rem;
			font-weight: 600;
			cursor: pointer;
			&:hover {
				color: var(--glass-ink);
				background: var(--glass-hover);
			}
			& .material-symbols-outlined {
				font-size: 1rem;
			}
		}
	}

	@keyframes fade-in {
		from {
			opacity: 0;
		}
	}

	@keyframes pop-in {
		from {
			opacity: 0;
			transform: translate3d(0, -4px, 0) scale(0.97);
		}
	}

	@keyframes rise-in {
		from {
			opacity: 0;
			transform: translate3d(0, 0.45rem, 0);
		}
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.side,
		.side.open,
		.card,
		.card.open,
		.bar {
			transition-duration: 0.01s;
			transition-delay: 0s;
		}
		.card .sheet,
		.card .more,
		.menu {
			animation: none;
		}
	}

	/* ---------------------------------------------------------- phones: sheets from the foot */

	@media (max-width: 860px) {
		.stage {
			--gap: 0.5rem;
			/* below the language pill, which stays at the top right on phones */
			--top: calc(env(safe-area-inset-top) + 3.7rem);
			--side-w: auto;
			--foot: calc(4.1rem + var(--tabbar-space, 0px));
		}
		.bar {
			gap: 0.35rem;
			.side-open &,
			.carding & {
				right: var(--gap);
			}
			&.bottom {
				justify-content: flex-start;
				overflow-x: auto;
				flex-wrap: nowrap;
				scrollbar-width: none;
				mask-image: linear-gradient(to right, #000 88%, transparent);
				&::-webkit-scrollbar {
					display: none;
				}
				.side-open &,
				.carding & {
					opacity: 0;
					pointer-events: none;
					& .pill {
						pointer-events: none;
					}
				}
			}
		}
		.board-wrap {
			inset: calc(var(--top) + 6rem) var(--gap) calc(var(--gap) + var(--tabbar-space, 0px));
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
		.seg.views button {
			min-height: 2.4rem;
		}
		.pill.round {
			width: 2.5rem;
		}
		/* 16px keeps a phone from zooming the page when the search takes the caret */
		.find input {
			font-size: 16px;
		}
		.hour input {
			--h: 2.15rem;
			width: 6.5rem;
		}
		/* icon-only toggles, sorts, looks and cameras */
		.show .lbl,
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
		.views button {
			position: relative;
			padding: 0 0.55rem;
			gap: 0;
		}
		.pick {
			position: relative;
			width: 2.5rem;
			justify-content: center;
			padding: 0;
			gap: 0;
		}
		.menu {
			right: auto;
			left: 0;
			min-width: 14rem;
		}
		.seg.eras {
			max-width: calc(100vw - 1.5rem);
		}
		.side,
		.card {
			left: var(--gap);
			right: var(--gap);
			top: auto;
			width: auto;
			border-radius: 20px;
		}
		.side {
			height: min(70svh, 38rem);
			transform: translate3d(0, calc(100% + 2rem), 0);
		}
		.card {
			max-height: 56svh;
			transform: translate3d(0, calc(100% + 2rem), 0);
		}
		.side-open .explore-fab,
		.carding .explore-fab {
			opacity: 0;
			pointer-events: none;
		}
	}
</style>
