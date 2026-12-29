<script lang="ts">
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import type { Attachment } from 'svelte/attachments';
	import { resolve } from '$app/paths';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { optimizeSrc } from '$lib/img';
	import { reading } from '$lib/readingState.svelte';
	import { artFor } from '../art';
	import { rememberGame } from '../catalog';
	import type { ButtonId, GameMeta, HudState, Quality, Text } from '../core/types';
	import type { Runner, RunState } from '../core/run';
	import type { StickView } from '../core/input';
	import WorldSwitch from './WorldSwitch.svelte';

	/**
	 * The frame every game plays in: canvas, HUD, help and basis card, pause, result, and the thumb
	 * controls on a phone. A game never draws its own chrome; it sets the HUD state and this draws it.
	 */

	let { meta, params = {} }: { meta: GameMeta; params?: Record<string, string> } = $props();

	let frame = $state<HTMLElement | null>(null);
	let canvas = $state<HTMLCanvasElement | null>(null);
	let labels = $state<HTMLElement | null>(null);
	let own = $state<HTMLElement | null>(null);
	let hud = $state.raw<HudState>({});
	let run = $state<RunState>('loading');
	let failed = $state<string | null>(null);
	let stick = $state.raw<StickView | null>(null);
	let help = $state(true);
	let muted = $state(false);
	let quality = $state<Quality>('medium');
	let fps = $state(0);
	let full = $state(false);
	let coarse = $state(false);
	let still = $state(false);
	let runner: Runner | null = null;

	const ko = $derived(reading.lang === 'ko');
	const t = (en: string, k: string) => (ko ? k : en);
	const tx = (v: Text | string | null | undefined) => (v == null ? '' : typeof v === 'string' ? v : ko ? v.ko : v.en);
	const BASIS = {
		record: { en: 'From the record', ko: '기록', color: '#7fb0ff' },
		legend: { en: 'Legend', ko: '전승', color: '#e3b23c' },
		invention: { en: 'Our invention', ko: '창작', color: '#d08be0' },
		mixed: { en: 'Record and invention', ko: '기록과 창작', color: '#9fd3a8' }
	} as const;
	const basis = $derived(BASIS[meta.basis.kind]);
	/** The game's key art, shown dimmed while the scene is raised. */
	const art = $derived(artFor(meta.id));
	const arrive: Attachment<HTMLImageElement> = (img) => {
		const on = () => img.classList.add('in');
		if (img.complete) return void on();
		img.addEventListener('load', on, { once: true });
		return () => img.removeEventListener('load', on);
	};
	const barsLeft = $derived((hud.bars ?? []).filter((b) => b.side !== 'right'));
	const barsRight = $derived((hud.bars ?? []).filter((b) => b.side === 'right'));
	const playing = $derived(run === 'playing' || run === 'over');
	// on a phone the card names thumbs and buttons, and drops what only a keyboard has
	const controls = $derived((meta.controls ?? []).filter((c) => !coarse || c.touch !== null));
	// the thumb buttons are on screen: what sits at the foot of the screen keeps clear of them
	const thumbs = $derived(coarse && playing && !help && !hud.menu && !hud.result && !!meta.touch?.buttons?.length);

	onMount(() => {
		let dead = false;
		coarse = window.matchMedia('(pointer: coarse)').matches;
		still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		// the hub features the game played last
		if (!meta.hidden) rememberGame(meta.id);
		// a link that already says what to play (`?go=1`) and the tools skip the title card
		if (params.go === '1' || meta.hidden) help = false;
		// a game owns the whole screen: the site's assistant button would sit on the thumb buttons
		document.documentElement.classList.add('in-game');
		(async () => {
			const { runGame, saveFor } = await import('../core/run');
			if (dead || !canvas || !labels || !own) return;
			quality = saveFor('shell').get<Quality>('quality', 'medium');
			runner = runGame(meta, canvas, labels, {
				lang: () => (reading.lang === 'ko' ? 'ko' : 'en'),
				onHud: (h) => (hud = h),
				onState: (s, err) => {
					run = s;
					failed = err ?? null;
					// the title card holds the clock until it is put away
					if (s === 'playing' && help) runner?.pause(true);
				},
				onStick: (v) => (stick = v),
				onFps: (n) => (fps = n),
				overlay: own,
				params
			});
			muted = runner.sound.muted;
		})();
		const onFull = () => (full = !!document.fullscreenElement);
		document.addEventListener('fullscreenchange', onFull);
		return () => {
			dead = true;
			document.documentElement.classList.remove('in-game');
			document.removeEventListener('fullscreenchange', onFull);
			runner?.dispose();
			runner = null;
		};
	});

	function begin() {
		help = false;
		runner?.pause(false);
	}
	function togglePause() {
		if (help) return begin();
		if (run === 'playing') runner?.pause(true);
		else if (run === 'paused') runner?.pause(false);
	}
	function showHelp() {
		help = true;
		runner?.pause(true);
	}
	function again() {
		help = false;
		void runner?.restart();
	}
	function setMuted(on: boolean) {
		muted = on;
		runner?.sound.setMuted(on);
	}
	function setQuality() {
		runner?.setQuality(quality);
	}
	function toggleFull() {
		if (document.fullscreenElement) void document.exitFullscreen();
		else void frame?.requestFullscreen?.().catch(() => {});
	}
	function onKey(e: KeyboardEvent) {
		const el = e.target as HTMLElement | null;
		if (el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA')) return;
		if (e.code === 'Escape' || e.code === 'KeyP') {
			if (hud.menu?.cancel) runner?.act(hud.menu.id, null);
			else togglePause();
		} else if (e.code === 'Enter' && help) begin();
		else if (e.code === 'Enter' && run === 'over') again();
	}
	const press = (id: ButtonId, on: boolean) => runner?.input.setButton(id, on);
</script>

<svelte:window onkeydown={onKey} />

<main class={['game', { ko }]} data-game style:--tint={meta.tint}>
	<SiteNavSpace />
	<div class={['frame', meta.realm ?? 'living']} bind:this={frame}>
		<canvas bind:this={canvas} class="view"></canvas>
		<div class="labels" bind:this={labels}></div>
		<div class="own" bind:this={own}></div>

		{#if failed}
			<p class="busy">{t('This game could not start', '놀이를 열지 못했습니다')}: {failed}</p>
		{:else if run === 'loading'}
			<div class={['splash', meta.realm ?? 'living']} out:fade={{ duration: still ? 0 : 450 }}>
				{#if art}
					<img class="splash-art" src={optimizeSrc(art.hero, 1200)} alt="" style:object-position={art.heroAt ?? '50% 50%'} {@attach arrive} />
				{/if}
				<div class="splash-words">
					<small>{t(meta.genre.en, meta.genre.ko)}</small>
					<strong>{t(meta.en, meta.ko)}</strong>
					<em>{t(meta.ko, meta.en)}</em>
					<p>{t('Setting the stage…', '무대를 세우는 중…')}</p>
					<span class="loader" aria-hidden="true"><i></i></span>
				</div>
			</div>
		{/if}

		<header class="top">
			<div class="where">
				<a class="back" href={resolve('/games')} title={t('All games', '모든 놀이')} aria-label={t('All games', '모든 놀이')}>←</a>
				<div>
					<strong>{tx(hud.title) || t(meta.en, meta.ko)}</strong>
					<small>{tx(hud.sub) || t(meta.genre.en, meta.genre.ko)}</small>
				</div>
			</div>
			<div class="tools">
				{#if meta.category === 'open'}<WorldSwitch current={meta.id} />{/if}
				<button type="button" class="pill icon" onclick={() => setMuted(!muted)} title={t('Sound', '소리')} aria-label={t('Sound', '소리')} aria-pressed={!muted}>
					<span class="material-symbols-outlined" aria-hidden="true">{muted ? 'volume_off' : 'volume_up'}</span>
				</button>
				<select class="pill" bind:value={quality} onchange={setQuality} aria-label={t('Quality', '화질')}>
					<option value="low">{t('Low', '낮음')}</option>
					<option value="medium">{t('Medium', '보통')}</option>
					<option value="high">{t('High', '높음')}</option>
				</select>
				<button type="button" class="pill icon" onclick={toggleFull} title={t('Full screen', '전체 화면')} aria-label={t('Full screen', '전체 화면')}>
					<span class="material-symbols-outlined" aria-hidden="true">{full ? 'fullscreen_exit' : 'fullscreen'}</span>
				</button>
				<button type="button" class="pill icon" onclick={togglePause} title={t('Pause (Esc)', '멈춤 (Esc)')} aria-label={t('Pause', '멈춤')} disabled={!playing && run !== 'paused'}>
					<span class="material-symbols-outlined" aria-hidden="true">{run === 'paused' ? 'play_arrow' : 'pause'}</span>
				</button>
				<button type="button" class={['pill', { on: help }]} onclick={() => (help ? begin() : showHelp())} aria-label={t('How to play', '놀이 방법')}>?</button>
			</div>
		</header>

		{#if hud.bars?.length}
			<div class="bars">
				<div class="side">
					{#each barsLeft as b (b.id)}
						<div class="bar" style:--c={b.color ?? '#e9c15a'}>
							<span class="name">{tx(b.label)}{#if b.pips}<i class="pips">{'●'.repeat(b.pips)}</i>{/if}</span>
							<span class="track"><i style:width="{Math.max(0, Math.min(100, (b.value / b.max) * 100))}%"></i></span>
							{#if b.sub}<span class="track sub" style:--c={b.sub.color ?? '#8fc3ff'}><i style:width="{Math.max(0, Math.min(100, (b.sub.value / b.sub.max) * 100))}%"></i></span>{/if}
						</div>
					{/each}
				</div>
				<div class="side right">
					{#each barsRight as b (b.id)}
						<div class="bar" style:--c={b.color ?? '#e9c15a'}>
							<span class="name">{#if b.pips}<i class="pips">{'●'.repeat(b.pips)}</i>{/if}{tx(b.label)}</span>
							<span class="track"><i style:width="{Math.max(0, Math.min(100, (b.value / b.max) * 100))}%"></i></span>
							{#if b.sub}<span class="track sub" style:--c={b.sub.color ?? '#8fc3ff'}><i style:width="{Math.max(0, Math.min(100, (b.sub.value / b.sub.max) * 100))}%"></i></span>{/if}
						</div>
					{/each}
				</div>
			</div>
		{/if}

		{#if hud.lines?.length}
			<dl class={['lines', { low: !!hud.bars?.length }]}>
				{#each hud.lines as l (l.label.en)}
					<dt>{tx(l.label)}</dt>
					<dd>{tx(l.value)}</dd>
				{/each}
			</dl>
		{/if}

		{#if hud.banner}
			{#key hud.banner}
				<p class="banner">{tx(hud.banner)}</p>
			{/key}
		{/if}
		{#if hud.toast}
			<p class="toast">{tx(hud.toast)}</p>
		{/if}

		<!-- one stack at the foot of the screen: who is speaking, what a key does here, the buttons. They
		     never lie on one another, and with thumb buttons on screen the stack keeps clear of them. -->
		<div class={['foot', { beside: thumbs }]}>
			{#if hud.talk}
				<article class="talk">
					<header>
						<strong>{tx(hud.talk.name)}</strong>
						{#if hud.talk.role}<small>{tx(hud.talk.role)}</small>{/if}
					</header>
					<p>{tx(hud.talk.line)}</p>
				</article>
			{/if}
			{#if hud.prompt && !hud.menu && !hud.result}
				<p class="prompt">{#if hud.prompt.key && !coarse}<kbd>{hud.prompt.key}</kbd>{/if}{tx(hud.prompt.text)}</p>
			{/if}
			{#if hud.actions?.length && !hud.result}
				<div class="actions">
					{#each hud.actions as a (a.id + String(a.arg ?? ''))}
						<button type="button" class={['pill act', { on: a.on }]} disabled={a.off} onclick={() => runner?.act(a.id, a.arg)}>
							{#if a.key && !coarse}<kbd>{a.key}</kbd>{/if}{tx(a.label)}
						</button>
					{/each}
				</div>
			{/if}
		</div>

		{#if thumbs && meta.touch?.buttons}
			<div class="thumbs">
				{#each meta.touch.buttons as b, i (b.id)}
					<button
						type="button"
						class="thumb n{i}"
						onpointerdown={(e) => {
							e.preventDefault();
							press(b.id, true);
						}}
						onpointerup={() => press(b.id, false)}
						onpointerleave={() => press(b.id, false)}
						onpointercancel={() => press(b.id, false)}
						oncontextmenu={(e) => e.preventDefault()}>{t(b.en, b.ko)}</button
					>
				{/each}
			</div>
		{/if}
		{#if stick}
			<div class="stick" style:left="{stick.x}px" style:top="{stick.y}px"><i style:transform="translate({stick.dx * 30}px, {stick.dy * 30}px)"></i></div>
		{/if}

		{#if hud.menu && !help}
			<div class={['veil', { dock: hud.menu.dock === 'bottom' }]}>
				<article class={['card menu', { closes: hud.menu.cancel }]}>
					{#if hud.menu.cancel}
						<button type="button" class="close" onclick={() => runner?.act(hud.menu!.id, null)} title={t('Close (Esc)', '닫기 (Esc)')} aria-label={t('Close', '닫기')}>✕</button>
					{/if}
					<h2>{tx(hud.menu.title)}</h2>
					{#if hud.menu.text}<p>{tx(hud.menu.text)}</p>{/if}
					<div class="options">
						{#each hud.menu.options as o (o.id)}
							{#if o.group}<h3 class="group">{tx(o.group)}</h3>{/if}
							<button type="button" class={['option', o.kind]} style:--c={o.tint ?? meta.tint} disabled={o.off} onclick={() => runner?.act(hud.menu!.id, o.id)}>
								<strong>{#if o.icon}<span class="material-symbols-outlined opt-icon" aria-hidden="true">{o.icon}</span>{/if}{tx(o.label)}</strong>
								{#if o.note}<small>{tx(o.note)}</small>{/if}
							</button>
						{/each}
					</div>
				</article>
			</div>
		{/if}

		{#if help && run !== 'loading' && !failed}
			<div class="veil">
				<article class="card help">
					<span class="tag" style:--c={basis.color}>{t(basis.en, basis.ko)}</span>
					<h2>{t(meta.en, meta.ko)}</h2>
					<p class="blurb">{t(meta.blurb.en, meta.blurb.ko)}</p>
					<p class="basis">{t(meta.basis.en, meta.basis.ko)}</p>
					{#if controls.length}
						<dl>
							{#each controls as c (c.keys)}
								<dt>{coarse && c.touch ? tx(c.touch) : c.keys}</dt>
								<dd>{t(c.en, c.ko)}</dd>
							{/each}
						</dl>
					{/if}
					<button type="button" class="pill on big" onclick={begin}>{run === 'paused' || run === 'playing' ? t('Begin', '시작') : t('Close', '닫기')}</button>
				</article>
			</div>
		{:else if run === 'paused'}
			<div class="veil">
				<article class="card pause">
					<h2>{t('Paused', '멈춤')}</h2>
					<div class="row">
						<button type="button" class="pill on big" onclick={() => runner?.pause(false)}>{t('Resume', '계속')}</button>
						<button type="button" class="pill big" onclick={again}>{t('Start over', '처음부터')}</button>
						<a class="pill big" href={resolve('/games')}>{t('All games', '모든 놀이')}</a>
					</div>
				</article>
			</div>
		{:else if hud.result}
			<div class="veil soft">
				<article class={['card result', { won: hud.result.won === true, lost: hud.result.won === false }]}>
					<h2>{tx(hud.result.title)}</h2>
					{#if hud.result.text}<p>{tx(hud.result.text)}</p>{/if}
					{#if hud.result.score}<p class="score">{tx(hud.result.score)}</p>{/if}
					<div class="row">
						<button type="button" class="pill on big" onclick={again}>{t('Again', '다시')}</button>
						<a class="pill big" href={resolve('/games')}>{t('All games', '모든 놀이')}</a>
					</div>
				</article>
			</div>
		{/if}

		{#if import.meta.env.DEV && fps}<span class="fps">{fps}</span>{/if}
	</div>
</main>

<style lang="scss">
	.game {
		display: flex;
		flex-direction: column;
		height: 100dvh;
		background: #0e1210;
		color: #f4efe4;
		font-family: system-ui, sans-serif;
	}
	@media (max-width: 720px) {
		:global(html.has-tabbar) .game {
			padding-bottom: var(--tabbar-space, 0px);
		}
	}
	:global(html.in-game .guide.shell) {
		display: none;
	}
	/* the site paints bold and italic text in its own ink, near-black in the light theme. Every card
	   here is dark whatever the theme, so inside a game they take the colour of the text round them. */
	.game :global(strong),
	.game :global(b),
	.game :global(em),
	.game :global(i) {
		color: inherit;
	}
	.frame {
		position: relative;
		flex: 1;
		min-height: 0;
		overflow: hidden;
		background: #141a17;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
		&.heaven {
			background: #f6f3ec;
		}
		&.dead {
			background: #050408;
		}
	}
	.view {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
		touch-action: none;
		/* the pointer is always on screen: no game hides or locks it */
		cursor: default;
		outline: none;
	}
	.busy {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		margin: 0;
		padding: 1rem;
		text-align: center;
		font-size: 1rem;
		letter-spacing: 0.04em;
		color: #d9cfb8;
		pointer-events: none;
	}
	/* while the scene is raised: the game's key art, dimmed, behind its name. Under the top bar, so
	   the way back is never covered. Heaven's games load on white, the Dead's on black. */
	.splash {
		position: absolute;
		inset: 0;
		z-index: 4;
		display: grid;
		place-items: center;
		overflow: hidden;
		background: #0e1210;
		color: #f4efe4;
		pointer-events: none;
		&::after {
			content: '';
			position: absolute;
			inset: 0;
			background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0) 30%, rgba(0, 0, 0, 0.6) 100%);
		}
		&.heaven {
			background: #f6f3ec;
			color: #1d1a14;
			&::after {
				background: radial-gradient(ellipse at center, rgba(246, 243, 236, 0.25) 30%, rgba(246, 243, 236, 0.85) 100%);
			}
		}
		&.dead {
			background: #050408;
		}
	}
	.splash-art {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0;
		filter: brightness(0.5) saturate(1.05);
		transform: scale(1.05);
		transition:
			opacity 0.6s ease,
			transform 7s ease-out;
		&:global(.in) {
			opacity: 1;
			transform: scale(1);
		}
		.heaven & {
			filter: saturate(0.9) brightness(1.05);
			&:global(.in) {
				opacity: 0.42;
			}
		}
	}
	.splash-words {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.3rem;
		padding: 1rem;
		text-align: center;
		text-shadow:
			0 1px 3px rgba(0, 0, 0, 0.7),
			0 2px 22px rgba(0, 0, 0, 0.5);
		.heaven & {
			text-shadow: 0 1px 2px rgba(255, 255, 255, 0.8);
		}
		small {
			font-size: 0.72rem;
			font-weight: 700;
			letter-spacing: 0.18em;
			text-transform: uppercase;
			opacity: 0.85;
		}
		strong {
			font-family: var(--serif, Georgia, serif);
			font-size: clamp(2rem, 6vw, 3.6rem);
			font-weight: 600;
			line-height: 1.05;
		}
		em {
			font-size: clamp(0.95rem, 2vw, 1.2rem);
			font-style: normal;
			letter-spacing: 0.08em;
			opacity: 0.8;
		}
		p {
			margin: 1.1rem 0 0;
			font-size: 0.95rem;
			letter-spacing: 0.04em;
			opacity: 0.85;
		}
	}
	.loader {
		display: block;
		width: 9rem;
		height: 2px;
		margin-top: 0.55rem;
		overflow: hidden;
		border-radius: 2px;
		background: color-mix(in srgb, currentColor 18%, transparent);
		i {
			display: block;
			width: 40%;
			height: 100%;
			background: var(--tint, #e9c15a);
			animation: sweep 1.3s ease-in-out infinite;
		}
	}
	@keyframes sweep {
		from {
			transform: translateX(-100%);
		}
		to {
			transform: translateX(250%);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.splash-art {
			transition: none;
		}
		.loader i {
			width: 100%;
			opacity: 0.5;
			animation: none;
		}
	}
	.labels {
		position: absolute;
		inset: 0;
		pointer-events: none;
		overflow: hidden;
	}
	/* a game's own elements: over the scene, under the shell's chrome, letting clicks through */
	.own {
		position: absolute;
		inset: 0;
		pointer-events: none;
		overflow: hidden;
		font-family: var(--ui, system-ui, sans-serif);
		color: #f4efe4;
	}
	.labels :global(.gl) {
		position: absolute;
		left: 0;
		top: 0;
		white-space: nowrap;
		will-change: transform;
	}
	.labels :global(.gl.name) {
		padding: 0.14rem 0.5rem;
		border-radius: 999px;
		background: rgba(14, 18, 16, 0.72);
		border: 1px solid color-mix(in srgb, var(--c, #ffffff) 45%, transparent);
		font-size: 0.72rem;
		letter-spacing: 0.02em;
	}
	.labels :global(.gl.hit) {
		font-weight: 800;
		font-size: 1.15rem;
		color: var(--c, #fff);
		text-shadow:
			0 1px 0 #000,
			0 0 8px rgba(0, 0, 0, 0.8);
	}
	.labels :global(.gl.mark) {
		width: 0.8rem;
		height: 0.8rem;
		border-radius: 50%;
		background: var(--c, #e9c15a);
		border: 2px solid #fff;
		box-shadow: 0 0 10px var(--c, #e9c15a);
	}
	.labels :global(.gl.say) {
		max-width: 15rem;
		white-space: normal;
		padding: 0.35rem 0.6rem;
		border-radius: 0.7rem;
		background: rgba(250, 246, 236, 0.94);
		color: #1a1814;
		font-size: 0.8rem;
		line-height: 1.35;
		box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
	}

	.pill {
		appearance: none;
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		border: 1px solid rgba(255, 255, 255, 0.16);
		border-radius: 999px;
		background: rgba(14, 18, 16, 0.72);
		backdrop-filter: blur(6px);
		color: inherit;
		font: inherit;
		font-size: 0.8rem;
		padding: 0.36rem 0.8rem;
		cursor: pointer;
		text-decoration: none;
		&.on {
			background: color-mix(in srgb, var(--tint) 78%, #000);
			border-color: color-mix(in srgb, var(--tint) 60%, #fff);
		}
		&.icon {
			padding: 0.3rem 0.5rem;
			.material-symbols-outlined {
				font-size: 1.1rem;
			}
		}
		&.big {
			font-size: 0.95rem;
			padding: 0.55rem 1.2rem;
		}
		&:disabled {
			opacity: 0.45;
			cursor: default;
		}
	}
	kbd {
		display: inline-block;
		min-width: 1.5rem;
		padding: 0.08rem 0.4rem;
		margin-right: 0.45rem;
		border-radius: 0.35rem;
		background: rgba(255, 255, 255, 0.92);
		color: #14110f;
		font: 600 0.72rem system-ui, sans-serif;
		text-align: center;
	}
	.top {
		position: absolute;
		top: 0.65rem;
		left: 0.65rem;
		right: 0.65rem;
		z-index: 6;
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 0.5rem;
		pointer-events: none;
		> * {
			pointer-events: auto;
		}
	}
	.where {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.4rem 0.9rem 0.4rem 0.5rem;
		border-radius: 0.8rem;
		background: rgba(14, 18, 16, 0.72);
		backdrop-filter: blur(6px);
		/* a long place name is cut short before the tools are pushed to a second row */
		flex: 0 1 auto;
		min-width: 0;
		> div {
			min-width: 0;
		}
		strong,
		small {
			display: block;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
		}
		strong {
			font-size: 1rem;
		}
		small {
			color: #c9bfa8;
			font-size: 0.72rem;
		}
	}
	.back {
		display: grid;
		place-items: center;
		flex: 0 0 auto;
		width: 1.9rem;
		height: 1.9rem;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.1);
		color: inherit;
		text-decoration: none;
	}
	.tools {
		display: flex;
		gap: 0.4rem;
		flex: 0 0 auto;
		max-width: 76%;
		flex-wrap: wrap;
		justify-content: flex-end;
	}

	.bars {
		position: absolute;
		top: 4.5rem;
		left: 0.8rem;
		right: 0.8rem;
		display: flex;
		justify-content: space-between;
		gap: 1.5rem;
		pointer-events: none;
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		width: min(42%, 24rem);
		&.right {
			align-items: flex-end;
			text-align: right;
			.track i {
				margin-left: auto;
			}
		}
	}
	.bar {
		width: 100%;
		.name {
			display: block;
			margin-bottom: 0.2rem;
			font-size: 0.82rem;
			font-weight: 600;
			/* a close dark edge, as the banner has, so a name reads over fog, snow and Heaven's white */
			text-shadow:
				0 0 2px rgba(0, 0, 0, 0.95),
				0 0 4px rgba(0, 0, 0, 0.75),
				0 1px 3px rgba(0, 0, 0, 0.8);
		}
		.pips {
			margin: 0 0.4rem;
			font-style: normal;
			color: #ffd66b;
			letter-spacing: 0.1em;
		}
		.track {
			display: flex;
			height: 0.7rem;
			border-radius: 0.2rem;
			background: rgba(0, 0, 0, 0.55);
			border: 1px solid rgba(255, 255, 255, 0.22);
			overflow: hidden;
			i {
				display: block;
				height: 100%;
				background: linear-gradient(180deg, color-mix(in srgb, var(--c) 80%, #fff), var(--c));
				transition: width 0.12s linear;
			}
			&.sub {
				height: 0.3rem;
				margin-top: 0.18rem;
			}
		}
	}
	.lines {
		position: absolute;
		top: 4.2rem;
		left: 0.8rem;
		display: grid;
		grid-template-columns: auto auto;
		gap: 0.15rem 0.7rem;
		margin: 0;
		padding: 0.45rem 0.7rem;
		border-radius: 0.6rem;
		background: rgba(14, 18, 16, 0.66);
		font-size: 0.8rem;
		pointer-events: none;
		&.low {
			top: 7.8rem;
		}
		dt {
			color: #c9bfa8;
		}
		dd {
			margin: 0;
			font-variant-numeric: tabular-nums;
			font-weight: 600;
			text-align: right;
		}
	}

	.banner {
		position: absolute;
		left: 0;
		right: 0;
		top: 34%;
		margin: 0;
		text-align: center;
		font-size: clamp(1.8rem, 6vw, 3.6rem);
		font-weight: 800;
		letter-spacing: 0.06em;
		/* a close dark edge first, so the words read over snow, paper or sky as well as over night */
		text-shadow:
			0 0 2px rgba(0, 0, 0, 0.95),
			0 0 5px rgba(0, 0, 0, 0.7),
			0 2px 0 rgba(0, 0, 0, 0.6),
			0 0 28px rgba(0, 0, 0, 0.7);
		pointer-events: none;
		animation: banner 0.35s cubic-bezier(0.2, 1.4, 0.4, 1) both;
	}
	@keyframes banner {
		from {
			opacity: 0;
			transform: scale(1.5);
		}
	}
	.toast {
		/* centred by its margins, so it may be as wide as the screen before it wraps */
		position: absolute;
		left: 0;
		right: 0;
		top: 7.6rem;
		width: fit-content;
		max-width: calc(100% - 2rem);
		margin: 0 auto;
		padding: 0.4rem 0.9rem;
		border-radius: 1.1rem;
		background: rgba(14, 18, 16, 0.82);
		border: 1px solid rgba(255, 255, 255, 0.14);
		font-size: 0.85rem;
		text-align: center;
		pointer-events: none;
	}
	.foot {
		position: absolute;
		left: 0.8rem;
		right: 0.8rem;
		bottom: 1.2rem;
		z-index: 5;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.6rem;
		pointer-events: none;
	}
	.prompt {
		margin: 0;
		padding: 0.4rem 0.9rem;
		border-radius: 1.1rem;
		background: rgba(14, 18, 16, 0.82);
		font-size: 0.86rem;
		max-width: 100%;
		text-align: center;
		pointer-events: none;
	}
	.talk {
		width: min(34rem, 100%);
		padding: 0.8rem 1rem;
		border-radius: 0.9rem;
		background: rgba(14, 18, 16, 0.88);
		border: 1px solid rgba(255, 255, 255, 0.12);
		pointer-events: none;
		header {
			display: flex;
			align-items: baseline;
			gap: 0.6rem;
			margin-bottom: 0.3rem;
		}
		small {
			color: #c9bfa8;
			font-size: 0.74rem;
		}
		p {
			margin: 0;
			line-height: 1.55;
			font-size: 0.95rem;
		}
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
		max-width: 100%;
		> * {
			pointer-events: auto;
		}
	}
	.act {
		font-size: 0.92rem;
		padding: 0.5rem 1.05rem;
	}

	.veil {
		position: absolute;
		inset: 0;
		z-index: 8;
		display: grid;
		place-items: center;
		padding: 1rem;
		background: rgba(6, 8, 7, 0.55);
		backdrop-filter: blur(3px);
		overflow: auto;
		&.soft {
			background: rgba(6, 8, 7, 0.28);
			backdrop-filter: none;
		}
	}
	.card {
		width: min(30rem, 100%);
		max-height: 100%;
		overflow: auto;
		padding: 1.2rem 1.3rem;
		border-radius: 1rem;
		background: rgba(16, 20, 18, 0.94);
		border: 1px solid rgba(255, 255, 255, 0.14);
		box-shadow: 0 16px 48px rgba(0, 0, 0, 0.55);
		h2 {
			margin: 0 0 0.5rem;
			font-size: 1.35rem;
		}
		p {
			margin: 0 0 0.75rem;
			line-height: 1.55;
			font-size: 0.92rem;
			color: #e6dfd0;
		}
		.row {
			display: flex;
			flex-wrap: wrap;
			gap: 0.5rem;
			margin-top: 0.4rem;
		}
	}
	.tag {
		display: inline-block;
		margin-bottom: 0.5rem;
		padding: 0.14rem 0.55rem;
		border-radius: 999px;
		border: 1px solid var(--c);
		color: var(--c);
		font-size: 0.7rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}
	.help {
		.basis {
			padding-left: 0.7rem;
			border-left: 2px solid rgba(255, 255, 255, 0.2);
			font-size: 0.84rem;
			color: #cfc7b6;
		}
		dl {
			display: grid;
			grid-template-columns: auto 1fr;
			gap: 0.3rem 0.9rem;
			margin: 0 0 1rem;
			font-size: 0.84rem;
		}
		dt {
			font-weight: 600;
			color: color-mix(in srgb, var(--tint) 55%, #fff);
			white-space: nowrap;
		}
		dd {
			margin: 0;
			color: #d9cfb8;
		}
	}
	.menu {
		position: relative;
		width: min(44rem, 100%);
		&.closes h2 {
			padding-right: 2.4rem;
		}
	}
	.close {
		appearance: none;
		position: absolute;
		top: 0.6rem;
		right: 0.6rem;
		display: grid;
		place-items: center;
		width: 2.1rem;
		height: 2.1rem;
		border: 1px solid rgba(255, 255, 255, 0.16);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.08);
		color: inherit;
		font: inherit;
		font-size: 0.9rem;
		cursor: pointer;
		&:hover {
			background: rgba(255, 255, 255, 0.16);
		}
	}
	/* a docked chooser sits along the foot of the screen and leaves the scene in view */
	.veil.dock {
		place-items: end center;
		padding: 0.7rem;
		background: none;
		backdrop-filter: none;
		pointer-events: none;
		.card {
			width: min(70rem, 100%);
			max-height: 62%;
			padding: 0.8rem 0.9rem;
			pointer-events: auto;
			h2 {
				font-size: 1.05rem;
			}
		}
		.options {
			grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
		}
	}
	.options {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
		gap: 0.55rem;
	}
	.group {
		grid-column: 1 / -1;
		margin: 0.5rem 0 0;
		font-size: 0.8rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #c9bfa8;
		border-bottom: 1px solid rgba(255, 255, 255, 0.14);
		padding-bottom: 0.25rem;
		&:first-child {
			margin-top: 0;
		}
	}
	.option.special {
		background: color-mix(in srgb, var(--c) 18%, rgba(255, 255, 255, 0.05));
		border-width: 2px;
		border-left-width: 6px;
		box-shadow: 0 0 0 1px rgba(255, 214, 107, 0.35);
	}
	.option.passage {
		padding: 0.4rem 0.8rem;
		border-style: dashed;
		border-left-width: 1px;
		background: transparent;
		font-size: 0.9em;
		strong {
			font-weight: 500;
			font-size: 0.85rem;
		}
	}
	.option {
		appearance: none;
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		padding: 0.7rem 0.8rem;
		border-radius: 0.7rem;
		border: 1px solid color-mix(in srgb, var(--c) 55%, transparent);
		border-left: 4px solid var(--c);
		background: rgba(255, 255, 255, 0.05);
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		strong {
			font-size: 0.95rem;
			display: flex;
			align-items: center;
			gap: 0.4rem;
		}
		.opt-icon {
			font-size: 1.15rem;
			color: var(--c);
		}
		small {
			color: #c9bfa8;
			font-size: 0.74rem;
			line-height: 1.35;
		}
		&:hover:not(:disabled) {
			background: rgba(255, 255, 255, 0.12);
		}
		&:disabled {
			opacity: 0.4;
			cursor: default;
		}
	}
	.result {
		text-align: center;
		.row {
			justify-content: center;
		}
		&.won h2 {
			color: #ffd66b;
		}
		&.lost h2 {
			color: #e89a8f;
		}
		.score {
			font-size: 1.1rem;
			font-weight: 700;
			color: #fff;
		}
	}

	.thumbs {
		position: absolute;
		right: max(0.9rem, env(safe-area-inset-right, 0px));
		bottom: max(1rem, env(safe-area-inset-bottom, 0px));
		width: 11.5rem;
		height: 11rem;
		z-index: 5;
		pointer-events: none;
	}
	.thumb {
		position: absolute;
		appearance: none;
		width: 4.3rem;
		height: 4.3rem;
		border-radius: 50%;
		border: 1px solid rgba(255, 255, 255, 0.3);
		background: rgba(14, 18, 16, 0.5);
		backdrop-filter: blur(4px);
		color: #fff;
		font: 600 0.78rem system-ui, sans-serif;
		pointer-events: auto;
		touch-action: none;
		&:active {
			background: color-mix(in srgb, var(--tint) 70%, transparent);
		}
		/* an arc round the right thumb: the first is nearest and largest */
		&.n0 {
			right: 0.2rem;
			bottom: 0.2rem;
			width: 5rem;
			height: 5rem;
		}
		&.n1 {
			right: 5.6rem;
			bottom: 0;
		}
		&.n2 {
			right: 0;
			bottom: 5.6rem;
		}
		&.n3 {
			right: 4.9rem;
			bottom: 4.8rem;
		}
	}
	.stick {
		position: absolute;
		width: 6.4rem;
		height: 6.4rem;
		margin: -3.2rem 0 0 -3.2rem;
		border-radius: 50%;
		border: 1px solid rgba(255, 255, 255, 0.28);
		background: rgba(14, 18, 16, 0.3);
		pointer-events: none;
		z-index: 5;
		i {
			position: absolute;
			left: 50%;
			top: 50%;
			width: 2.6rem;
			height: 2.6rem;
			margin: -1.3rem 0 0 -1.3rem;
			border-radius: 50%;
			background: rgba(255, 255, 255, 0.55);
		}
	}
	.fps {
		position: absolute;
		left: 0.5rem;
		bottom: 0.4rem;
		font-size: 0.66rem;
		color: rgba(255, 255, 255, 0.5);
		pointer-events: none;
	}

	@media (max-width: 720px), (max-height: 480px) {
		.where strong {
			font-size: 0.92rem;
		}
		.where small {
			font-size: 0.68rem;
		}
		.tools select {
			display: none;
		}
		.bars {
			top: 3.8rem;
		}
		.lines {
			top: 3.8rem;
			font-size: 0.72rem;
			&.low {
				top: 6.4rem;
			}
		}
		.toast {
			top: 6.6rem;
		}
		.foot {
			bottom: max(1rem, env(safe-area-inset-bottom, 0px));
			gap: 0.45rem;
			/* a phone held upright: the thumb buttons take the foot of the screen, the stack stands above them */
			&.beside {
				bottom: calc(max(1rem, env(safe-area-inset-bottom, 0px)) + 11.6rem);
			}
		}
		.talk {
			padding: 0.6rem 0.8rem;
			p {
				font-size: 0.88rem;
				line-height: 1.45;
			}
		}
		.card {
			padding: 0.9rem 1rem;
			h2 {
				font-size: 1.15rem;
			}
		}
	}
	/* a phone held upright with thumb buttons: whoever is speaking goes up under the bars, so the words
	   are not laid over the figure being played; the prompt and the buttons stay just above the thumbs */
	@media (max-width: 720px) and (orientation: portrait) {
		.foot.beside {
			top: 9.9rem;
			justify-content: flex-end;
			.talk {
				margin-bottom: auto;
			}
		}
	}
	/* a phone on its side: no height to spare, so the stack lies along the foot between the two thumbs */
	@media (max-height: 480px) {
		.foot.beside {
			left: 9.5rem;
			right: 13.2rem;
			bottom: max(0.7rem, env(safe-area-inset-bottom, 0px));
		}
	}
</style>
