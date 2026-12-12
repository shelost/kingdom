<script lang="ts">
	/**
	 * The notable tombs on the map, each its own model (built in `$lib/stage/build/tombModels`, which
	 * the wiki's thumbnails share), placed and sized by the scene.
	 */
	import { T, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import * as THREE from 'three';
	import { TOMBS } from '$lib/tombs';
	import { RAISE, buildTomb } from '$lib/stage/build/tombModels';
	import type { Vec3 } from '../../kit.svelte';

	let {
		tombs
	}: {
		/** Each tomb standing this year: its id, where it stands, and how many world units a metre of it is drawn. */
		tombs: { id: string; at: Vec3; perMetre: number; turn: number }[];
	} = $props();

	const { invalidate } = useThrelte();
	/* see-through pass, after the close relief, as the forts are */
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, transparent: true });
	const geos = new Map<string, THREE.BufferGeometry>();
	const meshes = new Map<string, THREE.Mesh>();
	const group = new THREE.Group();
	group.renderOrder = 5;

	function meshFor(id: string): THREE.Mesh | null {
		let m = meshes.get(id);
		if (m) return m;
		const t = TOMBS.find((x) => x.id === id);
		if (!t) return null;
		const g = buildTomb(t);
		geos.set(id, g);
		m = new THREE.Mesh(g, mat);
		m.renderOrder = 5;
		m.frustumCulled = false;
		meshes.set(id, m);
		return m;
	}

	$effect(() => {
		const keep = new Set<string>();
		for (const t of tombs) {
			const m = meshFor(t.id);
			if (!m) continue;
			keep.add(t.id);
			if (m.parent !== group) group.add(m);
			m.position.set(...t.at);
			m.rotation.set(0, t.turn, 0);
			m.scale.set(t.perMetre, t.perMetre * RAISE, t.perMetre);
		}
		for (const [id, m] of meshes) if (!keep.has(id) && m.parent) group.remove(m);
		invalidate();
	});
	onDestroy(() => {
		for (const g of geos.values()) g.dispose();
		mat.dispose();
	});
</script>

<T is={group} />
