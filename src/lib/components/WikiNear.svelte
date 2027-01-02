<script lang="ts">
	/**
	 * A piece of the wiki graph around one entry: the entry in the middle, its nearest entries round it
	 * ($lib/wikiGraph says which), and the graph going on past the edges. The same dots, colours and lines as
	 * /wiki/graph. A name opens its entry; the middle one opens the whole graph there.
	 */
	import { resolve } from '$app/paths';
	import { koChrome } from '$lib/uiLang';
	import { LINK_TYPES, SHELF_COLOR, loadGraph, nearest, type Neighbourhood } from '$lib/wikiGraph';

	let { id, onOpen }: { id: string; onOpen: (id: string) => void } = $props();

	const LINK_NAME = new Map(LINK_TYPES.map((t) => [t.id, t]));

	let ko = $derived(koChrome());
	let w = $state(0);
	let graph = $state.raw<Awaited<ReturnType<typeof loadGraph>>>();
	let lit = $state(-1);
	/** An entry with one or two links needs only a line of room. */
	const H = $derived(graph && (nearest(graph, id)?.near.length ?? 3) < 3 ? 148 : 256);
	/** Where the entry itself stands: a little above the middle, since names hang below their dots. */
	const CY = $derived(H / 2 - 12);
	$effect(() => {
		loadGraph().then((g) => (graph = g));
	});

	type Dot = { x: number; y: number };
	type Placed = Omit<Neighbourhood['near'][number], 'beyond'> & Dot & { r: number; color: string; beyond: (Dot & { color: string; r: number })[] };

	/** The same piece of graph every time an entry opens: its small unevenness comes from the ids, not from chance. */
	const wobble = (s: string) => {
		let h = 2166136261;
		for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
		return ((h >>> 0) % 1000) / 1000;
	};
	const size = (links: number) => Math.min(10, 4 + Math.sqrt(links) * 0.55);
	const color = (shelf: string) => SHELF_COLOR.get(shelf) ?? '#999';

	const view = $derived.by(() => {
		if (!graph || !w) return undefined;
		const n = nearest(graph, id, w < 440 ? 6 : 8);
		if (!n) return undefined;
		const rx = Math.min(w / 2 - 62, 290);
		const count = n.near.length;
		const bond = n.self.shelf === 'bonds';
		/* Nearest first, dealt left and right in turn from the sides, where there is the most room for a name. */
		const step = (Math.PI * 2) / Math.max(count, 2);
		let angles = Array.from({ length: count }, (_, i) => i * step).sort((a, b) => Math.abs(Math.sin(a)) - Math.abs(Math.sin(b)) || b - a);
		/* A bond stands on the line between its two people; the rest take turns above and below it. */
		if (bond) {
			const above = Math.ceil((count - 2) / 2);
			angles = angles.map((_, i) => {
				if (i < 2) return i * Math.PI;
				const up = i % 2 === 0;
				const row = up ? above : count - 2 - above;
				return (up ? -1 : 1) * Math.PI * ((Math.floor((i - 2) / 2) + 1) / (row + 1));
			});
		}
		const dots: Placed[] = n.near.map((e, i) => {
			const a = angles[i] + (bond && i < 2 ? 0 : (wobble(e.node.id) - 0.5) * 0.22);
			const close = bond && i < 2 ? 0.72 : e.kind === 'family' || e.kind === 'between' ? 0.86 : 0.96;
			const x = w / 2 + Math.cos(a) * rx * close;
			const y = CY + Math.sin(a) * 88 * (Math.abs(Math.sin(a)) > 0.9 ? 1 : close);
			return {
				...e,
				x,
				y,
				r: size(e.node.links),
				color: color(e.node.shelf),
				beyond: e.beyond.map((shelf, k) => {
					/* Fan outward; straight down is where the name hangs. */
					let out = a + (k - (e.beyond.length - 1) / 2) * 0.5;
					if (Math.sin(out) > 0.8) out += Math.cos(a) < 0 ? 0.7 : -0.7;
					const far = 40 + wobble(e.node.id + k) * 46;
					return { x: x + Math.cos(out) * far * 1.25, y: y + Math.sin(out) * far, color: color(shelf), r: 1.6 + wobble(k + e.node.id) * 1.6 };
				})
			};
		});
		return { self: n.self, r: size(n.self.links) + 3, dots, cross: n.cross };
	});
	/** An entry the graph does not hold yet has no piece to show. */
	const absent = $derived(!!graph && !graph.at.has(id));
	const nameOf = (n: { name: string; ko: string }) => (ko && n.ko ? n.ko : n.name);
	const kindOf = (e: Placed) => (e.bond ? nameOf(e.bond) : ((t) => (t ? (ko ? t.ko : t.en) : ''))(LINK_NAME.get(e.kind)));
	const href = $derived(`${resolve('/wiki/graph')}?id=${encodeURIComponent(id)}`);
</script>

{#if !absent}
	<section class="near" aria-label={ko ? '가까운 항목' : 'Nearest entries'}>
		<header>
			<h2>{ko ? '가까운 항목' : 'Nearest entries'}</h2>
			<a {href}>{ko ? '그래프에서 보기' : 'See it in the graph'}</a>
		</header>
		<div class="piece" style:height="{H}px" bind:clientWidth={w}>
			{#if view}
				<svg viewBox="0 0 {w} {H}" width={w} height={H} aria-hidden="true">
					{#each view.dots as d, i (d.node.id)}
						<g class="beyond">
							{#each d.beyond as b, k (k)}
								<line x1={d.x} y1={d.y} x2={b.x} y2={b.y} />
								<circle cx={b.x} cy={b.y} r={b.r} fill={b.color} />
							{/each}
						</g>
						{#each view.cross.filter(([a]) => a === i) as [, j] (j)}
							<line class="cross" x1={d.x} y1={d.y} x2={view.dots[j].x} y2={view.dots[j].y} />
						{/each}
					{/each}
					{#each view.dots as d, i (d.node.id)}
						<line class="tie" class:bond={d.kind === 'between' || !!d.bond} class:lit={lit === i} style:--dot={d.color} x1={w / 2} y1={CY} x2={d.x} y2={d.y} />
					{/each}
				</svg>
				<a class="dot self" {href} style:left="{w / 2}px" style:top="{CY}px" style:--r="{view.r}px" style:--dot={color(view.self.shelf)}>
					<span class="mark" aria-hidden="true"></span>
					<span class="word">{nameOf(view.self)}</span>
				</a>
				{#each view.dots as d, i (d.node.id)}
					<button
						type="button"
						class="dot"
						style:left="{d.x}px"
						style:top="{d.y}px"
						style:--r="{d.r}px"
						style:--dot={d.color}
						onclick={() => onOpen(d.node.id)}
						onpointerenter={() => (lit = i)}
						onpointerleave={() => (lit = -1)}
						onfocus={() => (lit = i)}
						onblur={() => (lit = -1)}
					>
						<span class="mark" aria-hidden="true"></span>
						<span class="word">{nameOf(d.node)}</span>
						<span class="kind">{kindOf(d)}</span>
					</button>
				{/each}
			{/if}
		</div>
	</section>
{/if}

<style lang="scss">
	/* Doubled, so the detail page's own section spacing gives way. */
	.near.near {
		--ground: var(--panel);
		margin: 1.1rem 0 0.9rem;
	}
	header {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
		& h2 {
			margin: 0;
			font-family: var(--serif);
			font-size: 1.02rem;
			font-weight: 500;
			letter-spacing: -0.01em;
			color: var(--fg-strong);
		}
		& a {
			font-family: var(--ui);
			font-size: 0.74rem;
			color: var(--fg-dim);
			text-decoration: none;
			&:hover {
				color: var(--fg-strong);
				text-decoration: underline;
				text-underline-offset: 0.2em;
			}
		}
	}
	.piece {
		position: relative;
		margin-top: 0.3rem;
	}
	svg {
		position: absolute;
		inset: 0;
		display: block;
		animation: arrive 0.24s var(--ease-out);
		/* The graph goes on past this piece of it. */
		mask-image: linear-gradient(90deg, transparent, #000 9%, #000 91%, transparent), linear-gradient(transparent, #000 12%, #000 90%, transparent);
		mask-composite: intersect;
	}
	@keyframes arrive {
		from {
			opacity: 0;
		}
	}
	line {
		stroke: var(--fg-faint);
		stroke-width: 1;
	}
	.beyond {
		opacity: 0.38;
		& line {
			stroke-opacity: 0.6;
			stroke-width: 0.8;
		}
	}
	.cross {
		stroke-opacity: 0.26;
	}
	.tie {
		stroke-opacity: 0.55;
		transition:
			stroke 0.16s ease,
			stroke-opacity 0.16s ease,
			stroke-width 0.16s ease;
		&.bond {
			stroke: #e88fb0;
			stroke-width: 1.8;
			stroke-opacity: 0.75;
		}
		&.lit {
			stroke: var(--dot);
			stroke-width: 2.2;
			stroke-opacity: 1;
			&.bond {
				stroke: #e88fb0;
			}
		}
	}
	.dot {
		position: absolute;
		display: grid;
		justify-items: center;
		width: 8.2rem;
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		/* The dot sits on its point; the name hangs under it. */
		transform: translate(-50%, calc(var(--r) * -1 - 0.4rem));
		font-family: var(--ui);
		color: var(--fg);
		text-align: center;
		text-decoration: none;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		&:focus-visible {
			outline: none;
			& .mark {
				outline: 2px solid var(--fg-strong);
				outline-offset: 2px;
			}
		}
	}
	.mark {
		box-sizing: content-box;
		width: calc(var(--r) * 2);
		height: calc(var(--r) * 2);
		margin: 0.4rem 0 0.2rem;
		border-radius: 50%;
		background: var(--dot);
		/* A ring of the ground keeps a dot apart from the lines that reach it. */
		box-shadow: 0 0 0 2px var(--ground);
		transition: transform 0.18s var(--ease-out);
	}
	.word,
	.kind {
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		/* Names stay clear of the lines behind them. */
		text-shadow:
			0 0 3px var(--ground),
			0 0 3px var(--ground),
			0 0 5px var(--ground),
			0 0 7px var(--ground);
	}
	.word {
		font-size: 0.76rem;
		line-height: 1.25;
	}
	/* How the two are linked, said only when asked, so the piece stays quiet. */
	.kind {
		font-size: 0.66rem;
		line-height: 1.2;
		color: var(--fg-dim);
		opacity: 0;
		transition: opacity 0.16s ease;
	}
	.self {
		z-index: 1;
		width: max-content;
		max-width: 14rem;
		& .mark {
			box-shadow:
				0 0 0 2px var(--ground),
				0 0 0 3.5px var(--fg-strong);
		}
		& .word {
			margin-top: 0.15rem;
			font-size: 0.84rem;
			font-weight: 650;
			color: var(--fg-strong);
		}
	}
	.dot:is(:hover, :focus-visible) {
		z-index: 2;
		& .mark {
			transform: scale(1.25);
		}
		& .word {
			color: var(--fg-strong);
			text-overflow: clip;
			overflow: visible;
		}
		& .kind {
			opacity: 1;
		}
	}
	@media (max-width: 480px) {
		.dot {
			width: 5.8rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		svg {
			animation: none;
		}
		.mark,
		.tie,
		.kind {
			transition: none;
		}
	}
</style>
