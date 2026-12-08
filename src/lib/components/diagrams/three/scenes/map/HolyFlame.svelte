<script lang="ts">
	/**
	 * The Sacred Flame of Momal on Wood Island: the fire that took Park Jesang and went blue,
	 * burning still in the Gods view. A real flame, not a cone: three crossed sheets of fire,
	 * each drawn by a shader whose tongues climb on scrolling noise, a blue heart at the root,
	 * a white-gold core, an orange mantle that tears into red tips, a few sparks that rise and
	 * go out, on a black rock. It flickers on the map's shared beat.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { AdditiveBlending, CylinderGeometry, DoubleSide, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, MeshBasicMaterial } from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';

	let { at, height }: { at: Vec3; height: number } = $props();

	const { invalidate } = useThrelte();

	/* one sheet of fire, its root at the origin, one unit wide and one tall */
	const sheet = new PlaneGeometry(1, 1, 1, 1).translate(0, 0.5, 0);
	const rockGeo = new CylinderGeometry(0.42, 0.6, 1, 7).translate(0, 0.5, 0);
	const sparkGeo = new SphereGeometry(1, 6, 4);

	const fire = new ShaderMaterial({
		uniforms: { time: { value: 0 }, seed: { value: 0 } },
		vertexShader: /* glsl */ `
			varying vec2 vUv;
			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}
		`,
		fragmentShader: /* glsl */ `
			uniform float time;
			uniform float seed;
			varying vec2 vUv;
			float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
			float noise(vec2 p) {
				vec2 i = floor(p), f = fract(p);
				vec2 u = f * f * (3.0 - 2.0 * f);
				return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
			}
			float fbm(vec2 p) {
				float s = 0.0, a = 0.5;
				for (int k = 0; k < 4; k++) { s += a * noise(p); p *= 2.07; a *= 0.5; }
				return s;
			}
			void main() {
				vec2 uv = vUv;
				float y = uv.y;
				/* the tongues: noise that climbs, stretched upward, bending the flame side to side */
				float n = fbm(vec2(uv.x * 3.2 + seed, y * 2.4 - time * 2.6));
				float bend = (fbm(vec2(y * 1.3 - time * 0.9, seed)) - 0.5) * 0.32 * y;
				float x = (uv.x - 0.5 - bend) * 2.0;
				/* a teardrop: wide at the root, pinched to a point, torn by the noise near the top */
				float width = mix(0.78, 0.02, pow(y, 0.85)) + (n - 0.5) * 0.55 * y;
				float body = 1.0 - smoothstep(width * 0.55, width, abs(x));
				body *= smoothstep(0.0, 0.06, y);
				body *= 1.0 - smoothstep(0.72, 1.0, y + (n - 0.5) * 0.35);
				if (body < 0.01) discard;
				/* heat: hottest low and in the middle */
				float heat = body * (1.0 - y * 0.85) * (0.7 + n * 0.6);
				vec3 red = vec3(0.86, 0.16, 0.04);
				vec3 orange = vec3(1.0, 0.48, 0.08);
				vec3 gold = vec3(1.0, 0.86, 0.46);
				vec3 white = vec3(1.0, 0.98, 0.9);
				vec3 c = mix(red, orange, smoothstep(0.08, 0.35, heat));
				c = mix(c, gold, smoothstep(0.35, 0.62, heat));
				c = mix(c, white, smoothstep(0.62, 0.9, heat));
				/* the blue heart at the root, where the fire took him */
				float heart = (1.0 - smoothstep(0.0, 0.3, y)) * (1.0 - smoothstep(0.0, 0.42, abs(x)));
				c = mix(c, vec3(0.16, 0.42, 1.0), heart * 0.9);
				float alpha = clamp(body * (0.55 + heat * 0.9), 0.0, 1.0);
				gl_FragColor = vec4(c, alpha);
			}
		`,
		transparent: true,
		depthWrite: false,
		side: DoubleSide,
		toneMapped: false
	});
	/* the glow round it: a soft gold bloom that lights the rock */
	const halo = new MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.16, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
	const spark = new MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
	// see-through pass, so it draws after Samhan's close relief sheet as the gods do
	const rock = new MeshStandardMaterial({ color: '#1d1b1a', roughness: 0.95, transparent: true });

	let t = $state(0);
	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		() => {
			if (still || document.hidden || !beat()) return;
			t = performance.now() / 1000;
			for (const f of fires) f.uniforms.time.value = t;
			invalidate();
		},
		{ autoInvalidate: false }
	);

	const base = $derived(height * 0.16);
	const w = $derived(height * 0.46);
	/** Three sheets crossed at 60°, so the flame has body from every side; each its own tongues. */
	const TURNS = [0, Math.PI / 3, (2 * Math.PI) / 3];
	const fires = TURNS.map((_, i) => {
		const f = fire.clone();
		f.uniforms.seed.value = i * 3.7;
		return f;
	});
	/** Sparks: each rises through its own cycle and fades out near the top. */
	const SPARKS = [0.13, 0.41, 0.67, 0.89, 0.27];
	const sparks = $derived(
		SPARKS.map((s, i) => {
			const life = (t * 0.55 + s) % 1;
			const a = i * 2.4;
			return {
				pos: [Math.cos(a) * w * 0.18 * (1 + life), height * (0.25 + life * 0.95), Math.sin(a) * w * 0.18 * (1 + life)] as Vec3,
				r: height * 0.018 * (1 - life)
			};
		})
	);

	onDestroy(() => {
		for (const g of [sheet, rockGeo, sparkGeo]) g.dispose();
		for (const m of [fire, ...fires, halo, spark, rock]) m.dispose();
	});
</script>

<T.Group position={at}>
	<T.Mesh geometry={rockGeo} material={rock} scale={[w * 0.7, base, w * 0.7]} renderOrder={5} />
	<T.Group position.y={base}>
		<T.Mesh geometry={sparkGeo} material={halo} position.y={height * 0.3} scale={[w * 1.1, height * 0.55, w * 1.1]} renderOrder={6} />
		{#each TURNS as turn, i (i)}
			<T.Mesh geometry={sheet} material={fires[i]} rotation.y={turn} scale={[w, height, 1]} renderOrder={7} />
		{/each}
		{#each sparks as s, i (i)}
			{#if s.r > 0}
				<T.Mesh geometry={sparkGeo} material={spark} position={s.pos} scale={s.r} renderOrder={8} />
			{/if}
		{/each}
	</T.Group>
</T.Group>
