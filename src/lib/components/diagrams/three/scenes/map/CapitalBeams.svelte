<script lang="ts">
	/**
	 * The Political layer's capitals, each under a column of light in its realm's colour that fades as
	 * it rises into the sky: Pyongyang red, Sabi gold, Gyeongju blue. Seen from any height, a reader
	 * finds the seats of power first. The light breathes slowly on the map's shared beat.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { Color, NormalBlending, CylinderGeometry, DoubleSide, ShaderMaterial } from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';

	let { beams, height, radius }: { beams: { key: string; at: Vec3; color: string }[]; height: number; radius: number } = $props();

	const { invalidate } = useThrelte();

	/* a unit column, its foot at y = 0, open at both ends; the shader fades it upward and at its rim */
	const geo = new CylinderGeometry(1, 1, 1, 24, 1, true);
	geo.translate(0, 0.5, 0);
	const mats = new Map<string, ShaderMaterial>();
	const breath = { value: 1 };
	function matFor(color: string): ShaderMaterial {
		let m = mats.get(color);
		if (m) return m;
		m = new ShaderMaterial({
			uniforms: { color: { value: new Color(color) }, breath },
			vertexShader: /* glsl */ `
				varying float vY;
				varying vec3 vN;
				varying vec3 vView;
				void main() {
					vY = position.y;
					vec4 mv = modelViewMatrix * vec4(position, 1.0);
					vN = normalize(normalMatrix * normal);
					vView = normalize(-mv.xyz);
					gl_Position = projectionMatrix * mv;
				}`,
			fragmentShader: /* glsl */ `
				uniform vec3 color;
				uniform float breath;
				varying float vY;
				varying vec3 vN;
				varying vec3 vView;
				void main() {
					float rise = pow(1.0 - vY, 1.8);
					float core = pow(abs(dot(normalize(vN), normalize(vView))), 1.4);
					float a = rise * (0.35 + 0.65 * core) * 0.8 * breath;
					gl_FragColor = vec4(mix(color, vec3(1.0), 0.3 * pow(rise, 3.0)), a);
				}`,
			transparent: true,
			depthWrite: false,
			blending: NormalBlending,
			side: DoubleSide,
			toneMapped: false
		});
		mats.set(color, m);
		return m;
	}

	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		() => {
			if (still || document.hidden || !beat() || !beams.length) return;
			breath.value = 0.85 + Math.sin(performance.now() / 1000 * 1.1) * 0.15;
			invalidate();
		},
		{ autoInvalidate: false }
	);

	onDestroy(() => {
		geo.dispose();
		for (const m of mats.values()) m.dispose();
	});
</script>

{#each beams as b (b.key)}
	<T.Mesh geometry={geo} material={matFor(b.color)} position={b.at} scale={[radius, height, radius]} renderOrder={9} frustumCulled={false} />
{/each}
