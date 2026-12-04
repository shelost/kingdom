<script lang="ts">
	/**
	 * A mountain range's crest drawn on the relief: a dashed thread laid over the summits, so the
	 * Great Spine reads as one line from Mt. Taebek to Mt. Jiri.
	 */
	import { T, useThrelte } from '@threlte/core';
	import { BufferGeometry, CatmullRomCurve3, MeshBasicMaterial, TubeGeometry, Vector3 } from 'three';
	import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';

	let { points, radius, color = '#7a4b1c', opacity = 0.8 }: { points: Vec3[]; radius: number; color?: string; opacity?: number } = $props();

	const { invalidate } = useThrelte();
	const mat = new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
	$effect(() => {
		mat.color.set(color);
		mat.opacity = opacity;
		invalidate();
	});

	/** Dashes along the crest: one in three lengths left open, so it reads as a range, not a road. */
	const geo = $derived.by(() => {
		if (points.length < 2) return null;
		const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'centripetal');
		const len = curve.getLength();
		const dash = radius * 14;
		const n = Math.max(1, Math.floor(len / (dash * 1.5)));
		const parts: BufferGeometry[] = [];
		for (let i = 0; i < n; i++) {
			const t0 = (i * 1.5 * dash) / len;
			const t1 = Math.min(1, t0 + dash / len);
			const pts = [0, 0.25, 0.5, 0.75, 1].map((k) => curve.getPointAt(t0 + (t1 - t0) * k));
			parts.push(new TubeGeometry(new CatmullRomCurve3(pts), 6, radius, 5, false));
		}
		const merged = mergeGeometries(parts);
		for (const g of parts) g.dispose();
		return merged;
	});
	$effect(() => {
		const g = geo;
		invalidate();
		return () => g?.dispose();
	});
	onDestroy(() => mat.dispose());
</script>

{#if geo}
	<T.Mesh geometry={geo} material={mat} renderOrder={4} />
{/if}
