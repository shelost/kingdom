<script lang="ts" module>
	/** What the pointer's card says about the element under it. */
	export type HoverCard = {
		/** The name, in the reader's language. */
		title: string;
		/** The other language's name, smaller. */
		alt?: string;
		/** What kind of thing it is: "Iron · resource source". */
		sub?: string;
		/** How sure we are: record, a reading, or the chronicle's invention. */
		sure?: 'record' | 'approx' | 'story' | 'legend' | 'placed' | 'standing';
		/** Its colour, on the card's edge (a resource's, a realm's). */
		color?: string;
		/** A few lines about it. */
		body?: string;
		/** A line of small print: goods, dates, realm. */
		foot?: string;
		/** `true`: a click opens its wiki profile. */
		opens?: boolean;
	};
</script>

<script lang="ts">
	/**
	 * The card that follows the pointer over any element of the map (Heewon, 2026-12-10: "make sure the
	 * hover shows more information"): its name in both languages, what it is, how sure we are of it, a few
	 * lines of what it did, and whether a click opens its wiki profile. It rides in the kit's DOM layer,
	 * above the labels, and keeps itself inside the canvas.
	 */
	import { getKit } from '../../kit.svelte';

	let { card, pointer, ko = false }: { card: HoverCard | null; pointer: { x: number; y: number } | null; ko?: boolean } = $props();

	const kit = getKit();
	let box = $state<HTMLElement>();

	const SURE = {
		record: { en: 'Record', ko: '기록' },
		approx: { en: 'A reading', ko: '추정' },
		story: { en: 'Invention', ko: '창작' },
		legend: { en: 'Legend', ko: '전설' },
		placed: { en: 'Placed by us', ko: '추정' },
		standing: { en: 'Still standing', ko: '현존' }
	} as const;

	const W = 280;
	/** Right and below the pointer; flipped to the other side near an edge. */
	const spot = $derived.by(() => {
		if (!pointer) return { x: 0, y: 0 };
		const { width, height } = kit.size;
		const h = box?.offsetHeight ?? 150;
		const x = pointer.x + 18 + W > width - 8 ? pointer.x - 18 - W : pointer.x + 18;
		const y = pointer.y + 20 + h > height - 8 ? Math.max(8, pointer.y - 14 - h) : pointer.y + 20;
		return { x: Math.max(8, x), y };
	});

	function portal(layer: HTMLElement) {
		return (node: HTMLElement) => {
			layer.appendChild(node);
			return () => node.remove();
		};
	}
</script>

{#if card && pointer && kit.layer}
	<div class="card" bind:this={box} style:translate="{spot.x}px {spot.y}px" style:--cc={card.color ?? 'var(--gold)'} {@attach portal(kit.layer)} role="tooltip">
		<div class="head">
			<b class="title">{card.title}</b>
			{#if card.alt}<span class="alt">{card.alt}</span>{/if}
		</div>
		{#if card.sub || card.sure}
			<div class="meta">
				{#if card.sub}<span>{card.sub}</span>{/if}
				{#if card.sure}<i class={['sure', card.sure]}>{ko ? SURE[card.sure].ko : SURE[card.sure].en}</i>{/if}
			</div>
		{/if}
		{#if card.body}<p class="body">{card.body}</p>{/if}
		{#if card.foot}<p class="foot">{card.foot}</p>{/if}
		{#if card.opens}<p class="open">{ko ? '눌러서 위키 보기' : 'Click to open its wiki profile'}</p>{/if}
	</div>
{/if}

<style lang="scss">
	.card {
		position: absolute;
		top: 0;
		left: 0;
		z-index: 100000;
		box-sizing: border-box;
		width: 280px;
		padding: 0.7rem 0.85rem 0.75rem;
		border: 1px solid color-mix(in srgb, var(--cc) 55%, var(--hairline, #444));
		border-left: 3px solid var(--cc);
		border-radius: 8px;
		background: color-mix(in srgb, var(--panel, #16161c) 94%, transparent);
		box-shadow: 0 10px 30px rgb(0 0 0 / 0.38), 0 0 0 1px rgb(0 0 0 / 0.2);
		backdrop-filter: blur(6px);
		color: var(--fg);
		font-family: var(--ui);
		font-size: 0.78rem;
		line-height: 1.42;
		letter-spacing: var(--tracking-ui, 0);
		white-space: normal;
		text-align: left;
		pointer-events: none;
		user-select: none;
		animation: rise 140ms var(--ease, ease) both;
	}

	@keyframes rise {
		from {
			opacity: 0;
			margin-top: 4px;
		}
	}

	.head {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 0.1rem 0.5rem;
	}

	.title {
		font-family: var(--serif);
		font-size: 1rem;
		font-weight: 600;
		line-height: 1.2;
		color: var(--fg-strong, var(--fg));
	}

	.alt {
		font-size: 0.78rem;
		color: var(--fg-faint);
	}

	.meta {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.2rem 0.5rem;
		margin-top: 0.2rem;
		color: var(--fg-dim);
	}

	.sure {
		padding: 0.04rem 0.4rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--cc) 22%, transparent);
		font-size: 0.66rem;
		font-style: normal;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--fg-strong, var(--fg));
	}

	.body {
		margin: 0.45rem 0 0;
		color: var(--fg);
	}

	.foot {
		margin: 0.4rem 0 0;
		font-size: 0.7rem;
		color: var(--fg-faint);
	}

	.open {
		margin: 0.5rem 0 0;
		padding-top: 0.4rem;
		border-top: 1px solid var(--hairline, rgb(255 255 255 / 0.12));
		font-size: 0.7rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		color: var(--gold);
	}
</style>
