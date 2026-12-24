<script lang="ts">
	/**
	 * Glass walls on the frontiers: wherever one kingdom's land meets another's, a low sheet of tinted
	 * glass stands on the line, each face in the colour of the kingdom it faces (the Silla–Baekje line
	 * is Baekje's yellow from the Baekje side and Silla's blue from the Silla side). Brightest at the
	 * foot and at the rim, clear between, so the land behind still reads through it. They stand even
	 * with the nations' colours off, so the frontiers stay on the bare relief.
	 *
	 * One mesh for every wall: the geometry holds the ground line twice (foot and top) and the shader
	 * raises the top by `height`, so a zoom changes one number, not the mesh.
	 */
	import { T, useThrelte } from '@threlte/core';
	import { BufferAttribute, BufferGeometry, Color, DoubleSide, ShaderMaterial } from 'three';
	import { onDestroy } from 'svelte';
	import type { Vec3 } from '../../kit.svelte';

	let {
		walls,
		height,
		opacity = 1,
		brush = false
	}: {
		/** Each wall's points on the ground, and the colours of its left and right sides walking first to last. */
		walls: { pts: Vec3[]; left: string; right: string; strength?: number[] }[];
		height: number;
		opacity?: number;
		/** On the painted scroll the frontier is a low wash of pigment with a dry, ragged top, not glass. */
		brush?: boolean;
	} = $props();

	const { invalidate } = useThrelte();

	const mat = new ShaderMaterial({
		uniforms: { height: { value: 1 }, opacity: { value: 1 }, brush: { value: 0 } },
		vertexShader: /* glsl */ `
			attribute float rise;
			attribute float along;
			attribute vec3 colorL;
			attribute vec3 colorR;
			attribute float strength;
			uniform float height;
			varying float vStrength;
			varying float vRise;
			varying float vAlong;
			varying vec3 vL;
			varying vec3 vR;
			varying vec3 vNormal;
			varying vec3 vView;
			void main() {
				vRise = rise;
				vStrength = strength;
				vAlong = along;
				vL = colorL;
				vR = colorR;
				vec3 p = position + vec3(0.0, rise * height, 0.0);
				vec4 mv = modelViewMatrix * vec4(p, 1.0);
				vNormal = normalize(normalMatrix * normal);
				vView = normalize(-mv.xyz);
				gl_Position = projectionMatrix * mv;
			}
		`,
		fragmentShader: /* glsl */ `
			uniform float opacity;
			uniform float height;
			uniform float brush;
			varying float vRise;
			varying float vAlong;
			varying vec3 vL;
			varying vec3 vR;
			varying vec3 vNormal;
			varying vec3 vView;
			varying float vStrength;
			void main() {
				/* the face toward the right-hand side is the front: that side's kingdom colours it */
				vec3 c = gl_FrontFacing ? vR : vL;
				float foot = 1.0 - smoothstep(0.0, 0.55, vRise);
				float rim = smoothstep(0.86, 0.97, vRise) * (1.0 - smoothstep(0.97, 1.0, vRise));
				/* glass: one even sheet with a glancing sheen, no panes, so a frontier reads as one wall */
				float glance = 1.0 - abs(dot(normalize(vNormal), normalize(vView)));
				/* round a fortress the glass thickens and its colour deepens: the line is held there */
				float s = clamp(vStrength, 0.0, 1.0);
				float a = 0.34 + foot * 0.4 + rim * 0.6 + glance * 0.15 + s * 0.35;
				vec3 deep = c * c * 1.15;
				vec3 col = mix(mix(c, deep, s * 0.7), vec3(1.0), (rim * 0.45 + glance * 0.15) * (1.0 - s * 0.6));
				if (brush > 0.5) {
					float u = vAlong / max(height, 0.0001);
					float n = sin(u * 2.1) * 0.5 + sin(u * 5.3 + 1.7) * 0.3 + sin(u * 12.7 + 0.4) * 0.2;
					float top = 0.62 + 0.26 * n;
					a = (1.0 - smoothstep(top - 0.45, top, vRise)) * (0.70 + 0.12 * n) + s * 0.1;
					col = mix(c, vec3(0.12, 0.14, 0.16), 0.22 + 0.25 * foot);
				}
				gl_FragColor = vec4(col, clamp(a, 0.0, 0.9) * opacity);
			}
		`,
		transparent: true,
		depthWrite: false,
		side: DoubleSide,
		toneMapped: false
	});
	$effect(() => {
		mat.uniforms.height.value = height;
		mat.uniforms.opacity.value = opacity;
		mat.uniforms.brush.value = brush ? 1 : 0;
		invalidate();
	});

	const geo = $derived.by(() => {
		const runs = walls.filter((w) => w.pts.length > 1);
		if (!runs.length) return null;
		let quads = 0;
		for (const w of runs) quads += w.pts.length - 1;
		const pos = new Float32Array(quads * 4 * 3);
		const nor = new Float32Array(quads * 4 * 3);
		const rise = new Float32Array(quads * 4);
		const along = new Float32Array(quads * 4);
		const cl = new Float32Array(quads * 4 * 3);
		const cr = new Float32Array(quads * 4 * 3);
		const st = new Float32Array(quads * 4);
		const idx = new Uint32Array(quads * 6);
		const L = new Color();
		const R = new Color();
		let q = 0;
		for (const w of runs) {
			L.set(w.left);
			R.set(w.right);
			let run = 0;
			for (let i = 0; i < w.pts.length - 1; i++, q++) {
				const a = w.pts[i];
				const b = w.pts[i + 1];
				const dx = b[0] - a[0];
				const dz = b[2] - a[2];
				const len = Math.hypot(dx, dz) || 1;
				/* the right-hand normal: d × up */
				const nx = -dz / len;
				const nz = dx / len;
				const corners: [Vec3, number, number][] = [
					[a, 0, run],
					[b, 0, run + len],
					[a, 1, run],
					[b, 1, run + len]
				];
				corners.forEach(([p, r, u], k) => {
					const v = q * 4 + k;
					pos.set(p, v * 3);
					nor.set([nx, 0, nz], v * 3);
					rise[v] = r;
					along[v] = u;
					cl.set([L.r, L.g, L.b], v * 3);
					cr.set([R.r, R.g, R.b], v * 3);
					st[v] = w.strength?.[k % 2 ? i + 1 : i] ?? 0;
				});
				run += len;
				const v = q * 4;
				/* counter-clockwise seen from the right-hand side, so that side is the front */
				idx.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], q * 6);
			}
		}
		const g = new BufferGeometry();
		g.setAttribute('position', new BufferAttribute(pos, 3));
		g.setAttribute('normal', new BufferAttribute(nor, 3));
		g.setAttribute('rise', new BufferAttribute(rise, 1));
		g.setAttribute('along', new BufferAttribute(along, 1));
		g.setAttribute('colorL', new BufferAttribute(cl, 3));
		g.setAttribute('colorR', new BufferAttribute(cr, 3));
		g.setAttribute('strength', new BufferAttribute(st, 1));
		g.setIndex(new BufferAttribute(idx, 1));
		g.computeBoundingSphere();
		return g;
	});
	$effect(() => {
		const g = geo;
		invalidate();
		return () => g?.dispose();
	});
	onDestroy(() => mat.dispose());
</script>

{#if geo}
	<T.Mesh geometry={geo} material={mat} renderOrder={6} frustumCulled={false} />
{/if}
