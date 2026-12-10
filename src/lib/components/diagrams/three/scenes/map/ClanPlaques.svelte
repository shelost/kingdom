<script lang="ts">
	/**
	 * The great clans' seats in 3D: each a lacquered plaque, its name in its own characters written down
	 * in gold, floating over the seat and turning to face the reader, with a thread of light to the ground
	 * and a soft shadow under it. A seal hung in the air, not a label stuck on the glass.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import * as THREE from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';

	let {
		plaques,
		size,
		hover = null
	}: {
		plaques: { key: string; at: Vec3; hanja: string; color: string; title: string }[];
		/** World height of a one-character plaque. */
		size: number;
		/** The map's hovered key; a plaque with `clan:<key>` swells and lifts. */
		hover?: string | null;
	} = $props();

	const { invalidate, camera } = useThrelte();

	/** The plaque's face: black lacquer, a gold rim, the characters top to bottom. */
	const faces = new Map<string, THREE.CanvasTexture>();
	function face(hanja: string, color: string): THREE.CanvasTexture {
		const key = `${hanja}|${color}`;
		let t = faces.get(key);
		if (t) return t;
		const n = [...hanja].length;
		const c = document.createElement('canvas');
		c.width = 128;
		c.height = 128 * n + 24;
		const g = c.getContext('2d')!;
		g.fillStyle = '#1a120c';
		g.fillRect(0, 0, c.width, c.height);
		g.strokeStyle = '#e2b54a';
		g.lineWidth = 8;
		g.strokeRect(6, 6, c.width - 12, c.height - 12);
		g.fillStyle = color;
		g.fillRect(14, 14, 6, c.height - 28);
		g.fillStyle = '#f2c14e';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.font = `700 92px 'LXGW WenKai TC', 'Noto Serif KR', serif`;
		[...hanja].forEach((ch, i) => g.fillText(ch, 66, 12 + 64 + i * 128));
		t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = 4;
		faces.set(key, t);
		return t;
	}
	/* transparent on purpose: the close relief is a see-through sheet drawn without a depth test, so an opaque plaque (drawn first) was painted over and vanished (Heewon, 2026-12-10: where did the clan badges go) */
	const rimMat = new THREE.MeshStandardMaterial({ color: '#b8892e', roughness: 0.45, metalness: 0.6, transparent: true });
	const mats = new Map<string, THREE.MeshStandardMaterial>();
	const faceMat = (hanja: string, color: string) => {
		const key = `${hanja}|${color}`;
		let m = mats.get(key);
		if (!m) {
			m = new THREE.MeshStandardMaterial({ map: face(hanja, color), roughness: 0.5, metalness: 0.1, transparent: true });
			mats.set(key, m);
		}
		return m;
	};
	const boxGeo = new THREE.BoxGeometry(1, 1, 0.14);
	const threadGeo = new THREE.CylinderGeometry(0.015, 0.015, 1, 6).translate(0, 0.5, 0);
	const threadMat = new THREE.MeshBasicMaterial({ color: '#f2c14e', transparent: true, opacity: 0.55, toneMapped: false });
	const shadowGeo = new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2);
	const shadowMat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false });

	let t = $state(0);
	let yaw = $state(0);
	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		() => {
			if (!plaques.length || document.hidden) return;
			const cam = camera.current;
			const p = plaques[0].at;
			const y = Math.atan2(cam.position.x - p[0], cam.position.z - p[2]);
			const moved = Math.abs(y - yaw) > 0.002;
			if (moved) yaw = y;
			if (!still && beat()) t = performance.now() / 1000;
			if (moved || (!still && beat())) invalidate();
		},
		{ autoInvalidate: false }
	);

	onDestroy(() => {
		faces.forEach((x) => x.dispose());
		mats.forEach((x) => x.dispose());
		rimMat.dispose();
		boxGeo.dispose();
		threadGeo.dispose();
		threadMat.dispose();
		shadowGeo.dispose();
		shadowMat.dispose();
	});
	const seed = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) / 997;
</script>

{#each plaques as p (p.key)}
	{@const n = [...p.hanja].length}
	{@const hot = hover === `clan:${p.key}`}
	{@const h = size * (n + 0.2) * (hot ? 1.18 : 1)}
	{@const w = size * 0.95 * (hot ? 1.18 : 1)}
	{@const lift = size * 2.2 + Math.sin(t * 1.2 + seed(p.key) * 6.28) * size * 0.18}
	<T.Mesh geometry={shadowGeo} material={shadowMat} position={[p.at[0], p.at[1] + size * 0.02, p.at[2]]} scale={w * 1.4} renderOrder={4} />
	<T.Mesh geometry={threadGeo} material={threadMat} position={p.at} scale={[size, lift, size]} renderOrder={4} />
	<T.Group position={[p.at[0], p.at[1] + lift + h / 2, p.at[2]]} rotation.y={yaw}>
		<T.Mesh
			geometry={boxGeo}
			material={[rimMat, rimMat, rimMat, rimMat, faceMat(p.hanja, p.color), faceMat(p.hanja, p.color)]}
			scale={[w, h, size]}
			renderOrder={6}
		/>
	</T.Group>
{/each}
