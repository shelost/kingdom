<script lang="ts">
	/**
	 * Battles burning (Heewon, 2026-12-10: "feature large flames for active battle sites during campaigns").
	 * Each fight in progress is a tall fire: three tongues of flame licking upward, faced to the eye, and a
	 * red glow pooled on the ground round them. Drawn over the land, so a fight in a valley still shows.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { CircleGeometry, NormalBlending, PlaneGeometry, ShaderMaterial } from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';

	let { fires, size }: { fires: { key: string; at: Vec3 }[]; size: number } = $props();

	const { invalidate } = useThrelte();
	const time = { value: 0 };

	const plane = new PlaneGeometry(1, 1, 1, 1);
	plane.translate(0, 0.5, 0);
	const disc = new CircleGeometry(1, 48);
	disc.rotateX(-Math.PI / 2);

	/* one tongue: a screen-facing billboard whose flame rises and flickers in the shader */
	const flameMat = (seed: number) =>
		new ShaderMaterial({
			uniforms: { time, seed: { value: seed } },
			vertexShader: /* glsl */ `
				varying vec2 vUv;
				void main() {
					vUv = uv;
					vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
					vec2 s = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
					mv.xy += position.xy * s;
					gl_Position = projectionMatrix * mv;
				}`,
			fragmentShader: /* glsl */ `
				uniform float time;
				uniform float seed;
				varying vec2 vUv;
				float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
				float noise(vec2 p) {
					vec2 i = floor(p);
					vec2 f = fract(p);
					f = f * f * (3.0 - 2.0 * f);
					return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
				}
				float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1) * 0.3 + noise(p * 4.3) * 0.15; }
				void main() {
					float y = vUv.y;
					float x = (vUv.x - 0.5) * 2.0;
					float n = fbm(vec2(x * 1.6 + seed, y * 2.4 - time * 1.9 + seed * 3.0));
					float width = 0.78 * pow(1.0 - y, 0.9) + 0.04;
					float body = 1.0 - smoothstep(0.55, 1.0, abs(x) / width + (n - 0.5) * 0.9);
					float a = body * (1.0 - smoothstep(0.35, 1.0, y + (n - 0.5) * 0.5)) * smoothstep(0.0, 0.06, y);
					float heat = clamp(y * 1.25 + (1.0 - body) * 0.6, 0.0, 1.0);
					vec3 c = mix(vec3(1.0, 0.96, 0.7), vec3(1.0, 0.45, 0.06), smoothstep(0.08, 0.55, heat));
					c = mix(c, vec3(0.62, 0.06, 0.02), smoothstep(0.55, 1.0, heat));
					if (a < 0.01) discard;
					gl_FragColor = vec4(c, min(1.0, a * 1.15));
				}`,
			transparent: true,
			depthWrite: false,
			depthTest: false,
			blending: NormalBlending,
			toneMapped: false
		});
	const tongues = [flameMat(0.0), flameMat(1.7), flameMat(3.9)];
	const glow = new ShaderMaterial({
		uniforms: { time },
		vertexShader: /* glsl */ `
			varying vec2 vP;
			void main() {
				vP = position.xz;
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}`,
		fragmentShader: /* glsl */ `
			uniform float time;
			varying vec2 vP;
			void main() {
				float r = length(vP);
				float a = pow(1.0 - clamp(r, 0.0, 1.0), 2.0) * (0.55 + 0.12 * sin(time * 7.0) + 0.08 * sin(time * 13.0));
				gl_FragColor = vec4(vec3(0.95, 0.28, 0.05), a * 0.75);
			}`,
		transparent: true,
		depthWrite: false,
		depthTest: false,
		blending: NormalBlending,
		toneMapped: false
	});

	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		() => {
			if (!fires.length || document.hidden || !beat()) return;
			time.value = still ? 1 : performance.now() / 1000;
			invalidate();
		},
		{ autoInvalidate: false }
	);
	onDestroy(() => {
		plane.dispose();
		disc.dispose();
		tongues.forEach((m) => m.dispose());
		glow.dispose();
	});
</script>

{#each fires as f (f.key)}
	<T.Mesh geometry={disc} material={glow} position={f.at} scale={size * 1.3} renderOrder={13} frustumCulled={false} />
	<T.Mesh geometry={plane} material={tongues[1]} position={[f.at[0] - size * 0.32, f.at[1], f.at[2] + size * 0.1]} scale={[size * 0.62, size * 1.2, 1]} renderOrder={14} frustumCulled={false} />
	<T.Mesh geometry={plane} material={tongues[2]} position={[f.at[0] + size * 0.34, f.at[1], f.at[2] - size * 0.08]} scale={[size * 0.66, size * 1.35, 1]} renderOrder={14} frustumCulled={false} />
	<T.Mesh geometry={plane} material={tongues[0]} position={f.at} scale={[size * 0.9, size * 2.0, 1]} renderOrder={15} frustumCulled={false} />
{/each}
