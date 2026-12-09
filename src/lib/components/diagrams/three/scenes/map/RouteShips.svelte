<script lang="ts">
	/**
	 * Little ships on the sea roads: a dark hull and a square sail in the colour of the kingdom (or court)
	 * that sent it, sailing out and home along its road on the map's shared beat. The busier the road,
	 * the more ships (`ROUTE_TRAFFIC`), so Baekje's seas are the crowded ones. With Motion off they lie
	 * where they are.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import * as THREE from 'three';
	import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';

	let {
		roads,
		size
	}: {
		/** each road's points on the water, and its ships: sail colour, which way, where along it they start */
		roads: { id: string; pts: Vec3[]; ships: { color: string; dir: 1 | -1; phase: number }[] }[];
		/** a ship's length in world units */
		size: number;
	} = $props();

	const { invalidate } = useThrelte();

	/** A boat a unit long, bow to +x: a hull with a raised bow and stern, a mast, and a square sail across it. */
	function hull() {
		const side = new THREE.Shape();
		side.moveTo(-0.5, 0.16);
		side.lineTo(-0.36, -0.04);
		side.lineTo(0.34, -0.04);
		side.lineTo(0.52, 0.2);
		side.lineTo(0.38, 0.1);
		side.lineTo(-0.38, 0.1);
		side.closePath();
		const h = new THREE.ExtrudeGeometry(side, { depth: 0.26, bevelEnabled: false });
		h.translate(0, 0, -0.13);
		const mast = new THREE.BoxGeometry(0.03, 0.62, 0.03);
		mast.translate(0.02, 0.38, 0);
		const g = mergeGeometries([h.index ? h.toNonIndexed() : h, mast.toNonIndexed()], false)!;
		h.dispose();
		mast.dispose();
		return g;
	}
	function sail() {
		const g = new THREE.PlaneGeometry(0.5, 0.5, 1, 3);
		const p = g.getAttribute('position');
		/* filled by the wind: bellied forward */
		for (let i = 0; i < p.count; i++) p.setZ(i, (1 - (p.getX(i) / 0.25) ** 2) * 0.06);
		g.translate(0, 0.25, 0);
		g.rotateY(Math.PI / 2);
		/* leaned forward on the wind, so from straight above (the flat map) the sail still shows its colour */
		g.rotateZ(-0.95);
		g.translate(-0.08, 0.1, 0);
		g.computeVertexNormals();
		return g;
	}
	const hullGeo = hull();
	const sailGeo = sail();
	/* drawn after the roads' light (transparent passes run last), so a road's glow never paints over a hull */
	const hullMat = new THREE.MeshStandardMaterial({ color: '#3d2616', roughness: 0.8, metalness: 0, transparent: true });
	const sailMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, transparent: true });

	type Run = { curve: THREE.CatmullRomCurve3; length: number; ships: { color: string; dir: 1 | -1; phase: number }[] };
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
	const count = $derived(runs.reduce((n, r) => n + r.ships.length, 0));

	const meshes = $derived.by(() => {
		const n = count;
		if (!n) return null;
		const hulls = new THREE.InstancedMesh(hullGeo, hullMat, n);
		const sails = new THREE.InstancedMesh(sailGeo, sailMat, n);
		const col = new THREE.Color();
		let i = 0;
		for (const r of runs) for (const s of r.ships) sails.setColorAt(i++, col.set(s.color));
		for (const m of [hulls, sails]) {
			m.frustumCulled = false;
			m.renderOrder = 7;
		}
		sail_(hulls, sails, performance.now() / 1000);
		return { hulls, sails };
	});

	const M = new THREE.Matrix4();
	const Q = new THREE.Quaternion();
	const P = new THREE.Vector3();
	const S = new THREE.Vector3();
	const TAN = new THREE.Vector3();
	const UP = new THREE.Vector3(0, 1, 0);
	/** A ship's way: some forty seconds for the length of the peninsula, whatever the road. */
	const SPEED = () => size * 0.9;
	function sail_(hulls: THREE.InstancedMesh, sails: THREE.InstancedMesh, t: number) {
		let i = 0;
		for (const r of runs) {
			const lap = r.length / SPEED();
			for (const s of r.ships) {
				let u = (s.phase + t / lap) % 1;
				if (s.dir < 0) u = 1 - u;
				r.curve.getPointAt(u, P);
				r.curve.getTangentAt(u, TAN);
				if (s.dir < 0) TAN.negate();
				Q.setFromAxisAngle(UP, Math.atan2(-TAN.z, TAN.x));
				/* a gentle rock on the swell */
				P.y += size * 0.04 * Math.sin(t * 1.7 + s.phase * 20);
				S.setScalar(size);
				M.compose(P, Q, S);
				hulls.setMatrixAt(i, M);
				sails.setMatrixAt(i, M);
				i++;
			}
		}
		hulls.instanceMatrix.needsUpdate = true;
		sails.instanceMatrix.needsUpdate = true;
	}

	const beat = ambientBeat();
	useTask(
		() => {
			const m = meshes;
			if (!m || document.hidden || !beat()) return;
			sail_(m.hulls, m.sails, performance.now() / 1000);
			invalidate();
		},
		{ autoInvalidate: false }
	);
	$effect(() => {
		const m = meshes;
		invalidate();
		return () => {
			m?.hulls.dispose();
			m?.sails.dispose();
		};
	});
	onDestroy(() => {
		hullGeo.dispose();
		sailGeo.dispose();
		hullMat.dispose();
		sailMat.dispose();
	});
</script>

{#if meshes}
	<T is={meshes.hulls} />
	<T is={meshes.sails} />
{/if}
