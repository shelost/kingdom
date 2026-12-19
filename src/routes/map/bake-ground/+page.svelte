<script lang="ts">
	/**
	 * Dev only: computes the 3D map's ground for every lens and frame, exactly as the map builds it
	 * (`reliefFor` + `morphGeometry`), at the bake's grid step, and posts each to /api/map-ground. Then
	 * `node scripts/bake-map-ground.mjs` hands them to Blender. See src/lib/mapGround.ts.
	 */
	import { dev } from '$app/environment';
	import { onMount } from 'svelte';
	import { FISH_EYES, setCosmosSplit, setFishEye } from '$lib/cosmos';
	import { loadCosmos } from '$lib/cosmosLayer';
	import { loadWorldDem, pangaeaField, reliefFor } from '$lib/worldRelief';
	import { morphGeometry } from '$lib/components/diagrams/three/scenes/map/reliefMesh';
	import { GROUND_ATTRS, GROUND_FRAMES, GROUND_STRIDE } from '$lib/mapGround';

	/** Bytes per request: the dev server keeps request bodies short. A body with no type arrives empty. */
	const PART = 1024 * 1024;
	let lines = $state<string[]>([]);
	let done = $state(false);

	onMount(async () => {
		if (!dev) return;
		const only = new URLSearchParams(location.search).get('lens');
		const [data, dem] = await Promise.all([loadCosmos(), loadWorldDem()]);
		for (const lens of FISH_EYES) {
			if (only && only !== lens.id) continue;
			for (const frame of GROUND_FRAMES) {
				setFishEye(lens.id);
				setCosmosSplit(1);
				const field = reliefFor(data, dem, 'cosmos', 'circles', frame);
				const pangaea = pangaeaField(field, true);
				setCosmosSplit(1);
				const geo = morphGeometry(field, pangaea, GROUND_STRIDE);
				const index = geo.getIndex()!.array;
				const parts = GROUND_ATTRS.map((k) => geo.getAttribute(k));
				const head = {
					name: `${lens.id}-${frame}`,
					key: field.key,
					verts: geo.getAttribute('position').count,
					tris: index.length / 3,
					attrs: GROUND_ATTRS.map((k, i) => ({ k, size: parts[i].itemSize }))
				};
				const blob = new Blob([...parts.map((a) => new Float32Array(a.array as ArrayLike<number>)), new Uint32Array(index as ArrayLike<number>)]);
				const bytes = new Uint8Array(await blob.arrayBuffer());
				let ok = true;
				for (let part = 0, at = 0; at < bytes.length; part++, at += PART) {
					const q = `name=${head.name}&part=${part}` + (part ? '' : `&head=${encodeURIComponent(JSON.stringify(head))}`);
					const r = await fetch(`/api/map-ground?${q}`, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: bytes.slice(at, at + PART) });
					const got = r.ok ? ((await r.json()) as { bytes: number }).bytes : -1;
					if (got !== Math.min(PART, bytes.length - at)) ok = false;
				}
				lines = [...lines, `${head.name}: ${head.verts} vertices, ${head.tris} triangles, ${(bytes.length / 1e6).toFixed(1)} MB ${ok ? '✓' : '✗'}`];
				geo.dispose();
				await new Promise((res) => setTimeout(res, 0));
			}
		}
		done = true;
	});
</script>

<svelte:head><title>Bake the map's ground</title><meta name="robots" content="noindex" /></svelte:head>

<main>
	{#if !dev}
		<p>Only on the dev server.</p>
	{:else}
		<h1>Baking the map's ground</h1>
		<ul>
			{#each lines as l (l)}<li>{l}</li>{/each}
		</ul>
		{#if done}<p id="baked">Done. Now run <code>node scripts/bake-map-ground.mjs</code>.</p>{/if}
	{/if}
</main>

<style>
	main {
		padding: 6rem 2rem;
		font: 14px/1.6 ui-monospace, monospace;
	}
</style>
