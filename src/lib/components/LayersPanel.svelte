<!--
	The colour layers of one picture on /images (Heewon, 2026-12-19: "make the layer editing ui much
	more elegant, production quality, smoothly animated"). A floating glass panel beside the picture:
	one compact row per layer (top layer first, as in a paint program), and the row picked opens an
	editor below it: a saturation/brightness field, a hue strip, a hex code and a few house colours,
	opacity, and the sixteen blend modes (hovering one previews it on the picture).
	Rows reorder by dragging their handle, or Alt+↑/↓; Delete removes the focused row.
	While a control moves, `ondraft` shows the change on the picture; on release `onkeep` saves it.
-->
<script lang="ts">
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import { slide } from 'svelte/transition';
	import { onDestroy, onMount } from 'svelte';
	import { BLENDS, type Blend, type Layer } from '$lib/pictureEdits';

	type Props = {
		layers: Layer[];
		ko: boolean;
		showEdits: boolean;
		names: Record<Blend, string>;
		ondraft: (layers: Layer[] | null) => void;
		onkeep: (layers: Layer[], label: string) => void;
		ontoggleedits: () => void;
	};
	let { layers, ko, showEdits, names, ondraft, onkeep, ontoggleedits }: Props = $props();

	/* ---- motion ---- */
	let reduced = $state(false);
	onMount(() => {
		const m = matchMedia('(prefers-reduced-motion: reduce)');
		const set = () => (reduced = m.matches);
		set();
		m.addEventListener('change', set);
		return () => m.removeEventListener('change', set);
	});
	const ms = (n: number) => (reduced ? 0 : n);

	/** A row coming in or going out: height and opacity together, so the rows below glide. */
	function grow(node: HTMLElement, { duration = 220 }: { duration?: number } = {}) {
		const h = node.offsetHeight;
		return {
			duration: ms(duration),
			easing: cubicOut,
			css: (t: number) =>
				`overflow:hidden;height:${t * h}px;opacity:${t};transform:translateY(${(1 - t) * -6}px) scale(${0.98 + 0.02 * t})`
		};
	}

	/* ---- stable keys, so a moved row glides to its place ---- */
	let nextId = 1;
	let ids = $state<number[]>([]);
	$effect.pre(() => {
		if (ids.length !== layers.length) ids = layers.map(() => nextId++);
	});
	const rows = $derived(layers.map((l, i) => ({ l, i, id: ids[i] ?? -i - 1 })).reverse());
	let selected = $state<number | null>(null);
	const picked = $derived(rows.find((r) => r.id === selected) ?? null);

	const label = (en: string, k: string) => (ko ? k : en);
	function keep(next: Layer[], nextIds: number[], what: string) {
		ids = nextIds;
		onkeep(next, what);
	}
	function add() {
		const id = nextId++;
		keep([...layers, { color: '#c8962e', opacity: 30, blend: 'soft-light' }], [...ids, id], label('Add layer', '레이어 더하기'));
		selected = id;
	}
	function drop(i: number) {
		const id = ids[i];
		keep(
			layers.filter((_, j) => j !== i),
			ids.filter((_, j) => j !== i),
			label('Delete layer', '레이어 지우기')
		);
		if (selected === id) selected = null;
	}
	function patch(i: number, p: Partial<Layer>, what: string) {
		keep(
			layers.map((l, j) => (j === i ? { ...l, ...p } : l)),
			ids,
			what
		);
	}
	function draft(i: number, p: Partial<Layer>) {
		ondraft(layers.map((l, j) => (j === i ? { ...l, ...p } : l)));
	}
	function moveTo(from: number, to: number) {
		if (from === to || to < 0 || to >= layers.length) return;
		const ls = [...layers];
		const is = [...ids];
		const [l] = ls.splice(from, 1);
		const [id] = is.splice(from, 1);
		ls.splice(to, 0, l);
		is.splice(to, 0, id);
		keep(ls, is, label('Layer order', '레이어 순서'));
	}

	/* ---- drag a row by its handle ---- */
	let drag = $state<{ id: number; from: number; dy: number; h: number } | null>(null);
	const over = $derived(drag ? Math.max(0, Math.min(rows.length - 1, drag.from + Math.round(drag.dy / drag.h))) : -1);
	function shift(k: number): number {
		if (!drag) return 0;
		if (k === drag.from) return drag.dy;
		if (k > drag.from && k <= over) return -drag.h;
		if (k < drag.from && k >= over) return drag.h;
		return 0;
	}
	let startY = 0;
	function handleDown(e: PointerEvent, k: number, id: number) {
		if (e.button !== 0) return;
		e.preventDefault();
		const row = (e.currentTarget as HTMLElement).closest('li') as HTMLElement;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		selected = null;
		startY = e.clientY;
		drag = { id, from: k, dy: 0, h: row.offsetHeight };
	}
	function handleMove(e: PointerEvent) {
		if (!drag) return;
		const top = -drag.from * drag.h - drag.h * 0.35;
		const bottom = (rows.length - 1 - drag.from) * drag.h + drag.h * 0.35;
		drag.dy = Math.max(top, Math.min(bottom, e.clientY - startY));
	}
	function handleUp() {
		if (!drag) return;
		const n = rows.length;
		const from = drag.from;
		const to = over;
		drag = null;
		if (to !== from) moveTo(n - 1 - from, n - 1 - to);
	}

	function rowKey(e: KeyboardEvent, i: number, id: number) {
		if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
			e.preventDefault();
			moveTo(i, i + (e.key === 'ArrowUp' ? 1 : -1));
		} else if (e.key === 'Delete' || e.key === 'Backspace') {
			e.preventDefault();
			drop(i);
		} else if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			selected = selected === id ? null : id;
		}
	}

	/* ---- colour ---- */
	type Hsv = { h: number; s: number; v: number };
	function hexToHsv(hex: string, h0 = 0): Hsv {
		const n = parseInt(hex.slice(1), 16);
		const r = ((n >> 16) & 255) / 255,
			g = ((n >> 8) & 255) / 255,
			b = (n & 255) / 255;
		const max = Math.max(r, g, b),
			d = max - Math.min(r, g, b);
		let h = h0;
		if (d) {
			if (max === r) h = 60 * (((g - b) / d) % 6);
			else if (max === g) h = 60 * ((b - r) / d + 2);
			else h = 60 * ((r - g) / d + 4);
			if (h < 0) h += 360;
		}
		return { h, s: max ? d / max : 0, v: max };
	}
	function hsvToHex({ h, s, v }: Hsv): string {
		const f = (k: number) => {
			const x = (k + h / 60) % 6;
			return v - v * s * Math.max(0, Math.min(x, 4 - x, 1));
		};
		return '#' + [f(5), f(3), f(1)].map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('');
	}
	let hsv = $state<Hsv>({ h: 36, s: 0.77, v: 0.78 });
	$effect.pre(() => {
		const c = picked?.l.color;
		if (c && c !== hsvToHex(hsv)) hsv = hexToHsv(c, hsv.h);
	});
	function setHsv(next: Hsv, i: number, final: boolean) {
		hsv = next;
		const color = hsvToHex(next);
		if (final) patch(i, { color }, label('Colour', '색'));
		else draft(i, { color });
	}

	let svEl = $state<HTMLElement>();
	function svAt(e: PointerEvent, i: number, final: boolean) {
		if (!svEl) return;
		const r = svEl.getBoundingClientRect();
		const s = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
		const v = 1 - Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
		setHsv({ h: hsv.h, s, v }, i, final);
	}
	let svDragging = $state(false);
	function svKey(e: KeyboardEvent, i: number) {
		const step = e.shiftKey ? 0.1 : 0.02;
		const d: Record<string, [number, number]> = {
			ArrowLeft: [-step, 0],
			ArrowRight: [step, 0],
			ArrowUp: [0, step],
			ArrowDown: [0, -step]
		};
		const m = d[e.key];
		if (!m) return;
		e.preventDefault();
		const clamp = (x: number) => Math.max(0, Math.min(1, x));
		setHsv({ h: hsv.h, s: clamp(hsv.s + m[0]), v: clamp(hsv.v + m[1]) }, i, true);
	}

	const HOUSE = [
		{ c: '#c8962e', en: 'Gold', ko: '금' },
		{ c: '#e9b824', en: 'Silla yellow', ko: '신라 황' },
		{ c: '#c8303a', en: 'Baekje red', ko: '백제 적' },
		{ c: '#1f4ea6', en: 'Goguryeo blue', ko: '고구려 청' },
		{ c: '#3f7f6a', en: 'Jade', ko: '옥' },
		{ c: '#5b3f7a', en: 'Dusk', ko: '황혼' },
		{ c: '#f4f1ea', en: 'Heaven white', ko: '하늘 백' },
		{ c: '#0f0e0d', en: 'Underworld black', ko: '저승 흑' }
	];
	const hexOk = (v: string) => /^#?[0-9a-f]{6}$/i.test(v.trim());
	const hexOf = (v: string) => '#' + v.trim().replace(/^#/, '').toLowerCase();

	/* ---- blend preview: hovering a mode shows it on the picture ---- */
	let previewing = false;
	function previewBlend(i: number, b: Blend | null) {
		if (b) {
			previewing = true;
			draft(i, { blend: b });
		} else if (previewing) {
			previewing = false;
			ondraft(null);
		}
	}

	onDestroy(() => {
		if (previewing) ondraft(null);
	});

	/** Keys typed in the panel stay in the panel (the viewer pages with ←/→). */
	function contain(e: KeyboardEvent) {
		if (e.key !== 'Escape') e.stopPropagation();
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section class="panel" aria-label={label('Colour layers', '색 레이어')} onkeydown={contain}>
	<header>
		<h3>{label('Layers', '레이어')}{#if layers.length}<span class="count">{layers.length}</span>{/if}</h3>
		<button
			type="button"
			class="ghost"
			aria-pressed={showEdits}
			title={showEdits ? label('Hide all edits', '편집 숨기기') : label('Show all edits', '편집 보이기')}
			onclick={ontoggleedits}
		>
			<span class="material-symbols-outlined" aria-hidden="true">{showEdits ? 'visibility' : 'visibility_off'}</span>
		</button>
		<button type="button" class="add" title={label('Add a colour layer', '색 레이어 더하기')} onclick={add}>
			<span class="material-symbols-outlined" aria-hidden="true">add</span>
		</button>
	</header>

	{#if !showEdits}
		<div class="banner" transition:slide={{ duration: ms(200), easing: cubicOut }}>
			{label('Edits are hidden on every picture.', '모든 그림에서 편집이 숨겨져 있다.')}
			<button type="button" onclick={ontoggleedits}>{label('Show', '보이기')}</button>
		</div>
	{/if}

	{#if !layers.length}
		<div class="empty" in:slide={{ duration: ms(220), easing: cubicOut }}>
			<span class="swatches" aria-hidden="true">
				<i style:background="#c8962e"></i><i style:background="#c8303a"></i><i style:background="#1f4ea6"></i>
			</span>
			<p>{label('Lay a wash of colour over this picture.', '이 그림 위에 색을 한 겹 깔아 보라.')}</p>
			<button type="button" class="primary" onclick={add}>{label('Add a layer', '레이어 더하기')}</button>
		</div>
	{/if}

	<ol class:dragging={!!drag}>
		{#each rows as r, k (r.id)}
			{@const open = selected === r.id}
			<li
				class:open
				class:off={r.l.off}
				class:lifted={drag?.id === r.id}
				style:transform={drag ? `translateY(${shift(k)}px)` : null}
				animate:flip={{ duration: ms(260), easing: cubicOut }}
				transition:grow
			>
				<div class="row">
					<span
						class="handle"
						role="presentation"
						title={label('Drag to reorder', '끌어서 순서 바꾸기')}
						onpointerdown={(e) => handleDown(e, k, r.id)}
						onpointermove={handleMove}
						onpointerup={handleUp}
						onpointercancel={handleUp}
					>
						<span class="material-symbols-outlined" aria-hidden="true">drag_indicator</span>
					</span>
					<button
						type="button"
						class="eye"
						aria-pressed={!r.l.off}
						title={r.l.off ? label('Show layer', '보이기') : label('Hide layer', '숨기기')}
						onclick={() => patch(r.i, { off: !r.l.off || undefined }, r.l.off ? label('Show layer', '보이기') : label('Hide layer', '숨기기'))}
					>
						<span class="material-symbols-outlined" aria-hidden="true">{r.l.off ? 'visibility_off' : 'visibility'}</span>
					</button>
					<button
						type="button"
						class="pick"
						aria-expanded={open}
						aria-label={`${names[r.l.blend]}, ${r.l.color}, ${r.l.opacity}%`}
						onclick={() => (selected = open ? null : r.id)}
						onkeydown={(e) => rowKey(e, r.i, r.id)}
					>
						<span class="chip"><span class="solid" style:background={r.l.color}></span><span class="alpha-half" style:background={r.l.color} style:opacity={r.l.opacity / 100}></span></span>
						<span class="what">
							<span class="blend">{names[r.l.blend]}</span>
							<span class="hex">{r.l.color.slice(1).toUpperCase()}</span>
						</span>
						<span class="pct">{r.l.opacity}%</span>
					</button>
					<button type="button" class="del" title={label('Delete layer', '레이어 지우기')} onclick={() => drop(r.i)}>
						<span class="material-symbols-outlined" aria-hidden="true">close</span>
					</button>
				</div>

				{#if open}
					<div class="editor" transition:slide={{ duration: ms(260), easing: cubicOut }}>
						<div
							bind:this={svEl}
							class="sv"
							class:active={svDragging}
							style:--hue={hsv.h}
							role="slider"
							tabindex="0"
							aria-label={label('Saturation and brightness', '채도와 밝기')}
							aria-valuetext={`${Math.round(hsv.s * 100)}% / ${Math.round(hsv.v * 100)}%`}
							aria-valuenow={Math.round(hsv.s * 100)}
							onpointerdown={(e) => {
								e.currentTarget.setPointerCapture(e.pointerId);
								svDragging = true;
								svAt(e, r.i, false);
							}}
							onpointermove={(e) => svDragging && svAt(e, r.i, false)}
							onpointerup={(e) => {
								if (!svDragging) return;
								svDragging = false;
								svAt(e, r.i, true);
							}}
							onkeydown={(e) => svKey(e, r.i)}
						>
							<span class="thumb" style:left={`${hsv.s * 100}%`} style:top={`${(1 - hsv.v) * 100}%`} style:background={r.l.color}></span>
						</div>

						<input
							class="hue"
							type="range"
							min="0"
							max="360"
							step="1"
							value={Math.round(hsv.h)}
							aria-label={label('Hue', '색상')}
							oninput={(e) => setHsv({ ...hsv, h: +e.currentTarget.value }, r.i, false)}
							onchange={(e) => setHsv({ ...hsv, h: +e.currentTarget.value }, r.i, true)}
						/>

						<div class="line">
							<label class="hexfield">
								<span aria-hidden="true">#</span>
								<input
									type="text"
									value={r.l.color.slice(1).toUpperCase()}
									maxlength="7"
									spellcheck="false"
									autocomplete="off"
									aria-label={label('Hex code', '헥스 코드')}
									onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
									onchange={(e) => {
										const v = e.currentTarget.value;
										if (hexOk(v)) patch(r.i, { color: hexOf(v) }, label('Colour', '색'));
										else e.currentTarget.value = r.l.color.slice(1).toUpperCase();
									}}
								/>
							</label>
							<div class="house" role="group" aria-label={label('House colours', '집안 색')}>
								{#each HOUSE as h (h.c)}
									<button
										type="button"
										class:on={h.c === r.l.color}
										style:background={h.c}
										title={ko ? h.ko : h.en}
										aria-label={ko ? h.ko : h.en}
										onclick={() => patch(r.i, { color: h.c }, label('Colour', '색'))}
									></button>
								{/each}
							</div>
						</div>

						<div class="field">
							<span class="name">{label('Opacity', '불투명도')}</span>
							<input
								class="alpha"
								type="range"
								min="0"
								max="100"
								value={r.l.opacity}
								style:--c={r.l.color}
								aria-label={label('Opacity', '불투명도')}
								oninput={(e) => draft(r.i, { opacity: +e.currentTarget.value })}
								onchange={(e) => patch(r.i, { opacity: +e.currentTarget.value }, label('Opacity', '불투명도'))}
							/>
							<label class="num">
								<input
									type="text"
									inputmode="numeric"
									value={r.l.opacity}
									aria-label={label('Opacity percent', '불투명도 퍼센트')}
									onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
									onchange={(e) =>
										patch(
											r.i,
											{ opacity: Math.max(0, Math.min(100, Math.round(+e.currentTarget.value || 0))) },
											label('Opacity', '불투명도')
										)}
								/><span aria-hidden="true">%</span>
							</label>
						</div>

						<div class="field top">
							<span class="name">{label('Blend', '혼합')}</span>
							<div class="blends" role="group" aria-label={label('Blend mode', '혼합 모드')} onpointerleave={() => previewBlend(r.i, null)}>
								{#each BLENDS as b (b)}
									<button
										type="button"
										aria-pressed={b === r.l.blend}
										class:on={b === r.l.blend}
										onpointerenter={() => previewBlend(r.i, b)}
										onclick={() => {
											previewing = false;
											patch(r.i, { blend: b }, label('Blend', '혼합 모드'));
										}}
									>
										{names[b]}
									</button>
								{/each}
							</div>
						</div>
					</div>
				{/if}
			</li>
		{/each}
	</ol>

	{#if layers.length}
		<p class="hint">
			{label('Shift-drag a picture onto another to copy its layers.', 'Shift를 누른 채 그림을 다른 그림으로 끌면 레이어가 옮겨 간다.')}
		</p>
	{/if}
</section>

<style>
	.panel {
		--ease-out: cubic-bezier(0.23, 1, 0.32, 1);
		--line: rgb(255 255 255 / 0.08);
		--dim: rgb(244 241 234 / 0.56);
		position: fixed;
		top: 4.25rem;
		right: 1rem;
		z-index: 2;
		width: 19rem;
		max-height: calc(100dvh - 5.25rem);
		overflow: hidden auto;
		overscroll-behavior: contain;
		scrollbar-width: thin;
		padding: 0.5rem;
		border: 1px solid var(--line);
		border-radius: 16px;
		background: rgb(22 21 19 / 0.72);
		backdrop-filter: blur(24px) saturate(1.4);
		-webkit-backdrop-filter: blur(24px) saturate(1.4);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.06),
			0 24px 60px rgb(0 0 0 / 0.45);
		color: #f4f1ea;
		font-size: 0.8125rem;
		font-variant-numeric: tabular-nums;
		transform-origin: top right;
		transition:
			opacity 280ms var(--ease-out),
			transform 280ms var(--ease-out);

		@starting-style {
			opacity: 0;
			transform: translateX(10px) scale(0.98);
		}
	}

	@media (max-width: 900px) {
		.panel {
			top: auto;
			right: 0.5rem;
			bottom: 0.5rem;
			left: 0.5rem;
			width: auto;
			max-height: 44dvh;
			transform-origin: bottom center;

			@starting-style {
				opacity: 0;
				transform: translateY(12px);
			}
		}
	}

	button {
		font: inherit;
		color: inherit;
		-webkit-tap-highlight-color: transparent;
	}

	header {
		display: flex;
		align-items: center;
		gap: 0.15rem;
		padding: 0.15rem 0.15rem 0.35rem 0.5rem;
	}

	h3 {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 0.45rem;
		margin: 0;
		font-size: 0.8125rem;
		font-weight: 600;
		letter-spacing: 0.01em;
	}

	.count {
		min-width: 1.25rem;
		padding: 0 0.35rem;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.08);
		color: var(--dim);
		font-size: 0.6875rem;
		font-weight: 500;
		line-height: 1.25rem;
		text-align: center;
	}

	.ghost,
	.add,
	.eye,
	.del,
	.handle {
		display: grid;
		place-items: center;
		width: 1.875rem;
		height: 1.875rem;
		padding: 0;
		border: 0;
		border-radius: 8px;
		background: none;
		cursor: pointer;
		transition:
			background-color 150ms ease,
			color 150ms ease,
			opacity 150ms ease,
			transform 160ms var(--ease-out);
	}

	.material-symbols-outlined {
		font-size: 1.125rem;
	}

	.ghost {
		color: var(--dim);
	}

	.ghost[aria-pressed='false'] {
		color: #e9b824;
	}

	.add {
		background: rgb(255 255 255 / 0.1);
	}

	:is(.ghost, .add, .eye, .del, .pick, .primary, .house button, .blends button):active {
		transform: scale(0.96);
	}

	@media (hover: hover) and (pointer: fine) {
		:is(.ghost, .eye, .del):hover {
			background: rgb(255 255 255 / 0.08);
			color: #f4f1ea;
		}
		.add:hover {
			background: rgb(255 255 255 / 0.16);
		}
	}

	:is(button, input, .sv, .handle):focus-visible {
		outline: 2px solid rgb(233 184 36 / 0.8);
		outline-offset: 1px;
	}

	.banner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		margin: 0 0.25rem 0.4rem;
		padding: 0.45rem 0.6rem;
		border-radius: 10px;
		background: rgb(233 184 36 / 0.12);
		color: #f3dc94;
		font-size: 0.75rem;
	}

	.banner button {
		padding: 0.15rem 0.5rem;
		border: 0;
		border-radius: 6px;
		background: rgb(233 184 36 / 0.2);
		cursor: pointer;
	}

	.empty {
		display: grid;
		justify-items: center;
		gap: 0.6rem;
		padding: 1.1rem 0.75rem 1rem;
		text-align: center;
	}

	.empty p {
		margin: 0;
		color: var(--dim);
		line-height: 1.45;
	}

	.swatches {
		display: flex;
	}

	.swatches i {
		width: 1.25rem;
		height: 1.25rem;
		margin-left: -0.35rem;
		border: 2px solid rgb(22 21 19);
		border-radius: 50%;
	}

	.primary {
		padding: 0.45rem 0.9rem;
		border: 0;
		border-radius: 999px;
		background: #f4f1ea;
		color: #181715;
		font-weight: 600;
		cursor: pointer;
		transition: transform 160ms var(--ease-out);
	}

	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		position: relative;
		border-radius: 12px;
		transition:
			background-color 180ms ease,
			box-shadow 200ms var(--ease-out);
	}

	ol.dragging li {
		transition:
			transform 220ms var(--ease-out),
			background-color 180ms ease,
			box-shadow 200ms var(--ease-out);
	}

	ol.dragging li.lifted {
		z-index: 1;
		transition: box-shadow 200ms var(--ease-out);
		background: rgb(44 42 38 / 0.96);
		box-shadow: 0 10px 28px rgb(0 0 0 / 0.4);
	}

	li.open {
		background: rgb(255 255 255 / 0.05);
	}

	.row {
		display: flex;
		align-items: center;
		height: 2.75rem;
		padding: 0 0.15rem;
	}

	.handle {
		width: 1.1rem;
		color: var(--dim);
		cursor: grab;
		opacity: 0;
		touch-action: none;
	}

	.handle .material-symbols-outlined {
		font-size: 1rem;
	}

	li.lifted .handle {
		cursor: grabbing;
		opacity: 1;
	}

	.eye {
		color: var(--dim);
	}

	.del {
		color: var(--dim);
		opacity: 0;
	}

	@media (hover: hover) and (pointer: fine) {
		li:hover .handle,
		li:hover .del,
		li:focus-within .del,
		li:focus-within .handle {
			opacity: 1;
		}
		.del:hover {
			background: rgb(200 48 58 / 0.18);
			color: #ff8a8a;
		}
	}

	@media (hover: none) {
		.handle,
		.del {
			opacity: 1;
		}
		.hint {
			display: none;
		}
	}

	li.off .chip,
	li.off .what {
		opacity: 0.4;
	}

	.pick {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 0.6rem;
		min-width: 0;
		height: 2.25rem;
		padding: 0 0.4rem;
		border: 0;
		border-radius: 8px;
		background: none;
		text-align: left;
		cursor: pointer;
		transition:
			background-color 150ms ease,
			transform 160ms var(--ease-out);
	}

	@media (hover: hover) and (pointer: fine) {
		li:not(.open) .pick:hover {
			background: rgb(255 255 255 / 0.05);
		}
	}

	.chip {
		position: relative;
		flex: none;
		width: 1.625rem;
		height: 1.625rem;
		overflow: hidden;
		border-radius: 7px;
		background: repeating-conic-gradient(#3a3834 0 25%, #2a2926 0 50%) 0 0 / 8px 8px;
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.12);
		transition: opacity 150ms ease;
	}

	.chip .solid {
		position: absolute;
		inset: 0 50% 0 0;
		transition: background-color 120ms ease;
	}

	.chip .alpha-half {
		position: absolute;
		inset: 0 0 0 50%;
		transition:
			background-color 120ms ease,
			opacity 120ms ease;
	}

	.what {
		display: grid;
		flex: 1;
		min-width: 0;
		line-height: 1.2;
		transition: opacity 150ms ease;
	}

	.blend {
		overflow: hidden;
		font-weight: 500;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.hex {
		color: var(--dim);
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 0.6875rem;
		letter-spacing: 0.04em;
	}

	.pct {
		color: var(--dim);
		font-size: 0.75rem;
	}

	/* ---- the editor of the picked layer ---- */
	.editor {
		display: grid;
		gap: 0.7rem;
		padding: 0.25rem 0.6rem 0.75rem;
	}

	.sv {
		position: relative;
		height: 8.5rem;
		border-radius: 10px;
		background:
			linear-gradient(to top, #000, transparent),
			linear-gradient(to right, #fff, hsl(var(--hue) 100% 50%));
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.1);
		cursor: crosshair;
		touch-action: none;
	}

	.thumb {
		position: absolute;
		width: 1rem;
		height: 1rem;
		border: 2px solid #fff;
		border-radius: 50%;
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.25),
			0 2px 6px rgb(0 0 0 / 0.35);
		transform: translate(-50%, -50%);
		transition: transform 160ms var(--ease-out);
		pointer-events: none;
	}

	.sv.active .thumb {
		transform: translate(-50%, -50%) scale(1.2);
	}

	input[type='range'] {
		width: 100%;
		height: 0.75rem;
		margin: 0;
		border-radius: 999px;
		appearance: none;
		-webkit-appearance: none;
		cursor: pointer;
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.1);
	}

	input[type='range']::-webkit-slider-thumb {
		width: 1rem;
		height: 1rem;
		border: 2px solid #fff;
		border-radius: 50%;
		background: transparent;
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.25),
			0 2px 6px rgb(0 0 0 / 0.35);
		appearance: none;
		-webkit-appearance: none;
		transition: transform 160ms var(--ease-out);
	}

	input[type='range']:active::-webkit-slider-thumb {
		transform: scale(1.2);
	}

	input[type='range']::-moz-range-thumb {
		width: 0.75rem;
		height: 0.75rem;
		border: 2px solid #fff;
		border-radius: 50%;
		background: transparent;
		box-shadow: 0 0 0 1px rgb(0 0 0 / 0.25);
	}

	.hue {
		background: linear-gradient(to right, #f00, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00);
	}

	.alpha {
		background:
			linear-gradient(to right, transparent, var(--c)),
			repeating-conic-gradient(#3a3834 0 25%, #2a2926 0 50%) 0 0 / 8px 8px;
	}

	.line {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.hexfield,
	.num {
		display: flex;
		align-items: center;
		height: 1.875rem;
		padding: 0 0.5rem;
		border-radius: 8px;
		background: rgb(255 255 255 / 0.06);
		box-shadow: inset 0 0 0 1px var(--line);
		color: var(--dim);
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 0.75rem;
		transition: box-shadow 150ms ease;
	}

	.hexfield:focus-within,
	.num:focus-within {
		box-shadow: inset 0 0 0 1px rgb(233 184 36 / 0.7);
	}

	.hexfield input,
	.num input {
		width: 4.6rem;
		padding: 0 0 0 0.15rem;
		border: 0;
		outline: none;
		background: none;
		color: #f4f1ea;
		font: inherit;
		letter-spacing: 0.04em;
	}

	.num input {
		width: 1.9rem;
		text-align: right;
	}

	.house {
		display: grid;
		flex: 1;
		grid-template-columns: repeat(8, 1fr);
		gap: 0.25rem;
	}

	.house button {
		aspect-ratio: 1;
		padding: 0;
		border: 0;
		border-radius: 50%;
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.15);
		cursor: pointer;
		transition:
			box-shadow 150ms ease,
			transform 160ms var(--ease-out);
	}

	.house button.on {
		box-shadow:
			0 0 0 2px rgb(22 21 19),
			0 0 0 3.5px #f4f1ea;
	}

	.field {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}

	.field.top {
		align-items: flex-start;
	}

	.name {
		flex: none;
		width: 3.6rem;
		color: var(--dim);
		font-size: 0.75rem;
	}

	.field.top .name {
		padding-top: 0.35rem;
	}

	.blends {
		display: grid;
		flex: 1;
		grid-template-columns: repeat(2, 1fr);
		gap: 0.2rem;
	}

	.blends button {
		overflow: hidden;
		height: 1.75rem;
		padding: 0 0.5rem;
		border: 0;
		border-radius: 7px;
		background: rgb(255 255 255 / 0.04);
		color: var(--dim);
		font-size: 0.75rem;
		text-align: left;
		text-overflow: ellipsis;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color 150ms ease,
			color 150ms ease,
			transform 160ms var(--ease-out);
	}

	@media (hover: hover) and (pointer: fine) {
		.blends button:hover {
			background: rgb(255 255 255 / 0.1);
			color: #f4f1ea;
		}
	}

	.blends button.on {
		background: #f4f1ea;
		color: #181715;
		font-weight: 600;
	}

	.hint {
		margin: 0.25rem 0.5rem 0.2rem;
		color: rgb(244 241 234 / 0.4);
		font-size: 0.6875rem;
		line-height: 1.4;
	}

	@media (prefers-reduced-motion: reduce) {
		.panel {
			transition: opacity 200ms ease;

			@starting-style {
				transform: none;
			}
		}
		ol.dragging li {
			transition: none;
		}
	}
</style>
