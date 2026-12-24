<script lang="ts">
	/**
	 * The map's ground in every frame: the scope's relief field (worldRelief.ts) as a
	 * raised, walled sheet wearing the painted known world (cosmosLayer.ts), the
	 * cosmological names over it, and a gold thread from the mountain at the head of
	 * the peninsula up to where heaven hangs.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy, untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { Tween } from 'svelte/motion';
	import { cubicInOut, cubicOut } from 'svelte/easing';
	import { AdditiveBlending, CanvasTexture, DoubleSide, SRGBColorSpace, type BufferGeometry, type MeshBasicMaterial, type MeshLambertMaterial } from 'three';
	import { glowMaterial } from './glowMaterial';
	import {
		SAMHAN_GOLD_YEAR,
		SAMHAN_LINE,
		SKY_AT,
		SKY_HEIGHT,
		TAMLA_AT,
		cosmosProject,
		discsAt,
		scopeFrame,
		setCosmosSplit,
		setFishEye,
		type CosmosLayout,
		type CosmosScope,
		type FishEyeId
	} from '$lib/cosmos';
	import { forgetPaint, shoreMask, samhanBox, labelOn, labelsAt, paintCosmos, paintPangaea, paintSamhanLine, paintWidth, uncrowded, type CosmosData, type CosmosShown } from '$lib/cosmosLayer';
	import { featherInset } from '$lib/mapLod';
	import { loadModernAreas, paintModern, type ModernArea } from '$lib/modernMap';
	import { settledYear } from '$lib/borders';
	import { heightAt, reliefPaint, reliefWindow, type ReliefField, type Season, type WorldDem } from '$lib/worldRelief';
	import { bakedGround } from '$lib/mapGround';
	import { drapeGeometry, fieldGeometry, morphGeometry, wallGeometry, WATER_Y, waterDepth, waterfallGeometry, waterGeometry, waterNear, waterShore } from './reliefMesh';
	import { cosmosGroundMaterial } from './cosmosGround';
	import { WATER_DARK, WATER_LIGHT, waterMaterial } from './waterMaterial';
	import { waterfallMaterial } from './waterfallMaterial';
	import CosmosClouds from './CosmosClouds.svelte';
	import { ambientBeat } from './ambient';
	import CosmosName from './CosmosName.svelte';
	import { scrub } from '$lib/scrub.svelte';
	import { mapPalette, toMapWorld } from '$lib/mapTerrain';
	import { getKit, type Vec3 } from '../../kit.svelte';
	import KitLabel from '../../KitLabel.svelte';
	import { openProfile } from '$lib/profiles.svelte';
	import { byId } from '$lib/people';
	import { PLACES } from '$lib/places';
	import { reading } from '$lib/readingState.svelte';

	let {
		year,
		ko = false,
		scope,
		layout = 'circles',
		data,
		dem = null,
		field,
		lift,
		skyBase,
		mythLabels = true,
		rulers = false,
		labels = true,
		rivers = true,
		quiet = false,
		fish = 'mid',
		terrain = true,
		washes = true,
		modern = false,
		peoples = true,
		nature = true,
		gold: giltPeaks = false,
		season = 'summer',
		campsWalk = false,
		shelf = 0,
		mythic = true,
		split = 1,
		realmsOnly = false,
		pangaea = null,
		beginning = false,
		onwiki,
		inset = null,
		insetAlpha = 0,
		insetPaint = 2048,
		insetFeather = 0,
		beamTops = $bindable(null),
		beamTo = null,
		bare = false
	}: {
		year: number;
		ko?: boolean;
		scope: CosmosScope;
		/** Halves of one circle, or 이승 and 저승 as two semi-attached circles. */
		layout?: CosmosLayout;
		data: CosmosData | null;
		dem?: WorldDem | null;
		/** The scope's ground; the sheet waits for it. */
		field: ReliefField | null;
		/** World height of sea level (the table's underside sits on the stage floor). */
		lift: number;
		/** World height of the ground under heaven's thread. */
		skyBase: number;
		/** The Gods view: only the realms keep their names. */
		realmsOnly?: boolean;
		/** Name the myth band's realms (off when the realms are markers of their own). */
		mythLabels?: boolean;
		/** Each realm's ruler this year, in a pill under its name. */
		rulers?: boolean;
		/** Civilization and hell names. */
		labels?: boolean;
		/** The peninsula frame's rivers. */
		rivers?: boolean;
		/** The Stage's picker: the washes step back so the lit sites read first. */
		quiet?: boolean;
		/** Fish-eye strength — changing it rebuilds the paint and ground. */
		fish?: FishEyeId;
		/** Relief tint, hillshade and the sea's surface; off, the sheet lies flat and plain. */
		terrain?: boolean;
		/** Civilization / Ten Peoples / Ten Hells colour washes. */
		washes?: boolean;
		/** Today's countries painted on the land in place of the chronicle's (the map's Modern switch). */
		modern?: boolean;
		/** Cosmos sheets. Ignored on the nearer frames, where they stay on. */
		peoples?: boolean;
		nature?: boolean;
		/** Gild the gods' summits (the Mythical layer on). */
		gold?: boolean;
		season?: Season;
		/** The nomads' camps walk in 3D: the paint keeps only their grounds, faint. */
		campsWalk?: boolean;
		/** World units the sea sits under the land, so the land reads as a thin slab at every zoom. */
		shelf?: number;
		mythic?: boolean;
		/** 0 = Pangaea (one circle), 1 = the split cosmos. Drives the shader only. */
		split?: number;
		/** The single-circle ground, same grid as `field`. */
		pangaea?: ReliefField | null;
		/** Names and the present-only ornaments step aside while the circle is one. */
		beginning?: boolean;
		/** A name or place opens the wiki. Falls back to the profile card. */
		onwiki?: (id: string) => void;
		/** A finer grid over the ground under the camera, drawn over the wide sheet. */
		inset?: ReliefField | null;
		/** 0 while the view is wide, 1 once the patch should cover it. */
		insetAlpha?: number;
		/** Paint long side for the patch. Larger as the view comes in. */
		insetPaint?: number;
		/** Share of the inset sheet that melts at its rim: wide for a zoom patch, a thin edge on Samhan. */
		insetFeather?: number;
		/** Out: the top of Tamla's beam, and of its mirror in 저승 on the cosmos frame, where the star palaces stand. */
		beamTops?: { living: Vec3; dead: Vec3 | null } | null;
		/** A world height the beams reach up to, when the star palaces stand in the sky; null keeps their own height. */
		beamTo?: number | null;
		/** The painted scroll draws the ground (ScrollLand): keep the names, paint and build nothing here. */
		bare?: boolean;
	} = $props();

	const kit = getKit();
	const { invalidate, size: sizeStore } = useThrelte();
	const size = fromStore(sizeStore);
	const pal = $derived.by(() => {
		const p = mapPalette(kit.palette.light);
		return quiet ? { ...p, wash: p.wash * 0.7 } : p;
	});
	/** Long side of the painted sheet, in pixels (the GPU holds it plus its mipmaps). */
	const LONG = window.innerWidth >= 900 ? 3072 : 2048;

	function openLabel(l: { id: string; nation?: string }) {
		const wiki = l.nation && byId.has(l.nation) ? l.nation : byId.has(l.id) ? l.id : PLACES[l.id] ? l.id : PLACES[l.nation ?? ''] ? l.nation! : null;
		if (!wiki) return;
		if (onwiki) {
			onwiki(wiki);
			return;
		}
		if (byId.has(wiki)) openProfile(wiki, year);
		else reading.place = wiki;
	}

	/* —— the painted sheet: one canvas, a new texture whenever its size changes —— */

	const sheet = document.createElement('canvas');
	const pangaeaSheet = document.createElement('canvas');
	/** Kingdom borders painted at peninsula resolution, then copied onto the cosmos sheet. */
	const penSheet = document.createElement('canvas');
	/** The Ecumene's window, painted apart from the peninsula's so each keeps its own cache. */
	const sphereSheet = document.createElement('canvas');
	/** Previous political paint, so a year change can crossfade instead of popping. */
	const prevSheet = document.createElement('canvas');
	const mixSheet = document.createElement('canvas');
	let peninsulaOnSheet = false;
	/** Today's countries, fetched the first time Modern is switched on. */
	let modernAreas = $state.raw<ModernArea[]>([]);
	$effect(() => {
		if (modern && !modernAreas.length) void loadModernAreas().then((a) => (modernAreas = a));
	});
	let modernPainted = false;
	let texture = $state.raw<CanvasTexture | null>(null);
	let pangaeaTex = $state.raw<CanvasTexture | null>(null);
	let mixTex = $state.raw<CanvasTexture | null>(null);
	let textureSize = '';
	const groundMat = cosmosGroundMaterial();
	const blend = new Tween(1, { duration: 520, easing: cubicOut });
	let lastSettled = Number.NaN;
	let lastScope: CosmosScope | null = null;
	let fading = false;
	onDestroy(() => {
		untrack(() => texture)?.dispose();
		untrack(() => pangaeaTex)?.dispose();
		untrack(() => mixTex)?.dispose();
		groundMat.mat.dispose();
	});

	function blit(from: HTMLCanvasElement, to: HTMLCanvasElement) {
		if (!from.width || !from.height) return;
		if (to.width !== from.width || to.height !== from.height) {
			to.width = from.width;
			to.height = from.height;
		}
		const c = to.getContext('2d')!;
		c.setTransform(1, 0, 0, 1, 0, 0);
		c.globalAlpha = 1;
		c.globalCompositeOperation = 'source-over';
		c.clearRect(0, 0, to.width, to.height);
		c.drawImage(from, 0, 0);
	}

	function mixCanvases(live: HTMLCanvasElement, prev: HTMLCanvasElement, onto: HTMLCanvasElement, t: number) {
		if (!live.width || !prev.width) return;
		if (onto.width !== live.width || onto.height !== live.height) {
			onto.width = live.width;
			onto.height = live.height;
		}
		const c = onto.getContext('2d')!;
		c.setTransform(1, 0, 0, 1, 0, 0);
		c.globalCompositeOperation = 'source-over';
		c.clearRect(0, 0, onto.width, onto.height);
		c.globalAlpha = 1 - t;
		c.drawImage(prev, 0, 0, onto.width, onto.height);
		c.globalAlpha = t;
		c.drawImage(live, 0, 0);
		c.globalAlpha = 1;
	}

	/** The morph uniform. This is the only work the tween does each frame. */
	$effect(() => {
		groundMat.setSplit(split);
		invalidate();
	});

	$effect(() => {
		setFishEye(fish);
		setCosmosSplit(1);
		if (!data || !field || bare) return;
		/*
		 * While the timeline is scrubbed or played the wide sheet waits (the close relief carries the
		 * borders in view), and nothing cross-fades: each fade re-uploads two big canvases a frame. It paints
		 * once when the knob rests.
		 */
		if (scrub.active && sheet.width > 0) return;
		const frame = field.box;
		const settled = settledYear(year);
		const handoff =
			lastScope === scope && Number.isFinite(lastSettled) && settled !== lastSettled && sheet.width > 0 && !kit.instant;
		if (handoff) blit(sheet, prevSheet);
		/**
		 * The cosmos paint fills the peninsula with one colour. Samhan redraws that
		 * window in kingdom colours. Ecumene redraws East Asia the same way, so the
		 * wide frame keeps the year-by-year borders.
		 */
		/*
		 * One map at every frame: the Ecumene's paint stands under Samhan too, and Samhan's own sharper
		 * paint covers only the peninsula's window, melting into it at the rim, so past the window the two
		 * frames show the same map.
		 */
		const stampSamhan = scope === 'samhan' && dem != null;
		const stampSphere = (scope === 'sphere' || scope === 'samhan') && dem != null;
		const stamp = stampSamhan || stampSphere;
		const mod = modern && modernAreas.length ? modernAreas : null;
		/* the modern paint goes over the cached sheets, so they are painted afresh while it is on, and once after */
		const modernTurn = !!mod || modernPainted;
		if (stamp || peninsulaOnSheet || modernTurn) forgetPaint(sheet);
		if (modernTurn) {
			forgetPaint(sphereSheet);
			forgetPaint(penSheet);
		}
		const changed = paintCosmos(sheet, data, {
			year,
			pal,
			light: kit.palette.light,
			width: paintWidth(frame, LONG),
			layout,
			scope: 'cosmos',
			frame,
			relief: terrain || nature || giltPeaks ? reliefPaint(field, kit.palette.light, season) : null,
			shade: 0.7,
			elevation: terrain,
			rivers,
			washes,
			peoples,
			nature,
			gold: giltPeaks,
			mythic,
			split: 1,
			season,
			campsWalk
		});
		if (mod) paintModern(sheet, frame, mod, kit.palette.light);
		const stampOn = (src: HTMLCanvasElement, pen: { x: number; y: number; w: number; h: number }) => {
			const ctx = sheet.getContext('2d')!;
			const k = sheet.width / frame.w;
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.imageSmoothingEnabled = true;
			ctx.drawImage(src, (pen.x - frame.x) * k, (pen.y - frame.y) * k, pen.w * k, pen.h * k);
		};
		if (stampSphere && dem) {
			const pen = scopeFrame('sphere').frame;
			const relief = terrain || nature || giltPeaks ? reliefWindow(data, dem, 'cosmos', pen, 320, layout) : null;
			paintCosmos(sphereSheet, data, {
				year,
				pal,
				light: kit.palette.light,
				width: paintWidth(pen, 1792),
				layout,
				scope: 'sphere',
				frame: pen,
				relief: relief ? reliefPaint(relief, kit.palette.light, season) : null,
				shade: 0.7,
			elevation: terrain,
				rivers: false,
				washes,
				peoples,
				nature,
				gold: giltPeaks,
				mythic: false,
				split: 1,
				season,
				campsWalk
			});
			if (mod) paintModern(sphereSheet, pen, mod, kit.palette.light);
			/* a tilted Samhan sees past the Ecumene's frame: melt its edge into the wide paint, never a straight wall */
			featherInset(sphereSheet, 0.08);
			stampOn(sphereSheet, pen);
		}
		if (stampSamhan && dem) {
			const pen = scopeFrame('samhan').frame;
			const relief = terrain || nature || giltPeaks ? reliefWindow(data, dem, 'cosmos', pen, 640, layout) : null;
			paintCosmos(penSheet, data, {
				year,
				pal,
				light: kit.palette.light,
				width: paintWidth(pen, 2048),
				layout,
				scope: 'samhan',
				frame: pen,
				relief: relief ? reliefPaint(relief, kit.palette.light, season) : null,
				shade: 0.7,
			elevation: terrain,
				rivers,
				washes,
				peoples,
				nature,
				gold: giltPeaks,
				mythic: false,
				split: 1,
				season,
				campsWalk
			});
			if (mod) paintModern(penSheet, pen, mod, kit.palette.light);
			featherInset(penSheet, 0.05);
			stampOn(penSheet, pen);
		}
		peninsulaOnSheet = stamp;
		lastSettled = settled;
		lastScope = scope;
		if (handoff) {
			fading = true;
			blend.set(0, { duration: 0 });
			blend.set(1, { duration: 520 });
		} else fading = false;
		modernPainted = !!mod;
		if (!changed && !stamp && !modernTurn) return;
		const size = `${sheet.width}x${sheet.height}`;
		const old = untrack(() => texture);
		if (old && size === textureSize) old.needsUpdate = true;
		else {
			old?.dispose();
			const t = new CanvasTexture(sheet);
			t.colorSpace = SRGBColorSpace;
			t.anisotropy = 8;
			texture = t;
			textureSize = size;
		}
		if (!fading) groundMat.mat.map = untrack(() => texture);
		invalidate();
	});

	/** Crossfade the previous borders into the new ones while the year settles. */
	$effect(() => {
		const t = blend.current;
		const live = untrack(() => texture);
		if (!fading || t >= 0.999 || !prevSheet.width || !sheet.width || !live) {
			if (live && groundMat.mat.map !== live) {
				groundMat.mat.map = live;
				invalidate();
			}
			return;
		}
		mixCanvases(sheet, prevSheet, mixSheet, t);
		const old = untrack(() => mixTex);
		if (old && old.image === mixSheet) old.needsUpdate = true;
		else {
			old?.dispose();
			const tex = new CanvasTexture(mixSheet);
			tex.colorSpace = SRGBColorSpace;
			tex.anisotropy = 8;
			mixTex = tex;
		}
		groundMat.mat.map = untrack(() => mixTex);
		invalidate();
	});

	$effect(() => {
		if (!pangaea || bare) return;
		const light = kit.palette.light;
		if (!paintPangaea(pangaeaSheet, pangaea.box, pangaea, light, paintWidth(pangaea.box, LONG))) return;
		const old = untrack(() => pangaeaTex);
		if (old && old.image === pangaeaSheet) old.needsUpdate = true;
		else {
			old?.dispose();
			const t = new CanvasTexture(pangaeaSheet);
			t.colorSpace = SRGBColorSpace;
			t.anisotropy = 8;
			pangaeaTex = t;
		}
		groundMat.setPangaea(untrack(() => pangaeaTex));
		invalidate();
	});

	/* —— the ground —— */

	const fitWidth = $derived.by(() => {
		setFishEye(fish);
		return scopeFrame(scope).fit.w / 50;
	});
	/**
	 * A small copy of a paint, read back once, for the rim walls' colours. The walls
	 * are as coarse as the relief grid, so a thousand pixels across is plenty; reading
	 * the full sheet back cost about a tenth of a second on every year step.
	 */
	const rimSheet = document.createElement('canvas');
	function shrunk(src: HTMLCanvasElement): { w: number; h: number; data: Uint8ClampedArray } {
		const k = Math.min(1, 1024 / Math.max(src.width, src.height));
		const w = Math.max(1, Math.round(src.width * k));
		const h = Math.max(1, Math.round(src.height * k));
		if (rimSheet.width !== w || rimSheet.height !== h) {
			rimSheet.width = w;
			rimSheet.height = h;
		}
		const ctx = rimSheet.getContext('2d', { willReadFrequently: true })!;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, w, h);
		ctx.imageSmoothingEnabled = true;
		ctx.drawImage(src, 0, 0, w, h);
		return { w, h, data: ctx.getImageData(0, 0, w, h).data };
	}
	onDestroy(() => {
		rimSheet.width = rimSheet.height = 0;
	});
	/** Paint buffer for rim sampling (one read per paint, not per vertex). */
	let rimBuf = $state.raw<{ w: number; h: number; data: Uint8ClampedArray; frame: { x: number; y: number; w: number; h: number } } | null>(null);
	/**
	 * On the round frames, read once per paint sheet, not per year: the borders never
	 * reach the discs' rim, and a read-back stalls on the GPU (about 60 ms) on every
	 * step of a play-through. The square frames' walls do cut through kingdoms, so
	 * they follow the borders as they settle.
	 */
	const rimYear = $derived(field?.inside ? 0 : settledYear(year));
	/*
	 * Each rim is read only when what it reads has changed (the paint's texture, the settled year, the
	 * fish-eye, the box), and never while the year is scrubbed: then the walls keep their last colours
	 * and catch up when the knob is let go. Letting go on a year whose borders did not move reads nothing.
	 */
	let rimRead: unknown[] = [];
	const fresh = (was: unknown[], now: unknown[]) => now.length !== was.length || now.some((v, i) => v !== was[i]);
	$effect(() => {
		const now = [texture, rimYear, fish, field?.box, sheet.width];
		setFishEye(fish);
		if (scrub.active && rimBuf) return;
		if (!sheet.width || !field) {
			rimBuf = null;
			rimRead = [];
			return;
		}
		if (rimBuf && !fresh(rimRead, now)) return;
		rimRead = now;
		rimBuf = { ...shrunk(sheet), frame: field.box };
	});
	let panRim = $state.raw<{ w: number; h: number; data: Uint8ClampedArray; frame: { x: number; y: number; w: number; h: number } } | null>(null);
	let panRead: unknown[] = [];
	$effect(() => {
		const now = [pangaeaTex, pangaea?.box, pangaeaSheet.width];
		if (scrub.active && panRim) return;
		if (!pangaeaSheet.width || !pangaea) {
			panRim = null;
			panRead = [];
			return;
		}
		if (panRim && !fresh(panRead, now)) return;
		panRead = now;
		panRim = { ...shrunk(pangaeaSheet), frame: pangaea.box };
	});
	const colorOf = (buf: typeof rimBuf, x: number, y: number): [number, number, number] => {
		if (!buf) return [0.45, 0.4, 0.34];
		const u = Math.max(0, Math.min(0.999, (x - buf.frame.x) / buf.frame.w));
		const v = Math.max(0, Math.min(0.999, (y - buf.frame.y) / buf.frame.h));
		const i = (Math.floor(v * buf.h) * buf.w + Math.floor(u * buf.w)) * 4;
		return [buf.data[i] / 255, buf.data[i + 1] / 255, buf.data[i + 2] / 255];
	};
	/** Shore mask pixels on the field's long side. Samhan's own grid is already fine. */
	const SHORE_LONG: Record<CosmosScope, number> = { samhan: 2048, sphere: 3072, world: 3072, cosmos: 4096 };
	/**
	 * The ground in three parts, so each rebuilds only for its own reasons: the relief
	 * when the field changes, the rim walls when their paint does, the sea when the
	 * field or the coast does. A year step used to rebuild all three.
	 */
	/**
	 * The relief mesh: Blender's bake for this lens and frame (src/lib/mapGround.ts) once it has loaded and
	 * while it was baked from this very field; the browser's own grid until then, or when there is none.
	 */
	let baked = $state.raw<{ key: string; geo: BufferGeometry } | null>(null);
	$effect(() => {
		const f = field;
		const lens = fish;
		if (!f?.vert || !pangaea || bare) return;
		let gone = false;
		void bakedGround(lens, f.vert, f.key).then((geo) => {
			if (!gone && geo) baked = { key: `${lens}|${f.key}`, geo };
		});
		return () => {
			gone = true;
		};
	});
	const bakedHere = $derived(baked && field && baked.key === `${fish}|${field.key}` ? baked.geo : null);
	const live = $derived.by(() => {
		if (bakedHere || bare) return null;
		setFishEye(fish);
		setCosmosSplit(1);
		return field && pangaea ? morphGeometry(field, pangaea) : null;
	});
	const relief = $derived(!bare && field && pangaea ? (bakedHere ?? live) : null);
	const walls = $derived.by(() => {
		setFishEye(fish);
		setCosmosSplit(1);
		if (!field || !pangaea || bare) return null;
		void rimBuf;
		void panRim;
		const presentWall = wallGeometry(field, layout, -lift, (x, y) => colorOf(rimBuf, x, y));
		setCosmosSplit(0);
		const pangaeaWall = wallGeometry(pangaea, layout, -lift, (x, y) => colorOf(panRim, x, y));
		setCosmosSplit(1);
		/* The falls go with the present wall: the sea pours off the southern rims. */
		const falls = waterfallGeometry(field, layout, -lift, WATER_Y + fitWidth * 0.0004);
		return { presentWall, pangaeaWall, falls };
	});
	const water = $derived.by(() => {
		setFishEye(fish);
		setCosmosSplit(1);
		if (!field || !terrain || bare) return null;
		/* The shore from the paint, a few pixels a screen pixel at the framed scope. */
		return waterGeometry(field, layout, data ? shoreMask(data, field.box, SHORE_LONG[field.scope]) : null);
	});
	const ground = $derived(relief && walls ? { mesh: relief, ...walls, water } : null);
	$effect(() => {
		/* the baked meshes are shared for the page's life; only the browser's own grid is thrown away */
		const g = live;
		invalidate();
		return () => g?.dispose();
	});

	$effect(() => {
		const g = walls;
		invalidate();
		return () => {
			g?.presentWall.dispose();
			g?.pangaeaWall.dispose();
			g?.falls?.dispose();
		};
	});
	$effect(() => {
		const g = water;
		sea.setDepthMap(waterDepth(g));
		sea.setShore(waterShore(g), waterNear(g));
		invalidate();
		return () => {
			waterDepth(g)?.dispose();
			waterShore(g)?.dispose();
			waterNear(g)?.dispose();
			g?.dispose();
		};
	});
	/** The sea's surface: coloured by the depth under it, moving, with surf on the shore. */
	const sea = waterMaterial(WATER_LIGHT);
	onDestroy(() => sea.mat.dispose());
	const falls = waterfallMaterial(WATER_LIGHT);
	onDestroy(() => falls.mat.dispose());
	$effect(() => {
		sea.setLook(kit.palette.light ? WATER_LIGHT : WATER_DARK);
		falls.setLook(kit.palette.light ? WATER_LIGHT : WATER_DARK);
		groundMat.setNight(!kit.palette.light);
		invalidate();
	});
	/** The land shelf: the sea floor and the water sink under the land by `shelf` (vertex attribute `shelf`, reliefMesh). */
	const shelfU = { value: 0 };
	$effect(() => {
		groundMat.setShelf(shelf);
		shelfU.value = shelf;
		invalidate();
	});
	const shelved = (mat: MeshLambertMaterial) => {
		mat.onBeforeCompile = (shader) => {
			shader.uniforms.uShelf = shelfU;
			shader.vertexShader = shader.vertexShader
				.replace('#include <common>', '#include <common>\nattribute float shelf;\nuniform float uShelf;')
				.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y -= (1.0 - shelf) * uShelf;');
		};
		mat.customProgramCacheKey = () => 'close-shelf-v1';
	};
	/**
	 * The depth-only pass of the close relief (see its mesh): it follows the paint's shelf, and it leaves out
	 * everything at or below the sea, so the water's surface (drawn after the opaque pass and depth-tested)
	 * is never hidden by the sea floor the close mesh also covers. Without that cut the animated sea vanished
	 * in the close view (Heewon, 2026-12-10: what happened to the animated water).
	 */
	const depthOnly = (mat: MeshBasicMaterial) => {
		mat.onBeforeCompile = (shader) => {
			shader.uniforms.uShelf = shelfU;
			shader.uniforms.uSea = { value: 0 };
			seaCut = shader.uniforms.uSea;
			shader.vertexShader = shader.vertexShader
				.replace('#include <common>', '#include <common>\nattribute float shelf;\nuniform float uShelf;\nvarying float vLevel;')
				.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y -= (1.0 - shelf) * uShelf;\nvLevel = transformed.y;');
			shader.fragmentShader = shader.fragmentShader
				.replace('#include <common>', '#include <common>\nvarying float vLevel;\nuniform float uSea;')
				.replace('void main() {', 'void main() {\n\tif (vLevel < uSea) discard;');
		};
		mat.customProgramCacheKey = () => 'close-depth-v1';
	};
	let seaCut: { value: number } | null = null;
	$effect(() => {
		const level = fitWidth * 0.0004;
		if (seaCut) seaCut.value = level;
		invalidate();
	});
	/** Open ocean below about 3 km; a wave is a small slice of the frame. */
	$effect(() => {
		sea.setScale(3000, fitWidth * 0.006);
		invalidate();
	});

	/* —— the world's clock: water and clouds move on it, gently, and stop for reduced motion —— */
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	let clock = 0;
	const beat = ambientBeat();
	useTask(
		(delta) => {
			if (still || document.hidden) return;
			clock += Math.min(delta, 0.1);
			/* The shared ambient beat is plenty for water; the map rests between beats. */
			if (!beat()) return;
			sea.setTime(clock);
			falls.setTime(clock);
			invalidate();
		},
		{ autoInvalidate: false }
	);

	const fade = new Tween(0, { duration: 700, easing: cubicInOut });
	$effect(() => {
		fade.set(texture && pangaeaTex && ground ? 1 : 0, kit.instant ? { duration: 0 } : undefined);
	});
	$effect(() => {
		groundMat.mat.opacity = fade.current;
		invalidate();
	});
	$effect(() => {
		sea.setFade(fade.current * split);
		falls.setFade(fade.current * Math.max(0, (split - 0.92) / 0.08));
		invalidate();
	});

	/** A fish-eyed sheet point on the ground (or on the sea's surface), `up` above it. */
	const onPlane = ([x, y]: [number, number], up = 0.04): Vec3 => {
		const [wx, wz] = toMapWorld(x, y);
		return [wx, lift + (field ? Math.max(0, heightAt(field, x, y)) : 0) + up, wz];
	};

	/* —— the close-up: a sharper sheet over whatever ground the camera is on —— */

	const insetSheet = document.createElement('canvas');
	/** Samhan's own paint for the part of a wide close patch inside the peninsula's window. */
	const insetPen = document.createElement('canvas');
	const prevInset = document.createElement('canvas');
	const mixInset = document.createElement('canvas');
	let insetTex = $state.raw<CanvasTexture | null>(null);
	let mixInsetTex = $state.raw<CanvasTexture | null>(null);
	let insetFace = $state.raw<CanvasTexture | null>(null);
	let insetSettled = Number.NaN;
	let insetModern = false;
	onDestroy(() => {
		untrack(() => insetTex)?.dispose();
		untrack(() => mixInsetTex)?.dispose();
	});
	$effect(() => {
		setFishEye(fish);
		if (!data || !inset || !field) return;
		const settled = settledYear(year);
		const handoff = Number.isFinite(insetSettled) && settled !== insetSettled && insetSheet.width > 0 && !kit.instant && !scrub.active;
		if (handoff) blit(insetSheet, prevInset);
		insetSettled = settled;
		const frame = inset.box;
		const pen = scopeFrame('samhan').frame;
		const ix = Math.max(0, Math.min(frame.x + frame.w, pen.x + pen.w) - Math.max(frame.x, pen.x));
		const iy = Math.max(0, Math.min(frame.y + frame.h, pen.y + pen.h) - Math.max(frame.y, pen.y));
		const overPeninsula = (ix * iy) / Math.max(frame.w * frame.h, 1) > 0.62;
		const cx = frame.x + frame.w / 2;
		const cy = frame.y + frame.h / 2;
		const lookingAtPeninsula = cx >= pen.x && cx <= pen.x + pen.w && cy >= pen.y && cy <= pen.y + pen.h;
		/** Samhan, and any close view aimed at the peninsula, keeps the kingdom borders, rivers and site colours. */
		/* only once the patch is about the peninsula's own size: the Ecumene at rest keeps its own paint, not a Samhan square */
		const near = frame.w <= pen.w * 1.2;
		const closeScope = scope === 'samhan' || (near && (lookingAtPeninsula || overPeninsula)) ? 'samhan' : scope;
		const wideK = paintWidth(field.box, LONG) / field.box.w;
		const styleK = closeScope === 'samhan' ? paintWidth(pen, 2048) / pen.w : wideK;
		/*
		 * A close patch that runs past the peninsula's window paints as the Ecumene does, and Samhan's own
		 * paint fills only the window inside it, melting at its rim: one map, not a peninsula sheet with
		 * China and Japan drawn in its style around it.
		 */
		const inside = frame.x >= pen.x && frame.y >= pen.y && frame.x + frame.w <= pen.x + pen.w && frame.y + frame.h <= pen.y + pen.h;
		const outer = closeScope === 'samhan' && !inside ? 'sphere' : closeScope;
		const relief = terrain || nature || giltPeaks ? reliefPaint(inset, kit.palette.light, season) : null;
		const insetMod = modern && modernAreas.length ? modernAreas : null;
		const insetTurn = !!insetMod || insetModern;
		if (insetTurn) {
			forgetPaint(insetSheet);
			forgetPaint(insetPen);
		}
		insetModern = !!insetMod;
		const changed = paintCosmos(insetSheet, data, {
			year,
			pal,
			light: kit.palette.light,
			width: paintWidth(frame, insetPaint),
			layout,
			scope: outer,
			frame,
			relief,
			shade: 0.7,
			elevation: terrain,
			rivers: rivers && outer === 'samhan',
			washes,
			peoples,
			nature,
			gold: giltPeaks,
			mythic: outer === 'cosmos' && mythic,
			styleK: outer === 'samhan' ? styleK : wideK,
			season,
			campsWalk
		});
		if (!changed && !insetTurn) return;
		if (insetMod) paintModern(insetSheet, frame, insetMod, kit.palette.light);
		if (outer !== closeScope) {
			const x0 = Math.max(frame.x, pen.x);
			const y0 = Math.max(frame.y, pen.y);
			const x1 = Math.min(frame.x + frame.w, pen.x + pen.w);
			const y1 = Math.min(frame.y + frame.h, pen.y + pen.h);
			if (x1 > x0 && y1 > y0) {
				const win = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
				paintCosmos(insetPen, data, {
					year,
					pal,
					light: kit.palette.light,
					width: Math.min(4096, Math.round(win.w * Math.max(styleK, insetSheet.width / frame.w))),
					layout,
					scope: 'samhan',
					frame: win,
					relief,
					shade: 0.7,
					elevation: terrain,
					rivers,
					washes,
					peoples,
					nature,
					gold: giltPeaks,
					mythic: false,
					styleK,
					season,
					campsWalk
				});
				if (insetMod) paintModern(insetPen, win, insetMod, kit.palette.light);
				featherInset(insetPen, 0.05);
				const c = insetSheet.getContext('2d')!;
				const k = insetSheet.width / frame.w;
				c.save();
				c.setTransform(1, 0, 0, 1, 0, 0);
				c.imageSmoothingEnabled = true;
				c.drawImage(insetPen, (win.x - frame.x) * k, (win.y - frame.y) * k, win.w * k, win.h * k);
				c.restore();
			}
		}
		/** A zoom patch melts into the sheet under it, so the two borders never stack. */
		if (insetFeather) featherInset(insetSheet, insetFeather);
		const old = untrack(() => insetTex);
		if (old && old.image === insetSheet) old.needsUpdate = true;
		else {
			old?.dispose();
			const t = new CanvasTexture(insetSheet);
			t.colorSpace = SRGBColorSpace;
			t.anisotropy = 8;
			insetTex = t;
		}
		invalidate();
	});
	$effect(() => {
		const t = blend.current;
		const live = untrack(() => insetTex);
		if (!prevInset.width || t >= 0.999 || !insetSheet.width || !live) {
			insetFace = live;
			return;
		}
		mixCanvases(insetSheet, prevInset, mixInset, t);
		const old = untrack(() => mixInsetTex);
		if (old && old.image === mixInset) old.needsUpdate = true;
		else {
			old?.dispose();
			const tex = new CanvasTexture(mixInset);
			tex.colorSpace = SRGBColorSpace;
			tex.anisotropy = 8;
			mixInsetTex = tex;
		}
		insetFace = untrack(() => mixInsetTex);
		invalidate();
	});
	const insetGeo = $derived.by(() => {
		setFishEye(fish);
		/** A 1500-wide field at every sample is a million vertices. Step by two past 900. */
		const stride = inset && inset.nx > 900 ? 2 : 1;
		return inset ? fieldGeometry(inset, layout, stride) : null;
	});
	$effect(() => {
		const g = insetGeo;
		invalidate();
		return () => g?.dispose();
	});
	/** Wide-frame names step aside once the peninsula's own names cover that ground. */
	const covered = (xy: [number, number]) => {
		if (insetAlpha < 0.55) return false;
		setFishEye(fish);
		const b = scopeFrame('samhan').fit;
		return xy[0] > b.x - 30 && xy[0] < b.x + b.w + 30 && xy[1] > b.y - 30 && xy[1] < b.y + b.h + 30;
	};

	const wide = $derived(scope !== 'samhan');
	const sheets = $derived({ peoples, nature, myth: mythic });
	const shown = $derived.by(() => {
		setCosmosSplit(1);
		if (!labels) return [];
		return labelsAt(data, year, scope, layout, mythLabels, rulers).filter(
			(l) => (scope !== 'cosmos' || labelOn(l, sheets)) && (!realmsOnly || !!l.realm)
		);
	});
	const labelAt = (l: CosmosShown) => onPlane(l.xy, l.realm ? fitWidth * 0.012 : fitWidth * 0.0015);
	/** KitLabel `lg`: clamp(10px, 3cqi, 14.5px) of the stage. */
	const labelPx = $derived(Math.min(14.5, Math.max(10, size.current.width * 0.03)));
	/** The names with room from this camera; crowded ones wait for the reader to zoom in. */
	const roomy = $derived(
		uncrowded(
			shown,
			(l) => {
				const p = kit.project(labelAt(l));
				return p.x < -9000 ? null : [p.x, p.y];
			},
			ko,
			labelPx
		)
	);

	/* —— the gold line round Samhan, on the wide frames —— */
	const goldSheet = document.createElement('canvas');
	const goldTexture = new CanvasTexture(goldSheet);
	goldTexture.colorSpace = SRGBColorSpace;
	goldTexture.anisotropy = 8;
	onDestroy(() => goldTexture.dispose());
	let gilded = $state(false);
	$effect(() => {
		setFishEye(fish);
		if (!data || scope === 'samhan') return;
		if (paintSamhanLine(goldSheet, data, SAMHAN_GOLD_YEAR, SAMHAN_LINE[scope], kit.palette.light)) {
			goldTexture.needsUpdate = true;
			gilded = true;
			invalidate();
		}
	});
	const goldDrape = $derived.by(() => {
		setFishEye(fish);
		if (!field || scope === 'samhan') return null;
		return drapeGeometry(field, samhanBox(), fitWidth * 0.0015);
	});
	$effect(() => {
		const g = goldDrape;
		invalidate();
		return () => g?.dispose();
	});
	const gold = new Tween(0, { duration: 700, easing: cubicInOut });
	/** Close in, the kingdoms' own borders take over and a frame-wide line would only be a thick band. */
	const goldOn = $derived(wide && kit.zoom.k < 2.4);
	$effect(() => {
		gold.set(goldOn ? 1 : 0, kit.instant ? { duration: 0 } : undefined);
	});
	$effect(() => {
		void gold.current;
		invalidate();
	});

	/* —— heaven's thread: thicker and taller the farther out the camera stands —— */
	const THREAD = { samhan: 0.01, sphere: 0.035, world: 0.06, cosmos: 0.09 } as const;
	const thread = new Tween<[number, number]>([SKY_HEIGHT.samhan, THREAD.samhan], { duration: 900, easing: cubicInOut });
	$effect(() => {
		thread.set([SKY_HEIGHT[scope], THREAD[scope]], kit.instant ? { duration: 0 } : undefined);
	});
	$effect(() => {
		void thread.current;
		invalidate();
	});
	const [sx, sz] = $derived.by(() => {
		setFishEye(fish);
		return toMapWorld(...cosmosProject(...SKY_AT));
	});

	/** Orange beacon over Tamla — a pool of light with a tall shaft, wider on the far frames. */
	const BEACON_H = { samhan: 2.2, sphere: 4.2, world: 7, cosmos: 9.5 } as const;
	const BEACON_R = { samhan: 0.12, sphere: 0.28, world: 0.7, cosmos: 1.35 } as const;
	const beacon = new Tween<[number, number]>([BEACON_H.samhan, BEACON_R.samhan], { duration: 900, easing: cubicInOut });
	$effect(() => {
		beacon.set([BEACON_H[scope], BEACON_R[scope]], kit.instant ? { duration: 0 } : undefined);
	});
	$effect(() => {
		void beacon.current;
		invalidate();
	});
	/** The beacon is sized for the framed scope; closer in it shrinks, so it marks Tamla instead of flooding Samhan. */
	const beaconShrink = $derived(1 / Math.pow(Math.max(1, kit.zoom.k), 0.8));
	const tamla = $derived.by(() => {
		setFishEye(fish);
		const [x, y] = cosmosProject(...TAMLA_AT);
		const [wx, wz] = toMapWorld(x, y);
		const ground = lift + (field ? Math.max(0, heightAt(field, x, y)) : 0);
		return { wx, wz, ground };
	});
	/**
	 * Tamla's mirror in 저승 (as `flipToDead`): the same beam, where Daebyul's palace
	 * stands as Sobyul's stands over Tamla. On the cosmos frame only, once the worlds have split.
	 */
	const tamlaDead = $derived.by(() => {
		if (scope !== 'cosmos' || split < 0.5) return null;
		setFishEye(fish);
		const [x, y] = cosmosProject(...TAMLA_AT);
		const { living, dead } = discsAt(split);
		const fx = dead.x - (x - living.x);
		const fy = dead.y + (y - living.y);
		const [wx, wz] = toMapWorld(fx, fy);
		const ground = lift + (field ? Math.max(0, heightAt(field, fx, fy)) : 0);
		return { wx, wz, ground };
	});
	/** The shaft's top: its cylinder stands from the ground to just under the beam's height. */
	/** The beam's glow: a light orange core, and a wider, paler halo round it. Both fade toward the top. */
	const beamCore = glowMaterial({ color: '#ffab55', opacity: 0.7, power: 1.1, tail: 0.3 });
	const beamHalo = glowMaterial({ color: '#ffcf96', opacity: 0.38, power: 2.6, tail: 0.45 });
	$effect(() => {
		const k = fade.current * split;
		beamCore.uniforms.opacity.value = 0.7 * k;
		beamHalo.uniforms.opacity.value = 0.38 * k;
		invalidate();
	});
	onDestroy(() => {
		beamCore.dispose();
		beamHalo.dispose();
	});
	/** The shaft's height in the beam's own units: its own, or up to `beamTo` when the palaces are in the sky. */
	function shaftH(ground: number): number {
		const own = beacon.current[0];
		return beamTo == null ? own : Math.max(own, (beamTo - ground) / beaconShrink);
	}
	$effect(() => {
		const on = scope !== 'samhan' && !!texture && !!ground;
		const top = (g: number) => g + shaftH(g) * 0.98 * beaconShrink;
		beamTops = on
			? {
					living: [tamla.wx, top(tamla.ground), tamla.wz],
					dead: tamlaDead ? [tamlaDead.wx, top(tamlaDead.ground), tamlaDead.wz] : null
				}
			: null;
	});
</script>

{#snippet beam(at: { wx: number; wz: number; ground: number })}
	<!-- Tamla: light orange — a soft pool on the island, a slim shaft of glow that fades as it climbs, a faint bloom -->
	<T.Group position={[at.wx, at.ground, at.wz]} scale={beaconShrink}>
		<T.Mesh position.y={beacon.current[1] * 0.12} scale={[beacon.current[1] * 2.4, beacon.current[1] * 0.35, beacon.current[1] * 2.4]}>
			<T.SphereGeometry args={[1, 24, 16]} />
			<T.MeshBasicMaterial color="#ffb366" transparent opacity={0.55 * fade.current * split} depthWrite={false} toneMapped={false} />
		</T.Mesh>
		{@const h = shaftH(at.ground)}
		<T.Mesh position.y={h * 0.5} scale={[beacon.current[1] * 0.42, h, beacon.current[1] * 0.42]} material={beamCore} renderOrder={3}>
			<T.CylinderGeometry args={[0.7, 1, 1, 24, 1, true]} />
		</T.Mesh>
		<T.Mesh position.y={h * 0.5} scale={[beacon.current[1] * 1.25, h, beacon.current[1] * 1.25]} material={beamHalo} renderOrder={3}>
			<T.CylinderGeometry args={[0.8, 1, 1, 24, 1, true]} />
		</T.Mesh>
		<T.Mesh position.y={beacon.current[1] * 0.4} scale={[beacon.current[1] * 1.8, beacon.current[1] * 1.8, beacon.current[1] * 1.8]}>
			<T.SphereGeometry args={[1, 20, 16]} />
			<T.MeshBasicMaterial color="#ffd8a8" transparent opacity={0.3 * fade.current * split} depthWrite={false} toneMapped={false} blending={AdditiveBlending} />
		</T.Mesh>
		<T.PointLight
			color="#ffa24a"
			intensity={(scope === 'cosmos' ? 26 : scope === 'world' ? 12 : 5) * split}
			distance={(scope === 'cosmos' ? 70 : scope === 'world' ? 28 : 10) * beaconShrink}
			decay={2}
			position={[0, beacon.current[0] * 0.7, 0]}
		/>
	</T.Group>
{/snippet}

{#if !bare && texture && pangaeaTex && ground && fade.current > 0.001}
	<T.Group position.y={lift}>
		<T.Mesh geometry={ground.mesh} material={groundMat.mat} renderOrder={-1} />
		{#if split > 0.92 && field?.inside}
			<T.Mesh geometry={ground.presentWall} renderOrder={-1}>
				<T.MeshLambertMaterial vertexColors color="#ffffff" transparent opacity={fade.current * ((split - 0.92) / 0.08)} side={DoubleSide} />
			</T.Mesh>
		{/if}
		{#if split < 0.08}
			<T.Mesh geometry={ground.pangaeaWall} renderOrder={-1}>
				<T.MeshLambertMaterial vertexColors color="#ffffff" transparent opacity={fade.current * ((0.08 - split) / 0.08)} side={DoubleSide} />
			</T.Mesh>
		{/if}
		{#if ground.falls && split > 0.92 && field?.inside}
			<T.Mesh geometry={ground.falls} material={falls.mat} renderOrder={1} />
		{/if}
		{#if ground.water && split > 0.35}
			<T.Mesh geometry={ground.water} material={sea.mat} position.y={shelf > 0 ? -WATER_Y - shelf * 0.6 : fitWidth * 0.0004} renderOrder={1} />
		{/if}
		{#if field && !beginning}
			<CosmosClouds
				{field}
				{scope}
				{fitWidth}
				light={kit.palette.light}
				opacity={fade.current * Math.max(0, (split - 0.9) / 0.1) * (1 - Math.min(1, insetAlpha * 1.4))}
			/>
		{/if}
		{#if insetGeo && insetTex && insetAlpha > 0.02}
			<!-- The cosmos sheet paints Samhan as one colour and its relief sits in front of this grid. On Samhan the kingdom map is drawn over it. -->
			<!-- The cosmos relief stands taller than this grid, so a depth test hides the sharp paint under the coarse sheet. Draw the paint on top. -->
			<!-- Lit as the ground under it is: unlit, the close relief read flat from any tilt, the hills shaded only by the paint. -->
			<!-- Depth only (Heewon, 2026-12-10: people seen through mountains): the close relief paints without a depth test, so its ridges were not in the depth buffer and whatever stood behind one showed through. This pass writes the ridges' depth and no colour, a hair back so things standing on the ground do not fight it. -->
			{#if insetAlpha > 0.5}
				<T.Mesh geometry={insetGeo} position.y={fitWidth * 0.0006} renderOrder={2}>
					<T.MeshBasicMaterial oncreate={depthOnly} colorWrite={false} depthWrite depthTest polygonOffset polygonOffsetFactor={1.5} polygonOffsetUnits={1.5} side={DoubleSide} />
				</T.Mesh>
			{/if}
			<T.Mesh geometry={insetGeo} position.y={fitWidth * 0.0006} renderOrder={3}>
				<!-- the paint already holds the hillshade: a share of it glows on its own, so the light does not shade the hills twice -->
				<T.MeshLambertMaterial
					oncreate={shelved}
					map={insetFace ?? insetTex}
					emissiveMap={insetFace ?? insetTex}
					emissive="#ffffff"
					emissiveIntensity={0.42}
					transparent
					opacity={fade.current * insetAlpha * split}
					alphaTest={0.04}
					depthTest={false}
					depthWrite={false}
					side={DoubleSide}
					toneMapped={false}
				/>
			</T.Mesh>
		{/if}
		{#if gilded && goldDrape && gold.current > 0.001}
			<T.Mesh geometry={goldDrape} renderOrder={4}>
				<T.MeshBasicMaterial map={goldTexture} transparent opacity={gold.current * fade.current * split} alphaTest={0.05} depthWrite={false} toneMapped={false} side={DoubleSide} />
			</T.Mesh>
		{/if}
	</T.Group>
	{#if scope !== 'samhan'}
		<!-- heaven's thread over Taebek; in the gods view the arcs from Hanul stand in for it -->
		<T.Mesh visible={beamTo == null} position={[sx, skyBase + thread.current[0] / 2, sz]} scale={[thread.current[1], thread.current[0], thread.current[1]]}>
			<T.CylinderGeometry args={[1, 1, 1, 8, 1, true]} />
			<T.MeshBasicMaterial color="#f2c14e" transparent opacity={0.5 * fade.current * split} depthWrite={false} toneMapped={false} />
		</T.Mesh>
		{@render beam(tamla)}
		{#if tamlaDead}
			{@render beam(tamlaDead)}
		{/if}
	{/if}
{/if}

{#each shown as l (l.key)}
	{@const wiki = l.nation && byId.has(l.nation) ? l.nation : byId.has(l.id) ? l.id : PLACES[l.id] ? l.id : PLACES[l.nation ?? ''] ? l.nation : null}
	<KitLabel
		at={labelAt(l)}
		tone="note"
		size="lg"
		show={wide && !!data && !!field && !beginning && roomy.has(l.key) && (!!l.mark || !covered(l.xy))}
		moveDelay={0}
		onclick={wiki ? () => openLabel(l) : undefined}
	>
		<CosmosName
			han={l.han}
			ko={l.ko}
			en={l.en}
			epithet={l.epithet}
			role={l.role}
			standing={l.standing}
			ruler={l.ruler}
			lines={l.lines}
			sea={l.sea}
			myth={l.myth}
			realm={l.realm}
			home={l.home}
			reach={l.protectorate}
			sub={l.sub}
			native={l.native ?? ''}
			icon={l.icon ?? ''}
			mark={l.mark}
			color={l.color}
			kind={l.kind}
			tint={l.tint}
			night={l.night}
			uiKo={ko}
		/>
	</KitLabel>
{/each}
