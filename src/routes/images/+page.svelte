<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { flip } from 'svelte/animate';
	import type { Attachment } from 'svelte/attachments';
	import { SvelteSet } from 'svelte/reactivity';
	import { dev } from '$app/environment';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { replaceState } from '$app/navigation';
	import { findOrphanedImages, flattenStoryImages } from '$lib/storyImages';
	import type { Chapter } from '$lib/story';
	import { husam } from '$lib/outlines/husam';
	import { storyImg, wallImg } from '$lib/img';
	import LayersPanel from '$lib/components/LayersPanel.svelte';
	import KlingPanel from '$lib/components/KlingPanel.svelte';
	import YearFlow from '$lib/components/YearFlow.svelte';
	import { currentLevel } from '$lib/level.svelte';
	import { openLightbox } from '$lib/imageLightbox.svelte';
	import { deleteGalleryItems, editUi, permanentlyDeleteImage } from '$lib/editUi.svelte';
	import type { GalleryDeleteItem } from '$lib/galleryDelete';
	import { ensureStars, isStarred, toggleStar } from '$lib/imageStarsUi.svelte';
	import ClipPlayer from '$lib/components/ClipPlayer.svelte';
	import { extOf, fileTitle, saveFile } from '$lib/saveFile';
	import {
		PIC_SOURCES,
		conceptPictures,
		cuePicture,
		l3kPicture,
		orphanPicture,
		pictureSrc,
		kingsPictures,
		sourceLabel,
		type PicSource,
		type Picture
	} from '$lib/pictures';
	import { masonry } from '$lib/masonry';
	import { reached, wallYears } from '$lib/wallYear';
	import { applyEdit, type Blend, type Layer, type PictureEdit, type Stars } from '$lib/pictureEdits';
	import {
		edit as editPictures,
		flushNow,
		initPictureEdits,
		noteToEdit,
		pictureEdits,
		redo,
		undo
	} from '$lib/pictureEditsUi.svelte';
	import { reading } from '$lib/readingState.svelte';
	import { byId } from '$lib/people';
	import { wikiIdQuery } from '$lib/lifeArcView';
	import { chapters } from '$lib/story';
	import { READ_PATH } from '$lib/siteLinks';
	import { EP_QUERY } from '$lib/readingState.svelte';
	import { episodes, episodeTitleSlug } from '$lib/reading.svelte';
	import {
		CONCEPT_ART,
		CONCEPT_COLUMNS,
		CONCEPT_ERAS,
		CONCEPT_KINDS,
		CONCEPT_NATIONS,
		CONCEPT_PERIODS,
		CONCEPT_STYLES,
		CONCEPT_THEMES,
		conceptColumn,
		conceptJobLink,
		conceptPeriod,
		conceptPlace,
		conceptPrompt,
		conceptMj,
		conceptRefs,
		conceptRefSrc,
		parseMjCommand,
		conceptVideo,
		conceptFileHref,
		conceptVideoHref,
		type ConceptMj,
		type ConceptRef,
		type MjImage,
		type ConceptEra,
		type ConceptKind,
		type ConceptSub
	} from '$lib/concept';

	/** Pictures whose image the browser could not load, by key. */
	let blocked = $state(new Set<string>());

	/*
	 * Two tabs on one wall: the chronicle's stills (the default) and the Midjourney concept art.
	 * Both are `Picture`s, so the orders, the filters, the labels and the ages on the edge serve either.
	 * `?tab=concept` opens the concept tab; `/concept` sends readers there.
	 */
	type Tab = 'stills' | 'concept' | 'kings';
	const tabParam = page.url.searchParams.get('tab');
	let tab = $state<Tab>(tabParam === 'concept' || tabParam === 'kings' ? tabParam : 'stills');
	function setTab(t: Tab) {
		if (tab === t) return;
		tab = t;
		source = '';
		kind = '';
		theme = '';
		style = '';
		selecting = false;
		selected.clear();
		animating = false;
		animIds = [];
		const url = new URL(page.url);
		if (t !== 'stills') url.searchParams.set('tab', t);
		else url.searchParams.delete('tab');
		url.searchParams.delete('style');
		replaceState(url, page.state);
		window.scrollTo({ top: 0 });
	}
	let open = $state<Picture | null>(null);
	let dialog = $state<HTMLDialogElement | null>(null);
	const ko = $derived(reading.lang === 'ko');

	type Order = 'added' | 'time' | 'episode' | 'grade' | 'theme' | 'nation' | 'person';
	const ORDERS: { id: Order; en: string; ko: string }[] = [
		{ id: 'time', en: 'Story order', ko: '이야기 순서' },
		{ id: 'added', en: 'As added', ko: '추가한 순서' },
		{ id: 'episode', en: 'By episode', ko: '회차별' },
		{ id: 'theme', en: 'By theme', ko: '주제별' },
		{ id: 'nation', en: 'By nation', ko: '나라별' },
		{ id: 'person', en: 'By character', ko: '인물별' },
		{ id: 'grade', en: 'By grade', ko: '점수순' }
	];
	let order = $state<Order>('time');

	/** Every chronicle episode by its English title: where it sits in the book, and how to open it. */
	const EPISODE = new Map(
		episodes.flatMap((ref, at) => {
			if (ref.kind !== 'entry') return [];
			const e = chapters[ref.chapterIndex]?.entries[ref.entryIndex];
			return e ? [[e.title, { at, title: e.title, ko: e.subtitle, year: e.year, slug: episodeTitleSlug(ref) }] as const] : [];
		})
	);
	const LAST = Number.MAX_SAFE_INTEGER;
	const yearOf = (a: Picture) => a.year ?? LAST;
	const placeOf = (a: Picture) => (a.episode ? (EPISODE.get(a.episode)?.at ?? LAST) : LAST);
	/** Place in story order: age, then sub-era (pictures of an age with no sub-era come first). Unplaced last. */
	function orderOf(a: Picture) {
		const at = conceptPlace(a);
		return at.era < 0 ? LAST : at.era * 100 + at.sub + 1;
	}
	const yearLabel = (y: number) => (y < 0 ? `${-y} BC` : `${y}`);

	/*
	 * Every picture is its base (concept.json, or the chronicle for a still) with Heewon's edits laid
	 * over it (`picture-edits.json`, through `$lib/pictureEditsUi`): grades, removals, new places and
	 * labels change here at once and are saved a moment later.
	 */
	const artBase = conceptPictures(CONCEPT_ART);
	const art = $derived(artBase.map((p) => applyEdit(p, pictureEdits.edits[p.ek])));
	/** Kingdom of the Lord (1 and 2 Kings, with flashbacks back to Creation). Hung by year, BC. */
	const kingsBase = kingsPictures();
	const kings = $derived(kingsBase.map((p) => applyEdit(p, pictureEdits.edits[p.ek])));
	/** Among pictures of one place and year, the edited `rank`, else the place in the list it came in. */
	const rankOf = (a: Picture) => a.rank ?? baseRank.get(a.key) ?? 0;
	/** Story order: age and sub-era, then year, then rank. */
	const byStory = (a: Picture, b: Picture) => orderOf(a) - orderOf(b) || yearOf(a) - yearOf(b) || rankOf(a) - rankOf(b);

	/* The stills come from the facts baked at build, so a reader never downloads the script. In
	   edit mode the live script is fetched, and the wall then follows this session's edits to it. */
	let liveChapters: Chapter[] | undefined;
	let cues = $state.raw(flattenStoryImages());
	let orphans = $state.raw(findOrphanedImages());
	function reloadCatalog() {
		cues = flattenStoryImages(liveChapters);
		orphans = findOrphanedImages();
	}
	$effect(() => {
		if (!editUi.enabled || liveChapters) return;
		void import('$lib/storyFull').then((m) => {
			liveChapters = m.chapters;
			reloadCatalog();
		});
	});
	if (import.meta.hot) import.meta.hot.accept(() => reloadCatalog());
	$effect(() => {
		void ensureStars();
	});
	const present = <T,>(x: T | null): x is T => x !== null;
	const stillsBase = $derived([
		...cues.filter((im) => !editUi.removedCueIds.has(im.slot.id)).map(cuePicture).filter(present),
		...husam.images.map(l3kPicture).filter(present),
		...orphans.filter((o) => !editUi.removedOrphanIds.has(o.id)).map(orphanPicture).filter(present)
	]);
	const stills = $derived(stillsBase.map((p) => applyEdit(p, pictureEdits.edits[p.ek])));
	const baseRank = $derived(
		new Map([...artBase, ...kingsBase, ...stillsBase].map((p, i) => [p.key, i] as const))
	);
	/** The picture as it came in, before any edit: an edit that sets a field back to this drops it. */
	const baseOf = $derived(new Map([...artBase, ...kingsBase, ...stillsBase].map((p) => [p.ek, p as unknown as Record<string, unknown>])));

	/** Filters; '' is no filter. `source` is a shelf (or "starred") on the stills tab, a model on the concept tab. */
	let theme = $state('');
	/** `?style=alex-ross` opens the Concept tab on that style, so a style has a link of its own. */
	const styleParam = page.url.searchParams.get('style');
	let style = $state(tabParam === 'concept' && CONCEPT_STYLES.some((s) => s.id === styleParam) ? styleParam! : '');
	let nation = $state('');
	let who = $state('');
	let period = $state('');
	let source = $state('');
	let kind = $state<'' | ConceptKind>('');
	/** 'renamed': only pictures whose title was typed by hand (Rename…). */
	let titled = $state<'' | 'renamed'>('');
	let query = $state('');
	/** A title typed by hand on the page, in either language. */
	const renamed = (a: Picture) => {
		const e = pictureEdits.edits[a.ek];
		return !!e && (e.title != null || e.ko != null);
	};
	const peopleOf = (a: Picture) => a.people ?? (a.person ? [a.person] : []);
	/** The style's name in both languages, so the search finds it. */
	const stylesOf = (a: Picture) => CONCEPT_STYLES.filter((s) => a.styles?.includes(s.id)).flatMap((s) => [s.en, s.ko]);
	const starred = (a: Picture) => !!a.still && isStarred(a.still.starKey);
	/** The tab's pictures before the filters. Unused files show only when asked for. */
	const hung = $derived(
		tab === 'concept'
			? art.filter((a) => !a.hidden)
			: tab === 'kings'
				? kings.filter((a) => !a.hidden)
				: stills.filter((a) => !a.hidden && (source === 'unused') === (a.source === 'unused'))
	);
	const matchSource = (a: Picture) =>
		!source || (source === 'starred' ? starred(a) : tab !== 'stills' ? a.model === source : a.source === source);
	const picked = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return hung.filter(
			(a) =>
				matchSource(a) &&
				(!titled || renamed(a)) &&
				(!kind || a.kind === kind) &&
				(!theme || a.themes?.includes(theme)) &&
				(!style || a.styles?.includes(style)) &&
				(!nation || a.nations?.includes(nation)) &&
				(!who || peopleOf(a).includes(who)) &&
				(!period || conceptPeriod(a) === period) &&
				(!q ||
					[a.id, a.title, a.subject, a.episode, a.model, ...peopleOf(a).map(nameOf), ...stylesOf(a)]
						.join(' ')
						.toLowerCase()
						.includes(q))
		);
	});
	const filtersOn = $derived([theme, style, nation, who, period, source, kind, titled].filter(Boolean).length);
	/** What the source filter offers on this tab, with counts. */
	const sources = $derived.by(() => {
		if (tab !== 'stills') {
			const n = new Map<string, number>();
			for (const a of hung) n.set(a.model ?? '', (n.get(a.model ?? '') ?? 0) + 1);
			return [...n].toSorted((a, b) => b[1] - a[1]).map(([id, count]) => ({ id, label: id, count }));
		}
		const shelf = (id: PicSource) => PIC_SOURCES.find((x) => x.id === id)!;
		return [
			...(['kfa', 'l3k', 'unused'] as const).map((id) => ({
				id,
				label: ko ? shelf(id).ko : shelf(id).en,
				count: stills.filter((a) => a.source === id).length
			})),
			{ id: 'starred', label: ko ? '별표' : 'Starred', count: stills.filter(starred).length }
		].filter((x) => x.count);
	});

	/** Labels the reader picks and the page remembers: the wall is sectioned by the period, the age, the nations. */
	type LabelKey = 'period' | 'age' | 'nation';
	const LABEL_KEYS: { id: LabelKey; en: string; ko: string; hint: string; hintKo: string }[] = [
		{ id: 'period', en: 'Period', ko: '시대', hint: 'Three Kingdoms, Goryeo, Joseon…', hintKo: '삼국, 고려, 조선…' },
		{ id: 'age', en: 'Age in the story', ko: '이야기 속 때', hint: 'The Woman King, Kingfall…', hintKo: '여왕, 왕들의 몰락…' },
		{ id: 'nation', en: 'Nation', ko: '나라', hint: 'Silla, Tang…', hintKo: '신라, 당…' }
	];
	let labels = $state<Record<LabelKey, boolean>>({ period: false, age: false, nation: false });
	const labelsOn = $derived(LABEL_KEYS.filter((k) => labels[k.id]).length);
	/** In the nation order: the nations as headed groups, or side-by-side columns for each period. */
	type Layout = 'groups' | 'columns';
	let layout = $state<Layout>('groups');
	onMount(() => {
		try {
			const l = JSON.parse(localStorage.getItem('concept-labels') ?? 'null');
			if (l) labels = { period: !!l.period, age: !!l.age, nation: !!l.nation };
			const y = localStorage.getItem('concept-layout');
			if (y === 'groups' || y === 'columns') layout = y;
		} catch {
			/* a blocked store keeps the defaults */
		}
	});
	function remember() {
		try {
			localStorage.setItem('concept-labels', JSON.stringify(labels));
			localStorage.setItem('concept-layout', layout);
		} catch {
			/* nothing to keep it in */
		}
	}
	const periodOf = (a: Picture) => CONCEPT_PERIODS.find((p) => p.id === conceptPeriod(a));
	const nationName = (id: string) => {
		const n = CONCEPT_NATIONS.find((x) => x.id === id);
		return n ? (ko ? n.ko : n.en) : id;
	};
	/** The words printed on a tile, in the order period, age, nation. */
	function labelsOf(a: Picture): string[] {
		const out: string[] = [];
		if (labels.period) {
			const p = periodOf(a);
			if (p) out.push(ko ? p.ko : p.en);
		}
		if (labels.age) {
			const e = conceptPlace(a).era;
			if (e >= 0) out.push(ko ? CONCEPT_ERAS[e].ko : CONCEPT_ERAS[e].en);
		}
		if (labels.nation) for (const n of a.nations ?? []) out.push(nationName(n));
		return out;
	}
	/**
	 * With labels on, a wall is cut into sections, one per set of labels (say "Three Kingdoms · Silla"),
	 * in the order they first come, so a time-ordered wall stays in time order.
	 */
	function sectionsOf(items: Picture[]): { key: string; label: string; items: Picture[] }[] {
		const out = new Map<string, { key: string; label: string; items: Picture[] }>();
		for (const a of items) {
			const words = labelsOf(a);
			const key = words.join(' · ') || '—';
			const sec = out.get(key) ?? out.set(key, { key, label: words.length ? key : ko ? '이름표 없음' : 'Unlabelled', items: [] }).get(key)!;
			sec.items.push(a);
		}
		return [...out.values()];
	}
	/** Close a dropdown when something outside it is pressed. */
	function outside(e: MouseEvent) {
		for (const d of document.querySelectorAll<HTMLDetailsElement>('details.pop[open]')) if (!d.contains(e.target as Node)) d.open = false;
	}

	/**
	 * Nation view as columns: one block per period, each with the columns that period has (see
	 * `CONCEPT_COLUMNS`), every column a single stack in story order. Pictures that name no nation, and
	 * periods with no columns (Myth), hang as a plain wall below or alone.
	 */
	const blocks = $derived.by(() => {
		const sorted = picked.toSorted(byStory).slice(0, limit);
		const out: {
			key: string;
			label: string;
			span?: string;
			cols: { id: string; label: string; items: Picture[] }[];
			loose: Picture[];
		}[] = [];
		for (const p of [...CONCEPT_PERIODS, null]) {
			const items = sorted.filter((a) => (conceptPeriod(a) ?? null) === (p?.id ?? null));
			if (!items.length) continue;
			const cols = p ? CONCEPT_COLUMNS[p.id] : undefined;
			out.push({
				key: p?.id ?? 'unplaced',
				label: p ? (ko ? p.ko : p.en) : ko ? '때를 모르는 그림' : 'Not yet placed',
				span: p?.span,
				cols: (cols ?? []).map((c) => ({
					id: c.id,
					label: ko ? c.ko : c.en,
					items: items.filter((a) => conceptColumn(a, p!.id) === c.id)
				})),
				loose: cols ? items.filter((a) => conceptColumn(a, p!.id) === null) : items
			});
		}
		return out;
	});
	const nameOf = (id: string) => {
		const p = byId.get(id);
		return p ? (ko ? p.korean : p.name) : id;
	};
	/** Every character who is in a picture, most pictured first. */
	const cast = $derived.by(() => {
		const n = new Map<string, number>();
		for (const a of hung) for (const id of peopleOf(a)) n.set(id, (n.get(id) ?? 0) + 1);
		return [...n].toSorted((a, b) => b[1] - a[1]).map(([id, count]) => ({ id, count }));
	});
	const tagCount = (key: 'themes' | 'nations' | 'styles', id: string) => hung.filter((a) => a[key]?.includes(id)).length;
	/** The order the pictures came in, as moved by hand. */
	const inOrder = $derived(picked.toSorted((a, b) => rankOf(a) - rankOf(b)));
	/** Sorting by a tag: one group per tag, and a picture hangs in every group it is tagged with. */
	const tagged = $derived.by(() => {
		const from =
			order === 'theme'
				? CONCEPT_THEMES.map((t) => ({ id: t.id, label: ko ? t.ko : t.en, of: (a: Picture) => a.themes ?? [] }))
				: order === 'nation'
					? CONCEPT_NATIONS.map((t) => ({ id: t.id, label: ko ? t.ko : t.en, of: (a: Picture) => a.nations ?? [] }))
					: order === 'person'
						? cast.map((c) => ({ id: c.id, label: nameOf(c.id), of: peopleOf }))
						: [];
		const out = from
			.map((g) => ({ key: g.id, label: g.label, items: inOrder.filter((a) => g.of(a).includes(g.id)) }))
			.filter((g) => g.items.length);
		const rest = inOrder.filter((a) => !from.some((g) => g.of(a).includes(g.id)));
		if (from.length && rest.length) out.push({ key: '', label: ko ? '그 밖' : 'Untagged', items: rest });
		return out;
	});
	/** The pictures in the chosen order. Ones with no year, or no episode, go last and keep the order they were added in. */
	const shown = $derived(
		order === 'time'
			? picked.toSorted(byStory)
			: order === 'episode'
				? picked.toSorted((a, b) => placeOf(a) - placeOf(b) || yearOf(a) - yearOf(b) || rankOf(a) - rankOf(b))
				: order === 'grade'
					? picked.toSorted((a, b) => (b.grade ?? 0) - (a.grade ?? 0) || yearOf(a) - yearOf(b))
					: inOrder
	);
	/** One group per episode in reading order, when grouping by episode; otherwise a single group with no heading. */
	const groups = $derived.by(() => {
		if (order !== 'episode') return [{ key: 'all', ep: null, none: false, items: shown }];
		const out: { key: string; ep: ReturnType<typeof EPISODE.get> | null; none: boolean; items: Picture[] }[] = [];
		for (const a of shown) {
			const ep = a.episode ? EPISODE.get(a.episode) : undefined;
			const key = ep?.title ?? '';
			const last = out.at(-1);
			if (last && last.key === key) last.items.push(a);
			else out.push({ key, ep: ep ?? null, none: !ep, items: [a] });
		}
		return out;
	});
	/** Story order is one continuous wall; the ages are a table of contents on its edge. */
	type Mark = { key: string; label: string; span?: string; subs: { key: string; label: string }[]; count: number };
	const marks = $derived.by(() => {
		const out: Mark[] = [];
		for (const a of shown) {
			const at = conceptPlace(a);
			const era = at.era < 0 ? null : CONCEPT_ERAS[at.era];
			const key = era?.id ?? 'unplaced';
			let m = out.at(-1);
			if (!m || m.key !== key) {
				out.push((m = { key, label: era ? (ko ? era.ko : era.en) : ko ? '때를 모르는 그림' : 'Not yet placed', span: era?.span, subs: [], count: 0 }));
			}
			m.count++;
			const sub = era && at.sub >= 0 ? era.subs![at.sub] : null;
			if (sub && !m.subs.some((x) => x.key === `${key}/${sub.id}`)) m.subs.push({ key: `${key}/${sub.id}`, label: ko ? sub.ko : sub.en });
		}
		return out;
	});
	/** For each picture in `shown`, the mark and sub-mark it hangs under. */
	const keysOf = $derived(
		shown.map((a) => {
			const at = conceptPlace(a);
			const era = at.era < 0 ? null : CONCEPT_ERAS[at.era];
			const sub = era && at.sub >= 0 ? era.subs![at.sub] : null;
			return { era: era?.id ?? 'unplaced', sub: sub ? `${era!.id}/${sub.id}` : null };
		})
	);
	let tops = $state<number[]>([]);
	let gridEl = $state<HTMLElement | null>(null);
	let scrollY = $state(0);
	let viewH = $state(800);
	/** Where each mark starts on the page, from the first of its pictures in the wall. */
	const anchors = $derived.by(() => {
		const at = new Map<string, number>();
		keysOf.forEach((k, i) => {
			const y = tops[i];
			if (y == null) return;
			for (const key of [k.era, k.sub]) if (key && (at.get(key) ?? Infinity) > y) at.set(key, y);
		});
		return at;
	});
	const gridTop = () => (gridEl ? gridEl.getBoundingClientRect().top + window.scrollY : 0);
	/** The line the wall is read at, a third of the way down the screen, in px from the wall's top. */
	const readLine = $derived.by(() => {
		const y = scrollY; // the dependency: the wall's top moves with every scroll
		return viewH * 0.35 - (y >= 0 && gridEl ? gridEl.getBoundingClientRect().top : 0);
	});
	/** The mark whose pictures are crossing the upper part of the screen. */
	const here = $derived.by(() => {
		const line = readLine;
		let cur = marks[0]?.key ?? '';
		let sub = '';
		for (const m of marks) {
			if ((anchors.get(m.key) ?? Infinity) <= line) cur = m.key;
		}
		const m = marks.find((x) => x.key === cur);
		for (const x of m?.subs ?? []) if ((anchors.get(x.key) ?? Infinity) <= line) sub = x.key;
		return { era: cur, sub };
	});
	/** The year at that line, for the counter beside the ages (Concept tab, story order). */
	const years = $derived(tab === 'concept' && order === 'time' ? wallYears(shown.map((a, i) => ({ age: keysOf[i].era, year: a.year }))) : []);
	const yearHere = $derived(tops.length ? (years[reached(tops, readLine)] ?? null) : null);
	/** The rail at its tallest, in rem: every age, with the longest list of sub-eras open. */
	const railHeight = $derived(marks.length > 1 ? marks.length * 1.46 + Math.max(...marks.map((m) => m.subs.length)) * 1.22 + 0.8 : 0);
	async function goTo(key: string) {
		if (anchors.get(key) == null) {
			// not hung yet: hang the wall down to it, then go
			const i = keysOf.findIndex((k) => k.era === key || k.sub === key);
			if (i < 0) return;
			limit = Math.max(limit, i + STRETCH);
			await tick();
			await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
		}
		const y = anchors.get(key);
		if (y == null) return;
		window.scrollTo({ top: gridTop() + y - 70, behavior: 'smooth' });
	}

	const countOf = (k: ConceptKind) => hung.filter((a) => a.kind === k).length;
	const tabCount = $derived({
		stills: stills.filter((a) => a.source !== 'unused' && !a.hidden).length,
		concept: art.filter((a) => !a.hidden).length,
		kings: kings.filter((a) => !a.hidden).length
	});

	/*
	 * Thousands of stills: the wall is hung a stretch at a time and grows as the reader nears its
	 * end, so the server sends a small page and the browser lays out dozens of tiles, not thousands.
	 */
	const STRETCH = 120;
	let limit = $state(STRETCH);
	/* Back to one stretch when the reader asks for another wall (tab, order or a filter), but not
	   when a picture on it is starred, renamed or removed: that would cut the wall short under the
	   reader and drop them far up the page (Heewon, 2026-12-19). */
	const wallAsked = $derived([tab, order, source, titled, kind, theme, style, nation, who, period, query.trim()].join('\u0000'));
	$effect(() => {
		void wallAsked;
		limit = STRETCH;
	});
	const more: Attachment<HTMLElement> = (node) => {
		const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && (limit += STRETCH * 2), {
			rootMargin: '1800px 0px'
		});
		io.observe(node);
		return () => io.disconnect();
	};
	/** Grouped orders share the same budget, group after group. */
	function budget<T extends { items: Picture[] }>(gs: T[]): T[] {
		let left = limit;
		const out: T[] = [];
		for (const g of gs) {
			if (left <= 0) break;
			out.push({ ...g, items: g.items.slice(0, left) });
			left -= g.items.length;
		}
		return out;
	}
	const total = $derived(
		order === 'theme' || (order === 'nation' && layout !== 'columns') || order === 'person'
			? tagged.reduce((n, g) => n + g.items.length, 0)
			: order === 'nation'
				? picked.length
				: shown.length
	);

	const titleOf = (a: Picture) => (ko && a.ko ? a.ko : a.title);
	function personOf(a: Picture) {
		const p = a.person ? byId.get(a.person) : undefined;
		return p ? (ko ? p.korean : p.name) : null;
	}

	/*
	 * Right-click a picture, or hold a finger on it, for a small menu: its Midjourney prompt (shown,
	 * or copied) and its page on midjourney.com, everywhere. In dev, where the list can be written,
	 * the same menu also grades it 1 to 5 or takes it off the page. Keys 1 to 5 grade, 0 clears, P shows the prompt.
	 */
	const GRADES = [1, 2, 3, 4, 5] as const;
	type Grade = Stars;
	let menu = $state<{ art: Picture; x: number; y: number; ox: string; oy: string } | null>(null);
	let menuEl = $state<HTMLElement | null>(null);
	let hot = $state<number | null>(null);
	let just = $state<string | null>(null);
	let leaving = $state<string | null>(null);
	let note = $state<{ text: string; undo?: () => void } | null>(null);
	let noteTimer: ReturnType<typeof setTimeout> | undefined;
	let hold: ReturnType<typeof setTimeout> | undefined;
	let held = false;
	/** False while the finger that opened the menu is still down: its release must not press what appeared under it. */
	let armed = true;
	let downAt = { x: 0, y: 0 };

	/**
	 * Save a picture's full-size file, or its clip, named by its title. Concept files come through
	 * our own origin (`/r2c/`, `/r2v/`), so the browser saves them instead of opening a tab.
	 */
	async function download(a: Picture, kind: 'image' | 'video'): Promise<boolean> {
		const raw = kind === 'video' ? conceptVideoHref(a) : a.still ? a.still.src.split('?')[0] : conceptFileHref(a);
		if (!raw) return false;
		const href = /^(https?:|\/)/.test(raw) ? raw : `/${raw}`;
		const name = fileTitle(titleOf(a), extOf(href, kind === 'video' ? 'mp4' : 'jpg'), a.id);
		say(kind === 'video' ? (ko ? '영상을 내려받는 중…' : 'Downloading the video…') : ko ? '그림을 내려받는 중…' : 'Downloading the image…');
		const ok = await saveFile(href, name);
		say(ok ? (ko ? `내려받았다: ${name}` : `Downloaded ${name}`) : ko ? '내려받지 못했다.' : 'Could not download it.');
		return ok;
	}

	function say(text: string, undo?: () => void) {
		clearTimeout(noteTimer);
		note = { text, undo };
		noteTimer = setTimeout(() => (note = null), undo ? 7000 : 3500);
	}

	function openMenu(a: Picture, x: number, y: number) {
		const w = 216;
		const h = (pictureEdits.editor ? 325 : 170) + (editUi.enabled ? 110 : 0) + (canKling(a) ? 36 : 0);
		const left = Math.max(8, Math.min(x, innerWidth - w - 8));
		const top = Math.max(8, Math.min(y, innerHeight - h - 8));
		hot = null;
		menu = { art: a, x: left, y: top, ox: `${x - left}px`, oy: `${y - top}px` };
		requestAnimationFrame(() => menuEl?.focus());
	}

	const closeMenu = () => {
		if (armed) menu = null;
	};

	/** Change one picture, as one step the editor can undo. */
	function change(a: Picture, patch: PictureEdit, label: string) {
		return editPictures([{ key: a.ek, patch, base: baseOf.get(a.ek) }], label);
	}

	function setGrade(a: Picture, g: Grade | null) {
		if (!armed) return;
		closeMenu();
		if ((a.grade ?? null) === g) return;
		change(a, { grade: g }, g ? `${g} star${g === 1 ? '' : 's'}` : 'Grade cleared');
		just = a.key;
		setTimeout(() => just === a.key && (just = null), 700);
	}

	async function remove(a: Picture) {
		if (!armed) return;
		closeMenu();
		leaving = a.key;
		await new Promise((r) => setTimeout(r, 280));
		change(a, { hidden: true }, `Removed “${titleOf(a)}”`);
		leaving = null;
		say(ko ? `“${titleOf(a)}” 내렸다.` : `Removed “${titleOf(a)}”.`, () => {
			note = null;
			undoStep();
		});
	}

	/* Undo and redo, for every change made on this page: ⌘Z and ⇧⌘Z, or the arrows in the bar. */
	function undoStep() {
		const step = undo();
		if (step) say(ko ? `되돌렸다: ${step.label}` : `Undone: ${step.label}`);
	}
	function redoStep() {
		const step = redo();
		if (step) say(ko ? `다시 했다: ${step.label}` : `Redone: ${step.label}`);
	}
	function onwindowkey(e: KeyboardEvent) {
		if (!pictureEdits.editor || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z') return;
		const t = e.target as HTMLElement | null;
		if (t?.closest('input, textarea, [contenteditable="true"]')) return;
		e.preventDefault();
		if (e.shiftKey) redoStep();
		else undoStep();
	}
	onMount(() => {
		void initPictureEdits();
		const bye = () => flushNow();
		addEventListener('pagehide', bye);
		return () => removeEventListener('pagehide', bye);
	});

	function oncontext(e: MouseEvent, a: Picture) {
		e.preventDefault();
		if (!menu) openMenu(a, e.clientX, e.clientY);
	}

	/* Stills share the concept pictures' menu. In edit mode it also stars a still (a starred file is
	   never deleted or overwritten), downloads it, and deletes its file for good. */
	function starStill(a: Picture) {
		if (!armed || !a.still?.starKey) return;
		closeMenu();
		const on = toggleStar(a.still.starKey);
		say(on ? (ko ? '별표했다. 이 그림은 지워지지 않는다.' : 'Starred: this still is kept for good.') : ko ? '별표를 뺐다.' : 'Star taken off.');
	}
	function deleteStill(a: Picture) {
		if (!armed) return;
		closeMenu();
		const item = deleteItemOf(a);
		if (item) permanentlyDeleteImage(item);
	}

	/** A finger held still on a picture opens the same menu (iOS sends no contextmenu). */
	function ondown(e: PointerEvent, a: Picture, group: string) {
		if (e.pointerType === 'mouse' || e.pointerType === 'pen') return startPress(e, a, group);
		held = false;
		downAt = { x: e.clientX, y: e.clientY };
		clearTimeout(hold);
		hold = setTimeout(() => {
			held = true;
			armed = false;
			navigator.vibrate?.(8);
			// above the finger, so the hand does not cover it
			openMenu(a, downAt.x - 108, downAt.y - 170);
		}, 480);
	}
	function onmove(e: PointerEvent) {
		if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 10) clearTimeout(hold);
	}
	const onup = () => {
		clearTimeout(hold);
		if (!armed) setTimeout(() => (armed = true), 350);
	};

	function menuKey(e: KeyboardEvent) {
		if (!menu) return;
		if (e.key === 'Escape') closeMenu();
		else if (e.key === 'p' || e.key === 'P') void showPrompt(menu.art);
		else if (pictureEdits.editor && /^[1-5]$/.test(e.key)) setGrade(menu.art, Number(e.key) as Grade);
		else if (pictureEdits.editor && e.key === '0') setGrade(menu.art, null);
		else if (pictureEdits.editor && (e.key === 'n' || e.key === 'N')) openAsk(menu.art);
		else if (pictureEdits.editor && (e.key === 't' || e.key === 'T')) openAsk(menu.art, 'title');
		else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			const items = [...(menuEl?.querySelectorAll<HTMLElement>('button, a') ?? [])];
			const at = items.indexOf(document.activeElement as HTMLElement);
			const by = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
			items[(at + by + items.length) % items.length]?.focus();
		} else return;
		e.preventDefault();
		e.stopPropagation();
	}

	/* The prompt sheet: the whole Midjourney prompt behind a picture, to read and copy. */
	let promptOf = $state<{
		art: Picture;
		text: string | null;
		loading: boolean;
		mj?: ConceptMj | null;
		refs?: Record<string, ConceptRef>;
	} | null>(null);
	/** The command taken apart, for a concept picture: its reference pictures, parameters and version. */
	const promptParts = $derived(promptOf?.text && !promptOf.art.still ? parseMjCommand(promptOf.text) : null);
	const clipParts = $derived(promptOf?.mj?.clip ? parseMjCommand(promptOf.mj.clip) : null);
	/** Image-taking parameters, named for people. */
	const MJ_REF_LABEL: Record<string, [string, string]> = {
		sref: ['Style reference', '스타일 참조'],
		oref: ['Omni reference', '옴니 참조'],
		cref: ['Character reference', '캐릭터 참조'],
		edit: ['Edited from', '고친 원본'],
		start: ['Start frame', '시작 그림'],
		end: ['End frame', '끝 그림']
	};
	const MJ_KIND: Record<string, [string, string]> = {
		edit: ['Edit', '편집'],
		inpaint: ['Inpaint', '부분 편집'],
		outpaint: ['Outpaint', '바깥 그리기'],
		upscale: ['Upscale', '업스케일'],
		retexture: ['Retexture', '리텍스처']
	};
	/** A reference that is itself a picture on the wall. */
	const wallPictureOf = (job?: string) => {
		if (!job) return null;
		const [id, i] = job.split('/');
		return art.find((p) => p.url?.includes(`${id}/0_${i}`)) ?? null;
	};
	const refSrc = (im: MjImage) => (im.code && promptOf?.refs?.[im.code] ? conceptRefSrc(im.code) : null);
	/** A still keeps its prompt on its slot; a concept picture's is loaded from concept-prompts.json. */
	const promptFor = async (a: Picture) => (a.still ? (a.still.prompt ?? null) : conceptPrompt(a));
	let promptDialog = $state<HTMLDialogElement | null>(null);

	async function showPrompt(a: Picture) {
		if (!armed) return;
		closeMenu();
		promptOf = { art: a, text: null, loading: true };
		promptDialog?.showModal();
		const [text, mj, refs] = await Promise.all([
			promptFor(a).catch(() => null),
			a.still ? null : conceptMj(a).catch(() => null),
			a.still ? undefined : conceptRefs().catch(() => undefined)
		]);
		if (promptOf?.art === a) promptOf = { art: a, text, loading: false, mj, refs };
	}

	async function copyPrompt(a: Picture) {
		if (!armed) return;
		closeMenu();
		const text = await promptFor(a).catch(() => null);
		if (!text) return say(ko ? '이 그림의 프롬프트는 아직 없다.' : 'No prompt saved for this one yet.');
		try {
			await navigator.clipboard.writeText(text);
			say(ko ? '프롬프트를 복사했다.' : 'Prompt copied.');
		} catch {
			say(ko ? '복사하지 못했다.' : 'Could not copy.');
		}
	}

	function show(a: Picture, from?: EventTarget | null) {
		if (dragged) return;
		if (held) {
			held = false;
			return;
		}
		if (animating && a.source === 'concept') return toggleAnim(a);
		if (selecting && a.still) return toggleKey(a);
		if (a.still) {
			// stills open in the site's lightbox, which links each to its episode
			const rows = shown.filter((x) => x.still);
			openLightbox(
				rows.map((x) => ({
					src: x.still!.src,
					alt: x.still!.alt,
					title: x.title,
					caption: x.id,
					nsfw: false,
					episodeId: x.still!.episodeId
				})),
				Math.max(0, rows.indexOf(a)),
				from
			);
			return;
		}
		open = a;
		dialog?.showModal();
	}

	/* A still with a liked clip plays it while a mouse rests on it (touch has no hover: the still stays). */
	let hoverClip = $state<string | null>(null);
	/*
	 * Animation (Heewon, 2026-12-22): on by default, every picture with a clip plays it in a loop,
	 * not only under the mouse. Only the clips near the screen are mounted, so a long wall still
	 * scrolls smoothly. Off goes back to play-on-hover. Kept in localStorage.
	 */
	let loopClips = $state(true);
	const clipsNear = new SvelteSet<string>();
	let clipWatch: IntersectionObserver | null = null;
	function nearScreen(el: HTMLElement, key: string) {
		clipWatch ??= new IntersectionObserver(
			(entries) => {
				for (const en of entries) {
					const k = (en.target as HTMLElement).dataset.clipKey;
					if (!k) continue;
					if (en.isIntersecting) clipsNear.add(k);
					else clipsNear.delete(k);
				}
			},
			{ rootMargin: '200px 0px' }
		);
		el.dataset.clipKey = key;
		clipWatch.observe(el);
		return {
			destroy() {
				clipWatch?.unobserve(el);
				clipsNear.delete(key);
			}
		};
	}
	onMount(() => {
		try {
			loopClips = localStorage.getItem('concept-animation') !== 'off';
		} catch {
			/* a blocked store keeps the default */
		}
		return () => clipWatch?.disconnect();
	});
	function toggleLoopClips() {
		loopClips = !loopClips;
		try {
			localStorage.setItem('concept-animation', loopClips ? 'on' : 'off');
		} catch {
			/* not kept */
		}
	}
	const clipPlays = (a: Picture) => !!a.video && (hoverClip === a.key || (loopClips && clipsNear.has(a.key)));

	function clipIn(e: PointerEvent, a: Picture) {
		if (a.video && e.pointerType === 'mouse') hoverClip = a.key;
	}
	function clipOut(a: Picture) {
		if (hoverClip === a.key) hoverClip = null;
	}

	/*
	 * Animate (dev): pick one concept picture as Kling's start frame, or two as start and end, and
	 * open its Kling packet (references, wiki facts and a four-act prompt; see KlingPanel).
	 */
	let animating = $state(false);
	let animIds = $state<string[]>([]);
	let klingOpen = $state(false);
	function toggleAnim(a: Picture) {
		if (animIds.includes(a.id)) animIds = animIds.filter((x) => x !== a.id);
		else animIds = animIds.length < 2 ? [...animIds, a.id] : [animIds[0], a.id];
	}
	/** Start a Kling animation (dev, right-click on a concept picture): its packet, with this picture as the start frame. */
	let klingFrom = $state<string | null>(null);
	const canKling = (a: Picture) => dev && a.ek === `concept:${a.id}` && !!a.file;
	function startKling(a: Picture) {
		if (!armed) return;
		menu = null;
		klingFrom = a.id;
	}
	function toggleAnimate() {
		animating = !animating;
		if (!animating) animIds = [];
	}

	/* Edit mode: pick stills and delete them for good (starred ones and the God King's never). */
	let selecting = $state(false);
	let confirmOpen = $state(false);
	let deleting = $state(false);
	let deleteError = $state('');
	const selected = new SvelteSet<string>();
	const chosen = $derived(stills.filter((c) => selected.has(c.key)));
	const canPick = (a: Picture) => !!a.still && a.still.kind !== 'l3k' && !isStarred(a.still.starKey);
	function toggleKey(a: Picture) {
		if (!canPick(a)) return;
		if (selected.has(a.key)) selected.delete(a.key);
		else selected.add(a.key);
	}
	function toggleSelectMode() {
		selecting = !selecting;
		if (!selecting) {
			selected.clear();
			confirmOpen = false;
			deleteError = '';
		}
	}
	function deleteItemOf(a: Picture): GalleryDeleteItem | null {
		const s = a.still;
		if (!s || s.kind === 'l3k') return null;
		return s.kind === 'cue' ? { kind: 'cue', slotId: a.id } : { kind: 'orphan', id: a.id };
	}
	const mountConfirm: Attachment<HTMLDialogElement> = (node) => {
		const frame = requestAnimationFrame(() => node.isConnected && !node.open && node.showModal());
		return () => {
			cancelAnimationFrame(frame);
			if (node.open) node.close();
		};
	};
	function closeConfirm() {
		if (deleting) return;
		confirmOpen = false;
		deleteError = '';
	}
	async function confirmDelete() {
		if (!chosen.length || deleting) return;
		deleting = true;
		deleteError = '';
		try {
			const result = await deleteGalleryItems(chosen.map(deleteItemOf).filter((x) => x !== null));
			if (!result.ok) {
				deleteError = result.message;
				return;
			}
			selected.clear();
			confirmOpen = false;
			selecting = false;
		} finally {
			deleting = false;
		}
	}

	/*
	 * Moving a picture by hand (the editor, with a mouse or pen): drag it to a new place in the wall.
	 * Where it would land shows as a line between two pictures, and a label by the pointer says what
	 * that place means: the year and age in story order, the nation's column, the group it joins.
	 * Dropping it gives it that place (and, between two pictures of one place, a `rank` between
	 * theirs), as one step the editor can undo.
	 */
	type Line = { left: number; top: number; width: number; height: number };
	type Drop = { group: string; prev: Picture | null; next: Picture | null; line: Line; patch: PictureEdit; where: string; detail: string; near: string };
	let press: { a: Picture; group: string; x: number; y: number } | null = null;
	let drag = $state<{
		a: Picture;
		group: string;
		x: number;
		y: number;
		target: Drop | null;
		/** Shift held: copy the picture's colour layers onto the one dropped on, instead of moving it. */
		copy?: boolean;
		to?: Picture | null;
	} | null>(null);
	let dragged = false;

	/* The wall's tiles come small (see `wallImg`); a tile whose small copy fails falls back to the
	   original once, and only then counts as missing. */
	const TILE_SIZES = '(max-width: 600px) 50vw, 24rem';
	let raw = $state(new Set<string>());
	function fellBack(key: string) {
		if (!raw.has(key)) raw = new Set(raw).add(key);
		else blocked = new Set(blocked).add(key);
	}

	/*
	 * Colour layers (Heewon, 2026-12-19): each picture may carry colour overlays, each in its own layer
	 * with a hex colour, an opacity and a blend mode, kept in the edits like a grade or a rename. The
	 * "Edits" toggle shows or hides them all (shown by default); shift-dragging one picture onto another
	 * copies its layers over.
	 */
	let showEdits = $state(true);
	onMount(() => {
		try {
			showEdits = localStorage.getItem('images-show-edits') !== 'off';
		} catch {
			/* a blocked store keeps the default */
		}
	});
	function toggleEdits() {
		showEdits = !showEdits;
		try {
			localStorage.setItem('images-show-edits', showEdits ? 'on' : 'off');
		} catch {
			/* kept for this visit only */
		}
	}
	/** While a slider or a colour well is moving: the layers shown, before they are kept on release. */
	let layerDraft = $state<{ ek: string; layers: Layer[] } | null>(null);
	const layersOf = (a: Picture): Layer[] =>
		layerDraft?.ek === a.ek ? layerDraft.layers : (pictureEdits.edits[a.ek]?.layers ?? []);
	const shownLayers = (a: Picture) => (showEdits ? layersOf(a).filter((l) => !l.off) : []);
	const BLEND_NAMES: Record<Blend, string> = {
		normal: 'Normal',
		multiply: 'Multiply',
		screen: 'Screen',
		overlay: 'Overlay',
		darken: 'Darken',
		lighten: 'Lighten',
		'color-dodge': 'Colour dodge',
		'color-burn': 'Colour burn',
		'hard-light': 'Hard light',
		'soft-light': 'Soft light',
		difference: 'Difference',
		exclusion: 'Exclusion',
		hue: 'Hue',
		saturation: 'Saturation',
		color: 'Colour',
		luminosity: 'Luminosity'
	};
	function keepLayers(a: Picture, layers: Layer[], label: string) {
		layerDraft = null;
		change(a, { layers: layers.length ? layers : null }, label);
	}
	/** Shift-drag: copy one picture's layers onto another. */
	function copyLayers(from: Picture, to: Picture) {
		const ls = layersOf(from);
		if (!ls.length) return say(ko ? '옮길 편집이 없다.' : 'That picture has no edits to copy.');
		const done = change(to, { layers: ls.map((l) => ({ ...l })) }, ko ? '편집 복사' : 'Copy edits');
		if (done.length) {
			flash(to.key);
			say(ko ? `편집을 ‘${titleOf(to)}’에 옮겼다.` : `Edits copied to ‘${titleOf(to)}’.`, () => ((note = null), undoStep()));
		}
	}
	let landed = $state<string | null>(null);
	const columnsView = $derived(order === 'nation' && layout === 'columns');
	const tagView = $derived(order === 'theme' || (order === 'nation' && !columnsView) || order === 'person');
	const canDrag = $derived(pictureEdits.editor && order !== 'grade' && !selecting);

	/** The pictures of one group on the page, in their order. */
	function listFor(group: string): Picture[] {
		if (columnsView) {
			const [bk, ck] = group.split('/');
			const b = blocks.find((x) => x.key === bk);
			if (!b) return [];
			return ck === 'loose' ? b.loose : (b.cols.find((c) => c.id === ck)?.items ?? []);
		}
		if (tagView) return tagged.find((g) => g.key === group)?.items ?? [];
		if (order === 'episode') return groups.find((g) => g.key === group)?.items ?? [];
		return shown;
	}

	/** What dropping `a` between `prev` and `next` in `group` changes. */
	function placePatch(a: Picture, group: string, prev: Picture | null, next: Picture | null): PictureEdit {
		const patch: PictureEdit = {};
		const placed = order === 'time' || order === 'episode' || columnsView;
		const samePlace = (p: Picture, q: Picture) =>
			!placed || (orderOf(p) === orderOf(q) && yearOf(p) === yearOf(q) && (order !== 'episode' || placeOf(p) === placeOf(q)));
		patch.rank =
			prev && next && samePlace(prev, next)
				? (rankOf(prev) + rankOf(next)) / 2
				: prev
					? rankOf(prev) + 0.5
					: next
						? rankOf(next) - 0.5
						: rankOf(a);
		const ref = prev ?? next;
		if (placed && ref) {
			patch.year = ref.year ?? null;
			patch.era = ref.era ?? null;
			patch.sub = ref.sub ?? null;
			if (order === 'episode') patch.episode = ref.episode ?? null;
		}
		if (columnsView) {
			const [bk, ck] = group.split('/');
			const cols = CONCEPT_COLUMNS[bk] ?? [];
			const col = cols.find((c) => c.id === ck);
			if (ck === 'loose') patch.nations = null;
			else if (col?.nations?.length) {
				const keep = (a.nations ?? []).filter((n) => !cols.some((c) => c.nations?.includes(n)));
				patch.nations = [col.nations[0], ...keep];
			}
			if (!ref && conceptPeriod(a) !== bk) {
				const p = CONCEPT_PERIODS.find((x) => x.id === bk);
				if (p?.from != null) Object.assign(patch, { year: p.from, era: null, sub: null });
			}
		}
		if (tagView && drag && group !== drag.group) {
			const field = order === 'theme' ? 'themes' : order === 'nation' ? 'nations' : 'people';
			const list = (field === 'people' ? peopleOf(a) : (a[field] ?? [])).filter((x) => x !== drag!.group);
			if (group) list.unshift(group);
			patch[field] = list.length ? [...new Set(list)] : null;
		}
		return patch;
	}

	/** The words by the pointer: where the picture would land. */
	function describe(a: Picture, patch: PictureEdit, group: string, prev: Picture | null, next: Picture | null) {
		const p = applyEdit(a, patch);
		const near = prev ? (ko ? `‘${titleOf(prev)}’ 다음` : `after ‘${titleOf(prev)}’`) : next ? (ko ? `‘${titleOf(next)}’ 앞` : `before ‘${titleOf(next)}’`) : '';
		if (tagView) {
			const g = tagged.find((x) => x.key === group);
			const what = order === 'theme' ? (ko ? '주제' : 'Theme') : order === 'nation' ? (ko ? '나라' : 'Nation') : ko ? '인물' : 'Character';
			return { where: g?.label ?? group, detail: group === drag?.group ? (ko ? '자리만 바꾼다' : 'Same group, new place') : what, near };
		}
		if (order === 'added') return { where: ko ? '자리 옮기기' : 'New place', detail: '', near };
		const at = conceptPlace(p);
		const era = at.era >= 0 ? CONCEPT_ERAS[at.era] : null;
		const sub = era && at.sub >= 0 ? era.subs![at.sub] : null;
		// with no year the age is the headline, so the detail starts at the sub-era
		const parts = [p.year != null && era && (ko ? era.ko : era.en), sub && (ko ? sub.ko : sub.en)].filter(Boolean) as string[];
		if (columnsView) {
			const [bk, ck] = group.split('/');
			const col = CONCEPT_COLUMNS[bk]?.find((c) => c.id === ck);
			parts.unshift(col ? (ko ? col.ko : col.en) : ko ? '나라 없음' : 'No nation');
		}
		if (order === 'episode' && p.episode) parts.push(p.episode);
		return { where: p.year != null ? yearLabel(p.year) : era ? (ko ? era.ko : era.en) : ko ? '때를 모름' : 'No year', detail: parts.join(' · '), near };
	}

	function dropAt(x: number, y: number): Drop | null {
		if (!drag) return null;
		const el = document.elementFromPoint(x, y) as HTMLElement | null;
		const host = el?.closest<HTMLElement>('[data-group]');
		if (!el || !host) return drag.target;
		const group = host.dataset.group ?? '';
		const list = listFor(group).filter((p) => p.key !== drag!.a.key);
		const stack = host.classList.contains('col');
		const cell = el.closest<HTMLElement>('[data-key]');
		let prev: Picture | null = null;
		let next: Picture | null = null;
		let line: Line;
		if (cell && host.contains(cell)) {
			const t = list.find((p) => p.key === cell.dataset.key);
			if (!t) return drag.target; // over itself
			const r = cell.getBoundingClientRect();
			const i = list.indexOf(t);
			const before = stack ? y < r.top + r.height / 2 : x < r.left + r.width / 2;
			[prev, next] = before ? [list[i - 1] ?? null, t] : [t, list[i + 1] ?? null];
			line = stack
				? { left: r.left, top: before ? r.top : r.bottom, width: r.width, height: 0 }
				: { left: before ? r.left : r.right, top: r.top, width: 0, height: r.height };
		} else {
			prev = list.at(-1) ?? null;
			const last = prev && host.querySelector(`[data-key="${CSS.escape(prev.key)}"]`)?.getBoundingClientRect();
			const r = host.getBoundingClientRect();
			line = last
				? stack
					? { left: last.left, top: last.bottom, width: last.width, height: 0 }
					: { left: last.right, top: last.top, width: 0, height: last.height }
				: { left: r.left, top: r.top + 28, width: r.width, height: 0 };
		}
		// keep the line on screen at the page's edges
		line.left = Math.max(3, Math.min(line.left, innerWidth - 3 - line.width));
		const patch = placePatch(drag.a, group, prev, next);
		return { group, prev, next, line, patch, ...describe(drag.a, patch, group, prev, next) };
	}

	function startPress(e: PointerEvent, a: Picture, group: string) {
		if (e.button !== 0 || !(canDrag || (e.shiftKey && pictureEdits.editor && !selecting))) return;
		press = { a, group, x: e.clientX, y: e.clientY };
	}
	let scrollFrame = 0;
	function autoScroll() {
		scrollFrame = 0;
		if (!drag) return;
		const edge = 90;
		const dy = drag.y < edge ? -(edge - drag.y) : drag.y > innerHeight - edge ? drag.y - (innerHeight - edge) : 0;
		if (dy) {
			scrollBy(0, dy / 4);
			drag.target = dropAt(drag.x, drag.y);
			scrollFrame = requestAnimationFrame(autoScroll);
		}
	}
	/** The picture under the pointer, for a shift-drag copy. */
	function pictureAt(x: number, y: number): Picture | null {
		const k = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>('[data-key]')?.dataset.key;
		if (!k || k === drag?.a.key) return null;
		return hung.find((p) => p.key === k) ?? null;
	}
	function onwindowmove(e: PointerEvent) {
		if (drag?.copy) {
			drag.x = e.clientX;
			drag.y = e.clientY;
			drag.to = pictureAt(e.clientX, e.clientY);
			return;
		}
		if (drag) {
			drag.x = e.clientX;
			drag.y = e.clientY;
			drag.target = dropAt(e.clientX, e.clientY);
			if (!scrollFrame) scrollFrame = requestAnimationFrame(autoScroll);
			return;
		}
		if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 7) {
			const copy = e.shiftKey && pictureEdits.editor;
			if (!copy && !canDrag) return void (press = null);
			drag = { a: press.a, group: press.group, x: e.clientX, y: e.clientY, target: null, copy, to: null };
			press = null;
			getSelection()?.removeAllRanges();
		}
	}
	function onwindowup() {
		press = null;
		if (!drag) return;
		const d = drag;
		drag = null;
		dragged = true;
		setTimeout(() => (dragged = false), 0);
		if (d.copy) {
			if (d.to) copyLayers(d.a, d.to);
			return;
		}
		const t = d.target;
		if (!t) return;
		const done = change(d.a, t.patch, `${titleOf(d.a)} → ${t.where}`);
		if (done.length) flash(d.a.key);
	}
	function cancelDrag() {
		press = null;
		drag = null;
	}
	function flash(key: string) {
		landed = key;
		setTimeout(() => landed === key && (landed = null), 1600);
	}
	/** Bring a picture that just moved into view, once it has slid to its new place. */
	async function bringIntoView(key: string) {
		const i = shown.findIndex((p) => p.key === key);
		if (i >= limit) limit = i + STRETCH;
		await tick();
		await new Promise((r) => setTimeout(r, 480));
		const el = document.querySelector(`[data-key="${CSS.escape(key)}"]`);
		el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
		flash(key);
	}

	/*
	 * A note in words: right-click a picture, "Tell it more", and write what is true of it
	 * ("this is 660, and it is Gyebek, not Kim Yushin"). A model turns the note into new labels,
	 * a year and a place; they are laid over the picture as one undoable step, and the wall moves it.
	 */
	let ask = $state<{
		a: Picture;
		/** `note`: a note in words for the model. `title`: the title typed by hand, kept as it is. */
		mode: 'note' | 'title';
		x: number;
		y: number;
		text: string;
		/** In `title` mode: the Korean title (`ko`), beside the title. */
		koText: string;
		busy: boolean;
		error: string;
	} | null>(null);
	let askEl = $state<HTMLTextAreaElement | HTMLInputElement | null>(null);
	function openAsk(a: Picture, mode: 'note' | 'title' = 'note') {
		const at = menu ?? { x: innerWidth / 2 - 180, y: innerHeight / 3 };
		armed = true;
		menu = null;
		const w = Math.min(380, innerWidth - 16);
		ask = {
			a,
			mode,
			x: Math.max(8, Math.min(at.x - 40, innerWidth - w - 8)),
			y: Math.max(8, Math.min(at.y, innerHeight - 260)),
			text: mode === 'title' ? (ko ? (a.ko ?? '') : a.title) : '',
			koText: mode === 'title' ? (ko ? a.title : (a.ko ?? '')) : '',
			busy: false,
			error: ''
		};
		void tick().then(() => {
			askEl?.focus();
			if (mode === 'title') askEl?.select();
		});
	}
	/**
	 * Titles typed by hand: the title and the Korean title (`ko`, the same field the Korean titles page
	 * writes), saved as one step. In the Korean page the first box is the Korean title. An empty box
	 * puts back the one the picture came with.
	 */
	function sendTitle() {
		if (!ask || ask.mode !== 'title') return;
		const a = ask.a;
		const base = baseOf.get(a.ek) as { title?: string; ko?: string } | undefined;
		const clean = (t: string) => t.trim().replace(/\s+/g, ' ').slice(0, 300);
		const typedTitle = clean(ko ? ask.koText : ask.text);
		const typedKo = clean(ko ? ask.text : ask.koText);
		ask = null;
		const patch: { title?: string; ko?: string | null } = {};
		if (typedTitle !== a.title) patch.title = typedTitle || (base?.title ?? a.title);
		if (typedKo !== (a.ko ?? '')) patch.ko = typedKo || (base?.ko ?? null);
		if (!Object.keys(patch).length) return;
		const done = change(a, patch, ko ? '제목' : 'Title');
		const shown = ko ? (patch.ko ?? patch.title) : (patch.title ?? patch.ko);
		if (done.length) say(ko ? `제목을 바꿨다: ${shown ?? a.title}` : `Renamed: ${shown ?? a.title}`, () => undoStep());
	}
	const currentOf = (a: Picture) => ({
		title: a.title,
		subject: a.subject,
		year: a.year,
		era: a.era,
		sub: a.sub,
		episode: a.episode,
		people: peopleOf(a),
		nations: a.nations,
		themes: a.themes,
		kind: a.kind,
		source: sourceLabel(a)
	});
	async function sendAsk() {
		if (!ask || ask.busy || !ask.text.trim()) return;
		ask.busy = true;
		ask.error = '';
		const a = ask.a;
		const text = ask.text.trim();
		try {
			const { edit, summary } = await noteToEdit(text, currentOf(a));
			const done = change(a, edit, summary || (ko ? '메모' : 'Note'));
			ask = null;
			say(summary || (ko ? '고쳤다.' : 'Updated.'), done.length ? () => ((note = null), undoStep()) : undefined);
			if (done.length) await bringIntoView(a.key);
		} catch (err) {
			if (ask) {
				ask.busy = false;
				ask.error = err instanceof Error ? err.message : String(err);
			}
		}
	}
	function askKey(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			e.preventDefault();
			if (!ask?.busy) ask = null;
		} else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
			e.preventDefault();
			if (ask?.mode === 'title') sendTitle();
			else void sendAsk();
		}
	}

	/* Anyone with ?edit=true may edit the wall (no key since 2026-12-18); in dev, always. */
	$effect(() => {
		pictureEdits.editor = dev || editUi.enabled;
	});

	function step(by: number) {
		if (!open) return;
		const i = shown.indexOf(open);
		open = shown[(i + by + shown.length) % shown.length];
	}

	/* ---- the floating dock: steps back while scrolling down, returns on scroll up or near the bottom ---- */
	let dockAway = $state(false);
	let lastY = 0;
	/** The group on screen, read off the hidden headings: its name (a link for an episode) and its label section. */
	let where = $state<{ label: string; href?: string; sub?: string }>({ label: '' });
	let whereRaf = 0;
	function readWhere() {
		whereRaf = 0;
		const line = innerHeight * 0.35;
		let label = '';
		let href: string | undefined;
		let sub: string | undefined;
		let subTop = -Infinity;
		let labelTop = -Infinity;
		for (const h of document.querySelectorAll<HTMLElement>('main.concept [data-where], main.concept [data-where-sub]')) {
			const top = h.getBoundingClientRect().top;
			if (top > line) break;
			if (h.dataset.where != null) {
				label = h.dataset.where;
				href = h.dataset.href;
				labelTop = top;
			} else {
				sub = h.dataset.whereSub;
				subTop = top;
			}
		}
		// a label section belongs to the group above it only
		if (subTop < labelTop) sub = undefined;
		if (!label && sub) [label, sub] = [sub, undefined];
		if (label !== where.label || href !== where.href || sub !== where.sub) where = { label, href, sub };
	}
	function onscrollDock() {
		const y = window.scrollY;
		const open = document.querySelector('.dock details[open]');
		if (!open && !document.querySelector('.dock')?.contains(document.activeElement)) {
			if (y > lastY + 6 && y > 160) dockAway = true;
			else if (y < lastY - 6) dockAway = false;
		}
		if (Math.abs(y - lastY) > 6) lastY = y;
		if (!whereRaf) whereRaf = requestAnimationFrame(readWhere);
	}
	function nearBottom(e: PointerEvent) {
		if (dockAway && e.pointerType === 'mouse' && e.clientY > innerHeight - 90) dockAway = false;
	}
	$effect(() => {
		// read the caption again whenever the wall is laid out anew
		void [order, tab, labelsOn, shown.length, ko];
		const id = requestAnimationFrame(readWhere);
		return () => cancelAnimationFrame(id);
	});

	/** The opened clip's player, which takes its keys first (Space, K, J, L, M, F…). */
	let player = $state<ClipPlayer | null>(null);

	function onkeydown(e: KeyboardEvent) {
		if (open?.video && player?.handleKey(e)) return;
		if (e.key === 'ArrowRight') step(1);
		else if (e.key === 'ArrowLeft') step(-1);
	}
</script>

<svelte:window
	onclick={outside}
	onpointerup={() => (onup(), onwindowup())}
	onpointercancel={() => (onup(), cancelDrag())}
	onpointermove={(e) => (onwindowmove(e), nearBottom(e))}
	onscroll={onscrollDock}
	onkeydown={(e) => (drag && e.key === 'Escape' ? cancelDrag() : onwindowkey(e))}
	bind:scrollY
	bind:innerHeight={viewH}
/>

<svelte:head>
	<title>{ko ? '그림' : 'Images'}{tab === 'concept' ? (ko ? ' · 콘셉트' : ' · Concept') : tab === 'kings' ? (ko ? ' · 여호와의 나라' : ' · Kingdom of the Lord') : ''} · King for All</title>
	<meta
		name="description"
		content={ko
			? '연대기의 모든 장면과, 미드저니로 그린 콘셉트 아트.'
			: 'Every still in the chronicle, and the concept art made in Midjourney.'}
	/>
</svelte:head>

{#snippet tile(a: Picture, group: string)}
	{@const src = pictureSrc(a)}
		<button
			type="button"
			class="tile"
			class:leaving={leaving === a.key}
			class:picked={menu?.art === a || selected.has(a.key)}
			class:lifted={drag?.a.key === a.key}
			class:copyto={!!drag?.copy && drag.to?.key === a.key}
			class:landed={landed === a.key}
			class:grab={canDrag}
			style:--tone={a.still?.tone}
			onclick={(e) => show(a, e.currentTarget)}
			oncontextmenu={(e) => oncontext(e, a)}
			ondragstart={(e) => e.preventDefault()}
			onpointerdown={(e) => ondown(e, a, group)}
			onpointerenter={(e) => clipIn(e, a)}
			onpointerleave={() => clipOut(a)}
			onpointermove={onmove}
			onpointerup={onup}
			onpointercancel={onup}
		>
			{#if a.still && !blocked.has(a.key)}
				<img
					{...storyImg(a.still.src, { kind: 'thumb', alt: titleOf(a), sizes: TILE_SIZES, widths: [256, 384, 640] })}
					{...raw.has(a.key) || currentLevel() === 'low' ? {} : wallImg(a.still.src, TILE_SIZES)}
					style:aspect-ratio={a.ratio}
					onerror={() => fellBack(a.key)}
				/>
			{:else if src && !blocked.has(a.key)}
				<img
					{...raw.has(a.key) ? { src } : wallImg(src, TILE_SIZES)}
					alt={titleOf(a)}
					loading="lazy"
					decoding="async"
					style:aspect-ratio={a.ratio}
					onerror={() => fellBack(a.key)}
				/>
			{:else}
				<span class="missing" style:aspect-ratio={a.ratio ?? 0.8}>
					{#if a.url && !a.file && !a.local}<span class="missing-note">Not saved yet: Midjourney blocks its images off its own site</span>{/if}
				</span>
			{/if}
			{#if a.video}<span class="clip-watch" use:nearScreen={a.key}></span>{/if}
			{#if clipPlays(a)}
				<!-- svelte-ignore a11y_media_has_caption -->
				<video class="clip" src={conceptVideo(a)} autoplay muted loop playsinline aria-hidden="true"></video>
			{/if}
			{#if a.video}<span class="has-clip material-symbols-outlined" class:playing={clipPlays(a)} aria-label={ko ? '움직이는 그림' : 'Has a clip'}
					>play_circle</span
				>{/if}
			{#each shownLayers(a) as l, i (i)}<span
					class="layer"
					style:background-color={l.color}
					style:opacity={l.opacity / 100}
					style:mix-blend-mode={l.blend}
					aria-hidden="true"
				></span>{/each}
			<span class="cap">
				<span class="title"
					>{titleOf(a)}{#if renamed(a)}<span
							class="renamed material-symbols-outlined"
							title={ko ? '손으로 바꾼 제목' : 'Renamed by hand'}
							aria-label={ko ? '손으로 바꾼 제목' : 'Renamed by hand'}>edit</span
						>{/if}</span
				>
				<span class="meta">
					{#if order !== 'added' && a.year != null}<span class="when">{yearLabel(a.year)}</span>{/if}
					<span class="src">{sourceLabel(a, ko)}</span>
					{#if a.grade}
						<span class="pips" class:pop={just === a.key} role="img" aria-label={ko ? `별 ${a.grade}개` : `${a.grade} of 5 stars`}>
							{#each GRADES as n (n)}<i class:on={n <= a.grade}>★</i>{/each}
						</span>
					{/if}
				</span>
			</span>
			{#if a.still && isStarred(a.still.starKey)}<span class="star" aria-label={ko ? '별표' : 'Starred'}>★</span>{/if}
			{#if selecting && a.still}<span class="check" class:on={selected.has(a.key)} class:locked={!canPick(a)} aria-hidden="true"></span>{/if}
			{#if animating && a.source === 'concept'}<span class="check anim" class:on={animIds.includes(a.id)} aria-hidden="true"
					>{#if animIds.includes(a.id)}{animIds.indexOf(a.id) === 0 ? (ko ? '시' : 'S') : ko ? '끝' : 'E'}{/if}</span
				>{/if}
		</button>
{/snippet}

{#snippet wall(items: Picture[], group: string, onlayout?: (tops: number[], node: HTMLElement) => void)}
	{#if labelsOn}
		<!-- Labels on: the wall breaks into sections, each headed by its labels, each its own masonry. -->
		{#each sectionsOf(items) as sec (sec.key)}
			<h3 class="label-head sr-only" data-where-sub={sec.label}>{sec.label} <span class="n">{sec.items.length}</span></h3>
			<ul class="grid" data-group={group} use:masonry={{}}>
				{#each sec.items as a (a.key)}
					<li data-ratio={a.ratio ?? 0.8} data-key={a.key}>
						{@render tile(a, group)}
					</li>
				{/each}
			</ul>
		{/each}
	{:else}
		<ul class="grid" data-group={group} use:masonry={{ onlayout }}>
			{#each items as a (a.key)}
				<li data-ratio={a.ratio ?? 0.8} data-key={a.key}>
					{@render tile(a, group)}
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

<main class="concept">
	<header class="sr-only">
		<h1>{ko ? '그림' : 'Images'}</h1>
		<p>
			{#if tab === 'kings'}
				{ko
					? '새 이야기 「여호와의 나라」: 열왕기를 따라 솔로몬부터 바벨론 포로까지, 창조와 창세기, 출애굽, 사사 시대까지 거슬러 오르는 회상과 함께. 중요한 순간들을 그린 장면이다.'
					: 'A new series, Kingdom of the Lord: 1 and 2 Kings, from Solomon to the exile in Babylon, with flashbacks back through Creation, Genesis, Exodus and the Judges. Its key moments, in the order they happened.'}
			{:else if tab === 'concept'}
				{ko
					? '하늘과 땅이 열린 날부터 북쪽 굴의 마지막 밤까지, 일어난 순서대로. 정식 그림이 아니라 미드저니로 그린 밑그림이다.'
					: 'From the opening of heaven and earth to the last night in a northern cave, in the order it happened. These are studies made in Midjourney, not the story’s finished stills.'}
			{:else}
				{ko
					? '연대기의 모든 장면, 일어난 순서대로. 그림을 누르면 그 회차로 갈 수 있다.'
					: 'Every still in the chronicle, in the order it happened. Open one to go to its episode.'}
			{/if}
		</p>
	</header>

	{#if tabCount.stills || tabCount.concept || tab === 'kings'}
		<!-- The controls float over the wall in one glass pill: the tabs, search and View, which holds
		     the rest. It steps back while scrolling down and returns on scroll up or near the bottom edge. -->
		<div class="dock" class:away={dockAway} role="toolbar" aria-label={ko ? '그림 도구' : 'Picture tools'} tabindex="-1" onfocusin={() => (dockAway = false)} onpointerenter={() => (dockAway = false)}>
			{#if where.label}
				<p class="where">
					{#if where.href}<a href={where.href}>{where.label}</a>{:else}<span>{where.label}</span>{/if}
					{#if where.sub}<span class="where-sub">{where.sub}</span>{/if}
				</p>
			{/if}
			<div class="bar">
				<div class="kinds" role="tablist" aria-label={ko ? '그림 갈래' : 'Kinds of picture'}>
					<button type="button" role="tab" aria-selected={tab === 'stills'} onclick={() => setTab('stills')}>
						{ko ? '장면' : 'Stills'} <span class="n">{tabCount.stills}</span>
					</button>
					<button type="button" role="tab" aria-selected={tab === 'concept'} onclick={() => setTab('concept')}>
						{ko ? '콘셉트' : 'Concept'} <span class="n">{tabCount.concept}</span>
					</button>
					<button type="button" role="tab" aria-selected={tab === 'kings'} onclick={() => setTab('kings')}>
						<span class="long">{ko ? '여호와의 나라' : 'Kingdom of the Lord'}</span><span class="short">{ko ? '여호와' : 'Kingdom'}</span>
						<span class="n">{tabCount.kings}</span>
					</button>
				</div>

				<label class="search" class:filled={!!query}>
					<span class="material-symbols-outlined" aria-hidden="true">search</span>
					<input type="search" placeholder={ko ? '찾기' : 'Search'} aria-label={ko ? '그림 찾기' : 'Search pictures'} bind:value={query} />
				</label>

				{#if pictureEdits.editor}
					<div class="history" role="group" aria-label={ko ? '되돌리기' : 'History'}>
						<button
							type="button"
							class="icon-btn"
							disabled={!pictureEdits.past.length}
							title={pictureEdits.past.length ? `${ko ? '되돌리기' : 'Undo'}: ${pictureEdits.past.at(-1)?.label} (⌘Z)` : ko ? '되돌릴 것이 없다' : 'Nothing to undo'}
							aria-label={ko ? '되돌리기' : 'Undo'}
							onclick={undoStep}
						>
							<span class="material-symbols-outlined" aria-hidden="true">undo</span>
						</button>
						<button
							type="button"
							class="icon-btn"
							disabled={!pictureEdits.future.length}
							title={pictureEdits.future.length ? `${ko ? '다시 하기' : 'Redo'}: ${pictureEdits.future.at(-1)?.label} (⇧⌘Z)` : ko ? '다시 할 것이 없다' : 'Nothing to redo'}
							aria-label={ko ? '다시 하기' : 'Redo'}
							onclick={redoStep}
						>
							<span class="material-symbols-outlined" aria-hidden="true">redo</span>
						</button>
						<span
							class="saved"
							class:busy={pictureEdits.saving || pictureEdits.pending}
							class:bad={!!pictureEdits.error || !pictureEdits.canSave}
							title={pictureEdits.error || (!pictureEdits.canSave ? 'This server cannot save yet. Your edits are kept in this browser and sent once it can.' : '')}
						>
							{#if !pictureEdits.canSave}
								{pictureEdits.pending
									? ko
										? `이 브라우저에 ${pictureEdits.pending}개 보관`
										: `${pictureEdits.pending} kept in this browser`
									: ko
										? '저장 안 됨'
										: 'Not saving'}
							{:else if pictureEdits.error}
								{ko ? '저장 실패, 다시 시도' : 'Save failed, retrying'}
							{:else if pictureEdits.saving || pictureEdits.pending}
								{ko ? '저장 중' : 'Saving'}
							{:else if pictureEdits.past.length}
								{ko ? '저장됨' : 'Saved'}
							{/if}
						</span>
					</div>
				{/if}


				<details class="pop view">
					<summary class:on={filtersOn || labelsOn} aria-label={ko ? '보기와 거르기' : 'View and filter'}>
						<span class="material-symbols-outlined" aria-hidden="true">tune</span>
						<span class="view-word">{ko ? '보기' : 'View'}</span>
						{#if filtersOn + labelsOn}<b>{filtersOn + labelsOn}</b>{/if}
					</summary>
					<div class="panel">
						<section>
							<h2 class="panel-head">{ko ? '정렬' : 'Order'}</h2>
							<div class="panel-row">
				<label class="field">
					<span>{ko ? '정렬' : 'Order'}</span>
					<select bind:value={order} aria-label={ko ? '정렬' : 'Order'}>
						{#each ORDERS as o (o.id)}
							<option value={o.id}>{ko ? o.ko : o.en}</option>
						{/each}
					</select>
				</label>

				{#if order === 'nation'}
					<div class="seg" role="group" aria-label={ko ? '나라별 배치' : 'Nation layout'}>
						<button type="button" aria-pressed={layout === 'groups'} onclick={() => ((layout = 'groups'), remember())}>
							{ko ? '묶음' : 'Groups'}
						</button>
						<button type="button" aria-pressed={layout === 'columns'} onclick={() => ((layout = 'columns'), remember())}>
							{ko ? '세로단' : 'Columns'}
						</button>
					</div>
				{/if}

							</div>
						</section>
						<section class="filters">
							<h2 class="panel-head">{ko ? '거르기' : 'Filter'}</h2>
						<label>
							<span>{tab !== 'stills' ? (ko ? '모델' : 'Model') : ko ? '출처' : 'Source'}</span>
							<select bind:value={source} class:on={source}>
								<option value="">{tab !== 'stills' ? (ko ? '모든 모델' : 'Any model') : ko ? '이야기에 쓴 장면' : 'In the story'}</option>
								{#each sources as x (x.id)}
									<option value={x.id}>{x.label} · {x.count}</option>
								{/each}
							</select>
						</label>
						{#if tab !== 'stills'}
							<label>
								<span>{ko ? '갈래' : 'Kind'}</span>
								<select bind:value={kind} class:on={kind}>
									<option value="">{ko ? '인물과 장면' : 'Characters and scenes'}</option>
									{#each CONCEPT_KINDS as k (k.id)}
										<option value={k.id}>{ko ? k.ko : k.en} · {countOf(k.id)}</option>
									{/each}
								</select>
							</label>
						{/if}
						<label>
							<span>{ko ? '시대' : 'Period'}</span>
							<select bind:value={period} class:on={period}>
								<option value="">{ko ? '모든 시대' : 'Any period'}</option>
								{#each CONCEPT_PERIODS as p (p.id)}
									{@const n = hung.filter((a) => conceptPeriod(a) === p.id).length}
									{#if n}<option value={p.id}>{ko ? p.ko : p.en} · {n}</option>{/if}
								{/each}
							</select>
						</label>
						<label hidden={tab !== 'concept'}>
							<span>{ko ? '주제' : 'Theme'}</span>
							<select bind:value={theme} class:on={theme}>
								<option value="">{ko ? '모든 주제' : 'Any theme'}</option>
								{#each CONCEPT_THEMES as t (t.id)}
									<option value={t.id}>{ko ? t.ko : t.en} · {tagCount('themes', t.id)}</option>
								{/each}
							</select>
						</label>
						<label hidden={tab !== 'concept'}>
							<span>{ko ? '화풍' : 'Style'}</span>
							<select bind:value={style} class:on={style}>
								<option value="">{ko ? '모든 화풍' : 'Any style'}</option>
								{#each CONCEPT_STYLES as t (t.id)}
									<option value={t.id}>{ko ? t.ko : t.en} · {tagCount('styles', t.id)}</option>
								{/each}
							</select>
						</label>
						<label>
							<span>{ko ? '나라' : 'Nation'}</span>
							<select bind:value={nation} class:on={nation}>
								<option value="">{ko ? '모든 나라' : 'Any nation'}</option>
								{#each CONCEPT_NATIONS as t (t.id)}
									{#if tagCount('nations', t.id)}
										<option value={t.id}>{ko ? t.ko : t.en} · {tagCount('nations', t.id)}</option>
									{/if}
								{/each}
							</select>
						</label>
						<label>
							<span>{ko ? '인물' : 'Character'}</span>
							<select bind:value={who} class:on={who}>
								<option value="">{ko ? '모든 인물' : 'Any character'}</option>
								{#each cast as c (c.id)}
									<option value={c.id}>{nameOf(c.id)} · {c.count}</option>
								{/each}
							</select>
						</label>
						<label>
							<span>{ko ? '제목' : 'Title'}</span>
							<select bind:value={titled} class:on={titled}>
								<option value="">{ko ? '모든 제목' : 'Any title'}</option>
								<option value="renamed">{ko ? '손으로 바꾼 제목' : 'Renamed by hand'} · {hung.filter(renamed).length}</option>
							</select>
						</label>
						{#if filtersOn}
							<button
								type="button"
								class="clear"
								onclick={() => ((theme = ''), (style = ''), (nation = ''), (who = ''), (period = ''), (source = ''), (kind = ''), (titled = ''))}
							>
								{ko ? '모두 지우기' : 'Clear all'} <span class="n">{picked.length}</span>
							</button>
						{/if}
						</section>
						<section>
							<h2 class="panel-head">{ko ? '보이기' : 'Show'}</h2>
							<div class="panel-row">
				<button
					type="button"
					class="tool-btn"
					class:on={showEdits}
					aria-pressed={showEdits}
					title={ko ? '색 레이어 보이기/숨기기' : 'Show or hide the colour layers'}
					onclick={toggleEdits}
				>
					{ko ? '편집' : 'Edits'}{showEdits ? '' : ko ? ' 숨김' : ' hidden'}
				</button>

				{#if tab === 'concept'}
					<button
						type="button"
						class="tool-btn"
						class:on={loopClips}
						aria-pressed={loopClips}
						title={ko ? '영상이 있는 그림을 늘 움직이게 한다 (끄면 마우스를 올릴 때만)' : 'Play every clip in a loop (off: only under the mouse)'}
						onclick={toggleLoopClips}
					>
						{ko ? '애니메이션' : 'Animation'}{loopClips ? '' : ko ? ' 꺼짐' : ' off'}
					</button>
				{/if}

							</div>
						</section>
						<section>
							<h2 class="panel-head">{ko ? '이름표' : 'Labels'}</h2>
						{#each LABEL_KEYS as k (k.id)}
							<label class="opt">
								<input type="checkbox" bind:checked={labels[k.id]} onchange={remember} />
								<span class="what">{ko ? k.ko : k.en}<small>{ko ? k.hintKo : k.hint}</small></span>
							</label>
						{/each}
						</section>
						{#if (tab === 'concept' && pictureEdits.editor) || (dev && tab === 'concept') || (editUi.enabled && tab === 'stills')}
							<section>
								<h2 class="panel-head">{ko ? '편집' : 'Editing'}</h2>
								<div class="panel-row">
									{#if tab === 'concept' && pictureEdits.editor}
										<a class="tool-btn" href={`${resolve('/images/korean-titles')}${editUi.enabled ? '?edit=true' : ''}`}
											><span class="material-symbols-outlined" aria-hidden="true">translate</span>{ko ? '한글 제목 쓰기' : 'Korean titles'}</a
										>
									{/if}
				{#if dev && tab === 'concept'}
					<button
						type="button"
						class="tool-btn"
						class:on={animating}
						aria-pressed={animating}
						title={ko ? '클링 영상의 시작 프레임을 고른다 (두 장이면 시작과 끝)' : 'Pick a Kling start frame (two for start and end)'}
						onclick={toggleAnimate}
					>
						{animating ? (ko ? '끝' : 'Done') : ko ? '움직이기' : 'Animate'}
					</button>
					{#if animating}
						<button type="button" class="tool-btn" disabled={!animIds.length} onclick={() => (klingOpen = true)}>
							{ko ? '클링 꾸러미' : 'Kling packet'}{animIds.length ? ` ${animIds.length}` : ''}
						</button>
					{/if}
				{/if}

				{#if editUi.enabled && tab === 'stills'}
					<button type="button" class="tool-btn" class:on={selecting} aria-pressed={selecting} onclick={toggleSelectMode}>
						{selecting ? (ko ? '끝' : 'Done') : ko ? '고르기' : 'Select'}
					</button>
					{#if selecting}
						<button type="button" class="tool-btn danger" disabled={!chosen.length || deleting} onclick={() => chosen.length && (confirmOpen = true)}>
							{ko ? '지우기' : 'Delete'}{chosen.length ? ` ${chosen.length}` : ''}
						</button>
					{/if}
				{/if}
								</div>
							</section>
						{/if}
					</div>
				</details>
			</div>
		</div>
	{/if}

	{#if !hung.length}
		<section class="empty">
			<p>
				{#if tab === 'kings'}
					{ko ? '「여호와의 나라」의 장면을 그리는 중이다. 곧 여기 걸린다.' : 'The stills for Kingdom of the Lord are being painted. They will hang here soon.'}
				{:else}
					{ko ? '아직 걸린 그림이 없다. 고른 그림이 곧 여기 걸린다.' : 'Nothing is hung here yet. The starred pieces are on their way.'}
				{/if}
			</p>
			<div class="ghosts" aria-hidden="true">
				{#each [1.25, 0.8, 1, 0.7] as r, i (i)}
					<span style:aspect-ratio={1 / r}></span>
				{/each}
			</div>
		</section>
	{:else if !shown.length}
		<p class="none">{ko ? '이 갈래에는 아직 그림이 없다.' : 'Nothing under this heading yet.'}</p>
	{:else if order === 'time'}
		{@render wall(shown.slice(0, limit), 'all', (t, node) => {
			tops = t;
			gridEl = node;
		})}
	{:else if order === 'nation' && layout === 'columns'}
		{#each blocks as b (b.key)}
			<h2 class="ep sr-only" data-where={b.label}>{b.label} {#if b.span}<span class="ep-year">{b.span}</span>{/if}</h2>
			{#if b.cols.length}
				<div class="cols" style:--n={b.cols.length}>
					{#each b.cols as c (c.id)}
						<section class="col" class:bare={!c.items.length} data-group={`${b.key}/${c.id}`}>
							<h3>{c.label} <span class="n">{c.items.length}</span></h3>
							{#each c.items as a (a.key)}
								<div class="cell" data-key={a.key} style:aspect-ratio={a.ratio ?? 0.8} animate:flip={{ duration: 420 }}>
									{@render tile(a, `${b.key}/${c.id}`)}
								</div>
							{/each}
						</section>
					{/each}
				</div>
			{/if}
			{#if b.loose.length}
				{#if b.cols.length}<h3 class="loose">{ko ? '나라가 정해지지 않은 그림' : 'No nation named'}</h3>{/if}
				{@render wall(b.loose, `${b.key}/loose`)}
			{/if}
		{/each}
	{:else if order === 'theme' || order === 'nation' || order === 'person'}
		{#each budget(tagged) as g (g.key)}
			<h2 class="ep sr-only" data-where={g.label}>{g.label} <span class="ep-year">{g.items.length}</span></h2>
			{@render wall(g.items, g.key)}
		{/each}
	{:else}
		{#each budget(groups) as g (g.key)}
			{#if order === 'episode'}
				<h2
					class="ep sr-only"
					data-where={g.ep ? (ko && g.ep.ko ? g.ep.ko : g.ep.title) : ko ? '회차 미정' : 'No episode yet'}
					data-href={g.ep ? `${resolve(READ_PATH)}?${EP_QUERY}=${g.ep.slug}` : undefined}
				>
					{#if g.ep}
						{ko && g.ep.ko ? g.ep.ko : g.ep.title}
						<span class="ep-year">{g.ep.year}</span>
					{:else}
						{ko ? '회차 미정' : 'No episode yet'}
					{/if}
				</h2>
			{/if}
			{@render wall(g.items, order === 'episode' ? g.key : 'all')}
		{/each}
	{/if}

	{#if limit < total}
		{#key limit}<div class="more" aria-hidden="true" {@attach more}></div>{/key}
	{/if}

	{#if tab === 'concept' && order === 'time' && !labelsOn}
		<YearFlow year={yearHere} {ko} rail={railHeight} />
	{/if}
	{#if order === 'time' && marks.length > 1 && !labelsOn}
		<nav class="ages" aria-label={ko ? '시대' : 'Ages'}>
			{#each marks as m (m.key)}
				<div class="stop" class:on={here.era === m.key}>
					<button type="button" class="mark" onclick={() => goTo(m.key)} aria-current={here.era === m.key ? 'true' : undefined}>
						<span class="name">{m.label}</span>
						<span class="dash"></span>
					</button>
					{#if here.era === m.key}
						{#each m.subs as x (x.key)}
							<button type="button" class="mark small" class:on={here.sub === x.key} onclick={() => goTo(x.key)}>
								<span class="name">{x.label}</span>
								<span class="dash"></span>
							</button>
						{/each}
					{/if}
				</div>
			{/each}
		</nav>
	{/if}
	{#if klingOpen && animIds.length}
		<KlingPanel ids={animIds} {ko} onclose={() => (klingOpen = false)} />
	{/if}
	{#if klingFrom}
		<KlingPanel ids={[klingFrom]} {ko} onclose={() => (klingFrom = null)} />
	{/if}
</main>

{#if menu}
	{@const a = menu.art}
	<div class="scrim" role="presentation" onpointerdown={closeMenu} oncontextmenu={(e) => (e.preventDefault(), closeMenu())}></div>
	<div
		class="menu"
		role="menu"
		tabindex="-1"
		aria-label={ko ? '그림 메뉴' : 'Picture menu'}
		bind:this={menuEl}
		style:left="{menu.x}px"
		style:top="{menu.y}px"
		style:transform-origin="{menu.ox} {menu.oy}"
		onkeydown={menuKey}
	>
		<p class="menu-title">{titleOf(a)}</p>
		{#if pictureEdits.editor}
		<div class="grades" role="group" aria-label={ko ? '별점' : 'Stars'} onpointerleave={() => (hot = null)}>
			{#each GRADES as n (n)}
				<button
					type="button"
					role="menuitemradio"
					aria-checked={a.grade === n}
					aria-label={ko ? `별 ${n}개` : `${n} star${n === 1 ? '' : 's'}`}
					class:lit={n <= (hot ?? a.grade ?? 0)}
					style:--i={n}
					onpointerenter={() => (hot = n)}
					onfocus={() => (hot = n)}
					onclick={() => setGrade(a, n)}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.5l-5.9 3.2 1.3-6.6-4.9-4.6 6.6-.8z" /></svg>
				</button>
			{/each}
		</div>
		{#if a.grade}
			<button type="button" role="menuitem" class="row" onclick={() => setGrade(a, null)}>
				<span class="material-symbols-outlined" aria-hidden="true">backspace</span>
				{ko ? '별점 지우기' : 'Clear the stars'}
			</button>
		{/if}
		<button type="button" role="menuitem" class="row ai" onclick={() => openAsk(a)}>
			<span class="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
			{ko ? '이 그림에 대해 알려 주기' : 'Tell it more…'}
			<kbd>N</kbd>
		</button>
		<button type="button" role="menuitem" class="row" onclick={() => openAsk(a, 'title')}>
			<span class="material-symbols-outlined" aria-hidden="true">edit</span>
			{ko ? '제목 바꾸기' : 'Rename…'}
			<kbd>T</kbd>
		</button>
		{/if}
		<button type="button" role="menuitem" class="row" onclick={() => showPrompt(a)}>
			<span class="material-symbols-outlined" aria-hidden="true">notes</span>
			{ko ? '프롬프트 보기' : 'View the prompt'}
		</button>
		<button type="button" role="menuitem" class="row" onclick={() => copyPrompt(a)}>
			<span class="material-symbols-outlined" aria-hidden="true">content_copy</span>
			{ko ? '프롬프트 복사' : 'Copy the prompt'}
		</button>
		{#if canKling(a)}
			<button type="button" role="menuitem" class="row" onclick={() => startKling(a)}>
				<span class="material-symbols-outlined" aria-hidden="true">movie</span>
				{ko ? '이 그림으로 클링 영상 시작' : 'Start a Kling animation'}
			</button>
		{/if}
		{#if conceptJobLink(a)}
			<a role="menuitem" class="row" href={conceptJobLink(a)} target="_blank" rel="noopener" onclick={() => closeMenu()}>
				<span class="material-symbols-outlined" aria-hidden="true">open_in_new</span>
				{ko ? '미드저니에서 열기' : 'Open in Midjourney'}
			</a>
		{/if}
		{#if pictureSrc(a)}
			<button type="button" role="menuitem" class="row" onclick={() => (closeMenu(), download(a, 'image'))}>
				<span class="material-symbols-outlined" aria-hidden="true">download</span>
				{ko ? '그림 내려받기' : 'Download image'}
			</button>
		{/if}
		{#if a.video}
			<button type="button" role="menuitem" class="row" onclick={() => (closeMenu(), download(a, 'video'))}>
				<span class="material-symbols-outlined" aria-hidden="true">video_file</span>
				{ko ? '영상 내려받기' : 'Download video'}
			</button>
		{/if}
		{#if a.still?.episodeId}
			<a role="menuitem" class="row" href={`${resolve(READ_PATH)}?${EP_QUERY}=${a.still.episodeId}`} onclick={() => closeMenu()}>
				<span class="material-symbols-outlined" aria-hidden="true">menu_book</span>
				{ko ? '이 회차 읽기' : 'Read the episode'}
			</a>
		{/if}
		{#if a.still}
			<a role="menuitem" class="row" href={a.still.src.split('?')[0]} target="_blank" rel="noopener" onclick={() => closeMenu()}>
				<span class="material-symbols-outlined" aria-hidden="true">open_in_full</span>
				{ko ? '원본 크기로 열기' : 'Open full size'}
			</a>
			{#if editUi.enabled}
				{#if a.still.starKey}
					<button type="button" role="menuitem" class="row" onclick={() => starStill(a)}>
						<span class="material-symbols-outlined" aria-hidden="true">{isStarred(a.still.starKey) ? 'lock_open' : 'lock'}</span>
						{isStarred(a.still.starKey) ? (ko ? '별표 빼기' : 'Unstar the file') : ko ? '별표 (지우지 않게)' : 'Star the file (never delete)'}
					</button>
				{/if}
			{/if}
		{/if}
		{#if pictureEdits.editor}
			<button type="button" role="menuitem" class="row danger" onclick={() => remove(a)}>
				<span class="material-symbols-outlined" aria-hidden="true">delete</span>
				{ko ? '이 그림 내리기' : 'Remove from the page'}
			</button>
		{/if}
		{#if editUi.enabled && a.still && deleteItemOf(a) && !isStarred(a.still.starKey)}
			<button type="button" role="menuitem" class="row danger" onclick={() => deleteStill(a)}>
				<span class="material-symbols-outlined" aria-hidden="true">delete_forever</span>
				{ko ? '파일을 영구히 지우기' : 'Delete the file for good'}
			</button>
		{/if}
	</div>
{/if}

{#if ask}
	<div class="scrim" role="presentation" onpointerdown={() => !ask?.busy && (ask = null)}></div>
	<div
		class="ask"
		class:busy={ask.busy}
		style:left="{ask.x}px"
		style:top="{ask.y}px"
		role="dialog"
		aria-label={ask.mode === 'title' ? (ko ? '제목 바꾸기' : 'Rename') : ko ? '그림에 대해 알려 주기' : 'Tell it more'}
	>
		{#if ask.mode === 'title'}
		<div class="ask-inner">
			<p class="ask-head">
				<span class="material-symbols-outlined" aria-hidden="true">edit</span>
				<span class="ask-title">{ko ? '제목' : 'Title'}</span>
			</p>
			<input
				class="ask-line"
				bind:this={askEl}
				bind:value={ask.text}
				maxlength="300"
				placeholder={ko ? '비우면 원래 제목으로' : 'Leave empty for the title it came with'}
				onkeydown={askKey}
			/>
			<label class="ask-sub" for="ask-second">{ko ? 'English title' : '한국어 제목'}</label>
			<input
				id="ask-second"
				class="ask-line"
				lang={ko ? 'en' : 'ko'}
				bind:value={ask.koText}
				maxlength="300"
				placeholder={ko ? 'Leave empty for the title it came with' : '아직 없음 · 비우면 원래대로'}
				onkeydown={askKey}
			/>
			<div class="ask-foot">
				<span class="ask-hint">{ko ? 'Enter로 저장' : 'Enter to save · Esc to close'}</span>
				<button type="button" class="ask-go" onclick={sendTitle} aria-label={ko ? '저장' : 'Save'}>
					<span class="material-symbols-outlined" aria-hidden="true">check</span>
				</button>
			</div>
		</div>
		{:else}
		<div class="ask-inner">
			<p class="ask-head">
				<span class="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
				<span class="ask-title">{titleOf(ask.a)}</span>
			</p>
			<p class="ask-now">
				{ask.a.year != null ? yearLabel(ask.a.year) : ko ? '때 모름' : 'No year'} · {peopleOf(ask.a).map(nameOf).join(', ') || (ko ? '인물 없음' : 'No one named')}
			</p>
			<textarea
				bind:this={askEl}
				bind:value={ask.text}
				rows="3"
				disabled={ask.busy}
				placeholder={ko
					? '예: 사실 660년이고, 김유신이 아니라 계백이다'
					: 'e.g. This is actually 660, and it shows Gyebek, not Kim Yushin'}
				onkeydown={askKey}
			></textarea>
			{#if ask.error}<p class="ask-error" role="alert">{ask.error}</p>{/if}
			<div class="ask-foot">
				<span class="ask-hint">{ask.busy ? (ko ? '읽는 중' : 'Reading the note') : ko ? 'Enter로 보내기' : 'Enter to send · Esc to close'}</span>
				<button type="button" class="ask-go" disabled={ask.busy || !ask.text.trim()} onclick={sendAsk} aria-label={ko ? '보내기' : 'Send'}>
					<span class="material-symbols-outlined" aria-hidden="true">{ask.busy ? 'progress_activity' : 'arrow_upward'}</span>
				</button>
			</div>
		</div>
		{/if}
	</div>
{/if}

{#if drag}
	{@const t = drag.target}
	{#if t}
		<div
			class="drop-line"
			class:across={t.line.height === 0}
			style:left="{t.line.left}px"
			style:top="{t.line.top}px"
			style:width="{t.line.width || 0}px"
			style:height="{t.line.height || 0}px"
			aria-hidden="true"
		></div>
	{/if}
	<div class="drag-tag" style:left="{drag.x}px" style:top="{drag.y}px" aria-live="polite">
		{#if drag.a.still}
			<img {...storyImg(drag.a.still.src, { kind: 'thumb', alt: '', sizes: '96px', widths: [256] })} />
		{:else if pictureSrc(drag.a)}
			<img src={pictureSrc(drag.a)} alt="" />
		{/if}
		{#if drag.copy}
			<span class="dt-where">{ko ? '편집 복사' : 'Copy edits'}</span>
			<span class="dt-detail"
				>{drag.to ? (ko ? `‘${titleOf(drag.to)}’에` : `to ‘${titleOf(drag.to)}’`) : ko ? '그림 위로' : 'Over a picture to copy onto'}</span
			>
		{:else if t}
			<span class="dt-where">{t.where}</span>
			{#if t.detail}<span class="dt-detail">{t.detail}</span>{/if}
			{#if t.near}<span class="dt-near">{t.near}</span>{/if}
		{:else}
			<span class="dt-detail">{ko ? '놓을 곳 위로' : 'Over a place to drop it'}</span>
		{/if}
	</div>
{/if}

{#if note}
	<div class="note" role="status">
		{note.text}
		{#if note.undo}<button type="button" onclick={note.undo}>{ko ? '되돌리기' : 'Undo'}</button>{/if}
	</div>
{/if}

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog
	bind:this={dialog}
	class="viewer"
	class:editing={!!open && pictureEdits.editor}
	onclose={() => (open = null)}
	onclick={(e) => e.target === dialog && dialog?.close()}
	{onkeydown}
>
	{#if open}
		{@const src = pictureSrc(open)}
		<figure>
			{#snippet layers(at: Picture)}{#each shownLayers(at) as l, i (i)}<span
						class="layer"
						style:background-color={l.color}
						style:opacity={l.opacity / 100}
						style:mix-blend-mode={l.blend}
						aria-hidden="true"
					></span>{/each}{/snippet}
			{#if src && open.video}
				{@const at = open}
				{#key at.key}
					<ClipPlayer
						bind:this={player}
						src={conceptVideo(at) ?? ''}
						poster={src}
						label={titleOf(at)}
						{ko}
						ondownload={(kind) => download(at, kind)}>{@render layers(at)}</ClipPlayer
					>
				{/key}
			{:else if src}<span class="view-img"><img {src} alt={titleOf(open)} />{@render layers(open)}</span>{/if}
			<figcaption>
				<span class="title">{titleOf(open)}</span>
				{#if personOf(open)}
					<a class="subject" href={`${resolve('/wiki')}?${wikiIdQuery(open.person!)}`}>{personOf(open)}</a>
				{/if}
				<span class="made">{sourceLabel(open, ko)}</span>
				<button type="button" class="prompt-link" onclick={() => open && showPrompt(open)}>
					{ko ? '프롬프트' : 'Prompt'}
				</button>
				{#if src && !open.video}
					{@const at = open}
					<button type="button" class="prompt-link save-link" onclick={() => download(at, 'image')}>
						<span class="material-symbols-outlined" aria-hidden="true">download</span>{ko ? '내려받기' : 'Download'}
					</button>
				{/if}
			</figcaption>
		</figure>
		{#if pictureEdits.editor}
			{@const ls = layersOf(open)}
			{@const at = open}
			<LayersPanel
				layers={ls}
				{ko}
				{showEdits}
				names={BLEND_NAMES}
				ondraft={(next) => (layerDraft = next ? { ek: at.ek, layers: next } : null)}
				onkeep={(next, what) => keepLayers(at, next, what)}
				ontoggleedits={toggleEdits}
			/>
		{/if}
		<button type="button" class="close" aria-label={ko ? '닫기' : 'Close'} onclick={() => dialog?.close()}>
			<span class="material-symbols-outlined" aria-hidden="true">close</span>
		</button>
	{/if}
</dialog>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog
	bind:this={promptDialog}
	class="prompt-sheet"
	aria-label={ko ? '프롬프트' : 'Prompt'}
	onclose={() => (promptOf = null)}
	onclick={(e) => e.target === promptDialog && promptDialog?.close()}
>
	{#if promptOf}
		{@const a = promptOf.art}
		<header>
			<p class="eyebrow">{ko ? '프롬프트' : 'Prompt'} · {sourceLabel(a, ko)}</p>
			<h2>{titleOf(a)}</h2>
		</header>
		{#if promptOf.loading}
			<p class="prompt-none">…</p>
		{:else if promptParts}
			{@const mj = promptOf.mj}
			<p class="mj-version">
				<span>{a.model ?? 'Midjourney'}</span>
				{#if mj?.kind}<span>{(MJ_KIND[mj.kind] ?? [mj.kind, mj.kind])[ko ? 1 : 0]}</span>{/if}
				{#if mj?.made}<span>{mj.made}</span>{/if}
			</p>
			{#snippet refRow(label: string, images: MjImage[], weight?: string)}
				<div class="mj-refs">
					<p class="mj-label">{label}{#if weight}<span class="mj-w">{weight}</span>{/if}</p>
					<div class="mj-thumbs">
						{#each images as im (im.url)}
							{@const src = refSrc(im)}
							{@const on = wallPictureOf(im.code ? promptOf?.refs?.[im.code]?.job : undefined)}
							<a class="mj-thumb" href={im.url} target="_blank" rel="noopener" title={on ? titleOf(on) : im.url}>
								{#if src}<img {src} alt="" loading="lazy" />{:else}<span class="mj-missing">{ko ? '그림 없음' : 'no copy'}</span>{/if}
								{#if im.weight}<span class="mj-wt">::{im.weight}</span>{/if}
								{#if on}<span class="mj-on">{titleOf(on)}</span>{/if}
							</a>
						{/each}
					</div>
				</div>
			{/snippet}
			{#if promptParts.images.length}
				{@render refRow(ko ? '이미지 프롬프트' : 'Image prompts', promptParts.images, promptParts.params.find((x) => x.name === 'iw')?.value)}
			{/if}
			{#each promptParts.params.filter((x) => x.images.length) as prm (prm.name)}
				{@const w = { sref: 'sw', oref: 'ow', cref: 'cw' }[prm.name]}
				{@render refRow(
					(MJ_REF_LABEL[prm.name] ?? ['--' + prm.name, '--' + prm.name])[ko ? 1 : 0],
					prm.images,
					w ? promptParts.params.find((x) => x.name === w)?.value : undefined
				)}
			{/each}
			<p class="prompt-text">{promptParts.text}</p>
			<dl class="mj-params">
				{#each promptParts.params.filter((x) => !x.images.length || x.value) as prm, i (i)}
					<dt>--{prm.name}</dt>
					<dd class:long={prm.value.length > 40}>{prm.value || '✓'}</dd>
				{/each}
			</dl>
			{#if clipParts}
				<p class="mj-label mj-cliphead">{ko ? '영상 프롬프트' : 'Clip prompt'}</p>
				<p class="prompt-text">{clipParts.text}</p>
				<dl class="mj-params">
					{#each clipParts.params as prm, i (i)}
						<dt>--{prm.name}</dt>
						<dd>{prm.value || '✓'}</dd>
					{/each}
				</dl>
			{:else if a.video && mj?.clipNote}
				<p class="prompt-none">{ko ? '이 영상은 미드저니에서 만든 것이 아니다.' : 'This clip was not made in Midjourney, so it has no Midjourney prompt.'}</p>
			{/if}
		{:else if promptOf.text}
			<p class="prompt-text">{promptOf.text}</p>
		{:else}
			<p class="prompt-none">
				{ko
					? '이 그림의 프롬프트는 아직 저장되지 않았다.'
					: 'The prompt for this picture has not been saved yet.'}
			</p>
		{/if}
		<footer>
			{#if promptOf.text}
				<button type="button" onclick={() => copyPrompt(a)}>
					<span class="material-symbols-outlined" aria-hidden="true">content_copy</span>{ko ? '복사' : 'Copy'}
				</button>
			{/if}
			{#if conceptJobLink(a)}
				<a href={conceptJobLink(a)} target="_blank" rel="noopener">
					<span class="material-symbols-outlined" aria-hidden="true">open_in_new</span>Midjourney
				</a>
			{/if}
			<button type="button" class="done" onclick={() => promptDialog?.close()}>{ko ? '닫기' : 'Close'}</button>
		</footer>
	{/if}
</dialog>

{#if confirmOpen}
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<dialog
		class="prompt-sheet confirm"
		aria-labelledby="delete-title"
		{@attach mountConfirm}
		onclick={(e) => e.target === e.currentTarget && closeConfirm()}
		oncancel={(e) => deleting && e.preventDefault()}
		onclose={closeConfirm}
	>
		<header>
			<p class="eyebrow">{ko ? '영구 삭제' : 'Permanent'}</p>
			<h2 id="delete-title">Delete {chosen.length} still{chosen.length === 1 ? '' : 's'}?</h2>
		</header>
		<p class="prompt-text">
			Files under <code>static/</code> are removed, and chronicle slots are cleared so they do not come back on reload.
			Portraits (<code>ch_*.png</code>) and starred stills are never deleted.
		</p>
		<ul class="files">
			{#each chosen.slice(0, 12) as c (c.key)}<li>{c.still?.filename}</li>{/each}
			{#if chosen.length > 12}<li>and {chosen.length - 12} more</li>{/if}
		</ul>
		{#if deleteError}<p class="prompt-none" role="alert">{deleteError}</p>{/if}
		<footer>
			<button type="button" disabled={deleting} onclick={closeConfirm}>Cancel</button>
			<button type="button" class="done danger" disabled={deleting} onclick={confirmDelete}>
				{deleting ? 'Deleting…' : 'Delete permanently'}
			</button>
		</footer>
	</dialog>
{/if}

<style>
	.concept {
		min-height: 100dvh;
		padding: 0;
	}

	/* Everything but the wall keeps a margin; the pictures run edge to edge. */
	.none,
	.empty {
		margin-inline: clamp(0.6rem, 1.2vw, 1.1rem);
		padding-top: 4.5rem;
	}

	/* A black page, whatever the site's theme: the pictures are the light. */
	.concept,
	.menu,
	.note {
		--fg: #e6e1d6;
		--fg-strong: #f6f1e6;
		--fg-dim: rgb(255 255 255 / 0.6);
		--fg-faint: rgb(255 255 255 / 0.4);
		--hairline: rgb(255 255 255 / 0.16);
		color-scheme: dark;
	}

	.concept {
		background: #000;
		color: var(--fg);
	}

	:global(html:has(.concept)),
	:global(body:has(.concept)) {
		background: #000;
	}

	.field {
		display: inline-flex;
		align-items: baseline;
		gap: 0.4rem;
	}

	.field > span,
	.panel label > span:first-child {
		color: var(--fg-faint);
	}

	.panel select {
		padding: 0.1rem 0.15rem;
		border: 0;
		border-bottom: 1px solid var(--hairline);
		border-radius: 0;
		background: none;
		color: var(--fg-strong);
		font: inherit;
		cursor: pointer;
	}

	.panel select {
		padding: 0.3rem 0.45rem;
		border: 1px solid rgb(255 255 255 / 0.28);
		border-radius: 6px;
		background: rgb(255 255 255 / 0.04);
	}

	.panel .field select {
		padding: 0.2rem 0.5rem;
		border: 1px solid rgb(255 255 255 / 0.28);
		border-radius: var(--radius-pill);
	}

	.panel select:not(.on) {
		color: var(--fg-dim);
	}

	.label-head {
		margin: 1.6rem 1rem 0.6rem;
		color: var(--fg-strong);
		font-size: 0.95rem;
		font-weight: 600;
		letter-spacing: 0.01em;
	}

	.label-head .n {
		margin-left: 0.3rem;
		color: var(--fg-faint);
		font-weight: 400;
		font-variant-numeric: tabular-nums;
	}

	.panel option {
		background: #111;
		color: #eee;
	}

	.seg {
		display: inline-flex;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-pill);
		overflow: hidden;
	}

	.seg button {
		padding: 0.12rem 0.65rem;
		border: 0;
		background: none;
		color: var(--fg-dim);
		font: inherit;
		cursor: pointer;
	}

	.seg button[aria-pressed='true'] {
		background: rgb(255 255 255 / 0.12);
		color: var(--fg-strong);
	}

	.pop {
		position: relative;
	}

	.panel {
		position: absolute;
		z-index: 30;
		bottom: calc(100% + 0.6rem);
		right: -0.35rem;
		display: grid;
		gap: 1rem;
		width: min(26rem, calc(100vw - 1.5rem));
		max-height: min(72dvh, 40rem);
		overflow: auto;
		overscroll-behavior: contain;
		padding: 0.95rem 1rem 1.05rem;
		border-radius: 16px;
		background: rgb(22 20 18 / 0.9);
		backdrop-filter: blur(22px) saturate(1.3);
		-webkit-backdrop-filter: blur(22px) saturate(1.3);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.1),
			0 24px 60px -12px rgb(0 0 0 / 0.75);
		transform-origin: bottom right;
		transition:
			opacity 160ms ease,
			transform 200ms var(--ease-out-strong);
		@starting-style {
			opacity: 0;
			transform: scale(0.97) translateY(6px);
		}
	}

	.panel label {
		display: grid;
		gap: 0.2rem;
	}

	.panel select {
		width: 100%;
	}

	.panel .opt {
		display: flex;
		align-items: flex-start;
		gap: 0.6rem;
		cursor: pointer;
		color: var(--fg-strong);
	}

	.panel .opt input {
		margin-top: 0.15rem;
		accent-color: #c8962e;
	}

	.panel .what {
		display: grid;
	}

	.panel .what small {
		color: var(--fg-faint);
		font-size: 0.68rem;
	}

	.panel .clear {
		justify-self: start;
		padding: 0;
		border: 0;
		background: none;
		color: var(--fg-dim);
		font: inherit;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}

	.panel .clear .n {
		opacity: 0.55;
	}

	/* Nation view as columns: each is one stack of pictures, edge to edge like the wall. */
	.cols {
		display: grid;
		grid-template-columns: repeat(var(--n), minmax(10.5rem, 1fr));
		overflow-x: auto;
		background: #000;
	}

	.col {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.col h3,
	.loose {
		margin: 0;
		padding: 0.35rem 0.6rem 0.5rem;
		font-family: var(--ui);
		font-size: 0.7rem;
		font-weight: 400;
		color: var(--fg-dim);
	}

	.loose {
		margin-top: 1.4rem;
		margin-inline: clamp(0.6rem, 1.2vw, 1.1rem);
		padding-inline: 0;
	}

	.col h3 .n {
		margin-left: 0.25rem;
		opacity: 0.55;
		font-variant-numeric: tabular-nums;
	}

	.col.bare h3 {
		opacity: 0.45;
	}

	.cell {
		position: relative;
		overflow: hidden;
	}

	.cell .tile {
		height: 100%;
	}

	.ep {
		display: flex;
		align-items: baseline;
		gap: 0.6rem;
		margin-top: 2.2rem;
		margin-bottom: 0.6rem;
		font-family: var(--serif);
		font-size: 0.95rem;
		font-weight: 500;
		color: var(--fg-strong);
	}


	.ep-year,
	.when {
		font-family: var(--ui);
		font-size: 0.68rem;
		font-weight: 400;
		color: var(--fg-dim);
		font-variant-numeric: tabular-nums;
	}





	/* The wall is laid out by the masonry action: each tile sits at its own left/top. */
	.grid {
		position: relative;
		/* one wall from the top edge, groups joined with no gap (their names float in the caption) */
		margin: 0;
		padding: 0;
		list-style: none;
		background: #000;
	}

	.grid li {
		position: absolute;
		overflow: hidden;
	}

	/* A picture that moves (dragged, relabelled, or the wall reflowing round it) slides to its new place. */
	@media (prefers-reduced-motion: no-preference) {
		.grid:global(.ready) li {
			transition:
				left 460ms cubic-bezier(0.2, 0.8, 0.2, 1),
				top 460ms cubic-bezier(0.2, 0.8, 0.2, 1),
				width 460ms cubic-bezier(0.2, 0.8, 0.2, 1),
				height 460ms cubic-bezier(0.2, 0.8, 0.2, 1);
		}
	}

	.grid:not(:global(.ready)) li {
		visibility: hidden;
	}

	.grid li .tile {
		height: 100%;
	}

	/* The picture under the pointer grows a little; the rest of the wall stays as it is. */
	@media (hover: hover) {
		.tile:hover img {
			scale: 1.025;
		}
	}

	/* Pictures rise and fade in as the wall scrolls into view (where the browser can scope it). */
	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) {
			.grid li,
			.cell {
				animation: rise linear both;
				animation-timeline: view();
				animation-range: entry 0% entry 35%;
			}
		}
	}

	/* The ages: a table of contents on the right edge, over the wall, quiet until it is pointed at. */
	/* An open dropdown has the right edge to itself: the age bar steps back. */
	.concept:has(details.pop[open]) .ages {
		opacity: 0;
		pointer-events: none;
	}

	.ages {
		position: fixed;
		z-index: 20;
		top: 50%;
		right: 0.5rem;
		translate: 0 -50%;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.1rem;
		padding: 0.4rem 0.2rem 0.4rem 0.6rem;
		border-radius: 10px;
		background: radial-gradient(ellipse at right, rgb(0 0 0 / 0.28), transparent 70%);
		transition:
			background 240ms ease,
			backdrop-filter 240ms ease;
	}

	.ages:hover,
	.ages:focus-within {
		background: rgb(0 0 0 / 0.55);
		backdrop-filter: blur(10px);
	}

	.stop {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
	}

	.mark {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.18rem 0.2rem;
		border: 0;
		background: none;
		color: rgb(255 255 255 / 0.5);
		font-family: var(--ui);
		font-size: 0.68rem;
		text-align: right;
		cursor: pointer;
		text-shadow:
			0 0 3px rgb(0 0 0 / 0.95),
			0 0 10px rgb(0 0 0 / 0.8);
	}

	.mark.small {
		font-size: 0.62rem;
		color: rgb(255 255 255 / 0.4);
	}

	.name {
		max-width: 15rem;
		opacity: 0;
		translate: 6px 0;
		transition:
			opacity 220ms ease,
			translate 260ms cubic-bezier(0.2, 0.8, 0.3, 1);
	}

	.dash {
		flex: none;
		width: 10px;
		height: 2px;
		border-radius: 2px;
		background: rgb(255 255 255 / 0.32);
		box-shadow: 0 0 4px rgb(0 0 0 / 0.6);
		transition:
			width 220ms ease,
			background 220ms ease;
	}

	.small .dash {
		width: 6px;
	}

	.mark:hover .dash,
	.stop.on > .mark .dash,
	.mark.small.on .dash {
		width: 18px;
		background: rgb(255 255 255 / 0.9);
	}

	.stop.on > .mark,
	.mark.small.on,
	.mark:hover {
		color: #fff;
	}

	/* The age you are in names itself, faintly; the whole list opens on hover. */
	.stop.on > .mark .name,
	.mark.small.on .name {
		opacity: 0.7;
		translate: 0;
	}

	.ages:hover .name,
	.ages:focus-within .name {
		opacity: 1;
		translate: 0;
	}

	@media (max-width: 760px) {
		.ages {
			display: none;
		}
	}

	@keyframes rise {
		from {
			opacity: 0;
			translate: 0 22px;
		}
	}

	.tile {
		position: relative;
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		overflow: hidden;
		background: none;
		color: inherit;
		text-align: left;
		cursor: zoom-in;
	}

	.tile {
		isolation: isolate;
	}
	.layer {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.tile.copyto {
		outline: 3px solid var(--grade, #c8962e);
		outline-offset: -3px;
	}
	.view-img {
		position: relative;
		display: block;
		isolation: isolate;
		line-height: 0;
	}
	.view-img .layer {
		border-radius: 4px;
	}

	.tile img,
	.missing {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.missing {
		display: grid;
		place-items: center;
		padding: 0.75rem;
		text-align: center;
		background: color-mix(in srgb, var(--fg-dim) 12%, transparent);
	}

	.missing-note {
		font-size: 0.7rem;
		line-height: 1.35;
		color: var(--fg-dim);
	}

	/* The words lie over the foot of the picture, and only while it is pointed at or focused. */
	.cap {
		position: absolute;
		inset: auto 0 0;
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		padding: 2.2rem 0.6rem 0.5rem;
		background: linear-gradient(to top, rgb(0 0 0 / 0.72), rgb(0 0 0 / 0.38) 55%, transparent);
		opacity: 0;
		translate: 0 6px;
		pointer-events: none;
		transition:
			opacity 320ms ease,
			translate 320ms cubic-bezier(0.2, 0.8, 0.3, 1);
	}

	.tile:focus-visible .cap,
	.tile.picked .cap {
		opacity: 1;
		translate: 0 0;
	}

	@media (hover: hover) {
		.tile:hover .cap {
			opacity: 1;
			translate: 0 0;
			transition-duration: 180ms;
		}
	}

	.title {
		font-family: var(--serif);
		font-size: 0.8rem;
		color: var(--fg-strong);
	}

	.subject,
	.made {
		font-family: var(--ui);
		font-size: 0.68rem;
		color: var(--fg-dim);
	}

	.title .renamed {
		font-size: 0.85em;
		margin-left: 0.3em;
		vertical-align: -0.1em;
		color: rgb(232 196 120 / 0.9);
		font-variation-settings: 'wght' 500;
	}
	.cap .title {
		color: #fff;
	}

	.cap .when {
		color: rgb(255 255 255 / 0.78);
	}

	.cap .pips i:not(.on) {
		color: rgb(255 255 255 / 0.28);
	}

	.meta {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 0.8rem;
	}

	/* The grade: five small stars under the caption, as many lit as the grade. */
	.pips {
		display: inline-flex;
		gap: 1px;
	}

	.pips i {
		font-style: normal;
		font-size: 0.62rem;
		line-height: 1;
		color: color-mix(in srgb, var(--fg-dim) 28%, transparent);
	}

	.pips i.on {
		color: var(--grade);
		text-shadow: 0 0 6px color-mix(in srgb, var(--grade) 55%, transparent);
	}

	.pips.pop i.on {
		animation: pip 520ms cubic-bezier(0.3, 1.6, 0.5, 1) backwards;
	}

	.pips.pop i:nth-child(2) {
		animation-delay: 50ms;
	}
	.pips.pop i:nth-child(3) {
		animation-delay: 100ms;
	}
	.pips.pop i:nth-child(4) {
		animation-delay: 150ms;
	}
	.pips.pop i:nth-child(5) {
		animation-delay: 200ms;
	}

	@keyframes pip {
		from {
			scale: 0;
		}
		60% {
			scale: 2.4;
		}
	}

	.concept,
	.menu {
		--grade: #c8962e;
	}

	.grid .tile {
		-webkit-touch-callout: none;
		user-select: none;
	}

	.tile img {
		transition:
			scale 700ms cubic-bezier(0.2, 0.8, 0.3, 1),
			filter 400ms ease,
			box-shadow 260ms ease;
	}

	.tile.picked img {
		scale: 0.97;
		box-shadow: inset 0 0 0 2px var(--grade);
	}

	.tile.leaving {
		opacity: 0;
		scale: 0.9;
		filter: blur(6px);
		transition:
			opacity 260ms ease,
			scale 260ms ease,
			filter 260ms ease;
	}

	/* The menu grows out of the point that was pressed; its numbers arrive one after another. */
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 60;
	}

	.menu {
		position: fixed;
		z-index: 61;
		width: 216px;
		padding: 0.45rem;
		border: 1px solid var(--hairline);
		border-radius: 14px;
		background: color-mix(in srgb, var(--bg, #fff) 86%, transparent);
		backdrop-filter: blur(18px) saturate(1.4);
		box-shadow:
			0 18px 50px rgb(0 0 0 / 0.28),
			0 2px 6px rgb(0 0 0 / 0.12);
		outline: none;
		animation: menu-in 240ms cubic-bezier(0.2, 1.1, 0.3, 1);
	}

	@keyframes menu-in {
		from {
			opacity: 0;
			scale: 0.6;
		}
	}

	.menu-title {
		margin: 0.1rem 0.35rem 0.4rem;
		overflow: hidden;
		font-family: var(--serif);
		font-size: 0.74rem;
		color: var(--fg-dim);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.grades {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 4px;
		margin-bottom: 0.35rem;
	}

	.grades button {
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		padding: 0;
		border: 0;
		background: none;
		color: var(--fg-dim);
		cursor: pointer;
		animation: grade-in 320ms cubic-bezier(0.3, 1.5, 0.5, 1) backwards;
		animation-delay: calc(var(--i) * 28ms + 40ms);
		transition:
			background-color 140ms ease,
			border-color 140ms ease,
			color 140ms ease,
			scale 200ms cubic-bezier(0.3, 1.5, 0.5, 1);
	}

	@keyframes grade-in {
		from {
			opacity: 0;
			scale: 0.3;
			translate: 0 6px;
		}
	}

	.grades svg {
		width: 78%;
		height: 78%;
		fill: transparent;
		stroke: currentColor;
		stroke-width: 1.4;
		stroke-linejoin: round;
		transition:
			fill 140ms ease,
			stroke 140ms ease,
			filter 200ms ease;
	}

	.grades button.lit {
		color: var(--grade);
	}

	.grades button.lit svg {
		fill: var(--grade);
		filter: drop-shadow(0 0 5px color-mix(in srgb, var(--grade) 60%, transparent));
	}

	.grades button:hover,
	.grades button:focus-visible {
		scale: 1.12;
		outline: none;
	}

	.grades button[aria-checked='true'] svg {
		stroke: #fff6dc;
	}

	.menu .row {
		box-sizing: border-box;
		text-decoration: none;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: 100%;
		padding: 0.4rem 0.45rem;
		border: 0;
		border-radius: 8px;
		background: none;
		color: var(--fg);
		font-family: var(--ui);
		font-size: 0.76rem;
		text-align: left;
		cursor: pointer;
		animation: grade-in 300ms 200ms cubic-bezier(0.2, 0.9, 0.3, 1) backwards;
	}

	.menu .row .material-symbols-outlined {
		font-size: 1rem;
		opacity: 0.7;
	}

	.menu .row:hover,
	.menu .row:focus-visible {
		background: color-mix(in srgb, var(--fg-dim) 14%, transparent);
		outline: none;
	}

	.menu .row.danger:hover,
	.menu .row.danger:focus-visible {
		background: color-mix(in srgb, #c0392b 14%, transparent);
		color: #c0392b;
	}

	.meta .src {
		font-family: var(--ui);
		font-size: 0.62rem;
		letter-spacing: 0.04em;
		opacity: 0.7;
	}

	.star {
		position: absolute;
		top: 0.4rem;
		right: 0.5rem;
		color: #f2c14e;
		font-size: 0.95rem;
		text-shadow: 0 1px 3px rgb(0 0 0 / 0.6);
		pointer-events: none;
	}

	.check {
		position: absolute;
		top: 0.5rem;
		left: 0.5rem;
		width: 1.1rem;
		height: 1.1rem;
		border: 2px solid #fff;
		border-radius: 50%;
		background: rgb(0 0 0 / 0.3);
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.5);
		pointer-events: none;
	}

	.check.on {
		border-color: var(--grade);
		background: var(--grade);
	}

	.clip {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		pointer-events: none;
	}

	.has-clip {
		position: absolute;
		top: 0.5rem;
		right: 0.5rem;
		font-size: 1.15rem;
		color: #fff;
		opacity: 0.8;
		text-shadow: 0 1px 4px rgb(0 0 0 / 0.6);
		pointer-events: none;
		transition: opacity 160ms ease;
		&.playing {
			opacity: 0;
		}
	}

	.check.anim {
		display: grid;
		place-items: center;
		width: 1.35rem;
		height: 1.35rem;
		color: #111;
		font-family: var(--ui);
		font-size: 0.7rem;
		font-weight: 700;
	}

	.check.locked {
		opacity: 0.35;
	}

	.tool-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.38rem 0.75rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: none;
		color: var(--fg-dim);
		font: inherit;
		font-size: 0.76rem;
		text-decoration: none;
		cursor: pointer;
		transition:
			color 140ms ease,
			border-color 140ms ease,
			background-color 140ms ease,
			transform 140ms var(--ease-out-strong);
	}
	.tool-btn .material-symbols-outlined {
		font-size: 1rem;
	}
	.tool-btn:active {
		transform: scale(0.97);
	}
	.tool-btn.on {
		border-color: rgb(217 172 84 / 0.6);
		background: rgb(217 172 84 / 0.12);
		color: var(--fg-strong);
	}

	/* ---- the dock: one glass pill floating over the wall, bottom centre ---- */
	.concept {
		--ease-out-strong: cubic-bezier(0.23, 1, 0.32, 1);
		--glass: rgb(16 14 12 / 0.7);
	}
	.sr-only {
		position: absolute !important;
		width: 1px;
		height: 1px;
		margin: 0 !important;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}
	/* the hidden group headings stay where their group starts, so the caption can read them */
	.ep.sr-only,
	.label-head.sr-only {
		position: relative !important;
		display: block;
	}
	.dock {
		position: fixed;
		z-index: 35;
		left: 50%;
		bottom: calc(var(--tabbar-space, 0px) + max(1rem, env(safe-area-inset-bottom, 0px)));
		translate: -50% 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.45rem;
		max-width: calc(100vw - 22rem);
		font-family: var(--ui);
		transition:
			transform 320ms var(--ease-out-strong),
			opacity 240ms ease;
	}
	.dock.away {
		transform: translateY(calc(100% + 1.5rem));
		opacity: 0;
		transition:
			transform 360ms cubic-bezier(0.32, 0.72, 0, 1),
			opacity 300ms ease;
	}
	.dock.away .where {
		/* the caption stays while the pill steps back: it is what tells you where you are */
		transform: translateY(calc(-100% - 1rem));
	}
	.where {
		display: inline-flex;
		align-items: baseline;
		gap: 0.5rem;
		max-width: 100%;
		margin: 0;
		padding: 0.28rem 0.75rem;
		border-radius: 999px;
		background: var(--glass);
		backdrop-filter: blur(16px) saturate(1.3);
		-webkit-backdrop-filter: blur(16px) saturate(1.3);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.08);
		color: var(--fg-strong);
		font-family: var(--serif);
		font-size: 0.82rem;
		white-space: nowrap;
		transition: transform 320ms var(--ease-out-strong);
	}
	.where > :first-child {
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.where a {
		color: inherit;
		text-decoration: none;
	}
	.where a:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.where-sub {
		font-family: var(--ui);
		font-size: 0.7rem;
		color: var(--fg-dim);
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		max-width: 100%;
		padding: 0.3rem;
		border-radius: 999px;
		background: var(--glass);
		backdrop-filter: blur(20px) saturate(1.4);
		-webkit-backdrop-filter: blur(20px) saturate(1.4);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.09),
			0 18px 48px -14px rgb(0 0 0 / 0.7);
		font-size: 0.78rem;
		color: var(--fg-dim);
	}
	.kinds {
		display: flex;
		flex: 0 0 auto;
		gap: 0.1rem;
	}
	.kinds button,
	.view > summary,
	.search {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		height: 2.2rem;
		padding: 0 0.85rem;
		border: 0;
		border-radius: 999px;
		background: none;
		color: var(--fg-dim);
		font: inherit;
		white-space: nowrap;
		cursor: pointer;
		transition:
			color 140ms ease,
			background-color 160ms ease,
			transform 140ms var(--ease-out-strong);
	}
	.kinds button:active,
	.view > summary:active {
		transform: scale(0.97);
	}
	.kinds button[aria-selected='true'] {
		background: rgb(255 255 255 / 0.14);
		color: var(--fg-strong);
	}
	.kinds .n {
		opacity: 0.5;
		font-size: 0.7rem;
		font-variant-numeric: tabular-nums;
	}
	.kinds .short {
		display: none;
	}
	.search {
		flex: 0 1 auto;
		min-width: 0;
		padding: 0 0.7rem;
		background: rgb(255 255 255 / 0.06);
		cursor: text;
	}
	.search .material-symbols-outlined {
		font-size: 1.05rem;
		opacity: 0.7;
	}
	.search input {
		width: 6.5rem;
		min-width: 0;
		padding: 0;
		border: 0;
		background: none;
		color: var(--fg-strong);
		font: inherit;
		outline: none;
		transition: width 220ms var(--ease-out-strong);
	}
	.search:focus-within input,
	.search.filled input {
		width: 11rem;
	}
	.search:focus-within {
		box-shadow: inset 0 0 0 1px rgb(217 172 84 / 0.55);
	}
	.search input::placeholder {
		color: var(--fg-dim);
	}
	.view {
		position: relative;
		flex: 0 0 auto;
	}
	.view > summary {
		list-style: none;
		padding: 0 0.8rem 0 0.65rem;
	}
	.view > summary::-webkit-details-marker {
		display: none;
	}
	.view > summary .material-symbols-outlined {
		font-size: 1.1rem;
	}
	.view[open] > summary,
	.view > summary.on {
		color: var(--fg-strong);
		background: rgb(255 255 255 / 0.1);
	}
	.view > summary b {
		min-width: 1.15rem;
		padding: 0 0.3rem;
		border-radius: 999px;
		background: #d9ac54;
		color: #1a140a;
		font-size: 0.64rem;
		font-weight: 600;
		line-height: 1.15rem;
		text-align: center;
	}
	.kinds button:focus-visible,
	.view > summary:focus-visible,
	.tool-btn:focus-visible,
	.where a:focus-visible {
		outline: 2px solid rgb(217 172 84 / 0.85);
		outline-offset: 1px;
	}
	@media (hover: hover) and (pointer: fine) {
		.kinds button:hover,
		.view > summary:hover {
			color: var(--fg-strong);
			background: rgb(255 255 255 / 0.08);
		}
		.kinds button[aria-selected='true']:hover {
			background: rgb(255 255 255 / 0.16);
		}
		.tool-btn:hover {
			color: var(--fg-strong);
			border-color: rgb(255 255 255 / 0.35);
		}
	}
	.panel section {
		display: grid;
		gap: 0.55rem;
	}
	.panel .filters {
		grid-template-columns: 1fr 1fr;
		gap: 0.55rem 0.6rem;
	}
	.panel .filters > .panel-head,
	.panel .filters > .clear {
		grid-column: 1 / -1;
	}
	.panel .filters label > span:first-child {
		font-size: 0.7rem;
	}
	.panel .filters select {
		min-width: 0;
	}
	.panel-head {
		margin: 0;
		font-family: var(--ui);
		font-size: 0.66rem;
		font-weight: 500;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--fg-faint);
	}
	.panel-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.45rem;
	}
	.panel .field {
		display: grid;
		flex: 1 1 100%;
	}
	.panel .field > span:first-child {
		display: none;
	}
	.bar .history {
		padding: 0 0.3rem;
	}
	.concept:has(.view[open]) .ages {
		opacity: 0;
		pointer-events: none;
	}

	@media (max-width: 1100px) {
		.dock {
			max-width: calc(100vw - 2rem);
		}
		.kinds .long {
			display: none;
		}
		.kinds .short {
			display: inline;
		}
	}
	@media (max-width: 720px) {
		/* full width, above the guide's button (which sits over the tab bar's right end) */
		.dock {
			left: max(0.6rem, env(safe-area-inset-left, 0px));
			right: max(0.6rem, env(safe-area-inset-right, 0px));
			bottom: calc(var(--tabbar-space, 0px) + 4rem);
			translate: none;
			max-width: none;
		}
		.bar {
			max-width: 100%;
		}
		.kinds .n,
		.view-word {
			display: none;
		}
		.kinds button {
			padding: 0 0.65rem;
		}
		.search input,
		.search:focus-within input,
		.search.filled input {
			width: 100%;
		}
		.search {
			flex: 1 1 auto;
			justify-content: center;
		}
		/* while typing, the search takes the row from the tabs */
		.bar:has(.search:focus-within) .kinds,
		.bar:has(.search:focus-within) .history {
			display: none;
		}
		.view > summary {
			padding: 0 0.6rem;
		}
		.view {
			position: static;
		}
		.bar {
			position: relative;
			width: 100%;
		}
		.panel {
			left: 0;
			right: 0;
			width: auto;
			max-height: min(62dvh, 34rem);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.dock,
		.dock.away,
		.where,
		.panel {
			transition: opacity 200ms ease;
		}
		.dock.away {
			transform: none;
		}
	}

	.tool-btn.danger {
		color: #e06c5f;
	}

	.more {
		height: 1px;
	}

	.confirm .files {
		margin: 0.75rem 0 0;
		padding-left: 1.1rem;
		font-family: var(--mono, monospace);
		font-size: 0.7rem;
		color: var(--fg-dim);
	}

	.prompt-sheet footer .done.danger {
		border-color: #c0392b;
		background: #c0392b;
		color: #fff;
	}

	.prompt-link {
		align-self: flex-start;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 0.72rem;
		text-decoration: underline;
		text-underline-offset: 3px;
		opacity: 0.75;
		cursor: pointer;
	}

	.prompt-link:hover {
		opacity: 1;
	}

	.save-link {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		text-decoration: none;
	}
	.save-link .material-symbols-outlined {
		font-size: 0.95rem;
	}

	.prompt-sheet {
		width: min(40rem, calc(100vw - 2rem));
		max-height: min(80dvh, 46rem);
		padding: 1.25rem 1.4rem 1rem;
		border: 1px solid var(--hairline);
		border-radius: 16px;
		background: var(--bg, #fff);
		color: var(--fg);
		box-shadow: 0 24px 70px rgb(0 0 0 / 0.35);
		overflow: auto;
	}

	.prompt-sheet::backdrop {
		background: rgb(0 0 0 / 0.45);
		backdrop-filter: blur(3px);
	}

	.prompt-sheet .eyebrow {
		margin: 0;
		font-family: var(--ui);
		font-size: 0.66rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}

	.prompt-sheet h2 {
		margin: 0.2rem 0 0.8rem;
		font-family: var(--serif);
		font-size: 1.1rem;
		font-weight: 500;
	}

	.prompt-text {
		margin: 0;
		font-family: var(--ui);
		font-size: 0.8rem;
		line-height: 1.6;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		user-select: text;
	}

	.mj-version {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin: 0 0 0.8rem;
	}
	.mj-version span {
		padding: 0.15rem 0.55rem;
		border: 1px solid rgb(255 255 255 / 0.14);
		border-radius: 999px;
		font-size: 0.74rem;
		color: var(--fg-strong);
	}
	.mj-refs {
		margin: 0 0 0.8rem;
	}
	.mj-label {
		margin: 0 0 0.35rem;
		font-size: 0.72rem;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		opacity: 0.6;
	}
	.mj-label.mj-cliphead {
		margin-top: 1rem;
	}
	.mj-w {
		margin-left: 0.4rem;
		text-transform: none;
	}
	.mj-w::before {
		content: 'weight ';
	}
	.mj-thumbs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
	}
	.mj-thumb {
		position: relative;
		display: block;
		height: 96px;
		border-radius: 8px;
		overflow: hidden;
		background: rgb(255 255 255 / 0.05);
	}
	.mj-thumb img {
		display: block;
		height: 100%;
		width: auto;
	}
	.mj-missing {
		display: grid;
		place-items: center;
		width: 96px;
		height: 100%;
		font-size: 0.7rem;
		opacity: 0.6;
	}
	.mj-wt,
	.mj-on {
		position: absolute;
		left: 0.25rem;
		padding: 0 0.3rem;
		border-radius: 4px;
		background: rgb(0 0 0 / 0.65);
		font-size: 0.66rem;
		color: #fff;
	}
	.mj-wt {
		top: 0.25rem;
	}
	.mj-on {
		bottom: 0.25rem;
		right: 0.25rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.mj-params {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.2rem 0.8rem;
		margin: 0.7rem 0 0;
		font-size: 0.8rem;
	}
	.mj-params dt {
		font-family: ui-monospace, monospace;
		opacity: 0.65;
	}
	.mj-params dd {
		margin: 0;
	}
	.mj-params dd.long {
		opacity: 0.8;
		font-size: 0.75rem;
	}
	.clip-watch {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.prompt-none {
		margin: 0;
		font-family: var(--ui);
		font-size: 0.8rem;
		color: var(--fg-dim);
	}

	.prompt-sheet footer {
		display: flex;
		gap: 0.5rem;
		justify-content: flex-end;
		margin-top: 1rem;
	}

	.prompt-sheet footer button,
	.prompt-sheet footer a {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.4rem 0.75rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: none;
		color: var(--fg);
		font-family: var(--ui);
		font-size: 0.74rem;
		text-decoration: none;
		cursor: pointer;
	}

	.prompt-sheet footer .material-symbols-outlined {
		font-size: 0.95rem;
	}

	.prompt-sheet footer .done {
		background: var(--fg);
		color: var(--bg, #fff);
	}

	.note {
		position: fixed;
		bottom: 1.25rem;
		left: 50%;
		z-index: 62;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.5rem 0.9rem;
		border-radius: 999px;
		background: #1c1b19;
		color: #f4f1ea;
		font-family: var(--ui);
		font-size: 0.76rem;
		translate: -50% 0;
		animation: note-in 260ms cubic-bezier(0.2, 1, 0.3, 1);
	}

	@keyframes note-in {
		from {
			opacity: 0;
			translate: -50% 12px;
		}
	}

	.note button {
		padding: 0;
		border: 0;
		background: none;
		color: #e7b95a;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	@media (prefers-reduced-motion: reduce) {
		.menu,
		.grades button,
		.menu .row,
		.note,
		.pips.pop i.on {
			animation: none;
		}
	}

	.empty,
	.none {
		margin-top: 2.5rem;
	}

	.ghosts {
		columns: 4 9rem;
		column-gap: 1rem;
		max-width: 44rem;
		margin-top: 0.8rem;
	}

	.ghosts span {
		display: block;
		break-inside: avoid;
		margin-bottom: 0.4rem;
		border: 1px dashed var(--hairline);
		border-radius: 6px;
	}

	.empty p,
	.none {
		margin: 0;
		font-family: var(--serif);
		color: var(--fg-dim);
	}

	.viewer {
		max-width: 100vw;
		max-height: 100dvh;
		width: 100vw;
		height: 100dvh;
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
	}

	.viewer::backdrop {
		background: rgb(0 0 0 / 0.88);
	}

	.viewer[open] {
		display: grid;
		place-items: center;
	}

	.viewer figure {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
		margin: 0;
		padding: 1rem;
	}

	.viewer img,
	.viewer :global(.view-clip) {
		max-width: min(94vw, 110rem);
		max-height: calc(100dvh - 7rem);
		border-radius: 4px;
	}

	@media (min-width: 901px) {
		.viewer.editing figure {
			padding-right: 21rem;
		}
		.viewer.editing img,
		.viewer.editing :global(.view-clip) {
			max-width: min(calc(100vw - 23rem), 110rem);
		}
	}
	@media (max-width: 900px) {
		.viewer.editing figure {
			align-self: start;
			padding-top: 4rem;
		}
		.viewer.editing img,
		.viewer.editing :global(.view-clip) {
			max-height: calc(56dvh - 6rem);
		}
	}

	.viewer figcaption {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: center;
		gap: 0.25rem 0.9rem;
	}

	.viewer .title {
		color: #f4f1ea;
	}

	.viewer .subject,
	.viewer .made {
		color: #b9b4a8;
	}

	.close {
		position: fixed;
		top: 1rem;
		right: 1rem;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border: 0;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.12);
		color: #f4f1ea;
		cursor: pointer;
	}

	/* ---- editing: history, sign-in ---- */
	.history {
		display: inline-flex;
		align-items: center;
		gap: 0.1rem;
	}

	.icon-btn {
		display: grid;
		place-items: center;
		width: 1.6rem;
		height: 1.6rem;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--fg-dim);
		cursor: pointer;
		transition:
			background 140ms ease,
			color 140ms ease,
			opacity 140ms ease;
	}

	.icon-btn .material-symbols-outlined {
		font-size: 1.05rem;
	}

	.icon-btn:hover:not(:disabled) {
		background: rgb(255 255 255 / 0.1);
		color: var(--fg-strong);
	}

	.icon-btn:disabled {
		opacity: 0.3;
		cursor: default;
	}

	.saved {
		margin-left: 0.35rem;
		font-size: 0.66rem;
		color: var(--fg-faint);
		transition: color 200ms ease;
	}

	.saved.busy {
		color: var(--grade);
		animation: breathe 1.2s ease-in-out infinite;
	}

	.saved.bad {
		color: #e07a5f;
	}

	@keyframes breathe {
		50% {
			opacity: 0.45;
		}
	}

	/* ---- dragging a picture ---- */
	.tile.lifted {
		opacity: 0.28;
		filter: saturate(0.4);
		transition:
			opacity 160ms ease,
			filter 160ms ease;
	}

	.tile.landed::after {
		content: '';
		position: absolute;
		inset: 0;
		box-shadow: inset 0 0 0 2px var(--grade);
		pointer-events: none;
		animation: landed 1.6s ease-out forwards;
	}

	@keyframes landed {
		0% {
			box-shadow:
				inset 0 0 0 2px var(--grade),
				inset 0 0 40px color-mix(in srgb, var(--grade) 55%, transparent);
		}
		100% {
			box-shadow:
				inset 0 0 0 2px transparent,
				inset 0 0 0 transparent;
		}
	}

	:global(body:has(.drag-tag)),
	:global(body:has(.drag-tag) *) {
		cursor: grabbing !important;
		user-select: none;
	}

	.drop-line {
		position: fixed;
		z-index: 70;
		width: 3px;
		margin-left: -1.5px;
		border-radius: 3px;
		background: #f2c14e;
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.5),
			0 0 14px 2px color-mix(in srgb, #f2c14e 70%, transparent);
		pointer-events: none;
		transition:
			left 110ms ease,
			top 110ms ease,
			width 110ms ease,
			height 110ms ease;
	}

	.drop-line.across {
		height: 3px !important;
		margin: -1.5px 0 0;
	}

	.drop-line::before,
	.drop-line::after {
		content: '';
		position: absolute;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: #f2c14e;
		left: 50%;
		translate: -50% -50%;
	}

	.drop-line::before {
		top: 0;
	}

	.drop-line::after {
		top: 100%;
	}

	.drop-line.across::before,
	.drop-line.across::after {
		top: 50%;
		left: 0;
	}

	.drop-line.across::after {
		left: 100%;
	}

	.drag-tag {
		position: fixed;
		z-index: 71;
		display: grid;
		grid-template-columns: auto;
		justify-items: start;
		gap: 0.15rem;
		max-width: 17rem;
		padding: 0.45rem 0.7rem 0.55rem 0.45rem;
		border: 1px solid rgb(255 255 255 / 0.16);
		border-radius: 12px;
		background: rgb(14 13 12 / 0.82);
		backdrop-filter: blur(14px) saturate(1.3);
		box-shadow: 0 18px 50px rgb(0 0 0 / 0.55);
		color: #f6f1e6;
		font-family: var(--ui);
		translate: 18px 18px;
		pointer-events: none;
		animation: tag-in 200ms cubic-bezier(0.2, 1.2, 0.3, 1);
	}

	@keyframes tag-in {
		from {
			opacity: 0;
			scale: 0.8;
		}
	}

	.drag-tag img {
		width: 5.5rem;
		max-height: 5.5rem;
		margin-bottom: 0.25rem;
		border-radius: 7px;
		object-fit: cover;
		rotate: -3deg;
		box-shadow: 0 6px 18px rgb(0 0 0 / 0.5);
	}

	.dt-where {
		font-family: var(--serif);
		font-size: 1.25rem;
		line-height: 1.1;
		color: #f2c14e;
		font-variant-numeric: lining-nums tabular-nums;
	}

	.dt-detail {
		font-size: 0.72rem;
		color: rgb(255 255 255 / 0.85);
	}

	.dt-near {
		font-size: 0.64rem;
		color: rgb(255 255 255 / 0.5);
	}

	/* ---- the note: a glass card with a slowly turning light round its edge ---- */
	@property --turn {
		syntax: '<angle>';
		inherits: false;
		initial-value: 0deg;
	}

	.ask {
		--fg: #e6e1d6;
		--fg-strong: #f6f1e6;
		--fg-dim: rgb(255 255 255 / 0.6);
		position: fixed;
		z-index: 62;
		width: min(380px, calc(100vw - 16px));
		padding: 1.5px;
		border-radius: 18px;
		background: conic-gradient(from var(--turn), #f2c14e, #e07a5f, #9b7fd4, #5fb3c8, #f2c14e);
		box-shadow:
			0 24px 70px rgb(0 0 0 / 0.6),
			0 0 40px color-mix(in srgb, #9b7fd4 22%, transparent);
		animation:
			ask-in 380ms cubic-bezier(0.2, 1.15, 0.3, 1),
			turn 5s linear infinite;
		color-scheme: dark;
	}

	.ask.busy {
		animation:
			ask-in 380ms cubic-bezier(0.2, 1.15, 0.3, 1),
			turn 1.1s linear infinite;
	}

	@keyframes turn {
		to {
			--turn: 360deg;
		}
	}

	@keyframes ask-in {
		from {
			opacity: 0;
			scale: 0.92;
			translate: 0 10px;
			filter: blur(6px);
		}
	}

	.ask-inner {
		display: grid;
		gap: 0.5rem;
		padding: 0.85rem 0.9rem 0.7rem;
		border-radius: 16.5px;
		background: rgb(12 11 10 / 0.94);
		backdrop-filter: blur(20px);
	}

	.ask-head {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		margin: 0;
		font-family: var(--serif);
		font-size: 0.86rem;
		color: var(--fg-strong);
	}

	.ask-head .material-symbols-outlined {
		font-size: 1.05rem;
		background: linear-gradient(135deg, #f2c14e, #e07a5f 50%, #9b7fd4);
		background-clip: text;
		color: transparent;
	}

	.ask-title {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.ask-now {
		margin: -0.2rem 0 0;
		font-family: var(--ui);
		font-size: 0.68rem;
		color: var(--fg-dim);
	}

	.ask textarea {
		resize: none;
		padding: 0.55rem 0.65rem;
		border: 1px solid rgb(255 255 255 / 0.12);
		border-radius: 10px;
		background: rgb(255 255 255 / 0.04);
		color: var(--fg-strong);
		font-family: var(--serif);
		font-size: 0.9rem;
		line-height: 1.45;
		outline: none;
		transition:
			border-color 160ms ease,
			background 160ms ease;
	}

	.ask .ask-line {
		padding: 0.55rem 0.65rem;
		border: 1px solid rgb(255 255 255 / 0.12);
		border-radius: 10px;
		background: rgb(255 255 255 / 0.04);
		color: var(--fg-strong);
		font-family: var(--serif);
		font-size: 0.95rem;
		outline: none;
		transition: border-color 160ms ease;
	}
	.ask .ask-line:focus {
		border-color: rgb(255 255 255 / 0.3);
	}
	.ask .ask-sub {
		margin: 0.15rem 0 -0.2rem;
		color: var(--fg-muted, rgb(255 255 255 / 0.55));
		font-size: 0.72rem;
		letter-spacing: 0.02em;
	}
	.ask textarea:focus {
		border-color: rgb(255 255 255 / 0.28);
		background: rgb(255 255 255 / 0.06);
	}

	.ask.busy textarea {
		color: transparent;
		background: linear-gradient(100deg, rgb(255 255 255 / 0.04) 30%, rgb(255 255 255 / 0.16) 50%, rgb(255 255 255 / 0.04) 70%) 0 0 / 250% 100%;
		background-clip: padding-box;
		text-shadow: 0 0 0 rgb(246 241 230 / 0.55);
		animation: sheen 1.3s linear infinite;
	}

	@keyframes sheen {
		from {
			background-position: 120% 0;
		}
		to {
			background-position: -120% 0;
		}
	}

	.ask-error {
		margin: 0;
		font-family: var(--ui);
		font-size: 0.7rem;
		color: #e07a5f;
	}

	.ask-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.ask-hint {
		font-family: var(--ui);
		font-size: 0.64rem;
		color: rgb(255 255 255 / 0.4);
	}

	.ask-go {
		display: grid;
		place-items: center;
		width: 1.9rem;
		height: 1.9rem;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: #f6f1e6;
		color: #111;
		cursor: pointer;
		transition:
			scale 160ms cubic-bezier(0.3, 1.5, 0.5, 1),
			opacity 160ms ease;
	}

	.ask-go:hover:not(:disabled) {
		scale: 1.08;
	}

	.ask-go:disabled {
		opacity: 0.35;
		cursor: default;
	}

	.ask.busy .ask-go {
		opacity: 1;
	}

	.ask.busy .ask-go .material-symbols-outlined {
		animation: spin 0.9s linear infinite;
	}

	@keyframes spin {
		to {
			rotate: 360deg;
		}
	}

	.menu .row.ai .material-symbols-outlined {
		opacity: 1;
		background: linear-gradient(135deg, #f2c14e, #e07a5f 50%, #9b7fd4);
		background-clip: text;
		color: transparent;
	}

	.menu kbd {
		margin-left: auto;
		padding: 0 0.3rem;
		border: 1px solid var(--hairline);
		border-radius: 4px;
		font-family: var(--ui);
		font-size: 0.6rem;
		color: var(--fg-faint);
	}
</style>
