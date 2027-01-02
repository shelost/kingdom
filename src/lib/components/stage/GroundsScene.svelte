<script lang="ts">
	import * as THREE from 'three';
	import { untrack } from 'svelte';
	import { dev } from '$app/environment';
	import { Sky } from 'three/addons/objects/Sky.js';
	import { T, useTask, useThrelte } from '@threlte/core';
	import { HTML, OrbitControls } from '@threlte/extras';
	import type { OrbitControls as OrbitControlsImpl } from 'three/addons/controls/OrbitControls.js';
	import type { StageSiteId } from '$lib/stage/sites';
	import {
		buildSite,
		prepareSite,
		weight,
		LIGHT_MARKS,
		DEFAULT_LAYERS,
		type Gallery,
		type GallerySort,
		type HallLayout,
		type Label,
		type Layers,
		type LightMix,
		type LightPreset,
		type SiteBuild,
		type CastFactory,
		type StageApi,
		type StageBuilt,
		type StageCast,
		type StageDrive,
		type StageInset,
		type View
	} from '$lib/stage/build';
	import { eraActive } from '$lib/stage/build/types';
	import { withGrids } from '$lib/stage/build/terrain';
	import { prepareGround } from '$lib/stage/build/groundPool';
	import { parkSite, siteCacheEpoch, siteCacheKey, takeSite } from '$lib/stage/build/siteCache';
	import { Post, composeLook, type Look, type StageStyle } from '$lib/stage/post';
	import { QUALITY, type StageQuality } from '$lib/stage/quality';
	import { perfEnd, perfStart, perfTime } from '$lib/perf';
	import { Atmosphere } from '$lib/stage/atmosphere';
	import { studioRoom } from '$lib/stage/studio';
	import { BATTLES } from '$lib/battles';
	import { stageBattle, type BattleFit, type BattleStage } from '$lib/stage/battle3d';

	let {
		site,
		year,
		hour,
		view,
		labels: showLabels,
		style = 'natural',
		people = true,
		boats = true,
		layers = DEFAULT_LAYERS,
		quality = 'medium',
		battle = null,
		phase = 0,
		fit,
		drive,
		cast,
		refocus = 0,
		sort = 'category',
		layout = 'stairs',
		only = false,
		poses = false,
		heights = false,
		sheathed = false,
		groups = [],
		selected = null,
		inset,
		onselect,
		onbusy,
		onbuilt,
		onapi,
		ongo
	}: {
		site: StageSiteId;
		year: number;
		hour: number;
		view: string;
		labels: boolean;
		style?: StageStyle;
		people?: boolean;
		boats?: boolean;
		layers?: Layers;
		quality?: StageQuality;
		/** A battle id to play on the grounds, and the phase it stands at. */
		battle?: string | null;
		phase?: number;
		fit?: BattleFit;
		/** A camera steered from outside; read every frame while `on`. */
		drive?: StageDrive;
		/** Figures and props a film brings onto the site once it stands. */
		cast?: CastFactory;
		/** Bump to fly to `view` again when it is already the one chosen. */
		refocus?: number;
		/** Gallery sites: how the exhibits line up, and the one brought forward. */
		sort?: GallerySort;
		/** Gallery sites: terraces, or rooms on one floor. */
		layout?: HallLayout;
		/** Only the one-of-a-kind pieces stand. */
		only?: boolean;
		/** Gallery sites: the figures stand in their signature poses. */
		poses?: boolean;
		/** Gallery sites: every figure at its own height, not all alike. */
		heights?: boolean;
		/** Gallery sites: every sword in its scabbard, not drawn beside it. */
		sheathed?: boolean;
		/** Gallery sites: the wiki groups chosen to stand whole under the sort by group. */
		groups?: string[];
		selected?: string | null;
		/** The part of the canvas a panel covers, so a picked exhibit is framed in what is left. */
		inset?: StageInset;
		onselect?: (id: string | null) => void;
		onbusy?: (busy: boolean) => void;
		onbuilt?: (info: StageBuilt | null) => void;
		onapi?: (api: StageApi) => void;
		/** A label or a building that opens another site (the museum's halls) was clicked. */
		ongo?: (site: string) => void;
	} = $props();

	const { scene, renderer, camera, autoRender, renderStage, size, dpr } = useThrelte();

	/** Pixel ratio stays put: resizing the post chain mid-drag flashes the frame white. */
	let fullDpr = 1;
	/** Scales the near/far switch distances on the ground and the trees. */
	let detail = 1;
	const SETTLE = 0.35;
	const LIGHT_SETTLE = 0.15;
	let lastMove = -Infinity;
	let lastLight = -Infinity;
	let shadowReady = false;
	let built = $state.raw<SiteBuild | null>(null);
	/** Low builds a simpler site (`build/detail`); only a change of this rebuilds, not every step of the switch. */
	const buildDetail = $derived(QUALITY[quality].build);
	/** The layers as switched, less what the level leaves out: on Low the water lies still. */
	const liveLayers = $derived(QUALITY[quality].ripples ? layers : { ...layers, water: false });
	let controls = $state.raw<OrbitControlsImpl | undefined>();
	let post = $state.raw<Post | null>(null);

	/* ---------------------------------------------------------- sky and light */

	type Preset = {
		elevation: number;
		azimuth: number;
		sun: string;
		sunI: number;
		sky: string;
		ground: string;
		hemiI: number;
		fog: string;
		fogNear: number;
		fogFar: number;
		exposure: number;
		env: number;
		turbidity: number;
		rayleigh: number;
		look: Look;
	};

	const PRESETS: Record<LightPreset, Preset> = {
		dawn: {
			elevation: 4,
			azimuth: 104,
			sun: '#ffc4a0',
			sunI: 1.7,
			sky: '#c7d0e6',
			ground: '#474b40',
			hemiI: 0.85,
			fog: '#d8d2dc',
			fogNear: 700,
			fogFar: 11000,
			exposure: 1.12,
			env: 0.08,
			turbidity: 4,
			rayleigh: 3,
			look: { bloom: 0.3, bloomRadius: 0.5, threshold: 0.9, saturation: 1.0, contrast: 1.04, shadows: '#e4eafb', highlights: '#fff0e4', vignette: 0.24 }
		},
		day: {
			elevation: 42,
			azimuth: 212,
			sun: '#ffe8c2',
			sunI: 2.5,
			sky: '#b9d3f2',
			ground: '#6b7a44',
			hemiI: 0.62,
			fog: '#c9d7df',
			fogNear: 2600,
			fogFar: 24000,
			exposure: 0.7,
			env: 0.08,
			turbidity: 3,
			rayleigh: 1.2,
			look: { bloom: 0.16, bloomRadius: 0.4, threshold: 0.96, saturation: 1.14, contrast: 1.05, shadows: '#e6edfc', highlights: '#fff5e4', vignette: 0.16 }
		},
		golden: {
			elevation: 8,
			azimuth: 248,
			sun: '#ffb877',
			sunI: 2.4,
			sky: '#e8c9a8',
			ground: '#4d4530',
			hemiI: 0.42,
			fog: '#dcb991',
			fogNear: 1200,
			fogFar: 15000,
			exposure: 0.86,
			env: 0.06,
			turbidity: 6,
			rayleigh: 2.4,
			look: { bloom: 0.36, bloomRadius: 0.5, threshold: 0.88, saturation: 1.16, contrast: 1.06, shadows: '#e2e4f8', highlights: '#ffeed6', vignette: 0.26 }
		},
		night: {
			elevation: 34,
			azimuth: 150,
			sun: '#a9bfff',
			sunI: 0.45,
			sky: '#1c2b4a',
			ground: '#07090d',
			hemiI: 0.22,
			fog: '#0f1828',
			fogNear: 1200,
			fogFar: 9000,
			exposure: 1.1,
			env: 0.05,
			turbidity: 2,
			rayleigh: 0.4,
			look: { bloom: 0.75, bloomRadius: 0.6, threshold: 0.62, saturation: 0.88, contrast: 1.1, shadows: '#e4eafb', highlights: '#fff0da', vignette: 0.36 }
		}
	};

	// the sky is drawn live in the scene, so every hour on the slider repaints it in the same frame
	const sky = new Sky();
	sky.scale.setScalar(60000);
	sky.renderOrder = -10;
	sky.frustumCulled = false;
	// a gradient dome over the sky: the night sky fades in over the scattering, and otherworlds paint on it
	const domeMat = new THREE.ShaderMaterial({
		uniforms: { top: { value: new THREE.Color('#0a1426') }, bottom: { value: new THREE.Color('#1d2c4c') }, opacity: { value: 0 }, gain: { value: 1 } },
		vertexShader: `varying vec3 vDir;
			void main() {
				vDir = normalize(position);
				vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
				gl_Position = p.xyww;
			}`,
		fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform float opacity; uniform float gain; varying vec3 vDir;
			void main() {
				float h = clamp(vDir.y * 1.6 + 0.08, 0.0, 1.0);
				gl_FragColor = vec4(mix(bottom, top, pow(h, 0.7)) * gain, opacity);
				#include <colorspace_fragment>
			}`,
		side: THREE.BackSide,
		transparent: true,
		depthWrite: false,
		fog: false
	});
	const domeGeo = new THREE.SphereGeometry(45000, 32, 16);
	const dome = new THREE.Mesh(domeGeo, domeMat);
	dome.renderOrder = -9;
	dome.frustumCulled = false;
	const sunLight = new THREE.DirectionalLight('#ffffff', 3);
	sunLight.castShadow = true;
	sunLight.shadow.bias = -0.00035;
	sunLight.shadow.normalBias = 0.35;
	sunLight.shadow.camera.near = 10;
	sunLight.shadow.camera.far = 6000;
	sunLight.shadow.autoUpdate = false;
	sunLight.shadow.mapSize.set(4096, 4096);
	const hemi = new THREE.HemisphereLight('#ffffff', '#444444', 0.8);
	const atmosphere = new Atmosphere();
	const sunDir = new THREE.Vector3();
	let pmrem: THREE.PMREMGenerator | null = null;
	let envTarget: THREE.WebGLRenderTarget | null = null;
	/** A lit studio room for gallery sites: polished metal needs bright panels and dark walls to mirror. */
	let studioTarget: THREE.WebGLRenderTarget | null = null;
	// the reflection pass sees the same sky through twin meshes sharing its materials, on a small cube
	const skyScene = new THREE.Scene();
	const envSky = new THREE.Mesh(sky.geometry, sky.material);
	envSky.scale.copy(sky.scale);
	skyScene.add(envSky, new THREE.Mesh(domeGeo, domeMat));
	const skyTarget = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
	const skyCamera = new THREE.CubeCamera(1, 200000, skyTarget);
	const fog = new THREE.Fog('#c9d7df', 2600, 24000);
	scene.fog = fog;
	scene.background = null;

	scene.add(sky, dome, sunLight, sunLight.target, hemi, atmosphere.group);
	if (import.meta.env.DEV)
		(globalThis as Record<string, unknown>).__stage = {
			renderer,
			scene,
			sunLight,
			get post() {
				return post;
			},
			get camera() {
				return camera.current;
			},
			get controls() {
				return controls;
			},
			get cast() {
				return troupe;
			}
		};

	const MARKS = LIGHT_MARKS;

	function mix(a: number, b: number, t: number) {
		return a + (b - a) * t;
	}

	function mixHex(a: string, b: string, t: number) {
		const c = new THREE.Color(a);
		c.lerp(new THREE.Color(b), t);
		return '#' + c.getHexString();
	}

	function atHour(hourOfDay: number): { preset: Preset; bucket: LightPreset; mix: LightMix } {
		const h = ((hourOfDay % 24) + 24) % 24;
		let i = 0;
		while (i < MARKS.length - 2 && h > MARKS[i + 1].h) i++;
		const left = MARKS[i];
		const right = MARKS[i + 1];
		const t = Math.min(1, Math.max(0, (h - left.h) / (right.h - left.h || 1)));
		const a = PRESETS[left.id];
		const b = PRESETS[right.id];
		const look = {
			bloom: mix(a.look.bloom, b.look.bloom, t),
			bloomRadius: mix(a.look.bloomRadius, b.look.bloomRadius, t),
			threshold: mix(a.look.threshold, b.look.threshold, t),
			saturation: mix(a.look.saturation, b.look.saturation, t),
			contrast: mix(a.look.contrast, b.look.contrast, t),
			shadows: mixHex(a.look.shadows, b.look.shadows, t),
			highlights: mixHex(a.look.highlights, b.look.highlights, t),
			vignette: mix(a.look.vignette, b.look.vignette, t)
		};
		const bucket = t < 0.5 ? left.id : right.id;
		return {
			bucket,
			mix: { a: left.id, b: right.id, t },
			preset: {
				elevation: mix(a.elevation, b.elevation, t),
				azimuth: mix(a.azimuth, b.azimuth, t),
				sun: mixHex(a.sun, b.sun, t),
				sunI: mix(a.sunI, b.sunI, t),
				sky: mixHex(a.sky, b.sky, t),
				ground: mixHex(a.ground, b.ground, t),
				hemiI: mix(a.hemiI, b.hemiI, t),
				fog: mixHex(a.fog, b.fog, t),
				fogNear: mix(a.fogNear, b.fogNear, t),
				fogFar: mix(a.fogFar, b.fogFar, t),
				exposure: mix(a.exposure, b.exposure, t),
				env: mix(a.env, b.env, t),
				turbidity: mix(a.turbidity, b.turbidity, t),
				rayleigh: mix(a.rayleigh, b.rayleigh, t),
				look
			}
		};
	}

	/** A bare realm's sky and fog sit this far past white, so the tone curve still lands them on white. */
	const BARE_GAIN = 8;

	/** The light at an hour. A realm keeps no hour: it stands in its own preset, and a bare one drops the vignette and the tint. */
	function lightAt(hourOfDay: number): ReturnType<typeof atHour> {
		const site = untrack(() => built);
		const realm = site?.realm;
		if (!realm) {
			const at = atHour(hourOfDay);
			// a site may bend the hour's light itself: thin air whitens the sun, snow throws light back into the shade
			const air = site?.air;
			if (!air) return at;
			const p = at.preset;
			const look = { ...p.look, highlights: air.highlights ?? p.look.highlights, shadows: air.shadows ?? p.look.shadows };
			return { ...at, preset: { ...p, sun: air.clear ? mixHex(p.sun, '#ffffff', air.clear) : p.sun, ground: air.bounce ?? p.ground, look } };
		}
		const id = realm.light ?? 'day';
		const preset = PRESETS[id];
		const baseLook = realm.bare ? { ...preset.look, vignette: 0, shadows: '#ffffff', highlights: '#ffffff' } : preset.look;
		const look = realm.bloom != null ? { ...baseLook, bloom: realm.bloom } : baseLook;
		return { preset: { ...preset, look }, bucket: id, mix: { a: id, b: id, t: 0 } };
	}

	/** Night dome colours per preset; its opacity is how far into night the hour is. */
	const NIGHT_TOP = '#0a1426';
	const NIGHT_LOW = '#1d2c4c';

	// the reflection cube is re-rendered at most this often while the hour moves (PMREM is the costly part)
	const ENV_EVERY = 0.25;
	let envDirty = true;
	let envAt = -1;
	let envIntensity = 0.08;

	function paintEnv() {
		pmrem ??= new THREE.PMREMGenerator(renderer);
		if (built?.realm?.studio) {
			if (!studioTarget) {
				const room = studioRoom();
				studioTarget = pmrem.fromScene(room.scene, 0.015);
				room.dispose();
			}
			scene.environment = studioTarget.texture;
			scene.environmentIntensity = envIntensity;
			built.setEnv(studioTarget.texture);
			envDirty = false;
			envAt = clock;
			return;
		}
		// reflections see a bare realm's white at its true colour, or the coloured waters would wash out
		const gain = domeMat.uniforms.gain.value;
		domeMat.uniforms.gain.value = 1;
		skyCamera.update(renderer, skyScene);
		domeMat.uniforms.gain.value = gain;
		const next = pmrem.fromCubemap(skyTarget.texture);
		envTarget?.dispose();
		envTarget = next;
		scene.environment = envTarget.texture;
		scene.environmentIntensity = envIntensity;
		built?.setEnv(envTarget.texture);
		envDirty = false;
		envAt = clock;
	}

	const haze = new THREE.Color();
	const siteHaze = new THREE.Color();

	function applyHour(hourOfDay: number) {
		const { preset: p, mix: lightMix } = lightAt(hourOfDay);
		const realm = untrack(() => built)?.realm;
		const el = THREE.MathUtils.degToRad(p.elevation);
		const az = THREE.MathUtils.degToRad(p.azimuth);
		sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
		sunLight.color.set(realm?.sun ?? p.sun);
		sunLight.intensity = realm?.sunI ?? p.sunI;
		hemi.color.set(realm?.hemi ?? p.sky);
		hemi.groundColor.set(realm?.ground ?? p.ground);
		hemi.intensity = realm?.hemiI ?? p.hemiI;
		renderer.toneMappingExposure = realm?.exposure ?? p.exposure;

		const u = sky.material.uniforms;
		u.turbidity.value = p.turbidity;
		u.rayleigh.value = p.rayleigh;
		u.mieCoefficient.value = 0.004;
		u.mieDirectionalG.value = 0.82;
		u.sunPosition.value.copy(sunDir);

		// otherworlds keep their own painted sky; on Earth the night dome fades in over the scattering
		const du = domeMat.uniforms;
		if (realm) {
			sky.visible = envSky.visible = false;
			du.top.value.set(realm.top);
			du.bottom.value.set(realm.bottom);
			du.opacity.value = 1;
			du.gain.value = realm.bare ? BARE_GAIN : 1;
			haze.set(realm.fog);
			fog.near = realm.fogNear;
			fog.far = realm.fogFar;
		} else {
			sky.visible = envSky.visible = true;
			du.top.value.set(NIGHT_TOP);
			du.bottom.value.set(NIGHT_LOW);
			du.gain.value = 1;
			const night = weight(lightMix, 'night');
			du.opacity.value = THREE.MathUtils.smoothstep(night, 0.05, 0.85);
			haze.set(p.fog);
			const b = untrack(() => built);
			if (b) haze.lerp(siteHaze.set(b.haze), weight(lightMix, 'day'));
			fog.near = p.fogNear;
			fog.far = p.fogFar;
		}
		fog.color.copy(haze);
		if (realm?.bare) fog.color.multiplyScalar(BARE_GAIN);
		envIntensity = realm?.env ?? p.env;
		scene.environmentIntensity = envIntensity;
		post?.setLook(composeLook(p.look, untrack(() => style)));
		untrack(() => built)?.setLight(lightMix);
		atmosphere.setLight(lightMix);
		shadowKey = '';
		lastLight = clock;
		envDirty = true;
	}

	$effect(() => {
		applyHour(hour);
	});

	$effect(() => {
		return () => {
			scene.remove(sky, dome, sunLight, sunLight.target, hemi, atmosphere.group);
			sky.geometry.dispose();
			sky.material.dispose();
			domeGeo.dispose();
			domeMat.dispose();
			skyTarget.dispose();
			atmosphere.dispose();
			envTarget?.dispose();
			studioTarget?.dispose();
			pmrem?.dispose();
			scene.environment = null;
			scene.background = null;
			scene.fog = null;
		};
	});

	/* ---------------------------------------------------------- the post chain */

	$effect(() => {
		const made = new Post(renderer, scene, camera.current);
		made.setLook(composeLook(lightAt(untrack(() => hour)).preset.look, untrack(() => style)));
		post = made;
		return () => {
			made.dispose();
			post = null;
		};
	});

	$effect(() => {
		const grade = style;
		const sampled = lightAt(untrack(() => hour));
		post?.setLook(composeLook(sampled.preset.look, grade));
	});

	let postW = 0;
	let postH = 0;
	let postDpr = 0;
	$effect(() => {
		const w = $size.width;
		const h = $size.height;
		const r = $dpr;
		if (!post || (w === postW && h === postH && r === postDpr)) return;
		postW = w;
		postH = h;
		postDpr = r;
		post.setSize(w, h, r);
	});

	/* ---------------------------------------------------------- the quality switch */

	$effect(() => {
		const q = QUALITY[quality];
		fullDpr = Math.min(window.devicePixelRatio || 1, q.dpr);
		detail = q.detail;
		if (dpr.current !== fullDpr) dpr.set(fullDpr);
		if (sunLight.shadow.mapSize.x !== q.shadow) {
			sunLight.shadow.mapSize.set(q.shadow, q.shadow);
			sunLight.shadow.map?.dispose();
			sunLight.shadow.map = null;
			shadowKey = '';
			shadowReady = false;
		}
	});

	$effect(() => {
		const q = QUALITY[quality];
		post?.setQuality(q);
	});

	$effect(() => {
		autoRender.set(false);
		return () => autoRender.set(true);
	});

	// nothing to paint while the canvas is scrolled out of view
	let onScreen = true;
	$effect(() => {
		const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting));
		io.observe(renderer.domElement);
		return () => io.disconnect();
	});

	/** Time since the last frame drawn, for the levels that cap how often one is. */
	let undrawn = 0;
	useTask(
		(delta) => {
			if (!post || !onScreen || drive?.idle) return;
			// Low draws every other frame of a 60 Hz display: half the GPU's work, and the motion holds
			const cap = QUALITY[quality].fps;
			if (cap) {
				undrawn += delta;
				if (undrawn < 1 / cap - 0.004) return;
				delta = undrawn;
				undrawn = 0;
			}
			post.camera = camera.current;
			// occlusion draws the whole scene a second time; the creases come back when the camera stops
			post.paused = !!built?.rising || clock - lastMove < SETTLE;
			post.render(delta);
		},
		{ stage: renderStage, autoInvalidate: false }
	);

	/* ---------------------------------------------------------- build the site */

	let firstView = true;
	/** A site this small is a gallery walked at arm's length, not a ground seen from a hill. */
	const CLOSE_RADIUS = 60;
	/** How far up its own ray the sun stands from what the camera looks at. */
	let sunReach = 2500;

	/**
	 * How far off the sun stands and how deep its shadow map reaches. A gallery (`close`) keeps it a few
	 * metres away, so the depth map resolves a spangle's shadow on its own crown; a cast's close set on a
	 * large site (`tight`) does the same over a hundred metres of mountain.
	 */
	function shadowRange(close: boolean, tight: boolean) {
		sunReach = tight ? 150 : close ? 40 : 2500;
		sunLight.shadow.camera.near = close ? 1 : 10;
		sunLight.shadow.camera.far = tight ? 330 : close ? 90 : 6000;
		sunLight.shadow.bias = tight ? -0.00009 : close ? -0.00012 : -0.00035;
		sunLight.shadow.normalBias = tight ? 0.012 : close ? 0.003 : 0.35;
		sunLight.shadow.camera.updateProjectionMatrix();
	}
	/** The near plane the standing site asks for; a driven shot may come closer. */
	let siteNear = 2;
	/** Last snow state sent to the sky, so a year change only rebuilds the air when snow actually starts or stops. */
	let snowShown: boolean | null = null;
	/** Longest wait on the ground workers before the main thread samples the ground itself. A late answer still fills their cache. */
	const GROUND_WAIT = 8000;

	/**
	 * Put a finished site in the scene. A fresh build rises out of the plain while its shaders and
	 * shadows settle; a site parked from an earlier visit (`instant`) is already made, so it stands
	 * at once with its shadow, and the switch costs no wait at all.
	 */
	function showBuilt(made: SiteBuild, instant = false) {
		scene.add(made.root);
		made.setEnv(envTarget?.texture ?? null);
		made.setLayers(untrack(() => liveLayers));
		atmosphere.setSite(made.lamps, made.center, made.weather, !!made.realm?.bare);
		// Close-range museum/gallery builds need a tighter near plane, orbit zoom and shadow depth range than 2 km fortresses
		const close = made.radius <= CLOSE_RADIUS;
		const cam = camera.current as THREE.PerspectiveCamera | undefined;
		siteNear = close ? 0.04 : 2;
		if (cam) {
			cam.near = siteNear;
			cam.updateProjectionMatrix();
		}
		if (controls) {
			controls.minDistance = close ? 0.18 : 6;
			controls.maxDistance = close ? 60 : 9000;
			controls.maxPolarAngle = LEVEL;
		}
		wasTight = false;
		shadowRange(close, false);
		home = null;
		// a fresh build: the land and walls come up out of the plain, and the shadow waits until they stand
		if (instant) {
			made.riseTo(1);
			sunLight.shadow.intensity = 1;
			shadowKey = '';
			shadowReady = false;
		} else {
			made.rise();
			sunLight.shadow.intensity = 0;
		}
		built = made;
		applyHour(untrack(() => hour));
		// aim the sun now: nothing else places it until the first shadow is drawn, and a site would rise lit from straight overhead
		sunLight.position.set(made.center[0], 0, made.center[1]).addScaledVector(sunDir, sunReach);
		sunLight.target.position.set(made.center[0], 0, made.center[1]);
		sunLight.target.updateMatrixWorld();
		// a shadow sampler with no map behind it makes every lit draw call fail, so the first site would rise unseen: draw the map once now
		if (!sunLight.shadow.map) sunLight.shadow.needsUpdate = true;
		made.setLife({ people: untrack(() => people), boats: untrack(() => boats) });
		// the first frame's shaders compile together, not one by one as it draws
		untrack(() => {
			if (camera.current) post?.warm(scene, camera.current);
		});
		onbusy?.(false);
	}

	$effect(() => {
		const id = site;
		// Buyeo rebuilds with the year: Geumwa's city is green, the fortress is snow. Other sites only sink and rise their layers.
		const y = id === 'buyeo' ? year : untrack(() => year);
		const preset = atHour(untrack(() => hour)).bucket;
		let made: SiteBuild | null = null;
		let gone = false;
		let timer: ReturnType<typeof setTimeout> | null = null;
		const opts = { year: y, light: preset, detail: buildDetail };
		const key = siteCacheKey(id, opts);
		const epoch = siteCacheEpoch();
		const parked = takeSite(key);
		if (parked) {
			made = parked;
			showBuilt(parked, true);
		} else {
			onbusy?.(true);
			perfStart('stage:ground');
			// the workers sample the ground off the main thread; the rest of the site builds here
			const ground = prepareGround(id, opts);
			timer = setTimeout(async () => {
				const [grids] = await Promise.all([Promise.race([ground, new Promise<null>((r) => setTimeout(() => r(null), GROUND_WAIT))]), prepareSite(id)]);
				perfEnd('stage:ground', { site: id, detail: opts.detail, workers: !!grids });
				if (gone) return;
				try {
					made = perfTime('stage:build', () => (grids ? withGrids(grids, () => buildSite(id, opts)) : buildSite(id, opts)), { site: id, detail: opts.detail });
				} catch (err) {
					// a broken builder shows "still being rebuilt" instead of raising the walls forever
					console.error(`stage: ${id} failed to build`, err);
					made = null;
				}
				if (gone) {
					made?.dispose();
					made = null;
					return;
				}
				if (made) showBuilt(made);
				else {
					atmosphere.setSite([], [0, 0]);
					built = null;
					onbusy?.(false);
				}
			}, 40);
		}
		return () => {
			gone = true;
			if (timer) clearTimeout(timer);
			if (made) {
				scene.remove(made.root);
				// a reload of the stage code disposed the parked copies; this live one goes with them
				if (siteCacheEpoch() === epoch) parkSite(key, made);
				else made.dispose();
			}
			built = null;
		};
	});

	$effect(() => {
		void site;
		firstView = true;
	});

	// switch the year's features without tearing the scene down; snow follows the year on sites that ask for it
	$effect(() => {
		const y = year;
		const b = built;
		if (!b) {
			snowShown = null;
			return;
		}
		b.setYear(y);
		if (b.snowFrom == null) return;
		const snow = y >= b.snowFrom;
		if (snow === snowShown) return;
		snowShown = snow;
		atmosphere.setSite(b.lamps, b.center, { ...b.weather, snow }, !!b.realm?.bare);
	});

	/* ---------------------------------------------------------- a battle on the grounds */

	let fight = $state.raw<BattleStage | null>(null);

	$effect(() => {
		const b = built;
		const data = battle ? BATTLES[battle] : null;
		if (!b || !data) {
			fight = null;
			return;
		}
		const made = stageBattle(data, b, untrack(() => fit));
		made.setPhase(untrack(() => phase));
		b.root.add(made.group);
		fight = made;
		return () => {
			b.root.remove(made.group);
			made.dispose();
		};
	});

	$effect(() => {
		fight?.setPhase(phase);
	});

	/* ---------------------------------------------------------- a film's cast on the site */

	let troupe = $state.raw<StageCast | null>(null);

	$effect(() => {
		const b = built;
		const make = cast;
		if (!b || !make) {
			troupe = null;
			return;
		}
		let made: StageCast | null = null;
		try {
			made = make(b);
		} catch (err) {
			// a broken cast leaves the site standing empty rather than taking the film down
			console.error('stage: the cast failed to build', err);
		}
		if (!made) {
			troupe = null;
			return;
		}
		const on = made;
		b.root.add(on.group);
		troupe = on;
		return () => {
			b.root.remove(on.group);
			on.dispose();
		};
	});

	/** Tell the page what stands. Views go out as copies: a gallery renames and re-aims its own when it re-sorts. */
	function emitBuilt(b: SiteBuild, f: BattleStage | null, c: StageCast | null) {
		const own = c?.views ?? [];
		const list = [...own, ...(f ? [...f.views, ...b.activeViews] : b.activeViews)].map((v) => ({ ...v }));
		onbuilt?.({
			views: list,
			labels: b.activeLabels,
			ms: 0,
			allViews: [...own, ...b.views],
			allLabels: b.labels,
			gallery: b.gallery ? { items: b.gallery.items, sort: b.gallery.sort, sorts: b.gallery.sorts, start: b.gallery.start, heights: b.gallery.heights, sheaths: b.gallery.sheaths, layout: b.gallery.layout, plan: b.gallery.plan(), groups: b.gallery.groups } : undefined,
			figure: b.figure,
			myth: !!b.myth
		});
	}

	// the page hears the site's views for this year, plus the battle's when one is playing
	$effect(() => {
		const b = built;
		const f = fight;
		const c = troupe;
		void year;
		// a site whose cast is still to come is not yet ready to be filmed
		if (!b || (cast && !c)) {
			onbuilt?.(null);
			return;
		}
		untrack(() => emitBuilt(b, f, c));
	});

	$effect(() => {
		built?.setLife({ people, boats });
	});

	$effect(() => {
		const on = liveLayers;
		built?.setLayers(on);
		atmosphere.setLayers(on);
	});

	/* ---------------------------------------------------------- space + drag pans */

	$effect(() => {
		const c = controls;
		if (!c) return;
		const typing = (el: EventTarget | null) => {
			if (!(el instanceof HTMLElement)) return false;
			const tag = el.tagName;
			return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
		};
		const setPan = (on: boolean) => {
			c.mouseButtons.LEFT = on ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
			renderer.domElement.style.cursor = on ? 'grab' : '';
		};
		const onKey = (e: KeyboardEvent) => {
			if (e.code !== 'Space' || e.repeat) return;
			if (typing(e.target)) return;
			if (e.type === 'keydown') {
				e.preventDefault();
				setPan(true);
			} else setPan(false);
		};
		const onBlur = () => setPan(false);
		window.addEventListener('keydown', onKey);
		window.addEventListener('keyup', onKey);
		window.addEventListener('blur', onBlur);
		return () => {
			window.removeEventListener('keydown', onKey);
			window.removeEventListener('keyup', onKey);
			window.removeEventListener('blur', onBlur);
			setPan(false);
		};
	});

	/* ---------------------------------------------------------- camera views */

	type Tween = { from: THREE.Vector3; to: THREE.Vector3; fromT: THREE.Vector3; toT: THREE.Vector3; fromFov: number; toFov: number; t: number; dur: number };
	let tween: Tween | null = null;
	/** Seconds a camera move takes between named views, and the shorter glide onto one feature. */
	const FLIGHT = 1.6;
	const GLIDE = 1.15;

	function goTo(v: View, jump: boolean, dur = FLIGHT) {
		const cam = camera.current as THREE.PerspectiveCamera;
		if (!controls) return;
		const to = new THREE.Vector3(...v.pos);
		const toT = new THREE.Vector3(...v.target);
		const toFov = v.fov ?? 40;
		if (jump) {
			cam.position.copy(to);
			controls.target.copy(toT);
			cam.fov = toFov;
			cam.updateProjectionMatrix();
			controls.update();
			tween = null;
			return;
		}
		tween = { from: cam.position.clone(), to, fromT: controls.target.clone(), toT, fromFov: cam.fov, toFov, t: 0, dur };
	}

	// in development only: stand the camera before an exhibit from the console, to check it up close
	// (`__stage.look('qibiheli', { dist: 1.2, turn: 0.6, up: 0.4 })`: metres off, radians round it, height on it as a share)
	$effect(() => {
		const gallery = built?.gallery;
		if (!dev || !gallery) return;
		const w = window as unknown as { __stage?: unknown };
		w.__stage = {
			look(id: string, o: { dist?: number; turn?: number; up?: number; fov?: number } = {}) {
				const f = gallery.focus(id);
				if (!f) return false;
				const yaw = f.yaw + (o.turn ?? 0);
				const aim = new THREE.Vector3(f.center[0], f.center[1] - f.size[1] / 2 + f.size[1] * (o.up ?? 0.5), f.center[2]);
				const back = new THREE.Vector3(Math.sin(yaw), 0.12, Math.cos(yaw)).normalize();
				const pos = aim.clone().addScaledVector(back, o.dist ?? 2.2);
				goTo({ id, en: '', ko: '', pos: [pos.x, pos.y, pos.z], target: [aim.x, aim.y, aim.z], fov: o.fov ?? 30 }, true);
				return true;
			}
		};
		return () => delete w.__stage;
	});

	// a hand on the canvas always wins: a flight in progress stops where it is and the drag starts at once
	$effect(() => {
		const c = controls;
		if (!c) return;
		const stop = () => (tween = null);
		c.addEventListener('start', stop);
		return () => c.removeEventListener('start', stop);
	});

	/**
	 * Glide in on a named feature and frame it, keeping the current orbit angle. The frame is sized
	 * to the feature when it says how big it is, and to the site otherwise; a second click on the
	 * same feature closes in further.
	 */
	function focusLabel(l: Label) {
		if (l.go) {
			ongo?.(l.go);
			return;
		}
		if (!controls || !built) return;
		const cam = camera.current as THREE.PerspectiveCamera;
		const close = built.radius <= CLOSE_RADIUS;
		const span = l.size ?? (close ? built.radius * 0.05 : THREE.MathUtils.clamp(built.radius * 0.045, 12, 60));
		// a tag floats above what it names
		const aim = new THREE.Vector3(l.at[0], l.at[1] - (close ? Math.min(0.25, span * 0.3) : 3), l.at[2]);
		const offset = cam.position.clone().sub(controls.target);
		if (offset.lengthSq() < 1e-4) offset.set(0.55, 0.4, 0.85);
		const floor = close ? 0.4 : 14;
		let dist = Math.max(floor, span * 2.5);
		const now = cam.position.distanceTo(aim);
		if (now < dist * 1.15) dist = Math.max(floor, now * 0.55);
		offset.setLength(dist);
		if (Math.abs(offset.y) < dist * 0.14) offset.y = dist * 0.3;
		home = null;
		goTo(
			{
				id: l.id,
				en: l.en,
				ko: l.ko,
				pos: [aim.x + offset.x, aim.y + offset.y, aim.z + offset.z],
				target: [aim.x, aim.y, aim.z],
				fov: 42
			},
			false,
			GLIDE
		);
	}

	const lastPos = new THREE.Vector3();
	const lastQuat = new THREE.Quaternion();

	/** Visible camera motion only: the orbit damping's long sub-pixel tail does not count. */
	function noteMotion(cam: THREE.PerspectiveCamera, target: THREE.Vector3) {
		const step = cam.position.distanceTo(target) * 0.0005;
		if (cam.position.distanceToSquared(lastPos) > step * step || 1 - Math.abs(cam.quaternion.dot(lastQuat)) > 2e-8) lastMove = clock;
		lastPos.copy(cam.position);
		lastQuat.copy(cam.quaternion);
	}

	$effect(() => {
		const b = built;
		const id = view;
		const extra = [...(troupe?.views ?? []), ...(fight?.views ?? [])];
		void refocus;
		if (!b || !controls) return;
		const list = b.activeViews;
		const v = extra.find((x) => x.id === id) ?? list.find((x) => x.id === id) ?? list[0];
		if (!v) return;
		// a named view is a new place to stand: setting a picked exhibit down no longer flies back
		home = null;
		goTo(v, firstView);
		firstView = false;
	});

	/* ---------------------------------------------------------- galleries: sort, pick, bring forward */

	/** Where the camera stood before an exhibit was brought forward, to go back to when it is set down. */
	let home: View | null = null;
	const raycaster = new THREE.Raycaster();
	const pointer = new THREE.Vector2();
	const NO_INSET: StageInset = { right: 0, bottom: 0 };

	/** Stand in front of the exhibit and fit it into the part of the canvas the panel leaves free. */
	function frameExhibit(gallery: Gallery, id: string, pad: StageInset) {
		const f = gallery.focus(id);
		if (!f || !controls) return;
		const cam = camera.current as THREE.PerspectiveCamera;
		if (!home) {
			const pos = tween ? tween.to : cam.position;
			const target = tween ? tween.toT : controls.target;
			home = { id: 'home', en: '', ko: '', pos: [pos.x, pos.y, pos.z], target: [target.x, target.y, target.z], fov: tween ? tween.toFov : cam.fov };
		}
		const fov = 32;
		const tan = Math.tan(THREE.MathUtils.degToRad(fov / 2));
		const right = Math.min(0.7, Math.max(0, pad.right));
		const bottom = Math.min(0.6, Math.max(0, pad.bottom));
		// the page's top bar floats over the canvas too
		const top = Math.min(0.25, pad.top ?? 64 / Math.max(1, $size.height));
		const tall = 1 - top - bottom;
		// a margin all round, so a turning piece never touches an edge of what is left
		const dist = Math.max((f.size[1] * 0.5 * 1.5) / (tan * tall), (f.size[0] * 0.5 * 1.7) / (tan * cam.aspect * (1 - right)), 0.5);
		const pitch = 0.15;
		const back = new THREE.Vector3(Math.sin(f.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(f.yaw) * Math.cos(pitch));
		const side = new THREE.Vector3(0, 1, 0).cross(back).normalize();
		const up = back.clone().cross(side);
		// the lens already centres the frame in what the panels leave; the camera aims up only to clear the top bar
		const aim = new THREE.Vector3(...f.center).addScaledVector(up, top * dist * tan);
		const pos = aim.clone().addScaledVector(back, dist);
		goTo({ id, en: '', ko: '', pos: [pos.x, pos.y, pos.z], target: [aim.x, aim.y, aim.z], fov }, false, GLIDE);
	}

	// the stands glide to their new rows; a row view follows its row, which has a new width
	$effect(() => {
		const b = built;
		const mode = sort;
		const gallery = b?.gallery;
		if (!b || !gallery || gallery.sort === mode) return;
		untrack(() => {
			gallery.arrange(mode);
			emitBuilt(b, fight, troupe);
			if (selected || !controls) return;
			const v = b.activeViews.find((x) => x.id === view);
			if (v && v.id !== 'board') goTo(v, false, GLIDE);
		});
	});

	// under the sort by group, the groups the visitor chose stand whole
	$effect(() => {
		const b = built;
		const want = groups;
		const gallery = b?.gallery;
		if (!b || !gallery?.setGroups || (gallery.picked ?? []).join() === want.join()) return;
		untrack(() => {
			gallery.setGroups!(want);
			emitBuilt(b, fight, troupe);
			shadowKey = '';
		});
	});

	// the hall stands on its terraces or in its rooms; the building is raised again round it
	$effect(() => {
		const b = built;
		const mode = layout;
		const gallery = b?.gallery;
		if (!b || !gallery || gallery.layout === mode) return;
		untrack(() => {
			gallery.setLayout(mode);
			shadowKey = '';
			emitBuilt(b, fight, troupe);
			if (selected || !controls) return;
			const v = b.activeViews.find((x) => x.id === view);
			if (v) goTo(v, false, GLIDE);
		});
	});

	// the common pieces sink under the floor, or come up again
	$effect(() => {
		const b = built;
		const on = only;
		const gallery = b?.gallery;
		if (!b || !gallery || gallery.only === on) return;
		untrack(() => {
			gallery.setOnly(on);
			emitBuilt(b, fight, troupe);
			if (selected || !controls) return;
			const v = b.activeViews.find((x) => x.id === view);
			if (v && v.id !== 'board') goTo(v, false, GLIDE);
		});
	});

	// the figures turn to their signature poses, or back to rest; the shadows are drawn again
	$effect(() => {
		const b = built;
		const on = poses;
		const gallery = b?.gallery;
		if (!b || !gallery || gallery.posed === on) return;
		untrack(() => {
			gallery.setPosed(on);
			shadowKey = '';
		});
	});

	// every figure grows or shrinks to its own height, or back to the one height; the shadows follow
	// (read before the framing below, which tracks it too, so a picked figure is framed as it now stands)
	$effect(() => {
		const b = built;
		const on = heights;
		const gallery = b?.gallery;
		if (!b || !gallery || !gallery.heights || gallery.trueHeights === on) return;
		untrack(() => {
			gallery.setTrueHeights(on);
			shadowKey = '';
		});
	});

	// every sword goes into its scabbard, or comes out and stands beside it
	$effect(() => {
		const b = built;
		const on = sheathed;
		const gallery = b?.gallery;
		if (!b || !gallery?.sheaths || !gallery.setSheathed || gallery.sheathed === on) return;
		untrack(() => {
			gallery.setSheathed!(on);
			shadowKey = '';
		});
	});

	$effect(() => {
		const b = built;
		const id = selected;
		void heights;
		const pad = inset ?? NO_INSET;
		const right = pad.right;
		const bottom = pad.bottom;
		const top = pad.top;
		const gallery = b?.gallery;
		if (!gallery || !controls) return;
		untrack(() => {
			gallery.select(id);
			if (id) frameExhibit(gallery, id, { right, bottom, top });
			else if (home) {
				goTo(home, false, GLIDE);
				home = null;
			}
		});
	});

	// a click that did not drag picks the exhibit under it; a click on open floor sets the picked one down
	$effect(() => {
		const el = renderer.domElement;
		let downX = 0;
		let downY = 0;
		let downAt = 0;
		let hovering = false;
		const aim = (e: PointerEvent) => {
			const box = el.getBoundingClientRect();
			pointer.set(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1);
			raycaster.setFromCamera(pointer, camera.current);
		};
		const hit = (e: PointerEvent): string | null => {
			const gallery = built?.gallery;
			if (!gallery) return null;
			aim(e);
			return gallery.pick(raycaster);
		};
		/** The site a building under the pointer opens (the museum's halls). */
		const door = (e: PointerEvent): string | null => {
			const doors = built?.doors;
			if (!doors) return null;
			aim(e);
			return doors(raycaster);
		};
		const onDown = (e: PointerEvent) => {
			downX = e.clientX;
			downY = e.clientY;
			downAt = e.button === 0 ? performance.now() : 0;
		};
		const onUp = (e: PointerEvent) => {
			if (!downAt || !(built?.gallery || built?.doors)) return;
			const still = Math.hypot(e.clientX - downX, e.clientY - downY) < 6 && performance.now() - downAt < 600;
			downAt = 0;
			if (!still) return;
			const go = door(e);
			if (go) {
				ongo?.(go);
				return;
			}
			if (!built?.gallery) return;
			const id = hit(e);
			if (id !== selected) onselect?.(id);
		};
		const onMove = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse' || e.buttons || !(built?.gallery || built?.doors)) return;
			const over = hit(e) != null || door(e) != null;
			if (over === hovering) return;
			hovering = over;
			el.style.cursor = over ? 'pointer' : '';
		};
		el.addEventListener('pointerdown', onDown);
		// the orbit controls capture the pointer on press, so the release is heard on the window, not the canvas
		window.addEventListener('pointerup', onUp);
		el.addEventListener('pointermove', onMove);
		return () => {
			el.removeEventListener('pointerdown', onDown);
			window.removeEventListener('pointerup', onUp);
			el.removeEventListener('pointermove', onMove);
			if (hovering) el.style.cursor = '';
		};
	});

	/* ---------------------------------------------------------- per frame */

	const focus = new THREE.Vector3();
	const closeAt = new THREE.Vector3();
	/** Near plane inside a cast's close set. */
	const CLOSE_NEAR = 0.08;
	/** The lowest an orbiting camera goes on a site: just short of level with what it looks at. */
	const LEVEL = Math.PI / 2.04;
	let wasTight = false;
	let shadowKey = '';
	let clock = 0;
	/** The lens shift, as a fraction of the frame: the scene's centre moves left and up by twice this. */
	const lens = { x: 0, y: 0, z: 1 };
	/** Set the lens shift on the camera. `setViewOffset` also sets the aspect from the full size, so it is given the canvas's own. */
	function applyLens(cam: THREE.PerspectiveCamera) {
		const w = Math.max(1, $size.width);
		const h = Math.max(1, $size.height);
		if (lens.x || lens.y) cam.setViewOffset(w, h, lens.x * w, lens.y * h, w, h);
		else if (cam.view?.enabled) cam.clearViewOffset();
		else cam.updateProjectionMatrix();
	}

	useTask((delta) => {
		const cam = camera.current as THREE.PerspectiveCamera;
		clock += delta;
		if (drive?.on && controls) {
			controls.enabled = false;
			tween = null;
			cam.position.set(drive.pos[0], drive.pos[1], drive.pos[2]);
			controls.target.set(drive.target[0], drive.target[1], drive.target[2]);
			if (cam.fov !== drive.fov) {
				cam.fov = drive.fov;
				cam.updateProjectionMatrix();
			}
			cam.lookAt(controls.target);
		} else if (controls && !controls.enabled) {
			controls.enabled = true;
		}
		// inside a cast's close set the lens may come to arm's length, and the sun's shadows are drawn for hands and faces
		const tight = !!troupe?.close && cam.position.distanceToSquared(closeAt.fromArray(troupe.close.at)) < troupe.close.radius ** 2;
		const near = (drive?.on ? drive.near : null) ?? (tight ? CLOSE_NEAR : siteNear);
		if (cam.near !== near) {
			cam.near = near;
			cam.updateProjectionMatrix();
		}
		if (tight !== wasTight) {
			wasTight = tight;
			shadowRange(tight || (!!built && built.radius <= CLOSE_RADIUS), tight);
			shadowKey = '';
			shadowReady = false;
			if (controls && built) {
				controls.minDistance = tight || built.radius <= CLOSE_RADIUS ? 0.18 : 6;
				// among a cast the camera may lie in the snow and look up at a face
				controls.maxPolarAngle = tight ? Math.PI * 0.94 : LEVEL;
			}
		}
		noteMotion(cam, controls?.target ?? focus);
		const moving = clock - lastMove < SETTLE;
		if (tween && controls) {
			tween.t = Math.min(1, tween.t + delta / tween.dur);
			const k = tween.t < 0.5 ? 4 * tween.t ** 3 : 1 - (-2 * tween.t + 2) ** 3 / 2;
			cam.position.lerpVectors(tween.from, tween.to, k);
			controls.target.lerpVectors(tween.fromT, tween.toT, k);
			cam.fov = THREE.MathUtils.lerp(tween.fromFov, tween.toFov, k);
			cam.updateProjectionMatrix();
			controls.update();
			if (tween.t >= 1) tween = null;
		}
		// a hall is a room: once the camera has arrived, it stays inside the walls and under the ceiling
		const room = !drive?.on && !tween && controls ? built?.bounds?.() : null;
		if (room && controls) {
			const p = cam.position;
			const t = controls.target;
			const clamp = THREE.MathUtils.clamp;
			p.set(clamp(p.x, room.min[0], room.max[0]), clamp(p.y, room.min[1], room.max[1]), clamp(p.z, room.min[2], room.max[2]));
			t.set(clamp(t.x, room.min[0], room.max[0]), clamp(t.y, 0, room.max[1]), clamp(t.z, room.min[2], room.max[2]));
		}

		// the lens slides so the scene centres in the part of the canvas the floating panels leave free
		const wantX = drive?.on ? 0 : Math.min(0.35, Math.max(0, (inset?.right ?? 0) / 2));
		const wantY = drive?.on ? 0 : Math.min(0.3, Math.max(0, (inset?.bottom ?? 0) / 2));
		// and draws back a little, so a view framed for the whole canvas still fits beside the panel; a framed exhibit is sized for the free part already
		const wantZ = drive?.on || selected ? 1 : 1 - Math.max(wantX, wantY * 0.6);
		if (lens.x !== wantX || lens.y !== wantY || lens.z !== wantZ) {
			const k = Math.min(1, delta * 4.2);
			lens.x += (wantX - lens.x) * k;
			lens.y += (wantY - lens.y) * k;
			lens.z += (wantZ - lens.z) * k;
			if (Math.abs(wantX - lens.x) < 1e-4) lens.x = wantX;
			if (Math.abs(wantY - lens.y) < 1e-4) lens.y = wantY;
			if (Math.abs(wantZ - lens.z) < 1e-4) lens.z = wantZ;
			cam.zoom = lens.z;
			applyLens(cam);
			lastMove = clock;
		}

		// the sky's own clouds drift, faster in the wind
		sky.material.uniforms.time.value += delta * (layers.wind ? 2.5 : 0.6);
		if (envDirty && clock - envAt > ENV_EVERY) paintEnv();

		if (!built) return;
		const wasRising = built.rising;
		if (drive?.rise != null) built.riseTo(drive.rise);
		built.tick(clock, delta);
		built.view?.(cam.position, detail);
		fight?.tick(clock, delta);
		if (troupe) {
			if (drive?.act) troupe.act(drive.act.id, drive.act.k, drive.act.t);
			troupe.tick?.(clock, delta, cam.position);
		}
		if (controls) focus.copy(controls.target);
		else focus.set(built.center[0], 0, built.center[1]);
		atmosphere.update(clock, delta, focus, cam.position);

		// shadows fade back in once the site stands (the shadow pass does not see the rise)
		if (built.rising) return;
		if (wasRising) {
			shadowKey = '';
			shadowReady = false;
		}
		if (sunLight.shadow.intensity < 1) sunLight.shadow.intensity = Math.min(1, sunLight.shadow.intensity + delta * 1.5);
		// a gallery whose stands are gliding or whose picked piece is turning redraws its small shadow map every frame
		const live = !!built.live || !!troupe;
		// redrawing the shadow map costs a frame or more; keep the last one until the camera and sun hold still
		if (shadowReady && !live && (moving || clock - lastLight < LIGHT_SETTLE)) return;

		const minReach = built.radius <= CLOSE_RADIUS ? 2.4 : wasTight ? 4 : Math.min(70, Math.max(8, built.radius * 0.55));
		const reach = wasTight
			? THREE.MathUtils.clamp(cam.position.distanceTo(focus) * 0.9 + 2.5, minReach, 30)
			: THREE.MathUtils.clamp(cam.position.distanceTo(focus) * 0.75, minReach, Math.max(minReach, built.radius));
		const key = `${built.root.uuid}|${Math.round(focus.x / (reach * 0.08))}|${Math.round(focus.z / (reach * 0.08))}|${Math.round(Math.log(reach) * 12)}`;
		if (live) sunLight.shadow.needsUpdate = true;
		if (key === shadowKey) return;
		shadowKey = key;
		shadowReady = true;
		sunLight.shadow.needsUpdate = true;
		const sc = sunLight.shadow.camera;
		sc.left = -reach;
		sc.right = reach;
		sc.top = reach;
		sc.bottom = -reach;
		sc.updateProjectionMatrix();
		sunLight.position.copy(focus).addScaledVector(sunDir, sunReach);
		sunLight.target.position.copy(focus);
		sunLight.target.updateMatrixWorld();
	});

	/* ---------------------------------------------------------- stills */

	function capture(width = 2400, opts?: { plate?: boolean }): string | null {
		if (!post) return null;
		const cam = camera.current as THREE.PerspectiveCamera;
		const prev = renderer.getSize(new THREE.Vector2());
		const ratio = renderer.getPixelRatio();
		const aspect = cam.aspect;
		const w = Math.round(width);
		const h = Math.round(width / 2);
		const plate = !!opts?.plate;
		const grade = composeLook(lightAt(hour).preset.look, style);
		let troupeWas = true;
		let fightWas = true;
		if (plate && built) {
			// the empty set, at once: the crowd fades in over seconds, and a plate cannot wait
			built.setLife({ people: false, boats, snap: true });
			built.setLayers({ ...layers, myth: false }, true);
			if (troupe) {
				troupeWas = troupe.group.visible;
				troupe.group.visible = false;
			}
			if (fight) {
				fightWas = fight.group.visible;
				fight.group.visible = false;
			}
			post.setLook(composeLook(lightAt(hour).preset.look, 'plate'));
		}
		renderer.setPixelRatio(1);
		renderer.setSize(w, h, false);
		post.setSize(w, h, 1);
		cam.aspect = 2;
		// a still is the whole frame, centred, whatever panels float over the canvas
		cam.zoom = 1;
		if (lens.x || lens.y) cam.clearViewOffset();
		else cam.updateProjectionMatrix();
		post.camera = cam;
		post.render(0);
		const url = renderer.domElement.toDataURL('image/png');
		renderer.setPixelRatio(ratio);
		renderer.setSize(prev.x, prev.y, false);
		post.setSize(prev.x, prev.y, ratio);
		cam.aspect = aspect;
		cam.zoom = lens.z;
		applyLens(cam);
		if (plate && built) {
			built.setLife({ people, boats, snap: true });
			built.setLayers(layers, true);
			if (troupe) troupe.group.visible = troupeWas;
			if (fight) fight.group.visible = fightWas;
			post.setLook(grade);
		}
		// resizing emptied the canvas: draw the live view back at once, not a frame later
		post.render(0);
		return url;
	}

	$effect(() => {
		onapi?.({ capture });
	});

	// a view with labels of its own (the dress lineup) shows only those
	let shownLabels = $derived.by(() => {
		if (!built || !showLabels) return [];
		// by the year asked for: the site itself hears of a new year only after this has been read
		const list = built.labels.filter((l) => !l.era || eraActive(l.era, year));
		const own = list.filter((l) => l.view === view);
		return own.length ? own : list.filter((l) => !l.view);
	});
</script>

<T.PerspectiveCamera makeDefault position={[-760, 250, 470]} fov={38} near={2} far={80000}>
	<OrbitControls
		bind:ref={controls}
		enableDamping
		dampingFactor={0.24}
		maxPolarAngle={LEVEL}
		minDistance={6}
		maxDistance={9000}
		rotateSpeed={0.9}
		panSpeed={1.15}
		zoomSpeed={1.1}
		screenSpacePanning
	/>
</T.PerspectiveCamera>

{#each shownLabels as l (l.id)}
	<HTML position={l.at} center pointerEvents="auto" zIndexRange={[20, 0]}>
		<button
			type="button"
			class="tag"
			title="{l.en} — zoom in"
			onpointerdown={(e) => e.stopPropagation()}
			onclick={(e) => {
				e.stopPropagation();
				focusLabel(l);
			}}
		>
			<b>{l.ko}</b>
			<span>{l.en}</span>
		</button>
	</HTML>
{/each}

<style lang="scss">
	.tag {
		display: flex;
		align-items: baseline;
		gap: 0.32rem;
		white-space: nowrap;
		padding: 0.2rem 0.6rem;
		border: 0;
		border-radius: 999px;
		font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Stele Text', 'Apple SD Gothic Neo', 'Helvetica Neue', system-ui, sans-serif;
		font-size: 0.68rem;
		letter-spacing: -0.005em;
		line-height: 1.2;
		color: rgb(20 20 24 / 0.86);
		background: rgb(255 255 255 / 0.52);
		backdrop-filter: blur(16px) saturate(1.8);
		-webkit-backdrop-filter: blur(16px) saturate(1.8);
		box-shadow: inset 0 0 0 0.5px rgb(255 255 255 / 0.55), 0 2px 10px rgb(0 0 0 / 0.12);
		transform: translateY(-50%);
		cursor: pointer;
		&:hover {
			background: rgb(255 255 255 / 0.72);
		}
		&:focus-visible {
			outline: 2px solid rgb(40 90 200 / 0.55);
			outline-offset: 2px;
		}
		& b {
			color: rgb(20 20 24 / 0.9);
			font-weight: 600;
			font-size: 0.74rem;
		}
		& span {
			color: rgb(20 20 24 / 0.7);
		}
	}
</style>
