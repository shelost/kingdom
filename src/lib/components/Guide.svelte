<script lang="ts">
	/**
	 * This world's guide (`$lib/guide`). One fixed shell in the root layout that changes shape:
	 * the corner pill grows into the floating panel, and on her own page the shell grows to fill
	 * the screen and fades into the full chat page beneath it. Leaving the page, it reappears
	 * full-size and shrinks back. The panel body is laid out at its open size and anchored
	 * bottom-right, so the shell unfolds over it instead of squeezing it.
	 */
	import { onMount, tick } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { storyAsk } from '$lib/storyAsk.svelte';
	import { reading } from '$lib/readingState.svelte';
	import { GUIDE } from '$lib/guide';
	import { GUIDE_PATH, leaveGuidePage, openGuidePage } from '$lib/guideNav';
	import { optimizeSrc } from '$lib/img';
	import { lift } from '$lib/guideMotion';
	import GuideMark from '$lib/components/GuideMark.svelte';
	import GuideLog from '$lib/components/GuideLog.svelte';
	import GuideComposer from '$lib/components/GuideComposer.svelte';
	import '$lib/components/guideTones.css';

	type Mode = 'fab' | 'panel' | 'page';

	const ko = $derived(reading.lang === 'ko');
	const lang = $derived(ko ? 'ko' : 'en');
	const onPage = $derived(page.url.pathname === GUIDE_PATH);
	const mode = $derived<Mode>(onPage ? 'page' : storyAsk.open ? 'panel' : 'fab');
	const name = $derived(ko ? GUIDE.name.ko : GUIDE.name.en);
	const path = $derived(`${page.url.pathname}${page.url.search}`);

	let ready = $state(false);
	let fabEl = $state<HTMLButtonElement | undefined>();
	let composer = $state<ReturnType<typeof GuideComposer> | undefined>();

	onMount(() => {
		storyAsk.restore();
		const raf = requestAnimationFrame(() => (ready = true));
		return () => cancelAnimationFrame(raf);
	});

	afterNavigate(() => {
		if (page.url.pathname === GUIDE_PATH) return;
		storyAsk.context = {
			path: `${page.url.pathname}${page.url.search}`,
			title: document.title.split(/\s[|·—–-]\s/)[0].trim()
		};
	});

	function send(preset?: string, from?: Element) {
		if (from) lift(from);
		void storyAsk.send(path, lang, preset);
	}

	function retry() {
		void storyAsk.retry(path, lang);
	}

	function onKey(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'j') {
			e.preventDefault();
			if (mode === 'page') leaveGuidePage(false);
			else storyAsk.toggle();
			return;
		}
		/* The page handles its own Escape (it closes the chat drawer first). */
		if (e.key === 'Escape' && mode === 'panel') {
			e.stopPropagation();
			storyAsk.hide();
		}
	}

	/* Focus follows the shape: the composer once the panel has opened, the pill once it closes. */
	let lastMode: Mode | undefined;
	$effect(() => {
		const m = mode;
		const prev = lastMode;
		lastMode = m;
		if (prev === undefined || prev === m || m === 'page') return;
		const id = setTimeout(() => {
			void tick().then(() => {
				if (m === 'fab') fabEl?.focus({ preventScroll: true });
				else composer?.focus();
			});
		}, 260);
		return () => clearTimeout(id);
	});
</script>

<svelte:window onkeydown={onKey} />

<div class="guide shell {mode}" class:ready inert={mode === 'page'}>
	<button
		type="button"
		class="pill"
		bind:this={fabEl}
		onclick={() => storyAsk.show()}
		tabindex={mode === 'fab' ? 0 : -1}
		aria-hidden={mode !== 'fab'}
		aria-label={ko ? GUIDE.ask.ko : GUIDE.ask.en}
		title={`${ko ? GUIDE.ask.ko : GUIDE.ask.en} (⌘J)`}
	>
		<span
			class="face"
			class:lit={storyAsk.pending}
			style:background-image="url({optimizeSrc(GUIDE.face.src, 256)})"
			style:background-size={GUIDE.face.zoom}
			style:background-position={GUIDE.face.at}
		></span>
		<span>{name}</span>
	</button>

	<section class="body" inert={mode !== 'panel'} aria-label={ko ? GUIDE.ask.ko : GUIDE.ask.en}>
		<header>
			<p class="name">{name}</p>
			{#if storyAsk.pending}<GuideMark lit />{/if}
			<div class="tools">
				{#if storyAsk.messages.length}
					<button
						type="button"
						class="icon"
						onclick={() => storyAsk.reset()}
						aria-label={ko ? '새 대화' : 'New chat'}
						title={ko ? '새 대화' : 'New chat'}
					>
						<span class="material-symbols-outlined" aria-hidden="true">edit_square</span>
					</button>
				{/if}
				<button
					type="button"
					class="icon"
					onclick={openGuidePage}
					aria-label={ko ? '전체 화면' : 'Open full page'}
					title={ko ? '전체 화면' : 'Open full page'}
				>
					<span class="material-symbols-outlined" aria-hidden="true">open_in_full</span>
				</button>
				<button
					type="button"
					class="icon"
					onclick={() => storyAsk.hide()}
					aria-label={ko ? '닫기' : 'Close'}
					title={ko ? '닫기' : 'Close'}
				>
					<span class="material-symbols-outlined" aria-hidden="true">close</span>
				</button>
			</div>
		</header>

		<GuideLog onretry={retry} onask={send}>
			{#snippet empty()}
				<div class="empty">
					<h2>{ko ? GUIDE.greeting.ko : GUIDE.greeting.en}</h2>
					<ul>
						{#each GUIDE.starters as q (q.en)}
							<li><button type="button" onclick={(e) => send(ko ? q.ko : q.en, e.currentTarget)}>{ko ? q.ko : q.en}</button></li>
						{/each}
					</ul>
				</div>
			{/snippet}
		</GuideLog>

		<div class="foot">
			<GuideComposer bind:this={composer} id="guide-panel-q" onsend={() => send()} />
			<p class="fine">{ko ? GUIDE.caution.ko : GUIDE.caution.en}</p>
		</div>
	</section>
</div>

<style lang="scss">
	$ease: cubic-bezier(0.32, 0.72, 0, 1);
	$morph: 560ms;

	.shell {
		/* Sizes for each shape. The body always keeps the panel size. */
		--fab-w: var(--guide-fab, 5.9rem);
		--fab-h: 2.9rem;
		--panel-w: min(27rem, calc(100vw - 1.4rem));
		--panel-h: min(38rem, calc(100dvh - 6.5rem));
		--edge: 1.1rem;
		--w: var(--fab-w);
		--h: var(--fab-h);

		position: fixed;
		/* Beside an open wiki entry, not on it (WikiPeek says how wide it is). */
		right: min(calc(var(--edge) + var(--app-push, 0px) + var(--beside, 0px)), calc(100vw - var(--w) - var(--edge)));
		bottom: var(--edge);
		z-index: 210;
		width: var(--w);
		height: var(--h);
		border-radius: 1.45rem;
		overflow: hidden;
		background: var(--guide-ink);
		box-shadow:
			inset 0 0 0 1px var(--guide-line),
			0 6px 24px -10px rgba(0, 0, 0, 0.5);

		&.ready {
			transition:
				width $morph $ease,
				height $morph $ease,
				right $morph $ease,
				bottom $morph $ease,
				border-radius $morph $ease,
				opacity 0s;
		}

		&.panel {
			--w: var(--panel-w);
			--h: var(--panel-h);
			border-radius: 18px;
		}

		/* Grow to the screen, then hand over to the page underneath. */
		&.page {
			--w: 100vw;
			--h: 100dvh;
			right: 0;
			bottom: 0;
			border-radius: 0;
			opacity: 0;
			pointer-events: none;
			box-shadow: none;
			&.ready {
				transition:
					width $morph $ease,
					height $morph $ease,
					right $morph $ease,
					bottom $morph $ease,
					border-radius $morph $ease,
					opacity 260ms ease 480ms;
			}
		}
	}

	/* The pill. It fades as the shell starts to grow and returns as it lands. */
	.pill {
		position: absolute;
		right: 0;
		bottom: 0;
		width: var(--fab-w);
		height: var(--fab-h);
		z-index: 2;
		display: flex;
		align-items: center;
		gap: 0.55rem;
		padding: 0 0.9rem 0 0.4rem;
		border: none;
		border-radius: inherit;
		background: transparent;
		color: var(--guide-cream);
		font-family: var(--guide-voice);
		font-size: 1.08rem;
		font-weight: 500;
		cursor: pointer;
		transition: opacity 220ms ease 260ms;
		&:focus-visible {
			outline-offset: -3px;
		}
		.shell:not(.fab) & {
			opacity: 0;
			pointer-events: none;
			transition: opacity 120ms ease;
		}
	}

	.face {
		flex: 0 0 auto;
		width: 2.1rem;
		height: 2.1rem;
		border-radius: 50%;
		background-color: #1e3b38;
		background-repeat: no-repeat;
		box-shadow: 0 0 0 1px var(--guide-line);
		transition: box-shadow 0.3s ease;
		.pill:hover &,
		&.lit {
			box-shadow: 0 0 0 1.5px var(--guide-lamp);
		}
	}

	.body {
		position: absolute;
		right: 0;
		bottom: 0;
		z-index: 1;
		width: var(--panel-w);
		height: var(--panel-h);
		display: flex;
		flex-direction: column;
		opacity: 0;
		transition: opacity 160ms ease;
		.shell.panel & {
			opacity: 1;
			transition: opacity 300ms ease 140ms;
		}
	}

	header {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		gap: 0.7rem;
		padding: 0.7rem 0.6rem 0.6rem 1.2rem;
	}

	.name {
		margin: 0;
		font-family: var(--guide-voice);
		font-size: 1.2rem;
		font-weight: 500;
		line-height: 1;
	}

	.tools {
		margin-left: auto;
		display: flex;
	}

	.icon {
		width: 2.3rem;
		height: 2.3rem;
		display: grid;
		place-items: center;
		border: none;
		border-radius: 10px;
		background: transparent;
		color: var(--guide-quiet);
		cursor: pointer;
		&:hover {
			color: var(--guide-cream);
		}
		& .material-symbols-outlined {
			font-size: 1.15rem;
		}
	}

	.empty {
		margin-top: auto;
		h2 {
			margin: 0 0 0.9rem;
			font-family: var(--guide-voice);
			font-size: 1.8rem;
			font-weight: 500;
			line-height: 1.15;
			letter-spacing: -0.02em;
		}
		ul {
			margin: 0;
			padding: 0;
			list-style: none;
		}
		button {
			width: 100%;
			padding: 0.5rem 0;
			border: none;
			background: none;
			font: inherit;
			font-family: var(--guide-voice);
			font-size: 1rem;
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
				transform: translateX(0.4rem);
			}
		}
	}

	.foot {
		flex: 0 0 auto;
		padding: 0.3rem 0.75rem 0.6rem;
	}

	.fine {
		margin: 0.45rem 0 0;
		text-align: center;
		font-size: 0.72rem;
		color: var(--guide-quiet);
	}

	@media (max-width: 720px) {
		.shell {
			--edge: 0.7rem;
			bottom: calc(var(--tabbar-space, 0px) + 0.7rem);
			&.panel {
				--panel-h: min(38rem, calc(100dvh - var(--tabbar-space, 0px) - 5rem));
			}
			&.page {
				bottom: 0;
			}
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.shell.ready,
		.shell.page.ready,
		.body,
		.pill {
			transition: opacity 150ms ease !important;
		}
	}
</style>
