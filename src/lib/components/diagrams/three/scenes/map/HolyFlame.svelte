<script lang="ts">
	/**
	 * The Sacred Flame of Momal on Wood Island: the fire that took Park Jesang and went blue,
	 * burning still in the Gods view. A blue heart inside an orange mantle, on a black rock,
	 * flickering on the map's shared beat.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { AdditiveBlending, NormalBlending, ConeGeometry, CylinderGeometry, MeshBasicMaterial, MeshStandardMaterial } from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';

	let { at, height }: { at: Vec3; height: number } = $props();

	const { invalidate } = useThrelte();

	const cone = new ConeGeometry(0.5, 1, 18, 1, true).translate(0, 0.5, 0);
	const rockGeo = new CylinderGeometry(0.42, 0.6, 1, 7).translate(0, 0.5, 0);
	/* plain blending: added light on the pale map washes every colour out to white */
	const glow = (color: string, opacity: number, add = false) =>
		new MeshBasicMaterial({ color, transparent: true, opacity, blending: add ? AdditiveBlending : NormalBlending, depthWrite: false, toneMapped: false });
	const mantle = glow('#f2650f', 0.88);
	const heart = glow('#1f5cff', 0.95);
	const halo = glow('#ffb347', 0.18, true);
	// see-through pass, so it draws after Samhan's close relief sheet as the gods do
	const rock = new MeshStandardMaterial({ color: '#1d1b1a', roughness: 0.95, transparent: true });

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
	/** Two unrelated waves, so the flicker never settles into a pulse. */
	const flick = $derived(1 + Math.sin(t * 7.3) * 0.07 + Math.sin(t * 12.9 + 1.7) * 0.05);
	const sway = $derived(Math.sin(t * 2.1) * 0.06);

	const base = $derived(height * 0.16);
	const w = $derived(height * 0.34);

	onDestroy(() => {
		for (const g of [cone, rockGeo]) g.dispose();
		for (const m of [mantle, heart, halo, rock]) m.dispose();
	});
</script>

<T.Group position={at}>
	<T.Mesh geometry={rockGeo} material={rock} scale={[w * 0.9, base, w * 0.9]} renderOrder={5} />
	<T.Group position.y={base} rotation.z={sway}>
		<T.Mesh geometry={cone} material={halo} scale={[w * 1.5, height * flick * 1.1, w * 1.5]} renderOrder={6} />
		<T.Mesh geometry={cone} material={mantle} scale={[w, height * flick, w]} renderOrder={6} />
		<T.Mesh geometry={cone} material={heart} scale={[w * 0.55, height * 0.62 * (2 - flick), w * 0.55]} renderOrder={7} />
	</T.Group>
</T.Group>
