<script lang="ts">
	/**
	 * 하늘 (Hanul): the fourth realm, above the other three. A loose round of
	 * cumulus, the same clouds that drift over the Land of the Living, floating not
	 * far over the Western Heavens, where 이승 and 저승 overlap. Sparse, so the
	 * realms below show through it. Heaven sits on white (the realm colour rule):
	 * the clouds stay white in the dark theme too, with a faint pale-gold light in
	 * the middle of the round. It is the seat above the three courts, not a peer
	 * country, so it carries one quiet name and no ruler.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import { AdditiveBlending, CanvasTexture, NormalBlending, SRGBColorSpace, type Group } from 'three';
	import { getKit, type Vec3 } from '../../kit.svelte';
	import KitLabel from '../../KitLabel.svelte';
	import { ambientBeat } from './ambient';
	import { puff } from './cloudPuff';
	import CosmosName from './CosmosName.svelte';

	let {
		at,
		radius,
		base,
		opacity = 1,
		light = true,
		ko = false,
		onopen = undefined
	}: {
		/** World x, z of the round's centre: the middle of the Western Heavens. */
		at: [number, number];
		/** World radius of the round. */
		radius: number;
		/** World height the clouds float at. */
		base: number;
		/** 0 hides it. */
		opacity?: number;
		light?: boolean;
		ko?: boolean;
		onopen?: () => void;
	} = $props();

	const { invalidate } = useThrelte();
	const kit = getKit();

	const textures = [puff(3), puff(9), puff(21), puff(27)];

	/** A soft round of light under the clouds, so the circle reads even where the clouds are thin. */
	function haloTexture(): CanvasTexture {
		const c = document.createElement('canvas');
		c.width = c.height = 256;
		const g = c.getContext('2d')!;
		const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
		grad.addColorStop(0, 'rgba(255,240,205,0.9)');
		grad.addColorStop(0.55, 'rgba(255,246,226,0.45)');
		grad.addColorStop(0.9, 'rgba(255,255,255,0.12)');
		grad.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, 256, 256);
		const t = new CanvasTexture(c);
		t.colorSpace = SRGBColorSpace;
		return t;
	}
	const halo = haloTexture();
	onDestroy(() => [halo, ...textures].forEach((t) => t.dispose()));

	/** Fixed per round: a ring of clouds on the rim and a few inside, at slightly different heights. */
	const clouds = (() => {
		let s = 4242;
		const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
		const out: { x: number; z: number; y: number; w: number; tex: number; flat?: number }[] = [];
		const ring = 18;
		for (let i = 0; i < ring; i++) {
			const a = (i / ring) * Math.PI * 2 + rnd() * 0.3;
			const d = 0.78 + rnd() * 0.2;
			out.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: rnd() * 0.08, w: 0.42 + rnd() * 0.22, tex: i % textures.length });
		}
		// a second, lower ring just inside the rim: the round reads as a bank, and the gods still stand clear in the middle
		const bank = 11;
		for (let i = 0; i < bank; i++) {
			const a = (i / bank) * Math.PI * 2 + 0.2 + rnd() * 0.3;
			const d = 0.58 + rnd() * 0.12;
			out.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: -0.05 + rnd() * 0.03, w: 0.3 + rnd() * 0.14, tex: (i + 1) % textures.length });
		}
		// the floor: puffs spread evenly over the round (a sunflower's spiral), low enough that the gods stand on them
		const floor = 26;
		for (let i = 0; i < floor; i++) {
			const a = i * 2.39996 + rnd() * 0.4;
			const d = 0.08 + Math.sqrt((i + 0.5) / floor) * 0.72;
			out.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: -0.11 + rnd() * 0.03, w: 0.32 + rnd() * 0.12, tex: (i + 3) % textures.length, flat: 0.36 });
		}
		for (let i = 0; i < 7; i++) {
			const a = rnd() * Math.PI * 2;
			const d = 0.15 + rnd() * 0.45;
			out.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: 0.04 + rnd() * 0.08, w: 0.34 + rnd() * 0.16, tex: (i + 2) % textures.length });
		}
		return out;
	})();

	/** The round turns slowly about its centre, a lap every several minutes. */
	let ring = $state.raw<Group>();
	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		(delta) => {
			if (!ring || still || document.hidden || opacity <= 0.01 || kit.instant) return;
			ring.rotation.y += Math.min(delta, 0.1) * 0.015;
			if (!beat()) return;
			invalidate();
		},
		{ autoInvalidate: false }
	);

	const labelAt = $derived<Vec3>([at[0], base + radius * 0.34, at[1] - radius * 0.06]);
</script>

{#if opacity > 0.01}
	<T.Group position={[at[0], base, at[1]]}>
		<T.Mesh rotation.x={-Math.PI / 2} position.y={-radius * 0.02} renderOrder={5}>
			<T.PlaneGeometry args={[radius * 2.1, radius * 2.1]} />
			<T.MeshBasicMaterial
				map={halo}
				transparent
				opacity={opacity * (light ? 0.35 : 0.22)}
				depthWrite={false}
				toneMapped={false}
				blending={light ? NormalBlending : AdditiveBlending}
			/>
		</T.Mesh>
		<T.Group bind:ref={ring}>
			{#each clouds as c, i (i)}
				<T.Sprite position={[c.x * radius, c.y * radius, c.z * radius]} scale={[c.w * radius, c.w * radius * (c.flat ?? 0.62), 1]} renderOrder={6}>
					<T.SpriteMaterial map={textures[c.tex]} color="#ffffff" transparent opacity={opacity * (light ? 0.9 : 0.78)} depthWrite={false} toneMapped={false} />
				</T.Sprite>
			{/each}
		</T.Group>
	</T.Group>
{/if}

<KitLabel at={labelAt} tone="note" size="lg" show={opacity > 0.5} moveDelay={0} onclick={onopen}>
	<CosmosName han="天" ko="하늘" en="Hanul" realm sky uiKo={ko} />
</KitLabel>
