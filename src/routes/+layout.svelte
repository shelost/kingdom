<script lang="ts">
	import '../app.scss';
	import '$lib/components/diagrams/orgChartTheme.scss';
	import { beforeNavigate, goto, onNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import ImageLightbox from '$lib/components/ImageLightbox.svelte';
	import Momal from '$lib/components/Momal.svelte';
	import MobileTabBar from '$lib/components/MobileTabBar.svelte';
	import NavProgress from '$lib/components/NavProgress.svelte';
	import SiteChrome from '$lib/components/SiteChrome.svelte';
	import SiteNav from '$lib/components/SiteNav.svelte';
	import { applyNsfwFromUrl, NSFW_QUERY, nsfwQueryOn } from '$lib/nsfwUi.svelte';
	import { applyEditFromUrl, EDIT_QUERY, editQueryOn, editUi } from '$lib/editUi.svelte';
	import { bindLangSync, EP_QUERY, loadLang, VIEW_QUERY, reading } from '$lib/readingState.svelte';
	import { loadAnimated } from '$lib/motionUi.svelte';
	import { hiddenInApp, inNativeApp, startNativeShell } from '$lib/nativeApp';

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
	/** Ovid Home embeds the Threlte shelf alone — no rail, nav, or Momal. */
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

	/* Moving between pages cross-fades (app.scss, "Page transitions"); the nav and tab
	   bar hold still. Only a change of page: a new article or episode on the same
	   page has its own motion. onNavigate runs once the next page's code and data are
	   in, so the old page is held only for the instant the new one takes to render. */
	onNavigate((nav) => {
		if (!document.startViewTransition || !nav.from || !nav.to) return;
		if (nav.from.url.pathname === nav.to.url.pathname) return;
		if (document.visibilityState === 'hidden') return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		return new Promise((resolve) => {
			/* The browser captures the old page on its next frame. Where no frame comes
			   (a page drawn offscreen), the new page still lands; it just doesn't fade. */
			const fallback = setTimeout(resolve, 200);
			document.startViewTransition(async () => {
				clearTimeout(fallback);
				resolve();
				await nav.complete;
			});
		});
	});

	/* Inside the iOS app: lift the launch screen, keep the status bar readable. */
	onMount(startNativeShell);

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
</script>

<svelte:head>
	<link rel="icon" type="image/png" href="/crown.png" />
</svelte:head>

<NavProgress />
{#if !bare}
	<div class="rail" aria-hidden="true"></div>

	<SiteNav transitionName="site-nav" />
	{#if !onChronicle}
		<SiteChrome />
	{/if}
{/if}
{@render children()}
{#if !bare}
	<MobileTabBar />
	<ImageLightbox />
	{#if editUi.enabled}
		<!-- Edit mode is a dev tool; its menu (and the story it edits) loads only with ?edit=true. -->
		{#await import('$lib/components/ImageMenu.svelte') then { default: ImageMenu }}
			<ImageMenu />
		{/await}
	{/if}
	<Momal />
{/if}
