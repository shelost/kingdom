<script lang="ts">
	import { resolve } from '$app/paths';
	import { arcPageId, episodeChapterLabel, episodeNumber, isFlashEntry, isPlate, isPrologue, entryId } from '$lib/story';
	import { chapters as withImages } from '$lib/storyWithImages';
	import { loadEntryScript, loadWholeScript, scriptFailed, scriptPending } from '$lib/storyScript.svelte';
	import { currentLevel } from '$lib/level.svelte';
	import { chapterHeadedBy, episodeCrumbs, tocAnchor } from '$lib/tocTree';
	import { reveal } from '$lib/reveal';
	import ImageStack from '$lib/components/ImageStack.svelte';
	import EpisodeThumbnail from '$lib/components/EpisodeThumbnail.svelte';
	import EpisodeEnsemble from '$lib/components/EpisodeEnsemble.svelte';
	import ArcEffects from '$lib/components/ArcEffects.svelte';
	import { effectsInEpisode } from '$lib/episodeArcs';
	import MapExcerpt from '$lib/components/MapExcerpt.svelte';
	import EpisodeTitleCard from '$lib/components/EpisodeTitleCard.svelte';
	import { titleCardBakesTagline, titleLogoSrc } from '$lib/titleLogos';
	import { staticAsset } from '$lib/staticAsset.svelte';
	import PartTitle from '$lib/components/PartTitle.svelte';
	import DivisionTitle from '$lib/components/DivisionTitle.svelte';
	import AboutBlurb from '$lib/components/AboutBlurb.svelte';
	import HiddenStills from '$lib/components/HiddenStills.svelte';
	import ScenesPanel from '$lib/components/ScenesPanel.svelte';
	import WidgetsPanel from '$lib/components/WidgetsPanel.svelte';
	import { widgetsPinned } from '$lib/pinnedWidgets.svelte';
	import Blocks from '$lib/components/Blocks.svelte';
	import MoviePlay from '$lib/components/MoviePlay.svelte';
	import Screenplay from '$lib/components/Screenplay.svelte';
	import Storyboard from '$lib/components/Storyboard.svelte';
	import EpisodeSwitch from '$lib/components/EpisodeSwitch.svelte';
	import ScriptSelectionMenu from '$lib/components/ScriptSelectionMenu.svelte';
	import SceneSummary from '$lib/components/SceneSummary.svelte';
	import OutlineRail from '$lib/components/OutlineRail.svelte';
	import { buildBeats, withoutTucked, type Beat } from '$lib/beats';
	import OrphanStills from '$lib/components/OrphanStills.svelte';
	import { chatForms } from '$lib/chat';
	import { dialogueUi } from '$lib/dialogueUi.svelte';
	import { withRealImages } from '$lib/storyImages';
	import { editUi } from '$lib/editUi.svelte';
	import type { Attachment } from 'svelte/attachments';
	import { entryForReading } from '$lib/nsfwUi.svelte';
	import { cueDropZone, cueMove, withCueLayout } from '$lib/cueLayout.svelte';
	import {
		reading,
		episodes,
		PROLOGUE_EPISODE_ID,
		episodeNavLabel,
		findStoryHeading,
		isInlineArt,
		isStageMode,
		isDocumentMode,
		loadMode,
		loadViewScope,
		restoreReadingSpot,
		scrollToStoryHeading,
		storyRoot,
		watchReading,
		pageTurn
	} from '$lib/reading.svelte';
	import { episodeContextOf } from '$lib/cinema';
	import NextEpisode from '$lib/components/NextEpisode.svelte';
	import { scriptUi } from '$lib/scriptUi.svelte';
	import { tocUi } from '$lib/tocUi.svelte';
	import { entryCast, episodeHeading, episodeTagline, titlePageTags } from '$lib/entryHead';
	import { entryBullets } from '$lib/summary';
	import { isWarEntry } from '$lib/episodeKinds';
	import { PARTS } from '$lib/episodeDirectory';
	import { onMount } from 'svelte';
	import gsap from 'gsap';
	import type { Chapter, Entry, StackImage } from '$lib/story';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	/* The script arrives one episode at a time ($lib/storyScript). Every entry is here with
	   its stills; an entry's `blocks` are read only once `scriptReady(entry)` says they are on. */
	const chapters = withImages as unknown as Chapter[];

	/** Set once `loadViewScope` has synced the reading state from the URL. */
	let mounted = $state(false);
	let episodesMode = $derived(reading.viewScope === 'episodes');
	/* Until mount the shared reading state still says episode 0 (the foreword);
	   server and hydration both paint the URL's episode from `data` instead. */
	let episodeIndex = $derived(
		mounted || data.episodeIndex < 0 ? reading.episodeIndex : data.episodeIndex
	);
	let currentEp = $derived(episodes[episodeIndex]);
	let onPrologue = $derived(episodesMode && currentEp?.kind === 'prologue');
	/** The tab and the history entry name the episode that is open (`1 · Queen Sunduk`). */
	let headTitle = $derived(
		episodesMode && currentEp && currentEp.kind !== 'prologue'
			? `${episodeNavLabel(currentEp)} · King for All`
			: 'King for All 삼한왕검'
	);

	/* Fetch what the view reads: the episode on the page, or the whole script for the full
	   scroll and for editing (an edit may reach into any episode). */
	$effect(() => {
		if (!episodesMode || editUi.enabled) {
			void loadWholeScript();
			return;
		}
		const at = episodeIndex;
		const entryAt = (index: number) => {
			const ep = episodes[index];
			return ep?.kind === 'entry' ? chapters[ep.chapterIndex]?.entries[ep.entryIndex] : undefined;
		};
		void loadEntryScript(entryAt(at));
		// the next page is the likeliest turn: have it in hand, unless the line is weak
		if (currentLevel() === 'low') return;
		const ahead = setTimeout(() => {
			for (let i = at + 1; i < episodes.length && i <= at + 3; i++) {
				const next = entryAt(i);
				if (next) {
					void loadEntryScript(next);
					break;
				}
			}
		}, 1200);
		return () => clearTimeout(ahead);
	});
	/** The episode pill is up (and reachable by keyboard). */
	let navLive = $derived(scriptUi.inScript && episodesMode);
	let scriptEl = $state<HTMLElement>();
	let turning = $state(false);
	/** Full-screen cut of Bihyung or the Heaven–Earth King. Opt-in. */
	let movie = $state<Entry | null>(null);
	let movieRun = $state(0);

	/** The page slides with the pill: forward comes from the right, back from the left. */
	$effect(() => {
		const gen = pageTurn.gen;
		const dir = pageTurn.dir;
		if (!gen || !scriptEl || !episodesMode || !dir) return;
		if (reading.mode === 'screenplay' || reading.mode === 'storyboard') return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const node = scriptEl;
		turning = true;
		const tween = gsap.fromTo(
			node,
			{ x: dir * 56, autoAlpha: 0 },
			{
				x: 0,
				autoAlpha: 1,
				duration: 0.72,
				ease: 'power3.out',
				onComplete: () => {
					turning = false;
					gsap.set(node, { clearProps: 'transform,opacity,visibility' });
				}
			}
		);
		return () => {
			tween.kill();
			turning = false;
			gsap.set(node, { clearProps: 'transform,opacity,visibility' });
		};
	});
	/** Part title pages, keyed by the Arc that opens each Part. */
	const PART_BY_ARC = new Map(
		PARTS.filter((p) => chapters.find((ch) => ch.id === p.id)?.part).map((p) => [p.id, p])
	);

	/** Number and titles for the pill, by episode id. */
	const PILL_INFO = new Map(
		chapters.flatMap((ch, ci) =>
			ch.entries.map((en, i): [string, { num: string; title: string; ko?: string }] => [
				entryId(ch.id, en.title),
				{ num: episodeNumber(ci, i), title: en.title, ko: en.subtitle }
			])
		)
	);

	/** The episode under the reading line once its head has scrolled off the top. */
	let pinnedId = $state<string | null>(null);
	/** Last pinned episode, so the pill keeps its words while it slides away. */
	let pillId = $state<string | null>(null);
	let pill = $derived(pillId ? PILL_INFO.get(pillId) : undefined);

	function headScrolledPast(): string | null {
		const root = storyRoot();
		if (!root) return null;
		const line = 80;
		for (const article of root.querySelectorAll<HTMLElement>('article.entry')) {
			const r = article.getBoundingClientRect();
			if (r.top > line || r.bottom < line) continue;
			const head = article.querySelector<HTMLElement>('.entry-head')?.getBoundingClientRect();
			return head && head.height > 0 && head.bottom < 0 ? (article.dataset.storyId ?? null) : null;
		}
		return null;
	}

	function backToHead() {
		const el = pillId ? findStoryHeading(pillId) : null;
		if (el) scrollToStoryHeading(el, 'smooth');
	}
	/** Korean reading: the entry head leads with Korean titles and labels. */
	let koHead = $derived(reading.lang === 'ko');
	/** Bilingual reading: English leads, and the Korean title sits under it. */
	let bothHead = $derived(reading.lang === 'both');
	/* The mode is the layout: the script reads as a manuscript with its figures
	   in the flow and no location cards at all; immersion and cinema keep the
	   sticky stage column beside the text. */
	let inlineImages = $derived(isInlineArt(reading.mode));
	let stageImages = $derived(isStageMode(reading.mode));
	let documentView = $derived(isDocumentMode(reading.mode));

	/** The episode on screen, when it has a full-screen cut worth replaying. */
	let cornerCut = $derived.by(() => {
		if (documentView) return null;
		const id = episodesMode ? (currentEp?.kind === 'entry' ? currentEp.id : null) : reading.entryId;
		if (!id) return null;
		for (const ch of chapters) {
			const entry = ch.entries.find((e) => entryId(ch.id, e.title) === id);
			if (!entry) continue;
			if (scriptPending(entry)) return null;
			if (entry.title === 'Bihyung' || entry.title === 'Heaven–Earth King' || entry.title === 'Back When Tigers Smoked') {
				return { id, entry };
			}
			return null;
		}
		return null;
	});

	function replayCut() {
		const cut = cornerCut;
		if (!cut) return;
		movie = entryForReading(withCueLayout(cut.entry));
		movieRun += 1;
	}

	onMount(() => {
		/* Sync saved mode / view onto state before the watcher. */
		loadMode();
		loadViewScope();
		mounted = true;
		const stopReading = watchReading();
		/* A refresh lands back where the reader was (the loader holds until then). */
		const restoreRaf = requestAnimationFrame(() => requestAnimationFrame(() => restoreReadingSpot()));

		/** In the full scroll, chrome waits until the prologue is behind the reader. */
		const scriptEl = storyRoot();
		let syncRaf = 0;
		const syncInScript = () => {
			if (syncRaf) return;
			syncRaf = requestAnimationFrame(() => {
				syncRaf = 0;
				if (!scriptEl) {
					scriptUi.inScript = true;
					return;
				}
				if (reading.viewScope === 'episodes') {
					scriptUi.inScript = true;
					return;
				}
				/* A TOC jump can briefly look like cover until the measured-Y scroll
				   lands — keep chrome up so the panel does not retract. */
				if (tocUi.jumping) {
					scriptUi.inScript = true;
					return;
				}
				/* Hysteresis so chrome does not chatter when the cover edge
				   sits on the threshold. */
				const top = scriptEl.getBoundingClientRect().top;
				const vh = window.innerHeight;
				scriptUi.inScript = scriptUi.inScript ? top < vh * 0.98 : top < vh * 0.88;
			});
		};

		let pillRaf = 0;
		const syncPill = () => {
			if (pillRaf) return;
			pillRaf = requestAnimationFrame(() => {
				pillRaf = 0;
				pinnedId = headScrolledPast();
				if (pinnedId) pillId = pinnedId;
			});
		};

		syncInScript();
		syncPill();

		window.addEventListener('scroll', syncInScript, { passive: true });
		window.addEventListener('resize', syncInScript);
		window.addEventListener('scroll', syncPill, { passive: true });
		window.addEventListener('resize', syncPill);

		return () => {
			stopReading();
			cancelAnimationFrame(restoreRaf);
			if (syncRaf) cancelAnimationFrame(syncRaf);
			if (pillRaf) cancelAnimationFrame(pillRaf);
			window.removeEventListener('scroll', syncInScript);
			window.removeEventListener('resize', syncInScript);
			window.removeEventListener('scroll', syncPill);
			window.removeEventListener('resize', syncPill);
			scriptUi.inScript = false;
		};
	});

	/**
	 * The year each entry is "set in", used to derive ages in the prose.
	 * Entries labelled only "March" / "October" inherit the previous entry's
	 * year; a chapter that opens that way falls back to its range start.
	 */
	function entryYears(ch: Chapter): (number | null)[] {
		const fallback = Number(ch.range?.match(/-?\d+/)?.[0]) || null;
		let last: number | null = fallback;
		return ch.entries.map((en) => {
			const n = Number(en.year);
			if (en.year.trim() !== '' && Number.isFinite(n)) last = n;
			return last;
		});
	}

	/**
	 * Flatten beat-anchored images into one sticky stack, tagged with beatIndex.
	 * Takes the beats the entry is already rendering so the stack and the prose
	 * can never disagree about which art belongs to which beat.
	 */
	function stackImages(beats: Beat[]): StackImage[] {
		return beats.flatMap((beat, bi) => beat.images.map((im) => ({ ...im, beatIndex: bi })));
	}

	const yearsByChapter = new Map(chapters.map((ch) => [ch.id, entryYears(ch)]));

	/** Farthest an inline figure drifts from its place in the flow, in px. */
	const PARALLAX_PX = 14;
	/** Figures the drift applies to: script-mode art, solo-flashback art and the episode poster. */
	const PARALLAX_TARGETS = '.inline-art, .fb-art, .entry-thumb';

	/**
	 * Inline figures float a little slower than the prose. Each wrapper is
	 * measured (it never moves) and its child is shifted through the CSS
	 * `translate` property via `--parallax-y`, so the read never sees its own
	 * write and nothing reflows. One passive scroll listener, one rAF write
	 * pass, and only for wrappers an IntersectionObserver reports on screen.
	 */
	const parallax: Attachment<HTMLElement> = (root) => {
		const motion = matchMedia('(prefers-reduced-motion: reduce)');
		const onScreen = new Set<HTMLElement>();
		let raf = 0;

		const update = () => {
			raf = 0;
			const vh = innerHeight;
			const shifts = [...onScreen].map((el) => {
				const r = el.getBoundingClientRect();
				const t = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
				return [el, Math.max(-1, Math.min(1, t))] as const;
			});
			for (const [el, t] of shifts) {
				el.style.setProperty('--parallax-y', `${(-t * PARALLAX_PX).toFixed(1)}px`);
				el.style.setProperty('--parallax-t', t.toFixed(3));
			}
		};
		const schedule = () => {
			if (!raf && !motion.matches) raf = requestAnimationFrame(update);
		};

		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					const el = e.target as HTMLElement;
					if (e.isIntersecting) onScreen.add(el);
					else onScreen.delete(el);
				}
				schedule();
			},
			{ rootMargin: '25% 0px' }
		);

		const observed = new Set<HTMLElement>();
		const collect = () => {
			const now = new Set(root.querySelectorAll<HTMLElement>(PARALLAX_TARGETS));
			for (const el of observed) {
				if (now.has(el)) continue;
				io.unobserve(el);
				observed.delete(el);
				onScreen.delete(el);
			}
			for (const el of now) {
				if (observed.has(el)) continue;
				io.observe(el);
				observed.add(el);
			}
		};
		let collectRaf = 0;
		const mo = new MutationObserver(() => {
			if (!collectRaf)
				collectRaf = requestAnimationFrame(() => {
					collectRaf = 0;
					collect();
				});
		});

		const onMotion = () => {
			if (!motion.matches) return schedule();
			for (const el of observed) {
				el.style.removeProperty('--parallax-y');
				el.style.removeProperty('--parallax-t');
			}
		};

		collect();
		mo.observe(root, { childList: true, subtree: true });
		addEventListener('scroll', schedule, { passive: true });
		addEventListener('resize', schedule);
		motion.addEventListener('change', onMotion);

		return () => {
			if (raf) cancelAnimationFrame(raf);
			if (collectRaf) cancelAnimationFrame(collectRaf);
			io.disconnect();
			mo.disconnect();
			removeEventListener('scroll', schedule);
			removeEventListener('resize', schedule);
			motion.removeEventListener('change', onMotion);
		};
	};
</script>

<!-- The description, share card and canonical address of each episode come from $lib/server/share. -->
<svelte:head>
	<title>{headTitle}</title>
</svelte:head>

<main>
	{#if !episodesMode || onPrologue}
		<!-- ————— prologue: Heewon's note before the story. In episodes mode this is episode 0. ————— -->
		<section class="prologue" data-story-id={PROLOGUE_EPISODE_ID}>
			<p class="prologue-kicker">{koHead ? 'Foreword' : '서문'}</p>
			<h1 class="prologue-title">{koHead ? '서문' : 'Foreword'}</h1>
			<AboutBlurb />
		</section>
	{/if}

	<!-- Script: chapters after the prologue — fixed chrome waits on this region. -->
	<div
		data-story-root
		bind:this={scriptEl}
		class="script"
		class:is-turning={turning}
		class:episodes={episodesMode}
		class:images-inline={inlineImages}
		class:cue-picking={editUi.enabled && !!cueMove.slotId}
		{@attach parallax}
		{@attach cueDropZone}
	>
		{#if editUi.enabled && cueMove.slotId}
			<div class="cue-move-bar" role="status">
				Moving <b>{cueMove.slotId}</b>: click the block it should open above.
				<button type="button" onclick={() => (cueMove.slotId = null)}>Cancel</button>
			</div>
		{/if}
		{#each chapters as chapter, ci (chapter.id)}
			{#if !episodesMode || chapter.id === currentEp?.chapterId}
				{@const part = PART_BY_ARC.get(chapter.id)}
				{#if part && (!episodesMode || currentEp?.kind === 'part')}
					<PartTitle {part} ko={koHead} />
				{/if}
				{#if !isPrologue(chapter) && (!episodesMode || (currentEp?.kind === 'arc' && currentEp.chapterId === chapter.id))}
					<DivisionTitle scale="arc" arcIndex={ci} storyId={arcPageId(chapter.id)} ko={koHead} />
				{/if}
				{#if episodesMode && currentEp?.kind === 'chapter' && currentEp.chapterId === chapter.id}
					<DivisionTitle
						scale="chapter"
						arcIndex={ci}
						storyId={currentEp.id}
						section={chapter.entries[currentEp.entryIndex]?.title}
						ko={koHead}
					/>
				{/if}
				{#if !episodesMode || currentEp?.kind === 'entry'}
				<section class="chapter" data-story-id={chapter.id}>
					{#each chapter.entries as entry, i (chapter.id + i)}
							{#if !episodesMode || (chapter.id === currentEp?.chapterId && i === currentEp?.entryIndex)}
							{#if scriptPending(entry)}
							<!-- The episode's script is on its way: hold its place. -->
							<article class="entry script-wait" data-story-id={entryId(chapter.id, entry.title)} aria-busy={!scriptFailed(entry)}>
								{#if scriptFailed(entry)}
									<p class="script-lost">
										{koHead ? '이 편을 불러오지 못했습니다.' : 'This episode did not arrive.'}
										<button type="button" onclick={() => loadEntryScript(entry)}>{koHead ? '다시 시도' : 'Try again'}</button>
									</p>
								{/if}
							</article>
							{:else}
							{@const chapterHead = chapterHeadedBy(chapter.id, entry.title)}
							{@const years = yearsByChapter.get(chapter.id) ?? []}
							<!-- One sanitized copy of the entry per render: beats, the sticky
							     stack and the scene-id source all read from it, so anchors and
							     block indices can never be computed against the unfiltered
							     blocks while the prose shows the filtered ones. -->
							{@const shown = entryForReading(withCueLayout(entry))}
							{@const beats = withRealImages(buildBeats(withoutTucked(shown)), editUi.enabled)}
							{@const images = stackImages(beats)}
							{@const eid = entryId(chapter.id, entry.title)}
							{@const next = episodeContextOf(eid)?.next ?? null}
							{@const cast = entryCast(shown, years[i] ?? null)}
							{@const forms = chatForms(shown.blocks, dialogueUi.style, years[i] ?? null)}
							{@const hoistMap = dialogueUi.style !== 'hybrid' || !isWarEntry(shown)}
							{@const introMap = hoistMap ? shown.blocks.find((b) => b.kind === 'map') : undefined}
							{#if !episodesMode && chapterHead}
								<DivisionTitle
									scale="chapter"
									arcIndex={ci}
									storyId={tocAnchor(chapter.id, chapterHead)}
									section={entry.title}
									ko={koHead}
								/>
							{/if}
							<article
								class="entry"
								class:flash={isFlashEntry(entry)}
								class:title-sequence={chapter.id === 'prologue-samhan'}
								data-story-id={eid}
								data-year={years[i]}
								data-flash={isFlashEntry(entry) ? '1' : undefined}
								data-music={entry.music ?? undefined}
								data-place={entry.place ?? undefined}
								style:--tone={entry.flashTone ?? '#8a8a94'}
							>
								<div class="content-col">
									<header class="entry-head">
										<div class="entry-head-main" use:reveal={{ y: 0 }}>
											<nav class="crumbs arrive" style:--i={0} aria-label="Breadcrumb">
												{#each episodeCrumbs(ci, i, koHead) as crumb, k (k)}
													{#if k}<span class="crumb-caret material-symbols-outlined" aria-hidden="true"
															>chevron_right</span
														>{/if}
													{#if crumb.anchor}
														<a class="crumb crumb-link" href={`${resolve('/books')}#${crumb.anchor}`}
															>{crumb.label}</a
														>
													{:else}
														<span class="crumb">{crumb.label}</span>
													{/if}
												{/each}
											</nav>
											<EpisodeTitleCard {entry} {eid} ko={koHead}>
												{@const logo = titleLogoSrc(entry.title, koHead)}
												{@const heading = episodeHeading(entry, koHead)}
												{@const line = episodeTagline(entry, koHead)}
												{@const chapter = episodeChapterLabel(episodeNumber(ci, i), koHead)}
												{@const kindTags = titlePageTags(entry)}
												<div class="episode">
													{#if chapter}
														<p class="ep-chapter arrive" style:--i={1}>
															<span class="ep-chapter-pill surface">
																{chapter}
																{#if bothHead}
																	<span class="chapter-ko" lang="ko">{episodeChapterLabel(episodeNumber(ci, i), true)}</span>
																{/if}
															</span>
														</p>
													{/if}
													{#if logo}
														<img
															class="title-logo arrive"
															style:--i={2}
															src={staticAsset(logo) ?? logo}
															alt=""
														/>
														<h2 class="sr-only">{heading}</h2>
														{#if bothHead && entry.subtitle && entry.subtitle !== heading}
															<p class="episode-ko arrive" style:--i={2} lang="ko">{entry.subtitle}</p>
														{/if}
													{:else}
														<h2 class="arrive" style:--i={2}>{heading}</h2>
														{#if bothHead && entry.subtitle && entry.subtitle !== heading}
															<p class="episode-ko arrive" style:--i={2} lang="ko">{entry.subtitle}</p>
														{/if}
													{/if}
													{#if line && !titleCardBakesTagline(entry.title, koHead)}
														<p class="episode-tagline arrive" style:--i={3}>{line}</p>
														{#if bothHead && entry.taglineKo && entry.taglineKo !== line}
															<p class="tagline-ko arrive" style:--i={3} lang="ko">{entry.taglineKo}</p>
														{/if}
													{/if}
													{#if kindTags.length}
														<ul class="title-kind-tags arrive" style:--i={4}>
															{#each kindTags as tag (tag.key)}
																<li class="title-kind-tag" data-kind={tag.key}>
																	{koHead ? tag.ko : tag.label}
																	{#if bothHead && tag.ko !== tag.label}<span class="kind-ko" lang="ko">{tag.ko}</span>{/if}
																</li>
															{/each}
														</ul>
													{/if}
													<div class="year arrive" style:--i={5} class:long={entry.year.length > 4}>
														{entry.year}
														{#if entry.sub}<span class="year-sub">{entry.sub}</span>{/if}
													</div>
													{#if !documentView && (entry.title === 'Bihyung' || entry.title === 'Heaven–Earth King' || entry.title === 'Back When Tigers Smoked')}
														<button
															type="button"
															class="movie-play arrive"
															style:--i={6}
															onclick={() => {
																movie = shown;
																movieRun += 1;
															}}
														>
															{koHead ? '이 편을 영화로' : 'Play this episode'}
														</button>
													{/if}
												</div>
											</EpisodeTitleCard>
											{#if introMap?.kind === 'map'}
												<div class="intro-map arrive" style:--i={5}>
													<MapExcerpt
														block={introMap}
														focus={entry.place ?? introMap.places[0]}
														startYear={Number.isFinite(parseInt(entry.year)) ? parseInt(entry.year) : undefined}
													/>
												</div>
											{/if}
										{#each [entryBullets(entry)] as bullets (eid)}
											{#if bullets.length}
												<details class="ai-summary arrive" style:--i={6}>
													<summary>
														{koHead ? 'AI 요약' : 'AI Summary'}
														{#if bothHead}<span class="sum-ko" lang="ko">AI 요약</span>{/if}
													</summary>
													<ul>
														{#each bullets as bl, bi (bi)}
															<li>
																{#if bl.label}
																	<span class="sum-label">
																		{koHead && bl.koLabel ? bl.koLabel : bl.label}
																		{#if bothHead && bl.koLabel && bl.koLabel !== bl.label}
																			<span class="sum-ko" lang="ko">{bl.koLabel}</span>
																		{/if}
																	</span>
																{/if}
																{#if (koHead && bl.koText) || (!koHead && bl.text)}
																	<span class="sum-text">
																		{koHead && bl.koText ? bl.koText : bl.text}
																		{#if bothHead && bl.koText && bl.koText !== bl.text}
																			<span class="sum-ko" lang="ko">{bl.koText}</span>
																		{/if}
																	</span>
																{:else if bl.text || bl.koText}
																	<span class="sum-text">{bl.text || bl.koText}</span>
																{/if}
															</li>
														{/each}
													</ul>
												</details>
											{/if}
										{/each}
										</div>
										{#if cast.length}
											<dl class="props arrive" style:--i={7}>
													<div class="prop">
														<dt>
															<span class="material-symbols-outlined" aria-hidden="true">group</span>
															{koHead ? '등장인물' : 'Characters'}
															{#if bothHead}<span class="sum-ko" lang="ko">등장인물</span>{/if}
														</dt>
														<dd>
															<ul class="cast-list">
																{#each cast as member, j (member.id)}
																	<li use:reveal={120 + j * 45}>
																		<button
																			type="button"
																			class="person cast-chip"
																			data-person={member.id}
																			style:--who={member.color}
																		>
																			{#if member.avatar}
																				<img
																					class="cast-face"
																					class:is-monarch={member.square}
																					class:silhouette={member.silhouette}
																					src={member.avatar}
																					alt=""
																				/>
																			{:else}
																				<span
																					class="cast-face blank"
																					class:is-monarch={member.square}
																					aria-hidden="true"
																					>{(member.ko ?? member.name).slice(0, 1)}</span
																				>
																			{/if}
																			<span class="cast-name">
																				{(koHead && member.ko) || member.name}
																				{#if bothHead && member.ko && member.ko !== member.name}
																					<span class="cast-ko" lang="ko">{member.ko}</span>
																				{/if}
																			</span>
																		</button>
																	</li>
																{/each}
															</ul>
														</dd>
													</div>
											</dl>
										{/if}
										<div class="entry-thumb arrive" style:--i={8}>
											<EpisodeThumbnail
												entry={shown}
												{eid}
												priority={episodesMode || (ci === 0 && i === 0)}
											/>
											<EpisodeEnsemble
												entry={shown}
												{eid}
												year={years[i] ?? null}
												ko={koHead}
											/>
											<HiddenStills entry={shown} />
										</div>
									</header>

									{#if effectsInEpisode(entry.title).length}
										<details class="arc-fx">
											<summary>{koHead ? '이 에피소드가 인물들에게 한 일' : 'What this episode does to them'}</summary>
											<ArcEffects episode={entry.title} ko={koHead} />
										</details>
									{/if}

									<OrphanStills entry={shown} />
									<!-- Side: sticky reel swaps from scrollY. Inline: art immediately before the beat it illustrates.
									     Solo flashback beats carry art inside the mini (via flashImages) so TOC jumps still see cues. -->
									{#if documentView}
										{#if reading.mode === 'screenplay'}
											<Screenplay
												blocks={shown.blocks}
												year={years[i] ?? null}
												title={episodeHeading(entry, koHead)}
												second={episodeTagline(entry, koHead)}
												when={entry.year}
												place={entry.sub ?? ''}
											/>
										{:else}
											<Storyboard
												entry={shown}
												year={years[i] ?? null}
												title={episodeHeading(entry, koHead)}
												second={episodeTagline(entry, koHead)}
												when={entry.year}
												place={entry.sub ?? ''}
											/>
										{/if}
									{:else}
									<div class="beats arrive" style:--i={9}>
									{#each beats as beat, bi (bi)}
										{@const body = introMap
											? beat.blocks.filter((b) => b !== introMap)
											: beat.blocks}
										{@const soloFlash = body[0]?.kind === 'flashback'}
										{@const asMedia =
											inlineImages && beat.images.length > 0 && forms.get(body[0]) === 'post'}
										{@const art = inlineImages && beat.images.length > 0 && !soloFlash && !asMedia}
										{@const sceneStart = bi > 0 && isPlate(body[0])}
										{#if art}
											<!-- No reveal here: inline figures are part of the
											     manuscript, so they are simply present. -->
											<div class="inline-art" class:scene-start={sceneStart}>
												<ImageStack
													images={beat.images}
													inline
													priority={episodesMode ? bi === 0 : ci === 0 && i === 0 && bi === 0}
												/>
											</div>
										{/if}
										{#if body.length}
										<div
											class="text"
											class:first={bi === 0}
											class:scene-start={sceneStart && !art}
											class:has-art={stageImages && beat.images.length > 0}
											data-beat={bi}
											style:--art-n={Math.min(2, Math.max(1, beat.images.length))}
											use:reveal={{ delay: 80, y: 0 }}
										>
											<Blocks
												blocks={body}
												year={years[i]}
												idPrefix={eid}
												sceneFrom={shown.blocks}
												flashImages={inlineImages && soloFlash ? beat.images : undefined}
												media={asMedia ? beat.images : undefined}
												breaking={isWarEntry(shown)}
												weather={shown.weather}
												sky
											/>
										</div>
										{/if}
									{/each}
								</div>
									{/if}
								{#if next}
									<NextEpisode {next} ko={koHead} />
								{/if}
								</div>

								<!-- The stage column belongs to the stage modes. The script
								     has no place banner and no map tile — only its own
								     figures, which ride inline with the prose. -->
								{#if stageImages && (images.length || entry.place || shown.blocks.some((b) => b.kind === 'place'))}
									<aside class="images-col">
										<div class="images-sticky">
											<ScenesPanel
												place={entry.place}
												{images}
												priority={episodesMode || (ci === 0 && i === 0)}
											/>
										</div>
									</aside>
								{/if}

								{#if !documentView && widgetsPinned()}
									<aside class="widgets-col">
										<WidgetsPanel blocks={shown.blocks} year={years[i] ?? null} />
									</aside>
								{/if}
							</article>
							{/if}
							{/if}
					{/each}
				</section>
				{/if}
			{/if}
		{/each}
	</div>

	{#if !episodesMode}
		<footer class="colophon" use:reveal>
			<p>— to be continued —</p>
			<p class="colophon-links">
				<a href={resolve('/wiki')}>Wiki</a>
				<span aria-hidden="true">·</span>
				<a href={resolve('/images')}>Images</a>
				<span aria-hidden="true">·</span>
				<a href={resolve('/grade')}>Grade</a>
			</p>
		</footer>
	{/if}

	<!-- Episodes: the pill is the episode switcher. It grows into the list.
	     The full scroll keeps the old pill: it drops in once the head is gone. -->
	{#if episodesMode}
		<EpisodeSwitch live={navLive} />
	{:else}
		<button
			type="button"
			class="title-pill surface"
			class:in={!!pinnedId}
			aria-hidden={!pinnedId}
			tabindex={pinnedId ? 0 : -1}
			onclick={backToHead}
		>
			{#if pill}
				<span class="pill-num">{episodeChapterLabel(pill.num, koHead)}</span>
				<span class="pill-title">
					{(koHead && pill.ko) || pill.title}
					{#if bothHead && pill.ko && pill.ko !== pill.title}
						<span class="pill-ko" lang="ko">{pill.ko}</span>
					{/if}
				</span>
			{/if}
		</button>
	{/if}
	<ScriptSelectionMenu />
	<SceneSummary live={scriptUi.inScript} />
	<OutlineRail live={scriptUi.inScript} />
	{#if cornerCut}
		<button type="button" class="corner-play" onclick={replayCut} aria-label={koHead ? '다시 재생' : 'Replay'}>
			<span class="material-symbols-outlined" aria-hidden="true">play_arrow</span>
		</button>
	{/if}
	{#if movie}
		{#key movieRun}
			{#if movie.title === 'Back When Tigers Smoked'}
				{#await import('$lib/components/film/FilmPlayer.svelte') then { default: FilmPlayer }}
					<FilmPlayer entry={movie} onclose={() => (movie = null)} />
				{/await}
			{:else}
				<MoviePlay entry={movie} onclose={() => (movie = null)} />
			{/if}
		{/key}
	{/if}
</main>

<style lang="scss">
	/* Shell padding / TOC shift live in (story)/+layout.svelte */

	/* The prologue reads like a letter at the head of the book. */

	.prologue {
		max-width: 38rem;
		margin: 0 auto;
		padding: clamp(6rem, 16vh, 9rem) 1.5rem 4rem;
	}

	.prologue-kicker {
		margin: 0 0 0.4rem;
		font-family: var(--ui);
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-faint);
	}

	.prologue-title {
		margin: 0 0 1.8rem;
		font-family: var(--serif);
		font-size: clamp(2.2rem, 5vw, 3rem);
		font-weight: 400;
		line-height: 1;
		letter-spacing: -0.03em;
		color: var(--fg-strong);
	}

	/* ————— Entry: sticky header + text beats | sticky images ————— */

	/* An episode whose script is still on its way holds the page open, so nothing jumps when it lands. */
	.entry.script-wait {
		min-height: 70vh;
		display: grid;
		place-items: center;
	}
	.script-lost {
		display: grid;
		gap: 0.8rem;
		justify-items: center;
		font-family: var(--ui);
		font-size: 0.9rem;
		color: var(--fg-dim);
		& button {
			padding: 0.45rem 1rem;
			border: 1px solid var(--hairline);
			border-radius: 999px;
			background: transparent;
			color: var(--fg-strong);
			font: inherit;
			cursor: pointer;
		}
	}

	.entry {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(240px, 26%);
		grid-auto-rows: auto;
		gap: 0 3.25rem;
		padding: 0 3rem 7rem;
		overflow: visible;
		overflow-anchor: none;
		:global(html.is-screenplay) &, :global(html.is-storyboard) & {
			/* Screenplay and storyboard are a single sheet. No stage column. */
			grid-template-columns: minmax(0, 1fr);
			justify-content: center;
			padding-left: 1.25rem;
			padding-right: 1.25rem;
		}
	}

	:global(html.is-screenplay) .entry-head,
	:global(html.is-storyboard) .entry-head,
	:global(html.is-screenplay) :global(.next-episode),
	:global(html.is-storyboard) :global(.next-episode) {
		display: none;
	}

	:global(html.is-screenplay) .entry,
	:global(html.is-storyboard) .entry {
		padding-top: 4.5rem;
	}

	/* A document is still. Storyboard stills may drift when animation mode is on. */

	:global(html.is-screenplay) :global(*),
	:global(html.is-screenplay) :global(*::before),
	:global(html.is-screenplay) :global(*::after),
	:global(html.is-storyboard) :global(*),
	:global(html.is-storyboard) :global(*::before),
	:global(html.is-storyboard) :global(*::after) {
		animation: none !important;
	}

	:global(html.is-storyboard[data-animated='on']) :global(.frames img) {
		animation: board-drift 18s ease-in-out infinite alternate !important;
	}

	@keyframes board-drift {
		from {
			transform: scale(1);
		}
		to {
			transform: scale(1.06) translate3d(-1%, -1%, 0);
		}
	}

	/* Immersion: the episode's title stays; summary, properties and thumbnail
	are dashboard furniture the stage columns already cover. */

	:global(html.is-immersion) .ai-summary,
	:global(html.is-immersion) .props,
	:global(html.is-immersion) .entry-thumb {
		display: none;
	}

	:global(html.is-immersion) .entry-head-main {
		gap: 1.25rem;
		padding: 2.6rem 0 2.75rem;
	}

	/* Immersion keeps the script's centred measure, the scenes panel on its
	left and (wide) the widgets panel on its right, centred as one block.
	Side columns hold their width even when empty, so the script never
	jumps sideways between entries. */

	@media (min-width: 821px) {
		:global(html.is-immersion) .entry {
			grid-template-columns: minmax(9rem, var(--imm-stage-w)) minmax(18rem, var(--script-measure));
			justify-content: center;
			gap: 0 var(--imm-gap);
			padding: 0 2rem 7rem;
		}
		:global(html.is-immersion) .content-col {
			grid-column: 2;
		}
		:global(html.is-immersion) .images-col {
			grid-column: 1;
		}
	}

	/* Width must match `widgetsPinned()` in $lib/pinnedWidgets.svelte.ts. */

	@media (min-width: 1100px) {
		:global(html.is-immersion) .entry {
			grid-template-columns: minmax(9rem, var(--imm-stage-w)) minmax(18rem, var(--script-measure)) minmax(9rem, var(--imm-stage-w));
		}
	}

	.widgets-col {
		grid-column: 3;
		grid-row: 1 / -1;
		align-self: stretch;
		min-width: 0;
		display: flex;
		flex-direction: column;
		& > :global(*) {
			align-self: stretch;
		}
	}

	/* Script: no side column at all — one column at the script measure. */

	.script.images-inline .entry {
		grid-template-columns: minmax(0, var(--script-measure));
	}

	/* Centred on the window, not on the reading column: the TOC's push
	(--reading-inset) comes back out of the left padding, so opening it only
	moves the script once the card actually reaches it. Both paddings ease
	on the TOC's curve, so the sum holds still while they trade. */

	@media (min-width: 821px) {
		.script.images-inline {
			--script-left: max( 3rem, calc((100vw - var(--script-measure)) / 2 - var(--reading-inset)) );
			& .entry {
				padding-left: var(--script-left);
				transition: padding-left var(--toc-duration) var(--toc-ease);
			}
		}
	}

	/* Browser overflow-anchor + image load used to pin the reader on one entry. */

	.script {
		overflow-anchor: none;
	}

	/* Inline art stops at the column edge, never in the TOC gutter. The opening
	map is allowed to run nearly the width of the window. */

	.chapter {
		overflow-x: clip;
		&:has(:global(.bleed)) {
			overflow-x: visible;
		}
	}

	.intro-map {
		margin: 0 0 1.5rem;
		& :global(.excerpt) {
			margin-top: 0;
		}
	}

	/* ————— Cinema: one column over the panel —————
	The stage carries the art, the place and the episode marker, so the side
	meta, the sticky reel and the inline figures all stand down and the prose
	becomes a single centred column reading over the full-bleed panel.
	Everything here is undone by `is-cinema-peek`, which is the one control
	that hands the dashboard back. */

	:global(html.is-cinema) .entry {
		grid-template-columns: minmax(0, 1fr);
		gap: 0;
		padding: 0 1.5rem 6rem;
	}

	:global(html.is-cinema:not(.is-cinema-peek)) .entry-head,
	:global(html.is-cinema:not(.is-cinema-peek)) .images-col,
	:global(html.is-cinema:not(.is-cinema-peek)) .inline-art {
		display: none;
	}

	:global(html.is-cinema) .beats {
		width: min(100%, 58rem);
		margin: 0 auto;
	}

	/* Enough head-room that the opening paragraphs read below the title card
	even while it is still holding its beat. */

	:global(html.is-cinema) .text.first {
		padding-top: 7rem;
	}

	/* Peeking: the ordinary two-column entry comes back under the stage. */

	:global(html.is-cinema.is-cinema-peek) .entry {
		grid-template-columns: minmax(0, 1fr) minmax(240px, 26%);
		gap: 0 3.25rem;
		padding: 0 3rem 7rem;
	}

	:global(html.is-cinema.is-cinema-peek) .beats {
		width: auto;
		margin: 0;
	}

	/* Sticky header + text column; art column spans the full entry height. */

	.content-col {
		grid-column: 1;
		min-width: 0;
	}

	.entry-head {
		min-width: 0;
	}

	.arc-fx {
		margin: 0.8rem 0 1.2rem;

		summary {
			margin-bottom: 0.6rem;
			font-family: var(--ui);
			font-size: 0.8rem;
			color: var(--fg-dim);
			cursor: pointer;
		}
	}

	.beats {
		display: flex;
		flex-direction: column;
		gap: 0;
		min-width: 0;
	}

	.images-col {
		grid-column: 2;
		grid-row: 1 / -1;
		align-self: stretch;
		height: 100%;
		min-height: 100%;
		min-width: 0;
		overflow: visible;
		/* Flex column so the sticky stage can `align-self: flex-start`
		and pin while this tall column scrolls with the entry. */
		display: flex;
		flex-direction: column;
	}

	.images-sticky {
		/* Shared stage width: bento row + landscape phone (3:2) match. */
		--stage-gap: 0.7rem;
		--stage-w: 100%;
		position: sticky;
		top: 1.5rem;
		/* Viewport-tall stage pinned while the entry’s text column scrolls. */
		height: calc(100vh - 3rem);
		max-height: calc(100dvh - 3rem);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--stage-gap);
		padding-top: 2.1rem;
		min-height: 0;
		align-self: flex-start;
		width: 100%;
		:global(html.is-immersion) & {
			/* Immersion: size stage so bento + landscape 3:2 phone fit above the plate. */
			top: 1.1rem;
			height: calc(100dvh - var(--plate-h) - 1.35rem);
			padding-top: 0.35rem;
			padding-bottom: 0.35rem;
			justify-content: center;
			box-sizing: border-box;
			/* phone only: height = w * 2/3  →  w = H * 3/2 */
			--stage-w: min(100%, calc((100dvh - var(--plate-h) - 1.35rem) * 3 / 2));
		}
	}

	:global(html.is-immersion) .images-sticky:has(:global(.bento)) {
		/* bento 9/16 + phone 2/3 = 59/48 of width, plus gap */
		--stage-w: min( 100%, calc((100dvh - var(--plate-h) - 1.35rem - var(--stage-gap)) * 48 / 59) );
	}

	/* Desktop immersion: the plate only spans the script, so both side panels
	run the full height, and the scenes panel's stills fill it as a track. */

	@media (min-width: 821px) {
		:global(html.is-immersion) .images-sticky,
		:global(html.is-immersion) .images-sticky:has(:global(.bento)) {
			top: 1.1rem;
			height: calc(100dvh - 2.2rem);
			padding: 2.1rem 0 0;
			justify-content: flex-start;
			--stage-w: 100%;
		}
	}

	/* The head scrolls with the page; once it is gone the title pill takes over. */

	.entry-head-main {
		display: flex;
		flex-direction: column;
		gap: 2.25rem;
		padding: 2rem 0 2.25rem;
	}

	.crumbs {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.15rem 0.3rem;
		font-family: var(--ui);
		font-size: 0.8rem;
		font-weight: 500;
		line-height: 1.3;
		color: var(--fg-faint);
	}

	.crumb:last-child {
		color: var(--fg-dim);
	}

	.crumb-link {
		color: inherit;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-underline-offset: 0.2em;
		transition: color 0.2s var(--ease), text-decoration-color 0.2s var(--ease);
		&:hover, &:focus-visible {
			color: var(--fg-strong);
			text-decoration-color: currentColor;
		}
	}

	.crumb-caret {
		font-size: 1rem;
		opacity: 0.7;
	}

	.episode {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
	}

	.year {
		font-family: var(--serif);
		font-weight: 400;
		font-size: 1.05rem;
		line-height: 1.3;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		display: flex;
		flex-direction: row;
		align-items: baseline;
		justify-content: center;
		gap: 0.4rem;
		margin: 0.95rem 0 0;
		color: var(--fg-dim);
		&.long {
			/* "March", "October" — month-only markers stay the same subtitle size */
			font-size: 0.82rem;
			line-height: 1.3;
		}
	}

	/* ————— Flashback entries —————
	The whole page drops into the past (html.is-flash, set by watchReading);
	the entry carries no tint of its own, so page and script are one colour. */

	.entry.flash {
		padding-bottom: 3.4rem;
		margin-bottom: 1.4rem;
	}

	.year-sub {
		font-family: var(--sans);
		font-size: 0.72rem;
		font-weight: 400;
		letter-spacing: var(--tracking-micro);
		margin-top: 0;
		color: var(--fg-faint);
	}

	.ep-chapter {
		margin: 0 0 0.85rem;
	}

	.ep-chapter-pill {
		display: inline-flex;
		align-items: center;
		padding: 0.4rem 1rem;
		border-radius: var(--radius-pill);
		font-family: var(--ui);
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--fg-strong);
	}

	.title-kind-tags {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.4rem;
		margin: 0.75rem 0 0;
		padding: 0;
		list-style: none;
	}

	.title-kind-tag {
		display: inline-flex;
		align-items: center;
		padding: 0.22rem 0.65rem;
		border-radius: var(--radius-pill);
		border: 1px solid color-mix(in srgb, var(--fg) 22%, transparent);
		font-family: var(--ui);
		font-size: 0.64rem;
		font-weight: 650;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--fg-dim);
		&[data-kind='flashback'] {
			color: var(--fg-strong);
		}
		&[data-kind='myth'] {
			color: #8b5cf6;
			border-color: color-mix(in srgb, #8b5cf6 45%, transparent);
		}
		&[data-kind='folktale'] {
			color: var(--gold);
			border-color: color-mix(in srgb, var(--gold) 45%, transparent);
		}
	}

	.episode h2 {
		margin: 0;
		font-family: var(--serif);
		font-weight: 500;
		font-size: clamp(3.1rem, 6.2vw, 4.8rem);
		line-height: 0.98;
		letter-spacing: -0.09em;
		max-width: none;
		color: var(--fg-strong);
		text-wrap: balance;
	}

	.episode-ko {
		margin: 0.35rem 0 0;
		font-family: 'Stele Text', 'Noto Serif KR', var(--serif);
		font-size: clamp(1.15rem, 2.2vw, 1.6rem);
		font-weight: 500;
		letter-spacing: -0.03em;
		color: var(--fg-dim);
	}

	.chapter-ko,
	.kind-ko,
	.sum-ko {
		margin-left: 0.35rem;
		font-size: 0.82em;
		font-weight: 500;
		letter-spacing: 0;
		text-transform: none;
		opacity: 0.65;
	}

	.cast-ko {
		display: block;
		font-size: 0.72em;
		font-weight: 500;
		letter-spacing: 0;
		opacity: 0.65;
	}

	.title-logo {
		display: block;
		width: auto;
		max-width: min(48rem, 100%);
		max-height: min(16rem, 46vw);
		height: auto;
		margin: 0.2rem auto 0;
		object-fit: contain;
		filter: drop-shadow(0 3px 18px rgba(0, 0, 0, 0.75));
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.episode-tagline {
		margin: 0.65rem 0 0;
		font-family: var(--serif);
		font-weight: 400;
		font-style: italic;
		font-size: clamp(1.05rem, 2vw, 1.35rem);
		letter-spacing: 0.02em;
		color: var(--gold);
		text-wrap: balance;
	}

	.tagline-ko {
		margin: 0.2rem 0 0;
		font-family: 'Stele Text', 'Noto Serif KR', var(--serif);
		font-size: 0.82em;
		color: color-mix(in srgb, var(--gold) 70%, var(--fg-dim));
	}

	.script.episodes .arrive {
		animation: float-up 0.85s calc(0.04s + var(--i, 0) * 0.07s) cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	.script.is-turning {
		will-change: transform;
	}

	/* AI Summary accordion: quiet by default, opens to scene-by-scene beats. */

	.ai-summary {
		margin: 1.1rem 0 0;
		border: 1px solid var(--line-soft, rgba(127, 127, 127, 0.35));
		border-radius: 0.75rem;
		background: color-mix(in srgb, var(--fg) 4%, transparent);
		font-size: 0.92rem;
		& > summary {
			cursor: pointer;
			padding: 0.6rem 0.9rem;
			font-weight: 650;
			letter-spacing: 0.04em;
			color: var(--fg-dim);
			list-style: none;
			&::-webkit-details-marker {
				display: none;
			}
			&::before {
				content: '▸ ';
			}
		}
		&[open] > summary::before {
			content: '▾ ';
		}
		& > ul {
			margin: 0;
			padding: 0.2rem 1.1rem 0.9rem 1.9rem;
			display: flex;
			flex-direction: column;
			gap: 0.45rem;
		}
		& li {
			line-height: 1.5;
		}
		& .sum-label {
			font-weight: 650;
			margin-right: 0.45em;
		}
		& .sum-text {
			color: var(--fg-dim);
		}
	}

	/* Properties: each quiet label sits above its values. */

	.props {
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
		margin: 0;
		padding: 0 0 2.75rem;
	}

	.prop {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		& dt {
			display: flex;
			align-items: center;
			gap: 0.4rem;
			font-family: var(--ui);
			font-size: 0.82rem;
			font-weight: 500;
			color: var(--fg-faint);
			& .material-symbols-outlined {
				font-size: 1.05rem;
			}
		}
		& dd {
			margin: 0;
			min-width: 0;
		}
	}

	.entry-thumb {
		padding: 0 0 3.25rem;
		&:not(:has(figure, button)) {
			display: none;
		}
	}

	/* Notion person mentions: a round face and a name, no chip around them. */

	.cast-list {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.15rem 0.35rem;
		min-height: 1.85rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.cast-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		height: 1.75rem;
		padding: 0 0.4rem 0 0.2rem;
		font: inherit;
		font-family: var(--ui);
		font-size: 0.84rem;
		font-weight: 500;
		line-height: 1;
		color: var(--fg-strong);
		background: transparent;
		border: none;
		border-radius: 6px;
		cursor: pointer;
		transition: background 0.2s var(--ease);
		&:hover, &:focus-visible {
			background: color-mix(in srgb, var(--fg) 7%, transparent);
		}
	}

	.cast-face {
		width: 1.3rem;
		height: 1.3rem;
		flex: 0 0 auto;
		border-radius: var(--avatar-radius, 50%);
		object-fit: cover;
		object-position: 50% 18%;
		background: color-mix(in srgb, var(--fg) 8%, transparent);
		box-shadow: 0 0 0 1px var(--hairline);
		&.silhouette {
			object-position: 50% 50%;
			opacity: 0.8;
		}
		&.blank {
			display: inline-grid;
			place-items: center;
			font-size: 0.68rem;
			color: var(--fg-strong);
			background: color-mix(in srgb, var(--who) 30%, transparent);
		}
	}

	.text {
		padding: 0;
		.entry.title-sequence & {
			/* The prologue is read like a title sequence: every line a size up. */
			font-size: 1.14em;
		}
		&.first {
			padding-top: 0.5rem;
		}
	}

	.text.scene-start,
	.inline-art.scene-start {
		margin-top: 5.5rem;
	}

	.inline-art {
		width: 100%;
		max-width: min(100%, 54rem);
		min-width: 0;
		/* Room for the parallax drift (PARALLAX_PX) so a figure never rides over prose. */
		margin: 1rem 0;
		position: relative;
		z-index: 0;
		overflow-x: clip;
	}

	/* Scroll parallax, Animated mode only: the wrapper holds its place in the flow,
	its figure drifts by --parallax-y (set by the `parallax` attachment).
	`translate` composes with any transform the figure already has. */

	:global(html[data-animated='on']) .inline-art > :global(*),
	:global(html[data-animated='on']) .beats :global(.fb-art > *),
	:global(html[data-animated='on']) .entry-thumb > :global(.poster) {
		translate: 0 var(--parallax-y, 0px);
	}

	/* Inner parallax: the still sits a little zoomed inside its frame and trails it,
	so it reads as a window onto the picture. The 12% zoom leaves 6% each side,
	more than the 5% the picture travels; --parallax-t runs −1 (above) to 1 (below). */

	:global(html[data-animated='on']) .inline-art :global(.frame img),
	:global(html[data-animated='on']) .beats :global(.fb-art .frame img),
	:global(html[data-animated='on']) .entry-thumb :global(.poster img) {
		scale: 1.12;
		translate: 0 calc(var(--parallax-t, 0) * 5%);
		will-change: translate;
	}

	/* Edit mode: a cue being dragged or moved lands above the block under the pointer. */

	.script :global([data-cue-drop]) {
		box-shadow: 0 -3px 0 0 var(--gold);
		border-radius: 2px;
	}

	.script.cue-picking :global(.beats) {
		cursor: copy;
	}

	.cue-move-bar {
		position: fixed;
		z-index: 60;
		left: 50%;
		bottom: 1.25rem;
		translate: -50% 0;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.55rem 0.6rem 0.55rem 1rem;
		border-radius: var(--radius-pill);
		background: var(--panel);
		border: 1px solid var(--hairline);
		box-shadow: var(--shadow-menu);
		font-family: var(--ui);
		font-size: 0.78rem;
		color: var(--fg);
		& button {
			padding: 0.25rem 0.7rem;
			border: 1px solid var(--hairline);
			border-radius: var(--radius-pill);
			background: transparent;
			color: inherit;
			font: inherit;
			cursor: pointer;
		}
	}

	/*
	Desktop sticky reel: a modest runway so short prose cannot skip art.
	--art-n is capped at 2 — a dozen stills on one beat used to inflate
	this into empty screens, which felt like the page was stuck then jumped.
	Inline layout skips this — art already sits in the flow.
	*/

	@media (min-width: 821px) {
		.text.has-art {
			min-height: calc(var(--art-n, 1) * min(36vh, 14rem));
		}
	}

	.colophon {
		padding: 7rem 0 9rem;
		text-align: center;
		font-family: var(--serif);
		font-style: italic;
		font-size: 1.05rem;
		letter-spacing: 0.06em;
		color: var(--fg-faint);
	}

	.colophon-links {
		margin: 1.1rem 0 0;
		font-style: normal;
		font-size: 0.78rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 0.55rem;
		color: var(--fg-faint);
		& a {
			color: var(--fg-dim);
			text-decoration: none;
			border-bottom: 1px solid transparent;
			transition: color 0.25s var(--ease), border-color 0.25s var(--ease);
			&:hover {
				color: var(--gold);
				border-color: rgba(216, 178, 106, 0.45);
			}
		}
	}

	/* ————— Small screens: a TikTok-style snap feed ————— */

	@media (max-width: 820px) {
		main {
			padding-left: 0;
			padding-right: 0;
			overflow-x: clip;
		}
		/* one entry = one card: compact art, then title, then text */
		.entry {
			display: flex;
			flex-direction: column;
			min-height: 0;
			padding: 0 0 3.5rem;
			&.flash {
				padding-top: 0;
			}
			:global(html.is-immersion) & {
				/* Immersion glides a tapped line into the reading band; entry snap
				points would drag that scroll back to the top of the entry.
				Extra foot room keeps the last lines above the speaker plate. */
				padding-bottom: 1.25rem;
			}
		}
		/* Stage modes: art leads the card, then title, then text — not sticky on
		narrow. The script has no column here at all; its figures ride inside
		.beats, so only the inline gutters need widening. */
		.images-col {
			order: 1;
			margin: 0;
			max-width: 100%;
		}
		.script.images-inline .inline-art {
			width: auto;
			max-width: none;
			margin: 0.85rem max(1.15rem, env(safe-area-inset-right, 0px)) 0.15rem max(1.15rem, env(safe-area-inset-left, 0px));
		}
		.images-sticky {
			position: static;
			height: auto;
			padding-top: 0;
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: var(--stage-gap, 0.55rem);
			padding-inline: max(1.15rem, env(safe-area-inset-left, 0px)) max(1.15rem, env(safe-area-inset-right, 0px));
			--stage-w: min(100%, 22rem);
		}
		:global(html.is-immersion) .images-sticky,
		:global(html.is-immersion) .images-sticky:has(:global(.bento)) {
			--stage-w: min(100%, 18rem);
		}
		.entry-head {
			order: 2;
			padding: 3.25rem max(1.15rem, env(safe-area-inset-right, 0px)) 0 max(1.15rem, env(safe-area-inset-left, 0px));
			.script.episodes & {
				/* Episodes open on the entry head: clear the fixed menu and settings buttons. */
				padding-top: max(5rem, calc(env(safe-area-inset-top, 0px) + 4.25rem));
			}
		}
		.content-col {
			order: 2;
			display: contents;
		}
		.entry-head-main {
			padding: 0 0 1.5rem;
			gap: 1.5rem;
		}
		.year {
			font-size: 0.78rem;
			flex-shrink: 0;
		}
		.episode {
			min-width: 0;
			& h2 {
				max-width: none;
				font-size: clamp(2.4rem, 11vw, 3.2rem);
			}
		}
		.title-logo {
			max-height: min(9.5rem, 38vw);
		}
		.props {
			padding: 0 0 1.75rem;
		}
		.entry-thumb {
			padding-bottom: 1.5rem;
		}
		.beats {
			order: 3;
			min-width: 0;
		}
		.text {
			padding: 1.1rem max(1.15rem, env(safe-area-inset-right, 0px)) 0 max(1.15rem, env(safe-area-inset-left, 0px));
		}
		/* Phones: clear the (temporary) title card without wasting a screen. */
		:global(html.is-cinema) .text.first {
			padding-top: 5rem;
		}
		.colophon {
			padding: 4rem 1.15rem max(6rem, calc(env(safe-area-inset-bottom, 0px) + 4rem));
		}
	}

	@media (max-width: 480px) {
		.year {
			font-size: 0.76rem;
		}
		.episode h2 {
			font-size: 1.75rem;
		}
		.title-logo {
			max-height: 7.5rem;
		}
	}

	/* ————— Title pill: liquid glass (app.css) that drops in once the head is gone ————— */

	.title-pill {
		position: fixed;
		z-index: 91;
		top: max(1rem, env(safe-area-inset-top, 0px));
		left: 50%;
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		max-width: min(28rem, calc(100vw - 8rem));
		padding: 0.6rem 1.2rem;
		border-radius: var(--radius-pill);
		color: var(--fg-strong);
		font-family: var(--ui);
		font-size: 0.84rem;
		font-weight: 500;
		letter-spacing: var(--tracking-ui);
		cursor: pointer;
		opacity: 0;
		pointer-events: none;
		transform: translate3d(-50%, calc(-100% - 1.5rem), 0);
		transition: transform 560ms cubic-bezier(0.2, 0.9, 0.25, 1.12), opacity 280ms var(--ease);
		&.in {
			opacity: 1;
			pointer-events: auto;
			transform: translate3d(-50%, 0, 0);
		}
		&:focus-visible {
			outline: 2px solid var(--gold);
			outline-offset: 2px;
		}
	}

	.pill-num {
		flex: 0 0 auto;
		font-variant-numeric: tabular-nums;
		color: var(--fg-faint);
	}

	.pill-title {
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-family: var(--serif);
		font-size: 0.95rem;
		font-weight: 600;
	}

	.pill-ko {
		margin-left: 0.35rem;
		font-size: 0.78em;
		font-weight: 500;
		opacity: 0.65;
	}

	.movie-play {
		margin-top: 0.85rem;
		border: 1px solid color-mix(in srgb, var(--fg) 28%, transparent);
		background: transparent;
		color: inherit;
		font: inherit;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		font-size: 0.72rem;
		padding: 0.55rem 0.9rem;
		min-height: 44px;
		cursor: pointer;
	}
	.movie-play:hover {
		border-color: var(--fg);
	}

	.corner-play {
		position: fixed;
		z-index: 90;
		right: 1rem;
		bottom: calc(5.4rem + env(safe-area-inset-bottom));
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 1px solid rgba(244, 241, 232, 0.4);
		border-radius: 999px;
		background: rgba(0, 0, 0, 0.78);
		color: #f4f1e8;
		cursor: pointer;
	}
	.corner-play .material-symbols-outlined {
		font-size: 26px;
	}
	.corner-play:hover {
		background: #111;
	}

	@media (prefers-reduced-motion: reduce) {
		.title-pill {
			transition: opacity 200ms ease;
			transform: translate3d(-50%, 0, 0);
		}
	}

	/* A phone's bar: the pill sits between the contents button and Settings (see EpisodeSwitch). */
	@media (max-width: 700px) {
		.title-pill {
			top: max(0.45rem, env(safe-area-inset-top, 0px));
			left: calc(50% - 1.8rem);
			max-width: calc(100vw - 10.6rem);
		}
	}

	@media (min-width: 821px) {
		.script.episodes .entry-head-main {
			padding-top: 4.5rem;
		}
	}
</style>
