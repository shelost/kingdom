<script module lang="ts">
	import { CylinderGeometry, ExtrudeGeometry, Path, Shape } from 'three';

	/** Everything stands inside this box, so the camera can always frame all of it. */
	const BOUNDS = { x: [-2.4, 2.4], y: [0, 2.32] };
	const FOV = 24;

	/** The scholar's desk (서안): its writing surface, how far it runs, and how deep. */
	const DESK = { top: 0.62, w: 3.96, d: 0.92, z: -0.19, slab: 0.05 };
	/** The apron under the top, where the drawers are. */
	const APRON = 0.15;
	/** The hanji wall behind the desk, its posts, and the face things hang on. */
	const WALL = { z: -0.74, w: 4.8, h: 2.32 };
	const POSTS = [-WALL.w / 2 + 0.05, -0.9, 1.0, WALL.w / 2 - 0.05];
	const HANG = WALL.z + 0.03;
	const BACK = DESK.z - DESK.d / 2;

	/** Three plain wall shelves on the left, one row of volumes on each, as the read page has them. */
	const SHELF = { x: -1.6, w: 1.32, d: 0.19, t: 0.028, ys: [1.95, 1.565, 1.18], label: [0.34, 0.05] as [number, number] };

	/** The volume being read, on its reading stand. */
	const STAND = { x: -0.3, z: -0.3, lean: 0.36, scale: 1.3 };

	/** The encyclopedia, standing on the desk and leaning back against the wall, and its glass. */
	const TOME = { x: 1.66, w: 0.34, h: 0.46, t: 0.11, lean: 0.2 };
	const GLASS = { x: 1.3, z: -0.02, turn: -0.5 };

	/** The figures, small as action figures, along the desk's front. */
	const FIGURES = ['yushin', 'chunchu', 'sunduk', 'gesomun', 'gyebek'];
	const FIGURE_H = 0.36;
	const FIGURE_AT = { x0: 0.28, step: 0.2, z: 0.0 };

	/** One large poster of a love story, with three smaller stills in a column beside it. */
	const POSTER = { x: -0.5, top: 2.02, w: 0.48, h: 0.64, rim: 0.03 };
	const SMALL = { x: 0.07, w: 0.3, h: 0.19, gap: 0.035, rim: 0.02 };

	/** The map, a tall hanging scroll with the atlas's relief on it. */
	const SCROLL = { x: 0.6, y: 1.6, w: 0.56, h: 0.76 };

	/** The wall calendar, turned to the part being read. */
	const CAL = { x: 1.38, top: 2.14, w: 0.46, h: 0.64 };

	/** Three sword stands, stepped back and up on the desk's left end. */
	const SWORD_LEN = 0.6;
	const STANDS = [
		{ id: 'saingeom', z: -0.55, h: 0.34 },
		{ id: 'gesomun-swords', z: -0.35, h: 0.21 },
		{ id: 'chiljido', z: -0.14, h: 0.08 }
	];
	const STANDS_X = -1.58;

	/** A small open étagère on the wall's right with the relics on its two shelves. */
	const CASE = { x: 1.97, w: 0.56, d: 0.17, ys: [1.32, 1.8] };
	const RELICS = [
		{ id: 'silla', x: -0.13, shelf: 0, size: 0.27, by: 'height' as const, face: false },
		{ id: 'incense-burner', x: 0.14, shelf: 0, size: 0.27, by: 'height' as const, face: false },
		{ id: 'sun-crow', x: -0.13, shelf: 1, size: 0.18, by: 'max' as const, face: true },
		{ id: 'mirror', x: 0.14, shelf: 1, size: 0.17, by: 'max' as const, face: true }
	];

	/** The upturned end of the desk's top (翹頭): a side profile, extruded through its depth. */
	function endLip(): ExtrudeGeometry {
		const s = new Shape();
		s.moveTo(0, -DESK.slab);
		s.lineTo(0.1, -DESK.slab);
		s.quadraticCurveTo(0.24, -DESK.slab, 0.25, 0.1);
		s.quadraticCurveTo(0.252, 0.118, 0.236, 0.118);
		s.lineTo(0.205, 0.112);
		s.quadraticCurveTo(0.18, 0, 0.0, 0);
		s.closePath();
		const g = new ExtrudeGeometry(s, { depth: DESK.d, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 18 });
		g.translate(0, 0, -DESK.d / 2);
		return g;
	}

	/** An end panel of the desk, with its cloud-arch (운각) cut out. Drawn in z-y, extruded along x. */
	function legPanel(height: number, depth: number): ExtrudeGeometry {
		const s = new Shape();
		const hz = depth / 2;
		s.moveTo(-hz, 0);
		s.lineTo(hz, 0);
		s.lineTo(hz, height);
		s.lineTo(-hz, height);
		s.closePath();
		const hole = new Path();
		const iz = hz - 0.1;
		const top = height - 0.09;
		hole.moveTo(-iz, 0.07);
		hole.lineTo(iz, 0.07);
		hole.lineTo(iz, top - 0.12);
		/* Three cloud lobes across the head of the arch. */
		hole.bezierCurveTo(iz, top, iz * 0.4, top + 0.01, iz * 0.33, top - 0.05);
		hole.bezierCurveTo(iz * 0.2, top + 0.03, -iz * 0.2, top + 0.03, -iz * 0.33, top - 0.05);
		hole.bezierCurveTo(-iz * 0.4, top + 0.01, -iz, top, -iz, top - 0.12);
		hole.closePath();
		s.holes.push(hole);
		const g = new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 16 });
		g.translate(0, 0, -0.025);
		g.rotateY(Math.PI / 2);
		return g;
	}

	/** A brass butterfly plate (나비장석), the commonest fitting on Korean chests: two wings round a boss. */
	function butterfly(size: number): ExtrudeGeometry {
		const s = new Shape();
		const r = size / 2;
		s.moveTo(0, r * 0.18);
		s.bezierCurveTo(r * 0.35, r * 0.95, r * 1.05, r * 0.85, r, r * 0.25);
		s.bezierCurveTo(r * 0.98, -r * 0.05, r * 0.7, -r * 0.1, r * 0.55, -r * 0.12);
		s.bezierCurveTo(r * 0.85, -r * 0.4, r * 0.7, -r * 0.85, r * 0.3, -r * 0.6);
		s.bezierCurveTo(r * 0.15, -r * 0.5, r * 0.05, -r * 0.3, 0, -r * 0.2);
		s.bezierCurveTo(-r * 0.05, -r * 0.3, -r * 0.15, -r * 0.5, -r * 0.3, -r * 0.6);
		s.bezierCurveTo(-r * 0.7, -r * 0.85, -r * 0.85, -r * 0.4, -r * 0.55, -r * 0.12);
		s.bezierCurveTo(-r * 0.7, -r * 0.1, -r * 0.98, -r * 0.05, -r, r * 0.25);
		s.bezierCurveTo(-r * 1.05, r * 0.85, -r * 0.35, r * 0.95, 0, r * 0.18);
		return new ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 1, curveSegments: 12 });
	}

	const ROLLER = new CylinderGeometry(0.016, 0.016, SCROLL.w + 0.14, 20).rotateZ(Math.PI / 2);
	const KNOB = new CylinderGeometry(0.024, 0.024, 0.03, 20).rotateZ(Math.PI / 2);
	const EDGE = new CylinderGeometry(0.016, 0.016, DESK.w - 0.02, 16).rotateZ(Math.PI / 2);
</script>

<script lang="ts">
	/**
	 * The home page as one great scholar's desk (서안) of oiled zelkova against a hanji wall. On the
	 * desk: the three swords of the chronicle on their stands, the volume being read on a reading
	 * stand, figures from the hall of dress along the front, and the encyclopedia leaning on the
	 * wall with its glass. On the wall: the read page's three rows of volumes on plain shelves, a
	 * love story's poster with three stills, the atlas as a relief scroll playing the borders
	 * through the years, the calendar turned to the part being read, and relics on a small shelf.
	 * The camera holds still; on a narrow screen a drag slides it along the desk.
	 */
	import { onMount } from 'svelte';
	import { T, useThrelte } from '@threlte/core';
	import { interactivity } from '@threlte/extras';
	import { CanvasTexture, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace, Vector3, type PerspectiveCamera } from 'three';
	import { useStudio } from '$lib/three/studio.svelte';
	import type { HomeRomance, HomeShelf, HomeVolume } from '$lib/server/home';
	import Exhibit from './Exhibit.svelte';
	import HomeBook from './HomeBook.svelte';
	import HomeMap from './HomeMap.svelte';
	import { cover, picture } from './homePicture';
	import { encyclopediaCover, encyclopediaSpine, hanji, najeon, pageEdges, paintCalendar, partLabel, yaLattice, zelkova, type CalendarPage } from './homeMaterials';
	import { freePiece, loadFigures, loadRelics, loadSwords, type Piece } from './homeModels';

	let {
		volumes,
		shelves,
		romance,
		poster,
		calendar,
		active,
		hovered,
		light,
		still,
		ko,
		onhover,
		onpick
	}: {
		volumes: HomeVolume[];
		shelves: HomeShelf[];
		romance: HomeRomance[];
		poster: HomeRomance | null;
		/** The calendar's page (the part being read), its neighbours, and the year to ring. */
		calendar: { page: CalendarPage; prev: CalendarPage | null; next: CalendarPage | null; year: number } | null;
		/** Id of the volume being read. */
		active: string | null;
		hovered: string | null;
		light: boolean;
		still: boolean;
		ko: boolean;
		onhover: (id: string | null) => void;
		onpick: (id: string) => void;
	} = $props();

	const { size, invalidate, renderer } = useThrelte();
	interactivity({ filter: (hits) => hits.slice(0, 1) });

	/* Soft studio reflections, so brass, gilt and lacquer read as themselves. */
	useStudio(0.5);

	/* ------------------------------------------------ materials */

	const grain = zelkova();
	const wood = new MeshPhysicalMaterial({ map: grain, color: '#ffffff', roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.45 });
	/** The desk's frame, aprons and legs: the same wood oiled darker, near persimmon-black. */
	const frame = new MeshPhysicalMaterial({ map: grain, color: '#6e4a36', roughness: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.4 });
	const darkWood = new MeshPhysicalMaterial({ map: grain, color: '#8a6a55', roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.5 });
	const paper = new MeshStandardMaterial({ map: hanji(), color: '#ffffff', roughness: 0.95 });
	const brass = new MeshStandardMaterial({ color: '#c9a25a', metalness: 1, roughness: 0.3 });
	const ink = new MeshStandardMaterial({ color: '#1a1816', roughness: 0.35 });
	const iron = new MeshStandardMaterial({ color: '#2b2622', metalness: 0.6, roughness: 0.5 });
	const silk = new MeshStandardMaterial({ color: '#2e3d5c', roughness: 0.7 });
	const glass = new MeshPhysicalMaterial({ color: '#eef6f8', roughness: 0.04, metalness: 0, transmission: 0.9, thickness: 0.01, transparent: true, opacity: 0.35 });
	const base = new MeshStandardMaterial({ color: '#1c1a19', roughness: 0.4, metalness: 0.2 });
	const frameWood = new MeshStandardMaterial({ color: '#2a2018', roughness: 0.55, metalness: 0.05 });
	const lacquer = new MeshPhysicalMaterial({ map: najeon(), color: '#ffffff', roughness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.15, iridescence: 0.6, iridescenceIOR: 1.6 });
	const fret = new MeshPhysicalMaterial({ map: grain, color: '#6e4a36', roughness: 0.42, clearcoat: 0.4, alphaMap: yaLattice(), alphaTest: 0.5, side: DoubleSide });
	const calPaper = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 });
	const tomeLeather = new MeshStandardMaterial({ color: '#1d2a44', roughness: 0.6 });
	const tomeCover = new MeshStandardMaterial({ color: '#1d2a44', roughness: 0.55, metalness: 0.15 });
	const tomeSpine = new MeshStandardMaterial({ color: '#172238', roughness: 0.55, metalness: 0.15 });
	const tomePages = new MeshStandardMaterial({ map: pageEdges(), color: '#ffffff', roughness: 0.9 });
	$effect(() => {
		const korean = ko;
		let gone = false;
		/* The gold leaf is lettered in Noto Serif KR and Platypi: wait for the faces, then gild. */
		void Promise.all([document.fonts.load('700 64px "Noto Serif KR"'), document.fonts.load('700 58px Platypi')]).then(() => {
			if (gone) return;
			tomeCover.map = encyclopediaCover(korean);
			tomeSpine.map = encyclopediaSpine(korean);
			tomeCover.color.set('#ffffff');
			tomeSpine.color.set('#ffffff');
			tomeCover.needsUpdate = tomeSpine.needsUpdate = true;
			invalidate();
		});
		return () => {
			gone = true;
		};
	});
	/* At night the paper wall dims with the room, and the wood darkens a shade. */
	$effect(() => {
		paper.color.set(light ? '#ffffff' : '#9a917f');
		calPaper.color.set(light ? '#ffffff' : '#c9c2b4');
		wood.color.set(light ? '#ffffff' : '#c8b2a0');
		invalidate();
	});
	{
		const t = fret.alphaMap!;
		t.repeat.set(26, 1);
	}
	/* BoxGeometry faces: +x, -x, +y, -y, +z, -z. The tome stands with its cover to us, spine to the left. */
	const tomeMats = [tomePages, tomeSpine, tomePages, tomePages, tomeCover, tomeLeather];
	const lipGeo = endLip();
	const legGeo = legPanel(DESK.top - DESK.slab - APRON, DESK.d - 0.1);
	const wingGeo = butterfly(0.07);
	const smallWing = butterfly(0.045);

	/* ------------------------------------------------ camera: framed to the room, still */

	let lens = $state.raw<PerspectiveCamera | undefined>();
	const TARGET = new Vector3(0, (BOUNDS.y[0] + BOUNDS.y[1]) / 2 - 0.02, DESK.z - 0.1);
	const DIRECTION = new Vector3(0.08, 0.22, 1).normalize();
	/** How far a narrow screen may slide along the desk each way, and where it is now. */
	let reach = $state(0);
	let pan = $state(0);
	/** World units per pixel across the screen, for the drag. */
	let perPixel = 0;
	$effect(() => {
		if (!lens) return;
		const { width, height } = $size;
		const aspect = width / Math.max(1, height);
		const half = Math.tan(((FOV / 2) * Math.PI) / 180);
		const across = (BOUNDS.x[1] - BOUNDS.x[0]) / 2;
		const tall = (BOUNDS.y[1] - BOUNDS.y[0]) / 2;
		/* A screen too narrow for the whole desk frames its height and slides along it. */
		const fitAll = Math.max((tall * 1.08) / half, (across * 1.06) / (half * aspect));
		const fitTall = (tall * 1.1) / half;
		const narrow = fitAll > fitTall * 1.75;
		const distance = narrow ? fitTall : fitAll;
		const seen = distance * half * aspect;
		reach = narrow ? Math.max(0, across - seen * 0.94) : 0;
		perPixel = (2 * seen) / Math.max(1, width);
		const x = Math.max(-reach, Math.min(reach, pan));
		const target = TARGET.clone().setX(x);
		lens.position.copy(target).addScaledVector(DIRECTION, distance);
		lens.lookAt(target);
		invalidate();
	});

	/* A drag along a narrow screen slides the camera; a drag never also opens what it ends on. */
	let dragged = false;
	onMount(() => {
		const el = renderer.domElement;
		let from: { x: number; pan: number; id: number } | null = null;
		let moved = 0;
		const down = (e: PointerEvent) => {
			if (reach <= 0) return;
			from = { x: e.clientX, pan, id: e.pointerId };
			moved = 0;
		};
		const move = (e: PointerEvent) => {
			if (!from || e.pointerId !== from.id) return;
			const dx = e.clientX - from.x;
			moved = Math.max(moved, Math.abs(dx));
			if (moved < 6) return;
			dragged = true;
			pan = Math.max(-reach, Math.min(reach, from.pan - dx * perPixel));
		};
		const up = () => {
			from = null;
			if (dragged) setTimeout(() => (dragged = false), 60);
		};
		el.addEventListener('pointerdown', down);
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
		window.addEventListener('pointercancel', up);
		return () => {
			el.removeEventListener('pointerdown', down);
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
			window.removeEventListener('pointercancel', up);
		};
	});
	const pick = (id: string) => {
		if (!dragged) onpick(id);
	};
	$effect(() => {
		if (renderer.domElement) renderer.domElement.style.touchAction = reach > 0 ? 'pan-y' : '';
	});

	/* ------------------------------------------------ the shelves: the read page's rows, on plain boards */

	const rows = $derived.by(() => {
		const out = shelves.map((s, r) => ({ shelf: s, books: volumes.filter((v) => v.row === r) }));
		/* One scale for every row: the widest row fits its board, and no book stands taller than the gap. */
		const widest = Math.max(0.1, ...out.map((r) => Math.max(...r.books.map((v) => Math.abs(v.at[0]) + 0.06), 0) * 2));
		const tallest = Math.max(0.1, ...volumes.map((v) => v.size[1]));
		const k = Math.min((SHELF.w - 0.06) / widest, (SHELF.ys[0] - SHELF.ys[1] - 0.12) / tallest);
		return { k, list: out.slice(0, SHELF.ys.length) };
	});
	const labels = $derived(rows.list.map(() => new MeshStandardMaterial({ color: '#16100c', roughness: 0.4, metalness: 0.1 })));
	$effect(() => {
		const made = labels;
		const korean = ko;
		const list = rows.list;
		let gone = false;
		const paint = () => {
			if (gone) return;
			list.forEach((r, i) => {
				made[i].map?.dispose();
				made[i].map = partLabel(r.shelf.part, korean ? r.shelf.title.ko : r.shelf.title.en, korean);
				made[i].color.set('#ffffff');
				made[i].needsUpdate = true;
			});
			invalidate();
		};
		/* The labels are lettered in Platypi and Noto Serif KR: paint once they are in. */
		void Promise.all([document.fonts.load('700 46px Platypi'), document.fonts.load('600 34px "Noto Serif KR"')]).then(paint, paint);
		return () => {
			gone = true;
			made.forEach((m) => {
				m.map?.dispose();
				m.dispose();
			});
		};
	});

	/* ------------------------------------------------ the volume being read */

	const reading = $derived(volumes.find((v) => v.id === active) ?? volumes[0]);

	/* ------------------------------------------------ the love story: one poster, three stills */

	/* Each picture goes on once it has loaded; until then the frame holds plain mat board. */
	const MAT_BOARD = '#e9e1d0';
	const posterMat = new MeshStandardMaterial({ color: MAT_BOARD, roughness: 0.55 });
	$effect(() => {
		if (!poster) return;
		picture(poster.src, (t) => {
			cover(t, POSTER.w / POSTER.h);
			posterMat.map = t;
			posterMat.color.set('#ffffff');
			posterMat.needsUpdate = true;
			invalidate();
		});
	});
	const smalls = $derived(
		romance.slice(0, 3).map((r, i) => {
			const mat = new MeshStandardMaterial({ color: MAT_BOARD, roughness: 0.6 });
			picture(r.src, (t) => {
				cover(t, SMALL.w / SMALL.h);
				mat.map = t;
				mat.color.set('#ffffff');
				mat.needsUpdate = true;
				invalidate();
			});
			const y = POSTER.top - SMALL.rim - i * (SMALL.h + 2 * SMALL.rim + SMALL.gap) - (SMALL.h + 2 * SMALL.rim);
			return { r, i, mat, y };
		})
	);
	$effect(() => {
		const made = smalls;
		return () => made.forEach((f) => f.mat.dispose());
	});

	/* ------------------------------------------------ the calendar */

	/* Sized before the texture is made: a texture keeps the size of its first upload. */
	const calCanvas = document.createElement('canvas');
	calCanvas.width = 600;
	calCanvas.height = 840;
	const calTex = new CanvasTexture(calCanvas);
	calTex.colorSpace = SRGBColorSpace;
	calTex.anisotropy = 8;
	$effect(() => {
		const c = calendar;
		const korean = ko;
		if (!c) return;
		let gone = false;
		const paint = () => {
			if (gone) return;
			paintCalendar(calCanvas, c.page, c.prev, c.next, c.year, korean);
			calTex.needsUpdate = true;
			calPaper.map = calTex;
			calPaper.needsUpdate = true;
			invalidate();
		};
		paint();
		void Promise.all([document.fonts.load('800 132px Inter'), document.fonts.load('800 34px "Noto Serif KR"')]).then(paint);
		return () => {
			gone = true;
		};
	});

	/* ------------------------------------------------ the borrowed figures, relics and swords */

	let figures = $state.raw<Piece[]>([]);
	let relics = $state.raw<Piece[]>([]);
	let swords = $state.raw<Piece[]>([]);
	onMount(() => {
		let gone = false;
		void loadSwords(SWORD_LEN).then((got) => {
			if (gone) return got.forEach(freePiece);
			swords = got;
			invalidate();
		});
		void loadRelics(RELICS.map((r) => ({ id: r.id, size: r.size, by: r.by, face: r.face }))).then((got) => {
			if (gone) return got.forEach(freePiece);
			relics = got;
			invalidate();
		});
		void loadFigures(FIGURES, FIGURE_H).then((got) => {
			if (gone) return got.forEach(freePiece);
			figures = got;
			invalidate();
		});
		return () => {
			gone = true;
			[...figures, ...relics, ...swords].forEach(freePiece);
		};
	});

	/* ------------------------------------------------ teardown */

	$effect(() => () => {
		for (const m of [wood, frame, darkWood, paper, brass, ink, iron, silk, glass, base, frameWood, lacquer, fret, calPaper, posterMat, tomeLeather, tomeCover, tomeSpine, tomePages]) m.dispose();
		calTex.dispose();
		for (const g of [lipGeo, legGeo, wingGeo, smallWing]) g.dispose();
	});

	/** Sun from the front right, high, wide enough to throw the desk's shadow on the wall. */
	function sun(l: import('three').DirectionalLight) {
		l.shadow.mapSize.set(2048, 2048);
		l.shadow.bias = -0.0004;
		l.shadow.normalBias = 0.02;
		l.shadow.radius = 5;
		Object.assign(l.shadow.camera, { left: -3, right: 3, top: 2.6, bottom: -1.2, near: 0.5, far: 14 });
		l.shadow.camera.updateProjectionMatrix();
	}

	const hoverHandlers = (id: string) => ({
		onhover: () => onhover(id),
		onleave: () => hovered === id && onhover(null),
		onpick: () => pick(id)
	});
	const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

	/* The drawers: three across the apron, each a black-lacquer front inlaid with shell. */
	const DRAWERS = [-1.15, 0, 1.15];
	const DRAWER_W = 0.98;
	const apronY = DESK.top - DESK.slab - APRON / 2;
</script>

<T.PerspectiveCamera bind:ref={lens} makeDefault fov={FOV} near={0.1} far={40} />

<T.HemisphereLight args={[light ? '#ffffff' : '#fff3e2', light ? '#efe6d8' : '#2a2018', light ? 1.0 : 0.62]} />
<T.DirectionalLight position={[2.4, 4.6, 3.6]} intensity={light ? 2.0 : 1.5} castShadow oncreate={sun} />
<T.DirectionalLight position={[-3, 2.2, 2]} intensity={0.32} color="#e6eeff" />
<T.SpotLight position={[0.1, 2.9, 1.4]} angle={0.42} penumbra={0.85} intensity={light ? 5 : 8} color="#ffe9c8" />
<!-- a low warm light raking the desk's front, so its carving stands out from the wall -->
<T.SpotLight position={[0.4, 0.9, 2.6]} angle={0.5} penumbra={1} intensity={light ? 2.2 : 3.2} color="#ffd9a8" />

<!-- No floor: only the shadow it would catch. -->
<T.Mesh rotation.x={-Math.PI / 2} receiveShadow>
	<T.PlaneGeometry args={[12, 12]} />
	<T.ShadowMaterial opacity={light ? 0.14 : 0.38} />
</T.Mesh>

<!-- ================================ the wall: hanji between posts, a wooden skirting -->
<T.Mesh position={[0, WALL.h / 2, WALL.z]} receiveShadow material={paper}>
	<T.PlaneGeometry args={[WALL.w, WALL.h]} />
</T.Mesh>
{#each POSTS as x (x)}
	<T.Mesh position={[x, WALL.h / 2, WALL.z + 0.025]} castShadow receiveShadow material={darkWood}>
		<T.BoxGeometry args={[0.1, WALL.h, 0.05]} />
	</T.Mesh>
{/each}
<T.Mesh position={[0, WALL.h - 0.04, WALL.z + 0.035]} castShadow receiveShadow material={darkWood}>
	<T.BoxGeometry args={[WALL.w + 0.06, 0.09, 0.07]} />
</T.Mesh>
<T.Mesh position={[0, 0.14, WALL.z + 0.02]} receiveShadow material={darkWood}>
	<T.BoxGeometry args={[WALL.w, 0.28, 0.04]} />
</T.Mesh>

<!-- ================================ the desk: zelkova top with upturned ends, shell-inlaid drawers, fretwork, cloud legs -->
<T.Group position={[0, 0, DESK.z]}>
	<T.Mesh position.y={DESK.top - DESK.slab / 2} castShadow receiveShadow material={wood}>
		<T.BoxGeometry args={[DESK.w, DESK.slab, DESK.d]} />
	</T.Mesh>
	<!-- a rounded lip along the front edge of the top -->
	<T.Mesh geometry={EDGE} position={[0, DESK.top - DESK.slab / 2, DESK.d / 2]} castShadow material={frame} />
	<T.Mesh geometry={lipGeo} position={[DESK.w / 2 - 0.004, DESK.top, 0]} castShadow receiveShadow material={wood} />
	<T.Mesh geometry={lipGeo} position={[-DESK.w / 2 + 0.004, DESK.top, 0]} scale.x={-1} castShadow receiveShadow material={wood} />
	<!-- brass corner caps where the top meets its ends -->
	{#each [-1, 1] as s (s)}
		<T.Mesh position={[s * (DESK.w / 2 - 0.03), DESK.top - DESK.slab / 2, DESK.d / 2 + 0.012]} material={brass}>
			<T.BoxGeometry args={[0.07, DESK.slab + 0.006, 0.004]} />
		</T.Mesh>
	{/each}
	<!-- the apron: three drawers of black lacquer and shell, between carved stiles -->
	<T.Mesh position={[0, apronY, -0.01]} castShadow receiveShadow material={frame}>
		<T.BoxGeometry args={[DESK.w - 0.3, APRON, DESK.d - 0.1]} />
	</T.Mesh>
	{#each DRAWERS as x (x)}
		<T.Mesh position={[x, apronY, DESK.d / 2 - 0.05]} castShadow material={lacquer}>
			<T.BoxGeometry args={[DRAWER_W, APRON - 0.03, 0.014]} />
		</T.Mesh>
		<!-- a butterfly plate and its ring pull -->
		<T.Mesh geometry={wingGeo} position={[x, apronY + 0.012, DESK.d / 2 - 0.042]} material={brass} />
		<T.Mesh position={[x, apronY - 0.016, DESK.d / 2 - 0.036]} material={brass}>
			<T.TorusGeometry args={[0.02, 0.0035, 10, 28]} />
		</T.Mesh>
		<!-- small butterflies at the drawer's corners -->
		{#each [-1, 1] as s (s)}
			<T.Mesh geometry={smallWing} position={[x + s * (DRAWER_W / 2 - 0.035), apronY + 0.03, DESK.d / 2 - 0.042]} rotation.z={s * 0.6} material={brass} />
			<T.Mesh geometry={smallWing} position={[x + s * (DRAWER_W / 2 - 0.035), apronY - 0.03, DESK.d / 2 - 0.042]} rotation.z={Math.PI - s * 0.6} material={brass} />
		{/each}
	{/each}
	<!-- an openwork apron of 亞 lattice below the drawers, between the legs -->
	<T.Mesh position={[0, DESK.top - DESK.slab - APRON - 0.07, DESK.d / 2 - 0.08]} material={fret}>
		<T.PlaneGeometry args={[DESK.w - 0.58, 0.12]} />
	</T.Mesh>
	<T.Mesh position={[0, DESK.top - DESK.slab - APRON - 0.135, DESK.d / 2 - 0.08]} castShadow material={frame}>
		<T.BoxGeometry args={[DESK.w - 0.56, 0.014, 0.024]} />
	</T.Mesh>
	<!-- end panels with the cloud arch, on their foot rails -->
	{#each [-1, 1] as s (s)}
		<T.Mesh geometry={legGeo} position={[s * (DESK.w / 2 - 0.2), 0.05, 0]} castShadow receiveShadow material={frame} />
		<T.Mesh position={[s * (DESK.w / 2 - 0.2), 0.025, 0]} castShadow receiveShadow material={wood}>
			<T.BoxGeometry args={[0.12, 0.05, DESK.d - 0.02]} />
		</T.Mesh>
		<!-- cloud-scroll feet curling out at each corner -->
		{#each [-1, 1] as fz (fz)}
			<T.Mesh position={[s * (DESK.w / 2 - 0.2), 0.03, fz * (DESK.d / 2 - 0.02)]} rotation.y={Math.PI / 2} castShadow material={frame}>
				<T.TorusGeometry args={[0.03, 0.012, 10, 20, Math.PI * 1.3]} />
			</T.Mesh>
			<T.Mesh position={[s * (DESK.w / 2 - 0.2), DESK.top - DESK.slab - APRON - 0.02, fz * (DESK.d / 2 - 0.06)]} material={brass}>
				<T.BoxGeometry args={[0.062, 0.05, 0.05]} />
			</T.Mesh>
		{/each}
	{/each}
	<!-- a stretcher between the legs at the back -->
	<T.Mesh position={[0, 0.16, -DESK.d / 2 + 0.08]} castShadow material={frame}>
		<T.BoxGeometry args={[DESK.w - 0.4, 0.04, 0.04]} />
	</T.Mesh>
</T.Group>

<!-- ================================ three plain shelves: the read page's rows, labelled by part -->
<Exhibit id="books" size={[SHELF.w, 1.2, SHELF.d]} position={[SHELF.x, 0, HANG + SHELF.d / 2]} order={0} lift={0} rise={0.04} hit={false} {hovered} {onhover} onpick={pick} {still}>
	{#each rows.list as row, r (row.shelf.part)}
		{@const y = SHELF.ys[r]}
		<T.Mesh position={[0, y - SHELF.t / 2, 0]} castShadow receiveShadow material={wood}>
			<T.BoxGeometry args={[SHELF.w, SHELF.t, SHELF.d]} />
		</T.Mesh>
		<!-- iron brackets under the board -->
		{#each [-1, 1] as s (s)}
			<T.Mesh position={[s * (SHELF.w / 2 - 0.14), y - SHELF.t - 0.035, -SHELF.d / 2 + 0.05]} castShadow material={iron}>
				<T.BoxGeometry args={[0.014, 0.07, 0.1]} />
			</T.Mesh>
		{/each}
		<!-- the part's label on the board's front -->
		<T.Mesh
			position={[0, y - SHELF.label[1] / 2 - 0.004, SHELF.d / 2 + 0.006]}
			castShadow
			material={labels[r]}
			onpointerenter={(e: { stopPropagation: () => void }) => (stop(e), onhover(`part:${r}`))}
			onpointerleave={() => hovered === `part:${r}` && onhover(null)}
			onclick={(e: { stopPropagation: () => void }) => (stop(e), pick(`part:${r}`))}
		>
			<T.BoxGeometry args={[SHELF.label[0], SHELF.label[1], 0.012]} />
		</T.Mesh>
		{#each row.books as v (v.id)}
			<T.Group position={[v.at[0] * rows.k, y, (hovered === `vol:${v.id}` ? 0.025 : 0) + 0.01]} rotation.y={v.yaw} scale={rows.k}>
				<T.Group position.y={v.size[1] / 2}>
					<HomeBook volume={v} {ko} withCover {...hoverHandlers(`vol:${v.id}`)} />
				</T.Group>
			</T.Group>
		{/each}
	{/each}
</Exhibit>

<!-- ================================ the three swords, each on its own stand -->
{#each STANDS as st, i (st.id)}
	{@const piece = swords.find((p) => p.id === st.id)}
	<Exhibit id={`sword:${st.id}`} size={[SWORD_LEN + 0.04, st.h + 0.08, 0.12]} position={[STANDS_X, DESK.top, st.z]} order={1 + i * 0.3} lift={0.025} rise={0.05} {hovered} {onhover} onpick={pick} {still}>
		<!-- a low black base and two uprights with a cradle at the top of each -->
		<T.Mesh position.y={0.009} castShadow receiveShadow material={frameWood}>
			<T.BoxGeometry args={[SWORD_LEN * 0.82, 0.018, 0.09]} />
		</T.Mesh>
		{#each [-1, 1] as s (s)}
			<T.Mesh position={[s * SWORD_LEN * 0.3, st.h / 2 + 0.009, 0]} castShadow material={frameWood}>
				<T.BoxGeometry args={[0.026, st.h, 0.036]} />
			</T.Mesh>
			<T.Mesh position={[s * SWORD_LEN * 0.3, st.h + 0.012, 0]} rotation.y={Math.PI / 2} castShadow material={frameWood}>
				<T.TorusGeometry args={[0.018, 0.006, 8, 16, Math.PI]} />
			</T.Mesh>
		{/each}
		{#if piece}
			<T.Group position.y={st.h + 0.014}>
				<T.Group is={piece.group} />
			</T.Group>
		{/if}
	</Exhibit>
{/each}

<!-- ================================ the volume being read, on its reading stand -->
{#if reading}
	<Exhibit id="book" size={[0.34, 0.42, 0.24]} position={[STAND.x, DESK.top, STAND.z]} order={2} lift={0.03} rise={0.06} {hovered} {onhover} onpick={pick} {still}>
		<!-- the stand: a foot, a slanted board, a lip to hold the book -->
		<T.Mesh position={[0, 0.012, 0]} castShadow receiveShadow material={darkWood}>
			<T.BoxGeometry args={[0.3, 0.024, 0.2]} />
		</T.Mesh>
		<T.Group position={[0, 0.02, 0.04]} rotation.x={-STAND.lean}>
			<T.Mesh position={[0, 0.17, -0.012]} castShadow receiveShadow material={wood}>
				<T.BoxGeometry args={[0.3, 0.34, 0.014]} />
			</T.Mesh>
			<T.Mesh position={[0, 0.01, 0.02]} castShadow material={wood}>
				<T.BoxGeometry args={[0.3, 0.02, 0.05]} />
			</T.Mesh>
			<T.Group position={[0, 0.02 + (reading.size[1] * STAND.scale) / 2, reading.size[2] * STAND.scale * 0.5 + 0.004]} scale={STAND.scale}>
				<HomeBook volume={reading} {ko} withCover />
			</T.Group>
		</T.Group>
	</Exhibit>
{/if}

<!-- ================================ an inkstone and a brush pot, for the scholar -->
<T.Group position={[-0.86, DESK.top, 0.03]} rotation.y={0.15}>
	<T.Mesh position.y={0.012} castShadow receiveShadow material={ink}>
		<T.BoxGeometry args={[0.12, 0.024, 0.18]} />
	</T.Mesh>
	<T.Mesh position={[0.1, 0.006, 0.02]} rotation={[0, 0.4, Math.PI / 2]} castShadow material={wood}>
		<T.CylinderGeometry args={[0.005, 0.004, 0.2, 10]} />
	</T.Mesh>
</T.Group>
<T.Group position={[-0.88, DESK.top, BACK + 0.16]}>
	<T.Mesh position.y={0.06} castShadow receiveShadow material={darkWood}>
		<T.CylinderGeometry args={[0.045, 0.045, 0.12, 24]} />
	</T.Mesh>
	{#each [[-0.015, 0.1], [0.012, -0.12], [0.02, 0.18], [-0.01, -0.05]] as [dx, tilt] (dx + ':' + tilt)}
		<T.Mesh position={[dx, 0.15, dx * 0.6]} rotation.z={tilt} castShadow material={wood}>
			<T.CylinderGeometry args={[0.005, 0.004, 0.22, 8]} />
		</T.Mesh>
	{/each}
</T.Group>

<!-- ================================ the figures, from the hall of dress -->
{#each FIGURES as id, i (id)}
	{@const piece = figures.find((f) => f.id === id)}
	<Exhibit id={`figure:${id}`} size={[0.16, FIGURE_H + 0.03, 0.14]} position={[FIGURE_AT.x0 + i * FIGURE_AT.step, DESK.top, FIGURE_AT.z]} order={3 + i * 0.4} lift={0.03} rise={0.05} {hovered} {onhover} onpick={pick} {still}>
		<T.Mesh position.y={0.008} castShadow receiveShadow material={base}>
			<T.CylinderGeometry args={[0.06, 0.064, 0.016, 32]} />
		</T.Mesh>
		{#if piece}
			<T.Group position.y={0.016} rotation.y={-0.12}>
				<T.Group is={piece.group} />
			</T.Group>
		{/if}
	</Exhibit>
{/each}

<!-- ================================ the encyclopedia, leaning on the wall, and its glass -->
<Exhibit
	id="wiki"
	size={[TOME.w + 0.04, TOME.h, 0.2]}
	position={[TOME.x, DESK.top, WALL.z + 0.005 + TOME.h * Math.sin(TOME.lean) + TOME.t * Math.cos(TOME.lean)]}
	order={5} lift={0.02} rise={0.05} {hovered} {onhover} onpick={pick} {still}
>
	<T.Group rotation.x={-TOME.lean}>
		<T.Mesh position={[0, TOME.h / 2, -TOME.t / 2]} castShadow receiveShadow material={tomeMats}>
			<T.BoxGeometry args={[TOME.w, TOME.h, TOME.t]} />
		</T.Mesh>
	</T.Group>
</Exhibit>
<Exhibit id="wiki" size={[0.26, 0.04, 0.14]} position={[GLASS.x, DESK.top, GLASS.z]} rotation={[0, GLASS.turn, 0]} order={5.3} lift={0.02} rise={0.04} {hovered} {onhover} onpick={pick} {still}>
	<T.Group position={[-0.05, 0.012, 0]}>
		<T.Mesh rotation.x={-Math.PI / 2} castShadow material={brass}>
			<T.TorusGeometry args={[0.06, 0.007, 12, 48]} />
		</T.Mesh>
		<T.Mesh rotation.x={-Math.PI / 2} material={glass}>
			<T.CircleGeometry args={[0.057, 40]} />
		</T.Mesh>
		<T.Mesh position={[0.078, 0, 0]} rotation.z={Math.PI / 2} castShadow material={brass}>
			<T.CylinderGeometry args={[0.011, 0.011, 0.024, 16]} />
		</T.Mesh>
		<T.Mesh position={[0.14, 0, 0]} rotation.z={Math.PI / 2} castShadow material={darkWood}>
			<T.CylinderGeometry args={[0.012, 0.01, 0.1, 16]} />
		</T.Mesh>
	</T.Group>
</Exhibit>

<!-- ================================ the love story: a poster, and three stills beside it -->
{#if poster}
	<Exhibit id="poster" size={[POSTER.w + 2 * POSTER.rim, POSTER.h + 2 * POSTER.rim, 0.04]} position={[POSTER.x, POSTER.top - POSTER.h - 2 * POSTER.rim, HANG]} order={6} lift={0.015} rise={0.04} {hovered} {onhover} onpick={pick} {still}>
		<T.Mesh position.y={POSTER.h / 2 + POSTER.rim} castShadow material={frameWood}>
			<T.BoxGeometry args={[POSTER.w + 2 * POSTER.rim, POSTER.h + 2 * POSTER.rim, 0.028]} />
		</T.Mesh>
		<T.Mesh position={[0, POSTER.h / 2 + POSTER.rim, 0.0145]} material={posterMat}>
			<T.PlaneGeometry args={[POSTER.w, POSTER.h]} />
		</T.Mesh>
	</Exhibit>
{/if}
{#each smalls as f (f.r.src)}
	<Exhibit id={`still:${f.i}`} size={[SMALL.w + 2 * SMALL.rim, SMALL.h + 2 * SMALL.rim, 0.04]} position={[SMALL.x, f.y, HANG]} order={6.3 + f.i * 0.3} lift={0.015} rise={0.04} {hovered} {onhover} onpick={pick} {still}>
		<T.Mesh position.y={SMALL.h / 2 + SMALL.rim} castShadow material={frameWood}>
			<T.BoxGeometry args={[SMALL.w + 2 * SMALL.rim, SMALL.h + 2 * SMALL.rim, 0.022]} />
		</T.Mesh>
		<T.Mesh position={[0, SMALL.h / 2 + SMALL.rim, 0.0115]} material={f.mat}>
			<T.PlaneGeometry args={[SMALL.w, SMALL.h]} />
		</T.Mesh>
	</Exhibit>
{/each}

<!-- ================================ the map, a tall hanging scroll with the atlas's relief -->
<Exhibit id="map" size={[SCROLL.w + 0.2, SCROLL.h + 0.2, 0.06]} position={[SCROLL.x, SCROLL.y - (SCROLL.h + 0.2) / 2, HANG]} order={7} lift={0.015} rise={0.04} {hovered} {onhover} onpick={pick} {still}>
	<T.Group position.y={(SCROLL.h + 0.2) / 2}>
		<T.Mesh position.z={-0.006} castShadow material={silk}>
			<T.PlaneGeometry args={[SCROLL.w + 0.08, SCROLL.h + 0.16]} />
		</T.Mesh>
		<HomeMap width={SCROLL.w} height={SCROLL.h} {light} {still} {ko} hold={calendar?.year ?? 668} />
		{#each [1, -1] as s (s)}
			<T.Mesh geometry={ROLLER} position={[0, s * (SCROLL.h / 2 + 0.085), 0.006]} castShadow material={s > 0 ? darkWood : wood} />
			{#each [-1, 1] as e (e)}
				<T.Mesh geometry={KNOB} position={[e * (SCROLL.w / 2 + 0.085), s * (SCROLL.h / 2 + 0.085), 0.006]} castShadow material={brass} />
			{/each}
		{/each}
		<!-- the cord up to its nail -->
		{#each [-1, 1] as e (e)}
			<T.Mesh position={[e * 0.11, SCROLL.h / 2 + 0.14, 0.004]} rotation.z={e * 0.62} material={silk}>
				<T.BoxGeometry args={[0.006, 0.14, 0.003]} />
			</T.Mesh>
		{/each}
		<T.Mesh position={[0, SCROLL.h / 2 + 0.2, 0.004]} material={brass}>
			<T.SphereGeometry args={[0.012, 12, 10]} />
		</T.Mesh>
	</T.Group>
</Exhibit>

<!-- ================================ the calendar, on its nail -->
{#if calendar}
	<Exhibit id="calendar" size={[CAL.w, CAL.h + 0.05, 0.03]} position={[CAL.x, CAL.top - CAL.h, HANG]} order={7.5} lift={0.015} rise={0.04} {hovered} {onhover} onpick={pick} {still}>
		<T.Mesh position={[0, CAL.h / 2, 0.003]} castShadow receiveShadow material={calPaper}>
			<T.PlaneGeometry args={[CAL.w, CAL.h]} />
		</T.Mesh>
		<!-- the pad's backing and the metal strip it hangs by -->
		<T.Mesh position={[0, CAL.h / 2, -0.002]} castShadow material={frameWood}>
			<T.BoxGeometry args={[CAL.w + 0.004, CAL.h + 0.004, 0.004]} />
		</T.Mesh>
		<T.Mesh position={[0, CAL.h + 0.006, 0.006]} castShadow material={iron}>
			<T.BoxGeometry args={[CAL.w + 0.01, 0.022, 0.01]} />
		</T.Mesh>
		<T.Mesh position={[0, CAL.h + 0.04, 0.004]} material={brass}>
			<T.SphereGeometry args={[0.01, 12, 10]} />
		</T.Mesh>
		{#each [-1, 1] as e (e)}
			<T.Mesh position={[e * 0.05, CAL.h + 0.026, 0.004]} rotation.z={e * 0.9} material={iron}>
				<T.BoxGeometry args={[0.003, 0.06, 0.002]} />
			</T.Mesh>
		{/each}
	</Exhibit>
{/if}

<!-- ================================ the relic étagère -->
<T.Group position={[CASE.x, 0, HANG]}>
	{#each [-1, 1] as s (s)}
		<T.Mesh position={[s * (CASE.w / 2 - 0.01), (CASE.ys[0] + CASE.ys[1]) / 2 + 0.06, CASE.d / 2]} castShadow receiveShadow material={darkWood}>
			<T.BoxGeometry args={[0.02, CASE.ys[1] - CASE.ys[0] + 0.36, CASE.d]} />
		</T.Mesh>
	{/each}
	{#each CASE.ys as y (y)}
		<T.Mesh position={[0, y - 0.01, CASE.d / 2]} castShadow receiveShadow material={wood}>
			<T.BoxGeometry args={[CASE.w, 0.02, CASE.d]} />
		</T.Mesh>
	{/each}
	<T.Mesh position={[0, CASE.ys[1] + 0.3, CASE.d / 2]} castShadow receiveShadow material={wood}>
		<T.BoxGeometry args={[CASE.w + 0.02, 0.02, CASE.d + 0.01]} />
	</T.Mesh>
</T.Group>
{#each RELICS as r, i (r.id)}
	{@const piece = relics.find((p) => p.id === r.id)}
	<Exhibit id={`relic:${r.id}`} size={[0.24, r.size + 0.02, CASE.d - 0.02]} position={[CASE.x + r.x, CASE.ys[r.shelf], HANG + CASE.d / 2]} order={8 + i * 0.3} lift={0.02} rise={0.04} {hovered} {onhover} onpick={pick} {still}>
		{#if piece}
			<T.Group is={piece.group} />
		{/if}
	</Exhibit>
{/each}
