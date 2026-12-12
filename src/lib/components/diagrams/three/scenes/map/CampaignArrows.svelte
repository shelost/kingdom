<script lang="ts">
	/**
	 * The Military layer's campaigns, laid flat on the land as in a strategy game (Heewon, 2026-12-10:
	 * "make the campaign arrows flat"): one broad ribbon along the route, narrow at its start and swelling
	 * to its full width, ending in a wide arrowhead at the place it struck. It wears the marching side's
	 * colour with a dark rim (a fleet's rim is white), and light chevrons run along it the way it went.
	 * A wider arrow is a bigger host. Drawn over the land, never hidden in its folds.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { BufferAttribute, BufferGeometry, Color, DoubleSide, ShaderMaterial } from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';

	type Arrow = { key: string; pts: Vec3[]; color: string; w: number; naval: boolean; lost: boolean };
	let { arrows, light = false }: { arrows: Arrow[]; light?: boolean } = $props();

	const { invalidate } = useThrelte();
	const time = { value: 0 };

	/** The ribbon: rows across the route, each two vertices; `u` counts widths along it, `v` runs −1..1 across. */
	function ribbon(pts: Vec3[], w: number): BufferGeometry {
		const run = [0];
		for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]));
		const total = run[run.length - 1] || 1;
		const headLen = Math.min(total * 0.24, w * 6);
		const body = total - headLen;
		const at = (d: number): { p: Vec3; t: [number, number] } => {
			let i = 1;
			while (i < run.length - 1 && run[i] < d) i++;
			const a = pts[i - 1];
			const b = pts[i];
			const seg = run[i] - run[i - 1] || 1;
			const k = Math.min(1, Math.max(0, (d - run[i - 1]) / seg));
			const tx = b[0] - a[0];
			const tz = b[2] - a[2];
			const l = Math.hypot(tx, tz) || 1;
			return { p: [a[0] + tx * k, a[1] + (b[1] - a[1]) * k, a[2] + tz * k], t: [tx / l, tz / l] };
		};
		const pos: number[] = [];
		const uv: number[] = [];
		const head: number[] = [];
		const idx: number[] = [];
		let rows = 0;
		const row = (d: number, half: number, h: number) => {
			const { p, t } = at(d);
			const sx = -t[1] * half;
			const sz = t[0] * half;
			pos.push(p[0] - sx, p[1], p[2] - sz, p[0] + sx, p[1], p[2] + sz);
			uv.push(d / w, -1, d / w, 1);
			head.push(h, h);
			rows++;
		};
		const strip = (from: number) => {
			for (let r = from; r < rows - 1; r++) {
				const a = r * 2;
				idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
			}
		};
		/* the body, finely cut: tapered at its start */
		const n = Math.max(32, Math.min(900, Math.ceil(body / (w * 0.35))));
		for (let i = 0; i <= n; i++) {
			const d = (body * i) / n;
			const swell = Math.min(1, 0.35 + (0.65 * d) / Math.max(1e-6, Math.min(body, w * 10)));
			row(d, w * swell, 0);
		}
		strip(0);
		/* the head: its own rows, from a broad base to the point */
		const base = rows;
		const m = 12;
		for (let i = 0; i <= m; i++) {
			const d = body + (headLen * i) / m;
			row(d, w * 2.2 * (1 - i / m) + w * 0.02, 1);
		}
		strip(base);
		const g = new BufferGeometry();
		g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
		g.setAttribute('aUv', new BufferAttribute(new Float32Array(uv), 2));
		g.setAttribute('aHead', new BufferAttribute(new Float32Array(head), 1));
		g.setIndex(idx);
		return g;
	}

	function material(a: Arrow): ShaderMaterial {
		const c = new Color(a.color);
		return new ShaderMaterial({
			uniforms: {
				fill: { value: c.clone().multiplyScalar(0.82) },
				ink: { value: a.naval ? new Color('#f4fbff') : c.clone().multiplyScalar(0.34) },
				opacity: { value: (a.lost ? 0.8 : 0.94) * (light ? 1 : 0.92) },
				time
			},
			vertexShader: /* glsl */ `
				attribute vec2 aUv;
				attribute float aHead;
				varying vec2 vUv;
				varying float vHead;
				void main() {
					vUv = aUv;
					vHead = aHead;
					gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
				}`,
			fragmentShader: /* glsl */ `
				uniform vec3 fill;
				uniform vec3 ink;
				uniform float opacity;
				uniform float time;
				varying vec2 vUv;
				varying float vHead;
				void main() {
					float e = abs(vUv.y);
					float aa = fwidth(e) * 1.2;
					float rim = smoothstep(0.74 - aa, 0.74 + aa, e);
					vec3 c = mix(fill, ink, rim);
					/* chevrons pointing forward, sliding toward the target */
					float f = fract((vUv.x + e * 1.1 - time * 2.2) / 4.0);
					float chev = smoothstep(0.0, 0.06, f) * (1.0 - smoothstep(0.22, 0.3, f));
					c = mix(c, vec3(1.0, 0.98, 0.92), chev * 0.55 * (1.0 - rim) * (1.0 - vHead));
					float a = opacity * (1.0 - smoothstep(1.0 - aa * 1.5, 1.0, e));
					gl_FragColor = vec4(c, a);
				}`,
			transparent: true,
			depthWrite: false,
			depthTest: false,
			side: DoubleSide,
			toneMapped: false
		});
	}

	const built = $derived(arrows.map((a) => ({ key: a.key, geo: ribbon(a.pts, a.w), mat: material(a) })));
	$effect(() => {
		const b = built;
		invalidate();
		return () => b.forEach((x) => (x.geo.dispose(), x.mat.dispose()));
	});

	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		() => {
			if (still || document.hidden || !beat() || !arrows.length) return;
			time.value = performance.now() / 1000;
			invalidate();
		},
		{ autoInvalidate: false }
	);
	onDestroy(() => built.forEach((x) => (x.geo.dispose(), x.mat.dispose())));
</script>

{#each built as b (b.key)}
	<T.Mesh geometry={b.geo} material={b.mat} renderOrder={7} frustumCulled={false} />
{/each}
