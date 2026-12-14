<script lang="ts">
	import { resolve } from '$app/paths';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { reading } from '$lib/readingState.svelte';
	import { byId } from '$lib/people';
	import { wikiIdQuery } from '$lib/lifeArcView';
	import { chapters } from '$lib/story';
	import { READ_PATH } from '$lib/siteLinks';
	import { EP_QUERY } from '$lib/readingState.svelte';
	import { episodes, episodeTitleSlug } from '$lib/reading.svelte';
	import { CONCEPT_ART, CONCEPT_KINDS, conceptSrc, type ConceptArt, type ConceptKind } from '$lib/concept';

	type Tab = 'all' | ConceptKind;

	let tab = $state<Tab>('all');
	let open = $state<ConceptArt | null>(null);
	let dialog = $state<HTMLDialogElement | null>(null);
	const ko = $derived(reading.lang === 'ko');

	type Order = 'added' | 'time' | 'episode';
	const ORDERS: { id: Order; en: string; ko: string }[] = [
		{ id: 'time', en: 'Story order', ko: '이야기 순서' },
		{ id: 'added', en: 'As added', ko: '추가한 순서' },
		{ id: 'episode', en: 'By episode', ko: '회차별' }
	];
	let order = $state<Order>('time');

	/** Every chronicle episode by its English title: where it sits in the book, and how to open it. */
	const EPISODE = new Map(
		episodes.flatMap((ref, at) => {
			if (ref.kind !== 'entry') return [];
			const e = chapters[ref.chapterIndex]?.entries[ref.entryIndex];
			return e ? [[e.title, { at, title: e.title, ko: e.subtitle, year: e.year, slug: episodeTitleSlug(ref) }] as const] : [];
		})
	);
	const LAST = Number.MAX_SAFE_INTEGER;
	const yearOf = (a: ConceptArt) => a.year ?? LAST;
	const placeOf = (a: ConceptArt) => (a.episode ? (EPISODE.get(a.episode)?.at ?? LAST) : LAST);
	const yearLabel = (y: number) => (y < 0 ? `${-y} BC` : `${y}`);

	const picked = $derived(tab === 'all' ? CONCEPT_ART : CONCEPT_ART.filter((a) => a.kind === tab));
	/** The pictures in the chosen order. Ones with no year, or no episode, go last and keep the order they were added in. */
	const shown = $derived(
		order === 'time'
			? picked.toSorted((a, b) => yearOf(a) - yearOf(b))
			: order === 'episode'
				? picked.toSorted((a, b) => placeOf(a) - placeOf(b) || yearOf(a) - yearOf(b))
				: picked
	);
	/** One group per episode in reading order, when grouping by episode; otherwise a single group with no heading. */
	const groups = $derived.by(() => {
		if (order !== 'episode') return [{ key: 'all', ep: null, none: false, items: shown }];
		const out: { key: string; ep: ReturnType<typeof EPISODE.get> | null; none: boolean; items: ConceptArt[] }[] = [];
		for (const a of shown) {
			const ep = a.episode ? EPISODE.get(a.episode) : undefined;
			const key = ep?.title ?? '';
			const last = out.at(-1);
			if (last && last.key === key) last.items.push(a);
			else out.push({ key, ep: ep ?? null, none: !ep, items: [a] });
		}
		return out;
	});
	/** The ages the story passes through, for the journey's chapter marks. */
	const ERAS: { to: number; span: string; en: string; ko: string; line: string; lineKo: string }[] = [
		{ to: 100, span: '59 BC – AD 32', en: 'The gods come down', ko: '신들이 내려오다', line: 'A chariot of five dragons, a bow in the dark, a drum that beats by itself.', lineKo: '다섯 용의 수레, 어둠 속의 활, 저절로 우는 북.' },
		{ to: 631, span: '595 – 631', en: 'The boy and the stars', ko: '소년과 별', line: 'Yushin is born under seven stars and prays in a cave for a sword.', lineKo: '유신은 일곱 별 아래 태어나, 굴에서 칼을 빈다.' },
		{ to: 647, span: '632 – 647', en: 'The queen’s sixteen years', ko: '여왕의 열여섯 해', line: 'Sunduk takes the crown; Gesomun takes the north; Euija takes forty forts.', lineKo: '선덕이 왕관을 쓰고, 개소문이 북쪽을 쥐고, 의자가 마흔 성을 빼앗는다.' },
		{ to: 668, span: '648 – 668', en: 'Two kingdoms fall', ko: '두 나라가 무너지다', line: 'The armada crosses. Five thousand stand at Hwangsan. The ships burn on the White River.', lineKo: '바다 건너 군함이 온다. 황산벌에 오천이 선다. 백강에서 배들이 탄다.' },
		{ to: 9999, span: '669 – 698', en: 'The last war, and a cave', ko: '마지막 싸움, 그리고 굴', line: 'Silla turns on the West at Maeso. In the north, something begins again.', lineKo: '신라가 매소에서 서쪽 나라와 맞선다. 북쪽에서는 무언가 다시 시작된다.' }
	];
	/** Story order: one masonry wall per age, undated pictures in a last one. */
	const journey = $derived.by(() => {
		const rooms: { key: string; era: (typeof ERAS)[number] | null; items: ConceptArt[] }[] = [];
		for (const a of shown) {
			const era = a.year == null ? null : ERAS.find((e) => a.year! <= e.to)!;
			const room = rooms.at(-1);
			if (room && room.era === era) room.items.push(a);
			else rooms.push({ key: era?.en ?? 'undated', era, items: [a] });
		}
		return rooms;
	});

	const countOf = (k: ConceptKind) => CONCEPT_ART.filter((a) => a.kind === k).length;

	const titleOf = (a: ConceptArt) => (ko && a.ko ? a.ko : a.title);
	function personOf(a: ConceptArt) {
		const p = a.person ? byId.get(a.person) : undefined;
		return p ? (ko ? p.korean : p.name) : null;
	}

	function show(a: ConceptArt) {
		open = a;
		dialog?.showModal();
	}

	function step(by: number) {
		if (!open) return;
		const i = shown.indexOf(open);
		open = shown[(i + by + shown.length) % shown.length];
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowRight') step(1);
		else if (e.key === 'ArrowLeft') step(-1);
	}
</script>

<svelte:head>
	<title>{ko ? '콘셉트 아트' : 'Concept'} · King for All</title>
	<meta
		name="description"
		content={ko
			? '미드저니로 그린 콘셉트 아트. 인물과 장면의 밑그림.'
			: 'Concept art made in Midjourney: studies of the characters and scenes.'}
	/>
</svelte:head>

{#snippet wall(items: ConceptArt[])}
	<ul class="grid">
		{#each items as a (a.id)}
			{@const src = conceptSrc(a)}
			<li>
				<button type="button" class="tile" onclick={() => show(a)}>
					{#if src}
						<img {src} alt={titleOf(a)} loading="lazy" decoding="async" style:aspect-ratio={a.ratio} />
					{:else}
						<span class="missing" style:aspect-ratio={a.ratio ?? 0.8}></span>
					{/if}
					<span class="cap">
						<span class="title">{titleOf(a)}</span>
						<span class="subject">{a.subject}</span>
						{#if order !== 'added' && a.year != null}<span class="when">{yearLabel(a.year)}</span>{/if}
					</span>
				</button>
			</li>
		{/each}
	</ul>
{/snippet}

<main class="concept">
	<SiteNavSpace />

	<header class="head">
		<h1>{ko ? '콘셉트 아트' : 'Concept'}</h1>
		<p class="lede">
			{ko
				? '하늘에서 수레가 내려온 날부터 북쪽 굴의 마지막 밤까지, 그림이 찾아낸 순서대로. 정식 그림이 아니라 미드저니로 그린 밑그림이다.'
				: 'From the day a chariot came down the sky to the last night in a northern cave, in the order it happened. These are studies made in Midjourney, not the story’s finished stills.'}
		</p>

		{#if CONCEPT_ART.length}
			<div class="tabs" role="tablist">
				<button type="button" role="tab" aria-selected={tab === 'all'} onclick={() => (tab = 'all')}>
					{ko ? '전체' : 'All'} <span class="n">{CONCEPT_ART.length}</span>
				</button>
				{#each CONCEPT_KINDS as k (k.id)}
					<button type="button" role="tab" aria-selected={tab === k.id} onclick={() => (tab = k.id)}>
						{ko ? k.ko : k.en} <span class="n">{countOf(k.id)}</span>
					</button>
				{/each}
				<span class="gap"></span>
				{#each ORDERS as o (o.id)}
					<button type="button" class="order" aria-pressed={order === o.id} onclick={() => (order = o.id)}>
						{ko ? o.ko : o.en}
					</button>
				{/each}
			</div>
		{/if}
	</header>

	{#if !CONCEPT_ART.length}
		<section class="empty">
			<p>{ko ? '아직 걸린 그림이 없다. 고른 그림이 곧 여기 걸린다.' : 'Nothing is hung here yet. The starred pieces are on their way.'}</p>
			<div class="ghosts" aria-hidden="true">
				{#each [1.25, 0.8, 1, 0.7] as r, i (i)}
					<span style:aspect-ratio={1 / r}></span>
				{/each}
			</div>
		</section>
	{:else if !shown.length}
		<p class="none">{ko ? '이 갈래에는 아직 그림이 없다.' : 'Nothing under this heading yet.'}</p>
	{:else if order === 'time'}
		{#each journey as room (room.key)}
			<h2 class="ep age">
				{#if room.era}
					{ko ? room.era.ko : room.era.en}
					<span class="ep-year">{room.era.span}</span>
				{:else}
					{ko ? '때를 모르는 그림' : 'Not yet placed'}
				{/if}
			</h2>
			{@render wall(room.items)}
		{/each}
	{:else}
		{#each groups as g (g.key)}
			{#if order === 'episode'}
				<h2 class="ep">
					{#if g.ep}
						<a href={`${resolve(READ_PATH)}?${EP_QUERY}=${g.ep.slug}`}>{ko && g.ep.ko ? g.ep.ko : g.ep.title}</a>
						<span class="ep-year">{g.ep.year}</span>
					{:else}
						{ko ? '회차 미정' : 'No episode yet'}
					{/if}
				</h2>
			{/if}
			{@render wall(g.items)}
		{/each}
	{/if}
</main>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog
	bind:this={dialog}
	class="viewer"
	onclose={() => (open = null)}
	onclick={(e) => e.target === dialog && dialog?.close()}
	{onkeydown}
>
	{#if open}
		{@const src = conceptSrc(open)}
		<figure>
			{#if src}<img {src} alt={titleOf(open)} />{/if}
			<figcaption>
				<span class="title">{titleOf(open)}</span>
				<span class="subject">{open.subject}</span>
				{#if personOf(open)}
					<a class="subject" href={`${resolve('/wiki')}?${wikiIdQuery(open.person!)}`}>{personOf(open)}</a>
				{/if}
				<span class="made">Midjourney</span>
			</figcaption>
		</figure>
		<button type="button" class="close" aria-label={ko ? '닫기' : 'Close'} onclick={() => dialog?.close()}>
			<span class="material-symbols-outlined" aria-hidden="true">close</span>
		</button>
	{/if}
</dialog>

<style>
	.concept {
		min-height: 100dvh;
		padding: 0 clamp(0.4rem, 0.8vw, 0.75rem) 4rem;
	}

	.head {
		max-width: 44rem;
	}

	h1 {
		margin: 1.5rem 0 0.3rem;
		font-family: var(--serif);
		font-size: 1.35rem;
		font-weight: 500;
		line-height: 1.05;
		letter-spacing: var(--tracking-display);
		color: var(--fg-strong);
	}

	.lede {
		margin: 0;
		font-family: var(--serif);
		font-size: 0.86rem;
		line-height: 1.55;
		color: var(--fg-dim);
	}

	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin-top: 0.8rem;
	}

	.tabs button {
		padding: 0.22rem 0.6rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-pill);
		background: none;
		color: var(--fg-dim);
		font-family: var(--ui);
		font-size: 0.7rem;
		cursor: pointer;
	}

	.tabs button[aria-selected='true'] {
		border-color: var(--fg-strong);
		color: var(--fg-strong);
	}

	.tabs .gap {
		flex: 1 1 1.5rem;
	}

	.tabs .order[aria-pressed='true'] {
		border-color: var(--fg-strong);
		color: var(--fg-strong);
	}

	.ep {
		display: flex;
		align-items: baseline;
		gap: 0.6rem;
		margin: 1.6rem 0 -0.4rem;
		font-family: var(--serif);
		font-size: 0.95rem;
		font-weight: 500;
		color: var(--fg-strong);
	}

	.ep a {
		color: inherit;
		text-decoration: none;
	}

	.ep a:hover {
		text-decoration: underline;
	}

	.ep-year,
	.when {
		font-family: var(--ui);
		font-size: 0.68rem;
		font-weight: 400;
		color: var(--fg-dim);
		font-variant-numeric: tabular-nums;
	}

	.tabs .n {
		margin-left: 0.25rem;
		opacity: 0.6;
		font-variant-numeric: tabular-nums;
	}




	.grid {
		columns: 5 17rem;
		column-gap: 0.4rem;
		margin: 0.9rem 0 0;
		padding: 0;
		list-style: none;
	}

	.grid li {
		break-inside: avoid;
		margin-bottom: 0.4rem;
	}

	.tile {
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		text-align: left;
		cursor: zoom-in;
	}

	.tile img,
	.missing {
		display: block;
		width: 100%;
		height: auto;
		border-radius: 6px;
		background: color-mix(in srgb, var(--fg-dim) 12%, transparent);
	}

	.cap {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		padding: 0.3rem 0.15rem 0.35rem;
	}

	.title {
		font-family: var(--serif);
		font-size: 0.78rem;
		color: var(--fg-strong);
	}

	.subject,
	.made {
		font-family: var(--ui);
		font-size: 0.68rem;
		color: var(--fg-dim);
	}

	.empty,
	.none {
		margin-top: 2.5rem;
	}

	.ghosts {
		columns: 4 9rem;
		column-gap: 1rem;
		max-width: 44rem;
		margin-top: 0.8rem;
	}

	.ghosts span {
		display: block;
		break-inside: avoid;
		margin-bottom: 0.4rem;
		border: 1px dashed var(--hairline);
		border-radius: 6px;
	}

	.empty p,
	.none {
		margin: 0;
		font-family: var(--serif);
		color: var(--fg-dim);
	}

	.viewer {
		max-width: 100vw;
		max-height: 100dvh;
		width: 100vw;
		height: 100dvh;
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
	}

	.viewer::backdrop {
		background: rgb(0 0 0 / 0.88);
	}

	.viewer[open] {
		display: grid;
		place-items: center;
	}

	.viewer figure {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
		margin: 0;
		padding: 1rem;
	}

	.viewer img {
		max-width: min(94vw, 110rem);
		max-height: calc(100dvh - 7rem);
		border-radius: 4px;
	}

	.viewer figcaption {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: center;
		gap: 0.25rem 0.9rem;
	}

	.viewer .title {
		color: #f4f1ea;
	}

	.viewer .subject,
	.viewer .made {
		color: #b9b4a8;
	}

	.close {
		position: fixed;
		top: 1rem;
		right: 1rem;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border: 0;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.12);
		color: #f4f1ea;
		cursor: pointer;
	}
</style>
