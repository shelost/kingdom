<script lang="ts">
	import { speakerName } from '$lib/chat';
	import { progress, smooth } from '$lib/film/timeline';
	import type { Cue } from '$lib/film/timeline';
	import { byId, colorOf } from '$lib/people';
	import { reading } from '$lib/readingState.svelte';

	let { cue, time, year }: { cue: Cue | null; time: number; year: number } = $props();

	/** Seconds between one line floating up and the next. */
	const STAGGER = 0.26;
	/** Seconds a line takes to rise into place, and the whole cue to float off. */
	const RISE = 0.6;
	const LEAVE = 0.45;

	let width = $state(0);
	let lang = $derived(reading.lang);
	let beat = $derived(cue?.beat);
	let full = $derived(!beat ? '' : lang === 'ko' ? beat.ko || beat.en : beat.en);
	let sub = $derived(lang === 'both' && beat?.ko && beat.ko !== full ? beat.ko : '');
	let title = $derived(beat?.kind === 'title');

	/** Words packed into lines no longer than `max` characters. */
	function wrap(text: string, max: number): string[] {
		const out: string[] = [];
		let line = '';
		for (const word of text.split(/\s+/).filter(Boolean)) {
			if (line && line.length + 1 + word.length > max) {
				out.push(line);
				line = word;
			} else line = line ? `${line} ${word}` : word;
		}
		if (line) out.push(line);
		return out;
	}

	let max = $derived(width > 0 ? Math.max(22, Math.min(54, Math.round(width / 15))) : 40);
	let lines = $derived([
		...wrap(full, max).map((text) => ({ text, ko: false })),
		...wrap(sub, Math.round(max * 0.8)).map((text) => ({ text, ko: true }))
	]);

	/** Out at the end of the cue, for every line together. */
	let leave = $derived(cue ? smooth(progress(time, cue.t1 - LEAVE, cue.t1)) : 0);

	function rise(i: number): number {
		if (!cue) return 0;
		const t0 = cue.t0 + i * STAGGER;
		return smooth(progress(time, t0, t0 + RISE));
	}

	let who = $derived.by(() => {
		const id = beat?.person;
		if (!id) return null;
		const p = byId.get(id);
		if (!p) return null;
		const name = speakerName(p, year, beat?.look, lang === 'ko' ? 'ko' : 'en');
		return { name, color: legible(colorOf(p)) };
	});

	/** Where a counting year sits. `span` may run past the shot, so this is not clamped to the cue. */
	function rolled(from: number, to: number, span: number): number {
		const u = span > 0 ? Math.min(1, Math.max(0, (time - (cue?.t0 ?? time)) / span)) : 1;
		return from + (to - from) * u;
	}

	/** Lifts a near-black character colour (Bidam's navy) toward white so it reads on the black bar. */
	function legible(hex: string): string {
		const m = /^#([0-9a-f]{6})$/i.exec(hex);
		if (!m) return hex;
		const n = parseInt(m[1], 16);
		const lum = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
		return lum < 0.2 ? `color-mix(in oklab, ${hex}, white ${Math.min(60, Math.round((0.2 - lum) * 500))}%)` : hex;
	}

	let titleIn = $derived(cue ? smooth(progress(time, cue.t0, cue.t0 + 0.9)) : 0);
	let crest = $derived(beat?.crest);
	let roll = $derived(beat?.roll);
	let yearNow = $derived(roll && cue ? rolled(roll.from, roll.to, roll.span) : 0);
	let yearAbs = $derived(Math.abs(yearNow));
	let yearWhole = $derived(Math.floor(yearAbs));
	let yearFrac = $derived(yearAbs - yearWhole);
	let yearDigits = $derived(String(Math.max(0, yearWhole)));
	let yearLast = $derived(yearDigits.at(-1) ?? '0');
	let era = $derived(yearNow < 0 ? (lang === 'ko' ? '기원전' : 'BC') : lang === 'ko' ? '서기' : 'AD');
</script>

{#if crest}
	<div class="crest" style:opacity={rise(0) * (1 - leave)} style:transform="translateY({(1 - rise(0)) * 0.8}em)">
		<p>{crest.en}</p>
		<p class="hangul" lang="ko" style:color={crest.color}>{crest.ko}</p>
	</div>
{/if}
{#if cue && (full || roll) && title}
	<div class={['card', { small: beat?.small }]} style:opacity={titleIn * (1 - leave)} style:filter="blur({(1 - titleIn) * 8 + leave * 6}px)" style:transform="translateY({(1 - titleIn) * 0.6}em)">
		<span class="rule" style:transform="scaleX({titleIn})"></span>
		{#if roll}
			<p class="num">
				{#each yearDigits.slice(0, -1) as ch, i (i)}<span class="col"><span>{ch}</span></span>{/each}
				<span class="col">
					<span class="strip" style:transform="translateY({-yearFrac}em)">
						<span>{yearLast}</span>
						<span>{(Number(yearLast) + 1) % 10}</span>
					</span>
				</span>
				<span class="era">{era}</span>
			</p>
		{:else}
			<h2>{full}</h2>
		{/if}
		{#if sub}<p class="ko" lang="ko">{sub}</p>{/if}
		<span class="rule" style:transform="scaleX({titleIn})"></span>
	</div>
{:else if cue && full}
	<div class={['line', { spoken: !!who, thought: beat?.look === 'thought' }]} bind:clientWidth={width}>
		{#if who}
			<div class="who" style:opacity={rise(0) * (1 - leave)}>
				<span style:color={who.color}>{who.name}</span>
			</div>
		{/if}
		{#each lines as l, i (i)}
			{@const a = rise(i)}
			<p
				class={{ ko: l.ko }}
				lang={l.ko ? 'ko' : undefined}
				style:opacity={a * (1 - leave)}
				style:transform="translateY({(1 - a) * 0.85 - leave * 0.5}em)"
				style:filter={a < 1 || leave > 0 ? `blur(${(1 - a) * 5 + leave * 3}px)` : undefined}
			>
				{l.text}
			</p>
		{/each}
	</div>
{:else}
	<div class="line" bind:clientWidth={width}></div>
{/if}

<style>
	.line {
		position: relative;
		z-index: 3;
		flex: 0 0 auto;
		min-height: 3.2rem;
		margin: 0;
		padding: 0.85rem 1.2rem calc(0.4rem + env(safe-area-inset-bottom));
		color: #f4f1e8;
		text-align: center;
		pointer-events: none;
	}
	p {
		margin: 0;
		font-size: 1.05rem;
		line-height: 1.42;
		will-change: transform, opacity;
	}
	p.ko {
		margin-top: 0.15rem;
		font-size: 0.88em;
		opacity: 0.82;
	}
	/* the camera's own voice: a first-person thought, not a line anyone hears */
	.thought p {
		font-style: italic;
		color: #e9e2cf;
		letter-spacing: 0.02em;
	}
	.who {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.3rem;
		margin-bottom: 0.35rem;
	}
	.who span {
		font-size: 0.78rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	.crest {
		position: absolute;
		top: 10%;
		right: 0;
		left: 0;
		z-index: 4;
		text-align: center;
		pointer-events: none;
		text-shadow: 0 4px 28px rgba(0, 0, 0, 0.8);
	}
	.crest p {
		margin: 0;
		font-size: clamp(2rem, 6vw, 4.2rem);
		font-weight: 600;
		line-height: 1.05;
	}
	.crest .hangul {
		margin-top: 0.2rem;
		font-size: 0.42em;
		letter-spacing: 0.28em;
	}
	.card {
		position: absolute;
		inset: 0;
		z-index: 3;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.9rem;
		padding: 0 6%;
		color: #f7f1e3;
		text-align: center;
		pointer-events: none;
		text-shadow: 0 4px 40px rgba(0, 0, 0, 0.85);
	}
	h2,
	.num {
		margin: 0;
		font-size: clamp(2.6rem, 8.5vw, 6.4rem);
		font-weight: 600;
		line-height: 1.02;
	}
	.num {
		display: flex;
		align-items: flex-end;
		justify-content: center;
		font-variant-numeric: tabular-nums;
	}
	.col {
		display: inline-block;
		height: 1em;
		overflow: hidden;
		line-height: 1;
	}
	.strip {
		display: flex;
		flex-direction: column;
	}
	.era {
		margin: 0 0 0.12em 0.18em;
		font-size: 0.28em;
		font-weight: 500;
		letter-spacing: 0.14em;
		line-height: 1;
	}
	.small h2 {
		font-size: clamp(1.5rem, 4.4vw, 2.8rem);
		font-weight: 500;
	}
	.small .rule {
		display: none;
	}
	.card .ko {
		margin: 0;
		font-size: clamp(1.1rem, 2.6vw, 1.8rem);
		letter-spacing: 0.3em;
		opacity: 0.8;
	}
	.rule {
		display: block;
		width: min(16rem, 40vw);
		height: 1px;
		background: linear-gradient(90deg, transparent, #e7c56a, transparent);
		transform-origin: center;
	}
	@media (min-width: 800px) {
		.line {
			position: absolute;
			right: 8%;
			bottom: 11%;
			left: 8%;
			padding: 0;
			text-shadow:
				0 2px 18px #000,
				0 0 4px rgba(0, 0, 0, 0.6);
		}
		p {
			font-size: clamp(1.15rem, 2.2vw, 1.62rem);
		}
	}
</style>
