<script lang="ts">
	/*
	 * Korean titles for the concept wall, one picture to a row (Heewon, 2026-12-20: "add separate page
	 * for adding korean titles"). A title typed here is the same edit as Rename… in Korean on the wall
	 * (`ko` in picture-edits.json), saved the same way; an empty box puts back the title it came with.
	 */
	import { onMount } from 'svelte';
	import { dev } from '$app/environment';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { editUi } from '$lib/editUi.svelte';
	import { wallImg } from '$lib/img';
	import { CONCEPT_ART, conceptPlace } from '$lib/concept';
	import { conceptPictures, pictureSrc, type Picture } from '$lib/pictures';
	import { applyEdit } from '$lib/pictureEdits';
	import { edit, flushNow, initPictureEdits, pictureEdits } from '$lib/pictureEditsUi.svelte';

	const base = conceptPictures(CONCEPT_ART);
	const baseOf = new Map(base.map((p) => [p.ek, p as unknown as Record<string, unknown>]));
	const at = new Map(base.map((p, i) => [p.ek, i]));
	const LAST = Number.MAX_SAFE_INTEGER;
	function place(a: Picture) {
		const p = conceptPlace(a);
		return p.era < 0 ? LAST : p.era * 100 + p.sub + 1;
	}
	/** Every picture on the wall (removed ones left out), in story order. */
	const art = $derived(
		base
			.map((p) => applyEdit(p, pictureEdits.edits[p.ek]))
			.filter((a) => !a.hidden)
			.sort((x, y) => place(x) - place(y) || (x.year ?? LAST) - (y.year ?? LAST) || (x.rank ?? at.get(x.ek)!) - (y.rank ?? at.get(y.ek)!))
	);

	let show = $state<'missing' | 'all'>('missing');
	let query = $state('');
	/** Pictures given a title while "Without one" is showing stay in the list until the view changes. */
	let kept = $state(new Set<string>());
	const done = $derived(art.filter((a) => a.ko?.trim()).length);
	const rows = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return art.filter(
			(a) =>
				(show === 'all' || !a.ko?.trim() || kept.has(a.ek)) &&
				(!q || [a.title, a.ko, a.subject, a.id].some((s) => s?.toLowerCase().includes(q)))
		);
	});
	function setShow(s: 'missing' | 'all') {
		show = s;
		kept = new Set();
	}

	function save(a: Picture, el: HTMLInputElement) {
		const typed = el.value.trim().replace(/\s+/g, ' ').slice(0, 300);
		if (typed === (a.ko ?? '')) return;
		const b = baseOf.get(a.ek) as { ko?: string } | undefined;
		kept = new Set(kept).add(a.ek);
		edit([{ key: a.ek, patch: { ko: typed || (b?.ko ?? null) }, base: baseOf.get(a.ek) }], '제목');
	}
	function onkey(e: KeyboardEvent) {
		if (e.key !== 'Enter' || e.isComposing) return;
		e.preventDefault();
		const inputs = [...document.querySelectorAll<HTMLInputElement>('.kt input.ko')];
		const i = inputs.indexOf(e.currentTarget as HTMLInputElement);
		(inputs[i + 1] ?? (e.currentTarget as HTMLInputElement)).focus();
	}

	/* Anyone with ?edit=true may edit, as on the wall; in dev, always. */
	$effect(() => {
		pictureEdits.editor = dev || editUi.enabled;
	});
	onMount(() => {
		void initPictureEdits();
		const bye = () => flushNow();
		addEventListener('pagehide', bye);
		return () => {
			removeEventListener('pagehide', bye);
			flushNow();
		};
	});

	const wall = $derived(`${resolve('/images')}?tab=concept${page.url.searchParams.get('edit') === 'true' ? '&edit=true' : ''}`);
	const status = $derived(
		!pictureEdits.canSave
			? pictureEdits.pending
				? `이 브라우저에 ${pictureEdits.pending}개 보관`
				: '저장 안 됨'
			: pictureEdits.error
				? '저장 실패, 다시 시도'
				: pictureEdits.saving || pictureEdits.pending
					? '저장 중'
					: '저장됨'
	);
</script>

<svelte:head>
	<title>한글 제목 · Concept · King for All</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="kt">
	<SiteNavSpace />

	<header class="head">
		<a class="back" href={wall}><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span>콘셉트</a>
		<h1>한글 제목</h1>
		<p class="count"><strong>{done}</strong> / {art.length} 제목이 있다</p>
	</header>

	<div class="bar">
		<div class="seg" role="radiogroup" aria-label="보기">
			<button type="button" role="radio" aria-checked={show === 'missing'} onclick={() => setShow('missing')}>
				제목 없는 것 <span class="n">{art.length - done}</span>
			</button>
			<button type="button" role="radio" aria-checked={show === 'all'} onclick={() => setShow('all')}>
				모두 <span class="n">{art.length}</span>
			</button>
		</div>
		<label class="search">
			<span class="material-symbols-outlined" aria-hidden="true">search</span>
			<input type="search" placeholder="찾기" aria-label="그림 찾기" bind:value={query} />
		</label>
		{#if pictureEdits.editor}
			<span class="saved" class:busy={pictureEdits.saving || pictureEdits.pending} class:bad={!!pictureEdits.error || !pictureEdits.canSave}
				>{status}</span
			>
		{/if}
	</div>

	{#if !pictureEdits.editor}
		<p class="locked">보기만 할 수 있다. 주소 끝에 <code>?edit=true</code>를 붙이면 제목을 쓸 수 있다.</p>
	{/if}

	{#if rows.length}
		<ol class="rows">
			{#each rows as a (a.ek)}
				{@const src = pictureSrc(a)}
				<li>
					{#if src}<img {...wallImg(src, '112px', [256])} alt="" loading="lazy" decoding="async" />{:else}<span class="img"></span>{/if}
					<div class="en">
						<span class="title">{a.title}</span>
						<span class="subject">{a.subject}</span>
					</div>
					<input
						class="ko"
						type="text"
						lang="ko"
						value={a.ko ?? ''}
						placeholder="한글 제목"
						aria-label={`${a.title}: 한글 제목`}
						disabled={!pictureEdits.editor}
						onchange={(e) => save(a, e.currentTarget)}
						onkeydown={onkey}
					/>
				</li>
			{/each}
		</ol>
	{:else}
		<p class="empty">{show === 'missing' && !query ? '모든 그림에 한글 제목이 있다.' : '맞는 그림이 없다.'}</p>
	{/if}
</main>

<style>
	.kt {
		--fg: #e6e1d6;
		--fg-strong: #f6f1e6;
		--fg-dim: rgb(255 255 255 / 0.6);
		--fg-faint: rgb(255 255 255 / 0.4);
		--hairline: rgb(255 255 255 / 0.16);
		color-scheme: dark;
		min-height: 100vh;
		padding: 0 clamp(0.8rem, 3vw, 2rem) 4rem;
		background: #000;
		color: var(--fg);
	}

	.head,
	.bar,
	.rows,
	.locked,
	.empty {
		max-width: 52rem;
		margin-inline: auto;
	}

	.back {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		margin-top: 1.5rem;
		font-family: var(--ui);
		font-size: 0.78rem;
		color: var(--fg-dim);
		text-decoration: none;
	}
	.back:hover {
		color: var(--fg-strong);
	}
	.back .material-symbols-outlined {
		font-size: 1rem;
	}

	h1 {
		margin: 0.6rem 0 0.2rem;
		font-family: var(--serif);
		font-size: 1.35rem;
		font-weight: 500;
		color: var(--fg-strong);
	}

	.count {
		margin: 0;
		font-family: var(--ui);
		font-size: 0.8rem;
		color: var(--fg-dim);
		font-variant-numeric: tabular-nums;
	}
	.count strong {
		font-weight: 600;
		color: var(--fg-strong);
	}

	.bar {
		position: sticky;
		top: 0;
		z-index: 2;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem 1rem;
		padding: 1rem 0 0.8rem;
		background: #000;
		border-bottom: 1px solid var(--hairline);
	}

	.seg {
		display: flex;
		gap: 0.2rem;
	}
	.seg button {
		padding: 0.35rem 0.75rem;
		border: 1px solid transparent;
		border-radius: 999px;
		background: none;
		font-family: var(--ui);
		font-size: 0.8rem;
		color: var(--fg-dim);
		cursor: pointer;
	}
	.seg button[aria-checked='true'] {
		border-color: var(--hairline);
		color: var(--fg-strong);
	}
	.seg .n {
		margin-left: 0.2rem;
		color: var(--fg-faint);
		font-variant-numeric: tabular-nums;
	}

	.search {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		flex: 1 1 10rem;
		max-width: 16rem;
		padding: 0.3rem 0.6rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		color: var(--fg-dim);
	}
	.search .material-symbols-outlined {
		font-size: 1rem;
	}
	.search input {
		flex: 1;
		min-width: 0;
		border: 0;
		background: none;
		font: inherit;
		font-family: var(--ui);
		font-size: 0.8rem;
		color: var(--fg-strong);
		outline: none;
	}

	.saved {
		margin-left: auto;
		font-family: var(--ui);
		font-size: 0.72rem;
		color: var(--fg-faint);
	}
	.saved.busy {
		color: var(--fg-dim);
	}
	.saved.bad {
		color: #e8a27c;
	}

	.locked,
	.empty {
		margin-top: 1.5rem;
		font-family: var(--ui);
		font-size: 0.82rem;
		color: var(--fg-dim);
	}

	.rows {
		margin-top: 0;
		padding: 0;
		list-style: none;
	}
	.rows li {
		display: grid;
		grid-template-columns: 56px minmax(0, 1fr) minmax(0, 1fr);
		align-items: center;
		gap: 0.9rem;
		padding: 0.6rem 0;
		border-bottom: 1px solid var(--hairline);
	}
	.rows img,
	.rows .img {
		width: 56px;
		height: 56px;
		object-fit: cover;
		border-radius: 3px;
		background: #111;
	}

	.en {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		min-width: 0;
	}
	.title {
		font-family: var(--serif);
		font-size: 0.9rem;
		color: var(--fg-strong);
	}
	.subject {
		overflow: hidden;
		font-family: var(--ui);
		font-size: 0.7rem;
		color: var(--fg-faint);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.ko {
		width: 100%;
		padding: 0.45rem 0.6rem;
		border: 1px solid var(--hairline);
		border-radius: 4px;
		background: rgb(255 255 255 / 0.04);
		font-family: var(--serif);
		font-size: 0.95rem;
		color: var(--fg-strong);
	}
	.ko::placeholder {
		color: var(--fg-faint);
	}
	.ko:focus {
		border-color: rgb(232 196 120 / 0.7);
		outline: none;
	}
	.ko:disabled {
		opacity: 0.6;
	}

	@media (max-width: 560px) {
		.rows li {
			grid-template-columns: 56px minmax(0, 1fr);
		}
		.ko {
			grid-column: 1 / -1;
		}
	}
</style>
