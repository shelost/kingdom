<script lang="ts">
	import { browser } from '$app/environment';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Lifespan from '$lib/components/Lifespan.svelte';
	import { ordinalSuffix } from '$lib/names';
	import { HISTORICAL_TAG, tieTrail } from '$lib/relations';
	import {
		byId,
		regnalOf,
		avatarOf,
		nameOf,
		titleOf,
		titleKoOf,
		kingdomName,
		koreanOf,
		stageGalleryOf,
		isPlaceholderArt,
		isMonarch,
		KINGDOMS,
		ERA_TAG_META,
		colorOf,
		accentColorsOf,
		hangulInitial,
		hasHumanAge,
		photoOf,
		binyeoArtOf,
		swordArtOf,
		objectArtOf,
		posterArtOf,
		stillsArtOf,
		kingdomFlag,
		resolveStage,
		sortHwarangMembers,
		groupByHwarangClass,
		hwarangClassColor,
		groupLookOf,
		type Person,
		type CareerOffice,
		type NationTurn
	} from '$lib/people';
	import { iconsOf, iconKindLabel, type WorldIcon } from '$lib/godIcons';
	import { relicPlates } from '$lib/relics';
	import RelicName from '$lib/components/RelicName.svelte';
	import { EP_QUERY, reading } from '$lib/readingState.svelte';
	import { firstLabel, firstsOf, laterLabel } from '$lib/firsts';
	import { episodeQueryForTitle } from '$lib/lifeArcView';
	import { hrefWithNsfw } from '$lib/nsfwUi.svelte';
	import { koChrome, ui } from '$lib/uiLang';
	import { storyImg } from '$lib/img';
	import { staticAsset } from '$lib/staticAsset.svelte';
	import {
		kindOf,
		kindLabel,
		lifespanOf,
		formatYear,
		careerYearsOf,
		careerAgesOf,
		bondsFor,
		bondPlacesOf,
		bondsAtPlace,
		betweenPeople,
		appearanceCount,
		powerOf,
		godTierLabel,
		godWikiOf,
		domainMarkOf,
		orgsOf,
		membersOf,
		groupsOf,
		groupMembersOf,
		beliefRostersOf,
		clanOf,
		clanEntriesOf,
		clanMembersOf,
		clanAffiliationOf,
		nationOf,
		isCivilization,
		civilizationCoverOf,
		politiesOf,
		famousOf,
		realmPlaceOf,
		parentPlaceOf,
		placesInCity,
		roomsInCity,
		citiesOfKingdom,
		showsWikiAccent,
		ownersOf,
		hasOwnerRoster,
		swordsOf,
		swordOfPerson,
		animalsOf,
		instrumentsOf,
		clothingOf,
		relicsOf,
		worksOf,
		makersOf,
		membersByKingdom,
		chronological,
		isSpoilerProfile,
		type MemberBand,
		cultureOriginTag,
		shelfKind
	} from '$lib/wiki';
	import { buildChatPrompt, isChatPersona } from '$lib/chatPrompt';
	import { birthNameOf, groupMonarchCard, royalNameOf } from '$lib/givenNames';
	import { ensureStars, isStarred, starKey } from '$lib/imageStarsUi.svelte';
	import StarBadge from './StarBadge.svelte';
	import type { Attachment } from 'svelte/attachments';
	import WikiText from '$lib/components/WikiText.svelte';
	import ModelThumb from './ModelThumb.svelte';
	import { IDENT, TOMBS, TOMBS_OF, tombKind, tombWiki } from '$lib/tombs';
	import { TOMB_TEXT } from '$lib/tombText';
	import { groundOf } from '$lib/placeGround';
	import PlaceGround from './PlaceGround.svelte';
	import { truthTag } from '$lib/truth';
	import { GROUP_NAMES, LAYER_LABEL, PERSON_NAMES, TRUTH_LABEL, namesOf } from '$lib/personNames';
	import Brief from './Brief.svelte';
	import WikiOrgCharts from './diagrams/WikiOrgCharts.svelte';
	import OrgChart from './diagrams/OrgChart.svelte';
	import { chartsForWikiEntry, hasDiagramChart } from './diagrams/wikiCharts';
	import { bondStillOf, scenesForPlace, scenesForWikiEntry, type WikiScene } from '$lib/wikiScenes';
	import { openLightbox } from '$lib/imageLightbox.svelte';
	import { editUi } from '$lib/editUi.svelte';
	import RelationHealth from './RelationHealth.svelte';
	import LifeArc from './LifeArc.svelte';
	import ArcEffects from './ArcEffects.svelte';
	import { effectsOnPerson } from '$lib/episodeArcs';
	import StagePreview from './stage/StagePreview.svelte';
	import GodIdCard from './GodIdCard.svelte';
	import { GOD_DEPARTMENTS, GRADE_TITLES, godCardOf, tierOfGrade } from '$lib/godRanks';
	import { placeView, placeYear, stageSiteOf } from '$lib/stage/placeStage';

	const TURN_MARK: Record<NationTurn['mark'], string> = {
		rise: '↗ Rise',
		high: '★ High',
		hold: '🛡️ Hold',
		fall: '↘ Fall',
		low: '▼ Low'
	};

	let {
		entry,
		expanded = false,
		onBack,
		onOpen,
		onExpand,
		onCollapse,
		onScrollEl
	}: {
		entry: Person;
		expanded?: boolean;
		onBack: () => void;
		onOpen: (id: string) => void;
		onExpand?: () => void;
		onCollapse?: () => void;
		onScrollEl?: (el: HTMLElement | null) => void;
	} = $props();

	function bindScroll(node: HTMLElement) {
		onScrollEl?.(node);
		return () => onScrollEl?.(null);
	}

	let k = $derived({ ...KINGDOMS[entry.kingdom], color: colorOf(entry) });
	let accents = $derived(accentColorsOf(entry));
	let showAccent = $derived(showsWikiAccent(entry));
	/** Wiki portrait preview — null = base Person fields. */
	let previewLook = $state<string | null>(null);
	let stageRows = $derived(stageGalleryOf(entry));
	let hasStageGallery = $derived(stageRows.length > 1);
	/** Every image of a character, one per look (portraits, stages, poster, unlinked `ch_*` files). */
	let art = $derived(avatarOf(entry, undefined, null, previewLook));
	let photo = $derived(photoOf(entry));
	let binyeoArt = $derived(binyeoArtOf(entry));
	let swordArt = $derived(swordArtOf(entry));
	let objectArt = $derived(objectArtOf(entry));
	let posterArt = $derived(posterArtOf(entry));
	let ensembleStills = $derived(stillsArtOf(entry));
	let worldIcons = $derived(iconsOf(entry.id));
	let flag = $derived(kingdomFlag(entry.kingdom));
	let bookFirsts = $derived(firstsOf(entry.id));

	function iconSrc(icon: WorldIcon): string | undefined {
		return icon.src ? (staticAsset(icon.src) ?? icon.src) : undefined;
	}

	function episodeHref(title: string): string {
		const q = episodeQueryForTitle(title);
		const base = q ? `${resolve('/read')}?${EP_QUERY}=${encodeURIComponent(q)}` : resolve('/read');
		return hrefWithNsfw(base, page.url);
	}
	/** Profiles lead with the birth name; the temple / reign name sits small above. */
	let birth = $derived(birthNameOf(entry));
	let royal = $derived(royalNameOf(entry));
	let koMode = $derived(reading.lang === 'ko');
	/** Every name the person went by (`$lib/personNames`). */
	let nameRows = $derived(hasHumanAge(entry) || GROUP_NAMES[entry.id] ? namesOf(entry) : []);
	/** The entry whose late-revealed names the reader asked to see. */
	let namesRevealedFor = $state<string | null>(null);
	/** The entry whose name sources the reader opened. */
	let namesSourcesFor = $state<string | null>(null);
	/** The entry whose full event list the reader opened. */
	let eventsOpenFor = $state<string | null>(null);
	/** Key events shown before "All events". */
	const EVENTS_SHOWN = 6;
	/** Culture shelf: where the thing is from, with its flag (the musok crest for Korea). */
	let originTag = $derived(cultureOriginTag(entry, koMode ? 'ko' : 'en'));
	let truth = $derived(truthTag(entry, koMode ? 'ko' : 'en'));
	/** A thing on the Culture shelf the halls have built leads with the model; its stills go to the gallery. */
	let heroModel = $derived(shelfKind(entry) === 'culture' || entry.model?.startsWith('tomb:') ? entry.model : undefined);
	/** A tomb's own page (Heewon, 2026-12-11): the tomb, who lies there, and how sure we are. */
	let tomb = $derived(entry.id.startsWith('tomb-') ? TOMBS.find((t) => tombWiki(t.id) === entry.id) : undefined);
	let tombText = $derived(tomb ? TOMB_TEXT[tomb.id] : undefined);
	/** Photographs of the real site today, its official websites and sources (Heewon, 2026-12-11). */
	let ground = $derived(groundOf(entry.id));
	/** The regnal number of a king or queen who lies in a tomb: their own page's seat, or the one the tomb gives. */
	const seatOf = (b: { id?: string; n?: number }): number | undefined => b.n ?? (b.id && byId.get(b.id) ? regnalOf(byId.get(b.id)!) : undefined);
	/** Where this person lies, or is said to. */
	let liesIn = $derived(TOMBS_OF.get(entry.id) ?? []);
	const LANG_EVIDENCE = {
		attested: { en: 'Written record', ko: '글이 남음' },
		fragments: { en: 'Fragments only', ko: '조각만 남음' },
		unknown: { en: 'Unknown', ko: '알 수 없음' }
	};
	const LANG_DECISION = {
		canon: { en: 'Chosen by Heewon', ko: 'Heewon이 정함' },
		proposed: { en: 'Proposed, not yet chosen', ko: '제안, 아직 정하지 않음' }
	};
	const SURE_LABEL: Record<string, { en: string; ko: string }> = {
		record: { en: 'Record', ko: '기록' },
		reading: { en: 'A reading', ko: '추정' },
		legend: { en: 'Legend', ko: '전설' },
		unknown: { en: 'Unknown', ko: '미상' }
	};
	let ko = $derived(birth?.korean ?? koreanOf(entry, null, previewLook));
	let stagedName = $derived(resolveStage(entry, null, previewLook));
	let hanja = $derived(birth?.hanja ?? stagedName?.hanja ?? entry.hanja);
	let civilization = $derived(isCivilization(entry.id));
	let polities = $derived(civilization ? politiesOf(entry.id) : []);
	let famous = $derived(civilization ? famousOf(entry.id) : []);
	let beliefRosters = $derived(
		entry.conceptKind === 'belief' ? beliefRostersOf(entry) : []
	);
	let royalKo = $derived(royal?.korean);
	let royalHanja = $derived(royal?.hanja);
	let isBond = $derived(entry.entity === 'relationship');
	let isPlace = $derived(entry.entity === 'place');
	/** Places built on the 3D stage get an orbitable preview. */
	let stageSite = $derived(isPlace ? stageSiteOf(entry.id) : undefined);
	let isPhrase = $derived(entry.conceptKind === 'idiom' || entry.id.startsWith('phrase-'));
	/** A modern slogan in seventh-century dress (`$lib/slogans`): marked as parody wherever it is shown. */
	let isSlogan = $derived(entry.conceptKind === 'slogan');
	let isGod = $derived(entry.entity === 'god');
	let domainMark = $derived(isGod || entry.godTier === 'demigod' ? domainMarkOf(entry) : null);
	let godWiki = $derived(isGod || entry.godTier === 'demigod' ? godWikiOf(entry) : null);
	let retiredGod = $derived(!!entry.retired);
	/** A god's staff card: department, grade and post (`$lib/godRanks`). */
	let godCard = $derived(godCardOf(entry));
	let who = $derived(
		koMode
			? (birth?.korean ?? koreanOf(entry, null, previewLook) ?? birth?.english ?? nameOf(entry, null, previewLook))
			: (birth?.english ??
					(entry.wikiName && !previewLook ? entry.wikiName : nameOf(entry, null, previewLook)))
	);
	let plates = $derived(entry.entity === 'relic' ? relicPlates(entry.id) : null);
	let role = $derived(
		koMode
			? titleKoOf(entry, null, previewLook)
			: (godWiki?.role ?? titleOf(entry, null, previewLook))
	);
	let isOrg = $derived(entry.entity === 'organization');
	let isTribe = $derived(entry.entity === 'tribe');
	let isGroup = $derived(entry.entity === 'group');
	let isClan = $derived(entry.entity === 'clan');
	let isSword = $derived(entry.entity === 'sword');
	let isAnimal = $derived(entry.entity === 'animal');
	let isInstrument = $derived(entry.entity === 'instrument');
	let isClothing = $derived(entry.entity === 'clothing');
	let isRelic = $derived(entry.entity === 'relic');
	/** Swords, animals, instruments and clothing list people in `owners` (wielders / rider / players / wearers). */
	let hasOwners = $derived(hasOwnerRoster(entry));
	let isNation = $derived(entry.entity === 'nation');
	let kind = $derived(kindOf(entry));
	let scenes = $derived(
		kind === 'character' ||
			kind === 'god' ||
			kind === 'animal' ||
			kind === 'flower' ||
			kind === 'object' ||
			kind === 'culture' ||
			kind === 'relationship' ||
			kind === 'place' ||
			kind === 'city' ||
			kind === 'room'
			? scenesForWikiEntry(entry.id)
			: []
	);
	let bondStill = $derived(bondStillOf(entry));
	/** A bond's painted 2:1 board (`avatar`) leads; otherwise its cover still. */
	let bondBoard = $derived(isBond && entry.avatar ? art : null);
	let bondArt = $derived(bondBoard ?? bondStill);
	/** A group, organization, or clan with a painted board leads with it, wide like a bond board. */
	let groupBoard = $derived(
		(isOrg || isGroup || isClan) && !!entry.avatar ? art : null
	);
	let tie = $derived(isBond ? tieTrail(entry) : undefined);
	/** Civilization cover (photo /civ still) — landscape, not a flag. */
	let civCover = $derived(civilization ? civilizationCoverOf(entry) : undefined);
	/** Nation detail hero uses the kingdom flag when present (not portrait art); civilizations use their cover still; bonds lead with their board or still. */
	let heroArt = $derived(
		civilization && civCover
			? civCover
			: isNation && flag
				? flag
				: (bondArt ?? art)
	);
	let isNationFlagHero = $derived(isNation && !!flag && !civilization);
	let isCivHero = $derived(!!(civilization && civCover));
	/** Places, animals, civilizations, and bonds / instruments with a cover still lead with a landscape still. Flowers use 2:3 boards like characters. */
	let isLandscapeHero = $derived(
		isPlace ||
			isAnimal ||
			isCivHero ||
			(isInstrument && entry.avatar !== entry.objectImage) ||
			!!bondArt ||
			!!groupBoard
	);
	/** Weapons and crowns — a square object board, not a portrait bust. */
	let isSquareHero = $derived((isSword || isClothing || isRelic) && !!heroArt);
	/** People / gods / clans — 2:3 bust beside identity, not a stacked landscape. */
	let isPortraitHero = $derived(
		!!heroArt && !isLandscapeHero && !isNationFlagHero && !isSquareHero
	);
	/** SFW stills tagged with this person. NSFW stays on /images + the modal, not the grid. */
	let galleryScenes = $derived.by(() => {
		const rest = scenes.filter((s) => !s.nsfw);
		const isPoster = (s: WikiScene) =>
			s.id.startsWith('poster_') ||
			s.id === 'yushin-sword-vertical' ||
			s.id === 'chunchu-strategist';
		const starred = (s: WikiScene) => isStarred(starKey(s.art, s.id));
		const posters = rest.filter(isPoster);
		const others = rest.filter((s) => !isPoster(s));
		const ordered = [...posters, ...others.filter(starred), ...others.filter((s) => !starred(s))];
		const seenPaths = ordered.map((s) => s.art.split('?')[0] ?? s.art);
		const extras: WikiScene[] = [];
		if (posterArt) {
			const posterPath = posterArt.split('?')[0] ?? posterArt;
			if (!seenPaths.includes(posterPath)) {
				extras.push({
					id: `poster_${entry.id}`,
					title: who,
					alt: `${who} — profile poster`,
					art: posterArt,
					episodeId: '',
					nsfw: false
				});
			}
		}
		if (heroModel) {
			for (const [i, art] of [heroArt, swordArt, objectArt].entries()) {
				if (!art || isPlaceholderArt(art)) continue;
				const path = art.split('?')[0] ?? art;
				if (seenPaths.includes(path) || extras.some((s) => (s.art.split('?')[0] ?? s.art) === path)) continue;
				extras.push({
					id: `board_${entry.id}_${i}`,
					title: who,
					alt: `${who} — ${['board', 'pommel', 'object'][i]}`,
					art,
					episodeId: '',
					nsfw: false
				});
			}
		}
		for (const [i, art] of ensembleStills.entries()) {
			const path = art.split('?')[0] ?? art;
			if (seenPaths.includes(path) || extras.some((s) => (s.art.split('?')[0] ?? s.art) === path)) {
				continue;
			}
			extras.push({
				id: `still_${entry.id}_${i}`,
				title: who,
				alt: `${who} — ensemble still`,
				art,
				episodeId: '',
				nsfw: false
			});
		}
		return extras.length ? [...extras, ...ordered] : ordered;
	});

	function openWikiGallery(list: WikiScene[], index: number, from?: EventTarget | null) {
		openLightbox(
			list.map((s) => ({
				src: s.art,
				alt: s.alt,
				title: s.title,
				caption: s.caption,
				nsfw: s.nsfw,
				episodeId: s.episodeId
			})),
			index,
			from
		);
	}
	let isCity = $derived(kind === 'city');
	let parentPlace = $derived(kind === 'place' || kind === 'room' ? parentPlaceOf(entry) : undefined);
	let nation = $derived(nationOf(entry.kingdom));
	let realmPlace = $derived(realmPlaceOf(entry));
	/** Skip empty Territory/Kingdom rows for unrooted cosmological places. */
	let showPolityRow = $derived(
		isBond ||
			isNation ||
			isCity ||
			!!parentPlace ||
			!!nation ||
			(!isPlace && !!realmPlace && realmPlace.id !== entry.id) ||
			(!isPlace && entry.kingdom === 'underworld' && !entry.realm) ||
			(!isPlace && entry.kingdom !== 'other' && entry.kingdom !== 'underworld')
	);
	let polityLabel = $derived(
		isPlace
			? isCity
				? 'Kingdom'
				: 'Territory'
			: isBond
				? 'Kingdoms'
				: realmPlace && !nation
					? 'Place'
					: 'Kingdom'
	);
	let childPlaces = $derived(entry.entity === 'place' ? placesInCity(entry.id) : []);
	let childRooms = $derived(isCity ? roomsInCity(entry.id) : []);
	let kingdomCities = $derived(isNation && !civilization ? citiesOfKingdom(entry.kingdom) : []);
	let relatedBonds = $derived(isBond ? [] : isPlace ? bondsAtPlace(entry.id) : bondsFor(entry.id));
	let bondPlaces = $derived(isBond ? bondPlacesOf(entry) : []);
	const PLACE_SCENE_CAP = 8;
	let bondPlaceRows = $derived(
		bondPlaces.map((pl) => ({
			place: pl,
			scenes: scenesForPlace(pl.id)
				.filter((s) => !s.nsfw)
				.slice(0, PLACE_SCENE_CAP)
		}))
	);
	let partners = $derived(isBond ? betweenPeople(entry) : []);
	let bondA = $derived(accents[0] ?? k.color);
	let bondB = $derived(accents[1] ?? accents[0] ?? k.color);
	let memberships = $derived(isOrg || isGroup || isClan || isBond || hasOwners ? [] : orgsOf(entry));
	/** The seals of the organisations a person belongs to, then the crest of each blood house (a Satek, a Yeon). */
	let crests = $derived(
		entry.crest
			? [{ id: entry.id, src: entry.crest, name: nameOf(entry) }]
			: [...memberships, ...(isOrg || isGroup || isBond || isPlace || hasOwners ? [] : clanEntriesOf(entry))]
					.flatMap((org) => (org.crest ? [{ id: org.id, src: org.crest, name: nameOf(org) }] : []))
					.slice(0, 3)
	);
	let groupMemberships = $derived(
		isOrg || isGroup || isClan || isBond || hasOwners ? [] : groupsOf(entry)
	);
	let orgMembers = $derived(
		isOrg
			? membersOf(entry.id)
			: isGroup
				? groupMembersOf(entry.id)
				: isClan
					? clanMembersOf(entry.id)
					: hasOwners
						? ownersOf(entry.id)
						: []
	);
	let orgRosterTitle = $derived(
		entry.ownersLabel ?? (isSword ? 'Owners' : 'Members')
	);
	let linkedSword = $derived(!isSword && entry.blade ? swordOfPerson(entry.id) : undefined);
	let personSwords = $derived(!isSword && entry.blade ? swordsOf(entry.id) : []);
	/** Animals, instruments, clothing and relics a character owns — one pill row each. */
	let personOwned = $derived(
		kind === 'character' || kind === 'god'
			? [
					{ label: 'Animals', items: animalsOf(entry.id) },
					{ label: 'Instruments', items: instrumentsOf(entry.id) },
					{ label: 'Clothing', items: clothingOf(entry.id) },
					{ label: 'Relics', items: relicsOf(entry.id) }
				].filter((row) => row.items.length)
			: []
	);
	/** A piece's makers (guild first), and what a guild or a maker made. */
	let makers = $derived(makersOf(entry));
	let works = $derived(worksOf(entry.id));
	let isHwarang = $derived(entry.id === 'hwarang');
	let orgRoster = $derived(isHwarang ? sortHwarangMembers(orgMembers) : orgMembers);
	/** A group whose whole roster sits a throne: birth name, reign title, numbered seat. */
	let monarchRoster = $derived(
		isGroup && orgRoster.length > 0 && orgRoster.every((m) => isMonarch(m))
	);
	let memberBands = $derived<MemberBand[]>(
		isHwarang
			? groupByHwarangClass(orgMembers)
			: entry.rosterBy === 'kingdom'
				? membersByKingdom(orgMembers)
				: []
	);
	/** Flat grid vs banded roster (Hwarang classes, kingdom bands, …). */
	let memberLayout = $state<'grid' | 'segmented'>('segmented');
	let canSegmentMembers = $derived(memberBands.length > 0);
	let showMemberBands = $derived(canSegmentMembers && memberLayout === 'segmented');
	let clanLabel = $derived(isOrg || isGroup || isClan || isBond || isPlace || hasOwners ? undefined : clanOf(entry));
	let clanEntries = $derived(
		isOrg || isGroup || isClan || isBond || isPlace || hasOwners ? [] : clanEntriesOf(entry)
	);
	let chartNodes = $derived(isOrg ? (entry.orgChart ?? []) : []);
	let life = $derived(lifespanOf(entry));
	let apps = $derived(appearanceCount(entry.id));
	let eraTags = $derived(entry.tags ?? []);
	let charts = $derived(isGroup ? [] : chartsForWikiEntry(entry.id));
	let showFlatOrgChart = $derived(
		isOrg && (entry.orgChart ?? []).length > 0 && !hasDiagramChart(entry.id)
	);
	let orgSectionTitle = $derived(
		entry.id === 'four_divisions' ? 'Cosmology' : charts.length ? 'Organization chart' : 'Institutions'
	);
	let canChat = $derived(isChatPersona(entry));
	let chatPrompt = $derived(canChat ? buildChatPrompt(entry) : '');
	let copiedForId = $state<string | null>(null);
	let promptCopied = $derived(copiedForId === entry.id);

	/** The gallery stops at this height (rem) until See all. */
	const GALLERY_MAX = 26;
	let galleryOpen = $state(false);
	/** Whether the stills run past `GALLERY_MAX`, so See all has anything to show. */
	let galleryTall = $state(false);

	const measureGallery: Attachment<HTMLElement> = (list) => {
		const ro = new ResizeObserver(() => {
			const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
			galleryTall = list.scrollHeight > GALLERY_MAX * rem + 1;
		});
		ro.observe(list);
		for (const child of list.children) ro.observe(child);
		return () => ro.disconnect();
	};

	$effect(() => {
		void ensureStars();
	});

	// A new entry starts on its base look with the gallery folded.
	$effect(() => {
		void entry.id;
		previewLook = null;
		galleryOpen = false;
	});

	async function copyChatPrompt() {
		if (!chatPrompt || !browser) return;
		try {
			await navigator.clipboard.writeText(chatPrompt);
			copiedForId = entry.id;
			setTimeout(() => {
				if (copiedForId === entry.id) copiedForId = null;
			}, 1600);
		} catch {
			/* ignore */
		}
	}

	function careerOrgId(office: CareerOffice): string | undefined {
		return office.org && byId.has(office.org) ? office.org : undefined;
	}</script>

<article
	class="detail"
	class:expanded
	style:--k={isBond ? bondA : k.color}
	style:--k2={isBond ? bondB : (entry.colorSecondary ?? k.color)}
	aria-label="{who} wiki entry"
>
	<header class="detail-bar">
		<button type="button" class="icon-btn" onclick={onBack} aria-label="Close">✕</button>
		{#if entry.main}<span class="badge lead">Lead</span>{/if}
		<span class="badge">{kindLabel(entry)}</span>
		{#if apps > 0}
			<span class="apps" title="Appearances in the chronicle">{apps}</span>
		{/if}
		<div class="bar-actions">
			{#if expanded}
				<button type="button" class="text-btn" onclick={() => onCollapse?.()}>
					<span class="material-symbols-outlined" aria-hidden="true">close_fullscreen</span>
					Peek
				</button>
			{:else}
				<button type="button" class="text-btn expand" onclick={() => onExpand?.()}>
					<span class="material-symbols-outlined" aria-hidden="true">open_in_full</span>
					Expand
				</button>
			{/if}
			<a class="text-btn" href={resolve('/read')} title="Back to the chronicle">Chronicle</a>
		</div>
	</header>

	<div class="detail-scroll" {@attach bindScroll}>
		{#key entry.id}
		<div class="body" class:split={expanded}>
		<div class="info">
		{#if photo && !isCivHero}
			<figure class="photo">
				<img {...storyImg(photo, { kind: 'hero', priority: true, alt: who, sizes: '40rem' })} />
				{#if entry.photoCredit}<figcaption>{entry.photoCredit}</figcaption>{/if}
			</figure>
		{/if}

		{#if heroArt && !isPortraitHero && !isSquareHero}
			<figure
				class="hero-art"
				class:stand-in={!isNationFlagHero && isPlaceholderArt(art)}
				class:place={isLandscapeHero}
				class:bond={!!bondBoard || ((isOrg || isGroup) && !!groupBoard)}
				class:nation={isNationFlagHero}
				aria-hidden="true"
			>
				<img
					{...storyImg(heroArt, {
						kind: isNationFlagHero ? 'place' : 'hero',
						priority: true,
						alt: '',
						sizes: isNationFlagHero ? '100vw' : '(max-width: 820px) 100vw, 40rem'
					})}
				/>
				{#if crests.length}
					<span class="crest-stack hero">
						{#each crests as crest (crest.id)}
							<img src={crest.src} alt="" title={crest.name} />
						{/each}
					</span>
				{/if}
			</figure>
		{/if}

		<div class="expo">
			{#snippet identity()}
				<div class="hero-id" class:text-only={!heroArt && !photo && !heroModel}>
					{#if !heroArt && !photo && !heroModel}
						<span
							class={['initial', { seal: !!entry.seal, long: (entry.seal?.length ?? 0) > 1 }]}
							aria-hidden="true">{hangulInitial(entry)}</span>
					{/if}
					{#if retiredGod}<span class="badge retired-badge">Retired</span>{/if}
					{#if royal}
						<p class="royal-name">
							{#if royalHanja}<span class="hanja">{royalHanja}</span>{/if}
							{#if royalKo}<span class="ko">{royalKo}</span>{/if}
							<span class="royal-en">{royal.english}</span>
						</p>
					{/if}
					<h1 class="name">
						{#if entry.hojokOrder != null}<span class="hojok-no">{entry.hojokOrder}</span>{/if}
						{#if plates}
							<RelicName
								spans={koMode ? plates.ko : plates.en}
								spaced={!koMode}
								lang={koMode ? 'ko' : undefined}
							/>
						{:else if entry.event}
							{@const ev = entry.event}
							{@const light = koMode && ev.placeKo ? ev.prefixKo : ev.prefix}
							{@const heavy = koMode && ev.placeKo ? ev.placeKo : ev.place}
							<RelicName
								spans={light ? [{ text: light, light: true }, { text: heavy }] : [{ text: heavy }]}
								spaced
								lang={koMode ? 'ko' : undefined}
							/>
						{:else}
							{who}
						{/if}
						{#if isSpoilerProfile(entry)}
							<span class="spoiler-badge" title={ui('Spoiler')}>
								<span class="material-symbols-outlined" aria-hidden="true">visibility_off</span>
								{ui('Spoiler')}
							</span>
						{/if}
					</h1>
					{#if entry.epithet && !koMode}
						<p class="epithet">{entry.epithet}</p>
					{/if}
					{#if role && (isGod || entry.godTier === 'demigod')}
						<p class="god-role">{role}</p>
					{/if}
					<p class="native">
						{#if hanja}
							<span class="hanja">
								{#if plates?.hanja}<RelicName spans={plates.hanja} />{:else}{hanja}{/if}
							</span>
						{/if}
						{#if ko && !koMode}
							<span class="ko" lang="ko" class:modern-gloss={isClan} title={isClan ? 'Modern bon-gwan / surname' : undefined}>
								{#if plates}<RelicName spans={plates.ko} lang="ko" />{:else}{ko}{/if}
							</span>
						{/if}
					</p>
					{#if entry.summary}
						<p class="short-desc">
							{entry.summary.en}<span class="short-desc-ko">{entry.summary.ko}</span>
						</p>
					{/if}
					{#if entry.quote}
						<figure class="quote">
							<blockquote>{entry.quote}</blockquote>
						</figure>
					{/if}
				</div>
			{/snippet}

			{#if heroModel}
				<div class="hero portrait square model-hero">
					{@render identity()}
					<figure class="hero-art model-art" aria-label={koMode ? '3D 모형: 끌어서 돌려 보기' : '3D model: drag to turn'}>
						<ModelThumb id={heroModel} fallback={heroArt ?? undefined} interactive />
					</figure>
				</div>
			{:else if (isPortraitHero || isSquareHero) && heroArt}
				<div class="hero portrait" class:square={isSquareHero}>
					{@render identity()}
					<figure
						class="hero-art"
						class:stand-in={isPlaceholderArt(art)}
						class:has-domain={!!domainMark}
						class:has-crests={crests.length > 0}
						aria-hidden="true"
					>
						{#if domainMark}
							<span
								class="domain-seal"
								class:retired={retiredGod}
								data-kind={domainMark.kind}
								style:--domain={domainMark.color}
								title={`${domainMark.en} · ${domainMark.ko}`}
							>
								<span class="domain-cord"></span>
								<span class="domain-disc">
									{#if domainMark.kind === 'icon'}
										<span class="material-symbols-outlined" aria-hidden="true">{domainMark.show}</span>
									{:else}
										{domainMark.show}
									{/if}
								</span>
							</span>
						{/if}
						<img
							{...storyImg(heroArt, {
								kind: isSquareHero ? 'hero' : 'portrait',
								priority: true,
								alt: '',
								sizes: isSquareHero
									? '(max-width: 820px) 10rem, 14rem'
									: '(max-width: 820px) 8.25rem, 16rem'
							})}
						/>
						{#if crests.length}
							<span class="crest-stack portrait">
								{#each crests as crest (crest.id)}
									<img src={crest.src} alt="" title={crest.name} />
								{/each}
							</span>
						{/if}
					</figure>
				</div>
			{:else}
				{@render identity()}
			{/if}

		{#if godCard}
			<section class="god-card" aria-label={koMode ? '신분증' : 'Staff card'}>
				<GodIdCard
					card={godCard}
					name={godWiki?.name ?? entry.name}
					korean={entry.korean}
					hanja={entry.hanja}
					art={!art || isPlaceholderArt(art) ? undefined : art}
					ko={koMode}
					strap
				/>
			</section>
		{/if}

		{#if stageSite}
			<section class="stage-model" aria-label={koMode ? '3D 모형' : '3D model'}>
				<h2 class="stage-heading">{koMode ? '3D 모형' : '3D model'}</h2>
				<StagePreview site={stageSite} year={placeYear(entry.id)} view={placeView(entry.id)} />
			</section>
		{/if}

		{#if hasStageGallery}
			<section class="stage-gallery" aria-label="Character looks">
				<h2 class="stage-heading">{isNation ? ui('Names') : 'Looks'}</h2>
				<div class="stage-chips">
					{#each stageRows as row, i (row.id ?? `base-${i}`)}
						<button
							type="button"
							class="stage-chip"
							class:active={previewLook === row.id}
							onclick={() => (previewLook = row.id)}
							title={row.label}
						>
							{#if row.art && !isPlaceholderArt(row.art)}
								<img {...storyImg(row.art, { kind: 'thumb', alt: '', sizes: '3.4rem' })} />
							{:else}
								<span class="stage-initial" aria-hidden="true">{hangulInitial(entry)}</span>
							{/if}
							<span class="stage-label">{row.label}</span>
						</button>
					{/each}
				</div>
			</section>
		{/if}

		{#if isPhrase}
			<p class="phrase-mark">Household idiom · say it the way others say Trojan horse</p>
		{/if}
		{#if isSword}
			<p class="phrase-mark">Ring-pommel blade · owner linked below</p>
		{/if}
		{#if isSlogan}
			<p class="phrase-mark">{ui('Parody · a slogan of our own age in seventh-century dress. Nobody is recorded saying it.')}</p>
		{/if}
		{#if entry.tagline}
			<p class="tagline"><WikiText text={entry.tagline} selfId={entry.id} {onOpen} /></p>
		{/if}

		<dl class="props">
			{#if powerOf(entry) != null}
				<div>
					<dt>{ui('Power')}</dt>
					<dd>{powerOf(entry)}<span class="realm-ko"> / 100</span></dd>
				</div>
			{/if}
			{#if role && !(isGod || entry.godTier === 'demigod')}
				<div>
					<dt>{ui(isBond ? 'Bond' : isPlace ? 'Type' : 'Title')}</dt>
					<dd>{role}</dd>
				</div>
			{/if}
			{#if entry.parody}
				<div>
					<dt>{ui('After')}</dt>
					<dd>
						{entry.parody.of}{#if entry.parody.native}<span class="realm-ko"> · {entry.parody.native}</span>{/if}
						<span class="realm-ko"> · {entry.parody.from}</span>
					</dd>
				</div>
			{/if}
			{#if tie}
				<div>
					<dt>Type</dt>
					<dd>{tie.label}<span class="realm-ko"> · {tie.ko}</span></dd>
				</div>
			{/if}
			{#if isGroup && entry.historical}
				<div>
					<dt>Type</dt>
					<dd>{HISTORICAL_TAG.label}<span class="realm-ko"> · {HISTORICAL_TAG.ko}</span></dd>
				</div>
			{/if}
			{#if isBond && entry.dynamic}
				<div>
					<dt>Dynamic</dt>
					<dd>{entry.dynamic.en}<span class="realm-ko"> · {entry.dynamic.ko}</span></dd>
				</div>
			{/if}
			{#if bondPlaces.length}
				<div>
					<dt>Place</dt>
					<dd class="links">
						{#each bondPlaces as pl, i (pl.id)}
							{#if i > 0}<span class="sep">·</span>{/if}
							<button type="button" class="linkish" onclick={() => onOpen(pl.id)}>{nameOf(pl)}</button>
						{/each}
					</dd>
				</div>
			{/if}
			{#if civilization && entry.modernName}
				<div>
					<dt>{ui('Modern')}</dt>
					<dd>
						<span class="pill realm-pill">
							{entry.modernName.en}
							{#if entry.modernName.ko}<span class="realm-ko"> · {entry.modernName.ko}</span>{/if}
						</span>
					</dd>
				</div>
			{/if}
			{#if civilization && entry.rulerTitle}
				<div>
					<dt>{ui('Ruler')}</dt>
					<dd>
						<span class="pill realm-pill" title={entry.rulerTitle.gloss ?? entry.rulerTitle.en}>
							{entry.rulerTitle.en}
							{#if entry.rulerTitle.native}<span class="realm-ko"> · {entry.rulerTitle.native}</span>{/if}
							{#if entry.rulerTitle.ko}<span class="realm-ko"> · {entry.rulerTitle.ko}</span>{/if}
						</span>
						{#if entry.rulerTitle.gloss}
							<span class="ruler-gloss">{entry.rulerTitle.gloss}</span>
						{/if}
					</dd>
				</div>
			{/if}
			{#if entry.godTier}
				{@const rankTier = godCard ? tierOfGrade(godCard.grade) : entry.godTier}
				{@const tier = godTierLabel(rankTier)}
				{@const g = godCard ? GRADE_TITLES[godCard.grade] : null}
				<div>
					<dt>Class</dt>
					<dd>
						<span class="pill-row">
							<span class="pill tier-pill" data-tier={rankTier} title={tier.hint}
								>{tier.en}<span class="realm-ko"> · {tier.short}</span></span
							>
							{#if g}
								<span class="pill" title={`${g.labelKo} ${g.ko} · ${g.en}`}
									>{koMode ? g.labelKo : g.label}<span class="realm-ko"> · {koMode ? g.ko : g.labelKo}</span></span
								>
							{/if}
						</span>
					</dd>
				</div>
			{/if}
			{#if godCard}
				{@const d = GOD_DEPARTMENTS[godCard.dept]}
				<div>
					<dt>Realm</dt>
					<dd>
						<span class="pill realm-pill" title={`${d.hanja} ${d.en}`}
							>{d.hanja} {koMode ? d.ko : d.en}<span class="realm-ko"> · {koMode ? d.en : d.ko}</span></span
						>
					</dd>
				</div>
			{:else if entry.realm}
				<div>
					<dt>{civilization ? ui('Lands') : 'Realm'}</dt>
					<dd>
						{#if realmPlace && realmPlace.id !== entry.id}
							<button
								type="button"
								class="pill realm-pill link-pill"
								onclick={() => onOpen(realmPlace.id)}
							>
								{entry.realm.en}<span class="realm-ko"> · {entry.realm.ko}</span>
							</button>
						{:else}
							<span class="pill realm-pill">{entry.realm.en}<span class="realm-ko"> · {entry.realm.ko}</span></span>
						{/if}
					</dd>
				</div>
			{/if}
			{#if entry.event}
				<div>
					<dt>{ui('Nations')}</dt>
					<dd>
						<span class="pill-row">
							{#each entry.event.nations as nation (nation.wikiId + nation.label)}
								<button
									type="button"
									class="pill link-pill"
									style:--pill={KINGDOMS[nation.kingdom].color}
									onclick={() => onOpen(nation.wikiId)}
								>
									{#if kingdomFlag(nation.kingdom)}<img class="pill-flag" src={kingdomFlag(nation.kingdom)} alt="" />{/if}
									{koMode ? (nation.labelKo ?? kingdomName(nation.kingdom, 'ko')) : nation.label}
								</button>
							{/each}
						</span>
					</dd>
				</div>
				{#if entry.event.commanders.length}
					<div>
						<dt>{ui('Commanders')}</dt>
						<dd class="links">
							{#each entry.event.commanders as commander, i (commander.personId ?? commander.name)}
								{#if i > 0}<span class="sep">·</span>{/if}
								{#if commander.personId && byId.has(commander.personId)}
									<button type="button" class="linkish" onclick={() => onOpen(commander.personId!)}
										>{commander.name}</button
									>
								{:else}
									{commander.name}
								{/if}
							{/each}
						</dd>
					</div>
				{/if}
				{#if entry.event.placeId && byId.has(entry.event.placeId)}
					<div>
						<dt>{ui('Place')}</dt>
						<dd class="links">
							<button type="button" class="linkish" onclick={() => onOpen(entry.event!.placeId!)}
								>{nameOf(byId.get(entry.event.placeId)!)}</button
							>
						</dd>
					</div>
				{/if}
				{#if entry.event.kind === 'phases'}
					<div>
						<dt>{ui('Phases')}</dt>
						<dd class="links">
							{#each ['three-kingdoms', 'goguryeo-tang', 'go-baek', 'alliance', 'silla-tang'] as id, i (id)}
								{#if i > 0}<span class="sep">·</span>{/if}
								<button type="button" class="linkish" onclick={() => onOpen(`event-${id}`)}
									>{byId.get(`event-${id}`)?.name ?? id}</button
								>
							{/each}
						</dd>
					</div>
				{:else if entry.event.kind === 'phase' && entry.event.war}
					{@const battles = [...byId.values()].filter((p) => p.event?.kind === 'battle' && p.event.war === entry.event?.war)}
					{#if battles.length}
						<div>
							<dt>{ui('Battles')}</dt>
							<dd class="links">
								{#each battles as battle, i (battle.id)}
									{#if i > 0}<span class="sep">·</span>{/if}
									<button type="button" class="linkish" onclick={() => onOpen(battle.id)}
										>{battle.event?.place ?? battle.name}</button
									>
								{/each}
							</dd>
						</div>
					{/if}
				{/if}
			{/if}
			{#if partners.length}
				<div>
					<dt>Between</dt>
					<dd class="links bond-pair">
						{#each partners as other, i (other.id)}
							{#if i > 0}<span class="sep">·</span>{/if}
							<button type="button" class="linkish partner" onclick={() => onOpen(other.id)}>
								<span class="swatch" style:--sw={colorOf(other)} aria-hidden="true"></span>
								{nameOf(other)}
							</button>
						{/each}
					</dd>
				</div>
			{/if}
			{#if parentPlace}
				{@const parent = parentPlace}
				<div>
					<dt>{parent.placeKind === 'realm' ? 'Realm' : parent.placeKind === 'city' ? 'City' : 'Place'}</dt>
					<dd class="links">
						<button type="button" class="linkish" onclick={() => onOpen(parent.id)}
							>{nameOf(parent)}</button
						>
					</dd>
				</div>
			{/if}
			{#if originTag}
				<div>
					<dt>{koMode ? '유래' : 'Origin'}</dt>
					<dd>
						<span class="pill" style:--pill={originTag.color}>
							{#if originTag.flag}<img class="pill-flag" src={originTag.flag} alt="" />{/if}
							{originTag.label}
						</span>
					</dd>
				</div>
			{/if}
			{#if truth}
				<div>
					<dt>{koMode ? '진위' : 'Truth'}</dt>
					<dd>
						<span class="truth-tag" class:fiction={!truth.fact} class:myth={truth.myth}>
							<span class="truth-a">{truth.label.split(' › ')[0]}</span>
							<span class="truth-b">{truth.label.split(' › ')[1]}</span>
						</span>
					</dd>
				</div>
			{/if}
			{#if showPolityRow && !civilization}
				<div>
					<dt>{ui(polityLabel)}</dt>
					<dd>
						{#if isBond && partners.length}
							<span class="pill-row">
								{#each partners as other (other.id)}
									{@const pk = { ...KINGDOMS[other.kingdom], color: colorOf(other) }}
									{@const pn = nationOf(other.kingdom)}
									{@const rp = realmPlaceOf(other)}
									{#if pn}
										<button
											type="button"
											class="pill link-pill"
											style:--pill={pk.color}
											onclick={() => onOpen(pn.id)}
										>
											{#if kingdomFlag(other.kingdom)}<img class="pill-flag" src={kingdomFlag(other.kingdom)} alt="" />{/if}
											{kingdomName(other.kingdom, koMode ? 'ko' : 'en')}
										</button>
									{:else if rp}
										<button
											type="button"
											class="pill link-pill"
											style:--pill={pk.color}
											onclick={() => onOpen(rp.id)}
										>
											{kingdomName(other.kingdom, koMode ? 'ko' : 'en')}
										</button>
									{:else}
										<span class="pill" style:--pill={pk.color}>
											{#if kingdomFlag(other.kingdom)}<img class="pill-flag" src={kingdomFlag(other.kingdom)} alt="" />{/if}
											{kingdomName(other.kingdom, koMode ? 'ko' : 'en')}
										</span>
									{/if}
								{/each}
							</span>
						{:else if nation && !isNation}
							<button type="button" class="pill link-pill" onclick={() => onOpen(nation.id)}>
								{#if flag}<img class="pill-flag" src={flag} alt="" />{/if}
								{kingdomName(entry.kingdom, koMode ? 'ko' : 'en')}
							</button>
						{:else if realmPlace && realmPlace.id !== entry.id}
							<button type="button" class="pill link-pill" onclick={() => onOpen(realmPlace.id)}>
								{k.label === '—'
									? koMode
										? realmPlace.korean || nameOf(realmPlace)
										: nameOf(realmPlace)
									: kingdomName(entry.kingdom, koMode ? 'ko' : 'en')}
							</button>
						{:else}
							<span class="pill">
								{#if flag}<img class="pill-flag" src={flag} alt="" />{/if}
								{kingdomName(entry.kingdom, koMode ? 'ko' : 'en')}
							</span>
						{/if}
					</dd>
				</div>
			{/if}
			{#if entry.entity === 'nation' && k.icons}
				<div><dt>Signs</dt><dd class="icons">{k.icons}</dd></div>
			{/if}
			{#if isClan && entry.crestNote}
				<div><dt>{koMode ? '문장' : 'Crest'}</dt><dd>{koMode && entry.crestNoteKo ? entry.crestNoteKo : entry.crestNote}</dd></div>
			{/if}
			{#if isClan && entry.greatCrest}
				<div>
					<dt>{koMode ? '대문장' : 'Great crest'}</dt>
					<dd><img class="great-crest" src={entry.greatCrest} alt="" loading="lazy" /></dd>
				</div>
			{/if}
			{#if entry.blade || swordArt || (isSword && entry.tagline)}
				<div class={{ 'prop-art': swordArt }}>
					<dt>Blade</dt>
					<dd class={{ 'prop-art-row': swordArt }}>
						{#if swordArt && !heroModel}
							<img class="prop-art-fig" {...storyImg(swordArt, { kind: 'hero', alt: '', sizes: '36rem' })} />
						{/if}
						{#if isSword && entry.tagline}
							<span class="prop-art-cap">{entry.tagline}</span>
						{:else if entry.blade}
							{#if linkedSword}
								<button type="button" class="prop-art-link" onclick={() => onOpen(linkedSword.id)}>
									<span class="prop-art-cap">{entry.blade}</span>
								</button>
							{:else}
								<span class="prop-art-cap">{entry.blade}</span>
							{/if}
						{/if}
					</dd>
				</div>
			{/if}
			{#if personSwords.length > 1}
				<div>
					<dt>Swords</dt>
					<dd class="pill-row">
						{#each personSwords as sword (sword.id)}
							<button type="button" class="pill link-pill" onclick={() => onOpen(sword.id)}>
								{nameOf(sword)}
							</button>
						{/each}
					</dd>
				</div>
			{/if}
			{#each [{ label: 'Made by', items: makers }, { label: 'Works', items: works }].filter((r) => r.items.length) as row (row.label)}
				<div>
					<dt>{row.label}</dt>
					<dd class="pill-row">
						{#each row.items as made (made.id)}
							<button type="button" class="pill link-pill" style:--pill={colorOf(made)} onclick={() => onOpen(made.id)}>
								{nameOf(made)}{#if made.korean}<span class="realm-ko"> · {made.korean}</span>{/if}
							</button>
						{/each}
					</dd>
				</div>
			{/each}
			{#each personOwned as row (row.label)}
				<div>
					<dt>{row.label}</dt>
					<dd class="pill-row">
						{#each row.items as owned (owned.id)}
							{@const ownedPlates = owned.entity === 'relic' ? relicPlates(owned.id) : null}
							<button
								type="button"
								class="pill link-pill"
								style:--pill={colorOf(owned)}
								onclick={() => onOpen(owned.id)}
							>
								{#if ownedPlates}
									{#if koMode}
										<RelicName spans={ownedPlates.ko} lang="ko" />
									{:else}
										<RelicName spans={ownedPlates.en} spaced />
										{#if owned.korean}<span class="realm-ko"> · <RelicName spans={ownedPlates.ko} lang="ko" /></span>{/if}
									{/if}
								{:else}
									{nameOf(owned)}{#if owned.korean}<span class="realm-ko"> · {owned.korean}</span>{/if}
								{/if}
							</button>
						{/each}
					</dd>
				</div>
			{/each}
			{#if entry.binyeo}
				<div class="prop-art">
					<dt>Binyeo</dt>
					<dd class="prop-art-row">
						{#if binyeoArt}
							<img class="prop-art-fig" {...storyImg(binyeoArt, { kind: 'hero', alt: '', sizes: '36rem' })} />
						{/if}
						<span class="prop-art-cap">{entry.binyeo}</span>
					</dd>
				</div>
			{/if}
			{#if entry.object || (objectArt && !heroModel)}
				<div class={{ 'prop-art': objectArt && !heroModel }}>
					<dt>{isAnimal ? 'Coat' : isInstrument ? 'Build' : 'Object'}</dt>
					<dd class={{ 'prop-art-row': objectArt && !heroModel }}>
						{#if objectArt && !heroModel}
							<img class="prop-art-fig" {...storyImg(objectArt, { kind: 'hero', alt: '', sizes: '36rem' })} />
						{/if}
						{#if entry.object}
							<span class="prop-art-cap">{entry.object}</span>
						{/if}
					</dd>
				</div>
			{/if}
			{#if worldIcons.length}
				<div class="world-icons">
					<dt>{ui('In the world')}</dt>
					<dd>
						<ul class="icon-list">
							{#each worldIcons as icon (icon.id)}
								{@const src = iconSrc(icon)}
								<li class="icon-row" class:has-art={!!src}>
									{#if src}
										<img
											class="icon-fig"
											{...storyImg(src, { kind: 'hero', alt: icon.name, sizes: '16rem' })}
										/>
									{/if}
									<div class="icon-copy">
										<span class="icon-name">
											{koMode && icon.ko ? icon.ko : icon.name}
											{#if icon.ko && !koMode}<span class="icon-ko" lang="ko">{icon.ko}</span>{/if}
										</span>
										<span class="icon-kind"
											>{iconKindLabel(icon.kind, koMode ? 'ko' : 'en')}</span
										>
										<span class="icon-note">{icon.note}</span>
									</div>
								</li>
							{/each}
						</ul>
					</dd>
				</div>
			{/if}
			{#if life}
				<div>
					<dt>{ui(hasHumanAge(entry) ? 'Lived' : 'Active')}</dt>
					<dd><Lifespan person={entry} note /></dd>
				</div>
			{/if}
			{#if kind === 'character' && entry.born != null && entry.died != null}
				<div><dt>{ui('Age at death')}</dt><dd>{entry.died - entry.born}</dd></div>
			{/if}
			{#if entry.ideology}
				<div>
					<dt>Ideology</dt>
					<dd>{entry.ideology}</dd>
				</div>
			{/if}
			{#if entry.space && byId.has(entry.space)}
				{@const ground = byId.get(entry.space)!}
				<div>
					<dt>Space</dt>
					<dd class="links">
						<button type="button" class="linkish" onclick={() => onOpen(ground.id)}>
							{ground.id === 'steam_cavern'
								? 'Three Goddess Mountains'
								: ground.id === 'jolbon'
									? 'Jumong Cavern'
									: nameOf(ground)}
						</button>
					</dd>
				</div>
			{/if}
			{#if clanLabel}
				<div>
					<dt>{ui('Clan')}</dt>
					<dd class="links">
						{#if clanEntries.length}
							{#each clanEntries as c, i (c.id)}
								{#if i > 0}<span class="sep">·</span>{/if}
								<button type="button" class="linkish" onclick={() => onOpen(c.id)}
									>{nameOf(c)}{#if c.korean}
										<span class="clan-ko"> ({c.korean})</span>{/if}</button
								>
							{/each}
						{:else}
							{clanLabel}
						{/if}
					</dd>
				</div>
			{/if}
			{#if memberships.length}
				<div>
					<dt>Organizations</dt>
					<dd class="links">
						{#each memberships as org, i (org.id)}
							{#if i > 0}<span class="sep">·</span>{/if}
							<button type="button" class="linkish org-member-link" onclick={() => onOpen(org.id)}>
								{#if org.crest}<img class="org-member-crest" src={org.crest} alt="" />{/if}
								{nameOf(org)}
							</button>
						{/each}
					</dd>
				</div>
			{/if}
			{#if entry.hwarangClass}
				{@const hwColor = hwarangClassColor(entry)}
				<div>
					<dt>Hwarang class</dt>
					<dd>
						<span
							class="member-clan-aff"
							style:--hw={hwColor}
							title="Hwarang {entry.hwarangClass.label}"
							>{entry.hwarangClass.label}</span
						>{#if entry.hwarangClass.korean}<span class="clan-ko">
								({entry.hwarangClass.korean})</span
							>{/if}
					</dd>
				</div>
			{/if}
			{#if groupMemberships.length}
				{@const civGroups = groupMemberships.filter((g) => isCivilization(g.id))}
				{@const otherGroups = groupMemberships.filter((g) => !isCivilization(g.id))}
				{@const beliefOrigin = entry.conceptKind === 'belief' && civGroups.length > 0}
				{@const beliefExpanded = beliefOrigin && beliefRosters.length > 0}
				{@const allCiv = otherGroups.length === 0 && civGroups.length > 0}
				{#if beliefOrigin}
					<div>
						<dt>{ui('Origin')}</dt>
						<dd class="links">
							{#each civGroups as g, i (g.id)}
								{#if i > 0}<span class="sep">·</span>{/if}
								<button type="button" class="linkish" onclick={() => onOpen(g.id)}>
									{#if g.modernName}
										{koMode ? g.modernName.ko || g.modernName.en : g.modernName.en}
										<span class="clan-ko">
											({koMode ? g.korean || nameOf(g) : nameOf(g)})</span
										>
									{:else}
										{nameOf(g)}{#if g.korean}<span class="clan-ko"> ({g.korean})</span>{/if}
									{/if}
								</button>
							{/each}
						</dd>
					</div>
				{/if}
				{#if !beliefExpanded && (otherGroups.length || (!beliefOrigin && groupMemberships.length))}
					{@const listed = beliefOrigin ? otherGroups : groupMemberships}
					<div>
						<dt>{ui(allCiv && !beliefOrigin ? 'Civilization' : 'Groups')}</dt>
						<dd class="links">
							{#each listed as g, i (g.id)}
								{#if i > 0}<span class="sep">·</span>{/if}
								<button type="button" class="linkish" onclick={() => onOpen(g.id)}
									>{nameOf(g)}{#if g.korean}<span class="clan-ko"> ({g.korean})</span>{/if}</button
								>
							{/each}
						</dd>
					</div>
				{/if}
			{/if}
			{#if showAccent && accents.length}
				<div>
					<dt>{isBond ? 'Colours' : 'Accent'}</dt>
					<dd class="accent-row">
						{#each accents as hex (hex)}
							<code class="hex-chip" style:--chip={hex}>{hex}</code>
						{/each}
					</dd>
				</div>
			{/if}
			{#if entry.firstLine}
				<div>
					<dt>First line</dt>
					<dd class="spoken">
						<span class="spoken-en">“{entry.firstLine.en}”</span>
						{#if entry.firstLine.ko}
							<span class="spoken-ko">{entry.firstLine.ko}</span>
						{/if}
					</dd>
				</div>
			{/if}
			{#if entry.lastLine}
				<div>
					<dt>Last line</dt>
					<dd class="spoken">
						<span class="spoken-en">“{entry.lastLine.en}”</span>
						{#if entry.lastLine.ko}
							<span class="spoken-ko">{entry.lastLine.ko}</span>
						{/if}
					</dd>
				</div>
			{/if}
			{#if bookFirsts.length > 1}
				<div>
					<dt>{ui('In the book')}</dt>
					<dd>
						<ol class="firsts">
							{#each bookFirsts as beat (beat.kind)}
								<li>
									<span class="first-kind">{ui(firstLabel(beat.kind))}</span>
									<a href={episodeHref(beat.episode)}>{beat.episode}</a>
									{#if beat.year}<span class="first-year">{beat.year}</span>{/if}
									{#if beat.later}<span class="first-later">{laterLabel(beat.later, koChrome())}</span>{/if}
									{#if beat.line}<span class="first-quote">“{beat.line}”</span>{/if}
								</li>
							{/each}
						</ol>
					</dd>
				</div>
			{/if}
		</dl>

		{#if eraTags.length}
			<ul class="era-tags" aria-label="Era tags">
				{#each eraTags as t (t)}
					<li title={ERA_TAG_META[t]?.hint ?? t}>{ERA_TAG_META[t]?.label ?? t}</li>
				{/each}
			</ul>
		{/if}

		{#if bondPlaceRows.length}
			<section class="bond-places" aria-label="Places">
				<h2>Places</h2>
				{#each bondPlaceRows as row (row.place.id)}
					{@const pl = row.place}
					{@const placeArt = avatarOf(pl)}
					<div class="bond-place">
						<button
							type="button"
							class="member-card place-card"
							style:--mk={colorOf(pl)}
							onclick={() => onOpen(pl.id)}
						>
							<span
								class="member-avatar place-thumb"
								class:silhouette={isPlaceholderArt(placeArt)}
								aria-hidden="true"
							>
								{#if placeArt}
									<img
										{...storyImg(placeArt, {
											kind: 'place',
											alt: '',
											sizes: '7.25rem',
											widths: [128, 256]
										})}
									/>
								{:else}
									{hangulInitial(pl)}
								{/if}
							</span>
							<span class="member-meta">
								<span class="member-name">{nameOf(pl)}</span>
								{#if titleOf(pl)}
									<span class="member-title">{titleOf(pl)}</span>
								{:else}
									<span class="member-title">{kindLabel(pl)}</span>
								{/if}
							</span>
						</button>
						{#if row.scenes.length}
							<ul class="place-scenes">
								{#each row.scenes as scene, i (scene.id)}
									<li>
										<button
											type="button"
											class="gallery-shot"
											onclick={(e) => openWikiGallery(row.scenes, i, e.currentTarget)}
											aria-label={scene.alt || scene.title}
										>
											<img
												{...storyImg(scene.art, {
													kind: 'cue',
													alt: '',
													sizes: '9rem',
													widths: [256, 384]
												})}
											/>
											<StarBadge on={isStarred(starKey(scene.art, scene.id))} />
										</button>
									</li>
								{/each}
							</ul>
						{/if}
					</div>
				{/each}
			</section>
		{/if}

		{#if galleryScenes.length}
			<section class="gallery" aria-label="Gallery">
				<ul
					class="gallery-masonry"
					class:clamped={!galleryOpen}
					style:--gallery-max="{GALLERY_MAX}rem"
					{@attach measureGallery}
				>
					{#each galleryScenes as scene, i (scene.id)}
						<li>
							<button
								type="button"
								class="gallery-shot"
								onclick={(e) => openWikiGallery(galleryScenes, i, e.currentTarget)}
								aria-label={scene.alt || scene.title}
							>
								<img
									{...storyImg(scene.art, {
										kind: 'cue',
										alt: '',
										sizes: '(min-width: 56rem) 28vw, (min-width: 40rem) 11rem, 45vw',
										widths: [384, 640, 828]
									})}
								/>
								<StarBadge on={isStarred(starKey(scene.art, scene.id))} />
							</button>
						</li>
					{/each}
				</ul>
				{#if galleryTall}
					<button
						type="button"
						class="gallery-more"
						aria-expanded={galleryOpen}
						onclick={() => (galleryOpen = !galleryOpen)}
					>
						{galleryOpen ? 'Show less' : `See all ${galleryScenes.length}`}
						<span class="material-symbols-outlined" aria-hidden="true"
							>{galleryOpen ? 'expand_less' : 'expand_more'}</span
						>
					</button>
				{/if}
			</section>
		{/if}
		</div><!-- expo -->
		</div><!-- info -->

		<div class="text expo">
		{#if nameRows.length}
			{@const hidden = nameRows.filter((r) => r.spoiler).length}
			{@const showAll = namesRevealedFor === entry.id}
			{@const showSources = namesSourcesFor === entry.id}
			{@const hasNotes = nameRows.some((r) => r.note)}
			<section class="names">
				<h2>{GROUP_NAMES[entry.id] ? (koMode ? '이름으로 본 구성원' : 'Members by name') : koMode ? '이름' : 'Names'}</h2>
				<table class="name-table">
					<thead>
						<tr>
							<th>{GROUP_NAMES[entry.id] ? (koMode ? '구성원' : 'Member') : koMode ? '이름' : 'Name'}</th>
							<th>{koMode ? '뜻과 내력' : 'Meaning and origin'}</th>
						</tr>
					</thead>
					<tbody>
						{#each nameRows as row, i (`${row.name}-${i}`)}
							{#if !row.spoiler || showAll}
								<tr class:spoiled={row.spoiler}>
									<th scope="row" class="name-cell">
										<span class="name-kind">{koMode ? row.kindKo : row.kind}</span>
										{#if row.id && byId.has(row.id)}
											{@const target = row.id}
											<button type="button" class="name-main name-link" onclick={() => onOpen(target)}>{koMode && row.korean ? row.korean : row.name}</button>
											{#if koMode ? row.name !== row.korean : row.korean}<span class="name-sub">{koMode ? row.name : row.korean}</span>{/if}
										{:else if koMode && row.korean}
											<span class="name-main">{row.korean}</span>
											{#if row.name !== row.korean}<span class="name-sub">{row.name}</span>{/if}
										{:else}
											<span class="name-main">{row.name}</span>
											{#if row.korean}<span class="name-sub">{row.korean}</span>{/if}
										{/if}
										{#if row.hanja}<span class="name-hanja">{row.hanja}</span>{/if}
										{#if row.layer || row.truth}
											<span class="name-tags">
												{#if row.layer}<span class="name-layer layer-{row.layer}">{LAYER_LABEL[row.layer][koMode ? 'ko' : 'en']}</span>{/if}
												{#if row.truth}<span class="name-truth truth-{row.truth}">{TRUTH_LABEL[row.truth][koMode ? 'ko' : 'en']}</span>{/if}
											</span>
										{/if}
									</th>
									<td class="name-why">
										{#if koMode ? row.meaningKo : row.meaning}<span class="name-meaning">{koMode ? row.meaningKo : row.meaning}</span>{/if}
										{#if koMode ? row.fromKo : row.from}<span class="name-from"
												>{#if showSources}{koMode ? row.fromKo : row.from}{:else}<Brief text={(koMode ? row.fromKo : row.from) ?? ''} limit={110} ko={koMode} />{/if}</span
											>{/if}
										{#if (koMode ? row.noteKo : row.note) && (showSources || !(koMode ? row.fromKo : row.from))}<span class="name-note"
												>{#if showSources}{koMode ? row.noteKo : row.note}{:else}<Brief text={(koMode ? row.noteKo : row.note) ?? ''} limit={110} ko={koMode} />{/if}</span
											>{/if}
									</td>
								</tr>
							{/if}
						{/each}
					</tbody>
				</table>
				{#if hasNotes || (hidden && !showAll)}
					<p class="names-actions">
						{#if hasNotes}
							<button type="button" class="linkish" onclick={() => (namesSourcesFor = showSources ? null : entry.id)}>
								{showSources ? (koMode ? '출처 접기' : 'Hide sources') : koMode ? '출처와 기록 여부' : 'Sources: what is record'}
							</button>
						{/if}
						{#if hidden && !showAll}
							<button type="button" class="linkish" onclick={() => (namesRevealedFor = entry.id)}>
								{koMode ? `이야기 끝에 밝혀지는 이름 ${hidden}개 보기` : `Show ${hidden === 1 ? 'the name' : `${hidden} names`} the story reveals late`}
							</button>
						{/if}
					</p>
				{/if}
			</section>
		{/if}

		{#if entry.career?.length}
			<section class="cv">
				<h2>CV <span class="h2-ko">이력</span></h2>
				{#snippet officeTitle(office: CareerOffice)}
					{#if office.korean}<span class="cv-ko">{office.korean}</span>{/if}
					{#if office.hanja}<span class="cv-hanja">{office.hanja}</span>{/if}
					{#if office.korean || office.hanja}<span class="cv-dot">·</span>{/if}
					<span class="cv-en">{office.title}</span>
				{/snippet}
				<ol class="cv-list">
					{#each entry.career as office, i (`${office.title}-${office.from ?? 'x'}-${office.to ?? 'x'}-${i}`)}
						{@const years = careerYearsOf(office, entry.died)}
						{@const ages = hasHumanAge(entry)
							? careerAgesOf(office, entry.born, entry.died)
							: null}
						{@const orgId = careerOrgId(office)}
						<li>
							<span class="cv-office">
								{#if orgId}
									<button
										type="button"
										class="linkish cv-post"
										onclick={() => {
											if (orgId) onOpen(orgId);
										}}
									>
										{@render officeTitle(office)}
									</button>
								{:else}
									<span class="cv-post">
										{@render officeTitle(office)}
									</span>
								{/if}
								{#if office.note}<span class="cv-note">{office.note}</span>{/if}
							</span>
							<span class="cv-when">
								<span class="cv-years">{years}</span>
								{#if ages}
									<span class="cv-dot">·</span>
									<span class="cv-age">{ages}</span>
								{/if}
							</span>
						</li>
					{/each}
				</ol>
			</section>
		{/if}

		{#if showFlatOrgChart}
			<section class="org-charts">
				<h2>Organization chart</h2>
				{#key entry.id}
					<OrgChart nodes={chartNodes} {onOpen} />
				{/key}
			</section>
		{/if}

		{#if orgRoster.length}
			<section>
				<div class="roster-head">
					<h2>{orgRosterTitle}</h2>
					{#if canSegmentMembers}
						<span class="roster-mode" role="group" aria-label={ui('Member layout')}>
							<button
								type="button"
								aria-pressed={memberLayout === 'grid'}
								onclick={() => (memberLayout = 'grid')}>{ui('Grid')}</button
							>
							<button
								type="button"
								aria-pressed={memberLayout === 'segmented'}
								onclick={() => (memberLayout = 'segmented')}>{ui('Segmented')}</button
							>
						</span>
					{/if}
				</div>
				{#snippet memberCard(m: Person)}
					{@const memberLook =
						entry.entity === 'group' ? groupLookOf(entry.id, m.id) : undefined}
					{@const portrait = avatarOf(m, undefined, null, memberLook)}
					{@const clanAff = isClan ? clanAffiliationOf(m, entry.id) : null}
					{@const seat = monarchRoster ? groupMonarchCard(m, koMode) : null}
					<li>
						<button
							type="button"
							class="member-card"
							class:place-card={m.entity === 'place'}
							style:--mk={colorOf(m)}
							onclick={() => onOpen(m.id)}
						>
							<span
								class="member-avatar"
								class:place-thumb={m.entity === 'place'}
								class:silhouette={isPlaceholderArt(portrait)}
								aria-hidden="true"
							>
								{#if portrait}
									<img {...storyImg(portrait, { kind: 'thumb', alt: '', sizes: '7.25rem' })} />
								{:else}
									{hangulInitial(m)}
								{/if}
								{#if entry.crest}
									<img class="member-crest" src={entry.crest} alt="" />
								{/if}
							</span>
							<span class="member-meta">
								{#if seat}
									<span class="member-name">{seat.name}</span>
									<span class="member-title">{seat.subtitle}</span>
									{#if seat.tag}<span class="member-seat">{seat.tag}</span>{/if}
								{:else}
									<span class="member-name">{nameOf(m, null, memberLook)}</span>
									{#if clanAff === 'marriage'}
										<span class="member-clan-aff" title="Joined this clan by marriage">Marriage</span>
									{/if}
									{#if isHwarang && m.hwarangClass}
										<span
											class="member-clan-aff"
											style:--hw={hwarangClassColor(m)}
											title="Hwarang {m.hwarangClass.label}"
											>{m.hwarangClass.label}</span
										>
									{/if}
									{#if titleOf(m)}
										<span class="member-title">{titleOf(m)}</span>
									{:else}
										<span class="member-title">{kindLabel(m)}</span>
									{/if}
								{/if}
							</span>
						</button>
					</li>
				{/snippet}
				{#if showMemberBands}
					<div class="class-bands">
						{#each memberBands as g (g.id)}
							<section class="class-band">
								<h3 class="class-band-head">
									<span
										class="member-clan-aff"
										style:--hw={g.color}
										title={isHwarang ? `Hwarang ${g.label}` : g.label}>{g.label}</span
									>
									{#if g.korean}<span class="clan-ko"> ({g.korean})</span>{/if}
								</h3>
								<ul class="member-grid">
									{#each g.members as m (m.id)}
										{@render memberCard(m)}
									{/each}
								</ul>
							</section>
						{/each}
					</div>
				{:else}
					<ul class="member-grid">
						{#each orgRoster as m (m.id)}
							{@render memberCard(m)}
						{/each}
					</ul>
				{/if}
			</section>
		{/if}

		{#if kingdomCities.length}
			<section>
				<h2>Cities</h2>
				<ul class="member-grid">
					{#each kingdomCities as city (city.id)}
						{@const cityArt = avatarOf(city)}
						<li>
							<button
								type="button"
								class="member-card place-card"
								style:--mk={colorOf(city)}
								onclick={() => onOpen(city.id)}
							>
								<span
									class="member-avatar place-thumb"
									class:silhouette={isPlaceholderArt(cityArt)}
									aria-hidden="true"
								>
									{#if cityArt}
										<img {...storyImg(cityArt, { kind: 'place', alt: '', sizes: '7.25rem', widths: [128, 256] })} />
									{:else}
										{hangulInitial(city)}
									{/if}
								</span>
								<span class="member-meta">
									<span class="member-name">{nameOf(city)}</span>
									{#if titleOf(city)}
										<span class="member-title">{titleOf(city)}</span>
									{:else}
										<span class="member-title">{kindLabel(city)}</span>
									{/if}
								</span>
							</button>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if childPlaces.length}
			<section>
				<h2>Places</h2>
				<ul class="member-grid">
					{#each childPlaces as place (place.id)}
						{@const placeArt = avatarOf(place)}
						<li>
							<button
								type="button"
								class="member-card place-card"
								style:--mk={colorOf(place)}
								onclick={() => onOpen(place.id)}
							>
								<span
									class="member-avatar place-thumb"
									class:silhouette={isPlaceholderArt(placeArt)}
									aria-hidden="true"
								>
									{#if placeArt}
										<img {...storyImg(placeArt, { kind: 'place', alt: '', sizes: '7.25rem', widths: [128, 256] })} />
									{:else}
										{hangulInitial(place)}
									{/if}
								</span>
								<span class="member-meta">
									<span class="member-name">{nameOf(place)}</span>
									{#if titleOf(place)}
										<span class="member-title">{titleOf(place)}</span>
									{:else}
										<span class="member-title">{kindLabel(place)}</span>
									{/if}
								</span>
							</button>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if childRooms.length}
			<section>
				<h2>Rooms</h2>
				<ul class="member-grid">
					{#each childRooms as room (room.id)}
						{@const roomArt = avatarOf(room)}
						<li>
							<button
								type="button"
								class="member-card place-card"
								style:--mk={colorOf(room)}
								onclick={() => onOpen(room.id)}
							>
								<span
									class="member-avatar place-thumb"
									class:silhouette={isPlaceholderArt(roomArt)}
									aria-hidden="true"
								>
									{#if roomArt}
										<img {...storyImg(roomArt, { kind: 'place', alt: '', sizes: '7.25rem', widths: [128, 256] })} />
									{:else}
										{hangulInitial(room)}
									{/if}
								</span>
								<span class="member-meta">
									<span class="member-name">{nameOf(room)}</span>
									{#if titleOf(room)}
										<span class="member-title">{titleOf(room)}</span>
									{:else}
										<span class="member-title">{kindLabel(room)}</span>
									{/if}
								</span>
							</button>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#each beliefRosters as row (row.group.id)}
			<section>
				<div class="roster-head">
					<h2>
						<button type="button" class="linkish" onclick={() => onOpen(row.group.id)}>
							{nameOf(row.group)}{#if row.group.korean}<span class="h2-ko"> {row.group.korean}</span>{/if}
						</button>
					</h2>
				</div>
				<ul class="member-grid">
					{#each row.members as m (m.id)}
						{@const portrait = avatarOf(m)}
						{@const tier = m.godTier ? godTierLabel(m.godTier) : null}
						<li>
							<button
								type="button"
								class="member-card"
								style:--mk={colorOf(m)}
								onclick={() => onOpen(m.id)}
							>
								<span
									class="member-avatar"
									class:silhouette={isPlaceholderArt(portrait)}
									aria-hidden="true"
								>
									{#if portrait}
										<img {...storyImg(portrait, { kind: 'thumb', alt: '', sizes: '7.25rem' })} />
									{:else}
										{hangulInitial(m)}
									{/if}
								</span>
								<span class="member-meta">
									<span class="member-name">{nameOf(m)}</span>
									{#if tier}
										<span class="member-title">{tier.en}</span>
									{:else if titleOf(m)}
										<span class="member-title">{titleOf(m)}</span>
									{:else}
										<span class="member-title">{kindLabel(m)}</span>
									{/if}
								</span>
							</button>
						</li>
					{/each}
				</ul>
			</section>
		{/each}

		{#if famous.length}
			<section>
				<h2>{ui('Famous people')}</h2>
				<ul class="member-grid">
					{#each famous as { famous: f, person } (f.en)}
						{@const faceArt = person ? avatarOf(person) : undefined}
						<li>
							{#if person}
								<button
									type="button"
									class="member-card"
									style:--mk={colorOf(person)}
									onclick={() => onOpen(person.id)}
								>
									<span class="member-avatar" class:silhouette={isPlaceholderArt(faceArt)} aria-hidden="true">
										{#if faceArt}
											<img {...storyImg(faceArt, { kind: 'thumb', alt: '', sizes: '7.25rem' })} />
										{:else}
											{hangulInitial(person)}
										{/if}
									</span>
									<span class="member-meta">
										<span class="member-name">{koMode ? f.ko : f.en}</span>
										<span class="member-title">{f.note}</span>
									</span>
								</button>
							{:else}
								<div class="member-card" style:--mk={colorOf(entry)}>
									<span class="member-avatar silhouette" aria-hidden="true">{f.ko.charAt(0)}</span>
									<span class="member-meta">
										<span class="member-name">{koMode ? f.ko : f.en}</span>
										<span class="member-title">{f.note}</span>
									</span>
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if polities.length}
			<section>
				<h2>{ui('Polities')}</h2>
				<ul class="member-grid">
					{#each polities as polity (polity.id)}
						{@const polityArt = avatarOf(polity) ?? photoOf(polity) ?? kingdomFlag(polity.kingdom)}
						<li>
							<button
								type="button"
								class="member-card place-card"
								style:--mk={colorOf(polity)}
								onclick={() => onOpen(polity.id)}
							>
								<span
									class="member-avatar place-thumb"
									class:silhouette={isPlaceholderArt(polityArt)}
									aria-hidden="true"
								>
									{#if polityArt}
										<img {...storyImg(polityArt, { kind: 'place', alt: '', sizes: '7.25rem', widths: [128, 256] })} />
									{:else}
										{hangulInitial(polity)}
									{/if}
								</span>
								<span class="member-meta">
									<span class="member-name">{nameOf(polity)}</span>
									{#if polity.korean}<span class="member-title">{polity.korean}</span>{/if}
								</span>
							</button>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if charts.length}
			<section class="org-charts">
				<h2>{orgSectionTitle}</h2>
				<WikiOrgCharts entryId={entry.id} />
			</section>
		{/if}

		{#if entry.sobriquets?.length && !PERSON_NAMES[entry.id]}
			<section>
				<h2>Sobriquets</h2>
				<ul class="aliases sobriquets">
					{#each [...new Set(entry.sobriquets)] as s (s)}
						<li>{s}</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if entry.ideologyNote}
			<section>
				<h2>Political affiliation</h2>
				<p class="prose">
					{#if entry.ideology}<span class="ideo-label">{entry.ideology}. </span>{/if}<WikiText
						text={entry.ideologyNote}
						selfId={entry.id}
						{onOpen}
					/>
				</p>
			</section>
		{/if}

		{#if tomb && tombText}
			<section>
				<h2>{koMode ? '무덤' : 'The tomb'}</h2>
				<p class="prose"><WikiText text={tombText.look} selfId={entry.id} {onOpen} /></p>
				<dl class="props tomb-props">
					<div>
						<dt>{koMode ? '신원' : 'Whose'}</dt>
						<dd><span class="tomb-ident" style:--ident={IDENT[tombText.ident].color}>{koMode ? IDENT[tombText.ident].ko : IDENT[tombText.ident].en}</span> <span class="tomb-note-inline">{IDENT[tombText.ident].hint}</span></dd>
					</div>
					<div>
						<dt>{koMode ? '형태' : 'Kind'}</dt>
						<dd>{tombKind(tomb)}</dd>
					</div>
					<div>
						<dt>{koMode ? '조성' : 'Raised'}</dt>
						<dd>{tomb.from < 0 ? `c. ${-tomb.from} BCE` : `c. ${tomb.from}`}</dd>
					</div>
					<div>
						<dt>{koMode ? '위치' : 'Site'}</dt>
						<dd>{tomb.lat.toFixed(3)}°N {tomb.lon.toFixed(3)}°E{tomb.sure === 'approx' && /approximate/.test(tomb.note) ? (koMode ? ' (대략)' : ' (approximate)') : ''}</dd>
					</div>
				</dl>
			</section>
			<section>
				<h2>{koMode ? '묻힌 이' : 'Who lies here'}</h2>
				<ul class="tomb-dead">
					{#each tombText.buried as b (b.en)}
						{@const seat = seatOf(b)}
						<li>
							{#if b.id && byId.has(b.id)}
								{@const target = b.id}
								<button type="button" class="tomb-name link" onclick={() => onOpen(target)}>{koMode ? b.ko : b.en}</button>
							{:else}
								<span class="tomb-name">{koMode ? b.ko : b.en}</span>
							{/if}
							{#if seat != null}<span class="tomb-seat">{koMode ? `제${seat}대` : `${seat}${ordinalSuffix(seat)} sovereign`}</span>{/if}
							<span class="tomb-sure" data-sure={b.sure}>{koMode ? SURE_LABEL[b.sure].ko : SURE_LABEL[b.sure].en}</span>
							{#if b.note}<span class="tomb-note"><WikiText text={b.note} selfId={entry.id} {onOpen} /></span>{/if}
						</li>
					{/each}
				</ul>
			</section>
			<section>
				<h2>{koMode ? '기록과 추정' : 'What is record, what is reading'}</h2>
				<p class="prose"><WikiText text={tombText.known} selfId={entry.id} {onOpen} /></p>
			</section>
		{/if}

		{#if liesIn.length}
			<section>
				<h2>{koMode ? '무덤' : 'Tomb'}</h2>
				<ul class="tomb-dead">
					{#each liesIn as l (l.tomb.id)}
						{@const target = tombWiki(l.tomb.id)}
						<li>
							<button type="button" class="tomb-name link" onclick={() => onOpen(target)}>{koMode ? l.tomb.ko : l.tomb.en}</button>
							<span class="tomb-sure" data-sure={l.b.sure}>{koMode ? SURE_LABEL[l.b.sure].ko : SURE_LABEL[l.b.sure].en}</span>
							<span class="tomb-note">{tombKind(l.tomb)}{l.b.note ? `. ${l.b.note}` : ''}</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if entry.language}
			{@const lg = entry.language}
			<section class="lang">
				<h2>{koMode ? '말의 세 겹' : 'Three layers'}</h2>
				<p class="lang-badges">
					<span class="lang-badge" data-evidence={lg.evidence}>{koMode ? LANG_EVIDENCE[lg.evidence].ko : LANG_EVIDENCE[lg.evidence].en}</span>
					<span class="lang-badge fam">{koMode ? lg.familyKo : lg.family}</span>
					{#if lg.decision}
						<span class="lang-badge" data-decision={lg.decision}>{koMode ? LANG_DECISION[lg.decision].ko : LANG_DECISION[lg.decision].en}</span>
					{/if}
				</p>
				<dl class="lang-layers">
					<div class="lang-layer">
						<dt>{koMode ? '실제 (기록)' : 'What they really spoke'}</dt>
						<dd>{koMode ? lg.realKo : lg.real}</dd>
					</div>
					<div class="lang-layer story">
						<dt>{koMode ? '이야기의 입 (지어낸 것)' : 'The story’s mouth (invention)'}</dt>
						<dd>{koMode ? lg.mouthKo : lg.mouth}</dd>
					</div>
					<div class="lang-layer">
						<dt>{koMode ? '오늘의 말' : 'Heard today'}</dt>
						<dd>{koMode ? lg.modernKo : lg.modern}</dd>
					</div>
				</dl>
				{#if lg.variants?.length}
					<h3 class="lang-sub">{koMode ? '땅으로 보면' : 'On today’s map'}</h3>
					<ul class="lang-variants">
						{#each lg.variants as v (v.place)}
							<li>
								<span class="lang-place">{koMode ? v.placeKo : v.place}</span>
								<span class="lang-arrow" aria-hidden="true">→</span>
								<span class="lang-modern">{koMode ? v.modernKo : v.modern}</span>
							</li>
						{/each}
					</ul>
				{/if}
				{#if lg.script}
					<p class="lang-script"><strong>{koMode ? '글자' : 'Script'}.</strong> {koMode ? (lg.scriptKo ?? lg.script) : lg.script}</p>
				{/if}
			</section>
		{/if}

		{#if entry.nature}
			<section>
				<h2>{isSlogan ? ui('What is real, and what is not') : 'Nature'}</h2>
				<p class="prose"><Brief text={koMode ? (entry.natureKo ?? entry.nature) : entry.nature} selfId={entry.id} {onOpen} ko={koMode} /></p>
			</section>
		{/if}

		{#if entry.examples?.length}
			<section>
				<h2>{entry.language ? (koMode ? '낱말' : 'Words') : koMode ? '실례' : 'Examples'}</h2>
				<ul class="examples">
					{#each entry.examples as ex (ex.name)}
						<li>
							{#snippet exampleBody()}
								<span class="example-art">
									{#if ex.model}<ModelThumb id={ex.model} />{/if}
								</span>
								<span class="example-text">
									<span class="example-name">{koMode && ex.ko ? ex.ko : ex.name}</span>
									{#if ex.ko && !koMode}<span class="example-ko" lang="ko">{ex.ko}</span>{/if}
									{#if ex.id && byId.has(ex.id)}
										{@const exTruth = truthTag(byId.get(ex.id)!, koMode ? 'ko' : 'en')}
										{#if exTruth}
											<span class="truth-tag small" class:fiction={!exTruth.fact} class:myth={exTruth.myth}>
												<span class="truth-a">{exTruth.label.split(' › ')[0]}</span>
												<span class="truth-b">{exTruth.label.split(' › ')[1]}</span>
											</span>
										{/if}
									{/if}
									<span class="example-note">{ex.note}</span>
								</span>
							{/snippet}
							{#if ex.id}
								{@const target = ex.id}
								<button type="button" class="example link" onclick={() => onOpen(target)}>{@render exampleBody()}</button>
							{:else}
								<div class="example">{@render exampleBody()}</div>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if entry.personality?.length}
			<section>
				<h2>Personality</h2>
				<ul class="trait-chips">
					{#each entry.personality as trait (trait)}
						<li>{trait}</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if entry.voice}
			<section>
				<h2>Voice</h2>
				<p class="prose"><Brief text={entry.voice} limit={160} ko={koMode} /></p>
			</section>
		{/if}

		{#if canChat && chatPrompt}
			<section class="chat-prompt">
				<details>
					<summary>
						<span class="chat-summary-label">Chat as {who}</span>
						<span class="chat-summary-hint">LLM prompt</span>
					</summary>
					<div class="chat-body">
						<p class="chat-help">
							Copy this system prompt into any chat model to roleplay as {who}. Paste it as the
							system / developer message, then talk in character.
						</p>
						<pre class="chat-pre">{chatPrompt}</pre>
						<div class="chat-actions">
							<button type="button" class="text-btn" onclick={copyChatPrompt}>
								{promptCopied ? 'Copied' : 'Copy prompt'}
							</button>
						</div>
					</div>
				</details>
			</section>
		{/if}

		{#if isBond && editUi.enabled}
			<RelationHealth id={entry.id} />
		{/if}

		{#if entry.lifeArc?.length}
			<section>
				<h2>{ui('Character arc')}</h2>
				{#if entry.arc}
					<p class="arc-blurb"><Brief text={koMode ? (entry.arcKo ?? entry.arc) : entry.arc} limit={200} selfId={entry.id} {onOpen} ko={koMode} /></p>
				{/if}
				<LifeArc personId={entry.id} steps={entry.lifeArc} />
			</section>
			{#if effectsOnPerson(entry.id).length}
				<section>
					<h2>{ui('What each episode did to them')}</h2>
					<ArcEffects person={entry.id} ko={koMode} />
				</section>
			{/if}
		{:else if entry.arc}
			<section>
				<h2>
					{ui(
						isSlogan
							? 'In the chronicle'
							: isBond
							? 'Story of the bond'
							: isPlace
								? 'About this place'
								: isOrg
									? 'About this organization'
									: isTribe
										? 'About this tribe'
										: isGroup
											? 'About this group'
											: isClan
												? 'About this clan'
												: isInstrument
													? 'About this instrument'
													: isClothing
														? 'About this garment'
														: isRelic
															? 'About this relic'
															: isGod
																? 'Myth'
																: isNation
																	? 'About this nation'
																	: 'Character arc'
					)}
				</h2>
				<p class="prose"><Brief text={koMode ? (entry.arcKo ?? entry.arc) : entry.arc} limit={300} selfId={entry.id} {onOpen} ko={koMode} /></p>
			</section>
		{/if}

		{#if entry.character}
			<section>
				<h2>{ui('Character')}</h2>
				{#if entry.character.traits?.length}
					<ul class="house-traits">
						{#each entry.character.traits as trait (trait)}<li>{trait}</li>{/each}
					</ul>
				{/if}
				<p class="prose">{entry.character.temper}</p>
				<dl class="props">
					<div>
						<dt>{ui('Strengths')}</dt>
						<dd>{entry.character.strengths}</dd>
					</div>
					<div>
						<dt>{ui('Weaknesses')}</dt>
						<dd>{entry.character.weaknesses}</dd>
					</div>
					<div>
						<dt>{ui('What people say')}</dt>
						<dd>{entry.character.said}</dd>
					</div>
				</dl>
			</section>
		{/if}

		{#if entry.turns?.length}
			<section>
				<h2>{ui('Turns')}</h2>
				<div class="turns-wrap">
					<table class="turns">
						<thead>
							<tr>
								<th>{ui('Year')}</th>
								<th>{ui('Event')}</th>
								<th>{ui('Who')}</th>
								<th>{ui('Episode')}</th>
							</tr>
						</thead>
						<tbody>
							{#each entry.turns as turn (`${turn.year}-${turn.event}`)}
								<tr>
									<td class="turn-year">{formatYear(turn.year)}</td>
									<td>
										<span class="turn-event">{turn.event}</span>
										<span class="turn-mark">{TURN_MARK[turn.mark]}</span>
									</td>
									<td>{turn.who}</td>
									<td>
										{#each turn.episodes ?? [] as ep, i (ep)}
											{#if i > 0}<span class="sep"> · </span>{/if}<strong>{ep}</strong>
										{/each}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</section>
		{/if}

		{#if entry.event?.episodes?.length}
			<section>
				<h2>{koMode ? '등장' : 'Shown in'}</h2>
				<ul class="aliases">
					{#each entry.event.episodes as ep (ep.title)}
						<li>
							<a class="linkish" href={episodeHref(ep.title)}>{koMode ? ep.ko : ep.title}</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if entry.events?.length}
			{@const allEvents = chronological(entry.events)}
			{@const eventsOpen = eventsOpenFor === entry.id}
			<section>
				<h2>{ui('Key events')}</h2>
				<ol class="timeline">
					{#each eventsOpen ? allEvents : allEvents.slice(0, EVENTS_SHOWN) as ev, i (i)}
						<li>
							<span class="tl-dot" aria-hidden="true"></span>
							<div class="tl-body">
								<div class="tl-head">
									{#if ev.year != null}
										<span class="tl-year">{formatYear(ev.year)}</span>
									{/if}
									{#if ev.where}
										<span class="tl-where">{ev.where}</span>
									{/if}
									{#if hasHumanAge(entry) && entry.born != null && ev.year != null && ev.year >= entry.born}
										<span class="tl-age">age {ev.year - entry.born}</span>
									{/if}
								</div>
								<span class="tl-text">
									<WikiText text={ev.label} selfId={entry.id} {onOpen} />
								</span>
							</div>
						</li>
					{/each}
				</ol>
				{#if allEvents.length > EVENTS_SHOWN}
					<button type="button" class="linkish events-more" onclick={() => (eventsOpenFor = eventsOpen ? null : entry.id)}>
						{eventsOpen ? (koMode ? '접기' : 'Fewer') : koMode ? `전체 ${allEvents.length}개` : `All ${allEvents.length} events`}
					</button>
				{/if}
			</section>
		{/if}

		{#if ground}
			<PlaceGround {ground} {koMode} />
		{/if}

		{#if entry.aliases.length}
			{@const akas = [...new Set(entry.aliases)].filter((a) => a !== entry.name && a !== entry.korean)}
			{#if akas.length}
				<section>
					<details class="aka">
						<summary><h2>{koMode ? '다른 표기' : 'Also known as'} <span class="aka-count">{akas.length}</span></h2></summary>
						<ul class="aliases">
							{#each akas as a (a)}
								<li>{a}</li>
							{/each}
						</ul>
					</details>
				</section>
			{/if}
		{/if}

		{#if relatedBonds.length}
			<section>
				<h2>{isPlace ? 'Bonds here' : 'Relationships'}</h2>
				<ul class="related">
					{#each relatedBonds as bond (bond.id)}
						{@const others = (bond.between ?? [])
							.filter((id) => id !== entry.id)
							.map((id) => byId.get(id))
							.filter((x): x is Person => !!x)}
						<li>
							<button type="button" class="rel-card" onclick={() => onOpen(bond.id)}>
								<span class="rel-name">{nameOf(bond)}</span>
								<span class="rel-meta">
									{bond.summary?.en ?? kindLabel(bond)}
									{#if others.length}
										· with {others.map((o) => nameOf(o)).join(', ')}
									{/if}
								</span>
								<span class="rel-line">{bond.tagline}</span>
							</button>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		</div><!-- text -->
		</div><!-- body -->
		{/key}
	</div>
</article>

<style lang="scss">
	.detail {
		--card-radius: var(--radius-panel);
		--plate: var(--panel);
		/* Tinted chip: light wash of the entry colour, text in that colour. */
		--chip-fg: color-mix(in srgb, var(--k) 72%, var(--fg-strong));
		--chip-bg: color-mix(in srgb, var(--k) 13%, transparent);
		--chip-line: color-mix(in srgb, var(--k) 24%, transparent);
		/* Expanded: the chronicle's centred measure; peek: the panel's own width. */
		--column-pad: 2.25rem;
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		background: var(--panel);
		&.expanded {
			--column-pad: max(2rem, calc((100% - var(--script-measure)) / 2));
			background: var(--bg);
		}
	}

	.detail-bar {
		display: flex;
		align-items: center;
		flex-shrink: 0;
		gap: 0.55rem;
		padding: 0.95rem 1.25rem;
		border-bottom: 1px solid var(--hairline);
		background: transparent;
		.detail.expanded & {
			padding-inline: var(--column-pad);
		}
	}

	.icon-btn {
		width: 2.4rem;
		height: 2.4rem;
		display: grid;
		place-items: center;
		flex-shrink: 0;
		font-size: 0.85rem;
		color: var(--fg-dim);
		background: transparent;
		border: 1px solid color-mix(in srgb, var(--fg) 10%, transparent);
		border-radius: 50%;
		cursor: pointer;
		transition: background 0.2s var(--ease), color 0.2s var(--ease);
		&:hover {
			background: color-mix(in srgb, var(--fg) 8%, transparent);
			color: var(--fg-strong);
		}
	}

	.badge {
		display: inline-block;
		font-size: 0.62rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--gold);
		border: 1px solid rgba(216, 178, 106, 0.4);
		border-radius: var(--radius-pill);
		padding: 0.15rem 0.55rem;
		&.lead {
			color: var(--fg-strong);
			border-color: color-mix(in srgb, var(--k) 50%, transparent);
		}
		&.retired-badge {
			margin-bottom: 0.45rem;
			padding: 0.22rem 0.72rem;
			color: #f4f1e8;
			background: color-mix(in srgb, #6b6a68 78%, #1a1917);
			border-color: color-mix(in srgb, #9a9996 55%, transparent);
			letter-spacing: 0.16em;
			font-weight: 800;
			box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 12%, transparent);
		}
	}

	.pill.tier-pill {
		background: color-mix(in srgb, var(--gold) 22%, transparent);
		border-color: color-mix(in srgb, var(--gold) 55%, transparent);
		color: var(--gold);
	}

	.ruler-gloss {
		display: block;
		margin-top: 0.25rem;
		font-size: 0.78rem;
		color: var(--fg-muted);
		letter-spacing: 0.02em;
	}

	.realm-pill .realm-ko {
		letter-spacing: 0.02em;
		text-transform: none;
		opacity: 0.88;
		font-size: 0.78em;
	}

	.pill.realm-pill {
		background: var(--chip-bg);
		border-color: var(--chip-line);
		color: var(--chip-fg);
	}

	.apps {
		font-size: 0.68rem;
		color: var(--fg-faint);
		letter-spacing: 0.04em;
	}

	.bar-actions {
		margin-left: auto;
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}

	.text-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font: inherit;
		font-size: 0.72rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		text-decoration: none;
		color: var(--fg-dim);
		background: none;
		border: none;
		border-radius: var(--radius);
		padding: 0.4rem 0.55rem;
		cursor: pointer;
		transition: color 0.2s var(--ease), background 0.2s var(--ease);
		& .material-symbols-outlined {
			font-size: 1rem;
		}
		&:hover, &.expand:hover {
			color: var(--gold);
			background: rgba(216, 178, 106, 0.08);
		}
	}

	.detail-scroll {
		flex: 1;
		min-height: 0;
		overflow-x: hidden;
		overflow-y: auto;
		padding: 0 0 4rem;
		-webkit-overflow-scrolling: touch;
	}

	.expo {
		padding: 0 var(--column-pad);
	}

	/* Expanded reads like the chronicle: art and text share one centred 640px column. */

	.detail.expanded .detail-scroll {
		padding-top: 1.75rem;
	}

	.detail.expanded .photo,
	.detail.expanded .hero-art.place,
	.detail.expanded .hero-art.nation {
		width: auto;
		margin: 0 var(--column-pad) 0.5rem;
		border: none;
		border-radius: var(--card-radius);
		overflow: hidden;
	}

	.detail.expanded .photo figcaption {
		padding-inline: 0.75rem;
	}

	/* Expanded on a wide screen: the infobox and pictures on the left, the writing on the right. */

	@media (min-width: 60rem) {
		.body.split {
			--split-pad: max(1.5rem, calc((100% - 74rem) / 2));
			display: grid;
			grid-template-columns: minmax(19rem, 25rem) minmax(0, 1fr);
			column-gap: clamp(2rem, 4vw, 3.5rem);
			align-items: start;
			padding-inline: var(--split-pad);
			& .expo {
				padding: 0;
			}
		}
		.detail.expanded .body.split .hero.portrait .hero-art {
			width: 14rem;
		}
		.detail.expanded .body.split .hero.portrait.square .hero-art {
			width: 13rem;
		}
		.body.split .photo,
		.body.split .hero-art.place,
		.body.split .hero-art.nation {
			margin: 0 0 0.5rem;
		}
		.body.split .text {
			max-width: var(--script-measure);
			padding-top: 1.5rem;
			& > section:first-child > h2 {
				margin-top: 0;
			}
		}
	}

	.photo {
		margin: 0;
		border-radius: 0;
		overflow: hidden;
		border: none;
		border-bottom: 1px solid var(--hairline);
		& img {
			display: block;
			width: 100%;
			max-height: 18rem;
			object-fit: cover;
		}
		& figcaption {
			padding: 0.45rem var(--column-pad);
			font-size: 0.62rem;
			color: var(--fg-faint);
			background: color-mix(in srgb, var(--fg) 3%, transparent);
		}
	}

	.hero-art.place,
	.hero-art.nation {
		position: relative;
		margin: 0;
		padding: 0;
		width: 100%;
		line-height: 0;
		background: transparent;
		border-bottom: 1px solid var(--hairline);
	}

	.great-crest {
		display: block;
		width: min(100%, 13rem);
		height: auto;
		filter: drop-shadow(0 6px 12px rgb(0 0 0 / 0.4));
	}
	.crest-stack {
		position: absolute;
		z-index: 3;
		display: flex;
		gap: 0.35rem;
		pointer-events: none;
		& img {
			display: block;
			height: 4.6rem;
			width: auto;
			max-width: 4rem;
			object-fit: contain;
			filter: drop-shadow(0 8px 14px rgb(0 0 0 / 0.5));
		}
		&.hero {
			top: 0.7rem;
			left: 0.7rem;
		}
		&.portrait {
			right: 0.3rem;
			bottom: 1.4rem;
			flex-direction: column;
			align-items: flex-end;
			& img {
				height: 2.8rem;
				max-width: 2.5rem;
			}
		}
	}

	.hero-art.place img {
		display: block;
		width: 100%;
		max-height: none;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		object-position: center;
	}

	.hero-art.place.bond img {
		aspect-ratio: 2 / 1;
		background: #0b0907;
	}

	.hero-art.nation img {
		display: block;
		width: 100%;
		max-height: min(14rem, 28dvh);
		object-fit: contain;
		object-position: center;
	}

	.hero-art.stand-in img {
		opacity: 0.45;
	}

	.hero.portrait {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-areas: 'id art';
		align-items: end;
		column-gap: 1.1rem;
		margin: 0 0 0.15rem;
		& .hero-id {
			grid-area: id;
			padding: 1.5rem 0 1.25rem;
			min-width: 0;
		}
		& .hero-art {
			grid-area: art;
			margin: 0;
			padding: 0;
			width: 15.5rem;
			aspect-ratio: 2 / 3;
			line-height: 0;
			overflow: visible;
			align-self: end;
			position: relative;
			/* The figure fades into the rule below. */
			mask-image: linear-gradient(to bottom, #000 80%, transparent);
			&.has-domain,
			&.has-crests {
				overflow: visible;
				/* Keep the fade on the portrait only — the seal and crests sit on top. */
				mask-image: none;
				& > img {
					mask-image: linear-gradient(to bottom, #000 80%, transparent);
				}
			}
		}
	}

	.domain-seal {
		position: absolute;
		top: -0.2rem;
		left: 0.2rem;
		z-index: 2;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 2.55rem;
		pointer-events: none;
		filter: drop-shadow(0 6px 10px rgb(0 0 0 / 0.35));
	}

	.domain-cord {
		width: 0.36rem;
		height: 0.8rem;
		background: linear-gradient(90deg, rgb(0 0 0 / 0.18), transparent 40%, rgb(255 255 255 / 0.28) 50%, transparent 62%, rgb(0 0 0 / 0.14)), linear-gradient(#c4a15a, #8a6a2c);
		border-radius: 1px;
	}

	.domain-disc {
		display: grid;
		place-items: center;
		width: 2.45rem;
		height: 2.45rem;
		margin-top: -0.06rem;
		border-radius: 50%;
		font-family: var(--serif);
		font-size: 1.1rem;
		font-weight: 700;
		line-height: 1;
		color: #fffaf0;
		background: radial-gradient(circle at 32% 28%, rgb(255 255 255 / 0.28), transparent 42%), var(--domain);
		box-shadow: inset 0 0 0 2px var(--domain), inset 0 0 0 3.5px color-mix(in srgb, #fffaf0 45%, transparent), 0 2px 0 color-mix(in srgb, var(--domain) 70%, #000);
		transform: rotate(-7deg);
		.domain-seal[data-kind='text'] & {
			font-size: 0.72rem;
			font-weight: 800;
			letter-spacing: 0.02em;
			width: 2.7rem;
			height: 2.7rem;
		}
	}

	.domain-seal[data-kind='icon'] .domain-disc .material-symbols-outlined {
		font-size: 1.25rem;
		font-variation-settings: 'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 24;
	}

	.domain-seal.retired .domain-disc {
		filter: grayscale(0.35);
		opacity: 0.9;
	}

	.hero.portrait.square .hero-art {
		width: 14.5rem;
		aspect-ratio: 1;
		mask-image: none;
		background: color-mix(in srgb, var(--fg) 4%, transparent);
		border-radius: 4px;
	}

	.hero.portrait .hero-art img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center top;
	}

	.hero.portrait.square .hero-art.model-art {
		width: 17rem;
		aspect-ratio: 3 / 4;
		overflow: hidden;
		border-radius: 6px;
		background: none;
	}

	.detail.expanded .hero.portrait.square .hero-art.model-art {
		width: 20rem;
	}

	.hero.portrait.square .hero-art img {
		object-fit: contain;
		object-position: center;
	}

	.detail.expanded .hero.portrait .hero-art {
		width: 17rem;
	}

	.detail.expanded .hero.portrait.square .hero-art {
		width: 16rem;
	}

	.hero.portrait .hero-art.stand-in {
		background: color-mix(in srgb, var(--fg) 6%, transparent);
	}

	.hero-id {
		padding: 1.5rem 0 1.25rem;
		max-width: none;
		&.text-only {
			padding-top: 2rem;
		}
	}

	.stage-model {
		margin: 0 0 1.25rem;
	}

	.stage-gallery {
		margin: 0 0 1.1rem;
		padding: 0.95rem 1rem 1rem;
		border: 1px solid color-mix(in srgb, var(--k) 32%, var(--line));
		border-radius: var(--card-radius);
		background: color-mix(in srgb, var(--panel) 88%, var(--k) 12%);
	}

	.stage-heading {
		margin: 0 0 0.65rem;
		font-family: var(--sans);
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--fg-muted);
	}

	.stage-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.55rem;
	}

	.stage-chip {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.35rem;
		width: 5.2rem;
		padding: 0.45rem 0.35rem 0.5rem;
		border: 1px solid color-mix(in srgb, var(--k) 22%, var(--line));
		border-radius: 10px;
		background: var(--panel);
		cursor: pointer;
		color: inherit;
		font: inherit;
		transition: border-color 180ms ease, box-shadow 180ms ease;
		&:hover {
			border-color: color-mix(in srgb, var(--k) 45%, var(--line));
		}
		&.active {
			border-color: color-mix(in srgb, var(--k) 65%, var(--gold));
			box-shadow: 0 0 0 1px color-mix(in srgb, var(--k) 35%, transparent);
		}
		& img {
			display: block;
			width: 3.4rem;
			height: 4.2rem;
			object-fit: contain;
			object-position: bottom center;
		}
	}

	.stage-initial {
		display: grid;
		place-items: center;
		width: 3.4rem;
		height: 4.2rem;
		border-radius: var(--radius);
		font-family: var(--serif);
		font-size: 1.35rem;
		font-weight: 700;
		color: #fff;
		background: color-mix(in srgb, var(--k) 72%, #000);
	}

	.stage-label {
		max-width: 100%;
		font-size: 0.62rem;
		font-weight: 600;
		line-height: 1.25;
		text-align: center;
		color: var(--fg-muted);
	}

	.initial {
		display: grid;
		place-items: center;
		width: 2.8rem;
		height: 2.8rem;
		margin-bottom: 0.7rem;
		border-radius: var(--radius);
		font-family: var(--serif);
		font-weight: 700;
		color: #fff;
		background: color-mix(in srgb, var(--k) 72%, #000);
		&.seal {
			font-family: 'LXGW WenKai TC', 'Nanum Brush Script', serif;
			border-radius: 999px;
		}
		&.long {
			width: auto;
			min-width: 2.8rem;
			padding: 0 0.45rem;
			font-size: 1rem;
		}
	}

	.hojok-no {
		display: inline-grid;
		place-items: center;
		min-width: 1.6rem;
		height: 1.6rem;
		margin-right: 0.45rem;
		padding: 0 0.35rem;
		border-radius: 999px;
		background: var(--k, var(--fg));
		color: #fff;
		font-size: 0.85rem;
		font-weight: 800;
		vertical-align: 0.15em;
	}

	/* Temple / reign name above the birth name (眞智王 · 진지왕 · King Jinji). */

	.royal-name {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.45rem;
		margin: 0 0 0.2rem;
		font-family: 'Noto Serif KR', var(--serif);
		font-size: 0.92rem;
		letter-spacing: 0.03em;
		line-height: 1.2;
		color: var(--fg-dim);
		& .royal-en {
			font-family: var(--serif);
			font-style: italic;
			color: color-mix(in srgb, var(--k) 55%, var(--fg-dim));
		}
	}

	/* Wikipedia-style title: serif, ruled off from the article. */

	.spoiler-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		margin-left: 0.55rem;
		padding: 0.12rem 0.45rem 0.14rem;
		border-radius: 999px;
		vertical-align: 0.35rem;
		font-family: var(--ui);
		font-size: 0.68rem;
		font-weight: 650;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--fg-dim);
		background: color-mix(in srgb, var(--panel) 80%, transparent);
		border: 1px solid var(--hairline);
		.material-symbols-outlined {
			font-size: 0.95rem;
			line-height: 1;
		}
	}

	.name {
		margin: 0;
		padding-bottom: 0.4rem;
		border-bottom: 1px solid var(--hairline);
		font-family: var(--serif);
		font-size: clamp(2rem, 5vw, 2.6rem);
		font-weight: 500;
		letter-spacing: -0.03em;
		line-height: 1.05;
		color: var(--fg-strong);
	}

	.epithet {
		margin: 0.45rem 0 0;
		font-family: var(--serif);
		font-size: 1.05rem;
		font-weight: 600;
		font-style: italic;
		letter-spacing: 0.01em;
		line-height: 1.2;
		color: color-mix(in srgb, var(--k) 55%, var(--fg-strong));
	}

	.god-role {
		margin: 0.2rem 0 0;
		font-family: var(--ui);
		font-size: 0.78rem;
		font-weight: 650;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}

	/* The one-line summary under the title (“Loyalty”, “Girl Dad”). */

	.short-desc {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.5rem;
		margin: 0.55rem 0 0;
		font-family: var(--serif);
		font-size: 1.15rem;
		font-style: italic;
		line-height: 1.3;
		color: color-mix(in srgb, var(--k) 60%, var(--fg-strong));
	}

	.short-desc-ko {
		font-family: 'Noto Serif KR', var(--serif);
		font-size: 0.82em;
		font-style: normal;
		color: var(--fg-dim);
	}

	.native {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		margin: 0.6rem 0 0;
		font-family: 'Noto Serif KR', var(--serif);
		font-size: 1rem;
		letter-spacing: 0.04em;
		color: var(--fg-dim);
	}

	.hanja {
		color: var(--fg-faint);
	}

	.quote {
		position: relative;
		margin: 1.1rem 0 0;
		padding-left: 1.2rem;
		&::before {
			content: '\201C';
			position: absolute;
			left: -0.05rem;
			top: 0.62em;
			font-family: var(--serif);
			font-size: 2.2rem;
			line-height: 0;
			color: color-mix(in srgb, var(--k) 60%, var(--gold));
		}
		& blockquote {
			margin: 0;
			font-family: var(--serif);
			font-size: 1.14rem;
			font-style: italic;
			font-weight: 500;
			line-height: 1.45;
			letter-spacing: var(--tracking-display);
			color: var(--fg-strong);
			text-shadow: 0 1px 14px color-mix(in srgb, var(--bg) 80%, transparent);
		}
	}

	/* Infobox: a bordered fact table, label column on the left. */

	.house-traits {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		list-style: none;
		margin: 0 0 0.75rem;
		padding: 0;
	}
	.house-traits li {
		padding: 0.2rem 0.7rem;
		border: 1px solid color-mix(in srgb, var(--k, currentColor) 55%, transparent);
		border-radius: 999px;
		background: color-mix(in srgb, var(--k, currentColor) 12%, transparent);
		font-size: 0.78rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}
	.props {
		display: grid;
		gap: 0;
		margin: 0 0 1.6rem;
		padding: 0.35rem 1.1rem;
		border: 1px solid var(--hairline);
		border-radius: var(--card-radius);
		background: color-mix(in srgb, var(--fg) 2.5%, transparent);
		font-size: 0.86rem;
		line-height: 1.45;
		&:empty {
			display: none;
		}
		& > div {
			display: grid;
			grid-template-columns: 7rem 1fr;
			gap: 1rem;
			align-items: baseline;
			padding: 0.6rem 0;
			border-bottom: 1px solid color-mix(in srgb, var(--fg) 6%, transparent);
			&:last-child {
				border-bottom: none;
			}
		}
		& dt {
			margin: 0;
			font-size: 0.78rem;
			font-weight: 600;
			letter-spacing: var(--tracking-ui);
			color: var(--fg-dim);
		}
		& dd {
			margin: 0;
			color: var(--fg);
		}
		& > div.prop-art {
			grid-template-columns: 1fr;
			gap: 0.35rem;
			align-items: start;
		}
	}

	.prop-art-row {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 0.45rem;
	}

	.prop-art-fig {
		display: block;
		width: 100%;
		height: auto;
		object-fit: contain;
		.prop-art & {
			aspect-ratio: 1;
			width: min(100%, 18rem);
			margin-inline: auto;
			object-fit: contain;
			background: color-mix(in srgb, var(--fg) 4%, transparent);
			border-radius: 4px;
		}
	}

	.prop-art-cap {
		line-height: 1.45;
	}

	.prop-art-link {
		display: block;
		padding: 0;
		border: none;
		background: none;
		font: inherit;
		color: inherit;
		text-align: left;
		cursor: pointer;
		&:hover .prop-art-cap {
			text-decoration: underline;
			text-underline-offset: 0.15em;
		}
	}

	.world-icons {
		grid-column: 1 / -1;
	}

	.icon-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.85rem;
	}

	.icon-row {
		display: grid;
		gap: 0.55rem 0.75rem;
		&.has-art {
			grid-template-columns: minmax(5.5rem, 8.5rem) 1fr;
			align-items: start;
		}
	}

	.icon-fig {
		display: block;
		width: 100%;
		aspect-ratio: 3 / 4;
		object-fit: cover;
		border-radius: 3px;
		background: color-mix(in srgb, var(--fg) 4%, transparent);
	}

	.icon-copy {
		display: flex;
		flex-direction: column;
		gap: 0.18rem;
		min-width: 0;
	}

	.icon-name {
		font-weight: 600;
		line-height: 1.3;
	}

	.icon-ko {
		margin-left: 0.35rem;
		font-weight: 500;
		opacity: 0.72;
	}

	.icon-kind {
		font-size: 0.72em;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--fg-faint);
	}

	.icon-note {
		font-size: 0.92em;
		line-height: 1.45;
		color: color-mix(in srgb, var(--fg) 82%, var(--fg-faint));
	}

	.accent-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}

	/* Colour swatch: a small lit dot and a quiet code. */

	.hex-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.22rem 0.65rem 0.22rem 0.4rem;
		min-height: 1.4rem;
		border-radius: var(--radius-pill);
		border: 1px solid color-mix(in srgb, var(--chip) 35%, transparent);
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 0.66rem;
		font-weight: 400;
		letter-spacing: 0.06em;
		line-height: 1;
		text-transform: uppercase;
		color: var(--fg-dim);
		background: color-mix(in srgb, var(--chip) 8%, transparent);
		&::before {
			content: '';
			width: 0.7rem;
			height: 0.7rem;
			flex-shrink: 0;
			border-radius: 50%;
			background: var(--chip);
			box-shadow: 0 0 10px color-mix(in srgb, var(--chip) 60%, transparent);
		}
	}

	.pill {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.12rem 0.55rem;
		border-radius: var(--radius-pill);
		border: 1px solid var(--chip-line);
		background: var(--chip-bg);
		color: var(--chip-fg);
		font-size: 0.85rem;
	}

	button.pill.link-pill {
		font: inherit;
		color: var(--chip-fg);
		cursor: pointer;
		transition: border-color 0.2s var(--ease), background 0.2s var(--ease), transform 0.2s var(--ease);
		&:hover {
			border-color: color-mix(in srgb, var(--k) 65%, transparent);
			background: color-mix(in srgb, var(--k) 22%, transparent);
			transform: translateY(-1px);
		}
	}

	/* Fact or fiction › mythical or historical: two halves of one tag. Fact is ink, fiction is red; mythical is gold, historical is stone. */
	.truth-tag {
		display: inline-flex;
		align-items: stretch;
		border-radius: 999px;
		overflow: hidden;
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: 0.02em;
		border: 1px solid color-mix(in srgb, var(--fg) 22%, transparent);
		& > span {
			padding: 0.12rem 0.55rem;
		}
		& .truth-a {
			background: #1f2a44;
			color: #f3efe6;
		}
		&.fiction .truth-a {
			background: #a3262a;
		}
		& .truth-b {
			background: #e9e4da;
			color: #3a3630;
		}
		&.myth .truth-b {
			background: #e8c35a;
			color: #3a2a08;
		}
		&.small {
			font-size: 0.66rem;
			margin: 0.15rem 0 0.2rem;
			align-self: flex-start;
			& > span {
				padding: 0.05rem 0.4rem;
			}
		}
	}

	.pill-flag {
		width: 1rem;
		height: 0.68rem;
		object-fit: cover;
		border-radius: 1px;
	}

	.icons {
		font-size: 0.88rem;
		color: var(--fg-dim);
	}

	.links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem;
	}

	.bond-pair .partner {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}

	.swatch {
		width: 0.65rem;
		height: 0.65rem;
		border-radius: 2px;
		background: var(--sw);
		box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.25);
		flex-shrink: 0;
	}

	.pill-row {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		align-items: center;
		& .pill {
			border-color: color-mix(in srgb, var(--pill, var(--k)) 24%, transparent);
			background: color-mix(in srgb, var(--pill, var(--k)) 13%, transparent);
			color: color-mix(in srgb, var(--pill, var(--k)) 72%, var(--fg-strong));
		}
	}

	.spoken {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}

	.spoken-en {
		font-family: var(--serif);
		font-style: italic;
		color: var(--fg-strong);
		line-height: 1.35;
	}

	.spoken-ko {
		font-size: 0.88rem;
		color: var(--fg-dim);
	}

	.firsts {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
	}

	.firsts li {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem 0.6rem;
		align-items: baseline;
		line-height: 1.35;
	}

	.first-kind {
		font-size: 0.78rem;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}

	.firsts a {
		color: var(--wiki-link);
		font-weight: var(--weight-link);
		text-decoration: none;
	}

	.first-year {
		font-variant-numeric: tabular-nums;
		color: var(--fg-dim);
		font-size: 0.82rem;
	}

	.first-later {
		flex-basis: 100%;
		font-variant-numeric: tabular-nums;
		color: var(--fg-dim);
		font-size: 0.82rem;
	}

	.first-quote {
		flex-basis: 100%;
		font-family: var(--serif);
		font-style: italic;
		color: var(--fg-strong);
	}

	.sep {
		opacity: 0.45;
		margin: 0 0.1rem;
	}

	/* Infobox links read like the inline prose links. */

	.linkish {
		padding: 0;
		border: none;
		background: none;
		color: var(--wiki-link);
		font: inherit;
		font-weight: var(--weight-link);
		letter-spacing: inherit;
		text-align: left;
		cursor: pointer;
		&:hover {
			text-decoration: underline;
			text-underline-offset: 0.16em;
		}
	}

	.phrase-mark {
		margin: 0 0 0.55rem;
		font-family: var(--serif);
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #c9a227;
	}

	/* The lead paragraph, above the infobox. */

	.tagline {
		margin: 0.25rem 0 1.4rem;
		font-family: var(--serif);
		font-size: 1.1rem;
		line-height: 1.55;
		letter-spacing: -0.01em;
		color: var(--fg-strong);
	}

	.era-tags {
		list-style: none;
		margin: 0 0 1.6rem;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		& li {
			font-size: 0.72rem;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			color: var(--fg-dim);
			border: 1px solid var(--hairline);
			border-radius: var(--radius-pill);
			padding: 0.28rem 0.65rem;
			background: color-mix(in srgb, var(--fg) 4%, transparent);
		}
	}

	section {
		margin: 0 0 2.2rem;
	}

	/* Wikipedia section heading: serif, ruled underneath. */

	h2 {
		display: flex;
		align-items: baseline;
		margin: 0 0 0.85rem;
		padding-bottom: 0.3rem;
		border-bottom: 1px solid var(--hairline);
		font-family: var(--serif);
		font-size: 1.3rem;
		font-weight: 500;
		letter-spacing: -0.02em;
		line-height: 1.2;
		color: var(--fg-strong);
	}

	.h2-ko {
		margin-left: 0.5rem;
		font-family: 'Noto Serif KR', var(--serif);
		font-size: 1.1em;
		font-weight: 500;
		letter-spacing: 0.04em;
		text-transform: none;
		color: var(--fg-faint);
	}

	.cv-list {
		list-style: none;
		margin: 0;
		padding: 0;
		& li {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			justify-content: space-between;
			gap: 0.35rem 0.75rem;
			padding: 0.28rem 0;
			line-height: 1.45;
			color: var(--fg);
		}
	}

	.cv-when {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.35rem 0.4rem;
		margin-left: auto;
		white-space: nowrap;
	}

	.cv-years {
		font-family: var(--serif);
		font-size: 0.82rem;
		color: var(--k);
		white-space: nowrap;
	}

	.cv-age {
		font-size: 0.72rem;
		color: var(--fg-faint);
		white-space: nowrap;
	}

	.cv-dot {
		opacity: 0.45;
		font-size: 0.72rem;
	}

	.cv-office {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.35rem;
		min-width: 0;
	}

	.cv-post {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.35rem;
		min-width: 0;
		text-align: left;
	}

	button.cv-post.linkish {
		color: inherit;
		font-weight: inherit;
		&:hover .cv-ko, &:hover .cv-en {
			color: var(--k);
		}
	}

	.cv-ko {
		font-weight: 600;
		color: var(--fg-strong);
	}

	.cv-hanja {
		color: var(--fg-faint);
	}

	.cv-en {
		color: var(--fg);
	}

	.cv-note {
		font-size: 0.78rem;
		color: var(--fg-dim);
		&::before {
			content: '· ';
			opacity: 0.55;
		}
	}

	.turns-wrap {
		overflow-x: auto;
	}

	.turns {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.9rem;
		line-height: 1.4;
		th,
		td {
			text-align: left;
			vertical-align: top;
			padding: 0.45rem 0.6rem;
			border-bottom: 1px solid color-mix(in srgb, var(--fg) 8%, transparent);
		}
		th {
			font-size: 0.72rem;
			font-weight: 600;
			letter-spacing: var(--tracking-ui);
			color: var(--fg-dim);
		}
		.turn-year {
			white-space: nowrap;
			color: var(--fg-dim);
		}
		.turn-event {
			display: block;
		}
		.turn-mark {
			display: block;
			margin-top: 0.12rem;
			color: var(--fg-dim);
			font-size: 0.78rem;
			white-space: nowrap;
		}
		strong {
			font-weight: 650;
		}
	}

	.prose {
		margin: 0;
		font-family: var(--sans);
		font-size: 0.95rem;
		line-height: 1.65;
		letter-spacing: var(--tracking-body);
		color: var(--fg);
	}

	.arc-blurb {
		margin: 0 0 0.15rem;
		font-family: var(--serif);
		font-size: 1.02rem;
		font-weight: 500;
		letter-spacing: -0.015em;
		line-height: 1.45;
		color: var(--fg-strong);
	}

	.ideo-label {
		font-family: var(--serif);
		font-weight: 600;
		color: color-mix(in srgb, var(--k) 70%, var(--fg));
	}

	.timeline {
		--tl-rail: 0.7rem;
		--tl-gap: 0.85rem;
		position: relative;
		list-style: none;
		margin: 0;
		padding: 0;
		&::before {
			/* Spine through the dots — left rail, so the copy can use the full panel width. */
			content: '';
			position: absolute;
			top: 0.75rem;
			bottom: 0.75rem;
			left: calc(var(--tl-rail) / 2);
			width: 1px;
			background: color-mix(in srgb, var(--k) 30%, transparent);
		}
		& li {
			position: relative;
			display: grid;
			grid-template-columns: var(--tl-rail) minmax(0, 1fr);
			gap: var(--tl-gap);
			align-items: start;
			padding: 0.55rem 0;
		}
	}

	.tl-dot {
		width: 7px;
		height: 7px;
		margin-top: 0.4rem;
		justify-self: center;
		border-radius: 50%;
		background: var(--k);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--k) 18%, transparent);
	}

	.tl-body {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}

	.tl-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.55rem;
	}

	.tl-year {
		font-family: var(--serif);
		font-size: 0.82rem;
		line-height: 1.25;
		color: var(--k);
		text-align: left;
		white-space: nowrap;
	}

	.tl-text {
		display: block;
		min-width: 0;
		color: var(--fg);
		line-height: 1.5;
		overflow-wrap: break-word;
	}

	.tl-age {
		font-size: 0.72rem;
		color: var(--fg-faint);
	}

	.tl-where {
		font-size: 0.72rem;
		letter-spacing: 0.02em;
		color: var(--fg-dim);
	}

	.aliases {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		list-style: none;
		margin: 0;
		padding: 0;
		& li {
			padding: 0.2rem 0.55rem;
			border: 1px solid var(--hairline);
			border-radius: var(--radius-pill);
			font-size: 0.8rem;
			color: var(--fg-dim);
		}
	}

	.name-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.85rem;
		& thead th {
			text-align: left;
			font-weight: 500;
			font-size: 0.72rem;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			color: var(--fg-dim);
			padding: 0 0.6rem 0.4rem 0;
			border-bottom: 1px solid var(--hairline);
		}
		& tbody th,
		& td {
			vertical-align: top;
			text-align: left;
			padding: 0.6rem 0.6rem 0.6rem 0;
			border-bottom: 1px solid var(--hairline);
		}
	}
	.name-cell {
		width: 38%;
		font-weight: 400;
		& .name-kind {
			display: block;
			font-size: 0.7rem;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			color: var(--fg-dim);
			margin-bottom: 0.2rem;
		}
		/* Stele holds the hanja; Hangul and Latin fall through to Noto Serif KR in the same stack. */
		& .name-main,
		& .name-sub,
		& .name-hanja {
			display: block;
			font-family: var(--stele);
			line-height: 1.25;
		}
		& .name-link {
			padding: 0;
			border: 0;
			background: none;
			text-align: left;
			cursor: pointer;
			text-decoration: underline;
			text-decoration-color: color-mix(in srgb, var(--fg) 30%, transparent);
			text-underline-offset: 0.2em;
		}
		& .name-main {
			font-size: 1.2rem;
			font-weight: 600;
			color: var(--fg-strong, var(--fg));
		}
		& .name-sub {
			font-size: 1rem;
			color: var(--fg-dim);
		}
		& .name-hanja {
			font-size: 1.3rem;
			margin-top: 0.1rem;
			color: var(--fg);
		}
	}
	.name-why {
		& span {
			display: block;
		}
		& .name-meaning {
			color: var(--fg);
		}
		& .name-from {
			color: var(--fg-dim);
			margin-top: 0.15rem;
		}
		& .name-note {
			color: var(--fg-dim);
			font-size: 0.78rem;
			font-style: italic;
			margin-top: 0.25rem;
		}
	}
	.name-tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		margin-top: 0.4rem;
		& span {
			white-space: nowrap;
			padding: 0.05rem 0.45rem;
			border: 1px solid var(--hairline);
			border-radius: var(--radius-pill);
			font-size: 0.7rem;
			color: var(--fg-dim);
		}
		& .truth-record {
			border-color: color-mix(in srgb, var(--fg) 35%, var(--hairline));
			color: var(--fg);
		}
		& .truth-invention {
			border-color: color-mix(in srgb, var(--invented-year, #e2709e) 50%, var(--hairline));
			color: var(--invented-year, #e2709e);
		}
	}
	tr.spoiled .name-main {
		color: var(--k, var(--fg));
	}
	.events-more {
		margin-top: 0.5rem;
		font-size: 0.8rem;
	}
	.aka > summary {
		cursor: pointer;
		list-style: none;
		&::-webkit-details-marker {
			display: none;
		}
		& h2 {
			display: inline;
		}
		& .aka-count {
			font-weight: 400;
			color: var(--fg-faint);
		}
	}
	.names-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.2rem;
		margin: 0.6rem 0 0;
		font-size: 0.8rem;
	}
	@media (max-width: 520px) {
		.name-table thead {
			display: none;
		}
		.name-table tr {
			display: block;
			padding: 0.5rem 0;
			border-bottom: 1px solid var(--hairline);
		}
		.name-table tbody th,
		.name-table td {
			display: block;
			width: auto;
			border: 0;
			padding: 0.15rem 0;
		}
	}

	.sobriquets li {
		border-color: color-mix(in srgb, var(--k) 45%, var(--hairline));
		color: var(--fg);
		font-style: italic;
	}

	.related {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.55rem;
	}

	.rel-card {
		display: grid;
		gap: 0.2rem;
		width: 100%;
		text-align: left;
		padding: 1.05rem 1.15rem;
		border: 1px solid var(--hairline);
		border-radius: var(--card-radius);
		background: var(--plate);
		cursor: pointer;
		font: inherit;
		color: inherit;
		position: relative;
		transition: border-color var(--duration-normal) var(--ease), box-shadow var(--duration-normal) var(--ease);
		&:hover {
			border-color: color-mix(in srgb, var(--k) 35%, var(--hairline));
			box-shadow: var(--shadow-soft);
		}
	}

	.rel-name {
		font-family: var(--serif);
		font-size: 1.05rem;
		font-weight: 500;
		letter-spacing: -0.015em;
		color: var(--fg-strong);
	}

	.rel-meta {
		font-size: 0.72rem;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--fg-faint);
	}

	.rel-line {
		font-size: 0.86rem;
		color: var(--fg-dim);
		line-height: 1.4;
	}

	.roster-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 0.85rem;
		padding-bottom: 0.3rem;
		border-bottom: 1px solid var(--hairline);
		& h2 {
			margin: 0;
			padding: 0;
			border: 0;
		}
	}

	.roster-mode {
		display: inline-flex;
		flex: 0 0 auto;
		padding: 2px;
		border: 1px solid color-mix(in srgb, var(--fg) 18%, transparent);
		border-radius: 999px;
		font-family: var(--ui);
		& button {
			padding: 0.14rem 0.65rem;
			border: 0;
			border-radius: 999px;
			background: transparent;
			font: inherit;
			font-size: 0.62rem;
			font-weight: 600;
			letter-spacing: 0.08em;
			text-transform: uppercase;
			color: var(--fg-faint);
			cursor: pointer;
			transition: color 0.2s var(--ease), background 0.2s var(--ease);
			&[aria-pressed='true'] {
				color: var(--bg);
				background: var(--fg-strong);
			}
			&:focus-visible {
				outline: 2px solid var(--gold);
				outline-offset: 2px;
			}
		}
	}

	/* Character roster — compact portrait tiles for org members. */

	.member-grid {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(5.75rem, 1fr));
		gap: 0.55rem;
	}

	.class-bands {
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
	}

	.class-band-head {
		display: flex;
		align-items: baseline;
		gap: 0.35rem;
		margin: 0 0 0.45rem;
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		& .member-clan-aff {
			margin-top: 0;
		}
	}

	.detail.expanded .member-grid {
		grid-template-columns: repeat(auto-fill, minmax(7.25rem, 1fr));
		gap: 0.75rem;
	}

	.member-card {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 0.45rem;
		width: 100%;
		height: 100%;
		text-align: center;
		padding: 0.55rem 0.45rem 0.65rem;
		border: 1px solid color-mix(in srgb, var(--fg) 8%, transparent);
		border-radius: var(--card-radius);
		background: var(--plate);
		cursor: pointer;
		font: inherit;
		color: inherit;
		position: relative;
		transition: border-color 0.3s var(--ease), box-shadow 0.3s var(--ease);
		&:hover {
			border-color: color-mix(in srgb, var(--mk, var(--k)) 45%, transparent);
			box-shadow: 0 16px 34px -22px color-mix(in srgb, var(--mk, var(--k)) 60%, rgba(0, 0, 0, 0.8));
		}
	}

	.org-member-link {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}

	.org-member-crest {
		height: 1.35rem;
		width: auto;
		max-width: 1.2rem;
		object-fit: contain;
		filter: drop-shadow(0 2px 5px rgb(0 0 0 / 0.4));
	}

	.member-avatar {
		position: relative;
		display: grid;
		place-items: center;
		width: 100%;
		aspect-ratio: 2 / 3;
		overflow: hidden;
		border-radius: var(--radius);
		font-family: var(--serif);
		font-weight: 700;
		font-size: 1.35rem;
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
		& .member-crest {
			position: absolute;
			top: 0.2rem;
			right: 0.2rem;
			height: 1.7rem;
			width: auto;
			max-width: 1.55rem;
			object-fit: contain;
			filter: drop-shadow(0 3px 6px rgb(0 0 0 / 0.55));
		}
		&.place-thumb {
			aspect-ratio: 16 / 10;
			& img {
				object-fit: cover;
				object-position: center;
			}
		}
	}

	.bond-places {
		display: grid;
		gap: 1rem;
		margin: 0 0 1.6rem;
	}

	.bond-place {
		display: grid;
		grid-template-columns: 7.25rem minmax(0, 1fr);
		gap: 0.75rem;
		align-items: start;
		& > .place-card {
			width: 7.25rem;
		}
	}

	.place-scenes {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.35rem;
		& .gallery-shot img {
			aspect-ratio: 2 / 1;
			width: 100%;
			height: auto;
			object-fit: cover;
			border-radius: 4px;
		}
	}

	@media (max-width: 28rem) {
		.place-scenes {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 40rem) {
		.bond-place {
			grid-template-columns: 1fr;
			& > .place-card {
				width: 100%;
				max-width: 11rem;
			}
		}
	}

	/* Chronicle stills — bare 3-col masonry, native aspect, no tile chrome. */

	.gallery {
		container-type: inline-size;
		container-name: wiki-gallery;
		padding: 0;
		border: none;
		background: none;
	}

	.gallery-masonry {
		list-style: none;
		margin: 0;
		padding: 0;
		column-count: 3;
		column-gap: 0.35rem;
		& > li {
			display: inline-block;
			width: 100%;
			margin: 0 0 0.35rem;
			vertical-align: top;
			break-inside: avoid;
			-webkit-column-break-inside: avoid;
			page-break-inside: avoid;
		}
		&.clamped {
			/* Folded: the first rows of stills, fading out above See all. */
			max-height: var(--gallery-max);
			overflow: hidden;
			mask-image: linear-gradient(to bottom, #000 78%, transparent);
		}
	}

	.gallery-more {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		width: 100%;
		margin-top: 0.5rem;
		padding: 0.55rem 1rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-pill);
		background: transparent;
		color: var(--fg-strong);
		font: inherit;
		font-family: var(--ui);
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: var(--tracking-ui);
		cursor: pointer;
		transition: background-color 0.2s var(--ease);
		&:hover {
			background: color-mix(in srgb, var(--fg) 6%, transparent);
		}
		& .material-symbols-outlined {
			font-size: 1.1rem;
		}
	}

	.gallery-shot {
		position: relative;
		display: block;
		width: 100%;
		padding: 0;
		margin: 0;
		border: none;
		border-radius: 0;
		background: none;
		color: inherit;
		font: inherit;
		line-height: 0;
		cursor: zoom-in;
		& img {
			display: block;
			width: 100%;
			height: auto;
		}
	}

	@container wiki-gallery (max-width: 26rem) {
		.gallery-masonry {
			column-count: 2;
		}
	}

	@container wiki-gallery (max-width: 16rem) {
		.gallery-masonry {
			column-count: 1;
		}
	}

	.member-meta {
		display: grid;
		gap: 0.12rem;
		min-width: 0;
	}

	.member-name {
		font-weight: 600;
		font-size: 0.82rem;
		line-height: 1.25;
		color: var(--fg-strong);
		letter-spacing: var(--tracking-display);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.member-title {
		font-size: 0.68rem;
		line-height: 1.3;
		color: var(--fg-dim);
		overflow: hidden;
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	.member-seat {
		display: inline-block;
		margin-top: 0.18rem;
		padding: 0.1rem 0.42rem;
		border-radius: var(--radius-pill);
		font-size: 0.58rem;
		font-weight: 600;
		line-height: 1.35;
		letter-spacing: 0.01em;
		color: color-mix(in srgb, var(--mk, var(--k)) 78%, var(--fg));
		background: color-mix(in srgb, var(--mk, var(--k)) 16%, transparent);
		border: 1px solid color-mix(in srgb, var(--mk, var(--k)) 32%, transparent);
	}

	.member-clan-aff {
		display: inline-block;
		margin-top: 0.12rem;
		padding: 0.08rem 0.38rem;
		border-radius: var(--radius-pill);
		font-size: 0.58rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--hw, var(--mk)) 72%, var(--fg));
		background: color-mix(in srgb, var(--hw, var(--mk)) 14%, transparent);
		border: 1px solid color-mix(in srgb, var(--hw, var(--mk)) 28%, transparent);
		.props & {
			margin-top: 0;
			margin-right: 0.2rem;
			vertical-align: 0.12em;
		}
	}

	.clan-ko {
		font-weight: 400;
		color: var(--fg-dim);
	}

	.modern-gloss {
		font-size: 0.92em;
		font-weight: 400;
		color: var(--fg-dim);
		&::before {
			content: '· ';
			opacity: 0.65;
		}
	}

	.trait-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin: 0;
		padding: 0;
		list-style: none;
		& li {
			padding: 0.28rem 0.65rem;
			border: 1px solid color-mix(in srgb, var(--k) 35%, var(--hairline));
			border-radius: var(--radius-pill);
			font-size: 0.72rem;
			letter-spacing: 0.02em;
			color: var(--fg-strong);
			background: color-mix(in srgb, var(--k) 10%, transparent);
		}
	}

	.chat-prompt details {
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--bg-raised);
		overflow: hidden;
	}

	.chat-prompt summary {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.85rem 1rem;
		cursor: pointer;
		list-style: none;
		font-weight: 600;
		color: var(--fg-strong);
		&::-webkit-details-marker {
			display: none;
		}
	}

	.chat-summary-hint {
		font-size: 0.72rem;
		font-weight: 500;
		color: var(--fg-dim);
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.chat-body {
		display: grid;
		gap: 0.75rem;
		padding: 0 1rem 1rem;
		border-top: 1px solid var(--hairline);
		padding-top: 0.85rem;
	}

	.chat-help {
		margin: 0;
		font-size: 0.82rem;
		line-height: 1.45;
		color: var(--fg-dim);
	}

	.chat-pre {
		margin: 0;
		max-height: 18rem;
		overflow: auto;
		padding: 0.85rem 0.95rem;
		border-radius: var(--radius);
		border: 1px solid var(--hairline);
		background: color-mix(in srgb, var(--bg) 88%, var(--fg));
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
		font-size: 0.72rem;
		line-height: 1.45;
		white-space: pre-wrap;
		word-break: break-word;
		color: var(--fg-strong);
	}

	.chat-actions {
		display: flex;
		gap: 0.5rem;
	}

	/* ————— Entrance — replays per entry ({#key entry.id}) ————— */

	.hero-art img {
		animation: art-in 1.1s cubic-bezier(0.2, 0.8, 0.2, 1) both;
	}

	.hero-id > *,
	.props > div,
	.tagline {
		animation: rise-in 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) both;
	}

	.hero-id > :nth-child(2) {
		animation-delay: 0.06s;
	}

	.hero-id > :nth-child(3) {
		animation-delay: 0.12s;
	}

	.hero-id > :nth-child(4) {
		animation-delay: 0.18s;
	}

	.hero-id > :nth-child(n + 5) {
		animation-delay: 0.24s;
	}

	.props > div:nth-child(1) {
		animation-delay: 0.2s;
	}

	.props > div:nth-child(2) {
		animation-delay: 0.25s;
	}

	.props > div:nth-child(3) {
		animation-delay: 0.3s;
	}

	.props > div:nth-child(4) {
		animation-delay: 0.35s;
	}

	.props > div:nth-child(5) {
		animation-delay: 0.4s;
	}

	.props > div:nth-child(n + 6) {
		animation-delay: 0.45s;
	}

	.tagline {
		animation-delay: 0.3s;
	}

	@keyframes art-in {
		from {
			opacity: 0;
			transform: scale(1.06) translateY(0.6rem);
			filter: blur(8px);
		}
	}

	@keyframes rise-in {
		from {
			opacity: 0;
			transform: translateY(0.7rem);
		}
	}

	/* Lower sections and gallery shots rise as they scroll into the panel. */

	@supports (animation-timeline: view()) {
		section,
		.gallery-masonry > li {
			animation: rise-in linear both;
			animation-timeline: view();
			animation-range: entry 0% entry 45%;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hero-art img,
		.hero-id > *,
		.props > div,
		.tagline,
		section,
		.gallery-masonry > li {
			animation: none;
		}
	}

	@media (max-width: 600px) {
		.icon-btn {
			width: 2.75rem;
			height: 2.75rem;
		}
		.detail-scroll {
			padding: 0 0 max(3.5rem, calc(env(safe-area-inset-bottom, 0px) + 2rem));
		}
		.detail,
		.detail.expanded {
			--column-pad: 1.35rem;
		}
		.hero-id {
			padding: 1.25rem 0 1rem;
			&.text-only {
				padding-top: 1.5rem;
			}
			.hero.portrait & {
				padding: 1.25rem 0 1rem;
			}
		}
		.hero.portrait {
			column-gap: 0.85rem;
			& .hero-art {
				width: 8.25rem;
			}
		}
		.detail.expanded .hero.portrait .hero-art {
			width: 13.5rem;
		}
		.hero.portrait .hero-art {
			width: 12.5rem;
		}
		.hero-art.nation img {
			max-height: min(11rem, 28dvh);
		}
		.props > div {
			grid-template-columns: 1fr;
			gap: 0.15rem;
		}
		.timeline {
			--tl-rail: 0.65rem;
			--tl-gap: 0.7rem;
		}
		.text-btn {
			min-height: 2.5rem;
		}
	}
	.god-card {
		display: flex;
		justify-content: center;
		padding: 0.5rem 0.5rem 1rem;
	}


	/* a tomb's dead, and a person's tomb: the name, how sure, and a line */
	.tomb-dead {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.7em;
		li {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			gap: 0.2em 0.6em;
		}
	}
	.tomb-name {
		font-weight: 650;
		font-size: 1.02em;
		color: inherit;
		background: none;
		border: 0;
		padding: 0;
		font-family: inherit;
		&.link {
			cursor: pointer;
			text-decoration: underline;
			text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
			text-underline-offset: 0.18em;
			&:hover {
				text-decoration-color: currentColor;
			}
		}
	}
	.tomb-sure {
		font-size: 0.72em;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		padding: 0.08em 0.5em;
		border-radius: 999px;
		border: 1px solid currentColor;
		opacity: 0.8;
		&[data-sure='record'] {
			color: #3f7d4a;
		}
		&[data-sure='reading'] {
			color: #9a6b1f;
		}
		&[data-sure='legend'] {
			color: #8a4fa0;
		}
		&[data-sure='unknown'] {
			color: #7a7a7a;
		}
	}
	.tomb-ident {
		display: inline-block;
		padding: 0.08em 0.55em;
		border-radius: 999px;
		background: var(--ident);
		color: #fff;
		font-size: 0.74em;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}
	.tomb-note-inline {
		font-size: 0.9em;
		opacity: 0.8;
	}
	.tomb-seat {
		font-size: 0.8em;
		font-weight: 650;
		opacity: 0.85;
	}
	.tomb-note {
		flex-basis: 100%;
		font-size: 0.92em;
		opacity: 0.85;
	}
	.lang-badges {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin: 0 0 0.9rem;
	}
	.lang-badge {
		font-size: 0.72em;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		padding: 0.12em 0.6em;
		border-radius: 999px;
		border: 1px solid currentColor;
		opacity: 0.85;
		&[data-evidence='attested'] {
			color: #3f7d4a;
		}
		&[data-evidence='fragments'] {
			color: #9a6b1f;
		}
		&[data-evidence='unknown'] {
			color: #7a7a7a;
		}
		&[data-decision='canon'] {
			color: #2a5fb8;
		}
		&[data-decision='proposed'] {
			color: #8a4fa0;
		}
		&.fam {
			text-transform: none;
			color: inherit;
			opacity: 0.7;
		}
	}
	.lang-layers {
		display: grid;
		gap: 0.7rem;
		margin: 0;
	}
	.lang-layer {
		padding: 0.7rem 0.9rem;
		border-left: 3px solid currentColor;
		border-radius: 0 0.5rem 0.5rem 0;
		background: color-mix(in srgb, currentColor 5%, transparent);
		dt {
			font-size: 0.74em;
			font-weight: 700;
			letter-spacing: 0.05em;
			text-transform: uppercase;
			opacity: 0.7;
			margin-bottom: 0.25rem;
		}
		dd {
			margin: 0;
			line-height: 1.55;
		}
		&.story {
			border-left-color: #8a4fa0;
		}
	}
	.lang-sub {
		margin: 1.1rem 0 0.4rem;
		font-size: 0.95em;
	}
	.lang-variants {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.35rem;
		li {
			display: flex;
			flex-wrap: wrap;
			gap: 0.4rem;
			align-items: baseline;
		}
	}
	.lang-place {
		font-weight: 650;
	}
	.lang-arrow {
		opacity: 0.5;
	}
	.lang-script {
		margin: 0.9rem 0 0;
		opacity: 0.85;
	}
	.examples {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: 0.7rem;
	}
	.example {
		display: flex;
		gap: 0.75rem;
		align-items: stretch;
		width: 100%;
		height: 100%;
		padding: 0;
		text-align: left;
		font: inherit;
		color: inherit;
		background: var(--surface, transparent);
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		overflow: hidden;
		&.link {
			cursor: pointer;
			&:hover {
				border-color: var(--gold);
			}
		}
	}
	.example-art {
		flex: 0 0 5.2rem;
		min-height: 8.4rem;
		background: #1b1815;
	}
	.example-text {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		padding: 0.6rem 0.7rem 0.6rem 0;
		min-width: 0;
	}
	.example-name {
		font-family: var(--serif);
		font-weight: 700;
		line-height: 1.2;
	}
	.example-ko {
		font-size: 0.8rem;
		color: var(--fg-dim);
	}
	.example-note {
		font-size: 0.82rem;
		line-height: 1.4;
		color: var(--fg-dim);
	}
</style>
