<script lang="ts">
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import type { Attachment } from 'svelte/attachments';
	import { resolve } from '$app/paths';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { artFor } from '$lib/games/art';
	import { CATEGORIES, GAMES, gameHref, gamesIn, lastGame, rememberGame } from '$lib/games/catalog';
	import type { GameMeta } from '$lib/games/core/types';
	import { storyImg, type StoryImgOpts } from '$lib/img';
	import { reading } from '$lib/readingState.svelte';

	/**
	 * The games hub, laid out like a console's home screen. The game in focus fills the screen with
	 * its key art (`$lib/games/art`), its name and a Play button; the shelves run below as rows of
	 * tiles. Rest the pointer on a tile, or move onto it with the arrow keys or a gamepad, and its
	 * game comes up; click, Enter or A plays it. On a phone the art is a banner over the words, and a
	 * tile is a plain link.
	 */

	type Dir = 'up' | 'down' | 'left' | 'right';

	const ko = $derived(reading.lang === 'ko');
	const t = (en: string, k: string) => (ko ? k : en);
	const BASIS = {
		record: { en: 'Record', ko: '기록', color: '#7fb0ff' },
		legend: { en: 'Legend', ko: '전승', color: '#e3b23c' },
		invention: { en: 'Invention', ko: '창작', color: '#d08be0' },
		mixed: { en: 'Record and invention', ko: '기록과 창작', color: '#9fd3a8' }
	} as const;
	const HERO: StoryImgOpts = { kind: 'hero', widths: [828, 1200, 1920], sizes: '100vw', priority: true };
	const TILE_SIZES = '(max-width: 720px) 72vw, 20rem';
	/** The wide layout that holds to one screen. Narrower or shorter, the page scrolls instead. */
	const STAGE = '(min-width: 721px) and (min-height: 600px)';
	/** How long one game's art takes to cross into the next (ms). */
	const FADE = 520;
	/** How long the pointer rests on a tile before its game comes up (ms). */
	const HOVER = 150;
	const DIRS: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

	const shelves = CATEGORIES.map((c) => ({ ...c, games: gamesIn(c.id) })).filter((c) => c.games.length);
	const ready = GAMES.filter((g) => g.status === 'ready').length;
	const first = GAMES.find((g) => g.status === 'ready') ?? GAMES[0];
	const href = (g: GameMeta) => (resolve as (p: string) => string)(gameHref(g));
	const byId = (id: string) => GAMES.find((g) => g.id === id);

	let hub = $state<HTMLElement | null>(null);
	let shelvesEl = $state<HTMLElement | null>(null);
	let featuredId = $state(first.id);
	const featured = $derived(byId(featuredId) ?? first);
	const basis = $derived(BASIS[featured.basis.kind]);
	/** The art on screen, newest last: a game's art fades in over the one before, which then goes. */
	let layers = $state([{ key: 0, id: first.id, shown: true }]);
	let seq = 0;
	let reduce = $state(false);
	/** The last move came from a gamepad, which the browser does not count for `:focus-visible`. */
	let pad = $state(false);
	/** A mouse or trackpad that can rest on a tile (no hover preview on a touch screen). */
	let fine = false;

	/* ---------------------------------------------------------------- the featured game */

	function feature(id: string) {
		if (id === featuredId || !byId(id)) return;
		featuredId = id;
		const key = ++seq;
		// art still loading underneath is already out of date: keep only the newest art on screen
		const under = layers.filter((l) => l.shown).slice(-1);
		layers = [...under, { key, id, shown: false }];
		if (!artFor(id)) queueMicrotask(() => loaded(key));
	}

	/** A layer's picture is in (or failed): show it, and once it has faded in, drop what lies under. */
	function loaded(key: number) {
		const layer = layers.find((l) => l.key === key);
		if (!layer) return;
		layer.shown = true;
		setTimeout(
			() => {
				const at = layers.findIndex((l) => l.key === key);
				if (at > 0) layers = layers.slice(at);
			},
			reduce ? 0 : FADE
		);
	}

	function arrived(key: number): Attachment<HTMLImageElement> {
		return (img) => {
			const done = () => loaded(key);
			// already in (from the cache, or before hydration): answer outside this effect
			if (img.complete) return void queueMicrotask(done);
			img.addEventListener('load', done, { once: true });
			img.addEventListener('error', done, { once: true });
			return () => {
				img.removeEventListener('load', done);
				img.removeEventListener('error', done);
			};
		};
	}

	/** Start fetching a game's art the moment the pointer reaches its tile. */
	const warmed = new Set<string>();
	function warm(id: string) {
		const art = artFor(id);
		if (!art || warmed.has(art.hero)) return;
		warmed.add(art.hero);
		const at = storyImg(art.hero, HERO);
		const img = new Image();
		if (at.srcset) {
			img.sizes = at.sizes ?? '100vw';
			img.srcset = at.srcset;
		}
		img.src = at.src;
	}

	let hoverTimer: ReturnType<typeof setTimeout> | undefined;
	function hoverIn(id: string) {
		if (!fine) return;
		warm(id);
		clearTimeout(hoverTimer);
		hoverTimer = setTimeout(() => feature(id), HOVER);
	}
	function hoverOut() {
		clearTimeout(hoverTimer);
	}
	function focused(e: FocusEvent, id: string) {
		if (pad || (e.currentTarget as HTMLElement).matches(':focus-visible')) feature(id);
	}

	/* ---------------------------------------------------------------- moving by keys and pad */

	/** What can take focus, row by row: the Play button, then each shelf's tiles. */
	function grid(): HTMLElement[][] {
		if (!hub) return [];
		return Array.from(hub.querySelectorAll<HTMLElement>('[data-nav-row]'))
			.map((row) => Array.from(row.querySelectorAll<HTMLElement>('[data-nav]')))
			.filter((row) => row.length);
	}
	const tileFor = (id: string) => hub?.querySelector<HTMLElement>(`.tiles [data-id="${id}"]`) ?? null;
	const mid = (el: HTMLElement) => {
		const b = el.getBoundingClientRect();
		return b.left + b.width / 2;
	};

	function focusItem(el: HTMLElement | null | undefined) {
		if (!el) return;
		el.focus({ preventScroll: true });
		if (el.dataset.id) feature(el.dataset.id);
		const behavior: ScrollBehavior = reduce ? 'auto' : 'smooth';
		if (el.closest('.hero')) {
			if (!matchMedia(STAGE).matches) window.scrollTo({ top: 0, behavior });
		} else el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior });
	}

	function move(dir: Dir) {
		const rows = grid();
		if (!rows.length) return;
		const cur = document.activeElement as HTMLElement | null;
		const r = cur ? rows.findIndex((row) => row.includes(cur)) : -1;
		if (r < 0 || !cur) return focusItem(tileFor(featuredId) ?? rows[0][0]);
		const row = rows[r];
		if (dir === 'left' || dir === 'right') return focusItem(row[row.indexOf(cur) + (dir === 'right' ? 1 : -1)]);
		const next = rows[r + (dir === 'down' ? 1 : -1)];
		if (!next) return;
		// from the Play button, down lands on the featured game's own tile
		if (dir === 'down' && cur.closest('.hero')) {
			const own = tileFor(featuredId);
			if (own) return focusItem(own);
		}
		const x = mid(cur);
		focusItem(next.reduce((best, el) => (Math.abs(mid(el) - x) < Math.abs(mid(best) - x) ? el : best)));
	}

	function onKey(e: KeyboardEvent) {
		const dir = DIRS[e.key];
		if (!dir || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
		const el = document.activeElement as HTMLElement | null;
		// focus somewhere else on the page (the site's nav, a dialog, a field) keeps its keys
		if (el && el !== document.body && !hub?.contains(el)) return;
		if (el?.closest('input, textarea, select, [contenteditable="true"]')) return;
		e.preventDefault();
		pad = false;
		move(dir);
	}

	function activate() {
		const el = document.activeElement as HTMLElement | null;
		if (el && hub?.contains(el) && el.matches('[data-nav]')) el.click();
		else focusItem(tileFor(featuredId));
	}

	/* A gamepad is read only while one is connected: the d-pad or left stick moves, A plays. A held
	   direction repeats after a pause, the way a console's menus do. */
	let padFrame = 0;
	const due: Record<Dir, number> = { up: 0, down: 0, left: 0, right: 0 };
	let aDown = true;
	function poll(now: number) {
		padFrame = 0;
		const gp = Array.from(navigator.getGamepads?.() ?? []).find((p) => p?.connected);
		if (!gp) return;
		const btn = (i: number) => !!gp.buttons[i]?.pressed;
		const ax = gp.axes[0] ?? 0;
		const ay = gp.axes[1] ?? 0;
		const across = Math.abs(ax) > Math.abs(ay);
		const held: Record<Dir, boolean> = {
			up: btn(12) || (!across && ay < -0.55),
			down: btn(13) || (!across && ay > 0.55),
			left: btn(14) || (across && ax < -0.55),
			right: btn(15) || (across && ax > 0.55)
		};
		for (const d of ['up', 'down', 'left', 'right'] as const) {
			if (!held[d]) due[d] = 0;
			else if (!due[d] || now >= due[d]) {
				const firstPress = !due[d];
				pad = true;
				move(d);
				due[d] = now + (firstPress ? 380 : 120);
			}
		}
		const a = btn(0);
		if (a && !aDown) {
			pad = true;
			activate();
		}
		aDown = a;
		padFrame = requestAnimationFrame(poll);
	}
	function listen() {
		if (!padFrame) padFrame = requestAnimationFrame(poll);
	}

	/* ---------------------------------------------------------------- rows */

	/** Marks a row's track at its start or end, so the arrow at that side hides. */
	const edges: Attachment<HTMLElement> = (track) => {
		const list = track.querySelector<HTMLElement>('.tiles');
		if (!list) return;
		const update = () => {
			track.toggleAttribute('data-start', list.scrollLeft <= 2);
			track.toggleAttribute('data-end', list.scrollLeft + list.clientWidth >= list.scrollWidth - 2);
		};
		update();
		list.addEventListener('scroll', update, { passive: true });
		const watch = new ResizeObserver(update);
		watch.observe(list);
		return () => {
			list.removeEventListener('scroll', update);
			watch.disconnect();
		};
	};

	function nudge(e: MouseEvent, way: 1 | -1) {
		const list = (e.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>('.tiles');
		list?.scrollBy({ left: way * list.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
	}

	/** On the one-screen layout the shelves scroll on their own; a wheel over the art scrolls them too. */
	function wheel(e: WheelEvent) {
		if (shelvesEl && matchMedia(STAGE).matches) shelvesEl.scrollTop += e.deltaY;
	}

	/** Bring the featured game's tile into its row (and, on one screen, its row into view). */
	function reveal(id: string) {
		const tile = tileFor(id);
		const list = tile?.closest<HTMLElement>('.tiles');
		if (!tile || !list) return;
		const lb = list.getBoundingClientRect();
		const tb = tile.getBoundingClientRect();
		if (tb.left < lb.left || tb.right > lb.right) list.scrollLeft += tb.left - lb.left - parseFloat(getComputedStyle(list).paddingLeft);
		if (matchMedia(STAGE).matches) tile.closest('.row')?.scrollIntoView({ block: 'nearest' });
	}

	onMount(() => {
		reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
		const last = lastGame();
		if (last) feature(last.id);
		reveal(featuredId);
		const off = () => (pad = false);
		window.addEventListener('gamepadconnected', listen);
		window.addEventListener('pointerdown', off, { passive: true });
		if (Array.from(navigator.getGamepads?.() ?? []).some((p) => p?.connected)) listen();
		return () => {
			window.removeEventListener('gamepadconnected', listen);
			window.removeEventListener('pointerdown', off);
			cancelAnimationFrame(padFrame);
			clearTimeout(hoverTimer);
		};
	});
</script>

<svelte:window onkeydown={onKey} />

<svelte:head>
	<title>{t('Games', '놀이')} · King for All</title>
	<meta
		name="description"
		content="Play the chronicle: fight in the Samhan Arena, roam by land, sea and air with Yushin, Chunchu and Haemosu, defend Ansi, throw the yut sticks."
	/>
</svelte:head>

<main class={['hub', { ko, pad }]} data-game bind:this={hub}>
	<section class="hero" aria-label={t('Featured game', '고른 놀이')} onwheel={wheel}>
		<div class="backdrop" aria-hidden="true">
			{#each layers as l (l.key)}
				{@const art = artFor(l.id)}
				<div class={['layer', { shown: l.shown, bare: !art }]} style:--tint={byId(l.id)?.tint}>
					{#if art}
						<img {...storyImg(art.hero, HERO)} style:object-position={art.heroAt ?? '50% 50%'} draggable="false" {@attach arrived(l.key)} />
					{:else}
						<span class="glyph material-symbols-outlined">{byId(l.id)?.icon}</span>
					{/if}
				</div>
			{/each}
			<div class="scrim"></div>
		</div>

		<SiteNavSpace />
		<header class="bar">
			<h1>{t('Games', '놀이')}<em>{t('놀이', 'Games')}</em></h1>
			<span class="count">{ready} / {GAMES.length} {t('playable', '플레이 가능')}</span>
		</header>

		<div class="info" style:--tint={featured.tint}>
			{#key featured.id}
				<div class="words" in:fly={{ y: 10, duration: reduce ? 0 : 340 }}>
					<p class="eyebrow"><i style:background={featured.tint}></i>{t(featured.genre.en, featured.genre.ko)}</p>
					<h2 class="title">{t(featured.en, featured.ko)}<span class="alt">{t(featured.ko, featured.en)}</span></h2>
					{#if featured.with}<p class="with">{t(featured.with.en, featured.with.ko)}</p>{/if}
					<p class="blurb">{t(featured.blurb.en, featured.blurb.ko)}</p>
				</div>
			{/key}
			<div class="acts" data-nav-row>
				{#if featured.status === 'ready'}
					<a class="play" href={href(featured)} data-nav onclick={() => rememberGame(featured.id)}>
						<span class="material-symbols-outlined" aria-hidden="true">play_arrow</span>{t('Play', '플레이')}<span class="sr">: {t(featured.en, featured.ko)}</span>
					</a>
				{:else}
					<span class="wait">{t('Being built', '만드는 중')}</span>
				{/if}
				<span class="chip" style:--c={basis.color} title={t(featured.basis.en, featured.basis.ko)}>{t(basis.en, basis.ko)}</span>
			</div>
		</div>
	</section>

	<div class="shelves" bind:this={shelvesEl}>
		{#each shelves as shelf (shelf.id)}
			<section class="row" aria-labelledby="shelf-{shelf.id}">
				<header>
					<h2 id="shelf-{shelf.id}">{t(shelf.en, shelf.ko)}<em>{t(shelf.ko, shelf.en)}</em></h2>
					<p>{t(shelf.note.en, shelf.note.ko)}</p>
				</header>
				<div class="track" {@attach edges}>
					<button type="button" class="nudge back" aria-hidden="true" tabindex="-1" onclick={(e) => nudge(e, -1)}>
						<span class="material-symbols-outlined">chevron_left</span>
					</button>
					<ul class="tiles" role="list" data-nav-row>
						{#each shelf.games as g, i (g.id)}
							{@const art = artFor(g.id)}
							{@const open = g.status === 'ready'}
							{#snippet face()}
								{#if art}
									<img
										{...storyImg(art.tile, { kind: 'place', widths: [384, 640, 828], sizes: TILE_SIZES, loading: i < 4 ? 'eager' : 'lazy' })}
										style:object-position={art.tileAt ?? '50% 50%'}
										draggable="false"
									/>
								{:else}
									<span class="glyph material-symbols-outlined" aria-hidden="true">{g.icon}</span>
								{/if}
								<span class="shade" aria-hidden="true"></span>
								<span class="genre">{t(g.genre.en, g.genre.ko)}</span>
								{#if !open}<span class="badge">{t('Being built', '만드는 중')}</span>{/if}
								<span class="name"><strong>{t(g.en, g.ko)}</strong><em>{t(g.ko, g.en)}</em></span>
							{/snippet}
							<li>
								{#if open}
									<a
										class={['tile', { on: g.id === featuredId }]}
										href={href(g)}
										style:--tint={g.tint}
										data-nav
										data-id={g.id}
										onpointerenter={() => hoverIn(g.id)}
										onpointerleave={hoverOut}
										onfocus={(e) => focused(e, g.id)}
										onclick={() => rememberGame(g.id)}>{@render face()}</a
									>
								{:else}
									<!-- not playable yet: it only brings its game up above -->
									<button
										type="button"
										class={['tile soon', { on: g.id === featuredId }]}
										style:--tint={g.tint}
										data-nav
										data-id={g.id}
										aria-disabled="true"
										onpointerenter={() => hoverIn(g.id)}
										onpointerleave={hoverOut}
										onfocus={(e) => focused(e, g.id)}
										onclick={() => feature(g.id)}>{@render face()}</button
									>
								{/if}
							</li>
						{/each}
					</ul>
					<button type="button" class="nudge ahead" aria-hidden="true" tabindex="-1" onclick={(e) => nudge(e, 1)}>
						<span class="material-symbols-outlined">chevron_right</span>
					</button>
				</div>
			</section>
		{/each}

		<footer class="legend">
			<p>
				{t(
					'The chronicle, played. Each game says what is record, what is legend and what we made up.',
					'연대기를 직접 해 봅니다. 놀이마다 무엇이 기록이고 전승이며 창작인지 적어 두었습니다.'
				)}
			</p>
			<ul>
				{#each Object.values(BASIS) as b (b.en)}
					<li><i style:background={b.color}></i>{t(b.en, b.ko)}</li>
				{/each}
			</ul>
		</footer>
	</div>
</main>

<style lang="scss">
	$narrow: '(max-width: 720px)';
	$stage: '(min-width: 721px) and (min-height: 600px)';
	$short: '(min-width: 721px) and (max-height: 599.98px)';

	/* A launcher is dark in either theme, like a game's own screen; `data-game` keeps its text shadows. */
	.hub {
		--bg: #0b0d0c;
		--ink: #f4efe4;
		--soft: rgba(244, 239, 228, 0.72);
		--pad: clamp(1.1rem, 3.6vw, 3.4rem);
		--pl: max(var(--pad), env(safe-area-inset-left, 0px));
		--pr: max(var(--pad), env(safe-area-inset-right, 0px));
		position: relative;
		min-height: 100dvh;
		background: var(--bg);
		color: var(--ink);
		font-family: var(--ui, system-ui, sans-serif);
		&.ko {
			word-break: keep-all;
		}
		/* the site paints bold and italic in its own ink, near-black in the light theme */
		:global(strong),
		:global(b),
		:global(em),
		:global(i) {
			color: inherit;
		}
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
		border: 0;
	}

	/* ---------------------------------------------------------------- the art */

	.backdrop {
		z-index: 0;
		overflow: hidden;
		background: var(--bg);
	}
	.layer {
		position: absolute;
		inset: 0;
		opacity: 0;
		transition: opacity 0.52s ease;
		&.shown {
			opacity: 1;
		}
		&.bare {
			background:
				radial-gradient(90% 120% at 75% 20%, color-mix(in srgb, var(--tint) 70%, #fff) 0%, transparent 55%),
				linear-gradient(135deg, var(--tint), color-mix(in srgb, var(--tint) 30%, #000));
		}
		img {
			display: block;
			width: 100%;
			height: 100%;
			object-fit: cover;
			transform-origin: 60% 40%;
			animation: drift 26s ease-in-out infinite alternate;
		}
		.glyph {
			position: absolute;
			right: 12%;
			top: 22%;
			font-size: 11rem;
			color: rgba(255, 255, 255, 0.2);
		}
	}
	@keyframes drift {
		from {
			transform: scale(1.02);
		}
		to {
			transform: scale(1.09) translate3d(-1.2%, -0.6%, 0);
		}
	}
	.scrim {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background:
			linear-gradient(90deg, rgba(7, 9, 8, 0.9) 0%, rgba(7, 9, 8, 0.6) 28%, rgba(7, 9, 8, 0.12) 56%, rgba(7, 9, 8, 0) 74%),
			linear-gradient(0deg, var(--bg) 0%, rgba(11, 13, 12, 0.95) 34%, rgba(11, 13, 12, 0.55) 48%, rgba(11, 13, 12, 0) 66%),
			linear-gradient(180deg, rgba(7, 9, 8, 0.6) 0%, rgba(7, 9, 8, 0) 16%);
	}

	/* ---------------------------------------------------------------- the featured game */

	.bar {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
		padding-top: 0.9rem;
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.7);
		h1 {
			margin: 0;
			font-family: var(--serif, Georgia, serif);
			font-size: 1.15rem;
			font-weight: 600;
			letter-spacing: 0.01em;
			color: #fff;
			em {
				margin-left: 0.5rem;
				font-family: var(--ui, system-ui, sans-serif);
				font-style: normal;
				font-size: 0.8rem;
				font-weight: 500;
				opacity: 0.65;
			}
		}
	}
	.count {
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		color: rgba(255, 255, 255, 0.8);
		font-variant-numeric: tabular-nums;
	}
	.info {
		position: relative;
		z-index: 1;
		max-width: min(40rem, 56vw);
		text-shadow:
			0 1px 2px rgba(0, 0, 0, 0.65),
			0 2px 18px rgba(0, 0, 0, 0.45);
	}
	.eyebrow {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0;
		font-size: 0.74rem;
		font-weight: 700;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: rgba(255, 255, 255, 0.88);
		i {
			flex: 0 0 auto;
			width: 0.55rem;
			height: 0.55rem;
			border-radius: 50%;
			box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.35);
		}
	}
	.title {
		margin: 0.45rem 0 0;
		font-family: var(--serif, Georgia, serif);
		font-size: clamp(2.3rem, 4.4vw, 4.2rem);
		font-weight: 600;
		line-height: 1.02;
		letter-spacing: -0.012em;
		color: #fff;
		.alt {
			display: block;
			margin-top: 0.45rem;
			font-family: var(--ui, system-ui, sans-serif);
			font-size: clamp(0.9rem, 1.3vw, 1.15rem);
			font-weight: 500;
			letter-spacing: 0.06em;
			color: rgba(255, 255, 255, 0.8);
		}
	}
	.with {
		margin: 0.55rem 0 0;
		font-size: 0.95rem;
		font-weight: 650;
		color: color-mix(in srgb, var(--tint) 35%, #fff);
	}
	.blurb {
		display: -webkit-box;
		margin: 0.7rem 0 0;
		max-width: 36rem;
		overflow: hidden;
		font-size: clamp(0.92rem, 1.05vw, 1.04rem);
		line-height: 1.55;
		color: rgba(244, 239, 228, 0.92);
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}
	.acts {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
		margin-top: 1.05rem;
		text-shadow: none;
	}
	.play {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.7rem 1.6rem 0.7rem 1.1rem;
		border-radius: 999px;
		background: #f4efe4;
		color: #121412;
		font-size: 1.02rem;
		font-weight: 750;
		letter-spacing: 0.01em;
		text-decoration: none;
		box-shadow: 0 10px 28px rgba(0, 0, 0, 0.4);
		transition:
			transform 0.16s ease,
			background-color 0.16s ease;
		.material-symbols-outlined {
			font-size: 1.6rem;
		}
		&:hover {
			background: #fff;
			transform: scale(1.035);
		}
		&:focus-visible {
			outline: 3px solid #fff;
			outline-offset: 3px;
			background: #fff;
		}
	}
	.hub.pad .play:focus {
		outline: 3px solid #fff;
		outline-offset: 3px;
	}
	.wait {
		padding: 0.62rem 1.2rem;
		border-radius: 999px;
		border: 1px solid rgba(255, 255, 255, 0.45);
		color: rgba(255, 255, 255, 0.85);
		font-weight: 650;
	}
	.chip {
		padding: 0.3rem 0.78rem;
		border-radius: 999px;
		border: 1px solid var(--c);
		background: rgba(8, 10, 9, 0.5);
		color: var(--c);
		font-size: 0.7rem;
		font-weight: 650;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		backdrop-filter: blur(6px);
	}

	/* ---------------------------------------------------------------- the shelves */

	.row {
		position: relative;
		margin-top: 0.35rem;
		> header {
			display: flex;
			align-items: baseline;
			gap: 0.75rem;
			min-width: 0;
			padding: 0 var(--pr) 0 var(--pl);
		}
		h2 {
			flex: 0 0 auto;
			margin: 0;
			font-family: var(--serif, Georgia, serif);
			font-size: 1.18rem;
			font-weight: 600;
			color: #fff;
			em {
				margin-left: 0.45rem;
				font-family: var(--ui, system-ui, sans-serif);
				font-style: normal;
				font-size: 0.78rem;
				font-weight: 500;
				opacity: 0.55;
			}
		}
		> header p {
			flex: 1 1 auto;
			min-width: 0;
			margin: 0;
			overflow: hidden;
			font-size: 0.8rem;
			color: var(--soft);
			white-space: nowrap;
			text-overflow: ellipsis;
		}
	}
	.track {
		position: relative;
	}
	.tiles {
		--w: clamp(14.5rem, 19vw, 20rem);
		display: flex;
		gap: 0.85rem;
		margin: 0;
		padding: 0.65rem var(--pr) 1rem var(--pl);
		overflow-x: auto;
		overflow-y: hidden;
		list-style: none;
		overscroll-behavior-x: contain;
		scroll-snap-type: x mandatory;
		scroll-padding-inline: var(--pl) var(--pr);
		scrollbar-width: none;
		&::-webkit-scrollbar {
			display: none;
		}
		> li {
			flex: 0 0 auto;
			scroll-snap-align: start;
		}
	}
	.tile {
		position: relative;
		display: block;
		width: var(--w);
		aspect-ratio: 16 / 9;
		margin: 0;
		padding: 0;
		overflow: hidden;
		border: 0;
		border-radius: 0.75rem;
		background:
			radial-gradient(120% 140% at 20% 0%, color-mix(in srgb, var(--tint) 80%, #fff) 0%, transparent 60%),
			linear-gradient(135deg, var(--tint), color-mix(in srgb, var(--tint) 40%, #000));
		color: #fff;
		font: inherit;
		text-align: left;
		text-decoration: none;
		cursor: pointer;
		outline: none;
		box-shadow: 0 8px 22px rgba(0, 0, 0, 0.45);
		scroll-margin: 2.8rem var(--pr) 1rem var(--pl);
		transition:
			transform 0.2s ease,
			box-shadow 0.2s ease;
		img {
			position: absolute;
			inset: 0;
			width: 100%;
			height: 100%;
			object-fit: cover;
			transition: transform 0.6s ease;
		}
		.glyph {
			position: absolute;
			inset: 0;
			display: grid;
			place-items: center;
			font-size: 3.2rem;
			color: rgba(255, 255, 255, 0.92);
		}
		/* the game in the art above: a bar of its colour under the tile */
		&::after {
			content: '';
			position: absolute;
			left: 0.8rem;
			right: 0.8rem;
			bottom: 0;
			height: 3px;
			border-radius: 3px 3px 0 0;
			background: color-mix(in srgb, var(--tint) 40%, #fff);
			transform: scaleX(0);
			transition: transform 0.25s ease;
		}
		&.on::after {
			transform: scaleX(1);
		}
		&.soon {
			cursor: default;
			img,
			.glyph {
				filter: saturate(0.5) brightness(0.7);
			}
		}
		&:focus-visible {
			transform: scale(1.045);
			box-shadow:
				0 0 0 3px #fff,
				0 18px 40px rgba(0, 0, 0, 0.6);
			img {
				transform: scale(1.06);
			}
		}
	}
	.hub.pad .tile:focus {
		transform: scale(1.045);
		box-shadow:
			0 0 0 3px #fff,
			0 18px 40px rgba(0, 0, 0, 0.6);
	}
	@media (hover: hover) and (pointer: fine) {
		.tile:hover {
			transform: scale(1.045);
			box-shadow:
				0 0 0 3px #fff,
				0 18px 40px rgba(0, 0, 0, 0.6);
			img {
				transform: scale(1.06);
			}
		}
	}
	.shade {
		position: absolute;
		inset: 0;
		background:
			linear-gradient(0deg, rgba(6, 8, 7, 0.88) 0%, rgba(6, 8, 7, 0.4) 36%, rgba(6, 8, 7, 0) 62%),
			linear-gradient(180deg, rgba(6, 8, 7, 0.42) 0%, rgba(6, 8, 7, 0) 30%);
	}
	.genre,
	.badge {
		position: absolute;
		top: 0.55rem;
		padding: 0.18rem 0.55rem;
		border-radius: 999px;
		font-size: 0.62rem;
		font-weight: 700;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		backdrop-filter: blur(4px);
	}
	.genre {
		left: 0.55rem;
		background: rgba(8, 10, 9, 0.62);
	}
	.badge {
		right: 0.55rem;
		border: 1px solid rgba(255, 255, 255, 0.55);
		background: rgba(8, 10, 9, 0.5);
	}
	.name {
		position: absolute;
		left: 0.8rem;
		right: 0.8rem;
		bottom: 0.62rem;
		display: flex;
		flex-direction: column;
		gap: 0.05rem;
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.85);
		strong {
			font-size: 1rem;
			font-weight: 700;
			line-height: 1.2;
		}
		em {
			font-size: 0.74rem;
			font-style: normal;
			opacity: 0.8;
		}
	}
	.nudge {
		position: absolute;
		top: 0.65rem;
		bottom: 1rem;
		z-index: 2;
		display: grid;
		place-items: center;
		width: clamp(2.4rem, 4vw, 3.4rem);
		margin: 0;
		padding: 0;
		border: 0;
		color: #fff;
		cursor: pointer;
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.2s ease;
		.material-symbols-outlined {
			font-size: 2.2rem;
			text-shadow: 0 1px 6px rgba(0, 0, 0, 0.7);
		}
		&.back {
			left: 0;
			background: linear-gradient(90deg, rgba(11, 13, 12, 0.92), rgba(11, 13, 12, 0));
		}
		&.ahead {
			right: 0;
			background: linear-gradient(270deg, rgba(11, 13, 12, 0.92), rgba(11, 13, 12, 0));
		}
	}
	@media (hover: hover) and (pointer: fine) {
		.track:hover .nudge {
			opacity: 1;
			pointer-events: auto;
		}
		.track:global([data-start]) .nudge.back,
		.track:global([data-end]) .nudge.ahead {
			opacity: 0;
			pointer-events: none;
		}
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1.2rem;
		padding: 1.2rem var(--pr) 0.5rem var(--pl);
		font-size: 0.8rem;
		color: var(--soft);
		p {
			flex: 1 1 18rem;
			margin: 0;
		}
		ul {
			display: flex;
			flex-wrap: wrap;
			gap: 0.4rem 1rem;
			margin: 0;
			padding: 0;
			list-style: none;
		}
		li {
			display: inline-flex;
			align-items: center;
			gap: 0.4rem;
		}
		li i {
			width: 0.55rem;
			height: 0.55rem;
			border-radius: 50%;
		}
	}

	/* ---------------------------------------------------------------- one screen: art behind it all */

	@media #{$stage} {
		.hub {
			display: flex;
			flex-direction: column;
			height: 100dvh;
			min-height: 0;
			overflow: hidden;
		}
		.hero {
			display: flex;
			flex: 0 0 auto;
			flex-direction: column;
			height: clamp(20rem, 58dvh, 42rem);
			padding: 0 var(--pr) 0 var(--pl);
		}
		.backdrop {
			position: absolute;
			inset: 0;
		}
		.info {
			margin-top: auto;
			padding-bottom: 1.1rem;
		}
		.shelves {
			position: relative;
			z-index: 1;
			flex: 1 1 0;
			min-height: 0;
			padding-bottom: 1.5rem;
			overflow-y: auto;
			overscroll-behavior: contain;
			scrollbar-width: none;
			mask-image: linear-gradient(180deg, transparent 0, #000 1.1rem);
			&::-webkit-scrollbar {
				display: none;
			}
		}
	}

	/* ---------------------------------------------------------------- wide but short: the page scrolls */

	@media #{$short} {
		.hero {
			position: relative;
			display: flex;
			flex-direction: column;
			min-height: 100svh;
			padding: 0 var(--pr) 0 var(--pl);
		}
		.backdrop {
			position: absolute;
			inset: 0;
		}
		.info {
			margin-top: auto;
			padding-bottom: 0.9rem;
		}
		.title {
			font-size: clamp(1.7rem, 6vh + 0.6rem, 2.6rem);
		}
		.blurb {
			-webkit-line-clamp: 2;
			line-clamp: 2;
		}
		.tiles {
			--w: clamp(12.5rem, 27vw, 16rem);
		}
		.scrim {
			background:
				linear-gradient(90deg, rgba(7, 9, 8, 0.9) 0%, rgba(7, 9, 8, 0.6) 30%, rgba(7, 9, 8, 0.1) 60%, rgba(7, 9, 8, 0) 78%),
				linear-gradient(0deg, var(--bg) 0%, rgba(11, 13, 12, 0.45) 26%, rgba(11, 13, 12, 0) 52%),
				linear-gradient(180deg, rgba(7, 9, 8, 0.6) 0%, rgba(7, 9, 8, 0) 24%);
		}
		.shelves {
			padding-bottom: 1.5rem;
		}
	}

	/* ---------------------------------------------------------------- a phone: banner, then words */

	@media #{$narrow} {
		.hero {
			position: relative;
			display: grid;
			grid-template-columns: minmax(0, 1fr);
		}
		.hero > :global(.site-nav-space) {
			grid-area: 1 / 1;
		}
		.backdrop {
			position: relative;
			grid-area: 2 / 1;
			aspect-ratio: 16 / 9;
		}
		.bar {
			grid-area: 2 / 1;
			align-self: start;
			padding: max(0.75rem, env(safe-area-inset-top, 0px)) var(--pr) 0 var(--pl);
		}
		/* the site's language and theme switch sits in that corner on a phone */
		.count {
			display: none;
		}
		.info {
			grid-area: 3 / 1;
			max-width: none;
			margin-top: -1.4rem;
			padding: 0 var(--pr) 0.3rem var(--pl);
		}
		.title {
			font-size: clamp(1.75rem, 8vw, 2.3rem);
		}
		.scrim {
			background:
				linear-gradient(0deg, var(--bg) 0%, rgba(11, 13, 12, 0.5) 24%, rgba(11, 13, 12, 0) 50%),
				linear-gradient(180deg, rgba(7, 9, 8, 0.62) 0%, rgba(7, 9, 8, 0) 34%);
		}
		.play {
			padding: 0.66rem 1.4rem 0.66rem 1rem;
		}
		.row > header {
			flex-direction: column;
			gap: 0.1rem;
			p {
				white-space: normal;
			}
		}
		.tiles {
			--w: min(72vw, 19rem);
		}
		.shelves {
			padding-bottom: 1.5rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.layer,
		.tile,
		.tile img,
		.tile::after,
		.play,
		.nudge {
			transition: none;
		}
		.layer img {
			animation: none;
		}
		.tile:focus-visible,
		.hub.pad .tile:focus,
		.play:hover {
			transform: none;
		}
		.tile:focus-visible img {
			transform: none;
		}
	}
	@media (prefers-reduced-motion: reduce) and (hover: hover) and (pointer: fine) {
		.tile:hover,
		.tile:hover img {
			transform: none;
		}
	}
</style>
