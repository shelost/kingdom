<script module lang="ts">
	export { normalizePantheonRealm as normalizeRealm } from '$lib/pantheonTree';
	export type { PantheonFocus as RealmId } from '$lib/pantheonTree';
</script>

<script lang="ts">
	/**
	 * Pantheon org chart: Hannim above; under him his own office, Hanul, and the
	 * three realms (Seochun, Isung, Jeosung), each led by its 1급 head, with the
	 * staff by reporting line and grade. Built from `$lib/pantheonTree`, which
	 * reads the grades and departments in `$lib/godRanks`.
	 *
	 * The flat version is a roster: one quadrant per department, reports indented
	 * under their chief, so it stays legible in a narrow sidebar. `realm` narrows
	 * it to one department, Hannim's mandate line, or Tamla; step 'realms' shows
	 * the heads only.
	 */
	import type { DiagramProps } from './registry';
	import KitStage from './three/KitStage.svelte';
	import { GOD_DEPARTMENTS } from '$lib/godRanks';
	import {
		normalizePantheonRealm,
		pantheonFoot,
		pantheonNodes,
		type PantheonNode
	} from '$lib/pantheonTree';

	let { step = 'courts', active = false, realm, flat = false }: DiagramProps = $props();

	const focus = $derived(normalizePantheonRealm(realm));
	const nodes = $derived(pantheonNodes(focus, step));
	const foot = $derived(pantheonFoot(focus));

	const W = 250;
	const ROW = 16;
	const GAP = 8;
	const INDENT = 10;

	type Row = { node: PantheonNode; depth: number; x: number; y: number; w: number; last: boolean[] };
	type Block = { rows: Row[]; x: number; y: number; w: number };

	const creator = $derived(nodes.find((n) => n.tone === 'creator' && !n.parent && n.id === 'hwanin'));

	/** Roots of each block: the four heads under Hannim, or the focus's own root. */
	const roots = $derived(
		creator && focus !== 'heaven'
			? nodes.filter((n) => n.parent === creator.id)
			: nodes.filter((n) => !n.parent)
	);

	function rowsOf(root: PantheonNode): Omit<Row, 'x' | 'y' | 'w'>[] {
		const out: Omit<Row, 'x' | 'y' | 'w'>[] = [];
		const walk = (n: PantheonNode, depth: number, last: boolean[]) => {
			out.push({ node: n, depth, last });
			const kids = nodes.filter((k) => k.parent === n.id);
			kids.forEach((k, i) => walk(k, depth + 1, [...last, i === kids.length - 1]));
		};
		walk(root, 0, []);
		return out;
	}

	const top = $derived(creator && focus !== 'heaven' ? 40 : 8);

	const blocks = $derived.by((): Block[] => {
		const cols = roots.length > 1 ? 2 : 1;
		const bw = cols === 2 ? (W - 3 * GAP) / 2 : W - 2 * GAP;
		const list = roots.map((r) => rowsOf(r));
		const out: Block[] = [];
		let y = top;
		for (let i = 0; i < list.length; i += cols) {
			const band = list.slice(i, i + cols);
			band.forEach((rows, c) => {
				const x = GAP + c * (bw + GAP);
				out.push({
					x,
					y,
					w: bw,
					rows: rows.map((r, j) => ({ ...r, x: x + 4 + r.depth * INDENT, y: y + 8 + j * ROW, w: bw - 8 - r.depth * INDENT }))
				});
			});
			y += Math.max(...band.map((b) => b.length)) * ROW + 12 + GAP;
		}
		return out;
	});

	const height = $derived(
		Math.max(top + 20, ...blocks.map((b) => b.y + b.rows.length * ROW + 12)) + 18
	);

	const COLOR: Record<PantheonNode['tone'], string> = {
		creator: '#d9b35b',
		hanul: GOD_DEPARTMENTS.hanul.color,
		seochun: GOD_DEPARTMENTS.seochun.color,
		isung: GOD_DEPARTMENTS.isung.color,
		jeosung: GOD_DEPARTMENTS.jeosung.color
	};
	const deptOf = (n: PantheonNode) => (n.tone === 'creator' ? null : GOD_DEPARTMENTS[n.tone]);

	const aria = $derived(
		`Org chart of the gods: ${nodes.map((n) => `${n.en}${n.grade ? ` (${n.grade})` : ''}`).join(', ')}.`
	);
</script>

<KitStage id="pantheon" {step} {realm} {active} {flat}>
	{#snippet fallback()}
		<svg
			viewBox="0 0 {W} {height}"
			class="dg"
			class:play={active}
			data-step={step}
			data-realm={focus ?? 'all'}
			role="img"
			aria-label={aria}
		>
			{#if creator && focus !== 'heaven'}
				<g class="node" style="--d: 0">
					<rect class="creator" x={W / 2 - 34} y="6" width="68" height="22" rx="4" />
					<text class="ko strong" x={W / 2} y="17" text-anchor="middle">한님</text>
					<text class="en" x={W / 2} y="25" text-anchor="middle">Creator</text>
				</g>
				<path class="link" d="M {W / 2} 28 V 34" />
				{#if blocks.length > 1}
					<path class="link" d="M {blocks[0].x + blocks[0].w / 2} 34 H {blocks[1].x + blocks[1].w / 2}" />
					{#each blocks.slice(0, 2) as b (b.x)}
						<path class="link" d="M {b.x + b.w / 2} 34 V {b.y}" />
					{/each}
				{/if}
			{/if}

			{#each blocks as b, bi (bi)}
				{@const head = b.rows[0].node}
				{@const dept = deptOf(head)}
				<g class="block" class:light={head.tone === 'hanul'} style="--d: {120 + bi * 120}; --tone: {COLOR[head.tone]}">
					<rect class="frame" x={b.x} y={b.y} width={b.w} height={b.rows.length * ROW + 10} rx="5" />
					{#if dept}
						<text class="glyph" x={b.x + b.w - 5} y={b.y + 13} text-anchor="end">{dept.hanja}</text>
					{/if}
					{#each b.rows as r, ri (r.node.id)}
						{@const cy = r.y + 6}
						<g class="node" class:retired={r.node.retired} style="--d: {160 + bi * 120 + ri * 30}">
							{#if r.depth > 0}
								<path
									class="tree"
									d="M {r.x - INDENT + 3} {cy - ROW + 3} V {cy} H {r.x - 1}"
								/>
							{/if}
							{#if r.depth === 0}
								<rect class="head" x={r.x - 2} y={r.y - 2} width={r.w + 4} height={ROW - 2} rx="3" />
							{:else}
								<circle class="dot" cx={r.x + 2} cy={cy - 0.5} r="2" />
							{/if}
							<text class="ko" class:strong={r.depth === 0} x={r.x + (r.depth === 0 ? 2 : 7)} y={cy + 2.5}
								>{r.node.ko}<tspan class="en" dx="3">{r.node.en}</tspan></text
							>
							{#if r.node.grade}
								<text class="grade" x={r.x + r.w - (r.depth === 0 && dept ? 12 : 0)} y={cy + 2.5} text-anchor="end"
									>{r.node.grade}</text
								>
							{/if}
						</g>
					{/each}
				</g>
			{/each}

			<text class="foot" x={W / 2} y={height - 6} text-anchor="middle">{foot.ko} · {foot.en}</text>
		</svg>
	{/snippet}
</KitStage>

<style lang="scss">
	.dg {
		font-family: var(--ui);
		width: 100%;
		height: auto;
	}

	.node,
	.block,
	.foot {
		opacity: 0;
		transition: opacity 500ms var(--ease) calc(var(--d, 0) * 1ms);
	}

	.play .node,
	.play .block,
	.play .foot {
		opacity: 1;
	}

	.creator {
		fill: #d9b35b;
	}

	.frame {
		fill: color-mix(in srgb, var(--tone) 7%, transparent);
		stroke: color-mix(in srgb, var(--tone) 55%, var(--hairline));
		stroke-width: 0.8;
	}

	.head {
		fill: var(--tone);
	}

	.glyph {
		font-family: 'Stele Text', 'Noto Serif KR', serif;
		font-weight: 900;
		font-size: 9px;
		fill: color-mix(in srgb, var(--tone) 70%, var(--fg));
		opacity: 0.55;
	}

	.dot {
		fill: var(--tone);
		stroke: color-mix(in srgb, var(--tone) 40%, var(--fg));
		stroke-width: 0.5;
	}

	.tree,
	.link {
		fill: none;
		stroke: var(--fg-faint);
		stroke-width: 0.6;
	}

	.ko {
		font-size: 7.8px;
		font-weight: 600;
		fill: var(--fg-strong);
	}

	.creator ~ .ko {
		fill: #1d1d1b;
	}

	.en {
		font-size: 6.4px;
		font-weight: 400;
		fill: var(--fg-dim);
	}

	.creator ~ .en {
		fill: #3b3326;
	}

	.grade {
		font-size: 6.4px;
		font-weight: 600;
		fill: var(--fg-dim);
		font-variant-numeric: tabular-nums;
	}

	/* Text on a filled head bar: dark on the white Hanul bar, white on the rest. */
	.head ~ .ko,
	.head ~ .ko .en,
	.head ~ .grade {
		fill: #fff;
	}

	.block.light .head ~ .ko,
	.block.light .head ~ .ko .en,
	.block.light .head ~ .grade {
		fill: #2b2a27;
	}

	.block.light .head {
		stroke: rgb(0 0 0 / 0.15);
		stroke-width: 0.6;
	}

	.play .node.retired {
		opacity: 0.6;
	}

	.foot {
		font-size: 6px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		fill: var(--fg-faint);
	}

	@media (prefers-reduced-motion: reduce) {
		.dg * {
			transition: none !important;
		}
	}
</style>
