<script lang="ts">
	/**
	 * The seven of a person (사람의 일곱), drawn in the manner of the Vitruvian Man: a figure in
	 * a square, with arms and legs in two positions, and seven concentric rings round the heart.
	 * From the middle out they are 씨 seed (in the heart, not lower), 얼 soul, 숨 breath, 몸 body,
	 * 결 flow, 꿈 dream, 벗 friend. Every ring can be pressed (or reached with the legend below)
	 * for a longer, animated account of it. Heewon's scheme (CANON, 2026-12-19); the words are in
	 * `$lib/sevenParts`, the rules in `docs/brain/world/seven-parts-of-a-person.md`.
	 */
	import { slide } from 'svelte/transition';
	import { reading } from '$lib/readingState.svelte';
	import { SEVEN_PARTS } from '$lib/sevenParts';
	import type { DiagramProps } from './registry';
	import SevenPartsScene from './SevenPartsScene.svelte';

	let { step = 'full', active = false }: DiagramProps = $props();

	const CX = 220;
	const CY = 185;
	/** Edges of the seven bands, centre outwards. Band i lies between EDGE[i] and EDGE[i + 1]. */
	const EDGE = [0, 17, 33, 53, 77, 104, 134, 166];
	const mid = (i: number) => (EDGE[i] + EDGE[i + 1]) / 2;
	/** Where each band's Hangul letter sits: up and to the right of the heart. */
	const GLYPH = SEVEN_PARTS.map((_, i) => ({
		x: CX + mid(i) * Math.cos((40 * Math.PI) / 180),
		y: CY - mid(i) * Math.sin((40 * Math.PI) / 180) + 4
	}));

	let sel = $state<number | null>(null);
	let hot = $state<number | null>(null);
	const part = $derived(sel == null ? null : SEVEN_PARTS[sel]);

	const showEn = $derived(reading.lang !== 'ko');
	const showKo = $derived(reading.lang !== 'en');

	function pick(i: number) {
		sel = sel === i ? null : i;
	}

	function key(e: KeyboardEvent, i: number) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			pick(i);
		}
	}

	function go(by: number) {
		sel = sel == null ? (by > 0 ? 0 : 6) : (sel + by + 7) % 7;
	}
</script>

<div class="sp" class:play={active} data-step={step}>
	<svg
		viewBox="0 0 440 420"
		class="dg"
		role="group"
		aria-label="The seven of a person, drawn as concentric rings round a standing figure's heart. From the middle out: seed, soul, breath, body, flow, dream, friend. Press a ring to read about it."
	>
		<!-- the square and the figure, as in the Vitruvian Man -->
		<g class="vit" style="--d: 0">
			<rect class="square" x="75" y="110" width="290" height="290" />
			<g class="man">
				<circle cx="220" cy="128" r="17" />
				<path d="M213 144 L213 157 M227 144 L227 157" />
				<path d="M190 161 Q220 152 250 161 L244 262 Q220 271 196 262 Z" />
				<!-- arms: level, and raised -->
				<path d="M190 163 L75 163 M250 163 L365 163" />
				<path d="M190 161 L80 112 M250 161 L360 112" />
				<!-- legs: together, and apart -->
				<path d="M201 264 L205 400 M239 264 L235 400" />
				<path d="M198 265 L150 398 M242 265 L290 398" />
			</g>
			<g class="ticks">
				<path d="M60 110 H70 M60 400 H70 M60 163 H70 M60 262 H70" />
			</g>
		</g>

		<!-- the seven bands: the tint shows the one you are on -->
		{#each SEVEN_PARTS as p, i (p.id)}
			<g class="band" style="--d: {200 + i * 150}">
				<circle
					class="tint"
					class:on={sel === i}
					class:hot={hot === i}
					cx={CX}
					cy={CY}
					r={mid(i)}
					stroke-width={EDGE[i + 1] - EDGE[i]}
				/>
				<circle class="ring" class:on={sel === i} cx={CX} cy={CY} r={EDGE[i + 1]} />
			</g>
		{/each}

		<!-- the seed, in the heart -->
		<g class="seedmark" style="--d: 150">
			<ellipse cx={CX} cy={CY + 1} rx="4" ry="6.5" />
			<path d="M220 178 q3 -6 8 -7" />
		</g>

		{#each SEVEN_PARTS as p, i (p.id)}
			{#if i > 0}
				<text class="glyph" class:on={sel === i} x={GLYPH[i].x} y={GLYPH[i].y} text-anchor="middle">{p.ko}</text>
			{/if}
		{/each}

		<!-- hit areas on top of everything, so a ring can be pressed wherever it is drawn over -->
		{#each SEVEN_PARTS as p, i (p.id)}
			<circle
				class="hit"
				cx={CX}
				cy={CY}
				r={mid(i)}
				stroke-width={EDGE[i + 1] - EDGE[i]}
				role="button"
				tabindex="0"
				aria-label="{p.en}, {p.ko}"
				aria-pressed={sel === i}
				onclick={() => pick(i)}
				onkeydown={(e) => key(e, i)}
				onpointerenter={() => (hot = i)}
				onpointerleave={() => (hot = null)}
				onfocus={() => (hot = i)}
				onblur={() => (hot = null)}
			/>
		{/each}

		<text class="foot" x="220" y="414" text-anchor="middle">사람의 일곱 · the seven of a person</text>
	</svg>

	<ol class="legend">
		{#each SEVEN_PARTS as p, i (p.id)}
			<li>
				<button
					type="button"
					class:on={sel === i}
					class:hot={hot === i}
					onclick={() => pick(i)}
					onpointerenter={() => (hot = i)}
					onpointerleave={() => (hot = null)}
				>
					<span class="k">{p.ko}</span>
					<span class="r">{p.en}</span>
				</button>
			</li>
		{/each}
	</ol>

	{#if part}
		{#key part.id}
			<section class="panel" transition:slide={{ duration: 260 }} aria-live="polite">
				<div class="scene"><SevenPartsScene id={part.id} /></div>
				<div class="words">
					<header>
						<span class="n">{(sel ?? 0) + 1} / 7</span>
						<h3>
							<span class="hangul">{part.ko}</span>
							<span class="rom">{part.rom} · {part.en}</span>
						</h3>
						<span class="nav">
							<button type="button" aria-label="Previous ring" onclick={() => go(-1)}>‹</button>
							<button type="button" aria-label="Next ring" onclick={() => go(1)}>›</button>
							<button type="button" aria-label="Close" onclick={() => (sel = null)}>×</button>
						</span>
					</header>
					{#if showEn}<p class="lead">{part.head.en}</p>{/if}
					{#if showKo}<p class="lead ko">{part.head.ko}</p>{/if}
					{#if showEn}<p>{part.body.en}</p>{/if}
					{#if showKo}<p class="ko">{part.body.ko}</p>{/if}
					<div class="train">
						<span class="tag">{showKo && !showEn ? '마당에서' : 'In the yard'}</span>
						{#if showEn}<p>{part.yard.en}</p>{/if}
						{#if showKo}<p class="ko">{part.yard.ko}</p>{/if}
						<span class="tag lack">{showKo && !showEn ? '빠지면' : 'Without it'}</span>
						{#if showEn}<p>{part.without.en}</p>{/if}
						{#if showKo}<p class="ko">{part.without.ko}</p>{/if}
					</div>
					<p class="han"><b>{showKo && !showEn ? '한자' : 'Chinese'}</b> {part.han}</p>
					<ul class="compounds">
						{#each part.words as w (w.ko)}
							<li><b>{w.ko}</b> <span>{w.en}</span></li>
						{/each}
					</ul>
					<blockquote>
						{#if showEn}<p>“{part.story.en}”</p>{/if}
						{#if showKo}<p class="ko">{part.story.ko}</p>{/if}
						<cite>{part.story.where}</cite>
					</blockquote>
				</div>
			</section>
		{/key}
	{:else}
		<p class="hint">{showKo && !showEn ? '테를 눌러 보라' : 'Press a ring'}</p>
	{/if}
</div>

<style lang="scss">
	.sp {
		--accent: var(--gold, #c8962e);
		font-family: var(--serif);
		color: var(--fg, #e8e2d4);
	}

	.dg {
		display: block;
		width: 100%;
		height: auto;
		touch-action: manipulation;
	}

	/* the drawing fades in; each ring follows the one inside it */
	.vit,
	.band,
	.seedmark,
	.glyph,
	.foot {
		opacity: 0;
		transition: opacity 700ms var(--ease, ease);
		transition-delay: calc(var(--d, 0) * 1ms);
	}

	.play .vit,
	.play .band,
	.play .seedmark,
	.play .glyph,
	.play .foot {
		opacity: 1;
	}

	.glyph {
		transition-delay: 1100ms;
	}

	.foot {
		transition-delay: 1500ms;
	}

	.square {
		fill: none;
		stroke: var(--accent);
		stroke-width: 0.8;
		stroke-dasharray: 3 4;
		opacity: 0.55;
	}

	.man :global(path),
	.man :global(circle) {
		fill: none;
		stroke: var(--accent);
		stroke-width: 1.2;
		stroke-linecap: round;
		stroke-linejoin: round;
		opacity: 0.62;
	}

	.ticks :global(path) {
		stroke: var(--accent);
		stroke-width: 0.8;
		opacity: 0.5;
	}

	.tint {
		fill: none;
		stroke: transparent;
		transition: stroke 200ms ease;
	}

	.tint.hot {
		stroke: color-mix(in srgb, var(--accent) 14%, transparent);
	}

	.tint.on {
		stroke: color-mix(in srgb, var(--accent) 30%, transparent);
	}

	.ring {
		fill: none;
		stroke: var(--accent);
		stroke-width: 1;
		opacity: 0.85;
		transition: stroke-width 200ms ease;
	}

	.ring.on {
		stroke-width: 2;
	}

	.seedmark :global(ellipse) {
		fill: var(--accent);
		stroke: none;
	}

	.seedmark :global(path) {
		fill: none;
		stroke: var(--accent);
		stroke-width: 1.1;
		stroke-linecap: round;
	}

	.glyph {
		fill: var(--accent);
		font-size: 12px;
		pointer-events: none;
	}

	.glyph.on {
		font-weight: 700;
	}

	.foot {
		fill: var(--accent);
		font-size: 9px;
		letter-spacing: 0.06em;
	}

	.hit {
		fill: none;
		stroke: transparent;
		pointer-events: stroke;
		cursor: pointer;
		outline: none;
	}

	.hit:focus-visible {
		stroke: color-mix(in srgb, var(--accent) 38%, transparent);
	}

	/* the legend: the same seven, as words, in ring order */
	.legend {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.35rem;
		margin: 0.5rem 0 0;
		padding: 0;
		list-style: none;
	}

	.legend button {
		display: inline-flex;
		align-items: baseline;
		gap: 0.35rem;
		padding: 0.25rem 0.7rem;
		border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent);
		border-radius: 999px;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
		transition:
			background 180ms ease,
			border-color 180ms ease;
	}

	.legend .k {
		font-size: 0.95rem;
		color: var(--accent);
	}

	.legend .r {
		font-size: 0.68rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		opacity: 0.75;
	}

	.legend button.hot,
	.legend button:hover {
		background: color-mix(in srgb, var(--accent) 12%, transparent);
	}

	.legend button.on {
		background: color-mix(in srgb, var(--accent) 24%, transparent);
		border-color: var(--accent);
	}

	.hint {
		margin: 0.5rem 0 0;
		text-align: center;
		font-size: 0.72rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		opacity: 0.55;
	}

	/* the longer account of a ring: its drawing, then its words */
	.panel {
		display: grid;
		grid-template-columns: minmax(0, 11rem) minmax(0, 1fr);
		gap: 1rem 1.25rem;
		align-items: start;
		margin-top: 0.9rem;
		padding: 0.9rem 1rem;
		border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
		border-radius: 10px;
		background: color-mix(in srgb, var(--accent) 7%, transparent);
		text-align: left;
	}

	.scene {
		align-self: center;
	}

	.words header {
		display: flex;
		align-items: baseline;
		gap: 0.6rem;
		margin-bottom: 0.4rem;
	}

	.words h3 {
		display: flex;
		flex: 1;
		align-items: baseline;
		gap: 0.6rem;
		margin: 0;
		font-weight: 500;
	}

	.hangul {
		font-size: 1.7rem;
		color: var(--accent);
	}

	.rom {
		font-size: 0.72rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		opacity: 0.8;
	}

	.n {
		font-size: 0.62rem;
		letter-spacing: 0.1em;
		opacity: 0.5;
	}

	.nav {
		display: inline-flex;
		gap: 0.15rem;
	}

	.nav button {
		width: 1.6rem;
		height: 1.6rem;
		border: 0;
		border-radius: 50%;
		background: none;
		color: inherit;
		font-size: 1.1rem;
		line-height: 1;
		cursor: pointer;
		opacity: 0.7;
	}

	.nav button:hover {
		background: color-mix(in srgb, var(--accent) 18%, transparent);
		opacity: 1;
	}

	.panel p {
		margin: 0.25rem 0;
		font-size: 0.86rem;
		line-height: 1.5;
	}

	.panel p.lead {
		font-size: 0.95rem;
		font-weight: 600;
	}

	.panel p.ko {
		opacity: 0.85;
	}

	.train {
		margin: 0.55rem 0 0.2rem;
		padding: 0.5rem 0.7rem;
		border-radius: 8px;
		background: color-mix(in srgb, var(--accent) 9%, transparent);
	}

	.tag {
		display: block;
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--accent);
	}

	.tag.lack {
		margin-top: 0.4rem;
	}

	.panel p.han {
		font-size: 0.74rem;
		opacity: 0.8;
	}

	.han b {
		color: var(--accent);
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	.compounds {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.9rem;
		margin: 0.5rem 0;
		padding: 0;
		list-style: none;
		font-size: 0.78rem;
	}

	.compounds b {
		color: var(--accent);
		font-weight: 600;
	}

	.compounds span {
		opacity: 0.75;
	}

	blockquote {
		margin: 0.6rem 0 0;
		padding-left: 0.8rem;
		border-left: 2px solid var(--accent);
	}

	blockquote p {
		font-style: italic;
	}

	blockquote cite {
		display: block;
		margin-top: 0.15rem;
		font-size: 0.66rem;
		font-style: normal;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		opacity: 0.6;
	}

	@media (max-width: 560px) {
		.panel {
			grid-template-columns: 1fr;
		}

		.scene {
			max-width: 12rem;
			margin: 0 auto;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sp,
		.sp * {
			transition: none !important;
		}
	}
</style>
