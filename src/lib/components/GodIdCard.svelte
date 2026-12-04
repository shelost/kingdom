<script lang="ts">
	/**
	 * A god's staff card, upright like a badge on a lanyard. Quiet: the name is the
	 * largest thing, the grade the second. Top to bottom: the department band with
	 * the number (in order of joining), a tall portrait, the name, the post, and
	 * the grade beside a QR code that opens the god's page.
	 *
	 * It is a little 3D object: it tilts toward the pointer under perspective, a
	 * glare slides across it, and the layers (portrait, band, grade, QR) sit at
	 * different depths so they shift against each other. A chief's gold seal and a
	 * sovereign's foil catch the light. `strap` hangs it from a lanyard.
	 *
	 * The grade is dressed by its band: sovereign (foil), chief (gold seal),
	 * senior (outlined), mid (plain type), junior (lighter), special (founders,
	 * dashed and italic).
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
		fill = false,
		strap = false
	}: {
		card: GodIdCard;
		name: string;
		korean?: string;
		hanja?: string;
		art?: string;
		ko?: boolean;
		/** Take the width of the container (a grid cell) instead of a fixed one. */
		fill?: boolean;
		/** Hang it from a lanyard strap (the god's own page). */
		strap?: boolean;
	} = $props();

	const dept = $derived(GOD_DEPARTMENTS[card.dept]);
	const grade = $derived(GRADE_TITLES[card.grade]);
	const band = $derived(bandOf(card.grade));
	const qr = $derived.by(() => {
		const m = qrMatrix(`${CARD_ORIGIN}/wiki?id=${card.id}`);
		return { size: m.length, d: qrPath(m) };
	});

	let el = $state<HTMLElement>();
	let lit = $state(false);

	/** Lean toward the pointer, and slide the glare under it. Mouse and pen only. */
	function lean(e: PointerEvent) {
		if (!el || e.pointerType === 'touch') return;
		const r = el.getBoundingClientRect();
		const x = (e.clientX - r.left) / r.width;
		const y = (e.clientY - r.top) / r.height;
		el.style.setProperty('--ry', `${((x - 0.5) * 16).toFixed(2)}deg`);
		el.style.setProperty('--rx', `${((0.5 - y) * 12).toFixed(2)}deg`);
		el.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
		el.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
		lit = true;
	}

	function settle() {
		if (!el) return;
		el.style.removeProperty('--ry');
		el.style.removeProperty('--rx');
		lit = false;
	}
</script>

<div class="stage" class:fill class:hung={strap}>
	{#if strap}
		<span class="strap" aria-hidden="true"><span class="clip"></span></span>
	{/if}
	<figure
		class="id-card"
		class:retired={card.retired}
		class:lit
		data-band={band}
		data-dept={card.dept}
		style:--dept={dept.color}
		style:--dept-ink={dept.ink}
		aria-label={ko ? `${korean ?? name} 신분증` : `${name}, staff card`}
		bind:this={el}
		onpointermove={lean}
		onpointerleave={settle}
	>
		<span class="edge" aria-hidden="true"></span>
		<span class="slot" aria-hidden="true"></span>

		<header class="band">
			<span class="glyph" lang="zh-Hant">{dept.hanja}</span>
			<span class="realm">{ko ? dept.ko : dept.en}</span>
			<span class="no">{card.number}</span>
		</header>

		<div class="photo">
			{#if art}
				<img {...storyImg(art, { kind: 'portrait', alt: '', sizes: '16rem' })} />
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

		<span class="glare" aria-hidden="true"></span>
		{#if card.retired}<span class="stamp">{ko ? '퇴직' : 'Retired'}</span>{/if}
	</figure>
</div>

<style>
	.stage {
		perspective: 900px;
		width: 15rem;
	}

	.stage.fill {
		width: 100%;
	}

	/* A lanyard: a strap coming down from above, clipped through the slot. */
	.stage.hung {
		padding-top: 2.6rem;
		position: relative;
	}

	.strap {
		position: absolute;
		top: 0;
		left: 50%;
		width: 1.5rem;
		height: 3.4rem;
		margin-left: -0.75rem;
		background: linear-gradient(90deg, rgb(0 0 0 / 0.18), transparent 25%, transparent 75%, rgb(0 0 0 / 0.18)), var(--strap, #2f2d2a);
		border-radius: 0 0 3px 3px;
		z-index: 3;
		transform: translateZ(2px);
	}

	.stage.hung:has([data-dept='hanul']) .strap {
		--strap: #cdb760;
	}
	.stage.hung:has([data-dept='seochun']) .strap {
		--strap: #2f7d5b;
	}
	.stage.hung:has([data-dept='isung']) .strap {
		--strap: #b8372f;
	}
	.stage.hung:has([data-dept='jeosung']) .strap {
		--strap: #2c4f8f;
	}

	.clip {
		position: absolute;
		left: 50%;
		bottom: -0.35rem;
		width: 1.9rem;
		height: 0.85rem;
		margin-left: -0.95rem;
		border-radius: 3px;
		background: linear-gradient(#d9d6cf, #9d9a93);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.4);
	}

	.id-card {
		--ink: #1f1e1c;
		--soft: #8a867f;
		--rx: 0deg;
		--ry: 0deg;
		--gx: 50%;
		--gy: 30%;
		position: relative;
		margin: 0;
		display: grid;
		grid-template-rows: auto auto auto 1fr;
		border-radius: 14px;
		background: #fdfcfa;
		color: var(--ink);
		font-family: var(--ui);
		text-align: left;
		transform-style: preserve-3d;
		transform: rotateX(var(--rx)) rotateY(var(--ry));
		transition: transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.45s;
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.07),
			0 1px 2px rgb(0 0 0 / 0.1),
			0 18px 36px -18px rgb(0 0 0 / 0.45);
		will-change: transform;
	}

	.id-card.lit {
		transition: transform 0.08s linear, box-shadow 0.3s;
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.07),
			0 2px 4px rgb(0 0 0 / 0.12),
			calc(var(--ry) * -1.2) calc(var(--rx) * 1.4 + 22px) 38px -14px rgb(0 0 0 / 0.5);
	}

	/* The card has thickness: a darker slab behind the face, so a tilt shows an edge. */
	.edge {
		position: absolute;
		inset: 0;
		border-radius: 14px;
		background: #cfcbc2;
		transform: translateZ(-5px);
		pointer-events: none;
	}

	.slot {
		position: absolute;
		top: 0.5rem;
		left: 50%;
		width: 2.6rem;
		height: 0.42rem;
		margin-left: -1.3rem;
		border-radius: 999px;
		background: rgb(0 0 0 / 0.32);
		box-shadow: inset 0 1px 2px rgb(0 0 0 / 0.5);
		z-index: 4;
		transform: translateZ(3px);
	}

	.band {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 1.3rem 0.9rem 0.55rem;
		border-radius: 14px 14px 0 0;
		background: var(--dept);
		color: var(--dept-ink);
		font-size: 0.7rem;
		letter-spacing: 0.06em;
		transform: translateZ(4px);
	}

	.glyph {
		font-family: 'Noto Serif KR', serif;
		font-weight: 900;
		font-size: 1.1rem;
		line-height: 1;
	}

	.realm {
		font-weight: 600;
		text-transform: uppercase;
	}

	.no {
		margin-left: auto;
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 0.72rem;
		opacity: 0.85;
	}

	/* A tall portrait, lifted off the card. */
	.photo {
		margin: 0.7rem 0.8rem 0;
		aspect-ratio: 4 / 4.6;
		border-radius: 8px;
		background: #ebe7df;
		overflow: hidden;
		transform: translateZ(14px);
		box-shadow: 0 6px 14px -6px rgb(0 0 0 / 0.35);
	}

	.photo img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 15%;
		display: block;
	}

	.who {
		display: grid;
		gap: 0.15rem;
		padding: 0.75rem 0.9rem 0.6rem;
		transform: translateZ(8px);
	}

	.who p {
		margin: 0;
	}

	/* The name is the largest thing on the card. */
	.name {
		font-family: var(--serif);
		font-weight: 700;
		font-size: 1.75rem;
		line-height: 1.05;
		letter-spacing: -0.03em;
		overflow-wrap: anywhere;
	}

	.native {
		display: flex;
		gap: 0.45rem;
		font-size: 0.78rem;
		color: var(--soft);
	}

	.role {
		margin-top: 0.2rem !important;
		font-size: 0.78rem;
		line-height: 1.3;
		color: #4a4743;
	}

	.foot {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 0.6rem;
		margin: 0 0.9rem;
		padding: 0.6rem 0 0.85rem;
		border-top: 1px solid rgb(0 0 0 / 0.08);
		align-self: end;
	}

	.grade {
		display: grid;
		gap: 0.2rem;
		justify-items: start;
		transform: translateZ(12px);
	}

	/* The grade: second only to the name, dressed by band. */
	.seal {
		display: inline-block;
		padding: 0.1rem 0.6rem;
		border-radius: 7px;
		background: var(--ink);
		color: #fff;
		font-weight: 800;
		font-size: 1.7rem;
		line-height: 1.15;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}

	.title {
		font-size: 0.74rem;
		font-weight: 600;
		color: #4a4743;
	}

	[data-band='sovereign'] .seal {
		background: linear-gradient(120deg, #1f1e1c, #4a4130 40%, #1f1e1c 60%, #5a4d33);
		color: #f0d98a;
		box-shadow: 0 0 0 1px rgb(240 217 138 / 0.5);
	}

	[data-band='chief'] .seal {
		background: linear-gradient(135deg, #c9a24a, #e6cc84 55%, #b8903a);
		color: #2b2209;
		box-shadow: 0 0 0 1px rgb(120 90 20 / 0.35);
	}

	[data-band='sovereign'],
	[data-band='chief'] {
		box-shadow:
			0 0 0 1px rgb(184 144 58 / 0.55),
			0 0 0 4px #fdfcfa,
			0 0 0 5px rgb(184 144 58 / 0.3),
			0 18px 36px -18px rgb(0 0 0 / 0.45);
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
		font-size: 1.4rem;
		font-style: italic;
		font-weight: 700;
	}

	.qr {
		flex: none;
		width: 3.4rem;
		height: 3.4rem;
		border-radius: 4px;
		box-shadow: 0 0 0 1px rgb(0 0 0 / 0.08);
		transform: translateZ(6px);
	}

	/* The glare slides toward the pointer; foil bands catch it too. */
	.glare {
		position: absolute;
		inset: 0;
		border-radius: 14px;
		pointer-events: none;
		opacity: 0;
		background:
			radial-gradient(circle at var(--gx) var(--gy), rgb(255 255 255 / 0.55), transparent 45%),
			linear-gradient(115deg, transparent 30%, rgb(255 255 255 / 0.18) 45%, transparent 60%);
		mix-blend-mode: soft-light;
		transform: translateZ(18px);
		transition: opacity 0.3s;
	}

	.id-card.lit .glare {
		opacity: 1;
	}

	[data-band='sovereign'] .glare,
	[data-band='chief'] .glare {
		background:
			radial-gradient(circle at var(--gx) var(--gy), rgb(255 246 200 / 0.7), transparent 40%),
			linear-gradient(115deg, transparent 25%, rgb(255 226 140 / 0.25) 45%, rgb(160 220 255 / 0.18) 55%, transparent 70%);
		mix-blend-mode: overlay;
	}

	.stamp {
		position: absolute;
		top: 34%;
		left: 50%;
		padding: 0.1rem 0.6rem;
		border: 2px solid #b23a2c;
		border-radius: 4px;
		color: #b23a2c;
		font-weight: 800;
		font-size: 0.9rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		transform: translate(-50%, -50%) rotate(-14deg) translateZ(20px);
		opacity: 0.85;
		mix-blend-mode: multiply;
		pointer-events: none;
		background: rgb(255 255 255 / 0.4);
	}

	@media (prefers-reduced-motion: reduce) {
		.id-card,
		.id-card.lit {
			transform: none;
			transition: none;
		}
	}
</style>
