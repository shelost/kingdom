<script lang="ts" module>
	import type { Vec3 } from '../../kit.svelte';

	/**
	 * Who lives where, by the attire hall's figure ids. The realms follow the world
	 * rule: the Living keep Sobyul with the sky, the sun and life; the Dead keep
	 * Daebyul and Yumla's court; the Western Heavens keep the flower wardens; Hanul,
	 * above them all, keeps the Heaven–Earth King, Hwanung and the Four Furies.
	 * Hannim is not among them: he is not shown before his time.
	 */
	export const GOD_REALMS = {
		hanul: ['chunjiwang', 'hwanung', 'pungudosa', 'beongae', 'byeorak', 'hwadeok'],
		living: ['sobyul', 'ibiga', 'haemosu', 'samsin', 'yuhwa', 'habek', 'dragonking', 'jeonggyeon'],
		heavens: ['hallakgungi', 'saradoryeong', 'rabbitking'],
		dead: ['daebyul', 'yumla', 'bari', 'gusamsin', 'kangrim', 'haewonmek', 'taripa', 'hyuniong', 'mujangsung']
	} as const;

	/** `fly`: the god is in the air and drifts up and down a little. */
	export type GodSpot = { id: string; at: Vec3; fly?: boolean };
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
	import { byId } from '$lib/people';
	import { ambientBeat } from './ambient';

	let {
		spots,
		height,
		ko = false,
		onwiki = undefined
	}: {
		spots: GodSpot[];
		/** World height of a figure. */
		height: number;
		ko?: boolean;
		onwiki?: (id: string) => void;
	} = $props();

	const { invalidate } = useThrelte();

	/** Wiki entries whose id differs from the hall's. Sobyul and Daebyul are looks of Chunchu and Yushin. */
	const WIKI: Record<string, string> = { chunjiwang: 'heavenearthking', sobyul: 'chunchu', daebyul: 'yushin' };
	const wikiOf = (id: string) => {
		const w = WIKI[id] ?? id;
		return byId.has(w) ? w : null;
	};

	type Built = { id: string; group: THREE.Group; en: string; ko: string; tall: number; lit: boolean };
	let built = $state.raw<Built[]>([]);
	let gone = false;

	/** Frees what each figure made for itself; the hall's shared materials stay (a texture is simply re-sent if used again). */
	function free(list: Built[]) {
		const textures = new Set<THREE.Texture>();
		for (const b of list)
			b.group.traverse((o) => {
				const mesh = o as THREE.Mesh;
				mesh.geometry?.dispose();
				const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
				for (const m of mats)
					for (const v of Object.values(m)) if (v instanceof THREE.Texture) textures.add(v);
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
				out.push({ id, group, en: c.spec.en.split(/[,(]/)[0].trim(), ko: c.spec.ko, tall, lit });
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
				const k = height / b.tall;
				return { ...b, name: ko ? b.ko : b.en, at: s.at, fly: !!s.fly, k, head: [s.at[0], s.at[1] + height * 1.04, s.at[2]] as Vec3, wiki: wikiOf(b.id) };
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
	const bob = (p: { at: Vec3; fly: boolean; id: string }): Vec3 =>
		p.fly ? [p.at[0], p.at[1] + Math.sin(drift * 0.9 + p.id.length) * height * 0.06, p.at[2]] : p.at;
</script>

{#each placed as p (p.id)}
	<T.Group position={bob(p)} scale={p.k}>
		<T is={p.group} />
	</T.Group>
	<KitLabel at={p.head} tone="note" size="xs" moveDelay={0} onclick={p.wiki && onwiki ? () => onwiki(p.wiki!) : undefined}>
		<span class="god-name">{p.name}</span>
	</KitLabel>
{/each}

<style>
	.god-name {
		font-weight: 600;
		white-space: nowrap;
	}
</style>
