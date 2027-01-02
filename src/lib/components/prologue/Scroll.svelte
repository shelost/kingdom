<script lang="ts">
	import { onMount } from 'svelte';
	import { preload, still } from '$lib/prologue/art';
	import { PLATES } from '$lib/prologue/coldOpen';
	import { COAST, EMOTION, EMOTIONS, REALMS, SPEAKER, ramp, type Beat } from '$lib/prologue/script';
	import type { Now } from './Shell.svelte';

	let { now }: { now: Now } = $props();

	let vw = $state(1200);
	let vh = $state(700);
	let canvas: HTMLCanvasElement;

	/** One beat is one stretch of the scroll; neighbours show at the edges. */
	let span = $derived(Math.max(680, vw * 0.84));
	/** The scroll rests on a section, then is drawn on to the next over the last fifth of the beat. */
	let slide = $derived(now.i < now.tl.beats.length - 1 ? ramp(now.k, 0.8, 1) : 0);
	let at = $derived(now.i + slide);
	let near = $derived([now.i - 1, now.i, now.i + 1].filter((j) => j >= 0 && j < now.tl.beats.length));

	const SEAL: Record<string, string> = {
		tigers: '虎', heaven: '天', love: '緣', wanggum: '王儉', invasion: '侵', refugees: '流', goguryeo: '高句麗', silla: '新羅',
		baekje: '百濟', samhan: '三韓', century: '七世紀', generation: '運命', every: '情', heard: '傳', crown: '冠', title: '三韓王儉'
	};

	const nameOf = (id: string) => (now.ko ? SPEAKER[id]?.ko : SPEAKER[id]?.en) ?? id;
	/** How far the wash has spread over section `j`'s painting, as a mask radius. */
	const wash = (j: number) => (j < now.i ? 130 : j > now.i ? 0 : 8 + ramp(now.local, 0.1, 2.2) * 122);
	const shown = (j: number, from: number, len = 0.6) => (j < now.i ? 1 : j > now.i ? 0 : ramp(now.local, from, from + len));
	const tintOf = (b: Beat) => (b.emo ? EMOTION[b.emo].color : b.act === 'fall' ? '#b3261a' : b.id in REALMS ? REALMS[b.id as keyof typeof REALMS].color : '#8a6a3a');

	const coast = COAST.map(([x, y]) => `${x},${y}`).join(' ');

	/** Ink hills behind everything, three washes deep, drifting with the scroll. */
	function paint(): void {
		const g = canvas?.getContext('2d');
		if (!g) return;
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		if (canvas.width !== Math.round(vw * dpr)) {
			canvas.width = Math.round(vw * dpr);
			canvas.height = Math.round(vh * dpr);
		}
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		g.clearRect(0, 0, vw, vh);
		const travel = at * span;
		const beat = now.beat;
		// the sun, or by night the moon, in cinnabar
		g.fillStyle = beat.act === 'fall' ? 'rgba(160,30,20,0.55)' : 'rgba(190,52,32,0.4)';
		g.beginPath();
		g.arc(((vw * 0.78 + travel * 0.06) % (vw + 200)) - 100, vh * 0.2, Math.min(vw, vh) * 0.055, 0, 6.3);
		g.fill();
		const layers = [
			{ f: 0.18, y: 0.5, amp: 0.16, a: 0.13, q: 0.0021, s: 3 },
			{ f: 0.34, y: 0.66, amp: 0.14, a: 0.2, q: 0.0032, s: 11 },
			{ f: 0.6, y: 0.84, amp: 0.1, a: 0.34, q: 0.0049, s: 23 }
		];
		for (const L of layers) {
			const base = vh * L.y;
			const amp = vh * L.amp;
			g.beginPath();
			g.moveTo(0, vh);
			for (let x = 0; x <= vw + 8; x += 8) {
				const w = (x - travel * L.f) * L.q;
				const n = Math.sin(w + L.s) * 0.55 + Math.sin(w * 2.3 + L.s * 2) * 0.28 + Math.sin(w * 5.1 + L.s) * 0.12 + Math.sin(w * 11 + L.s * 3) * 0.05;
				g.lineTo(x, base - Math.max(-0.2, n) * amp);
			}
			g.lineTo(vw, vh);
			const grad = g.createLinearGradient(0, base - amp, 0, base + vh * 0.16);
			grad.addColorStop(0, `rgba(24,19,15,${L.a})`);
			grad.addColorStop(1, 'rgba(24,19,15,0)');
			g.fillStyle = grad;
			g.fill();
		}
		// a few birds, each two strokes of the brush
		g.strokeStyle = 'rgba(24,19,15,0.55)';
		g.lineWidth = 1.6;
		g.lineCap = 'round';
		for (let i = 0; i < 6; i++) {
			const x = ((i * 337 + now.t * (14 + i * 3) + travel * 0.3) % (vw + 100)) - 50;
			const y = vh * (0.14 + ((i * 53) % 17) / 100) + Math.sin(now.t * 1.3 + i) * 6;
			const flap = Math.sin(now.t * 6 + i * 2) * 5;
			g.beginPath();
			g.moveTo(x - 10, y - flap);
			g.quadraticCurveTo(x - 4, y - 3, x, y);
			g.quadraticCurveTo(x + 4, y - 3, x + 10, y - flap);
			g.stroke();
		}
	}

	$effect(() => {
		void now.t;
		void vw;
		void vh;
		paint();
	});

	onMount(() => preload([...Object.values(PLATES), ...EMOTIONS.flatMap((e) => e.stills.slice(0, 2))]));
</script>

<div class="scroll" bind:clientWidth={vw} bind:clientHeight={vh}>
	<canvas bind:this={canvas}></canvas>
	<div class="mood" style:background={tintOf(now.beat)} style:opacity={now.beat.act === 'fall' ? 0.22 : now.beat.emo ? 0.1 : 0.04}></div>

	{#each near as j (j)}
		{@const beat = now.tl.beats[j]}
		{@const e = beat.emo ? EMOTION[beat.emo] : null}
		<section style:width="{span}px" style:left="{vw / 2 + (at - j) * span - span / 2}px" style:--c={tintOf(beat)}>
			{#if e}
				<figure class="leaf dark main" style:--r="{wash(j)}%">
					<img src={still(e.stills[0])} alt="" style:transform="scale({1.04 + (j === now.i ? now.k : 1) * 0.06})" />
				</figure>
				<figure class="leaf dark side" style:opacity={shown(j, 2.4)} style:transform="rotate(2deg) translateY({(1 - shown(j, 2.4)) * 20}px)">
					<img src={still(e.stills[1])} alt="" />
				</figure>
				<div class="notes">
					<h2 style:opacity={shown(j, 0, 0.4)}>{e.ko}<small>{e.en}</small></h2>
					<span class="seal" style:opacity={shown(j, 0.5, 0.2)} style:transform="rotate(-4deg) scale({2 - shown(j, 0.5, 0.25)})">{e.hanja}</span>
					<p class="who" style:opacity={shown(j, 0.7)}><b>{now.ko ? e.name.ko : e.name.en}</b>{now.ko ? e.tone.ko : e.tone.en}</p>
					<p class="rec" style:opacity={shown(j, 1.3)}><i>{now.ko ? '기록' : 'The record'}</i>{now.ko ? e.history.ko : e.history.en}</p>
					<p class="rec" style:opacity={shown(j, 3.6)}><i>{now.ko ? '전설' : 'The legend'}</i>{now.ko ? e.myth.ko : e.myth.en}</p>
					<blockquote style:opacity={shown(j, 4.8)}>“{now.ko ? e.lines[0].ko : e.lines[0].en}”<cite>{nameOf(e.lines[0].who)}</cite></blockquote>
				</div>
			{:else if beat.id === 'title'}
				<h1 style:opacity={shown(j, 0.2, 1.2)} style:clip-path="inset(0 {(1 - shown(j, 0.2, 1.6)) * 100}% 0 0)">삼한왕검</h1>
				<p class="sub" style:opacity={shown(j, 1.6)}>The King for All</p>
				<span class="seal big" style:opacity={shown(j, 2.2, 0.2)} style:transform="rotate(3deg) scale({2 - shown(j, 2.2, 0.25)})">{SEAL.title}</span>
			{:else}
				{#if beat.id === 'samhan'}
					<figure class="leaf map" style:--r="{wash(j)}%">
						<svg viewBox="0 0 70 100" aria-hidden="true">
							<polygon points={coast} fill="rgba(24,19,15,0.08)" stroke="#18130f" stroke-width="0.5" />
							{#each Object.values(REALMS) as R, n (R.en)}
								<polygon points={R.shape.map((p) => p.join(',')).join(' ')} fill={R.color} opacity={0.5 * shown(j, 0.6 + n * 0.7)} />
								<text x={R.capital[0]} y={R.capital[1]} opacity={shown(j, 0.9 + n * 0.7)}>{R.ko}</text>
							{/each}
						</svg>
					</figure>
				{:else}
					<figure class="leaf main wide" style:--r="{wash(j)}%">
						<img src={still(PLATES[beat.id] ?? 'prologue-generation')} alt="" style:transform="scale({1.04 + (j === now.i ? now.k : 1) * 0.06})" />
					</figure>
				{/if}
				<p class="column" style:clip-path="inset(0 0 {(1 - shown(j, 0.4, 2.4)) * 100}% 0)">{beat.ko}</p>
				{#if !now.ko}<p class="en" style:opacity={shown(j, 0.5)}>{beat.en}</p>{/if}
				<span class="seal" style:opacity={shown(j, 2.6, 0.2)} style:transform="rotate(-3deg) scale({2 - shown(j, 2.6, 0.25)})">{SEAL[beat.id] ?? '印'}</span>
			{/if}
		</section>
	{/each}

	<div class="rod left"></div>
	<div class="rod right"></div>
</div>

<style lang="scss">
	.scroll {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .27 0 0 0 0 .16 0 0 0 .22 0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)'/%3E%3C/svg%3E"),
			linear-gradient(#efe4cb, #e6d8b9);
		color: #18130f;
		font-family: 'Newsreader', 'Stele Text', 'Noto Serif KR', serif;
	}
	canvas,
	.mood {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.mood {
		mix-blend-mode: multiply;
		transition: opacity 1.2s;
		pointer-events: none;
	}
	section {
		position: absolute;
		top: 0;
		bottom: 3rem;
	}
	.leaf {
		position: absolute;
		margin: 0;
		overflow: hidden;
		padding: 0.5vmin;
		background: #f7f0de;
		box-shadow:
			0 0 0 1px rgba(24, 19, 15, 0.5),
			0 0 0 0.9vmin #c9b78e,
			0 0 0 1vmin rgba(24, 19, 15, 0.4),
			0 2vmin 4vmin -1vmin rgba(40, 25, 5, 0.45);
		img {
			width: 100%;
			height: 100%;
			object-fit: cover;
			display: block;
			filter: sepia(0.18) contrast(1.04);
			/* the picture soaks into the paper from the middle outward */
			mask-image: radial-gradient(ellipse at 50% 55%, #000 calc(var(--r) - 26%), transparent var(--r));
		}
		&.dark {
			background: #18130f;
			box-shadow:
				0 0 0 1px rgba(24, 19, 15, 0.7),
				0 0 0 0.9vmin var(--c),
				0 0 0 1vmin rgba(24, 19, 15, 0.5),
				0 2vmin 4vmin -1vmin rgba(40, 25, 5, 0.5);
		}
		&.main {
			left: 5%;
			top: 16%;
			width: 56%;
			aspect-ratio: 2 / 1;
		}
		&.wide {
			left: 8%;
			top: 15%;
			width: 66%;
		}
		&.side {
			left: 38%;
			top: calc(16% + 56% * 0.36);
			top: 58%;
			width: 27%;
			aspect-ratio: 2 / 1;
		}
		&.map {
			left: 22%;
			top: 8%;
			height: 78%;
			aspect-ratio: 70 / 100;
			background: transparent;
			box-shadow: none;
			mask-image: radial-gradient(ellipse at 50% 55%, #000 calc(var(--r) - 26%), transparent var(--r));
			svg {
				width: 100%;
				height: 100%;
			}
			text {
				font: 900 5px 'Stele Text', 'Noto Serif KR', serif;
				text-anchor: middle;
				fill: #18130f;
			}
		}
	}
	.column {
		position: absolute;
		right: 7%;
		top: 9%;
		bottom: 12%;
		margin: 0;
		writing-mode: vertical-rl;
		font: 400 clamp(1.5rem, 4.6vmin, 2.9rem) / 1.25 'Nanum Brush Script', 'Stele Text', 'Noto Serif KR', serif;
		letter-spacing: 0.04em;
		max-width: 22%;
	}
	.en {
		position: absolute;
		left: 8%;
		width: 62%;
		bottom: 9%;
		margin: 0;
		font: italic 500 clamp(1rem, 2.5vmin, 1.5rem) / 1.35 'Newsreader', serif;
		text-wrap: balance;
	}
	.seal {
		position: absolute;
		right: 3.5%;
		bottom: 13%;
		padding: 0.3em 0.22em;
		writing-mode: vertical-rl;
		background: #b3261a;
		color: #f6ead0;
		font: 400 clamp(0.9rem, 2.6vmin, 1.6rem) / 1 'Stele Text', 'Yuji Boku', 'Noto Serif KR', serif;
		border-radius: 3px;
		mix-blend-mode: multiply;
		box-shadow: inset 0 0 0 2px #b3261a, inset 0 0 0 3px rgba(246, 234, 208, 0.7);
	}
	.notes {
		position: absolute;
		left: 65%;
		right: 4%;
		top: 9%;
		display: grid;
		gap: 0.75rem;
		h2 {
			margin: 0;
			font: 400 clamp(3rem, 12vmin, 7rem) / 0.9 'Nanum Brush Script', serif;
			small {
				display: block;
				margin-top: 0.3em;
				font: 600 0.13em/1 'Inter', sans-serif;
				letter-spacing: 0.3em;
				text-transform: uppercase;
				opacity: 0.6;
			}
		}
		.seal {
			position: absolute;
			right: 0;
			top: 0;
			bottom: auto;
			background: var(--c);
			box-shadow: inset 0 0 0 2px var(--c), inset 0 0 0 3px rgba(246, 234, 208, 0.7);
			font-size: clamp(1.4rem, 5vmin, 2.8rem);
		}
		p,
		blockquote {
			margin: 0;
			font-size: clamp(0.8rem, 2vmin, 1.05rem);
			line-height: 1.4;
		}
		.who b {
			display: block;
			font-size: 1.2em;
		}
		.who {
			font-style: italic;
		}
		.rec i {
			display: block;
			font: 600 0.62rem/1.6 'Inter', sans-serif;
			letter-spacing: 0.2em;
			text-transform: uppercase;
			color: var(--c);
			filter: brightness(0.75);
		}
		blockquote {
			padding-top: 0.6rem;
			border-top: 1px solid rgba(24, 19, 15, 0.35);
			font-style: italic;
			font-size: clamp(0.9rem, 2.3vmin, 1.25rem);
			cite {
				display: block;
				margin-top: 0.3em;
				font: 600 0.62rem/1 'Inter', sans-serif;
				letter-spacing: 0.2em;
				text-transform: uppercase;
			}
		}
	}
	h1 {
		position: absolute;
		left: 0;
		right: 0;
		top: 22%;
		margin: 0;
		text-align: center;
		font: 400 clamp(5rem, 30vmin, 17rem) / 1 'Nanum Brush Script', serif;
	}
	.sub {
		position: absolute;
		left: 0;
		right: 0;
		top: 66%;
		margin: 0;
		text-align: center;
		font: 600 clamp(0.8rem, 2.4vmin, 1.3rem) / 1 'Inter', sans-serif;
		letter-spacing: 0.6em;
		text-transform: uppercase;
	}
	.seal.big {
		right: 16%;
		top: 20%;
		bottom: auto;
		font-size: clamp(1.2rem, 4vmin, 2.4rem);
	}
	.rod {
		position: absolute;
		top: 0;
		bottom: 0;
		width: clamp(14px, 2.6vw, 34px);
		background: linear-gradient(90deg, #2a1a0e, #7a5230 35%, #a67848 50%, #5a3a1e 75%, #20130a);
		box-shadow: 0 0 30px 10px rgba(40, 25, 5, 0.35);
		&.left {
			left: 0;
		}
		&.right {
			right: 0;
		}
	}
	@media (max-width: 720px) {
		.leaf.main,
		.leaf.wide {
			left: 5%;
			width: 72%;
			top: 12%;
		}
		.leaf.side {
			display: none;
		}
		.notes {
			left: 6%;
			right: 6%;
			top: 46%;
			h2 {
				font-size: 3rem;
			}
			.rec:nth-of-type(3) {
				display: none;
			}
		}
	}
</style>
