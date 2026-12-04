<script lang="ts">
	/**
	 * A god's staff card: department band, portrait, name, post, grade and number,
	 * the way a ministry badge hangs on a lanyard. The seal at the foot is Heaven's;
	 * the one who holds it has no card of his own.
	 */
	import { GOD_DEPARTMENTS, GRADE_TITLES, type GodIdCard } from '$lib/godRanks';
	import { storyImg } from '$lib/img';

	let {
		card,
		name,
		korean,
		hanja,
		art,
		ko = false
	}: {
		card: GodIdCard;
		name: string;
		korean?: string;
		hanja?: string;
		art?: string;
		ko?: boolean;
	} = $props();

	const dept = $derived(GOD_DEPARTMENTS[card.dept]);
	const grade = $derived(GRADE_TITLES[card.grade]);
	/** Bars from the staff number, so each card's code is its own. */
	const bars = $derived(
		[...`${card.number}${card.id}${card.dept}`].slice(0, 28).flatMap((ch, i) => {
			const c = ch.charCodeAt(0) + i * 31;
			return [1 + (c % 3), 1 + ((c >> 2) % 2)];
		})
	);
</script>

<figure
	class="id-card"
	class:light={card.dept === 'hanul'}
	class:retired={card.retired}
	style:--dept={dept.color}
	style:--dept-ink={dept.ink}
	aria-label={ko ? `${korean ?? name} 신분증` : `${name}, staff card`}
>
	<span class="slot" aria-hidden="true"></span>
	<header class="band">
		<span class="glyph" lang="zh-Hant">{dept.hanja}</span>
		<span class="dept">
			<span class="dept-name">{ko ? dept.ko : dept.en}<span class="dept-alt" lang="ko">{ko ? dept.en : dept.ko}</span></span>
			<span class="dept-gloss">{dept.gloss}</span>
		</span>
		<span class="org" lang="zh-Hant" title="三界 · The Three Realms">三界</span>
	</header>

	<div class="body">
		<div class="photo">
			{#if art}
				<img {...storyImg(art, { kind: 'portrait', alt: '', sizes: '6rem' })} />
			{/if}
			{#if card.head}<span class="head-tag">{ko ? '부서장' : 'Head'}</span>{/if}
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

	<dl class="fields">
		<div>
			<dt>{ko ? '직급' : 'Grade'}</dt>
			<dd>
				<strong>{grade.labelKo}</strong>
				<span>{ko ? (grade.ko === grade.labelKo ? '' : grade.ko) : grade.en}</span>
			</dd>
		</div>
		<div>
			<dt>{ko ? '사번' : 'No.'}</dt>
			<dd class="mono">{card.number}</dd>
		</div>
	</dl>

	<footer class="foot">
		<span class="bars" aria-hidden="true">
			{#each bars as w, i (i)}<i style:width="{w}px" class:gap={i % 2 === 1}></i>{/each}
		</span>
		<span class="seal" lang="zh-Hant" title={ko ? '하늘의 인' : 'The seal of Heaven'}>天印</span>
	</footer>

	{#if card.retired}<span class="stamp">{ko ? '퇴직' : 'Retired'}</span>{/if}
</figure>

<style>
	.id-card {
		position: relative;
		width: 15.5rem;
		margin: 0;
		border-radius: 12px;
		background: #fbfaf7;
		color: #22211f;
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.08),
			0 1px 2px rgb(0 0 0 / 0.08),
			0 12px 32px -12px rgb(0 0 0 / 0.35);
		overflow: hidden;
		font-family: var(--ui);
		transform: rotate(-1.2deg);
		transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.id-card:hover {
		transform: rotate(0deg) translateY(-2px);
	}

	.slot {
		position: absolute;
		top: 0.45rem;
		left: 50%;
		width: 2.4rem;
		height: 0.42rem;
		margin-left: -1.2rem;
		border-radius: 999px;
		background: rgb(0 0 0 / 0.28);
		box-shadow: inset 0 1px 2px rgb(0 0 0 / 0.4);
		z-index: 2;
	}

	.band {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: end;
		gap: 0.55rem;
		padding: 1.35rem 0.9rem 0.7rem;
		background: var(--dept);
		color: var(--dept-ink);
	}

	.light .band {
		background: linear-gradient(#ffffff, #f1eee6);
		border-bottom: 1px solid rgb(0 0 0 / 0.08);
	}

	.glyph {
		font-family: 'Noto Serif KR', serif;
		font-weight: 900;
		font-size: 2.3rem;
		line-height: 0.9;
	}

	.dept {
		display: grid;
		gap: 0.1rem;
		min-width: 0;
	}

	.dept-name {
		font-weight: 700;
		font-size: 0.95rem;
		letter-spacing: 0.02em;
	}

	.dept-alt {
		margin-left: 0.35rem;
		font-weight: 500;
		opacity: 0.8;
	}

	.dept-gloss {
		font-size: 0.62rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		opacity: 0.78;
	}

	.org {
		font-family: 'Noto Serif KR', serif;
		font-weight: 600;
		font-size: 0.7rem;
		writing-mode: vertical-rl;
		opacity: 0.7;
	}

	.body {
		display: grid;
		grid-template-columns: 5.2rem 1fr;
		gap: 0.8rem;
		padding: 0.9rem 0.9rem 0.6rem;
	}

	.photo {
		position: relative;
		aspect-ratio: 3 / 4;
		border-radius: 6px;
		background: #e8e4dc;
		overflow: hidden;
		box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.06);
	}

	.photo img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 18%;
		display: block;
	}

	.head-tag {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		padding: 0.12rem 0;
		background: var(--dept);
		color: var(--dept-ink);
		font-size: 0.58rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-align: center;
		text-transform: uppercase;
	}

	.light .head-tag {
		background: #22211f;
		color: #fff;
	}

	.who {
		display: grid;
		align-content: center;
		gap: 0.2rem;
		min-width: 0;
	}

	.who p {
		margin: 0;
	}

	.name {
		font-family: var(--serif);
		font-weight: 700;
		font-size: 1.15rem;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	.native {
		display: flex;
		gap: 0.4rem;
		font-size: 0.78rem;
		color: #5d5a55;
	}

	.role {
		margin-top: 0.3rem !important;
		font-size: 0.74rem;
		line-height: 1.3;
		color: #3a3835;
	}

	.fields {
		display: grid;
		grid-template-columns: 1fr 1fr;
		margin: 0 0.9rem;
		border-top: 1px solid rgb(0 0 0 / 0.1);
		border-bottom: 1px solid rgb(0 0 0 / 0.1);
	}

	.fields div {
		padding: 0.45rem 0;
	}

	.fields div + div {
		padding-left: 0.7rem;
		border-left: 1px solid rgb(0 0 0 / 0.1);
	}

	dt {
		font-size: 0.56rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: #8a867f;
	}

	dd {
		margin: 0.1rem 0 0;
		font-size: 0.74rem;
		display: flex;
		gap: 0.3rem;
		align-items: baseline;
		flex-wrap: wrap;
	}

	dd strong {
		font-size: 0.9rem;
	}

	dd span {
		color: #5d5a55;
	}

	.mono {
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 0.72rem;
		letter-spacing: 0.02em;
	}

	.foot {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0.6rem 0.9rem 0.75rem;
	}

	.bars {
		display: flex;
		height: 1.3rem;
	}

	.bars i {
		display: block;
		height: 100%;
		background: #22211f;
	}

	.bars i.gap {
		background: transparent;
	}

	.seal {
		display: grid;
		place-items: center;
		width: 1.9rem;
		height: 1.9rem;
		border: 1.5px solid #b23a2c;
		border-radius: 3px;
		color: #b23a2c;
		font-family: 'Noto Serif KR', serif;
		font-weight: 900;
		font-size: 0.62rem;
		line-height: 1;
		writing-mode: vertical-rl;
		transform: rotate(4deg);
		opacity: 0.85;
	}

	.stamp {
		position: absolute;
		top: 44%;
		left: 3.3rem;
		padding: 0.15rem 0.7rem;
		border: 2px solid #b23a2c;
		border-radius: 4px;
		color: #b23a2c;
		font-weight: 800;
		font-size: 1rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		transform: translate(-50%, -50%) rotate(-14deg);
		opacity: 0.78;
		mix-blend-mode: multiply;
		pointer-events: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.id-card,
		.id-card:hover {
			transform: none;
			transition: none;
		}
	}
</style>
