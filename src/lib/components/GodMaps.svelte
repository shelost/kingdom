<script lang="ts">
	/**
	 * The Gods shelf's two drawn views (see `$lib/godMaps`): Domains, a flat
	 * cosmos with each god in the place it keeps; Family, rough generations with
	 * the lines of birth, making and marriage. Gods the filters drop stay faintly
	 * in place, so the shape of the pantheon never changes under a search.
	 */
	import { avatarOf, godDomainOf, nameOf, type Person } from '$lib/people';
	import {
		DOMAIN_SHAPES,
		DOMAIN_VIEW,
		GENERATIONS,
		FAMILY_VIEW,
		FOUNDER_LINE_Y,
		REALM_LORDS,
		GOD_DOMAIN_WORD,
		GOD_MAP_NAME,
		domainLayout,
		familyLayout,
		type FamilyEdge,
		type GodMapRealm,
		type MapNode
	} from '$lib/godMaps';

	let {
		view,
		all,
		shown,
		ko = false,
		onOpen
	}: {
		view: 'domains' | 'family';
		/** Every god on the shelf, filters aside: the map's shape. */
		all: Person[];
		/** The gods the filters keep; the rest are drawn faint. */
		shown: Person[];
		ko?: boolean;
		onOpen: (id: string) => void;
	} = $props();

	const R = 28;
	/** The genealogy is drawn at a fixed size and scrolls sideways; the map fits its column. */
	const FAMILY_SCALE = 0.62;

	let scroller = $state<HTMLDivElement>();
	// Open the genealogy on its middle, where Hannim stands.
	$effect(() => {
		if (!family || !scroller) return;
		const top = family.nodes.find((n) => n.gen === 0);
		const x = (top?.x ?? family.width / 2) * FAMILY_SCALE;
		scroller.scrollLeft = Math.max(0, x - scroller.clientWidth / 2);
	});
	const uid = `gm${Math.random().toString(36).slice(2, 8)}`;

	let keep = $derived(new Set(shown.map((p) => p.id)));
	let domains = $derived(view === 'domains' ? domainLayout(all) : null);
	let family = $derived(view === 'family' ? familyLayout(all) : null);
	let nodes = $derived<MapNode[]>(domains?.nodes ?? family?.nodes ?? []);
	let at = $derived(new Map(nodes.map((n) => [n.id, n])));

	/** The god under the pointer or the focus: its lines light, the rest dim. */
	let hot = $state<string | null>(null);
	let hotEdges = $derived(
		hot && family ? new Set(family.edges.filter((e) => e.from === hot || e.to === hot).map(edgeKey)) : null
	);
	let hotKin = $derived(
		hot && family
			? new Set(family.edges.filter((e) => e.from === hot || e.to === hot).flatMap((e) => [e.from, e.to]))
			: null
	);

	function edgeKey(e: FamilyEdge) {
		return `${e.kind}:${e.from}>${e.to}`;
	}

	function edgePath(e: FamilyEdge): string {
		const a = at.get(e.from);
		const b = at.get(e.to);
		if (!a || !b) return '';
		if (e.kind === 'married') {
			const lift = Math.min(46, 14 + Math.abs(b.x - a.x) * 0.18);
			const y = a.y - R - 4;
			return `M${a.x},${y} C${a.x},${y - lift} ${b.x},${y - lift} ${b.x},${y}`;
		}
		const y0 = a.y + R + 46;
		const y1 = b.y - R - 6;
		const my = (y0 + y1) / 2;
		return `M${a.x},${y0} C${a.x},${my} ${b.x},${my} ${b.x},${y1}`;
	}

	const RING: Record<GodMapRealm, string> = {
		sky: 'var(--gm-sky)',
		living: 'var(--gm-living)',
		founder: 'var(--gm-founder)',
		dead: 'var(--gm-dead)',
		flower: 'var(--gm-flower)'
	};

	function word(id: string): string | undefined {
		// On the map a lord stands alone, with room for the whole title.
		const w = (view === 'domains' && REALM_LORDS[id]) || GOD_DOMAIN_WORD[id];
		return w ? (ko ? w.ko : w.en) : undefined;
	}

	function label(p: Person): string {
		const short = GOD_MAP_NAME[p.id];
		if (ko) return short?.ko ?? p.korean ?? nameOf(p);
		return short?.en ?? nameOf(p);
	}

	function initial(p: Person): string {
		return (ko ? (p.korean ?? p.name) : p.name).slice(0, 1);
	}

	function open(e: MouseEvent, id: string) {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
		e.preventDefault();
		onOpen(id);
	}

	let width = $derived(view === 'domains' ? DOMAIN_VIEW.width : (family?.width ?? 900));
	let height = $derived(view === 'domains' ? DOMAIN_VIEW.height : (family?.height ?? 900));

	const H = DOMAIN_SHAPES.hanul;
	const D = DOMAIN_SHAPES.dead;
	const L = DOMAIN_SHAPES.living;
	/** The lens where the two discs overlap: the Western Flower Field. */
	const lens = (() => {
		const d = L.cx - D.cx;
		const a = (d * d + D.r * D.r - L.r * L.r) / (2 * d);
		const h = Math.sqrt(D.r * D.r - a * a);
		const x = D.cx + a;
		return { top: [x, D.cy - h], bottom: [x, D.cy + h] } as const;
	})();
	/** The founders' part of the Living disc: below the line, right of the Dead disc. */
	const founderY = FOUNDER_LINE_Y;
	const founderHalf = Math.sqrt(L.r * L.r - (founderY - L.cy) ** 2);
	const founderLeft = Math.max(L.cx - founderHalf, D.cx + Math.sqrt(D.r * D.r - (founderY - D.cy) ** 2));
	const founderRight = L.cx + founderHalf;
	const founderPath = `M${founderLeft},${founderY} H${founderRight} A${L.r},${L.r} 0 0 1 ${L.cx - founderHalf},${founderY} Z`;
	const lensPath = `M${lens.top[0]},${lens.top[1]} A${D.r},${D.r} 0 0 1 ${lens.bottom[0]},${lens.bottom[1]} A${L.r},${L.r} 0 0 1 ${lens.top[0]},${lens.top[1]} Z`;
</script>

<div class="godmaps" class:family={view === 'family'}>
	{#if view === 'family'}
		<p class="legend" aria-hidden="true">
			<span><svg width="28" height="8"><path d="M1 4h26" class="e born" /></svg>{ko ? '낳음' : 'Born of'}</span>
			<span><svg width="28" height="8"><path d="M1 4h26" class="e made" /></svg>{ko ? '지음' : 'Made by'}</span>
			<span><svg width="28" height="8"><path d="M1 4h26" class="e married" /></svg>{ko ? '혼인' : 'Married'}</span>
			<span class="hint">{ko ? '세대는 대략입니다' : 'Generations are rough'}</span>
		</p>
	{/if}
	<div class="stage">
	{#if family}
		<ol class="gens" style:height="{height * FAMILY_SCALE}px">
			{#each GENERATIONS as g, i (g.en)}
				<li style:top="{(FAMILY_VIEW.top + i * FAMILY_VIEW.rowGap - 30) * FAMILY_SCALE}px">
					<span class="gen">{ko ? g.ko : g.en}</span>
					<span class="gen-note">{ko ? g.note.ko : g.note.en}</span>
				</li>
			{/each}
		</ol>
	{/if}
	<div class="scroller" bind:this={scroller}>
		<svg
			viewBox="0 0 {width} {height}"
			style:--min-w="{Math.round(width * 0.7)}px"
			style:width={family ? `${width * FAMILY_SCALE}px` : undefined}
			role="group"
			aria-label={view === 'domains'
				? ko
					? '신들의 영역: 하늘, 이승, 저승, 서천꽃밭'
					: 'Domains of the gods: the Sky, the Living, the Dead and the Western Flower Field'
				: ko
					? '신들의 세대와 계보'
					: 'Generations and genealogy of the gods'}
		>
			<defs>
				<clipPath id="{uid}-face" clipPathUnits="objectBoundingBox">
					<circle cx="0.5" cy="0.5" r="0.5" />
				</clipPath>
				<filter id="{uid}-soft" x="-10%" y="-30%" width="120%" height="160%">
					<feGaussianBlur stdDeviation="10" />
				</filter>
			</defs>

			{#if domains}
				<g class="realms" aria-hidden="true">
					<ellipse class="hanul-glow" cx={H.cx} cy={H.cy + 8} rx={H.rx} ry={H.ry} filter="url(#{uid}-soft)" />
					<ellipse class="hanul" cx={H.cx} cy={H.cy} rx={H.rx} ry={H.ry} />
					<circle class="disc dead" cx={D.cx} cy={D.cy} r={D.r} />
					<circle class="disc living" cx={L.cx} cy={L.cy} r={L.r} />
					<path class="founders" d={founderPath} />
					<line class="founder-line" x1={founderLeft} x2={founderRight} y1={founderY} y2={founderY} />
					<path class="lens" d={lensPath} />
					<text class="divide" x={founderRight - 24} y={founderY - 12}>{ko ? '자연' : 'Nature'}</text>
					<text class="divide founder" x={founderRight - 24} y={founderY + 30}>{ko ? '나라' : 'Nation'}</text>

					<text class="realm-name" x={H.cx} y={H.cy - H.ry + 34}>{ko ? '하늘' : 'Hanul · the Sky'}</text>
					<text class="realm-name dead" x={D.cx - 20} y={D.cy - D.r - 14}>{ko ? '저승' : 'Land of the Dead'}</text>
					<text class="realm-name living" x={L.cx + 40} y={L.cy - L.r - 12}>{ko ? '이승' : 'Land of the Living'}</text>
					<path class="lead" d="M{lens.bottom[0]},{lens.bottom[1] + 4} V{lens.bottom[1] + 118}" />
					<text class="realm-name flower" x={lens.bottom[0]} y={lens.bottom[1] + 142}
						>{ko ? '서천꽃밭' : 'Western Flower Field'}</text
					>
				</g>
				{#each domains.labels as l (l.key)}
					<text class="cluster" x={l.x} y={l.y} aria-hidden="true">{ko ? l.ko : l.en}</text>
				{/each}
			{/if}

			{#if family}
				<g aria-hidden="true">
					{#each GENERATIONS as g, i (g.en)}
						{@const y = FAMILY_VIEW.top + i * FAMILY_VIEW.rowGap}
						{#if i < GENERATIONS.length - 1}
							<line class="band" x1="0" x2={width} y1={y + R + 70} y2={y + R + 70} />
						{/if}
					{/each}
				</g>
				<g class="groups" aria-hidden="true">
					{#each family.groups as gr (gr.key)}
						<rect
							class="group"
							x={gr.x0 - R - 14}
							y={gr.y - R - 14}
							width={gr.x1 - gr.x0 + 2 * R + 28}
							height={2 * R + 72}
							rx="24"
						/>
						<text class="group-name" x={(gr.x0 + gr.x1) / 2} y={gr.y - R - 22}>{ko ? gr.ko : gr.en}</text>
					{/each}
				</g>
				<g class="edges" aria-hidden="true">
					{#each family.edges as e (edgeKey(e))}
						<path
							d={edgePath(e)}
							class="e {e.kind}"
							class:lit={hotEdges?.has(edgeKey(e))}
							class:dim={!!hotEdges && !hotEdges.has(edgeKey(e))}
						/>
					{/each}
				</g>
			{/if}

			{#each nodes as n (n.id)}
				{@const p = n.person}
				{@const art = avatarOf(p)}
				{@const w = word(n.id)}
				{@const faint = !keep.has(n.id) || (!!hotKin && !hotKin.has(n.id))}
				<a
					href="/wiki?id={n.id}"
					class="node"
					class:faint
					class:hot={hot === n.id}
					class:lord={!!REALM_LORDS[n.id]}
					aria-label={w ? `${label(p)}, ${w}` : label(p)}
					onclick={(e) => open(e, n.id)}
					onpointerenter={() => (hot = n.id)}
					onpointerleave={() => (hot = hot === n.id ? null : hot)}
					onfocus={() => (hot = n.id)}
					onblur={() => (hot = hot === n.id ? null : hot)}
				>
					<g transform="translate({n.x} {n.y})">
						<g class="face">
							<circle class="halo" r={R + 7} />
							{#if REALM_LORDS[n.id]}<circle class="lord-ring" r={R + 5} />{/if}
							<circle class="disc-bg" r={R} />
							{#if art}
								<image
									href={art}
									x={-R}
									y={-R}
									width={R * 2}
									height={R * 2}
									preserveAspectRatio="xMidYMin slice"
									clip-path="url(#{uid}-face)"
								/>
							{:else}
								<text class="initial" y="8">{initial(p)}</text>
							{/if}
							<circle class="ring" r={R} style:stroke={RING[n.realm]} />
							{#if godDomainOf(p) === 'mountain'}
								<!-- A mountain god wears a small peak at the corner of its portrait. -->
								<path class="peak" d="M{R * 0.42},{R * 1.02} l{R * 0.34},-{R * 0.6} l{R * 0.34},{R * 0.6} Z" />
							{/if}
						</g>
						<text class="name" y={R + 21}>{label(p)}</text>
						{#if w}<text class="word" y={R + 38}>{w}</text>{/if}
					</g>
				</a>
			{/each}
		</svg>
	</div>
	</div>
</div>

<style lang="scss">
	.godmaps {
		--gm-sky: #b9a77a;
		--gm-living: #c94040;
		--gm-dead: #3b6fbf;
		--gm-flower: #6fae69;
		--gm-founder: #d8b26a;
		--gm-mountain: #8fa36b;
		margin: 0.25rem 0 2.5rem;
		border: 1px solid var(--hairline);
		border-radius: 18px;
		background: color-mix(in srgb, var(--panel) 40%, transparent);
		overflow: hidden;
	}

	.stage {
		position: relative;
		display: flex;
	}

	.gens {
		position: relative;
		flex: none;
		width: 8.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
		border-right: 1px solid var(--hairline);

		li {
			position: absolute;
			left: 0.9rem;
			right: 0.6rem;
			display: flex;
			flex-direction: column;
			gap: 0.15rem;
		}
	}

	.scroller {
		flex: 1;
		min-width: 0;
		overflow-x: auto;
		scrollbar-width: thin;
		overscroll-behavior-x: contain;
		-webkit-overflow-scrolling: touch;
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
		font-family: var(--ui);
	}

	/* The genealogy is wide: below its readable size it scrolls sideways. The map shrinks on desktop and scrolls on a phone. */
	.family svg {
		width: auto;
		max-width: none;
	}

	@media (max-width: 720px) {
		svg {
			min-width: var(--min-w);
		}
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 1.1rem;
		margin: 0;
		padding: 0.75rem 1rem 0;
		font-size: 0.78rem;
		color: var(--fg-dim);

		span {
			display: inline-flex;
			align-items: center;
			gap: 0.4rem;
		}

		.hint {
			margin-left: auto;
			color: var(--fg-faint);
		}
	}

	/* the cosmos */
	.hanul {
		fill: color-mix(in srgb, var(--fg) 6%, transparent);
		stroke: color-mix(in srgb, var(--fg) 16%, transparent);
		stroke-width: 1;
	}

	.hanul-glow {
		fill: color-mix(in srgb, var(--fg) 5%, transparent);
	}

	.disc {
		stroke-width: 1.2;

		&.dead {
			fill: color-mix(in srgb, var(--gm-dead) 9%, transparent);
			stroke: color-mix(in srgb, var(--gm-dead) 40%, transparent);
		}

		&.living {
			fill: color-mix(in srgb, var(--gm-living) 7%, transparent);
			stroke: color-mix(in srgb, var(--gm-living) 36%, transparent);
		}
	}

	.founders {
		fill: color-mix(in srgb, var(--gm-founder) 11%, transparent);
	}

	.founder-line {
		stroke: color-mix(in srgb, var(--gm-founder) 55%, transparent);
		stroke-width: 1;
		stroke-dasharray: 4 5;
	}

	.divide {
		font-family: var(--serif);
		font-size: 21px;
		text-anchor: end;
		letter-spacing: 0.02em;
		fill: color-mix(in srgb, var(--gm-living) 55%, var(--fg));

		&.founder {
			fill: color-mix(in srgb, var(--gm-founder) 80%, var(--fg));
		}
	}

	.lens {
		fill: color-mix(in srgb, var(--gm-flower) 26%, transparent);
		stroke: color-mix(in srgb, var(--gm-flower) 55%, transparent);
		stroke-width: 1;
	}

	.lead {
		stroke: color-mix(in srgb, var(--gm-flower) 60%, transparent);
		stroke-width: 1;
	}

	.realm-name {
		font-family: var(--serif);
		font-size: 27px;
		font-weight: 500;
		text-anchor: middle;
		fill: var(--fg-dim);
		letter-spacing: 0.01em;

		&.dead {
			fill: color-mix(in srgb, var(--gm-dead) 70%, var(--fg));
		}

		&.living {
			fill: color-mix(in srgb, var(--gm-living) 62%, var(--fg));
		}

		&.flower {
			font-size: 21px;
			fill: color-mix(in srgb, var(--gm-flower) 70%, var(--fg));
		}
	}

	.cluster {
		font-size: 15px;
		text-anchor: middle;
		fill: var(--fg-faint);
		letter-spacing: 0.02em;
	}

	/* the genealogy */
	.band {
		stroke: var(--hairline);
		stroke-width: 1;
	}

	.gen {
		font-family: var(--serif);
		font-size: 1.15rem;
		font-weight: 500;
		line-height: 1;
		color: var(--fg-dim);
	}

	.gen-note {
		font-size: 0.72rem;
		line-height: 1.3;
		color: var(--fg-faint);
	}

	@media (max-width: 720px) {
		.gens {
			width: 4.5rem;

			.gen-note {
				display: none;
			}
		}
	}

	.e {
		fill: none;
		stroke-width: 1.4;
		stroke-linecap: round;
		transition:
			opacity 160ms var(--ease),
			stroke-width 160ms var(--ease);

		&.born {
			stroke: color-mix(in srgb, var(--fg) 42%, transparent);
		}

		&.made {
			stroke: var(--gold);
			stroke-dasharray: 5 4;
		}

		&.married {
			stroke: color-mix(in srgb, #d6336c 60%, transparent);
			stroke-dasharray: 1.5 3.5;
		}

		&.lit {
			stroke-width: 2.4;
		}

		&.dim {
			opacity: 0.18;
		}
	}

	/* a god */
	.node {
		cursor: pointer;
		outline: none;
		transition: opacity 180ms var(--ease);

		&.faint {
			opacity: 0.22;
		}

		.face {
			transition: transform 180ms var(--ease-out);
		}

		.halo {
			fill: none;
			stroke: var(--gold);
			stroke-width: 2.5;
			opacity: 0;
			transition: opacity 160ms var(--ease);
		}

		&:focus-visible .halo {
			opacity: 1;
		}

		&:active .face {
			transform: scale(0.96);
		}
	}

	@media (hover: hover) and (pointer: fine) {
		.node:hover .face,
		.node.hot .face {
			transform: scale(1.08);
		}

		.node:hover .name {
			fill: var(--fg-strong);
		}
	}

	.peak {
		fill: var(--gm-mountain);
		stroke: var(--bg);
		stroke-width: 2.5px;
		stroke-linejoin: round;
		paint-order: stroke;
	}

	.group {
		fill: color-mix(in srgb, var(--fg) 4%, transparent);
		stroke: color-mix(in srgb, var(--fg) 14%, transparent);
		stroke-width: 1;
	}

	.group-name {
		font-size: 13px;
		text-anchor: middle;
		fill: var(--fg-faint);
		letter-spacing: 0.02em;
	}

	.lord-ring {
		fill: none;
		stroke: var(--gold);
		stroke-width: 1.5;
	}

	.node.lord .name {
		font-weight: 650;
	}

	.disc-bg {
		fill: var(--panel);
	}

	.ring {
		fill: none;
		stroke-width: 2.5;
	}

	.initial {
		font-family: var(--serif);
		font-size: 24px;
		text-anchor: middle;
		fill: var(--fg-dim);
	}

	.name {
		font-size: 16.5px;
		font-weight: 500;
		text-anchor: middle;
		fill: var(--fg);
		paint-order: stroke;
		stroke: var(--bg);
		stroke-width: 4px;
		stroke-linejoin: round;
		transition: fill 140ms var(--ease);
	}

	.word {
		font-size: 13.5px;
		text-anchor: middle;
		fill: var(--fg-faint);
		paint-order: stroke;
		stroke: var(--bg);
		stroke-width: 3px;
		stroke-linejoin: round;
	}

	@media (prefers-reduced-motion: reduce) {
		.node,
		.node .face,
		.node .halo,
		.e {
			transition: none;
		}

		.node:hover .face,
		.node.hot .face,
		.node:active .face {
			transform: none;
		}
	}
</style>
