<script lang="ts">
	/**
	 * The Military layer's campaigns: each a band of light arcing through the sky from the host's start to
	 * the place it struck, in the colour of the side that marched, pulses running the way it went and an
	 * arrowhead at its end. A wider band is a bigger host. A fleet's band skims low over the sea.
	 */
	import { T } from '@threlte/core';
	import { Color, ConeGeometry, MeshBasicMaterial, Quaternion, Vector3 } from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import MapLine from './MapLine.svelte';

	let {
		arrows,
		light = false
	}: {
		/** `pts` the band up to the arrowhead's foot, `tip` the point it strikes */
		arrows: { key: string; pts: Vec3[]; tip: Vec3; color: string; radius: number; naval: boolean; lost: boolean }[];
		light?: boolean;
	} = $props();

	const cone = new ConeGeometry(1, 2.2, 18, 1);
	cone.translate(0, 1.1, 0);
	const heads = new Map<string, MeshBasicMaterial>();
	function headFor(color: string): MeshBasicMaterial {
		let m = heads.get(color);
		if (!m) {
			m = new MeshBasicMaterial({ color: new Color(color), transparent: true, opacity: 1, depthWrite: false, toneMapped: false });
			heads.set(color, m);
		}
		return m;
	}
	const UP = new Vector3(0, 1, 0);
	function aim(a: Vec3, b: Vec3): [number, number, number, number] {
		const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
		const q = new Quaternion().setFromUnitVectors(UP, d);
		return [q.x, q.y, q.z, q.w];
	}
	/** the colour toward black by `k` (1 keeps it) */
	const shade = (c: string, k: number) => `#${new Color(c).multiplyScalar(k).getHexString()}`;
	const span = (a: Vec3, b: Vec3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
	onDestroy(() => {
		cone.dispose();
		heads.forEach((m) => m.dispose());
	});
</script>

{#each arrows as a (a.key)}
	{@const deep = shade(a.color, 0.62)}
	{@const ink = shade(a.color, 0.32)}
	{@const dash = a.radius * 22}
	{@const foot = a.pts[a.pts.length - 1]}
	<!-- the band: a soft halo, a solid cord in the side's deep colour with a dark rim, and white pulses running toward the target -->
	<MapLine points={a.pts} radius={a.radius * 3.2} color={a.color} opacity={light ? 0.38 : 0.3} glow smooth additive={!light} />
	<MapLine points={a.pts} radius={a.radius} color={deep} edge={a.naval ? '#eaf6ff' : ink} opacity={a.lost ? 0.82 : 1} smooth />
	<MapLine points={a.pts} radius={a.radius * 1.15} color="#fff8e8" dash={dash} duty={0.28} flow={1.2} glow smooth whiten={0.9} />
	<T.Mesh geometry={cone} material={headFor(deep)} position={foot} quaternion={aim(foot, a.tip)} scale={[a.radius * 2.8, span(foot, a.tip) / 2.2, a.radius * 2.8]} renderOrder={12} frustumCulled={false} />
{/each}
