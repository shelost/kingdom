<script lang="ts" module>
	/** The regional maps' layers: the Samhan map's own seven. */
	export type RegionLayerKey = 'myth' | 'political' | 'military' | 'economic' | 'natural' | 'elevation' | 'population';
	/** Each layer's finer parts, as on the Samhan map. */
	export type RegionPart = 'gods' | 'holy' | 'fields' | 'realms' | 'cities' | 'companies' | 'universities' | 'resources' | 'woods' | 'rivers' | 'landNames';
</script>

<script lang="ts">
	/**
	 * A regional map (/map/america, /map/greece), drawn the Samhan map's way: the relief wearing its land
	 * cover under the Samhan water, the realms washed and bordered, the holy places floating over their
	 * sites with their gold pills, the gods standing on their plinths, the cities, battles and works on
	 * the ground, woods of little trees, and, on the Population layer, the crowds. The map's edge melts
	 * into the open sea, so no rectangle shows.
	 */
	import { T, useTask, useThrelte } from '@threlte/core';
	import * as THREE from 'three';
	import { onDestroy, untrack } from 'svelte';
	import { box, getKit, type Vec3 } from '../../kit.svelte';
	import KitLabel from '../../KitLabel.svelte';
	import MapLine from '../map/MapLine.svelte';
	import PopulationFigures from '../map/PopulationFigures.svelte';
	import { ambientBeat } from '../map/ambient';
	import { WATER_DARK, WATER_LIGHT, waterMaterial } from '../map/waterMaterial';
	import { FLOATING, buildFigure, buildModel } from './siteModels';
	import { REGION_SPECS, type RegionLayer, type RegionSite } from '$lib/regionMaps';
	import { depthTexture, dryAt, groundMetres, latAtUV, levelsOf, loadCounties, loadRegion, metresAtUV, onGround, paintGround, uvOf, type County, type Region } from '$lib/regionMaps/ground';
	import { logoSvg } from '$lib/regionMaps/logos';
	import { PARTY, PEOPLE_PER_US_FIGURE, RACES, countyMix, partyOdds, type Race } from '$lib/regionMaps/usPeople';

	let {
		id,
		layers,
		parts,
		motion = true,
		labels = true,
		picked = null,
		onpick
	}: {
		id: 'america' | 'greece';
		layers: Record<RegionLayerKey, boolean>;
		parts: Record<RegionPart, boolean>;
		motion?: boolean;
		labels?: boolean;
		picked?: string | null;
		onpick?: (key: string) => void;
	} = $props();

	const kit = getKit();
	const { invalidate } = useThrelte();
	const spec = $derived(REGION_SPECS[id]);
	const light = $derived(kit.palette.light);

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
	const aspect = $derived(region ? region.ground.frame.w / region.ground.frame.h : 1.5);
	/** World units per metre of height, with the map's exaggeration. */
	const hs = $derived(region ? (spec.lift * W) / region.widthM : 0);
	const kmW = $derived(region ? (1000 * W) / region.widthM : 0.01);

	/* frame fractions of the region; past 0…1 the outer world (Greece's Mediterranean) carries the ground */
	const yAt = (r: Region, u: number, v: number) => {
		const m = groundMetres(r, u, v);
		return m > 0 ? m * hs : Math.max(-0.08, m * hs * 0.05);
	};
	const toWorld = (r: Region, lon: number, lat: number, lift = 0): Vec3 | null => {
		const uv = uvOf(r, lon, lat);
		if (!uv || !onGround(r, uv[0], uv[1])) return null;
		return [uv[0] * W - W / 2, Math.max(0, yAt(r, uv[0], uv[1])) + lift, uv[1] * D - D / 2];
	};
	const worldUV = (wx: number, wz: number): [number, number] => [(wx + W / 2) / W, (wz + D / 2) / D];
	const inside01 = (u: number, v: number) => u >= 0 && u <= 1 && v >= 0 && v <= 1;

	$effect(() => {
		if (!region) return;
		/* the lower forty-eight, or the Aegean with its shores round it (Italy's heel to the Levant), room on the left for the panel */
		const fw = id === 'america' ? W * 0.8 : W * 0.86;
		const fd = id === 'america' ? D * 0.7 : D * 0.92;
		const cx = id === 'america' ? W * 0.01 : W * 0.02;
		const panel = kit.narrow ? 0 : fw * 0.3;
		kit.fit(box(cx - fw / 2 - panel, cx + fw / 2, -fd / 2, fd / 2, 1.2), { az: 0, el: 0.95 });
	});

	/* ———————————————— the ground ———————————————— */

	const sideColor = (key?: string) => spec.polities?.find((p) => p.id === key)?.color ?? spec.sides.find((s) => s.id === key)?.color;

	let terrain = $state.raw<THREE.PlaneGeometry | null>(null);
	$effect(() => {
		const r = region;
		if (!r) return;
		const sx = Math.min(r.ground.nx, 480);
		const sy = Math.round((sx * r.ground.ny) / r.ground.nx);
		const g = new THREE.PlaneGeometry(W, (W * r.ground.frame.h) / r.ground.frame.w, sx - 1, sy - 1).rotateX(-Math.PI / 2);
		const pos = g.attributes.position;
		for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) pos.setY(j * sx + i, untrack(() => yAt(r, i / (sx - 1), j / (sy - 1))));
		g.computeVertexNormals();
		const old = untrack(() => terrain);
		terrain = g;
		old?.dispose();
	});

	const groundMat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
	let groundTex: THREE.CanvasTexture | null = null;
	/*
	 * The wider worlds under the region (Greece: the Mediterranean, then the globe; America: the globe), each a
	 * little lower and further back in depth than the finer one, so the fine ground always wins at its seam.
	 */
	/* America's counties and their 2024 vote, for the election map and the people */
	let counties = $state.raw<County[]>([]);
	$effect(() => {
		if (id !== 'america') return;
		let live = true;
		loadCounties().then((l) => live && (counties = l));
		return () => (live = false);
	});

	interface Level {
		region: Region;
		geo: THREE.PlaneGeometry;
		mat: THREE.MeshStandardMaterial;
		at: Vec3;
	}
	let outers = $state.raw<Level[]>([]);
	$effect(() => {
		const r = region;
		const old = untrack(() => outers);
		const list: Level[] = [];
		if (r) {
			const f = r.ground.frame;
			const d0 = (W * f.h) / f.w;
			const levels = levelsOf(r);
			for (let k = 1; k < levels.length; k++) {
				const o = levels[k];
				const inner = levels[k - 1].ground.frame;
				const F = o.ground.frame;
				const sx = Math.min(o.ground.nx, 640);
				const sy = Math.round((sx * o.ground.ny) / o.ground.nx);
				const g = new THREE.PlaneGeometry((W * F.w) / f.w, (W * F.h) / f.w, sx - 1, sy - 1).rotateX(-Math.PI / 2);
				const pos = g.attributes.position;
				for (let j = 0; j < sy; j++)
					for (let i = 0; i < sx; i++) {
						const px = F.x + (i / (sx - 1)) * F.w;
						const py = F.y + (j / (sy - 1)) * F.h;
						const iu = (px - inner.x) / inner.w;
						const iv = (py - inner.y) / inner.h;
						const under = iu > 0.002 && iu < 0.998 && iv > 0.002 && iv < 0.998;
						pos.setY(j * sx + i, untrack(() => yAt(r, (px - f.x) / f.w, (py - f.y) / f.h)) - (under ? W * 0.0006 * k : 0));
					}
				g.computeVertexNormals();
				const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: 2 * k, polygonOffsetUnits: 4 * k });
				list.push({ region: o, geo: g, mat, at: [((F.x + F.w / 2 - f.x) / f.w) * W - W / 2, 0, ((F.y + F.h / 2 - f.y) / f.h) * d0 - d0 / 2] });
			}
		}
		outers = list;
		old.forEach((l) => (l.geo.dispose(), l.mat.map?.dispose(), l.mat.dispose()));
	});
	function paintFor(r: Region) {
		const f = r.ground.frame;
		const kmF = (km: number) => (km * 1000 * f.w) / r.widthM;
		const seeds = (spec.seeds ?? []).flatMap((s) => {
			const uv = uvOf(r, s.lon, s.lat);
			const color = sideColor(s.side);
			return uv && color ? [{ u: uv[0], v: uv[1], reach: kmF(s.km), side: s.side, color }] : [];
		});
		const zones =
			layers.economic && parts.resources
				? (spec.zones ?? []).flatMap((z) => {
						const uv = uvOf(r, z.lon, z.lat);
						return uv ? [{ u: uv[0], v: uv[1], rx: kmF(z.rx), ry: kmF(z.ry), color: z.color }] : [];
					})
				: [];
		const woods = (spec.woods ?? []).flatMap((w) => {
			const uv = uvOf(r, w.lon, w.lat);
			return uv ? [{ u: uv[0], v: uv[1], rx: kmF(w.rx), ry: kmF(w.ry), kind: w.kind }] : [];
		});
		const cv = paintGround(r, spec, {
			light,
			counties: r.ground.states ? counties : undefined,
			political: layers.political && parts.realms,
			rivers: layers.natural && parts.rivers,
			elevation: layers.elevation,
			natural: layers.natural && parts.woods,
			seeds,
			zones,
			woods
		});
		const tex = new THREE.CanvasTexture(cv);
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.anisotropy = 8;
		return tex;
	}
	$effect(() => {
		const r = region;
		if (!r) return;
		const tex = paintFor(r);
		groundMat.map = tex;
		groundMat.needsUpdate = true;
		groundTex?.dispose();
		groundTex = tex;
		for (const l of outers) {
			const ot = paintFor(l.region);
			l.mat.map?.dispose();
			l.mat.map = ot;
			l.mat.needsUpdate = true;
		}
		invalidate();
	});

	/* ———————————————— the sea: the Samhan map's water, running on past the map ———————————————— */

	const sea = waterMaterial(WATER_DARK);
	let seaGeo = $state.raw<THREE.BufferGeometry | null>(null);
	let seaDepth: THREE.DataTexture | null = null;
	$effect(() => {
		const r = region;
		if (!r) return;
		const top = levelsOf(r).at(-1)!;
		const big = r.outer ? (3 * top.ground.frame.w) / r.ground.frame.w : 6;
		const g = new THREE.PlaneGeometry(W * big, W * big, 1, 1).rotateX(-Math.PI / 2);
		const pos = g.attributes.position;
		const uv = g.attributes.uv;
		const d = untrack(() => D);
		/* the depth map spans the outer world where there is one, the region's own frame otherwise */
		const f = r.ground.frame;
		const F = top.ground.frame;
		const x0 = ((F.x - f.x) / f.w) * W - W / 2;
		const z0 = ((F.y - f.y) / f.h) * d - d / 2;
		const ow = (W * F.w) / f.w;
		const od = (W * F.h) / f.w;
		for (let k = 0; k < pos.count; k++) uv.setXY(k, (pos.getX(k) - x0) / ow, (pos.getZ(k) - z0) / od);
		g.setAttribute('depth', new THREE.Float32BufferAttribute(new Array(pos.count).fill(3000), 1));
		g.setAttribute('rim', new THREE.Float32BufferAttribute(new Array(pos.count).fill(1e4), 1));
		g.setAttribute('shore', new THREE.Float32BufferAttribute(new Array(pos.count * 2).fill(0), 2));
		const tex = depthTexture(r);
		sea.setDepthMap(tex);
		sea.setScale(3000, W * 0.006);
		seaDepth?.dispose();
		seaDepth = tex;
		const old = untrack(() => seaGeo);
		seaGeo = g;
		old?.dispose();
	});
	$effect(() => {
		sea.setLook(light ? WATER_LIGHT : WATER_DARK);
		invalidate();
	});

	/* ———————————————— sizes ———————————————— */

	const zoomK = $derived(kit.zoom.k);
	const shown = (rank: number) => labels && (rank === 1 || (rank === 2 && zoomK > 1.5) || zoomK > 2.6);
	/* the cities come sooner than other places (Heewon, 2026-12-11: "make the city states more clear and visible") */
	const cityShown = (rank: number) => labels && (rank === 1 || (rank === 2 && zoomK > 1.15) || zoomK > 1.75);
	/** Model size: a share of the map, shrinking a little as the reader comes close. */
	const S = $derived(W * 0.019 * (1 / Math.max(1, zoomK)) ** 0.55);
	/** Gods stand a little larger than the sites. */
	const GS = $derived(W * 0.02 * (1 / Math.max(1, zoomK)) ** 0.45);

	/* ———————————————— sites ———————————————— */

	const LAYER_TINT: Record<RegionLayer, string> = { myth: '#e0b54a', political: '#c9a36a', military: '#8a2c2c', economic: '#2f9e5b', natural: '#5f8f5a' };
	const ICON: Partial<Record<string, string>> = {
		temple: 'account_balance',
		oracle: 'visibility',
		peak: 'landscape',
		cave: 'dark_mode',
		theatre: 'theater_comedy',
		church: 'church',
		'temple-lds': 'church',
		mound: 'terrain',
		butte: 'landscape',
		wheel: 'trip_origin',
		pueblo: 'cottage',
		obelisk: 'flag',
		statue: 'person',
		dome: 'account_balance',
		rushmore: 'landscape'
	};

	interface Placed {
		site: RegionSite;
		ground: Vec3;
		float: boolean;
		model: THREE.Group;
		tint: string;
	}
	const siteOn = (s: RegionSite) => {
		if (!layers[s.layer as RegionLayerKey]) return false;
		if (s.layer === 'myth') return parts.holy;
		if (s.layer === 'political') return parts.cities;
		if (s.layer === 'economic') return parts.resources;
		return true;
	};
	let placed = $state.raw<Placed[]>([]);
	$effect(() => {
		const r = region;
		if (!r) return;
		const list: Placed[] = [];
		for (const site of spec.sites) {
			if (!siteOn(site)) continue;
			const at = toWorld(r, site.lon, site.lat);
			if (!at) continue;
			const tint = sideColor(site.side) ?? LAYER_TINT[site.layer];
			list.push({ site, ground: at, float: FLOATING.has(site.model), model: buildModel(site.model, tint), tint });
		}
		placed = list;
	});

	/* ———————————————— companies and universities ———————————————— */

	const logoUrl = (k: string) => `data:image/svg+xml;utf8,${encodeURIComponent(logoSvg(k))}`;
	const companies = $derived.by(() => {
		const r = region;
		if (!r || !layers.economic || !parts.companies) return [];
		return (spec.companies ?? []).flatMap((c) => {
			const at = toWorld(r, c.lon, c.lat);
			return at ? [{ ...c, at, model: buildModel('hq', '#e8c35a'), url: logoUrl(c.logo) }] : [];
		});
	});
	const universities = $derived.by(() => {
		const r = region;
		if (!r || !layers.economic || !parts.universities) return [];
		return (spec.universities ?? []).flatMap((u) => {
			const at = toWorld(r, u.lon, u.lat);
			return at ? [{ ...u, at, model: buildModel('university', u.color) }] : [];
		});
	});

	/* ———————————————— realms: each power's name over its land, its flag over its seat ———————————————— */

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
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	}
	const flagGeo = new THREE.PlaneGeometry(1.6, 1).translate(0.8, 0, 0);
	const poleGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 6).translate(0, 0.5, 0);
	const poleMat = new THREE.MeshStandardMaterial({ color: '#d9c08a', metalness: 0.6, roughness: 0.35 });
	interface Banner {
		key: string;
		at: Vec3;
		mat: THREE.MeshBasicMaterial;
	}
	let banners = $state.raw<Banner[]>([]);
	$effect(() => {
		const r = region;
		const old = untrack(() => banners);
		if (!r || !layers.political || !parts.realms) {
			banners = [];
			old.forEach((b) => (b.mat.map?.dispose(), b.mat.dispose()));
			return;
		}
		const list: Banner[] = [];
		for (const p of spec.polities ?? []) {
			if (p.edge) continue;
			const seat = spec.sites.find((s) => s.id === p.seat);
			const at = seat && toWorld(r, seat.lon, seat.lat);
			if (!at) continue;
			list.push({ key: p.id, at, mat: new THREE.MeshBasicMaterial({ map: flagTexture(p.color, p.sign), side: THREE.DoubleSide, toneMapped: false }) });
		}
		banners = list;
		old.forEach((b) => (b.mat.map?.dispose(), b.mat.dispose()));
	});
	/** Each realm's name at the heart of its land (its first seed), as the Samhan map names Goguryeo. */
	const realms = $derived.by(() => {
		const r = region;
		if (!r || !layers.political || !parts.realms) return [];
		return (spec.polities ?? []).flatMap((p) => {
			if (p.edge) {
				const at = toWorld(r, p.edge.lon, p.edge.lat, 0.2);
				return at ? [{ ...p, at, han: p.edge.glyph }] : [];
			}
			const seed = spec.seeds?.find((s) => s.side === p.id);
			const seat = spec.sites.find((s) => s.id === p.seat);
			const pt = seed ?? seat;
			const at = pt && toWorld(r, pt.lon, pt.lat, 0.1);
			return at ? [{ ...p, at, han: '' }] : [];
		});
	});

	/* ———————————————— routes, zones, names ———————————————— */

	const routes = $derived.by(() => {
		const r = region;
		if (!r) return [];
		return (spec.routes ?? [])
			.filter((rt) => layers[rt.layer as RegionLayerKey])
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
		region && layers.economic && parts.resources
			? (spec.zones ?? []).flatMap((z) => {
					const at = toWorld(region!, z.lon, z.lat, 0.02);
					return at ? [{ ...z, at }] : [];
				})
			: []
	);
	const names = $derived(
		region && labels
			? spec.names.flatMap((n) => {
					const natural = n.kind === 'plain' || n.kind === 'desert' || n.kind === 'lake' || n.kind === 'peak' || n.kind === 'range';
					if (natural && !(layers.natural && parts.landNames) && !(n.kind === 'peak' && layers.elevation)) return [];
					if (n.kind === 'river' && !(layers.natural && parts.rivers)) return [];
					const at = toWorld(region!, n.lon, n.lat, 0.02);
					return at ? [{ ...n, at }] : [];
				})
			: []
	);

	/* ———————————————— the gods: standing on the ground, on their plinths ———————————————— */

	interface God {
		key: string;
		en: string;
		epithet: string;
		at: Vec3;
		model: THREE.Group;
		rank: number;
		ring: boolean;
	}
	let gods = $state.raw<God[]>([]);
	$effect(() => {
		const r = region;
		if (!r || !layers.myth || !parts.gods) {
			gods = [];
			return;
		}
		const all = spec.deities ?? [];
		const ring = all.filter((d) => d.ring);
		const list: God[] = [];
		const k = untrack(() => GS);
		for (const d of all) {
			let lon = d.lon;
			let lat = d.lat;
			if (d.ring) {
				/* the Twelve stand round Olympus's summit, on its shoulders */
				const i = ring.indexOf(d);
				const a = (i / ring.length) * Math.PI * 2 + Math.PI / 2;
				lon += Math.cos(a) * 0.17;
				lat += Math.sin(a) * 0.13;
			} else {
				/* beside its company's tower, not on it */
				lon += 0.12;
				lat -= 0.08;
			}
			const at = toWorld(r, lon, lat);
			if (!at) continue;
			list.push({ key: d.id, en: d.en, epithet: d.epithet, at, model: buildFigure(d.color, id === 'america'), rank: d.rank ?? 1, ring: !!d.ring });
		}
		void k;
		gods = list;
	});

	/* ———————————————— charmed fields: a shimmering dome ———————————————— */

	const fieldGeo = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
	const fieldMat = new THREE.ShaderMaterial({
		uniforms: { time: { value: 0 }, tint: { value: new THREE.Color('#b98cff') } },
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
		blending: THREE.AdditiveBlending,
		side: THREE.DoubleSide
	});
	const fields = $derived.by(() => {
		const r = region;
		if (!r || !layers.myth || !parts.fields) return [];
		return (spec.fields ?? []).flatMap((f) => {
			const at = toWorld(r, f.lon, f.lat);
			return at ? [{ ...f, at, R: f.radius * kmW }] : [];
		});
	});

	/* ———————————————— woods: little trees, as on the Samhan map ———————————————— */

	const pineGeo = new THREE.ConeGeometry(0.45, 1.3, 6).translate(0, 0.65, 0);
	const broadGeo = new THREE.IcosahedronGeometry(0.55, 0).translate(0, 0.75, 0);
	const pineMat = new THREE.MeshStandardMaterial({ color: '#2f5a3a', roughness: 0.9, flatShading: true });
	const broadMat = new THREE.MeshStandardMaterial({ color: '#4f7f3f', roughness: 0.9, flatShading: true });
	let pines = $state.raw<THREE.InstancedMesh | null>(null);
	let broads = $state.raw<THREE.InstancedMesh | null>(null);
	$effect(() => {
		const r = region;
		const oldP = untrack(() => pines);
		const oldB = untrack(() => broads);
		oldP?.dispose();
		oldB?.dispose();
		pines = broads = null;
		if (!r || !layers.natural || !parts.woods) return;
		const size = W * 0.0042;
		const snow = id === 'greece' ? 2000 : 3200;
		let seed = 7;
		const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
		const put: Record<'pine' | 'broad', THREE.Matrix4[]> = { pine: [], broad: [] };
		const m4 = new THREE.Matrix4();
		const q = new THREE.Quaternion();
		for (const w of spec.woods ?? []) {
			const c = uvOf(r, w.lon, w.lat);
			if (!c) continue;
			const n = Math.min(260, Math.round((w.rx * w.ry) / (id === 'greece' ? 28 : 220)));
			for (let i = 0; i < n * 2 && put[w.kind].length < 2600; i++) {
				const a = rnd() * Math.PI * 2;
				const rr = Math.sqrt(rnd());
				const u = c[0] + (Math.cos(a) * rr * w.rx * 1000) / r.widthM;
				const v = c[1] + (Math.sin(a) * rr * w.ry * 1000 * aspect) / r.widthM;
				const m = metresAtUV(r, u, v);
				if (m < 20 || m > snow || u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) continue;
				const s = size * (0.75 + rnd() * 0.5);
				m4.compose(new THREE.Vector3(u * W - W / 2, yAt(r, u, v), v * D - D / 2), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6), new THREE.Vector3(s, s * (0.8 + rnd() * 0.4), s));
				put[w.kind].push(m4.clone());
				if (put[w.kind].length >= n) break;
			}
		}
		/*
		 * And the forests the land cover says are there, over the map and a good way past it (Heewon, 2026-12-11:
		 * "exaggerate the elevation and nature a bit more"): wherever it is wet enough, low enough, not too steep,
		 * a tree; pines high and north, broadleaf below.
		 */
		const auto = id === 'greece' ? 7000 : 9000;
		const spread = 0.45;
		for (let tries = 0; tries < auto * 6 && put.pine.length + put.broad.length < auto + 2600; tries++) {
			const u = -spread + rnd() * (1 + 2 * spread);
			const v = -spread + rnd() * (1 + 2 * spread);
			if (!onGround(r, u, v, 0.08)) continue;
			const m = groundMetres(r, u, v);
			if (m < 30) continue;
			const lat = latAtUV(r, u, v);
			const tree = snow * Math.max(0.15, Math.min(1.1, (72 - Math.abs(lat)) / 30));
			if (m > tree) continue;
			const d = dryAt(r, id, u, v);
			if (d > 0.4 || rnd() > (0.4 - d) * 3.2) continue;
			const pine = m > tree * 0.45 || Math.abs(lat) > 52 || rnd() < 0.25;
			const s = size * (0.75 + rnd() * 0.5) * (inside01(u, v) ? 1 : 1.5);
			m4.compose(new THREE.Vector3(u * W - W / 2, yAt(r, u, v), v * D - D / 2), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6), new THREE.Vector3(s, s * (0.8 + rnd() * 0.4), s));
			put[pine ? 'pine' : 'broad'].push(m4.clone());
		}
		const make = (geo: THREE.BufferGeometry, mat: THREE.Material, list: THREE.Matrix4[]) => {
			if (!list.length) return null;
			const im = new THREE.InstancedMesh(geo, mat, list.length);
			list.forEach((m, k) => im.setMatrixAt(k, m));
			im.instanceMatrix.needsUpdate = true;
			im.castShadow = true;
			return im;
		};
		pines = make(pineGeo, pineMat, put.pine);
		broads = make(broadGeo, broadMat, put.broad);
		invalidate();
	});

	/* ———————————————— the people: one figure for every 120,000, coloured by the Census's groups ———————————————— */

	let usPath: { ctx: CanvasRenderingContext2D; path: Path2D; sx: number } | null = null;
	const inUS = (r: Region, u: number, v: number) => {
		if (!r.ground.states) return true;
		if (!usPath) {
			const f = r.ground.frame;
			const sx = 1000 / f.w;
			const path = new Path2D();
			for (const s of r.ground.states)
				for (const ring of s.rings) ring.forEach(([x, y], i) => (i ? path.lineTo((x - f.x) * sx, (y - f.y) * sx) : path.moveTo((x - f.x) * sx, (y - f.y) * sx)));
			const ctx = document.createElement('canvas').getContext('2d')!;
			usPath = { ctx, path, sx };
		}
		return usPath.ctx.isPointInPath(usPath.path, u * 1000, (v * 1000) / aspect);
	};
	const peopleSize = $derived(W * 0.0062 * (1 / Math.max(1, zoomK)) ** 0.5);
	/*
	 * The people, county by county (Heewon, 2026-12-11): one figure for every PEOPLE_PER_US_FIGURE people of the
	 * county's July 2024 estimate, each of a group drawn from the county's own mix and wearing that group's skin,
	 * in a red or a blue shirt drawn from the group's national 2024 lean shifted to the county's real result.
	 */
	const peopleFigures = $derived.by(() => {
		const r = region;
		const list = counties;
		if (!r || !layers.population || id !== 'america' || !list.length) return [];
		const f = r.ground.frame;
		const out: { at: Vec3; color: string; skin: string; polity: string; town: [number, number] }[] = [];
		let seed = 11;
		const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
		const inRings = (rings: [number, number][][], x: number, y: number) => {
			let inside = false;
			for (const ring of rings)
				for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
					const [xi, yi] = ring[i];
					const [xj, yj] = ring[j];
					if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
				}
			return inside;
		};
		const skinOf = Object.fromEntries(RACES.map((x) => [x.id, x.color]));
		for (const c of list) {
			const want = c.p / PEOPLE_PER_US_FIGURE;
			const n = Math.floor(want) + (rnd() < want - Math.floor(want) ? 1 : 0);
			if (!n) continue;
			let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
			for (const ring of c.r) for (const [x, y] of ring) (x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (x1 = Math.max(x1, x)), (y1 = Math.max(y1, y));
			const ll = r.proj.invert!([(x0 + x1) / 2, (y0 + y1) / 2]) ?? [-98, 39];
			const mix = countyMix(c.m, ll[0], ll[1]);
			const odds = partyOdds(mix, c.g / Math.max(1, c.g + c.d));
			const groups = Object.entries(mix) as [Race, number][];
			const total = groups.reduce((a, [, x]) => a + x, 0) || 1;
			const town: [number, number] = [(((x0 + x1) / 2 - f.x) / f.w) * W - W / 2, (((y0 + y1) / 2 - f.y) / f.h) * D - D / 2];
			for (let k = 0; k < n; k++) {
				let pick = rnd() * total;
				let race: Race = 'white';
				for (const [g, x] of groups) if ((pick -= x) <= 0) {
					race = g;
					break;
				}
				const red = rnd() < odds[race];
				for (let tries = 0; tries < 30; tries++) {
					const x = x0 + rnd() * (x1 - x0);
					const y = y0 + rnd() * (y1 - y0);
					if (!inRings(c.r, x, y)) continue;
					const u = (x - f.x) / f.w;
					const v = (y - f.y) / f.h;
					if (metresAtUV(r, u, v) <= 0) continue;
					out.push({ at: [u * W - W / 2, yAt(r, u, v), v * D - D / 2], color: red ? PARTY.r.color : PARTY.d.color, skin: skinOf[race], polity: race, town });
					break;
				}
			}
		}
		return out;
	});
	const walkTo = (_p: string, _ax: number, _az: number, bx: number, bz: number): number | null => {
		const r = region;
		if (!r) return null;
		const [u, v] = worldUV(bx, bz);
		if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98 || metresAtUV(r, u, v) <= 0 || !inUS(r, u, v)) return null;
		return yAt(r, u, v);
	};

	/* ———————————————— motion: holy places bob and turn, the sea moves ———————————————— */

	let t = $state(0);
	const beat = ambientBeat(20);
	const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	useTask(
		() => {
			if (still || !motion || document.hidden || !kit.visible || !beat()) return;
			t = performance.now() / 1000;
			sea.setTime(t);
			fieldMat.uniforms.time.value = t;
			invalidate();
		},
		{ autoInvalidate: false }
	);
	const bob = (p: Placed, i: number) => (p.float ? S * (0.9 + 0.12 * Math.sin(t * 1.3 + i * 1.7)) : 0);

	const discGeo = new THREE.CircleGeometry(0.5, 28).rotateX(-Math.PI / 2);
	const discMat = new THREE.MeshBasicMaterial({ color: '#f2c14e', transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false });
	const threadGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 4).translate(0, 0.5, 0);
	const threadMat = new THREE.MeshBasicMaterial({ color: '#f2c14e', transparent: true, opacity: 0.5, toneMapped: false });
	const beamGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 1, true).translate(0, 0.5, 0);
	const beamMat = new THREE.MeshBasicMaterial({ color: '#fff2c4', transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });

	const tipOf = (s: RegionSite) => [s.native ? `${s.en} · ${s.native}` : s.en, s.date, s.who].filter(Boolean).join(' — ') + `\n\n${s.note}`;
	/** Small realms named only when the reader comes close, so the Isthmus is not a pile of banners. */
	const MINOR_REALM = new Set(['corinth', 'aegina', 'argos']);
	/** A city-state's seat, whose realm label already names it: Athens over Athens. */
	const seatOf = $derived(new Map((spec.polities ?? []).filter((p) => !p.edge && spec.sites.find((s) => s.id === p.seat)?.en === p.en).map((p) => [p.seat, p.id])));
	const realmShown = (pid: string) => labels && layers.political && parts.realms && (MINOR_REALM.has(pid) ? zoomK > 1.7 : true);
	/** The city's own pill waits until close in while its realm's label says the same name. */
	const twin = (s: RegionSite) => {
		const pid = seatOf.get(s.id);
		return !!pid && realmShown(pid) && zoomK < 1.6;
	};
	const zoneIcon = (en: string) => (/oil|shale|basin|bakken|refiner/i.test(en) ? 'oil_barrel' : /rust|auto/i.test(en) ? 'factory' : 'grass');
	const placeKind = (s: RegionSite) => (s.model === 'capital' ? 'capital' : s.model === 'port' ? 'port' : s.model === 'peak' ? 'mountain' : 'city');

	onDestroy(() => {
		terrain?.dispose();
		groundTex?.dispose();
		groundMat.dispose();
		outers.forEach((l) => (l.geo.dispose(), l.mat.map?.dispose(), l.mat.dispose()));
		seaGeo?.dispose();
		seaDepth?.dispose();
		sea.mat.dispose();
		pines?.dispose();
		broads?.dispose();
		banners.forEach((b) => (b.mat.map?.dispose(), b.mat.dispose()));
		[flagGeo, poleGeo, discGeo, threadGeo, beamGeo, fieldGeo, pineGeo, broadGeo].forEach((g) => g.dispose());
		[poleMat, discMat, threadMat, beamMat, fieldMat, pineMat, broadMat].forEach((m) => m.dispose());
	});
</script>

{#if terrain}
	<T.Mesh geometry={terrain} material={groundMat} receiveShadow />
{/if}
{#each outers as l (l.region.ground.id)}
	<T.Mesh geometry={l.geo} material={l.mat} position={l.at} receiveShadow />
{/each}
{#if seaGeo}
	<T.Mesh geometry={seaGeo} material={sea.mat} position.y={0.004} renderOrder={1} />
{/if}
{#if pines}<T is={pines} />{/if}
{#if broads}<T is={broads} />{/if}

{#each placed as p, i (p.site.id)}
	{@const y = p.ground[1] + bob(p, i)}
	{@const sc = S * (p.site.rank === 1 ? 1.15 : p.site.rank === 2 ? 0.9 : 0.72) * (p.site.model === 'rushmore' ? 1.3 : 1)}
	<T is={p.model} position={[p.ground[0], y, p.ground[2]]} scale={sc} rotation.y={p.float ? t * 0.35 + i : 0} />
	{#if p.float}
		<T.Mesh geometry={discGeo} material={discMat} position={[p.ground[0], p.ground[1] + 0.004, p.ground[2]]} scale={S * 0.9} />
		<T.Mesh geometry={threadGeo} material={threadMat} position={p.ground} scale={[S * 0.03, y - p.ground[1], S * 0.03]} />
	{/if}
	{#if picked === p.site.id}
		<T.Mesh geometry={beamGeo} material={beamMat} position={p.ground} scale={[S * 1.4, S * 9, S * 1.4]} />
	{/if}
	<KitLabel at={[p.ground[0], y + sc * 1.25, p.ground[2]]} tone="note" size="xs" moveDelay={0} show={(p.site.layer === 'political' ? cityShown(p.site.rank) && !twin(p.site) : shown(p.site.rank)) || picked === p.site.id} title={tipOf(p.site)}>
		{#if p.site.layer === 'myth'}
			<span class="holy-at">
				<button type="button" class="myth-pill" class:small={p.site.rank > 1} onclick={() => onpick?.(p.site.id)}>
					<span class="material-symbols-outlined" aria-hidden="true">{ICON[p.site.model] ?? 'auto_awesome'}</span>{p.site.en}
				</button>
			</span>
		{:else if p.site.layer === 'military'}
			<button type="button" class="battle" style:--c={p.tint} onclick={() => onpick?.(p.site.id)}><i aria-hidden="true">⚔</i>{p.site.en}{#if p.site.date && zoomK > 1.4}<small>{p.site.date}</small>{/if}</button>
		{:else if p.site.layer === 'economic'}
			<button type="button" class="hub-chip" class:signature={p.site.rank === 1} style:--hc={p.tint} onclick={() => onpick?.(p.site.id)}><i></i>{p.site.en}</button>
		{:else}
			<button type="button" class="place {placeKind(p.site)}" class:sided={!!p.site.side} style:--pc={p.site.side ? p.tint : undefined} onclick={() => onpick?.(p.site.id)}><i></i>{p.site.en}</button>
		{/if}
	</KitLabel>
{/each}

{#each companies as c (c.id)}
	{@const sc = S * (c.rank === 1 ? 1.0 : c.rank === 2 ? 0.8 : 0.62)}
	<T is={c.model} position={c.at} scale={sc} />
	{#if picked === `co:${c.id}`}
		<T.Mesh geometry={beamGeo} material={beamMat} position={c.at} scale={[S * 1.4, S * 9, S * 1.4]} />
	{/if}
	<KitLabel at={[c.at[0], c.at[1] + sc * 1.3, c.at[2]]} tone="note" size="xs" moveDelay={0} show={shown(c.rank) || picked === `co:${c.id}`} title={`${c.en} · ${c.city}\n\n${c.what}`}>
		<button type="button" class="logo-chip" class:giant={c.rank === 1} onclick={() => onpick?.(`co:${c.id}`)}><img src={c.url} alt="" />{c.en}</button>
	</KitLabel>
{/each}

{#each universities as u (u.id)}
	{@const sc = S * (u.rank && u.rank <= 10 ? 0.9 : 0.7)}
	<T is={u.model} position={u.at} scale={sc} />
	{#if picked === `uni:${u.id}`}
		<T.Mesh geometry={beamGeo} material={beamMat} position={u.at} scale={[S * 1.4, S * 9, S * 1.4]} />
	{/if}
	<KitLabel at={[u.at[0], u.at[1] + sc * 1.35, u.at[2]]} tone="note" size="xs" moveDelay={0} show={(labels && (u.rank > 0 && u.rank <= 6 ? true : zoomK > 1.8)) || picked === `uni:${u.id}`} title={`${u.en} · ${u.city} · founded ${u.founded}${u.rank ? `\nU.S. News national rank ${u.rank} (2025–26)` : ''}`}>
		<button type="button" class="uni-chip" style:--uc={u.color} style:--ue={u.edge} onclick={() => onpick?.(`uni:${u.id}`)}><i>{u.mark.split(' ')[0]}</i>{u.en}{#if u.rank}<small>#{u.rank}</small>{/if}</button>
	</KitLabel>
{/each}

{#each gods as g, i (g.key)}
	<T is={g.model} position={g.at} scale={GS * 1.15} rotation.y={Math.sin(t * 0.4 + i) * 0.35} />
	{#if picked === g.key}
		<T.Mesh geometry={beamGeo} material={beamMat} position={g.at} scale={[GS * 1.2, GS * 7, GS * 1.2]} />
	{/if}
	<KitLabel tone="note" size="xs" at={[g.at[0], g.at[1] + GS * 1.45, g.at[2]]} lift moveDelay={0} title={g.epithet} show={labels && ((g.ring ? zoomK > 1.9 : g.rank === 1 || zoomK > 1.6) || picked === g.key)}>
		<button type="button" class="myth-pill god" onclick={() => onpick?.(g.key)}>
			<span class="material-symbols-outlined" aria-hidden="true">auto_awesome</span><span class="god-lines"><b>{g.en}</b>{#if zoomK > 1.25 || picked === g.key}<small>{g.epithet}</small>{/if}</span>
		</button>
	</KitLabel>
{/each}

{#if zoomK <= 1.9 && labels}
	{@const twelve = gods.filter((g) => g.ring)}
	{#if twelve.length}
		{@const c = twelve.reduce((a, g) => [a[0] + g.at[0] / twelve.length, Math.max(a[1], g.at[1]), a[2] + g.at[2] / twelve.length], [0, 0, 0])}
		<KitLabel tone="note" size="xs" at={[c[0], c[1] + GS * 1.6, c[2]]} lift moveDelay={0} title="Zoom in to name them">
			<span class="myth-pill god twelve"><span class="material-symbols-outlined" aria-hidden="true">auto_awesome</span><span class="god-lines"><b>The Twelve</b><small>Olympians · zoom in</small></span></span>
		</KitLabel>
	{/if}
{/if}

{#each fields as f (f.id)}
	<T.Mesh geometry={fieldGeo} material={fieldMat} position={f.at} scale={[f.R, f.R * 0.55, f.R]} />
	<KitLabel tone="note" at={[f.at[0], f.at[1] + f.R * 0.6, f.at[2]]} title={f.note} moveDelay={0} show={labels}>
		<button type="button" class="field" onclick={() => onpick?.(f.id)}>{f.en}</button>
	</KitLabel>
{/each}

{#each banners as b (b.key)}
	{@const h = S * 3.0}
	<T.Mesh geometry={poleGeo} material={poleMat} position={[b.at[0] + S * 0.55, b.at[1], b.at[2]]} scale={[S * 1.15, h, S * 1.15]} castShadow />
	<T.Mesh geometry={flagGeo} material={b.mat} position={[b.at[0] + S * 0.55, b.at[1] + h - S * 0.56, b.at[2]]} scale={S * 1.1} rotation.y={Math.sin(t * 0.8 + b.at[0]) * 0.12} />
{/each}

{#each realms as r (r.id)}
	{#if r.han}
		<KitLabel at={r.at} tone="note" size="lg" moveDelay={0} lift show={labels}>
			<button type="button" class="realm-han" style:--c={r.color} title="{r.en} · {r.motto}" onclick={() => onpick?.(r.id)}>{r.han}</button>
		</KitLabel>
	{:else}
		<KitLabel at={r.at} tone="note" size="lg" moveDelay={0} show={labels && (MINOR_REALM.has(r.id) ? zoomK > 1.7 : true)}>
			<button type="button" class="realm flagged" style:--c={r.color} title={r.motto} onclick={() => onpick?.(r.id)}>
				<span class="flag-disc" aria-hidden="true">{r.sign}</span><span class="name">{r.en}</span>
			</button>
		</KitLabel>
	{/if}
{/each}

{#each routes as r (r.id)}
	<MapLine points={r.line} radius={W * 0.0016} color={r.color} opacity={0.85} smooth />
	<MapLine points={r.line} radius={W * 0.0022} color="#ffffff" dash={W * 0.03} duty={0.12} flow={motion ? 0.6 : 0} smooth glow />
	<KitLabel at={r.mid} tone="note" size="xs" title={r.note} moveDelay={0} show={labels && zoomK > 1.15}>
		<span class="campaign" style:--c={r.color}>{r.en}</span>
	</KitLabel>
{/each}

{#each zoneLabels as z (z.id)}
	<KitLabel tone="note" size="xs" at={z.at} title={z.note} moveDelay={0} show={labels}>
		<button type="button" class="farm-name great" style:--fc={z.color} onclick={() => onpick?.(z.id)}><span class="material-symbols-outlined" aria-hidden="true">{zoneIcon(z.en)}</span>{z.en}</button>
	</KitLabel>
{/each}

{#each names as n (n.en)}
	<KitLabel tone="note" size="xs" at={n.at} moveDelay={0} show={n.kind === 'sea' || n.kind === 'region' || n.kind === 'country' || n.kind === 'plain' || n.kind === 'desert' ? true : zoomK > 1.45}>
		{#if n.kind === 'sea'}
			<span class="island sea">{n.en}{#if n.native && zoomK > 2}<i>{n.native}</i>{/if}</span>
		{:else if n.kind === 'river' || n.kind === 'lake'}
			<span class="river-name">{n.en}</span>
		{:else if n.kind === 'peak'}
			<span class="place mountain"><i></i>{n.en}{#if n.m}<small>{n.m.toLocaleString()} m</small>{/if}</span>
		{:else if n.kind === 'desert' || n.kind === 'plain'}
			<span class="wood-name plain" class:desert={n.kind === 'desert'}>{n.en}</span>
		{:else}
			<span class="landform" class:country={n.kind === 'country'} class:region={n.kind === 'region'}>{n.en}{#if n.native && zoomK > 2}<small>{n.native}</small>{/if}</span>
		{/if}
	</KitLabel>
{/each}

{#if peopleFigures.length}
	<PopulationFigures figures={peopleFigures} size={peopleSize} walkable={walkTo} />
{/if}

<style>
	/* —— lifted from the Samhan map (MapScene.svelte), so the regional maps read the same —— */
	button {
		all: unset;
		cursor: pointer;
		pointer-events: auto;
	}
	.realm {
		display: inline-flex;
		align-items: center;
		font-family: var(--serif);
		font-size: 0.86em;
		font-weight: 650;
		letter-spacing: 0.14em;
		line-height: 1;
		text-transform: uppercase;
		white-space: nowrap;
		& .name {
			padding: 0.34em 0.75em 0.32em 0.95em;
			margin-left: -0.55em;
			border-radius: 999px;
			background: color-mix(in srgb, var(--c) 92%, #000 8%);
			color: #fff;
			box-shadow:
				0 1px 5px rgb(0 0 0 / 0.35),
				inset 0 0 0 1px rgb(255 255 255 / 0.22);
		}
		& .flag-disc {
			position: relative;
			z-index: 1;
			display: grid;
			place-items: center;
			width: 2.1em;
			height: 2.1em;
			border-radius: 50%;
			background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--c) 55%, #fff) 0 12%, var(--c) 60%, color-mix(in srgb, var(--c) 70%, #000) 100%);
			box-shadow:
				0 0 0 0.14em #fff8e8,
				0 1px 4px rgb(0 0 0 / 0.5);
			color: #fff;
			font-size: 0.95em;
			letter-spacing: 0;
			text-transform: none;
		}
	}
	.realm-han {
		display: block;
		font-family: var(--serif);
		font-size: 3em;
		font-weight: 700;
		line-height: 1;
		letter-spacing: 0.16em;
		white-space: nowrap;
		color: #fff6e2;
		opacity: 0.9;
		text-shadow:
			0 0 0.16em var(--c),
			0 0 0.5em var(--c),
			0 2px 6px rgb(0 0 0 / 0.85);
		:global(html[data-theme='light']) & {
			color: #1a140c;
			text-shadow:
				0 0 0.12em #fff,
				0 0 0.4em #fff;
		}
	}
	.holy-at {
		position: relative;
		display: grid;
		place-items: center;
	}
	.myth-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.2em;
		width: max-content;
		white-space: nowrap;
		padding: 0.14em 0.6em 0.18em 0.45em;
		border-radius: 999px;
		background: var(--myth-foil);
		color: #120c02;
		font-weight: 650;
		letter-spacing: 0.01em;
		line-height: 1.15;
		box-shadow:
			0 0 0 1px var(--myth-edge),
			inset 0 1px 0 rgb(255 255 255 / 0.55),
			var(--myth-glow),
			0 1px 4px rgb(0 0 0 / 0.45);
		& .material-symbols-outlined {
			font-size: 1.2em;
			vertical-align: -0.2em;
		}
		&.small {
			font-size: 0.86em;
			padding: 0.1em 0.5em 0.13em;
		}
		&:hover {
			background: var(--myth-foil-hot);
			filter: brightness(1.08);
		}
	}
	.god {
		font-size: 1.05em;
		& .god-lines {
			display: inline-flex;
			flex-direction: column;
			line-height: 1.05;
		}
		& b {
			color: #120c02;
			font-family: var(--serif);
			font-size: 1.05em;
		}
		& small {
			font-size: 0.72em;
			font-style: italic;
			font-weight: 600;
			color: #3a2a08;
		}
	}
	.twelve {
		pointer-events: none;
	}
	.place {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		white-space: nowrap;
		color: #f6ecdb;
		text-shadow:
			0 0 5px var(--bg),
			0 0 2px var(--bg);
		:global(html[data-theme='light']) & {
			color: #1f1810;
		}
		& i {
			width: 0.45em;
			height: 0.45em;
			border-radius: 50%;
			background: currentColor;
			box-shadow: 0 0 0 1.5px var(--bg);
		}
		&.capital {
			font-weight: 700;
			& i {
				background: var(--gold);
				box-shadow:
					0 0 0 1.5px var(--bg),
					0 0 0 2.5px var(--gold);
			}
		}
		/* a city of a side wears its colour: a dot ringed in it, and a ruling city a solid pill with a gold rim */
		&.sided i {
			width: 0.62em;
			height: 0.62em;
			background: var(--pc);
			box-shadow:
				0 0 0 1.5px #fffaf0,
				0 0 0 2.5px rgb(0 0 0 / 0.35);
		}
		&.sided {
			font-weight: 650;
		}
		&.sided.capital {
			padding: 0.14em 0.6em 0.14em 0.32em;
			border-radius: 999px;
			background: color-mix(in srgb, var(--pc) 78%, #120c06);
			color: #fffaf0;
			text-shadow: 0 1px 2px rgb(0 0 0 / 0.5);
			box-shadow:
				0 0 0 1.5px rgb(242 193 78 / 0.9),
				0 2px 6px rgb(0 0 0 / 0.4);
			:global(html[data-theme='light']) & {
				color: #fffaf0;
			}
			& i {
				background: #fffaf0;
				box-shadow: 0 0 0 1.5px var(--pc);
			}
		}
		&.port {
			font-family: var(--ui, sans-serif);
			font-weight: 600;
			font-size: 0.88em;
			color: #7fe3d4;
		}
		&.mountain {
			font-style: italic;
			color: #ecc995;
			:global(html[data-theme='light']) & {
				color: #6b4219;
			}
			& i {
				width: 0.7em;
				height: 0.62em;
				border-radius: 0;
				box-shadow: none;
				clip-path: polygon(50% 0, 100% 100%, 0 100%);
			}
			& small {
				font-size: 0.8em;
				opacity: 0.8;
			}
		}
	}
	.battle {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		padding: 0.12em 0.5em 0.12em 0.35em;
		border-radius: 999px;
		background: color-mix(in srgb, var(--c) 82%, #000);
		color: #fff;
		font-size: 0.78em;
		font-weight: 650;
		white-space: nowrap;
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.45);
		& i {
			font-style: normal;
		}
		& small {
			opacity: 0.8;
			font-weight: 500;
		}
	}
	.campaign {
		display: inline-flex;
		align-items: center;
		padding: 0.12em 0.55em;
		border-radius: 999px;
		border: 1px dashed color-mix(in srgb, var(--c) 70%, #fff);
		background: color-mix(in srgb, var(--c) 30%, rgb(12 10 8 / 0.8));
		color: #fff;
		font-size: 0.76em;
		font-weight: 600;
		white-space: nowrap;
	}
	.hub-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		padding: 0.08em 0.55em 0.1em 0.38em;
		border-radius: 999px;
		font-family: var(--ui, sans-serif);
		font-weight: 650;
		font-size: 0.82em;
		white-space: nowrap;
		color: #fff;
		background: color-mix(in srgb, var(--hc) 62%, #120d08);
		border: 1px solid color-mix(in srgb, var(--hc) 60%, #fff);
		box-shadow: 0 1px 3px #0009;
		text-shadow: 0 1px 1px #0006;
		& i {
			width: 0.8em;
			height: 0.8em;
			background: color-mix(in srgb, var(--hc) 40%, #fff);
			clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%);
		}
		&.signature {
			box-shadow:
				0 0 0 1.5px #f2c94c,
				0 1px 4px #000a;
		}
	}
	/* a company: its mark beside its name, on the hub's dark pill; the giants ringed in gold */
	.logo-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.35em;
		padding: 0.12em 0.6em 0.12em 0.14em;
		border-radius: 999px;
		font-family: var(--ui, sans-serif);
		font-weight: 650;
		font-size: 0.8em;
		white-space: nowrap;
		color: #fff;
		background: rgb(16 14 12 / 0.86);
		border: 1px solid rgb(255 255 255 / 0.25);
		box-shadow: 0 1px 4px #000a;
		& img {
			width: 1.55em;
			height: 1.55em;
			border-radius: 0.4em;
		}
		&.giant {
			font-size: 0.92em;
			box-shadow:
				0 0 0 1.5px #f2c94c,
				0 0 10px rgb(242 201 76 / 0.35),
				0 1px 4px #000a;
		}
		&:hover {
			transform: translateY(-2px) scale(1.08);
		}
	}
	/* a university: its shield in its colours, its name, its rank */
	.uni-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.35em;
		padding: 0.1em 0.55em 0.1em 0.2em;
		border-radius: 0.5em;
		font-family: var(--serif);
		font-weight: 650;
		font-size: 0.84em;
		white-space: nowrap;
		color: #fff;
		background: color-mix(in srgb, var(--uc) 75%, #0c0a08);
		border: 1px solid color-mix(in srgb, var(--ue) 70%, transparent);
		box-shadow: 0 1px 4px #000a;
		& i {
			display: grid;
			place-items: center;
			min-width: 1.4em;
			height: 1.6em;
			padding: 0 0.15em;
			font-style: normal;
			font-size: 0.72em;
			font-weight: 800;
			color: var(--uc);
			background: var(--ue);
			clip-path: polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%);
		}
		& small {
			font-family: var(--ui, sans-serif);
			font-size: 0.78em;
			opacity: 0.8;
		}
	}
	.farm-name {
		display: inline-flex;
		align-items: center;
		gap: 0.25em;
		font-family: var(--ui, sans-serif);
		font-weight: 650;
		font-size: 0.8em;
		white-space: nowrap;
		color: #fff;
		padding: 0.1em 0.6em 0.12em 0.4em;
		border-radius: 999px;
		background: color-mix(in srgb, var(--fc) 55%, #0d0b06);
		border: 1px solid color-mix(in srgb, var(--fc) 70%, #fff);
		box-shadow: 0 1px 3px #0008;
		& .material-symbols-outlined {
			font-size: 1.1em;
		}
	}
	.field {
		font: italic 700 0.95rem/1 var(--serif);
		letter-spacing: 0.08em;
		background: linear-gradient(90deg, #ff8ad8, #b98cff, #7fd8ff, #b4ff9a);
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		filter: drop-shadow(0 1px 3px rgb(0 0 0 / 0.6));
		white-space: nowrap;
	}
	.landform {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		font-family: var(--serif);
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: 0.22em;
		font-size: 0.95em;
		font-weight: 600;
		white-space: nowrap;
		color: #e0b778;
		text-shadow:
			0 0 5px var(--bg),
			0 0 2px var(--bg);
		:global(html[data-theme='light']) & {
			color: color-mix(in srgb, #6b4219 85%, transparent);
		}
		& small {
			font-size: 0.75em;
			letter-spacing: 0.05em;
			text-transform: none;
			opacity: 0.8;
		}
		&.country {
			font-size: 1.5em;
			letter-spacing: 0.4em;
			font-style: normal;
			opacity: 0.75;
		}
	}
	.island {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		padding-bottom: 0.15em;
		font-family: var(--serif);
		font-size: 0.95em;
		font-variant: small-caps;
		letter-spacing: 0.16em;
		white-space: nowrap;
		color: #9fd6ef;
		text-shadow:
			0 0 4px #06121c,
			0 1px 2px #06121c;
		:global(html[data-theme='light']) & {
			color: #1f5f86;
			text-shadow:
				0 0 4px #fff,
				0 0 2px #fff;
		}
		& i {
			font-size: 0.8em;
			font-style: italic;
			font-variant: normal;
			opacity: 0.8;
		}
	}
	.river-name {
		font-style: italic;
		font-weight: 600;
		letter-spacing: 0.01em;
		white-space: nowrap;
		color: #7eb6e0;
		text-shadow:
			0 0 4px #0c1018,
			0 1px 2px #0c1018;
		:global(html[data-theme='light']) & {
			color: #2f6f9c;
			text-shadow:
				0 0 4px #f4f7fb,
				0 1px 1px #f4f7fb;
		}
	}
	.wood-name {
		display: inline-flex;
		align-items: center;
		gap: 0.25em;
		font-style: italic;
		font-weight: 600;
		font-size: 0.9em;
		white-space: nowrap;
		color: #b9d98a;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		text-shadow:
			0 0 4px #0c1018,
			0 1px 2px #0c1018;
		&.desert {
			color: #f0cf8e;
		}
		:global(html[data-theme='light']) & {
			color: #3f5e22;
			text-shadow:
				0 0 4px #fff,
				0 0 2px #fff;
			&.desert {
				color: #7a5418;
			}
		}
	}
</style>
