<script lang="ts">
	/**
	 * The Population layer: one toy figure for every so many people, standing where they live and walking
	 * a little, like the townsfolk of an online world (Heewon, 2026-12-09; the old drop from the sky is gone).
	 *
	 * Each figure has a home. It stands a while, then hops to a nearby spot and stands again; now and then it
	 * walks toward its town and back out to the fields. Where it may stand is the map's to say (`walkable`):
	 * its own realm's ground, low and open (the plains and valleys, seldom a ridge), never inside a city,
	 * a workshop or a resource sign, so the crowds gather round them instead of walking through. A walk is
	 * tested along its way before it starts; a figure that finds no clear way stays where it is.
	 *
	 * Two instanced meshes (bodies in the realm's colour, heads in skin), so thousands are a pair of draw
	 * calls. They move on the map's shared beat, and stand still when Motion is off.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy, untrack } from 'svelte';
	import * as THREE from 'three';
	import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';

	let {
		figures,
		size,
		walkable
	}: {
		/** Where each figure lives, its colour, its realm and its town's middle (world x, z). */
		figures: { at: Vec3; color: string; skin?: string; polity: string; town: [number, number] }[];
		/** A figure's height in world units. */
		size: number;
		/** A walk from a, b to c, d for a figure of this realm: the ground's height at c, d, or null if it may not go. */
		walkable: (polity: string, ax: number, az: number, bx: number, bz: number) => number | null;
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
	/* white, so each head shows its own skin (the Samhan's are all one warm tone) */
	const headMat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true });
	onDestroy(() => {
		body.dispose();
		head.dispose();
		bodyMat.dispose();
		headMat.dispose();
	});

	let bodies = $state.raw<THREE.InstancedMesh>();
	let heads = $state.raw<THREE.InstancedMesh>();

	/** How long a hop is and how high, in figure heights. */
	const HOP_LEN = 1.3;
	const HOP_UP = 0.4;

	/** One walker: where it is, where it goes, how long it waits there, which way it faces. */
	type Walker = { x: number; y: number; z: number; tx: number; ty: number; tz: number; sx: number; sy: number; sz: number; t: number; len: number; wait: number; face: number; home: [number, number] };
	let walkers: Walker[] = [];
	let seed = 1;
	const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

	const m = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const e = new THREE.Euler();
	const pos = new THREE.Vector3();
	const sc = new THREE.Vector3();
	const col = new THREE.Color();

	/* a new set of figures (the layer turned on, the year moved): each stands at its home */
	$effect(() => {
		const list = figures;
		const b = bodies;
		const hd = heads;
		if (!b || !hd) return;
		untrack(() => restart(list, b, hd));
	});
	/* zooming changes a figure's size: redraw where they stand */
	$effect(() => {
		void size;
		untrack(() => {
			draw();
			invalidate();
		});
	});

	function restart(list: typeof figures, b: THREE.InstancedMesh, hd: THREE.InstancedMesh) {
		seed = list.length + 11;
		walkers = list.map((f) => ({
			x: f.at[0],
			y: f.at[1],
			z: f.at[2],
			tx: f.at[0],
			ty: f.at[1],
			tz: f.at[2],
			sx: f.at[0],
			sy: f.at[1],
			sz: f.at[2],
			t: 1,
			len: 0,
			wait: rnd() * 4,
			face: rnd() * 6.28,
			home: [f.at[0], f.at[2]]
		}));
		list.forEach((f, i) => (b.setColorAt(i, col.set(f.color)), hd.setColorAt(i, col.set(f.skin ?? '#f1c27d'))));
		if (b.instanceColor) b.instanceColor.needsUpdate = true;
		if (hd.instanceColor) hd.instanceColor.needsUpdate = true;
		b.count = hd.count = list.length;
		draw();
		invalidate();
	}

	/** Choose the next walk: a short stroll round home, or now and then toward the town's edge and back. */
	function choose(i: number) {
		const w = walkers[i];
		const f = figures[i];
		if (!f) return;
		const roam = size * 7;
		for (let tries = 0; tries < 4; tries++) {
			let tx: number;
			let tz: number;
			if (rnd() < 0.25) {
				/* toward the town: a point a little way short of its middle, on the walker's side */
				const k = 0.35 + rnd() * 0.3;
				tx = w.x + (f.town[0] - w.x) * k + (rnd() - 0.5) * roam * 0.6;
				tz = w.z + (f.town[1] - w.z) * k + (rnd() - 0.5) * roam * 0.6;
			} else {
				/* a stroll, pulled back toward home when it has wandered far */
				const a = rnd() * Math.PI * 2;
				const r = roam * (0.3 + rnd() * 0.7);
				tx = w.home[0] + (w.x - w.home[0]) * 0.5 + Math.cos(a) * r;
				tz = w.home[1] + (w.z - w.home[1]) * 0.5 + Math.sin(a) * r;
			}
			/* the whole way must be walkable: tested at its end and at three points along it */
			let ok = true;
			let ty = 0;
			for (const s of [0.25, 0.5, 0.75, 1]) {
				const h = walkable(f.polity, w.x, w.z, w.x + (tx - w.x) * s, w.z + (tz - w.z) * s);
				if (h == null) {
					ok = false;
					break;
				}
				if (s === 1) ty = h;
			}
			if (!ok) continue;
			w.sx = w.x;
			w.sy = w.y;
			w.sz = w.z;
			w.tx = tx;
			w.ty = ty;
			w.tz = tz;
			w.len = Math.hypot(tx - w.x, tz - w.z);
			w.t = 0;
			w.face = Math.atan2(tx - w.x, tz - w.z);
			return;
		}
		/* no clear way: stand a while longer */
		w.wait = 2 + rnd() * 3;
	}

	function draw() {
		const b = bodies;
		const hd = heads;
		if (!b || !hd) return;
		for (let i = 0; i < walkers.length; i++) {
			const w = walkers[i];
			const moving = w.t < 1;
			/*
			 * Hopping from place to place (Heewon, 2026-12-10: "movement slightly more natural, hopping
			 * around places"): a walk is a run of small arcing hops, each about one figure long, with a
			 * little squash as it lands. Each figure hops out of step with the next.
			 */
			let hop = 0;
			let squash = 1;
			if (moving) {
				const phase = (w.t * w.len) / (size * HOP_LEN) + w.home[0] * 3.7;
				const p = phase - Math.floor(phase);
				hop = 4 * p * (1 - p) * size * HOP_UP;
				squash = p < 0.12 || p > 0.88 ? 0.86 : 1 + 0.06 * Math.sin(p * Math.PI);
			}
			e.set(0, w.face, 0);
			q.setFromEuler(e);
			sc.set(size * (2 - squash) ** 0.5, size * squash, size * (2 - squash) ** 0.5);
			pos.set(w.x, w.y + hop, w.z);
			m.compose(pos, q, sc);
			b.setMatrixAt(i, m);
			hd.setMatrixAt(i, m);
		}
		b.instanceMatrix.needsUpdate = hd.instanceMatrix.needsUpdate = true;
	}

	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	let last = performance.now();
	useTask(
		() => {
			if (still || document.hidden || !walkers.length) return;
			if (!beat()) return;
			const now = performance.now();
			const dt = Math.min(0.2, (now - last) / 1000);
			last = now;
			/* a hop a little under a second: unhurried */
			const speed = size * 1.3;
			for (let i = 0; i < walkers.length; i++) {
				const w = walkers[i];
				if (w.t < 1) {
					w.t = w.len > 0 ? Math.min(1, w.t + (speed * dt) / w.len) : 1;
					w.x = w.sx + (w.tx - w.sx) * w.t;
					w.y = w.sy + (w.ty - w.sy) * w.t;
					w.z = w.sz + (w.tz - w.sz) * w.t;
					if (w.t >= 1) w.wait = 1.5 + rnd() * 5;
				} else if ((w.wait -= dt) <= 0) choose(i);
			}
			draw();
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
