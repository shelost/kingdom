<script lang="ts">
	/**
	 * The running chronicle beside the map (Heewon, 2026-12-10: "an optional right floating panel with a
	 * running list of key events and campaigns"; then "make the chronicle window more stylized and clearer,
	 * add images … currently way too text heavy").
	 *
	 * A scroll, not a list: chapters by phase (the story) or age (the wider spans), a spine down the side,
	 * each entry a short title with an icon for what kind of thing it was. Turning points are cards with an
	 * album painting or the faces of the people in them. The full sentence shows only on turning points and
	 * on the entry the timeline stands on, which is lit and kept in view. A click jumps there.
	 */
	import { BORDER_ERAS, BORDER_EVENTS, LATER_PHASES, POLITIES, STORY_PHASES, formatYear, type PolityId } from '$lib/borders';
	import { CAMPAIGNS, campaignSpan } from '$lib/campaigns';
	import { LATER_MOMENTS, STORY_MOMENTS, monthLabel, type MomentKind } from '$lib/storyChronicle';
	import { avatarOf, byId } from '$lib/people';
	import { optimizeSrc } from '$lib/img';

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

	type Entry = {
		key: string;
		idx: number;
		when: number;
		/** the year it is filed under (for the year marks down the spine) */
		y: number;
		jumpTo: number;
		title: string;
		text: string;
		date: string;
		color: string;
		icon: string;
		big: boolean;
		img?: string;
		faces: string[];
	};
	type Chapter = { key: string; title: string; years: string; color: string; entries: Entry[] };

	const KIND_ICON: Record<MomentKind, string> = {
		court: 'crown',
		battle: 'swords',
		fall: 'castle',
		treaty: 'handshake',
		death: 'deceased'
	};

	/** Turning points only, or everything. */
	let keyOnly = $state(false);

	const sideColor = (side: string) => POLITIES[side as PolityId]?.color ?? '#c9a24a';
	const monthStart = (w: number) => Math.floor(w * 12 + 1e-6) / 12;
	const face = (id: string, y: number) => {
		const p = byId.get(id);
		const src = p ? avatarOf(p, undefined, y) : null;
		return src ? optimizeSrc(src, 96) : null;
	};

	const chapters = $derived.by((): Chapter[] => {
		const out: Chapter[] = [];
		let idx = 0;
		if (span.monthly) {
			const phases = span.id === 'later' ? LATER_PHASES : STORY_PHASES;
			const moments = span.id === 'later' ? LATER_MOMENTS : STORY_MOMENTS;
			for (const ph of phases) {
				const last = ph === phases[phases.length - 1];
				const entries: Entry[] = [];
				for (const m of moments) {
					const y = Math.floor(m.when + 1e-6);
					if (y < ph.from || (last ? y > ph.to : y >= ph.to)) continue;
					if (keyOnly && !m.key) continue;
					entries.push({
						key: `m:${m.when}`,
						idx: idx++,
						when: m.when,
						y,
						jumpTo: monthStart(m.when),
						title: ko ? m.tk : m.t,
						text: ko ? m.ko : m.en,
						date: monthLabel(m.when, ko),
						color: sideColor(m.side),
						icon: KIND_ICON[m.kind],
						big: !!m.key,
						img: m.img ? optimizeSrc(m.img, 640) : undefined,
						faces: (m.who ?? []).map((id) => face(id, y)).filter((s): s is string => !!s).slice(0, 3)
					});
				}
				if (entries.length) out.push({ key: ph.en, title: ko ? ph.ko : ph.en, years: `${ph.from}–${ph.to}`, color: ph.color, entries });
			}
			return out;
		}
		const eras = BORDER_ERAS.filter((e) => e.to > span.from && e.from <= span.to);
		for (const era of eras) {
			const entries: Entry[] = [];
			const inEra = (y: number) => y >= Math.max(era.from, span.from) && y < Math.min(era.to, span.to + 1) && (era !== eras[eras.length - 1] || y <= span.to);
			for (const e of BORDER_EVENTS) {
				if (!inEra(e.year)) continue;
				const text = ko ? e.ko : e.en;
				const cut = text.indexOf(': ');
				entries.push({
					key: `e:${e.year}`,
					idx: 0,
					when: e.year,
					y: e.year,
					jumpTo: e.year,
					title: cut > 0 && cut < 60 ? text.slice(0, cut) : text,
					text: cut > 0 && cut < 60 ? text.slice(cut + 2) : '',
					date: formatYear(e.year, ko),
					color: era.color,
					icon: 'flag',
					big: true,
					faces: []
				});
			}
			if (!keyOnly) {
				for (const c of CAMPAIGNS) {
					const y = Math.floor(campaignSpan(c)[0]);
					if (!inEra(y)) continue;
					entries.push({
						key: `c:${c.id}`,
						idx: 0,
						when: y + 0.5,
						y,
						jumpTo: y,
						title: ko ? c.ko : c.en,
						text: c.battle ? (ko ? c.battle.ko : c.battle.en) : '',
						date: formatYear(y, ko),
						color: sideColor(c.side),
						icon: c.naval ? 'sailing' : 'swords',
						big: false,
						faces: []
					});
				}
			}
			entries.sort((a, b) => a.when - b.when);
			for (const e of entries) e.idx = idx++;
			if (entries.length) out.push({ key: era.en, title: ko ? era.ko : era.en, years: `${formatYear(era.from, ko)} – ${formatYear(era.to, ko)}`, color: era.color, entries });
		}
		return out;
	});

	/** The entry the timeline stands on: the last one at or before it (the whole month, or the whole year). */
	const current = $derived.by(() => {
		const t = span.monthly ? year + 1 / 12 - 1e-6 : Math.floor(year) + 0.999;
		let hit = -1;
		for (const ch of chapters) for (const e of ch.entries) if (e.when <= t) hit = e.idx;
		return hit;
	});
	const currentChapter = $derived(chapters.find((ch) => ch.entries.some((e) => e.idx === current))?.key);

	let scrollEl = $state<HTMLDivElement>();
	/* keep the lit entry in view, scrolling the scroll only (never the page) */
	$effect(() => {
		const i = current;
		const box = scrollEl;
		if (!box || i < 0) return;
		const row = box.querySelector<HTMLElement>(`[data-idx="${i}"]`);
		if (!row) return;
		const top = row.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
		if (top < box.scrollTop + 40 || top + row.offsetHeight > box.scrollTop + box.clientHeight - 16) {
			box.scrollTo({ top: Math.max(0, top - box.clientHeight * 0.3), behavior: 'smooth' });
		}
	});

	const title = $derived(
		span.id === 'later'
			? (ko ? '후삼국 일지' : 'Later 3 Kingdoms')
			: span.monthly
				? (ko ? '전쟁 일지' : 'The War by Month')
				: ko
					? '연대기'
					: 'The Chronicle'
	);
	const sub = $derived(span.monthly ? `${span.from} – ${span.to}` : `${formatYear(span.from, ko)} – ${formatYear(span.to, ko)}`);
</script>

<aside class="chron" aria-label={title}>
	<header class="head">
		<span class="seal" aria-hidden="true">史</span>
		<div class="titles">
			<h2>{title}</h2>
			<span class="sub">{sub}</span>
		</div>
		<div class="seg" role="group" aria-label={ko ? '보기' : 'Show'}>
			<button type="button" aria-pressed={keyOnly} onclick={() => (keyOnly = true)}>{ko ? '주요' : 'Key'}</button>
			<button type="button" aria-pressed={!keyOnly} onclick={() => (keyOnly = false)}>{ko ? '전부' : 'All'}</button>
		</div>
		<button type="button" class="x" onclick={onclose} aria-label={ko ? '닫기' : 'Close'}>
			<span class="material-symbols-outlined" aria-hidden="true">close</span>
		</button>
	</header>

	<div class="scroll" bind:this={scrollEl}>
		{#each chapters as ch (ch.key)}
			<section class={['chapter', { here: ch.key === currentChapter }]} style:--ch={ch.color}>
				<h3 class="ch-head">
					<span class="ch-name">{ch.title}</span>
					<span class="ch-years">{ch.years}</span>
				</h3>
				<ol class="spine">
					{#each ch.entries as e, j (e.key)}
						{#if j === 0 || ch.entries[j - 1].y !== e.y}
							<li class="yr" aria-hidden="true"><span>{e.y < 0 ? formatYear(e.y, ko) : ko ? `${e.y}년` : e.y}</span></li>
						{/if}
						{@const now = e.idx === current}
						<li class={[e.big ? 'card' : 'row', { now, past: e.idx < current, art: e.big && e.img }]} style:--c={e.color} data-idx={e.idx}>
							<button type="button" onclick={() => onjump(e.jumpTo)} aria-current={now ? 'step' : undefined}>
								<span class="mark" aria-hidden="true"><span class="material-symbols-outlined">{e.icon}</span></span>
								{#if e.big && e.img}
									<figure class="plate">
										<img src={e.img} alt="" loading="lazy" decoding="async" />
										<figcaption>
											<span class="date">{e.date}</span>
											<b class="title">{e.title}</b>
										</figcaption>
									</figure>
									<p class="text">{e.text}</p>
								{:else}
									<span class="body">
										<span class="line">
											<b class="title">{e.title}</b>
											<span class="date">{e.date}</span>
										</span>
										{#if e.text && (e.big || now)}
											<p class="text">{e.text}</p>
										{/if}
									</span>
									{#if e.faces.length}
										<span class="faces" aria-hidden="true">
											{#each e.faces as f (f)}
												<img src={f} alt="" loading="lazy" decoding="async" />
											{/each}
										</span>
									{/if}
								{/if}
							</button>
						</li>
					{/each}
				</ol>
			</section>
		{/each}
	</div>
</aside>

<style lang="scss">
	/* A hanji scroll by day, a lacquer box by night. The ink paintings sit on it as on paper. */
	.chron {
		--paper: #17130f;
		--paper-2: #100d0a;
		--ink: #f1e8d8;
		--ink-dim: #b9ad99;
		--ink-faint: #8a7f6e;
		--rule: rgb(201 162 74 / 0.28);
		--gold: #d6b056;
		--seal: #b8322a;
		--plate: #f4ede0;
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		border: 1px solid var(--rule);
		border-radius: 16px;
		background:
			radial-gradient(120% 60% at 100% 0%, rgb(214 176 86 / 0.08), transparent 60%),
			linear-gradient(180deg, var(--paper), var(--paper-2));
		box-shadow:
			0 18px 50px rgb(0 0 0 / 0.35),
			inset 0 0 0 1px rgb(255 255 255 / 0.03);
		color: var(--ink);
		overflow: hidden;
		:global(html[data-theme='light']) & {
			--paper: #f8f2e6;
			--paper-2: #efe6d4;
			--ink: #221b14;
			--ink-dim: #4f4436;
			--ink-faint: #8a7c68;
			--rule: rgb(120 90 40 / 0.22);
			--gold: #9a6f1c;
			--plate: transparent;
			box-shadow:
				0 18px 46px rgb(60 40 10 / 0.18),
				inset 0 0 0 1px rgb(255 255 255 / 0.5);
		}
	}

	/* —— the head: a red seal, the title, Key / All —— */
	.head {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.7rem 0.6rem 0.6rem 0.75rem;
		border-bottom: 1px solid var(--rule);
	}
	.seal {
		flex: none;
		display: grid;
		place-items: center;
		width: 2.1rem;
		height: 2.1rem;
		border-radius: 5px;
		background: var(--seal);
		color: #fbefe0;
		font-family: 'Stele Text', 'LXGW WenKai TC', 'Noto Serif TC', serif;
		font-size: 1.25rem;
		line-height: 1;
		box-shadow: inset 0 0 0 2px rgb(255 240 220 / 0.25);
		rotate: -4deg;
	}
	.titles {
		flex: 1 1 auto;
		min-width: 0;
		display: grid;
	}
	h2 {
		margin: 0;
		font-family: var(--serif);
		font-size: 1.02rem;
		font-weight: 600;
		letter-spacing: 0.01em;
		line-height: 1.15;
		color: var(--ink);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.sub {
		font-size: 0.68rem;
		letter-spacing: 0.12em;
		color: var(--gold);
		font-variant-numeric: tabular-nums;
	}
	.seg {
		flex: none;
		display: flex;
		padding: 2px;
		border: 1px solid var(--rule);
		border-radius: 999px;
		& button {
			height: 1.55rem;
			padding: 0 0.6rem;
			border: none;
			border-radius: 999px;
			background: transparent;
			color: var(--ink-faint);
			font-size: 0.7rem;
			font-weight: 600;
			cursor: pointer;
			transition:
				background-color 150ms ease,
				color 150ms ease;
			&[aria-pressed='true'] {
				background: var(--gold);
				color: var(--paper);
			}
		}
	}
	.x {
		flex: none;
		display: grid;
		place-items: center;
		width: 1.9rem;
		height: 1.9rem;
		padding: 0;
		border: 1px solid var(--rule);
		border-radius: 999px;
		background: transparent;
		color: var(--ink-dim);
		cursor: pointer;
		transition: scale 160ms cubic-bezier(0.23, 1, 0.32, 1);
		&:active {
			scale: 0.94;
		}
		& .material-symbols-outlined {
			font-size: 1.05rem;
		}
	}

	.scroll {
		flex: 1 1 auto;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 0 0 1.2rem;
		scrollbar-width: thin;
		scrollbar-color: var(--rule) transparent;
	}

	/* —— a chapter: the phase or age, in its colour, held at the top while its entries pass —— */
	.chapter {
		position: relative;
	}
	.ch-head {
		position: sticky;
		top: 0;
		z-index: 2;
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.5rem;
		margin: 0;
		padding: 0.6rem 0.85rem 0.45rem;
		background: linear-gradient(180deg, var(--paper) 70%, transparent);
		&::before {
			content: '';
			position: absolute;
			left: 0.85rem;
			right: 0.85rem;
			bottom: 0.3rem;
			height: 2px;
			border-radius: 2px;
			background: linear-gradient(90deg, var(--ch), transparent);
			opacity: 0.8;
		}
	}
	.ch-name {
		font-family: var(--serif);
		font-size: 0.82rem;
		font-weight: 650;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--ch);
		:global(html[data-theme='light']) & {
			filter: brightness(0.8) saturate(1.2);
		}
	}
	.ch-years {
		font-size: 0.66rem;
		color: var(--ink-faint);
		font-variant-numeric: tabular-nums;
	}

	/* —— the spine: a thin line down the left, a mark for each entry on it —— */
	.spine {
		position: relative;
		margin: 0;
		padding: 0.1rem 0.6rem 0.4rem 0.6rem;
		list-style: none;
		&::before {
			content: '';
			position: absolute;
			top: 0;
			bottom: 0;
			left: 1.55rem;
			width: 2px;
			background: linear-gradient(180deg, var(--ch), color-mix(in srgb, var(--ch) 25%, transparent));
			opacity: 0.35;
		}
	}
	.yr {
		position: relative;
		margin: 0.55rem 0 0.15rem;
		padding-left: 2.3rem;
		& span {
			font-family: var(--serif);
			font-size: 1.15rem;
			font-weight: 600;
			color: var(--ink);
			font-variant-numeric: lining-nums;
			letter-spacing: 0.02em;
		}
		&::before {
			content: '';
			position: absolute;
			left: 0.72rem;
			top: 50%;
			width: 0.45rem;
			height: 0.45rem;
			border-radius: 50%;
			translate: 0 -50%;
			background: var(--paper);
			border: 2px solid var(--ch);
		}
	}

	li.row,
	li.card {
		position: relative;
		& > button {
			position: relative;
			display: flex;
			align-items: flex-start;
			gap: 0.55rem;
			width: 100%;
			padding: 0.35rem 0.45rem 0.35rem 0.25rem;
			border: none;
			border-radius: 10px;
			background: transparent;
			color: inherit;
			text-align: left;
			cursor: pointer;
			transition: background-color 150ms ease;
			@media (hover: hover) and (pointer: fine) {
				&:hover {
					background: color-mix(in srgb, var(--ink) 5%, transparent);
				}
			}
		}
	}

	/* the mark on the spine: what kind of thing it was, in its side's colour */
	.mark {
		position: relative;
		z-index: 1;
		flex: none;
		display: grid;
		place-items: center;
		width: 1.6rem;
		height: 1.6rem;
		margin-left: 0.15rem;
		border-radius: 50%;
		background: var(--paper);
		border: 1.5px solid var(--c);
		color: var(--c);
		& .material-symbols-outlined {
			font-size: 0.92rem;
		}
	}
	.card .mark {
		background: var(--c);
		color: #fff;
		border-color: var(--c);
		box-shadow: 0 0 0 3px var(--paper);
	}

	.body {
		flex: 1 1 auto;
		min-width: 0;
		display: grid;
		gap: 0.15rem;
		padding-top: 0.12rem;
	}
	.line {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		min-width: 0;
	}
	.title {
		flex: 1 1 auto;
		min-width: 0;
		font-size: 0.82rem;
		font-weight: 600;
		line-height: 1.25;
		color: var(--ink);
	}
	.row .title {
		font-weight: 500;
		color: var(--ink-dim);
	}
	.card .title {
		font-family: var(--serif);
		font-size: 0.98rem;
		font-weight: 600;
	}
	.date {
		flex: none;
		font-size: 0.64rem;
		letter-spacing: 0.06em;
		color: var(--ink-faint);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.text {
		margin: 0;
		font-size: 0.74rem;
		line-height: 1.4;
		color: var(--ink-dim);
		display: -webkit-box;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.faces {
		flex: none;
		display: flex;
		padding-top: 0.05rem;
		& img {
			width: 1.85rem;
			height: 1.85rem;
			border-radius: 50%;
			object-fit: cover;
			object-position: 50% 12%;
			border: 2px solid var(--paper);
			box-shadow: 0 0 0 1px var(--c);
			background: var(--paper-2);
			& + img {
				margin-left: -0.55rem;
			}
		}
	}
	.card .faces img {
		width: 2.4rem;
		height: 2.4rem;
	}

	/* —— a turning point with a painting: the plate first, its title laid on it —— */
	li.art > button {
		flex-wrap: wrap;
		padding-bottom: 0.55rem;
	}
	li.art .mark {
		position: absolute;
		left: 0.4rem;
		top: 0.7rem;
	}
	.plate {
		position: relative;
		flex: 1 1 100%;
		margin: 0 0 0 2.15rem;
		aspect-ratio: 16 / 8.5;
		border-radius: 10px;
		overflow: hidden;
		background: var(--plate);
		box-shadow:
			0 0 0 1px var(--rule),
			0 8px 20px rgb(0 0 0 / 0.18);
		& img {
			position: absolute;
			inset: 0;
			width: 100%;
			height: 100%;
			object-fit: cover;
			/* the albums carry the title stamp top left: hang the painting from below it */
			object-position: 50% 78%;
			scale: 1.12;
			transform-origin: 60% 85%;
			transition: scale 500ms cubic-bezier(0.23, 1, 0.32, 1);
			:global(html[data-theme='light']) & {
				mix-blend-mode: multiply;
			}
		}
		& figcaption {
			position: absolute;
			left: 0;
			right: 0;
			bottom: 0;
			display: grid;
			gap: 0.05rem;
			padding: 1.6rem 0.75rem 0.55rem;
			background: linear-gradient(180deg, transparent, rgb(14 10 6 / 0.82));
		}
		& .title {
			color: #fff8ec;
			font-size: 1.08rem;
			text-shadow: 0 1px 8px rgb(0 0 0 / 0.5);
		}
		& .date {
			color: #f0cf7a;
		}
	}
	li.art .text {
		flex: 1 1 100%;
		margin: 0.45rem 0 0 2.15rem;
	}
	@media (hover: hover) and (pointer: fine) {
		li.art > button:hover .plate img {
			scale: 1.17;
		}
	}

	/* —— past entries fade a little; the one the timeline stands on is lit —— */
	.past {
		opacity: 0.6;
	}
	.now {
		opacity: 1;
		& > button {
			background: color-mix(in srgb, var(--c) 14%, transparent);
			box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 45%, transparent);
		}
		& .mark {
			box-shadow:
				0 0 0 3px var(--paper),
				0 0 0 5px color-mix(in srgb, var(--c) 55%, transparent);
		}
		& .title {
			color: var(--ink);
		}
		& .date {
			color: var(--gold);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.plate img {
			transition: none;
		}
	}
</style>
