<script lang="ts">
	/**
	 * One small looping drawing per ring of the seven (see `SevenParts.svelte`). Each shows the
	 * ring doing the thing the word means: the seed keeping a heart's beat and putting out root
	 * and shoot, the soul trying to split and snapping whole, the breath going out and coming
	 * back, the body lent to the ground, the flow running along its grain, a dream passing to
	 * the next head after the dreamer has faded, and a friend walking into the circle.
	 */
	import type { SevenPart } from '$lib/sevenParts';

	let { id }: { id: SevenPart['id'] } = $props();
</script>

<svg viewBox="0 0 240 150" class="scene {id}" aria-hidden="true">
	{#if id === 'seed'}
		<path class="heart" d="M120 118 C66 84 76 36 104 36 C114 36 120 44 120 49 C120 44 126 36 136 36 C164 36 174 84 120 118Z" />
		<g class="grow">
			<path class="shoot" pathLength="100" d="M120 70 C120 52 130 40 148 34" />
			<path class="leaf" pathLength="100" d="M148 34 C142 28 150 22 158 26 C158 32 154 36 148 34Z" />
			<path class="root" pathLength="100" d="M120 80 C120 94 110 102 102 112 M120 88 C124 100 134 106 142 116" />
		</g>
		<ellipse class="kernel" cx="120" cy="75" rx="5" ry="8" />
	{:else if id === 'soul'}
		<circle class="halo" cx="120" cy="75" r="46" />
		<path class="half l" d="M120 41 A34 34 0 0 0 120 109 Z" />
		<path class="half r" d="M120 41 A34 34 0 0 1 120 109 Z" />
		<line class="seam" x1="120" y1="38" x2="120" y2="112" />
	{:else if id === 'breath'}
		<circle class="ripple r1" cx="120" cy="75" r="26" />
		<circle class="ripple r2" cx="120" cy="75" r="26" />
		<circle class="ripple r3" cx="120" cy="75" r="26" />
		<circle class="lung" cx="120" cy="75" r="26" />
		<path class="air" pathLength="100" d="M152 75 q9 -9 18 0 t18 0 t18 0 t18 0" />
		<circle class="spark" cx="120" cy="75" r="4" />
	{:else if id === 'body'}
		<g class="figure">
			<circle cx="120" cy="30" r="11" />
			<path d="M104 48 Q120 43 136 48 L132 92 Q120 97 108 92Z" />
			<path d="M104 50 L90 84 M136 50 L150 84" />
			<path d="M112 94 L110 126 M128 94 L130 126" />
		</g>
		<path class="mound" d="M40 130 Q120 112 200 130Z" />
		<line class="ground" x1="30" y1="130" x2="210" y2="130" />
		{#each [0, 1, 2, 3, 4, 5, 6] as n (n)}
			<circle class="grain" style="--n: {n}; --x: {96 + n * 8}px" cx={96 + n * 8} cy="64" r="1.8" />
		{/each}
	{:else if id === 'flow'}
		<path class="line a" d="M16 40 q15 -16 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" />
		<path class="line b" d="M16 76 q20 -26 40 0 t40 0 t40 0 t40 0 t40 0" />
		<path class="line c" d="M16 112 q10 -7 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" />
		<circle class="rider a" r="4" />
		<circle class="rider b" r="4" />
		<circle class="rider c" r="4" />
		<text class="tag" x="18" y="22">물결</text>
		<text class="tag" x="18" y="58">나뭇결</text>
		<text class="tag" x="18" y="94">살결</text>
	{:else if id === 'dream'}
		<g class="sleeper">
			<circle cx="46" cy="104" r="14" />
			<path d="M38 104 q4 4 8 0 M50 104 q4 4 8 0" />
			<path d="M30 124 q16 -10 32 0" />
		</g>
		<g class="heir">
			<circle cx="196" cy="104" r="11" />
			<path d="M182 124 q14 -9 28 0" />
			<circle class="lit" cx="196" cy="104" r="5" />
		</g>
		<path class="trail" d="M52 84 C72 16 156 16 190 90" />
		<circle class="bubble b1" r="5" />
		<circle class="bubble b2" r="4" />
		<circle class="bubble b3" r="3" />
	{:else}
		<g class="walker w1">
			<circle cx="40" cy="60" r="9" />
			<path d="M40 70 L40 104 M40 80 L56 92 M40 104 L32 128 M40 104 L48 128" />
		</g>
		<g class="walker w2">
			<circle cx="200" cy="60" r="9" />
			<path d="M200 70 L200 104 M200 80 L184 92 M200 104 L192 128 M200 104 L208 128" />
		</g>
		<path class="hands" pathLength="100" d="M92 92 L148 92" />
		<ellipse class="around" cx="120" cy="82" rx="78" ry="58" />
	{/if}
</svg>

<style lang="scss">
	.scene {
		--ink: var(--accent, var(--gold, #c8962e));
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}

	.scene :global(*) {
		fill: none;
		stroke: var(--ink);
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.scene :global(text) {
		fill: var(--ink);
		stroke: none;
		font-family: var(--serif);
		font-size: 9px;
		opacity: 0.8;
	}

	/* ------------------------------------------------------------ seed */
	.heart {
		transform-origin: 120px 76px;
		animation: beat 2.4s ease-in-out infinite;
	}

	.kernel {
		fill: var(--ink);
		stroke: none;
		transform-origin: 120px 75px;
		animation: beat 2.4s ease-in-out infinite;
	}

	.shoot,
	.root,
	.leaf {
		stroke-dasharray: 100;
		stroke-dashoffset: 100;
		animation: sprout 7.2s ease-in-out infinite;
	}

	.root {
		animation-delay: 0.2s;
	}

	.leaf {
		animation-delay: 0.9s;
		fill: color-mix(in srgb, var(--ink) 28%, transparent);
	}

	@keyframes beat {
		0%,
		100% {
			scale: 1;
		}
		12% {
			scale: 1.07;
		}
		22% {
			scale: 1;
		}
		34% {
			scale: 1.05;
		}
		44% {
			scale: 1;
		}
	}

	@keyframes sprout {
		0%,
		8% {
			stroke-dashoffset: 100;
		}
		45%,
		85% {
			stroke-dashoffset: 0;
		}
		100% {
			stroke-dashoffset: 100;
		}
	}

	/* ------------------------------------------------------------ soul */
	.halo {
		stroke-width: 0.8;
		opacity: 0.35;
		animation: glow 5s ease-in-out infinite;
	}

	.half {
		fill: color-mix(in srgb, var(--ink) 22%, transparent);
	}

	.half.l {
		animation: pull-l 5s infinite;
	}

	.half.r {
		animation: pull-r 5s infinite;
	}

	.seam {
		stroke-dasharray: 3 4;
		opacity: 0;
		animation: seam 5s infinite;
	}

	@keyframes pull-l {
		0%,
		12% {
			translate: 0;
			animation-timing-function: ease-out;
		}
		38%,
		48% {
			translate: -22px;
			animation-timing-function: cubic-bezier(0.3, 1.9, 0.5, 1);
		}
		62%,
		100% {
			translate: 0;
		}
	}

	@keyframes pull-r {
		0%,
		12% {
			translate: 0;
			animation-timing-function: ease-out;
		}
		38%,
		48% {
			translate: 22px;
			animation-timing-function: cubic-bezier(0.3, 1.9, 0.5, 1);
		}
		62%,
		100% {
			translate: 0;
		}
	}

	@keyframes seam {
		0%,
		30% {
			opacity: 0;
		}
		42%,
		50% {
			opacity: 0.7;
		}
		60%,
		100% {
			opacity: 0;
		}
	}

	@keyframes glow {
		0%,
		55% {
			opacity: 0.25;
			scale: 1;
		}
		64% {
			opacity: 0.9;
			scale: 1.08;
		}
		100% {
			opacity: 0.25;
			scale: 1;
		}
	}

	.halo {
		transform-origin: 120px 75px;
	}

	/* ------------------------------------------------------------ breath */
	.lung {
		fill: color-mix(in srgb, var(--ink) 14%, transparent);
		transform-origin: 120px 75px;
		animation: breathe 5s ease-in-out infinite;
	}

	.ripple {
		stroke-width: 0.9;
		opacity: 0;
		transform-origin: 120px 75px;
		animation: ripple 5s ease-out infinite;
	}

	.r2 {
		animation-delay: 0.7s;
	}

	.r3 {
		animation-delay: 1.4s;
	}

	.air {
		stroke-dasharray: 100;
		stroke-dashoffset: 100;
		animation: exhale 5s ease-in-out infinite;
	}

	.spark {
		fill: var(--ink);
		stroke: none;
		transform-origin: 120px 75px;
		animation: breathe 5s ease-in-out infinite;
	}

	@keyframes breathe {
		0%,
		100% {
			scale: 0.8;
		}
		45% {
			scale: 1.28;
		}
	}

	@keyframes ripple {
		0%,
		40% {
			scale: 1;
			opacity: 0;
		}
		50% {
			opacity: 0.6;
		}
		100% {
			scale: 2.5;
			opacity: 0;
		}
	}

	@keyframes exhale {
		0%,
		42% {
			stroke-dashoffset: 100;
			opacity: 0;
		}
		60%,
		75% {
			stroke-dashoffset: 0;
			opacity: 0.9;
		}
		100% {
			stroke-dashoffset: -100;
			opacity: 0;
		}
	}

	/* ------------------------------------------------------------ body */
	.figure {
		fill-opacity: 0;
		animation: lend 7s ease-in-out infinite;
	}

	.figure :global(circle),
	.figure :global(path) {
		fill: color-mix(in srgb, var(--ink) 14%, transparent);
	}

	.ground {
		opacity: 0.8;
	}

	.mound {
		fill: color-mix(in srgb, var(--ink) 18%, transparent);
		transform-origin: 120px 130px;
		animation: mound 7s ease-in-out infinite;
	}

	.grain {
		fill: var(--ink);
		stroke: none;
		opacity: 0;
		animation: fall 7s ease-in infinite;
		animation-delay: calc(var(--n) * 0.12s);
	}

	@keyframes lend {
		0%,
		30% {
			opacity: 1;
		}
		55%,
		72% {
			opacity: 0.08;
		}
		92%,
		100% {
			opacity: 1;
		}
	}

	@keyframes mound {
		0%,
		30% {
			scale: 1 0.6;
		}
		60%,
		72% {
			scale: 1 1.9;
		}
		100% {
			scale: 1 0.6;
		}
	}

	@keyframes fall {
		0%,
		30% {
			opacity: 0;
			translate: 0 0;
		}
		38% {
			opacity: 0.9;
		}
		58% {
			opacity: 0.9;
			translate: 0 62px;
		}
		62%,
		100% {
			opacity: 0;
			translate: 0 62px;
		}
	}

	/* ------------------------------------------------------------ flow */
	.line {
		stroke-dasharray: 6 5;
		stroke-width: 1.3;
		opacity: 0.8;
		animation: run 3s linear infinite;
	}

	.line.b {
		animation-duration: 4s;
	}

	.line.c {
		animation-duration: 5s;
	}

	.rider {
		fill: var(--ink);
		stroke: none;
		offset-rotate: 0deg;
		animation: ride 6s ease-in-out infinite;
	}

	.rider.a {
		offset-path: path('M16 40 q15 -16 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0');
	}

	.rider.b {
		offset-path: path('M16 76 q20 -26 40 0 t40 0 t40 0 t40 0 t40 0');
		animation-duration: 8s;
	}

	.rider.c {
		offset-path: path('M16 112 q10 -7 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0');
		animation-duration: 10s;
	}

	@keyframes run {
		to {
			stroke-dashoffset: -44;
		}
	}

	@keyframes ride {
		0% {
			offset-distance: 0%;
		}
		100% {
			offset-distance: 100%;
		}
	}

	/* ------------------------------------------------------------ dream */
	.sleeper {
		animation: fade-out 9s ease-in-out infinite;
	}

	.trail {
		stroke-dasharray: 2 5;
		opacity: 0.35;
	}

	.bubble {
		fill: color-mix(in srgb, var(--ink) 22%, transparent);
		offset-path: path('M52 84 C72 16 156 16 190 90');
		offset-rotate: 0deg;
		animation: drift 9s ease-in-out infinite;
	}

	.b2 {
		animation-delay: 0.7s;
	}

	.b3 {
		animation-delay: 1.4s;
	}

	.lit {
		fill: var(--ink);
		stroke: none;
		opacity: 0;
		animation: wake 9s ease-in infinite;
	}

	.heir {
		opacity: 0.9;
	}

	@keyframes drift {
		0% {
			offset-distance: 0%;
			opacity: 0;
		}
		10% {
			opacity: 1;
		}
		62%,
		100% {
			offset-distance: 100%;
			opacity: 0;
		}
	}

	@keyframes fade-out {
		0%,
		20% {
			opacity: 1;
		}
		70%,
		90% {
			opacity: 0.18;
		}
		100% {
			opacity: 1;
		}
	}

	@keyframes wake {
		0%,
		58% {
			opacity: 0;
		}
		70%,
		90% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}

	/* ------------------------------------------------------------ friend */
	.walker.w1 {
		animation: come-l 7s ease-in-out infinite;
	}

	.walker.w2 {
		animation: come-r 7s ease-in-out infinite;
	}

	.hands {
		stroke-dasharray: 100;
		stroke-dashoffset: 100;
		animation: join 7s ease-in-out infinite;
	}

	.around {
		stroke-width: 1;
		stroke-dasharray: 4 5;
		opacity: 0;
		transform-origin: 120px 82px;
		animation: around 7s ease-in-out infinite;
	}

	@keyframes come-l {
		0%,
		12% {
			translate: 0;
		}
		50%,
		85% {
			translate: 56px;
		}
		100% {
			translate: 0;
		}
	}

	@keyframes come-r {
		0%,
		12% {
			translate: 0;
		}
		50%,
		85% {
			translate: -56px;
		}
		100% {
			translate: 0;
		}
	}

	@keyframes join {
		0%,
		46% {
			stroke-dashoffset: 100;
		}
		62%,
		85% {
			stroke-dashoffset: 0;
		}
		100% {
			stroke-dashoffset: 100;
		}
	}

	@keyframes around {
		0%,
		55% {
			opacity: 0;
			scale: 0.6;
		}
		72%,
		88% {
			opacity: 0.8;
			scale: 1;
		}
		100% {
			opacity: 0;
			scale: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scene :global(*) {
			animation: none !important;
		}

		.shoot,
		.root,
		.leaf,
		.air,
		.hands {
			stroke-dashoffset: 0;
		}

		.around,
		.lit {
			opacity: 0.8;
		}

		.rider,
		.bubble {
			offset-distance: 50%;
			opacity: 1;
		}
	}
</style>
