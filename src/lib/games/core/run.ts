import * as THREE from 'three';
import { makeInput, type Input, type StickView } from './input';
import { makeSound, type Sound } from './audio';
import { makeLabels } from './labels';
import type { GameContext, GameHandle, GameMeta, GameStart, HudResult, HudState, Quality, Text } from './types';
import { createGlRenderer, releaseGlRenderer } from '$lib/three/renderer';

/**
 * The shell's engine room: one renderer, one loop, one input and one HUD state for whichever game
 * is on. A game never touches `requestAnimationFrame`, the window size or the pause key.
 */

export type RunState = 'loading' | 'playing' | 'paused' | 'over' | 'failed';

export type RunHooks = {
	lang(): 'en' | 'ko';
	onHud(h: HudState): void;
	onState(s: RunState, error?: string): void;
	onStick(v: StickView | null): void;
	onFps?(fps: number): void;
	/** The layer a game may fill with its own elements (`ctx.overlay`). */
	overlay: HTMLElement;
	params: Record<string, string>;
};

export type Runner = {
	readonly input: Input;
	readonly sound: Sound;
	readonly state: RunState;
	pause(on: boolean): void;
	restart(): Promise<void>;
	act(id: string, arg?: unknown): void;
	setQuality(q: Quality): void;
	dispose(): void;
};

const DPR: Record<Quality, number> = { low: 1, medium: 1.5, high: 2 };

export function saveFor(id: string): GameContext['save'] {
	const key = (k: string) => `kfa.games.${id}.${k}`;
	return {
		get<T>(k: string, fallback: T): T {
			try {
				const raw = localStorage.getItem(key(k));
				return raw == null ? fallback : (JSON.parse(raw) as T);
			} catch {
				return fallback;
			}
		},
		set(k, value) {
			try {
				localStorage.setItem(key(k), JSON.stringify(value));
			} catch {
				/* storage full or private mode: the game goes on without it */
			}
		}
	};
}

export function runGame(meta: GameMeta, canvas: HTMLCanvasElement, labelLayer: HTMLElement, hooks: RunHooks): Runner {
	const renderer = createGlRenderer(canvas, { alpha: false });
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1;
	renderer.shadowMap.enabled = true;
	// this three.js has one filtered shadow map, and it is already soft
	renderer.shadowMap.type = THREE.PCFShadowMap;

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 4000);
	// a finger is the pointer here (a phone, a tablet): known before anything is touched
	const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
	const input = makeInput(canvas, meta.touch);
	const sound = makeSound();
	const labels = makeLabels(labelLayer);
	const save = saveFor(meta.id);
	input.onStick(hooks.onStick);

	let quality: Quality = saveFor('shell').get<Quality>('quality', 'medium');
	let state: RunState = 'loading';
	let handle: GameHandle | null = null;
	let start: GameStart | null = null;
	let disposed = false;
	let raf = 0;
	let last = 0;
	let clock = 0;
	let epoch = 0;
	let width = 1;
	let height = 1;

	let hud: HudState = {};
	let hudDirty = true;
	/** The tab is put away: nothing moves until it is back. */
	let away = false;
	let toastUntil = 0;
	let bannerUntil = 0;

	const setState = (s: RunState, error?: string) => {
		state = s;
		hooks.onState(s, error);
	};

	const resetCamera = () => {
		camera.fov = 55;
		camera.near = 0.1;
		camera.far = 4000;
		camera.position.set(0, 3, 8);
		camera.up.set(0, 1, 0);
		camera.lookAt(0, 1, 0);
		camera.updateProjectionMatrix();
	};

	const resize = () => {
		const box = canvas.parentElement ?? canvas;
		width = Math.max(1, box.clientWidth);
		height = Math.max(1, box.clientHeight);
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR[quality]));
		renderer.setSize(width, height, false);
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
		handle?.resize?.(width, height);
	};
	const watcher = new ResizeObserver(resize);
	watcher.observe(canvas.parentElement ?? canvas);

	const ctx: GameContext = {
		meta,
		canvas,
		renderer,
		scene,
		camera,
		input,
		sound,
		labels,
		overlay: hooks.overlay,
		hud: {
			set(patch) {
				hud = { ...hud, ...patch };
				hudDirty = true;
			},
			toast(text: Text, ms = 2200) {
				hud = { ...hud, toast: text };
				toastUntil = performance.now() + ms;
				hudDirty = true;
			},
			banner(text: Text, ms = 1400) {
				hud = { ...hud, banner: text };
				bannerUntil = performance.now() + ms;
				hudDirty = true;
			}
		},
		t: (en, ko) => (hooks.lang() === 'ko' ? ko : en),
		lang: hooks.lang,
		save,
		view: () => ({ w: width, h: height, aspect: width / height, touch: input.touched, coarse }),
		quality: () => quality,
		end(result: HudResult) {
			if (state === 'over') return;
			hud = { ...hud, result, prompt: null, menu: null, actions: [] };
			hudDirty = true;
			if (result.won === true) sound.play('win');
			else if (result.won === false) sound.play('lose');
			setState('over');
		},
		params: hooks.params
	};

	const flushHud = (now: number) => {
		if (hud.toast && now > toastUntil) {
			hud = { ...hud, toast: null };
			hudDirty = true;
		}
		if (hud.banner && now > bannerUntil) {
			hud = { ...hud, banner: null };
			hudDirty = true;
		}
		if (hudDirty) {
			hudDirty = false;
			hooks.onHud(hud);
		}
	};

	const draw = () => {
		if (!handle) return;
		if (handle.render) handle.render();
		else renderer.render(scene, camera);
	};

	let frames = 0;
	let fpsAt = 0;
	const step = (dt: number) => {
		if (!handle) return;
		input.begin();
		if ((state === 'playing' || state === 'over') && !away) {
			clock += dt;
			handle.update(dt, clock);
		}
		input.end();
		labels.update(camera, dt);
		draw();
	};
	// a preview pane nobody is looking at fires no animation frames: `?tick=timer` drives the loop from a timer, for checks
	const byTimer = hooks.params.tick === 'timer';
	const nextFrame = (cb: (now: number) => void): number => (byTimer ? window.setTimeout(() => cb(performance.now()), 16) : requestAnimationFrame(cb));
	const cancelFrame = (id: number) => (byTimer ? clearTimeout(id) : cancelAnimationFrame(id));
	const frame = (now: number) => {
		raf = nextFrame(frame);
		const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
		last = now;
		if (state === 'loading' || state === 'failed') return;
		try {
			step(dt);
		} catch (err) {
			console.error(`game ${meta.id} stopped`, err);
			setState('failed', err instanceof Error ? err.message : String(err));
			return;
		}
		flushHud(now);
		frames++;
		if (now - fpsAt > 1000) {
			hooks.onFps?.(Math.round((frames * 1000) / (now - fpsAt)));
			frames = 0;
			fpsAt = now;
		}
	};

	/** Empty the scene of whatever a game left behind and free it on the card. Anything shared is uploaded again when next used. */
	const clearScene = () => {
		const geos = new Set<THREE.BufferGeometry>();
		const mats = new Set<THREE.Material>();
		scene.traverse((o) => {
			const m = o as THREE.Mesh;
			if (m.geometry) geos.add(m.geometry);
			if (m.material) for (const x of Array.isArray(m.material) ? m.material : [m.material]) mats.add(x);
		});
		for (const g of geos) g.dispose();
		for (const m of mats) {
			for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
			m.dispose();
		}
		if (scene.background instanceof THREE.Texture) scene.background.dispose();
		if (scene.environment) scene.environment.dispose();
		scene.clear();
		scene.background = null;
		scene.environment = null;
		scene.fog = null;
		renderer.toneMappingExposure = 1;
	};

	const begin = async () => {
		const mine = ++epoch;
		setState('loading');
		hud = {};
		hudDirty = true;
		hooks.onHud(hud);
		try {
			if (!start) {
				if (!meta.load) throw new Error('This game is not built yet.');
				start = (await meta.load()).start;
			}
			if (disposed || mine !== epoch) return;
			resetCamera();
			resize();
			const made = await start(ctx);
			if (disposed || mine !== epoch) {
				made.dispose();
				return;
			}
			handle = made;
			clock = 0;
			last = performance.now();
			resize();
			setState('playing');
			// draw one frame now, so the scene stands before the first animation frame arrives
			step(0);
			flushHud(performance.now());
		} catch (err) {
			console.error(`game ${meta.id} failed to start`, err);
			setState('failed', err instanceof Error ? err.message : String(err));
		}
	};

	const stop = () => {
		try {
			handle?.dispose();
		} catch (err) {
			console.error(err);
		}
		handle = null;
		labels.clear();
		hooks.overlay.replaceChildren();
		sound.music(null);
		clearScene();
	};

	// a game stops when its tab is put away and goes on when it comes back, with no card in between; a tool does not,
	// nor does a check that asks not to (`?nopause=1`)
	const onHide = () => {
		if (meta.hidden || hooks.params.nopause === '1') return;
		if (document.hidden) away = true;
		else if (away) {
			away = false;
			last = performance.now();
		}
	};
	document.addEventListener('visibilitychange', onHide);

	const runner: Runner = {
		input,
		sound,
		get state() {
			return state;
		},
		pause(on) {
			if (on && state === 'playing') setState('paused');
			else if (!on && state === 'paused') {
				last = performance.now();
				setState('playing');
			}
		},
		async restart() {
			stop();
			await begin();
		},
		act(id, arg) {
			try {
				handle?.act?.(id, arg);
			} catch (err) {
				console.error(err);
			}
		},
		setQuality(q) {
			quality = q;
			saveFor('shell').set('quality', q);
			resize();
		},
		dispose() {
			disposed = true;
			cancelFrame(raf);
			document.removeEventListener('visibilitychange', onHide);
			watcher.disconnect();
			stop();
			input.dispose();
			sound.dispose();
			renderer.dispose();
			releaseGlRenderer(renderer);
			if (import.meta.env.DEV) delete (window as unknown as Record<string, unknown>).__game;
		}
	};

	if (import.meta.env.DEV) {
		// a handle for checks: step the game by hand where animation frames do not fire (a hidden pane)
		(window as unknown as Record<string, unknown>).__game = {
			ctx,
			runner,
			get handle() {
				return handle;
			},
			get hud() {
				return hud;
			},
			step(n = 1, dt = 1 / 60) {
				for (let i = 0; i < n; i++) step(dt);
				flushHud(performance.now());
			}
		};
	}

	raf = nextFrame(frame);
	void begin();
	return runner;
}
