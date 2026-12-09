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
	import { forestSpots } from '$lib/worldRelief';

	let {
		fine,
		ground,
		size,
		light = true,
		fish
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
	const plain = $derived(forestSpots(fine, 3));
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
	const LEAF = $derived(light ? ['#5f8f45', '#6c9a4c', '#55823f', '#7a9e4e'] : ['#3a5a2c', '#436532', '#334f27', '#4b6634']);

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
			sc.set(h, h, h);
			q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, t.r * Math.PI * 2);
			m.compose(v, q, sc);
			if (t.kind === 2) {
				pines.setMatrixAt(a, m);
				pines.setColorAt(a, col.set(PINE[Math.floor(t.r * PINE.length)]));
				a++;
			} else {
				leaves.setMatrixAt(b, m);
				leaves.setColorAt(b, col.set(LEAF[Math.floor(t.r * LEAF.length)]));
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
