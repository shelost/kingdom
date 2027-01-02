<script lang="ts">
	import { browser } from '$app/environment';
	import ModelThumb from '$lib/components/ModelThumb.svelte';
	import { IDENT, tombPlaque } from '$lib/tombs';
	import { modelsOf } from '$lib/hallModels';
	import { page } from '$app/state';
	import { pushState, replaceState, afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import {
		PROFILES,
		byId,
		avatarOf,
		reignAvatarOf,
		jougwanAvatarOf,
		photoOf,
		nameOf,
		titleOf,
		koreanOf,
		isPlaceholderArt,
		KINGDOMS,
		kingdomName,
		kingdomFlag,
		ERA_TAG_META,
		ERA_TAG_IDS,
		colorOf,
		accentColorsOf,
		hangulInitial,
		regnalOf,
		isMonarch,
		wearsJougwanPortrait,
		groupLookOf,
		type Person
	} from '$lib/people';
	import {
		birthNameOf,
		monarchTitleParts,
		profileNameOf,
		wikiNameParts,
		wikiStyleOf
	} from '$lib/givenNames';
	import { ordinalSuffix, realmColor, kingdomFrameOf, frameDigitNudge } from '$lib/names';
	import { BATTLES, compareEventProfiles, eventShelf } from '$lib/events';
	import EventsDocument from '$lib/components/EventsDocument.svelte';
	import GodMaps from '$lib/components/GodMaps.svelte';
	import { reading } from '$lib/readingState.svelte';
	import {
		WIKI_KINDS,
		WIKI_KINGDOMS,
		kindOf,
		kindLabel,
		filterProfiles,
		isMythProfile,
		isSpoilerProfile,
		hasRealAvatar,
		hasConfirmedAvatar,
		groupByKind,
		groupByGodShelf,
		groupByKingdomOrder,
		groupByPowerTier,
		compareByPower,
		powerOf,
		beautyOf,
		compareByBeauty,
		groupByObjectKind,
		groupByCultureKind,
		cultureOriginTag,
		groupPlaces,
		groupPeoples,
		groupLanguages,
		foldWikiKind,
		LEGACY_OBJECT_SHELF,
		godTierLabel,
		godWikiOf,
		domainMarkOf,
		pantheonSideOf,
		pantheonBorderColor,
		parentPlaceOf,
		showsWikiAccent,
		clanSpotlightOf,
		groupMembersOf,
		civilizationCoverOf,
		famousFacesOf,
		hasCastFilter,
		castChips,
		withCast,
		ownersOf,
		wikiThumbRatio,
		wikiSubsOf,
		wikiSortsOf,
		isWikiSort,
		compareByYear,
		onShelf,
		matchesWikiSub,
		shelfKind,
		conceptKindOf,
		groupConceptShelf,
		originCivilizationOf,
		originLabelOf,
		groupShelfOf,
		isLegacyObjectKind,
		isStoryPresent,
		reignYearsOf,
		WIKI_WIDE_THUMB_KINDS,
		STORY_FILTER_OPTIONS,
		type WikiKind,
		type WikiFilters,
		type WikiSortId
	} from '$lib/wiki';

	/** The name that rises behind a portrait: hanja only, and short enough to stand in one column. */
	const cardName = (hanja: string | undefined) => (hanja && /^\p{Script=Han}{1,5}$/u.test(hanja) ? hanja : undefined);

	const WIDE_THUMB_KIND = new Set<string>([
		...WIKI_WIDE_THUMB_KINDS,
		'sword',
		'instrument',
		'clothing',
		'relic'
	]);
	import WikiPeek from '$lib/components/WikiPeek.svelte';
	import CardTag from '$lib/components/CardTag.svelte';
	import RelationHealth from '$lib/components/RelationHealth.svelte';
	import { editUi, EDIT_QUERY } from '$lib/editUi.svelte';
	import CastChips from '$lib/components/CastChips.svelte';
	import { HISTORICAL_TAG, TIE_META, tieStages, tieStageLabel } from '$lib/relations';
	import { bondStillOf } from '$lib/wikiScenes';
	import GlassSelect, { type GlassOption } from '$lib/components/GlassSelect.svelte';
	import WikiLibrary from '$lib/components/WikiLibrary.svelte';
	import WikiOrgPreview from '$lib/components/diagrams/WikiOrgPreview.svelte';
	import { chartsForWikiEntry } from '$lib/components/diagrams/wikiCharts';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { storyImg } from '$lib/img';
	import { cardLight } from '$lib/cardLight';
	import { MD_QUERY } from '$lib/wikiRaw';
	import GodIdCard from '$lib/components/GodIdCard.svelte';
	import { godCardOf } from '$lib/godRanks';
	import { ui } from '$lib/uiLang';
	import { relicPlates } from '$lib/relics';
	import RelicName from '$lib/components/RelicName.svelte';
	import type { Snapshot } from './$types';

	const INDEX_SCROLL_KEY = 'wiki:indexScroll';
	const DETAIL_SCROLL_KEY = 'wiki:detailScroll';
	const FILTERS_KEY = 'wiki:filters';
	const DENSITY_KEY = 'wiki:density';

	/** Query keys for the view, so a refresh or a shared link reopens it exactly. */
	const PARAM = {
		kind: 'type',
		sub: 'sub',
		sort: 'sort',
		kingdom: 'kingdom',
		tag: 'era',
		series: 'series',
		story: 'story',
		gender: 'gender',
		hat: 'hat',
		myth: 'myth',
		spoil: 'spoil',
		art: 'image',
		q: 'q',
		cast: 'with',
		id: 'id',
		full: 'full'
	} as const;

	const STORY_TITLES = new Set(STORY_FILTER_OPTIONS.map((o) => o.id));

	/** Person ids picked in the “with” chips; unknown ids are dropped. */
	function castFromList(raw: unknown): string[] {
		const ids = typeof raw === 'string' ? raw.split(',') : Array.isArray(raw) ? raw : [];
		return ids.filter((id): id is string => typeof id === 'string' && byId.has(id));
	}

	/** The filters a URL names; unknown values are dropped. */
	function filtersFromUrl(u: URL): Partial<WikiFilters> & { sort?: WikiSortId } {
		const get = (k: keyof typeof PARAM) => u.searchParams.get(PARAM[k]) ?? undefined;
		const out: Partial<WikiFilters> & { sort?: WikiSortId } = {};
		const k = get('kind');
		const folded = k ? foldWikiKind(k) : null;
		if (k && isLegacyObjectKind(k)) {
			out.kind = 'culture';
			out.sub = LEGACY_OBJECT_SHELF[k] ?? 'all';
		} else if (folded) {
			out.kind = folded.kind;
			if (folded.sub) out.sub = folded.sub;
		} else if (k && WIKI_KINDS.some((w) => w.id === k)) {
			out.kind = k as WikiKind;
		}
		const subRaw = get('sub');
		if (subRaw && subRaw !== 'all' && !out.sub) {
			const allowed = wikiSubsOf((out.kind ?? 'all') as WikiKind | 'all').map((x) => x.id);
			if (allowed.includes(subRaw)) out.sub = subRaw;
		}
		const sortRaw = get('sort');
		if (sortRaw && isWikiSort((out.kind ?? 'all') as WikiKind | 'all', sortRaw, out.sub ?? 'all'))
			out.sort = sortRaw;
		if (!out.sort && out.sub === 'general') out.sort = 'tiers';
		const kid = get('kingdom');
		if (kid && kid in KINGDOMS) out.kingdom = kid as WikiFilters['kingdom'];
		const t = get('tag');
		if (t && ERA_TAG_IDS.includes(t)) out.tag = t;
		const ser = get('series');
		if (ser === 'kfa' || ser === 'tgk') out.series = ser;
		const st = get('story');
		if (st && STORY_TITLES.has(st)) out.story = st;
		const g = get('gender');
		if (g === 'm' || g === 'f') out.gender = g;
		if (get('hat') === 'jougwan') out.hat = 'jougwan';
		if (get('myth') === 'myth') out.myth = 'myth';
		if (get('spoil') === 'hide') out.spoil = 'hide';
		const art = get('art');
		if (art === 'missing' || art === 'confirmed') out.art = art;
		const text = get('q');
		if (text) out.q = text;
		return out;
	}

	const fromUrl = filtersFromUrl(page.url);
	let kind = $state<WikiFilters['kind']>(fromUrl.kind ?? 'all');
	let sub = $state<WikiFilters['sub']>(fromUrl.sub ?? 'all');
	let sort = $state<WikiSortId>(fromUrl.sort ?? 'default');
	let kingdom = $state<WikiFilters['kingdom']>(fromUrl.kingdom ?? 'all');
	let tag = $state<WikiFilters['tag']>(fromUrl.tag ?? 'all');
	let series = $state<NonNullable<WikiFilters['series']>>(fromUrl.series ?? 'all');
	let story = $state<WikiFilters['story']>(fromUrl.story ?? 'all');
	let gender = $state<WikiFilters['gender']>(fromUrl.gender ?? 'all');
	let hat = $state<WikiFilters['hat']>(fromUrl.hat ?? 'all');
	let myth = $state<WikiFilters['myth']>(fromUrl.myth ?? 'all');
	let spoil = $state<NonNullable<WikiFilters['spoil']>>(fromUrl.spoil ?? 'all');
	let art = $state<WikiFilters['art']>(fromUrl.art ?? 'all');
	let q = $state(fromUrl.q ?? '');
	let cast = $state<string[]>(castFromList(page.url.searchParams.get(PARAM.cast)));
	let expanded = $state(page.url.searchParams.get(PARAM.full) === '1' && !!page.url.searchParams.get(PARAM.id));
	/** Compressed tiles by default; localStorage can still override on mount. */
	let compressed = $state(true);
	/** Events shelf: portrait cards, or the same timeline as /events. */
	let eventView = $state<'cards' | 'list'>('cards');
	/**
	 * Gods shelf: portraits, each god's staff card as the thumbnail, the gods in
	 * their domains on a flat cosmos, or their generations and genealogy.
	 */
	type GodView = 'portraits' | 'cards' | 'domains' | 'family';
	const GOD_VIEWS: GodView[] = ['portraits', 'cards', 'domains', 'family'];
	const GOD_VIEW_LABEL: Record<GodView, { en: string; ko: string }> = {
		portraits: { en: 'Portraits', ko: '초상' },
		cards: { en: 'ID cards', ko: '신분증' },
		domains: { en: 'Domains', ko: '영역' },
		family: { en: 'Family', ko: '계보' }
	};
	let godView = $state<GodView>('portraits');
	const GOD_VIEW_KEY = 'wiki:godview';
	function setGodView(v: GodView) {
		godView = v;
		try {
			localStorage.setItem(GOD_VIEW_KEY, v);
		} catch {
			/* ignore */
		}
	}
	let mounted = $state(false);
	let detailScrollEl = $state<HTMLElement | undefined>(undefined);
	/** Per-entry detail scroll tops while hopping related links. */
	let detailScrollById = $state<Record<string, number>>({});

	/**
	 * Selection is local state so the overlay opens on click even if shallow
	 * routing lags. URL `?id=` stays in sync for deep links / back-forward.
	 */
	let selectedId = $state<string | null>(page.url.searchParams.get(PARAM.id));
	let selected = $derived(selectedId ? (byId.get(selectedId) ?? null) : null);

	/** Kingdom narrows shelves whose entries belong to a country. Concepts, flowers and the nation list do not. */
	const KINGDOM_FILTER_KINDS = new Set<WikiFilters['kind']>([
		'all',
		'character',
		'god',
		'clan',
		'place',
		'city',
		'room',
		'organization',
		'animal',
		'group',
		'relationship',
		'object',
		'culture',
		'people',
		'language',
		'event'
	]);
	let showKingdomFilter = $derived(KINGDOM_FILTER_KINDS.has(kind));
	let showEraFilter = $derived(kind === 'character');
	let showSeriesFilter = $derived(kind === 'character' || kind === 'nation');
	let showStoryFilter = $derived(kind === 'character');
	let showGenderFilter = $derived(kind === 'character' || kind === 'god');
	let showHatFilter = $derived(kind === 'character' || kind === 'god');
	let mythSplit = $derived.by(() => {
		const pool = kind === 'all' ? PROFILES : PROFILES.filter((p) => kindOf(p) === kind);
		let n = 0;
		for (const p of pool) if (isMythProfile(p)) n++;
		return { myth: n, all: pool.length };
	});
	/** A shelf that mixes the myth layer with the chronicle. */
	let showMythFilter = $derived(mythSplit.myth > 0 && mythSplit.myth < mythSplit.all);
	let sortOptions = $derived(wikiSortsOf(kind, sub));
	let showSort = $derived(sortOptions.length > 1);

	/** Everything the main filters keep, before the “with” chips narrow it. */
	let base = $derived(
		filterProfiles({
			kind,
			sub,
			q,
			art,
			kingdom: showKingdomFilter ? kingdom : 'all',
			tag: showEraFilter ? tag : 'all',
			series: showSeriesFilter ? series : 'all',
			story: showStoryFilter ? story : 'all',
			gender: showGenderFilter ? gender : 'all',
			hat: showHatFilter ? hat : 'all',
			myth: showMythFilter ? myth : 'all',
			spoil
		})
	);
	let showCast = $derived(hasCastFilter(kind));
	let castOptions = $derived(showCast ? castChips(base) : []);
	let filtered = $derived(showCast ? withCast(base, cast) : base);
	/** The drawn god views keep every god in place; the filters only fade the rest. */
	let godMapView = $derived(kind === 'god' && (godView === 'domains' || godView === 'family'));
	let godShelfAll = $derived(
		godMapView
			? filterProfiles({
					kind: 'god',
					sub: 'all',
					q: '',
					art: 'all',
					kingdom: 'all',
					tag: 'all',
					series: 'all',
					story: 'all',
					gender: 'all',
					hat: 'all',
					myth: 'all',
					spoil
				})
			: []
	);
	/** Gods filter → class tiers with ensemble subgroups; characters can split by kingdom & order; else kind groups. */
	let sections = $derived.by((): {
		key: string;
		title: string;
		subtitle: string;
		items: Person[];
		subgroups?: { key: string; title: string; items: Person[] }[];
	}[] => {
		if (sort === 'nation') {
			return groupByKingdomOrder(
				filtered,
				reading.lang === 'ko',
				sub === 'general' ? compareByPower : undefined
			);
		}
		if (kind === 'character' && sort === 'beauty') {
			const ko = reading.lang === 'ko';
			const scored = filtered.filter((p) => beautyOf(p) != null).sort(compareByBeauty);
			const rest = filtered.filter((p) => beautyOf(p) == null).sort(compareByBeauty);
			return [
				{ key: 'beauty', title: ko ? '미모' : 'Beauty', subtitle: ko ? '아름다운 순' : 'Most beautiful first', items: scored },
				{ key: 'beauty-none', title: ko ? '미정' : 'Unscored', subtitle: '', items: rest }
			].filter((g) => g.items.length);
		}
		if (kind === 'character' && sub === 'general' && (sort === 'tiers' || sort === 'power')) {
			const ko = reading.lang === 'ko';
			if (sort === 'tiers') return groupByPowerTier(filtered, ko);
			return [
				{
					key: 'power',
					title: ko ? '무사' : 'Warriors',
					subtitle: ko ? '강한 순' : 'Strongest first',
					items: [...filtered].sort(compareByPower)
				}
			];
		}
		if (kind === 'event' && sort === 'year') {
			const ko = reading.lang === 'ko';
			return [
				{
					key: 'year',
					title: ko ? '연대' : 'Chronological',
					subtitle: '',
					items: filtered.filter((p) => p.event?.kind === 'battle').sort(compareEventProfiles)
				}
			];
		}
		if (kind === 'event') {
			return eventShelf(filtered, reading.lang === 'ko');
		}
		if (sort === 'year') {
			const ko = reading.lang === 'ko';
			return [
				{
					key: 'year',
					title: kind === 'nation' ? (ko ? '건국' : 'Founded') : ko ? '연대' : 'Year',
					subtitle: '',
					items: [...filtered].sort(compareByYear)
				}
			];
		}
		if (kind === 'god') {
			return groupByGodShelf(filtered).map((s) => ({
				key: s.key,
				title: s.title,
				subtitle: s.subtitle,
				items: s.items,
				subgroups: s.subgroups
			}));
		}
		if (kind === 'character' && sub === 'hojok') {
			const items = [...filtered].sort((a, b) => {
				const ao = a.hojokOrder ?? 1000;
				const bo = b.hojokOrder ?? 1000;
				if (ao !== bo) return ao - bo;
				return a.name.localeCompare(b.name);
			});
			return [
				{
					key: 'hojok',
					title: 'Hojok',
					subtitle: 'Numbered by the daughter Wang Geon married',
					items
				}
			];
		}
		/** Demigod founders share the Characters shelf — don't split them into a Gods heading. */
		if (kind === 'character') {
			return [
				{
					key: 'character',
					title: WIKI_KINDS.find((k) => k.id === 'character')?.plural ?? 'Characters',
					subtitle: '',
					items: filtered
				}
			];
		}
		/** Concepts: Beliefs / Eras / Figures / Games, then Ideas by faith (Musok, Buddhism…). */
		if (kind === 'concept') {
			return groupConceptShelf(filtered, reading.lang === 'ko');
		}
		/** Objects keep swords / instruments / clothing under their own headers. */
		if (kind === 'place' && sub === 'all') {
			return groupPlaces(filtered, reading.lang === 'ko');
		}
		if (kind === 'people' && sub === 'all') {
			return groupPeoples(filtered, reading.lang === 'ko');
		}
		/** Languages: Koreanic, Written, Sinitic, North & steppe, Japonic, Far lands. */
		if (kind === 'language' && sub === 'all') {
			return groupLanguages(filtered, reading.lang === 'ko');
		}
		/** Groups split into the people, the myths, and the offices. */
		if (kind === 'group') {
			const ko = reading.lang === 'ko';
			const shelves: { key: string; en: string; ko: string; sub: string }[] = [
				{ key: 'historical', en: 'Historical', ko: '역사', sub: 'Casts the chronicle keeps together' },
				{ key: 'myth', en: 'Myth', ko: '신화', sub: 'Gods, founders, and the stories told as true' },
				{
					key: 'position',
					en: 'Positions',
					ko: '직위',
					sub: 'Offices — Grand Commander, Chancellor, Marshal'
				}
			];
			return shelves
				.map((s) => ({
					key: s.key,
					title: ko ? s.ko : s.en,
					subtitle: ko ? '' : s.sub,
					items: filtered.filter((p) => groupShelfOf(p) === s.key)
				}))
				.filter((s) => s.items.length > 0);
		}
		if (kind === 'object') {
			const ko = reading.lang === 'ko';
			return groupByObjectKind(filtered).map((s) => ({
				key: s.key,
				title: ko ? s.titleKo : s.title,
				subtitle: '',
				items: s.items
			}));
		}
		if (kind === 'culture') {
			const ko = reading.lang === 'ko';
			return groupByCultureKind(filtered).map((s) => ({
				key: s.key,
				title: ko ? s.titleKo : s.title,
				subtitle: ko ? '' : s.sub,
				items: s.items
			}));
		}
		return groupByKind(filtered).map((g) => ({
			key: g.kind,
			title: WIKI_KINDS.find((k) => k.id === g.kind)?.plural ?? g.kind,
			subtitle: '',
			items: g.items
		}));
	});
	let activeFilterCount = $derived(
		(kind !== 'all' ? 1 : 0) +
			(sub !== 'all' ? 1 : 0) +
			(showKingdomFilter && kingdom !== 'all' ? 1 : 0) +
			(showEraFilter && tag !== 'all' ? 1 : 0) +
			(showSeriesFilter && series !== 'all' ? 1 : 0) +
			(showStoryFilter && story !== 'all' ? 1 : 0) +
			(showGenderFilter && gender !== 'all' ? 1 : 0) +
			(showHatFilter && hat !== 'all' ? 1 : 0) +
			(showMythFilter && myth !== 'all' ? 1 : 0) +
			(spoil === 'hide' ? 1 : 0) +
			(art !== 'all' ? 1 : 0) +
			(showCast && cast.length ? 1 : 0) +
			(q.trim() ? 1 : 0)
	);

	function readStoredFilters() {
		if (!browser) return;
		try {
			const raw = sessionStorage.getItem(FILTERS_KEY);
			if (!raw) return;
			const v = JSON.parse(raw) as Partial<WikiFilters> & { cast?: unknown };
			const folded = v.kind ? foldWikiKind(v.kind) : null;
			if (v.kind && isLegacyObjectKind(v.kind)) {
				kind = 'culture';
				sub = LEGACY_OBJECT_SHELF[v.kind] ?? 'all';
			} else if (folded) {
				kind = folded.kind;
				sub = folded.sub ?? 'all';
			} else {
				if (v.kind && WIKI_KINDS.some((w) => w.id === v.kind)) kind = v.kind;
				if (typeof v.sub === 'string') {
					const allowed = wikiSubsOf(kind).map((x) => x.id);
					sub = v.sub === 'all' || allowed.includes(v.sub) ? v.sub : 'all';
				}
			}
			cast = castFromList(v.cast);
			if (v.kingdom && v.kingdom in KINGDOMS) kingdom = v.kingdom;
			if (typeof (v as { sort?: string }).sort === 'string' && isWikiSort(kind, (v as { sort?: string }).sort!, sub)) {
				sort = (v as { sort: WikiSortId }).sort;
			} else {
				sort = 'default';
			}
			if (v.tag) tag = v.tag;
			if (v.series === 'kfa' || v.series === 'tgk' || v.series === 'all') series = v.series;
			if (typeof v.story === 'string' && (v.story === 'all' || STORY_TITLES.has(v.story))) {
				story = v.story;
			}
			if (v.gender) gender = v.gender;
			if (v.hat === 'jougwan' || v.hat === 'all') hat = v.hat;
			if (v.myth === 'myth' || v.myth === 'all') myth = v.myth;
			if (v.spoil === 'hide' || v.spoil === 'all') spoil = v.spoil;
			if (v.art === 'missing' || v.art === 'confirmed' || v.art === 'all') art = v.art;
			if (kind !== 'character' && kind !== 'god' && kind !== 'all') gender = 'all';
			if (kind !== 'character' && kind !== 'god') hat = 'all';
			// Do not restore `q` — sticky search (e.g. "go") hid most gods/nations.
		} catch {
			/* ignore */
		}
	}

	function persistFilters() {
		if (!browser) return;
		sessionStorage.setItem(
			FILTERS_KEY,
			JSON.stringify({ kind, sub, sort, kingdom, tag, series, story, gender, hat, myth, art, spoil, cast })
		);
	}

	function onKindChange() {
		if (kind !== 'character' && kind !== 'god' && kind !== 'all') gender = 'all';
		if (kind !== 'character' && kind !== 'god') hat = 'all';
		if (kind !== 'character' && kind !== 'nation') series = 'all';
		if (!isWikiSort(kind, sort)) sort = 'default';
		// Sub-chips are per category; leave them when the category changes.
		sub = 'all';
		// People picked for one kind mean nothing to the next.
		cast = [];
		persistFilters();
	}

	function onSubChange() {
		if (sub === 'general') {
			if (sort === 'default' || sort === 'year') sort = 'tiers';
		} else if (sort === 'power' || sort === 'episodes' || sort === 'tiers') {
			sort = 'default';
		}
		persistFilters();
	}

	/** Era chip counts — characters only (eras are not applied to other kinds). */
	function tagCount(t: string | 'all'): number {
		const chars = PROFILES.filter((p) => kindOf(p) === 'character');
		if (t === 'all') return chars.length;
		return chars.filter((p) => (p.tags ?? []).includes(t)).length;
	}

	/** Gender chip counts — characters & gods (mortal + divine). */
	function hatCount(h: WikiFilters['hat']): number {
		const pool = PROFILES.filter((p) =>
			kind === 'god' ? kindOf(p) === 'god' : kindOf(p) === 'character'
		);
		if (h === 'all') return pool.length;
		return pool.filter((p) => wearsJougwanPortrait(p)).length;
	}

	function mythCount(m: WikiFilters['myth']): number {
		if (m === 'all') return mythSplit.all;
		return mythSplit.myth;
	}

	function genderCount(g: WikiFilters['gender']): number {
		const pool = PROFILES.filter((p) => {
			if (kind === 'character') return kindOf(p) === 'character';
			if (kind === 'god') return kindOf(p) === 'god';
			return kindOf(p) === 'character' || kindOf(p) === 'god';
		});
		if (g === 'all') return pool.length;
		return pool.filter((p) => p.gender === g).length;
	}

	function artPool(): Person[] {
		return kind === 'all' ? PROFILES : PROFILES.filter((p) => kindOf(p) === kind);
	}

	let artOptions = $derived<GlassOption<WikiFilters['art']>[]>([
		{ value: 'all', label: 'All', count: artPool().length },
		{
			value: 'confirmed',
			label: 'Confirmed',
			hint: 'Transparent cutouts only',
			count: artPool().filter((p) => hasConfirmedAvatar(p)).length
		},
		{
			value: 'missing',
			label: 'No image',
			count: artPool().filter((p) => !hasRealAvatar(p)).length
		}
	]);

	function saveIndexScroll() {
		if (!browser) return;
		sessionStorage.setItem(INDEX_SCROLL_KEY, String(window.scrollY));
	}

	function restoreIndexScroll() {
		if (!browser) return;
		const raw = sessionStorage.getItem(INDEX_SCROLL_KEY);
		const y = raw ? Number(raw) : 0;
		requestAnimationFrame(() => {
			window.scrollTo({ top: Number.isFinite(y) ? y : 0, behavior: 'instant' as ScrollBehavior });
		});
	}

	function saveDetailScroll(id: string | null) {
		if (!browser || !id || !detailScrollEl) return;
		detailScrollById[id] = detailScrollEl.scrollTop;
		sessionStorage.setItem(DETAIL_SCROLL_KEY, JSON.stringify(detailScrollById));
	}

	/** Scroll the entry back to where it was, retrying for a few frames while its body is still laying out. */
	function restoreDetailScroll(id: string) {
		if (!browser) return;
		const y = detailScrollById[id] ?? 0;
		let tries = 30;
		const apply = () => {
			if (selectedId !== id) return;
			if (detailScrollEl) detailScrollEl.scrollTop = y;
			if (detailScrollEl && Math.abs(detailScrollEl.scrollTop - y) < 2) return;
			if (tries-- > 0) requestAnimationFrame(apply);
		};
		requestAnimationFrame(apply);
	}

	/** The query for the current view, with entry `id` open (or none), without its `?`. */
	function queryFor(id: string | null): string {
		const params = new URLSearchParams();
		if (kind !== 'all') params.set(PARAM.kind, kind);
		if (sub !== 'all') params.set(PARAM.sub, sub);
		if (sort !== 'default') params.set(PARAM.sort, sort);
		if (kingdom !== 'all') params.set(PARAM.kingdom, kingdom);
		if (tag !== 'all') params.set(PARAM.tag, tag);
		if (series !== 'all') params.set(PARAM.series, series);
		if (story !== 'all') params.set(PARAM.story, story);
		if (gender !== 'all') params.set(PARAM.gender, gender);
		if (hat !== 'all') params.set(PARAM.hat, hat);
		if (myth !== 'all') params.set(PARAM.myth, myth);
		if (spoil === 'hide') params.set(PARAM.spoil, 'hide');
		if (art !== 'all') params.set(PARAM.art, art);
		if (showCast && cast.length) params.set(PARAM.cast, cast.join(','));
		if (q.trim()) params.set(PARAM.q, q.trim());
		if (id) params.set(PARAM.id, id);
		if (id && expanded) params.set(PARAM.full, '1');
		/* The entry turned over to its md file (WikiDetail) stays turned from one entry to the next. */
		if (id && browser && new URL(location.href).searchParams.get(MD_QUERY) === '1') params.set(MD_QUERY, '1');
		if (editUi.enabled) params.set(EDIT_QUERY, 'true');
		return params.toString();
	}

	/** On refresh the open entry keeps its place; the page behind it is restored by the router. */
	function onPageHide() {
		if (selectedId) saveDetailScroll(selectedId);
	}

	/** After hydrate — session filters must not diverge SSR HTML from the first client paint. */
	function persistDensity() {
		if (!browser) return;
		try {
			localStorage.setItem(DENSITY_KEY, compressed ? 'compressed' : 'comfortable');
		} catch {
			/* ignore */
		}
	}

	onMount(() => {
		// A URL that names its filters wins; a bare /wiki falls back to the last session's.
		if (!Object.keys(fromUrl).length && !cast.length) readStoredFilters();
		persistFilters();
		try {
			const storedGodView = localStorage.getItem(GOD_VIEW_KEY) as GodView | null;
			if (storedGodView && GOD_VIEWS.includes(storedGodView)) godView = storedGodView;
			const dens = localStorage.getItem(DENSITY_KEY);
			if (dens === 'comfortable') compressed = false;
			else if (dens === 'compressed') compressed = true;
		} catch {
			/* ignore */
		}
		try {
			const raw = sessionStorage.getItem(DETAIL_SCROLL_KEY);
			if (raw) detailScrollById = JSON.parse(raw) as Record<string, number>;
		} catch {
			/* ignore */
		}
		if (selectedId) restoreDetailScroll(selectedId);
		mounted = true;
	});

	/** Filters, search and full-screen ride in the address bar without adding history steps. */
	$effect(() => {
		const query = queryFor(selectedId);
		if (!mounted) return;
		const t = setTimeout(() => {
			if (location.search.slice(1) === query) return;
			try {
				if (query) replaceState(resolve(`/wiki?${query}`), {});
				else replaceState(resolve('/wiki'), {});
			} catch {
				/* history API unavailable */
			}
		}, 250);
		return () => clearTimeout(t);
	});

	/**
	 * Adopt `?id=` from a URL for deep links / full navigations.
	 * Intentionally does NOT run on our own `pushState` (Kit never fires
	 * afterNavigate for shallow history) — local `selectedId` already leads.
	 */
	function adoptIdFromUrl(nextId: string | null, opts?: { restoreIndex?: boolean }) {
		if (nextId === selectedId) {
			if (nextId) restoreDetailScroll(nextId);
			return;
		}
		const hadId = !!selectedId;
		selectedId = nextId;
		expanded = false;
		if (opts?.restoreIndex && hadId && !nextId) restoreIndexScroll();
		if (nextId) restoreDetailScroll(nextId);
	}

	afterNavigate(({ type, from, to }) => {
		if (!browser || !to?.url) return;
		const wikiPath = resolve('/wiki');
		const toWiki = to.url.pathname === '/wiki' || to.url.pathname === wikiPath;
		if (!toWiki) return;
		// Skip `enter`: selectedId is already seeded from page.url on init.
		// Re-adopting here can wipe a click that landed before afterNavigate ran.
		// Shallow back/forward is handled in onPopState (pushState never fires this).
		if (type !== 'link' && type !== 'goto' && type !== 'popstate') return;
		const fromWiki = from?.url?.pathname === '/wiki' || from?.url?.pathname === wikiPath;
		const hadId = !!from?.url?.searchParams?.get('id');
		const nextId = to.url.searchParams.get('id');
		adoptIdFromUrl(nextId, { restoreIndex: fromWiki && hadId && !nextId });
	});

	/**
	 * Shallow history (our pushState overlays): Kit updates the address bar but
	 * does not run afterNavigate. Read `location` — not `page.url` — as source.
	 */
	function onPopState() {
		if (!browser) return;
		const wikiPath = resolve('/wiki');
		const path = location.pathname;
		if (path !== '/wiki' && path !== wikiPath) return;
		const nextId = new URL(location.href).searchParams.get('id');
		adoptIdFromUrl(nextId, { restoreIndex: true });
	}

	/** Keep `?id=` in the address bar (deep links, share, history). Best-effort. */
	function syncUrl(id: string | null) {
		if (!browser) return;
		try {
			const query = queryFor(id);
			if (query) pushState(resolve(`/wiki?${query}`), {});
			else pushState(resolve('/wiki'), {});
		} catch {
			/* history API unavailable — overlay still works from local state */
		}
	}

	function openEntry(id: string) {
		if (!id) return;
		if (selectedId) saveDetailScroll(selectedId);
		else saveIndexScroll();
		// Following a link inside a full-screen entry stays full-screen, like a wiki page.
		if (!selectedId) expanded = false;
		persistFilters();
		// Open immediately — do not wait for pushState / page.url.
		selectedId = id;
		syncUrl(id);
	}

	function clearEntry() {
		if (selectedId) saveDetailScroll(selectedId);
		expanded = false;
		selectedId = null;
		syncUrl(null);
		restoreIndexScroll();
	}

	function expandEntry() {
		expanded = true;
	}

	function collapseEntry() {
		expanded = false;
	}

	function onKey(e: KeyboardEvent) {
		if (e.key !== 'Escape') return;
		if (!selectedId) return;
		if (expanded) collapseEntry();
		else clearEntry();
	}

	let koMode = $derived(reading.lang === 'ko');
	let eventBattles = $derived.by(() => {
		if (kind !== 'event') return [];
		const ids = new Set(
			filtered
				.filter((p) => p.event?.kind === 'battle')
				.map((p) => p.id.replace(/^event-/, ''))
		);
		return BATTLES.filter((b) => ids.has(b.id));
	});
	function eventMen(
		commanders: { name: string; side: string; personId?: string }[],
		sides: string[],
		year?: number
	) {
		const want = new Set(sides);
		return commanders
			.filter((c) => want.has(c.side))
			.slice(0, 5)
			.map((c) => {
				const person = c.personId ? byId.get(c.personId) : undefined;
				const name = person ? nameOf(person, year) : c.name;
				const art = person ? avatarOf(person, undefined, year) : null;
				return { name, art, initial: name.slice(0, 1) };
			});
	}
	const EVENT_MARK: Record<string, string> = {
		siege: 'castle',
		field: 'swords',
		ambush: 'crisis_alert',
		naval: 'sailing',
		raid: 'sprint'
	};

	/** Nations that actually appear on this shelf. The selected one stays even if the shelf changes under it. */
	let kingdomOptions = $derived.by(() => {
		const pool = PROFILES.filter((p) => {
			if (kind === 'all') return true;
			return onShelf(p, kind);
		});
		const scoped = sub === 'all' ? pool : pool.filter((p) => matchesWikiSub(p, kind, sub));
		const counts = new Map<Person['kingdom'], number>();
		for (const p of scoped) counts.set(p.kingdom, (counts.get(p.kingdom) ?? 0) + 1);
		const order: Person['kingdom'][] = [...WIKI_KINGDOMS, 'other', 'underworld'];
		const seen = new Set<Person['kingdom']>();
		const opts: { value: WikiFilters['kingdom']; label: string }[] = [
			{ value: 'all', label: koMode ? '전체' : 'All' }
		];
		const push = (kid: Person['kingdom']) => {
			if (seen.has(kid)) return;
			const n = counts.get(kid) ?? 0;
			if (n === 0 && kingdom !== kid) return;
			seen.add(kid);
			const label =
				kid === 'jolbon' && !koMode ? 'Jolbon' : kingdomName(kid, koMode ? 'ko' : 'en');
			opts.push({ value: kid, label });
		};
		for (const kid of order) push(kid);
		for (const kid of counts.keys()) push(kid);
		return opts;
	});

	const ERA_OPTIONS: GlassOption<WikiFilters['tag']>[] = [
		{ value: 'all', label: 'Any era', count: tagCount('all') },
		...ERA_TAG_IDS.map((tid) => ({
			value: tid,
			label: ERA_TAG_META[tid]?.label ?? tid,
			count: tagCount(tid),
			hint: ERA_TAG_META[tid]?.hint
		}))
	];

	const STORY_OPTIONS: GlassOption<WikiFilters['story']>[] = [
		{
			value: 'all',
			label: 'Any story',
			count: PROFILES.filter((p) => kindOf(p) === 'character').length
		},
		...STORY_FILTER_OPTIONS.map((o) => ({
			value: o.id,
			label: o.label,
			count: o.count
		}))
	];

	let genderOptions = $derived<GlassOption<WikiFilters['gender']>[]>([
		{ value: 'all', label: 'All', count: genderCount('all') },
		{ value: 'm', label: 'Men', count: genderCount('m') },
		{ value: 'f', label: 'Women', count: genderCount('f') }
	]);

	let hatOptions = $derived<GlassOption<WikiFilters['hat']>[]>([
		{ value: 'all', label: 'All', count: hatCount('all') },
		{ value: 'jougwan', label: ui('Jougwan'), count: hatCount('jougwan') }
	]);
	let mythOptions = $derived<GlassOption<WikiFilters['myth']>[]>([
		{ value: 'all', label: 'All', count: mythCount('all') },
		{ value: 'myth', label: ui('Myth'), count: mythCount('myth') }
	]);
	let spoilOptions = $derived<GlassOption<'all' | 'hide'>[]>([
		{ value: 'all', label: 'All', count: PROFILES.length },
		{
			value: 'hide',
			label: ui('Hide spoilers'),
			count: PROFILES.filter((p) => !isSpoilerProfile(p)).length
		}
	]);

	type WikiSnap = {
		kind: WikiFilters['kind'];
		sort?: WikiSortId;
		kingdom: WikiFilters['kingdom'];
		tag: WikiFilters['tag'];
		story: WikiFilters['story'];
		gender: WikiFilters['gender'];
		hat: WikiFilters['hat'];
		art: WikiFilters['art'];
		spoil: 'all' | 'hide';
		q: string;
		cast: string[];
		indexScroll: number;
		detailScrollById: Record<string, number>;
		expanded: boolean;
	};

	export const snapshot: Snapshot<WikiSnap> = {
		capture: () => {
			if (selectedId && detailScrollEl) {
				detailScrollById[selectedId] = detailScrollEl.scrollTop;
			}
			return {
				kind,
				sort,
				kingdom,
				tag,
				story,
				gender,
				hat,
				art,
				spoil,
				q,
				cast: [...cast],
				indexScroll: browser ? window.scrollY : 0,
				detailScrollById: { ...detailScrollById },
				expanded
			};
		},
		restore: (value) => {
			kind = value.kind;
			sort = value.sort && isWikiSort(value.kind, value.sort, sub) ? value.sort : 'default';
			kingdom = value.kingdom;
			tag = value.tag ?? 'all';
			story =
				typeof value.story === 'string' &&
				(value.story === 'all' || STORY_TITLES.has(value.story))
					? value.story
					: 'all';
			gender = value.gender ?? 'all';
			hat = value.hat === 'jougwan' ? 'jougwan' : 'all';
			spoil = value.spoil === 'hide' ? 'hide' : 'all';
			art =
				value.art === 'missing' || value.art === 'confirmed' || value.art === 'all'
					? value.art
					: 'all';
			if (kind !== 'character' && kind !== 'god' && kind !== 'all') gender = 'all';
			if (kind !== 'character') hat = 'all';
			q = value.q ?? '';
			cast = castFromList(value.cast);
			detailScrollById = value.detailScrollById ?? {};
			expanded = !!value.expanded;
			if (browser) {
				sessionStorage.setItem(INDEX_SCROLL_KEY, String(value.indexScroll ?? 0));
				sessionStorage.setItem(DETAIL_SCROLL_KEY, JSON.stringify(detailScrollById));
				if (!page.url.searchParams.get('id')) {
					requestAnimationFrame(() => {
						window.scrollTo({
							top: value.indexScroll ?? 0,
							behavior: 'instant' as ScrollBehavior
						});
					});
				}
			}
		}
	};
</script>

<svelte:head>
	<title
		>{selected ? `${profileNameOf(selected)} · Wiki` : 'Wiki · King for All'}</title
	>
	<!-- An open profile describes itself ($lib/server/share): its own line, its portrait on the share card. -->
	{#if !selected}
		<meta
			name="description"
			content="Wiki of every profile in the chronicle — characters, gods, animals, flowers, places, nations, clans, organizations, concepts, and relationships."
		/>
	{/if}
</svelte:head>

<svelte:window onkeydown={onKey} onpopstate={onPopState} onpagehide={onPageHide} />


<main class="wiki" class:dimmed={!!selectedId}>
	<SiteNavSpace />
	<WikiLibrary bind:kind bind:sub bind:q onKind={onKindChange} onSub={onSubChange} />

	<section class="browse" aria-label="Wiki results" {@attach cardLight}>
		<div class="browse-main">
		<div class="filters">
			{#if showKingdomFilter}
				<div class="chip-row" role="group" aria-label={ui('Kingdom')}>
					<span class="chip-label">{ui('Kingdom')}</span>
					{#each kingdomOptions as opt (opt.value)}
						<button
							type="button"
							class:on={kingdom === opt.value}
							aria-pressed={kingdom === opt.value}
							onclick={() => {
								kingdom = opt.value;
								persistFilters();
							}}>{opt.label}</button
						>
					{/each}
				</div>
			{/if}
			{#if showSeriesFilter}
				<div class="chip-row" role="group" aria-label={ui('Series')}>
					<span class="chip-label">{ui('Series')}</span>
					<button
						type="button"
						class:on={series === 'all'}
						aria-pressed={series === 'all'}
						onclick={() => {
							series = 'all';
							persistFilters();
						}}>All</button
					>
					<button
						type="button"
						class:on={series === 'kfa'}
						aria-pressed={series === 'kfa'}
						onclick={() => {
							series = 'kfa';
							persistFilters();
						}}>KFA</button
					>
					<button
						type="button"
						class:on={series === 'tgk'}
						aria-pressed={series === 'tgk'}
						onclick={() => {
							series = 'tgk';
							persistFilters();
						}}>TGK</button
					>
				</div>
			{/if}
			{#if showEraFilter}
				<div class="chip-row" role="group" aria-label={ui('Era')}>
					<span class="chip-label">{ui('Era')}</span>
					{#each ERA_OPTIONS as opt (opt.value)}
						<button
							type="button"
							class:on={tag === opt.value}
							aria-pressed={tag === opt.value}
							title={opt.hint}
							onclick={() => {
								tag = opt.value;
								persistFilters();
							}}>{opt.label}</button
						>
					{/each}
				</div>
			{/if}
			{#if showGenderFilter}
				<div class="chip-row" role="group" aria-label={ui('Gender')}>
					<span class="chip-label">{ui('Gender')}</span>
					{#each genderOptions as opt (opt.value)}
						<button
							type="button"
							class:on={gender === opt.value}
							aria-pressed={gender === opt.value}
							onclick={() => {
								gender = opt.value;
								persistFilters();
							}}>{opt.label}</button
						>
					{/each}
				</div>
			{/if}
			{#if showMythFilter}
				<div class="chip-row" role="group" aria-label={ui('Myth')}>
					<span class="chip-label">{ui('Myth')}</span>
					{#each mythOptions as opt (opt.value)}
						<button
							type="button"
							class:on={myth === opt.value}
							aria-pressed={myth === opt.value}
							onclick={() => {
								myth = opt.value;
								persistFilters();
							}}>{opt.label}</button
						>
					{/each}
				</div>
			{/if}
			{#if showHatFilter}
				<div class="chip-row" role="group" aria-label={ui('Cap')}>
					<span class="chip-label">{ui('Cap')}</span>
					{#each hatOptions as opt (opt.value)}
						<button
							type="button"
							class:on={hat === opt.value}
							aria-pressed={hat === opt.value}
							onclick={() => {
								hat = opt.value;
								persistFilters();
							}}>{opt.label}</button
						>
					{/each}
				</div>
			{/if}
			<div class="chip-row" role="group" aria-label={ui('Spoilers')}>
				<span class="chip-label">{ui('Spoilers')}</span>
				{#each spoilOptions as opt (opt.value)}
					<button
						type="button"
						class={{ on: spoil === opt.value }}
						aria-pressed={spoil === opt.value}
						onclick={() => {
							spoil = opt.value;
							persistFilters();
						}}>{opt.label}</button
					>
				{/each}
			</div>
			<div class="chip-row" role="group" aria-label={ui('Image')}>
				<span class="chip-label">{ui('Image')}</span>
				{#each artOptions as opt (opt.value)}
					<button
						type="button"
						class:on={art === opt.value}
						aria-pressed={art === opt.value}
						title={opt.hint}
						onclick={() => {
							art = opt.value;
							persistFilters();
						}}>{opt.label}</button
					>
				{/each}
			</div>
			{#if showSort}
				<div class="chip-row" role="group" aria-label={ui('Sort')}>
					<span class="chip-label">{ui('Sort')}</span>
					{#each sortOptions as opt (opt.id)}
						<button
							type="button"
							class:on={sort === opt.id}
							aria-pressed={sort === opt.id}
							onclick={() => {
								sort = opt.id;
								persistFilters();
							}}>{koMode ? opt.ko : opt.en}</button
						>
					{/each}
				</div>
			{/if}
			{#if showStoryFilter}
				<div class="story-filter">
					<GlassSelect
						label="Story"
						bind:value={story}
						options={STORY_OPTIONS}
						onchange={persistFilters}
					/>
				</div>
			{/if}
		</div>
		<div class="count-row">
			<p class="count" aria-live="polite">
				{filtered.length}
				{filtered.length === 1 ? 'entry' : 'entries'}
				{#if activeFilterCount > 0}
					<span>matched</span>
				{/if}
				<span class="sort-hint"
					>{sort === 'tiers'
						? '· by tier'
						: sort === 'power'
						? '· by power'
						: sort === 'beauty'
						? '· by beauty'
						: sort === 'nation'
							? sub === 'general'
								? '· by kingdom'
								: '· by nation'
						: sort === 'episodes'
							? '· by episodes'
						: sort === 'year'
							? kind === 'nation'
								? '· by founding'
								: '· by year'
							: kind === 'god'
								? '· by group & realm'
								: kind === 'clan'
									? '· by members'
									: kind === 'character'
										? '· by episodes'
										: kind === 'group' || kind === 'concept' || kind === 'place' || kind === 'object' || kind === 'culture' || kind === 'people' || kind === 'language'
											? '· by shelf'
											: '· by relevance'}</span
				>
				<a class="grade-link" href={resolve('/grade')}>Grade</a>
			</p>
			{#if kind === 'event'}
				<span class="density-mode" role="group" aria-label={koMode ? '보기' : 'Events layout'}>
					<button
						type="button"
						aria-pressed={eventView === 'cards'}
						onclick={() => (eventView = 'cards')}>{koMode ? '카드' : 'Cards'}</button
					>
					<button
						type="button"
						aria-pressed={eventView === 'list'}
						onclick={() => (eventView = 'list')}>{koMode ? '연표' : 'List'}</button
					>
				</span>
			{/if}
			{#if kind === 'god'}
				<span class="density-mode" role="group" aria-label={koMode ? '보기' : 'Gods view'}>
					{#each GOD_VIEWS as v (v)}
						<button type="button" aria-pressed={godView === v} onclick={() => setGodView(v)}
							>{koMode ? GOD_VIEW_LABEL[v].ko : GOD_VIEW_LABEL[v].en}</button
						>
					{/each}
				</span>
			{/if}
			{#if !godMapView}
			<span class="density-mode" role="group" aria-label={ui('Card density')}>
				<button
					type="button"
					aria-pressed={!compressed}
					onclick={() => {
						compressed = false;
						persistDensity();
					}}>{ui('Comfortable')}</button
				>
				<button
					type="button"
					aria-pressed={compressed}
					onclick={() => {
						compressed = true;
						persistDensity();
					}}>{ui('Compressed')}</button
				>
			</span>
			{/if}
		</div>

		{#if showCast && castOptions.length}
			<CastChips chips={castOptions} bind:selected={cast} onchange={persistFilters} />
		{/if}

		{#if godMapView}
			<GodMaps
				view={godView === 'family' ? 'family' : 'domains'}
				all={godShelfAll}
				shown={filtered}
				ko={koMode}
				onOpen={openEntry}
			/>
		{:else if filtered.length === 0}
			<p class="no-results">
				{art === 'missing'
					? 'Nothing in this type is missing a portrait. Set Type to All.'
					: art === 'confirmed'
						? 'Nothing in this type has a confirmed cutout. Painted backgrounds stay out of this filter.'
						: 'Nothing matches. Widen the filters or clear the search.'}
			</p>
		{:else if kind === 'event' && eventView === 'list'}
			<EventsDocument
				battles={eventBattles}
				sort="year"
				onOpen={openEntry}
			/>
		{:else}
			{#each sections as section, si (section.key)}
				<section class="group" class:tier-group={kind === 'god' || sort === 'tiers'}>
					<header class="group-head">
						<h2>
							{section.title}
							<span>{section.items.length}</span>
						</h2>
						{#if section.subtitle}
							<p class="group-sub">{section.subtitle}</p>
						{/if}
					</header>
					<ul
						class="grid"
						class:event-board={kind === 'event'}
						class:id-cards={kind === 'god' && godView === 'cards'}
						class:dense={compressed}
						class:culture-thumbs={compressed && kind === 'culture'}
						class:thumbs-wide={compressed &&
							(kind === 'concept' ||
								kind === 'group' ||
								kind === 'clan' ||
								WIDE_THUMB_KIND.has(section.key))}
					>
					{#each section.subgroups ?? [{ key: 'all', title: '', items: section.items }] as block, bi (block.key)}
						{#if block.title}
							<li class="grid-span">
								<h3 class="god-subgroup">{block.title}</h3>
							</li>
						{/if}
						{#each block.items as p, i (p.id)}
							{@const kc = { ...(KINGDOMS[p.kingdom] ?? KINGDOMS.other), color: colorOf(p) }}
							{@const accents = accentColorsOf(p)}
							{@const showAccent = showsWikiAccent(p)}
							{@const cardKind = kindOf(p)}
							{@const originCiv =
								cardKind === 'concept' && conceptKindOf(p) === 'belief'
									? originCivilizationOf(p)
									: undefined}
							{@const sphereTag = shelfKind(p) === 'culture' ? cultureOriginTag(p, koMode ? 'ko' : 'en') : undefined}
							{@const originTag = originCiv
								? originLabelOf(p, koMode ? 'ko' : 'en')
								: sphereTag?.label}
							{@const originTint = originCiv?.color ?? sphereTag?.color}
							{@const bondStill =
								cardKind === 'relationship' && !p.avatar ? bondStillOf(p) : undefined}
							{@const monarch = isMonarch(p)}
							{@const hatLook = hat === 'jougwan' && wearsJougwanPortrait(p)}
							{@const monarchLook =
								monarch && (sub === 'monarch' || (kind === 'character' && sort === 'nation'))}
							{@const art =
								bondStill ??
								(hatLook ? jougwanAvatarOf(p) : monarchLook ? reignAvatarOf(p) : avatarOf(p))}
							{@const frame = kingdomFrameOf(p.kingdom)}
							{@const digitNudge = frameDigitNudge(frame)}
							{@const parentPlace = cardKind === 'place' ? parentPlaceOf(p) : undefined}
							{@const isNationCard = cardKind === 'nation' || cardKind === 'people'}
							{@const isObjectCard = cardKind === 'animal' || cardKind === 'object'}
							{@const isBondCard = cardKind === 'relationship' && (!!p.avatar || !!bondStill)}
							{@const isOrgCard = cardKind === 'organization'}
							{@const isGroupCard = cardKind === 'group'}
							{@const isClanCard = cardKind === 'clan'}
							{@const groupStillArt =
								(isOrgCard || isGroupCard || isClanCard) && art && !isPlaceholderArt(art)
									? art
									: undefined}
							{@const isGroupStill = !!groupStillArt}
							{@const stages = cardKind === 'relationship' ? tieStages(p) : []}
							{@const isConceptCard = cardKind === 'concept' || cardKind === 'language'}
							{@const isShowcase =
								cardKind === 'place' ||
								cardKind === 'city' ||
								isNationCard ||
								isObjectCard ||
								isBondCard ||
								isConceptCard ||
								isGroupStill ||
								(isGroupCard && modelsOf(p).length > 1)}
							{@const flagArt = cardKind === 'nation' ? kingdomFlag(p.kingdom) : undefined}
							{@const peopleCover =
								cardKind === 'people' ? civilizationCoverOf(p) ?? photoOf(p) : undefined}
							{@const showcaseArt = isNationCard
								? (peopleCover ?? flagArt)
								: isGroupStill
									? groupStillArt
									: art}
							{@const hasOrgPreview =
								isOrgCard &&
								(!!chartsForWikiEntry(p.id).length || !!(p.orgChart && p.orgChart.length))}
							{@const famousFaces =
								cardKind === 'people' && !showcaseArt ? famousFacesOf(p.id) : []}
							{@const roster =
								famousFaces.length
									? famousFaces
									: isGroupCard && !isGroupStill
										? groupMembersOf(p.id).slice(0, 5)
										: []}
							{@const spotlight =
								isClanCard && !isGroupStill ? clanSpotlightOf(p.id) : undefined}
							{@const clanArt = spotlight ? avatarOf(spotlight) : undefined}
							{@const isPortraitCard =
								!isShowcase && !roster.length && !isOrgCard && !isGroupCard && !isClanCard}
							{@const isFaceCard =
								cardKind === 'character' || cardKind === 'god' || cardKind === 'clan'}
							{@const thumbRatio = wikiThumbRatio(p)}
							{@const tomb = p.tags?.includes('tomb') ? tombPlaque(p.id) : null}
							{@const tombOwner = tomb?.id ? byId.get(tomb.id) : undefined}
							{@const tombN = tomb ? (tomb.n ?? (tombOwner ? regnalOf(tombOwner) : undefined)) : undefined}
							{@const ownerPeople =
								cardKind === 'animal' || p.entity === 'sword'
									? ownersOf(p.id)
									: tomb
										? tomb.ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : [])).slice(0, 4)
										: []}
							{@const born = birthNameOf(p)}
							{@const koName = born?.korean ?? koreanOf(p)}
							{@const plates = p.entity === 'relic' ? relicPlates(p.id) : null}
							{@const cardHanja = born?.hanja ?? p.hanja}
							{@const hasNative = !!(koName || cardHanja)}
							{@const monarchFace = monarch && (cardKind === 'character' || cardKind === 'god')}
							{@const monarchLead = monarchFace && sub === 'monarch'}
							{@const nameParts =
								monarchFace || (isFaceCard && cardKind !== 'god') ? wikiNameParts(p, koMode) : null}
							{@const styleLine =
								monarchFace || (isFaceCard && cardKind !== 'god') ? wikiStyleOf(p, koMode) : undefined}
							{@const reignParts = monarchLead ? monarchTitleParts(p, koMode) : undefined}
							{@const personalLine = monarchLead
								? (() => {
										const birth = birthNameOf(p);
										if (koMode) return birth?.korean || profileNameOf(p);
										if (birth?.english) return birth.english;
										const parts = wikiNameParts(p, false);
										const joined = [parts.surname, parts.given].filter(Boolean).join(' ');
										return joined || profileNameOf(p);
									})()
								: undefined}
							{@const storyPresent =
								compressed && (cardKind === 'character' || cardKind === 'god')
									? isStoryPresent(p)
									: true}
							{@const reignYears =
								monarchLead && compressed ? reignYearsOf(p) : ''}
							{@const godWiki = cardKind === 'god' ? godWikiOf(p) : null}
							{@const regnal = isFaceCard ? (regnalOf(p) ?? null) : null}
							{@const nation = isFaceCard ? realmColor(p) : kc.color}
							{@const pantheonSide = cardKind === 'god' ? pantheonSideOf(p) : null}
							{@const pantheonBorder = pantheonBorderColor(pantheonSide)}
							{@const jobTitle = godWiki?.role}
							{@const regnalLabel =
								regnal == null
									? ''
									: koMode
										? `제${regnal}대`
										: `${regnal}${ordinalSuffix(regnal)} sovereign`}
							<li
								class:tagged={stages.length > 0 || !!p.historical}
								class:owned={ownerPeople.length > 0}
								class:org-hung={hasOrgPreview || !!p.crest}
								class:event-li={cardKind === 'event'}
								class:tomb-li={!!tomb}
							>
								{#if cardKind === 'god' && godView === 'cards' && godCardOf(p)}
									{@const gc = godCardOf(p)!}
									<button type="button" class="id-thumb" onclick={() => openEntry(p.id)}>
										<GodIdCard
											card={gc}
											name={godWiki?.name ?? p.name}
											korean={koName}
											hanja={cardHanja}
											art={art && !isPlaceholderArt(art) ? art : undefined}
											ko={koMode}
											fill
										/>
									</button>
								{:else if cardKind === 'event' && p.event}
									{@const ev = p.event}
									<button
										type="button"
										class="card card-event"
										class:card-phase={ev.kind !== 'battle'}
										style:--k={kc.color}
										onclick={() => openEntry(p.id)}
									>
										{#if ev.kind === 'battle' && ev.attackers && ev.defenders}
											{@const left = eventMen(ev.commanders, ev.attackers.map((n) => n.side), p.born)}
											{@const right = eventMen(ev.commanders, ev.defenders.map((n) => n.side), p.born)}
											{@const leftWon = ev.attackers.some((n) => n.won)}
											{@const rightWon = ev.defenders.some((n) => n.won)}
											{@const leftCounts = (ev.numbers ?? []).filter((n) => ev.attackers?.some((a) => a.side === n.side))}
											{@const rightCounts = (ev.numbers ?? []).filter((n) => ev.defenders?.some((a) => a.side === n.side))}
											<span class="ev-side">
												<span class="ev-cluster" class:alliance={ev.attackers.length > 1}>
													{#each ev.attackers as n (n.side)}
														<span class="ev-nation" class:won={n.won}>
															{#if kingdomFlag(n.kingdom)}
																<img class="flag" src={kingdomFlag(n.kingdom)} alt="" />
															{/if}
															<span>{koMode ? (n.labelKo ?? n.label) : n.label}</span>
														</span>
													{/each}
												</span>
												{#if left.length}
													<span class="ev-gens">
														{#each left as m, i (m.name + i)}<span class="ev-lead">{m.name}</span>{/each}
													</span>
												{/if}
												{#if leftCounts.length}
													<span class="ev-count">{leftCounts.map((n) => (koMode && n.countKo) || n.count).join(' · ')}</span>
												{/if}
											</span>
											<span class="ev-frame">
												<span class="ev-faces left">
													{#each left as m, i (m.name + '-l' + i)}
														<span class="ev-face" class:silhouette={m.art ? isPlaceholderArt(m.art) : false}>
															{#if m.art}
																<img {...storyImg(m.art, { kind: 'thumb', alt: '', sizes: '40px' })} />
															{:else}
																{m.initial}
															{/if}
														</span>
													{/each}
												</span>
												<span class="ev-thumb">
													{#if ev.thumb}
														<img
															class="ev-still"
															{...storyImg(ev.thumb, { kind: 'place', alt: '', sizes: '16rem' })}
														/>
													{:else}
														<span class="ev-mark material-symbols-outlined" aria-hidden="true"
															>{EVENT_MARK[ev.mark ?? 'field']}</span
														>
													{/if}
													<span class="ev-vector" aria-hidden="true">
														{#if leftWon}<span class="chk">✓</span>{/if}
														<span class="shaft"></span>
														<span class="head">→</span>
														{#if rightWon}<span class="chk">✓</span>{/if}
													</span>
													<span class="ev-cap">
														{#if ev.when}
															<span class="ev-date">{koMode && ev.whenKo ? ev.whenKo : ev.when}</span>
														{/if}
														{#if (koMode ? ev.prefixKo : ev.prefix)}
															<span class="ev-prefix">{koMode ? ev.prefixKo : ev.prefix}</span>
														{/if}
														<span class="ev-place">{koMode && ev.placeKo ? ev.placeKo : ev.place}</span>
														{#if ev.placeKo}
															<span class="ev-native" lang={koMode ? 'en' : 'ko'}
																>{koMode ? ev.place : ev.placeKo}</span
															>
														{/if}
													</span>
												</span>
												<span class="ev-faces right">
													{#each right as m, i (m.name + '-r' + i)}
														<span class="ev-face" class:silhouette={m.art ? isPlaceholderArt(m.art) : false}>
															{#if m.art}
																<img {...storyImg(m.art, { kind: 'thumb', alt: '', sizes: '40px' })} />
															{:else}
																{m.initial}
															{/if}
														</span>
													{/each}
												</span>
											</span>
											<span class="ev-side ev-hold">
												<span class="ev-cluster" class:alliance={ev.defenders.length > 1}>
													{#each ev.defenders as n (n.side)}
														<span class="ev-nation" class:won={n.won}>
															{#if kingdomFlag(n.kingdom)}
																<img class="flag" src={kingdomFlag(n.kingdom)} alt="" />
															{/if}
															<span>{koMode ? (n.labelKo ?? n.label) : n.label}</span>
														</span>
													{/each}
												</span>
												{#if right.length}
													<span class="ev-gens">
														{#each right as m, i (m.name + i)}<span class="ev-lead">{m.name}</span>{/each}
													</span>
												{/if}
												{#if rightCounts.length}
													<span class="ev-count">{rightCounts.map((n) => (koMode && n.countKo) || n.count).join(' · ')}</span>
												{/if}
											</span>
										{:else}
											<span class="ev-phase">
												<span class="ev-prefix">{koMode ? ev.prefixKo : ev.prefix}</span>
												<span class="ev-place">{koMode && ev.placeKo ? ev.placeKo : ev.place}</span>
												{#if ev.when}<span class="ev-when">{ev.when}</span>{/if}
											</span>
										{/if}
									</button>
								{:else}
								{#if stages.length}
									<span class="card-tags">
										{#each stages as stage, step (step)}
											{@const meaning = tieStageLabel(stage)}
											<CardTag
												icons={stage}
												colors={stage.map((t) => TIE_META[t].color)}
												label={`${meaning.label} · ${meaning.ko}`}
											/>
										{/each}
									</span>
								{:else if p.historical}
									<span class="card-tags">
										<CardTag
											icons={['historical']}
											colors={[HISTORICAL_TAG.color]}
											label={`${HISTORICAL_TAG.label} · ${HISTORICAL_TAG.ko}`}
										/>
									</span>
								{/if}
								{#if ownerPeople.length}
									<span class={["owner-avatars", { "tomb-owners": !!tomb }]} aria-hidden="true">
										{#each ownerPeople as owner (owner.id)}
											{@const ownerArt = avatarOf(owner)}
											<span
												class="owner-avatar"
												class:silhouette={ownerArt ? isPlaceholderArt(ownerArt) : false}
												title={nameOf(owner)}
											>
												{#if ownerArt}
													<img
														{...storyImg(ownerArt, {
															kind: 'thumb',
															alt: '',
															sizes: '40px'
														})}
													/>
												{:else}
													{hangulInitial(owner)}
												{/if}
											</span>
										{/each}
									</span>
								{/if}
								<button
									type="button"
									class="card"
									class:card-showcase={isShowcase && (!!showcaseArt || !roster.length)}
									class:card-character={isPortraitCard}
									class:card-place={cardKind === 'place' ||
										cardKind === 'city' ||
										isObjectCard ||
										isBondCard ||
										isGroupStill ||
										isClanCard}
									class:card-org={isOrgCard || isGroupCard || (cardKind === 'people' && !!roster.length && !showcaseArt)}
									class:card-dense={compressed}
									class:card-tomb={!!tomb}
									class:card-monarch-lead={monarchLead}
									class:card-present={compressed && storyPresent}
									class:card-flashback={compressed && !storyPresent}
									class:card-pantheon={!!pantheonSide}
									class:card-foreign={sub === 'general' &&
										(p.kingdom === 'tang' || p.kingdom === 'yamato')}
									data-pantheon={pantheonSide}
									style:--k={kc.color}
									style:--k2={p.colorSecondary ?? kc.color}
									style:--nation={nation}
									style:--origin={originTint ?? 'transparent'}
									style:--thumb-ratio={thumbRatio}
									style:--pantheon={pantheonBorder ?? 'transparent'}
									onclick={() => openEntry(p.id)}
								>
									{#if isSpoilerProfile(p)}
										<span class="spoiler-mark" title={ui('Spoiler')} aria-label={ui('Spoiler')}>
											<span class="material-symbols-outlined" aria-hidden="true">visibility_off</span>
										</span>
									{/if}
									{#if reignYears}
										<span class="reign-years" title={reignYears}>{reignYears}</span>
									{/if}
									{#if compressed && regnal != null}
										<span
											class="regnal-chip"
											class:wide={regnal >= 10}
											data-frame={frame}
											style:--nation={nation}
											style:--nudge-x={digitNudge.x}
											style:--nudge-y={digitNudge.y}
											title={regnalLabel}
											aria-label={regnalLabel}
										><span class="regnal-n">{regnal}</span></span>
									{:else if compressed && tombN != null}
										<span
											class={['regnal-chip', { wide: tombN >= 10 }]}
											data-frame={frame}
											style:--nation={nation}
											style:--nudge-x={digitNudge.x}
											style:--nudge-y={digitNudge.y}
											title={koMode ? `제${tombN}대` : `${tombN}${ordinalSuffix(tombN)} sovereign`}
											aria-label={koMode ? `제${tombN}대` : `${tombN}${ordinalSuffix(tombN)} sovereign`}
										><span class="regnal-n">{tombN}</span></span>
									{:else if compressed && p.hojokOrder != null}
										<span
											class={['regnal-chip', { wide: p.hojokOrder >= 10 }]}
											data-frame="circle"
											style:--nation={nation}
											title={`Wife ${p.hojokOrder}`}
											aria-label={`Wife ${p.hojokOrder}`}
										><span class="regnal-n">{p.hojokOrder}</span></span>
									{:else if compressed}
										{@const mark = domainMarkOf(p)}
										{#if mark}
											<span
												class="domain-chip"
												data-kind={mark.kind}
												data-frame="rounded"
												style:--nation={mark.color}
												style:--nudge-x="0"
												style:--nudge-y="0.06em"
												title={`${mark.en} · ${mark.ko}`}
												aria-label={`${mark.en} · ${mark.ko}`}
											>
												{#if mark.kind === 'icon'}
													<span class="material-symbols-outlined" aria-hidden="true">{mark.show}</span>
												{:else}
													{mark.show}
												{/if}
											</span>
										{/if}
									{/if}
									{#if modelsOf(p).length > 1}
										<!-- an entry with several pieces shows them all, side by side -->
										<span class={['avatar', 'model-avatar', 'model-grid', { 'model-showcase': isShowcase }]} data-n={Math.min(modelsOf(p).length, 6)} aria-hidden="true">
											{#each modelsOf(p).slice(0, 6) as m (m)}
												<span class="model-cell"><ModelThumb id={m} /></span>
											{/each}
										</span>
									{:else if p.model}
										<span class={['avatar', 'model-avatar', { 'model-showcase': isShowcase }]} aria-hidden="true">
											<ModelThumb id={p.model} fallback={art ?? undefined} />
										</span>
									{:else if isShowcase && (showcaseArt || !roster.length)}
										<span
											class="showcase"
											class:showcase-flag={cardKind === 'nation' && !!flagArt && !peopleCover}
											class:showcase-bond={isBondCard || isGroupStill || isConceptCard || cardKind === 'people'}
											class:showcase-sword={p.entity === 'sword'}
											class:showcase-relic={p.entity === 'relic'}
											class:showcase-landscape={p.entity === 'relic' && thumbRatio >= 2}
											class:empty={!showcaseArt}
											aria-hidden="true"
										>
											{#if showcaseArt}
												<img
													{...storyImg(showcaseArt, {
														kind: 'place',
														priority: si === 0 && i < 8,
														alt: '',
														sizes: '(max-width: 820px) 45vw, 220px'
													})}
												/>
											{:else}
												<span class="showcase-initial">{hangulInitial(p)}</span>
											{/if}
										</span>
									{:else if roster.length}
										<span class="avatar-roster" data-n={roster.length} aria-hidden="true">
											{#each roster as m (m.id)}
												{@const mLook =
													isGroupCard || isOrgCard ? groupLookOf(p.id, m.id) : undefined}
												{@const mArt = avatarOf(m, undefined, null, mLook)}
												<span
													class="roster-cell"
													class:silhouette={mArt ? isPlaceholderArt(mArt) : false}
												>
													{#if mArt}
														<img
															{...storyImg(mArt, {
																kind: 'thumb',
																alt: '',
																sizes: '48px'
															})}
														/>
													{:else}
														{hangulInitial(m)}
													{/if}
												</span>
											{/each}
										</span>
									{:else if spotlight}
										<span
											class="avatar avatar-clan"
											class:silhouette={clanArt ? isPlaceholderArt(clanArt) : false}
											aria-hidden="true"
										>
											{#if clanArt}
												<img
													{...storyImg(clanArt, {
														kind: 'thumb',
														priority: si === 0 && i < 8,
														alt: '',
														sizes: '128px'
													})}
												/>
											{:else}
												{hangulInitial(spotlight)}
											{/if}
										</span>
									{:else}
										<span
											class={['avatar', { silhouette: isPlaceholderArt(art), seal: !!p.seal }]}
											data-hanja={compressed && isPortraitCard ? cardName(cardHanja) : undefined}
											style:--n={cardHanja?.length}
											aria-hidden="true"
										>
											{#if art}
												<img
													{...storyImg(art, {
														kind: 'thumb',
														priority: si === 0 && i < 8,
														alt: '',
														sizes: '128px'
													})}
												/>
											{:else}
												{hangulInitial(p)}
											{/if}
										</span>
									{/if}
									<span class="meta expo">
										{#if monarchLead && reignParts}
											{#if personalLine &&
												personalLine.localeCompare(reignParts.name, undefined, {
													sensitivity: 'accent'
												}) !== 0}
												<span class="card-style card-personal" style:--nation={nation}
													>{personalLine}</span
												>
											{/if}
											<span class="card-name card-reign">
												<span class="rank">{reignParts.rank}</span><span
													class="given">{reignParts.name}</span
												>
												{#if p.main}<em class="lead-dot" title="Lead">●</em>{/if}
											</span>
											{#if !koMode && p.epithet}
												<span class="card-epithet" style:--nation={nation}>{p.epithet}</span>
											{/if}
										{:else}
											{#if styleLine}
												<span class="card-style" style:--nation={nation}>{styleLine}</span>
											{/if}
											<span class="card-name">
												{#if cardKind === 'god' && godWiki && !monarchFace}
													<span class="given">{koMode ? (koName || godWiki.name) : godWiki.name}</span>
												{:else if compressed && nameParts}
													{#if nameParts.surname}<span class="surname">{nameParts.surname}</span>{/if}
													<span class="given">{nameParts.given}</span>
												{:else if plates}
													<RelicName
														spans={koMode ? plates.ko : plates.en}
														spaced={!koMode}
														lang={koMode ? 'ko' : undefined}
													/>
												{:else if p.event}
													{@const ev = p.event}
													{@const light = koMode && ev.placeKo ? ev.prefixKo : ev.prefix}
													{@const heavy = koMode && ev.placeKo ? ev.placeKo : ev.place}
													<RelicName
														spans={light ? [{ text: light, light: true }, { text: heavy }] : [{ text: heavy }]}
														spaced
														lang={koMode ? 'ko' : undefined}
													/>
												{:else}
													{koMode ? (koName || profileNameOf(p)) : profileNameOf(p)}
												{/if}
												{#if p.main}<em class="lead-dot" title="Lead">●</em>{/if}
												{#if sort === 'beauty' && beautyOf(p) != null}
													<span class="card-power" title="Beauty {beautyOf(p)} / 100">{beautyOf(p)}</span>
												{:else if sub === 'general' && powerOf(p) != null}
													<span class="card-power" title="Power {powerOf(p)} / 100">{powerOf(p)}</span>
												{/if}
											</span>
											{#if compressed && cardKind === 'character' && !koMode && p.epithet}
												<span class="card-epithet" style:--nation={nation}>{p.epithet}</span>
											{/if}
										{/if}
										{#if tomb}
											<span class="tomb-plaque">
												<span class="tomb-ident" data-ident={tomb.ident} style:--ident={IDENT[tomb.ident].color} title={IDENT[tomb.ident].hint}>{koMode ? IDENT[tomb.ident].ko : IDENT[tomb.ident].en}</span>
												<span class="tomb-who">{koMode ? tomb.whoKo : tomb.who}{#if tomb.more} <em>+{tomb.more}</em>{/if}</span>
											</span>
										{/if}
										{#if cardKind === 'people'}
											{#if !koMode && p.epithet && !monarchLead}
												<span class="card-epithet">{p.epithet}</span>
											{/if}
											<span class="card-sub card-people-sub">
												{#if hasNative}
													<span class="native">
														{#if koName}<span class="ko">{koName}</span>{/if}
														{#if cardHanja}<span class="hanja">{cardHanja}</span>{/if}
													</span>
												{/if}
												{#if p.modernName}
													{#if hasNative}<span class="sep">·</span>{/if}
													<span class="modern">{p.modernName.en}</span>
												{/if}
											</span>
											{#if p.rulerTitle}
												<span class="card-title card-ruler" title={p.rulerTitle.gloss ?? p.rulerTitle.en}>
													{p.rulerTitle.en}
													{#if p.rulerTitle.native}<span class="ruler-native"> · {p.rulerTitle.native}</span>{/if}
												</span>
											{:else if titleOf(p)}
												<span class="card-title">{titleOf(p)}</span>
											{/if}
											{#if p.summary && !compressed}
												<span class="card-summary">{p.summary.en}</span>
											{/if}
										{:else if cardKind === 'god' && !monarchFace}
											{#if godWiki?.epithet && !(koMode && godWiki.epithet === koName)}
												<span class="card-epithet">{godWiki.epithet}</span>
											{/if}
											{#if jobTitle}
												<span class="card-title card-job">{jobTitle}</span>
											{/if}
											<span class="card-god-marks">
												{#if p.godTier}
													{@const tier = godTierLabel(p.godTier)}
													<span class="card-tier" data-tier={p.godTier} title={tier.hint}>{tier.short}</span>
												{/if}
												{#if p.retired}
													<span class="card-retired">Retired</span>
												{/if}
											</span>
											{#if p.realm && !compressed}
												{@const mark = domainMarkOf(p)}
												<span class="card-realm">
													{#if mark}
														<span class="card-domain" data-kind={mark.kind} style:--domain={mark.color} title={mark.en}>
															{#if mark.kind === 'icon'}
																<span class="material-symbols-outlined" aria-hidden="true">{mark.show}</span>
															{:else}
																{mark.show}
															{/if}
														</span>
													{/if}
													{p.realm.en}<span class="realm-ko"> · {p.realm.ko}</span>
												</span>
											{/if}
											{#if p.summary && !compressed}
												<span class="card-summary">{p.summary.en}</span>
											{/if}
										{:else if cardKind === 'event' && p.event}
											{#if p.event.when}
												<span class="card-title">{p.event.when}</span>
											{/if}
											<span class="card-sub event-sides">
												{#each p.event.nations as nation (nation.wikiId + nation.label)}
													<span class="kingdom-pill">
														{#if kingdomFlag(nation.kingdom)}
															<img class="flag" src={kingdomFlag(nation.kingdom)} alt="" />
														{/if}
														<span class="kingdom-label">{koMode ? (nation.labelKo ?? kingdomName(nation.kingdom, 'ko')) : nation.label}</span>
													</span>
												{/each}
											</span>
											{#if p.event.commanders.length}
												<span class="card-epithet">{p.event.commanders.slice(0, 4).map((c) => c.name).join(' · ')}</span>
											{/if}
											{#if !compressed && p.tagline}
												<span class="card-summary">{p.tagline}</span>
											{/if}
										{:else}
											<span class="card-sub">
												{#if hasNative && !(koMode && koName && !cardHanja)}
													<span class="native">
														{#if koName && !koMode}
															<span class="ko" lang="ko">
																{#if plates}<RelicName spans={plates.ko} lang="ko" />{:else}{koName}{/if}
															</span>
														{/if}
														{#if cardHanja}
															<span class="hanja">
																{#if plates?.hanja}<RelicName spans={plates.hanja} />{:else}{cardHanja}{/if}
															</span>
														{/if}
													</span>
												{/if}
												{#if hasNative}<span class="sep">·</span>{/if}
												{#if parentPlace}
													<span class="city-chip">{nameOf(parentPlace)}</span>
													<span class="sep">·</span>
												{/if}
												<span
													class="kingdom-pill"
													class:kingdom-present={compressed && storyPresent}
													class:origin-pill={!!originTag}
												>
													{#if sphereTag?.flag && !originCiv}
														<img class="flag" src={sphereTag.flag} alt="" />
													{:else if !originTag && kingdomFlag(p.kingdom)}
														<img class="flag" src={kingdomFlag(p.kingdom)} alt="" />
													{/if}
													<span class="kingdom-label">{originTag ?? kc.label}</span>
												</span>
											</span>
											{#if p.godTier}
												{@const tier = godTierLabel(p.godTier)}
												<span class="card-tier" data-tier={p.godTier} title={tier.hint}>{tier.short}</span>
											{/if}
											{#if p.retired}
												<span class="card-retired">Retired</span>
											{/if}
											{#if p.realm && !compressed}
												{@const mark = domainMarkOf(p)}
												<span class="card-realm">
													{#if mark}
														<span class="card-domain" data-kind={mark.kind} style:--domain={mark.color} title={mark.en}>
															{#if mark.kind === 'icon'}
																<span class="material-symbols-outlined" aria-hidden="true">{mark.show}</span>
															{:else}
																{mark.show}
															{/if}
														</span>
													{/if}
													{p.realm.en}<span class="realm-ko"> · {p.realm.ko}</span>
												</span>
											{/if}
											{#if p.summary}
												<span class="card-summary">{p.summary.en}</span>
											{:else if titleOf(p)}
												<span class="card-title">{titleOf(p)}</span>
											{:else if !isFaceCard}
												<span class="card-title">{kindLabel(p)}</span>
											{/if}
										{/if}
										{#if showAccent}
											<span class="card-hexes" title="Accent color">
												{#each accents as hex (hex)}
													<span class="card-hex" style:--chip={hex}>{hex}</span>
												{/each}
											</span>
										{/if}
										{#if !isFaceCard}
											<span class="card-line">{p.tagline}</span>
										{/if}
									</span>
									{#if editUi.enabled && cardKind === 'relationship'}
										<RelationHealth id={p.id} compact />
									{/if}
								</button>
								{#if hasOrgPreview}
									<span class="org-corner" aria-hidden="true">
										<WikiOrgPreview entry={p} inset />
									</span>
								{/if}
								{#if p.crest}
									<img class="org-crest" src={p.crest} alt="" />
								{/if}
								{/if}
							</li>
						{/each}
						{#if block.title}
							{@const next = (section.subgroups ?? [])[bi + 1]}
							{#if next && !next.title}
								<li class="grid-span grid-break" aria-hidden="true"></li>
							{/if}
						{/if}
					{/each}
					</ul>
				</section>
			{/each}
		{/if}
		</div>
	</section>
</main>

<WikiPeek
	{selectedId}
	{expanded}
	onBack={clearEntry}
	onOpen={openEntry}
	onExpand={expandEntry}
	onCollapse={collapseEntry}
	onScrollEl={(el) => (detailScrollEl = el ?? undefined)}
/>

<style lang="scss">
	.wiki {
		--card-radius: var(--radius-panel);
		--plate: var(--panel);
		--wiki-shell: 96rem;
		--gutter-l: max(2rem, env(safe-area-inset-left, 0px) + 0.5rem);
		--gutter-r: max(2rem, env(safe-area-inset-right, 0px) + 0.5rem);
		position: relative;
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: var(--wiki-shell);
		margin-inline: auto;
		background: var(--bg);
		font-family: var(--ui);
		letter-spacing: var(--tracking-ui);
		line-height: var(--leading-ui);
		transition: filter var(--duration-normal) var(--ease);
		padding: 0 var(--gutter-r) max(4.5rem, env(safe-area-inset-bottom, 0px) + 2.5rem) var(--gutter-l);
		&.dimmed {
			filter: saturate(0.92);
		}
	}

	/* Refine panel: one quiet card, a label column on the left so every row of
	   choices starts on the same line. */
	.filters {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		margin: 0 0 1.6rem;
		padding: 0.7rem 0.85rem;
		border: 1px solid var(--hairline);
		border-radius: 16px;
		background: color-mix(in srgb, var(--panel) 45%, transparent);
	}

	.chip-row {
		position: relative;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem;
		min-height: 2.1rem;
		padding: 0.2rem 0 0.2rem 6.2rem;
		& + .chip-row {
			border-top: 1px solid color-mix(in srgb, var(--hairline) 70%, transparent);
		}
	}

	.chip-label {
		position: absolute;
		left: 0.15rem;
		top: 0.62rem;
		font-family: var(--ui);
		font-size: 0.76rem;
		font-weight: 500;
		letter-spacing: 0;
		color: var(--fg-faint);
	}

	.chip-row button {
		flex: 0 0 auto;
		height: 1.75rem;
		padding: 0 0.7rem;
		border: 1px solid transparent;
		border-radius: 999px;
		background: transparent;
		font-family: var(--ui);
		font-size: 0.76rem;
		letter-spacing: 0;
		color: var(--fg-dim);
		cursor: pointer;
		white-space: nowrap;
		transition:
			background-color 160ms var(--ease),
			color 160ms var(--ease),
			transform 140ms var(--ease-out);
		@media (hover: hover) and (pointer: fine) {
			&:hover:not(.on) {
				background: color-mix(in srgb, var(--fg) 6%, transparent);
				color: var(--fg-strong);
			}
		}
		&:active {
			transform: scale(0.97);
		}
		&:focus-visible {
			outline: 2px solid var(--gold);
			outline-offset: 2px;
		}
		&.on {
			background: color-mix(in srgb, var(--fg) 11%, transparent);
			color: var(--fg-strong);
			font-weight: 500;
		}
	}

	.story-filter {
		position: relative;
		z-index: 2;
		margin-top: 0.15rem;
	}

	.browse {
		--wiki-max: 72rem;
		width: 100%;
		max-width: var(--wiki-max);
		min-width: 0;
		margin: 0 auto;
		padding-top: 0.35rem;
	}

	.browse-main {
		min-width: 0;
		flex: 1 1 auto;
	}

	.count-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.65rem 1rem;
		margin: 0 0 1.75rem;
	}

	.count {
		margin: 0;
		font-family: var(--ui);
		font-size: 0.82rem;
		letter-spacing: 0;
		line-height: 1.2;
		color: var(--fg-dim);
		font-variant-numeric: tabular-nums;
		& span {
			color: var(--fg-dim);
		}
	}

	.sort-hint {
		color: var(--fg-faint) !important;
	}

	.grade-link {
		margin-left: 0.85rem;
		padding: 0.2rem 0.55rem;
		border-radius: 999px;
		color: var(--fg-faint);
		text-decoration: none;
		transition: color 160ms var(--ease), background-color 160ms var(--ease);
		&:hover {
			color: var(--fg-strong);
			background: color-mix(in srgb, var(--fg) 6%, transparent);
		}
	}

	/* Segmented control: a filled thumb on the chosen side. */
	.density-mode {
		display: inline-flex;
		flex: 0 0 auto;
		gap: 2px;
		padding: 3px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--fg) 6%, transparent);
		font-family: var(--ui);
		& button {
			padding: 0.3rem 0.85rem;
			border: 0;
			border-radius: 999px;
			background: transparent;
			font: inherit;
			font-size: 0.76rem;
			font-weight: 500;
			letter-spacing: 0;
			color: var(--fg-dim);
			cursor: pointer;
			transition:
				color 180ms var(--ease),
				background-color 180ms var(--ease),
				box-shadow 180ms var(--ease),
				transform 140ms var(--ease-out);
			&:hover:not([aria-pressed='true']) {
				color: var(--fg-strong);
			}
			&:active {
				transform: scale(0.97);
			}
			&[aria-pressed='true'] {
				color: var(--fg-strong);
				background: var(--panel);
				box-shadow: 0 1px 3px rgba(0, 0, 0, 0.18), 0 0 0 1px color-mix(in srgb, var(--fg) 8%, transparent);
			}
			&:focus-visible {
				outline: 2px solid var(--gold);
				outline-offset: 2px;
			}
		}
	}

	.no-results {
		margin: 2rem 0;
		color: var(--fg-dim);
		font-style: italic;
	}

	.group {
		margin: 0 0 3.25rem;
	}

	.group-head {
		margin: 0 0 1.15rem;
		border-bottom: none;
		padding-bottom: 0;
	}

	/* Serif title, gold count, hairline running out to the right. */

	.group h2 {
		display: flex;
		align-items: baseline;
		gap: 0.7rem;
		margin: 0;
		font-family: var(--serif);
		font-size: 1.45rem;
		font-weight: 500;
		letter-spacing: -0.02em;
		line-height: 1.15;
		color: var(--fg-strong);
		&::after {
			content: '';
			flex: 1;
			align-self: center;
			height: 1px;
			margin-left: 0.35rem;
			background: var(--hairline);
		}
		& span {
			font-family: var(--serif);
			font-size: 0.9rem;
			font-weight: 400;
			font-style: italic;
			font-variant-numeric: oldstyle-nums;
			letter-spacing: 0;
			line-height: 1.2;
			color: var(--gold);
		}
	}

	.group-sub {
		margin: 0.28rem 0 0;
		font-family: var(--ui);
		font-size: 0.88rem;
		font-weight: 400;
		letter-spacing: var(--tracking-ui);
		line-height: 1.28;
		color: var(--fg-dim);
	}

	/* Gods filter — class bands read as chronicle divisions, not chip filters. */

	.tier-group {
		margin-bottom: 2.85rem;
		& .group-head {
			border-bottom: none;
			padding-bottom: 0.2rem;
		}
		& h2 {
			font-size: 1.6rem;
		}
	}

	/* A group label is a full-width row in the same card grid, so the cards
	   under it keep the column tracks of every other shelf. */
	.grid > li.grid-span {
		grid-column: 1 / -1;
		min-height: 0;
	}

	.grid > li.grid-break {
		height: 0;
		margin: 0;
		padding: 0;
	}

	.god-subgroup {
		margin: 0.15rem 0 0;
		font-family: var(--ui);
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}

	.grid {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
		gap: 1.5rem;
		& > li {
			/* No content-visibility here: its paint containment clips the hover shadow. */
			min-width: 0;
			&.tagged, &.owned {
				/* Room for tags / owner circles that hang off the card corners. */
				position: relative;
			}
		}
	}

	/* The tags hang off the card's top-left corner; each later stage overlaps the one before. */

	.card-tags {
		position: absolute;
		top: -0.6rem;
		left: -0.6rem;
		z-index: 4;
		display: flex;
		pointer-events: none;
		& > :global(* + *) {
			margin-left: -0.4rem;
		}
	}

	/* Owner portraits hang off the thumbnail’s top-right (animals / swords). */

	.owner-avatars {
		position: absolute;
		top: -0.55rem;
		right: -0.45rem;
		z-index: 4;
		display: flex;
		flex-direction: row-reverse;
		pointer-events: none;
	}

	.owner-avatar {
		display: grid;
		place-items: center;
		width: 1.85rem;
		height: 1.85rem;
		overflow: hidden;
		border-radius: 50%;
		background: color-mix(in srgb, var(--panel) 88%, var(--fg) 12%);
		box-shadow: 0 0 0 2px var(--bg, #15120e), 0 4px 10px -4px rgb(0 0 0 / 0.55);
		font-family: var(--serif);
		font-size: 0.72rem;
		font-weight: 700;
		color: var(--fg-dim);
		.owner-avatars > .owner-avatar + & {
			margin-right: -0.45rem;
		}
		& img {
			display: block;
			width: 100%;
			height: 100%;
			object-fit: cover;
			object-position: center 18%;
		}
		&.silhouette img {
			opacity: 0.62;
		}
		.grid.dense & {
			width: 1.45rem;
			height: 1.45rem;
			font-size: 0.58rem;
		}
	}

	/* Org chart hangs off the card corner. The thumbnail stays the still or the faces. */

	.grid > li.org-hung {
		position: relative;
	}

	.org-corner {
		position: absolute;
		top: 0.4rem;
		right: 0.4rem;
		z-index: 5;
		width: 6.6rem;
		pointer-events: none;
		:global(.org-preview),
		:global(.org-preview.inset) {
			position: relative;
			inset: auto;
			right: auto;
			bottom: auto;
			width: 100%;
			height: auto;
			aspect-ratio: 1;
			zoom: 1;
			border-radius: 0.35rem;
			box-shadow:
				0 0 0 2px var(--bg, #15120e),
				0 8px 16px -8px rgb(0 0 0 / 0.7);
		}
	}

	.grid.dense .org-corner {
		top: 0.35rem;
		right: 0.35rem;
		width: 6.25rem;
	}

	/* Crests hang off the top-left. One width; height follows the file. No plate. */

	.org-crest {
		position: absolute;
		top: -0.55rem;
		left: -0.45rem;
		z-index: 6;
		display: block;
		width: 4.75rem;
		height: auto;
		background: none;
		border: 0;
		border-radius: 0;
		box-shadow: none;
		object-fit: contain;
		filter: var(--crest-shadow);
		pointer-events: none;
	}

	/* A tomb's dead hang off the top-left (the regnal number holds the right), a little larger than a sword's owners. */
	.owner-avatars.tomb-owners {
		right: auto;
		left: -0.45rem;
		flex-direction: row;
		& > .owner-avatar {
			width: 2.5rem;
			height: 2.5rem;
		}
		& > .owner-avatar + .owner-avatar {
			margin-left: -0.55rem;
			margin-right: 0;
		}
	}
	.grid.dense .owner-avatars.tomb-owners {
		left: -0.35rem;
		right: auto;
		& > .owner-avatar + .owner-avatar {
			margin-left: -0.55rem;
			margin-right: 0;
		}
	}
	.grid.dense .owner-avatars {
		top: -0.4rem;
		right: -0.35rem;
		& > .owner-avatar + .owner-avatar {
			margin-right: -0.38rem;
		}
	}

	/* Cards rise into place as they scroll into view. */

	@supports (animation-timeline: view()) {
		.grid > li {
			animation: card-rise linear both;
			animation-timeline: view();
			animation-range: entry 0% entry 55%;
		}
	}

	@keyframes card-rise {
		from {
			opacity: 0;
			transform: translateY(1.6rem) scale(0.97);
		}
	}

	.card {
		position: relative;
		display: flex;
		align-items: flex-start;
		gap: 1.15rem;
		width: 100%;
		height: 100%;
		min-height: 11.25rem;
		text-align: left;
		padding: 1.35rem 1.45rem;
		border: 1px solid var(--hairline);
		border-radius: var(--card-radius);
		background: var(--plate);
		box-shadow: var(--shadow-soft);
		cursor: pointer;
		font: inherit;
		color: inherit;
		isolation: isolate;
		transition: border-color var(--duration-normal) var(--ease), box-shadow var(--duration-normal) var(--ease);
		&.card-pantheon::after {
			content: '';
			position: absolute;
			inset: 0;
			border-radius: inherit;
			pointer-events: none;
			border: 1.5px solid color-mix(in srgb, var(--pantheon) 78%, transparent);
			z-index: 3;
		}
		&[data-pantheon='all']::after {
			border: none;
			padding: 1.5px;
			background: linear-gradient(135deg, #c94040 0%, #3b6fbf 48%, #2f9b6a 100%);
			-webkit-mask:
				linear-gradient(#fff 0 0) content-box,
				linear-gradient(#fff 0 0);
			-webkit-mask-composite: xor;
			mask:
				linear-gradient(#fff 0 0) content-box,
				linear-gradient(#fff 0 0);
			mask-composite: exclude;
		}
		&.card-showcase {
			flex-direction: column;
			align-items: stretch;
			gap: 0;
			padding: 0;
			overflow: hidden;
		}
		&.card-character {
			/* Character / clan portrait cards — art flush to edges; text top-aligned. */
			align-items: flex-start;
			gap: 0;
			padding: 0;
			overflow: hidden;
			& .avatar, & .avatar.avatar-clan {
				width: 7.35rem;
				flex-shrink: 0;
				align-self: flex-start;
				aspect-ratio: 2 / 3;
				height: auto;
				min-height: 11.25rem;
				border-radius: 0;
				background: color-mix(in srgb, var(--k) 78%, var(--bg));
			}
			& .avatar img {
				width: 100%;
				height: 100%;
				object-fit: cover;
				object-position: center 18%;
				transform-origin: 50% 20%;
			}
		}
		& .avatar img, & .showcase img {
			transform: scale(var(--art-scale, 1));
			transition: transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1);
		}
		&:hover {
			--art-scale: 1.06;
		}
		&.card-character .meta {
			padding: 1.1rem 1.25rem 1.15rem 1.1rem;
			flex: 1;
			min-width: 0;
			align-self: stretch;
			align-content: start;
			align-items: start;
			justify-content: start;
		}
	}

	/* Compressed — image tiles with title / kingdom overlay. */

	.grid.dense {
		grid-template-columns: repeat(auto-fill, minmax(8.75rem, 1fr));
		gap: 0.55rem;
		&.thumbs-wide {
			/* Horizontal boards (places, bonds, orgs, clans…) — three columns, not six. */
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 0.65rem;
		}
		& li.tomb-li {
			/* a tomb is a landscape: its card takes two columns so the mound, the pines and the plaque have room */
			grid-column: span 2;
		}
		&.culture-thumbs {
			/* Culture tiles are portrait models and objects: a row of five or six, not three giants. */
			grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
		}
		& .card.card-dense {
			flex-direction: column;
			align-items: stretch;
			gap: 0;
			min-height: 0;
			aspect-ratio: var(--thumb-ratio, 2 / 3);
			padding: 0;
			overflow: hidden;
			&.card-character .avatar, &.card-character .avatar.avatar-clan, & .showcase, & .avatar-roster, & .model-avatar.model-showcase {
				position: absolute;
				inset: 0;
				width: 100%;
				height: 100%;
				min-height: 0;
				aspect-ratio: auto;
				border-radius: 0;
				z-index: 0;
			}
			&.card-character .avatar img, & .showcase img {
				width: 100%;
				height: 100%;
				object-fit: cover;
				object-position: center 16%;
			}
			& .showcase.showcase-sword img,
			& .showcase.showcase-relic img {
				object-fit: contain;
				object-position: center;
				padding: 0.45rem;
				box-sizing: border-box;
			}
			& .showcase.showcase-relic.showcase-landscape img {
				object-fit: cover;
				padding: 0;
			}
			& .meta {
				position: absolute;
				inset: auto 0 0 0;
				z-index: 2;
				display: flex;
				flex-direction: column;
				gap: 0.12rem;
				padding: 3.1rem 0.55rem 0.55rem;
				background: linear-gradient(
					to top,
					var(--overlay-scrim) 0%,
					var(--overlay-scrim-mid) 42%,
					var(--overlay-scrim-soft) 72%,
					transparent 100%
				);
				color: var(--overlay-ink);
				pointer-events: none;
			}
			& .tomb-plaque {
				display: flex;
				flex-wrap: wrap;
				align-items: center;
				gap: 0.3rem 0.45rem;
				margin-top: 0.2rem;
			}
			& .tomb-ident {
				padding: 0.08rem 0.42rem;
				border-radius: 999px;
				background: var(--ident);
				color: #fff;
				font-size: 0.62rem;
				font-weight: 700;
				letter-spacing: 0.06em;
				text-transform: uppercase;
				line-height: 1.5;
			}
			& .tomb-ident[data-ident='unknown'] {
				background: transparent;
				box-shadow: inset 0 0 0 1px var(--ident);
				color: var(--overlay-ink);
			}
			& .tomb-who {
				font-family: var(--serif);
				font-size: 0.82rem;
				font-weight: 600;
				line-height: 1.25;
				color: var(--overlay-ink);
				& em {
					font-style: normal;
					opacity: 0.7;
				}
			}
			& .regnal-chip, & .domain-chip {
				/* Seat / domain mark: solid kingdom polygon, white digit, shape per kingdom. */
				position: absolute;
				top: 0.4rem;
				right: 0.4rem;
				z-index: 3;
				display: flex;
				align-items: center;
				justify-content: center;
				width: 2.3rem;
				height: 2.3rem;
				padding: 0;
				border: 0;
				border-radius: 0.7rem;
				background: var(--nation);
				box-shadow: 0 2px 8px rgb(0 0 0 / 0.28);
				color: #fff;
				font-family: var(--serif);
				font-variant-numeric: tabular-nums;
				text-shadow: none;
				pointer-events: none;
				--nudge-x: 0;
				--nudge-y: 0.06em;
			}
			& .regnal-chip.wide .regnal-n {
				font-size: 0.82rem;
			}
			& .regnal-chip .regnal-n,
			& .domain-chip > :first-child {
				display: block;
				font-size: 1.15rem;
				font-weight: 800;
				letter-spacing: -0.04em;
				line-height: 1;
				color: #fff;
				/* Per-shape optical centre — set via --nudge-x/y on the chip. */
				translate: var(--nudge-x) var(--nudge-y);
			}
			& .regnal-chip[data-frame='circle'], & .domain-chip[data-frame='circle'] {
				border-radius: 999px;
			}
			& .regnal-chip[data-frame='square'], & .domain-chip[data-frame='square'] {
				border-radius: 0.28rem;
			}
			& .regnal-chip[data-frame='rounded'], & .domain-chip[data-frame='rounded'] {
				border-radius: 0.55rem;
			}
			& .regnal-chip[data-frame='pill'], & .domain-chip[data-frame='pill'] {
				width: 2.55rem;
				border-radius: 999px;
			}
			& .regnal-chip[data-frame='diamond'], & .domain-chip[data-frame='diamond'] {
				border-radius: 0.35rem;
				rotate: 45deg;
			}
			& .regnal-chip[data-frame='diamond'] .regnal-n {
				rotate: -45deg;
			}
			& .regnal-chip[data-frame='pentagon'], & .domain-chip[data-frame='pentagon'] {
				border-radius: 0;
				clip-path: polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%);
			}
			& .regnal-chip[data-frame='hexagon'], & .domain-chip[data-frame='hexagon'] {
				border-radius: 0;
				clip-path: polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%);
			}
			& .regnal-chip[data-frame='shield'], & .domain-chip[data-frame='shield'] {
				border-radius: 0.45rem 0.45rem 0.45rem 0.45rem / 0.45rem 0.45rem 1.1rem 1.1rem;
			}
			& .domain-chip[data-kind='text'] {
				font-size: 0.72rem;
				font-weight: 800;
				letter-spacing: 0.02em;
				min-width: 2.55rem;
				padding: 0 0.35rem;
			}
			& .domain-chip[data-kind='icon'] .material-symbols-outlined {
				font-size: 1.25rem;
				font-variation-settings: 'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 24;
				text-shadow: none;
			}
			& .domain-chip[data-kind='hanja'] {
				font-size: 1.35rem;
			}
			& .card-style {
				font-family: var(--serif);
				font-size: 0.62rem;
				font-weight: 650;
				font-style: italic;
				letter-spacing: 0.02em;
				line-height: 1.15;
				color: color-mix(in srgb, var(--nation) 72%, #fff);
				text-shadow: 0 1px 2px rgba(0, 0, 0, 0.55);
			}
			& .card-name {
				display: flex;
				flex-wrap: wrap;
				align-items: baseline;
				gap: 0.2rem;
				font-size: 0.82rem;
				line-height: 1.15;
				color: var(--overlay-ink);
				text-shadow: 0 1px 2px rgba(0, 0, 0, 0.55);
				& .surname,
				& .rank {
					font-weight: 500;
					opacity: 0.72;
					letter-spacing: 0.02em;
				}
				& .rank {
					margin-right: 0;
				}
				& .given {
					font-weight: 750;
				}
			}
			&.card-monarch-lead .card-name.card-reign {
				font-size: 0.88rem;
				gap: 0.15rem;
			}
			&.card-monarch-lead .card-personal {
				font-size: 0.58rem;
				font-weight: 550;
				opacity: 0.9;
			}
			&.card-monarch-lead .card-epithet {
				color: color-mix(in srgb, var(--nation) 78%, #fff);
			}
			&.card-present .kingdom-pill .kingdom-label {
				font-weight: 750;
				color: color-mix(in srgb, #f4f1e8 92%, transparent);
			}
			&.card-flashback .kingdom-pill .kingdom-label {
				font-weight: 500;
				opacity: 0.85;
			}
			& .reign-years {
				position: absolute;
				top: 0.35rem;
				left: 0.35rem;
				z-index: 2;
				padding: 0.12rem 0.38rem;
				border-radius: 999px;
				font-family: var(--ui);
				font-size: 0.52rem;
				font-weight: 650;
				letter-spacing: 0.02em;
				line-height: 1.2;
				color: color-mix(in srgb, #f4f1e8 72%, transparent);
				background: color-mix(in srgb, #1a1a1c 72%, transparent);
				border: 1px solid color-mix(in srgb, #f4f1e8 18%, transparent);
				backdrop-filter: blur(4px);
				pointer-events: none;
			}
			& .kingdom-pill {
				display: inline-flex;
				align-items: center;
				gap: 0.28rem;
				padding: 0.1rem 0.42rem 0.1rem 0.22rem;
				border-radius: 999px;
				background: color-mix(in srgb, #0c0c0e 55%, transparent);
				border: 1px solid color-mix(in srgb, var(--overlay-ink) 16%, transparent);
				&.origin-pill {
					background: color-mix(in srgb, var(--origin, #0c0c0e) 28%, rgb(12 12 14 / 0.55));
					border-color: color-mix(in srgb, var(--origin, var(--overlay-ink)) 42%, transparent);
				}
			}
			& .card-sub {
				font-size: 0.58rem;
				letter-spacing: 0.04em;
				color: color-mix(in srgb, #f4f1e8 78%, transparent);
			}
			& .card-sub .native, & .card-sub .sep, & .card-tier, & .card-realm, & .card-summary, & .card-hexes, & .card-line, & .lead-dot {
				display: none;
			}
			& .card-people-sub, & .card-people-sub .native, & .card-people-sub .sep, & .card-people-sub .modern, & .card-ruler {
				/* Ten Peoples: keep native script, modern name, and ruler title on the tile. */
				display: inline;
			}
			& .card-people-sub {
				display: flex;
				flex-wrap: wrap;
				align-items: baseline;
				gap: 0.2rem 0.35rem;
				font-size: 0.58rem;
				letter-spacing: 0.03em;
				color: color-mix(in srgb, #f4f1e8 82%, transparent);
				& .native {
					display: inline-flex;
					gap: 0.28rem;
					font-family: var(--serif);
					font-weight: 650;
					color: color-mix(in srgb, #f4f1e8 92%, transparent);
				}
				& .modern {
					font-weight: 600;
					letter-spacing: 0.06em;
					text-transform: uppercase;
					font-size: 0.52rem;
					color: color-mix(in srgb, var(--k) 55%, #f4f1e8);
				}
			}
			& .card-ruler {
				display: block;
				margin-top: 0.12rem;
				font-family: var(--serif);
				font-size: 0.62rem;
				font-weight: 700;
				letter-spacing: 0.04em;
				color: color-mix(in srgb, #f4f1e8 88%, transparent);
				-webkit-line-clamp: 1;
				line-clamp: 1;
				& .ruler-native {
					font-weight: 500;
					opacity: 0.78;
				}
			}
			& .card-epithet {
				font-family: var(--serif);
				font-size: 0.62rem;
				font-weight: 650;
				font-style: italic;
				letter-spacing: 0.02em;
				line-height: 1.15;
				color: color-mix(in srgb, var(--nation, #f4f1e8) 78%, #fff);
				text-shadow: 0 1px 2px rgba(0, 0, 0, 0.65);
			}
			& .card-title {
				font-size: 0.58rem;
				line-height: 1.2;
				color: color-mix(in srgb, #f4f1e8 78%, transparent);
				display: -webkit-box;
				-webkit-line-clamp: 2;
				line-clamp: 2;
				-webkit-box-orient: vertical;
				overflow: hidden;
				text-shadow: 0 1px 2px rgba(0, 0, 0, 0.55);
			}
			&.card-character .card-title:not(.card-job) {
				/* Face tiles: style line + name carry the rank; drop the long title. */
				display: none;
			}
			&.card-character .card-title.card-job {
				/* Gods keep their role on the compressed tile. */
				display: -webkit-box;
			}
			& .flag {
				width: 0.85rem;
				height: 0.55rem;
			}
		}
	}

	/* A portrait tile is a small lit stage. At rest one light falls behind the head and the corners go
	   dark. Under the pointer ($lib/cardLight) or the keyboard's focus the light wakes and leans toward the
	   hand, the figure steps forward from its feet, and the name stands behind it in hanja, cut in Stele.
	   Only transform and opacity move. */

	.grid.dense .card.card-dense.card-character .avatar:not(.model-avatar) {
		container-type: size;
		--wall: color-mix(in srgb, var(--k) 78%, var(--bg));
		background:
			radial-gradient(95% 72% at 50% 30%, transparent 30%, rgb(6 5 4 / 0.34) 100%),
			radial-gradient(70% 48% at 50% 26%, rgb(255 244 222 / 0.16), transparent 100%),
			var(--wall);
		&::before,
		&::after {
			position: absolute;
			pointer-events: none;
			opacity: 0;
			transition:
				opacity 320ms var(--ease-out),
				transform 420ms var(--ease-out);
		}
		&::before {
			content: '';
			inset: -30%;
			background: radial-gradient(38% 32% at 50% 42%, rgb(255 240 210 / 0.55), rgb(255 240 210 / 0.16) 55%, transparent 100%);
			transform: translate3d(calc(var(--lx, 0) * 12%), calc(var(--ly, 0) * 9%), 0);
		}
		&[data-hanja]::after {
			content: attr(data-hanja);
			top: 3cqh;
			left: 4cqw;
			writing-mode: vertical-rl;
			font-family: 'Stele Text', serif;
			font-size: min(44cqw, calc(56cqh / var(--n, 2)));
			font-weight: 700;
			line-height: 1;
			letter-spacing: 0;
			color: rgb(255 248 232 / 0.9);
			transform: translate3d(calc(var(--lx, 0) * -3px), 10px, 0);
		}
		& img {
			position: relative;
			z-index: 1;
			transform-origin: 50% 100%;
			transform: translate3d(calc(var(--lx, 0) * 3px), 0, 0) scale(var(--art-scale, 1));
			transition: transform 420ms var(--ease-out);
		}
	}

	/* The spoiler eye and the years of a reign keep their corner. */
	.grid.dense .card.card-dense.card-character {
		&:has(.spoiler-mark) .avatar[data-hanja]::after,
		&:has(.reign-years) .avatar[data-hanja]::after {
			top: 2.1rem;
		}
		&:has(.spoiler-mark):has(.reign-years) .avatar[data-hanja]::after {
			top: 3.6rem;
		}
	}

	.card.card-org {
		align-items: flex-start;
	}

	@mixin lit {
		--art-scale: 1.07;
		& .avatar::before {
			opacity: 1;
		}
		& .avatar[data-name='on']::after {
			opacity: 1;
			transform: translate3d(calc(var(--lx, 0) * -3px), calc(var(--ly, 0) * -2px), 0);
		}
	}
	.grid.dense .card.card-dense.card-character {
		&:focus-visible,
		&:active {
			@include lit;
		}
		/* A finger has no hover, and a tap would leave one behind. */
		@media (hover: hover) {
			&:hover {
				@include lit;
			}
		}
	}

	.card:hover {
		border-color: color-mix(in srgb, var(--k) 35%, var(--hairline));
		box-shadow: var(--shadow-soft);
	}

	.card:focus-visible {
		outline: none;
		border-color: color-mix(in srgb, var(--gold) 70%, transparent);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--gold) 22%, transparent);
	}

	.showcase {
		position: relative;
		display: block;
		width: 100%;
		aspect-ratio: var(--thumb-ratio, 16 / 10);
		overflow: hidden;
		background: color-mix(in srgb, var(--k) 12%, var(--panel-sunken));
		&.showcase-bond {
			/* Relationship boards are 2:1 tenebrist two-shots; keep both faces and the gesture between them. */
			aspect-ratio: var(--thumb-ratio, 2 / 1);
			background: var(--showcase-void);
		}
		&.empty {
			display: grid;
			place-items: center;
		}
		& img {
			display: block;
			width: 100%;
			height: 100%;
			object-fit: cover;
			object-position: center;
		}
		&.showcase-flag img {
			/* Nation flags — contain-fit on kingdom accent, not photo crop. */
			object-fit: contain;
			object-position: center;
			padding: 1rem 1.25rem;
			box-sizing: border-box;
		}
		&.showcase-sword {
			/* Sword pommel boards — square tile, full blade in frame. */
			background: var(--showcase-void);
			& img {
				object-fit: contain;
				object-position: center;
				padding: 0.55rem;
				box-sizing: border-box;
			}
		}
		&.showcase-relic {
			/* Relic object boards — square tile, full object in frame. */
			background: var(--showcase-void);
			& img {
				object-fit: contain;
				object-position: center;
				padding: 0.55rem;
				box-sizing: border-box;
			}
			&.showcase-landscape img {
				object-fit: cover;
				padding: 0;
			}
		}
	}

	.showcase-initial {
		position: relative;
		z-index: 1;
		font-family: var(--serif);
		font-weight: 700;
		font-size: 2.4rem;
		color: var(--fg-dim);
		opacity: 0.55;
	}

	.card-showcase .meta {
		padding: 1rem 1.35rem 1.25rem;
		position: relative;
		z-index: 1;
	}

	.city-chip {
		color: var(--fg-dim);
	}

	/* Portrait frame (2:3) — match asset ratio so full figure fits, no square crop. */

.model-avatar {
		padding: 0;
		background: #1b1815;
	}
	.model-avatar.model-showcase {
		width: 100%;
		aspect-ratio: auto;
		align-self: stretch;
	}
	/* several pieces: a grid of small stages, each its own still that turns with the card */
	.model-avatar.model-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		grid-auto-rows: 1fr;
		gap: 1px;
		place-items: stretch;
		&[data-n='3'] {
			grid-template-columns: 1fr 1fr;
			& .model-cell:first-child {
				grid-column: 1 / -1;
			}
		}
		&[data-n='5'],
		&[data-n='6'] {
			grid-template-columns: 1fr 1fr 1fr;
		}
		&[data-n='5'] .model-cell:first-child {
			grid-column: span 2;
		}
		/* a showcase card with five: one row, one stage each */
		&.model-showcase[data-n='5'] {
			grid-template-columns: repeat(5, 1fr);
			& .model-cell:first-child {
				grid-column: auto;
			}
		}
		& .model-cell {
			position: relative;
			min-width: 0;
			min-height: 0;
			overflow: hidden;
			background: #1b1815;
		}
	}

		.avatar {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 5.5rem;
		aspect-ratio: 2 / 3;
		height: auto;
		overflow: hidden;
		border-radius: var(--radius);
		font-family: var(--serif);
		font-weight: 700;
		font-size: 1.65rem;
		color: var(--fg-dim);
		background: transparent;
		& img {
			display: block;
			width: 100%;
			height: 100%;
			object-fit: contain;
			object-position: center bottom;
			background: transparent;
		}
		&.silhouette img {
			opacity: 0.62;
		}
		&.seal {
			font-family: 'Stele Text', 'LXGW WenKai TC', 'Nanum Brush Script', serif;
			font-size: 1.7rem;
			font-weight: 700;
			letter-spacing: 0.02em;
			color: var(--k, var(--fg));
		}
		&.avatar-clan {
			background: transparent;
		}
	}

	/* Group cards — square roster montage of member portraits. */

	.avatar-roster {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 2px;
		flex-shrink: 0;
		width: 5.75rem;
		aspect-ratio: 1;
		overflow: hidden;
		border-radius: 10px;
		border: 1px solid var(--hairline);
		background: color-mix(in srgb, var(--k) 12%, var(--panel-sunken));
		&[data-n='2'] {
			/* Two members split the square; a trio gives the first a full column. */
			grid-template-rows: 1fr;
		}
		&[data-n='3'] .roster-cell:first-child {
			grid-row: span 2;
		}
		/* Five faces: two across the top, three along the bottom. */
		&[data-n='5'] {
			grid-template-columns: repeat(6, 1fr);
			grid-template-rows: 1fr 1fr;
		}
		&[data-n='5'] .roster-cell:nth-child(-n + 2) {
			grid-column: span 3;
		}
		&[data-n='5'] .roster-cell:nth-child(n + 3) {
			grid-column: span 2;
		}
	}

	.roster-cell {
		display: grid;
		place-items: center;
		overflow: hidden;
		font-family: var(--serif);
		font-weight: 700;
		font-size: 0.95rem;
		color: var(--fg-dim);
		& img {
			display: block;
			width: 100%;
			height: 100%;
			object-fit: cover;
			object-position: center top;
		}
		&.silhouette img {
			opacity: 0.62;
		}
	}

	.meta {
		min-width: 0;
		display: grid;
		align-content: start;
		align-items: start;
		justify-items: start;
		gap: 0.16rem;
		padding-top: 0;
	}

	.card-style {
		font-family: var(--serif);
		font-size: 0.78rem;
		font-weight: 650;
		font-style: italic;
		letter-spacing: 0.01em;
		line-height: 1.15;
		color: var(--nation, var(--fg-dim));
	}

	.card.card-foreign {
		box-shadow: inset 0 0 0 2px #fff6d4;
	}

	.grid.dense .card.card-dense.card-foreign {
		box-shadow:
			inset 0 0 0 3px #fff3c4,
			inset 0 0 16px rgb(255 244 200 / 0.35);
	}

	.card-power {
		display: inline-flex;
		align-items: center;
		margin-left: 0.28rem;
		padding: 0.05rem 0.32rem;
		border-radius: var(--radius-pill);
		font-family: var(--ui);
		font-size: 0.62rem;
		font-weight: 650;
		letter-spacing: 0.02em;
		line-height: 1.3;
		color: color-mix(in srgb, var(--gold) 85%, var(--fg-strong));
		background: color-mix(in srgb, var(--gold) 16%, transparent);
		border: 1px solid color-mix(in srgb, var(--gold) 32%, transparent);
		text-shadow: none;
	}

	.card-name {
		font-family: var(--serif);
		font-weight: 500;
		font-size: 1.22rem;
		line-height: 1.1;
		color: var(--fg-strong);
		letter-spacing: -0.025em;
		& .rank {
			font-weight: 500;
			opacity: 0.72;
			margin-right: 0.15rem;
		}
		& .given {
			font-weight: 700;
		}
	}

	.card-monarch-lead .card-name.card-reign {
		font-weight: 700;
	}

	.card-monarch-lead .card-personal {
		font-size: 0.72rem;
		font-weight: 550;
	}

	.card-monarch-lead .card-epithet {
		color: color-mix(in srgb, var(--nation, var(--k)) 70%, var(--fg-strong));
	}

	.kingdom-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.28rem;
		padding: 0.12rem 0.48rem 0.12rem 0.28rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--panel-2, var(--panel)) 88%, transparent);
		border: 1px solid var(--hairline);
		&.origin-pill {
			background: color-mix(in srgb, var(--origin, var(--k)) 16%, var(--panel-2, var(--panel)));
			border-color: color-mix(in srgb, var(--origin, var(--k)) 34%, var(--hairline));
			.kingdom-label {
				color: color-mix(in srgb, var(--origin, var(--k)) 72%, var(--fg-strong));
				font-weight: 650;
			}
		}
	}

	.kingdom-pill.kingdom-present .kingdom-label {
		font-weight: 700;
	}

	.spoiler-mark {
		position: absolute;
		top: 0.4rem;
		left: 0.4rem;
		z-index: 4;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 1.55rem;
		height: 1.55rem;
		border-radius: 999px;
		color: #f4f1e8;
		background: rgb(12 10 8 / 0.72);
		border: 1px solid rgb(244 241 232 / 0.35);
		pointer-events: none;
		.material-symbols-outlined {
			font-size: 0.95rem;
			line-height: 1;
		}
	}

	.card:has(.reign-years) .spoiler-mark {
		top: 1.85rem;
	}

	.reign-years {
		position: absolute;
		top: 0.45rem;
		left: 0.45rem;
		z-index: 2;
		padding: 0.14rem 0.42rem;
		border-radius: 999px;
		font-family: var(--ui);
		font-size: 0.62rem;
		font-weight: 650;
		letter-spacing: 0.02em;
		color: var(--fg-dim);
		background: color-mix(in srgb, var(--panel) 80%, transparent);
		border: 1px solid var(--hairline);
		pointer-events: none;
	}

	.lead-dot {
		font-style: normal;
		font-size: 0.55rem;
		vertical-align: middle;
		margin-left: 0.25rem;
		color: var(--fg-dim);
	}

	.card-sub {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem;
		font-family: var(--ui);
		font-size: 0.74rem;
		font-weight: 400;
		letter-spacing: var(--tracking-ui);
		line-height: 1.2;
		color: var(--fg-faint);
	}

	.sep {
		opacity: 0.45;
	}

	.card-sub .native {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.35rem;
		font-family: 'Stele Text', 'Noto Serif KR', var(--serif);
		font-size: 0.78rem;
		letter-spacing: 0.02em;
		color: var(--fg-dim);
	}

	.card-sub .hanja {
		font-weight: 700;
		color: var(--fg-faint);
	}

	.card-people-sub .modern {
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		font-size: 0.68rem;
		color: color-mix(in srgb, var(--k) 70%, var(--fg));
	}

	.card-ruler {
		font-style: normal;
		font-weight: 650;
		& .ruler-native {
			font-weight: 500;
			opacity: 0.75;
		}
	}

	.flag {
		width: 0.9rem;
		height: 0.6rem;
		object-fit: cover;
		border-radius: 1px;
	}

	/* A bond's one-line summary (“Loyalty”, “Girl Dad”), in its colour. */

	.event-sides {
		display: flex;
		flex-wrap: wrap;
		gap: 0.28rem 0.45rem;
	}

	.grid.event-board {
		grid-template-columns: 1fr;
		&.dense {
			grid-template-columns: 1fr;
			gap: 0.7rem;
		}
	}

	.card.card-event {
		display: grid;
		grid-template-columns: minmax(8rem, 1fr) minmax(12rem, 1.4fr) minmax(8rem, 1fr);
		align-items: center;
		gap: 0.85rem;
		min-height: 8.6rem;
		padding: 0.9rem 1rem;
		overflow: hidden;
		&.card-phase {
			grid-template-columns: 1fr;
			min-height: 0;
			padding: 0.65rem 1rem;
		}
	}

	.ev-side {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.35rem;
		min-width: 0;
	}
	.ev-hold { align-items: flex-end; text-align: right; }

	.ev-cluster {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.12rem;
		min-width: 0;
	}

	.ev-hold .ev-cluster { align-items: flex-end; }

	.ev-cluster.alliance {
		padding: 0.35rem 0.55rem;
		border: 1px solid var(--hairline);
		border-radius: 0.75rem;
	}

	.ev-nation {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-size: 0.95rem;
		line-height: 1.2;
		&.won { font-weight: 750; }
	}

	.ev-gens {
		display: flex;
		flex-direction: column;
		gap: 0.08rem;
		min-width: 0;
	}

	.ev-lead {
		font-size: 0.78rem;
		line-height: 1.25;
		color: var(--fg-dim);
	}

	.ev-count {
		font-size: 0.72rem;
		line-height: 1.2;
		color: var(--fg-faint, var(--fg-dim));
	}

	.ev-frame {
		position: relative;
		min-width: 0;
	}

	.ev-thumb {
		position: relative;
		display: block;
		aspect-ratio: 2 / 1;
		width: 100%;
		border-radius: 0.75rem;
		background: color-mix(in srgb, var(--k) 22%, var(--panel-sunken, var(--panel)));
		overflow: hidden;
	}

	.ev-still {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.ev-vector {
		position: absolute;
		right: 12%;
		bottom: 3.15rem;
		left: 12%;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 0.28rem;
		color: #fff;
		font-size: 0.85rem;
		font-weight: 750;
		text-shadow: 0 1px 2px rgb(0 0 0 / 0.9);
		.shaft {
			flex: 1;
			height: 1px;
			background: currentColor;
			box-shadow: 0 0 2px rgb(0 0 0 / 0.85);
		}
	}

	.ev-mark {
		position: absolute;
		top: 50%;
		left: 50%;
		translate: -50% -70%;
		font-size: 2.6rem;
		opacity: 0.85;
	}

	.ev-faces {
		position: absolute;
		top: -0.45rem;
		z-index: 2;
		display: flex;
		max-width: 70%;
		&.left { left: -0.15rem; }
		&.right { right: -0.15rem; flex-direction: row-reverse; }
	}

	.ev-face {
		display: grid;
		place-items: center;
		width: 2.2rem;
		height: 2.2rem;
		overflow: hidden;
		border-radius: 50%;
		background: color-mix(in srgb, var(--panel) 88%, var(--fg) 12%);
		box-shadow: 0 0 0 2px var(--bg, #15120e);
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--fg-dim);
		.ev-faces .ev-face + & { margin-left: -0.5rem; }
		.ev-faces.right .ev-face + & { margin-left: 0; margin-right: -0.5rem; }
		& img {
			width: 100%;
			height: 100%;
			object-fit: cover;
			object-position: center 18%;
		}
	}

	.ev-cap {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		display: flex;
		flex-direction: column;
		gap: 0.05rem;
		padding: 1.5rem 0.6rem 0.4rem;
		border-radius: 0 0 0.75rem 0.75rem;
		background: linear-gradient(to top, rgb(0 0 0 / 0.72), transparent);
		color: #fff;
		pointer-events: none;
	}

	.ev-date { font-size: 0.68rem; font-weight: 650; letter-spacing: 0.02em; opacity: 0.9; }
	.ev-prefix { font-size: 0.68rem; font-weight: 500; opacity: 0.8; }
	.ev-place {
		font-size: 1rem;
		font-weight: 750;
		line-height: 1.15;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.ev-native {
		font-family: 'Stele Text', 'Noto Serif KR', var(--serif);
		font-size: 0.72rem;
		opacity: 0.82;
	}

	.ev-phase {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.3rem 0.55rem;
	}

	.ev-when { color: var(--fg-dim); font-size: 0.9rem; }

	@media (max-width: 720px) {
		.card.card-event:not(.card-phase) {
			grid-template-columns: 1fr;
			.ev-hold { align-items: flex-start; text-align: left; }
			.ev-hold .ev-cluster { align-items: flex-start; }
		}
	}

	.card-summary {
		margin-top: 0.35rem;
		font-family: var(--serif);
		font-size: 1rem;
		font-style: italic;
		font-weight: 500;
		letter-spacing: -0.01em;
		line-height: 1.25;
		color: color-mix(in srgb, var(--k) 65%, var(--fg-strong));
	}

	.card-epithet {
		margin-top: 0.08rem;
		font-family: var(--serif);
		font-size: 0.82rem;
		font-weight: 600;
		font-style: italic;
		letter-spacing: 0.01em;
		line-height: 1.2;
		color: color-mix(in srgb, var(--k) 55%, var(--fg-strong));
	}

	.card-title {
		margin-top: 0.2rem;
		font-family: var(--serif);
		font-size: 0.86rem;
		font-style: italic;
		font-weight: 400;
		letter-spacing: -0.005em;
		line-height: 1.3;
		color: var(--fg-dim);
	}

	.card-hexes {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 0.75rem;
		margin-top: 0.5rem;
	}

	/* Colour swatch: a small lit dot and a quiet code. */

	.card-hex {
		display: inline-flex;
		align-items: center;
		gap: 0.38rem;
		width: fit-content;
		max-width: 100%;
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 0.6rem;
		font-weight: 400;
		letter-spacing: 0.06em;
		line-height: 1;
		text-transform: uppercase;
		color: var(--fg-faint);
		&::before {
			content: '';
			width: 0.55rem;
			height: 0.55rem;
			flex-shrink: 0;
			border-radius: 50%;
			background: var(--chip, var(--k));
			box-shadow: 0 0 0 1px color-mix(in srgb, var(--fg) 14%, transparent);
		}
	}

	.card-tier {
		display: inline-flex;
		align-items: center;
		width: fit-content;
		margin-top: 0.12rem;
		padding: 0.1rem 0.42rem;
		border-radius: var(--radius-pill);
		font-family: var(--ui);
		font-size: 0.62rem;
		font-weight: 600;
		letter-spacing: var(--tracking-ui);
		text-transform: uppercase;
		--tag: var(--gold);
		color: color-mix(in srgb, var(--tag) 80%, var(--fg-strong));
		background: color-mix(in srgb, var(--tag) 14%, transparent);
		border: 1px solid color-mix(in srgb, var(--tag) 26%, transparent);
		.card-god-marks & {
			margin-top: 0;
		}
		&[data-tier='S'] {
			--tag: #e8c873;
		}
		&[data-tier='IV'] {
			--tag: color-mix(in srgb, var(--k) 40%, #8aa0b8);
		}
		&[data-tier='demigod'] {
			--tag: color-mix(in srgb, var(--k) 55%, #c4a574);
		}
	}

	.card-job {
		margin-top: 0.12rem;
		font-family: var(--ui);
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		line-height: 1.25;
		color: color-mix(in srgb, var(--k) 55%, var(--fg-strong));
	}

	.card-god-marks {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.28rem;
		margin-top: 0.28rem;
	}

	.card-retired {
		display: inline-flex;
		align-items: center;
		width: fit-content;
		margin-top: 0.1rem;
		padding: 0.18rem 0.62rem;
		border-radius: var(--radius-pill);
		font-family: var(--ui);
		font-size: 0.62rem;
		font-weight: 800;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: #f4f1e8;
		background: color-mix(in srgb, #6b6a68 78%, #1a1917);
		border: 1px solid color-mix(in srgb, #9a9996 55%, transparent);
		box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 12%, transparent);
		.card-god-marks & {
			margin-top: 0;
		}
	}

	.card-domain {
		display: inline-grid;
		place-items: center;
		width: 1.15rem;
		height: 1.15rem;
		margin-right: 0.1rem;
		border-radius: 50%;
		font-family: var(--serif);
		font-size: 0.72rem;
		font-weight: 700;
		line-height: 1;
		color: #fffaf0;
		background: var(--domain);
		box-shadow: inset 0 0 0 1px color-mix(in srgb, #fffaf0 40%, transparent);
		flex-shrink: 0;
		&[data-kind='text'] {
			width: auto;
			min-width: 1.35rem;
			padding: 0 0.28rem;
			font-size: 0.55rem;
			font-weight: 800;
			letter-spacing: 0.02em;
		}
		&[data-kind='icon'] .material-symbols-outlined {
			font-size: 0.85rem;
			font-variation-settings: 'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20;
		}
	}

	.card-realm {
		display: inline-flex;
		align-items: baseline;
		gap: 0.25rem;
		width: fit-content;
		margin-top: 0.1rem;
		padding: 0.12rem 0.45rem;
		border-radius: var(--radius-pill);
		font-size: 0.62rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--k) 72%, var(--fg-strong));
		background: color-mix(in srgb, var(--k) 13%, transparent);
		border: 1px solid color-mix(in srgb, var(--k) 24%, transparent);
		& .realm-ko {
			letter-spacing: 0;
			text-transform: none;
			opacity: 0.9;
			font-size: 0.85em;
		}
	}

	.card-line {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		margin-top: 0.35rem;
		font-family: var(--ui);
		font-size: 0.82rem;
		letter-spacing: var(--tracking-ui);
		line-height: 1.4;
		color: var(--fg-dim);
	}

	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		border: 0;
	}

	@media (max-width: 960px) {
		.wiki {
			--gutter-l: max(1.05rem, env(safe-area-inset-left, 0px));
			--gutter-r: max(1.05rem, env(safe-area-inset-right, 0px));
		}
		.group h2 {
			font-size: 1.25rem;
		}
		.filters {
			width: 100%;
			padding: 0.55rem 0.6rem;
		}
		.chip-row {
			padding-left: 4.9rem;
		}
		.grid {
			grid-template-columns: 1fr;
			gap: 1rem;
			&.dense {
				grid-template-columns: repeat(auto-fill, minmax(7.25rem, 1fr));
				gap: 0.45rem;
				&.thumbs-wide {
					grid-template-columns: repeat(2, minmax(0, 1fr));
				}
				&.culture-thumbs {
					grid-template-columns: repeat(auto-fill, minmax(7.25rem, 1fr));
				}
			}
		}
		.avatar {
			width: 5rem;
		}
		.card.card-character .avatar,
		.card.card-character .avatar.avatar-clan {
			width: 6.4rem;
			min-height: 9.6rem;
		}
		.grid.dense .card.card-dense.card-character .avatar,
		.grid.dense .card.card-dense.card-character .avatar.avatar-clan {
			width: 100%;
			min-height: 0;
		}
		.card {
			min-height: 9.6rem;
		}
		.grid.dense .card.card-dense {
			min-height: 0;
			padding: 0;
		}
		.card {
			padding: 1rem 1.1rem;
			&.card-character .meta {
				padding: 0.9rem 1rem 0.95rem 0.9rem;
			}
		}
		.grid.dense .card.card-dense .meta {
			padding: 2rem 0.45rem 0.4rem;
		}
	}

	@keyframes rule-draw {
		from {
			opacity: 0;
			transform: scaleX(0);
		}
	}

	/* Section rules sweep out as their heading scrolls in. */

	@supports (animation-timeline: view()) {
		.group h2::after {
			transform-origin: left center;
			animation: rule-draw linear both;
			animation-timeline: view();
			animation-range: entry 20% cover 35%;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.card,
		.wiki,
		.grid > li,
		.search,
		.group h2::after {
			animation: none;
			transition: none;
		}
		.card .avatar img,
		.card .showcase img {
			transform: none;
		}
		/* The light and the name still answer, without moving. */
		.grid.dense .card.card-dense.card-character .avatar:not(.model-avatar) {
			&::before,
			&::after,
			& img {
				transform: none;
				transition: none;
			}
		}
	}

	/* ID cards view: each god's staff card is the thumbnail. */
	.grid.id-cards {
		grid-template-columns: repeat(auto-fill, minmax(13.5rem, 1fr));
		gap: 1.6rem 1.2rem;
	}

	.id-thumb {
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		text-align: left;
		cursor: pointer;
		border-radius: 10px;
		transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.id-thumb:hover {
		transform: translateY(-3px);
	}

	.id-thumb:focus-visible {
		outline: 2px solid var(--fg);
		outline-offset: 3px;
	}
</style>
