<script lang="ts">
	/**
	 * The running chronicle beside the map (Heewon, 2026-12-10: "an optional right floating panel with a
	 * running list of key events and campaigns, depending on what level of the timeline we are at").
	 * In the story view it lists the story's moments month by month; on the wider spans, the ages' events
	 * and campaigns by year. The entry the timeline stands on is lit and kept in view; a click jumps there.
	 */
	import { BORDER_EVENTS, POLITIES, formatYear } from '$lib/borders';
	import { CAMPAIGNS, campaignSpan } from '$lib/campaigns';
	import { STORY_MOMENTS, formatWhen } from '$lib/storyChronicle';

	let {
		year,
		span,
		ko = false,
		onjump,
		onclose
	}: {
		year: number;
		span: { id: string; from: number; to: number; monthly: boolean };
		ko?: boolean;
		onjump: (when: number) => void;
		onclose: () => void;
	} = $props();

	type Entry = { key: string; when: number; label: string; text: string; color?: string; kind: 'moment' | 'event' | 'campaign'; big?: boolean };

	/** Turning points only, or everything. */
	let keyOnly = $state(false);

	const monthStart = (w: number) => Math.floor(w * 12 + 1e-6) / 12;

	const entries = $derived.by((): Entry[] => {
		const out: Entry[] = [];
		if (span.monthly) {
			for (const m of STORY_MOMENTS) {
				if (keyOnly && !m.key) continue;
				out.push({ key: `m:${m.when}`, when: m.when, label: formatWhen(m.when, ko), text: ko ? m.ko : m.en, color: POLITIES[m.side]?.color, kind: 'moment', big: m.key });
			}
			return out;
		}
		for (const e of BORDER_EVENTS) {
			if (e.year < span.from || e.year > span.to) continue;
			out.push({ key: `e:${e.year}`, when: e.year, label: formatYear(e.year, ko), text: ko ? e.ko : e.en, kind: 'event', big: true });
		}
		if (!keyOnly) {
			for (const c of CAMPAIGNS) {
				const [a] = campaignSpan(c);
				const y = Math.floor(a);
				if (y < span.from || y > span.to) continue;
				out.push({ key: `c:${c.id}`, when: y + 0.5, label: formatYear(y, ko), text: ko ? c.ko : c.en, color: POLITIES[c.side]?.color, kind: 'campaign' });
			}
		}
		return out.sort((a, b) => a.when - b.when);
	});

	/** The entry the timeline stands on: the last one at or before it. */
	const current = $derived.by(() => {
		const t = span.monthly ? year + 1 / 12 - 1e-6 : Math.floor(year) + 0.999;
		let hit = -1;
		entries.forEach((e, i) => {
			if (e.when <= t) hit = i;
		});
		return hit;
	});

	let listEl = $state<HTMLOListElement>();
	/* keep the lit entry in view, scrolling the list only (never the page) */
	$effect(() => {
		const i = current;
		const list = listEl;
		if (!list || i < 0) return;
		const row = list.children[i] as HTMLElement | undefined;
		if (!row) return;
		const top = row.offsetTop - list.offsetTop;
		if (top < list.scrollTop + 8 || top + row.offsetHeight > list.scrollTop + list.clientHeight - 8) {
			list.scrollTo({ top: Math.max(0, top - list.clientHeight * 0.35), behavior: 'smooth' });
		}
	});

	const title = $derived(
		span.monthly ? (ko ? '전쟁 일지' : 'The war, month by month') : span.id === 'all' ? (ko ? '연대기' : 'Chronicle') : ko ? '이 시기의 일' : 'Events of the span'
	);
</script>

<aside class="chron" aria-label={title}>
	<header>
		<span class="material-symbols-outlined" aria-hidden="true">history_edu</span>
		<h2>{title}</h2>
		<button type="button" class="filter" aria-pressed={keyOnly} onclick={() => (keyOnly = !keyOnly)} title={ko ? '중요한 일만' : 'Turning points only'}>
			{ko ? '주요' : 'Key'}
		</button>
		<button type="button" class="x" onclick={onclose} aria-label={ko ? '닫기' : 'Close'}>
			<span class="material-symbols-outlined" aria-hidden="true">close</span>
		</button>
	</header>
	<ol bind:this={listEl}>
		{#each entries as e, i (e.key)}
			<li class={[e.kind, { now: i === current, past: i < current, big: e.big }]} style:--c={e.color ?? 'var(--gold)'}>
				<button type="button" onclick={() => onjump(span.monthly ? monthStart(e.when) : Math.floor(e.when))}>
					<span class="when">{#if e.kind === 'campaign'}<i aria-hidden="true">⚔</i>{/if}{e.label}</span>
					<span class="text">{e.text}</span>
				</button>
			</li>
		{/each}
	</ol>
</aside>

<style lang="scss">
	.chron {
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		border: 1px solid var(--hairline);
		border-radius: 14px;
		background: rgb(10 9 8 / 0.82);
		backdrop-filter: blur(12px);
		color: var(--fg);
		overflow: hidden;
		:global(html[data-theme='light']) & {
			background: rgb(255 252 246 / 0.92);
		}
	}
	header {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.55rem 0.55rem 0.45rem 0.8rem;
		border-bottom: 1px solid var(--hairline);
		& > .material-symbols-outlined {
			font-size: 1.15rem;
			color: var(--gold);
		}
	}
	h2 {
		flex: 1 1 auto;
		margin: 0;
		font-size: 0.86rem;
		font-weight: 650;
		color: var(--fg-strong);
		letter-spacing: 0.01em;
	}
	.filter,
	.x {
		display: grid;
		place-items: center;
		height: 1.8rem;
		padding: 0 0.55rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: transparent;
		color: var(--fg-dim);
		font-size: 0.72rem;
		cursor: pointer;
		transition:
			background-color 150ms ease,
			color 150ms ease;
	}
	.filter[aria-pressed='true'] {
		background: color-mix(in srgb, var(--gold) 22%, transparent);
		color: var(--fg-strong);
		border-color: color-mix(in srgb, var(--gold) 60%, transparent);
	}
	.x {
		width: 1.8rem;
		padding: 0;
		& .material-symbols-outlined {
			font-size: 1rem;
		}
	}
	ol {
		flex: 1 1 auto;
		min-height: 0;
		margin: 0;
		padding: 0.35rem 0.35rem 0.6rem;
		list-style: none;
		overflow-y: auto;
		overscroll-behavior: contain;
		position: relative;
	}
	li {
		position: relative;
		& button {
			display: grid;
			gap: 0.1rem;
			width: 100%;
			padding: 0.4rem 0.55rem 0.4rem 0.95rem;
			border: none;
			border-radius: 8px;
			background: transparent;
			color: inherit;
			text-align: left;
			cursor: pointer;
			transition: background-color 150ms ease;
			@media (hover: hover) and (pointer: fine) {
				&:hover {
					background: color-mix(in srgb, var(--fg-strong) 6%, transparent);
				}
			}
		}
		/* the side's colour as a dot on the left rule */
		&::before {
			content: '';
			position: absolute;
			left: 0.35rem;
			top: 0.62rem;
			width: 6px;
			height: 6px;
			border-radius: 50%;
			background: var(--c);
			opacity: 0.55;
		}
		&.big::before {
			width: 8px;
			height: 8px;
			left: 0.3rem;
			opacity: 0.9;
		}
	}
	.when {
		font-size: 0.66rem;
		font-variant-numeric: tabular-nums;
		color: var(--fg-faint);
		letter-spacing: 0.02em;
		& i {
			font-style: normal;
			margin-right: 0.25rem;
		}
	}
	.text {
		font-size: 0.78rem;
		line-height: 1.32;
		color: var(--fg-dim);
	}
	.big .text {
		color: var(--fg);
	}
	.campaign .text {
		font-style: italic;
	}
	.past {
		opacity: 0.62;
	}
	.now button {
		background: color-mix(in srgb, var(--c) 18%, transparent);
		box-shadow: inset 2px 0 0 var(--c);
	}
	.now .text {
		color: var(--fg-strong);
	}
	.now .when {
		color: var(--gold);
	}
</style>
