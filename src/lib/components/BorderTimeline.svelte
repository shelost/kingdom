<script lang="ts">
	import { browser } from '$app/environment';
	import { onDestroy, type Component } from 'svelte';
	import {
		BORDER_ERAS,
		BORDER_EVENTS,
		BORDER_PEAKS,
		POLITIES,
		LATER_PHASES,
		LATER_SPAN,
		laterPhaseAt,
		STORY_PHASES,
		STORY_SPAN,
		YEAR_MAX,
		YEAR_MIN,
		eraAt,
		eventAt,
		formatYear,
		polityName,
		storyPhaseAt
	} from '$lib/borders';
	import { YearPlayer } from '$lib/yearPlayer.svelte';
	import { reading } from '$lib/readingState.svelte';
	import { scrub } from '$lib/scrub.svelte';
	import { LATER_MOMENTS, STORY_MOMENTS, formatWhen, monthLabel, momentIn } from '$lib/storyChronicle';
	import { CAMPAIGNS, campaignSpan } from '$lib/campaigns';

	const FLOW = { duration: 280, easing: 'cubic-bezier(0.2, 0.85, 0.2, 1)' };

	/**
	 * The package's Svelte entry pulls a `.svelte` file Node cannot load during SSR.
	 * The server paints the plain number; the browser swaps in the animated counter.
	 */
	let Flow = $state<Component<{
		value: number;
		format?: Intl.NumberFormatOptions;
		transformTiming?: { duration: number; easing: string };
		spinTiming?: { duration: number; easing: string };
		respectMotionPreference?: boolean;
	}> | null>(null);
	if (browser) {
		import('@number-flow/svelte').then((m) => {
			/* The package still types it as a Svelte 4 class component. */
			Flow = m.default as unknown as NonNullable<typeof Flow>;
		});
	}

	let {
		year = $bindable(),
		pill = false,
		keys = false,
		span = $bindable()
	}: {
		year: number;
		/** The span the bar covers and whether it steps by month (the story view), for the chronicle panel. */
		span?: { id: string; from: number; to: number; monthly: boolean };
		pill?: boolean;
		/** The left and right arrow keys step the year anywhere on the page (the map), not only on the knob. */
		keys?: boolean;
	} = $props();

	/** A key typed into a field, or one a focused control already handled, is not the timeline's. */
	function pageKey(e: KeyboardEvent) {
		if (!keys || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
		if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
		const t = e.target as HTMLElement | null;
		if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
		nudge(e);
	}

	/* The whole span in about 30 seconds. */
	const player = new YearPlayer(
		() => year,
		(y) => (year = y)
	);
	const stop = () => player.stop();

	/**
	 * A drag has two phases. While the pointer is down the knob is the pointer: it sits exactly under
	 * it, and the year, its era and its event follow at once. The map is handed the year at most every
	 * other frame, and while the knob is held it draws only the years its borders change in (see
	 * `scrub`). On release the knob settles onto the year it chose and the map lands on that year.
	 */
	let dragging = $state(false);
	/** The pointer's place on the bar while dragging, 0–100. */
	let dragPct = $state(0);
	let dragYear = $state<number | null>(null);
	const shown = $derived(dragYear ?? year);
	let pending: number | null = null;
	let busy = false;
	/**
	 * Hands the map the latest year the knob offered: after the knob's frame is painted (a frame, then
	 * a task), so the knob never waits on the map's work, and then not again until a clear frame has
	 * passed. Moves in between fold into one year.
	 */
	function pump() {
		if (busy) return;
		if (pending == null) {
			if (!dragging) dragYear = null;
			return;
		}
		busy = true;
		requestAnimationFrame(() =>
			setTimeout(() => {
				const p = pending;
				pending = null;
				if (p != null && p !== year) year = p;
				requestAnimationFrame(() => {
					busy = false;
					pump();
				});
			}, 0)
		);
	}
	function offer(y: number) {
		dragYear = y;
		pending = y;
		pump();
	}
	$effect(() => {
		scrub.active = dragging || player.playing;
	});
	onDestroy(() => (scrub.active = false));

	let event = $derived(eventAt(Math.floor(shown)));
	let ko = $derived(reading.lang === 'ko');
	const yr = (y: number) => formatYear(y, ko);

	/* ————— the span the slider covers ————— */
	type RangeId = 'all' | 'three' | 'c7' | 'story' | 'later' | 'custom';
	const RANGES: {
		id: Exclude<RangeId, 'custom'>;
		en: string;
		ko: string;
		from: number;
		to: number;
		/** Plays the span from its first year, slowly enough to watch the borders move. */
		play?: boolean;
	}[] = [
		{ id: 'all', en: 'All', ko: '전체', from: YEAR_MIN, to: YEAR_MAX },
		/* the three kingdoms' age, year by year (Heewon, 2026-12-11) */
		{ id: 'three', en: '3 Kingdoms', ko: '삼국', from: 300, to: 700 },
		{ id: 'c7', en: '600s', ko: '600년대', from: 600, to: 700 },
		/* the story's own span, month by month: the wars that unify the peninsula */
		{ id: 'story', en: 'Unification', ko: '통일', from: STORY_SPAN.from, to: STORY_SPAN.to },
		{ id: 'later', en: 'Later 3 Kingdoms', ko: '후삼국', from: LATER_SPAN.from, to: LATER_SPAN.to }
	];
	let rangeId = $state<RangeId>('all');

	/** The dated moments of the chosen month-by-month view: the story's, or the later kingdoms'. */
	const moments = $derived(rangeId === 'later' ? LATER_MOMENTS : STORY_MOMENTS);
	/* in the month views the readout shows the latest dated moment; the whole month counts, as in the panel */
	let moment = $derived.by(() => (rangeId === 'story' || rangeId === 'later' ? momentIn(moments, shown + 1 / 12 - 1e-6) : null));
	/** The bands over the bar: the ages, or in "The story" the story's five phases. */
	const bands = $derived(rangeId === 'story' ? STORY_PHASES : rangeId === 'later' ? LATER_PHASES : BORDER_ERAS);
	let era = $derived(
		rangeId === 'story' ? (storyPhaseAt(shown) ?? eraAt(shown)) : rangeId === 'later' ? (laterPhaseAt(shown) ?? eraAt(shown)) : eraAt(shown)
	);
	let customFrom = $state(600);
	let customTo = $state(700);
	const clampYear = (y: number) => Math.min(YEAR_MAX, Math.max(YEAR_MIN, Math.round(y || 0)));
	let lo = $derived(
		rangeId === 'custom' ? Math.min(clampYear(customFrom), clampYear(customTo)) : RANGES.find((r) => r.id === rangeId)!.from
	);
	let hi = $derived(
		rangeId === 'custom'
			? Math.max(clampYear(customFrom), clampYear(customTo), Math.min(clampYear(customFrom), clampYear(customTo)) + 1)
			: RANGES.find((r) => r.id === rangeId)!.to
	);

	/**
	 * The story view steps by lunar month (Heewon, 2026-12-10: "make the updates and maps more granular
	 * month by month"): the knob, the arrow keys and the player all move in twelfths of a year.
	 */
	const monthly = $derived(rangeId === 'story' || rangeId === 'later');
	const snap = (y: number) => (monthly ? Math.round(y * 12) / 12 : Math.round(y));
	$effect(() => {
		span = { id: rangeId, from: lo, to: hi, monthly };
	});
	/** The campaigns of the chosen span, packed into rows so overlapping ones stack. */
	const storyCampaigns = $derived.by(() => {
		const list = CAMPAIGNS.map((c) => {
			const [a, b] = campaignSpan(c);
			return { c, a, b, row: 0 };
		})
			.filter((x) => x.b >= lo && x.a <= hi + 1)
			.sort((x, y) => x.a - y.a);
		const ends: number[] = [];
		for (const x of list) {
			let r = ends.findIndex((e) => e < x.a);
			if (r < 0) r = ends.length;
			ends[r] = x.b + 0.05;
			x.row = Math.min(r, 3);
		}
		return list;
	});

	/** Pick a span: the player keeps to it and the year steps inside it. */
	function pick(id: RangeId) {
		const range = RANGES.find((r) => r.id === id);
		rangeId = id;
		player.setStep(monthly ? 1 / 12 : 1);
		player.setSpeed(monthly ? 1.5 : range?.play ? 5 : 32);
		if (!monthly && year % 1) year = Math.floor(year);
		settle();
		if (range?.play) {
			jump(lo);
			player.play();
		}
	}

	function settle() {
		player.setRange(lo, hi);
		if (year < lo || year > hi) jump(year < lo ? lo : hi);
	}

	const within = (y: number) => y >= lo && y <= hi;

	/**
	 * Visual position on the bar. The long early ages keep a share of their
	 * years. Each hegemony, and each peer age after them, takes the same width.
	 */
	const scale = $derived.by(() => {
		type Seg = { from: number; to: number; w: number };
		const segs: Seg[] = [];
		/* the month views give each phase the same width; the all view scales by the years, a little flattened (Heewon, 2026-12-11) */
		const story = monthly;
		const eras = bands.filter((e) => e.to > lo && e.from < hi).sort((a, b) => a.from - b.from);
		let cursor = lo;
		for (const e of eras) {
			const a = Math.max(e.from, lo);
			const b = Math.min(e.to, hi);
			if (b <= a) continue;
			if (cursor < a - 0.5) segs.push({ from: cursor, to: a, w: Math.max(0.12, Math.pow(a - cursor, 0.6) / 6) });
			const w = story ? 1 : Math.max(0.35, Math.pow(b - a, 0.6) / 6);
			segs.push({ from: a, to: b, w });
			cursor = b;
		}
		if (cursor < hi) segs.push({ from: cursor, to: hi, w: Math.max(0.12, (hi - cursor) / 140) });
		const sum = segs.reduce((s, g) => s + g.w, 0) || 1;
		let acc = 0;
		return segs.map((g) => {
			const start = (acc / sum) * 100;
			acc += g.w;
			return { ...g, start, end: (acc / sum) * 100 };
		});
	});

	const at = (y: number) => {
		const y2 = Math.min(hi, Math.max(lo, y));
		for (let i = 0; i < scale.length; i++) {
			const g = scale[i];
			if (y2 <= g.to || i === scale.length - 1) {
				const t = g.to === g.from ? 0 : (y2 - g.from) / (g.to - g.from);
				return g.start + (g.end - g.start) * Math.min(1, Math.max(0, t));
			}
		}
		return 0;
	};

	const yearAt = (pct: number) => {
		const p = Math.min(100, Math.max(0, pct));
		for (let i = 0; i < scale.length; i++) {
			const g = scale[i];
			if (p <= g.end || i === scale.length - 1) {
				const t = g.end === g.start ? 0 : (p - g.start) / (g.end - g.start);
				return snap(g.from + (g.to - g.from) * Math.min(1, Math.max(0, t)));
			}
		}
		return lo;
	};

	let trackEl = $state<HTMLElement>();

	function press(e: PointerEvent) {
		if (e.button !== 0 || dragging) return;
		if ((e.target as HTMLElement).closest('button')) return;
		const el = trackEl;
		if (!el) return;
		stop();
		/* the drag keeps the pointer even off the bar (a synthetic event has no pointer to capture) */
		try {
			el.setPointerCapture(e.pointerId);
		} catch {
			/* no live pointer */
		}
		const r = el.getBoundingClientRect();
		const pad = 8;
		const apply = (ev: PointerEvent) => {
			const p = Math.min(100, Math.max(0, ((ev.clientX - r.left - pad) / Math.max(1, r.width - pad * 2)) * 100));
			dragPct = p;
			offer(Math.min(hi, Math.max(lo, yearAt(p))));
		};
		dragging = true;
		apply(e);
		const move = (ev: PointerEvent) => {
			if (ev.pointerId === e.pointerId) apply(ev);
		};
		const up = (ev: PointerEvent) => {
			if (ev.pointerId !== e.pointerId) return;
			el.removeEventListener('pointermove', move);
			el.removeEventListener('pointerup', up);
			el.removeEventListener('pointercancel', up);
			if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
			dragging = false;
			/* the last year lands as soon as the map is free */
			pump();
		};
		el.addEventListener('pointermove', move);
		el.addEventListener('pointerup', up);
		el.addEventListener('pointercancel', up);
	}

	/** The knob's place, 0–100: under the pointer while dragging, else at the year. */
	const knob = $derived(dragging ? dragPct : at(shown));

	function nudge(e: KeyboardEvent) {
		const step = monthly ? (e.shiftKey ? 1 : 1 / 12) : e.shiftKey ? 10 : 1;
		if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
			e.preventDefault();
			jump(Math.min(hi, snap(year + step)));
		} else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
			e.preventDefault();
			jump(Math.max(lo, snap(year - step)));
		} else if (e.key === 'Home') {
			e.preventDefault();
			jump(lo);
		} else if (e.key === 'End') {
			e.preventDefault();
			jump(hi);
		}
	}

	function jump(to: number) {
		stop();
		pending = null;
		dragYear = null;
		year = to;
	}

	onDestroy(stop);
</script>

<svelte:window onkeydown={pageKey} />

<div class={['timeline', { pill, dragging }]}>
	<div class="body">
		<div class="readout">
			<div class="yearline">
				<button
					type="button"
					class="play"
					onclick={() => player.toggle()}
					aria-label={player.playing ? (ko ? '멈춤' : 'Pause the timeline') : ko ? '재생' : 'Play the timeline'}
				>
					{#if player.playing}
						<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z" /></svg>
					{:else}
						<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.2 1.6v8.8l7.2-4.4z" /></svg>
					{/if}
				</button>
				<output class="year" for="border-year">
					{#if ko && shown < 0}<span class="unit">기원전</span>{/if}
					{#if Flow && !dragging && !player.playing}
						<Flow
							value={Math.abs(Math.floor(shown))}
							format={{ useGrouping: false, maximumFractionDigits: 0 }}
							transformTiming={FLOW}
							spinTiming={FLOW}
							respectMotionPreference
						/>
					{:else}
						<!-- while the knob is held or the year plays, the digits change with no spin: the motion is the user's -->
						<span class="digits">{Math.abs(Math.floor(shown))}</span>
					{/if}
					<span class="unit">{ko ? '년' : shown < 0 ? 'BCE' : 'CE'}</span>
					{#if monthly}<span class="month">{monthLabel(shown, ko)}</span>{/if}
				</output>
			</div>
			{#if era}
				<span class="era-now" style:--c={era.color}>{ko ? era.ko : era.en}</span>
			{/if}
			{#if moment}
				<span class="event" class:key={moment.key}>
					<span class="event-year">{formatWhen(moment.when, ko)}</span>
					{ko ? moment.ko : moment.en}
				</span>
			{:else if event}
				<span class="event">
					<span class="event-year">{yr(event.year)}</span>
					{ko ? event.ko : event.en}
				</span>
			{/if}
		</div>

		<div class="bars">
			<div class="ranges" role="group" aria-label={ko ? '기간' : 'Range'}>
				{#each RANGES as r (r.id)}
					<button
						type="button"
						class={['range', r.play && 'later']}
						aria-pressed={rangeId === r.id}
						title={r.play ? (ko ? '889년 분열, 후삼국, 936년 고려' : '889 the break, three kingdoms, Goryeo in 936') : undefined}
						onclick={() => pick(r.id)}
					>
						{ko ? r.ko : r.en}
					</button>
				{/each}
				<button type="button" class="range" aria-pressed={rangeId === 'custom'} onclick={() => pick('custom')}>
					{ko ? '직접 지정' : 'Custom'}
				</button>
				{#if rangeId === 'custom'}
					<span class="custom">
						<label>
							<span class="sr-only">{ko ? '시작 연도' : 'From year'}</span>
							<input type="number" min={YEAR_MIN} max={YEAR_MAX} step="1" bind:value={customFrom} onchange={settle} />
						</label>
						<span aria-hidden="true">–</span>
						<label>
							<span class="sr-only">{ko ? '끝 연도' : 'To year'}</span>
							<input type="number" min={YEAR_MIN} max={YEAR_MAX} step="1" bind:value={customTo} onchange={settle} />
						</label>
						<span class="hint">{ko ? '기원전은 음수' : 'BCE as negative'}</span>
					</span>
				{/if}
			</div>

			<div class="eras" role="group" aria-label={ko ? (monthly ? '국면' : '시대') : monthly ? 'Phases' : 'Eras'}>
				{#each bands as e (e.from)}
					{#if within(e.from) || within(e.to) || (lo >= e.from && hi <= e.to)}
						{@const left = Math.max(0, at(Math.max(e.from, lo)))}
						{@const right = Math.min(100, at(Math.min(e.to, hi)))}
						<button
							type="button"
							class={['era', { now: era === e, hot: e.hot, grad: !!e.grad }]}
							style:left="{left}%"
							style:width="{Math.max(0, right - left)}%"
							style:--c={e.color}
							style:--grad={e.grad ? `linear-gradient(90deg, ${e.grad.map((c, i) => `${c} ${Math.round((i / (e.grad!.length - 1)) * 100)}%`).join(', ')})` : undefined}
							title="{ko ? e.ko : e.en}: {yr(e.from)} – {yr(e.to)}"
							aria-pressed={era === e}
							onclick={() => jump(Math.min(hi, Math.max(lo, e.from)))}
						>
							<span>{ko ? e.ko : e.en}</span>
						</button>
					{/if}
				{/each}
			</div>

			<div
				class="track"
				bind:this={trackEl}
				role="slider"
				tabindex="0"
				aria-valuemin={lo}
				aria-valuemax={hi}
				aria-valuenow={shown}
				aria-valuetext={monthly ? formatWhen(shown, ko) : yr(shown)}
				aria-label={ko ? '연도' : 'Year'}
				onpointerdown={press}
				onkeydown={nudge}
			>
				<div class="lane" aria-hidden="true">
					{#if !monthly && (within(STORY_SPAN.from) || within(STORY_SPAN.to) || (lo > STORY_SPAN.from && hi < STORY_SPAN.to))}
						<button
							type="button"
							tabindex="-1"
							class="story"
							style:left="{Math.max(0, at(STORY_SPAN.from))}%"
							style:width="{Math.min(100, at(STORY_SPAN.to)) - Math.max(0, at(STORY_SPAN.from))}%"
							title={ko ? `이야기: ${STORY_SPAN.from}–${STORY_SPAN.to}년` : `The chronicle: ${STORY_SPAN.from}–${STORY_SPAN.to} CE`}
							onclick={() => jump(Math.max(lo, STORY_SPAN.from))}
						></button>
					{/if}
				</div>
				<!-- the rail and its gold fill: the fill is a scaled layer, so it moves on the compositor -->
				<div class="tl-rail" aria-hidden="true">
					<span class="fill" style:transform="scaleX({knob / 100})"></span>
				</div>
				<input id="border-year" class="slider" type="range" min={lo} max={hi} step={monthly ? 1 / 12 : 1} value={shown} tabindex="-1" aria-hidden="true" />
				<div class="lane ticks" aria-hidden="true">
					{#if monthly}
						<!-- the dated moments of the month view; the turning points stand taller, in their side's colour -->
						{#each moments as m (m.when)}
							<button
								type="button"
								tabindex="-1"
								class={['tick', 'moment', { past: m.when <= shown + 1e-6, key: m.key }]}
								style:left="{at(m.when)}%"
								style:--c={POLITIES[m.side]?.color ?? 'var(--accent)'}
								title="{formatWhen(m.when, ko)} · {ko ? m.ko : m.en}"
								onclick={() => jump(Math.floor(m.when * 12 + 1e-6) / 12)}
							></button>
						{/each}
					{/if}
					{#each monthly ? [] : BORDER_EVENTS.filter((e) => within(e.year)) as e (e.year)}
						<button
							type="button"
							tabindex="-1"
							class={['tick', { past: e.year <= shown }]}
							style:left="{at(e.year)}%"
							title="{yr(e.year)} · {ko ? e.ko : e.en}"
							onclick={() => jump(e.year)}
						></button>
					{/each}
				</div>
				<!-- the knob rides a layer as wide as the rail: translateX(n%) of it is n% of the rail -->
				<div class="mover" aria-hidden="true" style:transform="translateX({knob}%)">
					<span class="thumb"></span>
				</div>
			</div>

			{#if monthly}
				<!-- the campaigns of the span, each a bar from its first stop to its last, in its side's colour -->
				<div class="lane campaigns" aria-label={ko ? '원정' : 'Campaigns'}>
					{#each storyCampaigns as c, i (c.c.id)}
						<button
							type="button"
							class={['camp', { now: c.a <= shown + 1 / 12 && c.b >= shown }]}
							style:left="{at(c.a)}%"
							style:width="{Math.max(0.35, at(c.b) - at(c.a))}%"
							style:top="{(c.row * 5)}px"
							style:--c={POLITIES[c.c.side]?.color ?? 'var(--accent)'}
							title="{formatWhen(c.a, ko)} · {ko ? c.c.ko : c.c.en}"
							aria-label="{formatWhen(c.a, ko)}, {ko ? c.c.ko : c.c.en}"
							onclick={() => jump(Math.floor(c.a * 12 + 1e-6) / 12)}
						></button>
					{/each}
				</div>
			{/if}
			<div class="lane peaks">
				{#each BORDER_PEAKS.filter((p) => within(p.year)) as p, i (`${p.polity}:${p.year}`)}
					<button
						type="button"
						class={['peak', { low: i % 2 === 1, reached: p.year <= shown }]}
						style:left="{at(p.year)}%"
						style:--c={POLITIES[p.polity].color}
						title="{yr(p.year)} · {ko ? p.ko : p.en}"
						aria-label={ko ? `${polityName(p.polity, p.year).korean} 전성기, ${yr(p.year)}` : `${polityName(p.polity, p.year).label} at its height, ${yr(p.year)}`}
						onclick={() => jump(p.year)}
					>
						<span class="peak-name">{ko ? polityName(p.polity, p.year).korean : polityName(p.polity, p.year).label}</span>
					</button>
				{/each}
			</div>
		</div>
	</div>
</div>

<style lang="scss">
	/* Motion: one family. Strong ease-out for anything that responds to the user, nothing over 200ms. */
	.timeline {
		--tl-ease: cubic-bezier(0.23, 1, 0.32, 1);
		--tl-rail: 4px;
		--tl-pad: 0.5rem;
		--tl-ring: rgb(8 8 10);
		:global(html[data-theme='light']) & {
			--tl-ring: rgb(255 252 246);
		}
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		padding: 0.6rem 0.2rem 0.2rem;
		user-select: none;
		-webkit-user-select: none;
		&.pill {
			width: 100%;
			gap: 0;
			padding: 0.15rem 0.15rem 0;
		}
	}

	.body {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		min-width: 0;
	}

	.bars {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		min-width: 0;
	}

	.timeline.pill .body {
		display: grid;
		grid-template-columns: minmax(9.5rem, 13rem) minmax(0, 1fr);
		align-items: start;
		gap: 0.2rem 1rem;
	}

	.timeline.pill .bars {
		gap: 0.4rem;
	}

	/* —— the readout —— */

	.readout {
		display: flex;
		align-items: baseline;
		gap: 0.65rem;
		min-width: 0;
	}

	.timeline.pill .readout {
		flex-direction: column;
		align-items: flex-start;
		gap: 0.2rem;
	}

	.yearline {
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		flex: 0 0 auto;
	}

	.play {
		position: relative;
		flex: 0 0 auto;
		display: grid;
		place-items: center;
		width: 1.9rem;
		height: 1.9rem;
		padding: 0;
		border: 1px solid var(--hairline);
		border-radius: 50%;
		background: color-mix(in srgb, var(--fg-strong) 4%, transparent);
		color: var(--fg-strong);
		cursor: pointer;
		transition:
			transform 160ms var(--tl-ease),
			background-color 150ms ease,
			border-color 150ms ease;
		& svg {
			width: 0.7rem;
			height: 0.7rem;
			fill: currentColor;
		}
		&:active {
			transform: scale(0.94);
		}
		@media (hover: hover) and (pointer: fine) {
			&:hover {
				border-color: color-mix(in srgb, var(--gold) 60%, transparent);
				background: color-mix(in srgb, var(--gold) 14%, transparent);
			}
		}
	}

	.year {
		display: inline-flex;
		align-items: baseline;
		gap: 0.28rem;
		flex: 0 0 auto;
		min-width: 6.2rem;
		font-family: var(--serif);
		font-size: 1.95rem;
		font-weight: 560;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.03em;
		line-height: 1;
		color: var(--fg-strong);
		& :global(number-flow-svelte) {
			font: inherit;
			letter-spacing: inherit;
			--number-flow-mask-height: 0.12em;
		}
	}

	.unit {
		font-size: 0.42em;
		font-weight: 600;
		letter-spacing: 0.06em;
		color: var(--fg-dim);
	}

	/* The age (or the story's phase) the year sits in, keyed to its band by a dot of the band's colour. */
	.era-now {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		flex: 0 0 auto;
		font-size: 0.7rem;
		font-weight: 650;
		letter-spacing: 0.02em;
		color: var(--fg-strong);
		&::before {
			content: '';
			width: 0.45rem;
			height: 0.45rem;
			border-radius: 50%;
			background: var(--c, var(--gold));
			box-shadow: 0 0 0 2px color-mix(in srgb, var(--c, var(--gold)) 25%, transparent);
		}
	}

	.event {
		flex: 1 1 auto;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.78rem;
		color: var(--fg-dim);
	}

	.timeline.pill .event {
		white-space: normal;
		display: -webkit-box;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		-webkit-box-orient: vertical;
		line-height: 1.3;
	}

	.event-year {
		margin-right: 0.35rem;
		font-size: 0.68rem;
		font-variant-numeric: tabular-nums;
		color: var(--fg-faint);
	}

	/* —— the span: one segmented control —— */

	.ranges {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.15rem;
		align-self: flex-start;
		padding: 0.15rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: color-mix(in srgb, var(--fg-strong) 3%, transparent);
	}

	.range {
		padding: 0.2rem 0.7rem;
		border: none;
		border-radius: 999px;
		background: transparent;
		font: inherit;
		font-size: 0.68rem;
		font-weight: 550;
		color: var(--fg-faint);
		cursor: pointer;
		transition:
			transform 160ms var(--tl-ease),
			background-color 150ms ease,
			color 150ms ease;
		&:active {
			transform: scale(0.96);
		}
		@media (hover: hover) and (pointer: fine) {
			&:hover {
				color: var(--fg-strong);
			}
		}
		&[aria-pressed='true'] {
			color: var(--fg-strong);
			background: color-mix(in srgb, var(--gold) 22%, transparent);
			box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 45%, transparent);
		}
		&.later[aria-pressed='true'] {
			background: color-mix(in srgb, #9b2c2c 26%, transparent);
			box-shadow: inset 0 0 0 1px color-mix(in srgb, #9b2c2c 70%, transparent);
		}
	}

	.custom {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0 0.4rem 0 0.2rem;
		font-size: 0.7rem;
		color: var(--fg-faint);
		& input {
			width: 4.6rem;
			padding: 0.15rem 0.4rem;
			border: 1px solid var(--hairline);
			border-radius: 999px;
			background: transparent;
			font: inherit;
			font-size: 0.72rem;
			font-variant-numeric: tabular-nums;
			color: var(--fg-strong);
		}
		& .hint {
			font-size: 0.62rem;
		}
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	/* —— the ages (or phases) as bands —— */

	.eras {
		position: relative;
		height: 1.3rem;
		margin: 0 var(--tl-pad);
	}

	.era {
		position: absolute;
		top: 0;
		height: 100%;
		padding: 0 0.4rem;
		overflow: hidden;
		border: none;
		/* a hairline of air between bands, without moving a pixel of layout */
		clip-path: inset(0 1px round 5px);
		background: color-mix(in srgb, var(--c, var(--fg)) 42%, #15110b);
		/* a peer age's three or two crowns share the band as one gradient */
		&.grad {
			background: var(--grad);
		}
		/*
		 * the unification wars, where our story is: a glow, not an outline, so the eye finds it first. The
		 * hairline clip that parts the bands would cut a glow off, so this band's clip is left wide.
		 */
		&.hot {
			clip-path: inset(-24px -24px -24px -24px round 5px);
			border-radius: 5px;
			box-shadow:
				0 0 10px 1px rgb(255 140 70 / 0.85),
				0 0 26px 5px rgb(255 90 40 / 0.45);
			z-index: 1;
		}
		&.hot span {
			font-weight: 800;
			text-shadow: 0 0 6px rgb(255 160 90 / 0.8);
		}
		color: color-mix(in srgb, #fff 82%, var(--c, #fff));
		font: inherit;
		font-size: 0.6rem;
		font-weight: 650;
		letter-spacing: 0;
		line-height: 1.3rem;
		text-align: left;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color 180ms ease,
			color 180ms ease;
		& span {
			display: block;
			overflow: hidden;
			text-overflow: ellipsis;
		}
		&.now {
			background: var(--c, var(--gold));
			&.grad {
				background: var(--grad);
			}
			color: #fff;
			text-shadow: 0 1px 2px rgb(0 0 0 / 0.35);
		}
		@media (hover: hover) and (pointer: fine) {
			&:not(.now):hover {
				background: color-mix(in srgb, var(--c, var(--fg)) 62%, #15110b);
			}
		}
	}

	:global(html[data-theme='light']) .era:not(.now) {
		background: color-mix(in srgb, var(--c, var(--fg)) 30%, #f4efe4);
		color: color-mix(in srgb, var(--c, #000) 70%, #1a140c);
	}
	/* a gradient band keeps its gradient on paper too, a little paler */
	:global(html[data-theme='light']) .era.grad:not(.now) {
		background: var(--grad);
		filter: saturate(0.85) brightness(1.08);
	}

	/* —— the track —— */

	.track {
		position: relative;
		height: 1.5rem;
		cursor: pointer;
		touch-action: none;
		outline: none;
		&:focus-visible .thumb {
			box-shadow:
				0 0 0 2.5px var(--tl-ring),
				0 0 0 5px color-mix(in srgb, var(--gold) 55%, transparent);
		}
	}

	.dragging .track {
		cursor: grabbing;
	}

	/* Lanes, rail and knob share the range input's inner width, so a year sits under the knob. */

	.lane,
	.tl-rail,
	.mover {
		position: absolute;
		left: var(--tl-pad);
		right: var(--tl-pad);
	}

	.lane:first-child {
		top: 50%;
		height: 0.7rem;
		translate: 0 -50%;
	}

	.tl-rail {
		top: 50%;
		height: var(--tl-rail);
		translate: 0 -50%;
		border-radius: 999px;
		background: color-mix(in srgb, var(--fg-strong) 14%, transparent);
		overflow: hidden;
		pointer-events: none;
	}

	.fill {
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background: linear-gradient(90deg, color-mix(in srgb, var(--gold) 55%, transparent), var(--gold));
		transform-origin: left center;
		transition: transform 180ms var(--tl-ease);
	}

	.mover {
		top: 50%;
		height: 0;
		pointer-events: none;
		transition: transform 180ms var(--tl-ease);
	}

	/* Track phase: the knob is the pointer. No easing while it is held. */
	.dragging .fill,
	.dragging .mover {
		transition: none;
	}

	.thumb {
		position: absolute;
		left: 0;
		top: 0;
		width: 0.95rem;
		height: 0.95rem;
		border-radius: 50%;
		background: var(--gold);
		box-shadow:
			0 0 0 2.5px var(--tl-ring),
			0 1px 6px rgb(0 0 0 / 0.3);
		translate: -50% -50%;
		transition: transform 150ms var(--tl-ease);
	}

	.dragging .thumb {
		transform: scale(1.22);
	}

	/* The chronicle's own years, a soft gold band behind the rail. */

	.story {
		position: absolute;
		top: 0;
		height: 100%;
		padding: 0;
		border: none;
		border-radius: 999px;
		background: color-mix(in srgb, var(--gold) 24%, transparent);
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 45%, transparent);
		cursor: pointer;
	}

	input[type='range'] {
		position: absolute;
		inset: 0;
		width: 100%;
		margin: 0;
		opacity: 0;
		pointer-events: none;
	}

	.ticks {
		top: calc(50% + var(--tl-rail) / 2 + 2px);
		height: 0.4rem;
	}

	.tick {
		position: absolute;
		top: 0;
		width: 2px;
		height: 100%;
		padding: 0;
		border: none;
		border-radius: 1px;
		translate: -50% 0;
		background: var(--fg-faint);
		opacity: 0.45;
		cursor: pointer;
		/* a 16px target round a 2px mark */
		&::before {
			content: '';
			position: absolute;
			inset: -0.45rem -7px;
		}
		&.past {
			background: var(--gold);
			opacity: 0.85;
		}
		@media (hover: hover) and (pointer: fine) {
			&:hover {
				opacity: 1;
			}
		}
	}

	/* The story's dated moments: turning points stand taller, in their side's colour. */
	.tick.moment {
		opacity: 0.35;
		height: 60%;
		top: 20%;
		&.key {
			width: 3px;
			height: 140%;
			top: -20%;
			background: var(--c);
			opacity: 0.55;
		}
		&.past {
			background: var(--gold);
			opacity: 0.8;
		}
		&.key.past {
			background: var(--c);
			opacity: 1;
		}
	}

	/* The story's campaigns: a thin bar each, stacked when they overlap. */
	.campaigns {
		position: relative;
		left: auto;
		right: auto;
		margin: 0.1rem var(--tl-pad) 0;
		height: 20px;
	}
	.camp {
		position: absolute;
		height: 3px;
		min-width: 3px;
		padding: 0;
		border: none;
		border-radius: 2px;
		background: var(--c);
		opacity: 0.45;
		cursor: pointer;
		transition: opacity 150ms ease;
		&::before {
			content: '';
			position: absolute;
			inset: -3px 0;
		}
		&.now {
			opacity: 1;
			box-shadow: 0 0 6px var(--c);
		}
		@media (hover: hover) and (pointer: fine) {
			&:hover {
				opacity: 1;
			}
		}
	}

	.month {
		margin-left: 0.35rem;
		font-size: 0.4em;
		align-self: center;
		font-weight: 600;
		color: var(--gold);
		letter-spacing: 0.02em;
	}

	/* Each kingdom's height: a coloured peak with its name beneath. */

	.peaks {
		position: relative;
		left: auto;
		right: auto;
		margin: 0 var(--tl-pad);
		height: 2.1rem;
	}

	/* Neighbouring peaks alternate rows so their names never collide. */

	.peak.low .peak-name {
		margin-top: 0.6rem;
	}

	.peak {
		position: absolute;
		top: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.1rem;
		padding: 0;
		border: none;
		background: none;
		translate: -50% 0;
		font: inherit;
		cursor: pointer;
		opacity: 0.5;
		transition: opacity 200ms ease;
		&::before {
			content: '';
			width: 0;
			height: 0;
			border-left: 5px solid transparent;
			border-right: 5px solid transparent;
			border-bottom: 7px solid var(--c);
		}
		&.reached {
			opacity: 1;
		}
		@media (hover: hover) and (pointer: fine) {
			&:hover {
				opacity: 1;
			}
		}
	}

	.peak-name {
		font-size: 0.55rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		white-space: nowrap;
		color: color-mix(in srgb, var(--c) 65%, var(--fg-strong));
		:global(html[data-theme='light']) & {
			color: color-mix(in srgb, var(--c) 75%, #17150e);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.fill,
		.mover,
		.thumb,
		.play,
		.range {
			transition: none;
		}
	}

	@media (max-width: 1023px) {
		.timeline {
			padding: 0.35rem 0 0.15rem;
		}
		.play {
			width: 2.5rem;
			height: 2.5rem;
			& svg {
				width: 0.85rem;
				height: 0.85rem;
			}
		}
		.range {
			min-height: 2.15rem;
			padding: 0.35rem 0.8rem;
			font-size: 0.78rem;
		}
		.track {
			height: 2.5rem;
		}
		.thumb {
			width: 1.15rem;
			height: 1.15rem;
		}
		.event {
			white-space: normal;
			line-height: 1.3;
		}
	}
</style>
