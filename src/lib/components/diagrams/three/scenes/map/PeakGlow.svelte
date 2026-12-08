<script lang="ts">
	/**
	 * A gold point of light over each mountain where a god lives (Mt. Taebek, the three goddesses'
	 * hills, Mt. Gaya, Halla, Toham, the Five Maidens): the mark a reader learns to look for, the way
	 * a halo marks a saint. It keeps one size on screen however far the view zooms, and breathes slowly
	 * on the map's shared beat.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { AdditiveBlending, CanvasTexture, SRGBColorSpace, SpriteMaterial } from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';

	let { peaks, size = 0.03 }: { peaks: { key: string; at: Vec3 }[]; size?: number } = $props();

	const { invalidate } = useThrelte();

	/** A soft gold disc: a white-hot core in a wide gold halo. */
	function glowTexture(): CanvasTexture {
		const c = document.createElement('canvas');
		c.width = c.height = 128;
		const g = c.getContext('2d')!;
		const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
		r.addColorStop(0, 'rgba(255,252,236,1)');
		r.addColorStop(0.12, 'rgba(255,226,140,0.98)');
		r.addColorStop(0.32, 'rgba(244,188,64,0.55)');
		r.addColorStop(0.62, 'rgba(226,156,40,0.16)');
		r.addColorStop(1, 'rgba(226,156,40,0)');
		g.fillStyle = r;
		g.fillRect(0, 0, 128, 128);
		const t = new CanvasTexture(c);
		t.colorSpace = SRGBColorSpace;
		return t;
	}
	const tex = glowTexture();
	/* screen-sized: `size` is a share of the view's height whatever the zoom */
	const mat = new SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, sizeAttenuation: false, toneMapped: false });

	let t = $state(0);
	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		() => {
			if (still || document.hidden || !beat()) return;
			t = performance.now() / 1000;
			invalidate();
		},
		{ autoInvalidate: false }
	);
	const breath = $derived(1 + Math.sin(t * 1.3) * 0.12);

	onDestroy(() => {
		tex.dispose();
		mat.dispose();
	});
</script>

{#each peaks as p (p.key)}
	<T.Sprite position={p.at} material={mat} scale={[size * breath, size * breath, 1]} renderOrder={8} />
{/each}
