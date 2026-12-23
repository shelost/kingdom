<!--
	The opened view's player for a concept clip: our own controls instead of the browser's, so the
	painting stays clear. A glass bar along the bottom (play, scrub, time, sound when the clip has any,
	loop, speed, download, fullscreen) that fades while the mouse is still and comes back on any move,
	touch or key. A player only: no trimming or cutting.

	Keys (the viewer passes them in through `handleKey`; arrows stay with the viewer for the next
	picture): Space or K play and pause · J and L back and on a second · , and . a frame while paused ·
	M sound · F fullscreen · < and > speed · 0 or Home to the start.
-->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	let {
		src,
		poster,
		label,
		ko = false,
		ondownload,
		children
	}: {
		src: string;
		poster?: string | null;
		label: string;
		ko?: boolean;
		/** Save the still or the clip; resolves false when it could not be saved. */
		ondownload?: (kind: 'image' | 'video') => Promise<boolean>;
		/** Overlays drawn over the picture, under the controls (the edit layers). */
		children?: Snippet;
	} = $props();

	const SPEEDS = [0.25, 0.5, 1, 1.5, 2];
	const FRAME = 1 / 24;
	const IDLE_MS = 2200;

	let root = $state<HTMLDivElement>();
	let video = $state<HTMLVideoElement>();
	let bar = $state<HTMLDivElement>();
	let track = $state<HTMLDivElement>();

	let paused = $state(true);
	let ended = $state(false);
	let t = $state(0);
	let dur = $state(0);
	let buffered = $state(0);
	let muted = $state(true);
	let hasAudio = $state(false);
	let loop = $state(true);
	let speed = $state(1);
	let full = $state(false);
	let awake = $state(true);
	let scrubbing = $state(false);
	let hoverX = $state<number | null>(null);
	let saveOpen = $state(false);
	let saving = $state<'image' | 'video' | null>(null);
	let saved = $state<'image' | 'video' | null>(null);
	let saveFailed = $state(false);

	/** Controls stay while paused, while scrubbing or saving, and while focus is in the bar. */
	let focusIn = $state(false);
	const shown = $derived(awake || paused || ended || scrubbing || saveOpen || focusIn);
	const frac = $derived(dur ? Math.min(1, t / dur) : 0);

	let idleTimer: ReturnType<typeof setTimeout> | undefined;
	function wake() {
		awake = true;
		clearTimeout(idleTimer);
		idleTimer = setTimeout(() => (awake = false), IDLE_MS);
	}

	// Smooth progress: read the time every frame while playing (timeupdate fires only ~4 times a second).
	let raf = 0;
	function tick() {
		if (video) t = video.currentTime;
		raf = requestAnimationFrame(tick);
	}
	$effect(() => {
		if (!paused && !scrubbing) {
			raf = requestAnimationFrame(tick);
			return () => cancelAnimationFrame(raf);
		}
	});

	function readAudio() {
		const v = video as
			| (HTMLVideoElement & { mozHasAudio?: boolean; webkitAudioDecodedByteCount?: number; audioTracks?: { length: number } })
			| undefined;
		if (!v || hasAudio) return;
		hasAudio = !!(v.mozHasAudio || (v.webkitAudioDecodedByteCount ?? 0) > 0 || (v.audioTracks?.length ?? 0) > 0);
	}
	function readBuffered() {
		if (!video || !dur) return;
		const b = video.buffered;
		for (let i = 0; i < b.length; i++) {
			if (b.start(i) <= video.currentTime + 0.05) buffered = Math.min(1, b.end(i) / dur);
		}
	}

	export function toggle() {
		if (!video) return;
		if (video.paused || video.ended) {
			if (video.ended) video.currentTime = 0;
			void video.play().catch(() => {});
		} else video.pause();
		wake();
	}
	function seek(to: number) {
		if (!video || !dur) return;
		video.currentTime = Math.max(0, Math.min(dur - 0.001, to));
		t = video.currentTime;
		ended = false;
		wake();
	}
	function setSpeed(by: number) {
		const i = SPEEDS.indexOf(speed);
		speed = SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, (i < 0 ? 2 : i) + by))];
		if (video) video.playbackRate = speed;
		wake();
	}
	function cycleSpeed(e: MouseEvent) {
		const i = SPEEDS.indexOf(speed);
		speed = SPEEDS[(i + (e.shiftKey ? SPEEDS.length - 1 : 1)) % SPEEDS.length];
		if (video) video.playbackRate = speed;
	}
	function toggleMute() {
		if (!video) return;
		video.muted = !video.muted;
		muted = video.muted;
		wake();
	}
	function toggleLoop() {
		loop = !loop;
		if (video) video.loop = loop;
	}

	type FsVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };
	export function toggleFull() {
		if (document.fullscreenElement) void document.exitFullscreen();
		else if (root?.requestFullscreen && document.fullscreenEnabled) void root.requestFullscreen().catch(() => {});
		// iPhone Safari fullscreens only the video element itself, with its own controls
		else (video as FsVideo | undefined)?.webkitEnterFullscreen?.();
		wake();
	}

	/** Keys from the viewer. True when the player used the key. */
	export function handleKey(e: KeyboardEvent): boolean {
		if (e.metaKey || e.ctrlKey || e.altKey) return false;
		const el = e.target as HTMLElement | null;
		if (el?.closest('input, textarea, [contenteditable="true"]')) return false;
		// Space on a focused button presses that button
		if (e.key === ' ' && el?.closest('button, a, [role="slider"]')) return false;
		const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
		switch (k) {
			case ' ':
			case 'k':
				toggle();
				break;
			case 'j':
				seek(t - 1);
				break;
			case 'l':
				seek(t + 1);
				break;
			case ',':
				if (!paused) return false;
				seek(t - FRAME);
				break;
			case '.':
				if (!paused) return false;
				seek(t + FRAME);
				break;
			case '<':
				setSpeed(-1);
				break;
			case '>':
				setSpeed(1);
				break;
			case 'm':
				if (!hasAudio) return false;
				toggleMute();
				break;
			case 'f':
				toggleFull();
				break;
			case '0':
			case 'Home':
				seek(0);
				break;
			default:
				return false;
		}
		e.preventDefault();
		e.stopPropagation();
		return true;
	}

	/* ---- the scrub bar: pointer capture, so a drag keeps going outside the bar ---- */
	let wasPlaying = false;
	function at(e: PointerEvent) {
		const r = track!.getBoundingClientRect();
		return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
	}
	function scrubDown(e: PointerEvent) {
		if (e.button !== 0 || !track || !video) return;
		e.preventDefault();
		track.setPointerCapture(e.pointerId);
		scrubbing = true;
		wasPlaying = !video.paused;
		video.pause();
		seek(at(e) * dur);
	}
	function scrubMove(e: PointerEvent) {
		if (!track) return;
		if (e.pointerType === 'mouse') hoverX = at(e);
		if (scrubbing) seek(at(e) * dur);
	}
	function scrubUp(e: PointerEvent) {
		if (!scrubbing) return;
		scrubbing = false;
		track?.releasePointerCapture(e.pointerId);
		if (wasPlaying) void video?.play().catch(() => {});
	}
	function scrubKey(e: KeyboardEvent) {
		const step = e.shiftKey ? 1 : paused ? FRAME : 0.25;
		if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') seek(t - step);
		else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') seek(t + step);
		else if (e.key === 'Home') seek(0);
		else if (e.key === 'End') seek(dur);
		else return;
		e.preventDefault();
		e.stopPropagation();
	}

	/* ---- the picture: a click plays and pauses with a mouse; a tap shows and hides the bar ---- */
	function surfaceDown(e: PointerEvent) {
		if (e.pointerType === 'mouse') return;
		if (shown && awake) {
			awake = false;
			clearTimeout(idleTimer);
		} else wake();
	}
	function surfaceClick(e: MouseEvent) {
		if ((e as PointerEvent).pointerType && (e as PointerEvent).pointerType !== 'mouse') return;
		saveOpen = false;
		toggle();
	}

	async function save(kind: 'image' | 'video') {
		if (!ondownload || saving) return;
		saving = kind;
		saveFailed = false;
		const ok = await ondownload(kind);
		saving = null;
		if (ok) {
			saved = kind;
			setTimeout(() => {
				saved = null;
				saveOpen = false;
			}, 900);
		} else saveFailed = true;
	}

	function clock(s: number) {
		if (!Number.isFinite(s) || s < 0) s = 0;
		const m = Math.floor(s / 60);
		const r = Math.floor(s % 60);
		return `${m}:${String(r).padStart(2, '0')}`;
	}

	function outside(e: PointerEvent) {
		if (saveOpen && !(e.target as Element | null)?.closest('.save')) saveOpen = false;
	}

	onMount(() => {
		wake();
		const fs = () => (full = document.fullscreenElement === root);
		document.addEventListener('fullscreenchange', fs);
		return () => {
			clearTimeout(idleTimer);
			document.removeEventListener('fullscreenchange', fs);
		};
	});
</script>

<svelte:window onpointerdown={outside} />

<div
	class="player"
	class:idle={!shown}
	class:full
	bind:this={root}
	onpointermove={(e) => e.pointerType === 'mouse' && wake()}
	onpointerleave={(e) => e.pointerType === 'mouse' && !paused && (awake = false)}
	role="group"
	aria-label={label}
>
	<!-- svelte-ignore a11y_media_has_caption -->
	<video
		class="view-clip"
		bind:this={video}
		{src}
		poster={poster ?? undefined}
		aria-label={label}
		autoplay
		muted
		{loop}
		playsinline
		preload="auto"
		onplay={() => ((paused = false), (ended = false))}
		onpause={() => ((paused = true), video && (t = video.currentTime))}
		onended={() => ((ended = true), (paused = true))}
		onloadedmetadata={() => video && ((dur = video.duration), (t = video.currentTime))}
		ondurationchange={() => video && (dur = video.duration)}
		ontimeupdate={() => (readAudio(), readBuffered(), !scrubbing && video && (t = video.currentTime))}
		onprogress={readBuffered}
		onvolumechange={() => video && (muted = video.muted)}
		onpointerdown={surfaceDown}
		onclick={surfaceClick}
		ondblclick={toggleFull}
	></video>
	{@render children?.()}

	<div
		class="bar"
		bind:this={bar}
		onfocusin={() => (focusIn = true)}
		onfocusout={(e) => (focusIn = !!bar?.contains(e.relatedTarget as Node | null))}
		inert={!shown}
	>
		<div
			class="track"
			class:active={scrubbing}
			bind:this={track}
			role="slider"
			tabindex="0"
			aria-label={ko ? '재생 위치' : 'Seek'}
			aria-valuemin={0}
			aria-valuemax={Math.round(dur * 10) / 10}
			aria-valuenow={Math.round(t * 10) / 10}
			aria-valuetext={`${clock(t)} / ${clock(dur)}`}
			onpointerdown={scrubDown}
			onpointermove={scrubMove}
			onpointerup={scrubUp}
			onpointercancel={scrubUp}
			onpointerleave={() => (hoverX = null)}
			onkeydown={scrubKey}
		>
			<span class="groove" aria-hidden="true">
				<span class="buf" style:transform="scaleX({buffered})"></span>
				<span class="played" style:transform="scaleX({frac})"></span>
			</span>
			<span class="knob" style:left="{frac * 100}%" aria-hidden="true"></span>
			{#if hoverX !== null && dur && !scrubbing}
				<span class="peek" style:left="{hoverX * 100}%" aria-hidden="true">{clock(hoverX * dur)}</span>
			{/if}
		</div>

		<div class="row">
			<button
				type="button"
				class="btn play"
				onclick={toggle}
				aria-label={paused ? (ko ? '재생' : 'Play') : ko ? '멈춤' : 'Pause'}
				title={paused ? (ko ? '재생 (K)' : 'Play (K)') : ko ? '멈춤 (K)' : 'Pause (K)'}
			>
				<span class="material-symbols-outlined fill" aria-hidden="true">{ended && !loop ? 'replay' : paused ? 'play_arrow' : 'pause'}</span>
			</button>
			<span class="time"><span class="now">{clock(t)}</span><span class="sep">/</span>{clock(dur)}</span>

			<span class="grow"></span>

			{#if hasAudio}
				<button
					type="button"
					class="btn"
					onclick={toggleMute}
					aria-pressed={!muted}
					aria-label={muted ? (ko ? '소리 켜기' : 'Sound on') : ko ? '소리 끄기' : 'Sound off'}
					title={muted ? (ko ? '소리 켜기 (M)' : 'Sound on (M)') : ko ? '소리 끄기 (M)' : 'Sound off (M)'}
				>
					<span class="material-symbols-outlined" aria-hidden="true">{muted ? 'volume_off' : 'volume_up'}</span>
				</button>
			{/if}
			<button
				type="button"
				class="btn"
				class:on={loop}
				onclick={toggleLoop}
				aria-pressed={loop}
				aria-label={ko ? '반복' : 'Loop'}
				title={loop ? (ko ? '반복 끄기' : 'Loop is on') : ko ? '반복 켜기' : 'Loop is off'}
			>
				<span class="material-symbols-outlined" aria-hidden="true">repeat</span>
			</button>
			<button
				type="button"
				class="btn speed"
				class:on={speed !== 1}
				onclick={cycleSpeed}
				aria-label={ko ? `속도 ${speed}배` : `Speed ${speed}×`}
				title={ko ? '속도 (< >)' : 'Speed (< >) · Shift-click for slower'}
			>
				{speed}×
			</button>
			{#if ondownload}
				<span class="save">
					<button
						type="button"
						class="btn"
						class:on={saveOpen}
						onclick={() => ((saveOpen = !saveOpen), (saveFailed = false))}
						aria-haspopup="menu"
						aria-expanded={saveOpen}
						aria-label={ko ? '내려받기' : 'Download'}
						title={ko ? '내려받기' : 'Download'}
					>
						<span class="material-symbols-outlined" aria-hidden="true">download</span>
					</button>
					{#if saveOpen}
						<div
							class="save-menu"
							role="menu"
							tabindex="-1"
							onkeydown={(e) => e.key === 'Escape' && (e.preventDefault(), e.stopPropagation(), (saveOpen = false))}
						>
							<button type="button" role="menuitem" onclick={() => save('image')} disabled={!!saving}>
								<span class="material-symbols-outlined" class:spin={saving === 'image'} aria-hidden="true"
									>{saving === 'image' ? 'progress_activity' : saved === 'image' ? 'check' : 'image'}</span
								>
								{ko ? '그림 내려받기' : 'Download image'}
							</button>
							<button type="button" role="menuitem" onclick={() => save('video')} disabled={!!saving}>
								<span class="material-symbols-outlined" class:spin={saving === 'video'} aria-hidden="true"
									>{saving === 'video' ? 'progress_activity' : saved === 'video' ? 'check' : 'video_file'}</span
								>
								{ko ? '영상 내려받기' : 'Download video'}
							</button>
							{#if saveFailed}<p class="fail" role="alert">{ko ? '내려받지 못했다' : 'Could not download'}</p>{/if}
						</div>
					{/if}
				</span>
			{/if}
			<button
				type="button"
				class="btn"
				onclick={toggleFull}
				aria-label={full ? (ko ? '전체 화면 끝내기' : 'Exit full screen') : ko ? '전체 화면' : 'Full screen'}
				title={full ? (ko ? '전체 화면 끝내기 (F)' : 'Exit full screen (F)') : ko ? '전체 화면 (F)' : 'Full screen (F)'}
			>
				<span class="material-symbols-outlined" aria-hidden="true">{full ? 'fullscreen_exit' : 'fullscreen'}</span>
			</button>
		</div>
	</div>
</div>

<style>
	.player {
		--ease-out: cubic-bezier(0.23, 1, 0.32, 1);
		--ink: #f4f1ea;
		--gold: #d9ac54;
		position: relative;
		display: block;
		line-height: 0;
		isolation: isolate;
		border-radius: 4px;
		overflow: hidden;
		-webkit-tap-highlight-color: transparent;
	}
	.player.idle {
		cursor: none;
	}
	.player.full {
		display: grid;
		place-items: center;
		width: 100vw;
		height: 100dvh;
		border-radius: 0;
		background: #000;
	}
	.player.full .view-clip {
		max-width: 100vw;
		max-height: 100dvh;
		width: 100vw;
		height: 100dvh;
		object-fit: contain;
		border-radius: 0;
	}
	video {
		display: block;
		cursor: pointer;
	}

	/* ---- the glass bar ---- */
	.bar {
		position: absolute;
		left: 0.75rem;
		right: 0.75rem;
		bottom: 0.75rem;
		z-index: 2;
		padding: 0.15rem 0.45rem 0.3rem;
		border-radius: 12px;
		background: rgb(14 12 10 / 0.5);
		backdrop-filter: blur(16px) saturate(1.3);
		-webkit-backdrop-filter: blur(16px) saturate(1.3);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.08),
			0 8px 24px rgb(0 0 0 / 0.25);
		color: var(--ink);
		font-family: var(--ui);
		line-height: 1;
		transition:
			opacity 220ms ease,
			transform 260ms var(--ease-out);
	}
	.idle .bar {
		opacity: 0;
		transform: translateY(6px);
		transition:
			opacity 600ms ease,
			transform 600ms ease;
	}
	.player.full .bar {
		left: 50%;
		right: auto;
		bottom: 1.5rem;
		width: min(56rem, calc(100vw - 3rem));
		translate: -50% 0;
	}

	.track {
		position: relative;
		height: 1.25rem;
		margin: 0 0.35rem;
		cursor: pointer;
		touch-action: none;
		outline: none;
	}
	.groove {
		position: absolute;
		left: 0;
		right: 0;
		top: 50%;
		height: 4px;
		margin-top: -2px;
		border-radius: 2px;
		background: rgb(255 255 255 / 0.2);
		overflow: hidden;
		transform: scaleY(0.75);
		transition: transform 160ms var(--ease-out);
	}
	.buf,
	.played {
		position: absolute;
		inset: 0;
		transform-origin: left center;
	}
	.buf {
		background: rgb(255 255 255 / 0.22);
	}
	.played {
		background: var(--gold);
	}
	.knob {
		position: absolute;
		top: 50%;
		width: 12px;
		height: 12px;
		margin: -6px 0 0 -6px;
		border-radius: 50%;
		background: var(--ink);
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.45);
		transform: scale(0.5);
		opacity: 0;
		transition:
			transform 160ms var(--ease-out),
			opacity 160ms ease;
		pointer-events: none;
	}
	.track:hover .groove,
	.track.active .groove,
	.track:focus-visible .groove {
		transform: scaleY(1.25);
	}
	.track:hover .knob,
	.track.active .knob,
	.track:focus-visible .knob {
		transform: scale(1);
		opacity: 1;
	}
	.track:focus-visible .knob {
		box-shadow:
			0 0 0 3px rgb(217 172 84 / 0.55),
			0 1px 4px rgb(0 0 0 / 0.45);
	}
	.peek {
		position: absolute;
		bottom: 1.35rem;
		translate: -50% 0;
		padding: 0.25rem 0.4rem;
		border-radius: 6px;
		background: rgb(14 12 10 / 0.8);
		font-size: 0.72rem;
		font-variant-numeric: tabular-nums;
		pointer-events: none;
		white-space: nowrap;
	}

	.row {
		display: flex;
		align-items: center;
		gap: 0.1rem;
	}
	.grow {
		flex: 1;
	}
	.time {
		margin-left: 0.25rem;
		font-size: 0.78rem;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0.01em;
		color: rgb(244 241 234 / 0.7);
		white-space: nowrap;
	}
	.time .now {
		color: var(--ink);
	}
	.time .sep {
		margin: 0 0.3em;
		opacity: 0.5;
	}

	.btn {
		display: grid;
		place-items: center;
		min-width: 2.25rem;
		height: 2.25rem;
		padding: 0 0.35rem;
		border: 0;
		border-radius: 8px;
		background: none;
		color: rgb(244 241 234 / 0.82);
		font: inherit;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease,
			transform 140ms var(--ease-out);
	}
	.btn .material-symbols-outlined {
		font-size: 1.3rem;
	}
	.btn.play .material-symbols-outlined {
		font-size: 1.6rem;
		font-variation-settings: 'FILL' 1;
	}
	.btn.on {
		color: var(--gold);
	}
	.btn.speed {
		font-size: 0.78rem;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		min-width: 2.6rem;
	}
	.btn:active {
		transform: scale(0.94);
	}
	.btn:focus-visible {
		outline: 2px solid rgb(217 172 84 / 0.8);
		outline-offset: -2px;
	}
	@media (hover: hover) and (pointer: fine) {
		.btn:hover {
			background: rgb(255 255 255 / 0.1);
			color: var(--ink);
		}
		.btn.on:hover {
			color: var(--gold);
		}
	}

	/* ---- download menu ---- */
	.save {
		position: relative;
	}
	.save-menu {
		position: absolute;
		right: 0;
		bottom: calc(100% + 0.5rem);
		min-width: 11rem;
		padding: 0.3rem;
		border-radius: 10px;
		background: rgb(20 17 14 / 0.88);
		backdrop-filter: blur(16px);
		-webkit-backdrop-filter: blur(16px);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.08),
			0 10px 30px rgb(0 0 0 / 0.4);
		transform-origin: bottom right;
		transition:
			opacity 160ms ease,
			transform 180ms var(--ease-out);
		@starting-style {
			opacity: 0;
			transform: scale(0.96) translateY(4px);
		}
	}
	.save-menu button {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		width: 100%;
		padding: 0.55rem 0.6rem;
		border: 0;
		border-radius: 7px;
		background: none;
		color: var(--ink);
		font: inherit;
		font-size: 0.85rem;
		text-align: left;
		white-space: nowrap;
		cursor: pointer;
	}
	.save-menu button .material-symbols-outlined {
		font-size: 1.15rem;
		color: rgb(244 241 234 / 0.7);
	}
	.save-menu button:focus-visible {
		outline: 2px solid rgb(217 172 84 / 0.8);
		outline-offset: -2px;
	}
	@media (hover: hover) and (pointer: fine) {
		.save-menu button:hover:not(:disabled) {
			background: rgb(255 255 255 / 0.09);
		}
	}
	.save-menu button:disabled {
		cursor: progress;
	}
	.save-menu .fail {
		margin: 0.2rem 0.6rem 0.35rem;
		font-size: 0.75rem;
		color: #e8a08a;
	}
	.spin {
		animation: spin 700ms linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(1turn);
		}
	}

	@media (max-width: 600px) {
		.bar {
			left: 0.4rem;
			right: 0.4rem;
			bottom: 0.4rem;
			padding: 0 0.2rem 0.15rem;
		}
		.btn {
			min-width: 2.5rem;
			height: 2.5rem;
		}
		.time {
			font-size: 0.72rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.bar,
		.idle .bar,
		.save-menu {
			transform: none;
			transition: opacity 200ms ease;
		}
	}
</style>
