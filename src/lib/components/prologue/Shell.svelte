<script lang="ts" module>
	import type { Beat, Timeline } from '$lib/prologue/script';

	/** Where the film is, handed to whichever version is staging it. */
	export type Now = { t: number; i: number; beat: Beat; k: number; local: number; playing: boolean; tl: Timeline; ko: boolean };
</script>

<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { at, timeline } from '$lib/prologue/script';
	import { setMuted, startScore, stopScore, strike } from '$lib/prologue/score';
	import { reading } from '$lib/reading.svelte';

	let {
		beats,
		name,
		captions = true,
		light = false,
		onclose,
		stage
	}: {
		beats: Beat[];
		name: string;
		/** The shell sets the book's sentence under the picture; a version that letters its own turns this off. */
		captions?: boolean;
		/** The picture is pale: captions and chrome go dark. */
		light?: boolean;
		onclose: () => void;
		stage: Snippet<[Now]>;
	} = $props();

	let tl = $derived(timeline(beats));
	let t = $state(0);
	let playing = $state(true);
	let muted = $state(false);
	let chrome = $state(true);
	let ko = $derived(reading.lang === 'ko');
	let here = $derived(at(tl, t));
	let now = $derived<Now>({ t, ...here, playing, tl, ko });
	let done = $derived(t >= tl.duration - 0.01);

	const toBody: Attachment<HTMLElement> = (node) => {
		document.body.appendChild(node);
		return () => node.remove();
	};

	let struck = -1;
	$effect(() => {
		const i = here.i;
		if (i === struck) return;
		struck = i;
		if (playing) strike(here.beat);
	});

	let hideAt = 0;
	function poke() {
		chrome = true;
		hideAt = performance.now() + 2600;
	}

	function jump(dir: number) {
		const n = Math.min(tl.beats.length - 1, Math.max(0, here.i + dir));
		t = tl.starts[n];
		poke();
	}

	function toggle() {
		if (done) t = 0;
		playing = done ? true : !playing;
		poke();
	}

	function fmt(n: number): string {
		const s = Math.max(0, Math.floor(n));
		return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
	}

	onMount(() => {
		startScore();
		let raf = 0;
		let last = performance.now();
		hideAt = last + 2600;
		const loop = (time: number) => {
			const dt = Math.min(0.05, (time - last) / 1000);
			last = time;
			if (playing && t < tl.duration) t = Math.min(tl.duration, t + dt);
			if (playing && time > hideAt) chrome = false;
			raf = requestAnimationFrame(loop);
		};
		raf = requestAnimationFrame(loop);
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onclose();
			else if (e.key === ' ') {
				e.preventDefault();
				toggle();
			} else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
				e.preventDefault();
				jump(e.key === 'ArrowRight' ? 1 : -1);
			} else if (e.key === 'm') {
				muted = !muted;
				setMuted(muted);
			}
		};
		window.addEventListener('keydown', onKey);
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('keydown', onKey);
			stopScore();
		};
	});
</script>

<div class={['prologue', { light, idle: playing && !chrome }]} {@attach toBody} role="dialog" tabindex="-1" aria-label={name} onmousemove={poke} onpointerdown={poke}>
	<div class="stage">{@render stage(now)}</div>

	{#if captions && here.beat.act !== 'feel' && here.beat.id !== 'title'}
		{#key here.i}
			<p class="caption" style:opacity={Math.min(1, here.local / 0.5, (here.beat.dur - here.local) / 0.4)}>
				{ko ? here.beat.ko : here.beat.en}
			</p>
		{/key}
	{/if}

	<div class="bar">
		<button type="button" onclick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
			<span class="material-symbols-outlined">{done ? 'replay' : playing ? 'pause' : 'play_arrow'}</span>
		</button>
		<div class="scrub">
			<input
				type="range"
				min="0"
				max={tl.duration}
				step="0.02"
				value={t}
				aria-label="Time"
				oninput={(e) => {
					t = Number(e.currentTarget.value);
					poke();
				}}
			/>
			<div class="ticks">
				{#each tl.starts as s, i (i)}
					<i class={{ on: i === here.i, feel: tl.beats[i].act === 'feel' }} style:left="{(s / tl.duration) * 100}%"></i>
				{/each}
			</div>
		</div>
		<span class="time">{fmt(t)} / {fmt(tl.duration)}</span>
		<span class="name">{name}</span>
		<button
			type="button"
			onclick={() => {
				muted = !muted;
				setMuted(muted);
			}}
			aria-label={muted ? 'Sound on' : 'Sound off'}
		>
			<span class="material-symbols-outlined">{muted ? 'volume_off' : 'volume_up'}</span>
		</button>
		<button type="button" onclick={onclose} aria-label="Close">
			<span class="material-symbols-outlined">close</span>
		</button>
	</div>
</div>

<style lang="scss">
	.prologue {
		position: fixed;
		inset: 0;
		z-index: 4000;
		background: #000;
		color: #f4efe2;
		overflow: hidden;
		--cap: #fbf6ea;
		--cap-shadow: rgba(0, 0, 0, 0.9);
		&.idle {
			cursor: none;
		}
		&.light {
			--cap: #1d1712;
			--cap-shadow: rgba(255, 250, 235, 0.9);
		}
	}
	.stage {
		position: absolute;
		inset: 0;
	}
	.caption {
		position: absolute;
		left: 50%;
		bottom: clamp(3.4rem, 9vh, 6rem);
		transform: translateX(-50%);
		width: min(46rem, 86vw);
		margin: 0;
		text-align: center;
		font-family: 'Newsreader', 'Stele Text', 'Noto Serif KR', serif;
		font-size: clamp(1.05rem, 2.1vw, 1.6rem);
		line-height: 1.35;
		font-weight: 500;
		color: var(--cap);
		text-wrap: balance;
		text-shadow:
			0 0 0.5em var(--cap-shadow),
			0 0 1.4em var(--cap-shadow),
			0 1px 2px var(--cap-shadow);
		pointer-events: none;
	}
	.bar {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 1.6rem 0.9rem 0.6rem;
		background: linear-gradient(transparent, rgba(0, 0, 0, 0.7));
		color: #f4efe2;
		font: 500 0.72rem/1 'Inter', sans-serif;
		transition: opacity 0.4s;
		.idle & {
			opacity: 0;
			pointer-events: none;
		}
	}
	button {
		all: unset;
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		cursor: pointer;
		&:hover {
			background: rgba(255, 255, 255, 0.14);
		}
		&:focus-visible {
			outline: 2px solid #e7c56a;
		}
		span {
			font-size: 1.25rem;
		}
	}
	.scrub {
		position: relative;
		flex: 1;
		height: 1.4rem;
		display: flex;
		align-items: center;
		input {
			width: 100%;
			margin: 0;
			accent-color: #e7c56a;
			height: 3px;
		}
	}
	.ticks {
		position: absolute;
		inset: auto 0 0;
		height: 4px;
		pointer-events: none;
		i {
			position: absolute;
			width: 1px;
			height: 4px;
			background: rgba(255, 255, 255, 0.35);
			&.feel {
				background: #e7c56a;
			}
			&.on {
				height: 6px;
				background: #fff;
			}
		}
	}
	.time {
		font-variant-numeric: tabular-nums;
		opacity: 0.8;
	}
	.name {
		opacity: 0.55;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		font-size: 0.62rem;
		@media (max-width: 640px) {
			display: none;
		}
	}
</style>
