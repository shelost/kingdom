<script lang="ts">
	import { createGlRenderer, releaseGlRenderer } from '$lib/three/renderer';
	import * as THREE from 'three';
	import type { Attachment } from 'svelte/attachments';
	import { mapCamera, mapGlow, mapNames, nameAlpha, nameRest, paintCells, filmCells, type MapShow } from '$lib/film/mapPlan';
	import { reading } from '$lib/reading.svelte';
	import { arrowLayer, groundMaterial, loadGround, setLook, type Ground } from '$lib/film/three/ground';
	import { buildDescent, type Descent } from '$lib/film/three/descent';
	import { toMapWorld } from '$lib/mapTerrain';

	let { map }: { map: MapShow } = $props();

	/** How far above the ground the wide shot hangs, in world units; a focus divides it by its zoom. */
	const HEIGHT = 15.5;
	/** Ground relief over the map and under the fall. */
	const LIFT = 1.7;

	type Rig = {
		renderer: THREE.WebGLRenderer;
		scene: THREE.Scene;
		camera: THREE.PerspectiveCamera;
		material: THREE.ShaderMaterial;
		state: THREE.DataTexture;
		paint: Float32Array;
		arrows: ReturnType<typeof arrowLayer>;
		ground: Ground;
		descent: Descent | null;
	};

	let rig = $state.raw<Rig | null>(null);
	let w = $state(0);
	let h = $state(0);
	/** Rigs whose shaders have compiled; a waiting map draws once so its first real frame does not stall. */
	const warmed = new WeakSet<Rig>();

	const mount: Attachment<HTMLCanvasElement> = (canvas) => {
		let gone = false;
		let made: Rig | null = null;
		loadGround().then((ground) => {
			if (gone) return;
			const renderer = createGlRenderer(canvas);
			renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
			renderer.outputColorSpace = THREE.SRGBColorSpace;
			renderer.setClearColor(0x000000, 0);
			const scene = new THREE.Scene();
			const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 80);
			const n = filmCells().length;
			const paint = new Float32Array(n * 2 * 4);
			const state = new THREE.DataTexture(paint, n, 2, THREE.RGBAFormat, THREE.FloatType);
			state.magFilter = THREE.NearestFilter;
			state.minFilter = THREE.NearestFilter;
			const material = groundMaterial(ground, state);
			material.uniforms.uLift.value = LIFT;
			const mesh = new THREE.Mesh(ground.geometry, material);
			mesh.frustumCulled = false;
			scene.add(mesh);
			const arrows = arrowLayer(ground);
			scene.add(arrows.mesh);
			made = { renderer, scene, camera, material, state, paint, arrows, ground, descent: null };
			rig = made;
		});
		return () => {
			gone = true;
			if (made) {
				made.descent?.dispose();
				made.material.dispose();
				made.state.dispose();
				made.arrows.mesh.geometry.dispose();
				(made.arrows.mesh.material as THREE.Material).dispose();
				made.renderer.dispose();
				releaseGlRenderer(made.renderer);
			}
			rig = null;
		};
	};

	const target = new THREE.Vector3();

	/* ── names ── the small kingdoms, written over their cells as HTML so the type stays sharp */

	const NAMES = mapNames();
	let ko = $derived(reading.lang === 'ko');
	const tags: (HTMLElement | undefined)[] = [];
	const tag =
		(i: number): Attachment<HTMLElement> =>
		(el) => {
			tags[i] = el;
			return () => {
				tags[i] = undefined;
			};
		};
	/** Where each name's text sits beside its dot (px from the dot to the text's corner), or null when there is no room. */
	type Spot = [number, number] | null;
	const laid = new Map<string, Spot[]>();
	let laidFor = '';
	/** Each name's place on the ground, per rig. */
	const grounded = new WeakMap<Rig, THREE.Vector3[]>();
	const seen = new Float32Array(NAMES.length);
	const v3 = new THREE.Vector3();

	const groundOf = (r: Rig) => {
		let pts = grounded.get(r);
		if (!pts) grounded.set(r, (pts = NAMES.map((n) => r.ground.world(n.x, n.y, LIFT, 0.06))));
		return pts;
	};

	/** A ground point in frame pixels, or null behind the camera or well outside the frame. */
	function onScreen(r: Rig, p: THREE.Vector3, pw: number, ph: number): [number, number] | null {
		v3.copy(p).project(r.camera);
		if (v3.z > 1 || v3.z < -1) return null;
		const x = (v3.x * 0.5 + 0.5) * pw;
		const y = (-v3.y * 0.5 + 0.5) * ph;
		return x < -40 || x > pw + 40 || y < -20 || y > ph + 20 ? null : [x, y];
	}

	/**
	 * Lay the names out once per kind of shot, for the camera where the shot rests: the leagues over the
	 * middle of their lands, then each kingdom's name on whichever side of its dot is free, the oldest first.
	 */
	function layNames(r: Rig, m: MapShow, pw: number, ph: number, korean: boolean): Spot[] {
		const rest = nameRest(m);
		const key = `${m.paint}|${rest ? m.focus : m.from}|${m.paint === 'statelets' && m.from !== m.focus ? 'go' : ''}|${m.lit ?? ''}|${pw}x${ph}|${korean ? 'ko' : 'en'}`;
		const got = laid.get(key);
		if (got) return got;
		const still: MapShow = { ...m, from: rest ? m.focus : m.from, focus: rest ? m.focus : m.from, k: 1, dive: 0, t: 0 };
		poseMap(r, still);
		r.camera.updateMatrixWorld();
		const pts = groundOf(r);
		// which names this shot ever writes: `rise` only lets go of what the shot before it held
		const from: MapShow = m.paint === 'rise' ? { ...still, paint: 'statelets', k: 1 } : still;
		const shows = NAMES.map((n) => nameAlpha(from, n) > 0.02 || nameAlpha({ ...from, k: 0.5 }, n) > 0.02);
		const at = NAMES.map((_, i) => (shows[i] ? onScreen(r, pts[i], pw, ph) : null));
		const boxes: [number, number, number, number][] = [];
		const free = (b: [number, number, number, number]) => b[0] > 4 && b[2] < pw - 4 && b[1] > 4 && b[3] < ph - 4 && !boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
		const out: Spot[] = NAMES.map(() => null);
		// every dot first, so no name is written across another kingdom's mark
		NAMES.forEach((n, i) => {
			const p = at[i];
			if (p && !n.league) boxes.push([p[0] - 4, p[1] - 4, p[0] + 4, p[1] + 4]);
		});
		const order = NAMES.map((_, i) => i).sort((a, b) => NAMES[a].weight - NAMES[b].weight);
		for (const i of order) {
			const p = at[i];
			const text = tags[i]?.querySelector<HTMLElement>('span');
			if (!p || !text) continue;
			const tw = text.offsetWidth + 6;
			const th = text.offsetHeight;
			if (NAMES[i].league) {
				out[i] = [-tw / 2 + 3, -th / 2];
				boxes.push([p[0] - tw / 2, p[1] - th * 0.42, p[0] + tw / 2, p[1] + th * 0.42]);
				continue;
			}
			const g = 7;
			const sides: [number, number][] = [
				[g, -th / 2],
				[-g - tw, -th / 2],
				[-tw / 2, -g - th * 0.86],
				[-tw / 2, g - th * 0.14],
				[g * 0.7, -g * 0.5 - th * 0.86],
				[g * 0.7, g * 0.5 - th * 0.14],
				[-g * 0.7 - tw, -g * 0.5 - th * 0.86],
				[-g * 0.7 - tw, g * 0.5 - th * 0.14]
			];
			for (const [dx, dy] of sides) {
				const b: [number, number, number, number] = [p[0] + dx, p[1] + dy + th * 0.14, p[0] + dx + tw, p[1] + dy + th * 0.86];
				if (!free(b)) continue;
				boxes.push(b);
				out[i] = [dx + 3, dy];
				break;
			}
		}
		laid.set(key, out);
		return out;
	}

	/** Move every name to its dot and set how strongly it is written. Call with the camera posed for the frame. */
	function writeNames(r: Rig | null, m: MapShow | null, spots: Spot[] | null, key: string, pw: number, ph: number) {
		const fresh = key !== laidFor;
		laidFor = key;
		const pts = r ? groundOf(r) : null;
		NAMES.forEach((n, i) => {
			const el = tags[i];
			if (!el) return;
			const p = r && m && pts ? onScreen(r, pts[i], pw, ph) : null;
			const spot = spots?.[i] ?? null;
			let a = p && m ? nameAlpha(m, n) : 0;
			// a kingdom with no room for its name keeps its dot
			if (n.league && !spot) a = 0;
			if (a < 0.004) {
				if (seen[i] !== 0) el.style.opacity = '0';
				seen[i] = 0;
				return;
			}
			if (fresh || seen[i] === 0) {
				el.style.setProperty('--dx', `${spot ? spot[0].toFixed(1) : 0}px`);
				el.style.setProperty('--dy', `${spot ? spot[1].toFixed(1) : 0}px`);
				el.classList.toggle('bare', !spot);
			}
			el.style.transform = `translate(${p![0].toFixed(1)}px, ${p![1].toFixed(1)}px)`;
			el.style.opacity = a.toFixed(3);
			seen[i] = a;
		});
	}

	function poseMap(r: Rig, m: MapShow) {
		const c = mapCamera(m);
		const [x, z] = toMapWorld(c.x, c.y);
		const d = HEIGHT / c.zoom;
		target.set(x, 0.1, z);
		r.camera.position.set(x + Math.sin(c.turn) * Math.sin(c.tilt) * d, Math.cos(c.tilt) * d, z + Math.cos(c.turn) * Math.sin(c.tilt) * d);
		r.camera.up.set(0, 1, 0);
		r.camera.lookAt(target);
		r.camera.fov = 30;
		r.camera.near = 0.05;
		r.camera.far = 80;
		r.camera.updateProjectionMatrix();
	}

	$effect(() => {
		const r = rig;
		const m = map;
		if (!r || !w || !h) return;
		const pw = Math.round(w);
		const ph = Math.round(h);
		const size = r.renderer.getSize(new THREE.Vector2());
		if (size.x !== pw || size.y !== ph) r.renderer.setSize(pw, ph, false);
		r.camera.aspect = pw / ph;
		if (!m.active && warmed.has(r)) return;
		warmed.add(r);
		const u = r.material.uniforms;
		const falling = m.mode === 'descent';
		// laid out before the frame's own pose: laying them borrows the camera
		const naming = !falling && m.names;
		const korean = ko;
		const spots = naming ? layNames(r, m, pw, ph, korean) : null;
		if (falling && !r.descent) {
			r.descent = buildDescent(r.ground, LIFT);
			r.scene.add(r.descent.group);
		}
		if (r.descent) r.descent.group.visible = falling;
		r.arrows.mesh.visible = !falling && !!m.arrows;
		setLook(r.material, falling ? 'dawn' : 'night');
		if (falling) {
			u.uPaint.value = 0;
			u.uGlow.value.w = 0;
			u.uFogRange.value.set(9, 30);
			u.uHole.value.copy(r.descent!.hole);
			r.descent!.update(r.camera, m.k, m.t, m.secs);
		} else {
			u.uHole.value.z = 0;
			paintCells(m, r.paint);
			r.state.needsUpdate = true;
			u.uPaint.value = m.paint === 'none' ? 0 : 1;
			const glow = mapGlow(m);
			u.uGlow.value.set(glow.x, glow.y, glow.r, glow.amount);
			u.uGlowColor.value.set(glow.color);
			u.uFogRange.value.set(17, 40);
			if (m.arrows) r.arrows.update(m, LIFT);
			poseMap(r, m);
		}
		if (naming) r.camera.updateMatrixWorld();
		writeNames(naming ? r : null, m, spots, `${m.paint}|${m.focus}|${m.from}|${m.lit ?? ''}|${pw}x${ph}|${korean}`, pw, ph);
		u.uTime.value = m.t;
		r.renderer.render(r.scene, r.camera);
	});
</script>

<div class={['terrain', { ready: !!rig, sky: map.mode === 'descent' }]} bind:clientWidth={w} bind:clientHeight={h}>
	<canvas {@attach mount}></canvas>
	<div class="names" style:font-size="{w / 100}px" aria-hidden="true">
		{#each NAMES as n, i (n.key)}
			<div class={['name', { league: n.league, ko }]} {@attach tag(i)}>
				{#if !n.league}<i></i>{/if}
				<span>{ko ? n.ko : n.en}</span>
			</div>
		{/each}
	</div>
</div>

<style>
	.terrain {
		position: absolute;
		inset: 0;
		background: radial-gradient(120% 90% at 50% 18%, #18213a 0%, #0a0e19 46%, #04060b 100%);
	}
	.terrain.sky {
		background: #d9cfd2;
	}
	canvas {
		display: block;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 0.6s ease;
	}
	.ready canvas {
		opacity: 1;
	}
	/* 1em is a hundredth of the frame's width, so the type keeps its size against the land */
	.names {
		position: absolute;
		inset: 0;
		overflow: hidden;
		pointer-events: none;
		font-family: Platypi, 'Stele Text', 'Noto Serif KR', serif;
	}
	.name {
		position: absolute;
		left: 0;
		top: 0;
		width: 0;
		height: 0;
		opacity: 0;
		will-change: transform, opacity;
	}
	.name i {
		position: absolute;
		left: -0.17em;
		top: -0.17em;
		width: 0.34em;
		height: 0.34em;
		border-radius: 50%;
		background: #fff3d2;
		box-shadow:
			0 0 0 0.07em rgba(8, 10, 18, 0.85),
			0 0 0.5em rgba(255, 236, 190, 0.7);
	}
	.name span {
		position: absolute;
		left: 0;
		top: 0;
		transform: translate(var(--dx, 0px), var(--dy, 0px));
		white-space: nowrap;
		font-size: 1.05em;
		font-weight: 600;
		line-height: 1.25;
		letter-spacing: 0.01em;
		color: #fff7e4;
		text-shadow:
			0 0 0.18em #04060b,
			0 0 0.36em #04060b,
			0 0 0.7em rgba(4, 6, 11, 0.9),
			0 0.06em 0.12em #000;
	}
	.name.ko span {
		font-size: 1.1em;
		letter-spacing: 0.04em;
	}
	/* A name with no free place keeps its dot alone. Hidden, not removed: its width is still measured when the names are laid out again. The class is set by hand each frame, so the compiler has to be told it is used. */
	.name:global(.bare) span {
		visibility: hidden;
	}
	.name:global(.bare) i {
		opacity: 0.7;
	}
	.name.league span {
		font-size: 1.55em;
		font-weight: 500;
		letter-spacing: 0.34em;
		text-transform: uppercase;
		color: rgba(255, 249, 232, 0.96);
	}
	.name.league.ko span {
		font-size: 1.7em;
		letter-spacing: 0.5em;
	}
</style>
