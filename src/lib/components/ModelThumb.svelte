<script lang="ts">
	/**
	 * A hall piece as a card's picture. Still at rest; while the card is hovered (or focused)
	 * the piece floats and turns, and when the hover ends it turns back to where it rested. The
	 * drawing is done by one shared renderer in `$lib/three/exhibitThumb`, loaded only once a card with a model comes into view.
	 * Without WebGL, the card keeps its photo (`fallback`) or its initial.
	 * `interactive` (a profile's header): the same turn on hover, and a drag turns the piece and
	 * tilts the camera over or under it. The camera never pans: it stays on the piece.
	 */
	import { onMount } from 'svelte';

	let { id, fallback, interactive = false }: { id: string; fallback?: string; interactive?: boolean } = $props();

	let canvas = $state<HTMLCanvasElement>();
	let failed = $state(false);
	let drawn = $state(false);

	const REST = 0.55;

	onMount(() => {
		if (!canvas) return;
		const el = canvas;
		let draw: ((id: string, c: HTMLCanvasElement, turn: number, lift?: number, tilt?: number) => boolean) | undefined;
		let raf = 0;
		let turn = REST;
		let tilt = 0;
		let dragging = false;
		let hovered = false;
		let t0 = 0;
		let spinning = false;
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

		const size = () => {
			const r = el.getBoundingClientRect();
			const dpr = Math.min(2, devicePixelRatio || 1);
			const w = Math.max(1, Math.round(r.width * dpr));
			const h = Math.max(1, Math.round(r.height * dpr));
			if (el.width !== w || el.height !== h) {
				el.width = w;
				el.height = h;
			}
		};
		const still = () => {
			if (!draw) return;
			size();
			if (draw(id, el, turn, 0, tilt)) drawn = true;
			else failed = true;
		};
		const frame = (now: number) => {
			if (!draw || !spinning) return;
			const s = (now - t0) / 1000;
			turn += 0.022;
			draw(id, el, turn, Math.sin(s * 2.2) * 0.05, tilt);
			raf = requestAnimationFrame(frame);
		};
		const card = el.closest('button, a, li') ?? el;
		const enter = () => {
			hovered = true;
			if (!draw || reduce || spinning || dragging) return;
			cancelAnimationFrame(raf);
			spinning = true;
			t0 = performance.now();
			raf = requestAnimationFrame(frame);
		};
		const leave = () => {
			hovered = false;
			if (dragging) return;
			// only a turn in flight is ended: a second leave (focus going after the pointer) must not cut the way home short
			if (!spinning && turn === REST && tilt === 0) return;
			spinning = false;
			cancelAnimationFrame(raf);
			if (!draw || reduce) return still();
			// turn back to rest by the shorter way round, and settle, rather than stop wherever the turn had got to
			const TAU = Math.PI * 2;
			const from = turn;
			const fromTilt = tilt;
			let by = (REST - from) % TAU;
			if (by > Math.PI) by -= TAU;
			if (by < -Math.PI) by += TAU;
			const lift = Math.sin(((performance.now() - t0) / 1000) * 2.2) * 0.05;
			const start = performance.now();
			const ms = 280 + 320 * (Math.abs(by) / Math.PI);
			const home = (now: number) => {
				const k = Math.min(1, (now - start) / ms);
				const ease = 1 - (1 - k) ** 3;
				turn = from + by * ease;
				tilt = fromTilt * (1 - ease);
				draw?.(id, el, turn, lift * (1 - ease), tilt);
				if (k < 1) raf = requestAnimationFrame(home);
				else {
					turn = REST;
					tilt = 0;
					still();
				}
			};
			raf = requestAnimationFrame(home);
		};

		// a drag: left and right turn the piece, up and down carry the camera over or under it
		let lastX = 0;
		let lastY = 0;
		const down = (e: PointerEvent) => {
			if (!interactive || !draw || e.button !== 0) return;
			dragging = true;
			spinning = false;
			cancelAnimationFrame(raf);
			lastX = e.clientX;
			lastY = e.clientY;
			el.setPointerCapture(e.pointerId);
			e.preventDefault();
		};
		const move = (e: PointerEvent) => {
			if (!dragging || !draw) return;
			turn += (e.clientX - lastX) * 0.012;
			tilt = Math.max(-1.15, Math.min(1.15, tilt + (e.clientY - lastY) * 0.008));
			lastX = e.clientX;
			lastY = e.clientY;
			draw(id, el, turn, 0, tilt);
		};
		const up = (e: PointerEvent) => {
			if (!dragging) return;
			dragging = false;
			if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
			// let go over the piece: it carries on turning from where the hand left it; let go outside: home
			if (hovered && !reduce) {
				spinning = true;
				t0 = performance.now();
				raf = requestAnimationFrame(frame);
			} else leave();
		};
		if (interactive) {
			el.addEventListener('pointerdown', down);
			el.addEventListener('pointermove', move);
			el.addEventListener('pointerup', up);
			el.addEventListener('pointercancel', up);
		}

		const io = new IntersectionObserver(
			async (entries) => {
				if (!entries.some((e) => e.isIntersecting)) return;
				io.disconnect();
				try {
					const mod = await import('$lib/three/exhibitThumb');
					if (!mod.hasPiece(id)) {
						failed = true;
						return;
					}
					await mod.ready(id);
					draw = mod.drawPiece;
					still();
				} catch {
					failed = true;
				}
			},
			{ rootMargin: '200px' }
		);
		io.observe(el);
		card.addEventListener('pointerenter', enter);
		card.addEventListener('pointerleave', leave);
		card.addEventListener('focusin', enter);
		card.addEventListener('focusout', leave);
		const ro = new ResizeObserver(() => !spinning && still());
		ro.observe(el);
		return () => {
			io.disconnect();
			ro.disconnect();
			cancelAnimationFrame(raf);
			card.removeEventListener('pointerenter', enter);
			card.removeEventListener('pointerleave', leave);
			card.removeEventListener('focusin', enter);
			card.removeEventListener('focusout', leave);
			el.removeEventListener('pointerdown', down);
			el.removeEventListener('pointermove', move);
			el.removeEventListener('pointerup', up);
			el.removeEventListener('pointercancel', up);
		};
	});
</script>

<span class="model-thumb" class:drawn class:interactive data-model={id}>
	{#if failed && fallback}
		<img src={fallback} alt="" />
	{:else}
		<canvas bind:this={canvas} aria-hidden="true"></canvas>
	{/if}
</span>

<style lang="scss">
	.model-thumb {
		position: relative;
		display: block;
		width: 100%;
		height: 100%;
		background: radial-gradient(ellipse at 50% 40%, #3a332c 0%, #1b1815 75%);
	}

.interactive canvas {
		cursor: grab;
		touch-action: none;
		&:active {
			cursor: grabbing;
		}
	}

	canvas,
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
