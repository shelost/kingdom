<script lang="ts">
	/**
	 * The forests of the peninsula as small trees, found by coming in close with Natural on: oak and maple
	 * on the hills, pine and fir on the high ridges and in the far north, where the ground says forest
	 * (`coverClass` in worldRelief.ts). Two instanced meshes, a few draw calls for the whole land. Signs,
	 * like the forts and the gods: far larger than real trees, so a forest reads as trees and not as paint.
	 */
	import { T, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import * as THREE from 'three';
	import { fishEye, setFishEye, type FishEyeId } from '$lib/cosmos';
	import { toMapWorld } from '$lib/mapTerrain';
	import { forestSpots, snowCover, type Season } from '$lib/worldRelief';

	let {
		fine,
		ground,
		size,
		light = true,
		fish,
		season = 'summer'
	}: {
		/** The close elevation bake (MAP_TERRAIN_FINE): its samples say where the forest is. */
		fine: Int16Array;
		/** World height of the drawn ground at a world x, z. A new function means the ground moved. */
		ground: (wx: number, wz: number) => number;
		/** A tree's height in world units. */
		size: number;
		light?: boolean;
		/** The map's fish-eye: the field is on the warped sheet. */
		fish: FishEyeId;
		/** Spring's fresh green and azalea, summer's dark leaf, autumn's maples, winter's bare boughs and snow. */
		season?: Season;
	} = $props();

	const pineGeo = new THREE.ConeGeometry(0.32, 1, 6, 1).translate(0, 0.5, 0);
	const leafGeo = new THREE.IcosahedronGeometry(0.4, 0).translate(0, 0.55, 0);
	const pineMat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true });
	const leafMat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true });
	const { invalidate } = useThrelte();
	onDestroy(() => {
		pineGeo.dispose();
		leafGeo.dispose();
		pineMat.dispose();
		leafMat.dispose();
	});

	/** The peninsula and the Yalu's far bank (the close bake's window): Manchuria's and Japan's forests stay paint. */
	const plain = $derived.by(() => {
		setFishEye(fish);
		return forestSpots(fine, 3);
	});
	const spots = $derived.by(() => {
		setFishEye(fish);
		return plain.map((t) => {
			const [x, y] = fishEye(t.x, t.y);
			return { ...t, x, y };
		});
	});
	const counts = $derived({ pine: spots.filter((s) => s.kind === 2).length, leaf: spots.filter((s) => s.kind === 1).length });

	let pines = $state.raw<THREE.InstancedMesh>();
	let leaves = $state.raw<THREE.InstancedMesh>();

	const m = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const v = new THREE.Vector3();
	const sc = new THREE.Vector3();
	const col = new THREE.Color();
	const PINE = $derived(light ? ['#2f5e3a', '#3a6b40', '#28513a'] : ['#1f3f2a', '#28492e', '#1b3626']);
	/** Broadleaf crowns by season; spring keeps a few azaleas (jindallae) in flower on the hillsides. */
	const LEAVES: Record<Season, string[]> = {
		spring: ['#8cbf5e', '#9ccb68', '#7fb456', '#a8d074', '#93c460', '#86ba5a', '#a0cc6c', '#e58fb4'],
		summer: ['#5f8f45', '#6c9a4c', '#55823f', '#7a9e4e'],
		autumn: ['#c2482e', '#d6782f', '#dca63a', '#b8582c', '#c98f3a'],
		winter: ['#8c7a68', '#7d6c5c', '#9a8a78']
	};
	const LEAF = $derived(light ? LEAVES[season] : LEAVES[season].map((c) => '#' + new THREE.Color(c).multiplyScalar(0.62).getHexString()));
	const SNOW = new THREE.Color('#f4f7fb');

	$effect(() => {
		const g = ground;
		const s = size;
		if (!pines || !leaves) return;
		let a = 0;
		let b = 0;
		for (const t of spots) {
			const [wx, wz] = toMapWorld(t.x, t.y);
			const h = s * (0.75 + 0.5 * t.r);
			v.set(wx, g(wx, wz), wz);
			/* winter's oaks and maples stand bare: thinner, greyer crowns */
			const bare = season === 'winter' && t.kind === 1;
			sc.set(bare ? h * 0.72 : h, h, bare ? h * 0.72 : h);
			const white = snowCover(t.m, t.lat, 0, season) * (t.kind === 2 ? 0.32 : 0.18);
			q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, t.r * Math.PI * 2);
			m.compose(v, q, sc);
			if (t.kind === 2) {
				pines.setMatrixAt(a, m);
				pines.setColorAt(a, col.set(PINE[Math.floor(t.r * PINE.length)]).lerp(SNOW, white));
				a++;
			} else {
				leaves.setMatrixAt(b, m);
				leaves.setColorAt(b, col.set(LEAF[Math.floor(t.r * LEAF.length)]).lerp(SNOW, white));
				b++;
			}
		}
		pines.count = a;
		leaves.count = b;
		pines.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true;
		if (pines.instanceColor) pines.instanceColor.needsUpdate = true;
		if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
		pines.computeBoundingSphere();
		leaves.computeBoundingSphere();
		invalidate();
	});
</script>

{#key counts.pine}
	<T.InstancedMesh bind:ref={pines} args={[pineGeo, pineMat, Math.max(1, counts.pine)]} frustumCulled={false} renderOrder={5} />
{/key}
{#key counts.leaf}
	<T.InstancedMesh bind:ref={leaves} args={[leafGeo, leafMat, Math.max(1, counts.leaf)]} frustumCulled={false} renderOrder={5} />
{/key}
