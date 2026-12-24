<script lang="ts">
	/**
	 * Hearth light round the towns on the mist and atlas looks (Heewon, 2026-12-24: "make it feel homy"): a pool of
	 * warmth on the ground with a scatter of lit windows in it, plain by night, a breath of gold by day. It lies under
	 * the names, so a city is the first warm thing the eye finds on a quiet land.
	 */
	import { T, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import { DoubleSide, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial } from 'three';
	import type { Vec3 } from '../../../kit.svelte';

	let { towns, size, night = false }: { towns: { id: string; at: Vec3; great: boolean }[]; size: number; night?: boolean } = $props();

	const { invalidate } = useThrelte();
	const geo = new PlaneGeometry(2, 2);
	geo.rotateX(-Math.PI / 2);
	const mat = new ShaderMaterial({
		uniforms: { night: { value: 0 } },
		vertexShader: /* glsl */ `
			attribute float seed;
			varying vec2 vP;
			varying float vSeed;
			void main() {
				vP = uv * 2.0 - 1.0;
				vSeed = seed;
				gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
			}`,
		fragmentShader: /* glsl */ `
			uniform float night;
			varying vec2 vP;
			varying float vSeed;
			float hash(vec2 p) { p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.5); return fract(p.x * p.y); }
			void main() {
				float d = length(vP);
				if (d > 1.0) discard;
				float pool = pow(1.0 - d, 2.2);
				/* windows: a loose scatter, thick at the heart of the town */
				vec2 q = vP * 9.0 + vSeed * 31.0;
				vec2 i = floor(q);
				vec2 o = vec2(hash(i + vSeed), hash(i + vSeed + 7.7)) * 0.6 + 0.2;
				float r = length(fract(q) - o);
				float w = max(fwidth(r), 0.02);
				float lit = step(d * 1.25 + 0.12, hash(i + 3.3 + vSeed)) * (1.0 - smoothstep(0.10 - w, 0.10 + w, r));
				/* too small to tell apart, they melt into the pool */
				lit *= 1.0 - smoothstep(0.12, 0.30, w);
				vec3 glow = mix(vec3(0.905, 0.640, 0.300), vec3(1.000, 0.640, 0.270), night);
				vec3 pane = mix(vec3(0.640, 0.330, 0.150), vec3(1.000, 0.860, 0.560), night);
				float a = max(pool * mix(0.30, 0.55, night), lit * mix(0.55, 0.95, night));
				gl_FragColor = vec4(mix(glow, pane, lit), a);
			}`,
		transparent: true,
		depthWrite: false,
		depthTest: false,
		side: DoubleSide,
		toneMapped: false
	});
	$effect(() => {
		mat.uniforms.night.value = night ? 1 : 0;
		invalidate();
	});

	const mesh = $derived.by(() => {
		const n = towns.length;
		if (!n) return null;
		const m = new InstancedMesh(geo, mat, n);
		const seed = new Float32Array(n);
		const M = new Matrix4();
		towns.forEach((t, k) => {
			const s = size * (t.great ? 1.5 : 1);
			m.setMatrixAt(k, M.makeScale(s, 1, s).setPosition(t.at[0], t.at[1], t.at[2]));
			let v = 7;
			for (const c of t.id) v = (v * 31 + c.charCodeAt(0)) % 997;
			seed[k] = v / 997;
		});
		geo.setAttribute('seed', new InstancedBufferAttribute(seed, 1));
		m.frustumCulled = false;
		return m;
	});
	$effect(() => {
		const m = mesh;
		invalidate();
		return () => m?.dispose();
	});
	onDestroy(() => {
		geo.dispose();
		mat.dispose();
	});
</script>

{#if mesh}
	<T is={mesh} renderOrder={4} />
{/if}
