<script lang="ts">
	/**
	 * The seven parts of a person (사람의 일곱): 씨 seed, 얼 soul, 숨 breath, 몸 body, 결 flow,
	 * 꿈 dream, 벗 friend. A plain line figure with each part marked where it lives: the soul in
	 * the head, the dream above it, the breath at the throat, the body as the whole outline, the
	 * flow as grain down the side, the seed low in the belly and the friend as a second figure
	 * standing at the hand. Heewon's own scheme (CANON, 2026-12-19); see
	 * `docs/brain/world/seven-parts-of-a-person.md`.
	 */
	import type { DiagramProps } from './registry';
	import ChartLabel from './ChartLabel.svelte';

	let { step = 'full', active = false }: DiagramProps = $props();

	/** Label side, anchor on the figure, label position. Order is Heewon's: 씨 얼 숨 몸 결 꿈 벗. */
	const PARTS = [
		{ ko: '씨', en: 'Ssi · seed', ax: 180, ay: 150, lx: 64, ly: 156, d: 900 },
		{ ko: '얼', en: 'Ǒl · soul', ax: 180, ay: 56, lx: 64, ly: 44, d: 300 },
		{ ko: '숨', en: 'Sūm · breath', ax: 180, ay: 92, lx: 64, ly: 100, d: 500 },
		{ ko: '몸', en: 'Mōm · body', ax: 212, ay: 122, lx: 296, ly: 112, d: 700 },
		{ ko: '결', en: 'Gyul · flow', ax: 132, ay: 196, lx: 64, ly: 214, d: 1100 },
		{ ko: '꿈', en: 'Kūm · dream', ax: 214, ay: 30, lx: 296, ly: 40, d: 400 },
		{ ko: '벗', en: 'Bǔt · friend', ax: 276, ay: 232, lx: 300, ly: 288, d: 1300 }
	];
</script>

<svg
	viewBox="0 0 360 312"
	class="dg"
	class:play={active}
	data-step={step}
	role="img"
	aria-label="A person drawn as a line figure with seven parts marked: seed in the belly, soul in the head, breath at the throat, body as the outline, flow as grain down the side, dream above the head, and a friend standing at the hand"
>
	<!-- the body: the outline is the part you can see -->
	<g class="body" style="--d: 0">
		<circle cx="180" cy="56" r="19" />
		<path d="M172 74 L172 82 M188 74 L188 82" />
		<path d="M148 88 Q180 80 212 88 L206 160 Q180 168 154 160 Z" />
		<path d="M148 90 L128 150 M212 90 L236 150" />
		<path d="M160 164 L154 250 M200 164 L206 250" />
	</g>

	<!-- flow (결): the grain that runs down a person, as in wood and water -->
	<g class="flow" style="--d: 1000">
		<path d="M134 176 q-6 8 0 16 t0 16 t0 16" />
		<path d="M140 180 q-6 8 0 16 t0 16" />
		<path d="M128 174 q-6 8 0 16 t0 16 t0 16 t0 12" />
	</g>

	<!-- soul (얼): a small light in the head -->
	<g class="soul" style="--d: 200">
		<circle class="halo" cx="180" cy="56" r="11" />
		<circle cx="180" cy="56" r="4.5" />
	</g>

	<!-- dream (꿈): a loose trail of small rings rising from the head -->
	<g class="dream" style="--d: 300">
		<circle cx="200" cy="32" r="2" />
		<circle cx="208" cy="26" r="3" />
		<circle cx="219" cy="20" r="5" />
	</g>

	<!-- breath (숨): two small arcs at the throat -->
	<g class="breath" style="--d: 400">
		<path d="M172 94 q8 6 16 0" />
		<path d="M168 100 q12 9 24 0" />
	</g>

	<!-- seed (씨): a small seed low in the belly -->
	<g class="seed" style="--d: 800">
		<ellipse cx="180" cy="150" rx="4" ry="6" />
		<path d="M180 144 q3 -5 7 -6" />
	</g>

	<!-- friend (벗): a second, smaller figure, hand to hand -->
	<g class="friend" style="--d: 1200">
		<circle cx="276" cy="176" r="11" />
		<path d="M262 192 Q276 188 290 192 L287 232 Q276 236 265 232 Z" />
		<path d="M264 194 L240 152 M288 194 L296 224" />
		<path d="M268 234 L266 268 M284 234 L286 268" />
	</g>
	<path class="join" style="--d: 1250" d="M236 150 L240 152" />

	{#each PARTS as p (p.ko)}
		<g class="mark" style="--d: {p.d}">
			<line
				class="lead"
				x1={p.ax}
				y1={p.ay}
				x2={p.lx < 180 ? p.lx + 30 : p.lx - 30}
				y2={p.ly}
			/>
			<ChartLabel x={p.lx} y={p.ly} ko={p.ko} en={p.en} w={64} size="md" />
		</g>
	{/each}

	<text class="foot" style="--d: 1500" x="180" y="306">사람의 일곱 · the seven of a person</text>
</svg>

<style lang="scss">
	.dg {
		--accent: var(--gold, #c8962e);
		font-family: var(--serif);
	}

	.body path,
	.body circle,
	.friend path,
	.friend circle,
	.flow path,
	.breath path,
	.dream circle,
	.seed path,
	.join {
		fill: none;
		stroke: var(--accent);
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.friend path,
	.friend circle {
		opacity: 0.8;
	}

	.flow path,
	.breath path {
		stroke-width: 1.1;
		opacity: 0.85;
	}

	.dream circle {
		stroke-width: 1;
	}

	.soul circle {
		fill: var(--accent);
		stroke: none;
	}

	.soul .halo {
		fill: none;
		stroke: var(--accent);
		stroke-width: 0.8;
		opacity: 0.55;
	}

	.seed ellipse {
		fill: var(--accent);
		stroke: none;
	}

	.lead {
		stroke: var(--accent);
		stroke-width: 0.6;
		stroke-dasharray: 2 2;
		opacity: 0.7;
	}

	.body,
	.flow,
	.soul,
	.dream,
	.breath,
	.seed,
	.friend,
	.join,
	.mark,
	.foot {
		opacity: 0;
		transition: opacity 600ms var(--ease, ease);
		transition-delay: calc(var(--d) * 1ms);
	}

	.play .body,
	.play .flow,
	.play .soul,
	.play .dream,
	.play .breath,
	.play .seed,
	.play .friend,
	.play .join,
	.play .mark,
	.play .foot {
		opacity: 1;
	}

	.foot {
		font-size: 7.5px;
		letter-spacing: 0.06em;
		fill: var(--accent);
		text-anchor: middle;
	}

	@media (prefers-reduced-motion: reduce) {
		.dg,
		.dg * {
			transition: none !important;
			animation: none !important;
		}
	}
</style>
