<script lang="ts">
	/**
	 * The wiki as a graph, after Obsidian's graph view: every entry a dot, every [[link]] in its note
	 * (docs/wiki/<shelf>/<id>.md) a line. Built by scripts/wiki-notes.mjs into wiki-graph.json.
	 * `?id=` opens the local graph around one entry; `depth` widens it to two steps.
	 */
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { forceSimulation, forceLink, forceManyBody, forceX, forceY, forceCollide, type Simulation } from 'd3-force';
	import { select } from 'd3-selection';
	import { zoom as d3zoom, zoomIdentity, type ZoomTransform } from 'd3-zoom';
	import SiteNavSpace from '$lib/components/SiteNavSpace.svelte';
	import { koChrome } from '$lib/uiLang';

	type Raw = { types: string[]; nodes: [string, string, string, string, string, number][]; links: [number, number, number][] };
	type N = { i: number; id: string; name: string; ko: string; shelf: string; eps: number; r: number; x?: number; y?: number; vx?: number; vy?: number; fx?: number | null; fy?: number | null };
	type L = { source: N; target: N; type: string };

	const SHELVES: { id: string; en: string; ko: string; color: string }[] = [
		{ id: 'characters', en: 'Characters', ko: '인물', color: '#d8b26a' },
		{ id: 'gods', en: 'Gods', ko: '신', color: '#e07a5f' },
		{ id: 'places', en: 'Places', ko: '장소', color: '#6fa8dc' },
		{ id: 'items', en: 'Items', ko: '물건', color: '#c9a0dc' },
		{ id: 'bonds', en: 'Bonds', ko: '관계', color: '#e88fb0' },
		{ id: 'groups', en: 'Groups', ko: '무리', color: '#93c47d' },
		{ id: 'clans', en: 'Clans', ko: '가문', color: '#b6d7a8' },
		{ id: 'organizations', en: 'Orders', ko: '조직', color: '#76a5af' },
		{ id: 'nations', en: 'Nations', ko: '나라', color: '#f6b26b' },
		{ id: 'peoples', en: 'Peoples', ko: '겨레', color: '#ffd966' },
		{ id: 'animals', en: 'Animals', ko: '동물', color: '#a2c4c9' },
		{ id: 'flowers', en: 'Flowers', ko: '꽃', color: '#ea9999' },
		{ id: 'events', en: 'Events', ko: '사건', color: '#cc6666' },
		{ id: 'concepts', en: 'Ideas', ko: '개념', color: '#b4a7d6' },
		{ id: 'culture', en: 'Culture', ko: '문화', color: '#d5a6bd' },
		{ id: 'languages', en: 'Tongues', ko: '말', color: '#9fc5e8' },
		{ id: 'other', en: 'Other', ko: '기타', color: '#999999' }
	];
	const COLOR = new Map(SHELVES.map((s) => [s.id, s.color]));
	const LINK_TYPES: { id: string; en: string; ko: string; on: boolean }[] = [
		{ id: 'family', en: 'Family', ko: '가족', on: true },
		{ id: 'between', en: 'Bonds', ko: '관계', on: true },
		{ id: 'owner', en: 'Held by', ko: '소유', on: true },
		{ id: 'maker', en: 'Made by', ko: '제작', on: true },
		{ id: 'place', en: 'Where', ko: '장소', on: true },
		{ id: 'member', en: 'Belongs to', ko: '소속', on: true },
		{ id: 'note', en: 'Written links', ko: '손으로 쓴 링크', on: true },
		{ id: 'scene', en: 'Same episodes', ko: '같은 회차', on: true },
		{ id: 'nation', en: 'Nation', ko: '나라', on: false }
	];

	let ko = $derived(koChrome());
	let canvas = $state<HTMLCanvasElement>();
	let wrap = $state<HTMLDivElement>();
	let raw = $state<Raw | null>(null);
	let shelvesOn = $state(new Set(SHELVES.map((s) => s.id)));
	let typesOn = $state(new Set(LINK_TYPES.filter((t) => t.on).map((t) => t.id)));
	let query = $state('');
	let hover = $state<N | null>(null);
	let w = $state(800);
	let h = $state(600);

	const focusId = $derived(page.url.searchParams.get('id'));
	const depth = $derived(page.url.searchParams.get('depth') === '2' ? 2 : 1);

	let nodes: N[] = [];
	let links: L[] = [];
	let adj = new Map<N, Set<N>>();
	let shown = $state.raw<{ nodes: N[]; links: L[] }>({ nodes: [], links: [] });
	let sim: Simulation<N, L> | null = null;
	let transform: ZoomTransform = zoomIdentity;
	let zoomer: ReturnType<typeof d3zoom<HTMLCanvasElement, unknown>> | null = null;

	const focus = $derived(raw && focusId ? (nodes.find((n) => n.id === focusId) ?? null) : null);
	const neighbours = $derived.by(() => {
		void shown;
		if (!focus) return [];
		return [...(adj.get(focus) ?? [])].sort((a, b) => b.eps - a.eps || a.name.localeCompare(b.name));
	});
	const hits = $derived.by(() => {
		void raw;
		const q = query.trim().toLowerCase();
		if (!q) return [];
		return nodes
			.filter((n) => n.name.toLowerCase().includes(q) || n.ko.includes(q) || n.id.includes(q))
			.sort((a, b) => b.eps - a.eps)
			.slice(0, 8);
	});

	onMount(() => {
		import('$lib/data/wiki-graph.json').then((m) => {
			const g = m.default as unknown as Raw;
			nodes = g.nodes.map(([id, name, ko, shelf, , eps], i) => ({ i, id, name, ko, shelf, eps, r: 2.2 + Math.sqrt(eps) * 1.35 }));
			links = g.links.map(([a, b, t]) => ({ source: nodes[a], target: nodes[b], type: g.types[t] }));
			raw = g;
		});
		const ro = new ResizeObserver(() => {
			if (!wrap) return;
			w = wrap.clientWidth;
			h = wrap.clientHeight;
			draw();
		});
		if (wrap) ro.observe(wrap);
		return () => {
			ro.disconnect();
			sim?.stop();
		};
	});

	/* Rebuild what is shown when the data, filters or focus change. */
	$effect(() => {
		if (!raw || !canvas) return;
		const sOn = shelvesOn;
		const tOn = typesOn;
		const fid = focusId;
		const d = depth;
		let keep = new Set(nodes.filter((n) => sOn.has(n.shelf)));
		let ls = links.filter((l) => tOn.has(l.type) && keep.has(l.source) && keep.has(l.target));
		adj = new Map();
		for (const l of ls) {
			(adj.get(l.source) ?? adj.set(l.source, new Set()).get(l.source)!).add(l.target);
			(adj.get(l.target) ?? adj.set(l.target, new Set()).get(l.target)!).add(l.source);
		}
		const f = fid ? nodes.find((n) => n.id === fid) : null;
		if (f) {
			const local = new Set([f]);
			let ring = [f];
			for (let k = 0; k < d; k++) {
				const next: N[] = [];
				for (const n of ring) for (const m of adj.get(n) ?? []) if (!local.has(m)) (local.add(m), next.push(m));
				ring = next;
			}
			keep = local;
			ls = ls.filter((l) => keep.has(l.source) && keep.has(l.target));
		}
		shown = { nodes: [...keep], links: ls };
		start(f ?? null);
	});

	function start(f: N | null) {
		sim?.stop();
		const { nodes: ns, links: ls } = shown;
		const local = !!f;
		for (const n of ns) {
			n.fx = null;
			n.fy = null;
		}
		if (f) {
			f.fx = 0;
			f.fy = 0;
		}
		sim = forceSimulation<N, L>(ns)
			.force('link', forceLink<N, L>(ls).distance((l) => (l.type === 'scene' ? 70 : 42) * (local ? 2.4 : 1)).strength((l) => (l.type === 'scene' ? 0.08 : 0.35)))
			.force('charge', forceManyBody<N>().strength(local ? -420 : -38).distanceMax(local ? 600 : 380))
			.force('x', forceX<N>(0).strength(local ? 0.02 : 0.045))
			.force('y', forceY<N>(0).strength(local ? 0.02 : 0.045))
			.force('collide', forceCollide<N>((n) => n.r + 1.5))
			.alphaDecay(0.03)
			.on('tick', draw);
		if (!zoomer && canvas) {
			zoomer = d3zoom<HTMLCanvasElement, unknown>()
				.scaleExtent([0.05, 8])
				.on('zoom', (e) => {
					transform = e.transform;
					draw();
				});
			select(canvas).call(zoomer);
		}
		if (canvas && zoomer) select(canvas).call(zoomer.transform, zoomIdentity.translate(w / 2, h / 2).scale(local ? 1 : 0.45));
	}

	function css(name: string, fallback: string) {
		return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
	}

	function draw() {
		if (!canvas) return;
		const dpr = devicePixelRatio || 1;
		if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
		if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
		const c = canvas.getContext('2d')!;
		c.setTransform(dpr, 0, 0, dpr, 0, 0);
		c.clearRect(0, 0, w, h);
		c.translate(transform.x, transform.y);
		c.scale(transform.k, transform.k);
		const lit = hover ?? focus;
		const near = lit ? (adj.get(lit) ?? new Set()) : null;
		const fg = css('--fg', '#ece9e4');
		const faint = css('--fg-faint', '#7f7a72');

		c.lineWidth = 0.6 / Math.sqrt(transform.k);
		for (const l of shown.links) {
			const on = lit && (l.source === lit || l.target === lit);
			c.strokeStyle = on ? COLOR.get(lit!.shelf)! : faint;
			c.globalAlpha = lit ? (on ? 0.9 : 0.06) : l.type === 'scene' ? 0.18 : 0.32;
			c.beginPath();
			c.moveTo(l.source.x!, l.source.y!);
			c.lineTo(l.target.x!, l.target.y!);
			c.stroke();
		}
		for (const n of shown.nodes) {
			const dim = lit && n !== lit && !near!.has(n);
			c.globalAlpha = dim ? 0.15 : 1;
			c.fillStyle = COLOR.get(n.shelf) ?? '#999';
			c.beginPath();
			c.arc(n.x!, n.y!, n.r, 0, Math.PI * 2);
			c.fill();
			if (n === lit) {
				c.strokeStyle = fg;
				c.lineWidth = 1.5 / transform.k;
				c.stroke();
			}
		}
		/* Names: the big ones always, the rest once zoomed in, the lit one's circle always. */
		c.fillStyle = fg;
		c.textAlign = 'center';
		c.textBaseline = 'top';
		const size = 11 / transform.k;
		c.font = `${size}px system-ui, sans-serif`;
		for (const n of shown.nodes) {
			const show = n === lit || near?.has(n) || n.r * transform.k > 4.5 || transform.k > 1.6;
			if (!show) continue;
			const dim = lit && n !== lit && !near!.has(n);
			c.globalAlpha = dim ? 0.12 : n === lit ? 1 : 0.85;
			c.fillText(ko && n.ko ? n.ko : n.name, n.x!, n.y! + n.r + 2 / transform.k);
		}
		c.globalAlpha = 1;
	}

	function nodeAt(ev: MouseEvent): N | null {
		if (!canvas) return null;
		const rect = canvas.getBoundingClientRect();
		const [x, y] = transform.invert([ev.clientX - rect.left, ev.clientY - rect.top]);
		let best: N | null = null;
		let bestD = Infinity;
		for (const n of shown.nodes) {
			const d = Math.hypot(n.x! - x, n.y! - y);
			if (d < Math.max(n.r + 3 / transform.k, 6 / transform.k) && d < bestD) (best = n), (bestD = d);
		}
		return best;
	}

	function onMove(ev: MouseEvent) {
		const n = nodeAt(ev);
		if (n !== hover) {
			hover = n;
			if (canvas) canvas.style.cursor = n ? 'pointer' : '';
			if (!sim || sim.alpha() < 0.02) draw();
		}
	}

	function open(id: string | null, d = depth) {
		const u = new URL(page.url);
		if (id) u.searchParams.set('id', id);
		else u.searchParams.delete('id');
		if (d === 2) u.searchParams.set('depth', '2');
		else u.searchParams.delete('depth');
		query = '';
		goto(u, { keepFocus: true, noScroll: true });
	}

	function toggle(set: Set<string>, id: string) {
		const next = new Set(set);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		return next;
	}

	const wikiHref = (id: string) => resolve(`/wiki?id=${encodeURIComponent(id)}`);
	const shelfName = (id: string) => {
		const s = SHELVES.find((x) => x.id === id);
		return s ? (ko ? s.ko : s.en) : id;
	};
</script>

<svelte:head>
	<title>{focus ? `${focus.name} · Graph` : 'Graph · Wiki · King for All'}</title>
	<meta name="description" content="Every wiki entry and every link between them: people, gods, places, items, bonds and groups." />
</svelte:head>

<main class="graph">
	<SiteNavSpace />
	<header class="top">
		<a class="back" href={resolve('/wiki')}><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span>{ko ? '위키' : 'Wiki'}</a>
		<h1>{ko ? '연결도' : 'Graph'}</h1>
		<label class="find">
			<span class="sr">{ko ? '찾기' : 'Find an entry'}</span>
			<input type="search" bind:value={query} placeholder={ko ? '찾기' : 'Find an entry'} autocomplete="off" spellcheck="false" onkeydown={(e) => e.key === 'Enter' && hits[0] && open(hits[0].id)} />
			{#if hits.length}
				<ul class="hits">
					{#each hits as n (n.id)}
						<li><button type="button" onclick={() => open(n.id)}><i style:background={COLOR.get(n.shelf)}></i>{ko && n.ko ? n.ko : n.name}<small>{shelfName(n.shelf)}</small></button></li>
					{/each}
				</ul>
			{/if}
		</label>
	</header>

	<div class="body">
		<div class="stage" bind:this={wrap}>
			<canvas
				bind:this={canvas}
				onmousemove={onMove}
				onmouseleave={() => ((hover = null), draw())}
				onclick={(e) => {
					const n = nodeAt(e);
					if (n) open(n.id);
				}}
				aria-label={ko ? '위키 연결도' : 'Graph of the wiki'}
			></canvas>
			{#if !raw}<p class="loading">{ko ? '불러오는 중…' : 'Loading…'}</p>{/if}
			{#if hover && hover !== focus}
				<p class="tip"><i style:background={COLOR.get(hover.shelf)}></i>{hover.name}{hover.ko ? ` ${hover.ko}` : ''} · {shelfName(hover.shelf)}</p>
			{/if}
			<p class="count">{shown.nodes.length} · {shown.links.length}</p>
		</div>

		<aside class="side">
			{#if focus}
				<section class="card">
					<p class="eyebrow"><i style:background={COLOR.get(focus.shelf)}></i>{shelfName(focus.shelf)}</p>
					<h2>{focus.name} {#if focus.ko}<span class="ko">{focus.ko}</span>{/if}</h2>
					<p class="row">
						<a href={wikiHref(focus.id)}>{ko ? '위키에서 읽기' : 'Open in the wiki'}</a>
						<button type="button" class:on={depth === 2} onclick={() => open(focus.id, depth === 2 ? 1 : 2)}>{ko ? '두 걸음' : 'Two steps'}</button>
						<button type="button" onclick={() => open(null)}>{ko ? '전체' : 'Whole graph'}</button>
					</p>
					<p class="note">{ko ? '규칙 노트' : 'Rules note'}: <code>docs/wiki/{focus.shelf}/{focus.id}.md</code></p>
					{#if neighbours.length}
						<ul class="near">
							{#each neighbours as n (n.id)}
								<li><button type="button" onclick={() => open(n.id)}><i style:background={COLOR.get(n.shelf)}></i>{ko && n.ko ? n.ko : n.name}</button></li>
							{/each}
						</ul>
					{/if}
				</section>
			{:else}
				<p class="lede">
					{ko
						? '위키의 모든 항목과 그 사이의 모든 링크. 점을 누르면 그 항목 둘레만 보인다.'
						: 'Every wiki entry, and every link between them. Click a dot to see only what surrounds it.'}
				</p>
			{/if}

			<fieldset>
				<legend>{ko ? '항목' : 'Entries'}</legend>
				{#each SHELVES as s (s.id)}
					<button type="button" class="chip" class:on={shelvesOn.has(s.id)} aria-pressed={shelvesOn.has(s.id)} onclick={() => (shelvesOn = toggle(shelvesOn, s.id))}
						><i style:background={s.color}></i>{ko ? s.ko : s.en}</button
					>
				{/each}
			</fieldset>
			<fieldset>
				<legend>{ko ? '링크' : 'Links'}</legend>
				{#each LINK_TYPES as t (t.id)}
					<button type="button" class="chip" class:on={typesOn.has(t.id)} aria-pressed={typesOn.has(t.id)} onclick={() => (typesOn = toggle(typesOn, t.id))}>{ko ? t.ko : t.en}</button>
				{/each}
			</fieldset>
		</aside>
	</div>
</main>

<style lang="scss">
	.graph {
		display: flex;
		flex-direction: column;
		height: 100dvh;
		color: var(--fg);
	}
	.top {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.4rem 1.25rem 0.6rem;
		h1 {
			margin: 0;
			font-family: var(--serif);
			font-size: 1.5rem;
			font-weight: 600;
			color: var(--fg-strong);
		}
	}
	.back {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		font-family: var(--ui);
		font-size: 0.8rem;
		color: var(--fg-dim);
		text-decoration: none;
		.material-symbols-outlined {
			font-size: 1rem;
		}
		&:hover {
			color: var(--fg-strong);
		}
	}
	.find {
		position: relative;
		margin-left: auto;
		width: min(18rem, 45vw);
		input {
			width: 100%;
			padding: 0.4rem 0.7rem;
			border: 1px solid var(--hairline);
			border-radius: var(--radius-pill);
			background: var(--bg-raised);
			color: var(--fg);
			font: inherit;
			font-size: 0.85rem;
		}
	}
	.hits {
		position: absolute;
		z-index: 3;
		top: calc(100% + 0.3rem);
		left: 0;
		right: 0;
		margin: 0;
		padding: 0.3rem;
		list-style: none;
		background: var(--panel);
		border: 1px solid var(--hairline);
		border-radius: var(--radius-panel);
		button {
			display: flex;
			align-items: center;
			gap: 0.45rem;
			width: 100%;
			padding: 0.35rem 0.5rem;
			border: 0;
			border-radius: var(--radius);
			background: transparent;
			color: var(--fg);
			font: inherit;
			font-size: 0.85rem;
			text-align: left;
			cursor: pointer;
			&:hover {
				background: var(--bg-raised);
			}
		}
		small {
			margin-left: auto;
			color: var(--fg-faint);
			font-size: 0.72rem;
		}
	}
	i {
		display: inline-block;
		flex: 0 0 auto;
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 50%;
		margin-right: 0.35rem;
	}
	.body {
		flex: 1 1 auto;
		display: grid;
		grid-template-columns: 1fr 19rem;
		min-height: 0;
	}
	.stage {
		position: relative;
		min-height: 0;
		overflow: hidden;
		border-top: 1px solid var(--hairline);
		canvas {
			display: block;
			width: 100%;
			height: 100%;
			touch-action: none;
		}
	}
	.loading,
	.tip,
	.count {
		position: absolute;
		margin: 0;
		font-family: var(--ui);
		font-size: 0.78rem;
		color: var(--fg-dim);
		pointer-events: none;
	}
	.loading {
		inset: 45% 0 auto;
		text-align: center;
	}
	.tip {
		left: 1rem;
		top: 0.8rem;
		padding: 0.3rem 0.6rem;
		border-radius: var(--radius-pill);
		background: var(--panel);
		color: var(--fg);
	}
	.count {
		right: 1rem;
		bottom: 0.7rem;
		font-variant-numeric: tabular-nums;
		color: var(--fg-faint);
	}
	.side {
		overflow-y: auto;
		padding: 1rem 1.1rem 2rem;
		border-top: 1px solid var(--hairline);
		border-left: 1px solid var(--hairline);
		font-family: var(--ui);
		font-size: 0.85rem;
	}
	.lede {
		margin: 0 0 1rem;
		color: var(--fg-dim);
		line-height: 1.5;
	}
	.card {
		margin-bottom: 1.2rem;
		h2 {
			margin: 0.2rem 0 0.5rem;
			font-family: var(--serif);
			font-size: 1.3rem;
			color: var(--fg-strong);
		}
		.ko {
			font-size: 0.95rem;
			color: var(--fg-dim);
		}
	}
	.eyebrow {
		display: flex;
		align-items: center;
		margin: 0;
		font-size: 0.72rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--fg-dim);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		align-items: center;
		margin: 0 0 0.6rem;
		a {
			color: var(--gold);
		}
		button {
			padding: 0.2rem 0.6rem;
			border: 1px solid var(--hairline);
			border-radius: var(--radius-pill);
			background: transparent;
			color: var(--fg-dim);
			font: inherit;
			font-size: 0.78rem;
			cursor: pointer;
			&.on,
			&:hover {
				color: var(--fg-strong);
				border-color: var(--fg-faint);
			}
		}
	}
	.note {
		margin: 0 0 0.6rem;
		color: var(--fg-faint);
		font-size: 0.74rem;
		code {
			font-size: 0.72rem;
			word-break: break-all;
		}
	}
	.near {
		margin: 0;
		padding: 0;
		list-style: none;
		max-height: 40vh;
		overflow-y: auto;
		button {
			display: flex;
			align-items: center;
			width: 100%;
			padding: 0.22rem 0.3rem;
			border: 0;
			border-radius: var(--radius);
			background: transparent;
			color: var(--fg);
			font: inherit;
			text-align: left;
			cursor: pointer;
			&:hover {
				background: var(--bg-raised);
			}
		}
	}
	fieldset {
		margin: 0 0 1rem;
		padding: 0;
		border: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		legend {
			margin-bottom: 0.4rem;
			font-size: 0.72rem;
			letter-spacing: 0.06em;
			text-transform: uppercase;
			color: var(--fg-dim);
		}
	}
	.chip {
		display: inline-flex;
		align-items: center;
		padding: 0.2rem 0.6rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-pill);
		background: transparent;
		color: var(--fg-faint);
		font: inherit;
		font-size: 0.76rem;
		cursor: pointer;
		i {
			opacity: 0.35;
		}
		&.on {
			color: var(--fg);
			border-color: var(--fg-faint);
			i {
				opacity: 1;
			}
		}
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
	@media (max-width: 760px) {
		.body {
			grid-template-columns: 1fr;
			grid-template-rows: 62dvh auto;
		}
		.side {
			border-left: 0;
		}
	}
</style>
