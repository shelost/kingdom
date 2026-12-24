<script lang="ts">
	/**
	 * The map painted as a scroll: the sculpted land (`mapScroll.ts`) in cells, each coarse from afar and fine
	 * once its tile has come in, what lies past it sketched from the close relief, water and land one opaque
	 * sheet that ends in bare paper, and the stands of trees. It stands in for the coloured relief
	 * (CosmosLayer keeps the names).
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy, untrack } from 'svelte';
	import {
		BufferGeometry,
		CanvasTexture,
		Color,
		DataTexture,
		Float32BufferAttribute,
		type ShaderMaterial,
		Texture,
		Vector4,
		InstancedBufferAttribute,
		InstancedBufferGeometry,
		LinearFilter,
		LinearMipmapLinearFilter,
		NoColorSpace,
		RedFormat,
		RGFormat,
		RGBAFormat,
		Uint32BufferAttribute,
		UnsignedByteType
	} from 'three';
	import { fishEye, fishScale, setFishEye, unfishFast, type FishEyeId } from '$lib/cosmos';
	import { paintCosmos, paintWidth, shoreMask, type CosmosData } from '$lib/cosmosLayer';
	import { mapPalette, toMapWorld } from '$lib/mapTerrain';
	import {
		hasScrollTile,
		loadScrollTile,
		SCROLL_BOX as B,
		SCROLL_FILES,
		SCROLL_PAPER,
		SCROLL_TILE as C,
		scrollCovers,
		scrollHeight,
		scrollPicture,
		scrollSketch,
		scrollTileHeight,
		type ScrollLand,
		type ScrollTile,
		type ScrollTree
	} from '$lib/mapScroll';
	import type { ReliefField, Season } from '$lib/worldRelief';
	import { getKit } from '../../../kit.svelte';
	import { ambientBeat } from '../ambient';
	import { fieldGeometry } from '../reliefMesh';
	import { scrollGroundMaterial, scrollTileUniforms, scrollTreeMaterial, scrollUniforms } from './materials';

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
	const box = scrollGroundMaterial(uniforms, true);
	/** The far view's scattered stands: they step back once every tile in view has brought its own trees. */
	const fewIn = { value: 1 };
	const fewMat = scrollTreeMaterial(uniforms, true, fewIn);

	$effect(() => {
		uniforms.uTall.value = $size.height * renderer.getPixelRatio();
		invalidate();
	});

	/* —— the painted files —— */
	const own: Texture[] = [];
	const picture = (of: ImageBitmap, one: boolean) => {
		const t = new Texture(of);
		t.format = one ? RedFormat : RGBAFormat;
		t.colorSpace = NoColorSpace;
		t.flipY = false;
		t.generateMipmaps = true;
		t.minFilter = LinearMipmapLinearFilter;
		t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
		t.needsUpdate = true;
		/* once it is on the card the picture itself can go */
		t.onUpdate = () => of.close();
		return t;
	};
	let gone = false;
	const load = (url: string, set: (t: Texture) => void, one = false) =>
		scrollPicture(url).then((p) => {
			const t = picture(p, one);
			own.push(t);
			if (gone) t.dispose();
			set(t);
			invalidate();
		});
	let painted = $state(false);
	void Promise.all([
		load(SCROLL_FILES.ink, (t) => (uniforms.uInk.value = t), true),
		load(SCROLL_FILES.masks, (t) => (uniforms.uMasks.value = t)),
		load(SCROLL_FILES.trees, (t) => (uniforms.uTree.value = t))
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

	/** The painting fills this window: nothing past it to sketch or build. */
	const covered = $derived.by(() => {
		setFishEye(fish);
		return ready && !!inset && scrollCovers(inset.box);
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
		const s = covered ? bytes(new Uint8Array(2), 1, 1, true) : bytes(scrollSketch(f), f.nx, f.ny, true);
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
		if (!inset || covered) return null;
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

	/* —— the painted box, cell by cell —— */
	type Cell = { i: number; j: number; x: number; y: number; far: BufferGeometry };
	/** How deep a cell's hem hangs, so no light shows where a fine cell meets a coarse one. */
	const HEM = 0.03;
	const grids = new Map<string, Uint32BufferAttribute>();
	/** Triangles of an nx × ny grid and of the hem under its four sides, whose points follow the grid's. */
	function triangles(nx: number, ny: number): Uint32BufferAttribute {
		const key = `${nx}x${ny}`;
		const have = grids.get(key);
		if (have) return have;
		const out: number[] = [];
		for (let j = 0; j < ny - 1; j++)
			for (let i = 0; i < nx - 1; i++) {
				const a = j * nx + i;
				out.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
			}
		const rim = hem(nx, ny);
		for (let k = 0; k < rim.length; k++) {
			const n = (k + 1) % rim.length;
			out.push(rim[k], nx * ny + k, rim[n], rim[n], nx * ny + k, nx * ny + n);
		}
		const idx = new Uint32BufferAttribute(out, 1);
		grids.set(key, idx);
		return idx;
	}
	/** Every cell of a kind shares its triangles, so a cell lets go of them before it goes, or it would take them off the card for all. */
	const free = (geo: BufferGeometry | null | undefined) => {
		geo?.setIndex(null);
		geo?.dispose();
	};
	/** A grid's outer points, once round. */
	function hem(nx: number, ny: number): number[] {
		const out: number[] = [];
		for (let i = 0; i < nx - 1; i++) out.push(i);
		for (let j = 0; j < ny - 1; j++) out.push(j * nx + nx - 1);
		for (let i = nx - 1; i > 0; i--) out.push((ny - 1) * nx + i);
		for (let j = ny - 1; j > 0; j--) out.push(j * nx);
		return out;
	}
	/** One cell's ground on an nx × ny grid; with a tile its own heights, and the far ones it eases in from. */
	function cellGeometry(l: ScrollLand, i0: number, j0: number, nx: number, ny: number, tile?: ScrollTile): BufferGeometry {
		const n = nx * ny;
		const rim = hem(nx, ny);
		const all = n + rim.length;
		const pos = new Float32Array(all * 3);
		const flat = new Float32Array(all * 2);
		const bent = new Float32Array(all * 2);
		const far = tile ? new Float32Array(all) : null;
		/* the lens bends slowly: it is read a sheet unit or so apart and drawn straight between */
		const kx = C.w / 2;
		const ky = C.h / 2;
		const lens: [number, number][] = [];
		for (let j = 0; j <= ky; j++) for (let i = 0; i <= kx; i++) lens.push(fishEye(B.x + (i0 + i / kx) * C.w, B.y + (j0 + j / ky) * C.h));
		const f: [number, number] = [0, 0];
		for (let p = 0; p < all; p++) {
			const q = p < n ? p : rim[p - n];
			const u = (q % nx) / (nx - 1);
			const v = Math.floor(q / nx) / (ny - 1);
			const x = B.x + (i0 + u) * C.w;
			const y = B.y + (j0 + v) * C.h;
			const li = Math.min(kx - 1, Math.floor(u * kx));
			const lj = Math.min(ky - 1, Math.floor(v * ky));
			const fx = u * kx - li;
			const fy = v * ky - lj;
			const a = lens[lj * (kx + 1) + li];
			const b = lens[lj * (kx + 1) + li + 1];
			const c = lens[(lj + 1) * (kx + 1) + li];
			const d = lens[(lj + 1) * (kx + 1) + li + 1];
			for (const k of [0, 1] as const) f[k] = (a[k] * (1 - fx) + b[k] * fx) * (1 - fy) + (c[k] * (1 - fx) + d[k] * fx) * fy;
			const [wx, wz] = toMapWorld(f[0], f[1]);
			const down = p < n ? 0 : HEM;
			const low = (scrollHeight(l, x, y) ?? 0) - down;
			pos[p * 3] = wx;
			pos[p * 3 + 1] = tile ? scrollTileHeight(tile, x, y) - down : low;
			pos[p * 3 + 2] = wz;
			flat[p * 2] = x;
			flat[p * 2 + 1] = y;
			bent[p * 2] = f[0];
			bent[p * 2 + 1] = f[1];
			if (far) far[p] = low;
		}
		const geo = new BufferGeometry();
		geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
		geo.setAttribute('flat2', new Float32BufferAttribute(flat, 2));
		geo.setAttribute('bent', new Float32BufferAttribute(bent, 2));
		if (far) geo.setAttribute('far', new Float32BufferAttribute(far, 1));
		geo.setIndex(triangles(nx, ny));
		return geo;
	}
	const cells = $derived.by(() => {
		setFishEye(fish);
		if (!land) return [];
		const out: Cell[] = [];
		for (let j = 0; j < C.rows; j++)
			for (let i = 0; i < C.cols; i++) out.push({ i, j, x: B.x + i * C.w, y: B.y + j * C.h, far: cellGeometry(land, i, j, C.w + 1, C.h + 1) });
		return out;
	});
	$effect(() => {
		const list = cells;
		invalidate();
		return () => {
			for (const c of list) free(c.far);
		};
	});

	/* —— the trees —— */
	/** The seasons' clumps on the painted sheet: pines keep their green, the broadleaf stands turn. */
	const turned = (kind: number, k: number, when: Season): number => {
		const broad = (kind >= 4 && kind < 10) || kind >= 12;
		if (!broad) return kind;
		const green = 4 + (k % 6);
		if (when === 'spring' || when === 'summer') return k % 17 === 0 ? kind : green;
		if (when === 'autumn') return k % 4 === 0 ? green : 12 + (k % 4);
		return kind;
	};
	function treeGeometry(list: ScrollTree[], when: Season, height: (x: number, y: number) => number): InstancedBufferGeometry {
		const at = new Float32Array(list.length * 3);
		const stand = new Float32Array(list.length * 2);
		const ground = new Float32Array(list.length * 2);
		const unit = (fishScale() * 0.92) / 50;
		list.forEach((t, k) => {
			const [wx, wz] = toMapWorld(...fishEye(t.x, t.y));
			at.set([wx, height(t.x, t.y), wz], k * 3);
			stand.set([turned(t.kind, k, when), t.size * unit], k * 2);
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
	}
	const few = $derived.by(() => {
		setFishEye(fish);
		const l = land;
		return l?.trees.length ? treeGeometry(l.trees, season, (x, y) => scrollHeight(l, x, y) ?? 0) : null;
	});
	$effect(() => {
		const g = few;
		invalidate();
		return () => g?.dispose();
	});

	/* —— the near tiles: fetched as the reader comes close, kept while there is room —— */
	type Near = {
		key: string;
		tile: ScrollTile;
		grown: { value: number };
		mat: ShaderMaterial;
		treeMat: ShaderMaterial;
		textures: Texture[];
		seen: number;
	};
	/** Device pixels a sheet unit covers before a tile is worth its bytes: the far sheet holds six. */
	const CLOSE = 9;
	const AT_ONCE = 4;
	let near = $state.raw<Near[]>([]);
	const asked = new Map<string, number>();
	let round = 0;
	const drop = (t: Near) => {
		for (const x of t.textures) x.dispose();
		t.mat.dispose();
		t.treeMat.dispose();
	};
	function look() {
		if (!ready || document.hidden) return;
		const { width, height } = kit.size;
		if (!width || !height) return;
		setFishEye(fish);
		round++;
		const want: { key: string; i: number; j: number; d: number }[] = [];
		const at = (x: number, y: number) => {
			const [wx, wz] = toMapWorld(...fishEye(x, y));
			return kit.project([wx, lift, wz]);
		};
		const pr = renderer.getPixelRatio();
		for (const c of cells) {
			if (!hasScrollTile(c.i, c.j)) continue;
			const p = [at(c.x, c.y), at(c.x + C.w, c.y), at(c.x, c.y + C.h), at(c.x + C.w, c.y + C.h)];
			if ((Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y) / C.w) * pr < CLOSE) continue;
			const xs = p.map((q) => q.x);
			const ys = p.map((q) => q.y);
			/* mountains stand up out of their cell, so the row below the screen counts too */
			if (Math.max(...xs) < 0 || Math.min(...xs) > width || Math.max(...ys) < 0 || Math.min(...ys) > height * 1.12) continue;
			const mx = (Math.max(...xs) + Math.min(...xs)) / 2 - width / 2;
			const my = (Math.max(...ys) + Math.min(...ys)) / 2 - height / 2;
			want.push({ key: `${c.i}-${c.j}`, i: c.i, j: c.j, d: Math.hypot(mx, my) });
		}
		const room = width < 700 ? 14 : 30;
		want.sort((a, b) => a.d - b.d).splice(room);
		let missing = 0;
		for (const w of want) {
			const have = near.find((t) => t.key === w.key);
			if (have) {
				have.seen = round;
				continue;
			}
			missing++;
			const tries = asked.get(w.key) ?? 0;
			/* -1: on its way; three failures and it stays coarse */
			if (tries < 0 || tries > 2 || [...asked.values()].filter((v) => v < 0).length >= AT_ONCE) continue;
			asked.set(w.key, -1);
			loadScrollTile(w.i, w.j).then(
				(tile) => {
					asked.delete(w.key);
					if (gone) {
						tile.ink.close();
						tile.masks.close();
						return;
					}
					const textures = [picture(tile.ink, true), picture(tile.masks, false)];
					const u = scrollTileUniforms(textures[0], textures[1], new Vector4(B.x + tile.i * C.w, B.y + tile.j * C.h, C.w, C.h));
					const next: Near = {
						key: w.key,
						tile,
						grown: u.uIn,
						mat: scrollGroundMaterial(uniforms, true, u),
						treeMat: scrollTreeMaterial(uniforms, false, u.uIn),
						textures,
						seen: round
					};
					let list = [...near, next];
					if (list.length > room) {
						const old = [...list].sort((a, b) => a.seen - b.seen).slice(0, list.length - room);
						for (const t of old) if (t.seen < round) drop(t);
						list = list.filter((t) => !old.includes(t) || t.seen >= round);
					}
					near = list;
					look();
				},
				() => asked.set(w.key, tries + 1)
			);
		}
		wantFew = want.length === 0 || missing > 0 ? 1 : 0;
		if (fewIn.value !== wantFew) invalidate();
	}
	let wantFew = 1;
	$effect(() => {
		void ready;
		void cells;
		untrack(look);
		const t = setInterval(look, 300);
		return () => clearInterval(t);
	});

	/** A near tile's meshes, rebuilt only when it comes or the lens or the season turns. */
	const built = new Map<string, { lens: FishEyeId; when: Season; land: ScrollLand; ground: BufferGeometry; wood: InstancedBufferGeometry | null }>();
	const shown = $derived.by(() => {
		setFishEye(fish);
		const l = land;
		if (!l) return [];
		return near.map((t) => {
			let g = built.get(t.key);
			if (!g || g.lens !== fish || g.when !== season || g.land !== t.tile) {
				free(g?.ground);
				g?.wood?.dispose();
				g = {
					lens: fish,
					when: season,
					land: t.tile,
					ground: cellGeometry(l, t.tile.i, t.tile.j, C.nx, C.ny, t.tile),
					wood: t.tile.trees.length ? treeGeometry(t.tile.trees, season, (x, y) => scrollTileHeight(t.tile, x, y)) : null
				};
				built.set(t.key, g);
			}
			return { ...t, ...g };
		});
	});
	$effect(() => {
		const keep = new Set(near.map((t) => t.key));
		for (const [key, g] of built)
			if (!keep.has(key)) {
				free(g.ground);
				g.wood?.dispose();
				built.delete(key);
			}
		invalidate();
	});
	const nearKeys = $derived(new Set(near.map((t) => t.key)));

	/* —— what has come in eases in —— */
	useTask(
		(delta) => {
			let moving = false;
			const step = Math.min(delta, 0.05) / 0.45;
			for (const t of near)
				if (t.grown.value < 1) {
					t.grown.value = Math.min(1, t.grown.value + step);
					moving = true;
				}
			if (fewIn.value !== wantFew) {
				fewIn.value = wantFew > fewIn.value ? Math.min(1, fewIn.value + step) : Math.max(0, fewIn.value - step);
				moving = true;
			}
			if (moving) invalidate();
		},
		{ autoInvalidate: false }
	);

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
		gone = true;
		for (const t of own) t.dispose();
		for (const t of untrack(() => near)) drop(t);
		for (const g of built.values()) {
			free(g.ground);
			g.wood?.dispose();
		}
		untrack(() => paintTex)?.dispose();
		uniforms.uNoise.value.dispose();
		around.dispose();
		box.dispose();
		fewMat.dispose();
		sheet.width = sheet.height = 0;
	});
</script>

<T.Group position.y={lift}>
	{#if outer}
		<T.Mesh geometry={outer} material={around} renderOrder={-1} frustumCulled={false} />
	{/if}
	{#if ready}
		{#each cells as c (`${c.i}-${c.j}`)}
			{#if !nearKeys.has(`${c.i}-${c.j}`)}
				<T.Mesh geometry={c.far} material={box} renderOrder={-1} />
			{/if}
		{/each}
		{#each shown as t (t.key)}
			<T.Mesh geometry={t.ground} material={t.mat} renderOrder={-1} />
			{#if trees && t.wood}
				<T.Mesh geometry={t.wood} material={t.treeMat} renderOrder={0} frustumCulled={false} />
			{/if}
		{/each}
		{#if trees && few}
			<T.Mesh geometry={few} material={fewMat} renderOrder={0} frustumCulled={false} />
		{/if}
	{/if}
</T.Group>
