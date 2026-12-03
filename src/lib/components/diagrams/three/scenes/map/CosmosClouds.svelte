<script lang="ts">
	/**
	 * A few soft clouds over the living world, drifting west to east on the
	 * westerlies, each with its shadow on the ground under it. They thin out as the
	 * camera comes in close and stay out of the Land of the Dead.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { ambientBeat } from './ambient';
	import { onDestroy } from 'svelte';
	import { CanvasTexture, SRGBColorSpace, type Mesh, type Sprite } from 'three';
	import { discsAt, type CosmosScope } from '$lib/cosmos';
	import { toMapWorld } from '$lib/mapTerrain';
	import { heightAt, type ReliefField } from '$lib/worldRelief';

	let {
		field,
		scope,
		fitWidth,
		light = true,
		opacity = 1
	}: {
		field: ReliefField;
		scope: CosmosScope;
		/** The frame's width in world units: clouds are sized and paced by it. */
		fitWidth: number;
		light?: boolean;
		/** 0 hides them (close views, the Beginning). */
		opacity?: number;
	} = $props();

	const { invalidate } = useThrelte();

	/** A cumulus: overlapping soft puffs, flatter underneath. Three shapes, picked per cloud. */
	function puff(seed: number): CanvasTexture {
		const c = document.createElement('canvas');
		c.width = 256;
		c.height = 160;
		const g = c.getContext('2d')!;
		let s = seed * 9301 + 49297;
		const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
		for (let i = 0; i < 14; i++) {
			const x = 50 + rnd() * 156;
			const y = 62 + rnd() * 44 - (Math.abs(x - 128) / 128) * -18;
			const r = 26 + rnd() * 34;
			const grad = g.createRadialGradient(x, y, 0, x, y, r);
			grad.addColorStop(0, 'rgba(255,255,255,0.9)');
			grad.addColorStop(0.55, 'rgba(255,255,255,0.55)');
			grad.addColorStop(1, 'rgba(255,255,255,0)');
			g.fillStyle = grad;
			g.beginPath();
			g.arc(x, y, r, 0, Math.PI * 2);
			g.fill();
		}
		/* A flat, slightly shaded base. */
		g.globalCompositeOperation = 'source-atop';
		const base = g.createLinearGradient(0, 40, 0, 150);
		base.addColorStop(0, 'rgba(255,255,255,0)');
		base.addColorStop(1, 'rgba(150,165,185,0.45)');
		g.fillStyle = base;
		g.fillRect(0, 0, 256, 160);
		const t = new CanvasTexture(c);
		t.colorSpace = SRGBColorSpace;
		return t;
	}
	const textures = [puff(1), puff(7), puff(13)];
	onDestroy(() => textures.forEach((t) => t.dispose()));

	const COUNT: Record<CosmosScope, number> = { samhan: 3, sphere: 5, world: 8, cosmos: 9 };

	type Cloud = { x0: number; y: number; w: number; tex: number; phase: number };

	/** Where clouds may be: the living disc on the round frames, the whole sheet on the square ones. */
	const area = $derived.by(() => {
		const b = field.box;
		if (!field.inside) return { x: b.x, y: b.y, w: b.w, h: b.h, disc: null };
		const d = discsAt(1).living;
		return { x: d.x - d.r, y: d.y - d.r, w: d.r * 2, h: d.r * 2, disc: d };
	});

	const clouds = $derived.by((): Cloud[] => {
		const n = COUNT[scope];
		let s = 1337;
		const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
		const out: Cloud[] = [];
		for (let i = 0; i < n; i++) {
			out.push({
				x0: rnd(),
				y: 0.16 + 0.68 * ((i + rnd() * 0.8) / n),
				w: 0.07 + rnd() * 0.06,
				tex: i % textures.length,
				phase: rnd()
			});
		}
		return out;
	});

	const top = $derived(Math.max(field.maxH, 0) + fitWidth * 0.03);
	/** One lap of the frame takes about four minutes. */
	const LAP_SECONDS = 240;

	let sprites: (Sprite | undefined)[] = $state([]);
	let shadows: (Mesh | undefined)[] = $state([]);

	function place(t: number) {
		const a = area;
		clouds.forEach((c, i) => {
			const sp = sprites[i];
			const sh = shadows[i];
			if (!sp || !sh) return;
			const u = (c.x0 + t / LAP_SECONDS) % 1;
			const x = a.x + u * a.w;
			const y = a.y + c.y * a.h;
			/* Fade in from the west rim and out at the east; nothing outside the living disc. */
			let edge = Math.min(u, 1 - u) / 0.12;
			if (a.disc) {
				const r = Math.hypot(x - a.disc.x, y - a.disc.y) / a.disc.r;
				edge = Math.min(edge, (0.96 - r) / 0.12);
			}
			const alpha = Math.max(0, Math.min(1, edge)) * opacity;
			const [wx, wz] = toMapWorld(x, y);
			const size = c.w * fitWidth;
			sp.position.set(wx, top + c.phase * fitWidth * 0.01, wz);
			sp.scale.set(size, size * 0.62, 1);
			sp.material.opacity = alpha * (light ? 0.82 : 0.5);
			const ground = Math.max(0, heightAt(field, x, y));
			/* The shadow falls a little away from the sun. */
			sh.position.set(wx - size * 0.18, ground + fitWidth * 0.0012, wz - size * 0.12);
			sh.scale.set(size * 0.9, size * 0.56, 1);
			(sh.material as { opacity: number }).opacity = alpha * (light ? 0.14 : 0.22);
		});
	}

	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	let clock = 0;
	const beat = ambientBeat();
	$effect(() => {
		void opacity;
		void sprites.length;
		void shadows.length;
		place(clock);
		invalidate();
	});
	useTask(
		(delta) => {
			if (still || document.hidden || opacity <= 0) return;
			clock += Math.min(delta, 0.1);
			if (!beat()) return;
			place(clock);
			invalidate();
		},
		{ autoInvalidate: false }
	);
</script>

{#if opacity > 0.01}
	{#each clouds as c, i (i)}
		<T.Mesh bind:ref={shadows[i]} rotation.x={-Math.PI / 2} renderOrder={2}>
			<T.PlaneGeometry args={[1, 1]} />
			<T.MeshBasicMaterial map={textures[c.tex]} color="#0b1622" transparent depthWrite={false} toneMapped={false} />
		</T.Mesh>
		<T.Sprite bind:ref={sprites[i]} renderOrder={6}>
			<T.SpriteMaterial map={textures[c.tex]} color={light ? '#ffffff' : '#b9c6d6'} transparent depthWrite={false} toneMapped={false} />
		</T.Sprite>
	{/each}
{/if}
