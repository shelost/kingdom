<script lang="ts">
	/**
	 * The map page's ground as a relief hung on the wall: the same elevation and coast the atlas
	 * stands on, cut to a tall window from the Yellow River's mouth to Honshu, raised off the
	 * paper so the ranges catch the light. The kingdoms' colours play across it as the border
	 * timeline does on the map page, with the year over the sea. With reduced motion it holds
	 * on `hold`. The data is the atlas's own and large, so it loads once the desk is up.
	 */
	import { onMount, untrack } from 'svelte';
	import { T, useThrelte } from '@threlte/core';
	import { BufferAttribute, CanvasTexture, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three';

	let {
		width,
		height,
		light,
		still,
		ko,
		hold = 668
	}: {
		/** The face's size in world units (taller than wide). */
		width: number;
		height: number;
		light: boolean;
		still: boolean;
		ko: boolean;
		/** The year to rest on when nothing moves. */
		hold?: number;
	} = $props();

	const { invalidate } = useThrelte();

	/** Relief: metres to world units, and how far the sea floor sinks beside it. */
	const RAISE = 0.075 / 3000;
	const SEA = 0.06;
	/** Samples along the tall side, and the painted sheet's width in pixels. */
	const GRID = 150;
	/** Years per second, and how many years the borders hold between repaints. */
	const SPEED = 18;
	const STEP = 3;
	const FROM = -60;

	const paper = new MeshStandardMaterial({ color: '#d9cdb2', roughness: 0.92 });
	const face = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, metalness: 0 });
	let geometry = $state.raw<PlaneGeometry | null>(null);

	/** The painted kingdoms, then the year over the sea, composed onto the face. Made once the
	    sheet's size is known: a texture keeps the size of its first upload. */
	const out = document.createElement('canvas');
	let texture: CanvasTexture | null = null;

	type Atlas = {
		paint: (year: number, light: boolean, ko: boolean) => void;
	};
	let atlas = $state.raw<Atlas | null>(null);
	let year = $state(FROM);

	onMount(() => {
		let gone = false;
		const narrow = window.matchMedia('(max-width: 860px)').matches;
		const start = async () => {
			const [{ loadCosmos, paintCosmos }, { reliefWindow, reliefPaint }, { mapPalette }, { cosmosProject }, { eventAt, formatYear, settledYear }] = await Promise.all([
				import('$lib/cosmosLayer'),
				import('$lib/worldRelief'),
				import('$lib/mapTerrain'),
				import('$lib/cosmos'),
				import('$lib/borders')
			]);
			const bin = (src: string) =>
				fetch(src)
					.then((r) => (r.ok ? r.arrayBuffer() : null))
					.then((b) => (b ? new Int16Array(b) : null))
					.catch(() => null);
			/* Only the wide bakes: the close ones are for zooming into the peninsula. */
			const [d, world, samhan] = await Promise.all([loadCosmos(), bin('/map-world-terrain.bin'), bin('/map-terrain.bin')]);
			if (gone || !world) return;
			const dem = { world, samhan, fine: null, detail: null };

			/* Shandong and the Yangtze's mouth on the left, Kyushu and western Honshu on the right, the
			   Liao and the Amur's edge at the top: then grown to the face's own shape. */
			let x0 = Infinity;
			let x1 = -Infinity;
			let y0 = Infinity;
			let y1 = -Infinity;
			for (let i = 0; i <= 24; i++) {
				const lon = 115 + (24 * i) / 24;
				const lat = 30 + (16 * i) / 24;
				for (const [x, y] of [cosmosProject(lon, 30), cosmosProject(lon, 46), cosmosProject(115, lat), cosmosProject(139, lat)]) {
					x0 = Math.min(x0, x);
					x1 = Math.max(x1, x);
					y0 = Math.min(y0, y);
					y1 = Math.max(y1, y);
				}
			}
			const shape = height / width;
			let bw = x1 - x0;
			let bh = y1 - y0;
			if (bh / bw < shape) bh = bw * shape;
			else bw = bh / shape;
			const box = { x: (x0 + x1) / 2 - bw / 2, y: (y0 + y1) / 2 - bh / 2, w: bw, h: bh };

			const field = reliefWindow(d, dem, 'sphere', box, GRID);

			/* The face: one vertex per sample, raised by the ground under it. */
			const g = new PlaneGeometry(width, height, field.nx - 1, field.ny - 1);
			const pos = g.attributes.position as BufferAttribute;
			for (let p = 0; p < pos.count; p++) {
				const m = field.m[p];
				pos.setZ(p, m > 0 ? m * RAISE : Math.max(m, -4000) * RAISE * SEA);
			}
			g.computeVertexNormals();
			geometry = g;

			const sheet = document.createElement('canvas');
			const px = narrow ? 420 : 640;
			const paint = (y: number, light: boolean, ko: boolean) => {
				const at = settledYear(Math.floor(y / STEP) * STEP);
				/* paintCosmos keeps its own key, so an unchanged year costs nothing. */
				paintCosmos(sheet, d, { year: at, pal: mapPalette(light), light, width: px, scope: 'sphere', frame: box, relief: reliefPaint(field, light), shade: 0.8, washes: true });
				if (!texture || out.width !== sheet.width || out.height !== sheet.height) {
					out.width = sheet.width;
					out.height = sheet.height;
					texture?.dispose();
					texture = new CanvasTexture(out);
					texture.colorSpace = SRGBColorSpace;
					texture.anisotropy = 8;
				}
				const ctx = out.getContext('2d')!;
				ctx.clearRect(0, 0, out.width, out.height);
				ctx.drawImage(sheet, 0, 0);
				/* The year on the open sea, bottom left, as the map page's timelapse sets it. */
				const s = out.width / 640;
				const ev = eventAt(y);
				ctx.textAlign = 'left';
				ctx.textBaseline = 'alphabetic';
				ctx.shadowColor = light ? 'rgba(255,253,248,0.85)' : 'rgba(0,0,0,0.6)';
				ctx.shadowBlur = 10 * s;
				ctx.fillStyle = light ? '#1f1a14' : '#fbf6ea';
				ctx.font = `600 ${Math.round(64 * s)}px Newsreader, Platypi, Georgia, serif`;
				const base = out.height - (ev ? 70 : 34) * s;
				ctx.fillText(formatYear(y, ko), 30 * s, base);
				if (ev) {
					ctx.font = `500 ${Math.round(21 * s)}px Inter, "Noto Sans KR", sans-serif`;
					ctx.fillStyle = light ? 'rgba(31,26,20,0.8)' : 'rgba(251,246,234,0.82)';
					const text = ko ? ev.ko : ev.en;
					ctx.fillText(text.length > 44 ? `${text.slice(0, 43)}…` : text, 32 * s, base + 34 * s);
				}
				ctx.shadowBlur = 0;
				texture.needsUpdate = true;
				face.map = texture;
				face.needsUpdate = true;
				invalidate();
			};
			atlas = { paint };
		};
		/* After the desk and its pieces have had their turn. */
		const idle = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
		const wait = idle ? new Promise<void>((r) => idle(() => r(), { timeout: 2500 })) : new Promise<void>((r) => setTimeout(r, 1200));
		void wait.then(() => (gone ? undefined : start())).catch((err) => console.warn('home: map', err));
		return () => {
			gone = true;
		};
	});

	/* The timelapse: forward in real time, a rest on the last year, then round again. */
	$effect(() => {
		const a = atlas;
		if (!a) return;
		const lit = light;
		const korean = ko;
		if (still) {
			year = hold;
			a.paint(hold, lit, korean);
			return;
		}
		let frame = 0;
		let last = performance.now();
		let exact = untrack(() => year);
		let rest = 0;
		const END = 940;
		const tick = (now: number) => {
			const dt = Math.min(0.1, (now - last) / 1000);
			last = now;
			if (rest > 0) {
				rest -= dt;
				if (rest <= 0) exact = FROM;
			} else {
				exact += dt * SPEED;
				if (exact >= END) {
					exact = END;
					rest = 2.4;
				}
			}
			const y = Math.round(exact);
			if (y !== untrack(() => year)) {
				year = y;
				a.paint(y, lit, korean);
			}
			frame = requestAnimationFrame(tick);
		};
		a.paint(Math.round(exact), lit, korean);
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	});

	$effect(() => () => {
		geometry?.dispose();
		texture?.dispose();
		paper.dispose();
		face.dispose();
	});
</script>

<!-- the paper behind the relief, so the face never shows the wall through its sea -->
<T.Mesh position.z={-0.004} material={paper} receiveShadow>
	<T.PlaneGeometry args={[width, height]} />
</T.Mesh>
{#if geometry}
	<T.Mesh {geometry} material={face} castShadow receiveShadow />
{/if}
