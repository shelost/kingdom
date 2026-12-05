<script module lang="ts">
	import { CylinderGeometry, ExtrudeGeometry, Path, Shape } from 'three';

	/** Everything stands inside this box, so the camera can always frame all of it. */
	const BOUNDS = { x: [-2.4, 2.4], y: [0, 2.32] };
	const FOV = 24;

	/** The scholar's desk (서안): its writing surface, how far it runs, and how deep. */
	const DESK = { top: 0.6, w: 3.9, d: 0.86, z: -0.23, slab: 0.045 };
	const APRON = 0.12;
	/** The hanji wall behind the desk, and the face things hang on. */
	const WALL = { z: -0.74, w: 4.7, h: 2.32 };
	const HANG = WALL.z + 0.03;
	const FRONT = DESK.z + DESK.d / 2;
	const BACK = DESK.z - DESK.d / 2;

	/** The bookcase on the desk's left end: three rows, as on the read page. */
	const CASE = { x: -1.3, w: 1.12, d: 0.3, z: BACK + 0.17, post: 0.035, board: 0.016, head: 0.035 };

	/** The volume being read, on its reading stand, and the encyclopedia beside it. */
	const STAND = { x: -0.18, z: -0.22, lean: 0.36, scale: 1.3 };
	const TOME = { x: 0.52, z: -0.12, w: 0.46, t: 0.13, d: 0.34, turn: 0.22 };

	/** The figures, small as action figures, along the desk's front right. */
	const FIGURES = ['yushin', 'chunchu', 'sunduk', 'gesomun', 'gyebek'];
	const FIGURE_H = 0.36;
	const FIGURE_AT = { x0: 0.98, step: 0.22, z: -0.02 };

	/** The romance stills, two by two over the bookcase. */
	const STILL = { w: 0.4, h: 0.25, xs: [-1.56, -1.04], gap: 0.05 };

	/** The map, a hanging scroll in the middle of the wall. */
	const SCROLL = { x: 0.0, y: 1.5, w: 1.0, h: 0.62 };

	/** The sword rack over the right of the desk, and the relic shelf under it. */
	const SWORDS = [
		{ id: 'chiljido', y: 2.02 },
		{ id: 'three-ring-sword', y: 1.86 },
		{ id: 'hwandudaedo', y: 1.7 }
	];
	const RACK = { x: 1.4, w: 0.98, length: 0.86 };
	const SHELF = { x: 1.4, y: 1.2, w: 1.1, d: 0.19 };
	const RELICS = [
		{ id: 'sun-crow', x: 0.98, size: 0.2, by: 'max' as const, face: true },
		{ id: 'silla', x: 1.27, size: 0.3, by: 'height' as const, face: false },
		{ id: 'incense-burner', x: 1.57, size: 0.3, by: 'height' as const, face: false },
		{ id: 'mirror', x: 1.84, size: 0.2, by: 'max' as const, face: true }
	];

	/** The upturned end of the desk's top (翹頭): a side profile, extruded through its depth. */
	function endLip(): ExtrudeGeometry {
		const s = new Shape();
		s.moveTo(0, -DESK.slab);
		s.lineTo(0.1, -DESK.slab);
		s.quadraticCurveTo(0.2, -DESK.slab, 0.215, 0.07);
		s.lineTo(0.175, 0.078);
		s.quadraticCurveTo(0.16, 0, 0.0, 0);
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
		const g = new ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 16 });
		g.translate(0, 0, -0.0225);
		g.rotateY(Math.PI / 2);
		return g;
	}

	const ROLLER = new CylinderGeometry(0.016, 0.016, SCROLL.w + 0.14, 20).rotateZ(Math.PI / 2);
	const KNOB = new CylinderGeometry(0.024, 0.024, 0.03, 20).rotateZ(Math.PI / 2);
</script>

<script lang="ts">
	/**
	 * The home page as one great scholar's desk (서안) of oiled zelkova against a hanji wall,
	 * after the author's own room: the read page's shelf of volumes in a bookcase on the left,
	 * the volume being read on a reading stand in the middle, the encyclopedia with a magnifying
	 * glass beside it, figures from the hall of dress along the front, and on the wall the love
	 * scenes of the chronicle, the map as a hanging scroll, three swords on a rack and relics on a
	 * shelf. The camera holds still; only a resize moves it.
	 */
	import { onMount } from 'svelte';
	import { T, useThrelte } from '@threlte/core';
	import { interactivity } from '@threlte/extras';
	import { CanvasTexture, MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace, Vector3, type PerspectiveCamera } from 'three';
	import { useStudio } from '$lib/three/studio.svelte';
	import type { HomeRomance, HomeShelf, HomeVolume } from '$lib/server/home';
	import Exhibit from './Exhibit.svelte';
	import HomeBook from './HomeBook.svelte';
	import { cover, picture } from './homePicture';
	import { encyclopediaCover, encyclopediaSpine, hanji, pageEdges, zelkova } from './homeMaterials';
	import { freePiece, loadFigures, loadRelics, type Piece } from './homeModels';

	let {
		volumes,
		shelves,
		romance,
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
		/** Id of the volume being read. */
		active: string | null;
		hovered: string | null;
		light: boolean;
		still: boolean;
		ko: boolean;
		onhover: (id: string | null) => void;
		onpick: (id: string) => void;
	} = $props();

	const { size, invalidate } = useThrelte();
	interactivity({ filter: (hits) => hits.slice(0, 1) });

	/* Soft studio reflections, so brass, gilt and lacquer read as themselves. */
	useStudio(0.5);

	/* ------------------------------------------------ materials */

	const grain = zelkova();
	const wood = new MeshPhysicalMaterial({ map: grain, color: '#ffffff', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.5 });
	const darkWood = new MeshPhysicalMaterial({ map: grain, color: '#8a6a55', roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.5 });
	const paper = new MeshStandardMaterial({ map: hanji(), color: '#ffffff', roughness: 0.95 });
	const brass = new MeshStandardMaterial({ color: '#c9a25a', metalness: 1, roughness: 0.32 });
	const iron = new MeshStandardMaterial({ color: '#2b2622', metalness: 0.6, roughness: 0.5 });
	const ink = new MeshStandardMaterial({ color: '#1a1816', roughness: 0.35 });
	const silk = new MeshStandardMaterial({ color: '#2e3d5c', roughness: 0.7 });
	const cream = new MeshStandardMaterial({ color: '#efe6d2', roughness: 0.9 });
	const glass = new MeshPhysicalMaterial({ color: '#eef6f8', roughness: 0.04, metalness: 0, transmission: 0.9, thickness: 0.01, transparent: true, opacity: 0.35 });
	const base = new MeshStandardMaterial({ color: '#1c1a19', roughness: 0.4, metalness: 0.2 });
	const frameWood = new MeshStandardMaterial({ color: '#2a2018', roughness: 0.55, metalness: 0.05 });
	const tomeLeather = new MeshStandardMaterial({ color: '#1d2a44', roughness: 0.6 });
	const tomeCover = new MeshStandardMaterial({ color: '#1d2a44', roughness: 0.55, metalness: 0.15 });
	const tomeSpine = new MeshStandardMaterial({ color: '#172238', roughness: 0.55, metalness: 0.15 });
	const tomePages = new MeshStandardMaterial({ map: pageEdges(), color: '#ffffff', roughness: 0.9 });
	$effect(() => {
		const korean = ko;
		let gone = false;
		/* The gold leaf is lettered in Noto Serif KR and Platypi: wait for the faces, then gild. */
		void Promise.all([document.fonts.load('700 64px "Noto Serif KR"'), document.fonts.load('600 58px Platypi')]).then(() => {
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
		wood.color.set(light ? '#ffffff' : '#c8b2a0');
		invalidate();
	});
	/* BoxGeometry faces: +x, -x, +y, -y, +z, -z. The tome lies flat with its spine to the left. */
	const tomeMats = [tomePages, tomeSpine, tomeCover, tomeLeather, tomePages, tomePages];
	const lipGeo = endLip();
	const legGeo = legPanel(DESK.top - DESK.slab - APRON, DESK.d - 0.1);

	/* ------------------------------------------------ camera: framed to the room, still */

	let lens = $state.raw<PerspectiveCamera | undefined>();
	const TARGET = new Vector3(0, (BOUNDS.y[0] + BOUNDS.y[1]) / 2 - 0.02, DESK.z - 0.1);
	const DIRECTION = new Vector3(0.1, 0.26, 1).normalize();
	$effect(() => {
		if (!lens) return;
		const { width, height } = $size;
		const aspect = width / Math.max(1, height);
		const half = Math.tan(((FOV / 2) * Math.PI) / 180);
		const across = (BOUNDS.x[1] - BOUNDS.x[0]) / 2;
		const tall = (BOUNDS.y[1] - BOUNDS.y[0]) / 2;
		/* Tall, narrow screens crop the far ends a little rather than shrinking it all to a strip. */
		const snug = aspect < 1 ? 0.86 : 1.08;
		const distance = Math.max((tall * 1.08) / half, (across * snug) / (half * aspect));
		lens.position.copy(TARGET).addScaledVector(DIRECTION, distance);
		lens.lookAt(TARGET);
		invalidate();
	});

	/* ------------------------------------------------ the bookcase, as the read page's shelf */

	const shelfBox = $derived.by(() => {
		const xs = volumes.map((v) => v.at[0]);
		const lo = Math.min(...xs, 0) - 0.08;
		const hi = Math.max(...xs, 0) + 0.08;
		const floor = Math.min(...shelves.map((b) => b.y), 0);
		const roof = Math.max(...volumes.map((v) => v.at[1] + v.size[1] / 2), 0);
		const k = (CASE.w - 2 * CASE.post - 0.04) / Math.max(0.1, hi - lo);
		return { k, mid: (lo + hi) / 2, floor, height: (roof - floor) * k + 0.04 };
	});
	/** A book's place in the bookcase: the read page's pose, scaled down and set on the case's floor. */
	const shelved = (v: HomeVolume): [number, number, number] => [
		(v.at[0] - shelfBox.mid) * shelfBox.k,
		CASE.board + (v.at[1] - shelfBox.floor) * shelfBox.k,
		v.at[2] * shelfBox.k
	];

	/* ------------------------------------------------ the volume being read */

	const reading = $derived(volumes.find((v) => v.id === active) ?? volumes[0]);

	/* ------------------------------------------------ the romance stills */

	const frames = $derived(
		romance.slice(0, 4).map((r, i) => {
			const mat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });
			mat.map = picture(r.src, (t) => {
				cover(t, STILL.w / STILL.h);
				mat.needsUpdate = true;
				invalidate();
			});
			/* Rows from the bookcase's head up, so none hides behind it. */
			const row = 1 - Math.floor(i / 2);
			const top = DESK.top + shelfBox.height + CASE.head + STILL.gap + (row + 1) * (STILL.h + 0.05) + row * STILL.gap - 0.02;
			return { r, i, mat, x: STILL.xs[i % 2], y: top };
		})
	);
	$effect(() => {
		const made = frames;
		return () => made.forEach((f) => f.mat.dispose());
	});

	/* ------------------------------------------------ the map on its scroll */

	const mapMat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
	$effect(() => {
		const c = document.createElement('canvas');
		c.width = 800;
		c.height = 496;
		const ctx = c.getContext('2d')!;
		const paint = (img?: HTMLImageElement) => {
			ctx.fillStyle = '#ebe0c6';
			ctx.fillRect(0, 0, c.width, c.height);
			ctx.strokeStyle = 'rgba(90, 70, 40, 0.1)';
			for (let i = 1; i < 10; i++) {
				ctx.beginPath();
				ctx.moveTo((i * c.width) / 10, 0);
				ctx.lineTo((i * c.width) / 10, c.height);
				ctx.stroke();
			}
			if (img) {
				/* The file is the sea, with the land cut out of it: tint it and lay it over the paper. */
				const sea = document.createElement('canvas');
				sea.width = c.width;
				sea.height = c.height;
				const sx = sea.getContext('2d')!;
				const w = c.width * 0.92;
				const h = (img.height / img.width) * w;
				sx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2 + c.height * 0.1, w, h);
				sx.globalCompositeOperation = 'source-in';
				sx.fillStyle = '#9fb3b6';
				sx.fillRect(0, 0, c.width, c.height);
				ctx.drawImage(sea, 0, 0);
			}
			ctx.fillStyle = 'rgba(60, 40, 20, 0.75)';
			ctx.font = '600 34px "Noto Serif KR", serif';
			ctx.textAlign = 'right';
			ctx.fillText('三韓地圖', c.width - 36, 58);
			ctx.fillStyle = '#b3201f';
			ctx.fillRect(c.width - 84, 76, 44, 44);
			const t = new CanvasTexture(c);
			t.colorSpace = SRGBColorSpace;
			t.anisotropy = 8;
			mapMat.map?.dispose();
			mapMat.map = t;
			mapMat.needsUpdate = true;
			invalidate();
		};
		paint();
		const img = new Image();
		img.onload = () => paint(img);
		img.src = '/map-land.svg';
	});

	/* ------------------------------------------------ the borrowed figures, relics and swords */

	let figures = $state.raw<Piece[]>([]);
	let relics = $state.raw<Piece[]>([]);
	let swords = $state.raw<Piece[]>([]);
	onMount(() => {
		let gone = false;
		void loadRelics([
			...RELICS.map((r) => ({ id: r.id, size: r.size, by: r.by, face: r.face })),
			...SWORDS.map((s) => ({ id: s.id, size: RACK.length, by: 'max' as const, lay: true }))
		]).then((got) => {
			if (gone) return got.forEach(freePiece);
			relics = got.filter((p) => RELICS.some((r) => r.id === p.id));
			swords = got.filter((p) => SWORDS.some((s) => s.id === p.id));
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
		for (const m of [wood, darkWood, paper, brass, iron, ink, silk, cream, glass, base, frameWood, tomeLeather, tomeCover, tomeSpine, tomePages, mapMat]) m.dispose();
		mapMat.map?.dispose();
		lipGeo.dispose();
		legGeo.dispose();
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
		onpick: () => onpick(id)
	});
</script>

<T.PerspectiveCamera bind:ref={lens} makeDefault fov={FOV} near={0.1} far={40} />

<T.HemisphereLight args={[light ? '#ffffff' : '#fff3e2', light ? '#efe6d8' : '#2a2018', light ? 1.0 : 0.62]} />
<T.DirectionalLight position={[2.4, 4.6, 3.6]} intensity={light ? 2.0 : 1.5} castShadow oncreate={sun} />
<T.DirectionalLight position={[-3, 2.2, 2]} intensity={0.32} color="#e6eeff" />
<T.SpotLight position={[0.1, 2.9, 1.4]} angle={0.42} penumbra={0.85} intensity={light ? 5 : 8} color="#ffe9c8" />

<!-- No floor: only the shadow it would catch. -->
<T.Mesh rotation.x={-Math.PI / 2} receiveShadow>
	<T.PlaneGeometry args={[12, 12]} />
	<T.ShadowMaterial opacity={light ? 0.12 : 0.35} />
</T.Mesh>

<!-- ================================ the wall: hanji between posts, a wooden skirting -->
<T.Mesh position={[0, WALL.h / 2, WALL.z]} receiveShadow material={paper}>
	<T.PlaneGeometry args={[WALL.w, WALL.h]} />
</T.Mesh>
{#each [-WALL.w / 2 + 0.05, -0.72, 0.72, WALL.w / 2 - 0.05] as x (x)}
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

<!-- ================================ the desk: zelkova top with upturned ends, cloud-cut legs, drawers with brass -->
<T.Group position={[0, 0, DESK.z]}>
	<T.Mesh position.y={DESK.top - DESK.slab / 2} castShadow receiveShadow material={wood}>
		<T.BoxGeometry args={[DESK.w, DESK.slab, DESK.d]} />
	</T.Mesh>
	<T.Mesh geometry={lipGeo} position={[DESK.w / 2 - 0.004, DESK.top, 0]} castShadow receiveShadow material={wood} />
	<T.Mesh geometry={lipGeo} position={[-DESK.w / 2 + 0.004, DESK.top, 0]} scale.x={-1} castShadow receiveShadow material={wood} />
	<!-- the apron under the top, with two drawers -->
	<T.Mesh position={[0, DESK.top - DESK.slab - APRON / 2, 0]} castShadow receiveShadow material={darkWood}>
		<T.BoxGeometry args={[DESK.w - 0.3, APRON, DESK.d - 0.08]} />
	</T.Mesh>
	{#each [-0.85, 0.85] as x (x)}
		<T.Mesh position={[x, DESK.top - DESK.slab - APRON / 2, DESK.d / 2 - 0.035]} castShadow material={wood}>
			<T.BoxGeometry args={[1.1, APRON - 0.026, 0.012]} />
		</T.Mesh>
		<T.Mesh position={[x, DESK.top - DESK.slab - APRON / 2, DESK.d / 2 - 0.024]} material={brass}>
			<T.CylinderGeometry args={[0.03, 0.03, 0.004, 24]} />
		</T.Mesh>
		<T.Mesh position={[x, DESK.top - DESK.slab - APRON / 2 - 0.022, DESK.d / 2 - 0.02]} material={brass}>
			<T.TorusGeometry args={[0.022, 0.0035, 10, 28]} />
		</T.Mesh>
		{#each [-1, 1] as s (s)}
			<T.Mesh position={[x + s * 0.53, DESK.top - DESK.slab - APRON / 2, DESK.d / 2 - 0.027]} material={brass}>
				<T.BoxGeometry args={[0.04, APRON - 0.03, 0.003]} />
			</T.Mesh>
		{/each}
	{/each}
	<!-- end panels with the cloud arch, on their foot rails -->
	{#each [-1, 1] as s (s)}
		<T.Mesh geometry={legGeo} position={[s * (DESK.w / 2 - 0.2), 0.05, 0]} castShadow receiveShadow material={darkWood} />
		<T.Mesh position={[s * (DESK.w / 2 - 0.2), 0.025, 0]} castShadow receiveShadow material={wood}>
			<T.BoxGeometry args={[0.11, 0.05, DESK.d - 0.02]} />
		</T.Mesh>
		{#each [-1, 1] as fz (fz)}
			<T.Mesh position={[s * (DESK.w / 2 - 0.2), DESK.top - DESK.slab - APRON - 0.02, fz * (DESK.d / 2 - 0.06)]} material={brass}>
				<T.BoxGeometry args={[0.052, 0.05, 0.05]} />
			</T.Mesh>
		{/each}
	{/each}
	<!-- a stretcher between the legs at the back -->
	<T.Mesh position={[0, 0.16, -DESK.d / 2 + 0.08]} castShadow material={darkWood}>
		<T.BoxGeometry args={[DESK.w - 0.4, 0.04, 0.04]} />
	</T.Mesh>
</T.Group>

<!-- ================================ the bookcase: the read page's three rows -->
<Exhibit id="books" size={[CASE.w, shelfBox.height + CASE.head, CASE.d]} position={[CASE.x, DESK.top, CASE.z]} order={0} lift={0} rise={0.05} hit={false} {hovered} {onhover} {onpick} {still}>
	<!-- posts, head and back -->
	{#each [-1, 1] as s (s)}
		<T.Mesh position={[s * (CASE.w / 2 - CASE.post / 2), (shelfBox.height + CASE.head) / 2, 0]} castShadow receiveShadow material={wood}>
			<T.BoxGeometry args={[CASE.post, shelfBox.height + CASE.head, CASE.d]} />
		</T.Mesh>
	{/each}
	<T.Mesh position={[0, shelfBox.height + CASE.head / 2, 0]} castShadow receiveShadow material={wood}>
		<T.BoxGeometry args={[CASE.w + 0.03, CASE.head, CASE.d + 0.02]} />
	</T.Mesh>
	<T.Mesh position={[0, (shelfBox.height + CASE.head) / 2, -CASE.d / 2 + 0.006]} receiveShadow material={darkWood}>
		<T.BoxGeometry args={[CASE.w - 0.02, shelfBox.height + CASE.head, 0.012]} />
	</T.Mesh>
	{#each shelves as b (b.y)}
		<T.Mesh position={[0, CASE.board / 2 + (b.y - shelfBox.floor) * shelfBox.k, 0]} castShadow receiveShadow material={wood}>
			<T.BoxGeometry args={[CASE.w - 2 * CASE.post, CASE.board, CASE.d - 0.01]} />
		</T.Mesh>
	{/each}
	<!-- brass corner plates on the head -->
	{#each [-1, 1] as s (s)}
		<T.Mesh position={[s * (CASE.w / 2 - 0.01), shelfBox.height + CASE.head / 2, CASE.d / 2 + 0.012]} material={brass}>
			<T.BoxGeometry args={[0.05, CASE.head + 0.004, 0.003]} />
		</T.Mesh>
	{/each}
	{#each volumes as v (v.id)}
		{@const at = shelved(v)}
		<T.Group position={[at[0], at[1], at[2] + (hovered === `vol:${v.id}` ? 0.025 : 0)]} rotation.y={v.yaw} scale={shelfBox.k}>
			<HomeBook volume={v} {ko} withCover {...hoverHandlers(`vol:${v.id}`)} />
		</T.Group>
	{/each}
</Exhibit>

<!-- ================================ the volume being read, on its reading stand -->
{#if reading}
	<Exhibit id="book" size={[0.34, 0.42, 0.24]} position={[STAND.x, DESK.top, STAND.z]} order={1} lift={0.03} rise={0.06} {hovered} {onhover} {onpick} {still}>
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

<!-- ================================ the encyclopedia, with a magnifying glass on it -->
<Exhibit id="wiki" size={[TOME.w + 0.08, TOME.t + 0.06, TOME.d + 0.08]} position={[TOME.x, DESK.top, TOME.z]} rotation={[0, TOME.turn, 0]} order={2} lift={0.03} rise={0.06} {hovered} {onhover} {onpick} {still}>
	<T.Mesh position.y={TOME.t / 2} castShadow receiveShadow material={tomeMats}>
		<T.BoxGeometry args={[TOME.w, TOME.t, TOME.d]} />
	</T.Mesh>
	<!-- raised bands where the boards meet the spine -->
	{#each [0.004, TOME.t - 0.004] as y (y)}
		<T.Mesh position={[0, y, 0]} castShadow material={tomeLeather}>
			<T.BoxGeometry args={[TOME.w + 0.008, 0.008, TOME.d + 0.008]} />
		</T.Mesh>
	{/each}
	<T.Group position={[0.03, TOME.t + 0.012, 0.02]} rotation.y={-0.7}>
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

<!-- ================================ an inkstone and a brush pot, for the scholar -->
<T.Group position={[-0.62, DESK.top, 0.02]} rotation.y={0.15}>
	<T.Mesh position.y={0.012} castShadow receiveShadow material={ink}>
		<T.BoxGeometry args={[0.12, 0.024, 0.18]} />
	</T.Mesh>
	<T.Mesh position={[0.1, 0.006, 0.02]} rotation={[0, 0.4, Math.PI / 2]} castShadow material={wood}>
		<T.CylinderGeometry args={[0.005, 0.004, 0.2, 10]} />
	</T.Mesh>
</T.Group>
<T.Group position={[-0.38, DESK.top, BACK + 0.14]}>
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
	<Exhibit id={`figure:${id}`} size={[0.16, FIGURE_H + 0.03, 0.14]} position={[FIGURE_AT.x0 + i * FIGURE_AT.step, DESK.top, FIGURE_AT.z]} order={3 + i * 0.4} lift={0.03} rise={0.05} {hovered} {onhover} {onpick} {still}>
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

<!-- ================================ the romance stills -->
{#each frames as f (f.r.src)}
	<Exhibit id={`still:${f.i}`} size={[STILL.w + 0.05, STILL.h + 0.05, 0.04]} position={[f.x, f.y - (STILL.h + 0.05), HANG]} order={6 + f.i * 0.3} lift={0.015} rise={0.04} {hovered} {onhover} {onpick} {still}>
		<T.Mesh position.y={(STILL.h + 0.05) / 2} castShadow material={frameWood}>
			<T.BoxGeometry args={[STILL.w + 0.05, STILL.h + 0.05, 0.025]} />
		</T.Mesh>
		<T.Mesh position={[0, (STILL.h + 0.05) / 2, 0.0135]} material={f.mat}>
			<T.PlaneGeometry args={[STILL.w, STILL.h]} />
		</T.Mesh>
	</Exhibit>
{/each}

<!-- ================================ the map, a hanging scroll -->
<Exhibit id="map" size={[SCROLL.w + 0.2, SCROLL.h + 0.2, 0.05]} position={[SCROLL.x, SCROLL.y - (SCROLL.h + 0.2) / 2, HANG]} order={7} lift={0.015} rise={0.04} {hovered} {onhover} {onpick} {still}>
	<T.Group position.y={(SCROLL.h + 0.2) / 2}>
		<T.Mesh position.z={-0.004} castShadow material={silk}>
			<T.PlaneGeometry args={[SCROLL.w + 0.08, SCROLL.h + 0.16]} />
		</T.Mesh>
		<T.Mesh material={mapMat}>
			<T.PlaneGeometry args={[SCROLL.w, SCROLL.h]} />
		</T.Mesh>
		{#each [1, -1] as s (s)}
			<T.Mesh geometry={ROLLER} position={[0, s * (SCROLL.h / 2 + 0.085), 0.006]} castShadow material={s > 0 ? darkWood : wood} />
			{#each [-1, 1] as e (e)}
				<T.Mesh geometry={KNOB} position={[e * (SCROLL.w / 2 + 0.085), s * (SCROLL.h / 2 + 0.085), 0.006]} castShadow material={brass} />
			{/each}
		{/each}
		<!-- the cord up to its nail -->
		{#each [-1, 1] as e (e)}
			<T.Mesh position={[e * 0.13, SCROLL.h / 2 + 0.15, 0.004]} rotation.z={e * 0.62} material={silk}>
				<T.BoxGeometry args={[0.006, 0.17, 0.003]} />
			</T.Mesh>
		{/each}
		<T.Mesh position={[0, SCROLL.h / 2 + 0.22, 0.004]} material={brass}>
			<T.SphereGeometry args={[0.012, 12, 10]} />
		</T.Mesh>
	</T.Group>
</Exhibit>

<!-- ================================ the sword rack: two pegged brackets, three swords -->
{#each [-1, 1] as s (s)}
	<T.Mesh position={[RACK.x + s * (RACK.w / 2 - 0.08), (SWORDS[0].y + SWORDS[2].y) / 2, HANG + 0.03]} castShadow receiveShadow material={darkWood}>
		<T.BoxGeometry args={[0.05, SWORDS[0].y - SWORDS[2].y + 0.14, 0.04]} />
	</T.Mesh>
	{#each SWORDS as sw (sw.id)}
		<T.Mesh position={[RACK.x + s * (RACK.w / 2 - 0.08), sw.y - 0.025, HANG + 0.075]} castShadow material={wood}>
			<T.BoxGeometry args={[0.05, 0.016, 0.07]} />
		</T.Mesh>
	{/each}
{/each}
{#each SWORDS as sw, i (sw.id)}
	{@const piece = swords.find((p) => p.id === sw.id)}
	<Exhibit id={`sword:${sw.id}`} size={[RACK.length, 0.1, 0.08]} position={[RACK.x, sw.y - 0.06, HANG + 0.08]} order={8 + i * 0.3} lift={0.012} rise={0.04} {hovered} {onhover} {onpick} {still}>
		{#if piece}
			<T.Group position.y={0.05}>
				<T.Group is={piece.group} />
			</T.Group>
		{/if}
	</Exhibit>
{/each}

<!-- ================================ the relic shelf -->
<T.Mesh position={[SHELF.x, SHELF.y - 0.012, HANG + SHELF.d / 2]} castShadow receiveShadow material={wood}>
	<T.BoxGeometry args={[SHELF.w, 0.024, SHELF.d]} />
</T.Mesh>
{#each [-1, 1] as s (s)}
	<T.Mesh position={[SHELF.x + s * (SHELF.w / 2 - 0.1), SHELF.y - 0.06, HANG + 0.05]} castShadow material={darkWood}>
		<T.BoxGeometry args={[0.03, 0.08, 0.1]} />
	</T.Mesh>
{/each}
{#each RELICS as r, i (r.id)}
	{@const piece = relics.find((p) => p.id === r.id)}
	<Exhibit id={`relic:${r.id}`} size={[0.2, r.size + 0.02, SHELF.d - 0.02]} position={[r.x, SHELF.y, HANG + SHELF.d / 2]} order={9 + i * 0.3} lift={0.02} rise={0.04} {hovered} {onhover} {onpick} {still}>
		{#if piece}
			<T.Group is={piece.group} />
		{/if}
	</Exhibit>
{/each}
