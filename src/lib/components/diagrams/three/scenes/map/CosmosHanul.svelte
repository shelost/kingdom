<script lang="ts">
	/**
	 * 하늘 (Hanul): the fourth realm, above the other three. A round drum of cloud
	 * that floats over the Western Heavens, where 이승 and 저승 overlap. Heaven sits
	 * on white (the realm colour rule): a lit top, a soft cloud wall, billows on
	 * both rims turning slowly. It is the seat above the three courts, not a peer
	 * country, so it carries one quiet name and no ruler.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { ambientBeat } from './ambient';
	import { onDestroy } from 'svelte';
	import { CanvasTexture, DoubleSide, RepeatWrapping, SRGBColorSpace, type Group } from 'three';
	import { getKit, type Vec3 } from '../../kit.svelte';
	import KitLabel from '../../KitLabel.svelte';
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
		/** World x, z of the drum's axis: the middle of the Western Heavens. */
		at: [number, number];
		/** World radius of the drum. */
		radius: number;
		/** World height of the drum's underside. */
		base: number;
		/** 0 hides it. */
		opacity?: number;
		light?: boolean;
		ko?: boolean;
		onopen?: () => void;
	} = $props();

	const { invalidate } = useThrelte();
	const kit = getKit();

	const rnd = (seed: number) => {
		let s = seed * 9301 + 49297;
		return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
	};

	/** Soft overlapping puffs on a transparent sheet. */
	function blot(g: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) {
		const grad = g.createRadialGradient(x, y, 0, x, y, r);
		grad.addColorStop(0, `rgba(255,255,255,${a})`);
		grad.addColorStop(0.6, `rgba(255,255,255,${a * 0.55})`);
		grad.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = grad;
		g.beginPath();
		g.arc(x, y, r, 0, Math.PI * 2);
		g.fill();
	}

	/** The top: a bright floor of cloud, densest in the middle, wisps at the rim, a pale gold light at its heart. */
	function topTexture(): CanvasTexture {
		const c = document.createElement('canvas');
		c.width = c.height = 512;
		const g = c.getContext('2d')!;
		const r = rnd(3);
		const base = g.createRadialGradient(256, 256, 0, 256, 256, 250);
		base.addColorStop(0, 'rgba(255,255,255,1)');
		base.addColorStop(0.86, 'rgba(250,251,255,0.98)');
		base.addColorStop(0.95, 'rgba(240,244,252,0.8)');
		base.addColorStop(1, 'rgba(240,244,252,0)');
		g.fillStyle = base;
		g.fillRect(0, 0, 512, 512);
		g.globalCompositeOperation = 'source-atop';
		for (let i = 0; i < 70; i++) {
			const a = r() * Math.PI * 2;
			const d = Math.sqrt(r()) * 230;
			const x = 256 + Math.cos(a) * d;
			const y = 256 + Math.sin(a) * d;
			const shade = g.createRadialGradient(x + 10, y + 12, 0, x + 10, y + 12, 26 + r() * 30);
			shade.addColorStop(0, 'rgba(170,184,210,0.07)');
			shade.addColorStop(1, 'rgba(170,184,210,0)');
			g.fillStyle = shade;
			g.fillRect(0, 0, 512, 512);
			blot(g, x, y, 22 + r() * 30, 0.5);
		}
		const glow = g.createRadialGradient(256, 256, 0, 256, 256, 150);
		glow.addColorStop(0, 'rgba(255,236,186,0.55)');
		glow.addColorStop(1, 'rgba(255,236,186,0)');
		g.fillStyle = glow;
		g.fillRect(0, 0, 512, 512);
		g.globalCompositeOperation = 'source-over';
		/* Wisps past the rim, so the edge is cloud and not a cut disc. */
		for (let i = 0; i < 40; i++) {
			const a = r() * Math.PI * 2;
			const d = 226 + r() * 18;
			blot(g, 256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 10 + r() * 12, 0.55);
		}
		const t = new CanvasTexture(c);
		t.colorSpace = SRGBColorSpace;
		return t;
	}

	/** The wall: a band of cloud, bright above, shaded below, ragged on both edges. Tiles around the drum. */
	function wallTexture(): CanvasTexture {
		const c = document.createElement('canvas');
		c.width = 1024;
		c.height = 256;
		const g = c.getContext('2d')!;
		const r = rnd(11);
		const body = g.createLinearGradient(0, 0, 0, 256);
		body.addColorStop(0, 'rgba(255,255,255,0)');
		body.addColorStop(0.1, 'rgba(252,253,255,0.98)');
		body.addColorStop(0.5, 'rgba(218,226,240,0.97)');
		body.addColorStop(0.9, 'rgba(166,180,206,0.94)');
		body.addColorStop(1, 'rgba(166,180,206,0)');
		g.fillStyle = body;
		g.fillRect(0, 0, 1024, 256);
		/* Puffs along both edges; the ones that touch the seam repeat across it. */
		const edge = (y: number, spread: number, a: number) => {
			for (let i = 0; i < 26; i++) {
				const x = r() * 1024;
				const rr = 20 + r() * 34;
				const yy = y + (r() - 0.5) * spread;
				for (const dx of [-1024, 0, 1024]) blot(g, x + dx, yy, rr, a);
			}
		};
		edge(40, 36, 0.8);
		/* Shadowed puffs low on the wall, as the belly of a cloud bank is. */
		g.globalCompositeOperation = 'source-atop';
		for (let i = 0; i < 30; i++) {
			const x = r() * 1024;
			const y = 120 + r() * 110;
			const rr = 22 + r() * 30;
			for (const dx of [-1024, 0, 1024]) {
				const sh = g.createRadialGradient(x + dx, y + rr * 0.35, 0, x + dx, y + rr * 0.35, rr);
				sh.addColorStop(0, 'rgba(120,136,168,0.22)');
				sh.addColorStop(1, 'rgba(120,136,168,0)');
				g.fillStyle = sh;
				g.fillRect(x + dx - rr, y - rr, rr * 2, rr * 2.4);
				blot(g, x + dx, y - rr * 0.2, rr * 0.7, 0.35);
			}
		}
		g.globalCompositeOperation = 'source-over';
		edge(222, 30, 0.4);
		const t = new CanvasTexture(c);
		t.colorSpace = SRGBColorSpace;
		t.wrapS = RepeatWrapping;
		t.repeat.set(3, 1);
		return t;
	}

	/** One billow for the rims: a round cumulus head. */
	function billowTexture(seed: number): CanvasTexture {
		const c = document.createElement('canvas');
		c.width = c.height = 128;
		const g = c.getContext('2d')!;
		const r = rnd(seed);
		for (let i = 0; i < 9; i++) blot(g, 34 + r() * 60, 40 + r() * 50, 18 + r() * 20, 0.85);
		g.globalCompositeOperation = 'source-atop';
		const under = g.createLinearGradient(0, 30, 0, 128);
		under.addColorStop(0, 'rgba(255,255,255,0)');
		under.addColorStop(1, 'rgba(170,186,212,0.5)');
		g.fillStyle = under;
		g.fillRect(0, 0, 128, 128);
		const t = new CanvasTexture(c);
		t.colorSpace = SRGBColorSpace;
		return t;
	}

	const top = topTexture();
	const wall = wallTexture();
	const billows = [billowTexture(5), billowTexture(17), billowTexture(29)];
	onDestroy(() => [top, wall, ...billows].forEach((t) => t.dispose()));

	const thick = $derived(radius * 0.3);

	/** Billows ring both rims. Fixed per drum, so they do not reshuffle on a zoom. */
	const rims = (() => {
		const r = rnd(41);
		const out: { a: number; up: boolean; d: number; s: number; y: number; tex: number }[] = [];
		for (let i = 0; i < 34; i++) out.push({ a: (i / 34) * Math.PI * 2 + r() * 0.1, up: true, d: 0.98 + r() * 0.06, s: 0.13 + r() * 0.09, y: r() * 0.1, tex: i % 3 });
		for (let i = 0; i < 24; i++) out.push({ a: (i / 24) * Math.PI * 2 + r() * 0.15, up: false, d: 0.92 + r() * 0.06, s: 0.12 + r() * 0.08, y: r() * 0.08, tex: (i + 1) % 3 });
		return out;
	})();

	/** The billows turn slowly round the axis, a turn every few minutes. */
	let ring = $state.raw<Group>();
	const beat = ambientBeat();
	useTask(
		(delta) => {
			if (!ring || document.hidden || opacity <= 0.01 || kit.instant) return;
			ring.rotation.y += Math.min(delta, 0.1) * 0.02;
			if (!beat()) return;
			invalidate();
		},
		{ autoInvalidate: false }
	);

	const tint = $derived(light ? '#ffffff' : '#f4f7ff');
	const labelAt = $derived<Vec3>([at[0], base + thick + radius * 0.12, at[1]]);
</script>

{#if opacity > 0.01}
	<T.Group position={[at[0], base, at[1]]}>
		<!-- The wall -->
		<T.Mesh position.y={thick / 2} renderOrder={6}>
			<T.CylinderGeometry args={[radius, radius * 0.94, thick, 72, 1, true]} />
			<T.MeshBasicMaterial map={wall} color={tint} transparent opacity={opacity} depthWrite={false} side={DoubleSide} toneMapped={false} />
		</T.Mesh>
		<!-- The underside: shaded, as a cloud's base is -->
		<T.Mesh rotation.x={Math.PI / 2} renderOrder={5}>
			<T.CircleGeometry args={[radius * 0.97, 72]} />
			<T.MeshBasicMaterial map={top} color={light ? '#c9d3e4' : '#aab6cc'} transparent opacity={opacity * 0.9} depthWrite={false} side={DoubleSide} toneMapped={false} />
		</T.Mesh>
		<!-- The top floor -->
		<T.Mesh position.y={thick} rotation.x={-Math.PI / 2} renderOrder={7}>
			<T.CircleGeometry args={[radius * 1.08, 72]} />
			<T.MeshBasicMaterial map={top} color={tint} transparent opacity={opacity} depthWrite={false} side={DoubleSide} toneMapped={false} />
		</T.Mesh>
		<T.Group bind:ref={ring}>
			{#each rims as b, i (i)}
				<T.Sprite
					position={[Math.cos(b.a) * radius * b.d, b.up ? thick * (0.92 + b.y) : thick * (0.08 - b.y), Math.sin(b.a) * radius * b.d]}
					scale={[radius * b.s * 1.5, radius * b.s, 1]}
					renderOrder={b.up ? 8 : 4}
				>
					<T.SpriteMaterial map={billows[b.tex]} color={b.up ? tint : light ? '#dfe6f1' : '#c4cee0'} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
				</T.Sprite>
			{/each}
		</T.Group>
	</T.Group>
{/if}

<KitLabel at={labelAt} tone="note" size="lg" show={opacity > 0.5} moveDelay={0} onclick={onopen}>
	<CosmosName han="天" ko="하늘" en="Hanul" realm sky uiKo={ko} />
</KitLabel>
