<script lang="ts">
	import { onMount, tick } from 'svelte';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { flagSrc, FLAG_LABEL } from '$lib/flags';
	import {
		ART,
		CATEGORIES,
		FACETS,
		INSPIRATIONS,
		INTENTIONS,
		INTERESTS,
		ORIGIN_FLAG,
		REGIONS,
		MYTHOS,
		CHARACTERS,
		PARALLEL_KINDS,
		PARALLELS as ALL,
		PEOPLE,
		PROFILES,
		USES,
		categoryOfInspo,
		regionOf,
		mythosIcon,
		type Art,
		type FacetId,
		type Inspiration,
		type Parallel,
		type ParallelKind,
		type Status
	} from '$lib/data/inspo';

	const STATUS: Record<Status, string> = { story: 'In the story', aim: 'To develop' };
	const SURE = { certain: '', probable: 'Attribution probable', unknown: 'Not identified' } as const;
	const DENSITY_KEY = 'inspo:density';

	type Sort = 'year' | 'artist' | 'mythos' | 'title';
	const SORTS: { id: Sort; label: string }[] = [
		{ id: 'year', label: 'Oldest first' },
		{ id: 'mythos', label: 'Mythos' },
		{ id: 'artist', label: 'Artist' },
		{ id: 'title', label: 'Title' }
	];

	/**
	 * Every filter is one pick or none, like the wiki's chip rows, and they run top-down:
	 * a row's chips depend only on the picks in the rows above it, never below.
	 */
	type Key = 'region' | 'mythos' | 'origin' | FacetId;
	const MORE: FacetId[] = ['era', 'medium', 'theme', 'inspo'];

	const valuesOf: Record<Key, (a: Art) => string[]> = {
		region: (a) => [regionOf(a.realm)],
		mythos: (a) => a.mythos,
		origin: (a) => a.origin,
		...(Object.fromEntries(FACETS.map((f) => [f.id, f.get])) as Record<FacetId, (a: Art) => string[]>)
	};
	/** The order of the rows, top to bottom. */
	const KEYS: Key[] = ['cat', 'region', 'mythos', 'origin', 'use', ...MORE];

	let picked = $state<Partial<Record<Key, string>>>({});
	let query = $state('');
	let sort = $state<Sort>('year');
	let compressed = $state(true);
	let showMore = $state(false);
	let open = $state<Art | null>(null);
	let view = $state(0);
	let dialog = $state<HTMLDialogElement>();
	let gallery = $state<HTMLElement>();

	onMount(() => {
		try {
			compressed = localStorage.getItem(DENSITY_KEY) !== 'comfortable';
		} catch {
			/* private window: keep the default */
		}
	});

	function setDensity(c: boolean) {
		compressed = c;
		try {
			localStorage.setItem(DENSITY_KEY, c ? 'compressed' : 'comfortable');
		} catch {
			/* not saved, still applied */
		}
	}

	function searched(a: Art): boolean {
		const q = query.trim().toLowerCase();
		if (!q) return true;
		const hay = [a.title, a.artist, a.date, a.where ?? '', a.about, a.echo?.text ?? '', a.homage ?? '', a.realm, ...KEYS.flatMap((k) => valuesOf[k](a))]
			.join(' ')
			.toLowerCase();
		return q.split(/\s+/).every((w) => hay.includes(w));
	}

	/** Does a work pass the search and the picks in the rows above `row` (all rows when none is given)? */
	function passes(a: Art, sel: Partial<Record<Key, string>>, row?: Key): boolean {
		for (const k of KEYS) {
			if (k === row) break;
			const want = sel[k];
			if (want && !valuesOf[k](a).includes(want)) return false;
		}
		return searched(a);
	}

	const shown = $derived.by(() => {
		const rank = (a: Art) => MYTHOS.findIndex((s) => s.id === a.mythos[0]);
		const by: Record<Sort, (a: Art, b: Art) => number> = {
			year: (a, b) => a.year - b.year,
			mythos: (a, b) => rank(a) - rank(b) || a.year - b.year,
			artist: (a, b) => a.artist.localeCompare(b.artist) || a.year - b.year,
			title: (a, b) => a.title.localeCompare(b.title)
		};
		return ART.filter((a) => passes(a, picked)).sort(by[sort]);
	});

	/** How many works each value of a row has under the picks above it. */
	function counts(k: Key, sel = picked): Map<string, number> {
		const m = new Map<string, number>();
		for (const a of ART) if (passes(a, sel, k)) for (const v of valuesOf[k](a)) m.set(v, (m.get(v) ?? 0) + 1);
		return m;
	}

	/** Every value a row can ever have, so chips never vanish; they only switch off. */
	const allValues = (k: Key) => {
		const m = new Map<string, number>();
		for (const a of ART) for (const v of valuesOf[k](a)) m.set(v, (m.get(v) ?? 0) + 1);
		return [...m].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(([v]) => v);
	};
	const ORIGINS = allValues('origin');
	const MORE_VALUES = Object.fromEntries(MORE.map((k) => [k, allValues(k)])) as Record<FacetId, string[]>;

	const catRow = $derived.by(() => {
		const c = counts('cat');
		return CATEGORIES.map((x) => ({ ...x, n: c.get(x.label) ?? 0 }));
	});
	const regionRow = $derived.by(() => {
		const c = counts('region');
		return REGIONS.map((r) => ({ ...r, n: c.get(r.id) ?? 0 }));
	});
	const mythosRow = $derived.by(() => {
		const c = counts('mythos');
		return MYTHOS.map((s) => ({ ...s, n: c.get(s.id) ?? 0 }));
	});
	const originRow = $derived.by(() => {
		const c = counts('origin');
		return ORIGINS.map((id) => ({ id, n: c.get(id) ?? 0 }));
	});
	const useRow = $derived.by(() => {
		const c = counts('use');
		return USES.map((u) => ({ ...u, n: c.get(u.id) ?? 0 }));
	});
	const moreRows = $derived(
		MORE.map((k) => {
			const c = counts(k);
			return { id: k, label: FACETS.find((f) => f.id === k)!.label, values: MORE_VALUES[k].map((v) => [v, c.get(v) ?? 0] as const) };
		})
	);

	const active = $derived(KEYS.filter((k) => picked[k]).map((k) => ({ k, v: picked[k]! })));
	const moreActive = $derived(MORE.filter((k) => picked[k]).length);

	/** Pick or unpick a chip; picks further down that no longer have any works are dropped. */
	function pick(k: Key, v: string | undefined) {
		const next: Partial<Record<Key, string>> = { ...picked, [k]: picked[k] === v ? undefined : v };
		for (const lower of KEYS.slice(KEYS.indexOf(k) + 1)) {
			const want = next[lower];
			if (want && !counts(lower, next).get(want)) next[lower] = undefined;
		}
		picked = next;
	}

	function only(k: Key, v: string) {
		picked = { [k]: v };
		query = '';
		if (MORE.includes(k as FacetId)) showMore = true;
		dialog?.close();
		wiki?.close();
		void tick().then(() => gallery?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
	}

	function clear() {
		picked = {};
		query = '';
	}

	function show(a: Art) {
		open = a;
		view = 0;
		if (!dialog?.open) dialog?.showModal();
	}

	function step(d: number) {
		if (!open) return;
		const i = shown.findIndex((a) => a.id === open!.id);
		const next = shown[(i + d + shown.length) % shown.length];
		if (next) {
			open = next;
			view = 0;
		}
	}

	function onkey(e: KeyboardEvent) {
		if (!open) return;
		if (e.key === 'ArrowRight') step(1);
		if (e.key === 'ArrowLeft') step(-1);
	}

	const views = $derived(open ? [{ src: open.src, caption: open.title, href: undefined as string | undefined }, ...(open.more ?? [])] : []);
	const current = $derived(views[view] ?? views[0]);
	const position = $derived(open ? shown.findIndex((a) => a.id === open!.id) + 1 : 0);

	const flag = (o: string) => ORIGIN_FLAG[o] ?? '🏳️';
	const worksFor = (id: string) => ART.filter((a) => a.inspo.includes(id));
	const useIcon = (u: string) => USES.find((x) => x.id === u)?.icon ?? 'label';
	/* ------------------------------------------------ parallels */

	const PARALLELS = ALL;
	const artById = new Map(ART.map((a) => [a.id, a]));
	const catOf = (p: Parallel) => CATEGORIES.find((c) => c.id === categoryOfInspo(p.inspo));
	const srcOf = (p: Parallel) => INSPIRATIONS.find((i) => i.id === p.inspo);
	const theirImg = (p: Parallel) => p.img ?? (p.art ? artById.get(p.art)?.src : undefined);
	const ourImg = (p: Parallel) => p.oursImg ?? (p.oursArt ? artById.get(p.oursArt)?.src : undefined);
	const kindIcon = (k: ParallelKind) => PARALLEL_KINDS.find((x) => x.id === k)?.icon ?? 'label';
	const SOURCES = INSPIRATIONS.filter((i) => PARALLELS.some((p) => p.inspo === i.id));

	type PSort = 'ours' | 'theirs' | 'kind' | 'source';
	const PSORTS: { id: PSort; label: string }[] = [
		{ id: 'kind', label: 'Kind' },
		{ id: 'source', label: 'Source' },
		{ id: 'ours', label: 'Our story, A–Z' },
		{ id: 'theirs', label: 'Their side, A–Z' }
	];
	type PKey = 'kind' | 'src' | 'cat' | 'status';
	const PKEYS: PKey[] = ['kind', 'src', 'cat', 'status'];
	const pMatch: Record<PKey, (p: Parallel, v: string) => boolean> = {
		kind: (p, v) => p.kinds.includes(v as ParallelKind),
		src: (p, v) => p.inspo === v,
		cat: (p, v) => catOf(p)?.id === v,
		status: (p, v) => p.status === v
	};

	let ppicked = $state<Partial<Record<PKey, string>>>({});
	let pquery = $state('');
	let psort = $state<PSort>('kind');
	let pview = $state<'list' | 'characters'>('list');
	let parallelsEl = $state<HTMLElement>();

	function ppasses(p: Parallel, row?: PKey): boolean {
		for (const k of PKEYS) {
			if (k === row) continue;
			const want = ppicked[k];
			if (want && !pMatch[k](p, want)) return false;
		}
		const q = pquery.trim().toLowerCase();
		if (!q) return true;
		const who = p.who.map((w) => CHARACTERS[w]?.name ?? '').join(' ');
		const hay = [p.ours, p.brings, p.theirs, p.source, p.kinds.join(' '), who, srcOf(p)?.name ?? ''].join(' ').toLowerCase();
		return q.split(/\s+/).every((w) => hay.includes(w));
	}

	const pshown = $derived.by(() => {
		const kindRank = (p: Parallel) => Math.min(...p.kinds.map((k) => PARALLEL_KINDS.findIndex((x) => x.id === k)));
		const by: Record<PSort, (a: Parallel, b: Parallel) => number> = {
			kind: (a, b) => kindRank(a) - kindRank(b) || a.ours.localeCompare(b.ours),
			ours: (a, b) => a.ours.localeCompare(b.ours),
			theirs: (a, b) => a.theirs.localeCompare(b.theirs),
			source: (a, b) => a.inspo.localeCompare(b.inspo) || a.ours.localeCompare(b.ours)
		};
		return PARALLELS.filter((p) => ppasses(p)).sort(by[psort]);
	});

	/** The same rows grouped by the character each is about, biggest groups first. */
	const groups = $derived.by(() => {
		const m = new Map<string, Parallel[]>();
		for (const p of pshown) for (const w of p.who) m.set(w, [...(m.get(w) ?? []), p]);
		return [...m.entries()].sort((a, b) => b[1].length - a[1].length || (CHARACTERS[a[0]]?.name ?? a[0]).localeCompare(CHARACTERS[b[0]]?.name ?? b[0]));
	});

	function pcount(k: PKey, v: string): number {
		return PARALLELS.filter((p) => ppasses(p, k) && pMatch[k](p, v)).length;
	}

	function ppick(k: PKey, v: string | undefined) {
		ppicked = { ...ppicked, [k]: ppicked[k] === v ? undefined : v };
	}

	function seeParallels(id: string) {
		ppicked = { src: id };
		pquery = '';
		pview = 'list';
		wiki?.close();
		void tick().then(() => parallelsEl?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
	}

	function seeCharacter(id: string) {
		pview = 'characters';
		ppicked = {};
		pquery = CHARACTERS[id]?.name ?? '';
	}

	let pair = $state<Parallel | null>(null);
	let pairEl = $state<HTMLDialogElement>();
	let pairClosing = $state(false);
	const pairIndex = $derived(pair ? pshown.findIndex((p) => p.id === pair!.id) : -1);

	function openPair(p: Parallel) {
		pairClosing = false;
		pair = p;
		if (!pairEl?.open) pairEl?.showModal();
	}

	function closePair() {
		if (!pairEl?.open || pairClosing) return;
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduce) {
			pairEl.close();
			return;
		}
		pairClosing = true;
		window.setTimeout(() => {
			pairEl?.close();
			pairClosing = false;
		}, 340);
	}

	function stepPair(d: number) {
		if (pairIndex < 0 || pshown.length === 0) return;
		const next = pshown[(pairIndex + d + pshown.length) % pshown.length];
		if (next) pair = next;
	}

	function onPairKey(e: KeyboardEvent) {
		if (!pairEl?.open) return;
		if (e.key === 'ArrowRight') stepPair(1);
		if (e.key === 'ArrowLeft') stepPair(-1);
	}

	/* ------------------------------------------------ inspiration modal */

	let ins = $state<Inspiration | null>(null);
	let wiki = $state<HTMLDialogElement>();
	const profile = $derived(ins ? PROFILES[ins.id] : undefined);
	const makers = $derived(ins ? PEOPLE.filter((m) => m.inspo.includes(ins!.id)) : []);
	const insParallels = $derived(ins ? PARALLELS.filter((p) => p.inspo === ins!.id) : []);
	const insWorks = $derived(ins ? worksFor(ins.id) : []);

	function learn(i: Inspiration) {
		ins = i;
		if (!wiki?.open) wiki?.showModal();
	}

	const label: Record<Key, string> = { region: 'Region', mythos: 'Mythos', origin: 'Made in', ...(Object.fromEntries(FACETS.map((f) => [f.id, f.label])) as Record<FacetId, string>) };
</script>

<svelte:head>
	<title>Inspirations · King for All</title>
	<meta
		name="description"
		content="What King for All is for, and what it draws on: literature, mythos, comics, art and two special interests, with a gallery of the pictures it measures itself against."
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

		<h2 class="part">Inspirations</h2>
		<p class="lede small">{INTERESTS.lede}</p>
		<ul class="interests">
			{#each INTERESTS.items as it (it.label)}
				<li>
					<span class="material-symbols-outlined" aria-hidden="true">{it.icon}</span>
					{it.label}
					<span class="ko" lang="ko">{it.ko}</span>
				</li>
			{/each}
		</ul>
		<p class="lede small">Each inspiration stands for a whole family of works, led by the one that represents it best.</p>
	</article>

	{#each CATEGORIES as cat (cat.id)}
		<article class="column cat">
			<h3 class="cat-h">
				<span class="material-symbols-outlined" aria-hidden="true">{cat.icon}</span>
				{cat.label}
				<span class="ko" lang="ko">{cat.ko}</span>
			</h3>
			<p class="cat-note">{cat.note}</p>
		</article>
		<ul class="aspects">
			{#each INSPIRATIONS.filter((i) => i.cat === cat.id) as ins (ins.id)}
				{@const works = worksFor(ins.id)}
				<li class="aspect">
					<figure class:noimg={!ins.rep.img}>
						<button type="button" class="open" onclick={() => learn(ins)} aria-label="Read about {ins.name}">
							{#if ins.rep.img}
								<img src={ins.rep.img} alt={ins.rep.title} loading="lazy" />
							{:else}
								<span class="material-symbols-outlined" aria-hidden="true">{ins.icon}</span>
							{/if}
						</button>
						<span class="flags" aria-label="Nations">{ins.flags.join(' ')}</span>
					</figure>
					<div class="body">
						<p class="kicker">
							<span class="material-symbols-outlined" aria-hidden="true">{ins.icon}</span>
							{ins.aspect}
						</p>
						<h3><button type="button" class="link plain" onclick={() => learn(ins)}>{ins.name}</button></h3>
						<p class="rep">
							<cite>{ins.rep.title}</cite> · {ins.rep.by}{ins.rep.year ? `, ${ins.rep.year}` : ''}
						</p>
						<p class="line">{ins.line}</p>
						{#if ins.also}<p class="also">Also {ins.also}</p>{/if}
						<button type="button" class="more" onclick={() => learn(ins)}>
							<span class="material-symbols-outlined" aria-hidden="true">menu_book</span>Read more
						</button>
						{#if works.length}
							<button type="button" class="see" onclick={() => only('inspo', ins.name)}>
								<span class="strip" aria-hidden="true">
									{#each works.slice(0, 4) as w (w.id)}
										<img src={w.src} alt="" loading="lazy" style:object-position={w.focus} />
									{/each}
								</span>
								{works.length} {works.length === 1 ? 'picture' : 'pictures'}
								<span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
							</button>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	{/each}

	<section class="parallels" bind:this={parallelsEl} aria-labelledby="parallels-h">
		<header class="column">
			<h2 class="part" id="parallels-h">Parallels <span class="ko" lang="ko">평행</span></h2>
			<p class="sub">What we bring over from other people’s stories: a shape, a type, a pose.</p>
			<p class="lede small">
				Our story comes first on every row. The other side only lends a look or a turn of plot. It never replaces the
				record or the old myths, and Korean works are not listed here, since Korea is the setting.
				<span class="chip story">{STATUS.story}</span> is already in the script;
				<span class="chip aim">{STATUS.aim}</span> is still to write in or paint.
			</p>
		</header>

		<div class="tools">
			<div class="seg" role="group" aria-label="View">
				<button type="button" class:on={pview === 'list'} aria-pressed={pview === 'list'} onclick={() => (pview = 'list')}>
					<span class="material-symbols-outlined" aria-hidden="true">view_list</span>All
				</button>
				<button type="button" class:on={pview === 'characters'} aria-pressed={pview === 'characters'} onclick={() => (pview = 'characters')}>
					<span class="material-symbols-outlined" aria-hidden="true">groups</span>By character
				</button>
			</div>
			<label class="search">
				<span class="material-symbols-outlined" aria-hidden="true">search</span>
				<input type="search" placeholder="Search both sides…" bind:value={pquery} aria-label="Search the parallels" />
			</label>
			<label class="sort">
				<span class="material-symbols-outlined" aria-hidden="true">sort</span>
				<select bind:value={psort} aria-label="Sort the parallels">
					{#each PSORTS as s (s.id)}
						<option value={s.id}>{s.label}</option>
					{/each}
				</select>
			</label>
		</div>

		<div class="filters">
			<div class="chip-row">
				<span class="chip-label">Kind</span>
				<button type="button" class:on={!ppicked.kind} onclick={() => ppick('kind', undefined)}>All</button>
				{#each PARALLEL_KINDS as k (k.id)}
					{@const n = pcount('kind', k.id)}
					<button type="button" class:on={ppicked.kind === k.id} aria-pressed={ppicked.kind === k.id} title={k.note} disabled={!n} onclick={() => ppick('kind', k.id)}>
						<span class="material-symbols-outlined" aria-hidden="true">{k.icon}</span>{k.id}<span class="c">{n}</span>
					</button>
				{/each}
			</div>
			<div class="chip-row">
				<span class="chip-label">Source</span>
				<button type="button" class:on={!ppicked.src} onclick={() => ppick('src', undefined)}>All</button>
				{#each SOURCES as i (i.id)}
					{@const n = pcount('src', i.id)}
					<button type="button" class:on={ppicked.src === i.id} aria-pressed={ppicked.src === i.id} disabled={!n} onclick={() => ppick('src', i.id)}>
						<span class="material-symbols-outlined" aria-hidden="true">{i.icon}</span>{i.short}<span class="c">{n}</span>
					</button>
				{/each}
			</div>
			<div class="chip-row">
				<span class="chip-label">Category</span>
				<button type="button" class:on={!ppicked.cat} onclick={() => ppick('cat', undefined)}>All</button>
				{#each CATEGORIES as c (c.id)}
					{@const n = pcount('cat', c.id)}
					<button type="button" class:on={ppicked.cat === c.id} aria-pressed={ppicked.cat === c.id} disabled={!n} onclick={() => ppick('cat', c.id)}>
						<span class="material-symbols-outlined" aria-hidden="true">{c.icon}</span>{c.label}<span class="c">{n}</span>
					</button>
				{/each}
			</div>
			<div class="chip-row">
				<span class="chip-label">Status</span>
				<button type="button" class:on={!ppicked.status} onclick={() => ppick('status', undefined)}>All</button>
				{#each ['story', 'aim'] as const as st (st)}
					{@const n = pcount('status', st)}
					<button type="button" class:on={ppicked.status === st} aria-pressed={ppicked.status === st} disabled={!n} onclick={() => ppick('status', st)}>
						{STATUS[st]}<span class="c">{n}</span>
					</button>
				{/each}
			</div>
		</div>

		<p class="status" aria-live="polite"><span>{pshown.length} of {PARALLELS.length}</span></p>

		{#snippet row(p: Parallel)}
			{@const theirs = theirImg(p)}
			{@const mine = ourImg(p)}
			<li class="prow">
				<div class="ours">
					<button type="button" class="thumb-hit" onclick={() => openPair(p)} aria-label="Open {p.ours}">
						{#if mine}
							<img class="thumb" src={mine} alt="" loading="lazy" referrerpolicy="no-referrer" />
						{:else}
							<span class="thumb blank material-symbols-outlined" aria-hidden="true" title="Picture to come">add_photo_alternate</span>
						{/if}
					</button>
					<div>
						<p class="tags">
							{#each p.kinds as k (k)}
								<span class="kind"><span class="material-symbols-outlined" aria-hidden="true">{kindIcon(k)}</span>{k}</span>
							{/each}
							<span class="chip {p.status}">{STATUS[p.status]}</span>
						</p>
						<p class="ours-t">{p.ours}</p>
						<p class="note">{p.brings}</p>
						{#if p.who.length}
							<p class="who">
								{#each p.who as w (w)}
									<button type="button" class="person" onclick={() => seeCharacter(w)}>{CHARACTERS[w]?.name ?? w}</button>
								{/each}
							</p>
						{/if}
					</div>
				</div>
				<button type="button" class="theirs" onclick={() => openPair(p)}>
					<span class="arrow" aria-hidden="true">≈</span>
					{#if theirs}
						<img class="thumb" src={theirs} alt="" loading="lazy" referrerpolicy="no-referrer" />
					{:else}
						<span class="thumb blank material-symbols-outlined" aria-hidden="true" title="Picture to come">add_photo_alternate</span>
					{/if}
					<span class="t">
						<span class="theirs-t">{p.theirs}</span>
						<span class="src">{srcOf(p)?.short} · {p.source}</span>
					</span>
				</button>
			</li>
		{/snippet}

		{#if pview === 'list'}
			<ul class="plist">
				{#each pshown as p (p.id)}
					{@render row(p)}
				{/each}
			</ul>
		{:else}
			<div class="cgroups">
				{#each groups as [id, rows] (id)}
					{@const c = CHARACTERS[id]}
					<section class="cgroup">
						<h3>
							{#if c?.wiki}<a href="/wiki?id={c.wiki}">{c.name}</a>{:else}{c?.name ?? id}{/if}
							{#if c?.ko}<span class="ko" lang="ko">{c.ko}</span>{/if}
							<span class="n">{rows.length}</span>
						</h3>
						<ul class="plist">
							{#each rows as p (p.id)}
								{@render row(p)}
							{/each}
						</ul>
					</section>
				{:else}
					<p class="empty">No character matches.</p>
				{/each}
			</div>
		{/if}
	</section>

	<section class="gallery" bind:this={gallery} aria-labelledby="gallery-h">
		<header class="gallery-head">
			<h2 class="part" id="gallery-h">Gallery</h2>
			<p class="lede">
				{ART.length} works the author collected, filed by the culture they come from: region, then mythos, then the
				nation that made them. Some answer something in our story; others are here for a pose, a body or a light we
				may paint in homage.
			</p>
		</header>

		<div class="tools">
			<label class="search">
				<span class="material-symbols-outlined" aria-hidden="true">search</span>
				<input type="search" placeholder="Search titles, artists, places…" bind:value={query} aria-label="Search the gallery" />
			</label>
			<label class="sort">
				<span class="material-symbols-outlined" aria-hidden="true">sort</span>
				<select bind:value={sort} aria-label="Sort">
					{#each SORTS as s (s.id)}
						<option value={s.id}>{s.label}</option>
					{/each}
				</select>
			</label>
			<span class="density-mode" role="group" aria-label="Card density">
				<button type="button" aria-pressed={!compressed} onclick={() => setDensity(false)}>Comfortable</button>
				<button type="button" aria-pressed={compressed} onclick={() => setDensity(true)}>Compressed</button>
			</span>
		</div>

		<div class="filters">
			<div class="chip-row">
				<span class="chip-label">Category</span>
				<button type="button" class:on={!picked.cat} onclick={() => pick('cat', undefined)}>All</button>
				{#each catRow as c (c.id)}
					<button type="button" class:on={picked.cat === c.label} aria-pressed={picked.cat === c.label} disabled={!c.n} onclick={() => pick('cat', c.label)}>
						<span class="material-symbols-outlined" aria-hidden="true">{c.icon}</span>{c.label}<span class="c">{c.n}</span>
					</button>
				{/each}
			</div>

			<div class="chip-row">
				<span class="chip-label">Region</span>
				<button type="button" class:on={!picked.region} onclick={() => pick('region', undefined)}>All</button>
				{#each regionRow as r (r.id)}
					<button type="button" class:on={picked.region === r.id} aria-pressed={picked.region === r.id} disabled={!r.n} onclick={() => pick('region', r.id)}>
						<span class="material-symbols-outlined" aria-hidden="true">{r.icon}</span>{r.id}<span class="c">{r.n}</span>
					</button>
				{/each}
			</div>

			<div class="chip-row">
				<span class="chip-label">Mythos</span>
				<button type="button" class:on={!picked.mythos} onclick={() => pick('mythos', undefined)}>All</button>
				{#each mythosRow as s (s.id)}
					<button type="button" class:on={picked.mythos === s.id} aria-pressed={picked.mythos === s.id} title={s.note} disabled={!s.n} onclick={() => pick('mythos', s.id)}>
						<span class="material-symbols-outlined" aria-hidden="true">{s.icon}</span>{s.id}<span class="c">{s.n}</span>
					</button>
				{/each}
			</div>

			<div class="chip-row">
				<span class="chip-label">Made in</span>
				<button type="button" class:on={!picked.origin} onclick={() => pick('origin', undefined)}>All</button>
				{#each originRow as o (o.id)}
					<button type="button" class:on={picked.origin === o.id} aria-pressed={picked.origin === o.id} disabled={!o.n} onclick={() => pick('origin', o.id)}>
						<span class="flag" aria-hidden="true">{flag(o.id)}</span>{o.id}<span class="c">{o.n}</span>
					</button>
				{/each}
			</div>

			<div class="chip-row">
				<span class="chip-label">Use</span>
				<button type="button" class:on={!picked.use} onclick={() => pick('use', undefined)}>All</button>
				{#each useRow as u (u.id)}
					<button type="button" class:on={picked.use === u.id} aria-pressed={picked.use === u.id} title={u.note} disabled={!u.n} onclick={() => pick('use', u.id)}>
						<span class="material-symbols-outlined" aria-hidden="true">{u.icon}</span>{u.id}<span class="c">{u.n}</span>
					</button>
				{/each}
				<button type="button" class="more-toggle" aria-expanded={showMore} onclick={() => (showMore = !showMore)}>
					<span class="material-symbols-outlined" aria-hidden="true">tune</span>
					More filters{#if moreActive}<span class="badge">{moreActive}</span>{/if}
				</button>
			</div>

			{#if showMore}
				<div class="more-rows">
					{#each moreRows as row (row.id)}
						<div class="chip-row">
							<span class="chip-label">{row.label}</span>
							<button type="button" class:on={!picked[row.id]} onclick={() => pick(row.id, undefined)}>All</button>
							{#each row.values as [v, n] (v)}
								<button type="button" class:on={picked[row.id] === v} aria-pressed={picked[row.id] === v} disabled={!n} onclick={() => pick(row.id, v)}>
									{v}<span class="c">{n}</span>
								</button>
							{/each}
						</div>
					{/each}
				</div>
			{/if}
		</div>

		<p class="status" aria-live="polite">
			<span>{shown.length} of {ART.length}</span>
			{#each active as a (a.k)}
				<button type="button" class="active" onclick={() => pick(a.k, a.v)} aria-label="Remove {label[a.k]}: {a.v}">
					{a.v}<span class="material-symbols-outlined" aria-hidden="true">close</span>
				</button>
			{/each}
			{#if active.length || query}
				<button type="button" class="link" onclick={clear}>Clear all</button>
			{/if}
		</p>

		<ul class="grid" class:compressed>
			{#each shown as a (a.id)}
				<li>
					<button type="button" class="card" onclick={() => show(a)}>
						<span class="frame">
							<img src={a.src} alt={a.title} loading="lazy" style:object-position={a.focus} />
							{#if a.more?.length}
								<span class="stack" title="{a.more.length + 1} images"><span class="material-symbols-outlined" aria-hidden="true">photo_library</span>{a.more.length + 1}</span>
							{/if}
						</span>
						<span class="cap">
							<span class="path">
								<span class="material-symbols-outlined" aria-hidden="true">{mythosIcon(a.mythos[0])}</span>
								{#if compressed}{a.mythos[0]} <span class="flag" title={a.origin[0]}>{flag(a.origin[0])}</span>{:else}{a.realm} / {a.mythos[0]} /
									<span class="flag" aria-hidden="true">{flag(a.origin[0])}</span>{a.origin[0]}{/if}
							</span>
							<span class="t">{a.title}</span>
							{#if !compressed}
								<span class="by">{a.artist} · {a.date}</span>
								{#if a.echo}
									<span class="echo {a.echo.kind}">{a.echo.text}</span>
								{:else if a.homage}
									<span class="echo homage">{a.homage}</span>
								{/if}
								<span class="uses">
									{#each a.use as u (u)}
										<span class="use" title={u}><span class="material-symbols-outlined" aria-hidden="true">{useIcon(u)}</span>{u}</span>
									{/each}
								</span>
							{/if}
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
	{#if open && current}
		<div class="view">
			<div class="stage">
				<figure>
					{#key current.src}
						<img src={current.src} alt={current.caption} />
					{/key}
					{#if view > 0}
						<figcaption>
							{current.caption}
							{#if current.href}<a href={current.href} target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>{/if}
						</figcaption>
					{/if}
				</figure>
				{#if views.length > 1}
					<div class="strip" role="tablist" aria-label="Views">
						{#each views as v, i (v.src)}
							<button type="button" role="tab" aria-selected={view === i} class:on={view === i} onclick={() => (view = i)} title={v.caption}>
								<img src={v.src} alt="" loading="lazy" />
							</button>
						{/each}
					</div>
				{/if}
			</div>

			<div class="info">
				<div class="top">
					<p class="crumbs">
						<button type="button" onclick={() => only('region', regionOf(open!.realm))}>{open.realm}</button>
						{#each open.mythos as s (s)}
							<span class="sep">/</span>
							<button type="button" onclick={() => only('mythos', s)}><span class="material-symbols-outlined" aria-hidden="true">{mythosIcon(s)}</span>{s}</button>
						{/each}
						{#each open.origin as o (o)}
							<span class="sep">/</span>
							<button type="button" onclick={() => only('origin', o)}><span class="flag" aria-hidden="true">{flag(o)}</span>{o}</button>
						{/each}
						{#if open.kingdom}
							<img class="kingdom" src={flagSrc(open.kingdom)} alt={FLAG_LABEL[open.kingdom].label} title={FLAG_LABEL[open.kingdom].label} />
						{/if}
					</p>
					<button type="button" class="icon close" onclick={() => dialog?.close()} aria-label="Close">
						<span class="material-symbols-outlined" aria-hidden="true">close</span>
					</button>
				</div>

				<h2>{open.title}</h2>
				<p class="by">{open.artist} · {open.date}</p>
				{#if open.sure !== 'certain'}<p class="sure">{SURE[open.sure]}</p>{/if}
				<p class="about">{open.about}</p>
				{#if open.where}<p class="where"><span class="material-symbols-outlined" aria-hidden="true">location_on</span>{open.where}</p>{/if}

				{#if open.echo}
					<div class="box {open.echo.kind}">
						<p class="kicker">{open.echo.kind === 'story' ? 'In King for All' : 'What we want from it'}</p>
						<p>{open.echo.text}</p>
					</div>
				{/if}
				{#if open.homage}
					<div class="box homage">
						<p class="kicker"><span class="material-symbols-outlined" aria-hidden="true">photo_camera</span>A still in homage</p>
						<p>{open.homage}</p>
					</div>
				{/if}

				<div class="tags">
					{#each open.use as u (u)}
						<button type="button" class="tag use" onclick={() => only('use', u)}><span class="material-symbols-outlined" aria-hidden="true">{useIcon(u)}</span>{u}</button>
					{/each}
					<button type="button" class="tag" onclick={() => only('era', open!.era)}>{open.era}</button>
					<button type="button" class="tag" onclick={() => only('medium', open!.medium)}>{open.medium}</button>
					{#each open.themes as t (t)}
						<button type="button" class="tag" onclick={() => only('theme', t)}>{t}</button>
					{/each}
					{#each FACETS.find((f) => f.id === 'inspo')!.get(open) as n (n)}
						<button type="button" class="tag by-inspo" onclick={() => only('inspo', n)}>{n}</button>
					{/each}
				</div>

				<div class="nav">
					<button type="button" class="icon" onclick={() => step(-1)} aria-label="Previous"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span></button>
					<span class="pos">{position} / {shown.length}</span>
					<button type="button" class="icon" onclick={() => step(1)} aria-label="Next"><span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></button>
				</div>
			</div>
		</div>
	{/if}
</dialog>

<dialog
	class="pair"
	class:closing={pairClosing}
	bind:this={pairEl}
	onclose={() => {
		pair = null;
		pairClosing = false;
	}}
	onclick={(e) => {
		if (e.target === pairEl) closePair();
	}}
	onkeydown={onPairKey}
>
	{#if pair}
		{@const mine = ourImg(pair)}
		{@const theirs = theirImg(pair)}
		<div class="pair-view">
			<header class="pair-top">
				<div>
					<p class="kicker">
						{#each pair.kinds as k (k)}
							<span class="kind"><span class="material-symbols-outlined" aria-hidden="true">{kindIcon(k)}</span>{k}</span>
						{/each}
						<span class="chip {pair.status}">{STATUS[pair.status]}</span>
					</p>
					<h2>{pair.ours}</h2>
					<p class="note">{pair.brings}</p>
				</div>
				<button type="button" class="icon close" onclick={closePair} aria-label="Close">
					<span class="material-symbols-outlined" aria-hidden="true">close</span>
				</button>
			</header>
			<div class="pair-stage">
				{#key pair.id}
					<figure>
						{#if mine}
							<img src={mine} alt="" />
						{:else}
							<span class="missing">Still to come</span>
						{/if}
						<figcaption>Ours</figcaption>
					</figure>
					<figure>
						{#if theirs}
							<img src={theirs} alt="" />
						{:else}
							<span class="missing">No source picture</span>
						{/if}
						<figcaption>
							{pair.theirs}
							<span>{srcOf(pair)?.short} · {pair.source}</span>
						</figcaption>
					</figure>
				{/key}
			</div>
			<div class="nav">
				<button type="button" class="icon" onclick={() => stepPair(-1)} aria-label="Previous parallel"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span></button>
				<span class="pos">{pairIndex + 1} / {pshown.length}</span>
				<button type="button" class="icon" onclick={() => stepPair(1)} aria-label="Next parallel"><span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></button>
			</div>
		</div>
	{/if}
</dialog>

<dialog
	class="wiki"
	bind:this={wiki}
	onclose={() => (ins = null)}
	onclick={(e) => {
		if (e.target === wiki) wiki?.close();
	}}
>
	{#if ins}
		<article class="page">
			<header>
				<div>
					<p class="kicker">
						<span class="material-symbols-outlined" aria-hidden="true">{ins.icon}</span>{CATEGORIES.find((c) => c.id === ins!.cat)?.label} · {ins.aspect}
					</p>
					<h2>{ins.name} <span class="flags">{ins.flags.join(' ')}</span></h2>
				</div>
				<button type="button" class="icon close" onclick={() => wiki?.close()} aria-label="Close">
					<span class="material-symbols-outlined" aria-hidden="true">close</span>
				</button>
			</header>

			<div class="lead">
				{#if ins.rep.img}
					<figure>
						<img src={ins.rep.img} alt={ins.rep.title} referrerpolicy="no-referrer" />
						<figcaption><cite>{ins.rep.title}</cite>, {ins.rep.by}{ins.rep.year ? `, ${ins.rep.year}` : ''}</figcaption>
					</figure>
				{/if}
				<p>{profile?.intro ?? ins.line}</p>
			</div>

			<section>
				<h3>What we take</h3>
				<p>{ins.line}</p>
			</section>

			{#if profile}
				<section>
					<h3>Works</h3>
					<ul class="works">
						{#each profile.works as w (w.title)}
							<li>
								{#if w.img}
									<img src={w.img} alt="" loading="lazy" referrerpolicy="no-referrer" />
								{:else}
									<span class="blank material-symbols-outlined" aria-hidden="true">{ins.icon}</span>
								{/if}
								<span><cite>{w.title}</cite><br /><small>{w.by}{w.year ? `, ${w.year}` : ''}</small></span>
							</li>
						{/each}
					</ul>
				</section>
				<section>
					<h3>What I like and mean to adapt</h3>
					<ul class="likes">
						{#each profile.likes as l (l)}<li>{l}</li>{/each}
					</ul>
				</section>
			{/if}

			{#if makers.length}
				<section>
					<h3>{makers.length === 1 ? 'Author' : 'Authors'}</h3>
					<ul class="makers">
						{#each makers as m (m.id)}
							<li>
								<span class="face" class:noimg={!m.img}>
									{#if m.img}<img src={m.img} alt={m.name} loading="lazy" referrerpolicy="no-referrer" />{:else}<span class="material-symbols-outlined" aria-hidden="true">person</span>{/if}
								</span>
								<div>
									<p class="nm">{m.flag} {m.name}{#if m.ko} <span class="ko" lang="ko">{m.ko}</span>{/if}</p>
									<p class="kn">{m.known}</p>
									<p>{m.takes}</p>
								</div>
							</li>
						{/each}
					</ul>
				</section>
			{/if}

			<footer>
				{#if insParallels.length}
					<button type="button" class="more" onclick={() => seeParallels(ins!.id)}>
						<span class="material-symbols-outlined" aria-hidden="true">compare_arrows</span>{insParallels.length} {insParallels.length === 1 ? 'parallel' : 'parallels'}
					</button>
				{/if}
				{#if insWorks.length}
					<button type="button" class="more" onclick={() => only('inspo', ins!.name)}>
						<span class="strip" aria-hidden="true">
							{#each insWorks.slice(0, 4) as w (w.id)}<img src={w.src} alt="" loading="lazy" style:object-position={w.focus} />{/each}
						</span>
						{insWorks.length} {insWorks.length === 1 ? 'picture' : 'pictures'} in the gallery
					</button>
				{/if}
			</footer>
		</article>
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

	/* ------------------------------------------------ parallels */

	.parallels {
		max-width: 76rem;
		margin-inline: auto;

		.tools,
		.filters,
		.status {
			margin-inline: 0;
		}
	}

	.plist {
		list-style: none;
		margin: 0.8rem 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 30rem), 1fr));
		gap: 0.7rem;
	}

	.prow {
		display: grid;
		grid-template-columns: 1.4fr 1fr;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-panel, 14px);
		background: var(--panel);
		overflow: hidden;

		@media (max-width: 34rem) {
			grid-template-columns: 1fr;
		}

		p {
			margin: 0;
		}

		.thumb {
			flex: none;
			width: 4.2rem;
			height: 4.2rem;
			border-radius: 10px;
			object-fit: cover;
			object-position: 50% 25%;
			background: #0b0b0c;
		}

		.ours {
			display: flex;
			gap: 0.7rem;
			padding: 0.8rem 0.9rem;
		}

		.tags {
			display: flex;
			align-items: center;
			gap: 0.3rem;
			font-family: var(--ui);
			font-size: 0.7rem;
			color: var(--fg-faint);

			.material-symbols-outlined {
				font-size: 0.95rem;
			}
		}

		.ours-t {
			margin-top: 0.2rem;
			font-family: var(--serif);
			font-size: 1.05rem;
			line-height: 1.3;
			color: var(--fg-strong);
		}

		.note {
			margin-top: 0.25rem;
			font-size: 0.85rem;
			line-height: 1.45;
			color: var(--fg-dim);
		}

		.theirs {
			display: flex;
			align-items: center;
			gap: 0.6rem;
			padding: 0.8rem 0.9rem;
			border: 0;
			border-left: 1px solid var(--hairline);
			background: color-mix(in srgb, var(--fg-faint) 6%, transparent);
			text-align: left;
			font: inherit;
			color: inherit;
			cursor: pointer;

			&:disabled {
				cursor: default;
			}

			&:not(:disabled):hover .theirs-t {
				text-decoration: underline;
			}

			@media (max-width: 34rem) {
				border-left: 0;
				border-top: 1px solid var(--hairline);
			}
		}

		.arrow {
			font-size: 1.2rem;
			color: var(--fg-faint);
		}

		.blank {
			display: grid;
			place-items: center;
			font-size: 1.8rem;
			color: var(--fg-faint);
		}

		.t {
			display: flex;
			flex-direction: column;
			gap: 0.15rem;
		}

		.theirs-t {
			font-family: var(--serif);
			font-style: italic;
			font-size: 0.95rem;
			color: var(--fg-dim);
		}

		.src {
			font-family: var(--ui);
			font-size: 0.72rem;
			color: var(--fg-faint);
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

	.lede.small {
		font-size: 0.98rem;
		margin-top: -0.3rem;
	}

	.aspects {
		list-style: none;
		padding: 0;
		margin: 1.4rem auto 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 14.5rem), 1fr));
		gap: 1.1rem;
	}

	.aspect {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-panel, 14px);
		background: var(--panel);
		transition: transform 0.25s var(--ease, ease), box-shadow 0.25s var(--ease, ease);

		&:hover {
			transform: translateY(-2px);
			box-shadow: var(--shadow-lift);

			figure img {
				transform: scale(1.03);
			}
		}

		figure {
			margin: 0;
			aspect-ratio: 4 / 5;
			overflow: hidden;
			background: #0b0b0c;

			img {
				display: block;
				width: 100%;
				height: 100%;
				object-fit: cover;
				object-position: 50% 20%;
				transition: transform 0.5s var(--ease, ease);
			}
		}

		.body {
			flex: 1;
			display: flex;
			flex-direction: column;
			gap: 0.3rem;
			padding: 0.85rem 0.95rem 0.95rem;
		}

		h3 {
			margin: 0;
			font-family: var(--serif);
			font-size: 1.2rem;
			font-weight: 500;
			line-height: 1.15;
		}

		.kicker {
			margin: 0;
		}

		.rep {
			margin: 0;
			font-family: var(--ui);
			font-size: 0.74rem;
			color: var(--fg-faint);

			cite {
				font-style: italic;
				color: var(--fg-dim);
			}
		}

		.line {
			margin: 0.2rem 0 0;
			font-size: 0.88rem;
			line-height: 1.5;
			color: var(--fg-dim);
		}

		.also {
			margin: 0;
			font-size: 0.78rem;
			font-style: italic;
			line-height: 1.4;
			color: var(--fg-faint);
		}

		figure {
			position: relative;

			&.noimg {
				display: grid;
				place-items: center;
				background: var(--panel-raised, #15151a);

				.open > .material-symbols-outlined {
					font-size: 4.5rem;
					color: var(--fg-faint);
				}
			}

			.flags {
				position: absolute;
				left: 0.5rem;
				bottom: 0.5rem;
				padding: 0.15rem 0.45rem;
				border-radius: 999px;
				background: rgb(0 0 0 / 0.62);
				font-size: 0.95rem;
				letter-spacing: 0.15em;
				backdrop-filter: blur(6px);
			}
		}

		.kicker {
			display: flex;
			align-items: center;
			gap: 0.35rem;

			.material-symbols-outlined {
				font-size: 1rem;
			}
		}
	}

	.interests {
		list-style: none;
		margin: 1rem 0 1.4rem;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;

		li {
			display: inline-flex;
			align-items: center;
			gap: 0.4rem;
			padding: 0.4rem 0.8rem;
			border: 1px solid var(--hairline);
			border-radius: 999px;
			background: var(--panel);
			font-family: var(--ui);
			font-size: 0.85rem;
			color: var(--fg-strong);

			.material-symbols-outlined {
				font-size: 1.1rem;
				color: var(--fg-dim);
			}
		}
	}

	.cat {
		margin-top: 2.6rem;
	}

	.cat-h {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0;
		font-family: var(--serif);
		font-size: 1.4rem;
		font-weight: 500;

		.material-symbols-outlined {
			font-size: 1.5rem;
			color: var(--fg-dim);
		}
	}

	.cat-note {
		margin: 0.2rem 0 0;
		font-size: 0.9rem;
		color: var(--fg-faint);
	}

	.see {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin-top: auto;
		padding: 0.6rem 0 0;
		border: 0;
		border-top: 1px solid var(--hairline);
		background: none;
		font-family: var(--ui);
		font-size: 0.74rem;
		color: var(--fg-dim);
		cursor: pointer;

		.strip {
			display: flex;

			img {
				width: 1.6rem;
				height: 1.6rem;
				margin-right: -0.35rem;
				object-fit: cover;
				border: 2px solid var(--panel);
				border-radius: 999px;
			}
		}

		.strip + * {
			margin-left: 0.35rem;
		}

		&:hover {
			color: var(--fg-strong);
		}

		.material-symbols-outlined {
			margin-left: auto;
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

	/* ------------------------------------------------ gallery */

	.material-symbols-outlined {
		font-size: 1.05em;
		line-height: 1;
		vertical-align: -0.15em;
	}

	.flag {
		font-size: 1.05em;
		line-height: 1;
	}

	.gallery-head .lede {
		max-width: var(--script-measure);
	}

	.tools {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin: 1.2rem 0 1rem;
	}

	.search {
		flex: 1 1 16rem;
		display: flex;
		align-items: center;
		gap: 0.45rem;
		min-width: 0;
		padding: 0 0.9rem;
		height: 2.3rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: var(--panel);
		color: var(--fg-faint);
		transition: border-color var(--duration-fast, 0.15s) var(--ease, ease);

		&:focus-within {
			border-color: color-mix(in srgb, var(--fg) 35%, transparent);
		}

		input {
			flex: 1;
			min-width: 0;
			border: 0;
			outline: 0;
			background: none;
			color: var(--fg-strong);
			font: inherit;
			font-family: var(--ui);
			font-size: 0.88rem;
		}
	}

	.sort {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		height: 2.3rem;
		padding: 0 0.4rem 0 0.75rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: var(--panel);
		color: var(--fg-faint);

		select {
			border: 0;
			background: none;
			color: var(--fg-strong);
			font-family: var(--ui);
			font-size: 0.82rem;
			cursor: pointer;
		}
	}

	.density-mode {
		display: inline-flex;
		flex: 0 0 auto;
		padding: 2px;
		border: 1px solid color-mix(in srgb, var(--fg) 18%, transparent);
		border-radius: 999px;
		font-family: var(--ui);

		button {
			padding: 0.14rem 0.65rem;
			border: 0;
			border-radius: 999px;
			background: transparent;
			font: inherit;
			font-size: 0.62rem;
			font-weight: 600;
			letter-spacing: 0.08em;
			text-transform: uppercase;
			color: var(--fg-faint);
			cursor: pointer;
			transition: color 0.2s var(--ease, ease), background 0.2s var(--ease, ease);

			&[aria-pressed='true'] {
				color: var(--bg);
				background: var(--fg-strong);
			}
		}
	}

	.filters {
		display: grid;
		gap: 0.45rem;
	}

	.chip-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.28rem 0.3rem;

		&.sub {
			animation: rise 0.25s var(--ease, ease);
		}

		button {
			display: inline-flex;
			align-items: center;
			gap: 0.3rem;
			height: 1.55rem;
			padding: 0 0.6rem;
			border: 1px solid var(--hairline);
			border-radius: 999px;
			background: transparent;
			font-family: var(--ui);
			font-size: 0.64rem;
			color: var(--fg-dim);
			cursor: pointer;
			white-space: nowrap;
			transition: color 0.18s var(--ease, ease), background 0.18s var(--ease, ease), border-color 0.18s var(--ease, ease);

			&:hover:not(:disabled) {
				color: var(--fg-strong);
				border-color: color-mix(in srgb, var(--fg) 24%, transparent);
			}

			&.on {
				border-color: color-mix(in srgb, var(--fg) 32%, transparent);
				background: color-mix(in srgb, var(--fg) 10%, transparent);
				color: var(--fg-strong);
			}

			&:disabled {
				opacity: 0.35;
				cursor: default;
			}

			.c {
				font-size: 0.58rem;
				color: var(--fg-faint);
				font-variant-numeric: tabular-nums;
			}
		}

		.more-toggle {
			margin-left: auto;
			border-style: dashed;
		}

		.badge {
			padding: 0 0.35rem;
			border-radius: 999px;
			background: var(--highlight);
			color: var(--on-highlight);
			font-size: 0.58rem;
		}
	}

	.chip-label {
		flex: 0 0 4.2rem;
		font-family: var(--ui);
		font-size: 0.58rem;
		text-transform: uppercase;
		letter-spacing: 0.12em;
		color: var(--fg-faint);

		@media (max-width: 34rem) {
			flex-basis: 100%;
		}
	}

	.more-rows {
		display: grid;
		gap: 0.45rem;
		padding: 0.6rem 0 0.2rem;
		border-top: 1px dashed var(--hairline);
		animation: rise 0.25s var(--ease, ease);
	}

	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(-4px);
		}
	}

	.status {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem;
		min-height: 1.6rem;
		margin: 1rem 0 0.9rem;
		font-family: var(--ui);
		font-size: 0.78rem;
		color: var(--fg-faint);

		.active {
			display: inline-flex;
			align-items: center;
			gap: 0.15rem;
			height: 1.4rem;
			padding: 0 0.35rem 0 0.6rem;
			border: 0;
			border-radius: 999px;
			background: color-mix(in srgb, var(--fg) 10%, transparent);
			color: var(--fg-strong);
			font-family: var(--ui);
			font-size: 0.68rem;
			cursor: pointer;
		}
	}

	.grid {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
		gap: 1rem;

		&.compressed {
			grid-template-columns: repeat(auto-fill, minmax(min(46%, 9rem), 1fr));
			gap: 0.55rem;

			.frame img {
				aspect-ratio: 1;
			}

			.cap {
				gap: 0.1rem;
				padding: 0.45rem 0.55rem 0.55rem;
			}

			.t {
				font-size: 0.82rem;
				white-space: nowrap;
				overflow: hidden;
				text-overflow: ellipsis;
			}
		}
	}

	.card {
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 100%;
		padding: 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-panel, 14px);
		overflow: hidden;
		background: var(--panel);
		color: inherit;
		text-align: left;
		cursor: zoom-in;
		transition: transform 0.25s var(--ease, ease), box-shadow 0.25s var(--ease, ease), border-color 0.25s var(--ease, ease);

		&:hover {
			transform: translateY(-2px);
			box-shadow: var(--shadow-lift);
			border-color: color-mix(in srgb, var(--fg) 18%, transparent);

			img {
				transform: scale(1.03);
			}
		}

		&:focus-visible {
			outline: 2px solid var(--gold);
			outline-offset: 2px;
		}
	}

	.frame {
		position: relative;
		display: block;
		overflow: hidden;
		background: #0b0b0c;

		img {
			display: block;
			width: 100%;
			aspect-ratio: 4 / 3;
			object-fit: cover;
			transition: transform 0.5s var(--ease, ease);
		}

		.stack {
			position: absolute;
			right: 0.45rem;
			bottom: 0.45rem;
			display: inline-flex;
			align-items: center;
			gap: 0.2rem;
			padding: 0.12rem 0.4rem;
			border-radius: 999px;
			background: rgb(0 0 0 / 0.55);
			backdrop-filter: blur(6px);
			color: #fff;
			font-family: var(--ui);
			font-size: 0.64rem;
		}
	}

	.cap {
		display: grid;
		gap: 0.25rem;
		padding: 0.75rem 0.9rem 0.9rem;

		.path {
			display: flex;
			align-items: center;
			gap: 0.25rem;
			font-family: var(--ui);
			font-size: 0.62rem;
			letter-spacing: 0.04em;
			color: var(--fg-faint);
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
		}

		.t {
			font-family: var(--serif);
			font-size: 1.02rem;
			line-height: 1.25;
			color: var(--fg-strong);
		}

		.by {
			font-family: var(--ui);
			font-size: 0.74rem;
			color: var(--fg-faint);
		}

		.echo {
			margin-top: 0.3rem;
			padding-left: 0.6rem;
			border-left: 2px solid var(--gold);
			font-size: 0.82rem;
			line-height: 1.45;
			color: var(--fg-dim);
			display: -webkit-box;
			-webkit-line-clamp: 3;
			line-clamp: 3;
			-webkit-box-orient: vertical;
			overflow: hidden;

			&.aim {
				border-left-style: dashed;
				border-left-color: var(--fg-faint);
			}

			&.homage {
				border-left-color: var(--vermilion);
			}
		}

		.uses {
			display: flex;
			flex-wrap: wrap;
			gap: 0.25rem 0.6rem;
			margin-top: 0.35rem;
		}

		.use {
			display: inline-flex;
			align-items: center;
			gap: 0.2rem;
			font-family: var(--ui);
			font-size: 0.62rem;
			color: var(--fg-faint);
		}
	}

	.empty {
		grid-column: 1 / -1;
		font-family: var(--ui);
		color: var(--fg-dim);
	}

	/* ------------------------------------------------ viewer */

	.viewer {
		width: min(74rem, calc(100vw - 1.5rem));
		max-width: none;
		max-height: calc(100dvh - 1.5rem);
		padding: 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-panel, 14px);
		overflow: hidden;
		background: var(--bg-raised, var(--bg));
		color: var(--fg);
		box-shadow: var(--shadow-float);

		&[open] {
			animation: pop 0.28s var(--ease, ease);
		}

		&[open]::backdrop {
			animation: fade 0.28s var(--ease, ease);
		}

		&::backdrop {
			background: rgb(0 0 0 / 0.72);
			backdrop-filter: blur(4px);
		}
	}

	@keyframes pop {
		from {
			opacity: 0;
			transform: translateY(8px) scale(0.98);
		}
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
	}

	.view {
		display: grid;
		grid-template-columns: minmax(0, 1.55fr) minmax(17rem, 1fr);
		height: min(46rem, calc(100dvh - 1.5rem));

		@media (max-width: 48rem) {
			grid-template-columns: 1fr;
			height: auto;
			max-height: calc(100dvh - 1.5rem);
			overflow-y: auto;
		}
	}

	.stage {
		display: flex;
		flex-direction: column;
		min-height: 0;
		background: #0b0b0c;

		figure {
			position: relative;
			flex: 1;
			min-height: 0;
			margin: 0;
			display: grid;
			place-items: center;
			padding: 0.75rem;

			img {
				max-width: 100%;
				max-height: 100%;
				object-fit: contain;
				animation: fade 0.3s var(--ease, ease);

				@media (max-width: 48rem) {
					max-height: 58dvh;
				}
			}
		}

		figcaption {
			position: absolute;
			left: 0.75rem;
			right: 0.75rem;
			bottom: 0.75rem;
			display: flex;
			flex-wrap: wrap;
			justify-content: space-between;
			gap: 0.3rem 1rem;
			padding: 0.4rem 0.7rem;
			border-radius: 8px;
			background: rgb(0 0 0 / 0.55);
			backdrop-filter: blur(6px);
			color: #eee;
			font-family: var(--ui);
			font-size: 0.74rem;

			a {
				color: #fff;
				text-underline-offset: 0.2em;
			}
		}
	}

	.strip {
		display: flex;
		gap: 0.4rem;
		padding: 0 0.75rem 0.75rem;
		overflow-x: auto;

		button {
			flex: 0 0 auto;
			padding: 0;
			border: 2px solid transparent;
			border-radius: 7px;
			background: none;
			opacity: 0.55;
			cursor: pointer;
			transition: opacity 0.2s var(--ease, ease), border-color 0.2s var(--ease, ease);

			&:hover {
				opacity: 0.85;
			}

			&.on {
				opacity: 1;
				border-color: #fff;
			}
		}

		img {
			display: block;
			width: 3.6rem;
			height: 2.7rem;
			object-fit: cover;
			border-radius: 5px;
		}
	}

	.info {
		display: flex;
		flex-direction: column;
		padding: 1.1rem 1.35rem 1rem;
		overflow-y: auto;

		.top {
			display: flex;
			align-items: flex-start;
			gap: 0.5rem;
		}

		h2 {
			margin: 0.4rem 0 0.25rem;
			font-family: var(--serif);
			font-size: 1.55rem;
			font-weight: 500;
			line-height: 1.15;
			color: var(--fg-strong);
		}

		p {
			margin: 0 0 0.7rem;
		}

		.by {
			font-family: var(--ui);
			font-size: 0.82rem;
			color: var(--fg-dim);
		}

		.about {
			line-height: 1.6;
		}

		.sure {
			font-family: var(--ui);
			font-size: 0.74rem;
			color: var(--vermilion);
		}

		.where {
			display: flex;
			gap: 0.3rem;
			font-size: 0.86rem;
			font-style: italic;
			color: var(--fg-faint);
		}
	}

	.crumbs {
		flex: 1;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.15rem 0.3rem;
		margin: 0.25rem 0 0 !important;
		font-family: var(--ui);
		font-size: 0.68rem;
		letter-spacing: 0.04em;
		color: var(--fg-faint);

		button {
			display: inline-flex;
			align-items: center;
			gap: 0.2rem;
			padding: 0;
			border: 0;
			background: none;
			font: inherit;
			color: var(--fg-dim);
			cursor: pointer;

			&:hover {
				color: var(--fg-strong);
				text-decoration: underline;
				text-underline-offset: 0.2em;
			}
		}

		.sep {
			opacity: 0.5;
		}

		.kingdom {
			height: 0.95rem;
			margin-left: 0.3rem;
			border-radius: 2px;
		}
	}

	.icon {
		display: inline-grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		padding: 0;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: var(--panel);
		color: var(--fg-strong);
		cursor: pointer;
		transition: background 0.18s var(--ease, ease);

		&:hover {
			background: var(--panel-2, var(--panel));
		}

		&.close {
			flex: 0 0 auto;
			border-color: transparent;
			background: none;
		}
	}

	.box {
		margin: 0.4rem 0 0.8rem;
		padding: 0.75rem 0.9rem;
		border-radius: var(--radius-control, 8px);
		background: color-mix(in srgb, var(--gold) 12%, transparent);

		&.aim {
			background: none;
			border: 1px dashed var(--fg-faint);
		}

		&.homage {
			background: color-mix(in srgb, var(--vermilion) 9%, transparent);
		}

		.kicker {
			display: flex;
			align-items: center;
			gap: 0.3rem;
		}

		p:last-child {
			margin: 0;
			line-height: 1.5;
			color: var(--fg-strong);
		}
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin: 0.3rem 0 1rem;
	}

	.tag {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		height: 1.5rem;
		padding: 0 0.6rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: transparent;
		font-family: var(--ui);
		font-size: 0.66rem;
		color: var(--fg-dim);
		cursor: pointer;
		transition: color 0.18s var(--ease, ease), background 0.18s var(--ease, ease);

		&:hover {
			color: var(--fg-strong);
			background: color-mix(in srgb, var(--fg) 8%, transparent);
		}

		&.use {
			border-color: color-mix(in srgb, var(--fg) 28%, transparent);
			color: var(--fg-strong);
		}

		&.by-inspo {
			border-style: dashed;
		}
	}

	.nav {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin-top: auto;
		padding-top: 0.6rem;
		border-top: 1px solid var(--hairline);

		.pos {
			font-family: var(--ui);
			font-size: 0.72rem;
			color: var(--fg-faint);
			font-variant-numeric: tabular-nums;
		}
	}

	.thumb-hit {
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		border-radius: 10px;
		line-height: 0;

		&:focus-visible {
			outline: 2px solid var(--fg-strong);
			outline-offset: 2px;
		}

		.thumb {
			display: block;
		}
	}

	/* ------------------------------------------------ pair modal */

	.pair {
		width: min(78rem, calc(100vw - 1.5rem));
		max-width: none;
		max-height: calc(100dvh - 1.5rem);
		padding: 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-panel, 14px);
		overflow: hidden;
		background: var(--bg-raised, var(--bg));
		color: var(--fg);
		box-shadow: var(--shadow-float);

		&[open] {
			animation: rise 0.48s cubic-bezier(0.16, 1, 0.3, 1);
		}

		&[open]::backdrop {
			animation: fade 0.4s ease;
		}

		&.closing {
			animation: rise 0.34s cubic-bezier(0.4, 0, 1, 1) reverse forwards;
		}

		&.closing::backdrop {
			animation: fade 0.34s ease reverse forwards;
		}

		&::backdrop {
			background: rgb(0 0 0 / 0.78);
			backdrop-filter: blur(8px);
		}
	}

	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(22px) scale(0.965);
		}
	}

	.pair-view {
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
		height: min(48rem, calc(100dvh - 1.5rem));
		padding: 1rem 1rem 0.85rem;
	}

	.pair-top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;

		h2 {
			margin: 0.2rem 0 0.15rem;
			font-family: var(--serif);
			font-size: 1.45rem;
			font-weight: 500;
		}

		.note {
			margin: 0;
			color: var(--fg-dim);
		}

		.kicker {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.35rem;
			margin: 0;
		}
	}

	.pair-stage {
		flex: 1;
		min-height: 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.7rem;

		@media (max-width: 48rem) {
			grid-template-columns: 1fr;
			overflow-y: auto;
		}

		figure {
			display: flex;
			flex-direction: column;
			min-height: 0;
			margin: 0;
			background: #0b0b0c;
			border-radius: 12px;
			overflow: hidden;
		}

		img {
			flex: 1;
			min-height: 0;
			width: 100%;
			object-fit: contain;
			background: #0b0b0c;
			animation: settle 0.42s cubic-bezier(0.16, 1, 0.3, 1);
		}

		figcaption {
			display: flex;
			flex-direction: column;
			gap: 0.1rem;
			padding: 0.55rem 0.75rem 0.65rem;
			font-family: var(--ui);
			font-size: 0.78rem;
			color: var(--fg-dim);

			span {
				color: var(--fg-faint);
			}
		}

		.missing {
			flex: 1;
			display: grid;
			place-items: center;
			color: var(--fg-faint);
			font-family: var(--ui);
		}
	}

	@keyframes settle {
		from {
			opacity: 0.35;
			transform: translateY(12px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.viewer[open],
		.viewer[open]::backdrop,
		.stage img,
		.pair[open],
		.pair[open]::backdrop,
		.pair.closing,
		.pair.closing::backdrop,
		.pair-stage img,
		.chip-row.sub,
		.more-rows {
			animation: none;
		}

		.card,
		.card img {
			transition: none;
		}
	}

	/* ------------------------------------------------ parallels, v2 */

	.sub {
		margin: 0 0 0.6rem;
		font-family: var(--serif);
		font-size: 1.15rem;
		font-style: italic;
		color: var(--fg-strong);
	}

	.seg {
		display: inline-flex;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-pill, 999px);
		overflow: hidden;

		button {
			display: inline-flex;
			align-items: center;
			gap: 0.3rem;
			padding: 0.45rem 0.8rem;
			border: 0;
			background: none;
			font-family: var(--ui);
			font-size: 0.82rem;
			color: var(--fg-dim);
			cursor: pointer;

			&.on {
				background: var(--fg-strong);
				color: var(--bg);
			}

			.material-symbols-outlined {
				font-size: 1.05rem;
			}
		}
	}

	.prow {
		.kind {
			display: inline-flex;
			align-items: center;
			gap: 0.15rem;
			margin-right: 0.3rem;
		}

		.thumb.blank {
			display: grid;
			place-items: center;
			font-size: 1.4rem;
			color: var(--fg-faint);
			background: none;
			border: 1px dashed var(--hairline);
		}

		.who {
			display: flex;
			flex-wrap: wrap;
			gap: 0.25rem 0.5rem;
			margin-top: 0.35rem;
		}

		.person {
			padding: 0;
			border: 0;
			background: none;
			font-family: var(--ui);
			font-size: 0.74rem;
			color: var(--fg-dim);
			text-decoration: underline dotted;
			text-underline-offset: 0.2em;
			cursor: pointer;

			&:hover {
				color: var(--fg-strong);
			}
		}
	}

	.cgroups {
		display: grid;
		gap: 1.6rem;
		margin-top: 1rem;
	}

	.cgroup h3 {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		margin: 0 0 0.2rem;
		font-family: var(--serif);
		font-size: 1.35rem;
		color: var(--fg-strong);

		a {
			color: inherit;
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}

		.n {
			font-family: var(--ui);
			font-size: 0.75rem;
			color: var(--fg-faint);
		}
	}

	.cgroup .plist {
		margin-top: 0.4rem;
	}

	/* ------------------------------------------------ inspiration modal */

	.link.plain {
		text-decoration: none;
		font-family: inherit;
		font-size: inherit;
		text-align: left;
		color: inherit;

		&:hover {
			text-decoration: underline;
		}
	}

	.aspect figure .open {
		display: block;
		width: 100%;
		height: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		cursor: pointer;

		img {
			width: 100%;
			height: 100%;
			object-fit: cover;
		}
	}

	.more {
		display: inline-flex;
		align-items: center;
		align-self: flex-start;
		gap: 0.35rem;
		margin-top: 0.5rem;
		padding: 0.35rem 0.75rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-pill, 999px);
		background: var(--panel);
		font-family: var(--ui);
		font-size: 0.78rem;
		color: var(--fg-strong);
		cursor: pointer;

		.material-symbols-outlined {
			font-size: 1rem;
		}

		.strip {
			display: flex;

			img {
				width: 1.4rem;
				height: 1.4rem;
				margin-right: -0.3rem;
				object-fit: cover;
				border: 2px solid var(--panel);
				border-radius: 999px;
			}
		}
	}

	.wiki {
		width: min(52rem, calc(100vw - 1.5rem));
		max-width: none;
		max-height: calc(100dvh - 1.5rem);
		padding: 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-panel, 14px);
		background: var(--bg-raised, var(--bg));
		color: var(--fg);
		box-shadow: var(--shadow-float);

		&[open] {
			animation: pop 0.28s var(--ease, ease);
		}

		&::backdrop {
			background: rgb(0 0 0 / 0.72);
			backdrop-filter: blur(4px);
		}

		.page {
			padding: 1.3rem 1.6rem 1.6rem;

			h2 {
				margin: 0.15rem 0 0;
				font-family: var(--serif);
				font-size: 1.9rem;
				line-height: 1.15;
				color: var(--fg-strong);
			}

			h3 {
				margin: 1.4rem 0 0.5rem;
				padding-bottom: 0.25rem;
				border-bottom: 1px solid var(--hairline);
				font-family: var(--serif);
				font-size: 1.15rem;
				color: var(--fg-strong);
			}

			p {
				margin: 0;
				line-height: 1.55;
			}

			.kicker {
				display: flex;
				align-items: center;
				gap: 0.3rem;
				font-family: var(--ui);
				font-size: 0.75rem;
				color: var(--fg-faint);
			}

			.flags {
				font-size: 1.1rem;
			}
		}

		header {
			display: flex;
			justify-content: space-between;
			align-items: flex-start;
			gap: 1rem;
		}

		.lead {
			display: flow-root;
			margin-top: 0.8rem;

			figure {
				float: right;
				width: 10rem;
				margin: 0 0 0.6rem 1.2rem;
				padding: 0.4rem;
				border: 1px solid var(--hairline);
				background: var(--panel);

				img {
					display: block;
					width: 100%;
					height: auto;
				}

				figcaption {
					margin-top: 0.3rem;
					font-size: 0.7rem;
					line-height: 1.35;
					color: var(--fg-faint);
				}
			}
		}

		.works {
			list-style: none;
			margin: 0;
			padding: 0;
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr));
			gap: 0.6rem;

			li {
				display: flex;
				align-items: center;
				gap: 0.6rem;
				font-size: 0.88rem;
				line-height: 1.3;
			}

			img,
			.blank {
				flex: none;
				width: 3rem;
				height: 4rem;
				object-fit: cover;
				border-radius: 4px;
				background: #0b0b0c;
			}

			.blank {
				display: grid;
				place-items: center;
				background: none;
				border: 1px dashed var(--hairline);
				color: var(--fg-faint);
			}

			small {
				color: var(--fg-faint);
			}
		}

		.likes {
			margin: 0;
			padding-left: 1.2rem;

			li {
				margin: 0.2rem 0;
				line-height: 1.5;
			}
		}

		.makers {
			list-style: none;
			margin: 0;
			padding: 0;
			display: grid;
			gap: 0.8rem;

			li {
				display: flex;
				gap: 0.8rem;
			}

			.face {
				flex: none;
				width: 3.6rem;
				height: 3.6rem;
				border-radius: 50%;
				overflow: hidden;
				background: #0b0b0c;

				img {
					width: 100%;
					height: 100%;
					object-fit: cover;
					object-position: 50% 20%;
				}

				&.noimg {
					display: grid;
					place-items: center;
					color: var(--fg-faint);
				}
			}

			.nm {
				font-family: var(--ui);
				font-weight: 600;
				color: var(--fg-strong);
			}

			.kn {
				font-size: 0.8rem;
				font-style: italic;
				color: var(--fg-faint);
			}
		}

		footer {
			display: flex;
			flex-wrap: wrap;
			gap: 0.6rem;
			margin-top: 1.4rem;
		}
	}
</style>
