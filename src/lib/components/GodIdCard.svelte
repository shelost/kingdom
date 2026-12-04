<script lang="ts">
	/**
	 * A god's staff card, kept quiet: the name is the largest thing on it, the
	 * grade is the second, and the rest is small. A department band on top, the
	 * portrait, the post, the number in order of joining, and a QR code that
	 * opens the god's page. How the grade is dressed follows its band: a chief's
	 * is a solid seal, a senior's an outlined one, the middle ranks plain type,
	 * the juniors a lighter one, and a special appointment is dashed.
	 */
	import { GOD_DEPARTMENTS, GRADE_TITLES, CARD_ORIGIN, bandOf, type GodIdCard } from '$lib/godRanks';
	import { qrMatrix, qrPath } from '$lib/qr';
	import { storyImg } from '$lib/img';

	let {
		card,
		name,
		korean,
		hanja,
		art,
		ko = false,
		fill = false
	}: {
		card: GodIdCard;
		name: string;
		korean?: string;
		hanja?: string;
		art?: string;
		ko?: boolean;
		/** Take the width of the container (a grid cell) instead of a fixed one. */
		fill?: boolean;
	} = $props();

	const dept = $derived(GOD_DEPARTMENTS[card.dept]);
	const grade = $derived(GRADE_TITLES[card.grade]);
	const band = $derived(bandOf(card.grade));
	const qr = $derived.by(() => {
		const m = qrMatrix(`${CARD_ORIGIN}/wiki?id=${card.id}`);
		return { size: m.length, d: qrPath(m) };
	});
</script>

<figure
	class="id-card"
	class:fill
	class:retired={card.retired}
	data-band={band}
	data-dept={card.dept}
	style:--dept={dept.color}
	style:--dept-ink={dept.ink}
	aria-label={ko ? `${korean ?? name} 신분증` : `${name}, staff card`}
>
	<header class="band">
		<span class="glyph" lang="zh-Hant">{dept.hanja}</span>
		<span class="realm">{ko ? dept.ko : dept.en}</span>
		<span class="no">{card.number}</span>
	</header>

	<div class="body">
		<div class="photo">
			{#if art}
				<img {...storyImg(art, { kind: 'portrait', alt: '', sizes: '6rem' })} />
			{/if}
		</div>
		<div class="who">
			<p class="name">{ko ? (korean ?? name) : name}</p>
			<p class="native">
				{#if !ko && korean}<span lang="ko">{korean}</span>{/if}
				{#if hanja}<span lang="zh-Hant">{hanja}</span>{/if}
			</p>
			<p class="role">{ko ? card.role.ko : card.role.en}</p>
		</div>
	</div>

	<footer class="foot">
		<div class="grade">
			<span class="seal">{grade.labelKo}</span>
			<span class="title">{ko ? (grade.ko === grade.labelKo ? '' : grade.ko) : grade.en}</span>
		</div>
		<svg class="qr" viewBox="-1 -1 {qr.size + 2} {qr.size + 2}" role="img" aria-label="QR code" shape-rendering="crispEdges">
			<rect x="-1" y="-1" width={qr.size + 2} height={qr.size + 2} fill="#fff" />
			<path d={qr.d} fill="#1f1e1c" />
		</svg>
	</footer>

	{#if card.retired}<span class="stamp">{ko ? '퇴직' : 'Retired'}</span>{/if}
</figure>

<style>
	.id-card {
		--ink: #1f1e1c;
		--soft: #8a867f;
		position: relative;
		width: 15rem;
		margin: 0;
		border-radius: 10px;
		background: #fdfcfa;
		color: var(--ink);
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.07),
			0 10px 28px -14px rgb(0 0 0 / 0.35);
		overflow: hidden;
		font-family: var(--ui);
		text-align: left;
	}

	.id-card.fill {
		width: 100%;
	}

	.band {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.5rem 0.8rem;
		background: var(--dept);
		color: var(--dept-ink);
		font-size: 0.7rem;
		letter-spacing: 0.06em;
	}

	.glyph {
		font-family: 'Noto Serif KR', serif;
		font-weight: 900;
		font-size: 1rem;
		line-height: 1;
	}

	.realm {
		font-weight: 600;
		text-transform: uppercase;
	}

	.no {
		margin-left: auto;
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 0.7rem;
		opacity: 0.85;
	}

	.body {
		display: grid;
		grid-template-columns: 4.2rem 1fr;
		gap: 0.75rem;
		padding: 0.85rem 0.8rem 0.6rem;
		align-items: center;
	}

	.photo {
		aspect-ratio: 3 / 4;
		border-radius: 5px;
		background: #ebe7df;
		overflow: hidden;
	}

	.photo img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 18%;
		display: block;
	}

	.who {
		display: grid;
		gap: 0.15rem;
		min-width: 0;
	}

	.who p {
		margin: 0;
	}

	/* The name is the largest thing on the card. */
	.name {
		font-family: var(--serif);
		font-weight: 700;
		font-size: 1.5rem;
		line-height: 1.05;
		letter-spacing: -0.03em;
		overflow-wrap: anywhere;
	}

	.native {
		display: flex;
		gap: 0.4rem;
		font-size: 0.74rem;
		color: var(--soft);
	}

	.role {
		margin-top: 0.15rem !important;
		font-size: 0.74rem;
		line-height: 1.3;
		color: #4a4743;
	}

	.foot {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 0.6rem;
		padding: 0.55rem 0.8rem 0.8rem;
		margin: 0 0.8rem;
		padding-inline: 0;
		border-top: 1px solid rgb(0 0 0 / 0.08);
	}

	.grade {
		display: grid;
		gap: 0.2rem;
		justify-items: start;
	}

	/* The grade: second only to the name, and dressed by band. */
	.seal {
		display: inline-block;
		padding: 0.12rem 0.55rem;
		border-radius: 6px;
		background: var(--ink);
		color: #fff;
		font-weight: 800;
		font-size: 1.55rem;
		line-height: 1.15;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}

	.title {
		font-size: 0.72rem;
		font-weight: 600;
		color: #4a4743;
	}

	[data-band='chief'] .seal {
		background: linear-gradient(135deg, #c9a24a, #e6cc84 55%, #b8903a);
		color: #2b2209;
		box-shadow: 0 0 0 1px rgb(120 90 20 / 0.35);
	}

	[data-band='chief'] {
		box-shadow:
			0 0 0 1px rgb(184 144 58 / 0.55),
			0 0 0 4px #fdfcfa,
			0 0 0 5px rgb(184 144 58 / 0.3),
			0 10px 28px -14px rgb(0 0 0 / 0.35);
	}

	[data-band='senior'] .seal {
		background: transparent;
		color: var(--ink);
		box-shadow: inset 0 0 0 2px var(--ink);
	}

	[data-band='mid'] .seal {
		background: transparent;
		color: var(--ink);
		padding-inline: 0;
	}

	[data-band='junior'] .seal {
		background: transparent;
		color: #5f5b55;
		padding-inline: 0;
		font-weight: 600;
	}

	[data-band='special'] {
		outline: 1.5px dashed rgb(0 0 0 / 0.3);
		outline-offset: -5px;
	}

	[data-band='special'] .seal {
		background: transparent;
		color: var(--ink);
		padding-inline: 0;
		font-size: 1.25rem;
		font-style: italic;
		font-weight: 700;
	}

	.qr {
		flex: none;
		width: 3.1rem;
		height: 3.1rem;
		border-radius: 3px;
		box-shadow: 0 0 0 1px rgb(0 0 0 / 0.08);
	}

	.stamp {
		position: absolute;
		top: 46%;
		left: 3rem;
		padding: 0.08rem 0.4rem;
		border: 1.5px solid #b23a2c;
		border-radius: 3px;
		color: #b23a2c;
		font-weight: 800;
		font-size: 0.66rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		transform: translate(-50%, -50%) rotate(-14deg);
		opacity: 0.8;
		mix-blend-mode: multiply;
		pointer-events: none;
	}
</style>
