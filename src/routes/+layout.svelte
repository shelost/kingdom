<script lang="ts">
	import '../app.scss';
	import '$lib/styles/stele-font.css';
	import '$lib/styles/stele-text.css';
	import '$lib/components/diagrams/orgChartTheme.scss';
	import { dev } from '$app/environment';
	import { afterNavigate, beforeNavigate, goto, preloadCode } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { navigating, page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import ImageLightbox from '$lib/components/ImageLightbox.svelte';
	import Guide from '$lib/components/Guide.svelte';
	import MobileTabBar from '$lib/components/MobileTabBar.svelte';
	import NavProgress from '$lib/components/NavProgress.svelte';
	import SiteChrome from '$lib/components/SiteChrome.svelte';
	import SiteNav from '$lib/components/SiteNav.svelte';
	import { applyNsfwFromUrl, NSFW_QUERY, nsfwQueryOn } from '$lib/nsfwUi.svelte';
	import { applyEditFromUrl, EDIT_QUERY, editQueryOn, editUi } from '$lib/editUi.svelte';
	import { bindLangSync, EP_QUERY, loadLang, VIEW_QUERY, reading } from '$lib/readingState.svelte';
	import { loadAnimated } from '$lib/motionUi.svelte';
	import { hiddenInApp, inNativeApp, startNativeShell } from '$lib/nativeApp';
	import { afterPaint, perfDrop, perfEnd, perfStart } from '$lib/perf';
	import { currentLevel, startLevel } from '$lib/level.svelte';
	import { capture, land, notePress } from '$lib/pageFlip';
	import iconNames from 'virtual:icon-names';

	let { children } = $props();

	/* Language is one setting for the whole site. Animated follows on pages that show the script. */
	onMount(() => {
		loadLang();
		loadAnimated();
		/* The 3D shelf (three.js, every cover, the story behind them) is heavy. Warm it
		   when the reader reaches for a link to it, not on every page they open. */
		const books = resolve('/books');
		const warm = (e: Event) => {
			const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
			if (!a || new URL(a.href, location.href).pathname !== books) return;
			stopWarm();
			void import('$lib/preloadBooks').then((m) => m.preloadBooks());
		};
		const events = ['pointerover', 'focusin', 'touchstart'] as const;
		const stopWarm = () => events.forEach((t) => document.removeEventListener(t, warm));
		events.forEach((t) => document.addEventListener(t, warm, { passive: true }));
		const unbind = bindLangSync();
		return () => {
			unbind();
			stopWarm();
		};
	});

	/** Language and theme on the chronicle live in its own panel. The pill is the same everywhere. */
	let onChronicle = $derived(page.route.id?.startsWith('/(story)') ?? false);
	/** Encyclopedia articles draw their own page chrome. */
	let onWikipedia = $derived(page.route.id === '/wikipedia' || page.route.id === '/namuwiki');
	/** Ovid Home embeds the Threlte shelf alone — no rail, nav, or guide. */
	let onShelfEmbed = $derived(page.route.id === '/books/embed');
	/** Ovid Home embeds the cosmos map the same way. */
	let onMapEmbed = $derived(page.route.id === '/map/embed');
	let bare = $derived(onWikipedia || onShelfEmbed || onMapEmbed);

	/* Only the URL is a dependency: the appliers read reader state, and tracking it
	   would re-apply a stale `?ep=` the instant Prev/Next moves the index. */
	$effect(() => {
		const url = page.url;
		untrack(() => {
			applyNsfwFromUrl(url);
			applyEditFromUrl(url);
			/* Only the chronicle reads `?ep` / `?view`; its reader module loads with it. */
			if (url.searchParams.has(EP_QUERY) || url.searchParams.has(VIEW_QUERY))
				void import('$lib/reading.svelte').then((m) => m.applyReadingFromUrl(url));
		});
	});

	/*
	 * Moving between pages: the old page dims the moment a link is taken, and the new one
	 * fades in when it lands. Only the page fades. The nav, the tab bar and the load bar
	 * are never held, so the nav's highlight glides through even while a heavy page mounts.
	 * Both fades are opacity alone, which the compositor runs without the main thread; a
	 * transform here would re-anchor every fixed panel inside the page for its length.
	 * A new article or episode on the same page has its own motion and is left alone.
	 */
	let pageEl = $state<HTMLElement>();
	let leaving: Animation[] = [];

	const still = () =>
		document.visibilityState === 'hidden' || matchMedia('(prefers-reduced-motion: reduce)').matches;

	function settle() {
		for (const a of leaving) a.cancel();
		leaving = [];
	}

	$effect(() => {
		const from = navigating.from?.url.pathname;
		const to = navigating.to?.url.pathname;
		if (from == null || to == null || from === to) return;
		perfStart('hop');
		// what this page shares with the next is noted now, while it still stands at full strength
		untrack(capture);
		if (pageEl && !still())
			leaving = [...pageEl.children].map((el) =>
				el.animate({ opacity: [1, 0.4] }, { duration: 180, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' })
			);
		// landed, failed or cancelled: a page still standing comes back to full strength
		return settle;
	});

	afterNavigate((nav) => {
		if (!nav.from || !nav.to || nav.from.url.pathname === nav.to.url.pathname) {
			perfDrop('hop');
			return;
		}
		const detail = { from: nav.from.url.pathname, to: nav.to.url.pathname, type: nav.type };
		void afterPaint().then(() => perfEnd('hop', detail));
		if (!pageEl || still()) return;
		// shared things travel from where they were; the title flies out of the pressed link; the rest rises
		land(pageEl);
	});

	onMount(() => {
		document.addEventListener('pointerdown', notePress, { capture: true, passive: true });
		return () => document.removeEventListener('pointerdown', notePress, { capture: true });
	});

	/* Inside the iOS app: lift the launch screen, keep the status bar readable. */
	onMount(startNativeShell);

	/* Read the connection and the device once the page is up; the corner indicator shows the result. */
	onMount(startLevel);

	/* With bandwidth to spare, fetch the code of the pages on the nav pill while the reader is
	   still on this one, so the first hop to each is as quick as the second. On Low nothing is
	   fetched ahead. */
	onMount(() => {
		const warm = setTimeout(() => {
			// (not in dev, where a page's code is thousands of unbundled files)
			if (dev || currentLevel() === 'low' || document.visibilityState !== 'visible') return;
			const pages = ['/books', '/wiki', '/images', '/map', '/stage'].filter((p) => p !== page.url.pathname);
			const next = () => {
				const to = pages.shift();
				if (!to || currentLevel() === 'low') return;
				void preloadCode(to).then(
					() => (window.requestIdleCallback ?? setTimeout)(next),
					() => undefined
				);
			};
			(window.requestIdleCallback ?? setTimeout)(next);
		}, 5000);
		return () => clearTimeout(warm);
	});

	/** Carry reader flags across same-origin in-app navigations. */
	beforeNavigate((nav) => {
		if (nav.willUnload || !nav.from || !nav.to) return;
		/* The iOS app leaves some pages out (hooks.server.ts catches full loads). */
		if (nav.to.url.origin === nav.from.url.origin && inNativeApp() && hiddenInApp(nav.to.url.pathname)) {
			nav.cancel();
			if (nav.type !== 'popstate') void goto(resolve('/'));
			return;
		}
		if (nav.type === 'popstate') return;
		if (nav.to.url.origin !== nav.from.url.origin) return;

		const from = nav.from.url;
		const next = new URL(nav.to.url);
		let dirty = false;

		if (nsfwQueryOn(from) && !nsfwQueryOn(next)) {
			next.searchParams.set(NSFW_QUERY, 'true');
			dirty = true;
		}
		if (editQueryOn(from) && !editQueryOn(next)) {
			next.searchParams.set(EDIT_QUERY, 'true');
			dirty = true;
		}

		/* Episode encoding only travels on the chronicle reader (`/read?ep=jumong`).
		   Carry `ep` only when the destination omitted it AND we are still in
		   episode scope — never clobber an explicit new `ep`, and never glue
		   the old episode back on after Full mode drops the param. */
		const toStory = next.pathname === resolve('/read');
		const fromStory = from.pathname === resolve('/read');
		if (toStory && fromStory) {
			const ep = from.searchParams.get(EP_QUERY);
			const view = from.searchParams.get(VIEW_QUERY);
			if (ep && !next.searchParams.has(EP_QUERY) && reading.viewScope === 'episodes') {
				next.searchParams.set(EP_QUERY, ep);
				dirty = true;
			} else if (
				!ep &&
				view === 'episodes' &&
				!next.searchParams.has(EP_QUERY) &&
				next.searchParams.get(VIEW_QUERY) !== 'episodes'
			) {
				/* Legacy bookmarks that only carried view=episodes. */
				next.searchParams.set(VIEW_QUERY, 'episodes');
				dirty = true;
			}
		}

		if (!dirty) return;
		nav.cancel();
		void goto(`${next.pathname}${next.search}${next.hash}`, {
			keepFocus: true,
			noScroll: nav.type === 'goto',
			invalidateAll: false
		});
	});

	/* The icon font. A build asks for the icons the app draws and no others (232 KB, not 2.4 MB);
	   dev takes the whole font, so a new icon shows as soon as it is written. GRAD stays at 0. */
	const ICON_FONT =
		'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,0' +
		(iconNames ? `&icon_names=${iconNames}` : '');

	/* A piece of the app that failed to arrive (a dropped line, or a build replaced while the
	   page sat open) is asked for again by loading the page afresh: once, not in a loop. */
	onMount(() => {
		const again = () => {
			if (!navigator.onLine) return;
			try {
				const last = Number(sessionStorage.getItem('kingdom:reloaded') ?? 0);
				if (Date.now() - last < 30_000) return;
				sessionStorage.setItem('kingdom:reloaded', String(Date.now()));
			} catch {
				return;
			}
			location.reload();
		};
		window.addEventListener('vite:preloadError', again);
		/* A remote plate's small sibling (`-256.jpg`, see $lib/img) that is not there: show the plate itself. */
		const whole = (e: Event) => {
			const img = e.target;
			if (!(img instanceof HTMLImageElement)) return;
			const src = img.dataset.src;
			if (!src || img.dataset.whole || !/-256\.jpe?g(\?|$)/i.test(img.currentSrc || img.src)) return;
			img.dataset.whole = '1';
			img.src = src;
		};
		document.addEventListener('error', whole, true);
		return () => {
			window.removeEventListener('vite:preloadError', again);
			document.removeEventListener('error', whole, true);
		};
	});
</script>

<svelte:head>
	<link rel="icon" type="image/png" href="/crown.png" />
	<link rel="stylesheet" href={ICON_FONT} />
</svelte:head>

<NavProgress />
{#if !bare}
	<div class="rail" aria-hidden="true"></div>

	<SiteNav />
	{#if !onChronicle}
		<SiteChrome />
	{/if}
{/if}
<div class="page" bind:this={pageEl}>{@render children()}</div>
{#if !bare}
	<MobileTabBar />
	<ImageLightbox />
	{#if editUi.enabled}
		<!-- Edit mode is a dev tool; its menu (and the story it edits) loads only with ?edit=true. -->
		{#await import('$lib/components/ImageMenu.svelte') then { default: ImageMenu }}
			<ImageMenu />
		{/await}
	{/if}
	<Guide />
{/if}

<style>
	/* Only a handle on the page's own elements for the fade between pages; it draws no box. */
	.page {
		display: contents;
	}
</style>
