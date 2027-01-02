<script lang="ts">
	import { onMount } from 'svelte';
	import { preload, still } from '$lib/prologue/art';
	import { HOOK, PLATES } from '$lib/prologue/coldOpen';
	import { hit } from '$lib/prologue/score';
	import { EMOTION, EMOTIONS, ramp } from '$lib/prologue/script';
	import type { Now } from './Shell.svelte';

	let { now }: { now: Now } = $props();

	onMount(() => preload([...Object.values(PLATES), ...EMOTIONS.flatMap((e) => e.stills.slice(0, 3)), 'sunduk-chunma-stars', 'prologue-love']));

	let id = $derived(now.beat.id);
	let k = $derived(now.k);
	let emo = $derived(now.beat.emo ? EMOTION[now.beat.emo] : null);

	/** Which of the seven the slam is on, and how far into its cut. */
	let slam = $derived.by(() => {
		const n = Math.min(6, Math.floor(now.local / 0.85));
		return { n, e: EMOTIONS[n], u: Math.min(1, (now.local - n * 0.85) / 0.85) };
	});
	let slamHit = -1;
	$effect(() => {
		if (id !== 'slam' || !now.playing || slam.n === slamHit) return;
		slamHit = slam.n;
		hit(0.55 + slam.n * 0.07);
	});

	/** The hook is typed a few letters at a time. */
	let hook = $derived((now.ko ? HOOK.ko : HOOK.en).slice(0, Math.floor(ramp(k, 0.06, 0.7) ** 0.8 * 120)));
	/** Three cuts inside each of the seven. */
	let cut = $derived(k < 0.34 ? 0 : k < 0.68 ? 1 : 2);
	let cutK = $derived(cut === 0 ? k / 0.34 : cut === 1 ? (k - 0.34) / 0.34 : (k - 0.68) / 0.32);
	let year = $derived(Math.round(-108 + 740 * ramp(k, 0.02, 0.6)));
	const MOVES = ['scale(1.16) translate(-2%, 1%)', 'scale(1.22) translate(2.5%, -1.5%)', 'scale(1.12) translate(0, 2%)'];
	const push = (u: number, n = 0) => `scale(${1.06 + u * 0.1}) translate(${(n % 2 ? 1 : -1) * u * 1.6}%, ${u * -1}%)`;
</script>

<div class="cold" style:--c={emo?.color ?? slam.e.color}>
	{#if id === 'hook'}
		<div class="plate dim" style:background-image="url('{still('prologue-love')}')" style:opacity={0.75 * ramp(k, 0.3, 0.9)} style:transform={push(k)}></div>
		<p class="hook">“{hook}<span class="caret" class:off={k > 0.72}></span>{k > 0.72 ? '”' : ''}</p>
		<p class="by" style:opacity={ramp(k, 0.74, 0.82)}>{now.ko ? '선덕여왕 · 632년' : 'Queen Sunduk · 632 AD'}</p>
	{:else if id === 'slam'}
		{#key slam.n}
			<div class="plate" style:background-image="url('{still(slam.e.stills[0])}')" style:transform="scale({1.3 - slam.u * 0.12})"></div>
		{/key}
		<div class="flash" style:opacity={Math.max(0, 1 - slam.u * 7)}></div>
		<h2 class="slam" style:transform="scale({1 + (1 - Math.min(1, slam.u * 6)) * 0.6})">{now.ko ? slam.e.ko : slam.e.en}<i>.</i></h2>
		<span class="count">{slam.n + 1}<small>/7</small></span>
	{:else if id === 'but'}
		<p class="but" style:opacity={ramp(k, 0.05, 0.25) * (1 - ramp(k, 0.85, 1))} style:letter-spacing="{0.02 + k * 0.05}em">{now.ko ? now.beat.ko : now.beat.en}</p>
	{:else if id === 'three'}
		<div class="triple">
			{#each ['goguryeo', 'silla', 'baekje'] as r, i (r)}
				<div class="third" style:clip-path="inset(0 0 {(1 - ramp(k, i * 0.14, i * 0.14 + 0.1)) * 100}% 0)">
					<div class="plate" style:background-image="url('{still(PLATES[r])}')" style:transform={push(k, i)}></div>
					<b style:color={['#ff6a5a', '#7eb6f5', '#f2d06a'][i]}>{now.ko ? ['고구려', '신라', '백제'][i] : ['Goguryeo', 'Silla', 'Baekje'][i]}</b>
				</div>
			{/each}
		</div>
		<p class="line" style:opacity={ramp(k, 0.1, 0.2)}>{now.ko ? now.beat.ko : now.beat.en}</p>
	{:else if emo}
		{#key `${emo.id}${cut}`}
			<div class="plate" style:background-image="url('{still(emo.stills[cut])}')" style:transform={MOVES[cut]} style:translate="{(0.5 - cutK) * 1.6}% 0"></div>
		{/key}
		<div class="flash" style:opacity={Math.max(0, 1 - cutK * 9) * (cut ? 0.5 : 1)}></div>
		<div class="shade"></div>
		<span class="yr">{emo.year}</span>
		<div class="tag">
			<span class="tone">{now.ko ? emo.tone.ko : emo.tone.en}</span>
			<h2 style:transform="scale({1 + (1 - ramp(k, 0, 0.05)) * 0.5})">{now.ko ? emo.ko : emo.en}<i>.</i></h2>
			<b>{now.ko ? emo.name.ko : emo.name.en}</b>
			<span class="role">{now.ko ? emo.role.ko : emo.role.en}</span>
		</div>
		<p class="rec" style:opacity={cut === 0 ? ramp(k, 0.08, 0.14) : 0}>{now.ko ? emo.history.ko : emo.history.en}</p>
		<p class="say" style:opacity={cut === 1 ? ramp(cutK, 0, 0.15) : 0}>“{now.ko ? emo.lines[0].ko : emo.lines[0].en}”</p>
		<p class="rec legend" style:opacity={cut === 2 ? ramp(cutK, 0, 0.15) : 0}>{now.ko ? emo.myth.ko : emo.myth.en}</p>
	{:else}
		{#key id}
			<div class={['plate', { hot: id === 'invasion' }]} style:background-image="url('{still(PLATES[id])}')" style:transform={push(k, now.i)}></div>
		{/key}
		<div class="flash" style:opacity={Math.max(0, 1 - now.local * 5) * (id === 'invasion' ? 1 : 0.25)}></div>
		<div class="shade"></div>
		{#if id === 'century'}<span class="yr roll">{Math.abs(year)}<small>{year < 0 ? 'BC' : 'AD'}</small></span>{/if}
		{#if id === 'invasion'}<span class="yr">108<small>BC</small></span>{/if}
		{#if id === 'title'}
			<h1 style:opacity={ramp(k, 0.05, 0.25)} style:transform="scale({1.25 - 0.25 * ramp(k, 0, 0.5)})">
				{now.ko ? '삼한왕검' : 'The King for All'}<small>{now.ko ? 'The King for All' : '삼한왕검'}</small>
			</h1>
		{:else}
			<p class="line" style:opacity={Math.min(1, now.local / 0.35)}>{now.ko ? now.beat.ko : now.beat.en}</p>
		{/if}
	{/if}
	<div class="bars"></div>
</div>

<style lang="scss">
	.cold {
		position: absolute;
		inset: 0;
		background: #000;
		overflow: hidden;
		font-family: 'Playfair Display', 'Stele Text', 'Noto Serif KR', serif;
		color: #fbf6ea;
	}
	.plate {
		position: absolute;
		inset: 0;
		background: center / cover no-repeat;
		will-change: transform;
		&.dim {
			filter: saturate(0.5) blur(1px);
		}
		&.hot {
			filter: contrast(1.15) saturate(1.2);
		}
	}
	.shade {
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, rgba(0, 0, 0, 0.55), transparent 50%), linear-gradient(transparent 55%, rgba(0, 0, 0, 0.85));
	}
	.flash {
		position: absolute;
		inset: 0;
		background: #fff;
		pointer-events: none;
	}
	.bars {
		position: absolute;
		inset: 0;
		pointer-events: none;
		box-shadow:
			inset 0 7vh 0 #000,
			inset 0 -7vh 0 #000;
	}
	.hook {
		position: absolute;
		inset: 0;
		margin: auto;
		width: min(48rem, 84vw);
		height: fit-content;
		font: italic 500 clamp(1.5rem, 4.2vw, 3.2rem) / 1.25 'Newsreader', 'Stele Text', 'Noto Serif KR', serif;
		text-wrap: balance;
		text-shadow: 0 0 1em #000;
	}
	.caret {
		display: inline-block;
		width: 0.06em;
		height: 0.9em;
		margin-left: 0.08em;
		background: #e8552b;
		vertical-align: -0.08em;
		&.off {
			display: none;
		}
	}
	.by {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 20vh;
		margin: 0;
		text-align: center;
		font: 600 0.75rem/1 'Inter', sans-serif;
		letter-spacing: 0.3em;
		text-transform: uppercase;
		color: #ff8a66;
		text-shadow: 0 0 1em #000;
	}
	.slam {
		position: absolute;
		inset: 0;
		margin: auto;
		height: fit-content;
		text-align: center;
		font-size: clamp(4rem, 19vw, 16rem);
		font-weight: 900;
		line-height: 0.9;
		letter-spacing: -0.03em;
		mix-blend-mode: difference;
		i {
			font-style: normal;
			color: var(--c);
		}
	}
	.count {
		position: absolute;
		right: 4vw;
		bottom: 11vh;
		font: 900 clamp(1.4rem, 3vw, 2.4rem) / 1 'Playfair Display', serif;
		color: var(--c);
		small {
			font-size: 0.5em;
			color: #fff;
			opacity: 0.6;
		}
	}
	.but {
		position: absolute;
		inset: 0;
		margin: auto;
		height: fit-content;
		width: 84vw;
		text-align: center;
		font: italic 500 clamp(1.2rem, 3vw, 2.2rem) / 1.3 'Newsreader', 'Stele Text', 'Noto Serif KR', serif;
	}
	.line {
		position: absolute;
		left: 6vw;
		bottom: 13vh;
		width: min(40rem, 80vw);
		margin: 0;
		font: 500 clamp(1.15rem, 2.7vw, 2.1rem) / 1.25 'Newsreader', 'Stele Text', 'Noto Serif KR', serif;
		text-wrap: balance;
		text-shadow: 0 0 0.8em #000, 0 0 2em #000;
	}
	.triple {
		position: absolute;
		inset: 0;
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 4px;
	}
	.third {
		position: relative;
		overflow: hidden;
		b {
			position: absolute;
			left: 0;
			right: 0;
			top: 14vh;
			text-align: center;
			font-size: clamp(1.4rem, 4.5vw, 3.6rem);
			font-weight: 900;
			text-shadow: 0 0 0.5em #000;
		}
	}
	.yr {
		position: absolute;
		right: 5vw;
		top: 10vh;
		font-size: clamp(2.4rem, 9vw, 7rem);
		font-weight: 900;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		color: transparent;
		-webkit-text-stroke: 1.5px var(--c, #fbf6ea);
		small {
			margin-left: 0.3em;
			font: 700 0.22em 'Inter', sans-serif;
			letter-spacing: 0.2em;
			-webkit-text-stroke: 0;
			color: #fbf6ea;
		}
		&.roll {
			-webkit-text-stroke-color: #fbf6ea;
		}
	}
	.tag {
		position: absolute;
		left: 6vw;
		top: 12vh;
		display: grid;
		gap: 0.3rem;
		text-shadow: 0 0 1em #000;
		.tone {
			font: 600 clamp(0.6rem, 1.1vw, 0.8rem) / 1 'Inter', sans-serif;
			letter-spacing: 0.22em;
			text-transform: uppercase;
			color: var(--c);
			filter: brightness(1.4);
		}
		h2 {
			margin: 0;
			transform-origin: left center;
			font-size: clamp(3.4rem, 12vw, 9.5rem);
			font-weight: 900;
			line-height: 0.92;
			letter-spacing: -0.02em;
			i {
				font-style: normal;
				color: var(--c);
			}
		}
		b {
			color: inherit;
			margin-top: 0.4rem;
			font: 600 clamp(1rem, 2vw, 1.5rem) / 1.1 'Newsreader', 'Stele Text', 'Noto Serif KR', serif;
		}
		.role {
			font: italic 400 clamp(0.8rem, 1.4vw, 1.05rem) / 1.2 'Newsreader', 'Stele Text', 'Noto Serif KR', serif;
			opacity: 0.75;
		}
	}
	.rec,
	.say {
		position: absolute;
		left: 6vw;
		bottom: 13vh;
		width: min(36rem, 84vw);
		margin: 0;
		padding-left: 0.9rem;
		border-left: 3px solid var(--c);
		font: 500 clamp(0.95rem, 1.9vw, 1.4rem) / 1.32 'Newsreader', 'Stele Text', 'Noto Serif KR', serif;
		text-shadow: 0 0 0.8em #000, 0 0 2em #000;
	}
	.say {
		border: 0;
		padding: 0;
		font-style: italic;
		font-size: clamp(1.2rem, 2.8vw, 2.2rem);
		text-wrap: balance;
	}
	.legend {
		font-style: italic;
	}
	h1 {
		position: absolute;
		inset: 0;
		margin: auto;
		height: fit-content;
		text-align: center;
		font-size: clamp(2.6rem, 10vw, 8rem);
		font-weight: 900;
		line-height: 1;
		color: #ffe9b0;
		text-shadow: 0 0 0.5em rgba(0, 0, 0, 0.9);
		small {
			display: block;
			margin-top: 0.8em;
			font: 600 0.2em/1 'Inter', 'Stele Text', 'Noto Serif KR', sans-serif;
			letter-spacing: 0.5em;
			color: #fbf6ea;
		}
	}
</style>
