<script module lang="ts">
	import {
		CanvasTexture,
		CircleGeometry,
		CylinderGeometry,
		PlaneGeometry,
		SRGBColorSpace,
		TextureLoader,
		type Texture
	} from 'three';

	/** Everything stands inside this box, so the camera can always frame all of it. */
	const BOUNDS = { x: [-1.95, 1.95], y: [0, 1.62] };
	const FOV = 22;

	/** Pictures load once per page and are shared. */
	const loaded = new Map<string, Texture>();
	/** Remote stills come through our own origin, since the bucket sends no CORS headers. */
	const sameOrigin = (url: string) => (/^https?:\/\//.test(url) ? `/api/texture?u=${encodeURIComponent(url)}` : url);

	export function picture(url: string, onload?: (t: Texture) => void): Texture {
		url = sameOrigin(url);
		let hit = loaded.get(url);
		if (!hit) {
			hit = new TextureLoader().load(url, (t) => onload?.(t));
			hit.colorSpace = SRGBColorSpace;
			hit.anisotropy = 8;
			loaded.set(url, hit);
		} else if (hit.image) onload?.(hit);
		return hit;
	}

	/** Crop a picture to fill a frame of the given width / height, like `object-fit: cover`. */
	function cover(t: Texture, aspect: number) {
		const img = t.image as { width: number; height: number } | undefined;
		if (!img?.width) return;
		const own = img.width / img.height;
		t.repeat.set(1, 1);
		t.offset.set(0, 0);
		if (own > aspect) {
			t.repeat.x = aspect / own;
			t.offset.x = (1 - t.repeat.x) / 2;
		} else {
			t.repeat.y = own / aspect;
			t.offset.y = (1 - t.repeat.y) / 2;
		}
		t.needsUpdate = true;
	}

	/** A flag that hangs from its left edge and ripples more toward the free end. */
	const CLOTH = new PlaneGeometry(1, 1, 18, 4).translate(0.5, 0, 0);
	const CLOTH_REST = Float32Array.from(CLOTH.attributes.position.array);
	const DISC = new CircleGeometry(1, 48);
	const POLE = new CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0);
</script>

<script lang="ts">
	/**
	 * The home page as a gallery without walls, after the room on the author's own site: the
	 * Silla crown on a plinth in the middle, the parts of the chronicle hung as framed stills
	 * behind it, the volumes on a bench, the cast as portrait medallions, the three kingdoms'
	 * flags, and the peninsula on a map table. Shadows are the only floor. The camera holds the
	 * whole room in frame and leans a little toward the pointer.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { interactivity } from '@threlte/extras';
	import { DoubleSide, MeshStandardMaterial, Vector3, type PerspectiveCamera } from 'three';
	import { useStudio } from '$lib/three/studio.svelte';
	import type { HomeFace, HomeKingdom, HomePart, HomeVolume } from '$lib/server/home';
	import Exhibit from './Exhibit.svelte';

	let {
		parts,
		kingdoms,
		cast,
		volumes,
		hovered,
		pointer,
		light,
		still,
		ko,
		onhover,
		onpick
	}: {
		parts: HomePart[];
		kingdoms: HomeKingdom[];
		cast: HomeFace[];
		volumes: HomeVolume[];
		hovered: string | null;
		pointer: { x: number; y: number };
		light: boolean;
		still: boolean;
		ko: boolean;
		onhover: (id: string | null) => void;
		onpick: (id: string) => void;
	} = $props();

	const { size, invalidate } = useThrelte();
	interactivity({ filter: (hits) => hits.slice(0, 1) });

	/* Soft studio reflections, so gold and lacquer read as gold and lacquer. */
	useStudio(0.55);

	/* ------------------------------------------------ materials */

	const stone = new MeshStandardMaterial({ color: '#f1ede6', roughness: 0.92 });
	const gold = new MeshStandardMaterial({ color: '#d9b25f', metalness: 1, roughness: 0.28 });
	const jade = new MeshStandardMaterial({ color: '#3f9e7a', roughness: 0.25, metalness: 0.1 });
	const wood = new MeshStandardMaterial({ color: '#5b4330', roughness: 0.7 });
	const frameWood = new MeshStandardMaterial({ color: '#2a2420', roughness: 0.55, metalness: 0.1 });
	$effect(() => {
		stone.color.set(light ? '#f4f0e9' : '#d9d3c8');
		invalidate();
	});

	/* ------------------------------------------------ camera */

	let lens = $state.raw<PerspectiveCamera | undefined>();
	const TARGET = new Vector3((BOUNDS.x[0] + BOUNDS.x[1]) / 2, 0.7, -0.15);
	const DIRECTION = new Vector3(0.18, 0.42, 1).normalize();
	const lean = { x: 0, y: 0 };
	const eye = new Vector3();

	useTask(
		(delta) => {
			if (!lens) return;
			const { width, height } = size.current;
			const aspect = width / Math.max(1, height);
			const half = Math.tan(((FOV / 2) * Math.PI) / 180);
			const across = (BOUNDS.x[1] - BOUNDS.x[0]) / 2;
			const tall = (BOUNDS.y[1] - BOUNDS.y[0]) / 2;
			/* Tall, narrow screens crop the room's far edges a little rather than shrinking it to a strip. */
			const snug = aspect < 1 ? 0.82 : 0.96;
			const distance = Math.max((tall * 1.0) / half, (across * snug) / (half * aspect));
			const k = still ? 1 : 1 - Math.exp(-delta * 3);
			lean.x += ((still ? 0 : pointer.x) - lean.x) * k;
			lean.y += ((still ? 0 : pointer.y) - lean.y) * k;
			eye.copy(DIRECTION);
			eye.x += lean.x * 0.12;
			eye.y += -lean.y * 0.06;
			eye.normalize();
			lens.position.copy(TARGET).addScaledVector(eye, distance);
			lens.lookAt(TARGET);
			invalidate();
		},
		{ autoInvalidate: false }
	);

	/* ------------------------------------------------ the parts, hung as framed stills */

	const FRAME = { w: 0.86, h: 0.5 };
	const frames = $derived(
		parts.map((p, i) => {
			const span = parts.length > 1 ? 2.1 / (parts.length - 1) : 0;
			const mat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });
			if (p.still) {
				mat.map = picture(p.still, (t) => {
					cover(t, FRAME.w / FRAME.h);
					mat.needsUpdate = true;
					invalidate();
				});
			} else mat.color.set('#c9c2b6');
			return { part: p, x: -1.05 + i * span, mat };
		})
	);

	/* ------------------------------------------------ the crown */

	let crown = $state.raw<import('three').Group | undefined>();
	const TREES = [-0.95, 0, 0.95];
	const TIERS = [0, 1, 2].map((i) => ({ y: 0.05 + i * 0.05, w: 0.085 - i * 0.015 }));
	const SPANGLES = Array.from({ length: 22 }, (_, i) => (i / 22) * Math.PI * 2);

	/* ------------------------------------------------ the volumes on the bench */

	function spine(v: HomeVolume): MeshStandardMaterial {
		const c = document.createElement('canvas');
		c.width = 64;
		c.height = 384;
		const ctx = c.getContext('2d')!;
		ctx.fillStyle = v.spine;
		ctx.fillRect(0, 0, 64, 384);
		ctx.fillStyle = 'rgba(255,255,255,0.12)';
		ctx.fillRect(0, 26, 64, 2);
		ctx.fillRect(0, 356, 64, 2);
		ctx.fillStyle = v.ink || '#f4efe4';
		ctx.font = '600 26px Platypi, Georgia, serif';
		ctx.textAlign = 'center';
		ctx.fillText(String(v.number), 32, 336);
		ctx.save();
		ctx.translate(36, 190);
		ctx.rotate(Math.PI / 2);
		ctx.font = '500 19px Platypi, Georgia, serif';
		ctx.fillText((ko ? v.title.ko : v.title.en).slice(0, 22), 0, 0);
		ctx.restore();
		const t = new CanvasTexture(c);
		t.colorSpace = SRGBColorSpace;
		return new MeshStandardMaterial({ map: t, roughness: 0.5 });
	}

	const books = $derived.by(() => {
		const shown = volumes.slice(0, 10);
		let x = 0;
		const out = shown.map((v, i) => {
			const d = 0.034 + ((v.number * 7) % 5) * 0.004;
			const h = 0.27 + ((v.number * 5) % 4) * 0.012;
			const side = new MeshStandardMaterial({ color: v.spine, roughness: 0.45 });
			if (v.cover && i === shown.length - 1) {
				side.map = picture(v.cover, () => {
					side.needsUpdate = true;
					invalidate();
				});
				side.color.set('#ffffff');
			}
			const pages = new MeshStandardMaterial({ color: '#efe6d4', roughness: 0.95 });
			/* BoxGeometry faces: +x, -x, +y, -y, +z (spine, toward us), -z. */
			const mats = [side, side, pages, pages, spine(v), pages];
			const at = x + d / 2;
			x += d + 0.004;
			return { v, d, h, mats, at };
		});
		return out.map((b) => ({ ...b, at: b.at - x / 2 }));
	});

	/* ------------------------------------------------ flags */

	const cloths = $derived(
		kingdoms.map((k, i) => {
			const geo = CLOTH.clone();
			const mat = new MeshStandardMaterial({ color: '#ffffff', side: DoubleSide, roughness: 0.85 });
			if (k.flag) {
				mat.map = picture(k.flag.replace(/\.svg$/, '.png'), () => {
					mat.needsUpdate = true;
					invalidate();
				});
			} else mat.color.set(k.color);
			return { k, geo, mat, x: 1.02 + i * 0.2, z: -0.82 + i * 0.07, phase: i * 1.7 };
		})
	);
	let clock = 0;
	useTask(
		(delta) => {
			if (still) return;
			clock += delta;
			if (crown) crown.rotation.y += delta * 0.25;
			for (const c of cloths) {
				const p = c.geo.attributes.position;
				for (let i = 0; i < p.count; i++) {
					const x = CLOTH_REST[i * 3];
					const y = CLOTH_REST[i * 3 + 1];
					p.setZ(i, Math.sin(x * 5.2 - clock * 2.4 + c.phase + y * 0.8) * 0.06 * x);
					p.setY(i, y - x * 0.04);
				}
				p.needsUpdate = true;
				c.geo.computeVertexNormals();
			}
			invalidate();
		},
		{ autoInvalidate: false }
	);

	/* ------------------------------------------------ the cast */

	const faces = $derived(
		cast.slice(0, 7).map((f, i) => {
			const mat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, transparent: true });
			mat.map = picture(f.avatar, () => {
				mat.needsUpdate = true;
				invalidate();
			});
			const back = new MeshStandardMaterial({ color: f.color.startsWith('var(') ? '#b8955a' : f.color, roughness: 0.6 });
			return { f, mat, back, x: -0.45 + i * 0.15, tall: 0.07 + (i % 2) * 0.05 };
		})
	);

	/* ------------------------------------------------ the map table */

	const mapMat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
	$effect(() => {
		const c = document.createElement('canvas');
		c.width = 512;
		c.height = 340;
		const ctx = c.getContext('2d')!;
		const paint = (img?: HTMLImageElement) => {
			ctx.fillStyle = '#e9dfc9';
			ctx.fillRect(0, 0, c.width, c.height);
			ctx.strokeStyle = 'rgba(90, 70, 40, 0.12)';
			for (let i = 1; i < 8; i++) {
				ctx.beginPath();
				ctx.moveTo((i * c.width) / 8, 0);
				ctx.lineTo((i * c.width) / 8, c.height);
				ctx.stroke();
			}
			if (img) {
				/* The file is the sea, with the land cut out of it: tint it and lay it over the paper. */
				const sea = document.createElement('canvas');
				sea.width = c.width;
				sea.height = c.height;
				const sx = sea.getContext('2d')!;
				const w = c.width * 0.9;
				const h = (img.height / img.width) * w;
				sx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2 + c.height * 0.12, w, h);
				sx.globalCompositeOperation = 'source-in';
				sx.fillStyle = '#9fb1b4';
				sx.fillRect(0, 0, c.width, c.height);
				ctx.drawImage(sea, 0, 0);
			}
			ctx.strokeStyle = 'rgba(90, 70, 40, 0.35)';
			ctx.lineWidth = 6;
			ctx.strokeRect(3, 3, c.width - 6, c.height - 6);
			const t = new CanvasTexture(c);
			t.colorSpace = SRGBColorSpace;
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

	$effect(() => () => {
		for (const m of [stone, gold, jade, wood, frameWood, mapMat]) m.dispose();
	});

	/** Sun from the front right, high; a cool fill from the left; a warm spot on the crown. */
	function sun(l: import('three').DirectionalLight) {
		l.shadow.mapSize.set(2048, 2048);
		l.shadow.bias = -0.0004;
		l.shadow.normalBias = 0.02;
		l.shadow.radius = 6;
		Object.assign(l.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 16 });
		l.shadow.camera.updateProjectionMatrix();
	}
</script>

<T.PerspectiveCamera bind:ref={lens} makeDefault fov={FOV} near={0.1} far={40} />

<T.HemisphereLight args={[light ? '#ffffff' : '#fff6ea', light ? '#efe8dc' : '#2a2520', light ? 1.15 : 0.7]} />
<T.DirectionalLight position={[2.6, 5.4, 3.4]} intensity={light ? 2.1 : 1.6} castShadow oncreate={sun} />
<T.DirectionalLight position={[-3, 2.4, 1.4]} intensity={0.3} color="#e6eeff" />
<T.SpotLight position={[0.2, 3.2, 1.2]} angle={0.32} penumbra={0.8} intensity={light ? 6 : 9} color="#fff1d6" />

<!-- No floor: only the shadow it would catch, so everything stands on the page itself. -->
<T.Mesh rotation.x={-Math.PI / 2} receiveShadow>
	<T.PlaneGeometry args={[12, 12]} />
	<T.ShadowMaterial opacity={light ? 0.12 : 0.35} />
</T.Mesh>

<!-- The parts, hung in the air behind the crown. -->
{#each frames as fr, i (fr.part.id)}
	<Exhibit id={`part:${fr.part.id}`} size={[FRAME.w + 0.06, FRAME.h + 0.06, 0.06]} position={[fr.x, 1.08, -1.05]} order={i} {hovered} {onhover} {onpick} {still}>
		<T.Mesh position.y={(FRAME.h + 0.06) / 2} castShadow material={frameWood}>
			<T.BoxGeometry args={[FRAME.w + 0.06, FRAME.h + 0.06, 0.03]} />
		</T.Mesh>
		<T.Mesh position={[0, (FRAME.h + 0.06) / 2, 0.016]} material={fr.mat}>
			<T.PlaneGeometry args={[FRAME.w, FRAME.h]} />
		</T.Mesh>
		<T.Mesh position={[0, -0.05, 0.0]} material={gold}>
			<T.BoxGeometry args={[0.16, 0.025, 0.005]} />
		</T.Mesh>
	</Exhibit>
{/each}

<!-- The Silla crown, on the plinth at the centre. -->
<Exhibit id="crown" size={[0.46, 1.3, 0.46]} position={[0.05, 0, -0.2]} order={3} lift={0.02} {hovered} {onhover} {onpick} {still}>
	<T.Mesh position.y={0.45} castShadow receiveShadow material={stone}>
		<T.BoxGeometry args={[0.42, 0.9, 0.42]} />
	</T.Mesh>
	<T.Group bind:ref={crown} position.y={0.92} scale={1.25}>
		<T.Mesh position.y={0.025} castShadow material={gold}>
			<T.CylinderGeometry args={[0.13, 0.13, 0.045, 48, 1, true]} />
		</T.Mesh>
		{#each SPANGLES as a (a)}
			<T.Mesh position={[Math.sin(a) * 0.134, 0.012, Math.cos(a) * 0.134]} material={gold}>
				<T.SphereGeometry args={[0.006, 8, 6]} />
			</T.Mesh>
		{/each}
		{#each TREES as a (a)}
			<T.Group position={[Math.sin(a) * 0.13, 0.04, Math.cos(a) * 0.13]} rotation.y={a}>
				<T.Mesh position.y={0.1} castShadow material={gold}>
					<T.BoxGeometry args={[0.012, 0.2, 0.004]} />
				</T.Mesh>
				{#each TIERS as t (t.y)}
					<T.Mesh position.y={t.y} material={gold}>
						<T.BoxGeometry args={[t.w, 0.008, 0.004]} />
					</T.Mesh>
					{#each [-1, 1] as s (s)}
						<T.Mesh position={[(s * t.w) / 2, t.y + 0.022, 0]} material={gold}>
							<T.BoxGeometry args={[0.008, 0.045, 0.004]} />
						</T.Mesh>
						<T.Mesh position={[(s * t.w) / 2, t.y + 0.05, 0.004]} material={jade}>
							<T.SphereGeometry args={[0.008, 10, 8]} />
						</T.Mesh>
					{/each}
				{/each}
				<T.Mesh position.y={0.21} material={gold}>
					<T.SphereGeometry args={[0.011, 12, 10]} />
				</T.Mesh>
			</T.Group>
		{/each}
		{#each [-2.2, 2.2] as a (a)}
			<T.Group position={[Math.sin(a) * 0.13, 0.04, Math.cos(a) * 0.13]} rotation.y={a}>
				<T.Mesh position.y={0.085} rotation.z={a < 0 ? -0.1 : 0.1} material={gold}>
					<T.BoxGeometry args={[0.011, 0.17, 0.004]} />
				</T.Mesh>
				<T.Mesh position={[a < 0 ? -0.025 : 0.025, 0.12, 0]} rotation.z={a < 0 ? 0.6 : -0.6} material={gold}>
					<T.BoxGeometry args={[0.008, 0.07, 0.004]} />
				</T.Mesh>
			</T.Group>
		{/each}
		{#each [-Math.PI / 2, Math.PI / 2] as a (a)}
			{#each [0, 1, 2] as i (i)}
				<T.Mesh position={[Math.sin(a) * 0.135, -0.02 - i * 0.035, Math.cos(a) * 0.135]} material={gold}>
					<T.SphereGeometry args={[0.009, 10, 8]} />
				</T.Mesh>
			{/each}
			<T.Mesh position={[Math.sin(a) * 0.135, -0.13, Math.cos(a) * 0.135]} material={jade}>
				<T.SphereGeometry args={[0.012, 10, 8]} />
			</T.Mesh>
		{/each}
	</T.Group>
</Exhibit>

<!-- The library: the volumes standing on a bench, spines out. -->
<Exhibit id="books" size={[1.0, 0.72, 0.36]} position={[-1.35, 0, 0.28]} rotation={[0, 0.18, 0]} order={4} lift={0.025} {hovered} {onhover} {onpick} {still}>
	<T.Mesh position.y={0.19} castShadow receiveShadow material={stone}>
		<T.BoxGeometry args={[0.98, 0.38, 0.34]} />
	</T.Mesh>
	{#each books as b (b.v.id)}
		<T.Mesh position={[b.at, 0.38 + b.h / 2, 0]} castShadow material={b.mats}>
			<T.BoxGeometry args={[b.d, b.h, 0.2]} />
		</T.Mesh>
	{/each}
</Exhibit>

<!-- The atlas: the peninsula laid out on a low table. -->
<Exhibit id="map" size={[0.78, 0.5, 0.52]} position={[-0.45, 0, 0.66]} rotation={[0, 0.08, 0]} order={5} lift={0.025} {hovered} {onhover} {onpick} {still}>
	{#each [[-0.33, -0.2], [0.33, -0.2], [-0.33, 0.2], [0.33, 0.2]] as [x, z] (x + ':' + z)}
		<T.Mesh position={[x, 0.17, z]} castShadow material={wood}>
			<T.BoxGeometry args={[0.03, 0.34, 0.03]} />
		</T.Mesh>
	{/each}
	<T.Mesh position.y={0.355} castShadow receiveShadow material={wood}>
		<T.BoxGeometry args={[0.76, 0.03, 0.5]} />
	</T.Mesh>
	<T.Mesh position.y={0.372} rotation.x={-Math.PI / 2} material={mapMat}>
		<T.PlaneGeometry args={[0.7, 0.46]} />
	</T.Mesh>
</Exhibit>

<!-- The cast: portrait medallions on stems along a low bench. -->
<T.Group position={[0.95, 0, 0.5]} rotation.y={-0.16}>
	<T.Mesh position.y={0.13} castShadow receiveShadow material={stone}>
		<T.BoxGeometry args={[1.08, 0.26, 0.22]} />
	</T.Mesh>
	{#each faces as c, i (c.f.id)}
		<Exhibit id={`face:${c.f.id}`} size={[0.13, 0.36 + c.tall, 0.08]} position={[c.x, 0.26, 0]} order={6 + i * 0.5} lift={0.03} {hovered} {onhover} {onpick} {still}>
			<T.Mesh geometry={POLE} scale={[0.004, c.tall + 0.1, 0.004]} material={gold} />
			<T.Group position.y={c.tall + 0.16}>
				<T.Mesh geometry={DISC} scale={0.07} castShadow material={c.back} />
				<T.Mesh geometry={DISC} scale={0.064} position.z={0.002} material={c.mat} />
				<T.Mesh position.z={0.001} material={gold}>
					<T.TorusGeometry args={[0.07, 0.004, 8, 48]} />
				</T.Mesh>
			</T.Group>
		</Exhibit>
	{/each}
</T.Group>

<!-- The three kingdoms' flags, at the right. -->
{#each cloths as c, i (c.k.id)}
	<Exhibit id={`realm:${c.k.id}`} size={[0.24, 1.25, 0.1]} position={[c.x, 0, c.z]} order={9 + i} lift={0.03} {hovered} {onhover} {onpick} {still}>
		<T.Mesh geometry={POLE} scale={[0.008, 1.18, 0.008]} castShadow material={wood} />
		<T.Mesh position.y={1.2} material={gold}>
			<T.SphereGeometry args={[0.016, 12, 10]} />
		</T.Mesh>
		<T.Mesh geometry={c.geo} position={[0.005, 1.02, 0]} scale={[0.32, 0.22, 1]} castShadow material={c.mat} />
	</Exhibit>
{/each}
