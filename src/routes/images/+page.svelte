<script lang="ts">
	import { onMount, tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { SvelteSet } from 'svelte/reactivity';
	import { dev } from '$app/environment';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { replaceState } from '$app/navigation';
	import { findOrphanedImages, flattenStoryImages } from '$lib/storyImages';
	import type { Chapter } from '$lib/story';
	import { husam } from '$lib/outlines/husam';
	import { storyImg } from '$lib/img';
	import { openLightbox } from '$lib/imageLightbox.svelte';
	import { deleteGalleryItems, editUi, permanentlyDeleteImage } from '$lib/editUi.svelte';
	import type { GalleryDeleteItem } from '$lib/galleryDelete';
	import { ensureStars, isStarred } from '$lib/imageStarsUi.svelte';
	import { openImageMenu } from '$lib/imageMenu.svelte';
	import {
		PIC_SOURCES,
		conceptPictures,
		cuePicture,
		l3kPicture,
		orphanPicture,
		pictureSrc,
		sourceLabel,
		type PicSource,
		type Picture
	} from '$lib/pictures';
	import { masonry } from '$lib/masonry';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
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
		CONCEPT_THEMES,
		conceptColumn,
		conceptJobLink,
		conceptPeriod,
		conceptPlace,
		conceptPrompt,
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
	type Tab = 'stills' | 'concept';
	let tab = $state<Tab>(page.url.searchParams.get('tab') === 'concept' ? 'concept' : 'stills');
	function setTab(t: Tab) {
		if (tab === t) return;
		tab = t;
		source = '';
		kind = '';
		theme = '';
		selecting = false;
		selected.clear();
		const url = new URL(page.url);
		if (t === 'concept') url.searchParams.set('tab', 'concept');
		else url.searchParams.delete('tab');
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

	/** The list as the page holds it: grades and removals change here at once, and are saved to concept.json in dev. */
	let art = $state<Picture[]>(conceptPictures(CONCEPT_ART.map((a) => ({ ...a }))));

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
	const stills = $derived([
		...cues.filter((im) => !editUi.removedCueIds.has(im.slot.id)).map(cuePicture).filter(present),
		...husam.images.map(l3kPicture).filter(present),
		...orphans.filter((o) => !editUi.removedOrphanIds.has(o.id)).map(orphanPicture).filter(present)
	]);

	/** Filters; '' is no filter. `source` is a shelf (or "starred") on the stills tab, a model on the concept tab. */
	let theme = $state('');
	let nation = $state('');
	let who = $state('');
	let period = $state('');
	let source = $state('');
	let kind = $state<'' | ConceptKind>('');
	let query = $state('');
	const peopleOf = (a: Picture) => a.people ?? (a.person ? [a.person] : []);
	const starred = (a: Picture) => !!a.still && isStarred(a.still.starKey);
	/** The tab's pictures before the filters. Unused files show only when asked for. */
	const hung = $derived(
		tab === 'concept'
			? art.filter((a) => !a.hidden)
			: stills.filter((a) => (source === 'unused') === (a.source === 'unused'))
	);
	const matchSource = (a: Picture) =>
		!source || (source === 'starred' ? starred(a) : tab === 'concept' ? a.model === source : a.source === source);
	const picked = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return hung.filter(
			(a) =>
				matchSource(a) &&
				(!kind || a.kind === kind) &&
				(!theme || a.themes?.includes(theme)) &&
				(!nation || a.nations?.includes(nation)) &&
				(!who || peopleOf(a).includes(who)) &&
				(!period || conceptPeriod(a) === period) &&
				(!q ||
					[a.id, a.title, a.subject, a.episode, a.model, ...peopleOf(a).map(nameOf)]
						.join(' ')
						.toLowerCase()
						.includes(q))
		);
	});
	const filtersOn = $derived([theme, nation, who, period, source, kind].filter(Boolean).length);
	/** What the source filter offers on this tab, with counts. */
	const sources = $derived.by(() => {
		if (tab === 'concept') {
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

	/** Labels printed on every tile, chosen by the reader and remembered: the period, the age, the nations. */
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
		const sorted = picked.toSorted((a, b) => orderOf(a) - orderOf(b) || yearOf(a) - yearOf(b)).slice(0, limit);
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
	const tagCount = (key: 'themes' | 'nations', id: string) => hung.filter((a) => a[key]?.includes(id)).length;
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
			.map((g) => ({ key: g.id, label: g.label, items: picked.filter((a) => g.of(a).includes(g.id)) }))
			.filter((g) => g.items.length);
		const rest = picked.filter((a) => !from.some((g) => g.of(a).includes(g.id)));
		if (from.length && rest.length) out.push({ key: '', label: ko ? '그 밖' : 'Untagged', items: rest });
		return out;
	});
	/** The pictures in the chosen order. Ones with no year, or no episode, go last and keep the order they were added in. */
	const shown = $derived(
		order === 'time'
			? picked.toSorted((a, b) => orderOf(a) - orderOf(b) || yearOf(a) - yearOf(b))
			: order === 'episode'
				? picked.toSorted((a, b) => placeOf(a) - placeOf(b) || yearOf(a) - yearOf(b))
				: order === 'grade'
					? picked.toSorted((a, b) => (b.grade ?? 0) - (a.grade ?? 0) || yearOf(a) - yearOf(b))
					: picked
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
	/** The mark whose pictures are crossing the upper part of the screen. */
	const here = $derived.by(() => {
		const y = scrollY; // the dependency: the wall's top moves with every scroll
		const line = viewH * 0.35 - (y >= 0 && gridEl ? gridEl.getBoundingClientRect().top : 0);
		let cur = marks[0]?.key ?? '';
		let sub = '';
		for (const m of marks) {
			if ((anchors.get(m.key) ?? Infinity) <= line) cur = m.key;
		}
		const m = marks.find((x) => x.key === cur);
		for (const x of m?.subs ?? []) if ((anchors.get(x.key) ?? Infinity) <= line) sub = x.key;
		return { era: cur, sub };
	});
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
		stills: stills.filter((a) => a.source !== 'unused').length,
		concept: art.filter((a) => !a.hidden).length
	});

	/*
	 * Thousands of stills: the wall is hung a stretch at a time and grows as the reader nears its
	 * end, so the server sends a small page and the browser lays out dozens of tiles, not thousands.
	 */
	const STRETCH = 120;
	let limit = $state(STRETCH);
	$effect(() => {
		void tab;
		void order;
		void picked;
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
	type Grade = (typeof GRADES)[number];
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

	function say(text: string, undo?: () => void) {
		clearTimeout(noteTimer);
		note = { text, undo };
		noteTimer = setTimeout(() => (note = null), undo ? 7000 : 3500);
	}

	async function save(a: Picture, change: { grade?: Grade | null; hidden?: boolean }): Promise<boolean> {
		try {
			const res = await fetch(resolve('/api/concept'), {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ id: a.id, ...change })
			});
			if (!res.ok) throw new Error(String(res.status));
			return true;
		} catch {
			say(ko ? '저장하지 못했다.' : 'Could not save that.');
			return false;
		}
	}

	function openMenu(a: Picture, x: number, y: number) {
		const w = 216;
		const h = 150;
		const left = Math.max(8, Math.min(x, innerWidth - w - 8));
		const top = Math.max(8, Math.min(y, innerHeight - h - 8));
		hot = null;
		menu = { art: a, x: left, y: top, ox: `${x - left}px`, oy: `${y - top}px` };
		requestAnimationFrame(() => menuEl?.focus());
	}

	const closeMenu = () => {
		if (armed) menu = null;
	};

	async function setGrade(a: Picture, g: Grade | null) {
		if (!armed) return;
		const before = a.grade;
		closeMenu();
		if (before === (g ?? undefined)) return;
		a.grade = g ?? undefined;
		just = a.id;
		setTimeout(() => just === a.id && (just = null), 700);
		if (!(await save(a, { grade: g }))) a.grade = before;
	}

	async function remove(a: Picture) {
		if (!armed) return;
		closeMenu();
		leaving = a.id;
		try {
			// before the save: the reload it causes can come back sooner than its answer
			sessionStorage.setItem(UNDO_KEY, JSON.stringify({ id: a.id, at: Date.now() }));
		} catch {
			/* private mode: the offer just does not outlive a reload */
		}
		const saved = save(a, { hidden: true });
		await new Promise((r) => setTimeout(r, 280));
		a.hidden = true;
		leaving = null;
		if (!(await saved)) {
			a.hidden = false;
			sessionStorage.removeItem(UNDO_KEY);
			return;
		}
		offerUndo(a.id);
	}

	/* Saving rewrites concept.json, and in dev that reloads this page's code under it. The offer to
	   undo a removal is kept for a few seconds outside the component, so it is still there after. */
	const UNDO_KEY = 'kingdom:concept-undo';
	function offerUndo(id: string) {
		const a = art.find((x) => x.id === id);
		if (!a) return;
		say(ko ? `“${titleOf(a)}” 내렸다.` : `Removed “${titleOf(a)}”.`, async () => {
			note = null;
			sessionStorage.removeItem(UNDO_KEY);
			a.hidden = false;
			if (!(await save(a, { hidden: false }))) a.hidden = true;
		});
	}
	onMount(() => {
		try {
			const kept = JSON.parse(sessionStorage.getItem(UNDO_KEY) ?? 'null') as { id: string; at: number } | null;
			if (kept && Date.now() - kept.at < 6000) offerUndo(kept.id);
		} catch {
			/* nothing kept */
		}
	});

	function oncontext(e: MouseEvent, a: Picture) {
		if (a.still && stillMenu(e, a)) return;
		e.preventDefault();
		if (!menu) openMenu(a, e.clientX, e.clientY);
	}

	/** In edit mode a still opens the site's image menu (star, download, delete), as it does everywhere. */
	function stillMenu(e: MouseEvent, a: Picture): boolean {
		const s = a.still!;
		if (!editUi.enabled || !s.starKey) return false;
		const locked = isStarred(s.starKey);
		return openImageMenu(e, {
			label: a.id,
			src: s.src,
			starKey: s.starKey,
			remove:
				locked || s.kind === 'l3k'
					? undefined
					: () => {
							const item = deleteItemOf(a);
							if (item) permanentlyDeleteImage(item);
						},
			removeHint: locked ? 'Starred stills cannot be deleted' : undefined
		});
	}

	/** A finger held still on a picture opens the same menu (iOS sends no contextmenu). */
	function ondown(e: PointerEvent, a: Picture) {
		if (e.pointerType === 'mouse') return;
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
		else if (dev && !menu.art.still && /^[1-5]$/.test(e.key)) void setGrade(menu.art, Number(e.key) as Grade);
		else if (dev && !menu.art.still && e.key === '0') void setGrade(menu.art, null);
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
	let promptOf = $state<{ art: Picture; text: string | null; loading: boolean } | null>(null);
	/** A still keeps its prompt on its slot; a concept picture's is loaded from concept-prompts.json. */
	const promptFor = async (a: Picture) => (a.still ? (a.still.prompt ?? null) : conceptPrompt(a));
	let promptDialog = $state<HTMLDialogElement | null>(null);

	async function showPrompt(a: Picture) {
		if (!armed) return;
		closeMenu();
		promptOf = { art: a, text: null, loading: true };
		promptDialog?.showModal();
		const text = await promptFor(a).catch(() => null);
		if (promptOf?.art === a) promptOf = { art: a, text, loading: false };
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
		if (held) {
			held = false;
			return;
		}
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

	function step(by: number) {
		if (!open) return;
		const i = shown.indexOf(open);
		open = shown[(i + by + shown.length) % shown.length];
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowRight') step(1);
		else if (e.key === 'ArrowLeft') step(-1);
	}
</script>

<svelte:window onclick={outside} onpointerup={onup} onpointercancel={onup} bind:scrollY bind:innerHeight={viewH} />

<svelte:head>
	<title>{ko ? '그림' : 'Images'}{tab === 'concept' ? (ko ? ' · 콘셉트' : ' · Concept') : ''} · King for All</title>
	<meta
		name="description"
		content={ko
			? '연대기의 모든 장면과, 미드저니로 그린 콘셉트 아트.'
			: 'Every still in the chronicle, and the concept art made in Midjourney.'}
	/>
</svelte:head>

{#snippet tile(a: Picture)}
	{@const src = pictureSrc(a)}
		<button
			type="button"
			class="tile"
			class:leaving={leaving === a.id}
			class:picked={menu?.art === a || selected.has(a.key)}
			style:--tone={a.still?.tone}
			onclick={(e) => show(a, e.currentTarget)}
			oncontextmenu={(e) => oncontext(e, a)}
			onpointerdown={(e) => ondown(e, a)}
			onpointermove={onmove}
			onpointerup={onup}
			onpointercancel={onup}
		>
			{#if a.still && !blocked.has(a.key)}
				<img
					{...storyImg(a.still.src, { kind: 'thumb', alt: titleOf(a), sizes: '(max-width: 600px) 50vw, 24rem', widths: [256, 384, 640] })}
					style:aspect-ratio={a.ratio}
					onerror={() => (blocked = new Set(blocked).add(a.key))}
				/>
			{:else if src && !blocked.has(a.key)}
				<img
					{src}
					alt={titleOf(a)}
					loading="lazy"
					decoding="async"
					style:aspect-ratio={a.ratio}
					onerror={() => (blocked = new Set(blocked).add(a.key))}
				/>
			{:else}
				<span class="missing" style:aspect-ratio={a.ratio ?? 0.8}>
					{#if a.url && !a.file}<span class="missing-note">Not saved yet: Midjourney blocks its images off its own site</span>{/if}
				</span>
			{/if}
			{#if labelsOf(a).length}
				<span class="tags">{#each labelsOf(a) as l, k (k)}<span>{l}</span>{/each}</span>
			{/if}
			<span class="cap">
				<span class="title">{titleOf(a)}</span>
				<span class="subject">{a.subject}</span>
				<span class="meta">
					{#if order !== 'added' && a.year != null}<span class="when">{yearLabel(a.year)}</span>{/if}
					<span class="src">{sourceLabel(a, ko)}</span>
					{#if a.grade}
						<span class="pips" class:pop={just === a.id} role="img" aria-label={ko ? `점수 ${a.grade}` : `Grade ${a.grade} of 5`}>
							{#each GRADES as n (n)}<i class:on={n <= a.grade}></i>{/each}
						</span>
					{/if}
				</span>
			</span>
			{#if a.still && isStarred(a.still.starKey)}<span class="star" aria-label={ko ? '별표' : 'Starred'}>★</span>{/if}
			{#if selecting && a.still}<span class="check" class:on={selected.has(a.key)} class:locked={!canPick(a)} aria-hidden="true"></span>{/if}
		</button>
{/snippet}

{#snippet wall(items: Picture[], onlayout?: (tops: number[], node: HTMLElement) => void)}
	<ul class="grid" use:masonry={{ onlayout }}>
		{#each items as a (a.key)}
			<li data-ratio={a.ratio ?? 0.8}>
				{@render tile(a)}
			</li>
		{/each}
	</ul>
{/snippet}

<main class="concept">
	<SiteNavSpace />

	<header class="head">
		<h1>{ko ? '그림' : 'Images'}</h1>
		<p class="lede">
			{#if tab === 'concept'}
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

	{#if tabCount.stills || tabCount.concept}
		<div class="bar">
			<div class="kinds" role="tablist">
				<button type="button" role="tab" aria-selected={tab === 'stills'} onclick={() => setTab('stills')}>
					{ko ? '장면' : 'Stills'} <span class="n">{tabCount.stills}</span>
				</button>
				<button type="button" role="tab" aria-selected={tab === 'concept'} onclick={() => setTab('concept')}>
					{ko ? '콘셉트' : 'Concept'} <span class="n">{tabCount.concept}</span>
				</button>
			</div>

			<div class="tools">
				<label class="field search">
					<span class="material-symbols-outlined" aria-hidden="true">search</span>
					<input type="search" placeholder={ko ? '찾기' : 'Search'} aria-label={ko ? '그림 찾기' : 'Search pictures'} bind:value={query} />
				</label>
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

				<details class="pop">
					<summary class:on={filtersOn}>
						{ko ? '거르기' : 'Filter'}{#if filtersOn}<b>{filtersOn}</b>{/if}
					</summary>
					<div class="panel">
						<label>
							<span>{tab === 'concept' ? (ko ? '모델' : 'Model') : ko ? '출처' : 'Source'}</span>
							<select bind:value={source} class:on={source}>
								<option value="">{tab === 'concept' ? (ko ? '모든 모델' : 'Any model') : ko ? '이야기에 쓴 장면' : 'In the story'}</option>
								{#each sources as x (x.id)}
									<option value={x.id}>{x.label} · {x.count}</option>
								{/each}
							</select>
						</label>
						{#if tab === 'concept'}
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
						{#if filtersOn}
							<button
								type="button"
								class="clear"
								onclick={() => ((theme = ''), (nation = ''), (who = ''), (period = ''), (source = ''), (kind = ''))}
							>
								{ko ? '모두 지우기' : 'Clear all'} <span class="n">{picked.length}</span>
							</button>
						{/if}
					</div>
				</details>

				<details class="pop">
					<summary class:on={labelsOn}>
						{ko ? '이름표' : 'Labels'}{#if labelsOn}<b>{labelsOn}</b>{/if}
					</summary>
					<div class="panel">
						{#each LABEL_KEYS as k (k.id)}
							<label class="check">
								<input type="checkbox" bind:checked={labels[k.id]} onchange={remember} />
								<span class="what">{ko ? k.ko : k.en}<small>{ko ? k.hintKo : k.hint}</small></span>
							</label>
						{/each}
					</div>
				</details>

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
		</div>
	{/if}

	{#if !hung.length}
		<section class="empty">
			<p>{ko ? '아직 걸린 그림이 없다. 고른 그림이 곧 여기 걸린다.' : 'Nothing is hung here yet. The starred pieces are on their way.'}</p>
			<div class="ghosts" aria-hidden="true">
				{#each [1.25, 0.8, 1, 0.7] as r, i (i)}
					<span style:aspect-ratio={1 / r}></span>
				{/each}
			</div>
		</section>
	{:else if !shown.length}
		<p class="none">{ko ? '이 갈래에는 아직 그림이 없다.' : 'Nothing under this heading yet.'}</p>
	{:else if order === 'time'}
		{@render wall(shown.slice(0, limit), (t, node) => {
			tops = t;
			gridEl = node;
		})}
	{:else if order === 'nation' && layout === 'columns'}
		{#each blocks as b (b.key)}
			<h2 class="ep">{b.label} {#if b.span}<span class="ep-year">{b.span}</span>{/if}</h2>
			{#if b.cols.length}
				<div class="cols" style:--n={b.cols.length}>
					{#each b.cols as c (c.id)}
						<section class="col" class:bare={!c.items.length}>
							<h3>{c.label} <span class="n">{c.items.length}</span></h3>
							{#each c.items as a (a.key)}
								<div class="cell" style:aspect-ratio={a.ratio ?? 0.8}>{@render tile(a)}</div>
							{/each}
						</section>
					{/each}
				</div>
			{/if}
			{#if b.loose.length}
				{#if b.cols.length}<h3 class="loose">{ko ? '나라가 정해지지 않은 그림' : 'No nation named'}</h3>{/if}
				{@render wall(b.loose)}
			{/if}
		{/each}
	{:else if order === 'theme' || order === 'nation' || order === 'person'}
		{#each budget(tagged) as g (g.key)}
			<h2 class="ep">{g.label} <span class="ep-year">{g.items.length}</span></h2>
			{@render wall(g.items)}
		{/each}
	{:else}
		{#each budget(groups) as g (g.key)}
			{#if order === 'episode'}
				<h2 class="ep">
					{#if g.ep}
						<a href={`${resolve(READ_PATH)}?${EP_QUERY}=${g.ep.slug}`}>{ko && g.ep.ko ? g.ep.ko : g.ep.title}</a>
						<span class="ep-year">{g.ep.year}</span>
					{:else}
						{ko ? '회차 미정' : 'No episode yet'}
					{/if}
				</h2>
			{/if}
			{@render wall(g.items)}
		{/each}
	{/if}

	{#if limit < total}
		{#key limit}<div class="more" aria-hidden="true" {@attach more}></div>{/key}
	{/if}

	{#if order === 'time' && marks.length > 1}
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
		{#if dev && !a.still}
		<div class="grades" role="group" onpointerleave={() => (hot = null)}>
			{#each GRADES as n (n)}
				<button
					type="button"
					role="menuitemradio"
					aria-checked={a.grade === n}
					aria-label={ko ? `${n}점` : `Grade ${n}`}
					class:lit={n <= (hot ?? a.grade ?? 0)}
					style:--i={n}
					onpointerenter={() => (hot = n)}
					onfocus={() => (hot = n)}
					onclick={() => setGrade(a, n)}
				>
					{n}
				</button>
			{/each}
		</div>
		{#if a.grade}
			<button type="button" role="menuitem" class="row" onclick={() => setGrade(a, null)}>
				<span class="material-symbols-outlined" aria-hidden="true">backspace</span>
				{ko ? '점수 지우기' : 'Clear grade'}
			</button>
		{/if}
		{/if}
		<button type="button" role="menuitem" class="row" onclick={() => showPrompt(a)}>
			<span class="material-symbols-outlined" aria-hidden="true">notes</span>
			{ko ? '프롬프트 보기' : 'View the prompt'}
		</button>
		<button type="button" role="menuitem" class="row" onclick={() => copyPrompt(a)}>
			<span class="material-symbols-outlined" aria-hidden="true">content_copy</span>
			{ko ? '프롬프트 복사' : 'Copy the prompt'}
		</button>
		{#if conceptJobLink(a)}
			<a role="menuitem" class="row" href={conceptJobLink(a)} target="_blank" rel="noopener" onclick={() => closeMenu()}>
				<span class="material-symbols-outlined" aria-hidden="true">open_in_new</span>
				{ko ? '미드저니에서 열기' : 'Open in Midjourney'}
			</a>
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
		{/if}
		{#if dev && !a.still}
			<button type="button" role="menuitem" class="row danger" onclick={() => remove(a)}>
				<span class="material-symbols-outlined" aria-hidden="true">delete</span>
				{ko ? '이 그림 내리기' : 'Remove from the page'}
			</button>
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
	onclose={() => (open = null)}
	onclick={(e) => e.target === dialog && dialog?.close()}
	{onkeydown}
>
	{#if open}
		{@const src = pictureSrc(open)}
		<figure>
			{#if src}<img {src} alt={titleOf(open)} />{/if}
			<figcaption>
				<span class="title">{titleOf(open)}</span>
				<span class="subject">{open.subject}</span>
				{#if personOf(open)}
					<a class="subject" href={`${resolve('/wiki')}?${wikiIdQuery(open.person!)}`}>{personOf(open)}</a>
				{/if}
				<span class="made">{sourceLabel(open, ko)}</span>
				<button type="button" class="prompt-link" onclick={() => open && showPrompt(open)}>
					{ko ? '프롬프트' : 'Prompt'}
				</button>
			</figcaption>
		</figure>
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
	.head,
	.ep,
	.none,
	.empty {
		margin-inline: clamp(0.6rem, 1.2vw, 1.1rem);
	}

	.head {
		max-width: 44rem;
	}

	h1 {
		margin: 1.5rem 0 0.3rem;
		font-family: var(--serif);
		font-size: 1.35rem;
		font-weight: 500;
		line-height: 1.05;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
	}

	.lede {
		margin: 0;
		font-family: var(--serif);
		font-size: 0.86rem;
		line-height: 1.55;
		color: var(--fg-dim);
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

	/* The bar: kinds on the left as plain words, the few controls on the right. */
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.6rem 1.5rem;
		margin: 1rem clamp(0.6rem, 1.2vw, 1.1rem) 0;
		padding-bottom: 0.55rem;
		border-bottom: 1px solid var(--hairline);
		font-family: var(--ui);
		font-size: 0.74rem;
	}

	.kinds {
		display: flex;
		gap: 1.1rem;
	}

	.kinds button {
		padding: 0.15rem 0;
		border: 0;
		border-bottom: 1px solid transparent;
		background: none;
		color: var(--fg-dim);
		font: inherit;
		cursor: pointer;
		transition: color 160ms ease;
	}

	.kinds button:hover {
		color: var(--fg-strong);
	}

	.kinds button[aria-selected='true'] {
		border-bottom-color: var(--fg-strong);
		color: var(--fg-strong);
	}

	.kinds .n {
		margin-left: 0.2rem;
		opacity: 0.55;
		font-variant-numeric: tabular-nums;
	}

	.tools {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.4rem 1.3rem;
		color: var(--fg-dim);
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

	.tools select,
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

	.panel select:not(.on) {
		color: var(--fg-dim);
	}

	.tools option {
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

	.pop > summary {
		display: inline-flex;
		align-items: baseline;
		gap: 0.35rem;
		list-style: none;
		cursor: pointer;
		color: var(--fg-dim);
		transition: color 160ms ease;
	}

	.pop > summary::-webkit-details-marker {
		display: none;
	}

	.pop > summary::after {
		content: '';
		width: 0.32rem;
		height: 0.32rem;
		border-right: 1px solid currentColor;
		border-bottom: 1px solid currentColor;
		rotate: 45deg;
		translate: 0 -0.12rem;
		transition: rotate 180ms ease;
	}

	.pop[open] > summary::after {
		rotate: 225deg;
		translate: 0 0.06rem;
	}

	.pop > summary:hover,
	.pop[open] > summary,
	.pop > summary.on {
		color: var(--fg-strong);
	}

	.pop > summary b {
		min-width: 1.05rem;
		padding: 0 0.3rem;
		border-radius: var(--radius-pill);
		background: rgb(255 255 255 / 0.16);
		font-size: 0.64rem;
		font-weight: 500;
		line-height: 1.25rem;
		text-align: center;
	}

	.panel {
		position: absolute;
		z-index: 30;
		top: calc(100% + 0.6rem);
		right: 0;
		display: grid;
		gap: 0.7rem;
		min-width: 15rem;
		padding: 0.9rem 1rem;
		border: 1px solid var(--hairline);
		border-radius: 10px;
		background: rgb(14 14 14 / 0.96);
		backdrop-filter: blur(14px);
		box-shadow: 0 18px 40px rgb(0 0 0 / 0.6);
	}

	.panel label {
		display: grid;
		gap: 0.2rem;
	}

	.panel select {
		width: 100%;
	}

	.panel .check {
		display: flex;
		align-items: flex-start;
		gap: 0.6rem;
		cursor: pointer;
		color: var(--fg-strong);
	}

	.panel .check input {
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

	/* The words a reader asked for: period, age, nation, always shown at the top of a tile. */
	.tags {
		position: absolute;
		z-index: 1;
		inset: 0.45rem 0.45rem auto;
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		pointer-events: none;
	}

	.tags span {
		padding: 0.12rem 0.5rem;
		border-radius: var(--radius-pill);
		background: rgb(0 0 0 / 0.55);
		backdrop-filter: blur(6px);
		color: rgb(255 255 255 / 0.9);
		font-family: var(--ui);
		font-size: 0.62rem;
		letter-spacing: 0.02em;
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

	.ep a {
		color: inherit;
		text-decoration: none;
	}

	.ep a:hover {
		text-decoration: underline;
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
		margin: 0.9rem 0 0;
		padding: 0;
		list-style: none;
		background: #000;
	}

	.grid li {
		position: absolute;
		overflow: hidden;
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

	.cap .title {
		color: #fff;
	}

	.cap .subject,
	.cap .when {
		color: rgb(255 255 255 / 0.78);
	}

	.cap .pips i:not(.on) {
		background: rgb(255 255 255 / 0.3);
	}

	.meta {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 0.8rem;
	}

	/* The grade: five small dots under the caption, as many filled as the grade. */
	.pips {
		display: inline-flex;
		gap: 3px;
	}

	.pips i {
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--fg-dim) 28%, transparent);
	}

	.pips i.on {
		background: var(--grade);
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
		aspect-ratio: 1;
		border: 1px solid var(--hairline);
		border-radius: 50%;
		background: none;
		color: var(--fg-dim);
		font-family: var(--serif);
		font-size: 0.86rem;
		font-variant-numeric: lining-nums;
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

	.grades button.lit {
		border-color: var(--grade);
		background: var(--grade);
		color: #fff;
	}

	.grades button:hover,
	.grades button:focus-visible {
		scale: 1.12;
		outline: none;
	}

	.grades button[aria-checked='true'] {
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--grade) 35%, transparent);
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

	.check.locked {
		opacity: 0.35;
	}

	.field.search {
		gap: 0.3rem;
	}

	.field.search .material-symbols-outlined {
		font-size: 1rem;
		opacity: 0.7;
	}

	.field.search input {
		width: 8rem;
		padding: 0.25rem 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		outline: none;
	}

	.tool-btn {
		padding: 0.3rem 0.7rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 0.74rem;
		cursor: pointer;
	}

	.tool-btn.on {
		border-color: currentColor;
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

	.viewer img {
		max-width: min(94vw, 110rem);
		max-height: calc(100dvh - 7rem);
		border-radius: 4px;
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
</style>
