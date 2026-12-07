<script lang="ts">
	/**
	 * A hall piece as a card's picture. Still at rest; while the card is hovered (or focused)
	 * the piece floats and turns, and when the hover ends it turns back to where it rested. The
	 * drawing is done by one shared renderer in `$lib/three/exhibitThumb`, loaded only once a card with a model comes into view.
	 * Without WebGL, the card keeps its photo (`fallback`) or its initial.
	 */
	import { onMount } from 'svelte';

	let { id, fallback }: { id: string; fallback?: string } = $props();

	let canvas = $state<HTMLCanvasElement>();
	let failed = $state(false);
	let drawn = $state(false);

	const REST = 0.55;

	onMount(() => {
		if (!canvas) return;
		const el = canvas;
		let draw: ((id: string, c: HTMLCanvasElement, turn: number, lift?: number) => boolean) | undefined;
		let raf = 0;
		let turn = REST;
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
			if (draw(id, el, turn, 0)) drawn = true;
			else failed = true;
		};
		const frame = (now: number) => {
			if (!draw || !spinning) return;
			const s = (now - t0) / 1000;
			turn += 0.022;
			draw(id, el, turn, Math.sin(s * 2.2) * 0.05);
			raf = requestAnimationFrame(frame);
		};
		const card = el.closest('button, a, li') ?? el;
		const enter = () => {
			if (!draw || reduce || spinning) return;
			cancelAnimationFrame(raf);
			spinning = true;
			t0 = performance.now();
			raf = requestAnimationFrame(frame);
		};
		const leave = () => {
			// only a turn in flight is ended: a second leave (focus going after the pointer) must not cut the way home short
			if (!spinning) return;
			spinning = false;
			cancelAnimationFrame(raf);
			if (!draw || reduce) return still();
			// turn back to rest by the shorter way round, and settle, rather than stop wherever the turn had got to
			const TAU = Math.PI * 2;
			const from = turn;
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
				draw?.(id, el, turn, lift * (1 - ease));
				if (k < 1) raf = requestAnimationFrame(home);
				else {
					turn = REST;
					still();
				}
			};
			raf = requestAnimationFrame(home);
		};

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
		};
	});
</script>

<span class="model-thumb" class:drawn data-model={id}>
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

	canvas,
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
