<script lang="ts">
	import { tick } from 'svelte';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import {
		ART,
		ASTERIX_COMEDY,
		ASTERIX_MYSTIC,
		ASTERIX_WORLD,
		FACETS,
		INSPIRATIONS,
		INTENTIONS,
		type Art,
		type FacetId,
		type Status
	} from '$lib/data/inspo';

	const STATUS: Record<Status, string> = { story: 'In the story', aim: 'To develop' };
	const SURE = { certain: '', probable: 'Attribution probable', unknown: 'Not identified' } as const;

	type Sort = 'year' | 'artist' | 'nation' | 'title';
	const SORTS: { id: Sort; label: string }[] = [
		{ id: 'year', label: 'Oldest first' },
		{ id: 'artist', label: 'Artist' },
		{ id: 'nation', label: 'Nation' },
		{ id: 'title', label: 'Title' }
	];

	let picked = $state<Partial<Record<FacetId, string[]>>>({});
	let query = $state('');
	let sort = $state<Sort>('year');
	let open = $state<Art | null>(null);
	let dialog = $state<HTMLDialogElement>();
	let gallery = $state<HTMLElement>();

	const facet = (id: FacetId) => FACETS.find((f) => f.id === id)!;

	function matches(a: Art, skip?: FacetId): boolean {
		for (const f of FACETS) {
			if (f.id === skip) continue;
			const want = picked[f.id];
			if (want?.length && !f.get(a).some((v) => want.includes(v))) return false;
		}
		const q = query.trim().toLowerCase();
		if (!q) return true;
		const hay = [a.title, a.artist, a.date, a.where ?? '', a.about, a.echo.text, ...FACETS.flatMap((f) => f.get(a))].join(' ').toLowerCase();
		return q.split(/\s+/).every((w) => hay.includes(w));
	}

	const shown = $derived.by(() => {
		const list = ART.filter((a) => matches(a));
		const by: Record<Sort, (a: Art, b: Art) => number> = {
			year: (a, b) => a.year - b.year,
			artist: (a, b) => a.artist.localeCompare(b.artist) || a.year - b.year,
			nation: (a, b) => a.nation[0].localeCompare(b.nation[0]) || a.year - b.year,
			title: (a, b) => a.title.localeCompare(b.title)
		};
		return list.sort(by[sort]);
	});

	/** Each facet's values with how many works would show if that value were added. */
	const options = $derived(
		FACETS.map((f) => {
			const counts = new Map<string, number>();
			for (const a of ART) for (const v of f.get(a)) counts.set(v, counts.get(v) ?? 0);
			for (const a of ART) if (matches(a, f.id)) for (const v of f.get(a)) counts.set(v, (counts.get(v) ?? 0) + 1);
			const values = [...counts].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
			return { id: f.id, label: f.label, values };
		})
	);

	const active = $derived(FACETS.flatMap((f) => (picked[f.id] ?? []).map((v) => ({ id: f.id, v }))));

	function toggle(id: FacetId, v: string) {
		const now = picked[id] ?? [];
		picked = { ...picked, [id]: now.includes(v) ? now.filter((x) => x !== v) : [...now, v] };
	}

	function only(id: FacetId, v: string) {
		picked = { [id]: [v] };
		query = '';
		open = null;
		dialog?.close();
		void tick().then(() => gallery?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
	}

	function clear() {
		picked = {};
		query = '';
	}

	function show(a: Art) {
		open = a;
		if (!dialog?.open) dialog?.showModal();
	}

	function step(d: number) {
		if (!open) return;
		const i = shown.findIndex((a) => a.id === open!.id);
		const next = shown[(i + d + shown.length) % shown.length];
		if (next) open = next;
	}

	function onkey(e: KeyboardEvent) {
		if (!open) return;
		if (e.key === 'ArrowRight') step(1);
		if (e.key === 'ArrowLeft') step(-1);
	}

	const worksFor = (id: string) => ART.filter((a) => a.inspo.includes(id));
	const asterix = INSPIRATIONS.find((i) => i.id === 'asterix')!;
</script>

<svelte:head>
	<title>Inspirations · King for All</title>
	<meta
		name="description"
		content="What King for All is for, what it draws on (Tolkien, Olympus, the Epic Cycle, Wagner, the Three Kingdoms, Asterix), and a gallery of the art it measures itself against."
	/>
</svelte:head>

<svelte:window onkeydown={onkey} />

<main class="inspo">
	<SiteNavSpace />

	<article class="column">
		<h1>Inspirations <span class="ko" lang="ko">영감</span></h1>
		<p class="lede">
			King for All is a mythology for Korea. This page says what it is for, what it draws on, and which
			pictures it measures itself against.
		</p>

		<h2 class="part">What this is for</h2>
		<ol class="intents">
			{#each INTENTIONS as it, i (it.title)}
				<li>
					<span class="n">{i + 1}</span>
					<div>
						<h3>{it.title} <span class="ko" lang="ko">{it.ko}</span></h3>
						<p>{it.body}</p>
					</div>
				</li>
			{/each}
		</ol>

		<h2 class="part">The Asterix model</h2>
		<section class="asterix">
			<p>
				Asterix is one of the biggest models for the tone of the whole. A few winged-helmet barbarians hold out
				against a universal empire, and the comedy comes from nations, their manners and their gods. Swap Gaul
				for the Samhan and Rome for China and most of it carries straight over. Rows marked
				<span class="chip story">{STATUS.story}</span> already have a place in the script;
				<span class="chip aim">{STATUS.aim}</span> marks ones still to write in.
			</p>

			<h3>The world</h3>
			<div class="pairs">
				{#each ASTERIX_WORLD as p (p.theirs)}
					<div class="pair">
						<p class="theirs">{p.theirs}</p>
						<p class="arrow" aria-hidden="true">→</p>
						<div class="ours">
							<p><strong>{p.ours}</strong> <span class="chip {p.status}">{STATUS[p.status]}</span></p>
							<p class="note">{p.note}</p>
						</div>
					</div>
				{/each}
			</div>

			<h3>Druids, potion and the old gods</h3>
			<div class="pairs">
				{#each ASTERIX_MYSTIC as p (p.theirs)}
					<div class="pair">
						<p class="theirs">{p.theirs}</p>
						<p class="arrow" aria-hidden="true">→</p>
						<div class="ours">
							<p><strong>{p.ours}</strong> <span class="chip {p.status}">{STATUS[p.status]}</span></p>
							<p class="note">{p.note}</p>
						</div>
					</div>
				{/each}
			</div>

			<h3>The comedy</h3>
			<ul class="comedy">
				{#each ASTERIX_COMEDY as line, i (i)}
					<li>{line}</li>
				{/each}
			</ul>
			<p class="more">
				<button type="button" class="link" onclick={() => only('inspo', asterix.name)}>
					See the pictures that go with it ({worksFor('asterix').length})
				</button>
			</p>
		</section>

		<h2 class="part">Inspirations, by aspect</h2>
	</article>

	<ul class="aspects">
		{#each INSPIRATIONS as ins (ins.id)}
			{@const works = worksFor(ins.id)}
			<li class="aspect" class:big={ins.big}>
				<p class="kicker">{ins.aspect}</p>
				<h3>{ins.name}</h3>
				<p class="works">{ins.works}</p>
				<dl>
					<dt>What we take</dt>
					<dd>{ins.take}</dd>
					<dt>Where it shows</dt>
					<dd>{ins.ours}</dd>
				</dl>
				{#if works.length}
					<button type="button" class="thumbs" onclick={() => only('inspo', ins.name)} aria-label="Show the {works.length} pictures for {ins.name}">
						{#each works.slice(0, 5) as w (w.id)}
							<img src={w.src} alt="" loading="lazy" />
						{/each}
						<span class="count">{works.length} {works.length === 1 ? 'picture' : 'pictures'}</span>
					</button>
				{/if}
			</li>
		{/each}
	</ul>

	<section class="gallery" bind:this={gallery} aria-labelledby="gallery-h">
		<header class="gallery-head">
			<h2 class="part" id="gallery-h">Gallery</h2>
			<p class="lede">
				{ART.length} works the author collected. Each one is tagged by artist, nation, era, myth, theme and medium,
				and says what it calls back to in King for All.
			</p>
		</header>

		<div class="tools">
			<input class="search" type="search" placeholder="Search titles, painters, myths…" bind:value={query} aria-label="Search the gallery" />
			<label class="sort">
				<span>Sort</span>
				<select bind:value={sort}>
					{#each SORTS as s (s.id)}
						<option value={s.id}>{s.label}</option>
					{/each}
				</select>
			</label>
		</div>

		<div class="facets">
			{#each options as f (f.id)}
				{@const n = picked[f.id]?.length ?? 0}
				<details open={f.id === 'myth' || f.id === 'nation' || n > 0}>
					<summary>{f.label}{#if n}<span class="badge">{n}</span>{/if}</summary>
					<div class="chips">
						{#each f.values as [v, c] (v)}
							{@const on = picked[f.id]?.includes(v) ?? false}
							<button type="button" class="tag" class:on disabled={!on && c === 0} aria-pressed={on} onclick={() => toggle(f.id, v)}>
								{v}<span class="c">{c}</span>
							</button>
						{/each}
					</div>
				</details>
			{/each}
		</div>

		<p class="status" aria-live="polite">
			{shown.length} of {ART.length}
			{#each active as a (a.id + a.v)}
				<button type="button" class="tag on small" onclick={() => toggle(a.id, a.v)} aria-label="Remove {facet(a.id).label}: {a.v}">
					{a.v} ×
				</button>
			{/each}
			{#if active.length || query}
				<button type="button" class="link" onclick={clear}>Clear all</button>
			{/if}
		</p>

		<ul class="grid">
			{#each shown as a (a.id)}
				<li>
					<button type="button" class="card" onclick={() => show(a)}>
						<img src={a.src} alt={a.title} loading="lazy" />
						<span class="cap">
							<span class="t">{a.title}</span>
							<span class="by">{a.artist} · {a.date}</span>
							<span class="echo {a.echo.kind}">{a.echo.text}</span>
						</span>
					</button>
				</li>
			{:else}
				<li class="empty">Nothing matches. <button type="button" class="link" onclick={clear}>Clear the filters</button></li>
			{/each}
		</ul>
	</section>
</main>

<dialog
	class="viewer"
	bind:this={dialog}
	onclose={() => (open = null)}
	onclick={(e) => {
		if (e.target === dialog) dialog?.close();
	}}
>
	{#if open}
		<div class="view">
			<figure>
				<img src={open.src} alt={open.title} />
			</figure>
			<div class="info">
				<p class="kicker">{open.artist} · {open.date}</p>
				<h2>{open.title}</h2>
				{#if open.sure !== 'certain'}<p class="sure">{SURE[open.sure]}</p>{/if}
				<p>{open.about}</p>
				{#if open.where}<p class="where">{open.where}</p>{/if}
				<div class="echo-box {open.echo.kind}">
					<p class="kicker">{open.echo.kind === 'story' ? 'In King for All' : 'What we want from it'}</p>
					<p>{open.echo.text}</p>
				</div>
				<dl class="tags">
					{#each FACETS as f (f.id)}
						<dt>{f.label}</dt>
						<dd>
							{#each f.get(open) as v (v)}
								<button type="button" class="tag small" onclick={() => only(f.id, v)}>{v}</button>
							{/each}
						</dd>
					{/each}
				</dl>
				<div class="nav">
					<button type="button" onclick={() => step(-1)} aria-label="Previous">←</button>
					<button type="button" onclick={() => step(1)} aria-label="Next">→</button>
					<button type="button" onclick={() => dialog?.close()}>Close</button>
				</div>
			</div>
		</div>
	{/if}
</dialog>

<style lang="scss">
	.inspo {
		min-height: 100dvh;
		padding: 0 max(1rem, env(safe-area-inset-right, 0px) + 1rem) calc(5rem + var(--tabbar-space, 0px)) max(1rem, env(safe-area-inset-left, 0px) + 1rem);
		color: var(--fg);
	}

	.column {
		max-width: var(--script-measure);
		margin-inline: auto;
	}

	.aspects,
	.gallery {
		max-width: 76rem;
		margin-inline: auto;
	}

	h1 {
		margin: 3rem 0 1rem;
		font-family: var(--serif);
		font-size: clamp(2rem, 4vw, 2.8rem);
		font-weight: 500;
		line-height: 1.05;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
	}

	.ko {
		font-size: 0.55em;
		color: var(--fg-faint);
		margin-left: 0.3em;
		font-weight: 400;
	}

	.lede {
		font-size: 1.1rem;
		line-height: 1.55;
		color: var(--fg-dim);
	}

	.part {
		margin: 4rem 0 1rem;
		padding-top: 2rem;
		border-top: 1px solid var(--hairline);
		font-family: var(--serif);
		font-size: 1.6rem;
		font-weight: 500;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
	}

	h3 {
		margin: 0 0 0.3rem;
		font-family: var(--ui);
		font-size: 1rem;
		font-weight: 600;
		letter-spacing: var(--tracking-ui);
		color: var(--fg-strong);
	}

	p {
		line-height: 1.6;
	}

	/* ------------------------------------------------ intentions */

	.intents {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 1.25rem;

		li {
			display: grid;
			grid-template-columns: 2rem 1fr;
			gap: 0.75rem;
		}

		.n {
			font-family: var(--serif);
			font-size: 1.6rem;
			line-height: 1;
			color: var(--gold);
		}

		p {
			margin: 0;
			color: var(--fg-dim);
		}
	}

	/* ------------------------------------------------ asterix */

	.asterix {
		h3 {
			margin-top: 2rem;
		}
	}

	.pairs {
		display: grid;
		border-top: 1px solid var(--hairline);
	}

	.pair {
		display: grid;
		grid-template-columns: minmax(7rem, 0.8fr) 1.2rem 2fr;
		gap: 0.6rem;
		padding: 0.8rem 0;
		border-bottom: 1px solid var(--hairline);

		p {
			margin: 0;
		}

		.theirs {
			font-family: var(--serif);
			font-style: italic;
			color: var(--fg-dim);
		}

		.arrow {
			color: var(--fg-faint);
		}

		.ours strong {
			color: var(--fg-strong);
			font-weight: 600;
		}

		.note {
			margin-top: 0.2rem;
			font-size: 0.92rem;
			color: var(--fg-dim);
		}

		@media (max-width: 34rem) {
			grid-template-columns: 1fr;
			gap: 0.15rem;

			.arrow {
				display: none;
			}
		}
	}

	.chip {
		display: inline-block;
		margin-left: 0.25rem;
		padding: 0.05rem 0.5rem;
		border-radius: var(--radius-pill, 999px);
		font-family: var(--ui);
		font-size: 0.7rem;
		font-weight: 600;
		letter-spacing: var(--tracking-ui);
		vertical-align: 0.1em;
		white-space: nowrap;

		&.story {
			background: color-mix(in srgb, var(--gold) 22%, transparent);
			color: var(--fg-strong);
		}

		&.aim {
			border: 1px dashed var(--fg-faint);
			color: var(--fg-dim);
		}
	}

	.comedy {
		padding-left: 1.2rem;

		li {
			margin: 0.5rem 0;
			line-height: 1.6;
			color: var(--fg-dim);
		}
	}

	.link {
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		font-family: var(--ui);
		font-weight: var(--weight-link, 600);
		color: var(--fg-strong);
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}

	/* ------------------------------------------------ inspirations */

	.aspects {
		list-style: none;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
		gap: 1rem;
	}

	.aspect {
		display: flex;
		flex-direction: column;
		padding: 1.1rem 1.2rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-panel, 14px);
		background: var(--panel);

		&.big {
			grid-column: 1 / -1;
			background: color-mix(in srgb, var(--gold) 9%, var(--panel));
			border-color: color-mix(in srgb, var(--gold) 45%, var(--hairline));

			h3 {
				font-family: var(--serif);
				font-size: 1.5rem;
				font-weight: 500;
			}
		}

		h3 {
			font-size: 1.05rem;
		}

		.works {
			margin: 0 0 0.6rem;
			font-size: 0.88rem;
			font-style: italic;
			color: var(--fg-faint);
		}

		dl {
			margin: 0 0 0.8rem;
		}

		dt {
			font-family: var(--ui);
			font-size: 0.7rem;
			font-weight: 600;
			text-transform: uppercase;
			letter-spacing: var(--tracking-micro, 0.08em);
			color: var(--fg-faint);
		}

		dd {
			margin: 0.1rem 0 0.5rem;
			line-height: 1.5;
			color: var(--fg-dim);
		}
	}

	.kicker {
		margin: 0 0 0.2rem;
		font-family: var(--ui);
		font-size: 0.72rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: var(--tracking-micro, 0.08em);
		color: var(--fg-faint);
	}

	.thumbs {
		margin-top: auto;
		display: flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		color: var(--fg-dim);
		font-family: var(--ui);
		font-size: 0.8rem;

		img {
			width: 2.6rem;
			height: 2.6rem;
			object-fit: cover;
			border-radius: 6px;
		}

		.count {
			margin-left: 0.4rem;
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}

		&:hover img {
			filter: brightness(1.1);
		}
	}

	/* ------------------------------------------------ gallery */

	.gallery-head .lede {
		max-width: var(--script-measure);
	}

	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		margin: 1rem 0 0.6rem;
	}

	.search {
		flex: 1 1 16rem;
		min-width: 0;
		padding: 0.55rem 0.9rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-pill, 999px);
		background: var(--panel);
		color: var(--fg-strong);
		font: inherit;
		font-family: var(--ui);
	}

	.sort {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-family: var(--ui);
		font-size: 0.85rem;
		color: var(--fg-dim);

		select {
			padding: 0.45rem 0.6rem;
			border: 1px solid var(--hairline);
			border-radius: var(--radius-control, 8px);
			background: var(--panel);
			color: var(--fg-strong);
			font: inherit;
		}
	}

	.facets {
		display: grid;
		gap: 0.2rem;

		details {
			border-bottom: 1px solid var(--hairline);
			padding: 0.35rem 0;
		}

		summary {
			cursor: pointer;
			font-family: var(--ui);
			font-size: 0.85rem;
			font-weight: 600;
			color: var(--fg-strong);
		}

		.badge {
			margin-left: 0.4rem;
			padding: 0 0.4rem;
			border-radius: 999px;
			background: var(--highlight);
			color: var(--on-highlight);
			font-size: 0.7rem;
		}
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		padding: 0.5rem 0 0.3rem;
	}

	.tag {
		display: inline-flex;
		align-items: baseline;
		gap: 0.35rem;
		padding: 0.25rem 0.65rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-pill, 999px);
		background: var(--panel);
		color: var(--fg);
		font-family: var(--ui);
		font-size: 0.8rem;
		cursor: pointer;

		.c {
			font-size: 0.7rem;
			color: var(--fg-faint);
		}

		&.on {
			background: var(--fg-strong);
			border-color: var(--fg-strong);
			color: var(--bg);

			.c {
				color: inherit;
				opacity: 0.7;
			}
		}

		&:disabled {
			opacity: 0.35;
			cursor: default;
		}

		&.small {
			padding: 0.15rem 0.55rem;
			font-size: 0.75rem;
		}
	}

	.status {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
		margin: 0.8rem 0;
		font-family: var(--ui);
		font-size: 0.85rem;
		color: var(--fg-dim);
	}

	.grid {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
		gap: 0.9rem;
	}

	.card {
		display: block;
		width: 100%;
		padding: 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-panel, 14px);
		overflow: hidden;
		background: var(--panel);
		color: inherit;
		text-align: left;
		cursor: zoom-in;
		transition: transform var(--duration-fast, 0.15s) var(--ease, ease), box-shadow var(--duration-fast, 0.15s) var(--ease, ease);

		height: 100%;

		img {
			display: block;
			width: 100%;
			aspect-ratio: 4 / 3;
			object-fit: cover;
			background: #0b0b0c;
		}

		&:hover {
			transform: translateY(-2px);
			box-shadow: var(--shadow-lift);
		}
	}

	.cap {
		display: grid;
		gap: 0.2rem;
		padding: 0.7rem 0.85rem 0.85rem;

		.t {
			font-family: var(--serif);
			font-size: 1rem;
			line-height: 1.25;
			color: var(--fg-strong);
		}

		.by {
			font-family: var(--ui);
			font-size: 0.75rem;
			color: var(--fg-faint);
		}

		.echo {
			margin-top: 0.3rem;
			padding-left: 0.6rem;
			border-left: 2px solid var(--gold);
			font-size: 0.82rem;
			line-height: 1.45;
			color: var(--fg-dim);

			&.aim {
				border-left-style: dashed;
				border-left-color: var(--fg-faint);
			}
		}
	}

	.empty {
		font-family: var(--ui);
		color: var(--fg-dim);
	}

	/* ------------------------------------------------ viewer */

	.viewer {
		width: min(72rem, calc(100vw - 1.5rem));
		max-height: calc(100dvh - 1.5rem);
		padding: 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-panel, 14px);
		background: var(--bg-raised, var(--bg));
		color: var(--fg);
		box-shadow: var(--shadow-float);

		&::backdrop {
			background: rgb(0 0 0 / 0.7);
		}
	}

	.view {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(16rem, 1fr);
		max-height: calc(100dvh - 1.5rem);

		@media (max-width: 48rem) {
			grid-template-columns: 1fr;
			overflow-y: auto;
		}

		figure {
			margin: 0;
			display: grid;
			place-items: center;
			background: #0b0b0c;
			min-height: 0;

			img {
				max-width: 100%;
				max-height: calc(100dvh - 1.5rem);
				object-fit: contain;

				@media (max-width: 48rem) {
					max-height: 60dvh;
				}
			}
		}

		.info {
			padding: 1.3rem 1.4rem;
			overflow-y: auto;

			h2 {
				margin: 0 0 0.5rem;
				font-family: var(--serif);
				font-size: 1.5rem;
				font-weight: 500;
				line-height: 1.15;
				color: var(--fg-strong);
			}

			p {
				margin: 0 0 0.7rem;
			}
		}

		.sure {
			font-family: var(--ui);
			font-size: 0.78rem;
			color: var(--vermilion);
		}

		.where {
			font-size: 0.88rem;
			font-style: italic;
			color: var(--fg-faint);
		}
	}

	.echo-box {
		margin: 1rem 0;
		padding: 0.8rem 0.95rem;
		border-radius: var(--radius-control, 8px);
		background: color-mix(in srgb, var(--gold) 12%, transparent);

		&.aim {
			background: none;
			border: 1px dashed var(--fg-faint);
		}

		p:last-child {
			margin: 0;
			color: var(--fg-strong);
		}
	}

	.tags {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.35rem 0.8rem;
		margin: 0 0 1rem;

		dt {
			font-family: var(--ui);
			font-size: 0.72rem;
			color: var(--fg-faint);
			padding-top: 0.2rem;
		}

		dd {
			margin: 0;
			display: flex;
			flex-wrap: wrap;
			gap: 0.3rem;
		}
	}

	.nav {
		display: flex;
		gap: 0.4rem;

		button {
			padding: 0.4rem 0.9rem;
			border: 1px solid var(--hairline);
			border-radius: var(--radius-pill, 999px);
			background: var(--panel);
			color: var(--fg-strong);
			font-family: var(--ui);
			cursor: pointer;
		}

		button:last-child {
			margin-left: auto;
		}
	}
</style>
