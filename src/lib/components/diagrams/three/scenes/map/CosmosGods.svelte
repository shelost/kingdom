<script lang="ts" module>
	import type { Vec3 } from '../../kit.svelte';

	/**
	 * Who lives where, by the attire hall's figure ids. The realms follow the world
	 * rule: the Living keep Sobyul with the sky, the sun, the waters and the mountains;
	 * the Dead keep Daebyul and Yumla's court; the Western Heavens keep Hallakgungi on
	 * the flower field; Hanul, above them all, keeps Hannim, with Hwanung and his Three
	 * Divine Ministers on one side and the Heaven–Earth King and his Three Divine
	 * Warriors on the other.
	 */
	export const GOD_REALMS = {
		hanul: ['hwanin', 'hwanung', 'pungbaek', 'usa', 'unsa', 'chunjiwang', 'byeorak', 'beongae', 'hwadeok'],
		living: ['sobyul', 'ibiga', 'haemosu', 'samsin', 'yuhwa', 'habek', 'dragonking', 'rabbitking', 'jeonggyeon', 'sulmun', 'narim', 'hyulle', 'golhwa'],
		heavens: ['hallakgungi'],
		dead: ['daebyul', 'yumla', 'bari', 'gusamsin', 'kangrim', 'haewonmek', 'taripa', 'hyuniong', 'mujangsung']
	} as const;

	/** `fly`: the god is in the air and drifts up and down a little. `scale`: larger than a god's height (the realm rulers). */
	/** `quiet`: the god stands on a natural feature that is already named (a mountain), so the god's own name is not drawn. */
	export type GodSpot = { id: string; at: Vec3; fly?: boolean; scale?: number; quiet?: boolean };
</script>

<script lang="ts">
	/**
	 * The Gods view of the 3D cosmos: the hall of dress's own figures, the same
	 * models as on the attire stage, standing in their realms at map scale, each
	 * with its name. The hall's code is large, so it loads only when this view is on.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import * as THREE from 'three';
	import KitLabel from '../../KitLabel.svelte';
	import { getKit } from '../../kit.svelte';
	import { byId } from '$lib/people';
	import { ambientBeat } from './ambient';
	import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

	let {
		spots,
		height,
		ko = false,
		onwiki = undefined,
		names = true,
		pointer = null,
		hovered = $bindable(null),
		nameBoxes = $bindable([])
	}: {
		/** Names on (the map's Names switch); off, a god is named only while the pointer is on it. */
		names?: boolean;
		/** The pointer on the canvas, in its own pixels. */
		pointer?: { x: number; y: number } | null;
		/** Out: the wiki id of the god under the pointer, for the map's click. */
		hovered?: string | null;
		spots: GodSpot[];
		/** World height of a figure. */
		height: number;
		ko?: boolean;
		onwiki?: (id: string) => void;
		/** Out: where each god's name stands on screen, so the map's own names keep clear of them. */
		nameBoxes?: { x0: number; y0: number; x1: number; y1: number }[];
	} = $props();

	const { invalidate, camera, renderer } = useThrelte();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

	/** Wiki entries whose id differs from the hall's. */
	const WIKI: Record<string, string> = { chunjiwang: 'heavenearthking', sobyul: 'sobyeol', daebyul: 'daebyeol', hallakgungi: 'sara', gusamsin: 'yongnyeo' };
	const wikiOf = (id: string) => {
		const w = WIKI[id] ?? id;
		return byId.has(w) ? w : null;
	};

	/**
	 * A map name, not the hall's full title: "The Dragon King of the East Sea" is the Dragon King here.
	 * The leading "The" goes, then anything after a comma or bracket, then "of …" where two words stand
	 * before it ("Lady of the Right View" keeps its whole name).
	 */
	function shortName(en: string): string {
		const base = en.split(/[,(]/)[0].trim().replace(/^The\s+/, '');
		const of = base.search(/\s+of\s+/);
		return of > 0 && base.slice(0, of).trim().split(/\s+/).length >= 2 ? base.slice(0, of).trim() : base;
	}

	/**
	 * A black outline round every god (Heewon, 2026-12-09), so a figure stands clear of the painted ground
	 * the way an inked figure does: each solid part gets a black shell drawn behind it, pushed out along
	 * its smoothed normals by a fixed share of its distance from the eye, so the line keeps one width on
	 * screen at any zoom, and set back a touch so only the edge of the shape shows. The shell joins the see-through pass like the figure (the relief paints without
	 * a depth test), and is the figure's own, freed with it.
	 */
	const outlineMat = new THREE.ShaderMaterial({
		uniforms: { width: { value: 0.0024 }, push: { value: 0.006 } },
		vertexShader: /* glsl */ `
			uniform float width;
			uniform float push;
			void main() {
				vec4 mv = modelViewMatrix * vec4(position, 1.0);
				vec3 n = normalize(normalMatrix * normal);
				float d = -mv.z;
				mv.xyz += n * width * d;
				/* a little further from the eye than the figure, so a thin sheet (a skirt, a sleeve) hides its
				   own shell face-on and only the edge of the shape shows black */
				mv.z -= push * d;
				gl_Position = projectionMatrix * mv;
			}
		`,
		/* gold, not black (Heewon, 2026-12-10: a golden border so the gods are more visible) */
		fragmentShader: /* glsl */ `void main() { gl_FragColor = vec4(0.98, 0.78, 0.26, 1.0); }`,
		side: THREE.BackSide,
		transparent: true
	});
	onDestroy(() => outlineMat.dispose());
	function outline(group: THREE.Group) {
		const solids: THREE.Mesh[] = [];
		group.traverse((o) => {
			const mesh = o as THREE.Mesh;
			if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh || (mesh as THREE.SkinnedMesh).isSkinnedMesh || !mesh.geometry?.attributes.position) return;
			const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as (THREE.Material & { alphaMap?: unknown; map?: THREE.Texture | null })[];
			/* glass, glow, halos and cut-out cards (hair, flames, nimbus discs) stay unlined: only what reads as a solid body */
			if (mats.some((m) => !m || m.transparent || m.alphaTest > 0 || m.alphaMap || m.blending === THREE.AdditiveBlending)) return;
			/* an open, two-sided cloth (a sash, a sleeve, a skirt's panel) has no inside for a shell to hide in */
			if (mats.some((m) => m.side === THREE.DoubleSide)) return;
			/* a flat sheet has no body to outline: its shell would be a black card behind it */
			const geo = mesh.geometry;
			geo.computeBoundingBox();
			const size = geo.boundingBox!.getSize(new THREE.Vector3());
			const dims = [size.x, size.y, size.z].sort((a, b) => a - b);
			if (dims[0] < dims[2] * 0.04) return;
			solids.push(mesh);
		});
		for (const mesh of solids) shellOf(mesh);
	}
	/** The gold shell of one mesh, hung on it. */
	function shellOf(mesh: THREE.Mesh) {
		let geo: THREE.BufferGeometry;
		try {
			const bare = new THREE.BufferGeometry();
			bare.setAttribute('position', mesh.geometry.attributes.position);
			if (mesh.geometry.index) bare.setIndex(mesh.geometry.index);
			geo = mergeVertices(bare, 1e-4);
			geo.computeVertexNormals();
		} catch {
			return;
		}
		const shell = new THREE.Mesh(geo, outlineMat);
		shell.renderOrder = 4;
		shell.userData.godOutline = true;
		mesh.add(shell);
	}

	/**
	 * What a god rides (Heewon, 2026-12-14: the mythical vehicles on the map): Haemosu stands in his
	 * Five-Dragon Chariot (오룡거) and Bari at the bow of the Soul Dragon Boat (반야용선), where the guide of
	 * the dead stands in the temple paintings. The models are the vehicle hall's own, from Blender, in light
	 * copies of one mesh and one picture (scripts/map-lod-jobs.mjs, `gods`); record, reading and invention
	 * are the hall's (scripts/blender/manifest/vehicles.json).
	 *
	 * The god keeps its size on the map and the vehicle comes down to it: `scale` is the vehicle's size
	 * beside a god 1.7 m tall (the chariot nearly true, so he stands chest-high behind the dragons; the
	 * 16 m boat about a quarter, a boat one can take in at a glance beside the palaces). `deck` is the
	 * height of the floor the god stands on and `fore` how far before the model's middle, both in the
	 * model's metres. `turn` swings god and vehicle together so the vehicle shows its length. `hides` is
	 * the drawn stand-in the god's effects make, put away once the model is here. `rock` is the roll of a
	 * boat on its water, in radians.
	 */
	type Ride = { glb: string; scale: number; deck: number; fore: number; turn: number; hides?: string; rock?: number };
	const RIDES: Record<string, Ride> = {
		haemosu: { glb: '/models/map/gods/five-dragon-chariot.glb', scale: 0.85, deck: 0.86, fore: 0.2, turn: 0.6 },
		bari: { glb: '/models/map/gods/banya-yongseon.glb', scale: 0.45, deck: 1.17, fore: 2.3, turn: -1.0, hides: 'banya-yongseon', rock: 0.03 }
	};
	/** Writes the vehicle's depth before its colour, so its glass shows one layer and not its own inside. */
	const rideDepth = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true });
	onDestroy(() => rideDepth.dispose());
	/** How much of a vehicle shows through it: a little of the gods' glass, its paint still plain. */
	const RIDE_GLASS = 0.88;
	function mount(group: THREE.Group, ride: Ride, tall: number, dead: () => boolean) {
		group.rotation.y += ride.turn;
		void import('$lib/stage/glbSwap')
			.then(({ loadGlb }) => loadGlb(ride.glb))
			.then((scene) => {
				const src = scene?.getObjectByName('body') as THREE.Mesh | undefined;
				if (dead() || !scene || !src?.isMesh) return;
				scene.updateMatrixWorld(true);
				const k = (ride.scale * tall) / 1.7;
				/* the model's own copy of its shape, so freeing this figure leaves the loaded model whole */
				const geo = src.geometry.clone().applyMatrix4(src.matrixWorld);
				geo.translate(0, -ride.deck, -ride.fore);
				geo.scale(k, k, k);
				const mat = (src.material as THREE.MeshStandardMaterial).clone();
				mat.transparent = true;
				mat.opacity = RIDE_GLASS;
				mat.depthWrite = false;
				if (mat.emissive) {
					mat.emissive.lerp(new THREE.Color('#c99a2a'), 0.35);
					mat.emissiveIntensity = Math.max(mat.emissiveIntensity ?? 0, 0.25);
				}
				mat.userData.godOwn = true;
				const body = new THREE.Mesh(geo, mat);
				body.renderOrder = 4.5;
				const depth = new THREE.Mesh(geo, rideDepth);
				depth.renderOrder = 4.4;
				const holder = new THREE.Group();
				holder.name = 'ride';
				holder.add(depth, body);
				for (const o of [body, depth]) o.raycast = () => {};
				shellOf(body);
				if (ride.rock && !still) {
					const roll = ride.rock;
					body.onBeforeRender = () => {
						const t = performance.now() / 1000;
						holder.rotation.z = Math.sin(t * 0.9) * roll;
						holder.rotation.x = Math.sin(t * 0.7 + 1) * roll * 0.6;
					};
				}
				const drawn = ride.hides ? group.getObjectByName(ride.hides) : null;
				if (drawn) drawn.visible = false;
				group.add(holder);
				invalidate();
			});
	}

	/** How much of a god shows through its glass body. */
	const GLASS = 0.58;
	/** A god floats this share of its height above the ground, and bobs a little. */
	const FLOAT = 0.12;

	/** `box`: the figure as made, before its effects, in its own frame; a click is tested against it. */
	type Built = { id: string; group: THREE.Group; en: string; ko: string; tall: number; lit: boolean; box: THREE.Box3 };
	let built = $state.raw<Built[]>([]);
	let gone = false;

	/** Frees what each figure made for itself, its own material copies included; the hall's shared materials stay (a texture is simply re-sent if used again). */
	function free(list: Built[]) {
		const textures = new Set<THREE.Texture>();
		for (const b of list)
			b.group.traverse((o) => {
				const mesh = o as THREE.Mesh;
				mesh.geometry?.dispose();
				const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
				for (const m of mats) {
					for (const v of Object.values(m)) if (v instanceof THREE.Texture) textures.add(v);
					if (m.userData.godOwn) m.dispose();
				}
			});
		textures.forEach((t) => t.dispose());
	}

	/** Rebuilt only when the cast changes, not when the ground under them moves. */
	const cast = $derived(spots.map((s) => s.id).join(','));
	$effect(() => {
		const ids = cast.split(',').filter(Boolean);
		let cancelled = false;
		void Promise.all([import('$lib/stage/build/attireHall'), import('$lib/games/cast/kits'), import('$lib/stage/build/godEffects')]).then(([hall, cast, fx]) => {
			if (cancelled || gone) return;
			const mats = cast.castMats();
			const out: Built[] = [];
			for (const id of ids) {
				const c = hall.castKit(id);
				if (!c) continue;
				const group = c.spec.make(mats);
				const box = new THREE.Box3().setFromObject(group);
				const tall = Math.max(0.5, box.max.y - Math.min(0, box.min.y));
				/* the outline first, so the fire and clouds added next stay soft */
				outline(group);
				// fire, lightning, weather: added after the figure is measured, so they do not change its size
				const lit = !!fx.addGodEffects(id, group);
				/*
				 * Samhan's close relief is a see-through sheet drawn over all the ground without a depth test,
				 * so it would paint over any solid figure. The figure's own copies of its materials join the
				 * see-through pass, where the later order draws it after the relief.
				 */
				group.traverse((o) => {
					o.renderOrder = Math.max(o.renderOrder, 5);
					const mesh = o as THREE.Mesh;
					if (!mesh.material) return;
					/* glass (Heewon, 2026-12-10): the figure is see-through, a faint gold in its glass, so the land shows through it and the gold border reads */
					const own = (m: THREE.Material) => {
						if (m.transparent) return m;
						const c = m.clone() as THREE.MeshStandardMaterial;
						c.transparent = true;
						c.opacity = GLASS;
						c.depthWrite = false;
						if (c.emissive) {
							c.emissive.lerp(new THREE.Color('#c99a2a'), 0.35);
							c.emissiveIntensity = Math.max(c.emissiveIntensity ?? 0, 0.25);
						}
						c.userData.godOwn = true;
						return c;
					};
					mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material);
				});
				out.push({ id, group, en: shortName(c.spec.en), ko: c.spec.ko, tall, lit, box });
				/* after the figure is measured and made glass: what it rides is neither its height nor its hit box */
				const ride = RIDES[id];
				if (ride) mount(group, ride, tall, () => cancelled || gone);
			}
			const old = built;
			built = out;
			free(old);
			invalidate();
		});
		return () => {
			cancelled = true;
		};
	});
	onDestroy(() => {
		gone = true;
		free(built);
	});

	const placed = $derived(
		built
			.map((b) => {
				const s = spots.find((p) => p.id === b.id);
				if (!s) return null;
				const tall = height * (s.scale ?? 1);
				const k = tall / b.tall;
				return { ...b, name: ko ? b.ko : b.en, at: s.at, fly: !!s.fly, k, head: [s.at[0], s.at[1] + tall * (1.04 + FLOAT), s.at[2]] as Vec3, wiki: wikiOf(b.id), big: (s.scale ?? 1) > 1, quiet: !!s.quiet };
			})
			.filter((p) => p !== null)
	);

	/**
	 * The effects move themselves each frame they are drawn, and the flying gods drift;
	 * the map draws on demand, so ask for a frame on the map's shared beat while any are shown.
	 */
	let drift = $state(0);
	const moves = $derived(placed.length > 0);
	/* the ground gods' slow bob is drawn on every other beat of the map's, so the scene is not redrawn at the full rate just for them */
	let skip = false;
	const beat = ambientBeat();
	useTask(
		() => {
			if (!moves || still || document.hidden) return;
			if (!beat()) return;
			if (!placed.some((p) => p.lit || p.fly) && (skip = !skip)) return;
			drift = performance.now() / 1000;
			invalidate();
		},
		{ autoInvalidate: false }
	);
	/**
	 * A click on a figure opens its wiki entry, as a click on its name does. The map
	 * is dragged to turn it, so only a press that ends where it began counts; the
	 * figure is hit by the box it was measured in, not by its flames or clouds.
	 */
	$effect(() => {
		const el = renderer.domElement;
		if (!onwiki) return;
		let down: { x: number; y: number } | null = null;
		const ray = new THREE.Raycaster();
		const hitBox = new THREE.Box3();
		const hit = new THREE.Vector3();
		const press = (e: PointerEvent) => {
			down = { x: e.clientX, y: e.clientY };
		};
		const release = (e: PointerEvent) => {
			if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return void (down = null);
			down = null;
			const r = el.getBoundingClientRect();
			const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
			ray.setFromCamera(ndc, camera.current);
			const from = ray.ray.origin;
			let best: { wiki: string; d: number } | null = null;
			for (const p of placed) {
				if (!p.wiki) continue;
				p.group.updateWorldMatrix(true, false);
				hitBox.copy(p.box).applyMatrix4(p.group.matrixWorld);
				if (!ray.ray.intersectBox(hitBox, hit)) continue;
				const d = hit.distanceTo(from);
				if (!best || d < best.d) best = { wiki: p.wiki, d };
			}
			if (best) onwiki(best.wiki);
		};
		// the stage captures the pointer for its drag, so the release is heard on the window
		el.addEventListener('pointerdown', press);
		window.addEventListener('pointerup', release);
		return () => {
			el.removeEventListener('pointerdown', press);
			window.removeEventListener('pointerup', release);
		};
	});

	/**
	 * Names that would sit on one another step up (or, failing that, down) a line at a time until clear: the
	 * three goddesses at their cave, the river daughters on the Amnok. The larger gods go first.
	 */
	const kit = getKit();
	const nudge = $derived.by(() => {
		const out = new Map<string, number>();
		const boxes: { x0: number; y0: number; x1: number; y1: number }[] = [];
		nudgeBoxes = boxes;
		for (const p of [...placed].filter((p) => !p.quiet).sort((a, b) => Number(b.big) - Number(a.big))) {
			const s = kit.project(p.head);
			/* a gold pill: the name and its padding */
			const w = p.name.length * (p.big ? 6.6 : 5.8) + 20;
			const h = p.big ? 19 : 17;
			for (const dy of [0, -h, -2 * h, h, -3 * h, 2 * h]) {
				const b = { x0: s.x - w / 2, x1: s.x + w / 2, y0: s.y + dy - h / 2, y1: s.y + dy + h / 2 };
				if (boxes.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0)) continue;
				boxes.push(b);
				out.set(p.id, dy);
				break;
			}
		}
		return out;
	});

	let nudgeBoxes: { x0: number; y0: number; x1: number; y1: number }[] = [];
	/** The god whose figure is under the pointer: foot to head on screen, half as wide as tall. */
	const hoverId = $derived.by(() => {
		if (!pointer) return null;
		for (const p of placed) {
			const f = kit.project(bob(p));
			const h = kit.project(p.head);
			const half = Math.max(10, Math.abs(f.y - h.y) * 0.3);
			if (Math.abs(pointer.x - f.x) < half && pointer.y > Math.min(f.y, h.y) - 14 && pointer.y < Math.max(f.y, h.y) + 4) return p.id;
		}
		return null;
	});
	$effect(() => {
		const id = hoverId;
		hovered = id ? (placed.find((p) => p.id === id)?.wiki ?? null) : null;
	});
	$effect(() => {
		void nudge;
		nameBoxes = nudgeBoxes;
	});

	/** A phase of its own for each god, so the floating ones do not bob together. */
	const phase = (id: string) => [...id].reduce((n, c) => n + c.charCodeAt(0), 0);
	const bob = (p: { at: Vec3; fly: boolean; id: string }): Vec3 =>
		p.fly ? [p.at[0], p.at[1] + Math.sin(drift * 0.9 + phase(p.id)) * height * 0.09, p.at[2]] : [p.at[0], p.at[1] + height * FLOAT + Math.sin(drift * 0.8 + phase(p.id)) * height * 0.025, p.at[2]];
</script>

{#each placed as p (p.id)}
	<T.Group position={bob(p)} scale={p.k}>
		<T is={p.group} />
	</T.Group>
	{#if (names && !p.quiet) || hoverId === p.id}
		<KitLabel at={p.head} tone="note" size={p.big ? 'sm' : 'xs'} moveDelay={0} onclick={p.wiki && onwiki ? () => onwiki(p.wiki!) : undefined}>
			<span class="god-name" class:big={p.big} style:translate="0 {nudge.get(p.id) ?? 0}px">{p.name}</span>
		</KitLabel>
	{/if}
{/each}

<style lang="scss">
	/* Mythical: the same gold pill as the holy places, black text, the reader's language alone */
	.god-name {
		display: inline-block;
		white-space: nowrap;
		padding: 0.12em 0.6em 0.16em;
		border-radius: 999px;
		background: var(--myth-foil);
		color: #120c02;
		font-style: normal;
		font-weight: 650;
		letter-spacing: 0.01em;
		box-shadow: 0 0 0 1px var(--myth-edge), inset 0 1px 0 rgb(255 255 255 / 0.55), var(--myth-glow), 0 1px 4px rgb(0 0 0 / 0.45);
		&.big {
			font-weight: 750;
		}
	}
</style>
