<script lang="ts">
	/**
	 * The mark under whatever the pointer rests on (Heewon, 2026-12-10: "proper hover effects for all
	 * hoverable elements"): a gold ring on the ground with a soft glow, easing in and out, that breathes
	 * while it holds. One mark for the whole map; the resource signs, workshops and ports lift and glow
	 * on their own (`MapEconomy`), and a held element anywhere else gets this.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import * as THREE from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';

	let { at, radius }: { at: Vec3 | null; radius: number } = $props();

	const { invalidate } = useThrelte();
	const ring = new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2);
	const disc = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
	const mk = (opacity: number) => new THREE.MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
	const ringMat = mk(0);
	const glowMat = mk(0);

	let held: { at: Vec3; radius: number } | null = $state(null);
	let k = $state(0);
	let t = $state(0);
	useTask(
		() => {
			const want = at ? 1 : 0;
			if (at) held = { at, radius };
			if (Math.abs(want - k) > 0.005 || at) {
				k += (want - k) * 0.28;
				if (!at && k < 0.01) {
					k = 0;
					held = null;
				}
				t = performance.now() / 1000;
				ringMat.opacity = 0.95 * k;
				glowMat.opacity = 0.34 * k;
				invalidate();
			}
		},
		{ autoInvalidate: false }
	);
	onDestroy(() => {
		ring.dispose();
		disc.dispose();
		ringMat.dispose();
		glowMat.dispose();
	});
	const breath = $derived(1 + Math.sin(t * 4.2) * 0.06);
</script>

{#if held}
	<T.Group position={held.at} scale={held.radius * (0.75 + 0.25 * k) * breath}>
		<T.Mesh geometry={disc} material={glowMat} position.y={0.02} renderOrder={9} />
		<T.Mesh geometry={ring} material={ringMat} position.y={0.03} renderOrder={9} />
	</T.Group>
{/if}
