<script lang="ts">
	import { onMount } from 'svelte';
	import FilmPaper from '$lib/components/film/FilmPaper.svelte';
	import type { PaperId } from '$lib/film/paper/scenes';
	import { preload, still } from '$lib/prologue/art';
	import { PLATES } from '$lib/prologue/coldOpen';
	import { EMOTION, EMOTIONS, REALMS, SPEAKER, clamp, type Beat, type RealmId } from '$lib/prologue/script';
	import type { Now } from './Shell.svelte';

	let { now }: { now: Now } = $props();

	/** One frame on the page, on a 12 × 12 grid: [row, column, row end, column end]. */
	type Panel = {
		a: [number, number, number, number];
		paper?: PaperId;
		still?: string;
		/** Seconds into the page at which the frame lands. */
		at: number;
		from?: 'l' | 'r' | 't' | 'b';
		cap?: string;
		capAt?: 'tl' | 'tr' | 'bl' | 'br';
		bubble?: { who?: string; text: string; x: number; y: number; at: number; shout?: boolean };
		lines?: boolean;
		tag?: { text: string; color: string };
	};
	type Sfx = { text: string; x: number; y: number; rot: number; size: number; at: number; color?: string };
	type Page = { panels: Panel[]; sfx: Sfx[]; splash?: boolean };

	const PAPERS: Partial<Record<string, PaperId>> = {
		tigers: 'tigers',
		heaven: 'heaven',
		love: 'love',
		wanggum: 'wanggum',
		invasion: 'invasion',
		refugees: 'refugees',
		goguryeo: 'tribes',
		silla: 'elders',
		baekje: 'attendants',
		generation: 'generation',
		crown: 'wanggum'
	};

	const nameOf = (id: string, ko: boolean) => (ko ? SPEAKER[id]?.ko : SPEAKER[id]?.en) ?? id;

	function build(beat: Beat, ko: boolean): Page {
		const cap = ko ? beat.ko : beat.en;
		const paper = PAPERS[beat.id];
		const plate = PLATES[beat.id];
		if (beat.emo) {
			const e = EMOTION[beat.emo];
			const say = (i: number) => (ko ? e.lines[i].ko : e.lines[i].en);
			return {
				panels: [
					{ a: [1, 1, 13, 5], still: e.portrait ?? e.stills[3], at: 0.25, from: 'l', cap: ko ? e.history.ko : e.history.en, capAt: 'tl', tag: { text: ko ? e.name.ko : e.name.en, color: e.color } },
					{ a: [1, 5, 7, 13], still: e.stills[0], at: 0.9, from: 't', lines: e.id === 'rage' || e.id === 'revenge' || e.id === 'pride', bubble: { who: nameOf(e.lines[0].who, ko), text: say(0), x: 54, y: 62, at: 2.3, shout: /!/.test(say(0)) } },
					{ a: [7, 5, 13, 9], still: e.stills[1], at: 3.4, from: 'b', bubble: { who: nameOf(e.lines[1].who, ko), text: say(1), x: 8, y: 8, at: 4.5, shout: /!/.test(say(1)) } },
					{ a: [7, 9, 13, 13], still: e.stills[2], at: 4.1, from: 'r', cap: ko ? e.myth.ko : e.myth.en, capAt: 'br' }
				],
				sfx: [{ text: ko ? `${e.ko}.` : `${e.en}.`, x: 30, y: 3, rot: -6, size: 13, at: 0, color: e.color }]
			};
		}
		if (beat.id in REALMS) {
			const R = REALMS[beat.id as RealmId];
			return {
				panels: [
					{ a: [1, 1, 13, 8], paper, at: 0.15, from: 'l', cap, capAt: 'tl' },
					{ a: [1, 8, 13, 13], still: plate, at: 1.3, from: 'r' }
				],
				sfx: [{ text: ko ? R.ko : R.en, x: 52, y: 66, rot: -5, size: 11, at: 1.9, color: R.color }]
			};
		}
		switch (beat.id) {
			case 'tigers':
				return {
					panels: [
						{ a: [1, 1, 9, 13], paper, at: 0.15, from: 't', cap, capAt: 'tl' },
						{ a: [9, 1, 13, 6], still: 'prologue-x-minhwa-tiger', at: 1.6, from: 'l' },
						{ a: [9, 6, 13, 13], still: 'prologue-tigers', at: 2.3, from: 'r' }
					],
					sfx: [{ text: ko ? '후우…' : 'puff…', x: 60, y: 22, rot: -8, size: 6, at: 1.1 }]
				};
			case 'heaven':
				return {
					panels: [
						{ a: [1, 1, 13, 7], paper, at: 0.15, from: 't', cap, capAt: 'bl' },
						{ a: [1, 7, 7, 13], still: plate, at: 1.4, from: 'r' },
						{ a: [7, 7, 13, 13], still: 'prologue-heaven', at: 2.4, from: 'b' }
					],
					sfx: [{ text: ko ? '쿠구구구' : 'WHOOOM', x: 8, y: 6, rot: 7, size: 8, at: 0.9 }]
				};
			case 'love':
				return {
					panels: [
						{ a: [1, 1, 7, 13], paper, at: 0.15, from: 'l', cap, capAt: 'tl' },
						{ a: [7, 1, 13, 7], still: plate, at: 2, from: 'b' },
						{ a: [7, 7, 13, 13], paper: 'born', at: 3.2, from: 'r' }
					],
					sfx: [{ text: ko ? '두근' : 'ba-dum', x: 70, y: 40, rot: 9, size: 5, at: 1.6, color: '#d8356a' }]
				};
			case 'invasion':
				return {
					panels: [
						{ a: [1, 1, 7, 13], paper, at: 0.1, from: 'r', lines: true },
						{ a: [7, 1, 13, 7], still: plate, at: 1.5, from: 'l', cap, capAt: 'bl' },
						{ a: [7, 7, 13, 13], still: 'prologue-invasion', at: 2.3, from: 'b', lines: true }
					],
					sfx: [
						{ text: ko ? '침략!' : 'INVASION!', x: 6, y: 4, rot: -7, size: 15, at: 0.3, color: '#d8281c' },
						{ text: ko ? '와아아아' : 'RAAAAH', x: 56, y: 82, rot: 5, size: 7, at: 2.7 }
					]
				};
			case 'samhan':
				return {
					panels: (['goguryeo', 'silla', 'baekje'] as RealmId[]).map((r, i) => ({
						a: [1, 1 + i * 4, 13, 5 + i * 4] as Panel['a'],
						still: PLATES[r],
						at: 0.15 + i * 0.5,
						from: (['t', 'b', 't'] as const)[i],
						tag: { text: ko ? REALMS[r].ko : REALMS[r].en, color: REALMS[r].color },
						cap: i === 1 ? cap : undefined,
						capAt: 'br' as const
					})),
					sfx: [{ text: ko ? '삼한' : 'SAMHAN', x: 28, y: 36, rot: -4, size: 15, at: 1.9 }]
				};
			case 'century':
				return { panels: [{ a: [1, 1, 13, 13], still: plate, at: 0.15, from: 't', cap, capAt: 'bl' }], sfx: [{ text: '632', x: 64, y: 5, rot: 4, size: 14, at: 1.2 }] };
			case 'title':
				return { panels: [], sfx: [], splash: true };
			default:
				return {
					panels: paper
						? [
								{ a: [1, 1, 8, 13], paper, at: 0.15, from: 'l', cap, capAt: 'tl' },
								{ a: [8, 1, 13, 13], still: plate, at: 1.6, from: 'b' }
							]
						: [{ a: [1, 1, 13, 13], still: plate, at: 0.15, from: 't', cap, capAt: 'bl' }],
					sfx: []
				};
		}
	}

	let page = $derived(build(now.beat, now.ko));
	const IN: Record<NonNullable<Panel['from']>, [number, number]> = { l: [-1, 0], r: [1, 0], t: [0, -1], b: [0, 1] };
	const pop = (at: number, len = 0.32) => clamp((now.local - at) / len);
	/** Past 1 and back: a frame lands with a little overshoot. */
	const bounce = (u: number) => 1 + Math.sin(u * Math.PI) * 0.12 * (1 - u);
	/** The whole page is laid down at the start of its beat and lifted at the end. */
	let turn = $derived(Math.min(clamp(now.local / 0.3), clamp((now.beat.dur - now.local) / 0.25)));

	onMount(() => preload([...Object.values(PLATES), 'prologue-tigers', 'prologue-heaven', 'prologue-invasion', ...EMOTIONS.flatMap((e) => [...e.stills.slice(0, 3), e.portrait ?? ''])].filter(Boolean)));
</script>

<div class="desk">
	{#key now.i}
		<div class={['page', { splash: page.splash }]} style:opacity={turn} style:transform="translateX({(1 - clamp(now.local / 0.3)) * 6}%) rotate({(now.i % 2 ? 0.5 : -0.5) + (1 - turn) * 1.5}deg)">
			{#each page.panels as p, n (n)}
				{@const u = pop(p.at)}
				{@const d = IN[p.from ?? 'l']}
				<div
					class="panel"
					style:grid-area={p.a.join(' / ')}
					style:opacity={u > 0 ? 1 : 0}
					style:transform="translate({d[0] * (1 - u) * 14}%, {d[1] * (1 - u) * 14}%) scale({u > 0 ? bounce(u) : 0.9})"
				>
					<div class="art" style:transform={p.still ? `scale(${1.04 + now.k * 0.09}) translate(${(n % 2 ? 1 : -1) * now.k * 1.5}%, 0)` : undefined}>
						{#if p.paper}
							<FilmPaper scene={p.paper} t={now.t} k={now.k} />
						{:else if p.still}
							<img src={still(p.still)} alt="" />
						{/if}
					</div>
					<div class="tone"></div>
					{#if p.lines}<div class="lines"></div>{/if}
					{#if p.tag}<span class="tag" style:background={p.tag.color}>{p.tag.text}</span>{/if}
					{#if p.cap}
						<p class={['cap', p.capAt ?? 'tl']} style:opacity={pop(p.at + 0.3)}>{p.cap}</p>
					{/if}
					{#if p.bubble}
						{@const b = pop(p.bubble.at, 0.22)}
						<p class={['bubble', { shout: p.bubble.shout }]} style:left="{p.bubble.x}%" style:top="{p.bubble.y}%" style:opacity={b > 0 ? 1 : 0} style:transform="scale({b > 0 ? bounce(b) * (0.6 + 0.4 * b) : 0})">
							{#if p.bubble.who}<b>{p.bubble.who}</b>{/if}
							{p.bubble.text}
						</p>
					{/if}
				</div>
			{/each}
			{#each page.sfx as s, n (n)}
				{@const u = pop(s.at, 0.2)}
				<span class="sfx" style:left="{s.x}%" style:top="{s.y}%" style:font-size="{s.size}vmin" style:color={s.color ?? '#111'} style:opacity={u > 0 ? 1 : 0} style:transform="rotate({s.rot}deg) scale({u > 0 ? 2.2 - 1.2 * u + Math.sin(now.t * 22) * 0.012 : 0})">
					{s.text}
				</span>
			{/each}
			{#if page.splash}
				<div class="burst" style:transform="rotate({now.t * 4}deg) scale(1.6)"></div>
				<h1 style:transform="rotate(-4deg) scale({2.4 - 1.4 * pop(0.2, 0.35)})" style:opacity={pop(0.2, 0.1)}>
					{now.ko ? '삼한왕검!' : 'The King for All!'}
					<small>{now.ko ? 'THE KING FOR ALL' : '삼한왕검'}</small>
				</h1>
				<p class="next" style:opacity={pop(2.6)}>{now.ko ? '제1화에서 계속' : 'Continued in chapter one'} →</p>
			{/if}
		</div>
	{/key}
</div>

<style lang="scss">
	.desk {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		background: radial-gradient(ellipse at 50% 40%, #3a3530, #15120f);
		overflow: hidden;
	}
	.page {
		position: relative;
		width: min(96vw, calc((100vh - 5rem) * 1.6));
		height: min(calc(100vh - 5rem), 96vw / 1.6);
		margin-bottom: 2rem;
		padding: 1.6vmin;
		display: grid;
		grid-template: repeat(12, 1fr) / repeat(12, 1fr);
		gap: 1.3vmin;
		background: #f6f1e4;
		box-shadow:
			0 30px 60px -20px rgba(0, 0, 0, 0.7),
			inset 0 0 60px rgba(120, 90, 40, 0.12);
		&.splash {
			background: #111;
			overflow: hidden;
		}
	}
	.panel {
		position: relative;
		overflow: hidden;
		border: 0.45vmin solid #0d0b0a;
		background: #0d0b0a;
		min-width: 0;
		min-height: 0;
		will-change: transform;
	}
	.art {
		position: absolute;
		inset: 0;
		img {
			width: 100%;
			height: 100%;
			object-fit: cover;
			display: block;
		}
	}
	/* screentone over every frame */
	.tone {
		position: absolute;
		inset: 0;
		background-image: radial-gradient(circle, rgba(0, 0, 0, 0.3) 0.9px, transparent 1.3px);
		background-size: 5px 5px;
		mix-blend-mode: multiply;
		mask-image: linear-gradient(160deg, transparent 30%, #000 100%);
		pointer-events: none;
	}
	.lines {
		position: absolute;
		inset: -40%;
		background: repeating-conic-gradient(from 0deg, transparent 0 2.4deg, rgba(255, 255, 255, 0.85) 2.4deg 2.9deg, transparent 2.9deg 5deg, rgba(0, 0, 0, 0.7) 5deg 5.3deg);
		mask-image: radial-gradient(circle, transparent 34%, #000 62%);
		animation: jitter 0.12s steps(2) infinite;
		pointer-events: none;
	}
	@keyframes jitter {
		50% {
			rotate: 1.4deg;
		}
	}
	.tag {
		position: absolute;
		left: 0;
		bottom: 8%;
		padding: 0.3em 0.9em 0.3em 0.6em;
		color: #fff;
		font: 700 clamp(0.7rem, 1.9vmin, 1.2rem) / 1 'Black Han Sans', 'Inter', sans-serif;
		letter-spacing: 0.06em;
		clip-path: polygon(0 0, 100% 0, calc(100% - 0.6em) 100%, 0 100%);
		text-shadow: 0 1px 0 rgba(0, 0, 0, 0.5);
	}
	.cap {
		position: absolute;
		max-width: min(78%, 30rem);
		margin: 0;
		padding: 0.5em 0.7em;
		background: #fdf3c4;
		border: 0.3vmin solid #0d0b0a;
		color: #14110f;
		font: 600 clamp(0.72rem, 2vmin, 1.15rem) / 1.3 'Newsreader', 'Stele Text', 'Noto Serif KR', serif;
		box-shadow: 0.5vmin 0.5vmin 0 rgba(0, 0, 0, 0.55);
		&.tl {
			left: 3%;
			top: 4%;
		}
		&.tr {
			right: 3%;
			top: 4%;
		}
		&.bl {
			left: 3%;
			bottom: 5%;
		}
		&.br {
			right: 3%;
			bottom: 5%;
		}
	}
	.bubble {
		position: absolute;
		max-width: 62%;
		margin: 0;
		padding: 0.9em 1.2em;
		background: #fff;
		border: 0.35vmin solid #0d0b0a;
		border-radius: 50% / 46%;
		color: #111;
		font: 700 clamp(0.72rem, 2.1vmin, 1.2rem) / 1.22 'Inter', 'Stele Text', 'Noto Sans KR', sans-serif;
		text-align: center;
		text-wrap: balance;
		transform-origin: 30% 100%;
		b {
			display: block;
			margin-bottom: 0.25em;
			font-size: 0.62em;
			letter-spacing: 0.14em;
			text-transform: uppercase;
			opacity: 0.55;
		}
		&::after {
			content: '';
			position: absolute;
			left: 22%;
			bottom: -1.05em;
			width: 1.1em;
			height: 1.1em;
			background: #fff;
			border: solid #0d0b0a;
			border-width: 0 0.35vmin 0.35vmin 0;
			transform: skewX(28deg) rotate(38deg) translateY(-0.55em);
		}
		&.shout {
			border-radius: 12% 28% 14% 30% / 30% 14% 28% 12%;
			border-width: 0.5vmin;
			font-family: 'Black Han Sans', 'Inter', sans-serif;
			font-size: clamp(0.85rem, 2.6vmin, 1.5rem);
			box-shadow: 0 0 0 0.5vmin #fff, 0 0 0 0.8vmin #0d0b0a;
		}
	}
	.sfx {
		position: absolute;
		z-index: 3;
		font-family: 'Black Han Sans', 'Playfair Display', sans-serif;
		font-weight: 900;
		line-height: 0.9;
		letter-spacing: -0.02em;
		white-space: nowrap;
		transform-origin: left center;
		-webkit-text-stroke: 0.14em #f6f1e4;
		paint-order: stroke fill;
		text-shadow: 0.06em 0.06em 0 rgba(0, 0, 0, 0.85);
		pointer-events: none;
	}
	.burst {
		position: absolute;
		inset: -50%;
		background: repeating-conic-gradient(#111 0 4deg, #e7c56a 4deg 5.2deg, #111 5.2deg 9deg, #c8302c 9deg 9.6deg);
		mask-image: radial-gradient(circle, transparent 16%, #000 50%);
	}
	h1 {
		position: absolute;
		inset: 0;
		margin: auto;
		height: fit-content;
		text-align: center;
		font: 900 clamp(2.4rem, 13vmin, 9rem) / 1 'Black Han Sans', 'Playfair Display', serif;
		color: #ffe9b0;
		-webkit-text-stroke: 0.08em #111;
		paint-order: stroke fill;
		text-shadow: 0.07em 0.07em 0 #c8302c;
		small {
			display: block;
			margin-top: 0.6em;
			font: 700 0.22em 'Stele Text', 'Noto Sans KR', 'Inter', sans-serif;
			letter-spacing: 0.4em;
			color: #fff;
			-webkit-text-stroke: 0;
			text-shadow: none;
		}
	}
	/* held upright, the page becomes a webtoon strip: one frame under another */
	@media (orientation: portrait) {
		.page {
			width: 96vw;
			height: calc(100vh - 6rem);
			display: flex;
			flex-direction: column;
		}
		.panel {
			flex: 1 1 0;
		}
		.cap,
		.bubble {
			font-size: 0.8rem;
		}
	}
	.next {
		position: absolute;
		right: 4%;
		bottom: 5%;
		margin: 0;
		padding: 0.4em 0.8em;
		background: #fdf3c4;
		color: #111;
		font: 700 clamp(0.7rem, 1.9vmin, 1rem) 'Inter', 'Stele Text', 'Noto Sans KR', sans-serif;
	}
</style>
