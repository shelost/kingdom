<script lang="ts">
	/**
	 * The Economic layer's signs in 3D. A resource is a feature of the landscape, not a token floating over
	 * it (Heewon, 2026-12-10): an iron outcrop on its mountain with bars standing out of the rock, a gold
	 * outcrop with its ingots, a copper bed, a herd on its pasture, a hemp field, a climbing kiln, a
	 * quarry, an orange grove, a log camp in dense woods. They stand small and low on the ground, their foot
	 * sunk into the slope (`economyModels.ts`). The great farmlands are fields, not hubs, and are drawn by
	 * `MapAreas`. Each port is a stone quay with a ship at it, its sail in the colour of the realm that
	 * keeps it; the great harbours stand larger, on a gold ring. The royal workshop is a hall with its
	 * furnace lit.
	 *
	 * Signs, like the forts and the gods: larger than any real works, shrinking on the ground as the view
	 * comes in. One shared geometry per kind, a handful of meshes in all.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { ambientBeat } from './ambient';
	import { onDestroy } from 'svelte';
	import * as THREE from 'three';
	import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
	import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
	import type { Vec3 } from '../../kit.svelte';
	import { RESOURCE, type ResourceKind } from '$lib/economy';
	import { buildFeature, woodTrees, type Feature } from './economyModels';

	let {
		hubs,
		ports,
		crafts = [],
		size,
		ground,
		hover = null,
		light = true
	}: {
		/** `signature`: the realm's own resource, a little larger. */
		hubs: { id: string; kind: ResourceKind; at: Vec3; signature?: boolean }[];
		ports: { id: string; at: Vec3; rank: 1 | 2 | 3; color: string }[];
		/** Crafting hubs: a workshop hall with its furnace lit, in the realm's colour. */
		crafts?: { id: string; at: Vec3; color: string }[];
		/** World radius of a sign; a great port's quay is a little larger. */
		size: number;
		/** World height of the drawn ground at a world x, z (the woods' trees stand on it). */
		ground: (wx: number, wz: number) => number;
		/** The map's hovered element (`hub:<id>`, `craft:<id>`, `port:<id>`): it lifts a little and glows. */
		hover?: string | null;
		light?: boolean;
	} = $props();

	const { invalidate } = useThrelte();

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
	const box = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rz = 0) => {
		const g = new THREE.BoxGeometry(w, h, d);
		if (rz) g.rotateZ(rz);
		if (ry) g.rotateY(ry);
		g.translate(x, y, z);
		return g;
	};
	const cyl = (rt: number, rb: number, h: number, x: number, y: number, z: number, seg = 10) => {
		const g = new THREE.CylinderGeometry(rt, rb, h, seg);
		g.translate(x, y, z);
		return g;
	};
	const merged = (parts: THREE.BufferGeometry[]) => {
		const g = mergeGeometries(parts)!;
		parts.forEach((p) => p.dispose());
		g.computeVertexNormals();
		return g;
	};
	const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

	/** A workshop hall: plastered walls, a dark tiled roof, its furnace glowing at the side, an anvil. */
	function hall(): THREE.BufferGeometry {
		const parts: THREE.BufferGeometry[] = [];
		parts.push(paint(cyl(1.0, 1.06, 0.1, 0, 0.05, 0, 8), '#3a3026'));
		parts.push(paint(box(0.9, 0.42, 0.55, -0.1, 0.31, 0), '#efe4cc'));
		const roof = new THREE.CylinderGeometry(0.46, 0.46, 1.1, 3);
		roof.rotateZ(Math.PI / 2);
		roof.scale(1, 0.55, 0.78);
		roof.translate(-0.1, 0.66, 0);
		parts.push(paint(roof, '#33343c'));
		parts.push(paint(box(0.16, 0.24, 0.02, -0.1, 0.22, 0.28), '#5a3a22'));
		parts.push(paint(cyl(0.16, 0.2, 0.36, 0.6, 0.28, 0.1, 8), '#7a4a30'));
		parts.push(paint(box(0.24, 0.1, 0.12, 0.55, 0.15, -0.38), '#4a4e54'));
		return merged(parts);
	}
	const hallGeo = hall();
	const fireGeo = new THREE.SphereGeometry(0.13, 10, 8).translate(0.6, 0.5, 0.1);
	const fireMat = new THREE.MeshBasicMaterial({ color: '#ffb347', toneMapped: false, transparent: true });
	/** A soft round glow (canvas gradient), laid on the ground or the water under a sign. */
	const glowTex = (() => {
		if (typeof document === 'undefined') return null;
		const c = document.createElement('canvas');
		c.width = c.height = 64;
		const g = c.getContext('2d')!;
		const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
		r.addColorStop(0, 'rgba(255,255,255,1)');
		r.addColorStop(0.35, 'rgba(255,255,255,0.55)');
		r.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = r;
		g.fillRect(0, 0, 64, 64);
		return new THREE.CanvasTexture(c);
	})();
	const glowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
	const glowMats = new Map<string, THREE.MeshBasicMaterial>();
	const glowMat = (hex: string, opacity = 0.8) => {
		const key = `${hex}|${opacity}`;
		let m = glowMats.get(key);
		if (!m) {
			m = new THREE.MeshBasicMaterial({ color: hex, map: glowTex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
			glowMats.set(key, m);
		}
		return m;
	};
	/** A stone quay with a wooden pier, and a ship moored at it; the sail is a mesh of its own, in the realm's colour. */
	function quay(): THREE.BufferGeometry {
		const stone = '#f2eee4';
		const wood = '#6e4b2e';
		const parts: THREE.BufferGeometry[] = [];
		parts.push(paint(cyl(0.62, 0.7, 0.12, -0.35, 0.06, 0, 10), stone));
		parts.push(paint(box(1.0, 0.05, 0.16, 0.2, 0.11, 0.32), wood));
		for (let k = 0; k < 4; k++) parts.push(paint(box(0.04, 0.16, 0.04, -0.15 + k * 0.25, 0.04, 0.42), mix(wood, '#000', 0.25)));
		/* the hull: a long low box with a raised stern, the mast */
		parts.push(paint(box(0.9, 0.14, 0.26, 0.25, 0.14, -0.12), '#e8e2d4'));
		parts.push(paint(box(0.2, 0.12, 0.26, -0.12, 0.26, -0.12), '#4a2f1c'));
		parts.push(paint(box(0.12, 0.08, 0.2, 0.68, 0.2, -0.12, 0, 0.5), '#5a3a22'));
		parts.push(paint(box(0.03, 0.75, 0.03, 0.28, 0.55, -0.12), '#3a281a'));
		return merged(parts);
	}
	function sail(): THREE.BufferGeometry {
		const g = new THREE.PlaneGeometry(0.46, 0.5, 4, 1);
		const p = g.getAttribute('position');
		for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(((p.getX(i) + 0.23) / 0.46) * Math.PI) * 0.06);
		g.translate(0.28, 0.58, -0.1);
		g.computeVertexNormals();
		return g;
	}
	const quayGeo = quay();
	const sailGeo = sail();
	/** The great harbours' gold ring, lying on the water round the quay. */
	const ringGeo = new THREE.TorusGeometry(1.05, 0.05, 6, 40).rotateX(Math.PI / 2).translate(0, 0.05, 0);

	const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, transparent: true });
	const goldMat = new THREE.MeshBasicMaterial({ color: '#f2c94c', transparent: true, opacity: 0.95, toneMapped: false });
	const sailMats = new Map<string, THREE.MeshStandardMaterial>();
	const sailMat = (hex: string) => {
		let m = sailMats.get(hex);
		if (!m) {
			m = new THREE.MeshStandardMaterial({ color: mix(hex, '#ffffff', 0.72), emissive: mix(hex, '#ffffff', 0.6), emissiveIntensity: 0.35, side: THREE.DoubleSide, roughness: 0.9, transparent: true });
			sailMats.set(hex, m);
		}
		return m;
	};
	const { renderer } = useThrelte();
	/* a small room's light for the shiny parts: iron, gold and copper read as metal, not as grey and yellow paint */
	let env: THREE.Texture | null = null;
	try {
		const pm = new THREE.PMREMGenerator(renderer);
		env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
		pm.dispose();
	} catch {
		env = null;
	}
	/* every solid here is transparent on purpose: the close relief is a see-through sheet drawn after the opaque pass with no depth test, so an opaque model was painted over and vanished (Heewon, 2026-12-10: where is the iron) */
	const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.1, envMap: env, envMapIntensity: 0.35, transparent: true });
	const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.9, envMap: env, envMapIntensity: 1.1, transparent: true });
	const softMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, transparent: true });
	const sparkMat = new THREE.SpriteMaterial({ map: glowTex, color: '#fff0b0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
	const features = new Map<ResourceKind, Feature>();
	const featureOf = (kind: ResourceKind): Feature => {
		let f = features.get(kind);
		if (!f) {
			f = buildFeature(kind);
			features.set(kind, f);
		}
		return f;
	};
	/** The mark under a hovered sign: a gold ring and a soft glow, fading in and out with the pointer. */
	const hoverRing = new THREE.RingGeometry(0.98, 1.18, 48).rotateX(-Math.PI / 2);
	const hoverMats = new Map<string, THREE.MeshBasicMaterial>();
	const hoverGlows = new Map<string, THREE.MeshBasicMaterial>();
	const hoverGlow = (id: string) => {
		let m = hoverGlows.get(id);
		if (!m) {
			m = new THREE.MeshBasicMaterial({ color: '#ffd76a', map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
			hoverGlows.set(id, m);
		}
		return m;
	};
	const hoverMat = (id: string) => {
		let m = hoverMats.get(id);
		if (!m) {
			m = new THREE.MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
			hoverMats.set(id, m);
		}
		return m;
	};

	/** Dense woods round each timber camp (Heewon, 2026-12-10): trees on the ground, many and close. */
	const trees = woodTrees();
	const pineMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, transparent: true });
	const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, transparent: true });
	const grove = $derived.by(() => {
		const pines: { m: THREE.Matrix4; c: THREE.Color }[] = [];
		const leaves: { m: THREE.Matrix4; c: THREE.Color }[] = [];
		const q = new THREE.Quaternion();
		for (const h of hubs) {
			if (h.kind !== 'timber') continue;
			const rnd = (() => {
				let x = Math.floor(seed(h.id) * 1e6) + 1;
				return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
			})();
			const R = size * 1.7;
			for (let i = 0; i < 150; i++) {
				const a = rnd() * Math.PI * 2;
				const d = Math.sqrt(rnd()) * R;
				const x = h.at[0] + Math.cos(a) * d;
				const z = h.at[2] + Math.sin(a) * d;
				/* the camp's clearing stays open */
				if (Math.hypot(x - h.at[0] - size * 0.15, z - h.at[2] - size * 0.35) < size * 0.5) continue;
				const hgt = size * (0.5 + rnd() * 0.45) * (1 - (d / R) * 0.25);
				const pine = rnd() < 0.62;
				const c = new THREE.Color(pine ? '#2f5e3a' : '#5a8a3a').offsetHSL((rnd() - 0.5) * 0.04, 0, (rnd() - 0.5) * 0.12);
				const m = new THREE.Matrix4().compose(new THREE.Vector3(x, ground(x, z) - hgt * 0.04, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28), new THREE.Vector3(hgt, hgt * (0.9 + rnd() * 0.3), hgt));
				(pine ? pines : leaves).push({ m, c });
			}
		}
		return { pines, leaves };
	});
	let pineMesh = $state.raw<THREE.InstancedMesh>();
	let leafMesh = $state.raw<THREE.InstancedMesh>();
	$effect(() => {
		for (const [mesh, list] of [
			[pineMesh, grove.pines],
			[leafMesh, grove.leaves]
		] as const) {
			if (!mesh) continue;
			mesh.count = list.length;
			list.forEach((o, i) => {
				mesh.setMatrixAt(i, o.m);
				mesh.setColorAt(i, o.c);
			});
			mesh.instanceMatrix.needsUpdate = true;
			if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
		}
		invalidate();
	});

	onDestroy(() => {
		quayGeo.dispose();
		sailGeo.dispose();
		ringGeo.dispose();
		bodyMat.dispose();
		goldMat.dispose();
		sailMats.forEach((m) => m.dispose());
		hallGeo.dispose();
		fireGeo.dispose();
		fireMat.dispose();
		glowTex?.dispose();
		glowGeo.dispose();
		glowMats.forEach((m) => m.dispose());
		for (const f of features.values()) [f.rock, f.metal, f.soft].forEach((g) => g?.dispose());
		rockMat.dispose();
		metalMat.dispose();
		softMat.dispose();
		sparkMat.dispose();
		env?.dispose();
		hoverRing.dispose();
		hoverMats.forEach((m) => m.dispose());
		hoverGlows.forEach((m) => m.dispose());
		trees.pine.dispose();
		trees.leaf.dispose();
		pineMat.dispose();
		leafMat.dispose();
	});

	const PORT_SCALE = { 1: 1.15, 2: 0.85, 3: 0.65 } as const;
	const seed = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) / 997;
	/* the map's shared beat: gold glitters, the workshop's fire flickers; a hovered sign eases up and its ring fades in */
	let t = $state(0);
	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	const hv = new Map<string, number>();
	let hvTick = $state(0);
	const lifted = (key: string) => hv.get(key) ?? 0;
	useTask(
		() => {
			let moving = false;
			for (const h of hubs) moving = ease(`hub:${h.id}`) || moving;
			for (const c of crafts) moving = ease(`craft:${c.id}`) || moving;
			for (const p of ports) moving = ease(`port:${p.id}`) || moving;
			if (moving) {
				hvTick++;
				invalidate();
			}
			if (still || document.hidden || !(hubs.length || crafts.length) || !beat()) return;
			t = performance.now() / 1000;
			invalidate();
		},
		{ autoInvalidate: false }
	);
	function ease(key: string): boolean {
		const to = hover === key ? 1 : 0;
		const at = hv.get(key) ?? 0;
		if (Math.abs(to - at) < 0.01) {
			if (at !== to) hv.set(key, to);
			hoverMat(key).opacity = 0.9 * to;
			hoverGlow(key).opacity = 0.8 * to;
			return false;
		}
		const next = at + (to - at) * 0.3;
		hv.set(key, next);
		hoverMat(key).opacity = 0.9 * next;
		hoverGlow(key).opacity = 0.8 * next;
		return true;
	}
	$effect(() => {
		void hubs;
		void ports;
		void size;
		invalidate();
	});
</script>

{#each hubs as h (h.id)}
	{@const f = featureOf(h.kind)}
	{@const up = (void hvTick, lifted(`hub:${h.id}`))}
	{@const k = size * (h.signature ? 0.7 : 0.55) * (1 + 0.16 * up)}
	<T.Group position={h.at} scale={k} rotation.y={(seed(h.id) - 0.5) * 2.4}>
		{#if up > 0.01}
			<T.Mesh geometry={hoverRing} material={hoverMat(`hub:${h.id}`)} position.y={0.05} scale={1.9} renderOrder={9} />
			<T.Mesh geometry={glowGeo} material={hoverGlow(`hub:${h.id}`)} position.y={0.04} scale={4} renderOrder={5} />
		{/if}
		{#if f.rock}<T.Mesh geometry={f.rock} material={rockMat} renderOrder={5} />{/if}
		{#if f.metal}<T.Mesh geometry={f.metal} material={metalMat} renderOrder={5} />{/if}
		{#if f.soft}<T.Mesh geometry={f.soft} material={softMat} renderOrder={5} />{/if}
		{#each f.sparks as p, i (i)}
			{@const tw = 0.55 + 0.45 * Math.sin(t * 3.2 + i * 1.7 + seed(h.id) * 9)}
			<T.Sprite position={p} material={sparkMat} scale={0.22 * tw} renderOrder={6} />
		{/each}
	</T.Group>
{/each}
{#if grove.pines.length}
	<T.InstancedMesh bind:ref={pineMesh} args={[trees.pine, pineMat, Math.max(1, grove.pines.length)]} frustumCulled={false} renderOrder={5} />
{/if}
{#if grove.leaves.length}
	<T.InstancedMesh bind:ref={leafMesh} args={[trees.leaf, leafMat, Math.max(1, grove.leaves.length)]} frustumCulled={false} renderOrder={5} />
{/if}
{#each crafts as c (c.id)}
	{@const ph = seed(c.id) * Math.PI * 2}
	{@const up = (void hvTick, lifted(`craft:${c.id}`))}
	<T.Group position={c.at} scale={size * 0.95 * (1 + 0.14 * up)} rotation.y={(seed(c.id) - 0.5) * 0.8}>
		{#if up > 0.01}
			<T.Mesh geometry={hoverRing} material={hoverMat(`craft:${c.id}`)} position.y={0.05} scale={1.5} renderOrder={9} />
		{/if}
		<T.Mesh geometry={glowGeo} material={glowMat(c.color, 0.7)} position.y={0.03} scale={2.4} renderOrder={5} />
		<T.Mesh geometry={hallGeo} material={bodyMat} renderOrder={5} />
		<T.Mesh geometry={fireGeo} material={fireMat} scale={1 + Math.sin(t * 5 + ph) * 0.2} renderOrder={5} />
	</T.Group>
{/each}
{#each ports as p (p.id)}
	{@const up = (void hvTick, lifted(`port:${p.id}`))}
	{@const s = size * PORT_SCALE[p.rank] * (1 + 0.14 * up)}
	<T.Group position={p.at} scale={s} rotation.y={(seed(p.id) - 0.5) * 1.2}>
		{#if up > 0.01}
			<T.Mesh geometry={hoverRing} material={hoverMat(`port:${p.id}`)} position.y={0.06} scale={1.5} renderOrder={9} />
		{/if}
		<!-- a white glow on the water, so a harbour shows from far off -->
		<T.Mesh geometry={glowGeo} material={glowMat('#ffffff', p.rank === 1 ? 0.95 : 0.75)} position.y={0.02} scale={p.rank === 1 ? 3.6 : 3} renderOrder={5} />
		<T.Mesh geometry={quayGeo} material={bodyMat} renderOrder={5} />
		<T.Mesh geometry={sailGeo} material={sailMat(p.color)} renderOrder={5} />
		{#if p.rank === 1}
			<T.Mesh geometry={ringGeo} material={goldMat} renderOrder={5} />
		{/if}
	</T.Group>
{/each}
