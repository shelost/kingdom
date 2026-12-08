<script lang="ts">
	/**
	 * The Military layer's fortresses as small 3D castles on the relief: a ring of grey stone wall
	 * with battlements, a gate tower with a red frame and a dark tiled roof over the south gate, a
	 * command hall on a rise inside, and a flag in the colour of whoever holds it this year. The
	 * forts a war turned on stand largest (rank 1), the rest smaller.
	 *
	 * Like the gods, they are a sign, not a survey: from afar each is drawn far larger than the real
	 * walls, and coming in close they shrink on the ground (growing a little on screen), so they never
	 * bury the cities. One instanced mesh for every wall and one for every flag: two draw calls.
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

	/** The castle, a unit across (wall radius 1 east–west), its foot at y = 0, the gate facing +z. */
	function castle(): THREE.BufferGeometry {
		const stone = '#b8ac96';
		const dark = '#857a68';
		const timber = '#8a3424';
		const tile = '#3b4440';
		const parts: THREE.BufferGeometry[] = [];
		/* a mountain fortress's wall, a rough oval round its hilltop */
		const N = 14;
		const ring = Array.from({ length: N }, (_, i) => {
			const t = (i / N) * Math.PI * 2;
			const wob = 1 + 0.07 * Math.sin(t * 3 + 0.6);
			return [Math.sin(t) * wob, Math.cos(t) * 0.78 * wob] as [number, number];
		});
		for (let i = 0; i < N; i++) {
			const [ax, az] = ring[i];
			const [bx, bz] = ring[(i + 1) % N];
			const len = Math.hypot(bx - ax, bz - az);
			const ry = Math.atan2(-(bz - az), bx - ax);
			const [mx, mz] = [(ax + bx) / 2, (az + bz) / 2];
			/* the gate's span is left open; the tower stands over it */
			if (i === 0) continue;
			parts.push(paint(box(len + 0.06, 0.26, 0.13, mx, 0.13, mz, ry), stone));
			/* battlements: two merlons a span */
			for (const s of [-0.25, 0.25]) parts.push(paint(box(len * 0.22, 0.08, 0.13, mx + Math.cos(ry) * len * s, 0.3, mz - Math.sin(ry) * len * s, ry), dark));
		}
		/* the gate tower (mullu) over the open span, facing +z */
		const [gx, gz] = [(ring[0][0] + ring[1][0]) / 2, (ring[0][1] + ring[1][1]) / 2];
		parts.push(paint(box(0.5, 0.3, 0.22, gx, 0.15, gz), stone));
		parts.push(paint(box(0.42, 0.16, 0.18, gx, 0.38, gz), timber));
		parts.push(paint(roof(0.66, 0.34, 0.16, gx, 0.46, gz), tile));
		/* corner watchtowers at the back */
		for (const k of [5, 9]) {
			const [tx, tz] = ring[k];
			parts.push(paint(box(0.2, 0.36, 0.2, tx, 0.18, tz), stone));
			parts.push(paint(roof(0.3, 0.3, 0.12, tx, 0.36, tz), tile));
		}
		/* the command hall on its rise in the middle */
		parts.push(paint(box(0.5, 0.12, 0.4, 0, 0.06, -0.08), dark));
		parts.push(paint(box(0.36, 0.17, 0.22, 0, 0.2, -0.08), timber));
		parts.push(paint(roof(0.52, 0.36, 0.17, 0, 0.29, -0.08), tile));
		/* the flagpole beside the hall */
		parts.push(paint(box(0.025, 0.62, 0.025, 0.24, 0.31, -0.08), '#3a2a1c'));
		const g = mergeGeometries(parts)!;
		parts.forEach((p) => p.dispose());
		g.computeVertexNormals();
		return g;
	}
	/** The flag, hanging off the pole's head; coloured per fort. */
	function flag(): THREE.BufferGeometry {
		const g = new THREE.PlaneGeometry(0.3, 0.18, 3, 1);
		const p = g.getAttribute('position');
		/* a little wave along the cloth */
		for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 0.15) * 14) * 0.02);
		g.translate(0.24 + 0.15, 0.53, -0.08);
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

	const SCALE = { 1: 1, 2: 0.72, 3: 0.55 } as const;
	const seed = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) / 997;
	const m = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const up = new THREE.Vector3(0, 1, 0);
	const c = new THREE.Color();
	$effect(() => {
		const list = forts.slice(0, MAX);
		list.forEach((f, i) => {
			const s = size * SCALE[f.rank];
			/* each turned a little its own way, the gate kept toward the viewer's side */
			q.setFromAxisAngle(up, (seed(f.id) - 0.5) * 1.1);
			m.compose(new THREE.Vector3(...f.at), q, new THREE.Vector3(s, s, s));
			walls.setMatrixAt(i, m);
			flags.setMatrixAt(i, m);
			flags.setColorAt(i, c.set(f.color));
		});
		walls.count = list.length;
		flags.count = list.length;
		walls.instanceMatrix.needsUpdate = true;
		flags.instanceMatrix.needsUpdate = true;
		if (flags.instanceColor) flags.instanceColor.needsUpdate = true;
		invalidate();
	});
	onDestroy(() => {
		castleGeo.dispose();
		flagGeo.dispose();
		wallMat.dispose();
		flagMat.dispose();
		walls.dispose();
		flags.dispose();
	});
</script>

<T is={walls} />
<T is={flags} />
