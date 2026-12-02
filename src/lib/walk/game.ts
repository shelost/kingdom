import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import planJson from '../stage/data/wolseong.json';
import { buildPalace, type Npc, type Palace, type Spot, type Line } from './palace';
import { makeFigure, type Figure } from './figure';
import { wind } from './flora';
import { makeBody, stepBody, stepBall, WALK, type Body } from './physics';
import { swingDoor } from './hall';
import { BOUNDS } from './land';
import { BASIS, RELICS, type RelicInfo } from './relics';

/**
 * The walk itself: a third-person camera behind Kim Chunchu, a fixed-step simulation, and the
 * handful of verbs a courtier has: walk, run, jump, open a door, speak, look closely, kick a ball.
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
	evidence: boolean;
	locked: boolean;
	fps: number;
};

export type Game = {
	setHour(h: number): void;
	setEvidence(on: boolean): void;
	setQuality(q: Quality): void;
	close(): void;
	/** Buttons for touch screens. */
	press(what: 'jump' | 'use' | 'kick'): void;
	stick(x: number, y: number): void;
	look(dx: number, dy: number): void;
	dispose(): void;
};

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

const QUALITY: Record<Quality, { dpr: number; shadow: number; ao: boolean; grass: number }> = {
	low: { dpr: 1, shadow: 2048, ao: false, grass: 0.35 },
	medium: { dpr: 1.5, shadow: 4096, ao: true, grass: 0.7 },
	high: { dpr: 2, shadow: 4096, ao: true, grass: 1 }
};

const plan = planJson as unknown as { crest: [number, number][]; moats: [number, number][][]; namcheon: [number, number][] };

export function startGame(canvas: HTMLCanvasElement, map: HTMLCanvasElement, labelsEl: HTMLElement, onHud: (h: Hud) => void): Game {
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFSoftShadowMap;

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(58, 1, 0.12, 40000);
	scene.add(camera);

	const palace: Palace = buildPalace();
	scene.add(palace.group);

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
		(scene.fog as THREE.Fog).near = night ? 60 : 220;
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
	};

	/* ---------------------------------------------------------- the player */

	const hero: Figure = makeFigure(palace.mats, { kind: 'official', robe: '#8d1c6c', trim: '#f2ead8', beard: true, tablet: true, height: 1.74 }, 0);
	scene.add(hero.root);
	const body: Body = makeBody(palace.start.x, palace.land.height(palace.start.x, palace.start.z) + 0.1, palace.start.z);
	let facing = palace.start.yaw;
	let camYaw = palace.start.yaw + Math.PI;
	let camPitch = 0.22;
	let camDist = 4.6;
	let camNow = 4.6;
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
	const hud: Hud = { ready: true, prompt: null, card: null, talk: null, found: [], total: Object.keys(RELICS).length, met: 0, people: 0, place: { en: 'Wolseong', ko: '월성' }, hour, evidence: false, locked: false, fps: 60 };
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
		const k = e.key.toLowerCase();
		if (e.type === 'keydown') {
			if (['w', 'a', 's', 'd', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
			if (e.repeat) return;
			keys.add(k);
			if (k === ' ') jumpQueued = true;
			if (k === 'e' || k === 'enter') useQueued = true;
			if (k === 'f') kickQueued = true;
			if (k === 'v') api.setEvidence(!hud.evidence);
			if (k === 'escape') api.close();
		} else keys.delete(k);
	};
	const onMove = (e: MouseEvent) => {
		if (document.pointerLockElement === canvas || dragging) api.look(e.movementX, e.movementY);
	};
	const onDown = (e: MouseEvent) => {
		if (e.button !== 0) return;
		dragging = true;
		if (hud.card || hud.talk) return;
		canvas.requestPointerLock?.()?.catch?.(() => {});
	};
	const onUp = () => (dragging = false);
	const onWheel = (e: WheelEvent) => {
		e.preventDefault();
		camDist = Math.max(1.6, Math.min(11, camDist * (1 + Math.sign(e.deltaY) * 0.1)));
	};
	const onLock = () => {
		hud.locked = document.pointerLockElement === canvas;
		dirty = true;
	};
	const onBlur = () => keys.clear();
	window.addEventListener('keydown', onKey);
	window.addEventListener('keyup', onKey);
	window.addEventListener('mousemove', onMove);
	window.addEventListener('mouseup', onUp);
	window.addEventListener('blur', onBlur);
	canvas.addEventListener('mousedown', onDown);
	canvas.addEventListener('wheel', onWheel, { passive: false });
	document.addEventListener('pointerlockchange', onLock);

	/* ---------------------------------------------------------- sound */

	let audio: AudioContext | null = null;
	const sound = (freq: number, len: number, gain: number, type: OscillatorType | 'noise' = 'sine') => {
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
		(palace.grass.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.round(90000 * q.grass);
		resize();
	};
	const ro = new ResizeObserver(resize);
	ro.observe(canvas);

	/* ---------------------------------------------------------- evidence labels */

	const labelEls = palace.landmarks.map((lm) => {
		const el = document.createElement('div');
		el.className = 'walk-label';
		el.style.setProperty('--c', BASIS[lm.basis].color);
		el.innerHTML = `<b><span class="en"></span><span class="ko"></span></b><i><span class="en"></span><span class="ko"></span></i><p><span class="en"></span><span class="ko"></span></p>`;
		const [t, b, n] = [el.children[0], el.children[1], el.children[2]];
		t.children[0].textContent = lm.en;
		t.children[1].textContent = lm.ko;
		b.children[0].textContent = BASIS[lm.basis].en;
		b.children[1].textContent = BASIS[lm.basis].ko;
		n.children[0].textContent = lm.note.en;
		n.children[1].textContent = lm.note.ko;
		labelsEl.appendChild(el);
		return el;
	});
	const proj = new THREE.Vector3();

	/* ---------------------------------------------------------- the map */

	const mapCtx = map.getContext('2d')!;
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
		g.fillStyle = 'rgba(28,34,26,0.82)';
		g.fillRect(0, 0, W, H);
		// north up, the walker in the middle
		g.translate(W / 2, H / 2);
		g.scale(sx, sx);
		g.translate(-body.x, -body.z);
		const poly = (pts: [number, number][], close = true) => {
			g.beginPath();
			pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)));
			if (close) g.closePath();
		};
		g.lineJoin = 'round';
		poly(plan.namcheon, false);
		g.strokeStyle = '#4f8a94';
		g.lineWidth = 36;
		g.stroke();
		g.fillStyle = '#4f8a94';
		for (const m of plan.moats) {
			poly(m);
			g.fill();
		}
		poly(plan.crest);
		g.fillStyle = '#5d7a45';
		g.fill();
		g.strokeStyle = '#a7c07a';
		g.lineWidth = 5;
		g.stroke();
		for (const p of palace.plan) {
			g.save();
			g.translate(p.x, p.z);
			g.rotate(-p.yaw);
			g.fillStyle = p.hall ? '#3a3f44' : '#c8b88f';
			g.fillRect(-p.w / 2, -p.d / 2, p.w, p.d);
			g.restore();
		}
		for (const s of palace.spots) {
			if (s.kind === 'door') continue;
			const done = s.kind === 'relic' ? hud.found.includes(s.relic) : met.has(s.npc.id);
			g.fillStyle = s.kind === 'relic' ? (done ? '#8a8a8a' : '#ffd166') : s.npc.path ? '#d8e2ea' : done ? '#9fb7c9' : '#7fd3ff';
			g.beginPath();
			g.arc(s.x, s.z, s.kind === 'relic' ? 2.6 : 2.2, 0, 7);
			g.fill();
		}
		g.restore();
		g.save();
		g.translate(W / 2, H / 2);
		g.rotate(-facing + Math.PI);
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

	/* ---------------------------------------------------------- per frame */

	const pathLen = (n: Npc) => {
		let l = 0;
		const p = n.path!;
		for (let i = 0; i < p.length; i++) l += Math.hypot(p[(i + 1) % p.length][0] - p[i][0], p[(i + 1) % p.length][1] - p[i][1]);
		return l;
	};
	const lens = new Map(palace.npcs.filter((n) => n.path).map((n) => [n, pathLen(n)]));
	const npcSpot = new Map<Npc, Spot>();
	for (const s of palace.spots) if (s.kind === 'npc') npcSpot.set(s.npc, s);

	const updateNpc = (n: Npc, dt: number) => {
		const dx = body.x - n.x;
		const dz = body.z - n.z;
		const d = Math.hypot(dx, dz);
		if (d > 90) {
			n.fig.root.visible = false;
			if (!n.path) return;
		} else n.fig.root.visible = true;
		let speed = 0;
		const speaking = talking?.npc === n;
		if (n.path && !speaking && d > 1.6) {
			const total = lens.get(n)!;
			n.u = ((n.u ?? 0) + (n.speed! * dt) / total) % 1;
			let want = n.u * total;
			const p = n.path;
			for (let i = 0; i < p.length; i++) {
				const a = p[i];
				const b = p[(i + 1) % p.length];
				const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
				if (want <= l) {
					n.x = a[0] + ((b[0] - a[0]) * want) / l;
					n.z = a[1] + ((b[1] - a[1]) * want) / l;
					n.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
					break;
				}
				want -= l;
			}
			n.y = palace.land.height(n.x, n.z);
			speed = n.speed!;
			const s = npcSpot.get(n);
			if (s) {
				s.x = n.x;
				s.y = n.y;
				s.z = n.z;
			}
		}
		const r = n.fig.root;
		r.position.set(n.x, n.y, n.z);
		let yaw = n.yaw;
		// a courtier turns to whoever comes close
		if (d < 4.5 && (speed === 0 || speaking)) yaw = Math.atan2(dx, dz);
		let dy = yaw - r.rotation.y;
		dy = Math.atan2(Math.sin(dy), Math.cos(dy));
		r.rotation.y += dy * Math.min(1, dt * (speed ? 8 : 3));
		// and the head follows before the feet do
		let look: number | undefined;
		if (d < 9) {
			look = Math.atan2(dx, dz) - r.rotation.y;
			look = Math.atan2(Math.sin(look), Math.cos(look));
			if (Math.abs(look) > 1.5) look = undefined;
		}
		if (d < 70) n.fig.animate(dt, { speed, air: 0, talk: speaking, bow: speaking && bow > 0 ? bow * 0.6 : 0, look });
	};

	const placeName = (): Line => {
		let best: Line = { en: 'Wolseong', ko: '월성' };
		let bd = 60;
		for (const lm of palace.landmarks) {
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
			document.exitPointerLock?.();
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

	const clock = new THREE.Clock();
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

	const frame = () => {
		raf = requestAnimationFrame(frame);
		const dt = Math.min(0.05, clock.getDelta());
		time += dt;
		const busy = !!hud.card;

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
		body.x = Math.max(BOUNDS.minX + 12, Math.min(BOUNDS.maxX - 12, body.x));
		body.z = Math.max(BOUNDS.minZ + 12, Math.min(BOUNDS.maxZ - 12, body.z));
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

		for (const d of palace.doors) swingDoor(d, dt);
		for (const n of palace.npcs) updateNpc(n, dt);

		hero.root.position.set(body.x, body.y, body.z);
		hero.root.rotation.y = facing;
		hero.animate(dt, { speed, air: body.grounded || body.swimming ? 0 : body.vy > 0 ? 1 : -1, swim: body.swimming, kick, bow, talk: false, land: landed });
		landed = 0;

		// camera: behind and above, pulled in when a wall or a roof is in the way
		camTarget.lerp(tmp.set(body.x, body.y + 1.5, body.z), Math.min(1, dt * 14));
		const cp = Math.cos(camPitch);
		const dir = tmp.set(Math.sin(camYaw) * cp, Math.sin(camPitch), Math.cos(camYaw) * cp);
		let free = camDist;
		for (let k = 1; k <= 16; k++) {
			const d = (camDist * k) / 16;
			if (palace.world.blocked(camTarget.x + dir.x * d, camTarget.y + dir.y * d, camTarget.z + dir.z * d, 0.22)) {
				free = Math.max(0.5, (camDist * (k - 1)) / 16);
				break;
			}
		}
		camNow += (free - camNow) * Math.min(1, dt * (free < camNow ? 30 : 4));
		camPos.copy(camTarget).addScaledVector(dir, camNow);
		const floor = palace.land.height(camPos.x, camPos.z) + 0.25;
		if (camPos.y < floor) camPos.y = floor;
		camera.position.copy(camPos);
		camera.lookAt(camTarget);
		hero.root.visible = camNow > 0.9;

		// the sun's shadow box follows the walker, snapped so its edge does not crawl
		const texel = 150 / sun.shadow.mapSize.x;
		const sxp = Math.round(body.x / texel) * texel;
		const szp = Math.round(body.z / texel) * texel;
		sun.target.position.set(sxp, body.y, szp);
		sun.position.set(sxp, body.y, szp).addScaledVector(sunDir, 260);
		sky.position.copy(camera.position);
		skyU.uTime.value = time;
		wind.value = time;

		// lamps: the few real lights sit on the nearest flames
		const near = palace.lamps.map((p) => ({ p, d: p.distanceToSquared(camTarget) })).sort((a, b) => a.d - b.d);
		lampLights.forEach((l, i) => {
			const n = near[i];
			if (!n || n.d > 55 * 55) {
				l.intensity = 0;
				return;
			}
			l.position.copy(n.p);
			l.intensity = (5 + dark * 30) * (0.9 + 0.1 * Math.sin(time * 9 + i * 2.3) + 0.05 * Math.sin(time * 23 + i));
		});

		// wind in the banners and the bells
		const wx = 1.6 + Math.sin(time * 0.23) * 0.9;
		const wz = 0.7 + Math.cos(time * 0.31) * 0.6;
		for (const b of palace.banners) {
			if (Math.hypot(b.cloth.origin[0] - body.x, b.cloth.origin[2] - body.z) > 120) continue;
			b.cloth.step(dt, time, wx, wz);
			b.mesh.geometry.attributes.position.needsUpdate = true;
			b.mesh.geometry.computeVertexNormals();
		}
		for (const b of palace.bells) {
			const sw = Math.sin(time * 2.2 + b.phase) * 0.22 + Math.sin(time * 5.1 + b.phase * 2) * 0.08;
			b.pivot.rotation.set(sw, 0, sw * 0.6);
			if (Math.abs(sw) > 0.27 && Math.random() < dt * 3 && b.at.distanceToSquared(camTarget) < 900) sound(1700 + (b.phase % 1) * 900, 1.4, 0.012);
		}

		palace.land.tick(time);
		palace.grass.update(body.x, body.z, time, sunCol, ambCol);

		// evidence labels over the landmarks
		if (hud.evidence) {
			const w = canvas.clientWidth;
			const h = canvas.clientHeight;
			palace.landmarks.forEach((lm, i) => {
				const el = labelEls[i];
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

		composer.render(dt);
	};

	const api: Game = {
		setHour(h) {
			hour = h;
			hud.hour = h;
			applyHour();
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
			camPitch = Math.max(-0.5, Math.min(1.25, camPitch + dy * 0.0026));
		},
		dispose() {
			cancelAnimationFrame(raf);
			ro.disconnect();
			window.removeEventListener('keydown', onKey);
			window.removeEventListener('keyup', onKey);
			window.removeEventListener('mousemove', onMove);
			window.removeEventListener('mouseup', onUp);
			window.removeEventListener('blur', onBlur);
			canvas.removeEventListener('mousedown', onDown);
			canvas.removeEventListener('wheel', onWheel);
			document.removeEventListener('pointerlockchange', onLock);
			document.exitPointerLock?.();
			for (const el of labelEls) el.remove();
			hero.dispose();
			palace.dispose();
			envTarget?.dispose();
			pmrem.dispose();
			ao.dispose();
			bloom.dispose();
			composer.dispose();
			target.dispose();
			skyGeo.dispose();
			skyMat.dispose();
			renderer.dispose();
			audio?.close();
		}
	};

	if (import.meta.env.DEV) {
		// a handle for checking the build from the console: move the walker, aim the camera
		(window as unknown as Record<string, unknown>).__walk = {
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
			info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, fps: hud.fps })
		};
	}
	labelsEl.style.display = 'none';
	applyHour();
	applyQuality();
	push();
	raf = requestAnimationFrame(frame);
	return api;
}
