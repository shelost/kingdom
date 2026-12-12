<script lang="ts">
	/**
	 * The purple rope over Turtle Peak. RECORD (Samguk Yusa, Garakguk-gi): in AD 42 the nine chiefs
	 * sing the turtle song on Gujibong, and a purple rope comes down from the sky to the ground; at its
	 * end, wrapped in red cloth, a golden box holding six golden eggs round as the sun. One became Suro.
	 *
	 * The rope fades in out of the sky (nothing to see where it starts) and hangs to the summit, where
	 * the red-wrapped box rests. It sways a little on the map's ambient beat.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import * as THREE from 'three';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';

	let { at, height }: { at: Vec3; height: number } = $props();
	const { invalidate } = useThrelte();

	/* a twisted cord: purple with a darker spiral, fading to nothing at the top */
	const ropeMat = new THREE.ShaderMaterial({
		uniforms: { time: { value: 0 } },
		vertexShader: /* glsl */ `
			varying vec2 vUv;
			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}
		`,
		fragmentShader: /* glsl */ `
			uniform float time;
			varying vec2 vUv;
			void main() {
				float twist = step(0.5, fract(vUv.x * 90.0 + vUv.y * 2.0));
				vec3 c = mix(vec3(0.42, 0.16, 0.58), vec3(0.62, 0.34, 0.78), twist);
				/* a glint running down the cord, the way the light came down with it */
				float run = exp(-pow((fract(vUv.x - time * 0.12) - 0.5) * 9.0, 2.0));
				c += vec3(1.0, 0.85, 0.55) * run * 0.35;
				float a = 1.0 - smoothstep(0.35, 0.98, vUv.x);
				gl_FragColor = vec4(c, a);
			}
		`,
		transparent: true,
		depthWrite: false,
		toneMapped: false
	});
	const goldMat = new THREE.MeshStandardMaterial({ color: '#e0b443', metalness: 0.85, roughness: 0.3, emissive: '#6a4a08', emissiveIntensity: 0.6, transparent: true });
	const clothMat = new THREE.MeshStandardMaterial({ color: '#c0281c', roughness: 0.85, side: THREE.DoubleSide, transparent: true });

	let sway = $state(0);
	const geo = $derived.by(() => {
		const [x, y, z] = at;
		const pts: THREE.Vector3[] = [];
		const N = 24;
		for (let i = 0; i <= N; i++) {
			const t = i / N;
			/* from the box up into the sky, the free top drifting most */
			const drift = Math.sin(t * Math.PI * 0.5) * height * 0.06;
			pts.push(new THREE.Vector3(x + drift * Math.sin(sway), y + height * 0.03 + t * height, z + drift * Math.cos(sway) * 0.4));
		}
		return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, height * 0.005, 6, false);
	});
	$effect(() => {
		const g = geo;
		invalidate();
		return () => g.dispose();
	});
	const boxGeo = new THREE.BoxGeometry(1, 0.7, 0.8);
	/* the red cloth the box is wrapped in, its four corners spread under it */
	const clothGeo = (() => {
		const g = new THREE.PlaneGeometry(2, 2, 4, 4);
		g.rotateX(-Math.PI / 2);
		const p = g.getAttribute('position');
		for (let i = 0; i < p.count; i++) {
			const r = Math.hypot(p.getX(i), p.getZ(i));
			p.setY(i, Math.max(0, 0.5 - r * 0.5));
		}
		g.computeVertexNormals();
		return g;
	})();

	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	let last = 0;
	useTask(
		() => {
			if (still || document.hidden || !beat()) return;
			const now = performance.now() / 1000;
			ropeMat.uniforms.time.value = now;
			/* the sway only rebuilds the tube a few times a second */
			if (now - last > 0.25) {
				last = now;
				sway = Math.sin(now * 0.6) * 0.8;
			}
			invalidate();
		},
		{ autoInvalidate: false }
	);
	onDestroy(() => {
		ropeMat.dispose();
		goldMat.dispose();
		clothMat.dispose();
		boxGeo.dispose();
		clothGeo.dispose();
	});
	const b = $derived(height * 0.06);
</script>

<T.Mesh geometry={geo} material={ropeMat} renderOrder={6} frustumCulled={false} />
<T.Mesh geometry={clothGeo} material={clothMat} position={[at[0], at[1], at[2]]} scale={[b, b, b]} renderOrder={5} />
<T.Mesh geometry={boxGeo} material={goldMat} position={[at[0], at[1] + b * 0.6, at[2]]} scale={[b, b, b]} renderOrder={5} />
