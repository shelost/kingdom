<script lang="ts">
	import type { CosmosScope } from '$lib/cosmos';

	/**
	 * The map's four frames drawn as nested circles leaning east: the Cosmos holds the World, the
	 * World the Ecumene, the Ecumene Samhan, each inner circle pressed to its outer one's eastern rim,
	 * the way the chronicle's world narrows toward the peninsula. Click a ring, or its name.
	 */
	let {
		value,
		ko = false,
		onpick
	}: {
		value: CosmosScope;
		ko?: boolean;
		onpick: (s: CosmosScope) => void;
	} = $props();

	/* Box 300 × 128. Largest first, so each smaller ring is drawn (and hit) above the one it sits in. */
	const H = 128;
	const CY = 64;
	const RIGHT = 296;
	const GAP = 5;
	type Ring = { id: CosmosScope; en: string; ko: string; hint: string; hintKo: string; r: number; cx: number; fill: string; tx: number; ty: number; ly: number };
	const BASE: Omit<Ring, 'cx' | 'tx' | 'ty' | 'ly'>[] = [
		{ id: 'cosmos', en: 'Cosmos', ko: '천하', hint: 'Heaven, earth and the dead', hintKo: '하늘·땅·저승', r: 62, fill: '#2b2556' },
		{ id: 'world', en: 'World', ko: '이승', hint: 'The whole living earth', hintKo: '산 자의 땅 전체', r: 46, fill: '#1d4c72' },
		{ id: 'sphere', en: 'Ecumene', ko: '거주세계', hint: 'The two courts and their seas', hintKo: '두 조정과 바다', r: 31, fill: '#1e6a5c' },
		{ id: 'samhan', en: 'Samhan', ko: '삼한', hint: 'The peninsula', hintKo: '반도', r: 16, fill: '#9a7432' }
	];
	/* where each name's leader touches its own crescent, and the name's own line */
	const TOUCH: [number, number][] = [
		[204, 38],
		[230, 57],
		[252, 71],
		[281, 64]
	];
	const RINGS: Ring[] = BASE.map((b, i) => {
		const shift = BASE.slice(0, i).reduce((s) => s + GAP, 0);
		return { ...b, cx: RIGHT - b.r - shift, tx: TOUCH[i][0], ty: TOUCH[i][1], ly: 18 + i * 30 };
	});

	let hover = $state<CosmosScope | null>(null);
</script>

<div class="rings" style:--h="{H}px">
	<svg viewBox="0 0 300 {H}" aria-hidden="true">
		<defs>
			{#each RINGS as r (r.id)}
				<radialGradient id="ring-{r.id}" cx="0.72" cy="0.45" r="0.85">
					<stop offset="0" stop-color={r.fill} stop-opacity="0.95" />
					<stop offset="1" stop-color={r.fill} stop-opacity="0.55" />
				</radialGradient>
			{/each}
		</defs>
		{#each RINGS as r (r.id)}
			<circle
				class="disc"
				class:on={value === r.id}
				class:hot={hover === r.id}
				cx={r.cx}
				cy={CY}
				r={r.r}
				fill="url(#ring-{r.id})"
			/>
		{/each}
		<!-- stars in the cosmos's crescent, a coast in Samhan's heart -->
		{#each [[196, 30], [214, 98], [202, 82], [225, 20], [236, 108]] as [x, y], i (i)}
			<circle cx={x} cy={y} r={i % 2 ? 0.9 : 1.3} fill="#f4e7c3" opacity="0.7" />
		{/each}
		<path d="M276 54 q4 3 3 8 q-2 4 2 8 q3 3 1 7" fill="none" stroke="#f4e7c3" stroke-width="1.2" opacity="0.75" />
		{#each RINGS as r (r.id)}
			<polyline
				class="lead"
				class:on={value === r.id || hover === r.id}
				points="108,{r.ly} {Math.min(r.tx - 14, 150 + RINGS.indexOf(r) * 10)},{r.ly} {r.tx},{r.ty}"
			/>
			<circle class="tip" class:on={value === r.id || hover === r.id} cx={r.tx} cy={r.ty} r="2.2" />
		{/each}
	</svg>
	{#each RINGS as r (r.id)}
		<button
			type="button"
			class="hit"
			tabindex="-1"
			aria-hidden="true"
			style:left="{((r.cx - r.r) / 300) * 100}%"
			style:top="{((CY - r.r) / H) * 100}%"
			style:width="{((r.r * 2) / 300) * 100}%"
			style:height="{((r.r * 2) / H) * 100}%"
			onpointerenter={() => (hover = r.id)}
			onpointerleave={() => (hover = null)}
			onclick={() => onpick(r.id)}
		></button>
	{/each}
	<div class="names" role="radiogroup" aria-label={ko ? '보는 범위' : 'Range'}>
		{#each RINGS as r (r.id)}
			<button
				type="button"
				role="radio"
				aria-checked={value === r.id}
				class="name"
				class:hot={hover === r.id}
				style:top="{((r.ly - 13) / H) * 100}%"
				onpointerenter={() => (hover = r.id)}
				onpointerleave={() => (hover = null)}
				onclick={() => onpick(r.id)}
			>
				<span class="dot" style:background={r.fill}></span>
				<span class="txt">
					<span class="en">{ko ? r.ko : r.en}</span>
					<span class="hint">{ko ? r.hintKo : r.hint}</span>
				</span>
			</button>
		{/each}
	</div>
</div>

<style>
	.rings {
		position: relative;
		width: 100%;
		aspect-ratio: 300 / 128;
	}
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.disc {
		stroke: rgb(255 255 255 / 0.16);
		stroke-width: 1;
		transition:
			stroke 220ms var(--ease),
			stroke-width 220ms var(--ease),
			filter 220ms var(--ease);
	}
	.disc.hot {
		stroke: rgb(255 255 255 / 0.45);
		filter: brightness(1.18);
	}
	.disc.on {
		stroke: var(--gold);
		stroke-width: 2;
		filter: brightness(1.25) drop-shadow(0 0 6px color-mix(in srgb, var(--gold) 55%, transparent));
	}
	.lead {
		fill: none;
		stroke: var(--fg-faint);
		stroke-width: 0.8;
		opacity: 0.45;
		transition:
			opacity 220ms var(--ease),
			stroke 220ms var(--ease);
	}
	.lead.on {
		stroke: var(--gold);
		opacity: 1;
	}
	.tip {
		fill: var(--fg-faint);
		opacity: 0.6;
	}
	.tip.on {
		fill: var(--gold);
		opacity: 1;
	}
	.hit {
		position: absolute;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		cursor: pointer;
	}
	.names {
		position: absolute;
		inset: 0 auto 0 0;
		width: 36%;
	}
	.name {
		position: absolute;
		left: 0;
		display: flex;
		align-items: center;
		gap: 0.4rem;
		width: 100%;
		height: 1.65rem;
		padding: 0 0.3rem;
		border: 0;
		border-radius: 0.5rem;
		background: transparent;
		color: var(--fg-faint);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			color 200ms var(--ease),
			background 200ms var(--ease);
	}
	.name:hover,
	.name.hot {
		color: var(--fg);
	}
	.name[aria-checked='true'] {
		color: var(--fg-strong);
	}
	.dot {
		flex: none;
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 50%;
		box-shadow: 0 0 0 1px rgb(255 255 255 / 0.25);
	}
	.name[aria-checked='true'] .dot {
		box-shadow: 0 0 0 2px var(--gold);
	}
	.txt {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.1;
	}
	.en {
		font-size: 0.8rem;
		font-weight: 650;
	}
	.hint {
		overflow: hidden;
		font-size: 0.58rem;
		white-space: nowrap;
		text-overflow: ellipsis;
		opacity: 0.7;
	}
</style>
