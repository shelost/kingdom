<script lang="ts">
	/**
	 * The lights of the 3D cosmos: the sun and the moon, both over 이승 (Haemosu rides
	 * the sun); the two star palaces, Sobyul's at the top of the orange beam out of
	 * Tamla and Daebyul's at the top of its mirror in 저승, each a small hall on a round
	 * terrace on a bed of cloud (Daebyul's in black and blue, on dark cloud); and the
	 * great arc of pale blue light from Mount Taebek in 이승 to its mirror in 저승, with
	 * Hanul on top of it: the road the gods take down to the earth, as Hwanung did.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import * as THREE from 'three';
	import { getKit, type Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';
	import { puff } from './cloudPuff';
	import { glowMaterial } from './glowMaterial';

	let {
		sun,
		moon,
		radius,
		palaces = [],
		arcs = [],
		opacity = 1
	}: {
		/** Centre of the sun, in world units. */
		sun: Vec3;
		/** Centre of the moon. */
		moon: Vec3;
		/** World radius of each. */
		radius: number;
		/** Where each star palace's terrace sits, and how wide it is; `dark` is Daebyul's. */
		palaces?: { at: Vec3; size: number; key: string; dark?: boolean }[];
		/** Arcs of light over the earth: where each starts and ends, and the point its middle passes through. */
		arcs?: { from: Vec3; to: Vec3; via: Vec3; width: number }[];
		/** 0 hides them. */
		opacity?: number;
	} = $props();

	const { invalidate } = useThrelte();
	const kit = getKit();

	function glowTexture(inner: string, outer: string): THREE.CanvasTexture {
		const c = document.createElement('canvas');
		c.width = c.height = 256;
		const g = c.getContext('2d')!;
		const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
		grad.addColorStop(0, inner);
		grad.addColorStop(0.3, outer);
		grad.addColorStop(1, 'rgba(0,0,0,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, 256, 256);
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	}

	/** Long and short rays turning round the sun. */
	function raysTexture(): THREE.CanvasTexture {
		const c = document.createElement('canvas');
		c.width = c.height = 512;
		const g = c.getContext('2d')!;
		g.translate(256, 256);
		for (let i = 0; i < 36; i++) {
			g.rotate((Math.PI * 2) / 36);
			const len = i % 3 === 0 ? 250 : i % 3 === 1 ? 190 : 150;
			const grad = g.createLinearGradient(0, 0, len, 0);
			grad.addColorStop(0.3, 'rgba(255,230,150,0.85)');
			grad.addColorStop(1, 'rgba(255,200,80,0)');
			g.fillStyle = grad;
			g.beginPath();
			g.moveTo(70, -7);
			g.lineTo(len, 0);
			g.lineTo(70, 7);
			g.fill();
		}
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	}

	const sunGlow = glowTexture('rgba(255,244,200,1)', 'rgba(255,190,60,0.55)');
	const moonGlow = glowTexture('rgba(235,242,255,0.9)', 'rgba(150,175,230,0.35)');
	const rays = raysTexture();
	const clouds = [puff(5), puff(13), puff(19)];

	/** The moon's face: pale, with darker seas. */
	function moonFace(): THREE.CanvasTexture {
		const c = document.createElement('canvas');
		c.width = 256;
		c.height = 128;
		const g = c.getContext('2d')!;
		g.fillStyle = '#e9edf3';
		g.fillRect(0, 0, 256, 128);
		let s = 77;
		const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
		for (let i = 0; i < 26; i++) {
			const x = rnd() * 256;
			const y = 20 + rnd() * 88;
			const r = 4 + rnd() * 18;
			g.fillStyle = `rgba(140,150,170,${0.18 + rnd() * 0.25})`;
			g.beginPath();
			g.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2);
			g.fill();
		}
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	}
	const moonTex = moonFace();

	/* —— the star palace, made once and shared by both —— */
	const stone = new THREE.MeshStandardMaterial({ color: '#efe8d8', roughness: 0.8 });
	const step = new THREE.MeshStandardMaterial({ color: '#d9cdb4', roughness: 0.85 });
	const wall = new THREE.MeshStandardMaterial({ color: '#a8261c', roughness: 0.6 });
	const lattice = new THREE.MeshStandardMaterial({ color: '#f4e6c0', roughness: 0.7, emissive: '#ffcf70', emissiveIntensity: 0.35 });
	const tile = new THREE.MeshStandardMaterial({ color: '#2f3a3c', roughness: 0.7 });
	const gold = new THREE.MeshStandardMaterial({ color: '#d9a43a', metalness: 0.6, roughness: 0.35, emissive: '#5a3a08', emissiveIntensity: 0.4 });
	/* Daebyul's: black stone and black lacquer, lattice lit cold blue, silver for gold */
	const darkStone = new THREE.MeshStandardMaterial({ color: '#2a2c33', roughness: 0.75 });
	const darkStep = new THREE.MeshStandardMaterial({ color: '#1c1d22', roughness: 0.85 });
	const darkWall = new THREE.MeshStandardMaterial({ color: '#14151b', roughness: 0.55 });
	const darkLattice = new THREE.MeshStandardMaterial({ color: '#9fc0ff', roughness: 0.6, emissive: '#3d6cff', emissiveIntensity: 0.8 });
	const darkTile = new THREE.MeshStandardMaterial({ color: '#0d0e12', roughness: 0.6 });
	const silver = new THREE.MeshStandardMaterial({ color: '#b9c6e0', metalness: 0.7, roughness: 0.3, emissive: '#1d2f6a', emissiveIntensity: 0.5 });
	const mats = [stone, step, wall, lattice, tile, gold, darkStone, darkStep, darkWall, darkLattice, darkTile, silver];

	/** A hall one unit across on its terrace, the terrace's top at y = 0. */
	function palace(dark = false): THREE.Group {
		const [stone_, step_, wall_, lattice_, tile_, gold_] = dark
			? [darkStone, darkStep, darkWall, darkLattice, darkTile, silver]
			: [stone, step, wall, lattice, tile, gold];
		const g = new THREE.Group();
		const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
			const m = new THREE.Mesh(geo, mat);
			m.position.set(x, y, z);
			m.scale.set(sx, sy, sz);
			g.add(m);
			return m;
		};
		// two round terraces
		add(new THREE.CylinderGeometry(0.62, 0.58, 0.08, 40), step_, 0, -0.1, 0);
		add(new THREE.CylinderGeometry(0.52, 0.55, 0.06, 40), stone_, 0, -0.03, 0);
		// the hall: red walls, pale lattice doors on the front, gold-capped red pillars
		add(new THREE.BoxGeometry(0.46, 0.2, 0.28), wall_, 0, 0.1, -0.06);
		add(new THREE.BoxGeometry(0.34, 0.13, 0.01), lattice_, 0, 0.085, 0.085);
		const pillar = new THREE.CylinderGeometry(0.014, 0.016, 0.22, 10);
		for (const x of [-0.22, -0.11, 0, 0.11, 0.22]) add(pillar, wall_, x, 0.11, 0.1);
		// the roof: a wide hipped roof of dark tile, a second one above it, a gold finial
		const roof = new THREE.ConeGeometry(1, 1, 4, 1);
		add(roof, tile_, 0, 0.27, -0.04, 0.42, 0.14, 0.3).rotation.y = Math.PI / 4;
		add(new THREE.BoxGeometry(0.5, 0.02, 0.36), tile_, 0, 0.21, -0.04);
		add(roof, tile_, 0, 0.37, -0.04, 0.26, 0.11, 0.18).rotation.y = Math.PI / 4;
		add(new THREE.SphereGeometry(0.022, 12, 8), gold_, 0, 0.44, -0.04);
		// stairs down the front
		add(new THREE.BoxGeometry(0.16, 0.04, 0.1), step_, 0, -0.08, 0.56);
		g.traverse((o) => {
			o.raycast = () => {};
		});
		return g;
	}
	const palaceModel = palace();
	const palaceDark = palace(true);

	onDestroy(() => {
		[sunGlow, moonGlow, rays, moonTex, ...clouds].forEach((t) => t.dispose());
		mats.forEach((m) => m.dispose());
		palaceModel.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
		palaceDark.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
		arcGlow.dispose();
		arcCore.dispose();
		arcGeos.forEach((g) => g.dispose());
	});

	/* —— the arc between the two Taebeks: a slim core and a wide soft glow, each a tube along a bowed curve —— */
	const arcCore = glowMaterial({ color: '#7cc4ff', opacity: 0.6, power: 1.2, along: 'x', head: 0.03, tail: 0.03 });
	const arcGlow = glowMaterial({ color: '#cfeaff', opacity: 0.3, power: 2.4, along: 'x', head: 0.05, tail: 0.05 });
	let arcGeos: THREE.TubeGeometry[] = [];
	const arcTubes = $derived.by(() => {
		const out = arcs.map((a) => {
			const from = new THREE.Vector3(...a.from);
			const to = new THREE.Vector3(...a.to);
			/*
			 * An arch, not a parabola: across the ground it runs from `from` to `to` by way of `via`, and its height
			 * rises like half an ellipse, steep off the ground at both ends and level at the top, where it passes
			 * through `via`. A shallow parabola over so wide a span reads as a flat line.
			 */
			const mid = new THREE.Vector3(...a.via);
			const pts: THREE.Vector3[] = [];
			for (let i = 0; i <= 96; i++) {
				const u = i / 96;
				// across the ground: the quadratic through from, via and to at u = 0, ½ and 1
				const p = from.clone().multiplyScalar(2 * (1 - u) * (0.5 - u)).add(mid.clone().multiplyScalar(4 * u * (1 - u))).add(to.clone().multiplyScalar(2 * u * (u - 0.5)));
				const floor = from.y + (to.y - from.y) * u;
				const top = mid.y - (from.y + to.y) / 2;
				p.y = floor + top * Math.pow(Math.max(0, 1 - (2 * u - 1) ** 2), 0.6);
				pts.push(p);
			}
			const curve = new THREE.CatmullRomCurve3(pts);
			return { core: new THREE.TubeGeometry(curve, 128, a.width * 0.35, 10, false), glow: new THREE.TubeGeometry(curve, 128, a.width, 12, false) };
		});
		return out;
	});
	$effect(() => {
		const made = arcTubes.flatMap((t) => [t.core, t.glow]);
		const old = arcGeos;
		arcGeos = made;
		old.forEach((g) => g.dispose());
	});
	$effect(() => {
		arcCore.uniforms.opacity.value = 0.6 * opacity;
		arcGlow.uniforms.opacity.value = 0.3 * opacity;
		invalidate();
	});

	/** The cloud bed under a terrace: a ring of puffs, a little uneven. Daebyul's is storm-dark. */
	const bed = Array.from({ length: 9 }, (_, i) => {
		const a = (i / 9) * Math.PI * 2 + 0.3;
		const d = i % 2 ? 0.55 : 0.4;
		return { x: Math.cos(a) * d, z: Math.sin(a) * d, y: -0.16 - (i % 3) * 0.03, w: 0.75 + (i % 3) * 0.15, tex: i % clouds.length };
	});

	/** The sun's rays turn; the light breathes. */
	let spin = $state(0);
	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		(delta) => {
			if (still || document.hidden || opacity <= 0.01 || kit.instant) return;
			spin += Math.min(delta, 0.1) * 0.05;
			if (!beat()) return;
			invalidate();
		},
		{ autoInvalidate: false }
	);
</script>

{#if opacity > 0.01}
	<!-- the sun -->
	<T.Group position={sun}>
		<T.Mesh renderOrder={6}>
			<T.SphereGeometry args={[radius, 40, 24]} />
			<T.MeshBasicMaterial color="#ffd257" transparent opacity={opacity} toneMapped={false} />
		</T.Mesh>
		<T.Sprite scale={[radius * 3.6, radius * 3.6, 1]} renderOrder={5}>
			<T.SpriteMaterial map={sunGlow} transparent opacity={opacity * 0.9} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
		</T.Sprite>
		<T.Sprite scale={[radius * 5.2, radius * 5.2, 1]} renderOrder={5}>
			<T.SpriteMaterial map={rays} rotation={spin} transparent opacity={opacity * 0.6} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
		</T.Sprite>
		<T.PointLight color="#ffcf7a" intensity={30 * opacity} distance={radius * 40} decay={2} />
	</T.Group>

	<!-- the moon -->
	<T.Group position={moon}>
		<T.Mesh renderOrder={6} rotation.y={-0.6}>
			<T.SphereGeometry args={[radius * 0.82, 40, 24]} />
			<T.MeshStandardMaterial map={moonTex} emissive="#9fb2d8" emissiveIntensity={0.55} roughness={1} transparent opacity={opacity} />
		</T.Mesh>
		<T.Sprite scale={[radius * 3, radius * 3, 1]} renderOrder={5}>
			<T.SpriteMaterial map={moonGlow} transparent opacity={opacity * 0.75} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
		</T.Sprite>
		<T.PointLight color="#b8c8ff" intensity={14 * opacity} distance={radius * 34} decay={2} />
	</T.Group>

	<!-- the star palaces, on their beds of cloud at the tops of the beams -->
	{#each palaces as p (p.key)}
		<T.Group position={p.at} scale={p.size}>
			<T is={p.dark ? palaceDark : palaceModel} />
			{#each bed as c, j (j)}
				<T.Sprite position={[c.x, c.y, c.z]} scale={[c.w, c.w * 0.5, 1]} renderOrder={6}>
					<T.SpriteMaterial map={clouds[c.tex]} color={p.dark ? '#4a4f5e' : '#ffffff'} transparent opacity={opacity * 0.92} depthWrite={false} toneMapped={false} />
				</T.Sprite>
			{/each}
			<!-- a light's reach is in world units: the group's scale does not carry to it -->
			<T.PointLight color={p.dark ? '#6f95ff' : '#ffb45a'} intensity={6 * opacity} distance={p.size * 3} decay={2} position={[0, 0.3, 0.4]} />
		</T.Group>
	{/each}

	<!-- the arc from Taebek to Taebek, under Hanul -->
	{#each arcTubes as t, i (i)}
		<T.Mesh geometry={t.glow} material={arcGlow} renderOrder={4} />
		<T.Mesh geometry={t.core} material={arcCore} renderOrder={5} />
	{/each}
{/if}
