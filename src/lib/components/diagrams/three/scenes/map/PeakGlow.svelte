<script lang="ts">
	/**
	 * The gold crown of each mountain where a god lives (Mt. Taebek, the three goddesses' hills, Mt. Gaya,
	 * Toham): the mark a reader learns to look for, the way a halo marks a saint. Heewon, 2026-12-10:
	 * "make the golden tops more pronounced and make them glow", and the god emerges from it. So the
	 * summit itself is gold: a bright molten cap on the very top, a pool of light spread on the slopes
	 * round it, a thin column of light going up, and a halo that keeps one size on screen however far the
	 * view zooms and breathes slowly on the map's shared beat. The god stands in the middle of it.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { AdditiveBlending, CanvasTexture, CircleGeometry, CylinderGeometry, DoubleSide, MeshBasicMaterial, SphereGeometry, SpriteMaterial, SRGBColorSpace } from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';

	let {
		peaks,
		size = 0.03,
		cap = 0
	}: {
		/** Each summit, on the ground. */
		peaks: { key: string; at: Vec3 }[];
		/** The halo's size, a share of the view's height. */
		size?: number;
		/** World radius of the gold cap on the summit; 0 draws the halo alone. */
		cap?: number;
	} = $props();

	const { invalidate } = useThrelte();

	/** A soft gold disc: a white-hot core in a wide gold halo. */
	function glowTexture(): CanvasTexture {
		const c = document.createElement('canvas');
		c.width = c.height = 128;
		const g = c.getContext('2d')!;
		const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
		r.addColorStop(0, 'rgba(255,252,236,1)');
		r.addColorStop(0.12, 'rgba(255,226,140,0.98)');
		r.addColorStop(0.32, 'rgba(244,188,64,0.6)');
		r.addColorStop(0.62, 'rgba(226,156,40,0.2)');
		r.addColorStop(1, 'rgba(226,156,40,0)');
		g.fillStyle = r;
		g.fillRect(0, 0, 128, 128);
		const t = new CanvasTexture(c);
		t.colorSpace = SRGBColorSpace;
		return t;
	}
	/** A column of light: bright at its foot, gone at its top. */
	function beamTexture(): CanvasTexture {
		const c = document.createElement('canvas');
		c.width = 8;
		c.height = 128;
		const g = c.getContext('2d')!;
		const r = g.createLinearGradient(0, 128, 0, 0);
		r.addColorStop(0, 'rgba(255,226,140,0.9)');
		r.addColorStop(0.35, 'rgba(255,208,100,0.35)');
		r.addColorStop(1, 'rgba(255,200,80,0)');
		g.fillStyle = r;
		g.fillRect(0, 0, 8, 128);
		const t = new CanvasTexture(c);
		t.colorSpace = SRGBColorSpace;
		return t;
	}
	/** The foil of the Mythical layer on the cap: diagonal streaks of bright and deep gold. */
	function foilTexture(): CanvasTexture {
		const c = document.createElement('canvas');
		c.width = c.height = 128;
		const g = c.getContext('2d')!;
		const r = g.createLinearGradient(0, 0, 128, 128);
		r.addColorStop(0, '#fff1b8');
		r.addColorStop(0.25, '#f6cf62');
		r.addColorStop(0.5, '#d9a232');
		r.addColorStop(0.7, '#f2c64e');
		r.addColorStop(1, '#b8841c');
		g.fillStyle = r;
		g.fillRect(0, 0, 128, 128);
		g.globalAlpha = 0.22;
		for (let i = -128; i < 256; i += 14) {
			g.fillStyle = i % 28 === 0 ? '#fff6cf' : '#7a5410';
			g.fillRect(i, 0, 5, 256);
			g.rotate(0);
		}
		const t = new CanvasTexture(c);
		t.colorSpace = SRGBColorSpace;
		return t;
	}
	const foil = foilTexture();
	const tex = glowTexture();
	const beamTex = beamTexture();
	/* screen-sized: `size` is a share of the view's height whatever the zoom */
	const mat = new SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, sizeAttenuation: false, toneMapped: false });
	const poolMat = new MeshBasicMaterial({ map: tex, color: '#ffd062', transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, toneMapped: false, side: DoubleSide });
	const capMat = new MeshBasicMaterial({ map: foil, color: '#ffd45e', transparent: true, opacity: 0.96, depthWrite: false, toneMapped: false });
	const rimMat = new MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: 0.55, depthWrite: false, blending: AdditiveBlending, toneMapped: false });
	const beamMat = new MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false, side: DoubleSide });
	/** A half dome, flat underneath, that the summit's rock pokes through. */
	const capGeo = new SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1);
	const pool = new CircleGeometry(1, 36).rotateX(-Math.PI / 2);
	const beam = new CylinderGeometry(0.18, 0.5, 1, 12, 1, true).translate(0, 0.5, 0);

	let t = $state(0);
	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		() => {
			if (still || document.hidden || !beat()) return;
			t = performance.now() / 1000;
			invalidate();
		},
		{ autoInvalidate: false }
	);
	const breath = $derived(1 + Math.sin(t * 1.3) * 0.12);
	const flicker = $derived(0.82 + Math.sin(t * 2.1) * 0.1 + Math.sin(t * 5.3) * 0.05);
	$effect(() => {
		capMat.opacity = 0.9 + (flicker - 0.82) * 0.5;
		poolMat.opacity = flicker;
		beamMat.opacity = 0.5 * flicker;
		void cap;
		invalidate();
	});

	onDestroy(() => {
		tex.dispose();
		foil.dispose();
		beamTex.dispose();
		mat.dispose();
		poolMat.dispose();
		capMat.dispose();
		rimMat.dispose();
		beamMat.dispose();
		capGeo.dispose();
		pool.dispose();
		beam.dispose();
	});
</script>

{#each peaks as p (p.key)}
	{#if cap > 0}
		<!-- the pool of light on the slopes, the molten cap, its bright rim, and the column going up -->
		<T.Mesh geometry={pool} material={poolMat} position={[p.at[0], p.at[1] + cap * 0.1, p.at[2]]} scale={cap * 3.6 * breath} renderOrder={7} />
		<T.Mesh geometry={capGeo} material={capMat} position={[p.at[0], p.at[1] - cap * 0.18, p.at[2]]} scale={cap} renderOrder={7} />
		<T.Mesh geometry={capGeo} material={rimMat} position={[p.at[0], p.at[1] - cap * 0.14, p.at[2]]} scale={cap * 1.12 * breath} renderOrder={7} />
		<T.Mesh geometry={beam} material={beamMat} position={[p.at[0], p.at[1], p.at[2]]} scale={[cap * 1.6, cap * 9, cap * 1.6]} renderOrder={7} />
	{/if}
	<T.Sprite position={[p.at[0], p.at[1] + cap * 0.8, p.at[2]]} material={mat} scale={[size * breath, size * breath, 1]} renderOrder={8} />
{/each}
