<script lang="ts">
	/**
	 * The guide's own page: one painting, one question, one place to type. Everything it shows of
	 * her comes from `$lib/guide`. Asking lets the painting sink into the dark and the conversation
	 * takes the page. The corner shell in the root layout grows over this page on the way in and
	 * fades into it.
	 */
	import { onMount } from 'svelte';
	import { slide } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { storyAsk } from '$lib/storyAsk.svelte';
	import { reading } from '$lib/readingState.svelte';
	import { GUIDE } from '$lib/guide';
	import { leaveGuidePage } from '$lib/guideNav';
	import { lift } from '$lib/guideMotion';
	import { wallImg } from '$lib/img';
	import GuideLog from '$lib/components/GuideLog.svelte';
	import GuideComposer from '$lib/components/GuideComposer.svelte';
	import GuideThreads from '$lib/components/GuideThreads.svelte';

	const ko = $derived(reading.lang === 'ko');
	const lang = $derived(ko ? 'ko' : 'en');
	const started = $derived(storyAsk.messages.length > 0);
	const from = $derived(storyAsk.context.title);
	const starters = $derived(from ? [GUIDE.aboutPage(from), ...GUIDE.starters.slice(1)] : GUIDE.starters);
	const picture = wallImg(GUIDE.picture.src, '(max-aspect-ratio: 1) 110vh, 100vw', [828, 1200, 1920]);

	/* Where the painting's lantern falls once the picture is cropped to the screen. */
	const [atX, atY] = GUIDE.picture.at.split(' ').map((v) => parseFloat(v) / 100);
	let lamp = $state<{ x: number; y: number; r: number } | null>(null);
	function findLamp(img: HTMLImageElement) {
		const place = () => {
			const { naturalWidth: nw, naturalHeight: nh, clientWidth: w, clientHeight: h } = img;
			if (!nw || !w) return;
			const k = Math.max(w / nw, h / nh);
			lamp = { x: (w - nw * k) * atX + GUIDE.picture.lamp.x * nw * k, y: (h - nh * k) * atY + GUIDE.picture.lamp.y * nh * k, r: nw * k * 0.16 };
		};
		const ro = new ResizeObserver(place);
		ro.observe(img);
		img.addEventListener('load', place);
		place();
		return () => {
			ro.disconnect();
			img.removeEventListener('load', place);
		};
	}

	let drawer = $state(false);
	let composer = $state<ReturnType<typeof GuideComposer> | undefined>();
	let threads = $state<ReturnType<typeof GuideThreads> | undefined>();

	onMount(() => {
		storyAsk.restore();
		/* On a phone the keyboard would cover the painting before anyone has seen it. */
		if (!matchMedia('(hover: hover)').matches) return;
		const id = setTimeout(() => composer?.focus(), 620);
		return () => clearTimeout(id);
	});

	function send(preset?: string, from?: Element) {
		if (from) lift(from);
		void storyAsk.send(storyAsk.context.path, lang, preset);
	}

	function retry() {
		void storyAsk.retry(storyAsk.context.path, lang);
	}

	function fresh() {
		storyAsk.reset();
		composer?.focus();
	}

	function picked() {
		drawer = false;
		composer?.focus();
	}

	/** Back to the page the reader came from, with the conversation still open in the corner. */
	function leave() {
		leaveGuidePage(started);
	}

	function onKey(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			drawer = true;
			void threads?.focusSearch();
			return;
		}
		if (e.key !== 'Escape') return;
		e.preventDefault();
		if (drawer) drawer = false;
		else leave();
	}
</script>

<svelte:window onkeydown={onKey} />

<svelte:head>
	<title>{ko ? GUIDE.name.ko : GUIDE.name.en} · {ko ? GUIDE.world.ko : GUIDE.world.en}</title>
	<meta name="description" content={ko ? GUIDE.about.ko : GUIDE.about.en} />
</svelte:head>

<div class="guide page" class:started>
	<img class="painting" {...picture} alt="" fetchpriority="high" decoding="async" style:object-position={GUIDE.picture.at} {@attach findLamp} />
	{#if lamp}
		<span class="lamplight" aria-hidden="true" style:left="{lamp.x}px" style:top="{lamp.y}px" style:--r="{lamp.r}px"></span>
	{/if}

	<GuideThreads bind:this={threads} open={drawer} onclose={() => (drawer = false)} onpick={picked} />

	<header>
		<button
			type="button"
			class="icon"
			onclick={() => (drawer = !drawer)}
			aria-expanded={drawer}
			aria-label={ko ? '지난 대화' : 'Past chats'}
			title={ko ? '지난 대화' : 'Past chats'}
		>
			<span class="material-symbols-outlined" aria-hidden="true">{drawer ? 'close' : 'menu'}</span>
		</button>
		<div class="right">
			{#if started}
				<button type="button" class="icon" onclick={fresh} aria-label={ko ? '새 대화' : 'New chat'} title={ko ? '새 대화' : 'New chat'}>
					<span class="material-symbols-outlined" aria-hidden="true">edit_square</span>
				</button>
			{/if}
			<button type="button" class="icon" onclick={leave} aria-label={ko ? '닫기' : 'Close'} title={ko ? '닫기 (Esc)' : 'Close (Esc)'}>
				<span class="material-symbols-outlined" aria-hidden="true">close</span>
			</button>
		</div>
	</header>

	<GuideLog large anchor="turn" onretry={retry} onask={send} />

	<div class="dock">
		<div class="column">
			{#if !started}
				<h1 out:slide={{ duration: 420, easing: cubicOut }}>
					{#each (ko ? GUIDE.greeting.ko : GUIDE.greeting.en).split(' ') as word, i (i)}<span style:--i={i}>{word}</span>{' '}{/each}
				</h1>
			{:else}
				<h1 class="sr">{ko ? GUIDE.ask.ko : GUIDE.ask.en}</h1>
			{/if}

			<GuideComposer bind:this={composer} id="guide-page-q" large onsend={() => send()} />

			{#if !started}
				<ul class="starters" out:slide={{ duration: 420, easing: cubicOut }}>
					{#each starters as q, i (q.en)}
						<li style:--i={i}><button type="button" onclick={(e) => send(ko ? q.ko : q.en, e.currentTarget)}>{ko ? q.ko : q.en}</button></li>
					{/each}
				</ul>
			{/if}

			<p class="fine">{ko ? GUIDE.caution.ko : GUIDE.caution.en}</p>
		</div>
	</div>
</div>

<style lang="scss">
	.page {
		position: fixed;
		inset: 0;
		z-index: 200;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		background: var(--guide-ink);
		animation: arrive 420ms ease both;
	}

	@keyframes arrive {
		from {
			opacity: 0;
		}
	}

	/* The only picture and the only light. It sinks when the talk begins. */
	.painting {
		position: absolute;
		inset: 0 0 auto;
		width: 100%;
		height: 74dvh;
		object-fit: cover;
		mask-image: linear-gradient(#000 62%, transparent);
		transition:
			opacity 1100ms ease,
			transform 1400ms cubic-bezier(0.2, 0.8, 0.2, 1);
		.started & {
			opacity: 0.07;
			transform: translateY(-5%);
		}
	}

	/* The painting's own lantern, breathing. It goes out of the picture when the talk begins, and
	   the small lamp beside her words is the same one. */
	.lamplight {
		position: absolute;
		width: calc(var(--r) * 2);
		height: calc(var(--r) * 2);
		margin: calc(var(--r) * -1) 0 0 calc(var(--r) * -1);
		border-radius: 50%;
		pointer-events: none;
		background: radial-gradient(closest-side, rgba(255, 190, 104, 0.4), rgba(242, 150, 60, 0.13) 45%, transparent);
		mix-blend-mode: screen;
		animation: glow 5.2s ease-in-out infinite;
		transition: opacity 900ms ease;
		.started & {
			opacity: 0;
			animation: none;
		}
	}

	@keyframes glow {
		0%,
		100% {
			opacity: 0.55;
			scale: 0.94;
		}
		38% {
			opacity: 1;
			scale: 1.04;
		}
		52% {
			opacity: 0.82;
			scale: 1;
		}
		66% {
			opacity: 0.95;
			scale: 1.02;
		}
	}

	header {
		position: absolute;
		inset: 0 0 auto;
		z-index: 6;
		display: flex;
		justify-content: space-between;
		padding: calc(0.8rem + env(safe-area-inset-top, 0px)) 0.9rem 0;
		pointer-events: none;
		&::before {
			content: '';
			position: absolute;
			inset: 0 0 -1.6rem;
			z-index: -1;
			background: linear-gradient(var(--guide-ink) 45%, transparent);
			opacity: 0;
			transition: opacity 600ms ease;
			.started & {
				opacity: 1;
			}
		}
	}

	.right {
		display: flex;
		gap: 0.2rem;
	}

	.icon {
		width: 2.75rem;
		height: 2.75rem;
		display: grid;
		place-items: center;
		border: none;
		border-radius: 12px;
		background: transparent;
		color: var(--guide-cream);
		opacity: 0.75;
		cursor: pointer;
		pointer-events: auto;
		transition: opacity 0.15s ease;
		&:hover {
			opacity: 1;
		}
		& .material-symbols-outlined {
			font-size: 1.4rem;
		}
	}

	.dock {
		position: absolute;
		inset: auto 0 0;
		z-index: 3;
		padding: 3rem 1.5rem calc(0.9rem + env(safe-area-inset-bottom, 0px));
		pointer-events: none;
		.started & {
			background: linear-gradient(transparent, var(--guide-ink) 3rem);
		}
	}

	.column {
		max-width: 42rem;
		margin: 0 auto;
		pointer-events: auto;
	}

	h1:not(.sr) {
		margin: 0;
		padding-bottom: 1.4rem;
		font-family: var(--guide-voice);
		font-size: clamp(2.2rem, 5.4vw, 3.5rem);
		font-weight: 500;
		line-height: 1.08;
		letter-spacing: -0.025em;
		text-wrap: balance;
		span {
			display: inline-block;
			animation: word 900ms cubic-bezier(0.22, 1, 0.36, 1) calc(260ms + var(--i) * 90ms) both;
		}
	}

	@keyframes word {
		from {
			opacity: 0;
			transform: translateY(0.45em);
			filter: blur(6px);
		}
	}

	.starters {
		margin: 0;
		padding: 0.9rem 0 0;
		list-style: none;
		li {
			animation: word 800ms cubic-bezier(0.22, 1, 0.36, 1) calc(900ms + var(--i) * 90ms) both;
		}
		button {
			padding: 0.42rem 0;
			border: none;
			background: none;
			font: inherit;
			font-family: var(--guide-voice);
			font-size: 1.08rem;
			line-height: 1.4;
			text-align: left;
			color: var(--guide-soft);
			cursor: pointer;
			transition:
				color 0.3s ease,
				transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
			&:hover,
			&:focus-visible {
				color: var(--guide-cream);
				transform: translateX(0.5rem);
			}
		}
	}

	.fine {
		margin: 0.8rem 0 0;
		font-size: 0.75rem;
		color: var(--guide-quiet);
		.started & {
			margin-top: 0.55rem;
			text-align: center;
		}
	}

	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	@media (max-width: 720px) {
		.dock {
			padding-inline: 1.15rem;
		}
		.painting {
			height: 66dvh;
		}
	}

	/* A phone on its side has room for the question and little else. */
	@media (max-height: 34rem) {
		.starters {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.page,
		.lamplight,
		h1 span,
		.starters li {
			animation: none;
		}
		.painting,
		header::before {
			transition-duration: 1ms;
		}
	}
</style>
