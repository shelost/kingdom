<script lang="ts">
	/**
	 * The peninsula painted as a scroll: the sculpted region (`mapScroll.ts`) as a mesh of its own, the rest
	 * of the close relief sketched round it, water and land one opaque sheet that ends in bare paper, and
	 * the stands of trees. It stands in for the coloured relief (CosmosLayer keeps the names).
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy, untrack } from 'svelte';
	import {
		BufferGeometry,
		CanvasTexture,
		DataTexture,
		Float32BufferAttribute,
		InstancedBufferAttribute,
		InstancedBufferGeometry,
		LinearFilter,
		LinearMipmapLinearFilter,
		NoColorSpace,
		RedFormat,
		RGFormat,
		RGBAFormat,
		TextureLoader,
		UnsignedByteType,
		type Texture
	} from 'three';
	import { fishEye, fishScale, setFishEye, unfishFast, type FishEyeId } from '$lib/cosmos';
	import { paintCosmos, paintWidth, shoreMask, type CosmosData } from '$lib/cosmosLayer';
	import { mapPalette, toMapWorld } from '$lib/mapTerrain';
	import { SCROLL_FILES, SCROLL_PAPER, SCROLL_REGION, scrollHeight, scrollSketch, type ScrollLand } from '$lib/mapScroll';
	import type { ReliefField, Season } from '$lib/worldRelief';
	import { getKit } from '../../../kit.svelte';
	import { ambientBeat } from '../ambient';
	import { fieldGeometry } from '../reliefMesh';
	import { scrollGroundMaterial, scrollTreeMaterial, scrollUniforms } from './materials';
	import { Color } from 'three';

	let {
		year,
		data,
		inset,
		land,
		lift,
		fish,
		paint = 4096,
		rivers = true,
		washes = true,
		peoples = true,
		trees = true,
		season = 'summer',
		campsWalk = false
	}: {
		year: number;
		data: CosmosData | null;
		/** The close relief already laid down for the scroll (`scrollField`). */
		inset: ReliefField | null;
		land: ScrollLand | null;
		lift: number;
		fish: FishEyeId;
		paint?: number;
		rivers?: boolean;
		washes?: boolean;
		peoples?: boolean;
		trees?: boolean;
		season?: Season;
		campsWalk?: boolean;
	} = $props();

	const kit = getKit();
	const { invalidate, renderer, size } = useThrelte();
	const uniforms = scrollUniforms();
	const around = scrollGroundMaterial(uniforms, false);
	const region = scrollGroundMaterial(uniforms, true);
	const treeMat = scrollTreeMaterial(uniforms);

	$effect(() => {
		uniforms.uTall.value = $size.height * renderer.getPixelRatio();
		invalidate();
	});

	/* —— the painted files —— */
	const own: Texture[] = [];
	const loader = new TextureLoader();
	const load = (url: string, set: (t: Texture) => void, one = false) =>
		loader.loadAsync(url).then((t) => {
			t.colorSpace = NoColorSpace;
			if (one) t.format = RedFormat;
			t.generateMipmaps = true;
			t.minFilter = LinearMipmapLinearFilter;
			t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
			t.needsUpdate = true;
			own.push(t);
			set(t);
			invalidate();
		});
	let painted = $state(false);
	void Promise.all([
		load(SCROLL_FILES.ink, (t) => (uniforms.uInk.value = t), true),
		load(SCROLL_FILES.masks, (t) => (uniforms.uMasks.value = t)),
		load(SCROLL_FILES.trees, (t) => {
			t.format = RGBAFormat;
			uniforms.uTree.value = t;
		})
	]).then(
		() => (painted = true),
		() => {}
	);
	const ready = $derived(painted && !!land);
	$effect(() => {
		uniforms.uReady.value = ready ? 1 : 0;
		invalidate();
	});
	$effect(() => {
		const night = !kit.palette.light;
		uniforms.uNight.value = night ? 1 : 0;
		const n = new Color().setStyle(night ? SCROLL_PAPER.dark : SCROLL_PAPER.light, 'srgb-linear');
		uniforms.uPaper.value.copy(n);
		uniforms.uWash.value = night ? 0.5 : 0.3;
		invalidate();
	});

	/* —— the nations and the water, painted flat: colour on land, nothing where there is water —— */
	const sheet = document.createElement('canvas');
	let paintTex: CanvasTexture | null = null;
	$effect(() => {
		setFishEye(fish);
		if (!data || !inset) return;
		const box = inset.box;
		const light = kit.palette.light;
		const changed = paintCosmos(sheet, data, {
			year,
			pal: { ...mapPalette(light), wash: 0.9 },
			light,
			width: paintWidth(box, paint),
			scope: 'samhan',
			frame: box,
			relief: null,
			elevation: false,
			nature: false,
			mythic: false,
			rivers,
			washes,
			peoples,
			season,
			campsWalk,
			scroll: true
		});
		uniforms.uSheet.value.set(box.x, box.y, box.w, box.h);
		if (!changed && paintTex) return;
		if (paintTex) paintTex.needsUpdate = true;
		else {
			paintTex = new CanvasTexture(sheet);
			paintTex.colorSpace = NoColorSpace;
			paintTex.premultiplyAlpha = true;
			paintTex.anisotropy = 4;
			uniforms.uPaint.value = paintTex;
		}
		invalidate();
	});

	const bytes = (d: Uint8Array, w: number, h: number, two = false) => {
		const t = new DataTexture(d, w, h, two ? RGFormat : RedFormat, UnsignedByteType);
		t.magFilter = LinearFilter;
		t.minFilter = LinearFilter;
		t.unpackAlignment = 1;
		t.needsUpdate = true;
		return t;
	};
	$effect(() => {
		setFishEye(fish);
		const f = inset;
		if (!data || !f) return;
		/* land nearby, blurred over about the same stretch of water at every zoom */
		const long = Math.max(256, Math.min(2048, Math.round((f.box.w / 6) * 8)));
		const { near } = shoreMask(data, f.box, long);
		const n = bytes(near.data, near.w, near.h);
		const s = bytes(scrollSketch(f), f.nx, f.ny, true);
		uniforms.uNear.value = n;
		uniforms.uSketch.value = s;
		invalidate();
		return () => {
			n.dispose();
			s.dispose();
		};
	});

	/* —— the ground —— */
	const outer = $derived.by(() => {
		setFishEye(fish);
		if (!inset) return null;
		const f = inset;
		const geo = fieldGeometry(f, 'circles', f.nx > 900 ? 2 : 1);
		geo.deleteAttribute('normal');
		geo.deleteAttribute('shelf');
		const uv = geo.getAttribute('uv');
		const flat = new Float32Array(uv.count * 2);
		for (let i = 0; i < uv.count; i++) {
			const [x, y] = unfishFast(f.box.x + uv.getX(i) * f.box.w, f.box.y + (1 - uv.getY(i)) * f.box.h);
			flat[i * 2] = x;
			flat[i * 2 + 1] = y;
		}
		geo.setAttribute('flat2', new Float32BufferAttribute(flat, 2));
		return geo;
	});
	$effect(() => {
		const g = outer;
		invalidate();
		return () => g?.dispose();
	});

	/** The sculpted region: built once for a fish-eye, whatever the zoom; only its place on the painted sheet moves. */
	const inner = $derived.by(() => {
		setFishEye(fish);
		if (!land) return null;
		const R = SCROLL_REGION;
		const n = R.nx * R.ny;
		const pos = new Float32Array(n * 3);
		const flat = new Float32Array(n * 2);
		for (let j = 0; j < R.ny; j++)
			for (let i = 0; i < R.nx; i++) {
				const p = j * R.nx + i;
				const x = R.x + (i / (R.nx - 1)) * R.w;
				const y = R.y + (j / (R.ny - 1)) * R.h;
				const [wx, wz] = toMapWorld(...fishEye(x, y));
				pos[p * 3] = wx;
				pos[p * 3 + 1] = scrollHeight(land, x, y) ?? 0;
				pos[p * 3 + 2] = wz;
				flat[p * 2] = x;
				flat[p * 2 + 1] = y;
			}
		const idx = new Uint32Array((R.nx - 1) * (R.ny - 1) * 6);
		let o = 0;
		for (let j = 0; j < R.ny - 1; j++)
			for (let i = 0; i < R.nx - 1; i++) {
				const a = j * R.nx + i;
				idx.set([a, a + R.nx, a + 1, a + 1, a + R.nx, a + R.nx + 1], o);
				o += 6;
			}
		const geo = new BufferGeometry();
		geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
		geo.setAttribute('uv', new Float32BufferAttribute(new Float32Array(n * 2), 2));
		geo.setAttribute('flat2', new Float32BufferAttribute(flat, 2));
		geo.setIndex(Array.from(idx));
		return geo;
	});
	$effect(() => {
		const g = inner;
		const box = inset?.box;
		if (!g || !box) return;
		setFishEye(fish);
		const flat = g.getAttribute('flat2');
		const uv = g.getAttribute('uv');
		for (let i = 0; i < uv.count; i++) {
			const [x, y] = fishEye(flat.getX(i), flat.getY(i));
			uv.setXY(i, (x - box.x) / box.w, 1 - (y - box.y) / box.h);
		}
		uv.needsUpdate = true;
		invalidate();
	});
	$effect(() => {
		const g = inner;
		return () => g?.dispose();
	});

	/* —— the trees —— */
	/** The seasons' clumps on the painted sheet: pines keep their green, the broadleaf stands turn. */
	const turned = (kind: number, k: number): number => {
		const broad = (kind >= 4 && kind < 10) || kind >= 12;
		if (!broad) return kind;
		const green = 4 + (k % 6);
		if (season === 'spring' || season === 'summer') return k % 17 === 0 ? kind : green;
		if (season === 'autumn') return k % 4 === 0 ? green : 12 + (k % 4);
		return kind;
	};
	const wood = $derived.by(() => {
		setFishEye(fish);
		if (!land?.trees.length) return null;
		const list = land.trees;
		const at = new Float32Array(list.length * 3);
		const stand = new Float32Array(list.length * 2);
		const ground = new Float32Array(list.length * 2);
		const unit = (fishScale() * 0.92) / 50;
		list.forEach((t, k) => {
			const [wx, wz] = toMapWorld(...fishEye(t.x, t.y));
			at.set([wx, scrollHeight(land, t.x, t.y) ?? 0, wz], k * 3);
			stand.set([turned(t.kind, k), t.size * unit], k * 2);
			ground.set([t.x, t.y], k * 2);
		});
		const geo = new InstancedBufferGeometry();
		geo.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 3));
		geo.setIndex([0, 1, 2, 2, 1, 3]);
		geo.setAttribute('at', new InstancedBufferAttribute(at, 3));
		geo.setAttribute('stand', new InstancedBufferAttribute(stand, 2));
		geo.setAttribute('ground', new InstancedBufferAttribute(ground, 2));
		geo.instanceCount = list.length;
		return geo;
	});
	$effect(() => {
		const g = wood;
		invalidate();
		return () => g?.dispose();
	});

	/* —— the water moves on the map's shared beat —— */
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const beat = ambientBeat();
	let clock = 0;
	useTask(
		(delta) => {
			if (still || document.hidden) return;
			clock += Math.min(delta, 0.1);
			if (!beat()) return;
			uniforms.uTime.value = clock;
			invalidate();
		},
		{ autoInvalidate: false }
	);

	onDestroy(() => {
		for (const t of own) t.dispose();
		untrack(() => paintTex)?.dispose();
		uniforms.uNoise.value.dispose();
		around.dispose();
		region.dispose();
		treeMat.dispose();
		sheet.width = sheet.height = 0;
	});
</script>

<T.Group position.y={lift}>
	{#if outer}
		<T.Mesh geometry={outer} material={around} renderOrder={-1} frustumCulled={false} />
	{/if}
	{#if ready && inner}
		<T.Mesh geometry={inner} material={region} renderOrder={-1} frustumCulled={false} />
	{/if}
	{#if ready && wood && trees}
		<T.Mesh geometry={wood} material={treeMat} renderOrder={0} frustumCulled={false} />
	{/if}
</T.Group>
