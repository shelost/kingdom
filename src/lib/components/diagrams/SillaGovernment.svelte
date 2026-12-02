<script lang="ts">
	/**
	 * Silla in 632. The queen and the Harmony Council sit beside each other.
	 * Four royal rooms hang from the queen as patron. None of them reports
	 * to the Council, and none of them reports to the others.
	 * The chain under a Premier is 651, and it is not drawn.
	 */
	import type { DiagramProps } from './registry';
	import ChartLabel from './ChartLabel.svelte';
	import KitStage from './three/KitStage.svelte';

	let { active = false, flat = false }: DiagramProps = $props();

	const rooms = [
		{
			x: 28,
			ko: '품주',
			en: 'Revenue',
			kids: [
				{ ko: '품', en: 'Stipends' },
				{ ko: '곡', en: 'Granaries' }
			],
			note: 'one room · under the throne only'
		},
		{
			x: 222,
			ko: '병부',
			en: 'War',
			kids: [
				{ ko: '령', en: 'Minister' },
				{ ko: '명부', en: 'The rolls' }
			],
			note: 'a general, for one war'
		},
		{
			x: 416,
			ko: '승관',
			en: 'Monastic',
			kids: [
				{ ko: '국통', en: 'Patriarch' },
				{ ko: '승', en: 'Ranked monks' }
			],
			note: 'the huts stay outside'
		},
		{
			x: 610,
			ko: '화랑',
			en: 'Hwarang',
			kids: [
				{ ko: '국선', en: 'Marshal' },
				{ ko: '낭도', en: 'Disciples' }
			],
			note: 'a pledge, not a battalion'
		}
	] as const;

	const RAIL = 156;
	const ROOM_Y = 178;
	const ROOM_W = 168;
</script>

<KitStage id="silla-government" {active} {flat} aspect={800 / 480}>
	{#snippet fallback()}
		<svg
			viewBox="0 0 800 480"
			class="dg"
			class:play={active}
			role="img"
			aria-label="Silla in 632. The Harmony Council crowns the queen and does not command her vote. Revenue, War, the Monastic Office, and the Hwarang each answer to the throne, and none of them answers to the others."
		>
			<g class="node council" style="--d: 0">
				<rect x="24" y="18" width="300" height="96" rx="8" />
				<ChartLabel x={174} y={40} ko="화백" en="Harmony Council" w={150} size="lg" />
				<ChartLabel x={100} y={86} ko="상대등" en="Chair" w={72} size="sm" />
				<ChartLabel x={230} y={86} ko="대등" en="Peers · one veto" w={118} size="sm" />
			</g>

			<path class="tie" style="--d: 80" d="M 324 66 H 430" pathLength="100" />
			<text class="tie-label" style="--d: 120" x="377" y="56">crowns her</text>
			<text class="tie-label dim" style="--d: 140" x="377" y="84">the vote stays theirs</text>

			<g class="node queen" style="--d: 40">
				<rect x="430" y="18" width="346" height="96" rx="8" />
				<ChartLabel x={603} y={48} ko="성골" en="Queen · 632" w={130} size="lg" />
				<text class="queen-note" x="603" y="92">patron of the four rooms · not their minister</text>
			</g>

			<path class="spine" style="--d: 200" d="M 603 114 V {RAIL}" pathLength="100" />
			<path class="rail" style="--d: 260" d="M 112 {RAIL} H 694" pathLength="100" />
			<text class="rail-label" style="--d: 300" x="360" y="148">not under the Council · not under each other</text>

			{#each rooms as room, i (room.ko)}
				{@const cx = room.x + ROOM_W / 2}
				<g class="node room" style="--d: {340 + i * 80}">
					<path class="link" style="--d: {320 + i * 80}" d="M {cx} {RAIL} V {ROOM_Y}" pathLength="100" />
					<rect x={room.x} y={ROOM_Y} width={ROOM_W} height="228" rx="8" />
					<ChartLabel x={cx} y={ROOM_Y + 28} ko={room.ko} en={room.en} w={120} />
					{#each room.kids as kid, k (kid.ko)}
						<ChartLabel
							x={cx}
							y={ROOM_Y + 78 + k * 48}
							ko={kid.ko}
							en={kid.en}
							w={120}
							size="sm"
						/>
					{/each}
					<text class="note" x={cx} y={ROOM_Y + 200}>{room.note}</text>
				</g>
			{/each}

			<text class="foot" style="--d: 900" x="400" y="440">
				651 renames 품주 to 집사부 and hangs 병부 under a Premier. Not this year.
			</text>
			<text class="foot dim" style="--d: 960" x="400" y="462">
				Bone rank decides who may sit. It is not an office.
			</text>
		</svg>
	{/snippet}
</KitStage>

<style lang="scss">
	.dg {
		--accent: #4d8eff;
		--silla: #4d8eff;
		--gold: #e8c36a;
		font-family: var(--serif);
	}

	.node,
	.foot,
	.tie-label,
	.rail-label,
	.queen-note,
	.note {
		opacity: 0;
		transform: translateY(6px);
		transition:
			opacity 600ms var(--ease) calc(var(--d) * 1ms),
			transform 650ms var(--ease) calc(var(--d) * 1ms);
	}

	.play .node,
	.play .foot,
	.play .tie-label,
	.play .rail-label,
	.play .queen-note,
	.play .note {
		opacity: 1;
		transform: translateY(0);
	}

	.council rect {
		fill: color-mix(in srgb, var(--silla) 72%, #1a140c);
		stroke: var(--node-stroke);
		stroke-width: var(--stroke-w);
	}

	.queen rect {
		fill: var(--gold);
		stroke: var(--node-stroke);
		stroke-width: var(--stroke-w);
	}

	.room rect {
		fill: var(--silla);
		stroke: var(--node-stroke);
		stroke-width: var(--stroke-w);
	}

	.spine,
	.rail,
	.link,
	.tie {
		fill: none;
		stroke: var(--gold);
		stroke-width: var(--link-w);
		stroke-dasharray: 100 100;
		stroke-dashoffset: 100;
		opacity: 0;
		transition:
			stroke-dashoffset 900ms var(--ease) calc(var(--d) * 1ms),
			opacity 400ms var(--ease) calc(var(--d) * 1ms);
	}

	.link {
		stroke-dasharray: 4 3;
	}

	.play .spine,
	.play .rail,
	.play .link,
	.play .tie {
		stroke-dashoffset: 0;
		opacity: 0.9;
	}

	.tie-label,
	.rail-label,
	.queen-note,
	.note,
	.foot {
		font-size: 11px;
		letter-spacing: 0.03em;
		text-anchor: middle;
		fill: var(--ink, #f4efe6);
	}

	.queen-note,
	.note {
		font-size: 9px;
		fill: #1c140c;
	}

	.rail-label {
		font-size: 10px;
		fill: var(--gold);
	}

	.dim {
		opacity: 0.8;
	}

	.play .dim {
		opacity: 0.75;
	}

	.foot {
		font-size: 11px;
		fill: var(--gold);
	}

	@media (prefers-reduced-motion: reduce) {
		.dg,
		.dg * {
			transition: none !important;
		}
		.play .spine,
		.play .rail,
		.play .link,
		.play .tie {
			stroke-dashoffset: 0;
			opacity: 0.9;
		}
	}
</style>
