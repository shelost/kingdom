<script lang="ts">
	/**
	 * Miniatures of the real cities and holy places, tucked into the 3D relief of the
	 * peninsula: Surabol's crescent and its pagoda, Sabi under Busosan, the General's Tomb,
	 * the dolmens, the shrines of the sacred mountains.
	 *
	 * They are sized to the land, small over the whole peninsula (`hold`). The builder's code loads with the 3D
	 * peninsula; a site is built only when it is on screen and nearly big enough to see, one piece
	 * per idle moment, so the building never costs a frame; it comes up out of the ground
	 * as it fades in, and a site long out of view is let go. Hovering a piece names it
	 * and says how sure we are of it; a click opens its wiki entry.
	 */
	import { capitalIn } from '$lib/places';
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import * as THREE from 'three';
	import { cosmosProject, setFishEye, type FishEyeId } from '$lib/cosmos';
	import { toMapWorld } from '$lib/mapTerrain';
	import { sceneSizeStep } from '$lib/mapLod';
	import type { MiniPiece, MiniSite } from '$lib/stage/build/minis';
	import KitLabel from '../../KitLabel.svelte';
	import { getKit, type Vec3 } from '../../kit.svelte';

	let {
		active,
		year,
		fish,
		ground,
		ko = false,
		onwiki = undefined,
		boost = 1,
		onsite = undefined,
		footprints = $bindable([])
	}: {
		/** Out: each site's middle and reach on the world plane, so the other layers' signs and walkers stand clear of it. */
		footprints?: { id: string; c: [number, number]; r: number; capital: boolean }[];
		/** The 3D peninsula is up and nothing else wants the ground (the stage picker, the beginning). */
		active: boolean;
		year: number;
		/** The map's fish-eye, so the sites stand where the warped sheet puts them. */
		fish: FishEyeId;
		/** World height of the drawn ground at a world x, z, never under the sea. A new function means the ground moved. */
		ground: (wx: number, wz: number) => number;
		ko?: boolean;
		onwiki?: (id: string) => void;
		/** Every site this many times its usual size on screen. */
		boost?: number;
		/** A click on a site: true if it opened something (its 3D site), else the wiki has it. */
		onsite?: (id: string) => boolean;
	} = $props();

	const kit = getKit();
	const { invalidate, camera, renderer } = useThrelte();

	type Mod = typeof import('$lib/stage/build/minis');
	let mod = $state.raw<Mod | null>(null);
	let asked = false;
	/** The builder's code loads once the 3D peninsula is up. */
	$effect(() => {
		if (!active || asked) return;
		asked = true;
		void import('$lib/stage/build/minis').then((m) => (mod = m));
	});

	/**
	 * The towns are sized to the land, not the screen (`sceneSize` in mapLod.ts, Heewon 2026-12-09): small
	 * over the whole peninsula, as large as a view of the south shows them, a little less on the ground
	 * closer in. The scale moves in steps of an eighth of a doubling, so the pieces are laid on the ground
	 * again only a few times over a zoom, never every frame.
	 */
	const HOLD = 4;
	/**
	 * The seat of a crown that year stands larger (Heewon, 2026-12-09: "make the capital city 3d dioramas larger
	 * and more prominent"). Years are the record's (Samguk Sagi), Gaya's the league's own reckoning.
	 */
	const CAPITAL_BOOST = 1.8;
	/* the seats of power, one table for the whole map (`capitalIn` in places.ts) */
	const capitalNow = (id: string) => capitalIn(id, year);
	const hold = $derived(HOLD * sceneSizeStep(kit.zoom.k));

	/** Where each site and piece stands on the world plane, and its two scales in world units. */
	type Anchor = {
		site: MiniSite;
		c: [number, number];
		/** World units per true metre here. */
		m2w: number;
		/** World units per plan metre (the plan spread) and per model metre. */
		plan: number;
		model: number;
		/** Each piece's world x, z. */
		spots: [number, number][];
		/** World radius that holds the whole site. */
		reach: number;
	};
	const anchors = $derived.by((): Anchor[] => {
		if (!mod) return [];
		setFishEye(fish);
		const m = mod;
		return m.MINI_SITES.map((site) => {
			const c = toMapWorld(...cosmosProject(...site.at));
			const d = 0.02;
			const e = toMapWorld(...cosmosProject(site.at[0] + d, site.at[1]));
			const m2w = Math.hypot(e[0] - c[0], e[1] - c[1]) / (d * 111320 * Math.cos((site.at[1] * Math.PI) / 180));
			const cap = capitalNow(site.id) ? CAPITAL_BOOST : 1;
			const spread = (site.spread ?? m.MINI_SPREAD) * boost * hold * cap;
			const model = m2w * (site.model ?? m.MINI_MODEL) * boost * hold * cap;
			const spots = site.pieces.map((p) => {
				const w = toMapWorld(...cosmosProject(...p.at));
				return [c[0] + (w[0] - c[0]) * spread, c[1] + (w[1] - c[1]) * spread] as [number, number];
			});
			const far = Math.max(0, ...spots.map((s) => Math.hypot(s[0] - c[0], s[1] - c[1])));
			const big = Math.max(...site.pieces.map((p) => p.scale ?? 1));
			return { site, c, m2w, plan: m2w * spread, model, spots, reach: far + Math.max(800 * m2w * spread, 90 * model * big) };
		});
	});

	/** The sites drawn now (a site too small on screen to be built keeps no ground for itself). */
	let shownIds = $state<string>('');
	$effect(() => {
		const m = mod;
		const shown = new Set(shownIds.split('|'));
		/* the ground a site's pieces stand on this year (its culling reach is far wider) */
		footprints =
			active && m
				? anchors
						.filter((a) => shown.has(a.site.id) && a.site.pieces.some((p) => m.inEra(p.era, year)))
						.map((a) => {
							const far = Math.max(0, ...a.spots.map((q) => Math.hypot(q[0] - a.c[0], q[1] - a.c[1])));
							return { id: a.site.id, c: a.c, r: far * 1.1 + a.model * 45, capital: capitalNow(a.site.id) };
						})
				: [];
	});

	/* —————————————— what is built —————————————— */

	/** A built piece; a model's soft shadow lies on the ground under it, so it sits in the land and does not float over it. */
	type Part = { piece: MiniPiece; mesh: THREE.Mesh; base: Float32Array | null; shadow: THREE.Mesh | null; sbase: Float32Array | null };
	type Live = {
		id: string;
		group: THREE.Group;
		material: THREE.MeshStandardMaterial;
		shade: THREE.MeshBasicMaterial;
		/** The materials of the pieces that have a Blender model: they fade with the site. */
		baked: THREE.Material[];
		parts: Part[];
		/** Pieces still to build. */
		todo: MiniPiece[];
		/** 0 hidden … 1 shown, eased toward `on`. */
		fade: number;
		on: boolean;
		/** When it was last wanted on screen. */
		seen: number;
	};
	const live = new Map<string, Live>();
	const root = new THREE.Group();
	root.name = 'map-minis';
	/** Bumped when something is built or let go, so the hover and era passes see it. */
	let version = $state(0);

	function bring(a: Anchor): Live {
		let l = live.get(a.site.id);
		if (l) return l;
		/* a warm grey over the models' own colours, so painted toys settle into the land's tones instead of standing on it */
		const material = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#efe8da', roughness: 0.9, metalness: 0, transparent: true, opacity: 0, side: THREE.DoubleSide });
		const shade = new THREE.MeshBasicMaterial({
			/* a contact shadow in the earth's own brown, not a dark plate under the model */
			color: '#3a2e20',
			vertexColors: true,
			transparent: true,
			opacity: 0,
			/* the drawn relief stands a hair above the sampled ground, so the shade is laid over it, after the land and before the models */
			depthTest: false,
			depthWrite: false,
			toneMapped: false
		});
		const group = new THREE.Group();
		group.visible = false;
		root.add(group);
		l = { id: a.site.id, group, material, shade, baked: [], parts: [], todo: [...a.site.pieces], fade: 0, on: false, seen: performance.now() };
		live.set(a.site.id, l);
		return l;
	}

	function letGo(l: Live) {
		root.remove(l.group);
		for (const p of l.parts) {
			p.mesh.geometry.dispose();
			p.shadow?.geometry.dispose();
		}
		l.material.dispose();
		l.shade.dispose();
		for (const m of l.baked) m.dispose();
		live.delete(l.id);
		version++;
	}

	/**
	 * A soft oval of shade under a model, a little wider than its footprint and fading to nothing at
	 * the rim, in model metres. Alpha rides in the colour, so one draw lays every shadow of a site.
	 */
	function shadowOf(g: THREE.BufferGeometry): THREE.BufferGeometry | null {
		const bb = g.boundingBox;
		if (!bb) return null;
		const cx = (bb.min.x + bb.max.x) / 2;
		const cz = (bb.min.z + bb.max.z) / 2;
		const rx = ((bb.max.x - bb.min.x) / 2) * 1.45 + 4;
		const rz = ((bb.max.z - bb.min.z) / 2) * 1.45 + 4;
		const rings = [0, 0.45, 0.75, 1];
		const alpha = [0.6, 0.42, 0.15, 0];
		const seg = 28;
		const pos: number[] = [];
		const col: number[] = [];
		for (let r = 0; r < rings.length; r++)
			for (let s = 0; s < seg; s++) {
				const t = (s / seg) * Math.PI * 2;
				pos.push(cx + Math.cos(t) * rx * rings[r], 0, cz + Math.sin(t) * rz * rings[r]);
				col.push(1, 1, 1, alpha[r]);
			}
		const idx: number[] = [];
		for (let r = 0; r < rings.length - 1; r++)
			for (let s = 0; s < seg; s++) {
				const a = r * seg + s;
				const b = r * seg + ((s + 1) % seg);
				const c = (r + 1) * seg + s;
				const d = (r + 1) * seg + ((s + 1) % seg);
				idx.push(a, b, c, b, d, c);
			}
		const out = new THREE.BufferGeometry();
		out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		out.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
		out.setIndex(idx);
		return out;
	}

	/** Lay vertices on the ground: plan x, z turned by `rot` and scaled by `k` round the point, heights `lift` above the relief times `up`. */
	function conform(mesh: THREE.Mesh, base: Float32Array, wx: number, wz: number, rot: number, k: number, up: number, lift: number) {
		const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
		const arr = pos.array as Float32Array;
		const cr = Math.cos(rot);
		const sr = Math.sin(rot);
		for (let v = 0; v < pos.count; v++) {
			const x = base[v * 3];
			const y = base[v * 3 + 1];
			const z = base[v * 3 + 2];
			const X = wx + (x * cr + z * sr) * k;
			const Z = wz + (-x * sr + z * cr) * k;
			arr[v * 3] = X;
			arr[v * 3 + 1] = ground(X, Z) + y * up + lift;
			arr[v * 3 + 2] = Z;
		}
		pos.needsUpdate = true;
		mesh.geometry.computeBoundingSphere();
		mesh.geometry.computeBoundingBox();
	}

	/**
	 * Where a model's foot goes: the lowest ground under its footprint (its four corners and its middle),
	 * a little lower still, so on a slope it is cut into the hill the way a real terrace is, and no corner
	 * of it ever hangs in the air.
	 */
	function seat(g: THREE.BufferGeometry, wx: number, wz: number, rot: number, k: number): number {
		const bb = g.boundingBox;
		let low = ground(wx, wz);
		if (bb) {
			const cr = Math.cos(rot);
			const sr = Math.sin(rot);
			for (const [x, z] of [
				[bb.min.x, bb.min.z],
				[bb.max.x, bb.min.z],
				[bb.min.x, bb.max.z],
				[bb.max.x, bb.max.z]
			])
				low = Math.min(low, ground(wx + (x * cr + z * sr) * k, wz + (-x * sr + z * cr) * k));
		}
		return low - k * 1.2;
	}

	/** Stand a site's pieces on the ground: buildings at their point, walls and ponds vertex by vertex. */
	function place(l: Live, a: Anchor, parts = l.parts) {
		for (const p of parts) {
			const i = a.site.pieces.indexOf(p.piece);
			const [wx, wz] = a.spots[i];
			const rot = ((180 - (p.piece.face ?? 180)) * Math.PI) / 180;
			if (!p.base) {
				const k = a.model * (p.piece.scale ?? 1);
				p.mesh.position.set(wx, seat(p.mesh.geometry, wx, wz, rot, k), wz);
				p.mesh.rotation.y = rot;
				p.mesh.scale.setScalar(k);
				if (p.shadow && p.sbase) conform(p.shadow, p.sbase, wx, wz, rot, k, 0, k * 0.4);
				continue;
			}
			const k = a.model * (p.piece.scale ?? 1);
			conform(p.mesh, p.base, wx, wz, rot, a.plan, k, 0);
		}
	}

	/**
	 * A piece's Blender model, once it arrives: it takes the code piece's place at the code piece's own
	 * height and footing (the two are built to the same survey, so the fit only settles small differences),
	 * with a material of its own that fades with the site.
	 */
	function bake(l: Live, part: Part, path: string) {
		void import('$lib/stage/glbSwap')
			.then(({ loadGlb }) => loadGlb(path))
			.then((scene) => {
				const src = scene?.getObjectByName('body') as THREE.Mesh | undefined;
				if (gone || !scene || !src?.isMesh || live.get(l.id) !== l || !l.parts.includes(part)) return;
				scene.updateMatrixWorld(true);
				const old = part.mesh.geometry;
				const was = old.boundingBox;
				const g = src.geometry.clone().applyMatrix4(src.matrixWorld);
				g.computeBoundingBox();
				const now = g.boundingBox;
				if (!was || !now) return;
				const k = (was.max.y - was.min.y) / (now.max.y - now.min.y);
				g.translate(-(now.min.x + now.max.x) / 2, -now.min.y, -(now.min.z + now.max.z) / 2);
				g.scale(k, k, k);
				g.translate((was.min.x + was.max.x) / 2, was.min.y, (was.min.z + was.max.z) / 2);
				g.computeBoundingBox();
				g.computeBoundingSphere();
				const m = (src.material as THREE.MeshStandardMaterial).clone();
				m.transparent = true;
				m.opacity = l.material.opacity;
				l.baked.push(m);
				part.mesh.geometry = g;
				part.mesh.material = m;
				old.dispose();
				version++;
				invalidate();
			});
	}

	/* —————————————— building in idle time —————————————— */

	const idle: (fn: () => void) => void =
		typeof requestIdleCallback === 'function' ? (fn) => requestIdleCallback(fn, { timeout: 250 }) : (fn) => setTimeout(fn, 30);
	let working = false;
	let gone = false;

	/** One piece per idle moment, nearest the middle of the screen first. */
	function work() {
		if (working || gone) return;
		const next = [...live.values()].filter((l) => l.on && l.todo.length).sort((x, y) => y.seen - x.seen)[0] ?? [...live.values()].find((l) => l.todo.length);
		if (!next || !mod) return;
		working = true;
		idle(() => {
			working = false;
			if (gone || !mod || !live.has(next.id)) return;
			const piece = next.todo.shift();
			const a = anchors.find((x) => x.site.id === next.id);
			if (piece && a) {
				const geometry = mod.buildPiece(a.site, piece);
				if (geometry) {
					const mesh = new THREE.Mesh(geometry, next.material);
					mesh.renderOrder = 5;
					mesh.matrixAutoUpdate = true;
					const base = piece.lay === 'ground' ? (geometry.getAttribute('position').array as Float32Array).slice() : null;
					const sg = piece.lay === 'model' ? shadowOf(geometry) : null;
					const shadow = sg ? new THREE.Mesh(sg, next.shade) : null;
					if (shadow) {
						shadow.renderOrder = 4;
						shadow.raycast = () => {};
						next.group.add(shadow);
					}
					const part = { piece, mesh, base, shadow, sbase: sg ? (sg.getAttribute('position').array as Float32Array).slice() : null };
					next.parts.push(part);
					next.group.add(mesh);
					mesh.visible = mod.inEra(piece.era, year);
					if (shadow) shadow.visible = mesh.visible;
					place(next, a, [part]);
					if (piece.glb && piece.lay === 'model') bake(next, part, piece.glb);
					version++;
					invalidate();
				}
			}
			work();
		});
	}

	/* —————————————— what is on screen —————————————— */

	const v = new THREE.Vector3();
	let lastLook = 0;
	const LET_GO_MS = 25_000;
	const KEEP = 10;
	useTask(
		() => {
			const now = performance.now();
			let moving = false;
			for (const l of live.values()) {
				const target = l.on && l.parts.length ? 1 : 0;
				if (l.fade !== target) {
					l.fade = target > l.fade ? Math.min(1, l.fade + 0.06) : Math.max(0, l.fade - 0.09);
					moving = true;
				}
				const e = 1 - (1 - l.fade) ** 3;
				l.material.opacity = e;
				for (const m of l.baked) m.opacity = e;
				l.shade.opacity = e * 0.42;
				l.group.visible = l.fade > 0.001;
				const a = anchors.find((x) => x.site.id === l.id);
				l.group.position.y = a ? -(1 - e) * a.model * 14 : 0;
			}
			if (moving) invalidate();
			if (now - lastLook < 160) return;
			lastLook = now;
			look(now);
		},
		{ autoInvalidate: false }
	);

	/** Which sites the reader could see now: on screen and big enough to be more than a speck. */
	function look(now: number) {
		if (!active || !mod) {
			for (const l of live.values()) l.on = false;
			if (shownIds) shownIds = '';
			return;
		}
		const cam = camera.current;
		const { width, height } = kit.size;
		const px = (p: THREE.Vector3) => [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * height];
		for (const a of anchors) {
			const y = ground(a.c[0], a.c[1]);
			const [sx, sy] = px(v.set(a.c[0], y, a.c[1]).project(cam));
			const [ex, ey] = px(v.set(a.c[0] + a.reach, y, a.c[1]).project(cam));
			const [nx, ny] = px(v.set(a.c[0], y, a.c[1] + a.reach).project(cam));
			const r = Math.max(Math.hypot(ex - sx, ey - sy), Math.hypot(nx - sx, ny - sy));
			const near = sx > -r && sx < width + r && sy > -r && sy < height + r;
			/* a site is built a little before it is shown, so it is ready by the time it would be seen */
			const soon = near && r > 34;
			const on = near && r > 52;
			const l = soon ? bring(a) : live.get(a.site.id);
			if (!l) continue;
			if (soon) l.seen = now;
			l.on = on;
			if (import.meta.env.DEV) l.group.userData.r = r;
		}
		const ids = [...live.values()].filter((l) => l.on).map((l) => l.id).sort().join('|');
		if (ids !== shownIds) shownIds = ids;
		const idleSites = [...live.values()].filter((l) => !l.on && now - l.seen > LET_GO_MS).sort((x, y) => x.seen - y.seen);
		while (live.size > KEEP && idleSites.length) letGo(idleSites.shift()!);
		work();
	}

	/* the ground moved (the close relief came in, the fish-eye changed): stand everything again */
	$effect(() => {
		void ground;
		const list = anchors;
		for (const l of live.values()) {
			const a = list.find((x) => x.site.id === l.id);
			if (a) place(l, a);
		}
		invalidate();
	});

	/* a piece stands only in its own years */
	$effect(() => {
		void version;
		const m = mod;
		if (!m) return;
		for (const l of live.values())
			for (const p of l.parts) {
				p.mesh.visible = m.inEra(p.piece.era, year);
				if (p.shadow) p.shadow.visible = p.mesh.visible;
			}
		invalidate();
	});

	$effect(() => {
		if (!active) invalidate();
	});

	if (import.meta.env.DEV && typeof window !== 'undefined')
		(window as unknown as { __minis: unknown }).__minis = { live, root, anchors: () => anchors, mod: () => mod, active: () => active, zoom: () => kit.zoom, camera: () => camera.current, size: () => kit.size };

	onDestroy(() => {
		gone = true;
		for (const l of [...live.values()]) letGo(l);
	});

	/* —————————————— hover and click —————————————— */

	let hover = $state.raw<{ site: MiniSite; piece: MiniPiece; at: Vec3 } | null>(null);
	const ray = new THREE.Raycaster();

	function pick(e: PointerEvent): { site: MiniSite; piece: MiniPiece; at: Vec3 } | null {
		const shown = [...live.values()].filter((l) => l.fade > 0.5);
		if (!shown.length) return null;
		const r = renderer.domElement.getBoundingClientRect();
		ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera.current);
		const meshes = shown.flatMap((l) => l.parts.filter((p) => p.mesh.visible).map((p) => p.mesh));
		const hit = ray.intersectObjects(meshes, false)[0];
		if (!hit) return null;
		for (const l of shown) {
			const part = l.parts.find((p) => p.mesh === hit.object);
			if (!part) continue;
			const site = anchors.find((a) => a.site.id === l.id)?.site;
			if (!site) return null;
			const box = (hit.object as THREE.Mesh).geometry.boundingBox;
			const top = box ? new THREE.Vector3(0, box.max.y, 0).applyMatrix4(hit.object.matrixWorld).y : hit.point.y;
			return { site, piece: part.piece, at: [hit.point.x, Math.max(hit.point.y, top), hit.point.z] };
		}
		return null;
	}

	$effect(() => {
		const el = renderer.domElement;
		let down: { x: number; y: number } | null = null;
		let last = 0;
		const move = (e: PointerEvent) => {
			if (e.buttons || performance.now() - last < 110 || !live.size) return;
			last = performance.now();
			const h = pick(e);
			if (h?.piece !== hover?.piece) hover = h;
			el.style.cursor = h && (onsite || ((h.piece.wiki ?? h.site.wiki) && onwiki)) ? 'pointer' : '';
		};
		const leave = () => {
			hover = null;
		};
		const press = (e: PointerEvent) => {
			down = { x: e.clientX, y: e.clientY };
		};
		const release = (e: PointerEvent) => {
			if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return void (down = null);
			down = null;
			const h = pick(e);
			if (h && onsite?.(h.site.id)) return;
			const wiki = h ? (h.piece.wiki ?? h.site.wiki) : undefined;
			if (wiki && onwiki) onwiki(wiki);
		};
		el.addEventListener('pointermove', move);
		el.addEventListener('pointerleave', leave);
		el.addEventListener('pointerdown', press);
		// the stage captures the pointer for its drag, so the release is heard on the window
		window.addEventListener('pointerup', release);
		return () => {
			el.removeEventListener('pointermove', move);
			el.removeEventListener('pointerleave', leave);
			el.removeEventListener('pointerdown', press);
			window.removeEventListener('pointerup', release);
			el.style.cursor = '';
		};
	});

	const status = $derived(hover && mod ? mod.MINI_STATUS[hover.piece.status] : null);
</script>

<T is={root} />

{#if hover && status}
	<KitLabel at={hover.at} tone="note" size="sm" moveDelay={0}>
		<span class="mini-card">
			<b>{ko ? hover.site.ko : hover.site.en}</b>
			<span class="what">{hover.piece.what}</span>
			<span class={['basis', hover.piece.status]}>{ko ? status.ko : status.en}</span>
		</span>
	</KitLabel>
{/if}

<style>
	.mini-card {
		display: flex;
		flex-direction: column;
		gap: 0.2em;
		max-width: 17em;
		padding: 0.15em 0.1em;
		white-space: normal;
		text-align: left;
		line-height: 1.25;
		pointer-events: none;
	}
	b {
		font-family: var(--serif);
		font-size: 1.05em;
	}
	.what {
		font-size: 0.86em;
		opacity: 0.85;
	}
	.basis {
		align-self: flex-start;
		margin-top: 0.15em;
		padding: 0.05em 0.5em;
		border-radius: 99px;
		font-size: 0.72em;
		font-weight: 650;
		letter-spacing: 0.03em;
		background: rgb(255 255 255 / 0.12);
	}
	.basis.standing {
		background: #2f7d4f;
		color: #fff;
	}
	.basis.excavated {
		background: #8a6a3a;
		color: #fff;
	}
	.basis.recorded {
		background: #3b5f8f;
		color: #fff;
	}
	.basis.legend {
		background: #7a3fa0;
		color: #fff;
	}
	.basis.placed {
		background: #5d5d66;
		color: #fff;
	}
</style>
