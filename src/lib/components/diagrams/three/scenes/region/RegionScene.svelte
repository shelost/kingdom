<script lang="ts">
	/**
	 * A regional map (/map/america, /map/greece), the Samhan map's local view in small: baked relief
	 * wearing one painted ground, the holy places as models floating over their sites, the cities
	 * and battlefields standing on the land, each power's banner over its seat, the great empires
	 * at the edges named large, and the march routes pulsing. Labels thin out with distance.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import { AdditiveBlending, CanvasTexture, Color, ShaderMaterial, SphereGeometry, CircleGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
	import { onDestroy, untrack } from 'svelte';
	import { box, getKit, type Vec3 } from '../../kit.svelte';
	import KitLabel from '../../KitLabel.svelte';
	import MapLine from '../map/MapLine.svelte';
	import { ambientBeat } from '../map/ambient';
	import { FLOATING, buildFigure, buildModel } from './siteModels';
	import { REGION_SPECS, type RegionLayer, type RegionSite } from '$lib/regionMaps';
	import { loadRegion, metresAtUV, paintGround, uvOf, type Region } from '$lib/regionMaps/ground';

	let {
		id,
		layers,
		picked = null,
		onpick
	}: {
		id: 'america' | 'greece';
		layers: Record<RegionLayer | 'names' | 'rivers', boolean>;
		picked?: string | null;
		onpick?: (key: string) => void;
	} = $props();

	const kit = getKit();
	const { invalidate } = useThrelte();
	const spec = $derived(REGION_SPECS[id]);

	/** The map is W world units across, D deep. */
	const W = 20;
	let region = $state.raw<Region | null>(null);
	$effect(() => {
		const want = id;
		region = null;
		loadRegion(want).then((r) => {
			if (want === id) region = r;
		});
	});
	const D = $derived(region ? (W * region.ground.frame.h) / region.ground.frame.w : W * 0.6);
	/** World units per metre of height, with the map's exaggeration. */
	const hs = $derived(region ? (spec.lift * W) / region.widthM : 0);

	const yAt = (r: Region, u: number, v: number) => {
		const m = metresAtUV(r, u, v);
		return m > 0 ? m * hs : Math.max(-0.06, m * hs * 0.04);
	};
	const toWorld = (r: Region, lon: number, lat: number, lift = 0): Vec3 | null => {
		const uv = uvOf(r, lon, lat);
		if (!uv || uv[0] < -0.02 || uv[0] > 1.02 || uv[1] < -0.02 || uv[1] > 1.02) return null;
		return [uv[0] * W - W / 2, Math.max(0, yAt(r, uv[0], uv[1])) + lift, uv[1] * D - D / 2];
	};

	$effect(() => {
		if (!region) return;
		/* leave room on the left for the panel, so the map sits beside it rather than under it */
		const panel = kit.narrow ? 0 : W * 0.3;
		kit.fit(box(-W / 2 - panel, W / 2, -D / 2, D / 2, 1.2), { az: 0, el: 0.95 });
	});

	/* ———————————————— the ground ———————————————— */

	const sideColor = (key?: string) => spec.polities?.find((p) => p.id === key)?.color ?? spec.sides.find((s) => s.id === key)?.color;

	let terrain = $state.raw<PlaneGeometry | null>(null);
	$effect(() => {
		const r = region;
		if (!r) return;
		const sx = Math.min(r.ground.nx, 420);
		const sy = Math.round((sx * r.ground.ny) / r.ground.nx);
		const g = new PlaneGeometry(W, (W * r.ground.frame.h) / r.ground.frame.w, sx - 1, sy - 1).rotateX(-Math.PI / 2);
		const pos = g.attributes.position;
		for (let j = 0; j < sy; j++)
			for (let i = 0; i < sx; i++) pos.setY(j * sx + i, untrack(() => yAt(r, i / (sx - 1), j / (sy - 1))));
		g.computeVertexNormals();
		const old = untrack(() => terrain);
		terrain = g;
		old?.dispose();
	});

	const groundMat = new MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
	let groundTex: CanvasTexture | null = null;
	$effect(() => {
		const r = region;
		if (!r) return;
		const political = layers.political;
		const rivers = layers.rivers;
		const economic = layers.economic;
		const f = r.ground.frame;
		const kmPx = (km: number) => (km * 1000 * f.w) / r.widthM;
		const seats = spec.sites
			.filter((s) => s.layer === 'political' && s.side && !r.ground.states)
			.flatMap((s) => {
				const uv = uvOf(r, s.lon, s.lat);
				const color = sideColor(s.side);
				return uv && color ? [{ u: uv[0], v: uv[1], color, reach: kmPx(s.model === 'capital' ? 75 : 38) }] : [];
			});
		const zones = economic
			? (spec.zones ?? []).flatMap((z) => {
					const uv = uvOf(r, z.lon, z.lat);
					return uv ? [{ u: uv[0], v: uv[1], rx: kmPx(z.rx), ry: kmPx(z.ry), color: z.color }] : [];
				})
			: [];
		const cv = paintGround(r, spec, { political, rivers, seats, zones });
		const tex = new CanvasTexture(cv);
		tex.colorSpace = SRGBColorSpace;
		tex.anisotropy = 8;
		groundMat.map = tex;
		groundMat.needsUpdate = true;
		groundTex?.dispose();
		groundTex = tex;
		invalidate();
	});

	/* ———————————————— sites ———————————————— */

	const zoomK = $derived(kit.zoom.k);
	const shown = (rank: number) => rank === 1 || (rank === 2 && zoomK > 1.5) || zoomK > 2.6;
	/** Model size: a share of the map, shrinking a little as the reader comes close. */
	const S = $derived(W * 0.021 * (1 / Math.max(1, zoomK)) ** 0.55);

	const LAYER_TINT: Record<RegionLayer, string> = { myth: '#e0b54a', political: '#c9a36a', military: '#8a2c2c', economic: '#2f9e5b', natural: '#5f8f5a' };

	interface Placed {
		site: RegionSite;
		ground: Vec3;
		float: boolean;
		model: Group;
		tint: string;
	}
	let placed = $state.raw<Placed[]>([]);
	$effect(() => {
		const r = region;
		if (!r) return;
		const list: Placed[] = [];
		for (const site of spec.sites) {
			if (!layers[site.layer]) continue;
			const at = toWorld(r, site.lon, site.lat);
			if (!at) continue;
			const tint = sideColor(site.side) ?? LAYER_TINT[site.layer];
			list.push({ site, ground: at, float: FLOATING.has(site.model), model: buildModel(site.model, tint), tint });
		}
		placed = list;
	});

	/* ———————————————— banners: each power’s flag over its seat ———————————————— */

	function flagTexture(color: string, sign: string) {
		const c = document.createElement('canvas');
		c.width = 256;
		c.height = 160;
		const g = c.getContext('2d')!;
		g.fillStyle = color;
		g.fillRect(0, 0, 256, 160);
		g.fillStyle = 'rgba(255,255,255,0.18)';
		g.fillRect(0, 128, 256, 32);
		g.fillStyle = '#fffaf0';
		g.font = `700 ${sign.length > 2 ? 62 : 92}px "Cormorant Garamond", Georgia, "Noto Sans Symbols 2", serif`;
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillText(sign, 128, 72);
		const t = new CanvasTexture(c);
		t.colorSpace = SRGBColorSpace;
		return t;
	}
	const flagGeo = new PlaneGeometry(1.6, 1).translate(0.8, 0, 0);
	const poleGeo = new CylinderGeometry(0.035, 0.035, 1, 6).translate(0, 0.5, 0);
	const poleMat = new MeshStandardMaterial({ color: '#d9c08a', metalness: 0.6, roughness: 0.35 });
	interface Banner {
		key: string;
		at: Vec3;
		mat: MeshBasicMaterial;
		en: string;
		native?: string;
		color: string;
		motto: string;
	}
	let banners = $state.raw<Banner[]>([]);
	$effect(() => {
		const r = region;
		const old = untrack(() => banners);
		if (!r || !layers.political) {
			banners = [];
			old.forEach((b) => (b.mat.map?.dispose(), b.mat.dispose()));
			return;
		}
		const list: Banner[] = [];
		for (const p of spec.polities ?? []) {
			const seat = spec.sites.find((s) => s.id === p.seat);
			const at = seat && toWorld(r, seat.lon, seat.lat);
			if (!at) continue;
			list.push({ key: p.id, at, en: p.en, native: p.native, color: p.color, motto: p.motto, mat: new MeshBasicMaterial({ map: flagTexture(p.color, p.sign), side: DoubleSide, toneMapped: false }) });
		}
		banners = list;
		old.forEach((b) => (b.mat.map?.dispose(), b.mat.dispose()));
	});

	const edges = $derived(
		region && layers.political
			? (spec.polities ?? []).flatMap((p) => {
					const at = p.edge && toWorld(region!, p.edge.lon, p.edge.lat, 0.25);
					return at ? [{ key: p.id, at, glyph: p.edge!.glyph, color: p.color }] : [];
				})
			: []
	);

	/* ———————————————— routes, zones, names ———————————————— */

	const routes = $derived.by(() => {
		const r = region;
		if (!r) return [];
		return (spec.routes ?? [])
			.filter((rt) => layers[rt.layer])
			.map((rt) => {
				const pts: Vec3[] = [];
				for (let i = 0; i < rt.pts.length - 1; i++) {
					const [a, b] = [rt.pts[i], rt.pts[i + 1]];
					for (let k = 0; k < 8; k++) {
						const t = k / 8;
						const p = toWorld(r, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.05);
						if (p) pts.push(p);
					}
				}
				const last = rt.pts[rt.pts.length - 1];
				const end = toWorld(r, last[0], last[1], 0.05);
				if (end) pts.push(end);
				return { ...rt, line: pts, mid: pts[Math.floor(pts.length * 0.45)] };
			});
	});

	const zoneLabels = $derived(
		region && layers.economic
			? (spec.zones ?? []).flatMap((z) => {
					const at = toWorld(region!, z.lon, z.lat, 0.02);
					return at ? [{ ...z, at }] : [];
				})
			: []
	);
	const names = $derived(
		region && layers.names
			? spec.names.flatMap((n) => {
					const at = toWorld(region!, n.lon, n.lat, 0.02);
					return at ? [{ ...n, at }] : [];
				})
			: []
	);

	/* ———————————————— the gods: the Twelve in a ring over Olympus; America’s founders over their seats ———————————————— */

	interface God {
		key: string;
		en: string;
		epithet: string;
		ground: Vec3;
		/** offset from the ground point, in units of S */
		off: [number, number, number];
		model: Group;
		rank: number;
		color: string;
		ring: boolean;
	}
	let gods = $state.raw<God[]>([]);
	$effect(() => {
		const r = region;
		if (!r || !layers.myth) {
			gods = [];
			return;
		}
		const all = spec.deities ?? [];
		const ring = all.filter((d) => d.ring);
		const list: God[] = [];
		for (const d of all) {
			const ground = toWorld(r, d.lon, d.lat);
			if (!ground) continue;
			let off: [number, number, number] = [0, 3.4, 0];
			if (d.ring) {
				const i = ring.indexOf(d);
				const a = (i / ring.length) * Math.PI * 2 + Math.PI / 2;
				off = [Math.cos(a) * 3.2, 4.6 + (i % 2) * 0.35, Math.sin(a) * 3.2];
			}
			list.push({ key: d.id, en: d.en, epithet: d.epithet, ground, off, model: buildFigure(d.color, id === 'america'), rank: d.rank ?? 1, color: d.color, ring: !!d.ring });
		}
		gods = list;
	});
	/** Gods stand a little larger than the sites, and keep their size longer as the reader comes in. */
	const GS = $derived(W * 0.02 * (1 / Math.max(1, zoomK)) ** 0.45);

	/* ———————————————— charmed fields: a shimmering dome ———————————————— */

	const fieldGeo = new SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
	const fieldMat = new ShaderMaterial({
		uniforms: { time: { value: 0 }, tint: { value: new Color('#b98cff') } },
		vertexShader: /* glsl */ `
			varying vec3 vN; varying vec3 vV; varying vec3 vP;
			void main() {
				vec4 wp = modelMatrix * vec4(position, 1.0);
				vP = position;
				vN = normalize(mat3(modelMatrix) * normal);
				vV = normalize(cameraPosition - wp.xyz);
				gl_Position = projectionMatrix * viewMatrix * wp;
			}`,
		fragmentShader: /* glsl */ `
			uniform float time; uniform vec3 tint;
			varying vec3 vN; varying vec3 vV; varying vec3 vP;
			vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
			void main() {
				float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
				float swirl = sin(vP.x * 9.0 + time * 1.3) * sin(vP.z * 9.0 - time) * 0.5 + 0.5;
				vec3 c = mix(tint, hue(fract(vP.y * 0.8 + swirl * 0.35 + time * 0.07)), 0.6);
				gl_FragColor = vec4(c, rim * 0.75 + swirl * 0.07);
			}`,
		transparent: true,
		depthWrite: false,
		blending: AdditiveBlending,
		side: DoubleSide
	});
	const fields = $derived.by(() => {
		const r = region;
		if (!r || !layers.myth) return [];
		return (spec.fields ?? []).flatMap((f) => {
			const at = toWorld(r, f.lon, f.lat);
			return at ? [{ ...f, at, R: (f.radius * 1000 * W) / r.widthM }] : [];
		});
	});
	$effect(() => {
		fieldMat.uniforms.time.value = t;
	});

	/* ———————————————— motion: holy places bob and turn ———————————————— */

	let t = $state(0);
	const beat = ambientBeat(20);
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		() => {
			if (still || document.hidden || !kit.visible || !beat()) return;
			t = performance.now() / 1000;
			invalidate();
		},
		{ autoInvalidate: false }
	);
	const bob = (p: Placed, i: number) => (p.float ? S * (0.9 + 0.12 * Math.sin(t * 1.3 + i * 1.7)) : 0);

	const discGeo = new CircleGeometry(0.5, 28).rotateX(-Math.PI / 2);
	const discMat = new MeshBasicMaterial({ color: '#f2c14e', transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false });
	const threadGeo = new CylinderGeometry(0.5, 0.5, 1, 4).translate(0, 0.5, 0);
	const threadMat = new MeshBasicMaterial({ color: '#f2c14e', transparent: true, opacity: 0.5, toneMapped: false });
	const beamGeo = new CylinderGeometry(0.5, 0.5, 1, 16, 1, true).translate(0, 0.5, 0);
	const beamMat = new MeshBasicMaterial({ color: '#fff2c4', transparent: true, opacity: 0.28, depthWrite: false, side: DoubleSide, toneMapped: false });

	const labelOf = (s: RegionSite) => s.en;
	const tipOf = (s: RegionSite) => [s.native ? `${s.en} · ${s.native}` : s.en, s.date, s.who].filter(Boolean).join(' — ');

	onDestroy(() => {
		terrain?.dispose();
		groundTex?.dispose();
		groundMat.dispose();
		banners.forEach((b) => (b.mat.map?.dispose(), b.mat.dispose()));
		[flagGeo, poleGeo, discGeo, threadGeo, beamGeo, fieldGeo].forEach((g) => g.dispose());
		[poleMat, discMat, threadMat, beamMat, fieldMat].forEach((m) => m.dispose());
	});
</script>

{#if terrain}
	<T.Mesh geometry={terrain} material={groundMat} receiveShadow />
{/if}

{#each placed as p, i (p.site.id)}
	{@const y = p.ground[1] + bob(p, i)}
	<T is={p.model} position={[p.ground[0], y, p.ground[2]]} scale={S * (p.site.rank === 1 ? 1.15 : p.site.rank === 2 ? 0.9 : 0.72)} rotation.y={p.float ? t * 0.35 + i : 0} />
	{#if p.float}
		<T.Mesh geometry={discGeo} material={discMat} position={[p.ground[0], p.ground[1] + 0.004, p.ground[2]]} scale={S * 0.9} />
		<T.Mesh geometry={threadGeo} material={threadMat} position={p.ground} scale={[S * 0.03, y - p.ground[1], S * 0.03]} />
	{/if}
	{#if picked === p.site.id}
		<T.Mesh geometry={beamGeo} material={beamMat} position={p.ground} scale={[S * 1.4, S * 9, S * 1.4]} />
	{/if}
	<KitLabel
		at={[p.ground[0], y + S * 1.25, p.ground[2]]}
		en={labelOf(p.site)}
		size={p.site.rank === 1 ? 'sm' : 'xs'}
		tone={p.site.layer === 'myth' ? 'accent' : p.site.layer === 'political' ? 'strong' : 'plain'}
		accent={p.tint}
		show={shown(p.site.rank) || picked === p.site.id}
		title={tipOf(p.site)}
		onclick={() => onpick?.(p.site.id)}
		moveDelay={0}
	/>
{/each}

{#each gods as g, i (g.key)}
	{@const pos = [g.ground[0] + g.off[0] * GS, g.ground[1] + (g.off[1] + 0.18 * Math.sin(t * 1.1 + i)) * GS, g.ground[2] + g.off[2] * GS] as Vec3}
	<T is={g.model} position={pos} scale={GS * 1.25} rotation.y={Math.sin(t * 0.4 + i) * 0.5} />
	<T.Mesh geometry={threadGeo} material={threadMat} position={[pos[0], g.ground[1], pos[2]]} scale={[GS * 0.025, pos[1] - g.ground[1], GS * 0.025]} />
	<KitLabel tone="note" at={[pos[0], pos[1] + GS * 1.55, pos[2]]} lift onclick={() => onpick?.(g.key)} title={g.epithet} moveDelay={0} show={(g.ring ? zoomK > 1.9 : g.rank === 1 || zoomK > 1.6) || picked === g.key}>
		<span class="god" style:--pc={g.color}><b>{g.en}</b>{#if zoomK > 1.25 || picked === g.key}<i>{g.epithet}</i>{/if}</span>
	</KitLabel>
{/each}

{#if zoomK <= 1.9}
	{@const twelve = gods.filter((g) => g.ring)}
	{#if twelve.length}
		<KitLabel tone="note" at={[twelve[0].ground[0], twelve[0].ground[1] + 6.4 * GS, twelve[0].ground[2]]} lift moveDelay={0} title="Zoom in to name them">
			<span class="god twelve" style:--pc="#e8c35a"><b>The Twelve</b><i>Olympians · zoom in to name them</i></span>
		</KitLabel>
	{/if}
{/if}

{#each fields as f (f.id)}
	<T.Mesh geometry={fieldGeo} material={fieldMat} position={f.at} scale={[f.R, f.R * 0.55, f.R]} />
	<KitLabel tone="note" at={[f.at[0], f.at[1] + f.R * 0.6, f.at[2]]} onclick={() => onpick?.(f.id)} title={f.note} moveDelay={0}>
		<span class="field">{f.en}</span>
	</KitLabel>
{/each}

{#each banners as b (b.key)}
	{@const h = S * 3.2}
	<T.Mesh geometry={poleGeo} material={poleMat} position={[b.at[0] + S * 0.55, b.at[1], b.at[2]]} scale={[S, h, S]} castShadow />
	<T.Mesh geometry={flagGeo} material={b.mat} position={[b.at[0] + S * 0.55, b.at[1] + h - S * 0.55, b.at[2]]} scale={S * 1.1} rotation.y={Math.sin(t * 0.8 + b.at[0]) * 0.12} />
	<KitLabel tone="note" at={[b.at[0] + S * 1.4, b.at[1] + h + S * 0.5, b.at[2]]} lift onclick={() => onpick?.(b.key)} title={b.motto} moveDelay={0}>
		<span class="banner" style:--pc={b.color}>{b.en.toUpperCase()}</span>
	</KitLabel>
{/each}

{#each edges as e (e.key)}
	<KitLabel tone="note" at={e.at} onclick={() => onpick?.(e.key)} moveDelay={0}>
		<span class="edge" style:--pc={e.color}>{e.glyph}</span>
	</KitLabel>
{/each}

{#each routes as r (r.id)}
	<MapLine points={r.line} radius={W * 0.0016} color={r.color} opacity={0.85} smooth />
	<MapLine points={r.line} radius={W * 0.0022} color="#ffffff" dash={W * 0.03} duty={0.12} flow={0.6} smooth glow />
	<KitLabel at={r.mid} tone="note" size="xs" title={r.note} moveDelay={0} show={zoomK > 1.3}>
		<span class="route" style:--pc={r.color}>{r.en}</span>
	</KitLabel>
{/each}

{#each zoneLabels as z (z.id)}
	<KitLabel tone="note" at={z.at} title={z.note} onclick={() => onpick?.(z.id)} moveDelay={0}>
		<span class="zone" style:--pc={z.color}>{z.en}</span>
	</KitLabel>
{/each}

{#each names as n (n.en)}
	<KitLabel tone="note" at={n.at} moveDelay={0} show={n.kind === 'sea' || n.kind === 'region' ? true : zoomK > 1.6}>
		<span class="name {n.kind}">{n.en}{#if n.native && zoomK > 2}<i>{n.native}</i>{/if}</span>
	</KitLabel>
{/each}

<style>
	.banner {
		display: inline-block;
		padding: 0.15em 0.6em;
		border-radius: 3px;
		background: var(--pc);
		color: #fffaf0;
		font: 700 0.82rem/1.2 'Cormorant Garamond', Georgia, serif;
		letter-spacing: 0.14em;
		box-shadow: 0 2px 8px rgb(0 0 0 / 0.35);
		pointer-events: auto;
		cursor: pointer;
	}
	.god {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		padding: 0.12em 0.55em 0.18em;
		border: 1px solid color-mix(in srgb, #f2c14e 70%, transparent);
		border-radius: 999px;
		background: linear-gradient(color-mix(in srgb, var(--pc) 55%, #1a1410), #1a1410);
		color: #fff4d6;
		font: 600 0.8rem/1.15 'Cormorant Garamond', Georgia, serif;
		box-shadow: 0 0 12px rgb(242 193 78 / 0.35);
		pointer-events: auto;
		cursor: pointer;
		white-space: nowrap;
		b {
			color: #fff4d6;
		}
		i {
			font-size: 0.68rem;
			font-weight: 500;
			color: #f2d58a;
		}
	}
	.twelve {
		pointer-events: none;
	}
	.field {
		font: italic 700 0.95rem/1 'Cormorant Garamond', Georgia, serif;
		letter-spacing: 0.08em;
		background: linear-gradient(90deg, #ff8ad8, #b98cff, #7fd8ff, #b4ff9a);
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		filter: drop-shadow(0 1px 3px rgb(0 0 0 / 0.6));
		pointer-events: auto;
		cursor: pointer;
		white-space: nowrap;
	}
	.edge {
		display: block;
		font: 600 2.4rem/1 'Cormorant Garamond', Georgia, serif;
		letter-spacing: 0.22em;
		color: color-mix(in srgb, var(--pc) 70%, white);
		text-shadow: 0 2px 10px rgb(0 0 0 / 0.45);
		opacity: 0.85;
		pointer-events: auto;
		cursor: pointer;
	}
	.route {
		font: italic 600 0.72rem/1 'Cormorant Garamond', Georgia, serif;
		color: color-mix(in srgb, var(--pc) 60%, white);
		text-shadow: 0 1px 4px rgb(0 0 0 / 0.6);
	}
	.zone {
		font: 700 0.78rem/1 'Cormorant Garamond', Georgia, serif;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: #fff;
		text-shadow:
			0 0 6px color-mix(in srgb, var(--pc) 80%, black),
			0 1px 3px rgb(0 0 0 / 0.7);
		pointer-events: auto;
		cursor: pointer;
	}
	.name {
		font: italic 500 0.72rem/1.1 'Cormorant Garamond', Georgia, serif;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: rgb(60 45 30 / 0.75);
		text-shadow: 0 0 4px rgb(255 250 240 / 0.6);
		white-space: nowrap;
	}
	.name.sea {
		color: rgb(235 245 255 / 0.8);
		text-shadow: 0 0 4px rgb(20 50 80 / 0.6);
		font-size: 0.82rem;
	}
	.name.range {
		color: rgb(90 60 40 / 0.8);
	}
	.name i {
		display: block;
		font-size: 0.85em;
		letter-spacing: 0.05em;
		text-transform: none;
		opacity: 0.8;
	}
</style>
