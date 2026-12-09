<script lang="ts">
	/**
	 * The Political layer's capitals, each under a column of light in its realm's colour that fades as
	 * it rises into the sky: Pyongyang red, Sabi gold, Gyeongju blue. Seen from any height, a reader
	 * finds the seats of power first. The light breathes slowly on the map's shared beat.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { CircleGeometry, Color, NormalBlending, CylinderGeometry, DoubleSide, ShaderMaterial } from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';

	let { beams, height, radius }: { beams: { key: string; at: Vec3; color: string; tall?: number }[]; height: number; radius: number } = $props();

	const { invalidate } = useThrelte();

	/* a unit column, its foot at y = 0, open at both ends; the shader fades it upward and at its rim */
	const geo = new CylinderGeometry(1, 1, 1, 24, 1, true);
	geo.translate(0, 0.5, 0);
	/* a pool of the same light on the ground round its foot, so the capital reads from straight above too */
	const disc = new CircleGeometry(1, 48).rotateX(-Math.PI / 2);
	const mats = new Map<string, ShaderMaterial>();
	const poolMats = new Map<string, ShaderMaterial>();
	function poolFor(color: string): ShaderMaterial {
		let m = poolMats.get(color);
		if (m) return m;
		m = new ShaderMaterial({
			uniforms: { color: { value: new Color(color) }, breath },
			vertexShader: /* glsl */ `
				varying vec2 vP;
				void main() {
					vP = position.xz;
					gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
				}`,
			fragmentShader: /* glsl */ `
				uniform vec3 color;
				uniform float breath;
				varying vec2 vP;
				void main() {
					float r = length(vP);
					float a = pow(max(0.0, 1.0 - r), 1.6) * 0.7 * breath + smoothstep(0.86, 0.9, r) * (1.0 - smoothstep(0.9, 0.96, r)) * 0.55;
					gl_FragColor = vec4(mix(color, vec3(1.0), pow(max(0.0, 1.0 - r * 2.5), 2.0) * 0.6), a);
				}`,
			transparent: true,
			depthWrite: false,
			blending: NormalBlending,
			toneMapped: false
		});
		poolMats.set(color, m);
		return m;
	}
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
		disc.dispose();
		for (const m of mats.values()) m.dispose();
		for (const m of poolMats.values()) m.dispose();
	});
</script>

{#each beams as b (b.key)}
	<T.Mesh geometry={disc} material={poolFor(b.color)} position={[b.at[0], b.at[1] + radius * 0.2, b.at[2]]} scale={radius * 5} renderOrder={8} frustumCulled={false} />
	<T.Mesh geometry={geo} material={matFor(b.color)} position={b.at} scale={[radius * (b.tall ?? 1) ** 0.5, height * (b.tall ?? 1), radius * (b.tall ?? 1) ** 0.5]} renderOrder={9} frustumCulled={false} />
{/each}
