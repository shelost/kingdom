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
	import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
	import { cosmosProject, setFishEye, type FishEyeId } from '$lib/cosmos';
	import { toMapWorld } from '$lib/mapTerrain';
	import { snowCover, type Season } from '$lib/worldRelief';
	import type { Wood } from '$lib/woods';

	let {
		woods,
		ground,
		size,
		light = true,
		fish,
		season = 'summer'
	}: {
		/** The named woods (`woods.ts`): only these stand as trees; the rest of the forest is paint. */
		woods: Wood[];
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

	/**
	 * The trees, as a toy maker would carve them: a pine is three tiers of cone on a short trunk; a
	 * broadleaf is a trunk under a cluster of three round crowns. The trunk is painted dark into the
	 * mesh, the crown white, so each tree's own colour (set per instance) tints only the leaves well.
	 */
	const tinted = (g: THREE.BufferGeometry, hex: string) => {
		const out = g.index ? g.toNonIndexed() : g;
		if (out !== g) g.dispose();
		const c = new THREE.Color(hex);
		const n = out.getAttribute('position').count;
		const col = new Float32Array(n * 3);
		for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
		out.setAttribute('color', new THREE.BufferAttribute(col, 3));
		out.deleteAttribute('uv');
		return out;
	};
	const TRUNK = '#5a4636';
	const pineGeo = mergeGeometries([
		tinted(new THREE.CylinderGeometry(0.05, 0.07, 0.22, 5).translate(0, 0.11, 0), TRUNK),
		tinted(new THREE.ConeGeometry(0.36, 0.46, 7).translate(0, 0.38, 0), '#ffffff'),
		tinted(new THREE.ConeGeometry(0.29, 0.4, 7).translate(0, 0.62, 0), '#ffffff'),
		tinted(new THREE.ConeGeometry(0.2, 0.34, 7).translate(0, 0.84, 0), '#ffffff')
	])!;
	pineGeo.computeVertexNormals();
	const leafGeo = mergeGeometries([
		tinted(new THREE.CylinderGeometry(0.05, 0.075, 0.34, 5).translate(0, 0.17, 0), TRUNK),
		tinted(new THREE.IcosahedronGeometry(0.3, 1).translate(0, 0.56, 0), '#ffffff'),
		tinted(new THREE.IcosahedronGeometry(0.22, 1).translate(0.2, 0.46, 0.06), '#ffffff'),
		tinted(new THREE.IcosahedronGeometry(0.21, 1).translate(-0.16, 0.48, -0.12), '#ffffff')
	])!;
	leafGeo.computeVertexNormals();
	const pineMat = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, flatShading: true, transparent: true });
	const leafMat = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, flatShading: true, transparent: true });
	/** Trees per wood's own count: a wood should read as a wood, not a scatter. */
	const DENSITY = 4;
	const { invalidate } = useThrelte();
	onDestroy(() => {
		pineGeo.dispose();
		leafGeo.dispose();
		pineMat.dispose();
		leafMat.dispose();
	});

	/** Each wood's trees, scattered round its centre (more toward the middle), on the fish-eyed sheet. */
	const spots = $derived.by(() => {
		setFishEye(fish);
		const out: { x: number; y: number; kind: 1 | 2; r: number; m: number; lat: number }[] = [];
		for (const w of woods) {
			let seed = [...w.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 11) || 7;
			const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
			const share = w.kind === 'pine' ? 0.8 : w.kind === 'broad' ? 0.1 : 0.45;
			for (let k = 0; k < w.count * DENSITY; k++) {
				const a = rnd() * Math.PI * 2;
				const d = Math.sqrt(rnd()) * w.r;
				const lat = w.lat + Math.sin(a) * d;
				const [x, y] = cosmosProject(w.lon + (Math.cos(a) * d) / Math.cos((w.lat * Math.PI) / 180), lat);
				out.push({ x, y, kind: rnd() < share ? 2 : 1, r: rnd(), m: w.m, lat });
			}
		}
		return out;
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
		frost: ['#a8583a', '#8c6a4c', '#9a7a5a', '#b07a40', '#7d6c5c'],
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
