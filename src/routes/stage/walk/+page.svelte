<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import WorldSwitch from '$lib/games/ui/WorldSwitch.svelte';
	import { reading } from '$lib/reading.svelte';
	import { BASIS, RELICS } from '$lib/walk/relics';
	import { STAGE_SITES } from '$lib/stage/sites';
	import type { Game, Hud, MapFrame, Place, Quality } from '$lib/walk/game';

	let canvas = $state<HTMLCanvasElement | null>(null);
	let map = $state<HTMLCanvasElement | null>(null);
	let labels = $state<HTMLElement | null>(null);
	let hud = $state.raw<Hud | null>(null);
	let failed = $state<string | null>(null);
	let hour = $state(10.5);
	/* the same years the stage offers; the walk opens in the one its people belong to */
	const eras = STAGE_SITES.find((s) => s.id === 'moon')?.eras ?? [];
	let year = $state(651);
	let quality = $state<Quality>('medium');
	let help = $state(true);
	let journal = $state(false);
	let game: Game | null = null;

	/* the map of the grounds: any named place, or any point of it, is one click away */
	let atlas = $state(false);
	let chart = $state<HTMLCanvasElement | null>(null);
	let places = $state.raw<Place[]>([]);
	let sheet = $state.raw<MapFrame | null>(null);
	let sheetWidth = $state(900);
	let hot = $state<string | null>(null);

	const ko = $derived(reading.lang === 'ko');
	const t = (en: string, k: string) => (ko ? k : en);
	const clock = $derived(`${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`);

	onMount(() => {
		let dead = false;
		// the assistant's button would sit on the thumb buttons and the map's list: it waits outside, as in every game
		document.documentElement.classList.add('in-game');
		(async () => {
			try {
				const { startGame } = await import('$lib/walk/game');
				// let the "raising" line paint before the build takes the thread
				await new Promise((r) => setTimeout(r, 60));
				if (dead || !canvas || !map || !labels) return;
				const made = await startGame(canvas, map, labels, (h) => (hud = h), { year });
				if (dead) {
					made.dispose();
					return;
				}
				game = made;
				game.setHour(hour);
				game.setQuality(quality);
				places = game.places();
			} catch (e) {
				console.error(e);
				failed = e instanceof Error ? e.message : String(e);
			}
		})();
		return () => {
			dead = true;
			document.documentElement.classList.remove('in-game');
			game?.dispose();
			game = null;
		};
	});

	function pickYear() {
		if (!game) return;
		game.setYear(year);
		places = game.places();
		if (atlas && chart) sheet = game.paintMap(chart);
	}
	/** The line under the place name: the year in words, and whose court it is. */
	const when = $derived.by(() => {
		const e = eras.find((x) => x.year === year);
		if (year === 651) return { en: 'Yushin’s Sword · Wolseong, first month of 651', ko: '유신의 검 · 월성, 651년 정월' };
		return { en: `Yushin’s Sword · Wolseong, ${e?.en ?? year}`, ko: `유신의 검 · 월성, ${e?.ko ?? year}` };
	});

	function openAtlas() {
		if (!game) return;
		atlas = true;
		help = false;
		journal = false;
		game.still(true);
	}
	function closeAtlas() {
		atlas = false;
		hot = null;
		game?.still(false);
	}
	$effect(() => {
		if (!atlas || !chart || !game) return;
		sheet = game.paintMap(chart);
		sheetWidth = chart.getBoundingClientRect().width || 900;
	});
	/** Where each place's pin sits on the sheet, in hundredths of its width and height. */
	const pins = $derived.by(() => {
		const f = sheet;
		if (!f) return [];
		const out = places.map((p) => ({
			...p,
			u: Math.max(2, Math.min(98, ((p.x - f.cx) / f.w + 0.5) * 100)),
			v: Math.max(2.8, Math.min(97.2, ((p.z - f.cz) / f.d + 0.5) * 100))
		}));
		// two places a few steps apart (a gate and the wall it stands in) would sit on top of each other: ease them apart
		const aspect = f.d / f.w;
		// a pin is about 23 px across whatever the sheet's size, so a small sheet needs them further apart
		const gap = Math.min(7.5, (25 / sheetWidth) * 100);
		for (let pass = 0; pass < 8; pass++) {
			for (let i = 0; i < out.length; i++) {
				for (let j = i + 1; j < out.length; j++) {
					let dx = out[j].u - out[i].u;
					let dy = (out[j].v - out[i].v) * aspect;
					const d = Math.hypot(dx, dy);
					if (d >= gap) continue;
					if (d < 0.01) [dx, dy] = [1, 0];
					const push = (gap - d) / 2 / (d < 0.01 ? 1 : d);
					out[i].u -= dx * push;
					out[i].v -= (dy * push) / aspect;
					out[j].u += dx * push;
					out[j].v += (dy * push) / aspect;
				}
			}
		}
		return out;
	});
	function go(id: string) {
		game?.travel(id);
		closeAtlas();
	}
	function chartClick(e: MouseEvent) {
		if (!game || !chart || !sheet) return;
		const r = chart.getBoundingClientRect();
		const u = (e.clientX - r.left) / r.width;
		const v = (e.clientY - r.top) / r.height;
		game.jump(sheet.cx + (u - 0.5) * sheet.w, sheet.cz + (v - 0.5) * sheet.d);
		closeAtlas();
	}
	function onKey(e: KeyboardEvent) {
		if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
		if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target as HTMLElement | null)?.tagName ?? '')) return;
		// by the key's place on the board, so it answers in the Hangul layout too
		if (e.code === 'KeyM') {
			if (atlas) closeAtlas();
			else openAtlas();
		} else if (e.code === 'Escape' && atlas) closeAtlas();
	}

	/* touch: the left thumb walks, the right thumb looks, two fingers pinch the camera in and out */
	let pad = $state<{ id: number; x: number; y: number; dx: number; dy: number } | null>(null);
	let lookId: number | null = null;
	let lookAt = { x: 0, y: 0 };
	let second: { id: number; x: number; y: number } | null = null;
	function touch(e: TouchEvent) {
		if (!game) return;
		for (const c of Array.from(e.changedTouches)) {
			if (e.type === 'touchstart') {
				if (c.clientX < window.innerWidth * 0.45 && !pad) pad = { id: c.identifier, x: c.clientX, y: c.clientY, dx: 0, dy: 0 };
				else if (lookId === null) {
					lookId = c.identifier;
					lookAt = { x: c.clientX, y: c.clientY };
				} else if (!second) second = { id: c.identifier, x: c.clientX, y: c.clientY };
			} else if (e.type === 'touchmove') {
				if (pad && c.identifier === pad.id) {
					const dx = Math.max(-1, Math.min(1, (c.clientX - pad.x) / 50));
					const dy = Math.max(-1, Math.min(1, (c.clientY - pad.y) / 50));
					pad = { ...pad, dx, dy };
					game.stick(dx, dy);
				} else if (second && (c.identifier === lookId || c.identifier === second.id)) {
					const before = Math.hypot(lookAt.x - second.x, lookAt.y - second.y);
					if (c.identifier === lookId) lookAt = { x: c.clientX, y: c.clientY };
					else second = { id: second.id, x: c.clientX, y: c.clientY };
					const after = Math.hypot(lookAt.x - second.x, lookAt.y - second.y);
					if (before > 12 && after > 12) game.zoom(before / after);
				} else if (c.identifier === lookId) {
					game.look((c.clientX - lookAt.x) * 2.2, (c.clientY - lookAt.y) * 2.2);
					lookAt = { x: c.clientX, y: c.clientY };
				}
			} else {
				if (pad && c.identifier === pad.id) {
					pad = null;
					game.stick(0, 0);
				}
				if (second && c.identifier === second.id) second = null;
				else if (c.identifier === lookId) {
					// the finger that stays goes on looking
					lookId = second ? second.id : null;
					if (second) lookAt = { x: second.x, y: second.y };
					second = null;
				}
			}
		}
		e.preventDefault();
	}
</script>

<svelte:head>
	<title>Yushin’s Sword: walk the Moon Palace · King for All</title>
	<meta name="description" content="Walk Wolseong, the Silla palace, as Kim Yushin in the first month of 651: surveyed rampart and moats, reconstructed halls, and the excavated things found there." />
</svelte:head>

<svelte:window onkeydown={onKey} />

<main class={['walk', { ko }]}>
	<SiteNavSpace />
	<div class="frame">
		<canvas bind:this={canvas} class="view" ontouchstart={touch} ontouchmove={touch} ontouchend={touch} ontouchcancel={touch}></canvas>
		<div class="labels" bind:this={labels}></div>
		<button type="button" class={['map', { hidden: !hud }]} onclick={openAtlas} title={t('Open the map · M', '지도 열기 · M')} aria-label={t('Open the map', '지도 열기')}>
			<canvas bind:this={map} width="190" height="190"></canvas>
		</button>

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
						<small>{t(when.en, when.ko)}</small>
					</div>
				</div>
				<div class="tools">
					<WorldSwitch current="sword" />
					<select class="pill" bind:value={year} onchange={pickYear} aria-label={t('Year', '연도')} title={t('Year', '연도')}>
						{#each eras as e (e.year)}
							<option value={e.year}>{t(e.en, e.ko)}</option>
						{/each}
					</select>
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
					<button type="button" class={['pill', 'wide-only', { on: atlas }]} onclick={() => (atlas ? closeAtlas() : openAtlas())} title="M">
						{t('Map', '지도')}
					</button>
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
					<a class="pill" href={resolve('/games')}>{t('All games', '모든 놀이')}</a>
					<button type="button" class={['pill', { on: help }]} onclick={() => (help = !help)}>?</button>
				</div>
			</header>

			<div class="zoom">
				<button type="button" onclick={() => game?.zoom(1 / 1.5)} title={t('Closer · +', '가까이 · +')} aria-label={t('Closer', '가까이')}>+</button>
				<button type="button" onclick={() => game?.zoom(1.5)} title={t('Farther · −', '멀리 · −')} aria-label={t('Farther', '멀리')}>−</button>
			</div>

			{#if hud.evidence}
				<ul class="legend">
					{#each Object.values(BASIS) as b (b.en)}
						<li style:--c={b.color}>{t(b.en, b.ko)}</li>
					{/each}
				</ul>
			{/if}

			{#if help}
				<aside class="help">
					<h2>{t('Yushin’s Sword', '유신의 검')}</h2>
					<p>
						{t(
							'You are Kim Yushin on the morning of the first New Year audience. The ground is surveyed and the finds are real; the halls are reconstructions. Turn on Evidence to see which is which.',
							'새해 첫 하례가 열리는 아침, 당신은 김유신입니다. 땅은 측량을 따랐고 유물은 실제이며, 전각은 복원입니다. 「근거」를 켜면 무엇이 무엇인지 보입니다.'
						)}
					</p>
					<p class="thumbs-note">
						{t(
							'The left thumb walks and the right thumb looks. Pinch to pull the camera far back, and tap the round map to stand anywhere at once.',
							'왼손 엄지로 걷고 오른손 엄지로 둘러봅니다. 두 손가락을 오므리면 멀리서 내려다보고, 둥근 지도를 누르면 어디든 바로 갑니다.'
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
						<dd>{t('drag to look; wheel from a face to the whole grounds', '끌어서 둘러보기, 휠로 얼굴 앞에서 온 성까지')}</dd>
						<dt>M</dt>
						<dd>{t('map: stand anywhere at once', '지도: 어디든 바로 가기')}</dd>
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

			{#if atlas}
				<section class="atlas" aria-label={t('Map of Wolseong', '월성 지도')}>
					<div class="spread">
						<div class="chart">
							<button type="button" class="ground" onclick={chartClick} aria-label={t('Stand at this point of the map', '지도의 이 지점에 서기')}>
								<canvas bind:this={chart} width="1260" height="900"></canvas>
							</button>
							{#each pins as p, i (p.id)}
								<button
									type="button"
									class={['pin', { hot: hot === p.id }]}
									style:left="{p.u}%"
									style:top="{p.v}%"
									style:--c={BASIS[p.basis].color}
									title={t(p.en, p.ko)}
									aria-label={t(p.en, p.ko)}
									onclick={() => go(p.id)}
									onpointerenter={() => (hot = p.id)}
									onpointerleave={() => (hot = null)}
								>
									{i + 1}
								</button>
							{/each}
							<span class="north" aria-hidden="true">N</span>
						</div>
						<div class="index">
							<header>
								<h2>{t('Map of Wolseong', '월성 지도')}</h2>
								<button type="button" class="pill" onclick={closeAtlas}>{t('Close', '닫기')} · M</button>
							</header>
							<p>{t('Pick a place, or click any point of the map, and you stand there at once.', '장소를 고르거나 지도의 아무 곳이나 누르면 바로 그 자리에 섭니다.')}</p>
							<ol>
								{#each places as p, i (p.id)}
									<li>
										<button
											type="button"
											class={{ hot: hot === p.id }}
											style:--c={BASIS[p.basis].color}
											onclick={() => go(p.id)}
											onpointerenter={() => (hot = p.id)}
											onpointerleave={() => (hot = null)}
										>
											<b>{i + 1}</b>
											<span>{t(p.en, p.ko)}</span>
											<small>{t(BASIS[p.basis].en, BASIS[p.basis].ko)}</small>
										</button>
									</li>
								{/each}
							</ol>
						</div>
					</div>
				</section>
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
		/* the pointer is always on screen: an open hand that closes while it drags the view round */
		cursor: grab;
		&:active {
			cursor: grabbing;
		}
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
		appearance: none;
		position: absolute;
		left: 0.8rem;
		bottom: 0.9rem;
		width: 190px;
		height: 190px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: none;
		box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45);
		cursor: pointer;
		transition: box-shadow 0.15s;
		canvas {
			display: block;
			width: 100%;
			height: 100%;
			border-radius: 50%;
		}
		&:hover,
		&:focus-visible {
			box-shadow:
				0 0 0 2px #f2b8dc,
				0 6px 24px rgba(0, 0, 0, 0.45);
		}
	}
	.map.hidden {
		visibility: hidden;
	}
	.zoom {
		position: absolute;
		left: calc(0.8rem + 190px + 0.5rem);
		bottom: 0.9rem;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		button {
			appearance: none;
			width: 2rem;
			height: 2rem;
			border-radius: 50%;
			border: 1px solid rgba(255, 255, 255, 0.2);
			background: rgba(14, 18, 16, 0.72);
			backdrop-filter: blur(6px);
			color: inherit;
			font: 600 1.05rem/1 system-ui;
			cursor: pointer;
			&:hover {
				border-color: #f2b8dc;
			}
		}
	}
	.atlas {
		position: absolute;
		inset: 0;
		z-index: 4;
		display: grid;
		place-items: center;
		padding: 0.9rem;
		background: rgba(8, 10, 9, 0.74);
		backdrop-filter: blur(6px);
		/* the sheet is as large as the frame lets it be, by its height as much as its width */
		container-type: size;
	}
	.spread {
		display: grid;
		grid-template-columns: auto 16rem;
		justify-content: center;
		gap: 0.9rem;
		max-width: 100%;
		max-height: 100cqh;
		min-height: 0;
	}
	.chart {
		position: relative;
		align-self: center;
		aspect-ratio: 7 / 5;
		width: min(calc(100cqw - 16.9rem), 140cqh);
		border-radius: 0.7rem;
		overflow: hidden;
		border: 1px solid rgba(255, 255, 255, 0.16);
		box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
	}
	.north {
		position: absolute;
		top: 0.5rem;
		left: 0.6rem;
		display: grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		border-radius: 50%;
		background: rgba(14, 18, 16, 0.7);
		font: 700 0.7rem/1 system-ui;
		pointer-events: none;
		&::before {
			content: '';
			position: absolute;
			top: -0.32rem;
			border: 0.24rem solid transparent;
			border-bottom-color: #f4efe4;
		}
	}
	.ground {
		appearance: none;
		display: block;
		width: 100%;
		height: 100%;
		padding: 0;
		border: 0;
		background: none;
		cursor: crosshair;
		canvas {
			display: block;
			width: 100%;
			height: 100%;
		}
	}
	.pin {
		appearance: none;
		position: absolute;
		display: grid;
		place-items: center;
		width: 1.45rem;
		height: 1.45rem;
		margin: -0.725rem 0 0 -0.725rem;
		padding: 0;
		border-radius: 50%;
		border: 2px solid var(--c);
		background: rgba(14, 18, 16, 0.88);
		color: #fff;
		font: 700 0.68rem/1 system-ui;
		cursor: pointer;
		transition: transform 0.12s;
		&.hot,
		&:hover,
		&:focus-visible {
			z-index: 2;
			transform: scale(1.35);
			background: var(--c);
			color: #14110e;
		}
	}
	.index {
		display: flex;
		flex-direction: column;
		min-height: 0;
		max-height: 100cqh;
		padding: 0.9rem 0.9rem 0.6rem;
		border-radius: 0.9rem;
		background: rgba(14, 18, 16, 0.9);
		border: 1px solid rgba(255, 255, 255, 0.12);
		header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 0.5rem;
		}
		h2 {
			margin: 0;
			font-size: 1.05rem;
		}
		p {
			margin: 0.5rem 0 0.6rem;
			font-size: 0.8rem;
			line-height: 1.5;
			color: #c9bfa8;
		}
		ol {
			flex: 1;
			min-height: 0;
			margin: 0;
			padding: 0;
			overflow: auto;
			list-style: none;
		}
		li button {
			appearance: none;
			display: grid;
			grid-template-columns: 1.5rem 1fr;
			align-items: baseline;
			gap: 0 0.5rem;
			width: 100%;
			padding: 0.34rem 0.4rem;
			border: 0;
			border-radius: 0.45rem;
			background: none;
			color: inherit;
			font: inherit;
			font-size: 0.86rem;
			text-align: left;
			cursor: pointer;
			b {
				grid-row: span 2;
				align-self: center;
				display: grid;
				place-items: center;
				width: 1.4rem;
				height: 1.4rem;
				border-radius: 50%;
				border: 2px solid var(--c);
				color: inherit;
				font-size: 0.68rem;
			}
			small {
				grid-column: 2;
				color: var(--c);
				font-size: 0.66rem;
				letter-spacing: 0.04em;
				text-transform: uppercase;
			}
			&.hot,
			&:hover,
			&:focus-visible {
				background: rgba(255, 255, 255, 0.09);
			}
		}
	}
	.thumbs-note {
		display: none;
	}
	@media (max-width: 760px) {
		/* a phone held upright: the sheet across the top, the list of places under it */
		.atlas {
			padding-top: 3.7rem;
		}
		.spread {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto minmax(0, 1fr);
			width: 100%;
			height: 100cqh;
		}
		.chart {
			width: min(100cqw, 80cqh);
			justify-self: center;
		}
		.index {
			max-height: none;
		}
	}
	:global(html.in-game .guide.shell) {
		display: none;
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
		/* a phone: the place, then one row of tools that slides sideways, then the round map with its zoom beside it */
		.top {
			flex-direction: column;
			flex-wrap: nowrap;
			align-items: stretch;
		}
		.tools {
			flex-wrap: nowrap;
			justify-content: flex-start;
			overflow-x: auto;
			scrollbar-width: none;
			> * {
				flex: none;
			}
		}
		.time input {
			width: 5rem;
		}
		.wide-only {
			display: none;
		}
		.map {
			width: 112px;
			height: 112px;
			bottom: auto;
			top: 7.3rem;
		}
		.zoom {
			left: calc(0.8rem + 112px + 0.5rem);
			bottom: auto;
			top: 7.3rem;
			button {
				width: 2.5rem;
				height: 2.5rem;
			}
		}
		.legend {
			bottom: auto;
			top: calc(7.3rem + 112px + 0.6rem);
		}
		.help dl {
			display: none;
		}
		.thumbs-note {
			display: block;
		}
		.prompt {
			bottom: 5.4rem;
		}
	}
</style>
