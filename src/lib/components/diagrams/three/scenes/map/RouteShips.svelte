<script lang="ts">
	/**
	 * Ships on the sea roads: each kingdom's own ship from the Vehicles hall (`mapShipGeometry` in
	 * boats.ts), simplified for the map: Baekje's long gilt-railed hull with its pavilion aft, Goguryeo's
	 * black-and-red castle ship, Silla's plain trader, Yamato's low hut boat, Tang's fighting ship. Each
	 * keeps its true length beside the others; its sails carry the colour of the kingdom (or court) that
	 * sent it. The busier the road, the more ships (`ROUTE_TRAFFIC`), so Baekje's seas are the crowded
	 * ones. They sail on the map's shared beat; with Motion off they lie where they are.
	 *
	 * Where a kingdom's ship has been modelled in Blender, a light copy of that model takes the code hull's
	 * place once it arrives (`static/models/map/ships/<kind>.glb`, thinned and baked to one picture by
	 * `scripts/blender/map-lod.py`): the same hull, houses, rails and rigging as the hall's ship, its sails
	 * baked grey so they still take the sender's colour.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import * as THREE from 'three';
	import { onDestroy, untrack } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import type { MapShipKind } from '$lib/stage/build/boats';
	import { ambientBeat } from './ambient';

	type Ship = { kind: MapShipKind; color: string; dir: 1 | -1; phase: number };
	let {
		roads,
		size,
		pace
	}: {
		/** each road's points on the water, and its ships: whose ship, sail colour, which way, where along it they start */
		roads: { id: string; pts: Vec3[]; ships: Ship[] }[];
		/** a 25 m ship's length in world units; the others keep their true lengths beside it */
		size: number;
		/** world units a ship sails in a second, whatever the zoom */
		pace: number;
	} = $props();

	const { invalidate } = useThrelte();

	/** World units per metre of ship. */
	const perM = $derived(size / 25);

	/* the hall's ship builder loads with the first road that has ships; then one body and one sail mesh
	   per kingdom's ship, made once and shared by every road */
	let build = $state.raw<typeof import('$lib/stage/build/boats').mapShipGeometry | null>(null);
	let gone = false;
	void import('$lib/stage/build/boats').then((m) => {
		if (!gone) build = m.mapShipGeometry;
	});
	const geos = new Map<MapShipKind, { body: THREE.BufferGeometry; sails: THREE.BufferGeometry }>();
	const geoOf = (make: NonNullable<typeof build>, k: MapShipKind) => {
		let g = geos.get(k);
		if (!g) geos.set(k, (g = make(k)));
		return g;
	};
	/* the Blender ships' light copies, as each arrives: geometry turned bow to +x like the code ships, and
	   materials of the map's own (see-through pass) over the model's pictures */
	type Baked = { body: THREE.BufferGeometry; sails: THREE.BufferGeometry | null; bodyMat: THREE.Material; sailMat: THREE.Material | null };
	const BAKED: MapShipKind[] = ['baekje', 'silla', 'goguryeo', 'tang'];
	let baked = $state.raw<Partial<Record<MapShipKind, Baked>>>({});
	void import('$lib/stage/glbSwap').then(({ loadGlb }) => {
		for (const kind of BAKED)
			void loadGlb(`/models/map/ships/${kind}.glb`).then((scene) => {
				if (!scene || gone) return;
				scene.updateMatrixWorld(true);
				const take = (name: string) => {
					const src = scene.getObjectByName(name) as THREE.Mesh | undefined;
					if (!src?.isMesh) return null;
					const g = src.geometry.clone();
					g.applyMatrix4(src.matrixWorld).rotateY(Math.PI / 2);
					const mat = (src.material as THREE.MeshStandardMaterial).clone();
					mat.transparent = true;
					mat.side = THREE.DoubleSide;
					return { g, mat };
				};
				const body = take('body');
				const tint = take('tint');
				if (!body) return;
				baked = { ...baked, [kind]: { body: body.g, sails: tint?.g ?? null, bodyMat: body.mat, sailMat: tint?.mat ?? null } };
			});
	});
	/* drawn after the roads' light (transparent passes run last), so a road's glow never paints over a hull */
	const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, transparent: true, side: THREE.DoubleSide });
	const sailMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide, transparent: true });

	type Run = { curve: THREE.CatmullRomCurve3; length: number; ships: Ship[] };
	const runs = $derived<Run[]>(
		roads
			.filter((r) => r.pts.length > 1 && r.ships.length)
			.map((r) => {
				const curve = new THREE.CatmullRomCurve3(
					r.pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
					false,
					'centripetal'
				);
				return { curve, length: curve.getLength(), ships: r.ships };
			})
	);
	/** Per kingdom: its body and sail meshes, and which road's ships they hold, in order. */
	type Fleet = { kind: MapShipKind; body: THREE.InstancedMesh; sails: THREE.InstancedMesh | null; list: { r: Run; s: Ship }[] };
	const meshes = $derived.by((): Fleet[] => {
		const make = build;
		const lod = baked;
		if (!make) return [];
		const by = new Map<MapShipKind, { r: Run; s: Ship }[]>();
		for (const r of runs)
			for (const s of r.ships) {
				const l = by.get(s.kind);
				if (l) l.push({ r, s });
				else by.set(s.kind, [{ r, s }]);
			}
		const col = new THREE.Color();
		const out: Fleet[] = [];
		for (const [kind, list] of by) {
			const b = lod[kind];
			const g = b ? null : geoOf(make, kind);
			const body = new THREE.InstancedMesh(b ? b.body : g!.body, b ? b.bodyMat : bodyMat, list.length);
			const sails = b ? (b.sails && b.sailMat ? new THREE.InstancedMesh(b.sails, b.sailMat, list.length) : null) : new THREE.InstancedMesh(g!.sails, sailMat, list.length);
			if (sails) list.forEach(({ s }, i) => sails.setColorAt(i, col.set(s.color)));
			for (const m of [body, sails]) {
				if (!m) continue;
				m.frustumCulled = false;
				m.renderOrder = 7;
			}
			out.push({ kind, body, sails, list });
		}
		untrack(() => {
			for (const f of out) sail_(f, lastT);
		});
		return out;
	});

	/** When the ships last sailed: a zoom stands them again where they were, so with Motion off they keep still. */
	let lastT = performance.now() / 1000;
	const M = new THREE.Matrix4();
	const Q = new THREE.Quaternion();
	const P = new THREE.Vector3();
	const S = new THREE.Vector3();
	const TAN = new THREE.Vector3();
	const UP = new THREE.Vector3(0, 1, 0);
	function sail_(f: Fleet, t: number) {
		const k = perM;
		f.list.forEach(({ r, s }, i) => {
			const lap = r.length / pace;
			let u = (s.phase + t / lap) % 1;
			if (s.dir < 0) u = 1 - u;
			r.curve.getPointAt(u, P);
			r.curve.getTangentAt(u, TAN);
			if (s.dir < 0) TAN.negate();
			Q.setFromAxisAngle(UP, Math.atan2(-TAN.z, TAN.x));
			/* a gentle rock on the swell */
			P.y += k * 0.5 * Math.sin(t * 1.7 + s.phase * 20);
			S.setScalar(k);
			M.compose(P, Q, S);
			f.body.setMatrixAt(i, M);
			f.sails?.setMatrixAt(i, M);
		});
		f.body.instanceMatrix.needsUpdate = true;
		if (f.sails) f.sails.instanceMatrix.needsUpdate = true;
	}

	const beat = ambientBeat();
	useTask(
		() => {
			const m = meshes;
			if (!m.length || document.hidden || !beat()) return;
			lastT = performance.now() / 1000;
			for (const f of m) sail_(f, lastT);
			invalidate();
		},
		{ autoInvalidate: false }
	);
	/* the zoom changed the ships' size: stand them again now, not at the next beat */
	$effect(() => {
		void perM;
		for (const f of meshes) sail_(f, lastT);
		invalidate();
	});
	$effect(() => {
		const m = meshes;
		invalidate();
		return () => {
			for (const f of m) {
				f.body.dispose();
				f.sails?.dispose();
			}
		};
	});
	onDestroy(() => {
		gone = true;
		for (const g of geos.values()) {
			g.body.dispose();
			g.sails.dispose();
		}
		bodyMat.dispose();
		sailMat.dispose();
		for (const b of Object.values(baked)) {
			b.body.dispose();
			b.sails?.dispose();
			b.bodyMat.dispose();
			b.sailMat?.dispose();
		}
	});
</script>

{#each meshes as f (f)}
	<T is={f.body} dispose={false} />
	{#if f.sails}<T is={f.sails} dispose={false} />{/if}
{/each}
