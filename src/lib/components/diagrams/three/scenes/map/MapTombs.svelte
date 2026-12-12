<script lang="ts">
	/**
	 * The notable tombs on the map, each its own model (built in `$lib/stage/build/tombModels`, which
	 * the wiki's thumbnails share), placed and sized by the scene.
	 *
	 * Seen close, a tomb gives way to its Blender site (`static/models/map/tombs/<id>.glb`, a light copy of
	 * the wiki's site made by `scripts/blender/map-lod.py`): the same mound in the same place and size, now
	 * with its kerb stones, stele, offering table, pines and a little of its own ground, which fades out
	 * into the map's land a few metres from the mounds. Only tombs on screen and big enough to show the difference are fetched, two at
	 * a time; the code tomb stands until its site arrives, and again whenever the view draws back.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import * as THREE from 'three';
	import { TOMBS } from '$lib/tombs';
	import { RAISE, buildTomb } from '$lib/stage/build/tombModels';
	import type { Vec3 } from '../../kit.svelte';

	type Sign = { id: string; at: Vec3; perMetre: number; turn: number };
	let {
		tombs
	}: {
		/** Each tomb standing this year: its id, where it stands, and how many world units a metre of it is drawn. */
		tombs: Sign[];
	} = $props();

	const { invalidate, camera, renderer } = useThrelte();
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

	/* ---- the Blender sites ---- */
	/** How much higher than life the sites' mounds are baked (`RAISE` in scripts/blender/tomb-sites.py). */
	const SITE_RAISE = 1.3;
	/** A tomb this many pixels across or more shows its site. */
	const NEAR = 64;
	/** A site: its mesh once it has come, or why there is none yet. */
	const sites = new Map<string, THREE.Mesh | 'loading' | 'none'>();
	let loading = 0;
	let gone = false;
	let live: Sign[] = [];

	function fetchSite(id: string) {
		sites.set(id, 'loading');
		loading++;
		void import('$lib/stage/glbSwap')
			.then(({ loadGlb }) => loadGlb(`/models/map/tombs/${id}.glb`))
			.then((scene) => {
				loading--;
				const src = scene?.getObjectByName('body') as THREE.Mesh | undefined;
				if (gone || !scene || !src?.isMesh) {
					sites.set(id, 'none');
					return;
				}
				scene.updateMatrixWorld(true);
				const g = src.geometry.clone().applyMatrix4(src.matrixWorld);
				/* its own material over the model's picture, in the map's see-through pass; the ground's fade toward
				   its rim is in the model itself (a vertex alpha, see map-lod.py), so the map's land shows round it */
				const m = (src.material as THREE.MeshStandardMaterial).clone();
				m.transparent = true;
				const mesh = new THREE.Mesh(g, m);
				mesh.renderOrder = 5;
				mesh.frustumCulled = false;
				mesh.visible = false;
				sites.set(id, mesh);
				group.add(mesh);
				choose();
				invalidate();
			});
	}

	const P = new THREE.Vector3();
	const Q = new THREE.Vector3();
	const RIGHT = new THREE.Vector3();
	/** For every tomb standing: its site if it has one and is seen close, else the code tomb; fetch what is wanted. */
	function choose() {
		const cam = camera.current;
		const w = renderer.domElement.clientWidth || 1;
		RIGHT.setFromMatrixColumn(cam.matrixWorld, 0);
		const want: { id: string; d: number }[] = [];
		const on = new Set<string>();
		for (const t of live) {
			const code = meshes.get(t.id);
			if (!code) continue;
			on.add(t.id);
			const fp = code.geometry.boundingSphere?.radius ?? 0;
			P.set(...t.at).project(cam);
			const seen = Math.abs(P.x) < 1.15 && Math.abs(P.y) < 1.15 && P.z < 1;
			Q.set(...t.at).addScaledVector(RIGHT, Math.max(fp, 1) * t.perMetre).project(cam);
			const px = Math.abs(Q.x - P.x) * w;
			const close = seen && px >= NEAR;
			const site = sites.get(t.id);
			const has = site instanceof THREE.Mesh;
			if (has) {
				site.position.set(...t.at);
				site.rotation.set(0, t.turn, 0);
				/* the site's mounds are baked a little raised; the rest of the way to the code tomb's height is made up here */
				site.scale.set(t.perMetre, (t.perMetre * RAISE) / SITE_RAISE, t.perMetre);
				site.visible = close;
			}
			code.visible = !(has && close);
			if (close && !site) want.push({ id: t.id, d: P.x * P.x + P.y * P.y });
		}
		for (const [id, site] of sites) if (site instanceof THREE.Mesh && !on.has(id)) site.visible = false;
		want.sort((a, b) => a.d - b.d);
		for (const x of want) {
			if (loading >= 2) break;
			fetchSite(x.id);
		}
	}

	$effect(() => {
		const keep = new Set<string>();
		for (const t of tombs) {
			const m = meshFor(t.id);
			if (!m) continue;
			if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
			keep.add(t.id);
			if (m.parent !== group) group.add(m);
			m.position.set(...t.at);
			m.rotation.set(0, t.turn, 0);
			m.scale.set(t.perMetre, t.perMetre * RAISE, t.perMetre);
		}
		for (const [id, m] of meshes) if (!keep.has(id) && m.parent) group.remove(m);
		live = tombs.filter((t) => keep.has(t.id));
		choose();
		invalidate();
	});
	/* the view moved: look again, a few times a second at most */
	let last = 0;
	useTask(
		() => {
			const now = performance.now();
			if (now - last < 250 || !live.length) return;
			last = now;
			choose();
		},
		{ autoInvalidate: false }
	);
	onDestroy(() => {
		gone = true;
		for (const g of geos.values()) g.dispose();
		mat.dispose();
		for (const s of sites.values())
			if (s instanceof THREE.Mesh) {
				s.geometry.dispose();
				(s.material as THREE.Material).dispose();
			}
	});
</script>

<T is={group} />
