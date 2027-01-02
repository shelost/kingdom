<script lang="ts">
	/**
	 * The map, flat: the same painted known world and the same relief as the 3D map
	 * (cosmosLayer.ts, worldRelief.ts), in every frame from the peninsula out to the
	 * cosmos. It fills its box; each frame paints well past what it fits, so the ground
	 * reaches every edge. Scope chips reframe. The wheel zooms, and past the zoom floor
	 * the frame steps out (Samhan → Sphere → World → Cosmos). Zooming in stays on the
	 * frame and brings a sharper peninsula, then city names, then the stage models.
	 */
	import { onMount } from 'svelte';
	import { Tween } from 'svelte/motion';
	import { cubicInOut } from 'svelte/easing';
	import { holdingsAt, hojokBox, hojokMarks, realmsAt, seatHojok, settledYear, tribesAt } from '$lib/borders';
	import HojokMark from '$lib/components/HojokMark.svelte';
	import { polityBanner } from '$lib/banners';
	import {
		SAMHAN_GOLD_YEAR,
		SAMHAN_LINE,
		fishEye,
		scopeFrame,
		setCosmosSplit,
		setFishEye,
		type CosmosLayout,
		type CosmosScope,
		type FishEyeId,
		type SheetBox
	} from '$lib/cosmos';
	import {
		samhanBox,
		biomeMotes,
		labelOn,
		labelsAt,
		loadCosmos,
		paintCosmos,
		paintSamhanLine,
		paintSamhanStates,
		paintWidth,
		uncrowded,
		type CosmosData
	} from '$lib/cosmosLayer';
	import {
		featherInset,
		insetAlpha,
		keepRoom,
		labelNudge,
		showPill,
		showPlace,
		showRiver
	} from '$lib/mapLod';
	import { MAP_TERRAIN, mapPalette } from '$lib/mapTerrain';
	import { MAP_MARKERS, RIVERS, capitalIn, secondCapitalIn, mapLabel, standsIn, type Place, type PlaceKind } from '$lib/places';
	import { pillLabel, stagePills } from '$lib/stage/placeStage';
	import { siteFlag } from '$lib/stage/sites';
	import { loadWorldDem, reliefFor, reliefPaint, reliefWindow, type Season, type WorldDem } from '$lib/worldRelief';
	import CosmosName from '$lib/components/diagrams/three/scenes/map/CosmosName.svelte';
	import { openProfile } from '$lib/profiles.svelte';
	import { byId } from '$lib/people';
	import { PLACES } from '$lib/places';
	import { reading } from '$lib/readingState.svelte';

	const ORDER: CosmosScope[] = ['samhan', 'sphere', 'world', 'cosmos'];

	let {
		year,
		ko = false,
		scope,
		layout = 'circles',
		rulers = false,
		labels = true,
		nations = true,
		tribes = true,
		cities = true,
		fish = 'mid',
		rivers = true,
		detail = true,
		kinds = [],
		hovered = $bindable(null),
		onpick,
		onscope,
		terrain = true,
		washes = true,
		peoples = true,
		nature = true,
		gold: giltPeaks = false,
		season = 'summer',
		mythic = true,
		split = 1,
		onwiki,
		road,
		gaze = null,
		arrows = [],
		arrowK = 0,
		wash = null,
		night = false,
		dim = false
	}: {
		year: number;
		ko?: boolean;
		scope: CosmosScope;
		layout?: CosmosLayout;
		/** Each realm's ruler this year, in a pill under its name. */
		rulers?: boolean;
		/** Show civilization and myth names. */
		labels?: boolean;
		/** Kingdom and realm names. */
		nations?: boolean;
		/** Northern peoples. */
		tribes?: boolean;
		/** City names. */
		cities?: boolean;
		/** Live fish-eye strength — changing it rebuilds the paint. */
		fish?: FishEyeId;
		/** The peninsula frame's rivers and their names. */
		rivers?: boolean;
		/** Statelet shades and commanderies in the realm names. */
		detail?: boolean;
		/** Place kinds whose markers show on the peninsula frame. */
		kinds?: PlaceKind[];
		/** The place under the pointer (the page's preview). */
		hovered?: Place | null;
		/** A place marker was clicked. */
		onpick?: (p: Place) => void;
		/** Step the frame out or in when the wheel passes the zoom floor / ceiling. */
		onscope?: (s: CosmosScope) => void;
		/** Relief tint and hillshade; off, the painted map alone. */
		terrain?: boolean;
		/** Civilization / Ten Peoples / Ten Hells colour washes. */
		washes?: boolean;
		/** Cosmos sheets. */
		peoples?: boolean;
		nature?: boolean;
		/** Gild the gods' summits (the Mythical layer on). */
		gold?: boolean;
		/** Natural's season: cover colours and snow. */
		season?: Season;
		mythic?: boolean;
		/** 0 = HEK's Beginning (one circle), 1 = the split cosmos. Animated by the page. */
		split?: number;
		/** A name opens the wiki. Falls back to the profile card. */
		onwiki?: (id: string) => void;
		/** A cord on the sheet. `here` is the stop this frame is standing on. */
		road?: { here: number; points: { x: number; y: number }[] };
		/** Sheet point the film camera holds. Absent, the reader pans. */
		gaze?: { x: number; y: number; zoom: number } | null;
		/** Migration strokes in sheet space. `arrowK` is how far they have drawn, 0…1. */
		arrows?: { from: [number, number]; to: [number, number]; bend?: number }[];
		arrowK?: number;
		/** A soft pool of light on the sheet, in sheet space. */
		wash?: { x: number; y: number; color: string } | null;
		/** Keep the dark sheet even when the page is in light mode. The film does. */
		night?: boolean;
		/** Crush the relief toward a silhouette. The peninsula film does; the coloured map does not. */
		dim?: boolean;
	} = $props();

	let light = $state(false);
	let data = $state.raw<CosmosData | null>(null);
	let dem = $state.raw<WorldDem | null>(null);
	let sheet = $state<HTMLCanvasElement>();
	let sharp = $state<HTMLCanvasElement>();
	/** The window the sharp Samhan canvas is currently painted for. */
	let sharpAt = $state.raw<SheetBox | null>(null);
	let cover = $state.raw<SheetBox | null>(null);
	let gold = $state<HTMLCanvasElement>();
	let host = $state<HTMLDivElement>();
	let width = $state(0);
	let height = $state(0);

	/** Pan / zoom inside the current frame, in host pixels. */
	let zoom = $state(1);
	let panX = $state(0);
	let panY = $state(0);
	let dragging = $state(false);
	let lastX = 0;
	let lastY = 0;

	/** Smooth scope reframes — the same 1.4 s glide as the 3D KitRig. Fish-eye does not move this. */
	const flatten = (b: SheetBox) => [b.x, b.y, b.w, b.h];
	let framed = false;
	const framing = new Tween(flatten({ x: 0, y: 0, w: 1, h: 1 }), {
		duration: 1400,
		easing: cubicInOut
	});
	/** Scope changes reframe. A fish-eye change keeps the pan, the zoom and this window. */
	let frameKey = '';
	$effect(() => {
		setFishEye(fish);
		if (frameKey === scope) return;
		frameKey = scope;
		const target = flatten(scopeFrame(scope).fit);
		framing.set(target, framed ? undefined : { duration: 0 });
		framed = true;
		zoom = 1;
		panX = 0;
		panY = 0;
	});
	const box = $derived({
		x: framing.current[0],
		y: framing.current[1],
		w: framing.current[2],
		h: framing.current[3]
	} as SheetBox);

	/** Contain-fit of the framed box: pixels per sheet unit, and the box's top-left in the host. */
	const view = $derived.by(() => {
		const s = width && height ? Math.min(width / box.w, height / box.h) : 0;
		return { s, ox: (width - box.w * s) / 2, oy: (height - box.h * s) / 2 };
	});
	/** Sheet units → pixels on the (unzoomed) stage. */
	const stageAt = (x: number, y: number): [number, number] => [view.ox + (x - box.x) * view.s, view.oy + (y - box.y) * view.s];
	/** Sheet units → host pixels, after the reader's pan and zoom (labels stay crisp at any zoom). */
	const hostAt = (x: number, y: number): [number, number] => {
		const [sx, sy] = stageAt(x, y);
		return [panX + sx * zoom, panY + sy * zoom];
	};
	const rect = (b: SheetBox) => {
		const [left, top] = stageAt(b.x, b.y);
		return { left: `${left}px`, top: `${top}px`, width: `${b.w * view.s}px`, height: `${b.h * view.s}px` };
	};

	onMount(() => {
		if (night) return;
		const root = document.documentElement;
		const read = () => (light = root.dataset.theme === 'light');
		read();
		const obs = new MutationObserver(read);
		obs.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
		return () => obs.disconnect();
	});

	$effect(() => {
		let gone = false;
		loadCosmos().then(
			(d) => {
				if (!gone) data = d;
			},
			() => {}
		);
		loadWorldDem().then(
			(e) => {
				if (!gone) dem = e;
			},
			() => {}
		);
		return () => {
			gone = true;
		};
	});

	/** The film sheet stays on the dark palette even when the page is in light mode. */
	const ink = $derived(night ? false : light);
	const pal = $derived(mapPalette(ink));
	const wide = $derived(scope !== 'samhan');
	const sheets = $derived({ peoples, nature, myth: mythic });
	const shown = $derived.by(() => {
		setCosmosSplit(split);
		if (!(labels && wide)) return [];
		return labelsAt(data, year, scope, layout, true, rulers).filter((l) => scope !== 'cosmos' || labelOn(l, sheets));
	});
	const motes = biomeMotes();

	/** The frame the canvas holds now (set as it is painted, so it never shows at another frame's place). */
	let painted = $state.raw<SheetBox | null>(null);
	const paintRect = $derived(painted ? rect(painted) : null);
	/** Pixels on the frame's long side: enough for the host at its density, in steps so a resize rarely repaints. */
	const long = $derived.by(() => {
		setFishEye(fish);
		const { fit, frame } = scopeFrame(scope);
		const dpr = Math.min(2, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);
		/** Zoom is a CSS scale unless the bitmap grows with it. Buckets so a wheel-tick does not repaint. */
		const z = zoom < 1.35 ? 1 : zoom < 2.2 ? 2 : zoom < 3.4 ? 3 : zoom < 5 ? 4 : 6;
		const need = Math.max(width, height) * dpr * z * Math.max(frame.w / fit.w, frame.h / fit.h);
		return Math.min(4096, Math.max(1536, Math.ceil(need / 256) * 256));
	});

	$effect(() => {
		setFishEye(fish);
		if (!sheet || !data || !width) return;
		const { frame } = scopeFrame(scope);
		setCosmosSplit(split);
		paintCosmos(sheet, data, {
			year,
			pal,
			light: ink,
			width: paintWidth(frame, long),
			layout,
			scope,
			frame,
			relief: (terrain || nature || giltPeaks) && dem ? reliefPaint(reliefFor(data, dem, scope, layout), ink, season) : null,
			shade: 1,
			elevation: terrain,
			rivers,
			washes,
			peoples: scope === 'cosmos' ? peoples : true,
			nature,
			gold: giltPeaks,
			/** Myth fringe (five eastern lands, approach, path dots) is cosmos-only. */
			mythic: scope === 'cosmos' ? mythic : false,
			split
		});
		painted = frame;
	});

	/**
	 * The wide sheet spends its pixels on ocean past Japan. This paints the
	 * window you are actually looking at, at the screen's own density.
	 */
	const zoomBucket = (z: number) => (z < 1.35 ? 1 : z < 2.2 ? 2 : z < 3.4 ? 3 : z < 5 ? 4 : 6);
	const visibleSheet = $derived.by(() => {
		if (!width || !height || !view.s) return null;
		const toSheet = (px: number, py: number): [number, number] => {
			const sx = (px - panX) / zoom;
			const sy = (py - panY) / zoom;
			return [box.x + (sx - view.ox) / view.s, box.y + (sy - view.oy) / view.s];
		};
		const a = toSheet(0, 0);
		const b = toSheet(width, height);
		const x0 = Math.min(a[0], b[0]);
		const y0 = Math.min(a[1], b[1]);
		return { x: x0, y: y0, w: Math.abs(b[0] - a[0]), h: Math.abs(b[1] - a[1]) };
	});
	$effect(() => {
		if (scope !== 'samhan' || !sharp || !data || !dem || !visibleSheet || !view.s) {
			if (scope !== 'samhan') sharpAt = null;
			return;
		}
		const vis = visibleSheet;
		const holds =
			cover &&
			vis.x >= cover.x + vis.w * 0.04 &&
			vis.y >= cover.y + vis.h * 0.04 &&
			vis.x + vis.w <= cover.x + cover.w - vis.w * 0.04 &&
			vis.y + vis.h <= cover.y + cover.h - vis.h * 0.04 &&
			cover.w < vis.w * 1.45 &&
			cover.w > vis.w * 0.95;
		let frame = cover;
		if (!holds) {
			const m = 0.12;
			frame = { x: vis.x - vis.w * m, y: vis.y - vis.h * m, w: vis.w * (1 + m * 2), h: vis.h * (1 + m * 2) };
			cover = frame;
		}
		if (!frame) return;
		const dpr = Math.min(2, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);
		const z = zoomBucket(zoom);
		const long = Math.min(4096, Math.max(1536, Math.ceil(Math.max(frame.w, frame.h) * view.s * z * dpr)));
		paintCosmos(sharp, data, {
			year,
			pal,
			light: ink,
			width: paintWidth(frame, long),
			layout,
			scope: 'samhan',
			frame,
			relief: terrain || nature || giltPeaks ? reliefPaint(reliefWindow(data, dem, 'samhan', frame, Math.min(1792, long), layout), ink, season) : null,
			shade: 0.9,
			elevation: terrain,
			rivers,
			washes,
			peoples: true,
			nature,
			gold: giltPeaks,
			mythic: false,
			split
		});
		sharpAt = frame;
	});

	$effect(() => {
		setFishEye(fish);
		if (!gold || !data || scope === 'samhan') return;
		/**
		 * Cosmos: paint kingdom colours on the high-res Samhan overlay (the gold
		 * halo would otherwise swallow a 20-px peninsula). Nearer scopes keep the line.
		 */
		if (scope === 'cosmos') {
			paintSamhanStates(gold, data, year);
			return;
		}
		paintSamhanLine(gold, data, SAMHAN_GOLD_YEAR, SAMHAN_LINE[scope], ink);
	});
	const goldBox = $derived.by(() => {
		setFishEye(fish);
		return samhanBox();
	});

	let closeup = $state<HTMLCanvasElement>();
	let closeupArmed = $state(false);
	const detailBox = $derived.by(() => {
		setFishEye(fish);
		return scopeFrame('samhan').frame;
	});

	/* —— the peninsula frame's own names: realms, places, rivers —— */

	const settled = $derived(settledYear(year));
	const inSheet = (x: number, y: number) =>
		x >= MAP_TERRAIN.x && x <= MAP_TERRAIN.x + MAP_TERRAIN.w && y >= MAP_TERRAIN.y && y <= MAP_TERRAIN.y + MAP_TERRAIN.h;
	/** Sheet units across the view. Smaller as the reader zooms in. */
	const span = $derived(view.s ? width / (view.s * zoom) : 1e9);
	const detailAlpha = $derived(scope === 'samhan' ? 0 : insetAlpha(span));
	$effect(() => {
		if (detailAlpha > 0) closeupArmed = true;
	});
	$effect(() => {
		setFishEye(fish);
		if (!closeup || !data || !closeupArmed || scope === 'samhan') return;
		const frame = scopeFrame('samhan').frame;
		const changed = paintCosmos(closeup, data, {
			year,
			pal,
			light: ink,
			width: paintWidth(frame, 2048),
			layout,
			scope: 'samhan',
			frame,
			relief: (terrain || nature || giltPeaks) && dem ? reliefPaint(reliefFor(data, dem, 'samhan', layout), ink, season) : null,
			shade: 1,
			elevation: terrain,
			rivers,
			washes,
			nature,
			gold: giltPeaks
		});
		if (changed) featherInset(closeup);
	});
	/** Wide names step aside once the peninsula's own names cover that ground. */
	const covered = (xy: [number, number]) => {
		if (detailAlpha < 0.55) return false;
		const b = scopeFrame('samhan').fit;
		return xy[0] > b.x - 30 && xy[0] < b.x + b.w + 30 && xy[1] > b.y - 30 && xy[1] < b.y + b.h + 30;
	};
	/** Flat peninsula points, fish-eyed once per frame change. */
	const near = $derived.by(() => {
		setFishEye(fish);
		return {
			realms: realmsAt(settled, holdingsAt(settled), detail)
				.filter((r) => r.x >= 0 && r.x <= 1080 && r.y >= 80 && r.y <= 1020)
				.filter((r) => scope === 'samhan' || r.polity !== 'china' || r.minor)
				.map((r) => ({ ...r, xy: fishEye(r.x, r.y), flag: r.minor ? null : polityBanner(r.polity, settled).src })),
			places: MAP_MARKERS.filter((p) => kinds.includes(p.kind) && inSheet(p.x, p.y) && standsIn(p, year)).map((p) => ({
				p,
				xy: fishEye(p.x, p.y),
				name: ko ? (p.korean ?? p.name) : mapLabel(p)
			})),
			rivers: rivers ? RIVERS.map((r) => ({ id: r.id, name: ko ? r.korean : r.name, xy: fishEye(...r.labelAt) })) : [],
			tribes: tribesAt(year).map((t) => ({ ...t, xy: fishEye(t.x, t.y) })),
			pills: (() => {
				const list = stagePills().filter((p) => {
					const place = PLACES[p.placeId];
					if (place?.offMap || (place && !standsIn(place, year))) return false;
					if (!capitalIn(p.placeId, year)) return false;
					return true;
				});
				const names = pillLabel(list, ko);
				return list.map((p) => {
					const flag = siteFlag(p.site, p.site.timeless ? undefined : year);
					const [dx, dy] = labelNudge(p.placeId);
					return {
						...p,
						xy:
							p.where === 'sheet'
								? fishEye(p.x + dx, p.y + dy)
								: ([p.x + dx, p.y + dy] as [number, number]),
						name: names.get(p.site.id) ?? p.site.en,
						color: flag.color
					};
				});
			})(),
			hojok: (() => {
				const marks = hojokMarks(settled);
				const box = (h: (typeof marks)[number]) => hojokBox(ko ? h.ko : h.en, h.hanja, ko, ko ? h.epiKo : h.epi);
				const seated = seatHojok(marks, (x, y) => hostAt(...fishEye(x, y)), box);
				return marks.map((h, i) => ({ ...h, xy: fishEye(seated[i].x, seated[i].y), box: box(h) }));
			})()
		};
	});
	const pillIds = $derived(new Set(near.pills.map((p) => p.placeId)));
	const pillsOn = $derived(showPill(scope, span) && cities);
	/** Individual kingdoms on Samhan + Ecumene; World abstracts to Samhan / Huaxia / Yamato. */
	const realmsOn = $derived(labels && nations && (scope === 'samhan' || scope === 'sphere') && split > 0.2);
	/** Sheet tribe pills stay on the peninsula; Ecumene uses cosmos people labels. */
	const tribesOn = $derived(labels && tribes && scope === 'samhan' && split > 0.2);
	const riversOn = $derived(showRiver(scope, span));
	/** Whether a host point is on screen (with room for a label). */
	const onScreen = ([x, y]: [number, number]) => x > -80 && y > -40 && x < width + 80 && y < height + 40;
	let names = $state<HTMLDivElement>();
	/** The names' font size, which follows the viewport. */
	const namePx = $derived.by(() => {
		void width;
		return names ? parseFloat(getComputedStyle(names).fontSize) || 11 : 11;
	});
	/** Peninsula names with room at this zoom. Stage pills win a collision. */
	const room = $derived.by(() => {
		const items: { key: string; at: [number, number] | null; w: number; h: number; rank: number }[] = [];
		if (pillsOn && labels) {
			for (const p of near.pills) {
				const at = hostAt(...p.xy);
				if (!onScreen(at)) continue;
				items.push({ key: `pill:${p.site.id}`, at: [at[0], at[1] - 22], w: 112, h: 28, rank: 0 });
			}
		}
		for (const { p, xy } of near.places) {
			const cap = capitalIn(p.id, year) || secondCapitalIn(p.id, year);
			if (!showPlace(scope, span, cap)) continue;
			const piled = pillsOn && pillIds.has(p.id);
			const lord = near.hojok.some((h) => h.sites.includes(p.id));
			const at = hostAt(...xy);
			const on = onScreen(at) ? at : null;
			if (p.kind !== 'river' && !lord && (piled || !labels)) items.push({ key: `dot:${p.id}`, at: on, w: 12, h: 12, rank: 0 });
			if (!labels || piled || lord) continue;
			items.push({ key: p.id, at: on, w: cap ? 88 : 70, h: 16, rank: cap ? 1 : 2 });
		}
		if (labels && realmsOn) {
			for (const h of near.hojok) {
				const at = hostAt(...h.xy);
				if (!onScreen(at)) continue;
				items.push({ key: `hojok:${h.id}`, at, w: h.box.w, h: h.box.h, rank: -1 });
			}
		}
		return keepRoom(items);
	});

	function openPill(p: (typeof near.pills)[number]) {
		if (p.placeId && onwiki) onwiki(p.placeId);
	}

	/** The names with room at this zoom; crowded ones wait for the reader to zoom in. */
	const roomy = $derived(
		uncrowded(
			shown,
			(l) => {
				const at = hostAt(...l.xy);
				return onScreen(at) ? at : null;
			},
			ko,
			namePx
		)
	);

	function openLabel(wiki: string) {
		if (onwiki) {
			onwiki(wiki);
			return;
		}
		if (byId.has(wiki)) openProfile(wiki, year);
		else if (PLACES[wiki]) reading.place = wiki;
	}

	/* —— pan and zoom —— */

	/**
	 * Film camera. Writes pan without reading it, so the effect does not chase itself.
	 * `gazed` is a plain flag: the interactive map never receives a gaze, and a gaze
	 * that goes away (the coloured kingdoms arriving) returns the sheet to the fit.
	 */
	let gazed = false;
	$effect(() => {
		if (night) light = false;
	});
	$effect(() => {
		if (!width || !view.s) return;
		const g = gaze;
		if (!g) {
			if (gazed) {
				gazed = false;
				zoom = 1;
				panX = 0;
				panY = 0;
			}
			return;
		}
		gazed = true;
		const z = g.zoom;
		const [fx, fy] = fishEye(g.x, g.y);
		const sx = view.ox + (fx - box.x) * view.s;
		const sy = view.oy + (fy - box.y) * view.s;
		zoom = z;
		panX = width / 2 - sx * z;
		panY = height / 2 - sy * z;
	});

	function bow(x1: number, y1: number, x2: number, y2: number, bend: number): string {
		const mx = (x1 + x2) / 2;
		const my = (y1 + y2) / 2;
		const dx = x2 - x1;
		const dy = y2 - y1;
		const l = Math.hypot(dx, dy) || 1;
		return `M ${x1} ${y1} Q ${mx + (-dy / l) * bend} ${my + (dx / l) * bend} ${x2} ${y2}`;
	}

	function clampPan() {
		const f = painted;
		if (!f || !view.s) return;
		const [left, top] = stageAt(f.x, f.y);
		const fw = f.w * view.s * zoom;
		const fh = f.h * view.s * zoom;
		const ax = -left * zoom;
		const bx = width - left * zoom - fw;
		const ay = -top * zoom;
		const by = height - top * zoom - fh;
		panX = Math.min(Math.max(ax, bx), Math.max(Math.min(ax, bx), panX));
		panY = Math.min(Math.max(ay, by), Math.max(Math.min(ay, by), panY));
	}

	function onWheel(e: WheelEvent) {
		if (!host) return;
		e.preventDefault();
		const out = e.deltaY > 0;
		const i = ORDER.indexOf(scope);
		/* Past the floor, a deliberate scroll steps the frame out. A small tick stays here. */
		if (out && zoom <= 0.86 && e.deltaY > 48 && i < ORDER.length - 1 && onscope) {
			onscope(ORDER[i + 1]!);
			return;
		}
		const r = host.getBoundingClientRect();
		const mx = e.clientX - r.left;
		const my = e.clientY - r.top;
		const next = Math.min(64, Math.max(0.85, zoom * (out ? 1 / 1.12 : 1.12)));
		const k = next / zoom;
		panX = mx - (mx - panX) * k;
		panY = my - (my - panY) * k;
		zoom = next;
		clampPan();
	}

	function onPointerDown(e: PointerEvent) {
		if (e.button !== 0 || (e.target as HTMLElement).closest('button, a, [role="button"]')) return;
		dragging = true;
		lastX = e.clientX;
		lastY = e.clientY;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}

	function onPointerMove(e: PointerEvent) {
		if (!dragging) return;
		panX += e.clientX - lastX;
		panY += e.clientY - lastY;
		lastX = e.clientX;
		lastY = e.clientY;
		clampPan();
	}

	function onPointerUp(e: PointerEvent) {
		dragging = false;
		try {
			(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
		} catch {
			/* already released */
		}
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	class={['sheet', { dragging, night, dim }]}
	bind:this={host}
	bind:clientWidth={width}
	bind:clientHeight={height}
	onwheel={onWheel}
	onpointerdown={onPointerDown}
	onpointermove={onPointerMove}
	onpointerup={onPointerUp}
	onpointercancel={onPointerUp}
	role="img"
	aria-label={ko ? '지도' : 'Map'}
>
	<div class="stage" style:transform="translate({panX}px, {panY}px) scale({zoom})">
		{#if width > 0 && (wash || arrows.length)}
			<svg class="film-marks" viewBox="0 0 {width} {height}">
				<defs>
					{#if wash}
						<radialGradient id="film-wash">
							<stop offset="0%" stop-color={wash.color} stop-opacity="0.85" />
							<stop offset="70%" stop-color={wash.color} stop-opacity="0" />
						</radialGradient>
					{/if}
					<marker id="film-arrow" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" refX="14" refY="8" orient="auto">
						<path d="M0,1 L15,8 L0,15 Z" fill="#f7f4ee" />
					</marker>
				</defs>
				{#if wash}
					{@const [wx, wy] = stageAt(...fishEye(wash.x, wash.y))}
					<circle cx={wx} cy={wy} r={Math.max(width, height) * 0.28} fill="url(#film-wash)" />
				{/if}
				{#each arrows as a, i (i)}
					{@const [x1, y1] = stageAt(...fishEye(a.from[0], a.from[1]))}
					{@const [x2, y2] = stageAt(...fishEye(a.to[0], a.to[1]))}
					<path
						d={bow(x1, y1, x2, y2, a.bend ?? (i - 1.5) * 28)}
						fill="none"
						stroke="#f7f4ee"
						stroke-width="2.5"
						stroke-linecap="round"
						stroke-dasharray="520"
						stroke-dashoffset={520 * (1 - arrowK)}
						marker-end={arrowK > 0.82 ? 'url(#film-arrow)' : undefined}
					/>
				{/each}
			</svg>
		{/if}
		<canvas
			bind:this={sheet}
			class="paint"
			style:left={paintRect?.left}
			style:top={paintRect?.top}
			style:width={paintRect?.width}
			style:height={paintRect?.height}
			style:visibility={paintRect ? null : 'hidden'}
		></canvas>
		{#if scope === 'samhan'}
			{@const s = sharpAt ? rect(sharpAt) : null}
			<canvas
				bind:this={sharp}
				class="paint sharp"
				style:left={s?.left}
				style:top={s?.top}
				style:width={s?.width}
				style:height={s?.height}
				style:visibility={s ? null : 'hidden'}
			></canvas>
		{/if}
		{#if wide}
			{@const d = rect(detailBox)}
			<canvas
				bind:this={closeup}
				class="detail"
				style:left={d.left}
				style:top={d.top}
				style:width={d.width}
				style:height={d.height}
				style:opacity={detailAlpha}
			></canvas>
			{@const g = rect(goldBox)}
			<canvas bind:this={gold} class={['gold', { states: scope === 'cosmos' }]} style:left={g.left} style:top={g.top} style:width={g.width} style:height={g.height}></canvas>
		{/if}
		{#if road && road.points.length > 1 && width && height}
			{@const walked = road.points.slice(0, road.here + 1)}
			{@const ahead = road.points.slice(road.here)}
			{@const line = (pts: { x: number; y: number }[]) => pts.map((p) => stageAt(p.x, p.y).join(',')).join(' ')}
			<svg class="cord" viewBox="0 0 {width} {height}" aria-hidden="true">
				{#if ahead.length > 1}<polyline class="ahead" points={line(ahead)} />{/if}
				{#if walked.length > 1}<polyline class="walked" points={line(walked)} />{/if}
				{#each walked as p, i (i)}
					{@const [cx, cy] = stageAt(p.x, p.y)}
					<circle {cx} {cy} r={i === road.here ? 5.5 : 3.2} class:here={i === road.here} />
				{/each}
			</svg>
		{/if}
		{#if scope === 'world' || scope === 'cosmos'}
			<div class="motes" aria-hidden="true">
				{#each motes as m (m.key)}
					{@const mp = stageAt(...m.xy)}
					<span class={['mote', m.kind]} style:left="{mp[0]}px" style:top="{mp[1]}px" style:--delay="{m.delay}s" style:--dur="{m.dur}s"></span>
				{/each}
			</div>
		{/if}
	</div>

	<div class="names" bind:this={names}>
		{#snippet cosmosName(l: (typeof shown)[number])}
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
				native={l.native}
				icon={l.icon}
				mark={l.mark}
				color={l.color}
				kind={l.kind}
				tint={l.tint}
				night={l.night}
				uiKo={ko}
			/>
		{/snippet}
		{#each shown as l (l.key)}
			{@const wiki = l.nation && byId.has(l.nation) ? l.nation : byId.has(l.id) ? l.id : PLACES[l.id] ? l.id : PLACES[l.nation ?? ''] ? l.nation : null}
			{@const at = hostAt(...l.xy)}
			{#if roomy.has(l.key) && (l.mark || !covered(l.xy))}
				{#if wiki}
					<button
						type="button"
						class="at link"
						style:left="{at[0]}px"
						style:top="{at[1]}px"
						onclick={(e) => {
							e.stopPropagation();
							openLabel(wiki);
						}}
					>
						{@render cosmosName(l)}
					</button>
				{:else}
					<div class="at" style:left="{at[0]}px" style:top="{at[1]}px">{@render cosmosName(l)}</div>
				{/if}
			{/if}
		{/each}

		{#each near.rivers as r (r.id)}
			{@const at = hostAt(...r.xy)}
			{#if riversOn && onScreen(at)}
				<span class="at river" style:left="{at[0]}px" style:top="{at[1]}px">{r.name}</span>
			{/if}
		{/each}

		{#each near.realms as r (r.key)}
			{@const at = hostAt(...r.xy)}
			{#if realmsOn && onScreen(at)}
				<span class={['at', 'realm', { small: r.minor }]} style:left="{at[0]}px" style:top="{at[1]}px">
					{#if r.flag}<img class="flag" src={r.flag} alt="" decoding="async" />{/if}
					<span class="name">{ko ? r.korean || r.label : r.label}</span>
				</span>
			{/if}
		{/each}

		<!-- China's dynasty of the year and Wa (later Japan), large in the characters of the records -->
		{#each near.realms as r (r.key)}
			{@const at = hostAt(...r.xy)}
			{#if scope === 'samhan' && r.han && !r.minor && realmsOn && onScreen(at)}
				<span class="at realm-han" lang="zh-Hant" style:left="{at[0]}px" style:top="{at[1]}px" style:--c={r.color} title="{r.label} · {r.korean}">{r.han}</span>
			{/if}
		{/each}

		{#each near.hojok as h (h.id)}
			{@const at = hostAt(...h.xy)}
			{#if realmsOn && room.has(`hojok:${h.id}`)}
				<span class="at" style:left="{at[0]}px" style:top="{at[1]}px">
					<HojokMark hanja={h.hanja} name={ko ? h.ko : h.en} epithet={ko ? h.epiKo : h.epi} color={h.color} />
				</span>
			{/if}
		{/each}

		{#each near.tribes as t (t.id)}
			{@const at = hostAt(...t.xy)}
			{#if tribesOn && onScreen(at)}
				<button
					type="button"
					class={['at', 'tribe', { scripted: !!t.native }]}
					style:left="{at[0]}px"
					style:top="{at[1]}px"
					title={ko ? t.epithet.ko : t.epithet.en}
					onclick={(e) => {
						e.stopPropagation();
						if (byId.has(t.id)) openLabel(t.id);
					}}
				>
					{#if t.native}
						<!-- the people's name in the script of their heirs' tongue, top to bottom -->
						<span class="script" lang={t.native.lang} title={t.native.latin}>{t.native.text}</span>
					{/if}
					<span class="words">
						<span class="name">{ko ? t.ko : t.en}</span>
						<span class="epi">{ko ? t.epithet.ko : t.epithet.en}</span>
					</span>
				</button>
			{/if}
		{/each}

		{#each near.places as { p, xy } (`dot:${p.id}`)}
			{@const at = hostAt(...xy)}
			{#if p.kind !== 'river' && room.has(`dot:${p.id}`) && !(labels && room.has(p.id))}
				<button
					type="button"
					class="place dot capital"
					style:left="{at[0]}px"
					style:top="{at[1]}px"
					aria-label={ko ? (p.korean ?? p.name) : p.name}
					onclick={() => onwiki?.(p.id)}
				><i></i></button>
			{/if}
		{/each}

		{#each near.pills as p (p.site.id)}
			{@const at = hostAt(...p.xy)}
			{#if room.has(`pill:${p.site.id}`)}
				<button
					type="button"
					class="model-pill"
					style:left="{at[0]}px"
					style:top="{at[1]}px"
					style:--c={p.color}
					title={p.name}
					onclick={(e) => {
						e.stopPropagation();
						openPill(p);
					}}
				>
					{p.name}
				</button>
			{/if}
		{/each}

		{#each near.places as { p, xy, name } (p.id)}
			{@const at = hostAt(...xy)}
			{#if room.has(p.id)}
				<button
					type="button"
					class={['place', { capital: capitalIn(p.id, year), second: !capitalIn(p.id, year) && secondCapitalIn(p.id, year), on: hovered?.id === p.id }]}
					style:left="{at[0]}px"
					style:top="{at[1]}px"
					title={name}
					onpointerenter={() => (hovered = p)}
					onfocus={() => (hovered = p)}
					onclick={() => (p.kind === 'river' ? onpick?.(p) : onwiki?.(p.id))}
				>
					<i></i><span>{name}</span>
				</button>
			{/if}
		{/each}
	</div>
</div>

<style lang="scss">
	.sheet {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
		border-radius: var(--radius);
		background: transparent;
		touch-action: none;
		cursor: grab;
		&.dragging {
			cursor: grabbing;
		}
	}

	.stage {
		position: absolute;
		inset: 0;
		transform-origin: 0 0;
		will-change: transform;
	}

	.film-marks {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
		z-index: 4;
	}

	.cord {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
		& polyline {
			fill: none;
			stroke: #e23b3a;
			stroke-width: 2.4;
			stroke-linejoin: round;
			stroke-linecap: round;
		}
		& .ahead {
			opacity: 0.35;
		}
		& circle {
			fill: #e23b3a;
			stroke: #1a120c;
			stroke-width: 1;
		}
		& .here {
			fill: #f2c14e;
			stroke: #e23b3a;
			stroke-width: 1.6;
		}
	}

	.paint,
	.gold,
	.detail {
		position: absolute;
		max-width: none;
		pointer-events: none;
	}

	.paint {
		transition: opacity 320ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.dim .paint {
		filter: brightness(0.38) contrast(1.55) saturate(0.45);
	}

	.sharp {
		z-index: 1;
	}

	.detail {
		opacity: 0;
	}

	.gold {
		mix-blend-mode: screen;
		&.states {
			mix-blend-mode: normal;
			opacity: 0.88;
		}
		:global(html[data-theme='light']) & {
			mix-blend-mode: multiply;
		}
	}

	:global(html[data-theme='light']) .gold.states {
		mix-blend-mode: normal;
		opacity: 0.9;
	}

	.motes {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.mote {
		position: absolute;
		border-radius: 50%;
		opacity: 0;
		animation: var(--dur) ease-in-out var(--delay) infinite;
		&.snow {
			width: 3px;
			height: 3px;
			background: #fff;
			box-shadow: 0 0 3px rgb(255 255 255 / 0.8);
			animation-name: snowfall;
		}
		&.sand {
			width: 9px;
			height: 2px;
			border-radius: 2px;
			background: linear-gradient(90deg, transparent, #fbe7b4, transparent);
			animation-name: drift;
		}
		&.leaf {
			width: 3px;
			height: 3px;
			background: #e8ff9a;
			box-shadow: 0 0 5px 1px rgb(214 255 120 / 0.75);
			animation-name: firefly;
		}
	}

	@keyframes snowfall {
		0% {
			opacity: 0;
			transform: translate(0, -6px);
		}
		25% {
			opacity: 0.85;
		}
		100% {
			opacity: 0;
			transform: translate(3px, 10px);
		}
	}

	@keyframes drift {
		0% {
			opacity: 0;
			transform: translateX(-8px);
		}
		40% {
			opacity: 0.7;
		}
		100% {
			opacity: 0;
			transform: translateX(12px);
		}
	}

	@keyframes firefly {
		0%,
		100% {
			opacity: 0;
			transform: translate(0, 0);
		}
		50% {
			opacity: 0.9;
			transform: translate(2px, -4px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.mote {
			animation: none;
			opacity: 0.5;
		}
	}

	.names {
		position: absolute;
		inset: 0;
		pointer-events: none;
		font-size: clamp(0.52rem, 0.85vw, 0.7rem);
	}

	.at {
		position: absolute;
		transform: translate(-50%, -50%);
		&.link {
			padding: 0;
			border: 0;
			background: none;
			color: inherit;
			font: inherit;
			pointer-events: auto;
			cursor: pointer;
		}
	}

	.river {
		font-family: var(--serif, serif);
		font-style: italic;
		font-size: 0.95em;
		letter-spacing: 0.04em;
		white-space: nowrap;
		color: #9cc6ec;
		text-shadow: 0 0 4px rgb(0 0 0 / 0.85);
		:global(html[data-theme='light']) & {
			color: #2f6497;
		}
	}

	.realm {
		display: inline-flex;
		align-items: center;
		gap: 0.4em;
		font-family: var(--serif);
		font-size: 1.25em;
		font-weight: 700;
		letter-spacing: -0.03em;
		text-transform: uppercase;
		white-space: nowrap;
		color: #fff;
		text-shadow: 0 1px 4px rgb(0 0 0 / 0.95), 0 0 2px rgb(0 0 0 / 0.8);
		& .name {
			opacity: 1;
		}
		& .flag {
			height: 0.85em;
			aspect-ratio: 3 / 2;
			border-radius: 1px;
			box-shadow: 0 0 0 0.5px rgb(0 0 0 / 0.4), 0 1px 4px rgb(0 0 0 / 0.55);
		}
		&.small {
			font-size: 0.92em;
			font-weight: 600;
			letter-spacing: -0.02em;
		}
		:global(html[data-theme='light']) & {
			color: #1a140c;
			text-shadow: 0 0 4px #fff, 0 1px 0 #fff;
		}
	}

	/* a realm's name in the records' own characters, set large over its land, above the realm's own name */
	.realm-han {
		transform: translate(-50%, -128%);
		font-family: 'Stele Text', 'LXGW WenKai TC', 'Noto Serif TC', 'Noto Serif CJK TC', 'Songti TC', 'STSong', 'Batang', serif;
		font-size: 4.2em;
		font-weight: 700;
		line-height: 1;
		letter-spacing: 0.02em;
		white-space: nowrap;
		color: #fff6e2;
		opacity: 0.94;
		text-shadow: 0 0 0.16em var(--c, #b45309), 0 0 0.5em var(--c, #b45309), 0 2px 6px rgb(0 0 0 / 0.85);
		pointer-events: none;
		:global(html[data-theme='light']) & {
			color: #1a140c;
			text-shadow: 0 0 0.12em #fff, 0 0 0.4em #fff;
		}
	}

	.tribe {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.05em;
		padding: 0.18em 0.6em 0.22em;
		border: 0;
		border-radius: 0.55em;
		background: rgb(12 10 8 / 0.72);
		color: #fff;
		font: inherit;
		font-weight: 650;
		letter-spacing: -0.03em;
		white-space: nowrap;
		cursor: pointer;
		& .name {
			line-height: 1.1;
		}
		& .epi {
			font-size: 0.72em;
			font-weight: 500;
			letter-spacing: 0.02em;
			opacity: 0.72;
			text-transform: lowercase;
		}
		& .words {
			display: inline-flex;
			flex-direction: column;
			align-items: center;
			gap: 0.05em;
		}
		&.scripted {
			flex-direction: row;
			gap: 0.4em;
			padding-left: 0.4em;
		}
		/* Mongolian and Manchu run top to bottom, columns left to right */
		& .script {
			writing-mode: vertical-lr;
			font-family: 'Noto Sans Mongolian', 'Mongolian Baiti', serif;
			font-size: 1.3em;
			font-weight: 400;
			line-height: 1;
			letter-spacing: 0;
		}
		:global(html[data-theme='light']) & {
			background: rgb(255 252 246 / 0.88);
			color: #1a140c;
		}
	}

	.model-pill {
		position: absolute;
		display: inline-flex;
		align-items: center;
		gap: 0.28em;
		padding: 0.28em 0.7em 0.32em;
		border: 1px solid color-mix(in srgb, var(--c, var(--gold)) 70%, transparent);
		border-radius: 999px;
		background: color-mix(in srgb, var(--panel, #16161c) 88%, transparent);
		box-shadow: inset 0 -2px 0 var(--c, var(--gold));
		color: var(--fg);
		font: inherit;
		font-weight: 650;
		white-space: nowrap;
		transform: translate(-50%, -100%);
		pointer-events: auto;
		cursor: pointer;
		backdrop-filter: blur(6px);
		& .material-symbols-outlined {
			font-size: 1.05em;
			color: var(--gold);
		}
		&:hover,
		&:focus-visible {
			z-index: 2;
		}
	}

	.place {
		position: absolute;
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		padding: 0.1em 0.25em;
		border: 0;
		border-radius: 4px;
		background: none;
		font: inherit;
		font-size: 1em;
		white-space: nowrap;
		color: var(--fg);
		text-shadow: 0 0 5px var(--bg), 0 0 2px var(--bg);
		transform: translate(-0.4em, -50%);
		pointer-events: auto;
		cursor: pointer;
		& i {
			flex: none;
			width: 0.5em;
			height: 0.5em;
			border-radius: 50%;
			background: var(--fg);
			box-shadow: 0 0 0 1.5px var(--bg);
		}
		&.dot {
			gap: 0;
			padding: 0;
			transform: translate(-50%, -50%);
			pointer-events: auto;
		}
		&.capital {
			font-weight: 700;
			& i {
				background: var(--gold);
				box-shadow: 0 0 0 1.5px var(--bg), 0 0 0 2.5px var(--gold);
			}
		}
		/* late Goguryeo's second capitals (Gungnae, Hanseong): the capital's ring, hollow */
		&.second {
			font-weight: 600;
			& i {
				background: var(--bg);
				box-shadow: 0 0 0 1.5px var(--gold), 0 0 0 2.5px var(--bg);
			}
		}
		&:hover,
		&:focus-visible,
		&.on {
			color: var(--gold);
			z-index: 2;
		}
	}
</style>
