<script module lang="ts">
	import { CylinderGeometry, ExtrudeGeometry, LatheGeometry, Path, Shape, Vector2 } from 'three';
	import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

	/** Everything stands inside this box, so the camera can always frame all of it. */
	const BOUNDS = { x: [-2.02, 2.02], y: [0, 2.32] };
	const FOV = 24;

	/** The scholar's desk (서안): its writing surface, how far it runs, and how deep. */
	const DESK = { top: 0.62, w: 3.4, d: 0.92, z: -0.19, slab: 0.05 };
	/** The apron under the top, where the drawers are. */
	const APRON = 0.15;
	/** The hanji wall behind the desk, its posts, and the face things hang on. Three bays. */
	const WALL = { z: -0.74, w: 3.8, h: 2.32 };
	const POSTS = [-WALL.w / 2 + 0.05, -0.72, 0.72, WALL.w / 2 - 0.05];
	const HANG = WALL.z + 0.03;
	const BACK = DESK.z - DESK.d / 2;
	/** Where the lintel's labels sit. */
	const LINTEL = WALL.h - 0.045;

	/* ---- the middle bay: the library, and below it the encyclopedia and the book being read */

	/** Three plain wall shelves, one row of volumes on each, as the read page has them. */
	const SHELF = { x: 0, w: 1.24, d: 0.19, t: 0.028, ys: [1.95, 1.565, 1.18], label: [0.34, 0.05] as [number, number] };
	/** The encyclopedia, standing on the desk and leaning back against the wall. */
	const TOME = { x: -0.3, w: 0.34, h: 0.46, t: 0.2, lean: 0.2 };
	const TOME_Z = WALL.z + 0.005 + TOME.h * Math.sin(TOME.lean) + TOME.t * Math.cos(TOME.lean);
	/** The volume being read, on its reading stand. */
	const STAND = { x: 0.38, z: -0.3, lean: 0.36, scale: 1.3 };

	/* ---- the left bay: the atlas as a hanging scroll, and one picture frame under it */

	const SCROLL = { x: -1.28, y: 1.83, w: 0.5, h: 0.56 };
	const FRAME = { x: -1.28, top: 1.37, w: 0.56, h: 0.36, rim: 0.028 };

	/* ---- the right bay: the swords on a wall rack, the relics on an étagère, the figures below */

	/** A lacquered board on the wall with a ledge; the swords stand on it upright, life size. */
	const RACK = { x: 1.0, w: 0.44, bottom: 1.2, top: 2.2, foot: 1.24 };
	const SWORDS = [
		{ id: 'gesomun-swords', x: -0.14 },
		{ id: 'saingeom', x: 0 },
		{ id: 'chiljido', x: 0.14 }
	];
	/**
	 * The étagère is built to the relics, which stand at their true size like everything else on the
	 * desk: a tall bay for the incense burner (61.8 cm) and the gold crown (32.5 cm), a low one above
	 * for the sun-crow plaque and the mirror (21.2 cm). `size` is each one's true height, for its frame.
	 */
	const CASE = { x: 1.54, w: 0.58, d: 0.26, ys: [1.2, 1.9], top: 2.2 };
	const RELICS = [
		{ id: 'silla', x: -0.14, shelf: 0, size: 0.33, by: 'height' as const, face: false },
		{ id: 'incense-burner', x: 0.14, shelf: 0, size: 0.62, by: 'height' as const, face: false },
		{ id: 'sun-crow', x: -0.14, shelf: 1, size: 0.14, by: 'max' as const, face: true },
		{ id: 'mirror', x: 0.14, shelf: 1, size: 0.22, by: 'max' as const, face: true }
	];
	/** The figures, small as action figures, on the desk under the relics. */
	const FIGURES = ['yushin', 'chunchu', 'sunduk', 'gesomun', 'gyebek'];
	const FIGURE_H = 0.36;
	const FIGURE_AT = { x0: 0.96, step: 0.15, z: -0.04 };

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

	/** A moon jar (달항아리): two thrown bowls joined at the belly, a little lopsided, as they are. */
	function moonJar(h: number): LatheGeometry {
		const k = h / 0.26;
		const profile = [
			[0, 0],
			[0.056, 0],
			[0.06, 0.008],
			[0.085, 0.03],
			[0.112, 0.065],
			[0.128, 0.105],
			[0.131, 0.13],
			[0.127, 0.16],
			[0.112, 0.195],
			[0.088, 0.225],
			[0.068, 0.243],
			[0.064, 0.252],
			[0.069, 0.26],
			[0.062, 0.261],
			[0.058, 0.25]
		].map(([r, y]) => new Vector2(r * k, y * k));
		return new LatheGeometry(profile, 48);
	}

	const ROLLER = new CylinderGeometry(0.016, 0.016, SCROLL.w + 0.14, 20).rotateZ(Math.PI / 2);
	const KNOB = new CylinderGeometry(0.024, 0.024, 0.03, 20).rotateZ(Math.PI / 2);
	const EDGE = new CylinderGeometry(0.016, 0.016, DESK.w - 0.02, 16).rotateZ(Math.PI / 2);
	const JAR = moonJar(0.27);
	/** The bundle under its wrapping cloth: a soft box. */
	const BUNDLE = new RoundedBoxGeometry(0.17, 0.085, 0.14, 4, 0.03);
</script>

<script lang="ts">
	/**
	 * The home page as one scholar's desk (서안) of oiled zelkova against a hanji wall of three bays.
	 * In the middle: the read page's three rows of volumes on plain shelves, and under them on the
	 * desk the encyclopedia leaning on the wall with its glass, and the volume being read on its
	 * stand. On the left: the atlas as a relief scroll playing the borders through the years, and
	 * one frame that slides from picture to picture. On the right: the three swords upright on a
	 * wall rack, the relics on an étagère, and figures from the hall of dress below them. A moon jar,
	 * a blue-and-red lantern, a bojagi bundle, an inkstone with its water dropper, and knotted
	 * tassels make it a Korean room.
	 *
	 * A click on a piece floats it up and brings the camera to it (the page tells its story); a click
	 * on a group (the shelves, the relics, the figures) or on a glass label goes to that page. A
	 * click on the wall lets the piece go. On a narrow screen a drag slides the camera along the desk.
	 */
	import { onMount } from 'svelte';
	import { T, useTask, useThrelte } from '@threlte/core';
	import { HTML, interactivity } from '@threlte/extras';
	import { BackSide, DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Vector3, type Object3D, type PerspectiveCamera, type Texture } from 'three';
	import { useStudio } from '$lib/three/studio.svelte';
	import type { HomeRomance, HomeShelf, HomeVolume } from '$lib/server/home';
	import Exhibit from './Exhibit.svelte';
	import HomeBook from './HomeBook.svelte';
	import HomeMap from './HomeMap.svelte';
	import { picture } from './homePicture';
	import { bojagi, encyclopediaCover, encyclopediaSpine, hanji, najeon, pageEdges, partLabel, yaLattice, zelkova } from './homeMaterials';
	import { freePiece, loadFigures, loadRelics, loadSwords, type Piece } from './homeModels';
	import { crop, slideMaterial } from './slideMaterial';

	let {
		volumes,
		shelves,
		slides,
		active,
		hovered,
		focus,
		light,
		still,
		ko,
		onhover,
		onpick,
		onslide
	}: {
		volumes: HomeVolume[];
		shelves: HomeShelf[];
		/** The pictures the frame turns through. */
		slides: HomeRomance[];
		/** Id of the volume being read. */
		active: string | null;
		hovered: string | null;
		/** The piece in focus: it floats up and the camera comes to it. */
		focus: string | null;
		light: boolean;
		still: boolean;
		ko: boolean;
		onhover: (id: string | null) => void;
		/** A piece's id, a group's `section:…` id, or '' for the wall (let the focus go). */
		onpick: (id: string) => void;
		/** Which picture the frame is showing. */
		onslide?: (index: number) => void;
	} = $props();

	const { size, invalidate, renderer } = useThrelte();
	/* One hit per pointer: a piece before the group it stands in, a group before the wall. */
	const rank = (o: Object3D) => (o.userData.background ? 2 : o.userData.section ? 1 : 0);
	interactivity({
		filter: (hits) => {
			let best = hits[0];
			for (const h of hits) if (rank(h.object) < rank(best.object)) best = h;
			return best ? [best] : [];
		}
	});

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
	/** The sword rack's face: deep red silk, so steel and gilt stand off it. */
	const rackSilk = new MeshStandardMaterial({ color: '#5a1c1a', roughness: 0.85 });
	const glass = new MeshPhysicalMaterial({ color: '#eef6f8', roughness: 0.04, metalness: 0, transmission: 0.9, thickness: 0.01, transparent: true, opacity: 0.35 });
	const base = new MeshStandardMaterial({ color: '#1c1a19', roughness: 0.4, metalness: 0.2 });
	const frameWood = new MeshStandardMaterial({ color: '#2a2018', roughness: 0.55, metalness: 0.05 });
	const lacquer = new MeshPhysicalMaterial({ map: najeon(), color: '#ffffff', roughness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.15, iridescence: 0.6, iridescenceIOR: 1.6 });
	const fret = new MeshPhysicalMaterial({ map: grain, color: '#6e4a36', roughness: 0.42, clearcoat: 0.4, alphaMap: yaLattice(), alphaTest: 0.5, side: DoubleSide });
	const tomeLeather = new MeshStandardMaterial({ color: '#1f2c47', roughness: 0.6 });
	const tomeCover = new MeshStandardMaterial({ color: '#1f2c47', roughness: 0.55, metalness: 0.12 });
	const tomeSpine = new MeshStandardMaterial({ color: '#1a253c', roughness: 0.55, metalness: 0.12 });
	const tomePages = new MeshStandardMaterial({ map: pageEdges(), color: '#ffffff', roughness: 0.9 });
	/** White porcelain, a little warm, under a soft glaze. */
	const porcelain = new MeshPhysicalMaterial({ color: '#f1ebdf', roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25 });
	/** Goryeo celadon, for the water dropper. */
	const celadon = new MeshPhysicalMaterial({ color: '#8fb3a0', roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.1 });
	const wrap = new MeshStandardMaterial({ map: bojagi(), color: '#ffffff', roughness: 0.85 });
	/** The lantern's silk: red body, blue bands (청사초롱), lit from within. */
	const redSilk = new MeshStandardMaterial({ color: '#b3302a', emissive: '#ff6b3d', emissiveIntensity: 0.3, roughness: 0.8, side: DoubleSide });
	const blueSilk = new MeshStandardMaterial({ color: '#1f3f8a', emissive: '#3a5fd0', emissiveIntensity: 0.12, roughness: 0.8, side: DoubleSide });
	const cordRed = new MeshStandardMaterial({ color: '#a3241f', roughness: 0.75 });
	const cordBlue = new MeshStandardMaterial({ color: '#23407f', roughness: 0.75 });
	/** Hit boxes for the groups and the wall: never drawn. */
	const unseen = new MeshBasicMaterial({ visible: false });
	const unseenInside = new MeshBasicMaterial({ visible: false, side: BackSide });

	$effect(() => {
		const korean = ko;
		let gone = false;
		/* The gold leaf is lettered in Noto Serif KR and Platypi: wait for the faces, then gild. */
		void Promise.all([document.fonts.load('700 64px "Noto Serif KR"'), document.fonts.load('700 58px Platypi')]).then(() => {
			if (gone) return;
			tomeCover.map?.dispose();
			tomeSpine.map?.dispose();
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
	/* At night the paper wall dims with the room, the wood darkens a shade, and the lantern glows. */
	$effect(() => {
		paper.color.set(light ? '#ffffff' : '#9a917f');
		wood.color.set(light ? '#ffffff' : '#c8b2a0');
		redSilk.emissiveIntensity = light ? 0.3 : 1.1;
		blueSilk.emissiveIntensity = light ? 0.12 : 0.4;
		slide.uniforms.dim.value = light ? 1 : 0.84;
		invalidate();
	});
	{
		const t = fret.alphaMap!;
		t.repeat.set(22, 1);
	}
	/* BoxGeometry faces: +x, -x, +y, -y, +z, -z. The tome stands with its cover to us, spine to the left. */
	const tomeMats = [tomePages, tomeSpine, tomePages, tomePages, tomeCover, tomeLeather];
	const lipGeo = endLip();
	const legGeo = legPanel(DESK.top - DESK.slab - APRON, DESK.d - 0.1);
	const wingGeo = butterfly(0.07);
	const smallWing = butterfly(0.045);

	/* ------------------------------------------------ where each piece is, for the camera to come to */

	type Box = { x: number; y: number; z: number; w: number; h: number };
	function focusBox(id: string): Box | null {
		const [kind, key] = id.split(':');
		if (kind === 'vol') {
			const v = volumes.find((b) => b.id === key);
			if (!v) return null;
			return { x: v.at[0] * rows.k, y: SHELF.ys[v.row] + v.size[1] * rows.k * 0.7, z: HANG + SHELF.d / 2 + 0.2, w: 0.55, h: 0.55 };
		}
		if (kind === 'part') return { x: 0, y: SHELF.ys[Number(key)] + 0.12, z: HANG + 0.1, w: 1.4, h: 0.5 };
		if (kind === 'figure') {
			const i = FIGURES.indexOf(key);
			return i < 0 ? null : { x: FIGURE_AT.x0 + i * FIGURE_AT.step, y: DESK.top + 0.2, z: FIGURE_AT.z, w: 0.5, h: 0.52 };
		}
		if (kind === 'relic') {
			const r = RELICS.find((x) => x.id === key);
			return r ? { x: CASE.x + r.x, y: CASE.ys[r.shelf] + r.size / 2 + 0.02, z: HANG + 0.12, w: Math.max(0.5, r.size + 0.16), h: Math.max(0.48, r.size + 0.16) } : null;
		}
		if (kind === 'sword') {
			const s = SWORDS.find((x) => x.id === key);
			return s ? { x: RACK.x + s.x, y: RACK.foot + 0.46, z: HANG + 0.12, w: 0.5, h: 1.08 } : null;
		}
		if (id === 'book') return { x: STAND.x, y: DESK.top + 0.22, z: STAND.z + 0.04, w: 0.6, h: 0.6 };
		if (id === 'wiki') return { x: TOME.x + 0.02, y: DESK.top + 0.26, z: TOME_Z, w: 0.62, h: 0.62 };
		if (id === 'map') return { x: SCROLL.x, y: SCROLL.y + 0.02, z: HANG + 0.02, w: 0.8, h: 0.92 };
		if (id === 'gallery') return { x: FRAME.x, y: FRAME.top - FRAME.h / 2 - FRAME.rim, z: HANG + 0.06, w: 0.86, h: 0.6 };
		return null;
	}

	/* ------------------------------------------------ camera: framed to the room, or brought to a piece */

	let lens = $state.raw<PerspectiveCamera | undefined>();
	const TARGET = new Vector3(0, (BOUNDS.y[0] + BOUNDS.y[1]) / 2 - 0.02, DESK.z - 0.1);
	const DIRECTION = new Vector3(0.06, 0.2, 1).normalize();
	/** How far a narrow screen may slide along the desk each way, and where it is now. */
	let reach = $state(0);
	let pan = $state(0);
	/** World units per pixel across the screen, for the drag. */
	let perPixel = 0;
	/** Where the camera is going, and where it is. */
	const goal = { target: TARGET.clone(), distance: 1 };
	const now = { target: TARGET.clone(), distance: 0 };
	let gliding = false;
	let dragging = false;

	function place() {
		if (!lens) return;
		lens.position.copy(now.target).addScaledVector(DIRECTION, now.distance);
		lens.lookAt(now.target);
		invalidate();
	}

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
		const box = focus ? focusBox(focus) : null;
		if (box) {
			goal.target.set(box.x, box.y, box.z);
			goal.distance = Math.min(distance, Math.max((box.h / 2) * 2 / half, (box.w / 2) * 2 / (half * aspect)));
		} else {
			goal.target.copy(TARGET).setX(Math.max(-reach, Math.min(reach, pan)));
			goal.distance = distance;
		}
		/* The first frame, a drag and reduced motion go straight there; a focus glides. */
		if (now.distance === 0 || still || (dragging && !box)) {
			now.target.copy(goal.target);
			now.distance = goal.distance;
			gliding = false;
			place();
		} else {
			gliding = true;
			invalidate();
		}
	});
	useTask(
		(delta) => {
			if (!gliding) return;
			const k = 1 - Math.exp(-Math.min(delta, 0.1) * 4.2);
			now.target.lerp(goal.target, k);
			now.distance += (goal.distance - now.distance) * k;
			if (now.target.distanceToSquared(goal.target) < 1e-8 && Math.abs(goal.distance - now.distance) < 1e-4) {
				now.target.copy(goal.target);
				now.distance = goal.distance;
				gliding = false;
			}
			place();
		},
		{ autoInvalidate: false }
	);

	/* A drag along a narrow screen slides the camera; a drag never also opens what it ends on. */
	let dragged = false;
	onMount(() => {
		const el = renderer.domElement;
		let from: { x: number; pan: number; id: number } | null = null;
		let moved = 0;
		const down = (e: PointerEvent) => {
			if (reach <= 0 || focus) return;
			from = { x: e.clientX, pan, id: e.pointerId };
			moved = 0;
		};
		const move = (e: PointerEvent) => {
			if (!from || e.pointerId !== from.id) return;
			const dx = e.clientX - from.x;
			moved = Math.max(moved, Math.abs(dx));
			if (moved < 6) return;
			dragged = dragging = true;
			pan = Math.max(-reach, Math.min(reach, from.pan - dx * perPixel));
		};
		const up = () => {
			from = null;
			dragging = false;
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
		const widest = Math.max(0.1, ...out.map((r) => Math.max(...r.books.map((v) => Math.abs(v.at[0]) + v.size[0] / 2 + 0.02), 0) * 2));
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

	/** How far each picked volume has come off its shelf (0 on the shelf, 1 out and turned to us). */
	const out = $state<Record<string, number>>({});
	useTask(
		(delta) => {
			const want = focus?.startsWith('vol:') ? focus.slice(4) : null;
			if (want && out[want] === undefined) out[want] = 0;
			for (const id of Object.keys(out)) {
				const target = id === want ? 1 : 0;
				const v = out[id];
				const next = still ? target : v + (target - v) * (1 - Math.exp(-Math.min(delta, 0.1) * 6));
				if (Math.abs(next - target) < 1e-3) {
					if (target === 0) delete out[id];
					else if (v !== 1) out[id] = 1;
					else continue;
				} else out[id] = next;
				invalidate();
			}
		},
		{ autoInvalidate: false }
	);

	/* ------------------------------------------------ the volume being read */

	const reading = $derived(volumes.find((v) => v.id === active) ?? volumes[0]);

	/* ------------------------------------------------ the frame: one picture, sliding to the next */

	const slide = slideMaterial();
	const ASPECT = FRAME.w / FRAME.h;
	const SLIDE_HOLD = 4.5;
	const SLIDE_TIME = 1.1;
	/** Pictures as they load; the frame only moves on to one that is in. */
	let ready: (Texture | null)[] = [];
	let shown = 0;
	let coming = -1;
	let held = 0;
	function showA(t: Texture) {
		slide.uniforms.a.value = t;
		slide.uniforms.cropA.value.copy(crop(t, ASPECT));
		slide.uniforms.paper.value = 0;
		invalidate();
	}
	function load(list: HomeRomance[], i: number) {
		const s = list[i];
		if (!s || ready[i] !== null) return;
		picture(s.src, (t) => {
			if (list !== slides) return;
			ready[i] = t;
			if (i === shown) showA(t);
			invalidate();
		});
	}
	$effect(() => {
		const list = slides;
		ready = list.map(() => null);
		shown = 0;
		coming = -1;
		held = 0;
		slide.uniforms.paper.value = 1;
		slide.uniforms.progress.value = 0;
		load(list, 0);
		load(list, 1);
	});
	useTask(
		(delta) => {
			const count = slides.length;
			if (count < 2 || still) return;
			if (coming < 0) {
				/* Hold while the frame is in focus, so the page and the picture agree. */
				if (focus === 'gallery') return;
				held += Math.min(delta, 0.1);
				if (held < SLIDE_HOLD) return;
				const n = (shown + 1) % count;
				load(slides, n);
				load(slides, (n + 1) % count);
				const t = ready[n];
				if (!t || !ready[shown]) return;
				coming = n;
				slide.uniforms.b.value = t;
				slide.uniforms.cropB.value.copy(crop(t, ASPECT));
			}
			const p = Math.min(1, slide.uniforms.progress.value + Math.min(delta, 0.1) / SLIDE_TIME);
			slide.uniforms.progress.value = p;
			if (p >= 1) {
				shown = coming;
				coming = -1;
				held = 0;
				showA(ready[shown]!);
				slide.uniforms.progress.value = 0;
				onslide?.(shown);
			}
			invalidate();
		},
		{ autoInvalidate: false }
	);

	/* ------------------------------------------------ the borrowed figures, relics and swords */

	let figures = $state.raw<Piece[]>([]);
	let relics = $state.raw<Piece[]>([]);
	let swords = $state.raw<Piece[]>([]);
	onMount(() => {
		let gone = false;
		void loadSwords().then((got) => {
			if (gone) return got.forEach(freePiece);
			swords = got;
			invalidate();
		});
		void loadRelics(RELICS.map((r) => ({ id: r.id, by: r.by, face: r.face }))).then((got) => {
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
		for (const m of [wood, frame, darkWood, paper, brass, ink, iron, silk, rackSilk, glass, base, frameWood, lacquer, fret, tomeLeather, tomeCover, tomeSpine, tomePages, porcelain, celadon, wrap, redSilk, blueSilk, cordRed, cordBlue, unseen, unseenInside, slide]) m.dispose();
		for (const g of [lipGeo, legGeo, wingGeo, smallWing]) g.dispose();
	});

	/** Sun from the front right, high, wide enough to throw the desk's shadow on the wall. */
	function sun(l: import('three').DirectionalLight) {
		l.shadow.mapSize.set(2048, 2048);
		l.shadow.bias = -0.0004;
		l.shadow.normalBias = 0.02;
		l.shadow.radius = 5;
		Object.assign(l.shadow.camera, { left: -2.4, right: 2.4, top: 2.6, bottom: -1.2, near: 0.5, far: 14 });
		l.shadow.camera.updateProjectionMatrix();
	}

	const hoverHandlers = (id: string) => ({
		onhover: () => onhover(id),
		onleave: () => hovered === id && onhover(null),
		onpick: () => pick(id)
	});
	const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
	/** A group's hit box: behind its pieces in the pointer's order, ahead of the wall. */
	const section = (id: string) => ({
		userData: { section: true },
		onpointerenter: (e: { stopPropagation: () => void }) => (stop(e), onhover(id)),
		onpointerleave: () => hovered === id && onhover(null),
		onclick: (e: { stopPropagation: () => void }) => (stop(e), pick(id))
	});

	/* The drawers: three across the apron, each a black-lacquer front inlaid with shell. */
	const DRAWERS = [-1.0, 0, 1.0];
	const DRAWER_W = 0.86;
	const apronY = DESK.top - DESK.slab - APRON / 2;

	/** The glass labels over each part of the room, and where they lead. */
	const PILLS = $derived([
		{ id: 'section:map', en: 'Atlas', ko: '지도', at: [SCROLL.x, LINTEL, WALL.z + 0.08] },
		{ id: 'section:books', en: 'Library', ko: '서가', at: [SHELF.x, LINTEL, WALL.z + 0.08] },
		{ id: 'section:relics', en: 'Relics', ko: '유물', at: [(RACK.x + CASE.x) / 2, LINTEL, WALL.z + 0.08] },
		{ id: 'section:gallery', en: 'Scenes', ko: '장면', at: [FRAME.x, FRAME.top - FRAME.h - 2 * FRAME.rim - 0.04, HANG + 0.03] },
		{ id: 'section:wiki', en: 'Wiki', ko: '백과', at: [TOME.x, DESK.top + TOME.h + 0.035, WALL.z + 0.16] },
		{ id: 'section:read', en: 'Reading', ko: '읽는 중', at: [STAND.x, DESK.top + 0.43, STAND.z - 0.06] },
		{ id: 'section:figures', en: 'Hall of dress', ko: '복식관', at: [FIGURE_AT.x0 + 2 * FIGURE_AT.step, DESK.top - 0.035, DESK.z + DESK.d / 2 + 0.03] }
	] as { id: string; en: string; ko: string; at: [number, number, number] }[]);
</script>

{#snippet tassel(x: number, y: number, z: number, red: boolean)}
	<!-- a maedeup (매듭): a knot, a short cord, and a fringe -->
	<T.Group position={[x, y, z]}>
		<T.Mesh position.y={-0.02} material={red ? cordRed : cordBlue}>
			<T.CylinderGeometry args={[0.0022, 0.0022, 0.04, 6]} />
		</T.Mesh>
		<T.Mesh position.y={-0.045} castShadow material={red ? cordRed : cordBlue}>
			<T.SphereGeometry args={[0.011, 12, 8]} />
		</T.Mesh>
		<T.Mesh position.y={-0.056} material={brass}>
			<T.CylinderGeometry args={[0.006, 0.006, 0.006, 10]} />
		</T.Mesh>
		<T.Mesh position.y={-0.092} castShadow material={red ? cordRed : cordBlue}>
			<T.CylinderGeometry args={[0.006, 0.014, 0.068, 12]} />
		</T.Mesh>
	</T.Group>
{/snippet}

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

<!-- Everything behind and around the desk: a click here lets the focused piece go. -->
<T.Mesh material={unseenInside} userData={{ background: true }} onclick={() => pick('')}>
	<T.SphereGeometry args={[18, 16, 12]} />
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

<!-- ================================ the middle bay: three plain shelves, the read page's rows, labelled by part -->
<T.Mesh position={[SHELF.x, 1.67, HANG + 0.12]} material={unseen} {...section('section:books')}>
	<T.BoxGeometry args={[SHELF.w + 0.1, 1.14, 0.26]} />
</T.Mesh>
<Exhibit id="section:books" size={[SHELF.w, 1.2, SHELF.d]} position={[SHELF.x, 0, HANG + SHELF.d / 2]} order={0} lift={0} rise={0.04} hit={false} {hovered} {onhover} onpick={pick} {still}>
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
			{@const a = out[v.id] ?? 0}
			<T.Group
				position={[v.at[0] * rows.k, y + a * 0.05, (hovered === `vol:${v.id}` ? 0.025 : 0) + 0.01 + a * 0.2]}
				rotation.y={v.yaw * (1 - a)}
				scale={rows.k * (1 + 0.3 * a)}
			>
				<T.Group position.y={v.size[1] / 2}>
					<HomeBook volume={v} {ko} withCover {...hoverHandlers(`vol:${v.id}`)} />
				</T.Group>
			</T.Group>
		{/each}
	{/each}
</Exhibit>

<!-- ================================ the encyclopedia, leaning on the wall, its glass leaning on it -->
<Exhibit id="wiki" size={[TOME.w + 0.06, TOME.h, 0.3]} position={[TOME.x, DESK.top, TOME_Z]} order={2} lift={0.02} rise={0.05} focused={focus === 'wiki'} {hovered} {onhover} onpick={pick} {still}>
	<T.Group rotation.x={-TOME.lean}>
		<T.Mesh position={[0, TOME.h / 2, -TOME.t / 2]} castShadow receiveShadow material={tomeMats}>
			<T.BoxGeometry args={[TOME.w, TOME.h, TOME.t]} />
		</T.Mesh>
		<!-- the reading glass, its foot on the desk a little out from the cover, its rim against it -->
		<T.Group position={[0.14, 0.004, 0.045]} rotation={[-0.2, 0, 0.75]}>
			<T.Mesh position.y={0.058} castShadow material={darkWood}>
				<T.CylinderGeometry args={[0.011, 0.013, 0.115, 16]} />
			</T.Mesh>
			<T.Mesh position.y={0.127} castShadow material={brass}>
				<T.CylinderGeometry args={[0.012, 0.012, 0.024, 16]} />
			</T.Mesh>
			<T.Mesh position.y={0.198} castShadow material={brass}>
				<T.TorusGeometry args={[0.06, 0.007, 12, 48]} />
			</T.Mesh>
			<T.Mesh position.y={0.198} material={glass}>
				<T.CircleGeometry args={[0.057, 40]} />
			</T.Mesh>
		</T.Group>
	</T.Group>
</Exhibit>

<!-- ================================ the volume being read, on its reading stand -->
{#if reading}
	<Exhibit id="book" size={[0.34, 0.42, 0.24]} position={[STAND.x, DESK.top, STAND.z]} order={2.5} lift={0.03} rise={0.06} focused={focus === 'book'} {hovered} {onhover} onpick={pick} {still}>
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

<!-- ================================ the scholar's things: inkstone, water dropper, brush pot -->
<T.Group position={[-0.74, DESK.top, 0.02]} rotation.y={0.15}>
	<T.Mesh position.y={0.012} castShadow receiveShadow material={ink}>
		<T.BoxGeometry args={[0.12, 0.024, 0.18]} />
	</T.Mesh>
	<T.Mesh position={[0.1, 0.006, 0.02]} rotation={[0, 0.4, Math.PI / 2]} castShadow material={wood}>
		<T.CylinderGeometry args={[0.005, 0.004, 0.2, 10]} />
	</T.Mesh>
	<!-- a celadon water dropper (연적), shaped like a peach -->
	<T.Group position={[-0.12, 0, 0.04]}>
		<T.Mesh position.y={0.026} scale={[1, 0.9, 1]} castShadow material={celadon}>
			<T.SphereGeometry args={[0.03, 24, 16]} />
		</T.Mesh>
		<T.Mesh position.y={0.058} rotation.z={0.3} castShadow material={celadon}>
			<T.ConeGeometry args={[0.012, 0.022, 14]} />
		</T.Mesh>
		<T.Mesh position={[0.018, 0.05, 0]} rotation.z={-0.9} scale={[1, 0.35, 0.6]} material={celadon}>
			<T.SphereGeometry args={[0.016, 12, 8]} />
		</T.Mesh>
	</T.Group>
</T.Group>
<T.Group position={[-0.62, DESK.top, BACK + 0.16]}>
	<T.Mesh position.y={0.06} castShadow receiveShadow material={darkWood}>
		<T.CylinderGeometry args={[0.045, 0.045, 0.12, 24]} />
	</T.Mesh>
	{#each [[-0.015, 0.1], [0.012, -0.12], [0.02, 0.18], [-0.01, -0.05]] as [dx, tilt] (dx + ':' + tilt)}
		<T.Mesh position={[dx, 0.15, dx * 0.6]} rotation.z={tilt} castShadow material={wood}>
			<T.CylinderGeometry args={[0.005, 0.004, 0.22, 8]} />
		</T.Mesh>
	{/each}
</T.Group>

<!-- ================================ the left end of the desk: a moon jar, a lantern, a bojagi bundle -->
<T.Mesh geometry={JAR} position={[-1.5, DESK.top, BACK + 0.2]} rotation.y={0.6} castShadow receiveShadow material={porcelain} />
<!-- a cheongsa chorong (청사초롱) hung from its stand: red silk, blue bands, lit from within -->
<T.Group position={[-1.06, DESK.top, BACK + 0.2]}>
	<T.Mesh position.y={0.01} castShadow receiveShadow material={frame}>
		<T.CylinderGeometry args={[0.05, 0.055, 0.02, 24]} />
	</T.Mesh>
	<T.Mesh position={[-0.07, 0.2, 0]} castShadow material={frame}>
		<T.CylinderGeometry args={[0.006, 0.007, 0.38, 10]} />
	</T.Mesh>
	<T.Mesh position={[-0.02, 0.385, 0]} rotation.z={Math.PI / 2} castShadow material={frame}>
		<T.CylinderGeometry args={[0.005, 0.005, 0.11, 10]} />
	</T.Mesh>
	<T.Mesh position={[0.03, 0.36, 0]} material={cordRed}>
		<T.CylinderGeometry args={[0.0018, 0.0018, 0.05, 6]} />
	</T.Mesh>
	<T.Group position={[0.03, 0.235, 0]}>
		<T.Mesh position.y={0.095} castShadow material={frameWood}>
			<T.CylinderGeometry args={[0.03, 0.058, 0.014, 24]} />
		</T.Mesh>
		<T.Mesh position.y={0.072} castShadow material={blueSilk}>
			<T.CylinderGeometry args={[0.064, 0.064, 0.034, 24, 1, true]} />
		</T.Mesh>
		<T.Mesh position.y={-0.002} castShadow material={redSilk}>
			<T.CylinderGeometry args={[0.064, 0.064, 0.116, 24, 1, true]} />
		</T.Mesh>
		<T.Mesh position.y={-0.075} castShadow material={blueSilk}>
			<T.CylinderGeometry args={[0.064, 0.064, 0.03, 24, 1, true]} />
		</T.Mesh>
		<T.Mesh position.y={-0.094} castShadow material={frameWood}>
			<T.CylinderGeometry args={[0.058, 0.04, 0.012, 24]} />
		</T.Mesh>
		{@render tassel(0, -0.1, 0, true)}
		<T.PointLight position.y={0} intensity={light ? 0.05 : 0.5} distance={1.1} decay={2} color="#ffb070" />
	</T.Group>
</T.Group>
<!-- a bundle wrapped in patchwork bojagi (보자기), knotted at the top -->
<T.Group position={[-1.3, DESK.top, 0.06]} rotation.y={-0.35}>
	<T.Mesh geometry={BUNDLE} position.y={0.0425} castShadow receiveShadow material={wrap} />
	<!-- the two corners tied over the top, and their ears -->
	<T.Mesh position.y={0.092} scale={[1.2, 0.75, 1]} castShadow material={wrap}>
		<T.SphereGeometry args={[0.02, 14, 10]} />
	</T.Mesh>
	{#each [-1, 1] as s (s)}
		<T.Mesh position={[s * 0.034, 0.104, 0]} rotation={[0, 0, -s * 1.15]} scale={[1, 1, 0.45]} castShadow material={wrap}>
			<T.ConeGeometry args={[0.017, 0.06, 12]} />
		</T.Mesh>
	{/each}
</T.Group>

<!-- ================================ the left bay: the atlas, a tall hanging scroll with the atlas's relief -->
<Exhibit id="map" size={[SCROLL.w + 0.2, SCROLL.h + 0.2, 0.06]} position={[SCROLL.x, SCROLL.y - (SCROLL.h + 0.2) / 2, HANG]} order={3} lift={0.015} rise={0.04} focused={focus === 'map'} {hovered} {onhover} onpick={pick} {still}>
	<T.Group position.y={(SCROLL.h + 0.2) / 2}>
		<T.Mesh position.z={-0.006} castShadow material={silk}>
			<T.PlaneGeometry args={[SCROLL.w + 0.08, SCROLL.h + 0.16]} />
		</T.Mesh>
		<HomeMap width={SCROLL.w} height={SCROLL.h} {light} {still} {ko} hold={668} />
		{#each [1, -1] as s (s)}
			<T.Mesh geometry={ROLLER} position={[0, s * (SCROLL.h / 2 + 0.085), 0.006]} castShadow material={s > 0 ? darkWood : wood} />
			{#each [-1, 1] as e (e)}
				<T.Mesh geometry={KNOB} position={[e * (SCROLL.w / 2 + 0.085), s * (SCROLL.h / 2 + 0.085), 0.006]} castShadow material={brass} />
			{/each}
		{/each}
		<!-- tassels from the lower roller's ends -->
		{#each [-1, 1] as e (e)}
			{@render tassel(e * (SCROLL.w / 2 + 0.085), -(SCROLL.h / 2 + 0.1), 0.01, e < 0)}
		{/each}
		<!-- the cord up to its nail under the lintel -->
		{#each [-1, 1] as e (e)}
			<T.Mesh position={[e * 0.07, SCROLL.h / 2 + 0.125, 0.004]} rotation.z={e * 0.9} material={silk}>
				<T.BoxGeometry args={[0.006, 0.1, 0.003]} />
			</T.Mesh>
		{/each}
		<T.Mesh position={[0, SCROLL.h / 2 + 0.16, 0.004]} material={brass}>
			<T.SphereGeometry args={[0.011, 12, 10]} />
		</T.Mesh>
	</T.Group>
</Exhibit>

<!-- ================================ one frame, sliding from picture to picture -->
<Exhibit
	id="gallery"
	size={[FRAME.w + 2 * FRAME.rim, FRAME.h + 2 * FRAME.rim, 0.04]}
	position={[FRAME.x, FRAME.top - FRAME.h - 2 * FRAME.rim, HANG]}
	order={3.5}
	lift={0.015}
	rise={0.04}
	focused={focus === 'gallery'}
	{hovered}
	{onhover}
	onpick={pick}
	{still}
>
	<T.Mesh position.y={FRAME.h / 2 + FRAME.rim} castShadow material={frameWood}>
		<T.BoxGeometry args={[FRAME.w + 2 * FRAME.rim, FRAME.h + 2 * FRAME.rim, 0.026]} />
	</T.Mesh>
	<T.Mesh position={[0, FRAME.h / 2 + FRAME.rim, 0.0135]} material={slide}>
		<T.PlaneGeometry args={[FRAME.w, FRAME.h]} />
	</T.Mesh>
</Exhibit>

<!-- ================================ the right bay: the swords upright on their rack -->
<T.Mesh position={[(RACK.x - RACK.w / 2 + CASE.x + CASE.w / 2) / 2, (RACK.bottom + CASE.top) / 2 + 0.01, HANG + 0.1]} material={unseen} {...section('section:relics')}>
	<T.BoxGeometry args={[CASE.x + CASE.w / 2 - (RACK.x - RACK.w / 2) + 0.04, CASE.top - RACK.bottom + 0.08, 0.24]} />
</T.Mesh>
<T.Group position={[RACK.x, 0, HANG]}>
	<T.Mesh position={[0, (RACK.bottom + RACK.top) / 2, 0.012]} castShadow receiveShadow material={rackSilk}>
		<T.BoxGeometry args={[RACK.w, RACK.top - RACK.bottom, 0.024]} />
	</T.Mesh>
	<!-- a frame of the dark wood round the lacquer -->
	{#each [-1, 1] as s (s)}
		<T.Mesh position={[s * (RACK.w / 2 - 0.008), (RACK.bottom + RACK.top) / 2, 0.026]} castShadow material={frame}>
			<T.BoxGeometry args={[0.016, RACK.top - RACK.bottom, 0.012]} />
		</T.Mesh>
		<T.Mesh position={[0, s > 0 ? RACK.top - 0.008 : RACK.bottom + 0.008, 0.026]} castShadow material={frame}>
			<T.BoxGeometry args={[RACK.w, 0.016, 0.012]} />
		</T.Mesh>
		{@render tassel(s * (RACK.w / 2 - 0.008), RACK.top - 0.01, 0.036, s > 0)}
	{/each}
	<!-- the ledge the points stand up from, and brass pegs at the guard -->
	<T.Mesh position={[0, RACK.foot - 0.012, 0.055]} castShadow receiveShadow material={frame}>
		<T.BoxGeometry args={[RACK.w - 0.04, 0.02, 0.07]} />
	</T.Mesh>
	{#each SWORDS as sw (sw.id)}
		{#each [-1, 1] as s (s)}
			<T.Mesh position={[sw.x + s * 0.03, RACK.foot + 0.2, 0.05]} rotation.x={Math.PI / 2} castShadow material={brass}>
				<T.CylinderGeometry args={[0.005, 0.005, 0.05, 10]} />
			</T.Mesh>
		{/each}
	{/each}
</T.Group>
{#each SWORDS as sw, i (sw.id)}
	{@const piece = swords.find((p) => p.id === sw.id)}
	<Exhibit id={`sword:${sw.id}`} size={[0.12, 0.9, 0.1]} position={[RACK.x + sw.x, RACK.foot, HANG + 0.06]} order={4 + i * 0.3} lift={0.02} rise={0.05} focused={focus === `sword:${sw.id}`} {hovered} {onhover} onpick={pick} {still}>
		{#if piece}
			<T.Group is={piece.group} />
		{/if}
	</Exhibit>
{/each}

<!-- ================================ the relic étagère -->
<T.Group position={[CASE.x, 0, HANG]}>
	{#each [-1, 1] as s (s)}
		<T.Mesh position={[s * (CASE.w / 2 - 0.01), (CASE.ys[0] + CASE.top) / 2 - 0.01, CASE.d / 2]} castShadow receiveShadow material={darkWood}>
			<T.BoxGeometry args={[0.02, CASE.top - CASE.ys[0] + 0.04, CASE.d]} />
		</T.Mesh>
	{/each}
	{#each CASE.ys as y (y)}
		<T.Mesh position={[0, y - 0.01, CASE.d / 2]} castShadow receiveShadow material={wood}>
			<T.BoxGeometry args={[CASE.w, 0.02, CASE.d]} />
		</T.Mesh>
	{/each}
	<T.Mesh position={[0, CASE.top, CASE.d / 2]} castShadow receiveShadow material={wood}>
		<T.BoxGeometry args={[CASE.w + 0.02, 0.02, CASE.d + 0.01]} />
	</T.Mesh>
</T.Group>
{#each RELICS as r, i (r.id)}
	{@const piece = relics.find((p) => p.id === r.id)}
	<Exhibit id={`relic:${r.id}`} size={[0.26, r.size + 0.02, CASE.d - 0.02]} position={[CASE.x + r.x, CASE.ys[r.shelf], HANG + CASE.d / 2]} order={5 + i * 0.3} lift={0.02} rise={0.04} focused={focus === `relic:${r.id}`} {hovered} {onhover} onpick={pick} {still}>
		{#if piece}
			<T.Group is={piece.group} />
		{/if}
	</Exhibit>
{/each}

<!-- ================================ the figures, from the hall of dress, under the relics -->
<T.Mesh position={[FIGURE_AT.x0 + 2 * FIGURE_AT.step, DESK.top + 0.21, FIGURE_AT.z]} material={unseen} {...section('section:figures')}>
	<T.BoxGeometry args={[4 * FIGURE_AT.step + 0.2, 0.44, 0.24]} />
</T.Mesh>
{#each FIGURES as id, i (id)}
	{@const piece = figures.find((f) => f.id === id)}
	<Exhibit id={`figure:${id}`} size={[0.13, FIGURE_H + 0.03, 0.13]} position={[FIGURE_AT.x0 + i * FIGURE_AT.step, DESK.top, FIGURE_AT.z]} order={6 + i * 0.4} lift={0.03} rise={0.05} focused={focus === `figure:${id}`} {hovered} {onhover} onpick={pick} {still}>
		<T.Mesh position.y={0.008} castShadow receiveShadow material={base}>
			<T.CylinderGeometry args={[0.055, 0.058, 0.016, 32]} />
		</T.Mesh>
		{#if piece}
			<T.Group position.y={0.016} rotation.y={-0.12}>
				<T.Group is={piece.group} />
			</T.Group>
		{/if}
	</Exhibit>
{/each}

<!-- ================================ glass labels for the parts of the room -->
{#each PILLS as p (p.id)}
	<HTML position={p.at} center zIndexRange={[4, 0]}>
		<button
			type="button"
			class="pill"
			class:quiet={!!focus}
			class:lit={hovered === p.id}
			onclick={() => pick(p.id)}
			onpointerenter={() => onhover(p.id)}
			onpointerleave={() => hovered === p.id && onhover(null)}
		>
			{ko ? p.ko : p.en}
		</button>
	</HTML>
{/each}

<style>
	.pill {
		display: block;
		padding: 0.2rem 0.6rem;
		border: 1px solid rgb(255 255 255 / 0.34);
		border-radius: 999px;
		background: rgb(255 255 255 / 0.16);
		backdrop-filter: blur(10px) saturate(1.5);
		-webkit-backdrop-filter: blur(10px) saturate(1.5);
		box-shadow:
			0 1px 0 rgb(255 255 255 / 0.25) inset,
			0 2px 10px rgb(0 0 0 / 0.12);
		color: var(--fg-strong);
		font: 600 0.62rem/1.2 var(--sans, Inter, sans-serif);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		white-space: nowrap;
		cursor: pointer;
		opacity: 0.82;
		transition:
			opacity 0.25s ease,
			background 0.2s ease,
			transform 0.2s ease;
	}

	.pill:hover,
	.pill.lit {
		opacity: 1;
		background: rgb(255 255 255 / 0.3);
		transform: translateY(-1px);
	}

	.pill.quiet {
		opacity: 0.28;
	}

	.pill:focus-visible {
		outline: 2px solid var(--highlight);
		outline-offset: 2px;
	}
</style>
