<script lang="ts">
	/**
	 * A court at an audience, from above, north at the top. `step` is the court:
	 * silla · baekje · goguryeo · tang · yamato.
	 *
	 * Each figure is two boxes: the small one on top is the hat, the large one the robe, and a
	 * stripe across the robe is the belt where the record ranks by belt. Each row's label shows
	 * the hat's shape. Three plans (see `data/courts.ts`): `rows` (ours), `yard` (Tang: the
	 * officials stand in the courtyard), `gate` (Yamato: the sovereign behind the great gate,
	 * the ministers seated in halls east and west). The strip at the foot draws the largest
	 * known hall of each court to one scale. Every label carries its tag: R record, L reading,
	 * I invention.
	 */
	import { reading } from '$lib/readingState.svelte';
	import { COURTS, courtById, type Court, type CourtSeat, type Hat, type Tag } from '$lib/data/courts';
	import type { DiagramProps } from './registry';

	let { step = 'silla', active = false }: DiagramProps = $props();

	let court = $derived<Court>(courtById(step) ?? COURTS[0]);
	let ko = $derived(reading.lang === 'ko');

	const CX = 290;
	const SEAT_W = 18;
	const CAP_H = 9;
	const ROBE_H = 22;
	const PITCH = 24;
	const ROW = 66;
	const LABEL_X = 556;
	const M = 2; // px per metre in the scale strip

	const TAG: Record<Tag, { c: string; en: string }> = {
		R: { c: '#2e7d4f', en: 'Record' },
		L: { c: '#b7791f', en: 'Reading' },
		I: { c: '#d6458f', en: 'Invention' }
	};

	const wrap = (text: string, n: number): string[] => {
		const out: string[] = [];
		let line = '';
		for (const w of text.split(' ')) {
			if (line && (line + ' ' + w).length > n) {
				out.push(line);
				line = w;
			} else line = line ? line + ' ' + w : w;
		}
		if (line) out.push(line);
		return out;
	};

	let top = $derived(court.plan === 'rows' ? 196 : 214);
	let rowsEnd = $derived(top + court.rows.length * ROW);
	let hallBottom = $derived(rowsEnd + (court.guests ? 50 : 4));
	let scaleY = $derived(hallBottom + 78);
	let height = $derived(scaleY + 200);

	let maxCount = $derived(Math.max(...court.rows.map((r) => r.count)));
	let besideLines = $derived(wrap(court.besideNote.en, 62));

	const seatX = (k: number, side: -1 | 1) => CX + side * (30 + k * PITCH) - (side < 0 ? SEAT_W : 0);

	/** The figures at the ruler's sides, nearest first. */
	let flank = $derived(court.beside.flatMap((b) => Array.from({ length: b.count }, () => b)));

	const gid = $derived(`court-${court.id}`);
</script>

{#snippet hat(h: Hat, x: number, y: number, s: number)}
	<g transform="translate({x} {y}) scale({s})" class="hat">
		{#if h.feathers}
			<path d="M9 9 L4 0 M15 9 L20 0" stroke={h.accent ?? '#3a3a3a'} stroke-width="1.6" fill="none" stroke-linecap="round" />
		{/if}
		{#if h.kind === 'peak'}
			<path d="M4 21 Q12 0 20 21 Z" fill={h.color} />
			{#if h.accent}<path d="M4 21 H20" stroke={h.accent} stroke-width="2" />{/if}
		{:else if h.kind === 'gauze'}
			<path d="M5 21 V11 Q5 4 12 4 Q19 4 19 11 V21 Z" fill={h.color} />
			{#if h.accent}<path d="M5 19 H19" stroke={h.accent} stroke-width="2" />{/if}
		{:else if h.kind === 'flower'}
			<path d="M5 22 V14 Q5 9 12 9 Q19 9 19 14 V22 Z" fill={h.color} />
			<path d="M12 14 V2 M12 9 L7 5 M12 9 L17 5" stroke={h.accent} stroke-width="1.4" fill="none" />
			<circle cx="12" cy="2" r="1.8" fill={h.accent} /><circle cx="7" cy="5" r="1.5" fill={h.accent} /><circle cx="17" cy="5" r="1.5" fill={h.accent} />
		{:else if h.kind === 'wing'}
			<path d="M6 21 V12 Q6 6 12 6 Q18 6 18 12 V21 Z" fill={h.color} />
			<path d="M6 13 Q0 9 1 3 Q5 6 6 10 Z M18 13 Q24 9 23 3 Q19 6 18 10 Z" fill={h.color} />
		{:else if h.kind === 'futou'}
			<path d="M4 20 Q4 9 11 9 Q14 4 18 7 Q19 9 18 20 Z" fill={h.color} />
			<path d="M17 17 L22 23 M18 15 L24 19" stroke={h.color} stroke-width="1.8" stroke-linecap="round" />
		{:else if h.kind === 'mian'}
			<rect x="7" y="10" width="10" height="11" fill={h.color} />
			<rect x="1" y="6" width="22" height="3" fill={h.color} />
			<path d="M2 9 V16 M5 9 V16 M19 9 V16 M22 9 V16" stroke={h.accent ?? '#eee'} stroke-width="1" stroke-dasharray="1.5 1" />
		{:else if h.kind === 'bag'}
			<path d="M5 20 Q3 9 12 8 Q21 9 19 20 Z" fill={h.color} />
			<circle cx="12" cy="6" r="3" fill={h.color} />
			<rect x="4" y="18" width="16" height="3" fill={h.accent ?? h.color} />
		{:else if h.kind === 'point'}
			<path d="M6 20 L12 2 L18 20 Z" fill={h.color} />
			<rect x="5" y="18" width="14" height="3.5" fill={h.accent ?? h.color} />
			<circle cx="12" cy="12" r="1.6" fill={h.accent ?? '#fff'} />
		{:else if h.kind === 'crown'}
			<path d="M6 21 Q12 2 18 21 Z" fill={h.color} />
			<path d="M7 16 Q0 12 2 4 Q6 8 9 11 Z M17 16 Q24 12 22 4 Q18 8 15 11 Z" fill={h.color} opacity="0.8" />
		{/if}
	</g>
{/snippet}

{#snippet figure(s: CourtSeat, x: number, y: number, w: number, k: number)}
	{@const capH = (CAP_H * w) / SEAT_W}
	{@const robeH = (ROBE_H * w) / SEAT_W}
	<g class="seat" style:--d="{k * 25}ms">
		{#if s.hat}
			{#if s.hat.feathers}
				<path d="M{x + w * 0.3} {y} l-3 -5 M{x + w * 0.7} {y} l3 -5" stroke="#3a3a3a" stroke-width="1" />
			{/if}
			<rect x={x + 2} {y} width={w - 4} height={capH} rx="2" fill={s.hat.color} stroke="rgba(0,0,0,0.45)" stroke-width="0.7" />
			{#if s.hat.accent}
				<circle cx={x + w / 2} cy={y + capH / 2} r={capH / 4} fill={s.hat.accent} />
			{/if}
		{/if}
		<rect
			{x}
			y={y + capH + 2}
			width={w}
			height={robeH}
			rx="4"
			fill={s.stripes ? `url(#${gid}-stripes)` : s.color}
			stroke={s.over ?? 'rgba(0,0,0,0.3)'}
			stroke-width={s.over ? 2.6 : 0.8}
		/>
		{#if s.belt}
			<rect {x} y={y + capH + 2 + robeH * 0.42} width={w} height={Math.max(3, robeH * 0.14)} fill={s.belt} stroke="rgba(0,0,0,0.25)" stroke-width="0.4" />
		{/if}
	</g>
{/snippet}

{#snippet chip(t: Tag, x: number, y: number)}
	<g transform="translate({x} {y})">
		<rect width="13" height="13" rx="3" fill={TAG[t].c} /><text class="tag sm" x="6.5" y="10">{t}</text>
	</g>
{/snippet}

<svg viewBox="0 0 1000 {height}" class="court" class:play={active} role="img" aria-label="{court.en} court layout">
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
		<tspan class="ko-s" dx="10">· {court.year}</tspan>
	</text>
	{@render chip(court.hall.tag, 968, 10)}

	<!-- the ground -->
	<rect class="floor" x="40" y="36" width="500" height={hallBottom - 36} rx="6" />
	<text class="compass" x="52" y="54">N ↑</text>
	<rect class="aisle" x={CX - 16} y="150" width="32" height={hallBottom - 150} />

	{#if court.plan !== 'rows'}
		<!-- the ruler's own hall, apart from the yard -->
		<rect class="inner" x={CX - 170} y="42" width="340" height="112" rx="4" />
	{/if}

	<!-- dais and throne -->
	<rect class="dais" x={CX - 60} y="50" width="120" height="86" rx="4" />
	<rect class="dais-step" x={CX - 50} y="136" width="100" height="7" rx="2" />
	{@render figure(court.ruler, CX - 15, 62, 30, 0)}
	<text class="seat-lab" x={CX} y="131">{ko ? court.ruler.ko : court.ruler.en}</text>

	{#each flank as b, k (k)}
		{#each [-1, 1] as const as side (side)}
			{@render figure(b, CX + side * (78 + k * 22) - 7, 84, 14, k + 1)}
		{/each}
	{/each}

	<!-- the throne's labels -->
	<g class="row-lab">
		{@render chip(court.ruler.tag, LABEL_X - 20, 44)}
		{#if court.ruler.hat}{@render hat(court.ruler.hat, LABEL_X, 40, 1)}{/if}
		<text x={LABEL_X + 30} y="55"><tspan class="strong">{ko ? court.ruler.ko : court.ruler.en}</tspan>{#if court.ruler.hat}<tspan class="ko-s" dx="8">{ko ? court.ruler.hat.ko : court.ruler.hat.en}</tspan>{/if}</text>
		{#each wrap(court.ruler.note, 62) as line, i (i)}
			<text x={LABEL_X} y={76 + i * 16} class="note">{line}</text>
		{/each}
		{@render chip(court.besideNote.tag, LABEL_X - 20, 108)}
		<text x={LABEL_X} y="119"><tspan class="strong">{ko ? '옥좌 곁' : 'Beside the throne'}</tspan></text>
		{#each besideLines as line, i (i)}
			<text x={LABEL_X} y={136 + i * 15} class="note">{line}</text>
		{/each}
	</g>

	{#if court.plan === 'yard'}
		<text class="side" x={CX - 118} y="150">{ko ? '서계' : 'west stair'} ▲</text>
		<line class="street" x1="46" x2="534" y1="176" y2="176" />
		<text class="side" x={CX + 150} y="171">{ko ? '횡가' : 'cross street'} 橫街</text>
	{:else if court.plan === 'gate'}
		<line class="gate" x1="40" x2={CX - 24} y1="166" y2="166" />
		<line class="gate" x1={CX + 24} x2="540" y1="166" y2="166" />
		<rect class="table" x={CX - 9} y="172" width="18" height="9" rx="1.5" />
		<text class="side" x={CX + 130} y="161">{ko ? '대문 · 국서를 올리는 상' : 'great gate · table for the letter'}</text>
		{#each [-1, 1] as const as side (side)}
			{@const w = 30 + maxCount * PITCH}
			<rect class="inner" x={side < 0 ? CX - w - 6 : CX + 22} y={top - 12} width={w - 16} height={rowsEnd - top + 6} rx="4" />
		{/each}
	{/if}

	<!-- the two sides, and how they hold themselves -->
	<text class="side" x={CX - 110} y={top - 18}>{court.sides.west} · W</text>
	<text class="side" x={CX + 110} y={top - 18}>E · {court.sides.east}</text>

	<!-- rows -->
	{#each court.rows as row, r (row.en)}
		{@const y = top + r * ROW}
		{#each [-1, 1] as const as side (side)}
			{#each { length: row.count } as _, k (k)}
				{@render figure(row, seatX(k, side), y, SEAT_W, r * 5 + k)}
			{/each}
		{/each}
		<g class="row-lab">
			{@render chip(row.tag, LABEL_X - 20, y + 2)}
			{#if row.hat}{@render hat(row.hat, LABEL_X, y - 2, 1)}{/if}
			<text x={LABEL_X + 30} y={y + 12}><tspan class="strong">{ko ? row.ko : row.en}</tspan></text>
			<text x={LABEL_X + 30} y={y + 29} class="ko-s">
				{#if !ko}{row.ko}{/if}{#if row.hat}{ko ? '' : ' · '}{ko ? row.hat.ko : row.hat.en}{/if}
			</text>
			<text x={LABEL_X} y={y + 46} class="note">{row.note}</text>
		</g>
	{/each}

	{#if court.guests}
		{@const g = court.guests}
		{#if g.at === 'flank'}
			{#each [0, 1, 2] as k (k)}
				<rect x="46" y={top + 11 + k * 30} width={SEAT_W - 4} height="22" rx="7" fill={g.color} opacity="0.55" />
				<rect x="520" y={top + 11 + k * 30} width={SEAT_W - 4} height="22" rx="7" fill={g.color} />
			{/each}
		{:else}
			{#each [0, 1] as k (k)}
				<rect x={CX - 7} y={top + ROW * 2 + 11 + k * 30} width={SEAT_W - 4} height="22" rx="7" fill={g.color} />
			{/each}
		{/if}
		<g class="row-lab">
			{@render chip(g.tag, LABEL_X - 20, rowsEnd + 2)}
			<rect x={LABEL_X + 4} y={rowsEnd} width="14" height="20" rx="7" fill={g.color} />
			<text x={LABEL_X + 30} y={rowsEnd + 12}><tspan class="strong">{ko ? g.ko : g.en}</tspan></text>
			{#each wrap(g.note, 66) as line, i (i)}
				<text x={LABEL_X} y={rowsEnd + 32 + i * 15} class="note">{line}</text>
			{/each}
		</g>
	{/if}

	<!-- south gate -->
	<rect class="door" x={CX - 30} y={hallBottom - 4} width="60" height="8" rx="2" />
	<text class="side" x={CX} y={hallBottom + 20}>{ko ? '남문' : 'South gate'}</text>
	<g class="row-lab">
		{@render chip(court.posture.tag, 40, hallBottom + 31)}
		<text x="58" y={hallBottom + 42} class="note">{ko ? court.posture.ko : court.posture.en}</text>
	</g>

	<!-- the halls to one scale -->
	<g transform="translate(40 {scaleY})" class="scale">
		<text class="strong-s" x="0" y="0">{ko ? '같은 축척으로 본 정전' : 'The halls to one scale'}</text>
		<line class="bar" x1="700" x2={700 + 50 * M} y1="-4" y2="-4" /><text class="note" x={708 + 50 * M} y="0">50 m</text>
		{#each COURTS as c, i (c.id)}
			{@const x = [0, 110, 220, 330, 530][i]}
			{@const here = c.id === court.id}
			{#if c.size}
				<rect class="foot" class:here {x} y={14 + (41.3 - c.size.d) * M} width={c.size.w * M} height={c.size.d * M} rx="2" />
				<text class="note" {x} y="124">{c.size.w} × {c.size.d} m</text>
			{:else}
				<rect class="foot unknown" class:here {x} y={14 + (41.3 - 19) * M} width={36 * M} height={19 * M} rx="2" />
				<text class="q" x={x + 36} y={14 + (41.3 - 9.5) * M + 6}>?</text>
				<text class="note" {x} y="124">{ko ? '알 수 없음' : 'not known'}</text>
			{/if}
			<text class="foot-name" class:here {x} y="110">{ko ? c.ko : c.en}</text>
		{/each}
		<text class="note" x="0" y="146">
			{court.size ? `${court.en}: ${court.size.of}.` : (court.sizeNote ?? '')}
			{court.size ? `(${TAG[court.size.tag].en})` : ''}
		</text>
	</g>

	<!-- key -->
	<g transform="translate(40 {height - 10})" class="key">
		{#each Object.entries(TAG) as [k, t], i (k)}
			<g transform="translate({i * 104} -11)">
				<rect width="13" height="13" rx="3" fill={t.c} /><text class="tag sm" x="6.5" y="10">{k}</text>
				<text class="note" x="19" y="10.5">{t.en}</text>
			</g>
		{/each}
		<g transform="translate(330 -22)">
			<rect x="2" y="0" width="14" height="8" rx="2" fill="#1b1b1b" /><rect x="0" y="10" width="18" height="18" rx="4" fill="#5b2a86" /><rect x="0" y="17" width="18" height="3" fill="#d9a520" />
		</g>
		<text class="note" x="356" y="0">{ko ? '위 작은 칸은 관, 큰 칸은 옷, 가로줄은 띠.' : 'Small box: the hat. Large box: the robe. Stripe: the belt. White edge: an overcoat.'}</text>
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
		font-size: 21px;
		font-weight: 700;
	}
	.han,
	.ko-s {
		font-size: 13px;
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
	.inner {
		fill: color-mix(in srgb, #8a5a2b 9%, transparent);
		stroke: color-mix(in srgb, #8a5a2b 55%, transparent);
		stroke-width: 1.4;
	}
	.dais {
		fill: color-mix(in srgb, #8a5a2b 26%, transparent);
		stroke: color-mix(in srgb, #8a5a2b 60%, transparent);
	}
	.dais-step {
		fill: color-mix(in srgb, #8a5a2b 18%, transparent);
	}
	.door,
	.table {
		fill: #8a5a2b;
	}
	.gate {
		stroke: #8a5a2b;
		stroke-width: 3;
	}
	.street {
		stroke: color-mix(in srgb, currentColor 40%, transparent);
		stroke-dasharray: 6 5;
	}
	.compass {
		font-size: 10px;
		opacity: 0.55;
	}
	.seat-lab,
	.side {
		font-size: 12px;
		text-anchor: middle;
		opacity: 0.75;
		letter-spacing: 0.04em;
	}
	.row-lab text {
		font-size: 15px;
	}
	.strong {
		font-weight: 650;
	}
	.strong-s {
		font-size: 14px;
		font-weight: 650;
	}
	.note,
	.row-lab text.note,
	.row-lab text.ko-s {
		font-size: 13px;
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
	.hat :global(path),
	.hat :global(rect),
	.hat :global(circle) {
		stroke: rgba(0, 0, 0, 0.45);
		stroke-width: 0.6;
	}
	.foot {
		fill: color-mix(in srgb, #8a5a2b 14%, transparent);
		stroke: color-mix(in srgb, currentColor 40%, transparent);
		&.here {
			fill: color-mix(in srgb, #8a5a2b 42%, transparent);
			stroke: #8a5a2b;
			stroke-width: 2;
		}
		&.unknown {
			fill: none;
			stroke-dasharray: 4 4;
		}
	}
	.q {
		font-size: 18px;
		text-anchor: middle;
		opacity: 0.5;
	}
	.foot-name {
		font-size: 13px;
		opacity: 0.7;
		&.here {
			font-weight: 700;
			opacity: 1;
		}
	}
	.bar {
		stroke: currentColor;
		stroke-width: 2;
	}
	.seat {
		transition: opacity 0.4s ease var(--d);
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
