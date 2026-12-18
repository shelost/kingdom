import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildMoon } from '../stage/build/moon';
import { prepareGround } from '../stage/build/groundPool';
import { withGrids } from '../stage/build/terrain';
import { DEFAULT_LAYERS, LIGHT_MARKS, eraActive, type Label, type LightMix, type SiteBuild } from '../stage/build/types';
import type { Npc, Palace, Spot, Line } from './palace';
import { makeActor, type Actor } from '../games/cast/actor';
import { startsMuted } from '../games/core/mute';
import { makeBody, stepBody, stepBall, over, WALK, type Body, type Solid } from './physics';
import { SURVEY } from './land';
import { BASIS, RELICS, type Basis, type RelicInfo } from './relics';
import { createGlRenderer, releaseGlRenderer } from '$lib/three/renderer';

/**
 * The walk itself: a third-person camera behind Kim Yushin, a fixed-step simulation, and the
 * handful of verbs a man at court has: walk, run, jump, open a door, speak, look closely, kick a ball.
 * The camera comes close enough to read a face and pulls back until the whole grounds lie below, and
 * the map sets the walker down anywhere at once. The mouse pointer is never taken away: a drag looks.
 *
 * The world walked is the stage's own Moon Palace site, built to be walked: the same ground, the same
 * halls, temples, wards and bridges the 3D page shows from above, in whichever year is chosen.
 */

export type Quality = 'low' | 'medium' | 'high';

export type Prompt = { key: string; en: string; ko: string };

export type Hud = {
	ready: boolean;
	prompt: Prompt | null;
	card: RelicInfo | null;
	talk: { en: string; ko: string; role: Line; line: Line } | null;
	found: string[];
	total: number;
	met: number;
	people: number;
	place: Line;
	hour: number;
	/** The year the grounds are showing. */
	year: number;
	evidence: boolean;
	fps: number;
};

/** A named place the walker can be set down at. */
export type Place = { id: string; en: string; ko: string; x: number; z: number; basis: Basis };

/** What a painted map shows: the world point at its centre, and the metres across and down. */
export type MapFrame = { cx: number; cz: number; w: number; d: number };

export type Game = {
	setHour(h: number): void;
	/** Show the grounds in another year: halls rise and sink, the pond fills, the people of 651 come and go. */
	setYear(year: number): void;
	setEvidence(on: boolean): void;
	setQuality(q: Quality): void;
	close(): void;
	/** Buttons for touch screens. */
	press(what: 'jump' | 'use' | 'kick'): void;
	stick(x: number, y: number): void;
	look(dx: number, dy: number): void;
	/** Pull the camera back (above 1) or bring it in (below 1): the wheel, a pinch, the buttons. */
	zoom(by: number): void;
	/** Stand still and leave the keys alone while a sheet (the map) is open. */
	still(on: boolean): void;
	/** The named places, for the map's pins and its list. */
	places(): Place[];
	/** Set the walker down at a named place, facing it. */
	travel(id: string): void;
	/** Set the walker down at a point of the grounds, or as near to it as there is room to stand. */
	jump(x: number, z: number): void;
	/** Paint the whole grounds on a canvas and say what it shows, so pins can be laid over it. */
	paintMap(canvas: HTMLCanvasElement): MapFrame;
	dispose(): void;
};

/** How near the camera comes and how far it goes, in metres: from a face to the whole of Wolseong below. */
const ZOOM = { min: 1.2, max: 600 };
/** How far off the walker is set down from a place that needs more room than most: the foot of a mound, not its top. */
const ARRIVE: Record<string, number> = {
	tumuli: 21,
	cheomseongdae: 10,
	namdang: 30,
	gangmu: 34,
	sungnye: 34,
	hwangnyongsa: 86,
	'hwangnyong-pagoda': 26,
	bunhwangsa: 16,
	donggung: 60,
	imhae: 18,
	'hwarang-yard': 40,
	'ghost-bridge': 30,
	'east-market': 41,
	sisa: 15,
	dongsijeon: 19
};
/** Past this the camera stops minding walls and starts to climb instead. */
const FAR = 14;
/** The sun's shadow box, half its side in metres, and the camera distance each wider one starts at. */
const SHADOW = [75, 150, 300, 560];
const SHADOW_AT = [70, 180, 420];

class WalkAO extends GTAOPass {
	/** Three's pass hides only points and lines; grass, foliage cards, water and flames must sit out the normal pass too. */
	_overrideVisibility(): void {
		const cache = (this as unknown as { _visibilityCache: THREE.Object3D[] })._visibilityCache;
		this.scene.traverseVisible((o) => {
			const any = o as THREE.Mesh & THREE.Points & THREE.Line;
			const mat = any.material as THREE.Material | undefined;
			if (any.isPoints || any.isLine || (mat && !Array.isArray(mat) && (mat.transparent || mat.alphaTest > 0 || (mat as THREE.ShaderMaterial).isShaderMaterial || (mat as THREE.MeshBasicMaterial).isMeshBasicMaterial))) cache.push(o);
		});
		for (const o of cache) o.visible = false;
	}
}

/** `reach` scales how far off the site keeps its full detail: trees, houses and the ground's own mesh. */
const QUALITY: Record<Quality, { dpr: number; shadow: number; ao: boolean; grass: number; reach: number }> = {
	low: { dpr: 1, shadow: 2048, ao: false, grass: 0.35, reach: 0.55 },
	medium: { dpr: 1.5, shadow: 4096, ao: true, grass: 0.7, reach: 1 },
	high: { dpr: 2, shadow: 4096, ao: true, grass: 1, reach: 1.8 }
};

/** The hour as the stage's lights know it: a blend of two of its four presets. */
function mixAt(hour: number): LightMix {
	const h = ((hour % 24) + 24) % 24;
	let i = 0;
	while (i < LIGHT_MARKS.length - 2 && h > LIGHT_MARKS[i + 1].h) i++;
	const a = LIGHT_MARKS[i];
	const b = LIGHT_MARKS[i + 1];
	return { a: a.id, b: b.id, t: Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h || 1))) };
}

export async function startGame(canvas: HTMLCanvasElement, map: HTMLCanvasElement, labelsEl: HTMLElement, onHud: (h: Hud) => void, start: { year?: number } = {}): Promise<Game> {
	// the Moon Palace as the stage builds it, with everything on it solid to a walker. Its ground is
	// sampled off the main thread; if the workers are slow the builder samples it itself
	const build = { year: start.year ?? 651, light: 'day' as const, walk: true };
	const wait = new Promise<null>((r) => setTimeout(() => r(null), 8000));
	const grids = await Promise.race([prepareGround('moon', build), wait]);
	const site: SiteBuild = grids ? withGrids(grids, () => buildMoon(build)) : buildMoon(build);
	if (!site.walk) throw new Error('The Moon Palace was built without its grounds');
	const palace: Palace = site.walk;
	const B = palace.land.bounds;

	const renderer = createGlRenderer(canvas, { alpha: false });
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFShadowMap;

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(58, 1, 0.12, 40000);
	scene.add(camera);

	scene.add(site.root);
	site.setLayers({ ...DEFAULT_LAYERS, mist: false });
	site.setLife({ people: true, boats: true });
	site.riseTo(1);

	/* ---------------------------------------------------------- sky and light */

	// a painted sky: zenith to horizon, a sun, drifting cloud, stars after dark
	const skyU = {
		uTop: { value: new THREE.Color() },
		uHorizon: { value: new THREE.Color() },
		uSunDir: { value: new THREE.Vector3(0, 1, 0) },
		uSunCol: { value: new THREE.Color() },
		uCloud: { value: new THREE.Color() },
		uNight: { value: 0 },
		uTime: { value: 0 }
	};
	const skyMat = new THREE.ShaderMaterial({
		side: THREE.BackSide,
		depthWrite: false,
		fog: false,
		uniforms: skyU,
		vertexShader: /* glsl */ `
			varying vec3 vDir;
			void main() {
				vDir = normalize(position);
				vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
				gl_Position = p.xyww;
			}
		`,
		fragmentShader: /* glsl */ `
			uniform vec3 uTop, uHorizon, uSunDir, uSunCol, uCloud;
			uniform float uNight, uTime;
			varying vec3 vDir;
			float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
			float noise(vec2 p) {
				vec2 i = floor(p), f = fract(p);
				f = f * f * (3.0 - 2.0 * f);
				return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
			}
			float fbm(vec2 p) {
				float v = 0.0, a = 0.5;
				for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
				return v;
			}
			void main() {
				vec3 d = normalize(vDir);
				float up = max(d.y, 0.0);
				vec3 col = mix(uHorizon, uTop, pow(up, 0.42));
				float s = max(dot(d, uSunDir), 0.0);
				col += uSunCol * (pow(s, 900.0) * 6.0 + pow(s, 24.0) * 0.22 + pow(s, 4.0) * 0.08) * (1.0 - uNight);
				// cloud on a flat ceiling, thinning toward the horizon
				vec2 uv = d.xz / (d.y + 0.12) * 1.3 + vec2(uTime * 0.004, uTime * 0.0015);
				float c = smoothstep(0.52, 0.82, fbm(uv) + 0.12 * fbm(uv * 3.1));
				c *= smoothstep(0.0, 0.16, d.y);
				vec3 cloud = uCloud * (0.82 + 0.3 * pow(s, 3.0));
				col = mix(col, cloud, c * 0.85);
				// stars
				vec2 g = floor(d.xz / (abs(d.y) + 0.4) * 150.0);
				float st = step(0.9965, hash(g)) * uNight * smoothstep(0.02, 0.3, d.y) * (1.0 - c);
				col += vec3(st) * (0.6 + 0.6 * hash(g + 3.0));
				if (d.y < 0.0) col = mix(uHorizon, uHorizon * 0.6, min(1.0, -d.y * 4.0));
				gl_FragColor = vec4(col, 1.0);
			}
		`
	});
	const skyGeo = new THREE.SphereGeometry(1, 32, 20);
	const sky = new THREE.Mesh(skyGeo, skyMat);
	sky.scale.setScalar(20000);
	sky.frustumCulled = false;
	sky.renderOrder = -10;
	scene.add(sky);
	const sun = new THREE.DirectionalLight('#fff1dc', 3);
	sun.castShadow = true;
	sun.shadow.bias = -0.0004;
	sun.shadow.normalBias = 0.04;
	const sc = sun.shadow.camera;
	sc.left = sc.bottom = -75;
	sc.right = sc.top = 75;
	sc.near = 1;
	sc.far = 600;
	scene.add(sun, sun.target);
	const hemi = new THREE.HemisphereLight('#cfe0ff', '#5b5140', 0.9);
	scene.add(hemi);
	scene.fog = new THREE.Fog('#cfd9e2', 220, 9000);
	const pmrem = new THREE.PMREMGenerator(renderer);
	let envTarget: THREE.WebGLRenderTarget | null = null;
	const lampLights: THREE.PointLight[] = [];
	for (let i = 0; i < 5; i++) {
		const l = new THREE.PointLight('#ffb468', 0, 13, 1.6);
		scene.add(l);
		lampLights.push(l);
	}
	const sunDir = new THREE.Vector3();
	const sunCol = new THREE.Color();
	const ambCol = new THREE.Color();
	let hour = 10.5;
	let dark = 0;
	let fogNear = 220;
	/** In development: what the last frame drew, over every pass. */
	const drawn = { calls: 0, tris: 0 };
	if (import.meta.env.DEV) renderer.info.autoReset = false;

	const applyHour = () => {
		// a late-winter sun over Gyeongju: up at seven, down at six, never very high
		const day = (hour - 7) / 11;
		const up = day > 0 && day < 1;
		const elev = up ? Math.sin(day * Math.PI) * 0.72 : -0.25;
		const azim = Math.PI * (0.62 - (up ? day : 0.5) * 1.24);
		const night = !up;
		dark = up ? Math.max(0, 1 - elev / 0.22) : 1;
		const e = night ? 0.6 : Math.max(0.035, elev);
		sunDir.set(Math.sin(azim) * Math.cos(e), Math.sin(e), Math.cos(azim) * Math.cos(e)).normalize();
		const warm = Math.min(1, dark * 1.2);
		sunCol.set('#fff3e2').lerp(new THREE.Color('#ff9a55'), warm);
		if (night) sunCol.set('#8fa6d8');
		sun.color.copy(sunCol);
		sun.intensity = night ? 1.1 : 3.4 * (1 - dark * 0.55);
		hemi.color.set(night ? '#27324f' : '#cfe0ff').lerp(new THREE.Color('#f0c8a8'), night ? 0 : warm * 0.6);
		hemi.groundColor.set(night ? '#14161c' : '#5b5140');
		hemi.intensity = night ? 1.0 : 1.0 - dark * 0.35;
		(scene.fog as THREE.Fog).color.set(night ? '#101622' : '#cfd9e2').lerp(new THREE.Color('#e3b48c'), night ? 0 : warm * 0.7);
		fogNear = night ? 60 : 220;
		(scene.fog as THREE.Fog).near = fogNear;
		renderer.toneMappingExposure = night ? 0.62 : 0.55 + dark * 0.1;
		ambCol.copy(hemi.color).multiplyScalar(hemi.intensity * 0.3);
		sunCol.multiplyScalar(sun.intensity * 0.15);
		skyU.uSunDir.value.copy(sunDir);
		skyU.uNight.value = night ? 1 : 0;
		skyU.uTop.value.set(night ? '#070b18' : '#2f6fd0').lerp(new THREE.Color('#5a6fb0'), night ? 0 : warm * 0.5).multiplyScalar(night ? 1 : 1.5);
		skyU.uHorizon.value.set(night ? '#162036' : '#bcd8f2').lerp(new THREE.Color('#ffb27a'), night ? 0 : warm * 0.8).multiplyScalar(night ? 1 : 1.5);
		skyU.uSunCol.value.set('#fff2d8').lerp(new THREE.Color('#ff9a4a'), warm);
		skyU.uCloud.value.set(night ? '#2a3350' : '#ffffff').lerp(new THREE.Color('#ffc9a0'), night ? 0 : warm * 0.7).multiplyScalar(night ? 1 : 1.7);
		(scene.fog as THREE.Fog).color.copy(skyU.uHorizon.value).multiplyScalar(night ? 0.8 : 0.72);
		envTarget?.dispose();
		const envScene = new THREE.Scene();
		const dome = new THREE.Mesh(skyGeo, skyMat);
		dome.scale.setScalar(100);
		envScene.add(dome);
		envTarget = pmrem.fromScene(envScene, 0.03);
		scene.environment = envTarget.texture;
		scene.environmentIntensity = night ? 0.5 : 0.45;
		// the site's own lamps, window glow and water take the hour from the same clock
		site.setEnv(envTarget.texture);
		site.setLight(mixAt(hour));
		palace.setNight(dark);
		palace.setGrassLight(sunCol, ambCol);
	};

	/* ---------------------------------------------------------- the player */

	// Kim Yushin as the hall of dress has him: blue lamellar, the headband, the Treasure Sword at his hip
	const hero: Actor = makeActor('yushin', { weapon: 'hip' });
	scene.add(hero.root);
	// far out a man is a speck, so a pin stands over him: the same size on any screen
	const pinArt = document.createElement('canvas');
	pinArt.width = 64;
	pinArt.height = 80;
	{
		const g = pinArt.getContext('2d')!;
		g.beginPath();
		g.moveTo(32, 77);
		g.bezierCurveTo(6, 44, 5, 30, 5, 28);
		g.arc(32, 28, 27, Math.PI, 0);
		g.bezierCurveTo(59, 30, 58, 44, 32, 77);
		g.closePath();
		g.fillStyle = '#ff5fa2';
		g.fill();
		g.lineWidth = 4;
		g.strokeStyle = '#ffffff';
		g.stroke();
		g.beginPath();
		g.arc(32, 28, 10, 0, 7);
		g.fillStyle = '#ffffff';
		g.fill();
	}
	const pinTex = new THREE.CanvasTexture(pinArt);
	pinTex.colorSpace = THREE.SRGBColorSpace;
	const pinMat = new THREE.SpriteMaterial({ map: pinTex, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, fog: false, toneMapped: false });
	const pin = new THREE.Sprite(pinMat);
	pin.center.set(0.5, 0);
	pin.scale.set(0.04, 0.05, 1);
	pin.renderOrder = 50;
	pin.visible = false;
	scene.add(pin);
	const body: Body = makeBody(palace.start.x, palace.land.height(palace.start.x, palace.start.z) + 0.1, palace.start.z);
	let facing = palace.start.yaw;
	let camYaw = palace.start.yaw + Math.PI;
	let camPitch = 0.22;
	let camDist = 4.6;
	let camNow = 4.6;
	let shadowLevel = 0;
	/** The lowest the camera may sit at a distance: level close in, a bird's view far out. */
	const lowest = (dist: number) => (dist <= FAR ? -0.5 : Math.min(1.12, -0.5 + Math.log(dist / FAR) * 0.7));
	const setShadow = (level: number) => {
		shadowLevel = level;
		const half = SHADOW[level];
		sc.left = sc.bottom = -half;
		sc.right = sc.top = half;
		sc.far = 600 + (half - 75) * 3;
		sc.updateProjectionMatrix();
		// the same slack in metres whatever the box: bias is a share of the depth range, and texels grow with the box
		sun.shadow.bias = (-0.0004 * 599) / (sc.far - sc.near);
		sun.shadow.normalBias = 0.04 * (half / 75);
	};
	const camTarget = new THREE.Vector3(body.x, body.y + 1.5, body.z);
	let kick = 0;
	let bow = 0;
	let landed = 0;

	/* ---------------------------------------------------------- input */

	const keys = new Set<string>();
	let jumpQueued = false;
	let useQueued = false;
	let kickQueued = false;
	const stick = { x: 0, y: 0 };
	let dragging = false;
	let held = false;
	const hud: Hud = { ready: true, prompt: null, card: null, talk: null, found: [], total: Object.keys(RELICS).length, met: 0, people: 0, place: { en: 'Wolseong', ko: '월성' }, hour, year: site.year, evidence: false, fps: 60 };
	const met = new Set<string>();
	const named = new Set(palace.npcs.filter((n) => !n.path && !/^(rank|guard|hwarang)/.test(n.id)).map((n) => n.id));
	hud.people = named.size;
	let talking: { npc: Npc; i: number } | null = null;
	let dirty = true;
	const push = () => {
		dirty = false;
		onHud({ ...hud, found: [...hud.found] });
	};

	const onKey = (e: KeyboardEvent) => {
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		// by the key's place on the board, not the letter it types, so W A S D walk in the Hangul layout too
		const c = e.code;
		const k = c.startsWith('Key') ? c.slice(3).toLowerCase() : c.startsWith('Arrow') ? c.toLowerCase() : c === 'Space' ? ' ' : c === 'Enter' || c === 'NumpadEnter' ? 'enter' : c === 'Escape' ? 'escape' : c.startsWith('Shift') ? 'shift' : c === 'Minus' || c === 'NumpadSubtract' ? '-' : c === 'Equal' || c === 'NumpadAdd' ? '=' : e.key.toLowerCase();
		if (e.type === 'keydown') {
			if (['w', 'a', 's', 'd', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
			if (e.repeat) return;
			keys.add(k);
			if (k === ' ') jumpQueued = true;
			if (k === 'e' || k === 'enter') useQueued = true;
			if (k === 'f') kickQueued = true;
			if (k === 'v') api.setEvidence(!hud.evidence);
			if (k === '-') api.zoom(1.35);
			if (k === '=') api.zoom(1 / 1.35);
			if (k === 'escape') api.close();
		} else keys.delete(k);
	};
	// the pointer stays on screen and stays the reader's: holding the button and dragging looks around
	const onMove = (e: MouseEvent) => {
		if (dragging) api.look(e.movementX, e.movementY);
	};
	const onDown = (e: MouseEvent) => {
		if (e.button === 0) dragging = true;
	};
	const onUp = () => (dragging = false);
	const onWheel = (e: WheelEvent) => {
		e.preventDefault();
		// a mouse notch is about a hundred and a trackpad sends many small ones: both come out even
		const px = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
		api.zoom(Math.exp(Math.max(-300, Math.min(300, px)) * 0.0026));
	};
	const onBlur = () => {
		keys.clear();
		dragging = false;
	};
	window.addEventListener('keydown', onKey);
	window.addEventListener('keyup', onKey);
	window.addEventListener('mousemove', onMove);
	window.addEventListener('mouseup', onUp);
	window.addEventListener('blur', onBlur);
	canvas.addEventListener('mousedown', onDown);
	canvas.addEventListener('wheel', onWheel, { passive: false });

	/* ---------------------------------------------------------- sound */

	let audio: AudioContext | null = null;
	// the walk has no speaker of its own: on the dev server, where sessions test it in panes of their
	// own, it is silent unless the address asks for sound (`?sound=1`); players always hear it
	const quiet = import.meta.env.DEV && startsMuted();
	const sound = (freq: number, len: number, gain: number, type: OscillatorType | 'noise' = 'sine') => {
		if (quiet) return;
		try {
			audio ??= new AudioContext();
			if (audio.state === 'suspended') return;
			const t = audio.currentTime;
			const g = audio.createGain();
			g.gain.setValueAtTime(gain, t);
			g.gain.exponentialRampToValueAtTime(0.0001, t + len);
			g.connect(audio.destination);
			if (type === 'noise') {
				const buf = audio.createBuffer(1, Math.ceil(audio.sampleRate * len), audio.sampleRate);
				const d = buf.getChannelData(0);
				for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
				const src = audio.createBufferSource();
				src.buffer = buf;
				const f = audio.createBiquadFilter();
				f.type = 'lowpass';
				f.frequency.value = freq;
				src.connect(f).connect(g);
				src.start(t);
			} else {
				const o = audio.createOscillator();
				o.type = type;
				o.frequency.value = freq;
				o.connect(g);
				o.start(t);
				o.stop(t + len);
			}
		} catch {
			/* no audio device */
		}
	};
	const wake = () => audio?.resume?.();
	canvas.addEventListener('pointerdown', () => {
		audio ??= new AudioContext();
		wake();
	});

	/* ---------------------------------------------------------- post */

	let quality: Quality = 'medium';
	const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
	const composer = new EffectComposer(renderer, target);
	const ao = new WalkAO(scene, camera, 4, 4);
	ao.updateGtaoMaterial({ radius: 0.7, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
	ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1, rings: 2, samples: 12 });
	ao.blendIntensity = 0.9;
	const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.28, 0.5, 0.92);
	composer.addPass(new RenderPass(scene, camera));
	composer.addPass(ao);
	composer.addPass(new OutputPass());
	composer.addPass(bloom);

	const resize = () => {
		const w = canvas.clientWidth || 1;
		const h = canvas.clientHeight || 1;
		const q = QUALITY[quality];
		const dpr = Math.min(window.devicePixelRatio || 1, q.dpr);
		renderer.setPixelRatio(dpr);
		renderer.setSize(w, h, false);
		composer.setPixelRatio(dpr);
		composer.setSize(w, h);
		ao.setSize(Math.ceil((w * dpr) / 2), Math.ceil((h * dpr) / 2));
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
	};
	const applyQuality = () => {
		const q = QUALITY[quality];
		ao.enabled = q.ao;
		if (sun.shadow.mapSize.x !== q.shadow) {
			sun.shadow.mapSize.set(q.shadow, q.shadow);
			sun.shadow.map?.dispose();
			sun.shadow.map = null;
		}
		(palace.grass.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.round(palace.grass.count * q.grass);
		resize();
	};
	const ro = new ResizeObserver(resize);
	ro.observe(canvas);

	/* ---------------------------------------------------------- evidence labels */

	// every place the site knows, the palace's own and the country's round it; the lineup of dress keeps its names for the stage
	const marks: Label[] = site.labels.filter((l) => !l.view);
	const here = (l: Label) => !l.era || eraActive(l.era, site.year);
	const labelEls = marks.map((lm) => {
		const el = document.createElement('div');
		el.className = 'walk-label';
		el.style.setProperty('--c', BASIS[lm.status].color);
		el.innerHTML = `<b><span class="en"></span><span class="ko"></span></b><i><span class="en"></span><span class="ko"></span></i><p><span class="en"></span><span class="ko"></span></p>`;
		const [t, b, n] = [el.children[0], el.children[1], el.children[2]];
		t.children[0].textContent = lm.en;
		t.children[1].textContent = lm.ko;
		b.children[0].textContent = BASIS[lm.status].en;
		b.children[1].textContent = BASIS[lm.status].ko;
		n.children[0].textContent = lm.note ?? '';
		n.children[1].textContent = lm.noteKo ?? lm.note ?? '';
		labelsEl.appendChild(el);
		return el;
	});
	const proj = new THREE.Vector3();

	/* ---------------------------------------------------------- the map */

	const mapCtx = map.getContext('2d')!;
	const poly = (g: CanvasRenderingContext2D, pts: [number, number][], close = true) => {
		g.beginPath();
		pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)));
		if (close) g.closePath();
	};
	/**
	 * The grounds in plan, drawn in world metres with north up: water, the rampart, the buildings,
	 * people and finds. `px` is how many metres one pixel covers; `flat` paints the water and the
	 * hill as plain colour (the round map), where the sheet has the shaded land under it instead.
	 */
	const paintPlan = (g: CanvasRenderingContext2D, px: number, flat: boolean, cx = 0, cz = 0, reach = Infinity) => {
		g.lineJoin = 'round';
		if (flat) {
			poly(g, SURVEY.namcheon, false);
			g.strokeStyle = '#4f8a94';
			g.lineWidth = 44;
			g.stroke();
			g.fillStyle = '#4f8a94';
			// the pit moats until 680; the stone moat and the pond after
			for (const m of site.year < 680 ? SURVEY.moats : [SURVEY.stoneMoat, SURVEY.wolji.outer]) {
				poly(g, m);
				g.fill();
			}
			poly(g, SURVEY.crest);
			g.fillStyle = '#5d7a45';
			g.fill();
		}
		poly(g, SURVEY.crest);
		g.strokeStyle = flat ? '#a7c07a' : 'rgba(232,240,200,0.75)';
		g.lineWidth = flat ? 5 : px * 1.6;
		g.stroke();
		for (const p of palace.plan) {
			if (p.gone || Math.abs(p.x - cx) > reach + p.w || Math.abs(p.z - cz) > reach + p.d) continue;
			g.save();
			g.translate(p.x, p.z);
			g.rotate(-p.yaw);
			g.fillStyle = p.hall ? '#3a3f44' : '#c8b88f';
			g.fillRect(-p.w / 2, -p.d / 2, p.w, p.d);
			g.restore();
		}
		for (const s of palace.spots) {
			if (s.gone || s.kind === 'door') continue;
			const done = s.kind === 'relic' ? hud.found.includes(s.relic) : met.has(s.npc.id);
			g.fillStyle = s.kind === 'relic' ? (done ? '#8a8a8a' : '#ffd166') : s.npc.path ? '#d8e2ea' : done ? '#9fb7c9' : '#7fd3ff';
			g.beginPath();
			g.arc(s.x, s.z, s.kind === 'relic' ? Math.max(2.6, px * 2.4) : Math.max(2.2, px * 2), 0, 7);
			g.fill();
		}
	};
	/** The walker as an arrow, pointing the way he faces. */
	const paintWalker = (g: CanvasRenderingContext2D, x: number, y: number, k: number) => {
		g.save();
		g.translate(x, y);
		g.rotate(-facing + Math.PI);
		g.scale(k, k);
		g.fillStyle = '#ff5fa2';
		g.strokeStyle = '#fff';
		g.lineWidth = 1.5;
		g.beginPath();
		g.moveTo(0, -8);
		g.lineTo(5.5, 6);
		g.lineTo(0, 3);
		g.lineTo(-5.5, 6);
		g.closePath();
		g.fill();
		g.stroke();
		g.restore();
	};
	const drawMap = () => {
		const W = map.width;
		const H = map.height;
		const g = mapCtx;
		const span = 150;
		const sx = W / (span * 2);
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.clearRect(0, 0, W, H);
		g.save();
		g.beginPath();
		g.arc(W / 2, H / 2, W / 2 - 2, 0, Math.PI * 2);
		g.clip();
		// open country outside the walls, not a void
		g.fillStyle = 'rgba(58,74,48,0.92)';
		g.fillRect(0, 0, W, H);
		// north up, the walker in the middle
		g.translate(W / 2, H / 2);
		g.scale(sx, sx);
		g.translate(-body.x, -body.z);
		paintPlan(g, 1 / sx, true, body.x, body.z, span);
		g.restore();
		paintWalker(g, W / 2, H / 2, 1);
		g.strokeStyle = 'rgba(255,255,255,0.5)';
		g.lineWidth = 2;
		g.beginPath();
		g.arc(W / 2, H / 2, W / 2 - 2, 0, 7);
		g.stroke();
		g.fillStyle = '#fff';
		g.font = '600 11px system-ui';
		g.textAlign = 'center';
		g.fillText('N', W / 2, 14);
	};

	/** The lie of the land for the sheet, shaded once: light from the north-west, water where it stands. */
	let relief: HTMLCanvasElement | null = null;
	const paintRelief = (): HTMLCanvasElement => {
		const step = 5;
		const w = Math.round((B.maxX - B.minX) / step);
		const h = Math.round((B.maxZ - B.minZ) / step);
		const c = document.createElement('canvas');
		c.width = w;
		c.height = h;
		const g = c.getContext('2d')!;
		const img = g.createImageData(w, h);
		const hs = new Float32Array(w * h);
		let lo = Infinity;
		let hi = -Infinity;
		for (let j = 0; j < h; j++) {
			for (let i = 0; i < w; i++) {
				const y = palace.land.height(B.minX + (i + 0.5) * step, B.minZ + (j + 0.5) * step);
				hs[j * w + i] = y;
				lo = Math.min(lo, y);
				hi = Math.max(hi, y);
			}
		}
		const at = (i: number, j: number) => hs[Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, i))];
		for (let j = 0; j < h; j++) {
			for (let i = 0; i < w; i++) {
				const y = hs[j * w + i];
				const wet = palace.world.water(B.minX + (i + 0.5) * step, B.minZ + (j + 0.5) * step) > y + 0.05;
				// a slope that rises to the south-east faces the light
				const lit = Math.max(-1, Math.min(1, (at(i + 1, j + 1) - at(i - 1, j - 1)) * 0.16));
				const t = Math.min(1, (y - lo) / Math.max(1, hi - lo));
				const k = j * w * 4 + i * 4;
				if (wet) {
					img.data[k] = 58;
					img.data[k + 1] = 118;
					img.data[k + 2] = 132;
				} else {
					const sh = 1 + lit * 0.55;
					img.data[k] = Math.min(255, (74 + t * 92) * sh);
					img.data[k + 1] = Math.min(255, (98 + t * 62) * sh);
					img.data[k + 2] = Math.min(255, (62 + t * 44) * sh);
				}
				img.data[k + 3] = 255;
			}
		}
		g.putImageData(img, 0, 0);
		return c;
	};

	/* ---------------------------------------------------------- instant travel */

	const around: Solid[] = [];
	const inGrounds = (x: number, z: number): [number, number] => [Math.max(B.minX + 16, Math.min(B.maxX - 16, x)), Math.max(B.minZ + 16, Math.min(B.maxZ - 16, z))];
	/** Where a body set down at this point would stand, or null when a wall, a column or water has the spot. */
	const standAt = (x: number, z: number): number | null => {
		if (x < B.minX + 14 || x > B.maxX - 14 || z < B.minZ + 14 || z > B.maxZ - 14) return null;
		let y = palace.world.ground(x, z);
		// up onto whatever floor is here: a terrace or a hall's platform is wide and low; a wall or a column is no floor
		const near = [...palace.world.near(x, z, 1.5, around)];
		for (let pass = 0; pass < 3; pass++) {
			for (const s of near) {
				if (s.thin || s.y1 <= y || s.y0 > y + 0.2 || s.y1 > y + 2.6) continue;
				if ((s.kind === 'cyl' ? s.hx : Math.min(s.hx, s.hz)) >= 1.1 && over(s, x, z, -0.5)) y = s.y1;
			}
		}
		if (palace.world.water(x, z) > y + 0.2) return null;
		// room for the whole man, with a little air round him
		for (const up of [0.7, 1.1, 1.5, WALK.height + 0.2]) if (palace.world.blocked(x, y + up, z, WALK.radius + 0.25)) return null;
		return y;
	};
	/** The nearest place to stand to a point: rings widening from `from` metres out, the `toward` side first. */
	const freeSpot = (x: number, z: number, from = 0, toward = 0): { x: number; y: number; z: number } | null => {
		for (let r = from; r <= from + 80; r += r < 12 ? 1.5 : 4) {
			const n = r === 0 ? 1 : Math.max(8, Math.round(r * 2.2));
			for (let i = 0; i < n; i++) {
				// fan out from the wanted side, left and right by turns
				const a = toward + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI * 2) / n;
				const px = x + Math.sin(a) * r;
				const pz = z + Math.cos(a) * r;
				const y = standAt(px, pz);
				if (y !== null) return { x: px, y, z: pz };
			}
		}
		return null;
	};
	const setDown = (at: { x: number; y: number; z: number }, face: number | null) => {
		body.x = at.x;
		body.y = at.y + 0.02;
		body.z = at.z;
		body.vx = body.vy = body.vz = 0;
		body.grounded = false;
		body.air = 0;
		body.landed = 0;
		if (face !== null) {
			facing = face;
			camYaw = face + Math.PI;
		}
		// arrive looking at the place, not down on it from the sky
		if (camDist > 40) {
			camDist = 9;
			camPitch = 0.22;
		}
		camNow = Math.min(camNow, camDist);
		camTarget.set(body.x, body.y + 1.5, body.z);
		talking = null;
		hud.talk = null;
		hud.card = null;
		acc = 0;
		sound(520, 0.3, 0.04);
		sound(780, 0.45, 0.025);
		dirty = true;
	};

	/* ---------------------------------------------------------- per frame */

	const placeName = (): Line => {
		let best: Line = { en: 'Wolseong', ko: '월성' };
		let bd = 60;
		for (const lm of marks) {
			if (!here(lm)) continue;
			const d = Math.hypot(lm.at[0] - body.x, lm.at[2] - body.z);
			if (d < bd) {
				bd = d;
				best = { en: lm.en, ko: lm.ko };
			}
		}
		return best;
	};

	const nearest = (): Spot | null => {
		let best: Spot | null = null;
		let bd = Infinity;
		const fx = Math.sin(facing);
		const fz = Math.cos(facing);
		for (const s of palace.spots) {
			if (s.gone) continue;
			const dx = s.x - body.x;
			const dz = s.z - body.z;
			const d = Math.hypot(dx, dz);
			if (d > s.r || Math.abs(s.y - body.y) > 2.6) continue;
			const ahead = d < 0.6 ? 1 : (dx * fx + dz * fz) / d;
			const score = d - ahead * 0.8 + (s.kind === 'door' ? 0.5 : 0);
			if (score < bd) {
				bd = score;
				best = s;
			}
		}
		return best;
	};

	const use = (s: Spot) => {
		if (s.kind === 'door') {
			s.door.open = !s.door.open;
			sound(s.door.open ? 180 : 140, 0.35, 0.12, 'noise');
			sound(90, 0.3, 0.05, 'triangle');
		} else if (s.kind === 'relic') {
			hud.card = RELICS[s.relic];
			if (!hud.found.includes(s.relic)) {
				hud.found.push(s.relic);
				sound(880, 0.5, 0.05);
				sound(1320, 0.7, 0.03);
			}
		} else {
			const n = s.npc;
			if (talking?.npc === n) talking.i = (talking.i + 1) % n.lines.length;
			else {
				talking = { npc: n, i: 0 };
				bow = 0.001;
			}
			if (named.has(n.id)) met.add(n.id);
			hud.met = met.size;
			hud.talk = { en: n.en, ko: n.ko, role: n.role, line: n.lines[talking.i] };
			sound(320 + (n.id.length % 5) * 40, 0.12, 0.04, 'triangle');
		}
		dirty = true;
	};

	const timer = new THREE.Timer();
	let acc = 0;
	let time = 0;
	let raf = 0;
	let stepPhase = 0;
	let frames = 0;
	let fpsClock = 0;
	let mapClock = 0;
	const STEP = 1 / 120;
	const tmp = new THREE.Vector3();
	const camPos = new THREE.Vector3();
	const company = { x: body.x, z: body.z, speaking: null as Npc | null, bow: 0 };
	const nearLamp: number[] = lampLights.map(() => -1);
	const lampD: number[] = [];

	// a hidden tab is given no animation frames; `?tick=timer` runs the loop from a timer so a check can still watch
	const byTimer = new URLSearchParams(location.search).get('tick') === 'timer';
	const nextFrame = (cb: () => void): number => (byTimer ? window.setTimeout(cb, 16) : requestAnimationFrame(cb));
	const cancelFrame = (id: number) => (byTimer ? clearTimeout(id) : cancelAnimationFrame(id));
	// the Page Visibility hook zeroes the step while the tab is hidden, which would stop the `?tick=timer` check
	if (!byTimer) timer.connect(document);

	const frame = () => {
		raf = nextFrame(frame);
		timer.update();
		const dt = Math.min(0.05, timer.getDelta());
		time += dt;
		const busy = !!hud.card || held;

		// what the walker wants: the keys or the stick, turned to the camera
		let ix = stick.x;
		let iz = stick.y;
		if (!busy) {
			if (keys.has('w') || keys.has('arrowup')) iz -= 1;
			if (keys.has('s') || keys.has('arrowdown')) iz += 1;
			if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
			if (keys.has('d') || keys.has('arrowright')) ix += 1;
		}
		const mag = Math.min(1, Math.hypot(ix, iz));
		let wantX = 0;
		let wantZ = 0;
		if (mag > 0.05) {
			const a = Math.atan2(ix, iz) + camYaw;
			let sp = keys.has('shift') ? WALK.sprint : keys.has('c') || keys.has('control') ? WALK.walk : WALK.run;
			if (body.swimming) sp = 1.6;
			else if (body.wet > 0.25) sp *= 0.55;
			sp *= mag;
			wantX = Math.sin(a) * sp;
			wantZ = Math.cos(a) * sp;
			let df = a - facing;
			df = Math.atan2(Math.sin(df), Math.cos(df));
			facing += df * Math.min(1, dt * 11);
			if (talking && Math.hypot(body.x - talking.npc.x, body.z - talking.npc.z) > 4) {
				talking = null;
				hud.talk = null;
				dirty = true;
			}
		}

		acc += dt;
		let jumped = false;
		while (acc >= STEP) {
			acc -= STEP;
			if (stepBody(palace.world, body, wantX, wantZ, jumpQueued && !busy, STEP)) jumped = true;
			jumpQueued = false;
			const knock = stepBall(palace.world, palace.ball, STEP);
			if (knock > 2) sound(160 + knock * 12, 0.12, Math.min(0.2, knock * 0.02), 'noise');
		}
		jumpQueued = false;
		body.x = Math.max(B.minX + 12, Math.min(B.maxX - 12, body.x));
		body.z = Math.max(B.minZ + 12, Math.min(B.maxZ - 12, body.z));
		if (jumped) sound(240, 0.14, 0.05, 'noise');
		if (body.landed > 0) {
			landed = body.landed;
			sound(110, 0.16, Math.min(0.25, body.landed * 0.02), 'noise');
			body.landed = 0;
		}

		// the ball: running into it dribbles, F strikes it
		const ball = palace.ball;
		const bdx = ball.x - body.x;
		const bdz = ball.z - body.z;
		const bd = Math.hypot(bdx, bdz);
		const speed = Math.hypot(body.vx, body.vz);
		if (bd < 0.5 && Math.abs(ball.y - body.y) < 0.9 && speed > 0.6) {
			ball.vx = body.vx * 1.3 + (bdx / (bd || 1)) * 1.2;
			ball.vz = body.vz * 1.3 + (bdz / (bd || 1)) * 1.2;
			ball.vy = Math.max(ball.vy, 1.2 + speed * 0.12);
			ball.rest = false;
		}
		if (kickQueued && !busy) {
			kick = 0.001;
			if (bd < 1.5 && Math.abs(ball.y - body.y) < 1.6) {
				const fx = Math.sin(facing);
				const fz = Math.cos(facing);
				ball.vx = fx * (9 + speed) + body.vx * 0.3;
				ball.vz = fz * (9 + speed) + body.vz * 0.3;
				ball.vy = 5.2;
				ball.rest = false;
				sound(210, 0.14, 0.22, 'noise');
			}
		}
		kickQueued = false;
		if (kick > 0) kick = kick + dt * 2.6 >= 1 ? 0 : kick + dt * 2.6;
		if (bow > 0) bow = bow + dt * 0.9 >= 1 ? 0 : bow + dt * 0.9;
		palace.ballMesh.position.set(ball.x, ball.y, ball.z);
		palace.ballMesh.rotation.set(ball.spin * Math.sign(ball.vz || 1), 0, -ball.spin * Math.sign(ball.vx || 1) * 0.6);

		// footfalls
		if (body.grounded && speed > 0.8) {
			stepPhase += speed * dt * (speed > 4 ? 0.62 : 0.8);
			if (stepPhase > 1) {
				stepPhase -= 1;
				sound(body.wet > 0.05 ? 900 : 380 + Math.random() * 120, 0.07, body.wet > 0.05 ? 0.07 : 0.035, 'noise');
			}
		}

		// interaction
		const spot = busy ? null : nearest();
		let prompt: Prompt | null = null;
		if (spot) {
			if (spot.kind === 'door') prompt = { key: 'E', en: spot.door.open ? 'Close the door' : 'Open the door', ko: spot.door.open ? '문 닫기' : '문 열기' };
			else if (spot.kind === 'relic') prompt = { key: 'E', en: `Look: ${RELICS[spot.relic].en}`, ko: `살펴보기: ${RELICS[spot.relic].ko}` };
			else prompt = { key: 'E', en: talking?.npc === spot.npc ? 'Go on' : `Speak with ${spot.npc.en}`, ko: talking?.npc === spot.npc ? '계속 듣기' : `${spot.npc.ko}와 말하기` };
		} else if (bd < 1.5) prompt = { key: 'F', en: 'Kick the ball', ko: '공 차기' };
		if (prompt?.en !== hud.prompt?.en) {
			hud.prompt = prompt;
			dirty = true;
		}
		if (useQueued) {
			if (busy) api.close();
			else if (spot) use(spot);
		}
		useQueued = false;

		hero.root.position.set(body.x, body.y, body.z);
		hero.root.rotation.y = facing;
		hero.update(dt, { speed, air: body.grounded || body.swimming ? 0 : body.vy > 0 ? 1 : -1, swim: body.swimming, kick, bow, talk: false, land: landed });
		landed = 0;

		// camera: behind and above. Close in, a wall or a roof in the way pulls it nearer; past that it
		// climbs as it goes, until the whole grounds lie below like a map
		camTarget.lerp(tmp.set(body.x, body.y + 1.5, body.z), Math.min(1, dt * 14));
		const pitch = Math.max(camPitch, lowest(camNow));
		const cp = Math.cos(pitch);
		const dir = tmp.set(Math.sin(camYaw) * cp, Math.sin(pitch), Math.cos(camYaw) * cp);
		let free = camDist;
		if (camDist <= FAR) {
			for (let k = 1; k <= 24; k++) {
				const d = (camDist * k) / 24;
				if (palace.world.blocked(camTarget.x + dir.x * d, camTarget.y + dir.y * d, camTarget.z + dir.z * d, 0.22)) {
					free = Math.max(0.5, (camDist * (k - 1)) / 24);
					break;
				}
			}
		}
		// the eye snaps in from a wall and eases everywhere else
		camNow += (free - camNow) * Math.min(1, dt * (free < camNow && camDist <= FAR ? 30 : 5));
		camPos.copy(camTarget).addScaledVector(dir, camNow);
		const floor = palace.land.height(camPos.x, camPos.z) + 0.25;
		if (camPos.y < floor) camPos.y = floor;
		// out in the open air the eye still never rests inside a wall: it rises until it is clear
		if (camDist > FAR) for (let n = 0; n < 40 && palace.world.blocked(camPos.x, camPos.y, camPos.z, 0.35); n++) camPos.y += 0.5;
		camera.position.copy(camPos);
		camera.lookAt(camTarget);
		// far out the near plane moves away too, so the depth buffer holds the whole basin
		const nearPlane = Math.max(0.12, Math.min(4, camNow * 0.012));
		if (Math.abs(camera.near - nearPlane) > nearPlane * 0.15) {
			camera.near = nearPlane;
			camera.updateProjectionMatrix();
		}
		hero.root.visible = camNow > 0.9;
		const aloft = Math.max(0, Math.min(1, (camNow - 28) / 22));
		pin.visible = aloft > 0;
		pinMat.opacity = aloft;
		pin.position.set(body.x, body.y + 2.25, body.z);

		// the sun's shadow box follows the walker, snapped so its edge does not crawl; as the camera
		// pulls back the box widens to hold what is in view
		if (shadowLevel < SHADOW.length - 1 && camNow > SHADOW_AT[shadowLevel]) setShadow(shadowLevel + 1);
		else if (shadowLevel > 0 && camNow < SHADOW_AT[shadowLevel - 1] * 0.8) setShadow(shadowLevel - 1);
		const half = SHADOW[shadowLevel];
		const texel = (half * 2) / sun.shadow.mapSize.x;
		const sxp = Math.round(body.x / texel) * texel;
		const szp = Math.round(body.z / texel) * texel;
		sun.target.position.set(sxp, body.y, szp);
		sun.position.set(sxp, body.y, szp).addScaledVector(sunDir, 260 + (half - 75) * 1.5);
		sky.position.copy(camera.position);
		skyU.uTime.value = time;
		// haze is for the distance: as the eye pulls back the clear air goes with it, or the whole basin would wash out
		(scene.fog as THREE.Fog).near = fogNear + Math.max(0, camNow - 30) * 2.2;

		// the world's own life: the site's water, trees and crowd, then the palace's doors, people, banners and lawn
		site.tick(time, dt);
		site.view?.(camera.position, QUALITY[quality].reach);
		company.x = body.x;
		company.z = body.z;
		company.speaking = talking?.npc ?? null;
		company.bow = bow;
		palace.tick(time, dt, camera.position, company);
		for (const b of palace.bells) {
			if (Math.abs(b.swing) > 0.27 && Math.random() < dt * 3 && b.at.distanceToSquared(camTarget) < 900) sound(1700 + (b.phase % 1) * 900, 1.4, 0.012);
		}

		// lamps: the few real lights sit on the nearest flames, the palace's and the country's alike
		for (let i = 0; i < lampLights.length; i++) nearLamp[i] = -1;
		for (let k = 0; k < site.lamps.length; k++) {
			const q = site.lamps[k];
			const d = (q[0] - camTarget.x) ** 2 + (q[1] - camTarget.y) ** 2 + (q[2] - camTarget.z) ** 2;
			if (d > 55 * 55) continue;
			lampD[k] = d;
			// keep the nearest few, in order
			let slot = k;
			for (let i = 0; i < nearLamp.length && slot >= 0; i++) {
				if (nearLamp[i] < 0 || lampD[slot] < lampD[nearLamp[i]]) [nearLamp[i], slot] = [slot, nearLamp[i]];
			}
		}
		lampLights.forEach((l, i) => {
			const k = nearLamp[i];
			if (k < 0) {
				l.intensity = 0;
				return;
			}
			l.position.set(site.lamps[k][0], site.lamps[k][1], site.lamps[k][2]);
			l.intensity = (5 + dark * 30) * (0.9 + 0.1 * Math.sin(time * 9 + i * 2.3) + 0.05 * Math.sin(time * 23 + i));
		});

		// evidence labels over the landmarks
		if (hud.evidence) {
			const w = canvas.clientWidth;
			const h = canvas.clientHeight;
			marks.forEach((lm, i) => {
				const el = labelEls[i];
				if (!here(lm)) {
					el.style.display = 'none';
					return;
				}
				proj.set(lm.at[0], lm.at[1], lm.at[2]).project(camera);
				const dist = Math.hypot(lm.at[0] - camera.position.x, lm.at[2] - camera.position.z);
				if (proj.z > 1 || proj.z < -1 || Math.abs(proj.x) > 1.1 || Math.abs(proj.y) > 1.1) {
					el.style.display = 'none';
					return;
				}
				el.style.display = '';
				el.classList.toggle('near', dist < 70);
				el.style.transform = `translate(-50%, -100%) translate(${((proj.x + 1) / 2) * w}px, ${((1 - proj.y) / 2) * h}px)`;
			});
		}

		mapClock += dt;
		if (mapClock > 0.1) {
			mapClock = 0;
			drawMap();
			const pl = placeName();
			if (pl.en !== hud.place.en) {
				hud.place = pl;
				dirty = true;
			}
		}
		frames++;
		fpsClock += dt;
		if (fpsClock > 1) {
			const fps = Math.round(frames / fpsClock);
			frames = 0;
			fpsClock = 0;
			if (Math.abs(fps - hud.fps) > 4) {
				hud.fps = fps;
				dirty = true;
			}
		}
		if (dirty) push();

		if (import.meta.env.DEV) renderer.info.reset();
		composer.render(dt);
		if (import.meta.env.DEV) {
			drawn.calls = renderer.info.render.calls;
			drawn.tris = renderer.info.render.triangles;
		}
	};

	const api: Game = {
		setHour(h) {
			hour = h;
			hud.hour = h;
			applyHour();
			dirty = true;
		},
		setYear(y) {
			if (y === site.year) return;
			site.setYear(y);
			hud.year = y;
			relief = null;
			if (talking?.npc.gone) {
				talking = null;
				hud.talk = null;
			}
			// a hall may have risen where he stands, or the ground gone from under him: set him down beside it
			if (palace.world.blocked(body.x, body.y + 0.9, body.z, WALK.radius * 0.9)) {
				const at = freeSpot(body.x, body.z);
				if (at) setDown(at, null);
			}
			body.grounded = false;
			dirty = true;
		},
		setEvidence(on) {
			hud.evidence = on;
			labelsEl.style.display = on ? '' : 'none';
			dirty = true;
		},
		setQuality(q) {
			quality = q;
			applyQuality();
		},
		close() {
			hud.card = null;
			hud.talk = null;
			talking = null;
			dirty = true;
		},
		press(what) {
			wake();
			if (what === 'jump') jumpQueued = true;
			else if (what === 'use') useQueued = true;
			else kickQueued = true;
		},
		stick(x, y) {
			stick.x = x;
			stick.y = y;
		},
		look(dx, dy) {
			camYaw -= dx * 0.0032;
			// far out the tilt starts from where the climb has put it, not from where it was left
			camPitch = Math.max(-0.5, Math.min(1.45, Math.max(camPitch, lowest(camNow)) + dy * 0.0026));
		},
		zoom(by) {
			camDist = Math.max(ZOOM.min, Math.min(ZOOM.max, camDist * by));
		},
		still(on) {
			held = on;
			if (on) keys.clear();
		},
		// only where he can stand: the fortress on the far hill is a label on the skyline, not a place to go
		places: () =>
			marks
				.filter((l) => here(l) && l.at[0] > B.minX && l.at[0] < B.maxX && l.at[2] > B.minZ && l.at[2] < B.maxZ)
				.map((l) => ({ id: l.id, en: l.en, ko: l.ko, x: l.at[0], z: l.at[2], basis: l.status })),
		travel(id) {
			const lm = marks.find((l) => l.id === id && here(l));
			if (!lm) return;
			const [lx, , lz] = lm.at;
			const [tx, tz] = inGrounds(lx, lz);
			// a few steps off on the south side, where a hall shows its face, and looking at the place;
			// a place beyond the grounds (the great pagoda) is looked at from the nearest edge
			const beyond = tx !== lx || tz !== lz;
			const at = (beyond ? null : freeSpot(lx, lz, ARRIVE[id] ?? 7, 0)) ?? freeSpot(tx, tz);
			if (at) setDown(at, Math.atan2(lx - at.x, lz - at.z));
		},
		jump(x, z) {
			const [tx, tz] = inGrounds(x, z);
			const at = freeSpot(tx, tz);
			if (at) setDown(at, null);
		},
		paintMap(sheet) {
			relief ??= paintRelief();
			const W = sheet.width;
			const H = sheet.height;
			const g = sheet.getContext('2d')!;
			const cx = (B.minX + B.maxX) / 2;
			const cz = (B.minZ + B.maxZ) / 2;
			const k = Math.min(W / (B.maxX - B.minX), H / (B.maxZ - B.minZ));
			g.setTransform(1, 0, 0, 1, 0, 0);
			g.fillStyle = '#1c221a';
			g.fillRect(0, 0, W, H);
			g.save();
			g.translate(W / 2, H / 2);
			g.scale(k, k);
			g.translate(-cx, -cz);
			g.imageSmoothingEnabled = true;
			g.imageSmoothingQuality = 'high';
			g.drawImage(relief, B.minX, B.minZ, B.maxX - B.minX, B.maxZ - B.minZ);
			paintPlan(g, 1 / k, false);
			g.restore();
			paintWalker(g, W / 2 + (body.x - cx) * k, H / 2 + (body.z - cz) * k, Math.max(1.5, W / 620));
			return { cx, cz, w: W / k, d: H / k };
		},
		dispose() {
			cancelFrame(raf);
			timer.dispose();
			ro.disconnect();
			window.removeEventListener('keydown', onKey);
			window.removeEventListener('keyup', onKey);
			window.removeEventListener('mousemove', onMove);
			window.removeEventListener('mouseup', onUp);
			window.removeEventListener('blur', onBlur);
			canvas.removeEventListener('mousedown', onDown);
			canvas.removeEventListener('wheel', onWheel);
			for (const el of labelEls) el.remove();
			hero.dispose();
			pin.removeFromParent();
			pinMat.dispose();
			pinTex.dispose();
			site.root.removeFromParent();
			site.dispose();
			envTarget?.dispose();
			pmrem.dispose();
			ao.dispose();
			bloom.dispose();
			composer.dispose();
			target.dispose();
			skyGeo.dispose();
			skyMat.dispose();
			renderer.dispose();
			releaseGlRenderer(renderer);
			audio?.close();
		}
	};

	if (import.meta.env.DEV) {
		// a handle for checking the build from the console: move the walker, aim the camera
		(window as unknown as Record<string, unknown>).__walk = {
			site,
			palace,
			body,
			go(x: number, z: number, yaw = 0, pitch = 0.2, dist = 5) {
				body.x = x;
				body.z = z;
				body.y = Math.max(palace.land.height(x, z), body.y) + 3;
				body.vx = body.vy = body.vz = 0;
				camYaw = yaw;
				camPitch = pitch;
				camDist = dist;
				camTarget.set(x, body.y + 1.5, z);
			},
			info: () => ({ ...drawn, fps: hud.fps }),
			scene,
			camera,
			renderer,
			sun,
			api,
			hero,
			standAt,
			freeSpot,
			cam: () => ({ yaw: camYaw, pitch: camPitch, dist: camDist, now: camNow, shadow: SHADOW[shadowLevel], near: camera.near, facing })
		};
	}
	labelsEl.style.display = 'none';
	applyHour();
	applyQuality();
	push();
	raf = nextFrame(frame);
	return api;
}
