<script lang="ts">
	/**
	 * The Military layer's fortresses as small toy forts on the relief (stone square, corner towers,
	 * a gatehouse, a two-roofed keep) flying the colour of whoever holds them this year. The forts a
	 * war turned on stand largest (rank 1), the rest smaller.
	 *
	 * Like the gods, they are a sign, not a survey: from afar each is drawn far larger than the real
	 * walls, and coming in close they shrink on the ground (growing a little on screen), so they never
	 * bury the cities. One instanced mesh for every wall and one for every flag: two draw calls.
	 *
	 * The toy stands only until the Blender fort arrives (`static/models/map/fort.glb`, made by
	 * `scripts/blender/map-fort.py`): a mountain fort as the Samhan built them, a stone wall round a summit
	 * with its towers, gate tower, command post, barracks and rain pool. It is drawn the same way, one
	 * instanced mesh per baked surface, and the flag flies from its pole.
	 */
	import { T, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import * as THREE from 'three';
	import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
	import type { Vec3 } from '../../kit.svelte';

	let {
		forts,
		size
	}: {
		/** Each fort: where it stands, its rank, its holder's colour, and a seed for its turn. */
		forts: { id: string; at: Vec3; rank: 1 | 2 | 3; color: string }[];
		/** World radius of a rank-1 fort's wall. */
		size: number;
	} = $props();

	const { invalidate } = useThrelte();

	/** Merge parts, each painted one colour, into one geometry with vertex colours. */
	function paint(g: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
		const c = new THREE.Color(hex);
		const out = g.index ? g.toNonIndexed() : g;
		if (out !== g) g.dispose();
		const n = out.getAttribute('position').count;
		const col = new Float32Array(n * 3);
		for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
		out.setAttribute('color', new THREE.BufferAttribute(col, 3));
		out.deleteAttribute('uv');
		return out;
	}
	const box = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) => {
		const g = new THREE.BoxGeometry(w, h, d);
		g.rotateY(ry);
		g.translate(x, y, z);
		return g;
	};
	/** A hipped tile roof: a four-sided cone turned square to its walls, flattened and stretched. */
	const roof = (w: number, d: number, h: number, x: number, y: number, z: number) => {
		const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
		g.rotateY(Math.PI / 4);
		g.scale(w, h, d);
		g.translate(x, y + h / 2, z);
		return g;
	};

	/**
	 * The fort, a toy of one: a chunky square of stone on a rocky footing, four stout corner towers, a
	 * gate with a tiled roof in front, and a two-roofed keep in the middle with the flag on top. Big,
	 * simple masses that read as "a fortress" at a glance and never as a walled city. A unit across,
	 * its foot at y = 0, the gate facing +z.
	 */
	function castle(): THREE.BufferGeometry {
		const rock = '#8d8676';
		const stone = '#c9bda4';
		const merlon = '#a99d86';
		const timber = '#9a3826';
		const tile = '#34403c';
		const parts: THREE.BufferGeometry[] = [];
		/* the footing: a low rocky mound, wider than the walls */
		parts.push(paint(box(1.25, 0.12, 1.25, 0, 0.06, 0), rock));
		/* the walls, thick and low */
		const W = 0.9;
		const T = 0.16;
		const H = 0.24;
		parts.push(paint(box(W, H, T, 0, 0.12 + H / 2, -W / 2 + T / 2), stone));
		for (const sx of [-1, 1]) parts.push(paint(box(T, H, W, (sx * (W - T)) / 2, 0.12 + H / 2, 0), stone));
		/* the front wall either side of the gate */
		for (const sx of [-1, 1]) parts.push(paint(box(W * 0.32, H, T, sx * W * 0.34, 0.12 + H / 2, W / 2 - T / 2), stone));
		/* merlons along the walls' tops */
		for (const i of [-0.25, 0, 0.25]) {
			parts.push(paint(box(0.09, 0.07, T, i * W, 0.12 + H + 0.035, -W / 2 + T / 2), merlon));
			for (const sx of [-1, 1]) parts.push(paint(box(T, 0.07, 0.09, (sx * (W - T)) / 2, 0.12 + H + 0.035, i * W), merlon));
		}
		/* four stout corner towers, each a tiled cap */
		for (const sx of [-1, 1])
			for (const sz of [-1, 1]) {
				parts.push(paint(box(0.24, 0.42, 0.24, (sx * W) / 2, 0.12 + 0.21, (sz * W) / 2), stone));
				parts.push(paint(roof(0.34, 0.34, 0.14, (sx * W) / 2, 0.12 + 0.42, (sz * W) / 2), tile));
			}
		/* the gate: a red timber gatehouse with a broad roof */
		parts.push(paint(box(0.32, 0.2, 0.2, 0, 0.12 + 0.1, W / 2 - T / 2), stone));
		parts.push(paint(box(0.12, 0.14, 0.22, 0, 0.12 + 0.07, W / 2 - T / 2), '#2a2420'));
		parts.push(paint(box(0.3, 0.12, 0.18, 0, 0.12 + 0.26, W / 2 - T / 2), timber));
		parts.push(paint(roof(0.46, 0.3, 0.13, 0, 0.12 + 0.32, W / 2 - T / 2), tile));
		/* the keep: two storeys, two roofs */
		parts.push(paint(box(0.42, 0.2, 0.36, 0, 0.12 + 0.1, -0.06), stone));
		parts.push(paint(box(0.32, 0.16, 0.26, 0, 0.12 + 0.28, -0.06), timber));
		parts.push(paint(roof(0.52, 0.44, 0.14, 0, 0.12 + 0.36, -0.06), tile));
		parts.push(paint(box(0.2, 0.12, 0.16, 0, 0.12 + 0.56, -0.06), timber));
		parts.push(paint(roof(0.32, 0.28, 0.13, 0, 0.12 + 0.62, -0.06), tile));
		/* the flagpole from the keep's ridge */
		parts.push(paint(box(0.025, 0.42, 0.025, 0, 0.12 + 0.95, -0.06), '#3a2a1c'));
		const g = mergeGeometries(parts)!;
		parts.forEach((p) => p.dispose());
		g.computeVertexNormals();
		return g;
	}
	/** The flag, flying off the keep's pole; coloured per fort. */
	function flag(): THREE.BufferGeometry {
		const g = new THREE.PlaneGeometry(0.32, 0.2, 3, 1);
		const p = g.getAttribute('position');
		/* a little wave along the cloth */
		for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 0.16) * 14) * 0.02);
		g.translate(0.17, 0.12 + 1.06, -0.06);
		g.computeVertexNormals();
		return g;
	}

	const castleGeo = castle();
	const flagGeo = flag();
	/* see-through pass, after the close relief, as the gods are */
	const wallMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, transparent: true });
	const flagMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, toneMapped: false });

	const MAX = 64;
	const walls = new THREE.InstancedMesh(castleGeo, wallMat, MAX);
	const flags = new THREE.InstancedMesh(flagGeo, flagMat, MAX);
	walls.renderOrder = 5;
	flags.renderOrder = 5;
	walls.frustumCulled = false;
	flags.frustumCulled = false;
	flags.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);

	/* ---- the Blender fort ---- */
	/** How wide the whole model (hill and all) is drawn, in the toy's units: its wall then stands about where the toy's did. */
	const ACROSS = 1.5;
	/** The top of the model's flagpole, in its own metres (printed by map-fort.py). */
	const FLAG: Vec3 = [0, 34.454, -5.5];
	type Baked = { parts: THREE.InstancedMesh[]; flags: THREE.InstancedMesh; free: () => void };
	let baked = $state.raw<Baked | null>(null);
	let gone = false;
	const loadFort = async () => (await import('$lib/stage/glbSwap')).loadGlb('/models/map/fort.glb');
	void loadFort().then((scene) => {
		if (!scene || gone) return;
		scene.updateMatrixWorld(true);
		const box = new THREE.Box3().setFromObject(scene);
		const k = ACROSS / Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
		const fit = new THREE.Matrix4().makeScale(k, k, k);
		const parts: THREE.InstancedMesh[] = [];
		const own: { dispose: () => void }[] = [];
		scene.traverse((o) => {
			const src = o as THREE.Mesh;
			if (!src.isMesh) return;
			const g = src.geometry.clone();
			g.applyMatrix4(src.matrixWorld).applyMatrix4(fit);
			/* its own copy of the material, for the map's see-through pass; the pictures stay the model's */
			const mat = (src.material as THREE.MeshStandardMaterial).clone();
			mat.transparent = true;
			mat.side = THREE.DoubleSide;
			const im = new THREE.InstancedMesh(g, mat, MAX);
			im.renderOrder = 5;
			im.frustumCulled = false;
			im.count = 0;
			parts.push(im);
			own.push(g, mat, im);
		});
		/* the flag, hung from the top of the model's pole */
		const fg = new THREE.PlaneGeometry(0.3, 0.19, 3, 1);
		const p = fg.getAttribute('position');
		for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 0.15) * 14) * 0.02);
		fg.translate(FLAG[0] * k + 0.155, FLAG[1] * k - 0.1, FLAG[2] * k);
		fg.computeVertexNormals();
		const fl = new THREE.InstancedMesh(fg, flagMat, MAX);
		fl.renderOrder = 5;
		fl.frustumCulled = false;
		fl.count = 0;
		fl.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
		own.push(fg, fl);
		baked = { parts, flags: fl, free: () => own.forEach((x) => x.dispose()) };
	});

	const SCALE = { 1: 1, 2: 0.8, 3: 0.65 } as const;
	const seed = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) / 997;
	const m = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const up = new THREE.Vector3(0, 1, 0);
	const c = new THREE.Color();
	$effect(() => {
		const list = forts.slice(0, MAX);
		const b = baked;
		const all = b ? [...b.parts, b.flags] : [walls, flags];
		const fl = b ? b.flags : flags;
		list.forEach((f, i) => {
			const s = size * SCALE[f.rank];
			/* each turned a little its own way, the gate kept toward the viewer's side */
			q.setFromAxisAngle(up, (seed(f.id) - 0.5) * 1.1);
			m.compose(new THREE.Vector3(...f.at), q, new THREE.Vector3(s, s, s));
			for (const im of all) im.setMatrixAt(i, m);
			fl.setColorAt(i, c.set(f.color));
		});
		for (const im of all) {
			im.count = list.length;
			im.instanceMatrix.needsUpdate = true;
		}
		if (fl.instanceColor) fl.instanceColor.needsUpdate = true;
		invalidate();
	});
	onDestroy(() => {
		gone = true;
		baked?.free();
		castleGeo.dispose();
		flagGeo.dispose();
		wallMat.dispose();
		flagMat.dispose();
		walls.dispose();
		flags.dispose();
	});
</script>

{#if baked}
	{#each baked.parts as part (part)}
		<T is={part} />
	{/each}
	<T is={baked.flags} />
{:else}
	<T is={walls} />
	<T is={flags} />
{/if}
