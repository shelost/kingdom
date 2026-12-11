<script lang="ts">
	/**
	 * The Political layer's seats of power. A capital stands inside a ring of light in its realm's colour,
	 * a curtain rising round the whole city and fading into the sky (Heewon, 2026-12-10: "the beam as the
	 * surrounding circle rather than a single beam"), soft upright streaks running round it. Every other
	 * city stands inside a low wall of glass with a bright rim, so the cities and fortresses read from far
	 * off. The capital's light moves with the court: it follows `capitalIn`, year by year.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { Color, CylinderGeometry, DoubleSide, NormalBlending, ShaderMaterial } from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';

	let {
		beams,
		walls = [],
		height,
		radius
	}: {
		/** Capitals: the ring's centre, the realm's colour, `tall` (a lesser court's ring stands lower), `r` the city's own reach when known. */
		beams: { key: string; at: Vec3; color: string; tall?: number; r?: number }[];
		/** Other cities: a glass wall round each, `r` its reach. */
		walls?: { key: string; at: Vec3; r: number; color?: string }[];
		height: number;
		/** A capital's ring when its city's reach is not known. */
		radius: number;
	} = $props();

	const { invalidate } = useThrelte();

	/* a unit ring wall, its foot at y = 0, open at both ends */
	const geo = new CylinderGeometry(1, 1, 1, 72, 1, true);
	geo.translate(0, 0.5, 0);
	const time = { value: 0 };
	const breath = { value: 1 };
	const mats = new Map<string, ShaderMaterial>();
	function ringFor(color: string): ShaderMaterial {
		let m = mats.get(color);
		if (m) return m;
		m = new ShaderMaterial({
			uniforms: { color: { value: new Color(color) }, breath, time },
			vertexShader: /* glsl */ `
				varying float vY;
				varying float vA;
				void main() {
					vY = position.y;
					vA = atan(position.z, position.x);
					gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
				}`,
			fragmentShader: /* glsl */ `
				uniform vec3 color;
				uniform float breath;
				uniform float time;
				varying float vY;
				varying float vA;
				void main() {
					float rise = pow(1.0 - vY, 2.2);
					/* upright streaks drifting slowly round the ring */
					float streak = 0.55 + 0.45 * pow(0.5 + 0.5 * sin(vA * 18.0 + time * 0.6), 3.0);
					float foot = smoothstep(0.0, 0.03, vY);
					float a = rise * streak * foot * 0.78 * breath + (1.0 - smoothstep(0.0, 0.05, vY)) * 0.5;
					gl_FragColor = vec4(mix(color, vec3(1.0), 0.45 * pow(1.0 - vY, 6.0)), a);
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
	/* the cities' glass: clear, a faint sky tint, a bright rim along its top and a darker foot */
	const glass = new ShaderMaterial({
		uniforms: {},
		vertexShader: /* glsl */ `
			varying float vY;
			varying vec3 vN;
			varying vec3 vV;
			void main() {
				vY = position.y;
				vec4 mv = modelViewMatrix * vec4(position, 1.0);
				vN = normalize(normalMatrix * normal);
				vV = normalize(-mv.xyz);
				gl_Position = projectionMatrix * mv;
			}`,
		fragmentShader: /* glsl */ `
			varying float vY;
			varying vec3 vN;
			varying vec3 vV;
			void main() {
				float edge = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
				float rim = smoothstep(0.86, 0.97, vY);
				float a = 0.12 + edge * 0.32 + rim * 0.6;
				vec3 c = mix(vec3(0.82, 0.93, 1.0), vec3(1.0, 0.95, 0.78), rim);
				gl_FragColor = vec4(c, a);
			}`,
		transparent: true,
		depthWrite: false,
		side: DoubleSide,
		toneMapped: false
	});

	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		() => {
			if (still || document.hidden || !beat() || !beams.length) return;
			const t = performance.now() / 1000;
			time.value = t;
			breath.value = 0.88 + Math.sin(t * 1.1) * 0.12;
			invalidate();
		},
		{ autoInvalidate: false }
	);

	onDestroy(() => {
		geo.dispose();
		glass.dispose();
		for (const m of mats.values()) m.dispose();
	});
</script>

{#each walls as w (w.key)}
	<T.Mesh geometry={geo} material={glass} position={w.at} scale={[w.r, w.r * 0.28, w.r]} renderOrder={8} frustumCulled={false} />
{/each}
{#each beams as b (b.key)}
	{@const r = (b.r ?? radius) * 1.12}
	<T.Mesh geometry={geo} material={ringFor(b.color)} position={b.at} scale={[r, height * (b.tall ?? 1), r]} renderOrder={9} frustumCulled={false} />
{/each}
