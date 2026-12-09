<script lang="ts">
	/**
	 * The nomads' camps, walking: one soft oval of the tribe's colour for each Khitan and Malgal tribe
	 * and for each of a khagan's hordes, laid on the ground and straying inside the tribe's own ground
	 * (painted faint underneath) on the map's shared beat. The kingdoms stand still; these move. With
	 * Motion off they hold where they are.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { Color, DoubleSide, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, Quaternion, ShaderMaterial, Vector3 } from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';
	import { ambientBeat } from './ambient';
	import { campWalk, type NomadCamp } from '$lib/steppe';

	let {
		camps,
		light = false
	}: {
		/** each camp, its ground's middle in the world, and world units per sheet unit there */
		camps: { c: NomadCamp; at: Vec3; scale: number }[];
		light?: boolean;
	} = $props();

	const { invalidate } = useThrelte();

	const geo = new PlaneGeometry(2, 2);
	geo.rotateX(-Math.PI / 2);
	const mat = new ShaderMaterial({
		uniforms: { opacity: { value: 0.9 } },
		vertexShader: /* glsl */ `
			attribute vec3 tint;
			varying vec2 vUv;
			varying vec3 vTint;
			void main() {
				vUv = uv;
				vTint = tint;
				gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
			}
		`,
		fragmentShader: /* glsl */ `
			uniform float opacity;
			varying vec2 vUv;
			varying vec3 vTint;
			void main() {
				float d = length(vUv - 0.5) * 2.0;
				if (d > 1.0) discard;
				/* a soft-edged camp, a little deeper at its heart where the tents stand */
				float a = smoothstep(1.0, 0.45, d);
				vec3 c = mix(vTint, vTint * 0.82, smoothstep(0.55, 0.0, d));
				gl_FragColor = vec4(c, a * opacity);
				#include <colorspace_fragment>
			}
		`,
		transparent: true,
		depthWrite: false,
		side: DoubleSide,
		toneMapped: false
	});
	$effect(() => {
		mat.uniforms.opacity.value = light ? 0.82 : 0.9;
		invalidate();
	});

	const mesh = $derived.by(() => {
		const n = camps.length;
		if (!n) return null;
		const m = new InstancedMesh(geo, mat, n);
		const tint = new Float32Array(n * 3);
		const col = new Color();
		camps.forEach(({ c }, i) => {
			col.set(c.color);
			tint.set([col.r, col.g, col.b], i * 3);
		});
		geo.setAttribute('tint', new InstancedBufferAttribute(tint, 3));
		m.frustumCulled = false;
		place(m, performance.now() / 1000);
		return m;
	});

	const M = new Matrix4();
	const Q = new Quaternion();
	const P = new Vector3();
	const S = new Vector3();
	const UP = new Vector3(0, 1, 0);
	function place(m: InstancedMesh, t: number) {
		camps.forEach(({ c, at, scale }, i) => {
			const [dx, dy] = campWalk(c, t);
			P.set(at[0] + dx * scale, at[1], at[2] + dy * scale);
			/* the sheet turns clockwise with y down; the world's turn about y runs the other way */
			Q.setFromAxisAngle(UP, -c.turn);
			S.set(c.rx * scale, 1, c.ry * scale);
			m.setMatrixAt(i, M.compose(P, Q, S));
		});
		m.instanceMatrix.needsUpdate = true;
	}

	const beat = ambientBeat();
	useTask(
		() => {
			const m = mesh;
			if (!m || document.hidden || !beat()) return;
			place(m, performance.now() / 1000);
			invalidate();
		},
		{ autoInvalidate: false }
	);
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
	<!-- over the painted ground and its faint camp grounds, under the names -->
	<T is={mesh} renderOrder={5} />
{/if}
