<script lang="ts">
	/**
	 * A court's government in brief: a meter of who decides (the ruler alone at the left, the
	 * nobles' council at the right), then the offices in tiers, the heavy boxes being where the
	 * power sits. `step` is the court. Data and tags from `data/courts.ts`.
	 */
	import { reading } from '$lib/readingState.svelte';
	import { COURTS, courtById, type Court, type Tag } from '$lib/data/courts';
	import type { DiagramProps } from './registry';

	let { step = 'silla', active = false }: DiagramProps = $props();

	let court = $derived<Court>(courtById(step) ?? COURTS[0]);
	let ko = $derived(reading.lang === 'ko');

	const TAG: Record<Tag, string> = { R: '#2e7d4f', L: '#b7791f', I: '#d6458f' };
	const W = 1000;
	const X0 = 40;
	const SPAN = W - 2 * X0;
	const GAP = 14;
	const BOX_H = 86;
	const TIER = 122;
	const TOP = 118;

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

	let tiers = $derived(
		court.gov.tiers.map((tier, t) => {
			const w = Math.min(300, (SPAN - GAP * (tier.length - 1)) / tier.length);
			const total = w * tier.length + GAP * (tier.length - 1);
			const x0 = X0 + (SPAN - total) / 2;
			return { y: TOP + t * TIER, w, boxes: tier.map((n, i) => ({ n, x: x0 + i * (w + GAP) })) };
		})
	);
	let notes = $derived(court.gov.notes.flatMap((n) => [...wrap(n, 138), '']));
	let notesY = $derived(TOP + tiers.length * TIER + 6);
	let height = $derived(notesY + notes.length * 17 + 8);
	let mark = $derived(X0 + 150 + court.gov.balance * (SPAN - 300));
</script>

<svg viewBox="0 0 {W} {height}" class="gov" class:play={active} role="img" aria-label="{court.en} government">
	<text class="title" x={X0} y="24">{ko ? `${court.ko}: 누가 정하는가` : `${court.en}: who decides`}</text>

	<!-- the meter -->
	<line class="meter" x1={X0 + 150} x2={W - X0 - 150} y1="66" y2="66" />
	<text class="end" x={X0} y="70">{ko ? '임금 홀로' : 'The ruler alone'}</text>
	<text class="end right" x={W - X0} y="70">{ko ? '귀족 회의' : 'The nobles’ council'}</text>
	{#each COURTS as c (c.id)}
		{@const x = X0 + 150 + c.gov.balance * (SPAN - 300)}
		<circle class="dot" class:here={c.id === court.id} cx={x} cy="66" r={c.id === court.id ? 9 : 5} />
		<text class="dot-name" class:here={c.id === court.id} {x} y="92">{ko ? c.ko : c.en}</text>
	{/each}
	<text class="verdict" x={mark} y="48">{ko ? court.gov.verdict.ko : court.gov.verdict.en}</text>

	<!-- the tiers -->
	{#each tiers as tier, t (t)}
		{#if t > 0}
			{@const first = tier.boxes[0].x + tier.w / 2}
			{@const last = tier.boxes[tier.boxes.length - 1].x + tier.w / 2}
			<line class="link" x1={W / 2} x2={W / 2} y1={tier.y - TIER + BOX_H} y2={tier.y - 18} />
			<line class="link" x1={Math.min(first, W / 2)} x2={Math.max(last, W / 2)} y1={tier.y - 18} y2={tier.y - 18} />
			{#each tier.boxes as b (b.n.en)}
				<line class="link" x1={b.x + tier.w / 2} x2={b.x + tier.w / 2} y1={tier.y - 18} y2={tier.y} />
			{/each}
		{/if}
		{#each tier.boxes as b, i (b.n.en)}
			{@const chars = Math.max(12, Math.floor((tier.w - 20) / 6.6))}
			<g class="box" class:strong={b.n.strong} style:--d="{(t * 4 + i) * 60}ms">
				<rect x={b.x} y={tier.y} width={tier.w} height={BOX_H} rx="8" />
				<text class="name" x={b.x + 10} y={tier.y + 21}>{ko ? b.n.ko : b.n.en}</text>
				<text class="sub" x={b.x + 10} y={tier.y + 37}>{b.n.han ?? ''}{b.n.han && !ko ? ' · ' : ''}{ko ? '' : b.n.ko}</text>
				{#each wrap(b.n.note, chars).slice(0, 3) as line, k (k)}
					<text class="note" x={b.x + 10} y={tier.y + 53 + k * 14}>{line}</text>
				{/each}
				<g transform="translate({b.x + tier.w - 19} {tier.y + 6})">
					<rect class="chip" width="13" height="13" rx="3" style:fill={TAG[b.n.tag]} style:stroke="none" /><text class="tag" x="6.5" y="10">{b.n.tag}</text>
				</g>
			</g>
		{/each}
	{/each}

	{#each notes as line, i (i)}
		<text class="note wide" x={X0} y={notesY + 14 + i * 17}>{line}</text>
	{/each}
</svg>

<style lang="scss">
	.gov {
		width: 100%;
		height: auto;
		font-family: var(--sans, system-ui);
		color: var(--fg, #222);
	}
	text {
		fill: currentColor;
	}
	.title {
		font-family: var(--serif, serif);
		font-size: 21px;
		font-weight: 700;
	}
	.meter {
		stroke: color-mix(in srgb, currentColor 35%, transparent);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.end {
		font-size: 13px;
		opacity: 0.7;
		&.right {
			text-anchor: end;
		}
	}
	.dot {
		fill: color-mix(in srgb, currentColor 35%, var(--bg, #fff));
		&.here {
			fill: #8a5a2b;
		}
	}
	.dot-name {
		font-size: 11px;
		text-anchor: middle;
		opacity: 0.55;
		&.here {
			font-size: 13px;
			font-weight: 700;
			opacity: 1;
		}
	}
	.verdict {
		font-size: 15px;
		font-weight: 650;
		text-anchor: middle;
	}
	.link {
		stroke: color-mix(in srgb, currentColor 30%, transparent);
		stroke-width: 1.5;
	}
	.box rect {
		fill: color-mix(in srgb, #c8b28a 14%, transparent);
		stroke: color-mix(in srgb, currentColor 30%, transparent);
	}
	.box.strong rect {
		fill: color-mix(in srgb, #8a5a2b 26%, transparent);
		stroke: #8a5a2b;
		stroke-width: 2.4;
	}
	.box {
		transition: opacity 0.4s ease var(--d);
	}
	.gov:not(.play) .box {
		opacity: 0;
	}
	.name {
		font-size: 15px;
		font-weight: 650;
	}
	.sub {
		font-size: 12px;
		opacity: 0.6;
	}
	.note {
		font-size: 12px;
		opacity: 0.75;
		&.wide {
			font-size: 13px;
		}
	}
	.tag {
		fill: #fff;
		font-size: 9px;
		font-weight: 700;
		text-anchor: middle;
	}
	@media (prefers-reduced-motion: reduce) {
		.box {
			transition: none;
		}
	}
</style>
