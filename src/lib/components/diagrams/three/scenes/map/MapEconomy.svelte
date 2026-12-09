<script lang="ts">
	/**
	 * The Economic layer's signs in 3D. Each resource hub is a small hex tile in its resource's colour
	 * with a model on it: a stack of iron ingots, a Silla gold crown, a log pile, haystacks, a horse,
	 * bolts of hemp cloth, a climbing kiln with its jars. Each port is a stone quay with a ship at it,
	 * its sail in the colour of the realm that keeps it; the great harbours stand larger, on a gold ring.
	 *
	 * Signs, like the forts and the gods: far larger than any real works, shrinking on the ground as the
	 * view comes in. One shared geometry per kind, a handful of meshes in all.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { ambientBeat } from './ambient';
	import { onDestroy } from 'svelte';
	import * as THREE from 'three';
	import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
	import type { Vec3 } from '../../kit.svelte';
	import { RESOURCE, type ResourceKind } from '$lib/economy';

	let {
		hubs,
		ports,
		crafts = [],
		size
	}: {
		/** `signature`: the realm's own resource, larger and gold-rimmed. */
		hubs: { id: string; kind: ResourceKind; at: Vec3; signature?: boolean }[];
		ports: { id: string; at: Vec3; rank: 1 | 2 | 3; color: string }[];
		/** Crafting hubs: a workshop hall with its furnace lit, in the realm's colour. */
		crafts?: { id: string; at: Vec3; color: string }[];
		/** World radius of a hub's tile; a great port's quay is a little larger. */
		size: number;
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
	/** A log or a bolt lying down along x. */
	const lying = (r: number, len: number, x: number, y: number, z: number, ry = 0) => {
		const g = new THREE.CylinderGeometry(r, r, len, 10);
		g.rotateZ(Math.PI / 2);
		if (ry) g.rotateY(ry);
		g.translate(x, y, z);
		return g;
	};
	const ball = (r: number, x: number, y: number, z: number, sy = 1) => {
		const g = new THREE.SphereGeometry(r, 10, 8);
		g.scale(1, sy, 1);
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

	/** The hex tile under every hub, in its resource's colour with a darker rim. Its top is at y = 0.12. */
	function tile(color: string): THREE.BufferGeometry[] {
		return [paint(cyl(1.06, 1.1, 0.08, 0, 0.04, 0, 6), mix(color, '#1b160f', 0.55)), paint(cyl(1, 1, 0.06, 0, 0.09, 0, 6), mix(color, '#f6efe0', 0.35))];
	}
	const T0 = 0.12;

	const MODELS: Partial<Record<ResourceKind, () => THREE.BufferGeometry[]>> & Record<'iron' | 'gold' | 'timber' | 'grain' | 'horse' | 'hemp' | 'clay', () => THREE.BufferGeometry[]> = {
		/* three courses of iron ingots (cheoljeong), crossed, beside a squat furnace */
		iron: () => {
			const bar = '#5d666f';
			const hi = '#8a949e';
			const out: THREE.BufferGeometry[] = [];
			for (let k = 0; k < 3; k++) {
				const ry = k % 2 ? Math.PI / 2 : 0;
				for (const o of [-0.13, 0.13]) {
					const [x, z] = ry ? [o, 0] : [0, o];
					out.push(paint(box(0.62, 0.09, 0.2, x - 0.18, T0 + 0.05 + k * 0.1, z, ry), k === 2 ? hi : bar));
				}
			}
			out.push(paint(cyl(0.16, 0.22, 0.5, 0.42, T0 + 0.25, -0.1, 8), '#6e4a34'));
			out.push(paint(cyl(0.1, 0.1, 0.06, 0.42, T0 + 0.52, -0.1, 8), '#e8742c'));
			return out;
		},
		/* a Silla gold crown: the band, three tree-shaped uprights and two antlers, jade commas hanging */
		gold: () => {
			const gold = '#e6b93a';
			const out: THREE.BufferGeometry[] = [];
			const band = new THREE.CylinderGeometry(0.34, 0.34, 0.12, 20, 1, true);
			band.translate(0, T0 + 0.1, 0);
			out.push(paint(band, gold));
			for (let k = 0; k < 3; k++) {
				const a = (k / 3) * Math.PI * 2 + Math.PI / 2;
				const [x, z] = [Math.cos(a) * 0.34, Math.sin(a) * 0.34];
				out.push(paint(box(0.05, 0.5, 0.02, x, T0 + 0.4, z, -a), gold));
				for (const h of [0.3, 0.42, 0.54]) out.push(paint(box(0.18, 0.035, 0.02, x, T0 + h, z, -a), gold));
			}
			for (const a of [Math.PI / 6, (5 * Math.PI) / 6]) {
				const [x, z] = [Math.cos(a + Math.PI) * 0.34, Math.sin(a + Math.PI) * 0.34];
				out.push(paint(box(0.04, 0.4, 0.02, x, T0 + 0.34, z, -a, 0.25), gold));
			}
			for (let k = 0; k < 6; k++) {
				const a = (k / 6) * Math.PI * 2;
				out.push(paint(ball(0.04, Math.cos(a) * 0.36, T0 + 0.02, Math.sin(a) * 0.36), '#3e9a6a'));
			}
			return out;
		},
		/* a pile of logs and a pine behind it */
		timber: () => {
			const bark = '#7a5232';
			const out: THREE.BufferGeometry[] = [];
			for (const [z, y] of [
				[-0.12, 0.11],
				[0.12, 0.11],
				[0, 0.3]
			])
				out.push(paint(lying(0.11, 0.8, -0.05, T0 + y, z), bark));
			for (const [z, y] of [
				[-0.12, 0.11],
				[0.12, 0.11],
				[0, 0.3]
			])
				out.push(paint(lying(0.085, 0.02, 0.36, T0 + y, z), '#d8b384'));
			out.push(paint(cyl(0.04, 0.04, 0.2, -0.45, T0 + 0.1, -0.4, 6), '#5a3c22'));
			out.push(paint(cyl(0, 0.26, 0.6, -0.45, T0 + 0.48, -0.4, 7), '#2f5e3a'));
			return out;
		},
		/* two haystacks of rice straw on the field */
		grain: () => {
			const straw = '#d9b648';
			const out: THREE.BufferGeometry[] = [];
			for (const [x, z, s] of [
				[-0.22, 0.05, 1],
				[0.3, -0.15, 0.75]
			]) {
				out.push(paint(cyl(0.26 * s, 0.3 * s, 0.32 * s, x, T0 + 0.16 * s, z, 10), straw));
				out.push(paint(cyl(0, 0.3 * s, 0.34 * s, x, T0 + 0.49 * s, z, 10), mix(straw, '#a8812c', 0.3)));
			}
			for (let k = 0; k < 5; k++) out.push(paint(box(0.05, 0.2, 0.05, -0.45 + k * 0.22, T0 + 0.1, 0.5), '#b89a3e'));
			return out;
		},
		/* a horse, low and stocky like the steppe and island breeds */
		horse: () => {
			const coat = '#8a5a3c';
			const dark = '#3a261a';
			const out: THREE.BufferGeometry[] = [];
			const y = T0 + 0.3;
			out.push(paint(box(0.6, 0.24, 0.22, 0, y + 0.06, 0), coat));
			for (const [x, z] of [
				[-0.22, -0.08],
				[-0.22, 0.08],
				[0.22, -0.08],
				[0.22, 0.08]
			])
				out.push(paint(box(0.07, 0.3, 0.07, x, T0 + 0.15, z), coat));
			out.push(paint(box(0.14, 0.32, 0.14, 0.32, y + 0.24, 0, 0, -0.55), coat));
			out.push(paint(box(0.26, 0.12, 0.12, 0.46, y + 0.38, 0, 0, -0.2), coat));
			out.push(paint(box(0.16, 0.06, 0.05, 0.28, y + 0.36, 0, 0, -0.55), dark));
			out.push(paint(box(0.06, 0.28, 0.06, -0.34, y + 0.0, 0, 0, 0.35), dark));
			return out;
		},
		/* bolts of hemp cloth and a sheaf of hemp stalks */
		hemp: () => {
			const cloth = '#e6dcc2';
			const out: THREE.BufferGeometry[] = [];
			out.push(paint(cyl(0.14, 0.14, 0.5, -0.25, T0 + 0.25, -0.05, 12), cloth));
			out.push(paint(cyl(0.14, 0.14, 0.42, 0.05, T0 + 0.21, -0.2, 12), mix(cloth, '#c8b890', 0.4)));
			out.push(paint(lying(0.13, 0.55, 0.05, T0 + 0.13, 0.25), cloth));
			for (let k = 0; k < 7; k++) {
				const a = (k / 7) * Math.PI * 2;
				out.push(paint(cyl(0.02, 0.02, 0.7, 0.42 + Math.cos(a) * 0.06, T0 + 0.35, -0.1 + Math.sin(a) * 0.06, 5), '#6f9a44'));
			}
			out.push(paint(cyl(0.1, 0.1, 0.06, 0.42, T0 + 0.3, -0.1, 8), '#c9a76a'));
			return out;
		},
		/* a climbing kiln (deungyo) up a slope, its chimney, and grey stoneware jars */
		clay: () => {
			const brick = '#a5583a';
			const ware = '#8d9298';
			const out: THREE.BufferGeometry[] = [];
			const kiln = new THREE.CylinderGeometry(0.2, 0.2, 0.9, 12, 1, false, 0, Math.PI);
			kiln.rotateZ(Math.PI / 2);
			kiln.rotateX(-Math.PI / 2);
			kiln.rotateZ(0.32);
			kiln.translate(-0.1, T0 + 0.12, -0.15);
			out.push(paint(kiln, brick));
			out.push(paint(box(0.12, 0.3, 0.12, 0.36, T0 + 0.4, -0.15), mix(brick, '#3a2418', 0.3)));
			for (const [x, z, s] of [
				[-0.3, 0.35, 1],
				[0.05, 0.42, 0.8],
				[0.35, 0.3, 0.9]
			]) {
				out.push(paint(ball(0.15 * s, x, T0 + 0.15 * s, z, 1.15), ware));
				out.push(paint(cyl(0.06 * s, 0.08 * s, 0.1 * s, x, T0 + 0.33 * s, z, 8), ware));
			}
			return out;
		}
	};

	Object.assign(MODELS, {
		/* copper ingots, oxhide-shaped, and a pale bar of tin */
		bronze: () => {
			const out: THREE.BufferGeometry[] = [];
			for (let k = 0; k < 3; k++) out.push(paint(box(0.5, 0.08, 0.3, -0.12, T0 + 0.05 + k * 0.09, 0, k * 0.4), k === 2 ? '#e0a05a' : '#b8703a'));
			out.push(paint(box(0.4, 0.1, 0.12, 0.35, T0 + 0.06, 0.3, 0.3), '#c4c8cc'));
			out.push(paint(ball(0.12, 0.38, T0 + 0.12, -0.25), '#3f8a6e'));
			return out;
		},
		/* a stack of pelts, the top one with its tail */
		fur: () => {
			const out: THREE.BufferGeometry[] = [];
			const tones = ['#5a3c28', '#7a5236', '#3e2a1c', '#a0703c'];
			for (let k = 0; k < 4; k++) out.push(paint(ball(0.4, 0, T0 + 0.04 + k * 0.07, 0, 0.14).scale(1, 1, 0.6).rotateY(k * 0.5), tones[k]));
			out.push(paint(ball(0.08, 0.42, T0 + 0.3, 0.05, 1).scale(2.2, 1, 1), '#2e2018'));
			return out;
		},
		/* dressed granite blocks and a split boulder */
		stone: () => {
			const g = '#b9bec4';
			const out: THREE.BufferGeometry[] = [];
			out.push(paint(box(0.5, 0.22, 0.3, -0.15, T0 + 0.11, 0.1), g));
			out.push(paint(box(0.4, 0.2, 0.28, -0.1, T0 + 0.32, 0.05, 0.25), mix(g, '#ffffff', 0.25)));
			out.push(paint(box(0.3, 0.18, 0.26, 0.38, T0 + 0.09, -0.2, 0.6), mix(g, '#6a6e74', 0.3)));
			out.push(paint(ball(0.2, 0.3, T0 + 0.18, 0.3, 0.8), '#8e939a'));
			return out;
		},
		/* a basket heaped with mandarins */
		citrus: () => {
			const out: THREE.BufferGeometry[] = [];
			out.push(paint(cyl(0.42, 0.32, 0.22, 0, T0 + 0.11, 0, 14), '#a8814a'));
			for (const [x, z, y] of [[0, 0, 0.32], [0.18, 0.1, 0.28], [-0.18, 0.08, 0.28], [0.05, -0.2, 0.28], [-0.1, 0.22, 0.27], [0.2, -0.12, 0.26]])
				out.push(paint(ball(0.13, x, T0 + y, z), '#f08a1c'));
			out.push(paint(box(0.16, 0.02, 0.08, 0.05, T0 + 0.46, 0, 0.4), '#3f8a3a'));
			return out;
		}
	});
	const KINDS = Object.keys(MODELS) as ResourceKind[];
	/* the tile stays on the ground; the model above it is a living icon, floating, bobbing and turning */
	const tileGeo = Object.fromEntries(KINDS.map((k) => [k, merged(tile(RESOURCE[k].color))])) as Record<ResourceKind, THREE.BufferGeometry>;
	const modelGeo = Object.fromEntries(KINDS.map((k) => [k, merged(MODELS[k]!()).translate(0, -T0, 0)])) as Record<ResourceKind, THREE.BufferGeometry>;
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
	const fireMat = new THREE.MeshBasicMaterial({ color: '#ffb347', toneMapped: false });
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
	/** The stalk a floating hex stands on, from the ground up to its tile. */
	const stemGeo = new THREE.CylinderGeometry(0.035, 0.06, 1, 6).translate(0, 0.5, 0);
	const stemMats = new Map<string, THREE.MeshBasicMaterial>();
	const stemMat = (hex: string) => {
		let m = stemMats.get(hex);
		if (!m) {
			m = new THREE.MeshBasicMaterial({ color: mix(hex, '#ffffff', 0.3), transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false });
			stemMats.set(hex, m);
		}
		return m;
	};
	/** A signature resource's gold rim round its tile. */
	const rimGeo = new THREE.TorusGeometry(1.12, 0.06, 6, 6).rotateX(Math.PI / 2).rotateY(Math.PI / 6).translate(0, 0.08, 0);
	/** A soft disc of the resource's colour under the floating model: its shadow and its glow. */
	const haloGeo = new THREE.CircleGeometry(0.8, 32).rotateX(-Math.PI / 2);
	const haloMats = new Map<string, THREE.MeshBasicMaterial>();
	const haloMat = (hex: string) => {
		let m = haloMats.get(hex);
		if (!m) {
			m = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false });
			haloMats.set(hex, m);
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
	/* the floating resource models, a little brighter than the ground's light so each reads clearly from far off */
	const iconMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05, color: new THREE.Color(1.3, 1.3, 1.3), transparent: true });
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
	onDestroy(() => {
		Object.values(tileGeo).forEach((g) => g.dispose());
		Object.values(modelGeo).forEach((g) => g.dispose());
		haloGeo.dispose();
		haloMats.forEach((m) => m.dispose());
		quayGeo.dispose();
		sailGeo.dispose();
		ringGeo.dispose();
		bodyMat.dispose();
		iconMat.dispose();
		goldMat.dispose();
		sailMats.forEach((m) => m.dispose());
		hallGeo.dispose();
		fireGeo.dispose();
		fireMat.dispose();
		glowTex?.dispose();
		glowGeo.dispose();
		glowMats.forEach((m) => m.dispose());
		stemGeo.dispose();
		stemMats.forEach((m) => m.dispose());
		rimGeo.dispose();
	});

	const PORT_SCALE = { 1: 1.15, 2: 0.85, 3: 0.65 } as const;
	const seed = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) / 997;
	/* the floating icons' clock, on the map's shared beat; still for a reader who asks for less motion */
	let t = $state(0);
	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		() => {
			if (still || document.hidden || !(hubs.length || crafts.length) || !beat()) return;
			t = performance.now() / 1000;
			invalidate();
		},
		{ autoInvalidate: false }
	);
	$effect(() => {
		void hubs;
		void ports;
		void size;
		invalidate();
	});
</script>

{#each hubs as h (h.id)}
	{@const ph = seed(h.id) * Math.PI * 2}
	{@const k = h.signature ? 1.6 : 1.3}
	{@const lift = 2.4 + Math.sin(t * 1.2 + ph) * 0.12}
	{@const color = RESOURCE[h.kind].color}
	<T.Group position={h.at} scale={size * k}>
		<!-- a glow on the ground and a stalk up to the floating tile, so the hex reads as standing over its place -->
		<T.Mesh geometry={glowGeo} material={glowMat(color, 0.9)} position.y={0.03} scale={2.6} renderOrder={5} />
		<T.Mesh geometry={stemGeo} material={stemMat(color)} scale.y={lift} renderOrder={5} />
		<T.Group position.y={lift} rotation.y={(seed(h.id) - 0.5) * 0.8}>
			<T.Mesh geometry={tileGeo[h.kind]} material={iconMat} renderOrder={5} />
			<T.Mesh geometry={glowGeo} material={glowMat(color, 0.55)} position.y={0.13} scale={2.3} renderOrder={5} />
			{#if h.signature}
				<T.Mesh geometry={rimGeo} material={goldMat} renderOrder={5} />
			{/if}
			<T.Mesh geometry={modelGeo[h.kind]} material={iconMat} position.y={0.14} rotation.y={t * 0.6 + ph} scale={1.6} renderOrder={5} />
		</T.Group>
	</T.Group>
{/each}
{#each crafts as c (c.id)}
	{@const ph = seed(c.id) * Math.PI * 2}
	<T.Group position={c.at} scale={size * 1.3} rotation.y={(seed(c.id) - 0.5) * 0.8}>
		<T.Mesh geometry={glowGeo} material={glowMat(c.color, 0.85)} position.y={0.03} scale={3} renderOrder={5} />
		<T.Mesh geometry={hallGeo} material={bodyMat} renderOrder={5} />
		<T.Mesh geometry={fireGeo} material={fireMat} scale={1 + Math.sin(t * 5 + ph) * 0.2} renderOrder={5} />
	</T.Group>
{/each}
{#each ports as p (p.id)}
	{@const s = size * PORT_SCALE[p.rank]}
	<T.Group position={p.at} scale={s} rotation.y={(seed(p.id) - 0.5) * 1.2}>
		<!-- a white glow on the water, so a harbour shows from far off -->
		<T.Mesh geometry={glowGeo} material={glowMat('#ffffff', p.rank === 1 ? 0.95 : 0.75)} position.y={0.02} scale={p.rank === 1 ? 3.6 : 3} renderOrder={5} />
		<T.Mesh geometry={quayGeo} material={bodyMat} renderOrder={5} />
		<T.Mesh geometry={sailGeo} material={sailMat(p.color)} renderOrder={5} />
		{#if p.rank === 1}
			<T.Mesh geometry={ringGeo} material={goldMat} renderOrder={5} />
		{/if}
	</T.Group>
{/each}
