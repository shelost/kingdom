<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { reading } from '$lib/reading.svelte';
	import { BASIS, RELICS } from '$lib/walk/relics';
	import type { Game, Hud, Quality } from '$lib/walk/game';

	let canvas = $state<HTMLCanvasElement | null>(null);
	let map = $state<HTMLCanvasElement | null>(null);
	let labels = $state<HTMLElement | null>(null);
	let hud = $state.raw<Hud | null>(null);
	let failed = $state<string | null>(null);
	let hour = $state(10.5);
	let quality = $state<Quality>('medium');
	let help = $state(true);
	let journal = $state(false);
	let game: Game | null = null;

	const ko = $derived(reading.lang === 'ko');
	const t = (en: string, k: string) => (ko ? k : en);
	const clock = $derived(`${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`);

	onMount(() => {
		let dead = false;
		(async () => {
			try {
				const { startGame } = await import('$lib/walk/game');
				// let the "raising" line paint before the build takes the thread
				await new Promise((r) => setTimeout(r, 60));
				if (dead || !canvas || !map || !labels) return;
				game = startGame(canvas, map, labels, (h) => (hud = h));
				game.setHour(hour);
				game.setQuality(quality);
			} catch (e) {
				console.error(e);
				failed = e instanceof Error ? e.message : String(e);
			}
		})();
		return () => {
			dead = true;
			game?.dispose();
			game = null;
		};
	});

	/* touch: the left thumb walks, the right thumb looks */
	let pad = $state<{ id: number; x: number; y: number; dx: number; dy: number } | null>(null);
	let lookId: number | null = null;
	let lookAt = { x: 0, y: 0 };
	function touch(e: TouchEvent) {
		if (!game) return;
		for (const c of Array.from(e.changedTouches)) {
			if (e.type === 'touchstart') {
				if (c.clientX < window.innerWidth * 0.45 && !pad) pad = { id: c.identifier, x: c.clientX, y: c.clientY, dx: 0, dy: 0 };
				else if (lookId === null) {
					lookId = c.identifier;
					lookAt = { x: c.clientX, y: c.clientY };
				}
			} else if (e.type === 'touchmove') {
				if (pad && c.identifier === pad.id) {
					const dx = Math.max(-1, Math.min(1, (c.clientX - pad.x) / 50));
					const dy = Math.max(-1, Math.min(1, (c.clientY - pad.y) / 50));
					pad = { ...pad, dx, dy };
					game.stick(dx, dy);
				} else if (c.identifier === lookId) {
					game.look((c.clientX - lookAt.x) * 2.2, (c.clientY - lookAt.y) * 2.2);
					lookAt = { x: c.clientX, y: c.clientY };
				}
			} else {
				if (pad && c.identifier === pad.id) {
					pad = null;
					game.stick(0, 0);
				}
				if (c.identifier === lookId) lookId = null;
			}
		}
		e.preventDefault();
	}
</script>

<svelte:head>
	<title>Walk the Moon Palace · King for All</title>
	<meta name="description" content="Walk Wolseong, the Silla palace, as Kim Chunchu in the first month of 651: surveyed rampart and moats, reconstructed halls, and the excavated things found there." />
</svelte:head>

<main class={['walk', { ko }]}>
	<SiteNavSpace />
	<div class="frame">
		<canvas bind:this={canvas} class="view" ontouchstart={touch} ontouchmove={touch} ontouchend={touch} ontouchcancel={touch}></canvas>
		<div class="labels" bind:this={labels}></div>
		<canvas class={['map', { hidden: !hud }]} bind:this={map} width="190" height="190"></canvas>

		{#if failed}
			<p class="busy">{t('The palace could not be raised', '궁을 세우지 못했습니다')}: {failed}</p>
		{:else if !hud}
			<p class="busy">{t('Raising the Moon Palace…', '월성을 세우는 중…')}</p>
		{/if}

		{#if hud}
			<header class="top">
				<div class="where">
					<a class="back" href={resolve('/stage')} title={t('Back to the stage', '무대로 돌아가기')}>←</a>
					<div>
						<strong>{t(hud.place.en, hud.place.ko)}</strong>
						<small>{t('Wolseong · first month of 651 · Kim Chunchu, Ichan', '월성 · 651년 정월 · 이찬 김춘추')}</small>
					</div>
				</div>
				<div class="tools">
					<label class="pill time" title={t('Time of day', '시각')}>
						<span>{clock}</span>
						<input
							type="range"
							min="5"
							max="21"
							step="0.25"
							bind:value={hour}
							oninput={() => game?.setHour(hour)}
						/>
					</label>
					<button type="button" class={['pill', { on: hud.evidence }]} onclick={() => game?.setEvidence(!hud?.evidence)} title="V">
						{t('Evidence', '근거')}
					</button>
					<button type="button" class={['pill', { on: journal }]} onclick={() => (journal = !journal)}>
						{t('Journal', '기록')} {hud.found.length}/{hud.total}
					</button>
					<select
						class="pill"
						bind:value={quality}
						onchange={() => game?.setQuality(quality)}
						aria-label={t('Quality', '화질')}
					>
						<option value="low">{t('Low', '낮음')}</option>
						<option value="medium">{t('Medium', '보통')}</option>
						<option value="high">{t('High', '높음')}</option>
					</select>
					<button type="button" class={['pill', { on: help }]} onclick={() => (help = !help)}>?</button>
				</div>
			</header>

			{#if hud.evidence}
				<ul class="legend">
					{#each Object.values(BASIS) as b (b.en)}
						<li style:--c={b.color}>{t(b.en, b.ko)}</li>
					{/each}
				</ul>
			{/if}

			{#if help}
				<aside class="help">
					<h2>{t('Walk the Moon Palace', '월성을 걷다')}</h2>
					<p>
						{t(
							'You are Kim Chunchu on the morning of the first New Year audience. The ground is surveyed and the finds are real; the halls are reconstructions. Turn on Evidence to see which is which.',
							'새해 첫 하례가 열리는 아침, 당신은 김춘추입니다. 땅은 측량을 따랐고 유물은 실제이며, 전각은 복원입니다. 「근거」를 켜면 무엇이 무엇인지 보입니다.'
						)}
					</p>
					<dl>
						<dt>W A S D</dt>
						<dd>{t('walk', '걷기')}</dd>
						<dt>Shift · C</dt>
						<dd>{t('sprint · stroll', '달리기 · 천천히')}</dd>
						<dt>Space</dt>
						<dd>{t('jump', '뛰기')}</dd>
						<dt>E</dt>
						<dd>{t('doors, people, relics', '문, 사람, 유물')}</dd>
						<dt>F</dt>
						<dd>{t('kick the ball', '공 차기')}</dd>
						<dt>{t('Mouse', '마우스')}</dt>
						<dd>{t('click to look, wheel to zoom', '클릭해서 둘러보기, 휠로 거리')}</dd>
						<dt>V</dt>
						<dd>{t('evidence labels', '근거 표시')}</dd>
					</dl>
					<button type="button" class="pill on" onclick={() => (help = false)}>{t('Begin', '시작')}</button>
				</aside>
			{/if}

			{#if journal}
				<aside class="journal">
					<h2>{t('Journal', '기록')}</h2>
					<p>{t('People met', '만난 사람')}: {hud.met}/{hud.people}</p>
					<ul>
						{#each Object.values(RELICS) as r (r.id)}
							{@const got = hud.found.includes(r.id)}
							<li class={{ got }} style:--c={BASIS[r.basis].color}>
								<span>{got ? t(r.en, r.ko) : '· · ·'}</span>
								{#if got}<small>{t(BASIS[r.basis].en, BASIS[r.basis].ko)}</small>{/if}
							</li>
						{/each}
					</ul>
				</aside>
			{/if}

			{#if hud.card}
				{@const c = hud.card}
				<article class="card" style:--c={BASIS[c.basis].color}>
					<header>
						<span class="tag">{t(BASIS[c.basis].en, BASIS[c.basis].ko)}</span>
						<h2>{t(c.en, c.ko)}</h2>
						<small>{c.date}</small>
					</header>
					<p>{t(c.note, c.noteKo)}</p>
					<button type="button" class="pill on" onclick={() => game?.close()}>{t('Close', '닫기')} · E</button>
				</article>
			{:else if hud.talk}
				<article class="talk">
					<header>
						<strong>{t(hud.talk.en, hud.talk.ko)}</strong>
						<small>{t(hud.talk.role.en, hud.talk.role.ko)}</small>
					</header>
					<p>{t(hud.talk.line.en, hud.talk.line.ko)}</p>
				</article>
			{/if}

			{#if hud.prompt && !hud.card}
				<p class="prompt"><kbd>{hud.prompt.key}</kbd>{t(hud.prompt.en, hud.prompt.ko)}</p>
			{/if}

			<div class="thumbs">
				<button type="button" onclick={() => game?.press('kick')}>{t('Kick', '차기')}</button>
				<button type="button" onclick={() => game?.press('use')}>E</button>
				<button type="button" onclick={() => game?.press('jump')}>↑</button>
			</div>
			{#if pad}
				<div class="stick" style:left="{pad.x}px" style:top="{pad.y}px"><i style:transform="translate({pad.dx * 26}px, {pad.dy * 26}px)"></i></div>
			{/if}
		{/if}
	</div>
</main>

<style lang="scss">
	.walk {
		display: flex;
		flex-direction: column;
		height: 100dvh;
		background: #0e1210;
		color: #f4efe4;
		font-family: system-ui, sans-serif;
	}
	.frame {
		position: relative;
		flex: 1;
		min-height: 0;
		overflow: hidden;
	}
	.view {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
		touch-action: none;
		cursor: crosshair;
	}
	.busy {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		margin: 0;
		font-size: 1rem;
		letter-spacing: 0.04em;
		color: #d9cfb8;
		pointer-events: none;
	}
	.labels {
		position: absolute;
		inset: 0;
		pointer-events: none;
		overflow: hidden;
	}
	.labels :global(.walk-label) {
		position: absolute;
		left: 0;
		top: 0;
		max-width: 17rem;
		padding: 0.3rem 0.55rem;
		border-left: 3px solid var(--c);
		border-radius: 0.3rem;
		background: rgba(14, 18, 16, 0.78);
		backdrop-filter: blur(4px);
		font-size: 0.74rem;
		line-height: 1.35;
		white-space: nowrap;
	}
	.labels :global(.walk-label b) {
		display: block;
		font-size: 0.82rem;
	}
	.labels :global(.walk-label i) {
		font-style: normal;
		color: var(--c);
		font-size: 0.68rem;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.labels :global(.walk-label p) {
		display: none;
		margin: 0.25rem 0 0;
		white-space: normal;
		width: 16rem;
		color: #ddd6c6;
	}
	.labels :global(.walk-label.near p) {
		display: block;
	}
	.walk :global(.walk-label .ko),
	.walk.ko :global(.walk-label .en) {
		display: none;
	}
	.walk.ko :global(.walk-label .ko) {
		display: inline;
	}

	.pill {
		appearance: none;
		border: 1px solid rgba(255, 255, 255, 0.16);
		border-radius: 999px;
		background: rgba(14, 18, 16, 0.72);
		backdrop-filter: blur(6px);
		color: inherit;
		font: inherit;
		font-size: 0.8rem;
		padding: 0.36rem 0.8rem;
		cursor: pointer;
		&.on {
			background: #8d1c6c;
			border-color: #c85fa9;
		}
	}
	.top {
		position: absolute;
		top: 0.65rem;
		left: 0.65rem;
		right: 0.65rem;
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 0.5rem;
		flex-wrap: wrap;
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
		strong {
			display: block;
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
		flex-wrap: wrap;
		justify-content: flex-end;
	}
	.time {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-variant-numeric: tabular-nums;
		input {
			width: 7rem;
			accent-color: #c85fa9;
		}
	}
	.map {
		position: absolute;
		left: 0.8rem;
		bottom: 0.9rem;
		width: 190px;
		height: 190px;
		border-radius: 50%;
		box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45);
		pointer-events: none;
	}
	.map.hidden {
		visibility: hidden;
	}
	.legend {
		position: absolute;
		left: 0.8rem;
		bottom: calc(190px + 1.6rem);
		margin: 0;
		padding: 0.5rem 0.7rem;
		list-style: none;
		border-radius: 0.6rem;
		background: rgba(14, 18, 16, 0.78);
		font-size: 0.72rem;
		li {
			display: flex;
			align-items: center;
			gap: 0.45rem;
			line-height: 1.6;
			&::before {
				content: '';
				width: 0.6rem;
				height: 0.6rem;
				border-radius: 2px;
				background: var(--c);
			}
		}
	}
	.help h2,
	.journal h2,
	.card h2 {
		margin: 0 0 0.4rem;
		font-size: 1.1rem;
	}
	.help,
	.journal,
	.card,
	.talk {
		position: absolute;
		border-radius: 0.9rem;
		background: rgba(14, 18, 16, 0.86);
		backdrop-filter: blur(10px);
		border: 1px solid rgba(255, 255, 255, 0.12);
		box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
		p {
			margin: 0 0 0.7rem;
			line-height: 1.55;
			font-size: 0.9rem;
			color: #e6dfd0;
		}
	}
	.help {
		right: 0.8rem;
		top: 4rem;
		width: min(21rem, calc(100% - 1.6rem));
		padding: 1rem 1.1rem;
		dl {
			display: grid;
			grid-template-columns: auto 1fr;
			gap: 0.25rem 0.8rem;
			margin: 0 0 0.9rem;
			font-size: 0.82rem;
		}
		dt {
			font-weight: 600;
			color: #f2b8dc;
		}
		dd {
			margin: 0;
			color: #d9cfb8;
		}
	}
	.journal {
		right: 0.8rem;
		top: 4rem;
		width: min(17rem, calc(100% - 1.6rem));
		max-height: calc(100% - 6rem);
		overflow: auto;
		padding: 0.9rem 1rem;
		ul {
			margin: 0;
			padding: 0;
			list-style: none;
			font-size: 0.84rem;
		}
		li {
			display: flex;
			justify-content: space-between;
			gap: 0.6rem;
			padding: 0.22rem 0 0.22rem 0.5rem;
			border-left: 3px solid rgba(255, 255, 255, 0.12);
			margin-bottom: 0.2rem;
			color: #8f887a;
			&.got {
				border-left-color: var(--c);
				color: inherit;
			}
			small {
				color: var(--c);
				white-space: nowrap;
			}
		}
	}
	.card {
		left: 50%;
		bottom: 1.2rem;
		transform: translateX(-50%);
		width: min(34rem, calc(100% - 1.6rem));
		padding: 1rem 1.2rem 1.1rem;
		border-top: 3px solid var(--c);
		header small {
			display: block;
			margin-bottom: 0.6rem;
			color: #c9bfa8;
			font-size: 0.78rem;
		}
		.tag {
			display: inline-block;
			margin-bottom: 0.35rem;
			color: var(--c);
			font-size: 0.68rem;
			letter-spacing: 0.08em;
			text-transform: uppercase;
		}
	}
	.talk {
		left: 50%;
		bottom: 4.2rem;
		transform: translateX(-50%);
		width: min(32rem, calc(100% - 1.6rem));
		padding: 0.8rem 1.1rem 0.4rem;
		pointer-events: none;
		header {
			display: flex;
			align-items: baseline;
			gap: 0.6rem;
			margin-bottom: 0.3rem;
		}
		strong {
			color: #f2b8dc;
		}
		small {
			color: #a9a08c;
			font-size: 0.75rem;
		}
		p {
			font-size: 0.98rem;
		}
	}
	.prompt {
		position: absolute;
		left: 50%;
		bottom: 1.2rem;
		transform: translateX(-50%);
		margin: 0;
		padding: 0.4rem 0.9rem 0.4rem 0.45rem;
		border-radius: 999px;
		background: rgba(14, 18, 16, 0.8);
		font-size: 0.88rem;
		white-space: nowrap;
		pointer-events: none;
		kbd {
			display: inline-grid;
			place-items: center;
			min-width: 1.5rem;
			height: 1.5rem;
			margin-right: 0.5rem;
			border-radius: 50%;
			background: #f4efe4;
			color: #14110e;
			font: 700 0.78rem system-ui;
		}
	}
	.thumbs,
	.stick {
		display: none;
	}
	@media (pointer: coarse) {
		.thumbs {
			position: absolute;
			right: 0.9rem;
			bottom: 1.2rem;
			display: flex;
			gap: 0.6rem;
			button {
				width: 3.4rem;
				height: 3.4rem;
				border-radius: 50%;
				border: 1px solid rgba(255, 255, 255, 0.3);
				background: rgba(14, 18, 16, 0.6);
				color: #fff;
				font: 600 0.8rem system-ui;
			}
		}
		.stick {
			position: fixed;
			display: block;
			width: 84px;
			height: 84px;
			margin: -42px 0 0 -42px;
			border-radius: 50%;
			border: 2px solid rgba(255, 255, 255, 0.35);
			pointer-events: none;
			i {
				position: absolute;
				inset: 24px;
				border-radius: 50%;
				background: rgba(255, 255, 255, 0.55);
			}
		}
		.map {
			width: 120px;
			height: 120px;
			bottom: auto;
			top: 4.4rem;
		}
		.help dl {
			display: none;
		}
		.prompt {
			bottom: 5.4rem;
		}
	}
</style>
