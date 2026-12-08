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
		living: ['sobyul', 'ibiga', 'haemosu', 'samsin', 'yuhwa', 'habek', 'dragonking', 'rabbitking', 'jeonggyeon', 'sulmun', 'narim', 'hyulle', 'golhwa', 'hwangnyeo', 'cheongnyeo', 'jeongnyeo', 'baengnyeo', 'heungnyeo'],
		heavens: ['hallakgungi'],
		dead: ['daebyul', 'yumla', 'bari', 'gusamsin', 'kangrim', 'haewonmek', 'taripa', 'hyuniong', 'mujangsung']
	} as const;

	/** `fly`: the god is in the air and drifts up and down a little. `scale`: larger than a god's height (the realm rulers). */
	export type GodSpot = { id: string; at: Vec3; fly?: boolean; scale?: number };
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

	let {
		spots,
		height,
		ko = false,
		onwiki = undefined,
		nameBoxes = $bindable([])
	}: {
		spots: GodSpot[];
		/** World height of a figure. */
		height: number;
		ko?: boolean;
		onwiki?: (id: string) => void;
		/** Out: where each god's name stands on screen, so the map's own names keep clear of them. */
		nameBoxes?: { x0: number; y0: number; x1: number; y1: number }[];
	} = $props();

	const { invalidate, camera, renderer } = useThrelte();

	/** Wiki entries whose id differs from the hall's. */
	const WIKI: Record<string, string> = { chunjiwang: 'heavenearthking', sobyul: 'sobyeol', daebyul: 'daebyeol', hallakgungi: 'sara', gusamsin: 'yongnyeo' };
	const wikiOf = (id: string) => {
		const w = WIKI[id] ?? id;
		return byId.has(w) ? w : null;
	};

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
					const own = (m: THREE.Material) => {
						if (m.transparent) return m;
						const c = m.clone();
						c.transparent = true;
						c.userData.godOwn = true;
						return c;
					};
					mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material);
				});
				out.push({ id, group, en: c.spec.en.split(/[,(]/)[0].trim(), ko: c.spec.ko, tall, lit, box });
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
				return { ...b, name: ko ? b.ko : b.en, at: s.at, fly: !!s.fly, k, head: [s.at[0], s.at[1] + tall * 1.04, s.at[2]] as Vec3, wiki: wikiOf(b.id), big: (s.scale ?? 1) > 1 };
			})
			.filter((p) => p !== null)
	);

	/**
	 * The effects move themselves each frame they are drawn, and the flying gods drift;
	 * the map draws on demand, so ask for a frame on the map's shared beat while any are shown.
	 */
	let drift = $state(0);
	const moves = $derived(placed.some((p) => p.lit || p.fly));
	const beat = ambientBeat();
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		() => {
			if (!moves || still || document.hidden) return;
			if (!beat()) return;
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
		for (const p of [...placed].sort((a, b) => Number(b.big) - Number(a.big))) {
			const s = kit.project(p.head);
			const w = p.name.length * (p.big ? 6.6 : 5.8) + 10;
			const h = p.big ? 16 : 14;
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
	$effect(() => {
		void nudge;
		nameBoxes = nudgeBoxes;
	});

	/** A phase of its own for each god, so the floating ones do not bob together. */
	const phase = (id: string) => [...id].reduce((n, c) => n + c.charCodeAt(0), 0);
	const bob = (p: { at: Vec3; fly: boolean; id: string }): Vec3 =>
		p.fly ? [p.at[0], p.at[1] + Math.sin(drift * 0.9 + phase(p.id)) * height * 0.09, p.at[2]] : p.at;
</script>

{#each placed as p (p.id)}
	<T.Group position={bob(p)} scale={p.k}>
		<T is={p.group} />
	</T.Group>
	<KitLabel at={p.head} tone="note" size={p.big ? 'sm' : 'xs'} moveDelay={0} onclick={p.wiki && onwiki ? () => onwiki(p.wiki!) : undefined}>
		<span class="god-name" style:translate="0 {nudge.get(p.id) ?? 0}px">{p.name}</span>
	</KitLabel>
{/each}

<style>
	.god-name {
		display: inline-block;
		font-weight: 600;
		white-space: nowrap;
	}
</style>
