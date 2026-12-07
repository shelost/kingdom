<script lang="ts">
	/**
	 * A court at a great audience, from above, north at the top: the ruler on the dais facing
	 * south, the seat beside the throne, then the officials row by row in their robe colours,
	 * west and east of the aisle. `step` is the court: silla · baekje · goguryeo · tang · yamato.
	 * Every label carries its tag: R record, L reading, I invention (see `data/courts.ts`).
	 */
	import { reading } from '$lib/readingState.svelte';
	import { COURTS, courtById, type Court, type Tag } from '$lib/data/courts';
	import type { DiagramProps } from './registry';

	let { step = 'silla', active = false }: DiagramProps = $props();

	let court = $derived<Court>(courtById(step) ?? COURTS[0]);
	let ko = $derived(reading.lang === 'ko');

	const CX = 290;
	const SEAT_W = 18;
	const SEAT_H = 22;
	const PITCH = 24;
	const ROW = 46;
	const LABEL_X = 556;

	const TAG: Record<Tag, { c: string; en: string }> = {
		R: { c: '#2e7d4f', en: 'Record' },
		L: { c: '#b7791f', en: 'Reading' },
		I: { c: '#d6458f', en: 'Invention' }
	};

	let gateY = $derived(court.gate ? 150 : 0);
	let top = $derived(court.gate ? 196 : 176);
	let rowsEnd = $derived(top + court.rows.length * ROW);
	let southY = $derived(court.south ? rowsEnd + 18 : rowsEnd);
	let hallBottom = $derived(southY + (court.south ? 40 : 6));
	let height = $derived(hallBottom + 64);

	const seatsOf = (count: number, side: -1 | 1) =>
		Array.from({ length: count }, (_, k) => CX + side * (30 + k * PITCH) - (side < 0 ? SEAT_W : 0));

	const gid = $derived(`court-${court.id}`);
</script>

<svg viewBox="0 0 860 {height}" class="court" class:play={active} role="img" aria-label="{court.en} court layout">
	<defs>
		{#if court.ruler.stripes}
			<linearGradient id="{gid}-stripes" x1="0" x2="1" y1="0" y2="0">
				{#each court.ruler.stripes as c, i (i)}
					<stop offset={i / court.ruler.stripes.length} stop-color={c} />
					<stop offset={(i + 1) / court.ruler.stripes.length} stop-color={c} />
				{/each}
			</linearGradient>
		{/if}
	</defs>

	<!-- hall name -->
	<text class="hall" x="40" y="22">
		{ko ? court.hall.ko : court.hall.en}
		<tspan class="han" dx="8">{court.hall.han}</tspan>
		{#if !ko}<tspan class="ko-s" dx="8">{court.hall.ko}</tspan>{/if}
	</text>
	<g transform="translate(826 10)">
		<rect width="16" height="16" rx="4" fill={TAG[court.hall.tag].c} />
		<text class="tag" x="8" y="12">{court.hall.tag}</text>
	</g>

	<!-- the hall -->
	<rect class="floor" x="40" y="36" width="500" height={hallBottom - 36} rx="6" />
	<text class="compass" x="52" y="54">N ↑</text>
	<rect class="aisle" x={CX - 16} y="132" width="32" height={hallBottom - 132} />

	<!-- dais and throne -->
	<rect class="dais" x={CX - 110} y="48" width="220" height="74" rx="4" />
	<rect class="dais-step" x={CX - 96} y="122" width="192" height="8" rx="2" />
	<circle
		cx={CX}
		cy="82"
		r="22"
		fill={court.ruler.stripes ? `url(#${gid}-stripes)` : court.ruler.color}
		stroke={court.ruler.over ?? 'rgba(0,0,0,0.35)'}
		stroke-width={court.ruler.over ? 4 : 1}
	/>
	<text class="seat-lab" x={CX} y="116">{ko ? court.ruler.ko : court.ruler.en}</text>

	{#if court.second}
		<circle cx={CX + 74} cy="92" r="12" fill={court.second.color} stroke={court.second.over ?? 'rgba(0,0,0,0.35)'} stroke-width={court.second.over ? 3 : 1} />
	{/if}

	<!-- labels for the throne seats -->
	<g class="row-lab">
		<text x={LABEL_X} y="70"><tspan class="strong">{ko ? court.ruler.ko : court.ruler.en}</tspan></text>
		<text x={LABEL_X} y="84" class="note">{court.ruler.note}</text>
		<g transform="translate({LABEL_X - 20} 60)">
			<rect width="13" height="13" rx="3" fill={TAG[court.ruler.tag].c} /><text class="tag sm" x="6.5" y="10">{court.ruler.tag}</text>
		</g>
		{#if court.second}
			<text x={LABEL_X} y="104"><tspan class="strong">{ko ? court.second.ko : court.second.en}</tspan></text>
			<text x={LABEL_X} y="118" class="note">{court.second.note}</text>
			<g transform="translate({LABEL_X - 20} 94)">
				<rect width="13" height="13" rx="3" fill={TAG[court.second.tag].c} /><text class="tag sm" x="6.5" y="10">{court.second.tag}</text>
			</g>
			<line class="lead" x1={CX + 88} y1="92" x2={LABEL_X - 24} y2="100" />
		{/if}
	</g>

	{#if court.gate}
		<line class="gate" x1="40" x2={CX - 22} y1={gateY} y2={gateY} />
		<line class="gate" x1={CX + 22} x2="540" y1={gateY} y2={gateY} />
		<text class="side" x={CX} y={gateY - 6}>{ko ? court.gate.ko : court.gate.en}</text>
	{/if}

	<!-- the two sides -->
	<text class="side" x={CX - 100} y={top - 14}>{court.sides.west} · W</text>
	<text class="side" x={CX + 100} y={top - 14}>E · {court.sides.east}</text>

	<!-- rows -->
	{#each court.rows as row, r (row.en)}
		{@const y = top + r * ROW}
		{#each [-1, 1] as const as side (side)}
			{#each seatsOf(row.count, side) as x, k (k)}
				<g class="seat" style:--d="{(r * 6 + k) * 30}ms">
					<rect {x} {y} width={SEAT_W} height={SEAT_H} rx="5" fill={row.color} stroke="rgba(0,0,0,0.3)" stroke-width="0.8" />
					{#if row.over}
						<rect x={x + 3} y={y + 2} width={SEAT_W - 6} height="6" rx="3" fill={row.over} />
					{/if}
				</g>
			{/each}
		{/each}
		<g class="row-lab">
			<g transform="translate({LABEL_X - 20} {y})">
				<rect width="13" height="13" rx="3" fill={TAG[row.tag].c} /><text class="tag sm" x="6.5" y="10">{row.tag}</text>
			</g>
			<rect x={LABEL_X} y={y + 1} width="10" height="10" rx="2" fill={row.color} />
			<text x={LABEL_X + 15} y={y + 10}><tspan class="strong">{ko ? row.ko : row.en}</tspan></text>
			{#if !ko}<text x={LABEL_X} y={y + 24} class="ko-s">{row.ko}</text>{/if}
			<text x={LABEL_X} y={y + (ko ? 24 : 37)} class="note">{row.note}</text>
		</g>
	{/each}

	{#if court.south}
		{#each [-1, 1] as const as side (side)}
			{#each seatsOf(4, side) as x, k (k)}
				<rect {x} y={southY} width={SEAT_W} height={SEAT_H} rx="9" fill={court.south.color} opacity="0.7" />
			{/each}
		{/each}
		<g class="row-lab">
			<g transform="translate({LABEL_X - 20} {southY})">
				<rect width="13" height="13" rx="3" fill={TAG[court.south.tag].c} /><text class="tag sm" x="6.5" y="10">{court.south.tag}</text>
			</g>
			<text x={LABEL_X} y={southY + 10}><tspan class="strong">{ko ? court.south.ko : court.south.en}</tspan></text>
			<text x={LABEL_X} y={southY + 24} class="note">{court.south.note}</text>
		</g>
	{/if}

	<!-- south gate -->
	<rect class="door" x={CX - 30} y={hallBottom - 4} width="60" height="8" rx="2" />
	<text class="side" x={CX} y={hallBottom + 20}>{ko ? '남문' : 'South gate'}</text>

	<!-- key -->
	<g transform="translate(40 {height - 22})" class="key">
		{#each Object.entries(TAG) as [k, t], i (k)}
			<g transform="translate({i * 110} 0)">
				<rect width="13" height="13" rx="3" fill={t.c} /><text class="tag sm" x="6.5" y="10">{k}</text>
				<text class="note" x="19" y="10.5">{t.en}</text>
			</g>
		{/each}
		<text class="note" x="340" y="10.5">Seat colour is the robe; the band on top is the cap or overcoat.</text>
	</g>
</svg>

<style lang="scss">
	.court {
		width: 100%;
		height: auto;
		font-family: var(--sans, system-ui);
		color: var(--fg, #222);
	}
	text {
		fill: currentColor;
	}
	.hall {
		font-family: var(--serif, serif);
		font-size: 17px;
		font-weight: 700;
	}
	.han,
	.ko-s {
		font-size: 12px;
		font-weight: 400;
		opacity: 0.65;
	}
	.floor {
		fill: color-mix(in srgb, #c8b28a 16%, transparent);
		stroke: color-mix(in srgb, currentColor 30%, transparent);
	}
	.aisle {
		fill: color-mix(in srgb, #c8b28a 22%, transparent);
	}
	.dais {
		fill: color-mix(in srgb, #8a5a2b 26%, transparent);
		stroke: color-mix(in srgb, #8a5a2b 60%, transparent);
	}
	.dais-step {
		fill: color-mix(in srgb, #8a5a2b 18%, transparent);
	}
	.door {
		fill: #8a5a2b;
	}
	.gate {
		stroke: #8a5a2b;
		stroke-width: 3;
	}
	.lead {
		stroke: color-mix(in srgb, currentColor 30%, transparent);
		stroke-dasharray: 2 3;
	}
	.compass {
		font-size: 10px;
		opacity: 0.55;
	}
	.seat-lab,
	.side {
		font-size: 10.5px;
		text-anchor: middle;
		opacity: 0.75;
		letter-spacing: 0.04em;
	}
	.row-lab text {
		font-size: 11.5px;
	}
	.row-lab .strong {
		font-weight: 650;
	}
	.note {
		font-size: 10.5px;
		opacity: 0.72;
	}
	.tag {
		fill: #fff;
		font-size: 11px;
		font-weight: 700;
		text-anchor: middle;
		&.sm {
			font-size: 9px;
		}
	}
	.seat {
		transition: opacity 0.4s ease var(--d), transform 0.4s ease var(--d);
	}
	.court:not(.play) .seat {
		opacity: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.seat {
			transition: none;
		}
	}
</style>
