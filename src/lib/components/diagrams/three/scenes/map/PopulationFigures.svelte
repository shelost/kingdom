<script lang="ts">
	/**
	 * The Population layer: one toy figure for every so many people, dropped from the sky when the layer
	 * comes on. Each falls under gravity with a little spin, hits its ground, bounces once or twice and
	 * stands. Two instanced meshes (bodies in the realm's colour, heads in skin), so thousands are a pair
	 * of draw calls. Once all have landed nothing moves and nothing redraws.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy, untrack } from 'svelte';
	import * as THREE from 'three';
	import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
	import type { Vec3 } from '../../kit.svelte';

	let {
		figures,
		size,
		drop
	}: {
		/** Where each figure lands, and its colour. */
		figures: { at: Vec3; color: string }[];
		/** A figure's height in world units. */
		size: number;
		/** How high above its ground a figure starts. */
		drop: number;
	} = $props();

	const { invalidate } = useThrelte();

	/* a toy person: two legs, a body a little wider at the shoulders, arms, and a round head on a neck */
	const body = mergeGeometries([
		new THREE.BoxGeometry(0.13, 0.36, 0.16).translate(-0.075, 0.18, 0),
		new THREE.BoxGeometry(0.13, 0.36, 0.16).translate(0.075, 0.18, 0),
		new THREE.BoxGeometry(0.32, 0.34, 0.18).translate(0, 0.53, 0),
		new THREE.BoxGeometry(0.08, 0.3, 0.1).translate(-0.2, 0.52, 0),
		new THREE.BoxGeometry(0.08, 0.3, 0.1).translate(0.2, 0.52, 0)
	])!;
	const head = mergeGeometries([new THREE.CylinderGeometry(0.05, 0.05, 0.05, 8).translate(0, 0.72, 0), new THREE.CylinderGeometry(0.12, 0.12, 0.2, 14).translate(0, 0.84, 0)])!;
	/*
	 * Transparent (at full opacity) so they draw in the same pass as the close relief, which paints
	 * without a depth test: an opaque figure would be drawn first and painted over (the forts do the same).
	 */
	const bodyMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#2a2a2a', transparent: true });
	const headMat = new THREE.MeshLambertMaterial({ color: '#f1c27d', transparent: true });
	onDestroy(() => {
		body.dispose();
		head.dispose();
		bodyMat.dispose();
		headMat.dispose();
	});

	let bodies = $state.raw<THREE.InstancedMesh>();
	let heads = $state.raw<THREE.InstancedMesh>();

	/** Each figure's fall: height over its ground, speed, when it lets go, its spin while falling. */
	type Fall = { h: number; v: number; wait: number; spin: THREE.Euler; turn: number; done: boolean; bounces: number };
	let falls: Fall[] = [];
	let last = 0;
	let falling = false;

	const m = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const e = new THREE.Euler();
	const pos = new THREE.Vector3();
	const sc = new THREE.Vector3();
	const col = new THREE.Color();

	/* a new set of figures (the layer turned on, the year moved): they all drop again */
	$effect(() => {
		const list = figures;
		const b = bodies;
		const hd = heads;
		if (!b || !hd) return;
		untrack(() => restart(list, b, hd));
	});
	/* zooming changes a figure's size: redraw where they stand, without dropping them again */
	$effect(() => {
		void size;
		untrack(() => {
			if (!falling) {
				step(0);
				invalidate();
			}
		});
	});

	function restart(list: typeof figures, b: THREE.InstancedMesh, hd: THREE.InstancedMesh) {
		let seed = list.length + 11;
		const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
		falls = list.map(() => ({
			h: drop * (0.7 + rnd() * 0.6),
			v: 0,
			/* the realm empties out of the sky over about two seconds, not all at once */
			wait: rnd() * 1.8,
			spin: new THREE.Euler((rnd() - 0.5) * 3, rnd() * 6.28, (rnd() - 0.5) * 3),
			turn: rnd() * 6.28,
			done: false,
			bounces: 0
		}));
		list.forEach((f, i) => b.setColorAt(i, col.set(f.color)));
		if (b.instanceColor) b.instanceColor.needsUpdate = true;
		b.count = hd.count = list.length;
		last = performance.now();
		falling = true;
		step(0);
		invalidate();
	}

	function step(dt: number) {
		const b = bodies;
		const hd = heads;
		if (!b || !hd) return;
		const g = (2 * drop) / 1.1 ** 2; // a drop of `drop` takes about 1.1 s
		let busy = false;
		for (let i = 0; i < falls.length; i++) {
			const f = falls[i];
			const at = figures[i]?.at;
			if (!at) continue;
			if (!f.done) {
				if (f.wait > 0) {
					f.wait -= dt;
					busy = true;
				} else {
					f.v -= g * dt;
					f.h += f.v * dt;
					if (f.h <= 0) {
						f.h = 0;
						/* a toy on a table: a smaller hop each time, then it stands */
						if (f.bounces < 2 && Math.abs(f.v) > g * 0.08) {
							f.v = -f.v * 0.32;
							f.bounces++;
						} else {
							f.v = 0;
							f.done = true;
						}
					}
					busy = busy || !f.done;
				}
			}
			/* tumbling in the air, righting itself as it lands */
			const air = f.wait > 0 ? 1 : Math.min(1, f.h / (drop * 0.25));
			e.set(f.spin.x * air, f.turn + f.spin.y * air, f.spin.z * air);
			q.setFromEuler(e);
			const hidden = f.wait > 0;
			sc.setScalar(hidden ? 0 : size);
			pos.set(at[0], at[1] + f.h, at[2]);
			m.compose(pos, q, sc);
			b.setMatrixAt(i, m);
			hd.setMatrixAt(i, m);
		}
		b.instanceMatrix.needsUpdate = hd.instanceMatrix.needsUpdate = true;
		falling = busy;
	}

	useTask(
		() => {
			if (!falling) return;
			const now = performance.now();
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			step(dt);
			invalidate();
		},
		{ autoInvalidate: false }
	);

	const cap = $derived(Math.max(1, figures.length));
</script>

{#key cap}
	<T.InstancedMesh bind:ref={bodies} args={[body, bodyMat, cap]} frustumCulled={false} renderOrder={6} />
	<T.InstancedMesh bind:ref={heads} args={[head, headMat, cap]} frustumCulled={false} renderOrder={6} />
{/key}
