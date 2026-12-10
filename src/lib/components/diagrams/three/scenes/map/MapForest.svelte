<script lang="ts">
	/**
	 * The named woods of the peninsula as small trees, found by coming in close with Natural on. A wood
	 * grows out of the land rather than lying on it (Heewon, 2026-12-09: "the forests are just overlaid on
	 * top"): a dark forest floor draped on the relief under it, the trees standing in clumps and groves on
	 * that floor, pine taking over up the slopes, none on the bare summits or in the sea, each tree's foot
	 * sunk into the slope. Signs, like the forts and the gods: larger than real trees, so a wood reads as trees.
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
		metres,
		size,
		light = true,
		fish,
		season = 'summer'
	}: {
		/** The named woods (`woods.ts`): only these stand as trees; the rest of the forest is paint. */
		woods: Wood[];
		/** World height of the drawn ground at a world x, z. A new function means the ground moved. */
		ground: (wx: number, wz: number) => number;
		/** Metres of real ground under a sheet point (negative at sea), for where trees can grow. */
		metres: (x: number, y: number) => number;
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
	/**
	 * Clumps, not single trees (Heewon, 2026-12-10: "group them together to make them more bush or forest
	 * like so they are not too visually distracting"): each instance is a stand of five or six trees
	 * growing into one another, so a wood reads as one dark canopy with a ragged top and not as a field of
	 * lone toys. Far fewer instances draw the same wood.
	 */
	const clump = (g: THREE.BufferGeometry, offs: [number, number, number][]) => {
		const out = mergeGeometries(offs.map(([x, z, k]) => g.clone().scale(k, k * (0.85 + 0.2 * Math.abs(Math.sin(x * 9 + z * 7))), k).translate(x, 0, z)))!;
		out.computeVertexNormals();
		return out;
	};
	const PINE_STAND: [number, number, number][] = [[0, 0, 1], [0.34, 0.1, 0.8], [-0.32, 0.2, 0.86], [0.06, -0.36, 0.74], [-0.14, -0.08, 0.62], [0.38, -0.26, 0.7]];
	const LEAF_STAND: [number, number, number][] = [[0, 0, 1], [0.4, 0.14, 0.78], [-0.36, 0.16, 0.84], [0.1, -0.4, 0.72], [-0.18, -0.2, 0.9], [0.34, -0.3, 0.66]];
	const pineStand = clump(pineGeo, PINE_STAND);
	const leafStand = clump(leafGeo, LEAF_STAND);
	const pineMat = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, flatShading: true, transparent: true });
	const leafMat = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, flatShading: true, transparent: true });
	/** Trees per wood's own count, and more with the wood's area, so a broad forest is not a scatter. */
	const DENSITY = 4;
	const PER_AREA = 6000;
	/** Bare summits: no tree above this (Halla and Taebek keep their alpine tops). */
	const TREELINE = 1750;
	const { invalidate } = useThrelte();
	onDestroy(() => {
		pineGeo.dispose();
		leafGeo.dispose();
		pineStand.dispose();
		leafStand.dispose();
		pineMat.dispose();
		leafMat.dispose();
	});

	/**
	 * Each wood's trees in groves: a few clump centres inside the wood's reach, trees gathered round each
	 * (thicker at the heart), dropped where the ground is sea or summit. Pine's share climbs with the ground.
	 */
	const spots = $derived.by(() => {
		setFishEye(fish);
		const out: { x: number; y: number; kind: 1 | 2; r: number; m: number; lat: number }[] = [];
		for (const w of woods) {
			let seed = [...w.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 11) || 7;
			const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
			const share = w.kind === 'pine' ? 0.8 : w.kind === 'broad' ? 0.1 : 0.45;
			const n = Math.round((w.count * DENSITY + PER_AREA * w.r * w.r) / 4);
			const groves = Math.max(1, Math.round(n / 9));
			const centres = Array.from({ length: groves }, () => {
				const a = rnd() * Math.PI * 2;
				const d = Math.sqrt(rnd()) * w.r * 0.85;
				return { lon: Math.cos(a) * d, lat: Math.sin(a) * d, r: w.r * (0.16 + 0.2 * rnd()) };
			});
			const cos = Math.cos((w.lat * Math.PI) / 180);
			for (let k = 0; k < n; k++) {
				const c = centres[k % groves];
				/* gathered round the grove's centre: a rough Gaussian */
				const a = rnd() * Math.PI * 2;
				const d = c.r * Math.sqrt(-2 * Math.log(1 - 0.92 * rnd())) * 0.6;
				const lat = w.lat + c.lat + Math.sin(a) * d;
				const [x, y] = cosmosProject(w.lon + (c.lon + Math.cos(a) * d) / cos, lat);
				const m = metres(x, y);
				if (m <= 4 || m > TREELINE) continue;
				const high = Math.min(1, Math.max(0, (m - 500) / 900));
				const pine = Math.min(0.95, share + (1 - share) * high * 0.8);
				out.push({ x, y, kind: rnd() < pine ? 2 : 1, r: rnd(), m, lat });
			}
		}
		return out;
	});
	/**
	 * The forest floor: a soft patch of each wood's shade draped on the relief, thick at the groves and
	 * fading out at the wood's edge, so the trees stand in a wood and not on bare ground.
	 */
	const FLOOR_N = 28;
	const floor = $derived.by(() => {
		setFishEye(fish);
		const pts: { x: number; y: number; a: number }[] = [];
		const idx: number[] = [];
		for (const w of woods) {
			const cos = Math.cos((w.lat * Math.PI) / 180);
			const R = w.r * 1.15;
			const base = pts.length;
			for (let j = 0; j <= FLOOR_N; j++)
				for (let i = 0; i <= FLOOR_N; i++) {
					const u = (i / FLOOR_N) * 2 - 1;
					const v = (j / FLOOR_N) * 2 - 1;
					const lat = w.lat + v * R;
					const [x, y] = cosmosProject(w.lon + (u * R) / cos, lat);
					const e = Math.hypot(u, v);
					/* a ragged rim: the edge wanders with the angle, as a wood's edge does */
					const ang = Math.atan2(v, u);
					const rim = 0.78 + 0.12 * Math.sin(ang * 3 + w.lat * 7) + 0.08 * Math.sin(ang * 7 + w.lon * 5);
					const t = Math.max(0, Math.min(1, (rim - e) / 0.3));
					const m = metres(x, y);
					const ok = m > 4 && m < TREELINE + 150 ? 1 : 0;
					pts.push({ x, y, a: t * t * (3 - 2 * t) * ok });
				}
			for (let j = 0; j < FLOOR_N; j++)
				for (let i = 0; i < FLOOR_N; i++) {
					const p = base + j * (FLOOR_N + 1) + i;
					idx.push(p, p + FLOOR_N + 1, p + 1, p + 1, p + FLOOR_N + 1, p + FLOOR_N + 2);
				}
		}
		return { pts, idx };
	});
	const floorGeo = new THREE.BufferGeometry();
	const floorMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
	onDestroy(() => {
		floorGeo.dispose();
		floorMat.dispose();
	});
	/** The floor's shade by season: summer's dark canopy, autumn's rust, winter's grey-brown boughs. */
	const FLOOR: Record<Season, string> = { spring: '#4f7d3c', summer: '#2f5a2e', autumn: '#7a4a26', frost: '#6a4e36', winter: '#6a6158' };
	$effect(() => {
		const g = ground;
		const f = floor;
		const c = new THREE.Color(FLOOR[season]);
		if (!light) c.multiplyScalar(0.6);
		const pos = new Float32Array(f.pts.length * 3);
		const colA = new Float32Array(f.pts.length * 4);
		f.pts.forEach((p, k) => {
			const [wx, wz] = toMapWorld(p.x, p.y);
			pos.set([wx, g(wx, wz) + size * 0.02, wz], k * 3);
			colA.set([c.r, c.g, c.b, p.a * 0.82], k * 4);
		});
		floorGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
		floorGeo.setAttribute('color', new THREE.BufferAttribute(colA, 4));
		floorGeo.setIndex(f.idx);
		floorGeo.computeVertexNormals();
		floorGeo.computeBoundingSphere();
		invalidate();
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
			const h = s * (0.8 + 0.55 * t.r);
			/* the foot sunk a little, so a tree on a slope stands in it and not on stilts */
			v.set(wx, g(wx, wz) - h * 0.12, wz);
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

<T.Mesh geometry={floorGeo} material={floorMat} renderOrder={4} frustumCulled={false} />
{#key counts.pine}
	<T.InstancedMesh bind:ref={pines} args={[pineStand, pineMat, Math.max(1, counts.pine)]} frustumCulled={false} renderOrder={5} />
{/key}
{#key counts.leaf}
	<T.InstancedMesh bind:ref={leaves} args={[leafStand, leafMat, Math.max(1, counts.leaf)]} frustumCulled={false} renderOrder={5} />
{/key}
