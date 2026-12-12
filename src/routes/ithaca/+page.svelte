<script lang="ts">
	/*
	 * /ithaca: Ithaca, New York at life size, to fly over and walk through. Not part of the Samhan world: a real
	 * town, measured (see docs/brain/world/ithaca.md). The panel wears the maps' chrome.
	 */
	import { onMount } from 'svelte';
	import { dev } from '$app/environment';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import type { IthacaWorld, Status } from '$lib/ithaca/world';
	import '$lib/regionMaps/mapChrome.scss';

	let canvas = $state<HTMLCanvasElement>();
	let labels = $state<HTMLDivElement>();
	let world = $state<IthacaWorld>();
	let failed = $state('');
	let folded = $state(false);
	let mode = $state<'fly' | 'walk'>('fly');
	let hour = $state(15);
	let playing = $state(false);
	let trees = $state(true);
	let shadows = $state(true);
	let names = $state(true);
	let places = $state<string[]>([]);
	let status = $state<Status>({ ready: false, buildings: 0, buildingsTotal: 0, trees: 0, elev: 0, mode: 'fly', locked: false });
	let touch = $state(false);

	const clock = (h: number) => {
		const m = Math.round(h * 60);
		const hh = Math.floor(m / 60) % 24;
		return `${((hh + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`;
	};

	onMount(() => {
		let gone = false;
		let made: IthacaWorld | undefined;
		touch = matchMedia('(pointer: coarse)').matches;
		shadows = !touch;
		if (innerWidth < 720) folded = true;
		void (async () => {
			try {
				const { IthacaWorld } = await import('$lib/ithaca/world');
				if (gone || !canvas || !labels) return;
				made = new IthacaWorld(canvas, { base: `${base}/ithaca`, labels, status: (s) => (status = s) });
				await made.load();
				if (gone) return;
				/* A link can open on a place, a way of moving and an hour: /ithaca?at=Beebe Lake&mode=walk&hour=19.5 */
				const q = page.url.searchParams;
				const at = q.get('at');
				if (at) made.goTo(at, true);
				const h = Number(q.get('hour'));
				if (q.has('hour') && h >= 0 && h <= 24) hour = h;
				if (q.get('mode') === 'walk') mode = 'walk';
				if (dev) (window as unknown as { __ithaca?: IthacaWorld }).__ithaca = made; // for checks driven from outside
				world = made;
				places = made.places();
			} catch (e) {
				failed = e instanceof Error ? e.message : String(e);
			}
		})();
		return () => {
			gone = true;
			made?.dispose();
		};
	});

	$effect(() => world?.setHour(hour));
	$effect(() => world?.setTrees(trees));
	$effect(() => world?.setShadows(shadows));
	$effect(() => world?.setNames(names));
	$effect(() => world?.setMode(mode));

	/* A day in two minutes. */
	$effect(() => {
		if (!playing) return;
		let last = performance.now();
		let raf = requestAnimationFrame(function step(now) {
			hour = (hour + ((now - last) / 1000) * 0.2) % 24;
			last = now;
			raf = requestAnimationFrame(step);
		});
		return () => cancelAnimationFrame(raf);
	});
</script>

<svelte:head>
	<title>Ithaca, life size · King for All</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="map-page region-map ithaca">
	<div class="atlas open">
		<div class="view">
			<canvas bind:this={canvas} class:walk={mode === 'walk'}></canvas>
			<div class="labels" bind:this={labels}></div>
			{#if !status.ready && !failed}
				<div class="loading">Loading Ithaca…</div>
			{/if}
			{#if failed}
				<div class="loading">The model did not load: {failed}</div>
			{/if}
			{#if mode === 'walk' && !touch && !status.locked && status.ready}
				<div class="hint-mid">Click to look around</div>
			{/if}
			{#if mode === 'walk' && touch}
				<button
					type="button"
					class="go"
					aria-label="Walk forward"
					onpointerdown={() => world?.setForward(true)}
					onpointerup={() => world?.setForward(false)}
					onpointerleave={() => world?.setForward(false)}
					onpointercancel={() => world?.setForward(false)}
				>
					<span class="material-symbols-outlined" aria-hidden="true">arrow_upward</span>
				</button>
			{/if}
		</div>
		<div class="chrome">
			<div class={['corner', 'tl', 'panel', { folded }]}>
				<div class="panel-head">
					<div class="seg" style:--n={2} style:--i={mode === 'fly' ? 0 : 1} role="group" aria-label="How to move">
						<span class="seg-thumb" aria-hidden="true"></span>
						<button type="button" class="seg-btn" aria-pressed={mode === 'fly'} onclick={() => (mode = 'fly')}>
							<span class="material-symbols-outlined" aria-hidden="true">flight</span><span class="chip-text">Fly</span>
						</button>
						<button type="button" class="seg-btn" aria-pressed={mode === 'walk'} onclick={() => (mode = 'walk')}>
							<span class="material-symbols-outlined" aria-hidden="true">directions_walk</span><span class="chip-text">Walk</span>
						</button>
					</div>
					<button type="button" class="fold" aria-expanded={!folded} title={folded ? 'Show the settings' : 'Hide the settings'} onclick={() => (folded = !folded)}>
						<span class="material-symbols-outlined" aria-hidden="true">tune</span>
						<span class="material-symbols-outlined chev" aria-hidden="true">expand_less</span>
					</button>
				</div>
				<div class="panel-body" inert={folded}>
					<div class="panel-inner">
						<section class="sect">
							<h2 class="cap">Ithaca, New York<span class="cap-note">life size</span></h2>
							<p class="blurb">
								Cornell, Collegetown, downtown, the gorges and the lake's south end, one unit to the metre. Ground, roofs and trees are
								measured; wall colours and windows are a reading.
							</p>
						</section>

						<section class="sect">
							<h2 class="cap">Midsummer day<span class="cap-note">{clock(hour)}</span></h2>
							<div class="time">
								<button type="button" class="play" aria-pressed={playing} title={playing ? 'Stop the day' : 'Run the day'} onclick={() => (playing = !playing)}>
									<span class="material-symbols-outlined" aria-hidden="true">{playing ? 'pause' : 'play_arrow'}</span>
								</button>
								<input type="range" min="0" max="24" step="0.05" bind:value={hour} aria-label="Hour of the day" />
							</div>
						</section>

						<div class="switches">
							<button type="button" role="switch" class="switch" aria-checked={names} onclick={() => (names = !names)}>
								<span class="track" aria-hidden="true"><span class="knob"></span></span>
								<span class="material-symbols-outlined" aria-hidden="true">title</span>Names
							</button>
							<button type="button" role="switch" class="switch" aria-checked={trees} onclick={() => (trees = !trees)}>
								<span class="track" aria-hidden="true"><span class="knob"></span></span>
								<span class="material-symbols-outlined" aria-hidden="true">park</span>Trees
							</button>
							<button type="button" role="switch" class="switch" aria-checked={shadows} onclick={() => (shadows = !shadows)}>
								<span class="track" aria-hidden="true"><span class="knob"></span></span>
								<span class="material-symbols-outlined" aria-hidden="true">wb_sunny</span>Shadows
							</button>
						</div>

						<section class="sect">
							<h2 class="cap">Go to</h2>
							<div class="places">
								{#each places as name (name)}
									<button type="button" class="place" onclick={() => world?.goTo(name)}>{name}</button>
								{/each}
							</div>
						</section>

						<p class="keys">
							{#if mode === 'fly'}
								{touch ? 'Drag to move, two fingers to turn and zoom.' : 'Drag to move, right-drag to turn, scroll to zoom. W A S D to travel, Q and E to turn, Shift to hurry.'}
							{:else}
								{touch ? 'Drag to look, hold the arrow to walk.' : 'Click the view to look with the mouse. W A S D to walk, Shift to run, Esc to let the mouse go.'}
							{/if}
						</p>
						<p class="foot">
							{#if status.ready}
								{status.elev} m above the sea
								{#if status.buildings < status.buildingsTotal}· buildings {status.buildings} of {status.buildingsTotal} tiles{/if}
							{/if}
						</p>
					</div>
				</div>
			</div>
		</div>
	</div>
</main>

<style lang="scss">
	.ithaca {
		.view {
			position: absolute;
			inset: 0;
			z-index: 0;
			overflow: hidden;
			background: #9fbfdc;
		}
		canvas {
			display: block;
			width: 100%;
			height: 100%;
			touch-action: none;
			cursor: grab;
			&:active {
				cursor: grabbing;
			}
			&.walk {
				cursor: crosshair;
			}
		}
		.labels {
			position: absolute;
			inset: 0;
			overflow: hidden;
			pointer-events: none;
			:global(.ith-label) {
				position: absolute;
				left: 0;
				top: 0;
				padding: 0.16rem 0.5rem;
				border: 1px solid rgb(255 255 255 / 0.22);
				border-radius: 999px;
				background: rgb(12 12 14 / 0.62);
				color: #f6f3ee;
				font: 600 0.68rem/1.2 inherit;
				letter-spacing: 0.01em;
				white-space: nowrap;
				pointer-events: auto;
				cursor: pointer;
				will-change: transform;
			}
			:global(.ith-label::after) {
				content: '';
				position: absolute;
				left: 50%;
				top: 100%;
				width: 1px;
				height: 0.7rem;
				background: rgb(255 255 255 / 0.5);
			}
		}
		.loading,
		.hint-mid {
			position: absolute;
			left: 50%;
			top: 50%;
			translate: -50% -50%;
			padding: 0.5rem 0.9rem;
			border-radius: 999px;
			background: rgb(8 8 10 / 0.72);
			color: #f6f3ee;
			font-size: 0.82rem;
			pointer-events: none;
		}
		.hint-mid {
			top: auto;
			bottom: calc(2rem + var(--tabbar-space, 0px));
			translate: -50% 0;
		}
		.go {
			position: absolute;
			left: 50%;
			bottom: calc(1.4rem + var(--tabbar-space, 0px));
			translate: -50% 0;
			display: grid;
			place-items: center;
			width: 4rem;
			height: 4rem;
			border: 1px solid rgb(255 255 255 / 0.3);
			border-radius: 999px;
			background: rgb(8 8 10 / 0.6);
			color: #fff;
			touch-action: none;
			user-select: none;
			-webkit-user-select: none;
			transition: scale 160ms var(--ease-out);
			&:active {
				scale: 0.94;
			}
		}
		.time {
			display: flex;
			align-items: center;
			gap: 0.45rem;
			padding: 0 0.2rem;
			input {
				flex: 1;
				min-width: 0;
				accent-color: var(--gold);
			}
		}
		.play {
			display: grid;
			place-items: center;
			flex: none;
			width: 2rem;
			height: 2rem;
			border: 1px solid var(--hairline);
			border-radius: 999px;
			background: transparent;
			color: var(--fg);
			cursor: pointer;
			transition: scale 160ms var(--ease-out);
			&:active {
				scale: 0.94;
			}
			&[aria-pressed='true'] {
				border-color: var(--gold);
				color: var(--gold);
			}
			.material-symbols-outlined {
				font-size: 1.15rem;
			}
		}
		.places {
			display: flex;
			flex-wrap: wrap;
			gap: 0.28rem;
			padding: 0 0.15rem;
		}
		.place {
			padding: 0.3rem 0.6rem;
			border: 1px solid var(--hairline);
			border-radius: 999px;
			background: rgb(255 255 255 / 0.04);
			color: var(--fg);
			font-size: 0.72rem;
			cursor: pointer;
			transition:
				background 160ms var(--ease-out),
				scale 160ms var(--ease-out);
			@media (hover: hover) and (pointer: fine) {
				&:hover {
					background: rgb(255 255 255 / 0.1);
				}
			}
			&:active {
				scale: 0.96;
			}
		}
		.keys,
		.foot {
			margin: 0;
			padding: 0 0.3rem;
			font-size: 0.68rem;
			line-height: 1.45;
			color: var(--fg-faint);
		}
		.foot {
			min-height: 1em;
			font-variant-numeric: tabular-nums;
		}
	}
</style>
