<script lang="ts">
	/**
	 * A line laid on the map's ground: the Western Wall along its forts, a trade road across the sea.
	 * One tube per line, built only when its points change; a dashed line cuts its gaps in the shader
	 * (by distance along the tube), so the dashes cost nothing per frame. A flowing line slides its dots
	 * along the road on the map's shared beat, the way the ships went.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { AdditiveBlending, CatmullRomCurve3, Color, NormalBlending, ShaderMaterial, TubeGeometry, Vector3 } from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';

	let {
		points,
		radius,
		color,
		opacity = 1,
		dash = 0,
		duty = 0.56,
		flow = 0,
		edge,
		glow = false,
		additive = false,
		whiten = undefined,
		smooth = false
	}: {
		points: Vec3[];
		radius: number;
		color: string;
		opacity?: number;
		/** World length of one dash and its gap; 0 draws it solid. */
		dash?: number;
		/** The share of each dash that is drawn: small for dots. */
		duty?: number;
		/** Dashes a second the dots slide along the line, from its first point to its last; 0 holds them still. */
		flow?: number;
		/** A darker rim along the line's sides, so it reads on any ground. */
		edge?: string;
		/** Light, not a cord: the tube fades to nothing at its sides, so it reads as a soft glow. */
		glow?: boolean;
		/** Adds its light to what is under it (on the dark map), so a pulse shines. */
		additive?: boolean;
		/** How far the light's heart goes toward white (0 keeps it the line's own colour). */
		whiten?: number;
		/** Finer tube: a round, many-sided and finely cut light, not a faceted pipe. */
		smooth?: boolean;
	} = $props();

	const { invalidate } = useThrelte();

	const mat = new ShaderMaterial({
		uniforms: {
			/* set from the props by the effect below */
			color: { value: new Color() },
			edge: { value: new Color() },
			opacity: { value: 1 },
			dashes: { value: 0 },
			duty: { value: 0.56 },
			shift: { value: 0 },
			glow: { value: 0 },
			whiten: { value: 0.45 }
		},
		vertexShader: /* glsl */ `
			varying vec2 vUv;
			varying vec3 vNormal;
			varying vec3 vView;
			void main() {
				vUv = uv;
				vec4 mv = modelViewMatrix * vec4(position, 1.0);
				vNormal = normalize(normalMatrix * normal);
				vView = normalize(-mv.xyz);
				gl_Position = projectionMatrix * mv;
			}
		`,
		fragmentShader: /* glsl */ `
			uniform vec3 color;
			uniform vec3 edge;
			uniform float opacity;
			uniform float dashes;
			uniform float duty;
			uniform float shift;
			uniform float glow;
			uniform float whiten;
			varying vec2 vUv;
			varying vec3 vNormal;
			varying vec3 vView;
			void main() {
				float f = fract(vUv.x * dashes - shift);
				if (dashes > 0.0 && f > duty) discard;
				float face = clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0);
				if (glow > 0.5) {
					/* light: brightest down the middle, gone at the sides; a pulse brightest at its head */
					float a = pow(face, 1.6);
					if (dashes > 0.0) {
						/* a pulse of light: a soft rise, a bright head, a long fade, no hard end */
						float u = f / max(duty, 0.001);
						a *= smoothstep(0.0, 0.55, u) * pow(1.0 - smoothstep(0.55, 1.0, u), 1.5) * 1.6;
					}
					vec3 c = mix(color, vec3(1.0), pow(face, 6.0) * whiten);
					gl_FragColor = linearToOutputTexel(vec4(c, clamp(a, 0.0, 1.0) * opacity));
					return;
				}
				vec3 c = mix(edge, color, smoothstep(0.15, 0.55, face));
				gl_FragColor = vec4(c, opacity);
			}
		`,
		transparent: true,
		depthWrite: false,
		toneMapped: false
	});
	$effect(() => {
		mat.uniforms.color.value.set(color);
		mat.uniforms.edge.value.set(edge ?? color);
		mat.uniforms.opacity.value = opacity;
		mat.uniforms.duty.value = duty;
		mat.uniforms.glow.value = glow ? 1 : 0;
		/* on the dark map a light's heart is white-hot; on the light map it keeps its colour */
		mat.uniforms.whiten.value = whiten ?? (additive ? 0.45 : 0.08);
		mat.blending = additive ? AdditiveBlending : NormalBlending;
		mat.needsUpdate = true;
		invalidate();
	});
	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		() => {
			if (!flow || still || document.hidden || !beat()) return;
			mat.uniforms.shift.value = ((performance.now() / 1000) * flow) % 1000;
			invalidate();
		},
		{ autoInvalidate: false }
	);

	const geo = $derived.by(() => {
		if (points.length < 2) return null;
		const pts = points.map((p) => new Vector3(p[0], p[1], p[2]));
		const curve = new CatmullRomCurve3(pts, false, 'centripetal');
		const length = curve.getLength();
		mat.uniforms.dashes.value = dash > 0 ? Math.max(1, Math.round(length / dash)) : 0;
		/* a smooth line is cut finely along its length and round across (Heewon, 2026-12-10: less low-poly, less geometric) */
		const along = smooth ? Math.min(2400, Math.max(96, Math.round(length / Math.max(radius * 1.2, 1e-4)))) : Math.min(1200, Math.max(16, points.length * 8));
		return new TubeGeometry(curve, along, radius, smooth ? 14 : 6, false);
	});
	$effect(() => {
		const g = geo;
		invalidate();
		return () => g?.dispose();
	});
	onDestroy(() => mat.dispose());
</script>

{#if geo}
	<!-- after the see-through close relief, as the gods and the flame are -->
	<T.Mesh geometry={geo} material={mat} renderOrder={6} />
{/if}
